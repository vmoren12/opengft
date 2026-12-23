/** Paints the greeting card, front and back. */
import { CanvasTexture, Color, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { clamp } from '../core/math.js';
import {
  FONT_SANS,
  FONT_SCRIPT,
  FONT_SERIF,
  createCanvas,
  paintGrain,
  randomFor,
  wrapLines,
} from './canvas.js';
import { luminance, mixColors, readableInk } from './colors.js';
import { CARD_PAPERS, STAMPS, TITLE_FONTS, findById, backStampOf } from './options.js';
import { brandOf, textOf } from './texts.js';

export function drawSignature(e, t, i, r, a, n) {
  const s = a / 255;
  e.save();
  e.strokeStyle = e.fillStyle = n;
  e.lineCap = e.lineJoin = 'round';
  for (let o of t) {
    if (o.length < 2) {
      e.beginPath();
      e.arc(i + o[0][0] * s, r + o[0][1] * s, 2.2 * s, 0, 7);
      e.fill();
      continue;
    }
    let l = 3 * s;
    const h = (u, p) => [(u[0] + p[0]) / 2, (u[1] + p[1]) / 2];
    let c = o[0];
    for (let u = 1; u < o.length; u++) {
      const p = o[u - 1];
      const v = o[u];
      const f = h(p, v);
      const g = Math.hypot(v[0] - p[0], v[1] - p[1]);
      l += (s * clamp(4 - g * 0.16, 1.3, 3.8) - l) * 0.4;
      e.lineWidth = l;
      e.beginPath();
      e.moveTo(i + c[0] * s, r + c[1] * s);
      e.quadraticCurveTo(i + p[0] * s, r + p[1] * s, i + f[0] * s, r + f[1] * s);
      e.stroke();
      c = f;
    }
    const d = o[o.length - 1];
    e.beginPath();
    e.moveTo(i + c[0] * s, r + c[1] * s);
    e.lineTo(i + d[0] * s, r + d[1] * s);
    e.stroke();
  }
  e.restore();
}

export function cardColors(e, t) {
  const i = findById(CARD_PAPERS, t.paper);
  const r = i.bg ? i : e.card;
  const a = t.col || {};
  const n = a.bg || r.bg;
  const s = luminance(n) < 0.18;
  const o = a.ink || (a.bg ? readableInk(n) : r.ink);
  const l = s ? '#e9cf8f' : '#8d6320';
  const h =
    a.acc || (t.finish === 'foil' ? l : a.bg ? mixColors(n, s ? '#ffe7b8' : '#3a0f1c', 0.68) : r.accent);
  return {
    bg: n,
    ink: o,
    accent: h,
    stamp: s ? (luminance(h) > 0.3 ? n : h) : null,
  };
}

function drawCover(e, t, i, r, a, n) {
  const s = Math.max(a / t.width, n / t.height);
  e.save();
  e.beginPath();
  e.rect(i, r, a, n);
  e.clip();
  e.drawImage(t, i + (a - t.width * s) / 2, r + (n - t.height * s) / 2, t.width * s, t.height * s);
  e.restore();
}

function paintPatternBlock(e, t, i, r, a, n, s) {
  const o = createCanvas(a, n);
  const l = o.getContext('2d');
  const h = l.createLinearGradient(0, 0, a * 0.3, n);
  h.addColorStop(0, t.paper.base);
  h.addColorStop(1, t.paper.base2);
  l.fillStyle = h;
  l.fillRect(0, 0, a, n);
  t.drawPattern.call(t, l, a, n, a * 0.75, randomFor(s));
  paintGrain(l, a, n, randomFor(s + 1), 0.5);
  e.drawImage(o, i, r);
}

function paintStamp(e, t, i, r, a, n, s, o, l = 0.06) {
  const h = STAMPS[t];
  if (!h) {
    return;
  }
  const c = a;
  const d = a * 1.2;
  const u = a * 0.05;
  const p = n.accent;
  e.save();
  e.translate(i + c / 2, r + d / 2);
  e.rotate(l);
  e.translate(-c / 2, -d / 2);
  if (!s) {
    e.save();
    e.shadowColor = 'rgba(0,0,0,.22)';
    e.shadowBlur = 8;
    e.shadowOffsetY = 3;
    e.fillStyle = '#fdfaf3';
    e.beginPath();
    const g = 8;
    const m = 10;
    const w = c / g;
    const y = d / m;
    e.moveTo(0, 0);
    for (let b = 0; b < g; b++) {
      e.arc((b + 0.5) * w, 0, u, Math.PI, 0, true);
    }
    e.lineTo(c, 0);
    for (let b = 0; b < m; b++) {
      e.arc(c, (b + 0.5) * y, u, -Math.PI / 2, Math.PI / 2, true);
    }
    e.lineTo(c, d);
    for (let b = g - 1; b >= 0; b--) {
      e.arc((b + 0.5) * w, d, u, 0, Math.PI, true);
    }
    e.lineTo(0, d);
    for (let b = m - 1; b >= 0; b--) {
      e.arc(0, (b + 0.5) * y, u, Math.PI / 2, -Math.PI / 2, true);
    }
    e.closePath();
    e.fill();
    e.restore();
    e.fillStyle = n.accent;
    e.globalAlpha = 0.14;
    e.fillRect(c * 0.12, d * 0.1, c * 0.76, d * 0.8);
    e.globalAlpha = 1;
  }
  const v = (c * 0.52) / 32;
  e.save();
  e.translate(c * 0.24, d * 0.5 - 16 * v);
  e.scale(v, v);
  e.strokeStyle = e.fillStyle = s ? p : n.stamp || n.accent;
  e.lineWidth = 1.9;
  e.lineCap = e.lineJoin = 'round';
  const f = new Path2D(h);
  e.globalAlpha = s ? 1 : 0.2;
  if (!s) {
    e.fill(f);
  }
  e.globalAlpha = 1;
  e.stroke(f);
  e.restore();
  e.restore();
  if (!s) {
    const g = i - a * 0.12;
    const m = r + d * 0.72;
    const w = a * 0.42;
    e.save();
    e.globalAlpha = 0.5;
    e.strokeStyle = e.fillStyle = n.ink;
    e.lineWidth = 2.2;
    for (let b of [w, w * 0.64]) {
      e.beginPath();
      e.arc(g, m, b, 0, 7);
      e.stroke();
    }
    for (let b = -2; b <= 2; b++) {
      e.beginPath();
      for (let T = 0; T <= 20; T++) {
        const S = g + w + 4 + T * a * 0.045;
        const M = m + b * a * 0.09 + Math.sin(T * 0.9) * a * 0.022;
        if (T) {
          e.lineTo(S, M);
        } else {
          e.moveTo(S, M);
        }
      }
      e.stroke();
    }
    let y = o ? `· ${String(o).toLocaleUpperCase()} ` : '';
    if (y) {
      y = y.repeat(Math.max(1, Math.round(26 / y.length)));
    }
    e.font = `600 ${Math.round(a * 0.095)}px ${FONT_SANS}`;
    e.textAlign = 'center';
    e.textBaseline = 'middle';
    e.translate(g, m);
    [...y].forEach((b, T, S) => {
      e.save();
      e.rotate((T / S.length) * Math.PI * 2);
      e.fillText(b, 0, -w * 0.82);
      e.restore();
    });
    e.restore();
  }
}

export function paintCard(e, t, i, r, a, n) {
  const s = 900;
  const o = 1260;
  const l = findById(TITLE_FONTS, i.face);
  const h = i.design;
  const c = 96;
  const d = (M, E, x, _, A) =>
    !n &&
    i.hits &&
    _ > 0 &&
    i.hits.push({
      k: M,
      x: E,
      y: x,
      w: _,
      h: A,
    });
  const u = [0.74, 1, 1.24][i.tz ?? 1];
  const p = (M, E) => `${E || l.w || '400'} ${Math.round(M * l.k)}px ${l.f}`;
  const v = (M, E, x, _, A, L = {}) => {
    let D = A * u;
    let k;
    let N;
    e.textAlign = L.al || 'left';
    e.textBaseline = 'alphabetic';
    const U = () => Math.max(...N.map((B) => e.measureText(B).width));
    do {
      e.font = p(D);
      N = wrapLines(e, M, _);
      if ((N.length <= (L.lines || 3) && U() <= _) || D <= 40) {
        break;
      }
      D -= 6;
    } while (true);
    const H = N.length * D * l.lh;
    x = L.from === 'bottom' ? x - H : x;
    k = x;
    d('title', L.al === 'center' ? E - _ / 2 : E, k, _, H);
    e.fillStyle = n ? a.title : a.ink;
    for (let B of N) {
      x += D * l.lh;
      e.fillText(B, E, x);
    }
    return x;
  };
  const f = (M, E, x, _, A, L = {}) => {
    if (!M) {
      return x;
    }
    let D = L.max || 44;
    let k;
    e.textAlign = L.al || 'left';
    do {
      e.font = `500 ${D}px ${FONT_SANS}`;
      k = wrapLines(e, M, _);
      if (k.length * D * 1.42 <= A || D <= 22) {
        break;
      }
      D -= 2;
    } while (true);
    d('msg', L.al === 'center' ? E - _ / 2 : E, x, _, k.length * D * 1.42 + 10);
    e.fillStyle = a.ink;
    for (let N of k) {
      x += D * 1.42;
      e.fillText(N, E, x);
    }
    return x;
  };
  const g =
    i.hand === 'caveat'
      ? "600 HHpx 'Caveat', cursive"
      : i.hand === 'titulo'
        ? `${l.w || 400} HHpx ${l.f}`
        : `HHpx ${FONT_SCRIPT}`;
  const m = i.hand === 'caveat' ? 0.82 : i.hand === 'titulo' ? 0.52 : 1;
  const w = (M, E, x, _, A, L = 'left', D) => {
    if (!M) {
      return;
    }
    let k = _ * m;
    e.textAlign = L;
    e.textBaseline = 'alphabetic';
    do ((e.font = g.replace('HH', Math.round(k))), (k -= 4));
    while (e.measureText(M).width > A && k > 26);
    if (D) {
      d(D, L === 'center' ? E - A / 2 : E, x - _ * 0.7, A, _);
    }
    e.fillStyle = e.strokeStyle = a.accent;
    e.lineWidth = 1.7;
    e.fillText(M, E, x);
    if (m === 1) {
      e.strokeText(M, E, x);
    }
  };
  const y = (M, E, x, _ = 'left') => {
    if (i.sig && i.sig.length) {
      const A = Math.min(x, 430);
      d('sig', _ === 'center' ? M - A / 2 : M, E - 128, A, 170);
      drawSignature(e, i.sig, _ === 'center' ? M - A / 2 : M, E - 128, A, a.accent);
    } else {
      w(textOf(i, 'sign'), M - (_ === 'left' ? 4 : 0), E, 118, x, _, 'sign');
    }
  };
  const b = (M, E, x = 'right', _) => {
    const brand = brandOf(i);
    if (brand && !n) {
      e.font = `26px ${FONT_SERIF}`;
      e.textAlign = x;
      e.globalAlpha = 0.5;
      e.fillStyle = _ || a.ink;
      e.fillText(brand, M, E);
      e.globalAlpha = 1;
    }
  };
  const T = (M) => {
    e.strokeStyle = a.accent;
    e.globalAlpha = n ? 1 : M;
  };
  const S = i.stamp && i.stamp !== 'none' && STAMPS[i.stamp];
  e.fillStyle = a.bg;
  e.fillRect(0, 0, s, o);
  if (!(n || i.thumb)) {
    paintGrain(e, s, o, randomFor(41), 0.55);
  }
  if (h === 'postal') {
    const M = 590;
    if (n) {
      e.fillStyle = a.bg;
      e.fillRect(0, 0, s, M);
    } else {
      if (r) {
        drawCover(e, r, 0, 0, s, M);
      } else {
        paintPatternBlock(e, t, 0, 0, s, M, 88);
      }
    }
    if (S) {
      paintStamp(e, i.stamp, 690, 508, 132, a, n, textOf(i, 'mark'));
    }
    w(textOf(i, 'head'), c - 26, M + 108, 96, 520, 'left', 'head');
    let E = v(i.title, c - 26, M + 128, s - 140, 104, {
      lines: 2,
    });
    E = f(i.msg, c - 26, E + 22, s - 150, 1070 - E, {
      max: 40,
    });
    y(c - 26, Math.min(1206, Math.max(E + 128, 1160)), 480);
    b(s - 70, 1206);
  } else if (h === 'deco') {
    e.lineWidth = 3;
    T(0.85);
    e.strokeRect(44, 44, s - 88, o - 88);
    e.lineWidth = 1.5;
    e.strokeRect(58, 58, s - 116, o - 116);
    for (let [E, x, _] of [
      [58, 58, 0],
      [s - 58, 58, 1],
      [s - 58, o - 58, 2],
      [58, o - 58, 3],
    ]) {
      e.save();
      e.translate(E, x);
      e.rotate((_ * Math.PI) / 2);
      e.lineWidth = 2.4;
      for (let A = 40; A <= 128; A += 22) {
        e.beginPath();
        e.arc(0, 0, A, 0, Math.PI / 2);
        e.stroke();
      }
      for (let A = 1; A < 6; A++) {
        const L = (A / 6) * Math.PI * 0.5;
        e.beginPath();
        e.moveTo(Math.cos(L) * 40, Math.sin(L) * 40);
        e.lineTo(Math.cos(L) * 128, Math.sin(L) * 128);
        e.stroke();
      }
      e.restore();
    }
    e.globalAlpha = 1;
    w(textOf(i, 'head'), s / 2, 226, 96, 480, 'center', 'head');
    let M = 262;
    if (r) {
      const E = 132;
      e.save();
      e.beginPath();
      e.arc(s / 2, M + E + 8, E, 0, 7);
      e.clip();
      if (n) {
        e.fillStyle = a.bg;
        e.fillRect(0, 0, s, o);
      } else {
        drawCover(e, r, s / 2 - E, M + 8, E * 2, E * 2);
      }
      e.restore();
      e.lineWidth = 3;
      T(0.85);
      e.beginPath();
      e.arc(s / 2, M + E + 8, E + 9, 0, 7);
      e.stroke();
      e.globalAlpha = 1;
      M += 2 * E + 30;
    } else if (S) {
      const E = 4.6;
      e.save();
      e.translate(s / 2 - 16 * E, M + 16);
      e.scale(E, E);
      e.strokeStyle = a.accent;
      e.lineWidth = 1.5;
      e.lineCap = e.lineJoin = 'round';
      e.stroke(new Path2D(STAMPS[i.stamp]));
      e.restore();
      M += 190;
    } else {
      M += 90;
    }
    M = v(i.title, s / 2, M, s - 230, r ? 88 : 104, {
      al: 'center',
      lines: 2,
    });
    e.fillStyle = a.accent;
    e.save();
    e.translate(s / 2, M + 48);
    e.rotate(Math.PI / 4);
    e.fillRect(-8, -8, 16, 16);
    e.restore();
    T(0.6);
    e.lineWidth = 2;
    e.beginPath();
    e.moveTo(s / 2 - 130, M + 48);
    e.lineTo(s / 2 - 26, M + 48);
    e.moveTo(s / 2 + 26, M + 48);
    e.lineTo(s / 2 + 130, M + 48);
    e.stroke();
    e.globalAlpha = 1;
    M = f(i.msg, s / 2, M + 66, s - 270, 930 - M, {
      al: 'center',
      max: 40,
    });
    y(s / 2, Math.min(1138, M + 150), 440, 'center');
    b(s / 2, 1190, 'center');
  } else if (h === 'cartel') {
    if (r) {
      if (n) {
        e.fillStyle = a.bg;
        e.fillRect(0, 0, s, o);
      } else {
        drawCover(e, r, 0, 0, s, o);
        const A = e.createLinearGradient(0, 380, 0, o);
        A.addColorStop(0, 'rgba(12,10,12,0)');
        A.addColorStop(0.55, 'rgba(12,10,12,.62)');
        A.addColorStop(1, 'rgba(12,10,12,.86)');
        e.fillStyle = A;
        e.fillRect(0, 0, s, o);
        a = Object.assign({}, a, {
          ink: '#fffaf2',
          accent: '#ffe6b0',
        });
      }
    } else if (S) {
      const A = 15;
      e.save();
      e.translate(s - 32 * A - 50, 190);
      e.scale(A, A);
      e.strokeStyle = e.fillStyle = a.accent;
      e.lineWidth = 0.7;
      e.lineCap = e.lineJoin = 'round';
      const L = new Path2D(STAMPS[i.stamp]);
      if (!n) {
        e.globalAlpha = 0.13;
        e.fill(L);
      }
      e.globalAlpha = n ? 1 : 0.55;
      e.stroke(L);
      e.restore();
    }
    w(textOf(i, 'head'), 66, 150, 100, 560, 'left', 'head');
    const M = () => {
      const A = 38;
      e.font = `500 ${A}px ${FONT_SANS}`;
      return Math.min(330, wrapLines(e, i.msg, s - 150).length * A * 1.42);
    };
    const E = i.msg ? M() : 0;
    const x = 1030 - E;
    v(i.title, 66, x, s - 132, 190, {
      lines: 4,
      from: 'bottom',
    });
    const _ = f(i.msg, 70, x + 24, s - 150, 330, {
      max: 38,
    });
    y(70, 1192, 480);
    b(s - 70, 1192, 'right', a.ink);
  } else if (h === 'pase') {
    const M = 905;
    if (n) {
      e.fillStyle = a.bg;
    } else {
      paintPatternBlock(e, t, 0, 0, s, 150, 91);
    }
    e.fillStyle = n ? a.bg : t.ribbon.color;
    e.fillRect(0, 150, s, 10);
    const E = (L, D, k, N = 'left') => {
      const U = textOf(i, L);
      if (U) {
        d(L, D, k - 30, 300, 44);
        e.font = `600 25px ${FONT_SANS}`;
        e.textAlign = N;
        e.fillStyle = a.accent;
        e.fillText(U, D, k);
      }
    };
    E('pase1', 70, 238);
    w(textOf(i, 'head'), 66, 342, 118, 520, 'left', 'head');
    if (S) {
      paintStamp(e, i.stamp, 690, 206, 140, a, n, textOf(i, 'mark'));
    }
    let x = 380;
    if (r) {
      if (!n) {
        drawCover(e, r, 70, x, s - 140, 230);
      }
      x += 240;
    }
    x = v(i.title, 70, x, s - 140, r ? 88 : 128, {
      lines: r ? 2 : 3,
    });
    f(i.msg, 70, x + 16, s - 140, M - 40 - x, {
      max: 38,
    });
    e.setLineDash([4, 18]);
    e.lineCap = 'round';
    e.lineWidth = 6;
    T(0.8);
    e.beginPath();
    e.moveTo(62, M);
    e.lineTo(s - 62, M);
    e.stroke();
    e.setLineDash([]);
    e.globalAlpha = 1;
    E('pase2', 70, 975);
    y(70, 1108, 400);
    const _ = randomFor([...(i.to + i.from + i.title)].reduce((L, D) => (L * 31 + D.charCodeAt(0)) | 0, 7));
    let A = 540;
    for (e.fillStyle = a.ink; A < 822;) {
      const L = 3 + Math.floor(_() * 4) * 3;
      e.fillRect(A, 960, L, 170);
      A += L + 4 + Math.floor(_() * 3) * 3;
    }
    E('pase3', 540, 1176);
    b(70, 1192, 'left');
    e.save();
    e.globalCompositeOperation = 'destination-out';
    for (let L of [0, s]) {
      e.beginPath();
      e.arc(L, M, 42, 0, 7);
      e.fill();
    }
    e.restore();
  } else {
    T(0.55);
    e.lineWidth = n ? 4 : 2.5;
    e.strokeRect(36, 36, s - 72, o - 72);
    e.globalAlpha = 1;
    if (S) {
      paintStamp(e, i.stamp, 702, 84, 128, a, n, textOf(i, 'mark'));
    }
    let M = 160;
    w(textOf(i, 'head'), c - 6, M, 100, S ? 500 : 690, 'left', 'head');
    M += 50;
    if (r) {
      if (!n) {
        drawCover(e, r, c, M + (S ? 40 : 0), s - c * 2, 330);
      }
      M += 350 + (S ? 40 : 0);
    } else {
      M += S ? 90 : 40;
    }
    M = v(i.title, c, M, s - c * 2, r ? 88 : 124);
    M = f(i.msg, c, M + 34, s - c * 2, 985 - M);
    y(c, Math.min(1140, M + 165), 560);
    b(s - c, 1184);
  }
}

export function cardCanvas(e, t, i) {
  const r = createCanvas(900, 1260);
  const a = r.getContext('2d');
  t.hits = [];
  paintCard(a, e, t, i, cardColors(e, t), false);
  return r;
}

function foilMaskCanvas(e, t, i) {
  const r = createCanvas(900, 1260);
  const a = r.getContext('2d');
  paintCard(
    a,
    e,
    t,
    i,
    {
      bg: 'rgb(0,236,0)',
      ink: 'rgb(0,236,0)',
      accent: 'rgb(0,88,235)',
      title: 'rgb(0,96,210)',
    },
    true,
  );
  return r;
}

export function cardMaterial(e, t, i) {
  const r = new CanvasTexture(cardCanvas(e, t, i));
  r.colorSpace = SRGBColorSpace;
  r.anisotropy = 8;
  const a = {
    map: r,
    color: new Color(0.8, 0.8, 0.8),
    roughness: 0.95,
    envMapIntensity: 0.3,
    alphaTest: 0.5,
  };
  if (t.finish === 'foil') {
    const n = new CanvasTexture(foilMaskCanvas(e, t, i));
    return new MeshStandardMaterial(
      Object.assign(a, {
        metalnessMap: n,
        roughnessMap: n,
        metalness: 1,
        roughness: 1,
        envMapIntensity: 0.72,
      }),
    );
  }
  return t.finish === 'holo'
    ? new MeshPhysicalMaterial(
        Object.assign(a, {
          roughness: 0.34,
          metalness: 0.38,
          envMapIntensity: 1.1,
          iridescence: 1,
          iridescenceIOR: 1.9,
          iridescenceThicknessRange: [180, 620],
          iridescenceThicknessMap: holoThicknessTexture(),
          clearcoat: 0.6,
          clearcoatRoughness: 0.18,
        }),
      )
    : new MeshStandardMaterial(a);
}

function holoThicknessTexture() {
  if (holoThicknessTexture.t) {
    return holoThicknessTexture.t;
  }
  const e = createCanvas(256, 360);
  const t = e.getContext('2d');
  for (let a = 0; a < 40; a++) {
    const n = t.createLinearGradient(0, a * 9, 0, a * 9 + 9);
    n.addColorStop(0, 'rgb(0,30,0)');
    n.addColorStop(1, 'rgb(0,255,0)');
    t.fillStyle = n;
    t.save();
    t.rotate(-0.5);
    t.fillRect(-300, a * 14, 800, 14);
    t.restore();
  }
  const i = t.createRadialGradient(128, 150, 10, 128, 150, 240);
  i.addColorStop(0, 'rgba(0,255,0,.55)');
  i.addColorStop(1, 'rgba(0,0,0,.35)');
  t.fillStyle = i;
  t.fillRect(0, 0, 256, 360);
  const r = new CanvasTexture(e);
  r.dispose = () => {};
  return (holoThicknessTexture.t = r);
}

export const BACK_SCALE = 2 / 3;

function cardOutline(e) {
  const t = new Path2D();
  const i = 450;
  const r = e === 'pase' ? 545 : e === 'postal' ? 700 : 640;
  if (e === 'cartel') {
    t.arc(i, r, 322, 0, 7);
    return {
      p: t,
      x: i,
      y: r,
      w: 520,
      h: 330,
      b: [i - 322, r - 322, 644, 644],
    };
  }
  const a = 660;
  const n = e === 'deco' ? 440 : 400;
  let s = 46;
  const o = i - a / 2;
  const l = r - n / 2;
  if (e === 'deco') {
    t.moveTo(o + s, l);
    t.lineTo(o + a - s, l);
    t.arc(o + a, l, s, Math.PI, Math.PI / 2, true);
    t.lineTo(o + a, l + n - s);
    t.arc(o + a, l + n, s, -Math.PI / 2, Math.PI, true);
    t.lineTo(o + s, l + n);
    t.arc(o, l + n, s, 0, -Math.PI / 2, true);
    t.lineTo(o, l + s);
    t.arc(o, l, s, Math.PI / 2, 0, true);
    t.closePath();
  } else {
    if (e === 'clasica') {
      t.ellipse(i, r, a / 2, n / 2 + 20, 0, 0, 7);
    } else {
      s = e === 'pase' ? 26 : 8;
      t.moveTo(o + s, l);
      t.arcTo(o + a, l, o + a, l + n, s);
      t.arcTo(o + a, l + n, o, l + n, s);
      t.arcTo(o, l + n, o, l, s);
      t.arcTo(o, l, o + a, l, s);
      t.closePath();
    }
  }
  return {
    p: t,
    x: i,
    y: r,
    w: e === 'clasica' ? a * 0.72 : a - 80,
    h: e === 'clasica' ? n * 0.72 : n - 70,
    b: [o, l - 20, a, n + 40],
  };
}

export function cardBackCanvas(e, t) {
  const i = createCanvas(600, 840);
  const r = i.getContext('2d');
  const a = cardColors(e, t);
  const n = t.design;
  const s = findById(TITLE_FONTS, t.face);
  const o = a.accent;
  const l = luminance(a.bg) < 0.18;
  const h = 900;
  const c = 1260;
  const d = createCanvas(600, 840);
  const u = d.getContext('2d');
  const p = 'rgb(0,242,0)';
  u.fillStyle = p;
  u.fillRect(0, 0, 600, 840);
  u.scale(BACK_SCALE, BACK_SCALE);
  r.save();
  r.scale(BACK_SCALE, BACK_SCALE);
  r.fillStyle = a.bg;
  r.fillRect(0, 0, h, c);
  const v = Object.assign({}, e, {
    paper: Object.assign({}, e.paper, {
      motif: o,
    }),
    ribbon: Object.assign({}, e.ribbon, {
      color: o,
    }),
  });
  const f = createCanvas(h, c);
  const g = f.getContext('2d');
  const m = t.secret ? cardOutline(n) : null;
  e.drawPattern.call(v, g, h, c, h * 0.62, randomFor(88));
  if (m) {
    const U = g.createRadialGradient(m.x, m.y, 330, m.x, m.y, 640);
    U.addColorStop(0, '#000');
    U.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = U;
    g.fillRect(0, 0, h, c);
  }
  r.save();
  const w = n === 'deco' ? 58 : n === 'clasica' ? 36 : 0;
  r.beginPath();
  r.rect(w, w, h - w * 2, c - w * 2);
  r.clip();
  r.globalAlpha = l ? 0.24 : 0.2;
  r.drawImage(f, 0, 0);
  r.restore();
  r.strokeStyle = r.fillStyle = o;
  if (n === 'clasica') {
    r.globalAlpha = 0.55;
    r.lineWidth = 2.5;
    r.strokeRect(36, 36, h - 72, c - 72);
  } else if (n === 'deco') {
    r.globalAlpha = 0.85;
    r.lineWidth = 3;
    r.strokeRect(44, 44, h - 88, c - 88);
    r.lineWidth = 1.5;
    r.strokeRect(58, 58, h - 116, c - 116);
    r.lineWidth = 2.4;
    for (let [U, H, B] of [
      [58, 58, 0],
      [h - 58, 58, 1],
      [h - 58, c - 58, 2],
      [58, c - 58, 3],
    ]) {
      r.save();
      r.translate(U, H);
      r.rotate((B * Math.PI) / 2);
      for (let j = 40; j <= 128; j += 22) {
        r.beginPath();
        r.arc(0, 0, j, 0, Math.PI / 2);
        r.stroke();
      }
      r.restore();
    }
  } else {
    if (n === 'postal') {
      r.globalAlpha = 1;
      paintPatternBlock(r, e, 0, 0, h, 250, 88);
    } else {
      if (n === 'pase') {
        r.globalAlpha = 1;
        paintPatternBlock(r, e, 0, 0, h, 150, 91);
        r.fillStyle = e.ribbon.color;
        r.fillRect(0, 150, h, 10);
        r.strokeStyle = o;
        r.setLineDash([4, 18]);
        r.lineCap = 'round';
        r.lineWidth = 6;
        r.globalAlpha = 0.8;
        r.beginPath();
        r.moveTo(62, 905);
        r.lineTo(h - 62, 905);
        r.stroke();
        r.setLineDash([]);
      }
    }
  }
  r.globalAlpha = 1;
  const y =
    t.hand === 'caveat'
      ? ['600', "'Caveat', cursive", 0.82]
      : t.hand === 'titulo'
        ? [s.w || '400', s.f, 0.56]
        : ['400', FONT_SCRIPT, 1];
  const b = (U, H, B, j, K, le) => {
    if (!U) {
      return;
    }
    let me = j * y[2];
    r.textAlign = 'center';
    do ((r.font = `${y[0]} ${Math.round(me)}px ${y[1]}`), (me -= 3));
    while (r.measureText(U).width > K && me > 22);
    r.fillStyle = r.strokeStyle = le;
    r.lineWidth = 1.6;
    r.fillText(U, H, B);
    if (y[2] === 1) {
      r.strokeText(U, H, B);
    }
  };
  t.bhits = [];
  const T = m ? m.b[1] - 66 : n === 'postal' ? 480 : 420;
  const S = textOf(t, 'bhead');
  const M = textOf(t, 'btext');
  if (S) {
    b(S, 450, T, 112, 660, o);
    t.bhits.push({
      k: 'bhead',
      x: 120,
      y: T - 90,
      w: 660,
      h: 120,
    });
  }
  const stamp = STAMPS[backStampOf(t)];
  if (stamp) {
    // On its own, large and centred; under the hidden secret, in the room that is left.
    const from = m ? m.b[1] + m.b[3] + (n === 'cartel' ? 18 : 0) : 0;
    const to = n === 'pase' ? 890 : M ? 1072 : n === 'cartel' ? 1150 : 1090;
    const U = m ? Math.min(130, to - from - 28) / 32 : 7;
    const y = m ? (from + to) / 2 : S ? T + 220 : 630;
    r.save();
    r.translate(450 - 16 * U, y - 16 * U);
    r.scale(U, U);
    r.strokeStyle = o;
    r.lineWidth = m ? 1.7 : 1.2;
    r.lineCap = r.lineJoin = 'round';
    r.stroke(new Path2D(stamp));
    r.restore();
    t.bhits.push({
      k: 'bstamp',
      x: 450 - 20 * U,
      y: y - 20 * U,
      w: 40 * U,
      h: 40 * U,
    });
  }
  if (M) {
    const U = n === 'pase' ? 1040 : 1110;
    r.textAlign = 'center';
    r.fillStyle = a.ink;
    let H = 34;
    do ((r.font = `500 ${H}px ${FONT_SANS}`), H--);
    while (r.measureText(M).width > 680 && H > 20);
    r.fillText(M, 450, U);
    t.bhits.push({
      k: 'btext',
      x: 100,
      y: U - 40,
      w: 700,
      h: 60,
    });
  }
  paintGrain(r, h, c, randomFor(89), 0.5);
  const E = (U) => {
    if (n === 'pase') {
      U.save();
      U.globalCompositeOperation = 'destination-out';
      U.fillStyle = '#000';
      for (let H of [0, h]) {
        U.beginPath();
        U.arc(H, 905, 42, 0, 7);
        U.fill();
      }
      U.restore();
    }
  };
  if (!m) {
    E(r);
    r.restore();
    i._mask = d;
    return i;
  }
  let x;
  let _ = 104;
  r.save();
  r.fillStyle = mixColors(a.bg, l ? '#ffffff' : '#000000', 0.05);
  r.fill(m.p);
  r.clip(m.p);
  r.strokeStyle = 'rgba(0,0,0,.30)';
  r.shadowColor = 'rgba(0,0,0,.4)';
  r.shadowBlur = 14;
  r.shadowOffsetX = 3;
  r.shadowOffsetY = 5;
  r.lineWidth = 3;
  r.stroke(m.p);
  r.restore();
  r.textAlign = 'center';
  do {
    r.font = `${s.w || 400} ${Math.round(_ * s.k)}px ${s.f}`;
    x = wrapLines(r, t.secret, m.w);
    if (x.length * _ * 1.06 <= m.h && Math.max(...x.map((U) => r.measureText(U).width)) <= m.w) {
      break;
    }
    _ -= 3;
  } while (_ > 30);
  r.fillStyle = a.ink;
  x.forEach((U, H) => r.fillText(U, m.x, m.y - (x.length * _ * 1.06) / 2 + _ * 0.84 + H * _ * 1.06));
  E(r);
  const A = createCanvas(600, 840);
  A.getContext('2d').drawImage(i, 0, 0);
  const L = mixColors(o, '#ffffff', l ? 0.35 : 0.52);
  const D = mixColors(o, '#000000', l ? 0.25 : 0.06);
  const k = r.createLinearGradient(m.b[0], m.b[1], m.b[0] + m.b[2], m.b[1] + m.b[3]);
  [
    [D, 0],
    [L, 0.28],
    [o, 0.5],
    [L, 0.74],
    [D, 1],
  ].forEach(([U, H]) => k.addColorStop(H, U));
  r.save();
  r.clip(m.p);
  r.fillStyle = k;
  r.fillRect(...m.b);
  r.strokeStyle = 'rgba(255,255,255,.26)';
  r.lineWidth = 1.3;
  for (let U = 0; U < 26; U++) {
    r.beginPath();
    for (let H = 0; H <= 60; H++) {
      const B = m.b[0] + (H / 60) * m.b[2];
      const j = m.b[1] + (U / 25) * m.b[3] + Math.sin(H * 0.42 + U * 0.5) * 12;
      if (H) {
        r.lineTo(B, j);
      } else {
        r.moveTo(B, j);
      }
    }
    r.stroke();
  }
  const N = luminance(mixColors(o, L, 0.5)) > 0.32 ? mixColors(o, '#000000', 0.62) : '#fffaf0';
  b(textOf(t, 'foil'), m.x, m.y + 34, 124, m.w * 0.86, N);
  r.strokeStyle = 'rgba(255,255,255,.55)';
  r.lineWidth = 5;
  r.stroke(m.p);
  r.restore();
  r.save();
  r.translate(m.x, m.y);
  r.scale(1 + 30 / m.b[2], 1 + 30 / m.b[3]);
  r.translate(-m.x, -m.y);
  r.strokeStyle = o;
  r.globalAlpha = 0.6;
  r.lineWidth = 2.4;
  r.stroke(m.p);
  r.restore();
  E(r);
  r.restore();
  u.save();
  u.clip(m.p);
  u.fillStyle = 'rgb(0,92,205)';
  u.fillRect(...m.b);
  u.restore();
  i._under = A;
  i._mask = d;
  i._shape = m;
  i._flat = p;
  i._ctx = r;
  return i;
}

export function cardBackMaterial(e) {
  const t = new CanvasTexture(e);
  const i = new CanvasTexture(e._mask);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return new MeshStandardMaterial({
    map: t,
    color: new Color(0.8, 0.8, 0.8),
    metalnessMap: i,
    roughnessMap: i,
    metalness: 1,
    roughness: 1,
    envMapIntensity: 0.6,
    alphaTest: 0.5,
  });
}
