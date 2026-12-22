/** The wrapping styles: paper, ribbon, box, card and light of each one. */
import { drawFirTwig, drawLeafBranch, drawSprig, drawStar } from './shapes.js';

export const STYLES = {
  atelier: {
    id: 'atelier',
    accent: '#e5173f',
    stage: {
      top: '#cdd5d8',
      bottom: '#b3bec3',
      glow: 'rgba(255,248,236,0.55)',
      ink: '#2b2a2c',
    },
    paper: {
      base: '#e5173f',
      base2: '#c20f33',
      back: '#fbf8f3',
      motif: '#f8dc9a',
    },
    drawPattern(e, t, i, r, a) {
      const n = 0.34 * r;
      e.fillStyle = this.paper.motif;
      e.strokeStyle = this.paper.motif;
      for (let s = -1, o = 0; s * n < i + n; s++, o++) {
        for (let l = -1; l * n < t + n; l++) {
          const h = l * n + (o % 2) * n * 0.5 + (a() - 0.5) * n * 0.12;
          const c = s * n * 0.9 + (a() - 0.5) * n * 0.12;
          e.globalAlpha = 0.75 + a() * 0.25;
          const d = (l * 7 + s * 3 + 99) % 3;
          if (d === 0) {
            drawStar(e, h, c, n * 0.09, a() * 0.6);
          } else {
            if (d === 1) {
              drawSprig(e, h, c + n * 0.12, n * 0.32, (a() - 0.5) * 1.2, a);
            } else {
              e.beginPath();
              e.arc(h, c, n * 0.018, 0, Math.PI * 2);
              e.fill();
              e.beginPath();
              e.arc(h + n * 0.07, c + n * 0.04, n * 0.012, 0, Math.PI * 2);
              e.fill();
            }
          }
        }
      }
      e.globalAlpha = 1;
    },
    ribbon: {
      color: '#e6cf9f',
      sheenColor: '#fffaf0',
      roughness: 0.27,
      metalness: 0.08,
      clearcoat: 0.15,
      anisotropy: 0.75,
      width: 0.15,
      kind: 'satin',
    },
    box: {
      color: '#e9dfcc',
      lining: '#e5173f',
      liningMotif: '#c99e5b',
      ink: '#b9a789',
      roughness: 0.82,
      foil: ['#a77d36', '#f1dca0', '#b48a44'],
    },
    tissue: '#f4ead8',
    shreds: ['#e8d3a8', '#d7bc87', '#f3e9d7'],
    wax: '#e5173f',
    card: {
      bg: '#f6efe3',
      ink: '#3a1218',
      accent: '#93692a',
      back: '#e5173f',
    },
    envelope: {
      color: '#e4d8c4',
      ink: '#5a2a2f',
      liner: '#e5173f',
    },
    tag: {
      bg: '#f3ead9',
      ink: '#4a1a20',
      string: '#c9a56a',
    },
    confetti: ['#d9b56e', '#f1e4c6', '#e5173f', '#e9c98d', '#ffffff'],
    light: {
      env: 0.85,
      key: 2.4,
      keyColor: '#fff3e2',
      exposure: 1,
      fill: 0.5,
    },
  },
  nordic: {
    id: 'nordic',
    accent: '#23694a',
    stage: {
      top: '#dcded6',
      bottom: '#c6cbc0',
      glow: 'rgba(255,255,250,0.5)',
      ink: '#253026',
    },
    paper: {
      base: '#23694a',
      base2: '#1b573c',
      back: '#c9ae86',
      motif: '#bcd6b1',
    },
    drawPattern(e, t, i, r, a) {
      const n = 0.42 * r;
      e.strokeStyle = this.paper.motif;
      e.fillStyle = this.paper.motif;
      for (let s = -1, o = 0; s * n < i + n; s++, o++) {
        for (let l = -1; l * n < t + n; l++) {
          const h = l * n + (o % 2) * n * 0.5 + (a() - 0.5) * n * 0.25;
          const c = s * n * 0.85 + (a() - 0.5) * n * 0.25;
          e.globalAlpha = 0.55 + a() * 0.35;
          const d = Math.floor(a() * 3);
          if (d === 0) {
            drawFirTwig(e, h, c + n * 0.3, n * 0.62, (a() - 0.5) * 1.6);
          } else if (d === 1) {
            drawLeafBranch(e, h, c + n * 0.25, n * 0.5, (a() - 0.5) * 1.2);
          } else {
            for (let u = 0; u < 3; u++) {
              e.beginPath();
              e.arc(
                h + (a() - 0.5) * n * 0.3,
                c + (a() - 0.5) * n * 0.3,
                n * (0.012 + a() * 0.012),
                0,
                Math.PI * 2,
              );
              e.fill();
            }
          }
        }
      }
      e.globalAlpha = 1;
    },
    ribbon: {
      color: '#d4c09b',
      sheenColor: '#efe3c8',
      roughness: 0.88,
      metalness: 0,
      clearcoat: 0,
      anisotropy: 0,
      width: 0.07,
      kind: 'linen',
    },
    box: {
      color: '#b98d5f',
      lining: '#efe8da',
      liningMotif: '#23694a',
      ink: '#8a643f',
      roughness: 0.92,
    },
    tissue: '#f2efe6',
    shreds: ['#c49a6c', '#a87f53', '#dcc3a0'],
    wax: '#23694a',
    card: {
      bg: '#f1ece0',
      ink: '#22352a',
      accent: '#4f6b48',
      back: '#23694a',
    },
    envelope: {
      color: '#c79c6c',
      ink: '#3b2b1c',
      liner: '#23694a',
    },
    tag: {
      bg: '#e9e0cc',
      ink: '#2c3a2e',
      string: '#d4c09b',
    },
    confetti: ['#bcd6b1', '#efe8da', '#c49a6c', '#23694a', '#d4c09b'],
    light: {
      env: 0.8,
      key: 2.3,
      keyColor: '#fffaf0',
      exposure: 1,
      fill: 0.5,
    },
  },
  midnight: {
    id: 'midnight',
    accent: '#3a4db0',
    stage: {
      top: '#1b2443',
      bottom: '#0d1330',
      glow: 'rgba(120,150,230,0.25)',
      ink: '#e3e7f2',
    },
    paper: {
      base: '#3a4db0',
      base2: '#2c3b91',
      back: '#d8dbe4',
      motif: '#d6dbe8',
    },
    drawPattern(e, t, i, r, a) {
      const n = this.paper.motif;
      e.fillStyle = n;
      e.strokeStyle = n;
      const s = Math.floor(((t * i) / (r * r)) * 70);
      for (let l = 0; l < s; l++) {
        e.globalAlpha = 0.25 + a() * 0.6;
        e.beginPath();
        e.arc(a() * t, a() * i, 0.4 + a() * a() * 2.2, 0, Math.PI * 2);
        e.fill();
      }
      const o = Math.max(2, Math.floor(((t * i) / (r * r)) * 3));
      for (let l = 0; l < o; l++) {
        const h = a() * t;
        const c = a() * i;
        const d = [];
        const u = 4 + Math.floor(a() * 4);
        let p = h;
        let v = c;
        for (let f = 0; f < u; f++) {
          p += (a() - 0.5) * r * 0.35;
          v += (a() - 0.5) * r * 0.3;
          d.push([p, v]);
        }
        e.globalAlpha = 0.45;
        e.lineWidth = Math.max(0.8, r * 0.003);
        e.beginPath();
        d.forEach(([f, g], m) => (m ? e.lineTo(f, g) : e.moveTo(f, g)));
        e.stroke();
        e.globalAlpha = 0.95;
        d.forEach(([f, g], m) => drawStar(e, f, g, r * (m % 3 === 0 ? 0.03 : 0.018), a()));
      }
      for (let l = 0; l < Math.max(1, Math.floor(((t * i) / (r * r)) * 0.6)); l++) {
        const h = a() * t;
        const c = a() * i;
        const d = r * 0.05;
        e.globalAlpha = 0.85;
        e.beginPath();
        e.arc(h, c, d, 0, Math.PI * 2);
        e.fill();
        e.globalCompositeOperation = 'source-atop';
        e.fillStyle = this.paper.base;
        e.beginPath();
        e.arc(h + d * 0.45, c - d * 0.2, d * 0.9, 0, Math.PI * 2);
        e.fill();
        e.globalCompositeOperation = 'source-over';
        e.fillStyle = n;
      }
      e.globalAlpha = 1;
    },
    ribbon: {
      color: '#cfd4de',
      sheenColor: '#ffffff',
      roughness: 0.28,
      metalness: 0.75,
      clearcoat: 0.3,
      anisotropy: 0.85,
      width: 0.13,
      kind: 'satin',
    },
    box: {
      color: '#1c2544',
      lining: '#c9ced9',
      liningMotif: '#18234a',
      ink: '#aab3c8',
      roughness: 0.7,
      foil: ['#8d95a8', '#f4f6fb', '#9aa2b6'],
    },
    tissue: '#d9dde8',
    shreds: ['#c9ced9', '#8d97ad', '#e9ecf2'],
    wax: '#c3c8d4',
    card: {
      bg: '#18234a',
      ink: '#eef0f6',
      accent: '#c9ced9',
      back: '#111a3a',
    },
    envelope: {
      color: '#232f5a',
      ink: '#dfe3ee',
      liner: '#c9ced9',
    },
    tag: {
      bg: '#e4e7ee',
      ink: '#18234a',
      string: '#cfd4de',
    },
    confetti: ['#cfd4de', '#ffffff', '#8d97ad', '#f3d88a', '#6f7fb0'],
    light: {
      env: 0.6,
      key: 2,
      keyColor: '#dfe7ff',
      exposure: 1.05,
      fill: 0.35,
    },
  },
  candy: {
    id: 'candy',
    accent: '#d62e6c',
    stage: {
      top: '#f2e4a9',
      bottom: '#e6d385',
      glow: 'rgba(255,255,240,0.6)',
      ink: '#3a1a1c',
    },
    paper: {
      base: '#d62e6c',
      base2: '#bd225b',
      back: '#fbf3ee',
      motif: '#ffd3df',
    },
    drawPattern(e, t, i, r, a) {
      const n = this.paper.motif;
      e.strokeStyle = n;
      e.lineCap = 'round';
      const s = r * 0.32;
      e.lineWidth = r * 0.055;
      for (let o = -s; o < i + s * 2; o += s) {
        e.beginPath();
        for (let l = -10; l <= t + 10; l += 4) {
          const h = o + Math.sin((l / r) * 9) * r * 0.045;
          if (l < 0) {
            e.moveTo(l, h);
          } else {
            e.lineTo(l, h);
          }
        }
        e.stroke();
      }
      e.fillStyle = '#fbf3ee';
      for (let o = 0; o * s < i + s; o++) {
        for (let l = 0; l * s < t + s; l++) {
          if (a() < 0.5) {
            continue;
          }
          const h = l * s + s * 0.5 + Math.sin(o) * s * 0.1;
          const c = o * s + s * 0.5;
          e.beginPath();
          e.arc(h, c + Math.sin((h / r) * 9) * r * 0.045, r * 0.022, 0, Math.PI * 2);
          e.fill();
        }
      }
    },
    ribbon: {
      color: '#fff1f4',
      sheenColor: '#ffffff',
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 1,
      anisotropy: 0.6,
      width: 0.17,
      kind: 'satin',
    },
    box: {
      color: '#d62e6c',
      lining: '#f4c9c9',
      liningMotif: '#d62e6c',
      ink: '#8f1747',
      roughness: 0.55,
    },
    tissue: '#f8d6d4',
    shreds: ['#d62e6c', '#f4c9c9', '#ffffff'],
    wax: '#d62e6c',
    card: {
      bg: '#fbf3ee',
      ink: '#8f1747',
      accent: '#d62e6c',
      back: '#eec4c3',
    },
    envelope: {
      color: '#f6d1cf',
      ink: '#8f1747',
      liner: '#d62e6c',
    },
    tag: {
      bg: '#fbf3ee',
      ink: '#8f1747',
      string: '#fff1f4',
    },
    confetti: ['#d62e6c', '#ffffff', '#eec4c3', '#f2e4a9', '#ff7a8a'],
    light: {
      env: 0.9,
      key: 2.3,
      keyColor: '#fff5ea',
      exposure: 1,
      fill: 0.55,
    },
  },
};

export const STYLE_IDS = ['atelier', 'nordic', 'midnight', 'candy'];
