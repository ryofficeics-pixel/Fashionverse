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
- Hemisphere (sky `#fff6ee`, ground `#b9a08f`, 0.9) + key directional (warm, shadows) + rim light (cool).
- ACES filmic tone mapping, sRGB output.

## Materials (shared presets)
`matte`, `cotton`, `satin`, `denim`, `leather`, `metallic`, `knit` → defined once in `src/catalog.js` (roughness/metalness/sheen).

## UI rules
- Large tap targets (≥ 44 px). Bottom sheet on mobile, side panel on desktop.
- Every button functional. No placeholder UI.
