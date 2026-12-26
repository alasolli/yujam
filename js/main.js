import { TUNE, DEFAULTS, KNOBS, PACES } from './tuning.js';
import { newGame, step, boxes, DT, THUMB, thumbReady, pivotReady, tentReady } from './sim.js';
import { think } from './ai.js';
import { PLAYERS, OUTFITS, playerById } from './characters.js';
import { splitTeams } from './teams.js';
import { Renderer, TEXT } from './render.js';
import { drawCharacter, pose, poseFor, blend } from './rig.js';
import { Input } from './input.js';
import * as au from './audio.js';
import { Demo, clipsFor } from './demo.js';
import { drawPoster, prepare, share } from './poster.js';

const $ = (id) => document.getElementById(id), stage = $('stage');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('yujam.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('yujam.' + k, JSON.stringify(v)); } catch {} } };
const tuned = store.get('tune', {});
if (store.get('opt', {}).pace === undefined && tuned.gameSpeed) { delete tuned.gameSpeed; store.set('tune', tuned); } // temponappi korvaa vanhan nopeussäädön
Object.assign(TUNE, tuned);
const saved = store.get('opt', {});
const opt = { four: [], outfit: 'green', level: 0, pace: 0, lefty: false, audio: false, buzz: true, ...saved };
// Tallennetussa joukkueessa voi olla poistettuja pelaajia: tyhjät paikat täytetään muilla
opt.four = [0, 1, 2, 3].map((i) => [].concat(opt.four)[i]).map((id, i, a) => (playerById(id) && a.indexOf(id) === i ? id : null));
for (const p of PLAYERS) if (!opt.four.includes(p.id) && opt.four.includes(null)) opt.four[opt.four.indexOf(null)] = p.id;
const saveOpt = () => store.set('opt', opt);

/* ---------- ruutu: pystyasennossa peli käännetään, jotta se on aina vaakana ---------- */
let W = 0, H = 0, rot = false; const safe = { t: 0, r: 0, b: 0, l: 0 };
const R = new Renderer($('c'));
const input = new Input($('c'), (x, y) => (rot ? [y, innerWidth - x] : [x, y]));
function layout() {
  const w = innerWidth, h = innerHeight; rot = h > w; W = rot ? h : w; H = rot ? w : h;
  stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = rot ? `translateX(${w}px) rotate(90deg)` : '';
  const c = getComputedStyle($('safe')), v = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(c['padding' + k]) || 0);
  [safe.t, safe.r, safe.b, safe.l] = rot ? [v[1], v[2], v[3], v[0]] : v;
  stage.style.setProperty('--sl', safe.l + 'px'); stage.style.setProperty('--sr', safe.r + 'px'); stage.style.setProperty('--st', safe.t + 'px'); stage.style.setProperty('--sb', safe.b + 'px');
  stage.style.setProperty('--z', Math.min(1, W / 800, H / 365).toFixed(3));
  R.resize(W, H, Math.min(devicePixelRatio || 1, 2)); input.lefty = opt.lefty; input.layout(W, H, safe);
}
const relayout = () => { layout(); mark(); }; addEventListener('resize', relayout); addEventListener('orientationchange', () => setTimeout(relayout, 200));

/* ---------- pelin kulku ---------- */
let S, mode = 'menu', acc = 0, last = 0, prev, slow = 0, stop = 0, hintT = 0, endT = 1.8;
const snap = (s) => ({ p: s.p.map((p) => [p.x, p.y, p.z]), b: [s.ball.x, s.ball.y, s.ball.z] });
// teams: { home, away } pelaajien tunnuksina (kaksi ensimmäistä aloittaa, muut penkillä, home[0] on pelaajan valitsema) tai neljä tunnusta ilman vaihtoja. Home pelaa asussa `outfit`.
function setup(teams, outfit, human, seed) {
  const full = !Array.isArray(teams), ids = full ? [...teams.home, ...teams.away] : teams, pl = ids.map(playerById), n = teams.home?.length, T = [OUTFITS[outfit], OUTFITS[outfit === 'green' ? 'white' : 'green']];
  S = newGame({ stats: pl.map((c) => c.st), moves: pl.map((c) => c.moves), teams: full ? [ids.map((_, k) => k).slice(0, n), ids.map((_, k) => k).slice(n)] : null, seed, human, level: opt.level });
  R.crew(pl); R.teams = T; R.chars = pl.slice(0, 4); R.names = R.chars.map((c) => c.name); R.calls = []; R.parts = []; R.say = null; R.cam.x = 0; prev = snap(S); acc = 0; S.meta = { teams, ids, outfit };
}
// Kaikki ottelun pelaajat ja heidän tilastonsa, myös penkillä olevat. team 0 = home
const roster = () => (S.bench ? boxes(S) : S.p.map((p) => p.box)).map((box, k) => ({ id: S.meta.ids[k], team: S.bench ? (k < S.meta.teams.home.length ? 0 : 1) : k >> 1, box }));
const shuffled = () => PLAYERS.map((p) => [Math.random(), p.id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const backdrop = () => setup(splitTeams(), 'green', -1, Date.now() | 0); // tietokoneen ottelu valikon taustalla
function demo() { mode = 'menu'; backdrop(); show('menu'); mark(); input.enabled = false; }
// Arvotut joukkueet valikon riveinä: ylhäällä oma vihreä, alhaalla valkoinen vastustaja
let duo = splitTeams();
function start() {
  au.unlock(); goFull();
  setup(duo, 'green', 0, Date.now() | 0); mode = 'play'; show(null); input.reset(); input.enabled = true; hintT = store.get('played', 0) < 3 ? 12 : 0;
  R.call(TUNE.winScore === 10 ? 'KYMMENESTÄ POIKKI!' : 'PELI ALKAA!', '#fff', 0.85, 1.3); au.play('start');
}
function goFull() {
  if (!matchMedia('(pointer:coarse)').matches) return; const d = document.documentElement;
  try { (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d, { navigationUI: 'hide' })?.then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch {}
}
function show(id) { for (const e of document.querySelectorAll('.scr')) e.hidden = e.id !== id; $('pause').hidden = mode !== 'play' || !!id; }

const HIT = { nudge: [0.02, 12], bump: [0.05, 25], shove: [0.06, 25], block: [0.07, 30], poster: [0.05, 20], steal: [0.03, 15], thumb: [0.12, 60] };
// Peukalokikan hidastus: peukalo nousee pystyyn (noin 1,1 s), tökkäys on hyvin hidas (noin 1,5 s) ja pomppu vähän nopeampi. Säätö "Hidastukset" vaikuttaa tähänkin.
const thumbDt = (dt, raw, s = S) => { const p = mode !== 'menu' && s.p.find((q) => q.state === 'thumb' && q.t < THUMB.hit + 0.24); return p ? dt + (Math.min(dt, raw * (p.t < THUMB.aim ? 0.18 : p.t < THUMB.hit ? 0.08 : 0.42)) - dt) * Math.min(1, TUNE.slowmo) : dt; };
// Tykkidonkin lakipiste näkyy hidastettuna
const megaDt = (dt, s = S) => (mode !== 'menu' && s.p.some((q) => q.state === 'dunk' && q.dk.big && q.t > q.dk.T * 0.42 && q.t < q.dk.T * 0.78) ? dt * (1 - 0.42 * Math.min(1, TUNE.slowmo)) : dt);
function onEvents() {
  for (const e of S.ev) {
    R.event(e, S);
    if (mode === 'menu') continue;
    if (e.type === 'score') { if (e.kind === 'dunk') { au.play('dunk'); au.buzz(60); stop = 0.1 * TUNE.slowmo; slow = 0.35 * TUNE.slowmo; } if (e.hot === 'fire') au.play('fire'); }
    else au.play(e.type === 'seated' ? 'catch' : e.type, e); // läpsy penkillä
    if (e.type === 'shoot' && e.q > 0.82 && S.p[e.i].team === 0) au.play('perfect');
    if (HIT[e.type]) { stop = Math.max(stop, HIT[e.type][0] * TUNE.slowmo); const me = e.i === S.ctrl || e.to === S.ctrl; if (me) au.buzz(HIT[e.type][1]); }
    if (e.type === 'boom') { slow = 0.55 * TUNE.slowmo; au.buzz(120); }
    if (e.type === 'tentacle' && e.i === S.ctrl && S.p[e.i].thread) slow = 0.75 * TUNE.slowmo; // oma lonkeroheitto näkyy hidastettuna
    if (e.type === 'over') endT = 1.8;
  }
}
R.onRant = (snd) => mode === 'play' && au.play(snd);
R.onDribble = () => mode === 'play' && au.play('dribble');

function results() {
  if (mode !== 'play') return; mode = 'over'; input.enabled = false; store.set('played', store.get('played', 0) + 1);
  const w = S.score[0] > S.score[1] ? 0 : 1, all = roster().map((q) => ({ ch: playerById(q.id), team: q.team, pts: q.box.pts })).sort((a, b) => b.pts - a.pts), of = (t) => all.filter((q) => q.team === t);
  $('resT').textContent = w ? 'TAPPIO' : 'VOITTO!';
  drawPoster($('poster'), { win: of(w).slice(0, 3), lost: of(1 - w)[0], score: [S.score[w], S.score[1 - w]], outfits: [R.teams[w], R.teams[1 - w]] }); $('share').disabled = true; prepare($('poster'), () => ($('share').disabled = false)); show('over');
}

export function frame(now) {
  const raw = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (mode === 'demo') return demoFrame(raw);
  if (mode !== 'pause' && S) {
    let dt = raw * TUNE.gameSpeed * PACES[opt.pace][1];
    if (stop > 0) { stop -= raw; dt *= 0.04; } else if (slow > 0) { slow -= raw; dt *= 0.4; }
    dt = megaDt(thumbDt(dt, raw));
    acc += dt;
    while (acc >= DT) {
      acc -= DT; prev = snap(S);
      const inp = S.p.map((p) => (p.i === S.ctrl && S.human === p.team && mode === 'play' ? input.read() : think(S, p.i)));
      if (mode === 'menu') for (const i of inp) i.special = i.special && S.ball.owner >= 0;
      step(S, inp); onEvents(); if (mode === 'play') au.shoes(S, DT);
      if (S.phase === 'over' && mode === 'menu') backdrop();
    }
    R.draw(S, prev, acc / DT, dt, { demo: mode === 'menu', raw });
    if (mode === 'play' || mode === 'over') R.hud(S, safe, raw);
    if (mode === 'play' && S.phase === 'over' && (endT -= raw) <= 0) results();
    if (mode === 'play') {
      const me = S.p[S.ctrl], has = S.ball.owner === me.i, mine = S.ball.owner >= 0 && S.p[S.ball.owner].team === 0;
      const ready = has ? 0 : thumbReady(S, me); // peukalo syttyy nappiin
      input.draw(R.g, has ? { shoot: me.moves?.shot === 'floater' ? 'FLOATERI' : tentReady(S, me) ? 'LONKERO' : 'HEITÄ', pass: 'SYÖTÄ', special: pivotReady(S, me) ? (me.moves.post === 'fake' ? 'KIKKA' : me.moves.post === 'shoulder' ? 'OLKA' : 'PIVOT') : 'PYÖRI' } : { shoot: 'HYPPÄÄ', pass: ready === 2 ? 'PEUKALO' : input.read().turbo ? 'TÖNÄISE' : 'RIISTÄ', special: 'VAIHDA' }, TEXT, me.boost, ready, now / 1000);
      if (hintT > 0 && !R.cam.cine) { hintT -= raw; hint(12 - hintT); }
    }
  }
  if (!$('menu').hidden) drawCards(raw);
}
const HINTS = ['Työnnä tikku reunaan asti: turbo', 'Pidä HEITÄ pohjassa ja päästä irti hypyn huipulla', 'Turbo + HEITÄ korin lähellä: donkki'];
function hint(t) { const g = R.g, s = input.touchUsed ? HINTS[Math.min(2, t / 4 | 0)] : ['WASD tai nuolet liikuttavat, Shift on turbo', 'J tai välilyönti heittää: päästä irti hypyn huipulla. K syöttää, L pyörii', 'Shift + J korin lähellä: donkki'][Math.min(2, t / 4 | 0)]; g.font = `600 19px ${TEXT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(s).width + 30, y = H - 44 - safe.b - input.keysHeight(); g.fillStyle = 'rgba(27,19,16,.86)'; g.beginPath(); g.roundRect(W / 2 - w / 2, y, w, 32, 16); g.fill(); g.fillStyle = '#fff6e2'; g.fillText(s, W / 2, y + 17); }

/* ---------- valikko ---------- */
const figs = []; // liikkuvat hahmokuvat
const fig = (cv, w, h, sc, x, y) => ({ g: cv.getContext('2d'), w, h, sc, x, y, an: { P: pose({}), time: Math.random() * 5, speed: 0, phase: 0, cheer: 0 }, i: figs.length });
const two = PLAYERS.length > 8; // iso joukkue: kaksi riviä ja kortteihin muotokuvat
$('roster').classList.toggle('two', two);
PLAYERS.forEach((p) => {
  const b = document.createElement('div'); b.className = 'card'; b.innerHTML = `<canvas width="${two ? 170 : 176}" height="${two ? 150 : 300}"></canvas><strong>${p.name}</strong><span>#${p.num}</span>`;
  $('roster').append(b); figs.push(Object.assign(two ? fig(b.firstChild, 170, 150, 150, 82, 330) : fig(b.firstChild, 176, 300, 114, 84, 290), { b, p }));
});
// Päälaen korkeus hiuksineen: muotokuvaa lasketaan, jos pää ei muuten mahdu nappiin
const headTop = (L) => 1.4 * L.height + 0.06 + L.neck + 0.262 * L.head * (0.55 + 0.45 * L.height) * (0.98 + L.faceH * (1.26 + Math.max(0, L.hairVol - 1) * 0.5 + L.tuft * 0.55));
// Koko nimi aina näkyviin: etunimi ja sukunimi omille riveilleen, ja pienempi fontti jos ei muuten mahdu
function fitName(el, c) {
  const room = el.parentNode.clientWidth - 8, [first, ...rest] = c.name.split(' '), last = rest.join(' '); if (room <= 0) return;
  const put = (rows) => { el.style.fontSize = ''; el.replaceChildren(...rows.map((r) => Object.assign(document.createElement('span'), { textContent: r }))); const base = parseFloat(getComputedStyle(el).fontSize); return [base, Math.min(1, room / Math.max(...[...el.children].map((q) => q.offsetWidth)))]; };
  let [base, k] = put([first, last]);
  if (k < 0.8 && last.includes('-')) { [base, k] = put([first, ...last.replace('-', '- ').split(' ')]); k = Math.min(k, el.clientHeight / 3 / base); } // väliviivallinen sukunimi kolmelle riville
  el.style.fontSize = base * k + 'px';
}
function mark() {
  [duo.home, duo.away].forEach((ids, t) => ids.forEach((id) => { const f = figs.find((q) => q.p.id === id), o = t ? 'white' : 'green'; f.o = OUTFITS[o]; f.b.dataset.side = o; f.b.style.gridRow = t + 1; $('roster').append(f.b); }));
  $('roster').style.setProperty('--n', Math.max(duo.home.length, duo.away.length));
  figs.forEach((f) => { fitName(f.b.children[1], f.p); f.an.wide = two || !!f.p.moves?.rant; f.an.plain = !!f.p.moves?.plain; }); // kädet eivät peitä kasvoja
  for (const b of $('level').children) b.setAttribute('aria-pressed', +b.dataset.v === opt.level);
  paceLabel();
}
function drawCards(dt) {
  for (const f of figs) { const { g, an } = f; an.time += dt; an.cheer = f.on ? 1 + (f.i % 2) : 0; an.star = f.on && f.p.moves?.cheer === 'star'; an.tight = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, f.w, f.h); blend(an.P, poseFor({ state: 'move', t: 0, z: 0, i: f.i }, an, {}), Math.min(1, dt * 12)); const k = f.sc / (0.45 + 0.55 * Math.min(1.24, f.p.look.height)); g.translate(f.x, f.h < 200 ? Math.max(f.y, headTop(f.p.look) * k + 8) : f.y); g.scale(k, k); drawCharacter(g, f.p, f.o, an.P, { expr: f.on && !an.star && !f.p.moves?.plain ? 'happy' : 'calm' }); }
}
const SPEAKER = (on) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke-linejoin="round"/>${on ? '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
function setSound(on, first) { // äänet päälle tai pois: valikon ja tauon nappi sekä säädöt
  au.snd.on = opt.audio = on; for (const b of document.querySelectorAll('.snd')) { b.innerHTML = SPEAKER(on) + `<span>Äänet: ${on ? 'päällä' : 'pois'}</span>`; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', 'Äänet'); }
  if (first) return; saveOpt(); if (on) { au.unlock(); setTimeout(() => au.play('ui'), 80); } else au.suspend();
}
for (const b of document.querySelectorAll('.snd')) b.onclick = () => setSound(!opt.audio);
const paceBtns = document.querySelectorAll('.pace'), paceLabel = () => { for (const b of paceBtns) b.textContent = 'Tempo: ' + PACES[opt.pace][0]; };
for (const b of paceBtns) b.onclick = () => { opt.pace = (opt.pace + 1) % PACES.length; saveOpt(); au.unlock(); au.play('ui'); paceLabel(); };
$('gear').onclick = () => { au.unlock(); au.play('ui'); show('opts'); };
$('play').onclick = start;
$('dice').onclick = () => { duo = splitTeams(); au.unlock(); au.play('ui'); mark(); };
$('level').onclick = (e) => { if (e.target.dataset.v) { opt.level = +e.target.dataset.v; saveOpt(); au.unlock(); au.play('ui'); mark(); } };
$('share').onclick = share;
$('next').onclick = () => { duo = splitTeams(); start(); };
$('toMenu').onclick = $('quit').onclick = demo;
$('pause').onclick = () => { if (mode === 'play') { mode = 'pause'; input.reset(); input.enabled = false; show('paused'); } };
$('resume').onclick = () => { au.unlock(); mode = 'play'; input.enabled = true; show(null); };
let back = 'menu'; for (const b of document.querySelectorAll('.toTune')) b.onclick = () => { back = b.dataset.b; knobs(); show('tune'); };
for (const b of document.querySelectorAll('.toHelp')) b.onclick = () => { back = b.dataset.b; show('help'); };
for (const b of document.querySelectorAll('.back')) b.onclick = () => { const to = b.dataset.b || back; show(to); if (to === 'menu') mark(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { $('pause').onclick(); au.suspend(); } else if (mode !== 'menu') au.unlock(); });
for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, (e) => e.preventDefault());

/* ---------- demo-moodi: liikkeiden katselu ---------- */
const D = new Demo(R), dm = { c: PLAYERS[0].id, clip: null, speed: 1, near: true, all: false, game: false, ...store.get('demo', {}) }, SPEEDS = [[1, '100 %'], [0.5, '50 %'], [0.25, '25 %'], [0.1, '10 %']];
let playing = true, rest = 0, clips = [], shownT = '';
const teamsNow = () => [OUTFITS[opt.outfit], OUTFITS[opt.outfit === 'green' ? 'white' : 'green']];
function openDemo() { au.unlock(); goFull(); mode = 'demo'; input.reset(); input.enabled = false; if (!playerById(dm.c)) dm.c = PLAYERS[0].id; show('demo'); dm.game ? demoGame() : demoClip(); }
function demoClip(id = dm.clip) {
  const c = playerById(dm.c); clips = clipsFor(c); const k = clips.find((q) => q.id === id) || clips[0]; dm.clip = k.id; dm.game = false;
  D.clip(c, k, teamsNow()); rest = 0; playing = true; demoUi();
}
function demoGame(four = opt.four) { dm.game = true; const f = D.focus; D.game(four, teamsNow(), Date.now() | 0); D.focus = f; rest = 0; playing = true; demoUi(); }
function demoUi() {
  store.set('demo', dm); D.near = dm.near; const c = playerById(dm.c), el = $('dlist'), top = el.scrollTop, item = (id, on, name, own) => `<button data-id="${id}" aria-pressed="${on}"${own ? ' class="own"' : ''}>${name}</button>`;
  $('demo').classList.toggle('game', dm.game); $('demo').classList.toggle('slim', W < 700); $('dname').textContent = c.name;
  el.innerHTML = dm.game ? D.match[0].map((id, i) => item(i, D.focus === i, playerById(id).name)).join('') + item('new', false, 'Arvo pelaajat') : clips.map((q) => item(q.id, q.id === dm.clip, q.name, q.own)).join('');
  el.scrollTop = top; const on = el.querySelector('[aria-pressed=true]'); if (on && (on.offsetTop < el.scrollTop || on.offsetTop + on.offsetHeight > el.scrollTop + el.clientHeight)) el.scrollTop = on.offsetTop - 8;
  $('dmoves').setAttribute('aria-pressed', !dm.game); $('dmatch').setAttribute('aria-pressed', dm.game); $('dall').setAttribute('aria-pressed', dm.all);
  $('dspeed').innerHTML = SPEEDS.map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === dm.speed}">${n}</button>`).join('');
  $('dview').textContent = dm.near ? 'Koko kenttä' : 'Lähikuva'; demoPlay(playing);
}
function demoPlay(on) { playing = on; $('dplay').classList.toggle('on', on); $('dplay').setAttribute('aria-label', on ? 'Pysäytä' : 'Toista'); }
function demoWho(d) { const i = PLAYERS.findIndex((p) => p.id === dm.c); dm.c = PLAYERS[(i + d + PLAYERS.length) % PLAYERS.length].id; $('dlist').scrollTop = 0; }
function demoNext() { // kaikki putkeen: hahmon liikkeet järjestyksessä, sitten seuraava hahmo
  if (!dm.all) { D.seek(1); return; }
  const i = clips.findIndex((q) => q.id === dm.clip) + 1; if (i < clips.length) demoClip(clips[i].id); else { demoWho(1); demoClip(clipsFor(playerById(dm.c))[0].id); }
}
function demoFrame(raw) {
  let dt = 0;
  if (playing && rest > 0) { if ((rest -= raw) <= 0) demoNext(); } // pieni hengähdys ennen uusintaa
  else if (playing) {
    dt = thumbDt(raw * TUNE.gameSpeed * PACES[opt.pace][1] * dm.speed, raw, D.S); dt = megaDt(dt, D.S);
    const more = D.play(dt, (f) => { if (dm.speed < 0.5) return; au.shoes(f.s, 1 / 60); if (f.drib) au.play('dribble'); if (f.rant) au.play(f.rant); for (const e of f.s.ev) au.play(e.type === 'score' && e.kind === 'dunk' ? 'dunk' : e.type, e); });
    if (!more) rest = 0.6; else if (dm.game && D.S.phase === 'over' && D.S.phaseT === 0 && D.pos >= D.length - 1 && (endT -= raw) <= 0) { endT = 1.8; demoGame(D.match[0]); }
  }
  const L = $('dlist').offsetLeft + $('dlist').offsetWidth, cx = (L + W) / 2; D.draw(dt, raw, cx); R.shouts(playing ? raw : 0, dm.near ? cx : W / 2, dm.near ? 0.24 : 0.3, dm.near ? 0.55 : 0.8);
  $('dfill').style.width = (D.pos - 1) / Math.max(1, D.length - 1) * 100 + '%';
  const t = dm.game ? D.S.score.join(' – ') : ((D.pos - 1) / 60).toFixed(2).replace('.', ',') + ' s'; if (t !== shownT) $('dtime').textContent = shownT = t;
}
const tap = (id, f) => { $(id).onclick = (e) => { au.unlock(); f(e.target.closest('button')); document.activeElement?.blur?.(); }; };
const demoStep = (d) => { demoPlay(false); rest = 0; D.seek(Math.round(D.pos) + d); };
tap('demoBtn', openDemo); tap('dback', demo); tap('dprev', () => { demoWho(-1); demoClip(); }); tap('dnext', () => { demoWho(1); demoClip(); });
tap('dmoves', () => demoClip()); tap('dmatch', () => demoGame());
tap('dall', () => { dm.all = !dm.all; demoUi(); }); tap('dview', () => { dm.near = !dm.near; demoUi(); });
tap('dspeed', (b) => { if (b) { dm.speed = +b.dataset.v; demoUi(); } });
tap('dlist', (b) => { if (!b) return; if (!dm.game) demoClip(b.dataset.id); else if (b.dataset.id === 'new') demoGame(shuffled().slice(0, 4)); else { D.focus = +b.dataset.id; dm.near = true; demoUi(); } });
const demoToggle = () => { if (!playing && !dm.game && D.pos >= D.length) { rest = 0; D.seek(1); } demoPlay(!playing); };
tap('dplay', demoToggle); $('c').addEventListener('click', () => { if (mode === 'demo') demoToggle(); });
for (const [id, d] of [['dstepB', -1], ['dstepF', 1]]) { // yksi kuva kerrallaan, pohjassa pitäminen kelaa
  let h; const end = () => { clearTimeout(h); h = 0; }; $(id).addEventListener('pointerdown', () => { end(); demoStep(d); const go = () => { demoStep(d); h = setTimeout(go, 50); }; h = setTimeout(go, 350); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(t, end);
  $(id).onclick = (e) => { if (!e.detail) demoStep(d); };
}
{ // aikajana: sormella mihin kohtaan tahansa, myös kun ruutu on käännetty
  const el = $('dbar'); let on = false; const at = (e) => { const r = el.getBoundingClientRect(), u = rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; demoPlay(false); rest = 0; D.seek(1 + Math.min(1, Math.max(0, u)) * (D.length - 1)); };
  el.addEventListener('pointerdown', (e) => { on = true; try { el.setPointerCapture(e.pointerId); } catch {} at(e); }); el.addEventListener('pointermove', (e) => on && at(e));
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { on = false; });
}
addEventListener('keydown', (e) => { if (mode !== 'demo') return; const f = { Space: demoToggle, ArrowLeft: () => demoStep(-1), ArrowRight: () => demoStep(1), Escape: demo }[e.code]; if (f) { e.preventDefault(); f(); } });

/* ---------- tuntuman säädöt ---------- */
const fmt = (v) => String(+(+v).toFixed(2)).replace('.', ',');
function knobs() {
  $('knobs').innerHTML = KNOBS.map(([k, n, a, b, s], i) => `<div class="kn${TUNE[k] !== DEFAULTS[k] ? ' ch' : ''}"><span>${n}</span><button data-i="${i}" data-d="-1" aria-label="${n}, vähennä">−</button><output>${fmt(TUNE[k])}</output><button data-i="${i}" data-d="1" aria-label="${n}, lisää">+</button></div>`).join('')
    + `<div class="kn"><span>Vasenkätinen ohjaus</span><button class="wide" id="lefty">${opt.lefty ? 'Päällä' : 'Pois'}</button></div><div class="kn"><span>Äänet</span><button class="wide" id="sound">${opt.audio ? 'Päällä' : 'Pois'}</button></div><div class="kn"><span>Värinä</span><button class="wide" id="buzz">${opt.buzz ? 'Päällä' : 'Pois'}</button></div>`;
}
$('knobs').onclick = (e) => {
  const t = e.target; if (t.id === 'lefty') { opt.lefty = !opt.lefty; layout(); } else if (t.id === 'sound') setSound(!opt.audio); else if (t.id === 'buzz') au.snd.buzz = opt.buzz = !opt.buzz;
  else if (t.dataset.d) { const [k, , a, b, s] = KNOBS[t.dataset.i]; TUNE[k] = +Math.min(b, Math.max(a, TUNE[k] + s * t.dataset.d)).toFixed(3); store.set('tune', Object.fromEntries(Object.keys(TUNE).filter((q) => TUNE[q] !== DEFAULTS[q]).map((q) => [q, TUNE[q]]))); } else return;
  saveOpt(); knobs();
};
$('reset').onclick = () => { Object.assign(TUNE, DEFAULTS); store.set('tune', {}); knobs(); };
$('copy').onclick = () => { const s = KNOBS.filter(([k]) => TUNE[k] !== DEFAULTS[k]).map(([k, n]) => `${n}: ${fmt(TUNE[k])} (oli ${fmt(DEFAULTS[k])})`).join('\n') || 'Oletussäädöt'; navigator.clipboard?.writeText(s).then(() => { $('copy').textContent = 'Kopioitu'; }, () => { $('copy').textContent = 'Kopiointi ei onnistunut'; }); setTimeout(() => ($('copy').textContent = 'Kopioi säädöt'), 1600); };

/* ---------- kotinäyttö ja toiminta ilman verkkoa (vain omassa osoitteessa, ei upotettuna) ---------- */
const framed = window.top !== window, installed = navigator.standalone || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
if (framed || installed) document.documentElement.classList.add('app');
if (!framed && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- käynnistys; kesken oleva peli säilyy, kun uusi versio latautuu ---------- */
au.snd.buzz = opt.buzz; setSound(opt.audio, true);
export const dbg = { roster, get S() { return S; }, R, input, start, D, get mode() { return mode; }, setup, TUNE };
if (new URLSearchParams(location.search).has('dbg')) window.dbg = dbg;
function boot(d) {
  layout(); mark(); document.fonts?.ready.then(() => mark());
  if (d && d.S && d.S.meta?.ids?.every(playerById) && d.S.phase !== 'over') { setup(d.S.meta.teams, d.S.meta.outfit, 0, 1); S = d.S; prev = snap(S); mode = 'pause'; show('paused'); } else demo();
  if (!window.__manual) requestAnimationFrame(function f(t) { requestAnimationFrame(f); frame(t); });
}
const hot = window.claude?.hot; hot?.snapshot?.(() => (mode === 'play' || mode === 'pause' ? { S } : {}));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
