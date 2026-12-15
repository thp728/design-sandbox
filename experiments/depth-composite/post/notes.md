# Depth composite: post notes

**Point:** one depth map drives every effect, so moving a single number, the focal plane, restyles the whole scene by distance.

**Technique:** Depth Anything V2 estimates depth from one night photo. Each pixel's distance from a focal plane then sets its blur radius, grain amount, glyph size and density, pixel-matrix cell size, colour and the mix between the three layers, all as smooth curves, so there are no bands and no hard edges. Glyph and cell sizes change on nested grids, where a coarse cell blends in over the four fine cells it replaces.

## Files

- `depth-composite.png`: the still, and the clip's first frame.
- `depth-composite.mp4`: a 15 s loop of the focus pulling from the end of the alley to the street in front and back. Then the original photo wipes in by depth, from the far end toward the camera, holds for a second, and the composite wipes back the same way.
- `breakdown/01-photo-and-depth.png` to `04-pixel-matrix.png`: the source and depth map, then each layer on its own, with the glyphs in `03-glyphs.png`.

The post crop uses glyphs and cells 1.8 times the wallpapers' size, so the kanji still read as characters after X shows the post at 720p.

## Alt text

- **Still:** A night alley in Istanbul, mostly black. At the far end a neon KEBAB sign and a scooter's headlight are sharp. Nearer, the walls dissolve into faint violet and blue kanji, then into a grid of small glowing squares at the edges of the frame.
- **Clip:** The same alley as the focus slides from the far end toward the camera and back. As it moves, the near walls sharpen into the photo while the far end blurs into grain, then breaks into kanji and squares. Then it reverses. The original photo, red with neon, then washes in from the far end of the alley toward the camera, holds, and the effect washes back the same way, ending where it began.
- **01-photo-and-depth:** The original photo of the alley, red with neon, on the left half. On the right half, its depth map: near surfaces white, the sky and the end of the alley black.
- **02-soft-focus-and-grain:** The photo layer alone over the whole frame. The end of the alley is sharp, and the nearer walls get softer and grainier with distance.
- **03-glyphs:** The glyph layer alone over the whole frame: the alley drawn in small coloured kanji, sparse near the focus and denser toward the camera, with more complex characters where the scene is brighter, and a soft glow.
- **04-pixel-matrix:** The pixel-matrix layer alone: the alley as a grid of squares whose size follows brightness, with larger cells nearer the camera.

## Credits

- Photo: "Karaköy at night" by Tolga Ahmetler on Unsplash (https://unsplash.com/photos/0ad86b14290f), under the Unsplash License.
- Depth: Depth Anything V2 Large by Lihe Yang et al., under CC BY-NC 4.0. The piece and its post are non-commercial.
- Font: Hiragino Sans W3, which ships with macOS.
- Learned from: @kail_designs (ASCII, bloom and grids), @unseenai (grainy soft focus), @macbethAI (spectral pixel matrix).
