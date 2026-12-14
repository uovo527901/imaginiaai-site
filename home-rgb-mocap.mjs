import { sendRgbMotion } from "./kling/previs-rgb-transfer.mjs";
import { bindHomeMessage } from "./homepage-copy.mjs";

export function mountHomeRgbMocap(panel, card, previsLink) {
  const find = selector => panel.querySelector(selector);
  const pickers = [...panel.querySelectorAll("[data-rgb-input]")].map(button => ({
    button,
    input: find(`#${button.dataset.rgbInput}`),
  }));
  const analyze = find("[data-rgb-analyze]"), apply = find("[data-rgb-apply]");
  const status = find("[data-rgb-status]"), preview = find("[data-rgb-preview]");
  const video = find("video"), canvas = find("canvas");
  const context = canvas.getContext("2d");
  const handoffStatus = panel.nextElementSibling;
  for (const element of [...card.querySelectorAll("[data-rgb-copy]"), ...panel.querySelectorAll("[data-rgb-copy]")]) {
    bindHomeMessage(element, element.textContent);
  }
  bindHomeMessage(video, video.getAttribute("aria-label"), {}, "aria-label");
  const report = (source, values) => bindHomeMessage(status, source, values);
  const completeMessage = "분석 완료. 영상을 재생하면 스켈레톤을 확인할 수 있습니다.";
  let file, url, job, result, animation;
  let sending = false;

  function refresh() {
    analyze.disabled = !file || Boolean(job) || sending;
    apply.disabled = !result || Boolean(job) || sending;
    for (const { button, input } of pickers) button.disabled = input.disabled = sending;
  }

  function clearVideo() {
    result = undefined;
    preview.hidden = true;
    video.pause();
    video.removeAttribute("src");
    video.load();
    if (url) URL.revokeObjectURL(url);
    url = undefined;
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
    clearVideo();
    report(file ? "영상 분석을 다시 시작할 수 있습니다." : "분석할 영상을 선택해 주세요. (최대 10초)");
    refresh();
  }

  function closePanel() {
    cancelAnalysis();
    video.pause();
    panel.style.display = "none";
    card.focus({ preventScroll: true });
  }

  find("[data-rgb-close]").addEventListener("click", closePanel);
  for (const { button, input } of pickers) {
    button.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      const [selected] = input.files;
      input.value = "";
      if (!selected) return;
      cancelAnalysis();
      file = selected;
      clearVideo();
      handoffStatus.hidden = true;
      report("{filename} · ‘계속 → 분석하기’를 눌러 주세요.", { filename: file.name });
      refresh();
    });
  }

  analyze.addEventListener("click", async () => {
    if (!file || job || sending) return;
    const controller = job = new AbortController();
    const { signal } = controller;
    clearVideo();
    refresh();
    handoffStatus.hidden = true;
    report("영상 분석 중… 자세 추적 모델을 준비하고 있습니다.");
    try {
      const { analyzeMocapVideo } = await import("./kling/previs-mocap.mjs").catch(() => {
        throw new Error("영상 분석기를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.");
      });
      signal.throwIfAborted();
      url = URL.createObjectURL(file);
      const analysis = await analyzeMocapVideo(video, url, signal, percent => {
        report("영상 분석 중… {percent}%", { percent });
      });
      signal.throwIfAborted();
      result = analysis;
      canvas.width = Math.min(640, video.videoWidth);
      canvas.height = Math.max(1, Math.round(canvas.width * video.videoHeight / video.videoWidth));
      preview.hidden = false;
      video.currentTime = result.clip.frames[0].time;
      draw();
      report(completeMessage);
    } catch (error) {
      if (signal.aborted) return;
      clearVideo();
      report(error.message || "영상을 분석하지 못했습니다. 다시 시도해 주세요.");
    } finally {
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
      report(completeMessage);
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
    if (!event.persisted) clearVideo();
    else video.pause();
  });
  refresh();
}
