const speechRate = 24_000;

const tones = {
  clear: [["highpass", 75], ["peaking", 2600, 2]],
  sparkle: [["highpass", 150], ["highshelf", 2800, 5]],
  bright: [["highpass", 115], ["peaking", 3100, 4]],
  presence: [["highpass", 95], ["peaking", 1850, 4]],
  depth: [["lowshelf", 240, 5], ["lowpass", 3100]],
  bass: [["lowshelf", 220, 8], ["lowpass", 2200]],
  warm: [["peaking", 270, 3], ["highshelf", 3300, -3]],
  soft: [["highpass", 85], ["highshelf", 2000, -5]],
  radio: [["highpass", 420], ["lowpass", 2550], ["peaking", 950, 5]],
  telephone: [["highpass", 540], ["lowpass", 1900]],
};

function stretchForPitch(samples, ratio) {
  const hop = 480;
  if (samples.length < hop * 2) return samples;
  const stretched = new Float32Array(Math.ceil(samples.length * ratio));
  stretched.set(samples.subarray(0, hop * 2));
  for (let position = hop; position < stretched.length; position += hop) {
    const expected = Math.round(position / ratio);
    let best = expected;
    let score = 0;
    if (expected + hop + 120 < samples.length) {
      for (let candidate = Math.max(0, expected - 120); candidate <= expected + 120; candidate += 6) {
        let product = 0;
        let energy = .00001;
        for (let offset = 0; offset < hop && position + offset < stretched.length; offset += 4) {
          const sample = samples[candidate + offset];
          product += stretched[position + offset] * sample;
          energy += sample * sample;
        }
        const similarity = product / Math.sqrt(energy);
        if (similarity > score) {
          score = similarity;
          best = candidate;
        }
      }
    }
    for (let offset = 0; offset < hop * 2 && position + offset < stretched.length; offset++) {
      const mix = Math.min(1, offset / hop);
      const sample = samples[best + offset] ?? 0;
      stretched[position + offset] = stretched[position + offset] * (1 - mix) + sample * mix;
    }
  }
  return stretched;
}

function filter(context, source, type, frequency, gain = 0, quality = .75) {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = quality;
  node.gain.value = gain;
  source.connect(node);
  return node;
}

function level(context, source, amount) {
  const node = context.createGain();
  node.gain.value = amount;
  source.connect(node);
  return node;
}

function shape(context, source, transform) {
  const node = context.createWaveShaper();
  node.curve = Float32Array.from({ length: 1025 }, (_, index) => transform(index / 512 - 1));
  source.connect(node);
  return node;
}

function modulation(context, target, frequency, amount) {
  const oscillator = context.createOscillator();
  oscillator.frequency.value = frequency;
  level(context, oscillator, amount).connect(target);
  oscillator.start();
}

function echo(context, source, output, time, gain, wobble = 0) {
  const delay = context.createDelay(.5);
  delay.delayTime.value = time;
  if (wobble) modulation(context, delay.delayTime, 1.4, wobble);
  source.connect(delay);
  level(context, delay, gain).connect(output);
}

function noise(context, duration) {
  const buffer = context.createBuffer(1, Math.ceil(duration * context.sampleRate), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let seed = 7919;
  for (let index = 0; index < samples.length; index++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    samples[index] = seed / 2147483648 - 1;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  return source;
}

const reflections = {
  air: [[.031, .14]], pop: [[.046, .18]], room: [[.054, .13], [.091, .07]],
  "soft-room": [[.075, .15], [.131, .07]], cinema: [[.093, .22], [.178, .12]],
  growl: [[.114, .27], [.211, .19]], horror: [[.137, .30], [.271, .23], [.349, .12]],
  shimmer: [[.025, .25, .004], [.078, .13, .002]], choir: [[.033, .28, .005], [.121, .22], [.23, .16]],
};

export async function renderVoice(blob, profile) {
  const decoder = new OfflineAudioContext(1, 1, speechRate);
  const decoded = await decoder.decodeAudioData(await blob.arrayBuffer());
  const ratio = 2 ** (profile.pitch / 12);
  const samples = stretchForPitch(decoded.getChannelData(0), ratio);
  const taps = reflections[profile.effect] ?? [];
  const tail = taps.at(-1)?.[0] ?? .02;
  const context = new OfflineAudioContext(1, Math.ceil(samples.length / ratio + speechRate * tail), speechRate);
  const source = context.createBufferSource();
  source.buffer = context.createBuffer(1, samples.length, speechRate);
  source.buffer.copyToChannel(samples, 0);
  source.playbackRate.value = ratio;
  let voice = source;
  for (const [type, frequency, gain] of tones[profile.tone]) voice = filter(context, voice, type, frequency, gain);
  const { effect } = profile;
  if (["growl", "horror", "saturate", "headset", "robot", "static", "bitcrush"].includes(effect)) {
    const drive = effect === "horror" ? 4.4 : ["growl", "bitcrush"].includes(effect) ? 3 : 1.9;
    voice = shape(context, voice, value => effect === "bitcrush"
      ? Math.round(Math.tanh(value * drive) * 14) / 14 : Math.tanh(value * drive));
  }
  if (["tremor", "growl", "horror", "robot"].includes(effect)) {
    const rate = { tremor: 4.6, growl: 29, horror: 37, robot: 62 }[effect];
    voice = level(context, voice, effect === "robot" ? .49 : .78);
    modulation(context, voice.gain, rate, effect === "robot" ? .46 : .22);
  }
  const output = context.createDynamicsCompressor();
  output.threshold.value = -14;
  output.ratio.value = 4;
  output.connect(context.destination);
  level(context, voice, .78).connect(output);
  for (const [time, gain, wobble] of taps) echo(context, voice, output, time, gain, wobble);
  if (["robot", "static", "bitcrush", "headset"].includes(effect)) {
    const hiss = noise(context, samples.length / ratio / speechRate);
    const gate = context.createGain();
    gate.gain.value = 0;
    const envelope = filter(context, shape(context, voice, Math.abs), "lowpass", 24);
    level(context, envelope, effect === "static" ? .22 : .12).connect(gate.gain);
    filter(context, hiss, "bandpass", effect === "headset" ? 2700 : 1650).connect(gate);
    gate.connect(output);
    hiss.start();
  }
  source.start();
  return waveBlob(await context.startRendering());
}

export function waveBlob(buffer) {
  const samples = buffer.getChannelData(0);
  const wav = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const tag = (offset, value) => [...value].forEach((char, index) => wav.setUint8(offset + index, char.charCodeAt(0)));
  tag(0, "RIFF");
  wav.setUint32(4, wav.byteLength - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, buffer.sampleRate, true);
  wav.setUint32(28, buffer.sampleRate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  tag(36, "data");
  wav.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => wav.setInt16(44 + index * 2, Math.max(-1, Math.min(1, sample)) * 32767, true));
  return new Blob([wav.buffer], { type: "audio/wav" });
}

function strike(context, node, start, duration, amplitude, attack = .009) {
  const output = level(context, node, .0001);
  output.gain.setValueAtTime(.0001, start);
  output.gain.exponentialRampToValueAtTime(amplitude, start + attack);
  output.gain.exponentialRampToValueAtTime(.0001, start + duration);
  output.connect(context.destination);
}

function drop(context, type, start, duration, from, to, amplitude, color, attack) {
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration * .81);
  strike(context, color ? filter(context, oscillator, ...color) : oscillator, start, duration, amplitude, attack);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function burst(context, start, duration, frequency, resonance, amplitude) {
  const source = noise(context, duration);
  strike(context, filter(context, source, "bandpass", frequency, 0, resonance), start, duration, amplitude, .003);
  source.start(start);
}

const vowels = {
  ah: [790, 1220, 2550], ee: [300, 2300, 2900], oh: [460, 870, 2440],
  eh: [550, 1900, 2580], uh: [600, 1100, 2360], oo: [320, 760, 2300],
};

function vocal(context, start, duration, pitch, peak, end, vowel, volume = .5) {
  const oscillator = context.createOscillator();
  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(pitch, start);
  oscillator.frequency.exponentialRampToValueAtTime(peak, start + duration * .29);
  oscillator.frequency.exponentialRampToValueAtTime(end, start + duration);
  modulation(context, oscillator.detune, 6.1, 24);
  const output = context.createGain();
  const amplitudes = [.86, .53, .31];
  vowels[vowel].forEach((frequency, index) =>
    level(context, filter(context, oscillator, "bandpass", frequency, 0, 3.5 + index * 1.6), amplitudes[index]).connect(output));
  strike(context, output, start, duration, volume, Math.min(.028, duration * .18));
  burst(context, start, duration * .38, 2250, .8, volume * .3);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

const sounds = {
  greeting: [.76, context => {
    vocal(context, 0, .23, 280, 415, 360, "ah", .65);
    vocal(context, .225, .40, 350, 490, 285, "ee", .61);
  }],
  "meme-boom": [1.25, context => {
    drop(context, "sine", 0, 1.1, 133, 30, .82);
    drop(context, "triangle", 0, .48, 192, 38, .24);
    burst(context, 0, .22, 145, .8, .35);
  }],
  "sharp-fart": [.48, context => {
    drop(context, "sawtooth", 0, .41, 147, 79, .57, ["lowpass", 660]);
    burst(context, .01, .25, 570, .7, .57);
  }],
  "boss-arrival": [1.6, context => {
    for (const [start, pitch] of [[0, 82], [.24, 92], [.48, 77], [.74, 54]]) {
      drop(context, "sawtooth", start, .74, pitch, pitch * .82, .31, ["lowpass", 410], .035);
      drop(context, "triangle", start, .67, pitch * 1.5, pitch * 1.38, .23, undefined, .022);
    }
    burst(context, .74, .75, 115, .6, .25);
  }],
  "dog-bark": [.92, context => {
    for (const [start, pitch] of [[0, 247], [.39, 288]]) {
      for (const formant of [550, 1430]) drop(context, "sawtooth", start, .28, pitch, pitch * .52, .33, ["bandpass", formant, 0, 2.8], .025);
      burst(context, start + .015, .19, 870, 1.15, .55);
    }
  }],
  "wet-fart": [.97, context => {
    for (const [start, pitch] of [[0, 78], [.13, 93], [.30, 70], [.44, 62], [.57, 56]]) {
      drop(context, "sawtooth", start, .31, pitch, pitch * .65, .35, ["lowpass", 390]);
      burst(context, start, .21, pitch * 5.4, 1.7, .41);
    }
  }],
  "game-explosion": [1.55, context => {
    const rumble = noise(context, 1.5);
    const low = filter(context, rumble, "lowpass", 480);
    low.frequency.exponentialRampToValueAtTime(75, 1.4);
    strike(context, low, 0, 1.5, 1.9, .013);
    rumble.start();
    drop(context, "sine", 0, 1.32, 96, 27, .86);
    burst(context, 0, .38, 1160, .62, .75);
  }],
  surprise: [.58, context => {
    vocal(context, 0, .45, 330, 690, 390, "eh", .71);
    drop(context, "sine", .06, .24, 830, 1480, .22);
  }],
  "cartoon-pop": [.76, context => {
    for (const [start, from, to] of [[0, 340, 830], [.19, 550, 1310], [.36, 720, 260]]) {
      drop(context, "triangle", start, .28, from, to, .43);
      burst(context, start, .115, 1350 + from, .95, .48);
    }
  }],
  "metal-pipe": [2.28, context => {
    for (const [index, time] of [0, .24, .39, .52].entries()) {
      const duration = 1.64 - index * .23;
      burst(context, time, .082, 3500, .82, .57 / (index + 1));
      for (const [pitch, strength] of [[478, .5], [729, .33], [1265, .20], [1916, .16], [2893, .12]]) {
        drop(context, "sine", time, duration, pitch * (1 - index * .012), pitch * .997, strength / (index + 1), undefined, .002);
      }
    }
  }],
  "startled-man": [.72, context => {
    burst(context, 0, .10, 1280, .8, .42);
    vocal(context, .055, .49, 142, 365, 154, "oh", .96);
    vocal(context, .37, .24, 177, 230, 105, "ah", .43);
  }],
  "male-scream": [1.33, context => {
    vocal(context, .02, 1.22, 165, 690, 117, "ah", 1.17);
    drop(context, "triangle", .04, .37, 265, 690, .16);
    burst(context, .26, .83, 2050, .78, .55);
  }],
  "laughing-man": [1.38, context => {
    for (const [index, start] of [0, .23, .43, .65, .85, 1.04].entries()) {
      vocal(context, start, .29, 155 - index * 6, 232 - index * 10, 127 - index * 7, index % 2 ? "oh" : "ah", .74 - index * .073);
    }
  }],
  "serious-man": [1.02, context => {
    vocal(context, 0, .35, 104, 126, 96, "eh", .56);
    vocal(context, .33, .26, 100, 103, 92, "uh", .63);
    vocal(context, .56, .4, 111, 134, 76, "ah", .63);
  }],
  cowboy: [1.16, context => {
    vocal(context, 0, .29, 177, 255, 197, "ee", .78);
    vocal(context, .25, .54, 130, 305, 112, "ah", .85);
    drop(context, "sine", .62, .42, 420, 595, .20);
  }],
  "go-to-bed": [1.22, context => {
    vocal(context, 0, .28, 153, 166, 135, "oh", .49);
    vocal(context, .31, .24, 161, 172, 145, "oo", .42);
    vocal(context, .61, .54, 144, 152, 92, "eh", .48);
  }],
  "calm-down": [1.34, context => {
    vocal(context, 0, .51, 199, 221, 159, "ah", .43);
    vocal(context, .55, .71, 179, 188, 119, "oo", .52);
    burst(context, .5, .62, 1530, .6, .20);
  }],
  "game-streamer": [1.47, context => {
    vocal(context, 0, .38, 160, 365, 220, "eh", .58);
    vocal(context, .29, .69, 188, 410, 119, "oh", .75);
    sounds.applause[1](context);
  }],
  applause: [1.28, context => {
    for (const [index, start] of [0, .034, .112, .197, .201, .31, .388, .48, .53, .588, .691, .808, .89, .96, 1.02].entries()) {
      burst(context, start, .14, 1050 + (index * 487) % 1960, .68, .46 - index * .019);
      burst(context, start + .008, .1, 560, .95, .13);
    }
  }],
  bell: [2.1, context => {
    for (const [frequency, duration, amount] of [[643, 2, .65], [1286, 1.2, .24], [1541, .84, .16], [2116, .31, .11]]) {
      drop(context, "sine", 0, duration, frequency, frequency, amount);
    }
  }],
};

export async function renderSound(id) {
  const [duration, synth] = sounds[id];
  const context = new OfflineAudioContext(1, Math.ceil(speechRate * duration), speechRate);
  synth(context);
  const buffer = await context.startRendering();
  const samples = buffer.getChannelData(0);
  const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  if (peak > .95) samples.forEach((sample, index) => { samples[index] = sample * .95 / peak; });
  return buffer;
}
