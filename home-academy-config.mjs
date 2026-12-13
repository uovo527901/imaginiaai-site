import { features, inspirationPages } from "./academy/cards.mjs";

const academyWorks = [...features, ...inspirationPages.flat()];

export const showcasePhotoCards = [
  { id: "showcase-robot-battle", workId: "inspiration-robot", title: "로봇의 결전" },
  { id: "showcase-neon-street", workId: "inspiration-night-city", title: "네온이 켜진 거리" },
].map(card => ({ image: academyWorks.find(work => work.id === card.workId).image, ...card }));

export const builtInWorks = [...academyWorks, ...showcasePhotoCards];
export const showcaseSessionEvent = "imaginia-showcase-session-change";
export const showcaseEndpoint = "/.netlify/functions/home-academy-showcase";
export const showcaseTitleLimit = 100;
export const showcasePhotoLimit = 2_000_000;
