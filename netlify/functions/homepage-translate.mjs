import { homepageLanguages, translationLimits } from "../../homepage-languages.mjs";

const maxBodyBytes = 64 * 1024;

export const config = {
  path: "/api/homepage-translate",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export default async function translateHomepage(request) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Cross-origin requests are not allowed" }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "Expected JSON" }, 415);
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return json({ error: "Request is too large" }, 413);

  let data;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > maxBodyBytes) return json({ error: "Request is too large" }, 413);
    data = JSON.parse(body);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const { language, texts } = data ?? {};
  if (typeof language !== "string" || !Object.hasOwn(homepageLanguages, language) || language === "KO") {
    return json({ error: "Unsupported target language" }, 400);
  }
  if (!Array.isArray(texts) || !texts.length || texts.length > translationLimits.texts ||
      texts.some((text) => typeof text !== "string" || !text.trim() || text.length > translationLimits.perText) ||
      texts.reduce((total, text) => total + text.length, 0) > translationLimits.characters) {
    return json({ error: "Invalid translation batch" }, 400);
  }

  const apiKey = process.env.DEEPL_API_KEY?.trim();
  if (!apiKey) return json({ error: "DeepL is not configured", code: "DEEPL_NOT_CONFIGURED" }, 503);

  const host = apiKey.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const targetLanguage = language === "EN" ? "EN-US" : language === "PT" ? "PT-PT" : language;
  const signal = AbortSignal.timeout(10000);
  try {
    const translations = await Promise.all(Array.from({ length: Math.ceil(texts.length / 50) }, async (_, batchIndex) => {
      const batch = texts.slice(batchIndex * 50, (batchIndex + 1) * 50);
      const response = await fetch(`https://${host}/v2/translate`, {
        method: "POST",
        headers: { "Authorization": `DeepL-Auth-Key ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ text: batch, target_lang: targetLanguage }),
        redirect: "error",
        signal,
      });
      if (!response.ok) throw new Error("DeepL request failed");
      const result = await response.json();
      const translated = result.translations?.map((item) => item.text);
      if (translated?.length !== batch.length || translated.some((item) => typeof item !== "string" || !item.trim())) {
        throw new Error("Invalid DeepL response");
      }
      return translated;
    }));
    return json({ translations: translations.flat() });
  } catch {
    return json({ error: "Translation is unavailable" }, 502);
  }
}
