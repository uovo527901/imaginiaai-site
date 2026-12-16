import { readCardCopy } from "./academy/card-copy.mjs";
import { academyVideoUrl, getAcademyVideoState } from "./academy/video-dialogs.mjs";
import { bindCardVideoPreview } from "./card-video-preview.mjs";
import { builtInWorks, showcaseEndpoint, showcasePhotoCards, showcasePhotoLimit, showcaseSessionEvent, showcaseTitleLimit } from "./home-academy-config.mjs";
import { copyCatalog, siteLanguageUrl } from "./site-language.mjs";
import { watchVideoAccess } from "./video-studio.mjs";
import { addCardMedia, cardMediaAccept, cardMediaText, cardMediaUrl, isCardMedia, isCardVideo, isCardVideoKey } from "./card-media-upload.mjs";

export { showcaseSessionEvent };

const photoCardIds = new Set(showcasePhotoCards.map(card => card.id));

const text = copyCatalog(`
아카데미 작품|Academy Showcase|アカデミー作品|学院作品|Vitrine de l’Académie
우리의 작품들을 만나보세요|Discover our work.|私たちの作品をご覧ください。|欣赏我们的作品。|Découvrez nos créations.
로봇의 결전|Robot Showdown|ロボットの決戦|机器人决战|Le duel des robots
네온이 켜진 거리|A Street Lit by Neon|ネオンが灯る街|霓虹点亮的街道|Une rue éclairée au néon
바꾸기|Edit|編集|编辑|Modifier
사진올리기|Upload photo|写真をアップロード|上传照片|Importer une photo
저장|Save|保存|保存|Enregistrer
삭제|Delete|削除|删除|Supprimer
제목|Title|タイトル|标题|Titre
{title} 편집|Edit {title}|{title}を編集|编辑{title}|Modifier {title}
{title} 복원|Restore {title}|{title}を復元|恢复{title}|Restaurer {title}
홈 전시에서 {title} 카드를 삭제할까요?|Remove {title} from the homepage showcase?|ホームの展示から{title}を削除しますか？|从主页展示中删除{title}？|Retirer {title} de la vitrine d’accueil ?
저장했습니다.|Changes saved.|保存しました。|已保存。|Modifications enregistrées.
카드를 삭제했습니다.|Card removed.|カードを削除しました。|卡片已删除。|Carte retirée.
카드를 복원했습니다.|Card restored.|カードを復元しました。|卡片已恢复。|Carte restaurée.
변경을 저장하지 못했습니다. 다시 시도해 주세요.|Could not save your changes. Try again.|変更を保存できませんでした。もう一度お試しください。|无法保存修改，请重试。|Impossible d’enregistrer vos modifications. Réessayez.
전시 편집 정보를 불러오지 못했습니다. 페이지를 새로고침해 주세요.|Could not load showcase settings. Refresh the page.|展示設定を読み込めませんでした。ページを再読み込みしてください。|无法加载展示设置，请刷新页面。|Impossible de charger les réglages de la vitrine. Actualisez la page.
10MB 이하의 JPEG, PNG 또는 WebP 사진을 선택해 주세요.|Choose a JPEG, PNG, or WebP photo up to 10 MB.|10MB以下のJPEG、PNG、WebP写真を選んでください。|请选择不超过 10 MB 的 JPEG、PNG 或 WebP 照片。|Choisissez une photo JPEG, PNG ou WebP de 10 Mo maximum.
사진을 열 수 없습니다. 다른 사진을 선택해 주세요.|Could not open the photo. Choose another one.|写真を開けませんでした。別の写真を選んでください。|无法打开照片，请选择其他照片。|Impossible d’ouvrir la photo. Choisissez-en une autre.
`, "ko");

function showcaseWorks(savedCards, overrides, failedPhotos) {
  const savedById = new Map(savedCards.map(card => [card.id, card]));
  const added = savedCards.filter(card => card.inspirationSlot != null)
    .sort((first, second) => first.inspirationSlot - second.inspirationSlot);
  const cards = new Map(builtInWorks.map(card => [card.id, { ...card, ...savedById.get(card.id) }]));
  for (const card of added) if (!cards.has(card.id)) cards.set(card.id, card);

  const visible = [];
  for (const card of cards.values()) {
    const override = overrides.get(card.id);
    if (override?.hidden) continue;
    const media = cardMediaUrl(showcaseEndpoint, override?.photo);
    const customVideo = isCardVideoKey(override?.photo) ? media : undefined;
    const customPhoto = customVideo ? undefined : media;
    const videoPhoto = card.videoId && academyVideoUrl(card.videoId, "poster");
    const poster = [customPhoto, videoPhoto, card.image].find(photo => photo && !failedPhotos.has(photo));
    const videoId = card.videoId ?? savedById.get(card.workId)?.videoId;
    const videoUrl = customVideo ?? (videoId ? academyVideoUrl(videoId, "video") : card.videoUrl);
    if (poster || customVideo) visible.push({ ...card, customTitle: override?.title, poster, videoUrl, customVideo });
  }

  const photos = visible.filter(card => photoCardIds.has(card.id));
  const regular = visible.filter(card => !photoCardIds.has(card.id));
  const edited = card => Boolean(overrides.get(card.id)?.title || overrides.get(card.id)?.photo);
  const published = [...regular.filter(card => card.videoId), ...regular.filter(card => !card.videoId && edited(card))];
  const spring = published.find(card => readCardCopy(card, "ko").title.trim() === "봄날");
  const unfeatured = regular.filter(card => !card.videoId && !edited(card));
  const isInspiration = card => card.id.startsWith("inspiration-");
  const fillers = published.length ? [...unfeatured.filter(isInspiration), ...unfeatured.filter(card => !isInspiration(card))] : unfeatured;
  const usedPhotos = new Set([...published, ...photos].map(card => card.poster));
  const uniqueFillers = fillers.filter(card => {
    if (usedPhotos.has(card.poster)) return false;
    usedPhotos.add(card.poster);
    return true;
  });
  const uniqueIds = new Set(uniqueFillers.map(card => card.id));
  const otherWorks = [...published.filter(card => card !== spring), ...uniqueFillers, ...fillers.filter(card => !uniqueIds.has(card.id))];
  const earlierCount = spring ? 3 : 4;
  return [...otherWorks.slice(0, earlierCount), ...(spring ? [spring] : []), ...photos, ...otherWorks.slice(earlierCount)].slice(0, 6);
}

export function createHomeAcademyShowcase({ useEffect, useRef, useState }, jsx, jsxs) {
  function WorkCard({ card, title, destination, language, admin, enabled, change, reportPhoto, translate }) {
    const [editing, setEditing] = useState(false);
    const [titleDraft, setTitleDraft] = useState(null);
    const [photo, setPhoto] = useState(null);
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState("");
    const titleInput = useRef(null);
    const fileInput = useRef(null);
    const link = useRef(null);
    const clip = preview ? preview.video : card.customVideo;
    const playback = clip ?? card.videoUrl;
    useEffect(() => bindCardVideoPreview(link.current, link.current.firstElementChild, playback, language), [playback, language]);

    useEffect(() => {
      if (!photo) {
        setPreview(null);
        return;
      }
      const url = URL.createObjectURL(photo);
      setPreview(isCardVideo(photo) ? { video: url } : { image: url });
      return () => URL.revokeObjectURL(url);
    }, [photo]);

    useEffect(() => {
      if (editing) titleInput.current?.focus();
    }, [editing]);

    const changedTitle = titleDraft !== null && titleDraft.trim() !== title;
    const canSave = enabled && (Boolean(photo) || changedTitle) && (!changedTitle || Boolean(titleDraft.trim()));

    async function save(event) {
      event.preventDefault();
      if (!canSave) return;
      setError("");
      const saved = await change("save", card.id, async data => {
        if (changedTitle) data.set("title", titleDraft.trim());
        if (!photo) return true;
        return addCardMedia(data, photo, showcasePhotoLimit).then(() => true).catch(() => {
          setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
          return false;
        });
      });
      if (saved) {
        setTitleDraft(null);
        setPhoto(null);
        setEditing(false);
      }
    }

    function selectPhoto(event) {
      const selected = event.target.files[0];
      event.target.value = "";
      if (!selected) return;
      if (!isCardMedia(selected)) {
        setError("JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(4MB 이하)을 선택해 주세요.");
        return;
      }
      setError("");
      setPhoto(selected);
    }

    const poster = preview?.image ?? card.poster;
    const workLink = jsxs("a", { ref: link, className: "home-academy-work", href: destination, children: [
      jsx("div", { className: "home-academy-poster", "data-academy-card-media": "", children:
        clip ? jsx("video", { src: `${clip}#t=0.1`, muted: true, playsInline: true, preload: "metadata", "aria-hidden": true }) : jsx("img", { src: poster, alt: "", loading: "lazy", decoding: "async", draggable: false,
          style: card.position ? { objectPosition: card.position } : undefined,
          onError: () => {
            if (preview) {
              setPhoto(null);
              setError("사진을 열 수 없습니다. 다른 사진을 선택해 주세요.");
            } else reportPhoto(poster);
          },
        }, poster),
      }),
      jsxs("div", { className: "home-academy-caption", children: [
        jsx("h3", { title, children: title }),
        jsx("span", { "aria-hidden": true, children: "↗" }),
      ] }),
    ] });
    return jsxs("li", { children: [
      playback ? jsx("div", { className: "card-preview-shell", children: workLink }) : workLink,
      admin && jsxs("form", { className: "home-academy-edit", "aria-label": translate("{title} 편집", { title }), onSubmit: save, children: [
        editing && jsxs("label", { children: [translate("제목"), jsx("input", { type: "text", ref: titleInput,
          required: true, maxLength: showcaseTitleLimit, value: titleDraft ?? title, disabled: !enabled,
          onChange: event => setTitleDraft(event.target.value),
        })] }),
        jsx("input", { type: "file", ref: fileInput, accept: cardMediaAccept, hidden: true, onChange: selectPhoto }),
        jsxs("div", { className: "home-academy-edit-buttons", children: [
          jsx("button", { type: "button", disabled: !enabled, "aria-expanded": editing, onClick: () => setEditing(!editing), children: translate("바꾸기") }),
          jsx("button", { type: "button", disabled: !enabled, onClick: () => fileInput.current.click(), children: cardMediaText(language, "이미지 또는 영상 올리기") }),
          jsx("button", { type: "submit", disabled: !canSave, children: translate("저장") }),
          jsx("button", { type: "button", disabled: !enabled, onClick: () => {
            if (window.confirm(translate("홈 전시에서 {title} 카드를 삭제할까요?", { title }))) void change("delete", card.id);
          }, children: translate("삭제") }),
        ] }),
        error && jsx("p", { role: "alert", children: cardMediaText(language, translate(error)) }),
      ] }),
    ] });
  }

  return function HomeAcademyShowcase({ language, linkLanguage, signedIn }) {
    const [saved, setSaved] = useState([]);
    const [overrides, setOverrides] = useState(new Map());
    const [failedPhotos, setFailedPhotos] = useState(new Set());
    const [loadState, setLoadState] = useState("loading");
    const [sessionVerified, setAdmin] = useState(false);
    const admin = signedIn && sessionVerified;
    const sessionRequest = useRef(0);
    const needsSessionCheck = useRef(false);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState("");
    const translate = (phrase, values) => text(language, phrase, values);
    const titleFor = card => card.customTitle ?? (photoCardIds.has(card.id) ? translate(card.title) : readCardCopy(card, language).title);

    useEffect(() => {
      async function refreshSession() {
        const request = ++sessionRequest.current;
        const verified = await fetch(`${showcaseEndpoint}?session`, { cache: "no-store", signal: AbortSignal.timeout(8000) })
          .then(async response => response.ok && (await response.json()).isAdmin === true).catch(() => false);
        if (request !== sessionRequest.current) return;
        needsSessionCheck.current = verified;
        setAdmin(verified);
      }
      void refreshSession();
      const stopWatching = watchVideoAccess(refreshSession, () => needsSessionCheck.current);
      window.addEventListener(showcaseSessionEvent, refreshSession);
      return () => {
        sessionRequest.current++;
        stopWatching();
        window.removeEventListener(showcaseSessionEvent, refreshSession);
      };
    }, []);

    useEffect(() => {
      let active = true;
      const controller = new AbortController();
      const settings = fetch(showcaseEndpoint, { signal: controller.signal }).then(async response => {
        if (!response.ok) throw new Error();
        const { overrides } = await response.json();
        return new Map(overrides.map(card => [card.id, card]));
      }).catch(() => null);
      const source = getAcademyVideoState().then(({ cards }) => Array.isArray(cards) ? cards : []).catch(() => []);
      Promise.all([source, settings]).then(([cards, settings]) => {
        if (!active) return;
        setSaved(cards);
        if (settings) setOverrides(settings);
        setLoadState(settings ? "ready" : "failed");
      });
      return () => { active = false; controller.abort(); };
    }, []);

    async function change(action, id, fill) {
      if (!admin || busy || loadState !== "ready") return false;
      setBusy(true);
      setStatus("");
      try {
        const data = new FormData();
        data.set("action", action);
        data.set("id", id);
        if (fill && !await fill(data)) return false;
        const response = await fetch(showcaseEndpoint, { method: "PUT", body: data });
        if (response.status === 401) {
          sessionRequest.current++;
          needsSessionCheck.current = false;
          setAdmin(false);
        }
        if (!response.ok) throw new Error();
        const { card } = await response.json();
        setOverrides(previous => new Map(previous).set(card.id, card));
        setStatus({ save: "저장했습니다.", delete: "카드를 삭제했습니다.", restore: "카드를 복원했습니다." }[action]);
        return true;
      } catch {
        setStatus("변경을 저장하지 못했습니다. 다시 시도해 주세요.");
        return false;
      } finally {
        setBusy(false);
      }
    }

    const works = loadState === "loading" ? [] : showcaseWorks(saved, overrides, failedPhotos);
    const hidden = admin ? [...overrides.values()].filter(card => card.hidden) : [];
    const enabled = !busy && loadState === "ready";
    return jsx("section", { className: "home-academy-showcase", "aria-labelledby": "home-academy-heading", children:
      jsxs("div", { className: "home-academy-inner", children: [
        jsxs("header", { className: "home-academy-heading", children: [
          jsxs("h2", { id: "home-academy-heading", children: language === "ko" ? [
            jsx("span", { lang: "ko", children: "아카데미 작품" }), " / ",
            jsx("span", { lang: "en", children: "Academy Showcase" }),
          ] : jsx("span", { lang: language, children: translate("아카데미 작품") }) }),
          jsx("p", { children: translate("우리의 작품들을 만나보세요") }),
        ] }),
        !!works.length && jsx("ul", { className: "home-academy-grid", children: works.map(card => {
          const title = titleFor(card);
          const destination = siteLanguageUrl(`/academy/?work=${encodeURIComponent(card.workId ?? card.id)}`, linkLanguage);
          return jsx(WorkCard, { card, title, destination, language, admin, enabled, change, translate,
            reportPhoto: photo => setFailedPhotos(failed => new Set(failed).add(photo)),
          }, `${card.id}:${admin === true}`);
        }) }),
        admin && jsxs("div", { className: "home-academy-edit-feedback", children: [
          jsx("span", { role: "status", children: translate(loadState === "failed" ? "전시 편집 정보를 불러오지 못했습니다. 페이지를 새로고침해 주세요." : status) }),
          hidden.map(card => {
            const original = { ...builtInWorks.find(work => work.id === card.id), ...saved.find(work => work.id === card.id) };
            return jsx("button", { type: "button", disabled: !enabled, onClick: () => void change("restore", card.id),
              children: translate("{title} 복원", { title: titleFor({ ...original, id: card.id, customTitle: card.title }) }),
            }, card.id);
          }),
        ] }),
      ] }),
    });
  };
}
