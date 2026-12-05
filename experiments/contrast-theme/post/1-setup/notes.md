# Contrast theme, part 1: the setup · post notes

**Point**: I thought Ayu Dark felt harsher than Catppuccin Mocha because it had more contrast. Harshness can't be measured, but contrast can, so this post sets up the test and states the prediction before the results.

**Technique**: Each theme's colours come from its npm package, each role is mapped from the theme's own docs, and every hex is scored with APCA against its own background, plus its OKLCH chroma. The explainer swatches are solved or gamut-checked in `build.mjs`.

**Write-up**: `writeup.md` in this folder, the page the X and LinkedIn posts link to.

## Alt text

- `contrast-theme.png`: Six dark cards side by side, each showing the word "Harsh?" and the code "return lo;" in a grey at a different APCA contrast: Lc 15.1, 30.1, 44.9, 60.0, 74.9 and 90.1. At 15 the text is barely visible; at 90 it's bright. A line under Lc 30 reads "APCA: no text below this", and one under Lc 75 reads "APCA: lowest for 18px regular text".
- `contrast-theme-2.png`: Three rows of swatches explaining OKLCH. The L row shows one blue going from dark to light. The C row shows the same blue going from grey to vivid, with the last two swatches hatched and labelled "not on screen". The h row shows eight hues at the same lightness and chroma.
- `contrast-theme-3.png`: A four-step diagram of the method: take the published colours from the two npm packages, map eight roles from each theme's docs, score contrast with APCA against the theme's background, and score saturation as OKLCH chroma. A table lists the colour each theme assigns to each role. Below, the prediction: if contrast is what makes Ayu feel harsh, Ayu's syntax colours should score higher Lc than Catppuccin's.

## Credits

- JetBrains Mono, the JetBrains Mono Project Authors, SIL Open Font License 1.1.
- Atkinson Hyperlegible Next, the Atkinson Hyperlegible Next Project Authors (Braille Institute), SIL Open Font License 1.1.
- Catppuccin palette, MIT. Ayu palette, MIT. The themes' names are used to identify what was measured.
