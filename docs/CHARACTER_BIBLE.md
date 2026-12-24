# Character Bible (v3.0 — player-created characters)

> v2 change (2026-12-10, requested by the owner): players now design their own character. **Identity = the player's saved appearance.** Clothing, outfits and shopping never change it — only the Look tab does.

## Default character: Noa Vale
- Default starting look (`PRESETS[0]` in `src/appearance.js`).
- Personality: curious, warm, quietly bold. Fashion identity: soft structure + one playful accent.

## Appearance system (`src/appearance.js`)
| Group | Controls |
|---|---|
| Skin | 14-tone palette (very light → very deep) + custom colour, blush, freckles |
| Hair | **36 styles** (bob, pixie, long, ponytail, bun, afro, curls, braids, buzz, bald, lob, shag, wolf cut, curtain bangs, waves, hime, high pony, space buns, pigtails, half-up, French braid, locs, cornrows, puffs, TWA, mohawk, quiff, slicked back, mullet, messy bun, chignon, beehive, finger waves, bowl, curly bob, man bun); **length** and **volume** sliders; **highlights** (streaks, ombré, balayage, tips, peekaboo, money piece) with highlight colour; 14 colours + custom; facial hair |
| Makeup | eyeshadow colour + amount, eyeliner (none / thin / wing / smoky) + colour, blush colour, highlighter glow, lipstick intensity + finish (matte / satin / gloss), beauty mark |
| Nails | colour, length, shape, finish (gloss / matte / chrome) — on Blender-modelled hands |
| Face shape | head size, face width, face length, jaw, chin, cheekbones |
| Eyes | size, spacing, tilt, openness, colour, eyelid (crease / monolid / hooded), lashes, **brow style** (natural / straight / arched / soft / bold / thin / feathered), brow thickness, brow arch |
| Nose & mouth | nose width / length / bridge, lip fullness, mouth width, smile, lip colour, ear size |
| Body | height, leg length, shoulders, bust/chest, waist, hips, build, muscle |

- 10 **starting looks** with a wide range of skin tones, hair textures, eye shapes and body types. They use first names only, with no labels about ethnicity or origin. Players combine and edit freely.
- Ranges are clamped; all values are validated on load (`sanitize`).

## Base proportions (`src/spec.js`, metres, before sliders)
Height ≈ 1.63 · hip height 0.775 · shoulders 0.158 · hybrid figure: head 22–25 % of height, large eyes, slightly shorter limbs. Head authored at r 0.122 and scaled as one unit (`head.k` 1.5, so hats, hair and glasses scale with it) · torso = lathe profile × depth 0.72 · bust/seat shaping via `torsoBump()`.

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

## Preview
Camera views in the Look tab, Wardrobe and Photo mode: face, profile, outfit, full body, back, shoes; four studio lighting presets. Opening a face/makeup group frames the face automatically.

## Rules
- Garments read the live body (`FV.body`), so every item fits every body.
- Never add clothing logic to `character.js`; never add identity changes to `clothing.js`.
- Production rules: [CHARACTER_PRODUCTION_RULES](CHARACTER_PRODUCTION_RULES.md).

## Change log
- v1.0 (2026-12-10) — locked single character Noa Vale.
- v2.0 (2026-12-10) — owner asked for full face/body/skin customisation. Noa becomes the default look; rig redone with smooth limbs, real face features and hairstyles.
- v3.0 (2026-12-10) — expansion: 36 hairstyles with length/volume/highlights, makeup + nails groups, brow styles, Blender GLB hands with nails, multi-angle preview. **Base proportions unchanged** (`spec.js`, `deriveBody` untouched); new fields default so v2 saves load unchanged.
- v4.0 (2026-12-24) — owner approved the hybrid look ("B") to match Micro Build. **Base proportions changed** (`spec.js`): larger head and eyes, shorter limbs. Body and garments are skinned (`src/skin.js`) so joints are seamless; sculpted face, two catchlights per eye, blinking, layered hair. A neutral base layer sits under clothing. Saves, sliders and presets load unchanged.
