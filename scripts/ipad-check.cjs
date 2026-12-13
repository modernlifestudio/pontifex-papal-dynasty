const { chromium } = require(process.env.PW || 'playwright-core'); const fs = require('fs');
const OUT = process.argv[2]; const URL = process.argv[3]; const SAVES = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); fs.mkdirSync(OUT, { recursive: true }); const errs = [];
  for (const [name, save] of [['ipad-desk', 'desk'], ['ipad-treasury', 'treasury']]) {
    const p = await b.newPage({ viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, hasTouch: true }); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(URL); await p.waitForTimeout(1200);
    await p.evaluate(([s]) => { localStorage.clear(); localStorage.setItem('pontifex.desk.v1', s); localStorage.setItem('pontifex.settings.v2', JSON.stringify({ dark: false, haptics: true, motion: true, seenQuickStart: true, nudge: { shown: [], lastTurn: -99 }, advisers: true, ach: [] })); }, [SAVES[save]]);
    await p.reload(); await p.waitForTimeout(1500); await p.getByTestId('continue').last().click(); await p.waitForTimeout(700);
    if (save === 'treasury') { await p.getByTestId('tab-treasury').last().click(); await p.waitForTimeout(600); }
    const ov = await p.evaluate(() => { const w = window.innerWidth; let bad = 0; for (const el of Array.from(document.querySelectorAll('div,span'))) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > w + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute' && el.children.length === 0 && el.textContent) bad++; } return bad; });
    console.log(name, 'overflow', ov); await p.screenshot({ path: OUT + '/' + name + '.png' }); await p.close(); }
  console.log('errors', errs.length); await b.close(); })();
