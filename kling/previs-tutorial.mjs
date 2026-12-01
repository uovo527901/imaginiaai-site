export const tutorialPath = "/api/previs-tutorial";
export const maxTutorialBytes = 4_000_000;

function setupTutorial(section) {
  const video = section.querySelector("video");
  const availability = section.querySelector("[data-tutorial-availability]");
  const admin = section.querySelector("[data-tutorial-admin]");
  const status = section.querySelector("[data-tutorial-status]");
  const button = admin.querySelector("button");
  const input = admin.querySelector("input");
  let refreshId = 0;

  function showStepsOnly() {
    admin.hidden = true;
    availability.hidden = true;
    status.textContent = "";
    video.hidden = true;
    if (video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
  }

  function showVideo() {
    video.src = `${tutorialPath}?video&v=${Date.now()}`;
    video.hidden = false;
    availability.hidden = true;
  }

  video.addEventListener("error", () => {
    if (admin.hidden) return;
    video.hidden = true;
    availability.hidden = false;
    availability.textContent = "The tutorial video could not play. You can still follow the steps below.";
  });

  button.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const [file] = input.files;
    input.value = "";
    if (!file || admin.hidden) return;
    if (file.type !== "video/mp4" && !/\.mp4$/i.test(file.name)) {
      status.textContent = "Choose an MP4 video.";
      return;
    }
    if (file.size > maxTutorialBytes) {
      status.textContent = "Choose an MP4 video no larger than 4 MB.";
      return;
    }

    button.disabled = true;
    ++refreshId;
    status.textContent = "Uploading tutorial video…";
    try {
      const response = await fetch(tutorialPath, {
        method: "PUT",
        headers: { "Content-Type": "video/mp4" },
        body: file,
      });
      if (response.status === 401) {
        showStepsOnly();
      } else if (response.status === 422) {
        status.textContent = "This file is not a valid MP4. Try exporting it again as H.264 MP4.";
      } else if (!response.ok) {
        throw new Error("Upload failed");
      } else {
        showVideo();
        status.textContent = "Tutorial video published.";
      }
    } catch {
      status.textContent = "Could not upload the tutorial video. Please try again.";
    } finally {
      button.disabled = false;
    }
  });

  async function refreshTutorial() {
    if (button.disabled) return;
    const requestId = ++refreshId;
    try {
      const response = await fetch(tutorialPath, { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("Tutorial unavailable");
      const { hasVideo, isAdmin } = await response.json();
      if (requestId !== refreshId) return;
      if (isAdmin !== true) {
        showStepsOnly();
        return;
      }
      admin.hidden = false;
      if (!video.hasAttribute("src")) {
        if (hasVideo) showVideo();
        else {
          availability.hidden = false;
          availability.textContent = "No tutorial video has been published yet. Follow the steps below.";
        }
      }
    } catch {
      if (requestId === refreshId) showStepsOnly();
    }
  }

  void refreshTutorial();
  window.addEventListener("focus", refreshTutorial);
  window.addEventListener("pageshow", event => {
    if (event.persisted) void refreshTutorial();
  });
}

if (typeof document !== "undefined") {
  const section = document.getElementById("previs-tutorial");
  if (section) setupTutorial(section);
}
