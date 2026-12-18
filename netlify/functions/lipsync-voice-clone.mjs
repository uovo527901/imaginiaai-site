import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import ffmpeg from "ffmpeg-static";
import { currentUploadId, uploadChunkBytes } from "../../academy/tool-config.mjs";
import { cloneEmotions, cloneErrors, cloneFormats, cloneLanguages, cloneSampleLimit, cloneTextLimit,
  validCloneDuration, validCloneName } from "../../lipsync-voice-clone-config.mjs";
import { toolStore } from "../lib/academy-tool-media.mjs";
import { readAdminSession } from "../lib/admin-session.mjs";
import { cacheVoicePreview } from "../lib/lipsync-voice-preview.mjs";

const model = "ssfm-v30";
const exec = promisify(execFile);
const validVoiceId = id => typeof id === "string" && /^uc_[a-z\d_-]{1,128}$/i.test(id);
const isInstantClone = voice => validVoiceId(voice?.voice_id) && voice.source === "instant";
const displayVoice = voice => ({ id: voice.voice_id, name: voice.name, ready: voice.status === "completed" });
const noStore = { "Cache-Control": "no-store" };
const json = (body, status = 200) => Response.json(body, { status, headers: noStore });
const fail = (error, status = 400) => json({ error }, status);
const badInput = "요청 형식을 확인해 주세요.";
const badUpload = "목소리 샘플을 다시 첨부해 주세요.";
const missingVoice = "목록에서 클론 보이스를 다시 선택해 주세요.";
const previewLines = {
  KOR: "안녕하세요, 제 목소리입니다.",
  ENG: "Hello, this is my voice.",
  JPN: "こんにちは、私の声です。",
  ZHO: "你好，这是我的声音。",
  SPA: "Hola, esta es mi voz.",
};
const failures = {
  list: "클론 보이스 목록을 불러오지 못했습니다. 다시 시도해 주세요.",
  upload: "목소리 샘플을 올리지 못했습니다. 다시 시도해 주세요.",
  create: "클론 보이스를 만들지 못했습니다. 목록을 먼저 확인해 주세요.",
  delete: "클론 보이스를 삭제하지 못했습니다. 다시 시도해 주세요.",
  speech: "클론 음성을 생성하지 못했습니다. 다시 시도해 주세요.",
  preview: "클론 보이스 미리듣기를 만들지 못했습니다. 다시 시도해 주세요.",
};

async function sampleError(bytes, format) {
  const directory = await mkdtemp(join(tmpdir(), "lipsync-clone-"));
  try {
    const input = join(directory, `sample.${format}`);
    await writeFile(input, bytes);
    const sampleRate = 16_000;
    const { stdout } = await exec(ffmpeg, ["-nostdin", "-v", "error", "-xerror", "-protocol_whitelist", "file",
      "-f", format, "-i", input, "-map", "0:a:0", "-t", "151", "-ar", String(sampleRate), "-ac", "1",
      "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1"], { timeout: 7500, maxBuffer: 5_000_000, encoding: "buffer" });
    return validCloneDuration(stdout.length / (2 * sampleRate)) ? "" : cloneErrors.duration;
  } catch {
    return cloneErrors.format;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function discardUpload(store, prefix) {
  const { blobs } = await store.list({ prefix });
  await Promise.all(blobs.map(({ key }) => store.delete(key)));
}

function typecast(path, options = {}) {
  return fetch(`https://api.typecast.ai/v1/${path}`, {
    ...options, headers: { ...options.headers, "X-API-KEY": process.env.TYPECAST_API_KEY },
    redirect: "error", signal: options.signal ?? AbortSignal.timeout(8000),
  });
}

function providerFailure(response, fallback) {
  return response.status === 429 ? fail("요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.", 429) : fail(fallback, 502);
}

async function createVoice(store, prefix, manifest) {
  const lock = await store.set(`${prefix}submitted`, "1", { onlyIfNew: true });
  if (!lock.modified) return fail("이미 클론 보이스 만들기를 요청했습니다. 목록을 확인해 주세요.", 409);
  try {
    const parts = await Promise.all(Array.from({ length: Math.ceil(manifest.size / uploadChunkBytes) }, (_, index) =>
      store.get(`${prefix}part-${index}`, { type: "arrayBuffer" })));
    if (!parts.every((part, index) => part?.byteLength === Math.min(uploadChunkBytes, manifest.size - index * uploadChunkBytes))) {
      return fail(badUpload);
    }
    const bytes = Buffer.concat(parts.map(part => Buffer.from(part)), manifest.size);
    const error = await sampleError(bytes, manifest.format);
    if (error) return fail(error);

    const form = new FormData();
    form.set("file", new Blob([bytes], { type: cloneFormats[manifest.format] }), `sample.${manifest.format}`);
    form.set("name", manifest.name);
    form.set("model", model);
    const response = await typecast("custom-voices/instant-clone", { method: "POST", body: form, signal: AbortSignal.timeout(40_000) });
    if (response.status === 413) return fail(cloneErrors.size, 413);
    if (response.status === 403 || response.status === 422) {
      const error = await response.json().catch(() => null);
      if (error?.error_code === "CUSTOM_VOICE_SLOT_EXCEEDED") return fail("사용 가능한 클론 보이스 슬롯이 없습니다.", 409);
      const code = String(error?.error_code ?? "");
      if (/(?:DURATION|TOO_SHORT|TOO_LONG)/.test(code)) return fail(cloneErrors.duration);
      if (/(?:AUDIO.*(?:FORMAT|INVALID)|INVALID.*AUDIO|UNSUPPORTED_FILE)/.test(code)) return fail(cloneErrors.format);
    }
    if (!response.ok) return providerFailure(response, failures.create);
    const voice = await response.json();
    return validVoiceId(voice?.voice_id) && typeof voice.name === "string" ? json({ voice: displayVoice(voice) }, 201) : fail(failures.create, 502);
  } finally {
    await discardUpload(store, prefix).catch(() => {});
  }
}

async function generateSpeech(input, voice, preview = false) {
  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (!text) return fail("읽을 텍스트를 입력해 주세요.");
  if ([...text].length > cloneTextLimit) return fail(`텍스트는 ${cloneTextLimit}자 이하로 입력해 주세요.`);
  if (!cloneLanguages.some(([code]) => code === input.language)) return fail("지원하는 음성 언어를 선택해 주세요.");
  if (!cloneEmotions.some(([code]) => code === input.emotion)) return fail("지원하는 감정을 선택해 주세요.");

  const legacy = voice.model === "ssfm-v21";
  const preset = legacy && !["happy", "sad", "angry"].includes(input.emotion) ? "normal" : input.emotion;
  const normal = legacy ? { emotion_preset: "normal" } : { emotion_type: "preset", emotion_preset: "normal" };
  const prompt = preview ? normal : legacy ? { emotion_preset: preset } : preset === "auto" ? { emotion_type: "smart", previous_text: "", next_text: "" } :
    { emotion_type: "preset", emotion_preset: preset };
  const signal = AbortSignal.timeout(42_000);
  const generate = prompt => typecast("text-to-speech", { method: "POST", headers: { "Content-Type": "application/json" }, signal,
    body: JSON.stringify({ voice_id: voice.voice_id, model: voice.model, text, language: input.language, prompt,
      output: { audio_format: "mp3", target_lufs: -14 } }) });
  let response = await generate(prompt);
  if (!preview && [400, 422].includes(response.status) && preset !== "normal") {
    const error = await response.json().catch(() => null);
    const details = [error?.error_code, error?.message, error?.detail].filter(detail => typeof detail === "string").join(" ");
    if (/emotion[\s_.-]*(?:type|preset)|smart[\s_-]*(?:emotion|prompt)|\b(?:emotion|preset)\b.*\b(?:unsupported|not supported)\b/i.test(details)) {
      response = await generate(normal);
    }
  }
  if (!response.ok || !response.body || response.headers.get("content-type")?.split(";", 1)[0] !== "audio/mpeg") {
    return providerFailure(response, preview ? failures.preview : failures.speech);
  }
  return new Response(response.body, { headers: { ...noStore, "Content-Type": "audio/mpeg" } });
}

export default async function lipsyncVoiceClone(request) {
  const session = readAdminSession(request.headers.get("cookie"), process.env.ADMIN_PASSWORD_HASH);
  if (!session) return fail("관리자만 Voice Clone을 사용할 수 있습니다. 관리자 계정으로 로그인해 주세요.", 401);
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return fail("같은 사이트에서 다시 요청해 주세요.", 403);
  if (!process.env.TYPECAST_API_KEY) return fail("Typecast 음성 서비스가 설정되어 있지 않습니다.", 503);

  const prefixFor = id => currentUploadId(id) ? `uploads/${id}/voice-clone-${session}/` : null;
  let fallback = failures.upload;
  try {
    if (request.method === "GET") {
      fallback = failures.list;
      const response = await typecast("custom-voices");
      if (!response.ok) return providerFailure(response, fallback);
      const voices = await response.json();
      return json({ voices: voices.filter(isInstantClone).map(displayVoice) });
    }
    if (request.method === "PUT" || request.method === "DELETE" && url.searchParams.has("upload")) {
      const prefix = prefixFor(url.searchParams.get("upload"));
      if (!prefix) return fail(badUpload);
      const store = toolStore();
      if (request.method === "DELETE") {
        await discardUpload(store, prefix);
        return json({ ok: true });
      }
      const part = url.searchParams.get("part");
      if (!/^\d$/.test(part ?? "") || request.headers.get("content-type") !== "application/octet-stream" ||
        Number(request.headers.get("content-length")) > uploadChunkBytes) return fail(badUpload);
      const manifest = await store.get(`${prefix}manifest`, { type: "json" });
      const expected = Math.min(uploadChunkBytes, (manifest?.size ?? 0) - Number(part) * uploadChunkBytes);
      if (expected <= 0) return fail(badUpload);
      const bytes = await request.arrayBuffer();
      if (bytes.byteLength !== expected) return fail(badUpload);
      await store.set(`${prefix}part-${part}`, bytes, { onlyIfNew: true });
      return json({ ok: true });
    }

    let input;
    if (request.method === "POST") {
      if (request.headers.get("content-type")?.split(";", 1)[0] !== "application/json" || Number(request.headers.get("content-length")) > 8192) return fail(badInput);
      const raw = await request.text();
      input = raw.length <= 8192 ? JSON.parse(raw) : null;
      if (!input || typeof input !== "object") return fail(badInput);
      if (input.action === "start") {
        if (input.consent !== true) return fail(cloneErrors.consent);
        if (!validCloneName(input.name)) return fail(cloneErrors.name);
        if (!Object.hasOwn(cloneFormats, input.format)) return fail(cloneErrors.format);
        if (!Number.isSafeInteger(input.size) || input.size <= 0 || input.size > cloneSampleLimit) return fail(cloneErrors.size);
        const id = `${Date.now()}-${randomUUID()}`;
        await toolStore().setJSON(`${prefixFor(id)}manifest`, { name: input.name.trim(), format: input.format, size: input.size });
        return json({ id }, 201);
      }
      if (input.action === "create") {
        fallback = failures.create;
        if (input.consent !== true) return fail(cloneErrors.consent);
        const prefix = prefixFor(input.upload);
        if (!prefix) return fail(badUpload);
        const store = toolStore();
        const manifest = await store.get(`${prefix}manifest`, { type: "json" });
        if (!manifest) return fail(badUpload);
        return await createVoice(store, prefix, manifest);
      }
      if (input.action !== "speech" && input.action !== "preview") return fail(badInput);
    } else if (request.method !== "DELETE") {
      return new Response(null, { status: 405, headers: { ...noStore, Allow: "GET, POST, PUT, DELETE" } });
    }

    const preview = input?.action === "preview";
    fallback = preview ? failures.preview : input ? failures.speech : failures.delete;
    if (preview && !Object.hasOwn(previewLines, input.language)) return fail("지원하는 음성 언어를 선택해 주세요.");
    const id = input ? input.voiceId : url.searchParams.get("voice");
    if (!validVoiceId(id)) return fail(missingVoice);
    const path = `custom-voices/${id}`;
    const response = await typecast(path);
    if (response.status === 404) return fail(missingVoice, 404);
    if (!response.ok) return providerFailure(response, fallback);
    const voice = await response.json();
    if (!isInstantClone(voice) || voice.voice_id !== id) return fail(missingVoice, 404);
    if (input) {
      if (voice.status !== "completed") return fail("사용할 수 있는 클론 보이스를 선택해 주세요.");
      if (preview) {
        const audio = await cacheVoicePreview(session, id, input.language, () =>
          generateSpeech({ text: previewLines[input.language], language: input.language, emotion: "auto" }, voice, true));
        if (audio instanceof Response) return audio;
        return audio ? new Response(audio, { headers: { ...noStore, "Content-Type": "audio/mpeg" } }) : fail(fallback, 502);
      }
      return await generateSpeech(input, voice);
    }
    const deleted = await typecast(path, { method: "DELETE" });
    return deleted.ok ? json({ ok: true }) : providerFailure(deleted, fallback);
  } catch (error) {
    return error instanceof SyntaxError ? fail(badInput) : fail(fallback, 502);
  }
}

export const config = { path: "/api/lipsync-voice-clone" };
