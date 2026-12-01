import { cameraKeyframes } from "./previs-camera.mjs";

export const blenderPathDuration = cameraKeyframes.at(-1);
export const blenderPathSteps = 40;
const vector = value => Array.isArray(value) && value.length === 3 && value.every(axis => Number.isFinite(axis) && Math.abs(axis) <= 1e9);
const fromBlender = ([right, depth, up]) => [right, up, -depth];
const rounded = value => Number(value.toFixed(3));
const unit = direction => {
  const length = Math.hypot(...direction);
  return length ? direction.map(axis => axis / length) : undefined;
};
const interpolate = (start, end, mix) => start.map((axis, index) => axis + mix * (end[index] - axis));

export function blenderCameraPreset(keyframes, convert = fromBlender) {
  if (!Array.isArray(keyframes) || !keyframes.length || keyframes.length > 10000) throw new Error("Invalid camera keyframes.");
  const frames = keyframes.map(frame => {
    if (!Number.isFinite(frame?.time) || Math.abs(frame.time) > 1e9 || !vector(frame.position) ||
        (frame.direction !== undefined && !vector(frame.direction))) throw new Error("Invalid camera keyframe.");
    return { time: frame.time, position: convert(frame.position), direction: frame.direction && unit(convert(frame.direction)) };
  }).sort((first, second) => first.time - second.time);
  if (frames.some((frame, index) => index && frame.time === frames[index - 1].time)) throw new Error("Duplicate camera times.");

  const start = frames[0];
  const span = frames.at(-1).time - start.time;
  let next = 1;
  const samples = Array.from({ length: blenderPathSteps + 1 }, (_, step) => {
    if (!span) return start;
    const time = start.time + span * (step / blenderPathSteps);
    while (next < frames.length - 1 && frames[next].time < time) next++;
    const before = frames[next - 1];
    const after = frames[next];
    const mix = step === blenderPathSteps ? 1 : Math.max(0, Math.min(1, (time - before.time) / (after.time - before.time)));
    const direction = before.direction && after.direction && unit(interpolate(before.direction, after.direction, mix));
    return { position: interpolate(before.position, after.position, mix), direction };
  });
  const offsets = samples.map(({ position }) => position.map((axis, index) => axis - start.position[index]));
  const extent = Math.max(...offsets.map(offset => Math.hypot(...offset))) || 1;
  const normalized = offsets.map(offset => offset.map(axis => axis / extent));
  const indexes = cameraKeyframes.map(time => time / blenderPathDuration * blenderPathSteps);
  const directions = indexes.map(index => samples[index].direction?.map(rounded));
  return {
    label: "Blender Camera",
    positions: indexes.map((index, marker) => {
      const [right, up, depth] = samples[index].position.map(rounded);
      const direction = directions[marker];
      return `X ${right} · Y ${up} · Z ${depth}${direction ? ` · Facing ${direction.join(", ")}` : ""}`;
    }),
    guide: { positions: indexes.map(index => normalized[index].map(rounded)), ...(directions.every(Boolean) && { directions }) },
    position(progress) {
      const step = Math.max(0, Math.min(1, progress)) * blenderPathSteps;
      const before = Math.floor(step);
      const [right, up, depth] = interpolate(normalized[before], normalized[Math.ceil(step)], step - before);
      return [2 * right, 2 * up, 6 + 2 * depth];
    },
  };
}

export async function readBlenderCamera(file, extension, signal) {
  if (extension === "json") {
    const parsed = JSON.parse(await file.text());
    return blenderCameraPreset(parsed?.keyframes);
  }

  const buffer = await file.arrayBuffer();
  signal.throwIfAborted();
  const keyframes = await new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./blender-fbx.mjs", import.meta.url), { type: "module" });
    const finish = (action, result) => {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      worker.terminate();
      action(result);
    };
    const fail = () => finish(reject, new Error("Could not read FBX camera."));
    const abort = () => finish(reject, signal.reason);
    const timeout = setTimeout(fail, 10_000);
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = event => event.data ? finish(resolve, event.data) : fail();
    worker.onerror = fail;
    worker.postMessage(buffer, [buffer]);
  });
  return blenderCameraPreset(keyframes, position => position);
}
