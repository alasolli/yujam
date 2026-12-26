// Pelaaja ja asu ovat erillisiä: nimi, numero, mittasuhteet ja taidot kuuluvat pelaajalle,
// värit asulle, joten kuka tahansa voi pelata kummalla puolella tahansa.
// Hahmo = pelkkää dataa. Kaikki ulkonäkö syntyy näistä numeroista (piirto: rig.js),
// joten uuden hahmon tai karikatyyrin saa lisäämällä yhden rivin.
export const LOOK = {
  height: 1, build: 1, neck: 0, legs: 1, arms: 1, muscle: 1, belly: 0, gut: 0, bulk: 0, // vartalo (gut = iso kumpumaha, bulk = kehonrakentajan lihakset)
  head: 1, faceW: 1, faceH: 1, jaw: 0.72, chin: 0.2, chinW: 0, cleft: 0, cheeks: 0,   // pään muoto
  skin: '#e0a179',
  eye: 1, eyeGap: 1, eyeY: 0, eyeCol: '#3a2a1c', lid: 0.15, brow: 1, browTilt: 0, browCol: null,
  nose: 1, noseW: 1, noseY: 0, mouth: 1, lips: 0.4, teeth: 1, ears: 1, smile: 0, smirk: 0, eyeLine: 1, fine: 0, lines: 0, // smile = perusilme on hymy, lines = rypyt
  hair: 'short', hairCol: '#3b2417', hairVol: 1, fringe: 0, tuft: 0, beard: 'none', beardCol: null, beardA: 0.32,
  glasses: 'none', gray: 0, headband: null, sleeve: null, wrist: null, wristFar: 1, knee: null, socks: '#ffffff', shoes: '#ffffff', shoes2: null, hiTop: 0, freckles: 0,
};
// fine = näköisempi piirtotapa silmille, nenälle ja suulle, smirk 1 = vino suu, 2 = lempeä hymy, 3 = totinen suora suu
// hair 'crop' = tiheä lyhyt tukka ja suora otsaraja, beard 'trim' = siisti lyhyt parta, gray = harmaan määrä ohimoilla ja leuassa (0–1)
// wristFar 0 = hikinauha vain lähemmässä kädessä, knee = polvituen väri
// chinW = leveä, kulmikas leuka (0–1), cleft = leukakuoppa, hair 'wavy' = paksu tukka sivulle kammattuna (fringe = otsakiehkurat)
export const look = (o) => ({ ...LOOK, ...o });
// st: nopeus, heitto, donkki, riisto, torjunta, voima (1–10)
const st = (spd, sht, dnk, stl, blk, pwr) => ({ spd, sht, dnk, stl, blk, pwr });

// Kengät ovat pelaajan omat eivätkä vaihdu asun mukana: shoes = kengän väri, shoes2 = pohja ja nauhat (null = vaalea).
// moves = pelaajan omat tavat, kaikki vapaaehtoisia:
//   hand 'R': ajaa aina oikealla · knee 1: korille ajossa polvi navan korkeudella · finish 2: ajon heitto ja donkki kahdella kädellä
//   finish 'hook': korin alta matala koukku suoralla kädellä isossa kaaressa · shot 'squat': syväkyykky ennen hyppyheittoa
//   shot 'floater': jokainen heitto on floater vauhdista, myös kolmoset ja korin alta (ei donkkeja eikä alley-oopeja)
//   finish 'power': korin alta molemmilla käsillä jalat jäykkinä · post 'pivot': kankea mutta vahva pivot korin alla (Pyöri-nappi)
//   drive 'tank': kiihtyy hitaasti, mutta työntää puolustajat tieltään
//   guard 'innocent': puolustaa kädet suorina alaviistossa · guard 'wide': leveä ja matala asento · trick 'thumb': peukalokikka tiukassa paikassa
// name = koko pelinimi, short = lyhenne, joka näytetään kun koko nimi ei mahdu. Nimet ovat aina keksittyjä muunnelmia.
export const PLAYERS = [
  { id: 'ja-murant', name: 'Ja Murant', short: 'JAM', num: 74, moves: { hand: 'R', knee: 1, finish: 2, guard: 'innocent', trick: 'thumb' }, st: st(5, 6, 9, 3, 5, 8), look: look({ height: 1.04, build: 1.2, muscle: 1.3, gut: 1, head: 1.08, faceW: 0.9, faceH: 1.12, jaw: 0.84, chin: 0.2, cheeks: 0.5, skin: '#dc8f58', hair: 'bald', hairCol: '#2a1c16', beard: 'stubble', beardCol: '#6f6a66', beardA: 0.5, brow: 2, browTilt: -0.05, eye: 0.84, eyeGap: 0.92, eyeCol: '#3a2212', lid: 0.2, nose: 1.6, noseW: 1.5, mouth: 1.3, smile: 1, lines: 1, ears: 1.15, wrist: '#1c7a3c', shoes: '#1c7a3c', hiTop: 1 }) },
  { id: 'james-herrden', name: 'James Herrden', short: 'JH5', num: 5, moves: { shot: 'squat', finish: 'hook' }, st: st(7, 8, 3, 6, 3, 3), look: look({ height: 0.91, build: 0.78, muscle: 0.72, neck: 0.05, head: 1.1, faceW: 0.97, faceH: 1.12, jaw: 0.62, chin: 0.2, skin: '#f3bf94', hair: 'thin', hairCol: '#9a7442', hairVol: 1.12, fringe: 1, tuft: 0.55, beard: 'chin', beardCol: '#a9814c', beardA: 0.55, fine: 1, brow: 0.6, browCol: '#a07a48', browTilt: -0.08, eye: 0.66, eyeLine: 0.75, eyeY: 0.05, eyeGap: 0.92, eyeCol: '#5c9486', lid: 0.12, nose: 0.95, noseW: 1.25, noseY: 0.03, mouth: 0.9, lips: 0.3, smirk: 2, ears: 1.4, shoes: '#1c7a3c' }) },
  { id: 'baroll-malone', name: 'Baroll Malone', short: 'BM', num: 43, moves: { post: 'pivot', drive: 'tank', finish: 'power', guard: 'wide' }, st: st(3, 3, 7, 2, 5, 10), look: look({ height: 1.08, build: 1.28, muscle: 1.85, bulk: 1, neck: 0.02, head: 1.12, faceW: 0.98, faceH: 1.12, jaw: 0.92, chin: 0.16, chinW: 0.7, cleft: 1, skin: '#e6ab80', hair: 'wavy', hairCol: '#33231a', hairVol: 1, fringe: 0, beard: 'stubble', beardCol: '#4a382c', beardA: 0.36, fine: 1, brow: 1.6, browCol: '#2e2019', browTilt: 0, eye: 0.74, eyeY: 0.02, eyeGap: 1, eyeCol: '#4a2d18', lid: 0.15, nose: 1.4, noseW: 1.55, noseY: 0.08, mouth: 0.95, lips: 0.95, smirk: 3, ears: 0.95, wrist: '#1c7a3c', shoes: '#1c7a3c' }) },
  { id: 'giannis-anttitokounmpo', name: 'Giannis Anttitokounmpo', short: 'ANTTI', num: 4, moves: { shot: 'floater' }, st: st(9, 7, 1, 5, 2, 3), look: look({ height: 1, build: 0.98, muscle: 1.05, neck: 0.03, head: 1.08, faceW: 0.98, faceH: 1.08, jaw: 0.76, chin: 0.16, skin: '#edb58c', hair: 'crop', hairCol: '#33251c', gray: 0, beard: 'trim', beardCol: '#4a3020', beardA: 0.96, fine: 1, brow: 1.4, browCol: '#33251c', browTilt: -0.3, eye: 0.72, eyeLine: 0.9, eyeGap: 0.96, eyeCol: '#4d5a4a', lid: 0.15, nose: 1.1, noseW: 1.2, noseY: 0.03, mouth: 0.95, lips: 0.45, smirk: 3, ears: 1.25, wrist: '#17171c', wristFar: 0, knee: '#17171c', shoes: '#2450a8', shoes2: '#fff6e2', hiTop: 1 }) },
];
export const playerById = (id) => PLAYERS.find((p) => p.id === id);

// col = paita, col2 = numero ja raidat, ui/uiInk = tulostaulun värit
export const OUTFITS = {
  green: { id: 'green', name: 'VIHREÄT', short: 'VIHREÄT', col: '#1f8a45', col2: '#fff6e2', ui: '#1f8a45', uiInk: '#fff6e2' },
  white: { id: 'white', name: 'VALKOISET', short: 'VALKOISET', col: '#f6f1e4', col2: '#1c7a3c', ui: '#fff6e2', uiInk: '#14602d' },
};
