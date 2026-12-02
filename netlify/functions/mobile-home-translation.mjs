import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { getDatabase } from "@netlify/database";
import { galleryTranslations, galleryWorkText, savedGalleryText } from "../../gallery-localization.js";
import { homeTranslationSources } from "../../homepage-copy.mjs";
import { mobileDeepLLanguages } from "../../mobile-home-languages.mjs";
import { videoTranslationSources } from "../../video-studio.mjs";

const protectedTerms = /\{\w+\}|\b(?:toastai|Kling(?: Studio)?|Seedance 2\.5|Magi-2|3D Previs|MP4|WebM|JPEG|JPG|PNG|WebP)\b/gi;
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
const escapeXml = (text) => text.replace(/[&<>]/g, (character) => entities[character]);
const decodeXml = (text) => text.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, (entity, code) => {
  if (code.startsWith("#")) return String.fromCodePoint(code.startsWith("#x") ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
  return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[code] ?? entity;
});
const copySources = (texts) => [...new Set(texts.filter((text) => typeof text === "string").map((text) => text.trim()))]
  .filter((text) => /\p{L}/u.test(text.replace(protectedTerms, ""))).sort();

const originalCopy = copySources([
  ...homeTranslationSources(), ...videoTranslationSources(),
  ...Object.values(galleryTranslations).flatMap((work) => [work.title_ko, work.description_ko]),
  "AI Video Generator", "주 메뉴", "갤러리", "Academy", "관리자", "켜짐", "언어", "로그인", "로그아웃", "NEW",
  "번역 중…", "번역을 불러오지 못했습니다.", "다시 시도",
]);

function toMarkup(text) {
  let before = 0;
  let markup = "<copy>";
  for (const term of text.matchAll(protectedTerms)) {
    markup += escapeXml(text.slice(before, term.index)) + `<keep>${escapeXml(term[0])}</keep>`;
    before = term.index + term[0].length;
  }
  return markup + escapeXml(text.slice(before)) + "</copy>";
}

function fromMarkup(text, original) {
  const markup = text?.trim().match(/^<copy>([\s\S]*)<\/copy>$/)?.[1]?.replace(/<\/?keep>/g, "");
  if (!markup || markup.includes("<")) throw new Error("invalid-translation");
  const translation = decodeXml(markup).trim();
  if (!translation || JSON.stringify(translation.match(protectedTerms)?.sort()) !== JSON.stringify(original.match(protectedTerms)?.sort())) {
    throw new Error("invalid-translation");
  }
  return translation;
}

async function translateBatch(originals, source, target, key) {
  if (source === "EN" && target === "EN-US") return originals.map((text) => [text, text]);
  const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const response = await fetch(`https://${host}/v2/translate`, {
    method: "POST",
    headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: originals.map(toMarkup), source_lang: source, target_lang: target,
      tag_handling: "xml", ignore_tags: ["keep"],
    }),
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  });
  if (!response.ok) throw new Error("translation-unavailable");
  const { translations } = await response.json();
  if (!Array.isArray(translations) || translations.length !== originals.length) throw new Error("invalid-translation");
  return originals.map((original, index) => [original, fromMarkup(translations[index]?.text, original)]);
}

async function cachedCopy(store, category, originals, target) {
  if (!originals.length) return {};
  const hash = createHash("sha256").update(JSON.stringify(originals)).digest("hex");
  const cacheKey = `v1/${category}/${target}/${hash}`;
  const cached = await store.get(cacheKey, { type: "json" });
  if (cached) return cached;
  const key = process.env.DEEPL_AUTH_KEY?.trim();
  if (!key) throw new Error("translation-unavailable");

  const groups = new Map();
  for (const text of originals) {
    const source = /\p{Script=Hangul}/u.test(text) ? "KO" : category === "home" ? "EN" : undefined;
    if (!groups.has(source)) groups.set(source, []);
    groups.get(source).push(text);
  }
  const batches = [];
  for (const [source, texts] of groups) {
    for (let offset = 0; offset < texts.length; offset += 50) batches.push([source, texts.slice(offset, offset + 50)]);
  }
  const entries = await Promise.all(batches.map(([source, texts]) => translateBatch(texts, source, target, key)));
  const copy = Object.fromEntries(entries.flat());
  await store.setJSON(cacheKey, copy, { onlyIfNew: true });
  return copy;
}

async function publishedGalleryCopy() {
  const [state] = await getDatabase().sql`SELECT user_works, overrides FROM imaginia_gallery_state WHERE singleton`;
  const works = Array.isArray(state?.user_works)
    ? state.user_works.filter((work) => (work?.title_ko || work?.title) && !state.overrides?.[work.id]?.hidden).map((work) => savedGalleryText(work))
    : [];
  for (const [id, override] of Object.entries(state?.overrides ?? {})) {
    if (!Object.hasOwn(galleryTranslations, id) || !override || override.hidden) continue;
    works.push({ title: override.title_ko ?? override.title, desc: override.description_ko ?? override.desc });
  }
  const texts = [];
  let bytes = 0;
  for (const text of copySources(works.flatMap((work) => [galleryWorkText(work, "title", "ko"), galleryWorkText(work, "description", "ko")]))) {
    const size = Buffer.byteLength(toMarkup(text));
    if (size > 8192 || bytes + size > 60000 || /[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(text)) continue;
    texts.push(text);
    bytes += size;
  }
  return texts;
}

export default async function mobileHomeTranslation(request) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const language = new URL(request.url).searchParams.get("lang");
  const target = Object.hasOwn(mobileDeepLLanguages, language) && mobileDeepLLanguages[language][1];
  if (!target) return new Response(null, { status: 400 });

  try {
    const store = getStore({ name: "mobile-home-translations", consistency: "strong" });
    const [home, gallery] = await Promise.all([
      cachedCopy(store, "home", originalCopy, target),
      publishedGalleryCopy().then((texts) => cachedCopy(store, "gallery", texts, target)),
    ]);
    return Response.json({ language, copy: { ...gallery, ...home } }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch {
    return Response.json({ error: "translation-unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export const config = {
  path: "/api/mobile-home-translation",
  method: "GET",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
