/** Lid, shredded filling and tissue paper. */
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Vector2,
  Vector3,
} from 'three';
import { t as tr } from '../i18n/index.js';
import { vibrate } from '../core/device.js';
import { clamp, lerp, smoothstep } from '../core/math.js';
import { paperBumpCanvas } from '../design/canvas.js';
import { BOX } from './box.js';
import { resolvePointInBox } from './physics.js';

const { W: BOX_WIDTH, H: BOX_HEIGHT, T: BOARD } = BOX;

const TISSUE_WIDTH = BOX_WIDTH - 0.024 - 2 * BOARD;

const TISSUE_DEPTH = TISSUE_WIDTH;

const RIM_Y = -BOX_HEIGHT / 2 + (BOX_HEIGHT - 0.05);

export const TISSUE_Y = RIM_Y - 0.3;

/**
 * How high the filling reaches above TISSUE_Y: heaped against the walls and low in the
 * middle, where it makes a nest for the envelope.
 */
function heapAt(x, z) {
  const side = smoothstep(clamp((Math.abs(x - 0.02) - 0.46) / 0.2, 0, 1)) * 0.17;
  const end = smoothstep(clamp((Math.abs(z - 0.05) - 0.63) / 0.12, 0, 1)) * 0.11;
  return 0.022 + Math.max(side, end);
}

export const Lid = class {
  constructor(e, t) {
    this.exp = e;
    this.lid = t.lid;
    this.inner = t.lidInner;
    this.lift = 0;
    this.target = 0;
    this.popped = false;
    this.state = 'closed';
    this.grab = null;
    this.vel = 0;
    this.meshes = [];
    this.inner.traverse((i) => {
      if (i.isMesh) {
        this.meshes.push(i);
      }
    });
  }
  pick(e, t) {
    if (this.state !== 'closed') {
      return null;
    }
    const i = this.exp.app.raycast(e, t, this.meshes);
    return i
      ? {
          type: 'lid',
          point: i.point.clone(),
          dist: 0,
          prio: 3,
        }
      : null;
  }
  begin(e, t, i) {
    this.grab = {
      sy: i,
      sx: t,
      wpp: this.exp.app.pixelsToWorld(1, e.point),
      raw: 0,
    };
  }
  movePx(e, t) {
    if (this.grab) {
      this.grab.raw = Math.max(0, (this.grab.sy - t) * this.grab.wpp);
      this.grab.dx = (e - this.grab.sx) * this.grab.wpp;
    }
  }
  frame(e) {
    const t = this.exp.app.sound;
    if (this.state === 'flying' || this.state === 'off') {
      return this.body && this.stepBody(e);
    }
    if (this.state === 'closed') {
      if (this.grab) {
        const i = this.grab.raw;
        const r = 0.17;
        let a;
        if (!this.popped && i < r) {
          a = i * 0.22;
          if (i > 0.02 && Math.random() < 0.3) {
            t.lidStrain(i / r);
          }
        } else {
          if (!this.popped) {
            this.popped = true;
            t.lidPop();
            vibrate(20);
            this.exp.kick(0, -0.05);
          }
          a = r * 0.22 + (i - r) * 0.95;
        }
        this.target = a;
        this.inner.rotation.z = clamp(-(this.grab.dx || 0) * 0.25, -0.18, 0.18) * Math.min(1, this.lift * 4);
        this.lift += (this.target - this.lift) * Math.min(1, e * 18);
        this.inner.position.x = !this.popped && i > 0.03 ? (Math.random() - 0.5) * 0.004 : 0;
      } else {
        if (this.lift > 0) {
          this.vel -= 9.8 * e;
          this.lift += this.vel * e;
          this.inner.rotation.z *= 0.85;
          if (this.lift <= 0) {
            if (this.vel < -0.4) {
              t.cardboard(clamp(-this.vel * 0.4, 0.2, 0.8));
            }
            this.lift = 0;
            this.vel = -this.vel * 0.25;
            if (Math.abs(this.vel) < 0.15) {
              this.vel = 0;
            }
            this.popped = false;
          }
        }
      }
      this.inner.position.y = this.lift;
    }
  }
  end() {
    if (this.grab) {
      this.grab = null;
      if (this.lift > 0.42) {
        this.flyOff();
      } else {
        this.vel = 0;
      }
    }
  }
  flyOff() {
    this.state = 'flying';
    this.inner.position.y = this.lift;
    this.inner.position.x = 0;
    this.inner.updateWorldMatrix(true, true);
    const e = BOX.H / 2 - BOX.LID / 2;
    const t = new Vector3(0, e, 0).applyMatrix4(this.inner.matrixWorld);
    const i = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(this.inner.matrixWorld));
    const r = new Group();
    r.position.copy(t);
    r.quaternion.copy(i);
    this.exp.world.add(r);
    r.add(this.inner);
    this.inner.position.set(0, -e, 0);
    this.inner.rotation.set(0, 0, 0);
    const a = [BOX.W / 2, BOX.LID / 2, BOX.D / 2];
    const n = (h, c) => (h * h + c * c) / 3;
    const s = 0.98;
    const o = 13;
    const l = new Vector3(0.62, BOX.floorY + 0.5, -2.55);
    this.body = {
      g: r,
      ext: a,
      M: new Matrix4(),
      Minv: new Matrix4(),
      v: new Vector3((l.x - t.x) / s, (l.y - t.y) / s + (o * s) / 2, (l.z - t.z) / s),
      w: new Vector3(0, 0.5, 0.25),
      G: o,
      t: 0,
      Ii: new Vector3(1 / n(a[1], a[2]), 1 / n(a[0], a[2]), 1 / n(a[0], a[1])),
      hits: 0,
      still: 0,
    };
    this.pts = [];
    for (let h of [-1, 0, 1]) {
      for (let c of [-1, 1]) {
        for (let d of [-1, 0, 1]) {
          if (h || d) {
            this.pts.push(new Vector3(h * a[0], c * a[1], d * a[2]));
          }
        }
      }
    }
    this.exp.app.sound.whoosh(0.7);
    this.exp.event('lidOff');
  }
  stepBody(e) {
    const t = this.body;
    if (t.asleep) {
      return;
    }
    const i = this.exp.pile;
    const r = this.exp.phys;
    const a = 5;
    const n = e / a;
    const s = t.g.position;
    const o = t.g.quaternion;
    const l = new Vector3();
    const h = new Vector3();
    const c = new Vector3();
    const d = new Vector3();
    const u = new Vector3();
    const p = [0, 0, 0];
    const v = new Quaternion();
    const f = new Quaternion();
    const g = {
      M: r.M,
      Minv: r.Minv,
      ext: [BOX.W / 2, BOX.H / 2, BOX.D / 2],
    };
    const m = (b) => b.applyQuaternion(f.copy(o).invert()).multiply(t.Ii).applyQuaternion(o);
    const w = (b, T, S, M, E, x) => {
      c.set(b, T, S);
      const _ = h.copy(t.w).cross(l).add(t.v);
      const A = _.dot(c);
      const L = m(d.copy(l).cross(c)).cross(l);
      const D = 1 + L.dot(c);
      s.addScaledVector(c, M * 0.5);
      if (A >= 0) {
        return 0;
      }
      const k = (-(1 + (A < -0.7 ? E : 0)) * A) / D;
      u.copy(c).multiplyScalar(k);
      const N = _.addScaledVector(c, -A);
      const U = N.length();
      if (U > 1e-4) {
        u.addScaledVector(N, -Math.min(x * k, U * 0.45) / U);
      }
      t.v.add(u);
      t.w.add(m(d.copy(l).cross(u)));
      return -A;
    };
    let y = 0;
    for (let b = 0; b < a; b++) {
      t.t += n;
      t.v.y -= t.G * n;
      if (t.t > 0.2 && !t.hits) {
        t.w.x += (-4.1 - t.w.x) * Math.min(1, n * 7);
      }
      s.addScaledVector(t.v, n);
      const T = t.w.length();
      if (T > 1e-5) {
        o.premultiply(v.setFromAxisAngle(d.copy(t.w).divideScalar(T), T * n)).normalize();
      }
      for (let S of this.pts) {
        l.copy(S).applyQuaternion(o);
        const M = s.x + l.x;
        const E = s.y + l.y;
        const x = s.z + l.z;
        if (E < BOX.floorY + 0.15) {
          const _ = BOX.floorY + 0.004 + i.under(M, x, 0.03, 1e9);
          if (E < _) {
            const A = w(0, 1, 0, _ - E, 0.24, 0.5);
            if (A) {
              t.hits = 1;
              y = Math.max(y, A);
            }
          }
        }
        p[0] = M;
        p[1] = E;
        p[2] = x;
        if (t.t > 0.12 && resolvePointInBox(p, 0, g, 0.004)) {
          const _ = p[0] - M;
          const A = p[1] - E;
          const L = p[2] - x;
          const D = Math.hypot(_, A, L) || 1;
          w(_ / D, A / D, L / D, D, 0.1, 0.2);
        }
      }
      if (t.hits) {
        t.w.multiplyScalar(Math.exp(-1.6 * n));
      }
    }
    t.g.updateMatrixWorld(true);
    t.M.copy(t.g.matrixWorld);
    t.Minv.copy(t.M).invert();
    if (y > 0.6) {
      const b = this.exp.app.sound;
      const T = performance.now();
      if (T - (t.last || 0) > 90) {
        t.last = T;
        b.cardboard(clamp(y * 0.22, 0.2, 1));
        vibrate(8);
      }
    }
    if (!r.lid && t.hits) {
      r.lid = t;
    }
    t.still = t.v.length() < 0.12 && t.w.length() < 0.15 ? t.still + e : 0;
    if (t.hits && (t.still > 0.4 || (t.rt = (t.rt || 0) + e) > 3.2)) {
      t.asleep = true;
      this.state = 'off';
    }
  }
  autoStep(e) {
    return this.state !== 'closed'
      ? true
      : (this.grab ||
          ((this.grab = {
            sy: 0,
            sx: 0,
            wpp: 1,
            raw: 0,
            dx: 0,
          }),
          (this.autoT = 0)),
        (this.autoT += e),
        (this.grab.raw = this.autoT < 0.6 ? this.autoT * 0.3 : 0.18 + (this.autoT - 0.6) * 1.2),
        this.grab.raw > 0.75 ? ((this.grab = null), this.flyOff(), true) : false);
  }
  hint() {
    const e = this.exp.gift.matrixWorld;
    const t = new Vector3(0, BOX_HEIGHT / 2, 0.4).applyMatrix4(e);
    return {
      from: t,
      to: t.clone().add(new Vector3(0, 0.8, 0)),
      text: tr('hint.lid'),
    };
  }
};

/** A crinkled strip of shredded paper, about 0.26 long. */
function shredGeometry(bends, curl) {
  const position = [];
  const index = [];
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = i / (n - 1);
    const x = (a - 0.5) * 0.26;
    const y = Math.sin(a * Math.PI * bends) * 0.017;
    const z = Math.sin(a * Math.PI * curl) * 0.034;
    const twist = a * 2.2 - 0.6;
    const [dy, dz] = [Math.sin(twist) * 0.009, Math.cos(twist) * 0.009];
    position.push(x, y + dy, z + dz, x, y - dy, z - dz);
    if (i < n - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Scatters strips so that every vertex stays inside the walls and below the heap. */
function shredMesh(geometry, material, count, colors) {
  const mesh = new InstancedMesh(geometry, material, count);
  const wall = TISSUE_WIDTH / 2 - 0.006;
  const vertices = geometry.attributes.position;
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const color = new Color();
  const at = new Vector3();
  const p = new Vector3();
  const spread = (k) => (Math.random() - 0.5) * k;
  for (let i = 0; i < count; i++) {
    const size = 0.75 + Math.random() * 0.6;
    turn.setFromEuler(new Euler(spread(1), Math.random() * Math.PI * 2, spread(0.9)));
    at.set(spread(TISSUE_WIDTH), 0, spread(TISSUE_DEPTH));
    // Push it off the walls first, then sink it until nothing sticks out of the heap.
    const points = [];
    let [minX, maxX, minZ, maxZ] = [0, 0, 0, 0];
    for (let v = 0; v < vertices.count; v++) {
      p.fromBufferAttribute(vertices, v).multiplyScalar(size).applyQuaternion(turn);
      points.push(p.clone());
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    at.x = clamp(at.x, -wall - minX, wall - maxX);
    at.z = clamp(at.z, -wall - minZ, wall - maxZ);
    at.y = Math.min(...points.map((q) => heapAt(at.x + q.x, at.z + q.z) - q.y));
    at.y += TISSUE_Y - Math.random() ** 2 * 0.09;
    matrix.compose(at, turn, new Vector3(size, size, size));
    mesh.setMatrixAt(i, matrix);
    color.set(colors[i % colors.length]).multiplyScalar(0.86 + Math.random() * 0.14);
    mesh.setColorAt(i, color);
  }
  mesh.receiveShadow = true;
  return mesh;
}

export const BoxInside = class {
  constructor(e) {
    this.exp = e;
    const t = e.style;
    this.group = new Group();
    e.gift.add(this.group);
    const i = new Mesh(
      new PlaneGeometry(TISSUE_WIDTH, TISSUE_DEPTH),
      new MeshStandardMaterial({
        color: new Color(t.shreds[1]).multiplyScalar(0.7),
        roughness: 1,
      }),
    );
    i.rotation.x = -Math.PI / 2;
    i.position.y = TISSUE_Y - 0.05;
    i.receiveShadow = true;
    this.group.add(i);
    const material = new MeshStandardMaterial({ roughness: 0.8, side: DoubleSide });
    const count = e.quality.low ? 450 : 900;
    for (const [bends, curl] of [
      [7, 1.4],
      [9, 2.3],
    ]) {
      const shreds = shredMesh(shredGeometry(bends, curl), material, count, t.shreds);
      shreds.castShadow = !e.quality.low;
      this.group.add(shreds);
    }
    const l = new CanvasTexture(paperBumpCanvas());
    l.wrapS = l.wrapT = RepeatWrapping;
    l.repeat.set(3, 3);
    this.tissueMat = new MeshStandardMaterial({
      color: t.tissue,
      roughness: 0.78,
      transparent: true,
      opacity: 0.86,
      side: DoubleSide,
      bumpMap: l,
      bumpScale: 5,
    });
    this.sheets = [-1, 1].map((h, c) => this.makeSheet(h, c));
    this.catcher = new Mesh(
      new PlaneGeometry(TISSUE_WIDTH + 0.2, TISSUE_DEPTH + 0.2),
      new MeshBasicMaterial({
        visible: false,
      }),
    );
    this.catcher.rotation.x = -Math.PI / 2;
    this.catcher.position.y = RIM_Y - 0.15;
    this.group.add(this.catcher);
    this.updateSheets();
  }
  makeSheet(e, t) {
    const i = new PlaneGeometry(1, 1, 17, 11);
    const r = new Float32Array(216);
    for (let n = 0; n < r.length; n++) {
      r[n] = Math.random() - 0.5;
    }
    const a = new Mesh(i, this.tissueMat);
    a.castShadow = true;
    a.receiveShadow = true;
    a.frustumCulled = false;
    this.group.add(a);
    return {
      sgn: e,
      i: t,
      geo: i,
      mesh: a,
      nu: 18,
      nz: 12,
      noise: r,
      o: 0,
      target: null,
      grab: null,
      len: TISSUE_WIDTH * 0.6,
    };
  }
  updateSheets() {
    for (let e of this.sheets) {
      const { geo: t, nu: i, nz: r, noise: a, sgn: n } = e;
      const s = t.attributes.position.array;
      const o = smoothstep(clamp(e.o, 0, 1));
      const l = n * (TISSUE_WIDTH / 2 + BOARD * 0.5);
      const h = RIM_Y + 0.006 + (e.i ? 0.006 : 0);
      const c = [];
      let d = 0;
      let u = 0;
      const p = e.len / (i - 1);
      for (let v = 0; v < i; v++) {
        const f = v * p;
        const g = f < BOARD ? 0 : lerp(-1.25, -0.04, smoothstep(clamp((f - BOARD - 0.05) / 0.22, 0, 1)));
        const m = lerp(1.45, 3.95, smoothstep(clamp(f / 0.42, 0, 1)));
        const w = lerp(g, m, o) + Math.sin(f * 9 + e.i) * 0.04 * (1 - o);
        c.push([d, u]);
        d += Math.cos(w) * p;
        u += Math.sin(w) * p;
        if (o < 0.3) {
          // Lie on top of the filling, never through it.
          const heap = Math.max(heapAt(TISSUE_WIDTH / 2 - d, 0), heapAt(0, TISSUE_DEPTH / 2));
          u = Math.max(u, TISSUE_Y + heap + 0.045 - h + (e.i ? 0.012 : 0));
        }
      }
      for (let v = 0; v < r; v++) {
        const f = v / (r - 1);
        const g = (f - 0.5) * TISSUE_DEPTH * 1.02;
        for (let m = 0; m < i; m++) {
          const w = (v * i + m) * 3;
          const [y, b] = c[m];
          const T = a[v * i + m] * 0.03 * (m / i + 0.35) + Math.sin(f * 23 + m * 1.7) * 0.008;
          const S = Math.sin(f * 9 + m * 0.5 + e.i * 2) * 0.03 * (m / i) + Math.sin(f * 3.1 + e.i) * 0.02;
          s[w] = l + -n * y + T * 0.5;
          s[w + 1] = h + b + T + S;
          s[w + 2] = g + a[(v * i + m + 7) % a.length] * 0.01;
        }
      }
      t.attributes.position.needsUpdate = true;
      t.computeVertexNormals();
      t.computeBoundingSphere();
      t.computeBoundingBox();
    }
  }
  allOpen() {
    return this.sheets.every((e) => e.o >= 0.98);
  }
  pick(e, t) {
    if (this.allOpen()) {
      return null;
    }
    const i = this.exp.app.raycast(e, t, [
      ...this.sheets.filter((r) => r.o < 0.98).map((r) => r.mesh),
      this.catcher,
    ]);
    return i
      ? {
          type: 'tissue',
          point: i.point.clone(),
          dist: 0,
          prio: 3,
        }
      : null;
  }
  sheetDir(e) {
    const t = this.exp.app;
    const i = this.exp.gift.matrixWorld;
    const r = t.toScreen(new Vector3(0, RIM_Y, 0).applyMatrix4(i));
    const a = t.toScreen(new Vector3((e.sgn * TISSUE_WIDTH) / 2, RIM_Y, 0).applyMatrix4(i));
    const n = new Vector2(a.x - r.x, a.y - r.y);
    const s = Math.max(60, n.length());
    return {
      dir: n.normalize(),
      lenPx: s,
    };
  }
  begin(e, t, i) {
    this.pending = {
      sx: t,
      sy: i,
    };
    this.active = null;
    this.exp.app.sound.soft(0.4);
  }
  movePx(e, t) {
    if (this.pending && !this.active) {
      const l = e - this.pending.sx;
      const h = t - this.pending.sy;
      if (Math.hypot(l, h) < 8) {
        return;
      }
      let c = null;
      let d = -1 / 0;
      for (let v of this.sheets) {
        if (v.o >= 0.98) {
          continue;
        }
        const { dir: f } = this.sheetDir(v);
        const g = l * f.x + h * f.y;
        if (g > d) {
          d = g;
          c = v;
        }
      }
      if (!c) {
        return;
      }
      const { dir: u, lenPx: p } = this.sheetDir(c);
      c.grab = {
        sx: this.pending.sx,
        sy: this.pending.sy,
        o0: c.o,
        dir: u,
        lenPx: p,
      };
      c.target = null;
      this.active = c;
    }
    const i = this.active;
    if (!i || !i.grab) {
      return;
    }
    const r = i.grab;
    const a = (e - r.sx) * r.dir.x + (t - r.sy) * r.dir.y;
    const n = Math.max(0, r.sy - t) * 0.4;
    const s = clamp(r.o0 + (Math.max(a, 0) + n) / (r.lenPx * 1.5) - Math.max(0, -a) / (r.lenPx * 1.5), 0, 1);
    const o = Math.abs(s - i.o);
    i.o = s;
    this.exp.app.sound.scrub('crinkle', clamp(o * 30, 0, 1));
  }
  end() {
    const e = this.active;
    this.pending = null;
    if (e) {
      e.grab = null;
      this.active = null;
      this.exp.app.sound.stopScrub('crinkle');
      if (e.o > 0.55) {
        e.target = 1;
      } else {
        if (e.o < 0.3) {
          e.target = 0;
        } else {
          e.target = null;
        }
      }
    }
  }
  frame(e) {
    let t = false;
    for (let i of this.sheets) {
      if (i.target !== null && i.target !== undefined && !i.grab) {
        const r = i.o;
        i.o += (i.target - i.o) * Math.min(1, e * 6);
        if (Math.abs(i.o - i.target) < 0.003) {
          i.o = i.target;
          i.target = null;
          if (i.o === 1) {
            this.exp.app.sound.soft(0.3);
          }
        }
        if (r !== i.o) {
          t = true;
        }
      }
      if (i.grab) {
        t = true;
      }
    }
    if (t || !this._init) {
      this._init = true;
      this.updateSheets();
    }
    if (this.allOpen() && !this.openedEvent) {
      this.openedEvent = true;
      this.exp.event('tissueOpen');
    }
    if (this.exp.app.sound && !this.active) {
      this.exp.app.sound.stopScrub('crinkle');
    }
  }
  autoStep(e) {
    const t = this.sheets.find((i) => i.o < 0.98);
    return t
      ? ((t.o = Math.min(1, t.o + e * 1.6)),
        this.exp.app.sound.scrub('crinkle', 0.6),
        this.updateSheets(),
        false)
      : true;
  }
  hint() {
    const e = this.sheets.find((a) => a.o < 0.98);
    if (!e) {
      return null;
    }
    const t = this.exp.gift.matrixWorld;
    const i = new Vector3(-e.sgn * 0.1, TISSUE_Y + 0.1, 0.1).applyMatrix4(t);
    const r = new Vector3(e.sgn * TISSUE_WIDTH * 0.55, RIM_Y + 0.1, 0.1).applyMatrix4(t);
    return {
      from: i,
      to: r,
      text: tr('hint.tissue'),
    };
  }
};
