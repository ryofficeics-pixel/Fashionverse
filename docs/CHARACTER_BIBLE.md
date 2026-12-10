# Character Bible (v2.0 — player-created characters)

> v2 change (2026-12-10, requested by the owner): players now design their own character. **Identity = the player's saved appearance.** Clothing, outfits and shopping never change it — only the Look tab does.

## Default character: Noa Vale
- Default starting look (`PRESETS[0]` in `src/appearance.js`).
- Personality: curious, warm, quietly bold. Fashion identity: soft structure + one playful accent.

## Appearance system (`src/appearance.js`)
| Group | Controls |
|---|---|
| Skin | 14-tone palette (very light → very deep) + custom colour, blush, freckles |
| Hair | 10 styles (bob, pixie, long, ponytail, bun, afro, curls, braids, buzz, bald), 14 colours + custom, facial hair (none / stubble / mustache / beard) |
| Face shape | head size, face width, face length, jaw, chin, cheekbones |
| Eyes | size, spacing, tilt, openness, colour, eyelid (crease / monolid / hooded), lashes, brow thickness, brow arch |
| Nose & mouth | nose width / length / bridge, lip fullness, mouth width, smile, lip colour, ear size |
| Body | height, leg length, shoulders, bust/chest, waist, hips, build, muscle |

- 10 **starting looks** with a wide range of skin tones, hair textures, eye shapes and body types. They use first names only, with no labels about ethnicity or origin. Players combine and edit freely.
- Ranges are clamped; all values are validated on load (`sanitize`).

## Base proportions (`src/spec.js`, metres, before sliders)
Height ≈ 1.70 · head r 0.122 · hip height 0.92 · shoulders 0.175 · torso = lathe profile × depth 0.72 · bust/seat shaping via `torsoBump()`.

## Skeleton (bone names = attachment API)
```
root
└ hips
  ├ spine → chest → neck → head → headC (face/hair) → hat (hat socket, follows hair volume)
  │          ├ shoulder.L → upperArm.L → foreArm.L → hand.L
  │          └ shoulder.R → upperArm.R → foreArm.R → hand.R
  ├ upperLeg.L → lowerLeg.L → foot.L
  └ upperLeg.R → lowerLeg.R → foot.R
```

## Rules
- Garments read the live body (`FV.body`), so every item fits every body.
- Never add clothing logic to `character.js`; never add identity changes to `clothing.js`.

## Change log
- v1.0 (2026-12-10) — locked single character Noa Vale.
- v2.0 (2026-12-10) — owner asked for full face/body/skin customisation. Noa becomes the default look; rig redone with smooth limbs, real face features and hairstyles.
