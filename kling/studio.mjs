import { localizeStaticPage, readSiteLanguage } from "../site-language.mjs";
import { accessMessage, accessNeedsLogin, loadVideoAccess, queueVideo, videoErrorMessage, videoModels, videoText, waitForVideo } from "../video-studio.mjs";

const byId = id => document.getElementById(id);
const language = readSiteLanguage();
const translate = (message, values) => videoText(language, message, values);
localizeStaticPage(language, translate);

const models = byId("models");
const form = byId("studio");
const inputs = byId("inputs");
const output = byId("output");
const status = byId("status");
const check = byId("check");
const fixedModel = document.body.dataset.model;
let model = fixedModel || videoModels[0].id;
let access;
let jobId;
let started;
let busy = false;
let resultUrl;
let accessRequest = 0;

function selectModel(id) {
  model = id;
  for (const button of models.children) button.setAttribute("aria-pressed", String(button.dataset.model === model));
}

if (models) {
  for (const option of videoModels) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "model";
    button.dataset.model = option.id;
    button.lang = "en";
    button.textContent = option.name;
    button.addEventListener("click", () => selectModel(option.id));
    models.append(button);
  }
  selectModel(model);
}

function updateControls() {
  const locked = !access?.available || !access.remaining;
  inputs.disabled = busy || locked;
  if (models) byId("model-select").disabled = busy;
  byId("admin-link").hidden = !accessNeedsLogin(access);
  byId("connection").textContent = translate(accessMessage(access), { count: access?.remaining });
  check.hidden = busy || !jobId;
  check.disabled = !access?.admin || !access.available;
}

async function refreshAccess() {
  const request = ++accessRequest;
  const current = await loadVideoAccess();
  if (request !== accessRequest) return;
  access = current;
  updateControls();
}

function report(message, error = false) {
  status.textContent = translate(message);
  status.toggleAttribute("data-error", error);
}

function clearVideo() {
  output.replaceChildren();
  if (resultUrl?.startsWith("blob:")) URL.revokeObjectURL(resultUrl);
  resultUrl = undefined;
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
  jobId = undefined;
  report("영상이 완성되었습니다.");
}

async function run(create) {
  if (busy) return;
  busy = true;
  updateControls();
  try {
    if (create) {
      jobId = undefined;
      started = Date.now();
      jobId = await queueVideo(model, byId("photo").files[0], byId("prompt").value, report);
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
  if (access?.available && access.remaining) void run(true);
});
check.addEventListener("click", () => { if (jobId) void run(false); });
window.addEventListener("pageshow", event => { if (event.persisted) void refreshAccess(); });
window.addEventListener("focus", refreshAccess);
void refreshAccess();
