export function setupPromptTranslation(prompt, translate, onTranslation, finishVoice) {
  const button = document.getElementById("prompt-translate");
  const status = document.getElementById("prompt-translation-status");
  let pending;
  let lastTranslation;
  const report = message => { status.textContent = message ? translate(message) : ""; };

  prompt.addEventListener("input", () => {
    if (pending?.source !== undefined) pending.controller.abort();
    lastTranslation = undefined;
    report();
  });

  button.addEventListener("click", () => {
    if (pending) return;
    const current = { controller: new AbortController() };
    const { signal } = current.controller;
    pending = current;
    button.disabled = true;
    const timeout = setTimeout(() => current.controller.abort(), 30_000);
    current.result = (async () => {
      const source = (await finishVoice()) ?? prompt.value;
      current.source = source;
      const original = source.trim();
      if (!original || original.length > 1500) {
        throw new Error("프롬프트를 1~1,500자로 입력해 주세요.");
      }
      if (source === lastTranslation) return source;
      report("프롬프트를 번역하는 중…");
      const response = await fetch("/api/studio-prompt-translation", {
        method: "POST", cache: "no-store", credentials: "omit", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: original }), signal,
      });
      const result = await response.json();
      if (signal.aborted || prompt.value !== source) return prompt.value;
      if (result?.error === "translation-length") {
        throw new Error("번역 결과가 1,500자를 넘습니다. 프롬프트를 줄인 후 다시 시도해 주세요.");
      }
      const text = result?.translation;
      if (!response.ok || typeof text !== "string" || !text.trim() || text.length > 1500 || /\p{Script=Hangul}/u.test(text)) {
        throw new Error("프롬프트를 번역하지 못했습니다. 원문은 그대로입니다. 다시 시도해 주세요.");
      }
      prompt.value = text;
      lastTranslation = text;
      onTranslation();
      return text;
    })().then(value => {
      if (!signal.aborted) report("프롬프트 번역을 완료했습니다.");
      return value;
    }).catch(error => {
      const message = current.source !== undefined && prompt.value !== current.source ? "" : signal.aborted || error instanceof TypeError
        ? "프롬프트를 번역하지 못했습니다. 원문은 그대로입니다. 다시 시도해 주세요." : error.message;
      report(message);
      if (!message) return prompt.value;
      throw new Error(translate(message));
    }).finally(() => {
      clearTimeout(timeout);
      pending = undefined;
      button.disabled = false;
    });
    void current.result.catch(() => {});
  });

  return () => pending?.result;
}
