import { getStore } from "@netlify/blobs";
import { maxTutorialBytes, tutorialPath } from "../../kling/previs-tutorial.mjs";
import { hasAdminSession } from "./gallery.mjs";

const videoKey = "tutorial.mp4";
const noCache = { "Cache-Control": "no-store" };
const tutorialStore = () => getStore({ name: "previs-tutorial", consistency: "strong" });

function videoResponse(request, bytes) {
  if (!bytes) return new Response(null, { status: 404, headers: noCache });

  const size = bytes.byteLength;
  const headers = {
    ...noCache,
    "Accept-Ranges": "bytes",
    "Content-Type": "video/mp4",
    "X-Content-Type-Options": "nosniff",
  };
  if (request.method === "HEAD") {
    return new Response(null, { headers: { ...headers, "Content-Length": String(size) } });
  }

  const range = request.headers.get("range");
  if (range === null) {
    return new Response(bytes, { headers: { ...headers, "Content-Length": String(size) } });
  }

  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
    if (start <= end) {
      return new Response(bytes.slice(start, end + 1), {
        status: 206,
        headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
      });
    }
  }
  return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
}

export default async function previsTutorial(request) {
  const url = new URL(request.url);
  const { method, headers } = request;
  const isVideo = url.searchParams.has("video");
  const allowed = isVideo ? ["GET", "HEAD"] : ["GET", "PUT"];
  if (!allowed.includes(method)) return new Response(null, { status: 405, headers: { Allow: allowed.join(", ") } });

  try {
    if (isVideo) return videoResponse(request, await tutorialStore().get(videoKey, { type: "arrayBuffer" }));

    const isAdmin = hasAdminSession(headers.get("cookie"));
    if (method === "GET") {
      return Response.json({ hasVideo: Boolean(await tutorialStore().getMetadata(videoKey)), isAdmin }, {
        headers: { ...noCache, Vary: "Cookie" },
      });
    }

    if (!isAdmin) return new Response(null, { status: 401, headers: noCache });
    if (headers.has("origin") && headers.get("origin") !== url.origin) return new Response(null, { status: 403, headers: noCache });
    if (headers.get("content-type") !== "video/mp4") return new Response(null, { status: 415, headers: noCache });
    if (Number(headers.get("content-length")) > maxTutorialBytes) return new Response(null, { status: 413, headers: noCache });
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > maxTutorialBytes) return new Response(null, { status: 413, headers: noCache });
    if (bytes.byteLength < 12 || Buffer.from(bytes, 4, 4).toString("ascii") !== "ftyp") return new Response(null, { status: 422, headers: noCache });

    await tutorialStore().set(videoKey, bytes);
    return new Response(null, { status: 204, headers: noCache });
  } catch {
    return new Response(null, { status: 503, headers: noCache });
  }
}

export const config = { path: tutorialPath };
