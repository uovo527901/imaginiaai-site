import { copyCatalog } from "./site-language.mjs";
import { createHomeToolCarousel } from "./home-tool-carousel.mjs";
import { landscapeSample } from "./landscape-sample.mjs";
import { sampleMediaId } from "./home-lower-card-config.mjs";
import { createSampleSequence } from "./sample-sequence.mjs";
import { createSampleThumbnailPlayback } from "./sample-thumbnail-playback.mjs";
import { createStudioSampleEditor, studioSampleEditText } from "./studio-sample-editor.mjs";

const copy = copyCatalog(`
닫기|Close|閉じる|关闭|Fermer
모델 선택|Model selection|モデル選択|选择模型|Choix du modèle
모델: {model}|Model: {model}|モデル: {model}|模型：{model}|Modèle : {model}
이미지를 동영상으로|Image to Video|画像から動画|图像转视频|Image en vidéo
시작 이미지|Start image|開始画像|起始图像|Image de départ
참조 이미지|Reference image|参照画像|参考图像|Image de référence
이미지 생성|Generate image|画像を生成|生成图像|Créer une image
이미지 입력 방식|Image input mode|画像入力モード|图像输入模式|Mode de saisie d’image
1 출력|1 output|出力1件|1 项输出|1 résultat
이 이미지에서 생성된 동영상 콘텐츠를 설명하세요.|Describe the video you want to create from this image.|この画像から作成したい動画を説明してください。|请描述您想用这张图片生成的视频。|Décrivez la vidéo à créer à partir de cette image.
레퍼런스로 영상 생성|Reference to Video|参照から動画|参考图生成视频|Référence en vidéo
텍스트를 동영상으로|Text to Video|テキストから動画|文本转视频|Texte en vidéo
AI 이미지|AI Image|AI画像|AI 图像|Image IA
AI 동영상|AI Video|AI動画|AI 视频|Vidéo IA
AI 오디오|AI Audio|AIオーディオ|AI 音频|Audio IA
3D 모델|3D Model|3Dモデル|3D 模型|Modèle 3D
AI 이미지 에디터|AI Image Editor|AI画像エディター|AI 图像编辑器|Éditeur d’images IA
AI 비디오 에디터|AI Video Editor|AI動画エディター|AI 视频编辑器|Éditeur vidéo IA
AI 아바타|AI Avatar|AIアバター|AI 虚拟形象|Avatar IA
AI 음악|AI Music|AI音楽|AI 音乐|Musique IA
텍스트 음성 변환|Text to Speech|テキスト読み上げ|文本转语音|Texte en voix
AI 광고|AI Ads|AI広告|AI 广告|Publicité IA
Agent로 만들기|Create with Agent|Agentで作成|用 Agent 创作|Créer avec Agent
탐색|Explore|探索|探索|Explorer
제작 도구|Creation tools|制作ツール|创作工具|Outils de création
사이드바 접기|Collapse sidebar|サイドバーを閉じる|收起侧边栏|Replier la barre latérale
사이드바 펼치기|Expand sidebar|サイドバーを開く|展开侧边栏|Déplier la barre latérale
모델 고르기|Choose a model|モデルを選ぶ|选择模型|Choisir un modèle
제작 기능|Creative tools|制作ツール|创作工具|Outils de création
전체 화면에서 열기|Open full screen|全画面で開く|全屏打开|Ouvrir en plein écran
샘플 동영상|Sample video|サンプル動画|示例视频|Vidéo d’exemple
미리보기 소리|Preview sound|プレビューの音声|预览声音|Son de l’aperçu
샘플 미리보기|Sample preview|サンプルプレビュー|示例预览|Aperçu d’exemple
나만의 AI 아바타 만들기|Create your own AI avatar|自分だけのAIアバターを作成|创建专属 AI 虚拟形象|Créez votre propre avatar IA
지금 생성|Create now|今すぐ作成|立即创建|Créer maintenant
쇼케이스|Showcase|ショーケース|作品展示|Vitrine
샘플 {count}|Sample {count}|サンプル {count}|示例 {count}|Exemple {count}
이전 샘플|Previous sample|前のサンプル|上一个示例|Exemple précédent
다음 샘플|Next sample|次のサンプル|下一个示例|Exemple suivant
프롬프트를 입력하세요|Enter a prompt|プロンプトを入力|输入提示词|Saisissez une consigne
클릭하거나 파일을 끌어다 업로드하세요|Click or drag a file to upload|クリックするかファイルをドロップ|点击或拖入文件|Cliquez ou déposez un fichier
클릭하거나 이미지를 끌어다 업로드하세요|Click or drag an image to upload|クリックするか画像をドロップ|点击或拖入图像|Cliquez ou déposez une image
이미지 모델|Image model|画像モデル|图像模型|Modèle d’image
광고 영상 가이드|Ad video guide|広告動画ガイド|广告视频指南|Guide de la vidéo publicitaire
생성|Generate|生成|生成|Générer
생성 중...|Generating...|生成中...|生成中...|Génération en cours…
생성한 동영상|Generated video|生成した動画|生成的视频|Vidéo générée
`, "ko");

const tools = {
  "image-to-video": ["이미지를 동영상으로", "imageVideo", "Image to Video"],
  "reference-to-video": ["레퍼런스로 영상 생성", "reference", "Character Studio"],
  "text-to-video": ["텍스트를 동영상으로", "textVideo", "Text to Video"],
  "ai-image": ["AI 이미지", "image"],
  "image-editor": ["AI 이미지 에디터", "editImage"],
  "video-editor": ["AI 비디오 에디터", "editVideo", "Video to Video"],
  "ai-avatar": ["AI 아바타", "avatar"],
  "ai-lipsync": ["AI Lipsync", "lipsync"],
  "ai-music": ["AI 음악", "music"],
  "text-to-speech": ["텍스트 음성 변환", "speech"],
  "ai-ads": ["AI 광고", "ads", "Image to Video"],
  "3d-previs": ["3D Previs", "model"],
};

const icons = {
  lipsync: "M3 12s4-5 7-4l2 1 2-1c3-1 7 4 7 4s-4 5-9 5-9-5-9-5Zm0 0h18",
  spark: "m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z M19 2v4m-2-2h4",
  explore: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  imageVideo: "M3 5h18v14H3z M9 8l6 4-6 4z",
  reference: "M4 4h13v13H4z M8 20h12V8 M6 15l4-4 3 3 2-2",
  textVideo: "M3 5h18v14H3z M7 9h10m-5 0v6m-2 0h4",
  image: "M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5m-5-9h.01",
  editImage: "M12 4H4v16h16v-8 M11 13l1-4 6-6 3 3-6 6z",
  editVideo: "M4 6h16v12H4z M4 10h16m-12 0 3-4m3 4 3-4 M9 13v3l4-1.5z",
  avatar: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 8 0 0 1 16 0",
  music: "M9 17V5l11-2v12 M9 17a3 2 0 1 1-6 0 3 2 0 1 1 6 0 M20 15a3 2 0 1 1-6 0 3 2 0 1 1 6 0",
  speech: "M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4",
  model: "M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9",
  ads: "M3 11v3h4l7 4V7l-7 4H3z M7 14l2 5h3l-2-4 M17 10l3-2m-3 8 3 2",
  upload: "M14 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5M3 16l5-5 4 4 3-3 3 3m-2 4h6m-3-3v6M8 8h.01",
  back: "m15 18-6-6 6-6",
  next: "m9 18 6-6-6-6",
  check: "m5 12 4 4L19 6",
  play: "m9 5 12 7-12 7z",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2a16 16 0 0 1 0 20 16 16 0 0 1 0-20Z",
};

const modelLinks = [
  ["seedance-2.5", "Seedance 2.5", "/seedance/"],
  ["kling-4", "Kling Studio", "/kling/"],
  ["happywan-prime", "HappyWan Prime", "/#happywan-prime"],
  ["magi-2", "Magi-2", "/kling/?model=magi-2#model-select"],
  ["nano-banana-3", "Nano Banana 3", "/#nano-banana-3"],
];
const categoryLinks = [
  ["ai-image", "AI 이미지", "image"],
  ["ai-video", "AI 동영상", "imageVideo"],
  ["text-to-speech", "AI 오디오", "speech"],
  ["ai-music", "AI 음악", "music"],
  ["ai-avatar", "AI 아바타", "avatar"],
  ["ai-lipsync", "AI Lipsync", "lipsync"],
  ["3d-previs", "3D Previs", "model"],
];

const videoExamples = [
  ["/hero-media/robot-battle.webp", "/hero-media/robot-battle.mp4", "Robot showdown"],
  ["/hero-media/highway-earthquake-sample.webp", "/hero-media/highway-earthquake.mp4", "Highway earthquake"],
  ["/hero-media/busan-tsunami-sample.webp", "/hero-media/busan-tsunami.mp4", "Busan tsunami"],
  ["/hero-media/helicopter-explosion-sample.webp", "/hero-media/helicopter-explosion.mp4", "Helicopter explosion"],
  ["/academy/media/coast.webp", null, "Coastal landscape"],
];
const imageExamples = {
  "ai-image": ["forest", "coast", "room", "coffee", "city"],
  "text-to-speech": ["room", "portrait", "coffee", "city", "forest"],
  "ai-music": ["coffee", "room", "city", "coast", "forest"],
  "ai-avatar": ["portrait", "room", "coast", "forest", "city"],
};

export const studioHasOwnExamples = tool => tool === "image-to-video" || Object.hasOwn(imageExamples, tool);
export const studioUsesSplitWorkspace = tool => tool === "ai-image" || tool === "image-to-video" || tool === "text-to-speech" || tool === "ai-music";

function studioExamples(tool, language, cardMedia) {
  const defaults = imageExamples[tool]?.map(name => [`/academy/media/${name}.webp`]) ?? videoExamples;
  const media = (id, [poster, clip, label] = [], fallbackTitle) => {
    if (cardMedia.hidden(id)) return studioUsesSplitWorkspace(tool) && cardMedia.admin && !id.endsWith(":main")
      ? { id, title: label ?? fallbackTitle, empty: true } : null;
    const { title, photo, video } = cardMedia.content(id, {});
    return { id, title: (tool === "ai-avatar" ? title : undefined) ?? label ?? fallbackTitle, photo: photo ?? (video ? undefined : poster), video: video ?? (photo ? undefined : clip), poster };
  };
  const cards = defaults.map((example, index) => media(sampleMediaId(tool, index + 1), example,
    copy(language, "샘플 {count}", { count: index + 1 })));
  if (tool === "image-to-video") cards.push(...cardMedia.imageToVideoThumbnailIds.map((id, index) => media(id, undefined,
    copy(language, "샘플 {count}", { count: defaults.length + index + 1 }))));
  const main = media(sampleMediaId(tool, "main"), tool === "ai-avatar" ? undefined : landscapeSample);
  return { main: (tool === "ai-avatar" && !main?.photo && !main?.video ? null : main) ?? cards.find(card => card?.photo && !card.video) ?? {},
    cards: cards.filter(Boolean) };
}

export function studioToolFromPath(path) {
  if (/^\/previs\/?$/.test(path)) return "3d-previs";
  const match = /^\/studio(?:\/([^/]+))?\/?$/.exec(path);
  if (!match) return null;
  if (match[1] === "ai-audio") return "text-to-speech";
  return Object.hasOwn(tools, match[1]) ? match[1] : "image-to-video";
}

export const studioPath = (tool = "image-to-video") => tool === "3d-previs" ? "/previs/" : `/studio/${tool}/`;
export const studioLegacyMode = tool => tools[tool]?.[2] ?? "Image to Video";
export const studioCopy = (language, label, values) => copy(language, label, values);

export function readStudioModel(tool) {
  try { return sessionStorage.getItem(`toast-studio-model:${tool}`); } catch { return null; }
}

export function saveStudioModel(tool, model) {
  try { sessionStorage.setItem(`toast-studio-model:${tool}`, model); } catch {}
}

export function studioVideoTabs(jsx, language, linkFor, isReference, startHref = studioPath()) {
  return jsx("nav", { className: "creator-input-tabs", "aria-label": copy(language, "이미지 입력 방식"),
    children: [[startHref, "시작 이미지", !isReference], [studioPath("reference-to-video"), "참조 이미지", isReference]]
      .map(([href, label, active]) => jsx("a", { href: linkFor(href), "aria-current": active ? "page" : undefined, children: copy(language, label) }, label)),
  });
}

export function studioIcon(jsx, name, size = 19) {
  return jsx("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.65,
    strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: jsx("path", { d: icons[name] }) });
}

export function studioUpload(jsx, jsxs, language, input, { video = false, filename, disabled, preview } = {}) {
  const hint = copy(language, video ? "클릭하거나 파일을 끌어다 업로드하세요" : "클릭하거나 이미지를 끌어다 업로드하세요");
  return jsxs("label", { className: "tool-studio-upload", "data-disabled": !!disabled,
    onDragOver: event => {
      event.preventDefault();
      if (!disabled) event.currentTarget.dataset.dragging = "true";
    },
    onDragLeave: event => { delete event.currentTarget.dataset.dragging; },
    onDrop: event => {
      event.preventDefault();
      delete event.currentTarget.dataset.dragging;
      const field = event.currentTarget.querySelector("input[type=file]");
      if (disabled || !field || field.matches(":disabled") || !event.dataTransfer.files.length) return;
      const transfer = new DataTransfer();
      const files = [...event.dataTransfer.files];
      for (const file of field.multiple ? files : files.slice(0, 1)) transfer.items.add(file);
      field.files = transfer.files;
      field.dispatchEvent(new Event("change", { bubbles: true }));
    }, children: [input, preview ? jsx("img", { className: "studio-avatar-upload-preview", src: preview, alt: "" }) :
      jsx("span", { className: "tool-studio-upload-icon", children: studioIcon(jsx, "upload", 22) }),
      jsx("span", { children: filename || hint }), jsx("small", { children: video ? "MP4 · MOV · WebM" : "JPG · PNG · WebP" })],
  });
}

export function createStudioWorkspace(React, jsx, jsxs, createPortal) {
  const useSampleSequence = createSampleSequence(React);
  const PlayingSampleThumbnail = createSampleThumbnailPlayback(React, jsx, jsxs);
  const SampleCarousel = createHomeToolCarousel(React, jsx, jsxs, {
    className: "home-preview-carousel", trackClassName: "home-preview-strip", arrowClassName: "home-preview-arrow", visibleCards: 4, verticalWheel: false,
  });
  const StudioSampleCarousel = createHomeToolCarousel(React, jsx, jsxs, {
    className: "home-preview-carousel", trackClassName: "home-preview-strip", arrowClassName: "home-preview-arrow", visibleCards: 3, verticalWheel: false,
  });
  const StudioSampleEditor = createStudioSampleEditor(React, jsx, jsxs);
  const AvatarCarousel = createHomeToolCarousel(React, jsx, jsxs, {
    className: "home-preview-carousel studio-avatar-carousel", trackClassName: "home-preview-strip", arrowClassName: "home-preview-arrow", verticalWheel: false,
  });
  let audibleSample;

  function muteSample(media) {
    if (!media) return;
    media.muted = true;
    if (audibleSample === media) audibleSample = undefined;
  }

  function useSamplePlayback(source, soundLabel, thumbnail = false, sequence, paused = false) {
    const player = React.useRef(null);
    const playback = React.useRef(null);
    const pointerType = React.useRef(null);
    const [muted, setMuted] = React.useState(true);

    function play(quiet) {
      const media = player.current;
      if (!media || sequence?.stopped || paused) return;
      if (quiet) muteSample(media);
      else {
        if (audibleSample !== media) muteSample(audibleSample);
        audibleSample = media;
        media.muted = false;
      }
      const attempt = media.play();
      playback.current = attempt;
      void attempt.catch(() => {
        if (playback.current !== attempt || player.current !== media) return;
        muteSample(media);
        void media.play().catch(() => {});
      });
    }

    React.useLayoutEffect(() => {
      const media = player.current;
      if (!source || !media || sequence) return;
      if (paused) { playback.current = null; muteSample(media); media.pause(); return; }
      muteSample(media);
      setMuted(true);
      const observer = thumbnail && new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          if (media.paused) play(audibleSample !== media);
        } else {
          playback.current = null;
          muteSample(media);
          media.pause();
        }
      });
      if (observer) observer.observe(media);
      else play(true);
      return () => {
        playback.current = null;
        if (observer) observer.disconnect();
        muteSample(media);
      };
    }, [source, thumbnail, Boolean(sequence), paused]);

    React.useEffect(() => {
      if (!sequence) return;
      const media = player.current;
      return () => { if (media) { playback.current = null; media.pause(); muteSample(media); } };
    }, [source, Boolean(sequence), sequence?.stopped]);

    function toggleSound() {
      if (player.current) play(!player.current.muted);
    }

    function toggleOnTouch(event) {
      const pointer = event.nativeEvent.pointerType || pointerType.current;
      pointerType.current = null;
      if (!source || !event.detail || (pointer !== "touch" && pointer !== "pen")) return false;
      toggleSound();
      return true;
    }

    return {
      frame: {
        onPointerEnter: event => {
          if (event.pointerType !== "mouse") return;
          event.currentTarget.setAttribute("data-sample-hover", "");
          play(false);
        },
        onPointerLeave: event => {
          if (event.pointerType !== "mouse") return;
          event.currentTarget.removeAttribute("data-sample-hover");
          muteSample(player.current);
          if (sequence && player.current) { playback.current = null; player.current.pause(); player.current.currentTime = 0; }
        },
        onPointerDown: event => { pointerType.current = event.pointerType; },
      },
      video: { ref: player, src: source, autoPlay: !thumbnail && !paused, muted, loop: true, playsInline: true, preload: thumbnail ? "metadata" : "auto",
        onVolumeChange: event => setMuted(event.currentTarget.muted) },
      sound: source && jsx("button", { className: "card-preview-sound", type: "button", "aria-label": soundLabel, tabIndex: sequence?.copy ? -1 : undefined,
        "aria-pressed": !muted, onClick: event => { event.stopPropagation(); toggleSound(); }, children: muted ? "🔇" : "🔊" }),
      toggleOnTouch,
    };
  }

  function SampleThumbnail({ photo, video, videoPoster, preloading, soundLabel, label, selected, disabled, onSelect, sequence }) {
    const source = !preloading && video;
    const playback = useSamplePlayback(source, soundLabel, true, sequence);
    return jsxs("div", { className: "card-preview-shell", ...playback.frame, children: [
      jsx("button", { className: "home-preview-thumbnail", type: "button", "aria-label": label, "aria-pressed": selected, disabled,
        tabIndex: sequence?.copy ? -1 : undefined,
        onClick: event => { if (sequence || !playback.toggleOnTouch(event)) onSelect(); },
        children: photo ? jsx("img", { src: photo, alt: "" }) : source && jsx("video", { ...playback.video, poster: videoPoster, "aria-hidden": true }),
      }),
      playback.sound,
    ] });
  }

  function SampleDraft({ draft }) {
    return draft.video ? jsx("video", { src: draft.video, muted: true, playsInline: true, autoPlay: true, loop: true, className: "studio-sample-draft" })
      : jsx("img", { src: draft.photo, alt: "", className: "studio-sample-draft" });
  }

  function ImageToVideoSample({ photo, video, label, title, soundLabel, sequence, paused, draft }) {
    const playback = useSamplePlayback(sequence ? undefined : video, soundLabel, false, undefined, paused);
    return jsxs("div", { className: "home-create-sample-frame tool-studio-feature matched-workspace-frame card-preview-shell", "data-video-sample": !!video,
      ...(sequence ? { onPointerEnter: event => event.currentTarget.setAttribute("data-sample-hover", ""),
        onPointerLeave: event => { if (event.pointerType === "mouse") event.currentTarget.removeAttribute("data-sample-hover"); } }
        : { ...playback.frame, onClick: playback.toggleOnTouch }), children: [
      video ? jsx("video", { ...(sequence ? { ...sequence.video, src: video } : playback.video), poster: photo, "aria-label": label }, sequence?.active?.id) : photo && jsx("img", { src: photo, alt: label }),
      !paused && (sequence && video ? jsx("button", { className: "card-preview-sound", type: "button", "aria-label": soundLabel,
        "aria-pressed": !sequence.muted, onClick: sequence.toggleSound, children: sequence.muted ? "🔇" : "🔊" }) : playback.sound),
      draft && jsx(SampleDraft, { draft }),
      jsx("h2", { id: "tool-studio-sample-title", className: "matched-workspace-label", children: title }),
    ] });
  }

  return function StudioWorkspace({ tool, language, linkFor, sidebar, children, feedback, activeModel, modelName, selectModel, samples, exampleMedia, result, submitRef, resultRef }) {
    const text = label => copy(language, label);
    const [title] = tools[tool];
    const split = studioUsesSplitWorkspace(tool);
    const avatar = tool === "ai-avatar";
    const hasPanes = split || avatar;
    const [selectedId, setSelectedId] = React.useState(null);
    const [openClip, setOpenClip] = React.useState(null);
    const [editRequest, setEditRequest] = React.useState(null);
    const [editorHost, setEditorHost] = React.useState(null);
    const [draft, setDraft] = React.useState(null);
    const [moving, setMoving] = React.useState(false);
    const clipDialog = React.useRef(null);
    const samplePanelRef = React.useRef(null);
    const preview = exampleMedia ? studioExamples(tool, language, exampleMedia) : samples;
    const studioSamples = split && Boolean(exampleMedia);
    const editor = studioSamples && exampleMedia.studioSampleEditor;
    const editedSample = editor && editRequest?.tool === tool && preview.cards.find(sample => sample.id === editRequest.id);
    const rotates = Boolean(exampleMedia && !avatar && preview.cards.some(card => card.video));
    const slides = rotates || Boolean(exampleMedia && !avatar && preview.main?.video);
    const sequence = useSampleSequence({ scope: tool, cards: preview?.cards ?? [], main: preview?.main, enabled: rotates,
      blocked: Boolean(result) || exampleMedia?.sampleSaving || Boolean(editedSample), watchResult: hasPanes, moving });
    const attachSamplePanel = React.useCallback(node => {
      samplePanelRef.current = node;
      sequence.props.ref.current = node;
    }, [sequence.props.ref]);
    const selectedSample = preview?.cards.find(sample => sample.id === selectedId);
    const featured = (rotates && sequence.active) || (selectedSample?.photo && (!exampleMedia || !selectedSample.video) ? selectedSample : preview?.main);
    const previewTitle = text(exampleMedia && imageExamples[tool] ? "샘플 미리보기" : "샘플 동영상");
    const editText = label => studioSampleEditText(language, label);

    function closeSampleEditor() {
      editorHost?.querySelector(".studio-sample-edit-button")?.focus({ preventScroll: true });
      setEditorHost(null);
      setEditRequest(null);
      setDraft(null);
    }

    React.useLayoutEffect(() => {
      if (!editedSample || moving) return;
      const track = samplePanelRef.current?.querySelector(".home-preview-strip");
      if (!track) return;
      const bounds = track.getBoundingClientRect();
      const card = [...track.children].find(node => {
        if (node.dataset.sampleId !== editedSample.id) return false;
        const rect = node.getBoundingClientRect();
        return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
      });
      if (!card) return;
      setEditorHost(card);
      const clone = card.hasAttribute("data-sample-copy");
      if (clone) card.removeAttribute("aria-hidden");
      return () => { if (clone) card.setAttribute("aria-hidden", "true"); };
    }, [editedSample?.id, moving, preview?.cards.length]);

    React.useEffect(() => {
      if (editRequest && !editedSample) closeSampleEditor();
    }, [editRequest, Boolean(editedSample)]);

    function chooseSample({ id, title, video }) {
      setSelectedId(id === selectedId && !video ? null : id);
      if (video) {
        muteSample(audibleSample);
        setOpenClip({ clip: video, label: title });
        if (!clipDialog.current.open) clipDialog.current.showModal();
      }
    }

    const category = ["image-to-video", "reference-to-video", "text-to-video", "video-editor", "ai-ads"].includes(tool) ? "ai-video"
      : tool === "image-editor" ? "ai-image" : tool;
    const toolLink = ([id, label, icon]) => jsxs("a", { href: linkFor(studioPath(id)),
      "aria-current": id === category ? "page" : undefined,
      children: [studioIcon(jsx, icon, 16), jsx("span", { children: text(label) })],
    }, id);

    const panel = jsxs("div", { id: "home-navbar-panel", className: "home-navbar-panel", ref: sidebar.panelRef, "data-studio-split-nav": split ? "" : undefined,
      "data-menu-open": sidebar.open, inert: !sidebar.open || undefined, onClick: event => {
        if (event.target.closest("a[href]")) sidebar.close();
      }, children: [
        jsxs("div", { className: "creator-sidebar-controls", children: [
          jsx("h2", { id: "tool-studio-model-title", className: "creator-sidebar-heading", children: text("모델 고르기") }),
          jsx("nav", { className: "creator-sidebar-models studio-sidebar-models", "aria-labelledby": "tool-studio-model-title", children: modelLinks.map(([id, name, href]) =>
            jsxs("a", { href: linkFor(href), lang: "en", "data-active-model": id === activeModel || undefined,
              "data-model-indicator": modelName && id === activeModel || undefined,
              "aria-current": modelName && id === activeModel ? "true" : undefined,
              onClick: selectModel ? event => {
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                if (selectModel(id)) event.preventDefault();
              } : undefined,
              children: [split ? jsx("span", { children: name }) : name,
                modelName && id === activeModel && studioIcon(jsx, "check", 14), studioIcon(jsx, "next", 14)] }, id)) }),
          jsx("h2", { id: "tool-studio-nav-title", className: "creator-sidebar-heading", children: text("제작 기능") }),
          jsx("nav", { className: "home-create-tabs studio-sidebar-tools", "aria-labelledby": "tool-studio-nav-title", children: categoryLinks.map(toolLink) }),
        ] }),
        jsx("nav", { className: "home-navbar-menu text-[#9AAFC8]", "aria-label": sidebar.sectionsLabel,
          children: sidebar.sections.map(([icon, label, href]) => jsxs("a", { href: linkFor(href), children: [icon, jsx("span", { children: label })] }, href)) }),
      ] });

    const avatarThumbnail = (sample, key = sample.id) => jsx("li", { children: jsx(SampleThumbnail, {
      ...sample, soundLabel: text("미리보기 소리"), label: sample.title ?? previewTitle, selected: sample.id === selectedId,
      ...(sample.video ? { photo: undefined, videoPoster: sample.photo } : {}),
      disabled: !(sample.photo || sample.video), onSelect: () => chooseSample(sample),
    }) }, key);
    const thumbnail = (sample, copy) => jsxs("li", { "data-sample-id": studioSamples ? sample.id : undefined, children: [slides && sample.video ? jsx(PlayingSampleThumbnail, {
      id: sample.id, source: !sample.preloading && sample.video, poster: sample.photo ?? sample.poster,
      label: sample.title, soundLabel: text("미리보기 소리"), selected: sample.id === sequence.active?.id,
      disabled: sequence.stopped || sample.preloading, copy, onSelect: () => sequence.select(sample),
    }) : sample.empty ? jsx("div", { className: "home-preview-thumbnail studio-sample-empty", children: editText("빈 샘플") }) : jsx(SampleThumbnail, {
      ...sample, soundLabel: text("미리보기 소리"), label: sample.title, selected: sample.id === (rotates ? sequence.active?.id : selectedId),
      ...(exampleMedia && sample.video ? { photo: undefined, videoPoster: sample.photo } : {}),
      sequence: rotates || copy ? { stopped: sequence.stopped, copy } : undefined,
      disabled: (rotates && sequence.stopped) || Boolean(editedSample) || sample.preloading || !(sample.photo || sample.video),
      onSelect: () => rotates ? sequence.select(sample) : chooseSample(sample),
    }), editor && jsx("button", { className: "studio-sample-edit-button", type: "button", tabIndex: copy ? -1 : undefined, disabled: !editor.enabled || Boolean(editedSample),
      "aria-label": `${editText("샘플 편집")}: ${sample.title}`, onClick: event => {
        event.stopPropagation();
        setEditRequest({ tool, id: sample.id });
      }, children: editText("샘플 편집") }),
    ] }, sample.id);
    const samplePanel = preview && jsxs("section", { ...(studioSamples ? { ref: attachSamplePanel, "data-studio-sample-cards": "" } : rotates ? sequence.props : {}), className: exampleMedia ? "tool-studio-examples" : "home-create-sample", "aria-labelledby": "tool-studio-sample-title", children: [
          avatar ? jsxs(React.Fragment, { children: [
            jsxs("div", { className: "studio-avatar-hero", children: [
              jsx("p", { children: text("나만의 AI 아바타 만들기") }),
              jsx("button", { type: "button", onClick: event => {
                const upload = event.currentTarget.closest(".studio-split-panes").querySelector(".tool-studio-upload input[type=file]");
                if (upload && !upload.disabled) { upload.focus(); upload.click(); }
              }, children: text("지금 생성") }),
            ] }),
            jsx("h2", { id: "tool-studio-sample-title", className: "studio-avatar-showcase-title", children: text("쇼케이스") }),
            jsx(AvatarCarousel, {
              cards: [...(featured?.id ? [avatarThumbnail(featured, "featured")] : []),
                ...preview.cards.filter(sample => sample.id !== preview.main?.id).map(sample =>
                  avatarThumbnail(sample.id === featured?.id && preview.main?.id ? preview.main : sample, sample.id))],
              label: previewTitle, previous: text("이전 샘플"), next: text("다음 샘플"),
              renderArrow: direction => studioIcon(jsx, direction < 0 ? "back" : "next", 18),
            }),
            preview.cards.length > 0 && jsx("ul", { className: "studio-avatar-grid", "aria-label": previewTitle,
              children: preview.cards.map(sample => avatarThumbnail(sample)) }),
          ] }) : jsx(ImageToVideoSample, { photo: featured.photo, video: featured.video, label: exampleMedia ? featured.title ?? previewTitle : selectedSample?.photo ? selectedSample.title : previewTitle,
            title: previewTitle, soundLabel: text("미리보기 소리"), sequence: rotates ? sequence : undefined, paused: Boolean(editedSample),
            draft: editedSample && featured.id === editedSample.id ? draft : null }),
          !avatar && preview.cards.length > 0 && jsx(studioSamples ? StudioSampleCarousel : SampleCarousel, {
            ...(studioSamples ? { stepped: true, autoStep: slides, pinnedIndex: preview.cards.indexOf(editedSample), onMovingChange: setMoving } : {}),
            ...((studioSamples ? preview.cards.length > 3 : slides) ? { slideScope: tool, paused: sequence.stopped, copies: preview.cards.map(sample => thumbnail(sample, true)) } : {}),
            cards: preview.cards.map(sample => thumbnail(sample, false)),
            label: text("샘플 미리보기"), previous: text("이전 샘플"), next: text("다음 샘플"),
            renderArrow: direction => studioIcon(jsx, direction < 0 ? "back" : "next", 18),
          }),
          editedSample && editorHost && createPortal(jsxs(React.Fragment, { children: [
            draft && jsx(SampleDraft, { draft }),
            jsx(StudioSampleEditor, { tool, sample: editedSample, language, editor, onDraft: setDraft, onClose: closeSampleEditor }),
          ] }), editorHost),
          jsxs("dialog", { className: "tool-studio-clip", ref: clipDialog, onClose: () => setOpenClip(null), "aria-label": openClip?.label ?? text("샘플 미리보기"), children: [
            openClip && jsx("video", { src: openClip.clip, autoPlay: true, controls: true, playsInline: true, "aria-label": openClip.label }, openClip.clip),
            jsx("form", { method: "dialog", children: jsx("button", { type: "submit", children: text("닫기") }) }),
          ] }),
    ] });
    const heading = modelName ? jsxs("h1", { id: "tool-studio-title", className: "studio-model-heading", children: [
      jsx("span", { children: text(title) }),
      jsx("span", { className: "studio-model-badge", children: copy(language, "모델: {model}", { model: modelName }) }),
    ] }) : jsx("h1", { id: "tool-studio-title", children: text(title) });
    const controls = jsxs("section", { className: "home-create-controls tool-studio-controls", "aria-labelledby": "tool-studio-title", children: hasPanes ? [
      heading,
      jsxs("div", { className: "studio-split-scroll", children: [children, feedback] }),
      jsx("div", { className: "studio-split-submit", ref: submitRef }),
    ] : [heading, children, feedback] });

    return jsx("div", { id: "create", className: "home-create-screen", "data-inline-sidebar": sidebar.inline || undefined,
      children: jsxs("div", { className: "home-create-layout tool-studio", "data-tool": tool, "data-studio-examples": exampleMedia ? "" : undefined,
        "data-studio-split": hasPanes ? "" : undefined, children: [
      sidebar.inline ? jsxs("aside", { className: "home-create-sidebar home-sidebar-rail", "data-sidebar-open": sidebar.open,
        children: [sidebar.toggle, panel] }) : sidebar.drawer ? sidebar.portal(panel, sidebar.drawer) : null,
      hasPanes ? jsxs("div", { className: "studio-split-panes", children: [
        controls,
        jsxs("div", { className: "studio-split-display", children: [
          jsx("div", { className: "studio-split-output", ref: resultRef, children: result }),
          samplePanel,
        ] }),
      ] }) : controls,
      !hasPanes && samplePanel,
    ] }) });
  };
}
