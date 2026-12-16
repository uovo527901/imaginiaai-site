import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import { defaultSampleCards, sampleCardPhotoLimit, sampleCardTitleLimit, sampleCardStudios } from "../../home-sample-card-config.mjs";
import { homeSampleVideoPath, isHomeSampleVideoKey } from "../../home-lower-card-config.mjs";
import { hasAdminSession } from "./gallery.mjs";
import { cardVideoLimit, readCardMedia, uploadCardMedia } from "../lib/card-media.mjs";
import { writeHomeSampleVideo } from "../lib/home-sample-video.mjs";

const photoStore = () => getStore({ name: "home-sample-card-images", consistency: "strong" });

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function loadCards(sql) {
  const [row] = await sql`SELECT cards, version FROM imaginia_home_sample_cards WHERE singleton`;
  return { cards: row.cards ?? defaultSampleCards, version: row.version };
}

export default async function homeSampleCards(request) {
  const url = new URL(request.url);
  if (request.method === "GET") {
    try {
      const photo = url.searchParams.get("image");
      if (isHomeSampleVideoKey(photo)) return new Response(null, { status: 307, headers: { Location: `${homeSampleVideoPath}${photo}` } });
      return photo !== null
        ? await readCardMedia(photoStore, photo, request.headers.get("range"))
        : json(await loadCards(getDatabase().sql));
    } catch {
      return json({ error: "Sample cards unavailable" }, 503);
    }
  }

  if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
  if (!hasAdminSession(request.headers.get("cookie"))) return json({ error: "Admin login required" }, 401);
  if (request.headers.get("origin") !== url.origin) return json({ error: "Origin not allowed" }, 403);
  if (url.searchParams.has("sample-video")) {
    const id = url.searchParams.get("id");
    if (!Object.hasOwn(sampleCardStudios, id)) return json({ error: "Invalid card" }, 400);
    try {
      return await writeHomeSampleVideo(request, url.searchParams, json, key => saveCard(request, key, id), `studio:${id}`);
    } catch {
      return json({ error: "Could not save sample video" }, 503);
    }
  }
  return saveCard(request);
}

async function saveCard(request, videoKey, videoCardId) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(contentType)) return json({ error: "Expected form data" }, 415);
  const body = await request.arrayBuffer();
  if (body.byteLength > cardVideoLimit + 8192) return json({ error: "Upload too large" }, 413);
  const form = await new Response(body, { headers: { "Content-Type": contentType } }).formData().catch(() => null);
  const id = form?.get("id");
  const operation = form?.get("operation");
  const version = form?.get("version");
  if (!Object.hasOwn(sampleCardStudios, id) || !["save", "delete", "restore"].includes(operation) || !/^\d+$/.test(version)) {
    return json({ error: "Invalid card change" }, 400);
  }
  if (videoKey && (operation !== "save" || id !== videoCardId || form.has("photo"))) return json({ error: "Invalid video card change" }, 400);

  let uploadedKey;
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
      if (videoKey) card.photo = videoKey;
      else if (photo !== null) {
        const uploaded = await uploadCardMedia(photoStore, photo, sampleCardPhotoLimit);
        if (!uploaded.key) return json({ error: uploaded.error }, uploaded.status);
        uploadedKey = uploaded.key;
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
    if (uploadedKey) await photoStore().delete(uploadedKey).catch(() => {});
    return json(await loadCards(sql), 409);
  } catch {
    return json({ error: "Could not save sample cards" }, 503);
  }
}
