// Generates the theme from contrast targets. Each role gets a hue, a chroma and a target |Lc|
// against the background; the solver finds the OKLCH lightness that hits the target, pulling
// chroma back at each step until the colour fits in sRGB.
import { clampChroma, formatHex } from 'culori';
import { isInSrgb, lc } from './measure.mjs';

// The background: a dark blue-grey, a little lighter than Ayu's and darker than Catppuccin's.
export const BG = { mode: 'oklch', l: 0.215, c: 0.014, h: 265 };

// The targets are my design choices for this theme, not APCA rules or thresholds.
// - text 90: plain identifiers are most of the code, so they get the most contrast.
// - syntax 75: one band for every token kind, so no token shouts and none fades; hue alone
//   tells them apart. Lc 70 would let blue and violet keep about 0.016 more chroma
//   (`npm run build` prints the ceiling), but 75 is where APCA's font table still allows
//   18px text at weight 400, so the band stays at 75.
// - comment 50: readable without being read first.
export const TARGETS = {
  text: 90,
  keyword: 75,
  string: 75,
  function: 75,
  type: 75,
  constant: 75,
  operator: 75,
  comment: 50,
};

// Hue and requested chroma per role. Chroma is asked for, then cut to whatever sRGB allows at
// the solved lightness. 0.11 sits between Catppuccin's pastels (about 0.07 to 0.12) and Ayu
// (about 0.13 to 0.18), since the complaint about Ayu is that it's harsh.
export const SPEC = {
  text: { h: 265, c: 0.012 },
  keyword: { h: 305, c: 0.11 },
  string: { h: 140, c: 0.11 },
  function: { h: 245, c: 0.11 },
  type: { h: 85, c: 0.11 },
  constant: { h: 45, c: 0.11 },
  operator: { h: 195, c: 0.11 },
  comment: { h: 265, c: 0.03 },
};

/** The in-gamut colour at lightness `l`: the requested chroma, or less if sRGB can't show it. */
export function fit(l, c, h) {
  const color = { mode: 'oklch', l, c, h };
  return isInSrgb(color) ? color : clampChroma(color, 'oklch', 'rgb');
}

/**
 * Bisects OKLCH lightness between the background and white until |Lc| of the 8-bit hex meets
 * `target`. Light text on a dark background, so |Lc| rises with lightness.
 */
export function solve({ target, h, c, bg = BG }) {
  const bgHex = formatHex(bg);
  let lo = bg.l;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const value = Math.abs(lc(formatHex(fit(mid, c, h)), bgHex));
    if (value < target) lo = mid;
    else hi = mid;
  }
  // Pick whichever bracket end's 8-bit colour lands closer to the target.
  const candidates = [lo, hi].map((l) => {
    const color = fit(l, c, h);
    const hex = formatHex(color);
    return { color, hex, absLc: Math.abs(lc(hex, bgHex)) };
  });
  candidates.sort((a, b) => Math.abs(a.absLc - target) - Math.abs(b.absLc - target));
  return candidates[0];
}

/** The generated theme, in the same shape as the published ones in palettes.mjs. */
export function generate({ bg = BG, targets = TARGETS, spec = SPEC } = {}) {
  const colors = {};
  const solved = {};
  for (const [role, target] of Object.entries(targets)) {
    const { h, c } = spec[role];
    const result = solve({ target, h, c, bg });
    colors[role] = result.hex;
    solved[role] = { target, requested: { h, c }, oklch: result.color };
  }
  return {
    id: 'generated',
    name: 'Generated',
    source: 'this folder, src/generate.mjs',
    bg: formatHex(bg),
    colors,
    solved,
  };
}
