import { communityVoices, officialVoices, standardVoices, trendingVoices, voicesById } from "./home-audio-voices.mjs";
import { renderSound, renderVoice, waveBlob } from "./home-audio-dsp.mjs";
import { communitySoundCards, createAudioArt, soundCards } from "./home-audio-art.mjs";
import { audioCardNameLimit, audioCategories, matchesAudioCard, parseCommunityCard } from "./home-audio-catalog.mjs";

export async function readSpeechBlob(url, signal) {
  const response = await fetch(url, { credentials: "omit", signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) });
  if (!response.ok) throw new Error("결과를 불러오지 못했습니다.");
  return response.blob();
}

export async function applyVoiceProfile(result, voice, signal) {
  const profile = voicesById.get(voice);
  if (!profile?.effect || !result.url) return result;
  const blob = await renderVoice(await readSpeechBlob(result.url, signal), profile);
  signal.throwIfAborted();
  return { blob };
}

const glyphs = {
  heart: "M12 21 3.7 12.7a5.3 5.3 0 0 1 7.5-7.5l.8.8.8-.8a5.3 5.3 0 0 1 7.5 7.5z",
  play: "M7 4.5 20 12 7 19.5z",
  stop: "M6 6h12v12H6z",
  download: "M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4",
  chevron: "m6 9 6 6 6-6",
  close: "m6 6 12 12M18 6 6 18",
  search: "M10.5 4.5a6 6 0 1 0 0 12 6 6 0 1 0 0-12zm4.3 10.3L20 20",
  plus: "M12 5v14M5 12h14",
};

const sections = [
  { id: "official", title: "Official TOAST Voices", type: "voice", cards: officialVoices },
  { id: "trending-voices", title: "🔥 Trending Voices", type: "voice", cards: trendingVoices },
  { id: "trending-sounds", title: "🚀 Trending Sounds", type: "sound", cards: soundCards },
  { id: "community-voices", title: "NEW Voices from our Community:", type: "voice", cards: communityVoices, community: true },
  { id: "community-sounds", title: "NEW Sounds from our Community:", type: "sound", cards: communitySoundCards, community: true },
];

function jumpTo(element) {
  if (!element) return;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

export function createAudioGallery(React, jsx, jsxs) {
  const Art = createAudioArt(jsx, jsxs);
  const icon = (name, solid = false) => jsx("svg", { viewBox: "0 0 24 24", "aria-hidden": true, fill: solid ? "currentColor" : "none",
    stroke: "currentColor", strokeWidth: 1.65, strokeLinecap: "round", strokeLinejoin: "round", children: jsx("path", { d: glyphs[name] }) });

  return function AudioGallery({ language, speechLanguage, description, voice, setVoice, busy, requestVoice, pauseResult,
    audition, personalCards, libraryError, saveCommunityCard }) {
    const [activity, setActivity] = React.useState(null);
    const [error, setError] = React.useState("");
    const [query, setQuery] = React.useState("");
    const [category, setCategory] = React.useState(null);
    const [folded, setFolded] = React.useState(new Set());
    const [draft, setDraft] = React.useState({ name: "", type: "voice", category: "" });
    const [saving, setSaving] = React.useState(false);
    const [saveError, setSaveError] = React.useState("");
    const root = React.useRef(null);
    const context = React.useRef(null);
    const task = React.useRef(null);
    const lastPreview = React.useRef(null);
    const clips = React.useRef(new Map());
    const dialog = React.useRef(null);
    const createTitle = React.useId();
    const inKorean = language === "ko";
    const nameOf = card => inKorean ? card.ko : card.en;
    const count = new Intl.NumberFormat(inKorean ? "ko" : "en");
    const captions = inKorean
      ? { listen: "들어보기", stop: "정지", wait: "준비 중…", download: "다운로드", close: "닫기", count: "갤러리 표시용 수치" }
      : { listen: "Listen", stop: "Stop", wait: "Loading…", download: "Download", close: "Close", count: "Illustrative gallery count" };
    const activeFilter = Boolean(query.trim() || category);
    const match = (card, type) => matchesAudioCard(card, query, category, type);
    const defaults = standardVoices.filter(card => match(card, "voice"));
    const listings = sections.map(section => ({ ...section, cards: [
      ...(section.community ? personalCards.filter(card => card.type === section.type) : []), ...section.cards,
    ].filter(card => match(card, section.type)) }));
    const total = listings.reduce((count, section) => count + section.cards.length, defaults.length);

    function release() {
      const active = task.current;
      task.current = null;
      active?.controller.abort();
      active?.node?.stop();
    }

    function stop() {
      release();
      setActivity(null);
    }

    React.useEffect(() => {
      audition.current = stop;
      return () => {
        audition.current = null;
        release();
        context.current?.close().catch(() => {});
      };
    }, []);

    React.useEffect(() => { audition.current?.(); }, [speechLanguage]);

    function clip(id) {
      if (!clips.current.has(id)) clips.current.set(id, renderSound(id).catch(error => {
        clips.current.delete(id);
        throw error;
      }));
      return clips.current.get(id);
    }

    async function play(card, sound = false) {
      const same = task.current?.id === card.id;
      stop();
      setError("");
      if (same) return;
      pauseResult();
      const controller = new AbortController();
      const active = { id: card.id, controller };
      task.current = active;
      setActivity({ id: card.id, loading: true });
      try {
        const output = context.current ??= new AudioContext();
        const [, buffer] = await Promise.all([output.resume(), sound ? clip(card.preset ?? card.id) : (async () => {
          const phrase = description.trim() || "Hello, welcome to TOAST AI.";
          const locale = description.trim() ? speechLanguage : "en";
          const cacheKey = JSON.stringify([card.id, locale, phrase]);
          if (lastPreview.current?.key === cacheKey) return lastPreview.current.buffer;
          const result = await requestVoice(phrase, card.id, locale, controller.signal);
          const blob = result.blob ?? await readSpeechBlob(result.url, controller.signal);
          const decoded = await output.decodeAudioData(await blob.arrayBuffer());
          controller.signal.throwIfAborted();
          lastPreview.current = { key: cacheKey, buffer: decoded };
          return decoded;
        })()]);
        if (task.current !== active) return;
        const node = output.createBufferSource();
        node.buffer = buffer;
        node.connect(output.destination);
        node.onended = () => {
          node.disconnect();
          if (task.current === active) {
            task.current = null;
            setActivity(null);
          }
        };
        node.start();
        active.node = node;
        setActivity({ id: card.id, loading: false });
      } catch (error) {
        if (task.current !== active) return;
        stop();
        setError(error.message === "rate" ? "rate" : "playback");
      }
    }

    async function downloadSound(card) {
      setError("");
      try {
        const url = URL.createObjectURL(waveBlob(await clip(card.preset ?? card.id)));
        const link = document.createElement("a");
        link.href = url;
        link.download = `toast-${card.id}.wav`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
      } catch {
        setError("download");
      }
    }

    function search(value) {
      setQuery(value);
      setFolded(new Set());
      if (task.current) stop();
    }

    function chooseCategory(type, tag) {
      setCategory(previous => previous?.type === type && previous.tag === tag ? null : { type, tag });
      setFolded(new Set());
      if (task.current) stop();
      jumpTo(root.current);
    }

    function showCreate() {
      setDraft({ name: "", type: "voice", category: "" });
      setSaveError("");
      dialog.current.showModal();
      dialog.current.querySelector("input")?.focus();
    }

    async function submitCard(event) {
      event.preventDefault();
      if (saving) return;
      const card = parseCommunityCard(draft);
      if (!card) {
        setSaveError("input");
        return;
      }
      setSaveError("");
      setSaving(true);
      try {
        await saveCommunityCard(card);
        setQuery("");
        setCategory(null);
        const sectionId = `community-${card.type === "voice" ? "voices" : "sounds"}`;
        setFolded(current => new Set([...current].filter(id => id !== sectionId)));
        dialog.current?.close();
        requestAnimationFrame(() => jumpTo(root.current?.querySelector(`[data-audio-section="${sectionId}"]`)));
      } catch (failure) {
        setSaveError(failure.message);
      } finally {
        setSaving(false);
      }
    }

    function renderCard(card, sound) {
      const name = nameOf(card);
      const playing = activity?.id === card.id;
      const loading = playing && activity.loading;
      const playText = loading ? captions.wait : playing ? captions.stop : captions.listen;
      return jsxs("li", { className: `toast-audio-card${sound ? " toast-audio-card-sound" : ""}`,
        "data-selected": !sound && voice === card.id, "data-playing": playing, children: [
          jsxs("button", { type: "button", className: "toast-audio-card-main", "aria-pressed": sound ? playing : voice === card.id,
            disabled: !sound && busy,
            "aria-label": sound ? `${playText}: ${name}` : name, onClick: () => sound ? play(card, true) : setVoice(card.id), children: [
              jsxs("span", { className: "toast-audio-count", title: captions.count, "aria-hidden": true,
                children: [icon(sound ? "play" : "heart", true), count.format(sound ? card.plays : card.likes)] }),
              jsx(Art, { card, sound }),
              sound && jsx("span", { className: "toast-audio-sound-play", "aria-hidden": true, children: icon(playing ? "stop" : "play", true) }),
              jsx("strong", { children: name }),
              jsx("small", { children: "TOAST" }),
            ] }),
          jsxs("button", { type: "button", className: "toast-audio-action", "aria-label": `${sound ? captions.download : playText}: ${name}`,
            "aria-pressed": sound ? undefined : playing, onClick: () => sound ? downloadSound(card) : play(card), children: [
              icon(sound ? "download" : playing ? "stop" : "play", !sound), sound ? captions.download : playText,
            ] }),
        ] }, card.id);
    }

    const grid = (cards, sound) => jsx("ul", { className: "toast-audio-grid", children: cards.map(card => renderCard(card, sound)) });
    const defaultCards = jsx("div", { className: "toast-audio-defaults", children: defaults.map(card => jsxs("div", {
      className: "toast-audio-default", "data-selected": voice === card.id, children: [
        jsxs("button", { type: "button", "aria-pressed": voice === card.id, disabled: busy, onClick: () => setVoice(card.id), children: [jsx(Art, { card }), nameOf(card)] }),
        jsx("button", { type: "button", "aria-pressed": activity?.id === card.id,
          "aria-label": `${activity?.id === card.id ? captions.stop : captions.listen}: ${nameOf(card)}`, onClick: () => play(card),
          children: icon(activity?.id === card.id ? "stop" : "play", true) }),
      ],
    }, card.id)) });
    function renderSection({ id, title, cards, type, community }) {
      const showDefaults = id === "official" && defaults.length > 0;
      if (activeFilter && !cards.length && !showDefaults) return null;
      const sound = type === "sound";
      const expanded = !folded.has(id);
      const toggle = () => {
        if (expanded && (cards.some(card => card.id === task.current?.id) || showDefaults && defaults.some(card => card.id === task.current?.id))) stop();
        setFolded(previous => expanded ? new Set([...previous, id]) : new Set([...previous].filter(item => item !== id)));
      };
      const sectionId = `toast-audio-${id}`;
      return jsxs("section", { className: "toast-audio-section", "data-audio-section": id, tabIndex: -1, "aria-labelledby": `${sectionId}-title`, children: [
        jsxs("header", { children: [jsx("h3", { id: `${sectionId}-title`, children: title }), jsxs("button", {
          type: "button", className: "toast-audio-see-all", "aria-expanded": expanded, "aria-controls": sectionId, onClick: toggle,
          children: [`See All ${community ? "New " : ""}${sound ? "Sounds" : "Voices"}`, icon("chevron")],
        })] }),
        jsxs("div", { hidden: !expanded, id: sectionId, children: [showDefaults && defaultCards, cards.length > 0 && grid(cards, sound)] }),
      ] }, id);
    }

    const chips = (type, label) => jsxs("section", { className: "toast-audio-categories", children: [
      jsxs("h3", { children: ["What ", jsx("span", { children: label }), " are you looking for?"] }),
      jsx("div", { className: "toast-audio-chips", role: "group", "aria-label": `${label} categories`, children: audioCategories[type].map(tag =>
        jsx("button", { type: "button", "aria-pressed": category?.type === type && category.tag === tag,
          onClick: () => chooseCategory(type, tag), children: tag }, tag)) }),
    ] });
    const notice = error === "rate" ? (inKorean ? "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." : "Too many requests. Try again shortly.")
      : error === "download" ? (inKorean ? "효과음을 다운로드하지 못했습니다." : "Could not download the sound.")
        : inKorean ? "미리듣기를 재생하지 못했습니다. 다시 시도해 주세요." : "Could not play the preview. Please try again.";
    const saveNotice = saveError === "limit" ? (inKorean ? "이 브라우저에 저장할 수 있는 카드 수를 모두 사용했습니다." : "This browser has reached its saved card limit.")
      : saveError === "input" ? (inKorean ? "이름과 카테고리를 확인해 주세요." : "Enter a name and select a category.")
        : inKorean ? "카드를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." : "Could not save the card. Please try again.";

    return jsxs("div", { id: "toast-audio-gallery", className: "toast-audio-gallery", tabIndex: -1, ref: root,
      role: "region", "aria-label": inKorean ? "TOAST 보이스 및 효과음" : "TOAST voices and sounds", children: [
        jsxs("div", { className: "toast-audio-toolbar", children: [
          jsxs("label", { className: "toast-audio-search", children: [icon("search"), jsx("input", {
            type: "search", value: query, placeholder: "Search voices and sounds...", maxLength: 100,
            "aria-label": inKorean ? "보이스 및 효과음 검색" : "Search voices and sounds", onChange: event => search(event.target.value),
          })] }),
          jsxs("button", { type: "button", className: "toast-audio-create", "aria-haspopup": "dialog", onClick: showCreate,
            children: [icon("plus"), "Create"] }),
        ] }),
        activeFilter && jsxs("div", { className: "toast-audio-filter-summary", children: [
          jsx("span", { role: "status", children: `${category ? `${category.tag} · ` : ""}${inKorean ? `${total}개 검색 결과` : `${total} ${total === 1 ? "result" : "results"}`}` }),
          jsx("button", { type: "button", className: "toast-audio-see-all", onClick: () => { search(""); setCategory(null); },
            children: inKorean ? "필터 지우기" : "Clear filters" }),
        ] }),
        error && jsx("p", { className: "toast-audio-notice", role: "alert", children: notice }),
        libraryError && jsx("p", { className: "toast-audio-notice", role: "status",
          children: inKorean ? "내 카드 목록을 불러오지 못했습니다." : "Could not load your saved cards." }),
        activeFilter && !total && jsx("p", { className: "toast-audio-empty", children: inKorean ? "일치하는 보이스나 효과음이 없습니다." : "No voices or sounds match your filters." }),
        ...listings.map(renderSection),
        chips("voice", "Voices"),
        chips("sound", "Sounds"),
        jsxs("dialog", { className: "toast-audio-create-dialog", ref: dialog, "aria-labelledby": createTitle,
          onCancel: event => { if (saving) event.preventDefault(); }, children: [
            jsxs("header", { children: [jsx("h3", { id: createTitle, children: inKorean ? "내 보이스 또는 효과음 만들기" : "Create a voice or sound" }),
              jsx("button", { type: "button", className: "toast-audio-see-all", "aria-label": captions.close, disabled: saving,
                onClick: () => dialog.current.close(), children: icon("close") })] }),
            jsxs("form", { onSubmit: submitCard, "aria-busy": saving, children: [
              jsxs("label", { children: [inKorean ? "이름" : "Name", jsx("input", { value: draft.name, maxLength: audioCardNameLimit,
                required: true, autoFocus: true, disabled: saving, onChange: event => setDraft({ ...draft, name: event.target.value }) })] }),
              jsxs("label", { children: [inKorean ? "종류" : "Type", jsxs("select", { value: draft.type, disabled: saving,
                onChange: event => setDraft({ ...draft, type: event.target.value, category: "" }), children: [
                  jsx("option", { value: "voice", children: "Voice" }), jsx("option", { value: "sound", children: "Sound" }),
                ] })] }),
              jsxs("label", { children: [inKorean ? "카테고리" : "Category", jsxs("select", { value: draft.category, required: true, disabled: saving,
                onChange: event => setDraft({ ...draft, category: event.target.value }), children: [
                  jsx("option", { value: "", disabled: true, children: inKorean ? "카테고리를 선택하세요" : "Choose a category" }),
                  ...audioCategories[draft.type].map(tag => jsx("option", { value: tag, children: tag }, tag)),
                ] })] }),
              jsx("p", { className: "toast-audio-create-note", children: inKorean
                ? "선택한 카테고리의 오디오 프리셋을 사용합니다. 저장한 카드는 이 브라우저에서만 보입니다."
                : "Uses the selected category’s audio preset. Saved cards are visible only in this browser." }),
              saveError && jsx("p", { role: "alert", className: "toast-audio-notice", children: saveNotice }),
              jsx("button", { type: "submit", className: "toast-audio-create", disabled: saving,
                children: saving ? (inKorean ? "저장 중…" : "Saving…") : (inKorean ? "저장" : "Save") }),
            ] }),
          ] }),
    ] });
  };
}
