// Oikeat kosketukset, pystyasento, valikot ja pienet ruudut.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const out = process.argv[2], b = await chromium.launch();
async function open(w, h) { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const pg = await c.newPage(); pg.on('pageerror', (e) => console.log('ERR', e.stack)); await pg.goto('http://localhost:8099/index.html?dbg'); await pg.waitForTimeout(900); return [pg, await c.newCDPSession(pg)]; }
const touch = (c, type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
async function drive(w, h, name, map) {
  const [pg, c] = await open(w, h); await pg.screenshot({ path: `${out}/${name}-menu.png` });
  await pg.tap('#play'); await pg.waitForTimeout(300);
  // pallo pelaajalle keskelle, vastustajat kauas
  await pg.evaluate(async () => { const { give } = await import('./js/sim.js'); const S = dbg.S; S.phase = 'live'; give(S, S.p[0]); Object.assign(S.p[0], { x: 0, y: 4 }); S.p[2].x = S.p[3].x = -10; });
  const B = await pg.evaluate(() => ({ b: dbg.input.btn, h: dbg.input.home, R: dbg.input.R }));
  const at = (x, y) => map([x, y], w);
  await touch(c, 'touchStart', [at(B.h.x, B.h.y)]);
  for (let i = 1; i <= 5; i++) await touch(c, 'touchMove', [at(B.h.x + i * 14, B.h.y)]);
  await pg.waitForTimeout(500);
  const mv = await pg.evaluate(() => ({ x: dbg.S.p[0].x, boost: dbg.S.p[0].boost, st: dbg.S.p[0].state })); 
  await pg.waitForFunction(() => dbg.S.p[0].x > 6.2, null, { timeout: 6000 }).catch(() => {});
  await touch(c, 'touchStart', [at(B.h.x + 70, B.h.y), at(B.b.shoot.x, B.b.shoot.y)]);
  await pg.waitForTimeout(120); const st = await pg.evaluate(() => dbg.S.p[0].state); await pg.waitForTimeout(250); await pg.screenshot({ path: `${out}/${name}-dunk.png` });
  await touch(c, 'touchEnd', []); await pg.waitForTimeout(1500); console.log(name, 'liike', mv, 'turbo+heitto →', st, 'tulos', await pg.evaluate(() => dbg.S.score.join('-')));
  return pg;
}
const id = (p) => p, rot = ([x, y], w) => [w - y, x];
const [p1] = await Promise.all([drive(844, 390, 'vaaka', id), drive(390, 844, 'pysty', rot), drive(568, 320, 'pieni', id)]);
await p1.tap('#pause'); await p1.screenshot({ path: out + '/pause.png' }); await p1.tap('#paused .toTune'); await p1.tap('#knobs button[data-d="1"]'); await p1.screenshot({ path: out + '/tune.png' });
await p1.tap('#tune .back'); await p1.tap('#paused .toHelp'); await p1.screenshot({ path: out + '/help.png' }); await p1.tap('#help .back'); await p1.tap('#resume');
await p1.evaluate(() => { dbg.S.score = [9, 6]; dbg.S.phase = 'score'; dbg.S.phaseT = 0; dbg.S.won = true; dbg.S.score[0]++; }); await p1.waitForSelector('#over:not([hidden])', { timeout: 15000 }); await p1.screenshot({ path: out + '/over.png' });
await b.close();
