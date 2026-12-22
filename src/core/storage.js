/** localStorage that never throws (private mode, full disk, blocked cookies). */
const PREFIX = 'opengft-';

export function load(key) {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, value);
  } catch {
    /* nothing to do: the app works without storage */
  }
}
