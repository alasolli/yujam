// Voittokuva: voittajat isona, lopputulos ja häviäjien paras murjottamassa nurkassa. Sama kuva näkyy ruudulla ja lähtee Jaa-napista.
import { drawCharacter, pose, poseFor } from './rig.js';
import { DISPLAY, TEXT } from './render.js';

const S = 1080, INK = '#1b1310', CREAM = '#fff6e2';

export function rays(g, w, h, cx, cy, n = 22) { // seuran värit säteinä
  const cols = ['#1f8a45', '#24974d']; g.fillStyle = cols[0]; g.fillRect(0, 0, w, h); g.fillStyle = cols[1]; const r = w + h;
  for (let i = 0; i < n; i += 2) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + r * Math.cos((i / n) * 6.2832), cy + r * Math.sin((i / n) * 6.2832)); g.lineTo(cx + r * Math.cos(((i + 1) / n) * 6.2832), cy + r * Math.sin(((i + 1) / n) * 6.2832)); g.fill(); }
}
export function title(g, x, y, fs, align = 'left') {
  g.save(); g.translate(x, y); g.rotate(-0.05); g.font = `400 ${fs}px ${DISPLAY}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const a = 'YU JAM', w = g.measureText(a).width; g.font = `400 ${fs * 0.62}px ${DISPLAY}`; const w2 = g.measureText('-59').width, x0 = align === 'center' ? -(w + fs * 0.12 + w2) / 2 : 0;
  for (const [d, c1, c2] of [[fs * 0.09, '#8c1710', '#8c1710'], [0, CREAM, '#ffc52e']]) { g.font = `400 ${fs}px ${DISPLAY}`; g.fillStyle = c1; g.fillText(a, x0, d); g.font = `400 ${fs * 0.62}px ${DISPLAY}`; g.fillStyle = c2; g.fillText('-59', x0 + w + fs * 0.12, d); }
  g.restore();
}
export function person(g, ch, outfit, x, y, k, o = {}) { // jalat kohdassa (x, y), k = kuvapistettä metrillä
  const an = { P: pose({}), time: o.time ?? 0.17, speed: 0, phase: 0, cheer: o.sad ? 0 : o.cheer ?? 1, sad: !!o.sad, star: !o.sad && ch.moves?.cheer === 'star', plain: !!ch.moves?.plain, wide: !!ch.moves?.rant };
  g.save(); g.globalAlpha = 0.3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, y, k * 0.55, k * 0.12, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  g.translate(x, y); g.scale(k, k); drawCharacter(g, ch, outfit, poseFor({ state: 'move', t: 0, z: 0, i: 0 }, an, {}), { expr: o.sad ? 'sad' : ch.moves?.plain ? 'calm' : 'happy', face: o.face || 1 }); g.restore();
}
function fit(g, txt, x, y, max, fs, font, col, edge = 0) {
  g.font = font.replace('$', fs); const w = g.measureText(txt).width; if (w > max) g.font = font.replace('$', fs * max / w);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (edge) { g.strokeStyle = INK; g.lineWidth = edge; g.strokeText(txt, x, y); } g.fillStyle = col; g.fillText(txt, x, y);
}
// win: [{ ch, pts }], lost: { ch, pts } tai null, outfits: [voittajien asu, häviäjien asu]
export function drawPoster(cv, { win, lost, score, outfits }) {
  cv.width = cv.height = S; const g = cv.getContext('2d'), n = win.length, floor = 846;
  rays(g, S, S, S / 2, 520);
  g.fillStyle = '#e39a4c'; g.fillRect(0, 730, S, S); g.fillStyle = 'rgba(120,60,20,.16)'; for (let i = 0; i < 6; i++) g.fillRect(0, 760 + i * 30 + i * i * 4, S, 4); g.fillStyle = CREAM; g.fillRect(0, 724, S, 9);
  title(g, 46, 122, 82);
  // tulos
  g.fillStyle = INK; g.beginPath(); g.roundRect(640, 34, 400, 134, 26); g.fill();
  [[0, 648], [1, 844]].forEach(([i, x]) => { g.fillStyle = outfits[i].ui; g.beginPath(); g.roundRect(x, 42, 188, 118, 20); g.fill(); fit(g, String(score[i]), x + 94, 105, 160, 96, `400 $px ${DISPLAY}`, outfits[i].uiInk); });
  // voittajat
  const area = lost ? 800 : S, step = area / n, tall = Math.max(...win.map((w) => w.ch.look.height)), k = Math.min(lost ? 300 : 325, 560 / (0.5 + 1.42 * tall), step * 0.95);
  win.forEach((w, i) => { const x = step * (i + 0.5); person(g, w.ch, outfits[0], x, floor - (n > 2 && i % 2 ? 34 : 0), k, { cheer: 2, time: 0.17 + i * 0.05 }); });
  if (lost) person(g, lost.ch, outfits[1], 935, floor + 4, Math.min(205, 330 / (0.5 + 1.42 * lost.ch.look.height)), { sad: true, face: -1 });
  const label = (w, x, max, fs) => { const [a, ...b] = w.ch.name.split(' '); fit(g, a, x, 922, max, fs, `700 $px ${TEXT}`, CREAM, 10); fit(g, b.join(' '), x, 922 + fs * 0.92, max, fs, `700 $px ${TEXT}`, CREAM, 10); fit(g, w.pts + ' p', x, 929 + fs * 1.86, max, fs * 0.9, `700 $px ${TEXT}`, '#ffe14a', 10); };
  win.forEach((w, i) => label(w, step * (i + 0.5), step - 24, n > 2 ? 44 : 54)); if (lost) label(lost, 935, 250, 40);
}
// Puhelimen oma jakovalikko, mukaan lähtee vain kuva. Tiedosto tehdään valmiiksi, koska valikon saa avata vain suoraan napautuksesta.
let file = null;
export function prepare(cv, ready) { file = null; cv.toBlob((b) => { file = new File([b], 'yu-jam.jpg', { type: 'image/jpeg' }); ready(); }, 'image/jpeg', 0.9); }
export async function share() {
  if (!file) return;
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {}); // valikon sulkeminen ei ole virhe
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); // vanha selain: kuva tallentuu
}
