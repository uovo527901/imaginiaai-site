import { randomUUID } from "node:crypto";

export const cardVideoLimit = 4_000_000;
const types = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", webm: "video/webm" };

export async function uploadCardMedia(store, file, photoLimit, videoAllowed = true) {
  if (!(file instanceof File) || !file.size) return { error: "Invalid media", status: 400 };
  const video = file.type.startsWith("video/");
  if (video && !videoAllowed) return { error: "Video not allowed", status: 415 };
  if (file.size > (video ? cardVideoLimit : photoLimit)) return { error: "Upload too large", status: 413 };
  const bytes = Buffer.from(await file.arrayBuffer());
  const format = bytes.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpg"
    : bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "png"
    : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" ? "webp"
    : bytes.toString("ascii", 4, 8) === "ftyp" ? "mp4"
    : bytes.subarray(0, 4).toString("hex") === "1a45dfa3" && bytes.subarray(4, 256).includes(Buffer.from("webm")) ? "webm"
    : null;
  if (!format || types[format] !== file.type) return { error: "Invalid media format", status: 415 };
  const key = `${randomUUID()}.${format}`;
  await store().set(key, file);
  return { key };
}

export async function readCardMedia(store, key, range) {
  const format = /^[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/.exec(key)?.[1];
  if (!format) return new Response(null, { status: 404 });
  const type = types[format];
  const headers = {
    "Content-Type": type, "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  if (type.startsWith("video/")) {
    const bytes = await store().get(key, { type: "arrayBuffer" });
    if (!bytes) return new Response(null, { status: 404 });
    const size = bytes.byteLength;
    headers["Accept-Ranges"] = "bytes";
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
      const end = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
      if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || start > end) {
        return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      }
      return new Response(bytes.slice(start, end + 1), { status: 206, headers: {
        ...headers, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${size}`,
      } });
    }
    return new Response(bytes, { headers: { ...headers, "Content-Length": String(size) } });
  }
  const image = await store().get(key, { type: "stream" });
  return image ? new Response(image, { headers }) : new Response(null, { status: 404 });
}
