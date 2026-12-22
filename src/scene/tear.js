/** Tearing the wrapping paper, strip by strip. */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  FrontSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { t as tr } from '../i18n/index.js';
import { vibrate } from '../core/device.js';
import { clamp, noise1D, roundedBoxDistance, seededRandom } from '../core/math.js';
import { paperFinish } from '../design/finishes.js';
import { createCanvas, tornEdgeMask } from '../design/canvas.js';
import { BOX, paperBumpTexture } from './box.js';
import {
  RibbonStrip,
  Rope,
  boxCollider,
  computeNormals,
  hasSettled,
  isLying,
  resolvePointInBox,
  resolveTriangles,
} from './physics.js';

function extractGrid(e, t, i) {
  const r = 8;
  const a = (t - 1) * r;
  const n = (i - 1) * r;
  const s = createCanvas(a, n);
  const o = s.getContext('2d', {
    willReadFrequently: true,
  });
  o.drawImage(e.canvas, 0, 0, a, n);
  const l = o.getImageData(0, 0, a, n).data;
  const h = [];
  const c = [];
  const d = (f, g) => g * t + f;
  for (let f = 0; f < i - 1; f++) {
    for (let g = 0; g < t - 1; g++) {
      let m = 0;
      let w = 0;
      for (let M = 0; M < r; M++) {
        for (let E = 0; E < r; E++) {
          if (l[((f * r + M) * a + g * r + E) * 4 + 3] > 128) {
            if (E + M < r) {
              m++;
            } else {
              w++;
            }
          }
        }
      }
      const y = d(g, f);
      const b = d(g + 1, f);
      const T = d(g, f + 1);
      const S = d(g + 1, f + 1);
      c.push([y, T, b], [b, T, S]);
      if (m > 2) {
        h.push([y, T, b, m]);
      }
      if (w > 2) {
        h.push([b, T, S, w]);
      }
    }
  }
  if (h.length === c.length) {
    return [
      {
        tris: c,
      },
    ];
  }
  const u = new Int32Array(t * i).map((f, g) => g);
  const p = (f) => {
    for (; u[f] !== f;) {
      f = u[f] = u[u[f]];
    }
    return f;
  };
  for (let f of h) {
    u[p(f[0])] = p(f[1]);
    u[p(f[1])] = p(f[2]);
  }
  const v = new Map();
  for (let f of h) {
    const g = p(f[0]);
    if (!v.has(g)) {
      v.set(g, {
        tris: [],
        area: 0,
      });
    }
    const m = v.get(g);
    m.tris.push(f.slice(0, 3));
    m.area += f[3];
  }
  return [...v.values()]
    .filter((f) => f.area > 26)
    .sort((f, g) => g.area - f.area)
    .slice(0, 5);
}

const hitTear = new Float64Array(4);

const PaperSheet = class Ll {
  constructor(t, i, r, a = {}) {
    this.exp = t;
    const n = (this.nx = Math.max(8, Math.round(i.su * 9)));
    const s = (this.ny = Math.max(6, Math.round(i.sv * 9)));
    let o = n * s;
    this.pos = new Float32Array(o * 3);
    this.prev = new Float32Array(o * 3);
    this.pin = new Uint8Array(o);
    const l = t.gift.matrixWorld;
    const h = new Vector3();
    for (let x = 0; x < s; x++) {
      for (let _ = 0; _ < n; _++) {
        const A = (_ / (n - 1) - 0.5) * i.su;
        const L = (x / (s - 1) - 0.5) * i.sv;
        h.copy(i.center)
          .addScaledVector(i.u, A)
          .addScaledVector(i.v, L)
          .addScaledVector(i.normal, 0.004)
          .applyMatrix4(l);
        const D = (x * n + _) * 3;
        this.pos[D] = this.prev[D] = h.x;
        this.pos[D + 1] = this.prev[D + 1] = h.y;
        this.pos[D + 2] = this.prev[D + 2] = h.z;
      }
    }
    const c = [];
    const d = (x, _) => _ * n + x;
    const u = (x, _) =>
      Math.hypot(
        this.pos[x * 3] - this.pos[_ * 3],
        this.pos[x * 3 + 1] - this.pos[_ * 3 + 1],
        this.pos[x * 3 + 2] - this.pos[_ * 3 + 2],
      );
    const p = (x, _, A) => c.push([x, _, u(x, _), A]);
    for (let x = 0; x < s; x++) {
      for (let _ = 0; _ < n; _++) {
        if (_ < n - 4) {
          p(d(_, x), d(_ + 4, x), 0.16);
        }
        if (x < s - 4) {
          p(d(_, x), d(_, x + 4), 0.16);
        }
        if (_ < n - 1) {
          p(d(_, x), d(_ + 1, x), 1);
        }
        if (x < s - 1) {
          p(d(_, x), d(_, x + 1), 1);
        }
        if (_ < n - 1 && x < s - 1) {
          p(d(_, x), d(_ + 1, x + 1), 0.9);
          p(d(_ + 1, x), d(_, x + 1), 0.9);
        }
        if (_ < n - 2) {
          p(d(_, x), d(_ + 2, x), 0.3);
        }
        if (x < s - 2) {
          p(d(_, x), d(_, x + 2), 0.3);
        }
      }
    }
    this.C = c;
    this.Ci = new Uint16Array(c.length * 2);
    this.Cr = new Float32Array(c.length);
    this.Ck = new Float32Array(c.length);
    c.forEach((x, _) => {
      this.Ci[_ * 2] = x[0] * 3;
      this.Ci[_ * 2 + 1] = x[1] * 3;
      this.Cr[_] = x[2];
      this.Ck[_] = x[3];
    });
    const v = new BufferGeometry();
    v.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    const f = new Float32Array(o * 2);
    for (let x = 0; x < s; x++) {
      for (let _ = 0; _ < n; _++) {
        const A = (x * n + _) * 2;
        f[A] = _ / (n - 1);
        f[A + 1] = 1 - x / (s - 1);
      }
    }
    v.setAttribute('uv', new BufferAttribute(f, 2));
    const g = [];
    for (let x = 0; x < s - 1; x++) {
      for (let _ = 0; _ < n - 1; _++) {
        const A = d(_, x);
        const L = d(_ + 1, x);
        const D = d(_, x + 1);
        const k = d(_ + 1, x + 1);
        g.push(A, D, L, L, D, k);
      }
    }
    v.setIndex(g);
    v.computeVertexNormals();
    this.geo = v;
    const m = i.mat;
    m.side = FrontSide;
    const w = m.clone();
    w.side = BackSide;
    const y = new Color(r);
    w.onBeforeCompile = (x) => {
      x.fragmentShader = x.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 diffuseColor.rgb = vec3(${y.r.toFixed(4)}, ${y.g.toFixed(4)}, ${y.b.toFixed(4)});`,
      );
    };
    w.customProgramCacheKey = () => 'paperback' + y.getHexString();
    this.mats = [m, w];
    this.group = new Group();
    for (let x of this.mats) {
      const _ = new Mesh(v, x);
      _.castShadow = true;
      _.receiveShadow = true;
      _.frustumCulled = false;
      this.group.add(_);
    }
    t.world.add(this.group);
    i.mesh.visible = false;
    this.t = 0;
    this.hingeT = a.hingeT ?? 0.18;
    this.life = 0;
    this.fade = -1;
    if (a.hinge) {
      for (let x of a.hinge(n, s)) {
        this.pin[x] = 1;
      }
    }
    const b = a.vel || new Vector3();
    const T = a.spin || 0;
    const S = i.normal.clone().transformDirection(l);
    for (let x = 0; x < o; x++) {
      if (this.pin[x]) {
        continue;
      }
      const _ = x * 3;
      const A = a.peelWeight ? a.peelWeight(x % n, Math.floor(x / n), n, s) : 1;
      const L = (Math.random() - 0.5) * 0.004;
      const D = (Math.random() - 0.5) * 0.004;
      this.prev[_] -= (b.x + S.x * T * A) / 120 + L;
      this.prev[_ + 1] -= (b.y + S.y * T * A) / 120 + D;
      this.prev[_ + 2] -= (b.z + S.z * T * A) / 120;
    }
    this.phase = Math.random() * 10;
    Ll.count = ((Ll.count || 0) + 1) % 8;
    this.floorOff = 0.004;
    this.fh = new Float32Array(o);
    const M = Math.random() * 6;
    const E = Math.random() * 6;
    for (let x = 0; x < o; x++) {
      const _ = x % n;
      const A = Math.floor(x / n);
      this.fh[x] =
        this.floorOff +
        0.012 * (0.5 + 0.5 * Math.sin(_ * 1.3 + M) * Math.cos(A * 1.1 + E)) +
        (_ === 0 || A === 0 || _ === n - 1 || A === s - 1 ? 0.007 : 0);
    }
    this.done = false;
    if (a.piece) {
      const x = a.piece;
      const _ = new Int32Array(o).fill(-1);
      const A = [];
      for (let B of x.tris) {
        for (let j of B) {
          if (_[j] < 0) {
            _[j] = A.length;
            A.push(j);
          }
        }
      }
      const L = (B) => {
        const j = new Float32Array(A.length * 3);
        A.forEach((K, le) => {
          j[le * 3] = B[K * 3];
          j[le * 3 + 1] = B[K * 3 + 1];
          j[le * 3 + 2] = B[K * 3 + 2];
        });
        return j;
      };
      const D = v.attributes.uv.array;
      const k = new Float32Array(A.length * 2);
      const N = new Uint8Array(A.length);
      const U = new Float32Array(A.length);
      A.forEach((B, j) => {
        k[j * 2] = D[B * 2];
        k[j * 2 + 1] = D[B * 2 + 1];
        N[j] = this.pin[B];
        U[j] = this.fh[B];
      });
      this.pos = L(this.pos);
      this.prev = L(this.prev);
      this.pin = N;
      this.fh = U;
      const H = [];
      for (let B = 0; B < this.Cr.length; B++) {
        const j = this.Ci[B * 2] / 3;
        const K = this.Ci[B * 2 + 1] / 3;
        const le = Math.abs((j % n) - (K % n));
        const me = Math.abs(Math.floor(j / n) - Math.floor(K / n));
        const Y = Math.sign((K % n) - (j % n));
        let ee = _[j] >= 0 && _[K] >= 0;
        for (let ue = 1; ee && ue < Math.max(le, me); ue++) {
          ee = _[j + (le ? ue * Y : ue * n)] >= 0;
        }
        if (ee) {
          H.push([_[j], _[K], this.Cr[B], this.Ck[B]]);
        }
      }
      this.C = H;
      this.Ci = new Uint16Array(H.length * 2);
      this.Cr = new Float32Array(H.length);
      this.Ck = new Float32Array(H.length);
      H.forEach((B, j) => {
        this.Ci[j * 2] = B[0] * 3;
        this.Ci[j * 2 + 1] = B[1] * 3;
        this.Cr[j] = B[2];
        this.Ck[j] = B[3];
      });
      v.setIndex(x.tris.flat().map((B) => _[B]));
      v.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
      v.setAttribute('uv', new BufferAttribute(k, 2));
      v.deleteAttribute('normal');
      v.computeVertexNormals();
      o = A.length;
      if (!N.some((B) => B)) {
        this.t = this.hingeT * 0.4;
      }
    }
    this.ground = new Uint8Array(o);
    this.pile = t.pile.add({
      flat: () => {
        this.sleeping = false;
        this.restT = 0.2;
        this.life = 0;
      },
      n: o,
      pos: this.pos,
      th: 0.052,
      r: Math.max(i.su / n, i.sv / s) * 0.56,
      sr: 0.17,
      gap: 0.06,
      asleep: () => this.sleeping || this.done,
      onLand: () => t.app.sound.soft(0.55),
    });
    this.sup = this.pile.sup;
  }
  step(t) {
    if (this.done || this.sleeping) {
      return;
    }
    const i = hasSettled(this, t, false);
    this.t += t;
    if (this.t > this.hingeT) {
      this.pin.fill(0);
    }
    const r = this.pos;
    const a = this.prev;
    const n = this.pin.length;
    const s = 11 * t * t;
    const o = this.t + this.phase;
    const l = this.geo.attributes.normal.array;
    const h = 1 - Math.exp(-6.5 * t);
    const c = Math.sin(o * 1.9) * 0.5 * t * t;
    const d = Math.cos(o * 1.4) * 0.4 * t * t;
    const u = this.exp.phys;
    let p = 0;
    for (let y = 0; y < n; y++) {
      const b = y * 3;
      if (this.pin[y]) {
        a[b] = r[b];
        a[b + 1] = r[b + 1];
        a[b + 2] = r[b + 2];
        continue;
      }
      let T = (r[b] - a[b]) * 0.9965 * i;
      let S = (r[b + 1] - a[b + 1]) * 0.9965 * i;
      let M = (r[b + 2] - a[b + 2]) * 0.9965 * i;
      p += Math.abs(T) + Math.abs(S) + Math.abs(M);
      const E = (T * l[b] + S * l[b + 1] + M * l[b + 2]) * h;
      T -= E * l[b];
      S -= E * l[b + 1];
      M -= E * l[b + 2];
      if (this.ground[y]) {
        const x = this.ground[y] === 2 ? 0.9 : 0.8;
        T *= x;
        M *= x;
      }
      a[b] = r[b];
      a[b + 1] = r[b + 1];
      a[b + 2] = r[b + 2];
      r[b] += T + (this.ground[y] ? 0 : c);
      r[b + 1] += S - s;
      r[b + 2] += M + (this.ground[y] ? 0 : d);
    }
    this.ground.fill(0);
    if (this.t > 0.45 && (this.restT || 0) < 1.2) {
      resolveTriangles(this, r, a, n, u, t, t);
    }
    const v = this.C;
    const { Ci: f, Cr: g, Ck: m } = this;
    const w = this.t <= this.hingeT;
    for (let y = 0; y < 6; y++) {
      for (let b = 0; b < v.length; b++) {
        const T = f[b * 2];
        const S = f[b * 2 + 1];
        const M = g[b];
        const E = m[b];
        const x = w && this.pin[T / 3] ? 0 : 1;
        const _ = w && this.pin[S / 3] ? 0 : 1;
        const A = x + _;
        if (!A) {
          continue;
        }
        const L = r[S] - r[T];
        const D = r[S + 1] - r[T + 1];
        const k = r[S + 2] - r[T + 2];
        const N = Math.sqrt(L * L + D * D + k * k) || 1e-6;
        if (E < 0.5 && N > M * 0.985) {
          continue;
        }
        const U = ((N - M) / (N * A)) * E;
        r[T] += L * U * x;
        r[T + 1] += D * U * x;
        r[T + 2] += k * U * x;
        r[S] -= L * U * _;
        r[S + 1] -= D * U * _;
        r[S + 2] -= k * U * _;
      }
      this.collide(u);
    }
    this.geo.attributes.position.needsUpdate = true;
    computeNormals(this.geo);
    if (p < n * 32e-5 && this.t > 1) {
      this.life += t;
    } else {
      this.life = 0;
    }
    if (
      (this.life > 0.8 && isLying(this, r, this.sup, n, 0.1)) ||
      (this.restT > 1.5 && isLying(this, r, this.sup, n, 0.07)) ||
      this.restT > 3
    ) {
      this.sleeping = true;
      a.set(r);
    }
  }
  collide(t) {
    const i = this.pos;
    const r = this.pin.length;
    const a = BOX.floorY + this.floorOff;
    const n = t.M.elements;
    const s = t.Minv.elements;
    const [o, l, h] = t.ext;
    const c = 0.022;
    for (let d = 0; d < r; d++) {
      if (this.pin[d]) {
        continue;
      }
      const u = d * 3;
      const p = a + (this.fh[d] - this.floorOff) * (1 - 0.7 * this.pile.press) + this.sup[d];
      if (i[u + 1] < p) {
        i[u + 1] = p;
        this.prev[u + 1] = p;
        this.ground[d] = 1;
      }
      if (t.lid && resolvePointInBox(i, u, t.lid, 0.012)) {
        this.ground[d] = 1;
      }
      if (this.restT > 1) {
        const T = p + 0.012 + Math.max(0, (2.4 - this.restT) / 1.4) * 0.5;
        if (i[u + 1] > T) {
          i[u + 1] += (T - i[u + 1]) * 0.25;
          this.prev[u + 1] = i[u + 1];
        }
      }
      if (this.pile.press > 0.02) {
        const T = p + 0.006 + (1 - Math.min(1, this.pile.press * 1.05)) * 0.7;
        if (i[u + 1] > T && i[u + 1] < BOX.floorY + 0.45) {
          i[u + 1] = T;
          this.prev[u + 1] = T;
        }
      }
      const v = i[u];
      const f = i[u + 1];
      const g = i[u + 2];
      const m = s[0] * v + s[4] * f + s[8] * g + s[12];
      const w = s[1] * v + s[5] * f + s[9] * g + s[13];
      const y = s[2] * v + s[6] * f + s[10] * g + s[14];
      if (
        Math.abs(m) > o + c ||
        Math.abs(w) > l + c ||
        Math.abs(y) > h + c ||
        (roundedBoxDistance(m, w, y, o + c, l + c, h + c, c, hitTear), hitTear[0] >= 0)
      ) {
        continue;
      }
      const b = -hitTear[0];
      i[u] += (n[0] * hitTear[1] + n[4] * hitTear[2] + n[8] * hitTear[3]) * b;
      i[u + 1] += (n[1] * hitTear[1] + n[5] * hitTear[2] + n[9] * hitTear[3]) * b;
      i[u + 2] += (n[2] * hitTear[1] + n[6] * hitTear[2] + n[10] * hitTear[3]) * b;
    }
  }
  dispose() {
    this.done = true;
    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
    this.geo.dispose();
    this.mats[1].dispose();
  }
};

const HALF = BOX.PE;

function faceAt(e) {
  const t = Math.abs(e.x) / HALF[0];
  const i = Math.abs(e.y) / HALF[1];
  const r = Math.abs(e.z) / HALF[2];
  return t >= i && t >= r
    ? e.x > 0
      ? 'right'
      : 'left'
    : i >= r
      ? e.y > 0
        ? 'top'
        : 'bottom'
      : e.z > 0
        ? 'front'
        : 'back';
}

function projectToSurface(e) {
  if (Math.abs(e.x) < HALF[0] && Math.abs(e.y) < HALF[1] && Math.abs(e.z) < HALF[2]) {
    const t = HALF[0] - Math.abs(e.x);
    const i = HALF[1] - Math.abs(e.y);
    const r = HALF[2] - Math.abs(e.z);
    if (t <= i && t <= r) {
      e.x = Math.sign(e.x || 1) * HALF[0];
    } else {
      if (i <= r) {
        e.y = Math.sign(e.y || 1) * HALF[1];
      } else {
        e.z = Math.sign(e.z || 1) * HALF[2];
      }
    }
  } else {
    e.x = clamp(e.x, -HALF[0], HALF[0]);
    e.y = clamp(e.y, -HALF[1], HALF[1]);
    e.z = clamp(e.z, -HALF[2], HALF[2]);
  }
  return e;
}

function surfaceNormal(e, t) {
  t.set(0, 0, 0);
  const i = 0.001;
  if (Math.abs(e.x) >= HALF[0] - i) {
    t.x = Math.sign(e.x);
  }
  if (Math.abs(e.y) >= HALF[1] - i) {
    t.y = Math.sign(e.y);
  }
  if (Math.abs(e.z) >= HALF[2] - i) {
    t.z = Math.sign(e.z);
  }
  if (t.lengthSq() === 0) {
    t.y = 1;
  }
  return t.normalize();
}

export const PaperTear = class {
  constructor(e, t) {
    this.exp = e;
    this.faces = t;
    this.byName = Object.fromEntries(t.map((a) => [a.name, a]));
    this.style = e.style;
    this.width = 0.32;
    this.removed = 0;
    this.visibleArea = t.filter((a) => a.name !== 'bottom').reduce((a, n) => a + n.su * n.sv, 0);
    this.rand = seededRandom(5);
    this.strips = [];
    this.cur = null;
    this.covered = 1;
    this.checkT = 0;
    this.dirty = new Set();
    this.done = false;
    this.buildAtlas();
    const i = new CanvasTexture(tornEdgeMask());
    i.wrapS = i.wrapT = RepeatWrapping;
    i.channel = 1;
    this.frontMat = new MeshPhysicalMaterial({
      ...paperFinish(this.style, 0.7),
      map: this.atlasTex,
      alphaMap: i,
      alphaTest: 0.5,
      side: FrontSide,
      bumpMap: paperBumpTexture(),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    const r = new Color(this.style.paper.back)
      .lerp(new Color(this.style.paper.base), 0.1)
      .multiplyScalar(0.94);
    this.backMat = new MeshStandardMaterial({
      color: r,
      alphaMap: i,
      alphaTest: 0.5,
      roughness: 0.92,
      side: BackSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
  }
  insideColor() {
    return (
      '#' +
      new Color(this.style.paper.back)
        .lerp(new Color(this.style.paper.base), 0.1)
        .multiplyScalar(0.94)
        .getHexString()
    );
  }
  buildAtlas() {
    let e = 6;
    let t = 6;
    let i = 0;
    for (let o of this.faces) {
      const l = Math.ceil(o.su * 150);
      const h = Math.ceil(o.sv * 150);
      if (e + l > 800) {
        e = 6;
        t += i + 6;
        i = 0;
      }
      o.atlas = {
        x: e,
        y: t,
        w: l,
        h,
      };
      e += l + 6;
      i = Math.max(i, h);
    }
    const r = 800;
    const a = t + i + 6;
    const n = createCanvas(r, a);
    const s = n.getContext('2d');
    for (let o of this.faces) {
      s.drawImage(o.pristine, o.atlas.x, o.atlas.y, o.atlas.w, o.atlas.h);
    }
    this.atlasW = r;
    this.atlasH = a;
    this.atlasTex = new CanvasTexture(n);
    this.atlasTex.colorSpace = SRGBColorSpace;
  }
  map(e) {
    const t = this.byName[faceAt(e)];
    const i = e.clone().sub(t.center);
    const r = i.dot(t.u) + t.su / 2;
    const a = i.dot(t.v) + t.sv / 2;
    return {
      f: t,
      cx: (r / t.su) * t.canvas.width,
      cy: (a / t.sv) * t.canvas.height,
      au: (t.atlas.x + (r / t.su) * t.atlas.w) / this.atlasW,
      av: 1 - (t.atlas.y + (a / t.sv) * t.atlas.h) / this.atlasH,
    };
  }
  alphaAt(e, t) {
    const i = Math.floor(t.x * e.canvas.width);
    const r = Math.floor((1 - t.y) * e.canvas.height);
    return e.ctx.getImageData(clamp(i, 0, e.canvas.width - 1), clamp(r, 0, e.canvas.height - 1), 1, 1)
      .data[3];
  }
  pick(e, t) {
    if (this.done) {
      return null;
    }
    const i = this.exp.app.raycastAll(
      e,
      t,
      this.faces.map((r) => r.mesh),
    );
    for (let r of i) {
      const a = r.object.userData.face;
      if (this.alphaAt(a, r.uv) > 100) {
        return {
          type: 'paper',
          point: r.point.clone(),
          face: a,
          dist: 0,
          prio: 1,
        };
      }
    }
    return null;
  }
  begin(e) {
    const t = this.exp.gift.matrixWorld.clone().invert();
    const i = e.point.clone().applyMatrix4(t);
    projectToSurface(i);
    this.cur = {
      start: i.clone(),
      front: i.clone(),
      last: i.clone(),
      started: false,
      len: 0,
      path: [],
      target: e.point.clone(),
      speed: 0,
    };
  }
  move(e) {
    if (this.cur) {
      this.cur.target.copy(e);
    }
  }
  widthAt(e) {
    return this.width * (0.55 + 0.45 * Math.min(1, e / 0.35)) * (0.9 + 0.2 * noise1D(e * 3.1, 5));
  }
  stamp(e, t, i) {
    const r = this.map(e);
    const a = r.f;
    const n = a.ctx;
    const s = a.canvas.width / a.su;
    const o = this.rand;
    const l = this.widthAt(t) * 0.5 * s;
    const h = i.dot(a.u);
    const c = i.dot(a.v);
    const d = Math.atan2(c, h);
    const u = Math.cos(d);
    const p = Math.sin(d);
    const v = 0.016 * s * 0.75 + 1.5;
    const f = 3;
    const g = (y, b, T) => {
      const S = b / f;
      const M = t + (S - 0.5) * 0.02;
      const E = noise1D(M * 9, y > 0 ? 11 : 17) * l * 0.16;
      return l + E + (o() - 0.5) * 3.2 + T;
    };
    const m = (y) => {
      n.beginPath();
      for (let b = 0; b <= f; b++) {
        const T = -v + (2 * v * b) / f;
        const S = g(1, b, y());
        n.lineTo(r.cx + u * T - p * S, r.cy + p * T + u * S);
      }
      for (let b = f; b >= 0; b--) {
        const T = -v + (2 * v * b) / f;
        const S = -g(-1, b, y());
        n.lineTo(r.cx + u * T - p * S, r.cy + p * T + u * S);
      }
      n.closePath();
    };
    n.save();
    n.globalCompositeOperation = 'source-atop';
    n.fillStyle = this.style.paper.back;
    m(() => 2.5 + o() * 4.5 + (o() < 0.1 ? o() * 5 : 0));
    n.fill();
    n.strokeStyle = this.style.paper.back;
    n.lineWidth = 0.7;
    n.globalAlpha = 0.6;
    for (let y = 0; y < 3; y++) {
      const b = o() < 0.5 ? 1 : -1;
      const T = (o() - 0.5) * 2 * v;
      const S = b * (l + 2);
      const M = b * (l + 6 + o() * 6);
      n.beginPath();
      n.moveTo(r.cx + u * T - p * S, r.cy + p * T + u * S);
      n.lineTo(r.cx + u * (T + 2) - p * M, r.cy + p * (T + 2) + u * M);
      n.stroke();
    }
    n.restore();
    n.save();
    n.globalCompositeOperation = 'destination-out';
    n.fillStyle = '#000';
    m(() => 0);
    n.fill();
    n.restore();
    this.dirty.add(a);
    if (a.name !== 'bottom') {
      this.removed += 0.016 * this.widthAt(t);
    }
    const w = this.cur;
    if (w) {
      const y = new Vector3();
      const b = surfaceNormal(e, new Vector3());
      y.crossVectors(i, b)
        .normalize()
        .multiplyScalar(this.widthAt(t) * 0.5);
      const T = this.map(e.clone().add(y));
      w.path.push({
        s: t,
        au: r.au,
        av: r.av,
        su: T.au - r.au,
        sv: T.av - r.av,
      });
    }
  }
  newStrip() {
    const e = new RibbonStrip(40, [this.frontMat, this.backMat], {
      dome: 0.05,
      uv1: true,
    });
    e.collider = boxCollider(this.exp.phys, 0.008);
    e.meshes.forEach((r) => {
      r.castShadow = true;
      r.frustumCulled = false;
    });
    this.exp.world.add(e.mesh);
    const t = this.cur;
    const i = {
      n: 40,
      strip: e,
      path: [],
      startLen: t.len,
      pts: new Float32Array(120),
      nrm: new Float32Array(120),
      rope: null,
    };
    t.strip = i;
    t.path = i.path;
    this.strips.push(i);
    if (this.strips.length > 14) {
      const r = this.strips.shift();
      if (r.rope) {
        this.exp.pile.remove(r.rope.pile);
      }
      if (r.strip.mesh.parent) {
        r.strip.mesh.parent.remove(r.strip.mesh);
      }
      r.strip.geometry.dispose();
    }
  }
  shapeStrip(e, t, i) {
    const r = e.n;
    const a = Math.max(0.015, t.len - e.startLen);
    const n = surfaceNormal(t.front, new Vector3());
    const s = n.clone().transformDirection(i);
    const o = t.front.clone().addScaledVector(n, 0.005).applyMatrix4(i);
    let l = t.target.clone();
    const h = l.clone().sub(o);
    let c = h.length();
    if (c > a) {
      l = o.clone().addScaledVector(h.normalize(), a);
      c = a;
    }
    const d = Math.max(0, a - c);
    const u = o.clone().addScaledVector(s, 0.05 + d * 0.55 + a * 0.12);
    const p = (t.dir || new Vector3(1, 0, 0)).clone().transformDirection(i);
    const v = l
      .clone()
      .addScaledVector(s, d * 0.3)
      .addScaledVector(p, -d * 0.25);
    const f = new Vector3().crossVectors(s, p).normalize();
    const g = new Vector3();
    const m = new Vector3();
    const w = new Vector3();
    const y = new Vector3();
    for (let b = 0; b < r; b++) {
      const T = b / (r - 1);
      const S = 1 - T;
      g.set(0, 0, 0)
        .addScaledVector(o, S * S * S)
        .addScaledVector(u, 3 * S * S * T)
        .addScaledVector(v, 3 * S * T * T)
        .addScaledVector(l, T * T * T);
      m.set(0, 0, 0)
        .addScaledVector(u.clone().sub(o), 3 * S * S)
        .addScaledVector(v.clone().sub(u), 6 * S * T)
        .addScaledVector(l.clone().sub(v), 3 * T * T);
      w.copy(m).normalize();
      y.crossVectors(f, w).normalize();
      if (y.lengthSq() < 0.5) {
        y.copy(s);
      }
      e.pts[b * 3] = g.x;
      e.pts[b * 3 + 1] = g.y;
      e.pts[b * 3 + 2] = g.z;
      e.nrm[b * 3] = y.x;
      e.nrm[b * 3 + 1] = y.y;
      e.nrm[b * 3 + 2] = y.z;
    }
  }
  frame(e) {
    if (this.sheets) {
      for (let s of this.sheets) {
        s.step(e * 0.5);
        s.step(e * 0.5);
      }
      for (let s of this.strips) {
        if (s.rope && !s.rope.sleeping) {
          resolveTriangles(s, s.rope.pos, s.rope.prev, s.rope.n, this.exp.phys, e, e * 0.5);
        }
      }
    }
    const t = this.cur;
    const i = this.exp;
    const r = i.app.sound;
    const a = i.gift.matrixWorld;
    const n = a.clone().invert();
    if (t && !this.done) {
      const s = t.target.clone().applyMatrix4(n);
      if (!t.started) {
        if (s.distanceTo(t.start) > 0.05) {
          t.started = true;
          this.newStrip();
          r.rip(0.4);
          vibrate(8);
        }
      }
      if (t.started) {
        const o = surfaceNormal(t.front, new Vector3());
        const l = s.clone().sub(t.front);
        const h = l.clone().addScaledVector(o, -l.dot(o));
        const c = Math.max(0, l.dot(o));
        let d = h.lengthSq() > 1e-6 ? h.clone().normalize() : t.dir || new Vector3(1, 0, 0);
        const u = h.length() + c * 0.5;
        const p = clamp(u * 7, 0, 4.5);
        const v = Math.min(p * e, u);
        t.speed = p;
        if (v > 1e-5) {
          if (t.dir) {
            d = t.dir.clone().lerp(d, 0.35).normalize();
          }
          t.dir = d;
          const f = projectToSurface(t.front.clone().addScaledVector(d, v));
          const g = f.distanceTo(t.front);
          let m = t.last.distanceTo(f);
          const w = 0.016;
          let y = 0;
          for (; m >= w && y++ < 200;) {
            t.last.addScaledVector(f.clone().sub(t.last).normalize(), w);
            projectToSurface(t.last);
            t.len += w;
            this.stamp(t.last, t.len, d);
            m = t.last.distanceTo(f);
            if (Math.floor(t.len / 0.07) !== Math.floor((t.len - w) / 0.07)) {
              vibrate(3);
            }
          }
          t.front.copy(f);
        }
        r.scrub('tear', clamp(p / 3, 0, 1));
        if (t.strip && t.len - t.strip.startLen > 1) {
          this.releaseStrip();
          r.rip(0.6);
          this.newStrip();
        }
      }
    } else {
      r.stopScrub('tear');
    }
    for (let s of this.strips) {
      if (s.rope && s.rope.pile) {
        s.strip.opts.dome = 0.05 * (1 - s.rope.pile.press);
      }
      let o;
      let l;
      if (s.rope && s.rope.sleeping && s.still) {
        continue;
      }
      s.still = !!(s.rope && s.rope.sleeping);
      if (s.rope) {
        s.rope.updateNormals();
        o = s.rope.pos;
        l = s.rope.nrm;
      } else if (this.cur && this.cur.strip === s) {
        this.shapeStrip(s, this.cur, a);
        o = s.pts;
        l = s.nrm;
      } else {
        continue;
      }
      const h = s.path;
      const c = Math.max(
        0.015,
        (s.endLen ?? (this.cur && this.cur.strip === s ? this.cur.len : s.startLen)) - s.startLen,
      );
      s.strip.update(
        o,
        l,
        s.n,
        (d, u) => this.widthAt(s.startLen + c * (1 - d / (u - 1))) * 0.96,
        (d, u, p, v, f) => {
          const g = s.startLen + c * (1 - d / (u - 1));
          let m = h[0];
          if (h.length) {
            let y = 0;
            let b = h.length - 1;
            for (; y < b;) {
              const T = (y + b) >> 1;
              if (h[T].s < g) {
                y = T + 1;
              } else {
                b = T;
              }
            }
            m = h[y];
          }
          if (m) {
            p[v] = m.au - m.su;
            p[v + 1] = m.av - m.sv;
            p[v + 2] = m.au;
            p[v + 3] = m.av;
            p[v + 4] = m.au + m.su;
            p[v + 5] = m.av + m.sv;
          }
          const w = g / 0.3;
          f[v] = 0;
          f[v + 1] = w;
          f[v + 2] = 0.5;
          f[v + 3] = w;
          f[v + 4] = 1;
          f[v + 5] = w;
        },
      );
    }
    for (let s of this.dirty) {
      s.tex.needsUpdate = true;
    }
    this.dirty.clear();
    this.covered = 1 - this.removed / this.visibleArea;
    if (!this.done && this.covered < 0.8 && !(this.cur && this.cur.strip)) {
      this.fallAway();
    }
  }
  measure() {
    const e = (this._tmp || (this._tmp = createCanvas(24, 24))).getContext('2d', {
      willReadFrequently: true,
    });
    let t = 0;
    let i = 0;
    for (let r of this.faces) {
      if (r.name === 'bottom') {
        continue;
      }
      e.clearRect(0, 0, 24, 24);
      e.drawImage(r.canvas, 0, 0, 24, 24);
      const a = e.getImageData(0, 0, 24, 24).data;
      let n = 0;
      for (let o = 3; o < a.length; o += 4) {
        if (a[o] > 128) {
          n++;
        }
      }
      const s = r.su * r.sv;
      t += s;
      i += s * (n / 576);
    }
    this.covered = i / t;
  }
  releaseStrip(e = 1) {
    const t = this.cur;
    if (!t || !t.strip) {
      return;
    }
    const i = t.strip;
    i.endLen = t.len;
    this.shapeStrip(i, t, this.exp.gift.matrixWorld);
    const r = new Rope(i.n, {
      thick: 0.012,
      friction: 0.7,
      bendMin: 0.95,
      bendK: 0.6,
      damping: 0.955,
      floorY: BOX.floorY,
      gravity: 11,
      iterations: 10,
      flutter: 2.4,
      floorUp: true,
      bendFar: 0.86,
      floorThick: 0.006,
      floorFriction: 0.4,
      stiff: [
        [10, 0.93, 0.35],
        [20, 0.88, 0.3],
        [34, 0.82, 0.25],
      ],
      lay: [
        [8, 0.985, 0.5],
        [16, 0.97, 0.45],
        [30, 0.93, 0.4],
      ],
    });
    this.exp.pile.addRope(r, {
      flat: () => {
        r.sleeping = false;
        r.restT = 0.2;
      },
      per: r.n,
      th: 0.046,
      r: 0.18,
      sr: 0.08,
      gap: 0.1,
    });
    r.floorWave = new Float32Array(i.n);
    const a = Math.random() * 6;
    const n = 0.012 + Math.random() * 0.02;
    for (let v = 0; v < i.n; v++) {
      const f = v / (i.n - 1);
      r.floorWave[v] =
        0.004 + n * (3.2 * Math.pow(Math.abs(f - 0.5) * 2, 4) + 0.35 * (0.5 + 0.5 * Math.sin(f * 9 + a)));
    }
    const s = Math.min(1.05, Math.max(0.03, i.endLen - i.startLen));
    const o = [0];
    for (let v = 1; v < i.n; v++) {
      o.push(
        o[v - 1] +
          Math.hypot(
            i.pts[v * 3] - i.pts[v * 3 - 3],
            i.pts[v * 3 + 1] - i.pts[v * 3 - 2],
            i.pts[v * 3 + 2] - i.pts[v * 3 - 1],
          ),
      );
    }
    const l = o[i.n - 1];
    const h = [
      i.pts[(i.n - 1) * 3] - i.pts[(i.n - 2) * 3],
      i.pts[(i.n - 1) * 3 + 1] - i.pts[(i.n - 2) * 3 + 1],
      i.pts[(i.n - 1) * 3 + 2] - i.pts[(i.n - 2) * 3 + 2],
    ];
    const c = Math.hypot(...h) || 1;
    let d = 1;
    for (let v = 0; v < i.n; v++) {
      const f = (s * v) / (i.n - 1);
      if (f >= l) {
        const w = (i.n - 1) * 3;
        const y = f - l;
        r.setPoint(
          v,
          i.pts[w] + (h[0] / c) * y,
          i.pts[w + 1] + (h[1] / c) * y,
          i.pts[w + 2] + (h[2] / c) * y,
        );
        continue;
      }
      for (; d < i.n - 1 && o[d] < f;) {
        d++;
      }
      const g = d - 1;
      const m = (f - o[g]) / Math.max(1e-6, o[d] - o[g]);
      r.setPoint(
        v,
        i.pts[g * 3] + (i.pts[d * 3] - i.pts[g * 3]) * m,
        i.pts[g * 3 + 1] + (i.pts[d * 3 + 1] - i.pts[g * 3 + 1]) * m,
        i.pts[g * 3 + 2] + (i.pts[d * 3 + 2] - i.pts[g * 3 + 2]) * m,
      );
    }
    r.nrm.set(i.nrm);
    const u = Math.min(1.05, Math.max(0.03, i.endLen - i.startLen));
    r.rest.fill(u / (r.n - 1));
    const p = (i.n - 1) * 3;
    r.prev[p + 1] -= 0.01 * e;
    r.canSleep = true;
    i.rope = r;
    t.strip = null;
  }
  end() {
    if (this.cur) {
      this.releaseStrip();
      this.exp.app.sound.stopScrub('tear');
      this.cur = null;
    }
  }
  fallAway() {
    if (this.done) {
      return;
    }
    this.done = true;
    this.end();
    const e = this.exp;
    e.app.sound.paperFall();
    const t = e.gift.getWorldPosition(new Vector3());
    for (let r of this.strips) {
      const a = r.rope;
      if (a) {
        a.sleeping = false;
        a.sleepT = 0;
        a.friction = 0.06;
        for (let n = 0; n < a.n; n++) {
          const s = n * 3;
          const o = a.pos[s] - t.x;
          const l = a.pos[s + 2] - t.z;
          const h = Math.hypot(o, l) || 1;
          a.prev[s] -= (o / h) * 0.03;
          a.prev[s + 2] -= (l / h) * 0.03;
          a.prev[s + 1] -= 0.02;
        }
      }
    }
    vibrate([10, 30, 10]);
    this.sheets = [];
    const i = new Vector3(0, 1, 0);
    for (let r of this.faces) {
      let a;
      if (r.name === 'bottom') {
        a = {
          vel: new Vector3(0, -0.6, 0),
          spin: 0,
        };
      } else if (r.name === 'top') {
        const n = new Vector3(-1, 0, 0).transformDirection(e.gift.matrixWorld);
        a = {
          peelWeight: (s, o, l) => Math.pow(s / (l - 1), 1.2),
          vel: i.clone().multiplyScalar(1.9).addScaledVector(n, 3.3),
          spin: 2.4,
        };
      } else {
        if (r.name === 'front' || r.name === 'back') {
          a = {
            hinge: (n, s) =>
              Array.from(
                {
                  length: n,
                },
                (o, l) => (s - 1) * n + l,
              ),
            hingeT: 0.1 + Math.random() * 0.05,
            peelWeight: (n, s, o, l) => 1 - s / (l - 1),
            vel: i.clone().multiplyScalar(0.7),
            spin: 2.2 + Math.random() * 0.8,
          };
        } else {
          a = {
            hinge: (n) =>
              Array.from(
                {
                  length: n,
                },
                (s, o) => o,
              ),
            hingeT: 0.5 + Math.random() * 0.08,
            peelWeight: (n, s, o, l) => s / (l - 1),
            vel: i.clone().multiplyScalar(0.2),
            spin: 1.6 + Math.random() * 0.6,
          };
        }
      }
      for (let n of extractGrid(r, Math.max(8, Math.round(r.su * 9)), Math.max(6, Math.round(r.sv * 9)))) {
        this.sheets.push(
          new PaperSheet(
            e,
            r,
            this.insideColor(),
            Object.assign(
              {
                piece: n,
              },
              a,
            ),
          ),
        );
      }
    }
    e.event('paperOff');
  }
  autoInit() {
    const [e, t, i] = HALF;
    const r = (a, n, s) => new Vector3(a, n, s);
    this.auto = {
      strokes: [
        [r(-e * 0.8, t, i * 0.7), r(e * 0.8, t, -i * 0.5)],
        [r(-e * 0.6, t * 0.6, i), r(e * 0.7, -t * 0.5, i)],
        [r(e * 0.7, t, i * 0.6), r(-e * 0.7, t, -i * 0.7)],
        [r(-e, t * 0.4, i * 0.5), r(-e, -t * 0.3, -i * 0.6)],
      ],
      k: 0,
      t: 0,
    };
  }
  autoStep(e) {
    if (!this.auto) {
      this.autoInit();
    }
    const t = this.auto;
    const i = this.exp.gift.matrixWorld;
    if (t.k >= t.strokes.length || this.done) {
      this.fallAway();
      return true;
    }
    const [r, a] = t.strokes[t.k];
    if (!this.cur) {
      this.begin({
        point: r.clone().applyMatrix4(i),
      });
      t.t = 0;
    }
    t.t += e / 0.7;
    const n = surfaceNormal(r, new Vector3());
    const s = r.clone().lerp(a, Math.min(1, t.t)).addScaledVector(n, 0.25).applyMatrix4(i);
    this.move(s);
    if (t.t >= 1.15) {
      this.end();
      t.k++;
    }
    return false;
  }
  hint() {
    const [e, t, i] = HALF;
    const r = this.exp.gift.matrixWorld;
    const a = new Vector3(0.2, BOX.seamY - 0.02, i).applyMatrix4(r);
    const n = new Vector3(-e * 0.6, t * 0.1, i).applyMatrix4(r).add(new Vector3(0, 0, 0.3));
    return {
      from: a,
      to: n,
      text: tr('hint.tear'),
    };
  }
};
