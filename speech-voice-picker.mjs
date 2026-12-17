import { copyCatalog } from "./site-language.mjs";

const copy = copyCatalog(`
이름으로 보이스 검색|Search voices by name|声を名前で検索|按名称搜索声音|Rechercher une voix par nom
검색 결과가 없습니다.|No matching voices.|一致する声がありません。|没有匹配的声音。|Aucune voix trouvée.
저장된 샘플이 없어 미리듣기를 사용할 수 없습니다.|Previews are unavailable until samples are ready.|保存されたサンプルがないため試聴できません。|暂无可试听的音频样本。|Les extraits ne sont pas encore disponibles.
{voice} 미리듣기|Preview {voice}|{voice}を試聴|试听{voice}|Écouter {voice}
{voice} 미리듣기 정지|Stop previewing {voice}|{voice}の試聴を停止|停止试听{voice}|Arrêter l’extrait de {voice}
보이스 선택|Select a voice|音声を選択|选择声音|Choisir une voix
`, "ko");

const normalize = value => value.normalize("NFKC").toLowerCase().trim();
const voiceLabel = ({ category, name, gender, age }) => `[${category}] ${name} · ${gender} ${age}`;

export function createSpeechVoicePicker(React, jsx, jsxs) {
  return function SpeechVoicePicker({ voice, setVoice, voices, language, busy, active, label, pauseResult, onPreviewError }) {
    const [query, setQuery] = React.useState("");
    const [open, setOpen] = React.useState(false);
    const [playing, setPlaying] = React.useState("");
    const trigger = React.useRef(null);
    const menu = React.useRef(null);
    const search = React.useRef(null);
    const preview = React.useRef(null);
    const id = React.useId();
    const text = (source, values) => copy(language, source, values);
    const selected = voices.find(choice => choice.id === voice);
    const matches = voices.filter(choice => normalize(choice.name).includes(normalize(query)));
    const groups = [...new Set(matches.map(choice => choice.category))];
    const hasSamples = voices.some(choice => choice.previewUrl);

    const releasePreview = React.useCallback(() => {
      const audio = preview.current;
      if (!audio) return;
      preview.current = null;
      audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }, []);
    const stopPreview = React.useCallback(() => {
      releasePreview();
      setPlaying("");
    }, [releasePreview]);
    React.useEffect(() => releasePreview, [releasePreview]);
    React.useEffect(() => { if (busy || !active) stopPreview(); }, [busy, active, stopPreview]);

    function togglePreview(choice) {
      if (playing === choice.id) return stopPreview();
      stopPreview();
      pauseResult();
      setVoice(choice.id);
      const audio = new Audio(choice.previewUrl);
      preview.current = audio;
      setPlaying(choice.id);
      audio.onended = () => { if (preview.current === audio) stopPreview(); };
      const failed = () => {
        if (preview.current !== audio) return;
        stopPreview();
        onPreviewError();
      };
      audio.onerror = failed;
      audio.play().catch(failed);
    }

    function place() {
      const bounds = trigger.current.getBoundingClientRect();
      const viewport = window.visualViewport;
      const margin = 8;
      const left = (viewport?.offsetLeft ?? 0) + margin;
      const top = (viewport?.offsetTop ?? 0) + margin;
      const right = left + (viewport?.width ?? document.documentElement.clientWidth) - 2 * margin;
      const bottom = top + (viewport?.height ?? document.documentElement.clientHeight) - 2 * margin;
      const width = Math.min(Math.max(bounds.width, 296), right - left);
      const belowStart = Math.max(top, bounds.bottom + margin);
      const aboveEnd = Math.min(bottom, bounds.top - margin);
      const below = bottom - belowStart;
      const above = aboveEnd - top;
      const flip = below < 350 && above > below;
      Object.assign(menu.current.style, {
        left: `${Math.max(left, Math.min(bounds.left, right - width))}px`,
        width: `${width}px`,
        top: flip ? "auto" : `${belowStart}px`,
        bottom: flip ? `${document.documentElement.clientHeight - aboveEnd}px` : "auto",
        maxHeight: `${Math.min(380, Math.max(0, flip ? above : below))}px`,
      });
    }

    React.useEffect(() => {
      const panel = menu.current;
      function toggle() {
        const expanded = panel.matches(":popover-open");
        setOpen(expanded);
        if (expanded) search.current.focus({ preventScroll: true });
        else setQuery("");
      }
      panel.addEventListener("toggle", toggle);
      return () => panel.removeEventListener("toggle", toggle);
    }, []);

    React.useEffect(() => {
      if (!open) return;
      const viewport = window.visualViewport;
      const reposition = event => { if (!(event.target instanceof Node) || !menu.current.contains(event.target)) place(); };
      window.addEventListener("scroll", reposition, true);
      window.addEventListener("resize", place);
      viewport?.addEventListener("resize", place);
      viewport?.addEventListener("scroll", place);
      return () => {
        window.removeEventListener("scroll", reposition, true);
        window.removeEventListener("resize", place);
        viewport?.removeEventListener("resize", place);
        viewport?.removeEventListener("scroll", place);
      };
    }, [open]);

    function dismiss() {
      menu.current.hidePopover();
      trigger.current.focus({ preventScroll: true });
    }

    const searchLabel = text("이름으로 보이스 검색");
    return jsxs("div", { className: "tts-voice-picker", children: [
      jsx("span", { id: `${id}-label`, children: label }),
      jsxs("button", { ref: trigger, type: "button", className: "tts-voice-trigger", popoverTarget: id, onClick: place,
        "aria-expanded": open, "aria-controls": id, "aria-labelledby": `${id}-label ${id}-value`, disabled: busy, children: [
          jsx("span", { id: `${id}-value`, children: selected ? voiceLabel(selected) : text("보이스 선택") }),
          jsx("svg", { viewBox: "0 0 16 16", "aria-hidden": true, children: jsx("path", { d: "m4 6 4 4 4-4" }) }),
        ] }),
      jsxs("div", { ref: menu, id, popover: "auto", className: "tts-voice-menu", "aria-labelledby": `${id}-label`,
        onKeyDown: event => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          dismiss();
        }, children: [
          jsx("input", { type: "search", ref: search, value: query, "aria-label": searchLabel, placeholder: searchLabel,
            onChange: event => setQuery(event.target.value), onKeyDown: event => { if (event.key === "Enter") event.preventDefault(); } }),
          voices.length > 0 && !hasSamples && jsx("p", { id: `${id}-preview-note`, className: "tts-voice-note", children: text("저장된 샘플이 없어 미리듣기를 사용할 수 없습니다.") }),
          jsx("div", { className: "tts-voice-list", children: matches.length === 0
            ? jsx("p", { role: "status", className: "tts-voice-note", children: text("검색 결과가 없습니다.") })
            : groups.map(group => {
              const choices = matches.filter(choice => choice.category === group);
              return jsxs("section", { "aria-labelledby": `${id}-${group}`, children: [
                jsx("h3", { id: `${id}-${group}`, children: group }),
                ...choices.map(choice => {
                  const isPlaying = playing === choice.id;
                  return jsxs("div", { className: "tts-voice-row", children: [
                    jsxs("button", { type: "button", className: "tts-voice-option", "aria-pressed": voice === choice.id,
                      disabled: busy, onClick: () => { if (voice !== choice.id) stopPreview(); setVoice(choice.id); dismiss(); }, children: [
                        jsx("span", { className: "tts-voice-check", "aria-hidden": true, children: voice === choice.id ? "✓" : "" }),
                        jsx("span", { children: voiceLabel(choice) }),
                      ] }),
                    jsx("button", { type: "button", className: "tts-voice-preview", disabled: busy || !choice.previewUrl,
                      "aria-label": text(isPlaying ? "{voice} 미리듣기 정지" : "{voice} 미리듣기", { voice: choice.name }),
                      "aria-describedby": hasSamples ? undefined : `${id}-preview-note`, onClick: () => togglePreview(choice), children: isPlaying ? "■" : "▶" }),
                  ] }, choice.id);
                }),
              ] }, group);
            }),
          }),
        ],
      }),
    ] });
  };
}
