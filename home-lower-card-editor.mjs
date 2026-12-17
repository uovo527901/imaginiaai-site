import { showcaseSessionEvent } from "./home-academy-config.mjs";
import { homeMainSampleId, homeSampleVideoLimit, homeSampleVideoPath, isHomePreviewSampleId, isHomeSampleVideoKey, isHomeToolCardId, isLipsyncCardId, isLipsyncExampleId, isSampleMediaId, lowerCardAllowsVideo, lowerCardDescriptionLimit, lowerCardEndpoint, lowerCardPhotoLimit, lowerCardTitleLimit, sampleMediaId } from "./home-lower-card-config.mjs";
import { isHomeCardMedia, saveHomeSampleVideo } from "./home-sample-video-upload.mjs";
import { copyCatalog } from "./site-language.mjs";
import { imageTypes, isPhotoUpload, watchVideoAccess } from "./video-studio.mjs";
import { addCardMedia, cardMediaAccept, cardMediaText, cardMediaUrl, isCardMedia, isCardVideo, isCardVideoKey, isLandscapeSample } from "./card-media-upload.mjs";

const copy = copyCatalog(`
바꾸기|Edit|編集|编辑|Modifier
사진올리기|Upload photo|写真をアップロード|上传照片|Téléverser une photo
샘플 추가|Add sample|サンプルを追加|添加示例|Ajouter un exemple
저장|Save|保存|保存|Enregistrer
삭제|Delete|削除|删除|Supprimer
제목|Title|タイトル|标题|Titre
설명|Description|説明|说明|Description
{title} 편집|Edit {title}|{title}を編集|编辑{title}|Modifier {title}
{title} 복원|Restore {title}|{title}を復元|恢复{title}|Restaurer {title}
홈에서 {title} 카드를 삭제할까요?|Remove the {title} card from the homepage?|ホームから{title}カードを削除しますか？|从首页删除{title}卡片？|Retirer la carte {title} de l’accueil ?
{title} 미디어를 삭제할까요?|Remove the media from {title}?|{title}のメディアを削除しますか？|删除{title}的媒体？|Supprimer le média de {title} ?
저장했습니다.|Changes saved.|保存しました。|已保存。|Modifications enregistrées.
미디어를 삭제했습니다.|Media removed.|メディアを削除しました。|媒体已删除。|Média supprimé.
카드를 삭제했습니다.|Card removed.|カードを削除しました。|卡片已删除。|Carte retirée.
카드를 복원했습니다.|Card restored.|カードを復元しました。|卡片已恢复。|Carte restaurée.
변경을 저장하지 못했습니다. 다시 시도해 주세요.|Could not save your changes. Try again.|変更を保存できませんでした。もう一度お試しください。|无法保存修改，请重试。|Impossible d’enregistrer vos modifications. Réessayez.
카드 편집 정보를 불러오지 못했습니다. 페이지를 새로고침해 주세요.|Could not load card settings. Refresh the page.|カード設定を読み込めませんでした。ページを再読み込みしてください。|无法加载卡片设置，请刷新页面。|Impossible de charger les réglages des cartes. Actualisez la page.
10MB 이하의 JPEG, PNG 또는 WebP 사진을 선택해 주세요.|Choose a JPEG, PNG, or WebP photo up to 10 MB.|10MB以下のJPEG、PNG、WebP写真を選んでください。|请选择不超过 10 MB 的 JPEG、PNG 或 WebP 照片。|Choisissez une photo JPEG, PNG ou WebP de 10 Mo maximum.
사진을 열 수 없습니다. 다른 사진을 선택해 주세요.|Could not open the photo. Choose another one.|写真を開けませんでした。別の写真を選んでください。|无法打开照片，请选择其他照片。|Impossible d’ouvrir la photo. Choisissez-en une autre.
`, "ko");

export function createHomeLowerCardEditor({ useEffect, useRef, useState }, jsx, jsxs) {
  function MainSampleEditor({ media, render, text, language, canChoose, enabled, change }) {
    const fileInput = useRef(null);
    const [draft, setDraft] = useState(null);
    const [readyDraft, setReadyDraft] = useState(null);
    const [invalidFile, setInvalidFile] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    useEffect(() => () => { if (draft) URL.revokeObjectURL(draft.url); }, [draft]);

    async function save(event) {
      event.preventDefault();
      if (!enabled || !draft || draft !== readyDraft) return;
      setError("");
      setInvalidFile(false);
      setNotice("");
      const result = isCardVideo(draft.file)
        ? await change("save", homeMainSampleId, undefined, draft.file)
        : await change("save", homeMainSampleId, form => addCardMedia(form, draft.file, lowerCardPhotoLimit).catch(() => {
          setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
          return false;
        }));
      if (result === "error") setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
      if (result === "saved") {
        setDraft(null);
        setReadyDraft(null);
        setNotice("저장했습니다.");
      }
    }

    async function reset() {
      setError("");
      setInvalidFile(false);
      setNotice("");
      const result = await change("delete", homeMainSampleId);
      if (result === "error") setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
      if (result === "saved") {
        setDraft(null);
        setReadyDraft(null);
        setNotice("미디어를 삭제했습니다.");
      }
    }

    const preview = draft ? {
      ...(isCardVideo(draft.file) ? { video: draft.url } : { photo: draft.url }),
      onReady: () => setReadyDraft(draft),
      onError: () => {
        setDraft(null);
        setReadyDraft(null);
        setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
      },
    } : media;

    return render({ ...preview, editor: jsxs("form", {
      className: "home-academy-edit home-lower-card-edit", onSubmit: save, children: [
        jsx("input", { ref: fileInput, type: "file", hidden: true, disabled: !canChoose, accept: cardMediaAccept, onChange: event => {
          const file = event.target.files[0];
          event.target.value = "";
          if (!file) return;
          const video = isCardVideo(file);
          const sizeError = video && file.size > homeSampleVideoLimit ? "100MB 이하로 해주세요"
            : imageTypes.includes(file.type) && file.size > 10_000_000 ? "10MB 이하로 해주세요" : "";
          setError(sizeError);
          setNotice("");
          const valid = !sizeError && (video ? file.size > 0 : isPhotoUpload(file));
          setInvalidFile(!valid && !sizeError);
          if (!valid) {
            setDraft(null);
            setReadyDraft(null);
            return;
          }
          setDraft({ file, url: URL.createObjectURL(file) });
        } }),
        jsxs("div", { className: "home-academy-edit-buttons", lang: "en", children: [
          jsx("button", { type: "button", disabled: !canChoose, onClick: () => fileInput.current?.click(), children: cardMediaText("en", "교체 / 업로드") }),
          jsx("button", { type: "submit", disabled: !enabled || !draft || draft !== readyDraft, children: copy("en", "저장") }),
          jsx("button", { type: "button", disabled: !enabled || !(draft || media.photo || media.video), onClick: reset, children: copy("en", "삭제") }),
        ] }),
        jsx("p", { className: "home-main-sample-hint", lang: "en", role: invalidFile ? "alert" : undefined,
          children: "Choose JPEG, PNG, or WebP (up to 10 MB), or MP4 or WebM (up to 100 MB)." }),
        error && jsx("p", { role: "alert", children: cardMediaText(language, text(error)) }),
        notice && jsx("span", { role: "status", children: text(notice) }),
      ],
    }) });
  }

  function CardEditor({ id, title, description, text, language, enabled, change, addSample = false }) {
    const mediaOnly = addSample || isSampleMediaId(id);
    const allowsVideo = addSample || lowerCardAllowsVideo(id);
    const homePreview = addSample || isHomePreviewSampleId(id);
    const lipsync = isLipsyncCardId(id);
    const videoOnly = isLipsyncExampleId(id);
    const [editing, setEditing] = useState(false);
    const [titleDraft, setTitleDraft] = useState(null);
    const [descriptionDraft, setDescriptionDraft] = useState(null);
    const [photo, setPhoto] = useState(null);
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const fileInput = useRef(null);
    const titleInput = useRef(null);

    useEffect(() => {
      if (!photo) return setPreview(null);
      const url = URL.createObjectURL(photo);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }, [photo]);

    useEffect(() => {
      if (editing) titleInput.current?.focus();
    }, [editing]);

    const newTitle = titleDraft?.trim();
    const newDescription = descriptionDraft?.trim();
    const titleChanged = newTitle !== undefined && newTitle !== title;
    const descriptionChanged = newDescription !== undefined && newDescription !== description;
    const canSave = enabled && (photo || titleChanged || descriptionChanged) && (!titleChanged || Boolean(newTitle));

    async function save(event) {
      event.preventDefault();
      if (!canSave) return;
      setError("");
      setNotice("");
      const video = (homePreview || lipsync) && isCardVideo(photo) ? photo : undefined;
      const targetId = addSample ? sampleMediaId("home", `${Date.now()}-${crypto.randomUUID()}`) : id;
      const result = await change("save", targetId, async form => {
        if (titleChanged) form.set("title", newTitle);
        if (descriptionChanged) form.set("description", newDescription);
        if (!photo || video) return true;
        if (mediaOnly && id?.endsWith(":main") && !await isLandscapeSample(photo)) {
          setError("메인 샘플에는 16:9 파일을 선택해 주세요.");
          return false;
        }
        return addCardMedia(form, photo, lowerCardPhotoLimit).then(() => true).catch(() => {
          setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
          return false;
        });
      }, video);
      if (result === "error") setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
      if (result !== "saved") return;
      setEditing(false);
      setTitleDraft(null);
      setDescriptionDraft(null);
      setPhoto(null);
      setNotice("저장했습니다.");
    }

    return jsxs("form", { className: "home-academy-edit home-lower-card-edit", "aria-label": addSample ? text("샘플 추가") : text("{title} 편집", { title }), onSubmit: save, children: [
      !mediaOnly && editing && jsxs("label", { children: [text("제목"), jsx("input", {
        ref: titleInput, required: true, maxLength: lowerCardTitleLimit, value: titleDraft ?? title,
        onChange: event => setTitleDraft(event.target.value), disabled: !enabled,
      })] }),
      editing && description !== undefined && jsxs("label", { children: [text("설명"), jsx("textarea", {
        rows: 3, maxLength: lowerCardDescriptionLimit, value: descriptionDraft ?? description,
        onChange: event => setDescriptionDraft(event.target.value), disabled: !enabled,
      })] }),
      preview && jsx(isCardVideo(photo) ? "video" : "img", { className: "home-lower-card-photo", src: preview,
        ...(isCardVideo(photo) ? { muted: true, playsInline: true, controls: true, preload: "metadata" } : { alt: "" }), onError: () => {
        setPhoto(null);
        setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
      } }),
      jsx("input", { ref: fileInput, type: "file", accept: videoOnly ? "video/mp4,video/webm" : allowsVideo ? cardMediaAccept : imageTypes.join(","), hidden: true, onChange: event => {
        const selected = event.target.files[0];
        event.target.value = "";
        if (!selected) return;
        setNotice("");
        const valid = lipsync ? selected.size > 0 && selected.size <= homeSampleVideoLimit && (isCardVideo(selected) || !videoOnly && imageTypes.includes(selected.type))
          : homePreview ? isHomeCardMedia(selected) : allowsVideo ? isCardMedia(selected) : isPhotoUpload(selected);
        if (!valid) {
          setError(lipsync ? (videoOnly ? "100MB 이하의 MP4 또는 WebM을 선택해 주세요." : "100MB 이하의 JPEG, PNG, WebP, MP4 또는 WebM을 선택해 주세요.") : homePreview ? "JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(100MB 이하)을 선택해 주세요." : allowsVideo ? "JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(4MB 이하)을 선택해 주세요." : "10MB 이하의 JPEG, PNG 또는 WebP 사진을 선택해 주세요.");
          return;
        }
        setError("");
        setPhoto(selected);
      } }),
      jsxs("div", { className: "home-academy-edit-buttons", children: [
        !mediaOnly && jsx("button", { type: "button", disabled: !enabled, "aria-expanded": editing, onClick: () => setEditing(!editing), children: text("바꾸기") }),
        jsx("button", { type: "button", disabled: !enabled, onClick: () => fileInput.current.click(), children: lipsync ? "Replace / Upload" : addSample ? text("샘플 추가") : allowsVideo ? cardMediaText(language, "교체 / 업로드") : text("사진올리기") }),
        jsx("button", { type: "submit", disabled: !canSave, children: lipsync ? "Save" : text("저장") }),
        !addSample && jsx("button", { type: "button", disabled: !enabled, onClick: async () => {
          if (!window.confirm(lipsync ? `${title} 카드를 삭제할까요?` : text(homePreview ? "{title} 미디어를 삭제할까요?" : "홈에서 {title} 카드를 삭제할까요?", { title }))) return;
          const result = await change("delete", id, form => form.set("label", title.trim().slice(0, lowerCardTitleLimit)));
          if (result === "error") setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
          if (homePreview && result === "saved") setPhoto(null);
        }, children: lipsync ? "Delete" : text("삭제") }),
      ] }),
      error && jsx("p", { role: "alert", children: cardMediaText(language, text(error)) }),
      notice && jsx("span", { role: "status", children: text(notice) }),
    ] });
  }

  function CardPhoto({ photo }) {
    const [failed, setFailed] = useState(false);
    return failed ? null : jsx("img", { className: "home-lower-card-photo", src: photo, alt: "", loading: "lazy", onError: () => setFailed(true) });
  }

  return function useHomeLowerCards(language, signedIn) {
    const [overrides, setOverrides] = useState(new Map());
    const [loadState, setLoadState] = useState("loading");
    const [sessionVerified, setAdmin] = useState(false);
    const admin = signedIn && sessionVerified;
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState(null);
    const requestNumber = useRef(0);
    const verified = useRef(false);
    const saving = useRef(false);
    const text = (phrase, values) => copy(language, phrase, values);

    useEffect(() => {
      const controller = new AbortController();
      setLoadState("loading");
      fetch(lowerCardEndpoint, { signal: controller.signal, credentials: "include" }).then(async response => {
        if (!response.ok) throw new Error();
        const { overrides } = await response.json();
        if (!controller.signal.aborted) {
          setOverrides(new Map(overrides.map(card => [card.id, card])));
          setLoadState("ready");
        }
      }).catch(() => {
        if (!controller.signal.aborted) setLoadState("failed");
      });
      return () => controller.abort();
    }, [admin]);

    useEffect(() => {
      async function refresh() {
        const request = ++requestNumber.current;
        const active = await fetch(`${lowerCardEndpoint}?session`, { cache: "no-store", signal: AbortSignal.timeout(8000) })
          .then(async response => response.ok && (await response.json()).admin === true).catch(() => false);
        if (request !== requestNumber.current) return;
        verified.current = active;
        setAdmin(active);
      }
      void refresh();
      const stop = watchVideoAccess(refresh, () => verified.current);
      window.addEventListener(showcaseSessionEvent, refresh);
      return () => {
        requestNumber.current++;
        window.removeEventListener(showcaseSessionEvent, refresh);
        stop();
      };
    }, []);

    const enabled = admin && !busy && loadState === "ready";
    const canChooseMainSample = admin && !busy;
    const canChangeMainSample = canChooseMainSample && loadState !== "loading";
    async function change(action, id, fill, video) {
      const canChange = id === homeMainSampleId ? canChangeMainSample : enabled;
      if (!canChange || !verified.current || saving.current) return "cancelled";
      saving.current = true;
      setBusy(true);
      setStatus(null);
      try {
        const form = new FormData();
        form.set("action", action);
        form.set("id", id);
        if (await fill?.(form) === false || !verified.current) return "cancelled";
        const response = video ? await saveHomeSampleVideo(lowerCardEndpoint, video, { id: id === homeMainSampleId ? undefined : id })
          : await fetch(lowerCardEndpoint, { method: "PUT", body: form });
        if (response.status === 401) {
          requestNumber.current++;
          verified.current = false;
          setAdmin(false);
        }
        if (!response.ok) return "error";
        const { card } = await response.json();
        setOverrides(previous => new Map(previous).set(card.id, card));
        if (action === "delete" && id !== homeMainSampleId) setStatus({ id, message: isHomePreviewSampleId(id) ? "미디어를 삭제했습니다." : "카드를 삭제했습니다." });
        if (action === "restore") setStatus({ id, message: "카드를 복원했습니다." });
        return "saved";
      } catch {
        return "error";
      } finally {
        saving.current = false;
        setBusy(false);
      }
    }

    function content(id, defaults) {
      const override = overrides.get(id);
      const title = override?.title ?? defaults.title;
      const description = override?.description ?? defaults.description;
      const media = isHomeSampleVideoKey(override?.photo) ? `${homeSampleVideoPath}${override.photo}` : cardMediaUrl(lowerCardEndpoint, override?.photo);
      const video = isCardVideoKey(override?.photo) ? media : undefined;
      return { title, description, photo: video ? undefined : media, video };
    }

    function present(id, defaults, render) {
      if (overrides.get(id)?.hidden) return null;
      const { title, description, photo, video } = content(id, defaults);
      const editor = admin && jsx(CardEditor, { id, title, description, text, language, enabled, change }, id);
      return render({ title, description, photo, video, editor, image: photo && jsx(CardPhoto, { photo }, photo) });
    }

    function presentMainSample(render) {
      const media = overrides.get(homeMainSampleId)?.hidden ? {} : content(homeMainSampleId, {});
      return admin ? jsx(MainSampleEditor, { media, render, text, language, canChoose: canChooseMainSample, enabled: canChangeMainSample, change }) : render(media);
    }

    function homePreview(id, title, defaultVideo) {
      const override = overrides.get(id);
      const media = override?.hidden ? { title: override.title ?? title } : content(id, { title });
      const editor = admin && jsx(CardEditor, { id, title: media.title, text, language, enabled, change }, id);
      const preloading = !override && Boolean(defaultVideo) && loadState === "loading";
      return { ...media, id, preloading, video: !override && (preloading || loadState === "ready") ? defaultVideo : media.video, editor };
    }

    function feedbackFor(cards, showLoadError = true) {
      const hidden = [...overrides.values()].filter(card => card.hidden && !isHomePreviewSampleId(card.id) && cards(card.id));
      const message = showLoadError && loadState === "failed" ? "카드 편집 정보를 불러오지 못했습니다. 페이지를 새로고침해 주세요." : status && cards(status.id) ? status.message : "";
      return admin && (hidden.length > 0 || message) && jsxs("div", {
        className: "home-academy-edit-feedback home-lower-card-feedback", children: [
          jsx("span", { role: "status", children: text(message) }),
          ...hidden.map(card => jsx("button", { type: "button", disabled: !enabled, onClick: async () => {
            if (await change("restore", card.id) === "error") setStatus({ id: card.id, message: "변경을 저장하지 못했습니다. 다시 시도해 주세요." });
          }, children: text("{title} 복원", { title: card.title ?? card.label ?? card.id }) }, card.id)),
        ],
      });
    }

    const previewSampleIds = [...overrides.values()].filter(card => isHomePreviewSampleId(card.id))
      .map(card => card.id).sort((first, second) => first.localeCompare(second, "en", { numeric: true }));
    const addPreviewSample = admin && jsx(CardEditor, { text, language, enabled, change, addSample: true });
    return { content, present, presentMainSample, homePreview, previewSampleIds, addPreviewSample, feedback: feedbackFor(id => !isSampleMediaId(id) && !isHomeToolCardId(id), false), feedbackFor, admin, hidden: id => overrides.get(id)?.hidden === true };
  };
}
