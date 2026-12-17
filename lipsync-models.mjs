export const lipsyncResolutions = ["480P", "768P", "1080P", "2K"];
export const maxLipsyncAudioSeconds = 15;
export const lipsyncAudioRate = 24_000;
export const lipsyncModels = Object.freeze({
  h3: { id: "minimax/h3-max/lip-sync/image-to-video", label: "H3 Max" },
  fabric: { id: "veed/fabric-1.0", label: "Fabric" },
  sync: { id: "fal-ai/sync-lipsync/v3", label: "Sync Lipsync v3" },
});

const h3Rates = { "480P": .05, "768P": .08, "1080P": .16, "2K": .255 };

export function planLipsync(kind, duration, resolution) {
  if (!lipsyncResolutions.includes(resolution) || !Number.isFinite(duration) || duration <= 0) return null;
  const seconds = Math.min(duration, maxLipsyncAudioSeconds);
  if (kind === "video") return { ...lipsyncModels.sync, seconds, cost: seconds * (8 / 60) };
  if (kind !== "image") return null;
  if (seconds >= 5) return { ...lipsyncModels.h3, resolution, seconds, cost: seconds * h3Rates[resolution] };
  const small = resolution === "480P";
  return { ...lipsyncModels.fabric, resolution: small ? "480p" : "720p", seconds, cost: seconds * (small ? .08 : .15) };
}

export function lipsyncModelLabel(id) {
  return Object.values(lipsyncModels).find(model => model.id === id)?.label;
}
