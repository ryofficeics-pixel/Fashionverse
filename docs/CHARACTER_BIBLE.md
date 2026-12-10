# Character Bible — **Noa Vale** (LOCKED v1.0)

> Approved identity. Do **not** change any value in this file or in `src/spec.js` without a versioned design review entry below.

## Identity
- Name: Noa Vale · Age: mid-20s · Origin: original to FASHIONVERSE.
- Personality: curious, warm, quietly bold; collects vintage, mixes it with tech-wear.
- Fashion identity: "soft structure" — clean tailoring + one playful accent.

## Proportions (units = metres, total height 1.70)
| Part | Value |
|---|---|
| Head height | 0.24 (≈ 7 heads tall, stylised) |
| Head shape | sphere r 0.115, scaled (0.92, 1.05, 0.96) |
| Neck | cylinder r 0.042, len 0.07 |
| Shoulder width | 0.36 |
| Torso profile | lathe; waist r 0.11, chest r 0.135, hip r 0.145 |
| Arm | upper 0.28 r 0.038 · fore 0.25 r 0.032 · hand 0.08 |
| Leg | upper 0.42 r 0.062 · lower 0.42 r 0.045 · foot 0.22 |
| Hip height | 0.92 |

## Face
- Eyes: almond ellipsoids, x ±0.042, y +0.012 from head centre, z 0.098; iris colour `#3b2a20`; small white highlight.
- Brows: thin arcs, 0.03 above eyes, slight outer lift.
- Nose: small rounded cone, length 0.025, centred, y −0.022.
- Mouth: soft arc 0.04 wide at y −0.055, colour `#b5655d`.
- Ears: flattened spheres at x ±0.11 (earring attach points).

## Hair (silhouette locked)
- Chin-length bob, blunt fringe, slight outward flick at ends.
- Colour: deep espresso `#2b1d16`, roughness 0.55.

## Skin & materials
- Skin `#c99a7a`, roughness 0.6, metalness 0. Cheek blush `#d98b80` at 25% opacity.

## Skeleton (bone names = attachment API)
```
root
└ hips
  ├ spine → chest → neck → head
  │          ├ shoulder.L → upperArm.L → foreArm.L → hand.L
  │          └ shoulder.R → upperArm.R → foreArm.R → hand.R
  ├ upperLeg.L → lowerLeg.L → foot.L
  └ upperLeg.R → lowerLeg.R → foot.R
```
Attachment sockets: `head.top`, `head.eyes`, `ear.L/R`, `neck.base`, `wrist.L/R`, `hand.R.grip`, `shoulder.R.strap`.

## Change log
- v1.0 (2026-12-10) — initial approved spec.
