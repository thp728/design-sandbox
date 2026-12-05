# Contrast theme

- **Track**: a new one, colour systems
- **Style**: three dark editor themes side by side, code and numbers in JetBrains Mono and prose in Atkinson Hyperlegible Next, with each colour's measured contrast set as the type
- **Technique**: each token role gets a hue, a chroma and an APCA Lc target; the solver bisects OKLCH lightness until the 8-bit colour hits the target against the background, cutting chroma back into sRGB at every step, and then every theme is measured the same way
- **Status**: kit ready
- **Run**: `npm install`, then `npm test`. `npm run build` prints the measurements, `npm run serve` opens the views at the printed URL (`?view=hero`, `?view=chart`, `?view=palette`), and `npm run capture` writes the stills to `post/`.
- **Credits**:
  - JetBrains Mono, by the JetBrains Mono Project Authors, SIL Open Font License 1.1, from [google/fonts](https://github.com/google/fonts/tree/main/ofl/jetbrainsmono). License in `fonts/OFL-jetbrains-mono.txt`.
  - Atkinson Hyperlegible Next, by the Atkinson Hyperlegible Next Project Authors for the Braille Institute, SIL Open Font License 1.1, from [google/fonts](https://github.com/google/fonts/tree/main/ofl/atkinsonhyperlegiblenext). License in `fonts/OFL-atkinson-hyperlegible-next.txt`.
  - Catppuccin Mocha colours from [`@catppuccin/palette@1.8.0`](https://www.npmjs.com/package/@catppuccin/palette), MIT.
  - Ayu Dark colours from [`ayu@9.1.0`](https://www.npmjs.com/package/ayu), MIT.
  - Contrast from [`apca-w3@0.1.9`](https://www.npmjs.com/package/apca-w3), Limited W3 License (see below). Colour maths from [`culori@4.0.2`](https://www.npmjs.com/package/culori), MIT.

## What I found

Going in, I figured Catppuccin Mocha's pastels were under-contrasted, and that Ayu Dark had the contrast but went harsh. So I measured the APCA contrast of every token role in both. I was half wrong.

- Catppuccin is uneven more than it's low. Its syntax colours span 29.4 Lc, from functions at 59.1 to types at 88.4, and types sit above its own body text.
- Ayu is lower contrast than Catppuccin on 7 of 8 roles. Its colours are more saturated, with OKLCH chroma of 0.13 to 0.18 against Catppuccin's 0.07 to 0.12. I think the saturation is what reads as harsh.
- The sRGB gamut ties the two together. On a dark background, high contrast forces a colour light, and a light blue, violet or orange can't hold much chroma.
- A third theme, solved from contrast targets I picked, puts all six syntax colours between Lc 74.8 and 75.1.

![Three dark editor panels, Catppuccin Mocha, Ayu Dark and Generated, each showing the same code with the APCA contrast of eight token roles listed underneath.](post/contrast-theme.png)

![A chart with one row per theme, APCA contrast across and OKLCH chroma up. Catppuccin's syntax colours spread wide at low chroma, Ayu's sit lower and more saturated, and the generated theme's six stack at Lc 75.](post/contrast-theme-2.png)

![A table of the generated theme's colours: sample, role, hex, OKLCH values, the chroma asked for and kept, and the target and measured contrast.](post/contrast-theme-3.png)

## Result

APCA 0.0.98G-4g constants, via `apca-w3@0.1.9`. Lc is measured from each theme's 8-bit hex against that theme's own editor background. Light text on a dark background gives a negative Lc, so the tables show |Lc|.

| Role | Catppuccin Mocha | Ayu Dark | Generated |
|---|---|---|---|
| background | `#1e1e2e` | `#10141c` | `#161920` |
| body text | 80.0 | 66.1 | 90.1 |
| keyword | 60.8 | 57.1 | 74.8 |
| string | 78.3 | 73.6 | 74.8 |
| function | 59.1 | 69.8 | 74.8 |
| type | 88.4 | 63.6 | 75.1 |
| constant | 68.2 | 63.7 | 74.8 |
| operator | 75.6 | 57.3 | 75.0 |
| comment | 45.5 | 21.7 | 50.0 |
| syntax range | 59.1–88.4 (29.4) | 57.1–73.6 (16.5) | 74.8–75.1 (0.3) |
| syntax mean | 71.8 | 64.2 | 74.9 |
| syntax OKLCH chroma | 0.070–0.119 | 0.127–0.175 | 0.083–0.110 |

What the numbers say about the hypothesis:

- Catppuccin is uneven more than it's low. Keywords (60.8) and functions (59.1) are its two lowest syntax colours, and types (88.4) sit above its own body text (80.0). Its mean syntax |Lc| is higher than Ayu's.
- Ayu isn't the higher-contrast theme. It's lower than Catppuccin on 7 of 8 roles, functions being the exception. Its comments land at 21.7, under the Lc 30 that apca-w3's README gives as the floor for any text. What Ayu has more of is chroma.
- The two go together because of the sRGB gamut. A high Lc on a dark background forces a colour light, and light blues, violets and oranges can't hold much chroma. On the generated background, the most chroma each hue keeps at a given |Lc| (`npm run build` prints this):

  | |Lc| | keyword (h 305) | string (h 140) | function (h 245) | type (h 85) | constant (h 45) | operator (h 195) |
  |---|---|---|---|---|---|---|
  | 60 | 0.140 | 0.239 | 0.131 | 0.158 | 0.139 | 0.127 |
  | 70 | 0.105 | 0.256 | 0.098 | 0.169 | 0.101 | 0.137 |
  | 75 | 0.089 | 0.264 | 0.082 | 0.166 | 0.084 | 0.141 |
  | 80 | 0.073 | 0.272 | 0.067 | 0.136 | 0.069 | 0.145 |

  Ayu's blue (chroma 0.130 at Lc 63.6) and orange keyword (0.163 at Lc 57.1) only fit because they sit low. These ceilings are against `#161920`, not Ayu's darker background, so they're close to Ayu's but not its exact limits.

## The generated theme

`src/generate.mjs` holds every choice. The targets are mine, not APCA rules or thresholds:

| Role | Target |Lc| | Hue | Chroma asked | Chroma kept | Hex |
|---|---|---|---|---|---|
| body text | 90 | 265 | 0.012 | 0.012 | `#e1e6ee` |
| keyword | 75 | 305 | 0.110 | 0.090 | `#ddc1ff` |
| string | 75 | 140 | 0.110 | 0.109 | `#a3db97` |
| function | 75 | 245 | 0.110 | 0.083 | `#9fd2ff` |
| type | 75 | 85 | 0.110 | 0.110 | `#efc876` |
| constant | 75 | 45 | 0.110 | 0.084 | `#ffbea2` |
| operator | 75 | 195 | 0.110 | 0.110 | `#63dfde` |
| comment | 50 | 265 | 0.030 | 0.031 | `#98a1b5` |

The background is OKLCH (0.215, 0.014, 265), picked between Ayu's and Catppuccin's. The targets started at the suggested 90 / 75 / 50. I tried a 70 band for syntax, which lets blue and violet keep about 0.016 more chroma, and kept 75, because that's where APCA's font lookup still allows 18px text at weight 400. Chroma 0.11 sits between the two published themes.

`solve()` bisects OKLCH lightness between the background and white for 40 steps. At each step it asks for the role's chroma and, if sRGB can't show it, takes culori's `clampChroma` result at that lightness and hue. It measures the 8-bit hex, not the float, then keeps whichever end of the bracket lands closer to the target. `npm test` checks that every solved colour is in sRGB before rounding and that every hex is within ±1 Lc of its target. All eight land within 0.2.

## How the roles are mapped

Each theme's colours come from its npm package, and each role follows that theme's own documentation. `src/palettes.mjs` cites the line for each one.

- Catppuccin: the "Code Editors, Language Defaults" and "General Usage" tables in the [style guide](https://github.com/catppuccin/catppuccin/blob/main/docs/style-guide.md), read on 2026-12-05 at commit `d09787d`. The editor table says it's still a work in progress.
- Ayu: the doc comments on `Scheme.syntax` and `Scheme.editor` in `ayu@9.1.0`'s `dist/scheme.d.ts`.

The code sample draws punctuation and parameters in each theme's text colour, since only Catppuccin documents colours for them (Overlay 2 and Maroon). They aren't measured.

## The apca-w3 licence

`apca-w3` is under the "Limited W3 License" (`node_modules/apca-w3/LICENSE.md`). In short:

- It's licensed to the W3C for WCAG work on web content. Non-commercial use is allowed only for predicting contrast for web content on self-illuminated displays. Commercial use needs a signed licence from Myndex.
- The code and its constants must not be modified, and users should stay on the latest non-breaking version. 0.1.9 is the latest on npm as of 2026-12-05.
- The name APCA may only describe a correct, current implementation. The APCA and "Powered by APCA" logos need written consent.

This experiment installs the package from npm and calls `APCAcontrast` and `sRGBtoY` unmodified, in Node, on this machine. `node_modules/` and `data/` are ignored, the page only reads the numbers from `data/themes.json`, and no apca-w3 code is in the page or the post kit. The kit uses the name APCA but no logo. Whether an editor theme counts as "web content" is a fair question: the measurements here are of colours shown in a web page for a non-commercial post, which reads as allowed. Shipping a theme generator or a commercial theme built on this would need a closer read, or Myndex's licence.

## Files

- `src/palettes.mjs`: the published palettes and their role mappings.
- `src/measure.mjs`: Lc through apca-w3, OKLCH through culori.
- `src/generate.mjs`: the targets, the hues and the solver.
- `build.mjs`: measures all three themes, writes `data/themes.json`, prints the tables above.
- `index.html`, `main.js`, `style.css`: the three views, 1280×720. The page's own grey inks are solved the same way as the theme, to |Lc| 92, 68 and 50 against its background.
- `capture.mjs`, `serve.mjs`: headless Chrome stills at 2×, with the stale-frame check from captive-portal.
- `test/theme.test.mjs`: the gamut and ±1 Lc checks.

Later: export the generated theme for VS Code and use it for a week, since none of this measures how it feels in a long session.
