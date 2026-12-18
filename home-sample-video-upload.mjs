import { isCardMedia, isCardVideo } from "./card-media-upload.mjs";
import { homeSampleVideoLimit, homeSampleVideoPartBytes, isHomeSampleVideoKey, isImageToVideoThumbnailId } from "./home-lower-card-config.mjs";

export const isHomeCardMedia = file => isCardVideo(file) ? file.size > 0 && file.size <= homeSampleVideoLimit : isCardMedia(file);

export async function saveHomeSampleVideo(endpoint, file, { id, form } = {}) {
  const send = (operation, params, body) => fetch(`${endpoint}?${new URLSearchParams({ "sample-video": operation, ...(id && { id }), ...params })}`, {
    method: "PUT",
    ...(body && { body }),
    ...(operation === "part" && { headers: { "Content-Type": "application/octet-stream" } }),
  });
  const started = await send("start", { type: file.type, size: file.size });
  if (!started.ok) return started;
  const { key } = await started.json();
  if (isImageToVideoThumbnailId(id) && !isHomeSampleVideoKey(key)) throw new Error("Invalid video storage key");
  for (let offset = 0; offset < file.size; offset += homeSampleVideoPartBytes) {
    const response = await send("part", { key, part: offset / homeSampleVideoPartBytes }, file.slice(offset, offset + homeSampleVideoPartBytes));
    if (!response.ok) return response;
  }
  return send("finish", { key }, form);
}
