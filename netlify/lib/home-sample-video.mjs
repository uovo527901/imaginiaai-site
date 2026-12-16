import { getStore } from "@netlify/blobs";
import { homeSampleVideoLimit, homeSampleVideoPartBytes, isHomeSampleVideoKey } from "../../home-lower-card-config.mjs";

const videoFormats = new Map([["video/mp4", "mp4"], ["video/webm", "webm"]]);
export const homeSampleVideoStore = () => getStore({ name: "home-sample-videos", consistency: "strong" });
export const homeSampleVideoManifest = (store, key) => store.get(`${key}/manifest`, { type: "json" });
export const homeSampleVideoPart = (key, part) => `${key}/part-${part}`;

function matchesType(bytes, type) {
  const decoder = new TextDecoder();
  if (type === "video/mp4") return decoder.decode(bytes.subarray(4, 8)) === "ftyp";
  return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3 &&
    decoder.decode(bytes.subarray(4, 256)).includes("webm");
}

export async function writeHomeSampleVideo(request, params, json, save, scope) {
  const operation = params.get("sample-video");
  const store = homeSampleVideoStore();
  const invalid = () => json({ error: "Invalid video upload" }, 400);
  if (operation === "start") {
    const type = params.get("type");
    const size = Number(params.get("size"));
    const extension = videoFormats.get(type);
    if (!extension || !Number.isSafeInteger(size) || size < 12) return invalid();
    if (size > homeSampleVideoLimit) return json({ error: "Upload too large" }, 413);
    const key = `home-sample-${crypto.randomUUID()}.${extension}`;
    await store.setJSON(`${key}/manifest`, { type, size, ready: false, scope });
    return json({ key }, 201);
  }

  const key = params.get("key");
  if (!isHomeSampleVideoKey(key)) return invalid();
  const manifest = await homeSampleVideoManifest(store, key);
  if (!manifest || manifest.scope !== scope) return invalid();
  if (operation === "part") {
    const value = params.get("part");
    if (manifest.ready || !/^(0|[1-9]\d?)$/.test(value ?? "") || request.headers.get("content-type") !== "application/octet-stream") return invalid();
    const part = Number(value);
    const expected = Math.min(homeSampleVideoPartBytes, manifest.size - part * homeSampleVideoPartBytes);
    if (expected <= 0) return invalid();
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.byteLength !== expected || (part === 0 && !matchesType(bytes, manifest.type))) return invalid();
    await store.set(homeSampleVideoPart(key, part), bytes, { onlyIfNew: true });
    return json({ ok: true });
  }
  if (operation !== "finish") return invalid();
  if (!manifest.ready) {
    const parts = await Promise.all(Array.from({ length: Math.ceil(manifest.size / homeSampleVideoPartBytes) }, (_, part) =>
      store.getMetadata(homeSampleVideoPart(key, part))));
    if (!parts.every(Boolean)) return json({ error: "Incomplete video upload" }, 409);
    await store.setJSON(`${key}/manifest`, { ...manifest, ready: true });
  }
  return save(key);
}
