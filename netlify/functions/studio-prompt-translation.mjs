import { englishVideoPrompt } from "../lib/video-prompt.mjs";

const maxPromptLength = 1500;
const maxBodyBytes = 16 * 1024;
const headers = { "Cache-Control": "no-store" };
const reply = (body, status = 200) => Response.json(body, { status, headers });

export default async function studioPromptTranslation(request) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply({ error: "origin" }, 403);
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "content-type" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return reply({ error: "size" }, 413);

  let input;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > maxBodyBytes) return reply({ error: "size" }, 413);
    input = JSON.parse(body);
  } catch {
    return reply({ error: "input" }, 400);
  }
  const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
  if (!prompt || prompt.length > maxPromptLength) return reply({ error: "input" }, 400);
  const translation = await englishVideoPrompt(prompt, { autoDetect: input.autoDetect === true });
  if (!translation) return reply({ error: "unavailable" }, 502);
  if (translation.length > maxPromptLength) return reply({ error: "translation-length" }, 422);
  return reply({ translation });
}

export const config = {
  path: "/api/studio-prompt-translation",
  method: "POST",
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
