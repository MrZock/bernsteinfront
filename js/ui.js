'use strict';
/* Bernsteinfront – Oberfläche, Eingabe, Ton, Schleife */
const $ = i => document.getElementById(i), $$ = s => [...document.querySelectorAll(s)];
const LS = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }};
const G = {mode: 'menu', paused: false, speed: 1, acc: 0, last: 0, tab: 'bau', place: null, tool: null, sun: null, atk: false, groups: {}, mx: 0, my: 0, box: null, drag: null, money: 0, icons: {}, sk: {map: 'pfanne', fac: 0, opp: 1, dif: 'normal', mon: 10000}, mission: -1, over: false, snd: 1, fps: 60, slow: 0, inside: false, touch: false};
const prog = () => { try { return JSON.parse(LS.get('bf-prog') || '{"done":[]}'); } catch (e) { return {done: []}; } };
const names = {bau: 'Bauen', wehr: 'Wehr', inf: 'Fuß', veh: 'Wagen', luft: 'Luft'};
const fmt = n => Math.round(n).toLocaleString('de-DE'), clock = t => (t / 60 | 0) + ':' + String(t % 60 | 0).padStart(2, '0');

/* ---------- Ton ---------- */
const SND = {ctx: null, n: 0, buf: null};
function sndInit() { if (SND.ctx) return; try { const c = SND.ctx = new (window.AudioContext || window.webkitAudioContext)(), b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; SND.buf = b; SND.out = c.createGain(); SND.out.gain.value = .5; SND.out.connect(c.destination); } catch (e) { SND.ctx = null; } }
function sfx(t, x, y, v = 1) { if (!G.snd || !SND.ctx || SND.n > 12) return; const d = x === undefined ? 0 : Math.hypot(x - R.cam.x, y - R.cam.y), g = v * clamp(1 - d / (R.cam.d * 1.5 + 12), 0, 1); if (g < .03) return; const c = SND.ctx, now = c.currentTime; SND.n++; setTimeout(() => SND.n--, 90);
  const P = {mg: [3200, 2400, .05, 'bandpass', .25], shell: [700, 200, .28, 'lowpass', .8], boom: [420, 70, .75, 'lowpass', 1], harp: [2000, 500, .18, 'bandpass', .4], rocket: [1400, 500, .3, 'bandpass', .4], beam: [900, 3000, .35, 'bandpass', .4], build: [500, 200, .2, 'lowpass', .5]}[t]; if (!P) return;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = SND.buf; f.type = P[3]; f.frequency.setValueAtTime(P[0], now); f.frequency.exponentialRampToValueAtTime(P[1], now + P[2]); f.Q.value = 1.2; a.gain.setValueAtTime(g * P[4], now); a.gain.exponentialRampToValueAtTime(.001, now + P[2]); s.connect(f); f.connect(a); a.connect(SND.out); s.start(now, Math.random() * .5, P[2] + .05); }
function beep(f1, f2, d = .18, v = .12) { if (!G.snd || !SND.ctx) return; const c = SND.ctx, o = c.createOscillator(), a = c.createGain(), now = c.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f1, now); o.frequency.exponentialRampToValueAtTime(f2, now + d); a.gain.setValueAtTime(v, now); a.gain.exponentialRampToValueAtTime(.001, now + d); o.connect(a); a.connect(SND.out); o.start(now); o.stop(now + d + .02); }

/* ---------- Meldungen ---------- */
let lastMsg = {};
function say(t, cls = '', key) { if (key) { if (S && S.t - (lastMsg[key] ?? -99) < 8) return; lastMsg[key] = S ? S.t : 0; } const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = t; $('msgs').appendChild(d); while ($('msgs').children.length > 5) $('msgs').firstChild.remove(); setTimeout(() => d.remove(), 5200); }

/* ---------- Bildschirme ---------- */
function show(id) { for (const s of $$('.scr')) s.classList.toggle('hide', s.id !== 's-' + id); G.screen = id; }
function hud(on) { $('top').classList.toggle('hide', !on); $('side').classList.toggle('hide', !on); $('msgs').classList.toggle('hide', !on); }
function mainMenu() { quitToDemo(); show('main'); $('b-cont').disabled = !LS.get('bf-save'); }
function missionList() { const p = prog(); $('mlist').innerHTML = MISSIONS.map((m, i) => { const ok = i === 0 || p.done.includes(i - 1) || p.done.includes(i); return `<button class="ms" data-m="${i}" ${ok ? '' : 'disabled'}><b>${i + 1}</b><div><span>${m.n}</span><small>${m.goaltext}</small></div>${p.done.includes(i) ? '<i>✓ erledigt</i>' : ok ? '' : '<i style="color:var(--dim)">gesperrt</i>'}</button>`; }).join(''); }
function showBrief(i) { const m = MISSIONS[i]; G.bm = i; $('bt').textContent = (i + 1) + ' · ' + m.n; $('bb').textContent = m.b; $('bg').textContent = 'Ziel: ' + m.goaltext; show('brief'); }
function segs() { for (const sg of $$('.seg')) { const k = sg.dataset.k, v = k === 'q' ? R.q : k === 'snd' ? G.snd : G.sk[k]; for (const b of sg.children) b.classList.toggle('on', b.dataset.v === String(v)); } $('facd').textContent = FAC[G.sk.fac].n + ': ' + FAC[G.sk.fac].d; }

/* ---------- Partie starten ---------- */
function startGame(cfg, mi) { sndInit(); const old = R.gl; hud(false); show('none'); $('loading').classList.remove('hide'); setTimeout(() => { newGame({...cfg, human: 0}); finishStart(mi); $('loading').classList.add('hide'); }, 30); }
function finishStart(mi) { G.mission = mi; G.mode = 'play'; G.paused = false; G.over = false; G.speed = 1; G.acc = 0; G.place = G.tool = G.sun = null; G.atk = false; G.groups = {}; R.sel.clear(); R.pings = []; lastMsg = {}; $('msgs').innerHTML = ''; $('bsp').textContent = '1×'; buildWorld(); const hq = S.blds.find(b => b.o === 0); R.cam.x = R.cam.tx = hq.x; R.cam.y = hq.y; R.cam.td = R.cam.d = 24; hud(true); show('none'); $('goal').classList.toggle('hide', false);
  const g = S.cfg.goal || {t: 'kill'}; $('goalt').textContent = mi >= 0 ? MISSIONS[mi].goaltext : g.t === 'kill' ? 'Vernichten Sie alle Gegner.' : ''; G.tab = 'bau'; side(true); say(mi >= 0 ? 'Einsatz ' + (mi + 1) + ': ' + MISSIONS[mi].n : 'Gefecht beginnt. Viel Erfolg, Sir.', 'ok'); say('Windrad zuerst. Strom macht glücklich.', '', 'tipw'); }
function startDemo() { newGame({map: ['pfanne', 'riff', 'see'][Math.random() * 3 | 0], seed: Math.random() * 999 | 0, human: -1, demo: true, money: 12000, players: [{fac: 0, ai: 'normal', st: 0, pal: 0}, {fac: 1, ai: 'normal', st: 2, pal: 1}]}); S.cfg.demo = true; buildWorld(); G.mode = 'demo'; G.speed = 2; R.cam.td = 30; R.sel.clear(); hud(false); }
function quitToDemo() { startDemo(); }
function startSkirm() { const k = G.sk, ps = [{fac: +k.fac, pal: 0, st: 0}], st = [2, 1, 3]; for (let i = 0; i < +k.opp; i++) ps.push({fac: 1 - k.fac || (i % 2), pal: i + 1, st: st[i], ai: k.dif, delay: 1 + i * .15}); if (k.fac == 1) ps.slice(1).forEach((p, i) => p.fac = i % 2 ? 1 : 0);
  startGame({map: k.map, seed: Math.random() * 9999 | 0, money: +k.mon, goal: {t: 'kill'}, players: ps}, -1); }
function save() { if (G.mode !== 'play' || G.over) return; LS.set('bf-save', JSON.stringify({...saveGame(), mission: G.mission})); say('Spielstand gesichert.', 'ok'); }
function loadSave() { const j = LS.get('bf-save'); if (!j) return; const d = JSON.parse(j); sndInit(); $('loading').classList.remove('hide'); hud(false); show('none'); setTimeout(() => { loadGame(d); finishStart(d.mission); $('goalt').textContent = d.mission >= 0 ? MISSIONS[d.mission].goaltext : 'Vernichten Sie alle Gegner.'; $('loading').classList.add('hide'); }, 30); }

/* ---------- Seitenleiste ---------- */
let sideSig = '', tipK = null;
function costOf(k) { return DEF[k].c; }
function side(force) { const p = S.P[0]; let tabs = '', any = false; for (const t of TABS) { const q = p.q[t], rdy = q[0] && q[0].ok && DEF[q[0].k].b; tabs += `<button data-t="${t}" class="${G.tab === t ? 'on' : ''} ${rdy ? 'dot' : ''}">${names[t]}</button>`; }
  const list = Object.keys(DEF).filter(k => DEF[k].tab === G.tab && (DEF[k].fac === undefined || DEF[k].fac === p.fac)), q = p.q[G.tab];
  const grid = list.map(k => { const D = DEF[k], ok = avail(p, k), it = q.find(i => i.k === k), n = q.filter(i => i.k === k).length, first = q[0] && q[0].k === k ? q[0] : null, ready = first && first.ok && D.b;
    return `<div class="it ${ok ? '' : 'lock'} ${first && first.hold ? 'hold' : ''}" data-k="${k}"><img src="${G.icons[k] || ''}" alt=""><div class="n">${D.n}</div><div class="c">${fmt(D.c)}</div>${first && !ready ? `<div class="pr" style="width:${first.pr * 100}%"></div>` : ''}${ready ? `<div class="rd">${G.place === k ? 'PLATZIEREN' : 'BEREIT'}</div>` : ''}${n > 1 || (n && !D.b) ? `<div class="bd">${n}</div>` : ''}</div>`; }).join('');
  const sig = G.tab + tabs.length + grid; if (!force && sig === sideSig) return; sideSig = sig; $('tabs').innerHTML = tabs; const gy = $('grid').scrollTop; $('grid').innerHTML = grid; $('grid').scrollTop = gy; }
function sideClick(k, right) { const p = S.P[0], D = DEF[k], q = p.q[D.tab]; if (right) { if (q[0] && q[0].k === k && q[0].ok && D.b) { cancel(p, k); G.place = null; } else if (cancel(p, k)) beep(300, 200, .1); side(true); return; }
  if (q[0] && q[0].k === k && q[0].ok && D.b) { G.place = k; G.tool = null; say('Auswahl auf der Karte platzieren. Rechtsklick bricht ab.', ''); beep(600, 800, .1); side(true); return; }
  if (!avail(p, k)) { const need = D.need ? D.need.filter(n => !count(p, n)).map(n => DEF[n].n).join(', ') : ''; say(D.one && count(p, k) ? 'Nur einmal erlaubt.' : 'Benötigt: ' + need, 'bad'); return; }
  if (enqueue(p, k)) { beep(500, 700, .08); side(true); } else say(D.b ? 'Es wird bereits gebaut. Geduld ist eine Tugend.' : 'Warteschlange voll.', 'bad'); }

function info() { const ids = [...R.sel].map(i => S.E.get(i)).filter(Boolean); R.sel = new Set(ids.map(e => e.id)); const el = $('info');
  if (!ids.length) { const sig = 'none'; if (el.dataset.s !== sig) { el.dataset.s = sig; el.innerHTML = `<div class="a"><button data-tool="sell" class="${G.tool === 'sell' ? 'on' : ''}">Verkaufen</button><button data-tool="repair" class="${G.tool === 'repair' ? 'on' : ''}">Reparieren</button></div><p style="margin-top:6px">Nichts gewählt. Rahmen ziehen oder klicken.</p>`; } return; }
  const e = ids[0], D = DEF[e.k], hp = ids.reduce((s, e) => s + e.hp, 0) / ids.reduce((s, e) => s + e.mx, 0), col = hp > .6 ? 'var(--ok)' : hp > .3 ? 'var(--amb)' : 'var(--bad)', many = ids.length > 1;
  let acts = ''; if (!many && e.b) { acts = `<button data-tool="sell">Verkaufen</button><button data-tool="repair" class="${e.rep ? 'on' : ''}">Reparieren</button>`; if (e.k === 'sun') acts += `<button data-act2="sun" ${e.ch < 300 ? 'disabled' : ''}>${e.ch < 300 ? 'Lädt ' + Math.round(e.ch / 3) + ' %' : 'Zünden'}</button>`; } else if (!e.b) acts = `<button data-act2="stop">Stopp</button><button data-act2="atk" class="${G.atk ? 'on' : ''}">Angriffsmarsch</button>` + (ids.some(u => u.k === 'samm') ? '<button data-act2="harv">Ernten</button>' : '');
  const sig = ids.map(e => e.id).join() + acts + Math.round(hp * 50) + (e.rep ? 1 : 0) + (e.b && e.k === 'sun' ? Math.round(e.ch / 6) : 0) + G.atk + G.tool; if (el.dataset.s === sig) return; el.dataset.s = sig;
  el.innerHTML = `<div class="h"><span>${many ? ids.length + ' Einheiten' : D.n}</span><span style="color:${col}">${Math.round(hp * 100)} %</span></div><div class="b"><i style="width:${hp * 100}%;background:${col}"></i></div><div class="a">${acts}</div>` + (!many && e.rk ? `<p style="margin-top:6px">Rang ${['', 'Veteran', 'Elite'][e.rk]}</p>` : !many && D.d ? `<p style="margin-top:6px">${D.d}</p>` : ''); }

/* ---------- Eingabe ---------- */
const own = e => e && e.o === 0;
function pick(px, py) { let best = null, bd = 1e9; const sc = h => { const a = proj(0, 0, 0); return h; };
  for (const u of S.units) { if (!visible(u)) continue; const D = DEF[u.k], [x, y] = proj(u.x, D.air ? 2.2 : .3, u.y), [x2] = proj(u.x + D.r + .25, D.air ? 2.2 : .3, u.y), r = Math.max(12, Math.abs(x2 - x)), d = Math.hypot(x - px, y - py); if (d < r && d < bd) { bd = d; best = u; } }
  if (best) return best; const g = ground(px, py), id = S.occ[cellOf(g[0], g[1])], b = id && S.E.get(id); if (b && visible(b)) return b;
  for (const b of S.blds) if (visible(b)) { const [x, y] = proj(b.x, .7, b.y); if (Math.hypot(x - px, y - py) < 16 + b.w * 6 && Math.abs(g[0] - b.x) < b.w / 2 + .6 && Math.abs(g[1] - b.y) < b.h / 2 + 1.1) return b; } return null; }
function select(list, add) { if (!add) R.sel.clear(); for (const e of list) R.sel.add(e.id); G.atk = false; G.tool = null; if (list.length) beep(900, 1100, .05, .06); }
function selUnits() { return [...R.sel].map(i => S.E.get(i)).filter(e => e && !e.b && e.o === 0); }
function cmd(px, py) { const t = pick(px, py), us = selUnits(), g = ground(px, py);
  if (!us.length) { const b = [...R.sel].map(i => S.E.get(i)).filter(e => e && e.b && e.o === 0); if (b.length === 1 && !t) { const c = snap(g[0], g[1]); b[0].rx = c[0]; b[0].ry = c[1]; say('Sammelpunkt gesetzt.', ''); R.pings.push({x: c[0], y: c[1], t: R.t, g: 1}); } return; }
  if (t && t.o !== 0) { order(us, {t: 'atk', id: t.id}); if (us.some(u => u.k === 'mech')) order(us.filter(u => u.k === 'mech'), {t: 'cap', id: t.id}); R.pings.push({x: t.x, y: t.y, t: R.t, a: 1}); beep(700, 500, .08); }
  else if (t && own(t) && t.b && us.some(u => u.k === 'mech')) { order(us.filter(u => u.k === 'mech'), {t: 'cap', id: t.id}); }
  else { order(us, {t: G.atk ? 'amove' : 'move', x: g[0], y: g[1]}); R.pings.push({x: g[0], y: g[1], t: R.t}); } G.atk = false; }
function onDown(e) { sndInit(); const px = e.clientX, py = e.clientY; G.mx = px; G.my = py; G.touch = e.pointerType === 'touch'; if (G.mode !== 'play' || G.paused || G.over) return; try { $('ov').setPointerCapture(e.pointerId); } catch (_) {}
  if (e.button === 2) { if (G.place || G.tool || G.sun || G.atk) { G.place = G.tool = G.sun = null; G.atk = false; side(true); return; } cmd(px, py); return; }
  if (G.touch && !G.place && !G.sun && !G.tool) { G.drag = {px, py, pan: true, moved: 0}; return; }
  if (G.place) { const g = ground(px, py), D = DEF[G.place], cx = Math.round(g[0] - D.w_ / 2), cy = Math.round(g[1] - D.h_ / 2); if (place(S.P[0], G.place, cx, cy)) { sfx('build', cx, cy, 1); G.place = null; side(true); } else { say('Hier geht das nicht. Nahe eigener Gebäude, auf freiem, erkundetem Boden.', 'bad', 'np'); beep(200, 120, .12); } return; }
  if (G.sun) { const g = ground(px, py); if (fireSun(G.sun, g[0], g[1])) say('Sonnenspiegel feuert.', 'ok'); G.sun = null; return; }
  if (G.tool) { const t = pick(px, py); if (t && own(t) && t.b) { if (G.tool === 'sell') { sell(t); beep(400, 250, .15); } else { t.rep = !t.rep; beep(800, 1000, .08); } if (G.tool === 'sell') G.tool = null; } return; }
  G.drag = {px, py, box: true}; }
function onMove(e) { G.mx = e.clientX; G.my = e.clientY; G.inside = true; const d = G.drag; if (!d) return; if (d.pan) { const a = ground(d.px, d.py), b = ground(e.clientX, e.clientY); R.cam.x = clamp(R.cam.x + a[0] - b[0], 3, N - 3); R.cam.y = clamp(R.cam.y + a[1] - b[1], 3, N - 3); d.moved += Math.abs(e.movementX || 1) + Math.abs(e.movementY || 1); d.px = e.clientX; d.py = e.clientY; return; } if (Math.hypot(e.clientX - d.px, e.clientY - d.py) > 6) G.box = {x0: d.px, y0: d.py, x1: e.clientX, y1: e.clientY}; }
function onUp(e) { const d = G.drag; G.drag = null; if (!d) return;
  if (d.pan) { if (d.moved < 14) tap(e.clientX, e.clientY); return; }
  const add = e.shiftKey || e.ctrlKey;
  if (G.box) { const b = G.box, x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1); G.box = null; let l = S.units.filter(u => own(u) && ((p) => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1)(proj(u.x, DEF[u.k].air ? 2.2 : .3, u.y))); if (!l.length) l = S.blds.filter(b => own(b) && ((p) => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1)(proj(b.x, .6, b.y))).slice(0, 1); select(l, add); return; }
  const t = pick(e.clientX, e.clientY); if (G.atk && selUnits().length) { cmd(e.clientX, e.clientY); return; }
  if (t) { if (own(t) && !t.b && e.detail > 1) select(S.units.filter(u => own(u) && u.k === t.k && inView(u)), add); else if (own(t)) select([t], add); else { if (selUnits().length) cmd(e.clientX, e.clientY); else select([t], false); } } else if (!add) R.sel.clear(); }
function tap(px, py) { const t = pick(px, py), us = selUnits(); if (t && own(t)) select([t]); else if (us.length) cmd(px, py); else R.sel.clear(); }
const inView = u => { const p = proj(u.x, .3, u.y); return p[0] > 0 && p[0] < R.W && p[1] > 0 && p[1] < R.H; };

function mmPos(e) { const r = $('mm').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N]; }
let mmDown = false;
$('mm').addEventListener('pointerdown', e => { if (G.mode !== 'play') return; const [x, y] = mmPos(e); if (e.button === 2) { const us = selUnits(); if (us.length) { order(us, {t: G.atk ? 'amove' : 'move', x, y}); R.pings.push({x, y, t: R.t}); } } else { mmDown = true; R.cam.x = clamp(x, 3, N - 3); R.cam.y = clamp(y, 3, N - 3); } e.preventDefault(); });
$('mm').addEventListener('pointermove', e => { if (mmDown) { const [x, y] = mmPos(e); R.cam.x = clamp(x, 3, N - 3); R.cam.y = clamp(y, 3, N - 3); } });
addEventListener('pointerup', () => mmDown = false); $('mm').addEventListener('contextmenu', e => e.preventDefault());

const ov = $('ov'); ov.addEventListener('pointerdown', onDown); ov.addEventListener('pointermove', onMove); ov.addEventListener('pointerup', onUp); ov.addEventListener('contextmenu', e => e.preventDefault()); ov.addEventListener('pointerleave', () => G.inside = false);
ov.addEventListener('wheel', e => { e.preventDefault(); R.cam.td = clamp(R.cam.td * (e.deltaY > 0 ? 1.1 : .9), 9, 52); }, {passive: false});
const keys = {};
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); keys[k] = 1;
  if (k === 'escape') { if (G.place || G.tool || G.sun || G.atk) { G.place = G.tool = G.sun = null; G.atk = false; side(true); } else if (G.mode === 'play' && !G.over) togglePause(true); else if (G.screen === 'pause') togglePause(false); return; }
  if (G.mode !== 'play' || G.over) return; if (k === ' ') { e.preventDefault(); togglePause(!G.paused); return; } if (G.paused) return;
  if (/^[1-9]$/.test(k)) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); G.groups[k] = [...R.sel]; say('Gruppe ' + k + ' belegt.', ''); } else if (G.groups[k]) { const l = G.groups[k].map(i => S.E.get(i)).filter(Boolean); if (l.length) { if (G.lastG === k && S.t - G.lastGt < .6) { const c = l[0]; R.cam.x = c.x; R.cam.y = c.y; } select(l, e.shiftKey); G.lastG = k; G.lastGt = S.t; } } return; }
  if (k === 'a' && selUnits().length) { G.atk = true; say('Angriffsmarsch: Ziel anklicken.', ''); }
  else if (k === 's' && selUnits().length) { order(selUnits(), {t: 'stop'}); }
  else if (k === 'e') select(S.units.filter(u => own(u) && DEF[u.k].w), false);
  else if (k === 'h') { const h = S.blds.find(b => b.o === 0 && b.k === 'hq') || S.blds.find(b => b.o === 0); if (h) { R.cam.x = h.x; R.cam.y = h.y; } } });
addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
document.addEventListener('mouseleave', () => G.inside = false);

/* Bauleiste */
$('tabs').addEventListener('pointerdown', e => { const b = e.target.closest('[data-t]'); if (b) { G.tab = b.dataset.t; side(true); } });
$('grid').addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b) { e.preventDefault(); sideClick(b.dataset.k, e.button === 2); } }); $('grid').addEventListener('contextmenu', e => e.preventDefault());
$('grid').addEventListener('pointermove', e => { const b = e.target.closest('[data-k]'), t = $('tip'); if (!b) { t.classList.add('hide'); tipK = null; return; } const k = b.dataset.k, D = DEF[k]; if (tipK !== k) { tipK = k; const need = D.need ? D.need.map(n => DEF[n].n).join(', ') : ''; t.innerHTML = `<b>${D.n}</b> · ${fmt(D.c)}<i>${D.d || ''}</i>${D.hp ? `<i>Stärke ${D.hp}${D.w ? ' · Schaden ' + D.w.d : ''}${D.w ? ' · Reichweite ' + D.w.r : ''}</i>` : ''}${need ? `<i>Benötigt: ${need}</i>` : ''}${D.pow ? `<i>Strom ${D.pow > 0 ? '+' : ''}${D.pow}</i>` : ''}`; } t.classList.remove('hide'); t.style.left = Math.min(innerWidth - 270, innerWidth - parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sw')) - 262) + 'px'; t.style.top = Math.max(8, Math.min(e.clientY - 20, innerHeight - 160)) + 'px'; });
$('grid').addEventListener('pointerleave', () => $('tip').classList.add('hide'));
$('info').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.tool, a = b.dataset.act2; if (t) { G.tool = G.tool === t ? null : t; if (t === 'repair') { const bs = [...R.sel].map(i => S.E.get(i)).filter(e => e && e.b); if (bs.length) { bs[0].rep = !bs[0].rep; G.tool = null; } } info(); } if (a === 'stop') order(selUnits(), {t: 'stop'}); if (a === 'atk') { G.atk = !G.atk; } if (a === 'harv') order(selUnits().filter(u => u.k === 'samm'), {t: 'harv'}); if (a === 'sun') { const b = S.E.get([...R.sel][0]); if (b && b.ch >= 300) { G.sun = b; say('Ziel auf der Karte wählen.', ''); } } $('info').dataset.s = ''; });
$('bsp').onclick = () => { G.speed = G.speed === 1 ? 1.6 : G.speed === 1.6 ? 2.5 : 1; $('bsp').textContent = G.speed === 1 ? '1×' : G.speed === 1.6 ? '1,6×' : '2,5×'; }; $('bmn').onclick = () => togglePause(true);
function togglePause(on) { if (G.mode !== 'play') return; G.paused = on; show(on ? 'pause' : 'none'); segs(); }

/* Menüs */
document.addEventListener('click', e => { sndInit(); const t = e.target.closest('[data-go],[data-act],[data-m],.seg button,#bgo,#sgo'); if (!t) return;
  if (t.dataset.go) { const g = t.dataset.go; if (g === 'main') mainMenu(); else if (g === 'miss') { missionList(); show('miss'); } else if (g === 'skirm') { segs(); show('skirm'); } else if (g === 'help') show('help'); else if (g === 'cont') loadSave(); }
  else if (t.dataset.m !== undefined) showBrief(+t.dataset.m); else if (t.id === 'bgo') startGame(MISSIONS[G.bm].cfg, G.bm); else if (t.id === 'sgo') startSkirm();
  else if (t.dataset.act) { const a = t.dataset.act; if (a === 'resume') togglePause(false); else if (a === 'save') save(); else if (a === 'load') { if (LS.get('bf-save')) loadSave(); } else if (a === 'quit') { hud(false); G.mode = 'menu'; mainMenu(); } else if (a === 'again') startGame(G.endCfg, G.mission); else if (a === 'next') showBrief(G.mission + 1); else if (a === 'menu') { hud(false); mainMenu(); } }
  else if (t.parentElement.classList.contains('seg')) { const k = t.parentElement.dataset.k, v = t.dataset.v; if (k === 'q') { R.q = +v; LS.set('bf-q', v); resize(); } else if (k === 'snd') { G.snd = +v; LS.set('bf-snd', v); } else G.sk[k] = isNaN(v) || k === 'dif' || k === 'map' ? v : +v; segs(); } });

/* ---------- Ereignisse ---------- */
function events() { for (const e of S.ev) { fx(e); const h = e.o === 0;
    if (e.t === 'fire') { const D = DEF[e.k], t = {mg: 'mg', shell: 'shell', harp: 'harp', rocket: 'rocket', arc: 'shell', beam: 'beam'}[e.pr]; if (t) sfx(t, e.x, e.y, e.pr === 'mg' ? .35 : .6); }
    else if (e.t === 'hit' || e.t === 'boom') sfx('boom', e.x, e.y, .5); else if (e.t === 'die' && !e.sold) sfx('boom', e.x, e.y, e.b ? 1 : .7);
    else if (e.t === 'ready' && h) { say(DEF[e.k].n + ' ist fertig. Bitte platzieren.', 'ok'); beep(600, 900, .15); G.tab = DEF[e.k].tab; side(true); }
    else if (e.t === 'unit' && h) { sfx(); beep(700, 1000, .06, .06); if (S.P[0].built % 4 === 0) say(DEF[e.k].n + ' bereit.', '', 'unit'); }
    else if (e.t === 'alarm' && h) { say(e.h ? 'Sammler wird angegriffen.' : e.b ? 'Basis unter Beschuss.' : 'Einheit unter Beschuss.', 'bad', e.b ? 'ab' : e.h ? 'ah' : 'au'); beep(300, 220, .25, .1); R.pings.push({x: e.x, y: e.y, t: R.t, a: 1}); }
    else if (e.t === 'sunready' && h) say('Sonnenspiegel geladen. Ein Wort genügt.', 'ok');
    else if (e.t === 'sun') say(h ? 'Sonnenspiegel feuert.' : 'Sonnenstrahl auf feindlicher Seite erkannt.', h ? 'ok' : 'bad');
    else if (e.t === 'cap' && (e.o === 0 || e.from === 0)) say(e.o === 0 ? 'Gebäude übernommen.' : 'Gebäude wurde übernommen.', e.o === 0 ? 'ok' : 'bad');
    else if (e.t === 'crate' && h) say('Versorgungskiste: +600 Bernstein.', 'ok');
    else if (e.t === 'out') say(S.P[e.o].n + ' ist ausgeschieden.', e.o === 0 ? 'bad' : 'ok'); else if (e.t === 'over') finish(e.win); }
  S.ev.length = 0; }
function finish(win) { G.over = true; G.endCfg = S.cfg; const p = S.P[0], mi = G.mission; if (win && mi >= 0) { const d = prog(); if (!d.done.includes(mi)) d.done.push(mi); LS.set('bf-prog', JSON.stringify(d)); }
  setTimeout(() => { $('et').textContent = win ? 'Sieg' : 'Niederlage'; $('et').style.color = win ? 'var(--ok)' : 'var(--bad)'; $('eb').textContent = win ? 'Die Front hält. Die Buchhaltung ist erleichtert.' : 'Die Front hat sich anders entschieden. Ein nächster Versuch wird sicher klüger.'; $('est').innerHTML = `<b>Spielzeit</b><span>${clock(S.t)}</span><b>Bernstein gefördert</b><span>${fmt(p.got)}</span><b>Vernichtet</b><span>${p.kills}</span><b>Verloren</b><span>${p.lost}</span>`;
    $('eact').innerHTML = (win && mi >= 0 && mi < MISSIONS.length - 1 ? '<button class="big pri" data-act="next">Nächster Einsatz</button>' : '') + '<button class="big ' + (win ? '' : 'pri') + '" data-act="again">Noch einmal</button><button class="big" data-act="menu">Hauptmenü</button>'; show('end'); }, 1800); }

/* ---------- Anzeige-Overlay ---------- */
function hpBar(x, y, w, f) { const c = R.cx; c.fillStyle = '#0c0916e0'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); c.fillStyle = f > .6 ? '#38d6a0' : f > .3 ? '#ffb02e' : '#ff4d6a'; c.fillRect(x - w / 2, y, w * f, 4); }
function overlay() { const c = R.cx; c.clearRect(0, 0, R.W, R.H); if (G.mode !== 'play') return;
  const sel = R.sel; c.lineWidth = 2; for (const u of S.units) { if (!visible(u)) continue; const D = DEF[u.k], s = sel.has(u.id), dmg = u.hp < u.mx; if (!s && !dmg && !(u.o === 0 && keys.alt)) continue; const [x, y] = proj(u.x, D.air ? 2.2 : 0, u.y), [x2] = proj(u.x + D.r + .12, D.air ? 2.2 : 0, u.y), r = Math.max(8, Math.abs(x2 - x)), pal = PALS[S.P[u.o].pal];
    if (s) { c.strokeStyle = '#fff'; c.beginPath(); c.ellipse(x, y + (D.air ? 0 : 0), r, r * .55, 0, 0, 7); c.stroke(); if (D.air) { const [gx, gy] = proj(u.x, 0, u.y); c.strokeStyle = '#ffffff55'; c.beginPath(); c.moveTo(x, y); c.lineTo(gx, gy); c.stroke(); } } const [bx, by] = proj(u.x, (D.air ? 2.2 : .3) + (D.ar === 'inf' ? .75 : .9), u.y); hpBar(bx, by, Math.max(18, r * 1.7), u.hp / u.mx); if (u.rk) { c.fillStyle = '#ffb02e'; for (let i = 0; i < u.rk; i++) c.fillRect(bx - r * .85 + i * 7, by - 7, 5, 4); } if (u.k === 'samm' && s) { c.fillStyle = '#ffa51f'; c.fillRect(bx - 12, by + 7, 24 * u.load / 600, 3); } }
  for (const b of S.blds) { if (!visible(b)) continue; const s = sel.has(b.id); if (!s && b.hp >= b.mx && !b.rep) continue; const [x, y] = proj(b.x, 0, b.y), [x2] = proj(b.x + b.w / 2, 0, b.y), r = Math.abs(x2 - x);
    if (s) { c.strokeStyle = '#fff'; const q = [[b.cx, b.cy], [b.cx + b.w, b.cy], [b.cx + b.w, b.cy + b.h], [b.cx, b.cy + b.h]].map(p => proj(p[0], .05, p[1])); c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); }
    const [bx, by] = proj(b.x, 1.4 + b.h * .3, b.y); hpBar(bx, by, r * 1.4, b.hp / b.mx); if (b.rep) { c.fillStyle = '#ffb02e'; c.font = '700 11px Saira Condensed'; c.textAlign = 'center'; c.fillText('REPARATUR', bx, by - 5); }
    const pf = S.P[b.o]; if (b.o === 0 && pf.pf < 1 && DEF[b.k].pow < 0) { c.fillStyle = '#ff4d6a'; c.font = '700 13px Saira Condensed'; c.textAlign = 'center'; c.fillText('⚡ ZU WENIG STROM', bx, by - 14); } if (b.o === 0 && sel.has(b.id) && b.rx) { const [rx, ry] = proj(b.rx, 0, b.ry); c.strokeStyle = '#ffb02e'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x, y); c.lineTo(rx, ry); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(rx, ry, 5, 0, 7); c.stroke(); } }
  for (const p of R.pings) { const q = (R.t - p.t) / (p.a ? 1.2 : .7); if (q >= 1) continue; const [x, y] = proj(p.x, 0, p.y); c.strokeStyle = p.a ? `rgba(255,77,106,${1 - q})` : `rgba(56,214,160,${1 - q})`; c.beginPath(); c.ellipse(x, y, 30 * (1 - q) + 4, 15 * (1 - q) + 2, 0, 0, 7); c.stroke(); } R.pings = R.pings.filter(p => R.t - p.t < 3);
  if (G.place) { const g = ground(G.mx, G.my), D = DEF[G.place], cx = Math.round(g[0] - D.w_ / 2), cy = Math.round(g[1] - D.h_ / 2), ok = canPlace(S.P[0], G.place, cx, cy); for (let j = 0; j < D.h_; j++) for (let i = 0; i < D.w_; i++) { const q = [[cx + i, cy + j], [cx + i + 1, cy + j], [cx + i + 1, cy + j + 1], [cx + i, cy + j + 1]].map(p => proj(p[0], 0, p[1])), v = !S.blk[cellOf(cx + i, cy + j)] && !S.amb[cellOf(cx + i, cy + j)]; c.fillStyle = v ? 'rgba(56,214,160,.4)' : 'rgba(255,77,106,.5)'; c.beginPath(); q.forEach((p, n) => n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.fill(); } const [x, y] = proj(cx + D.w_ / 2, 0, cy + D.h_ / 2); c.font = '700 14px Saira Condensed'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#120f1c'; c.lineJoin = 'round'; const lb = ok ? D.n : D.n + ' · nicht möglich', ly = y - 22 - D.h_ * 6; c.strokeText(lb, x, ly); c.fillStyle = ok ? '#38d6a0' : '#ff7a90'; c.fillText(lb, x, ly); c.lineWidth = 2;
    if (G.tab === 'wehr') { /* Wehrzone ist 5 Kacheln um eigene Bauten */ } }
  if (G.sun) { const g = ground(G.mx, G.my), [x, y] = proj(g[0], 0, g[1]), [x2] = proj(g[0] + 3.6, 0, g[1]); c.strokeStyle = '#ffd24a'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, Math.abs(x2 - x), Math.abs(x2 - x) * .55, 0, 0, 7); c.stroke(); c.lineWidth = 2; }
  if (G.box) { const b = G.box; c.strokeStyle = '#fff'; c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); c.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); }
  if (G.tool || G.atk) { c.fillStyle = '#ffb02e'; c.font = '700 14px Saira Condensed'; c.textAlign = 'left'; c.fillText(G.tool === 'sell' ? '▸ VERKAUFEN: Gebäude anklicken' : G.tool === 'repair' ? '▸ REPARIEREN: Gebäude anklicken' : '▸ ANGRIFFSMARSCH: Ziel anklicken', G.mx + 16, G.my + 20); }
  ov.style.cursor = G.place ? 'copy' : G.tool || G.sun ? 'crosshair' : G.atk ? 'crosshair' : (() => { if (!selUnits().length) return 'default'; const t = pick(G.mx, G.my); return t && t.o !== 0 ? 'crosshair' : 'default'; })(); }

/* ---------- HUD ---------- */
function hudUpdate(dt) { const p = S.P[0]; G.money += (p.money - G.money) * Math.min(1, dt * 8); if (Math.abs(p.money - G.money) < 1) G.money = p.money; $('mon').textContent = fmt(G.money); const f = p.pp ? clamp(p.pu / p.pp, 0, 1.3) : (p.pu ? 1.3 : 0); $('pwfill').style.width = Math.min(100, f * 100) + '%'; $('pwfill').style.background = p.pf < 1 ? 'var(--bad)' : f > .8 ? 'var(--amb)' : 'var(--ok)'; $('pwt').textContent = p.pu + ' / ' + p.pp; $('clk').textContent = clock(S.t);
  const g = S.cfg.goal; if (g) { let t = '', q = 0; if (g.t === 'earn') { q = p.got / g.v; t = `${fmt(p.got)} / ${fmt(g.v)} Bernstein · noch ${clock(Math.max(0, g.s - S.t))}`; } else if (g.t === 'hold') { q = S.t / g.s; t = `Noch ${clock(Math.max(0, g.s - S.t))} durchhalten`; } else if (g.t === 'kill') { const a = S.P.filter(x => x.i && !x.dead).length; t = `Verbleibende Gegner: ${a}`; q = 1 - a / (S.P.length - 1); } else if (g.t === 'mirror') { const a = S.blds.filter(b => b.k === 'sun' && b.o !== 0).length; t = a ? 'Feindlicher Sonnenspiegel steht noch.' : 'Spiegel zerstört.'; q = a ? 0 : 1; } $('goalt').textContent = (G.mission >= 0 ? MISSIONS[G.mission].goaltext + ' ' : '') + '· ' + t; $('goal').querySelector('i').style.width = clamp(q, 0, 1) * 100 + '%'; }
  if (p.pf < 1 && S.tick % 400 === 0) say('Strom reicht nicht. Windräder bauen, Sir.', 'bad', 'pw'); }
function edgeScroll(dt) { if (G.mode !== 'play' && G.mode !== 'demo' || G.paused || G.drag && G.drag.pan) return; let dx = 0, dy = 0; if (keys.arrowleft || keys.a && !selUnits().length) dx--; if (keys.arrowright || keys.d) dx++; if (keys.arrowup || keys.w) dy--; if (keys.arrowdown || keys.s && !selUnits().length) dy++;
  if (G.inside && !G.touch && G.mode === 'play') { const sw = innerWidth > 760 ? 236 : 0, m = 10; if (G.mx < m) dx--; if (G.mx > innerWidth - sw - m && G.mx < innerWidth - sw + 4) dx++; if (G.my < m) dy--; if (G.my > innerHeight - m && innerWidth > 760) dy++; } const v = R.cam.d * .9 * dt; R.cam.x = clamp(R.cam.x + dx * v, 3, N - 3); R.cam.y = clamp(R.cam.y + dy * v * 1.3, 3, N - 3); }

/* ---------- Schleife ---------- */
function frame(ts) { requestAnimationFrame(frame); if (!S) return; let dt = Math.min(.1, (ts - G.last) / 1000 || .016); G.last = ts;
  G.fps += (1 / Math.max(dt, .001) - G.fps) * .05; if (G.mode === 'play' && !G.paused && G.fps < 32 && !R.low) { if (++G.slow > 120) { G.slow = 0; if (R.scale > .55) { R.scale = (R.scale || 1) * .85; resize(); } else if (R.q > 0) { R.q--; resize(); } } } else G.slow = 0;
  if (G.mode === 'demo') { const t = ts / 1000; R.cam.x = 48 + Math.cos(t * .05) * 24; R.cam.y = 48 + Math.sin(t * .05) * 20; R.cam.td = 30; if (S.t > 400 || S.over) startDemo(); }
  if (!G.paused && !(G.mode === 'play' && G.over && S.over && 0)) { G.acc += dt * G.speed; let n = 0; while (G.acc >= DT && n < 6) { step(); G.acc -= DT; n++; } if (n === 6) G.acc = 0; if (S.ev.length) events(); }
  edgeScroll(dt); const k = G.paused ? 1 : G.acc / DT; R.speed = G.speed; draw(G.paused ? 0 : dt, k); if (G.mode === 'play') { overlay(); hudUpdate(dt); if (S.tick % 4 === 0 || G.paused) { side(); } info(); if (S.tick % 3 === 0) mini($('mm'), true); } else R.cx.clearRect(0, 0, R.W, R.H); SND.n = Math.max(0, SND.n); }
addEventListener('resize', () => R && R.gl && resize());

/* ---------- Start ---------- */
(function boot() { if (typeof THREE === 'undefined') { document.querySelector('#loading').innerHTML = '<h1>Bernstein<em>front</em></h1><p style="color:#ff4d6a">Die 3D-Bibliothek konnte nicht geladen werden.</p>'; return; }
  R.q = +(LS.get('bf-q') ?? 2); G.snd = +(LS.get('bf-snd') ?? 1); R.scale = 1; initRender($('gl'), $('ov')); resize(); newGame({map: 'pfanne', seed: 3, human: -1, players: [{fac: 0, st: 0}, {fac: 1, st: 2}]}); R.uni.fowOn.value = 0; G.icons = makeIcons(0); resize();
  for (const k in G.sk) {} startDemo(); show('main'); $('b-cont').disabled = !LS.get('bf-save'); $('loading').classList.add('hide'); window.__ready = 1; requestAnimationFrame(frame); })();
