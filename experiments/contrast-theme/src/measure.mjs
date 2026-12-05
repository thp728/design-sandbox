// Contrast and colour measurements. APCA comes from the apca-w3 package, called as published;
// nothing here reimplements or alters it.
import { APCAcontrast, sRGBtoY } from 'apca-w3';
import { converter, formatHex, inGamut, parse } from 'culori';

export const APCA_VERSION = 'apca-w3@0.1.9 (APCA 0.0.98G-4g constants)';

const toRgb = converter('rgb');
const toOklch = converter('oklch');
export const isInSrgb = inGamut('rgb');

/** [r, g, b] in 0-255, the form sRGBtoY expects. */
export function rgb255(hex) {
  const { r, g, b } = toRgb(parse(hex));
  return [r, g, b].map((v) => Math.round(v * 255));
}

/**
 * APCA Lc of `fg` text on `bg`. Light text on a dark background comes out negative
 * (reverse polarity); this returns the signed value.
 */
export function lc(fg, bg) {
  return APCAcontrast(sRGBtoY(rgb255(fg)), sRGBtoY(rgb255(bg)));
}

/** OKLCH of a colour, with hue undefined for greys. */
export function oklch(color) {
  const { l, c, h } = toOklch(parse(color));
  return { l, c, h: c < 1e-4 ? undefined : h };
}

export function hex(color) {
  return formatHex(color);
}

/** A theme's measured roles: hex, signed Lc, |Lc| and OKLCH for each. */
export function measureTheme(theme, roles) {
  return Object.fromEntries(roles.map((role) => {
    const color = theme.colors[role];
    const value = lc(color, theme.bg);
    return [role, { hex: color, lc: value, absLc: Math.abs(value), oklch: oklch(color) }];
  }));
}

/** Spread of a set of |Lc| values: min, max and range. */
export function spread(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { min, max, range: max - min };
}
