/** Rounded box geometry (from the three.js examples). */
import { BoxGeometry, Vector3 } from 'three';

const scratchNormal = new Vector3();

function roundedUv(e, t, i, r, a, n) {
  const s = (2 * Math.PI * a) / 4;
  const o = Math.max(n - 2 * a, 0);
  const l = Math.PI / 4;
  scratchNormal.copy(t);
  scratchNormal[r] = 0;
  scratchNormal.normalize();
  const h = (0.5 * s) / (s + o);
  const c = 1 - scratchNormal.angleTo(e) / l;
  return Math.sign(scratchNormal[i]) === 1 ? c * h : o / (s + o) + h + h * (1 - c);
}

export const RoundedBoxGeometry = class extends BoxGeometry {
  constructor(e = 1, t = 1, i = 1, r = 2, a = 0.1) {
    r = r * 2 + 1;
    a = Math.min(e / 2, t / 2, i / 2, a);
    super(1, 1, 1, r, r, r);
    if (r === 1) {
      return;
    }
    const n = this.toNonIndexed();
    this.index = null;
    this.attributes.position = n.attributes.position;
    this.attributes.normal = n.attributes.normal;
    this.attributes.uv = n.attributes.uv;
    const s = new Vector3();
    const o = new Vector3();
    const l = new Vector3(e, t, i).divideScalar(2).subScalar(a);
    const h = this.attributes.position.array;
    const c = this.attributes.normal.array;
    const d = this.attributes.uv.array;
    const u = h.length / 6;
    const p = new Vector3();
    const v = 0.5 / r;
    for (let f = 0, g = 0; f < h.length; f += 3, g += 2) {
      switch (
        (s.fromArray(h, f),
        o.copy(s),
        (o.x -= Math.sign(o.x) * v),
        (o.y -= Math.sign(o.y) * v),
        (o.z -= Math.sign(o.z) * v),
        o.normalize(),
        (h[f + 0] = l.x * Math.sign(s.x) + o.x * a),
        (h[f + 1] = l.y * Math.sign(s.y) + o.y * a),
        (h[f + 2] = l.z * Math.sign(s.z) + o.z * a),
        (c[f + 0] = o.x),
        (c[f + 1] = o.y),
        (c[f + 2] = o.z),
        Math.floor(f / u))
      ) {
        case 0:
          p.set(1, 0, 0);
          d[g + 0] = roundedUv(p, o, 'z', 'y', a, i);
          d[g + 1] = 1 - roundedUv(p, o, 'y', 'z', a, t);
          break;
        case 1:
          p.set(-1, 0, 0);
          d[g + 0] = 1 - roundedUv(p, o, 'z', 'y', a, i);
          d[g + 1] = 1 - roundedUv(p, o, 'y', 'z', a, t);
          break;
        case 2:
          p.set(0, 1, 0);
          d[g + 0] = 1 - roundedUv(p, o, 'x', 'z', a, e);
          d[g + 1] = roundedUv(p, o, 'z', 'x', a, i);
          break;
        case 3:
          p.set(0, -1, 0);
          d[g + 0] = 1 - roundedUv(p, o, 'x', 'z', a, e);
          d[g + 1] = 1 - roundedUv(p, o, 'z', 'x', a, i);
          break;
        case 4:
          p.set(0, 0, 1);
          d[g + 0] = 1 - roundedUv(p, o, 'x', 'y', a, e);
          d[g + 1] = 1 - roundedUv(p, o, 'y', 'x', a, t);
          break;
        case 5:
          p.set(0, 0, -1);
          d[g + 0] = roundedUv(p, o, 'x', 'y', a, e);
          d[g + 1] = 1 - roundedUv(p, o, 'y', 'x', a, t);
          break;
      }
    }
  }
};
