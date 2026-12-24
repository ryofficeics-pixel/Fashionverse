# Fashion System

Catalogue: **212 distinct designs** in 10 categories, 18 collections, seasonal drops and weekly limited pieces — full list in [FASHION_CATALOG](FASHION_CATALOG.md) (generated). Layering/fit rules: [CLOTHING_COMPATIBILITY](CLOTHING_COMPATIBILITY.md). Materials: [MATERIAL_LIBRARY](MATERIAL_LIBRARY.md).

## Item definition (data, not code)
```js
{ id, name, slot, price, builder, params:{…},      // construction + silhouette
  colorways:[hex…], materials:[key…], patterns:[key…], // variations (not counted as items)
  tags:[…],            // vibes used by Style Challenge and NPC requests
  col:[collectionId…], // style collections (≥1)
  drop:'v1'|'v3'|'v4', limited:bool, starter:bool }
```
- `builder` names a construction function in `src/clothing.js` (`top`, `pants`, `skirt`, `dress`, `jacket`, `shoe`, `glbshoe`, `brimhat`, `glasses`, `necklace`, `glbbag`, …). `params` change the *silhouette/construction* (neckline, sleeve style, collar, length, flare, pleats, heel type, lens shape…). A recolour is never a new item.
- `glbshoe` / `glbbag` load a Blender GLB and fall back to procedural params until it arrives.
- Worn entry: `{ id, color, material, pattern }`.

## Categories → slots
Tops (`top`) · Bottoms (`bottom`) · Dresses (`dress`) · Outerwear (`outer`) · Shoes (`shoes`) · Bags (`bag`) · Headwear (`hat`, `hairacc`) · Eyewear (`eyes`) · Jewellery (`ears`, `neck`, `wrist`, `ring`) · Accessories (`scarf`, `tie`, `belt`, `gloves`, `legs`).

## Collections & seasons
18 collections (Y2K, Luxury, Streetwear, Minimalist, Coquette, Romantic, Preppy, Dark Academia, Vintage, Grunge, Cyber, Futuristic, Resort, Sporty, Formal, Avant-garde, Casual Chic, Party). An item may belong to several.
`FV.Catalog`: `featured()` rotates the featured collection weekly, `limitedNow()` two limited pieces per week, `season()` picks the seasonal drop by month. All in-game coins; no real money.

## Wardrobe
Rendered 3D thumbnails · search (name, vibe, collection, material) · filters: category, collection, colour family, material, favourites, recently viewed · sort · favourites (♥) · worn/owned badges · colour/material/pattern editor · quick-look chips from saved outfits · before/after compare (snapshot A vs B, revert to A).

## Boutique — Atelier Rosé
- **Shop panel**: featured collection rail, seasonal rail, limited rail, new arrivals, collection browser, full filterable grid with owned/new/limited badges.
- **Fitting room**: try on several pieces at once (one per slot), restyle each (colour/material/pattern), *Buy look* (all-or-nothing) or *Return all*. Try-on never changes inventory or coins; leaving the shop clears try-ons.
- **Interior scene** (`src/boutique.js`): mannequins wearing the featured collection, clothing rail (new + seasonal), shoe wall, bag shelf, jewellery counter, limited plinth, fitting-room booth with mirror. Tap any display to try it on.
- Purchases validate ownership and coins (`Store.buy`, `Store.buyLook`).

## Outfits
`{ name, items: { slot: entry }, savedAt }` — max 12, rename, duplicate, delete (confirm), quick-wear chips, thumbnail strip.

## Style scoring (Style Challenge)
+12 per on-theme item (cap 60) · up to +30 palette harmony · +10 if any accessory slot is worn. Clamp 0–100.

## Save data
`fashionverse.save.v3`. v2 saves are migrated on load (scarves move `neck → scarf`; `pattern`, `favorites`, `recent` added); the v2 key is left untouched as a backup.

## Atelier drop (v4)
- `src/catalog_atelier.js` — 300 designs (30 per category). `NEW_DROP` drives the NEW badge, the New filter, New arrivals (one per category, rotating weekly) and the boutique rail.
- `src/motifs.js` — shared 2D outlines used as charms, buckles, bag bodies and lens shapes.
- `src/atelier.js` — builders `purse`, `turban`, `ushanka`, `bonnet`, `hairmotif`, `hairwrap`, `earcharm`, `hoopx`, `neckwear`, `stockings`, plus trims. An item lists trims as `deco: [['name', ...args]]`; they run after its main builder and are merged into the same mesh. On near-white garments `FV.trimContext` shades self-coloured, white and pearl trims to champagne so they stay visible.
