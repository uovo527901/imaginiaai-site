export const tutorialPath = "/api/previs-tutorial";
export const maxTutorialBytes = 4_000_000;

function setupTutorial(section) {
  const video = section.querySelector("video");
  const availability = section.querySelector("[data-tutorial-availability]");
  const admin = section.querySelector("[data-tutorial-admin]");
  const status = section.querySelector("[data-tutorial-status]");
  const button = admin.querySelector("button");
  const input = admin.querySelector("input");

  function showVideo() {
    video.src = `${tutorialPath}?video&v=${Date.now()}`;
    video.hidden = false;
    availability.hidden = true;
  }

  video.addEventListener("error", () => {
    video.hidden = true;
    availability.hidden = false;
    availability.textContent = "The tutorial video could not play. You can still follow the steps below.";
  });

  button.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const [file] = input.files;
    input.value = "";
    if (!file) return;
    if (file.type !== "video/mp4" && !/\.mp4$/i.test(file.name)) {
      status.textContent = "Choose an MP4 video.";
      return;
    }
    if (file.size > maxTutorialBytes) {
      status.textContent = "Choose an MP4 video no larger than 4 MB.";
      return;
    }

    button.disabled = true;
    status.textContent = "Uploading tutorial video…";
    try {
      const response = await fetch(tutorialPath, {
        method: "PUT",
        headers: { "Content-Type": "video/mp4" },
        body: file,
      });
      if (response.status === 401) {
        status.textContent = "Your admin session has expired. Sign in again and reload this page.";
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

  fetch(tutorialPath)
    .then(async response => {
      if (!response.ok) throw new Error("Tutorial unavailable");
      const { hasVideo, isAdmin } = await response.json();
      admin.hidden = isAdmin !== true;
      if (hasVideo) showVideo();
      else availability.textContent = "No tutorial video has been published yet. Follow the steps below.";
    })
    .catch(() => {
      availability.textContent = "The tutorial video is unavailable. You can still follow the steps below.";
    });
}

if (typeof document !== "undefined") {
  const section = document.getElementById("previs-tutorial");
  if (section) setupTutorial(section);
}
