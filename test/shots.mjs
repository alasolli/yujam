// Ruutukaappaukset puhelimen kokoisella ruudulla. Kello askelletaan käsin.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const out = process.argv[2], url = 'http://localhost:8099/index.html?dbg';
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
pg.on('pageerror', (e) => console.log('ERR', e.message)); pg.on('console', (m) => m.type() === 'error' && console.log('CON', m.text()));
await pg.addInitScript(() => { window.__manual = true; });
await pg.goto(url); await pg.waitForTimeout(800);
await pg.evaluate(async () => { const m = await import('./js/main.js'); window.F = m.frame; window.T = 0; window.run = (n, f) => { for (let i = 0; i < n; i++) { T += 16.67; F(T); if (f && f()) return true; } return false; }; run(200); });
await pg.screenshot({ path: out + '/menu.png' });
await pg.tap('#play'); 
const cond = { tip: '()=>dbg.S.t>0.4', run: '()=>dbg.S.ball.owner>=0&&dbg.S.p[dbg.S.ball.owner].state==="move"&&dbg.S.t>3', shot: '()=>dbg.S.p.some(p=>p.state==="shot"&&p.t>.25)', dunk: '()=>dbg.S.p.some(p=>p.state==="dunk"&&p.t/p.dk.T>.55)', hang: '()=>dbg.S.p.some(p=>p.state==="hang"&&p.t>.05)', shove: '()=>dbg.S.p.some(p=>p.state==="fallen"&&p.t>.35)', fire: '()=>dbg.S.p.some(p=>p.fire)&&dbg.S.phase==="live"&&dbg.S.p.some(p=>p.fire&&dbg.S.ball.owner===p.i)' };
// testissä tekoäly ohjaa myös pelaajaa
await pg.evaluate(async () => { const { think } = await import('./js/ai.js'); dbg.input.read = () => think(dbg.S, dbg.S.ctrl); });
for (const k in cond) { const ok = await pg.evaluate(`(()=>{const R=dbg.R,[w,h,d]=[R.W,R.H,R.dpr];R.resize(w,h,.12);if(dbg.S.phase==='over')dbg.start();const ok=run(2500, ${cond[k]});R.resize(w,h,d);run(1);return ok})()`); console.log(k, ok); await pg.screenshot({ path: `${out}/${k}.png` }); }
const ms = await pg.evaluate(() => { const t = performance.now(); run(100); return (performance.now() - t) / 100; }); console.log('ms/frame (ohjelmistopiirto)', ms.toFixed(1));
await b.close();
