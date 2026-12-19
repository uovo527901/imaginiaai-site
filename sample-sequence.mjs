const introduction = "sample-introduction";

export function createSampleSequence(React) {
  return function useSampleSequence({ scope, cards, main, initial, enabled, blocked = false, watchResult = false, cycle = false, hold = false, moving = false }) {
    const [selection, setSelection] = React.useState(null);
    const [visible, setVisible] = React.useState(() => !document.hidden);
    const [editing, setEditing] = React.useState(false);
    const [hasResult, setHasResult] = React.useState(false);
    const [muted, setMuted] = React.useState(true);
    const [failedVideo, setFailedVideo] = React.useState(null);
    const wantsSound = React.useRef(false);
    const thumbnailAudio = React.useRef(false);
    const section = React.useRef(null);
    const player = React.useRef(null);
    const available = enabled ? cards.filter(card => !card.preloading && (card.photo || card.video)) : [];
    const selected = available.find(card => selection?.scope === scope && card.id === selection.id);
    const starting = enabled && Boolean(initial && !selected);
    const active = enabled && (selected ?? (starting ? available.find(card => card.id === initial.id) ?? initial : undefined) ??
      (cycle ? available[0] : undefined) ??
      ((main?.photo || main?.video) && (!available.length || (main.video || main.photo) !== (available[0].video || available[0].photo))
        ? { ...main, id: introduction } : available[0]));
    const stopped = blocked || editing || !visible || hasResult;
    const suspended = stopped || hold;
    const next = cycle && available.length > 1 && available[(available.findIndex(card => card.id === active?.id) + 1) % available.length];

    function advance() {
      if (!next || suspended || moving || document.hidden) return;
      setSelection(previous => previous?.scope === scope && previous.id !== active?.id && available.some(card => card.id === previous.id)
        ? previous : { scope, id: next.id });
    }

    React.useEffect(() => {
      if (!enabled) return;
      const sync = () => setVisible(!document.hidden);
      const hide = () => setVisible(false);
      sync();
      document.addEventListener("visibilitychange", sync);
      window.addEventListener("pagehide", hide);
      window.addEventListener("pageshow", sync);
      return () => {
        document.removeEventListener("visibilitychange", sync);
        window.removeEventListener("pagehide", hide);
        window.removeEventListener("pageshow", sync);
      };
    }, [enabled]);

    React.useEffect(() => {
      const panel = section.current;
      if (!enabled || !panel) return;
      const listener = new AbortController();
      const { signal } = listener;
      panel.addEventListener("sample-thumbnail-audio", event => {
        thumbnailAudio.current = event.detail;
        if (player.current) player.current.muted = event.detail || !wantsSound.current;
      }, { signal });
      const output = watchResult && panel.closest(".studio-split-display")?.querySelector(".studio-split-output");
      let choosing = false;
      let focusTimer;
      const editor = target => target?.closest?.("form.home-lower-card-edit");
      function sync() {
        setEditing(Boolean(choosing || panel.querySelector("[data-sample-draft], .home-sample-tools[open]")));
        if (output) setHasResult(output.childElementCount > 0);
      }
      function finishChoosing(event) {
        if (!panel.contains(event.target) || !event.target.matches?.("input[type=file]")) return;
        choosing = false;
        sync();
      }
      panel.addEventListener("click", event => {
        if (event.target.matches?.("input[type=file]") && editor(event.target)) { choosing = true; sync(); }
      }, { capture: true, signal });
      for (const name of ["change", "cancel"]) panel.addEventListener(name, finishChoosing, { capture: true, signal });
      window.addEventListener("focus", () => {
        if (!choosing) return;
        clearTimeout(focusTimer);
        focusTimer = setTimeout(() => { choosing = false; sync(); }, 250);
      }, { signal });
      const observer = new MutationObserver(sync);
      observer.observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-sample-draft", "open"] });
      if (output) observer.observe(output, { childList: true });
      sync();
      return () => {
        listener.abort();
        observer.disconnect();
        clearTimeout(focusTimer);
        setEditing(false);
        setHasResult(false);
        thumbnailAudio.current = false;
      };
    }, [enabled, scope, watchResult]);

    React.useLayoutEffect(() => {
      const video = player.current;
      return () => video?.pause();
    }, [scope, active?.id, active?.video, enabled]);

    React.useEffect(() => {
      if (!enabled) return;
      const video = player.current;
      if (!video) return;
      if (suspended) { video.pause(); return; }
      if (cycle && video.ended && next) { advance(); return; }
      let cancelled = false;
      if (video.paused && !video.error) {
        video.muted = thumbnailAudio.current || !wantsSound.current;
        void video.play().catch(error => {
          if (cancelled || error.name !== "NotAllowedError") return;
          video.muted = true;
          void video.play().catch(() => {});
        });
      }
      return () => { cancelled = true; };
    }, [enabled, scope, active?.id, active?.photo, active?.video, suspended, next?.id, moving]);

    React.useEffect(() => {
      if (!next || stopped || !next.video || next.video === active?.video) return;
      const preload = document.createElement("video");
      preload.preload = "auto";
      preload.src = next.video;
      preload.load();
      return () => { preload.removeAttribute("src"); preload.load(); };
    }, [next?.video, active?.video, stopped]);

    React.useEffect(() => {
      if (!next || suspended || moving || (active?.video && active.video !== failedVideo)) return;
      const timer = setTimeout(advance, active?.video ? 1200 : 4500);
      return () => clearTimeout(timer);
    }, [scope, active?.id, active?.video, next?.id, suspended, failedVideo, moving]);

    function select(card) {
      if (editing || blocked || hasResult || !available.some(item => item.id === card?.id)) return;
      if (card.id === active?.id && player.current) {
        player.current.currentTime = 0;
        if (!suspended) void player.current.play().catch(() => {});
      } else setSelection({ scope, id: card.id });
    }

    return {
      active, starting, muted, stopped, select,
      props: { ref: section },
      video: { ref: player, muted, loop: !next, playsInline: true, preload: "auto", onVolumeChange: event => setMuted(event.currentTarget.muted),
        ...(cycle && { onEnded: advance, onError: () => setFailedVideo(active?.video),
          onPlaying: () => { if (failedVideo === active?.video) setFailedVideo(null); } }),
      },
      toggleSound() {
        const video = player.current;
        if (!video) return;
        wantsSound.current = thumbnailAudio.current ? !wantsSound.current : video.muted;
        video.muted = thumbnailAudio.current || !wantsSound.current;
        setMuted(video.muted);
        if (!suspended && video.paused) void video.play().catch(() => {});
      },
    };
  };
}
