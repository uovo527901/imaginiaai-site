const pageTitle = "3D Previs · toastai";

function mountPrevisPage(page, beginApply) {
  page.innerHTML = `
    <section class="previs-3d" aria-labelledby="previs-title">
      <div class="previs-3d-page-nav">
        <a href="/"><img src="/toast-ai-home-logo.svg?v=6" width="108" height="28" alt="TOAST AI"></a>
        <a class="previs-3d-home" href="/" lang="ko">← 홈</a>
      </div>
      <header class="previs-3d-heading">
        <div><p class="previs-3d-label">3D Previs · STUDIO / CAMERA BLOCKING</p><h1 id="previs-title">3D Previs</h1></div>
        <span class="previs-3d-label">2 SEC · 16:9</span>
      </header>
      <div data-previs-content><p role="status">Loading 3D Previs…</p></div>
    </section>`;
  const panel = page.querySelector("[data-previs-content]");
  import("./previs-3d.mjs").then(({ mountPrevis3d }) => {
    mountPrevis3d(panel, beginApply, { standalone: true });
  }).catch(() => {
    panel.innerHTML = '<p role="alert">Could not open 3D Previs. Check your connection and make sure WebGL 2 is enabled, then reload this page.</p>';
  });
  return page.querySelector(".previs-3d-home");
}

function isNavigationClick(event) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function setupStudioPrevis(launch, applyRecording) {
  const studio = document.querySelectorAll("body > :is(.bar, main, footer):not([hidden])");
  const studioTitle = document.title;
  let page;
  let home;
  let pendingApply;
  let returning = false;

  function showPrevis(show) {
    for (const element of studio) element.hidden = show;
    page.hidden = !show;
    document.title = show ? pageTitle : studioTitle;
    (show ? home : launch).focus({ preventScroll: true });
  }

  launch.addEventListener("click", event => {
    if (!isNavigationClick(event)) return;
    event.preventDefault();
    if (!page) {
      page = document.createElement("main");
      page.className = "previs-3d-page";
      page.lang = "en";
      home = mountPrevisPage(page, () => recording => { pendingApply = applyRecording(recording); });
      home.addEventListener("click", async event => {
        if (!isNavigationClick(event)) return;
        event.preventDefault();
        if (returning) return;
        returning = true;
        await pendingApply;
        if (returning && history.state?.studioPrevis) history.back();
      });
      document.body.append(page);
    }
    home.href = location.href;
    history.pushState({ studioPrevis: true }, "", launch.href);
    showPrevis(true);
    window.scrollTo(0, 0);
  });

  window.addEventListener("popstate", event => {
    returning = false;
    const show = Boolean(event.state?.studioPrevis);
    if (page && page.hidden === show) showPrevis(show);
  });
}

const standalone = document.querySelector(".previs-3d-page");
if (standalone) mountPrevisPage(standalone);
