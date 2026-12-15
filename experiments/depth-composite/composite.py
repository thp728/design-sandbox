"""Depth composite of "Karaköy at night" (Tolga Ahmetler, Unsplash): one photo restyled by
three effects, each driven continuously by a depth map from Depth Anything V2.

Usage: python composite.py [kinds] [--focus F] [--out DIR] [--layers] [--script S]
  kinds    comma list from SIZES (default: phone,macbook,lg)
  --focus  disparity of the focal plane, 0 = far, 1 = near (default: FOCUS)
  --out    output folder (default: out)
  --layers also write each pass and the depth and weight maps, for the breakdown
  --script the glyphs' writing system, from SCRIPTS (default: SCRIPT)

Every effect reads t, the distance from the focal plane in disparity, so nothing is cut
into bands. As t grows:
  - the photo softens (blur radius) and gains film grain (amount), then fades out;
  - glyphs fade in, growing in size and density, with bloom. They are kanji by default,
    the "ascii" layer keeping its name from the Latin ramp it started with;
  - a halftone pixel matrix takes over, its cells growing; each square's side tracks
    brightness, so cells shrink to nothing instead of switching off.
Glyph and cell sizes change on nested grids that share an origin: a coarse cell blends
in over the four finer cells it replaces as t grows. The effects follow a softened copy
of the depth map, so even a depth jump changes them over a few cells, not at a line. Colour runs from the source hue at the far end through
a palette up close. Depth edges, such as the sign against the wall, get a faint rim.
Everything below 4/255 is set to 0 for OLED screens.
"""
import argparse, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO = os.path.join(HERE, "src", "w9-full.jpg")
DEPTH = os.path.join(HERE, "depth", "w9-depth.png")
FONT = "/System/Library/Fonts/Menlo.ttc"
FOCUS = 0.12  # the far end of the alley, where the scooter is
SPREAD = 0.5  # disparity in front of the focal plane at which the matrix has fully taken over
SPREAD_BACK = 1.2  # the same, behind it
# name: (width, height, crop centre as a fraction of the photo, spread, black point, marks)
# The phone's tall crop leaves out the near walls, so a smaller spread brings the effects
# in sooner. The black point maps everything at or below it to 0 and rescales the rest.
# Marks scales glyphs and matrix cells: the square is the post crop, and X shows it at
# 720p, where glyphs at wallpaper size read as lines instead of characters.
SIZES = {
    "phone": (1080, 2400, (0.55, 0.5), 0.38, 0, 1),
    "phone-dark": (1080, 2400, (0.55, 0.5), 0.38, 14, 1),
    "macbook": (3456, 2234, (0.5, 0.5), SPREAD, 0, 1),
    "lg": (2560, 1440, (0.5, 0.5), SPREAD, 0, 1),
    "square": (1080, 1080, (0.55, 0.56), SPREAD, 0, 1.8),
}
# far (D = 0) to near (D = 1); the far end blends with the source colour instead
PALETTE = np.array([
    [255, 160, 80], [245, 90, 120], [180, 80, 230], [100, 100, 255],
    [50, 160, 240], [40, 210, 200], [90, 230, 150], [170, 240, 120],
], np.float32) / 255

F = "/System/Library/Fonts/"
# name: (font file, face index, candidate glyphs, cell width and height per font size).
# Each script's ramp is RAMP_LEN glyphs picked from its candidates by ink coverage, so a
# cell's brightness picks a glyph by how much ink it puts down, whatever the script.
SCRIPTS = {
    "latin": (FONT, 0, ".,:;-=+*x#%@", (0.62, 1.25)),
    "katakana": (F + "ヒラギノ角ゴシック W3.ttc", 0, "".join(map(chr, range(0xFF66, 0xFF9E))), (0.62, 1.25)),
    "kanji": (F + "ヒラギノ角ゴシック W3.ttc", 0,
              "一二三十口人入八川工土上下山大小中日月木水火田目石百年色車金雨電語働曜議驚鬱", (1.0, 1.1)),
    "hangul": (F + "AppleSDGothicNeo.ttc", 0,
               "".join(chr(c) for c in np.random.default_rng(3).choice(np.arange(0xAC00, 0xD7A4), 300, False)), (1.0, 1.1)),
    "braille": (F + "Apple Braille.ttf", 0, "".join(map(chr, range(0x2801, 0x2900))), (0.7, 1.25)),
    "devanagari": (F + "Kohinoor.ttc", 4, "कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह", (0.8, 1.3)),
    "tifinagh": (F + "Supplemental/NotoSansTifinagh-Regular.otf", 0, "".join(map(chr, range(0x2D30, 0x2D68))), (0.8, 1.25)),
}
SCRIPT = "kanji"
RAMP_LEN = 12
GLOW = 0.2
DENSITY = 0.8  # the brightest cells stop short of the heaviest glyphs, which read as blobs


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def crop_box(sw, sh, w, h, centre):
    """The largest box of the output's aspect ratio inside the photo, around centre."""
    ar = w / h
    cw, ch = (sh * ar, sh) if sw / sh > ar else (sw, sw / ar)
    x0 = min(max(0, centre[0] * sw - cw / 2), sw - cw)
    y0 = min(max(0, centre[1] * sh - ch / 2), sh - ch)
    return (x0, y0, x0 + cw, y0 + ch)


def load_depth(path, photo_size, box, w, h):
    """Disparity for the crop at output size, as 0 (far) to 1 (near) over the whole photo."""
    dm = Image.open(path)
    d = np.asarray(dm, np.float32) / 65535
    lo, hi = np.percentile(d, [1, 99.5])
    sx, sy = dm.width / photo_size[0], dm.height / photo_size[1]
    db = tuple(v * s for v, s in zip(box, (sx, sy, sx, sy)))
    out = Image.fromarray(d).resize((w, h), Image.BICUBIC, box=db)
    return np.clip((np.asarray(out, np.float32) - lo) / (hi - lo), 0, 1)


def lum_of(a):
    l = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    return np.maximum(l, 0.35 * a[..., 0])  # neon red still reads as light


def palette(D):
    pos = np.clip(D, 0, 1) * (len(PALETTE) - 1)
    i0 = np.floor(pos).astype(int).clip(0, len(PALETTE) - 2)
    f = (pos - i0)[..., None]
    return PALETTE[i0] * (1 - f) + PALETTE[i0 + 1] * f


def hue_of(a):
    return a / (a.max(-1, keepdims=True) + 1e-4)


def cells_of(arr, cw, ch):
    """Box-average a float (h, w, c) array over a grid of cw x ch cells from the top left."""
    h, w = arr.shape[:2]
    cols, rows = -(-w // cw), -(-h // ch)
    arr = np.pad(arr, ((0, rows * ch - h), (0, cols * cw - w), (0, 0)), mode="edge")
    out = [np.asarray(Image.fromarray(np.ascontiguousarray(arr[..., i])).resize((cols, rows), Image.BOX), np.float32)
           for i in range(arr.shape[2])]
    return np.stack(out, -1)


def expand(cells, cw, ch, h, w):
    """Repeat each cell's value over its cw x ch pixels, cropped to h x w."""
    return np.repeat(np.repeat(cells, ch, 0), cw, 1)[:h, :w]


def level_weights(p, cw, ch, n):
    """Crossfade weights for nested grids whose cells are (cw, ch) * 2**k.

    p is the wanted level, 0 to n - 1, per pixel. Each level's weight is a tent around its
    index, averaged over that level's own cells, so a mark has one weight per cell and the
    weights of the levels sum to about 1. The grids share an origin, so a coarse cell sits
    exactly over the four fine cells it replaces, and the swap is a blend, not a cut.
    """
    h, w = p.shape
    out = []
    for k in range(n):
        tent = np.clip(1 - np.abs(p - k), 0, 1)
        kw, kh = cw * 2**k, ch * 2**k
        out.append(expand(cells_of(tent[..., None], kw, kh), kw, kh, h, w)[..., 0])
    return out


BLUR_LEVELS = np.array([0, 1, 2, 4, 8, 16, 32], np.float32)


def blur_stack(base, u):
    """The photo at each blur radius in BLUR_LEVELS * u, for variable_blur."""
    stack = [np.asarray(base, np.float32) / 255]
    for s in BLUR_LEVELS[1:] * u:
        stack.append(np.asarray(base.filter(ImageFilter.GaussianBlur(float(s))), np.float32) / 255)
    return stack


def variable_blur(stack, sig, u):
    """Per-pixel Gaussian blur: interpolate the stack in log radius."""
    levels = BLUR_LEVELS * u
    pos = np.interp(sig, levels, np.arange(len(levels)))
    i0 = np.floor(pos).astype(int).clip(0, len(levels) - 2)
    f = (pos - i0)[..., None]
    out = np.zeros_like(stack[0])
    for i in range(len(levels) - 1):
        m = (i0 == i)[..., None]
        out += np.where(m, stack[i] * (1 - f) + stack[i + 1] * f, 0)
    return out


def draw_glyphs(script, chars, fs, cw, ch):
    """Each glyph in its own cw x ch cell, centred on its advance, on a shared baseline."""
    path, index = SCRIPTS[script][:2]
    font = ImageFont.truetype(path, int(round(fs)), index=index)
    boxes = [font.getbbox(c) for c in chars]
    top, bot = min(b[1] for b in boxes), max(b[3] for b in boxes)
    masks = []
    for c in chars:
        g = Image.new("L", (cw, ch), 0)
        ImageDraw.Draw(g).text(((cw - font.getlength(c)) / 2, (ch - (bot - top)) / 2 - top), c, font=font, fill=255)
        masks.append(np.asarray(g, np.float32) / 255)
    return np.stack(masks)


_ramps = {}


def ramp(script):
    """RAMP_LEN glyphs from the script's candidates, spaced evenly in ink coverage."""
    if script not in _ramps:
        path, index, chars, (fw, fh) = SCRIPTS[script]
        fs = 48
        cover = draw_glyphs(script, chars, fs, int(fs * fw), int(fs * fh)).mean((1, 2))
        # a candidate the font lacks draws as its missing-glyph box; drop those
        tofu = draw_glyphs(script, "͸", fs, int(fs * fw), int(fs * fh)).mean()
        keep = [i for i in range(len(chars)) if cover[i] > 0 and abs(cover[i] - tofu) > 1e-6]
        keep.sort(key=lambda i: cover[i])
        picks, pool = [], list(keep)
        for target in np.linspace(cover[keep[0]], cover[keep[-1]], RAMP_LEN):
            best = min(pool, key=lambda i: abs(cover[i] - target))
            picks.append(best)
            pool.remove(best)
        _ramps[script] = "".join(chars[i] for i in sorted(picks, key=lambda i: cover[i]))
    return _ramps[script]


def glyph_masks(script, fs, cw, ch):
    """A blank cell, then the script's ramp, light to heavy."""
    m = draw_glyphs(script, ramp(script), fs, cw, ch)
    return np.concatenate([np.zeros_like(m[:1]), m])


def ascii_layer(L, hue, t, wa, u, w, h, script=SCRIPT):
    """Glyphs on two nested grids: glyphs get bigger and denser as t grows."""
    fs0 = 6 * u
    fw, fh = SCRIPTS[script][3]
    cw0, ch0 = int(round(fs0 * fw)), int(round(fs0 * fh))
    # the bigger glyphs come in late, where the glyphs are already fading to the matrix
    lw = level_weights(smooth(t, 0.35, 0.95), cw0, ch0, 2)
    # two overlapping glyphs read as a smudge, so keep the band where both show narrow
    lw = [smooth(x, 0.25, 0.75) for x in lw]
    out = np.zeros((h, w, 3), np.float32)
    for k in range(2):
        cw, ch = cw0 * 2**k, ch0 * 2**k
        masks = glyph_masks(script, fs0 * 2**k, cw, ch)
        cells = cells_of(np.dstack([L, hue, wa, t]), cw, ch)
        Lc, huec, wc, tc = cells[..., 0], cells[..., 1:4], cells[..., 4], cells[..., 5]
        rows, cols = Lc.shape
        idx = np.clip((Lc * DENSITY * RAMP_LEN).round().astype(int), 0, RAMP_LEN)
        alpha = masks[idx].transpose(0, 2, 1, 3).reshape(rows * ch, cols * cw)[:h, :w]
        # density: cells need more light to show where t is small, so the ASCII thins out
        # toward the focal plane instead of stopping at a line
        thresh = 0.38 - 0.18 * smooth(tc, 0.15, 0.7)
        show = smooth(Lc, thresh * 0.4, thresh) * wc
        col = expand(huec * (45 + 130 * Lc[..., None]) * show[..., None], cw, ch, h, w)
        out += alpha[..., None] * col * lw[k][..., None]
    grid = np.zeros((h, w), np.float32)
    grid[::ch0 * 8, :] = 1
    grid[:, ::cw0 * 8] = 1
    return out, grid * wa


def matrix_layer(L, hue, t, wm, u, w, h):
    """Halftone squares on three nested grids, side ~ sqrt(brightness), cells growing with t.

    Between two sizes, the fine squares shrink as the coarse square over them grows, so
    the area each level covers follows its weight and nothing switches on or off.
    """
    c0 = max(2, int(round(3 * u)))
    lw = level_weights(2 * smooth(t, 0.4, 1.0), c0, c0, 3)
    Ln = np.clip((L - 0.03) / 0.4, 0, 1)  # the near field is dark, so lift it a little
    out = np.zeros((h, w, 3), np.float32)
    for k in range(3):
        c = c0 * 2**k
        mc = cells_of(np.dstack([Ln, hue, wm, lw[k]]), c, c)
        Lm, huem, wc, lk = mc[..., 0], mc[..., 1:4], mc[..., 4], mc[..., 5]
        Lm = Lm * smooth(Lm, 0.1, 0.3)  # very dark cells shrink away rather than leave specks
        side = (c - 1) * np.sqrt(Lm * wc * lk)  # weights shrink squares, never cut them
        rows, cols = Lm.shape
        yy, xx = np.mgrid[0:c, 0:c].astype(np.float32) - (c - 1) / 2
        rr = np.tile(np.maximum(np.abs(yy), np.abs(xx)), (rows, cols))[:h, :w]
        sq = np.clip(expand(side[..., None], c, c, h, w)[..., 0] / 2 - rr + 0.5, 0, 1)
        col = sq[..., None] * expand(huem * (40 + 175 * Lm[..., None]), c, c, h, w)
        out = np.maximum(out, col)
    return out


def depth_edges(D, u):
    """Soft rim where depth jumps: gradient magnitude of a slightly blurred depth map."""
    Db = gaussian_filter(D, 1.5 * u)
    gy, gx = np.gradient(Db)
    g = np.hypot(gx, gy) * u  # per phone-scale pixel, so every size gets the same rim
    return smooth(g, 0.004, 0.02)


def prepare(src, kind, script=SCRIPT):
    """Everything about a crop that doesn't depend on the focal plane, computed once."""
    w, h, centre, spread, black, marks = SIZES[kind]
    sw, sh = src.size
    box = crop_box(sw, sh, w, h, centre)
    base = src.resize((w, h), Image.LANCZOS, box=box)
    a = np.asarray(base, np.float32) / 255
    u = min(w, h) / 1080  # 1 at phone and post size
    D = load_depth(DEPTH, src.size, box, w, h)
    # The effects follow a softened copy of the depth map, so where depth jumps, such as a
    # wall's edge against the alley, the change of effect still spreads over a few cells.
    Ds = gaussian_filter(D, 0.015 * min(w, h))
    # colour: source hue far away, the palette up close
    k = smooth(Ds, 0.04, 0.32)[..., None]
    rng = np.random.default_rng(7)
    return dict(
        w=w, h=h, u=u, marks=marks, script=script, spread=spread, black=black, base=base, D=D, Ds=Ds, k=k,
        L=lum_of(a), hue=hue_of(a) * (1 - k) + palette(Ds) * k, blurs=blur_stack(base, u),
        grain=gaussian_filter(rng.normal(0, 1, (h, w)).astype(np.float32), 0.45 * u) * 1.6,
        edges=depth_edges(D, u),
    )


def render(src, kind, focus=FOCUS, layers=False, solo=None, script=SCRIPT):
    return compose(prepare(src, kind, script), focus, layers, solo)


def compose(sc, focus=FOCUS, layers=False, solo=None):
    """The composite at one focal plane. solo names one layer to show at full weight
    everywhere, its sizes still set by depth, for the breakdown."""
    w, h, u, base, D, Ds, k, L, hue = (sc[n] for n in "w h u base D Ds k L hue".split())
    # most walls sit within 0.4 of the far end, so t reaches 1 well before the nearest pixel;
    # behind the focal plane counts for less, so the sky only softens at the default focus
    t = np.clip(np.where(Ds >= focus, (Ds - focus) / sc["spread"], (focus - Ds) / SPREAD_BACK), 0, 1)

    # layer weights, broad overlapping curves on t
    # a little of the soft photo stays under the glyphs, so they sit on the scene
    w_ascii = smooth(t, 0.03, 0.4) * (1 - smooth(t, 0.5, 0.98))
    w_photo = np.maximum(1 - smooth(t, 0.05, 0.6), 0.3 * w_ascii)
    w_matrix = smooth(t, 0.35, 0.9)
    if solo:
        w_photo, w_ascii, w_matrix = (np.full_like(t, float(solo == n)) for n in ("photo", "ascii", "matrix"))

    # photo: blur radius and grain amount grow with t
    sig = 14 * u * smooth(t, 0.0, 0.7) ** 1.3
    blur = variable_blur(sc["blurs"], sig, u)
    Vb = np.clip((lum_of(blur) - 0.035) / 0.6, 0, 1) ** 1.25
    hb = hue_of(blur) * (1 - k) + palette(Ds) * k
    grain = sc["grain"]  # the same grain every frame, so a clip doesn't flicker
    gamt = (3 + 26 * smooth(t, 0.0, 0.5))[..., None]
    photo = hb * (Vb * 245)[..., None] + grain[..., None] * gamt * (0.02 + Vb[..., None])
    photo *= w_photo[..., None]

    La = np.clip((L - 0.03) / 0.42, 0, 1) ** 0.9  # walls are dark, so lift them for the glyphs
    asc, grid = ascii_layer(La, hue, t, w_ascii, u * sc["marks"], w, h, sc["script"])
    mat = matrix_layer(L, hue, t, w_matrix, u * sc["marks"], w, h)
    edge = sc["edges"][..., None] * palette(np.clip(D + 0.15, 0, 1)) * 90 * smooth(t, 0.1, 0.5)[..., None]
    edge = np.asarray(Image.fromarray(np.clip(edge, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2 * u)), np.float32)

    img = photo + asc + mat + edge + (grid * 5)[..., None] * hue
    glow = Image.fromarray(np.clip(asc, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(20 * u))
    img = img + GLOW * np.asarray(glow, np.float32)
    vy, vx = np.mgrid[0:h, 0:w].astype(np.float32)
    edge_dist = np.minimum.reduce([vx, w - 1 - vx, vy, h - 1 - vy]) / (0.06 * min(w, h))
    img *= smooth(edge_dist, 0, 1)[..., None]
    if sc["black"]:
        img = np.clip(img - sc["black"], 0, None) * 255 / (255 - sc["black"])
    img[img.max(-1) < 4] = 0  # pure black for OLED
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    passes = None
    if layers:
        g8 = lambda x: Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))
        passes = {
            "photo": base,
            "depth": g8(D * 255),
            "weights": g8(np.dstack([w_photo, w_ascii, w_matrix]) * 255),
            "soft-grain": g8(photo),
            "ascii": g8(asc + GLOW * np.asarray(glow, np.float32)),
            "matrix": g8(mat),
            "edges": g8(edge * 2.5),
        }
    return out, passes


# The clip: hold at the far focus, pull to the near one, hold, pull back, hold. Then the
# original photo wipes in by depth, holds, and the composite wipes back. Both wipes start
# at the far end of the alley and travel toward the camera. The last frame leads straight
# into the first, so it loops.
FOCUS_NEAR = 0.7
# (seconds, move): a focus move ("in", "out") or a wipe ("photo", "composite")
CLIP = [(1.5, None), (4.0, "in"), (2.0, None), (4.0, "out"), (0.5, None),
        (1.0, "photo"), (1.0, None), (1.0, "composite")]
FPS = 30
WIPE_EDGE = 0.18  # share of the depth ranks over which the wipe's front fades, so it has no hard line


def clip_state(i):
    """Focal plane and wipe for frame i: (focus, front, photo_after). front runs 0 to 1 as
    a wipe's front crosses the depth ranks; photo_after says which side it leaves behind,
    so a frame shows the photo where front has passed if True, the composite if False.
    Each move eases with smootherstep."""
    tsec, f, photo = i / FPS, FOCUS, False
    for dur, move in CLIP:
        if tsec < dur:
            x = tsec / dur
            e = x * x * x * (x * (x * 6 - 15) + 10)
            if move in ("in", "out"):
                return FOCUS + (FOCUS_NEAR - FOCUS) * (e if move == "in" else 1 - e), 1.0, photo
            if move:
                return f, e, move == "photo"
            return f, 1.0, photo
        tsec -= dur
        f = FOCUS_NEAR if move == "in" else FOCUS if move == "out" else f
        photo = {"photo": True, "composite": False}.get(move, photo)
    return f, 1.0, photo


def wipe(sc, composite, front, photo_after):
    """Blend the composite and the original photo along a front that sweeps from far to near.
    The front moves through depth rank rather than depth, so it covers the frame at an even
    pace even though most of the scene sits in a narrow band of depth."""
    if "rank" not in sc:
        Ds = sc["Ds"]
        r = np.empty(Ds.size, np.float32)
        r[np.argsort(Ds, axis=None)] = np.linspace(0, 1, Ds.size, dtype=np.float32)
        sc["rank"] = r.reshape(Ds.shape)
    pos = -WIPE_EDGE + front * (1 + 2 * WIPE_EDGE)  # just outside the range at each end
    passed = smooth(pos - sc["rank"], 0, WIPE_EDGE)[..., None]  # 1 where the front has gone by
    m = passed if photo_after else 1 - passed  # the photo's weight
    a = np.asarray(composite, np.float32) * (1 - m) + np.asarray(sc["base"], np.float32) * m
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


_scene = None


def _clip_init(kind):
    global _scene
    _scene = prepare(Image.open(PHOTO).convert("RGB"), kind)


def _clip_frame(job):
    i, out = job
    focus, front, photo_after = clip_state(i)
    if photo_after and front == 1.0:
        im = _scene["base"]  # the photo on its own, no need to compose
    else:
        im, _ = compose(_scene, focus)
        if front < 1.0:
            im = wipe(_scene, im, front, photo_after)
    im.save(os.path.join(out, f"frame_{i:04d}.png"))
    return i


def render_clip(kind, out):
    """Write every frame of the focus pull as a PNG, in parallel."""
    from multiprocessing import get_context
    os.makedirs(out, exist_ok=True)
    n = round(sum(d for d, _ in CLIP) * FPS)
    with get_context("spawn").Pool(max(1, os.cpu_count() - 2), _clip_init, (kind,)) as pool:
        for done, _ in enumerate(pool.imap_unordered(_clip_frame, [(i, out) for i in range(n)]), 1):
            if done % 60 == 0 or done == n:
                print(f"{done}/{n} frames")


def black_share(im):
    return float((np.asarray(im).max(2) == 0).mean())


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("kinds", nargs="?", default="phone,macbook,lg")
    ap.add_argument("--focus", type=float, default=FOCUS)
    ap.add_argument("--out", default=os.path.join(HERE, "out"))
    ap.add_argument("--layers", action="store_true")
    ap.add_argument("--solo", choices=["photo", "ascii", "matrix"], help="one layer at full weight everywhere")
    ap.add_argument("--script", choices=list(SCRIPTS), default=SCRIPT)
    ap.add_argument("--clip", action="store_true", help="render the focus-pull frames of the first kind to OUT/clip")
    opts = ap.parse_args()
    if opts.clip:
        render_clip(opts.kinds.split(",")[0], os.path.join(opts.out, "clip"))
        raise SystemExit
    focus, out, kinds = opts.focus, opts.out, opts.kinds.split(",")
    src = Image.open(PHOTO).convert("RGB")
    os.makedirs(out, exist_ok=True)
    report_path = os.path.join(out, "black.json")
    report = json.load(open(report_path)) if os.path.exists(report_path) else {}
    for kind in kinds:
        w, h = SIZES[kind][:2]
        im, passes = render(src, kind, focus, opts.layers, opts.solo, opts.script)
        # a solo layer or another script gets its own file and report entry
        tag = kind + (f"_{opts.solo}" if opts.solo else "") + (f"_{opts.script}" if opts.script != SCRIPT else "")
        p = os.path.join(out, f"depth-composite_{kind}_{w}x{h}{tag[len(kind):]}.png")
        im.save(p, optimize=True)
        report[tag] = round(black_share(im) * 100, 1)
        print(f"{os.path.basename(p)}: pure black {report[tag]}%, {os.path.getsize(p) / 1e6:.1f} MB")
        for name, layer in (passes or {}).items():
            layer.save(os.path.join(out, f"layer_{kind}_{name}.png"))
    json.dump(report, open(report_path, "w"), indent=1)
