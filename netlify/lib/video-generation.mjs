import { createHash, randomUUID } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { hasAdminSession } from "../functions/gallery.mjs";
import { academyToolModels, prepareToolGeneration } from "./academy-tool-generation.mjs";
import { currentUploadId, toolMediaPath } from "../../academy/tool-config.mjs";
import { chooseVideoModel, defaultVideoDuration, magiDurations, magiModel, magiRatios, studioVideoModels } from "../../kling/models.mjs";
import { magiFps, magiKey, magiOutputUrl, magiPayload, magiRequest } from "./magi-video.mjs";

const queue = "https://queue.fal.run";
const homeModels = new Map([
  ["seedance-2.5", {
    app: "bytedance/seedance-2.5",
    endpoint: "flash/image-to-video",
    startTimeout: 35,
    payload: image => ({ image_url: image, duration: "5", generate_audio: false, resolution: "480p", codec: "H264", output_format: "mp4" }),
  }],
  ["kling-4", {
    app: "kling/v4",
    endpoint: "image-to-video",
    payload: image => ({ start_image_url: image, duration: 5, resolution: "1080p", hdr: false, generate_audio: false }),
  }],
]);
const models = new Map([...homeModels, ...academyToolModels]);
const limit = 3;
const maxImageBytes = 2 * 1024 * 1024;
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
export const jobPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export const providerPattern = /^[\w-]{1,128}$/;

export function falKey() {
  return (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim();
}

function reply(status, data) {
  return { status, body: status < 400 ? { ok: true, data } : { ok: false, code: data } };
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

async function startJob(sql, args, { admin, keys, studio, day, scope }) {
  const selection = args.model ?? (studio ? "auto" : undefined);
  const prompt = typeof args.prompt === "string" ? args.prompt.trim() : "";
  const duration = args.duration ?? defaultVideoDuration;
  const ratio = args.ratio ?? "16:9";
  const validSelection = studio ? selection === "auto" || studioVideoModels.some(model => model.id === selection) : homeModels.has(selection);
  if (!validSelection) return reply(400, "model");
  if (!admin && (!studio || (selection !== "auto" && selection !== magiModel))) return reply(403, "paid");
  if (!prompt || prompt.length > 1500) return reply(400, "prompt");
  if (!validImage(args.image)) return reply(400, "image");
  if (!magiDurations.includes(duration) || (selection !== "auto" && selection !== magiModel && duration !== defaultVideoDuration)) {
    return reply(400, "duration");
  }
  const modelId = studio ? chooseVideoModel(selection, { admin, models: studioModels(admin, keys.fal, keys.magi) }, duration, prompt) : keys.fal && selection;
  if (!modelId) return reply(503, "provider");
  if (args.expectedModel !== undefined && args.expectedModel !== modelId) return reply(409, "selection");
  const safePrompt = `keep face exactly the same. Preserve facial features and identity from the input photo in every frame. ${prompt}`;
  if (modelId === magiModel) {
    if (!magiRatios.includes(ratio)) return reply(400, "ratio");
    return submitJob(sql, modelId, magiPayload(args.image, safePrompt, duration, ratio), keys.magi, day, scope);
  }
  return submitJob(sql, modelId, { ...models.get(modelId).payload(args.image), prompt: safePrompt }, keys.fal, day, scope);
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

async function submitJob(sql, modelId, payload, key, day, scope, publish, backgroundId = null) {
  const id = randomUUID();
  if (!(await reserveJob(sql, id, modelId, day, scope, backgroundId))) return reply(429, "limit");

  try {
    if (publish) await publish();
  } catch (error) {
    await sql`DELETE FROM imaginia_video_jobs WHERE id = ${id}`;
    throw error;
  }
  const model = models.get(modelId);
  const { status, data } = modelId === magiModel ? await magiRequest(key, { payload }) : await fal(
    model.endpoint ? `${model.app}/${model.endpoint}` : model.app, key, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(model.startTimeout && { "X-Fal-Request-Start-Timeout": String(model.startTimeout) }) },
      body: JSON.stringify(payload),
    });
  const providerId = modelId === magiModel ? data?.id : data?.request_id;
  if (typeof providerId !== "string" || !providerPattern.test(providerId)) {
    console.warn("[video] submission failed", modelId, status);
    if (status >= 400 && status < 500) await sql`DELETE FROM imaginia_video_jobs WHERE id = ${id}`;
    return reply(502, [401, 402, 403].includes(status) ? "provider" : "submit");
  }
  await sql`UPDATE imaginia_video_jobs SET provider_id = ${providerId} WHERE id = ${id}`;
  return reply(202, { jobId: id });
}

export async function falJobStatus(modelId, providerId, key) {
  const model = models.get(modelId);
  if (!model || typeof providerId !== "string" || !providerPattern.test(providerId)) return reply(404, "job");
  const path = `${model.app}/requests/${providerId}`;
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

async function magiJobStatus(job, jobId, key, origin) {
  if (currentUploadId(job.result_id)) {
    const url = new URL(`${toolMediaPath}${job.result_id}/result.mp4`, origin).href;
    return reply(200, { status: "completed", url, model: magiModel, fps: magiFps });
  }
  if (job.composition_failed || job.result_id) return reply(200, { status: "failed" });
  if (job.composition_started_at && Date.now() - new Date(job.composition_started_at).getTime() < 5 * 60_000) {
    return reply(200, { status: "processing" });
  }
  if (!providerPattern.test(job.provider_id)) return reply(404, "job");
  const { status, data } = await magiRequest(key, { id: job.provider_id });
  if ([401, 402, 403].includes(status)) return reply(502, "provider");
  if (status === 404 || ["failed", "expired", "cancelled"].includes(data?.status)) return reply(200, { status: "failed" });
  if (data?.status === "queued") return reply(200, { status: "queued" });
  if (data?.status === "running") return reply(200, { status: "processing" });
  if (data?.status !== "succeeded") return reply(502, "status");
  const url = magiOutputUrl(data);
  if (!url) return reply(200, { status: "failed" });
  if (data.framespersecond === magiFps) return reply(200, { status: "completed", url, model: magiModel, fps: magiFps });

  const encode = await fetch(new URL("/.netlify/functions/magi-normalize", origin), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId }),
    redirect: "error",
    signal: AbortSignal.timeout(4_000),
  });
  return encode.ok ? reply(200, { status: "processing" }) : reply(502, "status");
}

async function jobStatus(sql, jobId, keys, origin) {
  if (typeof jobId !== "string" || !jobPattern.test(jobId)) return reply(400, "job");
  const [job] = await sql`SELECT model, provider_id, result_id, composition_failed, composition_started_at FROM imaginia_video_jobs WHERE id = ${jobId}`;
  if (!job?.provider_id) return reply(404, "job");
  if (job.model === "replace-background") {
    if (currentUploadId(job.result_id)) {
      const url = new URL(`${toolMediaPath}${job.result_id}/result.mp4`, origin).href;
      return reply(200, { status: "completed", url, model: job.model });
    }
    return reply(200, { status: job.composition_failed || job.result_id ? "failed" : "processing" });
  }
  if (job.model === magiModel) return keys.magi ? magiJobStatus(job, jobId, keys.magi, origin) : reply(503, "provider");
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
    if (generatingVideo) return await startJob(sql, args, { admin, keys, studio, day, scope });
    if (action === "video.tool.generate") {
      const tool = await prepareToolGeneration(args, origin);
      if (tool.error) return reply(400, tool.error);
      return await submitJob(sql, args.tool, tool.payload, keys.fal, day, scope, tool.publish, tool.backgroundId);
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
