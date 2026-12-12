export const happyWanModes = {
  "text-to-video": "Text to Video",
  "image-to-video": "Image to Video",
  "reference-to-video": "Reference to Video",
  "edit-video": "Edit",
  "extend-video": "Extend",
};
export const happyWanDurations = [5, 10, 15, 30, 45];
export const happyWanResolutions = ["480p", "720p", "1080p"];
export const happyWanRatios = ["16:9", "9:16", "1:1", "4:3", "21:9"];
export const happyWanDefaults = { duration: 10, resolution: "720p", ratio: "16:9", audio: true };
export const happyWanMaxImageBytes = 1_999_999;
export const happyWanMaxPromptLength = 25_000;
export const happyWanMaxReferenceFileBytes = 600_000;
export const happyWanMaxReferenceFiles = 3;
export const happyWanMaxReferenceImages = 50;
export const happyWanMaxReferenceVideos = 10;

export const happyWanHasDuration = mode => mode !== "edit-video";
export const happyWanUsesVideo = mode => mode === "edit-video" || mode === "extend-video";
