import { defaultVideoDuration, defaultVideoRatio, extendedHomeDuration, homeVideoDurations, homeVideoParts, homeVideoResolutions, magiModel, studioVideoModels, studioVideoSizes } from "./kling/models.mjs";
import { createHomeMediaTools } from "./home-media-tools.mjs";
import { createHomeSampleCards } from "./home-sample-cards.mjs";
import { createHomeToolCarousel } from "./home-tool-carousel.mjs";
import { createSampleThumbnailPlayback } from "./sample-thumbnail-playback.mjs";
import { createSampleSequence } from "./sample-sequence.mjs";
import { homePreviewVideoUrl, homeToolCardIds, isHomePreviewSampleId, isHomeToolCardId, sampleMediaId } from "./home-lower-card-config.mjs";
import { landscapeSample } from "./landscape-sample.mjs";
import { copyCatalog, siteLanguageUrl } from "./site-language.mjs";
import { studioCopy, studioPath, studioUpload, studioVideoTabs } from "./studio-workspace.mjs";
import { accessMessage, canGenerateVideo, extendedVideoPolling, imageTypes, isPhotoUpload, loadVideoAccess, prepareStudioPhoto, queueStudioVideo, videoErrorMessage, waitForVideo } from "./video-studio.mjs";
import { adminGenerationMessage, requireGenerationAdmin } from "./admin-session.mjs";

const [, landscapeVideo, landscapeTitle] = landscapeSample;
const homePreviewSamples = [
  [landscapeVideo, landscapeTitle, landscapeSample[0]],
  ["/hero-media/robot-battle.mp4", "Robot showdown", "/hero-media/robot-battle.webp"],
  ["/hero-media/highway-earthquake.mp4", "Highway earthquake", "/hero-media/highway-earthquake-sample.webp"],
  ["/hero-media/busan-tsunami.mp4", "Busan tsunami", "/hero-media/busan-tsunami-sample.webp"],
  ["/hero-media/helicopter-explosion.mp4", "Helicopter explosion", "/hero-media/helicopter-explosion-sample.webp"],
].map(([source, title, poster], index) => ({ id: sampleMediaId("home", index + 1), source, title, poster }));
const defaultPreviewIds = new Set(homePreviewSamples.map(sample => sample.id));
const homeOpeningSampleId = sampleMediaId("home", "1797652694846-2805f3b1-d677-4010-8110-0c84db3959c9");
const homeOpeningSample = {
  id: homeOpeningSampleId,
  video: homePreviewVideoUrl(homeOpeningSampleId, "home-sample-1df315f6-4f2a-46e8-bf36-cdcdb7dd7ef4.mp4"),
};

const copy = copyCatalog(`
지금 만들기|Create now|今すぐ作成|立即创作|Créer maintenant
AI 이미지|AI Image|AI画像|AI 图像|Image IA
AI 동영상|AI Video|AI動画|AI 视频|Vidéo IA
AI 오디오|AI Audio|AIオーディオ|AI 音频|Audio IA
AI 음악|AI Music|AI音楽|AI 音乐|Musique IA
AI 아바타|AI Avatar|AIアバター|AI 虚拟形象|Avatar IA
3D 모델|3D Model|3Dモデル|3D 模型|Modèle 3D
제작 기능|Creative tools|制作ツール|创作工具|Outils de création
생성 유형|Generation type|生成タイプ|生成类型|Type de création
동영상을 설명하거나 기호를 사용하여 요소를 멘션하세요|Describe your video or use symbols to mention elements|動画を説明するか、記号で要素に言及してください|描述视频，或使用符号提及元素|Décrivez la vidéo ou utilisez des symboles pour mentionner des éléments
사진 올리기|Upload photo|写真をアップロード|上传照片|Importer une photo
사진 제거|Remove photo|写真を削除|移除照片|Retirer la photo
이 모델은 사진이 필요합니다.|This model requires a photo.|このモデルには写真が必要です。|此模型需要照片。|Ce modèle nécessite une photo.
이 모델은 현재 사용할 수 없습니다.|This model is currently unavailable.|このモデルは現在利用できません。|此模型暂不可用。|Ce modèle est actuellement indisponible.
해상도|Resolution|解像度|分辨率|Résolution
{count} 크레딧|{count} credits|{count}クレジット|{count} 积分|{count} crédits
모델 기준 크레딧 · 무료 생성 횟수 별도|Model credit estimate · Free attempts tracked separately|モデルのクレジット目安・無料生成回数は別|模型积分估算 · 免费次数单独计算|Estimation des crédits du modèle · Essais gratuits décomptés séparément
보내기|Send|送信|发送|Envoyer
생성|Generate|生成|生成|Générer
샘플 동영상|Sample video|サンプル動画|示例视频|Vidéo d’exemple
이전 샘플|Previous sample|前のサンプル|上一个示例|Exemple précédent
다음 샘플|Next sample|次のサンプル|下一个示例|Exemple suivant
미리보기 소리|Preview sound|プレビューの音声|预览声音|Son de l’aperçu
샘플 편집|Edit sample|サンプルを編集|编辑示例|Modifier l’exemple
샘플 관리|Manage samples|サンプルの管理|管理示例|Gérer les exemples
닫기|Close|閉じる|关闭|Fermer
생성한 동영상|Generated video|生成した動画|生成的视频|Vidéo générée
생성 결과 미리보기|Generation preview|生成結果のプレビュー|生成结果预览|Aperçu du résultat
생성된 영상이 여기에 표시됩니다|Your generated video will appear here|生成された動画がここに表示されます|生成的视频将显示在这里|La vidéo générée s’affichera ici
영상을 생성하는 중…|Generating video…|動画を生成中…|正在生成视频…|Génération de la vidéo…
3D Previs 열기|Open 3D Previs|3D Previsを開く|打开 3D Previs|Ouvrir 3D Previs
기존 3D Previs에서 장면과 카메라 움직임을 설계해 보세요.|Plan your scene and camera motion in the existing 3D Previs.|既存の3D Previsでシーンとカメラの動きを設計しましょう。|在现有的 3D Previs 中设计场景和镜头运动。|Préparez votre scène et les mouvements de caméra dans 3D Previs.
마케팅 스튜디오|Marketing Studio|マーケティングスタジオ|营销工作室|Studio marketing
스마트 편집|Smart Edit|スマート編集|智能编辑|Montage intelligent
동영상 다시 만들기|Remake Video|動画を作り直す|重制视频|Recréer la vidéo
세그먼트 편집|Segment Edit|セグメント編集|片段编辑|Montage par segment
광고 영상 가이드|Ad video guide|広告動画ガイド|广告视频指南|Guide de la vidéo publicitaire
Smart Shot 만들기|Create a Smart Shot|Smart Shot を作成|创建 Smart Shot|Créer un Smart Shot
기존 영상의 스타일 바꾸기|Restyle an existing video|既存の動画のスタイルを変更|修改现有视频风格|Modifier le style d’une vidéo existante
장면별 스토리보드 가이드|Scene-by-scene storyboard guide|シーン別の絵コンテガイド|逐场分镜指南|Guide du storyboard scène par scène
`, "ko");

const categories = [
  ["image", "AI 이미지", "M3 5h18v14H3z M3 15l5-5 6 6 3-3 4 4 M16 9h.01"],
  ["video", "AI 동영상", "M3 5h18v14H3z M10 9l5 3-5 3z"],
  ["audio", "AI 오디오", "M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4"],
  ["music", "AI 음악", "M9 17V6l11-2v11 M9 17a3 2 0 1 1-6 0 3 2 0 1 1 6 0 M20 15a3 2 0 1 1-6 0 3 2 0 1 1 6 0"],
  ["avatar", "AI 아바타", "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1"],
  ["lipsync", "AI Lipsync", "M3 12s4-5 7-4l2 1 2-1c3-1 7 4 7 4s-4 5-9 5-9-5-9-5Zm0 0h18"],
  ["model", "3D 모델", "M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9"],
];
const categoryTools = {
  image: "ai-image", video: "image-to-video", audio: "text-to-speech", music: "ai-music",
  avatar: "ai-avatar", lipsync: "ai-lipsync", model: "3d-previs",
};
const nanoBananaModel = "nano-banana-3";
const happyWanModel = "happywan-prime";
const videoChoices = [
  ["seedance-2.5", "Seedance 2.5"], ["kling-4", "Kling Studio"], [happyWanModel, "HappyWan Prime"],
  [magiModel, "Magi-2"], [nanoBananaModel, "Nano Banana 3"],
];
const imageChoices = [["seedream", "Seedream 5.5"], [nanoBananaModel, "Nano Banana 3"]];
const toolCards = [
  [homeToolCardIds.marketing, "마케팅 스튜디오", "광고 영상 가이드", "/academy/guide/?topic=ad-video", "M3 11v3h4l7 4V7l-7 4H3z M7 14l2 5h3l-2-4 M17 10l3-2m-3 8 3 2"],
  [homeToolCardIds.smartEdit, "스마트 편집", "Smart Shot 만들기", "/academy/tools/?tool=smart-shot", "M4 20 17 7m-4 4 4 4 M9 3v4M7 5h4m8 9v6m-3-3h6"],
  [homeToolCardIds.remake, "동영상 다시 만들기", "기존 영상의 스타일 바꾸기", "#mode-nav", "M19 10a7 7 0 1 0 0 5m0-11v6h-6 M10 9l5 3-5 3z"],
  [homeToolCardIds.segment, "세그먼트 편집", "장면별 스토리보드 가이드", "/academy/guide/?topic=smart-shot", "M3 5h18v14H3z M9 5v14m6-14v14 M3 9h18m-18 6h18"],
];
const navbarTools = [homeToolCardIds.smartEdit, homeToolCardIds.remake, homeToolCardIds.marketing, homeToolCardIds.segment]
  .map(id => toolCards.find(tool => tool[0] === id));
const toolLink = (href, linkLanguage, onRestyle) => href === "#mode-nav"
  ? { href, onClick: onRestyle }
  : { href: siteLanguageUrl(href, linkLanguage) };

function fitHomeSampleThumbnail({ target }) {
  const width = target.videoWidth ?? target.naturalWidth;
  const height = target.videoHeight ?? target.naturalHeight;
  target.toggleAttribute("data-home-sample-portrait", width > 0 && height > width);
}

export function createHomeScreens(React, jsx, jsxs, { SeedreamControls, NanoBananaCard, HappyWanCard }) {
  const useSampleSequence = createSampleSequence(React);
  const PlayingSampleThumbnail = createSampleThumbnailPlayback(React, jsx, jsxs);
  const HomePreviewCarousel = createHomeToolCarousel(React, jsx, jsxs, {
    className: "home-preview-carousel", trackClassName: "home-preview-strip", arrowClassName: "home-preview-arrow", visibleCards: 3, verticalWheel: false,
  });
  const HomeSampleCards = createHomeSampleCards(React, jsx, jsxs);
  const { MediaPanel } = createHomeMediaTools(React, jsx, jsxs);
  function icon(path, size = 18) {
    return jsx("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
      strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: jsx("path", { d: path }) });
  }

  const getText = (language, translated) => (label, values) => translated?.[label] ?? copy(language, label, values);

  function getHomeSamplePreviews(cardMedia, language, translated, readOnly = false, withSlots = false) {
    const text = getText(language, translated);
    const slots = Array.from({ length: 8 }, (_, index) => sampleMediaId("home", index + 1));
    const extraIds = cardMedia.previewSampleIds.filter(id => !defaultPreviewIds.has(id) && (!withSlots || !slots.includes(id)));
    const previewSamples = [...homePreviewSamples, ...extraIds
      .map((id, index) => ({ id, title: `${text("샘플 동영상")} ${homePreviewSamples.length + index + 1}` }))];
    const previews = previewSamples.map(({ id, source, title, poster }) => ({ ...cardMedia.homePreview(id, title, source, readOnly), poster }));
    if (!withSlots) return previews;
    const extras = previews.slice(homePreviewSamples.length).filter(preview => preview.photo || preview.video);
    const emptyExtras = previews.slice(homePreviewSamples.length).filter(preview => !preview.photo && !preview.video && preview.editor);
    const numbered = slots.slice(homePreviewSamples.length).map((id, index) => {
      const slot = cardMedia.homePreview(id, `${text("샘플 동영상")} ${homePreviewSamples.length + index + 1}`, undefined, readOnly);
      return slot.photo || slot.video ? slot : extras.shift() ?? slot;
    });
    return [...previews.slice(0, homePreviewSamples.length), ...numbered, ...extras, ...emptyExtras];
  }

  function HomeToolLinks({ language, linkLanguage, translated, cardMedia, onRestyle, restyleHref }) {
    const text = getText(language, translated);
    const links = navbarTools.map(([id, label, description, href]) =>
      cardMedia.present(id, { title: text(label), description: text(description) }, ({ title }) =>
        jsx("a", { ...(restyleHref && href === "#mode-nav" ? { href: restyleHref } : toolLink(href, linkLanguage, onRestyle)), children: title }, id))).filter(Boolean);
    return links.length ? jsx("nav", { className: "home-navbar-tool-links", "aria-label": text("제작 기능"), children: links }) : null;
  }

  function HomeCreateLink({ language, translated }) {
    const text = getText(language, translated);
    return jsxs("a", { className: "home-create-primary", href: "#create", children: [text("지금 만들기"), icon("M5 12h14m-6-6 6 6-6 6")] });
  }

  function HomeLanding({ sectionRef, language, linkLanguage, translated, admin, refreshAccess, composer, studioLayout, createInNavbar }) {
    const text = getText(language, translated);
    return jsxs("section", { className: studioLayout ? "home-landing home-landing-studio" : "home-landing", ref: sectionRef, "aria-label": text("제작 기능"), children: [
      jsxs("div", { className: "home-landing-intro", children: [
        !createInNavbar && jsxs("div", { className: "home-landing-actions", children: [
          jsx(HomeCreateLink, { language, translated }),
          !studioLayout && jsxs("a", { className: "home-create-secondary", href: "#create", children: [icon(categories[1][2]), text("AI 동영상")] }),
        ] }),
      ] }),
      composer,
      !studioLayout && jsx(HomeSampleCards, { language, linkLanguage, label: text("제작 기능"), admin, refreshAccess }),
    ] });
  }

  function HomePreviewThumbnail({ preview, soundLabel, selected, disabled, copy, onSelect }) {
    if (!preview.video && !preview.photo) return jsx("div", { className: "home-preview-thumbnail home-preview-empty", "aria-label": preview.title, children: "Sample" });
    return jsx(PlayingSampleThumbnail, { id: preview.id, source: !preview.preloading && preview.video,
      poster: preview.poster, photo: preview.photo ?? (preview.preloading ? preview.poster : undefined),
      label: preview.title, soundLabel, selected, disabled, copy, onSelect });
  }

  function HomeCreate({ language, linkLanguage, translated, video, imageStudio, onAnimateNano, onRestyle, studioLayout, sidebar, cardMedia }) {
    const text = getText(language, translated);
    const promptLimit = studioLayout ? 7000 : 1500;
    const [prompt, setPrompt] = React.useState("");
    const [category, setCategory] = React.useState("video");
    const [extraModel, setExtraModel] = React.useState(null);
    const [imageModel, setImageModel] = React.useState("seedream");
    const [photo, setPhoto] = React.useState(null);
    const [error, setError] = React.useState("");
    const [submitting, setSubmitting] = React.useState(false);
    const [magiAccess, setMagiAccess] = React.useState(null);
    const [magiStatus, setMagiStatus] = React.useState("");
    const [magiResult, setMagiResult] = React.useState(null);
    const [selectedResolution, setSelectedResolution] = React.useState(null);
    const [audioGalleryTarget, setAudioGalleryTarget] = React.useState(null);
    const [sampleHover, setSampleHover] = React.useState(false);
    const [sampleMoving, setSampleMoving] = React.useState(false);
    const [editSampleId, setEditSampleId] = React.useState(null);
    const workspace = React.useRef(null);
    const sampleEditor = React.useRef(null);
    const tabs = React.useRef(null);
    const fileInput = React.useRef(null);
    const selectedModel = extraModel ?? video.model;
    const isMagi = selectedModel === magiModel;
    const isHappyWan = selectedModel === happyWanModel;
    const model = studioVideoModels.find(option => option.id === selectedModel);
    const resolution = selectedResolution ?? model?.settings.resolution ?? homeVideoResolutions[0];
    const duration = video.duration ?? defaultVideoDuration;
    const extended = duration === extendedHomeDuration;
    const credits = model?.credits * (extended ? homeVideoParts.length : 1);
    const busy = submitting || video.busy;
    const magiAvailable = magiAccess?.models?.includes(magiModel);
    const needsLogin = (isMagi ? magiAccess?.admin : video.admin) === false;
    const canSubmit = !!prompt.trim() && !busy && (isMagi ? !!photo && (needsLogin || magiAvailable && canGenerateVideo(magiAccess)) : needsLogin || video.canGenerate);
    const status = isMagi ? video.text(magiStatus || (magiAccess?.available && !magiAvailable ? text("이 모델은 현재 사용할 수 없습니다.") : accessMessage(magiAccess)), { count: magiAccess?.remaining }) : video.status || video.accessMessage;
    const generationError = error ? video.text(error) : !isMagi && video.error;
    const visibleError = generationError !== video.text("이 모델은 유료 전용입니다.") && generationError;
    const result = isMagi ? magiResult : video.result;
    const promptPlaceholder = text("동영상을 설명하거나 기호를 사용하여 요소를 멘션하세요");
    const hrefFor = href => siteLanguageUrl(href, linkLanguage);

    React.useEffect(() => {
      if (!isMagi) return;
      let canceled = false;
      const load = async () => {
        const access = await loadVideoAccess(true);
        if (!canceled) setMagiAccess(access);
      };
      void load();
      window.addEventListener("focus", load);
      return () => {
        canceled = true;
        window.removeEventListener("focus", load);
      };
    }, [isMagi, imageStudio.admin]);

    function navigateCategories(event) {
      const index = categories.findIndex(([type]) => event.target.id === `home-create-tab-${type}`);
      if (index < 0) return;
      const last = categories.length - 1;
      const previous = (index + last) % (last + 1);
      const following = (index + 1) % (last + 1);
      const nextIndex = { [studioLayout ? "ArrowUp" : "ArrowLeft"]: previous, [studioLayout ? "ArrowDown" : "ArrowRight"]: following, Home: 0, End: last }[event.key];
      if (nextIndex === undefined) return;
      event.preventDefault();
      const [next] = categories[nextIndex];
      if (!studioLayout && next !== "lipsync") setCategory(next);
      event.currentTarget.querySelector(`#home-create-tab-${next}`).focus();
    }

    function pickVideo(modelId) {
      setError("");
      if (modelId === nanoBananaModel) {
        setImageModel(modelId);
        setCategory("image");
        tabs.current?.querySelector("#home-create-tab-image")?.focus();
      } else if (modelId === magiModel || modelId === happyWanModel) {
        setExtraModel(modelId);
      } else {
        setExtraModel(null);
        video.setModel(modelId);
      }
    }

    function pickPhoto(event) {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (!file) return;
      const valid = isPhotoUpload(file);
      setPhoto(valid ? file : null);
      setError(valid ? "" : videoErrorMessage({ code: "image" }));
    }

    async function submit(event) {
      event.preventDefault();
      if (!canSubmit) return;
      if (needsLogin) { setError(adminGenerationMessage); return; }
      setError("");
      setSubmitting(true);
      try {
        if (isMagi) await requireGenerationAdmin();
        const source = photo && await prepareStudioPhoto(photo);
        if (!isMagi) {
          await video.generate(prompt.trim(), source && { file: source.blob, name: photo.name }, duration, resolution);
          return;
        }
        setMagiResult(null);
        const started = Date.now();
        const job = await queueStudioVideo({ model: magiModel, duration, ratio: video.ratio, resolution }, source.blob, prompt.trim(), setMagiStatus);
        const generated = await waitForVideo(job, setMagiStatus, started, extended ? extendedVideoPolling : { timeoutMs: 20 * 60_000, intervalMs: 10_000 });
        setMagiResult({ videoUrl: generated.url });
      } catch (failure) {
        setError(videoErrorMessage(failure));
      } finally {
        setSubmitting(false);
        if (isMagi) {
          setMagiStatus("");
          void loadVideoAccess(true).then(setMagiAccess);
        }
      }
    }

    const modelPicker = (choices, selected, onSelect) => jsx("div", { className: "home-create-models", role: "group", "aria-label": video.text("모델 선택"),
      children: choices.map(([id, name]) => jsx("button", { type: "button", lang: "en", "aria-pressed": selected === id, disabled: busy,
        onClick: () => onSelect(id), children: name }, id)),
    });
    const categoryTabs = jsx("div", { ref: tabs, className: "home-create-tabs", role: studioLayout ? "navigation" : "tablist", "aria-label": text("생성 유형"),
      onKeyDown: navigateCategories,
      children: categories.map(([type, label, path]) => studioLayout || type === "lipsync" ? jsxs("button", {
        id: `home-create-tab-${type}`, type: "button", onClick: () => location.assign((sidebar?.toolLink ?? hrefFor)(studioPath(categoryTools[type]))),
        children: [icon(path), type === "lipsync" ? label : text(label)],
      }, type) : jsxs("button", { id: `home-create-tab-${type}`, type: "button", role: "tab", tabIndex: category === type ? 0 : -1,
        "aria-selected": category === type, "aria-controls": `home-create-panel-${type}`,
        onClick: () => { setCategory(type); sidebar?.onPick(); }, children: [icon(path), text(label)],
      }, type)),
    });
    const sidebarModels = (category === "image" ? [...videoChoices, imageChoices[0]] : videoChoices).map(([id, name]) => {
      const active = category === "video" ? id === selectedModel : category === "image" && id === imageModel;
      return jsxs("div", { className: "creator-model-row", children: [
        jsx("button", { type: "button", lang: "en", "aria-pressed": active, disabled: busy, onClick: () => {
          if (id === "seedream") setImageModel(id);
          else {
            if (id !== nanoBananaModel) setCategory("video");
            pickVideo(id);
          }
          sidebar.onPick();
        }, children: name }),
        sidebar?.modelLink(id, name),
      ] }, id);
    });
    const fileField = { ref: fileInput, type: "file", accept: imageTypes.join(","), onChange: pickPhoto };
    const removePhoto = photo && jsx("button", { className: "home-create-secondary", type: "button", disabled: busy,
      onClick: () => { setPhoto(null); setError(""); }, children: text("사진 제거") });
    const photoRequired = isMagi && !photo && jsx("span", { children: text("이 모델은 사진이 필요합니다.") });
    const panelTitle = category === "video" ? studioCopy(language, "이미지를 동영상으로") : text(categories.find(([type]) => type === category)[1]);
    const fillComposer = category === "video" && !isHappyWan;
    const previewLoading = studioLayout && busy;
    const feedbackStatus = previewLoading ? (isMagi ? video.text(magiStatus) : video.status) || text("영상을 생성하는 중…") : status;
    const videoFeedback = jsxs(React.Fragment, { children: [
      (feedbackStatus || visibleError) && jsxs("div", { className: "home-create-status", children: [
        feedbackStatus && jsx("p", { role: "status", children: feedbackStatus }),
        visibleError && jsx("p", { role: "alert", children: visibleError }),
      ] }),
      !previewLoading && (result?.videoUrl ? jsxs("div", { className: "home-create-result", children: [
        jsx("h3", { children: text("생성한 동영상") }),
        jsx(studioLayout ? "div" : React.Fragment, { ...(studioLayout ? { className: "home-create-result-frame" } : {}),
          children: jsx("video", { src: result.videoUrl, controls: true, playsInline: true, preload: "metadata", "aria-label": text("생성한 동영상") }) }),
        isMagi ? jsx("a", { className: "home-create-secondary", href: result.videoUrl, download: "magi-2.mp4", children: video.downloadLabel }) :
          jsx("button", { type: "button", className: "home-create-secondary", onClick: video.download, children: video.downloadLabel }),
      ] }) : studioLayout && jsx("p", { className: "home-create-preview-placeholder", children: text("생성된 영상이 여기에 표시됩니다") })),
    ] });

    const controls = [
      jsx("h2", { id: "home-create-title", tabIndex: studioLayout ? -1 : undefined, children: panelTitle }),
      jsxs("div", { className: "home-create-workspace", children: [
        !studioLayout && categoryTabs,
        jsxs("div", { id: "home-create-panel-video", role: "tabpanel", "aria-labelledby": "home-create-tab-video", hidden: category !== "video", children: [
          !studioLayout && modelPicker(videoChoices, selectedModel, pickVideo),
          jsx("div", { hidden: !isHappyWan, children: jsx(HappyWanCard, { embedded: true, language, admin: imageStudio.admin, promptPlaceholder }) }),
          jsxs("div", { hidden: isHappyWan, children: [
            studioLayout && studioVideoTabs(jsx, language, href => href.startsWith("#") ? href : hrefFor(href), false, "#create"),
            jsxs("form", { className: "home-create-composer", onSubmit: submit, children: [
              jsxs(studioLayout ? "div" : React.Fragment, { ...(studioLayout ? { className: "home-create-composer-fields" } : {}), children: [
                studioLayout && jsxs("div", { className: "creator-source", children: [
                  jsxs("div", { className: "creator-upload-panel", children: [
                    studioUpload(jsx, jsxs, language, jsx("input", { ...fileField, disabled: busy, "aria-label": text("사진 올리기") }), { filename: photo?.name, disabled: busy }),
                    jsx("button", { type: "button", className: "home-create-secondary creator-image-link", disabled: busy,
                      onClick: () => { setCategory("image"); requestAnimationFrame(() => document.getElementById("home-create-title")?.focus({ preventScroll: true })); },
                      children: studioCopy(language, "이미지 생성") }),
                  ] }),
                  removePhoto, photoRequired,
                ] }),
                jsx("textarea", { id: "home-create-prompt", "aria-label": video.text("프롬프트"),
                  placeholder: studioLayout ? studioCopy(language, "이 이미지에서 생성된 동영상 콘텐츠를 설명하세요.") : promptPlaceholder,
                  "aria-describedby": studioLayout ? "home-prompt-count" : undefined,
                  value: prompt, onChange: event => setPrompt(event.target.value), rows: 5, required: true, maxLength: promptLimit, disabled: busy }),
                studioLayout && jsx("div", { id: "home-prompt-count", className: "creator-prompt-count", children: `${prompt.length}/${promptLimit}` }),
                !studioLayout && jsxs("div", { className: "home-create-attachment", children: [
                  jsx("input", { ...fileField, hidden: true }),
                  jsxs("button", { className: "home-create-secondary", type: "button", disabled: busy,
                    onClick: () => fileInput.current.click(), children: [icon("M12 5v14M5 12h14"), text("사진 올리기")] }),
                  photo && jsx("span", { children: photo.name }), removePhoto, photoRequired,
                ] }),
              ] }),
              jsxs("div", { className: "home-create-toolbar", children: [
                jsxs("div", { className: "home-create-settings", children: [
                  jsx("select", { "aria-label": video.text("영상 비율"), disabled: busy, value: video.ratio ?? defaultVideoRatio,
                    onChange: event => video.setRatio(event.target.value), children: Object.keys(studioVideoSizes).map(ratio => jsx("option", { children: ratio }, ratio)) }),
                  jsx("select", { "aria-label": text("해상도"), disabled: busy, value: resolution,
                    onChange: event => setSelectedResolution(event.target.value), children: homeVideoResolutions.map(size => jsx("option", { value: size, children: size.toUpperCase() }, size)) }),
                  jsx("select", { "aria-label": video.text("영상 길이"), disabled: busy, value: duration,
                    onChange: event => video.setDuration(Number(event.target.value)),
                    children: homeVideoDurations.map(length => jsx("option", { value: length, children: `${length}s` }, length)) }),
                  studioLayout && jsx("span", { className: "creator-options-summary", children: studioCopy(language, "1 출력") }),
                ] }),
                jsxs("div", { className: "home-create-submit", children: [
                  model && jsxs("span", { title: text("모델 기준 크레딧 · 무료 생성 횟수 별도"), children: [icon("M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z", 16), text("{count} 크레딧", { count: credits })] }),
                  jsxs("button", { type: "submit", className: "home-create-primary", disabled: !canSubmit,
                    children: [text(studioLayout ? "생성" : "보내기"), icon("M12 19V5m-6 6 6-6 6 6")] }),
                ] }),
              ] }),
            ] }),
            !studioLayout && videoFeedback,
          ] }),
        ] }),
        jsxs("div", { id: "home-create-panel-image", role: "tabpanel", "aria-labelledby": "home-create-tab-image", hidden: category !== "image", children: [
          !studioLayout && modelPicker(imageChoices, imageModel, setImageModel),
          jsx(SeedreamControls, { ...imageStudio, idPrefix: "home-create-seedream", language, focusOnOpen: false, open: category === "image" && imageModel === "seedream" }),
          jsx("div", { hidden: imageModel !== nanoBananaModel, children: jsx(NanoBananaCard, { embedded: true, language,
            admin: imageStudio.admin, canAnimate: imageStudio.canAnimate, onAnimate: onAnimateNano }) }),
        ] }),
        jsx(MediaPanel, { type: "audio", open: category === "audio", language,
          galleryTarget: audioGalleryTarget, galleryPortal: sidebar?.inline ? sidebar.portal : undefined }),
        jsx(MediaPanel, { type: "music", open: category === "music", language }),
        jsx(MediaPanel, { type: "avatar", open: category === "avatar", language }),
        jsxs("div", { id: "home-create-panel-model", role: "tabpanel", "aria-labelledby": "home-create-tab-model", hidden: category !== "model",
          className: "home-create-tool-panel", tabIndex: 0, children: [
            jsx("p", { children: text("기존 3D Previs에서 장면과 카메라 움직임을 설계해 보세요.") }),
            jsxs("a", { className: "home-create-primary", href: hrefFor("/previs/"), children: [text("3D Previs 열기"), icon("M5 12h14m-6-6 6 6-6 6")] }),
          ],
        }),
      ] }),
    ];

    const cards = [];
    const navbarToolEditors = [];
    for (const [id, label, description, href, path] of toolCards) {
      const item = cardMedia.present(id, { title: text(label), description: text(description) }, ({ title, description: summary, photo, video: clip, editor }) => {
        if (studioLayout) return editor;
        return jsxs("li", { children: [jsxs("a", { ...toolLink(href, linkLanguage, onRestyle),
          onPointerEnter: clip ? event => {
            if (event.pointerType === "mouse" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
              void event.currentTarget.querySelector("video")?.play().catch(() => {});
            }
          } : undefined,
          onPointerLeave: clip ? event => event.currentTarget.querySelector("video")?.pause() : undefined,
          children: [jsx("span", { className: "home-tool-card-media", children: clip ? jsx("video", {
            src: `${clip}#t=0.1`, muted: true, playsInline: true, preload: "metadata", "aria-hidden": true,
          }) : photo ? jsx("img", { src: photo, alt: "", loading: "lazy" }) : icon(path, 20) }),
          jsxs("div", { className: "home-tool-card-copy", children: [jsx("strong", { children: title }), jsx("span", { children: summary })] })],
        }), editor] }, id);
      });
      if (item) (studioLayout ? navbarToolEditors : cards).push(item);
    }
    const cardFeedback = cardMedia.feedbackFor(id => isHomeToolCardId(id) || (studioLayout && isHomePreviewSampleId(id)));
    const previews = studioLayout ? getHomeSamplePreviews(cardMedia, language, translated, false, true)
      .filter(preview => preview.video || preview.photo || preview.preloading || preview.editor) : [];
    const initialSamplePoster = previews.find(preview => preview.preloading)?.poster;
    const editedSample = previews.find(preview => preview.id === editSampleId && preview.editor);
    const mainSample = studioLayout ? cardMedia.homeMainSample() : {};
    const initial = studioLayout && !cardMedia.hidden(homeOpeningSampleId) ? homeOpeningSample : undefined;
    const sequence = useSampleSequence({ scope: "home", cards: previews, main: mainSample, initial, enabled: studioLayout, cycle: true, hold: sampleHover,
      moving: sampleMoving, blocked: busy || Boolean(fillComposer && result?.videoUrl) || cardMedia.sampleSaving || Boolean(editedSample) });

    React.useLayoutEffect(() => {
      if (!studioLayout || sidebar?.inline || location.hash || window.scrollY ||
        performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
      const sample = workspace.current?.querySelector(".home-create-sample");
      const navbar = document.querySelector(".home-navbar-shell");
      const top = sample?.getBoundingClientRect().top;
      if (top !== undefined && top > window.innerHeight / 2 && navbar) {
        window.scrollTo({ top: top - navbar.getBoundingClientRect().bottom, behavior: "instant" });
      }
    }, []);

    React.useLayoutEffect(() => {
      if (!studioLayout || !sidebar?.inline) return;
      const layout = workspace.current;
      const navbar = document.querySelector(".home-navbar-shell");
      const intro = layout.closest(".home-landing-studio")?.querySelector(".home-landing-intro");
      const fit = () => layout.style.setProperty("--home-workspace-available", `${Math.max(0, window.innerHeight - layout.getBoundingClientRect().top - window.scrollY)}px`);
      const observer = new ResizeObserver(fit);
      if (navbar) observer.observe(navbar);
      if (intro) observer.observe(intro);
      window.addEventListener("resize", fit);
      fit();
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", fit);
        layout.style.removeProperty("--home-workspace-available");
      };
    }, [studioLayout, sidebar?.inline]);

    React.useLayoutEffect(() => {
      if (editedSample && !sampleEditor.current.open) sampleEditor.current.showModal();
    }, [editedSample?.id]);

    return jsxs("section", { id: "create", className: "home-create-screen", tabIndex: -1, "data-inline-sidebar": sidebar?.inline || undefined, "aria-labelledby": "home-create-title", children: [
      studioLayout && sidebar?.target && sidebar.portal(jsxs("div", { className: "creator-sidebar-controls", children: [
        jsx("p", { className: "creator-sidebar-heading", children: video.text("모델 선택") }),
        jsx("div", { className: "creator-sidebar-models", role: "group", "aria-label": video.text("모델 선택"), children: sidebarModels }),
        jsx("p", { className: "creator-sidebar-heading", children: text("제작 기능") }),
        categoryTabs,
      ] }), sidebar.target),
      ...(studioLayout ? [jsxs("div", { className: "home-create-layout", ref: workspace, children: [
        sidebar?.inline && jsx("aside", { className: "home-create-sidebar home-sidebar-rail", ref: sidebar.attach, "data-sidebar-open": sidebar.open, children: sidebar.toggle }),
        jsxs("div", { className: "home-create-controls", "data-fill-composer": fillComposer || undefined, children: [
          ...controls,
          fillComposer && jsx("section", { className: "matched-workspace-feedback home-create-generation-preview",
            "aria-label": text("생성 결과 미리보기"), "data-loading": previewLoading || undefined, children: videoFeedback }),
        ] }),
        cardMedia.presentMainSample(({ photo: mainPhoto, video: mainClip, editor, onReady, onError }) => {
          const photo = onReady ? mainPhoto : sequence.active ? sequence.active.photo : initialSamplePoster;
          const clip = onReady ? mainClip : sequence.active?.video;
          const thumbnail = (preview, copy) => jsx(HomePreviewThumbnail, { preview, soundLabel: text("미리보기 소리"), copy,
            selected: !onReady && sequence.active?.id === preview.id,
            disabled: sequence.stopped || Boolean(onReady) || preview.preloading || !(preview.photo || preview.video),
            onSelect: () => sequence.select(preview) });
          const reel = (preview, copy) => jsxs("li", { "data-sample-id": preview.id, children: [thumbnail(preview, copy), preview.editor && jsx("button", {
            className: "home-sample-edit-button", type: "button", "aria-label": `${text("샘플 편집")}: ${preview.title}`, tabIndex: copy ? -1 : undefined,
            onClick: () => setEditSampleId(preview.id), children: text("샘플 편집"),
          })] }, preview.id);
          return jsxs("section", { ...sequence.props, className: "home-create-sample", "aria-labelledby": "home-create-sample-title", children: [
            jsxs("div", { className: "home-create-sample-frame matched-workspace-frame", "data-custom-sample": Boolean(photo || clip) || undefined, children: [
              clip ? jsx("video", {
                ...(onReady ? { muted: true, playsInline: true, preload: "metadata" } : sequence.video), src: clip,
                poster: onReady ? undefined : clip === homeOpeningSample.video ? "/hero-media/new-york-santa-poster.webp" : sequence.active?.poster,
                "aria-labelledby": "home-create-sample-title", onLoadedMetadata: onReady, ...(onReady && { onError }),
              }, onReady ? "sample-draft" : sequence.active.id) : photo && jsx("img", { src: photo, alt: text("샘플 동영상"), onLoad: onReady, onError }, photo),
              clip && !onReady && jsx("button", { className: "card-preview-sound", type: "button",
                "aria-label": text("미리보기 소리"), "aria-pressed": !sequence.muted, children: sequence.muted ? "🔇" : "🔊", onClick: sequence.toggleSound,
              }),
              jsx("h2", { className: "matched-workspace-label", id: "home-create-sample-title", hidden: !(photo || clip), children: text("샘플 동영상") }),
            ] }),
            jsx("div", { className: "home-sample-reels",
              onLoadCapture: fitHomeSampleThumbnail, onLoadedMetadataCapture: fitHomeSampleThumbnail,
              onPointerEnter: event => { if (event.pointerType === "mouse") setSampleHover(true); },
              onPointerLeave: event => { if (event.pointerType === "mouse") setSampleHover(false); },
              children: jsx(HomePreviewCarousel, {
              label: text("샘플 동영상"), previous: text("이전 샘플"), next: text("다음 샘플"),
              slideScope: previews.length > 3 ? "home" : undefined,
              selectedIndex: sequence.starting ? -1 : previews.findIndex(preview => !onReady && preview.id === sequence.active?.id),
              paused: sequence.stopped || Boolean(onReady),
              onMovingChange: setSampleMoving,
              renderArrow: direction => icon(direction < 0 ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6", 16),
              cards: previews.map(preview => reel(preview, false)),
              copies: previews.map(preview => reel(preview, true)),
            }) }),
            editedSample && jsxs("dialog", { ref: sampleEditor, className: "home-sample-editor", "aria-label": editedSample.title,
              onClose: () => setEditSampleId(null), children: [
                editedSample.editor,
                jsx("form", { method: "dialog", children: jsx("button", { type: "submit", children: text("닫기") }) }),
              ] }),
            (cardMedia.addPreviewSample || editor || navbarToolEditors.length > 0 || cardFeedback) && jsxs("details", {
              className: "home-sample-tools", children: [
                jsx("summary", { children: text("샘플 관리") }),
                jsxs("div", { className: "matched-workspace-extras", children: [
                  cardMedia.addPreviewSample && jsx("div", { className: "home-preview-add", children: cardMedia.addPreviewSample }),
                  editor, ...navbarToolEditors, cardFeedback,
                ] }),
              ],
            }),
          ] });
        }),
        sidebar?.inline && category === "audio" && jsx("div", { className: "toast-audio-wide", ref: setAudioGalleryTarget }),
      ] })] : [...controls, jsx("ul", { className: "home-create-tool-cards", "aria-label": text("제작 기능"), children: cards }), cardFeedback]),
    ] });
  }

  return { HomeLanding, HomeCreate, HomeCreateLink, HomeToolLinks, HomeSampleCards, getHomeSamplePreviews };
}
