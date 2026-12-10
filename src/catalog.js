/* FASHIONVERSE — data catalog: materials, items, categories, challenge themes. Pure data. */
(function () {
  'use strict';

  const MATERIALS = {
    cotton:   { label: 'Cotton',   roughness: 0.85, metalness: 0.0 },
    knit:     { label: 'Knit',     roughness: 0.95, metalness: 0.0, texture: 'knit' },
    satin:    { label: 'Satin',    roughness: 0.28, metalness: 0.15, sheen: true },
    denim:    { label: 'Denim',    roughness: 0.9,  metalness: 0.0, texture: 'denim' },
    leather:  { label: 'Leather',  roughness: 0.42, metalness: 0.05, texture: 'grain' },
    metallic: { label: 'Metallic', roughness: 0.25, metalness: 0.85 },
    matte:    { label: 'Matte',    roughness: 0.7,  metalness: 0.0 },
    wool:     { label: 'Wool',     roughness: 1.0,  metalness: 0.0, texture: 'grain' }
  };

  const CATEGORIES = [
    { id: 'tops', label: 'Tops', slots: ['top'] },
    { id: 'bottoms', label: 'Bottoms', slots: ['bottom'] },
    { id: 'dresses', label: 'Dresses', slots: ['dress'] },
    { id: 'outer', label: 'Outerwear', slots: ['outer'] },
    { id: 'shoes', label: 'Shoes', slots: ['shoes'] },
    { id: 'acc', label: 'Accessories', slots: ['hat', 'eyes', 'ears', 'neck', 'bag', 'wrist'] }
  ];

  const SLOT_LABEL = { top: 'Top', bottom: 'Bottom', dress: 'Dress', outer: 'Outer', shoes: 'Shoes', hat: 'Hat', eyes: 'Eyewear', ears: 'Earrings', neck: 'Neck', bag: 'Bag', wrist: 'Wrist' };

  // Slots that cannot be worn together
  const CONFLICTS = { dress: ['top', 'bottom'], top: ['dress'], bottom: ['dress'] };

  const I = (id, name, slot, price, builder, colorways, materials, tags, params, starter) =>
    ({ id, name, slot, price, builder, colorways, materials, tags, params: params || {}, starter: !!starter });

  const ITEMS = [
    // Tops
    I('tee_basic', 'Everyday Tee', 'top', 0, 'tee', ['#f4f1ea', '#1d1a1f', '#d4506b', '#7fa7c9'], ['cotton', 'knit'], ['casual', 'minimal'], {}, true),
    I('tank_rib', 'Ribbed Tank', 'top', 25, 'tank', ['#f4f1ea', '#1d1a1f', '#c5d86d', '#e7b3a8'], ['knit', 'cotton'], ['summer', 'casual', 'sporty']),
    I('knit_turtle', 'Turtleneck Knit', 'top', 60, 'turtle', ['#d8c3a5', '#3d2f2a', '#8a9a5b', '#f4f1ea', '#5a3e6b'], ['knit', 'wool'], ['cozy', 'minimal', 'elegant']),
    I('blouse_satin', 'Satin Blouse', 'top', 75, 'blouse', ['#f2e6da', '#9b2d3c', '#2f6f73', '#111111'], ['satin', 'cotton'], ['elegant', 'evening']),
    I('crop_sport', 'Sport Crop', 'top', 35, 'crop', ['#2f6f73', '#f4f1ea', '#ff7a59', '#1d1a1f'], ['cotton', 'matte'], ['sporty', 'street', 'summer']),
    // Bottoms
    I('jeans_straight', 'Straight Jeans', 'bottom', 0, 'trousers', ['#3d5a80', '#9db4c9', '#1d1a1f', '#f4f1ea'], ['denim'], ['casual', 'street'], {}, true),
    I('trousers_tailored', 'Tailored Trousers', 'bottom', 70, 'trousers', ['#1d1a1f', '#c9b79c', '#7a7f87', '#5a3e6b'], ['wool', 'matte'], ['elegant', 'minimal'], { wide: 0.012 }),
    I('shorts_bike', 'Bike Shorts', 'bottom', 30, 'shorts', ['#1d1a1f', '#2f6f73', '#d4506b'], ['matte', 'satin'], ['sporty', 'street', 'summer']),
    I('skirt_mini', 'A-line Mini', 'bottom', 45, 'skirt', ['#1d1a1f', '#d4506b', '#c9b79c', '#3d5a80'], ['denim', 'leather', 'wool'], ['street', 'bold', 'summer'], { len: 0.34, flare: 0.07 }),
    I('skirt_midi', 'Pleated Midi', 'bottom', 80, 'skirt', ['#c9b79c', '#2f6f73', '#9b2d3c', '#f4f1ea'], ['satin', 'wool'], ['elegant', 'vintage'], { len: 0.62, flare: 0.12, pleats: 18 }),
    // Dresses
    I('dress_slip', 'Bias Slip Dress', 'dress', 120, 'dress', ['#9b2d3c', '#111111', '#d8c3a5', '#7fa7c9'], ['satin'], ['evening', 'elegant', 'minimal'], { len: 0.78, flare: 0.1, sleeves: 0 }),
    I('dress_shirt', 'Belted Shirt Dress', 'dress', 95, 'dress', ['#f4f1ea', '#8a9a5b', '#3d5a80', '#e7b3a8'], ['cotton', 'denim'], ['casual', 'vintage', 'summer'], { len: 0.6, flare: 0.07, sleeves: 0.55, belt: true, collar: true }),
    I('dress_knit', 'Knit Column Dress', 'dress', 110, 'dress', ['#3d2f2a', '#d8c3a5', '#5a3e6b'], ['knit', 'wool'], ['cozy', 'minimal', 'elegant'], { len: 0.86, flare: 0.02, sleeves: 1, collar: true }),
    // Outer
    I('blazer_soft', 'Soft Blazer', 'outer', 130, 'jacket', ['#1d1a1f', '#c9b79c', '#e7b3a8', '#2f6f73'], ['wool', 'satin'], ['elegant', 'minimal'], { len: 0.2, lapels: true }),
    I('trench_classic', 'Classic Trench', 'outer', 180, 'jacket', ['#c9a876', '#1d1a1f', '#7a7f87'], ['cotton', 'leather'], ['vintage', 'elegant', 'minimal'], { len: 0.45, flare: 0.08, lapels: true, belt: true }),
    I('bomber_gloss', 'Gloss Bomber', 'outer', 110, 'jacket', ['#2f4f2f', '#1d1a1f', '#d4506b', '#c0c4cc'], ['satin', 'metallic', 'leather'], ['street', 'bold', 'sporty'], { len: -0.06, band: true, puff: 0.012 }),
    I('cardi_cozy', 'Cloud Cardigan', 'outer', 70, 'jacket', ['#f2e6da', '#a8c3b0', '#e7b3a8', '#8b6f5a'], ['knit'], ['cozy', 'vintage', 'casual'], { len: 0.1, band: true }),
    // Shoes
    I('sneakers_court', 'Court Sneakers', 'shoes', 0, 'sneaker', ['#f4f1ea', '#1d1a1f', '#d4506b'], ['leather', 'matte'], ['casual', 'sporty', 'street'], {}, true),
    I('boots_chelsea', 'Chelsea Boots', 'shoes', 90, 'boot', ['#3d2f2a', '#1d1a1f', '#c9a876'], ['leather'], ['vintage', 'street', 'cozy'], { height: 0.16 }),
    I('boots_tall', 'Knee Boots', 'shoes', 140, 'boot', ['#1d1a1f', '#9b2d3c', '#c0c4cc'], ['leather', 'metallic'], ['bold', 'evening', 'elegant'], { height: 0.38 }),
    I('heels_point', 'Pointed Heels', 'shoes', 85, 'heel', ['#1d1a1f', '#d4506b', '#e7b3a8', '#d6b25e'], ['leather', 'satin', 'metallic'], ['elegant', 'evening']),
    I('loafers', 'Penny Loafers', 'shoes', 65, 'loafer', ['#3d2f2a', '#1d1a1f', '#9b2d3c'], ['leather'], ['vintage', 'minimal']),
    // Accessories
    I('beret', 'Wool Beret', 'hat', 40, 'beret', ['#9b2d3c', '#1d1a1f', '#f4f1ea', '#2f6f73'], ['wool'], ['vintage', 'elegant']),
    I('bucket_hat', 'Bucket Hat', 'hat', 35, 'bucket', ['#f4f1ea', '#3d5a80', '#c5d86d', '#1d1a1f'], ['cotton', 'denim'], ['street', 'summer', 'casual']),
    I('cap_sport', 'Sport Cap', 'hat', 30, 'cap', ['#1d1a1f', '#f4f1ea', '#2f6f73', '#ff7a59'], ['cotton'], ['sporty', 'street']),
    I('sunnies', 'Oval Sunglasses', 'eyes', 45, 'glasses', ['#1d1a1f', '#d6b25e', '#9b2d3c'], ['matte', 'metallic'], ['summer', 'bold', 'street'], { dark: true }),
    I('frames_round', 'Round Frames', 'eyes', 40, 'glasses', ['#d6b25e', '#1d1a1f', '#c0c4cc'], ['metallic', 'matte'], ['vintage', 'minimal'], { dark: false }),
    I('hoops', 'Gold Hoops', 'ears', 25, 'hoops', ['#d6b25e', '#c0c4cc', '#e7b3a8'], ['metallic'], ['bold', 'evening', 'street']),
    I('studs_pearl', 'Pearl Studs', 'ears', 30, 'studs', ['#f4f1ea', '#e7b3a8', '#1d1a1f'], ['satin'], ['elegant', 'minimal', 'vintage']),
    I('pendant', 'Fine Pendant', 'neck', 35, 'pendant', ['#d6b25e', '#c0c4cc'], ['metallic'], ['minimal', 'elegant', 'evening']),
    I('scarf_silk', 'Silk Neck Scarf', 'neck', 40, 'scarf', ['#d4506b', '#2f6f73', '#d6b25e', '#f4f1ea'], ['satin'], ['vintage', 'elegant', 'bold']),
    I('scarf_chunky', 'Chunky Scarf', 'neck', 45, 'scarf', ['#8b6f5a', '#9b2d3c', '#f2e6da', '#2f4f2f'], ['knit'], ['cozy', 'casual'], { chunky: true }),
    I('tote', 'Canvas Tote', 'bag', 30, 'tote', ['#f2e6da', '#1d1a1f', '#2f6f73'], ['cotton', 'leather'], ['casual', 'minimal']),
    I('crossbody', 'Mini Crossbody', 'bag', 70, 'crossbody', ['#1d1a1f', '#d4506b', '#c9a876', '#c0c4cc'], ['leather', 'metallic'], ['street', 'evening', 'bold']),
    I('watch', 'Slim Watch', 'wrist', 50, 'watch', ['#d6b25e', '#c0c4cc', '#1d1a1f'], ['metallic'], ['minimal', 'elegant']),
    I('bangles', 'Stacked Bangles', 'wrist', 30, 'bangles', ['#d6b25e', '#c0c4cc', '#d4506b'], ['metallic', 'matte'], ['bold', 'summer'])
  ];

  const THEMES = [
    { id: 'gallery', name: 'Gallery Night', desc: 'Polished, after-dark, a little dramatic.', tags: ['evening', 'elegant', 'minimal'], palette: ['#111111', '#9b2d3c', '#d6b25e'] },
    { id: 'picnic', name: 'Sunday Picnic', desc: 'Light, breezy, relaxed.', tags: ['summer', 'casual', 'vintage'], palette: ['#f4f1ea', '#c5d86d', '#e7b3a8'] },
    { id: 'studio', name: 'Studio Commute', desc: 'Move fast, look sharp.', tags: ['street', 'sporty', 'bold'], palette: ['#1d1a1f', '#2f6f73', '#ff7a59'] },
    { id: 'library', name: 'Rainy Library', desc: 'Soft layers and warm neutrals.', tags: ['cozy', 'vintage', 'minimal'], palette: ['#8b6f5a', '#d8c3a5', '#3d2f2a'] },
    { id: 'premiere', name: 'Rooftop Premiere', desc: 'Shine without trying too hard.', tags: ['evening', 'bold', 'elegant'], palette: ['#c0c4cc', '#d4506b', '#111111'] }
  ];

  const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));

  window.FV = window.FV || {};
  Object.assign(FV, { MATERIALS, CATEGORIES, SLOT_LABEL, CONFLICTS, ITEMS, THEMES, itemById: id => byId[id] });
})();
