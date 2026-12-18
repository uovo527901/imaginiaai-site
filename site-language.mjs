import "./admin-session.mjs";

const languages = new Set(["ko", "en", "ja", "zh", "fr"]);

export function readSiteLanguage(fallback = "ko") {
  const language = new URLSearchParams(window.location.search).get("lang");
  return languages.has(language) ? language : fallback;
}

export function siteLanguageUrl(destination, language) {
  const url = new URL(destination, window.location.href);
  if (language === "ko" && url.pathname === "/") url.searchParams.delete("lang");
  else url.searchParams.set("lang", language);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function copyCatalog(rows, sourceLanguage, fallback) {
  const columns = [...languages].filter((language) => language !== sourceLanguage);
  const phrases = new Map(rows.trim().split("\n").map((row) => {
    const [source, ...translations] = row.split("|");
    return [source, translations];
  }));

  return (language, source, values = {}) => {
    if (typeof source !== "string") return source;
    const key = source.trim();
    const localized = phrases.get(key)?.[columns.indexOf(language)];
    const text = localized === undefined ? (fallback?.(language, source) ?? source) : source.replace(key, () => localized);
    return text.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
  };
}

export function localizeStaticPage(language, translate) {
  document.documentElement.lang = language;
  document.documentElement.translate = false;
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement?.closest("script, style, code, noscript") || !node.data.trim()
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    },
  });
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const localized = translate(node.data);
    if (localized === node.data) continue;
    node.data = localized;
    if (node.parentElement.hasAttribute("lang")) node.parentElement.lang = language;
  }

  for (const element of document.querySelectorAll("[aria-label], [alt], [title], [placeholder], meta[name=description]")) {
    for (const attribute of ["aria-label", "alt", "title", "placeholder", "content"]) {
      if (element.hasAttribute(attribute)) element.setAttribute(attribute, translate(element.getAttribute(attribute)));
    }
  }

  for (const link of document.querySelectorAll('a[href^="/"]')) {
    if (!/^\/(?:$|#|\?|academy\/|kling\/|admin-users\.html)/.test(link.getAttribute("href"))) continue;
    link.href = siteLanguageUrl(link.href, language);
  }
}
