const channelName = "imaginia-admin-logout";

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
