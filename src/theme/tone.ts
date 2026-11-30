/**
 * Theme-aware HSL helpers for colours computed from a hue (avatars, article tiles, profile headers).
 * With no theme variables set (Sage, Letters, Block) they produce exactly `hsl(h s% l%)`.
 * Dusk sets --k-tint-* in themes.css so pastel tints turn into deep, low-lightness tones.
 */
export function tint(h: number, s: number, l: number) {
  return `hsl(${h} calc(${s}% * var(--k-tint-s, 1)) calc(${l}% * var(--k-tint-k, 1) + var(--k-tint-c, 0%)))`
}

/** Foreground on a tint (e.g. an icon on an article tile). Dusk flips it to a light tone. */
export function tintInk(h: number, s: number, l: number) {
  return `hsl(${h} ${s}% var(--k-tint-ink, ${l}%))`
}
