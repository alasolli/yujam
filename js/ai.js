// Tekoäly käyttää täsmälleen samaa ohjainta kuin ihminen: palauttaa suunnan ja napit.
import { C, DT, rnd, clamp, hyp, sideOf, hoopX, mateOf, distHoop, nearestOpp, dunkRange, apexT, isThree, strongY, pivotReady, tentReady } from './sim.js';

const SKILL = [0.45, 0.85, 1.2];

export function think(s, i) {
  const p = s.p[i], a = p.ai, b = s.ball, out = { x: 0, y: 0, turbo: false, shoot: false, pass: false, special: false };
  const sk = s.human >= 0 && p.team === s.human ? (s.level ? 0.9 : 1.3) : SKILL[s.level];
  a.think -= DT;
  const tick = a.think <= 0;
  if (tick) a.think = 0.16 + rnd(s) * 0.12;

  if (s.phase === 'score') {
    if (i === s.inb) return go(p, b.x, b.y, out, s.phaseT > 0.3, 0.2);
    const sd = sideOf(s, p.team);
    if (p.team === s.inTeam) return go(p, sd * (-3 + 3 * (i % 2)), 2 + 4 * (i % 2), out, false);
    return go(p, -sd * (4 + (i % 2) * 2), 2.8 + 2.4 * (i % 2), out, true);
  }
  if (b.state === 'held' && b.owner === i) return withBall(s, p, a, out, tick, sk);
  if (b.state === 'held' || b.state === 'pass') {
    const team = b.state === 'held' ? s.p[b.owner].team : s.p[b.to].team;
    if (b.state === 'pass' && b.to === i) return go(p, hoopX(s, p.team), C.hoopY, out, false);
    return team === p.team ? offBall(s, p, a, out, tick) : defend(s, p, a, out, tick, sk);
  }
  return chase(s, p, a, out, tick, sk);
}

function go(p, x, y, out, turbo, stop = 0.35) {
  const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy);
  if (d > stop) { const k = Math.min(1, d / 0.9); out.x = (dx / d) * k; out.y = (dy / d) * k; }
  out.turbo = !!turbo && d > 1.2 && p.turbo > 0.12;
  return out;
}

function withBall(s, p, a, out, tick, sk) {
  if (p.state === 'shot') {
    if (!a.rel) a.rel = apexT(p) + (rnd(s) - 0.55) * 0.3 * (1.35 - sk * 0.8);
    out.shoot = p.t < a.rel;
    return out;
  }
  a.rel = 0;
  if (p.state === 'dip') { out.shoot = true; return out; }
  if (p.state === 'fake') { out.shoot = p.t > 0.6; return out; }
  if (p.state === 'shoulder') { out.shoot = p.t > 0.3; return out; }
  if (p.state === 'turn') { out.special = (p.turns || 0) + 1 < a.turns; out.shoot = !out.special && p.t > 0.5; return out; }
  if (p.state === 'pivot') { out.shoot = p.t > 0.4; out.turbo = p.turbo > 0.1; return out; }
  const hx = hoopX(s, p.team), side = Math.sign(hx), d = distHoop(s, p), o = nearestOpp(s, p);
  const m = s.p[mateOf(p.i)], mo = nearestOpp(s, m), md = distHoop(s, m);
  // puolustaja edessä?
  const ux = (hx - p.x) / (d || 1), uy = (C.hoopY - p.y) / (d || 1);
  let front = null, fd = 9;
  for (const q of s.p) if (q.team !== p.team && q.state !== 'fallen') {
    const f = (q.x - p.x) * ux + (q.y - p.y) * uy, l = Math.abs(-(q.x - p.x) * uy + (q.y - p.y) * ux);
    if (f > 0 && f < fd && l < 1.1) { fd = f; front = q; }
  }
  if (tick) {
    a.wantTurbo = !(s.level === 0 && s.human === 1 - p.team && rnd(s) < 0.6) && p.turbo > 0.25 && (d < (p.moves?.mind === 'scorer' ? 10 : 7.5) || !front) ;
    if (rnd(s) < 0.12) a.lane = rnd(s) < 0.5 ? -1 : 1;
    if (s.phase === 'live' && p.state === 'move') {
      const R = rnd(s), urgent = s.shotClock < 2.5;
      const range = dunkRange(p);
      if (p.moves?.post === 'spin' && pivotReady(s, p) && !p.cd && o.d < 2.4 && R < 0.75) { a.turns = 2 + Math.floor(rnd(s) * 4); out.special = true; return out; } // pyörii 2–5 kierrosta
      if (p.moves?.post === 'fake' && d > 3.4 && (d > 7.2 || R > 0.12)) ; // kauempana olkapääkikka vain silloin tällöin
      else if (pivotReady(s, p) && !p.cd && o.d < 1.5 && R < 0.4) { out.special = true; return out; }
      if (tentReady(s, p) && R < 0.32) { out.shoot = true; aim(p, hx, out); return out; }
      if (d < range && p.turbo > 0.06 && (!front || fd > d * 0.9 ? R < 0.6 : R < 0.075 * sk)) { out.turbo = !(p.moves?.finish === 'hook' && d < 2.8 && rnd(s) < 0.75); out.shoot = true; a.press = 1; aim(p, hx, out); return out; }
      if (d < 2.2 && R < 0.5) { out.shoot = true; aim(p, hx, out); return out; }
      if (p.moves?.shot === 'floater' && d < 7.2 && hyp(p.vx, p.vy) > 4 && R < (d < 5 ? 0.3 : 0.1)) { out.shoot = true; aim(p, hx, out); return out; } // floater täydestä vauhdista
      const three = isThree(s, p.x, p.y, p.team), open = o.d > 1.35;
      const scorer = p.moves?.mind === 'scorer', good = ((p.st.sht - 2) / 8) * (p.moves?.finish === 'scoop' ? 0.8 : 1) * (scorer ? 2 : p.moves?.mind === 'shooter' ? 1.7 : 1); // ajaa mieluummin korin alle
      if (three && d < 7.4 && open && R < 0.6 * good * (p.fire ? 2.5 : 1)) { out.shoot = true; return out; }
      if (!three && d > 3 && open && R < 0.3 * good) { out.shoot = true; return out; }
      if (p.fire && d < 9 && R < 0.3) { out.shoot = true; return out; }
      if (urgent && R < 0.7) { out.shoot = true; return out; }
      const R2 = rnd(s);
      if (m.state === 'move' && mo.d > 1.6 && (md < d - 1.5 || o.d < 1.1) && R2 < (scorer ? 0.12 : 0.24)) { out.pass = true; out.turbo = md < dunkRange(m) && R2 < 0.12 * sk; return out; }
      if (o.d < 1.35 && R2 > 1 - 0.1 * sk && !p.cd) { out.special = true; }
    }
  }
  let y = C.hoopY, x = hx - side * 0.4;
  if (front && fd < 2.6) { // kierrä puolustaja
    if (!a.lane) a.lane = p.y > 4 ? -1 : 1;
    if (p.y < 1) a.lane = 1; if (p.y > 7) a.lane = -1;
    if (p.moves?.hand) a.lane = strongY(s, p); // ei koskaan heikolta puolelta
    x = p.x + side * 1.6; y = clamp(front.y + a.lane * (p.moves?.drive === 'barge' && !p.bumpCd ? 0.7 : 2.4), 0.5, 7.5); // puskija ei juuri kierrä
  } else if (d > 6 && p.moves?.hand) y = clamp(4 - strongY(s, p) * 2, 0.5, 7.5); // tilaa vahvalle puolelle
  else if (d > 6) y = clamp(4 + (p.i % 2 ? 1 : -1) * 1.8, 0.5, 7.5);
  go(p, x, y, out, a.wantTurbo, 0.1);
  return out;
}
const aim = (p, hx, out) => { const dx = hx - p.x, dy = C.hoopY - p.y, d = hyp(dx, dy) || 1; out.x = dx / d; out.y = dy / d; };

const SPOTS = [[5.4, 1.2], [5.4, 6.8], [1.2, 0.5], [1.2, 7.5], [2.2, 2.6], [2.2, 5.4], [6.4, 4]];
function offBall(s, p, a, out, tick) {
  const side = sideOf(s, p.team), hx = hoopX(s, p.team), bh = s.p[s.ball.state === 'held' ? s.ball.owner : s.ball.to];
  if (tick && (rnd(s) < 0.09 || a.spotT !== s.poss)) {
    a.spotT = s.poss;
    let best = -9;
    SPOTS.forEach(([dx, y], k) => { // väljä paikka kaukana pallosta ja puolustajista
      const x = hx - side * dx; let sc = rnd(s) * 1.6 + Math.min(3, hyp(x - bh.x, y - bh.y)) * 0.7;
      for (const o of s.p) if (o.team !== p.team) sc += Math.min(2.5, hyp(x - o.x, y - o.y)) * 0.5;
      if (dx < 3 && dx > 2) sc += p.st.dnk * 0.12; else sc += p.st.sht * 0.1;
      if (sc > best) { best = sc; a.spot = k; }
    });
  }
  const [dx, y] = SPOTS[a.spot];
  return go(p, hx - side * dx, y, out, (p.x - bh.x) * side < -1 && p.turbo > 0.4);
}

function defend(s, p, a, out, tick, sk) {
  const b = s.ball, mate = s.p[mateOf(p.i)], ownX = -hoopX(s, p.team); // kori jota puolustetaan
  const bh = s.p[b.state === 'held' ? b.owner : b.to], other = s.p[mateOf(bh.i)];
  const dMe = hyp(p.x - bh.x, p.y - bh.y), dMate = hyp(mate.x - bh.x, mate.y - bh.y);
  // ihmisen kanssa pelatessa kaveri ottaa sen, jota ihminen ei vartioi
  const human = s.human === p.team;
  if (tick) a.on = mate.state === 'fallen' || (human ? dMe < dMate + (s.bench ? (a.on ? 0.4 : -0.4) : -0.8) : dMe < dMate + (a.on ? 0.6 : -0.6));
  const man = a.on ? bh : other;
  const mdx = ownX - man.x, mdy = C.hoopY - man.y, md = hyp(mdx, mdy) || 1;
  const gap = a.on ? 0.95 : Math.min(md * 0.5, 3);
  let tx = man.x + (mdx / md) * gap + man.vx * 0.12, ty = man.y + (mdy / md) * gap + man.vy * 0.1;
  const beaten = Math.abs(p.x - ownX) > Math.abs(man.x - ownX) + 0.3;
  go(p, tx, ty, out, beaten || hyp(tx - p.x, ty - p.y) > 3, 0.15);
  const d = hyp(p.x - bh.x, p.y - bh.y);
  // hypyt
  if (bh.state === 'shot' || bh.state === 'dunk' || bh.state === 'layup') {
    if (!a.react) a.react = rnd(s) < 0.45 + 0.3 * sk ? 0.05 + rnd(s) * 0.28 * (1.5 - sk) : 9;
    const near = bh.state === 'dunk' ? hyp(p.x - ownX, p.y - C.hoopY) < 1.9 : d < 1.7;
    if (bh.t > a.react && near && p.state === 'move') { out.shoot = true; a.react = 9; }
    if (bh.state === 'dunk') go(p, ownX - Math.sign(ownX) * 0.7, C.hoopY, out, true, 0.1);
  } else a.react = 0;
  if (tick && d < 1.3 && (bh.state === 'move' || bh.state === 'pivot' || bh.state === 'turn' || bh.state === 'shoulder' || bh.state === 'fake') && b.state === 'held' && !p.cd) {
    const R = rnd(s);
    if (p.moves?.trick && !p.trickCd && distHoop(s, bh) < 4.5 && R < 0.2) out.pass = true;
    else if (R < 0.055 * sk && p.turbo > 0.5) { out.pass = true; out.turbo = true; out.x = bh.x - p.x || 0.1; }
    else if (R < 0.2 * sk) { out.pass = true; out.turbo = false; }
  }
  return out;
}

function chase(s, p, a, out, tick, sk) {
  const b = s.ball, mate = s.p[mateOf(p.i)];
  a.rel = 0; a.react = 0;
  // mihin pallo putoaa
  const t = (b.vz + Math.sqrt(Math.max(0, b.vz * b.vz + 28 * Math.max(0, b.z - 1.6)))) / 14;
  const side = Math.sign(b.x) || 1;
  let lx = b.x + b.vx * Math.min(t, 1.2), ly = b.y + b.vy * Math.min(t, 1.2);
  if (b.state === 'shot') { const hx = Math.sign(b.vx || side) * C.hoopX; lx = hx - Math.sign(hx) * (1.1 + 0.5 * (p.i % 2)); ly = C.hoopY + (p.i < 2 ? 0.8 : -0.8) * (p.i % 2 ? 1 : -1); }
  lx = clamp(lx, -C.hl, C.hl); ly = clamp(ly, 0.3, 7.7);
  const me = hyp(p.x - lx, p.y - ly), ma = hyp(mate.x - lx, mate.y - ly);
  const mine = me <= ma || mate.state === 'fallen' || b.state === 'shot';
  if (mine) go(p, lx, ly, out, p.turbo > 0.3 && b.state !== 'shot', 0.1);
  else go(p, lx - sideOf(s, p.team) * 3, C.hoopY + (ly > 4 ? -2 : 2), out, false);
  const d = hyp(p.x - b.x, p.y - b.y);
  if (b.state === 'loose' && b.z > 2.3 && b.z < 4 && b.vz < 1.5 && d < 1 && rnd(s) < 0.12 * sk) out.shoot = true;
  return out;
}
