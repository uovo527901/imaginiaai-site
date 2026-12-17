const palettes = [
  ["#502750", "#fa8dbb", "#623888"], ["#543822", "#ffd18b", "#b96c42"],
  ["#45295e", "#fbb1db", "#db62a5"], ["#563030", "#ffa99c", "#6e3936"],
  ["#213958", "#97d4fd", "#35497b"], ["#312c65", "#c1b0ff", "#925bde"],
  ["#184442", "#a4efd7", "#398a83"], ["#344c4f", "#d5e6da", "#73849c"],
];

const marks = {
  film: "M9 19h27v15H9zm1-1-2-7 27-7 2 7zM13 10l5 5m5-8 5 5m-11 12h12m-12 5h9",
  book: "M22 13c-5-4-11-5-16-3v22c7-2 12-1 16 3 4-4 10-5 16-3V10c-5-2-11-1-16 3v22m-11-18c2 0 4 0 7 2m8 0c2-2 5-2 7-2m-22 6c3 0 5 0 7 2m8 0c2-1 4-2 7-2",
  bass: "M10 10h25v25H10zm12 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm0-6h.01M17 31h10M6 15v15m33-15v15",
  broadcast: "M22 25a4 4 0 0 0 4-4v-6a4 4 0 0 0-8 0v6a4 4 0 0 0 4 4zm-8-5a8 8 0 0 0 16 0m-8 8v6m-5 0h10M11 13a10 10 0 0 0 0 13m22-13a10 10 0 0 1 0 13",
  mask: "M8 10c7 3 11 3 16 0v8c0 6-4 10-8 10s-8-4-8-10zm5 8h.01m6 0h.01m-5 5h4m10-4a16 16 0 0 0 8-2v8c0 6-4 10-8 10-2 0-4-1-5-3m4-6h.01m5-1h.01m-5 5 4-1",
  pixel: "M9 15h26v15H9zM13 11h18v4M16 20v6m-3-3h6m7 0h.01m5-3h.01m-16 14h14",
  note: "M18 28V12l14-3v16M18 16l14-3m-14 15c0 5-10 7-10 2 0-4 10-7 10-2zm14-3c0 5-10 7-10 2 0-4 10-7 10-2z",
};

const hairShapes = {
  bob: "M12 31Q6 9 23 9c10 0 13 10 9 23l-5 2 2-13-8-5-6 8 2 10z",
  crop: "M13 24Q9 10 24 10l9 4-1 9-5-5-5 3v-3l-8 6z",
  twin: "M14 18C2 14 3 35 7 37l7-14m16-5c12-4 11 17 7 19l-7-14M12 25Q8 9 23 9q12 0 10 16l-6-6-7 3 1-5z",
  bow: "M12 32Q7 9 23 9q13 0 9 24l-6-2 3-9-8-6-6 9 3 7zM29 11l6-4 1 8-7-2-5 3v-8z",
  cap: "M11 20q-1-11 12-11 8 0 10 9l6 2v3H11z",
  beard: "M12 22Q9 9 22 9q13 0 11 12l-6-7-10 2zm2 5 6 4 4-2 6-2-2 8-6 5-6-4z",
  bun: "M19 12c-9-10 14-13 11-1l-3 3M12 23c-5-18 27-16 20 0l-7-6-13 7z",
  headset: "M12 23Q8 7 24 10l8 4v9l-9-5-11 5z",
  visor: "M12 32Q6 9 24 9l12 10-4 13-5 2V18l-10 4-1 11z",
  fringe: "M11 31Q5 9 23 8c10 0 14 9 9 24l-4 2 2-12-5-6-9 12 1-8-4 9z",
  halo: "M11 32Q8 12 22 12c11 0 13 9 11 20l-6-2 3-7-9-4-5 5 1 9z",
  quiff: "M12 24Q8 12 19 11l5-5 5 4 5 2-2 11-4-6-4 3-1-4-8 7z",
  swept: "M11 31Q6 13 18 9c13-5 19 6 16 19l-7 7 2-14-8-5-6 10 3 10z",
  sprout: "M12 32Q6 10 21 11L18 5q4 0 5 5 3-7 8-6-1 5-6 7 13 2 7 24l-5-4 2-11-8 4v-5l-6 7 2 8z",
  shadow: "m11 32-1-19 1-7 7 5q5-2 9 0l5-5 2 8-1 18-6 2 2-13-6-5-7 9 1 10z",
  villain: "M10 30 9 13l5 3 4-8 6 4 6-5 6 8-4 17-5 2 2-13-7 2 2-7-9 8 2 10z",
};

const sound = (id, ko, en, plays, palette, tags, mark) => ({ id, ko, en, plays, palette, tags, mark });

export const soundCards = [
  sound("greeting", "인사 캐릭터", "Greeting Character", 4562, 2, ["Anime", "Uwu", "Random"], "M8 11h28v20H23l-7 6v-6H8zM16 20h.01m12 0h.01m-9 5q3 4 6 0"),
  sound("meme-boom", "밈 쿵 소리", "Meme Boom", 4291, 5, ["Memes", "Brainrot", "Sfx", "Sigma"], "M3 22h7l4-10 5 21 5-29 5 33 5-15h7"),
  sound("sharp-fart", "날카로운 방귀", "Sharp Fart", 3574, 1, ["Farts", "Memes"], "M25 4 8 25h13l-2 15 17-22H23z"),
  sound("boss-arrival", "게임 보스 등장", "Game Boss Arrival", 3271, 3, ["Games", "Sfx", "Sigma"], "m8 12 8 5 6-10 6 10 8-5-4 17H12zm4 22h20m-10-14v4"),
  sound("dog-bark", "강아지 짖음", "Dog Bark", 2983, 4, ["Random", "Sfx"], "M22 24c-3-4-6-2-8 1-1 2-1 3-5 6-5 6 1 9 7 6 4-2 7-2 11 0 6 3 11-1 7-6-3-3-4-3-5-6-2-3-5-5-7-1zM8 19a4 6-25 1 0-3-8 4 6-25 1 0 3 8zm9-4a4 6-10 1 0-2-10 4 6-10 1 0 2 10zm10 0a4 6 10 1 0 2-10 4 6 10 1 0-2 10zm9 4a4 6 25 1 0 3-8 4 6 25 1 0-3 8z"),
  sound("wet-fart", "젖은 방귀", "Wet Fart", 2487, 6, ["Farts", "Memes"], "M21 6c-1 5-3 7-8 13-6 8 0 15 8 15 8 0 14-7 8-15-5-6-7-8-8-13zm-5 20c1 2 2 3 5 3M33 8l4 5m-3 5 5 1"),
  sound("game-explosion", "게임 폭발", "Game Explosion", 2364, 1, ["Games", "Sfx"], "m22 5 4 11 12-5-5 12 6 5-12 2-3 9-6-9-10 3 3-10-6-5 12-2z"),
  sound("surprise", "놀람 소리", "Surprise", 2093, 2, ["Anime", "Random", "Uwu"], "M22 8v14m0 7v2M10 17l-4-4m27 4 4-4m-2 13h5M9 26H4"),
  sound("cartoon-pop", "만화 효과음", "Cartoon Sound Effect", 1935, 6, ["Anime", "Sfx", "Clap"], "M5 29h8l4-12 5 9 6-15 4 11h7m-29-9 2 2m23 11 2 2"),
  sound("metal-pipe", "금속 파이프 떨어지는 소리", "Metal Pipe Drop", 1832, 7, ["Memes", "Sfx", "Brainrot"], "m11 27 16-17 8 7-16 17zm0 0 8 7m10-9 4 4m-5 4 2 5"),
  sound("startled-man", "놀란 남자 소리", "Startled Man", 1786, 4, ["Comedians", "Random"], "M11 17a11 11 0 1 1 0 9m7-9h.01m8 0h.01m-4 6c6 0 6 8 0 8s-6-8 0-8zM7 13l-3-3"),
  sound("male-scream", "남자 비명", "Male Scream", 1589, 3, ["Scream", "Memes"], "M6 24h5l4-6 4 12 4-20 5 24 5-14 4 4h2"),
];

export const communitySoundCards = [
  sound("laughing-man", "웃는 아저씨", "Laughing Man", 321, 1, ["Laugh", "Comedians"], "M10 23a12 12 0 1 1 24 0 12 12 0 1 1-24 0zm6-3 2-2 2 2m4 0 2-2 2 2m-12 5h12c-1 6-10 6-12 0z"),
  sound("serious-man", "진지한 아저씨", "Serious Man", 254, 4, ["Politics", "Sigma", "Comedians"], marks.broadcast),
  sound("cowboy", "카우보이", "Cowboy", 216, 3, ["Random", "Games"], "m5 28 9-4 2-11 7 3 5-4 3 12 8 4c-8 5-22 5-34 0zm10-5h15"),
  sound("go-to-bed", "자러 가", "Go to Bed", 205, 5, ["Memes", "Uwu"], "M30 27C18 27 17 16 21 9 11 11 7 22 12 30c6 9 20 7 24-3zm-1-13h8l-7 6h7"),
  sound("calm-down", "차분해져", "Calm Down", 188, 6, ["Random", "Politics"], "M6 23c5-11 10 11 16 0s10 11 16 0M10 30c4-5 7 6 12 0s8 6 12 0"),
  sound("game-streamer", "게임 스트리머", "Game Streamer", 162, 2, ["Games", "Clap", "Laugh", "Brainrot"], marks.pixel),
];

export function createAudioArt(jsx, jsxs) {
  function Art({ card, sound }) {
    const [background, ink, hair] = palettes[card.palette];
    const mark = sound ? card.mark : marks[card.art];
    const person = hairShapes[card.art];
    const robot = card.art === "bot";
    return jsxs("svg", { className: sound ? "toast-audio-thumb" : "toast-audio-avatar", viewBox: "0 0 44 44",
      "aria-hidden": true, style: { "--art-bg": background, "--art-ink": ink }, children: [
        jsx("circle", { cx: 22, cy: 22, r: 18.5, fill: "none", stroke: ink, opacity: .24, strokeDasharray: sound ? "1 2" : undefined }),
        jsx("path", { d: "M6 13h4m-2-2v4m26 18h4m-2-2v4", stroke: ink, opacity: .52 }),
        mark ? jsx("path", { className: "toast-audio-mark", d: mark, fill: "none", stroke: ink, strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }) :
          person ? jsxs("g", { children: [
            jsx("path", { d: "M7 44q1-12 15-12t15 12z", fill: ink }),
            jsx("path", { d: "M16 31h12v8l-6 3-6-3z", fill: hair }),
            jsx("ellipse", { cx: 22, cy: 23.5, rx: 9, ry: 11, fill: "#ffe2c9" }),
            jsx("path", { d: person, fill: hair, stroke: ink, strokeWidth: .45 }),
            jsx("path", { d: "M18 24h.01m8 0h.01m-6 5q2 1 4 0", fill: "none", stroke: "#33263f", strokeWidth: 1.55, strokeLinecap: "round" }),
            card.art === "bun" && jsx("path", { d: "M15 22h6v5h-6zm8 0h6v5h-6zm-2 2h2", fill: "none", stroke: hair }),
            card.art === "halo" && jsx("ellipse", { cx: 23, cy: 8, rx: 8, ry: 2.5, fill: "none", stroke: ink, strokeWidth: 1.7 }),
            card.art === "headset" && jsx("path", { d: "M12 26v-8c0-11 19-11 19 0v10l-5 2", fill: "none", stroke: ink, strokeWidth: 2.3, strokeLinecap: "round" }),
            card.art === "visor" && jsx("path", { d: "M15 21h15l-2 6h-4l-2-2-2 2h-4z", fill: hair, stroke: ink }),
          ] }) : jsxs("g", { children: [
            jsx("path", { d: robot ? "M12 16h20v16H12zm10 0v-5m-13 9h3m20 0h3m-17 7h8" :
              card.art === "fangs" ? "M8 28 9 13l7 3 6-5 6 5 7-3 1 15-5 7H13z" : "m10 19 1-10 8 7h6l8-7 1 10 3 9-7 7H14l-7-7z",
              fill: robot ? "none" : hair, stroke: ink, strokeWidth: 1.65, strokeLinejoin: "round" }),
            jsx("path", { d: robot ? "M17 22h.01m10 0h.01m-5-12h.01" : "m15 22 4 2m6 0 4-2m-11 7h8l-2 4-2-3-2 3z", stroke: ink, strokeWidth: 2.2, strokeLinecap: "round", fill: "none" }),
          ] }),
      ] });
  }
  return Art;
}
