import { hasAdminSession } from "./gallery.mjs";

const queue = "https://queue.fal.run";
const model = "google/nano-banana-3";
const jobPattern = /^google\/nano-banana-3(?:\/edit)?\/requests\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const maxImageBytes = 1_999_999;
const maxBodyBytes = Math.ceil(maxImageBytes / 3) * 4 + 16 * 1024;
const reply = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function validImage(image) {
  if (typeof image !== "string") return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if (!match || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length < 12 || bytes.length > maxImageBytes) return false;
  if (match[1] === "jpeg") return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  if (match[1] === "png") return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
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
  const resolution = input?.resolution ?? "1K";
  if (prompt.length < 3 || prompt.length > 1500 || !["1K", "2K", "4K"].includes(resolution)) {
    return reply({ error: "input" }, 400);
  }
  const editing = input.mode === "edit";
  if (editing ? !validImage(input.image) : input.mode !== "text" || input.image !== undefined) {
    return reply({ error: editing ? "image" : "input" }, 400);
  }

  const endpoint = editing ? `${model}/edit` : model;
  const { status, data } = await fal(endpoint, key, {
    prompt: editing ? `${prompt}\nPreserve the identity and distinctive features of any faces and products in the reference image unless the edit explicitly asks to change them.` : prompt,
    resolution,
    num_images: 1,
    output_format: "jpeg",
    ...(editing && { image_urls: [input.image] }),
  });
  const fallback = `${model}/requests/${data?.request_id}`;
  if (!jobPattern.test(fallback)) return reply({ error: [401, 402, 403, 404].includes(status) ? "provider" : "generate" }, 502);
  const path = typeof data.response_url === "string" && data.response_url.startsWith(`${queue}/`)
    ? data.response_url.slice(queue.length + 1) : "";
  const job = jobPattern.test(path) && path.endsWith(`/${data.request_id}`) ? path : fallback;
  return reply({ job }, 202);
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
  const image = result.data?.images?.[0];
  const url = typeof image?.url === "string" ? URL.parse(image.url) : null;
  if (url?.protocol !== "https:" || url.username || url.password) return reply({ error: "generate" }, 422);
  return reply({ status: "completed", url: url.href });
}

export default async function studioNanoBanana(request) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const origin = request.headers.get("origin");
  if ((origin && origin !== new URL(request.url).origin) || !hasAdminSession(request.headers.get("cookie"))) {
    return reply({ error: "access" }, 403);
  }
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "input" }, 415);
  }
  if (Number(request.headers.get("content-length")) > maxBodyBytes) return reply({ error: "image" }, 413);
  const key = (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim();
  if (!key) return reply({ error: "provider" }, 503);

  let input;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > maxBodyBytes) return reply({ error: "image" }, 413);
    input = JSON.parse(body);
  } catch {
    return reply({ error: "input" }, 400);
  }
  const checking = input && Object.hasOwn(input, "job");
  try {
    return checking ? await check(input.job, key) : await submit(input, key);
  } catch {
    return reply({ error: checking ? "status" : "generate" }, 502);
  }
}

export const config = {
  path: "/api/studio-nano-banana",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
