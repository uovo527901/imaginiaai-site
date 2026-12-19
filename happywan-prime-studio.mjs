import { copyCatalog } from "./site-language.mjs";
import { imageTypes, isPhotoUpload, prepareStudioPhoto, videoText } from "./video-studio.mjs";
import {
  happyWanDefaults, happyWanDurations, happyWanHasDuration, happyWanMaxImageBytes, happyWanMaxPromptLength,
  happyWanMaxReferenceFileBytes, happyWanMaxReferenceFiles,
  happyWanModes, happyWanRatios, happyWanResolutions, happyWanUsesVideo,
} from "./happywan-prime-config.mjs";

export const happyWanCardId = "happywan-prime";

const copy = copyCatalog(`
텍스트, 사진, 레퍼런스로 영상 만들기 · 영상 편집 및 연장|Generate video from text, images, or references · Edit and extend video|テキスト・画像・参照素材から動画生成 · 動画の編集と延長|用文字、图片或参考素材生成视频 · 编辑和延长视频|Créez des vidéos à partir de texte, d’images ou de références · Modifiez et prolongez vos vidéos
영상 프롬프트|Video prompt|動画プロンプト|视频提示词|Prompt vidéo
길이|Duration|長さ|时长|Durée
화질|Resolution|解像度|分辨率|Résolution
화면 비율|Aspect ratio|アスペクト比|宽高比|Format d’image
소리|Sound|音声|声音|Son
소리 켜짐|Sound on|音声オン|声音开启|Son activé
소리 꺼짐|Sound off|音声オフ|声音关闭|Son désactivé
10MB 이하의 JPEG, PNG 또는 WebP 사진 1장을 올려 주세요.|Upload one JPEG, PNG, or WebP image up to 10 MB.|10 MB以下のJPEG、PNG、WebP画像を1枚アップロードしてください。|请上传一张不超过 10 MB 的 JPEG、PNG 或 WebP 图片。|Importez une image JPEG, PNG ou WebP de 10 Mo maximum.
사진을 첫 프레임으로 사용하고 얼굴, 옷, 배경을 유지하도록 요청합니다.|The photo is used as the first frame, with instructions to preserve the face, clothing, and background.|写真を最初のフレームに使い、顔・服装・背景を維持するよう指示します。|照片将用作第一帧，并要求保留脸部、服装和背景。|La photo sert de première image, avec des instructions pour préserver le visage, les vêtements et l’arrière-plan.
레퍼런스 사진 파일 (최대 3장, 장당 10MB 이하의 JPEG, PNG, WebP)|Reference photos (up to 3 JPEG, PNG, or WebP files, 10 MB each)|参照画像ファイル（JPEG、PNG、WebPを最大3枚、1枚につき10 MB以下）|参考图片文件（最多 3 张 JPEG、PNG 或 WebP 图片，每张不超过 10 MB）|Photos de référence (jusqu’à 3 fichiers JPEG, PNG ou WebP de 10 Mo chacun)
선택한 파일 지우기|Clear selected files|選択したファイルを消去|清除所选文件|Effacer les fichiers sélectionnés
레퍼런스 이미지 URL (한 줄에 하나)|Reference image URLs (one per line)|参照画像URL（1行に1つ）|参考图片 URL（每行一个）|URL des images de référence (une par ligne)
레퍼런스 영상 URL (한 줄에 하나)|Reference video URLs (one per line)|参照動画URL（1行に1つ）|参考视频 URL（每行一个）|URL des vidéos de référence (une par ligne)
원본 영상 HTTPS URL|Source video HTTPS URL|元動画のHTTPS URL|源视频的 HTTPS URL|URL HTTPS de la vidéo source
편집 결과는 원본 영상 길이와 화면 비율을 따릅니다.|Editing follows the source video’s duration and aspect ratio.|編集結果は元動画の長さとアスペクト比に従います。|编辑结果沿用源视频的时长和宽高比。|La vidéo modifiée conserve la durée et le format de la source.
연장 길이는 새로 생성되는 구간의 길이입니다. 결과에 원본 영상은 포함되지 않습니다.|Duration is for the new segment only. The result does not include the source clip.|長さは追加区間のみを指定します。出力に元動画は含まれません。|时长仅指新片段，结果不包含源视频。|La durée s’applique au nouveau segment uniquement. La vidéo source n’est pas incluse.
영상 만들기|Generate video|動画を生成|生成视频|Générer la vidéo
영상 제출 중…|Submitting video…|リクエストを送信中…|正在提交视频…|Envoi de la demande…
영상 생성 대기 중…|Video queued…|動画生成を待機中…|视频正在排队…|Vidéo en attente…
영상 생성 중…|Generating video…|動画を生成中…|正在生成视频…|Génération de la vidéo…
영상을 만들려면 관리자 로그인이 필요합니다.|Sign in as an admin to generate videos.|動画を作るには管理者ログインが必要です。|请以管理员身份登录后生成视频。|Connectez-vous en tant qu’administrateur pour générer des vidéos.
프롬프트와 영상 설정을 확인해 주세요.|Check your prompt and video settings.|プロンプトと動画設定を確認してください。|请检查提示词和视频设置。|Vérifiez le prompt et les réglages vidéo.
사진 파일을 선택하거나 공개적으로 접근 가능한 이미지 또는 영상 HTTPS URL을 입력해 주세요.|Select photo files or enter a publicly accessible HTTPS image or video URL.|写真ファイルを選択するか、公開されている画像または動画のHTTPS URLを入力してください。|请选择图片文件，或输入可公开访问的图片或视频 HTTPS URL。|Sélectionnez des fichiers photo ou saisissez une URL HTTPS publique d’image ou de vidéo.
장당 10MB 이하의 JPEG, PNG 또는 WebP 사진을 최대 3장 선택해 주세요.|Choose up to 3 JPEG, PNG, or WebP photos, each no larger than 10 MB.|1枚10 MB以下のJPEG、PNG、WebP画像を最大3枚選んでください。|请选择最多 3 张图片，格式为 JPEG、PNG 或 WebP，每张不超过 10 MB。|Choisissez jusqu’à 3 photos JPEG, PNG ou WebP de 10 Mo maximum chacune.
파일을 사용할 때는 레퍼런스 사진이 2장 이상 필요합니다. 파일이나 이미지 URL을 추가해 주세요.|When using files, add at least 2 reference images in total. Add another file or image URL.|ファイルを使う場合は、参照画像が合計2枚以上必要です。別のファイルか画像URLを追加してください。|使用文件时，至少需要 2 张参考图片。请再添加一个文件或图片 URL。|Avec des fichiers, ajoutez au moins 2 images de référence au total. Ajoutez un fichier ou une URL d’image.
공개적으로 접근 가능한 원본 영상 HTTPS URL을 입력해 주세요.|Enter a publicly accessible HTTPS source video URL.|公開されている元動画のHTTPS URLを入力してください。|请输入可公开访问的源视频 HTTPS URL。|Saisissez une URL HTTPS publique de la vidéo source.
HappyWan Prime에 연결하지 못했습니다.|Couldn’t connect to HappyWan Prime.|HappyWan Primeに接続できませんでした。|无法连接到 HappyWan Prime。|Impossible de joindre HappyWan Prime.
영상을 생성하지 못했습니다. 프롬프트와 입력 파일을 확인해 주세요.|Couldn’t generate the video. Check your prompt and input media.|動画を生成できませんでした。プロンプトと入力素材を確認してください。|无法生成视频，请检查提示词和输入素材。|Impossible de générer la vidéo. Vérifiez le prompt et les médias fournis.
영상 상태를 확인하지 못했습니다.|Couldn’t check the video status.|動画の状態を確認できませんでした。|无法查看视频状态。|Impossible de vérifier l’état de la vidéo.
상태 다시 확인|Check status again|状態を再確認|重新查看状态|Vérifier à nouveau
결과 영상 열기|Open result video|出力動画を開く|打开结果视频|Ouvrir la vidéo générée
`, "ko");

const messages = {
  access: "영상을 만들려면 관리자 로그인이 필요합니다.",
  input: "프롬프트와 영상 설정을 확인해 주세요.",
  image: "10MB 이하의 JPEG, PNG 또는 WebP 사진 1장을 올려 주세요.",
  reference: "사진 파일을 선택하거나 공개적으로 접근 가능한 이미지 또는 영상 HTTPS URL을 입력해 주세요.",
  referenceFiles: "장당 10MB 이하의 JPEG, PNG 또는 WebP 사진을 최대 3장 선택해 주세요.",
  referenceMinimum: "파일을 사용할 때는 레퍼런스 사진이 2장 이상 필요합니다. 파일이나 이미지 URL을 추가해 주세요.",
  video: "공개적으로 접근 가능한 원본 영상 HTTPS URL을 입력해 주세요.",
  provider: "HappyWan Prime에 연결하지 못했습니다.",
  generate: "영상을 생성하지 못했습니다. 프롬프트와 입력 파일을 확인해 주세요.",
  status: "영상 상태를 확인하지 못했습니다.",
};
const actionClass = "rounded-full border border-white/15 px-4 py-2 text-sm font-bold disabled:opacity-50";
const fieldClass = "mt-1 block w-full rounded-xl border border-white/15 bg-[#0B1420] px-3 py-2 text-white";
const labelClass = "block text-sm text-[#C9D7EA]";
const splitUrls = value => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);

const toDataUrl = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

async function requestVideo(input, signal) {
  const fallback = input.job ? "status" : "generate";
  try {
    const response = await fetch("/api/studio-happywan-prime", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input), signal: AbortSignal.any([signal, AbortSignal.timeout(input.job ? 27_000 : 30_000)]),
    });
    const data = await response.json();
    if (response.ok) return data;
    throw new Error(Object.hasOwn(messages, data?.error) ? data.error : fallback);
  } catch (failure) {
    throw new Error(Object.hasOwn(messages, failure.message) ? failure.message : fallback);
  }
}

export function createHappyWanCard(React, jsx, jsxs) {
  function ReferenceThumbnail({ file }) {
    const [url, setUrl] = React.useState();
    React.useEffect(() => {
      const preview = URL.createObjectURL(file);
      setUrl(preview);
      return () => URL.revokeObjectURL(preview);
    }, [file]);
    return jsx("img", { src: url, alt: file.name, className: "h-16 w-16 rounded-lg border border-white/15 object-cover" });
  }

  return function HappyWanCard({ language, admin, nanoBananaImage, embedded = false, promptPlaceholder, placeResult = node => node, modelBadge }) {
    const text = source => copy(language, source);
    const [mode, setMode] = React.useState("text-to-video");
    const [settings, setSettings] = React.useState(happyWanDefaults);
    const [image, setImage] = React.useState(null);
    const [referenceFiles, setReferenceFiles] = React.useState([]);
    const [referenceImages, setReferenceImages] = React.useState("");
    const [referenceVideos, setReferenceVideos] = React.useState("");
    const [video, setVideo] = React.useState("");
    const [result, setResult] = React.useState("");
    const [status, setStatus] = React.useState("");
    const [error, setError] = React.useState("");
    const [retryJob, setRetryJob] = React.useState("");
    const active = React.useRef(null);
    const card = React.useRef(null);
    const promptInput = React.useRef(null);
    const imageInput = React.useRef(null);
    const referenceInput = React.useRef(null);

    React.useEffect(() => {
      if (embedded || window.location.hash !== `#${happyWanCardId}` || !card.current) return;
      card.current.open = true;
      const frame = requestAnimationFrame(() => card.current?.scrollIntoView());
      return () => cancelAnimationFrame(frame);
    }, [embedded]);
    React.useEffect(() => () => active.current?.abort(), []);
    React.useLayoutEffect(() => {
      if (!nanoBananaImage) return;
      if (imageInput.current) imageInput.current.value = "";
      setImage(nanoBananaImage);
      setMode("image-to-video");
      setSettings(current => ({ ...current, duration: 45, resolution: "720p", ratio: "16:9" }));
      card.current.open = true;
      const frame = requestAnimationFrame(() => card.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return () => cancelAnimationFrame(frame);
    }, [nanoBananaImage]);

    async function generate(job) {
      if (active.current) return;
      if (!admin) { setError("access"); return; }
      const controller = new AbortController();
      const { signal } = controller;
      active.current = controller;
      setError("");
      setRetryJob("");
      setStatus("영상 제출 중…");
      try {
        if (!job) {
          const input = { mode, prompt: promptInput.current.value, ...settings };
          if (mode === "image-to-video") {
            if (!isPhotoUpload(image)) throw new Error("image");
            try {
              const { blob } = await prepareStudioPhoto(image, happyWanMaxImageBytes);
              input.image = await toDataUrl(blob);
            } catch { throw new Error("image"); }
          } else if (mode === "reference-to-video") {
            input.referenceImages = splitUrls(referenceImages);
            input.referenceVideos = splitUrls(referenceVideos);
            if (referenceFiles.length) {
              if (referenceFiles.length + input.referenceImages.length < 2) throw new Error("referenceMinimum");
              input.referenceFiles = [];
              try {
                for (const file of referenceFiles) {
                  const { blob } = await prepareStudioPhoto(file, happyWanMaxReferenceFileBytes);
                  signal.throwIfAborted();
                  input.referenceFiles.push(await toDataUrl(blob));
                }
              } catch { throw new Error("referenceFiles"); }
            } else if (!input.referenceImages.length && !input.referenceVideos.length) throw new Error("reference");
          } else if (happyWanUsesVideo(mode)) {
            input.video = video.trim();
          }
          setResult("");
          ({ job } = await requestVideo(input, signal));
          if (!job) throw new Error("generate");
        }
        setStatus("영상 생성 대기 중…");
        const deadline = Date.now() + 20 * 60_000;
        while (!signal.aborted && Date.now() < deadline) {
          await new Promise(resolve => setTimeout(resolve, 5000));
          signal.throwIfAborted();
          const state = await requestVideo({ job }, signal);
          if (state.status === "completed" && state.url) { setResult(state.url); return; }
          if (!["queued", "processing"].includes(state.status)) throw new Error("status");
          setStatus(state.status === "queued" ? "영상 생성 대기 중…" : "영상 생성 중…");
        }
        throw new Error("status");
      } catch (failure) {
        if (!signal.aborted) {
          setError(failure.message);
          if (job && ["status", "provider", "access"].includes(failure.message)) setRetryJob(job);
        }
      } finally {
        active.current = null;
        if (!signal.aborted) setStatus("");
      }
    }

    const busy = !!status;
    const setSetting = (name, value) => setSettings(current => ({ ...current, [name]: value }));
    const selector = (name, label, choices) => jsxs("label", { className: labelClass, children: [text(label), jsx("select", {
      className: fieldClass, value: settings[name], disabled: busy, onChange: event => setSetting(name, event.target.value),
      children: choices.map(value => jsx("option", { value, children: value }, value)),
    })] });
    const field = (label, element, props) => jsxs("label", { className: labelClass, children: [text(label), jsx(element, { className: fieldClass, disabled: busy, ...props })] });

    return jsxs(embedded ? "div" : "details", { id: embedded ? undefined : happyWanCardId, ref: card, className: embedded ? "home-create-native" : "mt-4 scroll-mt-24 rounded-3xl border border-white/10 bg-[#0B1420] p-4 sm:p-6", children: [
      jsxs(embedded ? "div" : "summary", { className: embedded ? undefined : "cursor-pointer text-[#C9D7EA]", children: [
        jsx("span", { className: "text-lg font-bold text-white", lang: "en", children: "HappyWan Prime" }),
        jsx("span", { className: "home-navbar-new", lang: "en", children: "NEW" }),
        modelBadge,
        jsx("span", { className: "mt-1 block text-sm", children: text("텍스트, 사진, 레퍼런스로 영상 만들기 · 영상 편집 및 연장") }),
      ] }),
      jsxs("form", { className: "mt-4", onSubmit: event => { event.preventDefault(); void generate(); }, children: [
        jsxs("fieldset", { className: "space-y-3", children: [
          jsx("div", { className: "flex flex-wrap gap-2", children: Object.entries(happyWanModes).map(([value, label]) => jsx("button", {
            type: "button", lang: "en", "aria-pressed": mode === value, className: `${actionClass} aria-pressed:border-[#FF4D2E] aria-pressed:bg-[#FF4D2E]/15`,
            disabled: busy, onClick: () => { setMode(value); setError(""); }, children: label,
          }, value)) }),
          mode === "image-to-video" && jsxs("div", { children: [
            field(messages.image, "input", {
              ref: imageInput, type: "file", required: !image, accept: imageTypes.join(","), onChange: event => {
                const file = event.target.files?.[0];
                setImage(isPhotoUpload(file) ? file : null);
                setError(file && !isPhotoUpload(file) ? "image" : "");
              },
            }),
            image && jsx("p", { className: "mt-1 text-xs [overflow-wrap:anywhere]", children: image.name }),
            jsx("p", { className: "mt-1 text-xs text-[#9AAFC8]", children: text("사진을 첫 프레임으로 사용하고 얼굴, 옷, 배경을 유지하도록 요청합니다.") }),
          ] }),
          mode === "reference-to-video" && jsxs("div", { className: "space-y-3", children: [
            jsxs("div", { children: [
              field("레퍼런스 사진 파일 (최대 3장, 장당 10MB 이하의 JPEG, PNG, WebP)", "input", {
                ref: referenceInput, type: "file", multiple: true, accept: imageTypes.join(","), onChange: event => {
                  const files = Array.from(event.target.files);
                  const invalid = files.length > happyWanMaxReferenceFiles || !files.every(isPhotoUpload);
                  if (invalid) event.target.value = "";
                  setReferenceFiles(invalid ? [] : files);
                  setError(invalid ? "referenceFiles" : "");
                },
              }),
              !!referenceFiles.length && jsxs("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [
                ...referenceFiles.map((file, index) => jsx(ReferenceThumbnail, { file }, index)),
                jsx("button", {
                  type: "button", className: actionClass, disabled: busy, onClick: () => {
                    referenceInput.current.value = "";
                    setReferenceFiles([]);
                    setError("");
                  }, children: text("선택한 파일 지우기"),
                }),
              ] }),
            ] }),
            jsxs("div", { className: "grid gap-3 sm:grid-cols-2", children: [
              field("레퍼런스 이미지 URL (한 줄에 하나)", "textarea", { rows: 2, value: referenceImages, onChange: event => setReferenceImages(event.target.value) }),
              field("레퍼런스 영상 URL (한 줄에 하나)", "textarea", { rows: 2, value: referenceVideos, onChange: event => setReferenceVideos(event.target.value) }),
            ] }),
          ] }),
          happyWanUsesVideo(mode) && field("원본 영상 HTTPS URL", "input", {
            type: "url", required: true, maxLength: 4096, value: video, onChange: event => setVideo(event.target.value),
          }),
          jsxs("label", { className: labelClass, children: [text("영상 프롬프트"), jsx("textarea", {
            ref: promptInput, name: "prompt", className: `${fieldClass} pointer-events-auto`,
            required: true, maxLength: happyWanMaxPromptLength, rows: 3, placeholder: promptPlaceholder,
          })] }),
          happyWanHasDuration(mode) && jsxs("fieldset", { className: labelClass, children: [
            jsx("legend", { children: text("길이") }),
            jsx("div", { className: "mt-1 flex flex-wrap gap-2", children: happyWanDurations.map(duration => {
              const selected = settings.duration === duration;
              return jsx("button", {
                type: "button", className: actionClass,
                style: selected ? { backgroundColor: "#2563EB", borderColor: "#2563EB", color: "#FFFFFF" } : undefined,
                "aria-pressed": selected, onClick: () => setSetting("duration", duration),
                children: videoText(language, "{count}초", { count: duration }),
              }, duration);
            }) }),
          ] }),
          jsxs("div", { className: "grid max-w-[640px] grid-cols-2 items-end gap-3 sm:grid-cols-4", children: [
            selector("resolution", "화질", happyWanResolutions),
            !happyWanUsesVideo(mode) && selector("ratio", "화면 비율", happyWanRatios),
            jsx("button", { type: "button", className: `${actionClass} min-h-10 aria-pressed:border-[#FF4D2E] aria-pressed:bg-[#FF4D2E]/15`,
              "aria-label": text("소리"), "aria-pressed": settings.audio, disabled: busy, onClick: () => setSetting("audio", !settings.audio),
              children: text(settings.audio ? "소리 켜짐" : "소리 꺼짐"),
            }),
          ] }),
          happyWanUsesVideo(mode) && jsx("p", { className: "text-xs text-[#9AAFC8]", children: text(mode === "edit-video"
            ? "편집 결과는 원본 영상 길이와 화면 비율을 따릅니다."
            : "연장 길이는 새로 생성되는 구간의 길이입니다. 결과에 원본 영상은 포함되지 않습니다.") }),
          jsx("button", { type: "submit", disabled: busy, className: `${actionClass} bg-[#FF4D2E] text-white`, children: text("영상 만들기") }),
        ] }),
      ] }),
      !admin && !embedded && error !== "access" && jsx("p", { className: "mt-2 text-sm text-[#FFC24B]", children: text(messages.access) }),
      status && jsx("p", { role: "status", className: "mt-2 text-sm text-[#9AAFC8]", children: text(status) }),
      error && jsx("p", { role: "alert", className: "mt-2 text-sm text-[#FFC24B]", children: text((embedded && error === "access" ? null : messages[error]) || messages.generate) }),
      retryJob && jsx("button", { type: "button", disabled: !admin || busy, className: `${actionClass} mt-2`, onClick: () => void generate(retryJob), children: text("상태 다시 확인") }),
      result && placeResult(jsxs("div", { className: "mt-4 max-w-[640px]", children: [
        jsx("video", { src: result, controls: true, playsInline: true, preload: "metadata", className: "w-full rounded-2xl bg-black" }),
        jsx("a", { href: result, target: "_blank", rel: "noopener noreferrer", className: "mt-2 inline-block text-sm text-[#C9D7EA] underline", children: text("결과 영상 열기") }),
      ] })),
    ] });
  };
}
