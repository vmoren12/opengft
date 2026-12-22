/** Entry point: picks the language, waits for the fonts and starts the app. */
import { App } from './app.js';
import { FONT_SANS, FONT_SCRIPT, FONT_SERIF } from './design/canvas.js';
import { giftFromHash, sampleGift } from './design/gift.js';
import { textOf } from './design/texts.js';
import { detectLang, setLang, t } from './i18n/index.js';

const FONT_TIMEOUT = 2500;

function loadFonts() {
  const fonts = [
    `48px ${FONT_SERIF}`,
    `400 20px ${FONT_SANS}`,
    `500 20px ${FONT_SANS}`,
    `600 20px ${FONT_SANS}`,
    `60px ${FONT_SCRIPT}`,
    "60px 'Caveat'",
    "60px 'Bagel Fat One'",
  ];
  const timeout = new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT));
  return Promise.race([Promise.allSettled(fonts.map((font) => document.fonts.load(font))), timeout]);
}

/** Without WebGL the gift is still delivered, as a plain card. */
function showPlainGift(gift) {
  const root = document.getElementById('fallback');
  const set = (name, text) => {
    root.querySelector(`[data-f=${name}]`).textContent = text;
  };
  document.body.classList.add('no-webgl');
  root.hidden = false;
  set('to', textOf(gift, 'head'));
  set('title', gift.title);
  set('msg', gift.msg);
  set('from', gift.from);
  set('url', textOf(gift, 'cta') || t('ui.openGift'));
  const link = root.querySelector('[data-f=url]');
  link.hidden = !gift.url;
  if (gift.url) link.href = gift.url;
}

const shared = giftFromHash(location.hash);
setLang(detectLang(shared && shared.gift && shared.gift.lang));
await loadFonts();
try {
  await new App(shared).ready;
} catch (error) {
  console.error(error);
  showPlainGift((shared && shared.gift) || sampleGift());
}
document.getElementById('loading').hidden = true;

// Pasting another gift over this one only changes the hash: start again with it.
addEventListener('hashchange', () => location.reload());
