// Pontifex visual QA (overhaul): headless Chrome at iPhone 390x844 @2x against the Expo web export on port 8783.
const { chromium } = require(process.env.PW || 'playwright-core');
const OUT = process.argv[2] || 'qa-overhaul'; const URL = process.argv[3] || 'http://127.0.0.1:8783/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errs = []; const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const overflow = async (n) => { const o = await p.evaluate(() => { const bad = []; for (const el of Array.from(document.querySelectorAll('div,span'))) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute' && el.textContent && el.children.length === 0) bad.push(el.textContent.slice(0, 40)); } return bad.slice(0, 5); }); if (o.length) console.log('OVERFLOW', n, JSON.stringify(o)); };
  const shot = async (n) => { await p.waitForTimeout(600); await overflow(n); await p.screenshot({ path: OUT + '/' + n }); console.log('shot', n); };
  const tid = (id) => p.getByTestId(id).last();
  const tap = async (id) => { await tid(id).click(); await p.waitForTimeout(400); };
  const into = async (id) => { await tid(id).evaluate((el) => el.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); };
  await p.goto(URL); await p.waitForTimeout(1500); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
  await shot('01-title.png'); await tap('new-game'); await shot('02-setup.png'); await tap('start');
  await shot('03-quick-start.png'); await tap('qs-next'); await tap('qs-next'); await tap('qs-next');
  await shot('04-papal-desk.png');
  await tap('opt-0'); await tap('next-month'); await tap('report-ok');
  for (let i = 0; i < 3; i++) { const opts = await p.getByTestId('opt-0').count(); for (let j = 0; j < opts; j++) await tap('opt-0'); await tap('next-month'); await tap('report-ok'); }
  await shot('05-desk-month-5.png');
  await tap('top-faith'); await shot('06-kpi-inspector.png'); await tap('sheet-close');
  await tap('top-treasury'); await shot('06b-kpi-inspector-treasury.png'); await tap('sheet-close');
  await tap('tab-treasury'); await tap('lever-missions-plus'); await tap('lever-media-plus'); await tap('lever-heritage-plus'); await shot('07-treasury-levers.png');
  await into('budget-preview'); await shot('08-treasury-live-preview.png');
  await tap('negotiate'); await shot('09-negotiate.png'); await tap('sheet-close');
  await tap('tab-decrees'); await shot('10-decrees.png'); await tap('cat-charity'); await shot('10b-decrees-charity.png');
  await tap('dec-bread-hungry'); await shot('11-decree-briefing.png'); await tap('begin-draft'); await p.waitForTimeout(300);
  await tap('tab-faithful'); await shot('12-faithful.png'); await into('how-earn'); await shot('12b-faithful-actions.png');
  await tap('influence'); await shot('13-influence-and-funds.png'); await tap('sheet-close');
  await tap('tab-world'); await shot('14-world.png'); await tap('region-africa'); await shot('15-world-region.png'); await tap('sheet-close');
  await tap('settings'); await shot('16-settings.png'); await tap('toggle-dark'); await tap('sheet-close'); await tap('tab-desk'); await shot('17-desk-vatican-night.png');
  console.log('ERRORS', JSON.stringify(errs.slice(0, 8))); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
