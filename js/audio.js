// Kaikki äänet lasketaan koodilla, joten pelissä ei ole äänitiedostoja ladattavana.
// Iskut ovat värähteleviä kappaleita (pallo, lattia, rauta, levy), kengät tarttuvaa ja luistavaa kumia,
// ja kaikki soi saman pienen koulusalin kaiussa. Näytteet lasketaan kerran, ja niistä soitetaan vaihtelevia versioita.
const SR = 32000, TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + (a - b) * Math.random();
let ac, out, bus, room, noise; export const snd = { on: false, buzz: true }; // äänet ovat oletuksena pois

/* ---------- näytteiden laskenta (puhdasta dataa, toimii myös ilman selainta) ---------- */
const blank = (d) => new Float32Array(Math.ceil(d * SR));
// Vaimeneva värähtely: taajuus, voimakkuus, vaimenemisaika (60 dB), liuku alussa
function ring(o, f, a, t60, at = 0, bend = 0) {
  const s = Math.floor(at * SR), n = Math.min(o.length, s + Math.ceil(t60 * SR)), k = Math.exp(-6.9 / (t60 * SR)); let ph = rnd(0.4), g = a;
  for (let i = s; i < n; i++) { const u = (i - s) / SR; o[i] += Math.sin(ph) * g * Math.min(1, u / 0.0006); g *= k; ph += (TAU * f * (1 + bend * Math.exp(-u / 0.012))) / SR; }
}
// Kohinapurske suodattimen läpi: taajuus liukuu f0 -> f1, shape(u) on verhokäyrä 0..1
function air(o, f0, f1, q, a, d, at = 0, shape = (u) => (1 - u) ** 3) {
  const s = Math.floor(at * SR), n = Math.min(o.length, s + Math.floor(d * SR)); let lo = 0, bp = 0;
  for (let i = s; i < n; i++) { const u = (i - s) / (d * SR), c = 2 * Math.sin((Math.PI * Math.min(5000, f0 * (f1 / f0) ** u)) / SR); lo += c * bp; bp += c * (rnd(1, -1) - lo - q * bp); o[i] += bp * a * shape(u) * Math.min(1, (i - s) / 12); }
}
const level = (o) => { let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < o.length; i++) o[i] /= m || 1; const f = Math.min(o.length, 200); for (let i = 0; i < f; i++) o[o.length - 1 - i] *= i / f; return o; };
const ball = (o, a, at = 0) => { for (const [f, g, t] of [[945, 0.5, 0.11], [1510, 0.2, 0.07], [2040, 0.1, 0.05]]) ring(o, f * rnd(1.03, 0.97), a * g, t, at); }; // koripallon ontto kumahdus
const iron = (o, a, t, at = 0) => { for (const [f, g, k] of [[287, 0.5, 1], [463, 0.8, 0.9], [742, 1, 0.75], [1108, 0.7, 0.55], [1630, 0.5, 0.4], [2310, 0.3, 0.28], [3240, 0.16, 0.2]]) ring(o, f * rnd(1.02, 0.98), a * g * rnd(1.2, 0.7), t * k, at); };
const boards = (o, a, at = 0) => { for (const [f, g, t] of [[92, 1, 0.2], [168, 0.8, 0.15], [247, 0.55, 0.11], [395, 0.5, 0.08]]) ring(o, f * rnd(1.04, 0.96), a * g, t, at, 0.25); }; // puulattian tömähdys
const flesh = (o, a, at = 0) => { ring(o, 118, a, 0.12, at, 0.5); ring(o, 215, a * 0.5, 0.07, at, 0.3); air(o, 520, 260, 1.1, a * 0.9, 0.07, at); };
const slap = (o, a, at = 0) => { air(o, 1500, 800, 0.9, a, 0.035, at); ring(o, 410, a * 0.35, 0.05, at); };
// Kengän vinkaisu: kumi tarttuu ja luistaa. Sävel liukuu, tärisee ja katkeaa äkisti.
function rubber(o, f, d, a, at = 0, bend = rnd(0.35, -0.3)) {
  const s = Math.floor(at * SR), N = Math.floor(d * SR), hook = rnd(0.25, 0.05), rough = rnd(130, 70); let ph = 0, w = 0, am = 0, r = 0;
  for (let i = 0; i < N && s + i < o.length; i++) {
    const u = i / N; w += (rnd(1, -1) - w) * 0.03; am += (rnd(1, -1) - am) * 0.02; r += (TAU * rough) / SR;
    ph += (TAU * f * (1 - hook * Math.exp(-u * 14) + bend * u * u + 0.09 * w)) / SR;
    const wave = Math.sin(ph) + 0.55 * Math.sin(2 * ph + 0.6) + 0.34 * Math.sin(3 * ph + 1.1) + 0.14 * Math.sin(4 * ph);
    o[s + i] += a * wave * (0.72 + 0.28 * Math.sin(r) + 1.3 * am) * Math.min(1, i / 90) * Math.min(1, (1 - u) * 7) * (1 - 0.45 * u);
  }
}
const pea = (o, d, at = 0) => { const s = Math.floor(at * SR), n = Math.floor(d * SR); let a = 0, b = 0; for (let i = 0; i < n && s + i < o.length; i++) { const t = i / SR, tr = 0.5 + 0.5 * Math.sin(TAU * 38 * t), e = Math.min(1, t / 0.012) * Math.min(1, (n - i) / 500); a += (TAU * (2280 + 70 * tr)) / SR; b += (TAU * (2790 + 60 * tr)) / SR; o[s + i] += e * (0.45 + 0.55 * tr) * (Math.sin(a) + 0.8 * Math.sin(b) + 0.08 * rnd(1, -1)); } }; // tuomarin pilli
const wood = (o, f, a, t, at = 0) => { ring(o, f, a, t, at); ring(o, f * 3.93, a * 0.28, t * 0.35, at); ring(o, f * 9.5, a * 0.06, t * 0.12, at); }; // marimban laatta
// nimi: [versioita, kesto, laskenta]
export const SAMPLES = {
  dribble: [5, 0.24, (o) => { boards(o, 0.8); ball(o, 0.75); air(o, 900, 420, 1, 0.5, 0.018); }],
  step: [4, 0.16, (o) => { ring(o, 105, 1, 0.1, 0, 0.4); ring(o, 230, 0.5, 0.06); air(o, 420, 300, 1, 0.5, 0.03); }],
  squeak: [14, 0.24, (o, k) => { const f = rnd(1950, 1050), d = rnd(0.13, 0.05); rubber(o, f, d, 1); if (k % 3 === 0) rubber(o, f * rnd(1.25, 0.85), rnd(0.07, 0.04), 0.7, d + rnd(0.035, 0.015)); }],
  skid: [4, 0.4, (o) => { rubber(o, rnd(1500, 1150), rnd(0.28, 0.2), 1, 0, rnd(0.5, 0.25)); rubber(o, rnd(1900, 1600), 0.07, 0.5, 0.29); }],
  net: [5, 0.32, (o) => { for (let i = 0; i < 26; i++) { const u = Math.random() ** 0.8; air(o, rnd(3600, 1500) * (1 - 0.35 * u), 1100, 1.1, 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.12)), rnd(0.026, 0.008), u * 0.17); } ring(o, 190, 0.5, 0.06, 0.03); air(o, 700, 380, 1.2, 0.8, 0.07, 0.02); }], // narut läpsyvät, ei suhise
  rim: [5, 0.75, (o) => { iron(o, 0.8, rnd(0.62, 0.45)); ball(o, 0.5); air(o, 1600, 900, 1, 0.5, 0.012); }],
  rattle: [3, 0.8, (o) => { let t = 0, g = 0.7; for (let i = 0; i < 7; i++) { iron(o, g, 0.22, t); t += rnd(0.075, 0.045); g *= 0.72; } }],
  board: [4, 0.42, (o) => { for (const [f, g, t] of [[128, 1, 0.24], [205, 0.9, 0.2], [334, 0.7, 0.15], [520, 0.4, 0.1], [815, 0.25, 0.07]]) ring(o, f * rnd(1.03, 0.97), g, t); ball(o, 0.6); air(o, 1100, 600, 1, 0.5, 0.015); }],
  slam: [3, 0.95, (o) => { boards(o, 1.1); flesh(o, 0.8); iron(o, 0.75, 0.8); let t = 0.07; for (let i = 0; i < 5; i++) { iron(o, 0.34 * 0.7 ** i, 0.2, t); t += rnd(0.08, 0.05); } for (const [f, g] of [[128, 1.2], [205, 0.9], [334, 0.6]]) ring(o, f, g, 0.4, 0.012); }],
  thud: [4, 0.3, (o) => { flesh(o, 1); boards(o, 0.5, 0.01); }],
  fall: [3, 0.42, (o) => { flesh(o, 0.8); boards(o, 1, 0.1); air(o, 500, 300, 1, 0.5, 0.06, 0.1); boards(o, 0.4, 0.2); }],
  slap: [4, 0.16, (o) => { slap(o, 1); ball(o, 0.45); }],
  palm: [4, 0.14, (o) => { slap(o, 0.5); ring(o, 175, 0.7, 0.07, 0, 0.3); ball(o, 0.35); }],
  boom: [1, 1.5, (o) => { ring(o, 58, 1.5, 1.3, 0, 0.9); ring(o, 97, 1, 0.8, 0, 0.7); air(o, 260, 70, 1.2, 1.6, 0.8); for (let i = 0; i < 6; i++) boards(o, 0.7 * 0.7 ** i, 0.09 + i * 0.085); iron(o, 0.4, 0.9); }],
  clap: [4, 0.12, (o) => { for (let i = 0; i < 4; i++) air(o, rnd(1700, 1000), 900, 0.8, rnd(1, 0.5), 0.03, rnd(0.022)); }],
  stamp: [3, 0.32, (o) => { for (let i = 0; i < 4; i++) boards(o, rnd(1, 0.5), rnd(0.03)); }],
  whistle: [2, 0.34, (o) => pea(o, 0.3)],
  final: [1, 1.35, (o) => { pea(o, 0.22); pea(o, 0.95, 0.34); }],
  tock: [2, 0.16, (o) => wood(o, 620, 1, 0.12)],
  chime: [1, 0.6, (o) => { wood(o, 659, 0.8, 0.4); wood(o, 988, 1, 0.5, 0.075); }],
};
const made = {}, last = {};
function sample(n, k) { // versio lasketaan, kun sitä ensi kerran tarvitaan
  const B = (made[n] ||= []); if (B[k]) return B[k]; const o = blank(SAMPLES[n][1]); SAMPLES[n][2](o, k); level(o);
  B[k] = ac.createBuffer(1, o.length, SR); B[k].getChannelData(0).set(o); return B[k];
}
function hall() { // koulusali: seinien ensiheijastukset, kovien seinien väliin jäävä kaiku ja lyhyt, tummeneva häntä
  const R = ac.sampleRate, n = Math.floor(0.95 * R), b = ac.createBuffer(2, n, R); // kaiun taajuuden on oltava sama kuin laitteen
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / R; lp += (rnd(1, -1) - lp) * (0.12 + 0.5 * Math.exp(-t * 9)); d[i] = t < 0.012 ? 0 : lp * 0.5 * Math.exp(-6.9 * t / 0.85) * Math.min(1, (t - 0.012) / 0.03); }
    for (const [ms, g] of [[9, 0.9], [14, 0.7], [21, 0.6], [29, 0.5], [47, 0.42], [94, 0.24], [141, 0.14]]) d[Math.floor((ms + c * 1.7) * R / 1000)] += g * (ms % 2 ? 1 : -1); }
  return b;
}

/* ---------- soitto ---------- */
export function unlock() {
  if (!snd.on) return; // hiljaisena peli ei koske puhelimen ääniin, joten oma musiikki saa soida
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); bus = ac.createDynamicsCompressor(); bus.threshold.value = -14; bus.ratio.value = 5; bus.attack.value = 0.002; bus.release.value = 0.12;
    const m = ac.createGain(); m.gain.value = 0.9; bus.connect(m); m.connect(ac.destination);
    room = ac.createConvolver(); room.buffer = hall(); const wet = ac.createGain(); wet.gain.value = 1; room.connect(wet); wet.connect(bus);
    out = ac.createGain(); out.connect(bus); const s = ac.createGain(); s.gain.value = 0.25; out.connect(s); s.connect(room); // puheäänet ja muut suoraan soitetut
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const L = Object.keys(SAMPLES).flatMap((n) => Array.from({ length: SAMPLES[n][0] }, (_, k) => [n, k])), next = () => { const q = L.shift(); if (q) { sample(...q); setTimeout(next, 12); } }; setTimeout(next, 30); // lasketaan pätkissä, ettei kuva nyi
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function suspend() { ac?.suspend?.().catch(() => {}); }
// v = voimakkuus, r = nopeus (sävelkorkeus), wet = kaiun osuus, at = viive
function hit(n, v, r = 1, wet = 0.35, at = 0) {
  if (v < 0.01) return; const N = SAMPLES[n][0], t = ac.currentTime + at, s = ac.createBufferSource(), g = ac.createGain(); let k = Math.floor(Math.random() * N); if (k === last[n]) k = (k + 1) % N; last[n] = k;
  s.buffer = sample(n, k); s.playbackRate.value = r * rnd(1.04, 0.96); g.gain.value = v * rnd(1.08, 0.88); s.connect(g); g.connect(bus);
  const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(room); s.start(t);
}
function env(v, a, d, t = ac.currentTime) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; }
function tone(f0, f1, d, v, type = 'sine', at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); o.connect(env(v, 0.003, d, t)); o.start(t); o.stop(t + d + 0.05); }
function hiss(f, q, d, v, type = 'bandpass', f1, at = 0) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; s.connect(b); b.connect(env(v, 0.004, d, t)); s.start(t, Math.random()); s.stop(t + d + 0.05); }
const GRIP = [1, 1.13, 0.9, 1.06]; // jokaisella pelaajalla omanlaisensa pohjat
const squeak = (i, v = 0.16, at = 0) => hit('squeak', v, GRIP[i & 3], 0.6, at), maybe = (c, f) => { if (Math.random() < c) f(); };
const S = {
  dribble: () => hit('dribble', 0.5), bounce: (e) => hit('dribble', 0.55 * Math.min(1, e.v / 8), 1.02),
  net: () => hit('net', 0.34, 1, 0.25), rim: (e) => { hit('rim', Math.min(0.55, 0.12 + e.v * 0.07)); if (e.v > 6) hit('rattle', 0.14, 1, 0.35, 0.05); }, board: (e) => hit('board', Math.min(0.6, 0.3 + (e.v || 3) * 0.05)),
  dunk: () => { hit('slam', 0.95, 1, 0.5); hit('net', 0.3, 0.92, 0.3, 0.04); }, boom: () => { hit('boom', 1, 1, 0.7); hit('rattle', 0.35, 0.9, 0.5, 0.12); },
  block: () => { hit('slap', 0.75, 0.9, 0.5); hit('thud', 0.35); }, steal: () => hit('slap', 0.55, 1.1), pass: () => hit('palm', 0.28, 1.12), catch: () => hit('palm', 0.42),
  nudge: (e) => { hit('thud', 0.32 + 0.2 * e.pow); squeak(e.to, 0.13, 0.05); }, whiff: (e) => { hit('step', 0.45); squeak(e.i, 0.15, 0.06); },
  shove: () => { hit('thud', 0.7); hit('fall', 0.55, 1, 0.45, 0.28); }, bump: () => hit('thud', 0.75), fooled: (e) => squeak(e.to ?? 0, 0.17), poster: () => hit('thud', 0.5),
  stomp: (e) => { hit('stamp', e.hit ? 0.75 : 0.6); hit('step', 0.5); }, turnstep: (e) => { hit('step', 0.45); squeak(e.i); }, turned: (e) => { hit('step', 0.25); squeak(e.i, 0.15); }, pivot: (e) => squeak(e.i, 0.14),
  feint: (e) => { hit('step', 0.3); squeak(e.i, 0.14, 0.05); }, spin: (e) => { squeak(e.i, 0.18); squeak(e.i + 1, 0.12, 0.17); }, dash: (e) => { hit('step', 0.4); maybe(0.6, () => squeak(e.i, 0.14)); }, ankle: (e) => { hit('skid', 0.2, GRIP[e.i & 3], 0.6); hit('fall', 0.55, 1, 0.45, 0.25); },
  brake: (e) => { hit('skid', 0.24, GRIP[e.i & 3], 0.6); hit('step', 0.35, 1, 0.35, 0.05); }, plant: (e) => { hit('step', 0.45); hit('step', 0.35, 1.05, 0.35, 0.06); maybe(0.5, () => squeak(e.i, 0.12)); },
  takeoff: () => hit('step', 0.6, 0.9), jump: (e) => { hit('step', 0.22); maybe(0.35, () => squeak(e.i, 0.11)); }, land: (e) => { hit('step', 0.4, 0.92); maybe(0.25, () => squeak(e.i, 0.11, 0.03)); },
  thumbgo: () => { tone(260, 760, 2.6, 0.12, 'triangle'); tone(263, 770, 2.6, 0.05, 'sine'); }, thumb: () => { tone(180, 900, 0.16, 0.3, 'triangle'); tone(900, 420, 0.2, 0.2, 'triangle', 0.15); hit('slap', 0.4, 0.8); },
  rant: () => { [0, 0.13, 0.3].forEach((at, i) => { const f = [300, 380, 330][i]; tone(f, f * [1.25, 0.8, 0.6][i], [0.1, 0.13, 0.3][i], 0.16, 'sawtooth', at); hiss(f * 3.2, 5, [0.1, 0.13, 0.28][i], 0.35, 'bandpass', f * 2.3, at); }); },
  yell: () => { [0, 0.14, 0.27, 0.46].forEach((at, i) => { const f = [260, 300, 280, 350][i]; tone(f, f * [1.1, 1, 1.15, 0.8][i], [0.1, 0.1, 0.14, 0.24][i], 0.15, 'sawtooth', at); hiss(f * 3, 5, [0.1, 0.1, 0.14, 0.22][i], 0.32, 'bandpass', f * 2.2, at); }); }, // reipas ehdotus kavereille
  mad: () => { hiss(900, 1, 0.16, 0.22, 'bandpass', 500); hiss(800, 1, 0.24, 0.18, 'bandpass', 380, 0.26); }, // puhahdus nenän kautta
  start: () => hit('whistle', 0.22, 1, 0.5), buzzer: () => hit('final', 0.24, 1, 0.5), violation: () => hit('whistle', 0.2, 1, 0.5), tick: () => hit('tock', 0.3, 1.2, 0.1),
  perfect: () => hit('chime', 0.13, 1, 0.2), ui: () => hit('tock', 0.3, 1, 0.1),
  fire: () => { for (const at of [0.25, 1.2]) { hit('stamp', 0.6, 1, 0.5, at); hit('stamp', 0.6, 1, 0.5, at + 0.24); hit('clap', 0.5, 1, 0.6, at + 0.48); hit('clap', 0.35, 0.92, 0.6, at + 0.495); } }, // jengi tömistää ja taputtaa
};
export function play(n, e = {}) { if (ac && snd.on && ac.state === 'running' && S[n]) S[n](e); }

// Kengät vinkuvat, kun pelaaja oikeasti jarruttaa tai kääntyy vauhdista. Kutsutaan kerran jokaisella pelin askeleella.
export const SHOE = { grip: 2.6, luck: 0.6, rest: 0.55 }; // kuinka jyrkkä käännös (m/s), todennäköisyys, tauko pelaajaa kohti (s)
const feet = []; let calm = 0;
export function shoes(s, dt, sound = (i, v) => play('shoe', { i, v })) {
  calm -= dt;
  for (const p of s.p) {
    const f = (feet[p.i] ||= { vx: 0, vy: 0, dx: 0, dy: 0, cd: 0 }), k = Math.exp(-dt / 0.09); f.cd -= dt;
    f.dx = f.dx * k + p.vx - f.vx; f.dy = f.dy * k + p.vy - f.vy; f.vx = p.vx; f.vy = p.vy;
    if (s.phase !== 'live' || p.z > 0.02 || p.state === 'fallen') { f.dx = f.dy = 0; continue; }
    const ox = p.vx - f.dx, oy = p.vy - f.dy, was = Math.hypot(ox, oy); if (was < 1.8 || f.cd > 0 || calm > 0) continue; // paikaltaan lähtö ei vingu
    const along = (f.dx * ox + f.dy * oy) / was, side = Math.abs(f.dx * oy - f.dy * ox) / was, bite = Math.max(0, -along) + side * 0.8;
    if (bite < SHOE.grip) continue; f.cd = SHOE.rest * rnd(1.6, 0.8); f.dx = f.dy = 0;
    if (Math.random() < SHOE.luck) { calm = 0.09; sound(p.i, Math.min(0.2, 0.07 + bite * 0.018)); }
  }
}
S.shoe = (e) => { squeak(e.i, e.v); hit('step', e.v * 1.2); };
export function buzz(ms) { if (snd.buzz) try { navigator.vibrate?.(ms); } catch {} }
