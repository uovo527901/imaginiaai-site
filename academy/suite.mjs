import { academyText } from './academy-copy.mjs';
import { features, inspirationCategories, quickLinks, tools } from './cards.mjs';
import { guides } from './guides.mjs';
import { localizeStaticPage, readSiteLanguage, siteLanguageUrl } from '../site-language.mjs';

const language = readSiteLanguage();
const translate = (source, values) => academyText(language, source, values);
const params = new URLSearchParams(location.search);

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

function linkFor(card, className, origin) {
  const link = element('a', className);
  const target = new URL(card.href ?? '/academy/guide/', location.href);
  if (card.guide) target.searchParams.set('topic', card.guide);
  if (origin && target.pathname === '/academy/guide/') target.searchParams.set('from', origin);
  link.href = siteLanguageUrl(target, language);
  return link;
}

function thumbnail(card, className) {
  const frame = element('div', className);
  const image = element('img');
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
  body.append(element('h3', '', card.title), element('p', '', card.description));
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

function renderHome() {
  const quick = document.getElementById('quick-links');
  const featureGrid = document.getElementById('feature-grid');
  const toolGrid = document.getElementById('tool-grid');

  for (const card of quickLinks) {
    const link = linkFor(card, 'quick-link');
    link.append(icon(card.icon), element('span', '', card.title), icon('arrow', 'quick-arrow'));
    quick.append(link);
  }

  for (const card of features) {
    const link = linkFor(card, 'feature-card', 'whats-new');
    const image = thumbnail(card, 'feature-image');
    const label = element('span', 'feature-label', card.label);
    label.lang = 'en';
    image.append(label);
    link.append(image, cardBody(card, 'feature-body'), icon('arrow', 'feature-arrow'));
    featureGrid.append(link);
  }

  for (const tool of tools) {
    const link = linkFor(tool, 'tool-card', 'tools');
    link.append(toolIcon(tool), cardBody(tool, 'tool-body'), icon('arrow', 'tool-arrow'));
    toolGrid.append(link);
  }

  renderInspirations();
}

function renderInspirations() {
  const tablist = document.getElementById('category-tabs');
  const panels = document.getElementById('inspiration-panels');
  const categories = inspirationCategories.map((category) => {
    const tab = element('button', 'category-tab', category.title);
    const panel = element('div', 'inspiration-panel');
    const grid = element('div', 'inspiration-grid');
    tab.type = 'button';
    tab.id = `tab-${category.id}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `panel-${category.id}`);
    panel.id = `panel-${category.id}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    if (!category.cards.length) {
      panel.tabIndex = 0;
      panel.append(element('p', 'empty-state', '아직 이 카테고리에 강의가 없어요.'));
    }

    for (const card of category.cards) {
      const link = linkFor(card, 'inspiration-card', category.id);
      const image = thumbnail(card, `inspiration-image ${card.ratio === '9:16' ? 'portrait' : 'landscape'}`);
      const time = element('span', 'inspiration-time');
      time.append(icon('play'), duration(card.minutes));
      image.append(element('span', 'inspiration-ratio', card.ratio), time);
      link.append(image, cardBody(card, 'inspiration-body'));
      grid.append(link);
    }

    panel.append(grid);
    tablist.append(tab);
    panels.append(panel);
    return { id: category.id, tab, panel };
  });

  function activate(category, updateUrl = false) {
    for (const item of categories) {
      const selected = item === category;
      item.tab.setAttribute('aria-selected', selected);
      item.tab.tabIndex = selected ? 0 : -1;
      item.panel.hidden = !selected;
    }
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set('category', category.id);
      history.replaceState(history.state, '', url);
    }
  }

  for (const [index, category] of categories.entries()) {
    category.tab.addEventListener('click', () => activate(category, true));
    category.tab.addEventListener('keydown', (event) => {
      const last = categories.length - 1;
      const next = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last }[event.key];
      if (!Number.isInteger(next) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      activate(categories[next], true);
      categories[next].tab.focus();
    });
  }

  activate(categories.find(({ id }) => id === params.get('category')) ?? categories[0]);
}

function renderGuide(article) {
  const topic = params.get('topic');
  const origin = params.get('from');
  const category = inspirationCategories.find(({ id }) => id === origin);
  let back = '/academy/';
  if (category) back += `?category=${category.id}#inspirations`;
  else if (origin === 'whats-new' || origin === 'tools') back += `#${origin}`;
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
