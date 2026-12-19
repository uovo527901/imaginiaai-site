const scrollLimit = track => track.scrollWidth - track.clientWidth;

function stops(track) {
  const origin = track.firstElementChild?.offsetLeft ?? 0;
  const limit = scrollLimit(track);
  return Array.from(track.children, card => Math.min(card.offsetLeft - origin, limit));
}

function step(track, direction, smooth = false) {
  const left = track.scrollLeft;
  const positions = stops(track);
  const next = direction > 0
    ? positions.find(position => position > left + 1)
    : positions.findLast(position => position < left - 1);
  if (next !== undefined) {
    if (smooth) track.scrollTo({ left: next, behavior: "smooth" });
    else track.scrollLeft = next;
  }
}

export function createHomeToolCarousel(React, jsx, jsxs, {
  className = "home-tool-carousel",
  trackClassName = "home-create-tool-cards home-tool-carousel-track",
  arrowClassName = "home-tool-carousel-arrow",
  visibleCards = 0,
  verticalWheel = true,
} = {}) {
  return function HomeToolCarousel({ cards, label, previous, next, renderArrow, slideScope, copies, paused = false, selectedIndex }) {
    const trackRef = React.useRef(null);
    const drag = React.useRef(null);
    const blockClick = React.useRef(false);
    const slide = React.useRef(null);
    const reveal = React.useRef(null);
    const suspend = React.useRef(paused);
    const [atStart, setAtStart] = React.useState(true);
    const [atEnd, setAtEnd] = React.useState(true);
    const sliding = Boolean(slideScope && cards.length && copies?.length === cards.length);
    const hasMoreCards = sliding || cards.length > visibleCards;
    const repeats = sliding ? Math.ceil((visibleCards + 2) / cards.length) : 0;

    React.useLayoutEffect(() => {
      suspend.current = paused;
      const track = trackRef.current;
      if (sliding && paused) track.scrollTo({ left: track.scrollLeft, behavior: "instant" });
    }, [paused, sliding]);

    React.useLayoutEffect(() => {
      if (!sliding) return;
      const track = trackRef.current;
      const carousel = track.parentElement;
      const storageKey = `toast-sample-slide:${slideScope}`;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)");
      const events = new AbortController();
      const { signal } = events;
      let period = 0;
      let position = 0;
      let lastFrame = 0;
      let manualUntil = 0;
      let pointer;
      let touching = false;
      let hovered = matchMedia("(any-hover: hover)").matches && carousel.matches(":hover");
      let pageActive = true;
      let frame;
      let fraction = 0;
      try { fraction = Number(sessionStorage.getItem(storageKey)) || 0; } catch {}

      function measure() {
        if (period) fraction = (track.scrollLeft % period) / period;
        period = track.children[cards.length].getBoundingClientRect().left - track.firstElementChild.getBoundingClientRect().left;
        if (period > 0) track.scrollLeft = position = fraction * period;
      }
      function animate(now) {
        const elapsed = Math.min(now - lastFrame, 50);
        lastFrame = now;
        if (period && pageActive && !document.hidden && !reduced.matches && !suspend.current &&
          !touching && !hovered && pointer === undefined && now >= manualUntil &&
          !(carousel.contains(document.activeElement) && document.activeElement.matches(":focus-visible"))) {
          if (Math.abs(track.scrollLeft - position) > 1) position = track.scrollLeft;
          position = (position + elapsed * period / (cards.length * 3000)) % period;
          track.scrollLeft = position;
        }
        frame = requestAnimationFrame(animate);
      }
      function postpone() { manualUntil = performance.now() + 900; }
      function freeze() { track.scrollTo({ left: track.scrollLeft, behavior: "instant" }); }
      function save() {
        if (period <= 0) return;
        try { sessionStorage.setItem(storageKey, String((track.scrollLeft % period) / period)); } catch {}
      }
      function release(event) {
        if (event.pointerId !== pointer) return;
        pointer = undefined;
        postpone();
      }
      carousel.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") { hovered = true; freeze(); } }, { signal });
      carousel.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") hovered = false; }, { signal });
      carousel.addEventListener("pointerdown", event => { pointer = event.pointerId; postpone(); }, { passive: true, signal });
      track.addEventListener("touchstart", () => { touching = true; }, { passive: true, signal });
      for (const event of ["touchend", "touchcancel"]) window.addEventListener(event, event => {
        if (touching && !event.touches.length) { touching = false; postpone(); }
      }, { passive: true, signal });
      track.addEventListener("wheel", postpone, { passive: true, signal });
      window.addEventListener("pointerup", release, { signal });
      window.addEventListener("pointercancel", release, { signal });
      window.addEventListener("pagehide", () => { pageActive = false; freeze(); save(); }, { signal });
      window.addEventListener("pageshow", () => { pageActive = true; }, { signal });
      slide.current = direction => {
        postpone();
        if (direction < 0 && track.scrollLeft <= 1) track.scrollLeft = period;
        if (direction > 0 && track.scrollLeft >= scrollLimit(track) - 1 && period) track.scrollLeft %= period;
        step(track, direction, !reduced.matches);
      };
      reveal.current = index => {
        if (index < 0 || index >= cards.length) return;
        manualUntil = performance.now() + 1200;
        const left = track.scrollLeft;
        const origin = track.firstElementChild.offsetLeft;
        const positions = [];
        for (let slot = index; slot < track.children.length; slot += cards.length) {
          const card = track.children[slot];
          const start = card.offsetLeft - origin;
          const end = start + card.offsetWidth;
          positions.push(start < left ? start : Math.max(left, end - track.clientWidth));
        }
        const nearest = positions.reduce((best, item) => Math.abs(item - left) < Math.abs(best - left) ? item : best);
        if (nearest !== left) track.scrollTo({ left: nearest, behavior: reduced.matches ? "instant" : "smooth" });
      };
      const resize = new ResizeObserver(measure);
      measure();
      resize.observe(track);
      frame = requestAnimationFrame(animate);
      return () => {
        save();
        events.abort();
        resize.disconnect();
        cancelAnimationFrame(frame);
        slide.current = null;
        reveal.current = null;
      };
    }, [sliding, cards.length, slideScope]);

    React.useLayoutEffect(() => {
      if (selectedIndex >= 0) reveal.current?.(selectedIndex);
    }, [selectedIndex, cards.length, sliding]);

    React.useLayoutEffect(() => {
      const track = trackRef.current;
      let wheelTime = -Infinity;
      function updateArrows() {
        if (sliding) return;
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
        const closest = sliding ? left : stops(track).reduce((best, position) => Math.abs(position - left) < Math.abs(best - left) ? position : best, 0);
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
    }, [cards.length, hasMoreCards, sliding]);

    return jsxs("div", { className, children: [
      jsx("ul", { className: trackClassName, ref: trackRef, tabIndex: 0, "aria-label": label, "data-sample-slide": sliding ? "" : undefined,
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
        children: sliding ? [...cards, ...Array.from({ length: repeats }, (_, repeat) => copies.map(card =>
          React.cloneElement(card, { key: `copy-${repeat}-${card.key}`, "aria-hidden": true, "data-sample-copy": "",
            onMouseDown: event => event.preventDefault() }))).flat()] : cards,
      }),
      jsx("button", { className: arrowClassName, type: "button", "aria-label": previous, disabled: sliding ? cards.length < 2 || paused : !hasMoreCards || atStart,
        onClick: () => sliding ? slide.current?.(-1) : step(trackRef.current, -1), children: renderArrow(-1) }),
      jsx("button", { className: arrowClassName, type: "button", "aria-label": next, disabled: sliding ? cards.length < 2 || paused : !hasMoreCards || atEnd,
        onClick: () => sliding ? slide.current?.(1) : step(trackRef.current, 1), children: renderArrow(1) }),
    ] });
  };
}
