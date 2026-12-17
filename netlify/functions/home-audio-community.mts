import { randomUUID } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/netlify-db";
import { homeAudioCommunityCards as cards } from "../../db/schema";
import { parseCommunityCard } from "../../home-audio-catalog.mjs";

const cookieName = "toast_audio_library";
const cardLimit = 80;
const record = { id: cards.id, name: cards.name, type: cards.type, category: cards.category };

function reply(body: unknown, status = 200, cookie?: string) {
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Cookie" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return Response.json(body, { status, headers });
}

export default async function communityAudio(request: Request) {
  const found = request.headers.get("cookie")?.match(/(?:^|;\s*)toast_audio_library=([\da-f-]{36})(?:;|$)/i)?.[1];
  const browser = found && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(found) ? found : null;
  const url = new URL(request.url);
  try {
    if (request.method === "GET") {
      if (!browser) return reply({ cards: [] });
      const saved = await drizzle({ client: getDatabase() }).select(record).from(cards).where(eq(cards.browserId, browser))
        .orderBy(desc(cards.createdAt), desc(cards.id)).limit(cardLimit);
      return reply({ cards: saved });
    }
    if (request.method !== "POST") return reply({ error: "method" }, 405);
    if (request.headers.get("origin") !== url.origin) return reply({ error: "origin" }, 403);
    if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") return reply({ error: "type" }, 415);
    if (Number(request.headers.get("content-length")) > 4096) return reply({ error: "size" }, 413);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 4096) return reply({ error: "size" }, 413);
    let input: unknown;
    try { input = JSON.parse(raw); } catch { return reply({ error: "input" }, 400); }
    const card = parseCommunityCard(input);
    if (!card) return reply({ error: "input" }, 400);
    const database = drizzle({ client: getDatabase() });
    const browserId = browser ?? randomUUID();
    if (browser) {
      const [full] = await database.select({ id: cards.id }).from(cards).where(eq(cards.browserId, browser)).limit(1).offset(cardLimit - 1);
      if (full) return reply({ error: "limit" }, 409);
    }
    const [created] = await database.insert(cards).values({ ...card, browserId }).returning(record);
    const cookie = browser ? undefined : `${cookieName}=${browserId}; Path=/api/home-audio-community; Max-Age=31536000; HttpOnly; SameSite=Lax${url.protocol === "https:" ? "; Secure" : ""}`;
    return reply({ card: created }, 201, cookie);
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}

export const config = {
  path: "/api/home-audio-community",
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 36, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
