// Peukalo Riistä-napissa: himmeä = mene lähemmäs, keltainen ja sykkivä = toimii nyt
function thumbIcon(g, b, now, time) {
  g.save(); g.translate(b.x, b.y - b.r * 0.2); const k = b.r * (now ? 0.0115 + 0.0015 * Math.sin(time * 14) : 0.0095); g.scale(k, k);
  g.globalAlpha = now ? 1 : 0.6;
  g.lineJoin = g.lineCap = 'round'; g.fillStyle = now ? '#ffe14a' : '#fff6e2'; g.strokeStyle = '#1b1310'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(-26, 0); g.lineTo(-12, 0); g.quadraticCurveTo(2, -16, 0, -42); g.quadraticCurveTo(14, -48, 16, -30); g.lineTo(13, -10); g.lineTo(32, -10); g.quadraticCurveTo(40, 6, 28, 28); g.lineTo(-26, 28); g.closePath(); g.stroke(); g.fill();
  g.lineWidth = 3; g.beginPath(); for (const y of [3, 15]) { g.moveTo(12, y); g.lineTo(32, y); } g.stroke();
  if (now) { g.strokeStyle = '#ffe14a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 17, 96 + 5 * Math.sin(time * 14), 0, 7); g.stroke(); }
  g.restore();
}
// Kosketusohjain ja näppäimistö. Tuottaa saman ohjainolion kuin tekoäly.
export class Input {
  constructor(el, toStage) {
    this.k = {}; this.ptr = new Map(); this.touchUsed = matchMedia('(pointer:coarse)').matches; this.lefty = false; this.btn = {}; this.enabled = false;
    const map = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ShiftLeft: 'turbo', ShiftRight: 'turbo', KeyJ: 'shoot', Space: 'shoot', KeyK: 'pass', KeyL: 'special' };
    addEventListener('keydown', (e) => { if (map[e.code] && this.enabled) { this.touchUsed = false; this.k[map[e.code]] = 1; e.preventDefault(); } });
    addEventListener('keyup', (e) => { if (map[e.code]) this.k[map[e.code]] = 0; });
    addEventListener('blur', () => this.reset());
    const pt = (e) => toStage(e.clientX, e.clientY);
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return; e.preventDefault(); this.touchUsed = e.pointerType !== 'mouse' || this.touchUsed;
      try { el.setPointerCapture(e.pointerId); } catch {}
      const [x, y] = pt(e), stick = this.lefty ? x > this.W * 0.55 : x < this.W * 0.45;
      if (stick && ![...this.ptr.values()].some((p) => p.stick)) this.ptr.set(e.pointerId, { stick: true, x0: x, y0: y, x, y });
      else this.ptr.set(e.pointerId, { x, y, b: this.hit(x, y) });
    });
    el.addEventListener('pointermove', (e) => { const p = this.ptr.get(e.pointerId); if (!p) return; [p.x, p.y] = pt(e); if (!p.stick) p.b = this.hit(p.x, p.y) || p.b; else this.follow(p); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => this.ptr.delete(e.pointerId));
  }
  reset() { this.k = {}; this.ptr.clear(); }
  layout(W, H, safe) {
    this.W = W; this.H = H; const u = Math.min(1.25, Math.max(0.8, H / 390)); this.R = 50 * u; const m = (x) => (this.lefty ? W - x : x), r = safe.r;
    this.btn = { shoot: { x: m(W - r - 68 * u), y: H - safe.b - 78 * u, r: 47 * u }, pass: { x: m(W - r - 172 * u), y: H - safe.b - 52 * u, r: 39 * u }, special: { x: m(W - r - 60 * u), y: H - safe.b - 184 * u, r: 32 * u } };
    this.home = { x: m(safe.l + 98 * u), y: H - safe.b - 88 * u };
  }
  follow(p) { const dx = p.x - p.x0, dy = p.y - p.y0, d = Math.hypot(dx, dy), mx = this.R * 1.25; if (d > mx) { p.x0 = p.x - dx / d * mx; p.y0 = p.y - dy / d * mx; } } // tikku seuraa peukaloa
  hit(x, y) { let b = null, bd = 1.55; for (const n in this.btn) { const q = this.btn[n], d = Math.hypot(x - q.x, y - q.y) / q.r; if (d < bd) { bd = d; b = n; } } return b; }
  read() {
    const o = { x: (this.k.r || 0) - (this.k.l || 0), y: (this.k.u || 0) - (this.k.d || 0), turbo: !!this.k.turbo, shoot: !!this.k.shoot, pass: !!this.k.pass, special: !!this.k.special };
    for (const p of this.ptr.values()) {
      if (p.stick) { const dx = p.x - p.x0, dy = p.y - p.y0, d = Math.hypot(dx, dy) / this.R; if (d > 0.16) { const k = Math.min(1, d * 1.5) / (d * this.R); o.x = dx * k; o.y = -dy * k; } if (d > 0.92) o.turbo = true; }
      else if (p.b) o[p.b] = true;
    }
    return o;
  }
  // Tietokoneella näppäimet näkyvät koko ajan alareunassa; tekstit vaihtuvat tilanteen mukaan kuten kosketusnapeissa
  keysHeight() { return this.touchUsed ? 0 : 58 * Math.min(1.7, Math.max(0.6, this.W / 1100)); }
  drawKeys(g, labels, font, turbo, thumb, time) {
    const h = this.keysHeight(), u = h / 58, k = this.k, mv = k.l || k.r || k.u || k.d;
    const items = [['WASD', 'LIIKU', mv, '#fff6e2', 78, 58], ['SHIFT', 'TURBO', k.turbo || turbo, '#ffb02e', 78, 66], ['J', labels.shoot, k.shoot, '#ff6a5e', 38, 92], ['K', labels.pass, k.pass, thumb === 2 ? '#ffe14a' : '#6db1ff', 38, 92], ['L', labels.special, k.special, '#ffc93c', 38, 78]]; // näppäin, teksti, pohjassa, väri, leveydet
    const gap = 26, tot = items.reduce((s, q) => s + q[4] + q[5] + 8, gap * (items.length - 1)) + 36;
    g.save(); g.translate(this.W / 2 - tot * u / 2, this.H - h); g.scale(u, u); g.fillStyle = 'rgba(20,12,8,.82)'; g.beginPath(); g.roundRect(0, 4, tot, 70, 14); g.fill();
    g.textBaseline = 'middle'; let x = 18;
    for (const [key, txt, on, col, kw, tw] of items) {
      const d = on ? 3 : 0, hot = key === 'K' && thumb === 2 ? 0.5 + 0.5 * Math.sin(time * 14) : 0;
      g.fillStyle = '#8d8473'; g.beginPath(); g.roundRect(x, 15, kw, 34, 7); g.fill(); g.fillStyle = on || hot > 0.5 ? col : '#fff6e2'; g.beginPath(); g.roundRect(x, 11 + d, kw, 34, 7); g.fill();
      g.fillStyle = '#1b1310'; g.textAlign = 'center'; g.font = `700 22px ${font}`; g.fillText(key, x + kw / 2, 29 + d);
      g.fillStyle = col; g.textAlign = 'left'; g.font = `700 21px ${font}`; g.fillText(txt, x + kw + 8, 30, tw); x += kw + tw + 8 + gap;
    }
    g.restore();
  }
  draw(g, labels, font, turbo, thumb = 0, time = 0) {
    if (!this.touchUsed) return this.drawKeys(g, labels, font, turbo, thumb, time);
    const st = [...this.ptr.values()].find((p) => p.stick), c = st ? { x: st.x0, y: st.y0 } : this.home, R = this.R, on = {}; for (const p of this.ptr.values()) if (p.b) on[p.b] = 1;
    g.save(); g.globalAlpha = st ? 0.9 : 0.55; g.lineWidth = 3; g.fillStyle = 'rgba(20,12,8,.34)'; g.beginPath(); g.arc(c.x, c.y, R, 0, 7); g.fill();
    g.strokeStyle = turbo ? '#ff7a1a' : 'rgba(255,246,226,.75)'; g.lineWidth = turbo ? 7 : 3; g.stroke();
    let kx = 0, ky = 0; if (st) { kx = st.x - st.x0; ky = st.y - st.y0; const d = Math.hypot(kx, ky); if (d > R) { kx *= R / d; ky *= R / d; } }
    g.fillStyle = turbo ? '#ffb02e' : '#fff6e2'; g.beginPath(); g.arc(c.x + kx, c.y + ky, R * 0.44, 0, 7); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; const col = { shoot: '#e8352c', pass: '#1f74d4', special: '#e3a008' };
    for (const n in this.btn) { const b = this.btn[n], d = on[n]; g.globalAlpha = d ? 1 : 0.78; g.fillStyle = 'rgba(20,12,8,.6)'; g.beginPath(); g.arc(b.x, b.y + 4, b.r, 0, 7); g.fill(); g.fillStyle = col[n]; g.beginPath(); g.arc(b.x, b.y + (d ? 3 : 0), b.r * (d ? 0.95 : 1), 0, 7); g.fill(); g.strokeStyle = '#fff6e2'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff'; g.font = `700 ${b.r * (n === 'pass' && thumb ? 0.38 : 0.46)}px ${font}`; g.fillText(labels[n], b.x, b.y + (d ? 4 : 1) + (n === 'pass' && thumb ? b.r * 0.42 : 0)); }
    if (thumb) thumbIcon(g, this.btn.pass, thumb === 2, time);
    g.restore();
  }
}
