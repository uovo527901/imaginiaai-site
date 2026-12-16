import { createHmac, timingSafeEqual } from "node:crypto";

const queue = "https://queue.fal.run/fal-ai/ace-step";
const requestIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function sign(payload, key) {
  return createHmac("sha256", key).update(`home-music:${payload}`).digest("base64url");
}

export function issueMusicTicket(job, key) {
  const payload = `${job}.${Date.now() + 15 * 60_000}`;
  return `${payload}.${sign(payload, key)}`;
}

export function readMusicTicket(ticket, key) {
  if (typeof ticket !== "string" || !/^[\da-f-]{36}\.\d{13}\.[\w-]{43}$/i.test(ticket)) return null;
  const [job, expires, signature] = ticket.split(".");
  if (!requestIdPattern.test(job) || Date.now() >= Number(expires)) return null;
  return timingSafeEqual(Buffer.from(signature), Buffer.from(sign(`${job}.${expires}`, key))) ? job : null;
}

function message(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(message).filter(Boolean).join("\n");
  return value && typeof value === "object" ? message(value.msg ?? value.message ?? value.detail) : "";
}

async function falRequest(path, key, payload) {
  const response = await fetch(`${queue}/${path}`, {
    headers: { Authorization: `Key ${key}`, ...(payload && { "Content-Type": "application/json" }) },
    ...(payload && { method: "POST", body: JSON.stringify(payload) }),
    redirect: "error",
    signal: AbortSignal.timeout(payload ? 25_000 : 12_000),
  });
  const body = await response.text();
  let data;
  try { data = JSON.parse(body); } catch {}
  const failure = !response.ok || data?.status === "FAILED" || data?.error || data?.error_type;
  if (failure) {
    const detail = [data?.detail, data?.error, data?.message, data?.error_type].map(message).find(Boolean)
      || (data === undefined && body) || `fal.ai (${response.ok ? "FAILED" : response.status})`;
    throw new Error(detail);
  }
  return data;
}

export async function submitMusic(payload, key) {
  const result = await falRequest("prompt-to-audio", key, payload);
  if (typeof result?.request_id !== "string" || !requestIdPattern.test(result.request_id)) {
    throw new Error("fal.ai did not return a music request ID.");
  }
  return issueMusicTicket(result.request_id, key);
}

export async function checkMusic(job, key) {
  const path = `requests/${job}`;
  const state = await falRequest(`${path}/status`, key);
  if (state?.status === "IN_QUEUE") return { status: "queued" };
  if (state?.status === "IN_PROGRESS") return { status: "processing" };
  if (state?.status !== "COMPLETED") throw new Error("fal.ai did not return a music job status.");

  const result = await falRequest(path, key);
  const url = typeof result?.audio?.url === "string" ? URL.parse(result.audio.url) : null;
  if (url?.protocol !== "https:" || url.username || url.password) throw new Error("fal.ai did not return a music URL.");
  return { status: "completed", url: url.href };
}

export function musicFailure(failure, key) {
  return (failure instanceof Error ? failure.message : "fal.ai music generation failed.")
    .replaceAll(key, "[redacted]").slice(0, 4000);
}
