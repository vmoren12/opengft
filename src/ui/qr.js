/** QR codes as SVG paths and as canvas drawings. */
import qrcode from '../../vendor/qrcode.js';

const MAX_MODULES = 133; // denser codes are hard to scan from a screen

export function makeQr(text) {
  for (const level of ['M', 'L']) {
    try {
      const code = qrcode(0, level);
      code.addData(text);
      code.make();
      const count = code.getModuleCount();
      if (count <= MAX_MODULES) return { count, isDark: (row, col) => code.isDark(row, col) };
    } catch {
      /* too long for this correction level */
    }
  }
  return null;
}

/** Draws the code in an <svg><path/></svg>. Hides it and returns false if the text does not fit. */
export function renderQr(svg, text) {
  const qr = makeQr(text);
  svg.toggleAttribute('hidden', !qr);
  if (!qr) return false;
  let d = '';
  for (let row = 0; row < qr.count; row++) {
    for (let col = 0; col < qr.count; col++) if (qr.isDark(row, col)) d += `M${col},${row}h1v1h-1z`;
  }
  svg.setAttribute('viewBox', `-2 -2 ${qr.count + 4} ${qr.count + 4}`);
  svg.firstElementChild.setAttribute('d', d);
  return true;
}
