# I thought Ayu felt harsh because of its contrast. It has less than Catppuccin.

Catppuccin Mocha felt easy on the eyes to me, and Ayu Dark felt harsh. I assumed that was contrast. Catppuccin's pastels didn't have enough, and Ayu had plenty but pushed it too far.

So I measured every syntax colour in both, and the guess was half wrong. Ayu has less contrast than Catppuccin on 7 of the 8 roles I checked. What it has more of is saturation. Then I tried to build a theme with even contrast across every token, and found out why you can't easily have both.

![Three dark code editor panels, Catppuccin Mocha, Ayu Dark and Generated, each showing the same short function. Under each panel, a legend lists the APCA contrast of eight token roles. Catppuccin's syntax colours span 29.4 Lc, Ayu's 16.5 and the generated theme's 0.3.](contrast-theme.png)

## Why I wanted a number

"Easy on the eyes" and "harsh" are feelings, and I couldn't tell which part of a theme was causing them. Contrast seemed like the obvious suspect, and contrast is something you can measure. If my guess was right, Catppuccin's syntax colours would score low and Ayu's would score high.

I used APCA for this rather than the WCAG 2 contrast ratio. APCA is a newer contrast model, developed as a candidate for WCAG 3 and still in beta. It scores light text on a dark background differently from dark text on light, which is the case that matters for a dark theme. Its score is called Lc. A bigger Lc means more contrast, and APCA's guidance says no text should go under Lc 30.

## How I measured

I wanted both themes measured the way their authors intended, so I didn't pick the colours by eye. I took each palette from its published npm package, `@catppuccin/palette@1.8.0` and `ayu@9.1.0`. Then I mapped each token role, like keyword, string or comment, using the theme's own documentation. Catppuccin has a code editor table in its style guide, and Ayu documents each colour in its package's type definitions.

Every colour got measured as its 8-bit hex against that theme's own editor background. Light text on dark gives a negative Lc, so the numbers below are the size of the score.

| Role | Catppuccin Mocha | Ayu Dark |
|---|---|---|
| body text | 80.0 | 66.1 |
| keyword | 60.8 | 57.1 |
| string | 78.3 | 73.6 |
| function | 59.1 | 69.8 |
| type | 88.4 | 63.6 |
| constant | 68.2 | 63.7 |
| operator | 75.6 | 57.3 |
| comment | 45.5 | 21.7 |
| syntax mean | 71.8 | 64.2 |

## Catppuccin wasn't low. It was uneven.

Catppuccin's keywords sit at 60.8 and its functions at 59.1. Its types reach 88.4, which is higher than its own body text at 80.0. That's a 29.4 Lc spread across the syntax colours, so some tokens are a lot louder than others. On average, though, Catppuccin is the higher-contrast theme of the two.

Ayu was the surprise. It scores lower than Catppuccin on every role except functions. Its body text is 66.1. Its comments are 21.7, below APCA's floor of 30 for any text.

So contrast wasn't why Ayu felt harsh. The other thing that stood out was how saturated its colours are. In OKLCH, a colour space built so that equal steps look roughly equal, chroma measures how saturated a colour is. Ayu's syntax colours run from chroma 0.127 to 0.175. Catppuccin's run from 0.070 to 0.119. I think that saturation is the harshness I was feeling. That part is still a guess. I measured saturation, not how comfortable a theme is to look at.

![A chart with one row per theme, APCA contrast across and OKLCH chroma up. Dashed lines mark targets at 50, 75 and 90. Catppuccin's syntax dots spread from 59.1 to 88.4 at low chroma. Ayu's sit higher on the chart, from 57.1 to 73.6, with its comment far left at 21.7. The generated theme's six syntax dots stack at 75.](contrast-theme-2.png)

## Building a theme from contrast targets

Measuring two themes told me what was wrong with them, so I wanted to see the other side. What does a theme look like if every syntax colour has the same contrast?

I picked a hue and a chroma for each role, plus a contrast target, and let code solve for the lightness. The targets are my own choices, not APCA rules. Body text gets 90, every syntax colour gets 75, and comments get 50. I also tried 70 for the syntax colours, which let blue and violet keep a little more saturation. I stayed at 75, because that's the lowest APCA's font table allows for 18px text at regular weight.

The solver is a bisection on OKLCH lightness. It starts with the background's lightness as the lower bound and white as the upper bound, tries the middle, and measures the result. If the contrast is too low it moves the lower bound up, and if it's too high it moves the upper bound down. After 40 steps it's close enough. At every step it rounds to the 8-bit hex a screen would actually show and measures that, not the exact float.

I asked every syntax colour for chroma 0.110, between the two themes. Then the solver kept quietly handing me less.

## Where saturation went

Keyword, function and constant all came back with less chroma than I asked for. Function, the blue, kept only 0.083.

The reason is the sRGB gamut, the range of colours a normal screen can show. On a dark background, the only way to raise a colour's contrast is to make it lighter. sRGB can't show a very light blue, violet or orange at high saturation. So as the contrast target goes up, the most chroma those hues can keep goes down. Green and yellow don't run into this at these levels.

These are the ceilings on my theme's background, `#161920`:

| Lc | violet keyword | green string | blue function | yellow type | orange constant | teal operator |
|---|---|---|---|---|---|---|
| 60 | 0.140 | 0.239 | 0.131 | 0.158 | 0.139 | 0.127 |
| 70 | 0.105 | 0.256 | 0.098 | 0.169 | 0.101 | 0.137 |
| 75 | 0.089 | 0.264 | 0.082 | 0.166 | 0.084 | 0.141 |
| 80 | 0.073 | 0.272 | 0.067 | 0.136 | 0.069 | 0.145 |

At Lc 60, blue can keep chroma 0.131. At Lc 75, only 0.082. That explained Ayu. Its blue types have chroma 0.130 at Lc 63.6, and its orange keywords have 0.163 at Lc 57.1. They only fit because they sit low. Ayu's background is a little darker than mine, so these aren't its exact limits, but the trade is the same.

All six syntax colours in my theme landed between Lc 74.8 and 75.1. A test checks that every colour is inside sRGB before rounding, and that every one lands within 1 Lc of its target.

![A table of the generated theme. Each row shows a sample word in the colour on the dark background, then the role, hex, OKLCH lightness, chroma and hue, the chroma asked for and kept, the target contrast and the measured contrast.](contrast-theme-3.png)

## What I learned

My feeling about these themes was real, but I'd blamed the wrong thing. Ayu isn't high contrast. It's saturated, and its contrast is lower than Catppuccin's almost everywhere. Catppuccin's issue isn't that it's low. It's that its tokens are uneven.

On a dark background in sRGB, contrast and saturation pull against each other for blues, violets and oranges. A theme gets to choose, hue by hue. Ayu chose saturation and gave up contrast. Catppuccin mostly chose contrast and stayed pastel. Neither is wrong, but now I know what each one is trading.

Equal contrast also isn't equal loudness. In my theme, the yellow and teal kept chroma 0.110 and the blue kept 0.083. They score the same, and they still don't look equally strong. Contrast is only one of the things a theme has to balance.

And my targets have their own problem. APCA's font table puts Lc 75 at 18px regular text, and most people code at 13 or 14px. Even my evened-out band is under what APCA would ask for at that size.

## What's next

I haven't coded in the generated theme for a real stretch yet, and none of these numbers say how it feels after a few hours. Next I'll export it for VS Code and use it for a week.

## Code and sources

- The code is in [this experiment's folder](../). [`src/palettes.mjs`](../src/palettes.mjs) maps each role and cites the doc line it comes from, and [`src/generate.mjs`](../src/generate.mjs) holds the targets and the solver. `npm run build` prints every number on this page.
- Catppuccin Mocha's colours come from `@catppuccin/palette@1.8.0`, MIT, and its roles from the [style guide](https://github.com/catppuccin/catppuccin/blob/main/docs/style-guide.md) at commit `d09787d`.
- Ayu Dark's colours and roles come from `ayu@9.1.0`, MIT, and its `dist/scheme.d.ts`.
- Contrast comes from `apca-w3@0.1.9`, which implements APCA 0.0.98G-4g. Its licence allows contrast prediction for web content only, so I install it from npm to compute the numbers and none of its code ships here.
- OKLCH conversion and gamut mapping come from `culori@4.0.2`, MIT.
