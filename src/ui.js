/* FASHIONVERSE — DOM UI. All user text goes through textContent. */
(function () {
  'use strict';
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
  const ui = { tab: 'wardrobe', wCat: 'tops', bCat: 'tops', editSlot: null, confirmDel: -1, confirmReset: false };
  let toastTimer;

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  function swatch(it, color) {
    return h('span', { class: 'sw', style: { background: color || it.colorways[0] }, 'aria-hidden': 'true' }, FV.SLOT_LABEL[it.slot].slice(0, 3).toUpperCase());
  }
  function catChips(key) {
    return h('div', { class: 'chips', role: 'group', 'aria-label': 'Category' }, FV.CATEGORIES.map(c =>
      h('button', { class: 'chip', 'aria-pressed': String(ui[key] === c.id), 'data-cat': c.id, on: { click: () => { ui[key] = c.id; if (key === 'bCat') Store().clearPreview(); render(); } } }, c.label)));
  }
  const inCat = (it, cat) => FV.CATEGORIES.find(c => c.id === cat).slots.includes(it.slot);

  function wardrobe() {
    const st = Store().state, eq = st.equipped;
    const items = FV.ITEMS.filter(it => Store().owns(it.id) && inCat(it, ui.wCat));
    if (ui.editSlot && !eq[ui.editSlot]) ui.editSlot = null;
    const wornSlots = Object.keys(eq);
    const out = [h('h2', {}, 'Wardrobe'), catChips('wCat')];
    out.push(items.length ? h('div', { class: 'grid' }, items.map(it => {
      const on = eq[it.slot] && eq[it.slot].id === it.id;
      return h('button', { class: 'card', 'aria-pressed': String(!!on), 'data-item': it.id, on: { click: () => {
        Store().toggleEquip(it.id);
        ui.editSlot = Store().state.equipped[it.slot] ? it.slot : null;
        render();
      } } }, on ? h('span', { class: 'badge' }, 'WORN') : null, swatch(it, on ? eq[it.slot].color : null), h('span', { class: 'nm' }, it.name), h('span', { class: 'meta' }, FV.SLOT_LABEL[it.slot]));
    })) : h('div', { class: 'empty' }, 'Nothing here yet — visit the Boutique.'));

    out.push(h('h3', {}, 'Wearing'));
    out.push(wornSlots.length ? h('div', { class: 'worn' }, wornSlots.map(s => {
      const it = FV.itemById(eq[s].id);
      return h('button', { 'aria-pressed': String(ui.editSlot === s), 'data-edit': s, on: { click: () => { ui.editSlot = ui.editSlot === s ? null : s; render(); } } }, h('span', { style: { background: eq[s].color } }), it.name);
    })) : h('div', { class: 'empty' }, 'Nothing worn.'));

    if (ui.editSlot) {
      const e = eq[ui.editSlot], it = FV.itemById(e.id);
      out.push(h('div', { class: 'editor', id: 'editor' },
        h('b', {}, it.name),
        h('h3', {}, 'Colour'),
        h('div', { class: 'row' }, it.colorways.map(c => h('button', { class: 'dot', 'aria-label': 'Colour ' + c, 'data-color': c, 'aria-pressed': String(e.color === c), style: { background: c }, on: { click: () => Store().setColor(ui.editSlot, c) } }))),
        h('h3', {}, 'Material'),
        h('div', { class: 'row' }, it.materials.map(m => h('button', { class: 'chip', 'data-mat': m, 'aria-pressed': String(e.material === m), on: { click: () => Store().setMaterial(ui.editSlot, m) } }, FV.MATERIALS[m].label))),
        h('div', { class: 'row', style: { marginTop: '12px' } }, h('button', { class: 'btn ghost sm', on: { click: () => { Store().unequip(ui.editSlot); } } }, 'Take off'))));
    }
    return out;
  }

  function boutique() {
    const st = Store().state, pv = Store().preview;
    const items = FV.ITEMS.filter(it => !Store().owns(it.id) && inCat(it, ui.bCat));
    const out = [h('h2', {}, 'Atelier Rosé'), h('p', { class: 'muted', style: { marginTop: 0 } }, 'Try pieces on before you buy.'), catChips('bCat')];
    if (!items.length) out.push(h('div', { class: 'empty' }, 'You own everything in this category.'));
    else out.push(h('div', { class: 'list' }, items.map(it => {
      const trying = pv && pv.entry.id === it.id, short = it.price - st.coins;
      return h('div', { class: 'li', 'data-shop': it.id },
        swatch(it),
        h('div', { class: 't' }, h('b', {}, it.name), h('span', { class: 'muted' }, `${FV.SLOT_LABEL[it.slot]} · ${it.price} coins`), h('div', { class: 'pal' }, it.colorways.map(c => h('i', { style: { background: c } })))),
        h('button', { class: 'btn ghost sm', 'aria-pressed': String(!!trying), 'data-try': it.id, on: { click: () => Store().tryOn(it.id) } }, trying ? 'Remove' : 'Try on'),
        h('button', { class: 'btn rose sm', 'data-buy': it.id, disabled: short > 0, title: short > 0 ? `Need ${short} more coins` : 'Buy', on: { click: () => {
          const r = Store().buy(it.id);
          if (r.ok) { toast(`Bought ${it.name} — now wearing it`); FV.App && FV.App.celebrate(); }
          else if (r.reason === 'coins') toast(`Need ${it.price - Store().state.coins} more coins`);
        } } }, short > 0 ? `−${short}` : 'Buy'));
    })));
    return out;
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
        h('div', { class: 't' }, h('b', { text: o.name }), h('div', { class: 'pal' }, Object.values(o.items).map(e => h('i', { style: { background: e.color } })))),
        h('button', { class: 'btn sm', 'data-load': i, on: { click: () => { Store().loadOutfit(i); toast(`Wearing “${o.name}”`); } } }, 'Wear'),
        h('button', { class: 'btn ghost sm', 'data-del': i, on: { click: () => {
          if (ui.confirmDel === i) { ui.confirmDel = -1; Store().deleteOutfit(i); toast('Deleted'); } else { ui.confirmDel = i; render(); }
        } } }, ui.confirmDel === i ? 'Confirm' : 'Delete')))) : h('div', { class: 'empty' }, 'Save your first look above.'));
    out.push(h('h3', {}, 'Save data'), h('button', { class: 'btn ghost sm', id: 'resetSave', on: { click: () => {
      if (ui.confirmReset) { ui.confirmReset = false; Store().reset(); toast('Progress reset'); } else { ui.confirmReset = true; render(); }
    } } }, ui.confirmReset ? 'Tap again to erase everything' : 'Reset progress'));
    return out;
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

  const VIEWS = { wardrobe, boutique, outfits, challenge };
  function render() {
    const body = $('#pbody'), scroll = body.scrollTop;
    body.replaceChildren(...VIEWS[ui.tab]());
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
    const b = $('#panelToggle'); b.textContent = c ? 'Show' : 'Hide'; b.setAttribute('aria-expanded', String(!c));
    FV.App && FV.App.resize();
  }

  function init() {
    document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { setTab(b.dataset.tab); setCollapsed(false); }));
    $('#panelToggle').addEventListener('click', () => setCollapsed(!document.body.classList.contains('collapsed')));
    let lastCoins = Store().state.coins;
    Store().on(() => {
      render();
      const c = Store().state.coins;
      if (c !== lastCoins) { const el = $('#coins'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); lastCoins = c; }
    });
    render();
  }

  FV.UI = { init, render, toast, setTab, setCollapsed, get tab() { return ui.tab; } };
})();
