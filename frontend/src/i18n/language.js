import { useSyncExternalStore } from "react";

import { setDictionary } from "./translate";

export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "so", label: "Soomaali" },
];

const STORAGE_KEY = "language";
const listeners = new Set();
let current = "en";

function readStoredLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.some(({ value }) => value === stored) ? stored : "en";
  } catch {
    return "en";
  }
}

/** The Somali dictionary is downloaded only when it is needed. */
async function applyLanguage(language) {
  const dictionary = language === "so" ? (await import("./so.json")).default : null;
  setDictionary(dictionary);
  current = language;
  document.documentElement.lang = language;
}

/** Call before the first render. English is used if the dictionary cannot be loaded. */
export async function initLanguage() {
  const stored = readStoredLanguage();
  if (stored === "en") return;
  try {
    await applyLanguage(stored);
  } catch {
    // Stay in English.
  }
}

export async function setLanguage(language) {
  if (language === current) return;
  await applyLanguage(language);
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useLanguage = () => useSyncExternalStore(subscribe, () => current);
