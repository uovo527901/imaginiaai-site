import { readCardCopy } from "./academy/card-copy.mjs";
import { features, inspirationPages } from "./academy/cards.mjs";
import { academyVideoUrl, getAcademyVideoState } from "./academy/video-dialogs.mjs";
import { copyCatalog, siteLanguageUrl } from "./site-language.mjs";

const text = copyCatalog(`
우리의 작품들을 만나보세요|Discover our work.|私たちの作品をご覧ください。|欣赏我们的作品。|Découvrez nos créations.
`, "ko");

function showcaseWorks(savedCards) {
  const savedById = new Map(savedCards.map(card => [card.id, card]));
  const merge = card => ({ ...card, ...savedById.get(card.id) });
  const featured = features.map(merge);
  const added = savedCards.filter(card => card.inspirationSlot != null)
    .sort((first, second) => first.inspirationSlot - second.inspirationSlot);
  const published = [...featured, ...inspirationPages.flat().map(merge), ...added].filter(card => card.videoId);
  return published.length ? published : featured;
}

export function createHomeAcademyShowcase({ useEffect, useState }, jsx, jsxs) {
  return function HomeAcademyShowcase({ language, linkLanguage }) {
    const [works, setWorks] = useState(features);

    useEffect(() => {
      let active = true;
      getAcademyVideoState()
        .then(({ cards }) => { if (active && Array.isArray(cards)) setWorks(showcaseWorks(cards)); })
        .catch(() => {});
      return () => { active = false; };
    }, []);

    return jsx("section", { className: "home-academy-showcase", "aria-labelledby": "home-academy-heading", children:
      jsxs("div", { className: "home-academy-inner", children: [
        jsxs("header", { className: "home-academy-heading", children: [
          jsxs("h2", { id: "home-academy-heading", children: [
            jsx("span", { lang: "ko", children: "아카데미 작품" }), " / ",
            jsx("span", { lang: "en", children: "Academy Showcase" }),
          ] }),
          jsx("p", { children: text(language, "우리의 작품들을 만나보세요") }),
        ] }),
        jsx("ul", { className: "home-academy-grid", children: works.map(card => {
          const { title } = readCardCopy(card, language);
          const destination = siteLanguageUrl(`/academy/?work=${encodeURIComponent(card.id)}`, linkLanguage);
          const poster = card.videoId ? academyVideoUrl(card.videoId, "poster") : card.image;
          return jsx("li", { children: jsxs("a", { className: "home-academy-work", href: destination, children: [
            jsx("div", { className: "home-academy-poster", "data-academy-card-media": "", children:
              jsx("img", { src: poster, alt: "", loading: "lazy", decoding: "async", draggable: false,
                style: card.position ? { objectPosition: card.position } : undefined }),
            }),
            jsxs("div", { className: "home-academy-caption", children: [
              jsx("h3", { children: title }),
              jsx("span", { "aria-hidden": true, children: "↗" }),
            ] }),
          ] }) }, card.id);
        }) }),
      ] }),
    });
  };
}
