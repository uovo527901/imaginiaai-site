import { readMediaRequest, reply } from "../lib/home-media-request.mjs";
import { voicesById } from "../../home-audio-voices.mjs";

const endpoint = "https://fal.run/fal-ai/elevenlabs/tts/multilingual-v2";

function providerError(body, status, key) {
  let detail = body;
  try {
    const parsed = JSON.parse(body);
    detail = parsed?.detail ?? parsed?.message ?? parsed?.error?.message ?? parsed?.error ?? "";
  } catch {}
  if (Array.isArray(detail)) detail = detail.map(entry => entry?.msg ?? entry?.message ?? "").filter(Boolean).join("\n");
  return typeof detail === "string" && detail.trim()
    ? detail.replaceAll(key, "[redacted]").slice(0, 2000)
    : `fal.ai (${status})`;
}

export default async function homeAudio(request) {
  const parsed = await readMediaRequest(request, 8192);
  if (parsed instanceof Response) return parsed;
  const { input, key } = parsed;
  const text = typeof input?.text === "string" ? input.text.trim() : "";
  const voice = voicesById.get(input?.voice);
  const language = input?.language;
  if (!text || text.length > 1000 || !voice || !["ko", "en"].includes(language)) {
    return reply({ error: "input" }, 400);
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice: voice.base, language_code: language,
        speed: voice.speed, stability: voice.stability, style: voice.style }),
      redirect: "error",
      signal: AbortSignal.timeout(45_000),
    });
    if (!response.ok) return reply({ error: providerError(await response.text(), response.status, key) }, 502);
    const result = await response.json();
    const url = typeof result?.audio?.url === "string" ? URL.parse(result.audio.url) : null;
    if (url?.protocol !== "https:" || url.username || url.password) {
      return reply({ error: "fal.ai did not return an audio URL." }, 502);
    }
    return reply({ url: url.href });
  } catch (failure) {
    return reply({ error: failure.message.replaceAll(key, "[redacted]") }, 502);
  }
}

export const config = {
  path: "/api/home-audio",
  method: "POST",
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
