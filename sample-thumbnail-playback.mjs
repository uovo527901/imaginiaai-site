const strips = new WeakMap();
let stopAudio;

function createPlayback(strip) {
  const panel = strip.closest(".home-create-sample, .tool-studio-examples");
  const homeSliding = Boolean(strip.closest(".home-sample-reels"));
  const entries = new Map();
  const times = new Map();
  const locked = new Set();
  const events = new AbortController();
  const { signal } = events;
  let pageActive = true;
  let audible;

  function showSound(entry) {
    entry.sound.textContent = entry.video.muted ? "🔇" : "🔊";
    entry.sound.setAttribute("aria-pressed", String(!entry.video.muted));
  }

  function muteCard() {
    if (!audible) return;
    const entry = audible;
    audible = undefined;
    if (stopAudio === muteCard) stopAudio = undefined;
    entry.video.muted = true;
    showSound(entry);
    panel?.dispatchEvent(new CustomEvent("sample-thumbnail-audio", { detail: false }));
  }

  function unmuteCard(entry) {
    if (!pageActive || document.hidden || entry.failed || entry.sound.disabled || locked.has(entry.id)) return;
    if (audible !== entry) {
      stopAudio?.();
      audible = entry;
      stopAudio = muteCard;
      panel?.dispatchEvent(new CustomEvent("sample-thumbnail-audio", { detail: true }));
    }
    entry.video.muted = false;
    showSound(entry);
    void entry.video.play().catch(() => {
      if (audible !== entry) return;
      muteCard();
      update(entry);
    });
  }

  function syncVideo(entry, remembered = false) {
    const { video, id } = entry;
    if (video.seeking || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const playing = item => item?.id === id && item.near && !item.video.paused && item.video.readyState >= 2;
    const lead = playing(audible) ? audible : [...entries.values()].find(playing);
    if (lead === entry && !remembered) return;
    const time = lead && lead !== entry ? lead.video.currentTime : remembered ? times.get(id) : undefined;
    if (time === undefined) return;
    const target = time % video.duration;
    const delta = Math.abs(target - video.currentTime);
    if (Math.min(delta, video.duration - delta) <= .35) return;
    for (let index = 0; index < video.seekable.length; index++) {
      if (target >= video.seekable.start(index) && target < video.seekable.end(index)) {
        video.currentTime = target;
        return;
      }
    }
  }

  function update(entry) {
    const { video } = entry;
    const near = entry.near || (homeSliding && [...entries.values()].some(item => item.id === entry.id && item.near));
    if (!near || !pageActive || document.hidden || entry.failed) {
      if (audible === entry) muteCard();
      video.autoplay = false;
      if (!video.paused) {
        times.set(entry.id, video.currentTime);
        video.pause();
      }
      return;
    }
    if (!video.hasAttribute("src")) video.src = entry.source;
    video.muted = audible !== entry;
    video.autoplay = true;
    if (video.paused) {
      syncVideo(entry, true);
      void video.play().catch(() => {});
    }
  }

  const sync = () => entries.forEach(update);
  const observer = new IntersectionObserver(changes => {
    for (const change of changes) {
      const entry = entries.get(change.target);
      if (entry) { entry.near = change.isIntersecting; if (!homeSliding) update(entry); }
    }
    if (homeSliding) sync();
  }, { root: strip, rootMargin: homeSliding ? "0px 55%" : "0px 25%" });
  document.addEventListener("visibilitychange", sync, { signal });
  window.addEventListener("pagehide", () => { pageActive = false; sync(); }, { signal });
  window.addEventListener("pageshow", () => { pageActive = true; sync(); }, { signal });
  if (homeSliding) {
    let pointer;
    for (const name of ["pointerenter", "pointermove"]) strip.addEventListener(name, event => {
      if (event.pointerType === "mouse") pointer = { x: event.clientX, y: event.clientY };
    }, { signal });
    strip.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") pointer = undefined; }, { signal });
    strip.addEventListener("home-sample-settled", () => {
      const hit = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest("li");
      const entry = hit && [...entries.values()].find(item => item.video.closest("li") === hit);
      if (entry) unmuteCard(entry);
      else muteCard();
    }, { signal });
  }

  return function attach({ shell, video, sound, source, id }) {
    const entry = { video, sound, source, id, near: false, failed: false };
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    entries.set(video, entry);
    video.defaultMuted = true;
    video.muted = true;
    video.addEventListener("loadedmetadata", () => syncVideo(entry, true), options);
    video.addEventListener("playing", () => {
      video.dataset.thumbnailPlaying = "";
      syncVideo(entry);
    }, options);
    video.addEventListener("timeupdate", () => { if (entry.near && !video.paused) syncVideo(entry); }, options);
    video.addEventListener("volumechange", () => showSound(entry), options);
    video.addEventListener("error", () => {
      entry.failed = true;
      if (audible === entry) muteCard();
      delete video.dataset.thumbnailPlaying;
      sound.hidden = true;
      update(entry);
    }, options);
    shell.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse" && !strip.hasAttribute("data-home-sample-moving")) unmuteCard(entry);
    }, options);
    shell.addEventListener("pointerleave", event => {
      if (event.pointerType === "mouse" && audible === entry) muteCard();
    }, options);
    sound.addEventListener("click", event => {
      event.stopPropagation();
      if (audible === entry) {
        locked.add(id);
        muteCard();
      } else {
        locked.delete(id);
        unmuteCard(entry);
      }
    }, options);
    observer.observe(video);
    const state = new MutationObserver(() => {
      if (sound.disabled && audible === entry) muteCard();
    });
    state.observe(sound, { attributes: true, attributeFilter: ["disabled"] });
    return () => {
      if (audible === entry) muteCard();
      observer.unobserve(video);
      state.disconnect();
      entries.delete(video);
      listeners.abort();
      video.autoplay = false;
      video.pause();
      delete video.dataset.thumbnailPlaying;
      if (!entries.size) {
        observer.disconnect();
        events.abort();
        strips.delete(strip);
      }
    };
  };
}

export function createSampleThumbnailPlayback(React, jsx, jsxs) {
  return function PlayingSampleThumbnail({ id, source, poster, photo, label, soundLabel, selected, disabled, copy, onSelect }) {
    const shell = React.useRef(null);
    const media = React.useRef(null);
    const sound = React.useRef(null);
    React.useEffect(() => {
      if (!source) return;
      const strip = shell.current.closest(".home-preview-strip");
      if (!strips.has(strip)) strips.set(strip, createPlayback(strip));
      return strips.get(strip)({ shell: shell.current, video: media.current, sound: sound.current, source, id });
    }, [id, source]);
    return jsxs("div", { ref: shell, className: "card-preview-shell", "data-sample-thumbnail-playback": source ? "" : undefined, children: [
      jsxs("button", { className: "home-preview-thumbnail", type: "button", "aria-label": label, tabIndex: copy ? -1 : undefined,
        "aria-pressed": selected, disabled, onClick: onSelect, children: [
          (source ? poster : photo) && jsx("img", { src: source ? poster : photo, alt: "", loading: "lazy", onError: event => { event.currentTarget.hidden = true; } }, source ? poster : photo),
          source && jsx("video", { ref: media, muted: true, loop: true, playsInline: true, preload: "metadata", "aria-hidden": true }, source),
        ] }),
      source && jsx("button", { ref: sound, className: "card-preview-sound", type: "button", "aria-label": soundLabel,
        tabIndex: copy ? -1 : undefined, disabled, "aria-pressed": false, children: "🔇" }, source),
    ] });
  };
}
