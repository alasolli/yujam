// Kaksi arvottua joukkuetta kaikista pelaajista. Voimatasoja ei tasata: epätasaisimmassakin jaossa vahvempi voittaa noin kaksi kolmesta.
import { PLAYERS, playerById } from './characters.js';

// Sukulaiset (moves.kin) samaan joukkueeseen ja peräkkäin vaihtojonoon.
export function splitTeams(rnd = Math.random) {
  const groups = new Map(); for (const p of PLAYERS) { const g = p.moves?.kin || p.id; groups.set(g, [...(groups.get(g) || []), p.id]); }
  const home = [], away = [];
  for (const [, g] of [...groups.values()].map((v) => [rnd(), v]).sort((a, b) => b[1].length - a[1].length || a[0] - b[0])) (home.length <= away.length ? home : away).push(...g);
  // arvottu järjestys joukkueen sisällä, sukulaiset yhä vierekkäin
  const mix = (l) => { const key = {}; for (const a of l) key[playerById(a).moves?.kin || a] ??= rnd(); return l.sort((a, b) => key[playerById(a).moves?.kin || a] - key[playerById(b).moves?.kin || b]); };
  mix(home); mix(away);
  return rnd() < 0.5 ? { home, away } : { home: away, away: home };
}
