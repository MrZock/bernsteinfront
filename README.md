# Bernsteinfront

Echtzeitstrategie im Browser, in 3D: Basis bauen, Bernstein ernten, Panzer und Fluggeräte produzieren, Computergegner bezwingen. Komplett eigene Welt, eigene Einheiten, eigene Grafik. Kein Build-Schritt, keine Abhängigkeit außer three.js (per CDN).

## Spielen
Lokal: `python3 -m http.server` im Ordner und `http://localhost:8000` öffnen. Auf GitHub Pages: Einstellungen, Pages, Branch `main`, Ordner `/ (root)`.

## Inhalt
- 5 Einsätze und freies Gefecht gegen 1 bis 3 Computergegner (leicht, normal, schwer)
- 2 Fraktionen, 25 Gebäude und Einheiten, 3 Karten, Nebel des Krieges, Speichern und Laden
- Steuerung: Linksklick/Rahmen wählen, Rechtsklick befiehlt, `A` Angriffsmarsch, `S` Stopp, `E` alle Kampfeinheiten, `H` Stammhaus, `Strg+1…9` Gruppen, Leertaste Pause

## Aufbau
`js/sim.js` Spiellogik (ohne Grafik, läuft auch in Node), `js/models.js` Modelle aus Grundkörpern, `js/render.js` three.js-Darstellung, `js/ui.js` Oberfläche und Eingabe.
