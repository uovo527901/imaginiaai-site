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
let displayed = "KO";
let restoreSelection;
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

function showLanguage(language, copy) {
  observer.disconnect();
  const dictionary = translations.get(language);
  for (const { entries, text, trimmed } of copy) {
    const translated = dictionary?.get(trimmed);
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
  displayed = language;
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
  return Promise.allSettled(batches.map((items) => fetchTranslationBatch(language, items, signal)));
}

async function fetchTranslationBatch(language, items, signal) {
  try {
    return await requestTranslations(language, items, signal);
  } catch {
    signal.throwIfAborted();
    await new Promise((resolve) => setTimeout(resolve, 750));
    signal.throwIfAborted();
    return requestTranslations(language, items, signal);
  }
}

async function requestTranslations(language, items, signal) {
  const response = await fetch("/api/homepage-translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "omit",
    body: JSON.stringify({ language, texts: items }),
    signal,
  });
  if (!response.ok) throw new Error("Translation request failed");
  const { translations: translated } = await response.json();
  if (!Array.isArray(translated) || translated.length !== items.length || translated.some((text) => typeof text !== "string" || !text.trim())) {
    throw new Error("Invalid translation response");
  }
  return items.map((text, index) => [text, translated[index]]);
}

async function refresh() {
  if (selected === "KO" || request) return;
  const language = selected;
  const copy = collectCopy();
  if (!translations.has(language)) translations.set(language, new Map());
  const dictionary = translations.get(language);
  const missing = [...new Set(copy.map(({ trimmed }) => trimmed))].filter((text) => !dictionary.has(text));
  if (!missing.length) {
    showLanguage(language, copy);
    showStatus("");
    return;
  }

  const controller = new AbortController();
  request = controller;
  if (language !== displayed) showStatus("번역 중…");
  try {
    const results = await fetchTranslations(language, missing, controller.signal);
    if (request !== controller) return;
    const completed = results.filter((result) => result.status === "fulfilled");
    for (const { value: pairs } of completed) {
      for (const [original, translated] of pairs) dictionary.set(original, translated);
    }
    if (!dictionary.size) {
      selected = displayed;
      restoreSelection(displayed);
      showStatus("");
      return;
    }
    const current = collectCopy();
    showLanguage(language, current);
    showStatus("");
    if (completed.length === results.length && current.some(({ trimmed }) => !dictionary.has(trimmed))) scheduleRefresh();
  } finally {
    if (request === controller) request = null;
  }
}

export function selectHomepageLanguage(language, onError) {
  if (!Object.hasOwn(homepageLanguages, language)) return;
  restoreSelection = onError;
  selected = language;
  request?.abort();
  request = null;
  clearTimeout(refreshTimer);
  if (selected === "KO") {
    showLanguage("KO", collectCopy());
    showStatus("");
  } else {
    refresh();
  }
}
