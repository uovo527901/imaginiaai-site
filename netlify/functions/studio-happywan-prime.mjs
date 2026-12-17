import { hasAdminSession } from "./gallery.mjs";
import {
  happyWanDefaults, happyWanDurations, happyWanHasDuration, happyWanMaxImageBytes, happyWanMaxPromptLength,
  happyWanMaxReferenceFileBytes, happyWanMaxReferenceFiles,
  happyWanMaxReferenceImages, happyWanMaxReferenceVideos, happyWanModes, happyWanRatios, happyWanResolutions, happyWanUsesVideo,
} from "../../happywan-prime-config.mjs";

const queue = "https://queue.fal.run";
const app = "alibaba/happy-wan";
const requestIdPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const jobPattern = new RegExp(`^${app}(?:/prime/(?:${Object.keys(happyWanModes).join("|")}))?/requests/([\\da-f]{8}(?:-[\\da-f]{4}){3}-[\\da-f]{12})$`, "i");
const maxBodyBytes = Math.ceil(happyWanMaxImageBytes / 3) * 4 + 128 * 1024 + happyWanMaxPromptLength * 6;
const identityInstruction = "Use the uploaded image as the first frame and fixed visual reference. Animate only the requested motion. Preserve the exact same person, facial identity and facial features, hairstyle, clothing, background, and scene composition throughout. Do not replace, restyle, or redesign the subject, clothing, or setting.";
const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function validImage(image, maxBytes = happyWanMaxImageBytes) {
  if (typeof image !== "string") return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if (!match || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length < 12 || bytes.length > maxBytes) return false;
  if (match[1] === "jpeg") return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  if (match[1] === "png") return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}

function httpsUrl(value) {
  const url = typeof value === "string" && value.length <= 4096 ? URL.parse(value) : null;
  return url?.protocol === "https:" && !url.username && !url.password ? url.href : null;
}

async function fal(path, key, payload) {
  const response = await fetch(`${queue}/${path}`, {
    headers: { Authorization: `Key ${key}`, ...(payload && { "Content-Type": "application/json" }) },
    ...(payload && { method: "POST", body: JSON.stringify(payload) }),
    redirect: "error",
    signal: AbortSignal.timeout(payload ? 25_000 : 12_000),
  });
  return { status: response.status, data: response.ok ? await response.json() : null };
}

async function submit(input, key) {
  const { mode, duration, resolution, ratio, audio } = { ...happyWanDefaults, ...input };
  const prompt = input.prompt;
  if (typeof mode !== "string" || !Object.hasOwn(happyWanModes, mode) || typeof prompt !== "string" ||
      !prompt.trim() || prompt.length > happyWanMaxPromptLength ||
      !happyWanResolutions.includes(resolution) || typeof audio !== "boolean" ||
      (happyWanHasDuration(mode) && !happyWanDurations.includes(duration)) ||
      (!happyWanUsesVideo(mode) && !happyWanRatios.includes(ratio))) return reply({ error: "input" }, 400);

  const payload = { prompt, resolution, audio };
  if (happyWanHasDuration(mode)) payload.duration = duration;
  if (!happyWanUsesVideo(mode)) payload.aspect_ratio = ratio;

  if (mode === "image-to-video") {
    if (!validImage(input.image)) return reply({ error: "image" }, 400);
    payload.start_image_url = input.image;
    const photoPrompt = `${identityInstruction}\n\nRequested motion: ${prompt}`;
    if (photoPrompt.length <= happyWanMaxPromptLength) payload.prompt = photoPrompt;
  } else if (mode === "reference-to-video") {
    const { referenceFiles = [], referenceImages = [], referenceVideos = [] } = input;
    if (!Array.isArray(referenceFiles) || referenceFiles.length > happyWanMaxReferenceFiles ||
        !referenceFiles.every(file => validImage(file, happyWanMaxReferenceFileBytes))) return reply({ error: "referenceFiles" }, 400);
    if (!Array.isArray(referenceImages) || referenceFiles.length + referenceImages.length > happyWanMaxReferenceImages ||
        !Array.isArray(referenceVideos) || referenceVideos.length > happyWanMaxReferenceVideos ||
        !(referenceFiles.length || referenceImages.length || referenceVideos.length)) return reply({ error: "reference" }, 400);
    const images = referenceImages.map(httpsUrl);
    const videos = referenceVideos.map(httpsUrl);
    if (images.includes(null) || videos.includes(null)) return reply({ error: "reference" }, 400);
    if (referenceFiles.length && referenceFiles.length + images.length < 2) return reply({ error: "referenceMinimum" }, 400);
    if (referenceFiles.length || images.length) payload.reference_image_urls = [...referenceFiles, ...images];
    if (videos.length) payload.reference_video_urls = videos;
  } else if (happyWanUsesVideo(mode)) {
    payload.video_url = httpsUrl(input.video);
    if (!payload.video_url) return reply({ error: "video" }, 400);
  }

  const endpoint = `${app}/prime/${mode}`;
  const { status, data } = await fal(endpoint, key, payload);
  if (typeof data?.request_id !== "string" || !requestIdPattern.test(data.request_id)) {
    return reply({ error: [401, 402, 403, 404].includes(status) ? "provider" : "generate" }, 502);
  }
  const fallback = `${app}/requests/${data.request_id}`;
  const responsePath = data.response_url === `${queue}/${endpoint}/requests/${data.request_id}`
    ? `${endpoint}/requests/${data.request_id}` : fallback;
  return reply({ job: responsePath }, 202);
}

async function check(job, key) {
  if (typeof job !== "string" || !jobPattern.test(job)) return reply({ error: "input" }, 400);
  const state = await fal(`${job}/status`, key);
  if ([401, 402, 403].includes(state.status)) return reply({ error: "provider" }, 502);
  if ([404, 422].includes(state.status) || state.data?.error || state.data?.error_type || state.data?.status === "FAILED") {
    return reply({ error: "generate" }, 422);
  }
  if (state.data?.status === "IN_QUEUE") return reply({ status: "queued" });
  if (state.data?.status === "IN_PROGRESS") return reply({ status: "processing" });
  if (state.data?.status !== "COMPLETED") return reply({ error: "status" }, 502);

  const result = await fal(job, key);
  if ([401, 402, 403].includes(result.status)) return reply({ error: "provider" }, 502);
  if (result.status >= 500 || result.status === 429) return reply({ error: "status" }, 502);
  const url = httpsUrl(result.data?.video?.url);
  return url ? reply({ status: "completed", url }) : reply({ error: "generate" }, 422);
}

export default async function studioHappyWanPrime(request) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  if (!hasAdminSession(request.headers.get("cookie"))) return reply({ error: "access" }, 401);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return reply({ error: "access" }, 403);
  }
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "input" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return reply({ error: "input" }, 413);
  const key = (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim();
  if (!key) return reply({ error: "provider" }, 503);

  let input;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > maxBodyBytes) return reply({ error: "input" }, 413);
    input = JSON.parse(body);
    if (!input || typeof input !== "object" || Array.isArray(input)) return reply({ error: "input" }, 400);
  } catch {
    return reply({ error: "input" }, 400);
  }
  const checking = Object.hasOwn(input, "job");
  try {
    return checking ? await check(input.job, key) : await submit(input, key);
  } catch {
    return reply({ error: checking ? "status" : "generate" }, 502);
  }
}

export const config = {
  path: "/api/studio-happywan-prime",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
