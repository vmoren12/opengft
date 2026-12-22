/** Photos: a sharp copy for editing and a tiny one that can travel inside a link. */

const EDIT_SIZE = 900;
const LINK_BUDGET = 9000; // characters
const LINK_STEPS = [
  [420, 0.55],
  [360, 0.5],
  [320, 0.42],
  [260, 0.4],
  [200, 0.35],
  [150, 0.3],
];

function shrink(source, maxSide, type, quality) {
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(type, quality);
}

export function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Reads a picked file and returns { url, img }, or throws if it is not a readable image. */
export async function readPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const url = shrink(bitmap, EDIT_SIZE, 'image/jpeg', 0.82);
  bitmap.close();
  return { url, img: await loadImage(url) };
}

/** Encodes a photo for the link: one letter for the format, then URL-safe base64. */
export function photoToParam(img) {
  let best = '';
  for (const [side, quality] of LINK_STEPS) {
    // Browsers that cannot write WebP silently answer with PNG: use JPEG there.
    let url = shrink(img, side, 'image/webp', quality);
    if (!url.startsWith('data:image/webp')) url = shrink(img, side, 'image/jpeg', quality);
    const [head, data] = url.split(',');
    best =
      (head.includes('webp') ? 'w' : 'j') +
      data.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (best.length <= LINK_BUDGET) break;
  }
  return best;
}

export function paramToPhotoUrl(param) {
  if (!/^[wj][A-Za-z0-9_-]{40,60000}$/.test(param || '')) return null;
  const type = param[0] === 'w' ? 'webp' : 'jpeg';
  return `data:image/${type};base64,${param.slice(1).replace(/-/g, '+').replace(/_/g, '/')}`;
}
