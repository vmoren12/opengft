/** Position-based physics for ribbons, threads and paper. */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, Mesh, Vector3 } from 'three';
import { clamp, roundedBoxDistance } from '../core/math.js';
import { BOX } from './box.js';

const hit = new Float64Array(4);

const scratchVector = new Vector3();

export const RibbonStrip = class {
  constructor(e, t, i = {}) {
    this.opts = Object.assign(
      {
        dome: 0.06,
        notchStart: false,
        notchEnd: false,
        uvScale: 1,
        uv1: false,
        cross: 3,
        thickness: 0,
        subdiv: 1,
      },
      i,
    );
    this.sd = Math.max(1, this.opts.subdiv | 0);
    this.srcMax = e;
    e = (e - 1) * this.sd + 1;
    this.max = e;
    if (this.sd > 1) {
      this._P = new Float32Array(e * 3);
      this._N = new Float32Array(e * 3);
    }
    const r = (this.c = this.opts.cross);
    const a = this.opts.thickness > 0;
    const n = (this.R = a ? r * 2 : r);
    const s = new BufferGeometry();
    this.pos = new Float32Array(e * n * 3);
    this.uv = new Float32Array(e * n * 2);
    s.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    s.setAttribute('uv', new BufferAttribute(this.uv, 2).setUsage(DynamicDrawUsage));
    if (this.opts.uv1) {
      this.uv1 = new Float32Array(e * n * 2);
      s.setAttribute('uv1', new BufferAttribute(this.uv1, 2).setUsage(DynamicDrawUsage));
    }
    this.segIdx = [];
    for (let l = 0; l < e - 1; l++) {
      const h = l * n;
      const c = (l + 1) * n;
      const d = [];
      for (let u = 0; u < r - 1; u++) {
        d.push(h + u, c + u, h + u + 1, h + u + 1, c + u, c + u + 1);
      }
      if (a) {
        for (let u = 0; u < r - 1; u++) {
          const p = h + r + u;
          const v = c + r + u;
          d.push(p, p + 1, v, p + 1, v + 1, v);
        }
        d.push(h, h + r, c, h + r, c + r, c);
        d.push(h + r - 1, c + r - 1, h + 2 * r - 1, h + 2 * r - 1, c + r - 1, c + 2 * r - 1);
      }
      this.segIdx.push(d);
    }
    this.perSeg = this.segIdx[0] ? this.segIdx[0].length : 0;
    const o = [];
    for (let l of this.segIdx) {
      o.push(...l);
    }
    this.capStart = o.length;
    if (a) {
      for (let l = 0; l < (r - 1) * 12; l++) {
        o.push(0);
      }
    }
    s.setIndex(o);
    s.setDrawRange(0, 0);
    this.geometry = s;
    this.mesh = Array.isArray(t)
      ? (() => {
          const l = new Group();
          t.forEach((h) => l.add(new Mesh(s, h)));
          return l;
        })()
      : new Mesh(s, t);
    this.mesh.frustumCulled = false;
    this.meshes = Array.isArray(t) ? this.mesh.children : [this.mesh];
    this.prof = [];
    for (let l = 0; l < r; l++) {
      const h = l / (r - 1);
      this.prof.push({
        u: h,
        s: 0.5 - h,
        h: Math.sin(Math.PI * h),
      });
    }
  }
  update(e, t, i, r, a) {
    const n = this.sd;
    if (n === 1 || i < 3) {
      return this.build(e, t, Math.min(i, this.srcMax), r, a);
    }
    i = Math.min(i, this.srcMax);
    const s = this._P;
    const o = this._N;
    let l = 0;
    for (let u = 0; u < i - 1; u++) {
      const p = Math.max(0, u - 1) * 3;
      const v = u * 3;
      const f = (u + 1) * 3;
      const g = Math.min(i - 1, u + 2) * 3;
      for (let m = 0; m < n; m++) {
        const w = m / n;
        const y = w * w;
        const b = y * w;
        for (let T = 0; T < 3; T++) {
          const S = e[p + T];
          const M = e[v + T];
          const E = e[f + T];
          const x = e[g + T];
          s[l + T] =
            0.5 * (2 * M + (-S + E) * w + (2 * S - 5 * M + 4 * E - x) * y + (-S + 3 * M - 3 * E + x) * b);
          o[l + T] = t[v + T] * (1 - w) + t[f + T] * w;
        }
        l += 3;
      }
    }
    const h = (i - 1) * 3;
    s[l] = e[h];
    s[l + 1] = e[h + 1];
    s[l + 2] = e[h + 2];
    o[l] = t[h];
    o[l + 1] = t[h + 1];
    o[l + 2] = t[h + 2];
    const c = (i - 1) * n + 1;
    const d = typeof r == 'function' ? (u, p) => r(Math.round(u / n), i) : r;
    return this.build(s, o, c, d, a);
  }
  build(e, t, i, r, a) {
    i = Math.min(i, this.max);
    const n = this.pos;
    const s = this.uv;
    const o = this.opts;
    const l = this.c;
    const h = this.R;
    const c = this.prof;
    const d = o.thickness;
    let u = 0;
    for (let f = 0; f < i; f++) {
      const g = Math.max(0, f - 1) * 3;
      const m = Math.min(i - 1, f + 1) * 3;
      const w = f * 3;
      let y = e[m] - e[g];
      let b = e[m + 1] - e[g + 1];
      let T = e[m + 2] - e[g + 2];
      const S = Math.hypot(y, b, T) || 1;
      y /= S;
      b /= S;
      T /= S;
      let M = t[w];
      let E = t[w + 1];
      let x = t[w + 2];
      let _ = b * x - T * E;
      let A = T * M - y * x;
      let L = y * E - b * M;
      let D = Math.hypot(_, A, L);
      if (D < 1e-5) {
        _ = 1;
        A = 0;
        L = 0;
        D = 1;
      }
      _ /= D;
      A /= D;
      L /= D;
      M = A * T - L * b;
      E = L * y - _ * T;
      x = _ * b - A * y;
      const k = typeof r == 'function' ? r(f, i) : r;
      const N = k * o.dome;
      const U = e[w];
      const H = e[w + 1];
      const B = e[w + 2];
      const j = o.notchEnd && f === i - 1 ? -1 : o.notchStart && f === 0 ? 1 : 0;
      for (let K = 0; K < l; K++) {
        const le = c[K];
        const me = (f * h + K) * 3;
        const Y = le.s * k;
        const ee = le.h * N;
        let ue = U + _ * Y + M * ee;
        let be = H + A * Y + E * ee;
        let ie = B + L * Y + x * ee;
        if (j) {
          const _e = k * 0.55 * (1 - Math.abs(le.s) * 2) * j;
          ue += y * _e;
          be += b * _e;
          ie += T * _e;
        }
        n[me] = ue;
        n[me + 1] = be;
        n[me + 2] = ie;
        if (d) {
          const _e = me + l * 3;
          n[_e] = ue - M * d;
          n[_e + 1] = be - E * d;
          n[_e + 2] = ie - x * d;
        }
      }
      if (f > 0) {
        u += Math.hypot(U - e[w - 3], H - e[w - 2], B - e[w - 1]);
      }
      if (a) {
        a(f, i, s, f * h * 2, this.uv1, l);
      } else {
        const K = (u / Math.max(k, 0.001)) * o.uvScale;
        for (let le = 0; le < l; le++) {
          const me = (f * h + le) * 2;
          s[me] = c[le].u;
          s[me + 1] = K;
        }
      }
      if (d) {
        for (let K = 0; K < l; K++) {
          const le = (f * h + K) * 2;
          const me = le + l * 2;
          s[me] = s[le];
          s[me + 1] = s[le + 1];
        }
      }
    }
    if (this.collider) {
      this.collider(n, i * h);
    }
    const p = this.geometry;
    let v = Math.max(0, i - 1) * this.perSeg;
    if (d && i > 1) {
      const f = p.index.array;
      const g = [];
      for (let m of [0, i - 1]) {
        const w = m * h;
        for (let y = 0; y < l - 1; y++) {
          g.push(w + y, w + y + 1, w + l + y, w + y + 1, w + l + y + 1, w + l + y);
        }
      }
      if (i - 1 < this.segIdx.length) {
        const m = v;
        for (let w = 0; w < g.length; w++) {
          f[m + w] = g[w];
        }
        if (this._dirtyFrom !== undefined && this._dirtyFrom !== m) {
          this.restoreSlots(this._dirtyFrom, g.length);
        }
        this._dirtyFrom = m;
        v += g.length;
        p.index.needsUpdate = true;
      }
    }
    p.attributes.position.needsUpdate = true;
    p.attributes.uv.needsUpdate = true;
    if (this.uv1) {
      p.attributes.uv1.needsUpdate = true;
    }
    p.setDrawRange(0, v);
    computeNormals(p);
  }
  restoreSlots(e, t) {
    const i = this.geometry.index.array;
    const r = this.perSeg;
    for (let a = e; a < e + t && a < this.segIdx.length * r; a++) {
      const n = Math.floor(a / r);
      const s = a % r;
      i[a] = this.segIdx[n][s];
    }
  }
};

export function boxCollider(e, t = 0.004) {
  return (i, r) => {
    if (!e.boxSolid) {
      return;
    }
    const a = e.M.elements;
    const n = e.Minv.elements;
    const [s, o, l] = e.ext;
    for (let h = 0; h < r; h++) {
      const c = h * 3;
      const d = i[c];
      const u = i[c + 1];
      const p = i[c + 2];
      const v = n[0] * d + n[4] * u + n[8] * p + n[12];
      const f = n[1] * d + n[5] * u + n[9] * p + n[13];
      const g = n[2] * d + n[6] * u + n[10] * p + n[14];
      if (
        Math.abs(v) > s + t ||
        Math.abs(f) > o + t ||
        Math.abs(g) > l + t ||
        (roundedBoxDistance(v, f, g, s + t, o + t, l + t, t, hit), hit[0] >= 0)
      ) {
        continue;
      }
      const m = -hit[0];
      i[c] += (a[0] * hit[1] + a[4] * hit[2] + a[8] * hit[3]) * m;
      i[c + 1] += (a[1] * hit[1] + a[5] * hit[2] + a[9] * hit[3]) * m;
      i[c + 2] += (a[2] * hit[1] + a[6] * hit[2] + a[10] * hit[3]) * m;
    }
  };
}

function pushOutOfBox(e, t, i) {
  const r = t.M.elements;
  const a = t.Minv.elements;
  const [n, s, o] = t.ext;
  const l = e.x;
  const h = e.y;
  const c = e.z;
  const d = a[0] * l + a[4] * h + a[8] * c + a[12];
  const u = a[1] * l + a[5] * h + a[9] * c + a[13];
  const p = a[2] * l + a[6] * h + a[10] * c + a[14];
  roundedBoxDistance(d, u, p, n + i, s + i, o + i, i, hit);
  if (hit[0] >= 0) {
    return e;
  }
  const v = -hit[0];
  e.x += (r[0] * hit[1] + r[4] * hit[2] + r[8] * hit[3]) * v;
  e.y += (r[1] * hit[1] + r[5] * hit[2] + r[9] * hit[3]) * v;
  e.z += (r[2] * hit[1] + r[6] * hit[2] + r[10] * hit[3]) * v;
  return e;
}

export const FloorPile = class {
  constructor() {
    this.S = 0.055;
    this.N = 170;
    this.half = (this.N * this.S) / 2;
    this.cells = new Array(this.N * this.N);
    this.bodies = [];
    this.rank = 0;
  }
  add(e) {
    const t = e.subs || 1;
    e.tokens = Array.from(
      {
        length: t,
      },
      (i, r) => ({
        b: e,
        i: r,
        rank: Infinity,
        th: e.th,
        cells: [],
      }),
    );
    e.sup = new Float32Array(e.n);
    e.press = 0;
    e.fresh = true;
    this.bodies.push(e);
    return e;
  }
  remove(e) {
    if (!e) {
      return;
    }
    for (let i of e.tokens) {
      this.lift(i);
    }
    const t = this.bodies.indexOf(e);
    if (t >= 0) {
      this.bodies.splice(t, 1);
    }
  }
  lift(e) {
    for (let t of e.cells) {
      const i = this.cells[t];
      const r = i.indexOf(e);
      if (r >= 0) {
        i.splice(r, 1);
      }
    }
    e.cells.length = 0;
  }
  ix(e) {
    return Math.floor((e + this.half) / this.S);
  }
  claim(e, t, i, r) {
    const a = this.N;
    const n = Math.max(0, this.ix(t - r));
    const s = Math.min(a - 1, this.ix(t + r));
    const o = Math.max(0, this.ix(i - r));
    const l = Math.min(a - 1, this.ix(i + r));
    for (let h = n; h <= s; h++) {
      for (let c = o; c <= l; c++) {
        const d = c * a + h;
        const u = this.cells[d] || (this.cells[d] = []);
        if (u[u.length - 1] !== e && u.indexOf(e) < 0) {
          u.push(e);
          e.cells.push(d);
        }
      }
    }
  }
  under(e, t, i, r, a) {
    const n = this.N;
    const s = Math.max(0, this.ix(e - i));
    const o = Math.min(n - 1, this.ix(e + i));
    const l = Math.max(0, this.ix(t - i));
    const h = Math.min(n - 1, this.ix(t + i));
    let c = 0;
    for (let d = s; d <= o; d++) {
      for (let u = l; u <= h; u++) {
        const p = this.cells[u * n + d];
        if (!p) {
          continue;
        }
        let v = 0;
        for (let f of p) {
          if (!(f.rank >= r || f === a || (a && f.b === a.b && Math.abs(f.i - a.i) <= 1))) {
            v += f.th;
          }
        }
        if (v > c) {
          c = v;
        }
      }
    }
    return c;
  }
  frame(e) {
    const t = BOX.floorY;
    for (let i of this.bodies) {
      if (i.asleep() && !i.fresh) {
        if (i.flat && i.press < 0.5 && this.covered(i)) {
          i.flat();
        }
        continue;
      }
      i.fresh = false;
      const { pos: r, n: a, sup: n, tokens: s } = i;
      const o = i.per || a;
      for (let c of s) {
        this.lift(c);
        c.g = 0;
      }
      for (let c = 0; c < a; c++) {
        const d = c * 3;
        const u = s[Math.min(s.length - 1, Math.floor(c / o))];
        if (r[d + 1] < t + n[c] + i.gap) {
          u.g++;
          this.claim(u, r[d], r[d + 2], i.r);
        }
      }
      for (let c of s) {
        if (c.g) {
          if (c.rank === Infinity) {
            c.rank = ++this.rank;
            if (!i.landed) {
              i.landed = true;
              if (i.onLand) {
                i.onLand();
              }
            }
          }
        } else {
          c.rank = Infinity;
        }
      }
      const l = (i.hangs && i.hangs() ? 0.12 : 1.1) * e;
      for (let c = 0; c < a; c++) {
        const d = c * 3;
        if (r[d + 1] > t + 0.7) {
          n[c] = 0;
          continue;
        }
        const u = s[Math.min(s.length - 1, Math.floor(c / o))];
        const p = this.under(r[d], r[d + 2], i.sr, u.rank, u);
        if (r[d + 1] > t + p + i.gap) {
          n[c] = p;
        } else {
          n[c] += clamp(p - n[c], -l, l);
        }
      }
      // What still hangs from the box is not flattened by what lies over it.
      const h = !(i.hangs && i.hangs()) && this.covered(i) ? 1 : 0;
      i.press += (h - i.press) * Math.min(1, e * 6);
    }
  }
  covered(e) {
    const { pos: t, n: i, tokens: r } = e;
    const a = r[Math.floor(r.length / 2)];
    for (let n = 0; n < 9; n++) {
      const s = Math.round((n / 8) * (i - 1)) * 3;
      const o =
        this.cells[clamp(this.ix(t[s + 2]), 0, this.N - 1) * this.N + clamp(this.ix(t[s]), 0, this.N - 1)];
      if (o && o.some((l) => l.b !== e && l.rank > a.rank && l.rank < Infinity)) {
        return true;
      }
    }
    return false;
  }
  addRope(e, t = {}) {
    const i = t.per || 7;
    e.sup = this.add(
      Object.assign(
        {
          n: e.n,
          pos: e.pos,
          per: i,
          subs: Math.ceil(e.n / i),
          th: 0.011,
          r: 0.07,
          sr: 0.05,
          gap: 0.07,
          asleep: () => e.sleeping,
        },
        t,
      ),
    ).sup;
    return (e.pile = this.bodies[this.bodies.length - 1]);
  }
};

export function hasSettled(e, t, i) {
  return i || !e.pile || !e.pile.landed
    ? ((e.restT = 0), 1)
    : ((e.restT = (e.restT || 0) + t), 1 - 0.34 * clamp((e.restT - 0.45) / 0.9, 0, 1));
}

export function isLying(e, t, i, r, a) {
  const n = BOX.floorY + a;
  for (let s = 0; s < r; s++) {
    if (t[s * 3 + 1] > n + i[s]) {
      return false;
    }
  }
  return true;
}

export function resolvePointInBox(e, t, i, r) {
  const a = i.M.elements;
  const n = i.Minv.elements;
  const [s, o, l] = i.ext;
  const h = e[t];
  const c = e[t + 1];
  const d = e[t + 2];
  const u = n[0] * h + n[4] * c + n[8] * d + n[12];
  const p = n[1] * h + n[5] * c + n[9] * d + n[13];
  const v = n[2] * h + n[6] * c + n[10] * d + n[14];
  if (
    Math.abs(u) > s + r ||
    Math.abs(p) > o + r ||
    Math.abs(v) > l + r ||
    (roundedBoxDistance(u, p, v, s + r, o + r, l + r, r, hit), hit[0] >= 0)
  ) {
    return false;
  }
  const f = -hit[0];
  e[t] += (a[0] * hit[1] + a[4] * hit[2] + a[8] * hit[3]) * f;
  e[t + 1] += (a[1] * hit[1] + a[5] * hit[2] + a[9] * hit[3]) * f;
  e[t + 2] += (a[2] * hit[1] + a[6] * hit[2] + a[10] * hit[3]) * f;
  return true;
}

export function touchesBox(e, t, i) {
  const r = i.Minv.elements;
  const [a, n, s] = i.ext;
  const o = 0.1;
  for (let l = 0; l < t; l++) {
    const h = l * 3;
    const c = r[0] * e[h] + r[4] * e[h + 1] + r[8] * e[h + 2] + r[12];
    const d = r[1] * e[h] + r[5] * e[h + 1] + r[9] * e[h + 2] + r[13];
    const u = r[2] * e[h] + r[6] * e[h + 1] + r[10] * e[h + 2] + r[14];
    if (d > n - 0.12 && Math.abs(c) < a + o && Math.abs(u) < s + o) {
      return true;
    }
  }
  return false;
}

export function resolveTriangles(e, t, i, r, a, n, s, o = 0.14) {
  const l = a.Minv.elements;
  const h = a.M.elements;
  const [c, d, u] = a.ext;
  let p = 0;
  let v = 0;
  let f = 0;
  let g = 9;
  let m = -9;
  let w = 9;
  let y = -9;
  for (let A = 0; A < r; A++) {
    const L = A * 3;
    const D = l[0] * t[L] + l[4] * t[L + 1] + l[8] * t[L + 2] + l[12];
    const k = l[1] * t[L] + l[5] * t[L + 1] + l[9] * t[L + 2] + l[13];
    const N = l[2] * t[L] + l[6] * t[L + 1] + l[10] * t[L + 2] + l[14];
    v += D;
    f += N;
    if (k > d - 0.03 && k < d + o && Math.abs(D) < c + 0.05 && Math.abs(N) < u + 0.05) {
      p++;
      g = Math.min(g, D);
      m = Math.max(m, D);
      w = Math.min(w, N);
      y = Math.max(y, N);
    }
  }
  if (!p) {
    e.slideT = 0;
    return;
  }
  v /= r;
  f /= r;
  if (!e.slideDir) {
    const A = v / c;
    const L = f / u;
    if (o > 0.2 && Math.abs(m - g - (y - w)) > 0.3) {
      e.slideDir = m - g > y - w ? [0, L < -0.05 ? -1 : 1] : [A < -0.05 ? -1 : 1, 0];
    } else {
      e.slideDir =
        Math.abs(A) + Math.abs(L) < 0.08
          ? [1, 0]
          : Math.abs(A) > Math.abs(L)
            ? [Math.sign(A), 0]
            : [0, Math.sign(L)];
    }
  }
  e.slideT = (e.slideT || 0) + n;
  const [b, T] = e.slideDir;
  const S = 5 + e.slideT * 7;
  const M = S * n * s;
  const E = (h[0] * b + h[8] * T) * M;
  const x = (h[1] * b + h[9] * T) * M;
  const _ = (h[2] * b + h[10] * T) * M;
  for (let A = 0; A < r; A++) {
    const L = A * 3;
    i[L] -= E;
    i[L + 1] -= x;
    i[L + 2] -= _;
  }
}

export function computeNormals(e) {
  const t = e.attributes.position.array;
  const i = e.index.array;
  const r = e.attributes.normal;
  if (!r || r.array.length !== t.length) {
    return e.computeVertexNormals();
  }
  const a = r.array;
  const n = Math.min(i.length, e.drawRange.start + e.drawRange.count);
  a.fill(0);
  for (let s = e.drawRange.start; s < n; s += 3) {
    const o = i[s] * 3;
    const l = i[s + 1] * 3;
    const h = i[s + 2] * 3;
    const c = t[l];
    const d = t[l + 1];
    const u = t[l + 2];
    const p = t[h] - c;
    const v = t[h + 1] - d;
    const f = t[h + 2] - u;
    const g = t[o] - c;
    const m = t[o + 1] - d;
    const w = t[o + 2] - u;
    const y = v * w - f * m;
    const b = f * g - p * w;
    const T = p * m - v * g;
    a[o] += y;
    a[o + 1] += b;
    a[o + 2] += T;
    a[l] += y;
    a[l + 1] += b;
    a[l + 2] += T;
    a[h] += y;
    a[h + 1] += b;
    a[h + 2] += T;
  }
  for (let s = 0; s < a.length; s += 3) {
    const o = 1 / (Math.sqrt(a[s] * a[s] + a[s + 1] * a[s + 1] + a[s + 2] * a[s + 2]) || 1);
    a[s] *= o;
    a[s + 1] *= o;
    a[s + 2] *= o;
  }
  r.needsUpdate = true;
}

export const Rope = class {
  constructor(e, t = {}) {
    this.n = e;
    this.pos = new Float32Array(e * 3);
    this.prev = new Float32Array(e * 3);
    this.nrm = new Float32Array(e * 3);
    this.w = new Float32Array(e).fill(1);
    this.rest = new Float32Array(Math.max(1, e - 1));
    this.contact = new Uint8Array(e);
    this.near = new Uint8Array(e);
    this.cn = new Float32Array(e * 3);
    this.attached = new Uint8Array(e);
    this.local = new Float32Array(e * 3);
    this.pins = new Map();
    Object.assign(
      this,
      {
        gravity: 28,
        damping: 0.985,
        thick: 0.012,
        friction: 0.55,
        bendMin: 0,
        bendK: 0.5,
        iterations: 10,
        collideBox: true,
        floorY: -1.2,
        floorFriction: 0.6,
        sleeping: false,
        sleepT: 0,
      },
      t,
    );
    for (let i = 0; i < e; i++) {
      this.nrm[i * 3 + 1] = 1;
    }
  }
  setPoint(e, t, i, r) {
    const a = e * 3;
    this.pos[a] = this.prev[a] = t;
    this.pos[a + 1] = this.prev[a + 1] = i;
    this.pos[a + 2] = this.prev[a + 2] = r;
  }
  restFromCurrent(e = 1) {
    for (let t = 0; t < this.n - 1; t++) {
      const i = t * 3;
      const r = i + 3;
      this.rest[t] =
        Math.hypot(
          this.pos[r] - this.pos[i],
          this.pos[r + 1] - this.pos[i + 1],
          this.pos[r + 2] - this.pos[i + 2],
        ) * e;
    }
  }
  totalRest(e = this.n - 1) {
    let t = 0;
    for (let i = 0; i < e; i++) {
      t += Math.max(0, this.rest[i]);
    }
    return t;
  }
  step(e, t) {
    if (this.sleeping) {
      if (this.pins.size === 0) {
        return;
      }
      this.sleeping = false;
    }
    const i = this.canSleep ? hasSettled(this, e, this.pins.size > 0 || this.onBox) : 1;
    const r = this.n;
    const a = this.pos;
    const n = this.prev;
    const s = this.w;
    const o = t.M.elements;
    const l = t.Minv.elements;
    const h = t.Mprev.elements;
    const c = t.MprevInv.elements;
    const d = this.gravity * e * e;
    let u = 0;
    for (let v = 0; v < r; v++) {
      const f = v * 3;
      if (this.attached[v]) {
        const b = this.local[f];
        const T = this.local[f + 1];
        const S = this.local[f + 2];
        const M = o[0] * b + o[4] * T + o[8] * S + o[12];
        const E = o[1] * b + o[5] * T + o[9] * S + o[13];
        const x = o[2] * b + o[6] * T + o[10] * S + o[14];
        n[f] = a[f];
        n[f + 1] = a[f + 1];
        n[f + 2] = a[f + 2];
        a[f] = M;
        a[f + 1] = E;
        a[f + 2] = x;
        continue;
      }
      const g = this.pins.get(v);
      if (g) {
        n[f] = a[f];
        n[f + 1] = a[f + 1];
        n[f + 2] = a[f + 2];
        const b = g.k ?? 0.35;
        let T = g.x;
        let S = g.y;
        let M = g.z;
        if (this.attached[0] && v > 0) {
          const E = this.reachTo ? this.reachTo(v) : this.totalRest(v);
          const x = a[0];
          const _ = a[1];
          const A = a[2];
          const L = T - x;
          const D = S - _;
          const k = M - A;
          const N = Math.hypot(L, D, k);
          if (N > E * 0.995) {
            const U = (E * 0.995) / N;
            T = x + L * U;
            S = _ + D * U;
            M = A + k * U;
          }
        }
        scratchVector.set(T, S, M);
        if (this.collideBox) {
          pushOutOfBox(scratchVector, t, this.thick * 1.5);
        }
        a[f] += (scratchVector.x - a[f]) * b;
        a[f + 1] += (scratchVector.y - a[f + 1]) * b;
        a[f + 2] += (scratchVector.z - a[f + 2]) * b;
        continue;
      }
      if (this.contact[v] === 1 && this.collideBox && !(this.canSleep && this.pins.size === 0)) {
        const b = a[f];
        const T = a[f + 1];
        const S = a[f + 2];
        const M = c[0] * b + c[4] * T + c[8] * S + c[12];
        const E = c[1] * b + c[5] * T + c[9] * S + c[13];
        const x = c[2] * b + c[6] * T + c[10] * S + c[14];
        const _ = o[0] * M + o[4] * E + o[8] * x + o[12];
        const A = o[1] * M + o[5] * E + o[9] * x + o[13];
        const L = o[2] * M + o[6] * E + o[10] * x + o[14];
        const D = 1;
        const k = (_ - b) * D;
        const N = (A - T) * D;
        const U = (L - S) * D;
        a[f] += k;
        a[f + 1] += N;
        a[f + 2] += U;
        n[f] += k;
        n[f + 1] += N;
        n[f + 2] += U;
      }
      const m = (a[f] - n[f]) * this.damping * i;
      const w = (a[f + 1] - n[f + 1]) * this.damping * i;
      const y = (a[f + 2] - n[f + 2]) * this.damping * i;
      u += Math.abs(m) + Math.abs(w) + Math.abs(y);
      n[f] = a[f];
      n[f + 1] = a[f + 1];
      n[f + 2] = a[f + 2];
      if (this.flutter) {
        const b = this.flutter * e * e * (this.contact[v] || this.restT > 0 ? 0 : 1);
        this._ft = (this._ft || 0) + e * 0.02;
        a[f] += m + Math.sin(this._ft * 9 + v * 0.6) * b;
        a[f + 1] += w - d;
        a[f + 2] += y + Math.cos(this._ft * 7 + v * 0.5) * b;
      } else {
        a[f] += m;
        a[f + 1] += w - d;
        a[f + 2] += y;
      }
    }
    (this._c2 || (this._c2 = new Uint8Array(r))).set(this.contact);
    this.contact.fill(0);
    this.near.fill(0);
    const p = this.iterations;
    for (let v = 0; v < p; v++) {
      for (let f = 0; f < r - 1; f++) {
        if (this.rest[f] < 0) {
          continue;
        }
        const g = f * 3;
        const m = g + 3;
        const w = this.isFixed(f) ? 0 : s[f];
        const y = this.isFixed(f + 1) ? 0 : s[f + 1];
        const b = w + y;
        if (b === 0) {
          continue;
        }
        const T = a[m] - a[g];
        const S = a[m + 1] - a[g + 1];
        const M = a[m + 2] - a[g + 2];
        const E = Math.sqrt(T * T + S * S + M * M) || 1e-6;
        const x = (E - this.rest[f]) / (E * b);
        a[g] += T * x * w;
        a[g + 1] += S * x * w;
        a[g + 2] += M * x * w;
        a[m] -= T * x * y;
        a[m + 1] -= S * x * y;
        a[m + 2] -= M * x * y;
      }
      if (this.bendMin > 0) {
        for (let f = 0; f < r - 2; f++) {
          if (this.rest[f] < 0 || this.rest[f + 1] < 0) {
            continue;
          }
          const g = f * 3;
          const m = g + 6;
          const w = this.isFixed(f) ? 0 : s[f];
          const y = this.isFixed(f + 2) ? 0 : s[f + 2];
          const b = w + y;
          if (b === 0) {
            continue;
          }
          const T = a[m] - a[g];
          const S = a[m + 1] - a[g + 1];
          const M = a[m + 2] - a[g + 2];
          const E = Math.sqrt(T * T + S * S + M * M) || 1e-6;
          const x = (this.rest[f] + this.rest[f + 1]) * this.bendMin;
          if (E >= x) {
            continue;
          }
          const _ = ((E - x) / (E * b)) * this.bendK;
          a[g] += T * _ * w;
          a[g + 1] += S * _ * w;
          a[g + 2] += M * _ * w;
          a[m] -= T * _ * y;
          a[m + 1] -= S * _ * y;
          a[m + 2] -= M * _ * y;
        }
      }
      if (this.bendFar) {
        for (let f = 0; f < r - 5; f++) {
          const g = f * 3;
          const m = (f + 5) * 3;
          const w = this.isFixed(f) ? 0 : s[f];
          const y = this.isFixed(f + 5) ? 0 : s[f + 5];
          const b = w + y;
          if (!b) {
            continue;
          }
          let T = 0;
          for (let L = f; L < f + 5; L++) {
            T += this.rest[L];
          }
          const S = T * this.bendFar;
          const M = a[m] - a[g];
          const E = a[m + 1] - a[g + 1];
          const x = a[m + 2] - a[g + 2];
          const _ = Math.sqrt(M * M + E * E + x * x) || 1e-6;
          if (_ >= S) {
            continue;
          }
          const A = ((_ - S) / (_ * b)) * 0.3;
          a[g] += M * A * w;
          a[g + 1] += E * A * w;
          a[g + 2] += x * A * w;
          a[m] -= M * A * y;
          a[m + 1] -= E * A * y;
          a[m + 2] -= x * A * y;
        }
      }
      if (this.stiff) {
        for (let [f, g, m] of this.stiff) {
          for (let w = v % 3; w < r - f; w += 3) {
            const y = w + f;
            if (this._c2[w] === 1 || this._c2[y] === 1 || this.isFixed(w) || this.isFixed(y)) {
              continue;
            }
            let b = 0;
            for (let D = w; D < y; D++) {
              b += this.rest[D];
            }
            const T = w * 3;
            const S = y * 3;
            const M = a[S] - a[T];
            const E = a[S + 1] - a[T + 1];
            const x = a[S + 2] - a[T + 2];
            const _ = Math.sqrt(M * M + E * E + x * x) || 1e-6;
            const A = b * g;
            if (_ >= A) {
              continue;
            }
            const L = ((_ - A) / (_ * 2)) * m;
            a[T] += M * L;
            a[T + 1] += E * L;
            a[T + 2] += x * L;
            a[S] -= M * L;
            a[S + 1] -= E * L;
            a[S + 2] -= x * L;
          }
        }
      }
      if (this.lay) {
        for (let [f, g, m] of this.lay) {
          for (let w = v % 2; w < r - f; w += 2) {
            const y = w + f;
            if (this._c2[w] !== 2 || this._c2[y] !== 2 || this.isFixed(w) || this.isFixed(y)) {
              continue;
            }
            let b = 0;
            for (let L = w; L < y; L++) {
              b += this.rest[L];
            }
            const T = w * 3;
            const S = y * 3;
            let M = a[S] - a[T];
            let E = a[S + 2] - a[T + 2];
            let x = Math.sqrt(M * M + E * E);
            const _ = b * g;
            if (x >= _) {
              continue;
            }
            if (x < 1e-4) {
              M = Math.cos(w);
              E = Math.sin(w);
              x = 1;
            }
            const A = ((x - _) / (x * 2)) * m;
            a[T] += M * A;
            a[T + 2] += E * A;
            a[S] -= M * A;
            a[S + 2] -= E * A;
          }
        }
      }
      if (this.extra) {
        for (let [f, g, m] of this.extra) {
          const w = f * 3;
          const y = g * 3;
          const b = this.isFixed(f) ? 0 : s[f];
          const T = this.isFixed(g) ? 0 : s[g];
          const S = b + T;
          if (!S) {
            continue;
          }
          const M = a[y] - a[w];
          const E = a[y + 1] - a[w + 1];
          const x = a[y + 2] - a[w + 2];
          const _ = Math.sqrt(M * M + E * E + x * x) || 1e-6;
          const A = (_ - m) / (_ * S);
          a[w] += M * A * b;
          a[w + 1] += E * A * b;
          a[w + 2] += x * A * b;
          a[y] -= M * A * T;
          a[y + 1] -= E * A * T;
          a[y + 2] -= x * A * T;
        }
      }
      if (this.links) {
        for (let f of this.links) {
          f.solve();
        }
      }
      if (v % 2 === 1 || v === p - 1) {
        this.collide(t, l, o);
      }
    }
    for (let v = 0; v < r; v++) {
      if (!this.contact[v] || this.isFixed(v)) {
        continue;
      }
      const f = v * 3;
      const g = a[f] - n[f];
      const m = a[f + 1] - n[f + 1];
      const w = a[f + 2] - n[f + 2];
      const y = this.cn[f];
      const b = this.cn[f + 1];
      const T = this.cn[f + 2];
      const S = g * y + m * b + w * T;
      const M = this.contact[v] >= 2 ? this.floorFriction : this.friction;
      const E = (g - y * S) * (1 - M);
      const x = (m - b * S) * (1 - M);
      const _ = (w - T * S) * (1 - M);
      const A = Math.max(S, 0) * 0.3;
      n[f] = a[f] - (E + y * A);
      n[f + 1] = a[f + 1] - (x + b * A);
      n[f + 2] = a[f + 2] - (_ + T * A);
    }
    if (this.canSleep) {
      if (u < r * 12e-5 && this.pins.size === 0) {
        this.sleepT += e;
        if (this.sleepT > 1.2) {
          this.sleeping = true;
        }
      } else {
        this.sleepT = 0;
      }
    }
    if (this.canSleep) {
      this.onBox = false;
      for (let v = 0; v < r; v++) {
        if (this.contact[v] === 1) {
          this.onBox = true;
          break;
        }
      }
      if ((this.restT > 1.3 && isLying(this, a, this.sup, r, 0.22)) || this.restT > 3) {
        this.sleeping = true;
        n.set(a);
      }
    }
  }
  isFixed(e) {
    return this.attached[e] === 1 || this.pins.has(e);
  }
  collide(e, t, i) {
    const r = this.pos;
    const a = this.n;
    const n = this.thick;
    const [s, o, l] = e.ext;
    for (let c = 0; c < a; c++) {
      if (this.isFixed(c)) {
        continue;
      }
      const d = c * 3;
      let u = r[d];
      let p = r[d + 1];
      let v = r[d + 2];
      if (this.collideBox && e.boxSolid) {
        const g = t[0] * u + t[4] * p + t[8] * v + t[12];
        const m = t[1] * u + t[5] * p + t[9] * v + t[13];
        const w = t[2] * u + t[6] * p + t[10] * v + t[14];
        roundedBoxDistance(g, m, w, s + n, o + n, l + n, n, hit);
        if (hit[0] < 0) {
          const y = -hit[0];
          const b = hit[1];
          const T = hit[2];
          const S = hit[3];
          const M = i[0] * b + i[4] * T + i[8] * S;
          const E = i[1] * b + i[5] * T + i[9] * S;
          const x = i[2] * b + i[6] * T + i[10] * S;
          u += M * y;
          p += E * y;
          v += x * y;
          this.contact[c] = 1;
          this.cn[d] = M;
          this.cn[d + 1] = E;
          this.cn[d + 2] = x;
        } else {
          if (hit[0] < 0.06) {
            if (hit[0] < n * 0.6) {
              this.contact[c] = 1;
            } else {
              this.near[c] = 1;
            }
            this.cn[d] = i[0] * hit[1] + i[4] * hit[2] + i[8] * hit[3];
            this.cn[d + 1] = i[1] * hit[1] + i[5] * hit[2] + i[9] * hit[3];
            this.cn[d + 2] = i[2] * hit[1] + i[6] * hit[2] + i[10] * hit[3];
          }
        }
      }
      const f =
        this.floorY +
        (this.floorThick ?? n) +
        (this.floorWave ? this.floorWave[c] * (this.pile ? 1 - 0.92 * this.pile.press : 1) : 0) +
        (this.sup ? this.sup[c] : 0);
      if (p < f) {
        p = f;
        this.contact[c] = 2;
        this.cn[d] = 0;
        this.cn[d + 1] = 1;
        this.cn[d + 2] = 0;
      }
      if (this.pile && this.pile.flat && this.pile.press > 0.02 && this.contact[c] !== 1) {
        p = Math.min(p, f + 0.004 + (1 - Math.min(1, this.pile.press * 1.05)) * 0.6);
      }
      r[d] = u;
      r[d + 1] = p;
      r[d + 2] = v;
    }
    if (e.lid) {
      for (let c = 0; c < a; c++) {
        if (!this.isFixed(c)) {
          if (resolvePointInBox(r, c * 3, e.lid, n) && !this.contact[c]) {
            this.contact[c] = 3;
            this.cn[c * 3] = 0;
            this.cn[c * 3 + 1] = 1;
            this.cn[c * 3 + 2] = 0;
          }
        }
      }
    }
    if (this.extraCollide) {
      this.extraCollide(this);
    }
    if (!this.collideBox || !e.boxSolid) {
      return;
    }
    const h =
      this._pairs ||
      (this._pairs = (() => {
        const c = [];
        for (let d = 0; d < a - 1; d++) {
          if (this.rest[d] >= 0) {
            c.push([d, d + 1]);
          }
        }
        if (this.extra) {
          for (let [d, u] of this.extra) {
            c.push([d, u]);
          }
        }
        return c;
      })());
    for (let [c, d] of h) {
      const u = c * 3;
      const p = d * 3;
      const v = this.isFixed(c);
      const f = this.isFixed(d);
      if (!(v && f)) {
        for (let g of this.extra && (d - c !== 1 || c >= a - 3) ? [0.25, 0.5, 0.75] : [0.5]) {
          const m = r[u] + (r[p] - r[u]) * g;
          const w = r[u + 1] + (r[p + 1] - r[u + 1]) * g;
          const y = r[u + 2] + (r[p + 2] - r[u + 2]) * g;
          const b = t[0] * m + t[4] * w + t[8] * y + t[12];
          const T = t[1] * m + t[5] * w + t[9] * y + t[13];
          const S = t[2] * m + t[6] * w + t[10] * y + t[14];
          roundedBoxDistance(b, T, S, s + n, o + n, l + n, n, hit);
          if (hit[0] >= 0) {
            continue;
          }
          const M = -hit[0];
          const E = i[0] * hit[1] + i[4] * hit[2] + i[8] * hit[3];
          const x = i[1] * hit[1] + i[5] * hit[2] + i[9] * hit[3];
          const _ = i[2] * hit[1] + i[6] * hit[2] + i[10] * hit[3];
          const A = v ? 0 : 1 - g;
          const L = f ? 0 : g;
          const D = A * A + L * L;
          if (!D) {
            continue;
          }
          const k = (A / D) * M;
          const N = (L / D) * M;
          r[u] += E * k;
          r[u + 1] += x * k;
          r[u + 2] += _ * k;
          r[p] += E * N;
          r[p + 1] += x * N;
          r[p + 2] += _ * N;
          if (!v) {
            this.contact[c] = this.contact[c] || 1;
          }
          if (!f) {
            this.contact[d] = this.contact[d] || 1;
          }
        }
      }
    }
  }
  updateNormals() {
    const e = this.n;
    const t = this.pos;
    const i = this.nrm;
    const r = this._T || (this._T = new Float32Array(e * 3));
    for (let a = 0; a < e; a++) {
      const n = Math.max(0, a - 1) * 3;
      const s = Math.min(e - 1, a + 1) * 3;
      const o = a * 3;
      const l = t[s] - t[n];
      const h = t[s + 1] - t[n + 1];
      const c = t[s + 2] - t[n + 2];
      const d = Math.hypot(l, h, c);
      if (d < 1e-7) {
        if (a > 0) {
          r[o] = r[o - 3];
          r[o + 1] = r[o - 2];
          r[o + 2] = r[o - 1];
        } else {
          r[o] = 1;
          r[o + 1] = 0;
          r[o + 2] = 0;
        }
        continue;
      }
      r[o] = l / d;
      r[o + 1] = h / d;
      r[o + 2] = c / d;
    }
    for (let a = 0; a < e; a++) {
      const n = a * 3;
      const s = r[n];
      const o = r[n + 1];
      const l = r[n + 2];
      let h;
      let c;
      let d;
      if (a === 0) {
        h = i[0];
        c = i[1];
        d = i[2];
      } else {
        const m = r[n - 3];
        const w = r[n - 2];
        const y = r[n - 1];
        const b = w * l - y * o;
        const T = y * s - m * l;
        const S = m * o - w * s;
        const M = m * s + w * o + y * l;
        const E = i[n - 3];
        const x = i[n - 2];
        const _ = i[n - 1];
        if (M > -0.999) {
          const A = 1 / (1 + M);
          const L = T * _ - S * x;
          const D = S * E - b * _;
          const k = b * x - T * E;
          const N = T * k - S * D;
          const U = S * L - b * k;
          const H = b * D - T * L;
          h = E + L + N * A;
          c = x + D + U * A;
          d = _ + k + H * A;
        } else {
          h = E;
          c = x;
          d = _;
        }
      }
      const u = h;
      const p = c;
      const v = d;
      if (
        (this.contact[a] ||
          this.attached[a] ||
          this.near[a] ||
          (this.pile &&
            this.pile.press > 0.3 &&
            ((this.cn[n + 1] = 1), (this.cn[n] = this.cn[n + 2] = 0), true))) &&
        Math.abs(this.cn[n]) + Math.abs(this.cn[n + 1]) + Math.abs(this.cn[n + 2]) > 0.5
      ) {
        let m = this.cn[n];
        let w = this.cn[n + 1];
        let y = this.cn[n + 2];
        if (this.floorUp && (this.contact[a] >= 2 || (this.pile && this.pile.press > 0.3))) {
          h = 0;
          c = 1;
          d = 0;
        } else {
          if (m * h + w * c + y * d < 0) {
            m = -m;
            w = -w;
            y = -y;
          }
          const b = this.attached[a] ? 1 : this.contact[a] ? 0.75 : 0.4;
          h += (m - h) * b;
          c += (w - c) * b;
          d += (y - d) * b;
        }
      } else if (a > 0) {
        let m = i[n];
        let w = i[n + 1];
        let y = i[n + 2];
        if (m * h + w * c + y * d < 0) {
          m = -m;
          w = -w;
          y = -y;
        }
        h += (m - h) * 0.35;
        c += (w - c) * 0.35;
        d += (y - d) * 0.35;
      }
      let f = h * s + c * o + d * l;
      h -= s * f;
      c -= o * f;
      d -= l * f;
      let g = Math.hypot(h, c, d);
      if (g < 1e-5) {
        if (Math.abs(o) < 0.9) {
          h = -l;
          c = 0;
          d = s;
        } else {
          h = 0;
          c = l;
          d = -o;
        }
        g = Math.hypot(h, c, d) || 1;
      }
      h /= g;
      c /= g;
      d /= g;
      if (a > 0 && !this.contact[a]) {
        let m = u;
        let w = p;
        let y = v;
        f = m * s + w * o + y * l;
        m -= s * f;
        w -= o * f;
        y -= l * f;
        const b = Math.hypot(m, w, y);
        if (b > 1e-5) {
          m /= b;
          w /= b;
          y /= b;
          const T = m * h + w * c + y * d;
          const S = 0.985;
          if (T < S) {
            let M = h - m * T;
            let E = c - w * T;
            let x = d - y * T;
            const _ = Math.hypot(M, E, x) || 1;
            M /= _;
            E /= _;
            x /= _;
            const A = Math.sqrt(1 - S * S);
            h = m * S + M * A;
            c = w * S + E * A;
            d = y * S + x * A;
          }
        }
      }
      g = 1;
      i[n] = h / g;
      i[n + 1] = c / g;
      i[n + 2] = d / g;
    }
  }
  torsion() {
    const e = this.n;
    const t = this.pos;
    const i = this.nrm;
    const r = this._T || (this._T = new Float32Array(e * 3));
    const a = this._U || (this._U = new Float32Array(e * 3));
    const n = this._x || (this._x = new Float32Array(e));
    const s = this._y || (this._y = new Float32Array(e));
    const o = this._g || (this._g = new Float32Array(e));
    const l = this._w || (this._w = new Float32Array(e));
    const h = !this._tw;
    const c = Math.PI;
    this._tw = true;
    for (let p = 0; p < e; p++) {
      const v = Math.max(0, p - 1) * 3;
      const f = Math.min(e - 1, p + 1) * 3;
      const g = p * 3;
      const m = t[f] - t[v];
      const w = t[f + 1] - t[v + 1];
      const y = t[f + 2] - t[v + 2];
      const b = Math.hypot(m, w, y);
      if (b < 1e-6) {
        if (p) {
          r[g] = r[g - 3];
          r[g + 1] = r[g - 2];
          r[g + 2] = r[g - 1];
        } else {
          r[g] = 1;
          r[g + 1] = r[g + 2] = 0;
        }
        continue;
      }
      r[g] = m / b;
      r[g + 1] = w / b;
      r[g + 2] = y / b;
    }
    for (let p = 0; p < e; p++) {
      const v = p * 3;
      const f = r[v];
      const g = r[v + 1];
      const m = r[v + 2];
      let w;
      let y;
      let b;
      if (!p) {
        w = i[0];
        y = i[1];
        b = i[2];
      } else {
        const U = r[v - 3];
        const H = r[v - 2];
        const B = r[v - 1];
        const j = U * f + H * g + B * m;
        const K = a[v - 3];
        const le = a[v - 2];
        const me = a[v - 1];
        if (j > -0.98) {
          const Y = (K * (U + f) + le * (H + g) + me * (B + m)) / (1 + j);
          const ee = K * f + le * g + me * m;
          w = K - (ee / (1 + j)) * (U + f);
          y = le - (ee / (1 + j)) * (H + g);
          b = me - (ee / (1 + j)) * (B + m);
        } else {
          w = K;
          y = le;
          b = me;
        }
      }
      const T = w * f + y * g + b * m;
      w -= T * f;
      y -= T * g;
      b -= T * m;
      let S = Math.hypot(w, y, b);
      if (S < 1e-4) {
        if (Math.abs(g) < 0.9) {
          w = -m;
          y = 0;
          b = f;
        } else {
          w = 0;
          y = m;
          b = -g;
        }
        S = Math.hypot(w, y, b) || 1;
      }
      a[v] = w /= S;
      a[v + 1] = y /= S;
      a[v + 2] = b /= S;
      const M = g * b - m * y;
      const E = m * w - f * b;
      const x = f * y - g * w;
      let _ = Math.atan2(i[v] * M + i[v + 1] * E + i[v + 2] * x, i[v] * w + i[v + 1] * y + i[v + 2] * b);
      const A = h ? c : 2 * c;
      if (p) {
        _ += Math.round((s[p - 1] - _) / A) * A;
      }
      s[p] = _;
      l[p] = 0;
      const L = this.contact[p];
      let D = 0;
      let k = 1;
      let N = 0;
      if (L >= 2 || (this.sup && t[v + 1] < this.floorY + this.sup[p] + 0.05)) {
        l[p] =
          0.4 + 6 * Math.max(this.pile ? this.pile.press : 0, clamp(((this.restT || 0) - 0.3) / 0.8, 0, 1));
      } else {
        if (L === 1 || this.near[p]) {
          D = this.cn[v];
          k = this.cn[v + 1];
          N = this.cn[v + 2];
          l[p] = L ? 0.3 : 0.08;
        }
      }
      if (l[p]) {
        const U = D * w + k * y + N * b;
        const H = D * M + k * E + N * x;
        l[p] *= Math.min(1, U * U + H * H);
        o[p] = Math.atan2(H, U);
      }
    }
    n.set(s);
    const d = this.attached[0] === 1;
    for (let p = 0; p < 26; p++) {
      for (let v = 0; v < e; v++) {
        const f = p & 1 ? e - 1 - v : v;
        if (d && !f) {
          continue;
        }
        let g = 0;
        let m = 0;
        if (f) {
          g += n[f - 1];
          m++;
        }
        if (f < e - 1) {
          g += n[f + 1];
          m++;
        }
        const w = m ? g / m : n[f];
        const y = l[f] ? o[f] + Math.round((w - o[f]) / c) * c : 0;
        n[f] = (g + l[f] * y) / (m + l[f]);
      }
    }
    const u = 0.13;
    for (let p = 0; p < e; p++) {
      if (!h) {
        n[p] = s[p] + clamp(n[p] - s[p], -0.2, 0.2);
      }
      if (p && !(this.restT > 0.9)) {
        n[p] = clamp(n[p], n[p - 1] - u, n[p - 1] + u);
      }
      const v = p * 3;
      const f = r[v];
      const g = r[v + 1];
      const m = r[v + 2];
      const w = a[v];
      const y = a[v + 1];
      const b = a[v + 2];
      const T = Math.cos(n[p]);
      const S = Math.sin(n[p]);
      i[v] = w * T + (g * b - m * y) * S;
      i[v + 1] = y * T + (m * w - f * b) * S;
      i[v + 2] = b * T + (f * y - g * w) * S;
    }
  }
  nearestScreen(e, t, i, r, a, n, s = -1e9) {
    let o = -1;
    let l = Infinity;
    for (let h = 0; h < this.n; h++) {
      if (this.pos[h * 3 + 1] < s || (n.fromArray(this.pos, h * 3).project(e), n.z > 1)) {
        continue;
      }
      const c = (n.x * 0.5 + 0.5) * r;
      const d = (-n.y * 0.5 + 0.5) * a;
      const u = Math.hypot(c - t, d - i);
      if (u < l) {
        l = u;
        o = h;
      }
    }
    return {
      index: o,
      dist: l,
    };
  }
  velocityAt(e) {
    const t = e * 3;
    return Math.hypot(
      this.pos[t] - this.prev[t],
      this.pos[t + 1] - this.prev[t + 1],
      this.pos[t + 2] - this.prev[t + 2],
    );
  }
  touchingBox() {
    for (let e = 0; e < this.n; e++) {
      if (this.contact[e] === 1) {
        return true;
      }
    }
    return false;
  }
};

export const PinConstraint = class {
  constructor(e, t, i, r, a = 0) {
    Object.assign(this, {
      ra: e,
      ia: t,
      rb: i,
      ib: r,
      rest: a,
    });
  }
  solve() {
    const e = this.ra.pos;
    const t = this.rb.pos;
    const i = this.ia * 3;
    const r = this.ib * 3;
    const a = this.ra.isFixed(this.ia) || this.ra.sleeping ? 0 : 1;
    const n = this.rb.isFixed(this.ib) || this.rb.sleeping ? 0 : 1;
    const s = a + n;
    if (!s) {
      return;
    }
    const o = t[r] - e[i];
    const l = t[r + 1] - e[i + 1];
    const h = t[r + 2] - e[i + 2];
    const c = Math.sqrt(o * o + l * l + h * h) || 1e-6;
    const d = (c - this.rest) / (c * s);
    e[i] += o * d * a;
    e[i + 1] += l * d * a;
    e[i + 2] += h * d * a;
    t[r] -= o * d * n;
    t[r + 1] -= l * d * n;
    t[r + 2] -= h * d * n;
  }
};
