/** The sticker that holds the paper together. */
import {
  BackSide,
  CanvasTexture,
  FrontSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import { t as tr } from '../i18n/index.js';
import { vibrate } from '../core/device.js';
import { clamp } from '../core/math.js';
import { textOf } from '../design/texts.js';
import { stickerCanvas, stickerPalette } from '../design/wrap-art.js';
import { BOX } from './box.js';

export const Sticker = class {
  constructor(e) {
    this.exp = e;
    const t = e.style;
    const i = stickerPalette(t);
    this.R = 0.15;
    this.center = new Vector3(0.43, BOX.seamY, BOX.PE[2] + 0.0035);
    const r = new PlaneGeometry(this.R * 2, this.R * 2, 22, 22);
    this.base = r.attributes.position.array.slice();
    this.geo = r;
    const a = e.data.nobrand ? textOf(e.data, 'seal') || ' ' : 'o';
    const n = new CanvasTexture(stickerCanvas(t, a, textOf(e.data, 'ring')));
    n.colorSpace = SRGBColorSpace;
    n.anisotropy = 4;
    const s = new MeshPhysicalMaterial({
      map: n,
      metalness: i.metal,
      roughness: i.rough,
      alphaTest: 0.5,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: FrontSide,
    });
    const o = new CanvasTexture(stickerCanvas(t, a, textOf(e.data, 'ring')));
    const l = new MeshStandardMaterial({
      color: '#f3f0ea',
      alphaMap: o,
      alphaTest: 0.5,
      roughness: 0.9,
      side: BackSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.group = new Group();
    this.front = new Mesh(r, s);
    this.back = new Mesh(r, l);
    for (let h of [this.front, this.back]) {
      h.castShadow = true;
      this.group.add(h);
    }
    this.group.position.copy(this.center);
    e.gift.add(this.group);
    this.d = 0;
    this.v = new Vector2(1, 0.4).normalize();
    this.state = 'on';
    this.grab = null;
    this.deform();
  }
  deform() {
    const e = this.geo.attributes.position.array;
    const t = this.base;
    const i = this.R;
    const r = 0.03;
    const a = 2.05;
    const n = this.d;
    const s = this.v;
    const o = new Vector2(-s.y, s.x);
    const l = i - n;
    for (let h = 0; h < e.length; h += 3) {
      const c = t[h];
      const d = t[h + 1];
      const u = c * s.x + d * s.y;
      const p = c * o.x + d * o.y;
      let v = u;
      let f = 0;
      const g = u - l;
      if (g > 0) {
        if (g <= r * a) {
          v = l + r * Math.sin(g / r);
          f = r * (1 - Math.cos(g / r));
        } else {
          const m = g - r * a;
          v = l + r * Math.sin(a) + m * Math.cos(a);
          f = r * (1 - Math.cos(a)) + m * Math.sin(a);
        }
      }
      e[h] = o.x * p + s.x * v;
      e[h + 1] = o.y * p + s.y * v;
      e[h + 2] = f;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
  pick(e, t) {
    if (this.state !== 'on') {
      return null;
    }
    const i = this.exp.app;
    const r = i.raycast(e, t, [this.front, this.back]);
    const a = this.center.clone().applyMatrix4(this.exp.gift.matrixWorld);
    const n = i.toScreen(a);
    if (
      new Vector3(0, 0, 1)
        .transformDirection(this.exp.gift.matrixWorld)
        .dot(i.camera.position.clone().sub(a).normalize()) < 0.05
    ) {
      return null;
    }
    const s = i.worldToPixels(this.R, a);
    const o = Math.hypot(n.x - e, n.y - t);
    return r || o < s + i.touchRadius * 0.5
      ? {
          type: 'sticker',
          point: r ? r.point.clone() : a,
          dist: r ? 0 : o,
          prio: 3,
        }
      : null;
  }
  begin(e) {
    const t = this.exp.gift.matrixWorld.clone().invert();
    const i = e.point.clone().applyMatrix4(t).sub(this.center);
    if (this.d < 0.01) {
      const r = Math.hypot(i.x, i.y);
      if (r > 0.03) {
        this.v.set(i.x / r, i.y / r);
      } else {
        this.v.set(0.8, 0.6).normalize();
      }
    }
    this.grab = {
      start: e.point.clone(),
      base: this.d,
      last: this.d,
    };
    this.exp.app.sound.peelTick(0.5);
  }
  move(e) {
    if (!this.grab) {
      return;
    }
    const t = e.distanceTo(this.grab.start);
    const i = clamp(this.grab.base + Math.max(0, t - 0.015) * 0.95, 0, this.R * 2.05);
    this.grab.want = i;
  }
  frame(e) {
    if (this.state === 'gone') {
      if (this.group.parent !== this.exp.gift) {
        this.R2 = 1;
      }
      if (this.d > 0) {
        this.d = Math.max(0, this.d - e * 0.45);
        this.deform();
      }
      return;
    }
    const t = this.exp.app.sound;
    if (this.grab && this.grab.want !== undefined && this.grab.want > this.d) {
      const i = this.d + (this.grab.want - this.d) * Math.min(1, e * 12);
      const r = i - this.d;
      this.d = i;
      t.scrub('peel', clamp(r * 60 * 1.2, 0, 1));
      if (Math.random() < r * 60) {
        t.peelTick(clamp(r * 40, 0.2, 1));
      }
      this.deform();
      if (this.d >= this.R * 1.9) {
        this.detach();
      }
    } else {
      if (this.grab) {
        t.scrub('peel', 0);
      } else {
        if (this.relax) {
          this.d += (this.relax - this.d) * Math.min(1, e * 8);
          if (Math.abs(this.d - this.relax) < 0.001) {
            this.relax = null;
          }
          this.deform();
        }
      }
    }
  }
  end() {
    if (this.grab) {
      this.exp.app.sound.stopScrub('peel');
      if (this.state === 'on' && this.d > 0.01) {
        this.relax = this.d * 0.88;
      }
      this.grab = null;
    }
  }
  detach() {
    if (this.state !== 'on') {
      return;
    }
    this.state = 'gone';
    this.grab = null;
    const e = this.exp;
    e.app.sound.stopScrub('peel');
    e.app.sound.stickerRelease();
    vibrate(15);
    const t = this.group;
    t.updateMatrixWorld();
    const i = t.matrixWorld.clone();
    e.world.add(t);
    i.decompose(t.position, t.quaternion, t.scale);
    const r = new Vector3(0, 0, 1)
      .transformDirection(e.gift.matrixWorld)
      .multiplyScalar(1.2)
      .add(new Vector3(this.v.x * 0.6, 1.6, 0));
    e.fx.debris(t, r, new Vector3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 4 - 2), {
      flutter: 1.2,
      fade: 0,
      rad: this.R,
      faceUp: true,
      onLand: () => e.app.sound.tap(0.3),
    });
    e.event('stickerOff');
  }
  autoRun(e, t) {
    this.d = Math.max(this.d, t * this.R * 2);
    this.deform();
    if (Math.random() < 0.6) {
      this.exp.app.sound.peelTick(0.5);
    }
    if (t >= 1) {
      this.detach();
    }
  }
  hint() {
    if (this.state !== 'on') {
      return null;
    }
    const e = this.exp.gift.matrixWorld;
    const t = this.center
      .clone()
      .add(new Vector3(this.v.x * this.R, this.v.y * this.R, 0))
      .applyMatrix4(e);
    const i = this.center
      .clone()
      .add(new Vector3(-this.v.x * 0.15, -this.v.y * 0.1 + 0.25, 0.25))
      .applyMatrix4(e);
    return {
      from: t,
      to: i,
      text: tr('hint.sticker'),
    };
  }
};
