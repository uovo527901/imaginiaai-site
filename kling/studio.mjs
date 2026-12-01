import { localizeStaticPage, readSiteLanguage } from "../site-language.mjs";
import { accessMessage, accessNeedsLogin, canGenerateVideo, isStudioPhoto, loadVideoAccess, queueStudioVideo, videoErrorMessage, videoText, waitForVideo, watchVideoAccess } from "../video-studio.mjs";
import { chooseVideoModel, defaultVideoDuration, magiDurations, magiModel, magiRatios, videoModels } from "../video-models.mjs";

const byId = id => document.getElementById(id);
const language = readSiteLanguage();
const translate = (message, values) => videoText(language, message, values);
localizeStaticPage(language, translate);
document.title = `${translate("영상 스튜디오")} · toastai`;

const models = byId("models");
const form = byId("studio");
const inputs = byId("inputs");
const ratios = byId("ratio-select");
const duration = byId("duration");
const durationSetting = byId("duration-setting");
const prompt = byId("prompt");
const autoModel = byId("auto-model");
const manualModel = byId("manual-model");
const creditEstimate = byId("credit-estimate");
const promptHelp = byId("prompt-help");
const magiRatioHelp = byId("magi-ratio-help");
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
let selection = "auto";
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

function requestedDuration() {
  return selection === "auto" || selection === magiModel ? Number(duration.value) : defaultVideoDuration;
}

function selectedOption() {
  const modelId = chooseVideoModel(selection, access, requestedDuration(), prompt.value);
  return videoModels.find(option => option.id === modelId);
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

for (const seconds of magiDurations) duration.add(new Option(translate("{count}초", { count: seconds }), seconds));
duration.value = defaultVideoDuration;

autoModel.addEventListener("click", () => setSelection("auto"));
manualModel.addEventListener("click", () => setSelection(selectedOption()?.id ?? magiModel));
duration.addEventListener("change", updateControls);
prompt.addEventListener("input", updateControls);
ratios.addEventListener("change", updateControls);

const modelButtons = videoModels.map(option => {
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
  button.append(title, name, description, cost, availability);
  button.addEventListener("click", () => setSelection(option.id));
  models.append(button);
  return { option, button, availability };
});

const canGenerate = option => !!option && canGenerateVideo(access);

function updateControls() {
  if (selection !== "auto" && access?.available && !access.models.includes(selection)) selection = "auto";
  if (selection === "auto" && access?.available && !access.models.includes(magiModel)) duration.value = defaultVideoDuration;
  const option = selectedOption();
  const isMagi = option?.id === magiModel;
  autoModel.setAttribute("aria-pressed", String(selection === "auto"));
  manualModel.setAttribute("aria-pressed", String(selection !== "auto"));
  models.hidden = selection === "auto";
  for (const { option: model, button, availability } of modelButtons) {
    const locked = access?.admin === false && model.id !== magiModel;
    button.disabled = !access?.models?.includes(model.id);
    button.setAttribute("aria-pressed", String(selection === model.id));
    availability.textContent = locked ? translate("유료 전용") : button.disabled && access ? translate("현재 이용 불가") : "";
  }
  durationSetting.hidden = !(access?.models?.includes(magiModel) && (selection === "auto" || selection === magiModel));
  magiRatioHelp.hidden = !isMagi || ratios.querySelector(":checked").value !== "original";
  promptHelp.lastChild.data = ` · ${translate(isMagi ? "1080p · 25fps · 무음 · 얼굴 유지 프롬프트 자동 적용" : "5초 · 무음 · 얼굴 유지 프롬프트 자동 적용")}`;
  const estimate = option ? [translate("이 모델은 {count} 크레딧이 필요해요.", { count: option.credits }),
    isMagi && !access.admin && access.remaining > 0 ? translate("무료 생성 횟수로 이용할 수 있어요.") : ""].filter(Boolean).join(" ") : "";
  if (creditEstimate.textContent !== estimate) creditEstimate.textContent = estimate;
  creditEstimate.hidden = !estimate;
  updatePreviewModel(option);
  byId("model-select").disabled = busy;
  inputs.disabled = busy;
  byId("submit").disabled = busy || !canGenerate(option);
  byId("admin-link").hidden = !accessNeedsLogin(access);
  byId("connection").textContent = translate(accessMessage(access), { count: access?.remaining });
  retryAccess.hidden = !(access?.error || access?.available === false);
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

async function magiFrame(ratio) {
  if (ratio !== "original") return ratio;
  try {
    await preview.decode();
  } catch {
    throw Object.assign(new Error("image"), { code: "image" });
  }
  const actual = preview.naturalWidth / preview.naturalHeight;
  let closest = "16:9";
  let difference = Infinity;
  for (const candidate of magiRatios) {
    const [width, height] = candidate.split(":").map(Number);
    const distance = Math.abs(Math.log(actual / (width / height)));
    if (distance < difference) {
      closest = candidate;
      difference = distance;
    }
  }
  return closest;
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
  if (resultUrl.startsWith("blob:") || new URL(resultUrl, location.origin).origin === location.origin) download.download = `${result.model}.mp4`;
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
      const modelId = selectedOption()?.id;
      if (!modelId) return;
      jobId = undefined;
      jobModel = modelId;
      started = Date.now();
      const settings = { model: selection, expectedModel: modelId, duration: requestedDuration() };
      const text = prompt.value;
      const original = photo.files[0];
      const selectedRatio = ratios.querySelector(":checked").value;
      const ratio = modelId === magiModel && isStudioPhoto(original) ? await magiFrame(selectedRatio) : selectedRatio;
      jobFrame = modelId === magiModel && magiRatios.includes(ratio) ? ratio.split(":").map(Number) : frames.get(ratio);
      if (jobFrame) report("사진을 준비하는 중…");
      const frame = jobFrame ? await framePhoto(original, jobFrame) : original;
      jobId = await queueStudioVideo({ ...settings, ratio }, frame, text, report);
      clearVideo();
      void refreshAccess();
    }
    await showVideo();
  } catch (error) {
    if (error.code === "submit") jobId = undefined;
    if (error.code === "limit") report("");
    else report(videoErrorMessage(error), true);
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
