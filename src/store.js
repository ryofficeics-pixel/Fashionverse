/* FASHIONVERSE — game state, rules, persistence. No rendering code. */
const KEY = 'fashionverse.save.v3';
const LEGACY_KEYS = ['fashionverse.save.v2'];
const NPC_COOLDOWN = 120000;
let uidSeq = 1;
const newUid = () => 'f' + Date.now().toString(36) + (uidSeq++);
const VERSION = 3;
const LIST_MAX = 24;
const MAX_OUTFITS = 12;
const NAME_MAX = 24;
const START_COINS = 150;
const CHALLENGE_MIN = 40;

function defaultState() {
  const owned = FV.ITEMS.filter(i => i.starter).map(i => i.id);
  const equipped = {};
  for (const id of owned) {
    const it = FV.itemById(id);
    equipped[it.slot] = entryFor(it);
  }
  return {
    version: VERSION, coins: START_COINS, owned, equipped, outfits: [], favorites: [], recent: [], challengeIndex: 0, stats: { coinsCollected: 0, purchases: 0 },
    appearance: FV.APPEARANCE.sanitize(FV.APPEARANCE.PRESETS[0].look), created: false, npc: {},
    loft: { wall: FV.Decor.WALLS[0], floor: FV.Decor.FLOORS[0], items: [
      { uid: 'f1', id: 'bed', color: null, placed: true, x: -2.6, z: -2.2, rot: 0 },
      { uid: 'f2', id: 'rug_round', color: null, placed: true, x: 0.5, z: 0.2, rot: 0 },
      { uid: 'f3', id: 'plant', color: null, placed: true, x: 3.4, z: -2.9, rot: 0 },
      { uid: 'f4', id: 'lamp', color: null, placed: true, x: -1.3, z: -3.0, rot: 0 }] }
  };
}

// Defensive validation: anything malformed is dropped, never trusted.
function validEntry(slot, e) {
  if (!e || typeof e !== 'object') return null;
  const it = FV.itemById(e.id);
  if (!it || it.slot !== slot) return null;
  return {
    id: it.id,
    color: typeof e.color === 'string' && /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : it.colorways[0],
    material: it.materials.includes(e.material) ? e.material : it.materials[0],
    pattern: it.patterns.includes(e.pattern) ? e.pattern : it.patterns[0]
  };
}
const entryFor = (it, o = {}) => ({ id: it.id, color: o.color || it.colorways[0], material: o.material || it.materials[0], pattern: o.pattern || it.patterns[0] });
const idList = (a, max = LIST_MAX) => Array.isArray(a) ? [...new Set(a.filter(id => FV.itemById(id)))].slice(0, max) : [];

/** v2 → v3: scarves moved from the 'neck' slot to their own 'scarf' slot; patterns, favourites and recents added. */
function migrateEquip(eq) {
  if (!eq || typeof eq !== 'object') return eq;
  const out = Object.assign({}, eq);
  for (const [slot, e] of Object.entries(eq)) {
    const it = e && FV.itemById(e.id);
    if (it && it.slot !== slot && !out[it.slot]) { out[it.slot] = e; delete out[slot]; }
  }
  return out;
}
function migrate(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  if (raw.version === 2) {
    raw = Object.assign({}, raw, { version: 3, favorites: [], recent: [] });
    raw.equipped = migrateEquip(raw.equipped);
    if (Array.isArray(raw.outfits)) raw.outfits = raw.outfits.map(o => o && Object.assign({}, o, { items: migrateEquip(o.items) }));
  }
  return raw;
}
function sanitizeEquip(eq, owned) {
  const out = {};
  if (eq && typeof eq === 'object') {
    for (const slot of Object.keys(FV.SLOT_LABEL)) {
      const v = validEntry(slot, eq[slot]);
      if (v && (!owned || owned.includes(v.id))) out[slot] = v;
    }
  }
  for (const [slot, ban] of Object.entries(FV.CONFLICTS)) if (out[slot] && slot === 'dress') ban.forEach(s => delete out[s]);
  return out;
}
function sanitize(raw) {
  const d = defaultState();
  raw = migrate(raw);
  if (!raw || typeof raw !== 'object' || raw.version !== VERSION) return d;
  const owned = Array.isArray(raw.owned) ? [...new Set(raw.owned.filter(id => FV.itemById(id)))] : d.owned;
  for (const id of d.owned) if (!owned.includes(id)) owned.push(id);
  const outfits = Array.isArray(raw.outfits) ? raw.outfits.slice(0, MAX_OUTFITS).filter(o => o && typeof o.name === 'string').map(o => ({
    name: o.name.slice(0, NAME_MAX), items: sanitizeEquip(o.items, owned), savedAt: Number(o.savedAt) || Date.now()
  })) : [];
  return {
    version: VERSION,
    coins: Number.isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : d.coins,
    owned,
    equipped: sanitizeEquip(raw.equipped, owned),
    outfits,
    favorites: idList(raw.favorites, 400),
    recent: idList(raw.recent),
    challengeIndex: Number.isInteger(raw.challengeIndex) ? raw.challengeIndex % FV.THEMES.length : 0,
    stats: Object.assign({ coinsCollected: 0, purchases: 0 }, raw.stats && typeof raw.stats === 'object' ? raw.stats : {}),
    appearance: FV.APPEARANCE.sanitize(raw.appearance || d.appearance),
    created: raw.created === true,
    npc: raw.npc && typeof raw.npc === 'object' ? Object.fromEntries(Object.entries(raw.npc).filter(([, v]) => Number.isFinite(v))) : {},
    loft: sanitizeLoft(raw.loft, d.loft)
  };
}

function sanitizeLoft(l, d) {
  if (!l || typeof l !== 'object' || !Array.isArray(l.items)) return d;
  const items = l.items.filter(i => i && FV.Decor.byId(i.id) && typeof i.uid === 'string').slice(0, 60).map(i => {
    const def = FV.Decor.byId(i.id);
    return { uid: i.uid.slice(0, 32), id: i.id, color: def.colors.includes(i.color) ? i.color : null, placed: !!i.placed,
      x: Number.isFinite(i.x) ? i.x : 0, z: Number.isFinite(i.z) ? i.z : 0, rot: Number.isInteger(i.rot) ? ((i.rot % 4) + 4) % 4 : 0 };
  });
  return { wall: FV.Decor.WALLS.includes(l.wall) ? l.wall : d.wall, floor: FV.Decor.FLOORS.includes(l.floor) ? l.floor : d.floor, items };
}

function load() {
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw) for (const k of LEGACY_KEYS) { raw = localStorage.getItem(k); if (raw) break; } // legacy save kept untouched as a backup
    return sanitize(JSON.parse(raw));
  } catch (e) { return defaultState(); }
}

const listeners = new Set();
let state = load();
let preview = {}; // transient try-on entries by slot (boutique fitting room); never touches inventory

function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked: keep playing */ } }
function emit(reason) { save(); listeners.forEach(fn => fn(reason)); }

function applyEquip(eq, slot, entry) {
  (FV.CONFLICTS[slot] || []).forEach(s => delete eq[s]);
  eq[slot] = entry;
}

const Store = {
  get state() { return state; },
  get preview() { return preview; },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  owns: id => state.owned.includes(id),

  /** Equipped items merged with any try-on preview — what the character should wear. */
  worn() {
    const eq = Object.assign({}, state.equipped);
    for (const [slot, e] of Object.entries(preview)) applyEquip(eq, slot, e);
    return eq;
  },

  toggleEquip(id) {
    const it = FV.itemById(id);
    if (!it || !Store.owns(id)) return false;
    const cur = state.equipped[it.slot];
    if (cur && cur.id === id) delete state.equipped[it.slot];
    else applyEquip(state.equipped, it.slot, entryFor(it));
    emit('equip');
    return true;
  },
  unequip(slot) { if (state.equipped[slot]) { delete state.equipped[slot]; emit('equip'); } },
  setColor(slot, color) {
    const e = state.equipped[slot]; if (!e) return;
    if (!FV.itemById(e.id).colorways.includes(color)) return;
    e.color = color; emit('style');
  },
  setMaterial(slot, mat) {
    const e = state.equipped[slot]; if (!e) return;
    if (!FV.itemById(e.id).materials.includes(mat)) return;
    e.material = mat; emit('style');
  },
  setPattern(slot, pat) {
    const e = state.equipped[slot]; if (!e) return;
    if (!FV.itemById(e.id).patterns.includes(pat)) return;
    e.pattern = pat; emit('style');
  },
  /** Style a try-on preview without touching inventory or equipped state. */
  stylePreview(slot, patch) {
    const e = preview[slot]; if (!e) return; const it = FV.itemById(e.id);
    if (patch.color && it.colorways.includes(patch.color)) e.color = patch.color;
    if (patch.material && it.materials.includes(patch.material)) e.material = patch.material;
    if (patch.pattern && it.patterns.includes(patch.pattern)) e.pattern = patch.pattern;
    emit('preview');
  },
  trying: id => Object.values(preview).some(e => e.id === id),
  isFav: id => state.favorites.includes(id),
  toggleFav(id) {
    if (!FV.itemById(id)) return;
    const i = state.favorites.indexOf(id);
    if (i >= 0) state.favorites.splice(i, 1); else state.favorites.unshift(id);
    emit('fav');
  },
  viewed(id) {
    if (!FV.itemById(id) || state.recent[0] === id) return;
    state.recent = [id, ...state.recent.filter(x => x !== id)].slice(0, LIST_MAX); save();
  },

  // Boutique
  tryOn(id) {
    const it = FV.itemById(id); if (!it) return;
    if (preview[it.slot] && preview[it.slot].id === id) delete preview[it.slot];
    else { (FV.CONFLICTS[it.slot] || []).forEach(s => delete preview[s]); preview[it.slot] = entryFor(it); Store.viewed(id); }
    emit('preview');
  },
  clearPreview() { if (Object.keys(preview).length) { preview = {}; emit('preview'); } },
  /** Buy every not-yet-owned piece in the fitting room at once (all-or-nothing). */
  buyLook() {
    const ids = Object.values(preview).map(e => e.id).filter(id => !Store.owns(id));
    const total = ids.reduce((s, id) => s + FV.itemById(id).price, 0);
    if (!ids.length) return { ok: false, reason: 'owned' };
    if (state.coins < total) return { ok: false, reason: 'coins', short: total - state.coins };
    state.coins -= total; state.owned.push(...ids); state.stats.purchases += ids.length;
    for (const [slot, e] of Object.entries(preview)) applyEquip(state.equipped, slot, e);
    preview = {}; emit('buy'); return { ok: true, n: ids.length, total };
  },
  buy(id) {
    const it = FV.itemById(id);
    if (!it || Store.owns(id)) return { ok: false, reason: 'owned' };
    if (state.coins < it.price) return { ok: false, reason: 'coins' };
    state.coins -= it.price;
    state.owned.push(id);
    state.stats.purchases++;
    const entry = preview[it.slot] && preview[it.slot].id === id ? preview[it.slot] : entryFor(it);
    delete preview[it.slot];
    applyEquip(state.equipped, it.slot, entry);
    emit('buy');
    return { ok: true };
  },
  addCoins(n, source) {
    state.coins += n;
    if (source === 'pickup') state.stats.coinsCollected += n;
    emit('coins');
  },

  // Outfits
  saveOutfit(name) {
    name = String(name || '').trim().slice(0, NAME_MAX) || `Look ${state.outfits.length + 1}`;
    const existing = state.outfits.findIndex(o => o.name === name);
    const rec = { name, items: JSON.parse(JSON.stringify(state.equipped)), savedAt: Date.now() };
    if (existing >= 0) state.outfits[existing] = rec;
    else if (state.outfits.length >= MAX_OUTFITS) return { ok: false, reason: 'full' };
    else state.outfits.push(rec);
    emit('outfits');
    return { ok: true, name, replaced: existing >= 0 };
  },
  loadOutfit(i) {
    const o = state.outfits[i]; if (!o) return;
    preview = {};
    state.equipped = sanitizeEquip(o.items, state.owned);
    emit('equip');
  },
  /** Wear a whole set (validated against ownership), e.g. reverting to a compared look. */
  wearSet(eq) { preview = {}; state.equipped = sanitizeEquip(eq, state.owned); emit('equip'); },
  deleteOutfit(i) { if (state.outfits[i]) { state.outfits.splice(i, 1); emit('outfits'); } },
  renameOutfit(i, name) {
    const o = state.outfits[i]; name = String(name || '').trim().slice(0, NAME_MAX);
    if (!o || !name || state.outfits.some((x, j) => j !== i && x.name === name)) return false;
    o.name = name; emit('outfits'); return true;
  },
  duplicateOutfit(i) {
    const o = state.outfits[i]; if (!o || state.outfits.length >= MAX_OUTFITS) return false;
    let n = 2, name; do name = (o.name.slice(0, NAME_MAX - 4) + ' ' + n++); while (state.outfits.some(x => x.name === name));
    state.outfits.push({ name, items: JSON.parse(JSON.stringify(o.items)), savedAt: Date.now() }); emit('outfits'); return true;
  },

  // Style challenge
  theme() { return FV.THEMES[state.challengeIndex % FV.THEMES.length]; },
  score(eq) {
    eq = eq || state.equipped;
    const t = Store.theme();
    const entries = Object.entries(eq);
    let tagPts = 0, accessory = false;
    const hits = [];
    for (const [slot, e] of entries) {
      const it = FV.itemById(e.id);
      const m = it.tags.filter(x => t.tags.includes(x)).length;
      if (m) { tagPts += 12; hits.push(it.name); }
      if (!['top', 'bottom', 'dress', 'outer', 'shoes'].includes(slot)) accessory = true;
    }
    tagPts = Math.min(60, tagPts);
    let colorPts = 0;
    if (entries.length) {
      const pal = t.palette.map(hexRgb);
      const avg = entries.reduce((s, [, e]) => {
        const c = hexRgb(e.color);
        return s + Math.min(...pal.map(p => Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2])));
      }, 0) / entries.length;
      colorPts = Math.round(Math.max(0, 30 * (1 - avg / 0.55)));
    }
    const accPts = accessory ? 10 : 0;
    const total = Math.max(0, Math.min(100, tagPts + colorPts + accPts));
    return { total, tagPts, colorPts, accPts, hits, min: CHALLENGE_MIN };
  },
  claimChallenge() {
    const s = Store.score();
    if (s.total < CHALLENGE_MIN) return { ok: false, score: s.total };
    const reward = Math.floor(s.total / 2);
    state.coins += reward;
    state.challengeIndex = (state.challengeIndex + 1) % FV.THEMES.length;
    emit('challenge');
    return { ok: true, reward, score: s.total };
  },

  // Appearance (character creator)
  setLook(patch) { state.appearance = FV.APPEARANCE.sanitize(Object.assign({}, state.appearance, patch)); emit('look'); },
  applyPreset(i) { const p = FV.APPEARANCE.PRESETS[i]; if (p) { state.appearance = FV.APPEARANCE.sanitize(p.look); emit('look'); } },
  randomLook() {
    const look = {};
    for (const f of Object.values(FV.APPEARANCE.FIELDS)) {
      if (f.type === 'range') look[f.key] = Math.round((f.min + Math.random() * (f.max - f.min)) * 0.8 * 100) / 100;
      else if (f.type === 'color') look[f.key] = f.palette[Math.floor(Math.random() * f.palette.length)];
      else look[f.key] = f.options[Math.floor(Math.random() * f.options.length)][0];
    }
    if (Math.random() < 0.6) look.facialHair = 'none';
    state.appearance = FV.APPEARANCE.sanitize(look); emit('look');
  },
  finishCreation() { state.created = true; emit('created'); },

  // Loft
  loftItem: uid => state.loft.items.find(i => i.uid === uid),
  buyFurniture(id) {
    const def = FV.Decor.byId(id); if (!def) return { ok: false };
    if (state.coins < def.price) return { ok: false, reason: 'coins' };
    if (state.loft.items.length >= 60) return { ok: false, reason: 'full' };
    state.coins -= def.price;
    const item = { uid: newUid(), id, color: null, placed: false, x: 0, z: 0, rot: 0 };
    state.loft.items.push(item); emit('loft');
    return { ok: true, uid: item.uid };
  },
  placeItem(uid, x, z) { const i = Store.loftItem(uid); if (!i) return; Object.assign(i, { placed: true, x, z }); emit('loft'); },
  storeItem(uid) { const i = Store.loftItem(uid); if (i && i.placed) { i.placed = false; emit('loft'); } },
  rotateItem(uid) { const i = Store.loftItem(uid); if (i) { i.rot = (i.rot + 1) % 4; emit('loft'); } },
  colorItem(uid, c) { const i = Store.loftItem(uid); if (i && FV.Decor.byId(i.id).colors.includes(c)) { i.color = c; emit('loft'); } },
  setRoom(kind, c) {
    if (kind === 'wall' && FV.Decor.WALLS.includes(c)) state.loft.wall = c;
    else if (kind === 'floor' && FV.Decor.FLOORS.includes(c)) state.loft.floor = c;
    else return;
    emit('loft');
  },

  // NPC style requests
  npcReady(name, now = Date.now()) { return !state.npc[name] || now - state.npc[name] > NPC_COOLDOWN; },
  npcReward(name, amount) {
    if (!Store.npcReady(name)) return false;
    state.npc[name] = Date.now(); state.coins += amount; emit('coins'); return true;
  },

  reset() { state = defaultState(); preview = {}; emit('reset'); },
  _sanitize: sanitize, _migrate: migrate, entryFor, KEY, VERSION, MAX_OUTFITS, NAME_MAX, NPC_COOLDOWN
};

function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

FV.Store = Store;
