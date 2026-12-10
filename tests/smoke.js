/* FASHIONVERSE smoke test — run: node tests/smoke.js  (needs Playwright + Chromium installed)
 * Exercises every M1 interaction through the real UI and fails on any console error. */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = process.env.SHOTS || '';

let failures = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) failures++; };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const vp of [{ name: 'desktop', width: 1366, height: 820 }, { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }]) {
    console.log(`\n== ${vp.name} ==`);
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL);
    await page.waitForFunction(() => window.FV && FV.App && FV.App.frames > 3, null, { timeout: 20000 });
    await page.evaluate(() => FV.Store.reset());
    const st = () => page.evaluate(() => JSON.parse(JSON.stringify(FV.Store.state)));

    // Wardrobe: equip / unequip / colour / material
    let s = await st();
    ok(s.coins === 150 && s.equipped.top && s.equipped.bottom && s.equipped.shoes, 'starter outfit + 150 coins');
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

    // Boutique: try-on, insufficient funds, buy
    await page.click('[data-tab="boutique"]');
    await page.click('[data-cat="acc"]');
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
    await page.evaluate(() => localStorage.setItem(FV.Store.KEY, '{"version":1,"coins":-5,"owned":["nope"],"equipped":{"top":{"id":"jeans_straight"}}}'));
    await page.reload();
    await page.waitForFunction(() => window.FV && FV.App && FV.App.frames > 3);
    s = await st();
    ok(s.coins === 150 && !s.equipped.top && s.owned.includes('tee_basic'), 'corrupt save sanitized');
    await page.evaluate(() => FV.Store.reset());

    // Plaza
    await page.click('#modePlaza');
    ok(await page.evaluate(() => FV.App.mode === 'plaza'), 'plaza mode');
    const z0 = await page.evaluate(() => FV.App.player.z);
    if (vp.hasTouch) {
      const box = await page.locator('#joy').boundingBox();
      ok(!!box, 'joystick visible on touch');
      await page.evaluate(() => { FV.App.input.y = 1; });
    } else {
      await page.keyboard.down('KeyW');
    }
    await page.waitForTimeout(900);
    if (vp.hasTouch) await page.evaluate(() => { FV.App.input.y = 0; }); else await page.keyboard.up('KeyW');
    const z1 = await page.evaluate(() => FV.App.player.z);
    ok(z1 < z0 - 0.5, `walked forward (${z0.toFixed(2)} → ${z1.toFixed(2)})`);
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
    ok(pz > -13.9, 'building collision holds');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/plaza-${vp.name}.png` });
    await page.click('#modeStudio');
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/studio-${vp.name}.png` });
    const idAfter = await page.evaluate(() => { let n = 0; FV.App.rig.root.traverse(o => { if (o.userData.identity) n++; }); return n; });
    ok(idAfter === idCount, 'identity meshes unchanged by clothing');
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
})();
