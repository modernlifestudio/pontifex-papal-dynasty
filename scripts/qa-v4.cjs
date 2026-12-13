// Pontifex Build 4 visual QA: headless Chrome at iPhone 390x844 @2x against the Expo web export on port 8786.
const { chromium } = require(process.env.PW || 'playwright-core');
const OUT = process.argv[2] || 'qa-v4'; const URL = process.argv[3] || 'http://127.0.0.1:8786/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = []; const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  let bad = 0;
  const overflow = async (n) => { const o = await p.evaluate(() => { const out = []; for (const el of Array.from(document.querySelectorAll('div,span'))) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute' && el.textContent && el.children.length === 0) out.push(el.textContent.slice(0, 40)); }
    // text clipped inside its own box
    for (const el of Array.from(document.querySelectorAll('div[dir="auto"]'))) { if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible' && el.textContent) out.push('clip:' + el.textContent.slice(0, 40)); }
    return out.slice(0, 5); }); if (o.length) { bad++; console.log('OVERFLOW', n, JSON.stringify(o)); } };
  const shot = async (n) => { await p.waitForTimeout(600); await overflow(n); await p.screenshot({ path: OUT + '/' + n }); console.log('shot', n); };
  const tid = (id) => p.getByTestId(id).last();
  const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(350); };
  const into = async (id, block = 'start') => { await tid(id).evaluate((el, bl) => el.scrollIntoView({ block: bl }), block); await p.waitForTimeout(300); };
  const text = async (id) => (await tid(id).innerText()).replace(/\s+/g, ' ');
  await p.goto(URL); await p.waitForTimeout(1500); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
  await tap('new-game'); await tap('start'); await tap('qs-skip');
  await tap('opt-0'); await tap('next-month'); await tap('report-ok');
  for (let i = 0; i < 2; i++) { const opts = await p.getByTestId('opt-0').count(); for (let j = 0; j < opts; j++) await tap('opt-0'); await tap('next-month'); await tap('report-ok'); }
  await into('desk-finances', 'center'); await shot('01-desk-finances.png');
  await tap('top-treasury'); await shot('02-kpi-inspector-treasury.png');
  await p.getByTestId('income-drivers').last().evaluate((el) => el.scrollIntoView({ block: 'center' })); await shot('03-kpi-inspector-income-drivers.png'); await tap('inspector-open-treasury');
  await shot('04-treasury-balance-sheet.png');
  await tap('spend-toggle'); await into('treasury-projection', 'center'); await shot('05-balance-sheet-spending-projection.png');
  const net0 = await text('net-balance');
  await into('income-levers'); await shot('06-income-sliders.png');
  // drag the Peter's Pence slider to the far right, tap + on museums, tap − on investments
  const tr = tid('inc-pence-track'); const bb = await tr.boundingBox(); await p.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + bb.width * 0.8, bb.y + bb.height / 2, { steps: 6 }); await p.mouse.move(bb.x + bb.width - 4, bb.y + bb.height / 2, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(300);
  await tap('inc-museums-plus'); await tap('inc-levy-plus');
  await into('income-levers'); await shot('07-income-sliders-moved.png');
  const net1 = await text('net-balance'); console.log('NET before', net0, '| after', net1);
  await into('spending-levers'); await tap('lever-charity-plus'); await tap('lever-media-plus'); await shot('08-spending-sliders.png');
  await into('budget-preview'); await shot('09-live-impact-council.png');
  await into('fundraising'); await shot('10-fundraising.png');
  await tap('fund-appeal'); await into('fund-card-gala'); await shot('11-fundraising-after-appeal.png');
  await tap('negotiate'); await shot('12-negotiate.png'); await tap('sheet-close');
  await p.evaluate(() => window.scrollTo(0, 0)); await tap('tab-desk'); await tap('tab-treasury'); await shot('13-treasury-top-plan.png');
  await tap('settings'); await tap('toggle-dark'); await tap('sheet-close'); await tap('tab-desk'); await tap('tab-treasury'); await shot('14-treasury-vatican-night.png'); await into('income-levers'); await shot('15-income-sliders-night.png');
  console.log('OVERFLOW_SCREENS', bad); console.log('ERRORS', JSON.stringify(errs.slice(0, 8))); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
