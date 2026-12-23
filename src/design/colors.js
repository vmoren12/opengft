/** Colour helpers. */
import { Color } from 'three';

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const COLOR_KEYS = [
  'cta', 'paper', 'motif', 'ribbon', 'seal', 'wax', 'box', 'lidc', 'box1c', 'box2c', 'env', 'tag', 'tagink', 'cord', 'bg', 'ink', 'acc',
];

export const luminance = (e) => {
  const t = new Color(e);
  return 0.2126 * t.r + 0.7152 * t.g + 0.0722 * t.b;
};

export const mixColors = (e, t, i) => {
  const r = (a, n) => parseInt(a.slice(1 + n * 2, 3 + n * 2), 16);
  return (
    '#' +
    [0, 1, 2]
      .map((a) =>
        Math.round(r(e, a) + (r(t, a) - r(e, a)) * i)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};

export const readableInk = (e) => (luminance(e) > 0.3 ? mixColors(e, '#1a1014', 0.82) : '#fdf8ef');
