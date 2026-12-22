/** Tiny i18n: Catalan, Spanish and English, with no dependencies. */
import ca from './ca.js';
import en from './en.js';
import es from './es.js';

const DICTIONARIES = { ca, es, en };
export const LANGS = Object.keys(DICTIONARIES);
const STORAGE_KEY = 'opengft-lang';

let current = 'en';
const listeners = new Set();

export const isLang = (code) => LANGS.includes(code);
export const lang = () => current;

const lookup = (dict, path) => path.split('.').reduce((node, key) => node && node[key], dict);
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');

/** Interface text, in the language of whoever is looking at the screen. */
export function t(key, vars = {}) {
  const text = lookup(DICTIONARIES[current], key) ?? lookup(en, key);
  return text === undefined ? key : fill(text, vars);
}

export const inEveryLang = (key) => LANGS.map((code) => lookup(DICTIONARIES[code], key));

/** Text printed on the gift, in the language it was written in. */
export function giftText(code, key, vars = {}) {
  const dict = DICTIONARIES[code] || DICTIONARIES[current];
  return fill(dict.gift[key], vars);
}

function storedLang() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Order: explicit choice, the gift's language, the browser's language, English. */
export function detectLang(giftLang) {
  const browser = (navigator.languages || [navigator.language]).map((l) => String(l).slice(0, 2));
  return [storedLang(), giftLang, ...browser].find(isLang) || 'en';
}

export function setLang(code, { remember = false } = {}) {
  if (!isLang(code)) return;
  current = code;
  document.documentElement.lang = code;
  if (remember) {
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* private mode: the choice lasts for this visit */
    }
  }
  translate(document);
  listeners.forEach((listener) => listener(code));
}

export const onLangChange = (listener) => listeners.add(listener);

/** Fills every element marked with data-t, data-t-label (aria-label) or data-t-placeholder. */
export function translate(root) {
  root.querySelectorAll('[data-t]').forEach((el) => {
    el.textContent = t(el.dataset.t);
  });
  root.querySelectorAll('[data-t-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.tLabel));
  });
  root.querySelectorAll('[data-t-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.tPlaceholder);
  });
}
