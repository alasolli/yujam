// Kaikki äänet syntetisoidaan, joten pelissä ei ole äänitiedostoja ladattavana.
let ac, out, noise, crowdG, crowdF; export const snd = { on: true };
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createDynamicsCompressor(); const m = ac.createGain(); m.gain.value = 0.8; out.connect(m); m.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = 0.6; crowdF = ac.createBiquadFilter(); crowdF.type = 'bandpass'; crowdF.frequency.value = 550; crowdF.Q.value = 0.6; crowdG = ac.createGain(); crowdG.gain.value = 0; s.connect(crowdF); crowdF.connect(crowdG); crowdG.connect(out); s.start();
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function suspend() { ac?.suspend?.().catch(() => {}); }
export function crowd(h) { if (!ac) return; const t = ac.currentTime; crowdG.gain.setTargetAtTime(snd.on ? 0.025 + h * h * 0.2 : 0, t, 0.18); crowdF.frequency.setTargetAtTime(450 + h * 650, t, 0.2); }
function env(v, a, d, t = ac.currentTime) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; }
function tone(f0, f1, d, v, type = 'sine', at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); o.connect(env(v, 0.003, d, t)); o.start(t); o.stop(t + d + 0.05); }
function hiss(f, q, d, v, type = 'bandpass', f1, at = 0) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; s.connect(b); b.connect(env(v, 0.004, d, t)); s.start(t, Math.random()); s.stop(t + d + 0.05); }
const S = {
  dribble: () => { tone(150, 62, 0.09, 0.4); hiss(900, 1, 0.03, 0.1); },
  bounce: (e) => { const v = Math.min(1, e.v / 9); tone(150, 60, 0.11, 0.5 * v); hiss(800, 1, 0.03, 0.15 * v); },
  net: () => hiss(3200, 0.8, 0.22, 0.5, 'bandpass', 1500),
  rim: (e) => { const v = Math.min(0.3, e.v * 0.05); [410, 655, 1090, 1730].forEach((f, i) => tone(f, f * 0.99, 0.28 - i * 0.04, v / (i + 1), 'triangle')); },
  board: () => { tone(210, 120, 0.09, 0.45, 'triangle'); hiss(500, 1, 0.05, 0.25); },
  dunk: () => { tone(120, 34, 0.5, 1); hiss(240, 0.7, 0.32, 0.9, 'lowpass'); [300, 470, 770, 1240].forEach((f, i) => tone(f, f * 0.96, 0.6, 0.17 / (i + 1), 'triangle')); },
  boom: () => { tone(82, 24, 1.1, 1); tone(55, 28, 0.9, 0.8, 'triangle', 0.06); hiss(140, 0.6, 0.9, 1, 'lowpass', 50); }, // tykinlaukauksen jyrähdys
  block: () => { tone(260, 70, 0.14, 0.8, 'triangle'); hiss(1400, 0.8, 0.09, 0.6); },
  shove: () => { tone(130, 45, 0.18, 0.8); hiss(500, 0.7, 0.12, 0.6, 'lowpass'); },
  stomp: (e) => { tone(105, 38, 0.2, 0.75); hiss(320, 0.7, 0.1, e.hit ? 0.6 : 0.3, 'lowpass'); }, fooled: () => { tone(320, 760, 0.16, 0.35); }, turned: (e) => { tone(200 + e.n * 45, 120 + e.n * 30, 0.1, 0.35); hiss(2600, 2, 0.08, 0.3); }, turnstep: () => { tone(120, 60, 0.12, 0.5); hiss(2600, 2, 0.09, 0.35); }, bump: () => { tone(150, 40, 0.24, 0.9); hiss(420, 0.7, 0.16, 0.7, 'lowpass'); },
  feint: () => { hiss(300, 1, 0.3, 0.3, 'bandpass', 700); hiss(700, 0.9, 0.22, 0.55, 'bandpass', 2400, 0.3); }, dash: () => hiss(600, 1, 0.16, 0.22, 'bandpass', 1800), spin: () => hiss(900, 1.4, 0.2, 0.25, 'bandpass', 2600),
  pass: () => hiss(1200, 1.2, 0.1, 0.24, 'bandpass', 2200), catch: () => { hiss(700, 1, 0.04, 0.35); tone(190, 110, 0.05, 0.25); },
  steal: () => { hiss(1500, 1, 0.07, 0.45); tone(420, 640, 0.09, 0.14, 'square'); },
  thumbgo: () => { tone(260, 760, 2.6, 0.1, 'triangle'); tone(263, 770, 2.6, 0.05, 'square'); },
  thumb: () => { tone(180, 900, 0.16, 0.3, 'square'); tone(900, 420, 0.2, 0.22, 'triangle', 0.15); },
  rant: () => { [0, 0.13, 0.3].forEach((at, i) => { const f = [300, 380, 330][i]; tone(f, f * [1.25, 0.8, 0.6][i], [0.1, 0.13, 0.3][i], 0.16, 'sawtooth', at); hiss(f * 3.2, 5, [0.1, 0.13, 0.28][i], 0.35, 'bandpass', f * 2.3, at); }); },
  yell: () => { [0, 0.14, 0.27, 0.46].forEach((at, i) => { const f = [260, 300, 280, 350][i]; tone(f, f * [1.1, 1, 1.15, 0.8][i], [0.1, 0.1, 0.14, 0.24][i], 0.15, 'sawtooth', at); hiss(f * 3, 5, [0.1, 0.1, 0.14, 0.22][i], 0.32, 'bandpass', f * 2.2, at); }); }, // reipas ehdotus kavereille
  swear: () => { [0, 0.12].forEach((at, i) => { tone(190 - i * 20, 120, 0.13, 0.3, 'sawtooth', at); hiss(700, 3, 0.12, 0.45, 'bandpass', 420, at); }); tone(1000, 1000, 0.5, 0.16, 'sine', 0.26); hiss(420, 2, 0.4, 0.4, 'bandpass', 240, 0.78); }, // murahdus, sensuuripiippaus ja jälkimurina
  brake: () => { tone(1750, 2500, 0.09, 0.09, 'square'); tone(2300, 1500, 0.14, 0.07, 'sawtooth', 0.08); hiss(2800, 3, 0.2, 0.3); }, // kengänpohjat vinkaisevat
  takeoff: () => hiss(300, 0.8, 0.4, 0.35, 'bandpass', 1500), jump: () => { if (Math.random() < 0.6) tone(1500, 2300, 0.05, 0.035, 'square'); },
  buzzer: () => { tone(196, 194, 0.9, 0.3, 'sawtooth'); tone(233, 231, 0.9, 0.25, 'square'); }, tick: () => tone(980, 980, 0.06, 0.2, 'square'),
  perfect: () => { tone(880, 880, 0.07, 0.14, 'triangle'); tone(1318, 1318, 0.12, 0.14, 'triangle', 0.06); },
  fire: () => { hiss(200, 0.6, 0.9, 0.8, 'bandpass', 1400); [262, 330, 392, 523].forEach((f, i) => tone(f, f, 0.16, 0.16, 'sawtooth', i * 0.08)); },
  ui: () => tone(520, 760, 0.06, 0.16, 'square'),
};
export function play(n, e = {}) { if (ac && snd.on && ac.state === 'running' && S[n]) S[n](e); }
export function buzz(ms) { if (snd.on) try { navigator.vibrate?.(ms); } catch {} }
