export const characterLimit = 20;
export const characterNameLimit = 60;
export const characterByteLimit = 16 * 1024 * 1024;
export const characterPartBytes = 3 * 1024 * 1024;
export const characterTypes = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
};
export const characterAccept = Object.keys(characterTypes).map(extension => `.${extension}`).join(",");
export const characterExtension = type => Object.keys(characterTypes).find(extension => characterTypes[extension] === type);
export const characterPath = "/api/lipsync-characters";
export const characterSessionPath = "/api/lipsync-character-session";
