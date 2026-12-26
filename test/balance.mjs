// Tekoäly vastaan tekoäly ilman piirtoa: tasapaino ja jumien etsintä.
import { newGame, step, DT } from '../js/sim.js';
import { think } from '../js/ai.js';
import { PLAYERS } from '../js/characters.js';
const N = +process.argv[2] || 100, tot = {}; let pts = [0, 0], secs = 0, stuck = 0, wins = [0, 0], maxHold = 0;
const box = { pts: 0, dunk: 0, three: 0, blk: 0, stl: 0, shove: 0, fga: 0, fgm: 0 };
for (let g = 0; g < N; g++) {
  const four = [0, 1, 2, 3].map((k) => PLAYERS[(g * 3 + k * (1 + 2 * (g % 2))) % PLAYERS.length]);
  const s = newGame({ stats: four.map((c) => c.st), moves: four.map((c) => c.moves), seed: g * 77 + 1, human: -1, level: 1 });
  let n = 0;
  while (s.phase !== 'over' && n < 60 * 900) {
    step(s, s.p.map((p) => think(s, p.i))); n++;
    for (const e of s.ev) { const k = e.type === 'score' ? 'score:' + e.kind + (e.pts === 3 ? '3' : '') : e.type; tot[k] = (tot[k] || 0) + 1; }
    for (const p of s.p) if (![p.x, p.y, p.z, s.ball.x, s.ball.z].every(Number.isFinite)) throw Error('NaN ' + g + ' ' + n);
  }
  if (s.phase !== 'over') { stuck++; console.log('STUCK', g, s.phase, s.ball, s.p.map((p) => p.state)); }
  secs += n * DT; pts[0] += s.score[0]; pts[1] += s.score[1]; wins[s.score[0] > s.score[1] ? 0 : 1]++;
  for (const p of s.p) for (const k in box) box[k] += p.box[k];
}
console.log('stuck', stuck, 'avg', pts.map((v) => (v / N).toFixed(1)), 'wins', wins, 'realtime s', (secs / N).toFixed(0));
console.log('per game', Object.fromEntries(Object.entries({ ...tot }).map(([k, v]) => [k, +(v / N).toFixed(1)])));
console.log('FG%', (box.fgm / box.fga).toFixed(2));
