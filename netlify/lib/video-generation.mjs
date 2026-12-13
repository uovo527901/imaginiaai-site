import { createHash, randomUUID } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { hasAdminSession } from "../functions/gallery.mjs";
import { academyToolModels, prepareToolGeneration } from "./academy-tool-generation.mjs";
import { currentUploadId, toolMediaPath } from "../../academy/tool-config.mjs";
import { completeUpload, toolStore } from "./academy-tool-media.mjs";
import { chooseVideoModel, defaultVideoDuration, extendedHomeDuration, homeVideoParts, homeVideoResolutions, magiModel, magiRatios, restyleVideoDurations, studioRatios, studioVideoDurations, studioVideoModels, studioVideoSizes } from "../../kling/models.mjs";
import { previsMp4Limit } from "../../kling/previs-export.mjs";
import { cameraKeyframes, cameraPresets } from "../../kling/previs-camera.mjs";
import { magiFps, magiKey, magiOutputUrl, magiPayload, magiRequest, uploadMagiReference } from "./magi-video.mjs";
import { englishVideoPrompt } from "./video-prompt.mjs";

const queue = "https://queue.fal.run";
const homeModels = new Map([
  ["seedance-2.5", {
    app: "bytedance/seedance-2.5",
    endpoint: "flash/image-to-video",
    startTimeout: 35,
    payload: (image, duration = defaultVideoDuration) => ({ image_url: image, duration: String(duration), generate_audio: false, resolution: "480p", codec: "H264", output_format: "mp4" }),
  }],
  ["kling-4", {
    app: "kling/v4",
    endpoint: "image-to-video",
    payload: (image, duration = defaultVideoDuration) => ({ start_image_url: image, duration, resolution: "1080p", hdr: false, generate_audio: false }),
  }],
]);
const restyleModel = "studio-restyle";
const restyleStyles = new Set(["Cinematic", "Anime", "Horror", "Action", "Ghibli", "Pixar", "Realistic"]);
const models = new Map([...homeModels, ...academyToolModels, [restyleModel, { app: "fal-ai/wan", endpoint: "v2.2-a14b/video-to-video" }]]);
const referenceEndpoints = new Map([
  ["seedance-2.5", "flash/reference-to-video"],
  ["kling-4", "reference-to-video"],
]);
class PrevisReferenceError extends Error {}

function cameraGuide(camera) {
  const valid = vectors => Array.isArray(vectors) && vectors.length === cameraKeyframes.length && vectors.every(vector =>
    Array.isArray(vector) && vector.length === 3 && vector.every(axis => Number.isFinite(axis) && Math.abs(axis) <= 1));
  if (!valid(camera?.positions) || (camera.directions !== undefined && !valid(camera.directions))) return null;
  const coordinates = vector => vector.map(axis => +axis.toFixed(3)).join(", ");
  const markers = cameraKeyframes.map((time, index) => `${time}s: (${coordinates(camera.positions[index])})${camera.directions ? ` facing (${coordinates(camera.directions[index])})` : ""}`);
  return `Follow this approximate Blender camera motion, scaling its 10s timeline to the full shot. The waypoints are relative camera positions in (right, up, backward) axes. Interpolate smoothly between: ${markers.join("; ")}.`;
}
const limit = 3;
const maxImageBytes = 2 * 1024 * 1024;
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
export const jobPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export const providerPattern = /^[\w-]{1,128}$/;
export const extensionLeaseMinutes = 8;

export function falKey() {
  return (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim();
}

function reply(status, data, detail) {
  return { status, body: status < 400 ? { ok: true, data } : { ok: false, code: data, ...(detail && { detail }) } };
}

function validImage(image) {
  if (typeof image !== "string" || image.length > Math.ceil(maxImageBytes / 3) * 4 + 32) return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if (!match || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length < 12 || bytes.length > maxImageBytes) return false;
  if (match[1] === "jpeg") return bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
  if (match[1] === "png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}

function previsBytes(reference) {
  if (typeof reference !== "string" || reference.length > Math.ceil(previsMp4Limit / 3) * 4 + 22) return null;
  const match = /^data:video\/mp4;base64,([A-Za-z0-9+/]+={0,2})$/.exec(reference);
  if (!match || match[1].length % 4) return null;
  const bytes = Buffer.from(match[1], "base64");
  return bytes.length > 32 && bytes.length <= previsMp4Limit && bytes.toString("ascii", 4, 8) === "ftyp" ? bytes : null;
}

async function fal(path, key, options = {}, signal = AbortSignal.timeout(10_000)) {
  const response = await fetch(`${queue}/${path}`, {
    ...options,
    headers: { Authorization: `Key ${key}`, ...options.headers },
    redirect: "error",
    signal,
  });
  return {
    status: response.status,
    startExpired: response.status === 504 && response.headers.get("X-Fal-Request-Timeout-Type") === "user",
    data: response.ok ? await response.json() : null,
  };
}

function videoUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function studioModels(admin, falToken, magiToken) {
  return studioVideoModels.filter(({ id }) => id === magiModel ? !!magiToken : admin && !!falToken).map(({ id }) => id);
}

function providerResolution(model, resolution) {
  if (model === magiModel) return "1080p";
  return model === "kling-4" && resolution === "480p" ? "720p" : resolution;
}

function homeEndpoint(model, textOnly, resolution) {
  if (model === magiModel) return undefined;
  const mode = textOnly ? "text-to-video" : "image-to-video";
  return model === "seedance-2.5" && resolution !== "1080p" ? `flash/${mode}` : mode;
}

async function startJob(sql, args, { admin, keys, studio, day, scope }) {
  const selection = args.model ?? (studio ? "auto" : undefined);
  const prompt = typeof args.prompt === "string" ? args.prompt.trim() : "";
  const textOnly = !studio && args.kind === "text";
  const validSelection = studio ? selection === "auto" || studioVideoModels.some(model => model.id === selection) : homeModels.has(selection);
  if (!validSelection) return reply(400, "model");
  if (!admin && (!studio || (selection !== "auto" && selection !== magiModel))) return reply(403, "paid");
  if (!prompt || prompt.length > 1500) return reply(400, "prompt");
  if (!textOnly && !validImage(args.image)) return reply(400, "image");
  const extended = args.duration === extendedHomeDuration;
  if (extended && !studio && (args.previs !== undefined || args.blenderCamera !== undefined || args.cameraPreset !== undefined)) return reply(400, "duration");
  if (!extended && (!studio || selection === "auto") && args.duration !== undefined && !studioVideoDurations.includes(args.duration)) return reply(400, "duration");
  const modelId = studio ? chooseVideoModel(selection, { admin, models: studioModels(admin, keys.fal, keys.magi) }, prompt) : keys.fal && selection;
  if (!modelId) return reply(503, "provider", studio && (selection === magiModel || args.expectedModel === magiModel) && !keys.magi
    ? "The Sand AI API key is not configured for this deployment." : undefined);
  if (args.expectedModel !== undefined && args.expectedModel !== modelId) return reply(409, "selection");
  const option = studio ? studioVideoModels.find(model => model.id === modelId) : undefined;
  const { duration: requestedDuration = option?.settings.duration ?? defaultVideoDuration } = args;
  const duration = extended ? homeVideoParts[0] : requestedDuration;
  const ratio = args.ratio ?? option?.settings.ratio;
  if (args.resolution !== undefined && !homeVideoResolutions.includes(args.resolution)) return reply(400, "option");
  const resolution = args.resolution ?? studioVideoModels.find(model => model.id === modelId).settings.resolution;
  const nativeResolution = providerResolution(modelId, resolution);
  const resizeOnly = !extended && nativeResolution !== resolution;
  if (option && !option.durations.includes(duration)) return reply(400, "duration");
  if (option && !(modelId === magiModel ? magiRatios : studioRatios).includes(ratio)) return reply(400, "ratio");
  if (!studio && args.ratio !== undefined && (typeof args.ratio !== "string" || !Object.hasOwn(studioVideoSizes, args.ratio))) return reply(400, "ratio");
  if ((extended || args.resolution !== undefined) && ratio !== undefined && !Object.hasOwn(studioVideoSizes, ratio)) return reply(400, "ratio");
  const reference = studio ? args.previs : undefined;
  if (reference !== undefined && args.resolution !== undefined) return reply(400, "option");
  const referenceBytes = reference === undefined ? null : previsBytes(reference);
  if (reference !== undefined && !referenceBytes) return reply(400, "reference", "The Previs MP4 is invalid. Record the preview again before generating.");
  const stagePrevis = studio && args.stagePrevis === true && !!referenceBytes;
  const blenderCamera = studio ? args.blenderCamera : undefined;
  const blenderMotion = blenderCamera === undefined ? null : cameraGuide(blenderCamera);
  if (blenderCamera !== undefined && !blenderMotion) return reply(400, "reference", "The Blender camera path is invalid. Upload it again before generating.");
  const cameraPreset = studio ? args.cameraPreset : undefined;
  const preset = cameraPresets.find(preset => preset.id === cameraPreset);
  if (cameraPreset !== undefined && !preset) return reply(400, "reference", "Choose a valid camera preset before generating.");
  const cameraMotion = blenderMotion || (!stagePrevis && preset && `Camera motion: ${preset.instruction}.`);
  const continuation = extended || resizeOnly ? { ratio: ratio ?? "16:9", resolution, ...(resizeOnly && { resizeOnly: true }) } : null;
  return submitJob(sql, modelId, modelId === magiModel ? keys.magi : keys.fal, day, scope, async () => {
    const scenePrompt = blenderMotion || stagePrevis ? prompt.split("\n").filter(line => !cameraPresets.some(preset => preset.instruction === line.trim())).join("\n").trim() : prompt;
    const text = scenePrompt ? (studio || /\p{Script=Hangul}/u.test(scenePrompt) ? await englishVideoPrompt(scenePrompt) : scenePrompt) : "Animate the input photo.";
    if (!text) return null;
    const durationGuide = extended || args.duration === undefined ? "" : ` Fit the entire scene into the selected ${duration}-second video, regardless of any other requested total length.`;
    const portraitGuide = ratio === "9:16" ? " Frame the shot for a vertical 9:16 canvas. Reframe or pull back as needed to keep faces fully within the picture without cropping them." : "";
    if (textOnly) {
      const settings = { aspect_ratio: ratio ?? "16:9", prompt: `${text}${durationGuide}${portraitGuide}`, resolution: nativeResolution };
      return modelId === "kling-4" ? { ...settings, duration, hdr: false } : { ...settings, duration: String(duration), generate_audio: false, codec: "H264", output_format: "mp4" };
    }
    const safePrompt = `keep face exactly the same. Preserve facial features and identity from the input photo in every frame. ${text}${cameraMotion ? ` ${cameraMotion}` : ""}${durationGuide}`;
    const generationPrompt = safePrompt + portraitGuide;
    if (referenceBytes) {
      if (extended) continuation.prompt = generationPrompt;
      const motion = stagePrevis
        ? "Use the 3D Previs video as the guide for camera motion and staging. Match its camera path, framing and relative timing over the full shot. Keep the people and props in the reference positions, with the same relative sizes and orientations. Treat the gray people and shapes as blocking stand-ins, not as the desired appearance. Use the input photo for the subject and scene appearance, and do not reproduce the grid or mockup materials. Follow the video if another camera instruction conflicts."
        : "Use the reference video only for its camera path. Match the direction, framing changes, and relative timing throughout the full shot. Do not copy the reference video's mockup, grid, or background. Use the input photo for the subject and scene.";
      if (modelId === magiModel) {
        const asset = await uploadMagiReference(keys.magi, referenceBytes).catch(() => { throw new PrevisReferenceError(); });
        return magiPayload(args.image, `${safePrompt} ${motion}${portraitGuide}`, { duration, ratio }, asset);
      }
      const aspect_ratio = ratio === "original" ? "auto" : ratio;
      const referenceGuide = stagePrevis ? "Use @Video1 as the camera-motion and staging reference." : "Use @Video1 as the camera-motion reference.";
      if (modelId === "seedance-2.5") {
        const { image_url, ...settings } = models.get(modelId).payload(args.image, duration);
        const photoGuide = stagePrevis ? "Use @Image1 for the subject and scene appearance." : "Use @Image1 as the starting composition.";
        return { ...settings, aspect_ratio, task: "reference", image_urls: [image_url], video_urls: [reference], prompt: `${safePrompt} ${photoGuide} ${referenceGuide} ${motion}${portraitGuide}` };
      }
      return { start_image_url: args.image, video_urls: [reference], prompt: `${safePrompt} ${referenceGuide} ${motion}${portraitGuide}`,
        aspect_ratio, duration, resolution: option.settings.resolution, hdr: false, keep_audio: true };
    }
    return modelId === magiModel ? magiPayload(args.image, generationPrompt, { duration, ratio })
      : { ...models.get(modelId).payload(args.image, duration), prompt: generationPrompt, resolution: nativeResolution };
  }, null, referenceBytes ? referenceEndpoints.get(modelId) : homeEndpoint(modelId, textOnly, nativeResolution), continuation);
}

async function startRestyle(sql, args, { admin, key, day, scope, origin }) {
  if (!admin) return reply(403, "paid");
  if (!key) return reply(503, "provider");
  const prompt = typeof args.prompt === "string" ? args.prompt.trim() : "";
  if (!prompt || prompt.length > 1500) return reply(400, "prompt");
  if (!restyleVideoDurations.includes(args.duration)) return reply(400, "duration");
  if (!Object.hasOwn(studioVideoSizes, args.ratio)) return reply(400, "ratio");
  if (!Number.isInteger(args.strength) || args.strength < 0 || args.strength > 100) return reply(400, "option");
  const store = toolStore();
  const manifest = await completeUpload(store, args.videoId, "studio-video");
  const extension = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" }[manifest?.type];
  if (!extension) return reply(400, "video-upload");
  const filename = `source.${extension}`;
  const video = new URL(`${toolMediaPath}${args.videoId}/${filename}`, origin).href;
  return submitJob(sql, restyleModel, key, day, scope, async () => {
    const english = /\p{Script=Hangul}/u.test(prompt) ? await englishVideoPrompt(prompt) : prompt;
    if (!english) return null;
    const motion = "Preserve the subjects' identities, movement, action timing, and camera motion from the source video. Visually apply the requested changes throughout the shot. If the request changes lighting, time of day, colors, or atmosphere, follow the request rather than keeping those aspects of the source.";
    const style = restyleStyles.has(args.style) ? ` Optional visual style reference: ${args.style}. Ignore it wherever it conflicts with the requested edit.` : "";
    const framing = args.ratio === "9:16" ? " Reframe as needed to keep faces fully visible in the vertical frame." : "";
    await store.setJSON(`uploads/${args.videoId}/manifest`, { ...manifest, extension: filename });
    return {
      video_url: video,
      prompt: `Primary edit instructions (highest priority):\n${english}\n\n${motion}${framing}${style}`,
      strength: args.strength / 100,
      aspect_ratio: args.ratio,
      num_frames: args.duration * 16 + 1,
      frames_per_second: 16,
    };
  });
}

async function reserveJob(sql, id, modelId, day, scope, backgroundId) {
  if (scope === null) {
    await sql`INSERT INTO imaginia_video_jobs (id, quota_day, model, background_id)
      VALUES (${id}, ${day}::date, ${modelId}, ${backgroundId})`;
    return true;
  }
  for (let slot = 1; slot <= limit; slot += 1) {
    const [row] = await sql`INSERT INTO imaginia_video_jobs (id, quota_day, quota_scope, quota_slot, model, background_id)
      VALUES (${id}, ${day}::date, ${scope}, ${slot}, ${modelId}, ${backgroundId})
      ON CONFLICT (quota_day, quota_scope, quota_slot) DO NOTHING RETURNING id`;
    if (row) return true;
  }
  return false;
}

async function submitProvider(modelId, key, payload, referenceEndpoint) {
  if (modelId === magiModel) return magiRequest(key, { payload });
  const model = models.get(modelId);
  const endpoint = referenceEndpoint ?? model.endpoint;
  return fal(endpoint ? `${model.app}/${endpoint}` : model.app, key, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(model.startTimeout && { "X-Fal-Request-Start-Timeout": String(model.startTimeout) }) },
    body: JSON.stringify(payload),
  });
}

export async function submitExtension(modelId, key, image, { prompt, ratio, resolution }) {
  const duration = homeVideoParts[1];
  const instruction = `Continue the existing shot from this exact starting frame for ${duration} seconds. Maintain the subjects, environment, framing, and direction of motion. Continue the action rather than restarting it.\n${prompt}`;
  const nativeResolution = providerResolution(modelId, resolution ?? studioVideoModels.find(model => model.id === modelId).settings.resolution);
  const payload = modelId === magiModel ? magiPayload(image, instruction, { duration, ratio })
    : { ...homeModels.get(modelId).payload(image, duration), prompt: instruction, resolution: nativeResolution };
  const { data } = await submitProvider(modelId, key, payload, homeEndpoint(modelId, false, nativeResolution));
  const providerId = modelId === magiModel ? data?.id : data?.request_id;
  if (typeof providerId !== "string" || !providerPattern.test(providerId)) throw new Error("Continuation rejected");
  return providerId;
}

async function submitJob(sql, modelId, key, day, scope, preparePayload, backgroundId = null, referenceEndpoint, continuation) {
  const id = randomUUID();
  if (!(await reserveJob(sql, id, modelId, day, scope, backgroundId))) return reply(429, "limit");

  let payload;
  try {
    payload = await preparePayload();
  } catch (error) {
    await sql`DELETE FROM imaginia_video_jobs WHERE id = ${id}`;
    if (error instanceof PrevisReferenceError) return reply(502, "reference", "Magi-2 could not accept the Previs reference. No video was generated.");
    throw error;
  }
  if (!payload) {
    await sql`DELETE FROM imaginia_video_jobs WHERE id = ${id}`;
    return reply(502, "translation", "Could not translate the prompt into English. No video request was sent. Try again.");
  }
  if (continuation && !continuation.resizeOnly) {
    const promptField = modelId === magiModel ? payload.content[0] : payload;
    const field = modelId === magiModel ? "text" : "prompt";
    continuation.prompt ??= promptField[field];
    promptField[field] += ` This is the first ${homeVideoParts[0]} seconds of a ${extendedHomeDuration}-second continuous shot. End on a frame where the action can continue.`;
  }
  const { status, data, detail } = await submitProvider(modelId, key, payload, referenceEndpoint);
  const providerId = modelId === magiModel ? data?.id : data?.request_id;
  if (typeof providerId !== "string" || !providerPattern.test(providerId)) {
    console.warn("[video] submission failed", modelId, status);
    if (status >= 400 && status < 500) await sql`DELETE FROM imaginia_video_jobs WHERE id = ${id}`;
    if (referenceEndpoint && referenceEndpoint.endsWith("reference-to-video") && [400, 415, 422].includes(status)) {
      return reply(502, "reference", "The selected model did not accept the Previs reference. No video was generated.");
    }
    return reply(502, [401, 402, 403].includes(status) ? "provider" : "submit", modelId === magiModel
      ? detail || "Sand AI did not return a valid generation task ID." : undefined);
  }
  if (continuation) {
    await sql`UPDATE imaginia_video_jobs SET provider_id = ${providerId}, continuation = ${JSON.stringify(continuation)}::jsonb WHERE id = ${id}`;
  } else {
    await sql`UPDATE imaginia_video_jobs SET provider_id = ${providerId} WHERE id = ${id}`;
  }
  return reply(202, { jobId: id });
}

export async function falJobStatus(modelId, providerId, key) {
  const model = models.get(modelId);
  if (!model || typeof providerId !== "string" || !providerPattern.test(providerId)) return reply(404, "job");
  const app = modelId === restyleModel ? `${model.app}/${model.endpoint}` : model.app;
  const path = `${app}/requests/${providerId}`;
  const signal = AbortSignal.timeout(12_000);
  const state = await fal(`${path}/status`, key, {}, signal);
  if (state.startExpired || state.status === 404) return reply(200, { status: "failed" });
  if ([401, 402, 403].includes(state.status)) return reply(502, "provider");
  if (!state.data) return reply(502, "status");
  if (state.data.status === "IN_QUEUE") return reply(200, { status: "queued" });
  if (state.data.status === "IN_PROGRESS") return reply(200, { status: "processing" });
  if (state.data.error || state.data.error_type || state.data.status === "FAILED") return reply(200, { status: "failed" });
  if (state.data.status !== "COMPLETED") return reply(502, "status");

  const result = await fal(path, key, {}, signal);
  if (result.status >= 500 && !result.startExpired) return reply(502, "status");
  if ([401, 402, 403].includes(result.status)) return reply(502, "provider");
  const url = videoUrl(result.data?.video?.url);
  return reply(200, url ? { status: "completed", url, model: modelId, size: result.data.video.file_size } : { status: "failed" });
}

async function magiProviderStatus(providerId, key) {
  if (!providerPattern.test(providerId)) return reply(404, "job", "The Studio did not store a valid Sand AI task ID.");
  const { status, data, detail } = await magiRequest(key, { id: providerId });
  if ([401, 402, 403].includes(status)) return reply(502, "provider", detail);
  if (status >= 400 && status < 500 && status !== 429) return reply(200, { status: "failed", detail });
  if (["failed", "expired", "cancelled", "canceled"].includes(data?.status)) {
    return reply(200, { status: "failed", detail: detail || `Sand AI reported the task as ${data.status} without an error message.` });
  }
  if (data?.status === "queued") return reply(200, { status: "queued" });
  if (data?.status === "running") return reply(200, { status: "processing" });
  if (data?.status !== "succeeded") return reply(502, "status", detail || "Sand AI did not return a recognized task status.");
  const url = magiOutputUrl(data);
  if (!url) return reply(200, { status: "failed", detail: "Sand AI reported success without a valid video URL." });
  return reply(200, { status: "completed", url, model: magiModel, fps: data.framespersecond });
}

async function magiJobStatus(job, jobId, key, origin) {
  if (currentUploadId(job.result_id)) {
    const url = new URL(`${toolMediaPath}${job.result_id}/result.mp4`, origin).href;
    return reply(200, { status: "completed", url, model: magiModel, fps: magiFps });
  }
  if (job.composition_failed || job.result_id) {
    return reply(200, { status: "failed", detail: "Sand AI generated the video, but the Studio could not prepare it for playback." });
  }
  if (job.composition_started_at && Date.now() - new Date(job.composition_started_at).getTime() < 5 * 60_000) {
    return reply(200, { status: "processing" });
  }
  const state = await magiProviderStatus(job.provider_id, key);
  if (state.body.data?.status !== "completed" || state.body.data.fps === magiFps) return state;

  try {
    const encode = await fetch(new URL("/.netlify/functions/magi-normalize", origin), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
      redirect: "error",
      signal: AbortSignal.timeout(4_000),
    });
    if (encode.ok) return reply(200, { status: "processing" });
    return reply(502, "status", `The Studio could not start preparing the video for playback (HTTP ${encode.status}).`);
  } catch {
    return reply(502, "status", "The Studio could not reach the video playback preparation service.");
  }
}

export async function extensionSegmentStatus(model, providerId, key) {
  if (!key) return reply(503, "provider");
  return model === magiModel ? magiProviderStatus(providerId, key) : falJobStatus(model, providerId, key);
}

async function processedJobStatus(job, jobId, keys, origin) {
  const { resizeOnly } = job.continuation;
  if (currentUploadId(job.result_id)) {
    const url = new URL(`${toolMediaPath}${job.result_id}/result.mp4`, origin).href;
    return reply(200, { status: "completed", url, model: job.model, ...(resizeOnly ? { resized: true } : { duration: extendedHomeDuration, fps: magiFps }) });
  }
  if (job.composition_failed) return reply(200, { status: "failed", detail: resizeOnly ? "The video could not be prepared at the selected resolution." : "The video could not be extended to 45 seconds." });
  if (job.composition_started_at && Date.now() - new Date(job.composition_started_at).getTime() < extensionLeaseMinutes * 60_000) {
    return reply(200, { status: "processing" });
  }
  const providerId = job.continuation.providerId ?? job.provider_id;
  const state = await extensionSegmentStatus(job.model, providerId, job.model === magiModel ? keys.magi : keys.fal);
  if (state.body.data?.status !== "completed") return state;
  const response = await fetch(new URL("/.netlify/functions/home-video-extend", origin), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId, providerId }),
    redirect: "error",
    signal: AbortSignal.timeout(4_000),
  });
  return response.ok ? reply(200, { status: "processing" }) : reply(502, "status");
}

async function jobStatus(sql, jobId, keys, origin) {
  if (typeof jobId !== "string" || !jobPattern.test(jobId)) return reply(400, "job");
  const [job] = await sql`SELECT model, provider_id, continuation, result_id, composition_failed, composition_started_at FROM imaginia_video_jobs WHERE id = ${jobId}`;
  if (!job?.provider_id) return reply(404, "job");
  if (job.continuation) return processedJobStatus(job, jobId, keys, origin);
  if (job.model === "replace-background") {
    if (currentUploadId(job.result_id)) {
      const url = new URL(`${toolMediaPath}${job.result_id}/result.mp4`, origin).href;
      return reply(200, { status: "completed", url, model: job.model });
    }
    return reply(200, { status: job.composition_failed || job.result_id ? "failed" : "processing" });
  }
  if (job.model === magiModel) return keys.magi ? magiJobStatus(job, jobId, keys.magi, origin)
    : reply(503, "provider", "The Sand AI API key is not configured for this deployment.");
  return keys.fal ? falJobStatus(job.model, job.provider_id, keys.fal) : reply(503, "provider");
}

export async function videoAction(action, args, cookie, sqlOverride, origin, ip) {
  const checkingAccess = action === "video.access";
  const generatingVideo = action === "video.generate";
  const studio = (checkingAccess || generatingVideo) && args.studio === true;
  const home = checkingAccess && !studio && args.home === true;
  const admin = hasAdminSession(cookie);
  const keys = { fal: falKey(), magi: magiKey() };
  const availableModels = studio ? studioModels(admin, keys.fal, keys.magi) : undefined;
  const paidOnly = home && !admin;
  const available = studio ? availableModels.length > 0 : !!keys.fal && !paidOnly;
  const access = { admin, available, ...(studio && { models: availableModels }), ...(paidOnly && { code: "paid" }) };
  if (checkingAccess && (!available || admin)) return reply(200, access);
  if (action === "video.tool.generate" && !available) return reply(503, "provider");
  try {
    const sql = sqlOverride ?? getDatabase().sql;
    if (action === "video.status") return await jobStatus(sql, args.jobId, keys, origin);
    const day = dateFormat.format(new Date());
    if (!admin && !ip) return checkingAccess ? reply(200, { ...access, available: false, code: "quota" }) : reply(503, "quota");
    const scope = admin ? null : createHash("sha256").update(`${day}:${studio ? "video-studio:" : ""}${ip}`).digest("hex");
    if (generatingVideo) return !studio && args.kind === "restyle"
      ? await startRestyle(sql, args, { admin, key: keys.fal, day, scope, origin })
      : await startJob(sql, args, { admin, keys, studio, day, scope });
    if (action === "video.tool.generate") {
      const tool = await prepareToolGeneration(args, origin);
      if (tool.error) return reply(400, tool.error);
      return await submitJob(sql, args.tool, keys.fal, day, scope, async () => {
        await tool.publish?.();
        return tool.payload;
      }, tool.backgroundId);
    }
    const [row] = await sql`SELECT COUNT(*)::int AS used FROM imaginia_video_jobs
      WHERE quota_day = ${day}::date AND quota_scope = ${scope}`;
    return reply(200, { ...access, remaining: Math.max(0, limit - row.used) });
  } catch (error) {
    console.error("[video]", action, error instanceof Error ? error.constructor.name : "Error");
    if (checkingAccess) return reply(200, { ...access, available: false, code: "quota" });
    if (!admin && (generatingVideo || action === "video.tool.generate") &&
      (error?.name === "MissingDatabaseConnectionError" || error?.code === "42P01")) return reply(503, "quota");
    return reply(502, action === "video.status" ? "status" : "submit");
  }
}
