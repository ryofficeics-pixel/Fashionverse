# FASHIONVERSE

Free, browser-first 3D fashion world. Create your character, style them, shop at Atelier Rosé, meet the locals in Lumen Square and decorate your loft.

## Run
- Double-click `index.html` (works from `file://`, no server, no install), or
- `python3 -m http.server` → http://localhost:8000

## Controls
| | Desktop | Mobile |
|---|---|---|
| Rotate / look | drag | drag |
| Zoom | wheel | pinch |
| Walk (Plaza/Loft) | WASD / arrows, Shift = run | joystick (push to edge = run) |
| Talk to resident | E | Talk button |
| Move furniture | click it, then click floor | tap it, then tap floor |

## Features
- **Character creator**: skin tone, face shape, eyes, brows, nose, lips, ears, 10 hairstyles, facial hair, body shape; 10 starting looks
- **Wardrobe**: 6 categories, 36 items, colourways, fabrics, layering
- **Boutique**: try on, buy · **Outfits**: 12 saved looks · **Style Challenge**: earn coins
- **Plaza**: walk, collect coins, chat with 5 residents who pay for looks they love
- **Loft**: buy, place, rotate, recolour furniture; wall and floor colours
- **Photo mode**: poses, save PNG
- Everything saves in your browser.

## Test
`node tests/smoke.js` (Playwright + Chromium). Desktop + mobile, fails on any console error.

## Docs
See [`docs/`](docs/) — start with [PRODUCT_VISION](docs/PRODUCT_VISION.md), [CHARACTER_BIBLE](docs/CHARACTER_BIBLE.md), [TECHNICAL_ARCHITECTURE](docs/TECHNICAL_ARCHITECTURE.md).
