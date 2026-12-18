import { currentUploadId } from "../../academy/tool-config.mjs";
import { lipsyncAudioRate, lipsyncModels, lipsyncResolutions, maxLipsyncAudioSeconds, planLipsync } from "../../lipsync-models.mjs";
import { completeUpload, toolStore } from "./academy-tool-media.mjs";
import { uploadLipsyncInput } from "./lipsync-inputs.mjs";

const queueOrigin = "https://queue.fal.run";
const models = new Set(Object.values(lipsyncModels).map(model => model.id));
const requestIdPattern = /^[a-zA-Z0-9_-]{8,128}$/;
const modes = new Set(["talk", "sing"]);
const receiptKey = id => `uploads/${id}/lipsync-job`;
const success = (data, status = 200) => ({ status, body: { ok: true, data } });
const failure = (status, code, error, detail) => ({ status, body: { ok: false, code, error, ...(detail && { detail }) } });

export function buildLipsyncPayload(plan, sourceUrl, audioUrl, mode) {
  if (plan.id === lipsyncModels.sync.id) return { video_url: sourceUrl, audio_url: audioUrl };
  return { image_url: sourceUrl, audio_url: audioUrl, resolution: plan.resolution,
    ...(plan.id === lipsyncModels.h3.id && { enable_transcription: mode === "talk" }) };
}

function queueLinks(job) {
  if (!job || !models.has(job.model) || typeof job.request_id !== "string" || !requestIdPattern.test(job.request_id)) return null;
  const root = job.model.split("/").slice(0, 2).join("/");
  const endpoints = [root, job.model].map(model => `/${model}/requests/${job.request_id}`);
  function safeLink(raw, suffix) {
    const url = typeof raw === "string" ? URL.parse(raw) : null;
    if (url?.origin !== queueOrigin || url.username || url.password || url.search || url.hash ||
        !endpoints.some(path => `${path}${suffix}` === url.pathname)) return null;
    return url.href;
  }
  const statusUrl = safeLink(job.status_url, "/status");
  const responseUrl = safeLink(job.response_url, "");
  return statusUrl && responseUrl ? { statusUrl, responseUrl } : null;
}

function safeProviderDetail(data, key) {
  const fields = [data?.detail, data?.error, data?.message, data?.reason, data?.error_type];
  return fields.flatMap(value => Array.isArray(value) ? value : [value])
    .map(value => typeof value === "string" ? value : value?.msg ?? value?.message ?? value?.type)
    .filter(value => typeof value === "string").join(" · ")
    .replaceAll(key, "[가림]").replace(/https?:\/\/[^\s<>]+/gi, "[주소 가림]")
    .replace(/\b(?:Bearer|Key)\s+[^\s,;]+/gi, "[인증 정보 가림]").trim().slice(0, 350);
}

function providerFailure(status, data, key) {
  const detail = safeProviderDetail(data, key);
  if (status === 402 || /balance|insufficient.{0,20}(credit|fund)|payment required|out of credits/i.test(detail)) {
    return failure(402, "billing", "fal.ai 계정의 잔액이 부족합니다. 잔액을 충전한 뒤 다시 시도해 주세요.");
  }
  const message = status === 401 || status === 403 ? "fal.ai 인증 또는 모델 사용 권한을 확인해 주세요."
    : status === 429 ? "fal.ai 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요."
    : /safety|content.policy|moderation|nsfw/i.test(detail) ? "fal.ai 안전 정책에 따라 이 입력을 처리할 수 없습니다."
    : /no face|face.{0,20}(not found|not detected)/i.test(detail) ? "입력에서 얼굴을 찾을 수 없습니다. 얼굴이 선명한 사진이나 동영상을 사용해 주세요."
    : /resolution|dimension|width|height/i.test(detail) ? "선택한 해상도 또는 입력 미디어의 크기를 모델이 지원하지 않습니다."
    : /duration|too (short|long)|(?:minimum|maximum).{0,15}seconds/i.test(detail) ? "오디오 또는 동영상이 모델에서 지원하는 길이를 벗어났습니다."
    : /fetch|download|decode|file.{0,15}(format|invalid)|input.{0,8}url/i.test(detail) ? "fal.ai에서 입력 파일을 읽지 못했습니다. 지원되는 사진·동영상과 오디오인지 확인해 주세요."
    : status === 400 || status === 422 ? "fal.ai가 입력 파일 또는 생성 설정을 받아들이지 않았습니다."
    : "fal.ai에서 립싱크 생성을 완료하지 못했습니다.";
  return failure(status >= 400 && status < 500 ? status : 502, "provider", message, detail);
}

async function requestFal(fetcher, url, key, payload) {
  const response = await fetcher(url, {
    method: payload ? "POST" : "GET",
    headers: { Authorization: `Key ${key}`, ...(payload && { "Content-Type": "application/json" }) },
    ...(payload && { body: JSON.stringify(payload) }),
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  return { status: response.status, ok: response.ok, data: await response.json().catch(() => null) };
}

function resultUrl(data) {
  for (const result of [data, data?.output, data?.result, data?.data, data?.response]) {
    for (const value of [result?.video?.url, result?.video_url, result?.videos?.[0]?.url, result?.videos?.[0], result?.video, result?.url, result]) {
      const url = typeof value === "string" ? URL.parse(value) : null;
      if (url?.protocol === "https:" && !url.username && !url.password) return url.href;
    }
  }
  return null;
}

function inputFailure(kind, status) {
  const label = kind === "audio" ? "오디오" : kind === "video" ? "동영상" : "사진";
  return failure(status, kind === "audio" ? "audio_upload" : "source_upload",
    `${label} 파일을 fal.ai에 업로드하지 못했습니다. 파일을 확인한 뒤 다시 시도해 주세요.`);
}

export function createLipsyncAction({ fetcher = fetch, getStore = toolStore, getKey = () => (globalThis.Netlify?.env?.get("FAL_KEY") ?? process.env.FAL_KEY)?.trim() } = {}) {
  return async function lipsyncAction(action, args) {
    const key = getKey();
    if (!key) return failure(503, "configuration", "서버의 fal.ai 연결 설정을 확인해 주세요.");

    if (action === "lipsync.status") {
      const invalid = () => failure(400, "invalid_job", "립싱크 작업 주소를 확인할 수 없습니다.");
      const links = queueLinks(args);
      if (!links || !currentUploadId(args.audioId)) return invalid();
      const receipt = await getStore().get(receiptKey(args.audioId), { type: "json" });
      if (!receipt || ["model", "request_id", "status_url", "response_url"].some(field => receipt[field] !== args[field])) return invalid();
      try {
        const progress = await requestFal(fetcher, links.statusUrl, key);
        if (!progress.ok) {
          if (progress.status === 429 || progress.status >= 500) return failure(503, "poll_retry", "fal.ai 상태를 다시 확인하고 있습니다.");
          return providerFailure(progress.status, progress.data, key);
        }
        const state = progress.data?.status;
        if (state === "IN_QUEUE" || state === "IN_PROGRESS") return success({ status: state });
        if (state !== "COMPLETED") return providerFailure(502, progress.data, key);
        const result = await requestFal(fetcher, links.responseUrl, key);
        if (!result.ok) {
          if (result.status === 429 || (result.status >= 500 && !safeProviderDetail(result.data, key))) return failure(503, "poll_retry", "fal.ai 결과를 다시 확인하고 있습니다.");
          return providerFailure(result.status, result.data, key);
        }
        const videoUrl = resultUrl(result.data);
        return videoUrl ? success({ status: "COMPLETED", videoUrl }) : providerFailure(502, result.data, key);
      } catch {
        return failure(503, "poll_retry", "fal.ai 상태를 다시 확인하고 있습니다.");
      }
    }

    if (action !== "lipsync.generate" || !["image", "video"].includes(args.sourceKind) || !currentUploadId(args.sourceId) ||
        !currentUploadId(args.audioId) || !lipsyncResolutions.includes(args.resolution) || !modes.has(args.mode)) {
      return failure(400, "invalid_input", "입력 파일과 생성 설정을 확인해 주세요.");
    }
    const store = getStore();
    const [source, audio] = await Promise.all([
      completeUpload(store, args.sourceId, `lipsync-${args.sourceKind}`).catch(() => null),
      completeUpload(store, args.audioId, "lipsync-audio").catch(() => null),
    ]);
    if (!source || !audio) return inputFailure(source ? "audio" : args.sourceKind, 400);
    const duration = (audio.size - 44) / (lipsyncAudioRate * 2);
    if (duration <= 0 || duration > maxLipsyncAudioSeconds) return failure(400, "invalid_input", "오디오 길이를 확인해 주세요.");
    const plan = planLipsync(args.sourceKind, duration, args.resolution);
    const claim = await store.setJSON(receiptKey(args.audioId), { submitting: true }, { onlyIfNew: true });
    if (!claim.modified) {
      const existing = await store.get(receiptKey(args.audioId), { type: "json" });
      return existing?.request_id ? success(existing, 202) : failure(409, "submission_unknown", "이미 제출한 작업입니다. 중복 결제를 막으려면 같은 작업을 다시 제출하지 마세요.");
    }
    const signal = AbortSignal.timeout(38_000);
    const [sourceUpload, audioUpload] = await Promise.allSettled([
      uploadLipsyncInput(fetcher, store, args.sourceId, source, key, signal),
      uploadLipsyncInput(fetcher, store, args.audioId, audio, key, signal),
    ]);
    if (sourceUpload.status === "rejected" || audioUpload.status === "rejected") {
      await store.delete(receiptKey(args.audioId)).catch(() => {});
      return inputFailure(sourceUpload.status === "rejected" ? args.sourceKind : "audio", 502);
    }
    const unknown = () => failure(502, "submission_unknown", "fal.ai가 작업을 받았는지 확인하지 못했습니다. 중복 결제를 막으려면 같은 작업을 다시 제출하지 마세요.");
    try {
      const queued = await requestFal(fetcher, `${queueOrigin}/${plan.id}`, key, buildLipsyncPayload(plan, sourceUpload.value, audioUpload.value, args.mode));
      if (!queued.ok) return queued.status >= 500 ? unknown() : providerFailure(queued.status, queued.data, key);
      const { request_id, status_url, response_url } = queued.data ?? {};
      const receipt = { request_id, status_url, response_url, model: plan.id };
      if (!queueLinks(receipt)) return unknown();
      await store.setJSON(receiptKey(args.audioId), receipt);
      return success(receipt, 202);
    } catch {
      return unknown();
    }
  };
}

export const lipsyncAction = createLipsyncAction();
