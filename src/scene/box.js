/** Box dimensions and meshes for the box and its wrapping. */
import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { FONT_SERIF, createCanvas, engrave, fillBlock, fitBlock, paperBumpCanvas } from '../design/canvas.js';
import { paperFinish } from '../design/finishes.js';
import { brandOf, sizeOf, textOf } from '../design/texts.js';
import { boardCanvas, embossCanvas, liningCanvas, wrapFaceCanvas } from '../design/wrap-art.js';
import { RoundedBoxGeometry } from './rounded-box.js';

export const BOX = {
  W: 1.8,
  H: 1.12,
  D: 1.8,
  LID: 0.32,
  T: 0.03,
  paperOff: 0.012,
  radius: 0.018,
  seamY: 0.2,
  floorGap: 0.5,
};

BOX.PE = [BOX.W / 2 + BOX.paperOff, BOX.H / 2 + BOX.paperOff, BOX.D / 2 + BOX.paperOff];

BOX.floorY = -BOX.H / 2 - BOX.floorGap;

export let bumpTexture = null;

export function paperBumpTexture() {
  return (
    bumpTexture ||
    ((bumpTexture = new CanvasTexture(paperBumpCanvas())),
    (bumpTexture.wrapS = bumpTexture.wrapT = RepeatWrapping),
    bumpTexture)
  );
}

function boxFaces() {
  const [e, t, i] = BOX.PE;
  const r = (a, n, s) => new Vector3(a, n, s);
  return [
    {
      name: 'front',
      center: r(0, 0, i),
      u: r(1, 0, 0),
      v: r(0, -1, 0),
      su: e * 2,
      sv: t * 2,
      seamY: BOX.seamY,
    },
    {
      name: 'back',
      center: r(0, 0, -i),
      u: r(-1, 0, 0),
      v: r(0, -1, 0),
      su: e * 2,
      sv: t * 2,
    },
    {
      name: 'right',
      center: r(e, 0, 0),
      u: r(0, 0, -1),
      v: r(0, -1, 0),
      su: i * 2,
      sv: t * 2,
    },
    {
      name: 'left',
      center: r(-e, 0, 0),
      u: r(0, 0, 1),
      v: r(0, -1, 0),
      su: i * 2,
      sv: t * 2,
    },
    {
      name: 'top',
      center: r(0, t, 0),
      u: r(1, 0, 0),
      v: r(0, 0, 1),
      su: e * 2,
      sv: i * 2,
    },
    {
      name: 'bottom',
      center: r(0, -t, 0),
      u: r(1, 0, 0),
      v: r(0, 0, -1),
      su: e * 2,
      sv: i * 2,
    },
  ].map((a, n) => {
    a.index = n;
    a.normal = new Vector3().crossVectors(a.v, a.u);
    return a;
  });
}

export function buildWrap(e, t) {
  const i = t.ppu;
  const r = boxFaces();
  const a = new Group();
  const n = paperBumpTexture();
  for (let s of r) {
    const o = wrapFaceCanvas(e, s, i, 100 + s.index * 17);
    const l = createCanvas(o.width, o.height);
    l.getContext('2d').drawImage(o, 0, 0);
    s.canvas = o;
    s.ctx = o.getContext('2d', {
      willReadFrequently: false,
    });
    s.pristine = l;
    s.ppu = i;
    const h = new CanvasTexture(o);
    h.colorSpace = SRGBColorSpace;
    h.anisotropy = 4;
    s.tex = h;
    const c = new CanvasTexture(l);
    c.colorSpace = SRGBColorSpace;
    s.ptex = c;
    const d = n.clone();
    d.needsUpdate = true;
    d.repeat.set(s.su * 1.2, s.sv * 1.2);
    s.bumpTex = d;
    const u = new MeshPhysicalMaterial({
      ...paperFinish(e),
      map: h,
      bumpMap: d,
      alphaTest: 0.5,
    });
    s.mat = u;
    const p = new BufferGeometry();
    const v = s.u.clone().multiplyScalar(s.su / 2);
    const f = s.v.clone().multiplyScalar(s.sv / 2);
    const g = s.center;
    const m = [
      g.clone().sub(v).sub(f),
      g.clone().add(v).sub(f),
      g.clone().sub(v).add(f),
      g.clone().add(v).add(f),
    ];
    p.setAttribute(
      'position',
      new Float32BufferAttribute(
        m.flatMap((y) => [y.x, y.y, y.z]),
        3,
      ),
    );
    p.setAttribute('uv', new Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    p.setAttribute(
      'normal',
      new Float32BufferAttribute(
        [0, 1, 2, 3].flatMap(() => [s.normal.x, s.normal.y, s.normal.z]),
        3,
      ),
    );
    p.setIndex([0, 2, 1, 1, 2, 3]);
    const w = new Mesh(p, u);
    w.castShadow = true;
    w.receiveShadow = true;
    w.userData.face = s;
    s.mesh = w;
    a.add(w);
  }
  return {
    group: a,
    faces: r,
  };
}

export function buildBox(e, t, i) {
  const { W: r, H: a, D: n, LID: s, T: o } = BOX;
  const l = new Group();
  const h = new CanvasTexture(
    boardCanvas(e, 1.2, 1.2, 220, {
      seed: 4,
    }),
  );
  h.colorSpace = SRGBColorSpace;
  const c = new MeshStandardMaterial({
    map: h,
    roughness: e.box.roughness,
    metalness: e.id === 'midnight' ? 0.1 : 0,
  });
  const d = new CanvasTexture(liningCanvas(e, 1.8, 1.8, 260));
  d.colorSpace = SRGBColorSpace;
  const u = new MeshStandardMaterial({
    map: d,
    roughness: 0.85,
  });
  const p = 0.01;
  const v = (ie, _e, Ye, Be, je, Pt, V = c) => {
    const Ct = new RoundedBoxGeometry(ie, _e, Ye, 2, Math.min(p, ie / 2.2, _e / 2.2, Ye / 2.2));
    const $e = new Mesh(Ct, V);
    $e.position.set(Be, je, Pt);
    $e.castShadow = true;
    $e.receiveShadow = true;
    return $e;
  };
  const f = (ie, _e, Ye) => {
    const Be = new Mesh(new PlaneGeometry(ie, _e), Ye);
    Be.receiveShadow = true;
    return Be;
  };
  const g = new Group();
  const m = r - 0.024;
  const w = a - 0.05;
  const y = n - 0.024;
  const b = -a / 2 + w / 2;
  g.add(v(m, w, o, 0, b, y / 2 - o / 2));
  g.add(v(m, w, o, 0, b, -y / 2 + o / 2));
  g.add(v(o, w, y - 2 * o, m / 2 - o / 2, b, 0));
  g.add(v(o, w, y - 2 * o, -m / 2 + o / 2, b, 0));
  g.add(v(m - 2 * o, o, y - 2 * o, 0, -a / 2 + o / 2, 0));
  const T = m - 2 * o - 0.002;
  const S = y - 2 * o - 0.002;
  const M = w - o;
  const E = f(T, M, u);
  E.position.set(0, -a / 2 + o + M / 2, y / 2 - o - 0.001);
  E.rotation.y = Math.PI;
  g.add(E);
  const x = f(T, M, u);
  x.position.set(0, -a / 2 + o + M / 2, -y / 2 + o + 0.001);
  g.add(x);
  const _ = f(S, M, u);
  _.position.set(-m / 2 + o + 0.001, -a / 2 + o + M / 2, 0);
  _.rotation.y = Math.PI / 2;
  g.add(_);
  const A = f(S, M, u);
  A.position.set(m / 2 - o - 0.001, -a / 2 + o + M / 2, 0);
  A.rotation.y = -Math.PI / 2;
  g.add(A);
  const L = f(T, S, u);
  L.position.set(0, -a / 2 + o + 0.001, 0);
  L.rotation.x = -Math.PI / 2;
  g.add(L);
  // The front phrases are pressed into the board, like those of the lid.
  const D = createCanvas(1500, 680);
  let foilMap = null;
  const write = (part) => (g) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = part.font;
    fillBlock(g, part.block, 750, part.top);
  };
  {
    const ie = D.getContext('2d');
    const { col } = t;
    const [big, small] = [
      ['box1', 138, 400],
      ['box2', 66, 230],
    ].map(([slot, px, height]) => {
      const font = (size) => `400 ${size}px ${FONT_SERIF}`;
      const block = fitBlock(ie, textOf(t, slot), { size: px * sizeOf(t, slot), font, width: 1400, height });
      if (!textOf(t, slot)) Object.assign(block, { lines: [], height: 0 });
      return { block, font: ie.font, color: col[`${slot}c`] };
    });
    const gap = big.block.height && small.block.height ? 14 : 0;
    const top = (D.height - big.block.height - gap - small.block.height) / 2;
    small.top = top + big.block.height + gap;
    big.top = top;
    let ink = e.box.ink;
    if (e.box.foil) {
      ink = ie.createLinearGradient(200, 0, 1300, D.height);
      e.box.foil.forEach((stop, i) => ink.addColorStop(i / 2, stop));
      foilMap = createCanvas(D.width, D.height);
      const g = foilMap.getContext('2d');
      g.fillRect(0, 0, D.width, D.height);
      g.fillStyle = '#fff';
      for (const part of [big, small]) if (!part.color) write(part)(g);
    }
    engrave(ie, write(big), big.color || ink, 4);
    engrave(ie, write(small), small.color || ink, 2.4);
  }
  const k = new CanvasTexture(D);
  k.colorSpace = SRGBColorSpace;
  k.anisotropy = 4;
  const N = f(
    1.5,
    0.68,
    new MeshStandardMaterial({
      map: k,
      transparent: true,
      roughness: foilMap ? 0.42 : 0.8,
      metalness: foilMap ? 1 : 0,
      metalnessMap: foilMap && new CanvasTexture(foilMap),
      depthWrite: false,
    }),
  );
  N.position.set(0, -a / 2 + (a - s) * 0.47, y / 2 + 0.0015);
  g.add(N);
  l.add(g);
  const U = new Group();
  const H = new Group();
  U.add(H);
  H.add(v(r, o, n, 0, a / 2 - o / 2, 0));
  H.add(v(r, s, o, 0, a / 2 - s / 2, n / 2 - o / 2));
  H.add(v(r, s, o, 0, a / 2 - s / 2, -n / 2 + o / 2));
  H.add(v(o, s, n - 2 * o, r / 2 - o / 2, a / 2 - s / 2, 0));
  H.add(v(o, s, n - 2 * o, -r / 2 + o / 2, a / 2 - s / 2, 0));
  const B = f(r - 2 * o, n - 2 * o, u);
  B.position.set(0, a / 2 - o - 0.001, 0);
  B.rotation.x = Math.PI / 2;
  H.add(B);
  const lid = {
    mark: brandOf(t).trim(),
    phrase: textOf(t, 'lid'),
    phraseColor: t.col.lidc,
    scale: sizeOf(t, 'lid'),
  };
  const le = new CanvasTexture(boardCanvas(e, 1.8, 1.8, 400, { lid, seed: 8 }));
  le.colorSpace = SRGBColorSpace;
  le.anisotropy = 4;
  const me = embossCanvas(1.8, 1.8, 400, lid);
  const Y = new CanvasTexture(me);
  let ee = null;
  if (e.box.foil) {
    ee = new CanvasTexture(embossCanvas(1.8, 1.8, 400, lid, true));
  }
  const ue = new MeshStandardMaterial({
    map: le,
    bumpMap: Y,
    bumpScale: 2.2,
    roughness: e.box.roughness,
    metalness: ee ? 1 : 0,
    metalnessMap: ee,
  });
  const be = f(r - 0.006, n - 0.006, ue);
  be.position.set(0, a / 2 + 8e-4, 0);
  be.rotation.x = -Math.PI / 2;
  H.add(be);
  l.add(U);
  return {
    group: l,
    body: g,
    lid: U,
    lidInner: H,
    mats: [c, u, ue],
  };
}
