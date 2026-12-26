# Yu Jam

2 vastaan 2 -arcadekoris selaimeen. Ei riippuvuuksia eikä käännösvaihetta: `npx http-server` ja avaa `index.html`.

- `js/tuning.js` pelituntuman kaikki säädöt
- `js/sim.js` pelilogiikka: kiinteä 60 Hz askel, pelkkää dataa, ei selainta (valmis verkkopeliä varten)
- `js/teams.js` arpoo kaikista pelaajista kaksi joukkuetta; vaihdot korien jälkeen ovat tiedostossa `sim.js` (SUBS) ja penkki tiedostossa `render.js`
- `js/ai.js` tekoäly, käyttää samaa ohjainta kuin ihminen
- `js/characters.js` pelaajat (nimi, numero, taidot, ulkonäkö) ja asut erikseen
- `js/rig.js` hahmon piirto ja asennot. `look.headImg` korvaa piirretyn pään kuvalla
- `js/render.js` kenttä, kamera, tehosteet · `js/audio.js` äänet · `js/input.js` ohjaus · `js/main.js` valikot ja pelin kulku
- `test/balance.mjs` tekoäly vastaan tekoäly, `test/fuzz.mjs` jumien etsintä, `test/subs.mjs` vaihdot (lisäksi `ai` tai `mash`), `test/touch.mjs` ja `test/shots.mjs` selaimessa (palvelin portissa 8099)

Julkaisu: GitHub Pages haarasta `main`, kansio `/ (root)`. `manifest.webmanifest`, `sw.js` ja `icons/` tekevät pelistä kotinäytölle lisättävän.
