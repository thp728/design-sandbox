# Contrast theme · post notes

**Point**: Measured with APCA, Ayu Dark is lower contrast than Catppuccin Mocha on 7 of 8 token roles. What it has more of is chroma, and on a dark background in sRGB you can't have both for blue, violet and orange. A theme solved from contrast targets puts all six syntax colours within 0.3 Lc.

**Technique**: Every role gets a hue, a chroma and a target Lc (my choices: body text 90, syntax 75, comments 50). The solver bisects OKLCH lightness until the 8-bit hex hits the target against the background, cutting chroma back into sRGB at each step. The published themes are measured the same way.

**Series**: superseded by the three-part series in `series-plan.md`. This file and the stills beside it stay until parts 2 and 3 replace them.

## Numbers

APCA 0.0.98G-4g constants, via `apca-w3@0.1.9`. |Lc| of each role's hex against the theme's own editor background (the sign is negative for light on dark).

| Role | Catppuccin Mocha | Ayu Dark | Generated |
|---|---|---|---|
| body text | 80.0 | 66.1 | 90.1 |
| keyword | 60.8 | 57.1 | 74.8 |
| string | 78.3 | 73.6 | 74.8 |
| function | 59.1 | 69.8 | 74.8 |
| type | 88.4 | 63.6 | 75.1 |
| constant | 68.2 | 63.7 | 74.8 |
| operator | 75.6 | 57.3 | 75.0 |
| comment | 45.5 | 21.7 | 50.0 |
| syntax range | 29.4 | 16.5 | 0.3 |
| syntax mean | 71.8 | 64.2 | 74.9 |
| syntax chroma | 0.070–0.119 | 0.127–0.175 | 0.083–0.110 |

Gamut ceiling on the generated background `#161920`: at Lc 75, blue (h 245) keeps at most chroma 0.082, violet (h 305) 0.089, orange (h 45) 0.084. At Lc 60 they keep 0.131, 0.140 and 0.139. Green and yellow aren't limited this way.

APCA's own guidance, from the apca-w3 0.1.9 README's font lookup notes: no text below Lc 30, and Lc 75 is the minimum for 18px text at weight 400 (the lookup table, `fontLookupAPCA(75)`).

## Sources

- Catppuccin Mocha: colours from `@catppuccin/palette@1.8.0` (MIT). Roles from the "Code Editors, Language Defaults" and "General Usage" tables in the Catppuccin style guide, github.com/catppuccin/catppuccin/blob/main/docs/style-guide.md, read 2026-12-05 at commit `d09787d`: background Base, body text Text, keyword Mauve, strings Green, functions Blue, types Yellow, constants and numbers Peach, operators Sky, comments Overlay 2.
- Ayu Dark: colours and roles from `ayu@9.1.0` (MIT). Roles from the doc comments in the package's `dist/scheme.d.ts`: `editor.bg`, `editor.fg`, `syntax.keyword`, `syntax.string`, `syntax.func`, `syntax.entity` ("Class names, types, modules"), `syntax.constant`, `syntax.operator`, `syntax.comment`.
- APCA: `apca-w3@0.1.9`, Limited W3 License, used unmodified from npm and not included in the kit. The README in this folder summarises what the licence allows.
- OKLCH conversion and gamut mapping: `culori@4.0.2` (MIT).

## Limits

- The targets are my design choices, not APCA requirements.
- APCA is still a beta method, not a published standard. By its own table, Lc 75 suits 18px regular text, so at a 13–14px editor size even the generated syntax band is under it.
- Equal Lc isn't equal weight. The generated yellow and teal keep chroma 0.110 and the blue keeps 0.083, so they don't read as equally loud.
- "Harsh" is a feeling. This measures chroma, not comfort, and the generated theme hasn't been used for real work yet.

## Alt text

- `contrast-theme.png`: Three dark code editor panels side by side, titled Catppuccin Mocha, Ayu Dark and Generated, each showing the same short JavaScript function that bisects a lightness value. Under each panel, a legend gives the APCA contrast of eight roles. The headline reads "Syntax colours span 29.4 Lc in Catppuccin, 16.5 in Ayu, 0.3 when solved for." Catppuccin's numbers run from 45.5 for comments to 88.4 for types, Ayu's from 21.7 for comments to 73.6 for strings, and the generated theme's syntax colours all read 74.8 to 75.1, with body text at 90.1 and comments at 50.0.
- `contrast-theme-2.png`: A chart with one row per theme, plotting each colour's APCA contrast across and its OKLCH chroma up. The headline reads "Ayu is lower contrast than Catppuccin. It's higher chroma." Dashed lines mark the targets at 50, 75 and 90. Catppuccin's syntax dots spread from 59.1 to 88.4 at low chroma. Ayu's sit higher on the chart, from 57.1 to 73.6, with its comment far left at 21.7. The generated theme's six syntax dots stack in a tight cluster at 75.
- `contrast-theme-3.png`: A table of the generated theme. Each row shows a sample word in the colour on the dark background, then the role, hex, OKLCH lightness, chroma and hue, the chroma asked for and kept, the target contrast and the measured contrast. Keyword, function and constant ask for chroma 0.110 and keep 0.083 to 0.090. Every measured value lands within 0.2 of its target.

## Credits

- JetBrains Mono, the JetBrains Mono Project Authors, SIL Open Font License 1.1.
- Atkinson Hyperlegible Next, the Atkinson Hyperlegible Next Project Authors (Braille Institute), SIL Open Font License 1.1.
- Catppuccin palette, MIT. Ayu palette, MIT. The themes' names are used to identify what was measured.
