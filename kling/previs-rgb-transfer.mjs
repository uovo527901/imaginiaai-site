const handoffKey = "toastai.rgb-mocap.handoff";
const stageKey = "toastai.rgb-mocap.stage";
const channelName = "toastai.rgb-mocap";
const hash = "#rgb-mocap";
const canBroadcast = () => typeof BroadcastChannel === "function" && typeof globalThis.crypto?.randomUUID === "function";

function validClip(clip) {
  return Number.isFinite(clip?.duration) && clip.duration > 0 && clip.duration <= 10.001 &&
    Array.isArray(clip.frames) && clip.frames.length >= 2 && clip.frames.length <= 201 &&
    clip.frames.every((frame, index) => Number.isFinite(frame?.time) && frame.time >= 0 && frame.time < clip.duration &&
      (!index || frame.time > clip.frames[index - 1].time) && Array.isArray(frame.pose) &&
      frame.pose.length === 51 && frame.pose.every(Number.isFinite));
}

function collectReplies(channel, request, message, type, timeout) {
  return new Promise(resolve => {
    const replies = new Map();
    const receive = ({ data }) => {
      if (data?.request === request && data.type === type && (!message.target || data.target === message.target)) {
        replies.set(data.target, data);
        if (type === "done") finish();
      }
    };
    const timer = setTimeout(finish, timeout);
    function finish() {
      clearTimeout(timer);
      channel.removeEventListener("message", receive);
      resolve([...replies.values()]);
    }
    channel.addEventListener("message", receive);
    channel.postMessage({ ...message, request });
  });
}

export async function sendRgbMotion(clip, previsHref) {
  if (canBroadcast()) {
    const channel = new BroadcastChannel(channelName);
    try {
      const request = crypto.randomUUID();
      const targets = await collectReplies(channel, request, { type: "find" }, "target", 300);
      const selected = targets.filter(target => target.selected);
      const candidates = selected.length ? selected : targets;
      if (candidates.length > 1) throw new Error("3D Previs 탭이 여러 개 열려 있습니다. 적용할 탭만 남기고 다시 눌러 주세요.");
      if (candidates.length === 1) {
        const [{ target, revision }] = candidates;
        const [reply] = await collectReplies(channel, request, { type: "apply", target, revision, clip }, "done", 1600);
        if (!reply?.accepted) throw new Error("3D Previs의 선택 또는 작업 상태가 바뀌었습니다. 확인 후 다시 눌러 주세요.");
        return reply.applied ? "applied" : "waiting";
      }
    } finally {
      channel.close();
    }
  }

  const url = new URL(previsHref, location.href);
  url.hash = hash;
  try { sessionStorage.setItem(handoffKey, JSON.stringify(clip)); }
  catch { throw new Error("탭 간에 모션을 전달할 수 없습니다. 브라우저에서 사이트 저장소를 허용한 뒤 다시 시도해 주세요."); }
  location.assign(url);
  return "navigating";
}

export function listenForRgbMotion(getSelection, receiveClip) {
  if (!canBroadcast()) return;
  const target = crypto.randomUUID();
  let channel;
  function connect() {
    channel = new BroadcastChannel(channelName);
    channel.onmessage = ({ data }) => {
      const selection = getSelection();
      if (!selection || typeof data?.request !== "string") return;
      const { request } = data;
      if (data.type === "find") channel.postMessage({ ...selection, type: "target", request, target });
      if (data.type !== "apply" || data.target !== target) return;
      const result = data.revision === selection.revision && validClip(data.clip) ? receiveClip(data.clip) : null;
      channel.postMessage({ type: "done", request, target, accepted: Boolean(result), applied: result === "applied" });
      if (result) window.focus();
    };
  }
  connect();
  window.addEventListener("pagehide", () => channel.close());
  window.addEventListener("pageshow", event => { if (event.persisted) connect(); });
}

export function saveRgbStage(state, targetIndex) {
  try { sessionStorage.setItem(stageKey, JSON.stringify({ state, targetIndex, savedAt: Date.now() })); } catch { }
}

export function takeRgbHandoff() {
  if (location.hash !== hash) return;
  history.replaceState(history.state, "", location.pathname + location.search);
  try {
    const clip = JSON.parse(sessionStorage.getItem(handoffKey));
    sessionStorage.removeItem(handoffKey);
    if (!validClip(clip)) return;
    const saved = sessionStorage.getItem(stageKey);
    sessionStorage.removeItem(stageKey);
    const stage = saved && JSON.parse(saved);
    return { clip, stage: stage && Date.now() - stage.savedAt < 30 * 60_000 ? stage : null };
  } catch { }
}
