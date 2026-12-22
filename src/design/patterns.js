/** Wrapping-paper patterns. */
import { giftText } from '../i18n/index.js';
import { FONT_SCRIPT, FONT_SERIF } from './canvas.js';
import { mixColors } from './colors.js';
import { STAMPS } from './options.js';
import { STYLES } from './styles.js';
import { initialOf } from './texts.js';

const eachCell = (e, t, i, r, a) => {
  for (let n = -1, s = 0; n * i < t + i; n++, s++) {
    for (let o = -1; o * i < e + i; o++) {
      a(o * i + (s % 2) * i * 0.5, n * i, o, n, s);
    }
  }
};

export const PATTERNS = [
  {
    id: 'auto',
  },
  {
    id: 'ramas',
    f(...e) {
      STYLES.atelier.drawPattern.apply(this, e);
    },
  },
  {
    id: 'bosque',
    f(...e) {
      STYLES.nordic.drawPattern.apply(this, e);
    },
  },
  {
    id: 'cielo',
    f(...e) {
      STYLES.midnight.drawPattern.apply(this, e);
    },
  },
  {
    id: 'ondas',
    f(...e) {
      STYLES.candy.drawPattern.apply(this, e);
    },
  },
  {
    id: 'lunares',
    f(e, t, i, r) {
      e.fillStyle = this.paper.motif;
      eachCell(t, i, 0.2 * r, 0, (a, n) => {
        e.beginPath();
        e.arc(a, n, 0.04 * r, 0, 7);
        e.fill();
      });
    },
  },
  {
    id: 'rayas',
    f(e, t, i, r) {
      e.fillStyle = this.paper.motif;
      for (let a = 0; a < t; a += 0.17 * r) {
        e.fillRect(a, 0, 0.07 * r, i);
        e.globalAlpha = 0.5;
        e.fillRect(a + 0.1 * r, 0, 0.012 * r, i);
        e.globalAlpha = 1;
      }
    },
  },
  {
    id: 'cuadros',
    f(e, t, i, r) {
      e.fillStyle = this.paper.motif;
      const a = 0.36 * r;
      for (let n = 0; n < t; n += a) {
        e.globalAlpha = 0.34;
        e.fillRect(n, 0, a * 0.34, i);
        e.globalAlpha = 0.9;
        e.fillRect(n + a * 0.66, 0, a * 0.03, i);
      }
      for (let n = 0; n < i; n += a) {
        e.globalAlpha = 0.34;
        e.fillRect(0, n, t, a * 0.34);
        e.globalAlpha = 0.9;
        e.fillRect(0, n + a * 0.66, t, a * 0.03);
      }
      e.globalAlpha = 1;
    },
  },
  {
    id: 'corazones',
    f(e, t, i, r, a) {
      paintStampPattern(this, e, t, i, r, a, 'corazon', 1);
    },
  },
  {
    id: 'estrellas',
    f(e, t, i, r, a) {
      paintStampPattern(this, e, t, i, r, a, 'estrella', 1);
    },
  },
  {
    id: 'sello',
    f(e, t, i, r, a) {
      const n = this._d && this._d.stamp;
      paintStampPattern(this, e, t, i, r, a, n && n !== 'none' ? n : 'sol', 0);
    },
  },
  {
    id: 'confeti',
    f(e, t, i, r, a) {
      const n = [this.paper.motif, mixColors(this.paper.motif, '#ffffff', 0.45), this.ribbon.color];
      eachCell(t, i, 0.13 * r, 0, (s, o) => {
        e.save();
        e.translate(s + (a() - 0.5) * 0.1 * r, o + (a() - 0.5) * 0.1 * r);
        e.rotate(a() * 7);
        e.fillStyle = n[Math.floor(a() * 3)];
        if (a() < 0.35) {
          e.beginPath();
          e.arc(0, 0, 0.012 * r, 0, 7);
          e.fill();
        } else {
          e.fillRect(-0.025 * r, -0.008 * r, 0.05 * r, 0.016 * r);
        }
        e.restore();
      });
    },
  },
  {
    id: 'iniciales',
    f(e, t, i, r) {
      const a = this._d || {};
      const n = initialOf(a.to || 'T');
      const s = initialOf(a.from || 'A');
      e.fillStyle = this.paper.motif;
      e.textAlign = 'center';
      e.textBaseline = 'middle';
      e.font = `${Math.round(0.13 * r)}px ${FONT_SERIF}`;
      eachCell(t, i, 0.24 * r, 0, (o, l, h, c) => e.fillText((h + c) & 1 ? n : s, o, l));
    },
  },
  {
    id: 'texto',
    f(e, t, i, r) {
      const a = (this._d && this._d.pt) || giftText(this._d && this._d.lang, 'pt');
      e.save();
      e.fillStyle = this.paper.motif;
      e.font = `${Math.round(0.15 * r)}px ${FONT_SCRIPT}`;
      e.strokeStyle = this.paper.motif;
      e.lineWidth = 0.002 * r;
      e.textBaseline = 'middle';
      e.rotate(-0.32);
      const n = e.measureText(a).width + 0.09 * r;
      for (let s = -i, o = 0; s < i + t; s += 0.17 * r, o++) {
        for (let l = -i - n + (o % 2) * n * 0.5; l < t + i; l += n) {
          e.fillText(a, l, s);
          e.strokeText(a, l, s);
        }
      }
      e.restore();
    },
  },
  {
    id: 'liso',
    f() {},
  },
];

function paintStampPattern(e, t, i, r, a, n, s, o) {
  const l = new Path2D(STAMPS[s]);
  t.save();
  t.lineCap = t.lineJoin = 'round';
  eachCell(i, r, 0.25 * a, 0, (h, c) => {
    const d = ((0.085 + n() * 0.035) * a) / 32;
    t.save();
    t.translate(h, c);
    t.rotate((n() - 0.5) * 0.7);
    t.scale(d, d);
    t.translate(-16, -16);
    t.fillStyle = t.strokeStyle = e.paper.motif;
    t.lineWidth = 2;
    if (o) {
      t.fill(l);
    } else {
      t.stroke(l);
    }
    t.restore();
  });
  t.restore();
}
