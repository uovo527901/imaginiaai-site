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

function startHomeSampleSlide(track, count, visibleCards, slideScope, suspend, onMovingChange, autoStep) {
  const storageKey = `toast-sample-slide:${slideScope}`;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  const wrap = index => (index + count) % count;
  const queue = [];
  let index = 0;
  let positions;
  let visible;
  let selected;
  let pinned;
  let selectedByClick = false;
  let target;
  let frame;
  let hovered = matchMedia("(any-hover: hover)").matches && track.matches(":hover");
  let pageActive = true;
  try { index = wrap(Math.round((Number(sessionStorage.getItem(storageKey)) || 0) * count) % count); } catch {}

  function paint(offset) {
    track.style.setProperty("--home-sample-offset", `${-offset}px`);
  }
  function measure() {
    const origin = track.firstElementChild.getBoundingClientRect().left;
    positions = Array.from(track.children, card => card.getBoundingClientRect().left - origin);
    visible = Number(getComputedStyle(track).getPropertyValue("--home-preview-visible")) || visibleCards;
    if (target === undefined) paint(positions[index + 1]);
  }
  function finish() {
    cancelAnimationFrame(frame);
    if (target !== undefined) {
      index = wrap(target);
      target = undefined;
    }
    if (pinned != null && pinned >= 0) {
      const forward = wrap(pinned - index);
      if (forward >= visible) index = forward - visible + 1 <= count - forward ? wrap(pinned - visible + 1) : pinned;
    }
    paint(positions[index + 1]);
    try { sessionStorage.setItem(storageKey, String(index / count)); } catch {}
  }
  function drain(manual = false) {
    if (target !== undefined || suspend.current || !pageActive || document.hidden || positions[2] <= positions[1]) return;
    let direction;
    if (selected !== undefined) {
      const forward = wrap(selected - index);
      if (forward < visible) {
        selected = undefined;
        selectedByClick = false;
      } else if (!hovered || selectedByClick) direction = forward - visible + 1 <= count - forward ? 1 : -1;
    }
    if (!hovered || manual) direction ??= queue.shift();
    if (!direction) return;
    target = index + direction;
    if (reduced.matches) { finish(); drain(); return; }
    track.setAttribute("data-home-sample-moving", "");
    onMovingChange?.(true);
    const start = performance.now();
    function animate(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / 600));
      if (progress < 1) {
        const eased = progress * progress * (3 - 2 * progress);
        paint(positions[index + 1] + eased * (positions[target + 1] - positions[index + 1]));
        frame = requestAnimationFrame(animate);
        return;
      }
      finish();
      drain();
      if (target === undefined) {
        track.removeAttribute("data-home-sample-moving");
        track.dispatchEvent(new Event("home-sample-settled"));
        onMovingChange?.(false);
      }
    }
    frame = requestAnimationFrame(animate);
  }
  function hide() {
    queue.length = 0;
    if (target !== undefined) {
      finish();
      track.removeAttribute("data-home-sample-moving");
      onMovingChange?.(false);
    }
  }
  track.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") hovered = true; }, { signal });
  track.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") { hovered = false; drain(); } }, { signal });
  document.addEventListener("visibilitychange", () => document.hidden ? hide() : drain(), { signal });
  window.addEventListener("pagehide", () => { pageActive = false; hide(); }, { signal });
  window.addEventListener("pageshow", () => { pageActive = true; measure(); drain(); }, { signal });
  const timer = autoStep && window.setInterval(() => {
    if (reduced.matches || hovered || target !== undefined || suspend.current || !pageActive || document.hidden ||
      track.hasAttribute("data-dragging") || (track.contains(document.activeElement) && document.activeElement.matches(":focus-visible"))) return;
    queue.push(1);
    drain();
  }, 3000);
  const resize = new ResizeObserver(() => { measure(); drain(); });
  measure();
  resize.observe(track);

  return {
    step(direction) {
      if (suspend.current || !pageActive || document.hidden) return;
      queue.push(direction);
      drain(true);
    },
    reveal(next, fromClick = false) {
      if (next < 0 || next >= count) return;
      selectedByClick = fromClick || (selectedByClick && next === selected);
      selected = next;
      drain();
    },
    pin(next) {
      pinned = next;
      if (next >= 0 && target === undefined) finish();
    },
    sync() { if (suspend.current) queue.length = 0; else drain(); },
    stop() {
      events.abort();
      if (timer) window.clearInterval(timer);
      resize.disconnect();
      hide();
      track.style.removeProperty("--home-sample-offset");
    },
  };
}

export function createHomeToolCarousel(React, jsx, jsxs, {
  className = "home-tool-carousel",
  trackClassName = "home-create-tool-cards home-tool-carousel-track",
  arrowClassName = "home-tool-carousel-arrow",
  visibleCards = 0,
  verticalWheel = true,
} = {}) {
  return function HomeToolCarousel({ cards, label, previous, next, renderArrow, slideScope, copies, paused = false, selectedIndex, onMovingChange, stepped = false, autoStep = false, pinnedIndex = -1 }) {
    const trackRef = React.useRef(null);
    const drag = React.useRef(null);
    const blockClick = React.useRef(false);
    const slide = React.useRef(null);
    const reveal = React.useRef(null);
    const homeSlide = React.useRef(null);
    const suspend = React.useRef(paused);
    const [atStart, setAtStart] = React.useState(true);
    const [atEnd, setAtEnd] = React.useState(true);
    const sliding = Boolean(slideScope && cards.length && copies?.length === cards.length);
    const homeSliding = sliding && (slideScope === "home" || stepped);
    const hasMoreCards = sliding || cards.length > visibleCards;
    const repeats = sliding ? Math.ceil((visibleCards + 2) / cards.length) : 0;

    React.useLayoutEffect(() => {
      suspend.current = paused;
      const track = trackRef.current;
      if (homeSliding) homeSlide.current?.sync();
      else if (sliding && paused) track.scrollTo({ left: track.scrollLeft, behavior: "instant" });
    }, [paused, sliding, homeSliding]);

    React.useLayoutEffect(() => {
      if (!sliding) return;
      const track = trackRef.current;
      if (homeSliding) {
        const controller = startHomeSampleSlide(track, cards.length, visibleCards, slideScope, suspend, onMovingChange, autoStep);
        homeSlide.current = controller;
        slide.current = controller.step;
        reveal.current = controller.reveal;
        return () => {
          controller.stop();
          homeSlide.current = slide.current = reveal.current = null;
        };
      }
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
    }, [sliding, cards.length, slideScope, homeSliding, onMovingChange, autoStep]);

    React.useLayoutEffect(() => {
      if (stepped) homeSlide.current?.pin(pinnedIndex);
    }, [stepped, pinnedIndex, cards.length]);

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
        if (homeSliding) {
          const distance = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
          if (event.ctrlKey || !distance || (!event.shiftKey && Math.abs(distance) < Math.abs(event.deltaY))) return;
          event.preventDefault();
          if (performance.now() - wheelTime < 600) return;
          wheelTime = performance.now();
          slide.current?.(distance > 0 ? 1 : -1);
          return;
        }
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
        if (!homeSliding) track.scrollLeft = current.startLeft - distance;
      }
      function finish(event) {
        const current = drag.current;
        if (event.pointerId !== current?.pointerId) return;
        drag.current = null;
        if (!current.moved) return;
        if (homeSliding) {
          delete track.dataset.dragging;
          const distance = event.clientX - current.startX;
          if (event.type === "pointerup" && Math.abs(distance) >= 6) slide.current?.(distance < 0 ? 1 : -1);
          return;
        }
        const left = track.scrollLeft;
        const closest = sliding ? left : stops(track).reduce((best, position) => Math.abs(position - left) < Math.abs(best - left) ? position : best, 0);
        delete track.dataset.dragging;
        track.scrollLeft = closest;
      }
      const resize = new ResizeObserver(updateArrows);
      resize.observe(track);
      updateArrows();
      track.addEventListener("scroll", updateArrows, { passive: true });
      if (verticalWheel || homeSliding) track.addEventListener("wheel", wheel, { passive: false });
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
    }, [cards.length, hasMoreCards, sliding, homeSliding]);

    const copyCard = (card, key) => React.cloneElement(card, { key, "aria-hidden": true, "data-sample-copy": "",
      onMouseDown: event => event.preventDefault() });
    const trailing = sliding ? Array.from({ length: repeats }, (_, repeat) => copies.map(card => copyCard(card, `copy-${repeat}-${card.key}`))).flat() : [];

    return jsxs("div", { className, children: [
      jsx("ul", { className: trackClassName, ref: trackRef, tabIndex: 0, "aria-label": label, "data-sample-slide": sliding ? "" : undefined,
        "data-home-sample-slide": homeSliding ? "" : undefined,
        onFocus: homeSliding ? event => {
          if (!event.target.matches(":focus-visible")) return;
          const index = cards.findIndex(card => card.key === event.target.closest("li")?.dataset.sampleId);
          if (index >= 0) reveal.current?.(index, true);
        } : undefined,
        onKeyDown: homeSliding ? event => {
          if (event.target !== event.currentTarget || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          slide.current?.(event.key === "ArrowLeft" ? -1 : 1);
        } : undefined,
        onPointerDown: event => {
          blockClick.current = false;
          if (!hasMoreCards || (event.pointerType !== "mouse" && !(homeSliding && event.pointerType === "touch")) || event.button !== 0 || event.target.closest("form") || (stepped && (paused || event.target.closest(".studio-sample-edit-button")))) return;
          const track = event.currentTarget;
          drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, startLeft: track.scrollLeft, moved: false };
        },
        onDragStart: event => { if (drag.current) event.preventDefault(); },
        onClickCapture: event => {
          if (!blockClick.current || event.detail === 0) {
            if (homeSliding && event.target.closest(".home-preview-thumbnail:enabled")) {
              const index = cards.findIndex(card => card.key === event.target.closest("li")?.dataset.sampleId);
              if (index >= 0) reveal.current?.(index, true);
            }
            return;
          }
          blockClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        },
        children: homeSliding ? [copyCard(copies.at(-1), "copy-before"), ...cards, ...trailing.slice(0, visibleCards + 1)] : [...cards, ...trailing],
      }),
      jsx("button", { className: arrowClassName, type: "button", "aria-label": previous, disabled: sliding ? cards.length < 2 || paused : !hasMoreCards || atStart,
        onClick: () => sliding ? slide.current?.(-1) : step(trackRef.current, -1), children: renderArrow(-1) }),
      jsx("button", { className: arrowClassName, type: "button", "aria-label": next, disabled: sliding ? cards.length < 2 || paused : !hasMoreCards || atEnd,
        onClick: () => sliding ? slide.current?.(1) : step(trackRef.current, 1), children: renderArrow(1) }),
    ] });
  };
}
