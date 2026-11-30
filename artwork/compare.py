#!/usr/bin/env python3
"""Render the same tokens in style v1 and style v2, side by side."""
import os

from PIL import Image, ImageDraw

from generator import SAMPLES, generate

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/home/hatch/workspace/goals/aethrion-nft-and-token-ecosystem/files/artwork-compare.png"
IDS = [1, 7, 9]
OV = dict(SAMPLES)

for tid in IDS:
    generate(tid, os.path.join(BASE, "samples-v2"), OV[tid], style="v2")

cell, label_h, header_h = 380, 40, 64
sheet = Image.new("RGB", (3 * cell + 80, header_h + 2 * (cell + label_h) + 30), (5, 5, 7))
d = ImageDraw.Draw(sheet)
d.text((20, 20), "AETHRION - STYLE V1 (top) vs STYLE V2 CINEMATIC (bottom)  - same tokens, same traits",
       fill=(232, 236, 241))
for row, (label, folder) in enumerate([("V1", "samples"), ("V2", "samples-v2")]):
    for col, tid in enumerate(IDS):
        x = 20 + col * (cell + 20)
        y = header_h + row * (cell + label_h)
        im = Image.open(os.path.join(BASE, folder, f"{tid}.png")).resize((cell, cell))
        sheet.paste(im, (x, y))
        d.text((x + 6, y + cell + 10), f"{label}  #{tid}", fill=(232, 236, 241))
sheet.save(OUT)
print("sheet:", OUT)
