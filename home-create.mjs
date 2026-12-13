import { defaultVideoDuration, defaultVideoRatio, studioVideoDurations, studioVideoModels, studioVideoSizes } from "./kling/models.mjs";
import { happyWanCardId } from "./happywan-prime-studio.mjs";
import { nanoBananaCardId } from "./nano-banana-studio.mjs";
import { copyCatalog, siteLanguageUrl } from "./site-language.mjs";

const copy = copyCatalog(`
상상이 영화가 되다|Imagination becomes cinema|想像が映画になる|让想象成为电影|L’imagination devient cinéma
지금 만들기|Create now|今すぐ作成|立即创作|Créer maintenant
AI 이미지|AI Image|AI画像|AI 图像|Image IA
AI 동영상|AI Video|AI動画|AI 视频|Vidéo IA
AI 오디오|AI Audio|AIオーディオ|AI 音频|Audio IA
AI 음악|AI Music|AI音楽|AI 音乐|Musique IA
AI 아바타|AI Avatar|AIアバター|AI 虚拟形象|Avatar IA
3D 모델|3D Model|3Dモデル|3D 模型|Modèle 3D
캔버스|Canvas|キャンバス|画布|Canvas
제작 기능|Creative tools|制作ツール|创作工具|Outils de création
홈으로|Back to home|ホームへ|返回首页|Retour à l’accueil
상상하는 무엇이든 만들어 보세요|Create anything you imagine|想像したものを何でも作ろう|创造你能想象的一切|Créez tout ce que vous imaginez
생성|Generate|生成|生成|Générer
생성 유형|Generation type|生成タイプ|生成类型|Type de création
준비 중|Coming soon|準備中|即将推出|Bientôt disponible
만들고 싶은 장면을 설명해 주세요.|Describe the scene you want to create.|作りたいシーンを説明してください。|描述你想创作的场景。|Décrivez la scène que vous voulez créer.
해상도|Resolution|解像度|分辨率|Résolution
{count} 크레딧|{count} credits|{count}クレジット|{count} 积分|{count} crédits
모델 기준 크레딧 · 무료 생성 횟수 별도|Model credit estimate · Free attempts tracked separately|モデルのクレジット目安・無料生成回数は別|模型积分估算 · 免费次数单独计算|Estimation des crédits du modèle · Essais gratuits décomptés séparément
보내기|Send|送信|发送|Envoyer
생성한 동영상|Generated video|生成した動画|生成的视频|Vidéo générée
3D Previs 열기|Open 3D Previs|3D Previsを開く|打开 3D Previs|Ouvrir 3D Previs
기존 3D Previs에서 장면과 카메라 움직임을 설계해 보세요.|Plan your scene and camera motion in the existing 3D Previs.|既存の3D Previsでシーンとカメラの動きを設計しましょう。|在现有的 3D Previs 中设计场景和镜头运动。|Préparez votre scène et les mouvements de caméra dans 3D Previs.
`, "ko");

const cards = [
  ["Seedance 2.5", "/hero-media/robot-battle.webp", "/seedance/"],
  ["Kling Studio", "/academy/media/city.webp", "/kling/"],
  ["HappyWan Prime", "/academy/media/room.webp", `#${happyWanCardId}`],
  ["Magi-2", "/academy/media/coast.webp", "/kling/?model=magi-2#model-select"],
  ["Nano Banana 3", "/academy/media/portrait.webp", `#${nanoBananaCardId}`],
  ["Gallery", "/academy/media/hills.webp", "#gallery"],
  ["Academy", "/academy/media/camera.webp", "/academy/"],
];

const categories = [
  ["image", "AI 이미지", "M3 5h18v14H3z M3 15l5-5 6 6 3-3 4 4 M16 9h.01"],
  ["video", "AI 동영상", "M3 5h18v14H3z M10 9l5 3-5 3z"],
  ["audio", "AI 오디오", "M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4"],
  ["music", "AI 음악", "M9 17V6l11-2v11 M9 17a3 2 0 1 1-6 0 3 2 0 1 1 6 0 M20 15a3 2 0 1 1-6 0 3 2 0 1 1 6 0"],
  ["avatar", "AI 아바타", "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1"],
  ["model", "3D 모델", "M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9"],
];
const availableCategories = ["image", "video", "model"];

export function createHomeScreens(React, jsx, jsxs, SeedreamControls) {
  function icon(path, size = 18) {
    return jsx("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
      strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, children: jsx("path", { d: path }) });
  }

  const getText = (language, translated) => (label, values) => translated?.[label] ?? copy(language, label, values);

  function HomeLanding({ sectionRef, language, linkLanguage, translated }) {
    const text = getText(language, translated);
    return jsxs("section", { className: "home-landing", ref: sectionRef, "aria-labelledby": "home-landing-title", children: [
      jsxs("div", { className: "home-landing-intro", children: [
        jsxs("h1", { id: "home-landing-title", lang: "en", children: [
          jsx("span", { className: "home-landing-logo", "aria-hidden": true, children:
            jsx("img", { src: "/toast-ai-home-logo.svg?v=5", width: 108, height: 28, alt: "" }),
          }),
          jsx("span", { children: "TOAST AI" }),
        ] }),
        jsx("p", { children: text("상상이 영화가 되다") }),
        jsxs("div", { className: "home-landing-actions", children: [
          jsxs("a", { className: "home-create-primary", href: "#create", children: [text("지금 만들기"), icon("M5 12h14m-6-6 6 6-6 6")] }),
          jsxs("a", { className: "home-create-secondary", href: "#create", children: [icon(categories[1][2]), text("AI 동영상")] }),
        ] }),
      ] }),
      jsx("ul", { className: "home-landing-cards", "aria-label": text("제작 기능"), children: cards.map(([label, image, destination]) => {
        const inPage = destination.startsWith("#");
        return jsx("li", { children: jsxs("a", {
          href: inPage ? destination : siteLanguageUrl(destination, linkLanguage),
          onClick: inPage ? () => {
            const target = document.getElementById(destination.slice(1));
            if (target instanceof HTMLDetailsElement) target.open = true;
          } : undefined,
          children: [
            jsx("img", { src: image, alt: "", decoding: "async" }),
            jsx("h2", { lang: "en", children: label }),
          ],
        }) }, label);
      }) }),
    ] });
  }

  function HomeCreate({ active, headingRef, language, translated, video, imageStudio, previsHref }) {
    const text = getText(language, translated);
    const [prompt, setPrompt] = React.useState("");
    const [category, setCategory] = React.useState("video");
    const model = studioVideoModels.find(option => option.id === video.model);
    const resolution = model?.settings.resolution;
    const durations = model?.durations ?? studioVideoDurations;

    React.useEffect(() => {
      if (!active) setCategory("video");
    }, [active]);

    function navigateCategories(event) {
      const index = availableCategories.indexOf(category);
      const last = availableCategories.length - 1;
      const nextIndex = { ArrowLeft: (index + last) % (last + 1), ArrowRight: (index + 1) % (last + 1), Home: 0, End: last }[event.key];
      if (nextIndex === undefined) return;
      event.preventDefault();
      const next = availableCategories[nextIndex];
      setCategory(next);
      event.currentTarget.querySelector(`#home-create-tab-${next}`).focus();
    }

    function submit(event) {
      event.preventDefault();
      if (!prompt.trim() || !video.canGenerate || video.busy) return;
      video.generate(prompt.trim());
    }

    return jsxs("section", { id: "create", className: "home-create-screen", hidden: !active, "aria-labelledby": "home-create-title", children: [
      jsxs("a", { className: "home-create-back", href: "#top", children: [icon("M19 12H5m6-6-6 6 6 6"), text("홈으로")] }),
      jsxs("div", { className: "home-create-inner", children: [
        jsx("h1", { id: "home-create-title", ref: headingRef, tabIndex: -1, children: text("상상하는 무엇이든 만들어 보세요") }),
        jsxs("div", { className: "home-create-workspace", children: [
          jsxs("div", { className: "home-create-switch", role: "group", "aria-label": text("제작 기능"), children: [
            jsx("span", { children: text("생성") }),
            jsxs("button", { type: "button", disabled: true, children: [text("캔버스"), jsx("small", { children: text("준비 중") })] }),
          ] }),
          jsx("div", { className: "home-create-tabs", role: "tablist", "aria-label": text("생성 유형"), onKeyDown: navigateCategories,
            children: categories.map(([type, label, path]) => {
              const ready = availableCategories.includes(type);
              return jsxs("button", { id: `home-create-tab-${type}`, type: "button", role: "tab", tabIndex: category === type ? 0 : -1,
                disabled: !ready,
                "aria-selected": category === type, "aria-controls": ready ? `home-create-panel-${type}` : undefined,
                onClick: () => setCategory(type), children: [icon(path), text(label), !ready && jsx("small", { children: text("준비 중") })],
              }, type);
            }) }),
          jsxs("div", { id: "home-create-panel-video", role: "tabpanel", "aria-labelledby": "home-create-tab-video", hidden: category !== "video", children: [
            jsxs("form", { className: "home-create-composer", onSubmit: submit, children: [
              jsx("textarea", { id: "home-create-prompt", "aria-label": video.text("프롬프트"), placeholder: text("만들고 싶은 장면을 설명해 주세요."),
                value: prompt, onChange: event => setPrompt(event.target.value), rows: 5, required: true, maxLength: 1500, disabled: video.busy }),
              jsxs("div", { className: "home-create-toolbar", children: [
                jsxs("div", { className: "home-create-settings", children: [
                  jsx("select", { "aria-label": video.text("모델 선택"), disabled: video.busy, value: video.model, onChange: event => video.setModel(event.target.value),
                    children: video.models.map(option => jsx("option", { value: option.id, children: option.name }, option.id)) }),
                  jsx("select", { "aria-label": video.text("영상 비율"), disabled: video.busy, value: video.ratio ?? defaultVideoRatio,
                    onChange: event => video.setRatio(event.target.value), children: Object.keys(studioVideoSizes).map(ratio => jsx("option", { children: ratio }, ratio)) }),
                  resolution && jsx("span", { "aria-label": `${text("해상도")} ${resolution.toUpperCase()}`, children: resolution.toUpperCase() }),
                  jsx("select", { "aria-label": video.text("영상 길이"), disabled: video.busy, value: video.duration ?? defaultVideoDuration,
                    onChange: event => video.setDuration(Number(event.target.value)), children: durations.map(duration => jsx("option", { value: duration, children: `${duration}s` }, duration)) }),
                ] }),
                jsxs("div", { className: "home-create-submit", children: [
                  model && jsxs("span", { title: text("모델 기준 크레딧 · 무료 생성 횟수 별도"), children: [icon("M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z", 16), text("{count} 크레딧", { count: model.credits })] }),
                  jsxs("button", { type: "submit", className: "home-create-primary", disabled: !prompt.trim() || video.busy || !video.canGenerate,
                    children: [text("보내기"), icon("M12 19V5m-6 6 6-6 6 6")] }),
                ] }),
              ] }),
            ] }),
            jsxs("div", { className: "home-create-status", children: [
              jsx("p", { role: "status", children: video.status || video.accessMessage }),
              video.loginHref && jsx("a", { href: video.loginHref, children: video.text("관리자 로그인") }),
              video.error && jsx("p", { role: "alert", children: video.error }),
            ] }),
            active && category === "video" && video.result?.videoUrl && jsxs("div", { className: "home-create-result", children: [
              jsx("h2", { children: text("생성한 동영상") }),
              jsx("video", { src: video.result.videoUrl, controls: true, playsInline: true, preload: "metadata", "aria-label": text("생성한 동영상") }),
              jsx("button", { type: "button", className: "home-create-secondary", onClick: video.download, children: video.downloadLabel }),
            ] }),
          ] }),
          jsx("div", { id: "home-create-panel-image", role: "tabpanel", "aria-labelledby": "home-create-tab-image", hidden: category !== "image",
            children: jsx(SeedreamControls, { ...imageStudio, idPrefix: "home-create-seedream", language, open: active && category === "image" }) }),
          jsxs("div", { id: "home-create-panel-model", role: "tabpanel", "aria-labelledby": "home-create-tab-model", hidden: category !== "model",
            className: "home-create-previs", children: [
              jsx("p", { children: text("기존 3D Previs에서 장면과 카메라 움직임을 설계해 보세요.") }),
              jsxs("a", { className: "home-create-primary", href: previsHref, children: [text("3D Previs 열기"), icon("M5 12h14m-6-6 6 6-6 6")] }),
            ] }),
        ] }),
      ] }),
    ] });
  }

  return { HomeLanding, HomeCreate };
}
