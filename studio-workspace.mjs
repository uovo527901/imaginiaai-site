import { copyCatalog } from "./site-language.mjs";
import { landscapeSample } from "./landscape-sample.mjs";
import { sampleMediaId } from "./home-lower-card-config.mjs";

const copy = copyCatalog(`
닫기|Close|閉じる|关闭|Fermer
모델 선택|Model selection|モデル選択|选择模型|Choix du modèle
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
무료로 시작하기|Get started for free|無料で始める|免费开始|Commencer gratuitement
신규|New|新着|新增|Nouveau
샘플 동영상|Sample videos|サンプル動画|示例视频|Vidéos exemples
미리보기 소리|Preview sound|プレビューの音声|预览声音|Son de l’aperçu
샘플 미리보기|Sample preview|サンプルプレビュー|示例预览|Aperçu d’exemple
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
  play: "m9 5 12 7-12 7z",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2a16 16 0 0 1 0 20 16 16 0 0 1 0-20Z",
};

const videoSamples = [
  ["/hero-media/robot-battle.webp", "/hero-media/robot-battle.mp4", "Robot showdown"],
  ["/hero-media/highway-earthquake-sample.webp", "/hero-media/highway-earthquake.mp4", "Highway earthquake"],
  ["/hero-media/busan-tsunami-sample.webp", "/hero-media/busan-tsunami.mp4", "Busan tsunami"],
  ["/hero-media/helicopter-explosion-sample.webp", "/hero-media/helicopter-explosion.mp4", "Helicopter explosion"],
  ["/academy/media/coast.webp", null, "Coastal landscape"],
];
const modelLinks = [
  ["seedance-2.5", "Seedance 2.5", "/seedance/"],
  ["kling-4", "Kling Studio", "/kling/"],
  ["happywan-prime", "HappyWan Prime", "/#happywan-prime"],
  ["magi-2", "Magi-2", "/kling/?model=magi-2#model-select"],
  ["nano-banana-3", "Nano Banana 3", "/#nano-banana-3"],
];
const categoryLinks = [
  ["AI 동영상", "imageVideo", "/#create"],
  ["AI 오디오", "speech", "/studio/text-to-speech/"],
  ["3D Previs", "model", "/previs/"],
];
const imageSamples = {
  "ai-image": ["forest", "coast", "room", "coffee", "city"],
  "image-editor": ["sneaker", "bottle", "coffee", "room", "portrait"],
  "ai-avatar": ["portrait", "room", "coast", "forest", "city"],
  "ai-music": ["coffee", "room", "city", "coast", "forest"],
  "text-to-speech": ["room", "portrait", "coffee", "city", "forest"],
  "ai-ads": ["bottle", "sneaker", "camera", "coffee", "room"],
};

export function studioToolFromPath(path) {
  const match = /^\/studio(?:\/([^/]+))?\/?$/.exec(path);
  if (!match) return null;
  return Object.hasOwn(tools, match[1]) ? match[1] : "image-to-video";
}

export const studioPath = (tool = "image-to-video") => `/studio/${tool}/`;
export const studioLegacyMode = tool => tools[tool]?.[2] ?? "Image to Video";
export const studioCopy = (language, label) => copy(language, label);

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

export function studioUpload(jsx, jsxs, language, input, { video = false, filename, disabled } = {}) {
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
    }, children: [input, jsx("span", { className: "tool-studio-upload-icon", children: studioIcon(jsx, "upload", 22) }),
      jsx("span", { children: filename || hint }), jsx("small", { children: video ? "MP4 · MOV · WebM" : "JPG · PNG · WebP" })],
  });
}

export function createStudioWorkspace(React, jsx, jsxs) {
  function ImageToVideoSample({ photo, video, onReady, onError, label, title, soundLabel }) {
    const player = React.useRef(null);
    const playback = React.useRef(null);
    const [playing, setPlaying] = React.useState(false);
    const [manual, setManual] = React.useState(false);
    const [muted, setMuted] = React.useState(false);

    function play(quiet) {
      const media = player.current;
      if (!media) return;
      media.muted = quiet;
      setMuted(quiet);
      const attempt = media.play();
      playback.current = attempt;
      void attempt.catch(error => {
        if (playback.current === attempt && !quiet && error.name === "NotAllowedError") play(true);
      });
    }

    return jsxs("div", { className: "tool-studio-feature matched-workspace-frame card-preview-shell", "data-video-sample": !!video,
      onPointerEnter: event => { if (event.pointerType === "mouse" && !manual) play(muted); },
      onPointerLeave: event => {
        if (event.pointerType !== "mouse" || manual) return;
        playback.current = null;
        player.current?.pause();
      }, children: [
      video ? jsx("video", { ref: player, src: video, poster: photo, muted, playsInline: true, preload: "metadata", controls: manual,
        "aria-label": label, onLoadedMetadata: onReady, onError, onPlaying: () => setPlaying(true), onPause: () => setPlaying(false),
        onEnded: () => setPlaying(false), onVolumeChange: event => setMuted(event.currentTarget.muted),
      }) : photo && jsx("img", { src: photo, alt: label }),
      video && !playing && !manual && jsx("button", { className: "tool-studio-play", type: "button", "aria-label": label, onClick: () => {
        setManual(true);
        play(false);
      }, children: studioIcon(jsx, "play", 26) }),
      video && !manual && jsx("button", { className: "card-preview-sound", type: "button", "aria-label": soundLabel, "aria-pressed": !muted,
        onClick: () => play(!muted), children: muted ? "🔇" : "🔊",
      }),
      jsx("h2", { id: "tool-studio-sample-title", className: "matched-workspace-label", children: title }),
    ] });
  }

  return function StudioWorkspace({ tool, language, linkFor, sections, children, feedback, cardMedia, activeModel }) {
    const lipsync = tool === "ai-lipsync";
    const imageToVideo = tool === "image-to-video";
    const text = (label, values) => copy(language, label, values);
    const [title] = tools[tool];
    const samples = imageSamples[tool]?.map(name => [`/academy/media/${name}.webp`, null, ""]) ?? videoSamples;
    const mainId = sampleMediaId(tool, "main");
    const sampleIds = [mainId, ...samples.map((_, index) => sampleMediaId(tool, index + 1))]
      .filter(id => (imageToVideo && id === mainId) || !cardMedia.hidden(id));
    const addedThumbnailIds = imageToVideo ? cardMedia.imageToVideoThumbnailIds : [];
    const draftThumbnailId = imageToVideo ? cardMedia.imageToVideoDraftId : null;
    sampleIds.push(...addedThumbnailIds);
    const thumbnailIds = sampleIds.filter(id => id !== mainId);
    if (draftThumbnailId) thumbnailIds.push(draftThumbnailId);
    const extendedThumbnails = imageToVideo && thumbnailIds.length > samples.length;
    const thumbnailTrack = React.useRef(null);
    const [selectedId, setSelectedId] = React.useState(mainId);
    const [playing, setPlaying] = React.useState(false);
    const [openClip, setOpenClip] = React.useState(null);
    const clipDialog = React.useRef(null);
    const [sidebarOpen, setSidebarOpen] = React.useState(() => !matchMedia("(max-width: 590px)").matches);
    const sidebarId = React.useId();
    const sidebarLabel = text(sidebarOpen ? "사이드바 접기" : "사이드바 펼치기");
    const sampleId = sampleIds.includes(selectedId) ? selectedId : sampleIds[0];
    const sampleNumber = id => id === draftThumbnailId ? samples.length + addedThumbnailIds.length + 1
      : addedThumbnailIds.includes(id) ? samples.length + addedThumbnailIds.indexOf(id) + 1 : Number(id.split(":").at(-1));
    const sampleAt = id => id === mainId ? landscapeSample : samples[sampleNumber(id) - 1] ?? [];
    const sampleLabel = id => sampleAt(id)[2] || text("샘플 {count}", { count: sampleNumber(id) });
    const mediaFor = id => {
      const [defaultPhoto, defaultVideo] = sampleAt(id);
      const { photo, video } = cardMedia.content(id, {});
      return { poster: photo ?? (video ? undefined : defaultPhoto), video: video ?? (photo ? undefined : defaultVideo), uploadedVideo: video };
    };
    const featureId = sampleId && (sampleId === mainId || !mediaFor(sampleId).video) ? sampleId : sampleIds.find(id => id === mainId || !mediaFor(id).video);
    const { poster, video } = featureId ? mediaFor(featureId) : {};
    const previewTitle = imageSamples[tool] ? text("샘플 미리보기") : text("샘플 동영상");

    function revealDraft() {
      const track = thumbnailTrack.current;
      if (track) track.scrollLeft = track.scrollWidth;
    }

    React.useLayoutEffect(() => {
      if (draftThumbnailId) revealDraft();
    }, [draftThumbnailId]);

    function chooseSample(id) {
      if (!id) return;
      setPlaying(false);
      setSelectedId(id);
      const { video: clip } = mediaFor(id);
      if (clip && id !== mainId) {
        setOpenClip({ clip, label: sampleLabel(id) });
        if (!clipDialog.current.open) clipDialog.current.showModal();
      }
    }

    function stepSample(offset) {
      if (extendedThumbnails) {
        const track = thumbnailTrack.current;
        const [first, second] = track.children;
        track.scrollLeft += offset * (second.getBoundingClientRect().left - first.getBoundingClientRect().left);
        return;
      }
      const index = sampleIds.indexOf(sampleId);
      chooseSample(sampleIds[(index + offset + sampleIds.length) % sampleIds.length]);
    }

    const renderSample = render => imageToVideo ? cardMedia.presentImageToVideoSample({
      title: previewTitle, photo: landscapeSample[0], video: landscapeSample[1],
    }, render, () => chooseSample(mainId)) : render({});

    return jsxs("div", { className: "tool-studio", "data-tool": tool, "data-sidebar-open": sidebarOpen, children: [
      jsx("button", { className: "sidebar-toggle tool-studio-sidebar-toggle", type: "button", "aria-expanded": sidebarOpen,
        "aria-controls": sidebarId, "aria-label": sidebarLabel, title: sidebarLabel, onClick: () => setSidebarOpen(open => !open),
        children: studioIcon(jsx, sidebarOpen ? "back" : "next", 18),
      }),
      jsx("div", { className: "tool-studio-sidebar-slot", children: jsxs("aside", { className: "tool-studio-sidebar", id: sidebarId,
        inert: sidebarOpen ? undefined : "", children: [
        jsx("h2", { id: "tool-studio-nav-title", children: text("제작 도구") }),
        jsxs("nav", { "aria-labelledby": "tool-studio-nav-title", children: [
          ...categoryLinks.map(([label, icon, href]) => jsxs("a", { href: linkFor(href), className: "tool-studio-category", children: [studioIcon(jsx, icon),
            jsx("span", { className: "tool-studio-nav-label", children: text(label) }),
          ] }, label)),
          ...Object.entries(tools).filter(([id]) => id !== "ai-lipsync" || lipsync).map(([id, [label, icon]]) => jsxs("a", { href: linkFor(studioPath(id)), "aria-current": id === tool ? "page" : undefined, children: [studioIcon(jsx, icon),
            jsx("span", { className: "tool-studio-nav-label", children: text(label) }),
            id === "ai-music" && jsx("small", { children: text("신규") }),
          ] }, id)),
        ],
        }),
        jsx("nav", { className: "tool-studio-models", "aria-label": text("모델 선택"), children: modelLinks.map(([id, name, href]) =>
          jsx("a", { href: linkFor(href), lang: "en", "data-active-model": id === activeModel || undefined, children: name }, id)),
        }),
        jsx("nav", { className: "tool-studio-sections", "aria-label": sections.label,
          children: sections.links.map(([label, href]) => jsx("a", { href: linkFor(href), children: label }, href)),
        }),
        jsxs("a", { className: "tool-studio-agent", href: linkFor("/#create"), children: [studioIcon(jsx, "spark"), text("Agent로 만들기")] }),
      ] }) }),
      jsx("div", { className: "tool-studio-main", children: lipsync ? children : jsxs("div", { className: "matched-workspace", children: [
      jsxs("section", { className: "tool-studio-controls matched-workspace-controls", "data-docked": feedback ? "" : undefined,
        "aria-labelledby": "tool-studio-title", children: [
        jsx("h1", { id: "tool-studio-title", children: text(title) }),
        children,
      ] }),
      feedback && jsx("div", { className: "matched-workspace-feedback", children: feedback }),
      renderSample(mainSample => jsxs("section", { className: "tool-studio-preview matched-workspace-preview", "aria-labelledby": "tool-studio-sample-title", children: [
        imageToVideo && (selectedId === mainId || featureId === mainId || !featureId || mainSample.onReady)
          ? jsx(ImageToVideoSample, { ...mainSample, label: sampleLabel(mainId), title: previewTitle, soundLabel: text("미리보기 소리") }, mainSample.video ?? mainSample.photo ?? mainId)
          : featureId ? jsxs("div", { className: "tool-studio-feature matched-workspace-frame", "data-video-sample": !!video, children: [
          playing && video
            ? jsx("video", { src: video, poster, autoPlay: true, controls: true, playsInline: true, "aria-label": sampleLabel(featureId) }, video)
            : poster ? jsx("img", { src: poster, alt: sampleLabel(featureId) })
              : jsx("video", { src: `${video}#t=0.1`, muted: true, playsInline: true, preload: "metadata", "aria-hidden": true }),
          !playing && video && jsx("button", { className: "tool-studio-play", type: "button", "aria-label": sampleLabel(featureId), onClick: () => setPlaying(true),
            children: studioIcon(jsx, "play", 26) }),
          jsx("h2", { id: "tool-studio-sample-title", className: "matched-workspace-label", children: previewTitle }),
        ] }) : jsx("h2", { id: "tool-studio-sample-title", children: previewTitle }),
        jsxs("div", { className: "matched-workspace-extras", children: [
        imageToVideo ? mainSample.editor : cardMedia.present(mainId, { title: text("샘플 동영상") }, ({ editor }) => editor),
        thumbnailIds.length > 0 && jsxs("div", { className: "tool-studio-carousel", "aria-label": text("샘플 미리보기"), children: [
          jsx("button", { className: "tool-studio-arrow", type: "button", disabled: sampleIds.length < 2, "aria-label": text("이전 샘플"), onClick: () => stepSample(-1), children: studioIcon(jsx, "back", 18) }),
          jsx("div", { className: "tool-studio-thumbnails", ref: imageToVideo ? thumbnailTrack : undefined, "data-extended": extendedThumbnails || undefined, "data-admin": cardMedia.admin || undefined, children: thumbnailIds.map(id =>
            cardMedia.present(id, { title: sampleLabel(id) }, ({ editor }) => {
              const { poster: image, video: clip, uploadedVideo } = mediaFor(id);
              const thumbnail = jsxs("button", { type: "button", className: "tool-studio-thumbnail", "aria-label": sampleLabel(id), "aria-pressed": id === sampleId, disabled: id === draftThumbnailId,
                onClick: () => chooseSample(id), children: [uploadedVideo
                  ? jsx("video", { src: `${uploadedVideo}#t=0.1`, muted: true, playsInline: true, preload: "metadata", "aria-hidden": true })
                  : image && jsx("img", { src: image, alt: "" }), clip && studioIcon(jsx, "play", 13)],
              }, id);
              return editor ? jsxs("div", { children: [thumbnail, editor] }, id) : thumbnail;
            })),
          }),
          jsx("button", { className: "tool-studio-arrow", type: "button", disabled: sampleIds.length < 2, "aria-label": text("다음 샘플"), onClick: () => stepSample(1), children: studioIcon(jsx, "next", 18) }),
        ] }),
        imageToVideo && cardMedia.imageToVideoAddButton(revealDraft),
        cardMedia.feedbackFor(id => id.startsWith(`sample:${tool}:`)),
        ] }),
        jsxs("dialog", { className: "tool-studio-clip", ref: clipDialog, onClose: () => setOpenClip(null), "aria-label": openClip?.label ?? text("샘플 미리보기"), children: [
          openClip && jsx("video", { src: openClip.clip, autoPlay: true, controls: true, playsInline: true, "aria-label": openClip.label }, openClip.clip),
          jsx("form", { method: "dialog", children: jsx("button", { type: "submit", children: text("닫기") }) }),
        ] }),
      ] })),
      ] }) }),
    ] });
  };
}
