import { copyCatalog, siteLanguageUrl } from "./site-language.mjs";
import { bindCardVideoPreview } from "./card-video-preview.mjs";
import { addCardMedia, cardMediaAccept, cardMediaText, cardMediaUrl, isCardMedia, isCardVideo, isCardVideoKey } from "./card-media-upload.mjs";
import { isHomeCardMedia, saveHomeSampleVideo } from "./home-sample-video-upload.mjs";
import {
  defaultSampleCards, sampleCardsEndpoint, sampleCardPhotoLimit, sampleCardTitleLimit, sampleCardStudios,
} from "./home-sample-card-config.mjs";

const copy = copyCatalog(`
바꾸기|Edit|編集|编辑|Modifier
사진올리기|Upload photo|写真をアップロード|上传照片|Importer une photo
저장|Save|保存|保存|Enregistrer
삭제|Delete|削除|删除|Supprimer
제목|Title|タイトル|标题|Titre
순서|Position|順番|顺序|Position
{title} 편집|Edit {title}|{title}を編集|编辑{title}|Modifier {title}
{title} 복원|Restore {title}|{title}を復元|恢复{title}|Restaurer {title}
{title} 카드를 삭제할까요?|Delete the {title} card?|{title}のカードを削除しますか？|删除{title}卡片？|Supprimer la carte {title} ?
저장했습니다.|Changes saved.|保存しました。|已保存。|Modifications enregistrées.
카드가 삭제되었습니다.|Card deleted.|カードを削除しました。|卡片已删除。|Carte supprimée.
카드가 복원되었습니다.|Card restored.|カードを復元しました。|卡片已恢复。|Carte restaurée.
카드가 다른 곳에서 변경되었습니다. 최신 순서를 확인한 뒤 다시 시도해 주세요.|The cards changed elsewhere. Check their latest order and try again.|カードが他の場所で変更されました。最新の順番を確認して、もう一度お試しください。|卡片已在其他地方修改。请查看最新顺序后重试。|Les cartes ont été modifiées ailleurs. Vérifiez leur ordre actuel et réessayez.
카드를 저장하지 못했습니다. 다시 시도해 주세요.|Could not save the cards. Please try again.|カードを保存できませんでした。もう一度お試しください。|无法保存卡片，请重试。|Impossible d’enregistrer les cartes. Réessayez.
카드를 불러오지 못했습니다.|Could not load the cards.|カードを読み込めませんでした。|无法加载卡片。|Impossible de charger les cartes.
다시 불러오기|Reload cards|カードを再読み込み|重新加载卡片|Recharger les cartes
10MB 이하의 JPEG, PNG 또는 WebP 사진을 선택해 주세요.|Choose a JPEG, PNG, or WebP photo up to 10 MB.|10MB以下のJPEG、PNG、WebP写真を選んでください。|请选择不超过 10 MB 的 JPEG、PNG 或 WebP 照片。|Choisissez une photo JPEG, PNG ou WebP de 10 Mo maximum.
사진을 열 수 없습니다. 다른 사진을 선택해 주세요.|Could not open the photo. Choose another one.|写真を開けませんでした。別の写真を選んでください。|无法打开照片，请选择其他照片。|Impossible d’ouvrir la photo. Choisissez-en une autre.
`, "ko");

const homeCardClips = {
  kling: "/hero-media/city-after-dark.mp4",
  happywan: "/hero-media/highway-earthquake.mp4",
  nanobanana: "/hero-media/helicopter-explosion.mp4",
};

export function createHomeSampleCards(React, jsx, jsxs) {
  function SampleCardLink({ card, linkLanguage, preview, homeCards }) {
    const studio = sampleCardStudios[card.id];
    const inPage = studio.href.startsWith("#");
    const media = cardMediaUrl(sampleCardsEndpoint, card.photo);
    const uploadedVideo = isCardVideoKey(card.photo) ? media : undefined;
    const clip = preview ? preview.video : uploadedVideo;
    const photoUrl = preview?.image ?? media ?? studio.image;
    const link = React.useRef(null);
    const videoUrl = clip ?? card.videoUrl ?? studio.videoUrl ?? (homeCards ? homeCardClips[card.id] : undefined);
    React.useEffect(() => bindCardVideoPreview(link.current, link.current.firstElementChild, videoUrl, linkLanguage, { homeCard: homeCards }), [videoUrl, linkLanguage, homeCards]);
    const cardLink = jsxs("a", {
      ref: link,
      className: "home-sample-card-link",
      href: inPage ? studio.href : siteLanguageUrl(studio.href, linkLanguage),
      onClick: inPage ? () => {
        const target = document.getElementById(studio.href.slice(1));
        if (target instanceof HTMLDetailsElement) target.open = true;
      } : undefined,
      children: [
        jsx("div", { className: "home-sample-card-image", children: clip ? jsx("video", {
          src: `${clip}#t=0.1`, muted: true, playsInline: true, preload: "metadata", "aria-hidden": true,
        }) : jsx("img", {
          src: photoUrl, alt: "", decoding: "async",
          onError: event => {
            if (event.currentTarget.getAttribute("src") !== studio.image) event.currentTarget.src = studio.image;
          },
        }) }),
        jsx("h2", { lang: card.title === studio.title ? "en" : undefined, children: card.title }),
      ],
    });
    return videoUrl ? jsx("div", { className: "card-preview-shell", children: cardLink }) : cardLink;
  }

  function CardEditor({ card, index, count, enabled, change, text, language, linkLanguage, homeCards }) {
    const [editing, setEditing] = React.useState(false);
    const [title, setTitle] = React.useState(null);
    const [order, setOrder] = React.useState(null);
    const [photo, setPhoto] = React.useState(null);
    const [preview, setPreview] = React.useState(null);
    const [error, setError] = React.useState("");
    const fileInput = React.useRef(null);

    React.useEffect(() => {
      if (!photo) {
        setPreview(null);
        return;
      }
      const url = URL.createObjectURL(photo);
      setPreview(isCardVideo(photo) ? { video: url } : { image: url });
      return () => URL.revokeObjectURL(url);
    }, [photo]);

    async function save(event) {
      event.preventDefault();
      if (!enabled || (!editing && !photo)) return;
      setError("");
      const video = homeCards && isCardVideo(photo) ? photo : undefined;
      const saved = await change("save", card.id, async data => {
        data.set("title", title ?? card.title);
        data.set("order", Math.min(order ?? index, count - 1));
        if (!photo || video) return;
        return addCardMedia(data, photo, sampleCardPhotoLimit).catch(() => {
          setError("파일을 열 수 없습니다. 다른 파일을 선택해 주세요.");
          return false;
        });
      }, video);
      if (saved) {
        setTitle(null);
        setOrder(null);
        setPhoto(null);
        setEditing(false);
      }
    }

    function selectPhoto(event) {
      const selected = event.target.files[0];
      event.target.value = "";
      if (!selected) return;
      if (!(homeCards ? isHomeCardMedia(selected) : isCardMedia(selected))) {
        setError(homeCards ? "JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(100MB 이하)을 선택해 주세요." : "JPEG, PNG, WebP(10MB 이하) 또는 MP4, WebM(4MB 이하)을 선택해 주세요.");
        return;
      }
      setError("");
      setPhoto(selected);
      setEditing(true);
    }

    return jsxs("li", { children: [
      jsx(SampleCardLink, { card, linkLanguage, preview, homeCards }),
      jsxs("form", { className: "home-sample-card-editor", onSubmit: save, "aria-label": text("{title} 편집", { title: card.title }), children: [
        editing && jsxs("div", { className: "home-sample-card-fields", children: [
          jsxs("label", { children: [text("제목"), jsx("input", {
            type: "text", maxLength: sampleCardTitleLimit, required: true, disabled: !enabled,
            value: title ?? card.title, onChange: event => setTitle(event.target.value),
          })] }),
          jsxs("label", { children: [text("순서"), jsx("select", {
            value: Math.min(order ?? index, count - 1), disabled: !enabled, onChange: event => setOrder(Number(event.target.value)),
            children: Array.from({ length: count }, (_, position) => jsx("option", { value: position, children: position + 1 }, position)),
          })] }),
        ] }),
        jsx("input", { type: "file", hidden: true, ref: fileInput, accept: cardMediaAccept, onChange: selectPhoto }),
        jsxs("div", { className: "home-sample-card-buttons", children: [
          jsx("button", { type: "button", disabled: !enabled, "aria-expanded": editing, onClick: () => setEditing(!editing), children: text("바꾸기") }),
          jsx("button", { type: "button", disabled: !enabled, onClick: () => fileInput.current.click(), children: cardMediaText(language, "교체 / 업로드") }),
          jsx("button", { type: "submit", disabled: !enabled || (!editing && !photo), children: text("저장") }),
          jsx("button", { type: "button", disabled: !enabled, onClick: () => {
            if (window.confirm(text("{title} 카드를 삭제할까요?", { title: card.title }))) void change("delete", card.id);
          }, children: text("삭제") }),
        ] }),
        error && jsx("p", { role: "alert", children: cardMediaText(language, error) }),
      ] }),
    ] });
  }

  return function HomeSampleCards({ language, linkLanguage, label, admin, refreshAccess, homeCards = false }) {
    const text = (key, values) => copy(language, key, values);
    const [state, setState] = React.useState({ cards: defaultSampleCards, version: null });
    const [busy, setBusy] = React.useState(false);
    const [loadFailed, setLoadFailed] = React.useState(false);
    const [loadAttempt, setLoadAttempt] = React.useState(0);
    const [status, setStatus] = React.useState("");

    React.useEffect(() => {
      const controller = new AbortController();
      fetch(sampleCardsEndpoint, { signal: controller.signal }).then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      }).then(data => {
        if (!controller.signal.aborted) setState(data);
      }).catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
      return () => controller.abort();
    }, [loadAttempt]);

    async function change(operation, id, fill, video) {
      if (busy || state.version === null) return false;
      setBusy(true);
      setStatus("");
      try {
        const data = new FormData();
        data.set("operation", operation);
        data.set("id", id);
        data.set("version", state.version);
        if (await fill?.(data) === false) return false;
        const response = video ? await saveHomeSampleVideo(sampleCardsEndpoint, video, { id, form: data })
          : await fetch(sampleCardsEndpoint, { method: "PUT", body: data });
        if (response.status === 401) void refreshAccess();
        if (response.status === 409) {
          const latest = await response.json();
          if (!Array.isArray(latest.cards)) throw new Error();
          setState(latest);
          setStatus("카드가 다른 곳에서 변경되었습니다. 최신 순서를 확인한 뒤 다시 시도해 주세요.");
          return false;
        }
        if (!response.ok) throw new Error();
        setState(await response.json());
        setStatus({ save: "저장했습니다.", delete: "카드가 삭제되었습니다.", restore: "카드가 복원되었습니다." }[operation]);
        return true;
      } catch {
        setStatus("카드를 저장하지 못했습니다. 다시 시도해 주세요.");
        return false;
      } finally {
        setBusy(false);
      }
    }

    const enabled = !busy && state.version !== null;
    const missing = admin ? defaultSampleCards.filter(({ id }) => !state.cards.some(card => card.id === id)) : [];
    if (!admin && !state.cards.length) return null;
    return jsxs("div", { className: "home-sample-cards", children: [
      !!state.cards.length && jsx("ul", { className: "home-landing-cards", "aria-label": label, children: state.cards.map((card, index) => (
        admin ? jsx(CardEditor, { card, index, count: state.cards.length, enabled, change, text, language, linkLanguage, homeCards }, card.id)
          : jsx("li", { children: jsx(SampleCardLink, { card, linkLanguage, homeCards }) }, card.id)
      )) }),
      admin && jsxs("div", { className: "home-sample-card-feedback", children: [
        missing.map(({ id, title }) => jsx("button", { type: "button", disabled: !enabled,
          onClick: () => void change("restore", id), children: text("{title} 복원", { title }),
        }, id)),
        jsx("span", { role: "status", children: text(loadFailed ? "카드를 불러오지 못했습니다." : status) }),
        loadFailed && jsx("button", { type: "button", onClick: () => {
          setLoadFailed(false);
          setLoadAttempt(attempt => attempt + 1);
        }, children: text("다시 불러오기") }),
      ] }),
    ] });
  };
}
