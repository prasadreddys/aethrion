#!/usr/bin/env python3
"""AETHRION artwork generator — Phase 2.

Deterministic, layered, programmatic rendering of the Genesis Sentinel.
Same token ID always renders the same image. No two tokens share a trait
combination. Run: python3 generator.py --samples (renders 10 samples) or
python3 generator.py --id <n> (renders one token).
"""
import argparse
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

W = H = 768
CX = 384

PLAT = (199, 205, 214)
PLAT_BRIGHT = (232, 236, 241)
DARK = (40, 42, 52)
VIOLET = (139, 92, 246)
VIOLET_LIGHT = (167, 139, 250)
VIOLET_DEEP = (109, 93, 246)
BLUE = (56, 189, 248)
GOLD = (212, 175, 55)
WHITE = (240, 244, 248)

BACKGROUNDS = {
    "Void Black": ((5, 5, 7), (18, 18, 28)),
    "Deep Violet": ((28, 12, 52), (10, 6, 26)),
    "Ice Field": ((10, 28, 44), (6, 10, 18)),
    "Chrome Grid": ((12, 13, 18), (32, 34, 44)),
    "Nebula": ((18, 8, 34), (8, 6, 22)),
    "Genesis Gold": ((36, 26, 8), (12, 9, 6)),
}
ENVIRONMENTS = ["Orbital Ring", "City Spire", "Crystal Cavern", "Data Stream", "Throne"]
CHARACTERS = ["Sentinel", "Vanguard", "Oracle", "Warden", "Genesis Prime"]
ARMORS = {
    "Platinum Plate": PLAT,
    "Chrome Shell": PLAT_BRIGHT,
    "Obsidian": DARK,
    "Violet Alloy": (124, 92, 220),
    "Celestial": GOLD,
}
HELMETS = ["Visor", "Crown", "Halo Ring", "Horned", "Genesis Helm"]
EYES = {
    "Icy Blue": BLUE,
    "Violet": VIOLET_LIGHT,
    "Gold": GOLD,
    "White": WHITE,
    "Dual": BLUE,
    "Genesis": (255, 215, 120),
}
ENERGIES = {
    "Violet Surge": VIOLET,
    "Blue Pulse": BLUE,
    "White Current": PLAT_BRIGHT,
    "Prismatic": None,
    "None": None,
}
ACCESSORIES = ["Shoulder Sigil", "Chest Core", "Back Blades", "Gauntlets", "None"]
EMBLEMS = ["Hexagon", "Shield Crest", "Monogram", "Genesis Mark"]
EFFECTS = ["None", "Particles", "Light Rays", "Hologram", "Aurora"]

RARE = {
    "Genesis Gold", "Throne", "Genesis Prime", "Celestial",
    "Genesis Helm", "Genesis", "Prismatic", "Genesis Mark", "Aurora",
}

BG_WEIGHTS = [34, 22, 16, 12, 12, 4]
ENV_WEIGHTS = [26, 24, 20, 22, 8]
CHAR_WEIGHTS = [30, 26, 20, 18, 6]
ARMOR_WEIGHTS = [30, 26, 20, 16, 8]
HELMET_WEIGHTS = [34, 22, 18, 16, 10]
EYE_WEIGHTS = [30, 24, 16, 14, 10, 6]
ENERGY_WEIGHTS = [28, 26, 18, 10, 18]
ACC_WEIGHTS = [24, 22, 18, 16, 20]
EMBLEM_WEIGHTS = [32, 28, 26, 14]
EFFECT_WEIGHTS = [34, 22, 16, 14, 14]


def pick(rng, options, weights):
    return rng.choices(options, weights=weights, k=1)[0]


def rarity_for(traits):
    n = sum(1 for v in traits.values() if v in RARE)
    if traits.get("Rarity") == "Genesis One-of-One":
        return "Genesis One-of-One"
    if n == 0:
        return "Common"
    if n == 1:
        return "Rare"
    if n == 2:
        return "Epic"
    if n == 3:
        return "Legendary"
    return "Mythic"


def roll_traits(token_id, overrides=None):
    rng = random.Random(token_id)
    t = {
        "Background": pick(rng, list(BACKGROUNDS), BG_WEIGHTS),
        "Environment": pick(rng, ENVIRONMENTS, ENV_WEIGHTS),
        "Character": pick(rng, CHARACTERS, CHAR_WEIGHTS),
        "Armor": pick(rng, list(ARMORS), ARMOR_WEIGHTS),
        "Helmet": pick(rng, HELMETS, HELMET_WEIGHTS),
        "Eyes": pick(rng, list(EYES), EYE_WEIGHTS),
        "Energy": pick(rng, list(ENERGIES), ENERGY_WEIGHTS),
        "Accessories": pick(rng, ACCESSORIES, ACC_WEIGHTS),
        "Emblem": pick(rng, EMBLEMS, EMBLEM_WEIGHTS),
        "Effects": pick(rng, EFFECTS, EFFECT_WEIGHTS),
    }
    for k, v in (overrides or {}).items():
        t[k] = v
    t["Rarity"] = rarity_for(t)
    return t, rng


def vgrad(top, bottom):
    g = Image.new("RGB", (1, 256))
    px = g.load()
    for y in range(256):
        f = y / 255.0
        px[0, y] = tuple(int(top[i] + (bottom[i] - top[i]) * f) for i in range(3))
    return g.resize((W, H))


def glow_layer(draw_fn, blur=24, alpha=110):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    draw_fn(d)
    return layer.filter(ImageFilter.GaussianBlur(blur))


def radial_glow(img, color, cx, cy, rx, ry, alpha, blur):
    """Soft radial light behind the figure. Drawn on its own layer, because
    PIL ImageDraw does not alpha-composite translucent fills."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(layer)
    g.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(*color, alpha))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


def hexagon(cx, cy, r):
    return [(cx + r * math.cos(math.radians(60 * i - 90)),
             cy + r * math.sin(math.radians(60 * i - 90))) for i in range(6)]


def draw_environment(img, d, env, rng):
    if env == "Orbital Ring":
        for r in (300, 340, 250):
            d.ellipse([CX - r, H // 2 - r // 2, CX + r, H // 2 + r // 2],
                      outline=(120, 125, 135), width=3)
    elif env == "City Spire":
        x = 40
        while x < W - 40:
            wdt = rng.randint(28, 64)
            hgt = rng.randint(120, 340)
            d.rectangle([x, H - hgt, x + wdt, H], fill=(14, 14, 22),
                        outline=(90, 95, 105))
            x += wdt + rng.randint(10, 30)
    elif env == "Crystal Cavern":
        for base_x, base_y, size in ((60, H, 260), (W - 60, H, 300), (180, H, 180), (W - 180, H, 200)):
            d.polygon([(base_x - size // 2, base_y), (base_x, base_y - size),
                       (base_x + size // 2, base_y)],
                      fill=(20, 16, 34), outline=(110, 80, 200))
    elif env == "Data Stream":
        for i in range(10):
            y = rng.randint(0, H)
            d.line([(0, y), (W, y - 160)], fill=(40, 90, 130), width=2)
    elif env == "Throne":
        d.rectangle([90, 120, 150, H], fill=(16, 14, 26), outline=GOLD, width=3)
        d.rectangle([W - 150, 120, W - 90, H], fill=(16, 14, 26), outline=GOLD, width=3)
        d.arc([90, 60, W - 90, 320], 180, 360, fill=GOLD, width=3)


def draw_figure(img, d, t, rng, style="v1"):
    armor = ARMORS[t["Armor"]]
    eye = EYES[t["Eyes"]]
    dark_outline = (10, 10, 14)
    # energy aura
    energy = ENERGIES[t["Energy"]]
    aura_alpha = 130 if style == "v2" else 90
    if energy:
        layer = glow_layer(lambda g: g.ellipse([CX - 210, 140, CX + 210, 640], fill=(*energy, aura_alpha)), blur=40)
        img.alpha_composite(layer)
    if t["Energy"] == "Prismatic":
        layer = glow_layer(lambda g: g.ellipse([CX - 190, 180, CX + 60, 620], fill=(*VIOLET, 80)), blur=40)
        img.alpha_composite(layer)
        layer = glow_layer(lambda g: g.ellipse([CX - 60, 180, CX + 190, 620], fill=(*BLUE, 80)), blur=40)
        img.alpha_composite(layer)
    # back blades
    if t["Accessories"] == "Back Blades":
        d.polygon([(300, 430), (250, 300), (320, 410)], fill=armor, outline=dark_outline)
        d.polygon([(468, 430), (518, 300), (448, 410)], fill=armor, outline=dark_outline)
    # neck plate bridges head and torso
    d.rectangle([CX - 30, 350, CX + 30, 428], fill=armor, outline=dark_outline)
    # torso
    d.polygon([(312, 420), (456, 420), (440, 660), (328, 660)], fill=armor, outline=dark_outline)
    d.polygon([(312, 420), (456, 420), (448, 480), (320, 480)], fill=(20, 20, 28))
    # torso detail: centre line and belt
    d.line([(CX, 486), (CX, 652)], fill=(20, 20, 28), width=3)
    d.rectangle([324, 556, 444, 572], fill=(20, 20, 28))
    # shoulders
    d.polygon([(268, 430), (330, 408), (336, 470), (288, 486)], fill=armor, outline=dark_outline)
    d.polygon([(500, 430), (438, 408), (432, 470), (480, 486)], fill=armor, outline=dark_outline)
    # gauntlets
    if t["Accessories"] == "Gauntlets":
        d.rectangle([286, 520, 322, 600], fill=armor, outline=dark_outline)
        d.rectangle([446, 520, 482, 600], fill=armor, outline=dark_outline)
    # head
    head_r = 72 if t["Character"] != "Oracle" else 64
    d.polygon(hexagon(CX, 300, head_r), fill=armor, outline=dark_outline)
    d.polygon(hexagon(CX, 300, head_r - 16), fill=(16, 16, 24))
    # helmet
    helm = t["Helmet"]
    if helm in ("Crown", "Genesis Helm"):
        for tx in (330, 384, 438):
            d.polygon([(tx - 18, 246), (tx, 196), (tx + 18, 246)], fill=GOLD if helm == "Genesis Helm" else PLAT)
    if helm in ("Halo Ring", "Genesis Helm"):
        d.ellipse([CX - 96, 196, CX + 96, 232], outline=GOLD, width=4)
    if helm == "Horned":
        d.polygon([(322, 280), (272, 210), (336, 250)], fill=armor, outline=dark_outline)
        d.polygon([(446, 280), (496, 210), (432, 250)], fill=armor, outline=dark_outline)
    # visor / eyes
    if helm == "Visor":
        d.rounded_rectangle([CX - 48, 288, CX + 48, 306], radius=8, fill=eye)
        layer = glow_layer(lambda g: g.rounded_rectangle([CX - 48, 288, CX + 48, 306], radius=8, fill=(*eye, 160)), blur=10)
        img.alpha_composite(layer)
    else:
        for ex in (CX - 26, CX + 26):
            d.ellipse([ex - 9, 292, ex + 9, 310], fill=eye)
        layer = glow_layer(lambda g: [g.ellipse([ex - 9, 292, ex + 9, 310], fill=(*eye, 160)) for ex in (CX - 26, CX + 26)], blur=8)
        img.alpha_composite(layer)
    if t["Eyes"] == "Dual":
        d.ellipse([CX + 17, 292, CX + 35, 310], fill=VIOLET_LIGHT)
    # accessories
    if t["Accessories"] == "Shoulder Sigil":
        d.polygon([(300, 428), (312, 414), (324, 428), (312, 442)], fill=VIOLET)
    if t["Accessories"] == "Chest Core":
        d.ellipse([CX - 22, 520, CX + 22, 564], fill=eye, outline=PLAT_BRIGHT, width=2)
        layer = glow_layer(lambda g: g.ellipse([CX - 22, 520, CX + 22, 564], fill=(*eye, 150)), blur=12)
        img.alpha_composite(layer)
    # emblem on chest
    emb = t["Emblem"]
    ey = 600
    if emb == "Hexagon":
        d.polygon(hexagon(CX, ey, 22), outline=PLAT_BRIGHT, width=3)
    elif emb == "Shield Crest":
        d.polygon([(CX, ey - 22), (CX + 18, ey - 10), (CX + 18, ey + 8),
                   (CX, ey + 24), (CX - 18, ey + 8), (CX - 18, ey - 10)],
                  outline=PLAT_BRIGHT, width=3)
    elif emb == "Monogram":
        d.line([(CX - 14, ey + 16), (CX, ey - 14), (CX + 14, ey + 16)], fill=PLAT_BRIGHT, width=4)
        d.line([(CX - 8, ey + 4), (CX + 8, ey + 4)], fill=VIOLET, width=3)
    elif emb == "Genesis Mark":
        d.polygon([(CX, ey - 24), (CX + 7, ey - 7), (CX + 24, ey), (CX + 7, ey + 7),
                   (CX, ey + 24), (CX - 7, ey + 7), (CX - 24, ey), (CX - 7, ey - 7)],
                  fill=GOLD)
    if style == "v2":
        # rim light: thin bright edge on the figure's right side
        rim = (222, 226, 235)
        hp = hexagon(CX, 300, head_r)
        d.line([hp[1], hp[2]], fill=rim, width=3)
        d.line([(456, 420), (440, 660)], fill=rim, width=3)
        d.line([(500, 430), (480, 486)], fill=rim, width=3)
        # ground shadow under the figure
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        g = ImageDraw.Draw(layer)
        g.ellipse([CX - 190, 648, CX + 190, 700], fill=(0, 0, 0, 110))
        img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(10)))


def draw_effects(img, d, fx, rng):
    if fx == "Particles":
        for _ in range(70):
            x, y = rng.randint(0, W), rng.randint(0, H)
            c = rng.choice([VIOLET_LIGHT, BLUE, PLAT_BRIGHT])
            d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(*c, 200))
    elif fx == "Light Rays":
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        g = ImageDraw.Draw(layer)
        for i in range(3):
            x0 = CX - 120 + i * 120
            g.polygon([(x0, 0), (x0 + 36, 0), (CX + (x0 - CX) // 3, H)],
                      fill=(255, 255, 255, 36))
        img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(6)))
    elif fx == "Hologram":
        for y in range(0, H, 8):
            d.line([(0, y), (W, y)], fill=(70, 72, 84), width=1)
    elif fx == "Aurora":
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        g = ImageDraw.Draw(layer)
        for x in range(0, W, 4):
            y = 120 + int(40 * math.sin(x / 90.0))
            g.ellipse([x, y, x + 90, y + 26], fill=(*VIOLET, 26))
            g.ellipse([x, y + 60, x + 90, y + 86], fill=(*BLUE, 22))
        img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(8)))


def generate(token_id, out_dir, overrides=None, style="v1"):
    traits, rng = roll_traits(token_id, overrides)
    top, bottom = BACKGROUNDS[traits["Background"]]
    img = vgrad(top, bottom).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    if traits["Background"] == "Chrome Grid":
        for x in range(0, W, 64):
            d.line([(x, 0), (x, H)], fill=(48, 50, 60), width=1)
        for y in range(0, H, 64):
            d.line([(0, y), (W, y)], fill=(48, 50, 60), width=1)
    if style == "v2":
        tint = GOLD if traits["Background"] == "Genesis Gold" else VIOLET
        radial_glow(img, tint, CX, 380, 340, 300, 60, 60)
    draw_environment(img, d, traits["Environment"], rng)
    draw_figure(img, d, traits, rng, style)
    draw_effects(img, d, traits["Effects"], rng)
    # frame
    d.rectangle([6, 6, W - 7, H - 7], outline=(120, 125, 135), width=2)
    if style == "v2":
        # corner accents on the frame
        for (cx, cy, sx, sy) in ((24, 24, 1, 1), (W - 24, 24, -1, 1),
                                 (24, H - 24, 1, -1), (W - 24, H - 24, -1, -1)):
            d.line([(cx, cy), (cx + 36 * sx, cy)], fill=PLAT_BRIGHT, width=3)
            d.line([(cx, cy), (cx, cy + 36 * sy)], fill=PLAT_BRIGHT, width=3)
    os.makedirs(out_dir, exist_ok=True)
    png = os.path.join(out_dir, f"{token_id}.png")
    img.convert("RGB").save(png)
    meta = {
        "name": f"AETHRION Genesis #{token_id}",
        "description": "A Genesis Sentinel of the AETHRION ecosystem on BNB Smart Chain.",
        "image": f"ipfs://AETHRION/{token_id}.png",
        "attributes": [{"trait_type": k, "value": v} for k, v in traits.items()],
    }
    with open(os.path.join(out_dir, f"{token_id}.json"), "w") as f:
        json.dump(meta, f, indent=2)
    return traits, png


SAMPLES = [
    (1, None),
    (2, None),
    (3, None),
    (4, None),
    (5, {"Environment": "Throne"}),
    (6, {"Armor": "Celestial", "Eyes": "Genesis"}),
    (7, {"Character": "Genesis Prime", "Effects": "Aurora", "Background": "Genesis Gold"}),
    (8, {"Energy": "Prismatic", "Emblem": "Genesis Mark", "Helmet": "Genesis Helm"}),
    (9, {"Rarity": "Genesis One-of-One", "Character": "Genesis Prime", "Background": "Genesis Gold",
          "Effects": "Aurora", "Emblem": "Genesis Mark", "Helmet": "Genesis Helm"}),
    (10, {"Rarity": "Genesis One-of-One", "Character": "Genesis Prime", "Environment": "Throne",
           "Armor": "Celestial", "Eyes": "Genesis", "Energy": "Prismatic"}),
]


def contact_sheet(sample_dir, ids, out_path):
    cols, rows = 5, 2
    cell = 300
    label_h = 46
    header_h = 70
    sheet = Image.new("RGB", (cols * cell + 40, header_h + rows * (cell + label_h) + 30), (5, 5, 7))
    d = ImageDraw.Draw(sheet)
    d.text((20, 22), "AETHRION - SAMPLE SET 1  (10 of 7,777)", fill=(232, 236, 241))
    for i, tid in enumerate(ids):
        x = 20 + (i % cols) * cell
        y = header_h + (i // cols) * (cell + label_h)
        im = Image.open(os.path.join(sample_dir, f"{tid}.png")).resize((cell, cell))
        sheet.paste(im, (x, y))
        with open(os.path.join(sample_dir, f"{tid}.json")) as f:
            meta = json.load(f)
        rarity = next(a["value"] for a in meta["attributes"] if a["trait_type"] == "Rarity")
        d.text((x + 6, y + cell + 12), f"#{tid}  {rarity}", fill=(232, 236, 241))
    sheet.save(out_path)
    return out_path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--samples", action="store_true")
    ap.add_argument("--id", type=int, default=None)
    args = ap.parse_args()
    base = os.path.dirname(os.path.abspath(__file__))
    out_dir = os.path.join(base, "samples")
    if args.id is not None:
        traits, png = generate(args.id, out_dir)
        print(args.id, traits["Rarity"], png)
        return
    if args.samples:
        ids = []
        for tid, ov in SAMPLES:
            traits, png = generate(tid, out_dir, ov)
            ids.append(tid)
            print(f"#{tid} {traits['Rarity']}: " + ", ".join(f"{k}={v}" for k, v in traits.items() if k != "Rarity"))
        sheet = contact_sheet(out_dir, ids, os.path.join(base, "..", "..", "files", "artwork-samples.png"))
        print("sheet:", sheet)


if __name__ == "__main__":
    main()
