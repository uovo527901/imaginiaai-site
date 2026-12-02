const panel = document.querySelector("[data-previs-content]");

function connectStudio() {
  const studio = window.opener;
  try {
    if (!studio || studio.closed || studio.location.origin !== location.origin) return;
  } catch {
    return;
  }

  return () => {
    if (studio.closed) return;
    const { port1: sender, port2: receiver } = new MessageChannel();
    studio.postMessage({ type: "previs-3d:apply" }, location.origin, [receiver]);
    return recording => {
      void recording.then(clip => {
        sender.postMessage(clip ?? null);
        sender.close();
      });
    };
  };
}

try {
  const { mountPrevis3d } = await import("./previs-3d.mjs");
  mountPrevis3d(panel, connectStudio(), { standalone: true });
} catch {
  panel.innerHTML = '<p role="alert">Could not open 3D Previs. Check your connection and make sure WebGL 2 is enabled, then reload this page.</p>';
}
