import { randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import { defaultSampleCards, sampleCardPhotoLimit, sampleCardTitleLimit, sampleCardStudios } from "../../home-sample-card-config.mjs";
import { hasAdminSession } from "./gallery.mjs";

const photoKeyPattern = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;
const photoTypes = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const photoStore = () => getStore({ name: "home-sample-card-images", consistency: "strong" });

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function readPhoto(key) {
  const format = photoKeyPattern.exec(key)?.[1];
  if (!format) return new Response(null, { status: 404 });
  const image = await photoStore().get(key, { type: "stream" });
  if (!image) return new Response(null, { status: 404 });
  return new Response(image, { headers: {
    "Content-Type": photoTypes[format], "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  } });
}

function photoExtension(bytes) {
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

async function loadCards(sql) {
  const [row] = await sql`SELECT cards, version FROM imaginia_home_sample_cards WHERE singleton`;
  return { cards: row.cards ?? defaultSampleCards, version: row.version };
}

export default async function homeSampleCards(request) {
  const url = new URL(request.url);
  if (request.method === "GET") {
    try {
      return url.searchParams.has("image")
        ? await readPhoto(url.searchParams.get("image"))
        : json(await loadCards(getDatabase().sql));
    } catch {
      return json({ error: "Sample cards unavailable" }, 503);
    }
  }

  if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
  if (!hasAdminSession(request.headers.get("cookie"))) return json({ error: "Admin login required" }, 401);
  if (request.headers.get("origin") !== url.origin) return json({ error: "Origin not allowed" }, 403);
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(contentType)) return json({ error: "Expected form data" }, 415);
  const body = await request.arrayBuffer();
  if (body.byteLength > sampleCardPhotoLimit + 8192) return json({ error: "Upload too large" }, 413);
  const form = await new Response(body, { headers: { "Content-Type": contentType } }).formData().catch(() => null);
  const id = form?.get("id");
  const operation = form?.get("operation");
  const version = form?.get("version");
  if (!Object.hasOwn(sampleCardStudios, id) || !["save", "delete", "restore"].includes(operation) || !/^\d+$/.test(version)) {
    return json({ error: "Invalid card change" }, 400);
  }

  let uploadedKey;
  let store;
  try {
    const sql = getDatabase().sql;
    const current = await loadCards(sql);
    if (current.version !== Number(version)) return json(current, 409);
    const cards = [...current.cards];
    const index = cards.findIndex(card => card.id === id);
    if (operation === "restore" && index === -1) {
      cards.push(defaultSampleCards.find(card => card.id === id));
    } else if (operation === "delete" && index !== -1) {
      cards.splice(index, 1);
    } else if (operation === "save" && index !== -1) {
      const title = form.get("title");
      const order = form.get("order");
      const photo = form.get("photo");
      if (typeof title !== "string" || !title.trim() || title.trim().length > sampleCardTitleLimit || !/^[0-3]$/.test(order) || Number(order) >= cards.length) {
        return json({ error: "Invalid title or order" }, 400);
      }
      const card = { ...cards[index], title: title.trim() };
      if (photo !== null) {
        if (!(photo instanceof File) || !photo.size) return json({ error: "Invalid photo" }, 400);
        if (photo.size > sampleCardPhotoLimit) return json({ error: "Photo too large" }, 413);
        const bytes = Buffer.from(await photo.arrayBuffer());
        const format = photoExtension(bytes);
        if (!format || photo.type !== photoTypes[format]) return json({ error: "Invalid photo" }, 415);
        store = photoStore();
        uploadedKey = `${randomUUID()}.${format}`;
        await store.set(uploadedKey, photo);
        card.photo = uploadedKey;
      }
      cards.splice(index, 1);
      cards.splice(Number(order), 0, card);
    } else {
      return json({ error: "Card not in the expected state" }, 400);
    }

    const [saved] = await sql`UPDATE imaginia_home_sample_cards SET cards = ${JSON.stringify(cards)}::jsonb, version = version + 1
      WHERE singleton AND version = ${current.version} RETURNING cards, version`;
    if (saved) return json(saved);
    if (uploadedKey) await store.delete(uploadedKey).catch(() => {});
    return json(await loadCards(sql), 409);
  } catch {
    return json({ error: "Could not save sample cards" }, 503);
  }
}
