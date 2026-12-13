import { pricingTiers } from "./pricing-config.mjs";

const fixedIds = new Set([
  ...Object.keys(pricingTiers).map(tier => `plan:${tier}`),
  ...["Image to Video", "Text to Video", "Video to Video", "Character Studio", "Story Mode", "tip"].map(mode => `mode:${mode}`),
  "guide:1", "guide:2", "guide:3", "promo:character", "promo:story",
]);

export const lowerCardEndpoint = "/.netlify/functions/home-lower-cards";
export const lowerCardTitleLimit = 100;
export const lowerCardDescriptionLimit = 1000;
export const lowerCardPhotoLimit = 2_000_000;

export function isLowerCardId(id) {
  return typeof id === "string" && (fixedIds.has(id) || /^gallery:[a-z0-9_-]{1,100}$/i.test(id));
}
