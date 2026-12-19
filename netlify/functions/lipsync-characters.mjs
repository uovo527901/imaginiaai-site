import { randomUUID } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { getUser } from "@netlify/identity";
import { characterByteLimit, characterExtension, characterLimit, characterNameLimit, characterPartBytes, characterPath } from "../../lipsync-character-config.mjs";
import { characterStore, countParts, manifestKey, mediaIdPattern, partKey, uploadLifetime } from "../lib/lipsync-characters.mjs";

const cardIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const privateHeaders = { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff" };
const json = (body, status = 200) => Response.json(body, { status, headers: privateHeaders });
const problem = (error, status) => json({ error }, status);
const invalid = () => problem("캐릭터 이름과 파일을 확인해 주세요.", 400);
const missing = () => problem("캐릭터를 찾을 수 없습니다.", 404);
const full = () => problem(`캐릭터는 최대 ${characterLimit}명까지 저장할 수 있습니다.`, 409);
const publicCard = row => ({ id: row.id, name: row.name, type: row.media_type,
  url: `${characterPath}?${new URLSearchParams({ id: row.id, version: row.media_id })}` });

function matchesMedia(bytes, type) {
  const container = bytes.toString("ascii", 4, 8);
  switch (type) {
    case "image/jpeg": return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
    case "image/png": return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    case "image/webp": return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    case "video/mp4": return container === "ftyp";
    case "video/quicktime": return ["ftyp", "moov", "wide", "mdat"].includes(container);
    case "video/webm": return bytes.subarray(0, 4).toString("hex") === "1a45dfa3";
    default: return false;
  }
}

function readRange(header, size) {
  if (header === null) return [0, size - 1];
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end && end < size ? [start, end] : null;
}

function mediaResponse(request, row, store) {
  const rangeHeader = request.headers.get("range");
  const range = readRange(rangeHeader, row.media_size);
  const headers = { ...privateHeaders, "Accept-Ranges": "bytes", "Cross-Origin-Resource-Policy": "same-origin",
    "Content-Security-Policy": "default-src 'none'; sandbox" };
  if (!range) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${row.media_size}` } });
  const [start, end] = range;
  const status = rangeHeader === null ? 200 : 206;
  headers["Content-Type"] = row.media_type === "video/quicktime" ? "video/mp4" : row.media_type;
  headers["Content-Length"] = String(end - start + 1);
  if (status === 206) headers["Content-Range"] = `bytes ${start}-${end}/${row.media_size}`;
  let offset = start;
  const stream = new ReadableStream({ async pull(controller) {
    const part = Math.floor(offset / characterPartBytes);
    const bytes = await store.get(partKey(row.media_id, part), { type: "arrayBuffer" });
    if (!bytes?.byteLength) throw new Error("Missing character media");
    const first = offset % characterPartBytes;
    const length = Math.min(bytes.byteLength - first, end - offset + 1);
    if (length <= 0) throw new Error("Incomplete character media");
    controller.enqueue(new Uint8Array(bytes, first, length));
    offset += length;
    if (offset > end) controller.close();
  } });
  return new Response(stream, { status, headers });
}

async function readManifest(store, owner, id) {
  if (typeof id !== "string" || !mediaIdPattern.test(id) || Date.now() - Number(id.slice(0, 13)) >= uploadLifetime) return null;
  const manifest = await store.get(manifestKey(id), { type: "json" });
  return manifest?.owner === owner ? manifest : null;
}

async function saveCard(sql, owner, id, name, upload, manifest) {
  if (id) {
    const [row] = await sql`UPDATE lipsync_characters SET name = ${name}, media_id = COALESCE(${upload ?? null}, media_id),
      media_type = COALESCE(${manifest?.type ?? null}, media_type), media_size = COALESCE(${manifest?.size ?? null}, media_size)
      WHERE owner_id = ${owner} AND id = ${id} RETURNING id, name, media_type, media_id`;
    return row ? json({ card: publicCard(row) }) : missing();
  }
  const newId = randomUUID();
  for (let attempt = 0; attempt < characterLimit; attempt += 1) {
    const [row] = await sql`INSERT INTO lipsync_characters (id, owner_id, slot, name, media_id, media_type, media_size)
      SELECT ${newId}, ${owner}, available.slot, ${name}, ${upload}, ${manifest.type}, ${manifest.size}
      FROM generate_series(1, ${characterLimit}::integer) AS available(slot)
      WHERE NOT EXISTS (SELECT 1 FROM lipsync_characters WHERE owner_id = ${owner} AND slot = available.slot)
      ORDER BY available.slot LIMIT 1 ON CONFLICT DO NOTHING RETURNING id, name, media_type, media_id`;
    if (row) return json({ card: publicCard(row) }, 201);
    const [existing] = await sql`SELECT id, name, media_type, media_id FROM lipsync_characters WHERE owner_id = ${owner} AND media_id = ${upload}`;
    if (existing) return json({ card: publicCard(existing) });
    const [last] = await sql`SELECT id FROM lipsync_characters WHERE owner_id = ${owner} LIMIT 1 OFFSET ${characterLimit - 1}`;
    if (last) return full();
  }
  return problem("다른 저장 요청이 처리 중입니다. 다시 시도해 주세요.", 409);
}

export function createCharacterHandler({ getMember = getUser, getDb = getDatabase, getMedia = characterStore } = {}) {
  return async function characters(request) {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (id !== null && !cardIdPattern.test(id)) return missing();
    if (request.method !== "GET" && request.headers.get("origin") !== url.origin) return problem("같은 사이트에서 다시 요청해 주세요.", 403);
    try {
      const member = await getMember();
      if (!member?.confirmedAt || !member.id) return problem("로그인한 회원만 이용할 수 있습니다.", 401);
      const owner = member.id;
      const { sql } = getDb();
      if (request.method === "GET") {
        if (!id) {
          const rows = await sql`SELECT id, name, media_type, media_id FROM lipsync_characters
            WHERE owner_id = ${owner} ORDER BY created_at, id`;
          return json({ member: owner, cards: rows.map(publicCard) });
        }
        const version = url.searchParams.get("version");
        if (!mediaIdPattern.test(version ?? "")) return missing();
        const [row] = await sql`SELECT media_id, media_type, media_size FROM lipsync_characters
          WHERE owner_id = ${owner} AND id = ${id} AND media_id = ${version}`;
        return row ? mediaResponse(request, row, getMedia()) : missing();
      }
      if (request.method === "DELETE") {
        if (!id) return missing();
        const [row] = await sql`DELETE FROM lipsync_characters WHERE owner_id = ${owner} AND id = ${id} RETURNING id`;
        return row ? json({ deleted: row.id }) : missing();
      }
      if (request.method === "PUT") {
        if (request.headers.get("content-type") !== "application/octet-stream" || Number(request.headers.get("content-length")) > characterPartBytes) return invalid();
        const upload = url.searchParams.get("upload");
        const part = url.searchParams.get("part");
        if (!/^\d$/.test(part ?? "")) return invalid();
        const store = getMedia();
        const manifest = await readManifest(store, owner, upload);
        if (!manifest) return missing();
        const expected = Math.min(characterPartBytes, manifest.size - Number(part) * characterPartBytes);
        const bytes = Buffer.from(await request.arrayBuffer());
        if (expected <= 0 || bytes.length !== expected || (part === "0" && !matchesMedia(bytes, manifest.type))) return invalid();
        await store.set(partKey(upload, part), bytes, { onlyIfNew: true });
        return json({ ok: true });
      }
      if (request.method !== "POST") return problem("지원하지 않는 요청입니다.", 405);
      if (request.headers.get("content-type") !== "application/json" || Number(request.headers.get("content-length")) > 1024) return invalid();
      const raw = await request.text();
      if (Buffer.byteLength(raw) > 1024) return invalid();
      const { action, name, type, size, upload } = JSON.parse(raw) ?? {};
      if (action === "start") {
        if (!characterExtension(type) || !Number.isSafeInteger(size) || size < 12 || size > characterByteLimit) return invalid();
        if (id) {
          const [row] = await sql`SELECT id FROM lipsync_characters WHERE owner_id = ${owner} AND id = ${id}`;
          if (!row) return missing();
        } else {
          const [last] = await sql`SELECT id FROM lipsync_characters WHERE owner_id = ${owner} LIMIT 1 OFFSET ${characterLimit - 1}`;
          if (last) return full();
        }
        const key = `${Date.now()}-${randomUUID()}`;
        await getMedia().setJSON(manifestKey(key), { owner, id, type, size });
        return json({ upload: key }, 201);
      }
      const title = typeof name === "string" ? name.trim() : "";
      if (action !== "save" || !title || title.length > characterNameLimit || /[\u0000-\u001f\u007f]/.test(title) || (!id && !upload)) return invalid();
      let manifest;
      if (upload != null) {
        const store = getMedia();
        manifest = await readManifest(store, owner, upload);
        if (!manifest || manifest.id !== id) return missing();
        const parts = await Promise.all(Array.from({ length: countParts(manifest.size) }, (_, part) => store.getMetadata(partKey(upload, part))));
        if (!parts.every(Boolean)) return invalid();
      }
      return await saveCard(sql, owner, id, title, upload, manifest);
    } catch (error) {
      if (error instanceof SyntaxError) return invalid();
      return problem("캐릭터를 불러오거나 저장하지 못했습니다. 다시 시도해 주세요.", 503);
    }
  };
}

export default createCharacterHandler();
export const config = { path: "/api/lipsync-characters", method: ["GET", "POST", "PUT", "DELETE"], rateLimit: { windowLimit: 220, windowSize: 60, aggregateBy: ["ip", "domain"] } };
