// Pontifex Build 5 visual QA: headless Chrome against the Expo web export on port 8795, at 390x844 and 375x667.
const { chromium } = require(process.env.PW || 'playwright-core');
const OUT = process.argv[2] || 'qa-v5'; const URL = process.argv[3] || 'http://127.0.0.1:8795/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  let bad = 0; const errs = [];
  for (const [w, h, tag] of [[390, 844, ''], [375, 667, 'se-']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    p.on('pageerror', (e) => errs.push(String(e)));
    const overflow = async (n) => { const o = await p.evaluate(() => { const out = []; for (const el of Array.from(document.querySelectorAll('div,span'))) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute' && el.textContent && el.children.length === 0) out.push(el.textContent.slice(0, 40)); }
      for (const el of Array.from(document.querySelectorAll('div[dir="auto"]'))) { if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible' && el.textContent) out.push('clip:' + el.textContent.slice(0, 40)); } return out.slice(0, 5); }); if (o.length) { bad++; console.log('OVERFLOW', tag + n, JSON.stringify(o)); } };
    const shot = async (n) => { await p.waitForTimeout(600); await overflow(n); await p.screenshot({ path: OUT + '/' + tag + n }); console.log('shot', tag + n); };
    const tid = (id) => p.getByTestId(id).last();
    const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(300); };
    const has = async (id) => (await p.getByTestId(id).count()) > 0 && (await tid(id).isVisible().catch(() => false));
    await p.goto(URL); await p.waitForTimeout(1500); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
    await shot('01-title.png');
    await tap('new-game'); await shot('02-setup.png');
    await p.getByText('Hardcore 🔒').last().click().catch(() => undefined); await p.waitForTimeout(400); await shot('03-full-game-hardcore-lock.png');
    await p.getByText('Not now').last().click(); await p.waitForTimeout(300);
    await tap('start'); await tap('qs-skip'); await shot('04-desk.png');
    let nudged = false;
    for (let m = 0; m < 13 && !nudged; m++) { for (let k = 0; k < 4; k++) { if (await has('opt-0')) await tap('opt-0'); } await tap('next-month'); if (await has('report-ok')) await tap('report-ok'); await p.waitForTimeout(1000); if (await has('nudge-see')) { nudged = true; await shot('05-year1-value-prompt.png'); await tap('nudge-see'); await shot('06-full-game-screen.png'); await p.getByText('Not now').last().click(); } }
    console.log('NUDGE_SHOWN', tag, nudged);
    await tap('tab-treasury'); await shot('07-treasury.png'); await tap('tab-decrees'); await shot('08-decrees.png'); await tap('tab-faithful'); await shot('09-faithful.png'); await tap('tab-world'); await shot('10-world.png');
    await tap('settings'); await shot('11-settings.png');
    await p.close();
  }
  console.log('OVERFLOW_SCREENS', bad); console.log('ERRORS', JSON.stringify(errs.slice(0, 8))); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
