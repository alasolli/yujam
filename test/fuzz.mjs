// Ihmispelaaja painelee satunnaisesti tai ei tee mitään: peli ei saa jumittua eikä hajota.
import { newGame, step } from '../js/sim.js'; import { think } from '../js/ai.js'; import { PLAYERS } from '../js/characters.js';
let bad = 0, longest = 0; const idle = {};
for (let g = 0; g < 60; g++) {
  const s = newGame({ stats: PLAYERS.slice(g % 5, g % 5 + 4).map((c) => c.st), seed: g, human: 0, level: g % 3 }); let n = 0, inp = {}, still = 0, sig = '';
  while (s.phase !== 'over' && n < 60 * 1500) {
    if (g % 3 && n % 9 === 0) inp = { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, turbo: Math.random() < 0.5, shoot: Math.random() < 0.3, pass: Math.random() < 0.2, special: Math.random() < 0.15 };
    step(s, s.p.map((p) => (p.i === s.ctrl ? (g % 3 ? inp : idle) : think(s, p.i)))); n++;
    const k = s.phase + s.clock.toFixed(2); still = k === sig ? still + 1 : 0; sig = k; if (still > longest) longest = still;
    if (!s.p.every((p) => Number.isFinite(p.x + p.y + p.z)) || !Number.isFinite(s.ball.x + s.ball.z)) { console.log('NaN', g, n); bad++; break; }
    if (still > 600) { console.log('JUMI', g, s.phase, s.phaseT, s.clock, s.ball, s.p.map((p) => p.state), s.inb); bad++; break; }
  }
  if (n >= 60 * 1500) { console.log('PITKÄ', g, s.q, s.score); bad++; }
}
console.log('viat', bad, 'pisin seisaus s', (longest / 60).toFixed(1));
