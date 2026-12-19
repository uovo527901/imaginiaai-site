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
export const imageToVideoMainSampleId = sampleMediaId("image-to-video", "main");
export const isAddedImageToVideoThumbnailId = id => typeof id === "string" && /^sample:image-to-video:added-\d{13}-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
export const isImageToVideoThumbnailId = id => isAddedImageToVideoThumbnailId(id) || typeof id === "string" && /^sample:image-to-video:[1-5]$/.test(id);
export const isStudioSampleThumbnailId = id => isImageToVideoThumbnailId(id) || typeof id === "string" && /^sample:(?:ai-image|text-to-speech|ai-music):[1-5]$/.test(id);
export const homeSampleVideoLimit = 100_000_000;
export const homeSampleVideoPartBytes = 4_000_000;
export const homeSampleVideoPath = "/home-sample-video/";
export const isHomeSampleVideoKey = key => typeof key === "string" && /^home-sample-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(mp4|webm)$/.test(key);
const homeMainVideoPrefix = `${lowerCardEndpoint}?main-video=`;
export const homeMainVideoUrl = key => `${homeMainVideoPrefix}${key}`;
export const isHomeMainVideoUrl = url => typeof url === "string" && url.startsWith(homeMainVideoPrefix) && isHomeSampleVideoKey(url.slice(homeMainVideoPrefix.length));
export const isHomePreviewSampleId = id => typeof id === "string" && /^sample:home:[1-9]\d{0,14}(?:-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})?$/.test(id);
const homePreviewVideoPrefix = id => `${lowerCardEndpoint}?id=${encodeURIComponent(id)}&preview-video=`;
export const homePreviewVideoUrl = (id, key) => `${homePreviewVideoPrefix(id)}${key}`;
export const isHomePreviewVideoUrl = (id, url) => isHomePreviewSampleId(id) && typeof url === "string" && url.startsWith(homePreviewVideoPrefix(id)) && isHomeSampleVideoKey(url.slice(homePreviewVideoPrefix(id).length));
export const studioSampleVideoUrl = (id, key) => `${lowerCardEndpoint}?id=${encodeURIComponent(id)}&studio-video=${key}`;
export const isLipsyncExampleId = id => typeof id === "string" && /^sample:ai-lipsync:example-(?:1[01]|[1-9])$/.test(id);
export const isLipsyncGallerySampleId = id => typeof id === "string" && /^sample:ai-lipsync:(?:1[0-8]|[1-9])$/.test(id);
export const isLipsyncCardId = id => isLipsyncGallerySampleId(id) || isLipsyncExampleId(id);
export const isSampleMediaId = id => isAddedImageToVideoThumbnailId(id) || isHomePreviewSampleId(id) || isLipsyncCardId(id) || typeof id === "string" && /^sample:(?:home:main|(?:image-to-video|reference-to-video|text-to-video|ai-image|image-editor|video-editor|ai-avatar|ai-music|text-to-speech|ai-ads):(?:main|[1-5]))$/.test(id);
export const lowerCardAllowsVideo = id => isHomeToolCardId(id) || isSampleMediaId(id) || (typeof id === "string" && /^gallery:/i.test(id));

export function isLowerCardId(id) {
  return typeof id === "string" && (fixedIds.has(id) || isHomeToolCardId(id) || /^gallery:[a-z0-9_-]{1,100}$/i.test(id) || isSampleMediaId(id));
}
