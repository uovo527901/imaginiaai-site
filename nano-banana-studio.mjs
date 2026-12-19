import { copyCatalog, siteLanguageUrl } from "./site-language.mjs";
import { imageTypes, isPhotoUpload, prepareStudioPhoto } from "./video-studio.mjs";
import { studioCopy, studioUpload } from "./studio-workspace.mjs";

export const nanoBananaCardId = "nano-banana-3";
const studioHandoffKey = "imaginia:nano-banana-video";
const videoTargets = {
  "seedance-2.5": "Seedance 2.5로 영상 만들기",
  "happywan-prime": "HappyWan Prime으로 영상 만들기",
  "kling-4": "Kling으로 영상 만들기",
  "magi-2": "Magi-2로 영상 만들기",
};

const copy = copyCatalog(`
이미지 만들기 / 이미지 고치기, 얼굴과 상품 일관성 유지|Create or edit images while keeping faces and products consistent|画像の生成・編集、顔と商品の一貫性を維持|生成或编辑图片，保持人脸和商品一致|Créez ou retouchez des images en préservant la cohérence des visages et des produits
텍스트로 이미지 만들기|Create an image from text|テキストから画像を作る|用文字生成图片|Créer une image à partir d’un texte
이미지 업로드해서 고치기|Upload and edit an image|画像をアップロードして編集|上传并编辑图片|Importer et retoucher une image
이미지 프롬프트|Image prompt|画像プロンプト|图片提示词|Prompt d’image
이미지 크기|Image resolution|画像の解像度|图片分辨率|Résolution de l’image
이미지 만들기|Create image|画像を作る|生成图片|Créer l’image
이미지 고치기|Edit image|画像を編集|编辑图片|Retoucher l’image
이미지 생성 대기 중…|Image queued…|画像生成を待機中…|图片生成排队中…|Image en attente…
이미지 처리 중…|Processing image…|画像を処理中…|正在处理图片…|Traitement de l’image…
이미지를 만들려면 관리자 로그인이 필요합니다.|Sign in as an admin to create images.|画像を作るには管理者ログインが必要です。|请以管理员身份登录后生成图片。|Connectez-vous en tant qu’administrateur pour créer des images.
10MB 이하의 JPEG, PNG 또는 WebP 사진 1장을 올려 주세요.|Upload one JPEG, PNG, or WebP image up to 10 MB.|10MB以下のJPEG、PNG、WebP画像を1枚選んでください。|请上传一张不超过 10 MB 的 JPEG、PNG 或 WebP 图片。|Importez une image JPEG, PNG ou WebP de 10 Mo maximum.
프롬프트를 3~1,500자로 입력해 주세요.|Enter a prompt of 3–1,500 characters.|プロンプトを3〜1,500文字で入力してください。|请输入 3 至 1,500 个字符的提示词。|Saisissez un prompt de 3 à 1 500 caractères.
Nano Banana 3에 연결하지 못했습니다.|Couldn’t connect to Nano Banana 3.|Nano Banana 3に接続できませんでした。|无法连接到 Nano Banana 3。|Impossible de joindre Nano Banana 3.
이미지 처리에 실패했습니다. 프롬프트와 사진을 확인해 주세요.|Couldn’t process the image. Check your prompt and photo.|画像を処理できませんでした。プロンプトと写真を確認してください。|无法处理图片，请检查提示词和照片。|Impossible de traiter l’image. Vérifiez le prompt et la photo.
이미지 상태를 확인하지 못했습니다.|Couldn’t check the image status.|画像の状態を確認できませんでした。|无法查看图片状态。|Impossible de vérifier l’état de l’image.
상태 다시 확인|Check status again|状態を再確認|重新查看状态|Vérifier à nouveau
Nano Banana 3 결과 이미지|Nano Banana 3 result|Nano Banana 3の結果画像|Nano Banana 3 结果图片|Image produite par Nano Banana 3
영상 만들기|Make video|動画を作る|制作视频|Créer une vidéo
Seedance 2.5로 영상 만들기|Make video with Seedance 2.5|Seedance 2.5で動画を作る|使用 Seedance 2.5 制作视频|Créer avec Seedance 2.5
HappyWan Prime으로 영상 만들기|Make video with HappyWan Prime|HappyWan Primeで動画を作る|使用 HappyWan Prime 制作视频|Créer avec HappyWan Prime
Kling으로 영상 만들기|Make video with Kling|Klingで動画を作る|使用 Kling 制作视频|Créer avec Kling
Magi-2로 영상 만들기|Make video with Magi-2|Magi-2で動画を作る|使用 Magi-2 制作视频|Créer avec Magi-2
이미지를 보내는 중…|Sending image…|画像を送信中…|正在发送图片…|Envoi de l’image…
이미지를 보내지 못했습니다. 다시 시도해 주세요.|Couldn’t send the image. Try again.|画像を送信できませんでした。再試行してください。|无法发送图片，请重试。|Impossible d’envoyer l’image. Réessayez.
`, "ko");

const errorMessages = {
  access: "이미지를 만들려면 관리자 로그인이 필요합니다.",
  image: "10MB 이하의 JPEG, PNG 또는 WebP 사진 1장을 올려 주세요.",
  input: "프롬프트를 3~1,500자로 입력해 주세요.",
  provider: "Nano Banana 3에 연결하지 못했습니다.",
  generate: "이미지 처리에 실패했습니다. 프롬프트와 사진을 확인해 주세요.",
  status: "이미지 상태를 확인하지 못했습니다.",
  handoff: "이미지를 보내지 못했습니다. 다시 시도해 주세요.",
};
export const nanoBananaHandoffError = language => copy(language, errorMessages.handoff);

const toDataUrl = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

async function requestImage(input, signal) {
  const fallback = input.job ? "status" : "generate";
  const response = await fetch("/api/studio-nano-banana", {
    method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
  }).catch(() => { throw new Error(fallback); });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || fallback);
  return result;
}

export async function nanoBananaVideoSource(url) {
  const target = new URL(url);
  if (target.protocol !== "https:" || target.username || target.password) throw new Error("handoff");
  const response = await fetch(target, { credentials: "omit", signal: AbortSignal.timeout(25_000) });
  if (!response.ok) throw new Error("handoff");
  const image = await response.blob();
  const type = imageTypes.includes(image.type) ? image.type : "image/jpeg";
  const { blob, width, height } = await prepareStudioPhoto(image.slice(0, image.size, type));
  const extension = blob.type === "image/jpeg" ? "jpg" : blob.type.split("/")[1];
  const name = `nano-banana-3.${extension}`;
  const file = new File([blob], name, { type: blob.type });
  return { file, width, height, name, size: file.size };
}

export function openNanoBananaStudio(image, model, language) {
  const destination = siteLanguageUrl(`/kling/?model=${model}&from=${nanoBananaCardId}#studio`, language);
  window.sessionStorage.setItem(studioHandoffKey, image);
  window.location.assign(destination);
}

export function takeNanoBananaStudioImage() {
  const url = new URL(window.location.href);
  if (url.searchParams.get("from") !== nanoBananaCardId) return null;
  url.searchParams.delete("from");
  window.history.replaceState(window.history.state, "", url);
  const image = window.sessionStorage.getItem(studioHandoffKey);
  window.sessionStorage.removeItem(studioHandoffKey);
  return image;
}

export function createNanoBananaCard(React, jsx, jsxs) {
  const actionClass = "rounded-xl border border-white/20 px-3 py-2 text-sm font-bold hover:border-white/50 disabled:cursor-not-allowed disabled:opacity-50";
  return function NanoBananaCard({ language, admin, canAnimate, onAnimate, embedded = false, studio }) {
    const text = message => copy(language, message);
    const [mode, setMode] = React.useState(studio?.mode ?? "text");
    const [resolution, setResolution] = React.useState("1K");
    const [localPrompt, setLocalPrompt] = React.useState("");
    const prompt = studio?.prompt ?? localPrompt;
    const setPrompt = studio?.setPrompt ?? setLocalPrompt;
    const [reference, setReference] = React.useState(null);
    const [result, setResult] = React.useState("");
    const [status, setStatus] = React.useState("");
    const [error, setError] = React.useState("");
    const [retryJob, setRetryJob] = React.useState("");
    const [busy, setBusy] = React.useState(false);
    const [handingOff, setHandingOff] = React.useState(false);
    const active = React.useRef(null);
    React.useEffect(() => () => active.current?.abort(), []);

    async function generate(job = "") {
      if (active.current || handingOff) return;
      if (!admin) { setError("access"); return; }
      const trimmed = prompt.trim();
      if (!job && trimmed.length < 3) { setError("input"); return; }
      if (!job && mode === "edit" && !isPhotoUpload(reference)) { setError("image"); return; }
      const controller = new AbortController();
      active.current = controller;
      const { signal } = controller;
      setBusy(true);
      setError("");
      setStatus("이미지 처리 중…");
      setRetryJob("");
      try {
        if (!job) {
          setResult("");
          const input = { mode, resolution, prompt: trimmed };
          if (mode === "edit") {
            try {
              const { blob } = await prepareStudioPhoto(reference);
              input.image = await toDataUrl(blob);
            } catch { throw new Error("image"); }
          }
          ({ job } = await requestImage(input, signal));
          if (!job) throw new Error("generate");
        }
        setStatus("이미지 생성 대기 중…");
        const deadline = Date.now() + 8 * 60_000;
        while (!signal.aborted && Date.now() < deadline) {
          await new Promise(resolve => setTimeout(resolve, 4000));
          signal.throwIfAborted();
          const state = await requestImage({ job }, signal);
          if (state.status === "completed" && state.url) { setResult(state.url); return; }
          if (!["queued", "processing"].includes(state.status)) throw new Error("status");
          setStatus(state.status === "queued" ? "이미지 생성 대기 중…" : "이미지 처리 중…");
        }
        throw new Error("status");
      } catch (failure) {
        if (!signal.aborted) {
          setError(failure.message);
          if (job && failure.message === "status") setRetryJob(job);
        }
      } finally {
        active.current = null;
        if (!signal.aborted) { setBusy(false); setStatus(""); }
      }
    }

    async function animate(event, model) {
      if (!canAnimate || busy || handingOff || !result) return;
      const card = event.currentTarget.closest("details");
      setError("");
      setHandingOff(true);
      try {
        if (await onAnimate(result, model) && card) card.open = false;
      } catch { setError("handoff"); }
      finally { setHandingOff(false); }
    }

    const modes = { text: "텍스트로 이미지 만들기", edit: "이미지 업로드해서 고치기" };
    const uploadInput = jsx("input", { type: "file", required: !reference, accept: imageTypes.join(","), className: "mt-1 block w-full text-sm",
      onChange: event => {
        const file = event.target.files?.[0];
        setReference(isPhotoUpload(file) ? file : null);
        setError(file && !isPhotoUpload(file) ? "image" : "");
      },
    });
    const resolutionField = jsxs("label", { className: studio ? "tool-studio-select" : "block text-sm text-[#C9D7EA]", children: [text("이미지 크기"), jsx("select", {
      value: resolution, onChange: event => setResolution(event.target.value), className: "ml-2 rounded-xl border border-white/15 bg-[#0B1420] px-3 py-2",
      children: ["1K", "2K", "4K"].map(value => jsx("option", { value, children: value }, value)),
    })] });
    return jsxs(embedded ? "div" : "details", { id: embedded ? undefined : nanoBananaCardId, className: embedded ? "home-create-native" : "mt-4 scroll-mt-24 rounded-3xl border border-white/10 bg-[#0B1420] p-4 sm:p-6", children: [
      !studio && jsxs(embedded ? "div" : "summary", { className: embedded ? undefined : "cursor-pointer text-[#C9D7EA]", children: [
        jsx("span", { className: "text-lg font-bold text-white", lang: "en", children: "Nano Banana 3" }),
        jsx("span", { className: "home-navbar-new", lang: "en", children: "NEW" }),
        jsx("span", { className: "mt-1 block text-sm", children: text("이미지 만들기 / 이미지 고치기, 얼굴과 상품 일관성 유지") }),
      ] }),
      jsxs("form", { id: studio?.formId, className: studio ? undefined : "mt-4", onSubmit: event => { event.preventDefault(); void generate(); }, children: [
        jsxs("fieldset", { disabled: busy || handingOff, className: studio ? "tool-studio-form" : "space-y-3", children: [
          !studio && jsx("div", { className: "flex flex-wrap gap-2", children: Object.entries(modes).map(([value, label]) => jsx("button", {
            type: "button", "aria-pressed": mode === value, className: `${actionClass} aria-pressed:border-[#FF4D2E] aria-pressed:bg-[#FF4D2E]/15`,
            onClick: () => { setMode(value); setError(""); }, children: text(label),
          }, value)) }),
          mode === "edit" && (studio ? studioUpload(jsx, jsxs, language, uploadInput, { filename: reference?.name, disabled: busy || handingOff }) :
            jsxs("label", { className: "block text-sm text-[#C9D7EA]", children: [text(errorMessages.image), uploadInput,
              reference && jsx("span", { className: "mt-1 block text-xs [overflow-wrap:anywhere]", children: reference.name })] })),
          jsxs("label", { className: "block text-sm text-[#C9D7EA]", children: [text("이미지 프롬프트"), jsx("textarea", {
            required: true, minLength: 3, maxLength: 1500, rows: 3, value: prompt, onChange: event => setPrompt(event.target.value),
            placeholder: studio ? studioCopy(language, "프롬프트를 입력하세요") : undefined,
            className: "mt-1 block w-full rounded-xl border border-white/15 bg-black/30 p-3 text-white",
          })] }),
          studio ? jsxs("div", { className: "tool-studio-settings tool-studio-image-settings", children: [studio.modelField, resolutionField] }) : resolutionField,
          (studio?.placeSubmit ?? (node => node))(jsx("button", { type: "submit", form: studio?.formId, disabled: busy || handingOff, className: `${actionClass} bg-[#FF4D2E] text-white`, children: text(mode === "edit" ? "이미지 고치기" : "이미지 만들기") })),
        ] }),
      ] }),
      !admin && error !== "access" && jsx("p", { className: "mt-2 text-sm text-[#FFC24B]", children: text(errorMessages.access) }),
      jsx("p", { role: "status", className: "mt-2 text-sm text-[#C9D7EA]", children: text(handingOff ? "이미지를 보내는 중…" : status) }),
      error && jsx("p", { role: "alert", className: "mt-2 text-sm text-[#FFC24B]", children: text(errorMessages[error] || errorMessages.generate) }),
      retryJob && jsx("button", { type: "button", disabled: busy || !admin, onClick: () => void generate(retryJob), className: `${actionClass} mt-2`, children: text("상태 다시 확인") }),
      result && (studio?.placeResult ?? (node => node))(jsxs("div", { className: "mt-3", children: [
        jsx("img", { src: result, alt: text("Nano Banana 3 결과 이미지"), className: "mx-auto max-h-[32rem] max-w-full rounded-xl object-contain" }),
        jsx("div", { role: "group", "aria-label": text("영상 만들기"), className: "mt-3 flex flex-wrap gap-2", children:
          Object.entries(videoTargets).map(([model, label]) => jsx("button", {
            type: "button", disabled: !canAnimate || busy || handingOff, onClick: event => animate(event, model),
            className: actionClass, children: text(label),
          }, model)),
        }),
      ] })),
    ] });
  };
}
