import { randomUUID } from "node:crypto";
import { uploadChunkBytes } from "../../academy/tool-config.mjs";
import { homeSampleVideoLimit } from "../../home-lower-card-config.mjs";
import { lipsyncAudioRate, maxLipsyncAudioSeconds } from "../../lipsync-models.mjs";
import { findUpload, toolStore } from "../lib/academy-tool-media.mjs";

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

export function createLipsyncUploads(getStore = toolStore) {
  return async function lipsyncUploads(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    const invalid = () => json({ error: "립싱크에 사용할 파일을 확인해 주세요." }, 400);
    if (origin && origin !== url.origin) return json({ error: "같은 사이트에서 다시 요청해 주세요." }, 403);
    try {
      if (request.method === "POST") {
        if (request.headers.get("content-type")?.split(";", 1)[0] !== "application/json" || Number(request.headers.get("content-length")) > 512) return invalid();
        const raw = await request.text();
        if (raw.length > 512) return invalid();
        const { kind, type, size } = JSON.parse(raw) ?? {};
        if (typeof kind !== "string" || !Object.hasOwn(types, kind) || !types[kind].includes(type) || !Number.isSafeInteger(size) ||
          (kind === "audio" ? size <= 44 || size > maxAudioBytes || size % 2 !== 0 : size < 12 || size > homeSampleVideoLimit)) return invalid();
        const id = `${Date.now()}-${randomUUID()}`;
        await getStore().setJSON(`uploads/${id}/manifest`, { kind: `lipsync-${kind}`, type, size });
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
