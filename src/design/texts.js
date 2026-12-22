/** Editable texts of the gift. Defaults follow the language the gift was written in. */
import { giftText } from '../i18n/index.js';

export function initialOf(name) {
  const letter = String(name || '')
    .trim()
    .match(/\p{L}/u);
  return letter ? letter[0].toLocaleUpperCase() : 'O';
}

const def = (key) => (g) => giftText(g.lang, key, g);
const isPass = (g) => g.design === 'pase';

/** max: characters allowed · def: default text · on: whether it applies to this gift */
export const TEXT_SLOTS = {
  head: { max: 40, def: (g) => (isPass(g) ? g.to : giftText(g.lang, 'head', g)) },
  sign: { max: 32, def: (g) => g.from },
  mark: {
    max: 18,
    def: def('mark'),
    on: (g) => g.stamp !== 'none' && ['clasica', 'postal', 'pase'].includes(g.design),
  },
  pase1: { max: 24, def: def('pase1'), on: isPass },
  pase2: { max: 24, def: def('pase2'), on: isPass },
  pase3: { max: 24, def: def('pase3'), on: isPass },
  bhead: { max: 34, def: (g) => (g.secret ? giftText(g.lang, 'bhead', g) : '') },
  foil: { max: 22, def: def('foil'), on: (g) => !!g.secret },
  btext: { max: 60, def: () => '' },
  cta: { max: 26, def: def('cta') },
  tag1: { max: 14, def: def('tag1') },
  tag2: { max: 24, def: (g) => g.to },
  tag3: { max: 14, def: def('tag3') },
  tag4: { max: 24, def: (g) => g.from },
  ring: { max: 22, def: def('ring') },
  box1: { max: 28, def: def('box1') },
  box2: { max: 30, def: def('box2') },
  lid: { max: 46, def: def('lid') },
  env: { max: 24, def: (g) => g.to },
  brand: { max: 14, def: (g) => initialOf(g.from), on: (g) => g.nobrand },
  seal: { max: 2, def: (g) => initialOf(g.from), on: (g) => g.nobrand },
};

/** Texts that only repeat a name: the studio edits the name once, and it changes everywhere. */
export const NAME_TEXTS = ['sign', 'tag2', 'tag4', 'env'];

export const textOf = (gift, slot) =>
  gift.tx && Object.hasOwn(gift.tx, slot) ? gift.tx[slot] : TEXT_SLOTS[slot].def(gift);

/** The small mark printed on the card, the tag and the lid: ours, or the sender's own word. */
export const brandOf = (gift) => (gift.nobrand ? textOf(gift, 'brand') : 'opengft');
