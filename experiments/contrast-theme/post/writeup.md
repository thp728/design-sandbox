# The harsher dark theme has less contrast

I measured the contrast of every syntax colour in Catppuccin Mocha and Ayu Dark. Going in, I expected Catppuccin's pastels to be under-contrasted, and Ayu to have the contrast but feel harsh.

I was half wrong. Ayu is lower contrast than Catppuccin on 7 of the 8 roles I checked. What it has more of is saturation, and on a dark background sRGB won't give you a lot of both.

Then I built a third theme the other way round, starting from contrast targets. All six of its syntax colours land within 0.3 Lc of each other.

![Three dark code editor panels, Catppuccin Mocha, Ayu Dark and Generated, each showing the same short function. Under each panel, a legend lists the APCA contrast of eight token roles. Catppuccin's syntax colours span 29.4 Lc, Ayu's 16.5 and the generated theme's 0.3.](contrast-theme.png)

## How I measured

APCA is a contrast model developed as a candidate for WCAG 3, and it's still in beta. Its score is called Lc, and a bigger Lc means more contrast. Unlike the WCAG 2 ratio, APCA scores light text on a dark background differently from dark text on light, which matters for a dark theme. Light on dark gives a negative Lc, so every number here is the size of the score.

I took each palette from its published npm package, `@catppuccin/palette@1.8.0` and `ayu@9.1.0`. Each token role follows the theme's own documentation. For Catppuccin that's the code editor table in its style guide. For Ayu it's the doc comments in the package's scheme types. I measured each colour as its 8-bit hex against that theme's own editor background, with `apca-w3@0.1.9`.

Two lines from APCA's guidance make useful reference points. No text should go under Lc 30. And Lc 75 is the lowest its font table allows for 18px text at regular weight.

| Role | Catppuccin Mocha | Ayu Dark |
|---|---|---|
| background | `#1e1e2e` | `#10141c` |
| body text | 80.0 | 66.1 |
| keyword | 60.8 | 57.1 |
| string | 78.3 | 73.6 |
| function | 59.1 | 69.8 |
| type | 88.4 | 63.6 |
| constant | 68.2 | 63.7 |
| operator | 75.6 | 57.3 |
| comment | 45.5 | 21.7 |
| syntax mean | 71.8 | 64.2 |
| syntax OKLCH chroma | 0.070–0.119 | 0.127–0.175 |

## Catppuccin is uneven, not low

Catppuccin's lowest syntax colours are keywords at 60.8 and functions at 59.1. Types reach 88.4, above its own body text at 80.0. So its syntax colours span 29.4 Lc, and some tokens are much louder than others.

On average they aren't low, though. The syntax mean is 71.8, higher than Ayu's 64.2.

## Ayu is lower contrast and more saturated

Ayu scores lower than Catppuccin on every role except functions, where it has 69.8 against 59.1. Its body text sits at 66.1. Its comments sit at 21.7, under APCA's floor of 30 for any text.

Its colours are much more saturated. Syntax chroma in OKLCH runs 0.127 to 0.175, against Catppuccin's 0.070 to 0.119. Contrast doesn't explain why Ayu feels harsh, so I think saturation does. That's a guess. I measured chroma, not comfort.

![A chart with one row per theme, APCA contrast across and OKLCH chroma up. Dashed lines mark targets at 50, 75 and 90. Catppuccin's syntax dots spread from 59.1 to 88.4 at low chroma. Ayu's sit higher on the chart, from 57.1 to 73.6, with its comment far left at 21.7. The generated theme's six syntax dots stack at 75.](contrast-theme-2.png)

## Why contrast and saturation trade off

OKLCH describes a colour by its lightness, chroma and hue. On a dark background, the only way to raise a colour's contrast is to make it lighter. sRGB can't show a very light blue, violet or orange at high chroma. So as contrast goes up, the most chroma those hues can keep goes down. Green and yellow don't hit this limit at these levels.

These are the ceilings on the generated theme's background, `#161920`:

| Lc | keyword, h 305 | string, h 140 | function, h 245 | type, h 85 | constant, h 45 | operator, h 195 |
|---|---|---|---|---|---|---|
| 60 | 0.140 | 0.239 | 0.131 | 0.158 | 0.139 | 0.127 |
| 70 | 0.105 | 0.256 | 0.098 | 0.169 | 0.101 | 0.137 |
| 75 | 0.089 | 0.264 | 0.082 | 0.166 | 0.084 | 0.141 |
| 80 | 0.073 | 0.272 | 0.067 | 0.136 | 0.069 | 0.145 |

Blue keeps chroma 0.131 at Lc 60 and only 0.082 at Lc 75. Ayu's blue types have chroma 0.130 at Lc 63.6, and its orange keywords have 0.163 at Lc 57.1. They only fit because they sit low. Ayu's background is a little darker than this one, so these aren't its exact limits.

A dark theme in sRGB can't have saturated blues, violets and oranges at high contrast. It has to choose, hue by hue.

## A theme solved from contrast targets

For the third theme I chose a hue, a chroma and a contrast target for each role, then solved for lightness. The targets are my choices, not APCA rules. Body text gets 90, every syntax colour gets 75, and comments get 50.

One band for every syntax colour means no kind of token is louder than another, and hue alone tells them apart. I tried a 70 band, which lets blue and violet keep about 0.016 more chroma. I kept 75, because that's where APCA's font table still allows 18px regular text.

The solver bisects OKLCH lightness between the background and white for 40 steps. At each step it asks for the role's chroma, cuts it back to whatever sRGB allows at that lightness and hue, rounds to an 8-bit hex and measures the hex. A test checks that every solved colour is inside sRGB before rounding, and that every hex lands within 1 Lc of its target.

![A table of the generated theme. Each row shows a sample word in the colour on the dark background, then the role, hex, OKLCH lightness, chroma and hue, the chroma asked for and kept, the target contrast and the measured contrast.](contrast-theme-3.png)

| Role | Target | Hex | Chroma asked | Chroma kept | Measured |
|---|---|---|---|---|---|
| body text | 90 | `#e1e6ee` | 0.012 | 0.012 | 90.1 |
| keyword | 75 | `#ddc1ff` | 0.110 | 0.090 | 74.8 |
| string | 75 | `#a3db97` | 0.110 | 0.109 | 74.8 |
| function | 75 | `#9fd2ff` | 0.110 | 0.083 | 74.8 |
| type | 75 | `#efc876` | 0.110 | 0.110 | 75.1 |
| constant | 75 | `#ffbea2` | 0.110 | 0.084 | 74.8 |
| operator | 75 | `#63dfde` | 0.110 | 0.110 | 75.0 |
| comment | 50 | `#98a1b5` | 0.030 | 0.031 | 50.0 |

Keyword, function and constant asked for chroma 0.110 and kept 0.083 to 0.090, which is the gamut ceiling at Lc 75. All six syntax colours land between 74.8 and 75.1.

## What this doesn't show

- The targets are my choices. Someone else could reasonably pick 70 or 80 for syntax.
- APCA is in beta. By its own font table, Lc 75 suits 18px regular text, and most people code at 13 or 14px. Even my syntax band is under what APCA would ask for at that size.
- Equal contrast isn't equal loudness. The generated yellow and teal keep chroma 0.110 and the blue only 0.083, so they don't read as equally strong.
- Harshness is a feeling, and I measured saturation. I also haven't coded in the generated theme for a real week yet. That's next, with a VS Code export.

## Code and sources

- The code is in [this experiment's folder](../). [`src/palettes.mjs`](../src/palettes.mjs) maps each role and cites the doc line it comes from. [`src/generate.mjs`](../src/generate.mjs) holds the targets and the solver. `npm run build` prints every number on this page.
- Catppuccin Mocha's colours come from `@catppuccin/palette@1.8.0`, MIT, and its roles from the [style guide](https://github.com/catppuccin/catppuccin/blob/main/docs/style-guide.md) at commit `d09787d`.
- Ayu Dark's colours and roles come from `ayu@9.1.0`, MIT, and its `dist/scheme.d.ts`.
- Contrast comes from `apca-w3@0.1.9`, which implements APCA 0.0.98G-4g. Its licence allows contrast prediction for web content only, so I install it from npm to compute the numbers and none of its code ships here.
- OKLCH conversion and gamut mapping come from `culori@4.0.2`, MIT.
