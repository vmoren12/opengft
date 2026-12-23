/** Envelope, wax seal, card and scratch-off secret. */
import {
  BackSide,
  CanvasTexture,
  CylinderGeometry,
  Euler,
  FrontSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import { t as tr } from '../i18n/index.js';
import { prefersReducedMotion, vibrate } from '../core/device.js';
import { clamp, damp, easeInOutCubic, easeOutCubic, smoothstep } from '../core/math.js';
import { createCanvas } from '../design/canvas.js';
import {
  BACK_SCALE,
  cardBackCanvas,
  cardBackMaterial,
  cardColors,
  cardMaterial,
} from '../design/card-art.js';
import { textOf } from '../design/texts.js';
import {
  envelopeFlapCanvas,
  envelopeFrontCanvas,
  envelopeLinerCanvas,
  envelopeShadeCanvas,
  waxBumpCanvas,
} from '../design/wrap-art.js';
import { UP } from './effects.js';
import { TISSUE_Y } from './lid-and-tissue.js';

export const Envelope = class {
  constructor(e) {
    this.exp = e;
    const t = e.style;
    const i = e.data;
    this.EW = 0.84;
    this.EH = 1.18;
    this.FH = 0.5;
    this.CW = 0.76;
    this.CH = 1.064;
    const { EW: r, EH: a, FH: n, CW: s, CH: o } = this;
    const l = (this.group = new Group());
    const h = (S) => {
      const M = new CanvasTexture(S);
      M.colorSpace = SRGBColorSpace;
      M.anisotropy = 4;
      return M;
    };
    const c = (S, M, E) => {
      const x = new Mesh(new PlaneGeometry(S, M), E);
      x.castShadow = true;
      x.receiveShadow = true;
      return x;
    };
    this.backPanel = c(
      r,
      a,
      new MeshStandardMaterial({
        map: h(envelopeFrontCanvas(t, textOf(i, 'env'))),
        roughness: 0.92,
        envMapIntensity: 0.45,
        alphaTest: 0.5,
      }),
    );
    this.backPanel.position.z = 0.01;
    const d = c(
      r,
      a,
      new MeshStandardMaterial({
        color: t.envelope.color,
        roughness: 0.85,
      }),
    );
    d.position.z = -0.0125;
    d.rotation.y = Math.PI;
    l.add(this.backPanel, d);
    (() => {
      const S = c(
        r * 0.965,
        a * 0.97,
        new MeshStandardMaterial({
          map: h(envelopeLinerCanvas(t)),
          roughness: 0.9,
          envMapIntensity: 0.4,
        }),
      );
      S.position.set(0, a * 0.0135, -0.01);
      l.add(S);
      const M = (this.shade = new Mesh(
        new PlaneGeometry(r * 0.97, a),
        new MeshBasicMaterial({
          map: h(envelopeShadeCanvas()),
          transparent: true,
          depthWrite: false,
          color: 0,
        }),
      ));
      M.position.z = 0.006;
      M.renderOrder = 11;
      l.add(M);
    })();
    this.flap = new Group();
    this.flap.position.set(0, a / 2, 0);
    const u = c(
      r,
      n,
      new MeshStandardMaterial({
        map: h(envelopeFlapCanvas(t, false)),
        alphaTest: 0.5,
        roughness: 0.85,
        side: FrontSide,
      }),
    );
    const p = c(
      r,
      n,
      new MeshStandardMaterial({
        map: h(envelopeFlapCanvas(t, true)),
        alphaTest: 0.5,
        roughness: 0.85,
        side: BackSide,
      }),
    );
    for (let S of [u, p]) {
      S.position.set(0, -n / 2, 0.014);
      this.flap.add(S);
    }
    l.add(this.flap);
    this.flapMeshes = [u, p];
    const v = new CanvasTexture(waxBumpCanvas(t, i.nobrand ? textOf(i, 'seal') || ' ' : 'o'));
    const f = new MeshPhysicalMaterial({
      color: t.wax,
      roughness: 0.32,
      clearcoat: 0.9,
      clearcoatRoughness: 0.2,
      bumpMap: v,
      bumpScale: 4,
      metalness: t.id === 'midnight' ? 0.6 : 0,
    });
    this.seal = new Group();
    this.seal.position.set(0, a / 2 - n + 0.07, 0.022);
    this.halves = [0, 1].map((S) => {
      const M = new CylinderGeometry(0.085, 0.09, 0.02, 40, 1, false, S * Math.PI, Math.PI);
      const E = M.attributes.position;
      for (let A = 0; A < E.count; A++) {
        const L = E.getX(A);
        const D = E.getZ(A);
        if (Math.hypot(L, D) > 0.05) {
          const k = Math.atan2(D, L);
          const N = 1 + Math.sin(k * 7) * 0.05 + Math.sin(k * 3 + 1) * 0.04;
          E.setX(A, L * N);
          E.setZ(A, D * N);
        }
      }
      M.rotateX(Math.PI / 2);
      M.computeVertexNormals();
      const x = new Mesh(M, f);
      x.castShadow = true;
      const _ = new Group();
      _.add(x);
      this.seal.add(_);
      return _;
    });
    l.add(this.seal);
    this.card = new Group();
    this.backCv = cardBackCanvas(t, i);
    const g = c(s, o, cardMaterial(t, i, e.photo));
    const m = c(s, o, (this.backMat = cardBackMaterial(this.backCv)));
    this.backTex = this.backMat.map;
    m.rotation.y = Math.PI;
    this.card.add(g, m);
    this.cardMeshes = [g, m];
    this.card.position.set(0, 0, 0);
    l.add(this.card);
    l.rotation.set(-Math.PI / 2, 0, 0.07);
    l.position.set(0.02, TISSUE_Y + 0.035, 0.05);
    e.gift.add(l);
    this.state = 'inbox';
    this.lift = 0;
    this.crack = 0;
    this.flapA = 0;
    this.cardY = 0;
    this.grab = null;
    const w = createCanvas(256, 256);
    const y = w.getContext('2d');
    const b = y.createRadialGradient(128, 118, 0, 128, 128, 150);
    b.addColorStop(0, e.style.stage.top);
    b.addColorStop(1, e.style.stage.bottom);
    y.fillStyle = b;
    y.fillRect(0, 0, 256, 256);
    const T = new CanvasTexture(w);
    T.colorSpace = SRGBColorSpace;
    this.dim = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({
        map: T,
        transparent: true,
        opacity: 0,
        depthWrite: true,
        toneMapped: false,
      }),
    );
    this.dim.renderOrder = 10;
    this.dim.visible = false;
    e.world.add(this.dim);
  }
  readingPose(e = 0.5, t = -0.07) {
    const i = this.exp.app;
    const r = i.camera;
    const a = MathUtils.degToRad(r.fov);
    const n = Math.tan(a / 2);
    const s = n * r.aspect;
    const o = this.EW / 0.72 / 2 / s;
    const l = this.EH / e / 2 / n;
    const h = Math.max(o, l);
    const c = new Vector3(0, 0, -1).applyQuaternion(r.quaternion);
    const d = new Vector3(0, 1, 0).applyQuaternion(r.quaternion);
    return {
      pos: r.position
        .clone()
        .addScaledVector(c, h)
        .addScaledVector(d, t * h * n * 2),
      quat: r.quaternion.clone(),
      d: h,
    };
  }
  pick(e, t) {
    const i = this.exp.app;
    if (this.state === 'inbox') {
      const r = i.raycast(e, t, [
        this.backPanel,
        ...this.flapMeshes,
        ...this.halves.map((a) => a.children[0]),
      ]);
      return r
        ? {
            type: 'envelope',
            point: r.point.clone(),
            dist: 0,
            prio: 2,
          }
        : null;
    }
    if (this.state === 'reading') {
      if (this.crack < 1) {
        const r = i.raycast(
          e,
          t,
          this.halves.map((o) => o.children[0]),
        );
        const a = this.seal.getWorldPosition(new Vector3());
        const n = i.toScreen(a);
        if (r || Math.hypot(n.x - e, n.y - t) < i.touchRadius * 1.4) {
          return {
            type: 'seal',
            point: r ? r.point.clone() : a,
            dist: 0,
            prio: 3,
          };
        }
        const s = i.raycast(e, t, [this.backPanel, ...this.flapMeshes]);
        return s
          ? {
              type: 'envelope-idle',
              point: s.point.clone(),
              dist: 0,
              prio: 1,
            }
          : null;
      }
      if (this.flapA > 0.9) {
        const r = i.raycast(e, t, [...this.cardMeshes, this.backPanel, ...this.flapMeshes]);
        if (r) {
          return {
            type: 'card',
            point: r.point.clone(),
            dist: 0,
            prio: 3,
          };
        }
      }
    }
    if (this.state === 'revealed') {
      const r = i.raycast(e, t, this.cardMeshes);
      if (r) {
        const a = r.uv;
        const n = this.backCv;
        const s =
          (this.flipT || 0) % 2 === 1 &&
          r.object === this.cardMeshes[1] &&
          n._under &&
          !this.unveiled &&
          n.getContext('2d').isPointInPath(n._shape.p, a.x * 900, (1 - a.y) * 1260);
        this.lastS = null;
        if (s) {
          this.scratch(r.uv);
        }
        return {
          type: s ? 'scratch' : 'cardtilt',
          point: r.point.clone(),
          dist: 0,
          prio: 3,
        };
      }
    }
    return null;
  }
  begin(e, t, i) {
    const r = this.exp.app;
    this.grab = {
      type: e.type,
      sx: t,
      sy: i,
      wpp: r.pixelsToWorld(1, e.point),
      start: e.point.clone(),
      base: e.type === 'card' ? this.cardY : this.lift,
      crack0: this.crack,
    };
    if (e.type === 'seal') {
      r.sound.sealCrack(false);
    }
    if (e.type === 'envelope-idle') {
      this.wiggle = 0.25;
      r.sound.soft(0.3);
    }
    if (e.type === 'envelope') {
      r.sound.soft(0.5);
    }
  }
  movePx(e, t) {
    const i = this.grab;
    if (!i) {
      return;
    }
    if (i.type === 'scratch') {
      const s = this.exp.app.raycast(e, t, [this.cardMeshes[1]]);
      if (s) {
        this.scratch(s.uv);
      } else {
        this.lastS = null;
      }
      return;
    }
    i.far = Math.max(i.far || 0, Math.hypot(e - i.sx, t - i.sy));
    const r = this.exp.app.sound;
    const a = (i.sy - t) * i.wpp;
    const n = Math.hypot(e - i.sx, t - i.sy) * i.wpp;
    if (i.type === 'envelope') {
      this.lift = clamp(i.base + a, 0, 0.6);
      r.scrub('slide', clamp(Math.abs(a - (i.lastUp || 0)) * 40, 0, 1));
      i.lastUp = a;
      if (this.lift > 0.42) {
        this.toReading();
      }
    } else if (i.type === 'seal') {
      const s = clamp(i.crack0 + n / 0.2, 0, 1);
      if (s > this.crack) {
        const o = this.crack;
        this.crack = s;
        if ((o < 0.33 && s >= 0.33) || (o < 0.66 && s >= 0.66)) {
          r.sealCrack(false);
          vibrate(6);
        }
        if (s >= 1) {
          this.breakSeal();
        }
      }
    } else if (i.type === 'card') {
      const s = clamp(i.base + a, 0.1, this.CH + 0.1);
      r.scrub('slide', clamp(Math.abs(s - this.cardY) * 40, 0, 1));
      this.cardY = s;
      if (s > this.CH * 0.86) {
        r.stopScrub('slide');
        this.grab = null;
        this.reveal();
      }
    } else {
      if (i.type === 'cardtilt') {
        this.tilt = {
          x: clamp(-(t - i.sy) * i.wpp * 1.2, -0.6, 0.6),
          y: clamp((e - i.sx) * i.wpp * 1.2, -0.7, 0.7),
        };
      }
    }
  }
  end() {
    const e = this.grab;
    if (e) {
      this.grab = null;
      this.exp.app.sound.stopScrub('slide');
      this.exp.app.sound.stopScrub('crinkle');
      if (e.type === 'envelope' && this.state === 'inbox') {
        if (this.lift > 0.2) {
          this.toReading();
        } else {
          this.settle = true;
        }
      }
      if (e.type === 'card' && this.state === 'reading') {
        if (this.cardY > 0.62) {
          this.reveal();
        } else {
          this.cardReturn = true;
        }
      }
      if (e.type === 'cardtilt') {
        this.tilt = null;
        if ((e.far || 0) < 9) {
          this.flip();
        }
      }
    }
  }
  toReading() {
    if (this.state !== 'inbox') {
      return;
    }
    this.grab = null;
    this.state = 'toReading';
    const e = this.group;
    e.updateMatrixWorld();
    const t = e.matrixWorld.clone();
    this.exp.world.add(e);
    t.decompose(e.position, e.quaternion, e.scale);
    this.anim = {
      t: 0,
      p0: e.position.clone(),
      q0: e.quaternion.clone(),
    };
    this.exp.app.sound.whoosh(0.4);
    this.dim.visible = true;
    this.exp.event('envelopeOut');
  }
  breakSeal() {
    if (this.sealBroken) {
      return;
    }
    this.sealBroken = true;
    const e = this.exp;
    e.app.sound.sealCrack(true);
    vibrate([8, 20, 12]);
    const t = new Vector3(0, 0, 1).applyQuaternion(this.group.quaternion);
    this.halves.forEach((i, r) => {
      i.updateMatrixWorld();
      const a = i.matrixWorld.clone();
      e.world.add(i);
      a.decompose(i.position, i.quaternion, i.scale);
      const n = new Vector3(r ? -1 : 1, 0, 0).applyQuaternion(this.group.quaternion);
      e.fx.debris(
        i,
        n
          .multiplyScalar(1.2)
          .addScaledVector(t, 1.5)
          .add(new Vector3(0, 1.5, 0)),
        new Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4),
        {
          fade: 0.2,
          floor: -30,
        },
      );
    });
    this.flapAnim = {
      t: 0,
    };
    e.event('sealBroken');
  }
  reveal() {
    if (this.state !== 'reading') {
      return;
    }
    this.state = 'revealing';
    const e = this.exp;
    const t = this.card;
    t.updateMatrixWorld();
    const i = t.matrixWorld.clone();
    e.world.add(t);
    i.decompose(t.position, t.quaternion, t.scale);
    this.revealAnim = {
      t: 0,
      oc: 0,
      y0: this.cardY,
      p0: t.position.clone(),
      q0: t.quaternion.clone(),
    };
    e.app.sound.whoosh(0.5);
    setTimeout(() => e.app.sound.chime(), prefersReducedMotion() ? 200 : 820);
    e.event('cardOut');
  }
  cardPose() {
    const e = this.exp.app.camera;
    const t = e.aspect < 0.9;
    const { height, ui, compactLandscape } = this.exp.app;
    const below = ui.finalHeight(this.exp.data);
    // Centred on the screen or, with a link button, in the room above it, with air in between.
    const raised = !!this.exp.data.url && !compactLandscape;
    const [top, gap] = [60, clamp(height * 0.055, 26, 56)];
    const free = raised ? (height - below - gap - top) / height : 1 - (2 * below) / height;
    const up = raised ? 0.5 - (top / height + free / 2) : 0;
    const i = compactLandscape ? 0.8 : clamp(free, 0.4, t ? 0.56 : 0.64);
    const r = MathUtils.degToRad(e.fov);
    const a = Math.tan(r / 2);
    const n = a * e.aspect;
    const s = Math.max(this.CW / 0.78 / 2 / n, this.CH / i / 2 / a);
    const o = new Vector3(0, 0, -1).applyQuaternion(e.quaternion);
    const h = e.position
      .clone()
      .addScaledVector(o, s);
    h.addScaledVector(new Vector3(0, 1, 0).applyQuaternion(e.quaternion), up * 2 * a * s);
    if (compactLandscape) {
      const c = new Vector3(1, 0, 0).applyQuaternion(e.quaternion);
      h.addScaledVector(c, -0.2 * s * n * 2);
    }
    return {
      pos: h,
      quat: e.quaternion.clone(),
      d: s,
    };
  }
  frame(e, t) {
    const i = this.exp;
    const r = this.group;
    if (this.state === 'inbox') {
      if (this.settle) {
        this.lift += (0 - this.lift) * Math.min(1, e * 8);
        if (this.lift < 0.001) {
          this.lift = 0;
          this.settle = false;
          i.app.sound.soft(0.25);
        }
      }
      r.position.y = TISSUE_Y + 0.035 + this.lift;
      r.rotation.x = -Math.PI / 2 + this.lift * 0.9;
    }
    if (this.state === 'toReading') {
      this.anim.t += e / (prefersReducedMotion() ? 0.4 : 1.15);
      const a = easeInOutCubic(Math.min(1, this.anim.t));
      const n = this.readingPose();
      (() => {
        const s = smoothstep(Math.min(1, this.anim.t / 0.5));
        const o = smoothstep(clamp((this.anim.t - 0.36) / 0.64, 0, 1));
        const l = this.anim.p0.clone();
        l.y += 1.15 * s;
        r.position.lerpVectors(l, n.pos, o);
        r.quaternion.slerpQuaternions(this.anim.q0, n.quat, o);
      })();
      this.dim.material.opacity = a;
      if (this.anim.t >= 1) {
        this.state = 'reading';
        i.world.children.forEach((s) => {
          if (s !== this.group && s !== this.dim) {
            s.visible = false;
          }
        });
        i.event('reading');
      }
    }
    if (this.state === 'reading' || this.state === 'revealing' || this.state === 'revealed') {
      const a = this.readingPose();
      if (this.state === 'reading') {
        r.position.copy(a.pos);
        r.quaternion.copy(a.quat);
        this.wiggle = (this.wiggle || 0) * Math.exp(-e * 5);
        r.rotateZ(Math.sin(t * 1.1) * 0.012 + Math.sin(t * 30) * this.wiggle * 0.05);
        r.rotateX(Math.sin(t * 0.8) * 0.02);
      }
      const n = i.app.camera;
      const s = a.d + 0.6;
      this.dim.position
        .copy(n.position)
        .addScaledVector(new Vector3(0, 0, -1).applyQuaternion(n.quaternion), s);
      this.dim.quaternion.copy(n.quaternion);
      const o = 2 * s * Math.tan(MathUtils.degToRad(n.fov) / 2) * 1.15;
      this.dim.scale.set(o * n.aspect, o, 1);
    }
    if (this.flapAnim) {
      this.flapAnim.t += e / 0.95;
      this.flapA = easeInOutCubic(Math.min(1, this.flapAnim.t));
      if (this.flapAnim.t >= 1) {
        this.flapAnim = null;
        this.flapA = 1;
        this.cardPeek = {
          t: 0,
        };
        i.app.sound.soft(0.4);
      }
    }
    this.flap.rotation.x = -this.flapA * Math.PI * 1.965;
    this.flap.position.z = -0.046 * smoothstep(clamp((this.flapA - 0.3) / 0.3, 0, 1));
    if (!this.sealBroken) {
      this.halves[0].rotation.y = this.crack * 0.22;
      this.halves[1].rotation.y = -this.crack * 0.22;
      this.halves[0].position.x = this.crack * 0.006;
      this.halves[1].position.x = -this.crack * 0.006;
    }
    if (this.cardPeek) {
      this.cardPeek.t += e / 0.5;
      this.cardY = Math.max(this.cardY, 0.14 * easeOutCubic(Math.min(1, this.cardPeek.t)));
      if (this.cardPeek.t >= 1) {
        this.cardPeek = null;
      }
    }
    if (this.cardReturn) {
      this.cardY += (0.14 - this.cardY) * Math.min(1, e * 7);
      if (Math.abs(this.cardY - 0.14) < 0.002) {
        this.cardReturn = false;
      }
    }
    if (this.state === 'reading' || this.state === 'inbox' || this.state === 'toReading') {
      this.card.position.y = this.cardY;
    }
    if (this.state === 'revealing') {
      const a = this.revealAnim;
      a.t += e / (prefersReducedMotion() ? 0.9 : 2.1);
      const n = Math.min(1, a.t);
      const s = this.cardPose();
      const o = this.card;
      const l = i.app.camera;
      const h = new Vector3(0, 1, 0).applyQuaternion(a.q0);
      const c = new Vector3(0, 0, 1).applyQuaternion(a.q0);
      const d = 1.2;
      const u = a.y0 + 4.6 * Math.pow(Math.min(1, n / 0.62), 2.1);
      const p = smoothstep(clamp(n / 0.9, 0, 1));
      const v = s.pos.clone().sub(a.p0);
      const f = v.dot(c);
      const g = v.clone().addScaledVector(c, -f);
      this.group.position.copy(a.p0).addScaledVector(g, p).addScaledVector(h, -u);
      if (!a.gone) {
        if (
          this.group.position
            .clone()
            .addScaledVector(h, this.EH / 2 + 0.03)
            .project(l).y < -1.02
        ) {
          a.gone = true;
          a.og = n;
          this.group.visible = false;
        }
      }
      if (u < d) {
        a.oc = n;
      }
      const m = smoothstep(clamp((n - a.oc) / 0.34, 0, 1));
      const w = a.gone ? clamp((n - a.og) / (1 - a.og), 0, 1) : 0;
      const y = 1 - Math.pow(1 - w, 2.6);
      const b = y * Math.PI * 2;
      o.position
        .copy(a.p0)
        .addScaledVector(g, p)
        .addScaledVector(c, f * m + (this.CW / 2) * Math.abs(Math.sin(b)));
      o.quaternion.copy(a.q0).slerp(s.quat, m);
      if (!prefersReducedMotion()) {
        o.rotateY(-b);
      }
      this.dim.material.opacity = 1;
      if (!a.fired && w > 0.22) {
        a.fired = true;
        const T = new Vector3(1, 0, 0).applyQuaternion(s.quat);
        const S = new Vector3(0, 1, 0).applyQuaternion(s.quat);
        const M = new Vector3(0, 0, -1).applyQuaternion(s.quat);
        i.fx.celebrate(i.data.effect || 'confetti', {
          origin: s.pos.clone(),
          up: S,
          right: T,
          back: M,
          w: this.CW,
          h: this.CH,
        });
        i.fx.sparkle(
          s.pos.clone(),
          new Vector2(this.CW * 1.25, this.CH * 1.12),
          i.style.id === 'midnight' ? '#dfe6ff' : '#ffe2a8',
          26,
          6,
          S,
          T,
        );
        vibrate([10, 40, 10, 40, 20]);
      }
      if (a.t >= 1) {
        this.state = 'revealed';
        this.group.visible = false;
        i.event('revealed');
      }
    }
    if (this.state === 'revealed') {
      const a = this.cardPose();
      const n = this.card;
      n.position.lerp(a.pos, Math.min(1, e * 6));
      this.flipT = this.flipT || 0;
      this.flipA = this.flipA || 0;
      this.flipA += (this.flipT - this.flipA) * Math.min(1, e * 6.5);
      const s = this.tilt || {
        x: Math.sin(t * 0.7) * 0.03 + i.app.parallax.y * 0.12,
        y: Math.sin(t * 0.5) * 0.05 + i.app.parallax.x * 0.2,
      };
      this.sm = this.sm || {
        x: 0,
        y: 0,
      };
      this.sm.x = damp(this.sm.x, s.x, 9, e);
      this.sm.y = damp(this.sm.y, s.y, 9, e);
      n.quaternion
        .copy(a.quat)
        .multiply(new Quaternion().setFromEuler(new Euler(this.sm.x, this.sm.y, 0)))
        .multiply(new Quaternion().setFromAxisAngle(UP, this.flipA * Math.PI));
      n.position.addScaledVector(
        new Vector3(0, 0, 1).applyQuaternion(a.quat),
        Math.sin(Math.PI * Math.abs(this.flipA % 1)) * 0.12,
      );
    }
  }
  scratch(e) {
    const t = this.backCv;
    const i = t._shape;
    if (!t._under) {
      return;
    }
    const r = e.x * 900;
    const a = (1 - e.y) * 1260;
    const n = t.getContext('2d');
    const s = t._mask.getContext('2d');
    const o = this.lastS || [r, a];
    const l = Math.hypot(r - o[0], a - o[1]);
    const h = Math.max(1, Math.ceil(l / 18));
    if (!this.cells) {
      this.cells = [];
      for (let d = 0; d < 20; d++) {
        for (let u = 0; u < 14; u++) {
          const p = [i.b[0] + ((d + 0.5) * i.b[2]) / 20, i.b[1] + ((u + 0.5) * i.b[3]) / 14, 0];
          if (n.isPointInPath(i.p, p[0], p[1])) {
            this.cells.push(p);
          }
        }
      }
    }
    for (let d = 1; d <= h; d++) {
      const u = o[0] + ((r - o[0]) * d) / h;
      const p = o[1] + ((a - o[1]) * d) / h;
      const v = new Path2D();
      for (let f = 0; f < 16; f++) {
        const g = 46 + Math.random() * 11;
        const m = (f / 16) * Math.PI * 2;
        v.lineTo(u + Math.cos(m) * g, p + Math.sin(m) * g);
      }
      v.closePath();
      n.save();
      n.scale(BACK_SCALE, BACK_SCALE);
      n.clip(i.p);
      n.clip(v);
      n.drawImage(t._under, 0, 0, 900, 1260);
      n.restore();
      s.save();
      s.clip(i.p);
      s.fillStyle = t._flat;
      s.fill(v);
      s.restore();
      for (let f of this.cells) {
        if (!f[2]) {
          if (Math.hypot(f[0] - u, f[1] - p) < 50) {
            f[2] = 1;
          }
        }
      }
    }
    if (l > 12) {
      this.exp.fx.shaving(this.card, e, cardColors(this.exp.style, this.exp.data).accent, this.CW, this.CH);
    }
    this.lastS = [r, a];
    this.backTex.needsUpdate = this.backMat.metalnessMap.needsUpdate = true;
    this.exp.app.sound.scrub('crinkle', clamp(l / 26, 0.1, 1));
    if (l > 9) {
      vibrate(3);
    }
    let c = 0;
    for (let d of this.cells) {
      c += d[2];
    }
    if (c / this.cells.length > 0.58 && !this.unveiled) {
      this.unveiled = true;
      n.save();
      n.setTransform(1, 0, 0, 1, 0, 0);
      n.drawImage(t._under, 0, 0);
      n.restore();
      s.fillStyle = t._flat;
      s.fillRect(0, 0, 900, 1260);
      this.exp.app.sound.stopScrub('crinkle');
      this.exp.app.sound.chime();
      vibrate([12, 40, 18]);
      const d = this.exp.app.camera.quaternion;
      this.exp.fx.sparkle(
        this.card.position.clone(),
        new Vector2(this.CW * 1.1, this.CH),
        '#ffe2a8',
        30,
        4,
        new Vector3(0, 1, 0).applyQuaternion(d),
        new Vector3(1, 0, 0).applyQuaternion(d),
      );
      this.exp.announce(tr('live.secret', { secret: this.exp.data.secret }));
      this.exp.app.ui.tip('');
    }
  }
  flip() {
    this.flipT = (this.flipT || 0) + 1;
    this.exp.app.sound.whoosh(0.35);
    vibrate(6);
    this.exp.app.ui.tip(this.flipT % 2 && this.backCv._under && !this.unveiled ? tr('tip.scratch') : '');
  }
  autoStep(e) {
    return this.state === 'inbox'
      ? ((this.lift = Math.min(0.6, this.lift + e * 1.2)), this.lift > 0.42 && this.toReading(), false)
      : this.state === 'reading'
        ? this.crack < 1
          ? ((this.crack = Math.min(1, this.crack + e * 1.8)), this.crack >= 1 && this.breakSeal(), false)
          : this.flapA >= 1 &&
              !this.flapAnim &&
              !this.cardPeek &&
              ((this.cardY = Math.min(this.CH, this.cardY + e * 1.4)), this.cardY > 0.62)
            ? (this.reveal(), true)
            : false
        : this.state !== 'toReading';
  }
  hint() {
    if (this.state === 'inbox') {
      const e = this.group.getWorldPosition(new Vector3());
      return {
        from: e,
        to: e.clone().add(new Vector3(0, 0.7, 0.2)),
        text: tr('hint.envelope'),
      };
    }
    if (this.state === 'reading' && this.crack < 1) {
      const e = this.seal.getWorldPosition(new Vector3());
      const t = new Vector3(1, 0, 0).applyQuaternion(this.group.quaternion);
      return {
        from: e,
        to: e.clone().addScaledVector(t, 0.25),
        text: tr('hint.seal'),
      };
    }
    if (this.state === 'reading' && this.flapA >= 1) {
      const e = this.card.getWorldPosition(new Vector3());
      const t = new Vector3(0, 1, 0).applyQuaternion(this.group.quaternion);
      const i = e.clone().addScaledVector(t, this.EH * 0.15);
      return {
        from: i,
        to: i.clone().addScaledVector(t, 0.6),
        text: tr('hint.card'),
      };
    }
    return null;
  }
};
