// Kenttä, yleisö, kamera ja tehosteet. Lukee pelin tilaa, ei koskaan muuta sitä.
import { C, clamp, hyp, sideOf, mateOf, apexT, THUMB, TURN, TENT, tentTip } from './sim.js';
import { TUNE } from './tuning.js';
import { drawCharacter, poseFor, pose, blend, shade } from './rig.js';
const KIN_TXT = ['BRO CONNECTION!', 'VELJEKSET!', 'VELI LÖYSI VELJEN!', 'SAMAA VERTA!', 'KOTIPIHAN KUVIO!']; // veljessyötön satunnaiset tekstit

const TAU = Math.PI * 2, INK = '#1b1310';
const CAM = { cd: 13, ch: 6.6, phi: 0.285 };
const cp = Math.cos(CAM.phi), sp = Math.sin(CAM.phi);
export const DISPLAY = '"Bowlby One",Impact,sans-serif', TEXT = '"Barlow Condensed","Arial Narrow",sans-serif';

// Italialaiset huudahdukset epäonnistumisiin: [teksti, ele] (ele 1 = sormet supussa, 2 = kädet taivasta kohti)
const RANTS = [['PORCO ZIO!', 2], ['MAMMA MIA!', 1], ['PORCA MISERIA!', 1], ['DIO MIO!', 2], ['MANNAGGIA!', 1], ['MA DAI!', 1], ['NON CI CREDO!', 2]];

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false });
    this.cam = { x: 0, up: 0, zoom: 1 }; this.shake = 0; this.flash = 0; this.time = 0; this.hype = 0.3;
    this.parts = []; this.calls = []; this.an = [0, 1, 2, 3].map(() => ({ P: pose({}), phase: 0, drib: 0, time: 0, speed: 0 }));
    this.net = { 1: 0, '-1': 0 }; this.rim = { 1: 0, '-1': 0 }; this.trail = [];
    this.crowd = makeCrowd(); this.balls = makeBall(); this.onDribble = () => {}; this.onRant = () => {}; this.say = null; this.rantN = 0;
  }
  resize(w, h, dpr) { this.W = w; this.H = h; this.dpr = dpr; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }

  proj(x, y, z) {
    const dy = y + CAM.cd, dz = z - CAM.ch, zc = dy * cp - dz * sp, yc = dy * sp + dz * cp, k = this.f / zc;
    return [this.W / 2 + (x - this.cam.x) * k + this.sx, this.H * 0.455 - yc * k + this.cam.up + this.sy, k];
  }

  /* ---------- tapahtumat simulaatiosta ---------- */
  event(e, s) {
    const p = e.i != null ? s.p[e.i] : null, col = p ? this.teams[p.team].ui : '#fff';
    const mine = p && p.team === s.human;
    const lost = e.type === 'miss' ? e.i : e.type === 'block' ? e.on : e.type === 'steal' ? e.from : e.type === 'violation' ? -1 : null;
    if (lost >= 0 && s.p[lost]?.moves?.rant) this.rant(lost, e.type === 'miss' ? 0.4 : 0); // raudasta voi vielä pudota sisään
    if (e.type === 'score' && this.say && s.p[this.say.i].team === e.team) this.say = null;
    switch (e.type) {
      case 'shoot': if (e.q > 0.82 && mine) this.call(p.moves?.shot === 'brow' && !e.layup ? 'OPPIKIRJASTA!' : 'TÄYDELLINEN!', '#ffe14a', 0.55, 0.7); break;
      case 'takeoff': this.puff(p.x, p.y, 6); this.hype = Math.max(this.hype, 0.5 + e.far * 0.4); break;
      case 'land': if (p.state === 'follow' || p.state === 'fallen') this.puff(p.x, p.y, 4); break;
      case 'net': this.net[e.side] = 1; break;
      case 'rim': this.rim[e.side] = Math.min(1, e.v / 8); break;
      case 'score': {
        const side = sideOf(s, e.team); this.hype = 1; this.net[side] = 1;
        if (e.kind === 'dunk') {
          this.rim[side] = 1.6; this.shake = 0.55 + 0.35 * (e.far || 0); this.flash = 0.5;
          this.sparks(side * C.hoopX, C.hoopY - 0.2, C.rimZ, 22, ['#fff', '#ffe14a', col]);
          this.call(e.alley ? 'ALLEY-OOP!' : (e.far > 0.75 ? ['JÄRKYTTÄVÄ!', 'LENTOKONE!', 'HUIKEA!'] : ['JYSÄYTYS!', 'DONKKI!', 'PAM!'])[(s.t * 7 | 0) % 3], '#fff', 1);
        } else if (e.kind === 'layup' && p.moves?.finish === 'hook') this.call('KOUKKU!', '#fff', 0.75, 0.9);
        else if (e.kind === 'layup' && p.moves?.finish === 'tentacle') this.call(p.thread ? 'LONKERO!' : 'YLETTYYPÄ!', '#fff', 0.8, 0.9);
        else if (e.kind === 'layup' && p.moves?.finish === 'scoop') this.call('ALAKAUTTA!', '#fff', 0.75, 0.9);
        else if (e.kind === 'layup' && p.moves?.finish === 'bag') this.call('PUSSIIN!', '#fff', 0.8, 0.9);
        else if (e.kind === 'float') this.call(e.pts === 3 ? 'KOLMOSFLOATERI!' : 'FLOATERI!', e.pts === 3 ? '#ffe14a' : '#fff', e.pts === 3 ? 0.85 : 0.75, 0.9);
        else if (e.pts === 3) this.call(e.d > 9 ? 'KAUKAA!' : 'KOLMONEN!', '#ffe14a', 0.9);
        if (p.moves?.cheer === 'star' && !e.hot) this.call(['TIETENKIN.', 'KIITOS, KIITOS.', 'OLEN PARAS!'][p.box.fgm % 3], '#ffe14a', 0.5, 1.3, 1);
        const w = this.proj(side * C.hoopX, C.hoopY, C.rimZ);
        this.parts.push({ txt: '+' + e.pts, x: side * (C.hoopX - 0.9), y: C.hoopY, z: C.rimZ + 0.5, vx: 0, vy: 0, vz: 1.2, g: 0, life: 1.1, t: 0, col });
        if (e.hot === 'warm') this.call(this.names[e.i].toUpperCase() + ' KUUMENEE', '#ffb02e', 0.6, 1.2, 0.5, this.chars[e.i].short + ' KUUMENEE');
        if (e.hot === 'fire') { this.call(this.names[e.i].toUpperCase() + ' ON TULESSA!', '#ff7a1a', 0.95, 1.9, 0.5, this.chars[e.i].short + ' ON TULESSA!'); }
        break;
      }
      case 'block': this.call('TORJUNTA!', '#fff', 0.85); this.shake = 0.3; this.hype = 0.9; this.sparks(s.ball.x, s.ball.y, s.ball.z, 12, ['#fff', col]); break;
      case 'steal': if (mine || e.inter) this.call(e.inter ? 'KATKO!' : 'RIISTO!', '#fff', 0.6, 0.7); break;
      case 'thumb': { this.call('TUOMARI EI NÄHNYT', '#fff', 0.45, 1.2, 0.95); this.hype = 0.8; break; }
      case 'shove': { const q = s.p[e.to]; this.shake = 0.28 * e.pow; this.sparks(q.x, q.y, 1.2, 9, ['#fff', '#ffe14a']); this.puff(q.x, q.y, 5); this.hype = Math.max(this.hype, 0.6); break; }
      case 'stomp': this.shake = Math.max(this.shake, e.hit ? 0.34 : 0.24); this.puff(p.x + p.face * 0.4, p.y, 5); if (e.hit) this.sparks(p.x, p.y, 1, 5, ['#fff', '#ffe14a']); if (e.n === 1 && mine) this.call('PIVOT!', '#ffe14a', 0.6, 0.8); break;
      case 'kin': if (!this.calls.some((c) => c.t < 0.6 && c.delay <= 0)) this.call(KIN_TXT[(s.t * 7 | 0) % KIN_TXT.length], '#ffe14a', 0.6, 1.1); break;
      case 'fooled': this.call('HARHAUTUS!', '#ffe14a', 0.7, 0.8); this.hype = Math.max(this.hype, 0.6); break;
      case 'turnstep': this.puff(p.x + p.face * 0.3, p.y, 4); if (mine && !this.calls.some((c) => c.txt === 'HARHAUTUS!')) this.call('PIVOT!', '#fff', 0.55, 0.6); break;
      case 'bump': { const q = s.p[e.to]; this.shake = 0.32; this.sparks((p.x + q.x) / 2, q.y, 1.3, 9, ['#fff', '#ffe14a']); this.puff(q.x, q.y, 4); this.call(e.olka ? 'OLKAPÄÄ!' : e.wall ? 'KUIN SEINÄÄN!' : 'JYRÄ!', '#fff', 0.7, 0.8); this.hype = Math.max(this.hype, 0.6); break; }
      case 'poster': this.shake = 0.35; this.sparks(p.x, p.y, p.z + 1, 8, ['#fff']); break;
      case 'ankle': this.call('NILKAT MENI!', '#fff', 0.7); break;
      case 'violation': this.call('AIKA LOPPUI', '#ff6b5a', 0.6); break;
      case 'period': this.call(e.q < 4 ? e.q + '. NELJÄNNES OHI' : 'JATKOAIKA!', '#fff', 0.7, 2.2); break;
      case 'start': this.call(e.q > 4 ? 'JATKOAIKA' : e.q + '. NELJÄNNES', '#fff', 0.7, 1.1); break;
      case 'over': this.hype = 1; break;
    }
  }
  rant(i, wait) { // ensimmäinen on aina tunnuslause, sitten vaihdellen niin ettei sama toistu peräkkäin
    if (this.say && this.say.i === i && this.say.t < 0.8) return;
    const n = this.rantN++, k = n % 3 === 0 ? 0 : 1 + ((n - 1 - (n / 3 | 0)) % (RANTS.length - 1));
    this.say = { i, txt: RANTS[k][0], move: RANTS[k][1], t: -wait, dur: 1.5, loud: 0 };
  }
  bubble(q, dt) { // puhekupla pään yläpuolella
    const c = this.say; c.t += dt; if (c.t > c.dur) { this.say = null; return; } if (c.t < 0) return; if (!c.loud) { c.loud = 1; this.onRant(); }
    const { g, W, H } = this, [x, y, k] = this.proj(q.x, q.y, q.z + 2.2 * this.chars[c.i].look.height), fs = Math.max(15, k * 0.3), pop = Math.min(1, c.t / 0.12), a = Math.min(1, (c.dur - c.t) / 0.2);
    g.save(); g.font = `400 ${fs}px ${DISPLAY}`; const w = g.measureText(c.txt).width + fs * 1.1, h = fs * 1.75, bx = clamp(x, w / 2 + 8, W - w / 2 - 8), by = Math.max(H * 0.15 + h, y - fs * 0.9);
    g.globalAlpha = a; g.translate(bx, by); g.scale(0.6 + 0.4 * pop + 0.12 * Math.sin(pop * Math.PI), 0.6 + 0.4 * pop + 0.12 * Math.sin(pop * Math.PI)); g.rotate(-0.03 + 0.02 * Math.sin(c.t * 30) * Math.max(0, 1 - c.t * 2));
    const tx = clamp(x - bx, -w / 2 + fs, w / 2 - fs), tail = () => { g.beginPath(); g.roundRect(-w / 2, -h, w, h, h * 0.42); g.moveTo(tx - fs * 0.35, -2); g.lineTo(tx + fs * 0.1, fs * 0.65); g.lineTo(tx + fs * 0.4, -2); g.closePath(); };
    g.lineJoin = 'round'; tail(); g.lineWidth = fs * 0.3; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d8232a'; g.fillText(c.txt, 0, -h * 0.47); g.restore();
  }
  call(txt, col, size, dur = 1.1, delay = 0, alt = null) { this.calls = this.calls.filter((c) => c.delay > 0 || (c.t < 0.15 && size < c.size)); this.calls.push({ txt, col, size, dur, t: 0, delay, alt }); }
  sparks(x, y, z, n, cols) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 2 + Math.random() * 5; this.parts.push({ x, y, z, vx: Math.cos(a) * v, vy: 0, vz: Math.sin(a) * v + 1.5, g: 9, life: 0.35 + Math.random() * 0.3, t: 0, col: cols[i % cols.length], r: 0.07 }); } }
  puff(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ puff: 1, x: x + (Math.random() - 0.5) * 0.5, y: y - 0.05, z: 0.06, vx: (Math.random() - 0.5) * 3, vy: 0, vz: 0.6 * Math.random(), g: 0, life: 0.4, t: 0, r: 0.12, col: '#fff3d8' }); }

  /* ---------- kuva ---------- */
  // prev/alpha: edellisen askeleen paikat, joilla liike pehmennetään näytön virkistystaajuudelle
  draw(s, prev, al, dt, { demo = false, raw = dt } = {}) {
    const { g, W, H } = this; this.time += dt; this.s = s;
    const L = (a, b) => a + (b - a) * al;
    const pp = s.p.map((p, i) => ({ x: L(prev.p[i][0], p.x), y: L(prev.p[i][1], p.y), z: L(prev.p[i][2], p.z) }));
    const far = hyp(prev.b[0] - s.ball.x, prev.b[1] - s.ball.y, prev.b[2] - s.ball.z) > 1.5;
    const b = far ? { x: s.ball.x, y: s.ball.y, z: s.ball.z } : { x: L(prev.b[0], s.ball.x), y: L(prev.b[1], s.ball.y), z: L(prev.b[2], s.ball.z) };

    // kamera
    const o = s.ball.owner >= 0 ? s.p[s.ball.owner] : null, cm = this.cam;
    const half = W / 2 / (2.85 * H / 17.3), lim = Math.max(0, C.hl + 1.3 - half);
    let tx = b.x + (o ? sideOf(s, o.team) * 1.3 + o.vx * 0.18 : 0);
    if (s.human >= 0 && s.phase === 'live') tx = tx * 0.8 + pp[s.ctrl].x * 0.2;
    tx = clamp(tx, -lim, lim);
    cm.x += (tx - cm.x) * (1 - Math.exp(-dt * 4.2));
    let top = Math.max(o && o.state === 'dunk' ? pp[o.i].z + 2.7 : 0, Math.min(b.z, 6));
    const dunking = o && o.state === 'dunk';
    cm.up += (clamp((top - 3.35) * 0.155 * H, 0, 0.42 * H) - cm.up) * (1 - Math.exp(-dt * 7));
    cm.zoom += ((dunking ? 1.09 : 1) - cm.zoom) * (1 - Math.exp(-dt * 5));
    // peukalokikan lähikuva: kamera hyppää kaksikkoon oikeassa ajassa, vaikka peli on hidastettu
    const tp = demo ? null : s.p.find((p) => p.state === 'thumb' && p.t < THUMB.hit + 0.24);
    cm.cine = (cm.cine || 0) + ((tp ? (tp.t < THUMB.aim ? 0.9 : 0.4) : 0) - (cm.cine || 0)) * (1 - Math.exp(-raw * 7)); if (cm.cine < 0.01) cm.cine = 0;
    if (tp) cm.duo = [tp.i, tp.on];
    const c0 = { x: cm.x, up: cm.up };
    this.f = 2.85 * H * cm.zoom * (1 + 0.95 * cm.cine);
    if (cm.cine) {
      const a = pp[cm.duo[0]], v = pp[cm.duo[1]]; cm.x += ((a.x + v.x) / 2 - cm.x) * cm.cine; cm.up = 0; this.sx = this.sy = 0;
      const y = this.proj(cm.x, a.y, 1.3)[1]; cm.up = c0.up + (H * 0.52 - y - c0.up) * cm.cine;
    }
    this.shake = Math.max(0, this.shake - dt * 1.7); const sh = this.shake * this.shake * H * 0.07;
    this.sx = Math.sin(this.time * 71) * sh; this.sy = Math.cos(this.time * 83) * sh;
    this.hype += ((s.phase === 'over' ? 0.9 : 0.25 + clamp(Math.abs(b.x) / 30, 0, 0.3)) - this.hype) * dt * 0.7;

    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.arena(); this.floor();

    // varjot ja merkit
    for (const p of s.p) this.shadow(pp[p.i], p.state === 'fallen' ? 0.8 : 0.46);
    this.shadow(b, 0.17);
    if (!demo) this.marks(s, pp);

    this.particles(dt, true); // liekit pelaajien taakse
    // piirtojärjestys syvyyden mukaan
    const items = [];
    const duo = cm.cine ? cm.duo : [];
    for (const p of s.p) if (!duo.includes(p.i)) items.push([p.state === 'hang' || p.state === 'dunk' || (p.state === 'layup' && p.moves?.finish === 'tentacle') ? 3.5 : pp[p.i].y, () => this.player(s, p, pp[p.i], dt)]);
    for (const sd of [-1, 1]) items.push([4.45, () => this.hoopBack(sd)], [3.62, () => this.hoopFront(sd)]);
    if (!o) items.push([s.ball.state === 'dead' && b.z > 2 ? 4 : b.y, () => this.freeBall(s, b)]);
    items.sort((a, c) => c[0] - a[0]); for (const it of items) it[1]();
    if (cm.cine) { // muu kenttä himmenee, kaksikko päällimmäiseksi
      g.fillStyle = `rgba(8,14,18,${0.55 * cm.cine})`; g.fillRect(0, 0, W, H);
      for (const i of [duo[1], duo[0]]) this.player(s, s.p[i], pp[i], dt);
      if (!o) this.freeBall(s, b);
      this.burst(s.p[duo[0]], pp[duo[0]]);
    }

    this.particles(dt, false);
    for (const k of [1, -1]) { this.net[k] = Math.max(0, this.net[k] - dt * 1.8); this.rim[k] = Math.max(0, this.rim[k] - dt * 2.2); }
    if (this.flash > 0) { g.fillStyle = `rgba(255,250,235,${this.flash * 0.5})`; g.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 3); }
    if (!demo && !cm.cine) this.pointers(s, pp);
    if (this.say && !cm.cine) { if (demo) this.say = null; else this.bubble(pp[this.say.i], raw); }
    cm.x = c0.x; cm.up = c0.up;
  }

  arena() {
    const { g, W, H } = this;
    const gr = g.createLinearGradient(0, 0, 0, H * 0.55); gr.addColorStop(0, '#0c1518'); gr.addColorStop(1, '#17343a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // katsomo rivi kerrallaan, takaa eteen
    for (let r = 8; r >= 0; r--) {
      const y = 10.4 + r * 1.05, z = 0.55 + r * 0.62, bob = Math.max(0, Math.sin(this.time * (5 + 5 * this.hype) + r * 1.9)) * 0.16 * this.hype * this.hype;
      const [x0, y0, k] = this.proj(-24, y, z + bob);
      const img = this.crowd[(r + (this.hype > 0.62 ? 3 : 0)) % 6], w = 12 * k, h = w * img.height / img.width;
      for (let i = 0; i < 4; i++) { const x = x0 + i * w + ((r * 37) % 12) * k * 0.1; if (x < W && x + w > 0) g.drawImage(img, x, y0 - h, w + 1, h); }
      const [, ys] = this.proj(0, y, z - 0.02); g.fillStyle = r % 2 ? '#0f2226' : '#12292e'; g.fillRect(0, ys, W, k * 0.62);
      if (r > 3) { g.fillStyle = `rgba(8,16,19,${(r - 3) * 0.12})`; g.fillRect(0, y0 - h, W, h); }
    }
    // valokiilat
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = -1; i <= 1; i++) { const x = W / 2 + i * W * 0.36 - this.cam.x * 8; g.fillStyle = 'rgba(255,240,200,.035)'; g.beginPath(); g.moveTo(x - 12, -10 + this.cam.up); g.lineTo(x + 12, -10 + this.cam.up); g.lineTo(x + W * 0.17, H * 0.6); g.lineTo(x - W * 0.17, H * 0.6); g.fill(); }
    g.restore();
    // mainoslaidat
    const [ax, ay, ak] = this.proj(-16, 9.4, 0), bh = ak * 0.85, names = ['YU-59', 'KORISTA!', 'HYVÄ PELI', 'YU JAM', 'PALLO KÄY', 'JYTÄÄ'];
    const cols = ['#e8452c', '#f4ead2', '#1b1310', '#ffc52e', '#f4ead2', '#e8452c'], ink = ['#fff3dc', '#1b1310', '#ffc52e', '#1b1310', '#e8452c', '#fff3dc'];
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${bh * 0.55}px ${DISPLAY}`;
    for (let i = 0; i < 8; i++) { const x = ax + i * 4 * ak; if (x > W || x + 4 * ak < 0) continue; g.fillStyle = cols[i % 6]; g.fillRect(x, ay - bh, 4 * ak + 1, bh); g.fillStyle = ink[i % 6]; g.fillText(names[i % 6], x + 2 * ak, ay - bh * 0.47); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, ay - bh * 0.08, 4 * ak + 1, bh * 0.08); }
  }

  poly(pts) { const g = this.g; g.beginPath(); pts.forEach((p, i) => { const q = this.proj(...p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); }
  floor() {
    const { g, W, H } = this, E = 17;
    const yTop = this.proj(0, 9.4, 0)[1];
    g.fillStyle = '#7e3a22'; g.fillRect(0, yTop, W, H - yTop + 80);
    // laudat: vaakasuuntaisia kaistoja
    g.save(); this.poly([[-C.hl - 0.6, 0, 0], [C.hl + 0.6, 0, 0], [C.hl + 0.6, 8, 0], [-C.hl - 0.6, 8, 0]]); g.clip();
    for (let i = 0; i < 20; i++) {
      const y0 = i * 0.4, a = this.proj(0, y0, 0)[1], c = this.proj(0, y0 + 0.4, 0)[1], l = [0], r = [W];
      g.fillStyle = ['#e39a4b', '#dc9143', '#e6a154', '#d98d40'][(i * 7) % 4]; g.fillRect(l[0], c, r[0] - l[0], a - c + 0.7);
      g.fillStyle = 'rgba(110,50,15,.28)';
      for (let j = 0; j < 9; j++) { const q = this.proj(-11 + j * 2.6 + ((i * 1.37) % 2.6), y0 + 0.2, 0); if (q[0] > 0 && q[0] < W) g.fillRect(q[0], c, 1.2, a - c); }
    }
    g.restore();
    const s = this.s, GREEN = '#1f7f42';
    // valon heijastus
    const c0 = this.proj(0, 5, 0), rg = g.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], W * 0.5); rg.addColorStop(0, 'rgba(255,235,180,.30)'); rg.addColorStop(1, 'rgba(255,235,180,0)'); g.fillStyle = rg; g.fillRect(0, yTop, W, H);
    // keskiympyrä
    const circ = (cx, cy, r, a0 = 0, a1 = TAU) => [...Array(37)].map((_, i) => { const a = a0 + (a1 - a0) * i / 36; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]; });
    g.fillStyle = '#fff'; this.poly(circ(0, 4, 1.7)); g.fill(); // seuran merkki
    const PI = Math.PI;
    for (const [c, a0, a1, tip] of [['#e6b043', 0.67 * PI, 1.46 * PI, [-0.2, 3.55, 0]], ['#cd4f54', 0.33 * PI, -0.46 * PI, [0.2, 3.55, 0]], ['#4a8f3c', 0.4 * PI, 0.6 * PI, [0, 4.1, 0]]]) { g.fillStyle = c; this.poly([...circ(0, 4, 1.62, a0, a1), tip]); g.fill(); }
    const line = (pts, w = 0.07) => { this.poly(pts); g.lineWidth = w * this.f / 17; g.stroke(); };
    g.lineJoin = 'round'; g.lineCap = 'butt';
    // maalialueet
    for (const sd of [-1, 1]) {
      const x = (v) => sd * v;
      g.fillStyle = GREEN; g.globalAlpha = 0.88; this.poly([[x(11), 2.4, 0], [x(6), 2.4, 0], [x(6), 5.6, 0], [x(11), 5.6, 0]]); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = '#fff6e2';
      line([[x(11), 2.4, 0], [x(6), 2.4, 0], [x(6), 5.6, 0], [x(11), 5.6, 0]]);
      line(circ(x(6), 4, 1.5, sd > 0 ? Math.PI / 2 : -Math.PI / 2, sd > 0 ? Math.PI * 1.5 : Math.PI / 2));
      const a = Math.asin(C.corner / C.three), cx = x(C.hoopX), pts = [[x(11), 4 - C.corner, 0]];
      for (let i = 0; i <= 28; i++) { const t = -a + (2 * a * i) / 28; pts.push([cx - sd * Math.cos(t) * C.three, 4 + Math.sin(t) * C.three, 0]); }
      pts.push([x(11), 4 + C.corner, 0]); line(pts, 0.08);
    }
    line([[-11, 0, 0], [11, 0, 0], [11, 8, 0], [-11, 8, 0], [-11, 0, 0]], 0.09);
    line([[0, 0, 0], [0, 2.3, 0]]); line([[0, 5.7, 0], [0, 8, 0]]); line(circ(0, 4, 1.7));
    const m = this.proj(0, 4.95, 0); g.font = `400 ${m[2] * 0.2}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('YU-59', m[0], m[1]);
  }

  shadow(o, r) { const { g } = this, [x, y, k] = this.proj(o.x, o.y, 0), q = Math.max(0.35, 1 - o.z * 0.13); g.fillStyle = `rgba(50,18,4,${0.42 * q})`; g.beginPath(); g.ellipse(x, y, r * k * q, r * k * 0.34 * q, 0, 0, TAU); g.fill(); }

  marks(s, pp) {
    const { g } = this, p = s.p[s.ctrl], q = pp[s.ctrl], [x, y, k] = this.proj(q.x, q.y, 0);
    g.lineWidth = k * 0.09; g.strokeStyle = 'rgba(20,10,5,.45)'; g.beginPath(); g.ellipse(x, y, k * 0.62, k * 0.22, 0, 0, TAU); g.stroke();
    g.lineWidth = k * 0.075; g.strokeStyle = p.fire ? '#ff7a1a' : p.tired ? '#ff4b3a' : '#ffe14a'; g.beginPath(); g.ellipse(x, y, k * 0.62, k * 0.22, 0, Math.PI / 2, Math.PI / 2 + TAU * Math.max(0.02, p.turbo)); g.stroke();
  }
  pointers(s, pp) {
    const { g, W, H } = this, p = s.p[s.ctrl], q = pp[s.ctrl], H1 = 2.25 * this.chars[s.ctrl].look.height;
    const [x, y, k] = this.proj(q.x, q.y, q.z + H1 + 0.12);
    // heiton ajoitusmittari
    if ((p.state === 'shot' || p.state === 'dip') && s.ball.owner === p.i) {
      const T = apexT(p), u = p.state === 'dip' ? 0 : clamp(p.t / (T * 2), 0, 1), bw = k * 1.25, bh = Math.max(7, k * 0.15), bx = x + k * 0.75, by = y + k * 0.35;
      g.save(); g.translate(bx, by); g.fillStyle = INK; g.fillRect(-3, -3, bh + 6, bw + 6); g.fillStyle = '#7f3428'; g.fillRect(0, 0, bh, bw);
      g.fillStyle = '#ffc52e'; g.fillRect(0, bw * 0.28, bh, bw * 0.44); g.fillStyle = '#4fd36b'; g.fillRect(0, bw * 0.43, bh, bw * 0.14);
      g.fillStyle = '#fff'; g.fillRect(-5, bw * (1 - u) - 2, bh + 10, 4); g.restore();
    } else if (p.state !== 'dunk' && p.state !== 'hang') {
      const by = y - k * 0.12 + Math.sin(this.time * 6) * 2; g.fillStyle = '#ffe14a'; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - k * 0.17, by - k * 0.2); g.lineTo(x + k * 0.17, by - k * 0.2); g.lineTo(x, by); g.closePath(); g.stroke(); g.fill();
    }
    // kaveri kuvan ulkopuolella
    const m = pp[mateOf(s.ctrl)], [mx, my] = this.proj(m.x, m.y, 1);
    if (mx < -10 || mx > W + 10) {
      const l = mx < 0, X = l ? 20 : W - 20, Y = clamp(my, H * 0.3, H * 0.6), d = l ? -1 : 1; g.fillStyle = this.teams[s.human].ui; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X + d * 12, Y); g.lineTo(X - d * 8, Y - 13); g.lineTo(X - d * 8, Y + 13); g.closePath(); g.fill(); g.stroke();
    }
  }

  player(s, p, q, dt) {
    const { g } = this, an = this.an[p.i], b = s.ball, has = b.owner === p.i, team = this.teams[p.team], ch = this.chars[p.i];
    const v = hyp(p.vx, p.vy); an.speed += (v - an.speed) * Math.min(1, dt * 14); an.time += dt; an.phase = (an.phase + v * dt * 2.15 * (p.vx * p.face < -0.5 ? -1 : 1) + TAU) % TAU;
    an.has = has; an.def = !has && s.poss !== p.team && s.phase === 'live';
    an.cheer = (s.phase === 'score' && s.inTeam !== p.team && s.phaseT > 0.4 && v < 2) || (s.phase === 'over' && (s.score[p.team] > s.score[1 - p.team])) ? 1 + (p.i % 2) : 0;
    an.sad = s.phase === 'over' && !an.cheer;
    an.star = an.cheer && p.moves?.cheer === 'star' && (s.phase === 'over' || s.ball.by === p.i); // omalle korille
    an.rant = this.say?.i === p.i && this.say.t >= 0 ? this.say.move : 0;
    // kuljetus: pallo pomppaa käden ja lattian välillä
    let ball = null; const H = ch.look.height;
    if (has) {
      const drib = p.state === 'move' && p.z <= 0;
      if (drib) {
        const f = v > 1 ? 2.5 + v * 0.12 : 2; const o = an.drib; an.drib = (an.drib + dt * f) % 1; if (o < 0.5 && an.drib >= 0.5) this.onDribble();
        const u = Math.abs(an.drib * 2 - 1), h = 0.17 + (0.8 * H - 0.17) * (1 - (1 - u) * (1 - u) * 1) ; an.dribY = 0.3 + 0.2 * (1 - u);
        ball = { x: 0.5 + v * 0.02, y: -h };
      } else ball = p.state === 'shot' && p.moves?.shot === 'floater' ? 'hand' : p.state === 'dunk' && p.dk.kind !== 'twohand' && p.dk.kind !== 'spin' && p.dk.kind !== 'heli' ? 'hand' : p.state === 'layup' && p.moves?.finish !== 2 && p.moves?.finish !== 'power' ? 'hand' : 'both';
    } else an.dribY = 0.4;
    const fastPose = ['dunk', 'spin', 'steal', 'shove', 'passing', 'shot', 'block', 'thumb', 'poked', 'dip', 'pivot', 'turn', 'shoulder', 'bumped'].includes(p.state) || (p.state === 'layup' && ['hook', 'tentacle', 'scoop', 'bag'].includes(p.moves?.finish));
    const T = poseFor(p, an, s), weak = p.moves?.hand && (p.moves?.hand === 'R') !== (p.face > 0) && (has || p.state === 'follow'); // kuljettava käsi onkin kauempi
    if (weak && p.state !== 'shot' && ball !== 'both' && !(p.state === 'follow' && p.moves.finish === 2)) { [T.ax, T.bx, T.ay, T.by] = [T.bx, T.ax, T.by, T.ay]; if (ball === 'hand') ball = 'far'; }
    const sq = T.sq, rot = T.rot;
    blend(an.P, T, 1 - Math.exp(-dt * (p.state === 'thumb' || p.state === 'poked' ? 70 : fastPose ? 26 : an.speed > 0.8 && p.state === 'move' ? 30 : 15)));
    an.P.sq = sq; if (p.state === 'dunk') an.P.rot = rot;

    const [x, y, k] = this.proj(q.x, q.y, q.z);
    if (x < -k * 2 || x > this.W + k * 2) return;
    if (p.fire && Math.random() < dt * 50) this.flame(q, 0.5 + Math.random() * 1.4);
    if (p.boost && Math.random() < dt * 22) this.puff(q.x - p.face * 0.2, q.y, 1);
    if (p.state === 'dunk' && p.dk.far > 0.4) this.ghost(x, y, k, p, an, ch, team);
    const st = p.state, tt = st === 'thumb' ? p.t : -1, expr = st === 'poked' ? (has ? 'calm' : 'yell') : tt >= 0 ? 'happy' : st === 'bumped' ? 'yell' : st === 'dip' || st === 'pivot' || st === 'shoulder' || (st === 'turn' && p.t > TURN.turn) || (p.mom > 0.35 && has) ? 'effort' : st === 'fallen' ? 'sad' : st === 'dunk' || st === 'hang' ? (st === 'hang' ? 'yell' : 'effort') : st === 'shove' || st === 'block' || st === 'steal' ? 'effort' : an.star ? 'calm' : an.rant ? 'yell' : an.cheer ? 'happy' : an.sad ? 'sad' : p.boost && p.moves?.gait !== 'steady' ? 'effort' : 'calm';
    g.save(); g.translate(x, y); g.scale(k, k);
    let poke = null;
    if (tt >= THUMB.aim && tt < THUMB.hit + 0.06) { // hidas tökkäys alhaalta ylös
      const u = clamp((tt - THUMB.aim) / (THUMB.hit - THUMB.aim), 0, 1);
      poke = { k: Math.min(1, u * 2.5), x: 0.8 - 0.04, y: -(0.3 + 0.32 * clamp(u * 2 - 1, 0, 1)) * this.chars[p.on].look.height };
    }
    let reach = null;
    if (p.moves?.finish === 'tentacle' && (st === 'layup' || (st === 'follow' && b.kind === 'layup' && b.by === p.i && p.t < 0.24))) { // käsi venyy korille ja vetäytyy takaisin
      const u = st === 'layup' ? clamp(p.t / TENT.T, 0, 1) : 1 - p.t / 0.24, tip = tentTip(s, p), c = this.proj(tip.x, tip.y, tip.z);
      reach = { k: u * u * (3 - 2 * u), x: ((c[0] - x) / k) * p.face, y: (c[1] - y) / k };
    }
    drawCharacter(g, ch, team, an.P, { poke, reach, expr, face: p.face, ball, drawBall: (bx, by) => { if (p.fire) this.fireGlow(bx, by); g.save(); g.translate(bx, by); g.rotate(an.time * 6 * (ball && ball.x ? 1 : 0)); g.drawImage(this.balls, -0.185, -0.185, 0.37, 0.37); g.restore(); } });
    g.restore();
  }
  ghost(x, y, k, p, an, ch, team) { // vauhtiviivat donkkiin
    const { g } = this, u = p.t / p.dk.T; g.strokeStyle = p.fire ? 'rgba(255,150,40,.6)' : 'rgba(255,255,255,.4)'; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const oy = (0.4 + i * 0.38) * k, l = (0.5 + ((i * 7) % 4) * 0.25) * k * (1 - Math.abs(u - 0.4)); g.lineWidth = 1.5 + (i % 2) * 2; g.beginPath(); g.moveTo(x - p.face * 0.6 * k, y - oy + 0.1 * k); g.lineTo(x - p.face * (0.6 * k + l), y - oy + 0.1 * k + l * (0.9 - u * 1.4) * 0.6); g.stroke(); }
  }
  flame(q, z) { this.parts.push({ flame: 1, x: q.x + (Math.random() - 0.5) * 0.7, y: q.y + 0.1, z: q.z + z, vx: 0, vy: 0, vz: 2.2, g: 0, life: 0.45, t: 0, r: 0.17 }); }
  fireGlow(x, y) { const { g } = this; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { g.fillStyle = ['rgba(255,60,0,.45)', 'rgba(255,140,0,.5)', 'rgba(255,230,90,.5)'][i]; g.beginPath(); g.arc(x - 0.03 * i, y - 0.05, 0.36 - i * 0.07 + Math.sin(this.time * 40 + i) * 0.03, 0, TAU); g.fill(); } g.restore(); }

  burst(p, q) { // sarjakuvan osumatähti peittää itse osuman
    const t = p.t - THUMB.hit + 0.025; if (p.state !== 'thumb' || t < 0 || t > 0.38) return;
    const { g } = this, [x, y, k] = this.proj(q.x + p.face * 0.8, q.y, 0.85), R = k * 0.62 * Math.min(1, 0.55 + t * 14) * (1 - Math.max(0, t - 0.33) * 12);
    g.save(); g.translate(x, y); g.rotate(-0.12); g.lineJoin = 'round';
    for (const [m, c] of [[1, '#ff7a1a'], [0.78, '#ffe14a'], [0.56, '#fff']]) { g.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = R * m * (i % 2 ? 0.62 : 1 + 0.14 * ((i * 5) % 3 - 1)); g.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r); } g.closePath(); if (m === 1) { g.lineWidth = k * 0.07; g.strokeStyle = INK; g.stroke(); } g.fillStyle = c; g.fill(); }
    g.font = `400 ${R * 0.5}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = R * 0.12; g.strokeStyle = INK; for (const [w, y] of [['YLLÄTYS-', -0.24], ['PEUKKU!', 0.26]]) g.strokeText(w, 0, y * R); g.fillStyle = '#ff5a2b'; for (const [w, y] of [['YLLÄTYS-', -0.24], ['PEUKKU!', 0.26]]) g.fillText(w, 0, y * R); g.restore();
  }
  freeBall(s, b) {
    const { g } = this, [x, y, k] = this.proj(b.x, b.y, b.z), B = s.ball;
    if (B.state === 'shot' || B.state === 'pass') this.trail.push([b.x, b.y, b.z, 1]);
    for (const t of this.trail) { t[3] -= 0.07; if (t[3] <= 0) continue; const q = this.proj(t[0], t[1], t[2]); g.fillStyle = B.fire ? `rgba(255,${120 + 100 * t[3] | 0},30,${t[3] * 0.6})` : `rgba(255,246,226,${t[3] * 0.28})`; g.beginPath(); g.arc(q[0], q[1], q[2] * 0.16 * (B.fire ? 0.5 + t[3] : t[3]), 0, TAU); g.fill(); }
    this.trail = this.trail.filter((t) => t[3] > 0);
    g.save(); g.translate(x, y); g.scale(k, k); if (B.fire && B.state === 'shot') this.fireGlow(0, 0); g.rotate(this.time * 7); g.drawImage(this.balls, -0.185, -0.185, 0.37, 0.37); g.restore();
  }

  hoopBack(sd) {
    const { g } = this, bend = this.rim[sd], X = sd * C.boardX, wob = Math.sin(this.time * 45) * bend * 0.05;
    const base = this.proj(sd * 12.1, 4, 0), k = base[2];
    if (base[0] < -k * 4 || base[0] > this.W + k * 4) return;
    g.lineCap = g.lineJoin = 'round';
    const pipe = (pts, w, c) => { this.poly(pts); g.lineWidth = w * k + 4; g.strokeStyle = INK; g.stroke(); g.lineWidth = w * k; g.strokeStyle = c; g.stroke(); };
    pipe([[sd * 12.2, 4, 0.1], [sd * 12.1, 4, 2.2], [sd * (C.boardX + 0.1), 4, 3.45 + wob]], 0.2, '#2c3438');
    pipe([[sd * 12.0, 4, 0.25], [sd * 12.4, 4, 0.25]], 0.55, '#e8452c');
    // levy
    const q = [[X, 3.0, 2.92 + wob], [X, 5.0, 2.92 + wob], [X, 5.0, 4.15 + wob], [X, 3.0, 4.15 + wob]].map(([x, y, z]) => [x + (y - 4) * -sd * 0.16, y, z]);
    this.poly(q); g.closePath(); g.fillStyle = 'rgba(214,238,245,.62)'; g.fill(); g.lineWidth = k * 0.1; g.strokeStyle = INK; g.stroke(); g.lineWidth = k * 0.06; g.strokeStyle = '#fff'; g.stroke();
    const n = [[X, 3.6, 3.15], [X, 4.4, 3.15], [X, 4.4, 3.72], [X, 3.6, 3.72]].map(([x, y, z]) => [x + (y - 4) * -sd * 0.16, y, z + wob]);
    this.poly(n); g.closePath(); g.lineWidth = k * 0.05; g.strokeStyle = '#e8452c'; g.stroke();
    this.poly([[X, 4, C.rimZ + wob], [sd * (C.hoopX + C.rimR), 4, C.rimZ + wob]]); g.lineWidth = k * 0.12; g.strokeStyle = '#b92f18'; g.stroke();
    this.arc(sd, 0, Math.PI);
  }
  rimPt(sd, a, r = C.rimR, z = C.rimZ) { const d = this.rim[sd]; const x = Math.cos(a) * r; return [sd * C.hoopX + x, C.hoopY + Math.sin(a) * r, z - (d > 0 ? Math.max(0, 0.5 - sd * x) * 0.32 * Math.min(1, d) * Math.abs(Math.cos(this.time * 28)) : 0)]; }
  arc(sd, a0, a1) { const { g } = this, pts = []; for (let i = 0; i <= 12; i++) pts.push(this.rimPt(sd, a0 + (a1 - a0) * i / 12)); const k = this.f / 17; g.lineCap = 'round'; this.poly(pts); g.lineWidth = k * 0.1; g.strokeStyle = INK; g.stroke(); this.poly(pts); g.lineWidth = k * 0.062; g.strokeStyle = '#ff5a2b'; g.stroke(); }
  hoopFront(sd) {
    const { g } = this, n = this.net[sd], k = this.f / 17; if (Math.abs(sd * C.hoopX - this.cam.x) * k > this.W / 2 + k) return;
    const sway = Math.sin(n * 22) * n * 0.1, len = 0.58 - n * Math.sin(n * 9) * 0.16;
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, k * 0.022); g.beginPath();
    const pt = (a, v) => { const [x, y, z] = this.rimPt(sd, a); const r = 1 - v * 0.45 + n * 0.15 * Math.sin(v * 3); return this.proj(sd * C.hoopX + (x - sd * C.hoopX) * r + sway * v, C.hoopY + (y - C.hoopY) * r, z - v * len); };
    for (let i = 0; i < 12; i++) for (const d of [1, -1]) for (let j = 0; j < 4; j++) { const a = (i + (j * d) / 2) / 12 * TAU, c = (i + ((j + 1) * d) / 2) / 12 * TAU, p = pt(a, j / 4), q = pt(c, (j + 1) / 4); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); }
    g.stroke(); this.arc(sd, Math.PI, TAU);
  }

  particles(dt, flames) {
    const { g } = this;
    for (const p of this.parts) {
      if (!!p.flame !== flames) continue;
      p.t += dt; if (p.t > p.life) continue; p.vz -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0.03 && !p.puff) { p.z = 0.03; p.vz *= -0.4; }
      const u = 1 - p.t / p.life, [x, y, k] = this.proj(p.x, p.y, p.z);
      if (p.txt) { g.font = `400 ${k * 0.55}px ${DISPLAY}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.globalAlpha = Math.min(1, u * 3); g.lineWidth = k * 0.12; g.strokeStyle = INK; g.strokeText(p.txt, x, y); g.fillStyle = p.col; g.fillText(p.txt, x, y); g.globalAlpha = 1; continue; }
      if (p.flame) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${60 + 150 * u | 0},20,${u * 0.55})`; g.beginPath(); g.arc(x, y, p.r * k * (0.4 + u), 0, TAU); g.fill(); g.restore(); continue; }
      g.globalAlpha = p.puff ? u * 0.45 : 1; g.fillStyle = p.col; g.beginPath(); g.arc(x, y, p.r * k * (p.puff ? 1.7 - u : u), 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
  }

  /* ---------- tulostaulu ja huudot ---------- */
  hud(s, safe, dt) {
    const { g, W, H } = this, u = Math.min(H / 390, W / 760), cx = W / 2, y = 8 + safe.t, w = 128 * u, h = 34 * u;
    g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const t of [0, 1]) {
      const T = this.teams[t], d = t ? 1 : -1, x = t ? cx + 34 * u : cx - 34 * u - w;
      g.fillStyle = T.ui; g.beginPath(); g.roundRect(x, y, w, h, t ? [0, 9 * u, 9 * u, 0] : [9 * u, 0, 0, 9 * u]); g.fill();
      g.fillStyle = T.uiInk;
      g.font = `700 ${17 * u}px ${TEXT}`; g.textAlign = t ? 'right' : 'left'; g.fillText(T.short, t ? x + w - 11 * u : x + 11 * u, y + h / 2 + 1);
      g.font = `400 ${23 * u}px ${DISPLAY}`; g.textAlign = 'center'; g.fillText(s.score[t], t ? x + 27 * u : x + w - 27 * u, y + h / 2 + 1);
      if (s.poss === t && s.phase === 'live') { g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(t ? x + w + 9 * u : x - 9 * u, y + h / 2, 4 * u, 0, TAU); g.fill(); }
    }
    g.fillStyle = '#fff6e2'; g.beginPath(); g.roundRect(cx - 36 * u, y - 2 * u, 72 * u, h + 14 * u, 8 * u); g.fill(); g.lineWidth = 2.5 * u; g.strokeStyle = INK; g.stroke();
    const m = Math.floor(s.clock / 60), sec = s.clock < 10 && s.phase !== 'break' ? s.clock.toFixed(1) : m + ':' + String(Math.floor(s.clock % 60)).padStart(2, '0');
    g.fillStyle = s.clock < 10 ? '#d8232a' : INK; g.textAlign = 'center'; g.font = `400 ${19 * u}px ${DISPLAY}`; g.fillText(sec, cx, y + 15 * u);
    g.font = `700 ${13.5 * u}px ${TEXT}`; g.fillStyle = s.shotClock < 5 && s.phase === 'live' ? '#d8232a' : '#6b5545'; g.fillText((s.q > 4 ? 'JA' : s.q + '. nelj.') + '  ' + Math.max(0, Math.ceil(s.shotClock)), cx, y + 34 * u);
    // huudot
    for (const c of this.calls) {
      if (c.delay > 0) { c.delay -= dt; continue; } c.t += dt; if (c.t > c.dur) continue;
      const inn = Math.min(1, c.t / 0.13), out = Math.min(1, (c.dur - c.t) / 0.2), k = inn < 1 ? 2.2 - 1.2 * inn : 1 + 0.03 * Math.sin(c.t * 20) * (1 - c.t);
      let fs = 62 * u * c.size; g.font = `400 ${fs}px ${DISPLAY}`; let tw = g.measureText(c.txt).width; if (c.alt && tw > W * 1.1) { c.txt = c.alt; c.alt = null; tw = g.measureText(c.txt).width; } if (tw > W * 0.86) fs *= W * 0.86 / tw;
      g.save(); g.globalAlpha = Math.min(inn, out); g.translate(cx, H * (c.low ? 0.86 : 0.3)); g.transform(k, -0.05 * k, -0.12 * k, k, 0, 0); g.font = `400 ${fs}px ${DISPLAY}`; g.textAlign = 'center';
      g.fillStyle = '#d8332a'; g.strokeStyle = INK; g.lineWidth = fs * 0.24; g.strokeText(c.txt, 0, fs * 0.06); g.fillText(c.txt, 0, fs * 0.07); g.fillStyle = c.col; g.fillText(c.txt, 0, 0); g.restore();
    }
    this.calls = this.calls.filter((c) => c.t < c.dur);
  }
}

function makeCrowd() {
  let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, out = [];
  const shirts = ['#b8402f', '#3d6f78', '#d79a3a', '#e5d5b4', '#4b4a55', '#7d3040', '#2e5561', '#c8683c'], skins = ['#d79a74', '#b87a52', '#8a5638', '#e6b48f', '#643e28'], hairs = ['#2a1a12', '#5b3820', '#b98a45', '#15100e', '#8b8378'];
  for (let v = 0; v < 6; v++) {
    const c = document.createElement('canvas'); c.width = 960; c.height = 128; const g = c.getContext('2d'); g.lineCap = 'round';
    for (let i = 0; i < 20; i++) {
      const x = i * 48 + 24 + (R() - 0.5) * 10, y = 50 + R() * 14, sk = skins[R() * 5 | 0], sh = shirts[R() * 8 | 0], up = v > 2 && R() < 0.75;
      if (up) { g.strokeStyle = sk; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 17, y + 40); g.lineTo(x - 21 - R() * 5, y - 22); g.moveTo(x + 17, y + 40); g.lineTo(x + 21 + R() * 5, y - 22 - R() * 10); g.stroke(); }
      g.fillStyle = sh; g.beginPath(); g.roundRect(x - 22, y + 22, 44, 90, 16); g.fill();
      g.fillStyle = sk; g.beginPath(); g.ellipse(x, y + 5, 14, 17, 0, 0, TAU); g.fill();
      g.fillStyle = hairs[R() * 5 | 0]; g.beginPath(); g.ellipse(x, y - 4, 15, 12, 0, Math.PI, TAU); g.fill();
      if (up) { g.fillStyle = '#3a1210'; g.beginPath(); g.ellipse(x, y + 13, 4, 4, 0, 0, TAU); g.fill(); }
      g.fillStyle = '#20120c'; g.fillRect(x - 6, y + 3, 3, 3); g.fillRect(x + 4, y + 3, 3, 3);
    }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,32,38,.42)'; g.fillRect(0, 0, 960, 128); out.push(c);
  }
  return out;
}
function makeBall() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); const r = 56;
  const gr = g.createRadialGradient(-18, -22, 6, 0, 0, r); gr.addColorStop(0, '#ffa04a'); gr.addColorStop(0.6, '#ec6f1f'); gr.addColorStop(1, '#b34609'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.moveTo(-40, -40); g.quadraticCurveTo(-8, 0, -40, 40); g.moveTo(40, -40); g.quadraticCurveTo(8, 0, 40, 40); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); return c;
}
