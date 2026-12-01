import { drawPresetCamera } from "./previs-camera.mjs";

const duration = 2_000;
const frameRate = 15;
const takes = ["push", "left", "pull", "right"];

function chooseCameraMove(prompt, take) {
  const direction = /\b(?:pan|move|slide)\s+(left|right)\b/i.exec(prompt)?.[1].toLowerCase();
  const requested = direction ?? (/\b(?:zoom out|pull (?:back|out))\b/i.test(prompt) ? "pull"
    : /\b(?:zoom in|push in)\b/i.test(prompt) ? "push" : undefined);
  return takes[(take + (requested ? takes.indexOf(requested) : 0)) % takes.length];
}

function cameraFrame(move, progress) {
  if (move === "left" || move === "right") {
    return { zoom: 1.15, horizontal: move === "left" ? .9 - .8 * progress : .1 + .8 * progress };
  }
  return { zoom: 1 + .15 * (move === "push" ? progress : 1 - progress), horizontal: .5 };
}

export function recordPrevis(image, frame, prompt, take, signal, preset) {
  if (signal.aborted) throw signal.reason;
  const { naturalWidth, naturalHeight } = image;
  const [across, down] = frame ?? [naturalWidth, naturalHeight];
  const scale = Math.min(480 / Math.min(across, down), 1120 / Math.max(across, down));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, 2 * Math.round(across * scale / 2));
  canvas.height = Math.max(2, 2 * Math.round(down * scale / 2));
  if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
    throw new Error("This browser does not support video previews.");
  }
  const mimeType = ["video/mp4", "video/webm;codecs=vp8", "video/webm"]
    .find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error("This browser does not support video previews.");

  const context = canvas.getContext("2d", { alpha: false });
  const sourceScale = Math.min(naturalWidth / canvas.width, naturalHeight / canvas.height);
  const cropWidth = canvas.width * sourceScale;
  const cropHeight = canvas.height * sourceScale;
  const centerX = (naturalWidth - cropWidth) / 2;
  const centerY = (naturalHeight - cropHeight) / 2;
  const still = document.createElement("canvas");
  still.width = canvas.width;
  still.height = canvas.height;
  still.getContext("2d", { alpha: false }).drawImage(image, centerX, centerY, cropWidth, cropHeight, 0, 0, still.width, still.height);
  const move = chooseCameraMove(prompt, take);
  const draw = preset ? drawPresetCamera(context, still, preset) : progress => {
    const eased = progress * progress * (3 - 2 * progress);
    const { zoom, horizontal } = cameraFrame(move, eased);
    const width = still.width / zoom;
    const height = still.height / zoom;
    context.drawImage(still, (still.width - width) * horizontal, (still.height - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
  };
  draw(0);

  return new Promise((resolve, reject) => {
    let stream;
    let recorder;
    let frames;
    let end;
    const chunks = [];
    const cleanup = () => {
      clearInterval(frames);
      clearTimeout(end);
      stream?.getTracks().forEach(track => track.stop());
      signal.removeEventListener("abort", cancel);
    };
    const cancel = () => { cleanup(); reject(signal.reason); };
    try {
      stream = canvas.captureStream(frameRate);
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 450_000 });
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => { cleanup(); reject(new Error("Could not record the preview.")); };
      recorder.onstop = () => {
        cleanup();
        if (chunks.length) resolve(new Blob(chunks, { type: recorder.mimeType || mimeType }));
        else reject(new Error("The browser did not record a preview."));
      };
      signal.addEventListener("abort", cancel, { once: true });
      recorder.start();
      const started = performance.now();
      const interval = 1000 / frameRate;
      const motionDuration = preset ? duration - interval : duration;
      frames = setInterval(() => draw(Math.min((performance.now() - started) / motionDuration, 1)), interval);
      end = setTimeout(() => {
        clearInterval(frames);
        if (recorder.state !== "inactive") recorder.stop();
      }, duration);
    } catch {
      cleanup();
      reject(new Error("Could not start recording the preview in this browser."));
    }
  });
}
