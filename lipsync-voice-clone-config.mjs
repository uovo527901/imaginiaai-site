export const cloneSampleLimit = 25 * 1024 * 1024;
export const cloneSampleMinSeconds = 5;
export const cloneSampleMaxSeconds = 150;
export const cloneNameLimit = 30;
export const cloneTextLimit = 1000;
export const cloneFormats = { wav: "audio/wav", mp3: "audio/mpeg" };
export const cloneLanguages = [["KOR", "한국어"], ["ENG", "영어"], ["JPN", "일본어"], ["ZHO", "중국어"], ["SPA", "스페인어"]];
export const cloneEmotions = [["auto", "자동"], ["happy", "기쁨"], ["sad", "슬픔"], ["angry", "화남"],
  ["whisper", "속삭임"], ["toneup", "톤업"], ["tonedown", "톤다운"]];
export const cloneErrors = {
  format: "WAV 또는 MP3 오디오 파일만 사용할 수 있습니다.",
  size: "목소리 샘플은 25MB 이하여야 합니다.",
  duration: "목소리 샘플은 5초 이상 150초 이하여야 합니다.",
  name: "보이스 이름은 1자 이상 30자 이하여야 합니다.",
  consent: "본인 목소리이거나 허락받은 목소리임을 확인해 주세요.",
};

export function validCloneName(value) {
  return typeof value === "string" && value.trim().length > 0 && [...value.trim()].length <= cloneNameLimit;
}

export function validCloneDuration(duration) {
  return Number.isFinite(duration) && duration >= cloneSampleMinSeconds && duration <= cloneSampleMaxSeconds;
}
