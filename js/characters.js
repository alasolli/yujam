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
  hair: 'short', hairCol: '#3b2417', hairVol: 1, fringe: 0, tuft: 0, burns: 0.2, recede: 0, beard: 'none', beardCol: null, beardA: 0.32,
  glasses: 'none', gray: 0, shaved: 0, beardL: 0.5, beardW: 1, tacheCol: null, frameCol: '#1d1c20', headband: null, sleeve: null, noodle: 0, furrow: 0, wrist: null, wristFar: 1, knee: null, socks: '#ffffff', shoes: '#ffffff', shoes2: null, hiTop: 0, freckles: 0, rosy: 0,
};
// fine = näköisempi piirtotapa silmille, nenälle ja suulle, smirk 1 = vino suu, 2 = lempeä hymy, 3 = totinen suora suu, 4 = yhteen puristetut huulet, suupielet alas
// hair 'messy' = pitkähkö sekainen tukka, otsatukka pyyhkäisty sivulle (fringe = kuinka alas, hairVol = tuuheus, tuft = pystyssä sojottavat)
// noodle = kädet mutkittelevat kuin mustekalalla (0–1), furrow = otsarypyt
// hair 'crop' = tiheä lyhyt tukka ja suora otsaraja, beard 'trim' = siisti lyhyt parta, gray = harmaan määrä ohimoilla ja leuassa (0–1)
// wristFar 0 = hikinauha vain lähemmässä kädessä, knee = polvituen väri
// hair 'swept' = lyhyt vaalea tukka sivulle pyyhkäistynä (tuft = töyhdöt päälaella, fringe = otsalle valuvat suortuvat), rosy = punaiset posket (0–1)
// hair 'bald' + shaved = ajellun tukan varjo päälaen sivuilla (0–1), beard 'boxed' = tuuhea muotoiltu parta, beardL = parran pituus leuan alla (0–1)
// hair 'side' = lyhyt ohut tukka sivulle kammattuna (fringe = kuinka alas etutukka tulee, recede = ohimon korkeus, burns = pulisonkien pituus)
// hair 'dome' = korkea paljas otsa, lyhyt pörröinen tukka vain sivuilla ja ohuena reunana päälaella (fringe = kuinka alas tukka tulee, hairVol = tuuheus, tuft = pystyssä sojottavat)
// hair 'back' = taakse kammattu tukka, poukamat ohimoilla (recede) · beard 'anchor' = viikset (tacheCol) ja tuuhea leukaparta (beardL, beardW) · glasses 'rect' = tummat suorakaidelasit (frameCol)
// chinW = leveä, kulmikas leuka (0–1), cleft = leukakuoppa, hair 'wavy' = paksu tukka sivulle kammattuna (fringe = otsakiehkurat)
export const look = (o) => ({ ...LOOK, ...o });
// st: nopeus, heitto, donkki, riisto, torjunta, voima (1–10)
const st = (spd, sht, dnk, stl, blk, pwr) => ({ spd, sht, dnk, stl, blk, pwr });

// Kengät ovat pelaajan omat eivätkä vaihdu asun mukana: shoes = kengän väri, shoes2 = pohja ja nauhat (null = vaalea).
// moves = pelaajan omat tavat, kaikki vapaaehtoisia:
//   hand 'R': ajaa aina oikealla · knee 1: korille ajossa polvi navan korkeudella · finish 2: ajon heitto ja donkki kahdella kädellä
//   finish 'hook': korin alta matala koukku suoralla kädellä isossa kaaressa · shot 'squat': syväkyykystä nousu varpaille, heitto varpailla seisten
//   shot 'floater': jokainen heitto on floater vauhdista, myös kolmoset ja korin alta (ei donkkeja eikä alley-oopeja)
//   finish 'tentacle': korin alla käsi venyy ja pujottelee pallon puolustajien käsien välistä · guard 'tentacle': kädet lainehtivat levällään
//   cheer 'star': tuulettaa omaa koriaan kuin maailmantähti
//   finish 'power': korin alta molemmilla käsillä jalat jäykkinä · post 'pivot': kankea mutta vahva pivot korin alla (Pyöri-nappi)
//   shot 'behind': kahden käden heitto pään takaa · post 'spin': harhautus ja monta käännöstä tukijalan ympäri korin alla (Pyöri-nappi: pohjassa pitäminen jatkaa)
//   kin 'veljet': kahdella pelaajalla sama arvo = sukulaiset, joiden keskinäinen syöttö parantaa heittoa (teksti silloin tällöin)
//   drive 'tank': kiihtyy hitaasti, mutta työntää puolustajat tieltään
//   shot 'low': pallo lähtee leuan alta, nopea ja tarkka · finish 'scoop': korin alta alakautta sisään, ei donkkeja
//   gait 'steady': kulkee tasaisesti pomppimatta, turbo kuluu hitaasti · hop: ponnistuksen voima (1 = tavallinen)
//   guard 'innocent': puolustaa kädet suorina alaviistossa · guard 'wide': leveä ja matala asento · trick 'thumb': peukalokikka tiukassa paikassa
//   shot 'brow': pallo nousee otsalle, heitto lähtee siitä korkealla kaarella ja käsi jää ylös; puhdas tekniikka antaa ajoitukselle väljyyttä · drive 'quick': terävät lähdöt, pallo ei hidasta ja on hyvin suojattu
//   mind 'scorer': tekoäly heittää ja ajaa paljon, syöttää harvemmin · rant 'it': huutaa italiaksi, kun oma heitto tai pallo menee hukkaan
//   gait 'stiff': kävelee polvet suorina, kiihtyy ja kääntyy hitaasti · shot 'stiff': heitto kuin lankku, kädet jäävät tönkkönä ylös
//   post 'shoulder': työntää olkapäällä tilaa korin alla (Pyöri-nappi) · finish 'bag': pussittaa, eli tiputtaa pallon ylhäältä sisään, ei donkkeja
//   gait 'low': painopiste aina alhaalla ja polvet koukussa, myös heittäessä · guard 'wall': kuljettaja pysähtyy häneen kuin seinään (pyörähdys ohi toimii)
//   drive 'bull': täyttä vauhtia pallon kanssa, puolustajat liukuvat edestä ja tönäisijä kimpoaa yleensä itse
//   rant 'fi': kiroilee äänekkäästi (siivotusti), kun häneltä riistetään tai torjutaan · temper: kiehahtaa samalla hetkeksi: nopeampi ja lujempi, mutta heitto huononee (MAD, sim.js)
//   mind 'shooter': tekoäly heittää tavallista useammin, kun paikka on auki
//   gait 'block': jäykkä haara-askel, vartalo keinuu yhtenä kappaleena, kiihtyy ja kääntyy hitaasti · shot 'push' ja finish 'push': yhden käden työntö leuan alta, ei donkkeja
//   post 'fake': ylisuuri olkapääkikka, kun puolustaja on lähellä (Pyöri-nappi); korin alla myös heittonappi tekee sen ennen heittoa
//   reach: kuinka monta metriä käsi yltää muita korkeammalle: torjunnat ja levypallot onnistuvat melkein hyppäämättä
// name = koko pelinimi, short = lyhenne ahtaisiin paikkoihin ottelussa (valikossa näkyy aina koko nimi). Nimet ovat aina keksittyjä muunnelmia.
export const PLAYERS = [
  { id: 'ja-murant', name: 'Ja Murant', short: 'JAM', num: 74, moves: { hand: 'R', knee: 1, finish: 2, guard: 'innocent', trick: 'thumb' }, st: st(5, 6, 9, 3, 5, 8), look: look({ height: 1.04, build: 1.2, muscle: 1.3, gut: 1, head: 1.08, faceW: 0.9, faceH: 1.12, jaw: 0.84, chin: 0.2, cheeks: 0.5, skin: '#dc8f58', hair: 'bald', hairCol: '#2a1c16', beard: 'stubble', beardCol: '#6f6a66', beardA: 0.5, brow: 2, browTilt: -0.05, eye: 0.84, eyeGap: 0.92, eyeCol: '#3a2212', lid: 0.2, nose: 1.6, noseW: 1.5, mouth: 1.3, smile: 1, lines: 1, ears: 1.15, wrist: '#1c7a3c', shoes: '#1c7a3c', hiTop: 1 }) },
  { id: 'james-herrden', name: 'James Herrden', short: 'JH5', num: 5, moves: { shot: 'squat', finish: 'hook' }, st: st(7, 8, 3, 6, 3, 3), look: look({ height: 0.91, build: 0.78, muscle: 0.72, neck: 0.05, head: 1.1, faceW: 0.97, faceH: 1.12, jaw: 0.62, chin: 0.2, skin: '#f3bf94', hair: 'thin', hairCol: '#9a7442', hairVol: 1.12, fringe: 1, tuft: 0.55, beard: 'chin', beardCol: '#a9814c', beardA: 0.55, fine: 1, brow: 0.6, browCol: '#a07a48', browTilt: -0.08, eye: 0.66, eyeLine: 0.75, eyeY: 0.05, eyeGap: 0.92, eyeCol: '#5c9486', lid: 0.12, nose: 0.95, noseW: 1.25, noseY: 0.03, mouth: 0.9, lips: 0.3, smirk: 2, ears: 1.4, shoes: '#1c7a3c' }) },
  { id: 'baroll-malone', name: 'Baroll Malone', short: 'BM', num: 43, moves: { post: 'pivot', drive: 'tank', finish: 'power', guard: 'wide' }, st: st(3, 3, 7, 2, 5, 10), look: look({ height: 1.08, build: 1.28, muscle: 1.85, bulk: 1, neck: 0.02, head: 1.12, faceW: 0.98, faceH: 1.12, jaw: 0.92, chin: 0.16, chinW: 0.7, cleft: 1, skin: '#e6ab80', hair: 'wavy', hairCol: '#33231a', hairVol: 1, fringe: 0, beard: 'stubble', beardCol: '#4a382c', beardA: 0.36, fine: 1, brow: 1.6, browCol: '#2e2019', browTilt: 0, eye: 0.74, eyeY: 0.02, eyeGap: 1, eyeCol: '#4a2d18', lid: 0.15, nose: 1.4, noseW: 1.55, noseY: 0.08, mouth: 0.95, lips: 0.95, smirk: 3, ears: 0.95, wrist: '#1c7a3c', shoes: '#1c7a3c' }) },
  { id: 'giannis-anttitokounmpo', name: 'Giannis Anttitokounmpo', short: 'ANTTI', num: 4, moves: { shot: 'floater' }, st: st(9, 7, 1, 5, 2, 3), look: look({ height: 1, build: 0.98, muscle: 1.05, neck: 0.03, head: 1.08, faceW: 0.98, faceH: 1.08, jaw: 0.76, chin: 0.16, skin: '#edb58c', hair: 'crop', hairCol: '#33251c', gray: 0, beard: 'trim', beardCol: '#4a3020', beardA: 0.96, fine: 1, brow: 1.4, browCol: '#33251c', browTilt: -0.3, eye: 0.72, eyeLine: 0.9, eyeGap: 0.96, eyeCol: '#4d5a4a', lid: 0.15, nose: 1.1, noseW: 1.2, noseY: 0.03, mouth: 0.95, lips: 0.45, smirk: 3, ears: 1.25, wrist: '#17171c', wristFar: 0, knee: '#17171c', shoes: '#2450a8', shoes2: '#fff6e2', hiTop: 1 }) },
  { id: 'hakeem-ollijuwon', name: 'Hakeem Ollijuwon', short: 'HAKE', num: 23, moves: { finish: 'tentacle', guard: 'tentacle', cheer: 'star' }, st: st(6, 6, 5, 6, 6, 3), look: look({ height: 1.14, build: 0.78, muscle: 0.66, legs: 1.06, arms: 1.16, noodle: 1, neck: 0.05, head: 1.06, faceW: 0.93, faceH: 1.14, jaw: 0.74, chin: 0.2, chinW: 0.3, skin: '#f0b795', hair: 'messy', hairCol: '#d9bd7c', hairVol: 1, fringe: 0.5, beard: 'stubble', beardCol: '#b08a62', beardA: 0.22, fine: 1, furrow: 0.75, brow: 0.8, browCol: '#b58f5c', browTilt: -0.14, eye: 0.72, eyeLine: 0.8, eyeGap: 0.98, eyeCol: '#6f8c98', lid: 0.2, nose: 1.5, noseW: 1.65, noseY: 0.05, mouth: 1, lips: 0.35, smirk: 4, ears: 1.1, shoes: '#f4f1ea', shoes2: '#e8622c' }) },
  { id: 'dirk-nuuttizki', name: 'Dirk Nuuttizki', short: 'DIRK', num: 40, moves: { shot: 'low', finish: 'scoop', gait: 'steady', hop: 0.58, kin: 'veljet' }, st: st(6, 9, 1, 7, 2, 7), look: look({ height: 0.99, build: 1.08, muscle: 0.98, gut: 0.38, neck: 0.02, head: 1.1, faceW: 1.02, faceH: 1.07, jaw: 0.82, chin: 0.13, chinW: 0.2, cheeks: 0.45, skin: '#f3c09c', hair: 'swept', hairCol: '#b88a4e', hairVol: 1, fringe: 0.6, tuft: 0.4, beard: 'stubble', beardCol: '#a07f58', beardA: 0.16, rosy: 0.6, fine: 1, brow: 0.85, browCol: '#a37c49', browTilt: 0.06, eye: 0.66, eyeLine: 0.8, eyeY: 0.03, eyeGap: 0.95, eyeCol: '#7497a3', lid: 0.15, nose: 1.15, noseW: 1.2, noseY: 0.03, mouth: 0.95, lips: 0.3, smirk: 2, ears: 1.2, shoes: '#27355c', shoes2: '#fff6e2' }) },
  { id: 'gabri-bryant', name: 'Gabri Bryant', short: 'GB', num: 0, moves: { shot: 'brow', drive: 'quick', mind: 'scorer', rant: 'it' }, st: st(10, 8, 1, 6, 2, 2), look: look({ height: 0.89, build: 0.88, muscle: 0.95, neck: 0.03, head: 1.12, faceW: 1, faceH: 1.03, jaw: 0.8, chin: 0.16, skin: '#f0bd98', hair: 'bald', hairCol: '#4a3526', shaved: 0.5, beard: 'boxed', beardCol: '#8a5230', beardL: 0.6, fine: 1, brow: 0.95, browCol: '#6a4226', browTilt: -0.12, eye: 0.74, eyeLine: 0.9, eyeGap: 0.94, eyeCol: '#6b5a3a', lid: 0.15, nose: 1.1, noseW: 1.15, noseY: 0.02, mouth: 0.86, lips: 0.45, smirk: 2, ears: 1.3, shoes: '#6a2c91', shoes2: '#ffc52e' }) },
  { id: 'shai-gilgeous-aleksanteri', name: 'Shai Gilgeous-Aleksanteri', short: 'SGA', num: 22, moves: { shot: 'behind', post: 'spin', kin: 'veljet' }, st: st(5, 7, 8, 3, 6, 7), look: look({ height: 1.12, build: 1.1, muscle: 1.25, neck: 0.04, head: 1.08, faceW: 0.96, faceH: 1.14, jaw: 0.82, chin: 0.2, chinW: 0.3, cheeks: 0.2, skin: '#f3c09c', hair: 'crop', hairCol: '#ad8148', fringe: 0.3, tuft: 0.35, beard: 'none', rosy: 0.35, fine: 1, brow: 0.9, browCol: '#a37c49', browTilt: 0.05, eye: 0.7, eyeLine: 0.85, eyeGap: 0.95, eyeCol: '#7497a3', lid: 0.15, nose: 1.15, noseW: 1.2, noseY: 0.03, mouth: 0.95, lips: 0.4, smirk: 2, ears: 1.25, shoes: '#d9552b' }) },
  { id: 'mikktor-wembanyaho', name: 'Mikktor Wembanyaho', short: 'MEMBY', num: 8, moves: { gait: 'stiff', shot: 'stiff', post: 'shoulder', finish: 'bag', reach: 0.7, hop: 0.66 }, st: st(4, 6, 4, 3, 9, 5), look: look({ height: 1.38, build: 0.86, muscle: 0.7, legs: 1.05, arms: 1.06, neck: 0.07, head: 1.02, faceW: 0.93, faceH: 1.24, jaw: 0.72, chin: 0.2, chinW: 0.25, cheeks: 0.15, skin: '#efb996', hair: 'side', hairCol: '#94704a', fringe: 0.1, recede: 0.035, burns: 0.24, beard: 'stubble', beardCol: '#8d7358', beardA: 0.17, rosy: 0.25, fine: 1, brow: 0.55, browCol: '#b98f66', browTilt: 0, eye: 0.68, eyeLine: 0.8, eyeY: 0.03, eyeGap: 1, eyeCol: '#7d938c', lid: 0.15, nose: 1.25, noseW: 1.3, noseY: 0.05, mouth: 1, lips: 0.4, smirk: 2, ears: 1.3, shoes: '#c9302c', shoes2: '#23305a' }) },
  { id: 'nikola-vuorivic', name: 'Nikola Vuorivic', short: 'VUORI', num: 12, moves: { gait: 'low', drive: 'bull', guard: 'wall', mind: 'shooter', rant: 'fi', temper: 1 }, st: st(3, 8, 2, 3, 6, 9), look: look({ height: 1.01, build: 1.22, muscle: 1.42, gut: 0.18, neck: 0, head: 1.12, faceW: 1.03, faceH: 1.1, jaw: 0.86, chin: 0.12, chinW: 0.35, cheeks: 0.35, skin: '#eeb091', hair: 'dome', hairCol: '#80664c', beard: 'stubble', beardCol: '#8d7358', beardA: 0.12, rosy: 0.75, fine: 1, brow: 0.7, browCol: '#a3805c', browTilt: 0.1, eye: 0.68, eyeLine: 0.85, eyeY: 0.02, eyeGap: 1.02, eyeCol: '#7d93a0', lid: 0.2, nose: 1.35, noseW: 1.6, noseY: 0.03, mouth: 0.95, lips: 0.2, smirk: 3, ears: 1.05, shoes: '#17171c', shoes2: '#ffc52e' }) },
  { id: 'tabios-harris', name: 'Tabios Harris', short: 'TABI', num: 35, moves: { gait: 'block', shot: 'push', post: 'fake', finish: 'push', reach: 0.25, hop: 0.75 }, st: st(3, 6, 3, 3, 6, 9), look: look({ height: 1.2, build: 1.22, muscle: 1.22, gut: 0.3, neck: 0.02, head: 1.08, faceW: 1.02, faceH: 1.13, jaw: 0.84, chin: 0.16, chinW: 0.3, cheeks: 0.6, skin: '#f0b797', hair: 'back', hairCol: '#8a6a48', hairVol: 1.04, recede: 0.03, beard: 'anchor', beardCol: '#6b4a34', tacheCol: '#a4714a', beardA: 0.72, beardL: 0.2, beardW: 0.82, rosy: 0.6, fine: 1, brow: 1, browCol: '#8d6a4a', browTilt: 0.12, eye: 0.68, eyeLine: 0.85, eyeGap: 1.02, eyeCol: '#6f8580', lid: 0.15, glasses: 'rect', frameCol: '#1d1c20', nose: 1.2, noseW: 1.35, noseY: 0.03, mouth: 0.9, lips: 0.4, smirk: 2, ears: 1.15, shoes: '#2b2d33', shoes2: '#e8a02c' }) },
];
export const playerById = (id) => PLAYERS.find((p) => p.id === id);

// col = paita, col2 = numero ja raidat, ui/uiInk = tulostaulun värit
export const OUTFITS = {
  green: { id: 'green', name: 'VIHREÄT', short: 'VIHREÄT', col: '#1f8a45', col2: '#fff6e2', ui: '#1f8a45', uiInk: '#fff6e2' },
  white: { id: 'white', name: 'VALKOISET', short: 'VALKOISET', col: '#f6f1e4', col2: '#1c7a3c', ui: '#fff6e2', uiInk: '#14602d' },
};
