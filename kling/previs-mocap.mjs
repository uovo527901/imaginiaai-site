import { Vector3 } from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";
import { captureLimit, captureRate, createPoseSolver } from "./previs-mocap-pose.mjs";

const visionRoot = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";
const modelAssetPath = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const landmarkIndices = {
  leftshoulder: 11, rightshoulder: 12, leftelbow: 13, rightelbow: 14, leftwrist: 15, rightwrist: 16,
  lefthip: 23, righthip: 24, leftknee: 25, rightknee: 26, leftankle: 27, rightankle: 28, lefttoe: 31, righttoe: 32,
};

let visionFiles;
async function openDetector() {
  visionFiles ??= import(`${visionRoot}/vision_bundle.mjs`).then(async ({ FilesetResolver, PoseLandmarker }) => ({
    PoseLandmarker, files: await FilesetResolver.forVisionTasks(`${visionRoot}/wasm`),
  })).catch(error => { visionFiles = undefined; throw error; });
  const { PoseLandmarker, files } = await visionFiles;
  return PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath, delegate: "CPU" }, runningMode: "VIDEO", numPoses: 1,
  });
}

function trackPose(video) {
  const solve = createPoseSolver(.68, true);
  let origin, scale, baselineDepth;
  return ({ landmarks: [image], worldLandmarks: [world] }) => {
    if (!image || !world) return;
    const reliable = index => (image[index]?.visibility ?? 0) >= .5;
    if (![11, 12, 23, 24].every(reliable)) return;
    const point = index => {
      if (!reliable(index)) return;
      const { x, y, z } = world[index];
      return [x, y, z].every(Number.isFinite) ? new Vector3(x, -y, -z) : undefined;
    };
    const source = Object.fromEntries(Object.entries(landmarkIndices).map(([name, index]) => [name, point(index)]));
    if (![source.leftshoulder, source.rightshoulder, source.lefthip, source.righthip].every(Boolean)) return;
    source.hips = source.lefthip.clone().lerp(source.righthip, .5);
    source.chest = source.leftshoulder.clone().lerp(source.rightshoulder, .5);
    const ear = point(7), otherEar = point(8);
    source.head = ear && otherEar ? ear.lerp(otherEar, .5) : point(0);
    const aspect = video.videoWidth / video.videoHeight;
    const hipX = (image[23].x + image[24].x) * .5 * aspect;
    const hipY = -(image[23].y + image[24].y) * .5;
    const shoulderX = (image[11].x + image[12].x) * .5 * aspect;
    const shoulderY = -(image[11].y + image[12].y) * .5;
    const torso = Math.max(.045, Math.hypot(hipX - shoulderX, hipY - shoulderY));
    const depth = Math.hypot((image[11].x - image[12].x) * aspect, image[11].y - image[12].y);
    const stableDepth = Math.abs(source.leftshoulder.z - source.rightshoulder.z) < .12 && depth > .08;
    origin ??= new Vector3(hipX, hipY, 0);
    scale ??= .57 / torso;
    if (stableDepth) baselineDepth ??= depth;
    const travel = new Vector3(
      Math.max(-3, Math.min(3, (hipX - origin.x) * scale)),
      Math.max(-.6, Math.min(1, (hipY - origin.y) * scale)),
      stableDepth ? Math.max(-1.4, Math.min(1.4, (1 - baselineDepth / depth) * 2)) : origin.z,
    );
    origin.z = travel.z;
    return solve(source, travel);
  };
}

function waitForMedia(video, name, signal, start) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timeout = setTimeout(() => finish(new Error("영상 프레임을 읽는 데 시간이 너무 오래 걸립니다.")), 12_000);
    const onEvent = () => finish();
    const onError = () => finish(new Error("이 영상 형식을 브라우저에서 재생할 수 없습니다."));
    const onAbort = () => finish(signal.reason);
    function finish(error) {
      clearTimeout(timeout);
      video.removeEventListener(name, onEvent);
      video.removeEventListener("error", onError);
      signal.removeEventListener("abort", onAbort);
      if (error) reject(error);
      else resolve();
    }
    video.addEventListener(name, onEvent, { once: true });
    video.addEventListener("error", onError, { once: true });
    signal.addEventListener("abort", onAbort, { once: true });
    try { start(); } catch (error) { finish(error); }
  });
}

async function loadMocapVideo(video, url, signal) {
  await waitForMedia(video, "loadeddata", signal, () => { video.src = url; video.load(); });
  if (!Number.isFinite(video.duration) || video.duration <= 0 || video.duration > captureLimit + .001) {
    throw new Error("10초 이하의 영상을 선택해 주세요.");
  }
}

async function sampleMocapVideo(video, signal, sample) {
  const duration = video.duration;
  const sampleCount = Math.ceil(duration * captureRate);
  for (let index = 0; index < sampleCount; index++) {
    signal.throwIfAborted();
    const time = index / captureRate;
    if (video.currentTime !== time) await waitForMedia(video, "seeked", signal, () => { video.currentTime = time; });
    sample(time, time * 1000, index, sampleCount);
  }
  return duration;
}

export async function analyzeMocapVideo(video, url, signal, onProgress) {
  await loadMocapVideo(video, url, signal);
  const detector = await openDetector().catch(() => {
    throw new Error("자세 추적 모델을 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
  });
  try {
    const track = trackPose(video);
    const frames = [], skeletons = [];
    const duration = await sampleMocapVideo(video, signal, (time, stamp, index, count) => {
      const result = detector.detectForVideo(video, stamp);
      const pose = track(result);
      if (pose) frames.push({ time, pose });
      skeletons[index] = result.landmarks[0];
      if (index % 5 === 0 || index + 1 === count) onProgress(Math.round((index + 1) / count * 100));
    });
    if (frames.length < 2) throw new Error("사람의 움직임을 찾지 못했습니다. 전신이 잘 보이는 영상을 선택해 주세요.");
    const { PoseLandmarker } = await visionFiles;
    return { clip: { duration, frames }, skeletons, connections: PoseLandmarker.POSE_CONNECTIONS, rate: captureRate };
  } finally {
    detector.close();
  }
}

function importFbx(buffer, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(new URL("./previs-mocap-fbx.mjs", import.meta.url), { type: "module" });
    const timeout = setTimeout(() => finish("FBX를 읽는 데 시간이 너무 오래 걸립니다."), 35_000);
    const onAbort = () => finish(signal.reason);
    function finish(error, clip) {
      clearTimeout(timeout);
      signal.removeEventListener("abort", onAbort);
      worker.terminate();
      if (error) reject(error instanceof Error ? error : new Error(error));
      else resolve(clip);
    }
    signal.addEventListener("abort", onAbort, { once: true });
    worker.onmessage = ({ data }) => finish(data.error, data.clip);
    worker.onerror = () => finish("FBX 가져오기를 시작하지 못했습니다.");
    worker.postMessage(buffer, [buffer]);
  });
}

const isHTTPS = () => globalThis.isSecureContext && location.protocol === "https:";

export function mountMotionCapture(timeline, callbacks) {
  const section = document.createElement("section");
  section.lang = "ko";
  section.className = "previs-3d-timeline";
  section.style.gridTemplateColumns = "minmax(0, 1fr)";
  section.setAttribute("aria-label", "내 동작 캡쳐하기");
  section.innerHTML = `
    <strong class="previs-3d-control-title">내 동작 캡쳐하기</strong>
    <div class="previs-3d-group">
      <button class="previs-secondary" type="button" data-webcam>웹캠으로 찍기</button>
      <button class="previs-secondary" type="button" data-upload>영상 업로드 (최대 10초)</button>
      <button class="previs-secondary" type="button" data-fbx>FBX 가져오기</button>
      <button class="previs-secondary" type="button" data-stop hidden>중지 및 저장</button>
      <button class="previs-secondary" type="button" data-cancel hidden>취소</button>
      <input type="file" accept="video/*,.mp4,.mov,.webm" data-video-file hidden>
      <input type="file" accept=".fbx" data-fbx-file hidden>
    </div>
    <video muted playsinline hidden aria-label="웹캠 미리보기" style="max-width:min(100%, 240px);aspect-ratio:16/9;object-fit:contain"></video>
    <label class="previs-3d-height" data-scrub hidden>모션 키프레임 <span data-keyframes></span>
      <input type="range" min="0" step="0.01" value="0" aria-label="모션 타임라인 재생 위치">
    </label>
    <p class="hint" data-capture-status role="status" aria-live="polite"></p>
    <p class="hint">원본 영상과 FBX는 브라우저 밖으로 전송하지 않습니다. Studio에서 생성할 때는 렌더링한 3D 장면만 참조 영상으로 사용합니다.</p>`;
  timeline.after(section);
  const find = selector => section.querySelector(selector);
  const webcam = find("[data-webcam]"), upload = find("[data-upload]"), fbx = find("[data-fbx]");
  const stop = find("[data-stop]"), cancel = find("[data-cancel]"), video = find("video");
  const status = find("[data-capture-status]"), scrub = find("[data-scrub]"), range = scrub.querySelector("input");
  const keyframes = find("[data-keyframes]");
  let current, target, captureBlocked = false;
  let timelineDuration = 0;
  const report = message => { if (status.textContent !== message) status.textContent = message; };

  function refreshControls() {
    for (const button of [webcam, upload, fbx]) button.disabled = !!current || captureBlocked;
    cancel.hidden = !current;
    range.disabled = !!current || captureBlocked;
  }

  function canStart() {
    if (!isHTTPS()) {
      report("모션 캡처는 HTTPS 주소에서만 사용할 수 있습니다.");
      return false;
    }
    if (!target) {
      report("무대에서 움직일 마네킹을 먼저 선택해 주세요.");
      return false;
    }
    return !current && !captureBlocked;
  }

  async function run(mode, file) {
    if (!canStart()) return;
    const person = target;
    const controller = current = new AbortController();
    const { signal } = controller;
    let stream, detector, url, applied = false;
    const releaseCamera = () => stream?.getTracks().forEach(track => track.stop());
    signal.addEventListener("abort", releaseCamera, { once: true });
    refreshControls();
    try {
      if (mode === "fbx") {
        report("FBX에서 모션 키프레임을 읽는 중…");
        if (file.size > 64 * 1024 * 1024) throw new Error("FBX 파일은 최대 64MB까지 가져올 수 있습니다.");
        const clip = await importFbx(await file.arrayBuffer(), signal);
        signal.throwIfAborted();
        callbacks.save(person, clip);
        applied = true;
      } else {
        if (mode === "webcam") {
          if (!navigator.mediaDevices?.getUserMedia) throw new Error("이 브라우저에서 카메라를 사용할 수 없습니다.");
          report("브라우저에서 카메라 접근을 허용해 주세요.");
          stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" } });
          signal.throwIfAborted();
          for (const track of stream.getVideoTracks()) track.addEventListener("ended", () => {
            if (!signal.aborted) controller.abort(new Error("카메라 연결이 종료되었습니다."));
          }, { once: true });
          video.srcObject = stream;
          video.hidden = false;
          await video.play();
        } else {
          url = URL.createObjectURL(file);
          await loadMocapVideo(video, url, signal);
        }
        report("브라우저에서 자세 추적 모델을 불러오는 중…");
        detector = await openDetector().catch(() => { throw new Error("자세 추적 모델을 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요."); });
        signal.throwIfAborted();
        const track = trackPose(video);
        const frames = [];
        const sample = (time, stamp) => {
          const pose = track(detector.detectForVideo(video, stamp));
          if (!pose) return false;
          frames.push({ time, pose });
          callbacks.preview(person, pose);
          return true;
        };
        let duration;
        if (mode === "webcam") {
          stop.hidden = false;
          duration = await new Promise((resolve, reject) => {
            let animation, detectedAt, last = -Infinity, mediaTime = -1;
            const openedAt = performance.now();
            const done = (error, elapsed) => {
              cancelAnimationFrame(animation);
              stop.removeEventListener("click", finish);
              signal.removeEventListener("abort", abort);
              if (error) reject(error);
              else resolve(elapsed);
            };
            const finish = () => done(null, frames.at(-1)?.time ?? 0);
            const abort = () => done(signal.reason);
            function tick(now) {
              const elapsed = detectedAt === undefined ? 0 : (now - detectedAt) / 1000;
              if (elapsed >= captureLimit) return done(null, captureLimit);
              if (detectedAt === undefined && now - openedAt > 20_000) return done(new Error("사람을 찾지 못했습니다. 밝은 곳에서 전신이 보이게 서 주세요."));
              if (video.readyState >= 2 && video.currentTime !== mediaTime && now - last >= 1000 / captureRate - 5) {
                mediaTime = video.currentTime;
                last = now;
                try {
                  if (sample(elapsed, now)) {
                    detectedAt ??= now;
                    report(`녹화 중 ${elapsed.toFixed(1)} / 10초`);
                  } else report(detectedAt === undefined ? "녹화를 시작하려면 전신이 카메라에 보이게 서 주세요." : `자세를 찾는 중… ${elapsed.toFixed(1)} / 10초`);
                } catch { return done(new Error("카메라 영상에서 자세를 추출하지 못했습니다.")); }
              }
              animation = requestAnimationFrame(tick);
            }
            stop.addEventListener("click", finish);
            signal.addEventListener("abort", abort, { once: true });
            animation = requestAnimationFrame(tick);
          });
        } else {
          duration = await sampleMocapVideo(video, signal, (time, stamp, index, count) => {
            sample(time, stamp);
            if (index % 5 === 0) report(`영상에서 동작 추출 중… ${Math.round((index + 1) / count * 100)}%`);
          });
        }
        signal.throwIfAborted();
        if (frames.length < 2 || duration <= 0) throw new Error("동작을 저장하지 못했습니다. 사람이 보이는 구간을 조금 더 길게 촬영해 주세요.");
        callbacks.save(person, { duration, frames });
        applied = true;
      }
      report("선택한 마네킹에 저장했습니다. 모션 타임라인에서 확인하거나 적용을 눌러 Studio로 보낼 수 있습니다.");
    } catch (error) {
      if (error.name === "NotAllowedError" || error.name === "SecurityError") report("카메라 권한이 거부되었거나 차단되었습니다. HTTPS 페이지의 주소창에서 카메라 접근을 허용하거나 영상 업로드를 이용해 주세요.");
      else if (mode === "webcam" && ["NotFoundError", "NotReadableError", "NotSupportedError"].includes(error.name)) report("카메라에 연결할 수 없습니다. 장치 연결을 확인하거나 영상 업로드를 이용해 주세요.");
      else report(error.name === "AbortError" ? "모션 캡처를 취소했습니다." : error.message || "모션을 가져오지 못했습니다.");
    } finally {
      try { detector?.close(); } catch { }
      signal.removeEventListener("abort", releaseCamera);
      releaseCamera();
      video.pause();
      video.srcObject = null;
      video.removeAttribute("src");
      video.load();
      video.hidden = true;
      if (url) URL.revokeObjectURL(url);
      current = undefined;
      stop.hidden = true;
      refreshControls();
      callbacks.endPreview(applied);
    }
  }

  webcam.addEventListener("click", () => void run("webcam"));
  for (const [button, input, mode] of [[upload, find("[data-video-file]"), "video"], [fbx, find("[data-fbx-file]"), "fbx"]]) {
    button.addEventListener("click", () => { if (canStart()) input.click(); });
    input.addEventListener("change", () => {
      const [file] = input.files ?? [];
      input.value = "";
      if (file) void run(mode, file);
    });
  }
  const abort = () => current?.abort();
  cancel.addEventListener("click", abort);
  window.addEventListener("pagehide", abort);
  document.addEventListener("visibilitychange", () => { if (document.hidden) abort(); });
  const page = section.closest(".previs-3d-page");
  if (page) new MutationObserver(() => { if (page.hidden) abort(); }).observe(page, { attributes: true, attributeFilter: ["hidden"] });
  range.addEventListener("input", () => callbacks.seek(range.valueAsNumber));
  report("무대에서 마네킹을 선택한 뒤 캡처 방법을 선택하세요.");

  return {
    get busy() { return !!current; },
    stop: abort,
    select(person) {
      if (current && target !== person) abort();
      target = person;
    },
    block(disabled) { captureBlocked = disabled; refreshControls(); },
    render(duration, count, time) {
      scrub.hidden = !count;
      if (!count) return;
      if (duration !== timelineDuration) { timelineDuration = duration; range.max = duration; }
      const position = Math.min(time, duration);
      range.value = position;
      keyframes.textContent = `${position.toFixed(2)} / ${duration.toFixed(2)}초 · ${count}개`;
      range.setAttribute("aria-valuetext", `${position.toFixed(2)}초`);
    },
  };
}
