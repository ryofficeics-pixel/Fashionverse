# Game Design

## Core loop
```
Style (wardrobe) → Show (Style Challenge score) → Earn (coins) → Shop (boutique) → Style …
                        ↑                                  ↓
                   Explore plaza (collect coins, walk into boutique)
```

## Modes
| Mode | Purpose | Controls |
|---|---|---|
| Studio | Preview + wardrobe + outfits + challenge | Drag = orbit, wheel/pinch = zoom |
| Boutique | Buy items with coins | Panel in Studio, or walk into shop in Plaza |
| Plaza | Small explorable world | WASD/arrows or on-screen joystick |

## Systems
- **Wardrobe**: categories → owned items → equip/unequip → colorway + material per item. See [[FASHION_SYSTEM]].
- **Outfits**: up to 12 named presets saved locally; load/overwrite/delete.
- **Boutique**: catalog items not yet owned; price in coins; purchase is instant and permanent.
- **Style Challenge**: rotating theme with preferred tags + palette. Score 0–100. Reward = score/2 coins, once per theme (themes cycle on claim).
- **Plaza**: 12 coin sparkles (5 coins each), respawn after 30 s. Boutique doorway opens shop.
- **Economy**: start 150 coins. Item prices 20–180.

## Feel targets
- Equip feedback: item pops in with 150 ms scale-in.
- Character turntable idle; walk cycle in Plaza moves clothes with limbs.

## Out of scope (M1)
Apartment, NPCs, social. Architecture leaves slots for them ([[WORLD_BIBLE]]).
