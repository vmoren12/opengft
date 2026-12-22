/** The voucher: a keepsake image with the card, the date and a QR code of the gift. */
import { cardCanvas } from '../design/card-art.js';
import { FONT_SANS, FONT_SERIF, createCanvas, fitFont } from '../design/canvas.js';
import { brandOf } from '../design/texts.js';
import { lang, t } from '../i18n/index.js';
import { makeQr } from './qr.js';

const W = 1080;
const H = 1920;

function paintStage(g, stage) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, stage.top);
  sky.addColorStop(1, stage.bottom);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H * 0.36, 0, W / 2, H * 0.36, H * 0.55);
  glow.addColorStop(0, stage.glow);
  glow.addColorStop(1, stage.glow.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
}

function paintQr(g, qr, x, y, side) {
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(x, y, side, side, 22);
  g.fill();
  const cell = Math.floor((side - 32) / qr.count);
  const offset = (side - cell * qr.count) / 2;
  g.fillStyle = '#1f1e1d';
  for (let row = 0; row < qr.count; row++) {
    for (let col = 0; col < qr.count; col++) {
      if (qr.isDark(row, col)) g.fillRect(x + offset + col * cell, y + offset + row * cell, cell, cell);
    }
  }
}

export function voucherCanvas(theme, gift, photo) {
  const canvas = createCanvas(W, H);
  const g = canvas.getContext('2d');
  paintStage(g, theme.stage);

  g.fillStyle = theme.stage.ink;
  g.textAlign = 'center';
  const title = t('voucher.from', gift);
  fitFont(g, title, W - 140, 68, FONT_SERIF, '');
  g.fillText(title, W / 2, 190);

  g.save();
  g.translate(W / 2, 850);
  g.rotate(-0.035);
  g.shadowColor = 'rgba(0,0,0,.32)';
  g.shadowBlur = 70;
  g.shadowOffsetY = 44;
  g.drawImage(cardCanvas(theme, gift, photo), -400, -560, 800, 1120);
  g.restore();

  const date = new Intl.DateTimeFormat(lang(), { dateStyle: 'long' }).format(new Date());
  const qr = gift.url ? makeQr(gift.url) : null;
  if (qr && qr.count <= 65) {
    paintQr(g, qr, 140, 1540, 230);
    g.textAlign = 'left';
    g.fillStyle = theme.stage.ink;
    fitFont(g, t('voucher.scan'), 520, 34, FONT_SANS, '600');
    g.fillText(t('voucher.scan'), 410, 1626);
    g.font = `400 30px ${FONT_SANS}`;
    g.fillText(new URL(gift.url).hostname.replace(/^www\./, ''), 410, 1674);
    g.fillText(t('voucher.opened', { date }), 410, 1722);
  } else {
    g.font = `500 34px ${FONT_SANS}`;
    g.fillText(t('voucher.opened', { date }), W / 2, 1610);
  }
  const brand = brandOf(gift);
  if (brand) {
    g.textAlign = 'center';
    g.fillStyle = theme.stage.ink;
    g.globalAlpha = 0.75;
    g.font = `36px ${FONT_SERIF}`;
    g.fillText(brand, W / 2, 1840);
    g.font = `500 24px ${FONT_SANS}`;
    if (!gift.nobrand) g.fillText(t('voucher.tagline'), W / 2, 1878);
  }
  return canvas;
}

/** Shares the image on touch devices (so it can go to the photo roll); downloads it elsewhere. */
export async function saveVoucher(canvas, preferShare) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return false;
  const name = `${t('voucher.file')}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  if (preferShare && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return false;
    } catch (error) {
      if (error.name === 'AbortError') return false;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 6e4);
  return true;
}
