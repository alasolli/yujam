// Pelilogiikka. Ei piirtoa, ei ääntä, ei selainta: tila on pelkkää dataa (JSON),
// askel on kiinteä 1/60 s ja satunnaisuus tulee tilan omasta siemenluvusta.
// Sama syöte antaa siis aina saman pelin, mitä verkkopeli myöhemmin tarvitsee.
import { TUNE } from './tuning.js';

export const DT = 1 / 60;
export const C = { hl: 11, d: 8, hoopX: 9.6, hoopY: 4, rimZ: 3.05, rimR: 0.38, boardX: 10.2, ballR: 0.17, three: 5.8, corner: 3.35 };
const REACH = 2.25, reach = (p) => p.moves?.reach || 0; // reach = pitkän pelaajan lisäulottuvuus metreinä
export const HOOK_T = 0.36, DIP_T = 0.3; // koukun ja syväkyykyn kesto
export const SCOOP_T = 0.32; // alakautta vietävän pallon irtoamishetki
const SCOOP = { bonus: 0.13, block: 0.3 }; // lisätarkkuus ja torjunnan vaikeus: pallo kulkee käsien alta
export const BAG = { T: 0.34, bonus: 0.12, block: 0.22 }; // pussitus: pallo tiputetaan ylhäältä sisään; irtoamishetki, lisätarkkuus, torjunnan vaikeus
export const SHOULDER = { hit: 0.16, end: 0.42, reach: 1.5, pow: 8 }; // olkapäätyöntö: osumahetki, kesto, ulottuvuus ja kuinka lujaa puolustaja siirtyy
export const FAKE = { cock: 0.3, bite: 0.44, back: 0.64, end: 0.86, near: 2.3, range: 7.6, auto: 3.4, reach: 2, luck: 0.75 }; // olkapääkikka: viritys taakse, syöksy eteen, paluu; near = kuinka lähellä puolustajan pitää olla, auto = tätä lähempää heittonappi tekee kikan itse, luck = kuinka usein puolustaja menee halpaan
export const PUSH = { T: 0.36, flat: 0.05, end: 0.62, hold: 0.4, near: 0.3, bonus: 0.13, block: 0.28, guard: 0.12 }; // tukeva työntö maasta: paras hetki, kuinka kauan se kestää, myöhäisin irrotus, saattamisen kesto, lisätarkkuus korin alla ja muualla, torjunnan ja riiston vaikeus (iso vartalo on välissä)
export const PIVOT = { stomp: 0.2, end: 0.6, range: 3.4, seal: 0.7 }; // kolme tömähdystä; seal = kuinka kauan puolustaja jää selän taakse
export const TENT = { T: 0.52, range: 3.6, near: 1.9 }; // lonkeroheitto: kesto, kantama ja milloin puolustaja on lähellä
export const TURN = { fake: 0.24, turn: 0.48, end: 0.66, reach: 1.5, bite: 0.6, again: 0.3, range: 4.2, base: 2, max: 6, cd: 0.35 }; // harhautus, käännös tukijalan ympäri, askel läpi; bite = kuinka usein puolustaja menee halpaan, again = sama joka lisäkierroksella
// Kierroksia tulee base kappaletta napautuksesta ja enintään max, kun nappia pitää pohjassa tai painaa uudelleen; range = kuinka kaukaa korista
export const YELL = { say: 0.3, gap: 3, max: 2, wait: 0.5 }; // hyökkäyshuuto: todennäköisyys omassa hyökkäyksessä, vähintään joka monesko hyökkäys, enintään ottelussa, viive pallon noudosta
export const KIN = { t: 2.5, shot: 0.06, say: 0.15, cd: 40 }; // sukulaissyöttö: kuinka kauan heitto on tarkempi, kuinka paljon, tekstin todennäköisyys ja tauko
export const MAD = { t: 1.5, cd: 20, speed: 1.05, shove: 0.1, shot: 0.05 }; // kiehahdus riiston jälkeen: kesto, tauko ennen seuraavaa, lisävauhti, lujempi tönäisy ja huonompi heitto
export const BULL = { hold: 0.6, say: 0.1, cd: 9 }; // tönäisy ei kaada, kuinka pitkä puskeminen näytetään, tekstien tauko
export const isMad = (s, p) => (p.mad || 0) > s.t;
const anger = (s, i) => { const p = s.p[i]; if (p?.moves?.temper && s.t > (p.madCd || 0)) { p.mad = s.t + MAD.t; p.madCd = s.t + MAD.cd; emit(s, 'mad', { i }); } };
export const PLANT = { T: 0.44, flat: 0.05, end: 0.72, hold: 0.4, bonus: 0.13, block: 0.25 }; // tukeva heitto maasta: paras hetki, kuinka kauan se kestää, myöhäisin irrotus, kuinka kauan käsi jää saattamaan, lisätarkkuus, torjunnan vaikeus (nopea ja kierteinen pallo)
export const BRAKE = { T: 0.34, v: 2.4, keep: 0.89 }; // jarrutus juoksusta ennen tukevaa heittoa: kesto, tätä kovemmasta vauhdista, paljonko vauhdista jää askeleessa (liuku noin metri)
export const BARGE = { v: 4.2, cd: 7, show: 0.4, keep: 0.86 }; // puskeminen: vähimmäisvauhti, tauko, kuinka pitkään olkapää näkyy, kuinka paljon vauhtia jää
export const MEGA = ['cannon', 'legs', 'twister', 'flip']; // tykkidonkit: ladattu suora käsi, pallo jalkojen välistä, kaksi kierrosta, voltti
const MEGA_RISK = 0.26; // pitkä lento antaa torjujalle aikaa
// Vaihdot (vain kun pelissä on kaksi täyttä joukkuetta): korin tehneestä joukkueesta vaihtuvat molemmat
export const SUBS = { at: 0.45, max: 2.6, bench: 8.55, gap: 0.78, first: 1.0, jog: 4.6, fire: 2 }; // vaihdon hetki korista, viimeistään, penkin paikka y-akselilla, istumaväli, ensimmäinen paikka keskiviivasta, hölkkävauhti, monesta omasta korista putkeen syttyy (vuorossa ehtii tehdä vain yhden, joten putki ja tuli säilyvät penkillä)
// Tönäisy yleensä vain horjuttaa. Nurin kaatuu harvoin: kun kuljettaja juoksee päin tai tönäisijä on selvästi vahvempi. Hakkaaminen väsyttää ja huti vie tasapainon.
export const NUDGE = { knock: 0.04, headon: 0.2, str: 0.045, max: 0.6, loose: 0.07, push: 4.2, tire: 0.16, off: 0.5, after: 0.2 }; // kaatumisen todennäköisyys, lisä päin juoksevasta, lisä voimaerosta, yläraja, pallo irtoaa, työntövauhti, väsymyksen palautuminen sekunnissa, horjuminen hudin ja osuman jälkeen
export const EASY = { shot: -0.28, steal: 0.12 }; // Helppo: vastustajan heitot huonompia, omat riistot onnistuvat useammin. Lisää ai.js:ssä: kaveri on taitavampi ja vastustaja käyttää turboa harvemmin
const STURDY = ['shot', 'layup', 'dunk', 'hang', 'follow', 'poked', 'thumb']; // näitä tönäisy ei keskeytä, ellei mies kaadu
const mega = (p) => p.moves?.dunk === 'mega';
const BG = 14; // pallon painovoima

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const hyp = Math.hypot;
export function rnd(s) { // mulberry32
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (s, a, b) => a + rnd(s) * (b - a);

export const sideOf = (s, team) => (team === 0 ? 1 : -1) * s.flip; // hyökkäyssuunta
export const hoopX = (s, team) => sideOf(s, team) * C.hoopX;
export const mateOf = (i) => i ^ 1; // 0,1 = joukkue 0; 2,3 = joukkue 1
export const distHoop = (s, p) => hyp(p.x - hoopX(s, p.team), p.y - C.hoopY);
export const isThree = (s, x, y, team) => Math.abs(y - C.hoopY) > C.corner || hyp(x - hoopX(s, team), y - C.hoopY) > C.three;
const scoops = (p) => p.moves?.finish === 'scoop';
const bags = (p) => p.moves?.finish === 'bag', pushes = (p) => p.moves?.finish === 'push', noDunk = (p) => scoops(p) || bags(p) || pushes(p);
export const dunkRange = (p) => p.moves?.shot === 'floater' ? 4.2 : noDunk(p) ? 2.9 : TUNE.dunkRange * (0.45 + 0.1 * p.st.dnk) + (p.fire ? 1 : 0);
export const jumpV = (p) => Math.sqrt(2 * TUNE.gravity * TUNE.jumpHeight * (0.8 + 0.035 * p.st.blk)) * (p.moves?.hop ?? 1);
const floats = (p) => p.moves?.shot === 'floater';
// Varvasheitto: syväkyykystä noustaan varpaille, eikä jalat irtoa maasta. T = paras irrotushetki, lift = nousu, hold = varpailla pallon lähdettyä
export const TOE = { T: 0.38, lift: 0.13, hold: 0.36, bonus: 0.08, block: 0.3 };
function yell(s, team) { // oma hyökkäys alkaa: huutaja innostuu silloin tällöin, ei koskaan kahdesti peräkkäin
  const y = s.p.find((p) => p.team === team && p.moves?.yell); if (!y) return;
  s.yellIn = (s.yellIn || 1) - 1; if (s.yellIn > 0 || (s.yellN || 0) >= YELL.max || rnd(s) > YELL.say) return;
  s.yellIn = YELL.gap; s.yellN = (s.yellN || 0) + 1; s.yellAt = s.t + YELL.wait; s.yellBy = y.i;
}
const heaves = (p) => p.moves?.shot === 'push'; // heittää aina maasta, myös korin alta
export const planted = (p) => p.moves?.shot === 'planted'; // ei hyppää: molemmat jalat pysyvät maassa
const toes = (p) => p.moves?.shot === 'squat';
// Yksikätinen kuljettaja: vahvalle puolelle vähän nopeampi, heikolle selvästi hitaampi
export const strongY = (s, p) => (p.moves?.hand === 'R' ? -1 : 1) * sideOf(s, p.team); // vahvan puolen suunta y-akselilla
// Tankki: liikemäärä (mom 0–1) kasvaa pallon kanssa edetessä; hidas lähtö, luja loppuvauhti
const tankSpeed = (p) => 0.82 + 0.26 * (p.mom || 0);
const fakes = (p) => p.moves?.post === 'fake';
const fakeReady = (s, p) => s.ball.owner === p.i && distHoop(s, p) < FAKE.range && nearestOpp(s, p).d < FAKE.near;
export const pivotReady = (s, p) => fakes(p) ? fakeReady(s, p) : ['pivot', 'spin', 'shoulder'].includes(p.moves?.post) && s.ball.owner === p.i && distHoop(s, p) < (p.moves.post === 'spin' ? TURN.range : PIVOT.range);
const tentacle = (p) => p.moves?.finish === 'tentacle';
// Lonkero: puolustaja tiellä korin lähellä, joten käsi pujotetaan raosta donkin sijaan
export const tentReady = (s, p) => tentacle(p) && s.ball.owner === p.i && distHoop(s, p) < TENT.range && nearestOpp(s, p).d < TENT.near;
export const tentTip = (s, p) => ({ x: hoopX(s, p.team) - sideOf(s, p.team) * 0.34, y: C.hoopY, z: C.rimZ + 0.32 }); // mihin kämmen päätyy
// Tasainen kulkija: pallo ei hidasta, mutta turbo ei ole yhtä raju
const steady = (p) => p.moves?.gait === 'steady';
const stiff = (p) => ['stiff', 'block'].includes(p.moves?.gait); // kankea: kääntyy ja kiihtyy hitaasti
const handSpeed = (s, p, my) => { const k = my * strongY(s, p); return 1 + (k > 0 ? 0.05 : 0.18) * k; };
export function nearestOpp(s, p) {
  let b = null, bd = 99;
  for (const q of s.p) if (q.team !== p.team) { const d = hyp(q.x - p.x, q.y - p.y) + (q.state === 'fallen' ? 3 : 0); if (d < bd) { bd = d; b = q; } }
  return { p: b, d: bd };
}

const BOX = () => ({ pts: 0, dunk: 0, three: 0, blk: 0, stl: 0, shove: 0, fga: 0, fgm: 0 });
const newPlayer = (i, st, moves) => ({
  i, team: i >> 1, st, moves: { ...moves }, trickCd: 0, mom: 0, seal: 0, bumpCd: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, face: 1,
  state: 'move', t: 0, turbo: 1, tired: 0, cd: 0, grace: 0, streak: 0, fire: 0, fireN: 0,
  held: {}, buf: { shoot: 0, pass: 0, special: 0 }, ai: { think: 0, tx: 0, ty: 4, spot: 0, rel: 0, react: 0 },
  box: BOX(),
});
// teams = [[numerot], [numerot]]: ketkä stats- ja moves-listojen pelaajista kuuluvat kumpaankin joukkueeseen. Kaksi ensimmäistä aloittaa, muut istuvat penkillä.
// Ilman teams-listaa kentällä ovat koko ajan samat neljä
export function newGame({ stats, moves = [], teams = null, seed = 1, human = 0, level = 1 }) {
  const s = {
    seed, t: 0, flip: 1, human, level, ctrl: 0,
    phase: 'tip', phaseT: 0, shotClock: TUNE.shotClock,
    score: [0, 0], poss: -1, inb: -1, nextPoss: 0, lastTeam: -1,
    ball: { state: 'loose', owner: -1, x: 0, y: 4, z: 1.6, vx: 0, vy: 0, vz: 9.2, age: 0 },
    p: [], ev: [],
  };
  for (let i = 0; i < 4; i++) { const k = teams ? teams[i >> 1][i & 1] : i; s.p.push(newPlayer(i, stats[k], moves[k])); if (teams) Object.assign(s.p[i], { k, since: i & 1 }); }
  if (teams) { // cast = kaikki pelaajat, bench = vaihtojono, out = hölkkäävät penkille
    s.cast = stats.map((st, k) => ({ st, moves: { ...moves[k] }, seen: 0, box: BOX(), streak: 0 })); s.shift = 2; s.out = [];
    s.bench = teams.map((t) => t.slice(2)); for (const p of s.p) s.cast[p.k].seen = 1;
  }
  place(s, [[-0.8, 4], [-4, 2.2], [0.8, 4], [4, 5.8]]);
  return s;
}
function place(s, a) {
  a.forEach(([x, y], i) => {
    const p = s.p[i];
    Object.assign(p, { x: x * s.flip, y, z: 0, vx: 0, vy: 0, vz: 0, state: 'move', t: 0 });
    p.face = sideOf(s, p.team);
  });
}
const emit = (s, type, d = {}) => s.ev.push({ type, ...d });

export function give(s, p) {
  const b = s.ball;
  const changed = s.lastTeam !== p.team;
  Object.assign(b, { state: 'held', owner: p.i, vx: 0, vy: 0, vz: 0, age: 0, sure: false, spin: 0 });
  if (changed) { s.shotClock = TUNE.shotClock; s.lastTeam = p.team; }
  s.poss = p.team;
  if (p.team === s.human) s.ctrl = p.i;
  else if (changed && s.human >= 0) s.ctrl = closestOf(s, s.human, p.x, p.y);
}
function closestOf(s, team, x, y) {
  const a = s.p[team * 2], b = s.p[team * 2 + 1];
  return hyp(a.x - x, a.y - y) <= hyp(b.x - x, b.y - y) ? a.i : b.i;
}
function loose(s, vx, vy, vz) {
  Object.assign(s.ball, { state: 'loose', owner: -1, vx, vy, vz, age: 0, sure: false });
}
const setState = (p, st) => { p.state = st; p.t = 0; };
function knock(s, p, dx, dy, pow) {
  setState(p, 'fallen');
  p.dur = 0.95 + 0.25 * pow;
  const m = hyp(dx, dy) || 1;
  p.vx = (dx / m) * 7 * pow; p.vy = (dy / m) * 4 * pow; p.vz = 3.2 * pow;
  p.face = dx > 0 ? -1 : 1;
}

/* ---------- toiminnot ---------- */
function startShot(s, p, inp) {
  const h = hoopX(s, p.team), d = distHoop(s, p), side = Math.sign(h);
  p.face = Math.sign(h - p.x) || side;
  const toward = (p.vx * (h - p.x) + p.vy * (C.hoopY - p.y)) > 0;
  if (floats(p)) return floater(s, p, h, d);
  if (tentReady(s, p)) return tentShot(s, p, h, d);
  if (fakes(p) && d < FAKE.auto && !p.cd && !(p.seal > 0) && fakeReady(s, p)) return shoulderFake(s, p); // korin alla kikka kuuluu heittoon
  const rng = dunkRange(p);
  const turbo = inp.turbo && (p.turbo > 0.04 || p.fire);
  const behind = (p.x - h) * side > 0.25;
  if (!behind && !noDunk(p) && ((turbo && d < rng && (toward || d < 2)) || (d < 1.7 && p.st.dnk >= 5))) return startDunk(s, p, d);
  if (!heaves(p) && d < 2.9 && (toward || d < 1.6)) {
    if (tentacle(p)) return tentShot(s, p, h, d);
    setState(p, 'layup');
    if (p.moves?.drive === 'barge') { const o = nearestOpp(s, p); if (o.d < 1.05 && !p.bumpCd && !(o.p.z > 0) && ['move', 'steal'].includes(o.p.state)) barge(s, p, o.p); }
    p.vz = jumpV(p) * 0.95;
    const T = 0.36;
    p.vx = (h - side * 0.75 - p.x) / T * 0.8; p.vy = (C.hoopY - p.y) / T * 0.6;
    emit(s, 'jump', { i: p.i });
    return;
  }
  if (toes(p)) { setState(p, 'dip'); return; }
  jumpShot(s, p);
}
// Olkapääkikka: koko yläkroppa heitetään ensin taakse ja sitten eteen, pallo pysyy leuan alla
function shoulderFake(s, p) {
  const o = nearestOpp(s, p).p; p.fake = Math.sign(o.y - p.y) || 1;
  setState(p, 'fake'); p.vx = p.vy = 0; p.face = sideOf(s, p.team); emit(s, 'feint', { i: p.i });
}
function fakeStep(s, p) {
  if (!(p.t - DT < FAKE.bite && p.t >= FAKE.bite)) return;
  const d = distHoop(s, p), v = d < 4 ? Math.min(2.6, Math.max(0, d - 0.9) * 3) : 0; // pieni askel korille ja harhautuksen vastakkaiselle puolelle
  p.vx = ((hoopX(s, p.team) - p.x) / (d || 1)) * v; p.vy = ((C.hoopY - p.y) / (d || 1)) * v - p.fake * 1.4;
  for (const o of s.p) {
    if (o.team === p.team || o.z > 0 || !['move', 'steal'].includes(o.state) || hyp(o.x - p.x, o.y - p.y) > FAKE.reach) continue;
    if (rnd(s) < clamp(FAKE.luck - (o.st.blk - 5) * 0.02, 0.5, 0.9)) { setState(o, 'block'); o.vz = jumpV(o) * 0.95; o.vx = 0; o.vy = p.fake * 3.6; emit(s, 'fooled', { i: p.i, to: o.i, olka: true }); }
  }
}
// Lonkeroheitto: vartalo jää irti korista, käsi venyy loppumatkan
function tentShot(s, p, h, d) {
  setState(p, 'layup'); p.vz = jumpV(p) * 0.95; p.thread = nearestOpp(s, p).d < TENT.near;
  const go = clamp(d - 1.35, 0, 1.5) / TENT.T; // askel kohti koria
  p.vx = ((h - p.x) / (d || 1)) * go; p.vy = ((C.hoopY - p.y) / (d || 1)) * go;
  emit(s, 'jump', { i: p.i }); emit(s, 'tentacle', { i: p.i });
}
function jumpShot(s, p) {
  setState(p, 'shot');
  if (toes(p)) return;
  if (planted(p)) { // juoksusta: painuu matalaksi kylki edellä ja liukuu pysähdyksiin; heiton kello alkaa vasta siitä (p.t < 0 = jarruttaa)
    const v = hyp(p.vx, p.vy); p.brk = v > BRAKE.v ? 1 : 0; p.plant = 0;
    if (p.brk) { p.t = -BRAKE.T; p.lean = (p.vx * p.face) / v; emit(s, 'brake', { i: p.i }); return; }
  }
  p.vz = planted(p) || heaves(p) ? 0 : jumpV(p); p.vx *= 0.35; p.vy *= 0.35; p.plant = 0;
  emit(s, planted(p) || heaves(p) ? 'plant' : 'jump', { i: p.i });
}
// Floater: ponnistus suoraan juoksusta, vauhti säilyy ilmassa mutta ei vie korin ohi. Paikaltaankin otetaan pieni vauhtiaskel.
function floater(s, p, h, d) {
  const ux = (h - p.x) / (d || 1), uy = (C.hoopY - p.y) / (d || 1), v = Math.max(0, p.vx * ux + p.vy * uy);
  p.run = clamp(v / 6, 0, 1); p.sx = p.x; p.sy = p.y; // kolmosen ratkaisee ponnistuspaikka
  setState(p, 'shot'); p.vz = jumpV(p);
  const go = Math.min(Math.max(2, v * 0.7), Math.max(0, (d - 1.2) / (2 * apexT(p))));
  p.vx = p.vx * 0.2 + ux * go * 0.9; p.vy = p.vy * 0.2 + uy * go * 0.9;
  emit(s, 'jump', { i: p.i });
}
const shotFrom = (s, p, layup) => (floats(p) && !layup ? isThree(s, p.sx, p.sy, p.team) : isThree(s, p.x, p.y, p.team));
export const apexT = (p) => toes(p) ? TOE.T : planted(p) ? PLANT.T : heaves(p) ? PUSH.T : jumpV(p) / TUNE.gravity;

function startDunk(s, p, d, alley) {
  setState(p, 'dunk');
  const side = sideOf(s, p.team);
  const far = clamp(d / 5, 0, 1.4);
  const kinds = far > 0.75 ? ['spin', 'heli', 'tomahawk'] : far > 0.4 ? ['tomahawk', 'windmill', 'spin'] : ['twohand', 'tomahawk'];
  const big = mega(p), own = big && MEGA.filter((k) => k !== p.lastDk); // sama ei toistu peräkkäin
  p.dk = {
    T: (big ? 0.72 : 0.5) + 0.42 * far + 0.12 * (TUNE.dunkHeight - 1), x0: p.x, y0: p.y, z0: p.z, x1: side * (C.hoopX - 0.62), y1: C.hoopY - 0.45,
    peak: (0.55 + 1.35 * far + 0.05 * p.st.dnk + (big ? 0.35 : 0) + (p.fire ? 0.7 : 0)) * TUNE.dunkHeight,
    big, kind: big ? (alley ? 'cannon' : own[(rnd(s) * own.length) | 0]) : alley || [2, 'power'].includes(p.moves?.finish) ? 'twohand' : kinds[(rnd(s) * kinds.length) | 0], alley: !!alley, tried: 0, far,
  };
  if (big) p.lastDk = p.dk.kind;
  p.face = side;
  p.turbo = Math.max(0, p.turbo - 0.12);
  emit(s, 'takeoff', { i: p.i, far });
}

export const FLOAT = { still: -0.16, run: 0.08, block: 0.12 }; // osumatarkkuus paikaltaan, lisä täydestä vauhdista, torjunnan vaikeus
export const LOW = { z: 1.5, bonus: 0.2, block: 0.2 }; // matala heitto: irtoamiskorkeus, lisätarkkuus, torjunnan vaikeus (nopea laukaisu)
const lowShot = (p) => p.moves?.shot === 'low';
function shotChance(s, p, d, q, layup) {
  const three = shotFrom(s, p, layup), fl = floats(p) && !layup;
  const dd = three ? Math.max(d, C.three + 0.1) : d;
  let c = layup ? 0.8 : dd < 3 ? 0.62 : dd < C.three ? 0.56 : dd < 7.6 ? 0.45 : Math.max(0.03, 0.45 - (dd - 7.6) * 0.075);
  c += (p.st.sht - 5) * (layup ? 0.01 : 0.028);
  if (!layup) c += (q - 0.5) * 2 * TUNE.timingWeight * (p.moves?.plain ? 0.5 : 1); // tasainen heittäjä: ajoitus heiluttaa vähemmän
  const o = nearestOpp(s, p);
  if (o.d < 1.9 && o.p.state !== 'fallen') c -= (1.9 - o.d) * (o.p.z > 0.3 ? 0.3 : 0.14) * (layup ? (tentacle(p) ? 0.3 : 0.7) : fl ? 0.45 : p.moves?.shot === 'behind' ? 0.75 : 1); // floater nousee puolustajan yli
  if (fl) c += FLOAT.still + FLOAT.run * (p.run || 0);
  if (layup && p.moves?.finish === 'hook') c += 0.07;
  if (layup && scoops(p)) c += SCOOP.bonus;
  if (layup && bags(p)) c += BAG.bonus;
  if (heaves(p)) c += d < 2.9 ? PUSH.near : PUSH.bonus;
  if (!layup && lowShot(p)) c += LOW.bonus;
  if (!layup && toes(p)) c += TOE.bonus;
  if (!layup && planted(p)) c += PLANT.bonus;
  if (p.seal > 0) c += o.d < 1.9 && o.p.state !== 'fallen' ? (1.9 - o.d) * 0.1 : 0; // pivotin jälkeen puolustaja on selän takana
  if (p.kin > s.t) c += KIN.shot;
  if (p.fire) c += 0.3;
  if (isMad(s, p)) c -= MAD.shot;
  c += clamp((s.score[1 - p.team] - s.score[p.team]) * 0.015, -0.07, 0.07); // tasoittaa karkaavia pelejä
  if (s.human >= 0 && p.team !== s.human) c += [EASY.shot, -0.03, 0.05][s.level]; // Helppo: aloittelija voittaa noin kaksi kolmesta
  return clamp(c + TUNE.shotBonus, 0.02, p.fire ? 0.99 : 0.96);
}
function release(s, p, q, layup) {
  const h = hoopX(s, p.team), d = distHoop(s, p), b = s.ball;
  const three = shotFrom(s, p, layup), fl = floats(p) && !layup;
  const hook = layup && p.moves?.finish === 'hook';
  const make = rnd(s) < shotChance(s, p, d, q, layup);
  b.x = p.x + p.face * 0.22; b.y = p.y; b.z = p.z + REACH + reach(p) + 0.1;
  if (!layup && p.moves?.shot === 'behind') b.x -= p.face * 0.4; // lähtee pään takaa, joten torjujan on vaikea yltää
  if (hook) { b.x += p.face * 0.25; b.z -= 0.35; }
  if (!layup && toes(p)) b.z += TOE.lift;
  p.plant = !layup && planted(p) ? 1 : heaves(p) ? 2 : 0; // 1 = kierreheitto, 2 = tukeva työntö ilman kierrettä
  const tent = layup && tentacle(p);
  if (tent) Object.assign(b, tentTip(s, p));
  const scoop = layup && scoops(p);
  if (scoop) { b.x += p.face * 0.3; b.z = p.z + 1.55; }
  if (!layup && lowShot(p)) { b.x += p.face * 0.3; b.z = p.z + LOW.z; }
  let tx = h, ty = C.hoopY;
  if (!make) {
    const a = rr(s, 0, 6.28), o = rr(s, 0.3, 0.5) + Math.max(0, d - 8) * 0.06;
    tx += Math.cos(a) * o; ty += Math.sin(a) * o;
  }
  const dist = hyp(tx - b.x, ty - b.y);
  const top = Math.max(C.rimZ, b.z) + (hook ? 0.95 : tent || (layup && bags(p)) ? 0.14 : fl ? 1.5 + dist * 0.17 : layup ? 0.35 : p.plant === 1 ? 0.3 + dist * 0.075 : (p.moves?.shot === 'brow' ? 1.15 : toes(p) ? 1 : 0.75) + dist * 0.17); // tukeva heitto lentää matalalla, otsalta lähtevä heitto kaartuu korkeammalle
  const vz = Math.sqrt(2 * BG * (top - b.z)), T = vz / BG + Math.sqrt((2 * (top - C.rimZ)) / BG);
  Object.assign(b, { state: 'shot', owner: -1, vx: (tx - b.x) / T, vy: (ty - b.y) / T, vz, age: 0, sure: make, by: p.i, pts: three ? TUNE.pts3 : TUNE.pts2, three, kind: layup ? 'layup' : fl ? 'float' : 'jump', d, tried: 0, touched: false, fire: !!p.fire, q, spin: p.plant === 1 ? 1 : 0 });
  p.box.fga++;
  p.released = true;
  p.t = 0; p.state = 'follow';
  emit(s, 'shoot', { i: p.i, q: layup ? 0 : q, layup: !!layup });
}

function pass(s, p, inp) {
  const m = s.p[mateOf(p.i)], b = s.ball;
  if (m.state === 'fallen' || m.state === 'dunk') return false;
  const md = distHoop(s, m), side = sideOf(s, m.team);
  const dist = hyp(m.x - p.x, m.y - p.y);
  const alley = inp.turbo && !floats(m) && !noDunk(m) && md < dunkRange(m) * 0.95 && md > 0.5 && dist > 2 && m.z === 0 && (hoopX(s, m.team) - m.x) * side > 0.1;
  p.face = Math.sign(m.x - p.x) || p.face;
  Object.assign(b, { state: 'pass', owner: -1, x: p.x + p.face * 0.4, y: p.y, z: p.z + 1.5, to: m.i, by: p.i, age: 0, tried: 0, alley, sure: false });
  if (alley) {
    startDunk(s, m, md, true);
    b.x0 = b.x; b.y0 = b.y; b.z0 = b.z; b.T = m.dk.T * 0.62;
  }
  if (p.state === 'shot') { p.state = 'follow'; p.t = 0; } else if (['move', 'dip', 'pivot', 'turn', 'shoulder', 'fake'].includes(p.state)) { setState(p, 'passing'); }
  p.cd = 0.15;
  if (p.team === s.human) s.ctrl = m.i;
  emit(s, 'pass', { i: p.i, alley });
  return true;
}

function kinPass(s, m) { // syöttö sukulaiselta: moves.kin on molemmilla sama
  const f = s.p[mateOf(m.i)];
  if (!m.moves?.kin || m.moves.kin !== f.moves?.kin || s.ball.by !== f.i) return;
  m.kin = s.t + KIN.t;
  if (s.t > (s.kinCd || 0) && rnd(s) < KIN.say) { s.kinCd = s.t + KIN.cd; emit(s, 'kin', { i: m.i, from: f.i }); }
}
function steal(s, p) {
  setState(p, 'steal'); p.cd = 0.42; const hasty = p.grab || 0; p.grab = Math.min(4, hasty + 1);
  const b = s.ball;
  if (b.state !== 'held') return;
  const o = s.p[b.owner];
  if (o.team === p.team || o.z > 0.4 || (toes(o) && o.state === 'shot')) return; // varvasheitossa pallo on jo ylhäällä
  const d = hyp(o.x - p.x, o.y - p.y);
  p.face = Math.sign(o.x - p.x) || p.face;
  if (d > 1.35) return;
  emit(s, 'swipe', { i: p.i });
  if (o.state === 'spin') { setState(p, 'fallen'); p.dur = 0.9; p.vx = p.vy = 0; emit(s, 'ankle', { i: p.i, by: o.i }); return; }
  if (o.grace > 0 || ((planted(o) || heaves(o)) && o.state === 'shot')) return; // tukevan heittäjän pallo on jo pään päällä
  if (thumbReady(s, p) === 2) { // ihmisellä kikka onnistuu aina, kun nappi näyttää peukaloa
    p.trickCd = THUMB.cd;
    if (p.team === s.human || rnd(s) < (s.human >= 0 ? [0.35, 0.6, 0.85][s.level] : 0.85)) return thumb(s, p, o);
  }
  let c = TUNE.stealChance + (p.st.stl - 5) * 0.035 - (o.st.spd - 5) * 0.01 - (o.state === 'pivot' || o.moves?.drive === 'quick' || o.state === 'turn' || o.state === 'shoulder' || o.state === 'fake' ? 0.08 : 0) - (pushes(o) ? PUSH.guard : 0);
  if (s.human >= 0 && p.team !== s.human) c *= [0.4, 0.7, 1][s.level]; else if (s.human >= 0 && p.i === s.ctrl && s.level === 0) c += EASY.steal;
  c /= 1 + 0.45 * Math.max(0, hasty - 0.5);
  if (rnd(s) < c) {
    p.box.stl++;
    emit(s, 'steal', { i: p.i, from: o.i }); anger(s, o.i);
    if (rnd(s) < 0.6) { give(s, p); p.grace = 0.5; } else loose(s, p.face * -3 + rr(s, -2, 2), rr(s, -3, 3), 3.5);
    o.cd = 0.4;
  }
}
// tiukka paikka: vastustaja lähellä koria, heittokello lopussa tai ottelu ratkeamassa
const tight = (s, o) => distHoop(s, o) < 4.5 || s.shotClock < 5 || matchPoint(s, 0) || matchPoint(s, 1);
// Kikan vaiheet pelin ajassa (sekunteja). Näyttö hidastaa ne: main.js.
export const THUMB = { aim: 0.2, hit: 0.32, end: 0.72, cd: 20, reach: 1.35 };
// 0 = ei käytössä, 1 = muuten valmis mutta liian kaukana, 2 = toimii nyt
export function thumbReady(s, p) {
  const b = s.ball;
  if (p.moves?.trick !== 'thumb' || p.trickCd > 0 || p.state === 'fallen' || s.phase !== 'live' || b.state !== 'held') return 0;
  const o = s.p[b.owner];
  if (o.moves?.noThumb || o.team === p.team || o.state !== 'move' || o.z > 0 || o.grace > 0 || !tight(s, o)) return 0;
  return hyp(o.x - p.x, o.y - p.y) <= THUMB.reach ? 2 : 1;
}
function thumb(s, p, o) { // peukalo shortsien vyötäröön: vastustaja pomppaa ja pallo irtoaa
  setState(p, 'thumb'); p.vx = p.vy = 0; p.on = o.i;
  setState(o, 'poked'); o.vx = o.vy = 0; o.dur = 0.5; o.face = p.face; // ei huomaa vielä mitään
  emit(s, 'thumbgo', { i: p.i, to: o.i });
}
function thumbStep(s, p) {
  const o = s.p[p.on], was = p.t - DT;
  if (p.t < THUMB.hit) { // hivuttautuu selän taakse sopivalle etäisyydelle
    p.vx = p.vy = 0;
    if (o.state === 'poked') { p.x += (o.x - p.face * (p.t < THUMB.aim ? 1.3 : 0.8) - p.x) * 0.35; p.y += (o.y - 0.14 - p.y) * 0.25; }
  } else if (was < THUMB.hit && o.state === 'poked' && s.ball.owner === o.i) {
    setState(o, 'poked'); o.dur = 0.42; o.vx = p.face * 1.4; o.vz = 4.2; o.cd = 0.4;
    p.box.stl++;
    loose(s, -p.face * 1.8, rr(s, -1, 1), 5.5); s.ball.z = 1.4;
    emit(s, 'thumb', { i: p.i, to: o.i }); anger(s, o.i);
  }
}
// Pivot: tukijalka pysyy paikallaan, jokainen tömähdys työntää lähipuolustajia lantiolla ja vie askeleen korille
function pivotStep(s, p) {
  const n = Math.floor(p.t / PIVOT.stomp + 1e-6), was = Math.floor((p.t - DT) / PIVOT.stomp + 1e-6);
  if (n === was || n > 3) return;
  const dx = hoopX(s, p.team) - sideOf(s, p.team) * 0.5 - p.x, dy = C.hoopY - p.y, d = hyp(dx, dy) || 1, k = d > 0.9 ? 2.6 : 0;
  p.vx = (dx / d) * k; p.vy = (dy / d) * k;
  let hit = 0;
  for (const o of s.p) {
    if (o.team === p.team || o.state === 'fallen' || o.z > 0.5) continue;
    const ox = o.x - p.x, oy = o.y - p.y, m = hyp(ox, oy); if (m > 1.15) continue;
    const pow = clamp(4.6 + (p.st.pwr - o.st.pwr) * 0.25, 3, 7);
    o.vx = (m > 0.01 ? ox / m : -p.face) * pow; o.vy = (m > 0.01 ? oy / m : 0) * pow * 0.8;
    if (['move', 'steal', 'shove', 'stumble'].includes(o.state)) setState(o, 'bumped');
    hit = 1;
  }
  emit(s, 'stomp', { i: p.i, n, hit });
}
// Olkapää: lyhyt vauhdinotto, työntö lähintä puolustajaa vasten ja askel vapautuneeseen tilaan
function shoulderStep(s, p) {
  if (!(p.t - DT < SHOULDER.hit && p.t >= SHOULDER.hit)) return;
  const dx = hoopX(s, p.team) - sideOf(s, p.team) * 0.7 - p.x, dy = C.hoopY - p.y, d = hyp(dx, dy) || 1, v = Math.min(3.4, d * 3);
  p.vx = (dx / d) * v; p.vy = (dy / d) * v;
  const { p: o, d: m } = nearestOpp(s, p);
  if (m > SHOULDER.reach || o.state === 'fallen' || o.z > 0.5) return;
  o.vx = (m > 0.01 ? (o.x - p.x) / m : p.face) * SHOULDER.pow; o.vy = (m > 0.01 ? (o.y - p.y) / m : 0) * SHOULDER.pow * 0.8;
  if (['move', 'steal', 'shove', 'stumble'].includes(o.state)) setState(o, 'bumped');
  emit(s, 'bump', { i: p.i, to: o.i, olka: true });
}
// Käännös tukijalan ympäri: harhautus yhteen suuntaan, pyörähdys toiseen ja pitkä askel puolustajan ohi korille
function turnStep(s, p, inp) {
  const was = p.t - DT, at = (t) => was < t && p.t >= t;
  if (at(TURN.fake)) for (const o of s.p) { // lähipuolustaja voi hypätä harhautukseen
    if (o.team === p.team || o.z > 0 || !['move', 'steal'].includes(o.state) || hyp(o.x - p.x, o.y - p.y) > TURN.reach) continue;
    if (rnd(s) < clamp(TURN.bite + (p.st.pwr - o.st.pwr) * 0.02 - (o.st.blk - 5) * 0.02, 0.3, 0.85) * (p.turns ? TURN.again / TURN.bite : 1)) {
      setState(o, 'block'); o.vz = jumpV(o) * 0.9; o.vx = 0; o.vy = p.fake * 2.6; emit(s, 'fooled', { i: p.i, to: o.i });
    }
  }
  if (at(TURN.turn)) {
    p.turns++; emit(s, 'turned', { i: p.i, n: p.turns });
    if (!p.wantShot && p.turns < TURN.max && (p.turns < TURN.base || p.more || inp.special)) { // uusi kierros samalla tukijalalla
      p.more = 0; p.fake = -p.fake; p.t = TURN.fake - DT; return;
    }
    // askel läpi harhautuksen vastakkaiselta puolelta
    const dx = hoopX(s, p.team) - sideOf(s, p.team) * 0.6 - p.x, dy = C.hoopY - p.y, d = hyp(dx, dy) || 1, v = Math.min(5, d * 4);
    p.vx = (dx / d) * v; p.vy = (dy / d) * v - p.fake * (d > 0.9 ? 1.4 : 0); emit(s, 'turnstep', { i: p.i });
  }
}
function bump(s, p, o) { // tankki jyrää puolustajan tieltään
  const side = Math.sign(o.y - p.y) || (rnd(s) < 0.5 ? -1 : 1), v = hyp(p.vx, p.vy);
  setState(o, 'bumped'); o.vx = p.vx * 0.55; o.vy = side * (2.4 + 0.35 * v); o.face = Math.sign(p.x - o.x) || o.face;
  p.mom *= 0.45; p.bumpCd = 2;
  emit(s, 'bump', { i: p.i, to: o.i });
}
function barge(s, p, o) { // olkapää edellä läpi: puolustaja horjahtaa, oma matka jatkuu
  const side = Math.sign(o.y - p.y) || (rnd(s) < 0.5 ? -1 : 1), v = hyp(p.vx, p.vy);
  setState(o, 'bumped'); o.vx = p.vx * 0.6; o.vy = side * (2 + 0.3 * v); o.face = Math.sign(p.x - o.x) || o.face;
  p.vx *= BARGE.keep; p.vy *= BARGE.keep; p.bumpCd = BARGE.cd; p.push = BARGE.show;
  emit(s, 'bump', { i: p.i, to: o.i, olka: true });
}
function shove(s, p) {
  setState(p, 'shove'); p.hit = 0; p.cd = 0.9; p.weak = 1 / (1 + (p.spent || 0)); p.spent = Math.min(3, (p.spent || 0) + 1);
  if (!p.fire) p.turbo = Math.max(0, p.turbo - 0.28);
  const o = nearestOpp(s, p);
  let dx = p.face, dy = 0;
  if (o.d < 2.6) { const m = o.d || 1; dx = (o.p.x - p.x) / m; dy = (o.p.y - p.y) / m; p.face = Math.sign(dx) || p.face; }
  p.vx = dx * 9; p.vy = dy * 7;
  emit(s, 'dash', { i: p.i });
}

// Ottelupallo: yksi tavallinen kori ratkaisee
export const matchPoint = (s, t) => s.score[t] + TUNE.pts2 >= TUNE.winScore;
function score(s, p, pts, kind, three) {
  const was = matchPoint(s, p.team);
  s.score[p.team] += pts;
  p.box.pts += pts; p.box.fgm++; p.mad = 0; // kori rauhoittaa
  if (kind === 'dunk') p.box.dunk++;
  if (three) p.box.three++;
  // tuli: kolme peräkkäistä koria samalta pelaajalta, sammuu kun vastustaja tekee korin
  for (const o of s.p) if (o.team !== p.team && o.fire) { o.fire = 0; o.streak = 0; emit(s, 'fireout', { i: o.i }); }
  p.streak++;
  let hot = '';
  const need = s.bench ? SUBS.fire : 3;
  if (!p.fire && p.streak === need - 1 && need > 2) hot = 'warm';
  if (!p.fire && p.streak >= need) { p.fire = 1; p.fireN = 0; p.turbo = 1; hot = 'fire'; }
  else if (p.fire && ++p.fireN >= 5) { p.fire = 0; p.streak = 0; emit(s, 'fireout', { i: p.i }); }
  s.phase = 'score'; s.phaseT = 0;
  s.inTeam = 1 - p.team;
  s.poss = s.inTeam; s.lastTeam = -1;
  let inb = closestOf(s, s.inTeam, hoopX(s, p.team), C.hoopY);
  if (!s.bench && s.inTeam === s.human && inb === s.ctrl) inb = mateOf(inb);
  s.inb = inb;
  if (s.bench) planSubs(s);
  emit(s, 'score', { i: p.i, team: p.team, pts, three, kind, hot, d: s.ball.d, q: s.ball.q, far: p.dk?.far, dk: p.dk?.kind, alley: kind === 'dunk' && p.dk?.alley });
  if (s.score[p.team] >= TUNE.winScore) { s.won = true; emit(s, 'buzzer'); } else if (!was && matchPoint(s, p.team)) emit(s, 'match', { team: p.team });
}

/* ---------- vaihdot ---------- */
export const seatX = (s, team, n) => -sideOf(s, team) * (SUBS.first + n * Math.min(SUBS.gap, 5.2 / Math.max(1, s.bench[team].length)));
// Korin tehneestä joukkueesta vaihtuvat aina molemmat, toinen joukkue jatkaa samoilla. Penkin ollessa vajaa vaihtuu pisimpään pelannut.
function planSubs(s) {
  const t = 1 - s.inTeam, old = [s.p[t * 2], s.p[t * 2 + 1]].sort((a, b) => a.since - b.since); s.subN = 0;
  s.subs = s.score[t] < TUNE.winScore ? old.slice(0, s.bench[t].length).map((p) => p.i) : [];
}
function trySubs(s, force) {
  s.subs = s.subs.filter((i) => {
    const p = s.p[i]; if (!force && (s.phaseT < SUBS.at || p.state !== 'move' || p.z > 0)) return true;
    swapIn(s, p); return false;
  });
}
function swapIn(s, p) {
  const t = p.team, q = s.bench[t], fam = s.subN && s.cast[s.p[mateOf(p.i)].k].moves.kin, kin = fam ? q.findIndex((j) => s.cast[j].moves.kin === fam) : -1; // sukulaiset kentälle samalla
  const k = q.splice(Math.max(0, kin), 1)[0], off = p.k, c = s.cast[off], n = s.cast[k];
  Object.assign(c, { box: p.box, streak: p.streak, fire: p.fire, fireN: p.fireN, trickAt: s.t + p.trickCd, madCd: p.madCd, lastDk: p.lastDk });
  q.push(off);
  s.out.push({ k: off, team: t, x: p.x, y: p.y, vx: p.vx, vy: p.vy, t: 0, i: p.i });
  const now = newPlayer(p.i, n.st, n.moves), me = t === s.human, held = s.p[s.ctrl].held;
  Object.assign(now, { k, since: s.shift++, box: n.box, streak: n.streak, fire: n.fire || 0, fireN: n.fireN || 0, trickCd: Math.max(0, (n.trickAt || 0) - s.t), madCd: n.madCd, lastDk: n.lastDk, x: seatX(s, t, s.subN), y: SUBS.bench, entry: 1, face: Math.sign(s.ball.x - seatX(s, t, s.subN)) || 1 });
  n.seen = 1; s.p[p.i] = now;
  if (me && !s.subN++) { s.ctrl = p.i; now.held = { ...held }; } else if (!me) s.subN++; // ihminen saa ensimmäisenä kentälle tulevan
  emit(s, 'sub', { i: p.i, k, off });
}
function stepOut(s) { // väsynyt hölkkää ensin sivurajan taakse ja sitten seinän viertä paikalleen
  s.out = s.out.filter((o) => {
    const j = s.bench[o.team].indexOf(o.k); if (j < 0) return false;
    const tx = seatX(s, o.team, j), dx = tx - o.x, dy = SUBS.bench - o.y, near = Math.abs(dx) < 0.12 && Math.abs(dy) < 0.12; o.t += DT;
    if (near) { emit(s, 'seated', { k: o.k, team: o.team }); return false; }
    const v = SUBS.jog * Math.min(1, 0.35 + o.t), vy = clamp(dy * 4, -v, v) * 0.8, vx = clamp(dx * 5, -v, v) * (dy > 1.2 ? 0.6 : 1);
    o.vx += (vx - o.vx) * 0.15; o.vy += (vy - o.vy) * 0.15; o.x += o.vx * DT; o.y += o.vy * DT; return true;
  });
}
export const boxes = (s) => s.cast.map((c, k) => s.p.find((p) => p.k === k)?.box || c.box); // kaikkien pelaajien tilastot

/* ---------- pelaajat ---------- */
function stepPlayer(s, p, inp) {
  const b = s.ball, has = b.owner === p.i, air = p.z > 0 || p.vz > 0;
  p.t += DT; p.cd = Math.max(0, p.cd - DT); p.grace = Math.max(0, p.grace - DT); p.trickCd = Math.max(0, (p.trickCd || 0) - DT); p.seal = Math.max(0, (p.seal || 0) - DT); p.bumpCd = Math.max(0, (p.bumpCd || 0) - DT); if (p.push > 0) p.push -= DT; if (p.spent > 0) p.spent = Math.max(0, p.spent - NUDGE.tire * DT); if (p.grab > 0) p.grab = Math.max(0, p.grab - 0.6 * DT); // riiston hakkaaminen heikentää sitäkin
  if (p.moves?.drive === 'tank') { // liikemäärä karttuu juostessa ja katoaa pysähtyessä tai jyrkässä käännöksessä
    const v = hyp(p.vx, p.vy), go = has && p.state === 'move' && !air && v > 2 && p.vx * (inp.x || 0) + p.vy * (inp.y || 0) > 0;
    p.mom = clamp((p.mom || 0) + (go ? 0.65 : -2.5) * DT, 0, 1);
  }
  for (const k of ['shoot', 'pass', 'special']) {
    if (inp[k] && !p.held[k]) p.buf[k] = 0.16; else p.buf[k] = Math.max(0, p.buf[k] - DT);
    p.held[k] = !!inp[k];
  }
  const press = (k) => { if (p.buf[k] > 0) { p.buf[k] = 0; return true; } return false; };
  let mx = inp.x || 0, my = inp.y || 0;
  const m = hyp(mx, my); if (m > 1) { mx /= m; my /= m; }
  const moving = m > 0.15;

  // turbo
  if (p.turbo <= 0) p.tired = 0.7;
  p.tired = Math.max(0, p.tired - DT);
  const turbo = inp.turbo && moving && (p.fire || (p.turbo > 0 && !p.tired));
  p.boost = !!turbo && p.state === 'move';
  if (p.fire) p.turbo = 1;
  else if (p.boost) p.turbo = Math.max(0, p.turbo - TUNE.turboDrain * (steady(p) ? 0.6 : 1) * DT);
  else p.turbo = Math.min(1, p.turbo + TUNE.turboRegen * DT * (moving ? 1 : 1.5));

  const canPlay = s.phase === 'live' || s.phase === 'tip';
  let ctl = 1; // kuinka paljon ohjain vaikuttaa

  switch (p.state) {
    case 'move':
      if (air) { ctl = 0.15; break; }
      if (!canPlay) break;
      if (has) {
        if (press('shoot')) { startShot(s, p, inp); ctl = 0; break; }
        if (press('pass')) { if (pass(s, p, inp)) break; }
        if (p.moves?.post === 'spin' && pivotReady(s, p) && !p.cd && press('special')) { // harhautus sinne, missä puolustaja jo on
          const o = nearestOpp(s, p).p; p.fake = Math.sign(o.y - p.y) || 1;
          setState(p, 'turn'); p.turns = p.more = p.wantShot = 0; p.vx = p.vy = 0; p.face = sideOf(s, p.team); emit(s, 'pivot', { i: p.i }); break;
        }
        if (p.moves?.post === 'shoulder' && pivotReady(s, p) && !p.cd && press('special')) { // olkapää osoittaa puolustajaan
          setState(p, 'shoulder'); p.vx = p.vy = 0; p.face = Math.sign(nearestOpp(s, p).p.x - p.x) || p.face; break;
        }
        if (fakes(p) && pivotReady(s, p) && !p.cd && press('special')) { shoulderFake(s, p); break; }
        if (pivotReady(s, p) && !p.cd && press('special')) { setState(p, 'pivot'); p.vx = p.vy = 0; p.face = sideOf(s, p.team); emit(s, 'pivot', { i: p.i }); break; }
        if (press('special') && !p.cd) {
          setState(p, 'spin'); p.cd = 0.75; if (!p.fire) p.turbo = Math.max(0, p.turbo - 0.1);
          const dx = moving ? mx : p.face, dy = moving ? my : 0;
          p.vx = dx * 9.5; p.vy = dy * 8; emit(s, 'spin', { i: p.i });
        }
      } else {
        if (press('shoot')) { setState(p, 'block'); p.vz = jumpV(p) * 1.04; emit(s, 'jump', { i: p.i }); break; }
        if (press('pass') && !p.cd) {
          const mate = b.state === 'held' && b.owner === mateOf(p.i);
          if (!mate) { if (inp.turbo && (p.turbo > 0.15 || p.fire) && !(p.team === s.human && thumbReady(s, p) === 2)) shove(s, p); else steal(s, p); }
        }
        if (press('special') && s.ctrl === p.i && p.team === s.human) {
          s.ctrl = mateOf(p.i); s.p[s.ctrl].held = { ...p.held }; emit(s, 'switch', { i: s.ctrl });
        }
      }
      break;
    case 'pivot': // pallo on riistettävissä ja töytäisy keskeyttää
      ctl = 0; p.vx *= 0.86; p.vy *= 0.86;
      if (!has) { setState(p, 'move'); break; }
      if (press('pass') && pass(s, p, inp)) break;
      pivotStep(s, p);
      if (p.t >= PIVOT.end) { setState(p, 'move'); p.cd = 0.9; p.seal = PIVOT.seal; if (canPlay && (inp.shoot || p.buf.shoot > 0)) { p.buf.shoot = 0; startShot(s, p, inp); } }
      break;
    case 'shoulder':
      ctl = 0; p.vx *= 0.93; p.vy *= 0.93;
      if (!has) { setState(p, 'move'); break; }
      if (press('pass') && pass(s, p, inp)) break;
      shoulderStep(s, p);
      if (p.t >= SHOULDER.end) { setState(p, 'move'); p.cd = 0.9; p.seal = PIVOT.seal; if (canPlay && (inp.shoot || p.buf.shoot > 0)) { p.buf.shoot = 0; startShot(s, p, inp); } }
      break;
    case 'fake':
      ctl = 0; p.vx *= 0.93; p.vy *= 0.93;
      if (!has) { setState(p, 'move'); break; }
      if (press('pass') && pass(s, p, inp)) break;
      fakeStep(s, p);
      if (p.t >= FAKE.end) { setState(p, 'move'); p.cd = 1; p.seal = PIVOT.seal; if (canPlay && (inp.shoot || p.buf.shoot > 0)) { p.buf.shoot = 0; startShot(s, p, inp); } }
      break;
    case 'turn':
      ctl = 0; p.vx *= 0.93; p.vy *= 0.93;
      if (!has) { setState(p, 'move'); break; }
      if (press('pass') && pass(s, p, inp)) break;
      if (press('special')) p.more = 1;
      if (press('shoot')) p.wantShot = 1; // heittonappi päättää pyörimisen
      turnStep(s, p, inp);
      if (p.t >= TURN.end) { setState(p, 'move'); p.cd = TURN.cd; p.seal = PIVOT.seal; if (canPlay && (inp.shoot || p.wantShot)) startShot(s, p, inp); }
      break;
    case 'bumped': ctl = 0.12; p.vx *= 0.9; p.vy *= 0.9; if (p.t > 0.32) setState(p, 'move'); break;
    case 'dip': // syväkyykky, pallo on yhä riistettävissä
      ctl = 0; p.vx *= 0.88; p.vy *= 0.88;
      if (!has) { setState(p, 'move'); break; }
      if (press('pass') && pass(s, p, inp)) break;
      if (p.t >= DIP_T) jumpShot(s, p);
      break;
    case 'shot': {
      ctl = 0.05;
      if (!has) { p.state = 'follow'; break; }
      if (press('pass') && pass(s, p, inp)) break;
      const G = planted(p) ? PLANT : heaves(p) ? PUSH : null, tip = !!G, ta = apexT(p), late = toes(p) ? p.t > ta * 1.75 : tip ? p.t > G.end : p.vz < 0 && p.z < 0.28;
      if (toes(p)) { ctl = 0; p.vx *= 0.8; p.vy *= 0.8; }
      if (tip) { const k = p.t < 0 ? BRAKE.keep : 0.86; p.vx *= k; p.vy *= k; }
      const min = s.level === 0 && p.team === s.human ? Math.max(0.13, ta - 0.04) : 0.13; // Helppo: lyhytkin napautus lähtee hyvällä hetkellä
      if ((!inp.shoot && p.t > min) || late) {
        const e = p.t - ta, w = p.moves?.shot === 'brow' ? 1.35 : 1; // puhdas tekniikka antaa ajoitukselle väljyyttä
        release(s, p, clamp(1 - (tip ? Math.max(0, Math.abs(e) - G.flat) : Math.abs(e + 0.01)) / ((e < 0 ? 0.3 : 0.26) * w), 0, 1), false);
      }
      break;
    }
    case 'layup':
      ctl = 0;
      if (!has) { p.state = 'follow'; break; }
      if (p.t > (p.moves?.finish === 'hook' ? HOOK_T : tentacle(p) ? TENT.T : scoops(p) ? SCOOP_T : bags(p) ? BAG.T : 0.3)) release(s, p, 0.5, true);
      break;
    case 'follow': ctl = 0.1; if (p.plant) { ctl = 0; p.vx = p.vy = 0; if (p.t < (p.plant === 2 ? PUSH : PLANT).hold) break; p.plant = 0; } // jää hetkeksi saattamaan heittoa
      if (p.z <= 0 && p.vz <= 0 && !(steady(p) && p.t < 0.28) && !(toes(p) && s.ball.by === p.i && s.ball.kind === 'jump' && p.t < TOE.hold)) setState(p, 'move'); break;
    case 'passing': ctl = 0.75; if (p.t > 0.18) p.state = 'move'; break;
    case 'steal': ctl = 0.6; if (p.t > 0.24) p.state = 'move'; break;
    case 'thumb': ctl = 0; thumbStep(s, p); if (p.t > THUMB.end) p.state = 'move'; break;
    case 'poked': ctl = 0; if (p.t > p.dur && p.z <= 0) { setState(p, 'move'); p.grace = 0.4; } break;
    case 'spin': ctl = 0.25; if (p.t > 0.34) p.state = 'move'; break;
    case 'block': ctl = 0.2; if (p.z <= 0 && p.vz <= 0) { setState(p, 'move'); p.cd = 0.12; } break;
    case 'shove':
      ctl = 0;
      if (!p.hit) for (const o of s.p) {
        if (o.team === p.team || o.state === 'fallen' || o.z > 0.5) continue;
        if (hyp(o.x - p.x, o.y - p.y) < 0.95 && !(o.grace > 0.2)) {
          p.hit = 1;
          if (o.state === 'spin') { emit(s, 'ankle', { i: p.i, by: o.i }); setState(p, 'fallen'); p.dur = 0.9; break; }
          const pow = clamp((0.75 + (p.st.pwr - o.st.pwr) * 0.05 + (p.fire ? 0.3 : 0) + (isMad(s, p) ? MAD.shove : 0)) * TUNE.shovePower, 0.45, 2);
          p.box.shove++;
          if (o.moves?.drive === 'tank' && b.owner === o.i && o.state === 'move' && rnd(s) < 0.25 + 0.3 * (o.mom || 0)) { // kuin seinään: töytäisijä kimpoaa itse
            const dx = p.x - o.x || -p.face; setState(p, 'bumped'); p.vx = Math.sign(dx) * 5; p.vy = 0; emit(s, 'bump', { i: o.i, to: p.i, wall: true }); return;
          }
          if (o.moves?.drive === 'bull' && b.owner === o.i && o.state === 'move' && rnd(s) < BULL.hold) { // ei horjahdakaan, matka jatkuu
            const dx = p.x - o.x || -p.face; setState(p, 'bumped'); p.vx = Math.sign(dx) * 5; p.vy = 0; emit(s, 'bump', { i: o.i, to: p.i, bull: true }); return;
          }
          const lead = (o.vx * (p.x - o.x) + o.vy * (p.y - o.y)) / (hyp(o.x - p.x, o.y - p.y) || 1); // kuinka lujaa toinen juoksee päin
          const down = clamp((NUDGE.knock + (lead > 3.5 ? NUDGE.headon : 0) + (p.st.pwr - o.st.pwr) * NUDGE.str + (p.fire ? 0.15 : 0) + (isMad(s, p) ? MAD.shove : 0)) * TUNE.shovePower * p.weak, 0.02, NUDGE.max);
          if (rnd(s) >= down) {
            const m = hyp(p.vx, p.vy) || 1, k = NUDGE.push * pow * p.weak, solid = STURDY.includes(o.state);
            if (!solid) {
              if (b.owner === o.i && rnd(s) < NUDGE.loose * p.weak) { loose(s, p.vx * 0.2 + rr(s, -2, 2), rr(s, -2, 2), 3.6); Object.assign(b, { x: o.x, y: o.y, z: 1.1 }); }
              const face = o.face; setState(o, 'bumped'); o.vx = o.vx * 0.3 + (p.vx / m) * k; o.vy = o.vy * 0.3 + (p.vy / m) * k; o.face = face; o.grace = Math.max(o.grace, 0.7);
            }
            setState(p, 'stumble'); p.dur = NUDGE.after; p.vx *= 0.15; p.vy *= 0.15; emit(s, 'nudge', { i: p.i, to: o.i, pow: pow * p.weak }); return;
          }
          if (b.owner === o.i) { loose(s, p.vx * 0.35 + rr(s, -2, 2), rr(s, -3, 3), 4.2); Object.assign(b, { x: o.x, y: o.y, z: 1.2 }); }
          knock(s, o, p.vx, p.vy, pow);
          p.vx *= 0.25; p.vy *= 0.25;
          emit(s, 'shove', { i: p.i, to: o.i, pow });
          break;
        }
      }
      if (p.t > 0.3) { if (p.hit) p.state = 'move'; else { setState(p, 'stumble'); p.dur = NUDGE.off; emit(s, 'whiff', { i: p.i }); } } // huti: mies horjuu omaan vauhtiinsa
      break;
    case 'stumble': ctl = 0.1; p.vx *= 0.93; p.vy *= 0.93; if (p.t > p.dur) setState(p, 'move'); break;
    case 'fallen': ctl = 0; if (p.t > p.dur) { setState(p, 'move'); p.grace = 0.5; } break;
    case 'dunk': return stepDunk(s, p);
    case 'hang':
      p.vx = p.vy = p.vz = 0;
      if (p.t > (p.dk?.big ? 0.7 : 0.42)) { setState(p, 'follow'); p.vz = 0; p.z -= 0.01; p.vx = -p.face * 1.2; }
      return;
  }

  // liike
  if (p.state !== 'shove') {
    const sp = (turbo ? TUNE.turboSpeed : TUNE.runSpeed) * (0.86 + 0.028 * p.st.spd) * (steady(p) ? (turbo ? 0.96 : 1) : has && !['quick', 'bull'].includes(p.moves?.drive) ? 0.95 : 1) * (has && p.moves?.hand ? handSpeed(s, p, my) : 1) * (has && p.moves?.drive === 'tank' ? tankSpeed(p) : 1) * (isMad(s, p) ? MAD.speed : 1);
    const a = TUNE.accel * ctl * DT * (has && p.moves?.drive === 'tank' ? 0.42 : p.moves?.drive === 'quick' ? 1.4 : stiff(p) ? 0.5 : 1);
    if (ctl > 0) {
      const tx = moving ? mx * sp : 0, ty = moving ? my * sp * 0.82 : 0;
      const dx = tx - p.vx, dy = ty - p.vy, dm = hyp(dx, dy);
      const lim = ctl < 0.2 && !moving ? 0 : a;
      if (dm > 0) { const k = Math.min(1, lim / dm); p.vx += dx * k; p.vy += dy * k; }
      if (Math.abs(mx) > 0.2 && p.state === 'move' && !air) p.face = Math.sign(mx);
    } else if (p.state === 'fallen' && p.z <= 0) { p.vx *= 0.9; p.vy *= 0.9; }
  }
  // puolustaja katsoo palloa kun seisoo
  if (!moving && !has && p.state === 'move' && Math.abs(b.x - p.x) > 0.4) p.face = Math.sign(b.x - p.x);
  if (!moving && has && p.state === 'move') p.face = sideOf(s, p.team);
  if (p.entry) { p.vy = -5.5; if (p.y < 7.6) p.entry = 0; } // juoksee penkiltä kentälle
  p.x += p.vx * DT; p.y += p.vy * DT;
  if (p.z > 0 || p.vz > 0) {
    p.vz -= TUNE.gravity * DT; p.z += p.vz * DT;
    if (p.z <= 0) { p.z = 0; p.vz = 0; emit(s, 'land', { i: p.i }); }
  }
  p.x = clamp(p.x, -C.hl - 0.2, C.hl + 0.2); p.y = clamp(p.y, 0.15, p.entry ? SUBS.bench : C.d - 0.1);
}

function stepDunk(s, p) {
  const b = s.ball, k = p.dk, u = clamp(p.t / k.T, 0, 1);
  const slam = C.rimZ + 0.12 - REACH;
  const e = u < 0.5 ? u * 0.95 : 0.475 + (u - 0.5) * 1.05;
  p.x = k.x0 + (k.x1 - k.x0) * e; p.y = k.y0 + (k.y1 - k.y0) * e;
  p.z = k.z0 + (slam - k.z0) * u + 4 * k.peak * u * (1 - u);
  p.vx = p.vy = p.vz = 0;
  const has = b.owner === p.i;
  if (has) for (const o of s.p) {
    if (o.team === p.team || o.state !== 'block' || (k.tried >> o.i) & 1) continue;
    if (u > 0.3 && u < 0.97 && o.z > (reach(o) ? 0.1 : 0.3) && hyp(o.x - p.x, o.y - p.y) < 1.05) {
      k.tried |= 1 << o.i;
      const c = (0.36 + (o.st.blk - p.st.dnk) * 0.045 - (p.fire ? 0.2 : 0) - (p.seal > 0 ? 0.12 : 0) + (k.big ? MEGA_RISK : 0)) * (TUNE.blockChance / 0.75);
      if (rnd(s) < c) {
        loose(s, -p.face * rr(s, 3, 6), rr(s, -3, 3), 3.5); b.z = p.z + REACH;
        o.box.blk++; p.streak = p.fire ? p.streak : 0; p.box.fga++;
        emit(s, 'block', { i: o.i, on: p.i, dunk: true }); anger(s, p.i);
        setState(p, 'follow'); p.vz = 0; p.vx = -p.face * 2;
        return;
      }
      if (rnd(s) < 0.4) { knock(s, o, p.face, o.y - p.y, 1); emit(s, 'poster', { i: p.i, on: o.i }); }
    }
  }
  if (u >= 1) {
    if (has) {
      const side = sideOf(s, p.team);
      Object.assign(b, { state: 'dead', owner: -1, x: side * C.hoopX, y: C.hoopY, z: C.rimZ - 0.15, vx: 0, vy: 0, vz: -6, age: 0, sure: false, by: p.i, d: 0 });
      p.box.fga++;
      score(s, p, TUNE.pts2, 'dunk');
      if (k.big) { // paineaalto horjuttaa korin alla seisovia
        for (const o of s.p) if (o !== p && o.z <= 0 && o.state === 'move' && hyp(o.x - p.x, o.y - p.y) < 2.4) { setState(o, 'bumped'); o.vx = (Math.sign(o.x - p.x) || -p.face) * 4.5; o.vy = (Math.sign(o.y - p.y) || 1) * 2; }
        emit(s, 'boom', { i: p.i, side });
      }
      setState(p, 'hang');
    } else { setState(p, 'follow'); }
  }
}

/* ---------- pallo ---------- */
function stepBall(s) {
  const b = s.ball; b.age += DT;
  if (b.state === 'held') {
    const p = s.p[b.owner];
    b.x = p.x + p.face * (p.state === 'shot' && p.moves?.shot === 'behind' ? -0.2 : 0.4); b.y = p.y - 0.02; b.z = p.z + (p.state === 'move' || p.state === 'spin' || p.state === 'dip' ? 0.9 : p.state === 'pivot' || p.state === 'turn' || p.state === 'shoulder' || p.state === 'fake' ? 1.25 : REACH + reach(p));
    return;
  }
  if (b.state === 'pass') {
    const m = s.p[b.to];
    if (b.alley && m.state === 'dunk') {
      const u = Math.min(1, b.age / b.T);
      b.x = b.x0 + (m.x + m.face * 0.2 - b.x0) * u; b.y = b.y0 + (m.y - b.y0) * u; b.z = b.z0 + (m.z + REACH - b.z0) * u + 1.6 * u * (1 - u);
      if (u >= 1) { give(s, m); emit(s, 'catch', { i: m.i }); kinPass(s, m); }
    } else {
      const tz = m.z + 1.3, dx = m.x - b.x, dy = m.y - b.y, dz = tz - b.z, d = hyp(dx, dy, dz), v = TUNE.passSpeed * DT;
      if (d < 0.45 || v >= d) {
        if (m.state === 'fallen') loose(s, b.vx * 0.3, b.vy * 0.3, 3);
        else { give(s, m); m.grace = Math.max(m.grace, 0.12); emit(s, 'catch', { i: m.i }); kinPass(s, m); }
        return;
      }
      b.vx = (dx / d) * TUNE.passSpeed; b.vy = (dy / d) * TUNE.passSpeed; b.vz = 0;
      b.x += (dx / d) * v; b.y += (dy / d) * v; b.z += (dz / d) * v;
    }
    for (const o of s.p) {
      if (o.team === m.team || o.state === 'fallen' || (b.tried >> o.i) & 1 || b.age < 0.05) continue;
      if (hyp(o.x - b.x, o.y - b.y) < 0.62 && b.z < o.z + 2.4 + reach(o) && b.z > o.z + 0.2) {
        b.tried |= 1 << o.i;
        const c = 0.3 + (o.st.stl - 5) * 0.04 + (o.state === 'steal' || o.state === 'block' ? 0.35 : 0);
        if (rnd(s) < c) {
          o.box.stl++; emit(s, 'steal', { i: o.i, from: b.by, inter: true }); anger(s, b.by);
          give(s, o); return;
        }
      }
    }
    if (b.age > 2) loose(s, 0, 0, 1);
    return;
  }

  // vapaa lento
  const pz = b.z;
  b.vz -= BG * DT;
  b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
  const side = b.x > 0 ? 1 : -1, hx = side * C.hoopX, r = C.ballR;
  const hd = hyp(b.x - hx, b.y - C.hoopY);

  if (b.sure && b.vz < 0 && hd < 0.6 && b.z < C.rimZ + 1) { b.x += (hx - b.x) * 0.12; b.y += (C.hoopY - b.y) * 0.12; }
  // kori
  if (b.state !== 'dead' && pz > C.rimZ && b.z <= C.rimZ && hd < C.rimR - 0.02) {
    const team = side === sideOf(s, 0) ? 0 : 1;
    const by = b.by != null && s.p[b.by].team === team ? s.p[b.by] : s.p[team * 2];
    const swish = !b.touched;
    b.state = 'dead'; b.vx *= 0.12; b.vy *= 0.12; b.vz = -3.2; b.age = 0; b.sure = false;
    if (s.phase === 'live') { emit(s, 'net', { side, swish }); score(s, by, b.pts || TUNE.pts2, b.kind || 'jump', b.three); }
    return;
  }
  if (!b.sure && b.state !== 'dead') {
    if (hd > 0.01 && Math.abs(b.z - C.rimZ) < r) { // rauta
      const qx = hx + ((b.x - hx) / hd) * C.rimR, qy = C.hoopY + ((b.y - C.hoopY) / hd) * C.rimR;
      let nx = b.x - qx, ny = b.y - qy, nz = b.z - C.rimZ; const d = hyp(nx, ny, nz);
      if (d < r && d > 0) {
        nx /= d; ny /= d; nz /= d;
        const vn = b.vx * nx + b.vy * ny + b.vz * nz;
        b.x = qx + nx * r; b.y = qy + ny * r; b.z = C.rimZ + nz * r;
        if (vn < 0) {
          b.vx -= 1.62 * vn * nx; b.vy -= 1.62 * vn * ny; b.vz -= 1.62 * vn * nz;
          b.vx += rr(s, -0.4, 0.4); b.vy += rr(s, -0.4, 0.4);
          if (vn < -1) emit(s, 'rim', { side, v: -vn });
          touched(s);
        }
      }
    }
    if (Math.abs(b.x - side * C.boardX) < r && Math.abs(b.y - C.hoopY) < 1 && b.z > 2.85 && b.z < 4.15) { // levy
      const inside = Math.abs(b.x) < C.boardX;
      if (b.vx * side > 0 === inside) { b.vx *= -0.62; emit(s, 'board', { side, v: Math.abs(b.vx) }); touched(s); }
      b.x = side * (C.boardX + (inside ? -r : r));
    }
  }
  if (b.z < r) {
    b.z = r;
    if (b.vz < -0.8) { emit(s, 'bounce', { v: -b.vz }); b.vz *= -0.66; if (b.spin) b.spin *= 0.6; } else b.vz = b.spin = 0; // kierre hiipuu lattiaan
    b.vx *= 0.8; b.vy *= 0.8;
    touched(s);
  }
  if (Math.abs(b.x) > C.hl + 0.5) { b.x = Math.sign(b.x) * (C.hl + 0.5); b.vx *= -0.6; }
  if (b.y < 0.1) { b.y = 0.1; b.vy = Math.abs(b.vy) * 0.6; }
  if (b.y > C.d) { b.y = C.d; b.vy = -Math.abs(b.vy) * 0.6; }

  if (b.state === 'shot') {
    const shooter = s.p[b.by];
    if (b.vz > 0 || b.age < 0.22) for (const o of s.p) {
      if (o.team === shooter.team || o.state !== 'block' || (b.tried >> o.i) & 1) continue;
      if (hyp(o.x + o.face * 0.25 - b.x, o.y - b.y, o.z + 2.4 + reach(o) - b.z) < 0.72) {
        b.tried |= 1 << o.i;
        if (rnd(s) < TUNE.blockChance + (o.st.blk - 6) * 0.04 - (shooter.seal > 0 ? 0.25 : 0) - (b.kind === 'float' ? FLOAT.block : 0) - (b.spin ? PLANT.block : 0) - (b.kind === 'layup' && tentacle(shooter) ? 0.3 : 0) - (b.kind === 'layup' && bags(shooter) ? BAG.block : 0) - (pushes(shooter) ? PUSH.block : 0) - (b.kind === 'layup' && scoops(shooter) ? SCOOP.block : b.kind === 'jump' && lowShot(shooter) ? LOW.block : b.kind === 'jump' && toes(shooter) ? TOE.block : 0)) {
          o.box.blk++; emit(s, 'block', { i: o.i, on: shooter.i }); anger(s, shooter.i);
          if (!shooter.fire) shooter.streak = 0;
          const k = o.face || 1; loose(s, k * rr(s, 3, 6.5), rr(s, -3, 3), rr(s, 1, 4)); return;
        }
      }
    }
    if (b.vz < 0 && b.z < 2.5) touched(s);
  }
  if (b.state === 'loose' && b.age > 0.12) {
    let best = null, bd = 0.85;
    for (const o of s.p) {
      if (!['move', 'block', 'follow', 'steal', 'passing'].includes(o.state) || o.cd > 0.3) continue;
      const d = hyp(o.x - b.x, o.y - b.y);
      if (d < bd && b.z < o.z + 2.45 + reach(o) && b.z > o.z - 0.2) { bd = d; best = o; }
    }
    if (best && s.phase !== 'score') {
      if (s.phase === 'tip') s.phase = 'live';
      const reb = b.miss; b.miss = false;
      give(s, best); best.grace = 0.3; if (best.state === 'block') best.state = 'follow';
      emit(s, reb ? 'rebound' : 'pickup', { i: best.i });
    }
  }
}
function touched(s) {
  const b = s.ball; b.touched = true;
  if (b.state === 'shot') {
    b.state = 'loose'; b.age = 0; b.miss = true; s.shotClock = TUNE.shotClock;
    const p = s.p[b.by]; if (!p.fire) p.streak = 0;
    emit(s, 'miss', { i: b.by });
  }
}

/* ---------- askel ---------- */
const NONE = {};
function fetchBall(s, p) { // oma pelaaja noutaa pallon päätyrajalta itsestään, ohjaus jatkuu heti kun pallo on kädessä
  const dx = s.ball.x - p.x, dy = s.ball.y - p.y, d = hyp(dx, dy); return d > 0.2 ? { x: dx / d, y: dy / d, turbo: s.phaseT > 0.3 && d > 1.2 } : NONE;
}
export function step(s, inputs) {
  s.ev.length = 0; s.t += DT;
  if (s.out?.length) stepOut(s);
  if (s.phase === 'over') { for (const p of s.p) stepPlayer(s, p, NONE); stepBall(s); return; }
  for (const p of s.p) stepPlayer(s, p, s.bench && s.phase === 'score' && p.i === s.inb && p.i === s.ctrl && p.team === s.human ? fetchBall(s, p) : inputs[p.i] || NONE);
  // pelaajat eivät mene toistensa läpi
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = s.p[i], c = s.p[j];
    if (a.z > 0.4 || c.z > 0.4 || a.state === 'fallen' || c.state === 'fallen' || a.state === 'spin' || c.state === 'spin' || a.state === 'dunk' || c.state === 'dunk') continue;
    const dx = c.x - a.x, dy = c.y - a.y, d = hyp(dx, dy), r = 0.7;
    if (a.team !== c.team && d < 0.85 && d > 0.001) { // tankki ei pysähdy puolustajaan
      const T = [a, c].find((p) => p.moves?.drive === 'tank' && s.ball.owner === p.i && (p.state === 'move' || p.state === 'pivot')), o = T === a ? c : a;
      if (T) {
        const ox = o.x - T.x, oy = o.y - T.y, ahead = ox * T.vx + oy * T.vy > 0;
        if (T.state === 'move' && ahead && T.mom > 0.5 && !T.bumpCd && ['move', 'steal'].includes(o.state) && s.phase === 'live') bump(s, T, o);
        const k = Math.min(0.06, (0.85 - d) * 0.5) / d; o.x = clamp(o.x + ox * k, -C.hl - 0.2, C.hl + 0.2); o.y = clamp(o.y + oy * k, 0.15, C.d - 0.1);
        continue;
      }
      const P = [a, c].find((p) => p.moves?.drive === 'barge' && s.ball.owner === p.i && p.state === 'move' && !p.bumpCd && hyp(p.vx, p.vy) > BARGE.v), v2 = P === a ? c : a;
      if (P && s.phase === 'live' && ['move', 'steal'].includes(v2.state) && (v2.x - P.x) * P.vx + (v2.y - P.y) * P.vy > 0) { barge(s, P, v2); continue; }
      const B = [a, c].find((p) => p.moves?.drive === 'bull' && s.ball.owner === p.i && p.state === 'move'), q = B === a ? c : a;
      if (B) { // puolustaja liukuu edestä sivuun eikä hidasta
        const ox = q.x - B.x, oy = q.y - B.y, v = hyp(B.vx, B.vy), push = v > 2 && ox * B.vx + oy * B.vy > 0, k = Math.min(0.09, (0.85 - d) * 0.6) / d, sd = Math.sign(oy) || 1;
        q.x = clamp(q.x + ox * k, -C.hl - 0.2, C.hl + 0.2); q.y = clamp(q.y + oy * k + (push ? sd * 0.03 : 0), 0.15, C.d - 0.1);
        if (push) { B.plow = (B.plow || 0) + DT; if (B.plow > BULL.say && s.t > (B.plowCd || 0) && s.phase === 'live') { B.plow = 0; B.plowCd = s.t + BULL.cd; emit(s, 'plow', { i: B.i, to: q.i }); } }
        continue;
      }
      const W = [a, c].find((p) => p.moves?.guard === 'wall' && p.state === 'move' && s.ball.owner >= 0 && s.p[s.ball.owner].team !== p.team), h = W === a ? c : a;
      if (W && s.ball.owner === h.i && h.state === 'move') { // muuri: kuljettaja ei pääse läpi eikä muuri väisty
        const nx = (h.x - W.x) / d, ny = (h.y - W.y) / d, into = -(h.vx * nx + h.vy * ny), k = Math.min(0.09, (0.85 - d) * 0.6);
        h.x = clamp(h.x + nx * k, -C.hl - 0.2, C.hl + 0.2); h.y = clamp(h.y + ny * k, 0.15, C.d - 0.1);
        if (into > 0) { h.vx += nx * into; h.vy += ny * into; if (into > 2.5 && s.t > (W.wallCd || 0) && s.phase === 'live') { W.wallCd = s.t + BULL.cd; emit(s, 'wall', { i: W.i, to: h.i }); } }
        continue;
      }
    }
    if (d < r && d > 0.001) { const k = ((r - d) / d) * 0.25; a.x -= dx * k; a.y -= dy * k; c.x += dx * k; c.y += dy * k; }
  }
  stepBall(s);

  if (s.phase === 'score') {
    s.phaseT += DT;
    if (s.won) { if (s.phaseT > 1.2) endGame(s); return; }
    if (s.subs?.length) { trySubs(s, s.phaseT > SUBS.max - 0.3); if (s.subs.length) return; }
    const q = s.p[s.inb], b = s.ball;
    if (s.bench && s.p.some((p) => p.entry)) return;
    if (s.phaseT > 0.55 && q.state === 'move' && ((hyp(q.x - b.x, q.y - b.y) < 0.9 && b.z < 1.9) || s.phaseT > 2.4)) {
      const keep = s.ctrl;
      s.phase = 'live'; give(s, q); q.grace = 0.8; emit(s, 'pickup', { i: q.i }); yell(s, q.team);
      if (s.bench && q.team !== s.human) s.ctrl = keep; // ohjaus pysyy tuoreella miehellä
    }
    return;
  }
  if (s.phase === 'live') {
    if (s.yellAt && s.t > s.yellAt) { s.yellAt = 0; emit(s, 'yell', { i: s.yellBy }); }
    const b = s.ball, was = s.shotClock;
    if (b.state === 'held') { s.shotClock -= DT; if (s.shotClock > 0 && s.shotClock < 5 && Math.ceil(was) !== Math.ceil(s.shotClock)) emit(s, 'tick'); }
    const inAir = b.state === 'shot' || (b.state === 'held' && ['dunk', 'layup', 'shot', 'dip', 'fake'].includes(s.p[b.owner].state)) || (b.state === 'pass' && b.alley);
    if (s.shotClock <= 0 && b.state === 'held' && !inAir) {
      const t = 1 - s.p[b.owner].team; emit(s, 'violation', { team: t });
      const q = s.p[closestOf(s, t, b.x, b.y)];
      give(s, q); q.grace = 0.8; if (q.state === 'fallen') setState(q, 'move');
    }
  }
}
function endGame(s) {
  s.phaseT = 0; s.phase = 'over'; emit(s, 'over', { win: s.score[0] > s.score[1] ? 0 : 1 });
  if (s.ball.state === 'held') loose(s, 0, 0, 1);
  s.ball.state = 'dead';
}
