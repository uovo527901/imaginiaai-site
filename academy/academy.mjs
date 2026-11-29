import { academyText } from './academy-copy.mjs';
import { localizeStaticPage, readSiteLanguage } from '../site-language.mjs';

const language = readSiteLanguage();
function translate(source) {
  const lesson = source.match(/^\s*레슨 (\d+):\s*$/);
  const duration = source.match(/^(\d+)분$/);
  if (lesson) return academyText(language, '레슨 {number}: ', { number: lesson[1] });
  if (duration) return academyText(language, '{number}분', { number: duration[1] });
  return academyText(language, source);
}
localizeStaticPage(language, translate);

const lessons = [...document.querySelectorAll('.lesson')];
const lessonLinks = [...document.querySelectorAll('a[href^="#lesson-"]')];
const copyStatus = document.getElementById('copy-status');

function openLesson(hash) {
  const lesson = lessons.find((item) => `#${item.id}` === hash);
  if (!lesson) return null;
  lesson.open = true;
  return lesson;
}

function updateLocation() {
  const lesson = openLesson(location.hash);
  for (const link of document.querySelectorAll('.lesson-index a')) {
    if (location.hash && link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  return lesson;
}

for (const link of lessonLinks) {
  link.addEventListener('click', () => openLesson(link.hash));
}
window.addEventListener('hashchange', updateLocation);
const initialLesson = updateLocation();
if (initialLesson) {
  window.requestAnimationFrame(() => initialLesson.scrollIntoView());
}

for (const lesson of lessons) {
  const video = lesson.querySelector('video');
  const copyButton = lesson.querySelector('.copy-button');
  const prompt = lesson.querySelector('.prompt-text');
  let copyTimer;

  function updateVideo() {
    if (lesson.open) video.preload = 'metadata';
    else if (!video.paused) video.pause();
  }

  updateVideo();
  lesson.addEventListener('toggle', updateVideo);
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    window.clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(prompt.textContent.trim());
      copyButton.textContent = translate('복사됨');
      copyStatus.textContent = translate('프롬프트를 복사했어요.');
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(prompt);
      selection.removeAllRanges();
      selection.addRange(range);
      copyButton.textContent = translate('텍스트 선택됨');
      copyStatus.textContent = translate('프롬프트를 선택했어요. 브라우저의 복사 기능을 사용하세요.');
    }
    copyTimer = window.setTimeout(() => {
      copyButton.textContent = translate('복사');
      copyStatus.textContent = '';
    }, 3000);
  });
}

document.addEventListener('play', (event) => {
  if (!event.target.matches('.lesson video')) return;
  for (const video of document.querySelectorAll('.lesson video')) {
    if (video !== event.target && !video.paused) video.pause();
  }
}, true);

const certificateForm = document.querySelector('.certificate-form');
const nameField = document.getElementById('student-name');
certificateForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = nameField.value.trim();
  if (!name) {
    nameField.setCustomValidity(translate('이름을 입력해 주세요.'));
    nameField.reportValidity();
    return;
  }
  document.querySelector('.printed-name').textContent = name;
  document.querySelector('.printed-date').textContent = new Intl.DateTimeFormat(language, { dateStyle: 'long' }).format(new Date());
  document.body.classList.add('printing-certificate');
  window.print();
});
nameField.addEventListener('input', () => nameField.setCustomValidity(''));
window.addEventListener('afterprint', () => document.body.classList.remove('printing-certificate'));
certificateForm.hidden = false;
