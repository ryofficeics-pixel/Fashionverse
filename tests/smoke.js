/* FASHIONVERSE smoke test — run: node tests/smoke.js  (VP=desktop|mobile runs one viewport)  (needs Playwright + Chromium installed)
 * Exercises every interaction through the real UI (desktop + mobile) and fails on any console error. */
const { chromium } = require('playwright');
const path = require('path');
const { serve } = require('./server');
const SHOTS = process.env.SHOTS || '';

let failures = 0;
const FV_tab = t => t;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) failures++; };

(async () => {
  const srv = await serve();
  const URL = srv.url + '/index.html';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const vp of [{ name: 'desktop', width: 1366, height: 820 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }].filter(v => !process.env.VP || v.name === process.env.VP)) {
    console.log(`\n== ${vp.name} ==`);
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'commit' });
    ok(await page.waitForSelector('#splash h1', { timeout: 5000 }).then(() => page.evaluate(() => !(window.FV && FV.App))), 'opening title shows before the game has loaded');
    await page.waitForFunction(() => window.FV && FV.App && FV.App.frames > 3, null, { timeout: 20000 });
    ok(await page.waitForFunction(() => document.getElementById('splash').hidden, null, { timeout: 5000 }).then(() => true, () => false), 'opening title clears once the game is running');
    { // a failed download explains itself instead of leaving a blank page
      const bad = await ctx.newPage(); await bad.route('**/src/world.js', r => r.abort()); await bad.goto(URL, { waitUntil: 'commit' });
      ok(await bad.waitForSelector('#splashRetry', { state: 'visible', timeout: 10000 }).then(() => true, () => false), 'load failure shows a message and Try again'); await bad.close();
    }
    // v2 save migration: scarves moved from the neck slot; legacy key left intact as a backup
    await page.evaluate(() => { localStorage.removeItem(FV.Store.KEY); localStorage.setItem('fashionverse.save.v2', JSON.stringify({ version: 2, coins: 77, owned: ['tee_basic', 'jeans_straight', 'sneakers_court', 'scarf_silk'], equipped: { top: { id: 'tee_basic', color: '#1d1a1f', material: 'cotton' }, neck: { id: 'scarf_silk', color: '#2f6f73', material: 'silk' } }, outfits: [{ name: 'Old', items: { neck: { id: 'scarf_silk', color: '#2f6f73', material: 'silk' } }, savedAt: 1 }], appearance: { skin: '#8d5524' }, created: true })); });
    await page.reload();
    await page.waitForFunction(() => window.FV && FV.App && FV.App.frames > 3, null, { timeout: 20000 });
    const mig = await page.evaluate(() => FV.Store.state);
    ok(mig.version === 3 && mig.coins === 77 && mig.equipped.scarf?.id === 'scarf_silk' && !mig.equipped.neck && mig.equipped.top.color === '#1d1a1f' && mig.outfits[0].items.scarf && mig.appearance.skin === '#8d5524' && Array.isArray(mig.favorites), 'v2 save migrates to v3 without loss');
    ok(await page.evaluate(() => !!localStorage.getItem('fashionverse.save.v2')), 'legacy v2 save kept as backup');
    await page.evaluate(() => FV.Store.reset());
    await page.waitForTimeout(100);
    ok(await page.evaluate(() => FV.UI.tab === 'look' || !FV.Store.state.created), 'first run starts in character creator');
    const st = () => page.evaluate(() => JSON.parse(JSON.stringify(FV.Store.state)));

    // Character creator
    await page.evaluate(() => FV.UI.setTab('look'));
    await page.click('[data-preset="1"]');
    ok((await st()).appearance.hairStyle === 'afro', 'starting look applied');
    await page.click('[data-group="Hair"] summary');
    await page.click('[data-look="hairStyle"][data-val="braids"]');
    ok((await st()).appearance.hairStyle === 'braids', 'hairstyle change');
    await page.click('[data-look="skin"][data-val="#fbe3d3"]');
    ok((await st()).appearance.skin === '#fbe3d3', 'skin tone change');
    await page.click('[data-group="Body"] summary');
    await page.locator('input[data-field="height"]').fill('1');
    ok((await st()).appearance.height === 1, 'height slider');
    await page.click('[data-group="Eyes"] summary');
    await page.click('[data-look="lid"][data-val="mono"]');
    await page.locator('input[data-field="eyeSize"]').fill('0.8');
    let s = await st();
    ok(s.appearance.lid === 'mono' && s.appearance.eyeSize === 0.8, 'eye controls');
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => FV.App.rig.look.hairStyle === 'braids' && FV.App.rig.look.height === 1), 'rig rebuilt with new look');
    await page.click('#randomLook');
    await page.waitForTimeout(150);
    await page.click('#doneLook');
    ok((await st()).created && FV_tab(await page.evaluate(() => FV.UI.tab)) === 'wardrobe', 'Done finishes creation');

    // Wardrobe: equip / unequip / colour / material
    s = await st();
    ok(s.coins === 150 && s.equipped.top && s.equipped.bottom && s.equipped.shoes, 'starter outfit + 150 coins');
    await page.evaluate(() => FV.UI.setTab('wardrobe'));
    await page.click('[data-item="tee_basic"]');
    ok(!(await st()).equipped.top, 'tap worn tee removes it');
    await page.click('[data-item="tee_basic"]');
    ok((await st()).equipped.top.id === 'tee_basic', 'tap tee re-equips');
    await page.click('[data-color="#d4506b"]');
    ok((await st()).equipped.top.color === '#d4506b', 'colourway change');
    await page.click('[data-mat="knit"]');
    ok((await st()).equipped.top.material === 'knit', 'material change');
    const meshCount = await page.evaluate(() => FV.App.dresser.worn.top.meshes.length);
    ok(meshCount > 0, 'tee meshes attached to rig');
    const idCount = await page.evaluate(() => { let n = 0; FV.App.rig.root.traverse(o => { if (o.userData.identity) n++; }); return n; });
    await page.evaluate(() => { for (const id of ['tee_basic', 'jeans_straight', 'sneakers_court']) FV.Store.toggleEquip(id); FV.Store.state.owned.push('blazer_soft', 'bucket_hat'); FV.Store.toggleEquip('blazer_soft'); FV.Store.toggleEquip('bucket_hat'); });
    const idAfter = await page.evaluate(() => { let n = 0; FV.App.rig.root.traverse(o => { if (o.userData.identity) n++; }); return n; });
    ok(idAfter === idCount && await page.evaluate(() => !!FV.App.dresser.worn.outer), 'identity meshes unchanged by clothing');
    await page.evaluate(() => { FV.Store.toggleEquip('blazer_soft'); FV.Store.toggleEquip('bucket_hat'); for (const id of ['tee_basic', 'jeans_straight', 'sneakers_court']) FV.Store.toggleEquip(id); });
    await page.click('[data-item="tee_basic"]'); await page.click('[data-item="tee_basic"]');

    // Boutique: try-on, insufficient funds, buy
    await page.click('[data-tab="boutique"]');
    await page.click('[data-cat="headwear"]');
    await page.click('[data-try="beret"]');
    ok(await page.evaluate(() => !!FV.App.dresser.worn.hat), 'try-on shows beret on character');
    ok(!(await st()).equipped.hat, 'try-on does not equip permanently');
    await page.click('[data-buy="beret"]');
    s = await st();
    ok(s.owned.includes('beret') && s.coins === 110 && s.equipped.hat.id === 'beret', 'buy beret: owned, -40 coins, worn');
    await page.click('[data-cat="outer"]');
    ok(await page.isDisabled('[data-buy="trench_classic"]'), 'unaffordable item buy disabled');

    // Dress conflicts
    await page.evaluate(() => { FV.Store.state.owned.push('dress_slip'); FV.Store.toggleEquip('dress_slip'); });
    s = await st();
    ok(s.equipped.dress && !s.equipped.top && !s.equipped.bottom, 'dress replaces top+bottom');

    // Outfits
    await page.click('[data-tab="outfits"]');
    await page.fill('#outfitName', 'Gallery <b>night</b>');
    await page.click('#saveOutfit');
    ok((await st()).outfits.length === 1, 'outfit saved');
    ok(await page.evaluate(() => !document.querySelector('[data-outfit="0"] b b')), 'outfit name rendered as text (no HTML)');
    await page.evaluate(() => FV.Store.toggleEquip('dress_slip'));
    await page.click('[data-load="0"]');
    ok((await st()).equipped.dress?.id === 'dress_slip', 'outfit loads');
    await page.click('[data-del="0"]'); await page.click('[data-del="0"]');
    ok((await st()).outfits.length === 0, 'outfit delete with confirm');
    await page.evaluate(() => FV.Store.saveOutfit('Look A')); await page.click('[data-dup="0"]');
    await page.click('[data-rename="1"]'); await page.fill('[data-renamebox="1"]', 'Look B'); await page.keyboard.press('Enter');
    ok((await st()).outfits.map(o => o.name).join() === 'Look A,Look B', 'duplicate + rename outfit');
    await page.click('[data-quick="1"]').catch(() => {});
    await page.evaluate(() => { FV.Store.deleteOutfit(1); FV.Store.deleteOutfit(0); });

    // ---- Expansion: catalogue integrity, fit on extreme bodies, browsing, fitting room, migration, graphics
    const cat = await page.evaluate(() => {
      const count = s => FV.ITEMS.filter(i => s.includes(i.slot)).length, ids = new Set(FV.ITEMS.map(i => i.id));
      const bad = FV.ITEMS.filter(i => !i.col.length || !i.colorways.length || !i.materials.every(m => FV.MATERIALS[m]) || !i.patterns.every(p => FV.Materials.PATTERN_LABEL[p]) || !FV.Clothing.builders[i.builder] || !i.col.every(c => FV.COLLECTIONS.find(x => x.id === c))).map(i => i.id);
      return { n: FV.ITEMS.length, unique: ids.size === FV.ITEMS.length, bad, tops: count(['top']), bottoms: count(['bottom']), dresses: count(['dress']), outer: count(['outer']), shoes: count(['shoes']), bags: count(['bag']), head: count(['hat', 'hairacc']), eyes: count(['eyes']), jewel: count(['ears', 'neck', 'wrist', 'ring']), acc: count(['scarf', 'tie', 'belt', 'gloves', 'legs']), cols: FV.COLLECTIONS.length, hair: FV.APPEARANCE.HAIR_STYLES.length, emptyCols: FV.COLLECTIONS.filter(c => FV.ITEMS.filter(i => i.col.includes(c.id)).length < 6).map(c => c.id) };
    });
    ok(cat.unique && cat.n >= 200 && !cat.bad.length, `catalogue: ${cat.n} unique valid items` + (cat.bad.length ? ' bad: ' + cat.bad.join(',') : ''));
    ok(cat.tops >= 25 && cat.bottoms >= 20 && cat.dresses >= 20 && cat.outer >= 20 && cat.shoes >= 20 && cat.bags >= 15 && cat.head >= 15 && cat.eyes >= 12 && cat.jewel >= 25 && cat.acc >= 20, 'category targets: ' + JSON.stringify(cat));
    const drop = await page.evaluate(() => { const n = FV.ITEMS.filter(i => i.drop === FV.Catalog.NEW_DROP), sig = i => [i.slot, i.builder, JSON.stringify(i.params)].join('|'), sigs = FV.ITEMS.map(sig);
      return { per: FV.CATEGORIES.map(c => n.filter(i => c.slots.includes(i.slot)).length), copies: n.filter(i => sigs.filter(s => s === sig(i)).length > 1).map(i => i.id), trims: n.flatMap(i => (i.params.deco || []).map(d => d[0])).filter(d => !FV.Clothing.deco[d]), names: new Set(FV.ITEMS.map(i => i.name)).size === FV.ITEMS.length, seasons: FV.SEASONS.flatMap(s => s.items).filter(i => !FV.itemById(i))}; });
    ok(drop.per.every(n => n >= 30) && !drop.copies.length && !drop.trims.length && drop.names && !drop.seasons.length, 'new drop: 30+ distinct designs in every category ' + JSON.stringify(drop));
    const trims = await page.evaluate(() => { const lum = h => [1, 3, 5].reduce((t, i) => t + parseInt(h.slice(i, i + 2), 16) / 3, 0), shade = c => FV.trimContext({ color: c, matKey: 'cotton' }, 'bib', 'solid').color; return { white: lum('#f4f1ea') - lum(shade('#f4f1ea')), navy: shade('#24304f') }; });
    ok(trims.white > 25 && trims.navy === '#24304f', 'trims on white garments are shaded to stay visible ' + JSON.stringify(trims));
    ok(cat.cols === 18 && !cat.emptyCols.length && cat.hair >= 30, `18 collections populated, ${cat.hair} hairstyles`);
    if (vp.name === 'desktop') {
      const fit = await page.evaluate(() => {
        const out = { err: [], poke: [], hair: [] }, keep = FV.Store.state.appearance;
        for (const body of [-1, 1].map(v => Object.fromEntries(['height', 'legLength', 'shoulders', 'bust', 'waist', 'hips', 'build', 'muscle'].map(k => [k, v])))) {
          FV.Store.setLook(Object.assign({}, keep, body));
          const rig = FV.Character.build(FV.Store.state.appearance), d = FV.Clothing.Dresser(rig);
          for (const it of FV.ITEMS) { try { d.sync({}); d.sync({ [it.slot]: FV.Store.entryFor(it) }); const f = d.fit(); if (isFinite(f) && f < -0.002) out.poke.push(it.id + ':' + f.toFixed(3)); } catch (e) { out.err.push(it.id + ': ' + e.message); } }
          d.sync({}); FV.Assets.disposeTree(rig.root);
        }
        for (const [h] of FV.APPEARANCE.HAIR_STYLES) { try { const r = FV.Character.build(Object.assign({}, keep, { hairStyle: h })); FV.Assets.disposeTree(r.root); } catch (e) { out.hair.push(h + ': ' + e.message); } }
        FV.Store.setLook(keep);
        return out;
      });
      ok(!fit.err.length, 'every item builds on smallest and largest bodies' + (fit.err.length ? ': ' + fit.err.slice(0, 5).join(' | ') : ''));
      ok(!fit.poke.length, 'no poke-through on extreme bodies' + (fit.poke.length ? ': ' + fit.poke.slice(0, 8).join(' ') : ''));
      ok(!fit.hair.length, 'every hairstyle builds' + (fit.hair.length ? ': ' + fit.hair.join(' | ') : ''));
    }
    // patterns + favourites + search/filters + thumbnails
    await page.evaluate(() => { FV.Store.state.owned.push('scarf_silk'); FV.Store.toggleEquip('scarf_silk'); FV.UI.setTab('wardrobe'); });
    await page.click('[data-edit="scarf"]');
    await page.click('[data-pat="polka"]');
    ok((await st()).equipped.scarf.pattern === 'polka' && await page.evaluate(() => !!FV.App.dresser.worn.scarf.meshes[0]), 'pattern change applied');
    await page.click('[data-fav="scarf_silk"]');
    ok((await st()).favorites.includes('scarf_silk'), 'favourite toggled');
    await page.click('[data-only="fav"]');
    ok(await page.evaluate(() => [...document.querySelectorAll('[data-item]')].map(e => e.dataset.item).join() === 'scarf_silk'), 'favourites filter');
    await page.click('[data-only="fav"]');
    await page.fill('[data-search="w"]', 'tee');
    await page.waitForTimeout(400);
    ok(await page.evaluate(() => { const ids = [...document.querySelectorAll('[data-item]')].map(e => e.dataset.item); return ids.includes('tee_basic') && !ids.includes('jeans_straight'); }), 'search filters wardrobe');
    await page.fill('[data-search="w"]', '');
    await page.waitForTimeout(400);
    await page.waitForFunction(() => document.querySelectorAll('.th img.ready').length > 2, null, { timeout: 15000 }).catch(() => {});
    ok(await page.evaluate(() => document.querySelectorAll('.th img.ready').length > 2), 'rendered 3D thumbnails appear');
    // fitting room: multi-piece try-on + buy look
    await page.evaluate(() => { FV.Store.addCoins(400); FV.UI.setTab('boutique'); FV.Store.tryOn('wrap_skirt'); FV.Store.tryOn('camisole'); FV.Store.stylePreview('bottom', { pattern: 'floral' }); });
    s = await st();
    ok(!s.owned.includes('wrap_skirt') && await page.evaluate(() => FV.App.dresser.worn.bottom.key.includes('wrap_skirt') && FV.App.dresser.worn.top.key.includes('camisole')), 'multi-piece fitting room preview');
    const c1 = s.coins;
    await page.click('#buyLook');
    s = await st();
    ok(s.owned.includes('wrap_skirt') && s.owned.includes('camisole') && s.coins === c1 - 105 && s.equipped.bottom.pattern === 'floral', 'buy whole look keeps styling');
    // studio lighting + quality + camera views
    await page.evaluate(() => { FV.App.setLight('evening'); FV.App.setQuality('low'); FV.App.focus('back'); });
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => FV.App.studio.preset === 'evening' && !FV.App.renderer.shadowMap.enabled && JSON.parse(localStorage.getItem('fashionverse.settings')).quality === 'low'), 'lighting preset + quality tier persist');
    ok(await page.waitForFunction(() => !FV.App.post.active, null, { timeout: 5000 }).then(() => true, () => false), 'Battery tier renders without image effects');
    await page.evaluate(() => { FV.App.setLight('neutral'); FV.App.setQuality(matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'); FV.App.focus('full'); });
    ok(await page.waitForFunction(() => FV.App.post.active, null, { timeout: 5000 }).then(() => true, () => false), 'Balanced / High tiers use the image pipeline');
    const form = await page.evaluate(() => { // hybrid proportions, seamless joints, frozen displays
      const keep = FV.body, r = FV.Character.build(FV.APPEARANCE.sanitize({})), d = FV.Clothing.Dresser(r), out = { rigid: 0, bad: 0 };
      d.sync({ top: FV.Store.entryFor(FV.itemById('knit_turtle')) }); r.root.updateMatrixWorld(true);
      r.root.traverse(m => { if (!m.isMesh) return; if (!m.isSkinnedMesh) out.rigid++; for (const n of m.geometry.attributes.position.array) if (!Number.isFinite(n)) { out.bad++; break; } });
      const spans = m => { const i = m.geometry.attributes.skinIndex, w = m.geometry.attributes.skinWeight; if (!i) return false; for (let k = 0; k < i.count; k++) { const names = [0, 1, 2, 3].filter(c => w.getComponent(k, c) > 0.2).map(c => m.skeleton.bones[i.getComponent(k, c)].name); if (names.includes('upperArm.L') && names.includes('foreArm.L')) return true; } return false; };
      out.body = false; r.root.traverse(m => { if (m.isSkinnedMesh && m.userData.identity && spans(m)) out.body = true; }); out.sleeve = d.worn.top.meshes.some(m => { let s = false; m.traverse(o => { if (o.isSkinnedMesh && spans(o)) s = true; }); return s; });
      const b = FV.Character.build(FV.APPEARANCE.sanitize({ hairStyle: 'bald' })), h = FV.body.head; let lo = 9, hi = -9; b.root.traverse(m => { if (m.isMesh) { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) { lo = Math.min(lo, p.getY(k)); hi = Math.max(hi, p.getY(k)); } } });
      out.ratio = +(2 * h.r * h.scale[1] * h.k / (hi - lo)).toFixed(3); FV.body = keep; return out;
    });
    ok(form.rigid === 0 && form.bad === 0 && form.body && form.sleeve && form.ratio >= 0.22 && form.ratio <= 0.25, 'hybrid proportions and seamless joints: head 22–25% of height, body and sleeves bend across the elbow ' + JSON.stringify(form));

    // Challenge
    await page.click('[data-tab="challenge"]');
    const score = await page.evaluate(() => FV.Store.score().total);
    ok(score >= 0 && score <= 100, 'score in range: ' + score);
    if (score >= 40) { const c = (await st()).coins; await page.click('#claim'); ok((await st()).coins === c + Math.floor(score / 2), 'challenge reward paid'); }
    else ok(await page.isDisabled('#claim'), 'claim locked under 40');

    // Persistence
    await page.reload();
    await page.waitForFunction(() => window.FV && FV.App && FV.App.frames > 3);
    ok((await st()).owned.includes('beret'), 'state persists across reload');
    await page.evaluate(() => localStorage.setItem(FV.Store.KEY, '{"version":2,"coins":-5,"owned":["nope"],"equipped":{"top":{"id":"jeans_straight"}},"appearance":{"skin":"red","height":99},"loft":{"items":[{"uid":"x","id":"nope"}]}}'));
    await page.reload();
    await page.waitForFunction(() => window.FV && FV.App && FV.App.frames > 3);
    s = await st();
    ok(s.coins === 150 && !s.equipped.top && s.owned.includes('tee_basic') && s.appearance.height === 1 && /^#/.test(s.appearance.skin) && Array.isArray(s.loft.items), 'corrupt save sanitized');
    await page.evaluate(() => FV.Store.reset());

    // Photo mode
    await page.click('#photoBtn');
    ok(await page.evaluate(() => document.body.classList.contains('photo')), 'photo mode on');
    await page.click('[data-pose="wave"]');
    const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
    await page.click('#photoSave');
    ok(!!(await dl), 'photo PNG download');
    await page.click('#shotClose');
    await page.click('#photoExit');

    // Loft
    await page.click('#mode-loft');
    ok(await page.evaluate(() => FV.App.mode === 'loft' && FV.App.loft.furniture.children.length === 4), 'loft shows starter furniture');
    await page.evaluate(() => FV.Store.addCoins(500));
    await page.click('[data-home="shop"]');
    await page.click('[data-fbuy="sofa"]');
    const sofa = (await st()).loft.items.find(i => i.id === 'sofa');
    ok(sofa && sofa.placed, 'bought sofa is placed in loft');
    await page.click('#rotFurn');
    ok((await st()).loft.items.find(i => i.id === 'sofa').rot === 1, 'rotate furniture');
    const sx0 = (await st()).loft.items.find(i => i.id === 'sofa').x;
    await page.click('[data-nudge="→"]');
    ok((await st()).loft.items.find(i => i.id === 'sofa').x !== sx0 || sx0 >= 3.5, 'nudge furniture');
    await page.click('[data-fcolor="#d4506b"]');
    ok((await st()).loft.items.find(i => i.id === 'sofa').color === '#d4506b', 'recolour furniture');
    await page.click('#storeFurn');
    ok(!(await st()).loft.items.find(i => i.id === 'sofa').placed, 'put away furniture');
    await page.click('[data-home="room"]');
    await page.click('[data-wall="#2f3b45"]');
    ok((await st()).loft.wall === '#2f3b45', 'wall colour');
    await page.evaluate(() => FV.App.teleport(-3.7, 1.8, -Math.PI / 2));
    await page.waitForFunction(() => FV.App.mode === 'plaza', null, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(() => FV.App.mode === 'plaza'), 'loft door leads to plaza');

    // NPC chat
    await page.evaluate(() => { const n = FV.App.npcs.find(n => n.name === 'Kai'); FV.App.teleport(n.x + 1, n.z); });
    await page.waitForTimeout(250);
    ok(await page.isVisible('#talkBtn'), 'talk prompt near NPC');
    await page.evaluate(() => { const n = FV.App.npcs.find(n => n.name === 'Kai'); FV.App.openTalk(n); for (const id of ['cap_sport', 'shorts_bike', 'crop_sport']) { if (!FV.Store.owns(id)) FV.Store.state.owned.push(id); if (!FV.Store.state.equipped[FV.itemById(id).slot] || FV.Store.state.equipped[FV.itemById(id).slot].id !== id) FV.Store.toggleEquip(id); } });
    const cn = (await st()).coins;
    await page.click('#dlgShow');
    ok((await st()).coins > cn, 'NPC rewards matching outfit');
    await page.click('#dlgBye');
    await page.click('#mode-studio');

    // Plaza
    await page.click('#mode-plaza');
    ok(await page.evaluate(() => FV.App.mode === 'plaza'), 'plaza mode');
    const z0 = await page.evaluate(() => FV.App.player.z);
    if (vp.hasTouch) {
      const box = await page.locator('#joy').boundingBox();
      ok(!!box, 'joystick visible on touch');
      await page.evaluate(() => { FV.App.input.y = 1; });
    } else {
      await page.keyboard.down('KeyW');
    }
    await page.waitForTimeout(1600);
    if (vp.hasTouch) await page.evaluate(() => { FV.App.input.y = 0; }); else await page.keyboard.up('KeyW');
    const z1 = await page.evaluate(() => FV.App.player.z);
    ok(z1 < z0 - 0.3, `walked forward (${z0.toFixed(2)} → ${z1.toFixed(2)})`);
    ok(await page.evaluate(() => { const r = FV.App.renderer, a = FV.App.auto, k = r.getPixelRatio(), u = FV.App.capture(1, 'image/jpeg', 0.5); return a.scale >= 0.6 && a.scale <= 1 && k <= devicePixelRatio && u.length > 5000 && Math.abs(r.getPixelRatio() - k) < 1e-6; }), 'dynamic resolution stays within limits and photos restore it');
    const c0 = (await st()).coins;
    await page.evaluate(() => FV.App.teleport(3, 3));
    await page.waitForTimeout(300);
    ok((await st()).coins === c0 + 5, 'coin pickup +5');
    await page.evaluate(() => { FV.App.teleport(0, -12.6, Math.PI); FV.App.orbit.theta = 0; });
    await page.evaluate(() => { FV.App.input.y = 1; });
    await page.waitForFunction(() => FV.UI.tab === 'boutique', null, { timeout: 5000 }).catch(() => {});
    await page.evaluate(() => { FV.App.input.y = 0; });
    ok(await page.evaluate(() => FV.UI.tab === 'boutique'), 'walking into Atelier Rosé opens boutique');
    const pz = await page.evaluate(() => FV.App.player.z);
    ok(await page.evaluate(() => FV.App.mode === 'boutique' && FV.App.boutique.displays.children.length > 10), 'entering Atelier Rosé loads the boutique interior with displays');
    ok(pz > -13.9, 'building collision holds');
    ok(await page.evaluate(() => { let tris = 0, bad = 0; FV.App.boutique.displays.traverse(m => { if (!m.isMesh || !m.material.visible) return; const p = m.geometry.attributes.position; if (!p || !p.count || m.isSkinnedMesh) bad++; else tris += p.count / 3; }); return !bad && tris > 5e4; }), 'boutique displays keep their baked geometry');
    // boutique interior: tap-to-try, fitting room never touches inventory, exit door
    const own0 = (await st()).owned.length, coins0 = (await st()).coins;
    await page.evaluate(() => { const ids = []; FV.App.boutique.displays.traverse(o => { if (o.userData.itemId && !FV.Store.owns(o.userData.itemId)) ids.push(o.userData.itemId); }); FV.UI.showItem(ids[0]); });
    ok(await page.evaluate(() => Object.keys(FV.Store.preview).length === 1 && !!document.querySelector('#fitting')), 'display tap tries item on in fitting room');
    ok((await st()).owned.length === own0 && (await st()).coins === coins0, 'try-on leaves inventory and coins untouched');
    await page.evaluate(() => { FV.App.teleport(0, 4.3, 0); FV.App.orbit.theta = Math.PI; });
    await page.evaluate(() => { FV.App.input.y = 1; });
    await page.waitForFunction(() => FV.App.mode === 'plaza', null, { timeout: 5000 }).catch(() => {});
    await page.evaluate(() => { FV.App.input.y = 0; });
    ok(await page.evaluate(() => FV.App.mode === 'plaza' && Object.keys(FV.Store.preview).length === 0), 'boutique door returns to plaza and clears try-ons');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/plaza-${vp.name}.png` });
    await page.click('#mode-studio');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/studio-${vp.name}.png` });
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
})();
