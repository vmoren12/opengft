/** 2D canvas helpers: grain, folds, seams, fonts and masks. */
import { seededRandom } from '../core/math.js';

export function randomFor(e) {
  return seededRandom(e);
}

export const FONT_SERIF = "'Gloock', Georgia, serif";

export const FONT_SANS = "'Hanken Grotesk', system-ui, sans-serif";

export const FONT_SCRIPT = "'Mrs Saint Delafield', 'Snell Roundhand', cursive";

export function createCanvas(e, t) {
  const i = document.createElement('canvas');
  i.width = Math.max(2, Math.round(e));
  i.height = Math.max(2, Math.round(t));
  return i;
}

let grainTile = null;

function getGrainTile() {
  if (grainTile) {
    return grainTile;
  }
  const e = createCanvas(128, 128);
  const t = e.getContext('2d');
  const i = t.createImageData(128, 128);
  for (let r = 0; r < i.data.length; r += 4) {
    const a = 110 + Math.random() * 145;
    i.data[r] = i.data[r + 1] = i.data[r + 2] = a;
    i.data[r + 3] = 255;
  }
  t.putImageData(i, 0, 0);
  return (grainTile = e);
}

export function paintGrain(e, t, i, r, a = 1) {
  for (let s = 0; s < 26; s++) {
    const o = r() * t;
    const l = r() * i;
    const h = (0.2 + r() * 0.5) * Math.max(t, i);
    const c = e.createRadialGradient(o, l, 0, o, l, h);
    const d = r() < 0.5;
    c.addColorStop(0, d ? `rgba(0,0,0,${0.05 * a})` : `rgba(255,255,255,${0.04 * a})`);
    c.addColorStop(1, 'rgba(0,0,0,0)');
    e.fillStyle = c;
    e.fillRect(0, 0, t, i);
  }
  e.save();
  e.globalAlpha = 0.07 * a;
  e.globalCompositeOperation = 'overlay';
  e.fillStyle = e.createPattern(getGrainTile(), 'repeat');
  e.fillRect(0, 0, t, i);
  e.restore();
  e.save();
  e.lineCap = 'round';
  const n = Math.floor(((t * i) / 900) * a);
  for (let s = 0; s < n; s++) {
    const o = r() * t;
    const l = r() * i;
    const h = r() * Math.PI;
    const c = 2 + r() * 7;
    e.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
    e.lineWidth = 0.6 + r() * 0.6;
    e.beginPath();
    e.moveTo(o, l);
    e.quadraticCurveTo(
      o + Math.cos(h) * c * 0.5 + r() * 2,
      l + Math.sin(h) * c * 0.5,
      o + Math.cos(h) * c,
      l + Math.sin(h) * c,
    );
    e.stroke();
  }
  e.restore();
}

export function paintEdgeWear(e, t, i, r = 1) {
  const a = Math.min(t, i) * 0.05;
  const n = [
    [0, 0, 0, a, 0, 0, t, a],
    [0, i, 0, i - a, 0, i - a, t, a],
    [0, 0, a, 0, 0, 0, a, i],
    [t, 0, t - a, 0, t - a, 0, a, i],
  ];
  for (let [s, o, l, h, c, d, u, p] of n) {
    const v = e.createLinearGradient(s, o, l, h);
    v.addColorStop(0, `rgba(0,0,0,${0.16 * r})`);
    v.addColorStop(1, 'rgba(0,0,0,0)');
    e.fillStyle = v;
    e.fillRect(c, d, u, p);
  }
  e.strokeStyle = `rgba(255,255,255,${0.22 * r})`;
  e.lineWidth = 2;
  e.strokeRect(1, 1, t - 2, i - 2);
}

export function paintFold(e, t, i, r, a, n) {
  e.save();
  e.lineCap = 'round';
  e.strokeStyle = 'rgba(0,0,0,0.16)';
  e.lineWidth = n * 0.008;
  e.beginPath();
  e.moveTo(t, i);
  e.lineTo(r, a);
  e.stroke();
  e.strokeStyle = 'rgba(255,255,255,0.14)';
  e.lineWidth = n * 0.004;
  e.beginPath();
  e.moveTo(t + 2, i + 1);
  e.lineTo(r + 2, a + 1);
  e.stroke();
  e.restore();
}

export function paintSeam(e, t, i, r, a) {
  const n = [];
  for (let o = -4; o <= t + 4; o += 6) {
    n.push([o, i + Math.sin(o * 0.03) * 0.8 + (a() - 0.5) * 0.8]);
  }
  e.save();
  const s = e.createLinearGradient(0, i, 0, i + r * 0.05);
  s.addColorStop(0, 'rgba(0,0,0,0.30)');
  s.addColorStop(1, 'rgba(0,0,0,0)');
  e.fillStyle = s;
  e.fillRect(0, i, t, r * 0.05);
  e.strokeStyle = 'rgba(255,255,255,0.35)';
  e.lineWidth = Math.max(1.2, r * 0.004);
  e.beginPath();
  n.forEach(([o, l], h) => (h ? e.lineTo(o, l) : e.moveTo(o, l)));
  e.stroke();
  e.restore();
}

export function paperBumpCanvas() {
  const e = createCanvas(256, 256);
  const t = e.getContext('2d');
  t.fillStyle = '#808080';
  t.fillRect(0, 0, 256, 256);
  t.globalAlpha = 0.5;
  t.drawImage(getGrainTile(), 0, 0, 256, 256);
  t.globalAlpha = 1;
  const i = randomFor(7);
  for (let r = 0; r < 14; r++) {
    const a = i() * 256;
    const n = i() * 256;
    const s = i() * Math.PI;
    const o = 30 + i() * 90;
    t.strokeStyle = `rgba(${i() < 0.5 ? '255,255,255' : '0,0,0'},0.18)`;
    t.lineWidth = 1 + i() * 2;
    t.beginPath();
    t.moveTo(a, n);
    t.lineTo(a + Math.cos(s) * o, n + Math.sin(s) * o);
    t.stroke();
  }
  return e;
}

export function tornEdgeMask() {
  const e = createCanvas(64, 256);
  const t = e.getContext('2d');
  const i = t.createImageData(64, 256);
  const r = randomFor(31);
  const a = (o) => {
    const l = randomFor(o);
    const h = [];
    let c = 0;
    let d = 0;
    for (let u = 0; u < 256; u++) {
      d += (l() - 0.5) * 0.9;
      d *= 0.9;
      c += d * 0.35;
      c *= 0.96;
      h.push(c + (l() < 0.04 ? l() * 2.5 : 0));
    }
    return h;
  };
  const n = a(41);
  const s = a(57);
  for (let o = 0; o < 256; o++) {
    for (let l = 0; l < 64; l++) {
      const h = (o * 64 + l) * 4;
      const c = 7 + n[o];
      const d = 57 - s[o];
      const u = l <= c - 1 || l >= d + 1 ? 0 : l < c || l > d ? 140 : 255;
      i.data[h] = i.data[h + 1] = i.data[h + 2] = 255;
      i.data[h + 3] = u;
    }
  }
  t.putImageData(i, 0, 0);
  return e;
}

export function contactShadowCanvas() {
  const e = createCanvas(256, 256);
  const t = e.getContext('2d');
  const i = t.createRadialGradient(256 / 2, 256 / 2, 0, 256 / 2, 256 / 2, 256 / 2);
  i.addColorStop(0, 'rgba(0,0,0,0.55)');
  i.addColorStop(0.45, 'rgba(0,0,0,0.25)');
  i.addColorStop(1, 'rgba(0,0,0,0)');
  t.fillStyle = i;
  t.fillRect(0, 0, 256, 256);
  return e;
}

export function fitFont(e, t, i, r, a, n) {
  let s = r;
  do ((e.font = `${n} ${s}px ${a}`), (s -= 4));
  while (e.measureText(t).width > i && s > 20);
}

export function wrapLines(e, t, i) {
  const r = String(t).split(/\s+/).filter(Boolean);
  const a = [];
  let n = '';
  for (let s of r) {
    const o = n ? n + ' ' + s : s;
    if (e.measureText(o).width > i && n) {
      a.push(n);
      n = s;
    } else {
      n = o;
    }
  }
  if (n) {
    a.push(n);
  }
  return a;
}

/** Wraps a text of one or more lines, shrinking it until it fits. Leaves the font set. */
export function fitBlock(g, text, { size, font, width, height, leading = 1.25 }) {
  for (let px = size; ; px *= 0.94) {
    g.font = font(px);
    const lines = String(text)
      .split('\n')
      .flatMap((line) => (line.trim() ? wrapLines(g, line, width) : ['']));
    const fits = lines.length * px * leading <= height && lines.every((line) => g.measureText(line).width <= width);
    if (fits || px < 12) return { lines, step: px * leading, height: lines.length * px * leading };
  }
}

/**
 * Text pressed into the board: a lit lower lip, the ink, and the shade of the upper edge inside.
 * paint(g) draws the text with the current fill.
 */
export function engrave(g, paint, fill, depth = 3) {
  const pass = (c, style, d) => {
    c.save();
    c.translate(d * 0.45, d);
    c.fillStyle = style;
    paint(c);
    c.restore();
  };
  pass(g, 'rgba(255,255,255,0.5)', depth * 0.75);
  pass(g, fill, 0);
  for (const d of [depth * 0.5, depth]) {
    const shade = createCanvas(g.canvas.width, g.canvas.height);
    const c = shade.getContext('2d');
    pass(c, '#000', 0);
    c.globalCompositeOperation = 'destination-out';
    pass(c, '#000', d);
    g.globalAlpha = 0.34;
    g.drawImage(shade, 0, 0);
    g.globalAlpha = 1;
  }
}

/** Draws those lines centred on x, with the block starting at top. */
export function fillBlock(g, { lines, step }, x, top) {
  lines.forEach((line, i) => g.fillText(line, x, top + (i + 0.5) * step));
}
