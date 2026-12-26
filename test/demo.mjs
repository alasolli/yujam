// Demo-moodin jokaisen liikkeen pitää toteutua jokaisella hahmolla.
import { clipsFor, find } from '../js/demo.js';
import { PLAYERS } from '../js/characters.js';
let n = 0, bad = 0;
for (const c of PLAYERS) for (const k of clipsFor(c)) { n++; if (k.want && !find(c, k).ok) { bad++; console.log('EI TOTEUDU', c.name, k.name); } }
console.log(n, 'liikettä,', bad, 'epäonnistui'); process.exitCode = bad ? 1 : 0;
