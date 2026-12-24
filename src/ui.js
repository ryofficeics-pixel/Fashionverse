/* FASHIONVERSE — DOM UI. All user text goes through textContent. */
const $ = s => document.querySelector(s);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'style') Object.assign(el.style, v);
    else if (k === 'text') el.textContent = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}

const Store = () => FV.Store;
const blankF = () => ({ q: '', cat: 'all', col: '', fam: '', mat: '', only: '', sort: '' });
const ui = { tab: 'wardrobe', wf: blankF(), bf: Object.assign(blankF(), { only: '' }), fitSlot: null, cmpA: null, cmpB: null, renaming: -1, editSlot: null, confirmDel: -1, confirmReset: false, open: { Skin: true }, selUid: null, homeView: 'mine' };
const FACE_GROUPS = ['Skin', 'Hair', 'Makeup', 'Face shape', 'Eyes', 'Nose & mouth'];
let toastTimer;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
}

function swatch(it, color) {
  return h('span', { class: 'sw', style: { background: color || it.colorways[0] }, 'aria-hidden': 'true' }, FV.SLOT_LABEL[it.slot].slice(0, 3).toUpperCase());
}
/** Real rendered thumbnail (falls back to the colour swatch until the render is ready). */
function thumb(it, e) {
  const wrap = h('span', { class: 'th', style: { '--c': (e && e.color) || it.colorways[0] }, 'aria-hidden': 'true' });
  wrap.append(FV.Thumbs ? FV.Thumbs.img(it, e) : swatch(it, e && e.color));
  return wrap;
}
function catChips(key) {
  return h('div', { class: 'chips', role: 'group', 'aria-label': 'Category' }, [{ id: 'all', label: 'All' }, ...FV.CATEGORIES].map(c =>
    h('button', { class: 'chip', 'aria-pressed': String(ui[key] === c.id), 'data-cat': c.id, on: { click: () => { ui[key] = c.id; render(); } } }, c.label)));
}
const inCat = (it, cat) => cat === 'all' || FV.CATEGORIES.find(c => c.id === cat).slots.includes(it.slot);

// ---------- browsing: search + filters shared by Wardrobe and Boutique ----------
const FAMILIES = [['black', 'Black'], ['white', 'White & cream'], ['neutral', 'Neutrals'], ['brown', 'Browns'], ['red', 'Reds'], ['pink', 'Pinks'], ['orange', 'Orange & yellow'],
  ['green', 'Greens'], ['blue', 'Blues'], ['purple', 'Purples'], ['metal', 'Metallics']];
function family(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, sat = d / (1 - Math.abs(2 * l - 1) || 1);
  if (l < 0.16) return 'black';
  if (sat < 0.12) return l > 0.82 ? 'white' : (l > 0.68 && b < r ? 'neutral' : l > 0.55 ? 'metal' : 'neutral');
  let hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hue = (hue * 60 + 360) % 360;
  if (l > 0.82 && sat < 0.5) return 'white';
  if (hue < 15 || hue >= 345) return l > 0.65 ? 'pink' : 'red';
  if (hue < 45) return l < 0.45 || sat < 0.35 ? 'brown' : (l > 0.7 ? 'neutral' : 'orange');
  if (hue < 70) return sat < 0.45 ? (l < 0.6 ? 'brown' : 'neutral') : 'orange';
  if (hue < 170) return 'green';
  if (hue < 255) return 'blue';
  if (hue < 300) return 'purple';
  return l > 0.55 ? 'pink' : 'red';
}
const fams = it => it._fam || (it._fam = new Set(it.colorways.map(family)));
function filterItems(list, f) {
  const q = f.q.trim().toLowerCase();
  return list.filter(it => inCat(it, f.cat)
    && (!q || it.name.toLowerCase().includes(q) || it.tags.some(t => t.includes(q)) || it.col.some(c => c.includes(q)) || it.materials.some(m => m.includes(q)))
    && (!f.col || it.col.includes(f.col)) && (!f.mat || it.materials.includes(f.mat)) && (!f.fam || fams(it).has(f.fam))
    && (f.only !== 'fav' || Store().isFav(it.id)) && (f.only !== 'recent' || Store().state.recent.includes(it.id))
    && (f.only !== 'new' || it.drop === FV.Catalog.NEW_DROP) && (f.only !== 'owned' || Store().owns(it.id)) && (f.only !== 'unowned' || !Store().owns(it.id)));
}
function sortItems(list, f) {
  if (f.only === 'recent') { const r = Store().state.recent; return list.sort((a, b) => r.indexOf(a.id) - r.indexOf(b.id)); }
  if (f.sort === 'price') return list.sort((a, b) => a.price - b.price);
  if (f.sort === 'name') return list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}
const select = (label, val, opts, on) => h('label', { class: 'sel' }, h('span', {}, label),
  (() => { const el = h('select', { 'aria-label': label }, opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l))); el.addEventListener('change', () => on(el.value)); return el; })());
function filterBar(f, opts) {
  const search = h('input', { type: 'search', class: 'search', placeholder: 'Search name, vibe, material…', value: f.q, 'aria-label': 'Search items', 'data-search': opts.id });
  let t; search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { f.q = search.value; render(); const s2 = document.querySelector(`[data-search="${opts.id}"]`); if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); } }, 160); });
  const mats = [...new Set(FV.ITEMS.flatMap(i => i.materials))];
  return h('div', { class: 'filters' }, search,
    h('div', { class: 'chips' }, catChipsFor(f)),
    h('div', { class: 'selrow' },
      select('Collection', f.col, [['', 'All collections'], ...FV.COLLECTIONS.map(c => [c.id, c.name])], v => { f.col = v; render(); }),
      select('Colour', f.fam, [['', 'Any colour'], ...FAMILIES], v => { f.fam = v; render(); }),
      select('Material', f.mat, [['', 'Any material'], ...mats.map(m => [m, FV.MATERIALS[m].label])], v => { f.mat = v; render(); }),
      select('Sort', f.sort, [['', 'Featured'], ['price', 'Price'], ['name', 'Name']], v => { f.sort = v; render(); })),
    h('div', { class: 'chips' }, opts.only.map(([v, l]) => h('button', { class: 'chip sm', 'data-only': v, 'aria-pressed': String(f.only === v), on: { click: () => { f.only = f.only === v ? '' : v; render(); } } }, l)),
      (f.q || f.col || f.fam || f.mat || f.only) ? h('button', { class: 'chip sm ghost', on: { click: () => { Object.assign(f, { q: '', col: '', fam: '', mat: '', only: '' }); render(); } } }, 'Clear') : null));
}
function catChipsFor(f) {
  return [{ id: 'all', label: 'All' }, ...FV.CATEGORIES].map(c => h('button', { class: 'chip', 'aria-pressed': String(f.cat === c.id), 'data-cat': c.id, on: { click: () => { f.cat = c.id; render(); } } }, c.label));
}
const favBtn = it => h('button', { class: 'fav', 'aria-label': (Store().isFav(it.id) ? 'Unfavourite ' : 'Favourite ') + it.name, 'aria-pressed': String(Store().isFav(it.id)), 'data-fav': it.id,
  on: { click: e => { e.stopPropagation(); Store().toggleFav(it.id); } } }, Store().isFav(it.id) ? '♥' : '♡');

/** Colour / material / pattern controls for a worn or previewed entry. */
function styler(it, e, set) {
  return [h('h3', {}, 'Colour'),
    h('div', { class: 'row' }, it.colorways.map(c => h('button', { class: 'dot', 'aria-label': 'Colour ' + c, 'data-color': c, 'aria-pressed': String(e.color === c), style: { background: c }, on: { click: () => set({ color: c }) } }))),
    h('h3', {}, 'Material'),
    h('div', { class: 'row' }, it.materials.map(m => h('button', { class: 'chip', 'data-mat': m, 'aria-pressed': String(e.material === m), on: { click: () => set({ material: m }) } }, FV.MATERIALS[m].label))),
    it.patterns.length > 1 ? h('h3', {}, 'Pattern') : null,
    it.patterns.length > 1 ? h('div', { class: 'row' }, it.patterns.map(p => h('button', { class: 'chip pat', 'data-pat': p, 'aria-pressed': String((e.pattern || 'solid') === p), on: { click: () => set({ pattern: p }) } },
      h('i', { style: { backgroundImage: `url(${FV.Materials.swatchURL(p, e.color)})` } }), FV.Materials.PATTERN_LABEL[p]))) : null];
}
const colName = id => (FV.COLLECTIONS.find(c => c.id === id) || {}).name || id;

function wardrobe() {
  const st = Store().state, eq = st.equipped, f = ui.wf;
  if (ui.editSlot && !eq[ui.editSlot]) ui.editSlot = null;
  const items = sortItems(filterItems(FV.ITEMS.filter(it => Store().owns(it.id)), f), f);
  const out = [h('div', { class: 'hrow' }, h('h2', {}, 'Wardrobe'), h('span', { class: 'muted' }, `${st.owned.length} pieces`))];
  if (st.outfits.length) out.push(h('div', { class: 'quick', role: 'group', 'aria-label': 'Quick outfits' }, h('span', { class: 'muted' }, 'Quick looks'),
    st.outfits.map((o, i) => h('button', { class: 'chip sm', 'data-quick': i, on: { click: () => { Store().loadOutfit(i); toast(`Wearing “${o.name}”`); } } }, o.name))));
  out.push(studioControls('wardrobe'));
  out.push(compareBox());
  out.push(filterBar(f, { id: 'w', only: [['fav', '♥ Favourites'], ['recent', 'Recently viewed']] }));
  out.push(items.length ? h('div', { class: 'grid' }, items.map(it => {
    const on = eq[it.slot] && eq[it.slot].id === it.id;
    return h('button', { class: 'card', 'aria-pressed': String(!!on), 'data-item': it.id, title: it.col.map(colName).join(' · '), on: { click: () => {
      Store().toggleEquip(it.id); Store().viewed(it.id);
      ui.editSlot = Store().state.equipped[it.slot] ? it.slot : null;
      render();
    } } }, on ? h('span', { class: 'badge' }, 'WORN') : null, favBtn(it), thumb(it, on ? eq[it.slot] : null), h('span', { class: 'nm' }, it.name), h('span', { class: 'meta' }, FV.SLOT_LABEL[it.slot]));
  })) : h('div', { class: 'empty' }, f.q || f.col || f.fam || f.mat || f.only ? 'No pieces match these filters.' : 'Nothing here yet — visit the Boutique.'));

  const wornSlots = Object.keys(eq);
  out.push(h('h3', {}, 'Wearing'));
  out.push(wornSlots.length ? h('div', { class: 'worn' }, wornSlots.map(s => {
    const it = FV.itemById(eq[s].id);
    return h('button', { 'aria-pressed': String(ui.editSlot === s), 'data-edit': s, on: { click: () => { ui.editSlot = ui.editSlot === s ? null : s; render(); } } }, h('span', { style: { background: eq[s].color } }), it.name);
  })) : h('div', { class: 'empty' }, 'Nothing worn.'));

  if (ui.editSlot) {
    const e = eq[ui.editSlot], it = FV.itemById(e.id), slot = ui.editSlot;
    out.push(h('div', { class: 'editor', id: 'editor' }, h('b', {}, it.name), h('div', { class: 'muted small' }, it.col.map(colName).join(' · ')),
      styler(it, e, p => { if (p.color) Store().setColor(slot, p.color); if (p.material) Store().setMaterial(slot, p.material); if (p.pattern) Store().setPattern(slot, p.pattern); }),
      h('div', { class: 'row', style: { marginTop: '12px' } }, h('button', { class: 'btn ghost sm', on: { click: () => { Store().unequip(slot); } } }, 'Take off'))));
  }
  return out;
}

/** Before/after: freeze the current look (A) and compare it against the live look (B). */
function compareBox() {
  const snap = () => FV.App.snapshot && FV.App.snapshot('outfit');
  if (!ui.cmpA) return h('div', { class: 'cmp' }, h('button', { class: 'btn ghost sm', id: 'cmpA', on: { click: async () => { ui.cmpA = { url: await snap(), eq: JSON.parse(JSON.stringify(Store().state.equipped)) }; render(); toast('Saved “before” — change your look, then compare'); } } }, 'Compare: save “before”'));
  return h('div', { class: 'cmp open' },
    h('div', { class: 'pair' }, h('figure', {}, h('img', { src: ui.cmpA.url, alt: 'Before' }), h('figcaption', {}, 'Before')),
      h('figure', {}, ui.cmpB ? h('img', { src: ui.cmpB, alt: 'After' }) : h('div', { class: 'ph' }, 'Change something, then “Snap after”'), h('figcaption', {}, 'After'))),
    h('div', { class: 'row', style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
      h('button', { class: 'btn sm', id: 'cmpB', on: { click: async () => { ui.cmpB = await snap(); render(); } } }, 'Snap after'),
      h('button', { class: 'btn ghost sm', id: 'cmpRevert', on: { click: () => { Store().wearSet(ui.cmpA.eq); toast('Back to “before”'); } } }, 'Wear “before”'),
      h('button', { class: 'btn ghost sm', on: { click: () => { ui.cmpA = ui.cmpB = null; render(); } } }, 'Close')));
}

function boutique() {
  const st = Store().state, pv = Store().preview, f = ui.bf, C = FV.Catalog;
  const fc = C.featured(), season = C.season(), limited = C.limitedNow();
  const out = [h('div', { class: 'hrow' }, h('h2', {}, 'Atelier Rosé'), h('span', { class: 'muted' }, 'In-game coins only'))];
  // fitting room: everything being tried on, with styling and a single checkout
  const trying = Object.entries(pv);
  if (trying.length) {
    const cost = trying.filter(([, e]) => !Store().owns(e.id)).reduce((s, [, e]) => s + FV.itemById(e.id).price, 0);
    out.push(h('div', { class: 'editor fitting', id: 'fitting' }, h('b', {}, `Fitting room · ${trying.length} piece${trying.length > 1 ? 's' : ''}`),
      h('p', { class: 'muted small', style: { margin: '2px 0 8px' } }, 'Trying on never changes your inventory.'),
      h('div', { class: 'worn' }, trying.map(([slot, e]) => h('button', { 'aria-pressed': String(ui.fitSlot === slot), 'data-fit': slot, on: { click: () => { ui.fitSlot = ui.fitSlot === slot ? null : slot; render(); } } }, h('span', { style: { background: e.color } }), FV.itemById(e.id).name))),
      ui.fitSlot && pv[ui.fitSlot] ? styler(FV.itemById(pv[ui.fitSlot].id), pv[ui.fitSlot], p => Store().stylePreview(ui.fitSlot, p)) : null,
      h('div', { class: 'row', style: { display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' } },
        cost ? h('button', { class: 'btn rose sm', id: 'buyLook', disabled: cost > st.coins, on: { click: () => { const r = Store().buyLook(); if (r.ok) { toast(`Bought ${r.n} piece${r.n > 1 ? 's' : ''} — now wearing the look`); FV.App.celebrate(); } } } }, cost > st.coins ? `Look: need ${cost - st.coins} more` : `Buy look · ${cost}`) : null,
        h('button', { class: 'btn ghost sm', id: 'clearFit', on: { click: () => { ui.fitSlot = null; Store().clearPreview(); } } }, 'Return all'))));
  }
  // editorial rails
  const rail = (title, sub, ids, id) => ids.length ? h('section', { class: 'rail', 'data-rail': id }, h('div', { class: 'hrow' }, h('h3', {}, title), sub ? h('span', { class: 'muted small' }, sub) : null),
    h('div', { class: 'strip' }, ids.map(i => FV.itemById(i)).filter(Boolean).map(shopCard))) : null;
  if (!f.q && !f.col && !f.only && f.cat === 'all') {
    out.push(rail(`Featured · ${fc.name}`, fc.desc, FV.ITEMS.filter(i => i.col.includes(fc.id)).slice(0, 10).map(i => i.id), 'featured'));
    if (season) out.push(rail(`Season · ${season.name}`, season.desc, season.items, 'season'));
    out.push(rail('Limited this week', 'Rotates every Monday', limited, 'limited'));
    out.push(rail('New arrivals', null, FV.CATEGORIES.flatMap(c => { const l = FV.ITEMS.filter(i => i.drop === FV.Catalog.NEW_DROP && c.slots.includes(i.slot) && !Store().owns(i.id)), w = FV.Catalog.week() * 7; return l.length ? [l[((w % l.length) + l.length) % l.length].id] : []; }), 'new'));
    out.push(h('h3', {}, 'Collections'), h('div', { class: 'cols' }, FV.COLLECTIONS.map(c => h('button', { class: 'colcard', 'data-col': c.id, on: { click: () => { f.col = c.id; render(); } } },
      h('span', { class: 'pal' }, c.palette.map(p => h('i', { style: { background: p } }))), h('b', {}, c.name), h('span', { class: 'muted small' }, `${FV.ITEMS.filter(i => i.col.includes(c.id)).length} pieces`)))));
  }
  out.push(h('h3', {}, f.col ? colName(f.col) : 'All pieces'));
  out.push(filterBar(f, { id: 'b', only: [['unowned', 'Not owned'], ['owned', 'Owned'], ['new', 'New'], ['fav', '♥ Favourites'], ['recent', 'Recently viewed']] }));
  const items = sortItems(filterItems(FV.ITEMS, f), f);
  out.push(items.length ? h('div', { class: 'grid shop' }, items.map(shopCard)) : h('div', { class: 'empty' }, 'No pieces match these filters.'));
  return out;
}
function shopCard(it) {
  const st = Store().state, own = Store().owns(it.id), tr = Store().trying(it.id), short = it.price - st.coins;
  const lim = FV.Catalog.limitedNow().includes(it.id);
  return h('div', { class: 'card shopcard', 'data-shop': it.id, 'aria-pressed': String(tr) },
    own ? h('span', { class: 'badge own' }, 'OWNED') : lim ? h('span', { class: 'badge lim' }, 'LIMITED') : it.drop === FV.Catalog.NEW_DROP ? h('span', { class: 'badge new' }, 'NEW') : null,
    favBtn(it), thumb(it, tr ? Store().preview[it.slot] : null), h('span', { class: 'nm' }, it.name),
    h('span', { class: 'meta' }, own ? FV.SLOT_LABEL[it.slot] : `${it.price} coins`),
    h('div', { class: 'acts' },
      h('button', { class: 'btn ghost xs', 'aria-pressed': String(tr), 'data-try': it.id, on: { click: () => { Store().tryOn(it.id); ui.fitSlot = Store().trying(it.id) ? it.slot : null; render(); } } }, tr ? 'Remove' : 'Try on'),
      own ? null : h('button', { class: 'btn rose xs', 'data-buy': it.id, disabled: short > 0, title: short > 0 ? `Need ${short} more coins` : 'Buy', on: { click: () => {
        const r = Store().buy(it.id);
        if (r.ok) { toast(`Bought ${it.name} — now wearing it`); FV.App && FV.App.celebrate(); }
        else if (r.reason === 'coins') toast(`Need ${it.price - Store().state.coins} more coins`);
      } } }, short > 0 ? `−${short}` : 'Buy')));
}

function outfits() {
  const st = Store().state;
  const input = h('input', { type: 'text', id: 'outfitName', maxlength: String(Store().NAME_MAX), placeholder: `Look ${st.outfits.length + 1}`, 'aria-label': 'Outfit name' });
  const doSave = () => {
    const r = Store().saveOutfit(input.value);
    if (r.ok) toast(r.replaced ? `Updated “${r.name}”` : `Saved “${r.name}”`);
    else toast(`Max ${Store().MAX_OUTFITS} outfits — delete one first`);
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') doSave(); });
  const out = [h('h2', {}, 'Outfits'),
    h('div', { class: 'row', style: { display: 'flex', gap: '8px' } }, input, h('button', { class: 'btn', id: 'saveOutfit', on: { click: doSave } }, 'Save look')),
    h('h3', {}, `Saved (${st.outfits.length}/${Store().MAX_OUTFITS})`)];
  out.push(st.outfits.length ? h('div', { class: 'list' }, st.outfits.map((o, i) =>
    h('div', { class: 'li', 'data-outfit': i },
      h('div', { class: 't' }, ui.renaming === i ? renameBox(i, o.name) : h('b', { text: o.name }),
        h('div', { class: 'mini' }, Object.values(o.items).slice(0, 7).map(e => { const it = FV.itemById(e.id); return it ? thumb(it, e) : null; }))),
      h('div', { class: 'col' },
      h('button', { class: 'btn sm', 'data-load': i, on: { click: () => { Store().loadOutfit(i); toast(`Wearing “${o.name}”`); } } }, 'Wear'),
      h('button', { class: 'btn ghost sm', 'data-del': i, on: { click: () => {
        if (ui.confirmDel === i) { ui.confirmDel = -1; Store().deleteOutfit(i); toast('Deleted'); } else { ui.confirmDel = i; render(); }
      } } }, ui.confirmDel === i ? 'Confirm' : 'Delete'),
      h('button', { class: 'btn ghost xs', 'data-rename': i, on: { click: () => { ui.renaming = i; render(); } } }, 'Rename'),
      h('button', { class: 'btn ghost xs', 'data-dup': i, disabled: st.outfits.length >= Store().MAX_OUTFITS, on: { click: () => { if (Store().duplicateOutfit(i)) toast('Duplicated'); } } }, 'Duplicate'))))) : h('div', { class: 'empty' }, 'Save your first look above.'));
  out.push(h('h3', {}, 'Graphics quality'), h('div', { class: 'chips', role: 'group', 'aria-label': 'Graphics quality' }, Object.entries(FV.App.QUALITY).map(([k, q]) =>
    h('button', { class: 'chip sm', 'data-quality': k, 'aria-pressed': String(FV.App.settings.quality === k), on: { click: () => { FV.App.setQuality(k); render(); toast(`Quality: ${q.label}`); } } }, q.label))),
    h('p', { class: 'muted small' }, 'Battery: no shadows, 1× resolution. High: 2× resolution, sharper shadows. Saved on this device.'));
  out.push(h('h3', {}, 'Save data'), h('button', { class: 'btn ghost sm', id: 'resetSave', on: { click: () => {
    if (ui.confirmReset) { ui.confirmReset = false; Store().reset(); toast('Progress reset'); } else { ui.confirmReset = true; render(); }
  } } }, ui.confirmReset ? 'Tap again to erase everything' : 'Reset progress'));
  return out;
}

function renameBox(i, name) {
  const inp = h('input', { type: 'text', value: name, maxlength: String(Store().NAME_MAX), 'aria-label': 'New outfit name', 'data-renamebox': i });
  const done = ok => { if (ok && !Store().renameOutfit(i, inp.value)) { toast('Name taken or empty'); return; } ui.renaming = -1; render(); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
  setTimeout(() => inp.focus(), 0);
  return h('div', { class: 'row', style: { display: 'flex', gap: '4px' } }, inp, h('button', { class: 'btn xs', on: { click: () => done(true) } }, 'OK'));
}

function challenge() {
  const t = Store().theme(), s = Store().score();
  return [h('h2', {}, 'Style Challenge'),
    h('div', { class: 'editor' },
      h('b', { style: { fontSize: '16px' } }, t.name), h('p', { class: 'muted', style: { margin: '4px 0 8px' } }, t.desc),
      h('div', { class: 'chips' }, t.tags.map(x => h('span', { class: 'chip' }, x))),
      h('div', { class: 'row' }, t.palette.map(c => h('span', { class: 'dot', style: { background: c } })))),
    h('div', { class: 'score', id: 'scoreVal' }, String(s.total)),
    h('div', { class: 'bar' }, h('i', { style: { width: s.total + '%' } })),
    h('div', { class: 'kv' }, 'Theme pieces', h('b', {}, `${s.tagPts}/60`), 'Palette harmony', h('b', {}, `${s.colorPts}/30`), 'Accessorised', h('b', {}, `${s.accPts}/10`)),
    s.hits.length ? h('p', { class: 'muted' }, 'On theme: ' + s.hits.join(', ')) : h('p', { class: 'muted' }, 'Tip: match the vibe tags and palette. Change colours in the Wardrobe.'),
    h('button', { class: 'btn rose', id: 'claim', disabled: s.total < s.min, on: { click: () => {
      const r = Store().claimChallenge();
      if (r.ok) { toast(`Scored ${r.score} — +${r.reward} coins! New theme unlocked`); FV.App && FV.App.celebrate(); }
    } } }, s.total < s.min ? `Reach ${s.min} to submit` : `Submit look · +${Math.floor(s.total / 2)} coins`)];
}

// ---------- Look (character creator) ----------
function look() {
  const A = FV.APPEARANCE, cur = Store().state.appearance;
  const out = [h('h2', {}, 'Your look'),
    h('p', { class: 'muted', style: { marginTop: 0 } }, 'Start from a look, then make it yours. Clothes never change these.'),
    h('div', { class: 'presets', role: 'group', 'aria-label': 'Starting looks' }, A.PRESETS.map((p, i) =>
      h('button', { class: 'preset', 'data-preset': i, on: { click: () => Store().applyPreset(i) } }, h('span', { style: { background: p.look.skin, borderColor: p.look.hairColor } }), p.name))),
    h('div', { class: 'row', style: { display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' } },
      h('button', { class: 'btn ghost sm', id: 'randomLook', on: { click: () => Store().randomLook() } }, 'Randomize'),
      h('button', { class: 'btn ghost sm', id: 'camFace', on: { click: () => FV.App.focus('face') } }, 'Face'),
      h('button', { class: 'btn ghost sm', id: 'camProfile', on: { click: () => FV.App.focus('profile') } }, 'Profile'),
      h('button', { class: 'btn ghost sm', id: 'camBody', on: { click: () => FV.App.focus('full') } }, 'Full body'),
      h('button', { class: 'btn ghost sm', id: 'camBack', on: { click: () => FV.App.focus('back') } }, 'Back'),
      !Store().state.created ? h('button', { class: 'btn rose sm', id: 'doneLook', on: { click: () => { Store().finishCreation(); setTab('wardrobe'); toast('Looking good! Now get dressed'); FV.App.focus('full'); } } }, 'Done') : null), studioControls('look')];
  for (const g of A.SCHEMA) {
    const det = h('details', { class: 'sect', 'data-group': g.group, open: !!ui.open[g.group] },
      h('summary', {}, g.group),
      h('div', { class: 'in' }, g.fields.map(f => field(f, cur[f.key]))));
    det.addEventListener('toggle', () => {
      ui.open[g.group] = det.open;
      if (det.open && FV.App && FV.App.mode === 'studio') FV.App.focus(FACE_GROUPS.includes(g.group) ? 'face' : g.group === 'Nails' ? 'outfit' : 'full');
    });
    out.push(det);
  }
  return out;
}
function field(f, val) {
  if (f.type === 'range') {
    const pct = v => Math.round(((v - f.min) / (f.max - f.min)) * 100);
    const lab = h('span', {}, String(pct(val)));
    const inp = h('input', { type: 'range', min: String(f.min), max: String(f.max), step: '0.05', value: String(val), 'data-field': f.key, 'aria-label': f.label });
    inp.addEventListener('input', () => { lab.textContent = String(pct(+inp.value)); Store().setLook({ [f.key]: +inp.value }); });
    return h('div', { class: 'field' }, h('label', {}, f.label, lab), inp);
  }
  if (f.type === 'color') {
    const custom = h('input', { type: 'color', class: 'custom', value: val, 'aria-label': f.label + ' custom', 'data-custom': f.key });
    custom.addEventListener('input', () => Store().setLook({ [f.key]: custom.value }));
    return h('div', { class: 'field' }, h('label', {}, f.label),
      h('div', { class: 'row', style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
        f.palette.map(c => h('button', { class: 'dot', 'aria-label': f.label + ' ' + c, 'data-look': f.key, 'data-val': c, 'aria-pressed': String(val === c), style: { background: c }, on: { click: () => Store().setLook({ [f.key]: c }) } })), custom));
  }
  return h('div', { class: 'field' }, h('label', {}, f.label), h('div', { class: 'chips' }, f.options.map(([v, l]) =>
    h('button', { class: 'chip', 'data-look': f.key, 'data-val': v, 'aria-pressed': String(val === v), on: { click: () => Store().setLook({ [f.key]: v }) } }, l))));
}

// ---------- Home (loft decor) ----------
function home() {
  const L = Store().state.loft, st = Store().state;
  const out = [h('h2', {}, 'Your Loft'),
    FV.App && FV.App.mode !== 'loft' ? h('div', { class: 'editor', style: { marginBottom: '10px' } }, h('p', { style: { margin: '0 0 8px' } }, 'Decorate your apartment. Furniture you buy is delivered to your loft.'), h('button', { class: 'btn sm', id: 'goLoft', on: { click: () => FV.App.setMode('loft') } }, 'Go to my Loft')) : null,
    h('div', { class: 'chips', role: 'group' }, [['mine', 'My furniture'], ['shop', 'Furniture shop'], ['room', 'Walls & floor']].map(([v, l]) =>
      h('button', { class: 'chip', 'data-home': v, 'aria-pressed': String(ui.homeView === v), on: { click: () => { ui.homeView = v; render(); } } }, l)))];
  const sel = ui.selUid && Store().loftItem(ui.selUid);
  if (sel) {
    const def = FV.Decor.byId(sel.id);
    out.push(h('div', { class: 'editor', id: 'furnEditor', style: { marginBottom: '10px' } }, h('b', {}, def.name),
      sel.placed ? h('p', { class: 'muted', style: { margin: '4px 0 8px' } }, 'Tap the floor to move it, or nudge:') : null,
      sel.placed ? h('div', { class: 'row', style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
        [['←', -0.25, 0], ['→', 0.25, 0], ['↑', 0, -0.25], ['↓', 0, 0.25]].map(([l, dx, dz]) => h('button', { class: 'btn ghost sm', 'aria-label': 'Move ' + l, 'data-nudge': l, on: { click: () => { const [x, z] = FV.App.loft.clamp(sel, sel.x + dx, sel.z + dz); Store().placeItem(sel.uid, x, z); } } }, l)),
        h('button', { class: 'btn ghost sm', id: 'rotFurn', on: { click: () => { Store().rotateItem(sel.uid); const s2 = Store().loftItem(sel.uid); const [x, z] = FV.App.loft.clamp(s2, s2.x, s2.z); Store().placeItem(sel.uid, x, z); } } }, 'Rotate'),
        h('button', { class: 'btn ghost sm', id: 'storeFurn', on: { click: () => { Store().storeItem(sel.uid); ui.selUid = null; FV.App.refreshLoft(); render(); } } }, 'Put away')) : null,
      h('h3', {}, 'Colour'),
      h('div', { class: 'row', style: { display: 'flex', gap: '6px' } }, def.colors.map(c => h('button', { class: 'dot', 'data-fcolor': c, 'aria-pressed': String((sel.color || def.colors[0]) === c), style: { background: c }, on: { click: () => Store().colorItem(sel.uid, c) } }))),
      h('div', { style: { marginTop: '10px' } }, h('button', { class: 'btn ghost sm', on: { click: () => { ui.selUid = null; FV.App.refreshLoft(); render(); } } }, 'Deselect'))));
  }
  if (ui.homeView === 'mine') {
    out.push(L.items.length ? h('div', { class: 'list' }, L.items.map(it => {
      const def = FV.Decor.byId(it.id);
      return h('div', { class: 'li', 'data-furn': it.uid },
        h('span', { class: 'sw', style: { background: it.color || def.colors[0] } }, ''),
        h('div', { class: 't' }, h('b', {}, def.name), h('span', { class: 'muted' }, it.placed ? 'In your loft' : 'In storage')),
        it.placed ? h('button', { class: 'btn ghost sm', 'data-select': it.uid, on: { click: () => selectFurniture(it.uid) } }, ui.selUid === it.uid ? 'Selected' : 'Select')
          : h('button', { class: 'btn sm', 'data-place': it.uid, on: { click: () => placeNew(it) } }, 'Place'));
    })) : h('div', { class: 'empty' }, 'No furniture yet.'));
  } else if (ui.homeView === 'shop') {
    out.push(h('div', { class: 'list' }, FV.Decor.FURNITURE.filter(f => f.price > 0).map(f => {
      const short = f.price - st.coins;
      return h('div', { class: 'li', 'data-fshop': f.id }, h('span', { class: 'sw', style: { background: f.colors[0] } }, ''),
        h('div', { class: 't' }, h('b', {}, f.name), h('span', { class: 'muted' }, `${f.price} coins`)),
        h('button', { class: 'btn rose sm', 'data-fbuy': f.id, disabled: short > 0, title: short > 0 ? `Need ${short} more coins` : 'Buy', on: { click: () => {
          const r = Store().buyFurniture(f.id);
          if (r.ok) { toast(`${f.name} delivered — find it in My furniture`); const it = Store().loftItem(r.uid); if (FV.App.mode === 'loft') placeNew(it); }
        } } }, short > 0 ? `−${short}` : 'Buy'));
    })));
  } else {
    out.push(h('h3', {}, 'Walls'), h('div', { class: 'row', style: { display: 'flex', gap: '6px' } }, FV.Decor.WALLS.map(c => h('button', { class: 'dot', 'data-wall': c, 'aria-pressed': String(L.wall === c), style: { background: c }, on: { click: () => Store().setRoom('wall', c) } }))),
      h('h3', {}, 'Floor'), h('div', { class: 'row', style: { display: 'flex', gap: '6px' } }, FV.Decor.FLOORS.map(c => h('button', { class: 'dot', 'data-floor': c, 'aria-pressed': String(L.floor === c), style: { background: c }, on: { click: () => Store().setRoom('floor', c) } }))));
  }
  return out;
}
function placeNew(it) {
  const p = FV.App.player, inLoft = FV.App.mode === 'loft';
  let x = inLoft ? p.x + Math.sin(p.heading) * 1.3 : 0, z = inLoft ? p.z + Math.cos(p.heading) * 1.3 : 0;
  [x, z] = FV.App.loft.clamp(it, Math.round(x * 4) / 4, Math.round(z * 4) / 4);
  ui.selUid = it.uid; Store().placeItem(it.uid, x, z);
  if (!inLoft) FV.App.setMode('loft');
}
function selectFurniture(uid) { ui.selUid = uid; ui.homeView = 'mine'; setTab('home'); setCollapsed(false); FV.App.refreshLoft(); }

/** Studio light presets + camera views (Look tab, wardrobe and photo mode). */
function studioControls(id) {
  const A = FV.App; if (!A || !A.studio) return null;
  return h('div', { class: 'studioctl', 'data-ctl': id },
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Lighting' }, Object.entries(FV.World.STUDIO_PRESETS).map(([k, p]) =>
      h('button', { class: 'chip sm', 'data-light': k, 'aria-pressed': String(A.studio.preset === k), on: { click: () => { A.setLight(k); render(); renderPhotoExtras(); } } }, p.label))),
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Camera' }, [['face', 'Face'], ['profile', 'Profile'], ['outfit', 'Outfit'], ['full', 'Full'], ['back', 'Back'], ['shoes', 'Shoes']].map(([k, l]) =>
      h('button', { class: 'chip sm ghost', 'data-view': k, on: { click: () => A.focus(k) } }, l))));
}
function renderPhotoExtras() { const box = $('#photoExtras'); if (box) box.replaceChildren(studioControls('photo') || ''); }

function renderPoses(cur) {
  const box = $('#poseChips');
  box.replaceChildren(...FV.Anim.POSES.map(([v, l]) => h('button', { class: 'chip', 'data-pose': v, 'aria-pressed': String(cur === v), on: { click: () => { FV.App.setPose(v); renderPoses(v); } } }, l)));
}

const VIEWS = { look, wardrobe, boutique, outfits, challenge, home };
function render() {
  const body = $('#pbody'), scroll = body.scrollTop;
  body.replaceChildren(...VIEWS[ui.tab]().filter(Boolean));
  body.scrollTop = scroll;
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === ui.tab)));
  $('#coinVal').textContent = Store().state.coins;
}

function setTab(tab) {
  if (ui.tab === 'boutique' && tab !== 'boutique') Store().clearPreview();
  ui.tab = tab; ui.confirmDel = -1; ui.confirmReset = false;
  $('#pbody').scrollTop = 0; render();
}
function setCollapsed(c) {
  document.body.classList.toggle('collapsed', c);
  const b = $('#panelToggle'); b.setAttribute('aria-expanded', String(!c)); b.setAttribute('aria-label', c ? 'Expand panel' : 'Collapse panel');
  FV.App && FV.App.resize();
}

function init() {
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { setTab(b.dataset.tab); setCollapsed(false); }));
  $('#panelToggle').addEventListener('click', () => setCollapsed(!document.body.classList.contains('collapsed')));
  renderPoses('stand'); renderPhotoExtras();
  let lastCoins = Store().state.coins;
  Store().on(reason => {
    if (reason === 'look' && ui.tab === 'look') { syncLookControls(); $('#coinVal').textContent = Store().state.coins; return; }
    if (reason === 'reset') ui.selUid = null;
    render();
    const c = Store().state.coins;
    if (c !== lastCoins) { const el = $('#coins'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); lastCoins = c; }
  });
  render();
}

/** Update creator controls in place (keeps slider focus while dragging). */
function syncLookControls() {
  const cur = Store().state.appearance;
  document.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', String(cur[b.dataset.look] === b.dataset.val)));
  document.querySelectorAll('input[data-field]').forEach(i => { if (document.activeElement !== i && +i.value !== cur[i.dataset.field]) { i.value = cur[i.dataset.field]; i.dispatchEvent(new Event('sync')); const lab = i.previousElementSibling.querySelector('span'); const f = FV.APPEARANCE.FIELDS[i.dataset.field]; lab.textContent = String(Math.round(((cur[f.key] - f.min) / (f.max - f.min)) * 100)); } });
  document.querySelectorAll('input[data-custom]').forEach(i => { if (document.activeElement !== i) i.value = cur[i.dataset.custom]; });
}

/** Open an item in the Shop and try it on (boutique display taps). Owned items are tried on too: nothing is bought. */
function showItem(id, quiet) {
  const it = FV.itemById(id); if (!it) return;
  Object.assign(ui.bf, { q: it.name, cat: 'all', col: '', fam: '', mat: '', only: '' });
  if (!Store().trying(id)) Store().tryOn(id);
  ui.fitSlot = it.slot; if (quiet) return; setTab('boutique'); setCollapsed(false); toast(`Trying on ${it.name}`);
}
FV.UI = { init, showItem, render, toast, setTab, setCollapsed, selectFurniture, renderPoses, get tab() { return ui.tab; }, get selUid() { return ui.selUid; } };
