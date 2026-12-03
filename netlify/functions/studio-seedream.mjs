import { hasAdminSession } from "./gallery.mjs";
import { englishVideoPrompt } from "../lib/video-prompt.mjs";

const queue = "https://queue.fal.run";
const app = "bytedance/seedream";
const requestId = "[\\da-f]{8}(?:-[\\da-f]{4}){3}-[\\da-f]{12}";
const jobPattern = new RegExp(`^(?:bytedance/seedream|fal-ai/seedream-5-pro)(?:/v5\\.5/(?:text-to-image|edit))?/requests/${requestId}$`, "i");
const maxReferences = 10;
const maxReferenceBytes = 350 * 1024;
const maxBodyBytes = maxReferences * (Math.ceil(maxReferenceBytes / 3) * 4 + 32) + 16 * 1024;
const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function validReference(image) {
  if (typeof image !== "string" || image.length > Math.ceil(maxReferenceBytes / 3) * 4 + 32) return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if (!match || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length < 12 || bytes.length > maxReferenceBytes) return false;
  if (match[1] === "jpeg") return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  if (match[1] === "png") return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}

function resultPath(data, endpoint) {
  if (typeof data?.request_id !== "string") return null;
  const fallback = `${app}/v5.5/${endpoint}/requests/${data.request_id}`;
  if (!jobPattern.test(fallback)) return null;
  if (typeof data.response_url !== "string" || !data.response_url.startsWith(`${queue}/`)) return fallback;
  const path = data.response_url.slice(queue.length + 1);
  return jobPattern.test(path) && path.endsWith(`/${data.request_id}`) ? path : fallback;
}

function outputUrl(image) {
  if (typeof image?.url !== "string" || (image.content_type && image.content_type !== "image/png")) return null;
  try {
    const url = new URL(image.url);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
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
  const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
  const references = input?.references ?? [];
  if (!prompt || prompt.length > 1500 || !["opaque", "transparent"].includes(input.background)) return reply({ error: "prompt" }, 400);
  if (!Array.isArray(references) || references.length > maxReferences || !references.every(validReference)) {
    return reply({ error: "references" }, 400);
  }

  const english = /\p{Script=Hangul}/u.test(prompt) ? await englishVideoPrompt(prompt) : prompt;
  if (!english) return reply({ error: "translation" }, 502);
  const endpoint = references.length ? "edit" : "text-to-image";
  const { status, data } = await fal(`${app}/v5.5/${endpoint}`, key, {
    prompt: references.length ? `${english}\nPreserve the facial features and identity of each referenced character.` : english,
    ...(references.length && { image_urls: references }),
    background: input.background,
    output_format: "png",
    num_images: 1,
  });
  const job = resultPath(data, endpoint);
  if (!job) return reply({ error: [401, 402, 403, 404].includes(status) ? "provider" : "generate" }, 502);
  return reply({ job }, 202);
}

async function check(job, key) {
  if (typeof job !== "string" || !jobPattern.test(job)) return reply({ error: "job" }, 400);
  const state = await fal(`${job}/status`, key);
  if (state.status === 404 || state.data?.error || state.data?.error_type || state.data?.status === "FAILED") {
    return reply({ error: "generate" }, 422);
  }
  if ([401, 402, 403].includes(state.status)) return reply({ error: "provider" }, 502);
  if (state.data?.status === "IN_QUEUE") return reply({ status: "queued" });
  if (state.data?.status === "IN_PROGRESS") return reply({ status: "processing" });
  if (state.data?.status !== "COMPLETED") return reply({ error: "status" }, 502);

  const result = await fal(job, key);
  if ([401, 402, 403].includes(result.status)) return reply({ error: "provider" }, 502);
  if (result.status >= 500 || result.status === 429) return reply({ error: "status" }, 502);
  const url = outputUrl(result.data?.images?.[0]);
  return url ? reply({ status: "completed", url }) : reply({ error: "generate" }, 422);
}

export default async function studioSeedream(request) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return reply({ error: "access" }, 403);
  if (!hasAdminSession(request.headers.get("cookie"))) return reply({ error: "access" }, 403);
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "input" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return reply({ error: "references" }, 413);
  const key = (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim();
  if (!key) return reply({ error: "provider" }, 503);

  let input;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > maxBodyBytes) return reply({ error: "references" }, 413);
    input = JSON.parse(body);
  } catch {
    return reply({ error: "input" }, 400);
  }
  const checking = input && typeof input === "object" && Object.hasOwn(input, "job");
  try {
    return checking ? await check(input.job, key) : await submit(input, key);
  } catch {
    return reply({ error: checking ? "status" : "generate" }, 502);
  }
}

export const config = {
  path: "/api/studio-seedream",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
