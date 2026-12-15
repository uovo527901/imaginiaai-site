import { createPrevisScene, shotHeight, shotWidth } from "./previs-3d-scene.mjs";
import { encodePrevisMp4 } from "./previs-export.mjs";
import { mountMotionCapture } from "./previs-mocap.mjs";
import { listenForRgbMotion, saveRgbStage, takeRgbHandoff } from "./previs-rgb-transfer.mjs";

const duration = 2_000;
const frameRate = 25;

function playPath(draw, signal, seconds = duration / 1000) {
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
        draw(seconds * Math.min(elapsed / (seconds * 1000 - 1000 / frameRate), 1));
      } catch (error) {
        signal.removeEventListener("abort", cancel);
        reject(error);
        return;
      }
      if (elapsed < seconds * 1000) frame = requestAnimationFrame(tick);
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

function mountStageView(panel) {
  const section = panel.closest(".previs-3d");
  const heading = section.querySelector(".previs-3d-heading");
  const actions = document.createElement("div");
  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "previs-secondary previs-3d-open-view";
  openButton.lang = "ko";
  openButton.textContent = "한 화면 보기";
  openButton.setAttribute("aria-haspopup", "dialog");
  actions.append(heading.lastElementChild, openButton);
  heading.append(actions);

  const dialog = document.createElement("dialog");
  dialog.className = "previs-3d-dialog";
  dialog.setAttribute("aria-label", section.getAttribute("aria-label"));
  dialog.innerHTML = '<header class="previs-3d-heading"><h2>3D Previs</h2><button class="previs-secondary" type="button" lang="ko" autofocus>닫기</button></header>';
  const closeButton = dialog.querySelector("button");
  section.append(dialog);

  openButton.addEventListener("click", () => {
    section.style.minBlockSize = `${section.getBoundingClientRect().height}px`;
    dialog.append(panel);
    dialog.showModal();
  });
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    section.insertBefore(panel, dialog);
    section.style.removeProperty("min-block-size");
    openButton.focus({ preventScroll: true });
  });
}

export function mountPrevis3d(panel, beginApply, { standalone = false, initialStage } = {}) {
  panel.innerHTML = `
    <div class="previs-3d-views">
      <figure class="previs-3d-stage">
        <figcaption>
          <div class="previs-3d-view-options" role="group" aria-label="Stage view">
            <button class="previs-secondary" type="button" data-stage-view="perspective" aria-pressed="false">Perspective</button>
            <button class="previs-secondary" type="button" data-stage-view="top" aria-pressed="false">Top</button>
            <button class="previs-secondary" type="button" data-stage-view="front" aria-pressed="false">Front</button>
          </div>
          <div class="previs-3d-label">01 / Stage</div>
        </figcaption>
        <canvas tabindex="0" aria-label="3D stage" aria-describedby="previs-3d-help"></canvas>
      </figure>
      <figure class="previs-3d-shot">
        <figcaption class="previs-3d-label">02 / Camera view</figcaption>
        <canvas width="${shotWidth}" height="${shotHeight}" aria-label="Camera view"></canvas>
      </figure>
    </div>
    <fieldset class="previs-3d-controls" aria-label="3D Previs controls">
      <div lang="ko"><strong class="previs-3d-control-title">이동 (위치)</strong> <span class="hint">X · Y · Z</span></div>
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
        <div class="previs-3d-group">
          <button class="previs-secondary" type="button" data-play>Play path</button>
          <button type="button" data-export>Export 3D Previs as MP4</button>
        </div>
        <div class="previs-3d-group">
          <button class="previs-secondary" type="button" data-add-object="person" lang="ko">+ 사람 추가</button>
          <button class="previs-secondary" type="button" popovertarget="previs-3d-shapes" lang="ko">+ 도형 추가</button>
          <div id="previs-3d-shapes" class="previs-3d-shape-picker" popover role="group" aria-label="추가할 도형" lang="ko">
            <button class="previs-secondary" type="button" data-add-object="wall">벽</button>
            <button class="previs-secondary" type="button" data-add-object="shape">상자</button>
            <button class="previs-secondary" type="button" data-add-object="door-wall">문 있는 벽</button>
            <button class="previs-secondary" type="button" data-add-object="window-wall">창문 있는 벽</button>
          </div>
        </div>
      </div>
      <div class="previs-3d-group previs-3d-transform" role="group" aria-label="도형 크기 및 회전" lang="ko" hidden>
        <strong class="previs-3d-control-title">회전</strong>
        <label>X (°)<input type="number" step="any" data-rotation="x" disabled></label>
        <label>Y (°)<input type="number" step="any" data-rotation="y" disabled></label>
        <label>Z (°)<input type="number" step="any" data-rotation="z" disabled></label>
        <div class="previs-3d-axis-scales" role="group" aria-label="도형 크기 (%)" data-axis-scales hidden>
          <strong class="previs-3d-control-title">스케일 (크기)</strong>
          <label>X (%)<input type="number" min="25" step="1" data-axis-scale="x" disabled></label>
          <label>Y (%)<input type="number" min="25" step="1" data-axis-scale="z" disabled></label>
          <label>Z (%)<input type="number" min="25" step="1" data-axis-scale="y" disabled></label>
        </div>
      </div>
      <div class="previs-3d-row previs-3d-apply" lang="ko">
        <button type="button" data-apply>적용</button>
        <p class="hint" data-apply-status role="status">적용한 카메라 경로와 사람·도형 배치를 스튜디오 Generate에서 사용합니다.</p>
      </div>
    </fieldset>
    <div class="previs-3d-notes">
      <div class="previs-3d-checks" role="status" aria-atomic="true">
        <span class="previs-3d-label">Path checks</span>
        <span data-clear>Framing and wall clearance OK</span>
        <span data-face hidden>Camera will crop face</span>
        <span data-wall hidden>Camera passes through wall</span>
      </div>
      <output class="previs-3d-label" data-time aria-live="off">EDITING 0s</output>
      <p id="previs-3d-help" class="hint">Pick a time and drag the camera box to set that waypoint. Drag the person box to move it for the whole shot. Or select an object, focus the stage, and use the arrow keys.</p>
    </div>
    <p class="hint previs-3d-status" data-status role="status" hidden></p>`;

  const find = selector => panel.querySelector(selector);
  const stage = find(".previs-3d-stage canvas");
  const shot = find(".previs-3d-shot canvas");
  const scene = createPrevisScene(stage, shot);
  if (!standalone) mountStageView(panel);
  const controls = find(".previs-3d-controls");
  const playPathButton = find("[data-play]");
  const top = find("[data-top]");
  const stageViewButtons = [...panel.querySelectorAll("[data-stage-view]")];
  const cameraHeight = find("[data-height]");
  const heightLabel = find("[data-height-label]");
  const timeLabel = find("[data-time]");
  const face = find("[data-face]");
  const wall = find("[data-wall]");
  const clear = find("[data-clear]");
  const status = find("[data-status]");
  const pathButtons = [...panel.querySelectorAll("[data-frame]")];
  const objectButtons = [...panel.querySelectorAll("[data-object]")];
  const transformGroup = find(".previs-3d-transform");
  const rotationInputs = [...transformGroup.querySelectorAll("[data-rotation]")];
  const axisScales = find("[data-axis-scales]");
  const axisScaleInputs = [...axisScales.querySelectorAll("[data-axis-scale]")];
  const applyButton = find("[data-apply]");
  const applyStatus = find("[data-apply-status]");
  const moves = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] };
  let selectedFrame = 0;
  let selectedObject = "camera";
  let viewTime = 0;
  let activePointer;
  let orbitOrigin;
  let transformDrag;
  let operation;
  let playback;
  let pathPaused = false;
  let playLockedUntil = 0;
  let deferredStage;
  let hasAppliedStage = false;
  let pendingRgbClip;
  let selectionRevision = 0;
  const appliedMessage = "적용했습니다. 스튜디오에서 Generate를 누르면 이 배치와 경로를 사용합니다.";
  const capture = mountMotionCapture(find(".previs-3d-timeline"), {
    preview(person, pose) { scene.previewMotion(person, pose); draw(viewTime); },
    save(person, clip) { scene.setMotion(person, clip); markStageEdited(); },
    endPreview(applied) { scene.endMotionPreview(); draw(applied ? 0 : viewTime); },
    seek(time) { finishDrag(); draw(time); },
  });

  function reportApply(message, error = false) {
    applyStatus.textContent = message;
    applyStatus.toggleAttribute("data-error", error);
  }

  function markStageEdited() {
    if (hasAppliedStage && !applyStatus.hasAttribute("data-dirty")) {
      reportApply("변경 사항을 적용하려면 다시 적용을 누르세요. 그전에는 이전에 적용한 배치를 사용합니다.");
      applyStatus.setAttribute("data-dirty", "");
    }
  }

  function report(message = "", error = false) {
    status.textContent = message;
    status.toggleAttribute("data-error", error);
    status.hidden = !message;
  }

  function draw(time, paused = false) {
    viewTime = time;
    pathPaused = paused;
    const atRisk = scene.render(viewTime, operation ? undefined : selectedObject);
    shot.toggleAttribute("data-warning", atRisk);
    timeLabel.textContent = operation ? `PLAYHEAD ${time.toFixed(1)}s` : paused ? `PAUSED ${time.toFixed(1)}s`
      : `EDITING ${scene.motionDuration ? Number(time.toFixed(2)) : selectedFrame}s`;
    capture.render(Math.max(2, scene.motionDuration), scene.motionKeyframes, time);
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

  function objectChanged() {
    markStageEdited();
    if (scene.affectsPath(selectedObject)) update();
    else draw(viewTime);
  }

  function receiveRgbMotion(clip) {
    if (operation || capture.busy) return null;
    const person = scene.motionTarget(selectedObject);
    if (!person) {
      pendingRgbClip = clip;
      report("RGB Mocap 영상 분석이 끝났습니다. 무대에서 움직일 마네킹을 선택해 주세요.");
      return "waiting";
    }
    pendingRgbClip = undefined;
    scene.setMotion(person, clip);
    markStageEdited();
    draw(0);
    report("선택한 마네킹에 RGB Mocap 동작을 적용했습니다. Play 또는 모션 타임라인에서 확인하세요.");
    return "applied";
  }

  function selectObject(object) {
    if (transformDrag && object !== selectedObject) finishDrag();
    if (object !== selectedObject) selectionRevision++;
    selectedObject = object;
    capture.select(scene.motionTarget(object));
    for (const button of objectButtons) button.setAttribute("aria-pressed", String(button.dataset.object === object));
    const angles = scene.objectAngles(object);
    const canScale = object.isMesh === true;
    transformGroup.hidden = !angles;
    transformGroup.setAttribute("aria-label", canScale ? "도형 크기 및 회전" : "사람 회전");
    axisScales.hidden = !canScale;
    for (const input of axisScaleInputs) {
      input.disabled = !canScale;
      if (canScale) {
        const { axisScale: axis } = input.dataset;
        input.max = scene.maxScalePercent(object, axis);
        input.value = Math.round(object.scale[axis] * 100);
      }
    }
    for (const input of rotationInputs) {
      input.disabled = !angles;
      if (angles) input.value = angles[input.dataset.rotation];
    }
    if (pendingRgbClip && scene.motionTarget(object)) receiveRgbMotion(pendingRgbClip);
  }

  function finishDrag() {
    if (activePointer !== undefined && stage.hasPointerCapture(activePointer)) stage.releasePointerCapture(activePointer);
    activePointer = undefined;
    orbitOrigin = undefined;
    transformDrag = undefined;
    scene.endDrag();
    stage.removeAttribute("data-dragging");
  }

  function restoreStage(state) {
    if (operation) {
      deferredStage = state;
      return;
    }
    finishDrag();
    capture.stop();
    scene.restore(state);
    selectObject("camera");
    hasAppliedStage = true;
    applyStatus.removeAttribute("data-dirty");
    reportApply(appliedMessage);
    update();
  }

  function refresh() {
    if (panel.hidden) return;
    scene.resize();
    draw(viewTime, pathPaused);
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
    markStageEdited();
    update();
  });
  function syncStageView() {
    top.setAttribute("aria-pressed", String(scene.stageView === "top"));
    for (const button of stageViewButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.stageView === scene.stageView));
    }
  }

  function changeStageView(view) {
    if (activePointer !== undefined) finishDrag();
    scene.setStageView(view);
    syncStageView();
    draw(selectedFrame);
  }

  top.addEventListener("click", () => changeStageView(scene.stageView === "top" ? "overview" : "top"));
  for (const button of stageViewButtons) {
    button.addEventListener("click", () => changeStageView(button.dataset.stageView));
  }
  find("[data-aim]").addEventListener("click", () => {
    scene.aimAt(selectedFrame);
    markStageEdited();
    update();
  });
  for (const button of panel.querySelectorAll("[data-add-object]")) button.addEventListener("click", () => {
    button.closest("[popover]")?.hidePopover();
    finishDrag();
    selectObject(scene.addObject(button.dataset.addObject));
    markStageEdited();
    draw(viewTime);
  });
  for (const input of axisScaleInputs) {
    const { axisScale: axis } = input.dataset;
    input.addEventListener("input", () => {
      const percent = input.valueAsNumber;
      if (operation || !selectedObject.isMesh || !Number.isFinite(percent)) return;
      finishDrag();
      scene.scaleShape(selectedObject, axis, percent);
      objectChanged();
    });
    input.addEventListener("blur", () => {
      if (selectedObject.isMesh) input.value = Math.round(selectedObject.scale[axis] * 100);
    });
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      input.blur();
    });
  }
  for (const input of rotationInputs) {
    const { rotation: axis } = input.dataset;
    input.addEventListener("input", () => {
      const degrees = input.valueAsNumber;
      if (operation || !scene.objectAngles(selectedObject) || !Number.isFinite(degrees)) return;
      finishDrag();
      scene.rotateObject(selectedObject, axis, degrees);
      objectChanged();
    });
    input.addEventListener("blur", () => {
      const angles = scene.objectAngles(selectedObject);
      if (angles) input.value = angles[axis];
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Enter") event.preventDefault();
    });
  }

  stage.addEventListener("mousedown", event => {
    if (event.button === 1) event.preventDefault();
  });
  stage.addEventListener("wheel", event => {
    if (event.ctrlKey) return;
    const mode = event.deltaMode;
    if (!event.deltaY) return;
    event.preventDefault();
    if (operation || activePointer !== undefined || (event.buttons & 4)) return;
    const unit = mode === 1 ? 16 : mode === 2 ? stage.clientHeight : 1;
    scene.zoomStage(event.deltaY * unit, selectedObject);
  }, { passive: false });
  stage.addEventListener("pointerdown", event => {
    if (operation || !event.isPrimary) return;
    if (event.button === 1 && event.pointerType === "mouse") {
      event.preventDefault();
      if (activePointer !== undefined || scene.startTransform(event) || scene.pickObject(event, selectedFrame)) return;
      orbitOrigin = { x: event.clientX, y: event.clientY };
      activePointer = event.pointerId;
      stage.setPointerCapture(activePointer);
      stage.setAttribute("data-dragging", "");
      return;
    }
    if (event.button !== 0 || orbitOrigin) return;
    const handle = scene.startTransform(event);
    const object = handle ? selectedObject : scene.startDrag(event, selectedFrame);
    if (!object) return;
    selectObject(object);
    if (handle) {
      const { kind, axis } = handle;
      const scale = kind === "scale";
      const input = scale ? axisScaleInputs.find(input => input.dataset.axisScale === axis)
        : rotationInputs.find(input => input.dataset.rotation === axis);
      const initial = input.valueAsNumber;
      transformDrag = next => {
        const value = Math.round(initial + handle.delta(next));
        const amount = scale ? Math.min(Number(input.max), Math.max(Number(input.min), value)) : value;
        if (amount === input.valueAsNumber) return false;
        if (scale) scene.scaleShape(object, axis, amount);
        else scene.rotateObject(object, axis, amount);
        input.value = amount;
        return true;
      };
    }
    activePointer = event.pointerId;
    stage.setPointerCapture(activePointer);
    stage.setAttribute("data-dragging", "");
    stage.focus({ preventScroll: true });
    draw(selectedFrame);
  });
  stage.addEventListener("pointermove", event => {
    if (event.pointerId !== activePointer) return;
    if (orbitOrigin) {
      if (!(event.buttons & 4)) return finishDrag();
      const horizontal = event.clientX - orbitOrigin.x;
      const vertical = event.clientY - orbitOrigin.y;
      if (!horizontal && !vertical) return;
      orbitOrigin.x = event.clientX;
      orbitOrigin.y = event.clientY;
      const previousView = scene.stageView;
      scene.orbitStage(horizontal, vertical, selectedObject);
      if (scene.stageView !== previousView) syncStageView();
      return;
    }
    if ((transformDrag ? transformDrag(event) : scene.drag(event, selectedObject, selectedFrame)) === false) return;
    objectChanged();
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    stage.addEventListener(name, event => { if (event.pointerId === activePointer) finishDrag(); });
  }
  stage.addEventListener("keydown", event => {
    const move = moves[event.key];
    if (!move || operation || selectedObject.isMesh) return;
    event.preventDefault();
    scene.nudge(selectedObject, selectedFrame, ...move);
    objectChanged();
  });

  async function runPath(mode) {
    if (operation || capture.busy) return;
    finishDrag();
    const controller = operation = new AbortController();
    const { signal } = controller;
    const motionDuration = scene.motionDuration;
    const editTime = viewTime;
    const isPlayback = mode === "play";
    capture.block(true);
    const lockedControls = isPlayback ? controls.querySelectorAll("button:enabled:not([data-play]), input:enabled") : [];
    if (isPlayback) {
      playback = controller;
      playPathButton.textContent = "Pause";
      for (const control of lockedControls) control.disabled = true;
    } else controls.disabled = true;
    for (const button of stageViewButtons) button.disabled = true;
    report(mode === "export" ? motionDuration ? "마네킹 동작을 MP4로 만드는 중…" : "Recording the camera path…" : "");
    if (mode === "apply") reportApply(motionDuration ? "마네킹 동작과 카메라 경로를 적용하는 중…" : "무대 배치와 카메라 경로를 적용하는 중…");
    try {
      draw(0);
      if (isPlayback) {
        await playPath(draw, signal, Math.max(2, motionDuration));
        return;
      }
      let clip;
      if (motionDuration) {
        const { renderMotionMp4 } = await import("./previs-mocap-export.mjs");
        clip = await renderMotionMp4(shot, draw, motionDuration, signal, mode === "apply").catch(error => {
          if (error.message?.endsWith("주세요.")) throw error;
          throw new Error("마네킹 동작을 MP4로 만들지 못했습니다. 지원되는 브라우저에서 다시 시도해 주세요.");
        });
      } else clip = await recordPath(shot, draw, signal);
      signal.throwIfAborted();
      if (mode === "apply") {
        hasAppliedStage = true;
        applyStatus.removeAttribute("data-dirty");
        reportApply(motionDuration > 10 ? "모션을 적용했습니다. Studio 참조 영상에서는 전체 동작을 10초에 맞춥니다."
          : motionDuration ? "동작을 적용했습니다. Studio에서 Generate를 누르면 이 동작을 참조합니다." : appliedMessage);
        return { clip, state: scene.snapshot(), mocap: !!motionDuration };
      }
      if (!motionDuration) report("Encoding the 3D Previs MP4…");
      const mp4 = motionDuration ? clip : await encodePrevisMp4(clip, "standard", signal);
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
      if (motionDuration && mode !== "play" && !signal.aborted) {
        (mode === "apply" ? reportApply : report)(error.message, true);
      } else if (mode === "apply") {
        reportApply(hasAppliedStage ? "변경 사항을 적용하지 못했습니다. 이전에 적용한 배치를 유지합니다."
          : "무대 배치를 적용하지 못했습니다. 브라우저에서 영상 녹화를 지원하는지 확인하고 다시 시도해 주세요.", true);
      } else if (!signal.aborted) report(error.message === "This browser does not support video recording."
        ? error.message : mode === "export" ? "Could not export the 3D Previs MP4. Please try again." : "Could not play the camera path.", true);
    } finally {
      operation = undefined;
      playback = undefined;
      playPathButton.textContent = "Play path";
      controls.disabled = false;
      for (const control of lockedControls) control.disabled = false;
      capture.block(false);
      for (const button of stageViewButtons) button.disabled = false;
      pathPaused = isPlayback && signal.aborted;
      if (!pathPaused) viewTime = motionDuration ? editTime : selectedFrame;
      if (deferredStage) {
        const stageToRestore = deferredStage;
        deferredStage = undefined;
        restoreStage(stageToRestore);
      } else if (!panel.hidden) draw(viewTime, pathPaused);
    }
  }

  playPathButton.addEventListener("click", () => {
    const now = performance.now();
    if (now < playLockedUntil || (operation && !playback) || capture.busy) return;
    playLockedUntil = now + 300;
    if (playback) playback.abort();
    else void runPath("play");
  });
  find("[data-export]").addEventListener("click", () => void runPath("export"));
  if (!beginApply) {
    applyButton.disabled = true;
    applyStatus.innerHTML = '<a href="/kling/#previs-3d">스튜디오</a>에서 3D Previs를 열면 배치를 적용할 수 있습니다.';
  } else {
    applyButton.addEventListener("click", () => {
      if (operation || capture.busy) return;
      const send = beginApply();
      if (send) send(runPath("apply"));
      else reportApply("스튜디오에서 3D Previs를 다시 열어 주세요.", true);
    });
  }
  new ResizeObserver(refresh).observe(stage);
  if (initialStage) restoreStage(initialStage);
  else {
    scene.resize();
    update();
  }
  const page = panel.closest(".previs-3d-page");
  if (page) {
    listenForRgbMotion(() => page.hidden ? null : {
      selected: Boolean(scene.motionTarget(selectedObject)), revision: selectionRevision,
    }, receiveRgbMotion);
    if (!beginApply) {
      const handoff = takeRgbHandoff();
      if (handoff?.stage) {
        scene.restore(handoff.stage.state);
        const selection = scene.motionSelectionAt(handoff.stage.targetIndex);
        if (selection && scene.motionTarget(selection)) selectObject(selection);
        update();
      }
      if (handoff) receiveRgbMotion(handoff.clip);
      window.addEventListener("pagehide", () => {
        const targetIndex = scene.motionTarget(selectedObject) ? scene.motionTargetIndex(selectedObject) : -1;
        saveRgbStage(scene.snapshot(), targetIndex);
      });
    }
  }
  return restoreStage;
}
