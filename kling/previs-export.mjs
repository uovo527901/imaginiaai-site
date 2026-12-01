export const previsMp4Limit = 768 * 1024;
export const blenderMp4InputLimit = 4 * 1024 * 1024;
export const blenderMp4PixelLimit = 3840 * 2160;

export async function encodePrevisMp4(clip, profile, signal, blender = false) {
  const response = await fetch(`/api/previs-mp4?profile=${profile}${blender ? "&blender=1" : ""}`, {
    method: "POST",
    body: clip,
    signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  });
  if (!response.ok || response.headers.get("content-type") !== "video/mp4") throw new Error("MP4 conversion failed.");
  const mp4 = await response.blob();
  if (!mp4.size || mp4.size > previsMp4Limit) throw new Error("Invalid Previs MP4.");
  return mp4;
}
