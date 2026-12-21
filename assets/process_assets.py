"""Editorial Watercolor Red & Gold ("Taman Mawar Diraja") asset pipeline.

- All ornamental assets are hand-painted watercolor on white background.
- Flood-fills white away from borders + unmates edge pixels for seamless
  transparent watercolor edges on warm paper.
- Produces 3-layer curtain assets: drape-top.webp and drape-side.webp.
"""
import os
import shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
OUT = HERE
BRAIN = r"C:\Users\syamimzikriematzakie.GAMUDA\.gemini\antigravity\brain\1e6fabd2-08b8-4394-9338-afcc0e09f043"

os.makedirs(SRC, exist_ok=True)

# Copy cohesive watercolor Red-Gold sources and original watercolor house/candles/palms
copies = {
    os.path.join(BRAIN, "seal_wc_red_gold_1797860577725.png"): os.path.join(SRC, "seal.png"),
    os.path.join(BRAIN, "garden_wc_red_gold_1797860596038.png"): os.path.join(SRC, "garden-scene.png"),
    os.path.join(BRAIN, "envelope_cream_red_gold_1797860734668.png"): os.path.join(SRC, "envelope-paper.png"),
    os.path.join(BRAIN, "drape_top_wc_v2_1797860631353.png"): os.path.join(SRC, "drape-top.png"),
    os.path.join(BRAIN, "drape_side_wc_1797860591329.png"): os.path.join(SRC, "drape-side.png"),
    os.path.join(BRAIN, "roses_wc_red_gold_1797860608359.png"): os.path.join(SRC, "roses-corner.png"),
    os.path.join(BRAIN, "urn_wc_red_gold_1797860574347.png"): os.path.join(SRC, "urn.png"),
    os.path.join(BRAIN, "bow_wc_red_gold_1797860591041.png"): os.path.join(SRC, "bow.png"),
    os.path.join(BRAIN, "venue_house_1795823676851.png"): os.path.join(SRC, "venue-house.png"),
    os.path.join(BRAIN, "candles_1795823627646.png"): os.path.join(SRC, "candles.png"),
    os.path.join(BRAIN, "palms_1795823649868.png"): os.path.join(SRC, "palms.png"),
}
for s, d in copies.items():
    if os.path.exists(s):
        shutil.copy2(s, d)


def pad(b, size, p=6):
    return (max(0, b[0] - p), max(0, b[1] - p), min(size[0], b[2] + p), min(size[1], b[3] + p))


def fit(img, max_w):
    if img.width > max_w:
        img = img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)
    return img


def cut_white(img, thresh=240, spread=16, crop_edges=True):
    rgb = img.convert("RGB")
    w, h = rgb.size
    arr = np.asarray(rgb).astype(int)
    cand = (arr.min(axis=2) >= thresh) & (arr.max(axis=2) - arr.min(axis=2) <= spread)
    m = Image.fromarray(cand.astype(np.uint8) * 255).copy()
    for x in range(0, w, 4):
        for y in (0, h - 1):
            if m.getpixel((x, y)) == 255:
                ImageDraw.floodfill(m, (x, y), 128)
    for y in range(0, h, 4):
        for x in (0, w - 1):
            if m.getpixel((x, y)) == 255:
                ImageDraw.floodfill(m, (x, y), 128)
    bg = m.point(lambda v: 255 if v == 128 else 0)
    alpha = ImageChops.invert(bg).filter(ImageFilter.GaussianBlur(1.1))
    out = rgb.copy()
    out.putalpha(alpha)
    if not crop_edges:
        return out
    bbox = alpha.point(lambda v: 255 if v > 8 else 0).getbbox()
    return out.crop(pad(bbox, out.size)) if bbox else out


JOBS = {
    "envelope-paper": ("full", 900, 82),
    "garden-scene": ("full", 900, 84),
    "seal": ("white", 440, 88),
    "bow": ("white", 900, 85),
    "roses-corner": ("white_nocrop", 700, 84),
    "drape-top": ("white_nocrop", 1100, 84),
    "drape-side": ("white_nocrop", 700, 84),
    "venue-house": ("white", 900, 84),
    "urn": ("white", 480, 84),
    "candles": ("white", 700, 84),
    "palms": ("white", 560, 84),
}

for name, (mode, mw, q) in JOBS.items():
    path = os.path.join(SRC, name + ".png")
    if not os.path.exists(path):
        print(f"skip {name} (no source)")
        continue
    im = Image.open(path)
    if mode == "full":
        im = im.convert("RGB")
    elif mode == "white_nocrop":
        im = cut_white(im, crop_edges=False)
    else:
        im = cut_white(im, crop_edges=True)

    im = fit(im, mw)
    dst = os.path.join(OUT, name + ".webp")
    im.save(dst, "WEBP", quality=q, method=6)
    print(f"{name}: {im.size} {os.path.getsize(dst) // 1024} KB")
