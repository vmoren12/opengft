/** Device capabilities: haptics and motion preferences. */

export const prefersReducedMotion = () =>
  typeof matchMedia < 'u' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function vibrate(e) {
  try {
    if (navigator.vibrate) {
      navigator.vibrate(e);
    }
  } catch {}
}
