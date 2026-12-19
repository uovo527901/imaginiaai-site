import { copyCatalog } from "./site-language.mjs";
import { imageTypes, isPhotoUpload, prepareStudioPhoto, videoText } from "./video-studio.mjs";
import { adminGenerationMessage, requireGenerationAdmin } from "./admin-session.mjs";
import { studioUpload } from "./studio-workspace.mjs";
import { audioVoices } from "./home-audio-voices.mjs";
import { applyVoiceProfile, createAudioGallery } from "./home-audio-gallery.mjs";
import { communityCard } from "./home-audio-catalog.mjs";
import { createSpeechVoicePicker } from "./speech-voice-picker.mjs";

const copy = copyCatalog(`
읽을 텍스트|Text to read|読み上げるテキスト|朗读文本|Texte à lire
음악 설명|Music description|曲の説明|音乐描述|Description du morceau
예: 밝은 카페 재즈, 신나는 K-POP|E.g. bright café jazz or upbeat K-pop|例：明るいカフェジャズ、軽快なK-POP|例如：明快的咖啡馆爵士、热情的 K-POP|Ex. : jazz de café enjoué ou K-pop entraînante
목소리|Voice|音声|人声|Voix
여성|Female|女性|女声|Féminine
남성|Male|男性|男声|Masculine
음성 언어|Speech language|音声言語|语音语言|Langue de la voix
한국어|Korean|韓国語|韩语|Coréen
영어|English|英語|英语|Anglais
일본어|Japanese|日本語|日语|Japonais
중국어|Chinese|中国語|中文|Chinois
스페인어|Spanish|スペイン語|西班牙语|Espagnol
감정|Emotion|感情|情感|Émotion
자동|Auto|自動|自动|Auto
기쁨|Happy|喜び|高兴|Joie
슬픔|Sad|悲しみ|悲伤|Tristesse
화남|Angry|怒り|愤怒|Colère
속삭임|Whisper|ささやき|耳语|Chuchotement
톤업|Tone up|トーンアップ|提高语调|Ton haut
톤다운|Tone down|トーンダウン|降低语调|Ton bas
사진 업로드|Upload photo|写真をアップロード|上传照片|Importer une photo
스타일|Style|スタイル|风格|Style
재즈|Jazz|ジャズ|爵士|Jazz
팝|Pop|ポップ|流行|Pop
힙합|Hip-hop|ヒップホップ|嘻哈|Hip-hop
시네마틱|Cinematic|シネマティック|电影感|Cinématique
잔잔한 피아노|Soft piano|穏やかなピアノ|舒缓钢琴|Piano doux
길이|Duration|長さ|时长|Durée
{count}초|{count} sec|{count}秒|{count} 秒|{count} s
일러스트|Illustration|イラスト|插画|Illustration
생성|Generate|生成|生成|Générer
생성 중...|Generating...|生成中...|生成中...|Génération en cours...
다운로드|Download|ダウンロード|下载|Télécharger
다운로드 중...|Downloading...|ダウンロード中...|下载中...|Téléchargement...
생성된 오디오|Generated audio|生成した音声|生成的音频|Audio généré
생성된 음악|Generated music|生成した曲|生成的音乐|Musique générée
생성된 아바타|Generated avatar|生成したアバター|生成的头像|Avatar généré
10MB 이하의 JPEG, PNG 또는 WebP 사진을 올려 주세요.|Upload a JPEG, PNG, or WebP photo up to 10 MB.|10MB以下のJPEG、PNG、またはWebP写真をアップロードしてください。|请上传不超过 10 MB 的 JPEG、PNG 或 WebP 照片。|Importez une photo JPEG, PNG ou WebP de 10 Mo maximum.
생성 서비스에 연결할 수 없습니다.|Could not connect to the generation service.|生成サービスに接続できませんでした。|无法连接生成服务。|Impossible de joindre le service de génération.
아바타를 생성하지 못했습니다.|Could not generate the avatar.|アバターを生成できませんでした。|未能生成头像。|Impossible de générer l’avatar.
생성 결과를 확인하지 못했습니다.|Could not retrieve the result.|生成結果を取得できませんでした。|无法获取生成结果。|Impossible de récupérer le résultat.
결과를 불러오지 못했습니다.|Could not load the result.|結果を読み込めませんでした。|无法加载结果。|Impossible de charger le résultat.
다운로드하지 못했습니다.|Could not download the result.|ダウンロードできませんでした。|无法下载结果。|Impossible de télécharger le résultat.
입력값을 확인해 주세요.|Check your input.|入力内容を確認してください。|请检查输入。|Vérifiez votre saisie.
요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.|Too many requests. Try again shortly.|リクエストが多すぎます。しばらくしてからお試しください。|请求过多，请稍后再试。|Trop de demandes. Réessayez dans un instant.
`, "ko");

const photoError = "10MB 이하의 JPEG, PNG 또는 WebP 사진을 올려 주세요.";
const speechTextLimit = 2000;
const speechLengthError = "텍스트는 2000자 이하로 입력해 주세요.";
const typecastLanguages = [["KOR", "한국어"], ["ENG", "영어"], ["JPN", "일본어"], ["ZHO", "중국어"], ["SPA", "스페인어"]];
const typecastEmotions = [["auto", "자동"], ["happy", "기쁨"], ["sad", "슬픔"], ["angry", "화남"],
  ["whisper", "속삭임"], ["toneup", "톤업"], ["tonedown", "톤다운"]];
const legacySpeechLanguages = [["ko", "한국어"], ["en", "영어"]];
const musicStyles = [["jazz", "재즈"], ["pop", "팝"], ["hiphop", "힙합"], ["cinematic", "시네마틱"], ["piano", "잔잔한 피아노"]];
const errors = {
  input: "입력값을 확인해 주세요.",
  image: photoError,
  size: photoError,
  provider: "생성 서비스에 연결할 수 없습니다.",
  generate: "아바타를 생성하지 못했습니다.",
  status: "생성 결과를 확인하지 못했습니다.",
  rate: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
};

async function post(path, input, signal) {
  const response = await fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    signal: AbortSignal.any([signal, AbortSignal.timeout(55_000)]),
  });
  const result = await response.json().catch(() => null);
  if (response.status === 401) throw new Error("admin");
  if (!response.ok || !result) {
    if (typeof result?.providerError === "string") throw new Error(result.providerError, { cause: "fal" });
    throw new Error(result?.error || (response.status === 429 ? "rate" : response.statusText || "status"));
  }
  return result;
}

async function generateSpeech(text, voiceId, language, signal, emotion) {
  const response = await fetch("/actions", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "tts.generate", args: { text, voice_id: voiceId, language, emotion } }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(55_000)]),
  });
  if (response.status === 401) throw new Error("admin");
  if (response.status === 429) throw new Error("rate");
  if (!response.ok || response.headers.get("content-type")?.split(";", 1)[0] !== "audio/mpeg") throw new Error("speech");
  const blob = await response.blob();
  if (!blob.size) throw new Error("speech");
  return { blob };
}

async function avatarImage(photo) {
  try {
    const { blob } = await prepareStudioPhoto(photo);
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    throw new Error("image");
  }
}

async function generateQueuedMedia(path, input, signal) {
  const { ticket } = await post(path, input, signal);
  if (!ticket) throw new Error("status");
  const deadline = Date.now() + 8 * 60_000;
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 4000));
    signal.throwIfAborted();
    const result = await post(`${path}-status`, { ticket }, signal);
    if (result.status === "completed" && result.url) return result;
    if (!["queued", "processing"].includes(result.status)) break;
  }
  throw new Error("status");
}

export function createHomeMediaTools(React, jsx, jsxs) {
  const AudioGallery = createAudioGallery(React, jsx, jsxs);
  const SpeechVoicePicker = createSpeechVoicePicker(React, jsx, jsxs);

  function MediaPanel({ type, open, language, studio, galleryTarget, galleryPortal }) {
    const text = (label, values) => copy(language, label, values);
    const isAudio = type === "audio";
    const hasGallery = isAudio && !studio;
    const isSpeechStudio = isAudio && !!studio;
    const isMusic = type === "music";
    const hasAudioResult = isAudio || isMusic;
    const avatarWorkspace = !hasAudioResult && !!studio?.formId;
    const [localDescription, setLocalDescription] = React.useState("");
    const description = studio?.prompt ?? localDescription;
    const setDescription = studio?.setPrompt ?? setLocalDescription;
    const [voice, setVoice] = React.useState("");
    const [speechLanguage, setSpeechLanguage] = React.useState(language === "ko" ? "ko" : "en");
    const [selectedTypecastLanguage, setTypecastLanguage] = React.useState("");
    const [speechEmotion, setSpeechEmotion] = React.useState("auto");
    const [speechVoices, setSpeechVoices] = React.useState([]);
    const [speechVoice, setSpeechVoice] = React.useState("");
    const [galleryVoiceStatus, setGalleryVoiceStatus] = React.useState("loading");
    const [galleryVoiceAttempt, setGalleryVoiceAttempt] = React.useState(0);
    const [photo, setPhoto] = React.useState(null);
    const [photoPreview, setPhotoPreview] = React.useState(null);
    const [style, setStyle] = React.useState(isMusic ? "jazz" : "pixar");
    const [duration, setDuration] = React.useState("30");
    const [busy, setBusy] = React.useState(false);
    const [downloading, setDownloading] = React.useState(false);
    const [error, setError] = React.useState("");
    const [result, setResult] = React.useState(null);
    const [personalCards, setPersonalCards] = React.useState([]);
    const [libraryError, setLibraryError] = React.useState(false);
    const pending = React.useRef(null);
    const audio = React.useRef(null);
    const audition = React.useRef(null);
    const attemptedPlayback = React.useRef(null);
    const speechCountId = React.useId();
    const usesTypecast = isSpeechStudio || (hasGallery && speechVoices.some(choice => choice.id === voice));
    const typecastLanguage = selectedTypecastLanguage || (/\p{Script=Hangul}/u.test(description) ? "KOR" : "ENG");
    const speechLength = usesTypecast ? [...description].length : 0;
    const speechTooLong = speechLength > speechTextLimit;
    const resultLabel = text(isMusic ? "생성된 음악" : isAudio ? "생성된 오디오" : "생성된 아바타");
    const canGenerate = !!(hasAudioResult ? description.trim() : photo) &&
      !speechTooLong && (!isSpeechStudio || speechVoices.some(choice => choice.id === speechVoice)) &&
      (!hasGallery || (voice && (usesTypecast || description.trim().length <= 1000)));

    React.useEffect(() => () => pending.current?.abort(), []);
    React.useEffect(() => {
      if (!avatarWorkspace || !photo) {
        setPhotoPreview(null);
        return;
      }
      const url = URL.createObjectURL(photo);
      setPhotoPreview(url);
      return () => URL.revokeObjectURL(url);
    }, [avatarWorkspace, photo]);
    React.useEffect(() => {
      if (!hasGallery || !open) return;
      const controller = new AbortController();
      setLibraryError(false);
      fetch("/api/home-audio-community", { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]) })
        .then(response => {
          if (!response.ok) throw new Error("library");
          return response.json();
        })
        .then(({ cards }) => {
          if (controller.signal.aborted) return;
          const loaded = cards.map(communityCard).filter(Boolean);
          setPersonalCards(current => [...new Map([...current, ...loaded].map(card => [card.id, card])).values()]);
        })
        .catch(() => { if (!controller.signal.aborted) setLibraryError(true); });
      return () => controller.abort();
    }, [hasGallery, open]);
    React.useEffect(() => {
      if (!isSpeechStudio || !open) return;
      const controller = new AbortController();
      post("/actions", { action: "tts.voices" }, controller.signal)
        .then(({ voices, defaultVoiceId }) => {
          if (controller.signal.aborted) return;
          if (!Array.isArray(voices) || voices.length !== 30) throw new Error();
          setSpeechVoices(voices);
          setSpeechVoice(current => voices.some(choice => choice.id === current) ? current : defaultVoiceId);
        })
        .catch(() => {
          if (!controller.signal.aborted) setError("보이스 목록을 불러오지 못했습니다.");
        });
      return () => controller.abort();
    }, [isSpeechStudio, open]);
    React.useEffect(() => {
      if (!hasGallery || !open || speechVoices.length) return;
      const controller = new AbortController();
      setGalleryVoiceStatus("loading");
      post("/actions", { action: "tts.voices" }, controller.signal)
        .then(({ voices, defaultVoiceId }) => {
          if (controller.signal.aborted) return;
          if (!Array.isArray(voices) || voices.length !== 30) throw new Error();
          setSpeechVoices(voices);
          setVoice(current => current || defaultVoiceId);
          setGalleryVoiceStatus("ready");
        })
        .catch(() => {
          if (!controller.signal.aborted) setGalleryVoiceStatus("error");
        });
      return () => controller.abort();
    }, [hasGallery, open, galleryVoiceAttempt, speechVoices.length]);
    React.useEffect(() => {
      if (result?.blob) return () => URL.revokeObjectURL(result.url);
    }, [result]);
    React.useEffect(() => {
      if (!open) audio.current?.pause();
      else if (result && audio.current && attemptedPlayback.current !== result) {
        attemptedPlayback.current = result;
        audio.current.play().catch(() => {});
      }
    }, [open, result]);

    async function requestVoice(phrase, choice, locale, signal) {
      const preset = personalCards.find(card => card.type === "voice" && card.id === choice)?.preset ?? choice;
      const response = await post("/api/home-audio", { text: phrase, voice: preset, language: locale }, signal);
      if (!response.url) throw new Error("status");
      return applyVoiceProfile(response, preset, signal);
    }

    async function saveCommunityCard(fields) {
      const { card: saved } = await post("/api/home-audio-community", fields, AbortSignal.timeout(12_000));
      const card = communityCard(saved);
      if (!card) throw new Error("library");
      setPersonalCards(current => [card, ...current.filter(item => item.id !== card.id)]);
      setLibraryError(false);
    }

    async function generate(event) {
      event.preventDefault();
      if (pending.current || !canGenerate) return;
      const controller = new AbortController();
      pending.current = controller;
      audition.current?.();
      setBusy(true);
      setResult(null);
      setError("");
      try {
        if (!hasAudioResult) await requireGenerationAdmin(controller.signal);
        const output = isMusic
          ? await generateQueuedMedia("/api/home-music", { prompt: description.trim(), style, duration: Number(duration) }, controller.signal)
          : usesTypecast
            ? await generateSpeech(description, isSpeechStudio ? speechVoice : voice, typecastLanguage, controller.signal,
              hasGallery ? speechEmotion : undefined)
            : isAudio
              ? await requestVoice(description.trim(), voice, speechLanguage, controller.signal)
              : await generateQueuedMedia("/api/home-avatar", { image: await avatarImage(photo), style }, controller.signal);
        if (!output.url && !output.blob) throw new Error("status");
        controller.signal.throwIfAborted();
        setResult(output.blob ? { ...output, url: URL.createObjectURL(output.blob) } : output);
      } catch (failure) {
        if (!controller.signal.aborted) {
          if (failure.code === "admin" || failure.message === "admin") setError(videoText(language, adminGenerationMessage));
          else if (usesTypecast) setError(failure.message === "rate" ? errors.rate : "음성을 생성하지 못했습니다. 다시 시도해 주세요.");
          else setError(failure.cause === "fal" ? failure : failure.message);
        }
      } finally {
        pending.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }

    async function download() {
      if (!result || downloading) return;
      setDownloading(true);
      setError("");
      try {
        const response = await fetch(result.url, { credentials: "omit", signal: AbortSignal.timeout(30_000) });
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = isMusic ? (blob.type === "audio/mpeg" ? "ai-music.mp3" : "ai-music.wav") : isAudio ? (result.blob && blob.type !== "audio/mpeg" ? "ai-audio.wav" : "ai-audio.mp3") : "ai-avatar.jpg";
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);
      } catch {
        setError("다운로드하지 못했습니다.");
      } finally {
        setDownloading(false);
      }
    }

    const select = (label, value, setValue, options, labelProps) => jsxs("label", { ...labelProps, children: [text(label),
      jsx("select", { value, disabled: busy || !setValue, onChange: setValue ? event => setValue(event.target.value) : undefined,
        children: options.map(([id, name, literal]) => jsx("option", { value: id, disabled: id === "" || undefined, children: literal ? name : text(name) }, id)),
      }),
    ] });

    const languageControl = isAudio && (usesTypecast || !voice
      ? select("음성 언어", typecastLanguage, setTypecastLanguage, typecastLanguages)
      : select("음성 언어", speechLanguage, setSpeechLanguage, legacySpeechLanguages));

    const uploadInput = jsx("input", { type: "file", accept: imageTypes.join(","), required: true, disabled: busy,
      onChange: event => {
        const file = event.target.files[0];
        const valid = isPhotoUpload(file);
        setPhoto(valid ? file : null);
        setError(file && !valid ? "image" : "");
        if (!valid) event.target.value = "";
      },
    });

    const gallery = hasGallery && open && jsx(AudioGallery, { language, speechLanguage, description, voice, setVoice, busy, requestVoice,
      speechVoices, galleryVoiceStatus, retryVoices: () => setGalleryVoiceAttempt(attempt => attempt + 1),
      pauseResult: () => audio.current?.pause(), audition, personalCards, libraryError, saveCommunityCard });

    return jsxs("div", { id: studio ? undefined : `home-create-panel-${type}`, role: studio ? undefined : "tabpanel",
      "aria-labelledby": studio ? undefined : `home-create-tab-${type}`,
      className: "home-create-native home-media-panel", hidden: !open, children: [
        jsxs("form", { id: studio?.formId, onSubmit: generate, "aria-busy": busy, children: [
          hasAudioResult ? jsxs("label", { children: [text(isMusic ? "음악 설명" : "읽을 텍스트"), jsx("textarea", { rows: 4, maxLength: usesTypecast ? undefined : 1000, required: true,
            placeholder: isMusic ? text("예: 밝은 카페 재즈, 신나는 K-POP") : undefined,
            "aria-describedby": usesTypecast ? speechCountId : undefined, "aria-invalid": speechTooLong || undefined,
            disabled: busy, value: description, onChange: event => setDescription(event.target.value) }),
            usesTypecast && jsx("small", { id: speechCountId, children: `${speechLength}/${speechTextLimit}` })] }) :
            studio ? studioUpload(jsx, jsxs, language, uploadInput, { filename: photo?.name, disabled: busy, preview: photoPreview }) :
              jsxs("label", { children: [text("사진 업로드"), uploadInput] }),
          jsxs("div", { className: "home-media-toolbar", children: [
            isSpeechStudio ? jsx(SpeechVoicePicker, { voice: speechVoice, setVoice: setSpeechVoice, voices: speechVoices, language, busy,
              active: open, label: text("목소리"), pauseResult: () => audio.current?.pause(),
              onPreviewError: () => setError("미리듣기를 재생하지 못했습니다.") }) : isAudio ? select("목소리", voice, setVoice,
                [["", language === "ko" ? "보이스 선택" : "Select a voice", true],
                  ...speechVoices.map(({ id, name, category, gender, age }) => [id, `[${category}] ${name} · ${gender} ${age}`, true]),
                  ...audioVoices.map(({ id, ko, en, effect }) => [id, !effect || language === "ko" ? ko : en]),
                  ...personalCards.filter(card => card.type === "voice").map(card => [card.id, card.en, true])]) :
              avatarWorkspace ? jsxs("fieldset", { className: "studio-avatar-styles", disabled: busy, children: [
                jsx("legend", { children: text("스타일") }),
                jsx("div", { children: [["pixar", "Pixar"], ["cinematic", "시네마틱"], ["illustration", "일러스트"]].map(([id, name]) => jsxs("label", { children: [
                  jsx("input", { className: "sr-only", type: "radio", name: "studio-avatar-style", value: id, checked: style === id, onChange: () => setStyle(id) }),
                  jsx("span", { children: text(name) }),
                ] }, id)) }),
              ] }) : isMusic && studio?.formId ? jsxs("fieldset", { className: "studio-style-options", disabled: busy, children: [
                jsx("legend", { children: text("스타일") }),
                jsx("div", { children: musicStyles.map(([id, name]) => jsxs("label", { children: [
                  jsx("input", { className: "sr-only", type: "radio", name: "studio-music-style", value: id, checked: style === id, onChange: () => setStyle(id) }),
                  jsx("span", { children: text(name) }),
                ] }, id)) }),
              ] }) : select("스타일", style, setStyle, isMusic ? musicStyles : [["pixar", "Pixar"], ["cinematic", "시네마틱"], ["illustration", "일러스트"]]),
            hasGallery && (usesTypecast || !voice) ? jsxs("div", { className: "home-media-speech-language", children: [
              select("음성 언어", speechLanguage, null, legacySpeechLanguages, { "aria-hidden": true }),
              languageControl,
            ] }) : languageControl,
            isMusic && select("길이", duration, setDuration, [15, 30, 60].map(count => [String(count), text("{count}초", { count })])),
            (studio?.placeSubmit ?? (node => node))(jsx("button", { type: "submit", form: studio?.formId, className: "home-create-primary",
              disabled: busy || !canGenerate, children: text(busy ? "생성 중..." : "생성") })),
          ] }),
          hasGallery && (usesTypecast || !voice) && jsx("div", { className: "home-media-speech-emotions", role: "group",
            "aria-label": text("감정"), children: typecastEmotions.map(([id, label]) => jsx("button", { type: "button",
              "aria-pressed": speechEmotion === id, onClick: () => setSpeechEmotion(id), children: text(label),
            }, id)) }),
        ] }),
        jsx("span", { className: "sr-only", role: "status", children: busy ? text("생성 중...") : result ? resultLabel : "" }),
        (speechTooLong || error) && jsx("div", { className: "home-create-status", children: jsx("p", { role: "alert",
          children: speechTooLong ? speechLengthError : isSpeechStudio ? error : typeof error === "string" ? text(Object.hasOwn(errors, error) ? errors[error] : error) : error.message }) }),
        result && (studio?.placeResult ?? (node => node))(jsxs("div", { className: "home-media-result", children: [
          avatarWorkspace && jsx("h2", { className: "studio-avatar-showcase-title", children: resultLabel }),
          hasAudioResult ? jsx("audio", { ref: audio, controls: true, src: result.url, "aria-label": resultLabel,
            onPlay: hasGallery ? () => audition.current?.() : undefined,
            onError: () => setError("결과를 불러오지 못했습니다.") }) :
            jsx("img", { src: result.url, alt: resultLabel, onError: () => setError("결과를 불러오지 못했습니다.") }),
          jsx("button", { type: "button", className: "home-create-secondary", disabled: downloading, onClick: download,
            children: text(downloading ? "다운로드 중..." : "다운로드") }),
        ] })),
        gallery && (galleryPortal ? galleryTarget && jsxs(React.Fragment, { children: [
          jsx("a", { className: "toast-audio-gallery-link", href: "#toast-audio-gallery", onClick: event => {
            const destination = galleryTarget.querySelector("#toast-audio-gallery");
            if (!destination) return;
            event.preventDefault();
            destination.focus({ preventScroll: true });
            destination.scrollIntoView({ block: "start" });
          }, children: language === "ko" ? "보이스 · 효과음 둘러보기 ↓" : "Browse voices & sounds ↓" }),
          galleryPortal(gallery, galleryTarget),
        ] }) : gallery),
      ],
    });
  }

  return { MediaPanel };
}
