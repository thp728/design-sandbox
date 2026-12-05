# Is Ayu harsh because it has more contrast? Setting up the test

*Part 1 of 3. Part 2 has the results, and part 3 the theme I built from them.*

Catppuccin Mocha feels easy on the eyes to me, and Ayu Dark feels harsh. I assumed that was contrast. Catppuccin's pastels don't have enough of it, and Ayu has plenty but pushes it too far.

Harsh is a feeling, though, and I can't measure a feeling. Contrast I can measure. So before arguing about which theme is better, I set up an experiment to check whether contrast is even the right suspect. This post is the setup: the three ideas you need, how I measured, and what result would prove me right.

## Contrast, as a number

The contrast check most people know is the WCAG 2 ratio, the "4.5:1" from accessibility audits. It gives the same score whichever way round the colours go, light text on dark or dark text on light. Our eyes don't read those two the same way, and a dark theme is entirely light text on dark.

So I used APCA instead. APCA is a newer contrast model, developed as a candidate for WCAG 3 and still in beta, and it treats the two directions differently. Its score is called Lc. A bigger Lc means more contrast, and light text on a dark background comes out negative, so I'll just talk about its size.

The numbers mean little until you see them, so here's one grey at six levels on the same dark background:

![Six dark cards side by side, each showing the word "Harsh?" and the code "return lo;" in a grey at a different APCA contrast: Lc 15.1, 30.1, 44.9, 60.0, 74.9 and 90.1. At 15 the text is barely visible; at 90 it's bright. A line under Lc 30 reads "APCA: no text below this", and one under Lc 75 reads "APCA: lowest for 18px regular text".](contrast-theme.png)

APCA's guidance gives two useful reference points. No text should go under Lc 30. And Lc 75 is the lowest its font table allows for 18px text at regular weight. Most people code smaller than 18px, so for editor text, higher is better.

## Saturation, as a number

I also measured how vivid each colour is, in case that mattered too. For that I used OKLCH, a way of describing a colour with three numbers:

- L, lightness, from black to white;
- C, chroma, which is how saturated or vivid the colour is, starting at 0 for grey;
- h, hue, the angle around the colour wheel.

OKLCH is built so that equal steps in each number look roughly equally different, which makes it fair for comparing colours from two different themes.

![Three rows of swatches. The L row shows one blue going from dark to light. The C row shows the same blue going from grey to vivid, with the last two swatches hatched and labelled "not on screen". The h row shows eight hues at the same lightness and chroma, from pink through orange, yellow, green, teal, blue and violet.](contrast-theme-2.png)

Look at the hatched swatches at the end of the chroma row. A normal screen can't show every combination of these three numbers. That light, very vivid blue simply doesn't exist in sRGB, the range of colours most screens use. Keep it in mind for part 2.

## How I measured

I wanted to measure both themes the way their authors meant them, so I didn't pick colours by eye or from screenshots.

1. I took each palette from its published npm package, `@catppuccin/palette@1.8.0` and `ayu@9.1.0`.
2. I mapped eight roles, body text, keyword, string, function, type, constant, operator and comment, using each theme's own documentation. Catppuccin's style guide has a table of which colour goes on which kind of code. Ayu documents each colour in its package's type definitions.
3. I scored each colour's APCA contrast against that theme's own editor background, as the 8-bit hex a screen actually shows.
4. I measured each colour's OKLCH chroma.

![A four-step diagram. Take the published colours, from the two npm packages. Map roles from each theme's docs, with a table of all eight roles and the colour each theme assigns, such as keyword: Mauve in Catppuccin and syntax.keyword in Ayu. Score contrast, with the example "#cba6f7 on #1e1e2e, Lc 60.8". Score saturation, with "chroma 0.119". Below, the prediction: if contrast is what makes Ayu feel harsh, Ayu's syntax colours should score higher Lc than Catppuccin's.](contrast-theme-3.png)

## The prediction

If my hunch is right, the numbers should show it plainly. Ayu's syntax colours should score higher Lc than Catppuccin's, and Catppuccin's should sit low.

I wrote that down before looking at the results, so I couldn't move the goalposts afterwards.

## What setting it up taught me

The measuring turned out to be the easy part. Deciding which colour counts as the "keyword" colour was harder than I expected. Pick the mapping yourself and anyone can say you stacked the deck. Using each theme's own docs fixes that, but the docs don't cover everything. Catppuccin marks its editor table as a work in progress, and Ayu documents no colour for punctuation or parameters. So I measured only the eight roles both themes document.

I measured it, and it didn't come out the way I expected. That's part 2.

## Code and sources

- The code is in [this experiment's folder](../../). [`src/palettes.mjs`](../../src/palettes.mjs) maps each role and cites the doc line it comes from. `npm run build` prints every number.
- Catppuccin Mocha's colours come from `@catppuccin/palette@1.8.0`, MIT, and its roles from the [style guide](https://github.com/catppuccin/catppuccin/blob/main/docs/style-guide.md) at commit `d09787d`.
- Ayu Dark's colours and roles come from `ayu@9.1.0`, MIT, and its `dist/scheme.d.ts`.
- Contrast comes from `apca-w3@0.1.9`, which implements APCA 0.0.98G-4g. I install it from npm to compute the numbers, and none of its code ships here.
- OKLCH conversion comes from `culori@4.0.2`, MIT.
