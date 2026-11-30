import { createHash, randomUUID } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { hasAdminSession } from "../functions/gallery.mjs";
import { academyToolModels, prepareToolGeneration } from "./academy-tool-generation.mjs";
import { currentUploadId, toolMediaPath } from "../../academy/tool-config.mjs";

const queue = "https://queue.fal.run";
const models = new Map([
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
  ...academyToolModels,
]);
const limit = 3;
const maxImageBytes = 2 * 1024 * 1024;
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
export const jobPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const providerPattern = /^[\w-]{1,128}$/;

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

async function startJob(sql, args, key, day, scope) {
  const modelId = args.model;
  const model = models.get(modelId);
  const prompt = typeof args.prompt === "string" ? args.prompt.trim() : "";
  if (!model?.payload) return reply(400, "model");
  if (!prompt || prompt.length > 1500) return reply(400, "prompt");
  if (!validImage(args.image)) return reply(400, "image");
  return submitJob(sql, modelId, {
    ...model.payload(args.image),
    prompt: `keep face exactly the same. Preserve facial features and identity from the input photo in every frame. ${prompt}`,
  }, key, day, scope);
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
  const model = models.get(modelId);
  const id = randomUUID();
  if (!(await reserveJob(sql, id, modelId, day, scope, backgroundId))) return reply(429, "limit");

  try {
    if (publish) await publish();
  } catch (error) {
    await sql`DELETE FROM imaginia_video_jobs WHERE id = ${id}`;
    throw error;
  }
  const endpoint = model.endpoint ? `${model.app}/${model.endpoint}` : model.app;
  const { status, data } = await fal(endpoint, key, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(model.startTimeout && { "X-Fal-Request-Start-Timeout": String(model.startTimeout) }) },
    body: JSON.stringify(payload),
  });
  if (!data || typeof data.request_id !== "string" || !providerPattern.test(data.request_id)) {
    console.warn("[video] fal submission failed", modelId, status);
    if (status >= 400 && status < 500) await sql`DELETE FROM imaginia_video_jobs WHERE id = ${id}`;
    return reply(502, [401, 402, 403].includes(status) ? "provider" : "submit");
  }
  await sql`UPDATE imaginia_video_jobs SET provider_id = ${data.request_id} WHERE id = ${id}`;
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

async function jobStatus(sql, jobId, key, origin) {
  if (typeof jobId !== "string" || !jobPattern.test(jobId)) return reply(400, "job");
  const [job] = await sql`SELECT model, provider_id, result_id, composition_failed FROM imaginia_video_jobs WHERE id = ${jobId}`;
  if (!job?.provider_id) return reply(404, "job");
  if (job.model === "replace-background") {
    if (currentUploadId(job.result_id)) {
      const url = new URL(`${toolMediaPath}${job.result_id}/result.mp4`, origin).href;
      return reply(200, { status: "completed", url, model: job.model });
    }
    return reply(200, { status: job.composition_failed || job.result_id ? "failed" : "processing" });
  }
  return falJobStatus(job.model, job.provider_id, key);
}

export async function videoAction(action, args, cookie, sqlOverride, origin, ip) {
  const checkingAccess = action === "video.access";
  const admin = hasAdminSession(cookie);
  const key = falKey();
  if (!key) return checkingAccess ? reply(200, { admin, available: false }) : reply(503, "provider");
  if (checkingAccess && admin) return reply(200, { admin, available: true });
  try {
    const sql = sqlOverride ?? getDatabase().sql;
    if (action === "video.status") return await jobStatus(sql, args.jobId, key, origin);
    const day = dateFormat.format(new Date());
    if (!admin && !ip) return checkingAccess ? reply(200, { admin, available: false, code: "quota" }) : reply(503, "quota");
    const scope = admin ? null : createHash("sha256").update(`${day}:${ip}`).digest("hex");
    if (action === "video.generate") return await startJob(sql, args, key, day, scope);
    if (action === "video.tool.generate") {
      const tool = await prepareToolGeneration(args, origin);
      if (tool.error) return reply(400, tool.error);
      return await submitJob(sql, args.tool, tool.payload, key, day, scope, tool.publish, tool.backgroundId);
    }
    const [row] = await sql`SELECT COUNT(*)::int AS used FROM imaginia_video_jobs
      WHERE quota_day = ${day}::date AND quota_scope = ${scope}`;
    return reply(200, { admin, available: true, remaining: Math.max(0, limit - row.used) });
  } catch (error) {
    console.error("[video]", action, error instanceof Error ? error.constructor.name : "Error");
    if (checkingAccess) return reply(200, { admin, available: false, code: "quota" });
    if (!admin && (action === "video.generate" || action === "video.tool.generate") &&
      (error?.name === "MissingDatabaseConnectionError" || error?.code === "42P01")) return reply(503, "quota");
    return reply(502, action === "video.status" ? "status" : "submit");
  }
}
