// Pontifex Build 11 layout audit. Flags any text that runs past the screen edge, out of its own container, or is clipped.
// Usage: node scripts/qa-layout2.cjs OUTDIR URL  (env: MODE=base|events|items, DEV="375x667,320x568", SC="1,1.35,1.6", DARK=0|1|both, SLICE=k/n, SHOTS=0|1)
const { chromium } = require(process.env.PW || 'playwright-core');
const OUT = process.argv[2] || 'qa-v11'; const URL = process.argv[3] || 'http://127.0.0.1:8941/'; const MODE = process.env.MODE || 'base';
const DEVS = (process.env.DEV || '375x667,375x812,390x844,430x932,320x568,820x1180').split(',').map((d) => d.split('x').map(Number));
const SCALES = (process.env.SC || '1,1.35,1.6').split(',').map(Number); const DARKS = process.env.DARK === 'both' ? [false, true] : [process.env.DARK === '1'];
const SHOTS = process.env.SHOTS !== '0'; const [sk, sn] = (process.env.SLICE || '0/1').split('/').map(Number);
const SCALE_JS = (S) => { const run = () => { for (const el of Array.from(document.querySelectorAll('div,span'))) { if (el.dataset.fs) continue; const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue; const cs = getComputedStyle(el); const p = el.parentElement; if (p && p.dataset.fs && getComputedStyle(p).fontSize === cs.fontSize) { el.dataset.fs = '1'; continue; } const fs = parseFloat(cs.fontSize); el.style.fontSize = (fs * S) + 'px'; const lh = parseFloat(cs.lineHeight); if (!isNaN(lh)) el.style.lineHeight = (lh * S) + 'px'; el.dataset.fs = '1'; } }; new MutationObserver(run).observe(document, { childList: true, subtree: true, characterData: true }); setInterval(run, 150); };
const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const issues = []; const errs = []; let shotN = 0;
  for (const [w, h] of DEVS) for (const S of SCALES) for (const dark of DARKS) {
    if (MODE !== 'base' && !(S === Math.max(...SCALES))) continue;
    const tag = w + 'x' + h + (S > 1 ? '-x' + S : '') + (dark ? '-dark' : '');
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', (e) => errs.push(tag + ': ' + String(e)));
    if (S > 1) await p.addInitScript(SCALE_JS, S);
    const tid = (id) => p.getByTestId(id).last();
    const check = async (screen) => {
      await p.waitForTimeout(450);
      const found = await p.evaluate(() => {
        const out = []; const W = window.innerWidth;
        const hscroll = (el) => { for (let a = el.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if ((o === 'auto' || o === 'scroll') && a.scrollWidth > a.clientWidth + 1) return true; } return false; };
        for (const el of Array.from(document.querySelectorAll('div,span'))) {
          const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
          const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; if (hscroll(el)) continue;
          const txt = (el.textContent || '').trim().slice(0, 50);
          if (r.right > W + 1 || r.left < -1) { out.push('off-screen: ' + txt); continue; }
          if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') { out.push('clipped: ' + txt); continue; }
          const pa = el.parentElement; if (pa) { const pr = pa.getBoundingClientRect(); if ((r.right > pr.right + 2 || r.left < pr.left - 2) && pr.width > 0) out.push('out of container: ' + txt); }
          // text clipped vertically inside a fixed-height box
          if (el.scrollHeight > el.clientHeight + 3 && ['hidden', 'clip'].includes(getComputedStyle(el).overflowY) && el.clientHeight > 0) out.push('clipped-v: ' + txt);
        }
        for (const el of Array.from(document.querySelectorAll('svg,img,canvas,[data-testid]'))) { const r = el.getBoundingClientRect(); if (!r.width || !r.height || hscroll(el)) continue; if (r.right > W + 1 || r.left < -1) out.push('wide element: ' + el.tagName + ' ' + (el.getAttribute('data-testid') || '') + ' right=' + Math.round(r.right)); }
        const de = document.documentElement; if (de.scrollWidth > de.clientWidth + 1) out.push('page scrolls sideways (' + de.scrollWidth + ' > ' + de.clientWidth + ')');
        return Array.from(new Set(out));
      });
      for (const f of found) issues.push(tag + ' | ' + screen + ' | ' + f);
      if (SHOTS && (found.length || process.env.ALL) && shotN++ < 120) await p.screenshot({ path: OUT + '/' + tag + '-' + screen.replace(/[^a-z0-9-]/gi, '_') + '.png' });
    };
    const seed = async (fn, arg) => { await p.evaluate(fn, arg); };
    const open = async () => { await p.goto(URL); await p.waitForTimeout(1000); };
    const setSettings = async () => { await p.evaluate((d) => localStorage.setItem('pontifex.settings.v2', JSON.stringify({ dark: d, haptics: false, motion: false, seenQuickStart: true, advisers: true, ach: [] })), dark); };
    const cont = async (tab) => { await open(); await tid('continue').click().catch(async () => { await open(); await tid('continue').click(); }); await p.waitForTimeout(400); if (tab) { await tid('tab-' + tab).click(); await p.waitForTimeout(300); } };
    await open(); await p.evaluate(() => localStorage.clear()); await setSettings(); await open();
    if (MODE === 'base') {
      await check('title-new'); await tid('new-game').click(); await check('setup');
      for (const k of ['trait-', 'origin-']) { for (const el of await p.locator('[data-testid^="' + k + '"]').all()) { await el.click().catch(() => {}); } await check('setup-' + k); }
      await tid('start').click(); await p.waitForTimeout(300); await p.evaluate(() => { const k = 'pontifex.settings.v2'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.seenQuickStart = false; localStorage.setItem(k, JSON.stringify(s)); });
      for (let i = 0; i < 6; i++) { await check('quickstart-' + i); if (await p.getByTestId('qs-next').count()) await tid('qs-next').click().catch(() => {}); else break; await p.waitForTimeout(200); }
      await setSettings(); await cont(); await check('desk'); await tid('aim-open').click().catch(() => {}); await check('aim-sheet'); await tid('aim-close').click().catch(() => {}); await tid('settings').click().catch(() => {}); await tid('settings-aim').click().catch(() => {}); await check('aim-sheet-from-settings');
      for (const id of ['triumph-unity', 'triumph-mission', 'triumph-reform', 'triumph-poor', 'triumph-peace']) await tid(id).click().catch(() => {}); await check('desk-triumphs-open');
      await tid('influence').click().catch(() => {}); await check('influence-sheet');
      await cont(); for (const k of ['faith', 'treasury', 'unity', 'reach', 'stability', 'authority']) { await tid('top-' + k).click().catch(() => {}); await check('inspector-' + k); await tid('sheet-close').click().catch(() => {}); }
      await cont(); await tid('opt-0').click().catch(() => {}); await p.waitForTimeout(200); while (await p.getByTestId('opt-0').count()) { await tid('opt-0').click(); await p.waitForTimeout(200); }
      await tid('next-month').click(); await p.waitForTimeout(1000); await check('report');
      await cont('treasury'); await check('treasury'); await tid('spend-toggle').click().catch(() => {}); await check('treasury-spend');
      await p.locator('[data-testid^="fund-"]').first().click().catch(() => {}); await check('treasury-fund');
      await cont('decrees'); await check('decrees');
      for (const el of await p.locator('[data-testid^="count-"]').all()) { await el.click().catch(() => {}); await check('decrees-cat'); }
      await p.locator('[data-testid^="dec-"]').first().click(); await check('decree-sheet');
      await cont('decrees'); await p.getByText('🔒 Full Game', { exact: true }).first().click().catch(() => {}); await check('decree-locked-sheet');
      await tid('unlock-decree').click().catch(() => {}); await check('paywall');
      await cont('faithful'); for (const k of ['journey', 'canonisation', 'audience', 'synod', 'event', 'media']) { await tid('kind-' + k).click().catch(() => {}); await check('faithful-' + k); }
      await cont('world'); await check('world'); for (const el of await p.locator('[data-testid^="region-"]').all()) { await el.click().catch(() => {}); await check('region-sheet'); await tid('sheet-close').click().catch(() => {}); }
      await cont(); await tid('settings').click(); await check('settings'); await tid('achievements').click().catch(() => {}); await check('achievements');
      for (const reason of ['triumph', 'death', 'crisis', 'pushed', 'schism', 'renounced']) {
        await seed((r) => { const k = 'pontifex.desk.v1'; const s = JSON.parse(localStorage.getItem(k)); s.ended = { reason: r, text: 'Pope Leo XV has achieved a historic triumph: The Missionary Pope. The Church is stronger on every continent and the bells of St Peter’s ring out across the city.' }; s.pending = []; s.popes = s.popes || []; localStorage.setItem(k, JSON.stringify(s)); }, reason);
        await cont(); await check('ended-' + reason); }
      await seed(() => { const k = 'pontifex.desk.v1'; const s = JSON.parse(localStorage.getItem(k)); s.ended = undefined; s.low = 3; s.curiaLow = 3; s.turn = 29; localStorage.setItem(k, JSON.stringify(s)); });
      await cont(); await check('desk-danger'); await tid('next-month').click().catch(() => {}); await check('free-limit'); await open(); await check('title-save');
    }
    if (MODE === 'events') {
      const ids = await (async () => JSON.parse(fs.readFileSync(OUT + '/ids.json', 'utf8')).events)(); let i = 0;
      await tid('new-game').click(); await tid('start').click(); await p.waitForTimeout(600); // creates the save
      for (const id of ids) { if ((i++ % sn) !== sk) continue; await seed((e) => { const k = 'pontifex.desk.v1'; const s = JSON.parse(localStorage.getItem(k)); s.pending = [{ id: e }]; s.ended = undefined; localStorage.setItem(k, JSON.stringify(s)); }, id); await cont(); await check('event-' + id); }
    }
    if (MODE === 'items') {
      const ids = JSON.parse(fs.readFileSync(OUT + '/ids.json', 'utf8')); let i = 0;
      await tid('new-game').click(); await tid('start').click(); await p.waitForTimeout(600); await cont('decrees'); for (const id of ids.decrees) { if ((i++ % sn) !== sk) continue; const el = p.getByTestId('dec-' + id); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click().catch(() => {}); await check('decree-' + id); await tid('sheet-close').click().catch(() => {}); }
    }
    await ctx.close();
  }
  console.log('ISSUES', issues.length); for (const i of issues) console.log(i);
  console.log('page errors:', errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
})();
