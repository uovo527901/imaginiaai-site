import { academyText } from './academy-copy.mjs';
import { cardCopyFields, readCardCopy } from './card-copy.mjs';
import { cardDurationSeconds, formatCardDuration } from './card-duration.mjs';
import './card-media.mjs';
import { bindCardVideoPreview } from '../card-video-preview.mjs';
import { features, inspirationCategories, inspirationPages, inspirationPageForSlot, inspirationPageSize, quickLinks, tools } from './cards.mjs';
import { guides } from './guides.mjs';
import { academyVideoUrl, createAcademyAdminDialog, createAcademyVideoDialogs, getAcademyVideoState, saveAcademyCards } from './video-dialogs.mjs';
import { localizeStaticPage, readSiteLanguage, siteLanguageUrl } from '../site-language.mjs';

const language = readSiteLanguage();
const translate = (source, values) => academyText(language, source, values);
const params = new URLSearchParams(location.search);
const inspirationViews = [{ id: 'all', title: '전체' }, ...inspirationCategories];

const iconPaths = {
  arrow: 'M7 17 17 7M7 7h10v10',
  image: 'M14 3h4m2 0h1v1m0 2v4M3 8V5a2 2 0 0 1 2-2h5m11 11v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7m0 5 5-5 4 4 2-2 7 5M16 8h.01',
  clapper: 'm3 10 17-5-1-3L2 7l1 3Zm0 0h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10Zm4-5 3 3m3-5 3 3m-6 7 4 2.5-4 2.5z',
  megaphone: 'M3 10v4a2 2 0 0 0 2 2h3l3 5h3l-2-5 8 3V5l-8 3H5a2 2 0 0 0-2 2Zm9-2v8m8-6 2 1v2l-2 1',
  resize: 'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3m5 0 8-8m-4 0h4v4m-4 4H8v-4',
  wave: 'M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4',
  layers: 'm12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5',
  sun: 'M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
  lips: 'm2 12 6-5a3 3 0 0 1 4 .5 3 3 0 0 1 4-.5l6 5-5.5 4.5a7 7 0 0 1-9 0L2 12Zm0 0c4-1 6.5 1 10 1s6-2 10-1',
  play: 'm9 6 9 6-9 6z',
};

function icon(name, className = '') {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'path');
  svg.setAttribute('class', `icon ${className}`);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', iconPaths[name]);
  svg.append(path);
  return svg;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = translate(text);
  return node;
}

function linkFor(card, className, origin, page = 1) {
  const link = element('a', className);
  const target = new URL(card.href ?? '/academy/guide/', location.href);
  if (card.guide) target.searchParams.set('topic', card.guide);
  if (origin && target.pathname === '/academy/guide/') {
    target.searchParams.set('from', origin);
    if (page > 1) target.searchParams.set('page', page);
  }
  link.href = siteLanguageUrl(target, language);
  return link;
}

function thumbnail(card, className, viewOnly = false) {
  const frame = element('div', className);
  const image = element('img');
  if (viewOnly) {
    frame.setAttribute('data-academy-card-media', '');
    image.draggable = false;
  }
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  if (card.position) image.style.objectPosition = card.position;
  image.addEventListener('error', () => { image.hidden = true; });
  image.src = card.image;
  frame.append(image);
  return frame;
}

function cardBody(card, className) {
  const body = element('div', className);
  const title = element('h3');
  const description = element('p');
  title.textContent = card.title;
  description.textContent = card.description;
  body.append(title, description);
  return body;
}

function toolIcon(tool) {
  const mark = element('span', `tool-icon tone-${tool.tone}`);
  mark.append(icon(tool.icon));
  return mark;
}

function duration(minutes) {
  return translate('{number}분', { number: minutes });
}

function lessonTrigger(card, className, origin, dialogs, page) {
  const trigger = card.videoId ? element('button', `${className} video-card-trigger`) : linkFor(card, className, origin, page);
  trigger.dataset.showcaseWork = card.id;
  if (card.videoId) {
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', () => dialogs.play(card));
  }
  return trigger;
}

function videoThumbnail(card, className, playable = true) {
  if (!card.videoId) return thumbnail(card, className, true);
  const frame = thumbnail({ image: academyVideoUrl(card.videoId, 'poster') }, `${className} video-card-image ${card.ratio === '9:16' ? 'portrait' : 'landscape'}`, true);
  if (!playable) return frame;
  const play = element('span', 'video-play-mark');
  play.setAttribute('aria-hidden', 'true');
  play.append(icon('play'));
  frame.append(play);
  return frame;
}

function appendManagedCard(grid, trigger, card, isAdmin, dialogs, disabled = false) {
  const videoUrl = card.videoId ? academyVideoUrl(card.videoId, 'video') : card.videoUrl;
  let cardContent = trigger;
  if (videoUrl) {
    cardContent = element('div', 'card-preview-shell');
    cardContent.append(trigger);
    bindCardVideoPreview(trigger, trigger.querySelector('[data-academy-card-media]'), videoUrl, language);
  }
  if (!isAdmin) {
    grid.append(cardContent);
    return;
  }
  const wrapper = element('div', 'managed-card');
  wrapper.dataset.cardId = card.id;
  const actions = element('div', 'video-card-actions');
  for (const [label, uploading] of [['영상 올리기', true], ['수정', false]]) {
    const button = element('button', `video-action${uploading ? ' upload' : ''}`, label);
    button.type = 'button';
    button.disabled = disabled;
    button.setAttribute('aria-label', `${translate(label)}: ${card.title}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => dialogs.edit(card, uploading));
    actions.append(button);
  }
  wrapper.append(cardContent, actions);
  grid.append(wrapper);
}

function renderHome() {
  const quick = document.getElementById('quick-links');
  const featureGrid = document.getElementById('feature-grid');
  const toolGrid = document.getElementById('tool-grid');

  for (const card of quickLinks) {
    const link = linkFor(card, 'quick-link');
    link.append(icon(card.icon), element('span', '', card.title), icon('arrow', 'quick-arrow'));
    quick.append(link);
  }

  let overrides = new Map();
  const drafts = new Map();
  let isAdmin = false;
  let savingAll = false;
  let revision = 0;
  let stateRequest = 0;
  let renderInspirationPage;
  let requestedWork = params.get('work');
  const galleryWide = matchMedia('(min-width: 62rem)');
  const galleryMedium = matchMedia('(min-width: 34rem)');
  const galleryLayout = () => galleryWide.matches ? 'wide' : galleryMedium.matches ? 'medium' : 'narrow';
  for (const breakpoint of [galleryWide, galleryMedium]) {
    breakpoint.addEventListener('change', () => renderInspirationPage?.(galleryLayout()));
  }
  const adminLogin = document.getElementById('academy-admin-login');
  const saveBar = document.getElementById('academy-save-bar');
  const saveAll = document.getElementById('academy-save-all');
  const saveStatus = document.getElementById('academy-save-status');
  const translationStatus = document.getElementById('academy-translation-status');
  const header = document.querySelector('.academy-bar');
  const measureHeader = () => saveBar.style.setProperty('--academy-header-height', `${header.offsetHeight}px`);
  measureHeader();
  new ResizeObserver(measureHeader).observe(header);
  createAcademyAdminDialog(translate, adminLogin, refresh, () => featureGrid.querySelector('.video-action')?.focus());
  const dialogs = createAcademyVideoDialogs(translate, {
    canEdit: () => isAdmin && !savingAll,
    getDraft: (id) => drafts.get(id),
    onStage(draft) {
      drafts.set(draft.cardId, draft);
      updateSaveBar();
    },
    onSave(card, created) {
      revision += 1;
      if (drafts.delete(card.id)) updateSaveBar();
      overrides.set(card.id, card);
      const currentCategory = new URLSearchParams(location.search).get('category');
      const switchedCategory = inspirationCategories.some(({ id }) => id === currentCategory) && currentCategory !== card.category;
      const highlightCategory = card.id.startsWith('inspiration-') && switchedCategory ? card.category : null;
      renderCards(highlightCategory, card.inspirationSlot ? inspirationPageForSlot(card.inspirationSlot) : null);
      const button = document.querySelector(`[data-card-id="${CSS.escape(card.id)}"] .video-action`);
      if (created) document.getElementById('inspirations').scrollIntoView({ block: 'start' });
      button?.focus({ preventScroll: created });
      if (created) refresh();
    },
    onUnauthorized,
  });

  function updateSaveBar(message = '', failed = false) {
    saveBar.hidden = !isAdmin && !failed;
    saveAll.hidden = !isAdmin;
    saveAll.disabled = savingAll;
    if (drafts.size) window.addEventListener('beforeunload', confirmUnsaved);
    else window.removeEventListener('beforeunload', confirmUnsaved);
    saveStatus.toggleAttribute('data-error', failed);
    saveStatus.textContent = message ? translate(message) : isAdmin && drafts.size
      ? translate('저장 대기 중인 카드: {number}개', { number: drafts.size }) : '';
  }

  function confirmUnsaved(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  function onUnauthorized() {
    revision += 1;
    isAdmin = false;
    adminLogin.hidden = false;
    updateSaveBar();
    renderCards();
  }

  saveAll.addEventListener('click', async () => {
    if (!isAdmin || savingAll) return;
    savingAll = true;
    setCardActionsDisabled();
    updateSaveBar('저장 중…');
    let failure;
    try {
      const cards = await saveAcademyCards([...drafts.values()]);
      revision += 1;
      overrides = new Map(cards.map((card) => [card.id, card]));
      drafts.clear();
      renderCards();
    } catch (problem) {
      failure = problem.message;
      if (problem.message === 'admin-required') onUnauthorized();
    } finally {
      savingAll = false;
      setCardActionsDisabled();
      updateSaveBar(failure === 'translation-unavailable' ? 'DeepL 번역을 완료하지 못했어요. 잠시 후 다시 저장해 주세요.' :
        failure ? '저장에 실패했습니다. 다시 시도해 주세요.' : '저장되었습니다!', Boolean(failure));
      if (!failure && [...overrides.values()].some(({ translations }) => translations.pending)) {
        saveStatus.append(' ', translate('아직 생성되지 않은 번역은 DeepL 연결 후 적용됩니다.'));
      }
    }
  });

  function setCardActionsDisabled() {
    for (const button of document.querySelectorAll('.video-card-actions button, .inspiration-add')) button.disabled = savingAll;
  }

  function renderCards(categoryToShow = null, pageToShow = null) {
    const merge = (card) => {
      const saved = overrides.get(card.id);
      return { ...card, ...saved, ...readCardCopy(card, language, saved?.translations), ratio: saved?.ratio ?? card.ratio,
        durationSeconds: cardDurationSeconds({ ...card, ...saved }), sourceCopy: readCardCopy(card, 'ko', saved?.translations) };
    };
    const featureCards = features.map(merge);
    const toolCards = tools.map(merge);
    featureGrid.replaceChildren();
    toolGrid.replaceChildren();

    for (const card of featureCards) {
      const trigger = lessonTrigger(card, 'feature-card', 'whats-new', dialogs);
      const image = videoThumbnail(card, 'feature-image');
      const label = element('span', 'feature-label', card.label);
      label.lang = 'en';
      image.append(label);
      if (card.durationSeconds != null) image.append(element('span', 'inspiration-time', formatCardDuration(card.durationSeconds)));
      trigger.append(image, cardBody(card, 'feature-body'));
      if (!card.videoId) trigger.append(icon('arrow', 'feature-arrow'));
      appendManagedCard(featureGrid, trigger, card, isAdmin, dialogs);
    }

    for (const card of toolCards) {
      const target = `/academy/tools/?tool=${encodeURIComponent(card.guide)}`;
      const trigger = linkFor({ href: target }, card.videoId ? 'tool-card video-card-trigger' : 'tool-card');
      const body = cardBody(card, card.videoId ? 'feature-body' : 'tool-body');
      if (card.videoId) {
        const image = videoThumbnail(card, 'feature-image', false);
        image.append(element('span', 'inspiration-time', formatCardDuration(card.durationSeconds)));
        trigger.append(image, body);
      } else {
        if (card.durationSeconds != null) body.append(element('span', 'tool-duration', formatCardDuration(card.durationSeconds)));
        trigger.append(toolIcon(card), body);
      }
      trigger.append(icon('arrow', 'tool-arrow'));
      appendManagedCard(toolGrid, trigger, card, isAdmin, dialogs);
    }

    const addedCards = [...overrides.values()].filter((card) => card.inspirationSlot != null).map(merge);
    const localizedPages = inspirationPages.map((page) => page.map(merge));
    const requestedPage = requestedWork ? localizedPages.findIndex((page) => page.some(({ id }) => id === requestedWork)) : -1;
    const requestedBuiltIn = localizedPages[requestedPage]?.find(({ id }) => id === requestedWork);
    const requestedAdded = requestedWork && addedCards.find(({ id }) => id === requestedWork);
    if (requestedBuiltIn) {
      categoryToShow = requestedBuiltIn.category;
      pageToShow = requestedPage + 1;
    } else if (requestedAdded) {
      categoryToShow = 'all';
      pageToShow = inspirationPageForSlot(requestedAdded.inspirationSlot);
    }
    translationStatus.hidden = language === 'ko' || ![...featureCards, ...toolCards, ...localizedPages.flat(), ...addedCards].some((card) =>
      cardCopyFields.some((field) => !card.translations?.[language]?.[field] && card[field] === card.sourceCopy[field] && /\p{Script=Hangul}/u.test(card[field])));
    renderInspirationPage = renderInspirations(localizedPages, addedCards, isAdmin, dialogs,
      categoryToShow, pageToShow, galleryLayout(), () => savingAll);
    if (requestedWork) {
      const trigger = document.querySelector(`[data-showcase-work="${CSS.escape(requestedWork)}"]`);
      if (trigger) {
        requestedWork = null;
        trigger.focus({ preventScroll: true });
        trigger.scrollIntoView({ block: 'center' });
        if (trigger.matches('button')) trigger.click();
      }
    }
    setCardActionsDisabled();
  }

  async function refresh() {
    const requestId = ++stateRequest;
    const currentRevision = revision;
    try {
      const state = await getAcademyVideoState();
      if (requestId !== stateRequest || currentRevision !== revision) return isAdmin;
      const authChanged = (state.isAdmin === true) !== isAdmin;
      const cardsChanged = Array.isArray(state.cards) && (state.cards.length !== overrides.size ||
        state.cards.some((card) => JSON.stringify(card) !== JSON.stringify(overrides.get(card.id))));
      isAdmin = state.isAdmin === true;
      adminLogin.hidden = isAdmin;
      if (authChanged) updateSaveBar();
      if (cardsChanged) overrides = new Map(state.cards.map((card) => [card.id, card]));
      if (authChanged || cardsChanged || !renderInspirationPage) renderCards();
    } catch {
      if (requestId !== stateRequest || currentRevision !== revision) return isAdmin;
      if (isAdmin) onUnauthorized();
      else {
        adminLogin.hidden = false;
        if (!renderInspirationPage) renderCards();
      }
    }
    return isAdmin;
  }

  refresh();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('pageshow', (event) => { if (event.persisted) refresh(); });
  window.setInterval(() => { if (isAdmin && !document.hidden) refresh(); }, 60000);
}

function readInspirationPage(search) {
  const page = Number(search.get('page'));
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

function inspirationHighlights(cards) {
  const limit = 6;
  const landscapes = cards.filter((card) => card.ratio !== '9:16');
  const featured = new Set(landscapes.filter(({ videoId }) => videoId).slice(0, limit));
  const byCategory = inspirationCategories.map(({ id }) =>
    landscapes.filter((card) => card.category === id && !featured.has(card)));
  while (featured.size < limit && byCategory.some((queue) => queue.length)) {
    for (const queue of byCategory) {
      if (featured.size < limit && queue.length) featured.add(queue.shift());
    }
  }
  return cards.filter((card) => card.ratio === '9:16' || featured.has(card));
}

function inspirationBands(cards, layout) {
  const landscapes = cards.filter((card) => card.ratio !== '9:16');
  const portraits = cards.filter((card) => card.ratio === '9:16');

  if (layout === 'narrow') {
    const bands = landscapes.map((card) => [card]);
    if (portraits.length % 2 && bands.length) bands.at(-1).push(portraits.pop());
    for (let index = 1; portraits.length; index += 2) bands.splice(index, 0, portraits.splice(0, 2));
    return bands;
  }

  const landscapeCapacity = layout === 'wide' ? 2 : 1;
  const portraitCapacity = layout === 'wide' && !landscapes.length ? 4 : 2;
  const bandCount = Math.max(Math.ceil(landscapes.length / landscapeCapacity), Math.ceil(portraits.length / portraitCapacity));
  return Array.from({ length: bandCount }, (_, index) => {
    const remaining = bandCount - index;
    const wide = landscapes.splice(0, Math.ceil(landscapes.length / remaining));
    const tall = portraits.splice(0, Math.ceil(portraits.length / remaining));
    return Array.from({ length: Math.max(wide.length, tall.length) }, (_, slot) => [wide[slot], tall[slot]])
      .flat().filter(Boolean);
  });
}

function renderInspirations(basePages, addedCards, isAdmin, dialogs, categoryToShow, pageToShow, layout, isSaving) {
  const tablist = document.getElementById('category-tabs');
  const panels = document.getElementById('inspiration-panels');
  const pagination = document.getElementById('inspiration-pagination');
  const search = new URLSearchParams(location.search);
  let activeView;
  let currentPage = readInspirationPage(search);
  const extraPages = new Map();
  for (const card of addedCards.sort((first, second) => first.inspirationSlot - second.inspirationSlot)) {
    const number = inspirationPageForSlot(card.inspirationSlot);
    if (!extraPages.has(number)) extraPages.set(number, []);
    extraPages.get(number).push(card);
  }
  const lastPage = inspirationPageForSlot(addedCards.at(-1)?.inspirationSlot ?? 0);
  tablist.replaceChildren();
  panels.replaceChildren();
  pagination.replaceChildren();
  const views = inspirationViews.map(({ id, title }) => {
    const tab = element('button', 'category-tab', title);
    const panel = element('div', 'inspiration-panel');
    tab.type = 'button';
    tab.id = `tab-${id}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `panel-${id}`);
    panel.id = `panel-${id}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = -1;
    tablist.append(tab);
    panels.append(panel);
    const matching = (cards) => id === 'all' ? cards : cards.filter((card) => card.category === id);
    const pages = basePages.map((cards, index) => ({ number: index + 1, cards: id === 'all' ? inspirationHighlights(cards) : matching(cards) }));
    for (const [number, cards] of extraPages) {
      const visible = matching(cards);
      if (visible.length) pages.push({ number, cards: visible });
    }
    return { id, tab, panel, pages };
  });

  function goToPage(page) {
    if (page === currentPage) return;
    currentPage = page;
    activate(activeView, true);
    activeView.panel.focus({ preventScroll: true });
    document.getElementById('inspirations').scrollIntoView({ block: 'start' });
  }

  function renderPagination({ pages }) {
    const draft = currentPage > pages.length;
    const count = pages.length + Number(draft);
    function pageButton(label, page, disabled = false) {
      const button = element('button', 'inspiration-page', label);
      button.type = 'button';
      button.disabled = disabled;
      button.addEventListener('click', () => goToPage(page));
      return button;
    }
    const numbers = Array.from({ length: count }, (_, index) => {
      const page = index + 1;
      const button = pageButton(String(page), page);
      button.setAttribute('aria-label', translate('{number}페이지', { number: page }));
      if (page === currentPage) button.setAttribute('aria-current', 'page');
      return button;
    });
    pagination.replaceChildren(pageButton('이전', currentPage - 1, currentPage === 1), ...numbers,
      pageButton('다음', currentPage + 1, draft || (!isAdmin && currentPage === count)));
  }

  function renderPage({ id, panel, pages }) {
    const page = pages[currentPage - 1];
    const matching = page?.cards ?? [];
    function tileFor(card) {
      const orientation = card.ratio === '9:16' ? 'portrait' : 'landscape';
      const tile = element('article', `inspiration-tile inspiration-tile-${orientation}`);
      const trigger = lessonTrigger(card, 'inspiration-card', id, dialogs, currentPage);
      const image = videoThumbnail(card, `inspiration-image ${orientation}`);
      const time = element('span', 'inspiration-time');
      time.append(icon('play'), formatCardDuration(card.durationSeconds));
      image.append(element('span', 'inspiration-ratio', card.ratio), time);
      trigger.append(image, cardBody(card, 'inspiration-body'));
      appendManagedCard(tile, trigger, card, isAdmin, dialogs, isSaving());
      return tile;
    }

    const grids = inspirationBands(matching, layout).map((band) => {
      const grid = element('div', `inspiration-grid${layout === 'narrow' ? ' inspiration-grid-narrow' : ''}`);
      const tracks = band.map((card) => card.ratio === '9:16' ? 'var(--inspiration-portrait-track)' : 'var(--inspiration-landscape-track)');
      grid.style.setProperty('--inspiration-tracks', tracks.join(' '));
      grid.append(...band.map(tileFor));
      return grid;
    });
    panel.replaceChildren(...grids);
    if (!matching.length) {
      panel.append(element('p', 'empty-state', page ? '이 페이지에는 선택한 카테고리의 카드가 없어요.' : '새 카드를 올려 이 페이지를 채워 보세요.'));
    }
    const fullPage = page && extraPages.get(page.number);
    if (isAdmin && (!page || (fullPage && (page.number === lastPage || fullPage.length < inspirationPageSize)))) {
      const add = element('button', 'video-action upload inspiration-add', '새 카드 올리기');
      add.type = 'button';
      add.disabled = isSaving();
      add.setAttribute('aria-haspopup', 'dialog');
      add.addEventListener('click', () => dialogs.edit({ category: id === 'all' ? 'marketing' : id }, true, page?.number ?? lastPage + 1));
      panel.append(add);
    }
  }

  function activate(view, updateUrl = false, allowDraft = view === activeView) {
    const maxPage = view.pages.length + Number(isAdmin && allowDraft);
    currentPage = Math.min(currentPage, maxPage);
    activeView = view;
    for (const item of views) {
      const selected = item === view;
      item.tab.setAttribute('aria-selected', selected);
      item.tab.tabIndex = selected ? 0 : -1;
      item.panel.hidden = !selected;
      if (!selected) item.panel.replaceChildren();
    }
    renderPage(view);
    renderPagination(view);
    if (updateUrl) {
      const url = new URL(location.href);
      if (view.id === 'all') url.searchParams.delete('category');
      else url.searchParams.set('category', view.id);
      if (currentPage === 1) url.searchParams.delete('page');
      else url.searchParams.set('page', currentPage);
      history.replaceState(history.state, '', url);
    }
  }

  for (const [index, view] of views.entries()) {
    view.tab.addEventListener('click', () => { if (view !== activeView) activate(view, true); });
    view.tab.addEventListener('keydown', (event) => {
      const last = views.length - 1;
      const next = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last }[event.key];
      if (!Number.isInteger(next) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (views[next] !== activeView) activate(views[next], true);
      views[next].tab.focus();
    });
  }

  const selected = categoryToShow ?? search.get('category');
  const selectedView = views.find(({ id }) => id === selected) ?? views[0];
  const savedPage = selectedView.pages.findIndex(({ number }) => number === pageToShow) + 1;
  if (savedPage) currentPage = savedPage;
  activate(selectedView, Boolean(categoryToShow || savedPage), currentPage === selectedView.pages.length + 1);
  return (nextLayout) => {
    if (nextLayout === layout) return;
    layout = nextLayout;
    renderPage(activeView);
  };
}

function renderGuide(article) {
  const topic = params.get('topic');
  const origin = params.get('from');
  const view = inspirationViews.find(({ id }) => id === origin);
  let back = '/academy/';
  if (view) {
    const filters = new URLSearchParams();
    if (view.id !== 'all') filters.set('category', view.id);
    const page = readInspirationPage(params);
    if (page > 1) filters.set('page', page);
    back += `${filters.size ? `?${filters}` : ''}#inspirations`;
  } else if (origin === 'whats-new' || origin === 'tools') back += `#${origin}`;
  document.getElementById('guide-back').href = siteLanguageUrl(back, language);

  const tool = tools.find((card) => card.guide === topic);
  const feature = features.find((item) => item.guide === topic);
  const card = (origin === 'whats-new' ? feature : tool) ?? quickLinks.find((item) => item.guide === topic) ?? feature ??
    inspirationCategories.flatMap(({ cards }) => cards).find((item) => item.guide === topic);
  const guide = Object.hasOwn(guides, topic) ? guides[topic] : null;
  if (!guide || !card) {
    article.className = 'empty-state';
    article.append(element('h1', '', '가이드를 찾을 수 없어요.'), element('p', '', '아카데미에서 다른 강의를 골라 보세요.'));
    return;
  }

  document.title = `${translate(card.title)} · toastai Academy`;
  const header = element('header', 'guide-header');
  const heading = element('div', 'guide-heading');
  const type = element('p', 'kicker', tool ? '도구 가이드' : '영상 강의');
  type.append(' / ', duration(guide.minutes));
  if (tool) heading.append(toolIcon(tool));
  heading.append(type, element('h1', '', card.title));
  const intro = element('p', 'guide-intro', guide.intro);
  intro.lang = 'ko';
  heading.append(intro);
  header.append(heading);
  if (guide.image) header.append(thumbnail(guide, 'guide-image'));

  const content = element('div', 'guide-content');
  const steps = element('section', 'guide-steps');
  const list = element('ol');
  list.lang = 'ko';
  for (const step of guide.steps) list.append(element('li', '', step));
  steps.append(element('h2', '', '어떻게 하나요?'), list);

  const practice = element('aside', 'guide-practice');
  const exercise = element('p', '', guide.practice);
  exercise.lang = 'ko';
  practice.append(element('h2', '', '직접 해 보기'), exercise);
  if (guide.next) {
    const link = linkFor({ href: guide.next }, 'next-link');
    link.append(element('span', '', guide.nextLabel), icon('arrow'));
    practice.append(link);
  }
  content.append(steps, practice);
  article.append(header, content);
}

const guide = document.getElementById('guide');
if (!guide && /^#(?:lesson-[1-7]|curriculum|certificate)$/.test(location.hash)) {
  location.replace(`/academy/lessons/${location.search}${location.hash}`);
} else {
  localizeStaticPage(language, translate);
  if (guide) renderGuide(guide);
  else renderHome();
}
