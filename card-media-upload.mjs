import { copyCatalog } from "./site-language.mjs";
import { imageTypes, isPhotoUpload, prepareStudioPhoto } from "./video-studio.mjs";

export const cardVideoLimit = 4_000_000;
export const cardVideoTypes = ["video/mp4", "video/webm"];
export const cardMediaAccept = [...imageTypes, ...cardVideoTypes].join(",");
export const isCardVideo = file => cardVideoTypes.includes(file?.type);
export const isCardVideoKey = key => Boolean(key && /\.(mp4|webm)$/.test(key));
export const isCardMedia = file => isPhotoUpload(file) || (isCardVideo(file) && file.size > 0 && file.size <= cardVideoLimit);
export const cardMediaUrl = (endpoint, key) => key ? `${endpoint}?image=${encodeURIComponent(key)}` : undefined;

export const cardMediaText = copyCatalog(`
교체 / 업로드|Replace / Upload|画像・動画を差し替え／アップロード|替换／上传图片或视频|Remplacer / Importer
JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(4MB 이하)을 선택해 주세요.|Choose JPEG, PNG, or WebP (up to 10 MB), or MP4 or WebM (up to 4 MB).|JPEG、PNG、WebP（10 MB 以下）または MP4、WebM（4 MB 以下）を選んでください。|请选择 JPEG、PNG、WebP（不超过 10 MB）或 MP4、WebM（不超过 4 MB）。|Choisissez un JPEG, PNG ou WebP (10 Mo max.), ou un MP4 ou WebM (4 Mo max.).
JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(100MB 이하)을 선택해 주세요.|Choose JPEG, PNG, or WebP (up to 10 MB), or MP4 or WebM (up to 100 MB).|JPEG、PNG、WebP（10 MB 以下）または MP4、WebM（100 MB 以下）を選択してください。|请选择 JPEG、PNG、WebP（不超过 10 MB）或 MP4、WebM（不超过 100 MB）。|Choisissez un JPEG, PNG ou WebP (10 Mo max.), ou un MP4 ou WebM (100 Mo max.).
파일을 열 수 없습니다. 다른 파일을 선택해 주세요.|Could not open the file. Choose another one.|ファイルを開けませんでした。別のファイルを選んでください。|无法打开文件，请选择其他文件。|Impossible d’ouvrir le fichier. Choisissez-en un autre.
메인 샘플에는 16:9 파일을 선택해 주세요.|Choose a 16:9 file for the main sample.|メインサンプルには16:9のファイルを選んでください。|请为主示例选择 16:9 文件。|Choisissez un fichier 16:9 pour l’exemple principal.
`, "ko");

export async function addCardMedia(form, file, photoLimit) {
  if (isCardVideo(file)) form.set("photo", file);
  else {
    const { blob } = await prepareStudioPhoto(file, photoLimit, 1600);
    form.set("photo", blob, "card-photo");
  }
}

export async function isLandscapeSample(file) {
  const url = URL.createObjectURL(file);
  const media = document.createElement(isCardVideo(file) ? "video" : "img");
  try {
    const dimensions = await new Promise(resolve => {
      media.onerror = () => resolve(false);
      if (isCardVideo(file)) {
        media.preload = "metadata";
        media.onloadedmetadata = () => resolve(media.videoWidth * 9 === media.videoHeight * 16);
      } else media.onload = () => resolve(media.naturalWidth * 9 === media.naturalHeight * 16);
      media.src = url;
    });
    return dimensions;
  } finally {
    media.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
