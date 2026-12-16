import { copyCatalog } from "./site-language.mjs";

const copy = copyCatalog(`
이미지를 동영상으로|Image to Video|画像から動画|图像转视频|Image en vidéo
레퍼런스로 영상 생성|Reference to Video|参照から動画|参考图生成视频|Référence en vidéo
텍스트를 동영상으로|Text to Video|テキストから動画|文本转视频|Texte en vidéo
AI 이미지|AI Image|AI画像|AI 图像|Image IA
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
샘플 미리보기|Sample preview|サンプルプレビュー|示例预览|Aperçu d’exemple
샘플 {count}|Sample {count}|サンプル {count}|示例 {count}|Exemple {count}
이전 샘플|Previous sample|前のサンプル|上一个示例|Exemple précédent
다음 샘플|Next sample|次のサンプル|下一个示例|Exemple suivant
프롬프트를 입력하세요|Enter a prompt|プロンプトを入力|输入提示词|Saisissez une consigne
클릭하거나 파일을 끌어다 업로드하세요|Click or drag a file to upload|クリックするかファイルをドロップ|点击或拖入文件|Cliquez ou déposez un fichier
클릭하거나 이미지를 끌어다 업로드하세요|Click or drag an image to upload|クリックするか画像をドロップ|点击或拖入图像|Cliquez ou déposez une image
사진을 올리고 스타일을 선택하세요|Upload a photo and choose a style|写真をアップロードしてスタイルを選択|上传照片并选择风格|Importez une photo et choisissez un style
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
  "ai-music": ["AI 음악", "music"],
  "text-to-speech": ["텍스트 음성 변환", "speech"],
  "ai-ads": ["AI 광고", "ads", "Image to Video"],
};

const icons = {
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
  return function StudioWorkspace({ tool, language, linkFor, prompt, onPrompt, children }) {
    const text = (label, values) => copy(language, label, values);
    const [title] = tools[tool];
    const samples = imageSamples[tool]?.map(name => [`/academy/media/${name}.webp`, null, ""]) ?? videoSamples;
    const [sampleIndex, setSampleIndex] = React.useState(0);
    const [playing, setPlaying] = React.useState(false);
    const [canSubmit, setCanSubmit] = React.useState(false);
    const [sidebarOpen, setSidebarOpen] = React.useState(true);
    const sidebarId = React.useId();
    const sidebarLabel = text(sidebarOpen ? "사이드바 접기" : "사이드바 펼치기");
    const center = React.useRef(null);
    const [poster, video, sampleName] = samples[sampleIndex];

    React.useEffect(() => {
      const element = center.current;
      const update = () => {
        const button = element.querySelector("form button[type=submit]");
        setCanSubmit(!!button && !button.matches(":disabled"));
      };
      const observer = new MutationObserver(update);
      observer.observe(element, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled"] });
      update();
      return () => observer.disconnect();
    }, []);

    function chooseSample(index) {
      setPlaying(false);
      setSampleIndex((index + samples.length) % samples.length);
    }

    return jsxs("div", { className: "tool-studio", "data-sidebar-open": sidebarOpen, children: [
      jsx("button", { className: "sidebar-toggle tool-studio-sidebar-toggle", type: "button", "aria-expanded": sidebarOpen,
        "aria-controls": sidebarId, "aria-label": sidebarLabel, title: sidebarLabel, onClick: () => setSidebarOpen(open => !open),
        children: studioIcon(jsx, sidebarOpen ? "back" : "next", 18),
      }),
      jsx("div", { className: "tool-studio-sidebar-slot", children: jsxs("aside", { className: "tool-studio-sidebar", id: sidebarId,
        inert: sidebarOpen ? undefined : "", children: [
        jsxs("a", { className: "tool-studio-agent", href: linkFor("/#create"), children: [studioIcon(jsx, "spark"), text("Agent로 만들기")] }),
        jsxs("a", { className: "tool-studio-explore", href: linkFor("/#gallery"), children: [studioIcon(jsx, "explore"), text("탐색")] }),
        jsx("h2", { id: "tool-studio-nav-title", children: text("제작 도구") }),
        jsx("nav", { "aria-labelledby": "tool-studio-nav-title", children: Object.entries(tools).map(([id, [label, icon]]) =>
          jsxs("a", { href: linkFor(studioPath(id)), "aria-current": id === tool ? "page" : undefined, children: [studioIcon(jsx, icon),
            jsx("span", { className: "tool-studio-nav-label", children: text(label) }),
            id === "image-editor" && jsx("small", { className: "tool-studio-model-badge", lang: "en", children: "Nano Banana" }),
            id === "ai-music" && jsx("small", { children: text("신규") }),
          ] }, id)),
        }),
      ] }) }),
      jsxs("section", { className: "tool-studio-controls", ref: center, "aria-labelledby": "tool-studio-title", children: [
        jsx("h1", { id: "tool-studio-title", children: text(title) }),
        children,
      ] }),
      jsxs("section", { className: "tool-studio-preview", "aria-labelledby": "tool-studio-sample-title", children: [
        jsx("h2", { id: "tool-studio-sample-title", children: imageSamples[tool] ? text("샘플 미리보기") : text("샘플 동영상") }),
        jsxs("div", { className: "tool-studio-stage", "data-playing": playing && !!video, children: [
          jsxs("div", { className: "tool-studio-feature", children: [
            playing && video
              ? jsx("video", { src: video, poster, autoPlay: true, controls: true, playsInline: true, "aria-label": sampleName })
              : jsx("img", { src: poster, alt: sampleName || text("샘플 {count}", { count: sampleIndex + 1 }) }),
            !playing && video && jsx("button", { className: "tool-studio-play", type: "button", "aria-label": sampleName, onClick: () => setPlaying(true),
              children: studioIcon(jsx, "play", 26) }),
          ] }),
          jsxs("form", { className: "tool-studio-quick", onSubmit: event => {
            event.preventDefault();
            center.current.querySelector("form button[type=submit]")?.click();
          }, children: [
            studioIcon(jsx, "spark", 18),
            jsx("input", { "aria-label": text(onPrompt ? "프롬프트를 입력하세요" : "사진을 올리고 스타일을 선택하세요"),
              placeholder: text(onPrompt ? "프롬프트를 입력하세요" : "사진을 올리고 스타일을 선택하세요"), value: prompt ?? "",
              maxLength: 1000, readOnly: !onPrompt, onChange: onPrompt ? event => onPrompt(event.target.value) : undefined }),
            jsx("button", { type: "submit", className: "tool-studio-primary", disabled: !canSubmit, children: "Create" }),
          ] }),
        ] }),
        jsxs("div", { className: "tool-studio-carousel", "aria-label": text("샘플 미리보기"), children: [
          jsx("button", { className: "tool-studio-arrow", type: "button", "aria-label": text("이전 샘플"), onClick: () => chooseSample(sampleIndex - 1), children: studioIcon(jsx, "back", 18) }),
          jsx("div", { className: "tool-studio-thumbnails", children: samples.map(([image, clip, name], index) =>
            jsxs("button", { type: "button", "aria-label": name || text("샘플 {count}", { count: index + 1 }), "aria-pressed": index === sampleIndex,
              onClick: () => chooseSample(index), children: [jsx("img", { src: image, alt: "" }), clip && studioIcon(jsx, "play", 13)],
            }, image)),
          }),
          jsx("button", { className: "tool-studio-arrow", type: "button", "aria-label": text("다음 샘플"), onClick: () => chooseSample(sampleIndex + 1), children: studioIcon(jsx, "next", 18) }),
        ] }),
      ] }),
    ] });
  };
}
