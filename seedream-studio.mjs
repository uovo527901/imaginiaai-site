import { copyCatalog } from "./site-language.mjs";
import { imageTypes, maxImageBytes } from "./video-studio.mjs";
import { createVoicePrompt, finishPromptInput } from "./kling/prompt-voice.mjs";

const copy = copyCatalog(`
이미지 만들기|Make image|画像を作る|制作图片|Créer une image
이미지 프롬프트|Image prompt|画像プロンプト|图片提示词|Prompt d’image
참고 사진 (선택, 최대 10장)|Reference photos (optional, up to 10)|参考写真（任意、最大10枚）|参考照片（可选，最多 10 张）|Photos de référence (facultatif, 10 maximum)
참고 사진을 넣으면 Seedream이 원본을 참고해 이미지를 고칩니다.|Add reference photos for Seedream to edit from.|参考写真を追加すると、Seedreamがそれをもとに画像を編集します。|添加参考照片，让 Seedream 据此编辑图片。|Ajoutez des photos de référence pour guider les retouches de Seedream.
참고 사진 지우기|Clear references|参考写真を消去|清除参考照片|Effacer les références
배경|Background|背景|背景|Arrière-plan
일반|Standard|通常|普通|Standard
투명|Transparent|透明|透明|Transparent
이미지를 만들려면 관리자 로그인이 필요합니다.|Sign in as an admin to create images.|画像を作るには管理者ログインが必要です。|请以管理员身份登录后制作图片。|Connectez-vous en tant qu’administrateur pour créer des images.
참고 사진은 JPEG, PNG 또는 WebP로 최대 10장까지 올려 주세요.|Add up to 10 JPEG, PNG, or WebP reference photos.|JPEG、PNG、WebPの参考写真を最大10枚追加してください。|请添加最多 10 张 JPEG、PNG 或 WebP 参考照片。|Ajoutez jusqu’à 10 références JPEG, PNG ou WebP.
프롬프트를 1~1,500자로 입력해 주세요.|Enter a prompt of 1–1,500 characters.|プロンプトを1〜1,500文字で入力してください。|请输入 1 至 1,500 个字符的提示词。|Saisissez un prompt de 1 à 1 500 caractères.
이미지 요청을 준비하는 중…|Preparing the image request…|画像リクエストを準備中…|正在准备图片请求…|Préparation de la demande d’image…
이미지 생성 대기 중…|Image queued…|画像生成を待機中…|图片生成排队中…|Image en attente…
이미지를 만드는 중…|Creating image…|画像を作成中…|正在制作图片…|Création de l’image…
한국어 프롬프트를 영어로 번역하지 못했습니다. 다시 시도해 주세요.|Couldn’t translate the Korean prompt into English. Try again.|韓国語のプロンプトを英語に翻訳できませんでした。再試行してください。|无法将韩语提示词翻译成英语。请重试。|Impossible de traduire le prompt coréen en anglais. Réessayez.
Seedream에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.|Couldn’t connect to Seedream. Try again shortly.|Seedreamに接続できませんでした。しばらくしてから再試行してください。|无法连接 Seedream，请稍后重试。|Impossible de joindre Seedream. Réessayez dans un instant.
이미지를 만들지 못했습니다. 프롬프트와 사진을 확인해 주세요.|Couldn’t create the image. Check the prompt and photos.|画像を作成できませんでした。プロンプトと写真を確認してください。|无法制作图片，请检查提示词和照片。|Impossible de créer l’image. Vérifiez le prompt et les photos.
이미지 상태를 확인하지 못했습니다. 새로 만들지 않고 다시 확인할 수 있습니다.|Couldn’t check the image status. Check again without starting a new job.|画像の状態を確認できませんでした。新規生成せずに再確認できます。|无法查看图片状态，可重新查询而无需再次生成。|Impossible de vérifier l’état de l’image. Réessayez sans relancer la création.
상태 다시 확인|Check status again|状態を再確認|重新查看状态|Vérifier à nouveau
이미지를 가져오지 못했습니다. 다시 시도해 주세요.|Couldn’t retrieve the image. Try again.|画像を取得できませんでした。再試行してください。|无法获取图片，请重试。|Impossible de récupérer l’image. Réessayez.
Seedream으로 만든 이미지|Image created with Seedream|Seedreamで作成した画像|Seedream 生成的图片|Image créée avec Seedream
다운로드|Download|ダウンロード|下载|Télécharger
이 이미지로 영상 만들기|Make video with this image|この画像で動画を作る|用这张图片制作视频|Créer une vidéo avec cette image
`, "ko");

const referenceLimit = 10;
const referenceBytes = 350 * 1024;
const errorMessages = {
  access: "이미지를 만들려면 관리자 로그인이 필요합니다.",
  references: "참고 사진은 JPEG, PNG 또는 WebP로 최대 10장까지 올려 주세요.",
  prompt: "프롬프트를 1~1,500자로 입력해 주세요.",
  translation: "한국어 프롬프트를 영어로 번역하지 못했습니다. 다시 시도해 주세요.",
  provider: "Seedream에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
  status: "이미지 상태를 확인하지 못했습니다. 새로 만들지 않고 다시 확인할 수 있습니다.",
  generate: "이미지를 만들지 못했습니다. 프롬프트와 사진을 확인해 주세요.",
  download: "이미지를 가져오지 못했습니다. 다시 시도해 주세요.",
};
const fail = code => Object.assign(new Error(code), { code });

async function fitImage(file, maxBytes, maxSide) {
  const image = await createImageBitmap(file);
  try {
    const { width, height } = image;
    if (file.size <= maxBytes && imageTypes.includes(file.type)) return { blob: file, width, height };
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let scale = Math.min(1, maxSide / Math.max(width, height));
    for (let attempt = 0; attempt < 6; attempt += 1) {
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.92, 0.82]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", quality));
        if (blob?.size && blob.size <= maxBytes) return { blob, width: canvas.width, height: canvas.height };
      }
      scale *= 0.75;
    }
    throw fail("image");
  } finally {
    image.close();
  }
}

function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function referenceData(files, signal) {
  const references = [];
  try {
    for (const file of files) {
      signal.throwIfAborted();
      const { blob } = await fitImage(file, referenceBytes, 1536);
      references.push(await dataUrl(blob));
    }
    return references;
  } catch {
    throw fail("references");
  }
}

async function fetchResult(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25_000), credentials: "omit" });
  if (!response.ok) throw fail("download");
  const blob = await response.blob();
  const signature = new DataView(await blob.slice(0, 8).arrayBuffer());
  if (signature.byteLength !== 8 || signature.getUint32(0) !== 0x89504e47 || signature.getUint32(4) !== 0x0d0a1a0a) {
    throw fail("download");
  }
  return blob.type === "image/png" ? blob : blob.slice(0, blob.size, "image/png");
}

export async function seedreamVideoSource(url) {
  try {
    const { blob, width, height } = await fitImage(await fetchResult(url), maxImageBytes, 1920);
    const name = blob.type === "image/png" ? "seedream-5.5.png" : "seedream-5.5.webp";
    const file = new File([blob], name, { type: blob.type });
    return { file, width, height, name, size: file.size, url: URL.createObjectURL(file) };
  } catch {
    throw fail("image");
  }
}

async function requestSeedream(input, signal) {
  const fallback = input.job ? "status" : "generate";
  try {
    const response = await fetch("/api/studio-seedream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.any([signal, AbortSignal.timeout(45_000)]),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw fail(Object.hasOwn(errorMessages, data?.error) ? data.error : fallback);
    return data;
  } catch (error) {
    throw Object.hasOwn(errorMessages, error?.code) ? error : fail(fallback);
  }
}

function pause(signal) {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, 3000);
    signal.addEventListener("abort", stop, { once: true });
  });
}

async function waitForImage(job, signal, report) {
  const deadline = Date.now() + 8 * 60_000;
  let failedChecks = 0;
  report("이미지 생성 대기 중…");
  while (Date.now() < deadline) {
    signal.throwIfAborted();
    await pause(signal);
    try {
      const result = await requestSeedream({ job }, signal);
      if (result.status === "completed" && result.url) return result.url;
      if (!["queued", "processing"].includes(result.status)) throw fail("status");
      failedChecks = 0;
      report(result.status === "queued" ? "이미지 생성 대기 중…" : "이미지를 만드는 중…");
    } catch (error) {
      if (error.code !== "status" || ++failedChecks >= 3) throw error;
    }
  }
  throw fail("status");
}

export function createSeedreamControls(React, jsx, jsxs) {
  const VoicePrompt = createVoicePrompt(React, jsx, jsxs);
  const actionClass = "rounded-xl border border-white/20 px-3 py-2 text-sm font-bold hover:border-white/50 disabled:cursor-not-allowed disabled:opacity-50";
  return function SeedreamControls({ open, language, mobileDeepL, admin, canAnimate, onAnimate }) {
    const text = message => copy(language, message);
    const [prompt, setPrompt] = React.useState("");
    const [references, setReferences] = React.useState([]);
    const [background, setBackground] = React.useState("opaque");
    const [result, setResult] = React.useState(null);
    const [busy, setBusy] = React.useState(false);
    const [downloading, setDownloading] = React.useState(false);
    const [status, setStatus] = React.useState("");
    const [error, setError] = React.useState("");
    const [canRetry, setCanRetry] = React.useState(false);
    const job = React.useRef(null);
    const operation = React.useRef(null);
    const promptField = React.useRef(null);
    React.useEffect(() => () => operation.current?.abort(), []);
    React.useEffect(() => { if (open) promptField.current?.focus(); }, [open]);

    function selectReferences(event) {
      const input = event.target;
      const added = Array.from(input.files);
      input.value = "";
      if (!added.length) return;
      if (references.length + added.length > referenceLimit || added.some(file => !imageTypes.includes(file.type) || !file.size)) {
        setError("references");
        return;
      }
      setError("");
      setReferences([...references, ...added]);
    }

    async function generate(retry = false) {
      if (operation.current || !admin) return;
      const recording = retry ? undefined : finishPromptInput("seedream-prompt");
      if (!retry && !recording && (!prompt.trim() || prompt.trim().length > 1500)) {
        setError("prompt");
        return;
      }
      const controller = new AbortController();
      const { signal } = controller;
      operation.current = controller;
      setBusy(true);
      setError("");
      setCanRetry(false);
      try {
        if (!retry) {
          const description = ((await recording) ?? prompt).trim();
          if (!description || description.length > 1500) throw fail("prompt");
          job.current = null;
          setResult(null);
          setStatus("이미지 요청을 준비하는 중…");
          const images = await referenceData(references, signal);
          const data = await requestSeedream({ prompt: description, background, references: images }, signal);
          if (!data.job) throw fail("generate");
          job.current = data.job;
        }
        setResult(await waitForImage(job.current, signal, setStatus));
        job.current = null;
      } catch (failure) {
        if (!signal.aborted) {
          if (failure.code !== "voice") setError(failure.code || "generate");
          setCanRetry(!!job.current && ["status", "provider", "access"].includes(failure.code));
        }
      } finally {
        operation.current = null;
        if (!signal.aborted) {
          setBusy(false);
          setStatus("");
        }
      }
    }

    async function download() {
      setDownloading(true);
      setError("");
      try {
        const url = URL.createObjectURL(await fetchResult(result));
        const link = document.createElement("a");
        link.href = url;
        link.download = "seedream-5.5.png";
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        setError("download");
      } finally {
        setDownloading(false);
      }
    }

    return jsxs("section", { id: "seedream-studio-panel", hidden: !open, "aria-labelledby": "seedream-studio-title",
        className: "mt-4 rounded-2xl border border-white/15 bg-[#060B12] p-4", children: [
          jsx("h3", { id: "seedream-studio-title", className: "font-bold", lang: "en", children: "Seedream 5.5" }),
          jsxs("form", { className: "mt-3 space-y-3", onSubmit: event => { event.preventDefault(); void generate(); }, children: [
            jsxs("fieldset", { disabled: busy, className: "space-y-3", children: [
              jsxs("div", { className: "text-sm text-[#C9D7EA]", children: [jsx("label", { htmlFor: "seedream-prompt", className: "block", children: text("이미지 프롬프트") }), jsx(VoicePrompt, {
                id: "seedream-prompt", language, enabled: open, mobileDeepL, fieldRef: promptField, value: prompt,
                onChange: event => setPrompt(event.target.value), onTranscript: setPrompt, onTranslation: setPrompt, required: true, maxLength: 1500,
                rows: 4, className: "mt-1 block w-full rounded-xl border border-white/15 bg-[#0B1420] p-3 text-sm outline-none focus:border-[#54E0FF]",
              })] }),
              jsxs("label", { className: "block text-sm text-[#C9D7EA]", children: [text("참고 사진 (선택, 최대 10장)"), jsx("input", {
                type: "file", multiple: true, accept: imageTypes.join(","), onChange: selectReferences, "aria-describedby": "seedream-reference-help",
                className: "mt-1 block w-full text-sm",
              })] }),
              jsx("p", { id: "seedream-reference-help", className: "text-xs text-[#9AAFC8]", children: text("참고 사진을 넣으면 Seedream이 원본을 참고해 이미지를 고칩니다.") }),
              references.length > 0 && jsxs("div", { className: "text-xs text-[#C9D7EA]", children: [
                jsx("ul", { className: "mb-2 [overflow-wrap:anywhere]", children: references.map((file, index) => jsx("li", { children: file.name }, index)) }),
                jsx("button", { type: "button", className: "underline", onClick: () => { setReferences([]); setError(""); }, children: text("참고 사진 지우기") }),
              ] }),
              jsxs("fieldset", { className: "text-sm text-[#C9D7EA]", children: [jsx("legend", { children: text("배경") }),
                jsx("div", { className: "mt-1 flex gap-4", children: [["opaque", "일반"], ["transparent", "투명"]].map(([value, label]) => jsxs("label", {
                  className: "inline-flex cursor-pointer items-center gap-1.5", children: [jsx("input", {
                    type: "radio", name: "seedream-background", value, checked: background === value, onChange: () => setBackground(value),
                    style: { accentColor: "#FF4D2E" },
                  }), text(label)],
                }, value)) }),
              ] }),
            ] }),
            jsx("button", { type: "submit", disabled: busy || !admin, className: `${actionClass} bg-[#FF4D2E] text-white`, children: text("이미지 만들기") }),
          ] }),
          !admin && jsx("p", { className: "mt-2 text-sm text-[#FFC24B]", children: text(errorMessages.access) }),
          jsx("p", { role: "status", className: "mt-2 text-sm text-[#C9D7EA]", children: text(status) }),
          error && jsx("p", { role: "alert", className: "mt-2 text-sm text-[#FFC24B]", children: text(errorMessages[error] || errorMessages.generate) }),
          canRetry && jsx("button", { type: "button", disabled: busy || !admin, onClick: () => void generate(true), className: `${actionClass} mt-2`, children: text("상태 다시 확인") }),
          result && jsxs("div", { className: "mt-3", children: [
            jsx("img", { src: result, alt: text("Seedream으로 만든 이미지"), className: "mx-auto rounded-xl object-contain", style: { maxWidth: "100%", maxHeight: "32rem" } }),
            jsxs("div", { className: "mt-3 flex flex-wrap gap-2", children: [
              jsx("button", { type: "button", disabled: downloading, onClick: () => void download(), className: actionClass, children: text("다운로드") }),
              jsx("button", { type: "button", disabled: !canAnimate, onClick: () => onAnimate(result), className: actionClass, children: text("이 이미지로 영상 만들기") }),
            ] }),
          ] }),
        ],
    });
  };
}
