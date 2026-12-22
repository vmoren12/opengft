/** Interpolation, easing, seeded randomness and distance helpers. */

export const clamp = (e, t, i) => (e < t ? t : e > i ? i : e);

export const lerp = (e, t, i) => e + (t - e) * i;

export const smoothstep = (e) => e * e * (3 - 2 * e);

export const easeOutCubic = (e) => 1 - Math.pow(1 - e, 3);

export const easeInOutCubic = (e) => (e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2);

export const easeOutBack = (e, t = 1.4) => 1 + (t + 1) * Math.pow(e - 1, 3) + t * Math.pow(e - 1, 2);

export const damp = (e, t, i, r) => lerp(e, t, 1 - Math.exp(-i * r));

export function seededRandom(e) {
  let t = e >>> 0;
  return function () {
    t |= 0;
    t = (t + 1831565813) | 0;
    let i = Math.imul(t ^ (t >>> 15), 1 | t);
    i = (i + Math.imul(i ^ (i >>> 7), 61 | i)) ^ i;
    return ((i ^ (i >>> 14)) >>> 0) / 4294967296;
  };
}

export function noise1D(e, t = 0) {
  const i = Math.floor(e);
  const r = e - i;
  const a = (s) => {
    const o = Math.sin((s + t * 131.7) * 127.1) * 43758.5453;
    return o - Math.floor(o);
  };
  const n = r * r * (3 - 2 * r);
  return lerp(a(i), a(i + 1), n) * 2 - 1;
}

export function roundedBoxDistance(e, t, i, r, a, n, s, o) {
  const l = Math.abs(e);
  const h = Math.abs(t);
  const c = Math.abs(i);
  const d = l - (r - s);
  const u = h - (a - s);
  const p = c - (n - s);
  const v = Math.max(d, 0);
  const f = Math.max(u, 0);
  const g = Math.max(p, 0);
  const m = Math.hypot(v, f, g);
  const w = Math.min(Math.max(d, Math.max(u, p)), 0);
  o[0] = m + w - s;
  if (m > 1e-6) {
    o[1] = (v / m) * Math.sign(e || 1);
    o[2] = (f / m) * Math.sign(t || 1);
    o[3] = (g / m) * Math.sign(i || 1);
  } else {
    if (d >= u && d >= p) {
      o[1] = Math.sign(e || 1);
      o[2] = 0;
      o[3] = 0;
    } else {
      if (u >= p) {
        o[1] = 0;
        o[2] = Math.sign(t || 1);
        o[3] = 0;
      } else {
        o[1] = 0;
        o[2] = 0;
        o[3] = Math.sign(i || 1);
      }
    }
  }
  return o;
}
