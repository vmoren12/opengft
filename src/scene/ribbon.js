/** The ribbon: bow, bands, tails and gift tag. */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Matrix3,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { t as tr } from '../i18n/index.js';
import { prefersReducedMotion, vibrate } from '../core/device.js';
import { clamp, lerp } from '../core/math.js';
import { createCanvas } from '../design/canvas.js';
import { ribbonFinish } from '../design/finishes.js';
import { brandOf, textOf } from '../design/texts.js';
import { tagCanvas } from '../design/wrap-art.js';
import { BOX } from './box.js';
import { PinConstraint, RibbonStrip, Rope, boxCollider, resolveTriangles, touchesBox } from './physics.js';

function ribbonWeaveTexture(e) {
  const t = createCanvas(64, 256);
  const i = t.getContext('2d');
  i.fillStyle = '#ffffff';
  i.fillRect(0, 0, 64, 256);
  if (e.ribbon.kind === 'linen') {
    for (let a = 0; a < 256; a += 3) {
      i.fillStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.12})`;
      i.fillRect(0, a, 64, 1.4);
    }
    for (let a = 0; a < 64; a += 4) {
      i.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.08})`;
      i.fillRect(a, 0, 1.5, 256);
    }
  } else {
    for (let a = 0; a < 64; a += 2) {
      i.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.04})`;
      i.fillRect(a, 0, 1, 256);
    }
    i.fillStyle = 'rgba(0,0,0,0.12)';
    i.fillRect(0, 0, 3, 256);
    i.fillRect(61, 0, 3, 256);
  }
  const r = new CanvasTexture(t);
  r.wrapS = r.wrapT = RepeatWrapping;
  r.colorSpace = SRGBColorSpace;
  return r;
}

function ribbonMaterial(theme) {
  return new MeshPhysicalMaterial({
    map: ribbonWeaveTexture(theme),
    side: DoubleSide,
    ...ribbonFinish(theme),
  });
}

function bandPath(e, t, i, r) {
  const a = [];
  const n = (o, l, h, c, d, u) => {
    const p = Math.hypot(h - o, c - l);
    const v = Math.max(1, Math.round(p / r));
    for (let f = 0; f < v; f++) {
      const g = f / v;
      a.push([o + (h - o) * g, l + (c - l) * g, d, u]);
    }
  };
  const s = (o, l, h, c) => {
    for (let d = 0; d < 5; d++) {
      const u = h + (c - h) * (d / 5);
      a.push([o + Math.cos(u) * i, l + Math.sin(u) * i, Math.cos(u), Math.sin(u)]);
    }
  };
  n(0, t, e - i, t, 0, 1);
  s(e - i, t - i, Math.PI / 2, 0);
  n(e, t - i, e, -t + i, 1, 0);
  s(e - i, -t + i, 0, -Math.PI / 2);
  n(e - i, -t, -e + i, -t, 0, -1);
  s(-e + i, -t + i, -Math.PI / 2, -Math.PI);
  n(-e, -t + i, -e, t - i, -1, 0);
  s(-e + i, t - i, Math.PI, Math.PI / 2);
  n(-e + i, t, 0, t, 0, 1);
  return a;
}

/** How the untied ribbon grips the lid (world units, seconds, points). */
const HOLD = {
  knot: 12, // points next to the knot that spring loose when it opens
  finger: 4, // points lifted together with the finger
  speed: 0.12, // slower than this counts as resting
  settle: 0.15, // resting time before it grips
  peel: 1.25, // stretch that peels the next point off
  nudge: 0.18, // finger travel that breaks the grip for good
  spread: 90, // points per second that let go after that
  slack: 1.12, // how much longer the ribbon is once it is no longer taut
  loosen: 0.15, // slack gained per second
  tilt: 0.75, // cosine of the box tilt beyond which nothing grips
};

export const RibbonBow = class {
  constructor(e) {
    this.exp = e;
    const t = (this.style = e.style);
    this.rw = t.ribbon.width * [0.7, 1, 1.4][e.data.rw ?? 1];
    this.rth = t.ribbon.kind === 'linen' ? 0.011 : 0.0065;
    this.mat = ribbonMaterial(t);
    this.state = 'tied';
    this.loopS = [1, 1];
    this.tension = [0, 0];
    this.jig = 0;
    this.jigV = 0;
    this.grab = null;
    const [i, r, a] = BOX.PE;
    this.K = new Vector3(0, r + 0.075, 0);
    this.d1 = new Vector3(1, 0, -0.3).normalize();
    this.up = new Vector3(0, 1, 0);
    this.bk = new Vector3().crossVectors(this.d1, this.up).normalize();
    this.bandLocal = [];
    const n = t.ribbon.kind === 'linen';
    const s = (p, v) => {
      const f = p.length + 1;
      const g = new Float32Array(f * 3);
      const m = new Float32Array(f * 3);
      p.concat([p[0]]).forEach((y, b) => {
        const [T, S, M, E, x, _] = v(y);
        g.set([T, S, M], b * 3);
        m.set([E, x, _], b * 3);
      });
      const w = new RibbonStrip(f, this.mat, {
        dome: n ? 0.25 : 0.05,
        thickness: this.rth,
      });
      w.update(g, m, f, this.rw);
      w.mesh.castShadow = true;
      w.mesh.receiveShadow = true;
      e.gift.add(w.mesh);
      return {
        strip: w,
        P: g,
        N: m,
        n: p.length,
      };
    };
    const o = bandPath(i + 0.016, r + 0.016, 0.016, 0.03);
    const l = bandPath(a + 0.025, r + 0.025, 0.025, 0.03);
    this.bandX = s(o, ([p, v, f, g]) => [p, v, 0, f, g, 0]);
    this.bandZ = s(l, ([p, v, f, g]) => [0, v, p, 0, g, f]);
    this.loops = [0, 1].map(() => {
      const p = new RibbonStrip(34, this.mat, {
        dome: n ? 0.25 : 0.08,
        thickness: this.rth,
      });
      p.mesh.castShadow = true;
      p.mesh.receiveShadow = true;
      e.gift.add(p.mesh);
      return {
        strip: p,
        P: new Float32Array(102),
        N: new Float32Array(102),
      };
    });
    this.knot = new RibbonStrip(20, this.mat, {
      dome: 0.1,
      thickness: this.rth,
    });
    this.knot.mesh.castShadow = true;
    e.gift.add(this.knot.mesh);
    this.knotP = new Float32Array(60);
    this.knotN = new Float32Array(60);
    const h = e.phys;
    const c = e.gift.matrixWorld;
    const d = [new Vector3(-0.92, 0, 0.3).normalize(), new Vector3(0.86, 0, 0.5).normalize()];
    const u = [1.45, 1.3];
    this.tailLen0 = u.slice();
    this.loopLen = 0.9;
    this.tails = d.map((p, v) => {
      const f = new Rope(44, {
        thick: 0.023,
        friction: 0.65,
        bendMin: n ? 0.6 : 0.86,
        bendK: 0.4,
        damping: 0.976,
        floorY: BOX.floorY,
        gravity: 34,
      });
      const g = u[v] / 43;
      f.rest.fill(g);
      for (let w = 0; w < 44; w++) {
        const y = this.K.clone()
          .addScaledVector(p, 0.03 + w * g)
          .add(new Vector3(0, -0.035, 0));
        if (w > 0) {
          y.y = r + 0.035;
        }
        const b = y.clone().applyMatrix4(c);
        f.setPoint(w, b.x, b.y, b.z);
        f.nrm.set([0, 1, 0], w * 3);
      }
      f.attached[0] = 1;
      f.local.set([this.K.x + p.x * 0.03, this.K.y - 0.035, this.K.z + p.z * 0.03], 0);
      const m = new RibbonStrip(44, this.mat, {
        dome: n ? 0.25 : 0.06,
        notchEnd: !n,
        cross: n ? 3 : 5,
        thickness: this.rth,
        subdiv: 3,
      });
      m.collider = boxCollider(e.phys, 0.015);
      m.mesh.castShadow = true;
      m.mesh.receiveShadow = true;
      e.world.add(m.mesh);
      return {
        rope: f,
        strip: m,
        dir: p,
      };
    });
    this.buildTag();
    this.updateLoops();
  }
  buildTag() {
    const e = this.exp;
    const t = this.style;
    const [, i, r] = BOX.PE;
    const a = e.data;
    const n = e.gift.matrixWorld;
    const s = this.K.clone()
      .addScaledVector(this.bk, 0.058 + 0.004)
      .add(new Vector3(0, -0.012, 0));
    const o = new Vector3(-0.23, i + 0.045, r + 0.03);
    const l = s.distanceTo(o);
    const h = 0.12;
    const c = l + h;
    const d = 15;
    const u = d + 4;
    const p = c / (d - 1);
    const v = new Rope(u, {
      thick: 0.04,
      friction: 0.55,
      damping: 0.972,
      floorY: BOX.floorY,
      gravity: 26,
      iterations: 12,
    });
    for (let N = 0; N < u - 1; N++) {
      v.rest[N] = N < d - 1 ? p : -1;
    }
    for (let N = 0; N < d; N++) {
      const U = N * p;
      const H = (
        U <= l ? s.clone().lerp(o, U / l) : o.clone().add(new Vector3(0, -(U - l), 0.01))
      ).applyMatrix4(n);
      v.setPoint(N, H.x, H.y, H.z);
    }
    const f = 0.4;
    const g = 0.58;
    const m = 0.045;
    const w = d - 1;
    const y = o.clone().add(new Vector3(0, -h, 0.01));
    const b = [
      [-f / 2, m],
      [f / 2, m],
      [-f / 2, -(g - m)],
      [f / 2, -(g - m)],
    ];
    b.forEach(([N, U], H) => {
      const B = y
        .clone()
        .add(new Vector3(N, U, 0.02))
        .applyMatrix4(n);
      v.setPoint(d + H, B.x, B.y, B.z);
      v.w[d + H] = 0.6;
    });
    const T = [[0, 0], ...b];
    const S = [w, d, d + 1, d + 2, d + 3];
    v.extra = [];
    for (let N = 0; N < 5; N++) {
      for (let U = N + 1; U < 5; U++) {
        v.extra.push([S[N], S[U], Math.hypot(T[N][0] - T[U][0], T[N][1] - T[U][1])]);
      }
    }
    v.attached[0] = 1;
    v.local.set([s.x, s.y, s.z], 0);
    v.reachTo = (N) => (N < d ? N * p : (d - 1) * p + Math.hypot(...b[N - d]));
    v.extraCollide = (N) => this.collideBow(N);
    this.tagAttach = s;
    const M = new MeshStandardMaterial({
      color: t.tag.string,
      roughness: 0.85,
      side: DoubleSide,
    });
    const E = new RibbonStrip(d, M, {
      dome: 0.35,
      thickness: 0.009,
      subdiv: 3,
    });
    E.collider = boxCollider(e.phys, 0.006);
    E.mesh.castShadow = true;
    e.world.add(E.mesh);
    const x = new CanvasTexture(tagCanvas(t, textOf(a, 'tag1'), textOf(a, 'tag2'), 'front'));
    const _ = new CanvasTexture(tagCanvas(t, textOf(a, 'tag3'), textOf(a, 'tag4'), 'back', brandOf(a)));
    for (let N of [x, _]) {
      N.colorSpace = SRGBColorSpace;
      N.anisotropy = 4;
    }
    const A = new BufferGeometry();
    A.setAttribute('position', new BufferAttribute(new Float32Array(12), 3));
    A.setAttribute('uv', new Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    A.setIndex([0, 2, 1, 1, 2, 3]);
    const L = A.clone();
    L.setAttribute('uv', new Float32BufferAttribute([1, 1, 0, 1, 1, 0, 0, 0], 2));
    L.attributes.position = A.attributes.position;
    const D = new Mesh(
      A,
      new MeshStandardMaterial({
        map: x,
        roughness: 0.85,
        alphaTest: 0.5,
      }),
    );
    const k = new Mesh(
      L,
      new MeshStandardMaterial({
        map: _,
        roughness: 0.85,
        alphaTest: 0.5,
        side: BackSide,
      }),
    );
    for (let N of [D, k]) {
      N.castShadow = true;
      N.receiveShadow = true;
      N.frustumCulled = false;
      e.world.add(N);
    }
    // Without a tag its cord still exists, but it is neither seen, simulated nor touched.
    this.tagged = !a.notag;
    for (const mesh of [E.mesh, D, k]) {
      mesh.visible = this.tagged;
    }
    this.tag = {
      rope: v,
      strip: E,
      front: D,
      back: k,
      geo: A,
      geoB: L,
      nThread: d,
      tw: f,
      th: g,
      hole: m,
      nThreadPts: new Float32Array(d * 3),
    };
  }
  refreshColliders() {
    const e = this.exp.gift.matrixWorld;
    const t = this.state === 'tied';
    const i =
      this.col ||
      (this.col = {
        Kw: new Vector3(),
        ribbons: [],
      });
    i.tied = t;
    if (!t) {
      return i;
    }
    i.Kw.copy(this.K).applyMatrix4(e);
    i.rK = 0.058 * (this.loopS[0] <= 0.02 || this.loopS[1] <= 0.02 ? 1.18 : 1) + this.rth + 0.008;
    i.ribbons.length = 0;
    const r = e.elements;
    for (let a of this.loops) {
      if (!a.strip.mesh.visible) {
        continue;
      }
      const n = 34;
      const s = a.W || (a.W = new Float32Array(n * 3));
      const o = a.WN || (a.WN = new Float32Array(n * 3));
      for (let l = 0; l < n; l++) {
        const h = l * 3;
        const c = a.P[h];
        const d = a.P[h + 1];
        const u = a.P[h + 2];
        const p = a.N[h];
        const v = a.N[h + 1];
        const f = a.N[h + 2];
        s[h] = r[0] * c + r[4] * d + r[8] * u + r[12];
        s[h + 1] = r[1] * c + r[5] * d + r[9] * u + r[13];
        s[h + 2] = r[2] * c + r[6] * d + r[10] * u + r[14];
        o[h] = r[0] * p + r[4] * v + r[8] * f;
        o[h + 1] = r[1] * p + r[5] * v + r[9] * f;
        o[h + 2] = r[2] * p + r[6] * v + r[10] * f;
      }
      i.ribbons.push({
        P: s,
        N: o,
        n,
        hw: this.rw * 0.5,
        ht: this.rth * 0.5 + 0.004,
      });
    }
    for (let a of this.tails) {
      i.ribbons.push({
        P: a.rope.pos,
        N: a.rope.nrm,
        n: a.rope.n,
        hw: this.rw * 0.5,
        ht: this.rth * 0.5 + 0.004,
      });
    }
    return i;
  }
  collideBow(e) {
    const t = this.col;
    if (!t || !t.tied) {
      return;
    }
    const i = e.pos;
    const r = e.prev;
    for (let a = 0; a < e.n; a++) {
      if (e.isFixed(a)) {
        continue;
      }
      const n = a * 3;
      const s = a < this.tag.nThread ? 0.007 : 0.01;
      let o = i[n] - t.Kw.x;
      let l = i[n + 1] - t.Kw.y;
      let h = i[n + 2] - t.Kw.z;
      const c = Math.hypot(o, l, h);
      if (c < t.rK + s && c > 1e-6) {
        const d = (t.rK + s) / c;
        i[n] = t.Kw.x + o * d;
        i[n + 1] = t.Kw.y + l * d;
        i[n + 2] = t.Kw.z + h * d;
      }
      for (let d of t.ribbons) {
        const u = d.P;
        const p = d.N;
        const v = (d.hw + 0.06) * (d.hw + 0.06);
        for (let f = 0; f < d.n; f++) {
          const g = f * 3;
          o = i[n] - u[g];
          l = i[n + 1] - u[g + 1];
          h = i[n + 2] - u[g + 2];
          if (o * o + l * l + h * h > v) {
            continue;
          }
          const m = Math.max(0, f - 1) * 3;
          const w = Math.min(d.n - 1, f + 1) * 3;
          let y = u[w] - u[m];
          let b = u[w + 1] - u[m + 1];
          let T = u[w + 2] - u[m + 2];
          const S = Math.hypot(y, b, T) || 1;
          y /= S;
          b /= S;
          T /= S;
          const M = p[g];
          const E = p[g + 1];
          const x = p[g + 2];
          const _ = b * x - T * E;
          const A = T * M - y * x;
          const L = y * E - b * M;
          const D = o * y + l * b + h * T;
          if (Math.abs(D) > S * 0.5 + 0.004) {
            continue;
          }
          const k = o * _ + l * A + h * L;
          if (Math.abs(k) > d.hw + s) {
            continue;
          }
          const N = o * M + l * E + h * x;
          const U = d.ht + s;
          if (Math.abs(N) >= U) {
            continue;
          }
          const H = (r[n] - u[g]) * M + (r[n + 1] - u[g + 1]) * E + (r[n + 2] - u[g + 2]) * x;
          const B = (Math.sign(H !== 0 ? H : N) || 1) * U - N;
          i[n] += M * B;
          i[n + 1] += E * B;
          i[n + 2] += x * B;
        }
      }
    }
  }
  get ropes() {
    const e = this.tagged ? [this.tag.rope] : [];
    if (this.state === 'tied') {
      e.push(...this.tails.map((t) => t.rope));
    } else {
      if (this.free) {
        e.push(...this.free.map((t) => t.rope));
      }
    }
    return e;
  }
  updateLoops() {
    const e = this.K;
    const t = this.up;
    const i = 0.5;
    const r = t.clone().multiplyScalar(Math.cos(i)).addScaledVector(this.bk, Math.sin(i)).normalize();
    for (let o = 0; o < 2; o++) {
      const l = this.loopS[o];
      const h = this.loops[o];
      if (l <= 0.02) {
        h.strip.mesh.visible = false;
        continue;
      }
      h.strip.mesh.visible = true;
      const c = o === 0 ? -1 : 1;
      const d = this.tension[o];
      const u = this.d1.clone().multiplyScalar(c);
      if (this.pullDirLocal && d > 0 && this.grab && this.grab.tail === o) {
        u.lerp(this.pullDirLocal, clamp(d * 0.35, 0, 0.35)).normalize();
      }
      const p = this.loopS[1 - o] <= 0.02 ? 1 : 0;
      const v = this.jig * (o === (this.grab ? 1 - this.grab.tail : 0) ? 1 : 0.4);
      const f = 0.6 * Math.pow(l, 0.8) * (1 + 0.18 * d) * (1 + p * 0.08);
      const g = 0.5 * (0.3 + 0.7 * l) * (1 - 0.35 * d) * (1 - p * 0.15) * (1 + v * 0.15);
      const m = r.clone().applyAxisAngle(u, v * 0.2 * c);
      const w = new Vector3().crossVectors(u, m).normalize();
      const y = 34;
      const b = h.P;
      const T = h.N;
      const S = new Vector3();
      for (let E = 0; E < y; E++) {
        const x = E / (y - 1);
        const _ = f * Math.pow(Math.sin(Math.PI * x), 0.85);
        const A = Math.sin(2 * Math.PI * x);
        const L = g * (x < 0.5 ? A * 1.1 : A * 0.22) + g * 0.1 * Math.sin(Math.PI * x);
        S.copy(e)
          .addScaledVector(u, _ + 0.02)
          .addScaledVector(m, L);
        S.y = Math.max(S.y, BOX.PE[1] + 0.03);
        b[E * 3] = S.x;
        b[E * 3 + 1] = S.y;
        b[E * 3 + 2] = S.z;
      }
      for (let E = 0; E < y; E++) {
        const x = Math.max(0, E - 1) * 3;
        const _ = Math.min(y - 1, E + 1) * 3;
        const A = new Vector3(b[_] - b[x], b[_ + 1] - b[x + 1], b[_ + 2] - b[x + 2]).normalize();
        const L = new Vector3().crossVectors(w, A).normalize();
        const D = E / (y - 1);
        const k = 1.1 * Math.pow(1 - Math.sin(Math.PI * D), 3) * c;
        L.applyAxisAngle(A, k);
        T[E * 3] = L.x;
        T[E * 3 + 1] = L.y;
        T[E * 3 + 2] = L.z;
      }
      const M = this.rw;
      h.strip.update(
        b,
        T,
        y,
        (E, x) => M * (0.55 + 0.45 * Math.pow(Math.sin(Math.PI * (E / (x - 1))), 0.45)),
      );
    }
    const a = this.loopS[0] <= 0.02 && this.loopS[1] <= 0.02;
    this.knot.mesh.visible = !a;
    const n = 0.058 * (this.loopS[0] <= 0.02 || this.loopS[1] <= 0.02 ? 1.18 : 1);
    const s = 20;
    for (let o = 0; o < s; o++) {
      const l = (o / (s - 1)) * Math.PI * 2;
      const h = this.up
        .clone()
        .multiplyScalar(Math.cos(l) * 0.85)
        .addScaledVector(this.bk, Math.sin(l));
      const c = this.K.clone()
        .addScaledVector(h, n)
        .add(new Vector3(0, -0.005, 0));
      this.knotP.set([c.x, c.y, c.z], o * 3);
      h.normalize();
      this.knotN.set([h.x, h.y, h.z], o * 3);
    }
    this.knot.update(this.knotP, this.knotN, s, this.rw * 0.95);
  }
  updateTag() {
    if (!this.tagged) {
      return;
    }
    const { rope: e, nThread: t, geo: i } = this.tag;
    if (e.sleeping && this.tag.still) {
      return;
    }
    this.tag.still = e.sleeping;
    e.updateNormals();
    const r = e.pos;
    this.tag.strip.update(r, e.nrm, t, 0.015);
    const a = i.attributes.position.array;
    for (let n = 0; n < 4; n++) {
      const s = (t + n) * 3;
      a[n * 3] = r[s];
      a[n * 3 + 1] = r[s + 1];
      a[n * 3 + 2] = r[s + 2];
    }
    i.attributes.position.needsUpdate = true;
    i.computeVertexNormals();
    i.computeBoundingSphere();
    this.tag.geoB.computeVertexNormals();
    this.tag.geoB.computeBoundingSphere();
  }
  preStep(e) {
    if (this.free) {
      for (let band of this.free) {
        if (!band.removed) {
          this.holdBand(band, e);
        }
      }
    }
    const t = this.exp;
    this.refreshColliders();
    if (this.state === 'tied' && this.grab && this.grab.type === 'tail') {
      const i = this.grab;
      const r = this.tails[i.tail].rope;
      const a = this.K.clone().applyMatrix4(t.gift.matrixWorld);
      const n = i.target;
      const s = a.distanceTo(n);
      const o = r.rest[0] * i.index;
      let l = 0;
      if (s > o * 0.97 && this.loopS[i.tail] > 0) {
        const h = s - o * 0.97;
        const c = clamp(h * 7, 0, 2.6);
        const d = r.rest[0] * (r.n - 1);
        const u = this.tailLen0[i.tail] + this.loopLen;
        const p = Math.min(u, d + (c * e * (r.n - 1)) / Math.max(1, i.index));
        l = p - d;
        r.rest.fill(p / (r.n - 1));
        this.loopS[i.tail] = clamp(1 - (p - this.tailLen0[i.tail]) / this.loopLen, 0, 1);
        this.tension[i.tail] = lerp(this.tension[i.tail], clamp(c / 1.5, 0, 1), 0.2);
        if (l > 0) {
          for (let v = 1; v < r.n; v++) {
            if (r.pins.has(v)) {
              continue;
            }
            const f = v * 3;
            const g = (Math.random() - 0.5) * l * 0.25;
            r.pos[f + 1] += g;
          }
          this.jigV += l * 18;
        }
        if (this.loopS[i.tail] <= 0) {
          this.loopS[i.tail] = 0;
          this.exp.app.sound.ribbonFlick(0.9);
          vibrate(18);
          if (this.loopS[0] <= 0 && this.loopS[1] <= 0) {
            this.release();
          } else {
            this.exp.announce(tr('live.oneLoop'));
          }
        }
      } else {
        this.tension[i.tail] = lerp(this.tension[i.tail], 0, 0.1);
        if (s > o * 1.02) {
          t.tug(n.clone().sub(a), (s - o) * 0.5);
        }
      }
      i.feedRate = l / e;
    } else {
      this.tension[0] = lerp(this.tension[0], 0, 0.08);
      this.tension[1] = lerp(this.tension[1], 0, 0.08);
    }
    if (this.tagged && !(this.grab && this.grab.type === 'tag') && this.state !== 'gone') {
      const i = this.tag.rope;
      const r = this.exp.phys.Minv;
      const a = t.gift.matrixWorld;
      const n = new Vector3(0, 0, 1).transformDirection(a);
      const s = new Vector3();
      const o = BOX.PE[1] - 0.04;
      for (let l = this.tag.nThread - 1; l < i.n; l++) {
        s.fromArray(i.pos, l * 3).applyMatrix4(r);
        if (s.y < o || Math.abs(s.x) > BOX.PE[0] + 0.05) {
          continue;
        }
        const h = l * 3;
        const c = 40 * e * e;
        i.pos[h] += n.x * c;
        i.pos[h + 1] += n.y * c;
        i.pos[h + 2] += n.z * c;
        i.sleeping = false;
      }
    }
    this.jigV += -this.jig * 220 * e - this.jigV * 9 * e;
    this.jig += this.jigV * e;
  }
  frame(e, t) {
    const i = this.exp;
    const r = i.app.sound;
    if (this.state === 'tied') {
      for (let a of this.tails) {
        a.rope.torsion();
        a.strip.update(a.rope.pos, a.rope.nrm, a.rope.n, this.rw);
      }
      if (this.grab && this.pullDirLocal === undefined) {
        this.pullDirLocal = null;
      }
      if (this.grab) {
        const a = new Matrix3().setFromMatrix4(i.gift.matrixWorld).invert();
        const n = this.grab.target
          .clone()
          .sub(this.K.clone().applyMatrix4(i.gift.matrixWorld))
          .applyMatrix3(a);
        n.y = 0;
        this.pullDirLocal = n.lengthSq() > 1e-6 ? n.normalize() : null;
      }
      this.updateLoops();
      if (!this.grab && !prefersReducedMotion() && i.idleTime > 2.5 && Math.sin(t * 1.3) > 0.995) {
        const a = this.tails[Math.floor(t) % 2].rope;
        const n = (a.n - 1) * 3;
        a.pos[n + 1] += 0.012;
        a.pos[n] += (Math.random() - 0.5) * 0.01;
      }
    } else if (this.free) {
      for (let a of this.free) {
        a.strip.opts.dome = 0.06 * (1 - a.rope.pile.press);
        if (
          !(a.rope.sleeping && (a.still = (a.still || 0) + 1) > 50) &&
          (a.rope.sleeping || (a.still = 0),
          this.markHeld(a),
          a.rope.torsion(),
          a.strip.update(a.rope.pos, a.rope.nrm, a.rope.n, this.rw),
          !a.removed)
        ) {
          let n = 0;
          for (let l = 0; l < a.rope.n; l++) {
            if (a.rope.contact[l] === 1) {
              n++;
            }
          }
          const s = touchesBox(a.rope.pos, a.rope.n, this.exp.phys);
          const o = a.rope.pins.size > 0;
          if (!o && s && a.nudged && !a.held) {
            a.rope.friction = 0.08;
            if (!a.slideDir && a.push) {
              a.slideDir = a.push;
            }
            resolveTriangles(a, a.rope.pos, a.rope.prev, a.rope.n, this.exp.phys, e, e * 0.5, 0.7);
          } else {
            if (o) {
              a.slideDir = null;
              a.slideT = 0;
            }
          }
          if (!o && !s) {
            a.offT += e;
          } else {
            a.offT = 0;
          }
          if (a.offT > 0.35) {
            a.removed = true;
            a.rope.canSleep = true;
            const l = this.exp.gift.getWorldPosition(new Vector3());
            for (let h = 0; h < a.rope.n; h++) {
              const c = h * 3;
              const d = a.rope.pos[c] - l.x;
              const u = a.rope.pos[c + 2] - l.z;
              const p = Math.hypot(d, u) || 1;
              a.rope.prev[c] -= (d / p) * 0.012;
              a.rope.prev[c + 2] -= (u / p) * 0.012;
            }
            r.ribbonFlick(0.6);
            if (this.free.every((h) => h.removed)) {
              this.exp.event('ribbonOff');
            }
          }
        }
      }
    }
    if (this.tagged && this.state === 'loose' && this.free && this.free[0].removed) {
      const a = this.tag.rope;
      if (touchesBox(a.pos, a.n, this.exp.phys)) {
        a.friction = 0.05;
        a.restT = 0;
        a.sleeping = false;
        resolveTriangles(this.tag, a.pos, a.prev, a.n, this.exp.phys, e, e * 0.5, 0.7);
      }
    }
    this.updateTag();
    if (this.grab) {
      const a = this.grab.rope.velocityAt(this.grab.index) * 60;
      r.scrub('satin', clamp(a * 0.35 + (this.grab.feedRate || 0) * 0.4, 0, 1));
    } else {
      r.stopScrub('satin');
    }
  }
  release() {
    const e = this.exp;
    const t = e.gift.matrixWorld;
    this.state = 'loose';
    this.updateLoops();
    e.app.sound.knotRelease();
    vibrate([12, 40, 20]);
    for (let n of [this.bandX, this.bandZ]) {
      n.strip.mesh.visible = false;
    }
    for (let n of this.tails) {
      n.strip.mesh.visible = false;
    }
    const i = (n, s) => new Vector3(n[s * 3], n[s * 3 + 1], n[s * 3 + 2]).applyMatrix4(t);
    const r = (n, s, o) => {
      const l = [];
      const h = [];
      for (let v = 0; v < n.rope.n; v++) {
        h.push(new Vector3().fromArray(n.rope.pos, v * 3));
      }
      const c = [];
      for (let v = 0; v < s.n; v++) {
        c.push(i(s.P, v));
      }
      if (o) {
        h.reverse();
        l.push(...h, ...c);
      } else {
        c.reverse();
        l.push(...c, ...h);
      }
      const d = new Rope(l.length, {
        thick: 0.023,
        friction: 0.32,
        bendMin: this.style.ribbon.kind === 'linen' ? 0.6 : 0.88,
        bendK: 0.4,
        damping: 0.95,
        floorY: BOX.floorY,
        gravity: 36,
        stiff: [
          [6, 0.93, 0.3],
          [12, 0.8, 0.22],
        ],
        iterations: 10,
        floorUp: true,
        floorThick: 0.008,
        floorFriction: 0.32,
        lay: [
          [4, 0.975, 0.4],
          [9, 0.93, 0.36],
          [18, 0.78, 0.26],
        ],
      });
      e.pile.addRope(d, {
        flat: () => {
          if (d.canSleep) {
            d.sleeping = false;
            d.restT = 0.2;
          }
        },
        per: 5,
        th: 0.022,
        r: this.rw * 0.5,
        sr: 0.045,
        hangs: () => !d.canSleep,
        onLand: () => e.app.sound.ribbonFlick(0.18),
      });
      l.forEach((v, f) => d.setPoint(f, v.x, v.y, v.z));
      d.restFromCurrent(1);
      const u = o ? n.rope.n - 1 : s.n;
      for (let v = 0; v < l.length; v++) {
        const f = Math.abs(v - u);
        if (f < 14) {
          d.prev[v * 3 + 1] -= 0.012 * (1 - f / 14);
        }
      }
      d.updateNormals();
      const p = new RibbonStrip(l.length, this.mat, {
        dome: 0.06,
        notchStart: o,
        notchEnd: !o,
        cross: this.style.ribbon.kind === 'linen' ? 3 : 5,
        thickness: this.rth,
        subdiv: 3,
      });
      p.collider = boxCollider(e.phys, 0.015);
      p.mesh.castShadow = true;
      p.mesh.receiveShadow = true;
      e.world.add(p.mesh);
      return {
        rope: d,
        strip: p,
        offT: 0,
        removed: false,
        knotIndex: u,
        axis: o ? 0 : 2,
        held: 0,
        rest: new Float32Array(l.length),
        last: new Float32Array(l.length * 3).fill(NaN),
        nudged: false,
        front: 0,
        slack: 1,
        push: null,
      };
    };
    this.free = [r(this.tails[0], this.bandX, true), r(this.tails[1], this.bandZ, false)];
    for (let n of this.free) {
      this.holdBand(n, 0, true);
    }
    if (!this.tagged) {
      e.event('knotReleased');
      return;
    }
    const a = this.tag.rope;
    e.pile.addRope(a, {
      flat: () => {
        if (a.canSleep) {
          a.sleeping = false;
          a.restT = 0.2;
        }
      },
      per: a.n,
      th: 0.045,
      r: 0.13,
      sr: 0.12,
      onLand: () => e.app.sound.tap(0.25),
    });
    a.floorThick = 0.008;
    a.canSleep = true;
    a.attached[0] = 0;
    a.links = [new PinConstraint(this.free[0].rope, this.free[0].knotIndex, a, 0, 0.03)];
    e.event('knotReleased');
  }
  pick(e, t) {
    const i = this.exp.app;
    const r = new Vector3();
    const a = i.width;
    const n = i.height;
    const s = i.touchRadius;
    const o = this.tagged && this.state === 'tied' ? i.raycast(e, t, [this.tag.front, this.tag.back]) : null;
    const l = this.tag.nThread - 1;
    if (o) {
      let d = l;
      let u = Infinity;
      for (let p of [l, l + 1, l + 2, l + 3, l + 4]) {
        const v = o.point.distanceTo(r.fromArray(this.tag.rope.pos, p * 3));
        if (v < u) {
          u = v;
          d = p;
        }
      }
      return {
        type: 'tag',
        rope: this.tag.rope,
        index: d,
        dist: 0,
        point: o.point.clone(),
        prio: 2,
      };
    }
    let h = null;
    if (this.state === 'tied') {
      this.tails.forEach((d, u) => {
        const p = d.rope.nearestScreen(i.camera, e, t, a, n, r);
        if (p.index >= 2 && p.dist < s && (!h || p.dist < h.dist)) {
          h = {
            type: 'tail',
            tail: u,
            rope: d.rope,
            index: p.index,
            dist: p.dist,
            prio: 3,
          };
        }
      });
    } else {
      if (this.free) {
        this.free.forEach((d, u) => {
          if (d.removed) {
            return;
          }
          const p = d.rope.nearestScreen(i.camera, e, t, a, n, r, BOX.floorY + 0.09);
          if (!(p.index < 0)) {
            if (p.dist < s && (!h || p.dist < h.dist)) {
              h = {
                type: 'free',
                free: u,
                rope: d.rope,
                index: p.index,
                dist: p.dist,
                prio: d.removed ? 0 : 3,
              };
            }
          }
        });
      }
    }
    const c = this.tag.rope.nearestScreen(i.camera, e, t, a, n, r);
    if (this.tagged && this.state === 'tied' && c.dist < s * 0.8 && (!h || c.dist < h.dist)) {
      h = {
        type: 'tag',
        rope: this.tag.rope,
        index: c.index,
        dist: c.dist,
        prio: 1,
      };
    }
    if (h) {
      h.point = new Vector3().fromArray(h.rope.pos, h.index * 3);
    }
    return h;
  }
  begin(e) {
    this.grab = Object.assign({}, e, {
      target: e.point.clone(),
      t0: performance.now(),
      moved: 0,
    });
    e.rope.sleeping = false;
    e.rope.sleepT = 0;
    e.rope.pins.set(e.index, {
      x: e.point.x,
      y: e.point.y,
      z: e.point.z,
      k: e.type === 'tail' ? 0.3 : 0.4,
    });
    this.exp.app.sound.ribbonFlick(0.3);
    if (e.type === 'tail') {
      this.jigV += 2;
    }
  }
  move(e) {
    const t = this.grab;
    if (!t) {
      return;
    }
    t.moved += t.target.distanceTo(e);
    t.target.copy(e);
    const i = t.rope.pins.get(t.index);
    i.x = e.x;
    i.y = e.y;
    i.z = e.z;
  }
  end() {
    const e = this.grab;
    if (e) {
      e.rope.pins.delete(e.index);
      if (e.type === 'tail' && this.state === 'tied' && this.loopS[e.tail] > 0 && this.loopS[e.tail] < 0.15) {
        const t = this.tails[e.tail].rope;
        t.rest.fill((this.tailLen0[e.tail] + this.loopLen) / (t.n - 1));
        this.loopS[e.tail] = 0;
        this.exp.app.sound.ribbonFlick(0.7);
        if (this.loopS[0] <= 0 && this.loopS[1] <= 0) {
          this.grab = null;
          this.release();
          return;
        }
      }
      if (e.type === 'free' && e.moved > 0.3 && this.free[e.free]) {
        this.free[e.free].pulls = (this.free[e.free].pulls || 0) + 1;
      }
      if (e.type === 'tag' && e.moved < 0.05 && performance.now() - e.t0 < 350) {
        if (!this.exp.preview) {
          this.flipTag();
        }
      }
      this.grab = null;
    }
  }
  flipTag() {
    const e = this.tag.rope;
    const t = this.tag.nThread;
    const i = this.tag.geo.attributes.normal.array;
    const r = 0.045;
    for (let [a, n] of [
      [t + 2, 1],
      [t, 0.6],
      [t + 3, -0.4],
      [t + 1, -0.25],
    ]) {
      e.prev[a * 3] -= i[0] * r * n;
      e.prev[a * 3 + 1] -= i[1] * r * n - 0.01;
      e.prev[a * 3 + 2] -= i[2] * r * n;
    }
    e.sleeping = false;
    this.exp.app.sound.soft(0.6);
  }
  /**
   * Static friction. A point of the untied ribbon that comes to rest on top of
   * the box sticks to it: it then travels with the box as a rigid support, so
   * the rest of the ribbon hangs from it without jitter. A pull peels points
   * off one by one and, once the ribbon has really been nudged, the grip is
   * lost outwards from the finger and ordinary sliding takes over.
   */
  holdBand(band, dt, first = false) {
    const { rope, last, rest } = band;
    const { M, Minv } = this.exp.phys;
    const [ex, ey, ez] = BOX.PE;
    const grab = this.grab && this.grab.rope === rope ? this.grab : null;
    const free = (v) => {
      if (rope.attached[v]) {
        rope.attached[v] = 0;
        rest[v] = 0;
      }
    };
    if (!first && band.slack < HOLD.slack) {
      // The tension of the bow leaves the ribbon little by little.
      const to = Math.min(HOLD.slack, band.slack + dt * HOLD.loosen);
      for (let v = 0; v < rope.n - 1; v++) {
        if (!(rope.attached[v] && rope.attached[v + 1])) {
          rope.rest[v] *= to / band.slack;
        }
      }
      band.slack = to;
    }
    if (!band.nudged) {
      const shift = grab ? grab.target.clone().sub(grab.point) : null;
      if ((shift && shift.length() > HOLD.nudge) || M.elements[5] < HOLD.tilt) {
        band.nudged = true;
        band.from = grab ? grab.index : band.knotIndex;
        band.front = Infinity;
        for (let v = 0; v < rope.n; v++) {
          if (rope.attached[v]) {
            band.front = Math.min(band.front, Math.abs(v - band.from));
          }
        }
        rope.damping = 0.976;
        rope.friction = 0.16;
      }
    }
    if (grab) {
      // Slide off sideways, towards where the finger is pushing.
      const local = grab.target.clone().sub(grab.point).transformDirection(Minv);
      const side = band.axis === 0 ? local.z : local.x;
      if (Math.abs(side) > 0.2) {
        band.push = band.axis === 0 ? [0, Math.sign(side)] : [Math.sign(side), 0];
      }
      for (let v = grab.index - HOLD.finger; v <= grab.index + HOLD.finger; v++) {
        free(v);
      }
    }
    if (band.nudged) {
      band.front += dt * HOLD.spread;
      for (let v = 0; v < rope.n; v++) {
        if (Math.abs(v - band.from) <= band.front) {
          free(v);
        }
      }
    } else {
      const p = new Vector3();
      const reach = first ? HOLD.knot : 0;
      for (let v = 0; v < rope.n; v++) {
        if (rope.attached[v]) {
          continue;
        }
        const i = v * 3;
        p.fromArray(rope.pos, i).applyMatrix4(Minv);
        const speed = Math.hypot(p.x - last[i], p.y - last[i + 1], p.z - last[i + 2]) / dt;
        p.toArray(last, i);
        const onTop = Math.abs(p.x) < ex && Math.abs(p.z) < ez && p.y > ey - 0.004 && p.y < ey + 0.04;
        const near = grab && Math.abs(v - grab.index) <= HOLD.finger;
        if (first ? !onTop || Math.abs(v - band.knotIndex) < reach : !onTop || near || !(speed < HOLD.speed)) {
          rest[v] = 0;
          continue;
        }
        rest[v] += dt;
        if (first || rest[v] > HOLD.settle) {
          rope.attached[v] = 1;
          p.toArray(rope.local, i);
        }
      }
      if (grab) {
        // Peel: whatever is stretched against the finger's side lets go.
        const d = (a, b) =>
          Math.hypot(
            rope.pos[a * 3] - rope.pos[b * 3],
            rope.pos[a * 3 + 1] - rope.pos[b * 3 + 1],
            rope.pos[a * 3 + 2] - rope.pos[b * 3 + 2],
          );
        const peel = [];
        for (let v = 0; v < rope.n - 1; v++) {
          if (rope.attached[v] !== rope.attached[v + 1] && d(v, v + 1) > rope.rest[v] * HOLD.peel) {
            peel.push(rope.attached[v] ? v : v + 1);
          }
        }
        peel.forEach(free);
      }
    }
    band.held = 0;
    for (let v = 0; v < rope.n; v++) {
      band.held += rope.attached[v];
    }
  }
  /** Held points skip the collision pass, so give them the normal of the lid. */
  markHeld(band) {
    if (!band.held) {
      return;
    }
    const { rope } = band;
    const m = this.exp.phys.M.elements;
    for (let v = 0; v < rope.n; v++) {
      if (rope.attached[v]) {
        rope.contact[v] = 1;
        rope.cn[v * 3] = m[4];
        rope.cn[v * 3 + 1] = m[5];
        rope.cn[v * 3 + 2] = m[6];
      }
    }
  }
  autoTargets() {
    const e = this.exp;
    if (this.state === 'tied') {
      const t = this.loopS[0] > 0 ? 0 : 1;
      const i = this.tails[t].rope;
      const r = i.n - 1;
      const a = new Vector3().fromArray(i.pos, r * 3);
      const n = this.K.clone().applyMatrix4(e.gift.matrixWorld);
      const s = a.clone().sub(n);
      s.y = 0;
      s.normalize();
      const o = this.tailLen0[t] + this.loopLen + 0.35;
      const l = n
        .clone()
        .addScaledVector(s, o * 0.92)
        .add(new Vector3(0, o * 0.38, 0));
      const h = a
        .clone()
        .lerp(l, 0.5)
        .add(new Vector3(0, 0.2, 0));
      return {
        handle: {
          type: 'tail',
          tail: t,
          rope: i,
          index: r,
          point: a,
        },
        path: [a, h, l],
        duration: 1.5,
      };
    }
    if (this.free) {
      const t = this.free.find((s) => !s.removed);
      if (!t) {
        return null;
      }
      const i = Math.floor(t.rope.n * 0.55);
      const r = new Vector3().fromArray(t.rope.pos, i * 3);
      const a = this.free.indexOf(t) === 0 ? -1 : 1;
      const n = new Vector3(a * 3.2, 1.4, 0.8);
      return {
        handle: {
          type: 'free',
          free: this.free.indexOf(t),
          rope: t.rope,
          index: i,
          point: r,
        },
        path: [r, r.clone().add(new Vector3(a * 0.4, 0.9, 0.2)), n],
        duration: 1.3,
      };
    }
    return null;
  }
  /** A point of the band halfway between the knot and the edge nearest the viewer. */
  lidPoint(band) {
    const { rope, knotIndex } = band;
    const top = new Vector3();
    const eye = this.exp.app.camera.position;
    let best = new Vector3().fromArray(rope.pos, Math.floor(rope.n * 0.5) * 3);
    let dist = Infinity;
    for (let v = 0; v < rope.n; v++) {
      if (rope.attached[v] && Math.abs(Math.abs(v - knotIndex) - 14) <= 1) {
        top.fromArray(rope.pos, v * 3);
        if (top.distanceTo(eye) < dist) {
          dist = top.distanceTo(eye);
          best = top.clone();
        }
      }
    }
    return best;
  }
  hint() {
    const e = this.exp;
    if (this.state === 'tied') {
      const t = this.loopS[0] > 0 ? 0 : 1;
      const i = this.tails[t].rope;
      const r = new Vector3().fromArray(i.pos, (i.n - 2) * 3);
      const a = this.K.clone().applyMatrix4(e.gift.matrixWorld);
      const n = r.clone().sub(a);
      n.y = 0;
      n.normalize();
      return {
        from: r,
        to: r
          .clone()
          .addScaledVector(n, 0.8)
          .add(new Vector3(0, 0.15, 0)),
        text: tr('hint.bow'),
      };
    }
    if (this.free) {
      const t = this.free.find((r) => !r.removed && !r.nudged) || this.free.find((r) => !r.removed);
      if (!t) {
        return null;
      }
      const i = this.lidPoint(t);
      return {
        from: i,
        to: i.clone().add(new Vector3(t.axis ? 0.8 : 0, 0.25, t.axis ? 0 : 0.8).applyQuaternion(e.gift.quaternion)),
        text: tr('hint.ribbon'),
      };
    }
    return null;
  }
};
