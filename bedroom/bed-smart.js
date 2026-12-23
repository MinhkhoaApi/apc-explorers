/* Smart bedroom model: sun, lamps, sensors, air and a 24-hour routine for the room of bed-planner.js.
   No drawing here. Millimetres; the window wall is on top (y = 0). Used by bed-2d.js and bed-3d.js. */
(function (root) {
'use strict';
const E = root.BedEngine, { AX, toW } = E, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rad = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n;
const CITY = { hcm: ['TP. Hồ Chí Minh', 10.78, 106.70], dn: ['Đà Nẵng', 16.05, 108.20], hn: ['Hà Nội', 21.03, 105.85] };
const FACE = { 0: 'Bắc', 45: 'Đông Bắc', 90: 'Đông', 135: 'Đông Nam', 180: 'Nam', 225: 'Tây Nam', 270: 'Tây', 315: 'Tây Bắc' };
const DAY = { 80: ['Xuân phân', '21/3'], 172: ['Hạ chí', '21/6'], 266: ['Thu phân', '23/9'], 355: ['Đông chí', '21/12'] };
const SILL = 700, HEAD = 2300, H = 2700;

/* ---------- sun: NOAA low-accuracy formulas, clock time UTC+7 ---------- */
function sun(lat, lon, day, min) {
  const g = 2 * Math.PI / 365 * (day - 1 + (min / 60 - 12) / 24), eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const d = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = ((min + eq + 4 * lon - 420) / 4 - 180) * rad, L = lat * rad, s = Math.sin(L) * Math.sin(d) + Math.cos(L) * Math.cos(d) * Math.cos(ha), alt = Math.asin(clamp(s, -1, 1));
  const az = Math.atan2(-Math.sin(ha) * Math.cos(d), Math.sin(d) * Math.cos(L) - Math.cos(d) * Math.sin(L) * Math.cos(ha)); return { alt: alt / rad, az: mod(az / rad, 360) };
}
/* sunlight through the window on a level plane z; null when the sun is not on this wall */
function patch(R, cfg, s, z = 0) {
  if (s.alt < 2) return null; const rel = (s.az + 180 - cfg.face) * rad, dx = Math.sin(rel), dy = -Math.cos(rel); if (dy < .06) return null;
  const cot = 1 / Math.tan(s.alt * rad), top = HEAD - Math.max(0, (cfg.shade || 0) - 0) * Math.tan(s.alt * rad) / dy, lo = Math.max(SILL, z); if (top - lo < 20) return null;
  const a = R.win.c - R.win.w / 2, b = R.win.c + R.win.w / 2, off = 200, at = (x, h) => { const k = (h - z) * cot; return [x + dx * k, dy * k - off]; };
  let P = [at(a, lo), at(b, lo), at(b, top), at(a, top)]; const cut = (P, f, m) => { const O = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = f(p), v = f(q); if (u >= 0) O.push(p); if (u * v < 0) O.push(m(p, q, u / (u - v))); }); return O; }, mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (const f of [p => p[0], p => R.W - p[0], p => p[1], p => R.D - p[1]]) { P = cut(P, f, mix); if (P.length < 3) return null; } return P;
}
/* the sheet of light seen from above, floor and walls together */
function beam(R, cfg, s) { const P = s.alt < 2 ? null : [(s.az + 180 - cfg.face) * rad].map(r => [Math.sin(r), -Math.cos(r)])[0]; if (!P || P[1] < .06) return null; const top = HEAD - (cfg.shade || 0) * Math.tan(s.alt * rad) / P[1]; if (top < SILL + 20) return null; const k = Math.min(9000, top / Math.tan(s.alt * rad)), a = R.win.c - R.win.w / 2, b = R.win.c + R.win.w / 2; return [[a, 0], [b, 0], [b + P[0] * k, P[1] * k], [a + P[0] * k, P[1] * k]]; }
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

/* ---------- the room in points ---------- */
function spots(R, items) {
  const b = items[0]; if (!b) return null; const two = b.w >= 1350, at = (x, y) => toW(b.o, b.a, x, y), f = t => items.find(i => i.t === t), front = (i, d) => i && toW(i.o, i.a, i.w / 2, i.d + d);
  const o = { two, bed: b, pil: two ? [at(b.w * .25, 300), at(b.w * .75, 300)] : [at(b.w / 2, 300)], body: two ? [at(b.w * .25, 1150), at(b.w * .75, 1150)] : [at(b.w / 2, 1150)], side: two ? [at(-300, 1000), at(b.w + 300, 1000)] : [at(b.sides & 1 ? -300 : b.w + 300, 1000)], foot: at(b.w / 2, b.d + (b.bench ? 760 : 300)), desk: front(f('desk'), 260), arm: f('arm') && [f('arm').cx, f('arm').cy], cot: f('cot') && [f('cot').cx, f('cot').cy], tv: f('tv'), ward: front(f('wardrobe'), 450), door: R.door.in, out: R.suite ? R.suite.in : R.door.in };
  return o;
}
const tallOnes = items => items.filter(i => /^(wardrobe|wardrobe2|books)$/.test(i.t));
/* no tall cupboard between two points */
function clear(items, p, q) { const T = tallOnes(items); if (!T.length) return true; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 50); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, y = p[1] + (q[1] - p[1]) * i / n; for (const t of T) for (const b of t.blk) if (x > b.x0 + 5 && x < b.x1 - 5 && y > b.y0 + 5 && y < b.y1 - 5) return false; } return true; }

/* ---------- devices: rules put each one where it works; the user may drag it ---------- */
const KIT = {
  hub: ['Bộ điều khiển trung tâm', 'Đặt trên bàn hoặc kệ', 'Nguồn 5 V', 'core'], scene: ['Công tắc cảnh cạnh cửa', 'Âm tường, cao 1,100–1,200', 'Hộp âm, có dây trung tính', 'core'], bedsw: ['Công tắc đầu giường', 'Âm tường, cao 700–800', 'Hộp âm, có dây trung tính', 'core'],
  pres: ['Cảm biến hiện diện', 'Góc tường, cao 2,000–2,700', 'Nguồn 5 V, chờ dây', 'core'], night: ['Đèn dẫn đường đêm', 'Dưới gầm giường và chân tường', 'LED 24 V, bộ nguồn 30 W', 'core'], curt: ['Rèm tự động', 'Ray trần, đầu cửa sổ', 'Ổ cắm trên trần', 'plus'],
  air: ['Cảm biến CO₂, nhiệt, ẩm', 'Trên tường, cao 1,200–1,500', 'Nguồn 5 V', 'plus'], fresh: ['Quạt cấp khí tươi', 'Tường ngoài, trên cao', 'Ổ cắm riêng, có lọc bụi', 'plus'], ac: ['Điều hòa nối mạng', 'Trên tường, cao 2,300', 'Mạch riêng', 'core'],
  smoke: ['Báo khói', 'Giữa trần', 'Pin 10 năm hoặc nguồn', 'core'], win: ['Cảm biến cửa sổ', 'Trên khung cửa', 'Pin', 'plus'], sos: ['Nút gọi trợ giúp', 'Cạnh gối, cao 700', 'Pin', 'care']
};
function place(R, items, sp) {
  const D = {}, b = sp.bed, tall = tallOnes(items), W = R.W, L = R.D, bw = b.w, at = (x, y) => toW(b.o, b.a, x, y), put = (k, x, y, e = {}) => { D[k] = { x: Math.round(x), y: Math.round(y), ...e }; }, d = R.door, blocked = (x, y, m = 40) => tall.some(t => t.blk.some(q => x > q.x0 - m && x < q.x1 + m && y > q.y0 - m && y < q.y1 + m));
  const e = d.c + (d.hinge < 0 ? 560 : -560); d.wall === 'bottom' ? put('scene', e, L - 60) : d.wall === 'left' ? put('scene', 60, e) : put('scene', W - 60, e);
  const iw = p => [clamp(p[0], 60, W - 60), clamp(p[1], 60, L - 60)], s = sp.two ? [iw(at(-120, 80)), iw(at(bw + 120, 80))] : [iw(at(b.sides & 1 ? -120 : bw + 120, 80))]; s.forEach((p, i) => put('bedsw' + (i || ''), ...p));
  // cooling: a side or foot wall, never aimed at the pillow
  let best = null; const head = at(bw / 2, 250), foot = at(bw / 2, 1700); for (const a of [90, 180, 270]) { const len = a % 180 ? L : W; if (R.suite && a === 90) continue; for (let t = 550; t <= len - 550; t += 50) { const p = a === 90 ? [W - 110, t] : a === 270 ? [110, t] : [t, L - 110], c = { x: p[0], y: p[1], a }; const q = draft(c, sp) * 6 + Math.hypot(foot[0] - p[0], foot[1] - p[1]) + (blocked(p[0], p[1], 350) ? 3000 : 0) + (Math.min(...sp.pil.map(k => Math.hypot(k[0] - p[0], k[1] - p[1]))) < 1100 ? 1800 : 0) + (Math.hypot(p[0] - d.at[0], p[1] - d.at[1]) < 900 ? 700 : 0); if (!best || q < best.q) best = { q, ...c }; } } put('ac', best.x, best.y, { a: best.a });
  // presence: a corner that looks at every pillow, not into the cooling, not behind a cupboard
  best = null; for (const [x, y] of [[90, 90], [W - 90, 90], [90, L - 90], [W - 90, L - 90], [W / 2, 60], [W / 2, L - 60], [60, L / 2], [W - 60, L / 2]]) { const t = { x, y }; const r = seen(t, items, sp), q = r.far + (r.ok ? 0 : 6000) + (blocked(x, y) ? 5000 : 0) + (Math.hypot(x - D.ac.x, y - D.ac.y) < 1000 ? 2500 : 0) + (Math.min(...sp.pil.map(p => Math.hypot(p[0] - x, p[1] - y))) < 700 ? 1500 : 0) + (x === W / 2 && y < 100 ? 900 : 0); if (!best || q < best.q) best = { q, ...t }; } put('pres', best.x, best.y);
  const u = sp.side.map(p => iw(p)); u.forEach((p, i) => put('night' + (i || ''), ...p));  
  const rx = R.win.c + R.win.w / 2 + 160; put('curt', clamp(rx, 100, W - 100), 60); put('win', R.win.c - R.win.w / 2 + 80, 20);
  const lx = R.win.c - R.win.w / 2 - 250; put('fresh', lx > 180 ? lx / 2 + 60 : clamp(rx + 200, 150, W - 150), 60);
  best = null; for (const a of [0, 90, 180, 270]) { const len = a % 180 ? L : W; for (let t = 200; t < len - 150; t += 100) { const p = a === 0 ? [t, 50] : a === 90 ? [W - 50, t] : a === 180 ? [t, L - 50] : [50, t], c = airOk({ x: p[0], y: p[1] }, R, D), q = Math.min(1500, c) * -1 + (blocked(...p) ? 5000 : 0) + Math.min(...sp.pil.map(k => Math.hypot(k[0] - p[0], k[1] - p[1]))) * .25; if (!best || q < best.q) best = { q, p }; } } put('air', ...best.p);
  const k = items.find(i => i.t === 'desk') || items.find(i => i.t === 'tv') || items.find(i => i.t === 'dresser'); k ? put('hub', ...toW(k.o, k.a, k.w * .82, Math.min(k.d * .6, 280))) : put('hub', ...iw(at(-220, 200)));
  put('smoke', W / 2, L / 2); put('sos', ...iw(at(sp.two ? bw + 200 : (b.sides & 1 ? -200 : bw + 200), 420)));
  return D;
}
/* how directly the cooling blows on a pillow: 0 none, 1000 straight on */
function draft(ac, sp) { const n = AX[ac.a]; let m = 0; for (const p of sp.pil) { const v = [p[0] - ac.x, p[1] - ac.y], f = v[0] * n[2] + v[1] * n[3], s = Math.abs(v[0] * n[0] + v[1] * n[1]); if (f > 0) m = Math.max(m, clamp(1 - (s - 350) / (350 + f * .18), 0, 1) * 1000); } return Math.round(m); }
const n3 = v => (Math.round(v / 10) * 10).toLocaleString('en-US');
const airOk = (p, R, D) => Math.min(Math.hypot(p.x - R.win.c, p.y) - R.win.w / 2, Math.hypot(p.x - R.door.at[0], p.y - R.door.at[1]) - 200, D.ac ? Math.hypot(p.x - D.ac.x, p.y - D.ac.y) - 200 : 9e3, D.fresh ? Math.hypot(p.x - D.fresh.x, p.y - D.fresh.y) : 9e3);
/* presence radar: 120 degrees aimed at the bed, sleeping body within 3 m */
function seen(t, items, sp) { const c = sp.body.reduce((s, p) => [s[0] + p[0] / sp.body.length, s[1] + p[1] / sp.body.length], [0, 0]), dir = Math.atan2(c[1] - t.y, c[0] - t.x); let far = 0, ok = true, hid = false; for (const p of sp.body) { const d = Math.hypot(p[0] - t.x, p[1] - t.y); far = Math.max(far, d); if (d > 3000) ok = false; if (!clear(items, [t.x, t.y], p)) { ok = false; hid = true; } } return { ok, far: Math.round(far), hid, dir }; }

/* ---------- lamps ---------- */
function lamps(R, items, sp, D) {
  const L = [], n = R.W * R.D > 16e6 ? 3 : 2, m = R.D > 3300 ? 3 : 2; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) L.push({ g: 'main', x: R.W * (i + .5) / n, y: R.D * (j + .5) / m, z: 2600, lm: 420 }); const b = sp.bed;
  L.push({ g: 'cove', x: R.W / 2, y: R.D / 2, z: 2600, lm: 2200, soft: 1 }); (sp.two ? [-250, b.w + 250] : [b.sides & 1 ? -250 : b.w + 250]).forEach((x, i) => { const p = toW(b.o, b.a, x, 220); L.push({ g: 'read', n: i, x: clamp(p[0], 80, R.W - 80), y: clamp(p[1], 80, R.D - 80), z: 1300, lm: 350 }); });
  for (const k of ['night', 'night1']) if (D[k]) L.push({ g: 'night', x: D[k].x, y: D[k].y, z: 200, lm: 40 }); if (sp.ward) { const w = items.find(i => i.t === 'wardrobe'), p = toW(w.o, w.a, w.w / 2, w.d + 60); L.push({ g: 'ward', x: p[0], y: p[1], z: 2000, lm: 300 }); } return L;
}
/* level light on a horizontal plane z: lambert sources plus one evenly spread bounce */
function lux(L, on, R, x, y, z = 0) { let e = 0, all = 0; for (const l of L) { const k = on[l.g] || 0; if (!k) continue; const f = l.lm * k / 100; if (l.g === 'night') { const r = Math.max(.35, Math.hypot(x - l.x, y - l.y) / 1000); if (z < 300) e += f / Math.PI * .2 / (r * r * r); all += f * .3; continue; } all += f * (l.soft ? 1 : .25); if (l.soft) continue; const h = Math.max(120, l.z - z) / 1000, r2 = ((x - l.x) ** 2 + (y - l.y) ** 2) / 1e6 + h * h; e += f / Math.PI * h * h / (r2 * r2); } const A = 2 * R.area + 2 * (R.W + R.D) * H / 1e6; return e + all * .5 / A / .5; }
const DER = k => k <= 2000 ? .25 : k <= 2300 ? .35 : k <= 2700 ? .45 : k <= 3000 ? .5 : k <= 4000 ? .66 : .8;   // melanopic share of common white LEDs, rounded
/* daylight: average daylight factor (BRE formula) under a simple sky */
const dayLux = (R, alt, curtain) => { const out = alt <= 0 ? 0 : 18000 * Math.pow(Math.sin(alt * rad), .8), A = 2 * R.area + 2 * (R.W + R.D) * H / 1e6; return out * (.7 * (R.win.w * (HEAD - SILL) / 1e6) * 65 / (A * .75)) / 100 * (.02 + .98 * curtain / 100); };

/* ---------- the day of the people ---------- */
const hm = m => { m = mod(Math.round(m), 1440); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function routine(who, cfg, sp) { // blocks from one wake-up to the next, minutes after midnight
  const w = cfg.wake, s = cfg.sleep, B = [], add = (at, len, id) => B.push({ at: mod(at, 1440), len, id }), span = mod(s - w, 1440), home = clamp(1080 - w, 300, span - 180);
  add(w - 30, 30, 'dawn'); add(w, 50, 'wake');
  if (who === 'elder' || who === 'baby') { add(w + 50, 190, 'morn'); add(w + 240, 180, 'away'); add(w + 420, 90, 'nap'); add(w + 510, home - 510 > 0 ? home - 510 : 0, 'morn'); } else add(w + 50, home - 50, 'away');
  add(w + home, span - home - 90, 'home'); add(s - 90, 60, 'calm'); add(s - 30, 30, 'wind'); const n = mod(w - 30 - s, 1440), t = Math.min(n - 60, 210); add(s, t, 'sleep'); add(s + t, 15, 'up'); add(s + t + 15, n - t - 15, 'sleep2'); return B.filter(b => b.len > 0);
}
const SCENE = {
  dawn: ['Bình minh', 'Còn 30 phút tới giờ dậy', 'Đèn sáng dần, rèm hé từ từ'], wake: ['Thức dậy', 'Cảm biến thấy người rời giường', 'Mở rèm, tắt điều hòa, tăng khí tươi'], morn: ['Ban ngày', 'Có người trong phòng', 'Dùng sáng trời, đèn tắt'],
  away: ['Vắng nhà', 'Không có người quá 10 phút', 'Tắt đèn và điều hòa, khép rèm khi nắng chiếu vào'], nap: ['Ngủ trưa', 'Có người nằm trên giường ban ngày', 'Khép rèm, điều hòa 27 °C'], home: ['Về phòng', 'Cửa mở sau 17 giờ', 'Đèn trần 3000K, điều hòa 26 °C'],
  calm: ['Thư giãn', 'Còn 90 phút tới giờ ngủ', 'Tắt đèn trần, chỉ còn đèn khe 2700K'], wind: ['Sắp ngủ', 'Có người lên giường', 'Khép rèm kín, đèn đọc sách 2200K mờ dần'], sleep: ['Ngủ', 'Nằm yên 10 phút', 'Tắt hết đèn, điều hòa 26 °C chạy êm'],
  up: ['Dậy đêm', 'Một người rời giường, trời tối', 'Đèn dẫn đường sáng 100 %, đèn trần không bật'], sleep2: ['Ngủ sâu', 'Sau nửa đêm', 'Điều hòa tự lên 27 °C']
};
function at(blocks, t) { t = mod(t, 1440); for (const b of blocks) { const k = mod(t - b.at, 1440); if (k < b.len) return { ...b, k: k / b.len, into: k }; } return { ...blocks[0], k: 0, into: 0 }; }
function state(M, t) { // everything in the room at minute t
  const b = at(M.blocks, t), c = M.cfg, on = k => !!c.kit[k], s = sun(CITY[c.city][1], CITY[c.city][2], c.day, mod(t, 1440)), P = patch(M.R, c, s), o = { id: b.id, name: SCENE[b.id][0], if: SCENE[b.id][1], then: SCENE[b.id][2], sun: s, on: {}, cct: 3000, curtain: 0, ac: 0, fan: on('fresh') ? c.fresh : 0, who: [], k: b.k }, L = o.on, sp = M.sp, two = sp.two, day = s.alt > 0, k = b.k;
  const lie = p => ({ p: sp.body[p], pose: 'lie', a: sp.bed.a }), sit = p => ({ p, pose: 'sit' });
  if (b.id === 'dawn') { L.cove = 5 + 50 * k; o.cct = 2700 + 1300 * k; o.curtain = 40 * k; o.ac = 27; o.who = sp.body.map((_, i) => lie(i)); }
  if (b.id === 'wake') { L.cove = day ? 0 : 60; o.cct = 4000; o.curtain = 100; o.who = [sit(sp.side[0]), ...(two ? [{ p: sp.ward && Math.hypot(sp.ward[0] - sp.side[0][0], sp.ward[1] - sp.side[0][1]) > 900 ? sp.ward : sp.foot, pose: 'stand' }] : [])]; if (sp.ward) L.ward = 100; }
  if (b.id === 'morn') { o.curtain = 100; o.who = [{ p: sp.arm || sp.desk || sp.foot, pose: 'sit' }]; if (!day) L.cove = 60; }
  if (b.id === 'away') { o.curtain = P ? 0 : 60; o.fan = Math.min(o.fan, 10); }
  if (b.id === 'nap') { o.ac = 27; o.who = [lie(0)]; }
  if (b.id === 'home') { L.main = day ? 0 : 60; L.cove = 40; o.cct = 3000; o.ac = 26; o.curtain = day ? 100 : 0; o.who = [{ p: sp.desk || sp.arm || sp.foot, pose: 'sit' }, ...(two ? [{ p: sp.tv ? sp.foot : sp.ward || sp.side[1], pose: 'stand' }] : [])]; }
  if (b.id === 'calm') { L.cove = 16; o.cct = 2700; o.ac = 26; o.who = two ? [{ p: sp.arm || sp.side[0], pose: 'sit' }, lie(1)] : [lie(0)]; }
  if (b.id === 'wind') { L.read = 20 - 15 * k; o.cct = 2200; o.ac = 26; o.who = sp.body.map((_, i) => lie(i)); }
  if (b.id === 'sleep' || b.id === 'sleep2') { o.ac = b.id === 'sleep' ? 26 : 27; o.who = sp.body.map((_, i) => lie(i)); }
  if (b.id === 'up') { L.night = 100; o.cct = 2000; o.ac = 26; const T = M.trip, go = k < .4 ? k / .4 : k < .6 ? 1 : (1 - k) / .4; o.who = [...(k >= .4 && k <= .6 ? [] : [{ p: along(T, go), pose: 'walk' }]), ...(two ? [lie(1)] : [])]; o.walk = go; }
  if (sp.cot && !['away'].includes(b.id)) o.who.push({ p: sp.cot, pose: 'baby' });
  if (!on('curt')) o.curtain = ['wake', 'morn', 'home', 'away'].includes(b.id) && day ? 100 : 0; if (!on('night') && L.night) { L.night = 0; L.main = 100; o.cct = 4000; o.then = 'Chưa có đèn dẫn đường: phải bật đèn trần'; } if (c.manual && c.manual.id === b.id) { Object.assign(L, c.manual.on); if (c.manual.cct) o.cct = c.manual.cct; if (c.manual.curtain != null) o.curtain = c.manual.curtain; }
  o.patch = o.curtain > 5 ? P : null; o.raw = P; const e = sp.pil[0]; o.lux = lux(M.lamps, L, M.R, e[0], e[1], 700); o.day = dayLux(M.R, s.alt, o.curtain); o.medi = o.lux * DER(o.cct) + o.day * .9; return o;
}
function along(T, k) { const S = T.slice(1).map((q, i) => Math.hypot(q[0] - T[i][0], q[1] - T[i][1])); let d = S.reduce((a, b) => a + b, 0) * k, i = 0; while (i < S.length - 1 && d > S[i]) d -= S[i++]; const f = S[i] ? d / S[i] : 0; return [T[i][0] + (T[i + 1][0] - T[i][0]) * f, T[i][1] + (T[i + 1][1] - T[i][1]) * f]; }

/* ---------- air: one well-mixed room, two days so the start no longer matters ---------- */
function air(M, fresh) { const V = M.R.area * 2.7, out = 420, n = 288, A = new Float32Array(n); let c = out; for (let d = 0; d < 2; d++) for (let i = 0; i < n; i++) { const s = M.day[i], G = s.who.reduce((g, p) => g + (p.pose === 'lie' ? 13 : p.pose === 'baby' ? 5 : 18), 0), sleep = s.who.some(p => p.pose === 'lie'), open = s.id === 'wake' || s.id === 'morn', f = fresh ? (s.fan * M.heads) : 0, Q = V * (open ? 3 : .3) + f, ss = out + G * 1000 / Q; c = ss + (c - ss) * Math.exp(-Q / V / 12); A[i] = c; } return A; }

/* ---------- everything together ---------- */
function model(R, items, ways, who, cfg) {
  const sp = spots(R, items); if (!sp) return null; const auto = place(R, items, sp), D = {}; for (const k in auto) { D[k] = { ...auto[k] }; const m = cfg.moved && cfg.moved[k]; if (m) { D[k].x = clamp(m[0], 0, R.W); D[k].y = clamp(m[1], 0, R.D); if (m[2] != null) D[k].a = m[2]; } }
  const M = { R, items, sp, who, cfg, dev: D, auto }; M.heads = (sp.two ? 2 : 1) + (sp.cot ? 1 : 0); M.lamps = lamps(R, items, sp, D); const w = ways.find(q => q.t === 'bed') || ways[0], x = ways.find(q => q.t === 'suite'); let T = w ? [...w.pts].reverse() : [sp.side[0], R.door.at]; if (x) T = [...T, ...x.pts.slice(1)]; M.trip = T; M.blocks = routine(who, cfg, sp);
  // low lamps along the way to the door, added where the floor is still dark
  if (cfg.kit.night) for (let n = 0; n < 4; n++) { const dark = tripPts(M).filter(p => lux(M.lamps, { night: 100 }, R, p[0], p[1]) < 1); if (!dark.length) break; let best = null; for (const a of [0, 90, 180, 270]) { const len = a % 180 ? R.D : R.W; for (let t = 100; t < len; t += 100) { const p = a === 0 ? [t, 50] : a === 90 ? [R.W - 50, t] : a === 180 ? [t, R.D - 50] : [50, t]; if (items.some(i => i.blk.some(b => p[0] > b.x0 - 30 && p[0] < b.x1 + 30 && p[1] > b.y0 - 30 && p[1] < b.y1 + 30)) || Math.hypot(p[0] - R.door.at[0], p[1] - R.door.at[1]) < 520 || (R.suite && a === 90 && Math.abs(t - R.suite.open.c) < 520)) continue; const q = dark.filter(k => Math.hypot(k[0] - p[0], k[1] - p[1]) < 1300).length; if (!best || q > best.q) best = { q, p }; } } if (!best || !best.q) break; const k = 'night' + (n + 2); D[k] = { x: best.p[0], y: best.p[1] }; M.lamps.push({ g: 'night', x: D[k].x, y: D[k].y, z: 200, lm: 40 }); }
  M.day = Array.from({ length: 288 }, (_, i) => state(M, i * 5)); M.co2 = air(M, cfg.kit.fresh); M.co2off = air(M, false); M.checks = checks(M); return M;
}
function sunOnPillow(M) { let a = null, z = 0, n = 0; for (let t = 300; t < 1140; t += 5) { const s = sun(CITY[M.cfg.city][1], CITY[M.cfg.city][2], M.cfg.day, t), P = patch(M.R, M.cfg, s, 600); if (P && M.sp.pil.some(p => inside(P, p[0], p[1]))) { if (a == null) a = t; z = t; n++; } } return a == null ? null : [a, z, n * 5]; }
const tripPts = M => Array.from({ length: 21 }, (_, i) => along(M.trip, i / 20)).filter(p => p[0] < M.R.W && p[1] < M.R.D);
function checks(M) {
  const { cfg: c, dev: D, sp, R, items } = M, on = k => !!c.kit[k], O = { s: [], l: [], a: [] }, add = (g, st, t, s = '', fix) => O[g].push({ st, t, s, fix }), pr = seen(D.pres, items, sp), night = M.day.filter(s => /^sleep/.test(s.id)), idx = M.day.map((s, i) => /^sleep|^up|^dawn/.test(s.id) ? i : -1).filter(i => i >= 0);
  if (on('pres')) { add('s', pr.ok ? 'ok' : 'ref', pr.ok ? `Cảm biến thấy ${sp.two ? 'cả hai người' : 'người'} đang ngủ, xa nhất ${(pr.far / 1000).toFixed(1)} m` : pr.hid ? 'Tủ cao che cảm biến hiện diện' : `Người ngủ cách cảm biến ${(pr.far / 1000).toFixed(1)} m (nên trong 3 m)`, 'Loại radar 24 GHz: nhận người ngủ trong khoảng 3 m.', pr.ok ? null : 'pres'); const d = Math.hypot(D.pres.x - D.ac.x, D.pres.y - D.ac.y); if (on('ac')) add('s', d >= 1000 ? 'ok' : 'ref', `Cảm biến hiện diện cách điều hòa ${(d / 1000).toFixed(1)} m (nên từ 1 m)`, 'Luồng gió làm rèm, vật nhẹ rung và gây báo nhầm.', d >= 1000 ? null : 'pres'); } else add('s', 'ref', 'Chưa có cảm biến hiện diện', 'Đèn và điều hòa không tự biết có người.', '+pres');
  if (on('bedsw')) { const far = Math.max(...sp.pil.map((p, i) => Math.hypot(p[0] - D[i ? 'bedsw1' : 'bedsw'].x, p[1] - D[i ? 'bedsw1' : 'bedsw'].y))); add('s', far <= 900 ? 'ok' : 'ref', `Nằm trên gối với tới công tắc: ${Math.round(far / 10) * 10} mm (trong 900)`, 'Trị số thực hành.', far <= 900 ? null : 'bedsw'); } else add('s', 'ref', 'Chưa có công tắc đầu giường', 'Phải bước xuống giường để tắt đèn.', '+bedsw');
  if (on('air')) { const a = airOk(D.air, R, D); add('s', a >= 800 ? 'ok' : 'ref', `Cảm biến không khí cách cửa và miệng gió ${(Math.max(0, a) / 1000).toFixed(1)} m (nên từ 0.8)`, 'Gần quá thì đo gió, không đo phòng.', a >= 800 ? null : 'air'); }
  add('s', on('smoke') ? 'ok' : 'ref', on('smoke') ? 'Có báo khói ở trần' : 'Chưa có báo khói', on('smoke') ? 'Số lượng và vị trí do thiết kế chữa cháy quyết định.' : '', on('smoke') ? null : '+smoke'); if (M.who === 'elder') add('s', on('sos') ? 'ok' : 'ref', on('sos') ? 'Có nút gọi trợ giúp cạnh gối' : 'Ông bà nên có nút gọi trợ giúp', '', on('sos') ? null : '+sos');
  const ev = Math.max(0, ...M.day.filter(s => s.id === 'calm' || s.id === 'wind').map(s => s.medi)), sl = Math.max(0, ...night.map(s => s.medi)), dy = Math.max(0, ...M.day.filter(s => s.id === 'wake' || s.id === 'morn').map(s => s.day * .9 * 3)), src = 'Khuyến nghị đồng thuận, Brown và cộng sự, PLOS Biology 2022. Trị số trên trang là ước tính.';
  add('l', ev <= 10 ? 'ok' : 'ref', `Tối, trước khi ngủ: ${ev.toFixed(0)} lux sinh học (tối đa 10)`, src); add('l', sl <= 1 ? 'ok' : 'ref', `Khi ngủ: ${sl < .05 ? '0' : sl.toFixed(1)} lux sinh học (tối đa 1)`, src, on('curt') ? null : '+curt'); add('l', dy >= 250 ? 'ok' : 'ref', `Sáng, ngồi cạnh cửa sổ: ${Math.round(dy / 10) * 10} lux sinh học (từ 250)`, src);
  const pts = tripPts(M), lit = on('night') ? pts.filter(p => lux(M.lamps, { night: 100 }, R, p[0], p[1]) >= 1).length / pts.length : 0; M.lit = lit; add('l', lit >= .9 ? 'ok' : 'ref', on('night') ? `Đường đi đêm có sáng: ${Math.round(lit * 100)} % (từ 1 lux)` : 'Đi đêm phải bật đèn trần, dễ tỉnh ngủ', 'Trị số thực hành.', on('night') ? null : '+night');
  const sn = sunOnPillow(M); M.sunHit = sn; add('l', sn && sn[2] > 20 && !on('curt') ? 'ref' : 'ok', sn ? `Nắng chiếu tới gối ${hm(sn[0])}–${hm(sn[1])}${on('curt') ? ', rèm tự khép khi cần' : ''}` : 'Nắng không chiếu tới gối trong ngày này', `${DAY[c.day][0]} ${DAY[c.day][1]}, cửa sổ hướng ${FACE[c.face]}, ${CITY[c.city][0]}.`, sn && !on('curt') ? '+curt' : null);
  const pk = Math.max(...idx.map(i => M.co2[i])), pk0 = Math.max(...idx.map(i => M.co2off[i])); M.peak = pk; M.peak0 = pk0; add('a', pk <= 1000 ? 'ok' : 'ref', `CO₂ cao nhất khi ngủ: ${n3(pk)} ppm (nên dưới 1,000)`, 'Mức của TCVN 13521:2022. Tính cho phòng kín, 0.3 lần thay khí mỗi giờ.', pk <= 1000 ? null : on('fresh') ? 'fan' : '+fresh'); if (on('fresh')) add('a', 'inf', `Không có quạt khí tươi: tới ${n3(pk0)} ppm`, 'Cùng căn phòng, cùng số người.');
  if (on('ac')) { const f = draft(D.ac, sp); add('a', f < 250 ? 'ok' : 'ref', f < 250 ? 'Điều hòa không thổi thẳng vào gối' : 'Điều hòa thổi về phía gối', 'Kỹ sư điều hòa chốt vị trí và công suất.', f < 250 ? null : 'ac'); add('a', on('win') ? 'ok' : 'ref', on('win') ? 'Mở cửa sổ thì điều hòa tự tắt' : 'Mở cửa sổ mà điều hòa vẫn chạy', '', on('win') ? null : '+win'); }
  return O;
}
root.BedSmart = { CITY, FACE, DAY, KIT, SCENE, SILL, HEAD, H, sun, patch, beam, inside, model, state, at, lux, lamps, seen, draft, along, hm, mod, clamp, toW };
})(typeof self !== 'undefined' ? self : globalThis);
