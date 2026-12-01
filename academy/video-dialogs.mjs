import { academyCards, inspirationCategories } from './cards.mjs';
import { isKoreanCardCopy } from './card-copy.mjs';
import { cardDurationPresets, cardDurationSeconds, formatCardDuration } from './card-duration.mjs';
import { maxPosterBytes, maxVideoBytes, mediaPath, videoChunkBytes, videoTypes } from './video-config.mjs';

const api = '/.netlify/functions/academy-videos';

export function academyVideoUrl(id, resource) {
  return `${mediaPath}${encodeURIComponent(id)}/${resource}`;
}

async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'storage-error');
  return data;
}

export function getAcademyVideoState() {
  return request(api, { cache: 'no-store' });
}

function post(data, url = api) {
  return request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}

export async function saveAcademyCards(edits) {
  const { cards } = await post({ action: 'save-all', cards: edits });
  const ids = new Set(Array.isArray(cards) ? cards.map((card) => card?.id) : []);
  if (academyCards.some(({ id }) => !ids.has(id)) || edits.some(({ cardId }) => !ids.has(cardId))) {
    throw new Error('storage-error');
  }
  return cards;
}

async function put(uploadId, part, body) {
  const query = new URLSearchParams({ upload: uploadId, part });
  const options = { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body };
  try {
    await request(`${api}?${query}`, options);
  } catch (error) {
    if (['admin-required', 'invalid-upload'].includes(error.message)) throw error;
    await request(`${api}?${query}`, options);
  }
}

function frameReady(video) {
  return new Promise((resolve, reject) => {
    function settle(error) {
      clearTimeout(timeout);
      video.removeEventListener('loadeddata', loaded);
      video.removeEventListener('error', failed);
      if (error) reject(error);
      else resolve();
    }
    const loaded = () => settle();
    const failed = () => settle(new Error('unsupported-video'));
    const timeout = setTimeout(failed, 15000);
    video.addEventListener('loadeddata', loaded);
    video.addEventListener('error', failed);
  });
}

async function inspectVideo(file) {
  const extension = file.name.split('.').at(-1).toLowerCase();
  const type = Object.values(videoTypes).includes(file.type) ? file.type : (Object.hasOwn(videoTypes, extension) ? videoTypes[extension] : null);
  if (!type || file.size < 12) throw new Error('unsupported-video');
  if (file.size > maxVideoBytes) throw new Error('file-too-large');

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const objectUrl = URL.createObjectURL(file);
  try {
    const ready = frameReady(video);
    video.src = objectUrl;
    await ready;
    if (!video.videoWidth || !video.videoHeight) throw new Error('unsupported-video');
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const poster = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!poster || poster.size > maxPosterBytes) throw new Error('unsupported-video');
    return { type, poster, ratio: video.videoWidth < video.videoHeight ? '9:16' : '16:9' };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export function createAcademyAdminDialog(translate, opener, verifySession, onClose) {
  const dialog = document.getElementById('academy-admin-dialog');
  const form = dialog.querySelector('form');
  const password = form.elements.password;
  const error = dialog.querySelector('[role="alert"]');
  const close = dialog.querySelector('[data-close]');
  const submit = dialog.querySelector('[type="submit"]');

  opener.addEventListener('click', () => {
    error.textContent = '';
    dialog.showModal();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', (event) => { if (submit.disabled) event.preventDefault(); });
  dialog.addEventListener('close', () => form.reset());
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = close.disabled = password.disabled = true;
    error.textContent = '';
    try {
      const result = await post({ action: 'admin.login', args: { password: password.value } }, '/.netlify/functions/actions');
      if (result.ok !== true || !(await verifySession())) throw new Error('admin-session');
      dialog.close();
      onClose();
    } catch (problem) {
      const message = problem.message === '비밀번호가 틀렸어요.' ? problem.message : '관리자 로그인을 확인하지 못했어요. 다시 시도해 주세요.';
      error.textContent = translate(message);
    } finally {
      password.value = '';
      submit.disabled = close.disabled = password.disabled = false;
      if (dialog.open) password.focus();
    }
  });
}

export function createAcademyVideoDialogs(translate, { canEdit, getDraft, onStage, onSave, onUnauthorized }) {
  const editor = document.getElementById('academy-video-editor');
  const form = editor.querySelector('form');
  const { file, title, description, category } = form.elements;
  const durationField = form.querySelector('.video-duration');
  const durationOptions = durationField.querySelector('.video-duration-options');
  const currentDuration = durationField.querySelector('.video-current-duration');
  const fileField = file.closest('label');
  const editorTitle = editor.querySelector('h2');
  const status = editor.querySelector('[role="status"]');
  const error = editor.querySelector('[role="alert"]');
  const progress = editor.querySelector('progress');
  const save = editor.querySelector('[type="submit"]:not([data-stage])');
  const stage = editor.querySelector('[data-stage]');
  const cancel = editor.querySelector('[data-close]');
  const player = document.getElementById('academy-video-player');
  const video = player.querySelector('video');
  const playbackError = player.querySelector('[role="alert"]');
  let activeCard;
  let inspirationPage;
  let stagedUpload;
  let durationSeconds;
  let busy = false;
  let upload;

  const durationButtons = cardDurationPresets.map((seconds) => {
    const button = document.createElement('button');
    const label = seconds < 60 ? translate('{number}초', { number: seconds }) : translate('{number}분', { number: seconds / 60 });
    const selected = document.createElement('span');
    button.type = 'button';
    button.className = 'video-action';
    selected.className = 'video-duration-selected';
    selected.setAttribute('aria-hidden', 'true');
    selected.textContent = translate('선택됨');
    button.append(label, selected);
    button.addEventListener('click', () => selectDuration(seconds));
    durationOptions.append(button);
    return { seconds, button, selected };
  });

  function selectDuration(seconds) {
    durationSeconds = seconds;
    for (const option of durationButtons) {
      const selected = option.seconds === seconds;
      option.button.setAttribute('aria-pressed', String(selected));
      option.selected.hidden = !selected;
    }
    currentDuration.hidden = seconds == null || cardDurationPresets.includes(seconds);
    currentDuration.textContent = currentDuration.hidden ? '' : translate('현재 시간: {duration}', { duration: formatCardDuration(seconds) });
  }

  const controls = [file, title, durationField, description, category, save, stage, cancel];
  for (const item of inspirationCategories) category.add(new Option(translate(item.title), item.id));
  cancel.addEventListener('click', () => editor.close());
  editor.addEventListener('cancel', (event) => { if (busy) event.preventDefault(); });
  file.addEventListener('change', () => { upload = null; file.required = !stagedUpload; error.textContent = ''; });
  player.querySelector('[data-close]').addEventListener('click', () => player.close());
  player.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
  });
  video.addEventListener('error', () => {
    if (player.open) playbackError.hidden = false;
  });

  const errors = {
    'admin-required': '관리자 세션이 끝났어요. 아카데미에서 다시 로그인해 주세요.',
    'unsupported-video': '이 영상은 읽을 수 없어요. H.264 MP4 또는 WebM 파일을 선택해 주세요.',
    'file-too-large': '영상은 500MB 이하로 올려 주세요.',
    'invalid-upload': '파일을 확인해 주세요. MP4 또는 WebM 형식만 올릴 수 있어요.',
    'invalid-card': '제목, 설명, 시간과 카테고리를 확인해 주세요.',
    'korean-copy-required': '제목과 설명은 한국어 원문으로 입력해 주세요.',
    'translation-unavailable': 'DeepL 번역을 완료하지 못했어요. 잠시 후 다시 저장해 주세요.',
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !canEdit()) return;
    const staging = event.submitter === stage;
    const selected = fileField.hidden ? null : file.files[0];
    const payload = {
      cardId: activeCard.id, title: title.value, durationSeconds,
      description: description.value, category: category.value,
    };
    if (inspirationPage) payload.inspirationPage = inspirationPage;
    if (stagedUpload) payload.uploadId = stagedUpload;
    if (!payload.title.trim() || !payload.description.trim()) {
      error.textContent = translate(errors['invalid-card']);
      return;
    }
    if (![payload.title, payload.description].every(isKoreanCardCopy)) {
      error.textContent = translate(errors['korean-copy-required']);
      return;
    }
    busy = true;
    for (const field of controls) field.disabled = true;
    error.textContent = '';
    try {
      if (selected) {
        if (!upload) {
          status.textContent = translate('영상을 확인하는 중…');
          const { type, poster, ratio } = await inspectVideo(selected);
          const { uploadId, cardId } = await post({ action: 'start', cardId: payload.cardId, newCard: Boolean(inspirationPage),
            size: selected.size, type, ratio, posterSize: poster.size });
          upload = { uploadId, cardId, poster, offset: 0, posterUploaded: false };
        }
        status.textContent = translate('영상을 올리는 중…');
        progress.hidden = false;
        progress.max = selected.size;
        progress.value = upload.offset;
        while (upload.offset < selected.size) {
          const end = Math.min(selected.size, upload.offset + videoChunkBytes);
          await put(upload.uploadId, upload.offset / videoChunkBytes, selected.slice(upload.offset, end));
          upload.offset = end;
          progress.value = end;
        }
        if (!upload.posterUploaded) {
          await put(upload.uploadId, 'poster', upload.poster);
          upload.posterUploaded = true;
        }
        payload.uploadId = upload.uploadId;
        if (inspirationPage) payload.cardId = upload.cardId;
      }
      if (staging) {
        editor.close();
        onStage(payload);
        return;
      }
      status.textContent = translate('저장 중…');
      const { card } = await post({ action: 'save', ...payload });
      editor.close();
      onSave(card, Boolean(inspirationPage));
    } catch (problem) {
      error.textContent = translate(errors[problem.message] ?? '저장하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.');
      if (problem.message === 'admin-required') onUnauthorized();
    } finally {
      busy = false;
      for (const field of controls) field.disabled = false;
      progress.hidden = true;
      status.textContent = '';
    }
  });

  return {
    edit(card, uploading, newPage = null) {
      if (!canEdit()) return;
      activeCard = card;
      inspirationPage = newPage;
      const draft = getDraft(card.id);
      stagedUpload = draft?.uploadId;
      upload = null;
      form.reset();
      editorTitle.textContent = translate(newPage ? '새 카드 올리기' : uploading ? '영상 올리기' : '카드 수정');
      fileField.hidden = !uploading;
      file.required = uploading && !stagedUpload;
      title.value = draft?.title ?? card.sourceCopy?.title ?? '';
      description.value = draft?.description ?? card.sourceCopy?.description ?? '';
      selectDuration(draft?.durationSeconds ?? cardDurationSeconds(card) ?? (uploading ? 10 : null));
      category.value = draft?.category ?? card.category ?? 'marketing';
      error.textContent = '';
      editor.showModal();
    },
    play(card) {
      player.querySelector('h2').textContent = card.title;
      player.querySelector('.video-description').textContent = card.description;
      playbackError.hidden = true;
      video.classList.toggle('portrait', card.ratio === '9:16');
      video.poster = academyVideoUrl(card.videoId, 'poster');
      video.src = academyVideoUrl(card.videoId, 'video');
      player.showModal();
      video.play().catch(() => {});
    },
  };
}
