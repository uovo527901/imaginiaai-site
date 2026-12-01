export const magiModel = "magi-2";
export const defaultVideoDuration = 5;
export const magiDurations = Array.from({ length: 27 }, (_, index) => index + 4);
export const magiRatios = ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"];

export const studioVideoModels = [
  { id: "seedance-2.5", name: "Seedance 2.5", title: "고화질", icon: "✨", description: "얼굴 중요할 때, 광고용", credits: 3 },
  { id: "kling-4", name: "Kling 4", title: "영화 스타일", icon: "🎬", description: "영화처럼 드라마틱하게", credits: 2 },
  { id: magiModel, name: "Magi-2", title: "긴 영상 · 저렴", icon: "⏱️", description: "30초 길게, 많이 만들 때", credits: 1 },
];

export function chooseVideoModel(selection, access, duration, prompt) {
  const available = access?.models ?? [];
  if (selection !== "auto") return available.includes(selection) ? selection : null;
  if (duration !== defaultVideoDuration) return available.includes(magiModel) ? magiModel : null;
  if (!access?.admin) return available.includes(magiModel) ? magiModel : null;

  const text = prompt.normalize("NFKC").toLowerCase();
  const preferred = /광고|얼굴|인물|ポートレート|広告|顔|人像|广告|脸|\b(?:advertis\w*|commercial|portrait|face|identity)\b|publicité/.test(text)
    ? "seedance-2.5"
    : /영화|시네마|드라마|映画|电影|cin[eé]ma|drama|film/.test(text) ? "kling-4" : magiModel;
  return [preferred, magiModel, ...studioVideoModels.map(model => model.id)].find(id => available.includes(id)) ?? null;
}
