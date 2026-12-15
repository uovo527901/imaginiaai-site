import { sendRgbMotion } from "./kling/previs-rgb-transfer.mjs";
import { prepareMocapVideo } from "./kling/previs-mocap-video.mjs";
import { bindHomeMessage } from "./homepage-copy.mjs";

export function mountHomeRgbMocap(panel, card, previsLink) {
  const find = selector => panel.querySelector(selector);
  const pickers = [...panel.querySelectorAll("[data-rgb-input]")].map(button => ({
    button,
    input: find(`#${button.dataset.rgbInput}`),
  }));
  const analyze = find("[data-rgb-analyze]"), apply = find("[data-rgb-apply]");
  const analyzeLabel = find("[data-rgb-analyze-label]");
  const analyzeText = analyzeLabel.textContent;
  const close = find("[data-rgb-close]");
  const status = find("[data-rgb-status]"), preview = find("[data-rgb-preview]");
  const video = find("video"), canvas = find("canvas");
  const context = canvas.getContext("2d");
  const handoffStatus = panel.nextElementSibling;
  for (const element of panel.querySelectorAll("[data-rgb-copy]")) {
    bindHomeMessage(element, element.textContent);
  }
  bindHomeMessage(close, close.getAttribute("aria-label"), {}, "aria-label");
  bindHomeMessage(video, video.getAttribute("aria-label"), {}, "aria-label");
  const report = (source = "", values, announceOnly = false) => {
    status.classList.toggle("sr-only", announceOnly);
    bindHomeMessage(status, source, values);
  };
  let selection, job, result, animation;
  let sending = false;

  function refresh() {
    analyze.disabled = !selection?.ready || Boolean(job) || sending;
    if (!job) bindHomeMessage(analyzeLabel, analyzeText);
    apply.disabled = !result || Boolean(job) || sending;
    for (const { button, input } of pickers) button.disabled = input.disabled = sending;
  }

  function reportProgress(percent) {
    const message = "영상 분석 중… {percent}%";
    const values = { percent };
    bindHomeMessage(analyzeLabel, message, values);
    report(message, values, true);
  }

  function clearPreview() {
    result = undefined;
    preview.hidden = true;
    video.pause();
  }

  function releaseSelection() {
    if (!selection) return;
    selection.controller.abort();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(selection.url);
    selection = undefined;
  }

  function draw() {
    if (!result || !context || preview.hidden) return;
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    const { skeletons, connections, rate } = result;
    const points = skeletons[Math.min(skeletons.length - 1, Math.round(video.currentTime * rate))];
    if (!points) return;
    const visible = point => point?.visibility >= .5;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (const { start, end } of connections) {
      const from = points[start], to = points[end];
      if (!visible(from) || !visible(to)) continue;
      context.moveTo(from.x * width, from.y * height);
      context.lineTo(to.x * width, to.y * height);
    }
    context.lineWidth = 5;
    context.strokeStyle = "#0b1820";
    context.stroke();
    context.lineWidth = 2.5;
    context.strokeStyle = "#61f5dc";
    context.stroke();
    context.fillStyle = "#fff";
    for (const point of points.filter(visible)) {
      context.beginPath();
      context.arc(point.x * width, point.y * height, 2.4, 0, 2 * Math.PI);
      context.fill();
    }
  }

  function stopDrawing() { cancelAnimationFrame(animation); }
  function drawPlayback() {
    draw();
    if (!video.paused && !video.ended) animation = requestAnimationFrame(drawPlayback);
  }
  video.addEventListener("play", () => { stopDrawing(); drawPlayback(); });
  for (const event of ["pause", "ended"]) video.addEventListener(event, stopDrawing);
  video.addEventListener("seeked", draw);

  function cancelAnalysis() {
    if (!job) return;
    job.abort();
    job = undefined;
    clearPreview();
    report();
    refresh();
  }

  function closePanel() {
    cancelAnalysis();
    video.pause();
    panel.hidden = true;
    card.setAttribute("aria-expanded", "false");
    card.focus({ preventScroll: true });
  }

  card.addEventListener("click", () => {
    panel.hidden = false;
    card.setAttribute("aria-expanded", "true");
  });
  close.addEventListener("click", closePanel);
  for (const { button, input } of pickers) {
    button.addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
      const [selected] = input.files;
      input.value = "";
      if (!selected) return;
      cancelAnalysis();
      clearPreview();
      releaseSelection();
      const controller = new AbortController();
      const source = selection = { url: URL.createObjectURL(selected), controller, ready: false };
      handoffStatus.hidden = true;
      report("영상 정보를 읽는 중…");
      refresh();
      try {
        await prepareMocapVideo(video, source.url, controller.signal);
        controller.signal.throwIfAborted();
        source.ready = true;
        report();
      } catch (error) {
        if (controller.signal.aborted) return;
        releaseSelection();
        report(error.message);
      } finally {
        refresh();
      }
    });
  }

  analyze.addEventListener("click", async () => {
    if (!selection?.ready || job || sending) return;
    const controller = job = new AbortController();
    const { signal } = controller;
    clearPreview();
    refresh();
    handoffStatus.hidden = true;
    reportProgress(0);
    const startupTimeout = setTimeout(() => {
      cancelAnalysis();
      report("자세 추적 준비 시간이 너무 오래 걸립니다. 연결을 확인하고 다시 시도해 주세요.");
    }, 30_000);
    signal.addEventListener("abort", () => clearTimeout(startupTimeout), { once: true });
    try {
      const { analyzeMocapVideo } = await import("./kling/previs-mocap.mjs").catch(() => {
        throw new Error("영상 분석기를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
      });
      signal.throwIfAborted();
      const analysis = await analyzeMocapVideo(video, signal, percent => {
        clearTimeout(startupTimeout);
        reportProgress(percent);
      });
      signal.throwIfAborted();
      result = analysis;
      canvas.width = Math.min(640, video.videoWidth);
      canvas.height = Math.max(1, Math.round(canvas.width * video.videoHeight / video.videoWidth));
      preview.hidden = false;
      video.currentTime = result.clip.frames[0].time;
      draw();
      report("분석 완료", {}, true);
    } catch (error) {
      if (signal.aborted) return;
      clearPreview();
      report(error.message || "영상을 분석하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      clearTimeout(startupTimeout);
      if (job === controller) { job = undefined; refresh(); }
    }
  });

  apply.addEventListener("click", async () => {
    if (!result || sending) return;
    sending = true;
    refresh();
    report("3D Previs에 움직임을 전달하는 중…");
    try {
      const delivery = await sendRgbMotion(result.clip, previsLink.href);
      closePanel();
      report();
      handoffStatus.hidden = false;
      bindHomeMessage(handoffStatus, delivery === "navigating" ? "3D Previs를 여는 중…" : delivery === "waiting"
        ? "열려 있는 3D Previs 탭에서 움직일 마네킹을 선택해 주세요."
        : "선택된 마네킹에 적용했습니다. 열려 있는 3D Previs 탭에서 확인해 주세요.");
    } catch (error) {
      report(error.message || "3D Previs에 적용하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      sending = false;
      refresh();
    }
  });

  window.addEventListener("pagehide", event => {
    cancelAnalysis();
    if (!event.persisted) {
      clearPreview();
      releaseSelection();
    }
    else video.pause();
  });
  refresh();
}
