/** The whole unwrapping, phase by phase. */
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Euler,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three';
import { t as tr } from '../i18n/index.js';
import { prefersReducedMotion, vibrate } from '../core/device.js';
import { clamp, damp, easeInOutCubic, easeOutBack, lerp, smoothstep } from '../core/math.js';
import { cardBackCanvas, cardBackMaterial, cardMaterial } from '../design/card-art.js';
import { brandOf, textOf } from '../design/texts.js';
import { resolveTheme } from '../design/theme.js';
import { stickerCanvas, stickerPalette, tagCanvas } from '../design/wrap-art.js';
import { BOX, buildBox, buildWrap, bumpTexture } from './box.js';
import { EffectsLayer, UP } from './effects.js';
import { Envelope } from './envelope.js';
import { BoxInside, Lid } from './lid-and-tissue.js';
import { FloorPile } from './physics.js';
import { RibbonBow } from './ribbon.js';
import { Sticker } from './sticker.js';
import { PaperTear } from './tear.js';

/** Milestones read aloud by screen readers. */
const ANNOUNCED = new Set([
  'knotReleased',
  'ribbonOff',
  'stickerOff',
  'paperOff',
  'lidOff',
  'tissueOpen',
  'reading',
  'sealBroken',
]);

export const GiftExperience = class {
  constructor(e, t, i, r, a = {}) {
    this.app = e;
    this.style = t;
    this.data = i;
    this.photo = r;
    this.quality = e.quality;
    this.preview = !!a.preview;
    this.root = new Group();
    this.world = this.root;
    e.scene.add(this.root);
    this.gift = new Group();
    this.root.add(this.gift);
    this.rot = {
      yaw: -0.5,
      pitch: 0.02,
      vy: 0,
      vp: 0,
      user: false,
    };
    this.wob = {
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
    };
    this.tugv = new Vector3();
    this.tugo = new Vector3();
    this.idleTime = 0;
    this.t = 0;
    this.hintCount = 0;
    this.flags = {};
    this.phys = {
      M: new Matrix4(),
      Minv: new Matrix4(),
      Mprev: new Matrix4(),
      MprevInv: new Matrix4(),
      ext: BOX.PE,
      radius: BOX.radius,
      boxSolid: true,
    };
    this.updateGiftTransform(0);
    this.gift.updateMatrixWorld(true);
    this.phys.Mprev.copy(this.gift.matrixWorld);
    this.phys.MprevInv.copy(this.gift.matrixWorld).invert();
    this.paper = buildWrap(t, this.quality);
    this.gift.add(this.paper.group);
    this.cb = buildBox(t, i, this.quality);
    this.gift.add(this.cb.group);
    this.pile = new FloorPile();
    this.fx = new EffectsLayer(this);
    this.ribbon = new RibbonBow(this);
    this.sticker = new Sticker(this);
    this.tear = new PaperTear(this, this.paper.faces);
    this.lid = new Lid(this, this.cb);
    this.inside = new BoxInside(this);
    this.envelope = new Envelope(this);
    this.inside.group.visible = false;
    this.envelope.group.visible = false;
    for (let n = 0; n < 160; n++) {
      this.physics(1 / 120, true);
    }
    this.active = null;
  }
  get phase() {
    const e = this.flags;
    return e.knotReleased
      ? e.ribbonOff
        ? e.stickerOff
          ? e.paperOff
            ? e.lidOff
              ? e.tissueOpen
                ? e.reading
                  ? e.sealBroken
                    ? e.cardOut
                      ? 'done'
                      : 'card'
                    : 'seal'
                  : 'envelope'
                : 'tissue'
              : 'lid'
            : 'tear'
          : 'sticker'
        : 'ribbon'
      : 'bow';
  }
  canTear() {
    return this.flags.ribbonOff && this.flags.stickerOff;
  }
  event(e) {
    this.flags[e] = true;
    const t = this.app;
    const i =
      e === 'revealed'
        ? `${this.data.title}. ${this.data.msg}`
        : ANNOUNCED.has(e) && tr(`live.${e}`);
    if (i) {
      this.announce(i);
    }
    if (e === 'paperOff') {
      this.inside.group.visible = true;
      this.envelope.group.visible = true;
    }
    if (e === 'lidOff') {
      t.setCameraMode('inside');
      this.rot.vy = 0;
    }
    if (e === 'reading' || e === 'envelopeOut') {
      t.setCameraMode('inside');
    }
    if (e === 'revealed' && t.onRevealed) {
      t.onRevealed();
    }
    if (t.ui) {
      t.ui.onPhase(this.phase);
    }
    this.idleTime = 0;
    this.hintCount = 0;
  }
  announce(e) {
    if (this.app.ui) {
      this.app.ui.live(e);
    }
  }
  rotateBy(e, t, i) {
    this.rot.yaw += e * 0.0085;
    this.rot.pitch = clamp(this.rot.pitch + t * 0.0085 * 0.7, -0.35, 0.8);
    if (i > 0) {
      this.rot.vy = lerp(this.rot.vy, (e * 0.0085) / i, 0.5);
      this.rot.vp = lerp(this.rot.vp, (t * 0.0085 * 0.7) / i, 0.5);
    }
    this.rot.user = true;
    this.idleTime = 0;
  }
  rotateEnd() {
    this.rot.user = false;
    this.rot.releasedAt = this.t;
  }
  kick(e, t) {
    this.wob.vx += e * 6;
    this.wob.vz += t * 6;
  }
  tug(e, t) {
    this.tugv.addScaledVector(e.clone().normalize(), Math.min(t, 0.4) * 0.6);
  }
  preferredYaw() {
    const e = this.phase;
    return e === 'sticker' || e === 'tear'
      ? -0.42
      : e === 'lid' || e === 'tissue' || e === 'envelope'
        ? -0.25
        : null;
  }
  updateGiftTransform(e) {
    const t = this.rot;
    const i = prefersReducedMotion();
    if (!t.user && e > 0) {
      t.yaw += t.vy * e;
      t.pitch = clamp(t.pitch + t.vp * e, -0.35, 0.8);
      t.vy *= Math.exp(-2.6 * e);
      t.vp *= Math.exp(-4 * e);
      const d = this.t - (t.releasedAt ?? -10);
      const u = this.flags.lidOff ? 0.12 : 0.02;
      if (d > 0.6) {
        t.pitch = damp(t.pitch, u, 1.6, e);
      }
      const p = this.preferredYaw();
      if (p !== null && d > 1.6 && Math.abs(t.vy) < 0.3 && !this.active) {
        const v = Math.PI * 2;
        const f = p + Math.round((t.yaw - p) / v) * v;
        if (Math.abs(t.yaw - f) > 0.45) {
          t.yaw = damp(t.yaw, f, 1.4, e);
        }
      }
      if (this.preview && !i) {
        t.yaw += e * 0.25;
      }
    }
    if (Math.abs(t.vy) > 7 && !this.flags.lidOff) {
      const d = Math.sign(t.vy);
      if (this.lastSign && d !== this.lastSign && this.t - (this.lastRattle || 0) > 0.22) {
        this.app.sound.rattle();
        this.lastRattle = this.t;
        vibrate(8);
      }
      this.lastSign = d;
    }
    const r = this.wob;
    r.vx += (-r.x * 120 - r.vx * 9) * e;
    r.vz += (-r.z * 120 - r.vz * 9) * e;
    r.x += r.vx * e;
    r.z += r.vz * e;
    this.tugv.multiplyScalar(Math.exp(-6 * e));
    this.tugo.addScaledVector(this.tugv, e * 4);
    this.tugo.multiplyScalar(Math.exp(-5 * e));
    this.tugo.clampLength(0, 0.12);
    const a = i ? 0 : Math.sin(this.t * 0.9) * 0.025;
    this.gift.position.set(this.tugo.x, a + this.tugo.y * 0.5, this.tugo.z);
    const n = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), t.yaw);
    const s = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), t.pitch);
    const o = new Quaternion().setFromEuler(new Euler(r.x, 0, r.z));
    this.gift.quaternion.copy(o).multiply(s).multiply(n);
    const l = new Matrix4().makeRotationFromQuaternion(this.gift.quaternion).elements;
    const h = Math.abs(l[1]) * 0.93 + Math.abs(l[5]) * 0.6 + Math.abs(l[9]) * 0.93;
    const c = BOX.floorY + 0.34 + h - this.gift.position.y;
    this.gift.position.y += Math.max(0, c);
  }
  physics(e, t) {
    const i = this.phys;
    this.gift.updateMatrixWorld(true);
    i.M.copy(this.gift.matrixWorld);
    i.Minv.copy(i.M).invert();
    if (t) {
      this.ribbon.refreshColliders();
    } else {
      this.ribbon.preStep(e);
    }
    const r = this.ribbon.ropes;
    for (let a of this.tear.strips) {
      if (a.rope) {
        r.push(a.rope);
      }
    }
    for (let a of r) {
      a.step(e, i);
    }
    i.Mprev.copy(i.M);
    i.MprevInv.copy(i.Minv);
  }
  step(e) {
    this.t += e;
    this.idleTime += e;
    if (this.auto) {
      this.runAuto(e);
    }
    const t = this.gift.quaternion.clone();
    const i = this.gift.position.clone();
    this.updateGiftTransform(e);
    const r = this.gift.quaternion.clone();
    const a = this.gift.position.clone();
    const n = 2 * Math.acos(Math.min(1, Math.abs(t.dot(r))));
    const s = Math.min(10, Math.max(2, Math.ceil(n / 0.025)));
    for (let h = 0; h < s; h++) {
      const c = (h + 1) / s;
      this.gift.quaternion.slerpQuaternions(t, r, c);
      this.gift.position.lerpVectors(i, a, c);
      this.physics(e / s);
    }
    this.ribbon.frame(e, this.t);
    this.sticker.frame(e);
    this.tear.frame(e);
    this.lid.frame(e);
    if (this.inside.group.visible) {
      this.inside.frame(e);
    }
    if (this.envelope.group.visible || this.envelope.state !== 'inbox') {
      this.envelope.frame(e, this.t);
    }
    if (this.demo) {
      this.updateDemo(e);
    } else {
      if (this.cardView) {
        this.updateCardView(e);
      }
    }
    this.fx.update(e);
    this.pile.frame(e);
    const o = this.app.ui;
    const l = this.flags.envelopeOut && !this.flags.reading;
    if (
      o &&
      !this.preview &&
      !this.app.locked() &&
      !this.active &&
      !this.auto &&
      this.phase !== 'done' &&
      !l
    ) {
      const h = this.hintCount === 0 ? 4.5 : 7;
      if (this.idleTime > h) {
        const c = this.hintFor();
        if (c) {
          o.ghost(c, this.hintCount >= 1 ? tr(`hint.${this.phase}`) : null);
          this.hintCount++;
        }
        this.idleTime = 0;
      }
    }
  }
  hintFor() {
    switch (this.phase) {
      case 'bow':
      case 'ribbon':
        return this.ribbon.hint();
      case 'sticker':
        return this.sticker.hint();
      case 'tear':
        return this.tear.hint();
      case 'lid':
        return this.lid.hint();
      case 'tissue':
        return this.inside.hint();
      case 'envelope':
      case 'seal':
      case 'card':
        return this.envelope.hint();
      default:
        return null;
    }
  }
  ensureDemoCard() {
    if (!this.demoCard) {
      const e = (this.demoCard = new Group());
      e.visible = false;
      this.world.add(e);
      this.cardStale = true;
    }
    if (this.cardStale) {
      this.cardStale = false;
      this.fillDemoCard();
    }
  }
  wipe(e) {
    const t = new Set();
    e.traverse((i) => {
      if (i.isMesh) {
        i.geometry.dispose();
        for (let r of ['map', 'metalnessMap', 'bumpMap']) {
          if (i.material[r] && i.material[r] !== bumpTexture) {
            t.add(i.material[r]);
          }
        }
        t.add(i.material);
      }
    });
    t.forEach((i) => i.dispose());
    e.clear();
  }
  fillDemoCard() {
    const e = this.envelope;
    const t = this.demoCard;
    this.wipe(t);
    const i = new Mesh(new PlaneGeometry(e.CW, e.CH), cardMaterial(this.style, this.data, this.photo));
    const r = new Mesh(
      new PlaneGeometry(e.CW, e.CH),
      cardBackMaterial(cardBackCanvas(this.style, this.data)),
    );
    r.rotation.y = Math.PI;
    t.add(i, r);
  }
  buildProp(e) {
    const t = this.prop || (this.prop = new Group());
    const i = this.style;
    const r = this.data;
    const a = (n) => {
      const s = new CanvasTexture(n);
      s.colorSpace = SRGBColorSpace;
      s.anisotropy = 8;
      return s;
    };
    if (!t.parent) {
      this.world.add(t);
    }
    this.wipe(t);
    this.propEnv = null;
    if (e === 'sobre') {
      const n = {
        add() {},
      };
      const s = new Envelope({
        style: i,
        data: r,
        photo: this.photo,
        app: this.app,
        quality: this.quality,
        gift: n,
        world: n,
      });
      s.group.position.set(0, 0, 0);
      s.group.rotation.set(0, 0, 0);
      t.add(s.group);
      this.propEnv = s;
    } else if (e === 'caja' || e === 'tapa') {
      t.add(buildBox(i, r, this.quality).group);
    } else if (e === 'etiqueta' || e === 'etiqueta2') {
      const n = 0.4;
      const s = 0.6;
      const o = (l, h) => {
        const c = new Mesh(
          new PlaneGeometry(n, s),
          new MeshStandardMaterial({
            map: a(l),
            roughness: 0.9,
            envMapIntensity: 0.4,
            alphaTest: 0.5,
          }),
        );
        c.rotation.y = h;
        return c;
      };
      t.add(
        o(tagCanvas(i, textOf(r, 'tag1'), textOf(r, 'tag2'), 'front'), 0),
        o(tagCanvas(i, textOf(r, 'tag3'), textOf(r, 'tag4'), 'back', brandOf(r)), Math.PI),
      );
      // A piece of its cord, so it is clear that this is the tag that hangs from the ribbon.
      const hole = 0.242;
      const cord = new CatmullRomCurve3([
        new Vector3(-0.012, 1.1, 0),
        new Vector3(-0.022, hole + 0.12, 0.006),
        new Vector3(-0.004, hole - 0.012, 0.009),
        new Vector3(0.004, hole - 0.012, -0.009),
        new Vector3(0.022, hole + 0.12, -0.006),
        new Vector3(0.012, 1.1, 0),
      ]);
      t.add(
        new Mesh(
          new TubeGeometry(cord, 60, 0.0035, 6),
          new MeshStandardMaterial({ color: i.tag.string, roughness: 0.85 }),
        ),
      );
    } else if (e === 'sello') {
      const n = stickerPalette(i);
      const s = new Mesh(
        new PlaneGeometry(0.4, 0.4),
        new MeshPhysicalMaterial({
          map: a(stickerCanvas(i, r.nobrand ? textOf(r, 'seal') || ' ' : 'o', textOf(r, 'ring'))),
          metalness: n.metal,
          roughness: n.rough,
          alphaTest: 0.5,
          color: new Color(0.72, 0.72, 0.72),
          envMapIntensity: 0.6,
          clearcoat: 0.2,
          clearcoatRoughness: 0.4,
          side: DoubleSide,
        }),
      );
      t.add(s);
    }
    this.propKind = e;
  }
  setView(e) {
    let t = this.cardView;
    const i = e === 'carta' || e === 'reverso' || e === 'boton';
    const r = e === 'reverso' || e === 'etiqueta2' ? 1 : 0;
    if (e === 'regalo') {
      return t
        ? ((this.demo = null),
          (this.cardView = null),
          this.demoCard && (this.demoCard.visible = false),
          this.prop && (this.prop.visible = false),
          this.endDemo())
        : undefined;
    }
    this.hideForDemo();
    if (this.demo) {
      this.demo = null;
      this.fx.clearEffects();
    }
    const a = i ? 'carta' : e.replace('2', '').replace('tapa', 'caja');
    const n = t && t.fam;
    if (!t) {
      t = this.cardView = {
        yaw: 0,
        pitch: 0,
        ty: 0,
        tp: 0,
        side: r,
        a: r,
        in: 0,
        by: 0,
        bp: 0,
      };
    }
    if (n !== a) {
      t.in = 0.35;
      t.a = r;
      t.side = r;
      t.fam = a;
    } else {
      if (t.side % 2 !== r && e !== 'sobre') {
        t.side++;
      }
    }
    t.kind = e;
    [t.ny, t.np] = e === 'caja' ? [-0.5, 0.34] : e === 'tapa' ? [-0.32, 0.92] : [0, 0];
    if (n !== a) {
      t.by = t.ny;
      t.bp = t.np;
    }
    if (i) {
      this.ensureDemoCard();
    } else {
      if (!(this.propKind === e && !this.propStale)) {
        this.buildProp(e);
        this.propStale = false;
      }
    }
    this.showProp();
  }
  showProp() {
    const e = this.cardView.fam === 'carta';
    if (e) {
      this.ensureDemoCard();
    }
    if (this.demoCard) {
      this.demoCard.visible = e;
    }
    if (this.prop) {
      this.prop.visible = !e;
    }
  }
  updateProps(e, t) {
    this.style = resolveTheme(e);
    this.data = e;
    this.photo = t;
    this.cardStale = this.propStale = true;
    const i = this.cardView;
    if (i) {
      if (i.fam === 'carta') {
        this.ensureDemoCard();
      } else {
        this.buildProp(i.kind);
        this.propStale = false;
      }
    }
  }
  hideForDemo() {
    if (!this.demoHidden) {
      this.demoHidden = this.world.children.filter(
        (e) => e !== this.demoCard && e !== this.prop && e.visible,
      );
      for (let e of this.demoHidden) {
        e.visible = false;
      }
      this.app.blob.visible = false;
    }
  }
  demoFrame() {
    const e = this.envelope;
    const t = this.app.camera;
    const i = t.aspect < 0.85;
    const r = Math.tan(MathUtils.degToRad(t.fov) / 2);
    const a = e.CH / ((i ? 0.285 : 0.6) * this.app.shrink * 2 * r);
    const n = new Vector3(0, 0, -1).applyQuaternion(t.quaternion);
    const s = new Vector3(0, 1, 0).applyQuaternion(t.quaternion);
    const o = new Vector3(1, 0, 0).applyQuaternion(t.quaternion);
    return {
      c: a,
      l: n,
      h: s,
      u: o,
      d: t.position
        .clone()
        .addScaledVector(n, a)
        .addScaledVector(s, i ? -0.03 : 0),
    };
  }
  updateCardView(e) {
    const t = this.cardView;
    const i = t.fam === 'carta' ? this.demoCard : this.prop;
    const { d: r, h: a } = this.demoFrame();
    const n = this.app.camera.quaternion;
    t.in = Math.min(1, t.in + e / 0.6);
    if (!t.drag) {
      t.ty *= Math.exp(-3.5 * e);
      t.tp *= Math.exp(-3.5 * e);
    }
    t.yaw = damp(t.yaw, t.ty, 12, e);
    t.pitch = damp(t.pitch, t.tp, 12, e);
    t.a = damp(t.a, t.side, 7, e);
    t.by = damp(t.by, t.ny, 6, e);
    t.bp = damp(t.bp, t.np, 6, e);
    const s = prefersReducedMotion() ? 0 : 1;
    const o = t.fam === 'caja';
    const l = t.fam === 'sobre';
    const h = {
      carta: t.kind === 'boton' ? 0.8 : 1,
      sobre: 0.88,
      caja: 0.5,
      etiqueta: 1.65,
      sello: 2.3,
    }[t.fam];
    t.fit = t.fit && t.ff === t.fam ? damp(t.fit, h, 8, e) : h;
    t.ff = t.fam;
    const c = this.propEnv;
    let d = 0;
    if (l && c) {
      const u = smoothstep(clamp(t.a % 2 > 1 ? 2 - (t.a % 2) : t.a % 2, 0, 1));
      c.flap.rotation.x = -u * Math.PI * 0.985;
      c.flap.position.z = -0.03 * clamp((u - 0.5) * 3, 0, 1);
      c.seal.visible = u < 0.03;
      c.card.position.y = 0.16 * clamp((u - 0.6) / 0.4, 0, 1);
      d = -0.2 * u;
      t.fit *= 1;
      i.scale.setScalar(t.fit * (1 - 0.2 * u));
    }
    i.position
      .copy(r)
      .addScaledVector(a, (1 - easeOutBack(t.in)) * -0.25 + d + (t.kind === 'boton' ? 0.1 : 0));
    if (!l) {
      i.scale.setScalar(t.fit * (0.9 + 0.1 * easeOutBack(t.in)));
    }
    i.quaternion
      .copy(n)
      .multiply(
        new Quaternion().setFromEuler(new Euler(t.pitch + t.bp + Math.sin(this.t * 0.8) * 0.03 * s, 0, 0)),
      )
      .multiply(
        new Quaternion().setFromAxisAngle(
          UP,
          t.yaw * (o ? 2 : 1) +
            t.by +
            Math.sin(this.t * 0.6) * (o ? 0.08 : 0.11) * s +
            (l || o ? 0 : t.a * Math.PI),
        ),
      );
  }
  demoReveal(e) {
    this.ensureDemoCard();
    if (this.prop) {
      this.prop.visible = false;
    }
    this.fx.clearEffects();
    this.hideForDemo();
    this.demo = {
      id: e,
      t: 0,
      fired: false,
    };
  }
  endDemo() {
    this.demo = null;
    if (this.cardView) {
      this.cardView.in = 1;
      this.showProp();
      return;
    }
    for (let e of this.demoHidden || []) {
      e.visible = true;
    }
    this.demoHidden = null;
    this.app.blob.visible = true;
    this.gift.visible = true;
  }
  updateDemo(e) {
    const t = this.demo;
    const i = this.demoCard;
    const r = this.envelope;
    const a = this.app.camera;
    t.t += e;
    const n = a.aspect < 0.85;
    const s = Math.tan(MathUtils.degToRad(a.fov) / 2);
    const o = r.CH / ((n ? 0.275 : 0.6) * 2 * s);
    const l = new Vector3(0, 0, -1).applyQuaternion(a.quaternion);
    const h = new Vector3(0, 1, 0).applyQuaternion(a.quaternion);
    const c = new Vector3(1, 0, 0).applyQuaternion(a.quaternion);
    const d = a.position.clone().addScaledVector(l, o);
    const u = prefersReducedMotion();
    const p = Math.min(1, t.t / 0.8);
    const v = Math.max(0, (t.t - 4.4) / 0.45);
    i.visible = v < 1;
    i.position.copy(d).addScaledVector(h, (1 - easeOutBack(p)) * -0.4);
    i.quaternion.copy(a.quaternion);
    if (!u) {
      i.rotateY(-(1 - easeInOutCubic(p)) * Math.PI * 2);
    }
    i.scale.setScalar(Math.max(1e-4, (0.6 + 0.4 * p) * (1 - easeInOutCubic(v))));
    if (!t.fired && t.t > 0.35) {
      t.fired = true;
      this.fx.celebrate(t.id, {
        origin: d.clone(),
        up: h,
        right: c,
        back: l.clone(),
        w: r.CW,
        h: r.CH,
      });
      this.app.sound.chime();
    }
    if (v >= 1) {
      i.visible = false;
      this.endDemo();
    }
  }
  down(e, t) {
    this.idleTime = 0;
    if (this.app.ui) {
      this.app.ui.hideGhost();
    }
    if (this.auto) {
      return false;
    }
    if (this.cardView) {
      return this.demo
        ? false
        : ((this.cardView.drag = {
            x: e,
            y: t,
            far: 0,
          }),
          (this.active = {
            type: 'view',
            owner: {
              end: () => {
                const s = this.cardView;
                if (s) {
                  if (s.drag && s.drag.far < 9) {
                    const o = s.side % 2;
                    const l = this.app.raycast(
                      s.drag.x,
                      s.drag.y,
                      s.fam === 'carta' ? [this.demoCard.children[o ? 1 : 0]] : [],
                    );
                    const h =
                      l &&
                      ((o ? this.data.bhits : this.data.hits) || []).find(
                        (c) =>
                          l.uv.x * 900 > c.x &&
                          l.uv.x * 900 < c.x + c.w &&
                          (1 - l.uv.y) * 1260 > c.y &&
                          (1 - l.uv.y) * 1260 < c.y + c.h,
                      );
                    if (h) {
                      this.app.ui.editText(h.k);
                    } else {
                      this.app.ui.tapProp(s);
                    }
                  }
                  s.drag = null;
                }
              },
            },
          }),
          true);
    }
    if (this.app.locked()) {
      const s = this.app.raycast(e, t, [this.gift], true);
      if (s) {
        this.touchReact(s.point);
        this.app.sound.rattle();
        this.kick((Math.random() - 0.5) * 0.22, (Math.random() - 0.5) * 0.22);
      }
      return false;
    }
    const i = this.flags;
    const r = [];
    const a = (s, o) => {
      if (s) {
        s.owner = o;
        r.push(s);
      }
    };
    if (i.envelopeOut) {
      a(this.envelope.pick(e, t), this.envelope);
    } else {
      if (!i.lidOff) {
        a(this.ribbon.pick(e, t), this.ribbon);
      }
      if (this.sticker.state === 'on') {
        a(this.sticker.pick(e, t), this.sticker);
      }
      if (i.paperOff) {
        if (!i.lidOff) {
          a(this.lid.pick(e, t), this.lid);
        }
      } else {
        const s = this.tear.pick(e, t);
        if (s) {
          if (this.canTear()) {
            a(s, this.tear);
          } else {
            s.type = 'blocked';
            s.prio = 0;
            a(s, null);
          }
        }
      }
      if (i.lidOff && !i.tissueOpen) {
        a(this.inside.pick(e, t), this.inside);
      }
      if (i.tissueOpen) {
        a(this.envelope.pick(e, t), this.envelope);
      }
    }
    if (!r.length) {
      const s = this.app.raycast(e, t, [this.gift], true);
      if (s && !i.envelopeOut) {
        this.touchReact(s.point);
      }
      return false;
    }
    r.sort((s, o) => o.prio - s.prio || s.dist - o.dist);
    const n = r[0];
    return n.type === 'blocked'
      ? (this.touchReact(n.point), this.nudgeBlocker(), false)
      : ((this.active = n), this.app.sound.ensure(), n.owner.begin(n, e, t), true);
  }
  touchReact(e) {
    const t = e.clone().applyMatrix4(this.gift.matrixWorld.clone().invert());
    this.kick(clamp(t.z, -1, 1) * 0.05, -clamp(t.x, -1, 1) * 0.05);
    this.app.sound.tap(0.6);
    vibrate(6);
    const i = this.ribbon.tag.rope;
    const r = i.n - 1;
    if (this.ribbon.state === 'tied') {
      i.prev[r * 3] += (Math.random() - 0.5) * 0.02;
      i.sleeping = false;
    }
  }
  nudgeBlocker() {
    if (this.flags.ribbonOff) {
      if (this.sticker.state === 'on') {
        this.sticker.d = 0.035;
        this.sticker.relax = 1e-4;
        this.sticker.deform();
        this.app.sound.glint();
      }
    } else {
      this.ribbon.jigV += 4;
      const e = this.ribbon.state === 'tied' ? this.ribbon.tails : this.ribbon.free || [];
      for (let t of e) {
        if (t.removed) {
          continue;
        }
        const i = t.rope;
        const r = (i.n - 1) * 3;
        i.pos[r + 1] += 0.02;
        i.sleeping = false;
      }
    }
  }
  move(e, t) {
    const i = this.active;
    if (!i) {
      return;
    }
    this.idleTime = 0;
    const r = this.app;
    if (i.type === 'view') {
      const a = this.cardView;
      const n = a && a.drag;
      if (n) {
        n.far = Math.max(n.far, Math.hypot(e - n.x, t - n.y));
        a.ty = clamp((e - n.x) * 0.009, -1.1, 1.1);
        a.tp = clamp((t - n.y) * 0.007, -0.6, 0.6);
      }
      return;
    }
    switch (i.type) {
      case 'tail':
      case 'free':
      case 'tag': {
        const a = new Vector3().fromArray(i.rope.pos, i.index * 3);
        this.ribbon.move(r.worldOnPlane(e, t, a));
        break;
      }
      case 'sticker':
        this.sticker.move(r.worldOnPlane(e, t, i.point));
        break;
      case 'paper': {
        const a = this.tear.cur;
        const n = a ? a.front.clone().applyMatrix4(this.gift.matrixWorld) : i.point;
        this.tear.move(r.worldOnPlane(e, t, n));
        break;
      }
      case 'lid':
        this.lid.movePx(e, t);
        break;
      case 'tissue':
        this.inside.movePx(e, t);
        break;
      default:
        this.envelope.movePx(e, t);
    }
  }
  /** Which part of the wrapped gift is under a point; the studio opens its settings. */
  partAt(x, y) {
    const hit = this.app.raycast(x, y, [this.root], true);
    if (!hit) return null;
    const { tag } = this.ribbon;
    if (hit.object === tag.front || hit.object === tag.back) return 'tag';
    for (let node = hit.object; node; node = node.parent) {
      if (node === this.sticker.group) return 'p-seal';
      if (node === this.paper.group) return 'p-paper';
      if (node === this.cb.group) return 'p-box';
    }
    return hit.object.material === this.ribbon.mat ? 'p-ribbon' : null;
  }
  up() {
    const e = this.active;
    if (e) {
      e.owner.end();
      this.active = null;
      this.idleTime = 0;
    }
  }
  cancel() {
    this.up();
  }
  autoAdvance() {
    if (!(this.auto || this.phase === 'done' || this.app.locked())) {
      if (this.active) {
        this.up();
      }
      this.app.sound.ensure();
      this.auto = {
        phase: this.phase,
        t: 0,
        wait: 0,
      };
      if (this.app.ui) {
        this.app.ui.hideGhost();
      }
    }
  }
  runAuto(e) {
    const t = this.auto;
    t.t += e;
    let i = false;
    switch (t.phase) {
      case 'bow':
      case 'ribbon': {
        if (t.wait > 0) {
          t.wait -= e;
          break;
        }
        if (!t.plan) {
          t.plan = this.ribbon.autoTargets();
          if (!t.plan) {
            i = true;
            break;
          }
          this.ribbon.begin(t.plan.handle);
          t.k = 0;
        }
        t.k += e / t.plan.duration;
        const r = t.plan.path;
        const a = Math.min(1, t.k) * (r.length - 1);
        const n = Math.min(r.length - 2, Math.floor(a));
        this.ribbon.move(r[n].clone().lerp(r[n + 1], a - n));
        if (t.k >= 1.2) {
          this.ribbon.end();
          t.plan = null;
          t.wait = 0.7;
          if (this.phase !== t.phase) {
            i = true;
          }
        }
        if (t.t > 10) {
          i = true;
          this.ribbon.end();
        }
        break;
      }
      case 'sticker':
        this.sticker.autoRun(e, Math.min(1, t.t / 0.9));
        i = this.sticker.state !== 'on';
        break;
      case 'tear':
        i = this.tear.autoStep(e);
        break;
      case 'lid':
        i = this.lid.autoStep(e);
        break;
      case 'tissue':
        i = this.inside.autoStep(e);
        break;
      case 'envelope':
      case 'seal':
      case 'card':
        i = this.envelope.autoStep(e) || this.phase !== t.phase;
        break;
      default:
        i = true;
    }
    if (i) {
      this.auto = null;
    } else {
      if (t.phase !== 'bow' && t.phase !== 'ribbon' && this.phase !== t.phase) {
        this.auto = null;
      }
    }
  }
  dispose() {
    this.app.blob.visible = true;
    this.app.scene.remove(this.root);
    const e = new Set();
    this.root.traverse((t) => {
      if (t.geometry && !e.has(t.geometry)) {
        e.add(t.geometry);
        t.geometry.dispose();
      }
      const i = t.material ? (Array.isArray(t.material) ? t.material : [t.material]) : [];
      for (let r of i) {
        if (!e.has(r)) {
          e.add(r);
          for (let a of ['map', 'bumpMap', 'alphaMap', 'metalnessMap']) {
            if (r[a] && !e.has(r[a])) {
              e.add(r[a]);
              r[a].dispose();
            }
          }
          r.dispose();
        }
      }
    });
    for (let t of this.paper.faces) {
      t.tex.dispose();
      t.ptex.dispose();
    }
    for (let t of ['satin', 'tear', 'crinkle', 'slide', 'peel']) {
      this.app.sound.stopScrub(t);
    }
  }
};
