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
| Studio | Character creator + wardrobe + outfits + challenge | Drag = orbit, wheel/pinch = zoom |
| Plaza | Explore, coins, NPC style requests, boutique + loft doors | WASD/arrows or joystick, E/Talk |
| Loft | Decorate your apartment | Walk, tap furniture to select, tap floor to move |
| Photo | Poses + PNG download | Camera button in header |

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

- **Character creator** (Look tab): opens on first run; Done → Wardrobe.
- **NPCs**: 5 residents (Amara, Kai, Mei, Theo, Rosa) wander the plaza. Each wants a style tag; wearing ≥ 2 matching pieces pays 20–30 coins, 2-min cooldown per NPC.
- **Loft**: furniture shop (13 pieces), place / move / rotate / recolour / store, wall + floor colours. Saved locally.
- **Photo mode**: 5 poses, saves PNG to the device (nothing is uploaded).
