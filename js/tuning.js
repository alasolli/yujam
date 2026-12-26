// Kaikki pelituntuman säädöt yhdessä paikassa. Yksiköt: metri ja sekunti.
export const DEFAULTS = {
  gameSpeed: 1,        // koko pelin nopeus
  runSpeed: 5.3,       // juoksunopeus
  turboSpeed: 7.4,     // turbonopeus
  accel: 46,           // kuinka terävästi pelaaja vastaa ohjaimeen
  turboDrain: 0.30,    // turbon kulutus sekunnissa
  turboRegen: 0.20,
  jumpHeight: 1.2,
  gravity: 14.5,
  dunkRange: 4.4,      // mistä asti donkkiin pääsee (keskivertopelaaja)
  dunkHeight: 1.0,     // donkkien korkeuskerroin
  shotBonus: 0,        // lisätään kaikkien heittojen osumistodennäköisyyteen
  timingWeight: 0.24,  // kuinka paljon heiton ajoitus vaikuttaa
  passSpeed: 17,
  stealChance: 0.30,
  shovePower: 1,
  blockChance: 0.75,
  slowmo: 1,           // hidastusten ja iskupysäytysten voimakkuus
  winScore: 10,        // tästä poikki: ensimmäinen, joka saa näin monta pistettä, voittaa
  pts2: 1,             // tavallisen korin arvo
  pts3: 2,             // kaukoheiton arvo
  shotClock: 20,
};
// Valikon temponappi: kerroin koko pelin nopeudelle
export const PACES = [['Kuntosarja', 0.55], ['Vitosdivari', 0.78], ['Olympialaiset', 1]];
export const TUNE = { ...DEFAULTS };

// Pelin sisällä muutettavat säädöt: [avain, nimi, minimi, maksimi, askel]
export const KNOBS = [
  ['gameSpeed', 'Pelin nopeus', 0.7, 1.4, 0.05],
  ['runSpeed', 'Juoksunopeus', 4, 7.5, 0.25],
  ['turboSpeed', 'Turbonopeus', 5.5, 11, 0.25],
  ['accel', 'Ohjauksen terävyys', 15, 90, 5],
  ['jumpHeight', 'Hypyn korkeus', 0.7, 2.4, 0.1],
  ['dunkRange', 'Donkin lähtöetäisyys', 2.5, 8, 0.25],
  ['dunkHeight', 'Donkin korkeus', 0.5, 2.2, 0.1],
  ['shotBonus', 'Heittojen osuvuus', -0.3, 0.3, 0.05],
  ['timingWeight', 'Ajoituksen merkitys', 0, 0.45, 0.03],
  ['stealChance', 'Riiston onnistuminen', 0.1, 0.7, 0.05],
  ['shovePower', 'Taklauksen voima', 0.5, 2, 0.1],
  ['blockChance', 'Torjunnan onnistuminen', 0.3, 1, 0.05],
  ['slowmo', 'Hidastukset', 0, 2, 0.25],
  ['winScore', 'Pisteet voittoon', 5, 30, 1],
  ['pts2', 'Korin pisteet', 1, 2, 1],
  ['pts3', 'Kaukoheiton pisteet', 2, 3, 1],
];
