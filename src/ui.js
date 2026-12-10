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
  const ui = { tab: 'wardrobe', wCat: 'tops', bCat: 'tops', editSlot: null, confirmDel: -1, confirmReset: false, open: { Skin: true }, selUid: null, homeView: 'mine' };
  const FACE_GROUPS = ['Skin', 'Hair', 'Face shape', 'Eyes', 'Nose & mouth'];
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
    const out = [h('h2', {}, 'Atelier Rosé · Boutique'), h('p', { class: 'muted', style: { marginTop: 0 } }, 'Try pieces on before you buy.'), catChips('bCat')];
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

  // ---------- Look (character creator) ----------
  function look() {
    const A = FV.APPEARANCE, cur = Store().state.appearance;
    const out = [h('h2', {}, 'Your look'),
      h('p', { class: 'muted', style: { marginTop: 0 } }, 'Start from a look, then make it yours. Clothes never change these.'),
      h('div', { class: 'presets', role: 'group', 'aria-label': 'Starting looks' }, A.PRESETS.map((p, i) =>
        h('button', { class: 'preset', 'data-preset': i, on: { click: () => Store().applyPreset(i) } }, h('span', { style: { background: p.look.skin, borderColor: p.look.hairColor } }), p.name))),
      h('div', { class: 'row', style: { display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' } },
        h('button', { class: 'btn ghost sm', id: 'randomLook', on: { click: () => Store().randomLook() } }, 'Randomize'),
        h('button', { class: 'btn ghost sm', id: 'camFace', on: { click: () => FV.App.focus('face') } }, 'Zoom face'),
        h('button', { class: 'btn ghost sm', id: 'camBody', on: { click: () => FV.App.focus('body') } }, 'Full body'),
        !Store().state.created ? h('button', { class: 'btn rose sm', id: 'doneLook', on: { click: () => { Store().finishCreation(); setTab('wardrobe'); toast('Looking good! Now get dressed'); FV.App.focus('body'); } } }, 'Done') : null)];
    for (const g of A.SCHEMA) {
      const det = h('details', { class: 'sect', 'data-group': g.group, open: !!ui.open[g.group] },
        h('summary', {}, g.group),
        h('div', { class: 'in' }, g.fields.map(f => field(f, cur[f.key]))));
      det.addEventListener('toggle', () => {
        ui.open[g.group] = det.open;
        if (det.open && FV.App && FV.App.mode === 'studio') FV.App.focus(FACE_GROUPS.includes(g.group) ? 'face' : 'body');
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
    renderPoses('stand');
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

  FV.UI = { init, render, toast, setTab, setCollapsed, selectFurniture, renderPoses, get tab() { return ui.tab; }, get selUid() { return ui.selUid; } };
})();
