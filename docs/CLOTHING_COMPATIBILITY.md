# Clothing Compatibility

How pieces combine, layer and fit. Source of truth: `src/catalog.js` (slots, conflicts) and `src/clothing.js` (`LAYER`, `Dresser`).

## Slots (18)
| Slot | Category | Layer / attach | Conflicts | Body masks |
|---|---|---|---|---|
| `legs` | Accessories (legwear) | skin + 0.001 (under everything) | — | — |
| `top` | Tops | torso shell `LAYER.top` | `dress` | — |
| `bottom` | Bottoms | `LAYER.bottom` | `dress` | — |
| `dress` | Dresses | bodice = top layer, skirt = bottom layer | `top`, `bottom` | — |
| `outer` | Outerwear | `LAYER.outer`, re-fitted over current top/bottom/dress | — | — |
| `shoes` | Shoes | foot bones; heels lift hips + pitch feet | — | hides `feet` |
| `hat` | Headwear | `hat` socket (moved/scaled per hairstyle) | — | — |
| `hairacc` | Headwear | `hat` socket | — | — |
| `eyes` | Eyewear | `headC` (face) | — | — |
| `ears` | Jewellery | `headC` at ear position | — | — |
| `neck` | Jewellery | neck/hips | — | — |
| `wrist`, `ring` | Jewellery | fore-arm / hand bones | — | — |
| `scarf`, `tie`, `belt` | Accessories | over top layer | — | — |
| `gloves` | Accessories | hand GLB re-skinned in fabric | — | hides `hands` (not arm warmers) |
| `bag` | Bags | hand / shoulder / hips | — | — |

Conflicts are enforced in three places: `Store.toggleEquip` (equip), `Store.tryOn` (fitting room) and `sanitizeEquip` (load/migration).

## Layering
1. Under-layers (`legs`, `top`, `bottom`, `dress`) are built first. Every torso shell registers a radius profile `r(y)`.
2. Outerwear is built with `ctx.under(y)` = max of the under-layer profiles; its shell radius is `max(own, under + 0.012)`.
3. When any under-layer changes, outerwear is rebuilt (never stale).
4. Hems below the hips never tuck inward (legs pass through cleanly).
5. Sheer/tulle skirts get an opaque satin slip; sheer dress bodices use satin.

Valid stacks: legwear → top/bottom or dress → belt/tie/scarf → outer → bag. A sweater vest is outerwear (`vest_sweater`) so it can go over a shirt.

## Body range
All garments are generated from the wearer's live body (`FV.body`: height, leg length, shoulders, bust, waist, hips, build, muscle; each −1…1).
`tests/smoke.js` builds **every item** on the smallest (all −1) and largest (all +1) bodies and fails if any shell comes closer than −2 mm to the torso (`Dresser.fit()`), or any builder throws.

## Rig compatibility
One shared procedural skeleton (bone names in CHARACTER_BIBLE). Procedural garments are rigid pieces parented per bone; GLB pieces (`hand`, `pump_stiletto`, `bag_quilted`) are parented to bones by name and re-materialised by material-name contract (`skin`, `nail`, `fabric`, `metal`, `sole`, `lining`). Identity meshes (face, hair, skin) are never modified by dressing.

## Heels
`heelPitch(lift, platform)` solves foot pitch so the toe stays on the ground; the hips are lifted by `lift`. Heights: flats 0, block 1.2–4.5 cm, kitten 3.5 cm, stiletto 6.5–10 cm, platform +2.5–3 cm.
