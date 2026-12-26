// Vaihtojen testi: vain korin tehnyt joukkue vaihtaa, kukaan ei katoa eikä monistu, ihminen ohjaa tuoretta miestä. Myös epätasaiset joukkueet.
import { newGame, step, DT, boxes } from '../js/sim.js';
import { think } from '../js/ai.js';
import { PLAYERS } from '../js/characters.js';
import { splitTeams } from '../js/teams.js';
const N = +process.argv[2] || 200, H = process.argv[3] !== 'ai' ? 0 : -1, MASH = process.argv[3] === 'mash', // mash = ihminen painelee satunnaisesti tai ei tee mitään
   LV = +(process.argv[4] ?? 1), ids = PLAYERS.map((p) => p.id), num = (id) => ids.indexOf(id);
let bad = 0, secs = 0, base = 0, few = 99, wins = 0, never = 0, dead = [], hot = 0, inp = {}, seen = 0, subs = 0;
let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; // sama ajo joka kerta
for (let g = 0; g < N; g++) {
  const sp = splitTeams(R); let t = [sp.home.map(num), sp.away.map(num)];
  if (g % 4 === 3) { const n = g % 7; while (t[1].length > 2 && t[0].length - t[1].length < n) t[0].push(t[1].pop()); } // epätasaiset joukkueet
  if (g % 25 === 24) t = [t[0].slice(0, 2 + (g / 25 | 0) % 2), t[1].slice(0, 2)];
  const all = [...t[0], ...t[1]].sort((a, b) => a - b).join(), s = newGame({ stats: PLAYERS.map((c) => c.st), moves: PLAYERS.map((c) => c.moves), teams: t, seed: g * 77 + 1, human: H, level: LV });
  let nSub = 0, mySub = [], was = '', n = 0, k = 0, since = 0; const on = new Set(s.p.map((p) => p.k));
  while (s.phase !== 'over' && n < 60 * 900) {
    if (n % 9 === 0) inp = { x: R() * 2 - 1, y: R() * 2 - 1, turbo: R() < 0.5, shoot: R() < 0.3, pass: R() < 0.2, special: R() < 0.15 };
    step(s, s.p.map((p) => (MASH && p.i === s.ctrl ? (g % 3 ? inp : {}) : think(s, p.i)))); n++;
    for (const e of s.ev) {
      if (e.type === 'score') { k++; since = 0; }
      if (e.type === 'sub') { on.add(e.k); nSub++; if (s.p[e.i].team === s.inTeam) { bad++; console.log('VÄÄRÄ JOUKKUE', g, n); } if (s.p[e.i].team === 0) mySub.push(e.i); }
      if (e.type === 'switch') mySub = []; // VAIHDA-nappi on oma valinta
    }
    if (s.phase === 'live' && was === 'score') { if (H === 0 && mySub.length && !MASH && !mySub.includes(s.ctrl)) { if (bad++ < 5) console.log('OHJAUS', g, n, s.inb, s.p.map((p) => p.state).join()); } mySub = []; } was = s.phase;
    if (s.phase === 'score') since++; else if (since) { dead.push(since / 60); since = 0; }
    if (s.p.some((p) => p.fire)) hot++;
    const now = [...s.p.map((p) => p.k), ...s.bench[0], ...s.bench[1]].sort((a, b) => a - b).join(); if (now !== all) { bad++; console.log('KADONNUT', g, n, now); break; }
    if (!s.p.every((p) => Number.isFinite(p.x + p.y + p.z)) || !Number.isFinite(s.ball.x + s.ball.z)) { bad++; console.log('NaN', g, n); break; }
  }
  if (s.phase !== 'over') { bad++; console.log('JUMI', g, s.phase, s.ball, s.inb, s.p.map((p) => p.state)); }
  if (on.size < t[0].length + t[1].length) never++; seen += on.size; subs += nSub;
  const B = boxes(s), sum = [0, 1].map((q) => t[q].reduce((a, i) => a + B[i].pts, 0)); if (sum.join() !== s.score.join()) { bad++; console.log('PISTEET', g, sum, s.score); }
  secs += n * DT; base += k; few = Math.min(few, k); wins += s.score[0] > s.score[1];
}
dead.sort((a, b) => a - b);
console.log('viat', bad, '| pelaajia kentällä', (seen / N).toFixed(1), '| vaihtoja', (subs / N).toFixed(1), '| otteluita, joissa joku ei päässyt kentälle', never, '/', N, '| koreja', (base / N).toFixed(1), 'vähimmillään', few, '| kesto s', (secs / N).toFixed(0), '| kotivoitot %', (wins / N * 100).toFixed(0), '| tauko korin jälkeen s: mediaani', dead[dead.length >> 1].toFixed(2), '95 %', dead[dead.length * 0.95 | 0].toFixed(2), '| tulessa % ajasta', (hot / 60 / secs * 100).toFixed(1));
process.exitCode = bad ? 1 : 0;
