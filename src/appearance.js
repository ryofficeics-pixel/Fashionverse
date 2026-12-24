/* FASHIONVERSE — player appearance: schema (drives the creator UI), palettes, starting looks,
 * and deriveBody() which turns slider values into live body dimensions (FV.body). */

const SKIN = ['#fbe3d3', '#f3d0b9', '#eabd9f', '#e0ab88', '#d49a74', '#c68762', '#b37552', '#9e6343', '#875237', '#71432c', '#5c3623', '#4a2b1d', '#3a2218', '#2d1a13'];
const HAIR = ['#0e0b0b', '#2b1d16', '#4a3123', '#6b4630', '#8a5a3b', '#a8552e', '#c98c4a', '#e3c27d', '#efe0b8', '#9a9a9e', '#e8e6e3', '#d4506b', '#8e6bbf', '#2f8f95'];
const EYES = ['#2a1a12', '#4a2e1c', '#6b4a2b', '#7d6a3a', '#5f7a4a', '#4f7fa6', '#7c8b96', '#a3742a'];
const LIPS = ['#b5655d', '#c97b74', '#a8504e', '#8b3a3f', '#7a4a45', '#d4506b', '#e09a8c', '#5a2f30'];

const HAIR_STYLES = [['bob', 'Blunt Bob'], ['lob', 'Lob'], ['curlybob', 'Curly Bob'], ['pixie', 'Pixie'], ['bowl', 'Bowl Cut'], ['fingerwaves', 'Finger Waves'],
  ['long', 'Long Straight'], ['curtain', 'Curtain Bangs'], ['waves', 'Mermaid Waves'], ['hime', 'Hime Cut'], ['shag', 'Shag'], ['wolf', 'Wolf Cut'],
  ['ponytail', 'Ponytail'], ['highpony', 'High Pony'], ['pigtails', 'Pigtails'], ['halfup', 'Half-Up'], ['bun', 'Top Bun'], ['messybun', 'Messy Bun'],
  ['chignon', 'Chignon'], ['spacebuns', 'Space Buns'], ['beehive', 'Beehive'], ['braids', 'Twin Braids'], ['frenchbraid', 'French Braid'], ['cornrows', 'Cornrows'],
  ['locs', 'Locs'], ['afro', 'Afro'], ['puffs', 'Afro Puffs'], ['twa', 'Short Coils'], ['curls', 'Curls'], ['mullet', 'Mullet'], ['mohawk', 'Mohawk'],
  ['quiff', 'Quiff'], ['slick', 'Slicked Back'], ['manbun', 'Man Bun'], ['buzz', 'Buzz'], ['bald', 'Bald']];
const HIGHLIGHTS = [['none', 'None'], ['streaks', 'Streaks'], ['ombre', 'Ombré'], ['balayage', 'Balayage'], ['tips', 'Dipped tips'], ['peekaboo', 'Peekaboo'], ['frontpiece', 'Money piece']];
const SHADOW = ['#c8a08a', '#b07a6e', '#9c6b8f', '#6f5a8a', '#4f6b8a', '#5f7a5a', '#c9a24a', '#2a2228', '#d98a8a', '#e3b58f'];
const LINER = [['none', 'None'], ['thin', 'Thin'], ['wing', 'Winged'], ['smoky', 'Smoky']];
const NAILS = ['#f3d8d0', '#e9b7b0', '#d4506b', '#9b2d3c', '#5a1f2c', '#1d1a1f', '#f4f1ea', '#8e6bbf', '#2f8f95', '#c9a24a', '#c0c4cc', '#ff7a59'];
const BLUSH = ['#e2747a', '#e89a8c', '#d0607a', '#c97a5a', '#b85a6a', '#f0a0a8'];
const BROW_STYLES = [['natural', 'Natural'], ['straight', 'Straight'], ['arched', 'Arched'], ['soft', 'Soft'], ['bold', 'Bold'], ['thin', 'Thin'], ['feathered', 'Feathered']];
const FACIAL = [['none', 'None'], ['stubble', 'Stubble'], ['mustache', 'Mustache'], ['beard', 'Beard']];
const LIDS = [['crease', 'Crease'], ['mono', 'Monolid'], ['hooded', 'Hooded']];

const R = (key, label, min = -1, max = 1, def = 0) => ({ key, label, type: 'range', min, max, def });
const SCHEMA = [
  { group: 'Skin', fields: [{ key: 'skin', label: 'Skin tone', type: 'color', palette: SKIN, def: '#c68762' }, R('blush', 'Blush', 0, 1, 0.3), R('freckles', 'Freckles', 0, 1, 0)] },
  { group: 'Hair', fields: [{ key: 'hairStyle', label: 'Style', type: 'choice', options: HAIR_STYLES, def: 'bob' }, { key: 'hairColor', label: 'Colour', type: 'color', palette: HAIR, def: '#2b1d16' },
    R('hairLength', 'Length'), R('hairVolume', 'Volume'),
    { key: 'highlights', label: 'Highlights', type: 'choice', options: HIGHLIGHTS, def: 'none' }, { key: 'highlightColor', label: 'Highlight colour', type: 'color', palette: HAIR, def: '#c98c4a' },
    { key: 'facialHair', label: 'Facial hair', type: 'choice', options: FACIAL, def: 'none' }] },
  { group: 'Makeup', fields: [{ key: 'shadowColor', label: 'Eyeshadow', type: 'color', palette: SHADOW, def: '#c8a08a' }, R('shadowAmount', 'Eyeshadow amount', 0, 1, 0),
    { key: 'liner', label: 'Eyeliner', type: 'choice', options: LINER, def: 'none' }, { key: 'linerColor', label: 'Liner colour', type: 'color', palette: ['#1a1210', '#3d2a20', '#2f3b6b', '#5a2f4a', '#2f5a4a'], def: '#1a1210' },
    { key: 'blushColor', label: 'Blush colour', type: 'color', palette: BLUSH, def: '#e2747a' }, R('glow', 'Highlighter', 0, 1, 0),
    R('lipIntensity', 'Lipstick strength', 0, 1, 0.3), { key: 'lipFinish', label: 'Lip finish', type: 'choice', options: [['matte', 'Matte'], ['satin', 'Satin'], ['gloss', 'Gloss']], def: 'satin' },
    { key: 'mark', label: 'Beauty mark', type: 'choice', options: [['none', 'None'], ['cheek', 'Cheek'], ['lip', 'Lip'], ['eye', 'Eye']], def: 'none' }] },
  { group: 'Nails', fields: [{ key: 'nailColor', label: 'Polish', type: 'color', palette: NAILS, def: '#e9b7b0' }, R('nailLength', 'Length', 0, 1, 0.2),
    { key: 'nailShape', label: 'Shape', type: 'choice', options: [['round', 'Round'], ['square', 'Square'], ['almond', 'Almond'], ['stiletto', 'Stiletto']], def: 'round' },
    { key: 'nailFinish', label: 'Finish', type: 'choice', options: [['gloss', 'Gloss'], ['matte', 'Matte'], ['chrome', 'Chrome']], def: 'gloss' }] },
  { group: 'Face shape', fields: [R('headSize', 'Head size'), R('faceWidth', 'Face width'), R('faceLength', 'Face length'), R('jaw', 'Jaw width'), R('chin', 'Chin'), R('cheeks', 'Cheekbones')] },
  { group: 'Eyes', fields: [R('eyeSize', 'Size'), R('eyeSpacing', 'Spacing'), R('eyeTilt', 'Tilt'), R('eyeOpen', 'Openness'), { key: 'eyeColor', label: 'Colour', type: 'color', palette: EYES, def: '#4a2e1c' }, { key: 'lid', label: 'Eyelid', type: 'choice', options: LIDS, def: 'crease' }, R('lashes', 'Lashes', 0, 1, 0.6), { key: 'browStyle', label: 'Brow shape', type: 'choice', options: BROW_STYLES, def: 'natural' }, R('browThick', 'Brow thickness'), R('browArch', 'Brow arch')] },
  { group: 'Nose & mouth', fields: [R('noseWidth', 'Nose width'), R('noseLength', 'Nose length'), R('noseBridge', 'Nose bridge'), R('lipFull', 'Lip fullness'), R('mouthWidth', 'Mouth width'), R('smile', 'Smile', -1, 1, 0.3), { key: 'lipColor', label: 'Lip colour', type: 'color', palette: LIPS, def: '#b5655d' }, R('earSize', 'Ear size')] },
  { group: 'Body', fields: [R('height', 'Height'), R('legLength', 'Leg length'), R('shoulders', 'Shoulders'), R('bust', 'Bust / chest'), R('waist', 'Waist'), R('hips', 'Hips'), R('build', 'Build'), R('muscle', 'Muscle')] }
];
const FIELDS = Object.fromEntries(SCHEMA.flatMap(g => g.fields).map(f => [f.key, f]));
const DEFAULT = Object.fromEntries(Object.values(FIELDS).map(f => [f.key, f.def]));

// Starting looks: varied combinations, each fully editable. Names only — no labels about origin.
const P = (name, o) => ({ name, look: Object.assign({}, DEFAULT, o) });
const PRESETS = [
  P('Noa', { skin: '#c68762', hairStyle: 'bob', shadowAmount: 0.3, liner: 'thin', nailColor: '#d4506b', hairColor: '#2b1d16', eyeColor: '#4a2e1c', bust: 0.2, waist: -0.2, hips: 0.2 }),
  P('Amara', { skin: '#4a2b1d', hairStyle: 'afro', shadowColor: '#c9a24a', shadowAmount: 0.45, glow: 0.6, nailColor: '#c9a24a', nailFinish: 'chrome', hairColor: '#0e0b0b', eyeColor: '#2a1a12', lipFull: 0.7, noseWidth: 0.5, cheeks: 0.5, lipColor: '#7a4a45', bust: 0.3, hips: 0.5, waist: -0.3, eyeSize: 0.2 }),
  P('Mei', { skin: '#f3d0b9', hairStyle: 'curtain', shadowColor: '#d98a8a', shadowAmount: 0.4, lipFinish: 'gloss', lipIntensity: 0.6, highlights: 'none', hairColor: '#0e0b0b', eyeColor: '#2a1a12', lid: 'mono', eyeTilt: 0.4, eyeOpen: -0.3, noseBridge: -0.5, faceWidth: 0.1, jaw: -0.3, height: -0.4, bust: 0, lipColor: '#c97b74' }),
  P('Priya', { skin: '#9e6343', hairStyle: 'waves', liner: 'wing', shadowColor: '#c9a24a', shadowAmount: 0.5, nailColor: '#9b2d3c', nailLength: 0.6, nailShape: 'almond', highlights: 'balayage', highlightColor: '#6b4630', hairColor: '#0e0b0b', eyeColor: '#2a1a12', eyeSize: 0.4, browThick: 0.6, browArch: 0.4, noseLength: 0.3, lipColor: '#8b3a3f', bust: 0.4, hips: 0.4 }),
  P('Lucía', { skin: '#d49a74', hairStyle: 'curls', glow: 0.5, blushColor: '#e89a8c', hairColor: '#4a3123', eyeColor: '#6b4a2b', freckles: 0.4, lipFull: 0.4, smile: 0.6, hips: 0.6, waist: -0.4, bust: 0.5 }),
  P('Kai', { skin: '#b37552', hairStyle: 'buzz', hairColor: '#0e0b0b', facialHair: 'stubble', eyeColor: '#4a2e1c', jaw: 0.7, chin: -0.2, browThick: 0.7, browArch: -0.5, lashes: 0.1, bust: -1, waist: 0.4, hips: -0.6, shoulders: 0.8, muscle: 0.6, height: 0.5, lipFull: -0.3, blush: 0.05, lipColor: '#7a4a45' }),
  P('Sione', { skin: '#875237', hairStyle: 'ponytail', hairColor: '#0e0b0b', facialHair: 'beard', jaw: 0.8, faceWidth: 0.4, noseWidth: 0.6, build: 0.7, muscle: 0.5, shoulders: 1, bust: -1, hips: -0.4, waist: 0.6, height: 0.7, lashes: 0.1, blush: 0, lipColor: '#7a4a45', browThick: 0.8, browArch: -0.4 }),
  P('Elin', { skin: '#fbe3d3', hairStyle: 'pixie', browStyle: 'feathered', hairColor: '#efe0b8', eyeColor: '#4f7fa6', freckles: 0.7, faceLength: 0.3, chin: 0.4, lipColor: '#e09a8c', height: 0.3, bust: -0.2, legLength: 0.4, blush: 0.5 }),
  P('Theo', { skin: '#e0ab88', hairStyle: 'curls', hairColor: '#a8552e', facialHair: 'mustache', eyeColor: '#5f7a4a', bust: -1, shoulders: 0.5, waist: 0.3, hips: -0.4, jaw: 0.5, lashes: 0.15, browThick: 0.4, blush: 0.1, freckles: 0.5, height: 0.2, lipColor: '#c97b74' }),
  P('Rosa', { skin: '#71432c', hairStyle: 'locs', lipFinish: 'gloss', lipIntensity: 0.7, mark: 'cheek', hairColor: '#2b1d16', eyeColor: '#2a1a12', build: 0.6, bust: 0.7, hips: 0.8, cheeks: 0.6, smile: 0.8, height: -0.5, lipColor: '#a8504e', eyeSize: 0.2 })
];

function sanitize(raw) {
  const out = {};
  for (const f of Object.values(FIELDS)) {
    const v = raw && raw[f.key];
    if (f.type === 'range') out[f.key] = Number.isFinite(v) ? Math.max(f.min, Math.min(f.max, v)) : f.def;
    else if (f.type === 'color') out[f.key] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : f.def;
    else out[f.key] = f.options.some(o => o[0] === v) ? v : f.def;
  }
  return out;
}

const g = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));
/** Slider values → concrete body dimensions used by the rig AND every garment. */
function deriveBody(a) {
  const B = FV.SPEC, W = 1 + 0.12 * a.build;
  const torsoProfile = B.torsoProfile.map(([r, y]) => {
    let f = W * (1 + 0.05 * a.muscle * g(y, 0.4, 0.08));
    f *= 1 + 0.13 * a.waist * g(y, 0.18, 0.07);
    f *= 1 + 0.12 * a.hips * g(y, -0.03, 0.08);
    f *= 1 + 0.08 * a.shoulders * g(y, 0.44, 0.05);
    return [r * f, y];
  });
  const limbK = 1 + 0.13 * a.build;
  const arm = Object.assign({}, B.arm);
  for (const k of ['upperR', 'upperR2', 'foreR', 'foreR2']) arm[k] = B.arm[k] * limbK * (1 + 0.14 * a.muscle * (k.startsWith('upper') ? 1 : 0.6));
  const leg = Object.assign({}, B.leg);
  const legK = 1 + 0.07 * a.legLength;
  leg.upperLen = B.leg.upperLen * legK; leg.lowerLen = B.leg.lowerLen * legK;
  for (const k of ['upperR', 'upperR2', 'lowerR', 'lowerR2']) leg[k] = B.leg[k] * limbK * (1 + 0.08 * a.muscle) * (k.startsWith('upper') ? 1 + 0.06 * a.hips : 1);
  leg.x = B.leg.x * (1 + 0.07 * a.hips + 0.04 * a.build);
  const hr = B.head.r * (1 + 0.07 * a.headSize);
  const head = { r: hr, scale: [B.head.scale[0] * (1 + 0.08 * a.faceWidth), B.head.scale[1] * (1 + 0.07 * a.faceLength), B.head.scale[2]], centerY: B.head.centerY * (hr / B.head.r), k: B.head.k };
  const face = Object.assign({}, B.face, {
    eyeX: 0.0445 * (1 + 0.1 * a.eyeSpacing) * (hr / B.head.r), eyeY: -0.006, eyeZ: 0, noseY: -0.04 - 0.005 * a.noseLength,
    mouthY: -0.07 - 0.004 * a.faceLength, mouthW: 0.046 * (1 + 0.2 * a.mouthWidth), earX: B.face.earX * (hr / B.head.r) * (1 + 0.08 * a.faceWidth)
  });
  return Object.assign({}, B, {
    torsoProfile, arm, leg, head, face,
    hipHeight: 0.04 + 0.045 + leg.upperLen + leg.lowerLen,
    shoulder: { x: B.shoulder.x * (1 + 0.1 * a.shoulders + 0.05 * a.build), y: B.shoulder.y, r: B.shoulder.r * limbK * (1 + 0.1 * a.muscle) },
    neck: Object.assign({}, B.neck, { r: B.neck.r * (1 + 0.1 * a.build + 0.08 * a.muscle) }),
    bust: 0.042 * Math.max(0, (a.bust + 1) / 2) ** 1.2, butt: 0.025 * (1 + 0.6 * a.hips) * (1 + 0.3 * a.build),
    // garment lengths are authored for the reference limbs (0.835 m leg, 0.53 m arm)
    legK: (leg.upperLen + leg.lowerLen) / 0.835, armK: (arm.upperLen + arm.foreLen) / 0.53,
    scale: 1 + 0.06 * a.height,
    look: a
  });
}

/** Bust/seat shaping applied to torso and to every torso garment (off>0 drapes smoother). */
function torsoBump(x, y, z, off) {
  const b = FV.body, ax = Math.abs(x), drape = off > 0;
  if (z > 0 && b.bust > 0.0005) {
    const gy = y < 0.355 && drape ? g(y, 0.355, 0.11) : g(y, 0.355, 0.05);
    const gx = drape ? Math.max(g(ax, 0.065, 0.075), ax < 0.065 ? 1 : 0) : g(ax, 0.065, 0.05);
    return b.bust * gy * gx;
  }
  if (z < 0) return -b.butt * (y < -0.03 && drape ? g(y, -0.03, 0.12) : g(y, -0.03, 0.06)) * (drape ? Math.max(g(ax, 0.065, 0.08), ax < 0.065 ? 1 : 0) : g(ax, 0.065, 0.06));
  return 0;
}
function applyTorsoBump(geo, off, depth) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (Math.abs(z) < 1e-5) continue; p.setZ(i, z + torsoBump(p.getX(i), p.getY(i), z, off) / depth); }
  geo.computeVertexNormals();
}

Object.assign(FV, { APPEARANCE: { SCHEMA, FIELDS, DEFAULT, PRESETS, sanitize, deriveBody, HAIR_STYLES }, applyTorsoBump, torsoBump });
FV.body = deriveBody(DEFAULT);
