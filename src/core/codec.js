/** Compact, URL-safe encoding for gifts and signatures. */

export function encodeText(e) {
  const t = new TextEncoder().encode(e);
  let i = '';
  for (let r = 0; r < t.length; r++) {
    i += String.fromCharCode(t[r]);
  }
  return btoa(i).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeText(e) {
  for (e = e.replace(/-/g, '+').replace(/_/g, '/'); e.length % 4;) {
    e += '=';
  }
  const t = atob(e);
  const i = new Uint8Array(t.length);
  for (let r = 0; r < t.length; r++) {
    i[r] = t.charCodeAt(r);
  }
  return new TextDecoder().decode(i);
}

export function encodeSignature(e) {
  let t = '';
  const i = (r) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[r & 63];
  for (let r of e || []) {
    t += t ? '.' : '';
    for (let [a, n] of r) {
      t += i((a >> 2) >> 0) + i(((a & 3) << 4) | ((n >> 4) & 15)) + i(n & 15);
    }
  }
  return t;
}

export function decodeSignature(e) {
  if (typeof e != 'string' || e.length > 1400 || !/^[A-Za-z0-9_.-]*$/.test(e)) {
    return [];
  }
  const t = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const i = [];
  for (let r of e.split('.')) {
    const a = [];
    for (let n = 0; n + 2 < r.length; n += 3) {
      const s = t.indexOf(r[n]);
      const o = t.indexOf(r[n + 1]);
      const l = t.indexOf(r[n + 2]);
      a.push([(s << 2) | (o >> 4), ((o & 15) << 4) | (l & 15)]);
    }
    if (a.length) {
      i.push(a);
    }
  }
  return i;
}
