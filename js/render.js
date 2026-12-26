// Koulun sali, kamera ja tehosteet. Lukee pelin tilaa, ei koskaan muuta sitä.
import { C, clamp, hyp, sideOf, mateOf, apexT, THUMB, TURN, TENT, tentTip, isMad, MAD, SUBS, seatX } from './sim.js';
import { TUNE } from './tuning.js';
import { drawCharacter, poseFor, pose, blend, shade } from './rig.js';
// Kuulutukset: vain vitsit ja isot hetket. Tavalliset liikkeet ja pelitapahtumat jäävät ilman tekstiä.
const KIN_TXT = ['BRO CONNECTION!', 'VELJEKSET!', 'VELI LÖYSI VELJEN!', 'SAMAA VERTA!', 'KOTIPIHAN KUVIO!']; // veljessyötön satunnaiset tekstit

const TAU = Math.PI * 2, INK = '#1b1310';
const CAM = { cd: 13, ch: 6.6, phi: 0.285 };
// Sali: takaseinä on heti sivurajan takana ja päädyt heti päätyrajojen takana. MIRROR = verhojen väliin jäävät peilit [x0, x1]
const HALL = { x: 12.5, y: 9, h: 8, mirTop: 2.52, mirBot: 0.12, rail: 2.8, cross: 6.2 }, MIRROR = [[0.75, 4.75], [6.05, 10.6]];
const cp = Math.cos(CAM.phi), sp = Math.sin(CAM.phi);
export const DISPLAY = '"Bowlby One",Impact,sans-serif', TEXT = '"Barlow Condensed","Arial Narrow",sans-serif';

// Italialaiset huudahdukset epäonnistumisiin: [teksti, ele] (ele 1 = sormet supussa, 2 = kädet taivasta kohti)
const RANTS = [['PORCO ZIO!', 2], ['MAMMA MIA!', 1], ['PORCA MISERIA!', 1], ['DIO MIO!', 2], ['MANNAGGIA!', 1], ['MA DAI!', 1], ['NON CI CREDO!', 2]];

// Hyökkäyshuuto täsmälleen näin kirjoitettuna
const YELL_TXT = 'Kokeillaan hei\nsitä 4-1:stä!';
// Tavallisen pelaajan kuulutukset: missä muut saavat huudon, tämä saa toteamuksen
const PLAIN = { jump: ['PERUSKORI.', 'IHAN HYVÄ.', 'SISÄÄN MENI.'], layup: ['PERUSKORI.', 'NOIN SE MENEE.', 'IHAN OK.'], dunk: ['PERUSDONKKI.', 'YLSI RENKAASEEN.'], three: ['IHAN HYVÄ KAKKONEN.', 'KAKSI PISTETTÄ.'] };

const newAn = () => ({ P: pose({}), phase: 0, drib: 0, time: Math.random() * 5, speed: 0 });

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false });
    this.cam = { x: 0, up: 0, zoom: 1 }; this.shake = 0; this.flash = 0; this.time = 0; this.hype = 0.3;
    this.parts = []; this.calls = []; this.an = [0, 1, 2, 3].map(() => ({ P: pose({}), phase: 0, drib: 0, time: 0, speed: 0 }));
    this.net = { 1: 0, '-1': 0 }; this.rim = { 1: 0, '-1': 0 }; this.trail = [];
    this.wall = null; this.refl = []; this.balls = makeBall(); this.onDribble = () => {}; this.onRant = () => {}; this.say = null; this.rantN = 0;
    this.crew([]);
  }
  resize(w, h, dpr) { this.W = w; this.H = h; this.dpr = dpr; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }

  proj(x, y, z) {
    const dy = y + CAM.cd, dz = z - CAM.ch, zc = dy * cp - dz * sp, yc = dy * sp + dz * cp, k = this.f / zc;
    return [this.W / 2 + (x - this.cam.x) * k + this.sx, this.H * 0.455 - yc * k + this.cam.up + this.sy, k];
  }

  /* ---------- vaihtopenkki ---------- */
  crew(cast) { this.cast = cast; this.slot = []; this.rest = []; this.fresh = null; this.news = []; this.five = null; this.turnK = 0; } // rest[k] = penkillä olevan asento, kuva ja paikka
  sync(s) { // kuka on milläkin paikalla; vaihdossa asento kulkee pelaajan mukana
    if (!s.bench) return;
    for (const p of s.p) if (this.slot[p.i] !== p.k) {
      const old = this.slot[p.i]; if (old != null) { const r = this.seat(old); r.an = this.an[p.i]; r.puff = 7; r.x = null; }
      this.slot[p.i] = p.k; this.an[p.i] = this.rest[p.k]?.an || newAn(); this.chars[p.i] = this.cast[p.k]; this.names[p.i] = this.cast[p.k].name; this.refl[p.i] = null; if (this.say?.i === p.i) this.say = null;
    }
  }
  seat(k) { return (this.rest[k] ||= { an: newAn(), puff: 0, x: null, up: 0 }); }
  benchPose(s, k, j, r, team, dt) { // istuu, puuskuttaa, tuulettaa tai (jonon kaksi ensimmäistä) seisoo valmiina
    const a = r.an, t = (a.time += dt), won = (s.phase === 'score' && s.inTeam !== team) || (s.phase === 'over' && s.score[team] > s.score[1 - team]), five = this.five && this.five.t < 0.45 && this.five.ks.includes(k), S = Math.sin(t * (r.puff > 0 ? 9 : 2.2)), ready = j < 2;
    const base = ready ? { hy: 0.84 + 0.02 * Math.sin(t * 5), fx: 0.2, nx: -0.2, lean: 0.12, ax: 0.26, ay: 0.3, bx: 0.14, by: 0.4 } : { hy: 0.47, side: 1, fx: 0.27, nx: -0.27, lean: 0.03, ax: 0.24, ay: 0.5, bx: -0.2, by: 0.5 };
    let T = { ...base };
    if (r.puff > 0) Object.assign(T, { lean: base.lean + 0.16 + 0.05 * S, tilt: 0.16 + 0.05 * S, hy: base.hy + 0.012 * S }); // kyynärpäät polvilla
    else if (won) { const w = Math.sin(t * 13 + k); Object.assign(T, { hy: base.hy + 0.03 * Math.abs(w), ax: 0.34, ay: -0.55 + 0.06 * w, bx: -0.3, by: -0.55 - 0.06 * w, open: 1, tilt: -0.1 }); }
    if (five) { const d = this.five.ks[0] === k ? 1 : -1; Object.assign(T, d * r.face > 0 ? { ax: 0.5, ay: -0.2, open: 1 } : { bx: -0.6, by: -0.2, open: 1 }); }
    blend(a.P, pose(T), 1 - Math.exp(-dt * 12)); a.speed = 0;
    return r.puff > 0 ? 'yell' : won || five ? 'happy' : 'calm';
  }
  bench(s, dt) {
    if (this.five) this.five.t += dt;
    const { g } = this, away = new Set(s.out.map((o) => o.k)), [, , k0] = this.proj(0, SUBS.bench, 0), px = Math.max(20, Math.round((2.85 * this.H / 23) * this.dpr / 4) * 4), sw = 1.9, sh = 3.3, list = [];
    for (const t of [0, 1]) {
      const n = s.bench[t].length; if (!n) continue; const a = seatX(s, t, 0.45), b = seatX(s, t, Math.max(1.5, n - 0.5)), y = SUBS.bench + 0.12;
      if (Math.max(this.proj(a, y, 0)[0], this.proj(b, y, 0)[0]) > 0 && Math.min(this.proj(a, y, 0)[0], this.proj(b, y, 0)[0]) < this.W) { // pitkä voimistelupenkki
        const q = (pts, col) => { this.poly(pts); g.closePath(); g.lineWidth = k0 * 0.05; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); g.fillStyle = col; g.fill(); }, box = (x0, x1, z0, z1, col) => q([[x0, y - 0.18, z0], [x1, y - 0.18, z0], [x1, y - 0.18, z1], [x0, y - 0.18, z1]], col);
        g.fillStyle = 'rgba(50,18,4,.3)'; this.poly([[a, y + 0.2, 0], [b, y + 0.2, 0], [b, y - 0.35, 0], [a, y - 0.35, 0]]); g.fill();
        for (const u of [0.12, 0.88]) box(a + (b - a) * u - 0.09, a + (b - a) * u + 0.09, 0, 0.32, '#a86f3e');
        q([[a, y - 0.18, 0.38], [b, y - 0.18, 0.38], [b, y + 0.2, 0.38], [a, y + 0.2, 0.38]], '#e3b06c'); box(a, b, 0.31, 0.38, '#c98842');
      }
      s.bench[t].forEach((k, j) => list.push([k, j, t]));
    }
    // joka ruudulla piirretään uudestaan vain pari penkkiläistä valmiiksi kuviksi, joten penkki on kevyt puhelimellekin
    const seated = list.filter(([k]) => !away.has(k)), turn = this.turnK = (this.turnK + 1) % Math.max(1, seated.length);
    seated.forEach(([k, j, t], i) => {
      const r = this.seat(k), x = seatX(s, t, j); r.wait = (r.wait || 0) + dt; if (r.puff > 0) r.puff -= dt; r.x = r.x == null ? x : r.x + (x - r.x) * (1 - Math.exp(-dt * 6));
      r.face = s.ball.x > r.x ? 1 : -1; const u = this.proj(r.x, SUBS.bench, 0), c = r.c; if (u[0] < -u[2] || u[0] > this.W + u[2]) return;
      if (!c || r.px !== px || r.look !== this.cast[k] || i % 8 === turn % 8) {
        const cv = c || document.createElement('canvas'); if (r.px !== px || !c) { cv.width = Math.ceil(sw * px); cv.height = Math.ceil(sh * px); }
        const cg = cv.getContext('2d'), expr = this.benchPose(s, k, j, r, t, r.c ? r.wait : 1); r.wait = 0; r.c = cv; r.px = px; r.look = this.cast[k];
        cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, cv.width, cv.height); cg.setTransform(px, 0, 0, px, sw / 2 * px, (sh - 0.12) * px);
        drawCharacter(cg, this.cast[k], this.teams[t], r.an.P, { expr, face: r.face });
        cg.globalCompositeOperation = 'source-atop'; cg.setTransform(1, 0, 0, 1, 0, 0); cg.fillStyle = 'rgba(74,62,48,.26)'; cg.fillRect(0, 0, cv.width, cv.height); cg.globalCompositeOperation = 'source-over'; // vähän himmeämpi kuin pelaajat
      }
      this.shadow({ x: r.x, y: SUBS.bench, z: 0 }, 0.42); g.drawImage(r.c, u[0] - sw / 2 * u[2], u[1] - (sh - 0.12) * u[2], sw * u[2], sh * u[2]);
      if (r.puff > 0 && Math.random() < dt * 2.2) this.breath(r.x + r.face * 0.35, SUBS.bench - 0.1, 1.15 * this.cast[k].look.height, r.face);
    });
  }
  breath(x, y, z, d) { this.parts.push({ puff: 1, x, y, z, vx: d * 0.9, vy: 0, vz: 0.15, g: 0, life: 0.55, t: 0, r: 0.1, col: '#ffffff' }); }
  runner(s, o, dt) { // väsynyt hölkkää penkille hartiat lysyssä
    const { g } = this, r = this.seat(o.k), an = r.an, v = hyp(o.vx, o.vy), ch = this.cast[o.k], face = Math.abs(o.vx) > 0.4 ? Math.sign(o.vx) : r.face || 1; r.face = face; r.x = o.x; r.puff = 7;
    an.time += dt; an.speed = v; an.has = an.def = false; an.cheer = 0; an.sad = an.star = false; an.rant = 0; an.phase = (an.phase + v * dt * 2.15) % TAU;
    const T = poseFor({ state: 'move', t: 0, z: 0, vx: v, vy: 0, vz: 0, i: 0, face, moves: ch.moves, turbo: 0 }, an, s); T.lean += 0.16; T.tilt += 0.24 + 0.08 * Math.sin(an.time * 8); T.ay = 0.45; T.by = 0.5; blend(an.P, T, 1 - Math.exp(-dt * 18)); an.P.sq = 1;
    const [x, y, k] = this.proj(o.x, o.y, 0); if (x < -k || x > this.W + k) return;
    if (Math.random() < dt * 2.6) this.breath(o.x + face * 0.4, o.y - 0.05, 1.55 * ch.look.height, face);
    g.save(); g.translate(x, y); g.scale(k, k); drawCharacter(g, ch, this.teams[o.team], an.P, { expr: 'yell', face }); g.restore();
  }

  /* ---------- tapahtumat simulaatiosta ---------- */
  mood(e, s) { // puhekuplat: kenen heitto tai pallo meni hukkaan
    if (e.type === 'yell') { if (!this.say) this.say = { i: e.i, txt: YELL_TXT, move: 5, t: 0, dur: 2.1, loud: 0, snd: 'yell' }; return; }
    const lost = e.type === 'miss' ? e.i : e.type === 'block' ? e.on : e.type === 'steal' ? e.from : e.type === 'violation' ? -1 : null;
    if (lost >= 0 && s.p[lost]?.moves?.rant) this.rant(lost, e.type === 'miss' ? 0.4 : 0); // raudasta voi vielä pudota sisään
    if (e.type === 'score' && this.say && s.p[this.say.i].team === e.team) this.say = null;
  }
  event(e, s) {
    this.sync(s);
    if (e.type === 'sub') { this.news = this.news.filter((n) => n.i !== e.i).concat({ i: e.i, k: e.k, t: 0 }); if (e.i === s.ctrl && s.p[e.i].team === s.human) this.fresh = { i: e.i, k: e.k, t: 0 }; return; }
    if (e.type === 'seated') { const q = s.bench[e.team], j = q.indexOf(e.k), k = q[j - 1]; if (k != null && !s.out.some((o) => o.k === k)) { const l = seatX(s, e.team, j) < seatX(s, e.team, j - 1); this.five = { ks: l ? [e.k, k] : [k, e.k], t: 0 }; this.sparks((seatX(s, e.team, j) + seatX(s, e.team, j - 1)) / 2, SUBS.bench - 0.1, 1.35, 4, ['#fff', '#ffe14a']); } return; }
    const p = e.i != null ? s.p[e.i] : null, col = p ? this.teams[p.team].ui : '#fff';
    const mine = p && p.team === s.human;
    this.mood(e, s);
    switch (e.type) {
      case 'shoot': if (e.q > 0.82 && mine && p.moves?.plain) this.call('RIITTÄVÄN HYVÄ.', '#ffe14a', 0.55, 0.7); break;
      case 'takeoff': this.puff(p.x, p.y, 6); this.hype = Math.max(this.hype, 0.5 + e.far * 0.4); break;
      case 'land': if (p.state === 'follow' || p.state === 'fallen') this.puff(p.x, p.y, 4); break;
      case 'brake': this.puff(p.x + Math.sign(p.vx) * 0.35, p.y, 7); this.puff(p.x - Math.sign(p.vx) * 0.2, p.y, 4); break;
      case 'plant': this.puff(p.x - 0.25, p.y, 2); this.puff(p.x + 0.25, p.y, 2); break;
      case 'net': this.net[e.side] = 1; break;
      case 'rim': this.rim[e.side] = Math.min(1, e.v / 8); break;
      case 'score': {
        const side = sideOf(s, e.team); this.hype = 1; this.net[side] = 1;
        const plain = p.moves?.plain && PLAIN[e.three ? 'three' : e.kind];
        if (e.kind === 'dunk') {
          this.rim[side] = 1.6; this.shake = 0.55 + 0.35 * (e.far || 0); this.flash = 0.5;
          this.sparks(side * C.hoopX, C.hoopY - 0.2, C.rimZ, 22, ['#fff', '#ffe14a', col]);
          if (!plain && (e.alley || e.far > 0.75)) this.call(e.alley ? 'ALLEY-OOP!' : ['JÄRKYTTÄVÄ!', 'LENTOKONE!', 'HUIKEA!'][(s.t * 7 | 0) % 3], '#fff', 1);
        }
        if (plain) this.call(plain[(p.box.fgm - 1) % plain.length], '#fff', 0.5, 1);
        if (p.moves?.cheer === 'star' && !e.hot) this.call(['TIETENKIN.', 'KIITOS, KIITOS.', 'OLEN PARAS!'][p.box.fgm % 3], '#ffe14a', 0.5, 1.3, 1);
        const w = this.proj(side * C.hoopX, C.hoopY, C.rimZ);
        this.parts.push({ txt: '+' + e.pts, x: side * (C.hoopX - 0.9), y: C.hoopY, z: C.rimZ + 0.5, vx: 0, vy: 0, vz: 1.2, g: 0, life: 1.1, t: 0, col });
        if (e.hot === 'warm' && p.moves?.plain) this.call(this.names[e.i].toUpperCase() + ' ON HAALEA', '#ffb02e', 0.6, 1.2, 0.5, this.chars[e.i].short + ' ON HAALEA');
        if (e.hot === 'fire') { this.call(this.names[e.i].toUpperCase() + (p.moves?.plain ? ' ON KOHTALAISESSA TULESSA' : ' ON TULESSA!'), '#ff7a1a', p.moves?.plain ? 0.6 : 0.95, 1.9, 0.5, this.chars[e.i].short + (p.moves?.plain ? ' ON KOHTALAISESSA TULESSA' : ' ON TULESSA!')); }
        break;
      }
      case 'block': if (p.moves?.plain) this.call('IHAN OK TORJUNTA.', '#fff', 0.5); this.shake = 0.3; this.hype = 0.9; this.sparks(s.ball.x, s.ball.y, s.ball.z, 12, ['#fff', col]); break;
      case 'steal': if (p.moves?.plain && (mine || e.inter)) this.call('PALLO VAIHTOI OMISTAJAA.', '#fff', 0.45, 0.7); break;
      case 'thumb': { this.call('TUOMARI EI NÄHNYT', '#fff', 0.45, 1.2, 0.95); this.hype = 0.8; break; }
      case 'shove': { const q = s.p[e.to]; this.shake = 0.28 * e.pow; this.sparks(q.x, q.y, 1.2, 9, ['#fff', '#ffe14a']); this.puff(q.x, q.y, 5); this.hype = Math.max(this.hype, 0.6); break; }
      case 'nudge': { const q = s.p[e.to]; this.shake = Math.max(this.shake, 0.12 * e.pow); this.sparks((p.x + q.x) / 2, q.y, 1.25, 4, ['#fff']); break; }
      case 'whiff': this.puff(p.x, p.y, 3); break;
      case 'stomp': this.shake = Math.max(this.shake, e.hit ? 0.34 : 0.24); this.puff(p.x + p.face * 0.4, p.y, 5); if (e.hit) this.sparks(p.x, p.y, 1, 5, ['#fff', '#ffe14a']); break;
      case 'kin': if (!this.calls.some((c) => c.t < 0.6 && c.delay <= 0)) this.call(KIN_TXT[(s.t * 7 | 0) % KIN_TXT.length], '#ffe14a', 0.6, 1.1); break;
      case 'fooled': this.hype = Math.max(this.hype, 0.6); break;
      case 'turnstep': this.puff(p.x + p.face * 0.3, p.y, 4); break;
      case 'turned': this.puff(p.x, p.y, 3); if (mine && e.n > 5) this.call('HYRRÄ!', '#ffe14a', 0.8, 0.8); break;
      case 'bump': { const q = s.p[e.to]; this.shake = 0.32; this.sparks((p.x + q.x) / 2, q.y, 1.3, 9, ['#fff', '#ffe14a']); this.puff(q.x, q.y, 4); this.hype = Math.max(this.hype, 0.6); break; }
      case 'plow': this.puff(p.x, p.y, 4); this.hype = Math.max(this.hype, 0.6); break;
      case 'wall': { const q = s.p[e.to]; this.shake = Math.max(this.shake, 0.2); this.sparks((p.x + q.x) / 2, q.y, 1.1, 6, ['#fff', '#ffe14a']); break; }
      case 'poster': this.shake = 0.35; this.sparks(p.x, p.y, p.z + 1, 8, ['#fff']); break;
      case 'boom': { // paineaalto lattiassa, pölyä ja kipinöitä renkaasta
        const x = e.side * C.hoopX; this.shake = 1; this.rim[e.side] = 2.6; this.flash = 0.7;
        for (const [life, r, w] of [[0.55, 3.4, 0.16], [0.75, 2.5, 0.09]]) this.parts.push({ ring: r, w, x, y: C.hoopY, z: 0.02, vx: 0, vy: 0, vz: 0, g: 0, life, t: 0 });
        this.sparks(x, C.hoopY - 0.2, C.rimZ, 26, ['#fff', '#ff9a2e', '#ffe14a']); this.puff(x - e.side * 0.5, C.hoopY, 12); break; }
      case 'violation': this.call('AIKA LOPPUI', '#ff6b5a', 0.6); break;
      case 'match': this.call('OTTELUPALLO!', '#ffe14a', 0.7, 1.4, 1); break;
      case 'over': this.hype = 1; break;
    }
  }
  rant(i, wait) { // ensimmäinen on aina tunnuslause, sitten vaihdellen niin ettei sama toistu peräkkäin
    if (this.say && this.say.i === i && this.say.t < 0.8) return;
    const n = this.rantN++, k = n % 3 === 0 ? 0 : 1 + ((n - 1 - (n / 3 | 0)) % (RANTS.length - 1));
    this.say = { i, txt: RANTS[k][0], move: RANTS[k][1], t: -wait, dur: 1.5, loud: 0, snd: 'rant' };
  }
  bubble(q, dt) { // puhekupla pään yläpuolella
    const c = this.say; c.t += dt; if (c.t > c.dur) { this.say = null; return; } if (c.t < 0) return; if (!c.loud) { c.loud = 1; this.onRant(c.snd); }
    const { g, W, H } = this, [x, y, k] = this.proj(q.x, q.y, q.z + 2.2 * this.chars[c.i].look.height), fs = Math.max(15, Math.min(k * 0.3, H * 0.055)), pop = Math.min(1, c.t / 0.12), a = Math.min(1, (c.dur - c.t) / 0.2);
    g.save(); g.font = `400 ${fs}px ${DISPLAY}`; const L = c.txt.split('\n'), w = Math.max(...L.map((t) => g.measureText(t).width)) + fs * 1.1, h = fs * (0.6 + 1.15 * L.length), bx = clamp(x, w / 2 + 8, W - w / 2 - 8), by = Math.max(H * 0.15 + h, y - fs * 0.9);
    g.globalAlpha = a; g.translate(bx, by); g.scale(0.6 + 0.4 * pop + 0.12 * Math.sin(pop * Math.PI), 0.6 + 0.4 * pop + 0.12 * Math.sin(pop * Math.PI)); g.rotate(-0.03 + 0.02 * Math.sin(c.t * 30) * Math.max(0, 1 - c.t * 2));
    const tx = clamp(x - bx, -w / 2 + fs, w / 2 - fs), tail = () => { g.beginPath(); g.roundRect(-w / 2, -h, w, h, fs * 0.735); g.moveTo(tx - fs * 0.35, -2); g.lineTo(tx + fs * 0.1, fs * 0.65); g.lineTo(tx + fs * 0.4, -2); g.closePath(); };
    g.lineJoin = 'round'; tail(); g.lineWidth = fs * 0.3; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c.snd === 'yell' ? INK : '#d8232a'; L.forEach((t, i) => g.fillText(t, 0, -h * 0.47 + (i - (L.length - 1) / 2) * fs * 1.15)); g.restore();
  }
  call(txt, col, size, dur = 1.1, delay = 0, alt = null) { this.calls = this.calls.filter((c) => c.delay > 0 || (c.t < 0.15 && size < c.size)); this.calls.push({ txt, col, size, dur, t: 0, delay, alt }); }
  sparks(x, y, z, n, cols) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 2 + Math.random() * 5; this.parts.push({ x, y, z, vx: Math.cos(a) * v, vy: 0, vz: Math.sin(a) * v + 1.5, g: 9, life: 0.35 + Math.random() * 0.3, t: 0, col: cols[i % cols.length], r: 0.07 }); } }
  puff(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ puff: 1, x: x + (Math.random() - 0.5) * 0.5, y: y - 0.05, z: 0.06, vx: (Math.random() - 0.5) * 3, vy: 0, vz: 0.6 * Math.random(), g: 0, life: 0.4, t: 0, r: 0.12, col: '#fff3d8' }); }

  /* ---------- kuva ---------- */
  // prev/alpha: edellisen askeleen paikat, joilla liike pehmennetään näytön virkistystaajuudelle
  // view (demo-moodi): valmiiksi laskettu kamera { x, up, zoom, y, z, cx }; hahmojen asennot lasketaan animate-kutsulla ajassa adt
  draw(s, prev, al, dt, { demo = false, raw = dt, view = null, adt = dt } = {}) {
    const { g, W, H } = this; this.time += dt; this.s = s; this.sync(s);
    const L = (a, b) => a + (b - a) * al;
    const pp = s.p.map((p, i) => (hyp(prev.p[i][0] - p.x, prev.p[i][1] - p.y) > 1.2 ? { x: p.x, y: p.y, z: p.z } : { x: L(prev.p[i][0], p.x), y: L(prev.p[i][1], p.y), z: L(prev.p[i][2], p.z) }));
    const far = hyp(prev.b[0] - s.ball.x, prev.b[1] - s.ball.y, prev.b[2] - s.ball.z) > 1.5;
    const b = far ? { x: s.ball.x, y: s.ball.y, z: s.ball.z } : { x: L(prev.b[0], s.ball.x), y: L(prev.b[1], s.ball.y), z: L(prev.b[2], s.ball.z) };

    // kamera
    const o = s.ball.owner >= 0 ? s.p[s.ball.owner] : null, cm = this.cam;
    const half = W / 2 / (2.85 * H / 17.3), lim = Math.max(0, C.hl + 1.3 - half);
    let tx = b.x + (o ? sideOf(s, o.team) * 1.3 + o.vx * 0.18 : 0);
    if (s.human >= 0 && s.phase === 'live') tx = tx * 0.8 + pp[s.ctrl].x * 0.2;
    if (this.fresh && s.phase === 'score') tx = tx * 0.5 + pp[s.ctrl].x * 0.5; // vaihtomies ja kori samaan kuvaan
    tx = clamp(tx, -lim, lim);
    cm.x += (tx - cm.x) * (1 - Math.exp(-dt * 4.2));
    let top = Math.max(o && o.state === 'dunk' ? pp[o.i].z + 2.7 : 0, Math.min(b.z, 6));
    const dunking = o && o.state === 'dunk';
    cm.up += (clamp((top - 3.35) * 0.155 * H, 0, 0.42 * H) - cm.up) * (1 - Math.exp(-dt * 7));
    cm.zoom += ((dunking ? 1.09 : 1) - cm.zoom) * (1 - Math.exp(-dt * 5));
    // peukalokikan lähikuva: kamera hyppää kaksikkoon oikeassa ajassa, vaikka peli on hidastettu
    const tp = demo || view ? null : s.p.find((p) => p.state === 'thumb' && p.t < THUMB.hit + 0.24);
    cm.cine = (cm.cine || 0) + ((tp ? (tp.t < THUMB.aim ? 0.9 : 0.4) : 0) - (cm.cine || 0)) * (1 - Math.exp(-raw * 7)); if (cm.cine < 0.01) cm.cine = 0;
    if (tp) cm.duo = [tp.i, tp.on];
    const c0 = { x: cm.x, up: cm.up };
    this.f = 2.85 * H * cm.zoom * (1 + 0.95 * cm.cine);
    if (cm.cine) {
      const a = pp[cm.duo[0]], v = pp[cm.duo[1]]; cm.x += ((a.x + v.x) / 2 - cm.x) * cm.cine; cm.up = 0; this.sx = this.sy = 0;
      const y = this.proj(cm.x, a.y, 1.3)[1]; cm.up = c0.up + (H * 0.52 - y - c0.up) * cm.cine;
    }
    if (view) { // kohde ruudun kohtaan view.cx, lähikuvassa myös pystysuunnassa keskelle
      cm.x = view.x; cm.up = 0; this.f = 2.85 * H * view.zoom; this.sx = this.sy = 0;
      cm.x -= (view.cx - W / 2) / this.proj(0, view.y, 1)[2]; cm.up = view.zoom > 1.2 ? H * 0.5 - this.proj(0, view.y, view.z)[1] : view.up * H;
    }
    this.shake = Math.max(0, this.shake - dt * 1.7); const sh = this.shake * this.shake * H * 0.07;
    this.sx = Math.sin(this.time * 71) * sh; this.sy = Math.cos(this.time * 83) * sh;
    this.hype += ((s.phase === 'over' ? 0.9 : 0.25 + clamp(Math.abs(b.x) / 30, 0, 0.3)) - this.hype) * dt * 0.7;

    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.arena(s, pp, b); this.floor();

    if (s.bench) this.bench(s, adt);
    // varjot ja merkit
    for (const o of s.out || []) this.shadow({ x: o.x, y: o.y, z: 0 }, 0.44);
    for (const p of s.p) this.shadow(pp[p.i], p.state === 'fallen' ? 0.8 : 0.46);
    this.shadow(b, 0.17);
    if (!demo && !view) this.marks(s, pp);

    this.particles(dt, true); // liekit pelaajien taakse
    // piirtojärjestys syvyyden mukaan
    const items = [];
    const duo = cm.cine ? cm.duo : [];
    for (const p of s.p) if (!duo.includes(p.i)) items.push([p.state === 'hang' || p.state === 'dunk' || (p.state === 'layup' && p.moves?.finish === 'tentacle') ? 3.5 : pp[p.i].y, () => this.player(s, p, pp[p.i], dt, adt)]);
    for (const o of s.out || []) items.push([o.y, () => this.runner(s, o, adt)]);
    for (const sd of [-1, 1]) items.push([4.45, () => this.hoopBack(sd)], [3.62, () => this.hoopFront(sd)]);
    if (!o) items.push([s.ball.state === 'dead' && b.z > 2 ? 4 : b.y, () => this.freeBall(s, b)]);
    items.sort((a, c) => c[0] - a[0]); for (const it of items) it[1]();
    if (cm.cine) { // muu kenttä himmenee, kaksikko päällimmäiseksi
      g.fillStyle = `rgba(8,14,18,${0.55 * cm.cine})`; g.fillRect(0, 0, W, H);
      for (const i of [duo[1], duo[0]]) this.player(s, s.p[i], pp[i], dt, adt);
      if (!o) this.freeBall(s, b);
      this.burst(s.p[duo[0]], pp[duo[0]]);
    }

    if (view) for (const p of s.p) if (p.state === 'thumb') this.burst(p, pp[p.i]);
    this.particles(dt, false);
    for (const k of [1, -1]) { this.net[k] = Math.max(0, this.net[k] - dt * 1.8); this.rim[k] = Math.max(0, this.rim[k] - dt * 2.2); }
    if (this.flash > 0) { g.fillStyle = `rgba(255,250,235,${this.flash * 0.5})`; g.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 3); }
    if (!demo && !view && !cm.cine) this.pointers(s, pp, raw);
    if (this.say && !cm.cine) { if (demo) this.say = null; else this.bubble(pp[this.say.i], raw); }
    cm.x = c0.x; cm.up = c0.up;
  }

  // Takaseinä on valmiiksi piirretty kuva, jossa peilien kohdalla on aukot. Heijastus piirretään ensin niiden taakse.
  arena(s, pp, b) {
    const { g, W, H } = this, Y = HALL.y, [x0, y0, k] = this.proj(-HALL.x, Y, 0), yt = this.proj(0, Y, HALL.h)[1], kz = (y0 - yt) / HALL.h;
    g.fillStyle = '#b9b39d'; g.fillRect(0, 0, W, H);
    this.mirror(s, pp, b, x0, y0, k, kz);
    const px = clamp(Math.round(2.85 * H / 23 * this.dpr), 24, 150); if (!this.wall || this.wall.px !== px) this.wall = makeWall(px);
    g.drawImage(this.wall.c, x0, yt, 2 * HALL.x * k, y0 - yt);
    // päätyseinät
    for (const sd of [-1, 1]) {
      const X = sd * HALL.x, cx = x0 + (sd > 0 ? 2 * HALL.x * k : 0); if (sd < 0 ? cx < 0 : cx > W) continue;
      const quad = (za, zb, col, ya = Y, yb = -5) => { const c = (y, z) => (y === Y ? [cx, y0 - z * kz] : this.proj(X, y, z)), q = [c(ya, za), c(yb, za), c(yb, zb), c(ya, zb)]; g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fillStyle = col; g.fill(); };
      quad(0, HALL.h, '#aaa389'); quad(0, 1.5, '#7f9a97'); quad(1.5, 1.56, '#5d7673'); quad(0, 0.12, '#5b4030');
      quad(0.15, 2, INK, 5.35, 2.65); quad(0.2, 1.95, '#345f92', 5.3, 4.03); quad(0.2, 1.95, '#345f92', 3.97, 2.7); // törmäyspatja korin alla
      g.fillStyle = 'rgba(40,28,16,.35)'; g.fillRect(cx - 1, 0, 2, y0);
    }
    for (const sd of [-1, 1]) this.crossHoop(sd * HALL.cross);
  }
  mirror(s, pp, b, x0, y0, k, kz) {
    const { g } = this, my = (y) => 2 * HALL.y - y, sx = (x) => x0 + (x + HALL.x) * k; if (sx(MIRROR[0][0]) > this.W) return;
    g.save(); g.beginPath(); for (const [a, c] of MIRROR) g.rect(sx(a) - 2, y0 - HALL.mirTop * kz, (c - a) * k + 4, HALL.mirTop * kz); g.clip();
    g.fillStyle = '#a9a48f'; g.fillRect(0, 0, this.W, y0);
    const yf = this.proj(0, my(-1.2), 0)[1]; g.fillStyle = '#c98d50'; g.fillRect(0, yf, this.W, y0 - yf); g.fillStyle = '#5b4030'; g.fillRect(0, yf - 2, this.W, 3);
    g.strokeStyle = 'rgba(255,246,226,.75)'; g.lineWidth = k * 0.06; const ln = (p) => { this.poly(p.map(([x, y]) => [x, my(y), 0])); g.stroke(); };
    ln([[-11, 8], [11, 8], [11, 0], [-11, 0]]); ln([[0, 0], [0, 8]]); ln([[11, 2.4], [6, 2.4], [6, 5.6], [11, 5.6]]);
    for (const i of [0, 1, 2, 3].sort((a, c) => pp[a].y - pp[c].y)) { // kauimpana peilissä se, joka on lähimpänä kameraa
      const r = this.refl[i], q = pp[i], [x, y, kk] = this.proj(q.x, my(q.y), q.z); if (!r || x < sx(MIRROR[0][0]) - kk || x > sx(MIRROR[1][1]) + kk) continue;
      this.shadow({ x: q.x, y: my(q.y), z: q.z }, 0.46);
      g.save(); g.translate(x, y); g.scale(kk, kk); drawCharacter(g, this.chars[i], this.teams[s.p[i].team], this.an[i].P, r); g.restore();
    }
    if (s.ball.owner < 0) { const [x, y, kk] = this.proj(b.x, my(b.y), b.z); g.drawImage(this.balls, x - 0.185 * kk, y - 0.185 * kk, 0.37 * kk, 0.37 * kk); }
    g.fillStyle = 'rgba(150,178,184,.36)'; g.fillRect(0, 0, this.W, y0); g.restore();
  }
  crossHoop(x) { // poikkikentän kori takaseinällä: vain koriste
    const { g } = this, z = 2.62, r = 0.27, yb = HALL.y - 0.45, yr = yb - 0.4, k = this.proj(x, yb, z)[2]; if (Math.abs(x - this.cam.x) * k > this.W / 2 + k * 1.5) return;
    g.lineJoin = g.lineCap = 'round';
    for (const d of [-0.5, 0.5]) { this.poly([[x + d, HALL.y, z + 0.1], [x + d * 0.8, yb, z + 0.35]]); g.lineWidth = k * 0.09; g.strokeStyle = '#4a5254'; g.stroke(); }
    const box = (w, z0, z1) => { this.poly([[x - w, yb, z0], [x + w, yb, z0], [x + w, yb, z1], [x - w, yb, z1]]); g.closePath(); };
    box(0.8, z - 0.15, z + 0.85); g.lineWidth = k * 0.09; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#e6e2d3'; g.fill();
    box(0.72, z - 0.07, z + 0.77); g.lineWidth = k * 0.03; g.strokeStyle = '#8d8a80'; g.stroke(); box(0.26, z + 0.08, z + 0.46); g.lineWidth = k * 0.04; g.strokeStyle = '#a8503a'; g.stroke();
    const p = (a, v) => [x + Math.cos(a) * r * (1 - v * 0.4), yr + Math.sin(a) * r * (1 - v * 0.4), z - v * 0.42];
    g.beginPath(); for (let i = 0; i < 9; i++) for (const d of [1, -1]) for (let j = 0; j < 3; j++) { const a = this.proj(...p((i + j * d / 2) / 9 * TAU, j / 3)), c = this.proj(...p((i + (j + 1) * d / 2) / 9 * TAU, (j + 1) / 3)); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
    g.lineWidth = Math.max(0.8, k * 0.018); g.strokeStyle = 'rgba(245,242,230,.85)'; g.stroke();
    this.poly([...Array(17)].map((_, i) => p(i / 16 * TAU, 0))); g.lineWidth = k * 0.085; g.strokeStyle = INK; g.stroke(); g.lineWidth = k * 0.05; g.strokeStyle = '#c4562f'; g.stroke();
  }

  poly(pts) { const g = this.g; g.beginPath(); pts.forEach((p, i) => { const q = this.proj(...p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); }
  floor() {
    const { g, W, H } = this, E = HALL.x, B = HALL.y;
    const yTop = this.proj(0, B, 0)[1];
    // laudat seinästä seinään: vaakasuuntaisia kaistoja
    g.save(); this.poly([[-E, -4, 0], [E, -4, 0], [E, B, 0], [-E, B, 0]]); g.clip();
    for (let i = -4; i < 23; i++) {
      const y0 = B - (23 - i) * 0.4, a = this.proj(0, y0, 0)[1], c = this.proj(0, y0 + 0.4, 0)[1], l = [0], r = [W];
      g.fillStyle = ['#e39a4b', '#dc9143', '#e6a154', '#d98d40'][((i + 4) * 7) % 4]; g.fillRect(l[0], c, r[0] - l[0], a - c + 0.7);
      g.fillStyle = 'rgba(110,50,15,.28)';
      for (let j = 0; j < 10; j++) { const q = this.proj(-12.5 + j * 2.6 + (((i + 4) * 1.37) % 2.6), y0 + 0.2, 0); if (q[0] > 0 && q[0] < W) g.fillRect(q[0], c, 1.2, a - c); }
    }
    const s = this.s, GREEN = '#1f7f42';
    // valon heijastus
    const c0 = this.proj(0, 5, 0), rg = g.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], W * 0.5); rg.addColorStop(0, 'rgba(255,235,180,.30)'); rg.addColorStop(1, 'rgba(255,235,180,0)'); g.fillStyle = rg; g.fillRect(0, yTop, W, H);
    g.fillStyle = 'rgba(255,226,150,.38)'; this.poly([[-12, B, 0], [-10.85, B, 0], [-9.9, 6.7, 0], [-11.9, 6.7, 0]]); g.fill(); // eteisen valo avoimesta ovesta
    g.restore();
    // keskiympyrä
    const circ = (cx, cy, r, a0 = 0, a1 = TAU) => [...Array(37)].map((_, i) => { const a = a0 + (a1 - a0) * i / 36; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]; });
    g.fillStyle = '#fff'; this.poly(circ(0, 4, 1.7)); g.fill(); // seuran merkki
    const PI = Math.PI;
    for (const [c, a0, a1, tip] of [['#e6b043', 0.67 * PI, 1.46 * PI, [-0.2, 3.55, 0]], ['#cd4f54', 0.33 * PI, -0.46 * PI, [0.2, 3.55, 0]], ['#4a8f3c', 0.4 * PI, 0.6 * PI, [0, 4.1, 0]]]) { g.fillStyle = c; this.poly([...circ(0, 4, 1.62, a0, a1), tip]); g.fill(); }
    const line = (pts, w = 0.07) => { this.poly(pts); g.lineWidth = w * this.f / 17; g.stroke(); };
    g.lineJoin = 'round'; g.lineCap = 'butt';
    // muiden lajien ja poikkikenttien rajat, kuten koulun saleissa: ohuina, etteivät ne sekoitu pelikenttään
    for (const x of [-HALL.cross, HALL.cross]) { g.strokeStyle = 'rgba(38,84,150,.42)'; line([[x - 1.6, B, 0], [x - 1.6, 5.1, 0], [x + 1.6, 5.1, 0], [x + 1.6, B, 0]], 0.045); line(circ(x, 5.1, 1.3, PI, TAU), 0.045); }
    g.strokeStyle = 'rgba(176,42,36,.38)'; line([[-8.4, 0.7, 0], [8.4, 0.7, 0], [8.4, 7.3, 0], [-8.4, 7.3, 0], [-8.4, 0.7, 0]], 0.045); for (const x of [-2.8, 2.8]) line([[x, 0.7, 0], [x, 7.3, 0]], 0.045);
    // takaseinän varjo ja verhojen helma lattialla
    g.fillStyle = 'rgba(60,28,8,.28)'; this.poly([[-E, B, 0], [E, B, 0], [E, B - 0.28, 0], [-E, B - 0.28, 0]]); g.fill();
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
  pointers(s, pp, raw = 0) {
    const { g, W, H } = this, p = s.p[s.ctrl], q = pp[s.ctrl], H1 = 2.25 * this.chars[s.ctrl].look.height;
    const [x, y, k] = this.proj(q.x, q.y, q.z + H1 + 0.12);
    // heiton ajoitusmittari
    if ((p.state === 'shot' || p.state === 'dip') && s.ball.owner === p.i) {
      const T = apexT(p), u = p.state === 'dip' ? 0 : clamp(p.t / (T * 2), 0, 1), bw = k * 1.25, bh = Math.max(7, k * 0.15), bx = x + k * 0.75, by = y + k * 0.35;
      g.save(); g.translate(bx, by); g.fillStyle = INK; g.fillRect(-3, -3, bh + 6, bw + 6); g.fillStyle = '#7f3428'; g.fillRect(0, 0, bh, bw);
      g.fillStyle = '#ffc52e'; g.fillRect(0, bw * 0.28, bh, bw * 0.44); g.fillStyle = '#4fd36b'; g.fillRect(0, bw * 0.43, bh, bw * 0.14);
      g.fillStyle = '#fff'; g.fillRect(-5, bw * (1 - u) - 2, bh + 10, 4); g.restore();
    } else if (p.state !== 'dunk' && p.state !== 'hang') {
      const F = this.fresh; if (F && ((F.t += raw) > 2 || F.i !== s.ctrl || F.k !== p.k)) this.fresh = null; // juuri kentälle tullut oma pelaaja: iso nuoli, renkaat ja nimi
      const z = this.fresh ? 1 + 1.1 * Math.max(0, 1 - F.t / 0.9) : 1; let by = y - k * 0.12 + Math.sin(this.time * 6) * 2;
      if (this.fresh) { this.taken = null;
        const [fx, fy] = this.proj(q.x, q.y, 0); for (const d of [0, 0.35, 0.7]) { const u = (F.t - d) / 0.7; if (u < 0 || u > 1) continue; g.globalAlpha = 1 - u; g.lineWidth = k * 0.1 * (1 - u * 0.6); g.strokeStyle = '#ffe14a'; g.beginPath(); g.ellipse(fx, fy, k * (1.9 - 1.25 * u), k * (0.68 - 0.45 * u), 0, 0, TAU); g.stroke(); }
        const a = Math.min(1, F.t / 0.12, (2 - F.t) / 0.25), fs = Math.max(15, k * 0.3); g.globalAlpha = Math.max(0, a); g.font = `700 ${fs}px ${TEXT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = this.names[s.ctrl], w = g.measureText(n).width + fs * 0.9, ny = (by = Math.max(by, fs * 1.8 + k * 0.2 * z)) - k * 0.2 * z - fs * 0.85, nx = clamp(x, w / 2 + 6, W - w / 2 - 6); this.taken = [nx - w / 2, ny - fs * 0.68, nx + w / 2, by];
        g.fillStyle = 'rgba(27,19,16,.85)'; g.beginPath(); g.roundRect(nx - w / 2, ny - fs * 0.68, w, fs * 1.36, fs * 0.4); g.fill(); g.fillStyle = '#fff6e2'; g.fillText(n, nx, ny + 1); g.globalAlpha = 1;
      }
      g.fillStyle = '#ffe14a'; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - k * 0.17 * z, by - k * 0.2 * z); g.lineTo(x + k * 0.17 * z, by - k * 0.2 * z); g.lineTo(x, by); g.closePath(); g.stroke(); g.fill();
    }
    this.tags(s, pp, raw);
    // kaveri kuvan ulkopuolella
    const m = pp[mateOf(s.ctrl)], [mx, my] = this.proj(m.x, m.y, 1);
    if (mx < -10 || mx > W + 10) {
      const l = mx < 0, X = l ? 20 : W - 20, Y = clamp(my, H * 0.3, H * 0.6), d = l ? -1 : 1; g.fillStyle = this.teams[s.human].ui; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X + d * 12, Y); g.lineTo(X - d * 8, Y - 13); g.lineTo(X - d * 8, Y + 13); g.closePath(); g.fill(); g.stroke();
    }
  }

  animate(s, p, dt) { // hahmon asento seuraavaan hetkeen; palauttaa, missä pallo on kädessä
    const an = this.an[p.i], b = s.ball, has = b.owner === p.i, ch = this.chars[p.i];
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
        const u = Math.abs(an.drib * 2 - 1), h = 0.17 + ((p.moves?.gait === 'low' ? 0.72 : 0.8) * H - 0.17) * (1 - (1 - u) * (1 - u) * 1) ; an.dribY = 0.3 + 0.2 * (1 - u);
        ball = { x: 0.5 + v * 0.02, y: -h };
      } else ball = p.state === 'shot' && p.moves?.shot === 'planted' ? 'far' : p.state === 'shot' && p.moves?.shot === 'floater' ? 'hand' : p.state === 'dunk' && p.dk.kind !== 'twohand' && p.dk.kind !== 'spin' && p.dk.kind !== 'heli' && p.dk.kind !== 'flip' ? (p.dk.kind === 'legs' && p.t > p.dk.T * 0.47 ? 'far' : 'hand') : p.state === 'layup' && p.moves?.finish !== 2 && p.moves?.finish !== 'power' ? 'hand' : 'both';
    } else an.dribY = 0.4;
    const fastPose = ['dunk', 'spin', 'steal', 'shove', 'passing', 'shot', 'block', 'thumb', 'poked', 'dip', 'pivot', 'turn', 'shoulder', 'fake', 'bumped', 'stumble'].includes(p.state) || (p.state === 'layup' && ['hook', 'tentacle', 'scoop', 'bag'].includes(p.moves?.finish));
    const T = poseFor(p, an, s), weak = p.moves?.hand && (p.moves?.hand === 'R') !== (p.face > 0) && (has || p.state === 'follow'); // kuljettava käsi onkin kauempi
    if (weak && p.state !== 'shot' && ball !== 'both' && !(p.state === 'follow' && p.moves.finish === 2)) { [T.ax, T.bx, T.ay, T.by] = [T.bx, T.ax, T.by, T.ay]; if (ball === 'hand') ball = 'far'; }
    const sq = T.sq, rot = T.rot;
    blend(an.P, T, 1 - Math.exp(-dt * (p.state === 'thumb' || p.state === 'poked' ? 70 : fastPose ? 26 : an.speed > 0.8 && p.state === 'move' ? 30 : 15)));
    an.P.sq = sq; if (p.state === 'dunk') an.P.rot = rot;
    return ball;
  }
  player(s, p, q, dt, adt = dt) {
    const { g } = this, an = this.an[p.i], b = s.ball, has = b.owner === p.i, team = this.teams[p.team], ch = this.chars[p.i], ball = this.animate(s, p, adt);
    const [x, y, k] = this.proj(q.x, q.y, q.z);
    if (x < -k * 2 || x > this.W + k * 2) return;
    if (p.fire && Math.random() < dt * 50) this.flame(q, 0.5 + Math.random() * 1.4);
    if (p.boost && Math.random() < dt * 22) this.puff(q.x - p.face * 0.2, q.y, 1);
    if (p.state === 'dunk' && p.dk.far > 0.4) this.ghost(x, y, k, p, an, ch, team);
    const st = p.state, tt = st === 'thumb' ? p.t : -1, expr = st === 'poked' ? (has ? 'calm' : 'yell') : tt >= 0 ? 'happy' : st === 'bumped' || (st === 'stumble' && p.dur > 0.3) ? 'yell' : st === 'dip' || st === 'pivot' || st === 'shoulder' || st === 'fake' || (st === 'turn' && p.t > TURN.turn) || (p.mom > 0.35 && has) ? 'effort' : st === 'fallen' ? 'sad' : st === 'dunk' || st === 'hang' ? (st === 'hang' ? 'yell' : 'effort') : st === 'shove' || st === 'block' || st === 'steal' ? 'effort' : an.star || (an.cheer && p.moves?.plain) ? 'calm' : an.rant ? 'yell' : an.cheer ? 'happy' : an.sad ? 'sad' : p.boost && p.moves?.gait !== 'steady' ? 'effort' : 'calm';
    if (isMad(s, p) && p.mad - s.t > MAD.t - 0.8 && Math.random() < dt * 14) for (const d of [-1, 1]) this.parts.push({ puff: 1, x: q.x + d * 0.3, y: q.y - 0.05, z: q.z + 1.62 * ch.look.height, vx: d * (1.6 + Math.random()), vy: 0, vz: 0.9, g: 0, life: 0.45, t: 0, r: 0.09, col: '#ffffff' }); // lyhyt puhahdus korvista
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
    drawCharacter(g, ch, team, an.P, this.refl[p.i] = { poke, reach, expr: isMad(s, p) && (expr === 'calm' || expr === 'effort') ? 'mad' : expr, face: p.face, ball, drawBall: (bx, by) => { if (p.fire) this.fireGlow(bx, by); g.save(); g.translate(bx, by); g.rotate(an.time * 6 * (ball && ball.x ? 1 : 0)); g.drawImage(this.balls, -0.185, -0.185, 0.37, 0.37); g.restore(); } });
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
    const spin = B.spin || 0, dir = B.vx > 0 ? -1 : 1, sa = B.age * 30 * dir; // alakierre: pyörii lentosuuntaa vastaan
    if (spin && B.state === 'shot') this.swirl(sa, dir);
    this.trail = this.trail.filter((t) => t[3] > 0);
    g.save(); g.translate(x, y); g.scale(k, k); if (B.fire && B.state === 'shot') this.fireGlow(0, 0); g.rotate(spin ? sa : this.time * 7); g.drawImage(this.balls, -0.185, -0.185, 0.37, 0.37); g.restore();
    if (spin > 0.15) { // vauhtiviivat pallon ympärillä, kärki pyörimissuuntaan
      g.save(); g.translate(x, y); g.scale(k * dir, k); g.rotate(B.age * 13); g.lineCap = 'round'; g.globalAlpha = Math.min(1, spin);
      for (const [r, a, l, w] of [[0.27, 0, 1.25, 0.05], [0.27, TAU / 3, 1.25, 0.05], [0.27, TAU * 2 / 3, 1.25, 0.05], [0.37, 0.7, 0.9, 0.035], [0.37, 0.7 + Math.PI, 0.9, 0.035]]) for (const [c, e] of [[INK, 0.035], ['#fff', 0]]) { g.strokeStyle = c; for (let i = 0; i < 4; i++) { g.lineWidth = w * (0.4 + i * 0.2) + e; g.beginPath(); g.arc(0, 0, r, a + l * i / 4, a + l * (i + 1) / 4); g.stroke(); } }
      g.restore(); }
  }
  swirl(sa, dir) { // korkkiruuvi pallon perässä
    const { g } = this, T = this.trail; g.lineCap = 'round';
    for (const o of [0, Math.PI]) for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i]; if (a[3] <= 0 || b[3] <= 0) continue; const P = (t, j) => { const q = this.proj(t[0], t[1], t[2]); return [q[0], q[1] + Math.sin((T.length - j) * 0.8 + sa * 0.5 * dir + o) * 0.17 * q[2] * (0.4 + t[3] * 0.6)]; }, u = P(a, i - 1), v = P(b, i); g.strokeStyle = `rgba(255,225,74,${b[3] * 0.85})`; g.lineWidth = 1 + 3 * b[3]; g.beginPath(); g.moveTo(...u); g.lineTo(...v); g.stroke(); }
  }

  hoopBack(sd) {
    const { g } = this, bend = this.rim[sd], X = sd * C.boardX, wob = Math.sin(this.time * 45) * bend * 0.05;
    const base = this.proj(sd * 12.1, 4, 0), k = base[2];
    if (base[0] < -k * 4 || base[0] > this.W + k * 4) return;
    g.lineCap = g.lineJoin = 'round';
    const pipe = (pts, w, c) => { this.poly(pts); g.lineWidth = w * k + 4; g.strokeStyle = INK; g.stroke(); g.lineWidth = w * k; g.strokeStyle = c; g.stroke(); };
    for (const z of [2.75, 3.95]) pipe([[sd * HALL.x, 4, z], [sd * (C.boardX + 0.1), 4, 3.45 + wob]], 0.13, '#4a5254'); // seinäteline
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
      if (p.ring) { const r = p.ring * (1 - u * u) * k; g.globalAlpha = u * 0.85; g.strokeStyle = '#fff6e2'; g.lineWidth = p.w * k * (0.4 + u); g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; continue; }
      if (p.flame) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,${60 + 150 * u | 0},20,${u * 0.55})`; g.beginPath(); g.arc(x, y, p.r * k * (0.4 + u), 0, TAU); g.fill(); g.restore(); continue; }
      g.globalAlpha = p.puff ? u * 0.45 : 1; g.fillStyle = p.col; g.beginPath(); g.arc(x, y, p.r * k * (p.puff ? 1.7 - u : u), 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
  }

  /* ---------- tulostaulu ja huudot ---------- */
  // Muiden kentälle tulleiden nimet joukkueen väreissä, kuvan ulkopuolella olevan nimi reunassa. Nimet väistävät toisiaan, tulostaulua ja ohjattavan pelaajan nimeä.
  tags(s, pp, dt) {
    const { g, W, H } = this, u = Math.min(H / 390, W / 760), full = [[W / 2 - 180 * u, 0, W / 2 + 180 * u, 60 * u], [W - 84, 0, W, 66]]; if (this.fresh && this.taken) full.push(this.taken);
    this.news = this.news.filter((n) => (n.t += dt) < 2.4 && s.p[n.i].k === n.k); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const n of this.news) {
      if (this.fresh && n.i === s.ctrl) continue;
      const q = pp[n.i], T = this.teams[s.p[n.i].team], [x, y, k] = this.proj(q.x, q.y, q.z + 2.25 * this.chars[n.i].look.height + 0.12);
      const fs = Math.max(14, k * 0.26), h = fs * 1.36; g.font = `700 ${fs}px ${TEXT}`; const w = g.measureText(this.names[n.i]).width + fs * 0.9, nx = clamp(x, w / 2 + 6, W - w / 2 - 6), at = (v) => [nx - w / 2, v - h / 2, nx + w / 2, v + h / 2];
      const free = (v) => v > h / 2 + 4 && full.every((r) => { const b = at(v); return b[2] + 4 < r[0] || b[0] - 4 > r[2] || b[3] + 3 < r[1] || b[1] - 3 > r[3]; }), y0 = y - h * 0.6;
      let ny = null; for (const d of [0, 1, -1, 2, -2, 3, -3, 4, 5]) if (free(y0 + d * h * 0.55)) { ny = y0 + d * h * 0.55; break; } if (ny === null) continue;
      full.push(at(ny)); g.globalAlpha = clamp(Math.min(n.t / 0.12, (2.4 - n.t) / 0.25), 0, 1); g.fillStyle = T.ui; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(nx - w / 2, ny - h / 2, w, h, fs * 0.4); g.fill(); g.stroke(); g.fillStyle = T.uiInk; g.fillText(this.names[n.i], nx, ny + 1); g.globalAlpha = 1;
    }
  }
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
    // keskellä heittokello, alla voittoon tarvittavat pisteet
    const sc = Math.max(0, Math.ceil(s.shotClock)), low = sc <= 5 && s.phase === 'live';
    g.fillStyle = low ? '#d8232a' : INK; g.textAlign = 'center'; g.font = `400 ${21 * u}px ${DISPLAY}`; g.fillText(sc, cx, y + 15 * u);
    g.font = `700 ${13.5 * u}px ${TEXT}`; g.fillStyle = '#6b5545'; g.fillText(TUNE.winScore + ' voittaa', cx, y + 34 * u);
    this.shouts(dt, cx);
  }
  shouts(dt, cx, at = 0.3, size = 1) { // huudot
    const { g, W, H } = this, u = Math.min(H / 390, W / 760) * size; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const c of this.calls) {
      if (c.delay > 0) { c.delay -= dt; continue; } c.t += dt; if (c.t > c.dur) continue;
      const inn = Math.min(1, c.t / 0.13), out = Math.min(1, (c.dur - c.t) / 0.2), k = inn < 1 ? 2.2 - 1.2 * inn : 1 + 0.03 * Math.sin(c.t * 20) * (1 - c.t);
      let fs = 62 * u * c.size; g.font = `400 ${fs}px ${DISPLAY}`; let tw = g.measureText(c.txt).width; if (c.alt && tw > W * 1.1) { c.txt = c.alt; c.alt = null; tw = g.measureText(c.txt).width; } if (tw > W * 0.86) fs *= W * 0.86 / tw;
      g.save(); g.globalAlpha = Math.min(inn, out); g.translate(cx, H * (c.low ? 0.86 : at)); g.transform(k, -0.05 * k, -0.12 * k, k, 0, 0); g.font = `400 ${fs}px ${DISPLAY}`; g.textAlign = 'center';
      g.fillStyle = '#d8332a'; g.strokeStyle = INK; g.lineWidth = fs * 0.24; g.strokeText(c.txt, 0, fs * 0.06); g.fillText(c.txt, 0, fs * 0.07); g.fillStyle = c.col; g.fillText(c.txt, 0, 0); g.restore();
    }
    this.calls = this.calls.filter((c) => c.t < c.dur);
  }
}

// Takaseinä vasemmalta oikealle: avoin ovi eteiseen, puolapuut, sähkökaappi, kaksi ovea, verhot ja niiden välissä peilit
function makeWall(px) {
  const c = document.createElement('canvas'), w = 2 * HALL.x, h = HALL.h; c.width = Math.round(w * px); c.height = Math.round(h * px);
  const g = c.getContext('2d'); g.setTransform(px, 0, 0, px, HALL.x * px, h * px); g.lineJoin = g.lineCap = 'round';
  const R = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(x0, -z1, x1 - x0, z1 - z0); };
  const box = (x0, z0, x1, z1, col, lw = 0.05) => { R(x0, z0, x1, z1, col); g.lineWidth = lw; g.strokeStyle = INK; g.strokeRect(x0, -z1, x1 - x0, z1 - z0); };
  const L = (pts, col, lw) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, -z) : g.moveTo(x, -z))); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
  // maalattu tiiliseinä, alaosa tummempi
  R(-HALL.x, 0, HALL.x, h, '#cfc8b0'); R(-HALL.x, 0, HALL.x, 1.5, '#93aeaa'); R(-HALL.x, 1.5, HALL.x, 1.56, '#6d8784');
  g.lineWidth = 0.018; g.strokeStyle = 'rgba(70,58,36,.15)'; g.beginPath();
  for (let r = 0; r * 0.25 < h; r++) { const z = r * 0.25; g.moveTo(-HALL.x, -z); g.lineTo(HALL.x, -z); for (let x = -HALL.x + (r % 2) * 0.3; x < HALL.x; x += 0.6) { g.moveTo(x, -z); g.lineTo(x, -z - 0.25); } } g.stroke();
  R(-HALL.x, 0, HALL.x, 0.12, '#6b4b38');
  // yläikkunat ja kattopalkit näkyvät, kun kamera nousee pallon mukana
  for (let i = 0; i < 6; i++) { const x = -11.2 + i * 3.9; box(x, 4.7, x + 2.9, 5.9, '#a9cbd6', 0.08); R(x + 0.04, 4.74, x + 2.86, 5.1, '#c3dde3'); L([[x + 1.45, 4.7], [x + 1.45, 5.9]], INK, 0.05); }
  R(-HALL.x, 6.6, HALL.x, h, '#8a7357'); for (let i = 0; i < 9; i++) R(-12.2 + i * 3, 6.45, -11.8 + i * 3, h, '#5f4c38');
  const frame = (x0, x1) => box(x0 - 0.09, 0, x1 + 0.09, 2.2, '#e4dcc4', 0.045);
  // 1. avoin ovi eteiseen
  { const a = -12.0, b = -10.85; frame(a, b); R(a, 0, b, 2.1, '#f0d99c'); R(a, 0, b, 0.42, '#8f8776'); R(a, 0.42, b, 0.48, '#6b4b38');
    R(a + 0.1, 1.55, b, 1.64, '#8a5a34'); // naulakko ja takit
    [['#b8402f', 0.42], ['#2e5561', 0.68], ['#d79a3a', 0.93]].forEach(([col, d]) => { g.fillStyle = col; g.beginPath(); g.moveTo(a + d - 0.04, -1.56); g.lineTo(a + d - 0.13, -1.38); g.lineTo(a + d - 0.14, -0.86); g.lineTo(a + d + 0.12, -0.86); g.lineTo(a + d + 0.11, -1.38); g.lineTo(a + d + 0.04, -1.56); g.closePath(); g.fill(); g.lineWidth = 0.025; g.strokeStyle = INK; g.stroke(); });
    R(a + 0.32, 0.5, b, 0.57, '#a86f3e'); for (const d of [0.45, 0.62, 0.86, 1.02]) R(a + d, 0.24, a + d + 0.12, 0.31, INK); // penkki ja kengät
    const gr = g.createLinearGradient(0, -0.4, 0, 0); gr.addColorStop(0, 'rgba(255,230,160,0)'); gr.addColorStop(1, 'rgba(255,230,160,.6)'); g.fillStyle = gr; g.fillRect(a, -0.4, b - a, 0.4);
    g.beginPath(); g.moveTo(a, 0); g.lineTo(a, -2.1); g.lineTo(a + 0.3, -1.98); g.lineTo(a + 0.3, -0.13); g.closePath(); g.fillStyle = '#f4f3ee'; g.fill(); g.lineWidth = 0.04; g.strokeStyle = INK; g.stroke(); // ovilevy auki eteiseen päin
    g.fillStyle = '#6d7274'; g.beginPath(); g.arc(a + 0.24, -1.02, 0.035, 0, TAU); g.fill(); g.lineWidth = 0.05; g.strokeRect(a, -2.1, b - a, 2.1);
    box(a + 0.32, 2.38, a + 0.84, 2.62, '#1f8a4c', 0.035); L([[a + 0.44, 2.5], [a + 0.7, 2.5]], '#fff', 0.045); L([[a + 0.62, 2.57], [a + 0.7, 2.5], [a + 0.62, 2.43]], '#fff', 0.045); }
  // 2. viisi puolapuuta
  for (let i = 0; i < 5; i++) {
    const a = -10.35 + i * 0.96, b = a + 0.96; R(a, 0.05, b, 2.6, 'rgba(60,40,20,.16)');
    for (let j = 0; j < 14; j++) { const z = 0.2 + j * 0.172 + (j === 13 ? 0.06 : 0); L([[a, z], [b, z]], '#5d3818', 0.085); L([[a, z + 0.008], [b, z + 0.008]], '#e0a45c', 0.05); }
  }
  for (let i = 0; i < 6; i++) { const a = -10.35 + i * 0.96; box(a - 0.055, 0, a + 0.055, 2.66, '#c98842', 0.032); }
  // 3. sähkökaappi noin metrin korkeudella
  { const a = -5.05, b = -4.25; L([[a + 0.4, 1.95], [a + 0.4, 6.5]], '#8b8f8c', 0.07); box(a, 1.0, b, 1.95, '#a7adab', 0.05); g.lineWidth = 0.022; g.strokeStyle = '#5f6665'; g.strokeRect(a + 0.07, -1.88, b - a - 0.14, 0.81); R(b - 0.17, 1.38, b - 0.12, 1.56, INK);
    g.beginPath(); g.moveTo(a + 0.36, -1.76); g.lineTo(a + 0.55, -1.42); g.lineTo(a + 0.17, -1.42); g.closePath(); g.fillStyle = '#ffd21f'; g.fill(); g.lineWidth = 0.03; g.strokeStyle = INK; g.stroke(); L([[a + 0.385, 1.66], [a + 0.33, 1.56], [a + 0.395, 1.56], [a + 0.345, 1.46]], INK, 0.026);
    for (let i = 0; i < 3; i++) L([[a + 0.18, 1.15 + i * 0.06], [a + 0.54, 1.15 + i * 0.06]], '#5f6665', 0.02); }
  // 4. kaksi ovea ja kello
  for (const a of [-3.7, -2.25]) { const b = a + 1.02; frame(a, b); box(a, 0, b, 2.1, '#f4f3ee', 0.045); g.lineWidth = 0.022; g.strokeStyle = 'rgba(90,96,100,.3)'; for (const d of [0.26, 0.51, 0.76]) { g.beginPath(); g.moveTo(a + d, 0); g.lineTo(a + d, -2.1); g.stroke(); } R(a + 0.03, 0.03, b - 0.03, 0.26, '#c3c8ca'); box(b - 0.2, 0.93, b - 0.1, 1.15, '#d9d9d2', 0.02); L([[b - 0.15, 1.05], [b - 0.31, 1.05]], '#6d7274', 0.045); }
  g.fillStyle = '#fbf7ea'; g.beginPath(); g.arc(-2.47, -2.72, 0.26, 0, TAU); g.fill(); g.lineWidth = 0.055; g.strokeStyle = INK; g.stroke(); L([[-2.47, 2.72], [-2.36, 2.8]], INK, 0.04); L([[-2.47, 2.72], [-2.5, 2.9]], INK, 0.03);
  // 5. peilit: aukko kuvaan, päälle kiilto ja saumat
  for (const [a, b] of MIRROR) {
    g.clearRect(a - 0.4, -HALL.mirTop, b - a + 0.8, HALL.mirTop - HALL.mirBot); g.save(); g.beginPath(); g.rect(a - 0.4, -HALL.mirTop, b - a + 0.8, HALL.mirTop - HALL.mirBot); g.clip();
    g.fillStyle = 'rgba(255,255,255,.2)'; for (const [d, q] of [[0.5, 0.4], [1.1, 0.12], [2.9, 0.5]]) { g.beginPath(); g.moveTo(a + d, 0); g.lineTo(a + d + q, 0); g.lineTo(a + d + q + 0.9, -HALL.mirTop); g.lineTo(a + d + 0.9, -HALL.mirTop); g.fill(); } g.restore();
    for (let x = a - 0.1; x < b + 0.3; x += 1.45) L([[x, HALL.mirBot], [x, HALL.mirTop]], 'rgba(40,56,60,.55)', 0.025);
    g.lineWidth = 0.05; g.strokeStyle = '#4b5658'; g.strokeRect(a - 0.4, -HALL.mirTop, b - a + 0.8, HALL.mirTop - HALL.mirBot);
  }
  // 6. verhot kiskossa, vedetty osittain auki
  const drape = (a, b, seed) => {
    const n = Math.round((b - a) / 0.2), top = HALL.rail, d = (b - a) / n; g.beginPath(); g.moveTo(a, -top); g.lineTo(b, -top); g.quadraticCurveTo(b - 0.12, -1.3, b + 0.05, -0.06);
    for (let i = n; i > 0; i--) g.quadraticCurveTo(a + (i - 0.5) * d, 0.01 - 0.06 * ((i + seed) % 2), a + (i - 1) * d - 0.04, -0.06); g.quadraticCurveTo(a + 0.12, -1.3, a, -top); g.closePath();
    g.fillStyle = '#7c3b46'; g.fill(); g.save(); g.clip();
    for (let i = 0; i < n; i++) { const x = a + i * d, gr = g.createLinearGradient(x, 0, x + d, 0); gr.addColorStop(0, 'rgba(38,10,18,.55)'); gr.addColorStop(0.45, 'rgba(255,170,170,.2)'); gr.addColorStop(1, 'rgba(38,10,18,.2)'); g.fillStyle = gr; g.fillRect(x, -top, d, top); }
    g.restore(); g.lineWidth = 0.05; g.strokeStyle = INK; g.stroke();
  };
  drape(-0.55, MIRROR[0][0] + 0.1, 0); drape(MIRROR[0][1] - 0.1, MIRROR[1][0] + 0.1, 1); drape(MIRROR[1][1] - 0.1, 12.05, 0);
  L([[-0.75, HALL.rail + 0.03], [12.2, HALL.rail + 0.03]], INK, 0.12); L([[-0.75, HALL.rail + 0.035], [12.2, HALL.rail + 0.035]], '#b9bdb8', 0.065);
  return { c, px };
}
function makeBall() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); const r = 56;
  const gr = g.createRadialGradient(-18, -22, 6, 0, 0, r); gr.addColorStop(0, '#ffa04a'); gr.addColorStop(0.6, '#ec6f1f'); gr.addColorStop(1, '#b34609'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.moveTo(-40, -40); g.quadraticCurveTo(-8, 0, -40, 40); g.moveTo(40, -40); g.quadraticCurveTo(8, 0, 40, 40); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); return c;
}
