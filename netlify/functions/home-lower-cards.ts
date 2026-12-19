import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/netlify-db";
import { homeCardOverrides } from "../../db/schema";
import { homeMainSampleId, homeMainVideoUrl, homePreviewVideoUrl, homeSampleVideoLimit, homeSampleVideoPartBytes, homeSampleVideoPath, imageToVideoMainSampleId, isAddedImageToVideoThumbnailId, isHomePreviewSampleId, isHomeSampleVideoKey, isImageToVideoThumbnailId, isLipsyncCardId, isLipsyncExampleId, isLipsyncGallerySampleId, isLowerCardId, isStudioSampleThumbnailId, lowerCardAllowsVideo, lowerCardDescriptionLimit, lowerCardPhotoLimit, lowerCardTitleLimit } from "../../home-lower-card-config.mjs";
import { cardVideoLimit, readCardMedia, uploadCardMedia } from "../lib/card-media.mjs";
import { homeSampleVideoManifest, homeSampleVideoPart, homeSampleVideoStore, writeHomeSampleVideo } from "../lib/home-sample-video.mjs";
import { hasAdminSession } from "./gallery.mjs";

const photos = () => getStore({ name: "home-lower-card-photos", consistency: "strong" });
const database = () => drizzle({ client: getDatabase() });

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", Vary: "Cookie" } });
}

async function readMainVideo(request: Request, key: string, scope = homeMainSampleId) {
  const notFound = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!isHomeSampleVideoKey(key)) return notFound();
  const store = homeSampleVideoStore();
  const manifest = await homeSampleVideoManifest(store, key);
  if (!manifest?.ready || manifest.scope !== scope) return notFound();
  const { size, type } = manifest;
  if (!Number.isSafeInteger(size) || size < 1 || size > homeSampleVideoLimit || !["video/mp4", "video/webm"].includes(type)) return notFound();

  const headers = new Headers({ "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable, no-transform" });
  if (request.method === "HEAD") return new Response(null, { headers });
  const range = request.headers.get("range");
  const match = range && /^bytes=(\d*)-(\d*)$/i.exec(range);
  const start = match ? match[1] ? Number(match[1]) : Math.max(0, size - Math.min(Number(match[2]), homeSampleVideoPartBytes)) : 0;
  const end = Math.min(match?.[1] && match[2] ? Number(match[2]) : size - 1, size - 1, start + homeSampleVideoPartBytes - 1);
  if (range !== null && (!match || (!match[1] && !match[2]) || start > end)) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}`, "Cache-Control": "no-store" } });
  }
  if (range === null && size > homeSampleVideoPartBytes) return json({ error: "A byte range is required for this video" }, 400);

  const body = new Uint8Array(end - start + 1);
  for (let offset = start; offset <= end;) {
    const part = Math.floor(offset / homeSampleVideoPartBytes);
    const from = offset % homeSampleVideoPartBytes;
    const length = Math.min(end - offset + 1, homeSampleVideoPartBytes - from);
    const bytes = await store.get(homeSampleVideoPart(key, part), { type: "arrayBuffer" });
    if (!bytes || bytes.byteLength < from + length) return notFound();
    body.set(new Uint8Array(bytes, from, length), offset - start);
    offset += length;
  }
  headers.set("Content-Length", String(body.byteLength));
  if (range !== null) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  return new Response(body, { status: range === null ? 200 : 206, headers });
}

export default async function homeLowerCards(request: Request) {
  const url = new URL(request.url);
  const admin = hasAdminSession(request.headers.get("cookie"));
  try {
    const mainVideo = url.searchParams.get("main-video");
    if (mainVideo !== null && (request.method === "GET" || request.method === "HEAD")) return await readMainVideo(request, mainVideo);
    const previewVideo = url.searchParams.get("preview-video");
    if (previewVideo !== null && (request.method === "GET" || request.method === "HEAD")) {
      const id = url.searchParams.get("id");
      if (id === null || !isHomePreviewSampleId(id)) return json({ error: "Invalid card" }, 400);
      return await readMainVideo(request, previewVideo, id);
    }
    const studioVideo = url.searchParams.get("studio-video");
    if (studioVideo !== null && (request.method === "GET" || request.method === "HEAD")) {
      const id = url.searchParams.get("id");
      if (!isImageToVideoThumbnailId(id)) return json({ error: "Invalid card" }, 400);
      return await readMainVideo(request, studioVideo, id!);
    }
    if (request.method === "GET") {
      const photo = url.searchParams.get("image");
      if (isHomeSampleVideoKey(photo)) return new Response(null, { status: 307, headers: { Location: `${homeSampleVideoPath}${photo}` } });
      if (photo !== null) return await readCardMedia(photos, photo, request.headers.get("range"));
      if (url.searchParams.has("session")) return json({ admin });
      const overrides = await database().select().from(homeCardOverrides);
      return json({ overrides: admin ? overrides : overrides.map(({ id, title, description, photo, hidden }) =>
        hidden ? { id, hidden } : { id, title, description, photo, hidden }) });
    }
    if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
    if (!admin) return json({ error: "Admin login required" }, 401);
    if (request.headers.get("origin") !== url.origin) return json({ error: "Origin not allowed" }, 403);
    if (url.searchParams.has("sample-video")) {
      const id = url.searchParams.get("id") ?? homeMainSampleId;
      const mainSample = id === homeMainSampleId;
      const previewSample = isHomePreviewSampleId(id);
      const studioThumbnail = isImageToVideoThumbnailId(id);
      if (!mainSample && !studioThumbnail && !previewSample && !isLipsyncCardId(id)) return json({ error: "Invalid card" }, 400);
      let title: string | undefined;
      const finishType = request.headers.get("content-type");
      if (isLipsyncGallerySampleId(id) && url.searchParams.get("sample-video") === "finish" && finishType) {
        if (!/^multipart\/form-data\s*;/i.test(finishType) || Number(request.headers.get("content-length")) > 8192) return json({ error: "Invalid title" }, 400);
        const body = await request.arrayBuffer();
        if (body.byteLength > 8192) return json({ error: "Invalid title" }, 400);
        const form = await new Response(body, { headers: { "Content-Type": finishType } }).formData().catch(() => null);
        const name = form?.get("title");
        if (typeof name !== "string" || !name.trim() || name.length > lowerCardTitleLimit) return json({ error: "Invalid title" }, 400);
        title = name.trim();
      }
      return await writeHomeSampleVideo(request, url.searchParams, json, async (photo: string) => {
        if (mainSample) {
          const probe = await readMainVideo(new Request(request.url, { headers: { Range: "bytes=0-0" } }), photo);
          if (probe.status !== 206) return json({ error: "Main sample video is unreadable" }, 409);
        }
        const fields = mainSample ? { photo: homeMainVideoUrl(photo), hidden: false } : { photo, hidden: false, label: null, ...(title ? { title } : {}) };
        if (previewSample) {
          const probe = await readMainVideo(new Request(request.url, { headers: { Range: "bytes=0-0" } }), photo, id);
          if (probe.status !== 206) return json({ error: "Preview sample video is unreadable" }, 409);
          fields.photo = homePreviewVideoUrl(id, photo);
        }
        if (studioThumbnail) {
          const probe = await readMainVideo(new Request(request.url, { headers: { Range: "bytes=0-0" } }), photo, id);
          if (probe.status !== 206) return json({ error: "Studio sample video is unreadable" }, 409);
        }
        const [card] = await database().insert(homeCardOverrides).values({ id, ...fields })
          .onConflictDoUpdate({ target: homeCardOverrides.id, set: fields }).returning();
        return card ? json({ card }) : json({ error: "Card is hidden" }, 409);
      }, id);
    }
    const contentType = request.headers.get("content-type") ?? "";
    if (!/^multipart\/form-data\s*;/i.test(contentType)) return json({ error: "Expected form data" }, 415);
    const body = await request.arrayBuffer();
    if (body.byteLength > cardVideoLimit + 8192) return json({ error: "Upload too large" }, 413);
    const form = await new Response(body, { headers: { "Content-Type": contentType } }).formData().catch(() => null);
    const id = form?.get("id");
    const action = form?.get("action");
    if (!form || typeof id !== "string" || !isLowerCardId(id)) return json({ error: "Invalid card" }, 400);
    const mainSample = id === homeMainSampleId;
    const imageToVideoSample = id === imageToVideoMainSampleId;
    const previewSample = isHomePreviewSampleId(id);
    const addedThumbnail = isAddedImageToVideoThumbnailId(id);
    const studioSample = isStudioSampleThumbnailId(id);
    if (mainSample && action === "delete") {
      await database().delete(homeCardOverrides).where(eq(homeCardOverrides.id, id));
      return json({ card: { id, hidden: false, photo: null } });
    }
    if ((previewSample || imageToVideoSample || studioSample) && action === "delete") {
      const fields = { photo: null, hidden: imageToVideoSample || studioSample, label: null };
      const [card] = await database().insert(homeCardOverrides).values({ id, ...fields })
        .onConflictDoUpdate({ target: homeCardOverrides.id, set: fields }).returning();
      return json({ card });
    }
    if (addedThumbnail) return json({ error: "Expected video upload" }, 400);
    if (action === "restore") {
      const [card] = await database().update(homeCardOverrides).set({ hidden: false, label: null })
        .where(and(eq(homeCardOverrides.id, id), eq(homeCardOverrides.hidden, true))).returning();
      return card ? json({ card }) : json({ error: "Card not found" }, 404);
    }
    if (action === "delete") {
      const label = form.get("label");
      if (typeof label !== "string" || !label.trim() || label.length > lowerCardTitleLimit) return json({ error: "Invalid title" }, 400);
      const fields = { hidden: true, label: label.trim() };
      const [card] = await database().insert(homeCardOverrides).values({ id, ...fields })
        .onConflictDoUpdate({ target: homeCardOverrides.id, set: fields }).returning();
      return json({ card });
    }
    if (action !== "save") return json({ error: "Invalid change" }, 400);
    const title = form.get("title");
    const description = form.get("description");
    const photo = form.get("photo");
    if ((title !== null && (typeof title !== "string" || !title.trim() || title.length > lowerCardTitleLimit)) ||
        (description !== null && (typeof description !== "string" || description.length > lowerCardDescriptionLimit)) ||
        (title === null && description === null && photo === null)) return json({ error: "Invalid edit" }, 400);

    let photoKey: string | undefined;
    if (photo !== null) {
      if ((imageToVideoSample || isLipsyncExampleId(id)) && (!(photo instanceof File) || !["video/mp4", "video/webm"].includes(photo.type))) return json({ error: "Expected video" }, 400);
      if (isImageToVideoThumbnailId(id) && (!(photo instanceof File) || !["video/mp4", "video/webm"].includes(photo.type))) return json({ error: "Expected video" }, 415);
      const uploaded = await uploadCardMedia(photos, photo, lowerCardPhotoLimit, lowerCardAllowsVideo(id) && !(studioSample && id.startsWith("sample:ai-image:")));
      if (!uploaded.key) return json({ error: uploaded.error }, uploaded.status);
      photoKey = uploaded.key;
    }
    const unhideOnSave = mainSample || previewSample || ((imageToVideoSample || studioSample) && Boolean(photoKey));
    const fields = {
      ...(typeof title === "string" ? { title: title.trim() } : {}),
      ...(typeof description === "string" ? { description: description.trim() } : {}),
      ...(photoKey ? { photo: photoKey } : {}),
      ...(unhideOnSave ? { hidden: false, label: null } : {}),
    };
    const [card] = await database().insert(homeCardOverrides).values({ id, ...fields }).onConflictDoUpdate({
      target: homeCardOverrides.id, set: fields, setWhere: unhideOnSave ? undefined : eq(homeCardOverrides.hidden, false),
    }).returning();
    if (!card && photoKey) await photos().delete(photoKey).catch(() => {});
    return card ? json({ card }) : json({ error: "Card is hidden" }, 409);
  } catch {
    return json({ error: "Card settings unavailable" }, 503);
  }
}
