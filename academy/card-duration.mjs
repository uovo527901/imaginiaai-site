export const cardDurationPresets = [5, 10, 15, 30, 45, 60, 120, 300];

export function cardDurationSeconds(card) {
  return card.durationSeconds ?? (card.minutes == null ? null : card.minutes * 60);
}

export function formatCardDuration(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
