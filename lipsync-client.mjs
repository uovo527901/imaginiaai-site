import { uploadChunkBytes } from "./academy/tool-config.mjs";
import { waveBlob } from "./home-audio-dsp.mjs";
import { applyVoiceProfile } from "./home-audio-gallery.mjs";
import { lipsyncAudioRate, maxLipsyncAudioSeconds } from "./lipsync-models.mjs";
import { adminGenerationMessage } from "./admin-session.mjs";

export async function requestLipsyncSpeech(text, voice, signal) {
  const language = /[\uac00-\ud7af]/.test(text) ? "ko" : "en";
  const response = await fetch("/api/home-audio", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice, language }), signal });
  const result = await response.json().catch(() => null);
  if (response.status === 401) throw Object.assign(new Error(adminGenerationMessage), { code: "admin" });
  if (!response.ok || !result?.url) {
    const message = /balance|insufficient.{0,20}(credit|fund)|payment required/i.test(result?.error ?? "")
      ? "fal.ai 계정의 잔액이 부족해 음성을 만들 수 없습니다."
      : "텍스트 음성을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.";
    throw new Error(message);
  }
  return applyVoiceProfile(result, voice, signal);
}

export async function prepareLipsyncAudio(file, signal) {
  try {
    const AudioContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const decoder = new AudioContext(1, 1, lipsyncAudioRate);
    const decoded = await decoder.decodeAudioData(await file.arrayBuffer());
    signal.throwIfAborted();
    const encoder = new AudioContext(1, Math.min(decoded.length, maxLipsyncAudioSeconds * lipsyncAudioRate), lipsyncAudioRate);
    const source = encoder.createBufferSource();
    source.buffer = decoded;
    source.connect(encoder.destination);
    source.start();
    const blob = waveBlob(await encoder.startRendering());
    signal.throwIfAborted();
    return { seconds: decoded.duration, blob };
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error("오디오를 읽을 수 없습니다. MP3 또는 WAV로 다시 시도해 주세요.");
  }
}

export async function uploadLipsyncMedia(file, kind, signal) {
  const path = "/api/lipsync-uploads";
  const send = async (url, method, type, body) => {
    const response = await fetch(url, { method, headers: { "Content-Type": type }, body, signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.error ?? "파일 업로드에 실패했습니다. 다시 시도해 주세요.");
    return data;
  };
  const { id } = await send(path, "POST", "application/json", JSON.stringify({ kind, type: file.type, size: file.size }));
  if (!id) throw new Error("파일 업로드를 시작하지 못했습니다.");
  for (let offset = 0; offset < file.size; offset += uploadChunkBytes) {
    await send(`${path}?${new URLSearchParams({ id, part: offset / uploadChunkBytes })}`, "PUT", "application/octet-stream", file.slice(offset, offset + uploadChunkBytes));
  }
  return id;
}

async function action(name, args, signal) {
  const response = await fetch("/actions", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: name, args }), signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]) });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.ok) {
    const error = new Error(body?.error ? [body.error, body.detail].filter(Boolean).join(" — ") : "립싱크 요청을 처리하지 못했습니다.");
    error.code = body?.code ?? (response.status >= 500 || !body ? "transport" : "request");
    throw error;
  }
  return body.data;
}

export async function submitLipsync(args, signal) {
  try {
    return await action("lipsync.generate", args, signal);
  } catch (error) {
    if (!signal.aborted && (error.code === "transport" || error.name === "TypeError" || error.name === "TimeoutError")) {
      const unknown = new Error("fal.ai가 작업을 받았는지 확인하지 못했습니다. 중복 결제를 막으려면 같은 작업을 다시 제출하지 마세요.");
      unknown.code = "submission_unknown";
      throw unknown;
    }
    throw error;
  }
}

function waitForStatus(signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const stop = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", stop); resolve(); }, 3000);
    signal.addEventListener("abort", stop, { once: true });
  });
}

export async function waitForLipsync(job, signal, update) {
  while (true) {
    await waitForStatus(signal);
    try {
      const result = await action("lipsync.status", job, signal);
      update(result.status);
      if (result.status === "COMPLETED" && result.videoUrl) return result.videoUrl;
      if (!["IN_QUEUE", "IN_PROGRESS"].includes(result.status)) throw new Error("결과 영상을 찾을 수 없습니다.");
    } catch (error) {
      signal.throwIfAborted();
      if (!["poll_retry", "transport"].includes(error.code) && !["TypeError", "TimeoutError"].includes(error.name)) throw error;
      update("RECONNECTING");
    }
  }
}
