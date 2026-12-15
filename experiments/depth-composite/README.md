# Depth composite

- **Track**: texture and shader
- **Style**: a night alley restyled by distance, from sharp photo to film grain to faint bloomed kanji to a halftone pixel matrix, dark and tuned for true black
- **Technique**: a depth map from Depth Anything V2 drives every effect continuously (blur radius, grain amount, glyph size and density, matrix cell size, colour and the mix between layers) from each pixel's distance to a focal plane, with no fixed bands
- **Learned from**: [@kail_designs](https://x.com/kail_designs/status/2130915619797389761) (ASCII, bloom and grids), [@unseenai](https://x.com/unseenai/status/2130779827762327628) (grainy soft focus), [@macbethAI](https://x.com/macbethAI/status/2130829271988105398) (spectral pixel matrix)
- **Status**: kit ready
- **Run**: `./fetch.sh`, then `uv run --no-project -q --with pillow --with numpy --with scipy python -I composite.py` for the three wallpapers in `out/`
- **Credits**:
  - Photo: "Karaköy at night" by Tolga Ahmetler, [Unsplash](https://unsplash.com/photos/0ad86b14290f), under the [Unsplash License](https://unsplash.com/license). Kept out of git; `fetch.sh` downloads it.
  - Depth: [Depth Anything V2 Large](https://huggingface.co/depth-anything/Depth-Anything-V2-Large-hf) by Lihe Yang et al., under CC BY-NC 4.0, so the depth map and everything made from it is for non-commercial use.
  - Fonts: Hiragino Sans W3 for the kanji, and for katakana, Apple SD Gothic Neo, Apple Braille, Kohinoor Devanagari, Noto Sans Tifinagh and Menlo for the other `--script` options, all shipped with macOS and rendered into the image.

## How it works

1. `depth/estimate.py` runs Depth Anything V2 Large twice on a CUDA machine: at 518 px on the short side, the model's training size, for the scene's layout, and at 1932 px for edges and wires. It keeps the low frequencies of the first pass and the high frequencies of the second, and writes 16-bit disparity to `depth/w9-depth.png`, with its inputs and fit in `depth/w9-depth.json`. It ran on the personal laptop's RTX 4060 in a few seconds, from an ephemeral `uv run --with torch --with transformers --with pillow --with numpy` environment; this Mac can't download the model. The map is committed, so rendering needs no GPU.
2. `composite.py` crops the photo and the depth map for each screen and computes `t`, each pixel's distance from the focal plane in disparity, counted at a third the rate behind it. `t` comes from a softened copy of the depth map, so even a depth jump, such as a wall's edge, changes the effects over a few cells. Every effect is a smooth function of `t`:
   - photo: Gaussian blur radius from 0 to 14 px, interpolated across a stack of blurs, and grain amount, both growing with `t`; its weight fades out from `t` 0.05 to 0.6;
   - glyphs: fade in from 0.03, out by 0.98, over a dim copy of the soft photo so they sit on the scene; glyphs need less light to show as `t` grows, so density grows; glyph size doubles, from 6 px at phone scale, on a nested grid whose coarse cells sit exactly over four fine ones and blend in over them late, from `t` 0.35, as the glyphs give way to the matrix. They're drawn dim, with a light bloom, so they read as texture first. The layer is still called `ascii` in the code and its options;
   - script: `--script` picks the writing system from `SCRIPTS`: `kanji` (the default), `katakana`, `hangul`, `braille`, `devanagari`, `tifinagh` or `latin`, the original ASCII. Each script's ramp is 12 glyphs chosen from its candidates by ink coverage, evenly spaced from lightest to heaviest, so a cell's brightness picks a glyph the same way in every script; the brightest cells stop at 80% of the ramp, short of the heaviest glyphs, which read as blobs;
   - pixel matrix: fades in from 0.35; square side tracks the square root of brightness, so cells shrink to nothing instead of switching off; cell size grows from 3 px at phone scale over three nested grid levels, the fine squares shrinking as the coarse square over them grows;
   - colour: the source hue at the far end, then a palette from amber through rose, violet, blue and teal to green up close;
   - depth edges: a faint rim where depth jumps, such as the sign against the wall.
3. A vignette takes the frame edges to black, and anything below 4/255 becomes 0 for OLED screens.

## Outputs

`composite.py [kinds]` writes to `out/`, with the pure-black share of each in `out/black.json`.

| Screen | Kind | Size | Pure black |
| --- | --- | --- | --- |
| Nothing Phone (1), AMOLED | `phone` | 1080×2400 | 49.9% |
| The same, darker (black point at 14/255) | `phone-dark` | 1080×2400 | 71.1% |
| MacBook Pro 16" built-in screen | `macbook` | 3456×2234 | 33.0% |
| LG UltraGear | `lg` | 2560×1440 | 31.4% |

## Post kit

`post/` holds the X post: the still (`depth-composite.png`), a 15 s looping clip of the focus pulling from the end of the alley to the street and back, then a depth wipe to the original photo and back (`depth-composite.mp4`), a four-image `breakdown/`, and `notes.md`, with the point, alt text and credits.

- Still and breakdown: `composite.py square --layers` for the still, then `composite.py square --solo photo`, `--solo ascii` and `--solo matrix` for each layer at full strength across the frame. `01-photo-and-depth.png` puts the photo crop and its depth map side by side.
- Clip frames: `composite.py square --clip` writes 450 PNGs to `out/clip/` in about 40 s. Both wipes start at the far end and travel toward the camera, through depth rank rather than raw depth, so the front crosses the frame at an even pace.
- Encode, with Homebrew's ffmpeg:

  ```sh
  ffmpeg -framerate 30 -i out/clip/frame_%04d.png -c:v libx264 -profile:v high -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart -an post/depth-composite.mp4
  ```

The square crop scales glyphs and matrix cells by 1.8, set in `SIZES`. At the wallpapers' scale, X's 720p re-encode turned the glyphs into horizontal lines; at 1.8 the kanji still read as characters in the X check.

## Studio component

`studio/components/depth-composite.tsx` rebuilds the composite as a WebGL2 shader, installable from the studio's registry. It's a separate port, so changing one doesn't change the other. Pointing at the image moves the focal plane to the depth under the pointer. Without a depth map, it estimates depth in the browser with Depth Anything V2 Small, which is Apache-2.0, unlike the Large model used here. The studio's demo uses this experiment's depth map, scaled to 683×1024 in `studio/public/demo/karakoy-depth.png`.
