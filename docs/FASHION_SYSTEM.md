# Fashion System

## Slots
| Slot | Examples | Conflicts |
|---|---|---|
| `top` | tee, tank, knit, blouse | `dress` |
| `bottom` | trousers, jeans, shorts, mini/midi skirt | `dress` |
| `dress` | slip dress, shirt dress | `top`, `bottom` |
| `outer` | blazer, trench, bomber | — |
| `shoes` | sneakers, boots, heels, loafers | — |
| `hat` | beret, bucket, cap | — |
| `eyes` | sunglasses, round frames | — |
| `ears` | hoops, studs | — |
| `neck` | pendant, scarf | — |
| `bag` | tote, crossbody | — |
| `wrist` | watch, bangle | — |

UI groups slots into categories: **Tops, Bottoms, Dresses, Outerwear, Shoes, Accessories**.

## Item definition (data, not code)
```js
{ id, name, slot, price, tags:[…], builder:'tee', params:{…},
  colorways:[hex…], materials:['cotton','satin'] }
```
- `builder` = name of a geometry builder in `src/clothing.js`. Replacing it with a glTF loader keeps the same item record.
- Each equipped item stores `{ id, color, material }`.

## Fit model
- Garments are built from the **same body profile** as the character + an offset (layer depth): base 0.006, top 0.012, outer 0.028.
- Pieces are parented to skeleton bones → they animate with the body.
- **Layering**: every torso shell registers its radius profile; outerwear is fitted to `max(own, under(y) + 0.014)` and rebuilt when underlayers change. Hems below the hips never tuck inward.

## Outfit preset
`{ name, items: { slot: {id,color,material} }, savedAt }` — max 12, stored locally.

## Style scoring (Style Challenge)
- +12 per item whose tags match theme tags (cap 60).
- +up to 30 palette harmony (equipped colours near theme palette).
- +10 if ≥ 1 accessory worn. Clamp 0–100.

## Rules
- Equipping never touches body/face/hair (see [[CHARACTER_BIBLE]]).
- Hat hides nothing; hair stays. Hats attach to the `hat` socket, which each hairstyle lifts/scales (e.g. afro, curls).
- Garments read the live body (`FV.body`), including bust/seat shaping, so items fit every created character.
