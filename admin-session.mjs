const channelName = "imaginia-admin-logout";
let refreshTimer;
let refreshPending = false;
let retryAfter = 0;

export const adminGenerationMessage = "관리자만 생성할 수 있습니다. 관리자 계정으로 로그인해 주세요.";

function requestAdminAccess(signal, keepalive = false) {
  return fetch("/actions", {
    method: "POST", credentials: "same-origin", cache: "no-store", keepalive,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "generation.access" }),
    signal,
  });
}

export async function requireGenerationAdmin(signal = AbortSignal.timeout(10_000)) {
  const response = await requestAdminAccess(signal);
  if (response.status === 401) throw Object.assign(new Error(adminGenerationMessage), { code: "admin" });
  if (!response.ok || (await response.json())?.data?.admin !== true) throw Object.assign(new Error("access"), { code: "access" });
  retryAfter = 0;
}

async function refreshOnActivity() {
  clearTimeout(refreshTimer);
  refreshTimer = undefined;
  if (refreshPending || Date.now() < retryAfter) return;
  refreshPending = true;
  try {
    const response = await requestAdminAccess(AbortSignal.timeout(10_000), true);
    if (!response.ok) retryAfter = Date.now() + 60_000;
  } catch {
    retryAfter = Date.now() + 60_000;
  } finally {
    refreshPending = false;
  }
}

if (typeof window !== "undefined") {
  for (const type of ["click", "keydown", "wheel", "touchmove"]) {
    document.addEventListener(type, (event) => {
      if (!event.isTrusted || document.hidden || Date.now() < retryAfter) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(refreshOnActivity, 1000);
    }, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || refreshTimer !== undefined) void refreshOnActivity();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && !document.hidden) void refreshOnActivity();
  });
  if (!document.hidden) void refreshOnActivity();
}

export function announceAdminLogout() {
  if (typeof BroadcastChannel !== "function") return;
  const channel = new BroadcastChannel(channelName);
  channel.postMessage("logout");
  channel.close();
}

export function onAdminLogout(onLogout) {
  if (typeof BroadcastChannel !== "function") return () => {};
  const channel = new BroadcastChannel(channelName);
  channel.onmessage = ({ data }) => { if (data === "logout") onLogout(); };
  return () => channel.close();
}
