/** Paints paper, box, tag, sticker, envelope and wax. */
import {
  FONT_SANS,
  FONT_SCRIPT,
  FONT_SERIF,
  createCanvas,
  fillBlock,
  fitBlock,
  fitFont,
  paintEdgeWear,
  paintFold,
  paintGrain,
  paintSeam,
  randomFor,
} from './canvas.js';
import { luminance, mixColors, readableInk } from './colors.js';

export function wrapFaceCanvas(e, t, i, r) {
  const a = t.su * i;
  const n = t.sv * i;
  const s = createCanvas(a, n);
  const o = s.getContext('2d', {
    willReadFrequently: true,
  });
  const l = randomFor(r);
  const h = o.createLinearGradient(0, 0, a * 0.3, n);
  h.addColorStop(0, e.paper.base);
  h.addColorStop(1, e.paper.base2);
  o.fillStyle = h;
  o.fillRect(0, 0, s.width, s.height);
  e.drawPattern(o, s.width, s.height, i, l);
  paintGrain(o, s.width, s.height, l, 1);
  const c = s.width;
  const d = s.height;
  if (t.name === 'left' || t.name === 'right') {
    const u = d * 0.56;
    paintFold(o, 0, d, c * 0.22, u, i);
    paintFold(o, c, d, c * 0.78, u, i);
    paintFold(o, 0, 0, c * 0.25, d * 0.34, i);
    paintFold(o, c, 0, c * 0.75, d * 0.34, i);
    o.save();
    o.fillStyle = 'rgba(0,0,0,0.06)';
    o.beginPath();
    o.moveTo(0, 0);
    o.lineTo(c * 0.25, d * 0.34);
    o.lineTo(c * 0.22, u);
    o.lineTo(0, d);
    o.fill();
    o.beginPath();
    o.moveTo(c, 0);
    o.lineTo(c * 0.75, d * 0.34);
    o.lineTo(c * 0.78, u);
    o.lineTo(c, d);
    o.fill();
    o.restore();
    o.save();
    o.translate(0, u);
    o.scale(1, -1);
    paintSeam(o, c, 0, i, l);
    o.restore();
  }
  if (t.name === 'front') {
    const u = (t.sv / 2 - t.seamY) * i;
    paintSeam(o, c, u, i, l);
  }
  if (t.name === 'bottom') {
    paintSeam(o, c, d * 0.5, i, l);
    o.fillStyle = 'rgba(255,255,255,0.22)';
    o.fillRect(c * 0.42, d * 0.38, c * 0.16, d * 0.24);
  }
  paintEdgeWear(o, c, d, 1);
  return s;
}

export function boardCanvas(e, t, i, r, a = {}) {
  const n = createCanvas(t * r, i * r);
  const s = n.getContext('2d');
  const o = n.width;
  const l = n.height;
  const h = randomFor(a.seed || 3);
  s.fillStyle = a.color || e.box.color;
  s.fillRect(0, 0, o, l);
  paintGrain(s, o, l, h, 0.7);
  if (a.lid) {
    const { mark, phraseColor } = a.lid;
    const foil = e.box.foil;
    let ink = e.box.ink;
    if (foil) {
      ink = s.createLinearGradient(o * 0.3, l * 0.34, o * 0.7, l * 0.6);
      foil.forEach((stop, k) => ink.addColorStop(k / 2, stop));
    } else {
      s.fillStyle = 'rgba(255,255,255,0.35)';
      drawLidMark(s, o, l, mark, 1.5, 2);
    }
    s.fillStyle = ink;
    drawLidMark(s, o, l, mark);
    s.fillStyle =
      phraseColor || (foil ? mixColors(foil[0], luminance(e.box.color) > 0.3 ? '#2a1505' : '#ffffff', 0.5) : ink);
    drawLidPhrase(s, o, l, a.lid);
  }
  paintEdgeWear(s, o, l, 0.5);
  return n;
}

/** The texts of the lid in black on white, for the relief, or white on black, to say where the foil goes. */
export function embossCanvas(w, d, ppu, lid, foil = false) {
  const canvas = createCanvas(w * ppu, d * ppu);
  const g = canvas.getContext('2d');
  g.fillStyle = foil ? '#000' : '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  if (!foil) g.filter = 'blur(1.5px)';
  g.fillStyle = foil ? '#fff' : '#333';
  drawLidMark(g, canvas.width, canvas.height, lid.mark);
  // A phrase with its own colour is ink, not foil.
  if (!(foil && lid.phraseColor)) drawLidPhrase(g, canvas.width, canvas.height, lid);
  return canvas;
}

function drawLidMark(g, w, h, mark, dx = 0, dy = 0) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${Math.round(w * (mark === 'opengft' ? 0.13 : Math.min(0.2, 0.86 / Math.max(1, mark.length))))}px ${FONT_SERIF}`;
  g.fillText(mark, w / 2 + dx, h * 0.4 + dy);
}

/** Below the mark or, if there is none, in the middle of the lid. */
function drawLidPhrase(g, w, h, { mark, phrase, scale }) {
  if (!phrase) return;
  const [from, to] = mark ? [0.55, 0.93] : [0.08, 0.92];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const block = fitBlock(g, phrase, {
    size: w * 0.062 * scale,
    font: (px) => `500 ${px}px ${FONT_SANS}`,
    width: w * 0.84,
    height: h * (to - from),
  });
  fillBlock(g, block, w / 2, (h * (from + to) - block.height) / 2);
}

export function liningCanvas(e, t, i, r) {
  const a = createCanvas(t * r, i * r);
  const n = a.getContext('2d');
  const s = a.width;
  const o = a.height;
  const l = randomFor(11);
  n.fillStyle = e.box.lining;
  n.fillRect(0, 0, s, o);
  n.fillStyle = e.box.liningMotif;
  n.globalAlpha = 0.22;
  n.font = `${Math.round(r * 0.09)}px ${FONT_SERIF}`;
  n.textAlign = 'center';
  n.textBaseline = 'middle';
  const h = r * 0.22;
  for (let c = 0, d = 0; c < o + h; c += h * 0.8, d++) {
    for (let u = (d % 2) * h * 0.5; u < s + h; u += h) {
      n.fillText('o', u, c);
    }
  }
  n.globalAlpha = 1;
  paintGrain(n, s, o, l, 0.5);
  return a;
}

export function tagCanvas(e, t, i, r, brand = '') {
  const n = createCanvas(360, 540);
  const s = n.getContext('2d');
  const o = 70;
  s.beginPath();
  s.moveTo(o, 0);
  s.lineTo(360 - o, 0);
  s.lineTo(360, o);
  s.lineTo(360, 540);
  s.lineTo(0, 540);
  s.lineTo(0, o);
  s.closePath();
  s.fillStyle = e.tag.bg;
  s.fill();
  s.save();
  s.clip();
  paintGrain(s, 360, 540, randomFor(r === 'front' ? 5 : 6), 0.6);
  s.restore();
  s.beginPath();
  s.arc(360 / 2, 52, 26, 0, Math.PI * 2);
  s.fillStyle = 'rgba(0,0,0,0.08)';
  s.fill();
  s.lineWidth = 6;
  s.strokeStyle = e.tag.string;
  s.globalAlpha = 0.8;
  s.stroke();
  s.globalAlpha = 1;
  s.globalCompositeOperation = 'destination-out';
  s.beginPath();
  s.arc(360 / 2, 52, 13, 0, Math.PI * 2);
  s.fill();
  s.globalCompositeOperation = 'source-over';
  s.fillStyle = e.tag.ink;
  s.textAlign = 'center';
  s.font = `500 30px ${FONT_SANS}`;
  s.globalAlpha = 0.7;
  s.fillText(t, 360 / 2, 190);
  s.globalAlpha = 1;
  fitFont(s, i, 310, 118, FONT_SCRIPT, '');
  s.fillText(i, 360 / 2, 330);
  s.globalAlpha = 0.35;
  s.fillRect(360 / 2 - 40, 395, 80, 2);
  s.globalAlpha = 1;
  if (brand) {
    s.font = `20px ${FONT_SERIF}`;
    s.globalAlpha = 0.55;
    s.fillText(brand, 360 / 2, 470);
    s.globalAlpha = 1;
  }
  return n;
}

export function stickerCanvas(e, t = 'o', i) {
  const r = createCanvas(256, 256);
  const a = r.getContext('2d');
  const n = stickerPalette(e);
  a.beginPath();
  const s = 28;
  for (let u = 0; u <= s * 2; u++) {
    const p = (u / (s * 2)) * Math.PI * 2;
    const v = u % 2 ? 256 * 0.47 : 256 * 0.44;
    a.lineTo(256 / 2 + Math.cos(p) * v, 256 / 2 + Math.sin(p) * v);
  }
  a.closePath();
  const o = a.createLinearGradient(0, 0, 256, 256);
  o.addColorStop(0, n.c1);
  o.addColorStop(0.5, n.c2);
  o.addColorStop(1, n.c1);
  a.fillStyle = o;
  a.fill();
  a.strokeStyle = n.ink;
  a.globalAlpha = 0.5;
  a.lineWidth = 3;
  a.beginPath();
  a.arc(256 / 2, 256 / 2, 256 * 0.36, 0, Math.PI * 2);
  a.stroke();
  a.globalAlpha = 1;
  a.fillStyle = n.ink;
  a.textAlign = 'center';
  a.textBaseline = 'middle';
  a.font = `${Math.round(256 * (t === 'o' ? 0.38 : 0.3))}px ${FONT_SERIF}`;
  a.fillText(t, 256 / 2, 256 * 0.49);
  a.font = `600 ${Math.round(256 * 0.055)}px ${FONT_SANS}`;
  const l = i === undefined ? 'abrir con calma' : i;
  const h = 256 * 0.29;
  a.save();
  a.translate(256 / 2, 256 / 2);
  const c = a.measureText(l).width + l.length * 2;
  let d = Math.PI / 2 + c / h / 2;
  for (let u of l) {
    const p = a.measureText(u).width + 2;
    d -= p / h / 2;
    a.save();
    a.rotate(d);
    a.translate(h, 0);
    a.rotate(-Math.PI / 2);
    a.fillText(u, 0, 0);
    a.restore();
    d -= p / h / 2;
  }
  a.restore();
  return r;
}

export function stickerPalette(e) {
  const own = {
    atelier: {
      c1: '#b8914a',
      c2: '#f3dfa8',
      ink: '#6e5023',
      metal: 1,
      rough: 0.28,
    },
    nordic: {
      c1: '#efe8da',
      c2: '#f7f3ea',
      ink: '#2f4a3b',
      metal: 0,
      rough: 0.7,
    },
    midnight: {
      c1: '#9aa2b6',
      c2: '#f4f6fb',
      ink: '#18234a',
      metal: 1,
      rough: 0.22,
    },
    candy: {
      c1: '#d3263a',
      c2: '#ff6b7c',
      ink: '#fbf3ee',
      metal: 0.2,
      rough: 0.25,
    },
  }[e.id];
  if (!e.seal) return own;
  return {
    ...own,
    c1: mixColors(e.seal, '#000000', 0.12),
    c2: mixColors(e.seal, '#ffffff', 0.3),
    ink: readableInk(e.seal),
  };
}

function envelopeBaseCanvas(e, t) {
  const i = createCanvas(600, 843);
  const r = i.getContext('2d');
  r.fillStyle = e.envelope.color;
  r.fillRect(0, 0, 600, 843);
  paintGrain(r, 600, 843, randomFor(21), 0.6);
  r.strokeStyle = 'rgba(0,0,0,0.13)';
  r.lineWidth = 2;
  r.beginPath();
  r.moveTo(0, 843);
  r.lineTo(600 * 0.5, 843 * 0.6);
  r.lineTo(600, 843);
  r.stroke();
  r.beginPath();
  r.moveTo(0, 0);
  r.lineTo(600 * 0.42, 843 * 0.56);
  r.stroke();
  r.beginPath();
  r.moveTo(600, 0);
  r.lineTo(600 * 0.58, 843 * 0.56);
  r.stroke();
  r.fillStyle = 'rgba(0,0,0,0.045)';
  r.beginPath();
  r.moveTo(0, 843);
  r.lineTo(600 * 0.5, 843 * 0.6);
  r.lineTo(600, 843);
  r.fill();
  r.fillStyle = e.envelope.ink;
  r.textAlign = 'center';
  r.font = `104px ${FONT_SCRIPT}`;
  r.fillText(t, 600 * 0.5, 843 * 0.86);
  paintEdgeWear(r, 600, 843, 0.4);
  return i;
}

export function envelopeFlapCanvas(e, t) {
  const i = createCanvas(600, 360);
  const r = i.getContext('2d');
  r.beginPath();
  r.moveTo(0, 0);
  r.lineTo(600, 0);
  r.lineTo(600 * 0.56, 360 * 0.94);
  r.quadraticCurveTo(600 * 0.5, 360 * 1, 600 * 0.44, 360 * 0.94);
  r.closePath();
  r.fillStyle = t ? e.envelope.liner : e.envelope.color;
  r.fill();
  r.save();
  r.clip();
  if (t) {
    r.globalAlpha = 0.5;
    e.drawPattern.call(e, r, 600, 360, 600, randomFor(77));
    r.globalAlpha = 1;
  }
  paintGrain(r, 600, 360, randomFor(t ? 22 : 23), 0.6);
  r.restore();
  return i;
}

function traceEnvelopeMouth(e, t, i) {
  const r = i * 0.105;
  e.moveTo(t * 0.055, -4);
  e.lineTo(t * 0.055, 0);
  e.bezierCurveTo(t * 0.24, 0, t * 0.3, r, t * 0.5, r);
  e.bezierCurveTo(t * 0.7, r, t * 0.76, 0, t * 0.945, 0);
  e.lineTo(t * 0.945, -4);
  e.closePath();
}

export function envelopeFrontCanvas(e, t) {
  const i = envelopeBaseCanvas(e, t);
  const r = i.getContext('2d');
  const a = i.width;
  const n = i.height;
  r.save();
  r.globalCompositeOperation = 'destination-out';
  r.fillStyle = '#000';
  r.beginPath();
  traceEnvelopeMouth(r, a, n);
  r.fill();
  r.restore();
  r.save();
  r.globalCompositeOperation = 'source-atop';
  r.strokeStyle = 'rgba(255,255,255,.55)';
  r.lineWidth = 5;
  r.beginPath();
  traceEnvelopeMouth(r, a, n);
  r.stroke();
  r.restore();
  return i;
}

export function envelopeLinerCanvas(e) {
  const t = createCanvas(600, 843);
  const i = t.getContext('2d');
  i.fillStyle = e.envelope.liner;
  i.fillRect(0, 0, 600, 843);
  i.globalAlpha = 0.5;
  e.drawPattern.call(e, i, 600, 843, 600, randomFor(77));
  i.globalAlpha = 1;
  paintGrain(i, 600, 843, randomFor(25), 0.5);
  const r = i.createLinearGradient(0, 0, 0, 170);
  r.addColorStop(0, 'rgba(0,0,0,.12)');
  r.addColorStop(1, 'rgba(0,0,0,.62)');
  i.fillStyle = r;
  i.fillRect(0, 0, 600, 843);
  return t;
}

export function envelopeShadeCanvas() {
  const e = createCanvas(600, 843);
  const t = e.getContext('2d');
  t.save();
  t.shadowColor = 'rgba(20,8,10,.62)';
  t.shadowBlur = 40;
  t.shadowOffsetY = -7;
  t.fillStyle = '#000';
  t.beginPath();
  t.moveTo(0, 0);
  t.lineTo(600 * 0.055, 0);
  t.bezierCurveTo(144, 0, 180, 88.5, 300, 88.5);
  t.bezierCurveTo(420, 88.5, 456, 0, 567, 0);
  t.lineTo(600, 0);
  t.lineTo(600, 843);
  t.lineTo(0, 843);
  t.closePath();
  t.fill();
  t.restore();
  t.globalCompositeOperation = 'destination-in';
  const i = t.createLinearGradient(0, 0, 0, 74);
  i.addColorStop(0, 'rgba(0,0,0,0)');
  i.addColorStop(1, 'rgba(0,0,0,.95)');
  t.fillStyle = i;
  t.fillRect(0, 0, 600, 843);
  t.clearRect(0, 104, 600, 740);
  return e;
}

export function waxBumpCanvas(e, t = 'o') {
  const i = createCanvas(256, 256);
  const r = i.getContext('2d');
  r.fillStyle = '#808080';
  r.fillRect(0, 0, 256, 256);
  r.textAlign = 'center';
  r.textBaseline = 'middle';
  r.filter = 'blur(2px)';
  r.strokeStyle = '#3a3a3a';
  r.lineWidth = 8;
  r.beginPath();
  r.arc(256 / 2, 256 / 2, 256 * 0.33, 0, Math.PI * 2);
  r.stroke();
  r.fillStyle = '#3a3a3a';
  r.font = `${Math.round(256 * (t === 'o' ? 0.42 : 0.34))}px ${FONT_SERIF}`;
  r.fillText(t, 256 / 2, 256 * 0.5);
  return i;
}

export function styleSwatchCanvas(e, t = 120) {
  const i = createCanvas(t, t);
  const r = i.getContext('2d');
  r.fillStyle = e.paper.base;
  r.fillRect(0, 0, t, t);
  e.drawPattern.call(e, r, t, t, t * 1.6, randomFor(9));
  paintGrain(r, t, t, randomFor(10), 0.6);
  r.fillStyle = e.ribbon.color;
  const a = Math.max(6, e.ribbon.width * t * 0.9);
  r.fillRect(t * 0.58 - a / 2, 0, a, t);
  r.globalAlpha = 0.9;
  r.fillRect(0, t * 0.42 - a / 2, t, a);
  r.globalAlpha = 1;
  return i;
}
