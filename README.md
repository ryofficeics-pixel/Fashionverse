# FASHIONVERSE

Free, browser-first 3D fashion world. Create your character, style them, shop at Atelier Rosé, meet the locals in Lumen Square and decorate your loft.

## Run
- `node tests/server.js 8080` → http://localhost:8080 (zero dependencies), or
- `python3 -m http.server` → http://localhost:8000, or GitHub Pages.
- (ES modules: opening `index.html` from `file://` is not supported by browsers.)

## Controls
| | Desktop | Mobile |
|---|---|---|
| Rotate / look | drag | drag |
| Zoom | wheel | pinch |
| Walk (Plaza/Loft) | WASD / arrows, Shift = run | joystick (push to edge = run) |
| Talk to resident | E | Talk button |
| Move furniture | click it, then click floor | tap it, then tap floor |
| Try on a boutique display | click it | tap it |

## Features
- **Character creator**: skin, face shape, eyes, 7 brow styles, nose, lips, ears, **36 hairstyles** with length/volume/highlights, makeup (shadow, liner, blush, glow, lip finish), nails, body shape; 10 starting looks; face/profile/full/back views
- **Wardrobe**: **512 distinct pieces** in 10 categories and 18 style collections; 27 PBR materials, 16 patterns; rendered 3D thumbnails, search, filters, favourites, recently viewed, before/after compare, layering
- **Atelier Rosé**: walk-in boutique with mannequins, rails, shoe wall, jewellery counter; featured / seasonal / limited / new rails; multi-piece fitting room; buy a whole look
- **Outfits**: 12 saved looks, rename, duplicate, quick-wear · **Style Challenge**: earn coins
- **Graphics**: Three.js r187, image-based lighting, 4 studio light presets, Battery/Balanced/High quality tiers, 2× photo export
- **Plaza**: walk, collect coins, chat with 5 residents who pay for looks they love
- **Loft**: buy, place, rotate, recolour furniture; wall and floor colours
- **Photo mode**: poses, lighting, camera views, save HQ PNG
- Everything saves in your browser.

## Test
`node tests/smoke.js` (Playwright + Chromium). Desktop + mobile, fails on any console error.

## Docs
See [`docs/`](docs/) — [AUDIT](docs/AUDIT.md) (before/after), [FASHION_CATALOG](docs/FASHION_CATALOG.md), start with [PRODUCT_VISION](docs/PRODUCT_VISION.md), [CHARACTER_BIBLE](docs/CHARACTER_BIBLE.md), [TECHNICAL_ARCHITECTURE](docs/TECHNICAL_ARCHITECTURE.md).
