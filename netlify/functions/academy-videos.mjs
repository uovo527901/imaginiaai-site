import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import { isKoreanCardCopy, prepareCardCopy } from '../../academy/card-copy.mjs';
import { cardDurationPresets, cardDurationSeconds } from '../../academy/card-duration.mjs';
import { academyCards, inspirationCategories, inspirationPages, inspirationPageSize } from '../../academy/cards.mjs';
import { maxPosterBytes, maxVideoBytes, mediaStoreName, videoChunkBytes, videoIdPattern, videoTypes } from '../../academy/video-config.mjs';
import { translatePendingCardCopy } from '../lib/academy-card-translation.mjs';
import { hasAdminSession } from './gallery.mjs';

const builtInCards = new Map(academyCards.map((card) => [card.id, card]));
const categories = new Set(inspirationCategories.map(({ id }) => id));
const batchBodyLimit = 1024 * 1024;
const preparationBatchSize = 15;

class CardSaveError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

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
  const [card] = await getDatabase().sql`SELECT card_id AS id, copy_key AS "copyKey", translations,
    COALESCE(duration_seconds, minutes * 60) AS "durationSeconds", category,
    video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"
    FROM academy_card_videos JOIN academy_card_copy USING (copy_key) WHERE card_id = ${cardId}`;
  return card;
}

function readCards() {
  return getDatabase().sql`SELECT card_id AS id, copy_key AS "copyKey", translations,
    COALESCE(duration_seconds, minutes * 60) AS "durationSeconds", category,
    video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"
    FROM academy_card_videos JOIN academy_card_copy USING (copy_key)`;
}

function needsTranslation(translations) {
  return translations.sourceLanguage !== 'ko' || Boolean(translations.pending);
}

async function fillPendingCards(key) {
  const { sql } = getDatabase();
  const pending = await sql`UPDATE academy_card_copy SET retry_after = now() + interval '2 minutes'
    WHERE copy_key IN (SELECT copy_key FROM academy_card_copy WHERE
      (translations->>'sourceLanguage' IS DISTINCT FROM 'ko' OR translations ? 'pending')
      AND (retry_after IS NULL OR retry_after <= now()) ORDER BY retry_after NULLS FIRST, copy_key
      LIMIT 100 FOR UPDATE SKIP LOCKED)
    RETURNING copy_key, translations, retry_after::text`;
  if (!pending.length) return false;

  const copies = pending.map(({ copy_key, translations }) => prepareCardCopy(builtInCards.get(copy_key.slice('academy.card.'.length)) ?? {}, translations));
  const translated = await translatePendingCardCopy(copies, key);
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

const insertCard = 'INSERT INTO academy_card_videos (card_id, duration_seconds, category, video_id, ratio) VALUES ($1, $2, $3, $4, $5)';
const updateCard = `${insertCard}
    ON CONFLICT (card_id) DO UPDATE SET duration_seconds = EXCLUDED.duration_seconds, category = EXCLUDED.category,
      video_id = COALESCE(EXCLUDED.video_id, academy_card_videos.video_id),
      ratio = CASE WHEN EXCLUDED.video_id IS NULL THEN COALESCE(academy_card_videos.ratio, EXCLUDED.ratio) ELSE EXCLUDED.ratio END`;

const insertInspiration = `WITH latest AS (
      SELECT COALESCE(MAX(inspiration_slot), 0) AS slot FROM academy_card_videos
    ), target AS (
      SELECT slot, LEAST($7::integer, ((slot + $8::integer - 1) / $8::integer) * $8::integer + 1) AS first_slot
      FROM latest
    )
      INSERT INTO academy_card_videos (card_id, duration_seconds, category, video_id, ratio, inspiration_slot)
      SELECT $1, $2, $3, $4, $5, CASE WHEN next_slot < first_slot + $8::integer THEN next_slot ELSE slot + 1 END
      FROM target CROSS JOIN LATERAL (
        SELECT COALESCE(MAX(inspiration_slot) + 1, first_slot) AS next_slot FROM academy_card_videos
        WHERE inspiration_slot >= first_slot AND inspiration_slot < first_slot + $8::integer
      ) AS page ON CONFLICT (card_id) DO NOTHING`;

function cardWrite({ cardId, durationSeconds, category, uploadId, ratio, translations, requestedSlot, onlyIfMissing, previousCopy }) {
  if (previousCopy) {
    return { text: `UPDATE academy_card_copy SET translations = $2::jsonb, retry_after = NULL
      WHERE copy_key = $1 AND translations = $3::jsonb`,
    values: [previousCopy.copyKey, JSON.stringify(translations), JSON.stringify(previousCopy.translations)] };
  }
  const values = [cardId, durationSeconds, category, uploadId ?? null, ratio, JSON.stringify(translations)];
  if (requestedSlot) values.push(requestedSlot, inspirationPageSize);
  const statement = requestedSlot ? insertInspiration : onlyIfMissing ? `${insertCard} ON CONFLICT (card_id) DO NOTHING` : updateCard;
  return { values, text: `WITH saved AS (
    ${statement}
    RETURNING card_id AS id, copy_key AS "copyKey", COALESCE(duration_seconds, minutes * 60) AS "durationSeconds",
      category, video_id AS "videoId", ratio, inspiration_slot AS "inspirationSlot"
  ), copy AS (
    INSERT INTO academy_card_copy (copy_key, translations)
    SELECT "copyKey", $6::jsonb FROM saved WHERE true
    ON CONFLICT (copy_key) DO UPDATE SET translations = EXCLUDED.translations, retry_after = NULL
    RETURNING copy_key AS "copyKey", translations
  ) SELECT saved.*, copy.translations FROM saved JOIN copy USING ("copyKey")
  UNION ALL
  SELECT card_id, copy_key, COALESCE(duration_seconds, minutes * 60), category, video_id, ratio, inspiration_slot, translations
  FROM academy_card_videos JOIN academy_card_copy USING (copy_key)
  WHERE card_id = $1 AND NOT EXISTS (SELECT 1 FROM saved)` };
}

async function writeCards(prepared) {
  const statements = prepared.some(({ requestedSlot }) => requestedSlot)
    ? [{ text: "SELECT pg_advisory_xact_lock(hashtext('academy_inspiration_slots'))", values: [] }]
    : [];
  const offset = statements.length;
  statements.push(...prepared.map(cardWrite));
  const database = getDatabase();
  if (database.driver === 'serverless') {
    const results = await database.httpClient.transaction((sql) => statements.map(({ text, values }) => sql.query(text, values)));
    return results.slice(offset).map(([card]) => card);
  }
  const { pool } = database;
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const results = [];
      for (const statement of statements) results.push((await client.query(statement)).rows);
      await client.query('COMMIT');
      return results.slice(offset).map(([card]) => card);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

async function prepareCard({ cardId, title, description, durationSeconds, category, uploadId, inspirationPage }, findExisting) {
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDescription = typeof description === 'string' ? description.trim() : '';
  const creating = inspirationPage != null;
  const requestedSlot = Number.isSafeInteger(inspirationPage) ? (inspirationPage - inspirationPages.length - 1) * inspirationPageSize + 1 : 0;
  if (!categories.has(category) || !cleanTitle || !cleanDescription || cleanTitle.length > 120 || cleanDescription.length > 1000 ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(cleanTitle + cleanDescription) ||
    (uploadId != null && (typeof uploadId !== 'string' || !videoIdPattern.test(uploadId))) ||
    (creating && (!uploadId || cardId !== `inspiration-${uploadId}` ||
      requestedSlot < 1 || requestedSlot > 2_147_483_647 - inspirationPageSize))) {
    throw new CardSaveError('invalid-card');
  }
  const existing = await findExisting(cardId);
  const builtIn = builtInCards.get(cardId) ?? {};
  if (creating && existing) return { existing };
  if (!creating && !builtInCards.has(cardId) && !existing) throw new CardSaveError('invalid-card');
  const currentDuration = existing?.durationSeconds ?? cardDurationSeconds(builtIn);
  if ((!cardDurationPresets.includes(durationSeconds) && durationSeconds !== currentDuration) || (uploadId && durationSeconds === null)) {
    throw new CardSaveError('invalid-card');
  }
  if (![cleanTitle, cleanDescription].every(isKoreanCardCopy)) throw new CardSaveError('korean-copy-required');

  let ratio = existing?.ratio ?? builtIn.ratio ?? null;
  let publish;
  if (uploadId) {
    const store = mediaStore();
    const draft = await store.get(`${uploadId}/draft`, { type: 'json' });
    if (draft?.cardId !== cardId || Boolean(draft.creating) !== creating) throw new CardSaveError('invalid-upload');
    const { blobs } = await store.list({ prefix: `${uploadId}/` });
    const uploaded = new Set(blobs.map(({ key }) => key));
    const expected = Array.from({ length: Math.ceil(draft.size / videoChunkBytes) }, (_, index) => `${uploadId}/${index}`);
    if (![`${uploadId}/poster`, ...expected].every((key) => uploaded.has(key))) throw new CardSaveError('incomplete-upload', 409);
    publish = () => store.setJSON(`${uploadId}/published`, { size: draft.size, type: draft.type }, { onlyIfNew: true });
    ratio = draft.ratio;
  }

  const translations = prepareCardCopy(builtIn, existing?.translations, { title: cleanTitle, description: cleanDescription });
  return { cardId, durationSeconds, category, uploadId, ratio, requestedSlot, translations, publish };
}

async function saveCards(edits, coverAll = false) {
  const ids = edits.map((edit) => edit?.cardId);
  if (ids.some((id) => typeof id !== 'string') || new Set(ids).size !== edits.length) throw new CardSaveError('invalid-card');
  let findExisting = savedCard;
  const existingCards = coverAll ? new Map((await readCards()).map((card) => [card.id, card])) : null;
  if (existingCards) findExisting = (id) => existingCards.get(id);
  const prepared = [];
  for (let index = 0; index < edits.length; index += preparationBatchSize) {
    prepared.push(...await Promise.all(edits.slice(index, index + preparationBatchSize).map((edit) => prepareCard(edit, findExisting))));
  }
  const writes = prepared.filter(({ existing }) => !existing);
  const key = process.env.DEEPL_AUTH_KEY?.trim();
  if (existingCards) {
    const edited = new Set(ids);
    for (const card of existingCards.values()) {
      if (edited.has(card.id) || !needsTranslation(card.translations) || (!key && card.translations.sourceLanguage === 'ko')) continue;
      const translations = prepareCardCopy(builtInCards.get(card.id) ?? {}, card.translations);
      writes.push({ cardId: card.id, translations, previousCopy: card });
    }
    for (const card of builtInCards.values()) {
      if (existingCards.has(card.id) || edited.has(card.id)) continue;
      writes.push({ cardId: card.id, durationSeconds: cardDurationSeconds(card), category: card.category ?? 'marketing',
        ratio: card.ratio ?? null, translations: prepareCardCopy(card), onlyIfMissing: true });
    }
  }
  if (key) {
    try {
      const copies = await translatePendingCardCopy(writes.map(({ translations }) => translations), key);
      writes.forEach((card, index) => { card.translations = copies[index]; });
    } catch {
      throw new CardSaveError('translation-unavailable', 502);
    }
  }
  for (let index = 0; index < writes.length; index += preparationBatchSize) {
    await Promise.all(writes.slice(index, index + preparationBatchSize).map(({ publish }) => publish?.()));
  }
  const saved = writes.length ? (await writeCards(writes)).values() : [].values();
  if (coverAll) return readCards();
  return prepared.map(({ existing }) => existing ?? saved.next().value);
}

export default async function academyVideos(request) {
  try {
    const isAdmin = hasAdminSession(request.headers.get('cookie'));
    if (request.method === 'GET') {
      const key = process.env.DEEPL_AUTH_KEY?.trim();
      const translationAvailable = Boolean(key);
      try {
        let cards = await readCards();
        if (key && cards.some(({ translations }) => needsTranslation(translations)) &&
          await fillPendingCards(key).catch(() => false)) {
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
    const size = Buffer.byteLength(raw);
    if (size > batchBodyLimit) return json({ error: 'invalid-card' }, 413);
    const body = JSON.parse(raw);
    if (body?.action === 'save-all') {
      if (!Array.isArray(body.cards)) return json({ error: 'invalid-card' }, 400);
      return json({ cards: await saveCards(body.cards, true) });
    }
    if (size > 8192) return json({ error: 'invalid-card' }, 413);
    if (body?.action === 'start') return await startUpload(body);
    if (body?.action === 'save') {
      const [card] = await saveCards([body]);
      return json({ card });
    }
    return json({ error: 'invalid-card' }, 400);
  } catch (error) {
    if (error instanceof CardSaveError) return json({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return json({ error: 'invalid-card' }, 400);
    return json({ error: 'storage-error' }, 500);
  }
}
