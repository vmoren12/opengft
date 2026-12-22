/** Merges a style with the sender's choices into the final theme. */
import { luminance, mixColors, readableInk } from './colors.js';
import { RIBBON_COLORS, findById } from './options.js';
import { PATTERNS } from './patterns.js';
import { STYLES } from './styles.js';

export function resolveTheme(e) {
  const t = STYLES[e.style];
  const i = e.col || {};
  const r = findById(RIBBON_COLORS, e.ribbon);
  const a = Object.assign({}, t, {
    _d: e,
  });
  // One accent for everything: buttons, menus and, unless overridden, the paper.
  const accent = i.cta || t.accent;
  const n = i.paper || accent;
  if (n !== t.accent) {
    const h = luminance(n) < 0.3;
    const c = h ? mixColors(n, '#ffeec4', 0.78) : mixColors(n, '#2a0f18', 0.62);
    a.paper = Object.assign({}, t.paper, {
      base: n,
      base2: mixColors(n, '#000000', 0.14),
      motif: c,
    });
    a.wax = mixColors(n, '#000000', h ? 0 : 0.3);
    a.envelope = Object.assign({}, t.envelope, {
      liner: n,
    });
    a.box = Object.assign({}, t.box, {
      lining: n,
      liningMotif: c,
    });
    a.card = Object.assign({}, t.card, {
      back: n,
    });
  }
  if (i.motif) {
    a.paper = Object.assign({}, a.paper, {
      motif: i.motif,
    });
  }
  if (i.box) {
    const h = t.box.foil;
    a.box = Object.assign({}, a.box, {
      color: i.box,
      ink: mixColors(i.box, luminance(i.box) > 0.3 ? '#2a1a10' : '#fff6e2', 0.6),
      foil: h,
    });
  }
  if (i.env) {
    a.envelope = Object.assign({}, a.envelope, {
      color: i.env,
      ink: readableInk(i.env),
    });
  }
  if (i.wax) {
    a.wax = i.wax;
  }
  if (i.seal) {
    a.seal = i.seal;
  }
  if (i.tag || i.tagink || i.cord) {
    a.tag = {
      bg: i.tag || t.tag.bg,
      ink: i.tagink || (i.tag ? readableInk(i.tag) : t.tag.ink),
      string: i.cord || t.tag.string,
    };
  }
  const s = i.ribbon || r.c;
  if (s) {
    a.ribbon = Object.assign({}, t.ribbon, {
      color: s,
      sheenColor: i.ribbon ? mixColors(s, '#ffffff', 0.7) : r.s,
      metalness: Math.min(t.ribbon.metalness, 0.3),
    });
  }
  const o = PATTERNS.find((h) => h.id === e.pattern);
  if (o && o.f) {
    a.drawPattern = o.f;
  }
  if (n !== t.accent || s || i.motif) {
    a.confetti = [
      a.paper.motif,
      a.ribbon.color,
      a.paper.base,
      mixColors(a.paper.base, '#ffffff', 0.5),
      '#ffffff',
    ];
  }
  const l = accent;
  a.rf = e.rf;
  a.pf = e.pf;
  a.cta = {
    bg: l,
    ink: 1.05 / (luminance(l) + 0.05) >= 4.3 ? '#ffffff' : '#1c1014',
  };
  return a;
}
