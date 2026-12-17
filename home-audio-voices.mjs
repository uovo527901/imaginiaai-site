const standard = [
  ["female", "여성", "Female", "bob", 2, 286, "Rachel"],
  ["male", "남성", "Male", "crop", 5, 253, "Roger"],
];

const official = [
  ["anime-girl", "애니 소녀", "Anime Girl", "twin", 0, 1842, "Aria", 1.12, 5.1, "sparkle", "air", .69, .31],
  ["trailer-voice", "예고편 성우", "Trailer Voice", "film", 1, 1436, "Roger", .83, -4.7, "depth", "cinema", .39, .59],
  ["kawaii", "카와이", "Kawaii", "bow", 2, 1629, "Rachel", 1.17, 6.8, "sparkle", "pop", .76, .28],
  ["energetic-girl", "활기찬 소녀", "Energetic Girl", "crop", 3, 978, "Aria", 1.19, 3.4, "presence", "pop", .57, .38],
  ["narrator", "내레이터", "Narrator", "book", 4, 1264, "Roger", .92, -2.6, "warm", "room", .27, .72],
  ["monster", "몬스터", "Monster", "horns", 5, 1321, "Roger", .81, -8.5, "depth", "growl", .64, .47],
  ["child", "어린이", "Child", "cap", 6, 1134, "Rachel", 1.16, 7.5, "bright", "air", .48, .37],
  ["grandfather", "할아버지", "Grandfather", "beard", 7, 716, "Roger", .79, -3.3, "soft", "tremor", .36, .44],
  ["grandmother", "할머니", "Grandmother", "bun", 0, 745, "Rachel", .84, -1.8, "soft", "room", .33, .66],
  ["announcer", "아나운서", "Announcer", "broadcast", 6, 1028, "Roger", .98, -1.1, "presence", "studio", .13, .85],
  ["voice-actor", "성우", "Voice Actor", "mask", 7, 958, "Aria", 1.02, -.6, "clear", "studio", .56, .43],
  ["robot", "로봇", "Robot", "bot", 4, 1397, "Roger", 1.04, -1.9, "radio", "robot", .07, .92],
];

const trending = [
  ["gamer-girl", "게이머 소녀", "Gamer Girl", "headset", 4, 2847, "Aria", 1.18, 5.8, "presence", "headset", .74, .29],
  ["female-gamer", "여성 게이머", "Female Gamer", "visor", 5, 2362, "Rachel", 1.08, 1.8, "clear", "headset", .42, .49],
  ["retro-game-mic", "레트로 게임 마이크", "Retro Game Mic", "pixel", 6, 1928, "Aria", .97, 1.4, "telephone", "bitcrush", .18, .81],
  ["bass-mic", "베이스 마이크", "Bass Mic", "bass", 1, 1813, "Roger", .86, -6.2, "bass", "saturate", .25, .76],
  ["purple-hair-anime", "보라머리 애니", "Purple-Haired Anime", "fringe", 5, 1759, "Rachel", 1.09, 4, "bright", "shimmer", .61, .33],
  ["real-woman", "현실 여성", "Natural Woman", "bob", 3, 1684, "Aria", 1.01, .3, "clear", "natural", .16, .78],
  ["game-mic", "게임 마이크", "Game Mic", "pixel", 2, 1428, "Roger", 1.06, -1.5, "radio", "static", .10, .91],
  ["blonde-girl", "금발 소녀", "Blonde Girl", "twin", 1, 1356, "Rachel", 1.07, 2.7, "bright", "pop", .44, .51],
  ["warm-narrator", "따뜻한 내레이터", "Warm Narrator", "book", 7, 1291, "Aria", .94, -2.2, "warm", "soft-room", .23, .70],
  ["mint-singer", "민트 가수", "Mint Singer", "note", 6, 1186, "Aria", .96, 2.3, "sparkle", "shimmer", .53, .39],
  ["horror-monster", "공포 괴물", "Horror Monster", "fangs", 3, 1067, "Roger", .75, -10.2, "bass", "horror", .71, .35],
  ["golden-angel-girl", "황금 천사 소녀", "Golden Angel Girl", "halo", 1, 993, "Rachel", .91, 4.5, "soft", "choir", .37, .55],
];

const community = [
  ["young-man", "청년 남자", "Young Man", "quiff", 6, 219, "Roger", 1.06, 1.1, "clear", "studio", .24, .66],
  ["distorted-monster", "왜곡 괴물", "Distorted Monster", "fangs", 0, 186, "Roger", .73, -9.7, "depth", "horror", .78, .39],
  ["calm-woman", "차분한 여성", "Calm Woman", "swept", 4, 171, "Rachel", .89, -.8, "soft", "soft-room", .19, .84],
  ["twisted-sprout", "뒤틀린 새싹 소녀", "Twisted Sprout Girl", "sprout", 6, 143, "Aria", 1.14, 6.1, "sparkle", "shimmer", .68, .23],
  ["shadow-monster-girl", "어두운 괴물 소녀", "Shadow Monster Girl", "shadow", 5, 128, "Aria", .87, -5.2, "warm", "growl", .52, .36],
  ["cartoon-villain", "만화 악당 소녀", "Cartoon Villain Girl", "villain", 3, 114, "Rachel", 1.13, 3.7, "telephone", "pop", .81, .21],
];

const categories = {
  female: ["Human"], male: ["Human"],
  "anime-girl": ["High-Pitched", "Role play"], "trailer-voice": ["Deep", "Adventure"],
  kawaii: ["High-Pitched", "Fantasy"], "energetic-girl": ["High-Pitched", "Funny"],
  narrator: ["Deep", "Human"], monster: ["Horror", "Deep", "Fantasy"],
  child: ["High-Pitched", "Human"], grandfather: ["Deep", "Human", "Role play"], grandmother: ["Human", "Role play"],
  announcer: ["Human", "Devices"], "voice-actor": ["Human", "Role play"], robot: ["Robotic", "Sci-fi", "Devices"],
  "gamer-girl": ["High-Pitched", "FPS"], "female-gamer": ["Human", "FPS"],
  "retro-game-mic": ["Devices", "FPS", "Sci-fi"], "bass-mic": ["Deep", "Devices"],
  "purple-hair-anime": ["High-Pitched", "Fantasy"], "real-woman": ["Human"],
  "game-mic": ["FPS", "Devices", "Robotic"], "blonde-girl": ["Human", "High-Pitched"],
  "warm-narrator": ["Human", "Deep", "Adventure"], "mint-singer": ["Musical", "High-Pitched"],
  "horror-monster": ["Horror", "Deep", "Scream"], "golden-angel-girl": ["Fantasy", "Musical", "Adventure"],
  "young-man": ["Human", "Adventure"], "distorted-monster": ["Horror", "Scream", "Deep"],
  "calm-woman": ["Human", "Role play"], "twisted-sprout": ["High-Pitched", "Fantasy", "Funny"],
  "shadow-monster-girl": ["Deep", "Fantasy", "Sci-fi"], "cartoon-villain": ["Funny", "Scream", "Role play"],
};

function voiceCards(rows) {
  return rows.map(([id, ko, en, art, palette, likes, base, speed, pitch, tone, effect, style, stability]) =>
    ({ id, ko, en, art, palette, likes, base, speed, pitch, tone, effect, style, stability, tags: categories[id] }));
}

export const standardVoices = voiceCards(standard);
export const officialVoices = voiceCards(official);
export const trendingVoices = voiceCards(trending);
export const communityVoices = voiceCards(community);
export const audioVoices = [...standardVoices, ...officialVoices, ...trendingVoices, ...communityVoices];
export const voicesById = new Map(audioVoices.map(voice => [voice.id, voice]));
