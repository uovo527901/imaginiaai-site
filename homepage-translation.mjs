import { homepageLanguages, translationLimits } from "./homepage-languages.mjs";

const excluded = 'script, style, noscript, template, code, pre, [translate="no"]';
const textAttributes = ["alt", "aria-label", "placeholder", "title"];
const originals = new WeakMap();
const translations = new Map();
const observer = new MutationObserver((records) => {
  if (records.some(({ target }) => !(target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement)?.closest(excluded))) {
    scheduleRefresh();
  }
});
let selected = "KO";
let bundledCopy;
let attempted = new Set();
let request;
let refreshTimer;

function observe() {
  observer.observe(document.body, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: textAttributes,
  });
}

function originalEntry(node, attribute = "") {
  const current = attribute ? node.getAttribute(attribute) : node.data;
  if (current === null) {
    originals.get(node)?.delete(attribute);
    return null;
  }
  if (!originals.has(node)) originals.set(node, new Map());
  const entries = originals.get(node);
  let entry = entries.get(attribute);
  if (!entry || entry.rendered !== current) {
    entry = { node, attribute, original: current, rendered: current };
    entries.set(attribute, entry);
  }
  return entry;
}

function collectCopy() {
  const copy = [];
  const add = (entries) => {
    if (!entries.length) return;
    const text = entries.map((entry) => entry.original).join("");
    const trimmed = text.trim();
    if (trimmed.length <= translationLimits.perText && /\p{L}/u.test(trimmed) &&
        !/^(?:ImaginiaAI|Kling Studio)$|[@]|(?:https?|blob):\/\//i.test(trimmed)) copy.push({ entries, text, trimmed });
  };
  for (const root of document.querySelectorAll("#root, #imaginia-login-modal")) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.parentElement.closest("textarea, option:not([value])") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
      return node.matches(excluded) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    });
    const grouped = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (!grouped.has(node)) add([originalEntry(node)]);
      } else {
        if (node.hasAttribute("data-home-translation-parts")) {
          const parts = [node.firstChild, node.lastElementChild?.firstChild].filter((part) => part?.nodeType === Node.TEXT_NODE);
          parts.forEach((part) => grouped.add(part));
          add(parts.map((part) => originalEntry(part)));
        }
        for (const attribute of textAttributes) {
          const entry = originalEntry(node, attribute);
          if (entry) add([entry]);
        }
      }
    }
  }
  return copy;
}

function writeEntry(entry, next) {
  if (entry.rendered === next) return;
  if (entry.attribute) entry.node.setAttribute(entry.attribute, next);
  else entry.node.data = next;
  entry.rendered = next;
}

function showLanguage(language, copy, fallback) {
  observer.disconnect();
  const dictionary = translations.get(language);
  for (const { entries, text, trimmed } of copy) {
    const translated = dictionary?.get(trimmed) ?? fallback?.(language, trimmed);
    if (!translated || translated === trimmed) {
      entries.forEach((entry) => writeEntry(entry, entry.original));
    } else if (entries.length === 1) {
      writeEntry(entries[0], text.replace(trimmed, () => translated));
    } else {
      writeEntry(entries[0], translated);
      entries.slice(1).forEach((entry) => writeEntry(entry, ""));
    }
  }
  document.documentElement.lang = language.toLowerCase();
  if (language !== "KO") observe();
}

function showStatus(message) {
  const status = document.getElementById("homepage-language-status");
  if (status && status.textContent !== message) status.textContent = message;
}

function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh, 100);
}

async function fetchTranslations(language, texts, signal) {
  const batches = [];
  let batch = [];
  let characters = 0;
  for (const text of texts) {
    if (batch.length >= translationLimits.texts || characters + text.length > translationLimits.characters) {
      batches.push(batch);
      batch = [];
      characters = 0;
    }
    batch.push(text);
    characters += text.length;
  }
  if (batch.length) batches.push(batch);
  return Promise.allSettled(batches.map((items) => requestTranslations(language, items, signal)));
}

async function requestTranslations(language, items, signal) {
  const response = await fetch("/api/homepage-translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ language, texts: items }),
    signal,
  });
  if (!response.ok) throw new Error("Translation request failed");
  const { translations: translated } = await response.json();
  if (!Array.isArray(translated) || translated.length !== items.length ||
      translated.some((text) => text !== null && (typeof text !== "string" || !text.trim()))) {
    throw new Error("Invalid translation response");
  }
  return items.map((text, index) => [text, translated[index]]);
}

async function refresh() {
  if (selected === "KO") return;
  const language = selected;
  const tried = attempted;
  bundledCopy ??= import("./homepage-translations.mjs").then((module) => module.translateBundledHomepageText).catch(() => null);
  const fallback = await bundledCopy;
  if (attempted !== tried) return;

  const copy = collectCopy();
  if (!translations.has(language)) translations.set(language, new Map());
  const dictionary = translations.get(language);
  if (fallback || dictionary.size) {
    showLanguage(language, copy, fallback);
    showStatus("");
  }
  if (request) return;

  const needsTranslation = (text) => !tried.has(text) && !dictionary.has(text);
  const missing = [...new Set(copy.map(({ trimmed }) => trimmed))].filter(needsTranslation);
  if (!missing.length) return;
  missing.forEach((text) => tried.add(text));
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  request = controller;
  try {
    const results = await fetchTranslations(language, missing, controller.signal);
    if (request !== controller) return;
    for (const { status, value: pairs } of results) {
      if (status !== "fulfilled") continue;
      for (const [original, translated] of pairs) {
        if (translated !== null) dictionary.set(original, translated);
      }
    }
    const current = collectCopy();
    if (fallback || dictionary.size) showLanguage(language, current, fallback);
    if (current.some(({ trimmed }) => needsTranslation(trimmed))) scheduleRefresh();
  } finally {
    clearTimeout(timeout);
    if (request === controller) {
      request = null;
      showStatus("");
    }
  }
}

export function selectHomepageLanguage(language) {
  if (!Object.hasOwn(homepageLanguages, language)) return;
  selected = language;
  attempted = new Set();
  request?.abort();
  request = null;
  clearTimeout(refreshTimer);
  if (selected === "KO") {
    showLanguage("KO", collectCopy());
    showStatus("");
  } else {
    showStatus("번역 중…");
    refresh();
  }
}
