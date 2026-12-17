import { hasAdminSession } from "../functions/gallery.mjs";

export const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function readMediaRequest(request, maxBytes) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (!hasAdminSession(request.headers.get("cookie"))) return reply({ error: "admin" }, 401);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply({ error: "origin" }, 403);
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "input" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBytes) return reply({ error: "size" }, 413);

  let input;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > maxBytes) return reply({ error: "size" }, 413);
    input = JSON.parse(body);
  } catch {
    return reply({ error: "input" }, 400);
  }
  const key = (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim();
  return key ? { input, key } : reply({ error: "provider" }, 503);
}
