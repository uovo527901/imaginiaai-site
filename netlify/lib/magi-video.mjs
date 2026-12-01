import { magiModel, magiSettings } from "../../kling/models.mjs";

const tasks = "https://api.sand.ai/compatible/ark/api/v3/contents/generations/tasks";
export const magiFps = 25;

export function magiOutputUrl(data) {
  if (data?.status !== "succeeded") return null;
  try {
    const url = new URL(data.content?.video_url);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function magiKey() {
  return (globalThis.Netlify?.env?.get("MAGI2_API_KEY") ?? process.env.MAGI2_API_KEY)?.trim();
}

export function magiPayload(image, prompt, { duration, ratio } = magiSettings, reference) {
  return {
    model: magiModel,
    content: [
      { type: "text", text: prompt },
      { type: "image_url", role: reference ? "reference_image" : "first_frame", image_url: { url: image } },
      ...(reference ? [{ type: "video_url", role: "reference_video", video_url: { url: reference } }] : []),
    ],
    ...magiSettings, duration, ratio, enhance_prompt: false,
  };
}

export async function uploadMagiReference(key, bytes) {
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: "video/mp4" }), "previs.mp4");
  const response = await fetch("https://api.sand.ai/v1/assets", {
    method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form,
    redirect: "error", signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error("Reference upload failed");
  const { id } = JSON.parse(await response.text(), (name, value, context) =>
    name === "id" && typeof value === "number" ? context.source : value);
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) throw new Error("Invalid reference asset ID");
  return `asset://${id}`;
}

function magiError(data, key) {
  const error = data?.error ?? data;
  const message = [error?.code, error?.message].filter(value => typeof value === "string").join(": ");
  const detail = typeof error?.param === "string" && /^[\w.[\]]{1,75}$/.test(error.param) ? `${message} (field: ${error.param})` : message;
  return (key ? detail.replaceAll(key, "[redacted]") : detail)
    .replace(/data:[^\s"'<>]+|https?:\/\/[^\s"'<>]+/gi, "[redacted]")
    .replace(/\b(?:bearer|authorization|api[-_ ]?key|token|secret)\s*[:=]?\s*["']?[a-z0-9._=+\/-]{8,}/gi, "[redacted]")
    .replace(/[a-z0-9_+=/-]{40,}/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 350);
}

export async function magiRequest(key, { id, payload }) {
  try {
    const response = await fetch(id ? `${tasks}/${id}` : tasks, {
      method: id ? "GET" : "POST",
      headers: { Authorization: `Bearer ${key}`, ...(payload && { "Content-Type": "application/json" }) },
      body: payload ? JSON.stringify(payload) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const status = response.status;
    const data = await response.json().catch(() => null);
    if (status === 401) return { status, detail: "Sand AI rejected the API key (HTTP 401)." };
    const reason = magiError(data, key);
    if (response.ok) return { status, data, detail: reason || undefined };
    const fallback = {
      400: "Sand AI rejected the generation request",
      402: "The Sand AI account does not have enough credits",
      403: "The Sand AI account is not authorized for this request",
      404: id ? "Sand AI could not find the generation task" : "Sand AI could not find the generation endpoint",
      429: "Sand AI rate-limited the request",
    };
    return { status, detail: `${reason || fallback[status] || "Sand AI could not process the request"} (HTTP ${status})` };
  } catch (error) {
    return { detail: error?.name === "TimeoutError" ? "The request to Sand AI timed out." : "Could not connect to Sand AI." };
  }
}
