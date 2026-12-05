// Measures the three themes and writes data/themes.json for the page, plus a table to stdout.
// The page only reads these numbers; no APCA code ships to the browser.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ayu, catppuccin, ROLES, SYNTAX_ROLES } from './src/palettes.mjs';
import { BG, generate, solve, SPEC, TARGETS } from './src/generate.mjs';
import { APCA_VERSION, hex, isInSrgb, measureTheme, oklch, spread } from './src/measure.mjs';

export function build() {
  const themes = [catppuccin, ayu, generate()].map((theme) => {
    const roles = measureTheme(theme, ROLES);
    const syntax = spread(SYNTAX_ROLES.map((r) => roles[r].absLc));
    const chroma = spread(SYNTAX_ROLES.map((r) => roles[r].oklch.c));
    return { ...theme, bgOklch: oklch(theme.bg), roles, syntax, chroma };
  });
  return { apca: APCA_VERSION, roles: ROLES, syntaxRoles: SYNTAX_ROLES, targets: TARGETS, themes, explain: explainers() };
}

// The swatches for part 1's explainer views. Every colour is solved or checked here, so the page
// never computes colour itself.
export function explainers() {
  const bg = hex(BG);
  // A near-grey at each |Lc|, so lightness is the only thing changing.
  const ladder = [15, 30, 45, 60, 75, 90].map((target) => {
    const { hex: h, absLc } = solve({ target, h: 265, c: 0.012 });
    return { target, hex: h, absLc };
  });
  const swatch = (l, c, h) => {
    const color = { mode: 'oklch', l, c, h };
    return { l, c, h, hex: isInSrgb(color) ? hex(color) : null };
  };
  const steps = (from, to, n) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
  const oklchRows = {
    lightness: steps(0.3, 0.9, 7).map((l) => swatch(l, 0.05, 245)),
    chroma: steps(0, 0.2, 9).map((c) => swatch(0.72, c, 245)),
    hue: steps(0, 315, 8).map((h) => swatch(0.75, 0.1, h)),
  };
  // The lightness and hue rows must be all real colours; only the chroma row runs past sRGB.
  for (const row of ['lightness', 'hue']) {
    if (oklchRows[row].some((s) => !s.hex)) throw new Error(`explainer ${row} row left sRGB`);
  }
  return { bg, ladder, oklch: oklchRows };
}

function table(data) {
  const rows = [['role', ...data.themes.map((t) => t.name)]];
  for (const role of data.roles) {
    rows.push([role, ...data.themes.map((t) => `${t.roles[role].hex} Lc ${t.roles[role].absLc.toFixed(1)} C ${t.roles[role].oklch.c.toFixed(3)}`)]);
  }
  rows.push(['syntax Lc', ...data.themes.map((t) => `${t.syntax.min.toFixed(1)}–${t.syntax.max.toFixed(1)} (range ${t.syntax.range.toFixed(1)})`)]);
  rows.push(['syntax C', ...data.themes.map((t) => `${t.chroma.min.toFixed(3)}–${t.chroma.max.toFixed(3)}`)]);
  rows.push(['bg', ...data.themes.map((t) => t.bg)]);
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  return rows.map((r) => r.map((cell, i) => cell.padEnd(widths[i])).join('  ')).join('\n');
}

// The most chroma each syntax hue can keep in sRGB at a given |Lc| on the generated background.
export function chromaCeiling(levels = [60, 65, 70, 75, 80, 85]) {
  return levels.map((target) => ({
    target,
    chroma: Object.fromEntries(SYNTAX_ROLES.map((role) => [role, solve({ target, h: SPEC[role].h, c: 0.4, bg: BG }).color.c])),
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = build();
  await mkdir(new URL('./data/', import.meta.url), { recursive: true });
  await writeFile(new URL('./data/themes.json', import.meta.url), `${JSON.stringify(data, null, 2)}\n`);
  console.log(`${data.apca}, |Lc| of each role against its theme's background\n`);
  console.log(table(data));
  console.log(`\nMost chroma each generated syntax hue keeps in sRGB at a given |Lc| on ${data.themes[2].bg}`);
  for (const { target, chroma } of chromaCeiling()) {
    console.log(`Lc ${target}  ${Object.entries(chroma).map(([r, c]) => `${r} ${c.toFixed(3)}`).join('  ')}`);
  }
}
