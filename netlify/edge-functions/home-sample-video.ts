import type { Config } from "@netlify/edge-functions";
import { homeSampleVideoPartBytes, homeSampleVideoPath, isHomeSampleVideoKey } from "../../home-lower-card-config.mjs";
import { homeSampleVideoManifest, homeSampleVideoPart, homeSampleVideoStore } from "../lib/home-sample-video.mjs";

function videoRange(header: string | null, size: number) {
  if (header === null) return { start: 0, end: size - 1 };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end ? { start, end } : null;
}

function streamVideo(store: ReturnType<typeof homeSampleVideoStore>, key: string, start: number, end: number) {
  let offset = start;
  let cancelled = false;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const part = Math.floor(offset / homeSampleVideoPartBytes);
      const bytes = await store.get(homeSampleVideoPart(key, part), { type: "arrayBuffer" });
      if (cancelled) return;
      const from = offset % homeSampleVideoPartBytes;
      const length = Math.min(end - offset + 1, homeSampleVideoPartBytes - from);
      if (!bytes || bytes.byteLength < from + length) throw new Error("Missing sample video bytes");
      controller.enqueue(new Uint8Array(bytes, from, length));
      offset += length;
      if (offset > end) controller.close();
    },
    cancel() { cancelled = true; },
  });
}

export default async function homeSampleVideo(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  const key = new URL(request.url).pathname.slice(homeSampleVideoPath.length);
  if (!isHomeSampleVideoKey(key)) return new Response(null, { status: 404 });
  const store = homeSampleVideoStore();
  const manifest = await homeSampleVideoManifest(store, key);
  if (!manifest?.ready) return new Response(null, { status: 404 });

  const range = request.headers.get("range");
  const bytes = videoRange(range, manifest.size);
  const headers = new Headers({ "Accept-Ranges": "bytes" });
  if (!bytes) {
    headers.set("Content-Range", `bytes */${manifest.size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Type", manifest.type);
  headers.set("Content-Length", String(bytes.end - bytes.start + 1));
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  if (range) headers.set("Content-Range", `bytes ${bytes.start}-${bytes.end}/${manifest.size}`);
  return new Response(request.method === "HEAD" ? null : streamVideo(store, key, bytes.start, bytes.end), { status: range ? 206 : 200, headers });
}

export const config: Config = { path: `${homeSampleVideoPath}*` };
