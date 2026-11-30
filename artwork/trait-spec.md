# AETHRION Trait Engine — Phase 2 (corrected 25 Nov 2026)

Deterministic, layered, programmatic artwork. The full 7,777-token run is
complete and verified from the render manifest: exact rarity counts,
all 7,777 base-plus-trait combinations unique. This document describes
the system as actually built — it supersedes the earlier 10-category
draft, which described a design that was never implemented.

## The figures

514 base figures (`repo/artwork/bases/base-NN-<slug>.webp`), each 1600×1600
and checked by eye. The bases are original sentinel and mechanical-robot
figures in the approved reference style. A token is one base plus one
choice from each of the five overlay trait dimensions below.

## Trait dimensions (5 overlay traits)

| # | Dimension | Options (count) | Notes |
| --- | --- | --- | --- |
| 1 | Energy | Blue, Violet, White, Gold, Prismatic (5) | Glow treatment on the figure |
| 2 | Emblem | None, Shield Crest, Monogram, Genesis Mark (4) | Mark on the figure |
| 3 | Frame | None, Fine, Corner (3) | Edge framing |
| 4 | Effects | None, Particles, Light Rays, Halo Ring, Vignette (5) | Overlay treatment |
| 5 | Aura | None, Violet, Blue, Gold, White (5) | Soft edge glow around the figure |

5 × 4 × 3 × 5 × 5 = **1,500 variants per base**. 514 bases × 1,500 =
771,000 possible combinations; the full run assigns exactly 7,777.

## Metadata attributes (7 per token)

Every token's metadata JSON carries exactly these attributes, in this
order: `Base`, `Energy`, `Emblem`, `Frame`, `Effects`, `Aura`, `Rarity`.
Example (token #260, verified): Base "Storm Griffin Queen Mech", Energy
Gold, Emblem Shield Crest, Frame None, Effects Vignette, Aura Violet,
Rarity Rare. Name is "AETHRION Genesis #N". Image URI is currently the
placeholder `ipfs://AETHRION/<id>.jpg` — IPFS pinning is pending, and
that namespace does not resolve yet.

## Rarity tiers (exact, sums to 7,777)

Rarity is computed from the traits, not assigned by hand. A trait value
is "rare" if it is in the set {Gold, Genesis Mark, Corner, Halo Ring,
Prismatic}. Count the rare trait values on the token:

| Tier | Count | Rule |
| --- | --- | --- |
| Common | 4,000 | 0 rare traits |
| Rare | 2,000 | 1 rare trait |
| Epic | 1,000 | 2 rare traits |
| Legendary | 600 | 3 rare traits |
| Mythic | 150 | 4 or more rare traits |
| Genesis One-of-One | 27 | Fixed picks, see below |

The full-run script enforces the exact tier counts by assignment from
the verified pools (at 514 bases: Common 148,032 / Rare 296,064 /
Epic 227,188 / Legendary 83,782 / Mythic 15,907 available — all above
the required counts). Token IDs are shuffled so rarities mix across
the collection.

Genesis is fixed at 27 regardless of base count: one Genesis pick per
base for the first 26 bases (Energy Gold, Emblem Genesis Mark, Frame
Corner, Effects Halo Ring, Aura Violet) plus Genesis Prime — base-01
with Prismatic energy and a Gold aura.

## Rendering

- Bases are 1600×1600; rendered output is **1024×1024 JPEG, quality 92**
  (about 250–350 KB per image). Not 768×768 PNG.
- Layers in order: base figure, energy, emblem, frame, effects, aura.
  Translucent work is drawn on separate RGBA layers and composited with
  `alpha_composite` (PIL's ImageDraw does not alpha-composite).
- Aura is a softened edge glow (centre ellipse 240px, blur 120, mask
  scale 0.28) so the face stays clean.
- Deterministic: seed 7777 drives the full run (`repo/artwork/full_run.py`).
  Same seed, same assignment, every run.
- The generator refuses a duplicate base-plus-trait combination. The full
  run is checked for duplicate combinations before any IPFS pin.
- Uniqueness is verified from the manifest, not only by file hash — and
  was also checked by eye on contact sheets per batch.

## Files

- Bases: `repo/artwork/bases/base-NN-<slug>.webp` (514 files).
- Full run: `repo/artwork/full-run/images/<id>.jpg` (7,777 files, 1.3 GB,
  git-ignored) and `repo/artwork/full-run/metadata/<id>.json` (7,777 files)
  plus `manifest.json`.
- Explorer index: `frontend/public/identities.json` (7,777 entries,
  generated from the metadata).
- Only 24 rendered tokens are bundled with the site
  (`frontend/public/gallery/`); the rest load from IPFS after pinning.
