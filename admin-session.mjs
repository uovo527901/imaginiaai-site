const channelName = "imaginia-admin-logout";

export const adminGenerationMessage = "관리자만 생성할 수 있습니다. 관리자 계정으로 로그인해 주세요.";

export async function requireGenerationAdmin(signal = AbortSignal.timeout(10_000)) {
  const response = await fetch("/actions", {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "generation.access" }),
    signal,
  });
  if (response.status === 401) throw Object.assign(new Error(adminGenerationMessage), { code: "admin" });
  if (!response.ok || (await response.json())?.data?.admin !== true) throw Object.assign(new Error("access"), { code: "access" });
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
