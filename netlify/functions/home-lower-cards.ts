import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/netlify-db";
import { homeCardOverrides } from "../../db/schema";
import { homeMainSampleId, homeSampleVideoPath, imageToVideoMainSampleId, isAddedImageToVideoThumbnailId, isHomePreviewSampleId, isHomeSampleVideoKey, isImageToVideoThumbnailId, isLipsyncCardId, isLipsyncExampleId, isLowerCardId, lowerCardAllowsVideo, lowerCardDescriptionLimit, lowerCardPhotoLimit, lowerCardTitleLimit } from "../../home-lower-card-config.mjs";
import { cardVideoLimit, readCardMedia, uploadCardMedia } from "../lib/card-media.mjs";
import { writeHomeSampleVideo } from "../lib/home-sample-video.mjs";
import { hasAdminSession } from "./gallery.mjs";

const photos = () => getStore({ name: "home-lower-card-photos", consistency: "strong" });
const database = () => drizzle({ client: getDatabase() });

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", Vary: "Cookie" } });
}

export default async function homeLowerCards(request: Request) {
  const url = new URL(request.url);
  const admin = hasAdminSession(request.headers.get("cookie"));
  try {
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
      const studioThumbnail = isImageToVideoThumbnailId(id);
      if (!mainSample && !studioThumbnail && !isHomePreviewSampleId(id) && !isLipsyncCardId(id)) return json({ error: "Invalid card" }, 400);
      return await writeHomeSampleVideo(request, url.searchParams, json, async (photo: string) => {
        const fields = { photo, hidden: false, label: null };
        const [card] = await database().insert(homeCardOverrides).values({ id, ...fields }).onConflictDoUpdate({
          target: homeCardOverrides.id, set: fields, setWhere: studioThumbnail ? eq(homeCardOverrides.hidden, false) : undefined,
        }).returning();
        return card ? json({ card }) : json({ error: "Card is hidden" }, 409);
      }, mainSample ? undefined : id);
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
    if ((mainSample || addedThumbnail) && action === "delete") {
      await database().delete(homeCardOverrides).where(eq(homeCardOverrides.id, id));
      return json({ card: { id, hidden: false, photo: null } });
    }
    if (addedThumbnail) return json({ error: "Expected video upload" }, 400);
    if ((previewSample || imageToVideoSample) && action === "delete") {
      const fields = { photo: null, hidden: imageToVideoSample, label: null };
      const [card] = await database().insert(homeCardOverrides).values({ id, ...fields })
        .onConflictDoUpdate({ target: homeCardOverrides.id, set: fields }).returning();
      return json({ card });
    }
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
      const uploaded = await uploadCardMedia(photos, photo, lowerCardPhotoLimit, lowerCardAllowsVideo(id));
      if (!uploaded.key) return json({ error: uploaded.error }, uploaded.status);
      photoKey = uploaded.key;
    }
    const unhideOnSave = mainSample || previewSample || (imageToVideoSample && Boolean(photoKey));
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
