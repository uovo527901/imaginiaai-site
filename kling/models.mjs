export const magiModel = "magi-2";
export const defaultVideoDuration = 5;
export const restyleVideoDurations = [defaultVideoDuration, 10];
export const studioVideoDurations = [...restyleVideoDurations, 15, 30];
export const homeVideoParts = [30, 15];
export const extendedHomeDuration = homeVideoParts.reduce((total, part) => total + part, 0);
export const homeVideoDurations = [...studioVideoDurations, extendedHomeDuration];
export const homeVideoResolutions = ["480p", "720p", "1080p"];
export const videoDurationPresets = [...studioVideoDurations, extendedHomeDuration, 60, 120, 300];
export const defaultVideoRatio = "16:9";
export const studioVideoSizes = { "16:9": "16:9 가로", "9:16": "9:16 세로", "1:1": "1:1 정사각형" };
export const magiSettings = { duration: defaultVideoDuration, ratio: "16:9", resolution: "1080p", generate_audio: true };
export const studioRatios = ["16:9", "9:16", "1:1", "original"];
export const magiRatios = ["16:9", "9:16", "1:1", "21:9", "4:3", "3:4"];

const silentSettings = { duration: defaultVideoDuration, ratio: "original", generate_audio: false };

export const studioVideoModels = [
  { id: "seedance-2.5", name: "Seedance 2.5", title: "고화질", icon: "✨", description: "얼굴 중요할 때, 광고용", credits: 3, durations: studioVideoDurations, settings: { ...silentSettings, resolution: "480p" } },
  { id: "kling-4", name: "Kling 4", title: "영화 스타일", icon: "🎬", description: "영화처럼 드라마틱하게", credits: 2, durations: studioVideoDurations, settings: { ...silentSettings, resolution: "1080p" } },
  { id: magiModel, name: "Magi-2", title: "긴 영상 · 저렴", icon: "⏱️", description: "1080p · 5–30s · Audio on", credits: 1, durations: studioVideoDurations, settings: magiSettings },
];

export function studioDurationsFor(selection) {
  const durations = selection === "auto" ? studioVideoDurations : studioVideoModels.find(model => model.id === selection)?.durations;
  return durations ? [...durations, extendedHomeDuration] : [];
}

export function chooseVideoModel(selection, access, prompt) {
  const available = access?.models ?? [];
  if (selection !== "auto") return available.includes(selection) ? selection : null;
  if (!access?.admin) return available.includes(magiModel) ? magiModel : null;

  const text = prompt.normalize("NFKC").toLowerCase();
  const preferred = /광고|얼굴|인물|ポートレート|広告|顔|人像|广告|脸|\b(?:advertis\w*|commercial|portrait|face|identity)\b|publicité/.test(text)
    ? "seedance-2.5"
    : /영화|시네마|드라마|映画|电影|cin[eé]ma|drama|film/.test(text) ? "kling-4" : magiModel;
  return [preferred, magiModel, ...studioVideoModels.map(model => model.id)].find(id => available.includes(id)) ?? null;
}
