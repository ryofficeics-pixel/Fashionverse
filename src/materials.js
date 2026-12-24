/* FASHIONVERSE — material library. One entry per real-world fabric/finish; garments reference
 * materials by key. Normal maps: CC0 ambientCG (assets/LICENSES.md). Patterns and lace/sequin/
 * tweed maps are generated on canvas at runtime (original, no files). docs/MATERIAL_LIBRARY.md */
import * as THREE from 'three';

const T = THREE;
// normal: which tiling normal map; nScale: strength; rep: UV repeat (lathe/cylinder UVs span a garment)
const MATERIALS = {
  cotton:   { label: 'Cotton',   rough: 0.82, sheen: 0.25, normal: 'weave', nScale: 0.35, rep: 10 },
  denim:    { label: 'Denim',    rough: 0.88, sheen: 0.2, normal: 'twill', nScale: 0.7, rep: 12, map: 'denim' },
  satin:    { label: 'Satin',    rough: 0.26, sheen: 1, sheenRough: 0.22, clearcoat: 0.3, ccRough: 0.25, aniso: 0.7, spec: 1 },
  silk:     { label: 'Silk',     rough: 0.36, sheen: 0.9, sheenRough: 0.35, aniso: 0.4, spec: 0.8 },
  leather:  { label: 'Leather',  rough: 0.45, clearcoat: 0.35, ccRough: 0.45, normal: 'leather', nScale: 0.45, rep: 6 },
  patent:   { label: 'Patent',   rough: 0.12, clearcoat: 1, ccRough: 0.04, spec: 1 },
  suede:    { label: 'Suede',    rough: 1, sheen: 0.9, sheenRough: 0.75, normal: 'leather', nScale: 0.12, rep: 8 },
  wool:     { label: 'Wool',     rough: 0.95, sheen: 0.45, sheenRough: 0.6, normal: 'weave', nScale: 0.55, rep: 8 },
  tweed:    { label: 'Tweed',    rough: 0.95, sheen: 0.3, normal: 'weave', nScale: 0.9, rep: 6, map: 'tweed' },
  knit:     { label: 'Knit',     rough: 0.95, sheen: 0.4, sheenRough: 0.7, normal: 'knit', nScale: 0.9, rep: 9 },
  rib:      { label: 'Rib knit', rough: 0.92, sheen: 0.3, normal: 'rib', nScale: 0.8, rep: 8 },
  lace:     { label: 'Lace',     rough: 0.7, sheen: 0.4, alpha: 'lace', rep: 8 },
  velvet:   { label: 'Velvet',   rough: 0.9, sheen: 1, sheenRough: 0.5, sheenLift: 0.55 },
  metallic: { label: 'Lamé',     rough: 0.32, metal: 0.85, normal: 'weave', nScale: 0.25, rep: 10 },
  sequin:   { label: 'Sequin',   rough: 0.22, metal: 0.9, normal: 'sequin', nScale: 1, rep: 14 },
  sheer:    { label: 'Chiffon',  rough: 0.55, sheen: 0.6, opacity: 0.5 },
  tulle:    { label: 'Tulle',    rough: 0.7, sheen: 0.5, opacity: 0.35 },
  fur:      { label: 'Faux fur', rough: 1, sheen: 1, sheenRough: 0.95, sheenLift: 0.4, normal: 'knit', nScale: 0.4, rep: 5 },
  straw:    { label: 'Straw',    rough: 0.9, normal: 'weave', nScale: 1, rep: 6, map: 'straw' },
  nylon:    { label: 'Nylon',    rough: 0.4, sheen: 0.5, clearcoat: 0.25, ccRough: 0.4 },
  matte:    { label: 'Matte',    rough: 0.7 },
  rubber:   { label: 'Rubber',   rough: 0.75 },
  plastic:  { label: 'Acetate',  rough: 0.25, clearcoat: 0.6, ccRough: 0.15 },
  gold:     { label: 'Gold',     rough: 0.2, metal: 1, hardware: true },
  silver:   { label: 'Silver',   rough: 0.18, metal: 1, hardware: true },
  pearl:    { label: 'Pearl',    rough: 0.25, sheen: 1, sheenRough: 0.3, irid: 0.7, clearcoat: 0.6, ccRough: 0.1, hardware: true },
  gem:      { label: 'Crystal',  rough: 0.03, clearcoat: 1, ccRough: 0.02, spec: 1, irid: 0.3, hardware: true }
};

const PATTERNS = [['solid', 'Solid'], ['stripe', 'Breton stripe'], ['pinstripe', 'Pinstripe'], ['gingham', 'Gingham'], ['tartan', 'Tartan'],
  ['polka', 'Polka dot'], ['floral', 'Floral'], ['houndstooth', 'Houndstooth'], ['leopard', 'Leopard'], ['argyle', 'Argyle'],
  ['hearts', 'Hearts'], ['stars', 'Stars'], ['chevron', 'Chevron'], ['tortoise', 'Tortoiseshell'], ['camo', 'Camo'], ['colorblock', 'Colour block']];
const PATTERN_LABEL = Object.fromEntries(PATTERNS);

// ---------- textures ----------
const texLoader = new T.TextureLoader();
const normals = {};
function normalTex(kind) {
  if (normals[kind]) return normals[kind];
  let t;
  if (kind === 'sequin') t = canvasTex(128, (g, s) => { // hex-packed discs, encoded as tangent normals
    g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < s + 8; y += 8) for (let x = (y / 8) % 2 * 4; x < s + 8; x += 8) {
      const gr = g.createRadialGradient(x - 1, y - 1, 0, x, y, 4);
      gr.addColorStop(0, 'rgb(150,150,250)'); gr.addColorStop(0.8, 'rgb(118,108,245)'); gr.addColorStop(1, 'rgb(100,100,235)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 3.8, 0, 7); g.fill();
    }
  }, false);
  else {
    t = texLoader.load(`assets/textures/n_${kind}.jpg`, tex => { for (const [k, c] of reps) if (k.startsWith(tex.uuid)) c.needsUpdate = true; });
    t.colorSpace = T.NoColorSpace;
  }
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return (normals[kind] = t);
}

function canvasTex(size, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const reps = new Map();
/** Same image, different tiling: clones share the GPU upload (Texture.source). */
function repeated(tex, n) {
  const k = tex.uuid + '|' + n;
  if (!reps.has(k)) { const t = tex.clone(); if (!(t.image && (t.image.width || t.image.naturalWidth))) t.version = 0; // image still loading: the load callback flags it
    t.repeat.set(n, n); reps.set(k, t); }
  return reps.get(k);
}
const alphas = {};
function laceAlpha() {
  return alphas.lace || (alphas.lace = canvasTex(256, (g, s) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    g.lineWidth = 3; // net
    for (let i = -s; i < s * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); g.beginPath(); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke(); }
    for (const [cx, cy] of [[64, 64], [192, 192], [192, 64], [64, 192], [0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) { // motifs
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.ellipse(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 11, 6, a, 0, 7); g.fill(); }
      g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
    }
  }, false));
}

const maps = {};
/** Colour maps: fabric-specific surface (denim/tweed/straw) and printed patterns. */
function colorMap(kind, base, accent) {
  const key = `${kind}|${base}|${accent}`;
  if (maps[key]) return maps[key];
  const B = base, A = accent;
  seed = 7;
  const t = canvasTex(256, (g, s) => {
    g.fillStyle = B; g.fillRect(0, 0, s, s);
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    switch (kind) {
      case 'denim': g.globalAlpha = 0.18; for (let i = -s; i < s * 2; i += 3) { g.strokeStyle = i % 2 ? '#ffffff' : '#000000'; g.lineWidth = 1; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); }
        g.globalAlpha = 0.12; for (let n = 0; n < 2500; n++) rect(rnd() * s, rnd() * s, 2, 1, '#ffffff'); break;
      case 'tweed': for (let n = 0; n < 5000; n++) { g.globalAlpha = 0.35; rect(rnd() * s, rnd() * s, 3, 1, ['#ffffff', '#000000', A][n % 3]); } break;
      case 'straw': for (let y = 0; y < s; y += 8) for (let x = 0; x < s; x += 16) { g.globalAlpha = 0.25; rect(x + (y / 8 % 2) * 8, y, 8, 7, '#000000'); } break;
      case 'stripe': for (let y = 0; y < s; y += 32) rect(0, y, s, 13, A); break;
      case 'pinstripe': for (let x = 0; x < s; x += 21.33) rect(x, 0, 1.5, s, A); break;
      case 'gingham': g.globalAlpha = 0.55; for (let x = 0; x < s; x += 32) rect(x, 0, 16, s, A); for (let y = 0; y < s; y += 32) rect(0, y, s, 16, A); break;
      case 'tartan':
        g.globalAlpha = 0.5; for (let x = 0; x < s; x += 64) { rect(x, 0, 24, s, A); rect(0, x, s, 24, A); }
        g.globalAlpha = 0.6; for (let x = 40; x < s; x += 64) { rect(x, 0, 3, s, '#f4e9c8'); rect(0, x, s, 3, '#f4e9c8'); }
        g.globalAlpha = 0.25; for (let x = 0; x < s; x += 64) { rect(x + 8, 0, 8, s, '#000'); rect(0, x + 8, s, 8, '#000'); } break;
      case 'polka': g.fillStyle = A; for (let y = 0; y < s; y += 32) for (let x = (y / 32 % 2) * 16; x < s + 16; x += 32) { g.beginPath(); g.arc(x, y + 16, 6.5, 0, 7); g.fill(); } break;
      case 'floral': for (let n = 0; n < 14; n++) {
        const x = (n * 73) % s, y = (n * 131) % s, r = 9 + (n % 3) * 3, c = [A, '#f3b6c2', '#f7e08a', '#ffffff'][n % 4];
        for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
          g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k * 1.2566 + n; g.beginPath(); g.ellipse(x + ox + Math.cos(a) * r * 0.7, y + oy + Math.sin(a) * r * 0.7, r * 0.55, r * 0.35, a, 0, 7); g.fill(); }
          g.fillStyle = '#e9b949'; g.beginPath(); g.arc(x + ox, y + oy, r * 0.28, 0, 7); g.fill();
          g.fillStyle = '#5b8a5a'; g.beginPath(); g.ellipse(x + ox + r * 1.1, y + oy + r * 0.6, r * 0.5, r * 0.2, 0.6, 0, 7); g.fill();
        } } break;
      case 'houndstooth': g.fillStyle = A; for (let y = 0; y < s; y += 32) for (let x = 0; x < s; x += 32) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y); g.lineTo(x + 32, y + 16); g.lineTo(x + 32, y + 32); g.lineTo(x + 16, y + 16); g.lineTo(x + 8, y + 24); g.lineTo(x, y + 16); g.closePath(); g.fill(); } break;
      case 'leopard': for (let n = 0; n < 60; n++) {
        const x = rnd() * s, y = rnd() * s, r = 6 + rnd() * 6;
        for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
          g.fillStyle = shadeHex(B, 0.78); g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.8, rnd() * 3, 0, 7); g.fill();
          g.strokeStyle = A; g.lineWidth = 3; g.beginPath(); g.arc(x + ox, y + oy, r, 0.3, 2.2); g.stroke(); g.beginPath(); g.arc(x + ox, y + oy, r, 3.4, 5.4); g.stroke();
        } } break;
      case 'argyle': for (let y = 0; y < s; y += 64) for (let x = 0; x < s; x += 64) { g.fillStyle = (x + y) % 128 ? A : shadeHex(B, 0.8); g.beginPath(); g.moveTo(x + 32, y); g.lineTo(x + 64, y + 32); g.lineTo(x + 32, y + 64); g.lineTo(x, y + 32); g.closePath(); g.fill(); }
        g.strokeStyle = '#ffffff'; g.globalAlpha = 0.6; g.lineWidth = 1.5; for (let i = -s; i < s * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); g.beginPath(); g.moveTo(i, s); g.lineTo(i + s, 0); g.stroke(); } break;
      case 'hearts': g.fillStyle = A; for (let y = 0; y < s; y += 42.67) for (let x = ((y / 42.67) % 2) * 21.33; x < s + 21; x += 42.67) heart(g, x, y + 20, 8); break;
      case 'stars': g.fillStyle = A; for (let y = 0; y < s; y += 42.67) for (let x = ((y / 42.67) % 2) * 21.33; x < s + 21; x += 42.67) star(g, x, y + 20, 9); break;
      case 'chevron': g.strokeStyle = A; g.lineWidth = 9; for (let y = -32; y < s + 32; y += 32) { g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + ((x / 32) % 2 ? 16 : 0)); g.stroke(); } break;
      case 'tortoise': for (let n = 0; n < 90; n++) { const x = rnd() * s, y = rnd() * s; g.globalAlpha = 0.5; g.fillStyle = [A, '#2a1408', '#c58a3a'][n % 3]; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + ox, y + oy, 8 + rnd() * 14, 5 + rnd() * 8, rnd() * 3, 0, 7); g.fill(); } } break;
      case 'camo': for (let n = 0; n < 50; n++) { const x = rnd() * s, y = rnd() * s; g.fillStyle = [A, shadeHex(B, 0.7), shadeHex(A, 1.3)][n % 3]; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { g.beginPath(); g.ellipse(x + ox, y + oy, 14 + rnd() * 18, 8 + rnd() * 10, rnd() * 3, 0, 7); g.fill(); } } break;
      case 'colorblock': rect(0, s / 2, s, s / 2, A); break;
    }
    g.globalAlpha = 1;
  });
  return (maps[key] = t);
}
function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r); g.fill(); }
function star(g, x, y, r) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
function shadeHex(h, k) { return '#' + new T.Color(h).multiplyScalar(k).getHexString(); }
/** Readable contrast colour for a pattern accent. */
function accentFor(hex) { const c = new T.Color(hex); const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; return l > 0.35 ? '#1d1a1f' : '#f4f1ea'; }

// ---------- materials ----------
const cache = new Map();
/** Fabric/finish material. pattern: key from PATTERNS ('solid' default). double: render both faces. */
function fabric(key, color, pattern = 'solid', double = false) {
  const k = `${key}|${color}|${pattern}|${double ? 2 : 1}`;
  if (cache.has(k)) return cache.get(k);
  const d = MATERIALS[key] || MATERIALS.matte;
  const base = new T.Color(color);
  const o = { color: base, roughness: d.rough, metalness: d.metal || 0, side: double || d.opacity || d.alpha ? T.DoubleSide : T.FrontSide };
  const patterned = pattern && pattern !== 'solid';
  if (patterned || d.map) { o.map = colorMap(patterned ? pattern : d.map, color, accentFor(color)); o.map.repeat.set(4, 4); o.color = new T.Color('#ffffff'); }
  if (d.normal) { o.normalMap = repeated(normalTex(d.normal), d.rep || 8); o.normalScale = new T.Vector2(d.nScale * 1.5, d.nScale * 1.5); }
  if (d.alpha) { o.alphaMap = repeated(laceAlpha(), d.rep); o.alphaTest = 0.5; }
  if (d.opacity) { o.transparent = true; o.opacity = d.opacity; o.depthWrite = false; }
  if (d.sheen) { o.sheen = d.sheen; o.sheenRoughness = d.sheenRough || 0.5; o.sheenColor = base.clone().lerp(new T.Color('#ffffff'), d.sheenLift || 0.3); }
  if (d.clearcoat) { o.clearcoat = d.clearcoat; o.clearcoatRoughness = d.ccRough || 0.3; }
  if (d.aniso) { o.anisotropy = d.aniso; o.anisotropyRotation = Math.PI / 2; }
  if (d.irid) { o.iridescence = d.irid; o.iridescenceIOR = 1.6; }
  if (d.spec !== undefined) o.specularIntensity = d.spec;
  const physical = d.sheen || d.clearcoat || d.aniso || d.irid || d.spec !== undefined;
  const m = physical ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o);
  cache.set(k, m);
  return m;
}

/** Fixed-colour helper for hardware / trims (no pattern). */
const hardware = (key, color) => fabric(key, color || (key === 'silver' ? '#d9dde3' : key === 'gold' ? '#d9b25e' : key === 'pearl' ? '#f4efe6' : '#ffffff'));

FV.MATERIALS = MATERIALS;
const swatches = {};
/** Small data-URL swatch of a pattern in a colour, for UI chips (drawn from the same canvas texture the 3D uses). */
function swatchURL(pattern, color) {
  const k = pattern + color; if (swatches[k]) return swatches[k];
  if (pattern === 'solid') return (swatches[k] = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${color}"/></svg>`));
  const src = colorMap(pattern, color, accentFor(color)).image, c = document.createElement('canvas'); c.width = c.height = 48;
  c.getContext('2d').drawImage(src, 0, 0, 96, 96, 0, 0, 48, 48);
  return (swatches[k] = c.toDataURL());
}
FV.Materials = { MATERIALS, PATTERNS, PATTERN_LABEL, swatchURL, fabric, hardware, accentFor, colorMap, stats: () => ({ materials: cache.size, maps: Object.keys(maps).length }) };
