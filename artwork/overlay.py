#!/usr/bin/env python3
"""AETHRION trait-overlay pipeline — Phase 2.

Takes a generated base figure and applies programmatic trait overlays so one
base yields many visibly distinct NFTs. All translucent work goes through
separate RGBA layers composited with alpha_composite: PIL ImageDraw does not
alpha-composite translucent fills drawn directly on the image (it replaces
pixels and the alpha is dropped on RGB conversion — the light-ray bug).

Variant space per base:
  Energy (5) x Emblem (4) x Frame (3) x Effects (5) x Aura (5) = 1,500 variants.
Each base yields 1,500 combinations; 26 bases give 39,000, more than enough
for the exact rarity counts (Common 4,000 / Rare 2,000 / Epic 1,000 /
Legendary 600 / Mythic 150 / Genesis 27). The Aura dimension was added 25 Nov
because the 4-dimension space only held 1,872 Common and 52 Mythic combos,
short of the spec. Rarity is computed from rare trait values; Aura Gold counts
as rare (the value 'Gold' is in the rare set), so a gold aura lifts a piece
one tier. The 27 Genesis One-of-One pieces are hand-picked combinations and
are not produced by the general sampler.
"""
import json
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

SIZE = 1024
CX = SIZE // 2

ENERGIES = {
    "Violet": (139, 92, 246),
    "Blue": (56, 189, 248),
    "Gold": (212, 175, 55),
    "White": (232, 236, 241),
    "Prismatic": None,
}
EMBLEMS = ["None", "Shield Crest", "Monogram", "Genesis Mark"]
FRAMES = ["None", "Fine", "Corner"]
EFFECTS = ["None", "Particles", "Light Rays", "Halo Ring", "Vignette"]
AURAS = ["None", "Violet", "Blue", "Gold", "White"]

RARE = {"Gold", "Genesis Mark", "Corner", "Halo Ring", "Prismatic"}


def rarity_for(traits):
    n = sum(1 for v in traits.values() if v in RARE)
    if n == 0:
        return "Common"
    if n == 1:
        return "Rare"
    if n == 2:
        return "Epic"
    if n == 3:
        return "Legendary"
    return "Mythic"


def apply_energy(img, energy, rng):
    if energy == "Prismatic":
        left = Image.new("RGB", (SIZE, SIZE), (139, 92, 246))
        right = Image.new("RGB", (SIZE, SIZE), (56, 189, 248))
        grad = Image.new("L", (SIZE, 1))
        grad.putdata([int(255 * (1 - x / (SIZE - 1))) for x in range(SIZE)])
        grad = grad.resize((SIZE, SIZE))
        tinted = Image.composite(left, right, grad)
        return Image.blend(img, tinted, 0.10)
    color = ENERGIES[energy]
    return Image.blend(img, Image.new("RGB", (SIZE, SIZE), color), 0.10)


def draw_emblem(img, emblem):
    if emblem == "None":
        return
    s = 150  # emblem box size
    x0, y0 = SIZE - s - 36, SIZE - s - 36
    cx, cy = x0 + s // 2, y0 + s // 2
    layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if emblem == "Shield Crest":
        d.polygon([(cx, y0 + 6), (x0 + s - 6, y0 + 34), (x0 + s - 6, y0 + 84),
                   (cx, y0 + s - 6), (x0 + 6, y0 + 84), (x0 + 6, y0 + 34)],
                  outline=(232, 236, 241, 230), width=5)
        d.line([(cx - 30, cy + 34), (cx, cy - 26), (cx + 30, cy + 34)],
               fill=(232, 236, 241, 230), width=6)
        d.line([(cx - 18, cy + 8), (cx + 18, cy + 8)], fill=(139, 92, 246, 230), width=5)
    elif emblem == "Monogram":
        d.line([(cx - 40, cy + 44), (cx, cy - 44), (cx + 40, cy + 44)],
               fill=(232, 236, 241, 230), width=7)
        d.line([(cx - 24, cy + 12), (cx + 24, cy + 12)], fill=(56, 189, 248, 230), width=6)
    elif emblem == "Genesis Mark":
        d.polygon([(cx, y0 + 6), (cx + 12, cy - 12), (x0 + s - 6, cy), (cx + 12, cy + 12),
                   (cx, y0 + s - 6), (cx - 12, cy + 12), (x0 + 6, cy), (cx - 12, cy - 12)],
                  fill=(212, 175, 55, 235))
    img.alpha_composite(layer)


def apply_frame(img, frame):
    d = ImageDraw.Draw(img)
    if frame == "Fine":
        d.rectangle([8, 8, SIZE - 9, SIZE - 9], outline=(199, 205, 214), width=6)
    elif frame == "Corner":
        d.rectangle([8, 8, SIZE - 9, SIZE - 9], outline=(199, 205, 214), width=4)
        for (x, y, sx, sy) in ((28, 28, 1, 1), (SIZE - 28, 28, -1, 1),
                               (28, SIZE - 28, 1, -1), (SIZE - 28, SIZE - 28, -1, -1)):
            d.line([(x, y), (x + 48 * sx, y)], fill=(232, 236, 241), width=5)
            d.line([(x, y), (x, y + 48 * sy)], fill=(232, 236, 241), width=5)


def apply_effects(img, effect, rng):
    if effect == "None":
        return
    if effect == "Particles":
        layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for _ in range(90):
            x, y = rng.randint(0, SIZE), rng.randint(0, SIZE)
            c = rng.choice([(167, 139, 250), (56, 189, 248), (232, 236, 241)])
            d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(*c, 210))
        img.alpha_composite(layer)
    elif effect == "Light Rays":
        layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for i in range(3):
            x0 = CX - 160 + i * 160
            d.polygon([(x0, 0), (x0 + 48, 0), (CX + (x0 - CX) // 3, SIZE)],
                      fill=(255, 255, 255, 30))
        img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(8)))
    elif effect == "Halo Ring":
        layer = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.ellipse([CX - 260, 90, CX + 260, 190], outline=(232, 236, 241, 220), width=7)
        d.ellipse([CX - 220, 108, CX + 220, 172], outline=(139, 92, 246, 160), width=4)
        img.alpha_composite(layer)
    elif effect == "Vignette":
        mask = Image.new("L", (SIZE, SIZE), 255)
        md = ImageDraw.Draw(mask)
        md.ellipse([120, 120, SIZE - 120, SIZE - 120], fill=0)
        mask = mask.filter(ImageFilter.GaussianBlur(90))
        black = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 255))
        black.putalpha(mask)
        img.alpha_composite(black)


def apply_aura(img, aura):
    """Coloured edge glow. The mask is white at the edges and black in the
    centre, blurred, so the colour reads as an aura around the figure and
    never washes out the face or chest."""
    if aura == "None":
        return
    color = {"Violet": (139, 92, 246), "Blue": (56, 189, 248),
             "Gold": (212, 175, 55), "White": (232, 236, 241)}[aura]
    mask = Image.new("L", (SIZE, SIZE), 255)
    md = ImageDraw.Draw(mask)
    md.ellipse([240, 240, SIZE - 240, SIZE - 240], fill=0)
    mask = mask.filter(ImageFilter.GaussianBlur(120))
    mask = mask.point(lambda v: int(v * 0.28))
    layer = Image.new("RGBA", (SIZE, SIZE), (*color, 255))
    layer.putalpha(mask)
    img.alpha_composite(layer)


_BASE_CACHE = {}


def render_variant(base_path, traits, out_png, seed):
    rng = random.Random(seed)
    if base_path not in _BASE_CACHE:
        _BASE_CACHE[base_path] = Image.open(base_path).convert("RGB").resize((SIZE, SIZE))
    img = _BASE_CACHE[base_path].copy()
    img = apply_energy(img, traits["Energy"], rng).convert("RGBA")
    apply_aura(img, traits.get("Aura", "None"))
    draw_emblem(img, traits["Emblem"])
    apply_effects(img, traits["Effects"], rng)
    img = img.convert("RGB")
    apply_frame(img, traits["Frame"])
    img.save(out_png)
    return out_png


def variant_metadata(token_id, base_name, traits, ext="png"):
    return {
        "name": f"AETHRION Genesis #{token_id}",
        "description": "A Genesis Sentinel of the AETHRION ecosystem on BNB Smart Chain.",
        "image": f"ipfs://AETHRION/{token_id}.{ext}",
        "attributes": [{"trait_type": "Base", "value": base_name}] +
                      [{"trait_type": k, "value": v} for k, v in traits.items()] +
                      [{"trait_type": "Rarity", "value": rarity_for(traits)}],
    }


PROOF_BATCH = [
    {"Energy": "Violet", "Emblem": "Shield Crest", "Frame": "Fine", "Effects": "None"},
    {"Energy": "Blue", "Emblem": "Monogram", "Frame": "Corner", "Effects": "Particles"},
    {"Energy": "Gold", "Emblem": "Genesis Mark", "Frame": "Corner", "Effects": "Halo Ring"},
    {"Energy": "Prismatic", "Emblem": "Shield Crest", "Frame": "Fine", "Effects": "Light Rays"},
    {"Energy": "White", "Emblem": "None", "Frame": "None", "Effects": "Vignette"},
    {"Energy": "Violet", "Emblem": "Genesis Mark", "Frame": "Corner", "Effects": "Particles"},
]


def proof_batch():
    base = os.path.dirname(os.path.abspath(__file__))
    base_path = os.path.join(base, "bases", "base-01-crown.webp")
    out_dir = os.path.join(base, "variants", "proof")
    os.makedirs(out_dir, exist_ok=True)
    made = []
    for i, traits in enumerate(PROOF_BATCH, start=1):
        png = os.path.join(out_dir, f"proof-{i}.png")
        render_variant(base_path, traits, png, seed=1000 + i)
        meta = variant_metadata(i, "Crowned Sentinel", traits)
        with open(os.path.join(out_dir, f"proof-{i}.json"), "w") as f:
            json.dump(meta, f, indent=2)
        made.append((i, meta["attributes"][-1]["value"], traits))
        print(f"proof-{i} {meta['attributes'][-1]['value']}: {traits}")
    # contact sheet
    cell = 500
    sheet = Image.new("RGB", (3 * cell + 40, 2 * (cell + 46) + 60), (5, 5, 7))
    d = ImageDraw.Draw(sheet)
    d.text((20, 20), "AETHRION - PROOF BATCH: base 01 Crowned Sentinel x 6 trait variants", fill=(232, 236, 241))
    for i, (tid, rarity, traits) in enumerate(made):
        x = 20 + (i % 3) * (cell + 10)
        y = 60 + (i // 3) * (cell + 46)
        im = Image.open(os.path.join(out_dir, f"proof-{tid}.png")).resize((cell, cell))
        sheet.paste(im, (x, y))
        d.text((x + 6, y + cell + 12),
               f"#{tid} {rarity} - {traits['Energy']} / {traits['Emblem']} / {traits['Frame']} / {traits['Effects']}",
               fill=(232, 236, 241))
    sheet_path = os.path.join(base, "..", "..", "files", "variants-proof.png")
    sheet.save(sheet_path)
    print("sheet:", sheet_path)


if __name__ == "__main__":
    proof_batch()
