# Contrast theme: a three-post series

Status: paused on 2026-12-05, with part 1 drafted. Public posts wait until the personal site is ready, so each post can link to a full page there instead of a GitHub file. The write-ups and stills here are the source for those pages. Nothing has been posted yet.

## Scope

Three posts on X and LinkedIn, each with its own write-up page and its own set of images.

1. **The setup.** I thought Ayu Dark felt harsher than Catppuccin Mocha because it had more contrast. Harshness is a feeling, but contrast can be measured, so here's how the experiment is set up. This post explains every term the later posts use, and says what result would prove the guess right.
2. **The results.** The measured numbers for both themes, and why they come out that way. This is the post for charts.
3. **The theme.** A third theme generated to sit between them, with a link where people can install it.

Out of scope: on-site pages on the personal site, which isn't ready, and any paid placement.

## Post 1: the setup

Point: harshness can't be measured, contrast can, so test whether contrast is the cause.

The write-up, `post/1-setup/writeup.md`, covers:
- the hunch, and why a number helps;
- APCA and Lc: what the score means, why APCA rather than the WCAG 2 ratio for a dark theme, and APCA's two reference points, Lc 30 as the floor for any text and Lc 75 for 18px regular text;
- OKLCH: lightness, chroma and hue, with chroma as the measure of saturation;
- the method: palettes from each theme's npm package, roles mapped from each theme's own docs, every hex scored against its own background;
- the prediction, stated before any result: if contrast is the cause, Ayu's syntax colours score higher Lc than Catppuccin's.

New images, 16:9, in `post/1-setup/`:
- **An Lc ladder:** the same word on a dark background at Lc 15, 30, 45, 60, 75 and 90, with APCA's two reference points marked. This shows what an Lc number looks like.
- **An OKLCH strip:** one hue swept across chroma at a fixed lightness, and across lightness at a fixed chroma, with each axis labelled.
- **The method diagram:** npm palette → role mapping, citing the doc → hex → APCA Lc and OKLCH chroma.

## Post 2: the results

Point: Ayu has less contrast than Catppuccin on 7 of 8 roles and more saturation, and the sRGB gamut is why the two go together.

The write-up, `post/2-results/writeup.md`, covers the results table, Catppuccin being uneven, Ayu being lower and more saturated, and the gamut trade-off. Saturation as the cause of harshness stays a guess.

Images, up to four for X, in `post/2-results/`:
- **A dumbbell chart:** one row per role, with Catppuccin's and Ayu's Lc as two dots joined by a line, and the Lc 30 and 75 reference lines. It shows 7 of 8 at a glance.
- **The Lc and chroma scatter:** today's `contrast-theme-2.png`, redrawn with the two published themes only.
- **Gamut ceiling curves:** the most chroma each hue can keep at each Lc, as one line per hue, with Ayu's and Catppuccin's actual colours plotted on top. This is the "why" chart.
- **The editors side by side:** today's hero still, with the two published themes only.

The charts follow the `dataviz` skill. Data comes from `data/themes.json` plus a denser ceiling sweep added to `build.mjs`.

## Post 3: the theme

Point: a theme built from contrast targets, what the gamut made it give up, and where to get it.

The write-up, `post/3-theme/writeup.md`, covers the targets as my choices, the solver, chroma asked against chroma kept, and equal contrast not being equal loudness. It says plainly that landing within 0.3 Lc is by construction: it shows the solver works, not a discovery. It also covers what a week of using it showed.

Before this post goes out:
1. **Export it for VS Code.** `npm run export` writes a VS Code colour theme from `generate()`. That means mapping the eight roles to TextMate scopes and semantic tokens, and choosing workbench UI colours (sidebar, tabs, selection, gutter), which is new design work beyond the eight roles.
2. **Use it for a week**, as the README's "Later" line already plans.
3. **Settle the apca-w3 licence** (open question 3).
4. **Publish it** where the link points (open question 2).

Images: a real VS Code screenshot in the theme, the palette table, and one before-and-after crop against Ayu or Catppuccin.

Primitives on npm, meaning the colours as JSON or CSS variables, wait until someone asks for them. No second user exists yet.

## Files

- `post/1-setup/`, `post/2-results/` and `post/3-theme/` each hold that post's PNGs, `notes.md` with alt text, and `writeup.md`.
- The current `post/writeup.md` is split across the three. The current stills move into part 2 once they're redrawn.
- design-sandbox's `AGENTS.md` defines one post kit per experiment. A series needs that rule changed, so I'll suggest the wording, and you commit it alongside your own pending edits to that file.

## Order

1. Post 1: write-up, three images, X and LinkedIn drafts.
2. Post 2: ceiling sweep in `build.mjs`, four charts, write-up, drafts.
3. VS Code export, then a week of use.
4. Licence check, publish, post 3.

Posts 1 and 2 can go out a few days apart while post 3's week runs.

## Acceptance

- Each post's numbers match `npm run build`, and `npm test` passes.
- Each PNG is under 5 MB and readable at phone width.
- Each write-up is in the story shape: why, how, outcome, lesson. The unslop pass is clean.
- Each link resolves after `relay push`, and every push waits for a yes.

## Risks

- **A setup post with no result tends to get less reach.** The setup is the part people scroll past, so post 1 has to earn its place with the Lc ladder and a sharp prediction.
- **Post 3 depends on a week of real use.** If the theme feels wrong, post 3 changes or doesn't run.
- **The licence may rule out shipping the theme as is.** See open question 3.

## Resolved choices

Decided on 2026-12-05:

1. Post 1 hints at the twist without giving it away. It ends with "I measured it, and it didn't come out the way I expected." The proposed "one of my two guesses was wrong" was dropped, because Catppuccin's guess wasn't plainly right either: its mean syntax Lc, 71.8, is higher than Ayu's.
2. Post 3 links to a separate GitHub repo for the theme, with a `.vsix` attached to a release. The Marketplace and Open VSX can come later if people ask.
3. The theme ships as is. It contains only colour values and no apca-w3 code. Generating it is a use the licence doesn't plainly cover, and that's an accepted risk.
4. Post 3 waits for a week of using the theme. Posts 1 and 2 go out a few days apart while the week runs.

## Until parts 2 and 3 exist

`post/writeup.md` stays as the source text for parts 2 and 3, and gets removed once they're written. Nothing links to it.
