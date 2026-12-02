import { mobileDeepLLanguages } from "../mobile-home-languages.mjs";

function defaultLanguage(language) {
  if (!document.referrer) return language;
  const referrer = new URL(document.referrer);
  const homeLanguage = referrer.searchParams.get("deepl");
  return referrer.origin === window.location.origin && ["/", "/index.html"].includes(referrer.pathname) &&
    Object.hasOwn(mobileDeepLLanguages, homeLanguage) ? homeLanguage : language;
}

export function setupPromptTranslation(prompt, language, translate, onTranslation) {
  const target = document.getElementById("prompt-translation-language");
  const button = document.getElementById("prompt-translate");
  const status = document.getElementById("prompt-translation-status");
  for (const [code, [name]] of Object.entries(mobileDeepLLanguages)) {
    const option = new Option(name, code);
    option.lang = code;
    target.add(option);
  }
  target.value = defaultLanguage(language);

  let pending;
  let lastTranslation;
  const report = message => { status.textContent = message ? translate(message) : ""; };
  const cancel = () => {
    if (!pending) return;
    pending.abort();
    pending = undefined;
    button.disabled = false;
    report();
  };

  prompt.addEventListener("input", () => {
    cancel();
    lastTranslation = undefined;
    report();
  });
  target.addEventListener("change", () => {
    cancel();
    report();
  });
  button.addEventListener("click", async () => {
    if (pending) return;
    const visible = prompt.value;
    const selected = target.value;
    const previous = visible === lastTranslation?.text ? lastTranslation : undefined;
    const original = previous?.original ?? visible.trim();
    if (!original || original.length > 1500) {
      report("프롬프트를 1~1,500자로 입력해 주세요.");
      return;
    }
    if (selected === previous?.language) {
      report("프롬프트 번역을 완료했습니다.");
      return;
    }

    const controller = new AbortController();
    pending = controller;
    button.disabled = true;
    report("프롬프트를 번역하는 중…");
    try {
      const response = await fetch("/api/studio-prompt-translation", {
        method: "POST",
        cache: "no-store",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: original, language: selected }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
      });
      const result = await response.json();
      if (controller.signal.aborted || prompt.value !== visible || target.value !== selected) return;
      if (result?.error === "translation-length") {
        report("번역 결과가 1,500자를 넘습니다. 프롬프트를 줄인 후 다시 시도해 주세요.");
        return;
      }
      const text = result?.translation;
      if (!response.ok || typeof text !== "string" || !text.trim() || text.length > 1500) throw new Error("translation");
      prompt.value = text;
      lastTranslation = { original, text, language: selected };
      onTranslation();
      report("프롬프트 번역을 완료했습니다.");
    } catch {
      if (!controller.signal.aborted) report("프롬프트를 번역하지 못했습니다. 원문은 그대로입니다. 다시 시도해 주세요.");
    } finally {
      if (pending === controller) {
        pending = undefined;
        button.disabled = false;
      }
    }
  });

  return cancel;
}
