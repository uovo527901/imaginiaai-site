import { copyCatalog, localizeStaticPage, readSiteLanguage } from "../site-language.mjs";
import { accessMessage, canGenerateVideo, isStudioPhoto, loadVideoAccess, queueStudioVideo, videoErrorMessage, videoText, waitForVideo, watchVideoAccess } from "../video-studio.mjs";
import { chooseVideoModel, defaultVideoDuration, magiModel, magiSettings, studioVideoModels } from "./models.mjs";

const studioText = copyCatalog(`
무료 3회 가능|3 free attempts|無料で3回まで|可免费使用 3 次|3 essais gratuits
무료 3회 가능, 1 크레딧|3 free attempts, 1 credit|無料で3回まで、1クレジット|可免费使用 3 次，1 积分|3 essais gratuits, 1 crédit
`, "ko", videoText);

const byId = id => document.getElementById(id);
const language = readSiteLanguage();
const translate = (message, values) => studioText(language, message, values);
localizeStaticPage(language, translate);
document.title = `${translate("영상 스튜디오")} · toastai`;

const models = byId("models");
const form = byId("studio");
const inputs = byId("inputs");
const ratios = byId("ratio-select");
const prompt = byId("prompt");
const autoModel = byId("auto-model");
const creditEstimate = byId("credit-estimate");
const promptHelp = byId("prompt-help");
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
let selection = new URLSearchParams(window.location.search).get("model") === magiModel ? magiModel : "auto";
let access;
let jobId;
let jobFrame;
let jobModel;
let started;
let busy = false;
let resultUrl;
let resultModel;
let previewUrl;
let accessRequest = 0;

function selectedOption() {
  const modelId = selection === "auto" ? chooseVideoModel(selection, access, defaultVideoDuration, prompt.value) : selection;
  return studioVideoModels.find(option => option.id === modelId);
}

function updatePreviewModel(option = selectedOption()) {
  const title = option && translate(option.title);
  const selectionText = selection === "auto" ? [translate("자동"), title].filter(Boolean).join(" · ") : title ?? "";
  previewModel.textContent = resultModel ? translate(resultModel.title) : selectionText;
}

function setSelection(value) {
  selection = value;
  updateControls();
}

autoModel.addEventListener("click", () => setSelection("auto"));
prompt.addEventListener("input", updateControls);
ratios.addEventListener("change", updateControls);

const modelButtons = studioVideoModels.map(option => {
  const button = document.createElement("button");
  const title = document.createElement("strong");
  const name = document.createElement("small");
  const description = document.createElement("small");
  const cost = document.createElement("span");
  const availability = document.createElement("small");
  button.type = "button";
  button.className = "model";
  title.textContent = `${option.icon} ${translate(option.title)}`;
  name.lang = "en";
  name.textContent = option.name;
  description.textContent = translate(option.description);
  cost.className = "model-cost";
  cost.textContent = translate("{count} 크레딧", { count: option.credits });
  availability.textContent = translate(option.id === magiModel ? "무료 3회 가능" : "유료 전용");
  button.append(title, name, description, cost, availability);
  button.addEventListener("click", () => setSelection(option.id));
  models.append(button);
  return { option, button };
});

const canGenerate = option => !!option && canGenerateVideo(access) && access.models.includes(option.id);

function updateControls() {
  const option = selectedOption();
  const isMagi = option?.id === magiModel;
  const paid = !!option && !isMagi;
  const paidMessage = "이 모델은 유료 전용입니다.";
  const needsLogin = paid && access?.admin === false;
  const unavailable = !!option && access?.available && !access.models.includes(option.id);
  autoModel.setAttribute("aria-pressed", String(selection === "auto"));
  for (const { option: model, button } of modelButtons) {
    button.setAttribute("aria-pressed", String(selection === model.id));
  }
  ratios.hidden = isMagi;
  promptHelp.lastChild.data = ` · ${isMagi ? `${magiSettings.ratio} · ${magiSettings.resolution} · ${magiSettings.duration}s · Audio on` : translate("5초 · 무음 · 얼굴 유지 프롬프트 자동 적용")}`;
  const estimate = isMagi ? translate("무료 3회 가능, 1 크레딧") : paid
    ? [!needsLogin && translate(paidMessage), translate("이 모델은 {count} 크레딧이 필요해요.", { count: option.credits })].filter(Boolean).join(" ")
    : "";
  if (creditEstimate.textContent !== estimate) creditEstimate.textContent = estimate;
  creditEstimate.hidden = !estimate;
  updatePreviewModel(option);
  byId("model-select").disabled = busy;
  inputs.disabled = busy;
  byId("submit").disabled = busy || !canGenerate(option);
  byId("admin-link").hidden = !needsLogin;
  byId("connection").textContent = translate(needsLogin ? paidMessage : unavailable ? "현재 이용 불가" : accessMessage(access), { count: access?.remaining });
  retryAccess.hidden = needsLogin || !(unavailable || access?.error || access?.available === false);
  check.hidden = busy || !jobId;
}

async function refreshAccess() {
  const request = ++accessRequest;
  retryAccess.disabled = true;
  const current = await loadVideoAccess(true);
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
  const polling = jobModel === magiModel ? { timeoutMs: 20 * 60_000, intervalMs: 10_000 } : undefined;
  const result = await waitForVideo(jobId, report, started, polling);
  clearVideo();
  resultUrl = result.url;
  const player = document.createElement("video");
  player.controls = true;
  player.autoplay = true;
  player.muted = result.model !== magiModel;
  player.defaultMuted = player.muted;
  player.playsInline = true;
  if (jobFrame) {
    player.classList.add("framed-video");
    player.style.setProperty("--frame-ratio", jobFrame[0] / jobFrame[1]);
  }
  player.src = resultUrl;
  const download = document.createElement("a");
  download.href = resultUrl;
  if (resultUrl.startsWith("blob:") || new URL(resultUrl, location.origin).origin === location.origin) download.download = `${result.model}.mp4`;
  else {
    download.target = "_blank";
    download.rel = "noopener";
  }
  download.textContent = translate("영상 내려받기");
  output.append(player, download);
  resultModel = studioVideoModels.find(option => option.id === result.model);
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
      const modelId = selectedOption()?.id;
      if (!modelId) return;
      jobId = undefined;
      jobModel = modelId;
      started = Date.now();
      const isMagi = modelId === magiModel;
      const settings = { model: selection, expectedModel: modelId, duration: selection === magiModel ? magiSettings.duration : defaultVideoDuration };
      const text = prompt.value;
      const original = photo.files[0];
      const ratio = isMagi ? magiSettings.ratio : ratios.querySelector(":checked").value;
      jobFrame = frames.get(ratio);
      const frame = !isMagi && jobFrame ? await framePhoto(original, jobFrame) : original;
      jobId = await queueStudioVideo({ ...settings, ratio }, frame, text, report);
      clearVideo();
      void refreshAccess();
    }
    await showVideo();
  } catch (error) {
    if (error.code === "submit") jobId = undefined;
    if (error.code === "limit") report("");
    else if (jobModel === magiModel && (error.detail || error.code === "submit" || error.code === "status")) {
      report(`Magi-2 server error: ${error.detail || "The Studio did not receive a valid generation response."}`, true);
    } else report(error.detail || videoErrorMessage(error), true);
  } finally {
    busy = false;
    updateControls();
    void refreshAccess();
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (canGenerate(selectedOption())) void run(true);
});
retryAccess.addEventListener("click", refreshAccess);
check.addEventListener("click", () => { if (jobId) void run(false); });
watchVideoAccess(refreshAccess, () => access?.admin || access?.remaining === 0);
updateControls();
void refreshAccess();
