import { copyCatalog, localizeStaticPage, readSiteLanguage } from '../../site-language.mjs';
import { accessMessage, canGenerateVideo, loadVideoAccess, videoErrorMessage, videoText, waitForVideo, watchVideoAccess } from '../../video-studio.mjs';
import { academyText } from '../academy-copy.mjs';
import '../card-media.mjs';
import { tools } from '../cards.mjs';
import { aspectRatios, dubLanguages, lightStyles, toolOptions, uploadChunkBytes, uploadFormats } from '../tool-config.mjs';
import { academyVideoUrl, createAcademyAdminDialog, getAcademyVideoState } from '../video-dialogs.mjs';

const toolText = copyCatalog(`
영상 도구 · toastai Academy|Video tools · toastai Academy|動画ツール · toastai Academy|视频工具 · toastai Academy|Outils vidéo · toastai Academy
영상 도구|Video tools|動画ツール|视频工具|Outils vidéo
← 도구로 시작하기|← All tools|← ツール一覧|← 所有工具|← Tous les outils
영상과 옵션|Video and options|動画とオプション|视频和选项|Vidéo et options
결과 프리뷰|Result preview|結果プレビュー|结果预览|Aperçu du résultat
생성이 끝나면 여기에 영상이 표시됩니다.|Your generated video appears here.|生成した動画がここに表示されます。|生成的视频会显示在这里。|La vidéo générée s’affichera ici.
도구 목록에서 사용할 도구를 선택해 주세요.|Choose a tool from the list.|一覧からツールを選んでください。|请从列表中选择工具。|Choisissez un outil dans la liste.
다시 연결|Reconnect|再接続|重新连接|Se reconnecter
MP4 열기 ↗|Open MP4 ↗|MP4を開く ↗|打开 MP4 ↗|Ouvrir le MP4 ↗
가이드 영상 보기|Watch the video guide|ガイド動画を見る|观看指南视频|Voir le guide vidéo
Seedance 2.5는 영상을 다시 생성하므로 원본이나 참조 자료와 결과가 다를 수 있습니다.|Seedance 2.5 regenerates the clip, so the result may differ from the original or reference media.|Seedance 2.5 は動画を再生成するため、元の素材や参照素材と異なる場合があります。|Seedance 2.5 会重新生成视频，因此结果可能与原视频或参考素材不同。|Seedance 2.5 régénère la vidéo : le résultat peut différer de l’original ou des références.
원본이 잘리지 않도록 필요한 곳에 여백을 넣습니다.|Adds padding as needed so no part of the original is cropped.|元の映像が切れないよう、必要に応じて余白を追加します。|按需填充留白，避免裁剪原视频。|Des bandes sont ajoutées si nécessaire pour éviter tout recadrage.
음성이 들어 있는 영상을 올려 주세요.|Upload a video that contains spoken dialogue.|会話やナレーションが入った動画をアップロードしてください。|请上传含有人声对白的视频。|Importez une vidéo contenant des paroles.
입이 잘 보이는 영상과 길이가 비슷한 오디오를 사용해 주세요.|Use audio of a similar length and a video where the speaker’s mouth is visible.|口元が見える動画と、長さの近い音声を使用してください。|请使用嘴部清晰可见的视频及长度相近的音频。|Utilisez une vidéo où la bouche est visible et un audio de durée similaire.
스토리보드|Storyboard|絵コンテ|故事板|Storyboard
더빙 언어|Dubbing language|吹き替え言語|配音语言|Langue du doublage
배경 사진 올리기|Upload background image|背景画像をアップロード|上传背景图片|Importer une image de fond
빛 스타일|Lighting style|照明スタイル|灯光风格|Style d’éclairage
오디오 올리기|Upload audio|音声をアップロード|上传音频|Importer un fichier audio
골든아워|Golden hour|ゴールデンアワー|黄金时段|Heure dorée
부드러운 스튜디오 조명|Soft studio light|ソフトなスタジオ照明|柔和的影棚光|Éclairage studio doux
네온 조명|Neon light|ネオン照明|霓虹灯|Éclairage néon
누아르|Noir|ノワール|黑色电影|Film noir
자연광|Natural light|自然光|自然光|Lumière naturelle
MP4 · 최대 50 MB · 1.8–30.2초 · 24–60 FPS|MP4 · up to 50 MB · 1.8–30.2 s · 24–60 FPS|MP4 · 最大50 MB · 1.8〜30.2秒 · 24〜60 FPS|MP4 · 最大 50 MB · 1.8–30.2 秒 · 24–60 FPS|MP4 · 50 Mo max. · 1,8–30,2 s · 24–60 i/s
MP4 · 최대 50 MB · 8–30초|MP4 · up to 50 MB · 8–30 s|MP4 · 最大50 MB · 8〜30秒|MP4 · 最大 50 MB · 8–30 秒|MP4 · 50 Mo max. · 8–30 s
MP4 · 최대 50 MB · 2.4–15초|MP4 · up to 50 MB · 2.4–15 s|MP4 · 最大50 MB · 2.4〜15秒|MP4 · 最大 50 MB · 2.4–15 秒|MP4 · 50 Mo max. · 2,4–15 s
MP4 · 최대 50 MB · 최대 30초|MP4 · up to 50 MB · up to 30 s|MP4 · 最大50 MB · 30秒まで|MP4 · 最大 50 MB · 最长 30 秒|MP4 · 50 Mo max. · 30 s max.
JPG, PNG, WebP · 최대 10 MB|JPG, PNG, WebP · up to 10 MB|JPG、PNG、WebP · 最大10 MB|JPG、PNG、WebP · 最大 10 MB|JPG, PNG, WebP · 10 Mo max.
MP3, WAV · 최대 15 MB · 최대 30초|MP3, WAV · up to 15 MB · up to 30 s|MP3、WAV · 最大15 MB · 30秒まで|MP3、WAV · 最大 15 MB · 最长 30 秒|MP3, WAV · 15 Mo max. · 30 s max.
파일 확인 중…|Checking files…|ファイルを確認中…|正在检查文件…|Vérification des fichiers…
파일 업로드 중… {percent}%|Uploading files… {percent}%|アップロード中… {percent}%|正在上传文件… {percent}%|Téléversement… {percent} %
fal.ai에 요청하는 중…|Submitting to fal.ai…|fal.ai に送信中…|正在提交给 fal.ai…|Envoi à fal.ai…
파일 형식, 크기와 길이를 확인해 주세요.|Check the file format, size, and duration.|ファイル形式、サイズ、長さを確認してください。|请检查文件格式、大小和时长。|Vérifiez le format, la taille et la durée du fichier.
영상의 가로·세로는 각각 300–6,000px, 가로세로 비율은 0.4–2.5여야 합니다.|Video dimensions must be 300–6,000 px per side, with a width-to-height ratio of 0.4–2.5.|動画の各辺は300〜6,000px、縦横比は0.4〜2.5にしてください。|视频宽高需各为 300–6,000 像素，宽高比为 0.4–2.5。|Chaque côté doit mesurer de 300 à 6 000 px, avec un rapport largeur/hauteur de 0,4 à 2,5.
업로드하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.|Upload failed. Check your connection and try again.|アップロードできませんでした。接続を確認して再試行してください。|上传失败。请检查网络连接后重试。|Le téléversement a échoué. Vérifiez votre connexion et réessayez.
선택한 옵션을 확인해 주세요.|Check the selected option.|選択したオプションを確認してください。|请检查所选选项。|Vérifiez l’option sélectionnée.
영상을 생성하지 못했습니다. 영상과 옵션을 확인해 주세요.|Couldn’t generate the video. Check the clip and options.|動画を生成できませんでした。素材とオプションを確認してください。|无法生成视频。请检查视频和选项。|La génération a échoué. Vérifiez la vidéo et les options.
1분이 지났지만 아직 처리 중입니다. 완료되면 결과가 여기에 표시됩니다.|Still processing after a minute. Your result will appear here when ready.|1分経過しましたが、まだ処理中です。完了すると結果がここに表示されます。|已处理超过一分钟，完成后结果会显示在这里。|Le traitement dure plus d’une minute. Le résultat s’affichera ici dès qu’il sera prêt.
`, 'ko', (language, source) => academyText(language, videoText(language, source)));

const language = readSiteLanguage();
const translate = (source, values) => toolText(language, source, values);
localizeStaticPage(language, translate);

const slug = new URLSearchParams(location.search).get('tool');
const card = tools.find(tool => tool.guide === slug);
const option = toolOptions.get(slug);
const sourceHints = new Map([
  ['smart-shot', 'MP4 · 최대 50 MB · 1.8–30.2초 · 24–60 FPS'],
  ['dub-video', 'MP4 · 최대 50 MB · 8–30초'],
  ['relight-video', 'MP4 · 최대 50 MB · 2.4–15초'],
]);
const toolNotes = new Map([
  ['smart-shot', 'Seedance 2.5는 영상을 다시 생성하므로 원본이나 참조 자료와 결과가 다를 수 있습니다.'],
  ['resize-video', '원본이 잘리지 않도록 필요한 곳에 여백을 넣습니다.'],
  ['dub-video', '음성이 들어 있는 영상을 올려 주세요.'],
  ['lip-sync', '입이 잘 보이는 영상과 길이가 비슷한 오디오를 사용해 주세요.'],
]);

if (card && option) startTool();
else document.getElementById('unknown-tool').hidden = false;

function failure(code) {
  return Object.assign(new Error(code), { code });
}

async function request(path, options, fallback = 'upload') {
  try {
    const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(25_000), ...options });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw failure(result?.code ?? fallback);
    return result;
  } catch (error) {
    throw failure(error?.code ?? fallback);
  }
}

function jsonRequest(data) {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
}

function acceptTypes(kind) {
  const types = uploadFormats.get(kind).types;
  return [...new Set(Object.values(types)), ...Object.keys(types).map(extension => `.${extension}`)].join(',');
}

function fileType(file, kind) {
  const format = uploadFormats.get(kind);
  const extension = file?.name.split('.').pop().toLowerCase();
  if (!file || file.size < 12 || file.size > format.size || !Object.hasOwn(format.types, extension)) throw failure('file');
  return format.types[extension];
}

async function validateMedia(file, kind, { minDuration = 0, maxDuration = 30 } = {}) {
  const media = document.createElement(kind);
  const url = URL.createObjectURL(file);
  try {
    media.preload = 'metadata';
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(failure('file')), 10_000);
      media.onloadedmetadata = () => { clearTimeout(timeout); resolve(); };
      media.onerror = () => { clearTimeout(timeout); reject(failure('file')); };
      media.src = url;
    });
    if (!Number.isFinite(media.duration) || media.duration <= 0 || media.duration < minDuration || media.duration > maxDuration) throw failure('file');
    if (kind === 'video' && slug === 'smart-shot') {
      const { videoWidth, videoHeight } = media;
      if (Math.min(videoWidth, videoHeight) < 300 || Math.max(videoWidth, videoHeight) > 6000 ||
          videoWidth / videoHeight < 0.4 || videoWidth / videoHeight > 2.5) throw failure('dimensions');
    }
  } finally {
    media.onloadedmetadata = media.onerror = null;
    media.removeAttribute('src');
    media.load();
    URL.revokeObjectURL(url);
  }
}

async function upload(file, kind, type, report) {
  const path = '/.netlify/functions/academy-tool-uploads';
  const { id } = await request(path, jsonRequest({ kind, size: file.size, type }));
  for (let offset = 0; offset < file.size; offset += uploadChunkBytes) {
    const query = new URLSearchParams({ id, part: offset / uploadChunkBytes });
    const body = file.slice(offset, offset + uploadChunkBytes);
    const options = { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body };
    try {
      await request(`${path}?${query}`, options);
    } catch (error) {
      if (error.code !== 'upload') throw error;
      await request(`${path}?${query}`, options);
    }
    report(body.size);
  }
  return id;
}

function createOption(field, labelText) {
  const wrapper = document.getElementById('tool-option');
  const label = document.createElement('label');
  label.textContent = translate(labelText);
  label.htmlFor = 'tool-value';
  let control;
  if (uploadFormats.has(field)) {
    control = document.createElement('input');
    control.type = 'file';
    control.accept = acceptTypes(field);
    control.setAttribute('aria-describedby', 'reference-hint');
    const hint = document.createElement('small');
    hint.id = 'reference-hint';
    hint.textContent = translate(uploadFormats.get(field).hint);
    wrapper.append(label, control, hint);
  } else if (field === 'storyboard') {
    control = document.createElement('textarea');
    control.rows = 4;
    control.maxLength = 1500;
    wrapper.append(label, control);
  } else {
    const displayNames = new Intl.DisplayNames([language], { type: 'language' });
    const choices = field === 'ratio' ? aspectRatios.map(ratio => [ratio, ratio]) : field === 'language'
      ? Object.keys(dubLanguages).map(code => [code, displayNames.of(code)])
      : [...lightStyles].map(([code, name]) => [code, translate(name)]);
    control = document.createElement('select');
    for (const [value, text] of choices) control.add(new Option(text, value));
    wrapper.append(label, control);
  }
  control.id = 'tool-value';
  control.required = true;
  return control;
}

function startTool() {
  const get = id => document.getElementById(id);
  const form = get('tool-form');
  const source = get('source-video');
  const generate = form.querySelector('[type="submit"]');
  const fieldset = get('tool-fields');
  const login = get('academy-admin-login');
  const retryAccess = get('retry-access');
  const status = get('tool-status');
  const error = get('tool-error');
  const retryStatus = get('retry-status');
  const player = get('result-video');
  const placeholder = get('tool-placeholder');
  const openResult = get('open-result');
  const optionControl = createOption(option.field, option.label);
  let access;
  let accessRequest = 0;
  let busy = false;
  let pendingJob;
  let started;

  document.title = `${card.title} · toastai Academy`;
  get('tool-title').textContent = card.title;
  get('tool-description').textContent = translate(card.description);
  get('source-hint').textContent = translate(sourceHints.get(slug) ?? uploadFormats.get('video').hint);
  if (toolNotes.has(slug)) {
    const note = get('tool-note');
    note.textContent = translate(toolNotes.get(slug));
    note.hidden = false;
  }
  get('workspace').hidden = false;
  const tutorial = get('tool-tutorial');
  getAcademyVideoState().then(state => {
    const saved = state.cards?.find(entry => entry.id === card.id);
    if (!saved?.videoId) return;
    tutorial.querySelector('video').src = academyVideoUrl(saved.videoId, 'video');
    tutorial.hidden = false;
  }).catch(() => {});

  function renderControls() {
    get('tool-access').textContent = translate(accessMessage(access), { count: access?.remaining });
    fieldset.disabled = busy;
    generate.disabled = busy || !!pendingJob || (access?.admin !== false && !canGenerateVideo(access));
    login.hidden = busy || access?.admin !== false;
    retryAccess.hidden = busy || !(access?.error || access?.available === false);
    retryStatus.hidden = busy || !pendingJob;
  }

  async function refreshAccess() {
    const requestId = ++accessRequest;
    const current = await loadVideoAccess();
    if (requestId === accessRequest) {
      access = current;
      renderControls();
    }
    return current.admin === true;
  }

  function report(message, values) {
    if (message === '1분이 지났지만 아직 처리 중입니다. 완료되면 자동으로 재생됩니다.') {
      message = '1분이 지났지만 아직 처리 중입니다. 완료되면 결과가 여기에 표시됩니다.';
    }
    status.textContent = translate(message, values);
  }

  function showError(problem) {
    const messages = {
      file: '파일 형식, 크기와 길이를 확인해 주세요.',
      dimensions: '영상의 가로·세로는 각각 300–6,000px, 가로세로 비율은 0.4–2.5여야 합니다.',
      upload: '업로드하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.',
      option: '선택한 옵션을 확인해 주세요.',
      submit: '영상을 생성하지 못했습니다. 영상과 옵션을 확인해 주세요.',
    };
    report('');
    error.textContent = translate(Object.hasOwn(messages, problem.code) ? messages[problem.code] : videoErrorMessage(problem));
  }

  async function finish() {
    try {
      if (slug === 'replace-background') {
        const response = await fetch('/api/academy-tool-composite-background', {
          ...jsonRequest({ jobId: pendingJob }), credentials: 'same-origin', signal: AbortSignal.timeout(10_000),
        }).catch(() => null);
        if (!response?.ok) throw failure('status');
      }
      const result = await waitForVideo(pendingJob, report, started);
      pendingJob = null;
      player.src = result.url;
      openResult.href = result.url;
      placeholder.hidden = true;
      player.hidden = openResult.hidden = false;
      report('영상이 완성되었습니다.');
    } catch (problem) {
      if (problem.code === 'submit' || problem.code === 'job') pendingJob = null;
      showError(problem);
    }
  }

  createAcademyAdminDialog(translate, login, refreshAccess, () => {});
  retryAccess.addEventListener('click', refreshAccess);
  retryStatus.addEventListener('click', async () => {
    if (!pendingJob || busy) return;
    busy = true;
    error.textContent = '';
    renderControls();
    await finish();
    busy = false;
    await refreshAccess();
  });
  player.addEventListener('error', () => {
    if (!player.hidden && player.hasAttribute('src')) error.textContent = translate('영상을 재생하지 못했어요.');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (generate.disabled) return;
    if (access?.admin === false) { showError(failure('admin')); return; }
    const video = source.files[0];
    const referenceKind = uploadFormats.has(option.field) ? option.field : null;
    const reference = referenceKind ? optionControl.files[0] : null;
    busy = true;
    error.textContent = '';
    renderControls();

    try {
      const videoType = fileType(video, 'video');
      const referenceType = referenceKind ? fileType(reference, referenceKind) : null;
      const value = referenceKind ? null : optionControl.value.trim();
      if (!referenceKind && !value) throw failure('option');
      report('파일 확인 중…');
      await validateMedia(video, 'video', option);
      if (referenceKind === 'audio') await validateMedia(reference, 'audio');

      player.pause();
      player.removeAttribute('src');
      player.load();
      player.hidden = openResult.hidden = true;
      placeholder.hidden = false;

      const total = video.size + (reference?.size ?? 0);
      let transferred = 0;
      const progress = bytes => {
        transferred += bytes;
        report('파일 업로드 중… {percent}%', { percent: Math.round(100 * transferred / total) });
      };
      progress(0);
      const videoId = await upload(video, 'video', videoType, progress);
      const referenceId = referenceKind ? await upload(reference, referenceKind, referenceType, progress) : null;
      report('fal.ai에 요청하는 중…');
      const result = await request('/actions', jsonRequest({ action: 'video.tool.generate', args: {
        tool: slug, option: value, videoId, referenceId,
      } }), 'submit');
      if (!result.data?.jobId) throw failure('submit');
      pendingJob = result.data.jobId;
      started = Date.now();
      await finish();
    } catch (problem) {
      if (problem.code === 'limit') report('');
      else showError(problem);
    } finally {
      busy = false;
      await refreshAccess();
    }
  });

  renderControls();
  watchVideoAccess(refreshAccess, () => access?.admin || access?.remaining === 0);
  void refreshAccess();
}
