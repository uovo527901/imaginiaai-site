import { cameraPresets } from "../../kling/previs-camera.mjs";

const presetInstructions = new Set(cameraPresets.map(preset => preset.instruction));
const hasNonLatinLetters = text => /(?=\p{L})\P{Script=Latin}/u.test(text);

export async function englishVideoPrompt(prompt, { autoDetect = false, key = process.env.DEEPL_AUTH_KEY?.trim() } = {}) {
  const parts = [];
  for (const line of prompt.split("\n")) {
    const preset = presetInstructions.has(line.trim());
    if (!preset && parts.at(-1) && !parts.at(-1).preset) parts.at(-1).text += `\n${line}`;
    else parts.push({ text: line, preset });
  }
  const translatable = parts.filter(part => !part.preset && /\p{L}/u.test(part.text));
  if (!translatable.length) return prompt;
  if (!key) return null;

  try {
    const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
    const source = translatable.map(part => part.text.trim());
    const response = await fetch(`https://${host}/v2/translate`, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: source,
        ...(!autoDetect && source.every(text => /\p{Script=Hangul}/u.test(text)) && { source_lang: "KO" }),
        target_lang: "EN-US",
      }),
      signal: AbortSignal.timeout(8_000),
      redirect: "error",
    });
    if (!response.ok) return null;
    const { translations } = await response.json();
    if (!Array.isArray(translations) || translations.length !== source.length) return null;
    for (const [index, part] of translatable.entries()) {
      const item = translations[index];
      if (autoDetect && item?.detected_source_language === "EN") continue;
      const text = typeof item?.text === "string" ? item.text.trim() : "";
      if (!text || hasNonLatinLetters(text)) return null;
      if (item.detected_source_language !== "EN" || hasNonLatinLetters(source[index])) {
        part.text = part.text.replace(source[index], () => text);
      }
    }
    return parts.map(part => part.text).join("\n");
  } catch (error) {
    console.warn("[video] prompt translation failed", error instanceof Error ? error.constructor.name : "Error");
    return null;
  }
}
