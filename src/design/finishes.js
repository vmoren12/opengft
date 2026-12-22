/** Matte, satin and glossy: how paper and ribbon respond to light. */
import { Color } from 'three';

/**
 * Three.js only honours envMapIntensity on materials with their own envMap; with the
 * scene's environment it is ignored. So every finish carries its reflections with it.
 */
const reflections = { soft: null, paper: null, gloss: null };
export const setReflections = (maps) => Object.assign(reflections, maps);

/**
 * Paper. Matte is dry and fibrous, with visible grain and no reflections.
 * Glossy is coated paper: smoother and deeper, with one broad, soft gleam.
 */
const PAPER = {
  mate: {
    roughness: 1,
    envMapIntensity: 0.55,
    bump: 1.7,
    clearcoat: 0,
    clearcoatRoughness: 1,
    sheen: 0.55,
    sheenRoughness: 0.95,
    tint: 0.9,
  },
  satin: {
    roughness: 0.46,
    envMapIntensity: 0.85,
    bump: 0.8,
    clearcoat: 0.3,
    clearcoatRoughness: 0.42,
    sheen: 0,
    sheenRoughness: 1,
    tint: 1,
  },
  brillo: {
    roughness: 0.5,
    envMapIntensity: 0.8,
    bump: 0.25,
    clearcoat: 0.8,
    clearcoatRoughness: 0.13,
    sheen: 0,
    sheenRoughness: 1,
    tint: 1,
  },
};

export function paperFinish(theme, bumpFactor = 1) {
  const f = PAPER[theme.pf] || PAPER.mate;
  return {
    color: new Color(f.tint, f.tint, f.tint),
    envMap: theme.pf === 'brillo' ? reflections.paper : reflections.soft,
    roughness: f.roughness,
    metalness: 0,
    envMapIntensity: f.envMapIntensity,
    bumpScale: f.bump * bumpFactor,
    clearcoat: f.clearcoat,
    clearcoatRoughness: f.clearcoatRoughness,
    sheen: f.sheen,
    sheenRoughness: f.sheenRoughness,
    sheenColor: new Color(theme.paper.base).lerp(new Color('#ffffff'), 0.35),
  };
}

/**
 * Ribbon: cotton (matte), satin, or polished metal (glossy). No clear coat here: on the
 * thin edges of the ribbon it renders as black dots.
 */
export function ribbonFinish(theme) {
  const r = theme.ribbon;
  const color = new Color(r.color);
  const envMap = theme.rf === 'brillo' ? reflections.gloss : reflections.soft;
  if (theme.rf === 'mate') {
    return {
      envMap,
      color: color.multiplyScalar(0.84),
      roughness: 1,
      metalness: 0,
      envMapIntensity: 0.5,
      sheen: 0.35,
      sheenColor: new Color(r.color),
      sheenRoughness: 1,
      anisotropy: 0,
    };
  }
  if (theme.rf === 'brillo') {
    return {
      envMap,
      color,
      roughness: 0.12,
      metalness: Math.max(r.metalness, 0.7),
      envMapIntensity: 1,
      sheen: 0,
      sheenColor: new Color(r.sheenColor),
      sheenRoughness: 0.4,
      anisotropy: 0.35,
      anisotropyRotation: Math.PI / 2,
    };
  }
  return {
    envMap,
    color,
    roughness: 0.46,
    metalness: r.metalness * 0.35,
    envMapIntensity: 0.8,
    sheen: 0.5,
    sheenColor: new Color(r.sheenColor),
    sheenRoughness: 0.4,
    anisotropy: Math.max(r.anisotropy * 0.7, 0.3),
    anisotropyRotation: Math.PI / 2,
  };
}
