import { homeSampleVideoLimit, isLipsyncCardId, isLipsyncExampleId, sampleMediaId } from "./home-lower-card-config.mjs";
import { lipsyncExamples, lipsyncIdeas, lipsyncSamples, lipsyncTools } from "./lipsync-catalog.mjs";
import { prepareLipsyncAudio, requestLipsyncSpeech, requestLipsyncVoices, submitLipsync, uploadLipsyncMedia, waitForLipsync } from "./lipsync-client.mjs";
import { createLipsyncVoiceClone } from "./lipsync-voice-clone.mjs";
import { createLipsyncCharacters, fetchCharacterFile } from "./lipsync-characters.mjs";
import { requireGenerationAdmin } from "./admin-session.mjs";
import { lipsyncModelLabel, lipsyncResolutions, maxLipsyncAudioSeconds, planLipsync } from "./lipsync-models.mjs";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const videoTypes = ["video/mp4", "video/quicktime", "video/webm"];
const uploadTabs = [["upload", "업로드"], ["text", "텍스트 음성 변환"], ["record", "녹음"], ["clone", "Voice Clone"]];
const defaults = { resolution: "768P", ratio: "16:9", mode: "talk", speaker: "auto", intensity: 50, motionPrompt: "" };
const numberLabel = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 3 });
const sampleId = slot => sampleMediaId("ai-lipsync", slot);
const sampleImage = slot => `/lipsync-media/sample-${slot}.webp`;
const exampleAsset = (slot, extension) => `/lipsync-media/example-${slot}.${extension}`;

const glyphs = {
  upload: "M12 16V3m-4 4 4-4 4 4M4 15v5h16v-5",
  film: "M3 4h18v16H3z M7 4v16m10-16v16M3 9h4m10 0h4M3 15h4m10 0h4",
  image: "M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5M16 8h.01",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1",
  mic: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-3 0h6",
  translate: "M3 5h12M9 2v3m4 0c0 6-4 9-10 11m2-9c1 4 4 7 8 8m1 6 4-10 4 10m-7-3h6",
  camera: "M3 7h5l2-3h4l2 3h5v13H3zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12",
  muted: "M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5",
  arrow: "M6 18 18 6M8 6h10v10",
  prev: "m15 6-6 6 6 6",
  next: "m9 6 6 6-6 6",
  settings: "M4 7h16M4 17h16M8 4v6m8 4v6",
  spark: "m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z",
  down: "m6 9 6 6 6-6",
};

export function createLipsync({ Fragment, useEffect, useRef, useState }, jsx, jsxs) {
  const icon = (name, size = 20) => jsx("svg", { viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor", strokeWidth: 1.7,
    strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: jsx("path", { d: glyphs[name] }) });
  const button = (children, props = {}) => jsx("button", { type: "button", ...props, children });

  function useFileUrl(file) {
    const [asset, setAsset] = useState(null);
    useEffect(() => {
      if (!file) return;
      const url = URL.createObjectURL(file);
      setAsset({ file, url });
      return () => URL.revokeObjectURL(url);
    }, [file]);
    return asset?.file === file ? asset?.url : undefined;
  }

  const VoiceClone = createLipsyncVoiceClone({ useEffect, useRef, useState }, jsx, jsxs, useFileUrl);
  const Characters = createLipsyncCharacters({ useEffect, useRef, useState }, jsx, jsxs, useFileUrl);

  function UploadArea({ input, type, fileName, url, media, duration, disabled, onFile, onRemove, onDuration, onError }) {
    const audio = type === "audio";
    const [dragging, setDragging] = useState(false);
    const mediaProps = audio ? { controls: true, preload: "metadata", onLoadedMetadata: event => onDuration(event.currentTarget.duration), onError }
      : media === "video" ? { controls: true, playsInline: true, preload: "metadata", onError } : { alt: fileName, onError };
    return jsxs("div", { className: "ls-drop", "data-dragging": dragging || undefined,
      onDragOver: event => { event.preventDefault(); if (!disabled) setDragging(true); },
      onDragLeave: event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); },
      onDrop: event => { event.preventDefault(); setDragging(false); if (!disabled) onFile(event.dataTransfer.files[0]); }, children: [
        jsx("input", { ref: input, type: "file", accept: audio ? "audio/*,.wav,.mp3,.m4a,.ogg,.webm" : [...imageTypes, ...videoTypes].join(","), hidden: true, disabled,
          onChange: event => { onFile(event.currentTarget.files[0]); event.currentTarget.value = ""; } }),
        fileName ? jsxs("div", { className: "ls-file", children: [
          url && jsx(audio ? "audio" : media === "video" ? "video" : "img", { src: url, ...mediaProps }, url),
          jsxs("div", { className: "ls-file-meta", children: [jsx("strong", { title: fileName, children: fileName }), audio && Number.isFinite(duration) && jsx("span", { children: `${duration.toFixed(1)}초` })] }),
          jsxs("div", { className: "ls-inline", children: [button("교체", { onClick: () => input.current.click(), disabled }), button("삭제", { onClick: onRemove, disabled })] }),
        ] }) : button([icon("upload", 25), jsx("strong", { children: audio ? "클릭하여 오디오 파일을 업로드하거나 드래그 앤 드롭하세요" : "클릭하거나 사진 또는 동영상을 끌어 놓으세요" }, "label"),
          jsx("small", { children: audio ? "3초 미만도 3초로 계산됩니다." : "JPG · PNG · WebP · MP4 · MOV · WebM / 최대 100MB" }, "hint")],
        { className: "ls-drop-target", disabled, onClick: () => input.current.click() }),
      ] });
  }

  function ExampleVideo({ clip, poster, title }) {
    const video = useRef(null);
    const [muted, setMuted] = useState(true);
    function play() { video.current?.play().catch(() => {}); }
    return jsxs("div", { className: "ls-example-media", onPointerEnter: play,
      onPointerLeave: () => { if (!video.current?.matches(":focus")) video.current?.pause(); }, children: [
        jsx("video", { ref: video, src: clip, poster, muted, loop: true, playsInline: true, preload: "auto", tabIndex: 0,
          "aria-label": `${title} 미리보기`, onFocus: play, onBlur: () => video.current?.pause(), onClick: play }),
        button(icon(muted ? "muted" : "sound", 17), { className: "ls-unmute", "aria-label": muted ? "미리보기 소리 켜기" : "미리보기 소리 끄기",
          "aria-pressed": !muted, onClick: () => { video.current.muted = !muted; setMuted(!muted); play(); } }),
      ] });
  }

  function SpeechVoiceSelect({ voices, voice, busy, onSelect }) {
    const menu = useRef(null);
    const trigger = useRef(null);
    const selected = voices.find(item => item.id === voice);

    useEffect(() => {
      function dismiss(event) {
        if (menu.current?.open && !menu.current.contains(event.target)) menu.current.open = false;
      }
      document.addEventListener("pointerdown", dismiss);
      return () => document.removeEventListener("pointerdown", dismiss);
    }, []);

    function close() {
      menu.current.open = false;
      trigger.current.focus();
    }

    return jsxs("details", { className: "ls-speech-voices", ref: menu,
      onBlur: event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      },
      onKeyDown: event => {
        if (event.key === "Escape" && menu.current.open) { event.preventDefault(); close(); }
      }, children: [
        jsx("summary", { ref: trigger, "aria-label": `목소리: ${selected?.name ?? "선택"}`, "aria-disabled": busy,
          onClick: event => { if (busy) event.preventDefault(); }, children: selected?.name ?? "목소리 선택" }),
        jsx("div", { className: "ls-speech-voice-list", role: "group", "aria-label": "목소리 목록", children: voices.map(item =>
          jsx("button", { type: "button", disabled: busy, "aria-pressed": item.id === voice,
            onClick: () => { if (item.id !== voice) onSelect(item.id); close(); }, children: item.name }, item.id)) }),
      ] });
  }

  return function Lipsync({ cardMedia, workspace, onCharacterMemberChange }) {
    const [tool, setTool] = useState("lipsync");
    const [tab, setTab] = useState("upload");
    const [source, setSource] = useState(null);
    const [audio, setAudio] = useState(null);
    const [audioDuration, setAudioDuration] = useState(null);
    const [voice, setVoice] = useState("");
    const [voiceCatalog, setVoiceCatalog] = useState(null);
    const [speech, setSpeech] = useState("");
    const [speechPreview, setSpeechPreview] = useState(null);
    const [speechDuration, setSpeechDuration] = useState(null);
    const [previewing, setPreviewing] = useState(false);
    const [recording, setRecording] = useState("idle");
    const [recordStart, setRecordStart] = useState(0);
    const [recordedSeconds, setRecordedSeconds] = useState(0);
    const [recordedDuration, setRecordedDuration] = useState(null);
    const [recorded, setRecorded] = useState(null);
    const [cloneClip, setCloneClip] = useState(null);
    const [cloneDuration, setCloneDuration] = useState(null);
    const [now, setNow] = useState(Date.now);
    const [settings, setSettings] = useState(defaults);
    const [publish, setPublish] = useState(true);
    const [sourceError, setSourceError] = useState("");
    const [audioError, setAudioError] = useState("");
    const [sourceInvalid, setSourceInvalid] = useState(false);
    const [audioInvalid, setAudioInvalid] = useState(false);
    const [generationError, setGenerationError] = useState("");
    const [started, setStarted] = useState(0);
    const [result, setResult] = useState(null);
    const [preparedAudio, setPreparedAudio] = useState(null);
    const [job, setJob] = useState(null);
    const [uncertainSubmission, setUncertainSubmission] = useState(false);
    const [downloadError, setDownloadError] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [page, setPage] = useState(0);
    const composer = useRef(null);
    const sourcePanel = useRef(null);
    const audioPanel = useRef(null);
    const sourceInput = useRef(null);
    const audioInput = useRef(null);
    const recorder = useRef(null);
    const stream = useRef(null);
    const mounted = useRef(false);
    const ttsRequest = useRef(null);
    const generation = useRef(null);
    const previewPlayer = useRef(null);
    const localSourceUrl = useFileUrl(source?.file);
    const audioUrl = useFileUrl(audio);
    const recordUrl = useFileUrl(recorded);
    const speechUrl = useFileUrl(speechPreview?.blob);
    const [toolLabel, sourceTitle, sourceHint, audioTitle, audioHint] = lipsyncTools[tool];
    const selection = source?.slot && !cardMedia.hidden(sampleId(source.slot))
      ? cardMedia.content(sampleId(source.slot), { title: lipsyncSamples[source.slot - 1] }) : null;
    const character = source?.character;
    const sourceUrl = selection ? selection.video || selection.photo || sampleImage(source.slot) : character?.url ?? localSourceUrl;
    const sourceName = selection ? selection.title : character?.name ?? source?.file?.name;
    const sourceKind = selection ? (selection.video ? "video" : "image") : (character?.type ?? source?.file?.type)?.startsWith("video/") ? "video" : "image";
    const audioSelection = tab === "upload" ? audio : tab === "record" ? recorded : tab === "clone" ? cloneClip : voice && speech.trim() && JSON.stringify([speech.trim(), voice]);
    const prepared = audioSelection && preparedAudio?.input === audioSelection ? preparedAudio : null;
    const duration = prepared?.seconds ?? (tab === "upload" ? audioDuration : tab === "record" ? recordedDuration ?? recordedSeconds : tab === "clone" ? cloneDuration : speechDuration);
    const estimate = sourceUrl && audioSelection ? planLipsync(sourceKind, duration, settings.resolution) : null;
    const willTrim = Number.isFinite(duration) && duration > maxLipsyncAudioSeconds;
    const activeExamples = lipsyncExamples.map((example, index) => ({ example, slot: index + 1 })).filter(({ slot }) => !cardMedia.hidden(sampleId(`example-${slot}`)));
    const lastPage = Math.max(0, Math.ceil(activeExamples.length / 3) - 1);
    const visiblePage = Math.min(page, lastPage);
    const firstExample = visiblePage * 3;
    const busy = Boolean(started);
    const recordingBusy = recording !== "idle";

    useEffect(() => {
      mounted.current = true;
      return () => {
        mounted.current = false;
        ttsRequest.current?.abort();
        generation.current?.abort();
        if (recorder.current?.state === "recording") recorder.current.stop();
        stream.current?.getTracks().forEach(track => track.stop());
      };
    }, []);

    useEffect(() => {
      if (!started && !recordStart) return;
      const timer = setInterval(() => setNow(Date.now()), 250);
      return () => clearInterval(timer);
    }, [started, recordStart]);

    useEffect(() => {
      if (speechPreview && tab === "text") previewPlayer.current?.play().catch(() => {});
    }, [speechPreview, speechUrl, tab]);

    useEffect(() => {
      if (tab !== "text" || voiceCatalog !== null) return;
      const controller = new AbortController();
      requestLipsyncVoices(AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]))
        .then(({ voices, defaultVoiceId }) => {
          if (controller.signal.aborted) return;
          setVoice(voices.find(item => item.id === defaultVoiceId)?.id ?? voices[0].id);
          setVoiceCatalog(voices);
        })
        .catch(() => { if (!controller.signal.aborted) setVoiceCatalog(false); });
      return () => controller.abort();
    }, [tab, voiceCatalog]);

    useEffect(() => {
      if (tab === "clone" && cloneClip) { setAudioError(""); setAudioInvalid(false); }
    }, [tab, cloneClip]);

    function chooseTool(id, scroll = false) {
      setTool(id);
      if (id !== tool) setSettings(current => ({ ...current, mode: id === "music" ? "sing" : "talk" }));
      if (scroll) {
        const chip = composer.current?.querySelector(`[data-tool-id="${id}"]`);
        chip?.focus({ preventScroll: true });
        composer.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    }

    function chooseSource(file) {
      if (!file) return;
      if (![...imageTypes, ...videoTypes].includes(file.type) || !file.size || file.size > homeSampleVideoLimit) {
        setSourceError("100MB 이하의 JPG, PNG, WebP, MP4, MOV 또는 WebM을 선택해 주세요.");
        return;
      }
      setSourceError(""); setSourceInvalid(false); setSource({ file });
    }

    function chooseAudio(file) {
      if (!file) return;
      if (!file.type.startsWith("audio/") || !file.size || file.size > homeSampleVideoLimit) {
        setAudioError("100MB 이하의 오디오 파일을 선택해 주세요.");
        return;
      }
      setAudioError(""); setAudioInvalid(false); setAudioDuration(null); setAudio(file);
    }

    function clearSpeechPreview() {
      ttsRequest.current?.abort();
      ttsRequest.current = null;
      setSpeechPreview(null); setSpeechDuration(null); setPreviewing(false);
    }

    async function previewSpeech() {
      if (ttsRequest.current || !voice || !speech.trim()) return;
      const controller = new AbortController();
      ttsRequest.current = controller;
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(65_000)]);
      setPreviewing(true); setAudioError(""); setSpeechPreview(null); setSpeechDuration(null);
      try {
        setSpeechPreview(await requestLipsyncSpeech(speech.trim(), voice, signal));
      } catch (error) {
        if (!controller.signal.aborted) setAudioError(error.code === "admin" ? error.message : "목소리 미리 듣기를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.");
      } finally {
        if (ttsRequest.current === controller) { ttsRequest.current = null; setPreviewing(false); }
      }
    }

    async function startRecording() {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== "function") {
        setAudioError("이 환경에서는 마이크 녹음을 사용할 수 없습니다. 오디오 업로드를 사용해 주세요.");
        return;
      }
      setAudioError(""); setRecording("requesting");
      let mic;
      try {
        mic = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!mounted.current) { mic.getTracks().forEach(track => track.stop()); return; }
        stream.current = mic;
        const device = new MediaRecorder(mic);
        const chunks = [];
        let failed = false;
        let bytes = 0;
        const time = Date.now();
        recorder.current = device;
        device.ondataavailable = event => {
          if (failed || !event.data.size) return;
          bytes += event.data.size;
          if (bytes > homeSampleVideoLimit) {
            failed = true;
            if (mounted.current) setAudioError("녹음 파일이 최대 100MB를 넘었습니다.");
            if (device.state === "recording") device.stop();
            return;
          }
          chunks.push(event.data);
        };
        device.onerror = () => { failed = true; if (mounted.current) setAudioError("마이크 녹음 중 오류가 발생했습니다."); };
        device.onstop = () => {
          mic.getTracks().forEach(track => track.stop());
          recorder.current = null; stream.current = null;
          if (!mounted.current) return;
          setRecording("idle"); setRecordStart(0);
          if (failed) return;
          if (!chunks.length) { setAudioError("녹음된 소리가 없습니다. 다시 녹음해 주세요."); return; }
          const type = (device.mimeType || chunks[0].type).split(";")[0];
          const file = new File(chunks, `녹음.${type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm"}`, { type });
          setRecordedSeconds(Math.max(0, Date.now() - time) / 1000);
          setRecordedDuration(null);
          setRecorded(file); setAudioInvalid(false);
        };
        device.start(1000);
        setNow(time); setRecordStart(time); setRecording("active");
      } catch {
        mic?.getTracks().forEach(track => track.stop());
        if (mounted.current) { setRecording("idle"); setAudioError("마이크를 열지 못했습니다. 마이크 권한과 연결을 확인해 주세요."); }
      }
    }

    async function generate() {
      if (generation.current || recordingBusy || previewing || uncertainSubmission) return;
      const validSource = Boolean(sourceUrl);
      const validAudio = Boolean(audioSelection);
      setSourceInvalid(!validSource); setAudioInvalid(!validAudio);
      setSourceError(validSource ? "" : "사진 또는 동영상을 추가해 주세요.");
      setAudioError(validAudio ? "" : "사용할 오디오를 추가해 주세요.");
      setGenerationError("");
      if (!validSource || !validAudio) {
        const target = (validSource ? audioPanel : sourcePanel).current;
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const controller = new AbortController();
      generation.current = controller;
      const { signal } = controller;
      const time = Date.now();
      try {
        await requireGenerationAdmin(AbortSignal.any([signal, AbortSignal.timeout(10_000)]));
        setNow(time); setStarted(time); setResult(null); setJob(null); setDownloadError(false);
        let sound = prepared;
        if (!sound) {
          let file = audioSelection;
          if (tab === "text") {
            const voiceResult = speechPreview ?? await requestLipsyncSpeech(speech.trim(), voice, AbortSignal.any([signal, AbortSignal.timeout(65_000)]));
            file = voiceResult.blob;
          }
          sound = { input: audioSelection, ...await prepareLipsyncAudio(file, signal) };
          setPreparedAudio(sound);
          if (sound.seconds > maxLipsyncAudioSeconds && !willTrim) return;
        }
        const plan = planLipsync(sourceKind, sound.seconds, settings.resolution);
        setJob({ model: plan.label, status: "UPLOADING" });
        const [sourceId, audioId] = await Promise.all([
          (character ? fetchCharacterFile(character, signal) : Promise.resolve(source.file))
            .then(file => uploadLipsyncMedia(file, sourceKind, signal, selection ? sourceUrl : undefined)),
          uploadLipsyncMedia(sound.blob, "audio", signal),
        ]);
        const queued = await submitLipsync({ sourceId, audioId, sourceKind, resolution: settings.resolution, mode: settings.mode,
          ratio: settings.ratio, speaker: settings.speaker, intensity: settings.intensity, motionPrompt: settings.motionPrompt, public: publish }, signal);
        const label = lipsyncModelLabel(queued.model) ?? plan.label;
        setJob({ model: label, status: "IN_QUEUE" });
        setResult(await waitForLipsync({ audioId, ...queued }, signal, status => setJob({ model: label, status })));
      } catch (error) {
        if (!signal.aborted) {
          if (error.code === "submission_unknown") setUncertainSubmission(true);
          setGenerationError(error.name === "TimeoutError" ? "응답 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요."
            : error.name === "TypeError" ? "서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요." : error.message);
        }
      } finally {
        if (!signal.aborted) { generation.current = null; setStarted(0); setJob(null); }
      }
    }

    async function downloadResult() {
      if (downloading) return;
      setDownloading(true); setDownloadError(false);
      try {
        const response = await fetch(result, { credentials: "omit", signal: AbortSignal.timeout(60_000) });
        if (!response.ok) throw new Error("download");
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = url;
        link.download = "lipsync.mp4";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
      } catch {
        setDownloadError(true);
      } finally {
        setDownloading(false);
      }
    }

    const select = (label, key, options) => jsxs("label", { children: [label, jsx("select", { value: settings[key], "aria-label": label,
      onChange: event => setSettings(current => ({ ...current, [key]: event.target.value })), children: options.map(option => {
        const [value, title] = Array.isArray(option) ? option : [option, option];
        return jsx("option", { value, children: title }, value);
      }) })] });

    const controls = jsxs("section", { className: "ls-page ls-composer", lang: "ko", ref: composer, "aria-labelledby": "ls-composer-title", children: [
        jsxs("header", { className: "ls-hero", children: [
          jsxs("div", { className: "ls-kicker", lang: "en", children: [icon("spark", 15), "AI LIPSYNC STUDIO"] }),
          jsx("h2", { id: "ls-composer-title", children: "립싱크 ai로 2K 말하기와 노래 영상 만들기" }),
          jsx("p", { children: "립싱크 ai로 말하기와 노래 영상을 만들어 보세요. 기존 영상의 대사를 교체하거나 사람, 애니메이션, 동물 사진에 움직임을 더할 수 있습니다. 직접 녹음한 음성이나 텍스트 음성 변환을 사용하세요. 최대 2K까지 만들 수 있습니다." }),
        ] }),
        jsx("div", { className: "ls-chips", role: "group", "aria-label": "립싱크 도구", children: Object.entries(lipsyncTools).map(([id, [label]]) =>
          jsx("button", { type: "button", "data-tool-id": id, "aria-pressed": tool === id, disabled: busy, onClick: () => chooseTool(id), children: label }, id)) }),
        jsxs("div", { className: "ls-inputs", children: [
          jsxs("section", { className: "ls-panel", ref: sourcePanel, tabIndex: -1, "aria-labelledby": "ls-source-title", "data-invalid": sourceInvalid || undefined, children: [
            jsxs("h2", { id: "ls-source-title", children: [jsx("span", { "aria-hidden": true, children: "*" }), ` 1. ${sourceTitle}`] }),
            jsx("p", { className: "ls-guide", children: sourceHint }),
            jsxs("div", { className: "ls-tabframe", children: [
              jsx("div", { className: "ls-tabs", children: jsx("span", { "data-selected": true, children: "업로드" }) }),
              jsx(UploadArea, { input: sourceInput, type: "source", fileName: sourceName, url: sourceUrl, media: sourceKind, disabled: busy, onFile: chooseSource,
                onRemove: () => { setSource(null); setSourceError(""); }, onError: () => { setSource(null); setSourceError("파일을 열지 못했습니다. 다른 파일을 선택해 주세요."); } }),
            ] }),
            sourceError && jsx("p", { className: "ls-error", role: "alert", children: sourceError }),
            jsx("p", { className: "ls-sample-heading", children: "👇 아래 샘플 사진이나 동영상을 사용해 보세요" }),
            jsx("div", { className: "ls-samples", children: lipsyncSamples.map((label, index) => {
              const slot = index + 1;
              const selected = source?.slot === slot;
              const select = () => { setSource({ slot }); setSourceInvalid(false); setSourceError(""); };
              return cardMedia.present(sampleId(slot), { title: label }, ({ title, photo, video, editor }) => jsxs("div", { className: "ls-sample-slot", children: [
                button(video ? jsx("video", { src: `${video}#t=0.1`, muted: true, playsInline: true, preload: "metadata", "aria-hidden": true })
                  : jsx("img", { src: photo || sampleImage(slot), alt: "", loading: "lazy", width: 384, height: 384 }), { className: "ls-sample", "aria-label": title, title,
                    "aria-pressed": selected, disabled: busy, onClick: select }),
                editor || button(title, { className: "ls-sample-name", title, "aria-pressed": selected, disabled: busy, onClick: select }),
              ] }, slot), { selected, busy, select });
            }) }),
            cardMedia.feedbackFor(id => isLipsyncCardId(id) && !isLipsyncExampleId(id)),
            jsx(Characters, { selected: character?.id, disabled: busy, onMemberChange: onCharacterMemberChange,
              onSelect: card => { setSource({ character: card }); setSourceInvalid(false); setSourceError(""); },
              onChange: (id, card) => setSource(current => current?.character && (!id || current.character.id === id) ? (card ? { character: card } : null) : current),
            }),
          ] }),
          jsxs("section", { className: "ls-panel ls-audio-panel", ref: audioPanel, tabIndex: -1, "aria-labelledby": "ls-audio-title", "data-invalid": audioInvalid || undefined, children: [
            jsxs("h2", { id: "ls-audio-title", children: [jsx("span", { "aria-hidden": true, children: "*" }), ` 2. ${audioTitle}`] }),
            jsx("p", { className: "ls-guide", children: audioHint }),
            jsxs("div", { className: "ls-tabframe", children: [
              jsx("div", { className: "ls-tabs", role: "group", "aria-label": "오디오 입력 방식", children: uploadTabs.map(([id, label]) =>
                jsx("button", { type: "button", "aria-pressed": tab === id, disabled: busy || recordingBusy,
                  onClick: () => { if (tab === id) return; clearSpeechPreview(); setTab(id); setAudioError(""); setAudioInvalid(false); }, children: label }, id)) }),
              tab === "upload" && jsx(UploadArea, { input: audioInput, type: "audio", fileName: audio?.name, url: audioUrl, duration: audioDuration, disabled: busy, onFile: chooseAudio,
                onRemove: () => { setAudio(null); setAudioDuration(null); setAudioError(""); }, onDuration: setAudioDuration,
                onError: () => { setAudio(null); setAudioDuration(null); setAudioError("오디오 파일을 열지 못했습니다. 다른 파일을 선택해 주세요."); } }),
              tab === "text" && jsxs("div", { className: "ls-tab-content", children: [
                jsxs("label", { children: ["읽을 문장", jsx("textarea", { rows: 3, maxLength: 1000, placeholder: "목소리로 읽을 대사를 입력하세요.", disabled: busy, value: speech,
                  onChange: event => { clearSpeechPreview(); setSpeech(event.target.value); setAudioError(""); setAudioInvalid(false); } })] }),
                jsxs("div", { className: "ls-voice-row", children: [jsxs("div", { className: "ls-speech-voice-field", children: ["목소리",
                  voiceCatalog ? jsx(SpeechVoiceSelect, { voices: voiceCatalog, voice, busy, onSelect: id => {
                    clearSpeechPreview(); setVoice(id); setAudioError(""); setAudioInvalid(false);
                  } }) : voiceCatalog === false ? button("목소리 목록 다시 불러오기", { className: "ls-secondary", onClick: () => setVoiceCatalog(null) }) :
                    jsx("span", { className: "ls-speech-voice-loading", role: "status", children: "목소리 불러오는 중…" }),
                ] }), button(previewing ? "불러오는 중…" : "미리 듣기", { className: "ls-secondary", disabled: busy || previewing || !voice || !speech.trim(), onClick: previewSpeech })] }),
                speechPreview && jsx("audio", { controls: true, ref: previewPlayer, src: speechUrl, "aria-label": "목소리 미리 듣기",
                  onLoadedMetadata: event => setSpeechDuration(event.currentTarget.duration) }),
              ] }),
              tab === "record" && jsxs("div", { className: "ls-tab-content ls-record", children: [
                icon("mic", 26), jsx("output", { "aria-label": "녹음 시간", children: numberLabel(recordStart ? Math.max(0, now - recordStart) / 1000 : recordedSeconds) }),
                recording === "active" ? button("정지", { className: "ls-secondary", onClick: () => { if (recorder.current?.state === "recording") recorder.current.stop(); } })
                  : button(recording === "requesting" ? "마이크 연결 중…" : recorded ? "다시 녹음" : "마이크 녹음", { className: "ls-secondary", disabled: busy || recordingBusy, onClick: startRecording }),
                recorded && !recordingBusy && jsx("audio", { controls: true, src: recordUrl, "aria-label": "녹음 다시 듣기", onLoadedMetadata: event => {
                  if (Number.isFinite(event.currentTarget.duration)) setRecordedDuration(event.currentTarget.duration);
                } }),
              ] }),
              jsx(VoiceClone, { active: tab === "clone", disabled: busy, clip: cloneClip,
                onClip: clip => { setCloneDuration(null); setCloneClip(clip); }, onDuration: setCloneDuration }),
            ] }),
            audioError && jsx("p", { className: "ls-error", role: "alert", children: audioError }),
            jsxs("details", { className: "ls-advanced", children: [
              jsxs("summary", { children: [icon("settings", 16), "고급 설정 (선택 사항)", icon("down", 16)] }),
              jsxs("fieldset", { disabled: busy, "aria-label": "고급 설정", children: [
                select("해상도", "resolution", lipsyncResolutions), select("비율", "ratio", ["16:9", "9:16", "1:1"]),
                select("모드", "mode", [["talk", "말하기"], ["sing", "노래"]]), select("화자", "speaker", [["auto", "자동"], ["left", "왼쪽 사람"], ["right", "오른쪽 사람"]]),
                jsxs("label", { className: "ls-wide", children: [`동작 강도 · ${settings.intensity}%`, jsx("input", { type: "range", min: 0, max: 100, value: settings.intensity,
                  onChange: event => setSettings(current => ({ ...current, intensity: Number(event.target.value) })) })] }),
                jsxs("label", { className: "ls-wide", children: ["동작 프롬프트", jsx("textarea", { rows: 2, maxLength: 1000, value: settings.motionPrompt,
                  placeholder: "예: 정면을 바라보고 입을 자연스럽게 움직입니다.", onChange: event => setSettings(current => ({ ...current, motionPrompt: event.target.value })) })] }),
              ] }),
            ] }),
            jsxs("div", { className: "ls-submit", children: [
              willTrim && jsx("p", { className: "ls-trim-notice", role: "status", children: "15초까지만 사용됩니다." }),
              button([icon("spark", 19), busy ? "생성 요청 중…" : "생성하기"], { className: "ls-generate", disabled: busy || recordingBusy || previewing || uncertainSubmission, onClick: generate }),
              jsx("p", { className: "ls-footnote ls-estimate", "aria-live": "polite", children: estimate
                ? `예상 비용 ${price.format(estimate.cost)} · ${estimate.label}${estimate.resolution ? ` ${estimate.resolution}` : ""} · ${estimate.resolution === "2K" ? "fal.ai 공개 단가 $0.32/초" : "실제 청구는 fal.ai 기준"}`
                : "예상 비용은 사진·동영상과 오디오 길이를 확인한 뒤 표시됩니다." }),
              jsxs("label", { className: "ls-public", children: ["공개 표시", jsx("input", { type: "checkbox", role: "switch", checked: publish, disabled: busy, onChange: event => setPublish(event.target.checked) })] }),
              jsx("p", { className: "ls-footnote", children: "페이지를 닫아도 작업은 백그라운드에서 계속됩니다. 같은 작업을 반복해서 제출하지 마세요." }),
              busy && jsx("p", { className: "ls-progress", role: "status", children: `${job ? `${job.model}${job.model === "Fabric" ? "으로" : "로"} ${
                job.status === "UPLOADING" ? "생성 준비 중" : job.status === "IN_QUEUE" ? "생성 대기 중" : job.status === "RECONNECTING" ? "작업 상태 다시 확인 중" : "생성 중"}`
                : "오디오 준비 중"} · ${numberLabel(Math.max(0, now - started) / 1000)} 경과` }),
              generationError && jsx("p", { className: "ls-error", role: "alert", children: generationError }),
            ] }),
          ] }),
        ] }),
      ] });
    return jsxs(Fragment, { children: [workspace(controls), jsxs("div", { className: "ls-page", lang: "ko", children: [
      result && jsxs("section", { className: "ls-result ls-panel", "aria-labelledby": "ls-result-title", children: [
        jsx("h2", { id: "ls-result-title", children: "생성된 립싱크 영상" }),
        jsx("video", { src: result, controls: true, playsInline: true }),
        button(downloading ? "다운로드 준비 중…" : "Download", { className: "ls-secondary", disabled: downloading, onClick: downloadResult }),
        downloadError && jsx("a", { href: result, target: "_blank", rel: "noopener noreferrer", className: "ls-secondary", children: "동영상을 새 탭에서 열어 저장" }),
      ] }),
      jsxs("section", { className: "ls-section", "aria-labelledby": "ls-examples-title", children: [
        jsxs("header", { className: "ls-section-header", children: [
          jsx("h2", { id: "ls-examples-title", children: "동영상 예시" }),
          jsxs("div", { className: "ls-paging", children: [
            jsx("span", { "aria-live": "polite", children: activeExamples.length ? `${activeExamples.length}개 중 ${firstExample + 1}-${Math.min(firstExample + 3, activeExamples.length)}번째` : "표시할 예시가 없습니다" }),
            button(icon("prev", 17), { "aria-label": "이전 3개", disabled: visiblePage === 0, onClick: () => setPage(visiblePage - 1) }),
            button(icon("next", 17), { "aria-label": "다음 3개", disabled: visiblePage === lastPage, onClick: () => setPage(visiblePage + 1) }),
          ] }),
        ] }),
        jsx("div", { className: "ls-examples", children: activeExamples.slice(firstExample, firstExample + 3).map(({ example, slot }) => {
          const [link, badge, title, description, model, steps, tipTitle, tip] = example;
          return cardMedia.present(sampleId(`example-${slot}`), { title }, ({ video }) => jsxs("article", { className: "ls-example ls-panel", children: [
            jsx(ExampleVideo, { clip: video || exampleAsset(slot, "mp4"), poster: video ? undefined : exampleAsset(slot, "webp"), title }, video || slot),
            jsxs("div", { className: "ls-example-body", children: [
              jsxs("div", { className: "ls-badges", children: [jsx("span", { className: "ls-badge", children: badge }), !video && jsx("span", { className: "ls-concept", children: "콘셉트 미리보기" })] }),
              jsx("h3", { children: title }), jsx("p", { children: description }),
              jsxs("div", { className: "ls-model", children: ["사용 모델 유형", jsx("span", { children: model })] }),
              jsx("span", { className: "ls-step-label", children: "단계" }),
              jsx("ol", { children: steps.map(step => jsx("li", { children: step }, step)) }),
              jsxs("details", { className: "ls-tip", children: [jsx("summary", { children: tipTitle }), jsx("p", { children: tip })] }),
              button(["이 도구 열기", icon("arrow", 14)], { className: "ls-open-tool", disabled: busy, onClick: () => chooseTool(link, true) }),
            ] }),
          ] }, slot));
        }) }),
      ] }),
      jsxs("section", { className: "ls-section ls-ideas-section", "aria-labelledby": "ls-ideas-title", children: [
        jsx("h2", { id: "ls-ideas-title", children: "립싱크 ai로 무엇을 만들까요?" }),
        jsx("p", { children: "준비된 자료에서 시작하세요. 각 작업 공간에서 해당 흐름에 필요한 입력과 모델 선택지를 살펴볼 수 있습니다." }),
        jsx("div", { className: "ls-ideas", children: lipsyncIdeas.map(([link, glyph, title, description, media]) => jsxs("button", { type: "button", className: "ls-idea ls-panel", disabled: busy,
          onClick: () => chooseTool(link, true), children: [
            jsxs("span", { className: "ls-idea-top", children: [jsx("span", { className: "ls-idea-icon", children: icon(glyph) }), icon("arrow", 17)] }),
            jsx("strong", { children: title }), jsx("span", { className: "ls-idea-copy", children: description }), jsx("span", { className: "ls-idea-media", children: media }),
          ] }, link)) }),
      ] }),
    ] })] });
  };
}
