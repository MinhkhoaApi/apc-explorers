/* Thẻ phối cảnh, chế độ "Render ảnh": ảnh dò tia của căn phòng đang sửa, tính ngay trên máy người xem và nét dần lên */
(() => {
'use strict';
const $ = id => document.getElementById(id), MD = window.BedModel, TR = window.BedTracer, LV = window.BedLive, LK = window.BedLook, B = window.BedSmart, box = $('rd'); if (!box || !MD || !TR) return;
const stage = $('rdStage'), cv = $('rdCv'), small = Math.min(screen.width, screen.height) < 600, still = matchMedia('(prefers-reduced-motion:reduce)');
const Q = small ? { fast: ['Nhanh', 640, 60], fine: ['Đẹp', 960, 180], print: ['Rất nét', 1280, 320] } : { fast: ['Nhanh', 960, 70], fine: ['Đẹp', 1280, 220], print: ['Rất nét', 1920, 420] }, SH = { wide: ['Ngang 16:9', 16 / 9], sq: ['Vuông', 1], tall: ['Dọc 9:16', 9 / 16] };
const o = { view: 'hero', lit: 'soft', q: 'fine', shape: small ? 'sq' : 'wide' }; let T = null, on = false, stale = true, run = false, hold = false, seen = true, cam = null, base = null, rows = 8, fence = null, t0 = 0, spent = 0, last = 0, cut = 1, info = null, shots = [], cmp = -1, split = .5, drag = null, nextShow = 1, loop = 0, shown = false, bad = false, lens = null;
const seg = (id, L, k) => { $(id).innerHTML = Object.keys(L).map(q => `<button type="button" class="btn" data-v="${q}" aria-pressed="${o[k] === q}">${Array.isArray(L[q]) ? L[q][0] : L[q]}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; o[k] = b.dataset.v; if (k === 'view' || (k === 'shape' && o.view === 'top')) { cam = null; lens = null; } mark(); touch(k === 'q' || k === 'shape'); }; };
const mark = () => { for (const [id, k] of [['rdView', 'view'], ['rdLit', 'lit'], ['rdQ', 'q'], ['rdShape', 'shape']]) $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === o[k]))); };
seg('rdView', { ...MD.VIEWS, cur: 'Như ô Xem 3D' }, 'view'); seg('rdLit', MD.LIGHTS, 'lit'); seg('rdQ', Q, 'q'); seg('rdShape', SH, 'shape');
const say = t => { $('rdSay').textContent = t; }, fail = t => { bad = true; run = false; $('rdFail').hidden = false; $('rdFail').querySelector('span').textContent = t; say(''); };
const dims = () => { const L = Q[o.q][1] * cut, a = SH[o.shape][1]; return a >= 1 ? [L, L / a] : [L * a, L]; };

function start() { // read the room again and begin a new picture
  if (!LV.M) return; stale = false; if (!T) { try { T = new TR.Tracer(cv); T.onlost = () => fail('Card đồ họa vừa bị ngắt. Mở lại trang rồi thử với chất lượng Nhanh.'); } catch (e) { return fail('Trình duyệt này chưa hỗ trợ render. Dùng Chrome, Edge hoặc Safari bản mới, hoặc xem ở ô Xem 3D.'); } }
  stage.style.aspectRatio = String(SH[o.shape][1]); stage.classList.toggle('tall', o.shape === 'tall'); run = true; info = null; $('rdBar').style.width = '0%'; say('Đang dựng phòng của bạn…'); kick(); }
function load() { const v = o.view === 'cur' && window.Bed3D && window.Bed3D.view ? window.Bed3D.view() : null, m = MD.build({ view: o.view === 'cur' && !v ? 'hero' : o.view, lit: o.lit, cam: v, aspect: SH[o.shape][1] }); info = m; base = m.cam; fit(...dims()); T.scene(m.mesh, m.mats, m.lights); T.sky(m.sky); aim(); restart(); const R = LV.room.R, S = Object.values(LK.SETS).find(s => Object.keys(s[2]).every(k => s[2][k] === LK.get()[k])); $('rdRoom').textContent = `${(R.W).toLocaleString('en-US')} × ${(R.D).toLocaleString('en-US')} mm · ${S ? S[0] : 'Phối riêng'} · ${MD.LIGHTS[o.lit]}${o.lit === 'now' ? ' ' + B.hm(LV.t) : ''}`; }
/* a new size empties the canvas, so the last picture stays behind it until the first pass is ready */
function fit(w, h) { if (T.w === Math.round(w) && T.h === Math.round(h)) return; if (shown) stage.style.backgroundImage = `url(${cv.toDataURL('image/jpeg', .8)})`; shown = false; cv.style.visibility = 'hidden'; T.size(w, h); }
function restart() { spent = 0; nextShow = 1; t0 = 0; fence = null; T.reset(); }
function aim() { const c = cam || base; if (lens == null) $('rdLens').value = Math.round(c.fov); const fov = lens || c.fov, a = SH[o.shape][1]; T.camera(c.eye, c.to, a >= 1.5 || o.view === 'top' ? fov : a >= 1 ? Math.min(78, fov * 1.22) : Math.min(84, fov * 1.42), c.near); }
const active = () => on && seen && !document.hidden && $('view3d').classList.contains('on');
function kick() { if (!loop) loop = requestAnimationFrame(tick); }
function tick(now) { loop = 0; if (bad || !run || hold || !active()) return; kick(); const gl = T.gl;
  try { if (!T.ready()) { say('Đang chuẩn bị card đồ họa, chỉ lần đầu…'); return; } if (stale) return start(); if (!info) { load(); return; }
    if (fence) { const s = gl.clientWaitSync(fence, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(fence); fence = null; const ms = Math.max(1, now - last); spent += Math.min(ms, 400); const want = drag ? 24 : 38; rows = Math.max(2, Math.min(T.h, Math.round(rows * Math.max(.4, Math.min(1.7, want / ms))))); }
    const N = drag ? 4 : Q[o.q][2], done = T.step(rows); last = now; if (done) { const n = T.n; if (n >= nextShow || n >= N) { T.show(true, info.key, info.warm); if (!shown) { shown = true; cv.style.visibility = ''; } nextShow = n < 16 ? n * 2 : n + 16; }
      const per = spent / n, left = per * (N - n) / 1000; if (n === 1 && !drag && cut > .5 && per * N > 300000) { cut *= .7; fit(...dims()); restart(); say('Máy hơi chậm nên ảnh được thu nhỏ lại.'); return; }
      if (!drag) { $('rdBar').style.width = Math.min(100, n / N * 100) + '%'; say(n >= N ? 'Xong. Ảnh đã nét.' : `Đang làm nét ${Math.round(n / N * 100)}%${n > 2 ? ', còn khoảng ' + (left < 60 ? Math.max(1, Math.round(left)) + ' giây' : Math.round(left / 60) + ' phút') : ''}`); } if (n >= N && !drag) { run = false; $('rdBar').style.width = '100%'; } }
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } catch (e) { console.warn(e); fail('Card đồ họa của máy này không chạy được bộ render. Phần Xem 3D vẫn dùng bình thường.'); } }
function touch(size) { stale = true; if (size) cut = 1; if (bad) return; if (on) { hold = false; pauseT(); clearTimeout(touch.t); touch.t = setTimeout(() => { if (active()) start(); }, 120); } }
const pauseT = () => { $('rdHold').textContent = hold ? 'Chạy tiếp' : 'Tạm dừng'; $('rdHold').setAttribute('aria-pressed', String(hold)); };

/* mode switch */
function mode(v) { on = v; $('v3Mode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'photo') === v))); $('v3Live').hidden = v; box.hidden = !v; $('v3Only').hidden = v; $('autoCutaway').closest('label').style.display = v ? 'none' : ''; if (v) { if (stale) start(); else kick(); } else if (window.Bed3D) window.Bed3D.open(); }
$('v3Mode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mode(b.dataset.v === 'photo'); });
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) { last = performance.now(); kick(); } }).observe(stage); document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
document.querySelector('nav.tabs').addEventListener('click', () => setTimeout(() => { if (active()) { if (stale) start(); else kick(); } }, 60));
LV.on(w => { if (w === 'show') return; if (w === 'time') { if (o.lit === 'now' && !LV.playing) touch(); return; } touch(); });

/* look around */
const turn = (dx, dy) => { const c = cam || { ...base, eye: [...base.eye], to: [...base.to] }, d = c.to.map((v, i) => v - c.eye[i]), r = Math.hypot(...d); let a = Math.atan2(d[0], -d[2]) - dx, b = Math.asin(d[1] / r) + dy; b = Math.max(-1.3, Math.min(1.3, b)); c.to = [c.eye[0] + Math.sin(a) * Math.cos(b) * r, c.eye[1] + Math.sin(b) * r, c.eye[2] - Math.cos(a) * Math.cos(b) * r]; cam = c; aim(); };
stage.addEventListener('pointerdown', e => { if (e.target.closest('button') || !info || bad) return; if (cmp >= 0) { drag = { cut: 1 }; stage.setPointerCapture(e.pointerId); return move(e); } if (o.view === 'top') return; drag = { x: e.clientX, y: e.clientY, go: 0, t: e.pointerType }; stage.setPointerCapture(e.pointerId); });
function move(e) { if (!drag) return; const r = stage.getBoundingClientRect(); if (drag.cut) { split = Math.max(.03, Math.min(.97, (e.clientX - r.left) / r.width)); return slide(); } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.go) { if (Math.hypot(dx, dy) < 5) return; drag.go = 1; hold = false; pauseT(); fit(r.width * .5, r.height * .5); restart(); run = true; kick(); } drag.x = e.clientX; drag.y = e.clientY; const k = 1.6 / r.height; turn(dx * k, drag.t === 'mouse' ? dy * k : 0); restart(); }
stage.addEventListener('pointermove', move); const end = () => { const d = drag; drag = null; if (d && d.go) { fit(...dims()); restart(); run = true; kick(); } }; stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [.09, 0], ArrowRight: [-.09, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (!k || !info || o.view === 'top') return; e.preventDefault(); turn(...k); restart(); run = true; kick(); });
$('rdLens').addEventListener('input', e => { lens = +e.target.value; if (!info || bad) return; aim(); restart(); run = true; hold = false; pauseT(); kick(); });

/* keep, compare, save */
const pic = () => cv.toDataURL('image/jpeg', .95);
function strip() { $('rdShots').hidden = !shots.length; $('rdShots').innerHTML = shots.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${cmp === i}"><img src="${s.u}" alt=""><span>${s.t}</span></button>`).join('') + (cmp >= 0 ? '<button type="button" class="btn" data-i="-1">Thôi so sánh</button>' : ''); }
function slide() { stage.style.setProperty('--x', split * 100 + '%'); }
function compare(i) { cmp = i; $('rdCut').hidden = i < 0; if (i >= 0) { $('rdOld').src = shots[i].u; slide(); } strip(); }
const wait = () => { if (info && shown && !bad) return false; say('Chờ ảnh hiện lên rồi bấm lại.'); return true; };
$('rdKeep').addEventListener('click', () => { if (wait()) return; shots.unshift({ u: pic(), t: $('rdRoom').textContent.split(' · ').slice(1).join(' · ') }); shots = shots.slice(0, 6); compare(-1); say('Đã giữ ảnh. Đổi vật liệu rồi bấm ảnh nhỏ để so trước và sau.'); });
$('rdShots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) compare(+b.dataset.i === cmp ? -1 : +b.dataset.i); });
$('rdHold').addEventListener('click', () => { hold = !hold; pauseT(); if (!hold) { last = performance.now(); kick(); } else say('Đang tạm dừng'); });
$('rdSave').addEventListener('click', () => { if (wait()) return; const a = document.createElement('a'); a.href = pic(); a.download = `render-phong-ngu-${o.view}-${o.lit}.jpg`; document.body.appendChild(a); a.click(); a.remove(); });
$('rdMore').addEventListener('click', () => window.BedroomPage.show('aiconcept'));
const go = () => { window.BedroomPage.show('view3d'); mode(true); setTimeout(() => $('v3Mode').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }), 250); }; document.querySelectorAll('[data-render]').forEach(b => b.addEventListener('click', go));
window.BedRender = { get on() { return on; }, touch, go, dbg: () => ({ n: T && T.n, w: T && T.w, h: T && T.h, tris: T && T.tris, run, bad, ex: T && T.ex, spent, rows }) };
})();
