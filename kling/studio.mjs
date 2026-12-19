import { copyCatalog, localizeStaticPage, readSiteLanguage } from "../site-language.mjs";
import { accessMessage, canGenerateVideo, isPhotoUpload, loadVideoAccess, prepareStudioPhoto, queueStudioVideo, videoErrorMessage, videoText, waitForVideo, watchVideoAccess } from "../video-studio.mjs";
import { chooseVideoModel, defaultVideoDuration, magiModel, studioVideoDurations, studioVideoModels, studioVideoSizes, videoDurationPresets } from "./models.mjs";
import { nanoBananaHandoffError, nanoBananaVideoSource, takeNanoBananaStudioImage } from "../nano-banana-studio.mjs";
import { recordPrevis } from "./previs.mjs";
import { setupPrevisControls } from "./previs-controls.mjs";
import { encodePrevisMp4 } from "./previs-export.mjs";
import { setupStudioPrevis } from "./previs-page.mjs";
import { mountBlenderUploads } from "./blender-uploads.mjs";
import { setupPromptTranslation } from "./prompt-translation.mjs";
import { setupPromptVoice } from "./prompt-voice.mjs";
import { adminGenerationMessage, requireGenerationAdmin } from "../admin-session.mjs";

const studioText = copyCatalog(`
관리자 전용|Admins only|管理者専用|仅限管理员|Réservé aux administrateurs
모델 정보|Model details|モデル情報|模型详情|Détails des modèles
선택됨|Selected|選択済み|已选择|Sélectionné
지금 선택한 모델: {model}|Currently selected model: {model}|選択中のモデル: {model}|当前所选模型：{model}|Modèle sélectionné : {model}
모델: {model}|Model: {model}|モデル: {model}|模型：{model}|Modèle : {model}
선택된 카메라: {preset}|Selected camera: {preset}|選択中のカメラ: {preset}|当前所选相机：{preset}|Caméra sélectionnée : {preset}
오디오 켜짐|Audio on|音声あり|音频开启|Audio activé
오디오 꺼짐|Audio off|音声なし|音频关闭|Audio désactivé
이 모델에서 지원하는 영상 길이를 선택해 주세요.|Choose a supported duration for this model.|このモデルに対応する動画の長さを選んでください。|请选择此模型支持的视频时长。|Choisissez une durée prise en charge par ce modèle.
얼굴 유지 프롬프트 자동 적용|Face-preservation instruction added automatically|顔を維持する指示を自動追加|自动添加保留面部特征的提示|Consigne de préservation du visage ajoutée automatiquement
영어로 번역|Translate to English|英語に翻訳|翻译成英语|Traduire en anglais
한국어 원문|Korean source text|韓国語の原文|韩语原文|Texte original coréen
입력란에서 바꾸기|Replace in input field|入力欄で置き換え|在输入栏中替换|Remplacer dans le champ de saisie
프롬프트를 번역하는 중…|Translating prompt…|プロンプトを翻訳しています…|正在翻译提示词…|Traduction du prompt…
프롬프트 번역을 완료했습니다.|Prompt translated.|プロンプトを翻訳しました。|提示词已翻译。|Le prompt a été traduit.
프롬프트를 번역하지 못했습니다. 원문은 그대로입니다. 다시 시도해 주세요.|Could not translate the prompt. Your text is unchanged. Try again.|プロンプトを翻訳できませんでした。入力内容は変更されていません。もう一度お試しください。|无法翻译提示词。原有内容未更改，请重试。|Impossible de traduire le prompt. Votre texte n’a pas été modifié. Réessayez.
번역 결과가 1,500자를 넘습니다. 프롬프트를 줄인 후 다시 시도해 주세요.|The translation exceeds 1,500 characters. Shorten the prompt and try again.|翻訳結果が1,500文字を超えています。プロンプトを短くして再試行してください。|译文超过 1,500 个字符。请缩短提示词后重试。|La traduction dépasse 1 500 caractères. Raccourcissez le prompt et réessayez.
`, "ko", videoText);

const byId = id => document.getElementById(id);
const language = readSiteLanguage();
const translate = (message, values) => studioText(language, message, values);
localizeStaticPage(language, translate);
document.title = `${translate("영상 스튜디오")} · toastai`;

const models = byId("models");
const form = byId("studio");
const inputs = byId("inputs");
const durations = byId("duration-setting");
const durationOptions = byId("duration-options");
const ratios = byId("ratio-select");
const modelSummary = byId("model-summary");
const selectedModel = byId("selected-model");
const magiBadge = byId("magi-model-badge");
const selectedSettings = byId("selected-settings");
const prompt = byId("prompt");
const promptVoice = setupPromptVoice(prompt, byId("prompt-voice"), byId("prompt-voice-status"), () => language);
const pendingPromptTranslation = setupPromptTranslation(prompt, translate, updateControls, promptVoice.stop);
byId("previs").addEventListener("click", promptVoice.cancel);
const autoModel = byId("auto-model");
const creditEstimate = byId("credit-estimate");
const promptHelp = byId("prompt-help");
const photo = byId("photo");
const preview = byId("photo-preview");
const photoHelp = byId("photo-help");
const photoError = byId("photo-error");
const retryAccess = byId("retry-access");
const output = byId("output");
const previewModel = byId("preview-model");
const status = byId("status");
const check = byId("check");
const submit = byId("submit");
const generationResult = output.closest(".result");
const previsButton = byId("previs");
const previsResult = byId("previs-result");
const previsStatus = byId("previs-status");
const previsVideo = byId("previs-video");
const previsConfirmation = byId("previs-confirmation");
const previsGenerate = byId("previs-generate");
const previsExport = byId("previs-export");
const cameraTag = byId("selected-camera");
const cameraControls = setupPrevisControls(byId("previs-camera"), blenderChanged => {
  const preset = cameraControls.preset();
  const label = preset ? translate("선택된 카메라: {preset}", { preset: preset.label }) : "";
  if (cameraTag.textContent !== label) cameraTag.textContent = label;
  clearPrevis();
  if (blenderChanged) blenderUploads.report();
  updateControls();
});
const blenderUploads = mountBlenderUploads(byId("blender-upload"), {
  setCamera(preset) {
    if (preset || cameraControls.blenderGuide()) clearPrevis();
    cameraControls.setBlenderCamera(preset);
  },
  hasCamera: cameraControls.blenderGuide,
  onChange: updateControls,
});
const frames = new Map(Object.keys(studioVideoSizes).map(ratio => [ratio, ratio.split(":").map(Number)]));
const modelParam = new URLSearchParams(window.location.search).get("model");
const magiParam = modelParam?.trim().toLowerCase();
const requestedModel = magiParam === magiModel || magiParam === "magi2" ? magiModel : modelParam;
let selection = studioVideoModels.some(option => option.id === requestedModel) ? requestedModel : "auto";
let access;
let jobId;
let jobFrame;
let jobModel;
let started;
let busy = false;
let resultUrl;
let resultModel;
let selectedPhoto;
let previewUrl;
let accessRequest = 0;
let previsRequest;
let previsUrl;
let previsClip;
let previsTake = 0;
let appliedStage;
let pendingStage;

function selectedOption() {
  const modelId = selection === "auto" ? chooseVideoModel(selection, access, prompt.value) : selection;
  return studioVideoModels.find(option => option.id === modelId);
}

function updatePreviewModel(option = selectedOption()) {
  const title = option && translate(option.title);
  const selectionText = selection === "auto" ? [translate("자동"), title].filter(Boolean).join(" · ") : title ?? "";
  previewModel.textContent = resultModel ? translate(resultModel.title) : selectionText;
}

function selectedRatio() {
  return ratios.querySelector(":checked").value;
}

function selectedDuration() {
  return Number(durationOptions.querySelector(":checked").value);
}

function presetText(option) {
  const { resolution, generate_audio: audio } = option.settings;
  return [selectedRatio(), resolution, `${selectedDuration()}s`, translate(audio ? "오디오 켜짐" : "오디오 꺼짐")].join(" · ");
}

function renderDurations() {
  durationOptions.replaceChildren(...videoDurationPresets.map(duration => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    const value = document.createElement("span");
    const selectedLabel = document.createElement("span");
    input.type = "radio";
    input.name = "duration";
    input.value = duration;
    input.checked = duration === defaultVideoDuration;
    value.textContent = duration < 60 ? translate("{count}초", { count: duration }) : translate("{count}분", { count: duration / 60 });
    selectedLabel.className = "duration-selected";
    selectedLabel.setAttribute("aria-hidden", "true");
    selectedLabel.textContent = translate("선택됨");
    label.append(input, value, selectedLabel);
    return label;
  }));
}

function setSelection(value, moveToForm = false) {
  clearPrevis();
  selection = value;
  updateControls();
  if (moveToForm) {
    selectedModel.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    modelSummary.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });
  }
}

autoModel.addEventListener("click", () => setSelection("auto"));
byId("model-details").addEventListener("click", ({ currentTarget }) => {
  currentTarget.setAttribute("aria-expanded", String(currentTarget.getAttribute("aria-expanded") === "false"));
});
prompt.addEventListener("input", updateControls);
durations.addEventListener("change", updateControls);
ratios.addEventListener("change", updateControls);

const modelButtons = studioVideoModels.map(option => {
  const button = document.createElement("button");
  const title = document.createElement("strong");
  const name = document.createElement("small");
  const description = document.createElement("small");
  const cost = document.createElement("span");
  const availability = document.createElement("small");
  const checkmark = document.createElement("span");
  const selectedLabel = document.createElement("span");
  button.type = "button";
  button.className = "model";
  title.textContent = `${option.icon} ${translate(option.title)}`;
  name.lang = "en";
  name.textContent = option.name;
  description.textContent = translate(option.description);
  cost.className = "model-cost";
  cost.textContent = translate("{count} 크레딧", { count: option.credits });
  availability.textContent = translate("관리자 전용");
  checkmark.className = "model-check";
  checkmark.setAttribute("aria-hidden", "true");
  checkmark.textContent = "✓";
  selectedLabel.className = "model-selected";
  selectedLabel.setAttribute("aria-hidden", "true");
  selectedLabel.textContent = translate("선택됨");
  button.append(title, name, description, cost, availability, checkmark, selectedLabel);
  button.addEventListener("click", () => setSelection(option.id, true));
  models.append(button);
  return { option, button, checkmark, selectedLabel };
});

const canGenerate = option => !!option && canGenerateVideo(access) && access.models.includes(option.id);

function updateControls() {
  const option = selectedOption();
  const supportedDurations = selection === "auto" ? studioVideoDurations : option?.durations ?? studioVideoDurations;
  const durationInputs = durationOptions.querySelectorAll('input[name="duration"]');
  for (const input of durationInputs) {
    input.disabled = !supportedDurations.includes(Number(input.value));
    input.parentElement.title = input.disabled ? translate("이 모델에서 지원하지 않는 길이입니다.") : "";
  }
  if (!supportedDurations.includes(selectedDuration())) durationInputs[0].checked = true;
  const isMagi = option?.id === magiModel;
  if (magiBadge) {
    magiBadge.hidden = !isMagi;
    if (!magiBadge.hidden) magiBadge.textContent = translate("모델: {model}", { model: option.name });
  }
  const paid = !!option && !isMagi;
  const paidMessage = "이 모델은 유료 전용입니다.";
  const needsLogin = access?.admin === false;
  const unavailable = !!option && access?.available && !access.models.includes(option.id);
  const manualSelection = selection !== "auto" && option;
  autoModel.setAttribute("aria-pressed", String(selection === "auto"));
  for (const { option: model, button, checkmark, selectedLabel } of modelButtons) {
    const selected = selection === model.id;
    button.setAttribute("aria-pressed", String(selected));
    checkmark.hidden = selectedLabel.hidden = !selected;
  }
  modelSummary.hidden = !manualSelection;
  if (manualSelection) {
    selectedModel.textContent = translate("지금 선택한 모델: {model}", { model: option.name });
    selectedSettings.textContent = presetText(option);
  }
  const help = manualSelection ? translate("얼굴 유지 프롬프트 자동 적용") : isMagi ? presetText(option) : translate("{count}초 · 무음 · 얼굴 유지 프롬프트 자동 적용", { count: selectedDuration() });
  promptHelp.lastChild.data = ` · ${help}`;
  const estimate = isMagi ? translate("{count} 크레딧", { count: option.credits }) : paid
    ? [!needsLogin && translate(paidMessage), translate("이 모델은 {count} 크레딧이 필요해요.", { count: option.credits })].filter(Boolean).join(" ")
    : "";
  if (creditEstimate.textContent !== estimate) creditEstimate.textContent = estimate;
  creditEstimate.hidden = !estimate;
  updatePreviewModel(option);
  byId("model-select").disabled = busy;
  inputs.disabled = busy;
  submit.disabled = busy || !selectedPhoto || (!needsLogin && !canGenerate(option));
  blenderUploads.update(!submit.disabled);
  previsButton.disabled = busy || !selectedPhoto || !!previsRequest;
  previsGenerate.disabled = !previsClip || previsClip.exporting || submit.disabled;
  previsExport.disabled = !previsClip || previsClip.exporting || busy;
  byId("admin-link").hidden = !needsLogin;
  byId("connection").textContent = translate(unavailable ? "현재 이용 불가" : accessMessage(access), { count: access?.remaining });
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

async function syncPhoto() {
  clearPrevis();
  clearPreview();
  selectedPhoto = undefined;
  photoError.hidden = true;
  photoError.textContent = "";
  const file = photo.files[0];
  photoHelp.hidden = !!file;
  photo.setAttribute("aria-describedby", file ? "photo-error" : "photo-help");
  updateControls();
  if (!file) return;
  if (!isPhotoUpload(file)) {
    photoError.textContent = translate(videoErrorMessage({ code: "image" }));
    photoError.hidden = false;
    return;
  }

  let blob;
  try {
    ({ blob } = await prepareStudioPhoto(file));
  } catch {
    if (photo.files[0] !== file) return;
    clearPreview();
    photoError.textContent = "Could not read the selected photo.";
    photoError.hidden = false;
    return;
  }
  if (photo.files[0] !== file) return;
  preview.src = previewUrl = URL.createObjectURL(blob);
  selectedPhoto = blob;
  preview.hidden = false;
  updateControls();
}

async function restoreNanoBananaPhoto() {
  const previous = photo.files[0];
  try {
    const image = takeNanoBananaStudioImage();
    if (!image) return;
    const { file } = await nanoBananaVideoSource(image);
    if (photo.files[0] !== previous) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    photo.files = transfer.files;
    await syncPhoto();
  } catch {
    if (photo.files[0] !== previous) return;
    photoError.textContent = nanoBananaHandoffError(language);
    photoError.hidden = false;
    photo.setAttribute("aria-describedby", "photo-help photo-error");
  }
}

function discardPrevisVideo() {
  previsClip?.controller.abort();
  previsClip = undefined;
  if (previsUrl) {
    previsVideo.pause();
    previsVideo.removeAttribute("src");
    previsVideo.load();
    URL.revokeObjectURL(previsUrl);
    previsUrl = undefined;
  }
  previsVideo.hidden = previsConfirmation.hidden = true;
}

function clearPrevis() {
  if (previsResult.hidden) return;
  previsRequest?.abort();
  previsRequest = undefined;
  previsTake = 0;
  discardPrevisVideo();
  previsResult.hidden = true;
  generationResult.hidden = false;
  previsButton.disabled = busy || !selectedPhoto;
}

function reportPrevis(message, error = false) {
  previsStatus.textContent = message;
  previsStatus.toggleAttribute("data-error", error);
  previsStatus.hidden = !message;
}

function previsMp4(state, profile) {
  if (!state.encodes.has(profile)) {
    state.encodes.set(profile, encodePrevisMp4(state.clip, profile, state.controller.signal).catch(error => {
      state.encodes.delete(profile);
      throw error;
    }));
  }
  return state.encodes.get(profile);
}

async function exportPrevis() {
  const state = previsClip;
  if (!state || state.exporting || busy) return;
  state.exporting = true;
  updateControls();
  reportPrevis("Preparing your Previs MP4…");
  try {
    const mp4 = await previsMp4(state, "standard");
    if (previsClip !== state) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(mp4);
    link.download = "previs.mp4";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    reportPrevis("");
  } catch {
    if (previsClip === state) reportPrevis("Could not export the Previs MP4. Please try again.", true);
  } finally {
    if (previsClip === state) {
      state.exporting = false;
      updateControls();
    }
  }
}

async function runPrevis() {
  if (busy || previsRequest || !selectedPhoto) return;
  const request = previsRequest = new AbortController();
  const timeout = setTimeout(() => request.abort(new Error("The preview took too long. Please try again.")), 9_000);
  discardPrevisVideo();
  generationResult.hidden = true;
  previsResult.hidden = false;
  reportPrevis("Creating a free camera-motion preview…");
  previsStatus.focus();
  updateControls();
  try {
    const text = prompt.value.trim();
    if (!text || text.length > 1500) throw new Error("Enter a prompt between 1 and 1,500 characters first.");

    const frame = frames.get(selectedRatio());
    const preset = cameraControls.selected();
    const clip = await Promise.race([
      new Promise((_, reject) => request.signal.addEventListener("abort", () => reject(request.signal.reason), { once: true })),
      (async () => {
        await preview.decode().catch(() => { throw new Error("Could not read the uploaded photo."); });
        return recordPrevis(preview, frame, text, previsTake, request.signal, preset);
      })(),
    ]);
    if (previsRequest !== request) return;
    previsTake++;
    previsClip = { clip, controller: new AbortController(), encodes: new Map() };
    previsVideo.src = previsUrl = URL.createObjectURL(clip);
    previsVideo.hidden = previsConfirmation.hidden = false;
    if (document.activeElement === previsStatus) byId("previs-question").focus({ preventScroll: true });
    reportPrevis("");
  } catch (error) {
    if (previsRequest === request) reportPrevis(error.message || "Could not make a preview. Please try again.", true);
  } finally {
    clearTimeout(timeout);
    if (previsRequest === request) {
      previsRequest = undefined;
      updateControls();
    }
  }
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

async function run(create, referenceClip, blenderReference) {
  if (busy) return;
  const cameraPreset = (referenceClip ? cameraControls.selected() : cameraControls.preset())?.id;
  busy = true;
  updateControls();
  try {
    if (create) await requireGenerationAdmin();
    if (!referenceClip) clearPrevis();
    if (create) {
      const dictatedPrompt = await (pendingPromptTranslation() ?? promptVoice.stop());
      const option = selectedOption();
      if (!option) return;
      const modelId = option.id;
      const profile = modelId === "seedance-2.5" ? "seedance" : modelId === "kling-4" ? "kling" : "standard";
      let reference;
      let stageReference = false;
      let motionReference = false;
      if (blenderReference) {
        const { clip, camera } = blenderReference;
        blenderUploads.report(clip ? "Preparing the Blender Previs MP4…" : "Using Blender Camera as the motion guide.");
        if (clip) {
          try {
            reference = await encodePrevisMp4(clip, profile, new AbortController().signal, true);
          } catch {
            blenderUploads.report("Could not prepare the Blender Previs MP4. Try a new export, or use Generate in the photo card.", true);
            return;
          }
          blenderUploads.report(camera ? "Using the Blender Previs MP4 and Blender Camera as motion references." : "Using the Blender Previs MP4 as the camera-motion reference.");
        }
      } else if (referenceClip) {
        reportPrevis("Preparing the camera-motion reference…");
        try {
          reference = await previsMp4(referenceClip, profile);
        } catch {
          if (previsClip === referenceClip) reportPrevis("Could not prepare the Previs reference. Try again, or use Generate to continue without it.", true);
          return;
        }
        if (previsClip !== referenceClip) return;
        clearPrevis();
      } else if (pendingStage || appliedStage) {
        report("적용한 3D Previs를 준비하는 중…");
        const stage = pendingStage ? await pendingStage : appliedStage;
        if (!stage) {
          report("3D Previs를 적용하지 못했습니다. 무대 셋팅장에서 다시 적용해 주세요.", true);
          return;
        }
        try {
          reference = stage.mocap ? stage.clip : await previsMp4(stage, profile);
          stageReference = true;
          motionReference = !!stage.mocap;
        } catch {
          report("3D Previs 참조 영상을 준비하지 못했습니다. 다시 시도해 주세요.", true);
          return;
        }
      }
      jobId = undefined;
      jobModel = modelId;
      started = Date.now();
      const settings = {
        model: selection, expectedModel: modelId,
        duration: selectedDuration(),
        ratio: selectedRatio(),
        ...(cameraPreset && !stageReference && !blenderReference?.camera && { cameraPreset }),
        ...(blenderReference?.camera && { blenderCamera: blenderReference.camera }),
        ...(stageReference && { stagePrevis: true }),
      };
      jobFrame = frames.get(settings.ratio);
      const scenePrompt = dictatedPrompt ?? prompt.value;
      const generationPrompt = motionReference ? `${scenePrompt}\nMatch the moving mannequin’s full-body movements, gestures, and timing throughout the Previs reference.` : scenePrompt;
      jobId = await queueStudioVideo(settings, selectedPhoto, generationPrompt, report, reference);
      clearVideo();
      void refreshAccess();
    }
    await showVideo();
  } catch (error) {
    if (blenderReference && !jobId) blenderUploads.report("The Blender generation request did not start. See Generated Results for details.", true);
    if (error.code === "submit") jobId = undefined;
    if (error.code === "limit") report("");
    else if (error.code === "duration") report("이 모델에서 지원하는 영상 길이를 선택해 주세요.", true);
    else if (jobModel === magiModel && (error.detail || error.code === "submit" || error.code === "status")) {
      report(`Magi-2 server error: ${error.detail || "The Studio did not receive a valid generation response."}`, true);
    } else report(error.detail || (error.code === "voice" ? error.message : videoErrorMessage(error)), true);
  } finally {
    busy = false;
    updateControls();
    void refreshAccess();
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (busy || !selectedPhoto) return;
  if (access?.admin === false) {
    report(adminGenerationMessage, true);
    return;
  }
  if (!canGenerate(selectedOption())) return;
  if (event.submitter === blenderUploads.button) {
    const clip = blenderUploads.clip();
    const camera = cameraControls.blenderGuide();
    if (clip || camera) void run(true, undefined, { clip, camera });
  } else {
    blenderUploads.report();
    void run(true, event.submitter === previsGenerate ? previsClip : undefined);
  }
});
photo.addEventListener("change", syncPhoto);
prompt.addEventListener("input", clearPrevis);
ratios.addEventListener("change", clearPrevis);
previsButton.addEventListener("click", runPrevis);
const previs3dToggle = byId("previs-3d-toggle");
const previs3dPanel = byId("previs-3d");

function applyStageRecording(recording) {
  const pending = recording.then(result => {
    if (pendingStage !== pending) return pendingStage ?? appliedStage;
    pendingStage = undefined;
    if (!result) return undefined;
    const { clip, state, mocap } = result;
    appliedStage = { clip, state, mocap, controller: new AbortController(), encodes: new Map() };
    return appliedStage;
  });
  pendingStage = pending;
  return pending;
}

setupStudioPrevis(document.querySelector(".previs-3d-launch"), applyStageRecording);

previs3dToggle.addEventListener("click", () => {
  previs3dPanel.focus({ preventScroll: true });
  previs3dPanel.scrollIntoView({ block: "start" });
});
byId("previs-retry").addEventListener("click", runPrevis);
previsExport.addEventListener("click", exportPrevis);
previsVideo.addEventListener("error", () => {
  if (!previsUrl) return;
  discardPrevisVideo();
  reportPrevis("Could not play the preview in this browser. Please try again.", true);
  updateControls();
});
retryAccess.addEventListener("click", refreshAccess);
check.addEventListener("click", () => { if (jobId) void run(false); });
watchVideoAccess(refreshAccess, () => access?.admin || access?.remaining === 0);
renderDurations();
setSelection(selection);
if (photo.files.length) void syncPhoto();
void restoreNanoBananaPhoto();
void refreshAccess();
