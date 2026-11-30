import { localizeStaticPage, readSiteLanguage } from "../site-language.mjs";
import { accessMessage, accessNeedsLogin, isStudioPhoto, loadVideoAccess, queueVideo, videoErrorMessage, videoModels, videoText, waitForVideo } from "../video-studio.mjs";

const byId = id => document.getElementById(id);
const language = readSiteLanguage();
const translate = (message, values) => videoText(language, message, values);
localizeStaticPage(language, translate);

const models = byId("models");
const form = byId("studio");
const inputs = byId("inputs");
const ratios = byId("ratio-select");
const photo = byId("photo");
const preview = byId("photo-preview");
const photoError = byId("photo-error");
const retryAccess = byId("retry-access");
const output = byId("output");
const previewModel = byId("preview-model");
const status = byId("status");
const check = byId("check");
const frames = new Map([
  ["16:9", [16, 9]],
  ["9:16", [9, 16]],
  ["1:1", [1, 1]],
]);
let selectedModel = videoModels[0];
let access;
let jobId;
let jobFrame;
let started;
let busy = false;
let resultUrl;
let resultModel;
let previewUrl;
let accessRequest = 0;

function updatePreviewModel() {
  const selection = translate("선택 모델: {model}", { model: selectedModel.name });
  previewModel.textContent = !resultModel ? selection : resultModel.id === selectedModel.id
    ? resultModel.name : `${resultModel.name} · ${selection}`;
}

function selectModel(option) {
  selectedModel = option;
  for (const button of models.children) button.setAttribute("aria-pressed", String(button.dataset.model === option.id));
  updatePreviewModel();
}

for (const option of videoModels) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "model";
  button.dataset.model = option.id;
  button.lang = "en";
  button.textContent = option.name;
  button.addEventListener("click", () => selectModel(option));
  models.append(button);
}
selectModel(selectedModel);

const canGenerate = () => access?.admin && access.available && access.remaining > 0;

function updateControls() {
  inputs.disabled = busy;
  byId("submit").disabled = busy || !canGenerate();
  byId("admin-link").hidden = !accessNeedsLogin(access);
  byId("connection").textContent = translate(accessMessage(access), { count: access?.remaining });
  retryAccess.hidden = !(access?.error || (access?.admin && !access.available));
  check.hidden = busy || !jobId;
  check.disabled = access?.admin === false;
}

async function refreshAccess() {
  const request = ++accessRequest;
  retryAccess.disabled = true;
  const current = await loadVideoAccess();
  if (request !== accessRequest) return;
  access = current;
  retryAccess.disabled = false;
  updateControls();
}

function clearPreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
  preview.hidden = true;
  preview.removeAttribute("src");
}

function rejectPhoto() {
  clearPreview();
  photo.value = "";
  photoError.textContent = translate(videoErrorMessage({ code: "image" }));
  photoError.hidden = false;
}

photo.addEventListener("change", () => {
  clearPreview();
  photoError.hidden = true;
  const selected = photo.files[0];
  if (!selected) return;
  if (!isStudioPhoto(selected)) return rejectPhoto();
  preview.src = previewUrl = URL.createObjectURL(selected);
});
preview.addEventListener("load", () => { if (previewUrl) preview.hidden = false; });
preview.addEventListener("error", () => { if (previewUrl) rejectPhoto(); });

async function framePhoto(original, [across, down]) {
  try {
    if (!isStudioPhoto(original)) throw new Error("image");
    await preview.decode();
    const { naturalWidth: width, naturalHeight: height } = preview;
    if (!width || !height) throw new Error("image");
    if (width * down === height * across && Math.min(width, height) >= 480) return original;

    const scale = Math.min(width / across, height / down);
    const cropWidth = across * scale;
    const cropHeight = down * scale;
    const unit = Math.min(Math.floor(1920 / Math.max(across, down)), Math.max(Math.round(scale), Math.ceil(480 / Math.min(across, down))));
    const canvas = document.createElement("canvas");
    canvas.width = across * unit;
    canvas.height = down * unit;
    const context = canvas.getContext("2d", { alpha: false });
    context.drawImage(preview, (width - cropWidth) / 2, (height - cropHeight) / 2, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.75, 0.6]) {
      const framed = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
      if (isStudioPhoto(framed)) return framed;
    }
  } catch {}
  throw Object.assign(new Error("image"), { code: "image" });
}

function report(message, error = false) {
  status.textContent = translate(message);
  status.toggleAttribute("data-error", error);
}

function clearVideo() {
  output.replaceChildren();
  if (resultUrl?.startsWith("blob:")) URL.revokeObjectURL(resultUrl);
  resultUrl = undefined;
  resultModel = undefined;
  updatePreviewModel();
}

async function showVideo() {
  const result = await waitForVideo(jobId, report, started);
  clearVideo();
  resultUrl = result.url;
  const player = document.createElement("video");
  player.controls = true;
  player.autoplay = true;
  player.muted = true;
  player.defaultMuted = true;
  player.playsInline = true;
  if (jobFrame) {
    player.classList.add("framed-video");
    player.style.setProperty("--frame-ratio", jobFrame[0] / jobFrame[1]);
  }
  player.src = resultUrl;
  const download = document.createElement("a");
  download.href = resultUrl;
  if (resultUrl.startsWith("blob:")) download.download = `${result.model}.mp4`;
  else {
    download.target = "_blank";
    download.rel = "noopener";
  }
  download.textContent = translate("영상 내려받기");
  output.append(player, download);
  resultModel = videoModels.find(option => option.id === result.model);
  updatePreviewModel();
  jobId = undefined;
  report("영상이 완성되었습니다.");
}

async function run(create) {
  if (busy) return;
  busy = true;
  updateControls();
  try {
    if (create) {
      const modelId = selectedModel.id;
      jobId = undefined;
      started = Date.now();
      jobFrame = frames.get(ratios.querySelector(":checked").value);
      const original = photo.files[0];
      if (jobFrame) report("사진을 준비하는 중…");
      const frame = jobFrame ? await framePhoto(original, jobFrame) : original;
      jobId = await queueVideo(modelId, frame, byId("prompt").value, report);
      clearVideo();
      void refreshAccess();
    }
    await showVideo();
  } catch (error) {
    if (error.code === "submit") jobId = undefined;
    if (error.code === "admin") access = { admin: false };
    if (error.code === "limit") access = { admin: true, available: true, remaining: 0 };
    report(videoErrorMessage(error), true);
  } finally {
    busy = false;
    updateControls();
    void refreshAccess();
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (canGenerate()) void run(true);
});
retryAccess.addEventListener("click", refreshAccess);
check.addEventListener("click", () => { if (jobId) void run(false); });
window.addEventListener("pageshow", event => { if (event.persisted) void refreshAccess(); });
window.addEventListener("focus", refreshAccess);
void refreshAccess();
