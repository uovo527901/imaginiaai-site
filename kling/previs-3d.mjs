import { createPrevisScene, shotHeight, shotWidth } from "./previs-3d-scene.mjs";
import { encodePrevisMp4 } from "./previs-export.mjs";

const duration = 2_000;
const frameRate = 25;

function playPath(draw, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    let frame;
    const started = performance.now();
    const cancel = () => {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    };
    function tick(now) {
      const elapsed = now - started;
      try {
        draw(2 * Math.min(elapsed / (duration - 1000 / frameRate), 1));
      } catch (error) {
        signal.removeEventListener("abort", cancel);
        reject(error);
        return;
      }
      if (elapsed < duration) frame = requestAnimationFrame(tick);
      else {
        signal.removeEventListener("abort", cancel);
        resolve();
      }
    }
    signal.addEventListener("abort", cancel, { once: true });
    frame = requestAnimationFrame(tick);
  });
}

async function recordPath(canvas, draw, signal) {
  if (typeof MediaRecorder === "undefined" || !canvas.captureStream) throw new Error("This browser does not support video recording.");
  const mimeType = ["video/webm;codecs=vp8", "video/webm", "video/mp4"].find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error("This browser does not support video recording.");
  const stream = canvas.captureStream(frameRate);
  try {
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 650_000 });
    const chunks = [];
    recorder.addEventListener("dataavailable", event => { if (event.data.size) chunks.push(event.data); });
    return await new Promise((resolve, reject) => {
      recorder.addEventListener("error", () => reject(new Error("Could not record the camera path.")), { once: true });
      recorder.addEventListener("stop", () => {
        if (chunks.length) resolve(new Blob(chunks, { type: recorder.mimeType || mimeType }));
        else reject(new Error("The browser did not record a clip."));
      }, { once: true });
      recorder.start();
      playPath(draw, signal).then(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, reject);
    });
  } finally {
    stream.getTracks().forEach(track => track.stop());
  }
}

export function mountPrevis3d(panel) {
  panel.innerHTML = `
    <header class="previs-3d-heading">
      <div><p class="previs-3d-label">STUDIO / CAMERA BLOCKING</p><h2>3D Previs</h2></div>
      <span class="previs-3d-label">2 SEC · 16:9</span>
    </header>
    <div class="previs-3d-views">
      <figure class="previs-3d-stage">
        <figcaption class="previs-3d-label">01 / Stage</figcaption>
        <canvas tabindex="0" aria-label="3D stage" aria-describedby="previs-3d-help"></canvas>
      </figure>
      <div class="previs-3d-monitor">
        <figure class="previs-3d-shot">
          <figcaption class="previs-3d-label">02 / Camera view</figcaption>
          <canvas width="${shotWidth}" height="${shotHeight}" aria-label="Camera view"></canvas>
        </figure>
        <div class="previs-3d-checks" role="status" aria-atomic="true">
          <span class="previs-3d-label">Path checks</span>
          <span data-clear>Framing and wall clearance OK</span>
          <span data-face hidden>Camera will crop face</span>
          <span data-wall hidden>Camera passes through wall</span>
        </div>
      </div>
    </div>
    <fieldset class="previs-3d-controls" aria-label="3D Previs controls">
      <div class="previs-3d-row">
        <div class="previs-3d-group" role="group" aria-label="Object to move">
          <button class="previs-secondary" type="button" data-object="subject" aria-pressed="false">Person</button>
          <button class="previs-secondary" type="button" data-object="camera" aria-pressed="true">Camera</button>
        </div>
        <div class="previs-3d-group">
          <button class="previs-secondary" type="button" data-top aria-pressed="false">Top view</button>
          <button class="previs-secondary" type="button" data-aim>Aim at person</button>
        </div>
      </div>
      <p id="previs-3d-help" class="hint">Pick a time and drag the camera box to set that waypoint. Drag the person box to move it for the whole shot. Or select an object, focus the stage, and use the arrow keys.</p>
      <div class="previs-3d-timeline">
        <div class="previs-3d-frames" role="group" aria-label="Camera path keyframes">
          <button type="button" data-frame="0" aria-pressed="true">0s</button>
          <button type="button" data-frame="1" aria-pressed="false">1s</button>
          <button type="button" data-frame="2" aria-pressed="false">2s</button>
        </div>
        <label class="previs-3d-height">Camera height <span data-height-label></span>
          <input type="range" min="0.25" max="4" step="0.05" data-height>
        </label>
      </div>
      <div class="previs-3d-row">
        <output class="previs-3d-label" data-time aria-live="off">EDITING 0s</output>
        <div class="previs-3d-group">
          <button class="previs-secondary" type="button" data-play>Play path</button>
          <button type="button" data-export>Export 3D Previs as MP4</button>
        </div>
      </div>
      <div class="previs-3d-group">
        <button class="previs-secondary" type="button" data-add-object="person" lang="ko">+ 사람 추가</button>
        <button class="previs-secondary" type="button" data-add-object="shape" lang="ko">+ 도형 추가</button>
      </div>
      <div class="previs-3d-group previs-3d-rotation" role="group" aria-label="도형 회전" lang="ko" hidden>
        <label>X (°)<input type="number" step="any" data-rotation="x" disabled></label>
        <label>Y (°)<input type="number" step="any" data-rotation="y" disabled></label>
        <label>Z (°)<input type="number" step="any" data-rotation="z" disabled></label>
      </div>
    </fieldset>
    <p class="hint previs-3d-status" data-status role="status" hidden></p>`;

  const find = selector => panel.querySelector(selector);
  const stage = find(".previs-3d-stage canvas");
  const shot = find(".previs-3d-shot canvas");
  const scene = createPrevisScene(stage, shot);
  const controls = find(".previs-3d-controls");
  const top = find("[data-top]");
  const cameraHeight = find("[data-height]");
  const heightLabel = find("[data-height-label]");
  const timeLabel = find("[data-time]");
  const face = find("[data-face]");
  const wall = find("[data-wall]");
  const clear = find("[data-clear]");
  const status = find("[data-status]");
  const pathButtons = [...panel.querySelectorAll("[data-frame]")];
  const objectButtons = [...panel.querySelectorAll("[data-object]")];
  const rotationGroup = find(".previs-3d-rotation");
  const rotationInputs = [...rotationGroup.querySelectorAll("[data-rotation]")];
  const moves = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] };
  let selectedFrame = 0;
  let selectedObject = "camera";
  let viewTime = 0;
  let activePointer;
  let operation;

  function report(message = "", error = false) {
    status.textContent = message;
    status.toggleAttribute("data-error", error);
    status.hidden = !message;
  }

  function draw(time) {
    viewTime = time;
    const atRisk = scene.render(viewTime, operation ? undefined : selectedObject);
    shot.toggleAttribute("data-warning", atRisk);
    timeLabel.textContent = operation ? `PLAYHEAD ${time.toFixed(1)}s` : `EDITING ${selectedFrame}s`;
  }

  function update() {
    const warnings = scene.checkPath(selectedFrame);
    face.hidden = !warnings.face;
    wall.hidden = !warnings.wall;
    clear.hidden = warnings.face || warnings.wall;
    cameraHeight.value = scene.height(selectedFrame);
    heightLabel.textContent = `${Number(cameraHeight.value).toFixed(2)} m`;
    draw(selectedFrame);
  }

  function selectObject(object) {
    selectedObject = object;
    for (const button of objectButtons) button.setAttribute("aria-pressed", String(button.dataset.object === object));
    const angles = scene.shapeAngles(object);
    rotationGroup.hidden = !angles;
    for (const input of rotationInputs) {
      input.disabled = !angles;
      if (angles) input.value = angles[input.dataset.rotation];
    }
  }

  function finishDrag() {
    if (activePointer !== undefined && stage.hasPointerCapture(activePointer)) stage.releasePointerCapture(activePointer);
    activePointer = undefined;
    stage.removeAttribute("data-dragging");
  }

  function refresh() {
    if (panel.hidden) return;
    scene.resize();
    draw(viewTime);
  }

  for (const button of pathButtons) button.addEventListener("click", () => {
    finishDrag();
    selectedFrame = Number(button.dataset.frame);
    for (const frameButton of pathButtons) frameButton.setAttribute("aria-pressed", String(frameButton === button));
    update();
  });
  for (const button of objectButtons) button.addEventListener("click", () => {
    selectObject(button.dataset.object);
    draw(selectedFrame);
  });
  cameraHeight.addEventListener("input", () => {
    selectObject("camera");
    scene.setHeight(selectedFrame, Number(cameraHeight.value));
    update();
  });
  top.addEventListener("click", () => {
    const topDown = top.getAttribute("aria-pressed") === "false";
    top.setAttribute("aria-pressed", String(topDown));
    scene.setStageView(topDown);
    draw(selectedFrame);
  });
  find("[data-aim]").addEventListener("click", () => {
    scene.aimAt(selectedFrame);
    update();
  });
  for (const button of panel.querySelectorAll("[data-add-object]")) button.addEventListener("click", () => {
    const shape = scene.addObject(button.dataset.addObject);
    if (shape) {
      finishDrag();
      selectObject(shape);
    }
    draw(viewTime);
  });
  for (const input of rotationInputs) {
    const { rotation: axis } = input.dataset;
    input.addEventListener("input", () => {
      const degrees = input.valueAsNumber;
      if (operation || !scene.shapeAngles(selectedObject) || !Number.isFinite(degrees)) return;
      finishDrag();
      scene.rotateShape(selectedObject, axis, degrees);
      draw(viewTime);
    });
    input.addEventListener("blur", () => {
      const angles = scene.shapeAngles(selectedObject);
      if (angles) input.value = angles[axis];
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Enter") event.preventDefault();
    });
  }

  stage.addEventListener("pointerdown", event => {
    if (operation || !event.isPrimary || event.button !== 0) return;
    const object = scene.startDrag(event, selectedFrame);
    if (!object) return;
    selectObject(object);
    activePointer = event.pointerId;
    stage.setPointerCapture(activePointer);
    stage.setAttribute("data-dragging", "");
    stage.focus({ preventScroll: true });
    draw(selectedFrame);
  });
  stage.addEventListener("pointermove", event => {
    if (event.pointerId !== activePointer) return;
    scene.drag(event, selectedObject, selectedFrame);
    if (scene.shapeAngles(selectedObject)) draw(selectedFrame);
    else update();
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    stage.addEventListener(name, event => { if (event.pointerId === activePointer) finishDrag(); });
  }
  stage.addEventListener("keydown", event => {
    const move = moves[event.key];
    if (!move || operation || scene.shapeAngles(selectedObject)) return;
    event.preventDefault();
    scene.nudge(selectedObject, selectedFrame, ...move);
    update();
  });

  async function runPath(exporting) {
    if (operation) return;
    finishDrag();
    const controller = operation = new AbortController();
    const { signal } = controller;
    controls.disabled = true;
    report(exporting ? "Recording the camera path…" : "");
    try {
      draw(0);
      if (!exporting) {
        await playPath(draw, signal);
        return;
      }
      const clip = await recordPath(shot, draw, signal);
      signal.throwIfAborted();
      report("Encoding the 3D Previs MP4…");
      const mp4 = await encodePrevisMp4(clip, "standard", signal);
      signal.throwIfAborted();
      const link = document.createElement("a");
      const url = link.href = URL.createObjectURL(mp4);
      link.download = "previs-3d.mp4";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      report("3D Previs MP4 downloaded.");
    } catch (error) {
      if (!signal.aborted) report(error.message === "This browser does not support video recording."
        ? error.message : exporting ? "Could not export the 3D Previs MP4. Please try again." : "Could not play the camera path.", true);
    } finally {
      operation = undefined;
      controls.disabled = false;
      viewTime = selectedFrame;
      if (!panel.hidden) draw(viewTime);
    }
  }

  find("[data-play]").addEventListener("click", () => void runPath(false));
  find("[data-export]").addEventListener("click", () => void runPath(true));
  new ResizeObserver(refresh).observe(stage);
  scene.resize();
  update();
  return {
    refresh,
    pause() {
      finishDrag();
      operation?.abort();
      report();
    },
  };
}
