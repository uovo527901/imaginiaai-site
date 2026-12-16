import { pricingTiers } from "./pricing-config.mjs";

export const homeToolCardIds = Object.freeze({
  marketing: "tool:marketing-studio",
  smartEdit: "tool:smart-edit",
  remake: "tool:remake-video",
  segment: "tool:segment-edit",
});
const homeToolIds = new Set(Object.values(homeToolCardIds));
export const isHomeToolCardId = id => homeToolIds.has(id);

const fixedIds = new Set([
  ...Object.keys(pricingTiers).map(tier => `plan:${tier}`),
  ...["Image to Video", "Text to Video", "Video to Video", "Character Studio", "Story Mode", "tip"].map(mode => `mode:${mode}`),
  "guide:1", "guide:2", "guide:3", "promo:character", "promo:story",
]);

export const lowerCardEndpoint = "/.netlify/functions/home-lower-cards";
export const lowerCardTitleLimit = 100;
export const lowerCardDescriptionLimit = 1000;
export const lowerCardPhotoLimit = 2_000_000;
export const sampleMediaId = (tool, slot) => `sample:${tool}:${slot}`;
export const homeMainSampleId = sampleMediaId("home", "main");
export const isSampleMediaId = id => typeof id === "string" && /^sample:(?:home:main|(?:image-to-video|reference-to-video|text-to-video|ai-image|image-editor|video-editor|ai-avatar|ai-music|text-to-speech|ai-ads):(?:main|[1-5]))$/.test(id);
export const lowerCardAllowsVideo = id => isHomeToolCardId(id) || isSampleMediaId(id) || (typeof id === "string" && /^gallery:/i.test(id));

export function isLowerCardId(id) {
  return typeof id === "string" && (fixedIds.has(id) || isHomeToolCardId(id) || /^gallery:[a-z0-9_-]{1,100}$/i.test(id) || isSampleMediaId(id));
}
