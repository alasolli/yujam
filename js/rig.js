// Hahmojen piirto. Hahmo on nivelnukke: asento (pose) on joukko lukuja, joita voi sekoittaa
// toisiinsa, ja ulkonäkö tulee characters.js:n parametreista. Yksikkö on metri, y alaspäin, jalat nollassa.
// Pää on erillinen kuva, joten sen tilalle voi myöhemmin vaihtaa piirretyn karikatyyrin (look.headImg).
import { BRAKE, BAG, FAKE, SHOULDER, HOOK_T, SCOOP_T, PIVOT, TURN, TENT } from './sim.js';
const INK = '#1b1310';
const TAU = Math.PI * 2;

export function shade(hex, k) { // k<0 tummempi, k>0 vaaleampi
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
  const f = (v) => Math.round(v + (t - v) * a);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function smooth(g, pts) { // pehmeä suljettu käyrä pisteiden kautta
  const n = pts.length; g.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    if (!i) g.moveTo(p1[0], p1[1]);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  g.closePath();
}
// Terävälatvainen suljettu muoto: joka toinen piste on suortuvan kärki
function spiky(g, p0, pts) {
  g.beginPath(); g.moveTo(...p0); let a = p0;
  for (const b of pts) { const dx = b[0] - a[0], dy = b[1] - a[1]; g.quadraticCurveTo((a[0] + b[0]) / 2 + dy * 0.12, (a[1] + b[1]) / 2 - dx * 0.12, b[0], b[1]); a = b; }
  g.closePath();
}
const ell = (g, x, y, rx, ry, r = 0, a = 0, b = TAU) => { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), r, a, b); };

/* ---------- pää ---------- */
const heads = new Map();
const HS = 384, HU = HS / 4.4; // kuvan koko ja pikseliä per päänsäde
export function headSprite(look, expr) {
  let m = heads.get(look); if (!m) heads.set(look, (m = {}));
  return m[expr] || (m[expr] = expr === 'protest' ? drawHead({ ...look, browTilt: 0.75, brow: look.brow * 1.6, furrow: 0.9 }, 'yell') // vihainen huuto, iho omanvärinen
    : expr === 'mad' ? drawHead({ ...look, browTilt: 0.4, brow: look.brow * 1.4, furrow: 0.6 }, 'effort') : drawHead(look, expr));
}
function drawHead(L, expr) {
  const c = document.createElement('canvas'); c.width = c.height = HS;
  const g = c.getContext('2d'); g.translate(HS / 2, HS / 2); g.scale(HU, HU);
  g.lineJoin = g.lineCap = 'round';
  const w = 0.88 * L.faceW, h = 1.02 * L.faceH, k = L.fine ? 0.08 : 0.17, lw = 0.075, V = L.hairVol;
  const skin = L.skin, dk = shade(skin, -0.24), lt = shade(skin, 0.18), hc = L.hairCol, hd = shade(hc, -0.35), hl = shade(hc, 0.2);
  const ink = (l = lw) => { g.lineWidth = l; g.strokeStyle = INK; g.stroke(); };
  const chinY = h * (0.98 + L.chin * 0.45), ck = 1 + L.cheeks * 0.12;
  const q = L.chinW; // kulmikas leuka: leukakulmat alemmas ja kärki leveäksi
  const face = [[0.02, -h * 1.06], [w * 0.7, -h * 0.88], [w, -h * 0.25], [w * 0.97 * ck, h * 0.22], [w * (L.jaw + 0.08), h * (0.7 + 0.03 * q)], [w * (0.36 + 0.2 * q) + 0.08, chinY], [-w * (0.16 + 0.26 * q) + 0.08, chinY], [-w * (L.jaw - 0.02), h * (0.72 + 0.03 * q)], [-w * 0.98 * ck, h * 0.2], [-w, -h * 0.25], [-w * 0.7, -h * 0.88]];

  // takahiukset
  g.fillStyle = hc;
  if (L.hair === 'afro') { smooth(g, [...Array(14)].map((_, i) => { const a = i / 14 * TAU, r = (1.38 + (i % 2) * 0.09) * V; return [Math.cos(a) * r * 0.98 - 0.08, Math.sin(a) * r * 0.92 - 0.42]; })); g.fill(); ink(); }
  if (L.hair === 'long') { smooth(g, [[-0.1, -h * 1.3], [w * 1.05, -h * 0.7], [w * 0.95, h * 0.4], [0, h * 0.7], [-w * 1.0, h * 1.35], [-w * 1.55, h * 1.15], [-w * 1.4, h * 0.2], [-w * 1.25, -h * 0.7]]); g.fill(); ink(); }
  if (L.hair === 'bun') { ell(g, -w * 0.75, -h * 1.12, 0.46 * V, 0.42 * V); g.fill(); ink(); }

  if (L.hair === 'messy') { // takatukka: epätasaiset latvat korvien alla
    const F = L.fringe; spiky(g, [-w * 0.3, -h * 1.05], [[-w * 1.3 * V, -h * 0.72], [-w * 1.17, -h * 0.5], [-w * 1.42 * V, -h * 0.12], [-w * 1.2, h * 0.02], [-w * 1.4 * V, h * 0.34], [-w * 1.14, h * 0.36], [-w * 1.2, h * 0.64], [-w * 0.98, h * 0.5], [-w * 0.86, h * 0.72], [-w * 0.6, h * 0.3], [w * 0.7, h * 0.2], [w * 0.98, h * 0.5], [w * 1.04, h * 0.3], [w * 1.22 * V, h * 0.4], [w * 1.14, h * 0.05], [w * 1.34 * V, h * 0.02], [w * 1.1, -h * 0.3], [w * 1.1 * V, -h * 0.5]]); g.fillStyle = shade(hc, -0.2); g.fill(); ink(); }

  const curls = L.hair === 'curly' ? curlSet(L, w, h) : null; // kiharat: takarivi ensin, etureuna kasvojen päälle
  if (curls) { g.beginPath(); for (const [x, y, r] of curls.back) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } ink(0.15); g.fill(); }
  // korva
  g.fillStyle = skin; ell(g, -w * 0.98, h * 0.08, 0.2 * L.ears, 0.27 * L.ears, -0.15); g.fill(); ink();
  g.strokeStyle = dk; g.lineWidth = 0.05; ell(g, -w * 0.98, h * 0.08, 0.09 * L.ears, 0.15 * L.ears, -0.15, 1, 5); g.stroke();
  if (L.ears > 1.2) { g.fillStyle = skin; ell(g, w * 1.0, h * 0.05, 0.12 * L.ears, 0.22 * L.ears, 0.15); g.fill(); ink(); }

  // kasvot ja varjostus
  g.fillStyle = skin; smooth(g, face); g.fill();
  g.save(); smooth(g, face); g.clip();
  g.fillStyle = dk; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(-2, -2); g.lineTo(-w * 0.62, -2);
  g.quadraticCurveTo(-w * 0.86, h * 0.1, -w * 0.45, h * 0.72); g.quadraticCurveTo(0, chinY * 0.98, w * 0.9, chinY * 0.86); g.lineTo(2, 2); g.lineTo(-2, 2); g.fill();
  g.globalAlpha = 0.5; g.fillStyle = lt; ell(g, w * 0.32, -h * 0.55, w * 0.42, h * 0.22, 0.15); g.fill();
  g.globalAlpha = L.rosy ? 0 : 0.22; g.fillStyle = '#d8432a'; ell(g, w * 0.68, h * 0.36, 0.2, 0.14); g.fill(); ell(g, -w * 0.38, h * 0.38, 0.22, 0.14); g.fill();
  g.globalAlpha = 1;
  if (L.rosy) for (const [x, y, r] of [[w * 0.64, h * 0.33, 0.36], [-w * 0.42, h * 0.35, 0.38]]) { const q2 = g.createRadialGradient(x, y, 0, x, y, r); q2.addColorStop(0, `rgba(222,74,52,${0.5 * L.rosy})`); q2.addColorStop(1, 'rgba(222,74,52,0)'); g.fillStyle = q2; g.fillRect(x - r, y - r, r * 2, r * 2); } // pehmeä puna
  if (L.freckles) { g.fillStyle = shade(skin, -0.35); for (const [x, y] of [[-0.42, 0.24], [-0.3, 0.32], [-0.5, 0.36], [0.62, 0.24], [0.72, 0.32], [0.55, 0.36]]) { ell(g, x, y * h, 0.03, 0.03); g.fill(); } }

  if (L.hair === 'bald' && L.lines) { g.fillStyle = '#6f6a66'; g.globalAlpha = 0.22; g.beginPath(); g.moveTo(-w * 1.1, h * 0.1); g.lineTo(-w * 0.72, h * 0.1); g.quadraticCurveTo(-w * 0.7, -h * 0.45, -w * 0.88, -h * 0.75); g.lineTo(-w * 1.3, -h * 0.5); g.fill(); // ajeltu sivu
    g.globalAlpha = 0.6; g.fillStyle = '#fff'; ell(g, w * 0.12, -h * 0.84, w * 0.2, h * 0.055, -0.12); g.fill(); g.globalAlpha = 1; }
  // parta kasvojen sisällä
  const bc = L.beardCol || hc;
  if (L.beard === 'stubble' || L.beard === 'full') {
    g.fillStyle = bc; g.globalAlpha = L.beard === 'full' ? 1 : L.beardA;
    g.beginPath(); g.moveTo(-w * 1.1, h * 0.05); g.lineTo(-w * 0.8, h * 0.12); g.quadraticCurveTo(-w * 0.6, h * 0.5, -0.12, h * 0.43);
    g.quadraticCurveTo(k + 0.1, h * 0.34, 0.55, h * 0.43); g.quadraticCurveTo(w * 0.9, h * 0.45, w * 0.93, h * 0.12); g.lineTo(2, 0.1); g.lineTo(2, 2); g.lineTo(-2, 2); g.lineTo(-2, 0); g.fill(); g.globalAlpha = 1;
  }
  if (L.beard === 'chin') { // vaalea leukaparta ja ohuet viikset
    const cx = k - 0.02, m0 = h * 0.63; g.fillStyle = bc; g.globalAlpha = L.beardA;
    smooth(g, [[cx - 0.3, m0 + 0.13], [cx, m0 + 0.19], [cx + 0.3, m0 + 0.12], [cx + 0.38, chinY], [cx, chinY + 0.2], [cx - 0.4, chinY]]); g.fill();
    g.globalAlpha = L.beardA * 0.5; smooth(g, [[cx - 0.36, m0 - 0.0], [cx - 0.2, m0 - 0.16], [cx + 0.06, m0 - 0.19], [cx + 0.3, m0 - 0.16], [cx + 0.42, m0 - 0.01], [cx + 0.05, m0 - 0.08]]); g.fill();
    g.globalAlpha = 0.8; g.lineWidth = 0.022; for (const [c2, o] of [[shade(bc, -0.35), 0], [shade(bc, 0.35), 0.035]]) { g.strokeStyle = c2; g.beginPath(); for (let r = 0; r < 2; r++) for (let i = -3; i <= 3; i++) { const x = cx + i * 0.08 + o + r * 0.04, y = m0 + 0.24 + r * 0.1; g.moveTo(x, y); g.lineTo(x - 0.01, y + 0.07); } g.stroke(); }
    g.globalAlpha = 1;
  }
  if (L.beard === 'circle') { // lyhyt harmahtava ympärysparta: viikset, suupielet ja leuka
    const cx = k - 0.01, m0 = h * 0.63, W1 = 0.5;
    g.fillStyle = bc; g.globalAlpha = L.beardA; g.beginPath(); g.moveTo(cx - W1 * 0.55, m0 - 0.2); g.quadraticCurveTo(cx, m0 - 0.27, cx + W1 * 0.6, m0 - 0.2);
    g.quadraticCurveTo(cx + W1 * 1.1, m0 - 0.1, cx + W1 * 1.02, m0 + 0.18); g.lineTo(cx + W1 * 0.98, 2); g.lineTo(cx - W1 * 1.05, 2); g.lineTo(cx - W1 * 1.05, m0 + 0.18); g.quadraticCurveTo(cx - W1 * 1.1, m0 - 0.1, cx - W1 * 0.55, m0 - 0.2); g.fill();
    g.lineWidth = 0.024; for (const [c2, o] of [[shade(bc, 0.45), 0], [shade(bc, -0.35), 0.035]]) { g.strokeStyle = c2; g.beginPath(); for (let r = 0; r < 3; r++) for (let i = -5; i <= 5; i++) { const x = cx + i * 0.082 + o + (r % 2) * 0.04, y = m0 + 0.2 + r * 0.11 + o; g.moveTo(x, y); g.lineTo(x - 0.012, y + 0.06); } for (let i = -4; i <= 4; i++) { const x = cx + i * 0.09 + o; g.moveTo(x, m0 - 0.19 + Math.abs(i) * 0.012); g.lineTo(x + i * 0.006, m0 - 0.13 + Math.abs(i) * 0.012); } g.stroke(); }
    g.globalAlpha = 1;
  }
  if (L.beard === 'scruff') { // lyhyt punertava parta: poskilla harva ja läpikuultava, viiksissä ja leuassa tiheä (beardA = tiheys, beardL = kuinka ylös poskille)
    const cx = k + 0.02, m0 = h * 0.63, u = 0.14 * (L.beardL - 0.5), A9 = L.beardA; g.fillStyle = bc;
    for (const [o, a] of [[0, 0.5], [0.07, 0.55]]) { g.globalAlpha = A9 * a; g.beginPath(); g.moveTo(-w * 1.2, h * (0.08 + o)); g.lineTo(-w * (0.9 - o * 0.4), h * (0.1 + o)); g.quadraticCurveTo(-w * 0.84, h * (0.5 + o - u), -w * 0.56, h * (0.62 + o - u)); g.quadraticCurveTo(cx - 0.52, h * (0.66 + o * 0.6 - u), cx - 0.45, m0 - 0.02); g.quadraticCurveTo(cx - 0.4, m0 - 0.17, cx - 0.12, m0 - 0.215); g.lineTo(cx, m0 - 0.185); g.lineTo(cx + 0.12, m0 - 0.215); g.quadraticCurveTo(cx + 0.4, m0 - 0.17, cx + 0.45, m0 - 0.02); g.quadraticCurveTo(cx + 0.52, h * (0.66 + o * 0.6 - u), w * 0.72, h * (0.6 + o - u)); g.quadraticCurveTo(w * 0.94, h * (0.46 + o - u), w * 0.93, h * (0.08 + o)); g.lineTo(2, 0); g.lineTo(2, 2); g.lineTo(-2, 2); g.fill(); }
    g.globalAlpha = A9 * 0.55; smooth(g, [[cx - 0.42, m0 + 0.2], [cx - 0.2, m0 + 0.24], [cx, m0 + 0.17], [cx + 0.2, m0 + 0.24], [cx + 0.42, m0 + 0.18], [cx + 0.48, chinY], [cx, chinY + 0.3], [cx - 0.48, chinY]]); g.fill();
    g.lineWidth = 0.024; for (const [c2, a, o] of [[shade(bc, -0.42), 0.6, 0], [shade(bc, 0.38), 0.65, 0.04]]) { g.strokeStyle = c2; g.globalAlpha = a * Math.min(1, A9 * 1.3); g.beginPath();
      for (let r = 0; r < 7; r++) for (let i = -8; i <= 8; i++) { const x = cx + i * 0.09 + (r % 2) * 0.045 + o, y = m0 + 0.06 + r * 0.082 + o; if (Math.abs(x - cx) < 0.42 && y < m0 + 0.19) continue; g.moveTo(x, y); g.lineTo(x - (x - cx) * 0.05, y + 0.055); }
      for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { g.moveTo(cx + s * i * 0.062 + o * 0.5, m0 - 0.195 + i * 0.012); g.lineTo(cx + s * (i * 0.074 + 0.015) + o * 0.5, m0 - 0.115 + i * 0.012); } g.stroke(); }
    g.globalAlpha = 1;
  }
  if (L.beard === 'trim') { // siisti lyhyt parta: pulisongeista leukaa pitkin viiksiin, harmaata leuassa
    const cx = k + 0.02, m0 = h * 0.63; g.fillStyle = bc; g.globalAlpha = L.beardA;
    g.beginPath(); g.moveTo(-w * 1.2, -h * 0.02); g.lineTo(-w * 0.86, h * 0.02); g.quadraticCurveTo(-w * 0.8, h * 0.42, -w * 0.56, h * 0.6); g.quadraticCurveTo(cx - 0.5, h * 0.7, cx - 0.43, m0 + 0.02);
    g.quadraticCurveTo(cx - 0.4, m0 - 0.15, cx - 0.12, m0 - 0.2); g.lineTo(cx, m0 - 0.17); g.lineTo(cx + 0.12, m0 - 0.2); g.quadraticCurveTo(cx + 0.4, m0 - 0.15, cx + 0.43, m0 + 0.02);
    g.quadraticCurveTo(cx + 0.5, h * 0.7, w * 0.74, h * 0.58); g.quadraticCurveTo(w * 0.9, h * 0.4, w * 0.9, h * 0.02); g.lineTo(2, -h * 0.02); g.lineTo(2, 2); g.lineTo(-2, 2); g.fill();
    g.globalAlpha = 0.72; g.fillStyle = skin; for (const s of [-1, 1]) { ell(g, cx + s * 0.22, m0 + 0.17, 0.1, 0.055, -s * 0.5); g.fill(); } // paljas kohta alahuulen vieressä
    g.lineWidth = 0.024; const hair = (c2, a, n, o) => { g.strokeStyle = c2; g.globalAlpha = a; g.beginPath(); for (let r = 0; r < 4; r++) for (let i = -n; i <= n; i++) { const x = cx + i * 0.085 + (r % 2) * 0.04 + o, y = m0 + 0.24 + r * 0.085 - Math.abs(i) * 0.012; g.moveTo(x, y); g.lineTo(x + i * 0.006, y + 0.065); } g.stroke(); };
    hair(shade(bc, -0.4), 0.7, 8, 0.03); if (L.gray) hair('#d9d2c6', Math.min(1, L.gray * 1.3), 3, 0);
    g.globalAlpha = 1;
  }
  if (L.shaved) { // ajeltu pää: tukan varjo sivuilla, paljas korkea otsa ja kiilto
    g.fillStyle = hc; for (const [o, y] of [[L.shaved * 0.3, 0], [L.shaved * 0.26, 0.09]]) { g.globalAlpha = o; g.beginPath(); g.moveTo(-w * 1.3, h * 0.12); g.lineTo(-w * (0.8 + y), h * 0.12); g.quadraticCurveTo(-w * (0.66 + y), -h * 0.3, -w * (0.72 + y), -h * 0.62); g.quadraticCurveTo(-w * 0.5, -h * (0.98 + y), w * 0.1, -h * (1.0 + y * 0.6)); g.lineTo(w * 0.1, -h * 1.4); g.lineTo(-w * 1.3, -h * 1.4); g.fill(); g.beginPath(); g.moveTo(w * 1.3, h * 0.05); g.lineTo(w * (0.92 + y), h * 0.05); g.quadraticCurveTo(w * (0.86 + y), -h * 0.4, w * (0.8 + y), -h * 0.66); g.lineTo(w * 1.3, -h * 0.9); g.fill(); }
    g.globalAlpha = 0.55; g.fillStyle = '#fff'; ell(g, w * 0.26, -h * 0.8, w * 0.22, h * 0.06, 0.16); g.fill(); g.globalAlpha = 1; }
  if (L.cleft) { g.strokeStyle = shade(skin, -0.42); g.lineWidth = 0.04; g.beginPath(); g.moveTo(k + 0.02, chinY - 0.19); g.quadraticCurveTo(k + 0.045, chinY - 0.12, k + 0.02, chinY - 0.05); g.stroke(); }
  g.restore();
  smooth(g, face); ink(0.085);

  if (L.beard === 'boxed') { // tuuhea muotoiltu parta: ohut pulisonki, terävä poskiraja, viikset ja leuan alle ulottuva pituus
    const cx = k + 0.03, m0 = h * 0.63, E = chinY + 0.1 + 0.42 * L.beardL, sd = 0.1 * L.beardL;
    const outer = [[-w * 1.0, h * 0.02], [-w * 1.03, h * 0.34], [-w * (L.jaw + 0.1 + sd), h * 0.74], [-w * 0.42, E - 0.12], [cx, E], [w * 0.56, E - 0.13], [w * (L.jaw + 0.14 + sd), h * 0.72], [w * 1.01, h * 0.34], [w * 0.99, h * 0.0]];
    const edge = () => { g.moveTo(...outer[0]); for (let i = 0; i < outer.length - 1; i++) { const a = outer[i - 1] || outer[i], b = outer[i], c = outer[i + 1], d = outer[i + 2] || c; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } };
    const shape = () => { g.beginPath(); edge(); g.lineTo(w * 0.92, h * 0.02); g.quadraticCurveTo(w * 0.86, h * 0.42, w * 0.66, h * 0.5); g.quadraticCurveTo(cx + 0.36, h * 0.5, cx + 0.27, m0 - 0.17); g.quadraticCurveTo(cx + 0.12, m0 - 0.24, cx, m0 - 0.185); g.quadraticCurveTo(cx - 0.12, m0 - 0.24, cx - 0.28, m0 - 0.17); g.quadraticCurveTo(cx - 0.4, h * 0.52, -w * 0.5, h * 0.5); g.quadraticCurveTo(-w * 0.8, h * 0.4, -w * 0.84, h * 0.04); g.closePath(); };
    g.fillStyle = bc; shape(); g.fill(); g.save(); shape(); g.clip();
    g.globalAlpha = 0.45; g.fillStyle = shade(bc, -0.4); g.beginPath(); g.moveTo(-2, -1); g.lineTo(-w * 0.86, -1); g.quadraticCurveTo(-w * 0.78, h * 0.6, -w * 0.2, E - 0.1); g.quadraticCurveTo(cx, E - 0.02, w * 0.9, E - 0.22); g.lineTo(2, 3); g.lineTo(-2, 3); g.fill(); g.globalAlpha = 1;
    g.lineWidth = 0.028; for (const [c2, a, o] of [[shade(bc, -0.4), 0.8, 0], [shade(bc, 0.28), 0.75, 0.045]]) { g.strokeStyle = c2; g.globalAlpha = a; g.beginPath(); // karvat suuntautuvat leukaa kohti
      for (let r = 0; r < 12; r++) for (let i = -8; i <= 8; i++) { const x = cx + i * 0.108 + (r % 2) * 0.054 + o, y = h * 0.2 + r * 0.115 + o; if (Math.abs(x - cx) < 0.34 && y > m0 - 0.14 && y < m0 + 0.14) continue; g.moveTo(x, y); g.lineTo(x - (x - cx) * 0.07, y + 0.085); }
      for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { g.moveTo(cx + s * i * 0.06 + o * 0.5, m0 - 0.19); g.lineTo(cx + s * (i * 0.075 + 0.02) + o * 0.5, m0 - 0.1); } g.stroke(); }
    g.restore(); g.beginPath(); edge(); ink(0.08);
    if (expr === 'calm' || expr === 'sad') { g.fillStyle = shade(bc, -0.35); g.globalAlpha = 0.6; ell(g, cx, m0 + 0.17, 0.13, 0.035); g.fill(); g.globalAlpha = 1; }
  }
  if (L.beard === 'anchor') { // viikset ja tuuhea leukaparta: posket paljaina, parta leviää leukaluuta pitkin (beardL = pituus, beardW = leveys)
    const cx = k + 0.03, m0 = h * 0.63, E = chinY + 0.06 + 0.4 * L.beardL, q3 = L.beardW, tac = L.tacheCol || shade(bc, 0.16);
    const chin = [[cx - 0.4, m0 - 0.06], [cx - 0.5 * q3, m0 + 0.12], [-w * 0.72 * q3, h * 0.72], [-w * 0.7 * q3, h * 0.9], [-w * 0.34, E - 0.06], [cx, E], [w * 0.5, E - 0.07], [w * 0.8 * q3, h * 0.88], [w * 0.82 * q3, h * 0.7], [cx + 0.5 * q3, m0 + 0.12], [cx + 0.39, m0 - 0.06], [cx + 0.27, m0 + 0.1], [cx + 0.17, m0 + 0.21], [cx, m0 + 0.17], [cx - 0.17, m0 + 0.21], [cx - 0.28, m0 + 0.1]];
    const strands = (n, y0, rows, f) => { g.lineWidth = 0.026; for (const [c2, a, o] of [[shade(bc, -0.42), 0.75, 0], [shade(bc, 0.3), 0.7, 0.042]]) { g.strokeStyle = c2; g.globalAlpha = a; g.beginPath(); for (let r = 0; r < rows; r++) for (let i = -n; i <= n; i++) { const x = cx + i * 0.1 + (r % 2) * 0.05 + o, y = y0 + r * 0.1 + o; g.moveTo(x, y); g.lineTo(x - (x - cx) * f, y + 0.08); } g.stroke(); } g.globalAlpha = 1; };
    g.fillStyle = bc; smooth(g, chin); g.globalAlpha = L.beardA; g.fill(); g.globalAlpha = 1; g.save(); g.clip(); strands(8, m0, 9, 0.08); g.restore();
    g.beginPath(); g.moveTo(-w * 0.7 * q3, h * 0.9); g.bezierCurveTo(-w * 0.5, E - 0.1, -w * 0.2, E, cx, E); g.bezierCurveTo(w * 0.3, E, w * 0.68 * q3, E - 0.12, w * 0.8 * q3, h * 0.88); ink(0.07);
    const tash = () => { g.beginPath(); g.moveTo(cx, m0 - 0.17); g.quadraticCurveTo(cx + 0.14, m0 - 0.24, cx + 0.3, m0 - 0.15); g.quadraticCurveTo(cx + 0.46, m0 - 0.06, cx + 0.44, m0 + 0.12); g.quadraticCurveTo(cx + 0.34, m0 - 0.03, cx, m0 - 0.05); g.quadraticCurveTo(cx - 0.34, m0 - 0.03, cx - 0.46, m0 + 0.12); g.quadraticCurveTo(cx - 0.48, m0 - 0.06, cx - 0.31, m0 - 0.15); g.quadraticCurveTo(cx - 0.14, m0 - 0.24, cx, m0 - 0.17); g.closePath(); };
    g.fillStyle = tac; g.globalAlpha = Math.min(1, L.beardA + 0.05); tash(); g.fill(); g.globalAlpha = 1; g.save(); g.clip(); g.lineWidth = 0.024; for (const [c2, o] of [[shade(tac, -0.35), 0], [shade(tac, 0.3), 0.035]]) { g.strokeStyle = c2; g.beginPath(); for (let i = -6; i <= 6; i++) { const x = cx + i * 0.07 + o; g.moveTo(x, m0 - 0.22); g.lineTo(x + i * 0.014, m0 + 0.02 + Math.abs(i) * 0.01); } g.stroke(); } g.restore();
  }
  // suu
  const mx = k + 0.03, my = h * 0.63, mw = 0.36 * L.mouth;
  if (L.beard === 'goatee') { g.fillStyle = bc; smooth(g, [[mx - mw * 1.15, my - 0.17], [mx, my - 0.24], [mx + mw * 1.1, my - 0.17], [mx + mw * 1.0, my + 0.28], [mx, chinY + 0.12], [mx - mw * 1.0, my + 0.28]]); g.fill(); }
  const lip = shade(skin, -0.32);
  if (L.furrow) { // syvät otsarypyt ja kulmien väli
    g.strokeStyle = shade(skin, -0.3); g.lineWidth = 0.032; g.globalAlpha = Math.min(1, L.furrow); g.beginPath();
    for (const [y, r, o] of [[0.44, 0.52, 0], [0.54, 0.58, 0.02], [0.64, 0.46, -0.03]]) { g.moveTo(k + o - r, -h * (y - 0.03)); g.bezierCurveTo(k - r * 0.6, -h * (y + 0.05), k - r * 0.25, -h * (y + 0.035), k + o, -h * y); g.bezierCurveTo(k + r * 0.3, -h * (y + 0.04), k + r * 0.65, -h * (y + 0.045), k + o + r, -h * (y - 0.02)); }
    g.moveTo(k - 0.06, -h * 0.26); g.lineTo(k - 0.04, -h * 0.35); g.moveTo(k + 0.1, -h * 0.26); g.lineTo(k + 0.08, -h * 0.34); g.stroke(); g.globalAlpha = 1;
  }
  if (expr === 'happy' || expr === 'yell') {
    const o = expr === 'yell' ? 0.36 : 0.27;
    const lipsPath = () => { g.beginPath(); g.moveTo(mx - mw, my - 0.08); g.quadraticCurveTo(mx, my + (expr === 'yell' ? -0.12 : 0.04), mx + mw, my - 0.1); g.quadraticCurveTo(mx + mw * 0.8, my + o, mx, my + o); g.quadraticCurveTo(mx - mw * 0.8, my + o, mx - mw, my - 0.08); g.closePath(); };
    g.fillStyle = '#5a1216'; lipsPath(); g.fill();
    g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(mx - 1, my - 0.2, 2, 0.26); g.fillStyle = '#d4524f'; ell(g, mx, my + o, 0.18, 0.1); g.fill(); g.restore(); lipsPath(); ink(0.06);
  } else if (expr === 'effort') {
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(mx - mw * 0.85, my - 0.09, mw * 1.7, 0.21, 0.08); g.fill(); ink(0.055);
    g.lineWidth = 0.025; g.beginPath(); g.moveTo(mx - mw * 0.8, my + 0.015); g.lineTo(mx + mw * 0.8, my + 0.015); for (const q of [-0.4, 0, 0.4]) { g.moveTo(mx + q * mw, my - 0.08); g.lineTo(mx + q * mw, my + 0.11); } g.stroke();
  } else if (L.smirk === 4 && expr === 'calm') { // omahyväinen: huulet tiukasti yhdessä, suupielet alas, leuka rypyssä
    g.fillStyle = shade(skin, 0.14); ell(g, mx, my + 0.1, mw * 0.62, 0.06); g.fill();
    g.strokeStyle = shade(skin, -0.24); g.lineWidth = 0.035; g.beginPath(); g.moveTo(mx - mw * 0.55, my + 0.17); g.quadraticCurveTo(mx, my + 0.12, mx + mw * 0.55, my + 0.17); g.moveTo(mx - mw * 0.45, my + 0.29); g.quadraticCurveTo(mx, my + 0.2, mx + mw * 0.45, my + 0.29);
    g.moveTo(mx - 0.4, my - 0.09); g.quadraticCurveTo(mx - 0.47, my + 0.02, mx - 0.41, my + 0.15); g.moveTo(mx + 0.37, my - 0.1); g.quadraticCurveTo(mx + 0.43, my, mx + 0.37, my + 0.13); g.stroke();
    g.beginPath(); g.moveTo(mx - mw * 1.08, my + 0.065); g.bezierCurveTo(mx - mw * 0.85, my - 0.005, mx - mw * 0.4, my + 0.01, mx, my + 0.015); g.bezierCurveTo(mx + mw * 0.4, my + 0.005, mx + mw * 0.85, my - 0.02, mx + mw * 1.08, my + 0.03); ink(0.055);
  } else if (L.fine && expr === 'calm') { // tarkemmin piirretyt suljetut huulet
    const c = L.smirk === 1 ? [0.05, -0.07] : L.smirk === 3 ? [0.035, 0.03] : [-0.05, -0.07], lc = shade(skin, -0.2), ld = 0.12 * (0.7 + L.lips);
    g.fillStyle = '#c9776a'; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(mx - mw, my + c[0]); g.quadraticCurveTo(mx - mw * 0.3, my - 0.07, mx - 0.03, my - 0.035); g.quadraticCurveTo(mx + mw * 0.3, my - 0.075, mx + mw, my + c[1]); g.quadraticCurveTo(mx + mw * 0.4, my + ld, mx, my + ld * 0.96); g.quadraticCurveTo(mx - mw * 0.5, my + ld, mx - mw, my + c[0]); g.fill(); g.globalAlpha = 1;
    g.beginPath(); g.moveTo(mx - mw * 1.06, my + c[0] - 0.01); g.quadraticCurveTo(mx - mw * 0.4, my + 0.045, mx, my + 0.02); g.quadraticCurveTo(mx + mw * 0.4, my + 0.045, mx + mw * 1.06, my + c[1] - 0.01); ink(0.045);
    g.strokeStyle = L.beard === 'boxed' ? shade(bc, -0.4) : lc; g.lineWidth = 0.035; g.beginPath(); g.moveTo(mx - mw * 1.12, my + c[0] - 0.06); g.quadraticCurveTo(mx - mw * 1.24, my + c[0], mx - mw * 1.12, my + c[0] + 0.06); g.moveTo(mx + mw * 1.12, my + c[1] - 0.06); g.quadraticCurveTo(mx + mw * 1.24, my + c[1], mx + mw * 1.12, my + c[1] + 0.06); g.stroke();
  } else if (L.smirk === 2 && expr === 'calm') { // lempeä suljettu hymy
    g.strokeStyle = shade(skin, -0.2); g.lineWidth = 0.08; g.beginPath(); g.moveTo(mx - mw * 0.5, my + 0.1); g.quadraticCurveTo(mx, my + 0.17, mx + mw * 0.5, my + 0.09); g.stroke();
    g.beginPath(); g.moveTo(mx - mw * 0.95, my - 0.05); g.quadraticCurveTo(mx - mw * 0.5, my + 0.05, mx, my + 0.04); g.quadraticCurveTo(mx + mw * 0.5, my + 0.05, mx + mw * 0.95, my - 0.07); ink(0.055);
    g.strokeStyle = lip; g.lineWidth = 0.03; g.beginPath(); g.moveTo(mx - mw * 1.0, my - 0.12); g.quadraticCurveTo(mx - mw * 1.15, my - 0.05, mx - mw * 1.02, my + 0.03); g.moveTo(mx + mw * 1.0, my - 0.14); g.quadraticCurveTo(mx + mw * 1.15, my - 0.07, mx + mw * 1.02, my + 0.01); g.stroke();
  } else if (L.smirk && expr === 'calm') { // vino hymy
    g.beginPath(); g.moveTo(mx - mw * 0.85, my + 0.05); g.quadraticCurveTo(mx + 0.02, my + 0.06, mx + mw * 0.95, my - 0.08); ink(0.06);
    g.strokeStyle = lip; g.lineWidth = 0.035; g.beginPath(); g.moveTo(mx + mw * 0.98, my - 0.2); g.quadraticCurveTo(mx + mw * 1.2, my - 0.1, mx + mw * 1.08, my + 0.02); g.moveTo(mx - mw * 0.35, my + 0.17); g.quadraticCurveTo(mx, my + 0.21, mx + mw * 0.4, my + 0.14); g.stroke();
  } else {
    const b = expr === 'sad' ? -0.16 : 0.07;
    g.strokeStyle = lip; g.lineWidth = 0.07 + 0.09 * L.lips; g.beginPath(); g.moveTo(mx - mw * 0.6, my + 0.06 - b * 0.2); g.quadraticCurveTo(mx, my + 0.06 + b, mx + mw * 0.6, my + 0.05 - b * 0.2); g.stroke();
    g.beginPath(); g.moveTo(mx - mw * 0.85, my - b * 0.5); g.quadraticCurveTo(mx, my + b, mx + mw * 0.85, my - b * 0.6); ink(0.06);
  }
  if (L.beard === 'moustache') { g.fillStyle = bc; g.beginPath(); g.moveTo(mx, my - 0.24); g.bezierCurveTo(mx + 0.3, my - 0.34, mx + 0.5, my - 0.1, mx + 0.62, my + 0.06); g.bezierCurveTo(mx + 0.3, my + 0.06, mx + 0.1, my - 0.02, mx, my - 0.08); g.bezierCurveTo(mx - 0.1, my - 0.02, mx - 0.35, my + 0.06, mx - 0.64, my + 0.07); g.bezierCurveTo(mx - 0.5, my - 0.1, mx - 0.3, my - 0.34, mx, my - 0.24); g.fill(); ink(0.05); }

  if (L.lines) { // otsarypyt, silmäkulmat ja hymyuurteet
    g.strokeStyle = shade(skin, -0.38); g.lineWidth = 0.035; g.beginPath();
    for (const [y, r] of [[-0.6, 0.42], [-0.69, 0.34]]) { g.moveTo(k - r, h * y); g.quadraticCurveTo(k, h * (y - 0.045), k + r * 0.95, h * y); }
    for (const d of [-0.06, 0.03, 0.12]) { g.moveTo(-w * 0.52, h * (-0.06 + d * 0.5)); g.lineTo(-w * 0.64, h * (-0.07 + d)); }
    g.moveTo(k - 0.3, h * 0.34); g.quadraticCurveTo(mx - mw * 1.35, h * 0.42, mx - mw * 1.22, h * 0.66);
    g.moveTo(k + 0.36, h * 0.35); g.quadraticCurveTo(mx + mw * 1.3, h * 0.42, mx + mw * 1.16, h * 0.62); g.stroke();
  }
  // silmät
  const ey = h * (-0.1 + L.eyeY), shut = expr === 'sad' ? 0.45 : expr === 'effort' ? 0.35 : expr === 'yell' ? 0 : L.lid;
  if (L.fine) fineEyesNose(g, L, expr, { h, k, ey, skin }); else {
  for (const s of [-1, 1]) {
    const x = k + s * 0.37 * L.eyeGap, rx = 0.205 * L.eye * (s > 0 ? 0.88 : 1), ry = 0.235 * L.eye * (expr === 'yell' ? 1.15 : 1);
    g.fillStyle = '#fff'; ell(g, x, ey, rx, ry); g.fill();
    g.save(); g.clip(); g.fillStyle = L.eyeCol; ell(g, x + 0.06, ey + 0.02, 0.105, 0.115); g.fill(); g.fillStyle = '#0c0808'; ell(g, x + 0.07, ey + 0.02, 0.055, 0.06); g.fill(); g.fillStyle = '#fff'; ell(g, x + 0.1, ey - 0.04, 0.03, 0.03); g.fill();
    g.fillStyle = shade(skin, -0.1); g.fillRect(x - 0.5, ey - ry - 0.05, 1, ry * 2 * shut + 0.05); g.strokeStyle = INK; g.lineWidth = 0.05 * L.eyeLine; g.beginPath(); g.moveTo(x - 0.5, ey - ry + ry * 2 * shut); g.lineTo(x + 0.5, ey - ry + ry * 2 * shut); g.stroke(); g.restore();
    ell(g, x, ey, rx, ry); ink(0.05 * L.eyeLine);
    // kulmakarva
    const bt = (L.browTilt + (expr === 'effort' ? 0.3 : expr === 'sad' ? -0.35 : expr === 'yell' ? -0.1 : 0)) * -s, by = ey - ry - 0.13 - (expr === 'happy' || expr === 'yell' ? 0.09 : 0);
    g.strokeStyle = L.browCol || (L.hair === 'mohawk' ? '#4a3524' : hd); g.lineWidth = 0.1 * L.brow; g.beginPath(); g.moveTo(x - 0.22, by - bt * 0.22); g.quadraticCurveTo(x, by - 0.07, x + 0.21, by + bt * 0.22); g.stroke();
  }
  // nenä
  const nl = 0.2 * L.nose, nw = 0.17 * L.noseW, ny = h * (0.3 + L.noseY);
  g.fillStyle = skin; g.beginPath(); g.moveTo(k + 0.05, ey + 0.02); g.quadraticCurveTo(k + 0.1 + nl * 0.7, ny - 0.22, k + 0.08 + nl, ny - 0.02);
  g.quadraticCurveTo(k + 0.1 + nl, ny + 0.13, k + 0.02, ny + 0.11); g.quadraticCurveTo(k - nw, ny + 0.13, k - nw * 0.95, ny - 0.02); g.quadraticCurveTo(k - 0.03, ny - 0.05, k + 0.0, ey + 0.1); g.fill();
  g.beginPath(); g.moveTo(k + 0.1, ey + 0.06); g.quadraticCurveTo(k + 0.1 + nl * 0.7, ny - 0.22, k + 0.08 + nl, ny - 0.02); g.quadraticCurveTo(k + 0.1 + nl, ny + 0.13, k + 0.02, ny + 0.11); g.quadraticCurveTo(k - nw, ny + 0.13, k - nw * 0.95, ny - 0.02); ink(0.055);

  }
  // hiukset edessä
  g.fillStyle = hc;
  const line = -h * 0.5; // hiusraja
  const cap = (vol, l, side = 0) => { smooth(g, [[-w * 1.06, h * 0.02], [-w * 1.1 * vol, -h * 0.55], [-w * 0.72 * vol, -h * 1.12 * vol], [0.05, -h * 1.28 * vol], [w * 0.8 * vol, -h * 1.05 * vol], [w * 1.05, -h * 0.5], [w * 0.98, -h * 0.28], [w * 0.7, l - 0.02], [0.1 + side, l - 0.1], [-w * 0.6, l], [-w * 0.8, -h * 0.12]]); g.fill(); };
  const strand = (a) => { g.strokeStyle = hl; g.lineWidth = 0.05; g.beginPath(); for (const [x1, y1, cx, cy, x2, y2] of a) { g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); } g.stroke(); };
  switch (L.hair) {
    case 'buzz': g.globalAlpha = 0.85; cap(0.93, line - 0.12); g.globalAlpha = 1; break;
    case 'short': cap(1, line - 0.05); ink(); strand([[-0.5, -h * 1.0, -0.1, -h * 1.18, 0.3, -h * 1.05]]); break;
    case 'afro': smooth(g, [[-w * 1.12, h * 0.0], [-w * 1.15, -h * 0.7], [0, -h * 1.25], [w * 1.08, -h * 0.7], [w * 1.0, -h * 0.35], [w * 0.6, line - 0.08], [0.1, line - 0.14], [-w * 0.55, line - 0.02], [-w * 0.82, -h * 0.1]]); g.fill(); break;
    case 'part': cap(1.04, line - 0.02, 0.1); ink(); strand([[-0.62, -h * 0.72, -0.35, -h * 1.2, 0.45, -h * 1.08], [-0.55, -h * 0.6, -0.1, -h * 1.0, 0.7, -h * 0.85]]); break;
    case 'long': cap(1.05, line - 0.05); ink(); strand([[-0.6, -h * 0.7, -0.4, -h * 1.15, 0.2, -h * 1.15], [-0.75, -h * 0.4, -0.7, -h * 0.9, -0.3, -h * 1.05]]); break;
    case 'bun': cap(1, line - 0.1); ink(); strand([[0.7, -h * 0.75, 0.1, -h * 1.12, -0.6, -h * 0.98], [0.5, -h * 0.65, 0, -h * 0.9, -0.75, -h * 0.75]]); break;
    case 'receding': smooth(g, [[-w * 1.06, h * 0.02], [-w * 1.12, -h * 0.5], [-w * 0.85, -h * 0.98], [-w * 0.5, -h * 1.12], [-w * 0.42, -h * 0.85], [-w * 0.68, -h * 0.5], [-w * 0.8, -h * 0.1]]); g.fill(); ink(0.06); g.strokeStyle = hc; g.lineWidth = 0.05; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.35 + i * 0.05, -h * (1.1 - i * 0.03)); g.quadraticCurveTo(0.1, -h * (1.2 - i * 0.05), 0.5, -h * (1.0 - i * 0.04)); g.stroke(); } break;
    case 'thin': { // korkea otsa, hiukset sivuilla ja päälaella; hairVol = tuuheus, fringe = ohut otsatupsu
      const v = (V - 1) * 0.5, F = L.fringe, T = L.tuft; // tuft = päälaen töyhdön korkeus
      if (T) { const tips = [[-0.2, 0.38, 0.0], [0.06, 0.52, 0.3], [0.3, 0.42, 0.6]]; for (const [c2, lw2] of [[INK, 0.15], [hc, 0.05]]) { g.strokeStyle = c2; g.lineWidth = lw2; g.beginPath(); for (const [x, up, tx] of tips) { g.moveTo(w * x, -h * (1.1 + v)); g.quadraticCurveTo(w * (x - 0.02), -h * (1.26 + v + T * up), w * tx, -h * (1.28 + v + T * up)); } g.stroke(); } }
      if (!F) { g.strokeStyle = INK; g.lineWidth = 0.05; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = -2.62 + i * 0.1; g.moveTo(Math.cos(a) * w * 1.04, Math.sin(a) * h * 1.12); g.lineTo(Math.cos(a + 0.03) * w * 1.1, Math.sin(a + 0.03) * h * 1.22); } g.stroke(); }
      const out = [[-w * 1.03, h * 0.1], [-w * (1.12 + v), -h * 0.4], [-w * (0.94 + v), -h * (0.92 + v * 0.6)], ...(T ? [[-w * 0.7, -h * (1.07 + v)], [-w * 0.46, -h * (1.19 + v + T * 0.22)], [-w * 0.1, -h * (1.24 + v + T * 0.42)], [w * 0.22, -h * (1.25 + v + T * 0.46)], [w * 0.48, -h * (1.2 + v + T * 0.36)], [w * 0.62, -h * (1.1 + v + T * 0.12)], [w * 0.74, -h * (1.02 + v)]] : [[-w * 0.5, -h * (1.15 + v)], [w * 0.1, -h * (1.19 + v)], [w * 0.66, -h * (1.06 + v)]]), [w * (1.02 + v), -h * (0.7 + v * 0.5)], [w * (1.04 + v * 0.5), -h * 0.12]];
      g.fillStyle = hc; smooth(g, [...out, [w * 0.95, -h * 0.2], [w * 0.88, -h * 0.62], [w * 0.62, -h * 0.95], [w * 0.3, -h * 1.0], [w * 0.02, -h * 0.94], [-w * 0.24, -h * 1.0], [-w * 0.62, -h * 0.86], [-w * 0.7, -h * 0.5], [-w * 0.84, -h * 0.06]]); g.fill();
      g.beginPath(); g.moveTo(...out[0]); for (let i = 0; i < out.length - 1; i++) { const a = out[i - 1] || out[i], b = out[i], c = out[i + 1], d = out[i + 2] || c; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } ink(0.075);
      g.strokeStyle = hd; g.lineWidth = 0.025; g.beginPath(); g.moveTo(-w * 0.84, -h * 0.06); g.quadraticCurveTo(-w * 0.62, -h * 0.55, -w * 0.62, -h * 0.84); g.moveTo(w * 0.95, -h * 0.2); g.quadraticCurveTo(w * 0.9, -h * 0.7, w * 0.62, -h * 0.93); g.stroke();
      if (L.tuft) { g.lineWidth = 0.035; for (const [c2, o] of [[hl, 0], [hd, 0.07]]) { g.strokeStyle = c2; g.beginPath(); for (const x of [-0.26, -0.04, 0.18]) { g.moveTo(w * x + o, -h * (1.04 + v)); g.quadraticCurveTo(w * (x - 0.06) + o, -h * (1.16 + v + T * 0.2), w * (x + 0.16) + o, -h * (1.2 + v + T * 0.27)); } g.stroke(); } }
      if (F) { for (const [c2, lw2, o] of [[hc, 0.06, 0], [hl, 0.025, 0.02]]) { g.strokeStyle = c2; g.lineWidth = lw2; g.beginPath(); for (const [x, e, y] of [[-0.3, -0.16, 0.86], [-0.14, 0.0, 0.78], [0.0, 0.1, 0.74], [0.12, 0.27, 0.79], [0.26, 0.42, 0.86]]) { g.moveTo(x + o, -h * (1.08 + v)); g.quadraticCurveTo(x - 0.03 + o, -h * 0.94, e + o, -h * y); } g.stroke(); } }
      strand([[-w * 0.78, -h * 0.72, -w * 0.68, -h * 0.98, -w * 0.3, -h * 1.07], [-w * 0.98, -h * 0.15, -w * 1.02, -h * 0.5, -w * 0.86, -h * 0.78], [-w * 0.86, -h * 0.2, -w * 0.88, -h * 0.5, -w * 0.76, -h * 0.72]]); break; }
    case 'crop': { // tiheä lyhyt tukka: melko suora otsaraja, lyhyet sivut ja pulisongit partaan asti
      const v = V, out = [[-w * 1.0, h * 0.06], [-w * 1.07, -h * 0.3], [-w * 1.03 * v, -h * 0.74], [-w * 0.76 * v, -h * 1.08 * v], [-w * 0.3, -h * 1.24 * v], [w * 0.2, -h * 1.27 * v], [w * 0.66 * v, -h * 1.12 * v], [w * 0.96 * v, -h * 0.78], [w * 1.05, -h * 0.34], [w * 1.0, h * 0.02]];
      const F = L.fringe * 0.1, inn = [[w * 0.92, -h * 0.02], [w * 0.88, -h * 0.42], [w * 0.8, -h * (0.7 - F)], [w * 0.5, -h * (0.82 - F)], [w * 0.14, -h * (0.79 - F)], [-w * 0.2, -h * (0.83 - F)], [-w * 0.58, -h * (0.74 - F)], [-w * 0.76, -h * 0.42], [-w * 0.86, h * 0.02]];
      smooth(g, [...out, ...inn]); g.fill();
      if (L.gray) { g.save(); g.clip(); g.fillStyle = '#a59c90'; g.globalAlpha = L.gray * 0.55; ell(g, -w * 1.0, -h * 0.25, w * 0.26, h * 0.42); g.fill(); ell(g, w * 1.02, -h * 0.25, w * 0.2, h * 0.42); g.fill(); g.restore(); smooth(g, [...out, ...inn]); }
      ink(0.07);
      if (L.tuft) { g.fillStyle = hc; g.beginPath(); g.moveTo(-w * 0.6, -h * 1.1 * v); for (let i = 0; i < 6; i++) { const x = -0.55 + i * 0.21, y = 1.2 * v - x * x * 0.22; g.lineTo(w * (x + 0.13), -h * (y + 0.05 + 0.15 * L.tuft)); g.lineTo(w * (x + 0.21), -h * (y + 0.02)); } g.lineTo(w * 0.7, -h * 1.05 * v); g.lineTo(0, -h * 0.98); g.closePath(); g.save(); g.lineWidth = 0.14; g.strokeStyle = INK; g.stroke(); g.restore(); smooth(g, [...out, ...inn]); g.fill(); g.beginPath(); g.moveTo(-w * 0.6, -h * 1.08 * v); for (let i = 0; i < 6; i++) { const x = -0.55 + i * 0.21, y = 1.2 * v - x * x * 0.22; g.lineTo(w * (x + 0.13), -h * (y + 0.05 + 0.15 * L.tuft)); g.lineTo(w * (x + 0.21), -h * (y + 0.02)); } g.lineTo(w * 0.7, -h * 1.03 * v); g.lineTo(0, -h * 0.98); g.closePath(); g.fill(); }
      g.lineWidth = 0.035; for (const [c2, o] of [[hl, 0], [hd, 0.06]]) { g.strokeStyle = c2; g.beginPath(); for (let i = 0; i < 7; i++) { const x = -0.62 + i * 0.17, y = 0.94 + 0.1 * (1 - Math.abs(x)); g.moveTo(w * x + o, -h * y); g.quadraticCurveTo(w * (x + 0.03) + o, -h * (y + 0.09), w * (x + 0.12) + o, -h * (y + 0.12)); } g.stroke(); }
      break; }
    case 'swept': { // lyhyt vaalea tukka pyyhkäistynä sivulle: lyhyet sivut, epätasainen otsaraja ja pienet töyhdöt
      const v = V, F = L.fringe, U = L.tuft * 0.1, line2 = [[-w * 0.8, -h * 0.06], [-w * 0.76, -h * 0.36], [-w * 0.6, -h * 0.6], [-w * 0.34, -h * 0.72]];
      const top = [[-w * 1.0, h * 0.08], [-w * 1.07, -h * 0.22], [-w * 1.06 * v, -h * 0.62], [-w * 0.86 * v, -h * (0.98 + U * 0.4) * v], [-w * 0.5, -h * (1.18 + U * 0.8) * v], [-w * 0.28, -h * (1.25 + U * 0.6) * v], [-w * 0.12, -h * (1.25 + U * 0.4) * v], [w * 0.14, -h * (1.31 + U) * v], [w * 0.28, -h * (1.27 + U * 0.4) * v], [w * 0.54, -h * (1.28 + U) * v], [w * 0.66, -h * (1.2 + U * 0.4) * v], [w * 0.86, -h * (1.08 + U * 0.5) * v], [w * 0.98 * v, -h * 0.84], [w * 1.04, -h * 0.5], [w * 1.01, -h * 0.06]];
      const inn = [[w * 0.94, -h * 0.12], [w * 0.9, -h * 0.5], [w * 0.78, -h * 0.74], [w * 0.62, -h * 0.84], [w * 0.4, -h * (0.86 - 0.1 * F)], [w * 0.24, -h * (0.88 - 0.02 * F)], [w * 0.08, -h * (0.84 - 0.14 * F)], [-w * 0.1, -h * (0.84 - 0.02 * F)], ...line2.slice().reverse()];
      smooth(g, [...top, ...inn]); g.fill(); g.save(); g.clip();
      g.fillStyle = hd; g.globalAlpha = 0.45; ell(g, -w * 1.02, -h * 0.2, w * 0.27, h * 0.46, 0.08); g.fill(); ell(g, w * 1.04, -h * 0.32, w * 0.16, h * 0.4); g.fill(); g.globalAlpha = 1; // lyhyemmät, tummemmat sivut
      const lock = (x1, y1, cx, cy, x2, y2, c2, wd, al) => { g.fillStyle = c2; g.globalAlpha = al; g.beginPath(); g.moveTo(w * x1, -h * y1); g.quadraticCurveTo(w * cx - wd, -h * cy - wd, w * x2, -h * y2); g.quadraticCurveTo(w * cx + wd, -h * cy + wd, w * x1, -h * y1); g.fill(); }; // kapeneva suortuva
      const lt2 = shade(hc, 0.38);
      for (const [x1, y1, cx, cy, x2, y2, k2] of [[-0.86, 0.5, -0.82, 0.92, -0.42, 1.16, 1], [-0.76, 0.52, -0.66, 0.9, -0.16, 1.18, 0], [-0.66, 0.6, -0.5, 0.96, 0.1, 1.2, 1], [-0.52, 0.68, -0.3, 1.0, 0.36, 1.2, 0], [-0.38, 0.74, -0.14, 1.02, 0.52, 1.17, 1], [-0.16, 0.83, 0.08, 1.04, 0.72, 1.08, 0], [0.04, 0.78, 0.2, 1.0, 0.82, 0.98, 1], [0.36, 0.84, 0.5, 0.98, 0.92, 0.84, 0], [-0.94, 0.12, -1.0, 0.45, -0.9, 0.74, 1]]) lock(x1, y1, cx, cy, x2, y2, k2 ? lt2 : hd, k2 ? 0.032 : 0.024, k2 ? 0.75 : 0.6);
      g.globalAlpha = 1;
      g.restore(); smooth(g, [...top, ...inn]); ink(0.07);
      break; }
    case 'side': { // lyhyt ohut tukka kammattuna sivulle: korkea otsa, oikea ohimo paljaana ja pitkät pulisongit (fringe = kuinka alas etutukka tulee)
      const v = V, F = L.fringe * 0.16, B = L.burns, T = L.tuft * 0.1;
      const top = [[-w * 1.0, h * B], [-w * 1.07, -h * 0.2], [-w * 1.08 * v, -h * 0.6], [-w * 0.92 * v, -h * 0.96 * v], [-w * 0.58, -h * (1.2 + T) * v], [-w * 0.1, -h * (1.3 + T * 1.4) * v], [w * 0.36, -h * (1.26 + T) * v], [w * 0.74 * v, -h * 1.1 * v], [w * 0.99 * v, -h * 0.78], [w * 1.06, -h * 0.36], [w * 1.0, h * B * 0.8]];
      const inn = [[w * 0.93, h * B * 0.6], [w * 0.92, -h * 0.4], [w * 0.84, -h * 0.72], [w * 0.62, -h * (0.96 + L.recede)], [w * 0.42, -h * (0.95 + L.recede)], [w * 0.16, -h * (0.88 - F * 0.5)], [-w * 0.12, -h * (0.83 - F)], [-w * 0.42, -h * (0.8 - F)], [-w * 0.66, -h * (0.76 - F * 0.4)], [-w * 0.8, -h * 0.44], [-w * 0.88, h * B * 0.7]];
      smooth(g, [...top, ...inn]); g.fill(); g.save(); g.clip();
      g.fillStyle = hd; g.globalAlpha = 0.5; ell(g, -w * 1.04, -h * 0.16, w * 0.26, h * 0.5, 0.06); g.fill(); ell(g, w * 1.05, -h * 0.26, w * 0.17, h * 0.5); g.fill();
      g.lineWidth = 0.034; for (const [c2, o, al] of [[hd, 0.05, 0.6], [shade(hc, 0.34), 0, 0.8]]) { // suortuvat jakauksesta otsan yli
        g.strokeStyle = c2; g.globalAlpha = al; g.beginPath(); for (const [x1, y1, cx, cy, x2, y2] of [[0.66, 1.06, 0.2, 1.24, -0.3, 0.86], [0.52, 1.14, 0.0, 1.26, -0.52, 0.86], [0.36, 1.2, -0.3, 1.26, -0.72, 0.82], [0.74, 1.0, 0.4, 1.12, 0.0, 0.9], [0.14, 1.25, -0.6, 1.2, -0.86, 0.72], [-0.96, 0.66, -1.02, 0.4, -0.96, 0.1], [0.9, 0.86, 1.0, 0.6, 0.98, 0.3]]) { g.moveTo(w * x1 + o, -h * y1 + o); g.quadraticCurveTo(w * cx + o, -h * cy + o, w * x2 + o, -h * y2 + o); } g.stroke(); }
      g.globalAlpha = 1; g.restore(); smooth(g, [...top, ...inn]); ink(0.07);
      break; }
    case 'dome': { // korkea paljas otsa: lyhyt pörröinen tukka sivuilla ja ohuena reunuksena päälaella
      const v = V, F = L.fringe, T = 0.05 + 0.07 * L.tuft, n = 30, out = [], tip = [];
      for (let i = 0; i <= n; i++) { // ulkoreuna korvalta korvalle: joka väliin lyhyt suortuvan kärki
        const at = (u) => { const a = Math.PI * (0.975 + 1.05 * u), up = Math.max(0, -Math.sin(a)); return [Math.cos(a) * w * (1.02 + 0.05 * up * (1 - up) * 4) * v, Math.sin(a) * h * (1.1 + 0.05 * (v - 1)) - h * 0.02]; };
        const p = at(i / n), q = at((i + 0.62) / n), l = 1 + T * (0.6 + 0.4 * Math.sin(i * 2.7)) * (Math.abs(i - n / 2) < 5 ? 0.6 : 1); out.push(p); if (i < n) { tip.push([q[0] * l, q[1] * l]); }
      }
      const inn = [[w * 0.93, -h * 0.02], [w * 0.9, -h * 0.36], [w * 0.8, -h * 0.68], [w * 0.55, -h * (0.95 - 0.12 * F)], [w * 0.12, -h * (1.04 - 0.2 * F)], [-w * 0.3, -h * (0.99 - 0.19 * F)], [-w * 0.62, -h * (0.8 - 0.08 * F)], [-w * 0.79, -h * 0.42], [-w * 0.87, h * 0.05]];
      const edge = () => { g.moveTo(...out[0]); for (let i = 0; i < n; i++) { g.lineTo(...tip[i]); g.lineTo(...out[i + 1]); } };
      g.beginPath(); edge(); ink(0.11); // ääriviiva jää tukan taakse
      g.beginPath(); edge(); for (let i = 0; i < inn.length; i++) { const a = inn[i - 1] || inn[i], b = inn[i], c = inn[i + 1] || b, d = inn[i + 2] || c; if (!i) g.lineTo(...b); g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
      g.closePath(); g.fillStyle = hc; g.fill(); g.save(); g.clip(); g.fillStyle = hd; g.globalAlpha = 0.4; ell(g, -w * 1.04, -h * 0.05, w * 0.22, h * 0.5); g.fill(); ell(g, w * 1.05, -h * 0.1, w * 0.15, h * 0.45); g.fill(); g.restore();
      g.lineWidth = 0.03; for (const [c2, o, al] of [[hc, 0, 1], [hd, 0.45, 0.8], [shade(hc, 0.3), 0.75, 0.8]]) { g.strokeStyle = c2; g.globalAlpha = al; g.beginPath(); // hapsottava etureuna ilman ääriviivaa
        for (let k2 = 0; k2 < inn.length - 1; k2++) for (let r = 0; r < 4; r++) { const u = (r + o) / 4, x = inn[k2][0] + (inn[k2 + 1][0] - inn[k2][0]) * u, y = inn[k2][1] + (inn[k2 + 1][1] - inn[k2][1]) * u, l = o ? 0.02 : 0.05 + 0.025 * Math.sin(k2 * 3 + r * 2); g.moveTo(x * 1.05, y * 1.05); g.lineTo(x * (1 - l) + 0.015, y * (1 - l)); } g.stroke(); }
      g.globalAlpha = 1; break; }
    case 'back': { // taakse kammattu tukka: korkea otsa, poukamat ohimoilla ja sivut korvien taakse (recede = poukamien syvyys, hairVol = tuuheus)
      const v = V, r = L.recede, out = [[-w * 1.0, h * 0.12], [-w * 1.12, -h * 0.1], [-w * 1.13 * v, -h * 0.5], [-w * 0.98 * v, -h * 0.9], [-w * 0.62, -h * 1.16 * v], [-w * 0.16, -h * 1.25 * v], [w * 0.08, -h * 1.21 * v], [w * 0.36, -h * 1.26 * v], [w * 0.78, -h * 1.1 * v], [w * 1.04 * v, -h * 0.76], [w * 1.13 * v, -h * 0.36], [w * 1.06, h * 0.12]];
      const inn = [[w * 0.95, h * 0.04], [w * 0.95, -h * 0.36], [w * 0.86, -h * 0.68], [w * 0.66, -h * (0.95 + r)], [w * 0.36, -h * (0.98 + r)], [w * 0.1, -h * 0.93], [-w * 0.18, -h * (0.97 + r)], [-w * 0.52, -h * (0.9 + r)], [-w * 0.76, -h * 0.58], [-w * 0.86, -h * 0.2], [-w * 0.88, h * 0.08]];
      smooth(g, [...out, ...inn]); g.fill(); g.save(); g.clip();
      g.fillStyle = hd; g.globalAlpha = 0.5; ell(g, -w * 1.05, -h * 0.12, w * 0.24, h * 0.5, 0.06); g.fill(); ell(g, w * 1.08, -h * 0.2, w * 0.16, h * 0.5); g.fill();
      g.lineWidth = 0.034; for (const [c2, o, al] of [[hd, 0.045, 0.7], [shade(hc, 0.32), 0, 0.8]]) { // kamman jäljet otsalta taakse
        g.strokeStyle = c2; g.globalAlpha = al; g.beginPath(); for (const [x1, y1, cx, cy, x2, y2] of [[-0.66, 0.78, -0.86, 1.0, -0.72, 1.2], [-0.42, 0.92, -0.56, 1.08, -0.42, 1.26], [-0.14, 0.97, -0.24, 1.1, -0.12, 1.3], [0.1, 0.94, 0.1, 1.08, 0.2, 1.28], [0.34, 0.98, 0.42, 1.1, 0.5, 1.26], [0.62, 0.95, 0.76, 1.02, 0.8, 1.12], [0.84, 0.7, 0.98, 0.8, 1.0, 0.92], [-0.82, 0.4, -1.0, 0.56, -1.1, 0.4], [-0.9, 0.1, -1.04, 0.2, -1.1, 0.0], [0.94, 0.3, 1.04, 0.36, 1.1, 0.16]]) { g.moveTo(w * x1 + o, -h * y1); g.quadraticCurveTo(w * cx + o, -h * cy, w * x2 + o, -h * y2); } g.stroke(); }
      g.globalAlpha = 1; g.restore(); smooth(g, [...out, ...inn]); ink(0.07);
      break; }
    case 'comb': { // jakaus oikealla, tuuhea tukka kammattu vasemmalle otsan yli, irtosuortuva otsalla
      const v = V, F = L.fringe * 0.2, T = L.tuft * 0.12, B = L.burns;
      const top = [[-w * 1.0, h * B], [-w * 1.07, -h * 0.16], [-w * 1.12 * v, -h * 0.55], [-w * 1.0 * v, -h * 0.92 * v], [-w * 0.66 * v, -h * 1.17 * v], [-w * 0.2, -h * (1.3 + T * 0.6) * v], [w * 0.24, -h * (1.35 + T) * v], [w * 0.52, -h * (1.25 + T * 0.6) * v], [w * 0.8 * v, -h * 1.1 * v], [w * 1.02 * v, -h * 0.76], [w * 1.06, -h * 0.34], [w * 1.0, h * B * 0.8]];
      const inn = [[w * 0.93, h * B * 0.5], [w * 0.91, -h * 0.4], [w * 0.8, -h * 0.72], [w * 0.56, -h * (0.95 + L.recede)], [w * 0.3, -h * (0.9 - F * 0.2)], [-w * 0.02, -h * (0.82 - F * 0.6)], [-w * 0.34, -h * (0.74 - F)], [-w * 0.64, -h * (0.6 - F)], [-w * 0.76, -h * (0.56 - F * 0.6)], [-w * 0.84, -h * 0.28], [-w * 0.89, h * B * 0.6]];
      smooth(g, [...top, ...inn]); g.fill(); g.save(); g.clip();
      g.fillStyle = hd; g.globalAlpha = 0.5; ell(g, -w * 1.05, -h * 0.12, w * 0.25, h * 0.42, 0.06); g.fill(); ell(g, w * 1.05, -h * 0.3, w * 0.19, h * 0.5); g.fill();
      g.lineWidth = 0.036; for (const [c2, o, al] of [[hd, 0.055, 0.6], [shade(hc, 0.36), 0, 0.8]]) { // suortuvat jakauksesta vasemmalle
        g.strokeStyle = c2; g.globalAlpha = al; g.beginPath(); for (const [x1, y1, cx, cy, x2, y2] of [[0.5, 1.04, 0.1, 1.12, -0.36, 0.8 - F], [0.48, 1.12, -0.15, 1.22, -0.64, 0.7 - F], [0.42, 1.2, -0.45, 1.24, -0.82, 0.68], [0.3, 1.27, -0.7, 1.2, -0.96, 0.62], [0.54, 0.99, 0.3, 1.02, 0.02, 0.9 - F * 0.5], [-1.0, 0.5, -1.04, 0.3, -0.97, 0.06], [0.62, 1.12, 0.9, 1.0, 0.96, 0.6], [0.6, 1.02, 0.82, 0.92, 0.93, 0.44]]) { g.moveTo(w * x1 + o, -h * y1 + o); g.quadraticCurveTo(w * cx + o, -h * cy + o, w * x2 + o, -h * y2 + o); } g.stroke(); }
      g.globalAlpha = 1; g.restore(); smooth(g, [...top, ...inn]); ink(0.07);
      g.strokeStyle = hd; g.lineWidth = 0.035; g.beginPath(); g.moveTo(w * 0.56, -h * (0.96 + L.recede)); g.quadraticCurveTo(w * 0.52, -h * 1.1, w * 0.4, -h * 1.2 * v); g.stroke(); // jakaus
      if (F) for (const [c2, lw2] of [[hd, 0.05], [hc, 0.028]]) { g.strokeStyle = c2; g.lineWidth = lw2; g.beginPath(); g.moveTo(w * 0.02, -h * (0.84 - F * 0.6)); g.quadraticCurveTo(-w * 0.12, -h * (0.66 - F), -w * 0.4, -h * (0.58 - F)); g.stroke(); }
      break; }
    case 'combed': { // vaalea tukka jakaukselta sivulle ja taakse: korkea otsa, tuuhea kaari päällä, lyhyet sivut (fringe = etutukan paino otsalle, tuft = kohouma)
      const v = V, F = L.fringe * 0.12, U = L.tuft * 0.12;
      const top = [[-w * 1.0, h * 0.1], [-w * 1.08, -h * 0.2], [-w * 1.08 * v, -h * 0.58], [-w * 0.94 * v, -h * 0.94], [-w * 0.64, -h * 1.15 * v], [-w * 0.2, -h * (1.27 + U) * v], [w * 0.26, -h * (1.31 + U) * v], [w * 0.68, -h * (1.2 + U * 0.6) * v], [w * 0.97 * v, -h * 0.94], [w * 1.07 * v, -h * 0.56], [w * 1.05, -h * 0.2], [w * 0.99, h * 0.06]];
      const inn = [[w * 0.94, -h * 0.1], [w * 0.91, -h * 0.4], [w * 0.8, -h * (0.66 - F)], [w * 0.52, -h * (0.82 - F)], [w * 0.16, -h * (0.92 - F * 0.6)], [-w * 0.2, -h * 0.95], [-w * 0.46, -h * 0.86], [-w * 0.68, -h * 0.64], [-w * 0.8, -h * 0.34], [-w * 0.87, h * 0.04]];
      smooth(g, [...top, ...inn]); g.fill(); g.save(); g.clip();
      g.fillStyle = hd; g.globalAlpha = 0.5; ell(g, -w * 1.02, -h * 0.18, w * 0.25, h * 0.46, 0.06); g.fill(); ell(g, w * 1.05, -h * 0.24, w * 0.17, h * 0.44); g.fill();
      const lock = (x1, y1, cx, cy, x2, y2, c2, wd, al) => { g.fillStyle = c2; g.globalAlpha = al; g.beginPath(); g.moveTo(w * x1, -h * y1); g.quadraticCurveTo(w * cx - wd, -h * cy - wd, w * x2, -h * y2); g.quadraticCurveTo(w * cx + wd, -h * cy + wd, w * x1, -h * y1); g.fill(); };
      for (const [x1, y1, cx, cy, x2, y2, li] of [[-0.44, 0.9, -0.2, 1.24, 0.5, 1.22, 1], [-0.36, 0.92, 0.0, 1.16, 0.7, 1.08, 0], [-0.26, 0.95, 0.2, 1.12, 0.84, 0.92, 1], [-0.1, 0.95, 0.4, 1.06, 0.92, 0.74, 0], [0.14, 0.93, 0.56, 0.98, 0.96, 0.54, 1], [-0.5, 0.88, -0.44, 1.14, 0.1, 1.27, 0], [-0.56, 0.82, -0.72, 1.04, -0.5, 1.16, 1], [-0.68, 0.68, -0.9, 0.86, -0.86, 1.0, 0], [-0.86, 0.3, -0.98, 0.6, -0.94, 0.84, 1]]) lock(x1, y1, cx, cy, x2, y2, li ? shade(hc, 0.36) : hd, li ? 0.036 : 0.026, li ? 0.8 : 0.6);
      g.globalAlpha = 1; g.restore(); smooth(g, [...top, ...inn]); ink(0.07);
      break; }
    case 'wavy': { // paksu tumma tukka: jakaus, sivulle kammattu etutukka ja pulisongit
      const v = V, F = L.fringe;
      const top = [[-w * 1.0, h * 0.2], [-w * 1.12, -h * 0.05], [-w * 1.17 * v, -h * 0.42], [-w * 1.08 * v, -h * 0.82 * v], [-w * 0.78 * v, -h * 1.14 * v], [-w * 0.3, -h * 1.3 * v], [w * 0.2, -h * 1.33 * v], [w * 0.68 * v, -h * 1.17 * v], [w * 1.0 * v, -h * 0.84 * v], [w * 1.08, -h * 0.42], [w * 1.03, h * 0.04]];
      const inn = [[w * 0.92, -h * 0.1], [w * 0.9, -h * 0.48], [w * 0.76, -h * 0.72], [w * 0.42, -h * 0.84], [w * 0.05, -h * 0.76], [-w * 0.35, -h * 0.62], [-w * 0.68, -h * 0.5], [-w * 0.8, -h * 0.2], [-w * 0.84, h * 0.16]];
      smooth(g, [...top, ...inn]); g.fill(); ink(0.075);
      if (F) for (const [c2, lw2] of [[INK, 0.13], [hc, 0.085]]) { g.strokeStyle = c2; g.lineWidth = lw2; g.beginPath(); for (const [x, y, dx, dy] of [[-0.5, 0.62, 0.17, 0.16], [-0.14, 0.72, 0.19, 0.15], [0.2, 0.8, 0.18, 0.12]]) { g.moveTo(w * x, -h * (y + 0.12)); g.quadraticCurveTo(w * (x - 0.03), -h * (y - dy), w * (x + dx), -h * (y - dy * 0.75)); } g.stroke(); }
      if (F) { g.fillStyle = hc; ell(g, -w * 0.1, -h * 0.9, w * 0.6, h * 0.13, -0.16); g.fill(); }
      g.lineWidth = 0.045; for (const [c2, o] of [[hl, 0], [hd, 0.07]]) { g.strokeStyle = c2; g.beginPath(); for (const [x1, y1, cx, cy, x2, y2] of [[-0.82, 0.62, -0.62, 1.1, 0.05, 1.14], [-0.55, 0.74, -0.2, 1.05, 0.42, 1.0], [-0.95, 0.2, -1.02, 0.6, -0.84, 0.86], [0.3, 1.18, 0.75, 1.08, 0.88, 0.72]]) { g.moveTo(w * x1 + o, -h * y1 + o); g.quadraticCurveTo(w * cx + o, -h * cy + o, w * x2 + o, -h * y2 + o); } g.stroke(); }
      break; }
    case 'messy': { // jakaus vasemmalla, pitkä otsatukka pyyhkäisty oikealle kasvojen eteen
      const F = L.fringe, v = V, T = L.tuft;
      const top = [[-w * 1.08, h * 0.34], [-w * 1.1, h * 0.02], [-w * 1.2 * v, -h * 0.16], [-w * 1.11 * v, -h * 0.4], [-w * 1.17 * v, -h * 0.66], [-w * 1.0 * v, -h * 0.84], [-w * 0.9 * v, -h * (1.06 + T * 0.08)], [-w * 0.62, -h * 1.11 * v], [-w * 0.34, -h * (1.27 + T * 0.24) * v], [-w * 0.1, -h * 1.19 * v], [w * 0.26, -h * (1.32 + T * 0.26) * v], [w * 0.42, -h * 1.18 * v], [w * 0.82 * v, -h * (1.14 + T * 0.2) * v], [w * 0.88 * v, -h * 0.92 * v], [w * 1.12 * v, -h * 0.72], [w * 1.08 * v, -h * 0.48], [w * 1.2 * v, -h * 0.2], [w * 1.06, -h * 0.06], [w * 1.06, h * 0.24]];
      const inn = [[w * 0.9, -h * 0.1], [w * 0.8, -h * (0.24 - F * 0.42)], [w * 0.7, -h * 0.42], [w * 0.56, -h * (0.42 - F * 0.3)], [w * 0.42, -h * 0.68], [w * 0.1, -h * 0.8], [-w * 0.24, -h * 0.87], [-w * 0.56, -h * 0.72], [-w * 0.74, -h * 0.44], [-w * 0.82, -h * 0.12], [-w * 0.92, -h * 0.2], [-w * 0.94, h * 0.12]];
      spiky(g, top[0], [...top.slice(1), ...inn]); g.fill(); ink(0.07);
      const lk = (c2, lw2, a) => { g.strokeStyle = c2; g.lineWidth = lw2; g.beginPath(); for (const [x1, y1, cx, cy, x2, y2] of a) { g.moveTo(w * x1, -h * y1); g.quadraticCurveTo(w * cx, -h * cy, w * x2, -h * y2); } g.stroke(); };
      const E = F * 0.3; // suortuvat jakauksesta oikealle
      lk(hd, 0.035, [[-0.36, 0.98, 0.2, 1.12, 0.5, 0.66], [-0.2, 1.08, 0.5, 1.12, 0.74, 0.56], [0.1, 1.16, 0.8, 1.05, 0.92, 0.45 - E * 0.5], [-0.62, 0.92, -0.86, 0.72, -0.9, 0.34], [-0.8, 0.98, -1.06, 0.7, -1.02, 0.18]]);
      lk(hl, 0.045, [[-0.42, 1.06, 0.12, 1.24, 0.44, 0.76], [-0.1, 1.16, 0.62, 1.16, 0.84, 0.62], [0.3, 1.2, 0.92, 1.0, 1.02, 0.4], [-0.7, 1.02, -0.98, 0.78, -1.0, 0.4], [-0.88, 0.7, -1.06, 0.4, -1.02, -0.1]]);
      break; }
    case 'curly': { // jokainen kihara on pyörylä, jonka sisällä on kierre; ääriviiva syntyy pyörylöiden yhteisestä reunasta
      const all = [...curls.top, ...curls.front], dots = () => { g.beginPath(); for (const [x, y, r] of all) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } };
      dots(); ink(0.14); g.fillStyle = hc; dots(); g.fill();
      g.save(); dots(); g.clip(); g.fillStyle = hd; g.globalAlpha = 0.45; ell(g, -w * 1.05, -h * 0.45, w * 0.3, h * 0.8, 0.12); g.fill(); g.globalAlpha = 1; g.restore();
      for (const [x, y, r, a, d] of all) { // kihara peittää alemmat: tumma varjo alla, kierre ja kiilto
        g.fillStyle = x < -w * 0.62 ? shade(hc, -0.14) : hc; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = hd; g.lineWidth = 0.036; g.beginPath(); g.arc(x, y, r * 0.93, 0.35, 2.5); g.stroke();
        g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, q2 = a + d * u * 5.6, rr = r * (0.62 - 0.5 * u); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q2) * rr, y + Math.sin(q2) * rr); } g.stroke();
        g.strokeStyle = shade(hc, 0.32); g.lineWidth = 0.038; g.beginPath(); g.arc(x, y, r * 0.8, 3.8, 4.9); g.stroke();
      }
      break; }
    case 'mohawk': g.beginPath(); g.moveTo(-w * 0.95, -h * 0.35); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.06 + i * 0.115), b = a + 0.17; g.lineTo(Math.cos(a) * w * 1.75 * V, Math.sin(a) * h * 1.75 * V); g.lineTo(Math.cos(b) * w * 1.18, Math.sin(b) * h * 1.18); } g.lineTo(w * 0.35, -h * 0.72); g.quadraticCurveTo(-w * 0.3, -h * 0.85, -w * 0.95, -h * 0.35); g.closePath(); g.fill(); ink(); break;
  }
  if (L.beard === 'full') { g.fillStyle = bc; smooth(g, [[-w * 0.92, h * 0.45], [-w * 0.35, h * 0.92], [0.12, h * 0.95], [w * 0.7, h * 0.85], [w * 0.95, h * 0.5], [w * 0.82, h * 1.02], [0.18, chinY + 0.26], [-w * 0.65, h * 1.05]]); g.fill(); ink(0.06); }
  if (L.headband) { g.save(); smooth(g, [[0, -h * 1.12], ...face.slice(1).map(([x, y]) => [x * 1.05, y])]); g.clip(); g.fillStyle = L.headband; g.strokeStyle = INK; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-w * 1.2, -h * 0.42); g.quadraticCurveTo(0, -h * 0.66, w * 1.2, -h * 0.46); g.lineTo(w * 1.2, -h * 0.74); g.quadraticCurveTo(0, -h * 0.95, -w * 1.2, -h * 0.7); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  if (L.glasses === 'rect') { // tummat suorakaidelasit: paksu yläreuna, ohut alareuna ja leveät sangat
    const c2 = L.frameCol, gw = 0.31, gt = ey - 0.2, gb = ey + 0.2, X = (s) => k + s * 0.375 * L.eyeGap;
    const lens = (x, s) => { g.beginPath(); g.moveTo(x - gw, gt); g.lineTo(x + gw, gt); g.quadraticCurveTo(x + gw + 0.01, gb - 0.06, x + gw - 0.05 - (s > 0 ? 0.03 : 0), gb); g.lineTo(x - gw + 0.05 + (s < 0 ? 0.03 : 0), gb); g.quadraticCurveTo(x - gw - 0.01, gb - 0.06, x - gw, gt); g.closePath(); };
    g.save(); g.lineCap = 'butt'; g.strokeStyle = c2; g.lineWidth = 0.13; g.beginPath(); g.moveTo(-w * 1.0, ey - 0.09); g.lineTo(X(-1) - gw + 0.02, gt + 0.05); g.moveTo(X(1) + gw - 0.02, gt + 0.05); g.lineTo(w * 1.02, ey - 0.1); g.stroke(); g.restore();
    for (const s of [-1, 1]) { const x = X(s); lens(x, s); g.fillStyle = 'rgba(205,232,250,.16)'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x + 0.08, gt); g.lineTo(x + 0.2, gt); g.lineTo(x + 0.02, gb); g.lineTo(x - 0.1, gb); g.fill(); g.restore(); lens(x, s); g.strokeStyle = c2; g.lineWidth = 0.05; g.stroke(); g.lineWidth = 0.1; g.beginPath(); g.moveTo(x - gw, gt + 0.01); g.lineTo(x + gw, gt + 0.01); g.stroke(); }
    g.lineWidth = 0.06; g.beginPath(); g.moveTo(X(-1) + gw, ey - 0.1); g.quadraticCurveTo(k, ey - 0.17, X(1) - gw, ey - 0.1); g.stroke();
  } else if (L.glasses !== 'none') {
    g.strokeStyle = L.glasses === 'sport' ? '#22252c' : L.glasses === 'slim' ? '#2c3338' : '#5b3a1c'; g.lineWidth = L.glasses === 'sport' ? 0.12 : 0.065;
    g.beginPath(); g.moveTo(-w, -h * 0.12); g.lineTo(k - 0.6 * L.eyeGap, ey); g.stroke();
    if (L.glasses === 'slim') { g.beginPath(); g.moveTo(k - 0.08, ey - 0.12); g.quadraticCurveTo(k, ey - 0.18, k + 0.08, ey - 0.12); g.stroke(); } // nenäsilta
    for (const s of [-1, 1]) { g.beginPath(); if (L.glasses === 'slim') g.roundRect(k + s * 0.39 * L.eyeGap - 0.31, ey - 0.25, 0.62, 0.54, [0.1, 0.1, 0.24, 0.24]); else g.roundRect(k + s * 0.37 * L.eyeGap - 0.27, ey - 0.25, 0.54, 0.5, 0.2); g.fillStyle = L.glasses === 'slim' ? 'rgba(210,235,255,.1)' : 'rgba(190,230,255,.25)'; g.fill(); g.stroke(); }
  }
  return c;
}

// Kiharoiden paikat [x, y, säde, kierteen alku, suunta]: back = niska ja sivut, top = pehko, front = otsan reuna
function curlSet(L, w, h) {
  const V = L.hairVol, c = 0.24 * L.curl, F = L.fringe, T = L.tuft * 0.2, S = L.sides, back = [], top = [], front = []; let n = 0;
  const j = (k) => Math.sin(++n * 12.9898 + k) * 0.5, put = (A, x, y, r) => A.push([x + j(1) * 0.05, y + j(2) * 0.05, r * (1 + 0.22 * j(3)), n * 2.4, n % 2 ? 1 : -1]);
  for (const [x, y] of [[-1.02, -0.5], [-1.06, -0.22], [-1.04, 0.06], [-0.98, 0.32], [1.0, -0.5], [1.03, -0.24]]) put(back, w * x * (0.94 + 0.08 * S * V), h * y, c * (0.55 + 0.45 * S));
  const N = Math.round(9 / L.curl);
  for (let i = 0; i <= N; i++) { const a = Math.PI * (1.05 + 0.83 * i / N), up = -Math.sin(a), e = S + (1 - S) * up; put(top, Math.cos(a) * w * (0.86 + 0.17 * V * e), Math.sin(a) * h * (0.86 + 0.22 * V + T * up) - h * 0.08, c * (0.75 + 0.35 * V * e)); }
  for (const q of [0.86, 0.62]) { const M = Math.round(6.4 * q / L.curl); for (let i = 0; i <= M; i++) { const a = Math.PI * (1.1 + 0.8 * i / M), up = -Math.sin(a); put(top, Math.cos(a) * w * q * 1.02, -h * (0.42 + up * (0.62 * q + 0.1 * V + T * 0.8)), c * 1.15); } }
  const K = Math.round(5.4 / L.curl);
  for (let i = 0; i <= K; i++) { const u = i / K * 2 - 1; put(front, w * (u * 0.76 - 0.02), -h * (0.95 - 0.27 * F - 0.12 * Math.abs(j(5))) + h * 0.16 * u * u, c * (0.72 + 0.2 * V)); }
  return { back, top, front };
}
// Näköisempi piirtotapa (look.fine): mantelisilmät, kulmat lähellä silmiä ja nenä sieraimineen
function fineEyesNose(g, L, expr, { h, k, ey, skin }) {
  const open = { sad: 0.55, effort: 0.55, yell: 1.35, happy: 0.75 }[expr] || 1, lift = expr === 'yell' ? 0.07 : 0;
  for (const s of [-1, 1]) {
    const x = k + s * 0.36 * L.eyeGap, a = 0.2 * L.eye * (s > 0 ? 0.92 : 1), b = 0.125 * L.eye * open;
    const almond = () => { g.beginPath(); g.moveTo(x - a, ey + 0.015); g.bezierCurveTo(x - a * 0.5, ey - b * 1.35, x + a * 0.5, ey - b * 1.35, x + a, ey + 0.01); g.bezierCurveTo(x + a * 0.5, ey + b * 0.95, x - a * 0.5, ey + b * 0.95, x - a, ey + 0.015); g.closePath(); };
    g.fillStyle = '#fbf6ee'; almond(); g.fill(); g.save(); g.clip();
    g.fillStyle = L.eyeCol; ell(g, x + 0.03, ey - 0.005, 0.1 * L.eye, 0.1 * L.eye); g.fill(); g.lineWidth = 0.02; g.strokeStyle = shade(L.eyeCol, -0.5); g.stroke();
    g.fillStyle = '#0c0808'; ell(g, x + 0.035, ey - 0.005, 0.048 * L.eye, 0.048 * L.eye); g.fill(); g.fillStyle = '#fff'; ell(g, x + 0.06, ey - 0.04, 0.024, 0.024); g.fill(); g.restore();
    g.strokeStyle = INK; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - a * 1.08, ey + 0.03); g.bezierCurveTo(x - a * 0.5, ey - b * 1.4, x + a * 0.5, ey - b * 1.4, x + a * 1.08, ey + 0.025); g.stroke();
    g.strokeStyle = shade(skin, -0.42); g.lineWidth = 0.025; g.beginPath(); g.moveTo(x - a * 0.9, ey + 0.04); g.quadraticCurveTo(x, ey + b * 1.05, x + a * 0.9, ey + 0.04); g.stroke();
    g.strokeStyle = shade(skin, -0.24); g.lineWidth = 0.028; g.beginPath(); g.moveTo(x - a * 0.8, ey - b * 0.95 - 0.02); g.quadraticCurveTo(x, ey - b * 1.55 - 0.04, x + a * 0.9, ey - b * 0.8 - 0.02); if (!L.young) { g.moveTo(x - a * 0.8, ey + b + 0.05); g.quadraticCurveTo(x, ey + b + 0.12, x + a * 0.8, ey + b + 0.04); } g.stroke();
    // kulmakarva: sisäpää paksumpi, ulkopää kapenee
    const by = ey - 0.125 * L.eye - 0.12 - lift, tl = L.browTilt + (expr === 'effort' ? 0.3 : expr === 'sad' ? -0.35 : 0), X = (u) => x + s * u, Y = (u, d) => by - u * tl * 0.9 + d, t = 0.045 * L.brow;
    g.fillStyle = L.browCol || shade(L.hairCol, -0.2); g.beginPath(); g.moveTo(X(-0.2), Y(-0.2, -t)); g.quadraticCurveTo(X(0.06), Y(0.06, -0.085 - t), X(0.27), Y(0.27, 0.03)); g.quadraticCurveTo(X(0.06), Y(0.06, -0.03 + t * 0.6), X(-0.2), Y(-0.2, t * 1.3)); g.closePath(); g.fill();
  }
  const ny = h * (0.31 + L.noseY), nw = 0.17 * L.noseW, x = k + 0.03, dk = shade(skin, -0.24), ln = shade(skin, -0.62);
  g.fillStyle = dk; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(k - 0.07, ey - 0.06); g.quadraticCurveTo(k - 0.03, ny - 0.2, x - nw, ny - 0.02); g.quadraticCurveTo(x - nw * 0.4, ny - 0.06, x - nw * 0.25, ny - 0.2); g.quadraticCurveTo(k + 0.02, ey + 0.1, k - 0.07, ey - 0.06); g.fill();
  g.globalAlpha = 0.6; g.fillStyle = shade(skin, 0.35); ell(g, x + 0.035, ny - 0.07, 0.055 * L.nose, 0.05); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = ln; g.lineWidth = 0.045; g.beginPath(); g.moveTo(x - nw * 0.95, ny - 0.1); g.bezierCurveTo(x - nw * 1.35, ny - 0.02, x - nw * 1.15, ny + 0.08, x - nw * 0.7, ny + 0.05); g.quadraticCurveTo(x - nw * 0.3, ny + 0.06, x, ny + 0.1); g.quadraticCurveTo(x + nw * 0.35, ny + 0.06, x + nw * 0.75, ny + 0.05); g.bezierCurveTo(x + nw * 1.2, ny + 0.07, x + nw * 1.3, ny - 0.02, x + nw * 0.95, ny - 0.1); g.stroke();
  g.fillStyle = ln; ell(g, x - nw * 0.5, ny + 0.035, 0.045, 0.024, -0.2); g.fill(); ell(g, x + nw * 0.5, ny + 0.035, 0.04, 0.022, 0.2); g.fill();
  if (L.young) return; // sileä iho: ei silmäpusseja eikä nenänvieruksen uurteita
  g.strokeStyle = shade(skin, -0.22); g.lineWidth = 0.03; g.beginPath(); g.moveTo(x - nw * 1.35, ny + 0.03); g.quadraticCurveTo(x - 0.42, ny + 0.14, x - 0.45, h * (L.beard === 'boxed' ? 0.47 : 0.6)); g.moveTo(x + nw * 1.35, ny + 0.03); g.quadraticCurveTo(x + 0.4, ny + 0.14, x + 0.42, h * (L.beard === 'boxed' ? 0.46 : 0.58)); g.stroke();
}

/* ---------- asennot ----------
 hy lantion korkeus, hx siirto, lean kallistus, tilt pään kallistus,
 f = kauempi jalka, n = lähempi jalka (x, korkeus, varpaiden kulma), a = kauempi käsi, b = lähempi käsi (olkapäästä) */
const POSE = { hy: 0.84, hx: 0, lean: 0.08, tilt: 0, fx: 0.2, fy: 0, fr: 0, nx: -0.2, ny: 0, nr: 0, ax: 0.2, ay: 0.42, bx: 0.12, by: 0.48, rot: 0, sq: 1, th: 0, open: 0, str: 0, back: 0, wig: 0, wph: 0, pin: 0, wr: 0, sho: 0, side: 0, rear: 0 }; // wig = mutkittelun voima, wph = aallon vaihe (look.noodle), pin = sormet supussa ylöspäin, wr = kauemman käden ranteen taitto alas, sho = lähempi olkapää työntyy eteen ja paisuu (−1 = taakse)
export const pose = (o) => ({ ...POSE, ...o });
export function blend(a, b, k) { for (const i in b) a[i] += (b[i] - a[i]) * k; return a; }

// Tatumin heitto: kylki koria kohti. Heittokäsi on koria lähempänä (a) eikä kulje kasvojen yli; tukikäsi (b) irtoaa leuan korkeudella.
// Oikea käsi heittää molempiin suuntiin: oikealle hyökätessä hänet nähdään selkäpuolelta (rear), vasemmalle edestä
function sideShot(p, t, done) {
  const S = (a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  if (t < 0 && !done) { // jarrutus: lantio alas, jalat leveälle ja paino taakse menosuunnasta, pallo suojassa matalalla
    const k = Math.min(1, (t + BRAKE.T) / 0.13), q = k * k * (3 - 2 * k), w = p.lean || 0;
    return pose({ hy: 0.8 - 0.26 * q, hx: -0.1 * w * q, lean: 0.04 - 0.3 * w * q, tilt: 0.1 * w * q, fx: 0.27 + 0.2 * q, nx: -0.27 - 0.17 * q, fr: w > 0.3 ? -0.16 * q : 0, nr: w < -0.3 ? 0.16 * q : 0, side: 1, rear: p.face > 0 ? 1 : 0, ax: 0.16, ay: 0.3, bx: 0.26, by: 0.32 });
  }
  const low = p.brk && !done ? 1 : 0, d = low ? 1 : S(0, 0.14), u = S(0.1, 0.28), e = S(0.33, 0.44), wide = low * (1 - u) * 0.17, feet = { fx: 0.27 + wide, nx: -0.27 - wide, side: 1, rear: p.face > 0 ? 1 : 0 };
  if (done) return pose({ ...feet, hy: 0.92, lean: 0.03, tilt: -0.1, ax: 0.34, ay: -0.6, wr: 1.35 * S(0, 0.12), bx: -0.2, by: 0.62, open: 1 });
  return pose({ ...feet, hy: 0.84 - 0.08 * d - 0.22 * low * (1 - u) + 0.14 * u + 0.02 * e, lean: 0.02, tilt: -0.08, ax: 0.14 + 0.05 * u + 0.12 * e, ay: 0.22 - 0.64 * u - 0.18 * e, bx: 0.26 + 0.1 * u - 0.42 * e, by: 0.24 - 0.22 * u + 0.46 * e });
}
export const poseFor = (p, an, s) => Object.assign(basePose(p, an, s), { wph: an.time * 5 });
// Varpailla seisominen: e = 0 kyykky, 1 kantapäät ylhäällä ja vartalo suorana, pieni huojunta
const toePose = (t, e) => ({ hy: 0.36 + 0.74 * e, hx: -0.14 + 0.15 * e, lean: 0.62 - 0.6 * e + 0.025 * e * Math.sin(t * 16), tilt: -0.42 + 0.26 * e, fx: 0.2 - 0.12 * e, fy: 0.15 * e, fr: 0.85 * e, nx: -0.12 + 0.04 * e, ny: 0.15 * e, nr: 0.05 + 0.8 * e });
function basePose(p, an, s) {
  const { sin, cos, PI } = Math, t = p.t, has = an.has, sp = an.speed, mv = p.moves || {};
  const twoUp = { ax: 0.24, ay: -0.63, bx: -0.04, by: -0.64 }; // kahden käden heitto
  const innocent = { ax: 0.5, ay: 0.52, bx: -0.66, by: 0.54, open: 1 }; // sormet auki, kädet suorina alaviistossa
  const octo = { ax: 0.6, ay: 0.02 + 0.1 * sin(an.time * 3), bx: -0.62, by: 0.04 + 0.1 * cos(an.time * 3), open: 1, wig: 1 }; // lonkerot levällään
  const wide = { hy: 0.68, fx: 0.5, nx: -0.5, fr: -0.08, nr: 0.08, ax: 0.62, ay: 0.3, bx: -0.72, by: 0.34, open: 1 }; // leveä haara-asento, kämmenet auki
  // italialainen puhe käsillä: 1 = sormet supussa edestakaisin, 2 = kädet taivasta kohti
  const w9 = sin(an.time * 15), rant = !an.rant || has ? null : an.rant === 3 ? { lean: 0.06, tilt: -0.3, ax: 0.6, ay: 0.12 + 0.1 * w9, bx: -0.62, by: 0.14 + 0.1 * w9, open: 1 } // kädet levällään: mitä tuo muka oli
    : an.rant === 4 ? { lean: 0.12, tilt: -0.22, ax: 0.6, ay: 0.24, bx: 0.36, by: 0.3 - 0.2 * Math.abs(w9), open: 1 } // läpsii kyynärvarttaan: kädelle löi
    : an.rant === 5 ? { tilt: -0.2, ax: 0.36, ay: -0.62 + 0.04 * w9, open: 1 } // käsi pystyssä, kuvio ilmoille
    : an.rant === 2 ? { tilt: -0.42, ax: 0.42, ay: -0.5 + 0.05 * w9, bx: -0.52, by: -0.46 + 0.05 * w9, open: 1 } : { tilt: -0.2, ax: 0.5, ay: 0.02 + 0.08 * w9, bx: 0.3, by: 0.1 + 0.08 * w9, pin: 1 };
  switch (p.state) {
    case 'pivot': { // jäykkä käännös kolmella raskaalla tömähdyksellä, pallo tiukasti rinnalla ja kyynärpäät leveällä
      const n = Math.min(2, Math.floor(t / PIVOT.stomp)), u = Math.min(1, t / PIVOT.stomp - n), k = Math.min(1, u / 0.55), up = sin(Math.min(1, u / 0.6) * PI);
      const sq = [[1, 0.3], [0.3, -1], [-1, 1]][n], w = sq[0] + (sq[1] - sq[0]) * k;
      return pose({ hy: 0.7 + 0.06 * up, lean: 0.12, tilt: -0.1, fx: 0.46, fy: 0.26 * up, fr: 0.1 * up, nx: -0.34, nr: 0.05, ax: 0.34, ay: 0.06, bx: 0.2, by: 0.1, sq: Math.abs(w) < 0.3 ? (w < 0 ? -0.3 : 0.3) : w }); }
    case 'shoulder': { // vartalo jäykkänä, olkapää edellä puolustajaan, pallo suojassa takakädessä
      const k = t < SHOULDER.hit ? -Math.min(1, t / 0.09) : Math.max(0, 1 - Math.max(0, t - 0.26) / 0.16);
      return pose({ hy: 0.92, hx: 0.12 * k, lean: 0.06 + 0.34 * k, tilt: -0.12 * k, fx: 0.3 + 0.12 * Math.max(0, k), nx: -0.3, nr: 0.45 * Math.max(0, k), ax: -0.12, ay: 0.34, bx: -0.2, by: 0.3 }); }
    case 'fake': { // olkapääkikka: viritys kauas taakse, valtava syöksy olkapää edellä ja paluu ryhtiin kuin mitään ei olisi tapahtunut
      const E = (k) => k * k * (3 - 2 * k), ph = (a, b) => E(Math.min(1, Math.max(0, (t - a) / (b - a)))), c = ph(0, FAKE.cock * 0.75), l = ph(FAKE.cock, FAKE.bite), r = ph(FAKE.back, FAKE.end), m = (a, b2, d) => (a * c + (b2 - a) * l) * (1 - r) + d * r, w = l * (1 - r) * 0.06 * sin(t * 60);
      return pose({ hy: 0.9 - 0.12 * c * (1 - r), hx: m(-0.16, 0.26, 0), lean: 0.04 + m(-0.5, 0.74, 0), tilt: m(0.3, -0.5, -0.05) + w, fx: 0.24 + m(-0.02, 0.4, 0), fy: 0.2 * sin(l * PI), nx: -0.24 - m(0.1, 0.16, 0), nr: 0.6 * l * (1 - r), ax: 0.3, ay: 0.14, bx: 0.24 - 0.2 * l * (1 - r), by: 0.16, sho: m(-1.2, 1.7, 0) + w }); }
    case 'turn': { // pivot: tukijalka (n) pysyy paikallaan, toinen jalka astuu harhautuksen, kiertää ympäri ja astuu läpi
      const E = (k) => k * k * (3 - 2 * k), ph = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
      if (t < TURN.fake) { const k = E(ph(0, TURN.fake * 0.7)); return pose({ hy: 0.74 - 0.06 * k, hx: 0.14 * k, lean: 0.14 + 0.3 * k, tilt: -0.3 * k, fx: 0.24 + 0.36 * k, fy: 0.14 * sin(k * PI), nx: 0, nr: 0.25 * k, ax: 0.36 + 0.2 * k, ay: 0.02 - 0.2 * k, bx: 0.24 + 0.2 * k, by: 0.06 - 0.2 * k }); }
      if (t < TURN.turn) { const w = cos(ph(TURN.fake, TURN.turn) * 2 * PI); return pose({ hy: 0.74, lean: 0.12, tilt: -0.05, fx: 0.36, fy: 0.12, fr: 0.2, nx: 0, nr: 0.35, ax: 0.32, ay: 0.12, bx: 0.2, by: 0.16, sq: Math.abs(w) < 0.3 ? (w < 0 ? -0.3 : 0.3) : w }); }
      const k = E(ph(TURN.turn, TURN.end)); return pose({ hy: 0.74, hx: 0.12 * k, lean: 0.36, tilt: -0.32, fx: 0.36 + 0.3 * k, fy: 0.16 * (1 - k), nx: -0.1 - 0.35 * k, nr: 0.3 + 0.5 * k, ax: 0.46, ay: 0.02, bx: 0.34, by: 0.08 }); }
    case 'bumped': return pose({ hy: 0.8, lean: -0.42, tilt: 0.25, fx: 0.42, fy: 0.2 * Math.max(0, 1 - t * 4), fr: -0.3, nx: -0.12, ax: 0.5, ay: -0.3, bx: -0.35, by: -0.25, open: 1 });
    case 'dip': return pose({ hy: 0.36 + 0.1 * Math.max(0, 1 - t / 0.12), hx: -0.14, lean: 0.62, tilt: -0.42, fx: 0.2, nx: -0.12, nr: 0.05, ax: 0.42, ay: 0.12, bx: 0.3, by: 0.16 }); // syväkyykky
    case 'shot': if (mv.gait === 'low') { const k = Math.min(1, t / 0.16); // jalat pysyvät koukussa ilmassakin
        return pose({ hy: 0.77 + 0.07 * k, lean: 0.06 - 0.1 * k, tilt: -0.14, fx: 0.3, fy: 0.05 * k, fr: 0.35 * k, nx: -0.26, ny: 0.03 * k, nr: 0.5 * k, ax: 0.36 - 0.08 * k, ay: -0.1 - 0.42 * k, bx: 0.24 - 0.12 * k, by: -0.08 - 0.46 * k }); }
      if (mv.shot === 'floater') { // yhden jalan ponnistus vauhdista, pallo työnnetään yhdellä kädellä olalta ylös
        const k = Math.min(1, t / 0.32), e = k * k * (3 - 2 * k);
        return pose({ hy: 0.98, lean: 0.14 - 0.2 * e, tilt: -0.24, fx: 0.3, fy: 0.5 - 0.12 * e, fr: 0.1, nx: -0.2 + 0.1 * e, ny: -0.1, nr: 1.05, ax: 0.42 - 0.1 * e, ay: 0.02 + 0.2 * e, bx: 0.3 - 0.3 * e, by: -0.06 - 0.57 * e }); }
      if (mv.shot === 'planted') return sideShot(p, t); // seisoo lähes sivuttain koriin, pallo otsalle ja siitä siististi ylös oikealla kädellä
      if (mv.shot === 'stiff') { // kuin lankku: polvet eivät jousta, molemmat kädet suorina ylös, jalkaterät tuskin ojentuvat
        const k = Math.min(1, t / 0.2);
        return pose({ hy: 0.96, lean: -0.05, tilt: 0.02, fx: 0.1, fy: 0, fr: 0.12, nx: -0.1, ny: 0, nr: 0.12, ax: 0.4 - 0.3 * k, ay: 0.1 - 0.7 * k, bx: 0.26 - 0.3 * k, by: 0.12 - 0.76 * k, str: k }); }
      if (mv.shot === 'push') { // leveä haara-asento, jalkapohjat maassa: pallo nousee rinnalta suoraan ylös
        const d = Math.min(1, t / 0.12), k = Math.min(1, Math.max(0, (t - 0.12) / 0.2)), e = k * k * (3 - 2 * k);
        return pose({ hy: 0.8 - 0.12 * d + 0.18 * e, lean: 0.12 - 0.12 * e, tilt: -0.12, fx: 0.38, nx: -0.38, ax: 0.4 - 0.08 * e, ay: 0.16 - 0.6 * e, bx: 0.32 - 0.04 * e, by: 0.2 - 0.66 * e }); }
      if (mv.shot === 'behind') { // pallo viedään kahdella kädellä pään taakse, selkä kaarella ja kyynärpäät pystyssä
        const k = Math.min(1, t / 0.16);
        return pose({ hy: 0.94, lean: -0.05 - 0.14 * k, tilt: -0.04, fx: 0.2, fy: -0.04, fr: 0.5, nx: -0.12, ny: 0.06, nr: 0.8, ax: 0.2 - 0.46 * k, ay: -0.5 + 0.04 * k, bx: 0.06 - 0.38 * k, by: -0.52 + 0.08 * k, back: t > 0.07 ? 1 : 0 }); }
      if (mv.shot === 'low') { const e = Math.min(1, t / 0.2); // työntö rinnalta leuan alta, jalat tuskin irti maasta
        return pose({ hy: 0.8 + 0.12 * e, lean: 0.12 - 0.08 * e, tilt: -0.16, fx: 0.16, fy: -0.03 * e, fr: 0.35 * e, nx: -0.16, ny: -0.03 * e, nr: 0.4 * e, ax: 0.32 + 0.16 * e, ay: 0.24 - 0.12 * e, bx: 0.16 + 0.2 * e, by: 0.26 - 0.12 * e }); }
      if (mv.shot === 'brow') { // pallo otsalle, suora ryhti ja nilkat ojennettuina
        const k = Math.min(1, t / 0.14), e = k * k * (3 - 2 * k);
        return pose({ hy: 0.86 + 0.12 * e, lean: -0.03, tilt: -0.08, fx: 0.08, fy: -0.06 * e, fr: 0.9 * e, nx: -0.06, ny: -0.08 * e, nr: 0.95 * e, ax: 0.42 - 0.07 * e, ay: 0.12 - 0.54 * e, bx: 0.36 - 0.04 * e, by: 0.16 - 0.58 * e }); }
      if (mv.shot === 'squat') { const u = Math.min(1, t / 0.2), e = u * u * (3 - 2 * u); // nousu kyykystä varpaille, jalat pysyvät maassa
        return pose({ ...toePose(t, e), ax: 0.42 - 0.16 * e, ay: 0.12 - 0.66 * e, bx: 0.3 - 0.18 * e, by: 0.16 - 0.72 * e }); }
      return p.vz > 0 || p.t < 0.1
      ? pose({ hy: 0.95, lean: -0.06, tilt: -0.12, fx: 0.12, fy: -0.06, fr: 0.6, nx: -0.1, ny: -0.12, nr: 0.7, ax: 0.26, ay: -0.5, bx: 0.12, by: -0.52 })
      : pose({ hy: 0.93, lean: -0.1, tilt: -0.1, fx: 0.16, fy: 0.02, fr: 0.4, nx: -0.08, ny: 0.05, nr: 0.5, ax: 0.28, ay: -0.52, bx: 0.1, by: -0.55 });
    case 'layup': if (mv.finish === 'bag') { const k = Math.min(1, t / (BAG.T * 0.6)); // suora käsi vie pallon renkaan yläpuolelle
        return pose({ hy: 0.96, lean: 0.06, tilt: -0.22, fx: 0.14, fy: 0.02, fr: 0.2, nx: -0.12, ny: 0, nr: 0.3, ax: 0.36, ay: 0.2, bx: 0.3 - 0.2 * k, by: 0.1 - 0.74 * k, str: 1 }); }
      if (mv.finish === 'hook') { const a = (0.62 + 1.12 * Math.min(1, t / HOOK_T)) * PI; // suora käsi kiertää alhaalta takaa sivukautta eteen
      return pose({ hy: 0.95, lean: -0.1 + 0.25 * Math.min(1, t / HOOK_T), tilt: -0.15, fx: 0.24, fy: 0.3, fr: 0.2, nx: -0.14, ny: -0.1, nr: 0.9, ax: 0.42, ay: 0.02, bx: cos(a) * 0.66 - 0.05, by: sin(a) * 0.46, str: 1 }); }
      if (mv.finish === 'tentacle') return pose({ hy: 0.96, lean: 0.1, tilt: -0.25, fx: 0.26, fy: 0.34, fr: 0.2, nx: -0.2, ny: -0.08, nr: 0.9, ax: -0.42, ay: -0.2 + 0.12 * sin(t * 14), bx: 0.34, by: 0.12, wig: 1 }); // varsinainen venytys: reach
      if (mv.finish === 'scoop') { const u = Math.min(1, t / SCOOP_T), e = u * u * (3 - 2 * u); // käsi heilahtaa alhaalta eteen ja ylös kämmen ylöspäin
        return pose({ hy: 0.86 + 0.06 * e, lean: 0.34 - 0.3 * e, tilt: -0.2 - 0.12 * e, fx: 0.32, fy: 0.12 + 0.12 * e, fr: 0.1, nx: -0.26, ny: -0.02, nr: 0.7, ax: 0.42, ay: -0.1 + 0.2 * e, bx: -0.12 + 0.62 * e, by: 0.6 - 0.62 * e * e, str: 0.85 }); }
      if (mv.drive === 'barge') return pose({ hy: 0.97, lean: 0.24, tilt: -0.24, fx: -0.2, fy: -0.08, fr: 1.05, nx: 0.32, ny: 0.74 * mv.knee, nr: 0.3, ax: 0.52, ay: -0.02, bx: 0.28, by: -0.6 }); // eteenpäin nojaten, vapaa käsi raivaa tilaa
      if (mv.knee) return pose({ hy: 0.97, lean: 0.02, tilt: -0.2, fx: -0.06, fy: -0.12, fr: 1, nx: 0.3, ny: 0.74 * mv.knee, nr: 0.35, ...(mv.finish === 2 ? twoUp : { ax: 0.35, ay: 0.05, bx: 0.3, by: -0.6 }) });
      if (mv.finish === 'power') return pose({ hy: 0.95, lean: 0.06, tilt: -0.2, fx: 0.2, fy: -0.04, fr: 0.5, nx: -0.22, ny: -0.08, nr: 0.6, ...twoUp }); // jalat jäykkinä, molemmat kädet ylös
      return pose({ hy: 0.95, lean: 0.12, tilt: -0.2, fx: 0.22, fy: 0.42, fr: 0.2, nx: -0.18, ny: -0.1, nr: 0.9, ax: 0.35, ay: 0.05, bx: 0.3, by: -0.6 });
    case 'follow': if (p.plant === 2) { const k = Math.min(1, t / 0.12); // ranne taittuu ja käsi jää ylös, jalat yhä maassa
        return pose({ hy: 0.85, lean: 0.06, tilt: -0.16, fx: 0.38, nx: -0.38, ax: 0.48, ay: -0.52, bx: 0.16, by: 0.36, wr: 1.7 * k, open: 1 }); }
      if (p.plant) return sideShot(p, t, true); // oikea käsi jää ylös, ranne taittuu ja jalat pysyvät maassa
      if (mv.shot === 'squat' && s.ball?.kind === 'jump' && s.ball.by === p.i) return pose({ ...toePose(t + 0.3, 1), ax: 0.34, ay: -0.5, bx: 0.26, by: -0.6, open: 1, str: 0.6 }); // jää varpailleen seisomaan
      if (mv.gait === 'low' && s.ball?.kind === 'jump' && s.ball.by === p.i) return pose({ hy: 0.8, lean: 0.02, tilt: -0.16, fx: 0.26, fr: 0.25, nx: -0.22, nr: 0.35, ax: 0.42, ay: -0.3, bx: 0.36, by: -0.56, wr: 0.8 });
      if (mv.shot === 'stiff' && s.ball?.kind === 'jump' && s.ball.by === p.i) return pose({ hy: 0.96, lean: -0.03, tilt: -0.06, fx: 0.1, fr: 0.1, nx: -0.1, nr: 0.1, ax: 0.26, ay: -0.6, bx: 0, by: -0.66, open: 1, str: 1 }); // kädet jäävät tönkkönä ylös
      if (mv.finish === 'bag' && s.ball?.kind === 'layup' && s.ball.by === p.i) return pose({ hy: 0.96, lean: 0.1, tilt: -0.2, fx: 0.14, fr: 0.15, nx: -0.12, nr: 0.2, ax: 0.36, ay: 0.24, bx: 0.3, by: -0.6, str: 1, open: 1 }); // käsi jää renkaan päälle
      if (mv.shot === 'brow' && s.ball?.kind === 'jump' && s.ball.by === p.i) return pose({ hy: 0.98, lean: 0.02, tilt: -0.2, fx: 0.06, fy: -0.05, fr: 0.9, nx: -0.05, ny: -0.06, nr: 0.95, ax: 0.4, ay: -0.6, bx: 0.36, by: -0.04, wr: 1.4 }); // käsi jää ylös, ranne taittuu
      if (mv.shot === 'floater' && s.ball?.kind === 'float' && s.ball.by === p.i) return pose({ hy: 0.96, lean: -0.06, tilt: -0.24, fx: 0.24, fy: 0.24, fr: 0.2, nx: -0.12, ny: -0.04, nr: 0.8, ax: 0.38, ay: 0.3, bx: 0.02, by: -0.66, str: 0.8, open: 1 }); // käsi jää ylös
      if (mv.shot === 'behind' && s.ball?.kind === 'jump' && s.ball.by === p.i) return pose({ hy: 0.94, lean: 0.14, tilt: -0.2, fx: 0.18, fy: 0, fr: 0.4, nx: -0.16, ny: 0.04, nr: 0.7, ax: 0.48, ay: -0.46, bx: 0.42, by: -0.5, open: 1, str: 0.5 }); // molemmat kädet saattavat pallon eteen
      if (mv.finish === 'hook' && s.ball?.kind === 'layup' && s.ball.by === p.i) return pose({ hy: 0.94, lean: 0.18, tilt: -0.2, fx: 0.18, fy: 0.05, fr: 0.4, nx: -0.14, ny: 0.02, nr: 0.7, ax: 0.35, ay: 0.15, bx: 0.52, by: -0.2, str: 1, open: 1 });
      if (s.ball?.by === p.i && mv.finish === 'scoop' && s.ball.kind === 'layup') return pose({ hy: 0.93, lean: -0.02, tilt: -0.32, fx: 0.22, fy: 0.1, fr: 0.2, nx: -0.2, ny: 0, nr: 0.6, ax: 0.36, ay: 0.2, bx: 0.46, by: -0.4, str: 0.9, open: 1 });
      if (s.ball?.by === p.i && mv.shot === 'low' && s.ball.kind === 'jump') return pose({ hy: 0.92, lean: 0.04, tilt: -0.16, fx: 0.15, fr: 0.25, nx: -0.16, nr: 0.3, ax: 0.58, ay: -0.1, bx: 0.46, by: -0.08, open: 1 });
      if (mv.finish === 'power' && s.ball?.kind === 'layup' && s.ball.by === p.i) return pose({ hy: 0.94, tilt: -0.15, fx: 0.24, fr: 0.3, nx: -0.24, nr: 0.4, ...twoUp, open: 1 });
      if (mv.finish === 2 && s.ball?.kind === 'layup' && s.ball.by === p.i) return pose({ hy: 0.95, tilt: -0.15, fx: -0.04, fy: -0.05, fr: 0.8, nx: 0.28, ny: 0.35, nr: 0.3, ...twoUp, open: 1 });
      return pose({ hy: 0.93, lean: 0, tilt: -0.1, fx: 0.14, fy: 0, fr: 0.5, nx: -0.12, ny: 0.02, nr: 0.6, ax: 0.32, ay: -0.2, bx: 0.38, by: -0.5 });
    case 'block': return pose({ hy: 0.97, lean: 0.05, tilt: -0.2, fx: 0.1, fy: -0.08, fr: 0.8, nx: -0.22, ny: 0.15, nr: 1, ax: 0.2, ay: -0.62, bx: 0.32, by: -0.58 });
    case 'passing': return pose({ hy: 0.8, lean: 0.25, fx: 0.32, nx: -0.28, nr: 0.3, ax: 0.62, ay: 0.02, bx: 0.6, by: 0.08 });
    case 'steal': return pose({ hy: 0.72, lean: 0.4, tilt: -0.2, fx: 0.42, nx: -0.32, nr: 0.4, ax: 0.35, ay: 0.4, bx: 0.66, by: 0.15 });
    case 'thumb': return t < 0.2 ? pose({ hy: 0.82, lean: -0.02, tilt: -0.1, fx: 0.3, nx: -0.3, ax: -0.1, ay: 0.45, bx: 0.46, by: 0.36 - 0.28 * Math.min(1, t / 0.07), th: 1.3 * Math.min(1, Math.max(0, (t - 0.06) / 0.06)) }) // peukalo pystyyn
      : t < 0.36 ? pose({ hy: 0.55, lean: 0.3, tilt: -0.35, fx: 0.36, nx: -0.4, nr: 0.4, ax: -0.25, ay: 0.38, bx: 0.6, by: 0.4, th: 1 }) // kyykkyyn
      : pose({ hy: 0.86, lean: -0.1, tilt: -0.35, ...innocent }); // enhän minä mitään
    case 'poked': if (has) return pose({ hy: 0.82, lean: 0.12, ax: 0.4, ay: 0.2, bx: 0.36, by: 0.24, fx: 0.32, nx: -0.32 });
      return pose({ hy: 0.97, lean: -0.22, tilt: -0.2, fx: 0.32, fy: 0.3, fr: -0.3, nx: -0.3, ny: 0.32, nr: 0.6, ax: 0.42, ay: -0.48, bx: -0.3, by: 0.3 });
    case 'shove': return pose({ hy: 0.76, lean: 0.5, tilt: -0.35, fx: 0.42, nx: -0.45, nr: 0.7, ax: 0.62, ay: -0.02, bx: 0.64, by: 0.06 });
    case 'fallen': {
      const up = p.dur - t;
      if (up < 0.28) return pose({ hy: 0.5, lean: 0.55, fx: 0.25, nx: -0.2, ax: 0.35, ay: 0.4, bx: 0.3, by: 0.45, rot: 0 });
      return pose({ hy: 0.7, lean: -0.15, tilt: 0.3, fx: 0.35, fy: 0.25 + 0.1 * sin(t * 12), fr: -0.5, nx: 0.1, ny: 0.1, nr: -0.4, ax: -0.3, ay: -0.45, bx: 0.45, by: -0.35, rot: -1.45 });
    }
    case 'spin': return pose({ hy: 0.76, lean: 0.2, fx: 0.2, nx: -0.2, ax: 0.35, ay: 0.25, bx: 0.3, by: 0.35, sq: cos(t / 0.34 * TAU) });
    case 'hang': if (p.dk?.big) { const w = sin(Math.min(1, t / 0.7) * PI), b = sin(t * 9); // heiluu renkaassa ja nostaa polvet rintaan
        return pose({ hy: 0.98, lean: -0.3 * w + 0.12 * b, tilt: -0.1, fx: 0.4 + 0.12 * w, fy: 0.25 + 0.4 * w, fr: 0.1, nx: 0.26 + 0.2 * w, ny: 0.15 + 0.42 * w, nr: 0.2, ax: 0.42, ay: -0.62, bx: 0.36, by: -0.62 }); }
      return pose({ hy: 0.98, lean: 0.1 + 0.1 * sin(t * 14), tilt: 0, fx: 0.42, fy: 0.3, fr: 0.2, nx: 0.3, ny: 0.2, nr: 0.3, ax: 0.42, ay: -0.62, bx: 0.36, by: -0.62 });
    case 'dunk': {
      const k = p.dk, u = Math.min(1, t / k.T), c = u > 0.8;
      if (u < 0.12) return pose({ hy: 0.78, lean: 0.25, fx: 0.3, fy: 0.2, nx: -0.35, nr: 0.7, ax: 0.35, ay: 0.3, bx: 0.3, by: 0.4 });
      if (k.big) { // tykkidonkit
        const E = (x) => x * x * (3 - 2 * x), ph = (a, b) => E(Math.min(1, Math.max(0, (u - a) / (b - a)))), bent = { hy: 0.97, fx: -0.3, fy: 0.04, fr: 1.15, nx: 0.3, ny: 0.74 * mv.knee, nr: 0.3 };
        if (k.kind === 'cannon') { const l = ph(0.12, 0.45), f = ph(0.8, 0.95); // vapaa käsi tähtää koriin, pallo ladataan suoralla kädellä kauas taakse
          return pose({ ...bent, lean: 0.1 - 0.42 * l + 0.8 * f, tilt: -0.1 + 0.05 * f, ax: 0.54 - 0.5 * f, ay: -0.3 + 0.55 * f, bx: 0.2 - 0.88 * l + 1.2 * f, by: 0.1 - 0.42 * l + 0.0 * f - (f > 0 && f < 1 ? 0.3 * sin(f * PI) : 0), str: 1 }); }
        if (k.kind === 'legs') { const d = ph(0.14, 0.42), r = ph(0.5, 0.74), f = ph(0.82, 0.95); // lähikäsi vie pallon reiden alta kaukaisempaan käteen
          return pose({ hy: 0.96, lean: 0.05 + 0.5 * d * (1 - r) + 0.35 * f, tilt: -0.2 * r, fx: -0.22 + 0.1 * r, fy: 0.02 + 0.2 * d, fr: 1, nx: 0.46, ny: 0.3 + 0.42 * d * (1 - 0.5 * r), nr: 0.1, bx: 0.42 - 0.2 * d - 0.5 * r, by: -0.35 + 0.92 * d - 0.75 * r, ax: 0.5 - 0.14 * d - 0.4 * r + 0.5 * f, ay: 0.55 - 1.2 * r + 0.25 * f }); }
        if (k.kind === 'twister') { const f = ph(0.8, 0.95), w = cos(ph(0.1, 0.84) * 2 * TAU); // kaksi täyttä kierrosta pallo yhdessä kädessä
          return pose({ hy: 0.97, lean: 0.38 * f, tilt: -0.1, fx: -0.24, fy: 0.3, fr: 1.1, nx: 0.28, ny: 0.74 * mv.knee, nr: 0.3, ax: 0.52 - 0.2 * f, ay: 0.0 + 0.2 * f, bx: 0.04 + 0.48 * f, by: -0.66 + 0.26 * f, str: 1 - f, sq: f ? 1 : Math.abs(w) < 0.3 ? (w < 0 ? -0.3 : 0.3) : w }); }
        const c0 = ph(0.12, 0.26), o = ph(0.64, 0.8), f = ph(0.84, 0.95), q = c0 * (1 - o); // voltti kerässä, avaus ja kahden käden isku
        return pose({ hy: 0.92, lean: 0.1 + 0.5 * q - 0.2 * o + 0.5 * f, tilt: 0.35 * q, fx: 0.2 + 0.22 * q, fy: 0.62 * q + 0.1 * o, fr: 0.6 * o, nx: 0.1 + 0.26 * q - 0.2 * o, ny: 0.55 * q + 0.25 * o, nr: 0.8 * o, ax: 0.36 - 0.3 * o + 0.42 * f, ay: 0.1 - 0.75 * o + 0.24 * f, bx: 0.3 - 0.32 * o + 0.5 * f, by: 0.14 - 0.78 * o + 0.24 * f, rot: ph(0.14, 0.76) * TAU });
      }
      const legs = { hy: 0.95, fx: 0.32, fy: 0.45, fr: 0.1, nx: -0.35, ny: 0.38, nr: 1.1 };
      if (mv.knee) Object.assign(legs, { hy: 0.97, fx: -0.1, fy: -0.12, fr: 1, nx: 0.3, ny: 0.74, nr: 0.35 });
      if (c) return pose({ ...legs, lean: 0.35, ax: k.kind === 'twohand' ? 0.5 : 0.2, ay: k.kind === 'twohand' ? -0.42 : 0.3, bx: 0.52, by: -0.4 });
      if (k.kind === 'twohand') return pose({ ...legs, lean: -0.15, tilt: -0.1, ax: 0.05, ay: -0.66, bx: -0.05, by: -0.64 });
      if (k.kind === 'windmill') { const a = 0.6 - ((u - 0.12) / 0.68) * TAU * 0.95; return pose({ ...legs, lean: 0.05, ax: 0.4, ay: 0.0, bx: cos(a) * 0.62, by: -sin(a) * -0.62 }); }
      if (k.kind === 'spin') return pose({ ...legs, lean: 0, ax: 0.12, ay: -0.62, bx: 0.02, by: -0.64, sq: cos(((u - 0.12) / 0.68) * TAU) });
      if (k.kind === 'heli') return pose({ ...legs, lean: -0.1, ax: 0.1, ay: -0.62, bx: 0, by: -0.62, rot: ((u - 0.12) / 0.68) * TAU * (k.far > 0.9 ? 1 : 0) });
      return pose({ ...legs, lean: -0.12, tilt: -0.05, ax: 0.5, ay: -0.05, bx: -0.18, by: -0.6 });
    }
  }
  if (p.z > 0.02) return pose({ hy: 0.94, fx: 0.15, fr: 0.5, nx: -0.12, nr: 0.6, ax: 0.35, ay: 0, bx: 0.3, by: 0.1 });
  if (an.star) { // kumartaa yleisölle ja nauttii: lonkerot levällään, leuka pystyssä
    const u = (an.time * 0.9) % 2, bow = u > 1.3 && !an.tight ? sin((u - 1.3) / 0.7 * PI) : 0;
    const w = an.tight ? 0.6 : 1; // valikon kapeassa kortissa ei kumarreta
    return pose({ hy: 0.86, lean: -0.16 * w + 0.75 * bow, tilt: -0.28 + 0.4 * bow, fx: 0.24, nx: -0.2, ax: 0.6 * w - 0.2 * bow, ay: -0.34 + 0.5 * bow + 0.08 * sin(an.time * 6), bx: -0.6 * w + 0.3 * bow, by: -0.32 + 0.4 * bow - 0.08 * sin(an.time * 6), open: 1, wig: 1.2 }); }
  if (rant && mv.gait === 'low' && sp <= 0.8) { const b = Math.max(0, sin(an.time * 11)); return pose({ hy: 0.76 + 0.02 * w9, fx: 0.3, fy: 0.16 * b, nx: -0.26, ...rant }); } // polkee jalkaa
  if (rant && mv.gait !== 'low') return pose({ hy: 0.83 + 0.015 * w9, lean: -0.04, fx: 0.22, nx: -0.22, ...rant });
  if (an.cheer && mv.gait === 'low') { const b = Math.abs(sin(an.time * 8)); return pose({ hy: 0.75 + b * 0.05, lean: 0.06, tilt: -0.2, fx: 0.32, nx: -0.28, ax: 0.42, ay: -0.1 - 0.12 * b, bx: -0.5, by: -0.08 - 0.12 * b }); } // karjuu nyrkit pystyssä haara-asennossa
  if (an.cheer && (an.plain || mv.plain)) { const k = 0.02 * sin(an.time * 5); return pose({ hy: 0.84, lean: 0.02, tilt: -0.04 + k * 2, fx: 0.16, nx: -0.16, ax: 0.1, ay: 0.5, bx: 0.42, by: -0.1 + k, th: 1.5 }); } // pieni peukku, ei muuta
  if (an.cheer && (an.wide || mv.rant)) { const b = Math.abs(sin(an.time * 9)); return pose({ hy: 0.86 + b * 0.07, lean: -0.06, tilt: -0.12, fx: 0.22, nx: -0.22, ax: 0.44, ay: -0.44 - 0.08 * b, bx: -0.54, by: -0.4 - 0.08 * b, open: 1 }); } // kädet levällään
  if (an.cheer) { const b = Math.abs(sin(an.time * 9)); return pose({ hy: 0.86 + b * 0.07, lean: -0.08, tilt: -0.15, ax: 0.15 + 0.1 * b, ay: -0.55, bx: an.cheer > 1 ? 0.3 : 0.1, by: an.cheer > 1 ? 0.0 : -0.6 }); }
  if (an.sad) return pose({ hy: 0.8, lean: 0.35, tilt: 0.4, ax: 0.1, ay: 0.55, bx: 0.05, by: 0.55 });
  if (sp > 0.8 && mv.drive === 'tank') { // tankki: etukeno, matalat raskaat askeleet, vapaa käsi raivaa tietä
    const f = an.phase * 0.8, fast = Math.min(1, sp / 6), m = has ? Math.max(0.35, p.mom || 0) : 0.2, st = 0.26 + 0.12 * fast;
    const foot = (a) => [cos(a) * st + 0.02, Math.max(0, sin(a)) * (0.13 + 0.09 * fast), sin(a) > 0 && cos(a) < 0 ? 0.45 : 0], F = foot(f), N = foot(f + PI), thud = 0.045 * Math.abs(cos(f));
    if (an.def && fast < 0.85) return pose({ ...wide, hy: 0.68 + 0.03 * cos(2 * f), lean: 0.1, tilt: -0.1, fx: 0.42 + 0.12 * cos(f), fy: Math.max(0, sin(f)) * 0.12, nx: -0.42 + 0.12 * cos(f), ny: Math.max(0, -sin(f)) * 0.12 });
    return pose({ hy: 0.76 - thud, lean: 0.16 + 0.34 * m, tilt: 0.02 - 0.1 * m, fx: F[0], fy: F[1], fr: F[2], nx: N[0], ny: N[1], nr: N[2],
      ax: has ? 0.5 : 0.22 + cos(f + PI) * 0.16, ay: has ? -0.04 + thud : 0.24, bx: has ? 0.32 : 0.1 + cos(f) * 0.16, by: has ? an.dribY : 0.26 });
  }
  if (sp > 0.8 && mv.gait === 'low') { // lantio matalalla, polvet koukussa ja leveät askeleet; vartalo ei pompi
    const f = an.phase * 0.95, fast = Math.min(1, sp / 7), stp = 0.28 + 0.14 * fast, foot = (a) => [cos(a) * stp + 0.04, Math.max(0, sin(a)) * (0.1 + 0.1 * fast), sin(a) > 0 && cos(a) < 0 ? 0.5 * fast : 0], F = foot(f), N = foot(f + PI);
    if (an.def && fast < 0.85) return pose({ hy: 0.7, lean: 0.14, tilt: -0.14, fx: 0.38 + 0.12 * cos(f), fy: F[1] * 0.7, nx: -0.34 + 0.12 * cos(f), ny: N[1] * 0.7, ax: 0.58, ay: -0.12, bx: 0.52, by: 0.12, open: 1, ...rant });
    return pose({ hy: 0.73 + 0.012 * cos(2 * f), lean: 0.24 + 0.14 * fast, tilt: -0.14, fx: F[0], fy: F[1], fr: F[2], nx: N[0], ny: N[1], nr: N[2], ax: has ? 0.5 : 0.24 + cos(f + PI) * 0.2, ay: has ? 0.06 : 0.22, bx: has ? 0.34 : 0.12 + cos(f) * 0.2, by: has ? an.dribY : 0.26, ...rant });
  }
  if (sp > 0.8 && mv.gait === 'stiff') { // kankea kulku: polvet melkein suorina, selkä pystyssä, vartalo heiluu puolelta toiselle ja kädet riippuvat
    const f = an.phase * 0.8, fast = Math.min(1, sp / 7), stp = 0.24 + 0.16 * fast, foot = (a) => [cos(a) * stp, Math.max(0, sin(a)) * (0.06 + 0.06 * fast), cos(a) > 0.4 ? -0.28 : cos(a) < -0.4 ? 0.4 : 0], F = foot(f), N = foot(f + PI);
    return pose({ hy: 0.945 - 0.055 * Math.abs(cos(f)), lean: 0.03 + 0.05 * fast + 0.04 * sin(f), tilt: 0.02, fx: F[0], fy: F[1], fr: F[2], nx: N[0], ny: N[1], nr: N[2], ax: has ? 0.2 : 0.06 + cos(f + PI) * 0.2, ay: has ? 0.32 : 0.52, bx: has ? 0.38 : 0.02 + cos(f) * 0.2, by: has ? an.dribY : 0.54, str: has ? 0 : 0.7 });
  }
  if (sp > 0.8 && mv.gait === 'block') { // jääkaappi kävelee: vartalo keinuu yhtenä kappaleena, haara-asento, kyynärpäät irti kyljistä
    const f = an.phase * 0.75, fast = Math.min(1, sp / 6.5), stp = 0.2 + 0.12 * fast, foot = (a) => [cos(a) * stp, Math.max(0, sin(a)) * (0.09 + 0.07 * fast), sin(a) > 0 ? -0.1 : 0], F = foot(f), N = foot(f + PI), rock = sin(f);
    return pose({ hy: 0.88 + 0.03 * Math.abs(rock), lean: 0.1 + 0.05 * fast + 0.11 * rock, tilt: -0.02 - 0.08 * rock, fx: F[0] + 0.08, fy: F[1], fr: F[2], nx: N[0] - 0.08, ny: N[1], nr: N[2], ax: 0.36, ay: 0.24 - 0.05 * rock, bx: has ? 0.4 : -0.06, by: has ? an.dribY : 0.4 + 0.05 * rock, sho: 0.3 * rock });
  }
  if (sp > 0.8 && mv.gait === 'steady') { // tasainen kulku: vartalo pysyy samalla korkeudella, jalat liukuvat matalalla
    const f = an.phase * 1.1, fast = Math.min(1, sp / 7), stp = 0.2 + 0.14 * fast, foot = (a) => [cos(a) * stp, Math.max(0, sin(a)) * (0.05 + 0.05 * fast), sin(a) > 0 && cos(a) < 0 ? 0.35 * fast : 0], F = foot(f), N = foot(f + PI);
    return pose({ hy: 0.82, lean: 0.08 + 0.08 * fast, tilt: -0.05, fx: F[0], fy: F[1], fr: F[2], nx: N[0], ny: N[1], nr: N[2], ax: has ? 0.3 : 0.2 + cos(f + PI) * 0.1, ay: 0.2, bx: has ? 0.38 : 0.16 + cos(f) * 0.1, by: has ? an.dribY : 0.24 });
  }
  if (sp > 0.8 && has && mv.drive === 'barge') { // puskee: etukeno, olkapää ja vapaa käsi edellä
    const f = an.phase, fast = Math.min(1, sp / 7.5), st = 0.26 + 0.24 * fast, foot = (a) => [cos(a) * st - 0.05, Math.max(0, sin(a)) * (0.14 + 0.28 * fast), sin(a) > 0 && cos(a) < 0.3 ? 0.9 * fast : -0.12], F = foot(f), N = foot(f + PI), k = p.push > 0 ? 1 : 0;
    return pose({ hy: 0.77 + 0.03 * cos(2 * f), lean: 0.2 + 0.28 * fast + 0.12 * k, tilt: -0.16 * fast, fx: F[0], fy: F[1], fr: F[2], nx: N[0], ny: N[1], nr: N[2], ax: 0.46 + 0.14 * k, ay: 0.1 - 0.16 * k, bx: 0.42, by: an.dribY, sho: 0.2 + 0.65 * k });
  }
  if (sp > 0.8) { // juoksu
    const f = an.phase, fast = Math.min(1, sp / 7.5), st = 0.24 + 0.24 * fast, lift = 0.14 + 0.26 * fast;
    const foot = (a) => [cos(a) * st - 0.05, Math.max(0, sin(a)) * lift + (cos(a) < -0.5 ? 0.05 : 0), sin(a) > 0 ? 0.9 * fast * (cos(a) < 0.3 ? 1 : 0) : -0.15];
    const F = foot(f), N = foot(f + PI), dr = has;
    return pose({ hy: 0.8 + 0.035 * cos(2 * f), lean: 0.12 + 0.24 * fast, tilt: -0.12 * fast, fx: F[0], fy: F[1], fr: F[2], nx: N[0], ny: N[1], nr: N[2],
      ax: 0.1 + cos(f + PI) * 0.3, ay: 0.3 - 0.12 * Math.abs(cos(f)), bx: dr ? 0.42 : 0.1 + cos(f) * 0.3, by: dr ? an.dribY : 0.3 - 0.12 * Math.abs(cos(f)), ...(an.def && mv.guard === 'innocent' && fast < 0.85 ? innocent : an.def && mv.guard === 'tentacle' ? octo : {}), ...rant });
  }
  const br = sin(an.time * 3 + p.i) * 0.012;
  if (mv.gait === 'stiff' && !an.cheer) return has ? pose({ hy: 0.94 + br * 0.6, lean: 0.08, tilt: 0.02, fx: 0.18, nx: -0.16, ax: 0.24, ay: 0.3, bx: 0.36, by: an.dribY }) // seisoo suorana kuin seiväs
    : an.def ? pose({ hy: 0.93 + br * 0.6, lean: 0.03, fx: 0.24, nx: -0.24, ax: 0.5, ay: -0.32, bx: -0.36, by: 0.36, open: 1 }) : pose({ hy: 0.95 + br * 0.5, lean: 0.01, ax: 0.1, ay: 0.55, bx: 0.02, by: 0.57, fx: 0.12, nx: -0.12 });
  if (mv.gait === 'low') return has ? pose({ hy: 0.72 + br, lean: 0.24, tilt: -0.16, fx: 0.33, nx: -0.24, nr: 0.1, ax: 0.44, ay: 0.08, bx: 0.36, by: an.dribY })
    : an.def ? pose({ hy: 0.69 + br * 2, lean: 0.14, tilt: -0.14, fx: 0.4, nx: -0.36, fr: -0.05, nr: 0.08, ax: 0.58, ay: -0.14, bx: 0.52, by: 0.12, open: 1 }) : pose({ hy: 0.76 + br, lean: 0.12, tilt: -0.08, fx: 0.27, nx: -0.22, ax: 0.32, ay: 0.32, bx: 0.02, by: 0.42 });
  if (mv.gait === 'block' && !an.cheer) return has ? pose({ hy: 0.88 + br * 0.6, lean: 0.12, tilt: -0.04, fx: 0.26, nx: -0.24, ax: 0.36, ay: 0.22, bx: 0.38, by: an.dribY })
    : an.def ? pose({ hy: 0.84 + br, lean: 0.1, tilt: -0.06, fx: 0.32, nx: -0.32, ax: 0.5, ay: 0.06, bx: -0.42, by: 0.2, open: 1 }) : pose({ hy: 0.9 + br * 0.5, lean: 0.04, ax: 0.28, ay: 0.4, bx: -0.14, by: 0.44, fx: 0.2, nx: -0.2 });
  if (has) return pose({ hy: 0.76 + br, lean: 0.22, tilt: -0.12, fx: 0.3, nx: -0.24, nr: 0.15, ax: 0.32, ay: 0.22, bx: 0.36, by: an.dribY });
  if (an.def && mv.guard === 'innocent') return pose({ hy: 0.79 + br * 2, lean: 0.06, tilt: -0.12, fx: 0.32, nx: -0.32, nr: 0.05, ...innocent });
  if (an.def && mv.guard === 'tentacle') return pose({ hy: 0.74 + br * 2, lean: 0.14, tilt: -0.12, fx: 0.34, nx: -0.34, nr: 0.08, ...octo });
  if (an.def && mv.guard === 'wide') return pose({ ...wide, hy: 0.66 + br * 2, lean: 0.14, tilt: -0.12 });
  if (an.def) return pose({ hy: 0.72 + br * 2, lean: 0.28, tilt: -0.2, fx: 0.34, nx: -0.34, nr: 0.1, ax: 0.48, ay: -0.02, bx: 0.36, by: 0.22 });
  return pose({ hy: 0.83 + br, lean: 0.1, ax: 0.24, ay: 0.34, bx: 0.16, by: 0.42, fx: 0.2, nx: -0.2 });
}

/* ---------- vartalo ---------- */
function ik(ax, ay, bx, by, l1, l2, sgn) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.001; const max = (l1 + l2) * 0.995;
  if (d > max) { bx = ax + (dx / d) * max; by = ay + (dy / d) * max; dx = bx - ax; dy = by - ay; d = max; }
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * sgn, b = Math.atan2(dy, dx) + a;
  return [ax + Math.cos(b) * l1, ay + Math.sin(b) * l1, bx, by];
}
function taper(g, ax, ay, bx, by, ra, rb) {
  const a = Math.atan2(by - ay, bx - ax);
  g.moveTo(ax + Math.cos(a + 1.571) * ra, ay + Math.sin(a + 1.571) * ra);
  g.arc(ax, ay, ra, a + 1.571, a - 1.571); g.arc(bx, by, rb, a - 1.571, a + 1.571); g.closePath();
}
function limb(g, segs, col, lw = 0.045, blobs = []) { // blobs = lihakset: [x, y, rx, ry, kulma]
  g.beginPath(); for (const q of segs) taper(g, ...q); for (const [x, y, rx, ry, r] of blobs) { g.moveTo(x + Math.cos(r) * rx, y + Math.sin(r) * rx); g.ellipse(x, y, rx, ry, r, 0, TAU); g.closePath(); } g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); g.fillStyle = col; g.fill();
}
function shoe(g, x, y, r, L, dim, sx = 1) {
  g.save(); g.translate(x, y); g.rotate(r); g.scale(sx, 1);
  g.beginPath(); if (L.hiTop) { g.moveTo(-0.075, -0.2); g.lineTo(0.055, -0.205); g.lineTo(0.06, -0.13); } else { g.moveTo(-0.1, -0.13); g.lineTo(0.05, -0.14); } g.quadraticCurveTo(0.12, -0.05, 0.2, -0.045); g.quadraticCurveTo(0.27, -0.02, 0.255, 0.05); g.lineTo(-0.11, 0.05); g.quadraticCurveTo(-0.14, -0.04, L.hiTop ? -0.075 : -0.1, L.hiTop ? -0.2 : -0.13); g.closePath();
  g.lineWidth = 0.045; g.strokeStyle = INK; g.stroke(); g.fillStyle = dim ? shade(L.shoes, -0.25) : L.shoes; g.fill();
  const acc = L.shoes2 || '#fff6e2'; g.fillStyle = L.shoes2 || (L.shoes === '#ffffff' ? '#c9c4b8' : acc); g.fillRect(-0.115, 0.015, 0.365, 0.04);
  g.strokeStyle = acc; g.lineWidth = 0.018; g.beginPath(); g.moveTo(0.02, -0.1); g.lineTo(0.09, -0.07); g.moveTo(0.05, -0.07); g.lineTo(0.12, -0.045); if (L.hiTop) { g.moveTo(0.0, -0.145); g.lineTo(0.06, -0.125); g.moveTo(-0.075, -0.165); g.lineTo(0.055, -0.17); } g.stroke();
  g.restore();
}

// ball: null | {x,y} paikallisissa koordinaateissa | 'hand' | 'both'
export function drawCharacter(g, ch, team, P, { expr = 'calm', face = 1, ball = null, drawBall, flash = 0, poke = null, reach = null } = {}) {
  const L = ch.look; if (L.smile && expr === 'calm') expr = 'happy';
  const H = L.height, bd = L.build, mus = L.muscle;
  const A = team.col, B = team.col2, trim = B, light = team.id === 'white';
  const leg = 0.455 * H * L.legs, arm = 0.335 * H * L.arms, tor = 0.56 * H;
  const cloth = flash ? '#fff' : A, clothD = flash ? '#fff' : shade(A, light ? -0.16 : -0.28), skin = flash ? '#fff' : L.skin, skinD = flash ? '#fff' : shade(L.skin, -0.2);
  g.save();
  const flip = face * (P.sq < 0 ? -1 : 1), wsq = Math.max(0.28, Math.abs(P.sq));
  g.scale(flip * wsq, 1);
  if (Math.abs(P.rot) > 0.01) { const c = P.rot < 0 ? 0.35 : 1.05; g.translate(0, -c * H + (P.rot < 0 ? Math.min(1, -P.rot / 1.45) * 0.12 : 0)); g.rotate(P.rot); g.translate(0, c * H); }
  g.lineJoin = g.lineCap = 'round';
  const hipX = P.hx, hipY = -P.hy * H * (0.5 + 0.5 * L.legs) - 0.05;
  const cl = Math.cos(P.lean), sl = Math.sin(P.lean);
  const T = (x, y) => [hipX + x * cl - y * sl, hipY + x * sl + y * cl]; // vartalon paikallinen → hahmo
  const V = P.side > 0.5 ? 1 : 0, sv = 0.05 * P.side; // side: kylki koria kohti, rintakehä katsojaan päin: hartiat leveämmäksi, polvet ja varpaat ulospäin; rear: nähdään selkäpuolelta
  const [shx, shy] = T(0, -tor + 0.07), bk = L.bulk, so = 1 + 0.62 * bk, [sfx, sfy] = T(0.13 * bd * so + sv, -tor + 0.08 + 0.03 * bk), so2 = P.sho > 0 ? P.sho * 0.3 : P.sho * 0.16, [snx, sny] = T(-0.15 * bd * so + so2 - sv, -tor + 0.08 + 0.03 * bk - 0.09 * Math.abs(P.sho));
  const hand = (sx, sy, x, y) => ik(sx, sy, sx + x * H * L.arms, sy + y * H * L.arms, arm, arm, 1);
  const HF = hand(sfx, sfy, P.ax, P.ay), HN = hand(snx, sny, P.bx + 0.1, P.by);
  if (poke) HN.splice(0, 4, ...ik(snx, sny, HN[2] + (poke.x - HN[2]) * poke.k, HN[3] + (poke.y - HN[3]) * poke.k, arm, arm, 1)); // käsi alas ja ylös
  if (P.str > 0) { HN[0] += ((snx + HN[2]) / 2 - HN[0]) * P.str; HN[1] += ((sny + HN[3]) / 2 - HN[1]) * P.str; } // suora käsi, vaikka se osoittaisi katsojaan päin

  if (reach) { HN[2] += (reach.x - HN[2]) * reach.k; HN[3] += (reach.y - HN[3]) * reach.k ** 1.7; } // lonkero venyy: ensin eteen, sitten ylös
  // Mutkitteleva käsi: aalto kulkee olkapäästä sormiin, ja löysä käsi painuu kaarelle. Palauttaa pisteet.
  const noodle = (sx, sy, q, dim) => {
    const dx = q[2] - sx, dy = q[3] - sy, d = Math.hypot(dx, dy) || 0.001, nx = -dy / d, ny = dx / d, len = arm * 2, slack = Math.sqrt(Math.max(0, 1 - (d / len) ** 2)), far = Math.max(0, d / len - 1), n = 22 + Math.round(far * 14), out = [], hang = Math.max(-1, Math.min(1, dx / 0.15)); // löysä käsi roikkuu aina alaspäin
    const amp = L.noodle * (0.045 + 0.05 * slack + 0.045 * P.wig + 0.11 * Math.min(1, far)), waves = 1.25 + 0.55 * far + 0.25 * P.wig;
    for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(Math.PI * t) ** 0.8, o = e * (amp * Math.sin(t * waves * TAU - P.wph + (dim ? 2 : 0)) + slack * len * 0.3 * hang); out.push([sx + dx * t + nx * o, sy + dy * t + ny * o]); }
    return out;
  };

  const worn = (side, dim) => !side || (side === 'R') === (flip > 0 !== !!dim); // oikealle katsovan lähempi puoli on hänen oikea puolensa
  const drawArm = (sx, sy, q, dim) => {
    const s1 = dim && !V ? skinD : skin, u = 0.078 * mus * (0.6 + 0.4 * bd) * (dim ? 1 : 1 + 0.75 * Math.max(0, Math.abs(P.sho) - 0.35)), f = 0.056 * (0.5 + 0.5 * mus);
    if (L.noodle) {
      const w = noodle(sx, sy, q, dim), n = w.length - 1, r = (t) => u * 1.1 + (f - u * 1.1) * t;
      limb(g, w.slice(1).map((b, i) => [...w[i], ...b, r(i / n), r((i + 1) / n)]), s1);
      if (P.wig > 0.6 && !flash && !dim) { g.fillStyle = shade(L.skin, 0.45); g.strokeStyle = shade(L.skin, -0.3); g.lineWidth = 0.014; for (let i = 5; i < n - 1; i += 3) { const [x, y] = w[i], a = Math.atan2(w[i + 1][1] - y, w[i + 1][0] - x), c = r(i / n); g.beginPath(); g.ellipse(x - Math.sin(a) * c * 0.45, y + Math.cos(a) * c * 0.45, c * 0.42, c * 0.32, a, 0, TAU); g.fill(); g.stroke(); } } // imukupit
      [q[0], q[1]] = w[n - 2]; // kämmen jatkaa käden suuntaa
    } else if (bk) { // olkapää, hauis, ojentaja ja kyynärvarsi
      const a1 = Math.atan2(q[1] - sy, q[0] - sx), a2 = Math.atan2(q[3] - q[1], q[2] - q[0]), n = [Math.sin(a1), -Math.cos(a1)], at = (t, o) => [sx + (q[0] - sx) * t + n[0] * o, sy + (q[1] - sy) * t + n[1] * o];
      const bend = Math.min(1, Math.abs(Math.sin(a2 - a1))), bi = at(0.56, u * (0.3 + 0.22 * bend)), tr = at(0.5, -u * 0.36), fo = [q[0] + (q[2] - q[0]) * 0.32, q[1] + (q[3] - q[1]) * 0.32], de = at(0.04, 0);
      limb(g, [[sx, sy, q[0], q[1], u, u * 0.72], [q[0], q[1], q[2], q[3], u * 0.72, f]], s1, 0.045, [[...de, u * 1.34, u * 1.22, a1], [...bi, arm * 0.36, u * (0.82 + 0.2 * bend), a1], [...tr, arm * 0.4, u * 0.72, a1], [...fo, arm * 0.38, u * 0.94, a2]]);
      if (!flash) { g.save(); g.lineCap = 'round'; g.strokeStyle = shade(L.skin, dim ? -0.42 : -0.3); g.lineWidth = 0.022; g.beginPath();
        const m = (t, o) => g.moveTo(...at(t, o)), c = (t1, o1, t2, o2) => g.quadraticCurveTo(...at(t1, o1), ...at(t2, o2));
        m(0.3, u * 0.98); c(0.46, u * 0.1, 0.24, -u * 0.8); m(0.42, -u * 0.05); c(0.62, -u * 0.32, 0.88, u * 0.06); g.stroke();
        if (!dim) { g.globalAlpha = 0.55; g.fillStyle = shade(L.skin, 0.32); const h1 = at(0.0, u * 0.45), h2 = at(0.56, u * 0.72); g.beginPath(); g.ellipse(...h1, u * 0.42, u * 0.24, a1, 0, TAU); g.fill(); g.beginPath(); g.ellipse(...h2, arm * 0.15, u * 0.17, a1, 0, TAU); g.fill(); } g.restore(); }
    } else limb(g, [[sx, sy, q[0], q[1], u, u * 0.82], [q[0], q[1], q[2], q[3], u * 0.8, f]], s1);
    if (L.sleeve && !dim) limb(g, [[q[0], q[1], q[2], q[3], u * 0.86, f * 1.08]], L.sleeve, 0.03);
    if (L.elbow && worn(L.elbowSide, dim)) { const e = (x, y, t) => [q[0] + (x - q[0]) * t, q[1] + (y - q[1]) * t]; limb(g, [[...e(sx, sy, 0.2), q[0], q[1], u * 0.98, u * 0.96], [q[0], q[1], ...e(q[2], q[3], 0.2), u * 0.96, u * 0.9]], L.elbow, 0.03); } // kyynärpään hikinauha
    if (L.wrist && worn(L.wristSide, dim)) { const wx = q[2] + (q[0] - q[2]) * 0.16, wy = q[3] + (q[1] - q[3]) * 0.16, vx = q[2] + (q[0] - q[2]) * 0.34, vy = q[3] + (q[1] - q[3]) * 0.34; limb(g, [[wx, wy, vx, vy, f * 1.15, f * 1.2]], L.wrist, 0.03); }
    const a = Math.atan2(q[3] - q[1], q[2] - q[0]) + (dim ? P.wr : 0);
    g.save(); g.translate(q[2], q[3]);
    if (P.pin > 0.5) { // sormenpäät yhdessä ylöspäin
      g.rotate(-1.35); g.beginPath(); g.ellipse(0.03, 0, 0.075, 0.066, 0, 0, TAU); g.closePath(); for (const y of [-0.05, -0.018, 0.018, 0.05]) taper(g, 0.05, y, 0.175, y * 0.28, 0.026, 0.02);
      g.lineWidth = 0.038; g.strokeStyle = INK; g.stroke(); g.fillStyle = s1; g.fill(); g.lineWidth = 0.013; g.beginPath(); for (const y of [-0.034, 0, 0.034]) { g.moveTo(0.08, y); g.lineTo(0.17, y * 0.3); } g.stroke(); g.restore(); return; }
    g.rotate(a);
    if (!dim && P.th > 0.15) { g.save(); g.rotate(-1.571 - a); g.beginPath(); g.roundRect(0.0, -0.05, 0.07 + 0.11 * P.th, 0.1, 0.05); g.lineWidth = 0.04; g.strokeStyle = INK; g.stroke(); g.fillStyle = s1; g.fill(); g.restore(); } // peukalo osoittaa aina ylös
    if (P.open > 0.5) { // avoin kämmen: neljä sormea harallaan ja peukalo
      g.beginPath(); for (const [r, l] of [[-0.5, 0.15], [-0.17, 0.18], [0.16, 0.175], [0.48, 0.145]]) taper(g, 0.05, r * 0.09, 0.05 + Math.cos(r) * l, Math.sin(r) * l, 0.024, 0.021);
      taper(g, 0.02, 0.03, 0.035, 0.145, 0.027, 0.023); g.lineWidth = 0.036; g.strokeStyle = INK; g.stroke(); g.fillStyle = s1; g.fill();
      g.beginPath(); g.ellipse(0.045, 0, 0.075, 0.07, 0, 0, TAU); g.fill(); g.restore(); return; }
    g.beginPath(); g.ellipse(0.045, 0, 0.085, 0.068, 0, 0, TAU); g.moveTo(0.05, 0.06); g.ellipse(0.045, 0.065, 0.055, 0.026, 0.5, 0, TAU); g.lineWidth = 0.04; g.strokeStyle = INK; g.stroke(); g.fillStyle = s1; g.fill(); if (!dim && P.th > 0.15) { g.lineWidth = 0.02; g.beginPath(); for (const y of [-0.025, 0.005, 0.035]) { g.moveTo(0.075, y); g.lineTo(0.12, y); } g.stroke(); } g.restore();
  };
  const kneeUp = P.ny > 0.5; // nostettu polvi piirtyy mahan eteen
  const drawLeg = (ox, fx, fy, fr, dim) => {
    const bd = L.legB ?? L.build, mus = L.legB ?? L.muscle, bk = L.legB ? 0 : L.bulk;
    const hx = hipX + ox, ax = fx * H, ay = -fy * H - 0.09, q = ik(hx, hipY, ax, ay, leg, leg, V && !dim ? 1 : -1);
    const s1 = dim && !V ? skinD : skin, th = 0.1 * bd * (0.6 + 0.4 * mus), cf = 0.072 * (0.5 + 0.5 * mus);
    const ca = Math.atan2(q[3] - q[1], q[2] - q[0]);
    limb(g, [[hx, hipY, q[0], q[1], th, 0.075 + 0.03 * bk], [q[0], q[1], q[2], q[3], cf, 0.045]], s1, 0.045, bk ? [[q[0] + (q[2] - q[0]) * 0.34 + Math.sin(ca) * -0.045, q[1] + (q[3] - q[1]) * 0.34 + Math.cos(ca) * 0.045, leg * 0.3, 0.088, ca]] : []); // pohje
    const sx = q[2] + (q[0] - q[2]) * 0.42, sy = q[3] + (q[1] - q[3]) * 0.42; // sukka
    limb(g, [[q[2], q[3], sx, sy, 0.052, 0.066]], dim ? shade(L.socks, -0.2) : L.socks, 0.035);
    g.strokeStyle = light ? B : A; g.lineWidth = 0.022; const ex = q[2] + (sx - q[2]) * 0.8, ey = q[3] + (sy - q[3]) * 0.8, n = Math.atan2(sy - q[3], sx - q[2]) + 1.571; g.beginPath(); g.moveTo(ex + Math.cos(n) * 0.06, ey + Math.sin(n) * 0.06); g.lineTo(ex - Math.cos(n) * 0.06, ey - Math.sin(n) * 0.06); g.stroke();
    shoe(g, q[2], q[3] + 0.04, fr, L, dim && !V, V ? (dim ? 0.62 : -0.62) : 1);
    if (L.knee && worn(L.kneeSide, dim)) { const t = 0.17, bx = q[0] + (q[2] - q[0]) * t, by = q[1] + (q[3] - q[1]) * t; g.strokeStyle = L.knee; g.lineWidth = 0.036; g.lineCap = 'butt'; g.beginPath(); g.moveTo(bx - Math.sin(ca) * (cf + 0.012), by + Math.cos(ca) * (cf + 0.012)); g.lineTo(bx + Math.sin(ca) * (cf + 0.012), by - Math.cos(ca) * (cf + 0.012)); g.stroke(); g.lineCap = 'round'; } // polvituki
    // shortsin lahje
    const kx = hx + (q[0] - hx) * 0.86, ky = hipY + (q[1] - hipY) * 0.86, a = Math.atan2(ky - hipY, kx - hx), c = Math.cos(a + 1.571), s = Math.sin(a + 1.571), r1 = 0.125 * bd, r2 = 0.15 * (0.5 + 0.5 * bd);
    g.beginPath(); g.moveTo(hx + c * r1, hipY + s * r1); g.lineTo(kx + c * r2, ky + s * r2); g.lineTo(kx - c * r2, ky - s * r2); g.lineTo(hx - c * r1, hipY - s * r1); g.arc(hx, hipY, r1, a - 1.571, a + 1.571, true); g.closePath();
    g.lineWidth = 0.045; g.strokeStyle = INK; g.stroke(); g.fillStyle = dim ? clothD : cloth; g.fill();
    g.strokeStyle = trim; g.lineWidth = 0.035; g.beginPath(); g.moveTo(kx + c * r2 * 0.95, ky + s * r2 * 0.95); g.lineTo(kx - c * r2 * 0.95, ky - s * r2 * 0.95); g.stroke();
    if (!dim) { // numero myös lahkeessa
      g.save(); g.translate(hx + (kx - hx) * 0.68 - c * 0.045, hipY + (ky - hipY) * 0.68 - s * 0.045); g.rotate(kneeUp ? a : a - 1.571); g.scale(flip, 1); g.font = '400 0.12px "Bowlby One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = B; g.fillText(ch.num, 0, 0); g.restore();
      g.beginPath(); g.moveTo(hx + c * r1 * 0.72, hipY + s * r1 * 0.72); g.lineTo(kx + c * r2 * 0.75, ky + s * r2 * 0.75); g.stroke(); }
  };

  const behind = P.back > 0.5 && ball === 'both'; // pallo pään takana: piirretään ennen vartaloa ja päätä
  if (behind && drawBall) drawBall((HF[2] + HN[2]) / 2 - 0.05, Math.min(HF[3], HN[3]) - 0.04);
  drawArm(sfx, sfy, HF, true);
  drawLeg(0.075 * bd, P.fx, P.fy, P.fr, true);
  if (!kneeUp) drawLeg(-0.075 * bd, P.nx, P.ny, P.nr, false);

  // paita
  g.save(); g.translate(hipX, hipY); g.rotate(P.lean);
  const sw = 0.235 * bd * (0.7 + 0.3 * mus) * (1 + 0.16 * P.side), ww = 0.175 * bd * L.waist, be = L.belly * 0.2, gu = L.gut;
  // kaula
  if (bk) { g.beginPath(); g.moveTo(-sw * 0.98, -tor + 0.1); g.quadraticCurveTo(-sw * 0.5, -tor - 0.03, -0.07, -tor - 0.17 * bk - L.neck); g.lineTo(0.13, -tor - 0.17 * bk - L.neck); g.quadraticCurveTo(sw * 0.5, -tor - 0.03, sw * 0.96, -tor + 0.1); g.closePath(); g.lineWidth = 0.05; g.strokeStyle = INK; g.stroke(); g.fillStyle = skinD; g.fill(); } // epäkkäät
  g.beginPath(); taper(g, 0.03, -tor - 0.1 - L.neck, 0.0, -tor + 0.08, 0.085 * (0.5 + 0.5 * mus), 0.11 * bd); g.lineWidth = 0.045; g.strokeStyle = INK; g.stroke(); g.fillStyle = skinD; g.fill();
  const body = gu ? [[-sw * 0.55, -tor], [-sw * 1.02, -tor + 0.1], [-sw * 0.98, -tor * 0.55], [-ww * 1.12, -tor * 0.2], [-ww * 1.05, 0.04], [ww * 0.2, 0.07 + 0.07 * gu], [ww * 0.95 + 0.07 * gu, 0.02 + 0.05 * gu], [ww * 1.05 + 0.18 * gu, -tor * 0.2], [ww * 1.05 + 0.16 * gu, -tor * 0.42], [sw * 0.98 + 0.02 * gu, -tor * 0.72], [sw * 0.92, -tor + 0.09], [sw * 0.55, -tor]] : [[-sw * 0.55, -tor], [-sw * 1.02, -tor + 0.1], [-sw * 0.92, -tor * 0.55], [-ww * 1.05, 0.03], [0, 0.07], [ww * 1.05, 0.03], [ww * 1.02 + be, -tor * 0.32], [sw * 0.95 + be * 0.5 + 0.04 * bk, -tor * 0.62], [sw * 0.95, -tor + 0.1], [sw * 0.55, -tor]];
  smooth(g, body); g.lineWidth = 0.05; g.strokeStyle = INK; g.stroke(); g.fillStyle = cloth; g.fill();
  g.save(); smooth(g, body); g.clip();
  g.fillStyle = clothD; g.globalAlpha = 0.75; g.fillRect(-sw * 1.2, -tor, sw * 0.42, tor + 0.1); g.fillRect(-1, -0.05, 2, 0.02); g.globalAlpha = 1;
  if (gu) { // mahan pyöreys: varjo alla ja valo päällä
    g.fillStyle = clothD; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(-ww * 1.2, -tor * 0.02); g.quadraticCurveTo(ww * 0.7, 0.06, ww + 0.2 * gu, -tor * 0.26); g.lineTo(1, 0.3); g.lineTo(-1, 0.3); g.fill();
    g.globalAlpha = light ? 0.7 : 0.13; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ww * 0.75 + 0.05 * gu, -tor * 0.27, 0.085, 0.05, -0.5, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (bk) { // rintalihakset paidan läpi
    g.fillStyle = clothD; g.globalAlpha = light ? 0.75 : 0.6; g.beginPath(); g.moveTo(-sw * 0.72, -tor * 0.62); g.quadraticCurveTo(-sw * 0.3, -tor * 0.46, 0.05, -tor * 0.6); g.quadraticCurveTo(sw * 0.5, -tor * 0.45, sw * 0.98, -tor * 0.66); g.quadraticCurveTo(sw * 0.5, -tor * 0.55, 0.05, -tor * 0.68); g.quadraticCurveTo(-sw * 0.3, -tor * 0.56, -sw * 0.72, -tor * 0.62); g.fill(); g.globalAlpha = 1; }
  g.strokeStyle = trim; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-sw * 0.72, -tor * 0.7); g.lineTo(-ww * 0.72, 0.1); g.stroke();
  g.fillStyle = skin; g.beginPath(); g.ellipse(0.03, -tor - 0.0, sw * 0.5, P.rear > 0.5 ? 0.06 : 0.12, 0, 0, TAU); g.fill(); g.lineWidth = 0.035; g.strokeStyle = trim; g.stroke();
  g.restore();
  // numero, aina oikein päin
  if (!flash) { g.save(); g.translate(0.045 + be * 0.4 + gu * 0.02, -tor * (0.45 + 0.1 * gu)); g.scale(flip, 1); g.font = '400 ' + (0.27 * (0.7 + 0.3 * bd)) + 'px "Bowlby One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = B; g.strokeStyle = shade(A, -0.55); g.lineWidth = 0.03; if (!light) g.strokeText(ch.num, 0, 0); g.fillText(ch.num, 0, 0); g.restore(); }
  // pää
  const R = 0.262 * L.head * (0.55 + 0.45 * H);
  g.translate(0.045, -tor - L.neck - R * 0.98); g.rotate(P.tilt - P.lean * 0.7);
  if (L.headImg) { const q = R * 3; g.drawImage(L.headImg, -q / 2, -q / 2, q, q); }
  else { const q = R * 4.4; g.drawImage(headSprite(L, expr), -q / 2, -q / 2, q, q); }
  g.restore();

  if (kneeUp) drawLeg(-0.075 * bd, P.nx, P.ny, P.nr, false);
  let bp = null;
  if (ball === 'hand') { const a = Math.atan2(HN[3] - HN[1], HN[2] - HN[0]); bp = [HN[2] + Math.cos(a) * 0.17, HN[3] + Math.sin(a) * 0.17]; }
  else if (ball === 'far') { const a = Math.atan2(HF[3] - HF[1], HF[2] - HF[0]); bp = [HF[2] + Math.cos(a) * 0.17, HF[3] + Math.sin(a) * 0.17]; }
  else if (ball === 'both') bp = [(HF[2] + HN[2]) / 2 + 0.03, Math.min(HF[3], HN[3]) - 0.08];
  else if (ball) bp = [ball.x, ball.y];
  if (bp && drawBall && !behind) drawBall(bp[0], bp[1]);
  // olkain ja lähikäsi
  drawArm(snx, sny, HN, false);
  if (!bk && Math.abs(P.sho) < 0.35) { g.beginPath(); g.moveTo(...T(-sw * 0.5, -tor + 0.015)); g.lineTo(...T(-sw * 0.62, -tor + 0.09)); g.lineWidth = 0.07; g.strokeStyle = cloth; g.stroke(); }
  g.restore();
}
