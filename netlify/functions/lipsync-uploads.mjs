import { randomUUID } from "node:crypto";
import { uploadChunkBytes } from "../../academy/tool-config.mjs";
import { homeSampleVideoLimit, homeSampleVideoPath, isHomeSampleVideoKey, lowerCardEndpoint } from "../../home-lower-card-config.mjs";
import { lipsyncAudioRate, maxLipsyncAudioSeconds } from "../../lipsync-models.mjs";
import { findUpload, partCount, toolStore } from "../lib/academy-tool-media.mjs";
import { lipsyncFileExtension } from "../lib/lipsync-inputs.mjs";
import { hasAdminSession } from "./gallery.mjs";

const types = {
  image: ["image/jpeg", "image/png", "image/webp"],
  video: ["video/mp4", "video/quicktime", "video/webm"],
  audio: ["audio/wav"],
};
const maxAudioBytes = 44 + 2 * lipsyncAudioRate * maxLipsyncAudioSeconds;
const json = (body, status) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function validHeader(bytes, type, size) {
  const ascii = (start, end) => bytes.toString("ascii", start, end);
  switch (type) {
    case "image/jpeg": return bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    case "image/png": return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case "image/webp": return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    case "video/mp4": return ascii(4, 8) === "ftyp";
    case "video/quicktime": return ["ftyp", "moov", "wide", "mdat"].includes(ascii(4, 8));
    case "video/webm": return bytes.subarray(0, 4).toString("hex") === "1a45dfa3";
    case "audio/wav": return bytes.length > 44 && ascii(0, 4) === "RIFF" && ascii(8, 16) === "WAVEfmt " &&
      bytes.readUInt32LE(4) === size - 8 && bytes.readUInt32LE(16) === 16 && bytes.readUInt16LE(20) === 1 &&
      bytes.readUInt16LE(22) === 1 && bytes.readUInt32LE(24) === lipsyncAudioRate && bytes.readUInt32LE(28) === lipsyncAudioRate * 2 &&
      bytes.readUInt16LE(32) === 2 && bytes.readUInt16LE(34) === 16 && ascii(36, 40) === "data" && bytes.readUInt32LE(40) === size - 44;
    default: return false;
  }
}

function publicSampleUrl(path, origin) {
  if (typeof path !== "string" || !path.startsWith("/")) return null;
  const url = URL.parse(path, origin);
  if (url?.protocol !== "https:" || url.origin !== origin || url.username || url.password || url.hash) return null;
  if (url.pathname === lowerCardEndpoint && url.searchParams.size === 1 &&
      /^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/.test(url.searchParams.get("image") ?? "")) return url;
  if (!url.search && (/^\/lipsync-media\/sample-(?:1[0-8]|[1-9])\.webp$/.test(url.pathname) ||
      (url.pathname.startsWith(homeSampleVideoPath) && isHomeSampleVideoKey(url.pathname.slice(homeSampleVideoPath.length))))) return url;
  return null;
}

async function readPublicSample(url, kind, fetcher) {
  const response = await fetcher(url.href, { credentials: "omit", redirect: "error", signal: AbortSignal.timeout(12_000) });
  const type = response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (response.status !== 200 || !types[kind].includes(type) || !response.body || Number(response.headers.get("content-length")) > homeSampleVideoLimit) {
    await response.body?.cancel().catch(() => {});
    return null;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > homeSampleVideoLimit) return null;
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const bytes = Buffer.concat(chunks, size);
  return size >= 12 && validHeader(bytes, type, size) ? { bytes, type, size } : null;
}

export function createLipsyncUploads(getStore = toolStore, fetcher = fetch, verifyAdmin = hasAdminSession) {
  return async function lipsyncUploads(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    const invalid = () => json({ error: "립싱크에 사용할 파일을 확인해 주세요." }, 400);
    if (origin && origin !== url.origin) return json({ error: "같은 사이트에서 다시 요청해 주세요." }, 403);
    if (!verifyAdmin(request.headers.get("cookie"))) return json({ code: "admin", error: "관리자만 생성할 수 있습니다. 관리자 계정으로 로그인해 주세요." }, 401);
    try {
      if (request.method === "POST") {
        if (request.headers.get("content-type")?.split(";", 1)[0] !== "application/json" || Number(request.headers.get("content-length")) > 512) return invalid();
        const raw = await request.text();
        if (raw.length > 512) return invalid();
        const { kind, type, size, extension, sourcePath } = JSON.parse(raw) ?? {};
        if (sourcePath !== undefined) {
          const path = publicSampleUrl(sourcePath, url.origin);
          if (!path || !["image", "video"].includes(kind)) return invalid();
          const sample = await readPublicSample(path, kind, fetcher).catch(() => null);
          if (!sample) return json({ error: "샘플 파일을 서버에서 불러오지 못했습니다." }, 422);
          const id = `${Date.now()}-${randomUUID()}`;
          const store = getStore();
          const fileExtension = lipsyncFileExtension(sample.type, (path.searchParams.get("image") ?? path.pathname).split(".").at(-1));
          await Promise.all(Array.from({ length: partCount(sample.size) }, (_, part) =>
            store.set(`uploads/${id}/part-${part}`, sample.bytes.subarray(part * uploadChunkBytes, (part + 1) * uploadChunkBytes))));
          await store.setJSON(`uploads/${id}/manifest`, { kind: `lipsync-${kind}`, type: sample.type, size: sample.size, fileExtension });
          return json({ id }, 201);
        }
        if (typeof kind !== "string" || !Object.hasOwn(types, kind) || !types[kind].includes(type) || !Number.isSafeInteger(size) ||
          (kind === "audio" ? size <= 44 || size > maxAudioBytes || size % 2 !== 0 : size < 12 || size > homeSampleVideoLimit)) return invalid();
        const id = `${Date.now()}-${randomUUID()}`;
        await getStore().setJSON(`uploads/${id}/manifest`, { kind: `lipsync-${kind}`, type, size, fileExtension: lipsyncFileExtension(type, extension) });
        return json({ id }, 201);
      }
      if (request.method === "PUT") {
        if (request.headers.get("content-type") !== "application/octet-stream" || Number(request.headers.get("content-length")) > uploadChunkBytes) return invalid();
        const id = url.searchParams.get("id");
        const part = url.searchParams.get("part");
        if (!/^(0|[1-9]\d?)$/.test(part ?? "")) return invalid();
        const store = getStore();
        const manifest = await findUpload(store, id);
        if (!manifest?.kind?.startsWith("lipsync-") || manifest.extension) return invalid();
        const expected = Math.min(uploadChunkBytes, manifest.size - Number(part) * uploadChunkBytes);
        if (expected <= 0) return invalid();
        const bytes = Buffer.from(await request.arrayBuffer());
        if (bytes.length !== expected || (part === "0" && !validHeader(bytes, manifest.type, manifest.size))) return invalid();
        await store.set(`uploads/${id}/part-${part}`, bytes, { onlyIfNew: true });
        return json({ ok: true });
      }
      return new Response(null, { status: 405, headers: { Allow: "POST, PUT" } });
    } catch (error) {
      return error instanceof SyntaxError ? invalid() : json({ error: "파일을 저장하지 못했습니다. 다시 시도해 주세요." }, 503);
    }
  };
}

export default createLipsyncUploads();
export const config = {
  path: "/api/lipsync-uploads",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
