// Pontifex Build 7: App Store screenshots from real gameplay (Expo web export, headless Chrome), composed with high-contrast captions.
// Usage: PW=<playwright-core path> node scripts/appstore-shots.cjs <out dir> <url> <saves.json>
const { chromium } = require(process.env.PW || 'playwright-core');
const fs = require('fs');
const OUT = process.argv[2] || 'appstore'; const URL = process.argv[3] || 'http://127.0.0.1:8797/'; const SAVES = JSON.parse(fs.readFileSync(process.argv[4] || '/tmp/pfx-saves.json', 'utf8'));
const SHOTS = [
  { id: '01-adviser', cap: ['Rule as', 'Pope'], save: 'desk', act: async () => {} },
  { id: '02-story-chains', cap: ['Stories', 'Return Later'], save: 'chain', act: async () => {} },
  { id: '03-morning-papers', cap: ['The Papers', 'Judge You'], save: 'desk', act: async (p, tid) => { await tid('opt-0').click(); await p.waitForTimeout(300); await tid('next-month').click(); await p.waitForTimeout(1300); } },
  { id: '04-treasury', cap: ['Balance', 'the Books'], save: 'treasury', act: async (p, tid) => { await tid('tab-treasury').click(); await p.waitForTimeout(700); } },
  { id: '05-conclave', cap: ['Choose Your', 'Successor'], save: 'conclave', act: async () => {} },
  { id: '06-achievements', cap: ['24', 'Achievements'], save: 'desk', ach: ['first-month', 'first-year', 'first-decree', 'first-budget', 'pilgrim', 'objectives-5', 'faith-80', 'chain-done'], act: async (p, tid) => { await tid('settings').click(); await p.waitForTimeout(500); await tid('achievements').click(); await p.waitForTimeout(600); } },
];
const SIZES = [{ tag: '6.9in-1320x2868', w: 440, h: 956 }, { tag: '6.5in-1284x2778', w: 428, h: 926 }];
(async () => {
  fs.mkdirSync(OUT + '/raw', { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const errs = [];
  for (const sh of SHOTS) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    p.on('pageerror', (e) => errs.push(String(e)));
    const tid = (id) => p.getByTestId(id).last();
    await p.goto(URL); await p.waitForTimeout(1200);
    await p.evaluate(([save, ach]) => { localStorage.clear(); localStorage.setItem('pontifex.desk.v1', save); localStorage.setItem('pontifex.settings.v2', JSON.stringify({ dark: false, haptics: true, motion: true, seenQuickStart: true, nudge: { shown: [], lastTurn: -99 }, advisers: true, ach: ach || [] })); }, [sh.id === '02-story-chains' ? SAVES.chain : SAVES[sh.save], sh.ach || []]);
    await p.reload(); await p.waitForTimeout(1500);
    await tid('continue').click(); await p.waitForTimeout(700);
    await sh.act(p, tid); await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + '/raw/' + sh.id + '.png' }); await p.close();
  }
  for (const sz of SIZES) {
    fs.mkdirSync(OUT + '/' + sz.tag, { recursive: true });
    for (const sh of SHOTS) {
      const img = 'data:image/png;base64,' + fs.readFileSync(OUT + '/raw/' + sh.id + '.png').toString('base64');
      const p = await b.newPage({ viewport: { width: sz.w, height: sz.h }, deviceScaleFactor: 3 });
      const iw = Math.round(sz.w * 0.82);
      await p.setContent('<html><body style="margin:0;width:' + sz.w + 'px;height:' + sz.h + 'px;background:linear-gradient(180deg,#2B0302 0%,#6B0F1A 100%);font-family:Georgia,serif;overflow:hidden;display:flex;flex-direction:column;align-items:center">' +
        '<div style="margin-top:26px;text-align:center;color:#fff;font-weight:800;font-size:' + Math.round(sz.w * 0.105) + 'px;line-height:1.05;letter-spacing:-0.5px">' + sh.cap[0] + '<br><span style="color:#F5C84C">' + sh.cap[1] + '</span></div>' +
        '<img src="' + img + '" style="margin-top:22px;width:' + iw + 'px;border-radius:26px;box-shadow:0 10px 40px rgba(0,0,0,.55);border:3px solid #F5C84C"/></body></html>');
      await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/' + sz.tag + '/' + sh.id + '.png' }); await p.close();
    }
  }
  // iPad 13in (2064x2752): the app is a centred column on tablets, so shoot it at iPad size and add the same caption bar.
  fs.mkdirSync(OUT + '/6.0-ipad-13in-2064x2752', { recursive: true });
  for (const sh of SHOTS.filter((x) => ['01-adviser', '02-story-chains', '04-treasury', '05-conclave'].includes(x.id))) {
    const p = await b.newPage({ viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, hasTouch: true }); p.on('pageerror', (e) => errs.push(String(e))); const tid = (id) => p.getByTestId(id).last();
    await p.goto(URL); await p.waitForTimeout(1200);
    await p.evaluate(([save]) => { localStorage.clear(); localStorage.setItem('pontifex.desk.v1', save); localStorage.setItem('pontifex.settings.v2', JSON.stringify({ dark: false, haptics: true, motion: true, seenQuickStart: true, nudge: { shown: [], lastTurn: -99 }, advisers: true, ach: [] })); }, [sh.id === '02-story-chains' ? SAVES.chain : SAVES[sh.save]]);
    await p.reload(); await p.waitForTimeout(1500); await tid('continue').click(); await p.waitForTimeout(700); await sh.act(p, tid); await p.waitForTimeout(700);
    const raw = 'data:image/png;base64,' + (await p.screenshot()).toString('base64'); await p.close();
    const q = await b.newPage({ viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2 });
    await q.setContent('<html><body style="margin:0;width:1032px;height:1376px;background:linear-gradient(180deg,#2B0302 0%,#6B0F1A 100%);font-family:Georgia,serif;overflow:hidden;display:flex;flex-direction:column;align-items:center"><div style="margin-top:34px;text-align:center;color:#fff;font-weight:800;font-size:84px;line-height:1.05">' + sh.cap[0] + ' <span style="color:#F5C84C">' + sh.cap[1] + '</span></div><img src="' + raw + '" style="margin-top:30px;height:1180px;border-radius:30px;box-shadow:0 10px 40px rgba(0,0,0,.55);border:4px solid #F5C84C"/></body></html>');
    await q.waitForTimeout(400); await q.screenshot({ path: OUT + '/6.0-ipad-13in-2064x2752/' + sh.id + '.png' }); await q.close();
  }
  console.log('page errors:', errs.length, errs.slice(0, 3).join(' | ')); await b.close();
})();
