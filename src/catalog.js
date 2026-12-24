/* FASHIONVERSE — fashion catalogue (pure data). Every entry is a distinct design: its builder
 * params change the silhouette/construction, never just the colour. Colourways, materials and
 * patterns are variations OF an item and are not counted as items. docs/FASHION_CATALOG.md */

import { atelierDrop, NEW_DROP } from './catalog_atelier.js';

// ---------- palette ----------
const IV = '#f4f1ea', BK = '#1d1a1f', CA = '#c9b79c', GR = '#7a7f87', BR = '#3d2f2a', RO = '#d4506b', WI = '#9b2d3c', TE = '#2f6f73', SK = '#7fa7c9',
  BL = '#e7b3a8', PK = '#f3b6c8', LI = '#c5b3e6', MI = '#a8c3b0', OL = '#8a9a5b', NA = '#2b3a55', CO = '#ff7a59', LM = '#c5d86d', GO = '#d6b25e',
  SI = '#c0c4cc', CR = '#d8c3a5', BU = '#e9d36b', DE = '#3d5a80', LD = '#9db4c9', FU = '#e0399a', CY = '#3fd0c9', VI = '#7b5cff', RD = '#c8323c',
  FO = '#2f4f2f', TA = '#c9a876', PL = '#5a3e6b', CH = '#9aa3ad', CHOC = '#5c3a2a', SAGE = '#b7c4a3', OAT = '#e6dccb';

const SLOT_LABEL = { top: 'Top', bottom: 'Bottom', dress: 'Dress', outer: 'Outerwear', shoes: 'Shoes', legs: 'Legwear', hat: 'Headwear', hairacc: 'Hair accessory',
  eyes: 'Eyewear', ears: 'Earrings', neck: 'Necklace', wrist: 'Wrist', ring: 'Rings', scarf: 'Scarf', tie: 'Tie', belt: 'Belt', gloves: 'Gloves', bag: 'Bag' };
const CATEGORIES = [
  { id: 'tops', label: 'Tops', slots: ['top'] }, { id: 'bottoms', label: 'Bottoms', slots: ['bottom'] }, { id: 'dresses', label: 'Dresses', slots: ['dress'] },
  { id: 'outer', label: 'Outerwear', slots: ['outer'] }, { id: 'shoes', label: 'Shoes', slots: ['shoes'] }, { id: 'bags', label: 'Bags', slots: ['bag'] },
  { id: 'headwear', label: 'Headwear', slots: ['hat', 'hairacc'] }, { id: 'eyewear', label: 'Eyewear', slots: ['eyes'] },
  { id: 'jewelry', label: 'Jewellery', slots: ['ears', 'neck', 'wrist', 'ring'] }, { id: 'acc', label: 'Accessories', slots: ['scarf', 'tie', 'belt', 'gloves', 'legs'] }
];
/** Slots that cannot be worn together. */
const CONFLICTS = { dress: ['top', 'bottom'], top: ['dress'], bottom: ['dress'] };

const COLLECTIONS = [
  { id: 'y2k', name: 'Y2K', desc: 'Low-rise, baby tees, butterfly clips and gloss.', palette: [PK, SK, SI, LI] },
  { id: 'luxury', name: 'Luxury', desc: 'Quiet money: camel, cream, quilted leather, gold.', palette: [CA, IV, BK, GO] },
  { id: 'street', name: 'Streetwear', desc: 'Oversized layers, cargo, sneakers.', palette: [BK, OL, IV, CO] },
  { id: 'minimal', name: 'Minimalist', desc: 'Clean lines, tonal neutrals, no noise.', palette: [IV, BK, GR, CA] },
  { id: 'coquette', name: 'Coquette', desc: 'Bows, lace, ballet pinks.', palette: [PK, IV, BL, WI] },
  { id: 'romantic', name: 'Romantic', desc: 'Florals, ruffles, soft movement.', palette: [BL, IV, LI, SAGE] },
  { id: 'preppy', name: 'Preppy', desc: 'Polos, pleats, argyle and loafers.', palette: [NA, IV, RD, OL] },
  { id: 'academia', name: 'Dark Academia', desc: 'Tweed, plaid, library browns.', palette: [BR, OL, WI, CA] },
  { id: 'vintage', name: 'Vintage', desc: 'Silhouettes from past decades.', palette: [WI, TA, OL, CR] },
  { id: 'grunge', name: 'Grunge', desc: 'Plaid, leather, boots and mesh.', palette: [BK, WI, OL, GR] },
  { id: 'cyber', name: 'Cyber', desc: 'Chrome, shields, neon accents.', palette: [CH, BK, CY, VI] },
  { id: 'futuristic', name: 'Futuristic', desc: 'Sculpted shapes and tech fabrics.', palette: [IV, SI, CY, BK] },
  { id: 'resort', name: 'Resort', desc: 'Linen-light, straw, sun-ready.', palette: [IV, CO, SK, TA] },
  { id: 'sporty', name: 'Sporty', desc: 'Track, tennis and gym-to-street.', palette: [IV, NA, TE, CO] },
  { id: 'formal', name: 'Formal', desc: 'Gowns, tailoring, black tie.', palette: [BK, WI, IV, GO] },
  { id: 'avantgarde', name: 'Avant-garde', desc: 'Experimental volume and proportion.', palette: [BK, IV, RD, SI] },
  { id: 'casualchic', name: 'Casual Chic', desc: 'Effortless everyday polish.', palette: [OAT, DE, IV, CA] },
  { id: 'party', name: 'Party & Nightlife', desc: 'Sequins, shine, night-out heels.', palette: [BK, FU, GO, SI] }
];
/** Seasonal collections: data-driven drops active during their months (0 = January). Add new seasons here. */
const SEASONS = [
  { id: 'winter-gala', name: 'Winter Gala', months: [11, 0, 1], desc: 'Velvet, faux fur and crystal for the cold season.', items: ['fur_coat', 'ballgown', 'velvet_choker', 'tiara', 'opera_gloves', 'fur_stole', 'beanie_pom', 'teddy_coat', 'ushanka', 'moon_boot', 'cape_gown', 'crystal_pump'] },
  { id: 'spring-garden', name: 'Spring Garden', months: [2, 3, 4], desc: 'Florals and pastels.', items: ['tea_dress', 'flower_crown', 'peasant', 'ballet_flat', 'basket', 'prairie_dress', 'rose_headband', 'flower_bag', 'capelet_blouse'] },
  { id: 'summer-coast', name: 'Summer Coast', months: [5, 6, 7], desc: 'Resort-ready pieces.', items: ['sundress', 'sunhat', 'wedge', 'shorts_denim', 'halter_top', 'kaftan', 'panama', 'gladiator', 'round_bag'] },
  { id: 'autumn-study', name: 'Autumn Study', months: [8, 9, 10], desc: 'Layers for the new term.', items: ['tweed_jacket', 'vest_sweater', 'oxford', 'pinafore', 'loafers', 'duffle_coat', 'satchel', 'tassel_loafer', 'schoolgirl_kilt'] }
];

const SOLID = ['solid'], TEX = ['solid', 'stripe', 'gingham', 'polka', 'floral'], SUIT = ['solid', 'pinstripe', 'houndstooth', 'tartan'];
/** id, name, slot, price, builder, colorways, materials, tags (challenge/NPC vibes), col (collections), params, opts */
const I = (id, name, slot, price, builder, colorways, materials, tags, col, params, o = {}) =>
  ({ id, name, slot, price, builder, colorways, materials, tags, col, params: params || {}, patterns: o.patterns || SOLID, starter: !!o.starter, drop: o.drop || 'v1', limited: !!o.limited });
const N = (id, ...a) => { const it = I(id, ...a); it.drop = it.drop === 'v1' ? 'v3' : it.drop; return it; };

const ITEMS = [
  // ================= TOPS (26)
  I('tee_basic', 'Everyday Tee', 'top', 0, 'top', [IV, BK, RO, SK], ['cotton', 'knit'], ['casual', 'minimal'], ['casualchic', 'minimal', 'street'], { sleeve: 0.11, sleeveStyle: 'fitted' }, { starter: true, patterns: ['solid', 'stripe'] }),
  I('tank_rib', 'Ribbed Tank', 'top', 25, 'top', [IV, BK, LM, BL], ['rib', 'cotton'], ['summer', 'casual', 'sporty'], ['casualchic', 'sporty', 'resort'], { neck: 'scoop', straps: 'wide', hem: -0.02 }),
  I('knit_turtle', 'Turtleneck Knit', 'top', 60, 'top', [CR, BR, OL, IV, PL], ['knit', 'wool'], ['cozy', 'minimal', 'elegant'], ['academia', 'minimal', 'luxury'], { neck: 'turtle', sleeve: 0.52, fit: 0.004, rib: true, cuffRib: true }, { patterns: ['solid', 'stripe'] }),
  I('blouse_satin', 'Satin Blouse', 'top', 75, 'top', ['#f2e6da', WI, TE, '#111111'], ['satin', 'silk', 'cotton'], ['elegant', 'evening'], ['luxury', 'formal', 'casualchic'], { sleeve: 0.52, sleeveStyle: 'bishop', collar: 'point', buttons: 5, hem: -0.05, btnMat: 'pearl' }),
  I('crop_sport', 'Sport Crop', 'top', 35, 'top', [TE, IV, CO, BK], ['nylon', 'matte'], ['sporty', 'street', 'summer'], ['sporty', 'y2k', 'street'], { neck: 'scoop', straps: 'wide', hem: 0.2, rib: true }),
  N('babytee', 'Baby Tee', 'top', 30, 'top', [PK, IV, SK, LI], ['cotton', 'rib'], ['street', 'summer', 'bold'], ['y2k', 'street'], { sleeve: 0.075, hem: 0.12, fit: -0.003 }, { patterns: ['solid', 'hearts', 'stars', 'stripe'] }),
  N('corset_lace', 'Lace-Up Corset', 'top', 95, 'top', [IV, BK, PK, WI], ['satin', 'velvet', 'lace', 'leather'], ['evening', 'bold'], ['coquette', 'party', 'romantic', 'grunge'], { strapless: true, hem: 0.1, lacing: true }, { patterns: ['solid', 'floral'] }),
  N('camisole', 'Silk Cami', 'top', 55, 'top', [CR, BK, BL, '#4b5e4a'], ['silk', 'satin', 'lace'], ['evening', 'minimal', 'elegant'], ['romantic', 'luxury', 'minimal', 'coquette'], { neck: 'v', hem: 0.02 }),
  N('offshoulder', 'Off-Shoulder Top', 'top', 50, 'top', [IV, CO, SK, BK], ['cotton', 'sheer'], ['summer', 'casual'], ['resort', 'romantic'], { strapless: true, sleeve: 0.2, sleeveStyle: 'flutter', offShoulder: true, hem: 0.06 }, { patterns: ['solid', 'gingham', 'floral'] }),
  N('peasant', 'Peasant Blouse', 'top', 55, 'top', [IV, BL, SAGE, SK], ['cotton', 'sheer'], ['vintage', 'summer'], ['romantic', 'resort', 'vintage'], { sleeve: 0.52, sleeveStyle: 'bishop', neck: 'square', bow: 0.405, hem: -0.03 }, { patterns: ['solid', 'floral', 'gingham'] }),
  N('puffsleeve', 'Puff-Sleeve Top', 'top', 58, 'top', [PK, IV, RD, LI], ['cotton', 'satin'], ['bold', 'vintage'], ['coquette', 'romantic', 'party'], { sleeve: 0.12, sleeveStyle: 'puff', neck: 'square', hem: 0.06 }, { patterns: ['solid', 'gingham', 'polka', 'floral'] }),
  N('oxford', 'Oxford Shirt', 'top', 62, 'top', [IV, SK, PK, '#e8e2d0'], ['cotton'], ['minimal', 'vintage', 'casual'], ['preppy', 'academia', 'casualchic'], { sleeve: 0.53, collar: 'point', buttons: 6, placket: true, pocket: true, hem: -0.06, fit: 0.004, btnMat: 'pearl' }, { patterns: ['solid', 'stripe', 'pinstripe', 'gingham'] }),
  N('polo', 'Piqué Polo', 'top', 45, 'top', [IV, NA, OL, RO], ['cotton', 'knit'], ['sporty', 'casual'], ['preppy', 'sporty'], { sleeve: 0.12, collar: 'point', buttons: 2, placket: true, rib: true }, { patterns: ['solid', 'stripe'] }),
  N('hoodie', 'Cloud Hoodie', 'top', 70, 'top', [GR, BK, IV, MI, LI], ['knit', 'cotton'], ['street', 'cozy', 'sporty'], ['street', 'sporty', 'casualchic'], { sleeve: 0.53, hood: true, kangaroo: true, rib: true, cuffRib: true, fit: 0.016, hem: -0.06 }),
  N('sweatshirt', 'Crew Sweatshirt', 'top', 55, 'top', [GR, NA, WI, OAT], ['knit', 'cotton'], ['casual', 'cozy'], ['academia', 'street', 'preppy'], { sleeve: 0.53, rib: true, cuffRib: true, fit: 0.012, hem: -0.05 }, { patterns: ['solid', 'stripe'] }),
  N('cardigan_crop', 'Cropped Cardigan', 'top', 60, 'top', [PK, IV, MI, NA], ['knit'], ['cozy', 'vintage'], ['coquette', 'preppy'], { sleeve: 0.5, neck: 'v', buttons: 4, hem: 0.15, rib: true, cuffRib: true, btnMat: 'pearl' }, { patterns: ['solid', 'argyle'] }),
  N('mesh_top', 'Sheer Mesh Top', 'top', 42, 'top', [BK, IV, RD], ['tulle', 'sheer', 'lace'], ['bold', 'evening', 'street'], ['grunge', 'party', 'cyber'], { sleeve: 0.53, neck: 'mock', hem: -0.02, fit: -0.004 }),
  N('tube_top', 'Tube Top', 'top', 32, 'top', [PK, BK, CY, GO], ['rib', 'satin', 'sequin'], ['summer', 'bold', 'evening'], ['y2k', 'party', 'resort'], { strapless: true, hem: 0.2 }),
  N('halter_top', 'Halter Top', 'top', 46, 'top', [BK, GO, CO, IV], ['satin', 'knit', 'sequin'], ['evening', 'summer', 'bold'], ['party', 'resort', 'y2k'], { neck: 'halter', back: 'open', hem: 0.12 }),
  N('tie_front', 'Tie-Front Shirt', 'top', 44, 'top', [IV, SK, BL, LM], ['cotton', 'denim', 'sheer'], ['summer', 'casual'], ['resort', 'casualchic'], { sleeve: 0.12, collar: 'point', buttons: 3, hem: 0.18, tie: true }, { patterns: ['solid', 'gingham', 'floral'] }),
  N('bodysuit', 'Square-Neck Bodysuit', 'top', 52, 'top', [BK, IV, CHOC, WI], ['rib', 'knit', 'velvet'], ['minimal', 'elegant'], ['minimal', 'luxury', 'party'], { tuck: true, neck: 'square', sleeve: 0.52, hem: -0.09, fit: -0.003 }),
  N('cyber_top', 'Panel Tech Top', 'top', 80, 'top', [BK, IV, CH], ['nylon', 'metallic'], ['bold', 'street'], ['cyber', 'futuristic'], { neck: 'mock', sleeve: 0.52, zip: true, panel: [SI, 'metallic'] }),
  N('peplum_top', 'Peplum Top', 'top', 68, 'top', [BK, IV, RD, PK], ['satin', 'cotton'], ['elegant', 'evening'], ['formal', 'coquette'], { neck: 'sweetheart', sleeve: 0.12, sleeveStyle: 'puff', peplum: true, hem: 0.12 }),
  N('graphic_tee', 'Washed Oversized Tee', 'top', 38, 'top', [GR, BK, OL, WI], ['cotton'], ['street', 'casual'], ['grunge', 'street'], { sleeve: 0.16, fit: 0.016, hem: -0.07 }, { patterns: ['solid', 'stars', 'camo'] }),
  N('sailor_top', 'Sailor Blouse', 'top', 60, 'top', [IV, NA, PK], ['cotton'], ['vintage', 'casual'], ['preppy', 'vintage', 'coquette'], { sleeve: 0.12, collar: 'sailor', collarColor: NA, hem: -0.02 }, { patterns: ['solid', 'stripe'] }),
  N('cowl_cami', 'Cowl Cami', 'top', 64, 'top', [CR, GO, WI, BK], ['satin', 'silk'], ['evening', 'elegant'], ['luxury', 'party'], { neck: 'cowl', hem: 0.02 }),

  // ================= BOTTOMS (22)
  I('jeans_straight', 'Straight Jeans', 'bottom', 0, 'pants', [DE, LD, BK, IV], ['denim'], ['casual', 'street'], ['casualchic', 'street'], { cov: 0.8, fly: 'silver' }, { starter: true }),
  I('trousers_tailored', 'Tailored Trousers', 'bottom', 70, 'pants', [BK, CA, GR, PL], ['wool', 'tweed', 'matte'], ['elegant', 'minimal'], ['minimal', 'luxury', 'formal', 'academia'], { wide: 0.012, pleat: true }, { patterns: SUIT }),
  I('shorts_bike', 'Bike Shorts', 'bottom', 30, 'pants', [BK, TE, RO], ['matte', 'nylon', 'satin'], ['sporty', 'street', 'summer'], ['sporty', 'y2k'], { cov: 0.26, fit: -0.006 }),
  I('skirt_mini', 'A-line Mini', 'bottom', 45, 'skirt', [BK, RO, CA, DE], ['denim', 'leather', 'wool', 'suede'], ['street', 'bold', 'summer'], ['y2k', 'casualchic', 'grunge'], { len: 0.34, flare: 0.07 }, { patterns: ['solid', 'tartan', 'gingham', 'houndstooth'] }),
  I('skirt_midi', 'Pleated Midi', 'bottom', 80, 'skirt', [CA, TE, WI, IV], ['satin', 'wool'], ['elegant', 'vintage'], ['vintage', 'academia', 'luxury'], { len: 0.62, flare: 0.12, pleats: 18 }, { patterns: ['solid', 'tartan', 'polka'] }),
  N('palazzo', 'Palazzo Pants', 'bottom', 75, 'pants', [IV, CA, CO, BK], ['satin', 'silk', 'cotton'], ['elegant', 'summer'], ['resort', 'luxury', 'minimal'], { wide: 0.05, waist: 0.17, belt: true, buckle: 'gold' }, { patterns: ['solid', 'stripe', 'floral'] }),
  N('flare_jeans', 'Low-Rise Flares', 'bottom', 65, 'pants', [DE, LD, BK], ['denim'], ['vintage', 'street'], ['y2k', 'vintage'], { flare: 0.05, waist: 0.09, fly: 'gold' }),
  N('cargo', 'Cargo Pants', 'bottom', 60, 'pants', [OL, BK, CA, IV], ['cotton', 'nylon'], ['street', 'sporty'], ['street', 'y2k', 'grunge'], { wide: 0.022, cargo: true, cuff: 0.006 }, { patterns: ['solid', 'camo'] }),
  N('joggers', 'Joggers', 'bottom', 42, 'pants', [GR, BK, NA, MI], ['knit', 'cotton'], ['sporty', 'cozy', 'casual'], ['sporty', 'street'], { taper: 0.018, cuff: 0.009, fit: 0.004 }),
  N('track_pants', 'Track Pants', 'bottom', 48, 'pants', [BK, NA, RD, TE], ['nylon'], ['sporty', 'street'], ['sporty', 'y2k', 'street'], { wide: 0.012, stripe: IV }),
  N('leggings', 'Sculpt Leggings', 'bottom', 35, 'pants', [BK, CHOC, OL, LI], ['matte', 'nylon'], ['sporty', 'minimal'], ['sporty', 'casualchic'], { fit: -0.008, cov: 0.95 }),
  N('culottes', 'Culottes', 'bottom', 58, 'pants', [CA, BK, OL, IV], ['cotton', 'wool'], ['minimal', 'elegant'], ['minimal', 'casualchic'], { cov: 0.62, wide: 0.045, waist: 0.16, belt: true }),
  N('shorts_denim', 'Denim Cut-Offs', 'bottom', 34, 'pants', [LD, DE, IV, BK], ['denim'], ['summer', 'casual', 'street'], ['resort', 'y2k', 'grunge'], { cov: 0.17, wide: 0.012, fly: 'gold' }),
  N('bermuda', 'Tailored Bermudas', 'bottom', 52, 'pants', [CA, NA, OAT, BK], ['cotton', 'wool'], ['minimal', 'summer'], ['preppy', 'minimal', 'resort'], { cov: 0.36, wide: 0.022, pleat: true, belt: true }, { patterns: ['solid', 'pinstripe', 'gingham'] }),
  N('pencil_skirt', 'Pencil Skirt', 'bottom', 66, 'skirt', [BK, GR, WI, CA], ['wool', 'leather', 'satin'], ['elegant', 'minimal'], ['formal', 'luxury', 'academia'], { len: 0.5, kind: 'pencil' }, { patterns: ['solid', 'houndstooth', 'pinstripe'] }),
  N('slip_skirt', 'Bias Slip Skirt', 'bottom', 70, 'skirt', [CR, BK, SAGE, GO], ['satin', 'silk'], ['elegant', 'minimal', 'evening'], ['minimal', 'luxury', 'romantic'], { len: 0.66, flare: 0.05 }, { patterns: ['solid', 'leopard', 'polka'] }),
  N('tulle_skirt', 'Tulle Ballet Skirt', 'bottom', 85, 'skirt', [PK, BK, IV, LI], ['tulle'], ['bold', 'evening'], ['coquette', 'romantic', 'avantgarde'], { len: 0.56, kind: 'tulle', flare: 0.15 }),
  N('tiered_skirt', 'Tiered Maxi Skirt', 'bottom', 72, 'skirt', [IV, CO, SAGE, CHOC], ['cotton', 'sheer'], ['summer', 'vintage'], ['resort', 'romantic'], { len: 0.78, kind: 'tiered', tiers: 3, flare: 0.09 }, { patterns: ['solid', 'floral', 'gingham'] }),
  N('wrap_skirt', 'Wrap Mini', 'bottom', 50, 'skirt', [BK, CA, RO, SK], ['satin', 'suede', 'cotton'], ['summer', 'elegant'], ['casualchic', 'resort'], { len: 0.38, kind: 'wrap', flare: 0.05, bow: true }, { patterns: ['solid', 'leopard', 'floral'] }),
  N('micro_skirt', 'Pleated Micro Skirt', 'bottom', 40, 'skirt', [WI, NA, BK, PK], ['wool', 'cotton'], ['street', 'bold'], ['y2k', 'preppy', 'grunge'], { len: 0.25, pleats: 16, flare: 0.06 }, { patterns: ['tartan', 'solid', 'gingham'] }),
  N('leather_pants', 'Leather Trousers', 'bottom', 110, 'pants', [BK, CHOC, WI], ['leather', 'patent'], ['bold', 'evening', 'street'], ['grunge', 'party', 'luxury'], { wide: 0.006, fit: -0.002 }),
  N('mermaid_skirt', 'Mermaid Skirt', 'bottom', 120, 'skirt', [BK, GO, WI, SI], ['satin', 'sequin'], ['evening', 'elegant', 'bold'], ['formal', 'party'], { len: 0.8, kind: 'mermaid' }),

  // ================= DRESSES (20)
  I('dress_slip', 'Bias Slip Dress', 'dress', 120, 'dress', [WI, '#111111', CR, SK], ['satin', 'silk'], ['evening', 'elegant', 'minimal'], ['luxury', 'minimal', 'party'], { neck: 'v', len: 0.5, flare: 0.06 }, { patterns: ['solid', 'leopard'] }),
  I('dress_shirt', 'Belted Shirt Dress', 'dress', 95, 'dress', [IV, OL, DE, BL], ['cotton', 'denim'], ['casual', 'vintage', 'summer'], ['casualchic', 'vintage', 'preppy'], { sleeve: 0.3, collar: 'point', buttons: 4, belt: true, len: 0.42, flare: 0.06 }, { patterns: ['solid', 'stripe', 'gingham'] }),
  I('dress_knit', 'Knit Column Dress', 'dress', 110, 'dress', [BR, CR, PL], ['knit', 'rib', 'wool'], ['cozy', 'minimal', 'elegant'], ['minimal', 'academia', 'luxury'], { sleeve: 0.53, neck: 'mock', column: true, len: 0.58, fit: 0.004 }),
  N('sundress', 'Ruffle Sundress', 'dress', 80, 'dress', [IV, BU, SK, PK], ['cotton', 'sheer'], ['summer', 'casual', 'vintage'], ['resort', 'coquette', 'romantic'], { neck: 'square', straps: 'wide', len: 0.42, flare: 0.1, ruffleHem: true }, { patterns: ['gingham', 'floral', 'polka', 'solid'] }),
  N('babydoll', 'Babydoll Dress', 'dress', 78, 'dress', [PK, IV, LI, BK], ['cotton', 'satin', 'lace'], ['bold', 'vintage'], ['coquette', 'y2k', 'romantic'], { neck: 'sweetheart', sleeve: 0.12, sleeveStyle: 'puff', waist: 0.3, len: 0.42, kind: 'trapeze', flare: 0.11 }, { patterns: ['solid', 'polka', 'floral', 'hearts'] }),
  N('wrap_dress', 'Wrap Midi Dress', 'dress', 105, 'dress', [RD, NA, SAGE, BK], ['silk', 'knit', 'cotton'], ['elegant', 'casual'], ['casualchic', 'romantic', 'vintage'], { neck: 'deepv', sleeve: 0.3, len: 0.52, kind: 'wrap', sash: null }, { patterns: ['solid', 'floral', 'polka', 'leopard'] }),
  N('bodycon', 'Bodycon Mini', 'dress', 72, 'dress', [BK, RD, CY, IV], ['rib', 'velvet', 'nylon'], ['bold', 'evening'], ['party', 'y2k'], { neck: 'scoop', column: true, len: 0.3, fit: -0.004 }),
  N('sequin_mini', 'Sequin Party Mini', 'dress', 135, 'dress', [GO, SI, BK, FU], ['sequin', 'metallic'], ['evening', 'bold'], ['party', 'luxury'], { neck: 'v', len: 0.32, flare: 0.03 }),
  N('ballgown', 'Tulle Ball Gown', 'dress', 260, 'dress', [PK, BK, IV, NA], ['tulle', 'satin'], ['evening', 'elegant', 'bold'], ['formal', 'avantgarde', 'romantic'], { strapless: true, lacing: true, len: 0.86, kind: 'tulle', flare: 0.24 }, { limited: true }),
  N('column_gown', 'Halter Column Gown', 'dress', 220, 'dress', [BK, IV, GO, WI], ['satin', 'silk'], ['evening', 'elegant', 'minimal'], ['formal', 'luxury', 'minimal'], { neck: 'halter', back: 'open', column: true, len: 0.9 }),
  N('mermaid_gown', 'Mermaid Gown', 'dress', 240, 'dress', [WI, BK, SI, GO], ['sequin', 'satin', 'velvet'], ['evening', 'bold', 'elegant'], ['formal', 'party'], { strapless: true, neck: 'sweetheart', len: 0.9, kind: 'mermaid' }),
  N('pinafore', 'Pinafore Dress', 'dress', 70, 'dress', [NA, BR, WI, DE], ['wool', 'denim', 'cotton'], ['vintage', 'casual'], ['preppy', 'academia'], { neck: 'square', straps: 'wide', len: 0.38, flare: 0.06, buttons: 2 }, { patterns: ['tartan', 'solid', 'houndstooth'] }),
  N('tennis_dress', 'Pleated Tennis Dress', 'dress', 66, 'dress', [IV, SK, MI, PK], ['cotton', 'knit'], ['sporty', 'summer'], ['sporty', 'preppy'], { sleeve: 0.08, collar: 'point', len: 0.25, pleats: 20, flare: 0.05 }),
  N('tea_dress', 'Floral Tea Dress', 'dress', 92, 'dress', [BL, SK, SAGE, IV], ['sheer', 'cotton', 'silk'], ['vintage', 'summer', 'elegant'], ['vintage', 'romantic'], { neck: 'v', sleeve: 0.18, sleeveStyle: 'flutter', len: 0.52, flare: 0.08, buttons: 3 }, { patterns: ['floral', 'polka', 'solid'] }),
  N('maxi_boho', 'Tiered Boho Maxi', 'dress', 115, 'dress', [IV, CO, CHOC, SAGE], ['cotton', 'sheer'], ['summer', 'vintage'], ['resort', 'romantic'], { neck: 'v', sleeve: 0.5, sleeveStyle: 'bell', len: 0.86, kind: 'tiered', tiers: 3, flare: 0.08 }, { patterns: ['solid', 'floral'] }),
  N('lbd', 'Little Black Dress', 'dress', 125, 'dress', [BK, NA, WI], ['matte', 'velvet', 'wool'], ['evening', 'elegant', 'minimal'], ['formal', 'minimal', 'luxury', 'party'], { neck: 'boat', sleeve: 0.06, len: 0.36, kind: 'pencil' }),
  N('slip_lace', 'Lace-Trim Slip', 'dress', 88, 'dress', [PK, IV, BK, LI], ['satin', 'lace'], ['evening', 'vintage'], ['coquette', 'romantic', 'y2k'], { neck: 'v', len: 0.3, ruffleHem: true, flare: 0.03 }),
  N('chrome_dress', 'Chrome Mini', 'dress', 150, 'dress', [CH, BK, IV], ['metallic', 'patent', 'nylon'], ['bold', 'evening'], ['cyber', 'futuristic', 'party'], { neck: 'mock', sleeve: 0.53, column: true, len: 0.28 }, { limited: true }),
  N('asym_dress', 'Asymmetric Drape Dress', 'dress', 180, 'dress', [RD, BK, IV, CY], ['satin', 'sheer'], ['bold', 'elegant'], ['avantgarde', 'formal'], { neck: 'boat', sleeve: 0.06, len: 0.62, kind: 'asym', flare: 0.08 }),
  N('sweater_dress', 'Sweater Dress', 'dress', 90, 'dress', [OAT, GR, CHOC, PK], ['knit'], ['cozy', 'casual'], ['casualchic', 'academia', 'minimal'], { neck: 'turtle', sleeve: 0.53, column: true, len: 0.34, fit: 0.012 }, { patterns: ['solid', 'argyle', 'stripe'] }),

  // ================= OUTERWEAR (22)
  I('blazer_soft', 'Soft Blazer', 'outer', 130, 'jacket', [BK, CA, BL, TE], ['wool', 'satin', 'tweed'], ['elegant', 'minimal'], ['minimal', 'luxury', 'casualchic'], { len: 0.2, lapels: 'notch', buttons: 2 }, { patterns: SUIT }),
  I('trench_classic', 'Classic Trench', 'outer', 180, 'jacket', [TA, BK, GR], ['cotton', 'leather'], ['vintage', 'elegant', 'minimal'], ['luxury', 'minimal', 'vintage', 'academia'], { len: 0.45, flare: 0.08, lapels: 'notch', belt: true, double: true, buttons: 3 }),
  I('bomber_gloss', 'Gloss Bomber', 'outer', 110, 'jacket', [FO, BK, RO, SI], ['satin', 'metallic', 'leather', 'nylon'], ['street', 'bold', 'sporty'], ['street', 'y2k'], { len: -0.06, band: true, puff: 0.012, zip: true }),
  I('cardi_cozy', 'Cloud Cardigan', 'outer', 70, 'jacket', ['#f2e6da', MI, BL, '#8b6f5a'], ['knit'], ['cozy', 'vintage', 'casual'], ['casualchic', 'academia', 'coquette'], { len: 0.1, band: true, buttons: 5, btn: 'pearl', gap: 0.18 }, { patterns: ['solid', 'argyle'] }),
  N('vest_sweater', 'Sweater Vest', 'outer', 48, 'jacket', [CR, NA, BR, OL], ['knit', 'wool'], ['vintage', 'cozy'], ['preppy', 'academia'], { vest: true, closed: true, len: -0.02, band: true, vneck: true, puff: -0.012 }, { patterns: ['argyle', 'solid', 'tartan'] }),
  N('double_blazer', 'Double-Breasted Blazer', 'outer', 165, 'jacket', [NA, BK, IV, GR], ['wool', 'tweed'], ['elegant', 'minimal'], ['formal', 'preppy', 'luxury'], { len: 0.22, lapels: 'peak', double: true, buttons: 3, gap: 0.2 }, { patterns: SUIT }),
  N('puffer', 'Cloud Puffer', 'outer', 150, 'jacket', [BK, IV, SK, CO, CH], ['nylon', 'metallic'], ['street', 'cozy', 'sporty'], ['street', 'futuristic', 'sporty'], { len: 0.06, quilt: 0.012, puff: 0.02, collar: 'stand', closed: true }),
  N('puffer_vest', 'Puffer Vest', 'outer', 90, 'jacket', [BK, OL, IV, NA], ['nylon'], ['sporty', 'street'], ['sporty', 'street', 'preppy'], { vest: true, quilt: 0.01, puff: 0.016, len: 0.02, closed: true, collar: 'stand' }),
  N('denim_jacket', 'Denim Jacket', 'outer', 95, 'jacket', [DE, LD, BK, IV], ['denim'], ['casual', 'street', 'vintage'], ['casualchic', 'street', 'grunge'], { len: -0.02, collar: 'point', buttons: 5, btn: 'silver', pockets: true, band: true }),
  N('biker', 'Biker Jacket', 'outer', 170, 'jacket', [BK, CHOC, WI], ['leather', 'patent', 'suede'], ['bold', 'street'], ['grunge', 'party', 'street'], { len: -0.04, lapels: 'peak', zip: true, gap: 0.16 }),
  N('wool_coat', 'Long Wool Coat', 'outer', 210, 'jacket', [CA, BK, GR, WI], ['wool', 'tweed'], ['elegant', 'minimal', 'cozy'], ['luxury', 'minimal', 'academia'], { len: 0.6, lapels: 'notch', buttons: 4, flare: 0.05 }, { patterns: ['solid', 'houndstooth', 'tartan'] }),
  N('cape_coat', 'Cape Coat', 'outer', 190, 'jacket', [BK, CA, WI], ['wool', 'velvet'], ['elegant', 'bold', 'vintage'], ['avantgarde', 'formal', 'vintage'], { vest: true, cape: true, len: 0.35, collar: 'stand' }),
  N('kimono', 'Kimono Jacket', 'outer', 115, 'jacket', [CR, BK, SAGE, CO], ['silk', 'satin', 'sheer'], ['summer', 'elegant'], ['resort', 'romantic'], { len: 0.42, sleeve: 0.48, sleeveStyle: 'bell', gap: 0.36 }, { patterns: ['solid', 'floral'] }),
  N('varsity', 'Varsity Jacket', 'outer', 135, 'jacket', [NA, WI, FO, BK], ['wool', 'leather'], ['sporty', 'street', 'vintage'], ['preppy', 'sporty', 'street'], { len: -0.04, band: true, buttons: 5, btn: 'silver', gap: 0.08 }),
  N('parka', 'Hooded Parka', 'outer', 160, 'jacket', [OL, BK, CA], ['cotton', 'nylon'], ['street', 'cozy'], ['street', 'grunge', 'casualchic'], { len: 0.35, hood: true, pockets: true, zip: true, gap: 0.06 }, { patterns: ['solid', 'camo'] }),
  N('fur_coat', 'Faux-Fur Coat', 'outer', 230, 'jacket', [OAT, BK, CHOC, PK], ['fur'], ['bold', 'evening', 'cozy'], ['luxury', 'party', 'grunge'], { len: 0.32, puff: 0.022, collar: 'fur', furColor: OAT }, { limited: true }),
  N('tweed_jacket', 'Fringed Tweed Jacket', 'outer', 185, 'jacket', [IV, PK, BK, NA], ['tweed', 'knit'], ['elegant', 'vintage'], ['luxury', 'preppy'], { len: 0.08, buttons: 4, btn: 'gold', fringe: true, gap: 0.14 }),
  N('spencer', 'Cropped Spencer', 'outer', 120, 'jacket', [WI, BK, NA, GO], ['velvet', 'satin'], ['evening', 'elegant'], ['party', 'romantic', 'formal'], { len: -0.12, lapels: 'shawl', buttons: 2 }),
  N('shacket', 'Plaid Shacket', 'outer', 88, 'jacket', [WI, OL, NA, CA], ['wool', 'cotton'], ['casual', 'cozy', 'street'], ['grunge', 'casualchic'], { len: 0.15, collar: 'point', buttons: 5, pockets: true, gap: 0.1 }, { patterns: ['tartan', 'gingham', 'solid'] }),
  N('raincoat', 'Gloss Raincoat', 'outer', 125, 'jacket', [BU, BK, IV, RD], ['patent', 'nylon'], ['street', 'minimal'], ['street', 'minimal', 'futuristic'], { len: 0.45, hood: true, buttons: 4, flare: 0.06, btn: 'silver' }),
  N('track_jacket', 'Track Jacket', 'outer', 72, 'jacket', [NA, RD, BK, TE], ['nylon'], ['sporty', 'street'], ['sporty', 'y2k'], { len: -0.02, band: true, zip: true, collar: 'stand', gap: 0.06 }),
  N('chrome_trench', 'Chrome Trench', 'outer', 260, 'jacket', [CH, BK, IV], ['metallic', 'patent'], ['bold', 'street'], ['cyber', 'futuristic', 'avantgarde'], { len: 0.5, lapels: 'peak', belt: true, beltColor: BK, buckle: 'silver' }, { limited: true }),

  // ================= SHOES (22)
  I('sneakers_court', 'Court Sneakers', 'shoes', 0, 'shoe', [IV, BK, RO], ['leather', 'matte'], ['casual', 'sporty', 'street'], ['casualchic', 'sporty', 'street'], { toe: 'round', vamp: 0.02, counter: 0.05, side: 0.042, box: 0.04, sole: 0.022, soleColor: IV, laces: IV }, { starter: true }),
  I('boots_chelsea', 'Chelsea Boots', 'shoes', 90, 'shoe', [BR, BK, TA], ['leather', 'suede'], ['vintage', 'street', 'cozy'], ['academia', 'grunge', 'casualchic'], { toe: 'round', vamp: -0.02, counter: 0.06, side: 0.06, box: 0.04, sole: 0.01, soleColor: '#1a1413', heel: { kind: 'block', lift: 0.02 }, boot: 0.16 }),
  I('boots_tall', 'Knee Boots', 'shoes', 140, 'shoe', [BK, WI, SI], ['leather', 'metallic', 'suede'], ['bold', 'evening', 'elegant'], ['luxury', 'party', 'vintage'], { toe: 'almond', vamp: -0.02, counter: 0.06, side: 0.06, box: 0.038, sole: 0.006, soleColor: '#1a1413', heel: { kind: 'block', lift: 0.045 }, boot: 0.38 }),
  I('heels_point', 'Pointed Stilettos', 'shoes', 85, 'glbshoe', [BK, RO, BL, GO], ['leather', 'satin', 'patent', 'metallic'], ['elegant', 'evening'], ['luxury', 'formal', 'party'], { model: 'pump_stiletto', lift: 0.065, fallback: { toe: 'point', heel: { kind: 'stiletto', lift: 0.065 }, vamp: 0.085, sole: 0.004, soleColor: '#1a1413' } }),
  I('loafers', 'Penny Loafers', 'shoes', 65, 'shoe', [BR, BK, WI], ['leather', 'patent'], ['vintage', 'minimal'], ['preppy', 'academia'], { style: 'loafer', toe: 'round', vamp: 0.02, counter: 0.035, side: 0.03, box: 0.034, sole: 0.008, soleColor: '#2a1f1a', heel: { kind: 'block', lift: 0.012 } }),
  N('chunky_sneaker', 'Chunky Sneakers', 'shoes', 95, 'shoe', [IV, GR, PK, BK], ['leather', 'nylon'], ['street', 'sporty', 'bold'], ['street', 'y2k', 'sporty'], { toe: 'round', vamp: 0.02, counter: 0.055, side: 0.045, box: 0.045, sole: 0.045, soleColor: IV, laces: IV }),
  N('hightop', 'High-Top Sneakers', 'shoes', 80, 'shoe', [BK, IV, RD, NA], ['cotton', 'leather'], ['street', 'casual'], ['street', 'grunge'], { toe: 'round', vamp: 0.02, counter: 0.06, side: 0.06, box: 0.04, sole: 0.018, soleColor: IV, laces: IV, boot: 0.1, shaftR: 0.006 }),
  N('ballet_flat', 'Ballet Flats', 'shoes', 55, 'shoe', [PK, BK, IV, RD], ['satin', 'leather', 'patent'], ['elegant', 'vintage'], ['coquette', 'minimal', 'romantic'], { toe: 'round', vamp: 0.11, counter: 0.028, side: 0.012, box: 0.026, sole: 0.004, soleColor: '#2a1f1a', bow: true }),
  N('mary_jane', 'Mary Janes', 'shoes', 70, 'shoe', [BK, WI, PK], ['patent', 'leather'], ['vintage', 'elegant'], ['coquette', 'academia', 'y2k'], { style: 'mary', toe: 'round', vamp: 0.1, box: 0.03, side: 0.016, sole: 0.008, soleColor: '#1a1413', heel: { kind: 'block', lift: 0.03 } }),
  N('platform_mj', 'Platform Mary Janes', 'shoes', 98, 'shoe', [BK, PK, WI], ['patent', 'leather'], ['bold', 'street'], ['grunge', 'y2k'], { style: 'mary', toe: 'round', vamp: 0.1, box: 0.03, side: 0.016, plat: 0.03, sole: 0.012, soleColor: '#111111', heel: { kind: 'block', lift: 0.075 } }),
  N('oxford_brogue', 'Brogue Oxfords', 'shoes', 92, 'shoe', [BR, BK, OAT], ['leather', 'suede'], ['vintage', 'minimal'], ['academia', 'preppy', 'formal'], { toe: 'round', vamp: 0.03, counter: 0.04, side: 0.034, box: 0.034, sole: 0.008, soleColor: '#2a1f1a', laces: BR, heel: { kind: 'block', lift: 0.015 } }),
  N('combat', 'Combat Boots', 'shoes', 120, 'shoe', [BK, CHOC, OL], ['leather'], ['street', 'bold'], ['grunge', 'street'], { toe: 'round', vamp: -0.02, counter: 0.06, side: 0.06, box: 0.045, sole: 0.022, soleColor: '#111111', lug: true, laces: BK, heel: { kind: 'block', lift: 0.025 }, boot: 0.2 }),
  N('western', 'Western Boots', 'shoes', 150, 'shoe', [TA, BK, IV, WI], ['leather', 'suede'], ['vintage', 'bold'], ['vintage', 'resort'], { toe: 'point', vamp: -0.02, counter: 0.06, side: 0.06, box: 0.036, sole: 0.008, soleColor: '#2a1f1a', heel: { kind: 'block', lift: 0.045 }, boot: 0.3 }),
  N('sandal_flat', 'Strappy Sandals', 'shoes', 40, 'shoe', [TA, BK, GO, IV], ['leather', 'metallic'], ['summer', 'casual'], ['resort', 'casualchic'], { style: 'sandal', toe: 'round', sole: 0.008, soleColor: '#c9a876' }),
  N('heeled_sandal', 'Strappy Heeled Sandals', 'shoes', 105, 'shoe', [GO, SI, BK, BL], ['metallic', 'satin', 'leather'], ['evening', 'bold'], ['party', 'formal', 'luxury'], { style: 'sandal', toe: 'square', sole: 0.004, soleColor: '#1a1413', heel: { kind: 'stiletto', lift: 0.075 } }),
  N('wedge', 'Espadrille Wedges', 'shoes', 78, 'shoe', [IV, NA, CO, BK], ['cotton', 'suede'], ['summer', 'vintage'], ['resort'], { style: 'sandal', toe: 'round', sole: 0.006, soleColor: TA, heel: { kind: 'wedge', lift: 0.07 }, wedgeColor: TA }),
  N('mules', 'Block Mules', 'shoes', 82, 'shoe', [CA, BK, IV, SAGE], ['leather', 'suede'], ['minimal', 'elegant'], ['minimal', 'casualchic', 'luxury'], { style: 'mule', toe: 'square', box: 0.034, sole: 0.006, soleColor: '#2a1f1a', heel: { kind: 'block', lift: 0.05 } }),
  N('slingback', 'Kitten Slingbacks', 'shoes', 96, 'shoe', [IV, BK, PK, NA], ['leather', 'patent'], ['elegant', 'vintage'], ['luxury', 'formal', 'vintage'], { style: 'slingback', toe: 'point', vamp: 0.09, counter: 0.0, side: 0.014, box: 0.03, sole: 0.004, soleColor: '#1a1413', heel: { kind: 'kitten', lift: 0.035 } }),
  N('platform_heels', 'Platform Stilettos', 'shoes', 130, 'shoe', [BK, FU, SI, RD], ['patent', 'metallic', 'satin'], ['bold', 'evening'], ['party', 'y2k'], { toe: 'round', vamp: 0.08, box: 0.034, side: 0.016, plat: 0.025, sole: 0.01, soleColor: '#111111', heel: { kind: 'stiletto', lift: 0.1 } }),
  N('slides', 'Pool Slides', 'shoes', 28, 'shoe', [BK, IV, PK, CY], ['rubber', 'matte'], ['sporty', 'summer'], ['sporty', 'resort'], { style: 'slide', toe: 'round', sole: 0.02, soleColor: '#f4f1ea' }),
  N('shearling_boots', 'Shearling Boots', 'shoes', 110, 'shoe', [CA, CHOC, GR], ['suede'], ['cozy', 'casual'], ['casualchic', 'y2k'], { toe: 'round', vamp: -0.02, counter: 0.06, side: 0.06, box: 0.046, sole: 0.012, soleColor: '#efe6d8', boot: 0.18, shaftR: 0.022, cuff: 0.018 }),
  N('chrome_boots', 'Chrome Ankle Boots', 'shoes', 140, 'shoe', [CH, BK, IV], ['metallic', 'patent'], ['bold', 'street'], ['cyber', 'futuristic'], { toe: 'square', vamp: -0.02, counter: 0.06, side: 0.06, box: 0.036, sole: 0.006, soleColor: '#111111', heel: { kind: 'block', lift: 0.06 }, boot: 0.12 }),

  // ================= BAGS (17)
  I('tote', 'Canvas Tote', 'bag', 30, 'tote', [OAT, BK, TE], ['cotton', 'leather'], ['casual', 'minimal'], ['casualchic', 'minimal'], {}, { patterns: ['solid', 'stripe'] }),
  I('crossbody', 'Mini Crossbody', 'bag', 70, 'crossbody', [BK, RO, TA, SI], ['leather', 'metallic'], ['street', 'evening', 'bold'], ['street', 'party', 'casualchic'], {}),
  N('quilted_bag', 'Quilted Chain Bag', 'bag', 190, 'glbbag', [BK, IV, PK, WI], ['leather', 'patent', 'velvet'], ['elegant', 'evening'], ['luxury', 'formal', 'coquette'], { model: 'bag_quilted', metal: 'gold', fallback: { h: 0.13, w: 0.19 } }),
  N('clutch', 'Evening Clutch', 'bag', 75, 'clutch', [GO, SI, BK, RD], ['satin', 'sequin', 'metallic'], ['evening', 'elegant'], ['party', 'formal'], {}),
  N('baguette', 'Shoulder Baguette', 'bag', 120, 'shoulderbag', [BR, PK, BK, LI], ['leather', 'suede', 'sequin'], ['bold', 'street'], ['y2k', 'luxury'], { w: 0.2, h: 0.08, buckle: 'gold' }, { patterns: ['solid', 'leopard'] }),
  N('hobo', 'Slouchy Hobo', 'bag', 98, 'shoulderbag', [CHOC, BK, CA], ['suede', 'leather'], ['casual', 'vintage'], ['casualchic', 'vintage', 'grunge'], { hobo: true }),
  N('bucket_bag', 'Bucket Bag', 'bag', 88, 'shoulderbag', [TA, BK, IV, OL], ['leather', 'straw'], ['summer', 'casual'], ['resort', 'casualchic'], { bucket: true, h: 0.12 }),
  N('backpack', 'Day Backpack', 'bag', 70, 'backpack', [BK, NA, OL, BU], ['nylon', 'cotton'], ['sporty', 'street', 'casual'], ['street', 'sporty', 'academia'], {}),
  N('mini_backpack', 'Mini Backpack', 'bag', 65, 'backpack', [PK, BK, LI, SI], ['patent', 'leather'], ['bold', 'street'], ['y2k', 'coquette'], { mini: true }),
  N('belt_bag', 'Belt Bag', 'bag', 48, 'beltbag', [BK, OL, CO, IV], ['nylon', 'leather'], ['street', 'sporty'], ['street', 'sporty'], {}),
  N('sling_bag', 'Chest Sling', 'bag', 55, 'beltbag', [BK, CH, CY], ['nylon', 'metallic'], ['street', 'sporty'], ['street', 'cyber'], { chest: true }),
  N('box_bag', 'Top-Handle Box Bag', 'bag', 160, 'boxbag', [BK, WI, IV, NA], ['patent', 'leather'], ['elegant', 'minimal'], ['luxury', 'formal', 'minimal'], { metal: 'gold' }),
  N('saddle', 'Saddle Bag', 'bag', 105, 'crossbody', [TA, CHOC, BK], ['leather', 'suede'], ['vintage', 'casual'], ['vintage', 'casualchic'], { saddle: true, w: 0.13, h: 0.12 }),
  N('basket', 'Straw Basket', 'bag', 45, 'tote', [TA, IV], ['straw'], ['summer', 'casual'], ['resort', 'romantic'], { basket: true, h: 0.18, w: 0.24 }),
  N('heart_bag', 'Heart Bag', 'bag', 72, 'tote', [RD, PK, BK, SI], ['patent', 'velvet', 'metallic'], ['bold', 'evening'], ['coquette', 'y2k', 'party'], { heart: true }),
  N('duffle', 'Gym Duffle', 'bag', 60, 'duffle', [BK, NA, IV], ['nylon', 'cotton'], ['sporty'], ['sporty', 'street'], {}),
  N('phone_pouch', 'Lanyard Phone Pouch', 'bag', 35, 'lanyard', [PK, CY, BK, LM], ['nylon', 'patent'], ['street', 'bold'], ['y2k', 'cyber'], {}),

  // ================= HEADWEAR (16) + HAIR ACCESSORIES (9)
  I('beret', 'Wool Beret', 'hat', 40, 'beret', [WI, BK, IV, TE], ['wool', 'velvet'], ['vintage', 'elegant'], ['academia', 'vintage', 'romantic'], {}),
  I('bucket_hat', 'Bucket Hat', 'hat', 35, 'bucket', [IV, DE, LM, BK], ['cotton', 'denim', 'nylon'], ['street', 'summer', 'casual'], ['street', 'y2k', 'resort'], {}, { patterns: ['solid', 'gingham', 'camo'] }),
  I('cap_sport', 'Sport Cap', 'hat', 30, 'cap', [BK, IV, TE, CO], ['cotton'], ['sporty', 'street'], ['sporty', 'street'], {}),
  N('beanie', 'Ribbed Beanie', 'hat', 28, 'beanie', [BK, GR, CO, OL], ['rib', 'knit'], ['cozy', 'street'], ['street', 'grunge', 'casualchic'], { slouch: true }),
  N('beanie_pom', 'Pom Beanie', 'hat', 34, 'beanie', [IV, RD, PK, NA], ['knit'], ['cozy', 'casual'], ['casualchic', 'preppy'], { pom: true }, { patterns: ['solid', 'stripe', 'argyle'] }),
  N('fedora', 'Felt Fedora', 'hat', 70, 'brimhat', [BK, CA, BR, GR], ['wool'], ['vintage', 'elegant'], ['vintage', 'academia', 'luxury'], { crown: 0.09, r0: 0.135, r1: 0.11, brim: 0.06, dent: true, band: BK, pinch: true }),
  N('sunhat', 'Wide Sun Hat', 'hat', 60, 'brimhat', [TA, IV, BK], ['straw'], ['summer', 'elegant'], ['resort', 'romantic', 'luxury'], { crown: 0.08, brim: 0.16, band: BK, curl: 0.012, flower: IV }),
  N('cowboy_hat', 'Western Hat', 'hat', 85, 'brimhat', [TA, BK, IV, PK], ['suede', 'leather'], ['bold', 'vintage'], ['vintage', 'resort'], { crown: 0.11, r0: 0.135, r1: 0.12, brim: 0.11, dent: true, cowboy: true, band: BR }),
  N('cloche', 'Cloche', 'hat', 62, 'brimhat', [WI, BK, CA, PL], ['wool', 'velvet'], ['vintage', 'elegant'], ['vintage', 'romantic'], { crown: 0.1, r0: 0.14, r1: 0.12, brim: 0.035, curl: -0.025, tilt: -0.15, y: 0.05, band: BK }),
  N('newsboy', 'Newsboy Cap', 'hat', 48, 'newsboy', [GR, BR, OL, BK], ['tweed', 'wool'], ['vintage', 'casual'], ['academia', 'vintage'], {}, { patterns: ['solid', 'houndstooth', 'tartan'] }),
  N('visor', 'Sport Visor', 'hat', 26, 'visor', [IV, BK, PK, TE], ['cotton', 'nylon'], ['sporty', 'summer'], ['sporty', 'y2k', 'resort'], {}),
  N('pillbox', 'Veiled Pillbox', 'hat', 95, 'brimhat', [BK, IV, WI], ['velvet', 'satin'], ['elegant', 'evening'], ['formal', 'vintage', 'avantgarde'], { crown: 0.045, r0: 0.065, r1: 0.065, y: 0.12, tilt: -0.3, veil: true }),
  N('tophat', 'Sculpted Top Hat', 'hat', 140, 'brimhat', [BK, RD, IV], ['wool', 'velvet', 'patent'], ['bold', 'evening'], ['avantgarde', 'formal'], { crown: 0.17, r0: 0.11, r1: 0.118, brim: 0.05, curl: 0.02, band: BK, tilt: -0.1 }, { limited: true }),
  N('earmuffs', 'Fluffy Earmuffs', 'hat', 30, 'earmuffs', [IV, PK, BK, LI], ['fur'], ['cozy'], ['coquette', 'y2k'], {}),
  N('headscarf', 'Silk Headscarf', 'hat', 45, 'headscarf', [RD, GO, SK, IV], ['silk', 'satin'], ['vintage', 'summer'], ['vintage', 'resort', 'luxury'], {}, { patterns: ['solid', 'polka', 'floral', 'leopard'] }),
  N('halo', 'Crystal Halo Headpiece', 'hat', 160, 'halo', [SI, GO], ['metallic'], ['bold', 'evening'], ['avantgarde', 'cyber', 'futuristic'], { gem: true }),
  N('hair_bow', 'Satin Hair Bow', 'hairacc', 22, 'hairbow', [PK, BK, IV, WI], ['satin', 'velvet'], ['vintage', 'elegant'], ['coquette', 'romantic'], {}, { patterns: ['solid', 'gingham', 'polka'] }),
  N('claw_clip', 'Claw Clip', 'hairacc', 15, 'clawclip', [TA, BK, IV, PK], ['plastic'], ['casual', 'minimal'], ['casualchic', 'y2k'], {}, { patterns: ['solid', 'tortoise'] }),
  N('headband_padded', 'Padded Headband', 'hairacc', 26, 'headband', [NA, BK, WI, IV], ['velvet', 'satin'], ['elegant', 'vintage'], ['preppy', 'coquette'], { padded: true }, { patterns: ['solid', 'tartan', 'polka'] }),
  N('pearl_pins', 'Pearl Hair Pins', 'hairacc', 24, 'pins', [IV], ['pearl'], ['elegant'], ['romantic', 'formal', 'coquette'], { mat: 'pearl', n: 3 }),
  N('butterfly_clips', 'Butterfly Clips', 'hairacc', 14, 'pins', [LI, PK, SK, LM], ['plastic'], ['bold', 'summer'], ['y2k'], { butterfly: true, n: 4 }),
  N('flower_crown', 'Flower Crown', 'hairacc', 40, 'crown', [PK, IV, BU, LI], ['silk'], ['summer', 'vintage'], ['romantic', 'resort'], { flowers: true }),
  N('tiara', 'Crystal Tiara', 'hairacc', 120, 'crown', [SI], ['silver'], ['evening', 'elegant'], ['formal', 'party', 'coquette'], {}),
  N('cat_headband', 'Cat-Ear Headband', 'hairacc', 20, 'headband', [BK, PK, CH], ['velvet', 'metallic'], ['bold', 'street'], ['y2k', 'cyber'], { ears: true }),
  N('pearl_headband', 'Pearl Headband', 'hairacc', 48, 'headband', [BK, IV], ['satin'], ['elegant'], ['luxury', 'coquette', 'preppy'], { pearls: true }),

  // ================= EYEWEAR (12)
  I('sunnies', 'Oval Sunglasses', 'eyes', 45, 'glasses', [BK, GO, WI], ['plastic', 'gold'], ['summer', 'bold', 'street'], ['y2k', 'resort', 'street'], { shape: 'oval', dark: true }),
  I('frames_round', 'Round Frames', 'eyes', 40, 'glasses', [GO, BK, SI], ['gold', 'silver', 'plastic'], ['vintage', 'minimal'], ['academia', 'vintage', 'minimal'], { shape: 'round', size: 0.022, frameT: 0.0022 }),
  N('cateye', 'Cat-Eye Sunglasses', 'eyes', 65, 'glasses', [BK, TA, RD, IV], ['plastic'], ['vintage', 'elegant', 'bold'], ['vintage', 'luxury', 'party'], { shape: 'cateye', dark: true, frameT: 0.0035 }, { patterns: ['solid', 'tortoise'] }),
  N('aviator', 'Aviators', 'eyes', 70, 'glasses', [GO, SI, BK], ['gold', 'silver'], ['street', 'summer'], ['resort', 'vintage', 'street'], { shape: 'aviator', dark: true, tint: '#3a3020', size: 0.026, frameT: 0.0018 }),
  N('rect_frames', 'Rectangle Frames', 'eyes', 45, 'glasses', [BK, TA, NA], ['plastic'], ['minimal', 'vintage'], ['academia', 'minimal', 'preppy'], { shape: 'rect', frameT: 0.0034 }, { patterns: ['solid', 'tortoise'] }),
  N('oversized', 'Oversized Squares', 'eyes', 80, 'glasses', [BK, IV, TA], ['plastic'], ['bold', 'elegant'], ['luxury', 'minimal'], { shape: 'square', dark: true, size: 0.03, frameT: 0.004 }, { patterns: ['solid', 'tortoise'] }),
  N('shield', 'Shield Visor Shades', 'eyes', 95, 'glasses', [CH, BK, CY], ['metallic', 'plastic'], ['bold', 'street'], ['cyber', 'futuristic', 'sporty'], { shield: true, dark: true, tint: '#1a2a40' }),
  N('heart_sunnies', 'Heart Sunglasses', 'eyes', 38, 'glasses', [PK, RD, BK], ['plastic'], ['bold', 'summer'], ['y2k', 'coquette', 'party'], { shape: 'heart', dark: true, tint: '#7a2040', size: 0.025 }),
  N('hex_frames', 'Hexagon Frames', 'eyes', 55, 'glasses', [GO, SI], ['gold', 'silver'], ['minimal', 'vintage'], ['vintage', 'romantic'], { shape: 'hex', frameT: 0.0018 }),
  N('browline', 'Browline Glasses', 'eyes', 60, 'glasses', [BK, TA], ['plastic'], ['vintage', 'minimal'], ['academia', 'preppy', 'vintage'], { shape: 'round', browline: true, frameT: 0.0016 }),
  N('tiny_ovals', 'Tiny Oval Shades', 'eyes', 42, 'glasses', [BK, SI, GO], ['metallic', 'plastic'], ['bold', 'street'], ['y2k', 'grunge'], { shape: 'tiny', dark: true, size: 0.021 }),
  N('sport_wrap', 'Sport Wraps', 'eyes', 58, 'glasses', [BK, IV, CO], ['plastic'], ['sporty'], ['sporty', 'y2k'], { shield: true, dark: true, tint: '#2f6f73' }),

  // ================= JEWELLERY (26)
  I('hoops', 'Gold Hoops', 'ears', 25, 'hoops', [GO, SI, BL], ['gold', 'silver'], ['bold', 'evening', 'street'], ['street', 'casualchic', 'party'], {}),
  N('hoops_big', 'Statement Hoops', 'ears', 40, 'hoops', [GO, SI], ['gold', 'silver'], ['bold', 'street'], ['y2k', 'party', 'street'], { r: 0.034, t: 0.003 }),
  N('huggies', 'Chunky Huggies', 'ears', 32, 'hoops', [GO, SI], ['gold', 'silver'], ['minimal'], ['minimal', 'luxury', 'casualchic'], { r: 0.011, t: 0.0038 }),
  I('studs_pearl', 'Pearl Studs', 'ears', 30, 'studs', [IV, BL, BK], ['pearl'], ['elegant', 'minimal', 'vintage'], ['luxury', 'preppy', 'romantic', 'formal'], {}),
  N('studs_star', 'Star Studs', 'ears', 22, 'studs', [GO, SI], ['gold', 'silver', 'gem'], ['bold'], ['y2k', 'cyber'], { star: true }),
  N('drops_crystal', 'Crystal Drops', 'ears', 55, 'drops', [SI, GO], ['silver', 'gold'], ['evening', 'elegant'], ['formal', 'party', 'luxury'], { gem: true, n: 3 }),
  N('chandelier', 'Chandelier Earrings', 'ears', 85, 'drops', [GO, SI], ['gold', 'silver'], ['evening', 'bold'], ['formal', 'avantgarde', 'vintage'], { gem: true, chandelier: true, n: 4, step: 0.01, end: 0.01 }, { limited: true }),
  N('tassel_earrings', 'Tassel Earrings', 'ears', 34, 'drops', [RD, BK, TE, GO], ['silk'], ['summer', 'bold'], ['resort', 'romantic'], { tassel: true, n: 2 }),
  N('ear_cuff', 'Ear Cuff', 'ears', 28, 'cuff', [SI, GO], ['silver', 'gold'], ['street', 'minimal'], ['grunge', 'cyber', 'minimal'], {}),
  I('pendant', 'Fine Pendant', 'neck', 35, 'necklace', [GO, SI], ['gold', 'silver'], ['minimal', 'elegant', 'evening'], ['minimal', 'casualchic', 'luxury'], { pendant: 'drop' }),
  N('pearl_strand', 'Pearl Strand', 'neck', 70, 'necklace', [IV, BL], ['pearl'], ['elegant', 'vintage'], ['luxury', 'preppy', 'coquette', 'formal'], { beads: 0.0055 }),
  N('velvet_choker', 'Velvet Choker', 'neck', 24, 'necklace', [BK, WI, PK], ['velvet'], ['bold', 'vintage'], ['grunge', 'coquette', 'y2k'], { choker: 0.0055 }),
  N('chain_choker', 'Chain Choker', 'neck', 38, 'necklace', [SI, GO], ['silver', 'gold'], ['street', 'bold'], ['grunge', 'street', 'cyber'], { choker: 0.0032 }),
  N('layered_chains', 'Layered Chains', 'neck', 58, 'necklace', [GO, SI], ['gold', 'silver'], ['casual', 'bold'], ['casualchic', 'street', 'resort'], { layers: 3, pendant: 'drop' }),
  N('locket', 'Vintage Locket', 'neck', 46, 'necklace', [GO, SI], ['gold', 'silver'], ['vintage', 'elegant'], ['vintage', 'romantic', 'academia'], { pendant: 'locket', drop: 0.75 }),
  N('tennis_necklace', 'Tennis Necklace', 'neck', 150, 'necklace', [SI, GO], ['silver', 'gold'], ['evening', 'elegant'], ['luxury', 'formal', 'party'], { tennis: true, t: 0.0012 }),
  N('statement_collar', 'Statement Collar', 'neck', 110, 'necklace', [GO, SI, BK], ['gold', 'silver', 'patent'], ['bold', 'evening'], ['avantgarde', 'party'], { collar: true, t: 0.001 }),
  N('heart_pendant', 'Heart Pendant', 'neck', 36, 'necklace', [SI, GO, PK], ['silver', 'gold'], ['bold', 'vintage'], ['coquette', 'y2k', 'romantic'], { pendant: 'heart' }),
  I('watch', 'Slim Watch', 'wrist', 50, 'watch', [GO, SI, BK], ['gold', 'silver'], ['minimal', 'elegant'], ['minimal', 'luxury', 'preppy'], {}),
  I('bangles', 'Stacked Bangles', 'wrist', 30, 'bracelet', [GO, SI, RO], ['gold', 'silver', 'matte'], ['bold', 'summer'], ['resort', 'party', 'casualchic'], { n: 3 }),
  N('tennis_bracelet', 'Tennis Bracelet', 'wrist', 120, 'bracelet', [SI], ['silver'], ['evening', 'elegant'], ['luxury', 'formal'], { beads: 0.0042, gem: true }),
  N('cuff_bracelet', 'Sculpted Cuff', 'wrist', 64, 'bracelet', [GO, SI, BK], ['gold', 'silver'], ['bold', 'minimal'], ['avantgarde', 'minimal', 'futuristic'], { w: 0.008 }),
  N('charm_bracelet', 'Charm Bracelet', 'wrist', 44, 'bracelet', [SI, GO], ['silver', 'gold'], ['vintage', 'casual'], ['coquette', 'y2k', 'vintage'], { charms: true }),
  N('pearl_bracelet', 'Pearl Bracelet', 'wrist', 40, 'bracelet', [IV], ['pearl'], ['elegant'], ['romantic', 'preppy', 'coquette'], { beads: 0.0048 }),
  N('cocktail_ring', 'Cocktail Ring', 'ring', 75, 'rings', [GO, SI], ['gold', 'silver'], ['evening', 'bold'], ['party', 'luxury', 'vintage'], { gem: true }),
  N('stacked_rings', 'Stacked Rings', 'ring', 42, 'rings', [GO, SI], ['gold', 'silver'], ['casual', 'street'], ['casualchic', 'grunge', 'street'], { stack: true }),

  // ================= ACCESSORIES (20)
  I('scarf_silk', 'Silk Neck Scarf', 'scarf', 40, 'scarf', [RO, TE, GO, IV], ['silk', 'satin'], ['vintage', 'elegant', 'bold'], ['vintage', 'luxury', 'resort'], {}, { patterns: ['solid', 'polka', 'floral', 'leopard'] }),
  I('scarf_chunky', 'Chunky Scarf', 'scarf', 45, 'scarf', ['#8b6f5a', WI, '#f2e6da', FO], ['knit'], ['cozy', 'casual'], ['casualchic', 'academia'], { chunky: true }, { patterns: ['solid', 'tartan', 'stripe'] }),
  N('scarf_skinny', 'Skinny Scarf', 'scarf', 28, 'scarf', [BK, RD, PK, CY], ['silk', 'knit'], ['bold', 'street'], ['y2k', 'grunge'], { skinny: true }, { patterns: ['solid', 'stripe', 'leopard'] }),
  N('fur_stole', 'Faux-Fur Stole', 'scarf', 90, 'scarf', [OAT, BK, PK], ['fur'], ['evening', 'elegant'], ['formal', 'luxury', 'vintage'], { stole: true }),
  N('necktie', 'Silk Necktie', 'tie', 35, 'tie', [NA, WI, BK, OL], ['silk', 'knit'], ['elegant', 'minimal'], ['preppy', 'academia', 'formal'], {}, { patterns: ['solid', 'stripe', 'polka', 'tartan'] }),
  N('bowtie', 'Bow Tie', 'tie', 30, 'tie', [BK, WI, NA, PK], ['satin', 'velvet'], ['evening', 'elegant'], ['formal', 'coquette', 'preppy'], { bowtie: true }, { patterns: ['solid', 'polka', 'tartan'] }),
  N('belt_skinny', 'Skinny Belt', 'belt', 30, 'belt', [BK, BR, RD, IV], ['leather', 'patent'], ['minimal', 'elegant'], ['minimal', 'casualchic', 'preppy'], { y: 0.16, w: 0.008 }),
  N('belt_chain', 'Chain Belt', 'belt', 48, 'belt', [GO, SI], ['gold', 'silver'], ['bold', 'evening'], ['y2k', 'party', 'luxury'], { chain: true, y: 0.1, buckle: null, w: 0.002 }),
  N('belt_corset', 'Corset Belt', 'belt', 52, 'belt', [BK, BR, WI], ['leather', 'velvet'], ['bold', 'vintage'], ['grunge', 'coquette', 'romantic'], { corset: true, y: 0.17, buckle: null, w: 0.004 }),
  N('belt_western', 'Western Buckle Belt', 'belt', 44, 'belt', [BR, BK, TA], ['leather'], ['vintage', 'casual'], ['vintage', 'resort', 'casualchic'], { y: 0.12, w: 0.016, buckle: 'silver' }),
  N('belt_obi', 'Wrap Sash Belt', 'belt', 38, 'belt', [BK, RD, CA, SAGE], ['satin', 'leather', 'suede'], ['elegant', 'minimal'], ['minimal', 'avantgarde', 'casualchic'], { y: 0.17, w: 0.032, buckle: null }),
  N('arm_warmers', 'Knit Arm Warmers', 'gloves', 22, 'gloves', [PK, BK, GR, IV], ['knit', 'rib'], ['cozy', 'street'], ['y2k', 'grunge', 'coquette'], { warmer: true }, { patterns: ['solid', 'stripe'] }),
  N('opera_gloves', 'Opera Gloves', 'gloves', 60, 'gloves', [BK, IV, WI], ['satin', 'velvet'], ['evening', 'elegant'], ['formal', 'vintage', 'party'], { long: true }),
  N('leather_gloves', 'Leather Gloves', 'gloves', 55, 'gloves', [BK, BR, WI], ['leather', 'suede'], ['elegant', 'cozy'], ['luxury', 'minimal', 'academia'], {}),
  N('knit_gloves', 'Knit Gloves', 'gloves', 24, 'gloves', [IV, RD, GR], ['knit'], ['cozy', 'casual'], ['casualchic', 'preppy'], {}, { patterns: ['solid', 'stripe', 'argyle'] }),
  N('sheer_tights', 'Sheer Tights', 'legs', 18, 'legwear', [BK, '#c49a7a', '#5a4038'], ['sheer'], ['elegant', 'minimal'], ['formal', 'academia', 'minimal'], { tights: true }),
  N('fishnets', 'Fishnet Tights', 'legs', 22, 'legwear', [BK, RD], ['lace'], ['bold', 'evening'], ['grunge', 'party'], { tights: true }),
  N('knee_socks', 'Knee Socks', 'legs', 16, 'legwear', [IV, BK, NA, GR], ['knit', 'cotton'], ['vintage', 'casual'], ['preppy', 'academia', 'coquette'], { h: 0.3 }, { patterns: ['solid', 'argyle', 'stripe'] }),
  N('leg_warmers', 'Leg Warmers', 'legs', 26, 'legwear', [PK, GR, IV, LI], ['knit'], ['cozy', 'sporty'], ['y2k', 'sporty'], { h: 0.22, bulk: 0.013 }),
  N('ruffle_socks', 'Ruffle Socks', 'legs', 14, 'legwear', [IV, PK, BK], ['cotton', 'lace'], ['vintage'], ['coquette', 'romantic'], { h: 0.06, frill: true })
];
ITEMS.push(...atelierDrop({ IV, BK, CA, GR, BR, RO, WI, TE, SK, BL, PK, LI, MI, OL, NA, CO, LM, GO, SI, CR, BU, DE, LD, FU, CY, VI, RD, FO, TA, PL, CH, CHOC, SAGE, OAT }, I));

const THEMES = [
  { id: 'gallery', name: 'Gallery Night', desc: 'Polished, after-dark, a little dramatic.', tags: ['evening', 'elegant', 'minimal'], palette: ['#111111', '#9b2d3c', '#d6b25e'] },
  { id: 'picnic', name: 'Sunday Picnic', desc: 'Light, breezy, relaxed.', tags: ['summer', 'casual', 'vintage'], palette: ['#f4f1ea', '#c5d86d', '#e7b3a8'] },
  { id: 'studio', name: 'Studio Commute', desc: 'Move fast, look sharp.', tags: ['street', 'sporty', 'bold'], palette: ['#1d1a1f', '#2f6f73', '#ff7a59'] },
  { id: 'library', name: 'Rainy Library', desc: 'Soft layers and warm neutrals.', tags: ['cozy', 'vintage', 'minimal'], palette: ['#8b6f5a', '#d8c3a5', '#3d2f2a'] },
  { id: 'premiere', name: 'Rooftop Premiere', desc: 'Shine without trying too hard.', tags: ['evening', 'bold', 'elegant'], palette: ['#c0c4cc', '#d4506b', '#111111'] }
];

const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const week = (d = new Date()) => Math.floor((d - new Date(2026, 0, 5)) / 604800000);
/** This week's limited items (rotates weekly; in-game only). */
function limitedNow(d = new Date()) { const pool = ITEMS.filter(i => i.limited); const w = ((week(d) % pool.length) + pool.length) % pool.length; return [pool[w], pool[(w + 1) % pool.length]].map(i => i.id); }
/** Featured collection rotates weekly. */
const featured = (d = new Date()) => COLLECTIONS[((week(d) % COLLECTIONS.length) + COLLECTIONS.length) % COLLECTIONS.length];
const season = (d = new Date()) => SEASONS.find(s => s.months.includes(d.getMonth())) || null;

FV.SLOT_LABEL = SLOT_LABEL;
Object.assign(FV, { CATEGORIES, SLOT_LABEL, CONFLICTS, ITEMS, THEMES, COLLECTIONS, SEASONS, itemById: id => byId[id], Catalog: { NEW_DROP, limitedNow, featured, season, week } });
