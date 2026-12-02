function setupMobileDeepLEditor(prompt, translate, readSource) {
  const mobile = navigator.userAgentData?.mobile === true || navigator.userAgentData?.platform === "Android" ||
    /iPhone|iPad|iPod|\bAndroid\b/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!mobile) return;

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "previs-secondary";
  toggle.textContent = "DeepL";
  toggle.setAttribute("aria-controls", "prompt-deepl-editor");
  toggle.setAttribute("aria-expanded", "false");

  const panel = document.createElement("div");
  panel.id = "prompt-deepl-editor";
  panel.hidden = true;
  panel.innerHTML = `
    <label for="prompt-deepl-source"></label>
    <textarea id="prompt-deepl-source" lang="ko" rows="4" maxlength="1500"></textarea>
    <button class="previs-secondary" type="button"></button>
  `;
  const source = panel.querySelector("textarea");
  const replace = panel.querySelector("button");
  panel.querySelector("label").textContent = translate("한국어 원문");
  replace.textContent = translate("입력란에서 바꾸기");
  document.getElementById("prompt-translation").append(toggle, panel);

  let displayedSource;
  const updateReplace = () => { replace.disabled = !source.value.trim() || source.value.length > source.maxLength; };
  const fill = () => {
    source.value = displayedSource = readSource();
    updateReplace();
  };
  const close = () => {
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  };

  toggle.addEventListener("click", () => {
    if (!panel.hidden) return close();
    fill();
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    source.focus();
  });
  source.addEventListener("input", updateReplace);
  replace.addEventListener("click", () => {
    if (replace.disabled) return;
    if (prompt.value !== source.value) {
      prompt.value = source.value;
      prompt.dispatchEvent(new Event("input", { bubbles: true }));
    }
    close();
  });

  return () => {
    if (!panel.hidden && source.value === displayedSource) fill();
  };
}

export function setupPromptTranslation(prompt, translate, onTranslation) {
  const button = document.getElementById("prompt-translate");
  const status = document.getElementById("prompt-translation-status");

  let pending;
  let lastTranslation;
  let lastSource;
  const syncEditor = setupMobileDeepLEditor(prompt, translate, () => prompt.value === lastTranslation ? lastSource : prompt.value);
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
    syncEditor?.();
    report();
  });
  button.addEventListener("click", async () => {
    if (pending) return;
    const visible = prompt.value;
    const original = visible.trim();
    if (!original || original.length > 1500) {
      report("프롬프트를 1~1,500자로 입력해 주세요.");
      return;
    }
    if (visible === lastTranslation) {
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
        body: JSON.stringify({ prompt: original }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
      });
      const result = await response.json();
      if (controller.signal.aborted || prompt.value !== visible) return;
      if (result?.error === "translation-length") {
        report("번역 결과가 1,500자를 넘습니다. 프롬프트를 줄인 후 다시 시도해 주세요.");
        return;
      }
      const text = result?.translation;
      if (!response.ok || typeof text !== "string" || !text.trim() || text.length > 1500) throw new Error("translation");
      prompt.value = text;
      lastTranslation = text;
      if (syncEditor) {
        lastSource = visible;
        syncEditor();
      }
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
