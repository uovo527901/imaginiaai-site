import { copyCatalog } from './site-language.mjs';

const previewText = copyCatalog(`
미리보기 소리|Preview sound|プレビューの音声|预览声音|Son de l’aperçu
소리와 함께 재생|Play with sound|音声付きで再生|播放声音|Lire avec le son
`, 'ko');

let stopActivePreview;

export function bindCardVideoPreview(card, frame, source, language, { homeCard = false, inlineVideo, backgroundPlayback = false, sequence = false } = {}) {
  if (!frame || !source) return;

  const shell = card.parentElement;
  if (homeCard) shell.setAttribute('data-home-card-preview', '');
  const video = inlineVideo ?? document.createElement('video');
  if (!inlineVideo) {
    video.className = 'card-preview-video';
    video.loop = true;
    video.playsInline = true;
    video.preload = homeCard ? 'metadata' : 'auto';
    video.hidden = true;
    video.setAttribute('aria-hidden', 'true');
    frame.setAttribute('data-card-preview-frame', '');
    frame.append(video);
  }

  const sound = document.createElement('button');
  sound.className = 'card-preview-sound';
  sound.type = 'button';
  if (sequence && card.tabIndex < 0) sound.tabIndex = -1;
  const soundLabel = previewText(language, '미리보기 소리');
  const playSoundLabel = previewText(language, '소리와 함께 재생');
  setMuted(Boolean(inlineVideo));
  shell.append(sound);

  const listeners = new AbortController();
  const { signal } = listeners;
  const observer = new MutationObserver(() => {
    if (!video.isConnected) dispose();
  });
  let hoverPointer;
  let pointerType;
  let playback;

  function setMuted(muted) {
    video.muted = muted;
    sound.textContent = muted ? '🔇' : '🔊';
    sound.setAttribute('aria-label', soundLabel);
    sound.setAttribute('aria-pressed', String(!muted));
    sound.removeAttribute('title');
  }

  function stop() {
    if (stopActivePreview !== stop) return;
    stopActivePreview = undefined;
    observer.disconnect();
    playback = undefined;
    if (!backgroundPlayback) video.pause();
    if (sequence && video.currentTime !== 0) video.currentTime = 0;
    if (inlineVideo) {
      shell.removeAttribute('data-home-preview-playing');
    } else {
      video.hidden = true;
      if (video.currentTime !== 0) video.currentTime = 0;
    }
    setMuted(Boolean(inlineVideo));
  }

  function play(withSound) {
    setMuted(!withSound);
    const attempt = video.play();
    playback = attempt;
    void attempt.catch(error => {
      if (playback !== attempt) return;
      if (homeCard && withSound && error.name === 'NotAllowedError') {
        play(false);
        return;
      }
      stop();
      if (withSound && error.name === 'NotAllowedError') {
        sound.setAttribute('aria-label', playSoundLabel);
        sound.removeAttribute('aria-pressed');
        sound.title = playSoundLabel;
      }
    });
  }

  function start(withSound) {
    if (stopActivePreview !== stop) {
      stopActivePreview?.();
      stopActivePreview = stop;
      observer.observe(document.body, { childList: true, subtree: true });
      const poster = frame.querySelector('img');
      if (poster) video.style.objectPosition = getComputedStyle(poster).objectPosition;
    }
    if (backgroundPlayback && !video.paused) shell.setAttribute('data-home-preview-playing', '');
    if (video.muted === !withSound && !video.paused) return;
    play(withSound);
  }

  function isMouseHover(event) {
    return (!homeCard || matchMedia('(any-hover: hover)').matches) &&
      !event.sourceCapabilities?.firesTouchEvents && (!hoverPointer || hoverPointer === 'mouse');
  }

  video.addEventListener('playing', () => {
    if (stopActivePreview !== stop) return;
    if (inlineVideo) shell.setAttribute('data-home-preview-playing', '');
    else video.hidden = false;
  }, { signal });
  video.addEventListener('error', stop, { signal });
  shell.addEventListener('pointerenter', event => { hoverPointer = event.pointerType; }, { signal });
  shell.addEventListener('mouseenter', event => {
    if (!isMouseHover(event) || (homeCard && card.disabled)) return;
    start(sequence || !inlineVideo);
  }, { signal });
  shell.addEventListener('mouseleave', event => {
    if (isMouseHover(event)) stop();
  }, { signal });
  sound.addEventListener('blur', () => {
    if (homeCard && hoverPointer !== 'mouse') return;
    if (!shell.matches(':hover')) stop();
  }, { signal });
  sound.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    if (sequence && card.disabled) return;
    if (stopActivePreview === stop && !video.paused) {
      if (homeCard && video.muted) play(true);
      else setMuted(!video.muted);
    }
    else start(true);
  }, { signal });
  card.addEventListener('pointerdown', event => { pointerType = event.pointerType; }, { signal });
  card.addEventListener('click', event => {
    if (sequence) return;
    const input = event.pointerType || pointerType;
    pointerType = undefined;
    if (event.detail === 0 || (input !== 'touch' && input !== 'pen')) {
      stop();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    if (stopActivePreview === stop) stop();
    else start(homeCard && !inlineVideo);
  }, { capture: true, signal });
  if (sequence) card.addEventListener('sample-sequence-pause', stop, { signal });

  if (!inlineVideo) video.src = source;
  if (backgroundPlayback) {
    video.defaultMuted = true;
    void video.play().catch(() => {});
  }

  function dispose() {
    stop();
    listeners.abort();
    if (!inlineVideo) {
      video.removeAttribute('src');
      video.load();
      video.remove();
      frame.removeAttribute('data-card-preview-frame');
    }
    sound.remove();
    if (homeCard) shell.removeAttribute('data-home-card-preview');
  }

  return dispose;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopActivePreview?.();
});
window.addEventListener('pagehide', () => stopActivePreview?.());
