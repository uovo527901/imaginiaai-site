const cardMedia = '[data-academy-card-media]';

function blockMediaSave(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest(cardMedia) || (event.type === 'dragstart' && target.matches(`a:has(> ${cardMedia})`))) {
    event.preventDefault();
  }
}

document.addEventListener('contextmenu', blockMediaSave, true);
document.addEventListener('dragstart', blockMediaSave, true);
