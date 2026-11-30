import { magiModel } from "../../video-models.mjs";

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
  return ["MAGI2_API_KEY", "SAND_API_KEY"]
    .map(name => (globalThis.Netlify?.env?.get(name) ?? process.env[name])?.trim())
    .find(Boolean);
}

export function magiPayload(image, prompt, duration, ratio) {
  return {
    model: magiModel,
    content: [
      { type: "text", text: prompt },
      { type: "image_url", role: "first_frame", image_url: { url: image } },
    ],
    duration, ratio, resolution: "1080p", generate_audio: false, enhance_prompt: false,
  };
}

export async function magiRequest(key, { id, payload }) {
  const response = await fetch(id ? `${tasks}/${id}` : tasks, {
    method: id ? "GET" : "POST",
    headers: { Authorization: `Bearer ${key}`, ...(payload && { "Content-Type": "application/json" }) },
    body: payload ? JSON.stringify(payload) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  return { status: response.status, data: response.ok ? await response.json() : null };
}
