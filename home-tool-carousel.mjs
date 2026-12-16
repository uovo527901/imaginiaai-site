const scrollLimit = track => track.scrollWidth - track.clientWidth;

function stops(track) {
  const origin = track.firstElementChild?.offsetLeft ?? 0;
  const limit = scrollLimit(track);
  return Array.from(track.children, card => Math.min(card.offsetLeft - origin, limit));
}

function step(track, direction) {
  const left = track.scrollLeft;
  const positions = stops(track);
  const next = direction > 0
    ? positions.find(position => position > left + 1)
    : positions.findLast(position => position < left - 1);
  if (next !== undefined) track.scrollLeft = next;
}

export function createHomeToolCarousel(React, jsx, jsxs, {
  className = "home-tool-carousel",
  trackClassName = "home-create-tool-cards home-tool-carousel-track",
  arrowClassName = "home-tool-carousel-arrow",
  visibleCards = 0,
  verticalWheel = true,
} = {}) {
  return function HomeToolCarousel({ cards, label, previous, next, renderArrow }) {
    const trackRef = React.useRef(null);
    const drag = React.useRef(null);
    const blockClick = React.useRef(false);
    const [atStart, setAtStart] = React.useState(true);
    const [atEnd, setAtEnd] = React.useState(true);
    const hasMoreCards = cards.length > visibleCards;

    React.useLayoutEffect(() => {
      const track = trackRef.current;
      let wheelTime = -Infinity;
      function updateArrows() {
        setAtStart(track.scrollLeft <= 1);
        setAtEnd(track.scrollLeft >= scrollLimit(track) - 1);
      }
      function wheel(event) {
        if (!hasMoreCards || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
        const right = event.deltaY > 0;
        if (right ? track.scrollLeft >= scrollLimit(track) - 1 : track.scrollLeft <= 1) return;
        event.preventDefault();
        if (performance.now() - wheelTime < 220) return;
        wheelTime = performance.now();
        step(track, right ? 1 : -1);
      }
      function move(event) {
        const current = drag.current;
        if (event.pointerId !== current?.pointerId) return;
        const distance = event.clientX - current.startX;
        if (!current.moved) {
          const verticalDistance = Math.abs(event.clientY - current.startY);
          if (verticalDistance >= 6 && verticalDistance > Math.abs(distance)) {
            drag.current = null;
            return;
          }
          if (Math.abs(distance) < 6) return;
          current.moved = true;
          blockClick.current = true;
          track.dataset.dragging = "";
          track.setPointerCapture(event.pointerId);
        }
        track.scrollLeft = current.startLeft - distance;
      }
      function finish(event) {
        const current = drag.current;
        if (event.pointerId !== current?.pointerId) return;
        drag.current = null;
        if (!current.moved) return;
        const left = track.scrollLeft;
        const closest = stops(track).reduce((best, position) => Math.abs(position - left) < Math.abs(best - left) ? position : best, 0);
        delete track.dataset.dragging;
        track.scrollLeft = closest;
      }
      const resize = new ResizeObserver(updateArrows);
      resize.observe(track);
      updateArrows();
      track.addEventListener("scroll", updateArrows, { passive: true });
      if (verticalWheel) track.addEventListener("wheel", wheel, { passive: false });
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
      return () => {
        resize.disconnect();
        track.removeEventListener("scroll", updateArrows);
        track.removeEventListener("wheel", wheel);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
      };
    }, [cards.length, hasMoreCards]);

    return jsxs("div", { className, children: [
      jsx("ul", { className: trackClassName, ref: trackRef, tabIndex: 0, "aria-label": label,
        onPointerDown: event => {
          blockClick.current = false;
          if (!hasMoreCards || event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("form")) return;
          const track = event.currentTarget;
          drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, startLeft: track.scrollLeft, moved: false };
        },
        onDragStart: event => { if (drag.current) event.preventDefault(); },
        onClickCapture: event => {
          if (!blockClick.current || event.detail === 0) return;
          blockClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        },
        children: cards,
      }),
      jsx("button", { className: arrowClassName, type: "button", "aria-label": previous, disabled: !hasMoreCards || atStart,
        onClick: () => step(trackRef.current, -1), children: renderArrow(-1) }),
      jsx("button", { className: arrowClassName, type: "button", "aria-label": next, disabled: !hasMoreCards || atEnd,
        onClick: () => step(trackRef.current, 1), children: renderArrow(1) }),
    ] });
  };
}
