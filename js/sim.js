'use strict';
/* Bernsteinfront – Spiellogik. Kennt weder Grafik noch Oberfläche und läuft deshalb auch ohne Browser.
   Maßeinheit: 1 = eine Kachel. S ist der gesamte Spielzustand. */
let N = 96, STARTS = []; const TPS = 20, DT = 1 / TPS, BIG = 1e9; let AI2 = true; /* false: KI ohne Stufen, neue Gebäude und neue Forschung (Vergleichstests) */

/* ---------- Einheiten und Gebäude ----------
   c Kosten, t Bauzeit (s), hp, ar Panzerung, need Voraussetzungen, tab Reiter
   w: r Reichweite, d Schaden, cd Nachladezeit, cls Schadensart, pr Geschoss, spl Flächenradius, aa trifft Luft */
const DEF = {
  hq:    {b:1,n:'Stammhaus',w_:3,h_:3,hp:1800,c:3000,t:60,pow:30,sight:9,d:'Ohne Stammhaus keine neuen Gebäude. Ein Detail, das gern erst danach auffällt.'},
  wind:  {b:1,n:'Windrad',w_:2,h_:2,hp:420,c:300,t:8,pow:100,sight:5,tab:'bau',need:['hq'],d:'Liefert 100 Strom.'},
  smelt: {b:1,n:'Schmelze',w_:3,h_:3,hp:950,c:1400,t:20,pow:-30,sight:6,tab:'bau',need:['hq','wind'],d:'Macht aus Bernstein Geld. Ein Sammler ist inklusive.'},
  bar:   {b:1,n:'Kaserne',w_:2,h_:2,hp:600,c:500,t:12,pow:-20,sight:6,tab:'bau',need:['hq','wind'],d:'Bildet Fußtruppen aus.'},
  yard:  {b:1,n:'Werft',w_:3,h_:3,hp:1000,c:1500,t:22,pow:-30,sight:6,tab:'bau',need:['hq','smelt','bar'],d:'Baut Fahrzeuge. Schiffe wären ohne Meer unpraktisch.'},
  radar: {b:1,n:'Lotsenturm',w_:2,h_:2,hp:600,c:900,t:18,pow:-40,sight:12,tab:'bau',need:['hq','yard'],d:'Schaltet Übersichtskarte (braucht vollen Strom) und bessere Technik frei.'},
  dock:  {b:1,n:'Trockendock',w_:2,h_:2,hp:600,c:800,t:15,pow:-20,sight:5,tab:'bau',need:['hq','yard'],d:'Repariert Fahrzeuge in der Nähe.'},
  pad:   {b:1,n:'Rochennest',w_:3,h_:2,hp:700,c:1000,t:18,pow:-30,sight:6,tab:'bau',need:['hq','radar'],d:'Heimat der Fluggeräte.'},
  lab:   {b:1,n:'Bernsteinlabor',w_:2,h_:2,hp:650,c:1600,t:28,pow:-60,sight:6,tab:'bau',need:['hq','radar'],d:'Schwere Technik für schwere Fälle.'},
  wall:  {b:1,n:'Salzmauer',w_:1,h_:1,hp:350,c:50,t:1,pow:0,sight:2,tab:'wehr',need:['hq','bar'],wall:1,d:'Steht im Weg. Mit Absicht.'},
  gun:   {b:1,n:'Wachturm',w_:1,h_:1,hp:480,c:450,t:10,pow:-10,sight:7,tab:'wehr',need:['hq','bar'],tur:1,d:'Schnellfeuer gegen Fußtruppen und leichte Fahrzeuge.',
          w:{r:6.5,d:9,cd:.22,cls:'mg',pr:'mg'}},
  spear: {b:1,n:'Harpunenturm',w_:1,h_:1,hp:560,c:750,t:14,pow:-20,sight:8,tab:'wehr',need:['hq','yard'],tur:1,d:'Gegen Panzerung und Fluggeräte.',
          w:{r:7.5,d:62,cd:1.9,cls:'ap',pr:'harp',aa:1}},
  kraft: {b:1,n:'Salzkessel',w_:2,h_:2,hp:700,c:900,t:18,pow:220,sight:5,tab:'bau',need:['hq','smelt'],d:'Liefert 220 Strom. Verbrennt Salz, Kommentare und gelegentlich Geduld.'},
  repar: {b:1,n:'Reparaturturm',w_:1,h_:1,hp:400,c:450,t:10,pow:-10,sight:5,tab:'wehr',need:['hq','bar'],max:4,d:'Heilt eigene Fußtruppen (4 %/s) und Fahrzeuge (2,5 %/s) im Umkreis von 4 Kacheln, kostenlos. Höchstens vier. Fluggeräte bleiben außen vor.'},
  flak:  {b:1,n:'Sturmfänger',w_:1,h_:1,hp:520,c:700,t:14,pow:-20,sight:8,tab:'wehr',need:['hq','radar'],tur:1,d:'Luftabwehrturm: schießt ausschließlich auf Fluggeräte, die Reichweite ist groß, der Splitterregen auch. Bodentruppen sind ihm herzlich egal.',
          w:{r:8.5,d:18,cd:.5,cls:'flak',pr:'rocket',spl:.55,aa:1,airOnly:1}},
  forsch:{b:1,n:'Forschungsanlage',w_:3,h_:2,hp:800,c:1800,t:28,pow:-50,sight:6,tab:'bau',need:['hq','lab'],one:1,d:'Senkt Forschungskosten um 20 % und ist für Forschungsstufe 3 Pflicht. Nur eine je Spieler.'},
  sun:   {b:1,n:'Sonnenspiegel',w_:2,h_:2,hp:900,c:2800,t:45,pow:-100,sight:6,tab:'wehr',need:['hq','lab'],one:1,d:'Bündelt alle fünf Minuten Sonnenlicht auf ein Ziel Ihrer Wahl. Sonnencreme hilft nicht.'},

  guard: {n:'Wächter',hp:70,c:100,t:4,ar:'inf',sp:1.55,r:.2,sight:6,tab:'inf',at:'bar',need:['bar'],d:'Günstig, tapfer, zahlreich.',
          w:{r:4.6,d:8,cd:.45,cls:'mg',pr:'mg'}},
  harp:  {n:'Harpunier',hp:65,c:250,t:6,ar:'inf',sp:1.4,r:.2,sight:6.5,tab:'inf',at:'bar',need:['bar'],d:'Gegen Panzer und Fluggeräte.',
          w:{r:5.8,d:34,cd:2.1,cls:'ap',pr:'harp',aa:1}},
  mech:  {n:'Mechaniker',hp:55,c:500,t:9,ar:'inf',sp:1.5,r:.2,sight:5,tab:'inf',at:'bar',need:['bar'],d:'Übernimmt feindliche Gebäude oder setzt eigene vollständig instand. Einmalig.'},
  sani:  {n:'Sanitäter',hp:60,c:250,t:6,ar:'inf',sp:1.5,r:.2,sight:6,tab:'inf',at:'bar',need:['bar'],heal:{r:3,p:.05},d:'Heilt Fußtruppen im Umkreis von 3 Kacheln (5 % der Stärke pro Sekunde), sich selbst nicht. Zwei Sanitäter am selben Patienten helfen, drei sind Geldverschwendung. Keine Waffe, dafür Optimismus.'},
  hecht: {n:'Hecht',hp:190,c:500,t:7,ar:'light',sp:4,r:.38,tr:6,sight:8,tur:1,tab:'veh',at:'yard',need:['yard'],d:'Schneller Späher mit Schnellfeuer.',
          w:{r:5,d:9,cd:.28,cls:'mg',pr:'mg'}},
  samm:  {n:'Sammler',hp:700,c:1100,t:13,ar:'heavy',sp:1.9,r:.55,tr:3,sight:5,tab:'veh',at:'yard',need:['yard','smelt'],harv:1,d:'Erntet Bernstein. Das wichtigste Fahrzeug auf dem Feld.'},
  baufz: {n:'Baufahrzeug',hp:900,c:2800,t:30,ar:'heavy',sp:1.5,r:.62,tr:2.2,sight:6,tab:'veh',at:'yard',need:['yard','radar'],mcv:1,d:'Entfaltet sich zum Stammhaus. So entsteht überall eine zweite Basis.'},
  barsch:{n:'Barsch',hp:380,c:800,t:10,ar:'heavy',sp:2.3,r:.46,tr:3.4,sight:7,tur:1,tab:'veh',at:'yard',need:['yard'],d:'Der verlässliche Kampfpanzer.',
          w:{r:5.6,d:38,cd:1.7,cls:'ap',pr:'shell'}},
  igel:  {n:'Seeigel',hp:260,c:700,t:9,ar:'light',sp:2.7,r:.42,tr:4,sight:7.5,tur:1,tab:'veh',at:'yard',need:['yard'],d:'Stachelraketen gegen Luft und Fußtruppen.',
          w:{r:6.8,d:26,cd:1,cls:'flak',pr:'rocket',spl:.9,aa:1}},
  krabbe:{n:'Krabbe',hp:240,c:1200,t:15,ar:'light',sp:1.5,r:.5,tr:2.6,sight:6,tur:1,tab:'veh',at:'yard',need:['yard','radar'],d:'Laufende Artillerie. Große Reichweite, wenig Humor.',
          w:{r:11,min:3,d:85,cd:4.2,cls:'he',pr:'arc',spl:1.7}},
  kugel: {n:'Kugelfisch',hp:360,c:700,t:9,ar:'light',sp:3.3,r:.42,tr:5,sight:6,tab:'veh',at:'yard',need:['yard','radar'],fac:1,boom:1,d:'Rollt zum Ziel und platzt. Rückgabe ausgeschlossen.',
          w:{r:.5,d:420,cd:9,cls:'he',pr:'boom',spl:2.6}},
  walross:{n:'Walross',hp:950,c:1700,t:20,ar:'heavy',sp:1.45,r:.62,tr:2,sight:7,tur:1,tab:'veh',at:'yard',need:['yard','lab'],d:'Schwerer Doppelrohrpanzer.',
          w:{r:6,d:88,cd:2.1,cls:'ap',pr:'shell',spl:.6}},
  narwal:{n:'Narwal',hp:320,c:1500,t:18,ar:'light',sp:2,r:.48,tr:2.6,sight:8.5,tur:1,tab:'veh',at:'yard',need:['yard','lab'],fac:0,d:'Lichtlanze mit großer Reichweite.',
          w:{r:8.5,d:135,cd:3.4,cls:'beam',pr:'beam'}},
  rochen:{n:'Rochen',hp:260,c:1100,t:14,ar:'air',sp:4.6,r:.55,tr:3.6,sight:9,air:1,tab:'luft',at:'pad',need:['pad'],d:'Fluggerät. Ignoriert Gelände und Vorfahrtsregeln.',
          w:{r:4.4,d:44,cd:1.6,cls:'he',pr:'rocket',spl:.7}},
};
for (const k in DEF) { DEF[k].k = k; if (DEF[k].b) DEF[k].ar = 'bld'; }
/* Ausbaustufen: Kosten c[Zielstufe-1], Zeit t[Zielstufe-1] (s). Fehlendes b.lv = Stufe 1. */
const UPB = {gun: {c: [0, 300, 450], t: [0, 6, 6]}, spear: {c: [0, 500, 750], t: [0, 6, 6]}};
for (const k of ['smelt', 'bar', 'yard']) UPB[k] = {c: [0, Math.round(DEF[k].c * .6), DEF[k].c], t: [0, 15, 25]};
const lvl = b => b.lv || 1;
const MULT = {
  mg:  {inf:1,  light:.6, heavy:.22, bld:.2,  air:.5},
  ap:  {inf:.35,light:1,  heavy:1,   bld:.75, air:.9},
  he:  {inf:1,  light:.85,heavy:.6,  bld:1.15,air:.4},
  beam:{inf:.5, light:1,  heavy:1.05,bld:.8,  air:.5},
  flak:{inf:1.1,light:.7, heavy:.3,  bld:.25, air:1.7},
};
const TABS = ['bau','wehr','inf','veh','luft'];
const DIFF = {
  leicht:{size:4, first:330,gap:210,rate:.7, inc:1,   cap:14,def:2},
  normal:{size:7, first:230,gap:150,rate:1,  inc:1,   cap:30,def:5},
  schwer:{size:10,first:180,gap:105,rate:1.2,inc:1.35,cap:48,def:8},
};
const FAC = [
  {n:'Küstenbund',d:'Gebäude liefern 20 % mehr Strom, Truppen sehen weiter. Eigene Einheit: Narwal.'},
  {n:'Rostgilde', d:'Fahrzeuge halten 12 % mehr aus. Eigene Einheit: Kugelfisch.'},
];

const UPG = {dmg: {sn: 'Munition', n: 'Härtere Munition', d: '+10 % Schaden je Stufe', b: 1200, s: 1100}, arm: {sn: 'Panzerung', n: 'Verstärkte Panzerung', d: '-8 % erlittener Schaden je Stufe', b: 1200, s: 1100}, spd: {sn: 'Antrieb', n: 'Leichtlauf-Antrieb', d: '+6 % Tempo je Stufe', b: 1200, s: 1100},
  sch: {sn: 'Schule', n: 'Schule', d: 'Neue Einheiten starten als Veteran: Stufe 1 Fußtruppen, Stufe 2 auch Fahrzeuge, Stufe 3 Fußtruppen als Elite.', b: 1500, s: 1000},
  cap: {sn: 'Ladewanne', n: 'Größere Ladewanne', d: 'Sammler fassen +20 % je Stufe.', b: 1000, s: 800}, unl: {sn: 'Entladung', n: 'Schnellentladung', d: 'Sammler laden +25 % schneller ab, je Stufe.', b: 1000, s: 800},
  bt: {sn: 'Baukran', n: 'Baukran', d: 'Bauzeit Gebäude -10/-20/-30 %, Einheiten -7/-13/-20 %.', b: 1500, s: 1100}, vis: {sn: 'Lotsenblick', n: 'Lotsenblick', d: 'Sichtweite +1 Kachel je Stufe.', b: 800, s: 700},
  wal: {sn: 'Hartsalz', n: 'Hartsalz-Mauern', d: 'Mauern und Türme halten +15 % mehr aus, je Stufe.', b: 1000, s: 900}, rng: {sn: 'Optik', n: 'Reichweitenoptik', d: 'Waffenreichweite +4 % je Stufe.', b: 1200, s: 1100}};
const BTB = [0, .1, .2, .3], BTU = [0, .07, .13, .2];
const upl = (o, k) => (S.P[o] && S.P[o].up ? S.P[o].up[k] : 0) || 0, upCost = (p, k) => { const c = UPG[k].b + UPG[k].s * ((p.up && p.up[k]) || 0); return count(p, 'forsch') ? Math.round(c * .8) : c; };
/* '' = Forschung möglich, sonst der Grund */
function resWhy(p, k) { if (!UPG[k]) return 'Unbekannt.'; if (!S.blds.some(b => b.o === p.i && (b.k === 'lab' || b.k === 'forsch'))) return 'Benötigt ein Bernsteinlabor.'; const lv = (p.up && p.up[k]) || 0; if (lv >= 3) return 'Höchststufe erreicht.'; if (lv >= 2 && !count(p, 'forsch')) return 'Stufe 3 benötigt eine Forschungsanlage.'; if (p.money < upCost(p, k)) return 'Nicht genug Geld.'; return ''; }
function research(p, k) { if (resWhy(p, k)) return false; p.up = Object.assign({arm: 0, dmg: 0, spd: 0, sch: 0, cap: 0, unl: 0, bt: 0, vis: 0, wal: 0, rng: 0}, p.up); const lv = p.up[k] || 0, c = upCost(p, k); p.money -= c; p.up[k] = lv + 1; const l = S.blds.find(b => b.o === p.i && (b.k === 'lab' || b.k === 'forsch')); ev({t: 'rank', x: l.x, y: l.y, o: p.i}); return true; }
/* Gewehr- und Turmwerte: Stufe/Reichweitenoptik skalieren die Waffe (ohne beides: das Original) */
const WC = {};
function wOf(u) { const W = DEF[u.k].w; if (!W) return W; const lv = u.b ? lvl(u) : 1, rg = u.o !== undefined ? upl(u.o, 'rng') : 0; if (lv === 1 && !rg) return W; const key = u.k + lv + '_' + rg;
  return WC[key] || (WC[key] = {...W, r: W.r * (1 + .04 * rg) * (lv > 1 ? 1.15 : 1), d: W.d * (lv > 1 ? 1.4 : 1), cd: W.cd * (lv > 2 ? .75 : 1)}); }
/* ---------- Hilfen ---------- */
let S = null;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const cellOf = (x, y) => (clamp(y | 0, 0, N - 1)) * N + clamp(x | 0, 0, N - 1);
const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = () => { S.rs = (Math.imul(S.rs, 1664525) + 1013904223) >>> 0; return S.rs / 4294967296; };
const adiff = (a, b) => { let d = (b - a) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return d; };
const ev = e => { if (S.ev.length < 600) S.ev.push(e); if (S.stats) stat(e); };
const def = e => DEF[e.k];
const NAMES_RK = ['', 'Veteran', 'Elite', 'Held']; /*A*/
/* Rückzug (r) / Stürmen (s) für Fußtruppen: u.fx Art, u.fxT Ende (s), u.fxCd frühestens neu ab. Alles mit Defaults lesen. */
const fxOn = u => !!u.fx && S.t < (u.fxT || 0), fxRet = u => u.fx === 'r' && S.t < (u.fxT || 0), fxStorm = u => u.fx === 's' && S.t < (u.fxT || 0);
const fxSp = u => { const f = u.fx; if (!f) return 1; if (S.t < (u.fxT || 0)) return f === 'r' ? 1.4 : 1.3; return f === 's' && S.t < (u.fxT || 0) + 5 ? .75 : 1; };
const stanceOk = u => !u.b && DEF[u.k].ar === 'inf' && S.t >= (u.fxCd || 0);
function stance(us, v) { let n = 0; us = us.filter(stanceOk); if (!us.length) return 0;
  for (const u of us) { u.fx = v; u.fxT = S.t + (v === 'r' ? 6 : 5); u.fxCd = S.t + 25; u.tgt = 0; n++; }
  if (v === 'r') { const hq = S.blds.find(b => b.o === us[0].o && b.k === 'hq') || S.blds.find(b => b.o === us[0].o && !DEF[b.k].wall);
    if (hq) { let mx = 0, my = 0; us.forEach(u => { mx += u.x / us.length; my += u.y / us.length; }); const dx = hq.x - mx, dy = hq.y - my, L = Math.hypot(dx, dy) || 1, r = Math.min(L, 9); order(us, {t: 'move', x: mx + dx / L * r, y: my + dy / L * r}, 1); } }
  else { const tg = us[0].o === S.human ? S.blds.filter(b => b.o !== us[0].o && b.seen && !DEF[b.k].wall) : S.blds.filter(b => b.o !== us[0].o && !DEF[b.k].wall); const idle = us.filter(u => u.od.t === 'idle');
    if (idle.length && tg.length) { let mx = 0, my = 0; idle.forEach(u => { mx += u.x / idle.length; my += u.y / idle.length; }); let b = null, bd = BIG; for (const e of tg) { const d = Math.hypot(e.x - mx, e.y - my); if (d < bd) { bd = d; b = e; } }
      const r = Math.min(bd, 10); order(idle, {t: 'amove', x: mx + (b.x - mx) / bd * r, y: my + (b.y - my) / bd * r}, 1); } }
  return n; }

/* ---------- Karte (vierfach drehsymmetrisch, also fair) ---------- */
function setSize(n) { N = n; const a = Math.round(18 * n / 96), b = n - 1 - a; STARTS = [[a, a], [b, a], [b, b], [a, b]].map(p => [p[0] + .5, p[1] + .5]); }
setSize(96);
function genMap(kind, seed) {
  const K = N / 96, R = mulberry(seed), T = new Uint8Array(N * N), amb = new Float32Array(N * N), keep = new Uint8Array(N * N);
  const perm = Array.from({length: 4096}, R), M = N - 1;
  const g = (x, y) => perm[(x & 63) + (y & 63) * 64];
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const fb = (x, y, o) => vn(x / 11 + o, y / 11 + o) * .65 + vn(x / 5 + o * 2, y / 5) * .35;
  const rot = (x, y) => [[x, y], [M - y, x], [M - x, M - y], [y, M - x]];
  const sym = (x, y, o) => rot(x, y).reduce((s, p) => s + fb(p[0], p[1], o), 0) / 4;
  const cfg = {pfanne: [.07, .05, 0], riff: [.2, .03, 0], see: [.08, .03, 14]}[kind] || [.1, .05, 0];
  const A = new Float32Array(N * N), B = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { A[y * N + x] = sym(x, y, 3.3); B[y * N + x] = sym(x, y, 17.7); }
  const q = (a, f) => Array.from(a).sort((x, y) => y - x)[Math.floor(f * N * N)];
  const qa = q(A, cfg[0]), qb = q(B, cfg[1]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dc = Math.hypot(x - M / 2, y - M / 2);
    if (A[i] > qa) T[i] = 1; else if (B[i] > qb) T[i] = 2;
    if (cfg[2] && dc < (cfg[2] + (A[i] - .5) * 14) * K) T[i] = 2;
  }
  const clear = (cx, cy, r) => rot(cx, cy).forEach(([a, b]) => { for (let y = Math.floor(b - r); y <= b + r; y++) for (let x = Math.floor(a - r); x <= a + r; x++)
    if (inMap(x, y) && Math.hypot(x - a, y - b) <= r) { T[y * N + x] = 0; keep[y * N + x] = 1; } });
  const road = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), w = R() * 6; for (let i = 0; i <= L; i++) { const t = i / L, o = Math.sin(t * Math.PI) * Math.sin(t * 5 + w) * 3;
    clear(x0 + (x1 - x0) * t - (y1 - y0) / L * o, y0 + (y1 - y0) * t + (x1 - x0) / L * o, 2.6); } };
  const a0 = Math.round(18 * K); clear(a0, a0, 12 * Math.sqrt(K));
  const F = [[29, 13, 3.7, 620], [12, 30, 3.3, 560], [47, 9, 3.4, 640], [35, 36, 3, 700]].map(f => [f[0] * K, f[1] * K, f[2], f[3]]);
  if (K > 1.2) F.push([M / 2 - 10 * K, M / 2 - 10 * K, 4.2, 900], [M / 2, 22 * K, 3.6, 760]);
  F.forEach(f => clear(f[0], f[1], f[2] + 2.2));
  road(a0, a0, 47 * K, 9 * K); road(47 * K, 9 * K, 77 * K, 18 * K); road(a0, a0, 35 * K, 36 * K);
  if (!cfg[2]) road(35 * K, 36 * K, 60 * K, 35 * K); else road(35 * K, 36 * K, 47 * K, 24 * K), road(47 * K, 24 * K, 60 * K, 35 * K);
  for (let i = 0; i < N; i++) T[i] = T[i * N] = T[i * N + N - 1] = T[(N - 1) * N + i] = 1;
  F.forEach(f => rot(f[0], f[1]).forEach(([a, b]) => { for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const d = Math.hypot(x - a, y - b);
    if (d < f[2] && !T[y * N + x]) amb[y * N + x] = Math.round(f[3] * (1 - d / f[2] * .6)); } }));
  /* Schiffswracks */
  const props = [];
  for (let tries = 0; tries < 400 * K * K && props.length < Math.round(12 * K * K); tries++) {
    const x = 6 + (R() * 38 * K | 0), y = 6 + (R() * 38 * K | 0), L = 5 + (R() * 3 | 0);
    let ok = true; for (let i = -1; i <= L; i++) for (let j = -1; j < 3; j++) { const c = (y + j) * N + x + i; if (T[c] || keep[c]) ok = false; }
    if (!ok || props.some(p => Math.hypot(p.x - x, p.y - y) < 12)) continue;
    const base = R() < .5 ? 0 : Math.PI;
    rot(x + (L - 1) / 2, y + .5).forEach(([a, b], r) => props.push({x: a + .5, y: b + .5, L, a: base + r * Math.PI / 2}));
    for (let i = 0; i < L; i++) for (let j = 0; j < 2; j++) rot(x + i, y + j).forEach(([a, b]) => T[b * N + a] = 3);
  }
  /* Erreichbarkeit */
  const reg = new Uint8Array(N * N), st = [a0 * N + a0]; reg[st[0]] = 1;
  while (st.length) { const c = st.pop(); for (const d of [1, -1, N, -N]) if (!reg[c + d] && !T[c + d]) { reg[c + d] = 1; st.push(c + d); } }
  return {T, amb, props, reg, keep};
}

/* ---------- Wegfindung: ein Fließfeld je Ziel, von der ganzen Gruppe geteilt ---------- */
const DIRS = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
let fields = new Map(), fpool = [];
function touchMap() { for (const f of fields.values()) fpool.push(f); fields.clear(); const {blk, pen} = S; for (let i = N; i < N * N - N; i++) pen[i] = blk[i] ? 0 : (blk[i - 1] + blk[i + 1] + blk[i - N] + blk[i + N]) * 3; }
function field(c, b) {
  const key = b ? -b.id : c; let f = fields.get(key);
  if (f) return f;
  if (fields.size > 90) { const k = fields.keys().next().value; fpool.push(fields.get(k)); fields.delete(k); }
  f = fpool.pop() || new Int32Array(N * N); f.fill(BIG);
  const {blk, pen} = S, Q = Array.from({length: 32}, () => []); let left = 0;
  const seed = i => { f[i] = 0; Q[0].push(i); left++; };
  if (b) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) seed((b.cy + y) * N + b.cx + x); else seed(c);
  for (let d = 0; left > 0; d++) { const q = Q[d & 31];
    for (let n = 0; n < q.length; n++) { const i = q[n]; left--; if (f[i] !== d) continue; const x = i % N, y = i / N | 0;
      for (let k = 0; k < 8; k++) { const D = DIRS[k], nx = x + D[0], ny = y + D[1]; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const j = ny * N + nx; if (blk[j]) continue;
        if (k > 3 && (blk[y * N + nx] || blk[ny * N + x])) continue;
        const v = d + D[2] + pen[j]; if (v < f[j]) { f[j] = v; Q[v & 31].push(j); left++; } } }
    q.length = 0; }
  fields.set(key, f); return f;
}
function lane(x0, y0, x1, y1) { const {blk} = S, L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / .4) || 1, r = .34;
  for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
    if (blk[cellOf(x - r, y - r)] || blk[cellOf(x + r, y - r)] || blk[cellOf(x - r, y + r)] || blk[cellOf(x + r, y + r)]) return false; } return true; }
function snap(x, y) { const cx = clamp(x | 0, 1, N - 2), cy = clamp(y | 0, 1, N - 2);
  for (let r = 0; r < 40; r++) { let bd = BIG, bx, by; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = cx + i, b = cy + j;
    if (inMap(a, b) && !S.blk[b * N + a] && S.reg[b * N + a]) { const d = Math.hypot(a + .5 - x, b + .5 - y); if (d < bd) { bd = d; bx = a; by = b; } } }
    if (bd < BIG) return r ? [bx + .5, by + .5] : [clamp(x, 1.3, N - 1.3), clamp(y, 1.3, N - 1.3)]; }
  return [x, y]; }

/* ---------- Partie anlegen ---------- */
function newGame(cfg) {
  setSize(cfg.size || 96); const m = (cfg.mapv >= 2 || (typeof MAPDEFS !== 'undefined' && MAPDEFS[cfg.map] && !MAPDEFS[cfg.map].legacy)) ? genMapNew(cfg.map, cfg.seed) : genMap(cfg.map, cfg.seed);
  S = {cfg, t: 0, tick: 0, id: 1, rs: (cfg.seed * 7919 + 13) >>> 0, E: new Map(), units: [], blds: [], shots: [], strikes: [], crates: [], ev: [], over: 0,
    T: m.T, amb: m.amb, amax: m.amb.slice(), props: m.props, reg: m.reg, keep: m.keep, blk: new Uint8Array(N * N), pen: new Uint8Array(N * N), occ: new Int32Array(N * N),
    vis: new Uint8Array(N * N), exp: new Uint8Array(N * N), human: cfg.human ?? 0, ambDirty: true,
    stats: cfg.players.map(() => newStat()), wx: '', wxT: 0, nextEv: cfg.ev ? 200 + (cfg.ev === 2 ? 0 : 150) : 0, evp: null, vein: null, sv: cfg.mode === 'surv' ? {w: 0, next: cfg.grace ?? 120} : null, sx: 0};
  for (let i = 0; i < N * N; i++) S.blk[i] = S.T[i] ? 1 : 0;
  S.P = cfg.players.map((p, i) => ({up: {arm: 0, dmg: 0, spd: 0}, i, fac: p.fac, pal: p.pal ?? i, n: p.n || FAC[p.fac].n, ai: p.ai || null, st: p.st, money: p.money ?? cfg.money ?? 6000, got: 0, kills: 0, lost: 0, built: 0,
    q: {bau: [], wehr: [], inf: [], veh: [], luft: []}, pp: 0, pu: 0, pf: 1, has: {}, dead: false, A: p.ai ? {size: DIFF[p.ai].size, next: Math.max(DIFF[p.ai].first * (p.delay || 1), p.grace || 0), grace: p.grace || 0, alarm: null} : null}));
  S.ambl = []; for (let c = 0; c < N * N; c++) if (S.amb[c] > 0) S.ambl.push([c % N + .5, (c / N | 0) + .5]);
  touchMap();
  S.P.forEach((p, i) => { if (cfg.players[i].ghost) p.ghost = true; });
  S.P.forEach((p, i) => { if (p.ghost) return; const [x, y] = STARTS[p.st], c = cfg.players[i];
    if (cfg.mcv) addU('baufz', i, x, y, Math.PI / 2); else addB('hq', i, (x | 0) - 1, (y | 0) - 1);
    (c.base || []).forEach(k => { const s = aiSpot(p, k); if (s) { const b = addB(k, i, s[0], s[1]); if (k === 'smelt') spawn('samm', i, b); if (k === 'sun') b.ch = c.ch || 0; } });
    const sx = x < N / 2 ? 1 : -1, sy = y < N / 2 ? 1 : -1;
    (c.army || ['guard', 'guard', 'guard', 'barsch']).forEach((k, j) => { const s = snap(x + sx * (4 + j % 6), y + sy * (4 + (j / 6 | 0))); addU(k, i, s[0], s[1], Math.atan2(sy, sx)); }); });
  tally(); see(); return S;
}
function addU(k, o, x, y, a) { const D = DEF[k], P = S.P[o], hp = D.hp * (P.fac === 1 && !D.air && D.ar !== 'inf' ? 1.12 : 1);
  const u = {id: S.id++, k, o, x, y, px: x, py: y, a: a || 0, pa: a || 0, ta: a || 0, pta: a || 0, hp, mx: hp, cd: 0, od: {t: 'idle'}, tgt: 0, ax: x, ay: y, xp: 0, rk: 0, load: 0, st: 0, mv: 0, wt: 0, hit: -99};
  if (D.harv) u.od = {t: 'harv'};
  const sc = upl(o, 'sch'); if (sc && D.w && !D.air) { const rk = D.ar === 'inf' ? (sc >= 3 ? 2 : 1) : sc >= 2 ? 1 : 0; if (rk) { u.rk = rk; u.xp = Math.round((D.c || 500) * (rk > 1 ? 5.1 : 1.85)); } }
  S.E.set(u.id, u); S.units.push(u); return u; }
function addB(k, o, cx, cy) { const D = DEF[k], w = D.w_, h = D.h_;
  const b = {id: S.id++, k, o, b: 1, cx, cy, w, h, x: cx + w / 2, y: cy + h / 2, a: 0, ta: 1, pta: 1, hp: D.hp, mx: D.hp, cd: 0, tgt: 0, born: S.t, ch: 0, rep: false, rx: 0, ry: 0, seen: false, hit: -99, xp: 0, rk: 0};
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = (cy + y) * N + cx + x; S.blk[c] = 1; S.occ[c] = b.id; if (S.amb[c]) { S.amb[c] = 0; S.ambDirty = true; } }
  S.E.set(b.id, b); S.blds.push(b); touchMap();
  for (const u of S.units) if (!DEF[u.k].air && S.occ[cellOf(u.x, u.y)] === b.id) { const s = snap(u.x, u.y); u.x = s[0]; u.y = s[1]; }
  return b; }
function exitOf(b) { return snap(b.x, b.cy + b.h + .5); }
function spawn(k, o, b) { const e = exitOf(b), u = addU(k, o, e[0] + (rnd() - .5) * .3, e[1], Math.PI / 2);
  if (DEF[k].air) { u.x = u.px = b.x; u.y = u.py = b.y; }
  if (!DEF[k].harv) { const r = b.rx ? [b.rx, b.ry] : [e[0] + (rnd() - .5) * 3, e[1] + 1.6 + rnd()]; order([u], {t: 'move', x: r[0], y: r[1]}, 1); }
  return u; }
/* Held (Rang 3): je Typ und Spieler nur einer */
const heroOf = u => S.units.some(v => v !== u && v.o === u.o && v.k === u.k && v.rk === 3);
function killE(e, by) {
  if (!S.E.has(e.id)) return; S.E.delete(e.id); e.hp = 0;
  const p = S.P[e.o]; if (!e.gone) { p.lost++; if (by && by.o !== e.o) { S.P[by.o].kills++; by.xp += DEF[e.k].c; const c = DEF[by.k].c || 500; if (!by.b && by.rk < 3 && by.xp > c * [1.8, 5, 9][by.rk] && (by.rk < 2 || !heroOf(by))) { by.rk++; by.hp = Math.min(by.mx, by.hp + by.mx * .3); ev({t: 'rank', id: by.id, x: by.x, y: by.y, o: by.o}); } } }
  if (e.b) { for (let y = 0; y < e.h; y++) for (let x = 0; x < e.w; x++) { const c = (e.cy + y) * N + e.cx + x; S.blk[c] = S.T[c] ? 1 : 0; S.occ[c] = 0; } S.blds.splice(S.blds.indexOf(e), 1); touchMap(); tally(); }
  else S.units.splice(S.units.indexOf(e), 1);
  ev({t: 'die', x: e.x, y: e.y, k: e.k, b: e.b, o: e.o, id: e.id, w: e.w || 1, sold: e.gone}); }

/* ---------- Befehle ---------- */
function order(us, o, quiet) {
  us = us.filter(u => S.E.has(u.id) && !u.b); if (!us.length) return;
  const tg = o.id ? S.E.get(o.id) : null;
  if (o.t === 'move' || o.t === 'amove') {
    const n = us.length, side = Math.ceil(Math.sqrt(n)); let mx = 0, my = 0; us.forEach(u => { mx += u.x / n; my += u.y / n; });
    const an = Math.atan2(o.y - my, o.x - mx), ca = Math.cos(an), sa = Math.sin(an), base = snap(o.x, o.y);
    /* Kurz reichende Einheiten vorn, Artillerie hinten */
    const list = us.slice().sort((a, b) => (DEF[a.k].w ? DEF[a.k].w.r : 20) - (DEF[b.k].w ? DEF[b.k].w.r : 20));
    const gap = us.some(u => DEF[u.k].r > .3) ? 1.25 : .7;
    list.forEach((u, i) => { const f = n < 2 ? 0 : ((side - 1) / 2 - (i / side | 0)) * gap, s = n < 2 ? 0 : (i % side - (Math.min(side, n - (i / side | 0) * side) - 1) / 2) * gap;
      const air = DEF[u.k].air; let x = base[0] + ca * f - sa * s, y = base[1] + sa * f + ca * s; if (air) { x = clamp(o.x + ca * f - sa * s, 1, N - 1); y = clamp(o.y + sa * f + ca * s, 1, N - 1); } else if (S.blk[cellOf(x, y)]) [x, y] = snap(x, y);
      u.od = {t: o.t, x, y, gx: base[0], gy: base[1]}; u.tgt = 0; u.st = 0; u.wt = 0; u.ax = x; u.ay = y; });
  } else if (o.t === 'stance') stance(us, o.v === 's' ? 's' : 'r');
  else for (const u of us) { const D = DEF[u.k];
    if (o.t === 'stop') { u.od = {t: 'idle'}; u.tgt = 0; u.ax = u.x; u.ay = u.y; }
    else if (o.t === 'deploy') { if (D.mcv) deploy(u); }
    else if (o.t === 'harv') { if (D.harv) u.od = {t: 'harv', c: o.c}; }
    else if (tg && o.t === 'atk') { if (u.k === 'mech') { if (tg.b && !DEF[tg.k].wall) u.od = {t: 'cap', id: tg.id}; } else if (D.w && (!DEF[tg.k].air || D.w.aa)) { u.od = {t: 'atk', id: tg.id}; u.tgt = tg.id; } }
    else if (tg && o.t === 'cap') u.od = u.k === 'mech' ? {t: 'cap', id: tg.id} : u.od;
    u.st = 0; u.wt = 0; }
}
const count = (p, k) => p.has[k] || 0;
function avail(p, k) { const D = DEF[k]; return D.tab && (D.fac === undefined || D.fac === p.fac) && D.need.every(n => count(p, n)) && !(D.one && count(p, k)) && !(D.max && count(p, k) >= D.max); }
function deploy(u) { const D = DEF.hq; if (!S.E.has(u.id)) return false;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const cx = Math.round(u.x - D.w_ / 2) + dx, cy = Math.round(u.y - D.h_ / 2) + dy; let ok = true;
    for (let y = 0; y < D.h_ && ok; y++) for (let x = 0; x < D.w_; x++) { const a = cx + x, b = cy + y; if (!inMap(a, b) || S.blk[b * N + a] || S.amb[b * N + a] > 0) { ok = false; break; } }
    if (!ok) continue; u.gone = true; killE(u); const b = addB('hq', u.o, cx, cy); S.P[u.o].built++; ev({t: 'place', x: b.x, y: b.y, o: u.o, k: 'hq'}); tally(); see(); return true; }
  ev({t: 'nodeploy', o: u.o}); return false; }
function enqueue(p, k) { const D = DEF[k], q = p.q[D.tab]; if (!avail(p, k)) return false;
  if (D.b ? q.length : q.length >= 20) return false; q.push({k, pr: 0, paid: 0, ok: false}); return true; }
function cancel(p, k) { const q = p.q[DEF[k].tab]; for (let i = q.length - 1; i >= 0; i--) if (q[i].k === k) { p.money += q[i].paid; q.splice(i, 1); return true; } return false; }
function canPlace(p, k, cx, cy) { const D = DEF[k]; let near = false;
  for (let y = 0; y < D.h_; y++) for (let x = 0; x < D.w_; x++) { const a = cx + x, b = cy + y; if (!inMap(a, b)) return false; const c = b * N + a; if (S.blk[c] || S.amb[c] > 0) return false; if (p.i === S.human && !S.exp[c]) return false; }
  for (const b of S.blds) if (b.o === p.i && (!DEF[b.k].wall || D.wall)) { const dx = Math.max(b.cx - (cx + D.w_), cx - (b.cx + b.w), 0), dy = Math.max(b.cy - (cy + D.h_), cy - (b.cy + b.h), 0); if (Math.max(dx, dy) <= (D.tab === 'wehr' ? 5 : 3)) { near = true; break; } }
  if (!near) return false;
  for (const u of S.units) if (u.o !== p.i && !DEF[u.k].air && u.x > cx && u.x < cx + D.w_ && u.y > cy && u.y < cy + D.h_) return false;
  return true; }
function place(p, k, cx, cy) { const q = p.q[DEF[k].tab]; if (!q[0] || q[0].k !== k || !q[0].ok || !canPlace(p, k, cx, cy)) return null; q.shift();
  const b = addB(k, p.i, cx, cy); p.built++; tally(); ev({t: 'place', x: b.x, y: b.y, o: p.i, k}); if (k === 'smelt') spawn('samm', p.i, b); return b; }
function sell(b) { S.P[b.o].money += Math.round((DEF[b.k].c + (b.inv || 0)) * .5 * b.hp / b.mx); b.gone = true; ev({t: 'sell', x: b.x, y: b.y, o: b.o}); killE(b); }
function fireSun(b, x, y) { if (b.k !== 'sun' || b.ch < 300 || S.P[b.o].pf < 1) return false; b.ch = 0; S.strikes.push({x, y, t: 0, o: b.o, src: b.id}); ev({t: 'sun', x, y, o: b.o}); return true; }
function tally() { for (const p of S.P) { p.has = {}; p.pp = 0; p.pu = 0; p.xb = {}; }
  for (const b of S.blds) { const p = S.P[b.o], D = DEF[b.k]; p.has[b.k] = (p.has[b.k] || 0) + 1; if (D.pow > 0) p.pp += D.pow * (p.fac === 0 ? 1.2 : 1) * (b.k === 'wind' ? .5 + .5 * b.hp / b.mx : 1); else p.pu -= D.pow;
    const l = lvl(b); if (l > 1 && UPB[b.k]) { p.pu += 10 * (l - 1); p.xb[b.k] = (p.xb[b.k] || 0) + .3 * (l - 1) + (l > 2 && b.k === 'yard' ? 1 : 0); } }
  for (const p of S.P) { p.pp = Math.round(p.pp); p.pf = p.pu > p.pp ? Math.max(.35, p.pp / p.pu) : 1; } }
/* Aufrüsten: '' = möglich, sonst der Grund. Zahlt sofort, die Arbeit läuft in stepB. */
function upWhy(p, b) { const U = UPB[b.k]; if (!U || !b.b || b.o !== p.i) return 'Dieses Gebäude lässt sich nicht aufrüsten.'; const l = lvl(b); if (l >= 3) return 'Höchststufe erreicht.'; if (b.upT !== undefined) return 'Die Aufrüstung läuft bereits.';
  if (!count(p, 'hq') || !count(p, 'wind')) return 'Stufe 2 benötigt Stammhaus und Windrad.'; if (l >= 2 && !(DEF[b.k].tur ? count(p, 'lab') : count(p, 'radar'))) return DEF[b.k].tur ? 'Turm-Stufe 3 benötigt ein Bernsteinlabor.' : 'Stufe 3 benötigt einen Lotsenturm.';
  if (p.money < U.c[l]) return 'Nicht genug Geld.'; return ''; }
function upgradeB(p, b) { if (upWhy(p, b)) return false; const U = UPB[b.k], l = lvl(b); p.money -= U.c[l]; b.inv = (b.inv || 0) + U.c[l]; b.upT = 0; b.upLeft = U.t[l]; ev({t: 'upstart', x: b.x, y: b.y, o: b.o, k: b.k}); return true; }
function upStep(b, p) { const U = UPB[b.k], l = lvl(b), tt = U.t[l]; b.upT += DT / tt * p.pf; b.upLeft = Math.max(0, (1 - b.upT) * tt);
  if (b.upT >= 1) { delete b.upT; delete b.upLeft; b.lv = l + 1; if (b.lv === 3 && DEF[b.k].tur) { const m = DEF[b.k].hp * 1.5; b.hp = b.hp / b.mx * m; b.mx = m; } tally(); ev({t: 'level', x: b.x, y: b.y, o: b.o, k: b.k, lv: b.lv, id: b.id}); } }

/* ---------- Sicht ---------- */
const discs = {};
function disc(r) { r = Math.round(r); if (!discs[r]) { const d = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) d.push(x, y); discs[r] = d; } return discs[r]; }
function see() { const h = S.human; if (h < 0) { S.vis.fill(1); S.exp.fill(1); for (const b of S.blds) b.seen = true; return; }
  S.vis.fill(0); const bonus = S.P[h].fac === 0 ? 1 : 0;
  const vb = upl(h, 'vis') - (S.wx === 'sturm' ? 3 : 0); const mark = e => { const d = disc(DEF[e.k].sight + (e.b ? 0 : bonus) + vb), cx = e.x | 0, cy = e.y | 0; for (let i = 0; i < d.length; i += 2) { const x = cx + d[i], y = cy + d[i + 1]; if (inMap(x, y)) S.vis[y * N + x] = S.exp[y * N + x] = 1; } };
  for (const e of S.units) if (e.o === h) mark(e); for (const e of S.blds) if (e.o === h) mark(e);
  for (const b of S.blds) if (!b.seen && bvis(b)) b.seen = true; }
const bvis = b => { for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (S.vis[(b.cy + y) * N + b.cx + x]) return true; return false; };
const visible = e => e.o === S.human || (e.b ? bvis(e) : S.vis[cellOf(e.x, e.y)]);

/* ---------- Kampf ---------- */
const distTo = (u, t) => { if (!t.b) return Math.hypot(t.x - u.x, t.y - u.y) - DEF[t.k].r; const dx = Math.max(t.cx - u.x, u.x - t.cx - t.w, 0), dy = Math.max(t.cy - u.y, u.y - t.cy - t.h, 0); return Math.hypot(dx, dy); };
let hash = [], HW = 24;
function rehash() { if (!hash.length) hash = Array.from({length: HW * HW}, () => []); for (const h of hash) h.length = 0; for (const u of S.units) hash[(clamp(u.y / 4 | 0, 0, HW - 1)) * HW + clamp(u.x / 4 | 0, 0, HW - 1)].push(u); }
function around(x, y, r, fn) { const x0 = clamp((x - r) / 4 | 0, 0, HW - 1), x1 = clamp((x + r) / 4 | 0, 0, HW - 1), y0 = clamp((y - r) / 4 | 0, 0, HW - 1), y1 = clamp((y + r) / 4 | 0, 0, HW - 1);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const h = hash[j * HW + i]; for (let n = 0; n < h.length; n++) fn(h[n]); } }
function acquire(u, R) { const D = DEF[u.k], W = D.w; let best = null, bs = BIG; const hum = u.o === S.human;
  const test = t => { if (t.o === u.o || t.hp <= 0) return; const T = DEF[t.k]; if (T.air && !W.aa) return; if (W.airOnly && !T.air) return; /*A*/ const d = distTo(u, t); if (d > R || (W.min && d < W.min)) return; if (hum && !visible(t)) return;
    let s = d - MULT[W.cls][T.ar] * 3.5 + (t.hp / t.mx) * 1.2; if (T.b) s += T.w ? 0 : 7; else if (!T.w) s += 2; if (T.wall) s += 12; if (s < bs) { bs = s; best = t; } };
  around(u.x, u.y, R + 1, test); if (!best || !DEF[best.k].w) for (const b of S.blds) if (Math.abs(b.x - u.x) < R + 3 && Math.abs(b.y - u.y) < R + 3) test(b);
  return best; }
function damage(t, d, cls, src) { if (!S.E.has(t.id)) return; const D = DEF[t.k]; t.hp -= d * MULT[cls][D.ar] * (1 - .08 * upl(t.o, 'arm')) * (t.rk === 3 ? .75 : 1) * (t.fx === 'r' && S.t < (t.fxT || 0) ? .7 : 1) * (t.b && (D.wall || D.tur) && upl(t.o, 'wal') ? 1 / (1 + .15 * upl(t.o, 'wal')) : 1); const was = t.hit; t.hit = S.t; t.by = src ? src.id : 0;
  const p = S.P[t.o]; if (p.A && src && (t.b || D.harv)) p.A.alarm = {x: t.x, y: t.y, t: S.t};
  if (t.o === S.human && src && S.t - was > 6) ev({t: 'alarm', x: t.x, y: t.y, b: t.b, h: D.harv});
  if (t.hp <= 0) killE(t, src);
  else if (!t.b && src && !t.tgt && t.od.t === 'idle' && D.w && !D.boom && src.o !== t.o && S.E.has(src.id) && (!DEF[src.k].air || D.w.aa)) t.tgt = src.id; }
function blast(x, y, r, d, cls, src, o, air) { const L = [];
  around(x, y, r + 1, u => { if (u.o !== o && !!DEF[u.k].air === !!air) { const q = Math.hypot(u.x - x, u.y - y) - DEF[u.k].r; if (q < r) L.push([u, q]); } });
  if (!air) for (const b of S.blds) if (b.o !== o) { const q = distTo({x, y}, b); if (q < r) L.push([b, q]); }
  for (const [e, q] of L) damage(e, d * (1 - .6 * Math.max(0, q) / r), cls, src); }
function fire(u, t) { const W = wOf(u), rk = 1 + .18 * u.rk, d = W.d * rk * (1 + .1 * upl(u.o, 'dmg')); u.cd = W.cd * (.94 + rnd() * .12) / (fxStorm(u) ? 1.25 : 1);
  const an = Math.atan2(t.y - u.y, t.x - u.x), e = {t: 'fire', id: u.id, k: u.k, pr: W.pr, x: u.x, y: u.y, tx: t.x, ty: t.y, a: an, z: DEF[u.k].air ? 2.4 : 0, tz: DEF[t.k].air ? 2.4 : t.b ? .5 : .25};
  ev(e);
  if (W.pr === 'mg' || W.pr === 'beam') damage(t, d, W.cls, u);
  else if (W.pr === 'boom') { ev({t: 'boom', x: u.x, y: u.y, r: W.spl}); blast(u.x, u.y, W.spl, d, 'he', u, u.o); if (S.E.has(u.id)) killE(u); }
  else { const L = Math.hypot(t.x - u.x, t.y - u.y), sp = {shell: 15, harp: 11, rocket: 9, arc: 7}[W.pr]; let tx = t.x, ty = t.y; if (W.pr === 'arc') { tx += (rnd() - .5) * .9; ty += (rnd() - .5) * .9; }
    S.shots.push({id: S.id++, pr: W.pr, x: u.x + Math.cos(an) * .5, y: u.y + Math.sin(an) * .5, sx: u.x, sy: u.y, z0: e.z || (u.b ? 1.1 : .45), tz: e.tz, tx, ty, tid: W.pr === 'arc' ? 0 : t.id, T: Math.max(.08, L / sp), t: 0, d, cls: W.cls, spl: W.spl || 0, src: u.id, o: u.o, air: !!DEF[t.k].air}); } }
function stepShots() { for (let i = S.shots.length - 1; i >= 0; i--) { const s = S.shots[i]; s.t += DT; const t = s.tid && S.E.get(s.tid); if (t) { s.tx = t.x; s.ty = t.y; }
  if (s.t >= s.T) { S.shots.splice(i, 1); const src = S.E.get(s.src) || {id: 0, o: s.o, k: 'guard', xp: 0, rk: 2, hp: 0, mx: 1, b: 1}; ev({t: 'hit', x: s.tx, y: s.ty, z: s.tz, pr: s.pr, r: s.spl});
    if (s.spl) blast(s.tx, s.ty, s.spl, s.d, s.cls, src, s.o, s.air); else if (t) damage(t, s.d, s.cls, src); } } }

/* ---------- Bewegung ---------- */
function go(u, gx, gy, b, sp) { const D = DEF[u.k]; let tx = gx, ty = gy;
  if (!D.air) { if (--u.wt <= 0 || u.wt === undefined) { u.wt = 4; u.wx = gx; u.wy = gy;
      const direct = Math.hypot(gx - u.x, gy - u.y) < 14 && (b ? distTo(u, b) < 1.2 : lane(u.x, u.y, gx, gy));
      if (!direct) { const f = field(cellOf(gx, gy), b); let c = cellOf(u.x, u.y), x = c % N, y = c / N | 0, got = false;
        for (let i = 0; i < 6; i++) { let bv = f[y * N + x], bx = -1, by; for (let k = 0; k < 8; k++) { const a = x + DIRS[k][0], e = y + DIRS[k][1]; if (!inMap(a, e)) continue; if (k > 3 && (S.blk[y * N + a] || S.blk[e * N + x])) continue; const v = f[e * N + a]; if (v < bv) { bv = v; bx = a; by = e; } }
          if (bx < 0) break; if (i && !lane(u.x, u.y, bx + .5, by + .5)) break; x = bx; y = by; got = true; u.wx = x + .5; u.wy = y + .5; if (bv === 0) break; }
        if (!got && f[c] >= BIG) { const s = snap(u.x, u.y); u.wx = s[0]; u.wy = s[1]; } } }
    tx = u.wx; ty = u.wy; }
  const dx = tx - u.x, dy = ty - u.y, L = Math.hypot(dx, dy); if (L < .02) return; let v = D.sp * (sp || 1) * DT * (1 + .06 * upl(u.o, 'spd')) * (u.aur ? 1.1 : 1) * (u.fx ? fxSp(u) : 1); const an = Math.atan2(dy, dx);
  if (D.ar === 'inf') { u.a += clamp(adiff(u.a, an), -.6, .6); v = Math.min(v, L); shift(u, dx / L * v, dy / L * v); }
  else { const df = adiff(u.a, an); u.a += clamp(df, -D.tr * DT, D.tr * DT); v *= Math.max(0, Math.cos(df)) ** 1.5; v = Math.min(v, L); if (D.air) shift(u, dx / L * v, dy / L * v); else shift(u, Math.cos(u.a) * v, Math.sin(u.a) * v); }
  u.mv = 1; }
function shift(u, dx, dy) { if (DEF[u.k].air) { u.x = clamp(u.x + dx, 1, N - 1); u.y = clamp(u.y + dy, 1, N - 1); return; }
  const r = .28, inside = S.blk[cellOf(u.x, u.y)]; const ok = (x, y) => inside ? inMap(x, y) : !(S.blk[cellOf(x - r, y - r)] || S.blk[cellOf(x + r, y - r)] || S.blk[cellOf(x - r, y + r)] || S.blk[cellOf(x + r, y + r)]);
  if (ok(u.x + dx, u.y + dy)) { u.x += dx; u.y += dy; } else if (ok(u.x + dx, u.y)) u.x += dx; else if (ok(u.x, u.y + dy)) u.y += dy; else if (!S.blk[cellOf(u.x + dx, u.y + dy)]) { u.x += dx; u.y += dy; } }
function separate() { for (const u of S.units) { const D = DEF[u.k]; around(u.x, u.y, 1.3, v => { if (v.id <= u.id) return; const V = DEF[v.k]; if (!!V.air !== !!D.air) return; let dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy); const m = D.r + V.r + .04; if (d >= m) return;
    if (d < .01) { dx = rnd() - .5; dy = rnd() - .5; d = Math.hypot(dx, dy) || 1; } let p = (m - d) * .45; let wu = V.r / (D.r + V.r), wv = 1 - wu; if (u.fix) { wu *= .15; } if (v.fix) { wv *= .15; }
    /* Seitlich ausweichen, damit sich Gegenverkehr nicht verkeilt */
    const nx = dx / d, ny = dy / d, sx = -ny * .35, sy = nx * .35; shift(u, -(nx + sx) * p * wu, -(ny + sy) * p * wu); shift(v, (nx + sx) * p * wv, (ny + sy) * p * wv); }); } }

function stepUnit(u) { const D = DEF[u.k], W = wOf(u); u.px = u.x; u.py = u.y; u.pa = u.a; u.pta = u.ta; u.mv = 0; u.fix = 0; if (u.cd > 0) u.cd -= DT;
  if (u.rk > 1 && S.t - u.hit > 5 && u.hp < u.mx) u.hp = Math.min(u.mx, u.hp + u.mx * .01 * DT * 2);
  let o = u.od, tg = u.tgt ? S.E.get(u.tgt) : null; if (tg && tg.o === u.o) tg = null; if (!tg) u.tgt = 0;
  if (D.harv) return harvest(u, D);
  if (o.t === 'cap') { const b = S.E.get(o.id); if (!b) { u.od = {t: 'idle'}; return; } if (distTo(u, b) < .55) { if (b.o === u.o) b.hp = b.mx; else { ev({t: 'cap', x: b.x, y: b.y, o: u.o, from: b.o}); b.o = u.o; b.tgt = 0; b.rx = 0; b.rep = false; } tally(); u.gone = true; killE(u); } else go(u, b.x, b.y, b); return; }
  const scan = (S.tick + u.id) % 8 === 0, ret = fxRet(u) || (u.cf && o.t !== 'atk'); if (ret) { tg = null; u.tgt = 0; } /*Waffenruhe*/
  if (D.heal) healStep(u, D);
  if (W && !ret) {
    if (o.t === 'atk') { if (!tg) { u.od = o = {t: 'idle'}; u.ax = u.x; u.ay = u.y; } }
    else if (scan && !D.boom && (!tg || !tg.b === false || distTo(u, tg) > W.r)) { const R = o.t === 'move' ? W.r : o.t === 'amove' ? Math.max(W.r, D.sight) + 1 : u.hold ? W.r : Math.max(W.r, Math.min(D.sight, W.r + 2)); const n = acquire(u, R); if (n) { u.tgt = n.id; tg = n; } }
    else if (scan && D.boom && !tg && o.t !== 'move') { const n = acquire(u, 5); if (n) { u.tgt = n.id; tg = n; } }
    if (tg && o.t !== 'atk' && !visible(tg) && u.o === S.human) { u.tgt = 0; tg = null; } }
  let aim = null, mvg = false;
  if (tg && W) { const d = distTo(u, tg), inR = d <= W.r && !(W.min && d < W.min);
    if (o.t === 'move') { if (inR && D.tur) aim = tg; else u.tgt = 0; }
    else { const leash = o.t === 'idle' && (u.hold ? !inR : Math.hypot(u.x - u.ax, u.y - u.ay) > 8);
      if (inR) aim = tg; else if (leash) { u.tgt = 0; } else if (W.min && d < W.min) { if (o.t !== 'atk') u.tgt = 0; const an = Math.atan2(u.y - tg.y, u.x - tg.x); go(u, clamp(u.x + Math.cos(an) * 2, 1, N - 1), clamp(u.y + Math.sin(an) * 2, 1, N - 1)); mvg = true; }
      else { go(u, tg.x, tg.y, tg.b ? tg : null); mvg = true; } } }
  if (!mvg && !(aim && o.t !== 'move')) {
    if (o.t === 'move' || o.t === 'amove') { const L = Math.hypot(o.x - u.x, o.y - u.y);
      if (L < .22) { u.od = {t: 'idle'}; u.ax = u.x; u.ay = u.y; }
      else { const near = L < 5 && lane(u.x, u.y, o.x, o.y), bx = u.x, by = u.y; if (D.air || near) go(u, o.x, o.y); else go(u, o.gx, o.gy);
        /* Festgefahren? */
        if (!near && Math.hypot(o.gx - u.x, o.gy - u.y) < .6) { o.gx = o.x; o.gy = o.y; u.st += 4; }
        u.st = Math.max(0, u.st + (Math.hypot(u.x - (u.lx ?? 0), u.y - (u.ly ?? 0)) < D.sp * .1 ? 1 : -4)); if (S.tick % 10 === u.id % 10) { u.lx = bx; u.ly = by; }
        if (u.st > 40 && L < 4 || u.st > 160) { u.od = {t: 'idle'}; u.ax = u.x; u.ay = u.y; u.st = 0; } } }
    else if (o.t === 'idle' && !tg && Math.hypot(u.x - u.ax, u.y - u.ay) > 2.5) { if (lane(u.x, u.y, u.ax, u.ay) || D.air) go(u, u.ax, u.ay); else { u.od = {t: 'move', x: u.ax, y: u.ay, gx: u.ax, gy: u.ay}; } } }
  if (u.mv && !D.air && (D.ar === 'heavy' || D.ar === 'light')) around(u.x, u.y, .8, v => { if (v.o !== u.o && DEF[v.k].ar === 'inf' && Math.hypot(v.x - u.x, v.y - u.y) < D.r + .14) damage(v, 45, 'he', u); });
  if (W) shootAt(u, D, W, aim); }
/* Sanitäter: Heilaura auf eigene Fußtruppen, höchstens zwei Heiler je Patient und Tick; folgt untätig der nächsten Truppe */
function healStep(u, D) { const H = D.heal, g = H.p * DT;
  around(u.x, u.y, H.r, v => { if (v === u || v.o !== u.o || DEF[v.k].ar !== 'inf' || v.hp >= v.mx || Math.hypot(v.x - u.x, v.y - u.y) > H.r) return; if (v.hlT !== S.tick) { v.hlT = S.tick; v.hlN = 0; } if (v.hlN >= 2) return; v.hlN++; v.hp = Math.min(v.mx, v.hp + v.mx * g); if (S.tick % 12 === (u.id + v.id) % 12) ev({t: 'spark', x: v.x, y: v.y}); });
  if (u.od.t === 'idle' && (S.tick + u.id) % 8 === 0) { let b = null, bd = BIG; around(u.x, u.y, 9, v => { if (v.o !== u.o || v === u || !DEF[v.k].w || DEF[v.k].air || DEF[v.k].harv) return; const d = Math.hypot(v.x - u.x, v.y - u.y) - (DEF[v.k].ar === 'inf' ? 1 : 0) - (v.hp < v.mx ? 2 : 0); if (d < bd || (d === bd && v.id < b.id)) { bd = d; b = v; } });
    if (b && Math.hypot(b.x - u.ax, b.y - u.ay) > 2) { u.ax = b.x - Math.sign(b.x - u.x) * .8; u.ay = b.y - Math.sign(b.y - u.y) * .8; } } }
function shootAt(u, D, W, aim) { if (aim) { const an = Math.atan2(aim.y - u.y, aim.x - u.x); if (D.tur) { u.ta += clamp(adiff(u.ta, an), -.32, .32); } else { u.a += clamp(adiff(u.a, an), -(D.tr || 9) * DT * 1.3, (D.tr || 9) * DT * 1.3); u.ta = u.a; if (!D.boom) u.fix = 1; }
    if (u.cd <= 0 && Math.abs(adiff(u.ta, an)) < .2) fire(u, aim); }
  else if (!u.b) u.ta += clamp(adiff(u.ta, u.a), -.12, .12); }

/* ---------- Bernstein ernten ---------- */
const capOf = u => 600 * (1 + .2 * upl(u.o, 'cap'));
function findAmb(u, x, y) { let b = -1, bs = BIG; const taken = new Set(); for (const v of S.units) if (v !== u && v.od.t === 'harv' && v.od.c !== undefined) taken.add(v.od.c);
  for (let c = 0; c < N * N; c++) if (S.amb[c] > 20 && S.reg[c] && !taken.has(c)) { const d = Math.hypot(c % N + .5 - x, (c / N | 0) + .5 - y) - Math.min(2, S.amb[c] / 200); if (d < bs) { bs = d; b = c; } } return b; }
function harvest(u, D) { const o = u.od, CAP = capOf(u); u.ta = u.a;
  if (o.t === 'move' || o.t === 'amove') { if (Math.hypot(o.x - u.x, o.y - u.y) < .4 || u.st > 60) { u.od = {t: 'idle'}; u.st = 0; } else { const bx = u.x, by = u.y; go(u, o.x, o.y); if (Math.hypot(bx - u.x, by - u.y) < .01) u.st++; } return; }
  if (o.t !== 'harv') { u.idl = (u.idl || 0) + DT; if (u.idl > 12) { u.idl = 0; u.od = {t: 'harv'}; } return; }
  if (u.load >= CAP || o.ret) { let b = o.b && S.E.get(o.b); if (!b || b.o !== u.o || b.k !== 'smelt') { b = null; let bd = BIG; for (const e of S.blds) if (e.o === u.o && e.k === 'smelt') { const d = distTo(u, e); if (d < bd) { bd = d; b = e; } } o.b = b ? b.id : 0; } if (!b) return;
    if (distTo(u, b) < 1.15) { u.fix = 1; const v = Math.min(u.load, 350 * DT * (1 + .25 * upl(u.o, 'unl'))), p = S.P[u.o], g = v * (p.ai ? DIFF[p.ai].inc : 1) * (1 + .35 * (lvl(b) - 1)); u.load -= v; p.money += g; p.got += g; if (u.load <= 0) { u.load = 0; o.ret = 0; o.c = undefined; o.b = 0; } } else go(u, b.x, b.y, b); return; }
  if (o.c === undefined || S.amb[o.c] < 1) { if (u.wait > 0) { u.wait -= DT; return; } let x = u.x, y = u.y; if (u.lc !== undefined) { x = u.lc % N; y = u.lc / N | 0; } const c = findAmb(u, x, y); if (c < 0) { if (u.load > 0) o.ret = 1; else u.wait = 3; return; } o.c = u.lc = c; }
  const x = o.c % N + .5, y = (o.c / N | 0) + .5; if (Math.hypot(x - u.x, y - u.y) < .7) { u.fix = 1; const v = Math.min(42 * DT, S.amb[o.c], CAP - u.load); S.amb[o.c] -= v; u.load += v; u.dig = S.t; if (S.tick % 10 === 0) S.ambDirty = true; if (u.load >= CAP) o.ret = 1; } else { const bx = u.x, by = u.y; go(u, x, y); if (Math.hypot(bx - u.x, by - u.y) < .005) { if (++u.st > 60) { u.st = 0; o.c = undefined; u.lc = undefined; } } else u.st = Math.max(0, u.st - 1); } }

/* ---------- Gebäude und Produktion ---------- */
function stepB(b) { const D = DEF[b.k], p = S.P[b.o]; b.pta = b.ta; if (b.cd > 0) b.cd -= DT;
  if (b.upT !== undefined) { upStep(b, p); if (S.tick % 10 === 0) ev({t: 'upfx', x: b.x, y: b.y, w: b.w, id: b.id}); }
  if (D.w && p.pf >= 1 && S.t - b.born > 1.5 && b.upT === undefined) { const W = wOf(b); let t = b.tgt && S.E.get(b.tgt); if (t && (t.o === b.o || distTo(b, t) > W.r)) t = null; if (!t && (S.tick + b.id) % 6 === 0) t = acquire(b, W.r); b.tgt = t ? t.id : 0; shootAt(b, D, W, t); }
  if (b.k === 'repar' && p.pf >= 1) around(b.x, b.y, 4, u => { if (u.o === b.o && !DEF[u.k].air && u.hp < u.mx && Math.hypot(u.x - b.x, u.y - b.y) < 4) { u.hp = Math.min(u.mx, u.hp + u.mx * (DEF[u.k].ar === 'inf' ? .04 : .025) * DT); if (S.tick % 12 === 0) ev({t: 'spark', x: u.x, y: u.y}); } });
  if (b.k === 'sun' && p.pf >= 1 && b.ch < 300) { b.ch += DT; if (b.ch >= 300) { b.ch = 300; ev({t: 'sunready', o: b.o}); } }
  if (b.k === 'dock' && p.pf >= 1) around(b.x, b.y, 4, u => { if (u.o === b.o && DEF[u.k].ar !== 'inf' && u.hp < u.mx && Math.hypot(u.x - b.x, u.y - b.y) < 3.6 && p.money > 1) { const v = Math.min(u.mx - u.hp, u.mx * .06 * DT); u.hp += v; p.money -= v / u.mx * DEF[u.k].c * .25; if (S.tick % 12 === 0) ev({t: 'spark', x: u.x, y: u.y}); } });
  if (b.rep) { if (b.hp >= b.mx) b.rep = false; else if (p.money > 1) { const v = Math.min(b.mx - b.hp, 28 * DT); b.hp += v; p.money -= v / b.mx * D.c * .35; if (S.tick % 14 === 0) ev({t: 'spark', x: b.x + (rnd() - .5) * b.w, y: b.y + (rnd() - .5) * b.h}); } } }
function stepP(p) { if (p.dead) return; const rate = p.ai ? DIFF[p.ai].rate : 1;
  for (const tab of TABS) { const q = p.q[tab]; if (!q.length) continue; const it = q[0], D = DEF[it.k];
    if (!D.need.every(n => count(p, n))) { p.money += it.paid; q.shift(); continue; }
    if (it.ok) { if (!D.b) release(p, q, it); continue; }
    const bt = upl(p.i, 'bt'), n = D.b ? 1 : count(p, D.at) + ((p.xb && p.xb[D.at]) || 0), step = DT / D.t * rate * p.pf * (1 + .4 * (n - 1)) * (bt ? 1 / (1 - (D.b ? BTB : BTU)[bt]) : 1), cost = D.c * Math.min(step, 1 - it.pr); it.hold = p.money < cost; if (it.hold) continue;
    p.money -= cost; it.paid += cost; it.pr += step; if (it.pr >= 1) { it.pr = 1; it.ok = true; if (D.b) ev({t: 'ready', o: p.i, k: it.k}); else release(p, q, it); } } }
function release(p, q, it) { const D = DEF[it.k]; let b = null; for (const e of S.blds) if (e.o === p.i && e.k === D.at && (!b || e.prim)) b = e; if (!b) return; q.shift(); spawn(it.k, p.i, b); p.built++; ev({t: 'unit', o: p.i, k: it.k}); }

/* ---------- Computergegner ---------- */
function aiBuild(p, X) { const easy = p.ai === 'leicht', t = S.t;
  if (!p.q.wehr.length && t > 500 && count(p, 'repar') < (easy ? 1 : 2) && p.money > 800 && avail(p, 'repar')) enqueue(p, 'repar');
  if (S.blds.some(b => b.o === p.i && b.upT !== undefined && !DEF[b.k].tur)) return;
  const res = easy ? 1400 : 700; if (t < (easy ? 360 : 240) || (easy && rnd() < .6)) return;
  for (const k of ['smelt', 'bar', 'yard']) for (const b of S.blds) if (b.o === p.i && b.k === k && !upWhy(p, b) && p.money > UPB[k].c[lvl(b)] + res) { upgradeB(p, b); return; }
  if (t > 400 && p.money > 1500) for (const b of S.blds) if (b.o === p.i && DEF[b.k].tur && !upWhy(p, b)) { upgradeB(p, b); return; } }
function aiSpot(p, k) { const D = DEF[k], hq = S.blds.find(b => b.o === p.i && b.k === 'hq') || S.blds.find(b => b.o === p.i); if (!hq) return null; const mid = (N - 1) / 2, rad = 17 + (N - 96) / 6, dx = mid - hq.x, dy = mid - hq.y, L = Math.hypot(dx, dy) || 1; let best = null, bs = BIG;
  for (let y = 2; y < N - 5; y++) for (let x = 2; x < N - 5; x++) { const cx = x + D.w_ / 2, cy = y + D.h_ / 2, d = Math.hypot(cx - hq.x, cy - hq.y); if (d > rad) continue; let ok = true;
    for (let j = -1; j <= D.h_ && ok; j++) for (let i = -1; i <= D.w_; i++) { const c = (y + j) * N + x + i; if (S.blk[c] || (S.amb[c] > 0 && i >= 0 && j >= 0 && i < D.w_ && j < D.h_)) { ok = false; break; } }
    if (!ok) continue; if (S.occ[(y + D.h_ + 1) * N + x + 1]) continue;
    let s = d + rnd() * 2; const front = ((cx - hq.x) * dx + (cy - hq.y) * dy) / L;
    if (k === 'smelt') { let a = BIG; for (const f of S.ambl || []) a = Math.min(a, Math.hypot(f[0] - cx, f[1] - cy)); s = d * .5 + Math.abs(a - 4.5) * 2; } else if (D.tab === 'wehr' && k !== 'sun' && k !== 'repar') s = Math.abs(front - 8.5) * 2 + rnd() * 9; else if (k === 'wind' || k === 'sun' || k === 'lab' || k === 'kraft' || k === 'forsch') s = d + front * .8 + rnd() * 2;
    if (s < bs && canPlace(p, k, x, y)) { bs = s; best = [x, y]; } }
  return best; }
function aiNext(p) { const h = k => count(p, k), t = S.t, easy = p.ai === 'leicht'; if (!h('wind')) return 'wind'; if (p.pp - p.pu < 25) return AI2 && avail(p, 'kraft') && p.money > 1500 && h('kraft') < 3 ? 'kraft' : 'wind';
  const L = [['smelt', 1, 0], ['bar', 1, 0], ['yard', 1, 40], ['smelt', 2, easy ? 420 : 120], ['radar', 1, easy ? 420 : 200], ['dock', 1, 330], ['lab', 1, easy ? 900 : 400], ['pad', 1, easy ? 800 : 480], ['yard', 2, easy ? 1e9 : 520], ['smelt', 3, 600], ['bar', 2, 700]]; if (AI2) L.push(['forsch', 1, easy ? 1e9 : 800]);
  for (const [k, n, at] of L) if (h(k) < n && t >= at && avail(p, k)) return k; return null; }
function aiTarget(p, x, y) { let b = null, bs = BIG; for (const e of S.blds) if (e.o !== p.i && !DEF[e.k].wall) { const d = Math.hypot(e.x - x, e.y - y) + (e.o === S.human ? 0 : 12); if (d < bs) { bs = d; b = e; } } return b; }
function aiThink(p) { const A = p.A, X = DIFF[p.ai], mine = S.units.filter(u => u.o === p.i), army = mine.filter(u => DEF[u.k].w); { const m = mine.find(u => u.k === 'baufz'); if (m && !S.blds.some(b => b.o === p.i)) { deploy(m); return; } } if (S.cfg.demo) { for (const u of army) if (u.od.t === 'idle' && !u.tgt) { const t = aiTarget(p, u.x, u.y); if (t) order([u], {t: 'amove', x: t.x + rnd() * 4 - 2, y: t.y + rnd() * 4 - 2}); } }
  for (const tab of ['bau', 'wehr']) { const q = p.q[tab]; if (q[0] && q[0].ok) { const s = aiSpot(p, q[0].k); if (s) place(p, q[0].k, s[0], s[1]); else cancel(p, q[0].k); } }
  if (!p.q.bau.length) { const k = aiNext(p); if (k) enqueue(p, k); }
  const guns = count(p, 'gun') + count(p, 'spear'); if (!p.q.wehr.length && p.money > 900) { const fa = AI2 ? S.units.filter(u => u.o !== p.i && DEF[u.k].air).length : 0, fw = fa < 2 ? 0 : Math.min(p.ai === 'leicht' ? 1 : 4, 1 + (fa / 3 | 0)); if (fw > count(p, 'flak') && avail(p, 'flak') && p.money > 1100) enqueue(p, 'flak'); else if (guns < Math.min(X.def, S.t / 100)) enqueue(p, count(p, 'gun') > count(p, 'spear') && avail(p, 'spear') ? 'spear' : 'gun'); else if (p.ai !== 'leicht' && S.t > Math.max(700, A.grace || 0) && p.money > 2500) enqueue(p, 'sun'); }
  const harv = mine.filter(u => DEF[u.k].harv).length, wantH = Math.min(6, count(p, 'smelt') * 2); if (!p.q.veh.length) { if (harv < wantH && avail(p, 'samm')) enqueue(p, 'samm'); else if (army.length < X.cap && p.money > 700) { const o = [['barsch', 5], ['hecht', S.t < 400 ? 2 : .5], ['igel', 2], ['krabbe', 1.6], ['kugel', 1], ['walross', 3], ['narwal', 2.4]].filter(e => avail(p, e[0])); let r = rnd() * o.reduce((s, e) => s + e[1], 0); for (const e of o) if ((r -= e[1]) <= 0) { enqueue(p, e[0]); break; } } }
  if (!p.q.inf.length && army.length < X.cap && p.money > 250 && (S.t < 300 || p.money > 900)) { const sn = army.filter(u => DEF[u.k].ar === 'inf').length; if (AI2 && avail(p, 'sani') && p.ai !== 'leicht' && sn >= 8 && mine.filter(u => u.k === 'sani').length < Math.min(3, sn / 8 | 0) && rnd() < .3) enqueue(p, 'sani'); else enqueue(p, rnd() < .6 ? 'guard' : 'harp'); }
  if (!p.q.luft.length && S.t > (A.grace || 0) && army.length < X.cap && p.money > 1500 && avail(p, 'rochen') && mine.filter(u => u.k === 'rochen').length < 5) enqueue(p, 'rochen');
  if (count(p, 'lab')) for (const k of AI2 ? ['dmg', 'arm', 'cap', 'spd', 'unl', 'sch', 'bt', 'wal', 'rng', 'vis'] : ['dmg', 'arm', 'spd']) if (p.money > upCost(p, k) + 900 && research(p, k)) break;
  if (AI2) aiBuild(p, X);
  for (const b of S.blds) if (b.o === p.i) { if (b.hp < b.mx * .7 && p.money > 600) b.rep = true; if (b.k === 'sun' && b.ch >= 300) { let bt = null, bv = 0; for (const e of S.blds) if (e.o !== p.i && !DEF[e.k].wall) { let v = 0; for (const f of S.blds) if (f.o === e.o && Math.hypot(f.x - e.x, f.y - e.y) < 3.5) v += DEF[f.k].c; if (e.o === S.human) v *= 1.5; if (v > bv) { bv = v; bt = e; } } if (bt) fireSun(b, bt.x, bt.y); } }
  const hq = S.blds.find(b => b.o === p.i); if (!hq || S.cfg.demo) return; const home = army.filter(u => !u.wave);
  if (A.alarm && S.t - A.alarm.t < 5) { const a = A.alarm; if (Math.hypot(a.x - hq.x, a.y - hq.y) < 28) { const D = home.filter(u => u.od.t === 'idle' && !u.tgt || u.od.t === 'move'); if (D.length) order(D, {t: 'amove', x: a.x, y: a.y}); } }
  /* Vorwarnung 60 s vor dem Angriff (für den Menschen), Rückzug bei Verlusten */
  if (S.human >= 0 && A.wn !== A.next && A.next - S.t < 60 && A.next - S.t > 0) { A.wn = A.next; ev({t: 'warn', o: p.i, s: Math.round(A.next - S.t)}); }
  if (A.w0 > 0) { const wv = army.filter(u => u.wave); if (!wv.length) A.w0 = 0; else if (AI2 && S.t - (A.wt || 0) > 25 && wv.reduce((s, u) => s + DEF[u.k].c * u.hp / u.mx, 0) < A.w0 * .4) { const L = Math.hypot((N - 1) / 2 - hq.x, (N - 1) / 2 - hq.y) || 1; wv.forEach(u => u.wave = 0); order(wv, {t: 'move', x: hq.x + ((N - 1) / 2 - hq.x) / L * 6, y: hq.y + ((N - 1) / 2 - hq.y) / L * 6}); A.w0 = 0; A.rt = S.t; } }
  if (home.length >= A.size && S.t > A.next || S.t > A.next + 60 && home.length >= 4) { const t = aiTarget(p, hq.x, hq.y); if (t) { const probe = AI2 && (A.grace || 0) >= 300 && !A.nw, lim = probe ? clamp(Math.round(A.size / 2), 3, 5) : AI2 ? A.size + 6 : BIG, sel = home.slice(0, lim); sel.forEach(u => u.wave = 1); A.nw = (A.nw || 0) + 1; A.wt = S.t; A.w0 = sel.reduce((s, u) => s + DEF[u.k].c, 0); const slow = sel.filter(u => !DEF[u.k].air), air = sel.filter(u => DEF[u.k].air); order(slow, {t: 'amove', x: t.x, y: t.y}); if (air.length) { const h = S.units.find(u => u.o === t.o && DEF[u.k].harv); if (h) order(air, {t: 'atk', id: h.id}); else order(air, {t: 'amove', x: t.x, y: t.y}); } if (!probe) A.size = Math.min(X.cap - 6, A.size + 3); A.next = S.t + X.gap; } }
  for (const u of army) if (u.wave && u.od.t === 'idle' && !u.tgt) { const t = aiTarget(p, u.x, u.y); if (t) order([u], {t: 'amove', x: t.x, y: t.y}); } }

/* Kommandoaura des Helden (Rang 3): +10 % Tempo für Verbündete im Radius 5, alle 10 Ticks neu */
function heroAura() { let any = false; for (const u of S.units) if (u.aur) { u.aur = 0; } for (const h of S.units) if (h.rk === 3) { any = true; around(h.x, h.y, 5, v => { if (v.o === h.o && Math.hypot(v.x - h.x, v.y - h.y) <= 5) v.aur = 1; }); } return any; }
/* ---------- Ein Zeitschritt ---------- */
function step() { if (S.over) return; S.tick++; S.t += DT; rehash(); if (S.tick % 10 === 0) heroAura();
  for (const u of S.units.slice()) if (S.E.has(u.id)) stepUnit(u);
  separate(); for (const b of S.blds.slice()) if (S.E.has(b.id)) stepB(b);
  stepShots(); for (const p of S.P) stepP(p);
  for (let i = S.strikes.length - 1; i >= 0; i--) { const k = S.strikes[i]; k.t += DT; if (k.t > 1.5 && S.tick % 5 === 0) blast(k.x, k.y, 3.6, 95, 'he', S.E.get(k.src) || null, k.o); if (k.t > 5.5) S.strikes.splice(i, 1); }
  if (S.tick % 5 === 0) see(); if (S.tick % 10 === 0) tally();
  if (S.tick % 20 === 0) { S.ambl = []; for (let c = 0; c < N * N; c++) { if (S.amb[c] > 0) { S.ambl.push([c % N + .5, (c / N | 0) + .5]); } if (S.amax[c] && !S.occ[c] && S.amb[c] < S.amax[c]) S.amb[c] += .25; } if (S.tick % 200 === 0) S.ambDirty = true;
    if (S.tick % 1200 === 0 && S.crates.length < (N > 120 ? 7 : 4) && !S.cfg.demo) { const s = snap(8 + rnd() * (N - 16), 8 + rnd() * (N - 16)); S.crates.push({id: S.id++, x: s[0], y: s[1]}); } }
  for (let i = S.crates.length - 1; i >= 0; i--) { const c = S.crates[i]; let h = null; around(c.x, c.y, 1, u => { if (Math.hypot(u.x - c.x, u.y - c.y) < .8 && !DEF[u.k].air) h = u; }); if (h) { if (c.drop) c.drop.forEach((k, j) => { const q = snap(c.x + (j % 3) * .8, c.y + (j / 3 | 0) * .8); addU(k, h.o, q[0], q[1], 0); }); else S.P[h.o].money += 600; S.crates.splice(i, 1); ev({t: 'crate', x: c.x, y: c.y, o: h.o, drop: c.drop ? c.drop.length : 0}); } }
  for (const p of S.P) if (p.ai && !p.dead && S.tick % 20 === p.i * 5) aiThink(p);
  if (S.tick % 20 === 3) judge(); if (S.tick % 20 === 7) modeStep(); }
function judge() { for (const p of S.P) if (!p.dead && !p.ghost && !S.blds.some(b => b.o === p.i && !DEF[b.k].wall) && !S.units.some(u => u.o === p.i && u.k === 'baufz')) { p.dead = true; ev({t: 'out', o: p.i}); for (const u of S.units.filter(u => u.o === p.i)) killE(u); }
  const h = S.human, g = S.cfg.goal || {t: 'kill'}; if (h < 0) { if (S.P.filter(p => !p.dead).length < 2) S.over = 1; return; }
  let win = false, lose = S.P[h].dead; const foes = S.P.filter(p => p.i !== h && !p.dead && !p.ghost).length;
  if (g.t === 'kill') win = !foes; if (g.t === 'hold') win = S.t >= g.s || !foes; if (g.t === 'earn') { win = S.P[h].got >= g.v; if (!win && S.t > g.s) lose = true; } if (g.t === 'mirror') win = !S.blds.some(b => b.o !== h && b.k === 'sun');
  if (g.maxLost && S.P[h].lost >= g.maxLost) lose = true;
  if (g.t === 'escort') { const tx = g.fx * N, ty = g.fy * N, mine = S.units.filter(u => u.o === h && u.k === g.k); for (const u of mine) if (!u.arr && Math.hypot(u.x - tx, u.y - ty) < g.r) u.arr = 1; if (mine.filter(u => u.arr).length >= g.n) win = true; else if (mine.length < g.n || S.t > g.s) lose = true; }
  if (lose || win) { S.over = win && !lose ? 1 : -1; ev({t: 'over', win: S.over > 0}); } }

/* ---------- Speichern ---------- */
function saveGame() { const p = a => Array.from(a, v => Math.round(v)).join(','); return {v: 1, cfg: S.cfg, t: S.t, tick: S.tick, id: S.id, rs: S.rs, P: S.P, units: S.units, blds: S.blds, crates: S.crates, strikes: S.strikes, amb: p(S.amb), exp: Array.from(S.exp).join(''), stats: S.stats, wx: S.wx, wxT: S.wxT, nextEv: S.nextEv, evp: S.evp, vein: S.vein, sv: S.sv, sx: S.sx}; }
function loadGame(d) { d = JSON.parse(JSON.stringify(d)); newGame({...d.cfg, players: d.cfg.players.map(p => ({...p, base: [], army: []}))}); S.cfg = d.cfg; S.E.clear(); S.units = d.units; S.blds = d.blds; S.occ.fill(0); for (let i = 0; i < N * N; i++) S.blk[i] = S.T[i] ? 1 : 0;
  Object.assign(S, {t: d.t, tick: d.tick, id: d.id, rs: d.rs, P: d.P, crates: d.crates, strikes: d.strikes || []}); S.amb.set(d.amb.split(',').map(Number)); for (let i = 0; i < N * N; i++) S.exp[i] = +d.exp[i];
  if (d.stats && d.stats.length === S.stats.length) S.stats = d.stats.map(o => Object.assign(newStat(), o)); S.wx = d.wx || ''; S.wxT = d.wxT || 0; S.nextEv = d.nextEv ?? (d.cfg.ev ? S.t + 120 : 0); S.evp = d.evp || null; S.vein = d.vein || null; if (d.sv) S.sv = d.sv; S.sx = d.sx || 0;
  for (const b of S.blds) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = (b.cy + y) * N + b.cx + x; S.blk[c] = 1; S.occ[c] = b.id; }
  for (const e of S.units.concat(S.blds)) S.E.set(e.id, e); S.ev.length = 0; S.ambDirty = true; touchMap(); tally(); see(); return S; }


/* ---------- Statistik, Ereignisse, Überlebensmodus, Skripte (Dev C) ---------- */
/* S.stats[i]: built = Gebäude, units = Einheiten, spent, lostV (Wert verlorener Einheiten), towers, smelt, rank, peak (Armee-Höchststand),
   hist = Bernstein gesamt alle 30 s; lost/killed/mined werden aus S.P gespiegelt */
const newStat = () => ({built: 0, units: 0, spent: 0, lostV: 0, towers: 0, smelt: 0, rank: 0, peak: 0, lost: 0, killed: 0, mined: 0, hist: []});
function stat(e) { const s = e.o !== undefined && S.stats[e.o]; if (!s) return;
  if (e.t === 'place') { s.built++; if (e.k !== 'hq') s.spent += DEF[e.k].c; if (DEF[e.k].tab === 'wehr') s.towers++; if (e.k === 'smelt') s.smelt++; }
  else if (e.t === 'unit') { s.units++; s.spent += DEF[e.k].c; }
  else if (e.t === 'die' && !e.sold && !e.b) s.lostV += DEF[e.k].c || 0;
  else if (e.t === 'rank') s.rank++; }
function modeStep() { const c = S.cfg; if (c.demo) return;
  const cnt = S.P.map(() => 0); for (const u of S.units) cnt[u.o]++;
  for (const p of S.P) { const s = S.stats[p.i]; if (!s) continue; s.lost = p.lost; s.killed = p.kills; s.mined = Math.round(p.got); if (cnt[p.i] > s.peak) s.peak = cnt[p.i]; if (S.tick % 600 === 7) s.hist.push(Math.round(p.got)); }
  if (c.ev) evStep(); if (S.sv) survStep(); if (c.script) scriptStep(); }
/* Zufallsereignisse: cfg.ev 1 = selten, 2 = oft. Vorwarnung 10 s, dann Wirkung. S.wx/S.wxT: '' | 'sturm' | 'flut' | 'regen' */
const EVL = ['crates', 'vein', 'sturm', 'regen', 'crates', 'vein'];
function evStep() { if (S.wxT > 0) { S.wxT--; if (S.wxT <= 0) { ev({t: 'wx', k: S.wx, end: 1}); S.wx = ''; S.wxT = 0; } }
  if (S.wx === 'regen') for (let c = 0; c < N * N; c++) if (S.amax[c] && !S.occ[c] && S.amb[c] < S.amax[c]) S.amb[c] += 1.5;
  if (S.vein && S.t >= S.vein.t1) { for (const q of S.vein.c) S.amax[q[0]] = q[1]; S.vein = null; S.ambDirty = true; ev({t: 'wx', k: 'vein', end: 1}); }
  if (S.evp) { if (S.t >= S.evp.at) { evFire(S.evp.k); S.evp = null; S.nextEv = S.t + (S.cfg.ev === 2 ? 150 + rnd() * 150 : 300 + rnd() * 300); } return; }
  if (S.nextEv && S.t >= S.nextEv && !S.wx && !S.vein) { const k = EVL[rnd() * EVL.length | 0]; S.evp = {k, at: S.t + 10}; ev({t: 'wx', k, warn: 10}); } }
function evFire(k) { if (k === 'crates') { const n = 6 + (rnd() * 3 | 0); for (let i = 0; i < n; i++) { const s = snap(8 + rnd() * (N - 16), 8 + rnd() * (N - 16)); S.crates.push({id: S.id++, x: s[0], y: s[1]}); } ev({t: 'wx', k, n}); }
  else if (k === 'vein') { for (let tr = 0; tr < 40; tr++) { const cx = 6 + (rnd() * (N - 14) | 0), cy = 6 + (rnd() * (N - 14) | 0); let ok = true; const cells = [];
      for (let y = 0; y < 3 && ok; y++) for (let x = 0; x < 3; x++) { const c = (cy + y) * N + cx + x; if (S.blk[c] || S.occ[c]) { ok = false; break; } cells.push([c, S.amax[c] || 0]); }
      if (!ok) continue; for (const q of cells) { S.amb[q[0]] = Math.max(S.amb[q[0]], 700); S.amax[q[0]] = Math.max(q[1], 700); } S.vein = {t1: S.t + 120, c: cells, x: cx + 1.5, y: cy + 1.5}; S.ambDirty = true; ev({t: 'wx', k, x: cx + 1.5, y: cy + 1.5}); return; } }
  else if (k === 'sturm' || k === 'regen') { S.wx = k; S.wxT = k === 'sturm' ? 40 : 60; ev({t: 'wx', k, s: S.wxT}); } }
/* Überlebensmodus „Salzflut“: Geister-Spieler (ghost) stellt Wellen, cfg.grace = Sekunden bis zur ersten Welle, cfg.gap = Abstand */
function survStep() { const sv = S.sv, h = S.human; if (h < 0 || S.P[h].dead) return;
  if (S.t >= sv.next) { sv.w++; spawnWave(sv.w); sv.next = S.t + (S.cfg.gap || 90); }
  else if (S.tick % 200 === 7) { const gh = S.P.find(p => p.ghost); for (const u of S.units) if (gh && u.o === gh.i && u.od.t === 'idle' && !u.tgt) { const t = survTarget(u.x, u.y); if (t) order([u], {t: 'amove', x: t.x, y: t.y}, 1); } } }
function survTarget(x, y) { let b = null, bd = BIG; for (const e of S.blds) if (e.o === S.human && !DEF[e.k].wall) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } if (!b) for (const e of S.units) if (e.o === S.human) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; }
function spawnWave(n) { const gh = S.P.find(p => p.ghost); if (!gh) return; const side = rnd() * 4 | 0, t = 8 + rnd() * (N - 16), ep = [[t, 3], [N - 3, t], [t, N - 3], [3, t]][side];
  const ok = k => DEF[k].fac === undefined || DEF[k].fac === gh.fac, inf = ['guard', 'guard', 'harp'], veh = ['barsch', 'igel', 'hecht', 'barsch', 'krabbe', 'walross', 'kugel', 'narwal'].filter(ok);
  const list = [], size = 4 + 2 * n; for (let i = 0; i < size; i++) { const veh_n = n >= 5 ? Math.min(veh.length, 3 + (n - 5) / 2 | 0) : 0; list.push(n >= 5 && i % 3 === 2 ? veh[rnd() * veh_n | 0] : inf[rnd() * inf.length | 0]); }
  if (n >= 10) for (let i = 0, m = 1 + (n - 10) / 2 | 0; i < m; i++) list.push('rochen');
  const boss = n >= 15 ? 1 + ((n - 15) / 5 | 0) : 0; for (let i = 0; i < boss; i++) list.push('walross');
  const us = list.map((k, i) => { const s = snap(ep[0] + (rnd() - .5) * 7, ep[1] + (rnd() - .5) * 7), u = addU(k, gh.i, s[0], s[1], Math.PI / 2); if (i >= list.length - boss) { u.hp = u.mx = u.mx * 2; u.rk = 2; u.boss = 1; } return u; });
  const tg = survTarget(ep[0], ep[1]); if (tg) order(us.filter(u => !DEF[u.k].air), {t: 'amove', x: tg.x, y: tg.y}, 1); if (tg) order(us.filter(u => DEF[u.k].air), {t: 'amove', x: tg.x, y: tg.y}, 1);
  ev({t: 'wave', n, size: us.length, boss, x: ep[0], y: ep[1]}); }
/* Missionsskripte: cfg.script = [{at, do:'say'|'spawn'|'reveal', ...}], S.sx = Zähler erledigter Einträge (der Reihe nach) */
function scriptStep() { const L = S.cfg.script; while (S.sx < L.length && S.t >= L[S.sx].at) { const a = {...L[S.sx++]}; if (a.fx !== undefined) { a.x = a.fx * N; a.y = a.fy * N; } if (a.ftx !== undefined) { a.tx = a.ftx * N; a.ty = a.fty * N; }
    if (a.do === 'say') ev({t: 'say', txt: a.txt, who: a.who || '', cls: a.cls || '', x: a.x, y: a.y});
    else if (a.do === 'spawn') { const us = (a.units || []).map((k, i) => { const s = snap(a.x + (i % 4) * .9, a.y + (i / 4 | 0) * .9); return addU(k, a.o, s[0], s[1], 0); }); if (a.tx !== undefined) order(us, {t: 'amove', x: a.tx, y: a.ty}, 1); if (a.txt) ev({t: 'say', txt: a.txt, who: a.who || '', cls: a.cls || 'bad', x: a.x, y: a.y}); }
    else if (a.do === 'reveal') { const d = disc(a.r || 8); for (let i = 0; i < d.length; i += 2) { const x = (a.x | 0) + d[i], y = (a.y | 0) + d[i + 1]; if (inMap(x, y)) S.exp[y * N + x] = 1; } if (a.txt) ev({t: 'say', txt: a.txt, who: a.who || '', cls: 'ok', x: a.x, y: a.y}); }
    else if (a.do === 'crate') { const q = snap(a.x, a.y); S.crates.push({id: S.id++, x: q[0], y: q[1], ...(a.drop ? {drop: a.drop} : {})}); } } }

/* ---------- Einsätze ---------- */
const MISSIONS = [
  {n: 'Erste Flut', b: 'Ein Vorposten der Rostgilde hat sich auf unserem Salz niedergelassen. Errichten Sie eine Basis und räumen Sie auf. Der Gegner ist träge, bitte gewöhnen Sie sich nicht daran.', goaltext: 'Zerstören Sie alle Gebäude der Rostgilde.',
    cfg: {map: 'pfanne', seed: 41, money: 8000, goal: {t: 'kill'}, players: [{fac: 0, pal: 0, st: 0}, {fac: 1, pal: 1, st: 2, ai: 'leicht', delay: 1.5, money: 2500, base: ['wind', 'smelt', 'bar']}]}},
  {n: 'Bernsteinfieber', b: 'Die Kasse ist leer, die Buchhaltung nervös. Fördern Sie 30.000 Bernstein in 16 Minuten. Mehrere Schmelzen und Sammler sind ausdrücklich erwünscht.', goaltext: 'Fördern Sie 30.000 Bernstein in 16 Minuten.',
    cfg: {map: 'riff', seed: 77, money: 5000, goal: {t: 'earn', v: 30000, s: 960}, players: [{fac: 0, pal: 0, st: 0}, {fac: 1, pal: 1, st: 2, ai: 'normal', delay: 1.2}]}},
  {n: 'Die lange Nacht', b: 'Zwei Verbände rücken an. Verstärkung trifft in 14 Minuten ein, sofern Sie dann noch anzutreffen sind. Türme, Mauern und genug Strom sind zu empfehlen.', goaltext: 'Halten Sie 14 Minuten durch.',
    cfg: {map: 'see', seed: 12, money: 10000, goal: {t: 'hold', s: 840}, players: [{fac: 0, pal: 0, st: 0}, {fac: 1, pal: 1, st: 1, ai: 'normal', delay: 1.2}, {fac: 1, pal: 2, n: 'Algenkartell', st: 3, ai: 'normal', delay: 1.5}]}},
  {n: 'Spiegelbruch', b: 'Die Gilde besitzt einen Sonnenspiegel und die Absicht, ihn zu benutzen. Erste Zündung in etwa sechs Minuten, danach alle fünf. Zerstören Sie ihn.', goaltext: 'Zerstören Sie den Sonnenspiegel.',
    cfg: {map: 'riff', seed: 305, money: 9000, goal: {t: 'mirror'}, players: [{fac: 0, pal: 0, st: 0, base: ['wind', 'smelt', 'bar']}, {fac: 1, pal: 1, st: 2, ai: 'normal', delay: 1.1, base: ['wind', 'wind', 'wind', 'smelt', 'bar', 'yard', 'radar', 'lab', 'gun', 'spear', 'sun'], ch: -60}]}},
  {n: 'Bernsteinfront', b: 'Der letzte Gang. Zwei Gegner, ein Meeresboden, keine Rückfahrkarte. Setzen Sie ein, was Sie haben.', goaltext: 'Zerstören Sie beide Gegner.',
    cfg: {map: 'see', seed: 99, money: 10000, goal: {t: 'kill'}, players: [{fac: 0, pal: 0, st: 0}, {fac: 1, pal: 1, st: 2, ai: 'schwer', delay: 1.2}, {fac: 1, pal: 2, n: 'Algenkartell', st: 1, ai: 'normal', delay: 1.3}]}},
  {n: 'Salzlaufband', b: 'Die Buchhaltung möchte sechs Sammler an der Schmelze im Südosten sehen, und zwar unversehrt, wegen der Abschreibung. Der Weg führt quer über die Karte, die Gilde hat Wachen und Absichten. Mindestens fünf Sammler müssen den Zielkreis erreichen. Die Walrosse sind Begleitschutz, kein Dekor.', goaltext: 'Bringen Sie mindestens 5 von 6 Sammlern in den Zielkreis im Südosten.', par: {t: 360, l: 8},
    cfg: {map: 'schlick', seed: 58, money: 7000, goal: {t: 'escort', n: 5, k: 'samm', fx: .82, fy: .82, r: 5, s: 700}, script: [
      {at: 1, do: 'say', who: 'Zahlmeister Knut', txt: 'Die Sammler bitte unversehrt abliefern. Abschreibung, Sie verstehen.'}, {at: 1, do: 'reveal', fx: .82, fy: .82, r: 9},
      {at: 1, do: 'spawn', o: 1, units: ['walross', 'barsch', 'guard', 'guard', 'harp', 'harp'], fx: .5, fy: .5}, {at: 1, do: 'spawn', o: 1, units: ['barsch', 'barsch', 'igel', 'igel', 'harp', 'guard'], fx: .66, fy: .68}, {at: 1, do: 'spawn', o: 1, units: ['walross', 'barsch', 'barsch', 'guard', 'guard', 'harp'], fx: .76, fy: .78},
      {at: 45, do: 'spawn', o: 1, units: ['guard', 'guard', 'guard', 'harp'], fx: .82, fy: .25, ftx: .8, fty: .78, who: 'Leutnant Tiefgang', cls: 'bad', txt: 'Gildentrupp von Norden. Er teilt Ihren Weg, nicht Ihre Absichten.'},
      {at: 100, do: 'spawn', o: 1, units: ['barsch', 'guard', 'guard', 'guard', 'harp'], fx: .82, fy: .25, ftx: .7, fty: .7, who: 'Leutnant Tiefgang', cls: 'bad', txt: 'Zweiter Trupp, diesmal mit Panzer.'},
      {at: 170, do: 'spawn', o: 1, units: ['barsch', 'barsch', 'igel', 'guard', 'guard'], fx: .82, fy: .25, ftx: .8, fty: .8, who: 'Leutnant Tiefgang', cls: 'bad', txt: 'Dritte Welle. Die Gilde nimmt das persönlich.'}],
      players: [{fac: 0, pal: 0, st: 0, army: ['samm', 'samm', 'samm', 'samm', 'samm', 'samm', 'walross', 'walross', 'walross', 'walross']}, {fac: 1, pal: 1, st: 1, ai: 'leicht', grace: 99999, base: ['wind', 'smelt', 'bar', 'gun']}]}},
  {n: 'Funkstille', b: 'Kein Geld, keine Bauaufträge, nur ein Stoßtrupp und drei Versorgungskisten, deren Koordinaten uns ein freundlicher Funker durchgegeben hat. Der Außenposten der Gilde ist kein Grund zur Eile, aber ein Grund zur Vorsicht. Mehr als zwölf Verluste duldet die Buchhaltung nicht.', goaltext: 'Zerstören Sie den Außenposten. Höchstens 12 Verluste.', par: {t: 900, l: 8},
    cfg: {map: 'riff', seed: 14, money: 0, goal: {t: 'kill', maxLost: 12}, script: [
      {at: 2, do: 'say', who: 'Funker', txt: 'Drei Kisten, alle mit Verstärkung. Fragen Sie nicht, woher wir das wissen.'},
      {at: 3, do: 'crate', fx: .3, fy: .38, drop: ['barsch', 'barsch']}, {at: 3, do: 'crate', fx: .5, fy: .5, drop: ['guard', 'guard', 'harp', 'harp']}, {at: 3, do: 'crate', fx: .38, fy: .62, drop: ['igel', 'barsch']},
      {at: 4, do: 'reveal', fx: .3, fy: .38, r: 6}, {at: 4, do: 'reveal', fx: .5, fy: .5, r: 6}, {at: 4, do: 'reveal', fx: .38, fy: .62, r: 6}],
      players: [{fac: 0, pal: 0, st: 0, army: ['guard', 'guard', 'guard', 'guard', 'harp', 'harp', 'mech', 'barsch', 'barsch']}, {fac: 1, pal: 1, st: 2, base: ['wind', 'bar', 'gun', 'gun', 'gun', 'spear'], army: ['guard', 'guard', 'guard', 'harp', 'barsch']}]}},
  {n: 'Letzte Rechnung', b: 'Das Finale in drei Akten. Erst der Aufbau, in dem die Gilde schweigt. Dann der Sonnenspiegel, in dem sie es nicht mehr tut. Zuletzt jede Minute eine Welle, bis einer der beiden Buchhalter unterschreibt. Hier gehen alle Mittel drauf, auch die, die Sie noch gar nicht haben.', goaltext: 'Vernichten Sie die Gilde, bevor der Spiegel und die Wellen Sie vernichten.', par: {t: 1800, l: 70},
    epi: 'Die Gilde ist abgewickelt, der Spiegel schweigt, die Wellen sind versiegt. In der Buchhaltung herrscht eine ungewohnte Stille, und jemand hat ausnahmsweise die Rechnung bezahlt.',
    cfg: {map: 'see', seed: 150, money: 12000, goal: {t: 'kill'}, script: [
      {at: 5, do: 'say', who: 'Zahlmeister Knut', txt: 'Erster Akt: Aufbau. Die Gilde schweigt. Das ist selten ein gutes Zeichen.'},
      {at: 480, do: 'say', who: 'Leutnant Tiefgang', cls: 'bad', txt: 'Zweiter Akt. Der Sonnenspiegel der Gilde ist online. Er hat keine Hemmungen.'},
      {at: 600, do: 'spawn', o: 1, units: ['barsch', 'guard', 'guard', 'harp'], fx: .8, fy: .8, ftx: .22, fty: .22}, {at: 660, do: 'spawn', o: 1, units: ['barsch', 'barsch', 'guard', 'guard'], fx: .8, fy: .8, ftx: .22, fty: .22},
      {at: 720, do: 'spawn', o: 1, units: ['barsch', 'barsch', 'igel', 'harp', 'harp'], fx: .8, fy: .8, ftx: .22, fty: .22, who: 'Leutnant Tiefgang', cls: 'bad', txt: 'Dritter Akt: jede Minute eine Welle.'},
      {at: 780, do: 'spawn', o: 1, units: ['walross', 'barsch', 'igel', 'guard', 'guard', 'guard'], fx: .8, fy: .8, ftx: .22, fty: .22}, {at: 840, do: 'spawn', o: 1, units: ['walross', 'barsch', 'barsch', 'igel', 'harp', 'harp'], fx: .8, fy: .8, ftx: .22, fty: .22},
      {at: 900, do: 'spawn', o: 1, units: ['walross', 'walross', 'barsch', 'igel', 'igel', 'harp'], fx: .8, fy: .8, ftx: .22, fty: .22}, {at: 960, do: 'spawn', o: 1, units: ['walross', 'walross', 'barsch', 'barsch', 'igel', 'krabbe'], fx: .8, fy: .8, ftx: .22, fty: .22},
      {at: 1020, do: 'spawn', o: 1, units: ['walross', 'walross', 'walross', 'barsch', 'igel', 'igel', 'krabbe'], fx: .8, fy: .8, ftx: .22, fty: .22}, {at: 1080, do: 'spawn', o: 1, units: ['walross', 'walross', 'walross', 'barsch', 'barsch', 'igel', 'krabbe', 'krabbe'], fx: .8, fy: .8, ftx: .22, fty: .22}],
      players: [{fac: 0, pal: 0, st: 0, base: ['wind', 'smelt', 'bar']}, {fac: 1, pal: 1, st: 2, ai: 'schwer', delay: 1.4, grace: 480, base: ['wind', 'wind', 'wind', 'smelt', 'bar', 'yard', 'radar', 'lab', 'gun', 'spear', 'sun'], ch: -180}]}},
];
