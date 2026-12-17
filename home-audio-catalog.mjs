import { communitySoundCards, soundCards } from "./home-audio-art.mjs";
import { voicesById } from "./home-audio-voices.mjs";

const voicePresets = {
  Scream: "cartoon-villain", Devices: "retro-game-mic", "Role play": "voice-actor", "High-Pitched": "anime-girl",
  Deep: "bass-mic", "Sci-fi": "shadow-monster-girl", Human: "young-man", Musical: "mint-singer", Robotic: "robot",
  Fantasy: "golden-angel-girl", Horror: "distorted-monster", FPS: "game-mic", Adventure: "trailer-voice", Funny: "twisted-sprout",
};

const soundPresets = {
  Memes: "meme-boom", Games: "game-explosion", Sfx: "metal-pipe", Anime: "cartoon-pop", Random: "dog-bark",
  Comedians: "startled-man", Politics: "serious-man", Farts: "sharp-fart", Uwu: "greeting", Scream: "male-scream",
  Clap: "cartoon-pop", Laugh: "laughing-man", Brainrot: "game-streamer", Sigma: "boss-arrival",
};

const translations = {
  Scream: "비명", Devices: "기기 마이크", "Role play": "역할극", "High-Pitched": "높은 고음", Deep: "낮은 저음",
  "Sci-fi": "공상과학", Human: "사람", Musical: "음악", Robotic: "기계 로봇", Fantasy: "판타지", Horror: "공포",
  FPS: "슈팅 게임", Adventure: "모험", Funny: "웃긴", Memes: "밈", Games: "게임", Sfx: "효과음", Anime: "애니 만화",
  Random: "기타", Comedians: "코미디", Politics: "정치", Farts: "방귀", Uwu: "귀여운", Clap: "박수", Laugh: "웃음",
  Brainrot: "인터넷 유행", Sigma: "시그마",
};

const byType = { voice: voicePresets, sound: soundPresets };
const soundsById = new Map([...soundCards, ...communitySoundCards].map(card => [card.id, card]));
export const audioCategories = { voice: Object.keys(voicePresets), sound: Object.keys(soundPresets) };
export const audioCardNameLimit = 50;

export function parseCommunityCard(input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const { type, category } = input ?? {};
  if (!name || name.length > audioCardNameLimit || /\p{Cc}/u.test(name) ||
      (type !== "voice" && type !== "sound") || typeof category !== "string" || !Object.hasOwn(byType[type], category)) return null;
  return { name, type, category };
}

export function communityCard(record) {
  const fields = parseCommunityCard(record);
  if (!fields || typeof record.id !== "string") return null;
  const { name, type, category } = fields;
  const preset = byType[type][category];
  const design = type === "sound" ? soundsById.get(preset) : voicesById.get(preset);
  return { ...design, id: `personal-${record.id}`, preset, ko: name, en: name, tags: [category], likes: 0, plays: 0, type };
}

export function matchesAudioCard(card, query, category, type) {
  if (category && (category.type !== type || !card.tags.includes(category.tag))) return false;
  const normalize = value => value.normalize("NFKC").toLowerCase();
  const searchable = normalize([card.ko, card.en, ...card.tags, ...card.tags.map(tag => translations[tag])].join(" "));
  return normalize(query).trim().split(/\s+/).every(term => searchable.includes(term));
}
