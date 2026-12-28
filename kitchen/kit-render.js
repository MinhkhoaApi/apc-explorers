/* 3D tab, "Soft picture": a ray-traced picture of the planned kitchen, worked out on the viewer's own machine and sharpening step by step.
   Same engine and controls as bedroom/bed-render.js; the kitchen model is kit-scene.js */
(() => {
'use strict';
const $ = id => document.getElementById(id), MD = window.KitScene, TR = window.BedTracer, G = window.KitStudio, M = window.KitModel, box = $('rdBox'); if (!box || !MD || !TR || !G) return; const { STY, FIN } = M, { nf } = G.kit;
const stage = $('rdStage'), cv = $('rdCv'), small = Math.min(screen.width, screen.height) < 600, still = matchMedia('(prefers-reduced-motion:reduce)');
const Q = small ? { fast: ['Quick', 640, 60], fine: ['Fine', 960, 180], print: ['Very sharp', 1280, 320] } : { fast: ['Quick', 960, 70], fine: ['Fine', 1280, 220], print: ['Very sharp', 1920, 420] }, SH = { wide: ['Wide 16:9', 16 / 9], sq: ['Square', 1], tall: ['Tall 9:16', 9 / 16] };
const o = { view: 'hero', lit: 'day', q: 'fine', shape: small ? 'sq' : 'wide' }; let T = null, on = false, stale = true, run = false, hold = false, seen = true, cam = null, base = null, rows = 8, fence = null, t0 = 0, spent = 0, last = 0, cut = 1, info = null, shots = [], cmp = -1, split = .5, drag = null, nextShow = 1, loop = 0, shown = false, bad = false, lens = null;
const seg = (id, L, k) => { $(id).innerHTML = Object.keys(L).map(q => `<button type="button" class="btn" data-v="${q}" aria-pressed="${o[k] === q}">${Array.isArray(L[q]) ? L[q][0] : L[q]}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; o[k] = b.dataset.v; if (k === 'view' || (k === 'shape' && o.view === 'top')) { cam = null; lens = null; } mark(); touch(k === 'q' || k === 'shape'); }; };
const mark = () => { for (const [id, k] of [['rdView', 'view'], ['rdLit', 'lit'], ['rdQ', 'q'], ['rdShape', 'shape']]) $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === o[k]))); };
seg('rdView', { ...MD.VIEWS, cur: 'As in Walk in 3D' }, 'view'); seg('rdLit', MD.LIGHTS, 'lit'); seg('rdQ', Q, 'q'); seg('rdShape', SH, 'shape');
const say = t => { $('rdSay').textContent = t; }, fail = t => { bad = true; run = false; $('rdFail').hidden = false; $('rdFail').querySelector('span').textContent = t; say(''); };
const dims = () => { const L = Q[o.q][1] * cut, a = SH[o.shape][1]; return a >= 1 ? [L, L / a] : [L * a, L]; };

function start() { // read the room again and begin a new picture
  stale = false; if (!T) { try { T = new TR.Tracer(cv); T.onlost = () => fail('The graphics card was interrupted. Open the page again and try Quick.'); } catch (e) { return fail('This browser cannot make the picture. Use a recent Chrome, Edge or Safari, or stay with Walk in 3D.'); } }
  stage.style.aspectRatio = String(SH[o.shape][1]); stage.classList.toggle('tall', o.shape === 'tall'); run = true; info = null; $('rdBar').style.width = '0%'; say('Building your kitchen…'); kick(); }
function load() { const v = o.view === 'cur' && window.Kit3D && window.Kit3D.eye ? window.Kit3D.eye() : null, m = MD.build({ view: o.view === 'cur' && !v ? 'hero' : o.view, lit: o.lit, cam: v, aspect: SH[o.shape][1] }); info = m; base = m.cam; fit(...dims()); T.scene(m.mesh, m.mats, m.lights); T.sky(m.sky); aim(); restart(); const r = G.r, c = G.cfg(r); $('rdRoom').innerHTML = `<span>${STY[r.sty][0]}</span> · ${nf(c.W)} × ${nf(c.D)} mm · <span>${MD.LIGHTS[o.lit]}</span>`; }
/* a new size empties the canvas, so the last picture stays behind it until the first pass is ready */
function fit(w, h) { if (T.w === Math.round(w) && T.h === Math.round(h)) return; if (shown) stage.style.backgroundImage = `url(${cv.toDataURL('image/jpeg', .8)})`; shown = false; cv.style.visibility = 'hidden'; T.size(w, h); }
function restart() { spent = 0; nextShow = 1; t0 = 0; fence = null; T.reset(); }
function aim() { const c = cam || base; if (lens == null) $('rdLens').value = Math.round(c.fov); const fov = lens || c.fov, a = SH[o.shape][1]; T.camera(c.eye, c.to, a >= 1.5 || o.view === 'top' ? fov : a >= 1 ? Math.min(78, fov * 1.22) : Math.min(84, fov * 1.42), c.near); }
const active = () => on && seen && !document.hidden && $('view3d').classList.contains('on');
function kick() { if (!loop) loop = requestAnimationFrame(tick); }
function tick(now) { loop = 0; if (bad || !run || hold || !active()) return; kick(); const gl = T.gl;
  try { if (!T.ready()) { say('Getting the graphics card ready, first time only…'); return; } if (stale) return start(); if (!info) { load(); return; }
    if (fence) { const s = gl.clientWaitSync(fence, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(fence); fence = null; const ms = Math.max(1, now - last); spent += Math.min(ms, 400); const want = drag ? 24 : 38; rows = Math.max(2, Math.min(T.h, Math.round(rows * Math.max(.4, Math.min(1.7, want / ms))))); }
    const N = drag ? 4 : Q[o.q][2], done = T.step(rows); last = now; if (done) { const n = T.n; if (n >= nextShow || n >= N) { T.show(true, info.key, info.warm); if (!shown) { shown = true; cv.style.visibility = ''; } nextShow = n < 16 ? n * 2 : n + 16; }
      const per = spent / n, left = per * (N - n) / 1000; if (n === 1 && !drag && cut > .5 && per * N > 300000) { cut *= .7; fit(...dims()); restart(); say('This machine is a little slow, so the picture was made smaller.'); return; }
      if (!drag) { $('rdBar').style.width = Math.min(100, n / N * 100) + '%'; say(n >= N ? 'Done. The picture is sharp.' : n < 3 ? 'Sharpening…' : left < 60 ? `Sharpening ${Math.round(n / N * 100)}%, about ${Math.max(1, Math.round(left))} s left` : `Sharpening ${Math.round(n / N * 100)}%, about ${Math.round(left / 60)} min left`); } if (n >= N && !drag) { run = false; $('rdBar').style.width = '100%'; } }
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch (e) { console.warn(e); fail('The graphics card of this machine cannot run it. Walk in 3D still works.'); } }
function touch(size) { stale = true; if (size) cut = 1; if (bad) return; if (on) { hold = false; pauseT(); clearTimeout(touch.t); touch.t = setTimeout(() => { if (active()) start(); }, 120); } }
const pauseT = () => { $('rdHold').textContent = hold ? 'Go on' : 'Pause'; $('rdHold').setAttribute('aria-pressed', String(hold)); };

/* mode switch */
function mode(v) { on = v; $('v3Mode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'photo') === v))); $('v3Live').hidden = v; box.hidden = !v; $('v3Side').hidden = v; $('rdSide').hidden = !v; if (v) side(); if (v) { if (stale) start(); else kick(); } else if (window.Kit3D) window.Kit3D.open(); }
$('v3Mode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mode(b.dataset.v === 'photo'); });
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) { last = performance.now(); kick(); } }).observe(stage); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
document.querySelector('nav.tabs').addEventListener('click', () => setTimeout(() => { if (active()) { if (stale) start(); else kick(); } }, 60));
let was = ''; const same = () => { const { name, quote, done, pt, tier, mn, ls, kept, ...z } = G.r; return JSON.stringify([z, o.lit === 'now' ? G.kit.C.t : 0]); }; G.on(() => { const k = same(); side(); if (k === was) return; was = k; touch(); });

/* look around */
const turn = (dx, dy) => { const c = cam || { ...base, eye: [...base.eye], to: [...base.to] }, d = c.to.map((v, i) => v - c.eye[i]), r = Math.hypot(...d); let a = Math.atan2(d[0], -d[2]) - dx, b = Math.asin(d[1] / r) + dy; b = Math.max(-1.3, Math.min(1.3, b)); c.to = [c.eye[0] + Math.sin(a) * Math.cos(b) * r, c.eye[1] + Math.sin(b) * r, c.eye[2] - Math.cos(a) * Math.cos(b) * r]; cam = c; aim(); };
stage.addEventListener('pointerdown', e => { if (e.target.closest('button') || !info || bad) return; if (cmp >= 0) { drag = { cut: 1 }; stage.setPointerCapture(e.pointerId); return move(e); } if (o.view === 'top') return; drag = { x: e.clientX, y: e.clientY, go: 0, t: e.pointerType }; stage.setPointerCapture(e.pointerId); });
function move(e) { if (!drag) return; const r = stage.getBoundingClientRect(); if (drag.cut) { split = Math.max(.03, Math.min(.97, (e.clientX - r.left) / r.width)); return slide(); } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.go) { if (Math.hypot(dx, dy) < 5) return; drag.go = 1; hold = false; pauseT(); fit(r.width * .5, r.height * .5); restart(); run = true; kick(); } drag.x = e.clientX; drag.y = e.clientY; const k = 1.6 / r.height; turn(dx * k, drag.t === 'mouse' ? dy * k : 0); restart(); }
stage.addEventListener('pointermove', move); const end = () => { const d = drag; drag = null; if (d && d.go) { fit(...dims()); restart(); run = true; kick(); } }; stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [.09, 0], ArrowRight: [-.09, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (!k || !info || o.view === 'top') return; e.preventDefault(); turn(...k); restart(); run = true; kick(); });
$('rdLens').addEventListener('input', e => { lens = +e.target.value; if (!info || bad) return; aim(); restart(); run = true; hold = false; pauseT(); kick(); });

/* keep, compare, save */
const pic = () => cv.toDataURL('image/jpeg', .95);
function strip() { $('rdShots').hidden = !shots.length; $('rdShots').innerHTML = shots.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${cmp === i}"><img src="${s.u}" alt=""><span>${s.t}</span></button>`).join('') + (cmp >= 0 ? '<button type="button" class="btn" data-i="-1">Stop comparing</button>' : ''); }
function slide() { stage.style.setProperty('--x', split * 100 + '%'); }
function compare(i) { cmp = i; $('rdCut').hidden = i < 0; if (i >= 0) { $('rdOld').src = shots[i].u; slide(); } strip(); }
const wait = () => { if (info && shown && !bad) return false; say('Wait until the picture appears, then tap again.'); return true; };
$('rdKeep').addEventListener('click', () => { if (wait()) return; shots.unshift({ u: pic(), t: `<span>${STY[G.r.sty][0]}</span>` }); shots = shots.slice(0, 6); compare(-1); say('Kept. Change the style, then tap the small picture to compare before and after.'); });
$('rdShots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) compare(+b.dataset.i === cmp ? -1 : +b.dataset.i); });
$('rdHold').addEventListener('click', () => { hold = !hold; pauseT(); if (!hold) { last = performance.now(); kick(); } else say('Paused'); });
$('rdSave').addEventListener('click', () => { if (wait()) return; const a = document.createElement('a'); a.href = pic(); a.download = `kitchen-${o.view}-${o.lit}.jpg`; document.body.appendChild(a); a.click(); a.remove(); });
/* style, lamps, doors beside the picture, with the price of each change */
let base0 = null; const sel = (k, L, v) => `<select class="sel2" data-s="${k}">${L.map(q => `<option value="${q[0]}"${q[0] === v ? ' selected' : ''}>${q[1]}</option>`).join('')}</select>`;
function side() { if (!on) return; const r = G.r, m = G.money(r); if (!base0 || base0.id !== r.id) base0 = { id: r.id, m }; G.kit.put('rdSty', Object.entries(STY).map(([k, s]) => `<button type="button" data-k="${k}" aria-pressed="${k === r.sty}"><span aria-hidden="true">${[s[4][0], FIN[k].alt || s[5][0], s[6], s[7]].map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${s[0]}</b><small>${nf(G.money(G.dress({ ...r }, k)) / 1e6)} M</small></button>`).join(''));
  G.kit.put('rdOpt', `<label>Wall cupboards${sel('wu', [['door', 'Hinged doors'], ['mix', 'Doors, lit glass at the ends'], ['glass', 'Glass, lit inside'], ['lift', 'Lift-up'], ['open', 'Open shelf']], r.wu || 'door')}</label><label>Hood${sel('hd', [['wall', 'Wall hood'], ['slant', 'Slanted glass'], ['hide', 'Hidden'], ['down', 'Inside the hob']], r.hd || 'wall')}</label><label>Hob${sel('hob', [['ind', 'Induction'], ['gas', 'Gas']], r.s.hob)}</label>` + [['glass', 'Light inside the glass cupboards', r.li.glass], ['toe', 'Light line under the plinth', r.li.toe], ['lamp', 'Light under the wall cupboards', r.sm.lamp], ['pend', 'Lamp over the table', r.li.pend], ['oven', 'Oven under the hob', r.dv.oven]].map(q => `<label class="tog"><input type="checkbox" data-c="${q[0]}"${q[2] ? ' checked' : ''}> ${q[1]}</label>`).join(''));
  const d = (m - base0.m) / 1e6; G.kit.put('rdCost', `<b>${nf(m / 1e6, 1)}</b> <span>million VND, contingency included</span>${Math.abs(d) >= .05 ? `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${nf(Math.abs(d), 1)} M</em>` : ''}`); }
$('rdSty').addEventListener('click', e => { const b = e.target.closest('button'); if (b) G.edit(r => G.dress(r, b.dataset.k)); });
$('rdOpt').addEventListener('change', e => { const { s: k, c } = e.target.dataset, v = e.target.value, y = e.target.checked; G.edit(r => { if (k === 'hob') { r.s.hob = v; if (v === 'ind') r.dv.ind = 1; if (v === 'gas' && r.hd === 'down') r.hd = 'wall'; } else if (k) { r[k] = v; if (k === 'hd') r.dv.hood = 1; if (k === 'wu' && (v === 'glass' || v === 'mix')) r.li.glass = 1; if (v === 'down') { r.s.hob = 'ind'; r.dv.ind = 1; } } else if (c === 'lamp' || c === 'oven') { const q = c === 'lamp' ? r.sm : r.dv; if (y) q[c] = 1; else delete q[c]; } else if (y) { r.li[c] = 1; if (c === 'glass' && !/glass|mix/.test(r.wu)) r.wu = 'mix'; } else delete r.li[c]; }); });
$('rdMore').addEventListener('click', () => window.KitPage.show('cost'));
const go = () => { window.KitPage.show('view3d'); mode(true); setTimeout(() => $('v3Mode').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }), 250); }; document.querySelectorAll('[data-render]').forEach(b => b.addEventListener('click', go));
window.KitRender = { get on() { return on; }, touch, go, dbg: () => ({ n: T && T.n, w: T && T.w, h: T && T.h, tris: T && T.tris, run, bad, ex: T && T.ex, spent, rows }) };
})();
