/** Celebration effects and particles. */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { prefersReducedMotion } from '../core/device.js';
import { clamp } from '../core/math.js';
import { createCanvas } from '../design/canvas.js';
import { BOX } from './box.js';
import { RibbonStrip, Rope, resolvePointInBox } from './physics.js';

export const EFFECTS = [
  {
    id: 'confetti',
  },
  {
    id: 'petals',
  },
  {
    id: 'stardust',
  },
  {
    id: 'streamers',
  },
];

export const EFFECT_IDS = EFFECTS.map((e) => e.id);

const tmpQuat = new Quaternion();

const tmpMatrix = new Matrix4();

const tmpPos = new Vector3();

const tmpScale = new Vector3();

const EFFECT_PALETTES = {
  petals: {
    atelier: ['#f3e3d3', '#e8b4b1', '#c2364a', '#f7efe6', '#d98c8c'],
    nordic: ['#7d9a72', '#a9bf9c', '#5d7a55', '#c7d3b8', '#b98d5f'],
    midnight: ['#dfe4f0', '#aeb9d6', '#f5f6fb', '#8a96bb', '#e9d9a6'],
    candy: ['#f6b9bf', '#d3263a', '#fbe1e3', '#ff8fa0', '#fff7f2'],
  },
  stardust: {
    atelier: ['#e2bf6e', '#f4dc9c', '#fff6dc', '#d4a84f'],
    nordic: ['#f1e3bd', '#fffaf0', '#cfe0c2', '#e2c48f'],
    midnight: ['#ffffff', '#dfe6ff', '#f3d88a', '#a9b8ff'],
    candy: ['#ff7f8e', '#ffe0e4', '#ffffff', '#ffd36e'],
  },
};

function glowTexture() {
  if (glowTexture.t) {
    return glowTexture.t;
  }
  const e = createCanvas(64, 64);
  const t = e.getContext('2d');
  const i = t.createRadialGradient(32, 32, 0, 32, 32, 32);
  i.addColorStop(0, 'rgba(255,255,255,1)');
  i.addColorStop(0.25, 'rgba(255,255,255,0.75)');
  i.addColorStop(1, 'rgba(255,255,255,0)');
  t.fillStyle = i;
  t.fillRect(0, 0, 64, 64);
  t.globalAlpha = 0.8;
  t.fillStyle = '#fff';
  t.beginPath();
  t.moveTo(32, 0);
  t.lineTo(34, 30);
  t.lineTo(64, 32);
  t.lineTo(34, 34);
  t.lineTo(32, 64);
  t.lineTo(30, 34);
  t.lineTo(0, 32);
  t.lineTo(30, 30);
  t.closePath();
  t.fill();
  return (glowTexture.t = new CanvasTexture(e));
}

function petalGeometry(e) {
  const t = new Shape();
  const i = e ? 0.022 : 0.04;
  const r = e ? 0.085 : 0.07;
  t.moveTo(0, -r / 2);
  t.bezierCurveTo(i, -r * 0.35, i * 1.1, r * 0.2, 0, r / 2);
  t.bezierCurveTo(-i * 1.1, r * 0.2, -i, -r * 0.35, 0, -r / 2);
  const a = new ShapeGeometry(t, 8);
  const n = a.attributes.position;
  for (let s = 0; s < n.count; s++) {
    const o = n.getX(s);
    const l = n.getY(s);
    n.setZ(s, -(o * o) * 14 + l * l * 3);
  }
  a.computeVertexNormals();
  return a;
}

const ConfettiBurst = class {
  constructor(e, t, i, r) {
    this.fx = e;
    const a = new PlaneGeometry(0.06, 0.035);
    const n = new MeshStandardMaterial({
      side: DoubleSide,
      roughness: 0.55,
      metalness: 0.2,
    });
    const s = (this.mesh = new InstancedMesh(a, n, r));
    s.frustumCulled = false;
    this.parts = [];
    const o = new Color();
    for (let l = 0; l < r; l++) {
      const h = (Math.random() - 0.5) * Math.PI * 1.3;
      const c = 2.2 + Math.random() * 3.2;
      const d = t.up
        .clone()
        .multiplyScalar(Math.cos(h))
        .addScaledVector(t.right, Math.sin(h))
        .multiplyScalar(c);
      d.y += 0.6;
      this.parts.push({
        p: t.origin
          .clone()
          .addScaledVector(t.right, (Math.random() - 0.5) * 0.6)
          .addScaledVector(t.back, 0.15)
          .addScaledVector(t.up, -0.2),
        v: d,
        q: new Quaternion().setFromEuler(new Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)),
        axis: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        spin: 6 + Math.random() * 12,
        phase: Math.random() * 6,
        s: 0.6 + Math.random() * 0.8,
      });
      s.setColorAt(l, o.set(i[l % i.length]));
    }
    e.exp.world.add(s);
    this.t = 0;
  }
  update(e) {
    this.t += e;
    for (let t = 0; t < this.parts.length; t++) {
      const i = this.parts[t];
      i.v.y -= 3.4 * e;
      i.v.multiplyScalar(Math.exp(-1.6 * e));
      i.p.addScaledVector(i.v, e);
      i.p.x += Math.sin(this.t * 3 + i.phase) * 0.25 * e;
      tmpQuat.setFromAxisAngle(i.axis, i.spin * e);
      i.q.premultiply(tmpQuat);
      this.mesh.setMatrixAt(t, tmpMatrix.compose(i.p, i.q, tmpPos.setScalar(i.s)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    return this.t < 9;
  }
  dispose() {
    if (this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
};

const PetalFall = class {
  constructor(e, t, i, r, a) {
    this.fx = e;
    this.at = t;
    const n = new MeshStandardMaterial({
      side: DoubleSide,
      roughness: 0.62,
    });
    const s = (this.mesh = new InstancedMesh(petalGeometry(a), n, r));
    s.frustumCulled = false;
    const o = new Color();
    this.parts = [];
    for (let l = 0; l < r; l++) {
      const h = l < r * 0.35;
      const c = {
        delay: h ? 0 : Math.random() * 2.4,
        alive: false,
      };
      if (h) {
        const d = Math.random() * Math.PI * 2;
        c.p = t.origin.clone().addScaledVector(t.back, 0.12);
        c.v = t.right
          .clone()
          .multiplyScalar(Math.cos(d) * (1 + Math.random() * 1.3))
          .addScaledVector(t.up, Math.abs(Math.sin(d)) * 1.6 + 0.4);
      } else {
        c.p = t.origin
          .clone()
          .addScaledVector(t.right, (Math.random() - 0.5) * t.w * 2.4)
          .addScaledVector(t.up, t.h * (0.75 + Math.random() * 0.35))
          .addScaledVector(t.back, (Math.random() - 0.6) * 0.5);
        c.v = new Vector3(0, -0.2, 0);
      }
      c.q = new Quaternion().setFromEuler(new Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
      c.axis = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      c.spin = 1.5 + Math.random() * 3;
      c.phase = Math.random() * 6;
      c.s = 0.8 + Math.random() * 0.6;
      c.sway = 0.25 + Math.random() * 0.35;
      this.parts.push(c);
      s.setColorAt(l, o.set(i[l % i.length]));
      s.setMatrixAt(l, tmpMatrix.makeScale(0, 0, 0));
    }
    e.exp.world.add(s);
    this.t = 0;
  }
  update(e) {
    this.t += e;
    for (let t = 0; t < this.parts.length; t++) {
      const i = this.parts[t];
      if (this.t < i.delay) {
        continue;
      }
      i.v.y -= 2.2 * e;
      i.v.multiplyScalar(Math.exp(-2.4 * e));
      if (i.v.y < -0.42) {
        i.v.y = -0.42;
      }
      const r = Math.sin((this.t - i.delay) * 2.1 + i.phase) * i.sway;
      i.p.addScaledVector(i.v, e).addScaledVector(this.at.right, r * e);
      tmpQuat.setFromAxisAngle(i.axis, i.spin * e * (0.6 + (0.4 * Math.abs(r)) / i.sway));
      i.q.premultiply(tmpQuat);
      const a = Math.min(1, (this.t - i.delay) * 4);
      this.mesh.setMatrixAt(t, tmpMatrix.compose(i.p, i.q, tmpPos.setScalar(i.s * a)));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    return this.t < 11;
  }
  dispose() {
    if (this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
};

const StardustSwirl = class {
  constructor(e, t, i, r, a) {
    this.fx = e;
    this.at = t;
    const n = new BufferGeometry();
    this.pos = new Float32Array(r * 3);
    this.col = new Float32Array(r * 3);
    this.alpha = new Float32Array(r);
    this.size = new Float32Array(r);
    n.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    n.setAttribute('color', new BufferAttribute(this.col, 3));
    n.setAttribute('alpha', new BufferAttribute(this.alpha, 1).setUsage(DynamicDrawUsage));
    n.setAttribute('size', new BufferAttribute(this.size, 1).setUsage(DynamicDrawUsage));
    const s = new ShaderMaterial({
      uniforms: {
        map: {
          value: glowTexture(),
        },
        scale: {
          value: e.exp.app.height * e.exp.app.quality.dpr * 0.5,
        },
      },
      vertexShader: `attribute float alpha; attribute float size; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale;
        void main() { vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying float vA; varying vec3 vC;
        void main() { vec4 t = texture2D(map, gl_PointCoord); float a = t.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * (0.85 + 0.6 * t.r), a); }`,
      transparent: true,
      depthWrite: false,
      blending: a ? AdditiveBlending : NormalBlending,
    });
    this.points = new Points(n, s);
    this.points.frustumCulled = false;
    this.points.renderOrder = 21;
    const o = new Color();
    this.parts = [];
    for (let l = 0; l < r; l++) {
      const h = Math.random() * Math.PI * 2;
      const c = 0.05 + Math.random() * 0.15;
      this.parts.push({
        a: h,
        r: c,
        dr: 0.55 + Math.random() * 0.9,
        da: 1.2 + Math.random() * 1.6,
        lift: 0.05 + Math.random() * 0.25,
        depth: (Math.random() - 0.5) * 0.5,
        delay: Math.random() * 0.6,
        tw: 4 + Math.random() * 10,
        ph: Math.random() * 6,
        life: 3.8 + Math.random() * 2.6,
        sz: (Math.random() < 0.12 ? 0.07 : 0.03) + Math.random() * 0.025,
      });
      o.set(i[l % i.length]);
      this.col.set([o.r, o.g, o.b], l * 3);
    }
    e.exp.world.add(this.points);
    this.t = 0;
  }
  update(e) {
    this.t += e;
    const t = this.at;
    const i = t.origin;
    for (let a = 0; a < this.parts.length; a++) {
      const n = this.parts[a];
      const s = a * 3;
      const o = this.t - n.delay;
      if (o < 0) {
        this.alpha[a] = 0;
        this.pos.set([i.x, i.y, i.z], s);
        continue;
      }
      const l = n.r + n.dr * (1 - Math.exp(-o * 1.3)) * Math.max(t.w, t.h) * 0.75;
      const h = n.a + n.da * o * Math.exp(-o * 0.25);
      const c = Math.cos(h) * l;
      const d = Math.sin(h) * l * 1.15 + n.lift * o * o * 0.35;
      tmpScale
        .copy(i)
        .addScaledVector(t.right, c)
        .addScaledVector(t.up, d)
        .addScaledVector(t.back, 0.06 + n.depth * Math.min(1, o));
      this.pos[s] = tmpScale.x;
      this.pos[s + 1] = tmpScale.y;
      this.pos[s + 2] = tmpScale.z;
      const u = Math.min(1, o * 3) * Math.max(0, 1 - o / n.life);
      const p = 0.35 + 0.65 * Math.abs(Math.sin(o * n.tw + n.ph));
      this.alpha[a] = u * p;
      this.size[a] = n.sz * (0.7 + 0.5 * p);
    }
    const r = this.points.geometry;
    r.attributes.position.needsUpdate = true;
    r.attributes.alpha.needsUpdate = true;
    r.attributes.size.needsUpdate = true;
    return this.t < 7.5;
  }
  dispose() {
    if (this.points.parent) {
      this.points.parent.remove(this.points);
    }
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
};

const StreamerCannon = class {
  constructor(e, t, i, r) {
    this.fx = e;
    this.at = t;
    this.items = [];
    for (let a = 0; a < r; a++) {
      const n = a % 2 ? 1 : -1;
      const s = 22;
      const o = new Rope(s, {
        thick: 0.004,
        damping: 0.978,
        gravity: 2.2,
        collideBox: false,
        floorY: -40,
        iterations: 4,
        bendMin: 0.6,
        bendK: 0.2,
        flutter: 1.6,
      });
      o.rest.fill((0.03 + Math.random() * 0.015) * t.h);
      const l = t.origin
        .clone()
        .addScaledVector(t.right, n * t.w * 0.42)
        .addScaledVector(t.up, -t.h * 0.45)
        .addScaledVector(t.back, 0.12);
      const h = (0.15 + Math.random() * 0.6) * n;
      const c = t.up
        .clone()
        .multiplyScalar(Math.cos(h))
        .addScaledVector(t.right, Math.sin(h))
        .addScaledVector(t.back, (Math.random() - 0.5) * 0.4)
        .normalize();
      const d = (2 + Math.random() * 1.1) * t.h;
      for (let v = 0; v < s; v++) {
        const f = l.clone().addScaledVector(c, -v * 0.012);
        o.setPoint(v, f.x, f.y, f.z);
        const g = (d * (1 - (v / s) * 0.55)) / 60;
        o.prev[v * 3] -= c.x * g;
        o.prev[v * 3 + 1] -= c.y * g;
        o.prev[v * 3 + 2] -= c.z * g;
        o.nrm.set([t.back.x, t.back.y, t.back.z], v * 3);
      }
      const u = new MeshStandardMaterial({
        color: i[a % i.length],
        roughness: 0.45,
        metalness: 0.15,
        side: DoubleSide,
      });
      const p = new RibbonStrip(s, u, {
        dome: 0,
        subdiv: 3,
      });
      p.mesh.frustumCulled = false;
      e.exp.world.add(p.mesh);
      this.items.push({
        rope: o,
        strip: p,
        mat: u,
        curl: 0.022 + Math.random() * 0.014,
        freq: 1.3 + Math.random() * 0.6,
        ph: Math.random() * 6,
        P: new Float32Array(s * 3),
        N: new Float32Array(s * 3),
      });
    }
    this.t = 0;
    this.ctx = e.exp.phys;
  }
  update(e) {
    this.t += e;
    for (let t of this.items) {
      const i = t.rope;
      i.step(e * 0.5, this.ctx);
      i.step(e * 0.5, this.ctx);
      i.updateNormals();
      const r = i.n;
      const a = i.pos;
      const n = i.nrm;
      for (let s = 0; s < r; s++) {
        const o = s * 3;
        const l = Math.max(0, s - 1) * 3;
        const h = Math.min(r - 1, s + 1) * 3;
        let c = a[h] - a[l];
        let d = a[h + 1] - a[l + 1];
        let u = a[h + 2] - a[l + 2];
        const p = Math.hypot(c, d, u) || 1;
        c /= p;
        d /= p;
        u /= p;
        const v = n[o];
        const f = n[o + 1];
        const g = n[o + 2];
        const m = d * g - u * f;
        const w = u * v - c * g;
        const y = c * f - d * v;
        const b = s * t.freq + t.ph + this.t * 0.6;
        const T = Math.cos(b);
        const S = Math.sin(b);
        t.P[o] = a[o] + (v * T + m * S) * t.curl;
        t.P[o + 1] = a[o + 1] + (f * T + w * S) * t.curl;
        t.P[o + 2] = a[o + 2] + (g * T + y * S) * t.curl;
        t.N[o] = v * T + m * S;
        t.N[o + 1] = f * T + w * S;
        t.N[o + 2] = g * T + y * S;
      }
      t.strip.update(t.P, t.N, r, 0.026);
    }
    return this.t < 8;
  }
  dispose() {
    for (let e of this.items) {
      if (e.strip.mesh.parent) {
        e.strip.mesh.parent.remove(e.strip.mesh);
      }
      e.strip.geometry.dispose();
      e.mat.dispose();
    }
  }
};

function launchEffect(e, t, i) {
  const r = e.exp;
  const a = r.style;
  const n = r.quality.low;
  const s = prefersReducedMotion();
  const o = s ? 0.35 : n ? 0.65 : 1;
  const l = r.app.sound;
  switch (t) {
    case 'petals':
      l.whoosh(0.35);
      return new PetalFall(e, i, EFFECT_PALETTES.petals[a.id], Math.round(90 * o), a.id === 'nordic');
    case 'stardust':
      l.shimmer();
      return new StardustSwirl(
        e,
        i,
        EFFECT_PALETTES.stardust[a.id],
        Math.round(520 * o),
        a.id === 'midnight',
      );
    case 'streamers':
      l.popper();
      return new StreamerCannon(
        e,
        i,
        a.confetti.filter((h) => h.toLowerCase() !== '#ffffff'),
        Math.max(6, Math.round(18 * o)),
      );
    default:
      return new ConfettiBurst(e, i, a.confetti, Math.round((n ? 110 : 190) * (s ? 0.35 : 1)));
  }
}

const fxQuat = new Quaternion();

const fxVec = new Vector3();

export const UP = new Vector3(0, 1, 0);

export const EffectsLayer = class ys {
  constructor(t) {
    this.exp = t;
    this.items = [];
    this.confetti = null;
    this.effects = [];
    this.sparkles = [];
  }
  debris(t, i, r, a = {}) {
    this.items.push({
      mesh: t,
      vel: i.clone(),
      ang: r.clone(),
      flutter: a.flutter || 0,
      fade: a.fade ?? 4,
      t: 0,
      landed: 0,
      phase: Math.random() * 6,
      floor: a.floor ?? BOX.floorY + 0.004,
      onGone: a.onGone,
      faceUp: !!a.faceUp,
      rad: a.rad || 0,
      onLand: a.onLand,
    });
  }
  update(t) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const r = this.items[i];
      const a = r.mesh;
      if (r.still) {
        continue;
      }
      r.t += t;
      if (r.landed && r.rad && !r.fade && r.t - r.landed > 1.4) {
        r.still = 1;
      }
      const n = fxVec.set(0, 0, 1).applyQuaternion(a.quaternion);
      const s = Math.sqrt(Math.max(0, 1 - n.y * n.y));
      let o = r.rad * s;
      if (r.landed) {
        const l = n.y >= 0 || r.faceUp ? UP : UP.clone().negate();
        fxQuat.setFromUnitVectors(n, l);
        r.fall = Math.min(14, (r.fall || 1.2) + t * 34);
        a.quaternion.premultiply(new Quaternion().slerp(fxQuat, Math.min(1, t * r.fall)));
        n.set(0, 0, 1).applyQuaternion(a.quaternion);
        o = r.rad * Math.sqrt(Math.max(0, 1 - n.y * n.y));
        if (r.rad) {
          r.vel.multiplyScalar(Math.exp(-7 * t));
          a.position.x += r.vel.x * t;
          a.position.z += r.vel.z * t;
          const h =
            BOX.floorY + 0.007 + this.exp.pile.under(a.position.x, a.position.z, r.rad, r.tok.rank, r.tok);
          r.base = r.base === undefined ? h : r.base + clamp(h - r.base, -t, t);
          a.position.y = r.base + o;
          if (!r.claimed && r.t - r.landed > 0.05) {
            r.claimed = 1;
            this.exp.pile.claim(r.tok, a.position.x, a.position.z, r.rad * 1.05);
          }
        }
        if (r.fade > 0 && r.t - r.landed > r.fade) {
          const h = 1 - (r.t - r.landed - r.fade) / 0.8;
          a.traverse((c) => {
            if (c.material) {
              c.material.transparent = true;
              c.material.opacity = Math.max(0, h);
              c.material.depthWrite = h > 0.5;
            }
          });
          if (h <= 0) {
            if (a.parent) {
              a.parent.remove(a);
            }
            this.items.splice(i, 1);
            if (r.onGone) {
              r.onGone();
            }
          }
        }
      } else {
        r.vel.y -= 14 * t * (r.flutter ? 0.75 : 1);
        if (r.flutter) {
          const c = r.vel.dot(n) * (1 - Math.exp(-4.5 * t));
          r.vel.addScaledVector(n, -c);
          r.ang.x += Math.sin(r.t * 7 + r.phase) * 22 * t;
          r.ang.z += Math.cos(r.t * 6 + r.phase) * 22 * t;
          r.vel.multiplyScalar(Math.exp(-0.5 * t));
        } else {
          r.vel.multiplyScalar(Math.exp(-0.4 * t));
        }
        a.position.addScaledVector(r.vel, t);
        const l = r.ang.length();
        if (l > 1e-4) {
          fxQuat.setFromAxisAngle(fxVec.copy(r.ang).divideScalar(l), l * t);
          a.quaternion.premultiply(fxQuat);
        }
        r.ang.multiplyScalar(Math.exp(-0.9 * t));
        if (r.rad) {
          const c = this.exp.phys;
          const d = [a.position.x, a.position.y, a.position.z];
          if (resolvePointInBox(d, 0, c, 0.02 + o * 0.5)) {
            a.position.fromArray(d);
          }
        }
        const h = r.rad
          ? BOX.floorY + 0.007 + this.exp.pile.under(a.position.x, a.position.z, r.rad * 0.7, 1e9) + o
          : r.floor;
        if (a.position.y <= h) {
          a.position.y = h;
          if (r.rad && !r.bounced && r.vel.y < -1) {
            r.bounced = 1;
            r.vel.y *= -0.22;
            r.ang.multiplyScalar(0.5);
            if (r.onLand) {
              r.onLand();
            }
          } else {
            r.landed = r.t;
            r.tok = {
              b: {},
              i: 0,
              rank: ++this.exp.pile.rank,
              th: 0.034,
              cells: [],
            };
            if (r.onLand && !r.bounced) {
              r.onLand();
            }
          }
        }
      }
    }
    if (this.confetti) {
      this.updateConfetti(t);
    }
    if (this.shv) {
      for (let i of this.shv) {
        if (i.t > 1.6) {
          i.m.visible = false;
          continue;
        }
        i.t += t;
        i.v.addScaledVector(i.up, -2.6 * t);
        i.m.position.addScaledVector(i.v, t);
        i.m.rotateX(i.r * t);
        i.m.rotateZ(i.r * 0.6 * t);
      }
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      if (!this.effects[i].update(t)) {
        this.effects[i].dispose();
        this.effects.splice(i, 1);
      }
    }
    for (let i of this.sparkles) {
      i.t += t;
      const r = i.t / i.life;
      const a = Math.max(0, Math.sin(Math.min(1, r) * Math.PI));
      i.sprite.scale.setScalar(i.size * a * (0.7 + 0.3 * Math.sin(i.t * 20 + i.phase)));
      i.sprite.material.opacity = a;
      if (r >= 1) {
        i.t = -Math.random() * 1.2;
        this.placeSparkle(i);
      }
      if (i.t < 0) {
        i.sprite.scale.setScalar(1e-4);
      }
    }
    if (this.sparkleEnd && performance.now() > this.sparkleEnd) {
      for (let i of this.sparkles) {
        if (i.sprite.parent) {
          i.sprite.parent.remove(i.sprite);
        }
      }
      this.sparkles = [];
      this.sparkleEnd = 0;
    }
  }
  shaving(t, i, r, a, n) {
    const s = this.shv || (this.shv = []);
    if (s.length < 46) {
      const h = new Mesh(
        new PlaneGeometry(0.012, 0.006),
        new MeshBasicMaterial({
          side: DoubleSide,
          color: r,
        }),
      );
      h.renderOrder = 22;
      this.exp.world.add(h);
      s.push({
        m: h,
        t: 9,
      });
    }
    const o = s.reduce((h, c) => (c.t > h.t ? c : h));
    const l = new Vector3(0, 1, 0).applyQuaternion(this.exp.app.camera.quaternion);
    o.t = 0;
    o.m.visible = true;
    o.m.position.copy(t.localToWorld(new Vector3(-(i.x - 0.5) * a, (i.y - 0.5) * n, -0.012)));
    o.up = l;
    o.v = new Vector3(Math.random() - 0.5, 0.3 + Math.random() * 0.5, 0)
      .applyQuaternion(this.exp.app.camera.quaternion)
      .multiplyScalar(0.5);
    o.r = Math.random() * 12;
  }
  celebrate(t, i) {
    this.effects.push(launchEffect(this, t, i));
  }
  clearEffects() {
    for (let t of this.effects) {
      t.dispose();
    }
    this.effects = [];
  }
  burst(t, i, r, a, n) {
    r = prefersReducedMotion() ? Math.floor(r * 0.35) : r;
    const s = new PlaneGeometry(0.06, 0.035);
    const o = new MeshStandardMaterial({
      side: DoubleSide,
      roughness: 0.55,
      metalness: 0.2,
    });
    const l = new InstancedMesh(s, o, r);
    l.frustumCulled = false;
    const h = [];
    const c = new Color();
    for (let d = 0; d < r; d++) {
      const u = (Math.random() - 0.5) * Math.PI * 1.3;
      const p = 2.2 + Math.random() * 3.2;
      const v = a.clone().multiplyScalar(Math.cos(u)).addScaledVector(n, Math.sin(u)).multiplyScalar(p);
      v.y += 0.6;
      h.push({
        p: t.clone().addScaledVector(n, (Math.random() - 0.5) * 0.6),
        v,
        q: new Quaternion().setFromEuler(new Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)),
        axis: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        spin: 6 + Math.random() * 12,
        phase: Math.random() * 6,
        s: 0.6 + Math.random() * 0.8,
      });
      c.set(i[d % i.length]);
      l.setColorAt(d, c);
    }
    this.exp.world.add(l);
    this.confetti = {
      mesh: l,
      parts: h,
      t: 0,
    };
  }
  updateConfetti(t) {
    const i = this.confetti;
    const r = new Matrix4();
    const a = new Vector3();
    i.t += t;
    for (let n = 0; n < i.parts.length; n++) {
      const s = i.parts[n];
      s.v.y -= 3.4 * t;
      s.v.multiplyScalar(Math.exp(-1.6 * t));
      s.p.addScaledVector(s.v, t);
      s.p.x += Math.sin(i.t * 3 + s.phase) * 0.25 * t;
      fxQuat.setFromAxisAngle(s.axis, s.spin * t);
      s.q.premultiply(fxQuat);
      a.setScalar(s.s);
      r.compose(s.p, s.q, a);
      i.mesh.setMatrixAt(n, r);
    }
    i.mesh.instanceMatrix.needsUpdate = true;
    if (i.t > 9) {
      i.mesh.parent.remove(i.mesh);
      i.mesh.geometry.dispose();
      i.mesh.material.dispose();
      this.confetti = null;
    }
  }
  placeSparkle(t) {
    const i = Math.random() * Math.PI * 2;
    const r = 1 + Math.random() * 0.25;
    const a = Math.cos(i) * t.spread.x * 0.5 * r;
    const n = Math.sin(i) * t.spread.y * 0.5 * r;
    t.sprite.position.copy(t.origin).addScaledVector(t.right, a).addScaledVector(t.up, n);
  }
  sparkle(t, i, r, a = 26, n = 4, s = new Vector3(0, 1, 0), o = new Vector3(1, 0, 0)) {
    if (!ys._tex) {
      const l = createCanvas(64, 64);
      const h = l.getContext('2d');
      const c = h.createRadialGradient(32, 32, 0, 32, 32, 32);
      c.addColorStop(0, 'rgba(255,255,255,1)');
      c.addColorStop(0.2, 'rgba(255,255,255,0.6)');
      c.addColorStop(1, 'rgba(255,255,255,0)');
      h.fillStyle = c;
      h.fillRect(0, 0, 64, 64);
      h.fillStyle = 'rgba(255,255,255,0.9)';
      h.fillRect(31, 2, 2, 60);
      h.fillRect(2, 31, 60, 2);
      ys._tex = new CanvasTexture(l);
    }
    for (let l = 0; l < a; l++) {
      const h = new SpriteMaterial({
        map: ys._tex,
        color: r,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });
      const c = new Sprite(h);
      c.renderOrder = 20;
      const d = {
        sprite: c,
        t: -Math.random() * 1.5,
        life: 0.6 + Math.random() * 0.7,
        size: 0.035 + Math.random() * 0.05,
        phase: Math.random() * 6,
        origin: t.clone(),
        spread: i,
        up: s,
        right: o,
      };
      this.placeSparkle(d);
      this.exp.world.add(c);
      this.sparkles.push(d);
    }
    this.sparkleEnd = performance.now() + n * 1e3;
  }
};
