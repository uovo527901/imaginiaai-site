import { readBlenderCamera } from "./blender-camera.mjs";
import { blenderMp4InputLimit, blenderMp4PixelLimit } from "./previs-export.mjs";

const slots = { blend: "scene", mp4: "mp4", json: "camera", fbx: "camera" };
const sceneHint = "Preview your Blender previs. Export it as an MP4 to use as a reference.";
const mp4Hint = "Export a 2-second H.264 MP4 (up to 4 MB and 4K).";
const cameraLimit = 4 * 1024 * 1024;

function* mp4Boxes(view, start, end) {
  while (start + 8 <= end) {
    let size = view.getUint32(start);
    const type = view.getUint32(start + 4);
    let header = 8;
    if (size === 1) {
      if (start + 16 > end) return;
      size = Number(view.getBigUint64(start + 8));
      header = 16;
    } else if (size === 0) size = end - start;
    if (size < header || size > end - start) return;
    yield { type, start: start + header, end: start + size };
    start += size;
  }
}

export function isH264Mp4(buffer) {
  const view = new DataView(buffer);
  const find = (parent, type) => parent && Array.from(mp4Boxes(view, parent.start, parent.end)).find(box => box.type === type);
  const top = { start: 0, end: view.byteLength };
  if (view.byteLength < 12 || view.getUint32(4) !== 0x66747970) return false;
  const movie = find(top, 0x6d6f6f76);
  if (!movie) return false;
  for (const track of mp4Boxes(view, movie.start, movie.end)) {
    if (track.type !== 0x7472616b) continue;
    const media = find(track, 0x6d646961);
    const handler = find(media, 0x68646c72);
    if (!handler || handler.end - handler.start < 12 || view.getUint32(handler.start + 8) !== 0x76696465) continue;
    const table = find(find(media, 0x6d696e66), 0x7374626c);
    const descriptions = find(table, 0x73747364);
    if (!descriptions) return false;
    const sample = mp4Boxes(view, descriptions.start + 8, descriptions.end).next().value;
    return sample?.type === 0x61766331 || sample?.type === 0x61766333;
  }
  return false;
}

export function mountBlenderUploads(panel, { setCamera, hasCamera, onChange }) {
  panel.insertAdjacentHTML("beforeend", `
    <p class="hint" id="blender-help">Add a .blend scene, a 2-second H.264 Previs MP4 (up to 4 MB and 4K), or an FBX / JSON camera path (up to 4 MB).</p>
    <div class="studio-actions">
      <button type="button" id="blender-pick" class="previs-secondary" aria-describedby="blender-help">Upload Blender Files</button>
      <input type="file" id="blender-files" accept=".blend,.mp4,.json,.fbx" multiple hidden>
      <details>
        <summary>Camera export formats</summary>
        <p class="hint">FBX: export the camera with Bake Animation enabled. JSON: use Blender coordinates in a <code>keyframes</code> array, for example <code>{"keyframes":[{"time":0,"position":[0,-5,2]},{"time":10,"position":[2,-5,2]}]}</code>. The first and last frames map to 0s and 10s; the Studio samples 2s and 5s in between.</p>
      </details>
    </div>
    <ul class="blender-files" aria-label="Selected Blender files" hidden></ul>
    <div class="studio-actions" id="blender-actions" hidden>
      <button type="submit" id="blender-generate" aria-describedby="blender-source" disabled>Generate Full Video</button>
    </div>
    <p class="hint" id="blender-source" aria-live="polite" hidden></p>
    <p class="hint" id="blender-photo-only" hidden>Both modes use the photo and prompt above. Use Generate in the photo card to generate without Blender.</p>
    <p class="hint" id="blender-status" role="status" hidden></p>`);
  const input = panel.querySelector("input");
  const list = panel.querySelector("ul");
  const actions = panel.querySelector("#blender-actions");
  const button = panel.querySelector("#blender-generate");
  const source = panel.querySelector("#blender-source");
  const photoOnly = panel.querySelector("#blender-photo-only");
  const status = panel.querySelector("#blender-status");
  const files = new Map();
  const clip = () => files.get("mp4")?.clip;

  function report(message = "", error = false) {
    status.textContent = message;
    status.toggleAttribute("data-error", error);
    status.hidden = !message;
  }

  function changed() {
    report();
    onChange();
  }

  function remove(slot) {
    const entry = files.get(slot);
    if (!entry) return;
    files.delete(slot);
    entry.controller.abort();
    if (entry.url) URL.revokeObjectURL(entry.url);
    entry.row.remove();
    if (slot === "camera") setCamera();
  }

  async function upload(file, extension, slot) {
    remove(slot);
    const row = document.createElement("li");
    row.innerHTML = `<div class="blender-file-head"><strong></strong><button type="button" class="previs-secondary">Remove</button></div><p class="hint" role="status"></p>`;
    row.querySelector("strong").textContent = file.name;
    const removeButton = row.querySelector("button");
    const picker = panel.querySelector("#blender-pick");
    removeButton.setAttribute("aria-label", `Remove ${file.name}`);
    removeButton.addEventListener("click", () => { remove(slot); changed(); picker.focus(); });
    list.append(row);
    const detail = row.querySelector("p");
    const entry = { row, controller: new AbortController() };
    const { signal } = entry.controller;
    const describe = (message, error = false) => {
      detail.textContent = message;
      detail.toggleAttribute("data-error", error);
    };
    files.set(slot, entry);
    changed();

    if (!file.size) {
      describe("This file is empty. Choose another file.", true);
    } else if (slot === "scene") {
      entry.scene = file;
      describe(sceneHint);
    } else if (slot === "camera") {
      if (file.size > cameraLimit) return describe("Choose a camera-only FBX or JSON file up to 4 MB.", true);
      describe("Reading the Blender camera path…");
      try {
        const preset = await readBlenderCamera(file, extension, signal);
        if (signal.aborted) return;
        describe("Blender Camera is selected in Camera Presets. Check the 0s, 2s, 5s, and 10s markers.");
        setCamera(preset);
        changed();
      } catch {
        if (!signal.aborted) describe("Could not read the camera path. Export an FBX with a camera or use the JSON format above.", true);
      }
    } else {
      if (file.size > blenderMp4InputLimit) return describe(mp4Hint, true);
      describe("Checking the Blender Previs MP4…");
      try {
        if (!isH264Mp4(await file.arrayBuffer())) throw new Error("Not an H.264 MP4.");
        if (signal.aborted) return;
        const video = document.createElement("video");
        video.setAttribute("aria-label", "2-second Blender Previs preview");
        video.controls = video.muted = video.playsInline = video.loop = video.hidden = true;
        video.preload = "metadata";
        video.addEventListener("loadedmetadata", () => {
          if (signal.aborted) return;
          if (video.duration < 1.9 || video.duration > 2.1 || !Number.isFinite(video.duration) ||
              !video.videoWidth || video.videoWidth * video.videoHeight > blenderMp4PixelLimit) {
            describe(mp4Hint, true);
            return;
          }
          entry.clip = new Blob([file], { type: "video/mp4" });
          video.hidden = false;
          describe("Ready to use as a camera-motion reference.");
          changed();
        }, { once: true });
        video.addEventListener("error", () => {
          if (signal.aborted) return;
          entry.clip = undefined;
          video.hidden = true;
          describe("This browser could not play the MP4. Try a new H.264 export.", true);
          changed();
        });
        row.append(video);
        video.src = entry.url = URL.createObjectURL(file);
      } catch {
        if (!signal.aborted) describe(mp4Hint, true);
      }
    }
  }

  panel.querySelector("#blender-pick").addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    let unsupported = false;
    for (const file of input.files) {
      const extension = file.name.split(".").at(-1).toLowerCase();
      if (file.name.includes(".") && Object.hasOwn(slots, extension)) void upload(file, extension, slots[extension]);
      else unsupported = true;
    }
    if (unsupported) report("Choose a .blend, .mp4, .json, or .fbx file.", true);
    input.value = "";
  });

  return {
    button, clip, report,
    update(ready) {
      list.hidden = actions.hidden = source.hidden = photoOnly.hidden = !files.size;
      button.disabled = !ready || !(clip() || hasCamera());
      const message = clip() ? `Generate Full Video uses the Blender Previs MP4 as the camera-motion reference${hasCamera() ? ", with timing from Blender Camera" : ""}.`
        : hasCamera() ? "Generate Full Video uses the Blender Camera path as a motion guide. Upload an MP4 for a visual reference."
          : "Add a Blender Previs MP4 or select Blender Camera to generate with a reference. A .blend scene is not rendered in the Studio.";
      if (source.textContent !== message) source.textContent = message;
    },
  };
}
