# FASHIONVERSE

Free, browser-first 3D fashion world. Style **Noa Vale**, shop at Atelier Rosé, walk Lumen Square.

## Run
- Double-click `index.html` (works from `file://`, no server, no install), or
- `python3 -m http.server` → http://localhost:8000

## Controls
| | Desktop | Mobile |
|---|---|---|
| Rotate / look | drag | drag |
| Zoom | wheel | pinch |
| Walk (Plaza) | WASD / arrows, Shift = run | joystick (push to edge = run) |

## Features (M1)
Wardrobe (6 categories, 36 items, colourways, materials) · Try-on + buy · 12 saved outfits · Style Challenge (earn coins) · Plaza with coins + walk-in boutique · Local save.

## Test
`node tests/smoke.js` (Playwright + Chromium). Desktop + mobile, fails on any console error.

## Docs
See [`docs/`](docs/) — start with [PRODUCT_VISION](docs/PRODUCT_VISION.md), [CHARACTER_BIBLE](docs/CHARACTER_BIBLE.md), [TECHNICAL_ARCHITECTURE](docs/TECHNICAL_ARCHITECTURE.md).
