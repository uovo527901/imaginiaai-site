const limit = 1500;
const microphonePermission = "기기와 브라우저 설정에서 마이크 및 음성 인식 권한을 허용한 뒤 다시 시도해 주세요.";
const recognitionFailure = "음성을 인식하지 못했습니다. 다시 시도해 주세요.";
const recognitionErrors = {
  "not-allowed": microphonePermission,
  "service-not-allowed": microphonePermission,
  "audio-capture": "마이크를 사용할 수 없습니다. 기기의 마이크를 확인해 주세요.",
  "no-speech": "음성이 들리지 않았습니다. 다시 눌러 말해 주세요.",
};

export function setupPromptVoice(prompt, translate) {
  const button = document.getElementById("prompt-voice");
  const status = document.getElementById("prompt-voice-status");
  const appleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const mobile = appleMobile || navigator.userAgentData?.mobile === true ||
    navigator.userAgentData?.platform === "Android" || /\bAndroid\b/i.test(navigator.userAgent);
  let session;

  const report = (message = "") => {
    const text = message ? translate(message) : "";
    if (!mobile || status.textContent !== text) status.textContent = text;
  };
  const finish = message => {
    clearTimeout(session?.restart);
    session = undefined;
    button.disabled = false;
    button.setAttribute("aria-pressed", "false");
    report(message);
  };
  const cancel = message => {
    if (!session) return;
    const { recognition } = session;
    finish(message);
    recognition?.abort();
  };

  const restartMobile = async current => {
    const permission = await navigator.permissions?.query({ name: "microphone" }).catch(() => undefined);
    if (session !== current) return;
    if (document.hidden) {
      finish();
    } else if (permission?.state === "denied") {
      finish(microphonePermission);
    } else if (!appleMobile && permission?.state !== "granted") {
      finish("자동으로 다시 듣려면 브라우저의 사이트 설정에서 마이크를 계속 허용해 주세요.");
    } else {
      startRecognition(current);
    }
  };

  function startRecognition(current) {
    const { SpeechRecognition, original, prefix } = current;
    try {
      const recognition = new SpeechRecognition();
      let segment = "";
      let silence = false;
      current.recognition = recognition;
      recognition.lang = "ko-KR";
      recognition.interimResults = true;
      recognition.continuous = true;

      const active = () => session === current && current.recognition === recognition;
      recognition.onstart = () => {
        if (!active() || current.stopping) return;
        current.listening = true;
        report(mobile ? "녹음 중… 다시 누르면 멈춥니다." : "듣고 있어요… 다시 누르면 멈춥니다.");
      };
      recognition.onresult = event => {
        if (!active()) return;
        if (prompt.value !== current.value) {
          cancel();
          return;
        }
        segment = Array.from(event.results, result => result[0].transcript.trim()).filter(Boolean).join(" ");
        const transcript = [current.previousTranscript, segment].filter(Boolean).join(" ");
        const text = transcript ? `${prefix}${transcript}` : original;
        current.value = text.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "");
        if (prompt.value !== current.value) {
          prompt.value = current.value;
          prompt.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (text.length >= limit) cancel("프롬프트가 1,500자에 도달해 음성 입력을 멈췄습니다.");
      };
      recognition.onerror = ({ error }) => {
        if (!active()) return;
        if (mobile && error === "no-speech") {
          silence = true;
          return;
        }
        finish(recognitionErrors[error] || recognitionFailure);
      };
      recognition.onend = () => {
        if (!active()) return;
        if (!mobile || current.stopping || document.hidden) {
          finish();
          return;
        }
        if (!current.listening && !silence) {
          finish(recognitionFailure);
          return;
        }
        current.previousTranscript = [current.previousTranscript, segment].filter(Boolean).join(" ");
        current.recognition = undefined;
        current.listening = false;
        current.restart = setTimeout(() => restartMobile(current), silence ? 850 : 250);
      };

      recognition.start();
    } catch (error) {
      finish(error.name === "NotAllowedError" ? microphonePermission : recognitionFailure);
    }
  }

  button.addEventListener("click", () => {
    if (session) {
      if (!session.listening) {
        cancel();
      } else {
        session.stopping = mobile;
        button.disabled = true;
        report("음성 입력을 마무리하는 중…");
        session.recognition.stop();
      }
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!window.isSecureContext || !SpeechRecognition) {
      report("이 브라우저에서는 음성 입력을 사용할 수 없습니다. Chrome 또는 iPhone의 Safari에서 시도해 주세요.");
      return;
    }

    const original = prompt.value;
    const prefix = original && !original.endsWith("\n") ? `${original}\n` : original;
    if (prefix.length >= limit) {
      report("프롬프트가 1,500자에 도달해 음성 입력을 멈췄습니다.");
      return;
    }

    session = { SpeechRecognition, original, prefix, value: original, previousTranscript: "", listening: false };
    button.setAttribute("aria-pressed", "true");
    report("마이크를 여는 중…");
    startRecognition(session);
  });

  prompt.addEventListener("input", () => {
    if (session && prompt.value !== session.value) cancel();
  });
  document.getElementById("prompt-translate").addEventListener("click", () => cancel(), { capture: true });
  document.getElementById("previs").addEventListener("click", () => cancel());
  prompt.form.addEventListener("submit", () => cancel());
  window.addEventListener("pagehide", () => cancel());
  if (mobile) document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); });
}
