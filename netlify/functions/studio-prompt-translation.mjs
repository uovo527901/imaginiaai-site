import { mobileDeepLLanguages } from "../../mobile-home-languages.mjs";
import { cameraPresets } from "../../kling/previs-camera.mjs";

const maxPromptLength = 1500;
const maxBodyBytes = 16 * 1024;
const presetInstructions = new Set(cameraPresets.map(preset => preset.instruction));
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
  const language = input?.language;
  if (!prompt || prompt.length > maxPromptLength || typeof language !== "string" || !Object.hasOwn(mobileDeepLLanguages, language)) {
    return reply({ error: "input" }, 400);
  }
  const target = language === "ko" ? "KO" : mobileDeepLLanguages[language][1];
  const parts = [];
  for (const line of prompt.split("\n")) {
    const preset = presetInstructions.has(line.trim());
    if (!preset && parts.at(-1) && !parts.at(-1).preset) parts.at(-1).text += `\n${line}`;
    else parts.push({ text: line, preset });
  }
  const translatable = parts.filter(part => !part.preset && /\p{L}/u.test(part.text));
  if (!translatable.length) return reply({ translation: prompt });

  const key = process.env.DEEPL_AUTH_KEY?.trim();
  if (!key) return reply({ error: "unavailable" }, 503);

  try {
    const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
    const response = await fetch(`https://${host}/v2/translate`, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: translatable.map(part => part.text.trim()), target_lang: target }),
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    if (!response.ok) return reply({ error: "unavailable" }, 502);
    const { translations } = await response.json();
    if (!Array.isArray(translations) || translations.length !== translatable.length ||
      translations.some(item => typeof item?.text !== "string" || !item.text.trim())) {
      return reply({ error: "unavailable" }, 502);
    }
    translatable.forEach((part, index) => {
      part.text = part.text.replace(part.text.trim(), () => translations[index].text.trim());
    });
    const translation = parts.map(part => part.text).join("\n");
    if (translation.length > maxPromptLength) return reply({ error: "translation-length" }, 422);
    return reply({ translation });
  } catch {
    return reply({ error: "unavailable" }, 502);
  }
}

export const config = {
  path: "/api/studio-prompt-translation",
  method: "POST",
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
