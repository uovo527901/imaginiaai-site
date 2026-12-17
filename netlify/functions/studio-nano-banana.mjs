import { hasAdminSession } from "./gallery.mjs";
import { check, maxBodyBytes, submit } from "../lib/nano-banana.mjs";

const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export default async function studioNanoBanana(request) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (!hasAdminSession(request.headers.get("cookie"))) return reply({ error: "access" }, 401);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return reply({ error: "access" }, 403);
  }
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "input" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return reply({ error: "image" }, 413);
  const key = (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim();
  if (!key) return reply({ error: "provider" }, 503);

  let input;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > maxBodyBytes) return reply({ error: "image" }, 413);
    input = JSON.parse(body);
  } catch {
    return reply({ error: "input" }, 400);
  }
  const checking = input && Object.hasOwn(input, "job");
  try {
    return checking ? await check(input.job, key) : await submit(input, key);
  } catch {
    return reply({ error: checking ? "status" : "generate" }, 502);
  }
}

export const config = {
  path: "/api/studio-nano-banana",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
