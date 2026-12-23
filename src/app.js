/** Ties everything together: renderer, camera, input, and which gift is on stage. */
import {
  CanvasTexture,
  CubeCamera,
  DirectionalLight,
  HalfFloatType,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  VSMShadowMap,
  Vector2,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderer,
} from 'three';
import { SoundDesign } from './audio/sound.js';
import { decodeSignature, encodeSignature } from './core/codec.js';
import { prefersReducedMotion } from './core/device.js';
import { clamp, damp } from './core/math.js';
import { loadImage, paramToPhotoUrl } from './core/photo.js';
import { load, save } from './core/storage.js';
import { contactShadowCanvas } from './design/canvas.js';
import { mixColors } from './design/colors.js';
import { setReflections } from './design/finishes.js';
import { cleanGift, emptyDraft, sampleGift } from './design/gift.js';
import { STYLES } from './design/styles.js';
import { NAME_TEXTS } from './design/texts.js';
import { resolveTheme } from './design/theme.js';
import { onLangChange, t } from './i18n/index.js';
import { BOX } from './scene/box.js';
import { StudioEnvironment } from './scene/environment.js';
import { GiftExperience } from './scene/experience.js';
import { UI, soundWasOn } from './ui/ui.js';

const ZOOM = [0.72, 1.25];
const CAMERA = {
  wrapped: { elev: 0.36, ty: -0.1, narrowTy: -0.06 },
  inside: { elev: 0.95, ty: -0.05 },
  studio: { elev: 0.36, ty: -0.12 },
};

const isVisible = (object) => {
  for (let node = object; node; node = node.parent) if (node.visible === false) return false;
  return true;
};

export class App {
  /** shared: the gift found in the address, if any (see giftFromHash) */
  constructor(shared) {
    this.canvas = document.getElementById('scene');
    this.sound = new SoundDesign();
    this.sound.enabled = soundWasOn();
    this.quality = detectQuality();
    this.camMode = 'wrapped';
    this.cam = { elev: 0.34, dist: 8, ty: -0.12, zoom: 1, offY: 0, offX: 0 };
    this.parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    this.typing = null; // free room above the panel while a text is being written (see ui/keyboard.js)
    this.shrink = 1;
    this.pointers = new Map();
    this.raycaster = new Raycaster();
    this.recipient = !!(shared && shared.gift);
    this.draft = savedDraft();
    this.draftPhoto = null;
    this.setupRenderer();
    this.ui = new UI(this);
    this.bindInput();
    this.ready = this.begin(shared);
  }

  async begin(shared) {
    if (this.recipient) {
      const { gift, photoParam } = shared;
      this.current = { data: gift, photo: await loadImage(paramToPhotoUrl(photoParam)) };
      document.title = t('share.nativeTitle', gift);
    } else {
      this.current = { data: sampleGift(), photo: null };
      const url = load('photo');
      const img = await loadImage(url);
      if (img) this.draftPhoto = { url, img };
    }
    this.ui.setMode(this.recipient ? 'recipient' : 'demo');
    this.start(this.current);
    this.arrive();
    document.body.classList.add('ready');
    this.loop();
    if (shared && shared.broken) this.ui.showBrokenLink();
    else this.ui.remindTouch();
    onLangChange(() => {
      if (this.recipient) document.title = t('share.nativeTitle', this.current.data);
      else if (this.ui.mode === 'demo') this.leaveStudio();
    });
  }

  /* ---- drafts ---- */

  saveDraft() {
    save('draft', JSON.stringify({ ...this.draft, sig: encodeSignature(this.draft.sig) }));
  }

  saveDraftPhoto() {
    save('photo', this.draftPhoto ? this.draftPhoto.url : null);
  }

  /* ---- what is on stage ---- */

  start({ data, photo }, preview = false) {
    if (this.exp) this.exp.dispose();
    const theme = resolveTheme(data);
    this.applyTheme(theme);
    this.exp = new GiftExperience(this, theme, data, photo, { preview });
    this.camMode = preview ? 'studio' : 'wrapped';
    this.cam.zoom = 1;
    document.body.dataset.phase = 'bow';
    document.body.classList.remove('touched');
    this.ui.hideFinal();
    this.ui.greet();
  }

  /** The gift glides in from afar, still turning. */
  arrive() {
    if (prefersReducedMotion()) return;
    this.cam.dist = 15;
    this.exp.rot.yaw -= 1.1;
    this.exp.rot.vy = 2.4;
  }

  restart() {
    this.start(this.current);
    this.arrive();
  }

  draftGift() {
    return { data: this.ui.studio.gift(), photo: this.draftPhoto ? this.draftPhoto.img : null };
  }

  enterStudio() {
    this.studio = true;
    this.unlocked = false;
    this.rebuildPreview();
  }

  leaveStudio() {
    this.studio = false;
    this.current = { data: sampleGift(), photo: null };
    this.ui.setMode('demo');
    this.start(this.current);
  }

  startTest() {
    this.studio = false;
    this.unlocked = false;
    this.current = this.draftGift();
    this.ui.setMode('test');
    this.start(this.current);
    this.arrive();
  }

  rebuildPreview() {
    if (!this.studio) return;
    this.start(this.draftGift(), true);
    this.staleBox = false;
    if (this.view) this.exp.setView(this.view);
  }

  setStudioView(view) {
    this.view = view;
    if (!this.exp || !this.studio) return;
    if (view === 'regalo' && this.staleBox) this.rebuildPreview();
    else this.exp.setView(view);
  }

  previewChanged() {
    if (!this.studio || !this.exp) return;
    if ((this.view || 'regalo') === 'regalo') return this.rebuildPreview();
    const { data, photo } = this.draftGift();
    this.staleBox = true;
    this.applyTheme(resolveTheme(data));
    this.exp.updateProps(data, photo);
  }

  demoEffect(id) {
    if (!this.studio || !this.exp) return;
    this.sound.ensure();
    this.exp.demoReveal(id);
  }

  onRevealed() {
    this.ui.showFinal(this.exp.data);
  }

  locked() {
    const lock = this.exp && this.exp.data.lock;
    return !!lock && !this.unlocked && !this.studio && lock > Date.now();
  }

  /* ---- renderer ---- */

  setupRenderer() {
    const renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer = renderer;
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = VSMShadowMap;

    this.scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const room = new StudioEnvironment();
    const soft = pmrem.fromScene(room, 0.04).texture;
    // Glossy finishes need sharper reflections: photograph the lit studio at a higher resolution.
    const photograph = (size) => {
      const photo = new WebGLCubeRenderTarget(this.quality.low ? 256 : size, { type: HalfFloatType });
      new CubeCamera(0.1, 100, photo).update(renderer, room);
      const { texture } = pmrem.fromCubemap(photo.texture);
      photo.dispose();
      return texture;
    };
    room.addPaperLights();
    const paper = photograph(256);
    room.addRibbonLights();
    const gloss = photograph(512);
    this.scene.environment = soft;
    setReflections({ soft, paper, gloss });
    room.dispose();
    pmrem.dispose();
    this.camera = new PerspectiveCamera(40, 1, 0.35, 60);

    const key = new DirectionalLight(0xffffff, 2.4);
    this.key = key;
    key.position.set(-1.8, 6, 2.6);
    key.castShadow = true;
    key.shadow.mapSize.set(this.quality.shadow, this.quality.shadow);
    Object.assign(key.shadow.camera, { left: -2.8, right: 2.8, top: 2.8, bottom: -2.8, near: 1, far: 14 });
    Object.assign(key.shadow, { bias: -6e-4, normalBias: 0.02, radius: 10, blurSamples: 16 });
    this.hemi = new HemisphereLight(0xffffff, 0x888888, 0.5);
    this.scene.add(key, key.target, this.hemi);

    this.floor = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: 0.2 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = BOX.floorY;
    this.floor.receiveShadow = true;
    this.blob = new Mesh(
      new PlaneGeometry(3.4, 3.4),
      new MeshBasicMaterial({
        map: new CanvasTexture(contactShadowCanvas()),
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      }),
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.position.y = BOX.floorY + 0.002;
    this.scene.add(this.floor, this.blob);

    this.resize();
    addEventListener('resize', () => this.resize());
  }

  applyTheme(theme) {
    const { light, stage } = theme;
    const dark = theme.id === 'midnight';
    this.renderer.toneMappingExposure = light.exposure;
    this.scene.environmentIntensity = light.env;
    this.key.color.set(light.keyColor);
    this.key.intensity = light.key;
    this.hemi.color.set(stage.top);
    this.hemi.groundColor.set(stage.bottom);
    this.hemi.intensity = light.fill;
    this.floor.material.opacity = dark ? 0.35 : 0.2;
    const vars = {
      '--stage-top': stage.top,
      '--stage-bottom': stage.bottom,
      '--stage-glow': stage.glow,
      '--ink': stage.ink,
      '--accent': theme.cta.bg,
      '--on-accent': theme.cta.ink,
      '--accent-text': dark ? mixColors(theme.cta.bg, '#ffffff', 0.5) : theme.cta.bg,
    };
    for (const [name, value] of Object.entries(vars)) document.documentElement.style.setProperty(name, value);
    document.body.dataset.dark = dark ? '1' : '0';
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    const aspect = this.width / this.height;
    this.renderer.setPixelRatio(this.quality.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.85 ? 44 : 34;
    this.camera.updateProjectionMatrix();
    this.touchRadius = this.quality.coarse ? 34 : 22;
    this.compactLandscape = aspect > 1.2 && this.height < 600;
  }

  /* ---- camera ---- */

  setCameraMode(mode) {
    if (this.camMode !== 'studio') this.camMode = mode;
  }

  fitDistance(mode) {
    const { fov, aspect } = this.camera;
    const narrow = aspect < 0.85;
    const tanV = Math.tan(MathUtils.degToRad(fov) / 2);
    const [fillX, fillY] = {
      studio: narrow ? [0.62, 0.3] : [0.5, 0.55],
      inside: [0.86, 0.62],
      wrapped: [0.74, 0.5],
    }[mode];
    const tall = mode === 'inside' ? 2.2 : 2.3;
    return Math.max(2.55 / fillX / 2 / (tanV * aspect), tall / fillY / 2 / tanV);
  }

  /** While the keyboard is open the gift has less room above the panel. */
  typingScale() {
    const usual = this.camera.aspect < 0.85 ? 0.37 : 0.8;
    return this.typing ? clamp(this.typing.height / (this.height * usual), 0.3, 1) : 1;
  }

  updateCamera(dt) {
    const { cam, camera, parallax: p } = this;
    const narrow = camera.aspect < 0.85;
    const goal = CAMERA[this.camMode];
    const speed = prefersReducedMotion() ? 20 : 2.2;
    cam.elev = damp(cam.elev, goal.elev, speed, dt);
    cam.ty = damp(cam.ty, (narrow && goal.narrowTy) || goal.ty, speed, dt);
    this.shrink = damp(this.shrink, this.typingScale(), 10, dt);
    cam.dist = damp(cam.dist, (this.fitDistance(this.camMode) * cam.zoom) / this.shrink, this.typing ? 8 : speed, dt);
    // In the studio the panel covers part of the screen: move the gift out from under it.
    const studio = this.camMode === 'studio';
    const above = this.typing ? 0.5 - (this.typing.top + this.typing.height * 0.52) / this.height : 0.27;
    cam.offY = damp(cam.offY, studio && (narrow || this.typing) ? above : 0, this.typing ? 12 : 6, dt);
    cam.offX = damp(cam.offX, studio && !narrow ? 0.23 : 0, 6, dt);
    p.x = damp(p.x, p.tx, 3, dt);
    p.y = damp(p.y, p.ty, 3, dt);
    const elev = cam.elev + p.y * 0.05;
    const az = p.x * 0.08;
    camera.position.set(
      Math.sin(az) * Math.cos(elev) * cam.dist,
      cam.ty + Math.sin(elev) * cam.dist,
      Math.cos(az) * Math.cos(elev) * cam.dist,
    );
    camera.lookAt(new Vector3(0, cam.ty, 0));
    const { width, height } = this;
    if (Math.abs(cam.offX) > 0.001 || Math.abs(cam.offY) > 0.001) {
      camera.setViewOffset(width, height, cam.offX * width, cam.offY * height, width, height);
    } else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  }

  /* ---- from the screen to the scene and back ---- */

  aim(x, y) {
    const point = new Vector2((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1);
    this.raycaster.setFromCamera(point, this.camera);
    return this.raycaster;
  }

  raycast(x, y, objects, recursive = false) {
    const targets = objects.filter((object) => object && object.visible !== false);
    const hits = this.aim(x, y).intersectObjects(targets, recursive);
    return hits.find((hit) => isVisible(hit.object)) || null;
  }

  raycastAll(x, y, objects) {
    return this.aim(x, y)
      .intersectObjects(objects, false)
      .filter((hit) => isVisible(hit.object));
  }

  worldOnPlane(x, y, point) {
    const { ray } = this.aim(x, y);
    const normal = this.camera.getWorldDirection(new Vector3());
    const plane = new Plane().setFromNormalAndCoplanarPoint(normal, point);
    return ray.intersectPlane(plane, new Vector3()) || point.clone();
  }

  toScreen(point) {
    const p = point.clone().project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.width, y: (-p.y * 0.5 + 0.5) * this.height };
  }

  pixelsToWorld(pixels, point) {
    const distance = point.distanceTo(this.camera.position);
    return (pixels * 2 * distance * Math.tan(MathUtils.degToRad(this.camera.fov) / 2)) / this.height;
  }

  worldToPixels(length, point) {
    return length / this.pixelsToWorld(1, point);
  }

  /* ---- input ---- */

  bindInput() {
    const { canvas } = this;
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener('pointerdown', (event) => this.onDown(event));
    canvas.addEventListener('pointermove', (event) => this.onMove(event));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(type, (event) => this.onUp(event));
    }
    canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        this.cam.zoom = clamp(this.cam.zoom * Math.exp(event.deltaY * 0.0012), ...ZOOM);
      },
      { passive: false },
    );
    addEventListener('keydown', (event) => this.onKey(event));
    const tilt = window.DeviceOrientationEvent;
    if (tilt && typeof tilt.requestPermission !== 'function') {
      addEventListener('deviceorientation', (event) => {
        if (event.gamma == null) return;
        this.parallax.tx = clamp(event.gamma / 30, -1, 1);
        this.parallax.ty = clamp((event.beta - 50) / 40, -1, 1);
      });
    }
    document.addEventListener('visibilitychange', () => {
      this.last = performance.now();
    });
  }

  onDown(event) {
    const { clientX: x, clientY: y } = event;
    this.canvas.setPointerCapture(event.pointerId);
    this.sound.ensure();
    this.pointers.set(event.pointerId, { x, y });
    this.lastMove = performance.now();
    this.tapped = this.pointers.size === 1 && this.studio && !this.exp.cardView ? { x, y, far: 0 } : null;
    if (this.pointers.size === 1) {
      const turning = event.button === 2 || event.shiftKey || event.altKey;
      this.gesture = !turning && this.exp && this.exp.down(x, y) ? 'interact' : 'rotate';
    } else if (this.pointers.size === 2) {
      if (this.gesture === 'interact') this.exp.cancel();
      if (this.gesture === 'rotate') this.exp.rotateEnd();
      this.gesture = 'multi';
      this.pinch = { ...this.pinchState(), zoom: this.cam.zoom };
    }
  }

  pinchState() {
    const [a, b] = [...this.pointers.values()];
    return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  onMove(event) {
    const { clientX: x, clientY: y } = event;
    if (event.pointerType === 'mouse' && !this.pointers.size) {
      this.parallax.tx = (x / this.width - 0.5) * 2;
      this.parallax.ty = (y / this.height - 0.5) * 2;
    }
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer) return;
    const now = performance.now();
    const dt = Math.max(0.001, (now - this.lastMove) / 1000);
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    if (this.tapped) this.tapped.far = Math.max(this.tapped.far, Math.hypot(x - this.tapped.x, y - this.tapped.y));
    pointer.x = x;
    pointer.y = y;
    this.lastMove = now;
    if (this.gesture === 'interact') this.exp.move(x, y, dt);
    else if (this.gesture === 'rotate') this.exp.rotateBy(dx, dy, dt);
    else if (this.gesture === 'multi' && this.pointers.size >= 2) {
      const { cx, cy, d } = this.pinchState();
      this.exp.rotateBy(cx - this.pinch.cx, cy - this.pinch.cy, dt);
      this.cam.zoom = clamp(this.pinch.zoom * (this.pinch.d / Math.max(20, d)), ...ZOOM);
      Object.assign(this.pinch, { cx, cy });
    }
  }

  onUp(event) {
    if (!this.pointers.delete(event.pointerId)) return;
    if (this.gesture === 'interact') this.exp.up();
    if (this.gesture === 'rotate' || this.gesture === 'multi') this.exp.rotateEnd();
    this.gesture = null;
    if (this.tapped && this.tapped.far < 9) {
      const part = this.exp.partAt(this.tapped.x, this.tapped.y);
      if (part) this.ui.studio.openSection(part);
    }
    this.tapped = null;
  }

  onKey(event) {
    const busy = event.target.closest && event.target.closest('input, textarea, button, a, select, dialog');
    if (busy || !this.exp || this.studio) return;
    const turn = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[event.key];
    if (turn) {
      this.exp.rotateBy(...turn, 0.05);
      this.exp.rotateEnd();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.exp.autoAdvance();
    }
  }

  /* ---- loop ---- */

  loop() {
    this.last = performance.now();
    this.perf = { frames: 0, time: 0, checks: 0 };
    const tick = () => {
      requestAnimationFrame(tick);
      if (document.hidden) return;
      const now = performance.now();
      const dt = Math.min(1 / 20, (now - this.last) / 1000);
      this.last = now;
      this.frame(dt);
      this.adapt(dt);
    };
    requestAnimationFrame(tick);
  }

  frame(dt) {
    this.exp.step(dt);
    this.updateCamera(dt);
    const { position } = this.exp.gift;
    this.blob.scale.setScalar(1 + position.y * 0.6);
    this.blob.material.opacity = (this.exp.flags.lidOff ? 0.45 : 0.55) - position.y * 0.8;
    this.blob.position.x = position.x;
    this.blob.position.z = position.z;
    this.renderer.render(this.scene, this.camera);
  }

  /** Lowers the resolution if the first seconds do not run smoothly. */
  adapt(dt) {
    const { perf, quality } = this;
    if (perf.checks > 2) return;
    perf.frames++;
    perf.time += dt;
    if (perf.frames < 120) return;
    if (perf.time / perf.frames > 1 / 42 && quality.dpr > 1) {
      quality.dpr = Math.max(1, quality.dpr - 0.4);
      this.resize();
    }
    Object.assign(perf, { frames: 0, time: 0, checks: perf.checks + 1 });
  }
}

function detectQuality() {
  const low = (navigator.deviceMemory || 4) <= 3 || (navigator.hardwareConcurrency || 4) <= 4;
  return {
    low,
    ppu: low ? 230 : 300, // texture pixels per scene unit
    dpr: Math.min(window.devicePixelRatio || 1, low ? 1.6 : 2),
    shadow: low ? 1024 : 2048,
    coarse: matchMedia('(pointer: coarse)').matches,
  };
}

function savedDraft() {
  const draft = emptyDraft();
  try {
    const stored = JSON.parse(load('draft'));
    if (!stored || typeof stored !== 'object') return draft;
    Object.assign(draft, stored, { sig: decodeSignature(stored.sig) });
    for (const key of ['to', 'from', 'title', 'msg', 'url', 'secret', 'pt']) draft[key] = String(draft[key] || '');
    if (!Object.hasOwn(STYLES, draft.style)) draft.style = 'atelier';
    draft.tx = { ...draft.tx };
    for (const slot of NAME_TEXTS) delete draft.tx[slot];
    return draft;
  } catch {
    return emptyDraft();
  }
}
