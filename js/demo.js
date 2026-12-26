// Demo-moodi: hahmon liikkeet yksi kerrallaan ja kahden tekoälyjoukkueen ottelu katseltavaksi.
// Liike on oikea pelitilanne valmiiksi kirjoitetulla ohjauksella, joten se näyttää samalta kuin pelissä.
// Jokainen askel jää muistiin, ja siksi kuvaa voi hidastaa, pysäyttää ja kelata kumpaankin suuntaan.
import { newGame, step, give, DT, C, clamp, hyp, hoopX, sideOf, distHoop, dunkRange, apexT, SHOULDER, FAKE, PIVOT, MEGA } from './sim.js';
import { think } from './ai.js';
import { PLAYERS, playerById } from './characters.js';
import { pose } from './rig.js';

const KEEP = 900; // ottelusta muistissa 15 s
const LOOSE = { x: 3, y: 7.2, z: C.ballR };
const ev = (type, f = () => true) => (e) => e.type === type && f(e);
const scored = (kind) => ev('score', (e) => e.i === 0 && (!kind || e.kind === kind));
const release = (s, p) => (p.state === 'shot' ? p.t < apexT(p) : true); // päästää irti hypyn huipulla
const dir = (p, x, y) => { const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy); return d < 0.1 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d }; };
const toHoop = (s, p) => dir(p, hoopX(s, p.team), C.hoopY);

const SHOTS = { floater: 'Floateri vauhdista', squat: 'Syväkyykystä varpaille', low: 'Matala heitto', brow: 'Heitto otsalta', behind: 'Heitto pään takaa', stiff: 'Kankea heitto', push: 'Tukeva heitto maasta', planted: 'Jarrutus ja kierreheitto' };
const FINISH = { hook: 'Koukku', tentacle: 'Lonkeroheitto', scoop: 'Alakautta sisään', bag: 'Pussitus', push: 'Tukeva heitto korin alta', power: 'Voimalla korin alta', 2: 'Kaksin käsin korille' };
const POST = { pivot: 'Pivot ja tömistys', spin: 'Pivot, kolme käännöstä', shoulder: 'Olkapäällä tilaa', fake: 'Olkapääkikka' };
const POST_END = { pivot: PIVOT.end, shoulder: SHOULDER.end, fake: FAKE.end };
const GUARD = { innocent: 'Viaton puolustus', tentacle: 'Lonkeropuolustus', wide: 'Leveä puolustus', wall: 'Muuripuolustus' };
const DUNKS = { twohand: 'kaksin käsin', tomahawk: 'yhdellä kädellä', windmill: 'tuulimylly', spin: 'pyörähdys', heli: 'helikopteri', cannon: 'tykinlaukaus', legs: 'jalkojen välistä', twister: 'kaksi kierrosta', flip: 'voltti' };

// Liike: at/mate/foe/foe2 = aloituspaikat, ball = kenellä pallo on (0 = katseltava hahmo, 1 = kaveri, 2 = vastustaja, -1 = irti),
// in(s, p, t, v) = hahmon ohjaus, inFoe/inMate = muiden, want = tapahtuma, jonka pitää toteutua, tail = kuinka kauan sen jälkeen katsotaan,
// len = enimmäiskesto, own = hahmon oma tavaramerkki, vs = haluttu vastustaja. v on kokeilun numero: sillä haetaan sopiva ajoitus.
export function clipsFor(c) {
  const m = c.moves || {}, P = { st: c.st, moves: m }, fl = m.shot === 'floater', noDunk = fl || ['scoop', 'bag', 'push'].includes(m.finish), out = [];
  const add = (id, name, own, o) => out.push({ id, name, own: !!own, len: 6, tail: 1.3, ball: 0, ...o });
  const shoot = (s, p, t, at) => ({ shoot: t > at && release(s, p) });
  add('shot', SHOTS[m.shot] || (m.plain ? 'Ihan tavallinen heitto' : 'Hyppyheitto'), m.shot || m.plain, fl
    ? { at: [0.5, 4.8], in: (s, p, t) => ({ ...(t > 0.4 && p.state === 'move' && s.ball.owner === 0 ? { ...toHoop(s, p), turbo: true } : {}), shoot: p.x > 4.6 && release(s, p) }), want: scored('float') }
    : m.shot === 'planted' ? { at: [0.2, 4.6], in: (s, p, t) => ({ ...(t > 0.4 && p.state === 'move' && s.ball.owner === 0 ? { ...toHoop(s, p), turbo: true } : {}), shoot: p.x > 3.6 && release(s, p) }), want: scored('jump') }
    : { at: [4.9, 3.4], in: (s, p, t) => shoot(s, p, t, 0.8), want: scored('jump') });
  if (m.shot === 'planted') add('stand', 'Sama heitto paikaltaan', true, { at: [4.9, 3.4], in: (s, p, t) => shoot(s, p, t, 0.8), want: scored('jump') });
  add('lay', fl ? 'Floateri korin alta' : FINISH[m.finish] || (m.drive === 'barge' ? 'Puskee korille, polvi ylös' : m.plain ? 'Peruskori' : 'Korin alta'), !fl && (m.finish || m.plain || m.drive === 'barge'), {
    at: [3.6, 2.6], foe: m.finish === 'tentacle' ? [8.7, 4.3] : null,
    in: (s, p) => ({ ...(p.state === 'move' && s.ball.owner === 0 ? toHoop(s, p) : {}), shoot: s.ball.owner === 0 && distHoop(s, p) < 2.6 && release(s, p) }), want: scored(fl ? 'float' : m.shot === 'push' ? 'jump' : 'layup') });
  if (!noDunk) {
    const far = dunkRange(P) * 0.96, k = far / 5, big = m.dunk === 'mega', one = !big && (m.finish === 2 || m.finish === 'power');
    const kinds = big ? MEGA : one ? ['twohand'] : [...new Set(['twohand', ...(k > 0.75 ? ['spin', 'heli', 'tomahawk'] : k > 0.4 ? ['tomahawk', 'windmill', 'spin'] : ['tomahawk'])])];
    for (const kind of kinds) {
      const d = kind === 'twohand' && !one ? 1.95 : far;
      add('dunk-' + kind, 'Donkki, ' + DUNKS[kind], big, { at: [9.6 - d - 3.6, 4.6], in: (s, p) => ({ ...(p.state === 'move' && s.ball.owner === 0 ? toHoop(s, p) : {}), turbo: true, shoot: s.ball.owner === 0 && distHoop(s, p) < d }), want: ev('score', (e) => e.i === 0 && e.dk === kind) });
    }
    const a = Math.max(1.4, dunkRange(P) * 0.85);
    add('alley', 'Alley-oop', false, { at: [9.6 - a, 5], mate: [9.6 - a - 3.4, 6.6], ball: 1, inMate: (s, p, t) => ({ pass: t > 0.8, turbo: t > 0.8 }), want: ev('score', (e) => e.i === 0 && e.alley) });
  }
  if (m.post) add('post', POST[m.post], true, { at: [7.2, 3.8], foe: [m.post === 'shoulder' ? 8.2 : 7.9, 4.3], in: (s, p, t) => m.post === 'spin' ? { special: (t > 0.7 && t < 0.8) || (p.state === 'turn' && p.turns < 2), shoot: p.state === 'turn' ? p.turns > 2 : p.state === 'shot' && release(s, p) } : ({ special: t > 0.7 && t < 0.8, shoot: (p.state !== 'move' && p.state !== 'shot' && t > 0.7 + POST_END[m.post] - 0.15) || p.state === 'shot' && release(s, p) }), saw: m.post === 'fake' ? ev('fooled') : null, want: scored() });
  if (m.post === 'fake') add('fakefar', 'Olkapääkikka kauempaa', true, { at: [4.6, 3.2], foe: [5.7, 3.6], in: (s, p, t) => ({ special: t > 0.7 && t < 0.8, shoot: (p.state === 'fake' && p.t > 0.6) || (p.state === 'shot' && release(s, p)) }), saw: ev('fooled'), want: scored() });
  if (m.drive === 'tank') add('tank', 'Etenee kuin tankki', true, { at: [-3, 4], foe: [2.6, 4.1], in: (s, p, t) => (t > 0.4 && p.x < 6 ? { x: 1, turbo: true } : {}), want: ev('bump', (e) => e.i === 0) });
  if (m.drive === 'barge') add('barge', 'Puskee puolustajan ohi', true, { at: [-1, 4], foe: [2.6, 4.12], in: (s, p, t) => (t > 0.4 && p.x < 7 ? { x: 1, turbo: t > 0.8 } : {}), want: ev('bump', (e) => e.i === 0) });
  if (m.trick === 'thumb') add('thumb', 'Peukalokikka', true, { at: [-8.2, 4], foe: [-7, 4], ball: 2, in: (s, p, t) => ({ pass: t > 0.6 && t < 0.7 }), want: ev('thumb'), tail: 1.4 });
  if (m.kin) add('kin', 'Veljessyöttö', true, { at: [5, 2.2], mate: [1.6, 5.6], ball: 1, kin: m.kin, inMate: (s, p, t) => ({ pass: t > 0.7 }), in: (s, p, t) => shoot(s, p, t, 1.7), saw: ev('kin'), want: scored() });
  if (m.drive === 'bull') add('bull', 'Ei pysähdy puolustajaan', true, { at: [-1, 4], foe: [2.4, 4.15], in: (s, p, t) => (t > 0.4 && p.x < 7 ? { x: 1, turbo: t > 1 } : {}), want: ev('plow', (e) => e.i === 0) });
  if (m.guard === 'wall') add('wall', 'Kuljettaja törmää muuriin', true, { at: [-6, 4], foe: [-2.6, 4.05], ball: 2, in: (s, p, t) => ({ y: t > 0.5 ? clamp((s.p[2].y - p.y) * 5, -1, 1) : 0 }), inFoe: (s, p, t) => (t > 0.5 ? { x: -1 } : {}), want: ev('wall', (e) => e.i === 0) });
  if (m.temper) add('huff', 'Riisto ja puhina', true, { at: [-0.5, 4], foe: [0.6, 4.1], inFoe: (s, p, t) => (s.ball.owner === 2 ? { x: 1, y: 0.3 } : { pass: t > 0.7 && t < 0.8 }), want: (e, s) => e.type === 'steal' && e.from === 0 && s.ball.owner === 2, tail: 1.8 });
  if (m.rant) add('rant', 'Ohi ja huuto', true, { at: [4.9, 3.4], in: (s, p, t) => shoot(s, p, t, 0.8), want: ev('miss', (e) => e.i === 0), tail: 2.3 });
  if (m.yell) add('yell', 'Hyökkäyshuuto', true, { at: [-7, 3], mate: [-4.6, 6.4], ball: 1, in: (s, p, t) => { if (!s.yellN) { s.yellN = 1; s.yellAt = 0.7; s.yellBy = 0; } return t > 0.5 && p.x < 3 ? { x: 1 } : {}; }, inMate: (s, p, t) => (t > 0.5 && p.x < 4 ? { x: 1 } : {}), want: ev('yell'), tail: 2.4 });
  add('guard', GUARD[m.guard] || 'Puolustusasento', m.guard, { at: [-5.6, 4], foe: [-3.9, 4], ball: 2, len: 4.2,
    in: (s, p, t) => (t < 1.4 ? {} : dir(p, s.p[2].x - 1.6, s.p[2].y)), inFoe: (s, p, t) => (t < 1.4 ? {} : { y: Math.sin((t - 1.4) * 2.4) * 0.9, x: 0 }) });
  add('run', 'Seisominen ja juoksu', ['steady', 'stiff', 'low', 'block'].includes(m.gait), { at: [-5, 4], mate: [0, 7.4], ball: 1, len: 4.2, in: (s, p, t) => (t > 0.9 && p.x < 8 ? { x: 1, turbo: t > 1.8 } : {}) });
  add('drib', 'Kuljetus', false, { at: [-5, 4], len: 4.2, in: (s, p, t) => (t > 0.9 && p.x < 7 ? { x: 1, turbo: t > 1.8 } : {}) });
  add('spin', 'Pyörähdys ohi', false, { at: [-1.5, 4], foe: [2.4, 4.2], len: 2.4, in: (s, p, t) => ({ x: t > 0.4 && t < 1.9 ? 1 : 0, special: p.x > 1.2 }), want: ev('spin'), tail: 1 });
  add('pass', 'Syöttö', false, { at: [0.5, 3.4], mate: [4.6, 5.6], in: (s, p, t) => ({ pass: t > 0.8 }), want: ev('catch'), tail: 0.8 });
  add('block', 'Torjunta', false, { at: [m.hop < 0.6 ? -7.75 : -8.1, 4], foe: [-7, 4], ball: 2, vs: 'ja-murant', in: (s, p, t, v) => ({ shoot: s.p[2].state === 'shot' && s.p[2].t > 0.03 * (v % 12) }), inFoe: (s, p, t) => ({ shoot: t > 0.8 && (m.hop < 0.6 ? !(p.state === 'shot' && p.t > 0.13) : release(s, p)) }), want: ev('block', (e) => e.i === 0) });
  add('steal', 'Riisto', false, { at: [-5.1, 4], foe: [-3.9, 4], ball: 2, in: (s, p, t) => ({ pass: t > 0.8 && t < 0.9 }), want: ev('steal', (e) => e.i === 0) });
  add('shove', 'Tönäisy', false, { at: [-6, 4], foe: [-4, 4], ball: 2, in: (s, p, t) => ({ turbo: true, pass: t > 0.7 && t < 0.8 }), want: ev('nudge', (e) => e.i === 0), tail: 1.2 });
  add('whiff', 'Tönäisy ohi', false, { at: [-6.6, 4], foe: [-4, 4], ball: 2, in: (s, p, t) => ({ turbo: true, pass: t > 0.7 && t < 0.8 }), inFoe: (s, p, t) => (t > 0.72 ? { x: 0.4, y: 1, turbo: true } : {}), want: ev('whiff', (e) => e.i === 0), tail: 1.2 });
  add('fall', 'Kaatuminen', false, { at: [0, 4], mate: [5, 7], foe: [2, 4], ball: 1, vs: 'baroll-malone', inFoe: (s, p, t) => ({ turbo: true, pass: t > 0.7 && t < 0.8 }), want: ev('shove', (e) => e.to === 0), tail: 2 });
  add('cheer', m.cheer === 'star' ? 'Tähden tuuletus' : m.plain ? 'Pieni peukku' : 'Tuuletus', m.cheer || m.plain, { at: [0, 4], ball: -1, over: [1, 0], len: 3.6 });
  add('sad', 'Tappion hetki', false, { at: [0, 4], ball: -1, over: [0, 1], len: 2.6 });
  return out.sort((a, b) => b.own - a.own);
}

const inputs = (clip, s, v) => { const t = s.t, f = (k, i) => (clip[k] ? clip[k](s, s.p[i], t, v) : {}); return [f('in', 0), f('inMate', 1), f('inFoe', 2), {}]; };
function build(c, clip, seed) {
  const rest = PLAYERS.filter((p) => p !== c), kin = clip.kin && rest.find((p) => p.moves?.kin === clip.kin);
  const foe = (clip.vs && rest.find((p) => p.id === clip.vs)) || rest.find((p) => p.id === (clip.vs ? 'baroll-malone' : 'james-herrden')) || rest[0];
  const mate = kin || rest.find((p) => p !== foe), foe2 = rest.find((p) => p !== foe && p !== mate), pl = [c, mate, foe, foe2];
  const s = newGame({ stats: pl.map((p) => p.st), moves: pl.map((p) => p.moves), seed: seed * 7919 + 1, human: -1 });
  const away = clip.at[0] < -5 ? 10.6 : -10.6; // sivulliset kentän toiseen päähän, pois kuvasta
  [clip.at, clip.mate || [away, 7.3], clip.foe || [away, 0.8], [away, 5.6]].forEach(([x, y], i) => Object.assign(s.p[i], { x, y, face: sideOf(s, i >> 1) }));
  s.phase = 'live';
  if (clip.ball >= 0) give(s, s.p[clip.ball]); else Object.assign(s.ball, LOOSE, { vx: 0, vy: 0, vz: 0 });
  if (clip.over) { s.phase = 'over'; s.score = clip.over; s.ball.state = 'dead'; }
  return { s, pl };
}
// Kokeilee siemenlukuja, kunnes haluttu tapahtuma toteutuu. Palauttaa alkutilan ja askelten määrän.
export function find(c, clip) {
  let last;
  for (let v = 0; v < 400; v++) {
    const { s, pl } = build(c, clip, v); let n = 0, end = clip.want ? Infinity : clip.len, saw = !clip.saw;
    while (s.t < Math.min(end, clip.len + (end < Infinity ? clip.tail : 0))) {
      step(s, inputs(clip, s, v)); n++;
      for (const e of s.ev) { if (clip.saw?.(e)) saw = true; if (end === Infinity && saw && clip.want(e, s)) end = s.t + clip.tail; }
    }
    last = { ...build(c, clip, v), pl, n, v, ok: end < Infinity };
    if (last.ok) return last;
  }
  return last;
}

const copy = (o) => JSON.parse(JSON.stringify(o));
const newAn = (i) => ({ P: pose({}), phase: 0, drib: i * 0.3, time: i, speed: 0 });

export class Demo {
  constructor(R) { this.R = R; this.frames = []; this.pos = 1; this.focus = 0; this.near = true; this.ended = false; this.passed = 1; }
  get S() { return this.frames[Math.min(this.frames.length - 1, Math.ceil(this.pos))].s; }
  get length() { return this.frames.length - 1; }
  reset(s, pl, teams) {
    const R = this.R; R.crew([]); R.chars = pl; R.names = pl.map((c) => c.name); R.teams = teams; R.say = null; R.rantN = 0; this.quiet();
    this.s = s; this.frames = []; this.an = [0, 1, 2, 3].map(newAn); this.say = null; this.cam = null;
    s.ev.length = 0; for (let i = 0; i < 40; i++) this.record(); // asennot asettuvat ennen ensimmäistä kuvaa
    this.frames.splice(0, 38); this.pos = this.passed = 1; this.ended = false;
  }
  clip(c, clip, teams) { // koko liike lasketaan heti, jotta aikajana on valmis
    this.match = null; this.focus = 0; const f = find(c, clip); this.reset(f.s, f.pl, teams); this.ok = f.ok;
    for (let i = 0; i < f.n; i++) { step(this.s, inputs(clip, this.s, f.v)); this.record(); }
    this.ended = true;
  }
  game(four, teams, seed) {
    const pl = four.map(playerById); this.match = [four, teams];
    this.reset(newGame({ stats: pl.map((c) => c.st), moves: pl.map((c) => c.moves), seed, human: -1 }), pl, teams);
  }
  quiet() { const R = this.R; R.parts = []; R.calls = []; R.trail = []; R.shake = R.flash = 0; R.cam.cine = 0; R.net = { 1: 0, '-1': 0 }; R.rim = { 1: 0, '-1': 0 }; }
  record() { // askeleen tila, asennot, puhekupla ja kamera talteen
    const { R, s } = this, f = { drib: 0, rant: 0 }, on = R.onDribble; R.an = this.an; R.say = this.say; R.onDribble = () => { f.drib = 1; };
    for (const e of s.ev) R.mood(e, s);
    if (R.say) { const t = R.say.t; R.say.t += DT; if (t < 0.001 && R.say.t >= 0.001) f.rant = R.say.snd; if (R.say.t > R.say.dur) R.say = null; }
    for (const p of s.p) R.animate(s, p, DT);
    R.onDribble = on; this.say = R.say;
    const b = s.ball, o = b.owner >= 0 ? s.p[b.owner] : null, air = o?.state === 'dunk';
    const to = { b: b.x + (o ? sideOf(s, o.team) * 1.3 + o.vx * 0.18 : 0), up: clamp((Math.max(air ? o.z + 2.7 : 0, Math.min(b.z, 6)) - 3.35) * 0.155, 0, 0.42), p: s.p.map((p) => [p.x + p.vx * 0.1, p.y, p.z * 0.6]) };
    const c = this.cam ||= copy(to), k = (r) => 1 - Math.exp(-DT * r); c.b += (to.b - c.b) * k(4.2); c.up += (to.up - c.up) * k(7);
    c.p.forEach((q, i) => q.forEach((_, j) => { q[j] += (to.p[i][j] - q[j]) * k(j ? 6 : 9); }));
    this.frames.push({ ...f, s: copy(s), an: copy(this.an), say: this.say && { ...this.say }, cam: copy(c) });
    if (this.match && this.frames.length > KEEP) { this.frames.shift(); this.pos = Math.max(1, this.pos - 1); this.passed--; }
  }
  seek(p) { this.pos = clamp(p, 1, this.length); this.passed = Math.ceil(this.pos); this.quiet(); }
  // dt = pelin aikaa. onPass(kuva) kutsutaan kerran jokaisesta ohitetusta askeleesta. Palauttaa false, kun liike on lopussa.
  play(dt, onPass) {
    let to = this.pos + dt / DT;
    while (!this.ended && to > this.length) {
      const n = this.frames.length; step(this.s, this.s.p.map((p) => think(this.s, p.i))); this.record(); if (this.frames.length === n) to--;
    }
    this.pos = Math.max(1, Math.min(to, this.length));
    for (; this.passed < Math.ceil(this.pos); ) { const f = this.frames[++this.passed]; const s = this.match ? f.s : { ...f.s, human: 0 }; for (const e of f.s.ev) this.R.event(e, s); onPass(f); }
    return !(this.ended && to >= this.length);
  }
  // cx = ruudun kohta, johon kohde asetetaan
  draw(dt, raw, cx) {
    const { R, frames } = this, k = clamp(Math.ceil(this.pos), 1, this.length), a = clamp(this.pos - k + 1, 0, 1), f = frames[k], g = frames[k - 1], mix = (x, y) => x + (y - x) * a;
    R.an = copy(g.an); R.say = f.say && { ...f.say, loud: 1 };
    const s = { ...f.s, p: f.s.p.map((p) => ({ ...p, t: p.t < 0 ? p.t - DT * (1 - a) : Math.max(0, p.t - DT * (1 - a)) })) }; // hidastuksessa asento etenee myös askelten välissä
    const prev = { p: g.s.p.map((p) => [p.x, p.y, p.z]), b: [g.s.ball.x, g.s.ball.y, g.s.ball.z] }, c = f.cam, d = g.cam, q = c.p[this.focus], r = d.p[this.focus];
    const lim = Math.max(0, C.hl + 1.3 - R.W / 2 / (2.85 * R.H / 17.3));
    const view = this.near ? { cx, x: mix(r[0], q[0]), y: mix(r[1], q[1]), z: mix(r[2], q[2]) + 1.05 * R.chars[this.focus].look.height + 0.1, up: 0, zoom: 1.75 } : { cx: R.W / 2, x: clamp(mix(d.b, c.b), -lim, lim), y: 4, z: 1, up: mix(d.up, c.up), zoom: 1 };
    R.draw(s, prev, a, dt, { raw: 0, view, adt: a * DT });
  }
}
