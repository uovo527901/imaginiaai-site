import { copyCatalog } from "./site-language.mjs";
import { adminGenerationMessage } from "./admin-session.mjs";
import { uploadChunkBytes, uploadFormats } from "./academy/tool-config.mjs";
import { extendedHomeDuration, studioVideoSizes } from "./kling/models.mjs";

export const videoModels = [
  { id: "seedance-2.5", name: "Seedance 2.5" },
  { id: "kling-4", name: "Kling 4" },
];
export const imageTypes = ["image/jpeg", "image/png", "image/webp"];
export const maxImageBytes = 2_000_000 - 1;
export const maxPhotoUploadBytes = 10 * 1024 * 1024;

const videoCopy = `
10MB 이하의 JPEG, PNG 또는 WebP 사진 1장을 올려 주세요.|Upload one JPEG, PNG, or WebP photo up to 10 MB.|10MB以下のJPEG、PNG、WebP写真を1枚選んでください。|请上传一张不超过 10 MB 的 JPEG、PNG 或 WebP 照片。|Importez une photo JPEG, PNG ou WebP de 10 Mo maximum.
변화 강도|Change strength|変化の強さ|变化强度|Intensité de transformation
동영상을 업로드하는 중…|Uploading the source video…|元の動画をアップロード中…|正在上传源视频…|Téléversement de la vidéo source…
동영상을 업로드하지 못했습니다. 50MB 이하의 MP4, MOV 또는 WebM 파일로 다시 시도해 주세요.|Could not upload the video. Try an MP4, MOV, or WebM file up to 50 MB.|動画をアップロードできませんでした。50MB以下のMP4、MOV、WebMで再試行してください。|无法上传视频，请重试不超过50MB的MP4、MOV或WebM文件。|Impossible de téléverser la vidéo. Réessayez avec un fichier MP4, MOV ou WebM de 50 Mo maximum.
사이즈|Size|サイズ|尺寸|Format
영상 비율|Aspect ratio|動画の比率|视频比例|Format vidéo
16:9 가로|16:9 Landscape|16:9 横長|16:9 横屏|16:9 Paysage
9:16 세로|9:16 Portrait|9:16 縦長|9:16 竖屏|9:16 Portrait
1:1 정사각형|1:1 Square|1:1 正方形|1:1 正方形|1:1 Carré
원본 비율|Original ratio|元の比率|原始比例|Format d’origine
관리자 · 일일 생성 제한 없음|Admin · No daily generation limit|管理者 · 1日の生成回数に制限なし|管理员 · 每日生成次数不限|Administrateur · Aucune limite quotidienne
오늘 3회를 모두 사용했습니다. 내일 다시 시도해 주세요.|You’ve used all 3 attempts today. Please try again tomorrow.|本日の3回を使い切りました。明日もう一度お試しください。|今天的 3 次机会已用完。请明天再试。|Vous avez utilisé les 3 essais du jour. Réessayez demain.
오늘 {count}회 남음 · 한국 시간 자정에 초기화|{count} left today · Resets at midnight KST|本日の残り {count} 回 · 韓国時間の午前0時にリセット|今天还剩 {count} 次 · 韩国时间午夜重置|{count} essai(s) restant(s) · Réinitialisation à minuit en Corée
관리자 로그인|Admin sign-in|管理者ログイン|管理员登录|Connexion administrateur
${adminGenerationMessage}|Only administrators can generate. Please sign in with an admin account.|生成できるのは管理者のみです。管理者アカウントでログインしてください。|仅管理员可以生成。请使用管理员账号登录。|Seuls les administrateurs peuvent générer du contenu. Connectez-vous avec un compte administrateur.
스튜디오에 연결하는 중…|Connecting to the studio…|スタジオに接続中…|正在连接工作室…|Connexion au studio…
생성 권한을 확인하지 못했습니다. 연결을 다시 확인해 주세요.|Couldn’t check generation access. Please retry the connection.|生成権限を確認できませんでした。接続を再確認してください。|无法检查生成权限，请重新连接。|Impossible de vérifier l’accès à la génération. Réessayez la connexion.
영상 생성 서버 설정을 확인해 주세요.|Check the video provider configuration.|動画生成サーバーの設定を確認してください。|请检查视频生成服务配置。|Vérifiez la configuration du service de génération vidéo.
오늘 남은 생성 횟수를 확인하지 못했습니다. 다시 연결해 주세요.|Couldn’t check today’s remaining attempts. Please retry the connection.|本日の残り回数を確認できませんでした。再接続してください。|无法查询今日剩余生成次数，请重新连接。|Impossible de vérifier les essais restants aujourd’hui. Reconnectez-vous.
다시 연결|Retry connection|再接続|重新连接|Se reconnecter
선택한 사진 미리보기|Selected photo preview|選択した写真のプレビュー|所选照片预览|Aperçu de la photo sélectionnée
모델 선택|Choose a model|モデルを選択|选择模型|Choisir un modèle
선택 모델: {model}|Selected model: {model}|選択中のモデル: {model}|已选模型：{model}|Modèle sélectionné : {model}
사진 한 장을 올리고 원하는 움직임을 적어 주세요.|Upload one photo and describe the motion you want.|写真を1枚アップロードし、動きを説明してください。|上传一张照片并描述想要的动作。|Importez une photo et décrivez le mouvement souhaité.
사진 1장|One photo|写真1枚|一张照片|Une photo
프롬프트|Prompt|プロンプト|提示词|Prompt
5초 · 무음 · 얼굴 유지 프롬프트 자동 적용|5 seconds · Silent · Face-preservation instruction added automatically|5秒 · 無音 · 顔を維持する指示を自動追加|5 秒 · 无声 · 自动添加保留面部特征的提示|5 secondes · Sans son · Consigne de préservation du visage ajoutée automatiquement
{count}초 · 무음 · 얼굴 유지 프롬프트 자동 적용|{count} seconds · Silent · Face-preservation instruction added automatically|{count}秒 · 無音 · 顔を維持する指示を自動追加|{count} 秒 · 无声 · 自动添加保留面部特征的提示|{count} secondes · Sans son · Consigne de préservation du visage ajoutée automatiquement
홈페이지로 돌아가기|Back to homepage|ホームに戻る|返回首页|Retour à l’accueil
생성 결과|Generated video|生成結果|生成结果|Vidéo générée
아직 생성된 영상이 없습니다.|No video generated yet.|生成された動画はまだありません。|尚未生成视频。|Aucune vidéo générée pour le moment.
사진을 준비하는 중…|Preparing your photo…|写真を準備中…|正在准备照片…|Préparation de la photo…
영상 생성 대기 중…|Waiting in the video queue…|動画生成の順番待ちです…|正在排队生成视频…|Vidéo en file d’attente…
영상을 생성하는 중…|Generating your video…|動画を生成中…|正在生成视频…|Génération de la vidéo…
1분이 지났지만 아직 처리 중입니다. 완료되면 자동으로 재생됩니다.|It’s been a minute and the video is still processing. It will play automatically when ready.|1分経過しましたが、まだ処理中です。完了後に自動再生します。|已超过一分钟，仍在处理。完成后会自动播放。|Le traitement dépasse une minute. La vidéo se lancera automatiquement une fois prête.
무음 영상을 준비하는 중…|Preparing the silent video…|無音の動画を準備中…|正在准备无声视频…|Préparation de la vidéo sans son…
영상이 완성되었습니다.|Your video is ready.|動画が完成しました。|视频已生成。|Votre vidéo est prête.
프롬프트를 1~1,500자로 입력해 주세요.|Enter a prompt between 1 and 1,500 characters.|プロンプトは1〜1,500文字で入力してください。|请输入 1 至 1,500 字符的提示词。|Saisissez un prompt de 1 à 1 500 caractères.
영상을 생성하지 못했습니다. 사진과 프롬프트를 확인하거나 잠시 후 다시 시도해 주세요.|Couldn’t generate the video. Check the photo and prompt or try again shortly.|動画を生成できませんでした。写真とプロンプトを確認するか、しばらくしてからお試しください。|无法生成视频，请检查照片和提示词，或稍后再试。|Impossible de générer la vidéo. Vérifiez la photo et le prompt, ou réessayez dans un instant.
영상 상태를 확인하지 못했습니다. 다시 확인하면 새 생성 횟수는 차감되지 않습니다.|Couldn’t check the video. Checking again won’t use another attempt.|動画の状態を確認できませんでした。再確認しても生成回数は減りません。|无法查询视频状态，再次查询不会消耗生成次数。|Impossible de vérifier la vidéo. Réessayer la vérification ne décompte pas un essai.
상태 다시 확인|Check status again|状態を再確認|重新查询状态|Vérifier à nouveau
영상 내려받기|Download video|動画をダウンロード|下载视频|Télécharger la vidéo
영상 스튜디오|Video Studio|動画スタジオ|视频工作室|Studio vidéo
자동|Auto|自動|自动|Auto
직접 선택|Choose manually|手動で選択|手动选择|Choisir manuellement
고화질|High quality|高画質|高画质|Haute qualité
얼굴 중요할 때, 광고용|For faces and ads|顔が重要なときや広告に|适合重视人脸的场景和广告|Pour les visages et la publicité
영화 스타일|Cinematic|映画風|电影风格|Style cinéma
영화처럼 드라마틱하게|For dramatic, film-like scenes|映画のようなドラマチックなシーンに|适合戏剧化的电影感场景|Pour des scènes dramatiques et cinématographiques
긴 영상 · 저렴|Long video · Low cost|長尺動画 · 低コスト|长视频 · 低成本|Vidéo longue · Petit prix
30초 길게, 많이 만들 때|For videos up to 30 seconds and frequent use|最長30秒の動画や頻繁な生成に|适合生成最长 30 秒的视频和频繁使用|Pour des vidéos jusqu’à 30 secondes et un usage fréquent
{count} 크레딧|{count} credit(s)|{count} クレジット|{count} 积分|{count} crédit(s)
이 모델은 {count} 크레딧이 필요해요.|This option requires {count} credit(s).|この設定には {count} クレジットが必要です。|此选项需要 {count} 积分。|Cette option nécessite {count} crédit(s).
무료 생성 횟수로 이용할 수 있어요.|Covered by your free daily allowance.|1日の無料枠で利用できます。|可使用每日免费次数。|Inclus dans votre quota gratuit quotidien.
유료 전용|Paid only|有料限定|仅付费使用|Réservé à l’usage payant
현재 이용 불가|Currently unavailable|現在利用できません|暂不可用|Indisponible pour le moment
영상 길이|Video length|動画の長さ|视频时长|Durée de la vidéo
{count}초|{count} sec|{count} 秒|{count} 秒|{count} s
{count}분|{count} min|{count} 分|{count} 分钟|{count} min
이 모델에서 지원하지 않는 길이입니다.|This model does not support this duration.|このモデルではこの長さに対応していません。|此模型不支持该时长。|Ce modèle ne prend pas en charge cette durée.
1080p · 25fps · 무음 · 얼굴 유지 프롬프트 자동 적용|1080p · 25 fps · Silent · Face-preservation instruction added automatically|1080p · 25fps · 無音 · 顔を維持する指示を自動追加|1080p · 25fps · 无声 · 自动添加保留面部特征的提示|1080p · 25 i/s · Sans son · Consigne de préservation du visage ajoutée automatiquement
원본 비율을 선택하면 가장 가까운 지원 비율을 사용합니다.|Original ratio uses the closest supported format.|元の比率を選ぶと、最も近い対応形式が使われます。|选择原始比例时，将使用最接近的支持比例。|Le format d’origine utilise le format pris en charge le plus proche.
이 모델은 유료 전용입니다.|This option is paid only.|このモデルは有料限定です。|此选项仅供付费使用。|Cette option est réservée à l’usage payant.
지원되는 영상 비율을 선택해 주세요.|Choose a supported aspect ratio.|対応する動画の比率を選択してください。|请选择受支持的视频比例。|Choisissez un format vidéo pris en charge.
선택 가능한 모델이 변경되었습니다. 사용료를 확인하고 다시 눌러 주세요.|Available options have changed. Review the credit estimate and try again.|利用できるモデルが変更されました。必要なクレジットを確認して再試行してください。|可用模型已更改。请确认所需积分后重试。|Les options disponibles ont changé. Vérifiez le nombre de crédits, puis réessayez.
`;

export const videoText = copyCatalog(videoCopy, "ko");
export const videoTranslationSources = () => videoCopy.trim().split("\n").map((row) => row.split("|", 1)[0]);

export function accessMessage(access) {
  if (!access) return "스튜디오에 연결하는 중…";
  if (access.error) return "생성 권한을 확인하지 못했습니다. 연결을 다시 확인해 주세요.";
  if (access.admin === false) return adminGenerationMessage;
  if (access.code === "quota") return "오늘 남은 생성 횟수를 확인하지 못했습니다. 다시 연결해 주세요.";
  if (access.code === "paid") return "이 모델은 유료 전용입니다.";
  if (!access.available) return "영상 생성 서버 설정을 확인해 주세요.";
  if (access.admin) return "관리자 · 일일 생성 제한 없음";
  if (access.remaining === 0) return "오늘 3회를 모두 사용했습니다. 내일 다시 시도해 주세요.";
  return "오늘 {count}회 남음 · 한국 시간 자정에 초기화";
}

export function accessNeedsLogin(access) {
  return access?.admin === false;
}

export const canGenerateVideo = access => access?.available === true && access.admin === true;

const errors = {
  limit: accessMessage({ admin: false, available: true, remaining: 0 }),
  access: accessMessage({ error: true }),
  admin: adminGenerationMessage,
  provider: accessMessage({ admin: true, available: false }),
  quota: accessMessage({ admin: true, available: false, code: "quota" }),
  image: "10MB 이하의 JPEG, PNG 또는 WebP 사진 1장을 올려 주세요.",
  prompt: "프롬프트를 1~1,500자로 입력해 주세요.",
  submit: "영상을 생성하지 못했습니다. 사진과 프롬프트를 확인하거나 잠시 후 다시 시도해 주세요.",
  status: "영상 상태를 확인하지 못했습니다. 다시 확인하면 새 생성 횟수는 차감되지 않습니다.",
  job: "영상 상태를 확인하지 못했습니다. 다시 확인하면 새 생성 횟수는 차감되지 않습니다.",
  paid: "이 모델은 유료 전용입니다.",
  duration: "이 모델에서 지원하지 않는 길이입니다.",
  ratio: "지원되는 영상 비율을 선택해 주세요.",
  selection: "선택 가능한 모델이 변경되었습니다. 사용료를 확인하고 다시 눌러 주세요.",
  translation: "Could not translate the prompt into English. No video request was sent. Try again.",
  reference: "The Previs MP4 could not be used as a reference. No video was generated.",
  "video-upload": "동영상을 업로드하지 못했습니다. 50MB 이하의 MP4, MOV 또는 WebM 파일로 다시 시도해 주세요.",
};

export function videoErrorMessage(error) {
  return Object.hasOwn(errors, error?.code) ? errors[error.code] : errors.submit;
}

function fail(code, detail) {
  return Object.assign(new Error(code), { code, ...(typeof detail === "string" && detail && { detail }) });
}

async function action(name, args = {}) {
  const fallback = name === "video.status" ? "status" : name === "video.access" ? "access" : "submit";
  const videoSubmission = name === "video.generate";
  try {
    const response = await fetch("/actions", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: name, args }),
      signal: AbortSignal.timeout(videoSubmission ? 25_000 : 18_000),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body?.ok) {
      throw fail(body?.code || fallback, body?.detail || (!body?.code && `The Studio returned an unexpected response (HTTP ${response.status}).`));
    }
    return body.data;
  } catch (error) {
    if (typeof error?.code === "string" && Object.hasOwn(errors, error.code)) throw error;
    throw fail(fallback, error?.name === "TimeoutError" ? "The request to the Studio timed out." : "The Studio could not complete the request.");
  }
}

const requestVideoAccess = args => action("video.access", args)
  .then(access => typeof access?.admin === "boolean" &&
    (!args.studio || Array.isArray(access.models)) &&
    (access.available === false || (access.available === true &&
      (access.admin || (Number.isInteger(access.remaining) && access.remaining >= 0))))
    ? access : { error: true })
  .catch(() => ({ error: true }));

export const loadVideoAccess = (studio = false) => requestVideoAccess({ studio });
export const loadHomeVideoAccess = () => requestVideoAccess({ home: true });

export function watchVideoAccess(refresh, shouldPoll) {
  const onVisible = () => { if (!document.hidden) void refresh(); };
  const onReturn = event => { if (event.persisted) onVisible(); };
  const interval = window.setInterval(() => { if (shouldPoll()) onVisible(); }, 30_000);
  window.addEventListener("focus", onVisible);
  window.addEventListener("pageshow", onReturn);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", onVisible);
    window.removeEventListener("pageshow", onReturn);
    document.removeEventListener("visibilitychange", onVisible);
  };
}

export const isStudioPhoto = photo => !!photo && imageTypes.includes(photo.type) && photo.size > 0 && photo.size <= maxImageBytes;
export const isPhotoUpload = photo => !!photo && imageTypes.includes(photo.type) && photo.size > 0 && photo.size <= maxPhotoUploadBytes;

export async function prepareStudioPhoto(photo, maxBytes = maxImageBytes, maxSide = 1920) {
  if (!imageTypes.includes(photo?.type) || !photo.size) throw fail("image");
  const url = URL.createObjectURL(photo);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    if (photo.size <= maxBytes) return { blob: photo, width, height };
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let scale = Math.min(1, maxSide / Math.max(width, height));
    for (let attempt = 0; attempt < 7; attempt++, scale *= 0.75) {
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.92, 0.82, 0.65]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", quality));
        if (blob?.size && blob.size <= maxBytes) return { blob, width: canvas.width, height: canvas.height };
      }
    }
    throw fail("image");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function queueVideo(model, photo, prompt, report, duration, ratio, resolution) {
  return queueVideoJob({ model, duration, ratio, resolution }, photo, prompt, report);
}

export function queueStudioVideo(settings, photo, prompt, report, reference) {
  return queueVideoJob({ ...settings, studio: true }, photo, prompt, report, reference);
}

export async function queueTextVideo(model, prompt, duration, ratio, resolution) {
  return (await action("video.generate", { model, kind: "text", prompt, duration, ratio, resolution })).jobId;
}

export async function queueRestyledVideo(file, prompt, style, strength, duration, ratio, report) {
  const format = uploadFormats.get("studio-video");
  const extension = file.name.split(".").pop().toLowerCase();
  const type = Object.hasOwn(format.types, extension) ? format.types[extension] : undefined;
  if (!type || file.size < 12 || file.size > format.size) throw fail("video-upload");
  if (!prompt || prompt.length > 1500) throw fail("prompt");
  report("동영상을 업로드하는 중…");
  const path = "/.netlify/functions/academy-tool-uploads";
  const send = async (url, method, contentType, body) => {
    try {
      const response = await fetch(url, { method, credentials: "same-origin", cache: "no-store", headers: { "Content-Type": contentType }, body, signal: AbortSignal.timeout(25_000) });
      if (response.ok) return await response.json();
    } catch {}
    throw fail("video-upload");
  };
  const { id: videoId } = await send(path, "POST", "application/json", JSON.stringify({ kind: "studio-video", type, size: file.size }));
  for (let offset = 0; offset < file.size; offset += uploadChunkBytes) {
    await send(`${path}?${new URLSearchParams({ id: videoId, part: offset / uploadChunkBytes })}`, "PUT", "application/octet-stream", file.slice(offset, offset + uploadChunkBytes));
  }
  return (await action("video.generate", { kind: "restyle", videoId, prompt, style, strength, duration, ratio })).jobId;
}

function mediaDataUrl(blob, code) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(fail(code));
    reader.readAsDataURL(blob);
  });
}

async function fitStudioPhoto(photo, ratio) {
  const [across, down] = ratio.split(":").map(Number);
  const url = URL.createObjectURL(photo);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth, naturalHeight } = image;
    if (!naturalWidth || !naturalHeight) throw fail("image");
    if (naturalWidth * down === naturalHeight * across && Math.min(naturalWidth, naturalHeight) >= 480) return photo;

    const longSide = Math.max(across, down);
    const unit = Math.min(Math.floor(1920 / longSide), Math.max(
      Math.round(Math.max(naturalWidth, naturalHeight) / longSide), Math.ceil(480 / Math.min(across, down)),
    ));
    const canvas = document.createElement("canvas");
    canvas.width = across * unit;
    canvas.height = down * unit;
    const scale = Math.min(canvas.width / naturalWidth, canvas.height / naturalHeight);
    const width = naturalWidth * scale;
    const height = naturalHeight * scale;
    const context = canvas.getContext("2d", { alpha: false });
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    for (const quality of [0.9, 0.75, 0.6]) {
      const framed = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
      if (isStudioPhoto(framed)) return framed;
    }
    throw fail("image");
  } catch {
    throw fail("image");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function queueVideoJob(settings, photo, prompt, report, reference) {
  const text = prompt.trim();
  if (!isStudioPhoto(photo)) throw fail("image");
  if (!text || text.length > 1500) throw fail("prompt");
  report("사진을 준비하는 중…");
  const framed = Object.hasOwn(studioVideoSizes, settings.ratio) ? await fitStudioPhoto(photo, settings.ratio) : photo;
  const image = await mediaDataUrl(framed, "image");
  const previs = reference && await mediaDataUrl(reference, "reference");
  return (await action("video.generate", { ...settings, image, prompt: text, ...(previs && { previs }) })).jobId;
}

const queued = "영상 생성 대기 중…";
const processing = "영상을 생성하는 중…";
const slow = "1분이 지났지만 아직 처리 중입니다. 완료되면 자동으로 재생됩니다.";
const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

export const extendedVideoPolling = { timeoutMs: 45 * 60_000, intervalMs: 10_000 };

export async function waitForVideo(jobId, report, started = Date.now(), { timeoutMs = 8 * 60_000, intervalMs = 2500 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let message = queued;
  let failedChecks = 0;
  report(message);
  while (Date.now() < deadline) {
    if (message !== slow && Date.now() - started >= 60_000) report(message = slow);
    let result;
    try {
      result = await action("video.status", { jobId });
      failedChecks = 0;
    } catch (error) {
      failedChecks += 1;
      if (error.code !== "status" || failedChecks >= 4) throw error;
      await pause(4000);
      continue;
    }
    if (result.status === "failed") throw fail("submit", result.detail);
    if (result.status === "completed") {
      if (result.model !== "kling-4" || result.duration === extendedHomeDuration || result.resized) return result;
      report("무음 영상을 준비하는 중…");
      try {
        const response = await fetch(result.url, { signal: AbortSignal.timeout(25_000) });
        if (!response.ok) throw fail("status");
        const file = stripMp4Audio(await response.arrayBuffer());
        return { ...result, url: URL.createObjectURL(file), size: file.size };
      } catch {
        throw fail("status");
      }
    }
    const next = message === slow ? slow : result.status === "processing" ? processing : queued;
    if (next !== message) report(message = next);
    await pause(intervalMs);
  }
  throw fail("status", "The video is taking longer than expected. Check its status to continue waiting without starting a new job.");
}

export function stripMp4Audio(buffer) {
  const bytes = new DataView(buffer);
  const type = { moov: 0x6d6f6f76, trak: 0x7472616b, mdia: 0x6d646961, hdlr: 0x68646c72, soun: 0x736f756e, vide: 0x76696465 };

  function* boxes(start, end) {
    while (start + 8 <= end) {
      let length = bytes.getUint32(start);
      const name = bytes.getUint32(start + 4);
      const header = length === 1 ? 16 : 8;
      if (length === 1 && start + header <= end) length = Number(bytes.getBigUint64(start + 8));
      else if (length === 0) length = end - start;
      if (length < header || start + length > end) throw fail("status");
      yield { start, body: start + header, end: start + length, name };
      start += length;
    }
  }

  let hasVideo = false;
  for (const movie of boxes(0, bytes.byteLength)) {
    if (movie.name !== type.moov) continue;
    for (const track of boxes(movie.body, movie.end)) {
      if (track.name !== type.trak) continue;
      const media = [...boxes(track.body, track.end)].find(box => box.name === type.mdia);
      if (!media) continue;
      const handler = [...boxes(media.body, media.end)].find(box => box.name === type.hdlr);
      if (!handler || handler.body + 12 > handler.end) continue;
      const mediaType = bytes.getUint32(handler.body + 8);
      if (mediaType === type.vide) hasVideo = true;
      if (mediaType === type.soun) {
        bytes.setUint32(track.start + 4, 0x66726565);
        new Uint8Array(buffer, track.body, track.end - track.body).fill(0);
      }
    }
  }
  if (!hasVideo) throw fail("status");
  return new Blob([buffer], { type: "video/mp4" });
}
