export const aspectRatios = ['16:9', '9:16', '1:1'];
export const dubLanguages = {
  ko: 'Korean', en: 'English', ja: 'Japanese', zh: 'Mandarin Chinese', es: 'Spanish', fr: 'French',
  de: 'German', it: 'Italian', pt: 'Portuguese', hi: 'Hindi', ar: 'Arabic', ru: 'Russian',
  tr: 'Turkish', id: 'Indonesian', vi: 'Vietnamese', th: 'Thai', nl: 'Dutch', pl: 'Polish',
  sv: 'Swedish', da: 'Danish', fi: 'Finnish', el: 'Greek', uk: 'Ukrainian', ro: 'Romanian',
};
export const lightStyles = new Map([
  ['golden-hour', ['골든아워', 'warm golden-hour side light']],
  ['soft-studio', ['부드러운 스튜디오 조명', 'large, soft studio key light with subtle fill']],
  ['neon', ['네온 조명', 'cyan and magenta neon lighting with natural reflections']],
  ['noir', ['누아르', 'high-contrast noir lighting with hard shadows']],
  ['daylight', ['자연광', 'neutral, diffuse daylight from a large window']],
]);
export const toolOptions = new Map([
  ['smart-shot', { label: '스토리보드', field: 'storyboard' }],
  ['resize-video', { label: '영상 비율', field: 'ratio' }],
  ['dub-video', { label: '더빙 언어', field: 'language' }],
  ['replace-background', { label: '배경 사진 올리기', field: 'image' }],
  ['relight-video', { label: '빛 스타일', field: 'light' }],
  ['lip-sync', { label: '오디오 올리기', field: 'audio' }],
]);
export const uploadChunkBytes = 4 * 1024 * 1024;
export const toolMediaPath = '/academy/tool-media/';
export const uploadLifetimeMs = 4 * 60 * 60 * 1000;
export const uploadIdPattern = /^\d{13}-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export const uploadFormats = new Map([
  ['video', { size: 50_000_000, types: { mp4: 'video/mp4' }, hint: 'MP4 · 최대 50 MB · 1.8–30.2초 · 24–60 FPS' }],
  ['image', { size: 10_000_000, types: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }, hint: 'JPG, PNG, WebP · 최대 10 MB' }],
  ['audio', { size: 15_000_000, types: { mp3: 'audio/mpeg', wav: 'audio/wav' }, hint: 'MP3, WAV · 최대 15 MB · 1.8–30.2초' }],
]);

export function currentUploadId(id) {
  return typeof id === 'string' && uploadIdPattern.test(id) && Date.now() - Number(id.slice(0, 13)) < uploadLifetimeMs;
}
