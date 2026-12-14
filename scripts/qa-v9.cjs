// Pontifex Build 9 visual QA: menu counters, power blocs, paths to triumph, Full Game locks. 390x844 and 375x667.
const { chromium } = require(process.env.PW || 'playwright-core');
const OUT = process.argv[2] || 'qa-v9'; const URL = process.argv[3] || 'http://127.0.0.1:8797/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = []; let bad = 0;
  for (const [w, h, tag] of [[390, 844, ''], [375, 667, 'se-']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    p.on('pageerror', (e) => errs.push(String(e)));
    const overflow = async (n) => { const o = await p.evaluate(() => { const out = []; for (const el of Array.from(document.querySelectorAll('div,span'))) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) out.push((el.textContent || '').slice(0, 40)); } return out; }); if (o.length) { bad++; console.log('OVERFLOW', n, o.slice(0, 3)); } };
    const shot = async (n) => { await p.waitForTimeout(500); await overflow(n); await p.screenshot({ path: OUT + '/' + tag + n }); console.log('shot', tag + n); };
    const tid = (id) => p.getByTestId(id).last();
    await p.goto(URL); await p.waitForTimeout(1500); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
    console.log('title counters:', await p.getByTestId('counters').innerText().catch(() => 'none'));
    await shot('01-title-counters.png');
    await tid('new-game').click(); await p.waitForTimeout(300); await tid('start').click(); await p.waitForTimeout(300); await tid('qs-skip').click(); await p.waitForTimeout(300);
    await tid('blocs').scrollIntoViewIfNeeded(); await shot('02-desk-blocs.png');
    await tid('triumph-unity').click(); await p.waitForTimeout(300); await tid('triumphs').scrollIntoViewIfNeeded(); await shot('03-desk-triumphs.png');
    console.log('triumphs text:', (await tid('triumphs').innerText()).replace(/\s+/g, ' ').slice(0, 260));
    await p.getByText('Decrees', { exact: true }).last().click(); await p.waitForTimeout(500);
    const locked = p.getByText('🔒 Full Game', { exact: true }); console.log('locked decree tags:', await locked.count());
    await locked.first().scrollIntoViewIfNeeded(); await shot('04-decrees-locked.png');
    await locked.first().click(); await p.waitForTimeout(500); console.log('unlock button:', await p.getByTestId('unlock-decree').count()); await shot('05-decree-unlock.png');
    await p.close();
  }
  console.log('page errors:', errs.length, errs.slice(0, 3).join(' | ')); console.log('overflow issues:', bad);
  await b.close();
})();
