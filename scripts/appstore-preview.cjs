// Pontifex Build 7: App Preview footage, a real play-through of the Expo web export in headless Chrome (886x1920 video).
// Frames are grabbed with screenshots (no browser video encoder on the box) and joined by ffmpeg in scripts/appstore-preview.sh.
// Writes <out>/frames/*.jpg, <out>/frames.txt (ffmpeg concat list) and <out>/preview-cues.json (caption timings in seconds).
const { chromium } = require(process.env.PW || 'playwright-core'); const fs = require('fs');
const OUT = process.argv[2]; const URL = process.argv[3]; const SAVES = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 443, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const tid = (id) => p.getByTestId(id).last(); const clearSheets = async () => { for (const id of ['nudge-later', 'report-ok']) { try { await tid(id).click({ timeout: 800 }); await p.waitForTimeout(500); } catch { /* none open */ } } };
  await p.goto(URL); await p.waitForTimeout(800);
  await p.evaluate(([s]) => { localStorage.clear(); localStorage.setItem('pontifex.desk.v1', s); localStorage.setItem('pontifex.settings.v2', JSON.stringify({ dark: false, haptics: true, motion: true, seenQuickStart: true, nudge: { shown: ['year1', 'milestone', 'final6'], lastTurn: -99 }, advisers: true, ach: [] })); }, [SAVES.chain]);
  await p.reload(); await p.waitForTimeout(1200);
  fs.mkdirSync(OUT + '/frames', { recursive: true }); const t0 = Date.now(); const cues = []; const stamps = []; let run = true; let n = 0;
  const grab = (async () => { while (run) { const at = (Date.now() - t0) / 1000; const f = 'frames/' + String(n++).padStart(5, '0') + '.jpg'; try { await p.screenshot({ path: OUT + '/' + f, type: 'jpeg', quality: 88 }); stamps.push([f, at]); } catch { /* page busy */ } } })(); const mark = (cap) => cues.push({ t: (Date.now() - t0) / 1000, cap });
  mark('Rule as Pope'); await tid('continue').click(); await p.waitForTimeout(3600);
  mark('Advisers Guide You'); await p.mouse.wheel(0, 300); await p.waitForTimeout(2200);
  await tid('opt-1').click(); await p.waitForTimeout(1500);
  mark('The Papers React'); await tid('next-month').click(); await p.waitForTimeout(4200);
  await tid('report-ok').click(); await p.waitForTimeout(900);
  mark('Stories Return Later'); await p.mouse.wheel(0, -600); await p.waitForTimeout(1500);
  for (let k = 0; k < 2; k++) { try { await tid('opt-0').click({ timeout: 4000 }); await p.waitForTimeout(1100); } catch { break; } }
  mark('Balance the Books'); await clearSheets(); await tid('tab-treasury').click(); await p.waitForTimeout(2600); await p.mouse.wheel(0, 500); await p.waitForTimeout(2200);
  mark('Shape the Church'); await tid('tab-decrees').click(); await p.waitForTimeout(2400);
  await tid('tab-world').click(); await p.waitForTimeout(2600);
  mark('Free to Start'); await tid('tab-desk').click(); await p.waitForTimeout(1500); await tid('settings').click(); await p.waitForTimeout(2200);
  run = false; await grab; const total = (Date.now() - t0) / 1000; fs.writeFileSync(OUT + '/preview-cues.json', JSON.stringify({ total, cues }));
  let list = ''; for (let i = 0; i < stamps.length; i++) { const d = (i + 1 < stamps.length ? stamps[i + 1][1] : total) - stamps[i][1]; list += "file '" + stamps[i][0] + "'\nduration " + Math.max(0.03, d).toFixed(3) + '\n'; }
  list += "file '" + stamps[stamps.length - 1][0] + "'\n"; fs.writeFileSync(OUT + '/frames.txt', list);
  await ctx.close(); await b.close(); console.log('total', total, 'frames', stamps.length, JSON.stringify(cues));
})();
