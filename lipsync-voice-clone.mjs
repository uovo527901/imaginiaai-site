import { uploadChunkBytes } from "./academy/tool-config.mjs";
import { onAdminLogout } from "./admin-session.mjs";
import { waveBlob } from "./home-audio-dsp.mjs";
import { cloneEmotions, cloneErrors, cloneFormats, cloneLanguages, cloneNameLimit, cloneSampleLimit,
  cloneSampleMaxSeconds, cloneTextLimit, validCloneDuration, validCloneName } from "./lipsync-voice-clone-config.mjs";

const endpoint = "/api/lipsync-voice-clone";
const unavailable = "Voice Clone 요청을 처리하지 못했습니다. 다시 시도해 주세요.";
const sampleFormat = file => /\.(wav|mp3)$/i.exec(file.name)?.[1].toLowerCase();

async function requestClone(method, query = "", body, type = "application/json", audio = false, signal = AbortSignal.timeout(65_000)) {
  const response = await fetch(`${endpoint}${query}`, { method, cache: "no-store",
    headers: body ? { "Content-Type": type } : undefined,
    body: body && type === "application/json" ? JSON.stringify(body) : body, signal });
  if (response.ok && audio && response.headers.get("content-type") === "audio/mpeg") return response.blob();
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || audio) throw Object.assign(new Error(result?.error || unavailable), { status: response.status });
  return result;
}

async function uploadCloneSample(sample, name, consent) {
  const { id } = await requestClone("POST", "", { action: "start", name, consent, format: sampleFormat(sample), size: sample.size });
  let submitted = false;
  try {
    for (let offset = 0; offset < sample.size; offset += uploadChunkBytes) {
      await requestClone("PUT", `?upload=${id}&part=${offset / uploadChunkBytes}`, sample.slice(offset, offset + uploadChunkBytes), "application/octet-stream");
    }
    submitted = true;
    return await requestClone("POST", "", { action: "create", upload: id, consent });
  } finally {
    if (!submitted) void requestClone("DELETE", `?upload=${id}`).catch(() => {});
  }
}

export function createLipsyncVoiceClone({ useEffect, useRef, useState }, jsx, jsxs, useFileUrl) {
  const button = (children, props) => jsx("button", { type: "button", className: "ls-secondary", ...props, children });

  return function VoiceClone({ active, disabled, clip, onClip, onDuration }) {
    const [sample, setSample] = useState(null);
    const [sampleDuration, setSampleDuration] = useState(null);
    const [name, setName] = useState("");
    const [consent, setConsent] = useState(false);
    const [voices, setVoices] = useState([]);
    const [voiceId, setVoiceId] = useState("");
    const [text, setText] = useState("");
    const [language, setLanguage] = useState("");
    const [emotion, setEmotion] = useState("auto");
    const [pending, setPending] = useState("");
    const [recording, setRecording] = useState("");
    const [seconds, setSeconds] = useState(0);
    const [error, setError] = useState("");
    const [unauthorized, setUnauthorized] = useState(false);
    const [notice, setNotice] = useState("");
    const [previewPlaying, setPreviewPlaying] = useState(false);
    const operation = useRef(false);
    const mic = useRef(null);
    const preview = useRef(null);
    const clipPlayer = useRef(null);
    const sampleUrl = useFileUrl(sample);
    const clipUrl = useFileUrl(clip);
    const locked = disabled || Boolean(pending) || Boolean(recording) || unauthorized;
    const selected = voices.find(voice => voice.id === voiceId && voice.ready);
    const speechLanguage = language || (/\p{Script=Hangul}/u.test(text) ? "KOR" : "ENG");
    const nameError = name !== "" && !validCloneName(name);
    const durationError = sampleDuration !== null && !validCloneDuration(sampleDuration);
    const canCreate = Boolean(sample && validCloneDuration(sampleDuration) && validCloneName(name) && consent);

    async function run(action, task) {
      if (operation.current) return;
      operation.current = true;
      setPending(action); setError("");
      if (action !== "preview") setNotice("");
      try {
        await task();
        setUnauthorized(false);
      } catch (error) {
        if (error.status === 401) {
          setUnauthorized(true); setVoices([]); setVoiceId(""); onClip(null);
        }
        setError(error.status || error.name === "Error" ? error.message : unavailable);
      } finally {
        operation.current = false;
        setPending("");
      }
    }

    function refreshVoices() {
      void run("list", async () => {
        const { voices } = await requestClone("GET");
        setVoices(voices);
        if (voiceId && !voices.some(voice => voice.id === voiceId && voice.ready)) { setVoiceId(""); onClip(null); }
      });
    }

    function stopRecording(device) {
      if (!device) return;
      clearTimeout(device.limit);
      clearInterval(device.clock);
      if (device.recorder?.state === "recording") device.recorder.stop();
      device.stream?.getTracks().forEach(track => track.stop());
    }

    useEffect(() => {
      if (!active) return;
      refreshVoices();
      return () => {
        const device = mic.current;
        mic.current = null;
        stopRecording(device);
        setRecording("");
      };
    }, [active]);

    function releasePreview(request = preview.current) {
      if (!request || preview.current !== request) return false;
      preview.current = null;
      request.controller.abort();
      request.audio?.pause();
      if (request.url) URL.revokeObjectURL(request.url);
      return true;
    }

    function stopPreview(request = preview.current) {
      if (releasePreview(request)) setPreviewPlaying(false);
    }

    useEffect(() => {
      stopPreview();
    }, [active, voiceId, speechLanguage, disabled]);

    useEffect(() => {
      const unsubscribe = onAdminLogout(() => stopPreview());
      return () => { unsubscribe(); releasePreview(); };
    }, []);

    function togglePreview() {
      if (previewPlaying) { stopPreview(); return; }
      if (locked || !selected || preview.current) return;
      void run("preview", async () => {
        const request = { controller: new AbortController() };
        preview.current = request;
        try {
          const signal = AbortSignal.any([request.controller.signal, AbortSignal.timeout(65_000)]);
          const sample = await requestClone("POST", "", { action: "preview", voiceId, language: speechLanguage }, undefined, true, signal);
          if (preview.current !== request) return;
          if (!sample.size) throw new Error("미리듣기 오디오를 읽지 못했습니다.");
          request.url = URL.createObjectURL(sample);
          request.audio = new Audio(request.url);
          request.audio.onended = () => stopPreview(request);
          request.audio.onerror = () => {
            if (preview.current !== request) return;
            stopPreview(request);
            setError("미리듣기 오디오를 재생하지 못했습니다.");
          };
          clipPlayer.current?.pause();
          await request.audio.play().catch(() => { throw new Error("미리듣기 오디오를 재생하지 못했습니다."); });
          if (preview.current === request) setPreviewPlaying(true);
        } catch (error) {
          if (request.controller.signal.aborted) return;
          stopPreview(request);
          throw error;
        }
      });
    }

    function chooseSample(file) {
      if (!file) return;
      setError(""); setNotice(""); setSample(null); setSampleDuration(null); setConsent(false);
      if (!Object.hasOwn(cloneFormats, sampleFormat(file)) || !file.size) { setError(cloneErrors.format); return; }
      if (file.size > cloneSampleLimit) { setError(cloneErrors.size); return; }
      setSample(file);
    }

    async function recordSample() {
      if (locked || mic.current) return;
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== "function") {
        setError("마이크 녹음을 사용할 수 없습니다. WAV 또는 MP3 파일을 올려 주세요."); return;
      }
      setError(""); setNotice(""); setSeconds(0); setRecording("requesting");
      const device = {};
      mic.current = device;
      const failRecording = message => {
        if (mic.current !== device) return;
        mic.current = null;
        stopRecording(device);
        setRecording(""); setError(message);
      };
      try {
        device.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
        if (mic.current !== device) { stopRecording(device); return; }
        const recorder = new MediaRecorder(device.stream);
        device.recorder = recorder;
        const chunks = [];
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => failRecording("마이크 녹음 중 오류가 발생했습니다.");
        recorder.onstop = async () => {
          stopRecording(device);
          if (mic.current !== device) return;
          setRecording("processing");
          try {
            const rate = 24_000;
            const context = new OfflineAudioContext(1, 1, rate);
            const decoded = await context.decodeAudioData(await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer());
            if (mic.current !== device) return;
            const samples = decoded.getChannelData(0).subarray(0, rate * cloneSampleMaxSeconds);
            if (!validCloneDuration(samples.length / rate)) { failRecording(cloneErrors.duration); return; }
            const wav = waveBlob({ sampleRate: rate, getChannelData: () => samples });
            mic.current = null;
            setRecording("");
            chooseSample(new File([wav], "목소리-녹음.wav", { type: "audio/wav" }));
          } catch {
            failRecording("녹음을 읽지 못했습니다. 다시 녹음해 주세요.");
          }
        };
        const started = Date.now();
        recorder.start(1000);
        device.clock = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
        device.limit = setTimeout(() => stopRecording(device), cloneSampleMaxSeconds * 1000);
        setRecording("active");
      } catch {
        failRecording("마이크를 열지 못했습니다. 마이크 권한과 연결을 확인해 주세요.");
      }
    }

    function createVoice() {
      if (locked || !canCreate) return;
      void run("create", async () => {
        const { voice } = await uploadCloneSample(sample, name.trim(), consent);
        setVoices(current => [voice, ...current.filter(item => item.id !== voice.id)]);
        setVoiceId(voice.ready ? voice.id : ""); onClip(null);
        setSample(null); setSampleDuration(null); setName(""); setConsent(false);
        setNotice("클론 보이스를 만들었습니다.");
      });
    }

    function deleteVoice() {
      const voice = voices.find(voice => voice.id === voiceId);
      if (locked || !voice || !window.confirm(`‘${voice.name}’ 클론 보이스를 삭제할까요?`)) return;
      void run("delete", async () => {
        await requestClone("DELETE", `?voice=${encodeURIComponent(voice.id)}`);
        setVoices(current => current.filter(item => item.id !== voice.id));
        setVoiceId(""); onClip(null);
        setNotice("클론 보이스를 삭제했습니다.");
      });
    }

    function generate() {
      if (locked || !selected || !text.trim()) return;
      void run("speech", async () => {
        onClip(null);
        const audio = await requestClone("POST", "", { action: "speech", voiceId, text: text.trim(), language: speechLanguage, emotion }, undefined, true);
        if (!audio.size) throw new Error("생성된 오디오를 읽지 못했습니다.");
        onClip(audio);
        setNotice("생성한 오디오를 립싱크에 사용합니다.");
      });
    }

    return jsx("div", { hidden: !active, children: jsxs("div", { className: "ls-tab-content ls-clone", children: [
      !unauthorized && jsxs("div", { className: "ls-clone-form", children: [
        jsxs("label", { children: ["목소리 샘플", jsx("input", { type: "file", accept: ".wav,.mp3,audio/wav,audio/mpeg", disabled: locked,
          onChange: event => { chooseSample(event.currentTarget.files[0]); event.currentTarget.value = ""; } })] }),
        jsx("p", { className: "ls-footnote", children: "WAV 또는 MP3 · 5–150초 · 25MB 이하" }),
        jsxs("div", { className: "ls-inline", children: [
          recording === "active" ? button("녹음 정지", { onClick: () => stopRecording(mic.current) }) :
            button(recording === "requesting" ? "마이크 연결 중…" : recording === "processing" ? "녹음 확인 중…" : "샘플 녹음", { disabled: locked, onClick: recordSample }),
          recording === "active" && jsx("output", { "aria-label": "샘플 녹음 시간", children: `${seconds}초` }),
        ] }),
        sampleUrl && active && jsxs("div", { className: "ls-clone-preview", children: [
          jsx("span", { children: sample.name }),
          jsx("audio", { controls: true, preload: "metadata", src: sampleUrl, "aria-label": "목소리 샘플 듣기",
            onLoadedMetadata: event => setSampleDuration(event.currentTarget.duration),
            onError: () => { setSample(null); setSampleDuration(null); setError(cloneErrors.format); } }, sampleUrl),
        ] }),
        durationError && jsx("p", { className: "ls-error", role: "alert", children: cloneErrors.duration }),
        jsxs("label", { children: ["보이스 이름", jsx("input", { type: "text", required: true, placeholder: "1–30자", maxLength: cloneNameLimit * 2,
          value: name, disabled: locked, "aria-invalid": nameError || undefined, onChange: event => setName(event.currentTarget.value) })] }),
        nameError && jsx("p", { className: "ls-error", role: "alert", children: cloneErrors.name }),
        jsxs("label", { className: "ls-clone-consent", children: [jsx("input", { type: "checkbox", checked: consent, disabled: locked,
          onChange: event => setConsent(event.currentTarget.checked) }), "본인 목소리이거나 허락받은 목소리입니다"] }),
        !consent && jsx("p", { className: "ls-footnote", children: cloneErrors.consent }),
        button(pending === "create" ? "클론 보이스 만드는 중…" : "Voice Clone 만들기", { disabled: locked || !canCreate, onClick: createVoice }),
      ] }),
      jsxs("div", { className: "ls-clone-form", children: [
        jsxs("div", { className: "ls-clone-list-heading", children: [jsx("strong", { children: "클론 보이스 목록" }),
          button("새로고침", { disabled: disabled || Boolean(pending) || Boolean(recording), onClick: refreshVoices })] }),
        pending === "list" ? jsx("p", { className: "ls-footnote", role: "status", children: "클론 보이스 목록을 불러오는 중…" }) :
          !unauthorized && !voices.length ? jsx("p", { className: "ls-footnote", children: "표시할 클론 보이스가 없습니다." }) : null,
        voices.length > 0 && jsxs("div", { className: "ls-voice-row ls-clone-voice-row", children: [
          jsxs("label", { children: ["클론 보이스 선택", jsxs("select", { value: voiceId, disabled: locked,
            onChange: event => { setVoiceId(event.currentTarget.value); onClip(null); setError(""); setNotice(""); }, children: [
              jsx("option", { value: "", children: "보이스를 선택해 주세요" }),
              ...voices.map(voice => jsx("option", { value: voice.id, children: voice.ready ? voice.name : `${voice.name} (사용 불가)` }, voice.id)),
            ] })] }),
          button(previewPlaying ? "미리듣기 정지" : pending === "preview" ? "미리듣기 준비 중…" : "미리듣기", {
            disabled: !previewPlaying && (locked || !selected), onClick: togglePreview,
          }),
          button(pending === "delete" ? "삭제 중…" : "삭제", { disabled: locked || !voiceId, onClick: deleteVoice }),
        ] }),
        selected && jsxs("div", { className: "ls-clone-form", children: [
          jsxs("label", { children: ["읽을 텍스트", jsx("textarea", { rows: 3, maxLength: cloneTextLimit, placeholder: "클론 목소리로 읽을 대사를 입력하세요.",
            disabled: locked, value: text, onChange: event => { setText(event.currentTarget.value); onClip(null); setNotice(""); } })] }),
          jsxs("label", { children: ["Speech language", jsx("select", { value: speechLanguage, disabled: locked,
            onChange: event => { setLanguage(event.currentTarget.value); onClip(null); setNotice(""); },
            children: cloneLanguages.map(([code, label]) => jsx("option", { value: code, children: label }, code)) })] }),
          jsx("div", { className: "home-media-speech-emotions", role: "group", "aria-label": "감정",
            children: cloneEmotions.map(([code, label]) => jsx("button", { type: "button", "aria-pressed": emotion === code, disabled: locked,
              onClick: () => { if (emotion !== code) { setEmotion(code); onClip(null); setNotice(""); } }, children: label }, code)) }),
          button(pending === "speech" ? "생성 중…" : "클론 목소리로 생성", {
            className: "ls-secondary ls-clone-speech-generate", disabled: locked || !text.trim(), onClick: generate,
          }),
          clipUrl && active && jsx("audio", { ref: clipPlayer, src: clipUrl, controls: true, preload: "metadata", "aria-label": "클론 음성 듣기",
            onPlay: () => stopPreview(), onLoadedMetadata: event => onDuration(event.currentTarget.duration),
            onError: () => { setError("생성된 클론 음성을 재생하지 못했습니다."); onClip(null); } }, clipUrl),
        ] }),
      ] }),
      notice && jsx("p", { className: "ls-footnote", role: "status", children: notice }),
      error && jsx("p", { className: "ls-error", role: "alert", children: error }),
    ] }) });
  };
}
