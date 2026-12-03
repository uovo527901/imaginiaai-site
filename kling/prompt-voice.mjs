import { copyCatalog } from "../site-language.mjs";

const copy = copyCatalog(`
음성입력|Voice input|音声入力|语音输入|Saisie vocale
마이크를 여는 중…|Opening microphone…|マイクを起動しています…|正在开启麦克风…|Ouverture du microphone…
듣고 있어요… 다시 누르면 멈춥니다.|Listening… Press again to stop.|聞き取り中… もう一度押すと停止します。|正在聆听…再次点击即可停止。|Écoute… Appuyez à nouveau pour arrêter.
음성 입력을 마무리하는 중…|Finishing dictation…|音声入力を確定しています…|正在完成语音输入…|Finalisation de la dictée…
브라우저와 기기 설정에서 마이크를 허용해 주세요.|Allow microphone access in your browser and device settings.|ブラウザーと端末の設定でマイクを許可してください。|请在浏览器和设备设置中允许使用麦克风。|Autorisez le microphone dans les paramètres du navigateur et de l’appareil.
이 브라우저에서는 음성 입력을 사용할 수 없습니다.|Voice input is not available in this browser.|このブラウザーでは音声入力を利用できません。|此浏览器不支持语音输入。|La saisie vocale n’est pas disponible dans ce navigateur.
음성 입력을 계속할 수 없습니다. 입력된 내용은 유지됩니다.|Dictation stopped. The text already entered was kept.|音声入力が停止しました。入力済みのテキストは保持されます。|语音输入已停止，已输入的文字会保留。|La dictée s’est arrêtée. Le texte déjà saisi a été conservé.
프롬프트가 1,500자에 도달해 음성 입력을 멈췄습니다.|Voice input stopped at the 1,500-character limit.|1,500文字に達したため、音声入力を停止しました。|已达到 1,500 字符上限，语音输入已停止。|La saisie vocale s’est arrêtée à la limite de 1 500 caractères.
한국어 프롬프트를 영어로 번역하지 못했습니다. 다시 시도해 주세요.|Couldn’t translate the Korean prompt into English. Try again.|韓国語のプロンプトを英語に翻訳できませんでした。もう一度お試しください。|无法将韩语提示词翻译成英语。请重试。|Impossible de traduire le prompt coréen en anglais. Réessayez.
영어로 번역|Translate to English|英語に翻訳|翻译成英语|Traduire en anglais
원문으로 돌아가기|Restore original|原文に戻す|恢复原文|Revenir à l’original
프롬프트를 번역하는 중…|Translating prompt…|プロンプトを翻訳中…|正在翻译提示词…|Traduction du prompt…
프롬프트 번역을 완료했습니다.|Prompt translated.|プロンプトを翻訳しました。|提示词已翻译。|Prompt traduit.
변경 없이 원문을 유지했습니다.|Original prompt kept unchanged.|原文は変更していません。|原文保持不变。|Le texte original a été conservé.
프롬프트를 번역하지 못했습니다. 원문은 그대로입니다. 다시 시도해 주세요.|Could not translate the prompt. Your text is unchanged. Try again.|プロンプトを翻訳できませんでした。入力内容は変更されていません。もう一度お試しください。|无法翻译提示词。原有内容未更改，请重试。|Impossible de traduire le prompt. Votre texte n’a pas été modifié. Réessayez.
프롬프트를 1~1,500자로 입력해 주세요.|Enter a prompt of 1–1,500 characters.|プロンプトは1〜1,500文字で入力してください。|请输入 1 至 1,500 个字符的提示词。|Saisissez un prompt de 1 à 1 500 caractères.
`, "ko");

const limit = 1500;
const failure = "음성 입력을 계속할 수 없습니다. 입력된 내용은 유지됩니다.";
const atLimit = "프롬프트가 1,500자에 도달해 음성 입력을 멈췄습니다.";
const controls = new WeakMap();
const translations = new WeakMap();
const translationFailure = "한국어 프롬프트를 영어로 번역하지 못했습니다. 다시 시도해 주세요.";

async function requestVoice(path, type, body, timeout, sessionSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  sessionSignal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, timeout);
  try {
    const response = await fetch(path, {
      method: "POST", cache: "no-store", credentials: "omit", headers: { "Content-Type": type }, body, signal: controller.signal,
    });
    if (!response.ok) throw new Error("voice-request");
    return await response.json();
  } finally {
    clearTimeout(timer);
    sessionSignal?.removeEventListener("abort", abort);
  }
}

async function transcribe(audio, signal) {
  const { transcript } = await requestVoice("/api/studio-prompt-voice", "audio/wav", audio, 15_000, signal);
  if (typeof transcript !== "string") throw new Error("transcription");
  return transcript.trim();
}

export function setupPromptVoice(prompt, button, status, language, onTranscript = value => {
  prompt.value = value;
  prompt.dispatchEvent(new Event("input", { bubbles: true }));
}) {
  let session;
  const events = new AbortController();
  const listen = { signal: events.signal };
  const text = message => copy(language(), message);
  const report = (message = "", pressed = false, busy = false) => {
    button.setAttribute("aria-pressed", String(pressed));
    button.setAttribute("aria-busy", String(busy));
    status.textContent = text(message);
  };

  function releaseCapture(current) {
    current.stream?.getTracks().forEach(track => track.stop());
    current.stream = undefined;
    current.node?.disconnect();
    current.node?.port.close();
    current.node = undefined;
    if (current.context.state !== "closed") void current.context.close().catch(() => {});
  }

  function finish(current, message, failed = false) {
    if (session !== current) return;
    session = undefined;
    clearTimeout(current.flushTimeout);
    current.abort.abort();
    releaseCapture(current);
    if (current.required) prompt.required = true;
    report(message);
    current.resolve({ value: current.value, failed });
  }

  function queue(current, audio) {
    if (current.inFlight >= 6) return finish(current, failure, true);
    current.inFlight++;
    const result = transcribe(audio, current.abort.signal).catch(() => null);
    current.pending = current.pending.then(async () => {
      const transcript = await result;
      current.inFlight--;
      if (session !== current) return;
      if (transcript === null) return finish(current, failure, true);
      if (!transcript) return;
      const join = !current.value || /\s$/u.test(current.value) ? "" : current.spoken ? " " : "\n";
      const next = current.value + join + transcript;
      current.value = next.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "");
      current.spoken = true;
      onTranscript(current.value, transcript);
      if (next.length >= limit) finish(current, atLimit);
    });
  }

  async function start() {
    if (prompt.value.length >= limit) return report(atLimit);
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !AudioContext || !window.AudioWorkletNode) {
      return report("이 브라우저에서는 음성 입력을 사용할 수 없습니다.");
    }

    let context;
    try { context = new AudioContext(); } catch { return report(failure); }
    const current = { context, abort: new AbortController(), value: prompt.value, required: prompt.required, inFlight: 0, pending: Promise.resolve() };
    current.done = new Promise(resolve => { current.resolve = resolve; });
    session = current;
    if (current.required) prompt.required = false;
    report("마이크를 여는 중…", true);

    try {
      await Promise.all([
        navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }).then(stream => {
          if (session === current) current.stream = stream;
          else stream.getTracks().forEach(track => track.stop());
        }),
        context.resume(),
        context.audioWorklet.addModule(new URL("./prompt-voice-worklet.mjs", import.meta.url)),
      ]);
      if (session !== current) return;
      const source = context.createMediaStreamSource(current.stream);
      const node = new AudioWorkletNode(context, "studio-prompt-voice");
      current.node = node;
      node.port.onmessage = ({ data }) => {
        if (session !== current) return;
        if (data instanceof ArrayBuffer) queue(current, data);
        else if (data === "flushed") {
          clearTimeout(current.flushTimeout);
          releaseCapture(current);
          void current.pending.then(() => finish(current));
        }
      };
      node.onprocessorerror = () => finish(current, failure, true);
      current.stream.getAudioTracks().forEach(track => track.addEventListener("ended", () => {
        if (!current.stopping) finish(current, failure, true);
      }, { once: true, signal: current.abort.signal }));
      source.connect(node).connect(context.destination);
      report("듣고 있어요… 다시 누르면 멈춥니다.", true);
    } catch (error) {
      finish(current, ["NotAllowedError", "SecurityError"].includes(error.name)
        ? "브라우저와 기기 설정에서 마이크를 허용해 주세요." : failure, true);
    }
  }

  function stop() {
    const current = session;
    if (!current) return;
    if (!current.stopping) {
      current.stopping = true;
      if (!current.node) finish(current);
      else {
        report("음성 입력을 마무리하는 중…", false, true);
        current.stream.getTracks().forEach(track => track.stop());
        current.flushTimeout = setTimeout(() => finish(current, failure, true), 1500);
        current.node.port.postMessage("flush");
      }
    }
    return current.done.then(({ value, failed }) => {
      if (failed) throw Object.assign(new Error(text(failure)), { code: "voice" });
      return value;
    });
  }

  const cancel = () => { if (session) finish(session); };
  const controller = { cancel, stop, dispose: () => { cancel(); events.abort(); controls.delete(prompt); } };
  controls.set(prompt, controller);
  button.textContent = `🎤 ${text("음성입력")}`;
  report();
  button.addEventListener("click", () => {
    if (session) void stop().catch(() => {});
    else void start();
  }, listen);
  prompt.addEventListener("input", () => { if (session && prompt.value !== session.value) cancel(); }, listen);
  window.addEventListener("pagehide", cancel, listen);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && session?.node) void stop()?.catch(() => {});
  }, listen);
  return controller;
}

export function finishPromptInput(id) {
  const prompt = document.getElementById(id);
  return translations.get(prompt)?.result ?? controls.get(prompt)?.stop();
}

export function createVoicePrompt(React, jsx, jsxs) {
  return function VoicePrompt({ language, enabled = true, voiceDisabled, fieldRef, onTranscript, onTranslation, touchTranslation = true, ...field }) {
    const prompt = React.useRef(null);
    const button = React.useRef(null);
    const status = React.useRef(null);
    const [translationStatus, setTranslationStatus] = React.useState("");
    const [translating, setTranslating] = React.useState(false);
    const [savedTranslation, setSavedTranslation] = React.useState(null);
    const originalPrompt = touchTranslation && savedTranslation?.translated === field.value ? savedTranslation?.source : undefined;
    const showDeepL = enabled;
    const assignPrompt = React.useCallback(element => {
      prompt.current = element;
      if (fieldRef) fieldRef.current = element;
    }, [fieldRef]);
    const currentProps = React.useRef({ language, onTranscript });
    currentProps.current = { language, onTranscript };
    React.useEffect(() => {
      if (!enabled) return;
      const control = setupPromptVoice(prompt.current, button.current, status.current,
        () => currentProps.current.language, (value, transcript) => currentProps.current.onTranscript(value, transcript));
      return control.dispose;
    }, [enabled, field.id]);
    React.useEffect(() => {
      const element = prompt.current;
      setTranslating(false);
      setTranslationStatus("");
      setSavedTranslation(null);
      return () => cancelTranslation(element);
    }, [showDeepL, field.id]);
    React.useEffect(() => {
      if (savedTranslation && originalPrompt === undefined) setSavedTranslation(null);
    }, [savedTranslation, originalPrompt]);

    function cancelTranslation(element) {
      const request = translations.get(element);
      if (!request) return;
      translations.delete(element);
      request.controller.abort();
    }

    function translateOnTouch(event) {
      if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1 ||
        !window.matchMedia("(max-width: 1024px) and (any-pointer: coarse)").matches) return;
      const { clientX, clientY } = event.changedTouches[0];
      if (!event.currentTarget.contains(document.elementFromPoint(clientX, clientY))) return;
      event.preventDefault();
      prompt.current?.blur();
      void translateInPlace();
    }

    async function translateInPlace() {
      const element = prompt.current;
      if (translations.has(element)) return;
      if (originalPrompt !== undefined) {
        onTranslation(originalPrompt);
        setSavedTranslation(null);
        setTranslationStatus("");
        return;
      }
      const autoDetect = touchTranslation && window.matchMedia("(max-width: 767px), (max-width: 1024px) and (any-pointer: coarse)").matches;
      const controller = new AbortController();
      const { signal } = controller;
      let source;
      const result = (async () => {
        source = (await controls.get(element)?.stop()) ?? element.value;
        const original = source.trim();
        signal.throwIfAborted();
        if (!original || original.length > limit) {
          throw Object.assign(new Error(copy(language, "프롬프트를 1~1,500자로 입력해 주세요.")), { code: "prompt" });
        }
        if (!autoDetect && !/\p{Script=Hangul}/u.test(original)) return source;
        const body = autoDetect ? { prompt: original, autoDetect } : { prompt: original };
        const { translation } = await requestVoice("/api/studio-prompt-translation", "application/json", JSON.stringify(body), 12_000, signal);
        signal.throwIfAborted();
        if (autoDetect && translation === original && element.value === source) return source;
        if (element.value !== source || typeof translation !== "string" || !translation.trim() || translation.length > limit || /\p{Script=Hangul}/u.test(translation)) {
          throw new Error("translation");
        }
        return translation;
      })().catch(error => {
        if (error.code === "prompt" || error.code === "voice") throw error;
        const message = autoDetect ? "프롬프트를 번역하지 못했습니다. 원문은 그대로입니다. 다시 시도해 주세요." : translationFailure;
        throw Object.assign(new Error(copy(language, message)), { code: "translation" });
      });
      translations.set(element, { controller, result });
      setTranslating(true);
      setTranslationStatus(copy(language, "프롬프트를 번역하는 중…"));
      try {
        const value = await result;
        if (signal.aborted) return;
        if (autoDetect && value === source) {
          setTranslationStatus(copy(language, "변경 없이 원문을 유지했습니다."));
          return;
        }
        onTranslation(value);
        if (autoDetect) setSavedTranslation({ source, translated: value });
        setTranslationStatus(copy(language, "프롬프트 번역을 완료했습니다."));
      } catch (error) {
        if (!signal.aborted) setTranslationStatus(error.message);
      } finally {
        if (!signal.aborted) {
          translations.delete(element);
          setTranslating(false);
        }
      }
    }

    const statusId = `${field.id}-voice-status`;
    const translationStatusId = `${field.id}-translation-status`;
    const restoreLabel = originalPrompt === undefined ? undefined : copy(language, "원문으로 돌아가기");
    const voiceButton = jsx("button", { ref: button, type: "button", disabled: voiceDisabled || field.disabled || translating, className: "studio-voice-button",
      "aria-controls": field.id, "aria-describedby": statusId, "aria-pressed": false,
      children: `🎤 ${copy(language, "음성입력")}` });
    return jsxs(React.Fragment, { children: [
      jsxs("div", { className: enabled ? "studio-voice-field" : undefined, children: [
        jsx("textarea", { ...field, ref: assignPrompt, onChange: showDeepL ? event => {
          cancelTranslation(event.target);
          setTranslating(false);
          setTranslationStatus("");
          setSavedTranslation(null);
          field.onChange(event);
        } : field.onChange }),
        showDeepL ? jsxs("div", { className: "studio-prompt-actions", children: [
          voiceButton,
          jsxs("button", { type: "button", className: "studio-voice-button studio-deepl-button", translate: "no",
            disabled: voiceDisabled || field.disabled || translating, onClick: translateInPlace,
            onTouchEnd: touchTranslation && !(voiceDisabled || field.disabled || translating) ? translateOnTouch : undefined,
            "aria-label": restoreLabel ?? `DeepL · ${copy(language, "영어로 번역")}`, "aria-controls": field.id, "aria-describedby": translationStatusId, children: [
              jsx("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2,
                strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
                children: jsx("path", { d: "M2 5h12M8 2v3m4 0c0 6-4 10-9 12m2-8c2 3 4 5 7 6m1 6 4-9 4 9m-7-3h6" }) }),
              restoreLabel ?? "DeepL",
            ] }),
        ] }) : null,
      ] }),
      jsx("p", { id: statusId, ref: status, className: "studio-voice-status", role: "status", "aria-atomic": true }),
      showDeepL && jsx("p", { id: translationStatusId, className: "studio-voice-status", role: "status", "aria-atomic": true, children: translationStatus }),
    ] });
  };
}

export async function translateKoreanPrompt(prompt, language) {
  if (!/\p{Script=Hangul}/u.test(prompt)) return prompt;
  try {
    const { translation } = await requestVoice("/api/studio-prompt-translation", "application/json", JSON.stringify({ prompt }), 12_000);
    if (typeof translation === "string" && translation && !/\p{Script=Hangul}/u.test(translation)) return translation;
  } catch {}
  throw Object.assign(new Error(copy(language, translationFailure)), { code: "translation" });
}
