# Art Direction

## Style
Simple, clean **stylised 3D** with real perspective. Soft studio lighting, smooth silhouettes, low-to-mid poly, no outlines. Readability over realism.

## Palette
| Role | Hex |
|---|---|
| UI background | `#f6f1ec` (warm ivory) |
| UI ink | `#1d1a1f` |
| Accent | `#d4506b` (rose) |
| Accent 2 | `#2f6f73` (teal) |
| Studio backdrop | gradient `#efe4dc → #d9c9c0` |
| Plaza ground | `#e8dccf` stone, `#9fbf8f` grass |

## Typography
- Display: `"Didot", "Bodoni 72", Georgia, serif` (editorial fashion feel).
- UI: system sans stack. No web fonts (offline, free).

## Lighting
- Image-based lighting from three's RoomEnvironment (PMREM) + hemisphere + warm key (shadows) + cool rim + soft camera-side fill.
- Studio presets: Neutral, Golden, Cool daylight, Evening (see [GRAPHICS_STANDARDS](GRAPHICS_STANDARDS.md)).
- ACES filmic tone mapping, sRGB output. No post-processing.

## Materials
27 physically based fabrics/finishes (sheen for textiles, anisotropy for satin, clearcoat for leather/patent, iridescence for pearl) and 16 patterns — [MATERIAL_LIBRARY](MATERIAL_LIBRARY.md).

## Fashion art rules
- Every catalogue item must read as a distinct silhouette at thumbnail size (neckline, sleeve, length, volume, closure, heel).
- Original designs only: no logos, monograms or brand trade dress. "Inspired-by" means archetype (trench, pump, quilted bag), never a copy.
- Collections have a 4-colour palette; first colourway is the hero colour.

## Boutique (Atelier Rosé)
Blush walls, polished ivory floor, rose runner, brass rails, white mannequins, black-and-ivory serif signage.

## UI rules
- Large tap targets (≥ 44 px). Bottom sheet on mobile, side panel on desktop.
- Every button functional. No placeholder UI.
