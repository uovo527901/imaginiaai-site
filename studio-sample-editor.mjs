import { cardMediaAccept, cardVideoLimit, cardVideoTypes, isCardVideo } from "./card-media-upload.mjs";
import { homeSampleVideoLimit } from "./home-lower-card-config.mjs";
import { copyCatalog } from "./site-language.mjs";
import { imageTypes, maxPhotoUploadBytes } from "./video-studio.mjs";

export const studioSampleEditText = copyCatalog(`
샘플 편집|Edit sample|サンプルを編集|编辑示例|Modifier l’exemple
교체|Replace|置き換え|替换|Remplacer
업로드|Upload|アップロード|上传|Importer
저장|Save|保存|保存|Enregistrer
삭제|Delete|削除|删除|Supprimer
취소|Cancel|キャンセル|取消|Annuler
빈 샘플|Empty sample|空のサンプル|空示例|Exemple vide
저장 중…|Saving…|保存中…|正在保存…|Enregistrement…
이 샘플을 비울까요?|Clear this sample?|このサンプルを消去しますか？|清空此示例？|Vider cet exemple ?
JPEG, PNG 또는 WebP 이미지를 선택해 주세요.|Choose a JPEG, PNG or WebP image.|JPEG、PNG、WebP画像を選んでください。|请选择 JPEG、PNG 或 WebP 图片。|Choisissez une image JPEG, PNG ou WebP.
MP4 또는 WebM 동영상을 선택해 주세요.|Choose an MP4 or WebM video.|MP4、WebM動画を選んでください。|请选择 MP4 或 WebM 视频。|Choisissez une vidéo MP4 ou WebM.
JPEG, PNG, WebP, MP4 또는 WebM을 선택해 주세요.|Choose a JPEG, PNG, WebP, MP4 or WebM file.|JPEG、PNG、WebP、MP4、WebMを選んでください。|请选择 JPEG、PNG、WebP、MP4 或 WebM 文件。|Choisissez un fichier JPEG, PNG, WebP, MP4 ou WebM.
파일은 {limit}MB 이하여야 합니다.|The file must be {limit} MB or smaller.|ファイルは {limit} MB 以下にしてください。|文件不得超过 {limit} MB。|Le fichier ne doit pas dépasser {limit} Mo.
파일을 열 수 없습니다. 다른 파일을 선택해 주세요.|Could not open the file. Choose another file.|ファイルを開けません。別のファイルを選んでください。|无法打开文件。请选择另一个文件。|Impossible d’ouvrir le fichier. Choisissez un autre fichier.
변경하지 못했습니다. 기존 샘플은 그대로입니다.|Could not save the change. The existing sample was kept.|変更を保存できませんでした。既存のサンプルは変更されていません。|无法保存更改。现有示例已保留。|Impossible d’enregistrer. L’exemple existant a été conservé.
관리자로 다시 로그인해 주세요.|Sign in again as an administrator.|管理者として再ログインしてください。|请重新以管理员身份登录。|Reconnectez-vous comme administrateur.
`, "ko");

export function createStudioSampleEditor(React, jsx, jsxs) {
  return function StudioSampleEditor({ tool, sample, language, editor, onDraft, onClose }) {
    const text = (label, values) => studioSampleEditText(language, label, values);
    const input = React.useRef(null);
    const firstButton = React.useRef(null);
    const pending = React.useRef(false);
    const [file, setFile] = React.useState(null);
    const [ready, setReady] = React.useState(false);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState("");
    const imageOnly = tool === "ai-image";
    const videoOnly = tool === "image-to-video";
    const videoLimit = videoOnly ? homeSampleVideoLimit : cardVideoLimit;

    React.useLayoutEffect(() => { firstButton.current?.focus({ preventScroll: true }); }, []);

    React.useEffect(() => {
      if (!file) return;
      const video = isCardVideo(file);
      const url = URL.createObjectURL(file);
      const media = document.createElement(video ? "video" : "img");
      if (video) media.preload = "metadata";
      const playable = video ? "loadedmetadata" : "load";
      const onReady = () => {
        setReady(true);
        onDraft(video ? { video: url } : { photo: url });
      };
      const onError = () => setError(text("파일을 열 수 없습니다. 다른 파일을 선택해 주세요."));
      media.addEventListener(playable, onReady, { once: true });
      media.addEventListener("error", onError, { once: true });
      media.src = url;
      return () => {
        media.removeEventListener(playable, onReady);
        media.removeEventListener("error", onError);
        media.removeAttribute("src");
        URL.revokeObjectURL(url);
      };
    }, [file, language, onDraft]);

    function pick(event) {
      const selected = event.target.files[0];
      event.target.value = "";
      if (!selected) return;
      const video = isCardVideo(selected);
      if (!(video ? !imageOnly : !videoOnly && imageTypes.includes(selected.type))) {
        setError(text(imageOnly ? "JPEG, PNG 또는 WebP 이미지를 선택해 주세요." : videoOnly ? "MP4 또는 WebM 동영상을 선택해 주세요." : "JPEG, PNG, WebP, MP4 또는 WebM을 선택해 주세요."));
        return;
      }
      const limit = video ? videoLimit : maxPhotoUploadBytes;
      if (selected.size > limit) { setError(text("파일은 {limit}MB 이하여야 합니다.", { limit: Math.floor(limit / 1_000_000) })); return; }
      if (selected.size < (video ? 12 : 1)) { setError(text("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.")); return; }
      onDraft(null);
      setReady(false);
      setError("");
      setFile(selected);
    }

    async function commit(action) {
      if (!editor.enabled || pending.current || (action === "save" && !ready)) return;
      if (action === "delete" && (sample.empty || !window.confirm(text("이 샘플을 비울까요?")))) return;
      pending.current = true;
      setSaving(true);
      setError("");
      let status;
      try {
        const result = await editor.change(action, sample.id, action === "save" ? file : null, code => { status = code; });
        if (result === "saved") { onClose(); return; }
        setError(text(status === 401 || status === 403 ? "관리자로 다시 로그인해 주세요."
          : status === 413 ? "파일은 {limit}MB 이하여야 합니다."
            : status === 400 || status === 415 ? "파일을 열 수 없습니다. 다른 파일을 선택해 주세요."
              : "변경하지 못했습니다. 기존 샘플은 그대로입니다.", { limit: Math.floor((isCardVideo(file) ? videoLimit : maxPhotoUploadBytes) / 1_000_000) }));
      } finally {
        pending.current = false;
        setSaving(false);
      }
    }

    return jsxs("form", { className: "studio-sample-editor", "aria-label": `${text("샘플 편집")}: ${sample.title}`,
      "aria-busy": saving, onClick: event => event.stopPropagation(), onSubmit: event => { event.preventDefault(); void commit("save"); },
      onKeyDown: event => { if (event.key === "Escape" && !pending.current) { event.stopPropagation(); onClose(); } }, children: [
        jsx("input", { ref: input, type: "file", accept: imageOnly ? imageTypes.join(",") : videoOnly ? cardVideoTypes.join(",") : cardMediaAccept, onChange: pick, hidden: true }),
        (error || saving) && jsx("p", { className: "studio-sample-editor-status", role: error ? "alert" : "status", children: error || text("저장 중…") }),
        jsxs("div", { className: "studio-sample-editor-buttons", children: [
          ...["교체", "업로드"].map(label => jsx("button", { ref: label === "교체" ? firstButton : undefined, type: "button", disabled: !editor.enabled || saving, onClick: () => input.current.click(), children: text(label) }, label)),
          jsx("button", { type: "submit", disabled: !editor.enabled || saving || !ready, children: text("저장") }),
          jsx("button", { type: "button", disabled: !editor.enabled || saving || sample.empty, onClick: () => void commit("delete"), children: text("삭제") }),
          jsx("button", { type: "button", disabled: saving, onClick: onClose, children: text("취소") }),
        ] }),
      ] });
  };
}
