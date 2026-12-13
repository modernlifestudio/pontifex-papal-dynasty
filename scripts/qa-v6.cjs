// Pontifex Build 6 visual QA: adviser line, morning papers, achievements. Headless Chrome on the Expo web export, 390x844 and 375x667.
const { chromium } = require(process.env.PW || 'playwright-core');
const OUT = process.argv[2] || 'qa-v6'; const URL = process.argv[3] || 'http://127.0.0.1:8796/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = []; let bad = 0;
  for (const [w, h, tag] of [[390, 844, ''], [375, 667, 'se-']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    p.on('pageerror', (e) => errs.push(String(e)));
    const overflow = async (n) => { const o = await p.evaluate(() => { const out = []; for (const el of Array.from(document.querySelectorAll('div,span'))) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute' && el.textContent && el.children.length === 0) out.push(el.textContent.slice(0, 40)); } return out.slice(0, 5); }); if (o.length) { bad++; console.log('OVERFLOW', tag + n, JSON.stringify(o)); } };
    const shot = async (n) => { await p.waitForTimeout(600); await overflow(n); await p.screenshot({ path: OUT + '/' + tag + n }); console.log('shot', tag + n); };
    const tid = (id) => p.getByTestId(id).last();
    const has = async (id) => (await p.getByTestId(id).count()) > 0 && (await tid(id).isVisible().catch(() => false));
    await p.goto(URL); await p.waitForTimeout(1500); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
    await tid('new-game').click(); await p.waitForTimeout(300); await tid('start').click(); await p.waitForTimeout(300); await tid('qs-skip').click(); await p.waitForTimeout(300);
    console.log('advice visible:', await p.locator('[data-testid^="advice-"]').count());
    await shot('01-desk-adviser.png');
    await tid('opt-0').click(); await p.waitForTimeout(300); await tid('next-month').click(); await p.waitForTimeout(1200);
    console.log('papers visible:', await has('morning-papers'));
    await shot('02-report-morning-papers.png');
    await tid('report-ok').click(); await p.waitForTimeout(3200);
    await tid('settings').click(); await p.waitForTimeout(500); await shot('03-settings.png');
    await tid('achievements').click(); await p.waitForTimeout(500); await shot('04-achievements.png');
    await p.close();
  }
  console.log('page errors:', errs.length, errs.slice(0, 3).join(' | ')); console.log('overflow issues:', bad);
  await b.close();
})();
