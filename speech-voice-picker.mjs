import { voicesById } from "./home-audio-voices.mjs";
import { copyCatalog } from "./site-language.mjs";

const copy = copyCatalog(`
여성|Female|女性|女声|Voix féminines
남성|Male|男性|男声|Voix masculines
어린이|Children|子供|儿童|Enfants
노인|Seniors|シニア|老人|Seniors
아나운서·성우|Announcers & voice actors|アナウンサー・声優|播音员与配音演员|Annonceurs et comédiens
애니|Anime|アニメ|动漫|Anime
캐릭터|Characters|キャラクター|角色|Personnages
이름으로 보이스 검색|Search voices by name|声を名前で検索|按名称搜索声音|Rechercher une voix par nom
검색 결과가 없습니다.|No matching voices.|一致する声がありません。|没有匹配的声音。|Aucune voix trouvée.
저장된 샘플이 없어 미리듣기를 사용할 수 없습니다.|Previews are unavailable until samples are ready.|保存されたサンプルがないため試聴できません。|暂无可试听的音频样本。|Les extraits ne sont pas encore disponibles.
{voice} 미리듣기|Preview {voice}|{voice}を試聴|试听{voice}|Écouter {voice}
{language} 미지원|Does not support {language}|{language}に未対応|不支持{language}|{language} non pris en charge
`, "ko");

const groups = ["여성", "남성", "어린이", "노인", "아나운서·성우", "애니", "캐릭터"];

function groupVoice({ id, tags = [], base }) {
  if (id === "child") return "어린이";
  if (id === "grandfather" || id === "grandmother") return "노인";
  if (/announcer|narrator|trailer-voice|voice-actor/.test(id)) return "아나운서·성우";
  if (/anime|kawaii/.test(id)) return "애니";
  if (tags.some(tag => ["Fantasy", "Horror", "Robotic", "Devices", "Funny"].includes(tag))) return "캐릭터";
  return base === "Roger" ? "남성" : "여성";
}

export function supportsSpeechLanguage(voice, language) {
  return !!voice && (!voice.languages || voice.languages.includes(language));
}

const normalize = value => value.normalize("NFKC").toLowerCase().trim();

export function createSpeechVoicePicker(React, jsx, jsxs) {
  return function SpeechVoicePicker({ voice, setVoice, speechLanguage, language, busy, personalCards, label, speechLabel, standardName }) {
    const [query, setQuery] = React.useState("");
    const [open, setOpen] = React.useState(false);
    const trigger = React.useRef(null);
    const menu = React.useRef(null);
    const search = React.useRef(null);
    const id = React.useId();
    const text = (source, values) => copy(language, source, values);
    const nameOf = choice => ["female", "male"].includes(choice.id) ? standardName(choice.ko) : language === "ko" ? choice.ko : choice.en;
    const selected = voicesById.get(voice);
    const unsupported = text("{language} 미지원", { language: speechLabel });
    const aliases = new Map();
    for (const card of personalCards) {
      if (card.type !== "voice") continue;
      if (!aliases.has(card.preset)) aliases.set(card.preset, new Set());
      aliases.get(card.preset).add(card.en);
    }
    const matches = [...voicesById.values()].filter(choice =>
      [choice.ko, choice.en, nameOf(choice), ...(aliases.get(choice.id) ?? [])].some(name => normalize(name).includes(normalize(query))));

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
          jsx("span", { id: `${id}-value`, children: nameOf(selected) }),
          jsx("svg", { viewBox: "0 0 16 16", "aria-hidden": true, children: jsx("path", { d: "m4 6 4 4 4-4" }) }),
        ] }),
      !supportsSpeechLanguage(selected, speechLanguage) && jsx("small", { role: "status", children: unsupported }),
      jsxs("div", { ref: menu, id, popover: "auto", className: "tts-voice-menu", "aria-labelledby": `${id}-label`,
        onKeyDown: event => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          dismiss();
        }, children: [
          jsx("input", { type: "search", ref: search, value: query, "aria-label": searchLabel, placeholder: searchLabel,
            onChange: event => setQuery(event.target.value), onKeyDown: event => { if (event.key === "Enter") event.preventDefault(); } }),
          jsx("p", { id: `${id}-preview-note`, className: "tts-voice-note", children: text("저장된 샘플이 없어 미리듣기를 사용할 수 없습니다.") }),
          jsx("div", { className: "tts-voice-list", children: matches.length === 0
            ? jsx("p", { role: "status", className: "tts-voice-note", children: text("검색 결과가 없습니다.") })
            : groups.map(group => {
              const choices = matches.filter(choice => groupVoice(choice) === group);
              return choices.length > 0 && jsxs("section", { "aria-labelledby": `${id}-${group}`, children: [
                jsx("h3", { id: `${id}-${group}`, children: text(group) }),
                ...choices.map(choice => {
                  const name = nameOf(choice);
                  const alternativeNames = [...(aliases.get(choice.id) ?? [])].filter(alias => alias !== name);
                  return jsxs("div", { className: "tts-voice-row", children: [
                    jsxs("button", { type: "button", className: "tts-voice-option", "aria-pressed": voice === choice.id,
                      disabled: busy || !supportsSpeechLanguage(choice, speechLanguage), onClick: () => { setVoice(choice.id); dismiss(); }, children: [
                        jsx("span", { className: "tts-voice-check", "aria-hidden": true, children: voice === choice.id ? "✓" : "" }),
                        jsxs("span", { children: [name,
                          alternativeNames.length > 0 && jsx("small", { children: alternativeNames.join(", ") }),
                          !supportsSpeechLanguage(choice, speechLanguage) && jsx("small", { children: unsupported }),
                        ] }),
                      ] }),
                    jsx("button", { type: "button", className: "tts-voice-preview", disabled: true,
                      "aria-label": text("{voice} 미리듣기", { voice: name }), "aria-describedby": `${id}-preview-note`, children: "▶" }),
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
