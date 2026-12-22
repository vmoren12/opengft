/** Photo-studio lighting used for reflections (based on three.js RoomEnvironment). */
import {
  BackSide,
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Scene,
} from 'three';

export const StudioEnvironment = class extends Scene {
  constructor() {
    super();
    const e = new BoxGeometry();
    e.deleteAttribute('uv');
    const t = new MeshStandardMaterial({
      side: BackSide,
    });
    const i = new MeshStandardMaterial();
    const r = new PointLight(16777215, 900, 28, 2);
    r.position.set(0.418, 16.199, 0.3);
    this.add(r);
    const a = new Mesh(e, t);
    a.position.set(-0.757, 13.219, 0.717);
    a.scale.set(31.713, 28.305, 28.591);
    this.add(a);
    const n = new Mesh(e, i);
    n.position.set(-10.906, 2.009, 1.846);
    n.rotation.set(0, -0.195, 0);
    n.scale.set(2.328, 7.905, 4.651);
    this.add(n);
    const s = new Mesh(e, i);
    s.position.set(-5.607, -0.754, -0.758);
    s.rotation.set(0, 0.994, 0);
    s.scale.set(1.97, 1.534, 3.955);
    this.add(s);
    const o = new Mesh(e, i);
    o.position.set(6.167, 0.857, 7.803);
    o.rotation.set(0, 0.561, 0);
    o.scale.set(3.927, 6.285, 3.687);
    this.add(o);
    const l = new Mesh(e, i);
    l.position.set(-2.017, 0.018, 6.124);
    l.rotation.set(0, 0.333, 0);
    l.scale.set(2.002, 4.566, 2.064);
    this.add(l);
    const h = new Mesh(e, i);
    h.position.set(2.291, -0.756, -2.621);
    h.rotation.set(0, -0.286, 0);
    h.scale.set(1.546, 1.552, 1.496);
    this.add(h);
    const c = new Mesh(e, i);
    c.position.set(-2.193, -0.369, -5.547);
    c.rotation.set(0, 0.516, 0);
    c.scale.set(3.875, 3.487, 2.986);
    this.add(c);
    const d = new Mesh(e, lightPanel(50));
    d.position.set(-16.116, 14.37, 8.208);
    d.scale.set(0.1, 2.428, 2.739);
    this.add(d);
    const u = new Mesh(e, lightPanel(50));
    u.position.set(-16.109, 18.021, -8.207);
    u.scale.set(0.1, 2.425, 2.751);
    this.add(u);
    const p = new Mesh(e, lightPanel(17));
    p.position.set(14.904, 12.198, -1.832);
    p.scale.set(0.15, 4.265, 6.331);
    this.add(p);
    const v = new Mesh(e, lightPanel(43));
    v.position.set(-0.462, 8.89, 14.52);
    v.scale.set(4.38, 5.441, 0.088);
    this.add(v);
    const f = new Mesh(e, lightPanel(20));
    f.position.set(3.235, 11.486, -12.541);
    f.scale.set(2.5, 2, 0.1);
    this.add(f);
    const g = new Mesh(e, lightPanel(100));
    g.position.set(0, 20, 0);
    g.scale.set(1, 0.1, 1);
    this.add(g);
  }
  /** A tilted panel of light, aimed at the gift. */
  addPanel(azimuth, elevation, distance, width, height, intensity) {
    const panel = new Mesh(new BoxGeometry(width, height, 0.01), lightPanel(intensity));
    panel.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, azimuth);
    panel.lookAt(0, 0, 0);
    panel.rotateZ(0.32);
    this.add(panel);
  }
  /** Few, wide and dim: glossy paper shows one gentle gleam per side as the gift turns. */
  addPaperLights() {
    for (let i = 0; i < 7; i++) {
      this.addPanel((i / 7) * Math.PI * 2 + 0.25, -0.34, 1.7, 0.2, 1.5, 2.5);
    }
    this.addPanel(Math.PI + 0.12, 0.38, 4, 0.42, 2.8, 2.7);
  }
  /**
   * Narrow, bright strips at the height the gift reflects towards the camera: low for its
   * sides, high for its top. They give a glossy ribbon its metallic glints.
   */
  addRibbonLights() {
    const strip = (...where) => this.addPanel(...where);
    for (let i = 0; i < 18; i++) {
      const azimuth = (i / 18) * Math.PI * 2;
      strip(azimuth, -0.34, 1.7, 0.055, 0.95, 19);
      strip(azimuth + 0.045, -0.34, 1.7, 0.014, 0.95, 19);
    }
    for (const azimuth of [-0.2, -0.15, 0.06, 0.2]) strip(Math.PI + azimuth, 0.38, 4, 0.12, 2.6, 15);
  }
  dispose() {
    const e = new Set();
    this.traverse((t) => {
      if (t.isMesh) {
        e.add(t.geometry);
        e.add(t.material);
      }
    });
    for (let t of e) {
      t.dispose();
    }
  }
};

function lightPanel(e) {
  const t = new MeshBasicMaterial();
  t.color.setScalar(e);
  return t;
}
