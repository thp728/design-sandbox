"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * A photo restyled by its depth map. Each pixel's distance from a focal plane sets its blur
 * and grain, then fades it into glyphs and a halftone pixel matrix, so moving the focal
 * plane restyles the scene by distance. Pointing at the image moves the focal plane to the
 * depth under the pointer.
 *
 * With no depthSrc, the browser estimates depth itself with Depth Anything V2 Small
 * (Apache-2.0) through transformers.js: WebGPU in fp16 where the GPU supports it, else
 * WebAssembly in 8-bit. The model, 50 MB or 27 MB, downloads from Hugging Face once and
 * stays in the browser's cache.
 */
export type DepthCompositeProps = {
  /** The photo. Another origin must allow CORS, since the shader reads its pixels. */
  src: string
  /** A disparity map of the same framing, white near and black far. Leave it out to estimate depth in the browser. */
  depthSrc?: string
  /** Describes the photo, for screen readers. */
  alt: string
  /** The focal plane, 0 at the farthest point to 1 at the nearest. Set it to control the focus yourself. */
  focus?: number
  /** Where the focal plane rests when the pointer isn't over the image. */
  defaultFocus?: number
  /** Called with the depth under the pointer as it moves, and with defaultFocus when it leaves. */
  onFocusChange?: (focus: number) => void
  /** Whether pointing at the image moves the focal plane. */
  interactive?: boolean
  /** Candidate glyphs. The component keeps 12, evenly spaced by how much ink each puts down. */
  glyphs?: string
  /** The small glyphs' font size in CSS pixels. Larger glyphs and the matrix cells scale with it. */
  glyphSize?: number
  className?: string
}

const KANJI = "一二三十口人入八川工土上下山大小中日月木水火田目石百年色車金雨電語働曜議驚鬱"
const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif'
const MODEL = "onnx-community/depth-anything-v2-small"
const RAMP_LEN = 12
const MAX_PHOTO = 2048 // long side of the photo texture
const MAX_DEPTH = 1024 // long side of the depth map, and of the image the model sees

type Status =
  | { kind: "loading" }
  | { kind: "model"; progress: number | null }
  | { kind: "estimating" }
  | { kind: "ready" }
  | { kind: "error"; message: string }

type Depth = { width: number; height: number; soft: Float32Array; packed: Uint8Array }

export function DepthComposite({
  src,
  depthSrc,
  alt,
  focus,
  defaultFocus = 0.12,
  onFocusChange,
  interactive = true,
  glyphs = KANJI,
  glyphSize = 7,
  className,
}: DepthCompositeProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const sceneRef = React.useRef<Scene | null>(null)
  const [status, setStatus] = React.useState<Status>({ kind: "loading" })
  const [noWebGL, setNoWebGL] = React.useState(false)
  const [pointerFocus, setPointerFocus] = React.useState<number | null>(null)
  const target = focus ?? pointerFocus ?? defaultFocus

  // The GL scene lives as long as the canvas.
  React.useEffect(() => {
    const canvas = canvasRef.current!
    const scene = createScene(canvas)
    if (!scene) {
      setNoWebGL(true)
      return
    }
    sceneRef.current = scene
    const resize = () => scene.resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  React.useEffect(() => {
    sceneRef.current?.setGlyphs(glyphs, glyphSize)
  }, [glyphs, glyphSize])

  React.useEffect(() => {
    sceneRef.current?.setTarget(target)
  }, [target])

  // Load the photo, then its depth: from depthSrc, or estimated in the browser.
  React.useEffect(() => {
    if (noWebGL) return
    let cancelled = false
    const live = (s: Status) => !cancelled && setStatus(s)
    ;(async () => {
      live({ kind: "loading" })
      const photo = await loadImage(src)
      if (cancelled) return
      sceneRef.current?.setPhoto(photo)
      const [w, h] = fit(photo.naturalWidth, photo.naturalHeight, MAX_DEPTH)
      let raw: Uint8Array
      if (depthSrc) {
        raw = redChannel(draw(await loadImage(depthSrc), w, h))
      } else {
        raw = await estimateDepth(draw(photo, w, h), live)
      }
      if (cancelled) return
      const depth = prepareDepth(raw, w, h)
      sceneRef.current?.setDepth(depth)
      live({ kind: "ready" })
    })().catch((e: unknown) => live({ kind: "error", message: e instanceof Error ? e.message : String(e) }))
    return () => {
      cancelled = true
      sceneRef.current?.clearDepth()
    }
  }, [src, depthSrc, noWebGL])

  const pointTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const scene = sceneRef.current
    if (!interactive || !scene) return
    const r = e.currentTarget.getBoundingClientRect()
    const d = scene.depthAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
    if (d === null) return
    if (focus === undefined) setPointerFocus(d)
    onFocusChange?.(d)
  }
  const leave = () => {
    if (!interactive) return
    if (focus === undefined) setPointerFocus(null)
    onFocusChange?.(defaultFocus)
  }

  return (
    <div role="img" aria-label={alt} className={cn("relative overflow-hidden bg-black", className)}>
      {noWebGL ? (
        // eslint-disable-next-line @next/next/no-img-element -- any photo URL, no Next image config
        <img src={src} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 size-full touch-pan-y"
          onPointerMove={pointTo}
          onPointerDown={pointTo}
          onPointerLeave={leave}
        />
      )}
      {status.kind !== "ready" && !noWebGL && (
        <p
          aria-live="polite"
          className="absolute bottom-3 left-3 rounded-md bg-black/70 px-2.5 py-1.5 font-mono text-[11px] text-white/75 backdrop-blur"
        >
          {statusText(status)}
        </p>
      )}
    </div>
  )
}

function statusText(s: Status) {
  switch (s.kind) {
    case "loading":
      return "Loading photo"
    case "model":
      return s.progress === null ? "Loading depth model" : `Downloading depth model ${Math.round(s.progress)}%`
    case "estimating":
      return "Estimating depth"
    case "error":
      return `Couldn't load: ${s.message}`
    default:
      return ""
  }
}

// ---------------------------------------------------------------------------------------
// Images and depth

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`image failed to load: ${url.slice(0, 80)}`))
    img.src = url
  })
}

/** The largest size within max on the long side, keeping the aspect ratio. */
function fit(w: number, h: number, max: number): [number, number] {
  const s = Math.min(1, max / Math.max(w, h))
  return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))]
}

function draw(img: CanvasImageSource, w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const ctx = c.getContext("2d", { willReadFrequently: true })!
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(img, 0, 0, w, h)
  return c
}

function redChannel(c: HTMLCanvasElement) {
  const px = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data
  const out = new Uint8Array(c.width * c.height)
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4]
  return out
}

type Estimator = (image: unknown) => Promise<{ depth: { data: ArrayLike<number> } }>
let estimator: Promise<Estimator> | null = null
let reportProgress: ((s: Status) => void) | null = null

/** Depth Anything V2 Small, loaded once per page and shared by every instance. */
async function estimateDepth(canvas: HTMLCanvasElement, report: (s: Status) => void) {
  reportProgress = report
  report({ kind: "model", progress: null })
  const { pipeline, RawImage } = await import("@huggingface/transformers")
  if (!estimator) {
    estimator = (async () => {
      const f16 = await webgpuHasF16()
      const progress_callback = (p: { status: string; progress?: number }) => {
        if (p.status === "progress_total") reportProgress?.({ kind: "model", progress: p.progress ?? null })
      }
      const options = f16
        ? ({ device: "webgpu", dtype: "fp16", progress_callback } as const)
        : ({ device: "wasm", dtype: "q8", progress_callback } as const)
      try {
        return (await pipeline("depth-estimation", MODEL, options)) as unknown as Estimator
      } catch (e) {
        throw new Error(`the depth model (${e instanceof Error ? e.message : e})`)
      }
    })()
    estimator.catch(() => (estimator = null))
  }
  const run = await estimator
  report({ kind: "estimating" })
  const { depth } = await run(RawImage.fromCanvas(canvas))
  return Uint8Array.from(depth.data)
}

async function webgpuHasF16() {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu
  try {
    return !!(await gpu?.requestAdapter())?.features.has("shader-f16")
  } catch {
    return false
  }
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Three running-sum box blurs in each direction, which approximate a Gaussian of sigma. */
function blur(src: Float32Array, w: number, h: number, sigma: number) {
  const r = Math.max(0, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2))
  if (r === 0) return src.slice()
  let a = src.slice()
  let b = new Float32Array(a.length)
  const pass = (from: Float32Array, to: Float32Array, n: number, lines: number, step: number, lineStep: number) => {
    for (let l = 0; l < lines; l++) {
      const o = l * lineStep
      let sum = 0
      for (let i = -r; i <= r; i++) sum += from[o + Math.min(n - 1, Math.max(0, i)) * step]
      for (let i = 0; i < n; i++) {
        to[o + i * step] = sum / (2 * r + 1)
        sum += from[o + Math.min(n - 1, i + r + 1) * step] - from[o + Math.max(0, i - r) * step]
      }
    }
  }
  for (let k = 0; k < 3; k++) {
    pass(a, b, w, h, 1, w)
    ;[a, b] = [b, a]
    pass(a, b, h, w, w, 1)
    ;[a, b] = [b, a]
  }
  return a
}

/**
 * Disparity from 0 (far) to 1 (near), clipped to its 1st and 99.5th percentiles; a softened
 * copy that the effects follow, so a depth jump changes them over a few cells; and a faint
 * rim where depth jumps. All three go to the GPU packed in one RGBA texture.
 */
function prepareDepth(raw: Uint8Array, w: number, h: number): Depth {
  const hist = new Uint32Array(256)
  for (const v of raw) hist[v]++
  const at = (q: number) => {
    let n = 0
    for (let v = 0; v < 256; v++) if ((n += hist[v]) >= q * raw.length) return v
    return 255
  }
  const lo = at(0.01)
  const hi = Math.max(lo + 1, at(0.995))
  const D = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) D[i] = Math.min(1, Math.max(0, (raw[i] - lo) / (hi - lo)))
  const n = Math.min(w, h)
  const soft = blur(D, w, h, 0.015 * n)
  // the rim, measured per 1/1080 of the short side so every size gets the same one
  const Db = blur(D, w, h, (1.5 * n) / 1080)
  const rim = new Float32Array(D.length)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const gx = (Db[y * w + Math.min(w - 1, x + 1)] - Db[y * w + Math.max(0, x - 1)]) / 2
      const gy = (Db[Math.min(h - 1, y + 1) * w + x] - Db[Math.max(0, y - 1) * w + x]) / 2
      rim[i] = smooth(0.004, 0.02, (Math.hypot(gx, gy) * n) / 1080)
    }
  const edges = blur(rim, w, h, (1.2 * n) / 1080)
  const packed = new Uint8Array(D.length * 4)
  for (let i = 0; i < D.length; i++) {
    packed[i * 4] = D[i] * 255
    packed[i * 4 + 1] = soft[i] * 255
    packed[i * 4 + 2] = edges[i] * 255
    packed[i * 4 + 3] = 255
  }
  return { width: w, height: h, soft, packed }
}

// ---------------------------------------------------------------------------------------
// Glyphs

type Atlas = { canvas: HTMLCanvasElement; cell: [number, number] }

const ramps = new Map<string, string[]>()

/** RAMP_LEN glyphs from the candidates, spaced evenly in ink coverage, light to heavy. */
function ramp(glyphs: string) {
  const cached = ramps.get(glyphs)
  if (cached) return cached
  const fs = 48
  const c = document.createElement("canvas")
  c.width = c.height = fs * 2
  const ctx = c.getContext("2d", { willReadFrequently: true })!
  ctx.font = `${fs}px ${FONT}`
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"
  const cover = (ch: string) => {
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = "#fff"
    ctx.fillText(ch, fs, fs)
    const px = ctx.getImageData(0, 0, c.width, c.height).data
    let sum = 0
    for (let i = 0; i < px.length; i += 4) sum += px[i]
    return sum / (px.length / 4) / 255
  }
  // a glyph no installed font has draws as the missing-glyph box, or as nothing
  const tofu = cover("͸")
  const scored = Array.from(new Set(Array.from(glyphs)))
    .map((ch) => ({ ch, c: cover(ch) }))
    .filter((g) => g.c > 0 && Math.abs(g.c - tofu) > 1e-6)
    .sort((a, b) => a.c - b.c)
  if (scored.length === 0) throw new Error("none of the glyphs can be drawn")
  const pool = [...scored]
  const picks: typeof scored = []
  const lo = scored[0].c
  const hi = scored[scored.length - 1].c
  for (let i = 0; i < Math.min(RAMP_LEN, scored.length); i++) {
    const want = lo + ((hi - lo) * i) / (RAMP_LEN - 1)
    let best = 0
    for (let j = 1; j < pool.length; j++) if (Math.abs(pool[j].c - want) < Math.abs(pool[best].c - want)) best = j
    picks.push(pool.splice(best, 1)[0])
  }
  // fewer candidates than the ramp: repeat the heaviest, so the brightest cells still get ink
  while (picks.length < RAMP_LEN) picks.push(picks[picks.length - 1])
  const out = picks.sort((a, b) => a.c - b.c).map((g) => g.ch)
  ramps.set(glyphs, out)
  return out
}

/**
 * The ramp drawn white on black at device pixels: row 0 holds the small glyphs, in cells
 * of cell[0] x cell[1], after one blank cell; row 1 the same at twice the size.
 */
function buildAtlas(glyphs: string, fontPx: number): Atlas {
  const chars = ramp(glyphs)
  const c = document.createElement("canvas")
  const ctx = c.getContext("2d")!
  ctx.font = `${fontPx}px ${FONT}`
  const advance = Math.max(...chars.map((ch) => ctx.measureText(ch).width))
  const cell: [number, number] = [Math.max(2, Math.ceil(advance)), Math.max(2, Math.round(fontPx * 1.1))]
  c.width = (RAMP_LEN + 1) * cell[0] * 2
  c.height = cell[1] * 3
  const g = c.getContext("2d")!
  g.fillStyle = "#000"
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = "#fff"
  g.textAlign = "center"
  for (let level = 0; level < 2; level++) {
    const s = 2 ** level
    g.font = `${fontPx * s}px ${FONT}`
    // one shared baseline, with the ramp's tallest ink centred in the cell
    const m = chars.map((ch) => g.measureText(ch))
    const up = Math.max(...m.map((x) => x.actualBoundingBoxAscent))
    const down = Math.max(...m.map((x) => x.actualBoundingBoxDescent))
    const rowTop = level === 0 ? 0 : cell[1]
    const baseline = rowTop + (cell[1] * s - (up + down)) / 2 + up
    chars.forEach((ch, i) => g.fillText(ch, (i + 1.5) * cell[0] * s, Math.round(baseline)))
  }
  return { canvas: c, cell }
}

// ---------------------------------------------------------------------------------------
// The GL scene

type Scene = {
  resize(): void
  setPhoto(img: HTMLImageElement): void
  setDepth(d: Depth): void
  clearDepth(): void
  setGlyphs(glyphs: string, size: number): void
  setTarget(focus: number): void
  depthAt(x: number, y: number): number | null
  dispose(): void
}

const VERT = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`

// A port of experiments/depth-composite/composite.py. Colours are in 0-255 until the end.
const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uPhoto;
uniform sampler2D uDepth;
uniform sampler2D uAtlas;
uniform vec2 uRes;      // canvas, device px
uniform vec2 uScale;    // uv = px / uRes * uScale + uOffset, a centred cover crop
uniform vec2 uOffset;
uniform float uTexel;   // photo texels per device px
uniform float uU;       // device px per 1/1080 of the short side
uniform float uFocus;
uniform float uHasDepth;
uniform ivec2 uCell;    // small glyph cell, device px
uniform int uMat;       // smallest matrix cell, device px
out vec4 outColor;

const float SPREAD = 0.5;      // disparity in front of the focal plane where the matrix has taken over
const float SPREAD_BACK = 1.2; // the same, behind it
const vec3 PAL[8] = vec3[8](
  vec3(255, 160, 80), vec3(245, 90, 120), vec3(180, 80, 230), vec3(100, 100, 255),
  vec3(50, 160, 240), vec3(40, 210, 200), vec3(90, 230, 150), vec3(170, 240, 120));

float sm(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec2 uvAt(vec2 px) { return px / uRes * uScale + uOffset; }
float lumOf(vec3 c) { return max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.35 * c.r); }
vec3 hueOf(vec3 c) { return c / (max(max(c.r, c.g), c.b) + 1e-4); }
vec3 palette(float d) {
  float p = clamp(d, 0.0, 1.0) * 7.0;
  int i = min(int(p), 6);
  return mix(PAL[i], PAL[i + 1], p - float(i)) / 255.0;
}
vec3 hueAt(vec3 c, float ds) { return mix(hueOf(c), palette(ds), sm(0.04, 0.32, ds)); }
float tOf(float ds) { return clamp(ds >= uFocus ? (ds - uFocus) / SPREAD : (uFocus - ds) / SPREAD_BACK, 0.0, 1.0); }
// the mip level whose texels average a box of this many device px
float lodFor(float px) { return log2(max(px * uTexel, 1.0)); }
vec3 photoBox(vec2 uv, float px) { return textureLod(uPhoto, uv, lodFor(px)).rgb; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// a Gaussian of sigma device px, from mip levels and four taps around the pixel
vec3 blurAt(vec2 uv, float sigma) {
  if (sigma * uTexel < 0.4) return textureLod(uPhoto, uv, lodFor(1.0)).rgb;
  float lod = log2(max(sigma * uTexel / 0.6, 1.0));
  vec2 o = sigma * 0.7 * uScale / uRes;
  return 0.25 * (textureLod(uPhoto, uv + vec2(o.x, o.y * 0.3), lod).rgb + textureLod(uPhoto, uv - vec2(o.x, o.y * 0.3), lod).rgb
    + textureLod(uPhoto, uv + vec2(-o.x * 0.3, o.y), lod).rgb + textureLod(uPhoto, uv - vec2(-o.x * 0.3, o.y), lod).rgb);
}

// glyphs on two nested grids: bigger and denser as t grows
vec3 glyphLayer(vec2 px) {
  vec3 acc = vec3(0.0);
  for (int level = 0; level < 2; level++) {
    vec2 cs = vec2(uCell << level);
    vec2 cell = floor(px / cs);
    vec2 cuv = uvAt((cell + 0.5) * cs);
    vec3 c = photoBox(cuv, max(cs.x, cs.y));
    float La = pow(clamp((lumOf(c) - 0.03) / 0.42, 0.0, 1.0), 0.9); // walls are dark, so lift them
    float ds = texture(uDepth, cuv).g;
    float t = tOf(ds);
    float wa = sm(0.03, 0.4, t) * (1.0 - sm(0.5, 0.98, t));
    // the bigger glyphs come in late; two overlapping glyphs read as a smudge, so the band
    // where both show stays narrow
    float lw = sm(0.25, 0.75, clamp(1.0 - abs(sm(0.35, 0.95, t) - float(level)), 0.0, 1.0));
    // density: cells need more light to show near the focal plane
    float th = 0.38 - 0.18 * sm(0.15, 0.7, t);
    float show = sm(th * 0.4, th, La) * wa * lw;
    if (show <= 0.0) continue;
    int idx = clamp(int(round(La * 0.8 * float(${RAMP_LEN}))), 0, ${RAMP_LEN});
    ivec2 local = ivec2(px - cell * cs);
    ivec2 cell2 = uCell << level;
    float ink = texelFetch(uAtlas, ivec2(idx * cell2.x + local.x, (level == 0 ? 0 : uCell.y) + local.y), 0).r;
    acc += ink * hueAt(c, ds) * (45.0 + 130.0 * La) * show;
  }
  return acc;
}

// halftone squares on three nested grids, side by the square root of brightness
vec3 matrixLayer(vec2 px) {
  vec3 acc = vec3(0.0);
  for (int level = 0; level < 3; level++) {
    float c = float(uMat << level);
    vec2 cell = floor(px / c);
    vec2 cuv = uvAt((cell + 0.5) * c);
    vec3 col = photoBox(cuv, c);
    float Ln = clamp((lumOf(col) - 0.03) / 0.4, 0.0, 1.0);
    float Lm = Ln * sm(0.1, 0.3, Ln); // very dark cells shrink away rather than leave specks
    float ds = texture(uDepth, cuv).g;
    float t = tOf(ds);
    float lk = clamp(1.0 - abs(2.0 * sm(0.4, 1.0, t) - float(level)), 0.0, 1.0);
    float side = (c - 1.0) * sqrt(Lm * sm(0.35, 0.9, t) * lk);
    vec2 local = floor(px - cell * c) - (c - 1.0) / 2.0;
    float sq = clamp(side / 2.0 - max(abs(local.x), abs(local.y)) + 0.5, 0.0, 1.0);
    acc = max(acc, sq * hueAt(col, ds) * (40.0 + 175.0 * Lm));
  }
  return acc;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = uvAt(px);
  vec3 base = textureLod(uPhoto, uv, lodFor(1.0)).rgb;
  if (uHasDepth < 0.5) { outColor = vec4(base * 0.6, 1.0); return; }
  vec3 dep = texture(uDepth, uv).rgb;
  float D = dep.r, ds = dep.g, rim = dep.b;
  float t = tOf(ds);
  float wA = sm(0.03, 0.4, t) * (1.0 - sm(0.5, 0.98, t));
  float wP = max(1.0 - sm(0.05, 0.6, t), 0.3 * wA); // a little soft photo stays under the glyphs

  // photo: blur radius and grain amount grow with t
  vec3 b = blurAt(uv, 14.0 * uU * pow(sm(0.0, 0.7, t), 1.3));
  float Vb = pow(clamp((lumOf(b) - 0.035) / 0.6, 0.0, 1.0), 1.25);
  float g = (hash(px) + hash(px + 17.31) + hash(px + 41.97) - 1.5) * 2.0;
  vec3 photo = (hueAt(b, ds) * Vb * 245.0 + g * (3.0 + 26.0 * sm(0.0, 0.5, t)) * (0.02 + Vb)) * wP;

  vec3 glyphs = glyphLayer(px);
  // bloom: the glyphs' colour over a wide area, at about their average ink
  float gcell = 40.0 * uU;
  vec3 gc = photoBox(uv, gcell);
  float gL = pow(clamp((lumOf(gc) - 0.03) / 0.42, 0.0, 1.0), 0.9);
  vec3 glow = hueAt(gc, ds) * (45.0 + 130.0 * gL) * sm(0.15, 0.38, gL) * wA * 0.12;

  // faint grid lines every 8 small cells
  vec2 gm = mod(floor(px), vec2(uCell * 8));
  float grid = (gm.x < 1.0 || gm.y < 1.0) ? wA : 0.0;

  vec3 edge = rim * palette(D + 0.15) * 90.0 * sm(0.1, 0.5, t);
  vec3 img = photo + glyphs + matrixLayer(px) + edge + grid * 5.0 * hueAt(base, ds) + 0.2 * glow;

  // vignette to black, then pure black for OLED screens
  float e = min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y)) / (0.06 * min(uRes.x, uRes.y));
  img *= sm(0.0, 1.0, e);
  if (max(img.r, max(img.g, img.b)) < 4.0) img = vec3(0.0);
  outColor = vec4(clamp(img / 255.0, 0.0, 1.0), 1.0);
}`

function createScene(canvas: HTMLCanvasElement): Scene | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: false })
  if (!gl) return null
  const program = link(gl, VERT, FRAG)
  if (!program) return null
  const loc = (n: string) => gl.getUniformLocation(program, n)
  const texture = (unit: number, filter: number) => {
    const t = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.LINEAR_MIPMAP_LINEAR ? gl.LINEAR : filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }
  const photoTex = texture(0, gl.LINEAR_MIPMAP_LINEAR)
  const depthTex = texture(1, gl.LINEAR)
  const atlasTex = texture(2, gl.NEAREST)
  gl.useProgram(program)
  gl.uniform1i(loc("uPhoto"), 0)
  gl.uniform1i(loc("uDepth"), 1)
  gl.uniform1i(loc("uAtlas"), 2)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)

  let photo: [number, number] | null = null
  let depth: Depth | null = null
  let glyphs: [string, number] | null = null
  let atlasKey = ""
  let atlasCell: [number, number] = [1, 1]
  let current = 0.12
  let target = 0.12
  let started = false
  let frame = 0
  let last = 0
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")

  const cover = () => {
    const [pw, ph] = photo ?? [1, 1]
    const ap = pw / ph
    const ac = canvas.width / canvas.height
    return ac > ap ? { scale: [1, ap / ac], texel: pw / canvas.width } : { scale: [ac / ap, 1], texel: ph / canvas.height }
  }

  const rebuildAtlas = () => {
    if (!glyphs) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const key = `${glyphs[0]}|${glyphs[1] * dpr}`
    if (key === atlasKey) return
    const atlas = buildAtlas(glyphs[0], glyphs[1] * dpr)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, atlasTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, atlas.canvas)
    atlasKey = key
    atlasCell = atlas.cell
  }

  const render = () => {
    if (!photo || !glyphs || canvas.width === 0) return
    const { scale, texel } = cover()
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(loc("uRes"), canvas.width, canvas.height)
    gl.uniform2f(loc("uScale"), scale[0], scale[1])
    gl.uniform2f(loc("uOffset"), (1 - scale[0]) / 2, (1 - scale[1]) / 2)
    gl.uniform1f(loc("uTexel"), texel)
    gl.uniform1f(loc("uU"), Math.min(canvas.width, canvas.height) / 1080)
    gl.uniform1f(loc("uFocus"), current)
    gl.uniform1f(loc("uHasDepth"), depth ? 1 : 0)
    gl.uniform2i(loc("uCell"), atlasCell[0], atlasCell[1])
    gl.uniform1i(loc("uMat"), Math.max(2, Math.round(atlasCell[1] / 2.2)))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  // ease the focal plane toward its target, about 0.2 s to settle most of the way
  const tick = (now: number) => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60
    last = now
    current += (target - current) * (1 - Math.exp(-dt / 0.12))
    if (Math.abs(target - current) < 0.002) current = target
    render()
    frame = current === target ? 0 : requestAnimationFrame(tick)
    if (!frame) last = 0
  }
  const redraw = () => {
    if (!frame) frame = requestAnimationFrame(tick)
  }

  return {
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr))
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr))
      rebuildAtlas()
      redraw()
    },
    setPhoto(img) {
      const [w, h] = fit(img.naturalWidth, img.naturalHeight, Math.min(MAX_PHOTO, gl.getParameter(gl.MAX_TEXTURE_SIZE)))
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, photoTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, draw(img, w, h))
      gl.generateMipmap(gl.TEXTURE_2D)
      photo = [w, h]
      redraw()
    },
    setDepth(d) {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, depthTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, d.width, d.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, d.packed)
      depth = d
      redraw()
    },
    clearDepth() {
      depth = null
      redraw()
    },
    setGlyphs(g, size) {
      glyphs = [g, size]
      rebuildAtlas()
      redraw()
    },
    setTarget(f) {
      target = Math.min(1, Math.max(0, f))
      if (!started || reduceMotion.matches) current = target
      started = true
      redraw()
    },
    depthAt(x, y) {
      if (!depth || !photo) return null
      const { scale } = cover()
      const u = x * scale[0] + (1 - scale[0]) / 2
      const v = y * scale[1] + (1 - scale[1]) / 2
      const i = Math.min(depth.height - 1, Math.floor(v * depth.height)) * depth.width + Math.min(depth.width - 1, Math.floor(u * depth.width))
      return depth.soft[i]
    },
    dispose() {
      cancelAnimationFrame(frame)
      gl.deleteTexture(photoTex)
      gl.deleteTexture(depthTex)
      gl.deleteTexture(atlasTex)
      gl.deleteProgram(program)
    },
  }
}

function link(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    return s
  }
  const p = gl.createProgram()!
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vert))
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(p))
    return null
  }
  return p
}
