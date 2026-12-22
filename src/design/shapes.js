/** Small vector motifs used by the wrapping-paper patterns. */

export function drawStar(e, t, i, r, a = 0) {
  e.save();
  e.translate(t, i);
  e.rotate(a);
  e.beginPath();
  for (let n = 0; n < 8; n++) {
    const s = (n / 8) * Math.PI * 2;
    const o = n % 2 === 0 ? r : r * 0.22;
    e.lineTo(Math.cos(s) * o, Math.sin(s) * o);
  }
  e.closePath();
  e.fill();
  e.restore();
}

export function drawSprig(e, t, i, r, a, n) {
  e.save();
  e.translate(t, i);
  e.rotate(a);
  e.lineWidth = Math.max(1, r * 0.05);
  e.lineCap = 'round';
  e.beginPath();
  e.moveTo(0, 0);
  e.quadraticCurveTo(r * 0.15, -r * 0.5, 0, -r);
  e.stroke();
  for (let s = 1; s <= 4; s++) {
    const o = s / 5;
    const l = -r * o;
    const h = Math.sin(o * Math.PI) * r * 0.08;
    for (let c of [-1, 1]) {
      e.save();
      e.translate(h, l);
      e.rotate(c * (0.9 - o * 0.3));
      e.beginPath();
      e.ellipse(0, -r * 0.09, r * 0.035, r * 0.1, 0, 0, Math.PI * 2);
      e.fill();
      e.restore();
    }
  }
  e.beginPath();
  e.arc(0, -r * 1.02, r * 0.04, 0, Math.PI * 2);
  e.fill();
  e.restore();
}

export function drawFirTwig(e, t, i, r, a) {
  e.save();
  e.translate(t, i);
  e.rotate(a);
  e.lineCap = 'round';
  e.lineWidth = Math.max(1, r * 0.03);
  e.beginPath();
  e.moveTo(0, 0);
  e.bezierCurveTo(r * 0.1, -r * 0.35, -r * 0.05, -r * 0.7, r * 0.05, -r);
  e.stroke();
  const n = 9;
  for (let s = 1; s < n; s++) {
    const o = s / n;
    const l = -r * o;
    const h = Math.sin(o * 3) * r * 0.03;
    const c = r * 0.26 * (1 - o * 0.75);
    for (let d of [-1, 1]) {
      e.beginPath();
      e.moveTo(h, l);
      e.quadraticCurveTo(h + d * c * 0.6, l - c * 0.1, h + d * c, l - c * 0.45);
      e.stroke();
    }
  }
  e.restore();
}

export function drawLeafBranch(e, t, i, r, a) {
  e.save();
  e.translate(t, i);
  e.rotate(a);
  e.lineCap = 'round';
  e.lineWidth = Math.max(1, r * 0.025);
  e.beginPath();
  e.moveTo(0, 0);
  e.lineTo(0, -r);
  e.stroke();
  for (let n = 0; n < 14; n++) {
    const s = n / 14;
    const o = -r * s * 0.95 - r * 0.05;
    const l = r * 0.16;
    for (let h of [-1, 1]) {
      e.beginPath();
      e.moveTo(0, o);
      e.lineTo(h * l, o - l * 0.7);
      e.stroke();
    }
  }
  e.restore();
}
