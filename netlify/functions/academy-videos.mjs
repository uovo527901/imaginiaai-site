import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import { cardCopyLanguages, prepareCardCopy, readCardCopy } from '../../academy/card-copy.mjs';
import { features, inspirationCategories, inspirationPages, inspirationPageSize, tools } from '../../academy/cards.mjs';
import { maxPosterBytes, maxVideoBytes, mediaStoreName, videoChunkBytes, videoIdPattern, videoTypes } from '../../academy/video-config.mjs';
import { translatePendingCardCopy } from '../lib/academy-card-translation.mjs';
import { hasAdminSession } from './gallery.mjs';

const builtInCards = new Map([...features, ...tools, ...inspirationCategories.flatMap(({ cards }) => cards)].map((card) => [card.id, card]));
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

async function savedCard(cardId) {
  if (!builtInCards.has(cardId) && (typeof cardId !== 'string' || !cardId.startsWith('inspiration-') ||
    !videoIdPattern.test(cardId.slice('inspiration-'.length)))) return null;
  const [card] = await getDatabase().sql`SELECT card_id AS id, copy_key AS "copyKey", translations, minutes, category,
    video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"
    FROM academy_card_videos JOIN academy_card_copy USING (copy_key) WHERE card_id = ${cardId}`;
  return card;
}

function readCards() {
  return getDatabase().sql`SELECT card_id AS id, copy_key AS "copyKey", translations, minutes, category,
    video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"
    FROM academy_card_videos JOIN academy_card_copy USING (copy_key)`;
}

async function fillPendingCards(key) {
  const { sql } = getDatabase();
  const pending = await sql`UPDATE academy_card_copy SET retry_after = now() + interval '2 minutes'
    WHERE copy_key IN (SELECT copy_key FROM academy_card_copy WHERE translations ? 'pending'
      AND (retry_after IS NULL OR retry_after <= now()) ORDER BY retry_after NULLS FIRST, copy_key
      LIMIT 15 FOR UPDATE SKIP LOCKED)
    RETURNING copy_key, translations, retry_after::text`;
  if (!pending.length) return false;

  const translated = await translatePendingCardCopy(pending.map(({ translations }) => translations), key);
  const updates = pending.map(({ copy_key, retry_after }, index) => ({ copy_key, retry_after, translations: translated[index] }));
  await sql`UPDATE academy_card_copy AS copy SET translations = updates.translations, retry_after = NULL
    FROM jsonb_to_recordset(${JSON.stringify(updates)}::jsonb) AS updates(copy_key text, translations jsonb, retry_after timestamptz)
    WHERE copy.copy_key = updates.copy_key AND copy.retry_after = updates.retry_after`;
  return true;
}

async function startUpload({ cardId, newCard, size, type, ratio, posterSize }) {
  if (!Number.isInteger(size) || size < 12 || size > maxVideoBytes || !validVideoType(type) ||
    !['16:9', '9:16'].includes(ratio) || !Number.isInteger(posterSize) || posterSize < 3 || posterSize > maxPosterBytes) {
    return json({ error: 'invalid-upload' }, 400);
  }
  const creating = newCard === true;
  if (!creating && !builtInCards.has(cardId) && !(await savedCard(cardId))) return json({ error: 'invalid-upload' }, 400);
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

async function insertInspiration(cardId, translations, minutes, category, uploadId, ratio, requestedSlot) {
  const { sql } = getDatabase();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [card] = await sql`WITH latest AS (
      SELECT COALESCE(MAX(inspiration_slot), 0) AS slot FROM academy_card_videos
    ), target AS (
      SELECT slot, LEAST(${requestedSlot}::integer,
        ((slot + ${inspirationPageSize}::integer - 1) / ${inspirationPageSize}::integer) * ${inspirationPageSize}::integer + 1) AS first_slot
      FROM latest
    ), saved AS (
      INSERT INTO academy_card_videos (card_id, minutes, category, video_id, ratio, inspiration_slot)
      SELECT ${cardId}, ${minutes}, ${category}, ${uploadId}, ${ratio},
        CASE WHEN next_slot < first_slot + ${inspirationPageSize}::integer THEN next_slot ELSE slot + 1 END
      FROM target CROSS JOIN LATERAL (
        SELECT COALESCE(MAX(inspiration_slot) + 1, first_slot) AS next_slot FROM academy_card_videos
        WHERE inspiration_slot >= first_slot AND inspiration_slot < first_slot + ${inspirationPageSize}::integer
      ) AS page ON CONFLICT DO NOTHING
      RETURNING card_id AS id, copy_key AS "copyKey", minutes, category, video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"
    ), copy AS (
      INSERT INTO academy_card_copy (copy_key, translations)
      SELECT "copyKey", ${JSON.stringify(translations)}::jsonb FROM saved
      RETURNING copy_key AS "copyKey", translations
    ) SELECT saved.*, copy.translations FROM saved JOIN copy USING ("copyKey")`;
    if (card) return card;
    const existing = await savedCard(cardId);
    if (existing) return existing;
  }
  throw new Error('inspiration-slot-conflict');
}

async function saveCard({ cardId, title, description, minutes, category, uploadId, inspirationPage, language = 'ko' }) {
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? description.trim() : '';
  const creating = inspirationPage != null;
  const requestedSlot = Number.isSafeInteger(inspirationPage) ? (inspirationPage - inspirationPages.length - 1) * inspirationPageSize + 1 : 0;
  if (!cardCopyLanguages.includes(language) || !categories.has(category) || !cleanTitle || !cleanDescription ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(cleanTitle + cleanDescription) ||
    !Number.isInteger(minutes) || minutes < 1 || minutes > 1440 ||
    (uploadId != null && (typeof uploadId !== 'string' || !videoIdPattern.test(uploadId))) ||
    (creating && (!uploadId || cardId !== `inspiration-${uploadId}` ||
      requestedSlot < 1 || requestedSlot > 2_147_483_647 - inspirationPageSize))) {
    return json({ error: 'invalid-card' }, 400);
  }
  const existing = await savedCard(cardId);
  const builtIn = builtInCards.get(cardId) ?? {};
  if (creating && existing) return json({ card: existing });
  if (!creating && !builtInCards.has(cardId) && !existing) return json({ error: 'invalid-card' }, 400);
  const displayed = readCardCopy(builtIn, language, existing?.translations);
  if ((cleanTitle.length > 120 && cleanTitle !== displayed.title) ||
    (cleanDescription.length > 1000 && cleanDescription !== displayed.description)) {
    return json({ error: 'invalid-card' }, 400);
  }

  let ratio = null;
  let publish;
  if (uploadId) {
    const store = mediaStore();
    const draft = await store.get(`${uploadId}/draft`, { type: 'json' });
    if (draft?.cardId !== cardId || Boolean(draft.creating) !== creating) return json({ error: 'invalid-upload' }, 400);
    const { blobs } = await store.list({ prefix: `${uploadId}/` });
    const uploaded = new Set(blobs.map(({ key }) => key));
    const expected = Array.from({ length: Math.ceil(draft.size / videoChunkBytes) }, (_, index) => `${uploadId}/${index}`);
    if (![`${uploadId}/poster`, ...expected].every((key) => uploaded.has(key))) return json({ error: 'incomplete-upload' }, 409);
    publish = () => store.setJSON(`${uploadId}/published`, { size: draft.size, type: draft.type }, { onlyIfNew: true });
    ratio = draft.ratio;
  }

  const prepared = prepareCardCopy(builtIn, existing?.translations, { title: cleanTitle, description: cleanDescription }, language);
  let translations;
  try {
    [translations] = await translatePendingCardCopy([prepared]);
  } catch {
    return json({ error: 'translation-unavailable' }, 502);
  }
  await publish?.();
  if (creating) return json({ card: await insertInspiration(cardId, translations, minutes, category, uploadId, ratio, requestedSlot) });

  const [card] = await getDatabase().sql`WITH saved AS (
    INSERT INTO academy_card_videos (card_id, minutes, category, video_id, ratio)
    VALUES (${cardId}, ${minutes}, ${category}, ${uploadId ?? null}, ${ratio})
    ON CONFLICT (card_id) DO UPDATE SET minutes = EXCLUDED.minutes, category = EXCLUDED.category,
      video_id = COALESCE(EXCLUDED.video_id, academy_card_videos.video_id), ratio = COALESCE(EXCLUDED.ratio, academy_card_videos.ratio)
    RETURNING card_id AS id, copy_key AS "copyKey", minutes, category, video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"
  ), copy AS (
    INSERT INTO academy_card_copy (copy_key, translations)
    SELECT "copyKey", ${JSON.stringify(translations)}::jsonb FROM saved WHERE true
    ON CONFLICT (copy_key) DO UPDATE SET translations = EXCLUDED.translations, retry_after = NULL
    RETURNING copy_key AS "copyKey", translations
  ) SELECT saved.*, copy.translations FROM saved JOIN copy USING ("copyKey")`;
  return json({ card });
}

export default async function academyVideos(request) {
  try {
    const isAdmin = hasAdminSession(request.headers.get('cookie'));
    if (request.method === 'GET') {
      const key = process.env.DEEPL_AUTH_KEY?.trim();
      const translationAvailable = Boolean(key);
      try {
        let cards = await readCards();
        if (key && cards.some(({ translations }) => translations.pending) && await fillPendingCards(key).catch(() => false)) {
          cards = await readCards();
        }
        return json({ isAdmin, cards, translationAvailable });
      } catch {
        return json({ isAdmin, cards: null, translationAvailable });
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
