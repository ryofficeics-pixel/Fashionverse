# Material Library

`src/materials.js` — one cached `MeshPhysicalMaterial` per material × colour × pattern (shared across all characters, mannequins and thumbnails).

| Key | Label | PBR parameters | Normal map | Colour/alpha map | Notes |
|---|---|---|---|---|---|
| `cotton` | Cotton | rough 0.82, sheen 0.25 | weave | — |  |
| `denim` | Denim | rough 0.88, sheen 0.2 | twill | denim |  |
| `satin` | Satin | rough 0.26, sheen 1, clearcoat 0.3, anisotropy 0.7 | — | — |  |
| `silk` | Silk | rough 0.36, sheen 0.9, anisotropy 0.4 | — | — |  |
| `leather` | Leather | rough 0.45, clearcoat 0.35 | leather | — |  |
| `patent` | Patent | rough 0.12, clearcoat 1 | — | — |  |
| `suede` | Suede | rough 1, sheen 0.9 | leather | — |  |
| `wool` | Wool | rough 0.95, sheen 0.45 | weave | — |  |
| `tweed` | Tweed | rough 0.95, sheen 0.3 | weave | tweed |  |
| `knit` | Knit | rough 0.95, sheen 0.4 | knit | — |  |
| `rib` | Rib knit | rough 0.92, sheen 0.3 | rib | — |  |
| `lace` | Lace | rough 0.7, sheen 0.4 | — | lace |  |
| `velvet` | Velvet | rough 0.9, sheen 1 | — | — |  |
| `metallic` | Lamé | rough 0.32, metal 0.85 | weave | — |  |
| `sequin` | Sequin | rough 0.22, metal 0.9 | sequin | — |  |
| `sheer` | Chiffon | rough 0.55, sheen 0.6, opacity 0.5 | — | — | lined with satin |
| `tulle` | Tulle | rough 0.7, sheen 0.5, opacity 0.35 | — | — | lined with satin |
| `fur` | Faux fur | rough 1, sheen 1 | knit | — |  |
| `straw` | Straw | rough 0.9 | weave | straw |  |
| `nylon` | Nylon | rough 0.4, sheen 0.5, clearcoat 0.25 | — | — |  |
| `matte` | Matte | rough 0.7 | — | — |  |
| `rubber` | Rubber | rough 0.75 | — | — |  |
| `plastic` | Acetate | rough 0.25, clearcoat 0.6 | — | — |  |
| `gold` | Gold | rough 0.2, metal 1 | — | — | hardware |
| `silver` | Silver | rough 0.18, metal 1 | — | — | hardware |
| `pearl` | Pearl | rough 0.25, sheen 1, clearcoat 0.6, iridescence 0.7 | — | — | hardware |
| `gem` | Crystal | rough 0.03, clearcoat 1, iridescence 0.3 | — | — | hardware |

## Patterns (16)
solid, stripe (Breton), pinstripe, gingham, tartan, polka, floral, houndstooth, leopard, argyle, hearts, stars, chevron, tortoise, camo, colorblock — drawn once per colour on a 256² canvas, accent colour derived from the base (`accentFor`). The UI swatch is drawn from the same canvas (`swatchURL`).

## Textures
Five tiling normal maps, 512² JPEG (q82, 460 KB total) from ambientCG (CC0), see `ASSET_LICENSE_REGISTER.md`. Repeat is set per material by cloning the texture (shared image, no extra upload).

## Colour management
`renderer.outputColorSpace = SRGB`, ACES Filmic tone mapping, all colour maps tagged sRGB, normal maps linear. Swatch hexes are authored in sRGB.
