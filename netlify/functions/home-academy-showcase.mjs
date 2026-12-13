import { randomUUID } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { getStore } from "@netlify/blobs";
import { videoIdPattern } from "../../academy/video-config.mjs";
import { builtInWorks, showcasePhotoLimit, showcaseTitleLimit } from "../../home-academy-config.mjs";
import { hasAdminSession } from "./gallery.mjs";

const builtInIds = new Set(builtInWorks.map(({ id }) => id));
const photoTypes = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const photos = () => getStore({ name: "home-academy-showcase-photos", consistency: "strong" });

function json(data, status = 200, headers) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function photoExtension(bytes) {
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

async function readPhoto(key) {
  const format = /^[a-f0-9-]{36}\.(jpg|png|webp)$/.exec(key)?.[1];
  if (!format) return new Response(null, { status: 404 });
  const photo = await photos().get(key, { type: "stream" });
  if (!photo) return new Response(null, { status: 404 });
  return new Response(photo, { headers: {
    "Content-Type": photoTypes[format], "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  } });
}

async function knownWork(sql, id) {
  if (typeof id !== "string") return false;
  if (builtInIds.has(id)) return true;
  if (!id.startsWith("inspiration-") || !videoIdPattern.test(id.slice("inspiration-".length))) return false;
  const [card] = await sql`SELECT card_id FROM academy_card_videos WHERE card_id = ${id} AND inspiration_slot IS NOT NULL`;
  return Boolean(card);
}

export default async function homeAcademyShowcase(request) {
  const url = new URL(request.url);
  try {
    if (request.method === "GET") {
      if (url.searchParams.has("image")) return await readPhoto(url.searchParams.get("image"));
      if (url.searchParams.has("session")) {
        return json({ isAdmin: hasAdminSession(request.headers.get("cookie")) }, 200, { Vary: "Cookie" });
      }
      const overrides = await getDatabase().sql`SELECT card_id AS id, title, photo, hidden FROM imaginia_home_academy_showcase`;
      return json({ overrides });
    }
    if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
    if (!hasAdminSession(request.headers.get("cookie"))) return json({ error: "Admin login required" }, 401);
    if (request.headers.get("origin") !== url.origin) return json({ error: "Origin not allowed" }, 403);
    const contentType = request.headers.get("content-type") ?? "";
    if (!/^multipart\/form-data\s*;/i.test(contentType)) return json({ error: "Expected form data" }, 415);
    const body = await request.arrayBuffer();
    if (body.byteLength > showcasePhotoLimit + 8192) return json({ error: "Upload too large" }, 413);
    const form = await new Response(body, { headers: { "Content-Type": contentType } }).formData().catch(() => null);
    const id = form?.get("id");
    const action = form?.get("action");
    if (!["save", "delete", "restore"].includes(action)) return json({ error: "Invalid change" }, 400);
    const { sql } = getDatabase();
    if (action === "restore") {
      if (typeof id !== "string") return json({ error: "Invalid work" }, 400);
      const [card] = await sql`UPDATE imaginia_home_academy_showcase SET hidden = false WHERE card_id = ${id} AND hidden
        RETURNING card_id AS id, title, photo, hidden`;
      return card ? json({ card }) : json({ error: "Work not found" }, 404);
    }
    if (!await knownWork(sql, id)) return json({ error: "Unknown work" }, 400);
    if (action === "delete") {
      const [card] = await sql`INSERT INTO imaginia_home_academy_showcase (card_id, hidden) VALUES (${id}, true)
        ON CONFLICT (card_id) DO UPDATE SET hidden = true RETURNING card_id AS id, title, photo, hidden`;
      return json({ card });
    }
    const title = form.get("title");
    const photo = form.get("photo");
    if ((title !== null && (typeof title !== "string" || !title.trim() || title.trim().length > showcaseTitleLimit)) || (title === null && photo === null)) {
      return json({ error: "Invalid edit" }, 400);
    }
    let photoKey = null;
    if (photo !== null) {
      if (!(photo instanceof File) || !photo.size) return json({ error: "Invalid photo" }, 400);
      if (photo.size > showcasePhotoLimit) return json({ error: "Photo too large" }, 413);
      const format = photoExtension(Buffer.from(await photo.arrayBuffer()));
      if (!format || photo.type !== photoTypes[format]) return json({ error: "Invalid photo format" }, 415);
      photoKey = `${randomUUID()}.${format}`;
      await photos().set(photoKey, photo);
    }
    const [card] = await sql`INSERT INTO imaginia_home_academy_showcase (card_id, title, photo)
      VALUES (${id}, ${title?.trim() ?? null}, ${photoKey})
      ON CONFLICT (card_id) DO UPDATE
      SET title = COALESCE(EXCLUDED.title, imaginia_home_academy_showcase.title),
        photo = COALESCE(EXCLUDED.photo, imaginia_home_academy_showcase.photo)
      WHERE NOT imaginia_home_academy_showcase.hidden RETURNING card_id AS id, title, photo, hidden`;
    if (!card && photoKey) await photos().delete(photoKey).catch(() => {});
    return card ? json({ card }) : json({ error: "Work is hidden" }, 409);
  } catch {
    return json({ error: "Showcase unavailable" }, 503);
  }
}
