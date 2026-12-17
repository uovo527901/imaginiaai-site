const model = "ssfm-v31";
const languages = new Set(["KOR", "ENG", "JPN", "ZHO", "SPA"]);
const emotions = new Set(["auto", "happy", "sad", "angry", "whisper", "toneup", "tonedown"]);
const voiceLimit = 30;
const cacheLifetime = 60 * 60 * 1000;
const ageLabels = new Map([
  ["child", "어린이"], ["teenager", "청소년"], ["young_adult", "청년"], ["middle_age", "중년"], ["elder", "노인"],
]);
const genderLabels = new Map([["female", "여성"], ["male", "남성"]]);
const categories = [
  { label: "아나운서", perGender: 3, useCase: /announc|news/ },
  { label: "대화", perGender: 3, ages: ["young_adult"], useCase: /conversational|conversation/ },
  { label: "내레이션", perGender: 2, ages: ["middle_age"], useCase: /audiobook|documentary|podcast/ },
  { label: "애니·게임", perGender: 2, ages: ["teenager", "young_adult"], useCase: /anime|game/ },
  { label: "어린이", perGender: 2, ages: ["child"] },
  { label: "노인", perGender: 2, ages: ["elder"] },
  { label: "광고·숏폼", perGender: 1, ages: ["young_adult"], useCase: /ads|advertis|tiktok|reels/ },
];
const slots = categories.flatMap(category => [...genderLabels.keys()].flatMap(gender =>
  Array.from({ length: category.perGender }, () => ({ ...category, gender }))));

let cached;
let refreshing;

function readPreview(value) {
  const url = typeof value === "string" && URL.parse(value);
  return url?.protocol === "https:" && !url.username && !url.password ? url.href : "";
}

function selectVoices(catalog) {
  const candidates = [...new Map(catalog.flatMap(voice => {
    if (voice?.voice_type !== "original" || typeof voice.voice_id !== "string" || !voice.voice_id ||
        !genderLabels.has(voice.gender) || !ageLabels.has(voice.age)) return [];
    const name = typeof voice.voice_name?.kor === "string" && voice.voice_name.kor.trim();
    if (!name) return [];
    const useCases = Array.isArray(voice.use_cases) ? voice.use_cases.filter(value => typeof value === "string")
      .map(value => value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "")) : [];
    return [[voice.voice_id, { id: voice.voice_id, name, previewUrl: readPreview(voice.preview_url),
      gender: voice.gender, age: voice.age, useCases }]];
  })).values()].sort((left, right) => Number(!!right.previewUrl) - Number(!!left.previewUrl) || left.id.localeCompare(right.id));

  const assigned = Array(slots.length).fill(null);
  function assign(voice, seen) {
    const matches = slots.flatMap((slot, index) => !seen.has(index) && slot.gender === voice.gender &&
      (!slot.ages || slot.ages.includes(voice.age)) &&
      (!slot.useCase || voice.useCases.some(value => slot.useCase.test(value))) ? [index] : []);
    const free = matches.find(index => !assigned[index]);
    if (free !== undefined) {
      assigned[free] = voice;
      return true;
    }
    for (const index of matches) {
      if (seen.has(index)) continue;
      seen.add(index);
      if (assign(assigned[index], seen)) {
        assigned[index] = voice;
        return true;
      }
    }
    return false;
  }
  for (const voice of candidates) assign(voice, new Set());

  function display(voice, category) {
    return { id: voice.id, name: voice.name, category, gender: genderLabels.get(voice.gender),
      age: ageLabels.get(voice.age), previewUrl: voice.previewUrl };
  }
  const voices = assigned.flatMap((voice, index) => voice ? [display(voice, slots[index].label)] : []);
  const chosen = new Set(voices.map(voice => voice.id));
  for (const voice of candidates) {
    if (voices.length >= voiceLimit) break;
    if (!chosen.has(voice.id)) voices.push(display(voice, "기타"));
  }
  if (voices.length !== voiceLimit) throw new Error();
  const defaultVoiceId = voices.find(voice => voice.category === "아나운서" && voice.gender === "여성")?.id ?? voices[0].id;
  return { voices, defaultVoiceId };
}

async function getVoices(headers) {
  if (cached && Date.now() < cached.expiresAt) return cached.catalog;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const response = await fetch(`https://api.typecast.ai/v3/voices?model=${model}`, {
          headers, redirect: "error", signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error();
        const catalog = selectVoices(await response.json());
        cached = { catalog, expiresAt: Date.now() + cacheLifetime };
        return catalog;
      } catch {
        if (cached) return cached.catalog;
        throw new Error();
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

async function isEmotionError(response, emotion) {
  if (response.status !== 400) return false;
  const error = await response.json().catch(() => null);
  const details = [error?.error_code, error?.message, error?.detail];
  if (Array.isArray(error?.errors)) {
    for (const item of error.errors) details.push(item?.field, item?.message);
  }
  if (emotion !== "auto") {
    const message = [...details, error?.error].filter(detail => typeof detail === "string").join(" ");
    return /(?:^|[^a-z])emotion[\s_.-]*preset(?:$|[^a-z])/i.test(message) ||
      /\b(?:emotion|preset)\b/i.test(message) && /\b(?:not (?:supported|available)|unsupported|unavailable)\b/i.test(message);
  }
  return details.some(detail => typeof detail === "string" &&
    /\b(?:smart[\s_-]*(?:emotion|prompt)|(?:emotion|prompt)[\s_-]*smart|emotion[\s_.-]*type|previous[\s_.-]*text|next[\s_.-]*text)\b|\bsmart\b.{0,60}\b(?:not supported|unsupported|unavailable|not available)\b/i.test(detail));
}

function failure(status, error) {
  return Response.json({ ok: false, error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function typecastSpeech(action, args) {
  const isCatalog = action === "tts.voices";
  const text = typeof args.text === "string" ? args.text : "";
  if (!isCatalog && !text.trim()) return failure(400, "읽을 텍스트를 입력해 주세요.");
  if (!isCatalog && [...text].length > 2000) return failure(400, "텍스트는 2000자 이하로 입력해 주세요.");
  if (!isCatalog && args.language !== undefined && !languages.has(args.language)) {
    return failure(400, "지원하는 음성 언어를 선택해 주세요.");
  }
  const emotion = args.emotion === undefined ? "auto" : args.emotion;
  if (!isCatalog && !emotions.has(emotion)) return failure(400, "지원하는 감정을 선택해 주세요.");

  const errorMessage = isCatalog ? "보이스 목록을 불러오지 못했습니다." : "음성을 생성하지 못했습니다. 다시 시도해 주세요.";
  if (!process.env.TYPECAST_API_KEY) return failure(503, errorMessage);
  const headers = { "X-API-KEY": process.env.TYPECAST_API_KEY };
  try {
    const catalog = await getVoices(headers);
    if (isCatalog) return Response.json({ ok: true, ...catalog }, { headers: { "Cache-Control": "no-store" } });
    if (!catalog.voices.some(voice => voice.id === args.voice_id)) return failure(400, "목록에서 보이스를 선택해 주세요.");

    const language = args.language ?? (/\p{Script=Hangul}/u.test(text) ? "KOR" : "ENG");
    const signal = AbortSignal.timeout(44_000);
    const generate = prompt => fetch("https://api.typecast.ai/v1/text-to-speech", {
      method: "POST", headers: { ...headers, "Content-Type": "application/json" }, redirect: "error", signal,
      body: JSON.stringify({ voice_id: args.voice_id, text: text.trim(), language,
        model, prompt, output: { audio_format: "mp3", target_lufs: -14 } }),
    });
    const prompt = emotion === "auto" ? { emotion_type: "smart", previous_text: "", next_text: "" } :
      { emotion_type: "preset", emotion_preset: emotion };
    let response = await generate(prompt);
    if (await isEmotionError(response, emotion)) response = await generate({ emotion_type: "preset", emotion_preset: "normal" });
    if (response.status === 429) return failure(429, "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.");
    if (!response.ok || !response.body || response.headers.get("content-type")?.split(";", 1)[0] !== "audio/mpeg") {
      return failure(502, errorMessage);
    }
    return new Response(response.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch {
    return failure(502, errorMessage);
  }
}
