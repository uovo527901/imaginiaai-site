import { randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/netlify-db";
import { homeCardOverrides } from "../../db/schema";
import { isLowerCardId, lowerCardDescriptionLimit, lowerCardPhotoLimit, lowerCardTitleLimit } from "../../home-lower-card-config.mjs";
import { hasAdminSession } from "./gallery.mjs";

const photoTypes = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const photos = () => getStore({ name: "home-lower-card-photos", consistency: "strong" });
const database = () => drizzle({ client: getDatabase() });

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", Vary: "Cookie" } });
}

function photoFormat(bytes: Buffer) {
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

async function readPhoto(key: string) {
  const match = /^[a-f0-9-]{36}\.(jpg|png|webp)$/.exec(key);
  if (!match) return new Response(null, { status: 404 });
  const photo = await photos().get(key, { type: "stream" });
  if (!photo) return new Response(null, { status: 404 });
  return new Response(photo, { headers: {
    "Content-Type": photoTypes[match[1] as keyof typeof photoTypes],
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  } });
}

export default async function homeLowerCards(request: Request) {
  const url = new URL(request.url);
  const admin = hasAdminSession(request.headers.get("cookie"));
  try {
    if (request.method === "GET") {
      const photo = url.searchParams.get("image");
      if (photo !== null) return await readPhoto(photo);
      if (url.searchParams.has("session")) return json({ admin });
      const overrides = await database().select().from(homeCardOverrides);
      return json({ overrides: admin ? overrides : overrides.map(({ id, title, description, photo, hidden }) =>
        hidden ? { id, hidden } : { id, title, description, photo, hidden }) });
    }
    if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
    if (!admin) return json({ error: "Admin login required" }, 401);
    if (request.headers.get("origin") !== url.origin) return json({ error: "Origin not allowed" }, 403);
    const contentType = request.headers.get("content-type") ?? "";
    if (!/^multipart\/form-data\s*;/i.test(contentType)) return json({ error: "Expected form data" }, 415);
    const body = await request.arrayBuffer();
    if (body.byteLength > lowerCardPhotoLimit + 8192) return json({ error: "Upload too large" }, 413);
    const form = await new Response(body, { headers: { "Content-Type": contentType } }).formData().catch(() => null);
    const id = form?.get("id");
    const action = form?.get("action");
    if (!form || typeof id !== "string" || !isLowerCardId(id)) return json({ error: "Invalid card" }, 400);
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
      if (!(photo instanceof File) || !photo.size) return json({ error: "Invalid photo" }, 400);
      if (photo.size > lowerCardPhotoLimit) return json({ error: "Photo too large" }, 413);
      const format = photoFormat(Buffer.from(await photo.arrayBuffer()));
      if (!format || photo.type !== photoTypes[format]) return json({ error: "Invalid photo format" }, 415);
      photoKey = `${randomUUID()}.${format}`;
      await photos().set(photoKey, photo);
    }
    const fields = {
      ...(typeof title === "string" ? { title: title.trim() } : {}),
      ...(typeof description === "string" ? { description: description.trim() } : {}),
      ...(photoKey ? { photo: photoKey } : {}),
    };
    const [card] = await database().insert(homeCardOverrides).values({ id, ...fields }).onConflictDoUpdate({
      target: homeCardOverrides.id, set: fields, setWhere: eq(homeCardOverrides.hidden, false),
    }).returning();
    if (!card && photoKey) await photos().delete(photoKey).catch(() => {});
    return card ? json({ card }) : json({ error: "Card is hidden" }, 409);
  } catch {
    return json({ error: "Card settings unavailable" }, 503);
  }
}
