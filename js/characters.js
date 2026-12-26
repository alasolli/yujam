// Pelaaja ja asu ovat erillisiä: nimi, numero, mittasuhteet ja taidot kuuluvat pelaajalle,
// värit asulle, joten kuka tahansa voi pelata kummalla puolella tahansa.
// Hahmo = pelkkää dataa. Kaikki ulkonäkö syntyy näistä numeroista (piirto: rig.js),
// joten uuden hahmon tai karikatyyrin saa lisäämällä yhden rivin.
export const LOOK = {
  height: 1, build: 1, legs: 1, arms: 1, muscle: 1, belly: 0, // vartalo
  head: 1, faceW: 1, faceH: 1, jaw: 0.72, chin: 0.2, cheeks: 0,   // pään muoto
  skin: '#e0a179',
  eye: 1, eyeGap: 1, eyeY: 0, eyeCol: '#3a2a1c', lid: 0.15, brow: 1, browTilt: 0,
  nose: 1, noseW: 1, noseY: 0, mouth: 1, lips: 0.4, teeth: 1, ears: 1,
  hair: 'short', hairCol: '#3b2417', hairVol: 1, beard: 'none', beardCol: null,
  glasses: 'none', headband: null, sleeve: null, wrist: null, socks: '#ffffff', shoes: '#ffffff', freckles: 0,
};
export const look = (o) => ({ ...LOOK, ...o });
// st: nopeus, heitto, donkki, riisto, torjunta, voima (1–10)
const st = (spd, sht, dnk, stl, blk, pwr) => ({ spd, sht, dnk, stl, blk, pwr });

export const PLAYERS = [
  { id: 'jyka', name: 'Jykä', num: 15, st: st(4, 4, 9, 4, 8, 9), look: look({ height: 1.1, build: 1.22, muscle: 1.3, head: 1.06, faceW: 1.08, jaw: 0.92, chin: 0.26, skin: '#e3a57f', hair: 'buzz', hairCol: '#5a3a22', beard: 'full', beardCol: '#5a3a22', brow: 1.6, browTilt: 0.2, nose: 1.3, noseW: 1.3, wrist: '#ffffff', shoes: '#2a2a30' }) },
  { id: 'vipe', name: 'Vipe', num: 7, st: st(9, 8, 5, 8, 4, 4), look: look({ height: 0.93, build: 0.9, faceW: 0.92, jaw: 0.62, skin: '#8a5636', hair: 'afro', hairCol: '#1b120e', hairVol: 1.1, headband: '#ffffff', eye: 1.15, mouth: 1.15, lips: 0.8, noseW: 1.25, nose: 0.85, eyeCol: '#24150c', shoes: '#ffffff' }) },
  { id: 'pitka-pena', name: 'Pitkä-Pena', num: 44, st: st(5, 6, 8, 4, 10, 6), look: look({ height: 1.2, build: 0.88, legs: 1.1, faceH: 1.18, faceW: 0.86, jaw: 0.68, chin: 0.42, skin: '#f0bd98', hair: 'part', hairCol: '#c99136', nose: 1.7, noseW: 0.9, ears: 1.45, brow: 0.8, eyeCol: '#2f6b8f', eye: 0.95, shoes: '#1f4fa8' }) },
  { id: 'lasse', name: 'Lasse', num: 3, st: st(7, 10, 3, 6, 3, 4), look: look({ height: 0.95, build: 0.95, faceW: 1.02, jaw: 0.74, skin: '#eab48d', hair: 'receding', hairCol: '#6d4a2c', glasses: 'sport', beard: 'stubble', beardCol: '#6d4a2c', mouth: 1.1, brow: 1.1, browTilt: -0.12, sleeve: '#2a2a30', shoes: '#ffffff' }) },
  { id: 'sahko', name: 'Sähkö', num: 0, st: st(10, 6, 7, 9, 4, 3), look: look({ height: 0.96, build: 0.88, faceW: 0.9, jaw: 0.6, chin: 0.3, skin: '#d99a6c', hair: 'mohawk', hairCol: '#e8e4d8', brow: 1.3, browTilt: 0.35, eyeCol: '#2c7a4b', nose: 1.1, mouth: 1.25, wrist: '#17171c', shoes: '#17171c' }) },
  { id: 'moukari', name: 'Moukari', num: 88, st: st(4, 5, 9, 3, 8, 10), look: look({ height: 1.08, build: 1.32, muscle: 1.35, belly: 0.35, faceW: 1.16, faceH: 0.96, jaw: 0.96, cheeks: 0.6, skin: '#6b4128', hair: 'bald', beard: 'goatee', beardCol: '#17100c', brow: 1.5, browTilt: 0.25, noseW: 1.45, lips: 0.8, ears: 0.9, headband: '#17171c', eyeCol: '#1e120a', shoes: '#ffc400' }) },
  { id: 'tukka-timo', name: 'Tukka-Timo', num: 21, st: st(7, 8, 6, 6, 6, 5), look: look({ height: 1.02, build: 1, faceH: 1.06, jaw: 0.76, skin: '#eeb58c', hair: 'long', hairCol: '#a8481c', headband: '#fff3d1', beard: 'moustache', beardCol: '#a8481c', nose: 1.25, freckles: 1, eyeCol: '#3d7a86', shoes: '#fff3d1' }) },
  { id: 'nuppu', name: 'Nuppu', num: 10, st: st(9, 7, 6, 9, 5, 5), look: look({ height: 0.95, build: 0.88, faceW: 0.94, jaw: 0.58, chin: 0.16, skin: '#c58557', hair: 'bun', hairCol: '#2a1813', eye: 1.25, brow: 0.7, nose: 0.75, mouth: 1.05, lips: 0.9, eyeCol: '#3a2413', wrist: '#fff3d1', shoes: '#0f8a4c' }) },
];
export const playerById = (id) => PLAYERS.find((p) => p.id === id);

// col = paita, col2 = numero ja raidat, ui/uiInk = tulostaulun värit
export const OUTFITS = {
  green: { id: 'green', name: 'VIHREÄT', short: 'VIHREÄT', col: '#1f8a45', col2: '#fff6e2', ui: '#1f8a45', uiInk: '#fff6e2' },
  white: { id: 'white', name: 'VALKOISET', short: 'VALKOISET', col: '#f6f1e4', col2: '#1c7a3c', ui: '#fff6e2', uiInk: '#14602d' },
};
