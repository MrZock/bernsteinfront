'use strict';
/* Bernsteinfront – Karten, Themen, Zierobjekte, Minimap-Farben.
   Klassisches Script, geladen nach sim.js und models.js. Benutzt N, STARTS, mulberry, inMap, clamp (sim.js)
   sowie THREE und Kit (models.js) erst zur Aufrufzeit. Die Legacy-genMap in sim.js bleibt unberührt. */

/* ---------- Kartenliste (Menü) ---------- */
const MAPDEFS = {
  pfanne:   {n: 'Salzpfanne',   d: 'Offenes Salzland mit ein paar Felsinseln als Deckung. Übersichtlich, solange niemand hinschaut.', theme: 'salz', sizes: [96, 144, 192], legacy: true},
  riff:     {n: 'Korallenriff', d: 'Felsiges Gelände mit breiten Wegen und je zwei Engstellen pro Basis.', theme: 'koralle', sizes: [96, 144], legacy: true},
  see:      {n: 'Das Becken',   d: 'Ein großer See, zwei Landbrücken und eine Bernsteininsel in der Mitte.', theme: 'salz', sizes: [96, 144, 192], legacy: true},
  fjord:    {n: 'Salzfjord',    d: 'Zwei Wasserarme teilen das Land, nur Furten und die Luft verbinden die Hälften.', theme: 'eis', sizes: [144, 192]},
  wueste:   {n: 'Salzwüste',    d: 'Offenes Salzland, wenig Deckung, ein reiches Feld in der Mitte.', theme: 'wueste', sizes: [96, 144]},
  garten:   {n: 'Korallengarten', d: 'Enge Korallengassen und Hinterhalte; wer die Mitte kennt, gewinnt.', theme: 'koralle', sizes: [96, 144]},
  dreizack: {n: 'Dreizack',     d: 'Drei schmale Landbrücken führen zur Insel in der Mitte, wer sie hält, hat gewonnen.', theme: 'dom', sizes: [96, 144, 192]},
  inseln:   {n: 'Vier Inseln',  d: 'Vier Startinseln mit Brücken und einer reichen Mitte. Trockene Füße sind Verhandlungssache.', theme: 'vulkan', sizes: [144, 192]},
  schlick:  {n: 'Schlickpfad',  d: 'Ein Schlickpfad führt durch den Sumpf zur Mitte, mit viel Platz am Rand zum Bauen.', theme: 'wracks', sizes: [96, 144, 192]}
};

/* ---------- Themen (Farben, Licht, Nebel; mm = Bernsteinfarbe der Minimap) ---------- */
const THEMES = {
  salz:   {key: 'salz', c1: '#ddd2dc', c2: '#cdb9cf', rk: '#7a5f96', top: '#a68fc0', wet: '#4d7f97', am: '#dba96c', pt: '#e3d7ea', wc: '#3fb3bd', wa: .86, fog: '#1b1330', fn: 90, ff: 260, sun: '#ffe9c9', si: 2.7, hs: '#e9e2ff', hg: '#7d5f8c', hi: 1.55, so: [-26, 40, -14], mm: '#ffa51f'},
  wueste: {key: 'wueste', c1: '#e8d3a8', c2: '#d1b27c', rk: '#8a5a3a', top: '#c58a58', wet: '#4f8f84', am: '#e89a2c', pt: '#ecdcb6', wc: '#4bb3a8', wa: .80, fog: '#2a1c14', fn: 90, ff: 270, sun: '#fff0c0', si: 2.9, hs: '#fff1d6', hg: '#9a6a46', hi: 1.5, so: [-34, 29, -18], mm: '#ff7a10'},
  koralle:{key: 'koralle', c1: '#e9cbd6', c2: '#d8a9c0', rk: '#b04f7a', top: '#ec86a8', wet: '#4a9aa0', am: '#ffb347', pt: '#f0d9e2', wc: '#2fc7c0', wa: .78, fog: '#1a1030', fn: 90, ff: 260, sun: '#ffe3d6', si: 2.1, hs: '#ffe8f2', hg: '#7a4a80', hi: 1.7, so: [-26, 40, -14], mm: '#ffb347'},
  dom:    {key: 'dom', c1: '#e4e2ee', c2: '#c6c3dc', rk: '#55608a', top: '#8f9bc8', wet: '#4f86a8', am: '#f0b23a', pt: '#eceaf4', wc: '#5fb6d8', wa: .88, fog: '#14172e', fn: 70, ff: 200, sun: '#dfe8ff', si: 1.9, hs: '#e0e6ff', hg: '#5a5f8a', hi: 1.8, so: [-18, 44, -10], mm: '#ffa51f'},
  wracks: {key: 'wracks', c1: '#b9b2a8', c2: '#9a9288', rk: '#5b4a3c', top: '#8c7358', wet: '#3a6a64', am: '#d9892a', pt: '#c9c3b9', wc: '#3d7f78', wa: .90, fog: '#1c2224', fn: 60, ff: 170, sun: '#ffd9a8', si: 2.2, hs: '#cfd8d2', hg: '#5f5a4c', hi: 1.55, so: [-26, 40, -14], mm: '#ffc04a'},
  vulkan: {key: 'vulkan', c1: '#8a7a78', c2: '#6e5f60', rk: '#2c2024', top: '#5a3a38', wet: '#2b6678', am: '#ff8a1f', pt: '#9a8a88', wc: '#2d8aa0', wa: .84, fog: '#2a1210', fn: 80, ff: 240, sun: '#ffb27a', si: 3.0, hs: '#ffd0b0', hg: '#6a3030', hi: 1.45, so: [-34, 29, -18], mm: '#ffe066'},
  eis:    {key: 'eis', c1: '#dbe8f0', c2: '#bcd3e4', rk: '#6f8fb0', top: '#b5d3ea', wet: '#3b7aa8', am: '#ffc24a', pt: '#e6f0f6', wc: '#2f8fc4', wa: .85, fog: '#0e1a2c', fn: 100, ff: 280, sun: '#f0f6ff', si: 2.5, hs: '#e6f2ff', hg: '#5a7a9a', hi: 1.45, so: [-26, 40, -14], mm: '#ffa51f'}
};
for (const k in THEMES) THEMES[k].deco = () => themeDeco(k);

/* Alte Karten ohne mapv bleiben im alten Aussehen; neue Karten (und alles mit mapv>=2) nehmen das Thema der Karte */
function themeOf(cfg) { const d = cfg && MAPDEFS[cfg.map]; return THEMES[d && (cfg.mapv >= 2 || !d.legacy) ? d.theme : 'salz'] || THEMES.salz; }

/* ---------- Zierobjekte: [[Geometrie, Anzahl, wirft Schatten]...] ---------- */
function themeDeco(name) {
  const AK = (N / 96) ** 2, n = (v) => Math.round(v * AK), P2 = Math.PI, cone = (r, h, s) => new THREE.ConeGeometry(r, h, s);
  const corals = () => { const kc = new Kit(), rr = mulberry(9); for (let i = 0; i < 7; i++) { const a = i * .9; kc.add(cone(.05, .35 + rr() * .4, 5), i % 2 ? '#e58fb0' : '#c86fa8', Math.cos(a) * .12, .2, Math.sin(a) * .12, {rz: -Math.cos(a) * .5, rx: Math.sin(a) * .5}); } return kc.done(); };
  const shells = () => new Kit().ball('#efe6f5', .16, 0, .03, 0, {sy: .5}).ball('#b9a3cc', .1, .2, .02, .08, {sy: .6}).done();
  const fan = () => { const k = new Kit(); for (let i = -2; i <= 2; i++) k.add(cone(.05, .6 - Math.abs(i) * .06, 5), '#ff6fa4', i * .09, .3, 0, {rz: -i * .28, sy: 1}); return k.done(); };
  const clam = () => new Kit().dome('#f6e4ee', .4, 0, .1, 0, {rx: P2, sy: .6}).dome('#f6e4ee', .4, 0, .12, 0, {rx: -.45, sy: .6}).ball('#a9ecff', .1, 0, .13, 0, {g: .6}).done();
  const tubes = () => { const k = new Kit(); for (const [x, z, h] of [[0, 0, .5], [.2, .08, .35], [-.15, .14, .42]]) k.cyl('#c86fa8', .1, .14, h, x, h / 2, z, {n: 7}); return k.done(); };
  switch (name) {
    case 'wueste': return [
      [new Kit().slab('#d1b27c', 2.2, .35, .8, .5, 0, .17, 0, {ry: .3}).done(), n(90), 1],
      [(() => { const k = new Kit(); k.cyl('#7fa88a', .1, .12, .7, 0, .35, 0, {n: 6}).cyl('#7fa88a', .07, .07, .35, .14, .42, 0, {rz: H, n: 6}).cyl('#7fa88a', .06, .06, .3, .3, .55, 0, {n: 6}).ball('#ee3f92', .05, 0, .74, 0); return k.done(); })(), n(60), 1],
      [(() => { const k = new Kit(); k.box('#a07a5a', .06, .05, 1.1, 0, .05, 0); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box('#a07a5a', .05, .05, .6, s * .14, .12, (i - 1.5) * .26, {rz: s * -.5}); return k.done(); })(), n(40), 1]];
    case 'koralle': return [[corals(), n(200), 1], [shells(), n(200), 1], [fan(), n(110), 1], [clam(), n(50), 1], [tubes(), n(80), 1]];
    case 'dom': return [
      [new Kit().cyl('#f5f3fa', .18, .3, 1.4, 0, .7, 0, {n: 6}).add(cone(.18, .4, 6), '#f5f3fa', 0, 1.6, 0).done(), n(80), 1],
      [(() => { const k = new Kit(), g = new THREE.OctahedronGeometry(.18); for (let i = 0; i < 5; i++) { const a = i * 1.25; k.add(g, '#9fb4ff', Math.cos(a) * .22, .25, Math.sin(a) * .22, {sy: 2, rz: -Math.cos(a) * .3, rx: Math.sin(a) * .3, g: .5}); } return k.done(); })(), n(60), 1],
      [new Kit().add(cone(.16, .6, 6), '#d6d3e6', -.2, .3, 0).add(cone(.12, .4, 6), '#d6d3e6', .2, .2, .05).add(cone(.14, .5, 6), '#eceaf4', .05, 1.2, -.1, {rx: P2}).done(), n(70), 1]];
    case 'wracks': return [[corals(), n(100), 1], [shells(), n(150), 1],
      [(() => { const k = new Kit(); k.wing('#5b4a3c', [[0, 0], [1.6, .3], [1.4, .9], [0, .7]], .4, -.8, .45, -.4, {rx: .3}).box('#4a3b30', .06, .5, .06, -.2, .35, -.1).box('#4a3b30', .06, .45, .06, .4, .3, .05); return k.done(); })(), n(40), 1],
      [new Kit().cyl('#4a4a50', .04, .04, .9, 0, .45, 0, {n: 5}).ring('#4a4a50', .2, .04, 0, .15, 0, {arc: 3.14, rz: P2 * 2}).box('#4a4a50', .45, .05, .05, 0, .82, 0).done(), n(40), 1],
      [new Kit().cyl('#7a5a3c', .2, .2, .3, 0, .15, 0, {n: 8}).ring('#d8c9a8', .2, .015, 0, .2, 0, {rx: H}).box('#c9a06a', .3, .25, .3, .38, .125, .1, {ry: .4}).done(), n(50), 1]];
    case 'vulkan': return [
      [new Kit().slab('#2c2024', .9, .12, 1.4, .9, 0, .06, 0).box('#ff6a1f', .1, .04, 1.2, 0, .13, 0, {g: 1}).done(), n(60), 0],
      [(() => { const k = new Kit(); for (const [x, z, h] of [[0, 0, 1], [.3, .1, .6], [-.25, .2, .8], [.1, -.28, .45]]) k.cyl('#3a2a30', .18, .2, h, x, h / 2, z, {n: 6}); return k.done(); })(), n(60), 1],
      [new Kit().add(cone(.5, .7, 7), '#4a3030', 0, .35, 0).ball('#ff8a1f', .1, 0, .7, 0, {g: 1}).done(), n(50), 1]];
    case 'eis': return [
      [new Kit().slab('#bfe0f4', .8, .7, .6, .7, 0, .35, 0, {ry: .4}).box('#e6f4ff', .6, .03, .4, 0, .71, 0, {ry: .4, g: .2}).done(), n(70), 1],
      [new Kit().add(cone(.15, 1, 5), '#e6f4ff', 0, .5, 0).add(cone(.12, .7, 5), '#e6f4ff', .22, .35, .05, {rz: -.12}).add(cone(.1, .55, 5), '#e6f4ff', -.18, .27, .1, {rz: .15}).done(), n(80), 1],
      [new Kit().slab('#6f8fb0', .9, .4, .7, .8, 0, .2, 0).slab('#f4faff', .7, .08, .5, .9, 0, .44, 0).done(), n(50), 1]];
    default: return [[corals(), n(260), 1], [shells(), n(420), 1]];   // salz: genau wie bisher
  }
}

/* ---------- Minimap-Grundbild nach Thema, mit Reliefschattierung ---------- */
function paintMini(cv, S, TH) {
  const n = cv.width, x = cv.getContext('2d'), im = x.createImageData(n, n), T = S.T, kp = S.keep;
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], sh = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
  const gnd = mix(rgb(TH.c1), rgb(TH.c2), .3), road = mix(gnd, rgb(TH.pt), .6), rk = rgb(TH.rk), top = rgb(TH.top), wat = mix(rgb(TH.wc), [20, 30, 60], .22), wrk = [140, 100, 110];
  const t = (xx, yy) => xx < 0 || yy < 0 || xx >= n || yy >= n ? 1 : T[yy * n + xx];
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) {
    const i = y * n + xx, v = T[i]; let p;
    if (v === 0) p = kp[i] ? road : gnd;
    else if (v === 1) p = t(xx - 1, y) === 1 && t(xx, y - 1) === 1 ? sh(rk, .9) : mix(rk, top, .75);
    else if (v === 2) { let deep = true; for (let b = -2; b <= 2 && deep; b++) for (let a = -2; a <= 2; a++) if (t(xx + a, y + b) !== 2) { deep = false; break; } p = deep ? sh(wat, .88) : wat; }
    else p = wrk;
    im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
}

/* ---------- Kartenbau ---------- */
/* Felder: [x, y, Radius, Menge, (Freiraum-Radius, 0 = nichts extra räumen)], in Zellen; K = N/96. Drei Stufen: Basis, K>1,2, K>1,7 */
const MAPKD = {
  pfanne: {rock: .07, water: .05, std2: true, wr: 16,
    terr(c) { c.paint(c.m - 8 * c.K, c.m, 2 * c.K, 1); },
    F(K, m) { const f = [[29 * K, 13 * K, 3.7, 620], [12 * K, 30 * K, 3.3, 560], [47 * K, 9 * K, 3.4, 640], [35 * K, 36 * K, 3, 700]];
      if (K > 1.2) f.push([m - 10 * K, m - 10 * K, 4.2, 1000], [m, 22 * K, 3.6, 760]); if (K > 1.7) f.push([m - 30 * K, m - 14 * K, 3.4, 700]); return f; }},
  riff: {rock: .2, water: .03, std2: true, wr: 12,
    F(K, m) { const f = [[29 * K, 13 * K, 3.7, 700], [12 * K, 30 * K, 3.3, 700], [47 * K, 9 * K, 3.4, 700], [35 * K, 36 * K, 3, 700]];
      if (K > 1.2) f.push([m - 10 * K, m - 10 * K, 4.2, 900], [m, 22 * K, 3.6, 760]); if (K > 1.7) f.push([m - 30 * K, m - 14 * K, 3.4, 700]); return f; },
    lay(c) { const r = 2 * Math.sqrt(c.K), a = c.a0; c.line(a, a, c.m, c.m, r, 0, 1); c.choke(a, a, c.m, c.m, .55, 1.6, 1.6); c.line(a, a, c.M - a, a, r, 0, 1); c.choke(a, a, c.M - a, a, .5, 1.6, 1.6); }},
  see: {rock: .08, water: .03, lake: 20, lamp: 14, std2: true, noLakeRoad: true, wr: 12,
    terr(c) { c.paint(c.m, c.m, 4 * c.K, 0, 1); },
    F(K, m) { const f = [[29 * K, 13 * K, 3.7, 620], [12 * K, 30 * K, 3.3, 560], [47 * K, 9 * K, 3.4, 640], [35 * K, 36 * K, 3, 700], [m, m, 2.8 * Math.sqrt(K), 800, 0]];
      if (K > 1.2) f.push([m, 22 * K, 3.6, 760]); if (K > 1.7) f.push([m - 30 * K, m - 20 * K, 3.4, 700]); return f; },
    lay(c) { c.line(c.a0, c.a0, c.m, c.m, 1.5 * Math.sqrt(c.K), 0, 1, 0); }},
  fjord: {rock: .10, water: .06, sb: 16, wr: 8,
    terr(c) { const {N, T, B, K, m} = c, hw = 3.5 * K; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const w = hw + (B[y * N + x] - .5) * 2 * K; if (Math.abs(y - m) < w || Math.abs(x - m) < w) T[y * N + x] = 2; } c.paint(m, m, 2 * K, 1); },
    F(K, m) { const f = [[26 * K, 14 * K, 3.7, 640], [10 * K, 34 * K, 3.3, 560], [40 * K, 28 * K, 3.2, 620], [m - 14 * K, m - 14 * K, 3.4, 900]];
      if (K > 1.2) f.push([47 * K, 9 * K, 3.4, 640]); if (K > 1.7) f.push([m - 30 * K, m - 10 * K, 3.3, 600]); return f; },
    lay(c) { const {K, m, a0} = c, r = 2.3 * Math.sqrt(K); c.line(m - 22 * K, m - 5.5 * K, m - 22 * K, m + 5.5 * K, r, 0, 1, 0); c.line(a0, a0, m - 22 * K, m - 6 * K, 2.2 * Math.sqrt(K), 0, 1, 2); c.line(a0, a0, m - 6 * K, m - 22 * K, 2.2 * Math.sqrt(K), 0, 1, 2); }},
  wueste: {rock: .03, water: 0, sa: 4.5, rr: 2, wr: 4, gap: 16,
    terr(c) { const {K, m} = c, s = Math.sqrt(K); for (const [dx, dy, r] of [[-14, -2, 1.7], [-15.6, .6, 1.2], [-12.6, 1.4, 1.1], [-14.5, 3, 1.0], [-30, -12, 1.8], [-31.5, -10.4, 1.2], [-8, -26, 1.5], [-6.6, -27.4, 1.1]]) c.paint(m + dx * K, m + dy * K, r * s, 1); },
    F(K, m) { const f = [[28 * K, 14 * K, 3.3, 500], [47 * K, 9 * K, 3.2, 520], [m, m, 4.2 * Math.sqrt(K), 1100]]; if (K > 1.2) f.push([12 * K, 30 * K, 3, 480]); if (K > 1.7) f.push([35 * K, 36 * K, 3, 520]); return f; }},
  garten: {rock: .28, water: .04, sa: 6, sb: 8, wr: 6, gap: 9,
    F(K, m) { const f = [[22 * K, 12 * K, 3.2, 560], [40 * K, 22 * K, 3, 620], [14 * K, 40 * K, 3, 560], [34 * K, 34 * K, 3.2, 620], [m, m, 3.2, 800]];
      if (K > 1.2) f.push([47 * K, 9 * K, 3.4, 640], [m, 22 * K, 3.4, 700]); if (K > 1.7) f.push([8 * K, 22 * K, 3, 560]); return f; },
    lay(c) { const {K, m, a0} = c, r = 1.8 * Math.sqrt(K); c.clear(m, m, 6 * K); c.base4 = c.F.slice(0, 4); for (const f of c.base4) { c.line(a0, a0, f[0], f[1], r, 0, 1, 1.5); c.line(f[0], f[1], m, m, r, 0, 1, 1.5); } }},
  dreizack: {rock: .06, water: 0, lake: 32, lamp: 10, wr: 6, wm: [[-8, -1, 6, 0]],
    terr(c) { c.paint(c.m, c.m, 8 * c.K, 0, 1); },
    F(K, m) { const f = [[26 * K, 12 * K, 3.7, 640], [12 * K, 28 * K, 3.3, 560], [m, m, 4.2 * Math.sqrt(K), 1000, 0]]; if (K > 1.2) f.push([47 * K, 9 * K, 3.4, 640]); if (K > 1.7) f.push([8 * K, 36 * K, 3.3, 560]); return f; },
    lay(c) { const {K, m, a0} = c, r = 1.5 * Math.sqrt(K), E = [m - 5 * K, m - 5 * K], Mx = [(a0 + E[0]) / 2, (a0 + E[1]) / 2], p = [Math.SQRT1_2, -Math.SQRT1_2];
      c.line(a0, a0, E[0], E[1], r, 0, 1, 0);
      for (const s of [-1, 1]) { const W = [Mx[0] + s * p[0] * 10 * K, Mx[1] + s * p[1] * 10 * K], E2 = [E[0] + s * p[0] * 3.5 * K, E[1] + s * p[1] * 3.5 * K]; c.line(a0, a0, W[0], W[1], r, 0, 1, 0); c.line(W[0], W[1], E2[0], E2[1], r, 0, 1, 0); } }},
  inseln: {rock: .05, water: 0, wr: 6, ww: true,
    terr(c) { const {N, T, A, K, M, a0, m} = c, S = [[a0, a0], [M - a0, a0], [M - a0, M - a0], [a0, M - a0]];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, e = 1 + (A[i] - .5) * .45; let land = Math.hypot(x - m, y - m) < 8 * K * e; for (const s of S) if (Math.hypot(x - s[0], y - s[1]) < 16 * K * e) land = true; if (!land) T[i] = 2; } },
    F(K, m) { const f = [[26 * K, 13 * K, 3.5, 650], [13 * K, 26 * K, 3.5, 650], [m, m, 3.8 * Math.sqrt(K), 1200, 0]]; if (K > 1.2) f.push([47 * K, 9 * K, 3.4, 640]); if (K > 1.7) f.push([m - 16 * K, m - 16 * K, 3.3, 700]); return f; },
    lay(c) { c.line(c.a0, c.a0, c.m, c.m, 1.7 * Math.sqrt(c.K), 0, 1, 1.5); }},
  schlick: {rock: .16, water: .10, sb: 7, std2: true, wr: 10, wm: [[-15, -1, 6, 0]],
    terr(c) { c.paint(c.m, c.m, 8 * c.K, 1); c.paint(c.m, c.m, 5.5 * c.K, 0, 1); },
    F(K, m) { const f = [[29 * K, 13 * K, 3.7, 620], [12 * K, 30 * K, 3.3, 560], [47 * K, 9 * K, 3.4, 640], [35 * K, 36 * K, 3, 700], [m, m, 3.6, 900, 0]];
      if (K > 1.2) f.push([m - 10 * K, m - 10 * K, 4.2, 900], [m, 22 * K, 3.6, 760]); if (K > 1.7) f.push([m - 30 * K, m - 12 * K, 3.4, 640]); return f; },
    lay(c) { const {K, m, a0} = c, s = Math.sqrt(K); c.line(a0, a0, m, m, 3.4 * s, 0, 1, 6 * s, c.R() * 6); for (const f of c.F) { if (f[0] === m && f[1] === m) continue; c.line(a0, a0, f[0], f[1], 2 * s, 0, 1, 3, c.R() * 6); } }}
};

function genMapNew(kind, seed) {
  const D = MAPKD[kind] || MAPKD.pfanne, K = N / 96, M = N - 1, m = M / 2, a0 = Math.round(18 * K), R = mulberry(seed);
  const T = new Uint8Array(N * N), amb = new Float32Array(N * N), keep = new Uint8Array(N * N), perm = Array.from({length: 4096}, R);
  const g = (x, y) => perm[(x & 63) + (y & 63) * 64];
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const rot = (x, y) => [[x, y], [M - y, x], [M - x, M - y], [y, M - x]];
  const sym = (x, y, o, s) => rot(x, y).reduce((q, p) => q + vn(p[0] / s + o, p[1] / s + o) * .65 + vn(p[0] / (s * .45) + o * 2, p[1] / (s * .45)) * .35, 0) / 4;
  const A = new Float32Array(N * N), B = new Float32Array(N * N), sa = D.sa || 11, sb = D.sb || 11;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { A[y * N + x] = sym(x, y, 3.3, sa); B[y * N + x] = sym(x, y, 17.7, sb); }
  const q = (a, f) => { const s = Float32Array.from(a).sort(); return s[N * N - 1 - Math.floor(f * N * N)]; };
  const qa = q(A, D.rock), qb = q(B, D.water);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x;
    if (A[i] > qa) T[i] = 1; else if (B[i] > qb) T[i] = 2;
    if (D.lake && Math.hypot(x - m, y - m) < (D.lake + (A[i] - .5) * (D.lamp || 14)) * K) T[i] = 2; }
  /* Malwerkzeuge: alles vierfach gedreht. v 0 = frei (kp = freigeräumt/keep), 1 = Fels, 2 = Wasser */
  const paint = (cx, cy, r, v, kp) => rot(cx, cy).forEach(([a, b]) => { for (let y = Math.max(1, Math.floor(b - r)); y <= Math.min(N - 2, b + r); y++) for (let x = Math.max(1, Math.floor(a - r)); x <= Math.min(N - 2, a + r); x++)
    if (Math.hypot(x - a, y - b) <= r) { const i = y * N + x; T[i] = v; if (v === 0 && kp) keep[i] = 1; else if (v) keep[i] = 0; } });
  const clear = (cx, cy, r) => paint(cx, cy, r, 0, 1);
  const line = (x0, y0, x1, y1, r, v, kp, amp = 0, w = 0) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1, st = Math.ceil(L * 1.2);
    for (let i = 0; i <= st; i++) { const t = i / st, o = Math.sin(t * Math.PI) * Math.sin(t * 5 + w) * amp; paint(x0 + (x1 - x0) * t - (y1 - y0) / L * o, y0 + (y1 - y0) * t + (x1 - x0) / L * o, r, v, kp); } };
  const road = (x0, y0, x1, y1, r = D.rr || 2.6) => line(x0, y0, x1, y1, r, 0, 1, 3, R() * 6);
  const choke = (x0, y0, x1, y1, t, gh, rb) => { const L = Math.hypot(x1 - x0, y1 - y0), px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (const s of [-1, 1]) paint(px + s * nx * (gh + rb), py + s * ny * (gh + rb), rb, 1); };
  const c = {N, T, A, B, K, M, m, a0, R, paint, clear, line, choke, F: null};
  if (D.terr) D.terr(c);
  const F = c.F = D.F(K, m);
  clear(a0, a0, 12 * Math.sqrt(K));
  F.forEach(f => { if (f[4] !== 0) clear(f[0], f[1], f[4] || f[2] + 2.2); });
  road(a0, a0, 47 * K, 9 * K); road(47 * K, 9 * K, 77 * K, 18 * K);
  if (D.std2) { road(a0, a0, 35 * K, 36 * K); if (!D.noLakeRoad) road(35 * K, 36 * K, 60 * K, 35 * K); }
  if (D.lay) D.lay(c);
  const border = () => { for (let i = 0; i < N; i++) T[i] = T[i * N] = T[i * N + N - 1] = T[(N - 1) * N + i] = 1; };
  border();
  F.forEach(f => rot(f[0], f[1]).forEach(([a, b]) => { for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const d = Math.hypot(x - a, y - b);
    if (d < f[2] && !T[y * N + x]) amb[y * N + x] = Math.round(f[3] * (1 - d / f[2] * .6)); } }));
  /* Erreichbarkeit von Start 0 aus */
  const reg = new Uint8Array(N * N), stk = new Int32Array(N * N), s0 = a0 * N + a0;
  const flood = () => { reg.fill(0); let sp = 0; reg[s0] = 1; stk[sp++] = s0; while (sp) { const i = stk[--sp]; let j = i + 1; if (!reg[j] && !T[j]) { reg[j] = 1; stk[sp++] = j; } j = i - 1; if (!reg[j] && !T[j]) { reg[j] = 1; stk[sp++] = j; } j = i + N; if (!reg[j] && !T[j]) { reg[j] = 1; stk[sp++] = j; } j = i - N; if (!reg[j] && !T[j]) { reg[j] = 1; stk[sp++] = j; } } };
  const starts = [[a0, a0], [M - a0, a0], [M - a0, M - a0], [a0, M - a0]], ambCells = [];
  for (let i = 0; i < N * N; i++) if (amb[i] > 0) ambCells.push(i);
  const allReached = () => { for (const s of starts) if (!reg[s[1] * N + s[0]]) return false; for (const i of ambCells) if (!reg[i]) return false; return true; };
  const info = genMapNew.last = {fix: 0, zeroed: 0, wrecks: 0};
  for (let it = 0; it < 6; it++) { flood(); if (allReached()) break; info.fix++;
    if (!reg[a0 * N + M - a0]) road(a0, a0, M - a0, a0);
    for (const f of F) { const ci = Math.round(f[1]) * N + Math.round(f[0]); if (!reg[ci]) road(a0, a0, f[0], f[1]); }
    border(); }
  flood(); for (const i of ambCells) if (!reg[i]) { amb[i] = 0; info.zeroed++; }
  const live = ambCells.filter(i => amb[i] > 0); ambCells.length = 0; ambCells.push(...live);
  /* Schiffswracks: nur dort, wo sie nichts abschneiden */
  const props = [], gap = D.gap || 12, want = Math.round((D.wr || 10) * K * K);
  const tryW = (x, y, L, base, force) => {
    for (let i = -1; i <= L; i++) for (let j = -1; j < 3; j++) { const ci = (y + j) * N + x + i, t = T[ci]; if (!(t === 0 || D.ww && t === 2) || !force && keep[ci]) return false; }
    const saved = []; for (let i = 0; i < L; i++) for (let j = 0; j < 2; j++) rot(x + i, y + j).forEach(([a, b]) => { const ci = b * N + a; saved.push([ci, T[ci]]); T[ci] = 3; });
    flood(); if (!allReached()) { for (const [ci, v] of saved) T[ci] = v; return false; }
    rot(x + (L - 1) / 2, y + .5).forEach(([a, b], r) => props.push({x: a + .5, y: b + .5, L, a: base + r * Math.PI / 2})); info.wrecks++; return true; };
  for (const [dx, dy, L, base] of D.wm || []) tryW(Math.round(m + dx * K), Math.round(m + dy * K), L, base, true);
  for (let tries = 0; tries < 400 * K * K && props.length < want; tries++) {
    const L = 5 + (R() * 3 | 0), x = 6 + (R() * Math.max(1, m - 8 - L) | 0), y = 6 + (R() * Math.max(1, m - 10) | 0), base = R() < .5 ? 0 : Math.PI;
    if (x + L >= m || y + 3 >= m || props.some(p => Math.hypot(p.x - x, p.y - y) < gap)) continue;
    tryW(x, y, L, base, false); }
  flood();
  return {T, amb, props, reg, keep};
}
