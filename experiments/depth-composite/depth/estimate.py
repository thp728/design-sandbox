"""Depth Anything V2 Large on one photo, at two input sizes, fused into one disparity map.

Runs on a CUDA machine. The global pass (short side 518, the model's training size)
gets the scene's layout right; the detail pass (larger input) gets edges and small
objects. The fused map takes low frequencies from the global pass and high frequencies
from the detail pass, after fitting the detail pass to the global one's scale and shift.

Usage: python estimate.py PHOTO OUT_DIR [--detail 1288]
Writes OUT_DIR/depth.png: the fused map as 16-bit greyscale disparity (65535 = nearest)
at the detail pass's size, which holds all the detail there is (upsample it to the photo).
Also depth-global.png and depth-detail.png, each pass on its own, and depth.json with the
inputs, the fit and the raw value range.
"""
import json, os, sys, time
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
from transformers import AutoModelForDepthEstimation

MODEL = "depth-anything/Depth-Anything-V2-Large-hf"
MEAN = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
STD = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)


def size_for(w, h, short):
    s = short / min(w, h)
    return int(round(w * s / 14)) * 14, int(round(h * s / 14)) * 14


@torch.inference_mode()
def predict(model, img, short):
    w, h = size_for(*img.size, short)
    x = torch.from_numpy(np.asarray(img.resize((w, h), Image.BICUBIC), np.float32) / 255)
    x = ((x.permute(2, 0, 1)[None] - MEAN) / STD).to("cuda", torch.float16)
    t = time.time()
    d = model(pixel_values=x).predicted_depth.float()  # (1, h, w), relative disparity
    print(f"pass {w}x{h}: {time.time() - t:.1f}s, peak {torch.cuda.max_memory_allocated() / 2**30:.1f} GiB")
    return d[0]


def gauss(d, sigma):
    r = int(3 * sigma)
    k = torch.exp(-torch.arange(-r, r + 1, device=d.device, dtype=d.dtype) ** 2 / (2 * sigma**2))
    k = (k / k.sum())
    x = F.pad(d[None, None], (r, r, r, r), mode="replicate")
    x = F.conv2d(x, k.view(1, 1, 1, -1))
    return F.conv2d(x, k.view(1, 1, -1, 1))[0, 0]


def save16(d, path, lo, hi):
    a = ((d - lo) / (hi - lo)).clamp(0, 1).cpu().numpy()
    Image.fromarray((a * 65535 + 0.5).astype(np.uint16)).save(path)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    detail = int(sys.argv[sys.argv.index("--detail") + 1]) if "--detail" in sys.argv else 1288
    photo, out = args[0], args[1]
    os.makedirs(out, exist_ok=True)
    img = Image.open(photo).convert("RGB")
    model = AutoModelForDepthEstimation.from_pretrained(MODEL, torch_dtype=torch.float16).to("cuda").eval()

    g = predict(model, img, 518)
    d = predict(model, img, detail)
    gu = F.interpolate(g[None, None], d.shape, mode="bicubic", align_corners=False)[0, 0]
    A = torch.stack([d.flatten(), torch.ones_like(d.flatten())], 1)
    a, b = torch.linalg.lstsq(A, gu.flatten()[:, None]).solution.flatten().tolist()
    d = a * d + b
    sigma = d.shape[1] / 518 * 1.5  # about one global-pass pixel and a half
    fused = gauss(gu, sigma) + (d - gauss(d, sigma))

    lo, hi = torch.quantile(gu.flatten()[::7], 0.001).item(), torch.quantile(gu.flatten()[::7], 0.999).item()
    save16(fused, os.path.join(out, "depth.png"), lo, hi)
    save16(g, os.path.join(out, "depth-global.png"), lo, hi)
    save16(d, os.path.join(out, "depth-detail.png"), lo, hi)
    meta = dict(model=MODEL, photo=os.path.basename(photo), size=img.size, global_input=list(size_for(*img.size, 518)),
                detail_input=list(size_for(*img.size, detail)), fit_scale=a, fit_shift=b, raw_range=[lo, hi],
                encoding="uint16 disparity, 65535 = nearest, clipped to the 0.1-99.9 percentile of the global pass")
    json.dump(meta, open(os.path.join(out, "depth.json"), "w"), indent=2)
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
