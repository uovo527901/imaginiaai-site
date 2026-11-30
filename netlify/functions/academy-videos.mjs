import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import { features, inspirationCategories, inspirationPages, inspirationPageSize, tools } from '../../academy/cards.mjs';
import { maxPosterBytes, maxVideoBytes, mediaStoreName, videoChunkBytes, videoIdPattern, videoTypes } from '../../academy/video-config.mjs';
import { hasAdminSession } from './gallery.mjs';

const cardIds = new Set([...features, ...tools, ...inspirationCategories.flatMap(({ cards }) => cards)].map(({ id }) => id));
const categories = new Set(inspirationCategories.map(({ id }) => id));

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', Vary: 'Cookie' } });
}

function mediaStore() {
  return getStore({ name: mediaStoreName, consistency: 'strong' });
}

function validVideoType(type) {
  return Object.values(videoTypes).includes(type);
}

function validHeader(bytes, type) {
  if (type === 'image/jpeg') return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (type === videoTypes.webm) return bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return bytes.toString('ascii', 4, 8) === 'ftyp';
}

async function savedInspiration(cardId) {
  if (typeof cardId !== 'string' || !cardId.startsWith('inspiration-') || !videoIdPattern.test(cardId.slice('inspiration-'.length))) return null;
  const [card] = await getDatabase().sql`SELECT card_id AS id, title, description, minutes, category, video_id AS "videoId", ratio,
    inspiration_slot AS "inspirationSlot" FROM academy_card_videos WHERE card_id = ${cardId} AND inspiration_slot IS NOT NULL`;
  return card;
}

async function startUpload({ cardId, newCard, size, type, ratio, posterSize }) {
  if (!Number.isInteger(size) || size < 12 || size > maxVideoBytes || !validVideoType(type) ||
    !['16:9', '9:16'].includes(ratio) || !Number.isInteger(posterSize) || posterSize < 3 || posterSize > maxPosterBytes) {
    return json({ error: 'invalid-upload' }, 400);
  }
  const creating = newCard === true;
  if (!creating && !cardIds.has(cardId) && !(await savedInspiration(cardId))) return json({ error: 'invalid-upload' }, 400);
  const uploadId = randomUUID();
  const targetId = creating ? `inspiration-${uploadId}` : cardId;
  await mediaStore().setJSON(`${uploadId}/draft`, { cardId: targetId, creating, size, type, ratio, posterSize });
  return json({ uploadId, cardId: targetId }, 201);
}

async function uploadPart(request, params) {
  const id = params.get('upload');
  const part = params.get('part');
  const poster = part === 'poster';
  if (!videoIdPattern.test(id ?? '') || (!poster && !/^(0|[1-9]\d{0,2})$/.test(part ?? ''))) return json({ error: 'invalid-upload' }, 400);
  const store = mediaStore();
  const draft = await store.get(`${id}/draft`, { type: 'json' });
  if (!draft) return json({ error: 'invalid-upload' }, 404);
  const expected = poster ? draft.posterSize : Math.min(videoChunkBytes, draft.size - Number(part) * videoChunkBytes);
  if (expected <= 0 || request.headers.get('content-type') !== 'application/octet-stream') return json({ error: 'invalid-upload' }, 400);

  const bytes = await request.arrayBuffer();
  if (bytes.byteLength !== expected || ((poster || part === '0') && !validHeader(Buffer.from(bytes), poster ? 'image/jpeg' : draft.type))) {
    return json({ error: 'invalid-upload' }, 400);
  }
  await store.set(`${id}/${part}`, bytes, { onlyIfNew: true });
  return json({ ok: true });
}

async function insertInspiration(cardId, title, description, minutes, category, uploadId, ratio, requestedSlot) {
  const { sql } = getDatabase();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [card] = await sql`WITH latest AS (
      SELECT COALESCE(MAX(inspiration_slot), 0) AS slot FROM academy_card_videos
    ), target AS (
      SELECT slot, LEAST(${requestedSlot}::integer,
        ((slot + ${inspirationPageSize}::integer - 1) / ${inspirationPageSize}::integer) * ${inspirationPageSize}::integer + 1) AS first_slot
      FROM latest
    )
    INSERT INTO academy_card_videos (card_id, title, description, minutes, category, video_id, ratio, inspiration_slot)
    SELECT ${cardId}, ${title}, ${description}, ${minutes}, ${category}, ${uploadId}, ${ratio},
      CASE WHEN next_slot < first_slot + ${inspirationPageSize}::integer THEN next_slot ELSE slot + 1 END
    FROM target CROSS JOIN LATERAL (
      SELECT COALESCE(MAX(inspiration_slot) + 1, first_slot) AS next_slot FROM academy_card_videos
      WHERE inspiration_slot >= first_slot AND inspiration_slot < first_slot + ${inspirationPageSize}::integer
    ) AS page ON CONFLICT DO NOTHING
    RETURNING card_id AS id, title, description, minutes, category, video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"`;
    if (card) return card;
    const existing = await savedInspiration(cardId);
    if (existing) return existing;
  }
  throw new Error('inspiration-slot-conflict');
}

async function saveCard({ cardId, title, description, minutes, category, uploadId, inspirationPage }) {
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? description.trim() : '';
  const creating = inspirationPage != null;
  const requestedSlot = Number.isSafeInteger(inspirationPage) ? (inspirationPage - inspirationPages.length - 1) * inspirationPageSize + 1 : 0;
  if (!categories.has(category) || !cleanTitle || cleanTitle.length > 120 || !cleanDescription ||
    cleanDescription.length > 1000 || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440 ||
    (uploadId != null && (typeof uploadId !== 'string' || !videoIdPattern.test(uploadId))) ||
    (creating && (!uploadId || cardId !== `inspiration-${uploadId}` ||
      requestedSlot < 1 || requestedSlot > 2_147_483_647 - inspirationPageSize))) {
    return json({ error: 'invalid-card' }, 400);
  }
  if (!creating && !cardIds.has(cardId) && !(await savedInspiration(cardId))) return json({ error: 'invalid-card' }, 400);

  let ratio = null;
  if (uploadId) {
    const store = mediaStore();
    const draft = await store.get(`${uploadId}/draft`, { type: 'json' });
    if (draft?.cardId !== cardId || Boolean(draft.creating) !== creating) return json({ error: 'invalid-upload' }, 400);
    const { blobs } = await store.list({ prefix: `${uploadId}/` });
    const uploaded = new Set(blobs.map(({ key }) => key));
    const expected = Array.from({ length: Math.ceil(draft.size / videoChunkBytes) }, (_, index) => `${uploadId}/${index}`);
    if (![`${uploadId}/poster`, ...expected].every((key) => uploaded.has(key))) return json({ error: 'incomplete-upload' }, 409);
    await store.setJSON(`${uploadId}/published`, { size: draft.size, type: draft.type }, { onlyIfNew: true });
    ratio = draft.ratio;
  }

  if (creating) return json({ card: await insertInspiration(cardId, cleanTitle, cleanDescription, minutes, category, uploadId, ratio, requestedSlot) });

  const [card] = await getDatabase().sql`INSERT INTO academy_card_videos (card_id, title, description, minutes, category, video_id, ratio)
    VALUES (${cardId}, ${cleanTitle}, ${cleanDescription}, ${minutes}, ${category}, ${uploadId ?? null}, ${ratio})
    ON CONFLICT (card_id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description,
      minutes = EXCLUDED.minutes, category = EXCLUDED.category,
      video_id = COALESCE(EXCLUDED.video_id, academy_card_videos.video_id), ratio = COALESCE(EXCLUDED.ratio, academy_card_videos.ratio)
    RETURNING card_id AS id, title, description, minutes, category, video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"`;
  return json({ card });
}

export default async function academyVideos(request) {
  try {
    const isAdmin = hasAdminSession(request.headers.get('cookie'));
    if (request.method === 'GET') {
      try {
        const cards = await getDatabase().sql`SELECT card_id AS id, title, description, minutes, category, video_id AS "videoId", ratio,
          inspiration_slot AS "inspirationSlot" FROM academy_card_videos`;
        return json({ isAdmin, cards });
      } catch {
        return json({ isAdmin, cards: null });
      }
    }
    if (!['POST', 'PUT'].includes(request.method)) return json({ error: 'method-not-allowed' }, 405);
    if (!isAdmin) return json({ error: 'admin-required' }, 401);
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return json({ error: 'admin-required' }, 403);
    if (request.method === 'PUT') return await uploadPart(request, url.searchParams);
    if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'invalid-card' }, 415);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 8192) return json({ error: 'invalid-card' }, 413);
    const body = JSON.parse(raw);
    if (body?.action === 'start') return await startUpload(body);
    if (body?.action === 'save') return await saveCard(body);
    return json({ error: 'invalid-card' }, 400);
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: 'invalid-card' }, 400);
    return json({ error: 'storage-error' }, 500);
  }
}
