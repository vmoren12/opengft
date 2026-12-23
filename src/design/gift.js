/** The gift itself: validation, sample, and its journey in and out of a link. */
import { decodeSignature, decodeText, encodeSignature, encodeText } from '../core/codec.js';
import { giftText, isLang, lang, t } from '../i18n/index.js';
import { COLOR_KEYS, HEX_COLOR } from './colors.js';
import {
  CARD_DESIGNS,
  CARD_FINISHES,
  CARD_PAPERS,
  RIBBON_COLORS,
  STAMPS,
  TITLE_FONTS,
  validId,
} from './options.js';
import { PATTERNS } from './patterns.js';
import { EFFECT_IDS } from '../scene/effects.js';
import { STYLES } from './styles.js';
import { BLOCK_TEXTS, TEXT_SIZES, TEXT_SLOTS } from './texts.js';

export const LIMITS = { to: 32, from: 32, title: 60, msg: 240, url: 600, secret: 90, pt: 24 };
const MATERIAL_FINISHES = ['mate', 'satin', 'brillo'];
const HANDS = ['fina', 'caveat', 'titulo'];
const SIZES = [0, 1, 2];

/** Returns a normalised http(s) URL, or an empty string if it is not acceptable. */
export function safeUrl(value) {
  if (!value) return '';
  try {
    const text = String(value).trim();
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    const web = url.protocol === 'https:' || url.protocol === 'http:';
    if (!web || url.username || url.password || url.href.length > LIMITS.url) return '';
    return url.href;
  } catch {
    return '';
  }
}

const isRecord = (value) => !!value && typeof value === 'object';
const size = (value) =>
  value !== null && value !== '' && SIZES.includes(Number(value)) ? Number(value) : 1;

function cleanText(value, max, fallback = '', lines = false) {
  if (typeof value !== 'string') return fallback;
  const control = lines ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g;
  return value.replace(control, ' ').trim().slice(0, max) || fallback;
}

/** Everything that reaches the scene goes through here: drafts and links alike. */
export function cleanGift(raw) {
  const code = isLang(raw.lang) ? raw.lang : lang();
  return {
    lang: code,
    to: cleanText(raw.to, LIMITS.to, giftText(code, 'to')),
    from: cleanText(raw.from, LIMITS.from, giftText(code, 'from')),
    title: cleanText(raw.title, LIMITS.title, giftText(code, 'title')),
    msg: cleanText(raw.msg, LIMITS.msg),
    url: safeUrl(raw.url),
    style: Object.hasOwn(STYLES, raw.style) ? raw.style : 'atelier',
    nobrand: !!raw.nobrand,
    notag: !!raw.notag,
    rw: size(raw.rw),
    tz: size(raw.tz),
    effect: EFFECT_IDS.includes(raw.effect) ? raw.effect : 'confetti',
    design: validId(CARD_DESIGNS, raw.design, 'clasica'),
    paper: validId(CARD_PAPERS, raw.paper, 'auto'),
    face: validId(TITLE_FONTS, raw.face, 'gloock'),
    finish: validId(CARD_FINISHES, raw.finish, 'mate'),
    stamp: Object.hasOwn(STAMPS, raw.stamp) ? raw.stamp : 'none',
    bstamp: raw.bstamp === 'auto' || !Object.hasOwn(STAMPS, raw.bstamp) ? 'auto' : raw.bstamp,
    ribbon: validId(RIBBON_COLORS, raw.ribbon, 'auto'),
    secret: cleanText(raw.secret, LIMITS.secret),
    sig: (Array.isArray(raw.sig) ? raw.sig : []).slice(0, 40),
    rf: MATERIAL_FINISHES.includes(raw.rf) ? raw.rf : 'satin',
    pf: MATERIAL_FINISHES.includes(raw.pf) ? raw.pf : 'satin',
    hand: HANDS.includes(raw.hand) ? raw.hand : 'fina',
    pattern: validId(PATTERNS, raw.pattern, 'auto'),
    pt: cleanText(raw.pt, LIMITS.pt),
    col: Object.fromEntries(
      COLOR_KEYS.filter((key) => isRecord(raw.col) && HEX_COLOR.test(raw.col[key])).map((key) => [
        key,
        raw.col[key].toLowerCase(),
      ]),
    ),
    tx: Object.fromEntries(
      Object.keys(TEXT_SLOTS)
        .filter((slot) => isRecord(raw.tx) && typeof raw.tx[slot] === 'string')
        .map((slot) => [slot, cleanText(raw.tx[slot], TEXT_SLOTS[slot].max, '', !!TEXT_SLOTS[slot].block)]),
    ),
    ts: Object.fromEntries(
      BLOCK_TEXTS.filter((slot) => isRecord(raw.ts) && Object.hasOwn(TEXT_SIZES, raw.ts[slot]) && +raw.ts[slot] !== 1).map(
        (slot) => [slot, +raw.ts[slot]],
      ),
    ),
    lock: Number.isFinite(+raw.lock) && +raw.lock > 0 && +raw.lock < 41e11 ? +raw.lock : 0,
  };
}

export const emptyDraft = () => ({
  to: '', from: '', title: '', msg: '', url: '', secret: '', pt: '', style: 'atelier', sig: [], col: {}, tx: {}, ts: {},
});

export function sampleGift() {
  const text = (key) => t(`sample.${key}`);
  return cleanGift({
    lang: lang(),
    to: text('to'),
    from: text('from'),
    title: text('title'),
    msg: text('msg'),
    secret: text('secret'),
    url: 'https://www.visitlisboa.com/',
    style: 'atelier',
    stamp: 'avion',
    finish: 'foil',
  });
}

/** Short key in the link, field, and default value (left out of the link to keep it short). */
const FIELDS = [
  ['lg', 'lang'], ['t', 'to'], ['f', 'from'], ['ti', 'title'], ['m', 'msg', ''], ['u', 'url', ''],
  ['s', 'style', 'atelier'], ['w', 'rw', 1], ['e', 'effect', 'confetti'], ['nb', 'nobrand', false], ['nt', 'notag', false],
  ['d', 'design', 'clasica'], ['p', 'paper', 'auto'], ['fc', 'face', 'gloock'], ['fi', 'finish', 'mate'],
  ['st', 'stamp', 'none'], ['bs', 'bstamp', 'auto'], ['r', 'ribbon', 'auto'], ['x', 'secret', ''], ['tz', 'tz', 1],
  ['rf', 'rf', 'satin'], ['pf', 'pf', 'satin'], ['h', 'hand', 'fina'], ['pn', 'pattern', 'auto'],
];

export function giftToHash(gift, photoParam = '') {
  const out = { v: 1 };
  for (const [key, field, initial] of FIELDS) if (gift[field] !== initial) out[key] = gift[field];
  if (gift.pt && gift.pattern === 'texto') out.pt = gift.pt;
  if (gift.sig.length) out.sg = encodeSignature(gift.sig);
  if (gift.lock) out.l = Math.round(gift.lock / 6e4);
  if (Object.keys(gift.col).length) out.c = gift.col;
  if (Object.keys(gift.tx).length) out.tx = gift.tx;
  if (Object.keys(gift.ts).length) out.ts = gift.ts;
  // The end mark lets the browser of whoever receives it notice a link that was cut short.
  return `#r=${encodeText(JSON.stringify(out))}${photoParam ? `&p=${photoParam}` : ''}&z=1`;
}

/** null: there is no gift in the address · { broken: true }: there is one, but it is damaged. */
export function giftFromHash(hash) {
  if (!hash.startsWith('#r=')) return null;
  try {
    const parts = hash.match(/^#r=([A-Za-z0-9_-]{4,16000})(?:&p=([A-Za-z0-9_-]+))?&z=1$/);
    if (!parts) return { broken: true };
    const data = JSON.parse(decodeText(parts[1]));
    if (!isRecord(data)) return { broken: true };
    const raw = { pt: data.pt, col: data.c, tx: data.tx, ts: data.ts, sig: decodeSignature(data.sg) };
    for (const [key, field] of FIELDS) raw[field] = data[key];
    if (data.l) raw.lock = data.l * 6e4;
    return { gift: cleanGift(raw), photoParam: parts[2] || null };
  } catch {
    return { broken: true };
  }
}
