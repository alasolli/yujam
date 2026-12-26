// Hahmojen piirto. Hahmo on nivelnukke: asento (pose) on joukko lukuja, joita voi sekoittaa
// toisiinsa, ja ulkonäkö tulee characters.js:n parametreista. Yksikkö on metri, y alaspäin, jalat nollassa.
// Pää on erillinen kuva, joten sen tilalle voi myöhemmin vaihtaa piirretyn karikatyyrin (look.headImg).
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
const ell = (g, x, y, rx, ry, r = 0, a = 0, b = TAU) => { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), r, a, b); };

/* ---------- pää ---------- */
const heads = new Map();
const HS = 384, HU = HS / 4.4; // kuvan koko ja pikseliä per päänsäde
export function headSprite(look, expr) {
  let m = heads.get(look); if (!m) heads.set(look, (m = {}));
  return m[expr] || (m[expr] = drawHead(look, expr));
}
function drawHead(L, expr) {
  const c = document.createElement('canvas'); c.width = c.height = HS;
  const g = c.getContext('2d'); g.translate(HS / 2, HS / 2); g.scale(HU, HU);
  g.lineJoin = g.lineCap = 'round';
  const w = 0.88 * L.faceW, h = 1.02 * L.faceH, k = 0.17, lw = 0.075, V = L.hairVol;
  const skin = L.skin, dk = shade(skin, -0.24), lt = shade(skin, 0.18), hc = L.hairCol, hd = shade(hc, -0.35), hl = shade(hc, 0.2);
  const ink = (l = lw) => { g.lineWidth = l; g.strokeStyle = INK; g.stroke(); };
  const chinY = h * (0.98 + L.chin * 0.45), ck = 1 + L.cheeks * 0.12;
  const face = [[0.02, -h * 1.06], [w * 0.7, -h * 0.88], [w, -h * 0.25], [w * 0.97 * ck, h * 0.22], [w * (L.jaw + 0.08), h * 0.7], [w * 0.36 + 0.08, chinY], [-w * 0.16 + 0.08, chinY], [-w * (L.jaw - 0.02), h * 0.72], [-w * 0.98 * ck, h * 0.2], [-w, -h * 0.25], [-w * 0.7, -h * 0.88]];

  // takahiukset
  g.fillStyle = hc;
  if (L.hair === 'afro') { smooth(g, [...Array(14)].map((_, i) => { const a = i / 14 * TAU, r = (1.38 + (i % 2) * 0.09) * V; return [Math.cos(a) * r * 0.98 - 0.08, Math.sin(a) * r * 0.92 - 0.42]; })); g.fill(); ink(); }
  if (L.hair === 'long') { smooth(g, [[-0.1, -h * 1.3], [w * 1.05, -h * 0.7], [w * 0.95, h * 0.4], [0, h * 0.7], [-w * 1.0, h * 1.35], [-w * 1.55, h * 1.15], [-w * 1.4, h * 0.2], [-w * 1.25, -h * 0.7]]); g.fill(); ink(); }
  if (L.hair === 'bun') { ell(g, -w * 0.75, -h * 1.12, 0.46 * V, 0.42 * V); g.fill(); ink(); }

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
  g.globalAlpha = 0.22; g.fillStyle = '#d8432a'; ell(g, w * 0.68, h * 0.36, 0.2, 0.14); g.fill(); ell(g, -w * 0.38, h * 0.38, 0.22, 0.14); g.fill();
  g.globalAlpha = 1;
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
  g.restore();
  smooth(g, face); ink(0.085);

  // suu
  const mx = k + 0.03, my = h * 0.63, mw = 0.36 * L.mouth;
  if (L.beard === 'goatee') { g.fillStyle = bc; smooth(g, [[mx - mw * 1.15, my - 0.17], [mx, my - 0.24], [mx + mw * 1.1, my - 0.17], [mx + mw * 1.0, my + 0.28], [mx, chinY + 0.12], [mx - mw * 1.0, my + 0.28]]); g.fill(); }
  const lip = shade(skin, -0.32);
  if (expr === 'happy' || expr === 'yell') {
    const o = expr === 'yell' ? 0.36 : 0.27;
    const lipsPath = () => { g.beginPath(); g.moveTo(mx - mw, my - 0.08); g.quadraticCurveTo(mx, my + (expr === 'yell' ? -0.12 : 0.04), mx + mw, my - 0.1); g.quadraticCurveTo(mx + mw * 0.8, my + o, mx, my + o); g.quadraticCurveTo(mx - mw * 0.8, my + o, mx - mw, my - 0.08); g.closePath(); };
    g.fillStyle = '#5a1216'; lipsPath(); g.fill();
    g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(mx - 1, my - 0.2, 2, 0.26); g.fillStyle = '#d4524f'; ell(g, mx, my + o, 0.18, 0.1); g.fill(); g.restore(); lipsPath(); ink(0.06);
  } else if (expr === 'effort') {
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(mx - mw * 0.85, my - 0.09, mw * 1.7, 0.21, 0.08); g.fill(); ink(0.055);
    g.lineWidth = 0.025; g.beginPath(); g.moveTo(mx - mw * 0.8, my + 0.015); g.lineTo(mx + mw * 0.8, my + 0.015); for (const q of [-0.4, 0, 0.4]) { g.moveTo(mx + q * mw, my - 0.08); g.lineTo(mx + q * mw, my + 0.11); } g.stroke();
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
  for (const s of [-1, 1]) {
    const x = k + s * 0.37 * L.eyeGap, rx = 0.205 * L.eye * (s > 0 ? 0.88 : 1), ry = 0.235 * L.eye * (expr === 'yell' ? 1.15 : 1);
    g.fillStyle = '#fff'; ell(g, x, ey, rx, ry); g.fill();
    g.save(); g.clip(); g.fillStyle = L.eyeCol; ell(g, x + 0.06, ey + 0.02, 0.105, 0.115); g.fill(); g.fillStyle = '#0c0808'; ell(g, x + 0.07, ey + 0.02, 0.055, 0.06); g.fill(); g.fillStyle = '#fff'; ell(g, x + 0.1, ey - 0.04, 0.03, 0.03); g.fill();
    g.fillStyle = shade(skin, -0.1); g.fillRect(x - 0.5, ey - ry - 0.05, 1, ry * 2 * shut + 0.05); g.strokeStyle = INK; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 0.5, ey - ry + ry * 2 * shut); g.lineTo(x + 0.5, ey - ry + ry * 2 * shut); g.stroke(); g.restore();
    ell(g, x, ey, rx, ry); ink(0.05);
    // kulmakarva
    const bt = (L.browTilt + (expr === 'effort' ? 0.3 : expr === 'sad' ? -0.35 : expr === 'yell' ? -0.1 : 0)) * -s, by = ey - ry - 0.13 - (expr === 'happy' || expr === 'yell' ? 0.09 : 0);
    g.strokeStyle = L.hair === 'mohawk' ? '#4a3524' : hd; g.lineWidth = 0.1 * L.brow; g.beginPath(); g.moveTo(x - 0.22, by - bt * 0.22); g.quadraticCurveTo(x, by - 0.07, x + 0.21, by + bt * 0.22); g.stroke();
  }
  // nenä
  const nl = 0.2 * L.nose, nw = 0.17 * L.noseW, ny = h * (0.3 + L.noseY);
  g.fillStyle = skin; g.beginPath(); g.moveTo(k + 0.05, ey + 0.02); g.quadraticCurveTo(k + 0.1 + nl * 0.7, ny - 0.22, k + 0.08 + nl, ny - 0.02);
  g.quadraticCurveTo(k + 0.1 + nl, ny + 0.13, k + 0.02, ny + 0.11); g.quadraticCurveTo(k - nw, ny + 0.13, k - nw * 0.95, ny - 0.02); g.quadraticCurveTo(k - 0.03, ny - 0.05, k + 0.0, ey + 0.1); g.fill();
  g.beginPath(); g.moveTo(k + 0.1, ey + 0.06); g.quadraticCurveTo(k + 0.1 + nl * 0.7, ny - 0.22, k + 0.08 + nl, ny - 0.02); g.quadraticCurveTo(k + 0.1 + nl, ny + 0.13, k + 0.02, ny + 0.11); g.quadraticCurveTo(k - nw, ny + 0.13, k - nw * 0.95, ny - 0.02); ink(0.055);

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
    case 'mohawk': g.beginPath(); g.moveTo(-w * 0.95, -h * 0.35); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.06 + i * 0.115), b = a + 0.17; g.lineTo(Math.cos(a) * w * 1.75 * V, Math.sin(a) * h * 1.75 * V); g.lineTo(Math.cos(b) * w * 1.18, Math.sin(b) * h * 1.18); } g.lineTo(w * 0.35, -h * 0.72); g.quadraticCurveTo(-w * 0.3, -h * 0.85, -w * 0.95, -h * 0.35); g.closePath(); g.fill(); ink(); break;
  }
  if (L.beard === 'full') { g.fillStyle = bc; smooth(g, [[-w * 0.92, h * 0.45], [-w * 0.35, h * 0.92], [0.12, h * 0.95], [w * 0.7, h * 0.85], [w * 0.95, h * 0.5], [w * 0.82, h * 1.02], [0.18, chinY + 0.26], [-w * 0.65, h * 1.05]]); g.fill(); ink(0.06); }
  if (L.headband) { g.save(); smooth(g, [[0, -h * 1.12], ...face.slice(1).map(([x, y]) => [x * 1.05, y])]); g.clip(); g.fillStyle = L.headband; g.strokeStyle = INK; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-w * 1.2, -h * 0.42); g.quadraticCurveTo(0, -h * 0.66, w * 1.2, -h * 0.46); g.lineTo(w * 1.2, -h * 0.74); g.quadraticCurveTo(0, -h * 0.95, -w * 1.2, -h * 0.7); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  if (L.glasses !== 'none') {
    g.strokeStyle = L.glasses === 'sport' ? '#22252c' : '#5b3a1c'; g.lineWidth = L.glasses === 'sport' ? 0.12 : 0.07;
    g.beginPath(); g.moveTo(-w, -h * 0.12); g.lineTo(k - 0.6 * L.eyeGap, ey); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(k + s * 0.37 * L.eyeGap - 0.27, ey - 0.25, 0.54, 0.5, 0.2); g.fillStyle = 'rgba(190,230,255,.25)'; g.fill(); g.stroke(); }
  }
  return c;
}

/* ---------- asennot ----------
 hy lantion korkeus, hx siirto, lean kallistus, tilt pään kallistus,
 f = kauempi jalka, n = lähempi jalka (x, korkeus, varpaiden kulma), a = kauempi käsi, b = lähempi käsi (olkapäästä) */
const POSE = { hy: 0.84, hx: 0, lean: 0.08, tilt: 0, fx: 0.2, fy: 0, fr: 0, nx: -0.2, ny: 0, nr: 0, ax: 0.2, ay: 0.42, bx: 0.12, by: 0.48, rot: 0, sq: 1, th: 0, open: 0 };
export const pose = (o) => ({ ...POSE, ...o });
export function blend(a, b, k) { for (const i in b) a[i] += (b[i] - a[i]) * k; return a; }

export function poseFor(p, an, s) {
  const { sin, cos, PI } = Math, t = p.t, has = an.has, sp = an.speed, mv = p.moves || {};
  const twoUp = { ax: 0.24, ay: -0.63, bx: -0.04, by: -0.64 }; // kahden käden heitto
  const innocent = { ax: 0.5, ay: 0.52, bx: -0.66, by: 0.54, open: 1 }; // sormet auki, kädet suorina alaviistossa
  switch (p.state) {
    case 'shot': return p.vz > 0 || p.t < 0.1
      ? pose({ hy: 0.95, lean: -0.06, tilt: -0.12, fx: 0.12, fy: -0.06, fr: 0.6, nx: -0.1, ny: -0.12, nr: 0.7, ax: 0.26, ay: -0.5, bx: 0.12, by: -0.52 })
      : pose({ hy: 0.93, lean: -0.1, tilt: -0.1, fx: 0.16, fy: 0.02, fr: 0.4, nx: -0.08, ny: 0.05, nr: 0.5, ax: 0.28, ay: -0.52, bx: 0.1, by: -0.55 });
    case 'layup': if (mv.knee) return pose({ hy: 0.97, lean: 0.02, tilt: -0.2, fx: -0.06, fy: -0.12, fr: 1, nx: 0.3, ny: 0.74, nr: 0.35, ...(mv.finish === 2 ? twoUp : { ax: 0.35, ay: 0.05, bx: 0.3, by: -0.6 }) });
      return pose({ hy: 0.95, lean: 0.12, tilt: -0.2, fx: 0.22, fy: 0.42, fr: 0.2, nx: -0.18, ny: -0.1, nr: 0.9, ax: 0.35, ay: 0.05, bx: 0.3, by: -0.6 });
    case 'follow': if (mv.finish === 2 && s.ball?.kind === 'layup' && s.ball.by === p.i) return pose({ hy: 0.95, tilt: -0.15, fx: -0.04, fy: -0.05, fr: 0.8, nx: 0.28, ny: 0.35, nr: 0.3, ...twoUp, open: 1 });
      return pose({ hy: 0.93, lean: 0, tilt: -0.1, fx: 0.14, fy: 0, fr: 0.5, nx: -0.12, ny: 0.02, nr: 0.6, ax: 0.32, ay: -0.2, bx: 0.38, by: -0.5 });
    case 'block': return pose({ hy: 0.97, lean: 0.05, tilt: -0.2, fx: 0.1, fy: -0.08, fr: 0.8, nx: -0.22, ny: 0.15, nr: 1, ax: 0.2, ay: -0.62, bx: 0.32, by: -0.58 });
    case 'passing': return pose({ hy: 0.8, lean: 0.25, fx: 0.32, nx: -0.28, nr: 0.3, ax: 0.62, ay: 0.02, bx: 0.6, by: 0.08 });
    case 'steal': return pose({ hy: 0.72, lean: 0.4, tilt: -0.2, fx: 0.42, nx: -0.32, nr: 0.4, ax: 0.35, ay: 0.4, bx: 0.66, by: 0.15 });
    case 'thumb': return t < 0.26 ? pose({ hy: 0.74, lean: 0.38, tilt: -0.3, fx: 0.38, nx: -0.34, nr: 0.3, ax: -0.15, ay: 0.45, bx: 0.62, by: 0.3, th: 1 })
      : pose({ hy: 0.86, lean: -0.1, tilt: -0.35, ...innocent }); // enhän minä mitään
    case 'poked': return pose({ hy: 0.97, lean: -0.22, tilt: -0.2, fx: 0.32, fy: 0.3, fr: -0.3, nx: -0.3, ny: 0.32, nr: 0.6, ax: 0.42, ay: -0.48, bx: -0.3, by: 0.3 });
    case 'shove': return pose({ hy: 0.76, lean: 0.5, tilt: -0.35, fx: 0.42, nx: -0.45, nr: 0.7, ax: 0.62, ay: -0.02, bx: 0.64, by: 0.06 });
    case 'fallen': {
      const up = p.dur - t;
      if (up < 0.28) return pose({ hy: 0.5, lean: 0.55, fx: 0.25, nx: -0.2, ax: 0.35, ay: 0.4, bx: 0.3, by: 0.45, rot: 0 });
      return pose({ hy: 0.7, lean: -0.15, tilt: 0.3, fx: 0.35, fy: 0.25 + 0.1 * sin(t * 12), fr: -0.5, nx: 0.1, ny: 0.1, nr: -0.4, ax: -0.3, ay: -0.45, bx: 0.45, by: -0.35, rot: -1.45 });
    }
    case 'spin': return pose({ hy: 0.76, lean: 0.2, fx: 0.2, nx: -0.2, ax: 0.35, ay: 0.25, bx: 0.3, by: 0.35, sq: cos(t / 0.34 * TAU) });
    case 'hang': return pose({ hy: 0.98, lean: 0.1 + 0.1 * sin(t * 14), tilt: 0, fx: 0.42, fy: 0.3, fr: 0.2, nx: 0.3, ny: 0.2, nr: 0.3, ax: 0.42, ay: -0.62, bx: 0.36, by: -0.62 });
    case 'dunk': {
      const k = p.dk, u = Math.min(1, t / k.T), c = u > 0.8;
      if (u < 0.12) return pose({ hy: 0.78, lean: 0.25, fx: 0.3, fy: 0.2, nx: -0.35, nr: 0.7, ax: 0.35, ay: 0.3, bx: 0.3, by: 0.4 });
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
  if (an.cheer) { const b = Math.abs(sin(an.time * 9)); return pose({ hy: 0.86 + b * 0.07, lean: -0.08, tilt: -0.15, ax: 0.15 + 0.1 * b, ay: -0.55, bx: an.cheer > 1 ? 0.3 : 0.1, by: an.cheer > 1 ? 0.0 : -0.6 }); }
  if (an.sad) return pose({ hy: 0.8, lean: 0.35, tilt: 0.4, ax: 0.1, ay: 0.55, bx: 0.05, by: 0.55 });
  if (sp > 0.8) { // juoksu
    const f = an.phase, fast = Math.min(1, sp / 7.5), st = 0.24 + 0.24 * fast, lift = 0.14 + 0.26 * fast;
    const foot = (a) => [cos(a) * st - 0.05, Math.max(0, sin(a)) * lift + (cos(a) < -0.5 ? 0.05 : 0), sin(a) > 0 ? 0.9 * fast * (cos(a) < 0.3 ? 1 : 0) : -0.15];
    const F = foot(f), N = foot(f + PI), dr = has;
    return pose({ hy: 0.8 + 0.035 * cos(2 * f), lean: 0.12 + 0.24 * fast, tilt: -0.12 * fast, fx: F[0], fy: F[1], fr: F[2], nx: N[0], ny: N[1], nr: N[2],
      ax: 0.1 + cos(f + PI) * 0.3, ay: 0.3 - 0.12 * Math.abs(cos(f)), bx: dr ? 0.42 : 0.1 + cos(f) * 0.3, by: dr ? an.dribY : 0.3 - 0.12 * Math.abs(cos(f)), ...(an.def && mv.guard === 'innocent' && fast < 0.85 ? innocent : {}) });
  }
  const br = sin(an.time * 3 + p.i) * 0.012;
  if (has) return pose({ hy: 0.76 + br, lean: 0.22, tilt: -0.12, fx: 0.3, nx: -0.24, nr: 0.15, ax: 0.32, ay: 0.22, bx: 0.36, by: an.dribY });
  if (an.def && mv.guard === 'innocent') return pose({ hy: 0.79 + br * 2, lean: 0.06, tilt: -0.12, fx: 0.32, nx: -0.32, nr: 0.05, ...innocent });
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
function limb(g, segs, col, lw = 0.045) {
  g.beginPath(); for (const q of segs) taper(g, ...q); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); g.fillStyle = col; g.fill();
}
function shoe(g, x, y, r, L, dim) {
  g.save(); g.translate(x, y); g.rotate(r);
  g.beginPath(); if (L.hiTop) { g.moveTo(-0.075, -0.2); g.lineTo(0.055, -0.205); g.lineTo(0.06, -0.13); } else { g.moveTo(-0.1, -0.13); g.lineTo(0.05, -0.14); } g.quadraticCurveTo(0.12, -0.05, 0.2, -0.045); g.quadraticCurveTo(0.27, -0.02, 0.255, 0.05); g.lineTo(-0.11, 0.05); g.quadraticCurveTo(-0.14, -0.04, L.hiTop ? -0.075 : -0.1, L.hiTop ? -0.2 : -0.13); g.closePath();
  g.lineWidth = 0.045; g.strokeStyle = INK; g.stroke(); g.fillStyle = dim ? shade(L.shoes, -0.25) : L.shoes; g.fill();
  g.fillStyle = L.shoes === '#ffffff' ? '#c9c4b8' : '#fff6e2'; g.fillRect(-0.115, 0.015, 0.365, 0.04);
  g.strokeStyle = '#fff6e2'; g.lineWidth = 0.018; g.beginPath(); g.moveTo(0.02, -0.1); g.lineTo(0.09, -0.07); g.moveTo(0.05, -0.07); g.lineTo(0.12, -0.045); if (L.hiTop) { g.moveTo(0.0, -0.145); g.lineTo(0.06, -0.125); g.moveTo(-0.075, -0.165); g.lineTo(0.055, -0.17); } g.stroke();
  g.restore();
}

// ball: null | {x,y} paikallisissa koordinaateissa | 'hand' | 'both'
export function drawCharacter(g, ch, team, P, { expr = 'calm', face = 1, ball = null, drawBall, flash = 0 } = {}) {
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
  const [shx, shy] = T(0, -tor + 0.07), [sfx, sfy] = T(0.13 * bd, -tor + 0.08), [snx, sny] = T(-0.15 * bd, -tor + 0.08);
  const hand = (sx, sy, x, y) => ik(sx, sy, sx + x * H * L.arms, sy + y * H * L.arms, arm, arm, 1);
  const HF = hand(sfx, sfy, P.ax, P.ay), HN = hand(snx, sny, P.bx + 0.1, P.by);

  const drawArm = (sx, sy, q, dim) => {
    const s1 = dim ? skinD : skin, u = 0.078 * mus * (0.6 + 0.4 * bd), f = 0.056 * (0.5 + 0.5 * mus);
    limb(g, [[sx, sy, q[0], q[1], u, u * 0.82], [q[0], q[1], q[2], q[3], u * 0.8, f]], s1);
    if (L.sleeve && !dim) limb(g, [[q[0], q[1], q[2], q[3], u * 0.86, f * 1.08]], L.sleeve, 0.03);
    if (L.wrist) { const wx = q[2] + (q[0] - q[2]) * 0.16, wy = q[3] + (q[1] - q[3]) * 0.16, vx = q[2] + (q[0] - q[2]) * 0.34, vy = q[3] + (q[1] - q[3]) * 0.34; limb(g, [[wx, wy, vx, vy, f * 1.15, f * 1.2]], L.wrist, 0.03); }
    const a = Math.atan2(q[3] - q[1], q[2] - q[0]);
    g.save(); g.translate(q[2], q[3]); g.rotate(a);
    if (!dim && P.th > 0.5) { g.beginPath(); g.roundRect(0.08, -0.035, 0.17, 0.07, 0.035); g.lineWidth = 0.04; g.strokeStyle = INK; g.stroke(); g.fillStyle = s1; g.fill(); } // peukalo
    if (P.open > 0.5) { // avoin kämmen: neljä sormea harallaan ja peukalo
      g.beginPath(); for (const [r, l] of [[-0.5, 0.15], [-0.17, 0.18], [0.16, 0.175], [0.48, 0.145]]) taper(g, 0.05, r * 0.09, 0.05 + Math.cos(r) * l, Math.sin(r) * l, 0.024, 0.021);
      taper(g, 0.02, 0.03, 0.035, 0.145, 0.027, 0.023); g.lineWidth = 0.036; g.strokeStyle = INK; g.stroke(); g.fillStyle = s1; g.fill();
      g.beginPath(); g.ellipse(0.045, 0, 0.075, 0.07, 0, 0, TAU); g.fill(); g.restore(); return; }
    g.beginPath(); g.ellipse(0.045, 0, 0.085, 0.068, 0, 0, TAU); g.moveTo(0.05, 0.06); g.ellipse(0.045, 0.065, 0.055, 0.026, 0.5, 0, TAU); g.lineWidth = 0.04; g.strokeStyle = INK; g.stroke(); g.fillStyle = s1; g.fill(); g.restore();
  };
  const kneeUp = P.ny > 0.5; // nostettu polvi piirtyy mahan eteen
  const drawLeg = (ox, fx, fy, fr, dim) => {
    const hx = hipX + ox, ax = fx * H, ay = -fy * H - 0.09, q = ik(hx, hipY, ax, ay, leg, leg, -1);
    const s1 = dim ? skinD : skin, th = 0.1 * bd * (0.6 + 0.4 * mus), cf = 0.072 * (0.5 + 0.5 * mus);
    limb(g, [[hx, hipY, q[0], q[1], th, 0.075], [q[0], q[1], q[2], q[3], cf, 0.045]], s1);
    const sx = q[2] + (q[0] - q[2]) * 0.42, sy = q[3] + (q[1] - q[3]) * 0.42; // sukka
    limb(g, [[q[2], q[3], sx, sy, 0.052, 0.066]], dim ? shade(L.socks, -0.2) : L.socks, 0.035);
    g.strokeStyle = light ? B : A; g.lineWidth = 0.022; const ex = q[2] + (sx - q[2]) * 0.8, ey = q[3] + (sy - q[3]) * 0.8, n = Math.atan2(sy - q[3], sx - q[2]) + 1.571; g.beginPath(); g.moveTo(ex + Math.cos(n) * 0.06, ey + Math.sin(n) * 0.06); g.lineTo(ex - Math.cos(n) * 0.06, ey - Math.sin(n) * 0.06); g.stroke();
    shoe(g, q[2], q[3] + 0.04, fr, L, dim);
    // shortsin lahje
    const kx = hx + (q[0] - hx) * 0.86, ky = hipY + (q[1] - hipY) * 0.86, a = Math.atan2(ky - hipY, kx - hx), c = Math.cos(a + 1.571), s = Math.sin(a + 1.571), r1 = 0.125 * bd, r2 = 0.15 * (0.5 + 0.5 * bd);
    g.beginPath(); g.moveTo(hx + c * r1, hipY + s * r1); g.lineTo(kx + c * r2, ky + s * r2); g.lineTo(kx - c * r2, ky - s * r2); g.lineTo(hx - c * r1, hipY - s * r1); g.arc(hx, hipY, r1, a - 1.571, a + 1.571, true); g.closePath();
    g.lineWidth = 0.045; g.strokeStyle = INK; g.stroke(); g.fillStyle = dim ? clothD : cloth; g.fill();
    g.strokeStyle = trim; g.lineWidth = 0.035; g.beginPath(); g.moveTo(kx + c * r2 * 0.95, ky + s * r2 * 0.95); g.lineTo(kx - c * r2 * 0.95, ky - s * r2 * 0.95); g.stroke();
    if (!dim) { // numero myös lahkeessa
      g.save(); g.translate(hx + (kx - hx) * 0.68 - c * 0.045, hipY + (ky - hipY) * 0.68 - s * 0.045); g.rotate(kneeUp ? a : a - 1.571); g.scale(flip, 1); g.font = '400 0.12px "Bowlby One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = B; g.fillText(ch.num, 0, 0); g.restore();
      g.beginPath(); g.moveTo(hx + c * r1 * 0.72, hipY + s * r1 * 0.72); g.lineTo(kx + c * r2 * 0.75, ky + s * r2 * 0.75); g.stroke(); }
  };

  drawArm(sfx, sfy, HF, true);
  drawLeg(0.075 * bd, P.fx, P.fy, P.fr, true);
  if (!kneeUp) drawLeg(-0.075 * bd, P.nx, P.ny, P.nr, false);

  // paita
  g.save(); g.translate(hipX, hipY); g.rotate(P.lean);
  const sw = 0.235 * bd * (0.7 + 0.3 * mus), ww = 0.175 * bd, be = L.belly * 0.2, gu = L.gut;
  // kaula
  g.beginPath(); taper(g, 0.03, -tor - 0.1, 0.0, -tor + 0.08, 0.085 * (0.5 + 0.5 * mus), 0.11 * bd); g.lineWidth = 0.045; g.strokeStyle = INK; g.stroke(); g.fillStyle = skinD; g.fill();
  const body = gu ? [[-sw * 0.55, -tor], [-sw * 1.02, -tor + 0.1], [-sw * 0.98, -tor * 0.55], [-ww * 1.12, -tor * 0.2], [-ww * 1.05, 0.04], [ww * 0.2, 0.07 + 0.07 * gu], [ww * 0.95 + 0.07 * gu, 0.02 + 0.05 * gu], [ww * 1.05 + 0.18 * gu, -tor * 0.2], [ww * 1.05 + 0.16 * gu, -tor * 0.42], [sw * 0.98 + 0.02 * gu, -tor * 0.72], [sw * 0.92, -tor + 0.09], [sw * 0.55, -tor]] : [[-sw * 0.55, -tor], [-sw * 1.02, -tor + 0.1], [-sw * 0.92, -tor * 0.55], [-ww * 1.05, 0.03], [0, 0.07], [ww * 1.05, 0.03], [ww * 1.02 + be, -tor * 0.32], [sw * 0.95 + be * 0.5, -tor * 0.62], [sw * 0.95, -tor + 0.1], [sw * 0.55, -tor]];
  smooth(g, body); g.lineWidth = 0.05; g.strokeStyle = INK; g.stroke(); g.fillStyle = cloth; g.fill();
  g.save(); smooth(g, body); g.clip();
  g.fillStyle = clothD; g.globalAlpha = 0.75; g.fillRect(-sw * 1.2, -tor, sw * 0.42, tor + 0.1); g.fillRect(-1, -0.05, 2, 0.02); g.globalAlpha = 1;
  if (gu) { // mahan pyöreys: varjo alla ja valo päällä
    g.fillStyle = clothD; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(-ww * 1.2, -tor * 0.02); g.quadraticCurveTo(ww * 0.7, 0.06, ww + 0.2 * gu, -tor * 0.26); g.lineTo(1, 0.3); g.lineTo(-1, 0.3); g.fill();
    g.globalAlpha = light ? 0.7 : 0.13; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ww * 0.75 + 0.05 * gu, -tor * 0.27, 0.085, 0.05, -0.5, 0, TAU); g.fill(); g.globalAlpha = 1; }
  g.strokeStyle = trim; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-sw * 0.72, -tor * 0.7); g.lineTo(-ww * 0.72, 0.1); g.stroke();
  g.fillStyle = skin; g.beginPath(); g.ellipse(0.03, -tor - 0.0, sw * 0.5, 0.12, 0, 0, TAU); g.fill(); g.lineWidth = 0.035; g.strokeStyle = trim; g.stroke();
  g.restore();
  // numero, aina oikein päin
  if (!flash) { g.save(); g.translate(0.045 + be * 0.4 + gu * 0.02, -tor * (0.45 + 0.1 * gu)); g.scale(flip, 1); g.font = '400 ' + (0.27 * (0.7 + 0.3 * bd)) + 'px "Bowlby One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = B; g.strokeStyle = shade(A, -0.55); g.lineWidth = 0.03; if (!light) g.strokeText(ch.num, 0, 0); g.fillText(ch.num, 0, 0); g.restore(); }
  // pää
  const R = 0.262 * L.head * (0.55 + 0.45 * H);
  g.translate(0.045, -tor - R * 0.98); g.rotate(P.tilt - P.lean * 0.7);
  if (L.headImg) { const q = R * 3; g.drawImage(L.headImg, -q / 2, -q / 2, q, q); }
  else { const q = R * 4.4; g.drawImage(headSprite(L, expr), -q / 2, -q / 2, q, q); }
  g.restore();

  if (kneeUp) drawLeg(-0.075 * bd, P.nx, P.ny, P.nr, false);
  let bp = null;
  if (ball === 'hand') { const a = Math.atan2(HN[3] - HN[1], HN[2] - HN[0]); bp = [HN[2] + Math.cos(a) * 0.17, HN[3] + Math.sin(a) * 0.17]; }
  else if (ball === 'far') { const a = Math.atan2(HF[3] - HF[1], HF[2] - HF[0]); bp = [HF[2] + Math.cos(a) * 0.17, HF[3] + Math.sin(a) * 0.17]; }
  else if (ball === 'both') bp = [(HF[2] + HN[2]) / 2 + 0.03, Math.min(HF[3], HN[3]) - 0.08];
  else if (ball) bp = [ball.x, ball.y];
  if (bp && drawBall) drawBall(bp[0], bp[1]);
  // olkain ja lähikäsi
  drawArm(snx, sny, HN, false);
  g.beginPath(); g.moveTo(...T(-sw * 0.5, -tor + 0.015)); g.lineTo(...T(-sw * 0.62, -tor + 0.09)); g.lineWidth = 0.07; g.strokeStyle = cloth; g.stroke();
  g.restore();
}
