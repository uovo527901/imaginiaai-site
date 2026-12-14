import { mobileDeepLLanguages } from "./mobile-home-languages.mjs";

export const homeLanguageCookie = "toast_home_language";
export const isHomeLanguage = language => typeof language === "string" && Object.hasOwn(mobileDeepLLanguages, language);

export function readHomeLanguage() {
  const params = new URLSearchParams(window.location.search);
  const stored = document.cookie.split(/;\s*/).find(cookie => cookie.startsWith(`${homeLanguageCookie}=`))?.slice(homeLanguageCookie.length + 1);
  return [params.get("deepl"), params.get("lang"), stored].find(isHomeLanguage) ?? "en";
}

export function homeLanguageUrl(destination, language, native) {
  const url = new URL(destination, window.location.href);
  url.searchParams.delete(native ? "deepl" : "lang");
  url.searchParams.set(native ? "lang" : "deepl", language);
  return `${url.pathname}${url.search}${url.hash}`;
}

let save = Promise.resolve();

export function saveHomeLanguage(language) {
  save = save.then(() => fetch("/api/home-language", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(language), keepalive: true,
  })).catch(() => {});
}
