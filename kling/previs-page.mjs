const panel = document.querySelector("[data-previs-content]");
const home = document.querySelector(".previs-3d-home");
let pendingApply;

function findStudio() {
  const studio = window.opener;
  try {
    if (studio && !studio.closed && studio.location.origin === location.origin
      && /^\/(?:kling|seedance)(?:\/(?:index\.html)?)?$/.test(studio.location.pathname)) return studio;
  } catch {
    return;
  }
}

function receive(port, wait) {
  return new Promise(resolve => {
    const finish = state => {
      clearTimeout(timeout);
      port.close();
      resolve(state);
    };
    const timeout = setTimeout(finish, wait);
    port.onmessage = ({ data }) => finish(data);
  });
}

function readStage(studio) {
  const { port1: reply, port2: request } = new MessageChannel();
  const stage = receive(reply, 1_500);
  studio.postMessage({ type: "previs-3d:read" }, location.origin, [request]);
  return stage;
}

function beginApply() {
  const studio = findStudio();
  if (!studio) return;
  const { port1: sender, port2: receiver } = new MessageChannel();
  studio.postMessage({ type: "previs-3d:apply" }, location.origin, [receiver]);
  return recording => {
    pendingApply = recording.then(result => {
      const acknowledgement = receive(sender, 15_000);
      sender.postMessage(result ?? null);
      return acknowledgement;
    });
  };
}

home.addEventListener("click", async event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const studio = findStudio();
  if (!studio) return;
  event.preventDefault();
  await pendingApply;
  if (findStudio() !== studio) {
    location.assign(home.href);
    return;
  }
  studio.focus();
  window.close();
});

try {
  const studio = findStudio();
  const [{ mountPrevis3d }, initialStage] = await Promise.all([
    import("./previs-3d.mjs"), studio && readStage(studio),
  ]);
  mountPrevis3d(panel, studio && beginApply, { standalone: true, initialStage });
} catch {
  panel.innerHTML = '<p role="alert">Could not open 3D Previs. Check your connection and make sure WebGL 2 is enabled, then reload this page.</p>';
}
