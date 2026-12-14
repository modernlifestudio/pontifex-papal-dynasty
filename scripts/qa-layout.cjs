// Pontifex Build 10 layout audit: every screen, iPhone SE / 15 / Pro Max, normal text and simulated Dynamic Type (text scaled 1.35x).
// Flags any text that runs past the screen edge or out of its own container, ignoring horizontal scrollers.
const { chromium } = require(process.env.PW || 'playwright-core');
const OUT = process.argv[2] || 'qa-v10'; const URL = process.argv[3] || 'http://127.0.0.1:8941/'; const SHOTS = process.argv[4] !== 'noshots';
const SCALE_JS = (S) => { const run = () => { for (const el of Array.from(document.querySelectorAll('div,span'))) { if (el.dataset.fs) continue; const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue; const cs = getComputedStyle(el); const p = el.parentElement; if (p && p.dataset.fs && getComputedStyle(p).fontSize === cs.fontSize) { el.dataset.fs = '1'; continue; } const fs = parseFloat(cs.fontSize); el.style.fontSize = (fs * S) + 'px'; const lh = parseFloat(cs.lineHeight); if (!isNaN(lh)) el.style.lineHeight = (lh * S) + 'px'; el.dataset.fs = '1'; } }; new MutationObserver(run).observe(document, { childList: true, subtree: true, characterData: true }); setInterval(run, 200); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const issues = []; const errs = [];
  for (const [w, h, dev] of (process.env.ONLY ? [[375, 667, 'se']] : [[375, 667, 'se'], [390, 844, 'i15'], [430, 932, 'max']])) for (const S of (process.env.ONLY ? [1.35] : [1, 1.35])) {
    const tag = dev + (S > 1 ? '-dt' : '');
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    if (S > 1) await p.addInitScript(SCALE_JS, S);
    const tid = (id) => p.getByTestId(id).last();
    const check = async (screen) => {
      await p.waitForTimeout(700);
      const found = await p.evaluate(() => {
        const out = []; const W = window.innerWidth;
        const hscroll = (el) => { for (let a = el.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if ((o === 'auto' || o === 'scroll') && a.scrollWidth > a.clientWidth + 1) return true; } return false; };
        for (const el of Array.from(document.querySelectorAll('div,span'))) {
          const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
          const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; if (hscroll(el)) continue;
          const txt = (el.textContent || '').trim().slice(0, 50);
          if (r.right > W + 1 || r.left < -1) { out.push('off-screen: ' + txt); continue; }
          if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') { out.push('clipped: ' + txt); continue; }
          const pa = el.parentElement; if (pa) { const pr = pa.getBoundingClientRect(); if (r.right > pr.right + 2 && pr.width > 0) out.push('out of container: ' + txt); }
        }
        return Array.from(new Set(out));
      });
      for (const f of found) issues.push(tag + ' | ' + screen + ' | ' + f);
      if (SHOTS && (found.length || process.env.ALL)) await p.screenshot({ path: OUT + '/' + tag + '-' + screen + '.png' });
    };
    const open = async () => { await p.goto(URL); await p.waitForTimeout(1200); };
    const cont = async (tab) => { await open(); await tid('continue').click(); await p.waitForTimeout(500); if (tab) { await tid('tab-' + tab).click(); await p.waitForTimeout(400); } };
    await open(); await p.evaluate(() => localStorage.clear()); await open(); await check('title-new');
    await tid('new-game').click(); await check('setup');
    await tid('start').click(); await p.waitForTimeout(300); await check('quickstart');
    for (let i = 0; i < 6 && (await p.getByTestId('qs-next').count()); i++) { await tid('qs-next').click().catch(() => {}); await p.waitForTimeout(250); }
    if (await p.getByTestId('qs-skip').count()) await tid('qs-skip').click().catch(() => {});
    await check('desk-matter');
    for (const id of ['triumph-unity', 'triumph-mission']) await tid(id).click().catch(() => {}); await check('desk-triumphs-open');
    await tid('influence').click().catch(() => {}); await check('influence-sheet');
    await cont(); await p.locator('[data-testid^="top-"]').first().click().catch(() => {}); await check('inspector');
    await cont(); await tid('opt-0').click().catch(() => {}); await p.waitForTimeout(200); while (await p.getByTestId('opt-0').count()) { await tid('opt-0').click(); await p.waitForTimeout(200); }
    await tid('next-month').click(); await p.waitForTimeout(1200); await check('report');
    await cont('treasury'); await check('treasury'); await tid('spend-toggle').click().catch(() => {}); await check('treasury-spend');
    await p.locator('[data-testid^="fund-"]').first().click().catch(() => {}); await check('treasury-fund');
    await cont('decrees'); await check('decrees'); await p.locator('[data-testid^="dec-"]').first().click(); await check('decree-sheet');
    await cont('decrees'); await p.getByText('🔒 Full Game', { exact: true }).first().click().catch(() => {}); await check('decree-locked-sheet');
    await tid('unlock-decree').click().catch(() => {}); await check('paywall');
    await cont('faithful'); for (const k of ['journey', 'canonisation', 'audience', 'synod', 'event', 'media']) { await tid('kind-' + k).click().catch(() => {}); await check('faithful-' + k); }
    await cont('world'); await check('world'); await p.locator('[data-testid^="region-"]').first().click(); await check('region-sheet');
    await cont(); await tid('settings').click(); await check('settings'); await tid('achievements').click().catch(() => {}); await check('achievements');
    await p.evaluate(() => { const k = 'pontifex.desk.v1'; const s = JSON.parse(localStorage.getItem(k)); s.ended = { reason: 'triumph', text: 'Pope Leo XV has achieved a historic triumph: The Missionary Pope. The Church is stronger on every continent.' }; s.pending = []; localStorage.setItem(k, JSON.stringify(s)); });
    await cont(); await check('ended-conclave');
    await p.evaluate(() => { const k = 'pontifex.desk.v1'; const s = JSON.parse(localStorage.getItem(k)); s.ended = undefined; s.low = 3; s.turn = 29; localStorage.setItem(k, JSON.stringify(s)); });
    await cont(); await check('desk-danger'); await open(); await check('title-save');
    await ctx.close();
  }
  console.log('ISSUES', issues.length); for (const i of issues) console.log(i);
  console.log('page errors:', errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
})();
