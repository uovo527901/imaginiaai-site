import { showcaseSessionEvent } from "./home-academy-config.mjs";
import { homeMainSampleId, homeSampleVideoLimit, homeSampleVideoPath, imageToVideoMainSampleId, isAddedImageToVideoThumbnailId, isHomeMainVideoUrl, isHomePreviewSampleId, isHomePreviewVideoUrl, isHomeSampleVideoKey, isHomeToolCardId, isImageToVideoThumbnailId, isLipsyncCardId, isLipsyncExampleId, isLipsyncGallerySampleId, isSampleMediaId, isStudioSampleThumbnailId, lowerCardAllowsVideo, lowerCardDescriptionLimit, lowerCardEndpoint, lowerCardPhotoLimit, lowerCardTitleLimit, sampleMediaId, studioSampleVideoUrl } from "./home-lower-card-config.mjs";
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
4MB 이하의 16:9 MP4 또는 WebM을 선택해 주세요.|Choose a 16:9 MP4 or WebM up to 4 MB.|4 MB 以下の 16:9 の MP4 または WebM を選んでください。|请选择不超过 4 MB 的 16:9 MP4 或 WebM。|Choisissez un fichier MP4 ou WebM 16:9 de 4 Mo maximum.
`, "ko");

export function createHomeLowerCardEditor({ Fragment, useEffect, useRef, useState }, jsx, jsxs) {
  function MainSampleEditor({ id = homeMainSampleId, media, render, text, language, canChoose, enabled, change }) {
    const videoOnly = id === imageToVideoMainSampleId;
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
      const mainVideo = id === homeMainSampleId && isCardVideo(draft.file);
      const result = mainVideo
        ? await change("save", id, undefined, draft.file, setError)
        : await change("save", id, form => addCardMedia(form, draft.file, lowerCardPhotoLimit).catch(() => {
          setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
          return false;
        }));
      if (result === "error" && !mainVideo) setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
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
      const result = await change("delete", id);
      if (result === "error") setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
      if (result === "saved") {
        setDraft(null);
        setReadyDraft(null);
        setNotice("미디어를 삭제했습니다.");
      }
    }

    const preview = draft ? {
      ...(isCardVideo(draft.file) ? { video: draft.url } : { photo: draft.url }),
      onReady: event => {
        const { videoWidth, videoHeight } = event?.currentTarget ?? {};
        if (videoOnly && (!videoWidth || videoWidth * 9 !== videoHeight * 16)) {
          setDraft(null);
          setReadyDraft(null);
          setInvalidFile(true);
        } else {
          setReadyDraft(draft);
        }
      },
      onError: () => {
        setDraft(null);
        setReadyDraft(null);
        setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
      },
    } : media;

    return render({ ...preview, editor: jsxs("form", {
      className: "home-academy-edit home-lower-card-edit", onSubmit: save, "data-sample-draft": draft ? "" : undefined,
      "aria-label": videoOnly ? text("{title} 편집", { title: media.title }) : undefined, children: [
        jsx("input", { ref: fileInput, type: "file", hidden: true, disabled: !canChoose, accept: videoOnly ? "video/mp4,video/webm" : cardMediaAccept, onChange: event => {
          const file = event.target.files[0];
          event.target.value = "";
          if (!file) return;
          const video = isCardVideo(file);
          const sizeError = videoOnly ? "" : video && file.size > homeSampleVideoLimit ? "100MB 이하로 해주세요"
            : imageTypes.includes(file.type) && file.size > 10_000_000 ? "10MB 이하로 해주세요" : "";
          setError(sizeError);
          setNotice("");
          const valid = videoOnly ? video && isCardMedia(file) : !sizeError && (video ? file.size > 0 : isPhotoUpload(file));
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
        videoOnly ? invalidFile && jsx("p", { role: "alert", children: text("4MB 이하의 16:9 MP4 또는 WebM을 선택해 주세요.") }) :
          jsx("p", { className: "home-main-sample-hint", lang: "en", role: invalidFile ? "alert" : undefined,
          children: "Choose JPEG, PNG, or WebP (up to 10 MB), or MP4 or WebM (up to 100 MB)." }),
        error && jsx("p", { role: "alert", lang: id === homeMainSampleId && isCardVideo(draft?.file) ? "ko" : undefined, children: id === homeMainSampleId && isCardVideo(draft?.file) ? error : cardMediaText(language, text(error)) }),
        notice && jsx("span", { role: "status", children: text(notice) }),
      ],
    }) });
  }

  function CardEditor({ id, title, description, text, language, enabled, change, addSample = false, sampleName }) {
    const mediaOnly = addSample || isSampleMediaId(id);
    const allowsVideo = addSample || lowerCardAllowsVideo(id);
    const homePreview = addSample || isHomePreviewSampleId(id);
    const lipsync = isLipsyncCardId(id);
    const addedThumbnail = isAddedImageToVideoThumbnailId(id);
    const videoOnly = addedThumbnail || isLipsyncExampleId(id);
    const studioThumbnail = isImageToVideoThumbnailId(id);
    const [editing, setEditing] = useState(false);
    const [titleDraft, setTitleDraft] = useState(null);
    const [descriptionDraft, setDescriptionDraft] = useState(null);
    const [photo, setPhoto] = useState(null);
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const fileInput = useRef(null);
    const titleInput = useRef(null);
    const nameButton = useRef(null);
    const addedVideoId = useRef(null);
    const formId = sampleName ? `edit-${id}` : undefined;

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
      const video = (homePreview || lipsync || studioThumbnail) && isCardVideo(photo) ? photo : undefined;
      const reportVideoError = video && (homePreview || studioThumbnail) ? setError : undefined;
      const targetId = addSample ? addedVideoId.current ?? sampleMediaId("home", `${Date.now()}-${crypto.randomUUID()}`) : id;
      if (addSample && video) addedVideoId.current = targetId;
      const result = await change("save", targetId, async form => {
        if (titleChanged || (sampleName && photo)) form.set("title", newTitle ?? title);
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
      }, video, reportVideoError);
      if (result === "error" && !reportVideoError) setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
      if (result !== "saved") return;
      if (addSample) addedVideoId.current = null;
      setEditing(false);
      setTitleDraft(null);
      setDescriptionDraft(null);
      setPhoto(null);
      setNotice("저장했습니다.");
    }

    const form = jsxs("form", { id: formId, className: "home-academy-edit home-lower-card-edit", "data-sample-draft": photo || editing ? "" : undefined, "aria-label": addSample ? text("샘플 추가") : text("{title} 편집", { title }), onSubmit: save, children: [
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
        if (studioThumbnail && isCardVideo(selected)) {
          if (selected.size > homeSampleVideoLimit || selected.size < 12) {
            setError(selected.size > homeSampleVideoLimit ? "동영상은 100MB 이하만 업로드할 수 있습니다." : "동영상 파일이 비어 있거나 손상되었습니다.");
            return;
          }
          setError("");
          setPhoto(selected);
          return;
        }
        const valid = lipsync ? selected.size > 0 && selected.size <= homeSampleVideoLimit && (isCardVideo(selected) || !videoOnly && imageTypes.includes(selected.type))
          : !addedThumbnail && (homePreview ? isHomeCardMedia(selected) : allowsVideo ? isCardMedia(selected) : isPhotoUpload(selected));
        if (!valid) {
          setError(videoOnly ? "100MB 이하의 MP4 또는 WebM을 선택해 주세요." : lipsync ? "100MB 이하의 JPEG, PNG, WebP, MP4 또는 WebM을 선택해 주세요." : homePreview || studioThumbnail ? "JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(100MB 이하)을 선택해 주세요." : allowsVideo ? "JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(4MB 이하)을 선택해 주세요." : "10MB 이하의 JPEG, PNG 또는 WebP 사진을 선택해 주세요.");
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
          if (!window.confirm(lipsync ? `${title} 카드를 삭제할까요?` : text(homePreview || addedThumbnail ? "{title} 미디어를 삭제할까요?" : "홈에서 {title} 카드를 삭제할까요?", { title }))) return;
          const result = await change("delete", id, form => form.set("label", title.trim().slice(0, lowerCardTitleLimit)));
          if (result === "error") setError("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
          if (homePreview && result === "saved") setPhoto(null);
        }, children: lipsync ? "Delete" : text("삭제") }),
      ] }),
      error && jsx("p", { role: "alert", lang: homePreview || studioThumbnail ? "ko" : undefined, children: homePreview || studioThumbnail ? error : cardMediaText(language, text(error)) }),
      notice && jsx("span", { role: "status", children: text(notice) }),
    ] });
    if (!sampleName) return form;
    const nameplate = editing ? jsx("input", {
      className: "ls-sample-name", ref: titleInput, form: formId, "aria-label": "샘플 이름", required: true, maxLength: lowerCardTitleLimit,
      value: titleDraft ?? title, disabled: !enabled || sampleName.busy, onChange: event => setTitleDraft(event.currentTarget.value),
      onKeyDown: event => {
        if (event.key !== "Escape") return;
        setTitleDraft(null); setEditing(false);
        requestAnimationFrame(() => nameButton.current?.focus());
      },
    }) : jsx("button", {
      type: "button", className: "ls-sample-name", ref: nameButton, title, "aria-label": `${title} · 이름 수정`,
      "aria-pressed": sampleName.selected, disabled: sampleName.busy,
      onClick: () => { sampleName.select(); if (enabled) setEditing(true); }, children: title,
    });
    return jsxs(Fragment, { children: [nameplate, form] });
  }

  function CardPhoto({ photo }) {
    const [failed, setFailed] = useState(false);
    return failed ? null : jsx("img", { className: "home-lower-card-photo", src: photo, alt: "", loading: "lazy", onError: () => setFailed(true) });
  }

  return function useHomeLowerCards(language, signedIn) {
    const [overrides, setOverrides] = useState(new Map());
    const [imageToVideoDraftId, setImageToVideoDraftId] = useState(null);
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
    useEffect(() => {
      if (!admin) setImageToVideoDraftId(null);
    }, [admin]);

    async function change(action, id, fill, video, reportVideoError, reportStudioError) {
      const canChange = id === homeMainSampleId ? canChangeMainSample : enabled;
      if (!canChange || !verified.current || saving.current) return "cancelled";
      if (id === imageToVideoDraftId && action === "delete") {
        setImageToVideoDraftId(null);
        return "saved";
      }
      saving.current = true;
      setBusy(true);
      setStatus(null);
      let errorMessage = "동영상을 업로드하거나 카드에 저장하지 못했습니다. 다시 시도해 주세요.";
      try {
        const form = new FormData();
        form.set("action", action);
        form.set("id", id);
        if (await fill?.(form) === false || !verified.current) return "cancelled";
        const previewVideo = video && isHomePreviewSampleId(id);
        const response = video ? await saveHomeSampleVideo(lowerCardEndpoint, video, { id, form: isLipsyncGallerySampleId(id) && form.has("title") ? form : undefined })
          : await fetch(lowerCardEndpoint, { method: "PUT", body: form });
        if (response.status === 401 && !(id === homeMainSampleId && video) && !previewVideo) {
          requestNumber.current++;
          verified.current = false;
          setAdmin(false);
        }
        if (!response.ok) {
          reportStudioError?.(response.status);
          reportVideoError?.(response.status === 401 && (id === homeMainSampleId || previewVideo) ? "관리자 세션이 만료되어 동영상을 저장하지 못했습니다."
            : response.status === 413 ? "동영상 요청이 서버 용량 제한을 초과했습니다. 더 작은 파일을 선택해 주세요."
            : response.status === 400 || response.status === 415 ? "동영상 형식이 올바르지 않거나 파일이 손상되었습니다. MP4 또는 WebM 파일을 선택해 주세요."
              : response.status === 409 ? "동영상 업로드를 완료하지 못했거나 카드 상태가 변경되었습니다. 다시 시도해 주세요." : errorMessage);
          return "error";
        }
        let { card } = await response.json();
        if (reportStudioError && card?.id !== id) throw new Error();
        if (reportVideoError) {
          errorMessage = "저장된 카드 기록을 확인하지 못했습니다. 미리보기는 유지됩니다.";
          if (card?.id !== id || !(id === homeMainSampleId ? isHomeMainVideoUrl(card.photo) : previewVideo ? isHomePreviewVideoUrl(id, card.photo) : isHomeSampleVideoKey(card.photo))) throw new Error();
          const refreshed = await fetch(lowerCardEndpoint, { cache: "no-store", credentials: previewVideo ? "omit" : "include" });
          if (!refreshed.ok) throw new Error();
          const { overrides } = await refreshed.json();
          const saved = overrides.find(item => item.id === id && !item.hidden && item.photo === card.photo);
          if (!saved) throw new Error();
          errorMessage = "저장된 동영상을 불러오지 못했습니다. 미리보기는 유지됩니다.";
          const media = await fetch(id === homeMainSampleId || previewVideo ? saved.photo : `${homeSampleVideoPath}${saved.photo}`, { headers: { Range: "bytes=0-0" }, credentials: "omit" });
          if (media.status !== 206 || media.headers.get("content-type") !== video.type || (await media.arrayBuffer()).byteLength !== 1) throw new Error();
          card = saved;
        }
        setOverrides(previous => new Map(previous).set(card.id, card));
        if (id === imageToVideoDraftId) setImageToVideoDraftId(null);
        if (action === "delete" && id !== homeMainSampleId && id !== imageToVideoMainSampleId) setStatus({ id, message: isHomePreviewSampleId(id) ? "미디어를 삭제했습니다." : "카드를 삭제했습니다." });
        if (action === "restore") setStatus({ id, message: "카드를 복원했습니다." });
        return "saved";
      } catch {
        reportVideoError?.(errorMessage);
        return "error";
      } finally {
        saving.current = false;
        setBusy(false);
      }
    }

    function changeStudioSample(action, id, file, onError) {
      if (!isStudioSampleThumbnailId(id)) return "cancelled";
      const video = isImageToVideoThumbnailId(id) && isCardVideo(file) ? file : undefined;
      return change(action, id, async form => {
        if (file && !video) {
          try { await addCardMedia(form, file, lowerCardPhotoLimit); }
          catch { onError(415); return false; }
        }
        return true;
      }, video, undefined, onError);
    }

    function content(id, defaults) {
      const override = overrides.get(id);
      const title = override?.title ?? defaults.title;
      const description = override?.description ?? defaults.description;
      const media = id === homeMainSampleId && isHomeMainVideoUrl(override?.photo) ? override.photo
        : isHomePreviewVideoUrl(id, override?.photo) ? override.photo
        : isImageToVideoThumbnailId(id) && isHomeSampleVideoKey(override?.photo) ? studioSampleVideoUrl(id, override.photo)
        : isHomeSampleVideoKey(override?.photo) ? `${homeSampleVideoPath}${override.photo}` : cardMediaUrl(lowerCardEndpoint, override?.photo);
      const video = isCardVideoKey(override?.photo) ? media : undefined;
      return { title, description, photo: video ? undefined : media, video };
    }

    function present(id, defaults, render, sampleName) {
      if (overrides.get(id)?.hidden) return null;
      const { title, description, photo, video } = content(id, defaults);
      const editor = admin && jsx(CardEditor, { id, title, description, text, language, enabled, change, sampleName }, id);
      return render({ title, description, photo, video, editor, image: photo && jsx(CardPhoto, { photo }, photo) });
    }

    function homeMainSample() {
      return overrides.get(homeMainSampleId)?.hidden ? {} : content(homeMainSampleId, {});
    }

    function presentMainSample(render) {
      const media = homeMainSample();
      return admin ? jsx(MainSampleEditor, { media, render, text, language, canChoose: canChooseMainSample, enabled: canChangeMainSample, change }) : render(media);
    }

    function presentImageToVideoSample({ title, photo: defaultPhoto, video: defaultVideo }, render, selectMainSample) {
      const id = imageToVideoMainSampleId;
      const { photo, video } = content(id, {});
      const media = overrides.get(id)?.hidden ? { title } : {
        title, photo: photo ?? (video ? undefined : defaultPhoto), video: video ?? (photo ? undefined : defaultVideo),
      };
      return admin ? jsx(MainSampleEditor, { id, media, render, text, language, canChoose: enabled, enabled, change: async (...args) => {
        const result = await change(...args);
        if (result === "saved") selectMainSample();
        return result;
      } }) : render(media);
    }

    function homePreview(id, title, defaultVideo, readOnly = false) {
      const override = overrides.get(id);
      const media = override?.hidden ? { title: override.title ?? title } : content(id, { title });
      const editor = !readOnly && admin && jsx(CardEditor, { id, title: media.title, text, language, enabled, change }, id);
      const preloading = !override && Boolean(defaultVideo) && loadState === "loading";
      return { ...media, id, preloading, video: !override && (preloading || loadState === "ready") ? defaultVideo : media.video, editor };
    }

    function feedbackFor(cards, showLoadError = true) {
      const hidden = [...overrides.values()].filter(card => card.hidden && card.id !== imageToVideoMainSampleId && !isHomePreviewSampleId(card.id) && cards(card.id));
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
    const imageToVideoThumbnailIds = [...overrides.values()]
      .filter(card => isAddedImageToVideoThumbnailId(card.id) && (card.hidden ? admin : isHomeSampleVideoKey(card.photo)))
      .map(card => card.id).sort();
    function imageToVideoAddButton(revealDraft) {
      return admin && jsx("div", { className: "home-preview-add", children: jsx("div", { className: "home-academy-edit home-lower-card-edit",
        children: jsx("div", { className: "home-academy-edit-buttons", children: jsx("button", { type: "button", disabled: !enabled, onClick: () => {
          if (imageToVideoDraftId) revealDraft();
          else setImageToVideoDraftId(sampleMediaId("image-to-video", `added-${Date.now()}-${crypto.randomUUID()}`));
        }, children: text("샘플 추가") }) }),
      }) });
    }
    return { content, present, homeMainSample, presentMainSample, presentImageToVideoSample, homePreview, previewSampleIds, addPreviewSample, imageToVideoThumbnailIds, imageToVideoDraftId: admin ? imageToVideoDraftId : null, imageToVideoAddButton, feedback: feedbackFor(id => !isSampleMediaId(id) && !isHomeToolCardId(id), false), feedbackFor, admin, sampleSaving: busy, studioSampleEditor: admin ? { enabled, change: changeStudioSample } : null, hidden: id => overrides.get(id)?.hidden === true };
  };
}
