/* Bedroom layout planner: six bed schemes solved for the room in hand. Engine: bed-engine.js */
(() => {
'use strict';
const E = window.BedEngine, $ = id => document.getElementById(id); if (!E || !$('bp')) return;
const { BEDS, AX, toW } = E, copy = o => JSON.parse(JSON.stringify(o)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), snap = v => Math.round(v / 50) * 50, fmt = n => Math.round(n).toLocaleString('en-US'), m2 = v => v.toFixed(1) + ' m²', still = matchMedia('(prefers-reduced-motion:reduce)');
const svg = $('bp'), KEYS = ['cen', 'off', 'win', 'dia', 'isl', 'door'];
const LAY = {
  cen: { n: 'Chính giữa', min: '3,400 × 2,700', d: 'Đầu giường tựa giữa bức tường đặc.', pro: ['Đi được cả hai bên', 'Đủ hai tab đầu giường'], con: ['Tường đầu giường từ 2,400 mm'], size: [3600, 3800] },
  off: { n: 'Lệch tâm', min: '2,700 × 3,400', d: 'Giường dạt một phía, dồn chỗ trống cho góc làm việc.', pro: ['Hợp phòng nhỏ', 'Có góc phụ rõ ràng'], con: ['Một bên giường hẹp hơn'], size: [3300, 3600] },
  win: { n: 'Dưới cửa sổ', min: '2,700 × 3,400', d: 'Đầu giường tựa dưới cửa sổ, chừa tường đặc cho tủ.', pro: ['Ba tường còn lại trống cho tủ', 'Sáng tự nhiên'], con: ['Cần rèm dày và đầu giường cao'], size: [3600, 3800] },
  dia: { n: 'Chéo góc', min: '2,900 × 4,000', d: 'Giường xoay 45° trong góc, nhìn bao quát cả phòng.', pro: ['Nhìn thấy cửa', 'Hai bên giường đều thoáng'], con: ['Mất góc chết sau đầu giường'], size: [4200, 4200] },
  isl: { n: 'Đảo trung tâm', min: '3,100 × 4,000', d: 'Giường đứng tự do, sau đầu giường là vách lửng.', pro: ['Đi vòng quanh giường', 'Sau vách là chỗ thay đồ'], con: ['Cần phòng rộng'], size: [4600, 4600] },
  door: { n: 'Cùng tường cửa', min: '3,400 × 2,700', d: 'Đầu giường tựa bức tường có cửa vào.', pro: ['Đứng ngoài cửa không thấy đầu giường', 'Phòng mở rộng về phía cửa sổ'], con: ['Nằm trên giường khó thấy cửa'], size: [3600, 3800] }
};
const BEDN = { single: 'Đơn 900', ksingle: 'Đơn lớn 1,050', double: 'Đôi 1,350', queen: 'Queen 1,500', king: 'King 1,650', sking: 'Super King 1,800', cking: 'California 2,000' };
const NAME = { bed: 'Giường', wardrobe: 'Tủ quần áo', wardrobe2: 'Tủ thứ hai', desk: 'Bàn làm việc', tv: 'Tivi', dresser: 'Bàn trang điểm', books: 'Kệ sách', arm: 'Ghế đọc sách', cot: 'Cũi em bé', bench: 'Đôn cuối giường' };
const WHO = {
  couple: { bed: 'queen', want: ['wardrobe', 'tv', 'desk', 'bench'], level: 'min', n: 2 },
  baby: { bed: 'queen', want: ['wardrobe', 'cot', 'dresser'], level: 'min', n: 3 },
  one: { bed: 'ksingle', want: ['wardrobe', 'desk', 'books'], level: 'min', n: 1 },
  elder: { bed: 'double', want: ['wardrobe', 'arm'], level: 'comfort', n: 2 },
  child: { bed: 'single', want: ['wardrobe', 'desk', 'books'], level: 'min', n: 1 }
};
const MORE = { couple: ['dresser', 'arm', 'wardrobe2', 'books'], baby: ['arm', 'wardrobe2', 'tv'], one: ['tv', 'arm', 'bench'], elder: ['tv', 'dresser'], child: ['arm', 'wardrobe2'] };
const ui = { ways: false, zones: false, dims: true, gaps: true, tech: false, iso: false, turn: 0, shift: [0, 0], kb: null, ghost: null };
let S = null, P = null, R = null, view = null, drag = null, off = {}, anim = 0, no = 0, walkNo = 0, demoOn = false, first = true;
const undo = [], thumbs = {}, advice = new Map();
const two = () => BEDS[S.cfg.bed][0] >= 1350, people = () => (two() ? 2 : 1) + (P && P.items.some(i => i.t === 'cot') ? 1 : 0);

/* ---------- engine in a worker, newest question first ---------- */
const engine = (() => {
  let w = null, seq = 0, busy = false; const wait = new Map(), Q = [], die = () => { w = null; for (const f of wait.values()) f(undefined); wait.clear(); };
  try { w = new Worker([...document.scripts].map(s => s.src).find(s => /bed-engine\.js/.test(s))); w.onmessage = e => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (f) f(e.data.err ? null : e.data.out); }; w.onerror = e => { if (e.preventDefault) e.preventDefault(); die(); }; } catch (e) { w = null; }
  const exec = j => new Promise(r => { if (w) { const id = ++seq; wait.set(id, r); w.postMessage({ id, op: j.op, args: j.args }); } else setTimeout(() => r(E.OPS[j.op](...j.args)), 0); });
  const pump = async () => { if (busy) return; busy = true; while (Q.length) { Q.sort((a, b) => a.p - b.p); const j = Q.shift(); let o = await exec(j); if (o === undefined) o = await exec(j); j.done(o); } busy = false; };
  return { run: (p, op, ...args) => new Promise(done => { Q.push({ p, op, args, done }); pump(); }), drop: p0 => { for (let i = Q.length; i--;) if (Q[i].p >= p0) { Q[i].done(null); Q.splice(i, 1); } } };
})();

/* ---------- state ---------- */
const preset = (lay, who, x = {}) => { const [W, D] = LAY[lay].size, w = WHO[who]; return E.fix({ lay, W, D, door: { wall: 'bottom', c: W - 600 }, win: { c: W / 2, w: Math.min(1800, W - 1200) }, suite: false, bed: w.bed, want: [...w.want], level: w.level, ...x }); };
const snapState = () => JSON.stringify({ S, items: P });
function remember() { undo.push(snapState()); if (undo.length > 40) undo.shift(); $('bpUndo').disabled = false; }
const posOf = L => Object.fromEntries(L.map(i => [i.t, { x: i.cx, y: i.cy, a: i.a }]));
function take(p, jump) {
  const old = P ? Object.fromEntries(P.items.map(i => [i.t, i])) : {}; P = p; off = {};
  if (!jump && !still.matches) for (const i of p.items) { const o = old[i.t]; off[i.t] = o && o.a === i.a ? [o.cx - i.cx + ui.fix0, o.cy - i.cy + ui.fix1, 1] : [0, 0, 0]; }
  ui.fix0 = ui.fix1 = 0; cancelAnimationFrame(anim); const from = copy(off), t0 = performance.now();
  if (!Object.keys(off).length) return draw();
  const step = now => { const k = Math.min(1, (now - t0) / 260), e = 1 - Math.pow(1 - k, 3); for (const t in from) off[t] = [from[t][0] * (1 - e), from[t][1] * (1 - e), from[t][2] + (1 - from[t][2]) * e]; if (k === 1) off = {}; draw(); if (k < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step);
}
ui.fix0 = ui.fix1 = 0;
async function solve({ fresh = false, quick = false, after = null } = {}) {
  const n = ++no; engine.drop(quick ? 1 : 0); if (!quick) for (const k of KEYS) delete thumbs[k]; $('bpFig').setAttribute('aria-busy', 'true');
  const o = await engine.run(0, 'solve', copy(S.cfg), { quick, alts: quick ? 1 : 4, pins: S.pins, prev: fresh || !P ? {} : posOf(P.items) });
  if (n !== no || !o) return null; $('bpFig').removeAttribute('aria-busy'); ui.ghost = null;
  S.fail = !!o.fail; if (o.fail) { P = P || { items: [], dropped: [] }; R = E.room(S.cfg); draw(); review(); if (!quick) advise(); return o; }
  if (!quick) { S.alts = o.plans; S.alt = 0; } R = E.room(S.cfg); take(o.plans[0]); if (after) after(o); if (!quick) { review(); advise(); } else live(); return o;
}
function start(lay, keep) { if (S) remember(); const c = preset(lay, S ? S.who : 'couple'); if (keep && S) Object.assign(c, copy(S.cfg), { lay }); S = { cfg: c, who: S ? S.who : 'couple', pins: {}, alt: 0, alts: [] }; view = null; R = E.room(c); walkNo = 0; sync(); return solve({ fresh: true }); }
function restore(txt) { const z = JSON.parse(txt); no++; engine.drop(0); $('bpFig').removeAttribute('aria-busy'); S = z.S; P = z.items; R = E.room(S.cfg); off = {}; view = null; ui.ghost = null; $('bpUndo').disabled = !undo.length; sync(); draw(); review(); advise(); }

/* ---------- suggestions, run when nothing else waits ---------- */
async function advise() {
  const n = no, key = JSON.stringify([S.cfg, S.pins]), keep = { pins: S.pins, prev: P ? posOf(P.items) : {} }, job = async (...a) => { const o = await engine.run(2, ...a); if (n !== no || o === null) throw 0; return o; };
  let A = advice.get(key); if (A) { S.adv = A; for (const k of KEYS) if (A.six[k]) thumbs[k] = A.six[k]; tiles(); review(); return; }
  A = { grow: null, add: [], six: {}, cut: null, bed: null }; S.adv = A;
  try {
    A.six[S.cfg.lay] = S.fail ? { fail: 1 } : P; thumbs[S.cfg.lay] = A.six[S.cfg.lay]; tiles();
    for (const k of KEYS) if (k !== S.cfg.lay) { const o = await job('solve', { ...copy(S.cfg), lay: k }, {}); A.six[k] = thumbs[k] = o.fail ? { fail: 1 } : o; tiles(); }
    review();
    if (S.fail || P.dropped.length || P.score < 80) {
      A.grow = {}; for (const k of ['W', 'D']) { A.grow[k] = await job('grow', copy(S.cfg), k); review(); }
      const L = Object.keys(BEDS), i = L.indexOf(S.cfg.bed); if (i > 2) { const o = await job('solve', { ...copy(S.cfg), bed: L[i - 1] }, {}); if (!o.fail && (S.fail || o.dropped.length < P.dropped.length || o.score > P.score + 8)) A.bed = L[i - 1]; }
    } else {
      for (const t of MORE[S.who]) { if (S.cfg.want.includes(t) || (S.cfg.suite && t === 'wardrobe2') || A.add.length > 1) continue; const c = copy(S.cfg); c.want.push(t); const o = await job('solve', c, keep); if (!o.fail && !o.dropped.length && o.score >= 92 && o.open > .5) { A.add.push({ t, plan: o.plans[0] }); review(); } }
      if (S.cfg.W * S.cfg.D > 14e6) for (const k of ['W', 'D']) { const e = await job('shrink', copy(S.cfg), k); if (e >= 300) { A.cut = { k, e }; break; } }
    }
    A.done = true; advice.set(key, A); if (advice.size > 80) advice.delete(advice.keys().next().value); review();
  } catch (e) { if (e !== 0) throw e; }
}

/* ---------- symbols: back at y=0, width along x ---------- */
function part(k, w, d, n) {
  const A = 'fill="var(--bldg)" stroke="var(--ink)" stroke-width="9" stroke-linejoin="round"', I = 'fill="var(--bg)" stroke="var(--ink)" stroke-width="6" stroke-linejoin="round"', L = 'fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"', W = 'fill="var(--amberbg)" stroke="var(--ink)" stroke-width="9" stroke-linejoin="round"';
  const box = (x, y, a, b, r, s) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" ${s}/>`, hang = q => Array.from({ length: q }, (_, i) => { const x = w * (i + .5) / q; return `M${x - 12} ${d * .2}L${x + 12} ${d * .78}`; }).join('');
  switch (k) {
    case 'bed': { const pw = n === 2 ? w / 2 - 95 : w - 220, px = n === 2 ? [60, w / 2 + 35] : [110], f = Math.min(330, w * .3); return box(0, 0, w, d, 26, A) + box(0, 0, w, 60, 10, 'fill="var(--ink)"') + px.map(x => box(x, 120, pw, 330, 70, I)).join('') + `<path d="M0 560H${w - f}L${w} 880V560H${w - f}V880H${w}" ${L}/><path d="M${w - f} 560V880H${w}Z" ${I}/>`; }
    case 'night': return box(0, 0, w, d, 12, W) + `<circle cx="${w / 2}" cy="${d / 2}" r="95" ${I}/><path d="M${w / 2 - 55} ${d / 2}h110M${w / 2} ${d / 2 - 55}v110" ${L}/>`;
    case 'bench': return box(0, 0, w, d, 60, A) + `<path d="M${w / 3} 0V${d}M${w * 2 / 3} 0V${d}" ${L}/>`;
    case 'panel': return box(0, 0, w, d, 0, 'fill="var(--mute)" stroke="var(--ink)" stroke-width="9"');
    case 'wardrobe': { const m = Math.max(2, Math.round(w / 600)); return box(0, 0, w, d, 6, W) + `<path d="M30 ${d / 2}H${w - 30}${hang(Math.round(w / 110))}M0 ${d - 40}H${w}${Array.from({ length: m - 1 }, (_, i) => `M${w * (i + 1) / m} ${d - 40}V${d}`).join('')}" ${L}/>`; }
    case 'dresser': return box(0, 0, w, d, 8, W) + `<path d="M0 ${d - 45}H${w}M${w / 2} ${d - 45}V${d}" ${L}/><ellipse cx="${w / 2}" cy="60" rx="${w * .3}" ry="26" ${I}/><circle cx="${w / 2}" cy="${d + 160}" r="150" ${I}/>`;
    case 'tv': return d < 200 ? box(0, 0, w, d, 4, 'fill="var(--ink)"') : box(0, 0, w, d, 8, W) + box(w * .12, 70, w * .76, 65, 6, 'fill="var(--ink)"');
    case 'desk': return `<g>${box(w / 2 - 215, d - 90, 430, 420, 60, I)}<path d="M${w / 2 - 235} ${d + 100}Q${w / 2 - 235} ${d + 370} ${w / 2} ${d + 370}Q${w / 2 + 235} ${d + 370} ${w / 2 + 235} ${d + 100}" fill="none" stroke="var(--ink)" stroke-width="24" stroke-linecap="round"/></g>` + box(0, 0, w, d, 10, W) + box(w / 2 - 170, d * .34, 340, 220, 10, I) + `<path d="M${w / 2 - 170} ${d * .34 + 20}h340" ${L}/><circle cx="${w - 130}" cy="130" r="65" ${I}/>`;
    case 'books': return box(0, 0, w, d, 4, W) + `<path d="M0 ${d - 40}H${w}${Array.from({ length: Math.round(w / 90) - 1 }, (_, i) => `M${(i + 1) * w / Math.round(w / 90)} 0V${d - 40}`).join('')}" ${L}/>`;
    case 'arm': return box(0, 0, w, d, 130, A) + `<path d="M150 ${d}V210H${w - 150}V${d}" ${L}/>`;
    case 'cot': return box(0, 0, w, d, 30, A) + box(50, 50, w - 100, d - 100, 60, I) + box(90, d / 2 - 130, 200, 260, 60, I);
  }
  return box(0, 0, w, d, 10, A);
}
const Z = { tri: 0, panel: 1, bed: 2 };
const art = i => [...i.parts].sort((a, b) => (Z[a.k] == null ? 3 : Z[a.k]) - (Z[b.k] == null ? 3 : Z[b.k])).map(p => p.pts ? `<path d="M${p.pts.map(q => q.map(Math.round).join(' ')).join('L')}Z" fill="var(--amberbg)" stroke="var(--ink)" stroke-width="9"/>` : `<g transform="translate(${p.x} ${p.y})">${part(p.k, p.w, p.d, p.n)}</g>`).join('');
const place = i => `translate(${i.o[0].toFixed(1)} ${i.o[1].toFixed(1)}) rotate(${i.a})`;
const rect = (x0, y0, x1, y1, a) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" ${a}/>`;
const man = (x, y, h, c) => `<circle cx="${x}" cy="${y + h * .24}" r="${h * .2}" fill="${c}"/><path d="M${x - h * .34} ${y + h}v${-h * .2}a${h * .34} ${h * .3} 0 0 1 ${h * .68} 0v${h * .2}Z" fill="${c}"/>`;
const DEFS = p => `<defs><pattern id="${p}Wood" width="1200" height="300" patternUnits="userSpaceOnUse"><path d="M0 0H1200M0 150H1200M400 0V150M1000 150V300" fill="none" stroke="var(--line)" stroke-width="6"/></pattern><pattern id="${p}Tile" width="300" height="300" patternUnits="userSpaceOnUse"><path d="M300 0H0V300" fill="none" stroke="var(--line)" stroke-width="7"/></pattern><marker id="${p}Arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--red)"/></marker></defs>`;
/* walls: facade 200, partitions 100; one window, one 800 door, the opening to the closet */
const leaf = 'fill="var(--bg)" stroke="var(--ink)" stroke-width="13"';
function doorLeaf(w, hinge) { // drawn on a wall along x, room towards -y
  const a = -w / 2, q = w - 100, h = hinge < 0 ? a + 50 : -a - 50, f = -h, k = hinge < 0 ? 1 : -1;
  return rect(a, -6, -a, 106, 'fill="var(--bg)"') + rect(a, 0, a + 50, 100, 'fill="var(--mute)"') + rect(-a - 50, 0, -a, 100, 'fill="var(--mute)"') + `<path d="M${h} ${-q}A${q} ${q} 0 0 ${k > 0 ? 1 : 0} ${f} 0" fill="none" stroke="var(--mute)" stroke-width="7"/><path d="M${h} 0V${-q}H${h + k * 45}V0Z" ${leaf}/>`;
}
const doorPlace = r => { const d = r.door; return d.wall === 'bottom' ? `translate(${d.c} ${r.D})` : d.wall === 'left' ? `translate(0 ${d.c}) rotate(90)` : `translate(${r.W} ${d.c}) rotate(-90)`; };
function shell(r, id) {
  const { W, D } = r, out = r.suite ? W + 100 + r.suite.sw : W, ew = r.suite ? 200 : 100; let s = rect(-100, -200, out + ew, D + 100, 'fill="var(--ink)"') + rect(0, 0, W, D, 'fill="var(--bg)"') + rect(0, 0, W, D, `fill="url(#${id}Wood)"`);
  const w0 = r.win.c - r.win.w / 2, w1 = r.win.c + r.win.w / 2; s += rect(w0, -206, w1, 6, 'fill="var(--bg)" stroke="var(--ink)" stroke-width="10"') + `<path d="M${w0} -120H${w1}M${w0} -80H${w1}" stroke="var(--blue)" stroke-width="14"/><path d="M${r.win.c} -120V-80" stroke="var(--ink)" stroke-width="16"/>`;
  s += `<path d="M${w0 - 120} 60${Array.from({ length: Math.round((r.win.w + 240) / 120) }, (_, i) => `q30 ${i % 2 ? -44 : 44} 60 0t60 0`).join('')}" fill="none" stroke="var(--mute)" stroke-width="9"/>`;
  if (r.suite) { const x = W + 100, X = x + r.suite.sw, wd = r.suite.wd, y = r.suite.open.c;
    s += rect(x, 0, X, wd, 'fill="var(--bg)"') + rect(x, 0, X, wd, `fill="url(#${id}Tile)"`) + rect(x, wd + 100, X, D, 'fill="var(--bg)"') + rect(x, wd + 100, X, D, `fill="url(#${id}Wood)"`) + rect(W - 6, y - 450, x + 6, y + 450, 'fill="var(--bg)"');
    s += rect(x, 0, X, 900, 'fill="var(--bluebg)" stroke="var(--blue)" stroke-width="7"') + `<path d="M${x} 891H${X - 700}" stroke="var(--blue)" stroke-width="16"/><circle cx="${x + 500}" cy="250" r="62" fill="var(--bg)" stroke="var(--blue)" stroke-width="7"/><path d="M${x + 500} 0V190" stroke="var(--blue)" stroke-width="9"/><circle cx="${x + 900}" cy="560" r="27" fill="none" stroke="var(--ink)" stroke-width="6"/>`;
    s += `<g transform="translate(${X} 1000) rotate(90)">${rect(0, 0, 380, 170, 'rx="24" fill="var(--bldg)" stroke="var(--ink)" stroke-width="9"')}<path d="M30 190H350V420A160 240 0 0 1 30 420Z" fill="var(--bldg)" stroke="var(--ink)" stroke-width="9"/><ellipse cx="190" cy="410" rx="105" ry="160" fill="var(--bg)" stroke="var(--ink)" stroke-width="6"/></g>`;
    s += `<g transform="translate(${X} 1600) rotate(90)">${rect(0, 0, 750, 480, 'rx="14" fill="var(--bldg)" stroke="var(--ink)" stroke-width="9"')}${rect(135, 130, 615, 420, 'rx="130" fill="var(--bg)" stroke="var(--ink)" stroke-width="6"')}<path d="M375 60v110" stroke="var(--ink)" stroke-width="16" stroke-linecap="round"/></g>`;
    s += `<g transform="translate(${x + 420} ${wd})">${doorLeaf(700, -1)}</g>`;
    const cl = D - wd - 100; s += `<g transform="translate(${X} ${wd + 100}) rotate(90)">${part('wardrobe', cl, 600)}</g>`; }
  return s + `<g transform="${doorPlace(r)}">${doorLeaf(800, r.door.hinge * (r.door.wall === 'left' ? 1 : r.door.wall === 'right' ? -1 : 1))}</g>`;
}
function mini(box, r, p) {
  const X = r.suite ? r.W + 2100 : r.W + 100, id = 'bpm'; box.setAttribute('viewBox', `-160 -260 ${X + 320} ${r.D + 420}`);
  box.innerHTML = DEFS(id) + shell(r, id) + (p && !p.fail ? p.items.map(i => `<g transform="${place(i)}">${art(i)}</g>`).join('') : '');
}

/* ---------- main drawing ---------- */
function computeView() {
  const pw = svg.clientWidth, ph = svg.clientHeight, sm = pw < 520, d = ui.dims ? (sm ? 50 : 62) : 22, w = R.W + 200 + (R.suite ? R.suite.sw + 200 : 0), h = R.D + 300, u = Math.max(w / (pw - d - 34), h / (ph - d - 58));
  return { u, w: pw * u, h: ph * u, x: -100 - d * u - (pw * u - w - (d + 34) * u) / 2, y: -200 - d * u - (ph * u - h - (d + 58) * u) / 2 };
}
function dim(hz, a, b, o, u, bold) { const k = 4.5 * u, m = (a + b) / 2, t = fmt(b - a); return `<path d="${hz ? `M${a} ${o + 14 * u}V${o - 5 * u}M${b} ${o + 14 * u}V${o - 5 * u}M${a} ${o}H${b}M${a - k} ${o + k}l${2 * k} ${-2 * k}M${b - k} ${o + k}l${2 * k} ${-2 * k}` : `M${o + 14 * u} ${a}H${o - 5 * u}M${o + 14 * u} ${b}H${o - 5 * u}M${o} ${a}V${b}M${o - k} ${a + k}l${2 * k} ${-2 * k}M${o - k} ${b + k}l${2 * k} ${-2 * k}`}" fill="none" stroke="var(--mute)" stroke-width="${u}"/><text transform="${hz ? `translate(${m} ${o - 5 * u})` : `translate(${o - 5 * u} ${m}) rotate(-90)`}" text-anchor="middle" font-size="${(bold ? 15 : 13) * u}" ${bold ? 'font-weight="bold" ' : ''}fill="var(--${bold ? 'ink' : 'mute'})">${t}</text>`; }
function handles() {
  const { W, D, door, win } = R, side = d => door.wall === d ? (door.c > D / 2 ? D * .22 : D * .78) : D / 2, a = win.c - win.w / 2, b = W - win.c - win.w / 2, L = [
    { id: 'top', ax: 'y', x: a > b ? a / 2 : W - b / 2, y: -100 }, { id: 'left', ax: 'x', x: -50, y: side('left') },
    { id: 'right', ax: 'x', x: W + 50, y: R.suite ? 1100 : side('right') }, { id: 'bottom', ax: 'y', x: door.wall === 'bottom' ? (door.c > W / 2 ? (door.c - 400) / 2 : (door.c + 400 + W) / 2) : W / 2, y: D + 50 }];
  L.push({ id: 'win', ax: 'x', x: win.c, y: -100, dark: 1 }, { id: 'door', ax: door.wall === 'bottom' ? 'x' : 'y', x: door.wall === 'bottom' ? door.c : door.wall === 'left' ? -50 : W + 50, y: door.wall === 'bottom' ? D + 50 : door.c, dark: 1 });
  return L;
}
const HNAME = { top: 'Tường cửa sổ', left: 'Tường trái', right: 'Tường phải', bottom: 'Tường dưới', win: 'Cửa sổ', door: 'Cửa phòng' };
function gapArt(u) { // free distance on both sides and at the foot of the bed
  const b = P.items[0]; if (!b) return ''; let s = ''; for (const k of cfgLay() === 'dia' ? ['l', 'r'] : ['l', 'r', 'f']) { const g = E.gap(R, P.items, b, k); if (g.mm < 60 || !g.seg) continue; const [p, q] = g.seg, bad = g.mm < E.LV[S.cfg.level].side && k !== 'f' || g.mm < 600, c = bad ? 'var(--red)' : 'var(--ok)', dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n * 6 * u, ny = dx / n * 6 * u;
    s += `<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}M${p[0] - nx} ${p[1] - ny}l${2 * nx} ${2 * ny}M${q[0] - nx} ${q[1] - ny}l${2 * nx} ${2 * ny}" stroke="${c}" stroke-width="${2 * u}"/><text x="${(p[0] + q[0]) / 2}" y="${(p[1] + q[1]) / 2 + (Math.abs(dx) > Math.abs(dy) ? -7 * u : 5 * u)}" text-anchor="middle" font-size="${14 * u}" font-weight="bold" fill="${c}" stroke="var(--bg)" stroke-width="${4 * u}" paint-order="stroke">${fmt(g.mm)}</text>`; }
  return s;
}
const cfgLay = () => S.cfg.lay;
/* sockets, switches and lamps follow the furniture */
function techAt() {
  const b = P.items[0], o = []; if (!b) return o; const [bw] = BEDS[S.cfg.bed], at = (i, x, y) => toW(i.o, i.a, x, y);
  for (const x of two() ? [-150, bw + 150] : [P.items[0].sides & 1 ? -150 : bw + 150]) { o.push({ k: 'sk', p: at(b, x, 60) }, { k: 'sw', p: at(b, x + (x < 0 ? -170 : 170), 60) }, { k: 'lamp', p: at(b, x, 330) }); }
  for (const i of P.items) if (i.t === 'tv' || i.t === 'desk' || i.t === 'dresser') o.push({ k: 'sk', p: at(i, i.w * .2, Math.min(80, i.d / 2)) }); const d = R.door, e = d.c + (d.hinge < 0 ? 620 : -620);
  o.push({ k: 'sw', p: d.wall === 'bottom' ? [e, R.D - 70] : d.wall === 'left' ? [70, e] : [R.W - 70, e] }, { k: 'ceil', p: [R.W / 2, R.D / 2] });
  // cooling: beside the bed, towards the foot, off the pillow and off the window
  let best = null; for (const a of [90, 180, 270]) { const L = a % 180 ? R.D : R.W; if (R.suite && a === 90) continue; for (let s = 550; s <= L - 550; s += 100) { const p = a === 90 ? [R.W - 110, s] : a === 270 ? [110, s] : [s, R.D - 110], h = toW(b.o, b.a, bw / 2, 250), f = toW(b.o, b.a, bw / 2, 1600), n = AX[a], v = [h[0] - p[0], h[1] - p[1]], hit = Math.abs(v[0] * n[0] + v[1] * n[1]) < 750 && v[0] * n[2] + v[1] * n[3] > 0; const q = (hit ? 4000 : 0) + Math.hypot(f[0] - p[0], f[1] - p[1]) + (P.items.some(i => /wardrobe|books/.test(i.t) && Math.hypot(i.cx - p[0], i.cy - p[1]) < i.w / 2 + 500) ? 3000 : 0); if (!best || q < best.q) best = { q, k: 'ac', p, a, hit }; } }
  if (best) o.push(best); return o;
}
function techArt(u) { const r = 11 * u, T = (p, t, c) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}" stroke="var(--bg)" stroke-width="${1.5 * u}"/><path d="${t(p[0], p[1])}" fill="none" stroke="#fff" stroke-width="${1.8 * u}" stroke-linecap="round"/>`;
  return techAt().map(q => q.k === 'ac' ? `<g transform="translate(${q.p}) rotate(${q.a})"><rect x="-450" y="-110" width="900" height="220" rx="30" fill="var(--bg)" stroke="var(--blue)" stroke-width="${2 * u}"/><path d="M-250 230v170m-60 -60l60 60l60 -60M0 230v170m-60 -60l60 60l60 -60M250 230v170m-60 -60l60 60l60 -60" fill="none" stroke="var(--blue)" stroke-width="${1.8 * u}"/></g>` : q.k === 'ceil' ? `<circle cx="${q.p[0]}" cy="${q.p[1]}" r="${15 * u}" fill="var(--bg)" stroke="var(--amber)" stroke-width="${2 * u}"/><path d="M${q.p[0] - 10 * u} ${q.p[1] - 10 * u}l${20 * u} ${20 * u}m0 ${-20 * u}l${-20 * u} ${20 * u}" stroke="var(--amber)" stroke-width="${2 * u}"/>`
    : T(q.p, q.k === 'sk' ? (x, y) => `M${x - 4 * u} ${y - 4 * u}v${8 * u}M${x + 4 * u} ${y - 4 * u}v${8 * u}` : q.k === 'sw' ? (x, y) => `M${x - 5 * u} ${y + 4 * u}L${x + 4 * u} ${y - 5 * u}` : (x, y) => `M${x - 5 * u} ${y + 3 * u}a${5 * u} ${5 * u} 0 0 1 ${10 * u} 0Z`, q.k === 'sk' ? 'var(--red)' : q.k === 'sw' ? 'var(--blue)' : 'var(--amber)')).join(''); }
function draw(clean) {
  if (!S || !svg.clientWidth) { view = null; return; } if (ui.iso) return iso();
  if (!view || (!drag && Math.abs(view.w / view.u - svg.clientWidth) > 1) || clean) view = computeView(); const u = view.u, { W, D } = R;
  svg.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map(v => v.toFixed(1)).join(' '));
  let s = DEFS('bp') + `<g${ui.shift[0] || ui.shift[1] ? ` transform="translate(${ui.shift})"` : ''}>` + shell(R, 'bp');
  const G = !clean && ui.ghost, L = G ? G.plan.items : P ? P.items : [];
  if (ui.zones && !G) for (const i of L) i.zones.forEach((z, n) => { s += `<g transform="${place(i)}">${rect(z.x, z.y, z.x + z.w, z.y + z.d, `fill="var(--amber)" fill-opacity=".13" stroke="var(--amber)" stroke-width="${1.2 * u}" stroke-dasharray="${5 * u} ${4 * u}"`)}</g>`; });
  if (ui.ways && !G) for (const w of P.ways) s += `<polyline points="${w.pts.map(p => p.join()).join(' ')}" fill="none" stroke="var(--red)" stroke-opacity=".07" stroke-width="${Math.min(w.w, E.LV[S.cfg.level].pass)}" stroke-linejoin="round"/>`;
  const b = L[0]; if (b) { const bw = b.w; s += `<g transform="${place(b)}">${rect(-350, b.d * .42, bw + 350, b.d + 330, `rx="40" fill="var(--bluebg)" fill-opacity=".55" stroke="var(--line)" stroke-width="9"`)}</g>`; }
  for (const i of L) { const o = off[i.t] || [0, 0, 1], dg = drag && drag.k === 'fx' && drag.t === i.t && drag.moved, nu = G && G.t === i.t, x = dg ? drag.dx : o[0], y = dg ? drag.dy : o[1];
    s += `<g class="lpFx" data-t="${i.t}" ${x || y ? `transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"` : ''} ${dg ? 'opacity=".72"' : o[2] < 1 ? `opacity="${o[2].toFixed(2)}"` : G && !nu ? 'opacity=".45"' : ''}><title>${NAME[i.t]}</title><g transform="${place(i)}">${art(i)}${nu || dg ? rect(-40, -40, i.w + 40, i.d + 40, `rx="30" fill="none" stroke="var(--blue)" stroke-width="${2.5 * u}" stroke-dasharray="${7 * u} ${5 * u}"`) : ''}</g></g>`; }
  if (ui.ways && !G) for (const w of P.ways) s += `<polyline points="${w.pts.map(p => p.join()).join(' ')}" fill="none" stroke="var(--red)" stroke-width="${2 * u}" stroke-dasharray="${7 * u} ${4 * u}" stroke-linejoin="round" marker-end="url(#bpArr)" pointer-events="none"/>`;
  if (b && !G) { const n = BEDS[S.cfg.bed][0] >= 1350 ? 2 : 1, c = toW(b.o, b.a, b.w / 2, 1330), h = 24 * u, o = off.bed || [0, 0, 1], q = drag && drag.t === 'bed' && drag.moved ? [drag.dx, drag.dy] : o; s += `<g pointer-events="none" stroke="var(--bg)" stroke-width="${3 * u}" paint-order="stroke">${Array.from({ length: n }, (_, i) => man(c[0] + q[0] + (i - (n - 1) / 2) * h * .85, c[1] + q[1] - h / 2, h, 'var(--blue)')).join('')}</g>`; }
  const still0 = !Object.keys(off).length && !drag && !G; if (ui.gaps && still0 && P) s += `<g pointer-events="none">${gapArt(u)}</g>`; if (ui.tech && still0 && P) s += `<g pointer-events="none">${techArt(u)}</g>`;
  if (S.fail && !clean) s += `<text x="${W / 2}" y="${D / 2}" text-anchor="middle" font-size="${17 * u}" font-weight="bold" fill="var(--red)" stroke="var(--bg)" stroke-width="${5 * u}" paint-order="stroke">Phòng này không vừa bố cục đang chọn</text>`;
  if (R.suite) { const x = W + 100 + R.suite.sw / 2, T = (y, a, m) => `<text x="${x - 150}" y="${y}" text-anchor="middle" font-size="${12.5 * u}" fill="var(--ink)" stroke="var(--bg)" stroke-width="${4 * u}" paint-order="stroke">${a}</text><text x="${x - 150}" y="${y + 17 * u}" text-anchor="middle" font-size="${14 * u}" font-weight="bold" fill="var(--ink)" stroke="var(--bg)" stroke-width="${4 * u}" paint-order="stroke">${m2(m)}</text>`; s += T(1350, 'WC', R.suite.area.bath) + T((R.suite.wd + D) / 2 + 60, 'Thay đồ', R.suite.area.closet); }
  if (ui.dims) { s += dim(true, 0, W, -200 - 30 * u, u, 1) + dim(false, 0, D, -100 - 30 * u, u, 1); if (R.suite) s += dim(true, W + 100, W + 100 + R.suite.sw, -200 - 30 * u, u); }
  { const x = W - 130 * u > 0 ? 0 : 0; s += `<text x="${x}" y="${D + 100 + 34 * u}" font-size="${17 * u}" font-weight="bold" fill="var(--ink)">${KEYS.indexOf(S.cfg.lay) + 1}. ${LAY[S.cfg.lay].n} · ${m2(R.area)}</text>`; const x1 = W + (R.suite ? R.suite.sw + 100 : 0) - 1000; if (x1 > 2000 && x1 > (LAY[S.cfg.lay].n.length + 14) * 9.2 * u) { const y = D + 100 + 28 * u; for (let i = 0; i < 2; i++) s += rect(x1 + i * 500, y, x1 + 500 + i * 500, y + 5 * u, `fill="var(--${i ? 'bg' : 'ink'})" stroke="var(--ink)" stroke-width="${u}"`); s += `<text x="${x1 + 1000}" y="${y - 4 * u}" text-anchor="end" font-size="${12 * u}" fill="var(--mute)">1 m</text>`; } }
  if (!clean) for (const h of handles()) { const r = (h.dark ? 11 : 12) * u, hz = h.ax === 'x', on = drag && drag.id === h.id; s += `<g class="lpH ${h.ax}" data-h="${h.id}" tabindex="0" role="slider" aria-label="${HNAME[h.id]}: phím mũi tên dời 50 mm" aria-valuenow="${Math.round(h.id === 'win' ? R.win.c : h.id === 'door' ? R.door.c : hz ? W : D)}"><title>${HNAME[h.id]}</title><circle cx="${h.x}" cy="${h.y}" r="${22 * u}" fill="transparent"/>${h.dark ? `<rect class="kd" x="${h.x - (hz ? 17 : 11) * u}" y="${h.y - (hz ? 11 : 17) * u}" width="${(hz ? 34 : 22) * u}" height="${(hz ? 22 : 34) * u}" rx="${11 * u}"/>` : `<circle class="k" cx="${h.x}" cy="${h.y}" r="${r}"${on ? ' style="fill:var(--blue)"' : ''}/>`}<path transform="translate(${h.x} ${h.y}) scale(${u}) rotate(${hz ? 0 : 90})" d="M-7 0H7M-4 -3L-7 0L-4 3M4 -3L7 0L4 3" fill="none" stroke="${h.dark ? 'var(--bg)' : '#fff'}" stroke-width="2" stroke-linecap="round"/></g>`; }
  if (!clean && drag && drag.k === 'wall' && drag.moved) { const h = handles().find(k => k.id === drag.id); if (h) { const t = drag.id === 'win' || drag.id === 'door' ? fmt(drag.id === 'win' ? R.win.c : R.door.c) + ' mm' : m2(R.area), low = R.area < 9, w = (t.length * 9 + 18) * u, x = clamp(h.x - w / 2, view.x + 4 * u, view.x + view.w - w - 4 * u) , y = h.y - 50 * u < view.y ? h.y + 24 * u : h.y - 50 * u; s += `<g pointer-events="none"><rect x="${x}" y="${y}" width="${w}" height="${29 * u}" rx="${7 * u}" fill="var(--ink)"/><text x="${x + w / 2}" y="${y + 20 * u}" text-anchor="middle" font-size="${15 * u}" font-weight="bold" fill="${low ? '#ff9a9d' : 'var(--bg)'}">${t}</text></g>`; } }
  if (ui.hand && !clean) s += `<g pointer-events="none" transform="translate(${ui.hand}) scale(${u})"><path d="M-3 22V3a4 4 0 0 1 8 0v11l12 3a6 6 0 0 1 5 7l-2 12H2L-9 24a4 4 0 0 1 6 -5Z" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/></g>`;
  svg.innerHTML = s + '</g>'; if (ui.kb && !clean) { const k = svg.querySelector(`[data-h="${ui.kb}"]`); if (k && document.activeElement !== k) k.focus({ preventScroll: true }); }
}

/* ---------- the same room as a cut-away in three dimensions ---------- */
const MAT = { wood: '#c99b6a', oak: '#e0c19a', cloth: '#7fa9cc', sheet: '#f4f1ea', dark: '#2b3440', white: '#eef1f4', wall: '#ece5d8', glass: '#a9d3ee', plant: '#6f9f78', lamp: '#ffd98a', metal: '#8b96a3' };
const tint = (h, f) => '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(h.slice(i, i + 2), 16) * f), 0, 255).toString(16).padStart(2, '0')).join('');
function solids(i) { // boxes in the frame of the piece: x, y, w, d, from, to, material
  const o = [], B = (x, y, w, d, z0, z1, m) => o.push({ x, y, w, d, z0, z1, m });
  for (const p of i.parts) { const { x, y, w, d } = p; switch (p.k) {
    case 'bed': { B(x, y, w, 80, 0, 1150, 'wood'); B(x, y + 80, w, d - 80, 60, 330, 'wood'); B(x + 20, y + 80, w - 40, d - 110, 330, 520, 'sheet'); B(x - 10, y + 760, w + 20, d - 770, 330, 545, 'cloth'); const n = p.n, pw = n === 2 ? w / 2 - 110 : w - 220; for (let k = 0; k < n; k++) B(x + (n === 2 ? 70 + k * (w / 2 - 20) : 110), y + 130, pw, 330, 520, 640, 'white'); break; }
    case 'night': B(x, y, w, d, 0, 500, 'oak'); B(x + w / 2 - 25, y + d / 2 - 25, 50, 50, 500, 700, 'metal'); B(x + w / 2 - 100, y + d / 2 - 100, 200, 200, 700, 900, 'lamp'); break;
    case 'bench': B(x, y, w, d, 0, 430, 'cloth'); break; case 'panel': B(x, y, w, d, 0, 1250, 'oak'); break;
    case 'wardrobe': { const m = Math.max(2, Math.round(w / 600)); B(x, y, w, d - 20, 0, 2350, 'oak'); for (let k = 0; k < m; k++) B(x + k * w / m + 8, y + d - 20, w / m - 16, 20, 60, 2330, 'white'); break; }
    case 'dresser': B(x, y, w, d, 550, 760, 'oak'); B(x + 20, y + 40, 60, d - 80, 0, 550, 'wood'); B(x + w - 80, y + 40, 60, d - 80, 0, 550, 'wood'); B(x + w * .2, y, w * .6, 30, 900, 1600, 'glass'); B(x + w / 2 - 170, y + d + 20, 340, 300, 0, 430, 'cloth'); break;
    case 'tv': if (d > 200) B(x, y, w, d, 0, 420, 'oak'); B(x + w * .12, y, w * .76, 60, 720, 1360, 'dark'); break;
    case 'desk': B(x, y, 50, d, 0, 720, 'wood'); B(x + w - 50, y, 50, d, 0, 720, 'wood'); B(x, y, w, d, 720, 760, 'oak'); B(x + w / 2 - 220, y + d * .3, 440, 30, 780, 1060, 'dark'); B(x + w / 2 - 220, y + d + 20, 440, 420, 60, 460, 'cloth'); B(x + w / 2 - 220, y + d + 400, 440, 50, 460, 900, 'cloth'); break;
    case 'books': for (let z = 0; z < 5; z++) { B(x, y, w, d, z * 400, z * 400 + 30, 'wood'); if (z < 4) B(x + 40, y + 30, w * (.5 + .1 * (z % 3)), d - 70, z * 400 + 30, z * 400 + 290, ['cloth', 'plant', 'oak', 'lamp'][z]); } B(x, y, w, d, 1600, 1630, 'wood'); break;
    case 'arm': B(x, y, w, 170, 0, 860, 'plant'); B(x, y + 170, 140, d - 170, 0, 620, 'plant'); B(x + w - 140, y + 170, 140, d - 170, 0, 620, 'plant'); B(x + 140, y + 170, w - 280, d - 190, 0, 430, 'plant'); break;
    case 'cot': B(x, y, w, d, 250, 480, 'sheet'); B(x, y, w, 30, 0, 950, 'white'); B(x, y + d - 30, w, 30, 0, 560, 'white'); B(x, y, 30, d, 0, 950, 'white'); B(x + w - 30, y, 30, d, 0, 950, 'white'); break;
    case 'tri': o.push({ pts: p.pts, z0: 0, z1: 1000, m: 'oak' }); } }
  return o;
}
function iso() {
  const pw = svg.clientWidth, ph = svg.clientHeight, { W, D } = R, q = ui.turn, H = 2700, cw = W / 2, cd = D / 2, a0 = [30, 120, 210, 300][q] * Math.PI / 180 + (ui.spin || 0), ca = Math.cos(a0), sa = Math.sin(a0), tl = .52, tz = .84;
  const V = (x, y, z) => { const X = x - cw, Y = y - cd, r = X * ca - Y * sa, f = X * sa + Y * ca; return [r, f * tl - z * tz]; }, dep = (x, y) => (x - cw) * sa + (y - cd) * ca;
  const all = [[0, 0], [W, 0], [W, D], [0, D]].flatMap(([x, y]) => [V(x, y, 0), V(x, y, H)]), x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0])), y0 = Math.min(...all.map(p => p[1])), y1 = Math.max(...all.map(p => p[1])), u = Math.max((x1 - x0) / (pw - 40), (y1 - y0) / (ph - 60));
  view = null; svg.setAttribute('viewBox', `${((x0 + x1) / 2 - pw * u / 2).toFixed(0)} ${((y0 + y1) / 2 - ph * u / 2 + 6 * u).toFixed(0)} ${(pw * u).toFixed(0)} ${(ph * u).toFixed(0)}`);
  const poly = (L, f, e = '') => `<path d="M${L.map(p => p.map(Math.round).join(' ')).join('L')}Z" fill="${f}" ${e}/>`, edge = `stroke="#3a4450" stroke-opacity=".35" stroke-width="${u}" stroke-linejoin="round"`;
  let s = poly([V(-100, -200, -60), V(W + 100, -200, -60), V(W + 100, D + 100, -60), V(-100, D + 100, -60)], '#3a4450') + poly([V(0, 0, 0), V(W, 0, 0), V(W, D, 0), V(0, D, 0)], '#e9d3b4', edge);
  let fl = ''; for (let y = 200; y < D; y += 200) { const a = V(0, y, 0), b = V(W, y, 0); fl += `M${a.map(Math.round)}L${b.map(Math.round)}`; } s += `<path d="${fl}" stroke="#c9ab82" stroke-width="${u}" fill="none"/>`;
  const wall = (p, n, nm) => { const vis = n[0] * sa + n[1] * ca > 0; const len = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), at = (t, z) => V(p[0][0] + (p[1][0] - p[0][0]) * t / len, p[0][1] + (p[1][1] - p[0][1]) * t / len, z), f = tint(MAT.wall, .82 + .2 * Math.abs(n[0] * ca - n[1] * sa)); let g = '';
    const hole = (a, b, z0, z1, m) => poly([at(a, z0), at(b, z0), at(b, z1), at(a, z1)], m, edge);
    if (vis) { g += poly([at(0, 0), at(len, 0), at(len, H), at(0, H)], f, edge); if (nm === 'top') { const a = R.win.c - R.win.w / 2, b = R.win.c + R.win.w / 2; g += hole(a - 60, b + 60, 640, 2360, '#ffffff') + hole(a, b, 700, 2300, MAT.glass) + hole(R.win.c - 20, R.win.c + 20, 700, 2300, '#ffffff') + hole(a - 260, a + 60, 60, 2480, '#d8cfc0') + hole(b - 60, b + 260, 60, 2480, '#d8cfc0'); } if (nm === R.door.wall) g += hole(R.door.c - 450, R.door.c + 450, 0, 2250, '#ffffff') + hole(R.door.c - 400, R.door.c + 400, 0, 2200, '#b98a5c'); if (nm === 'right' && R.suite) g += hole(R.suite.open.c - 450, R.suite.open.c + 450, 0, 2250, '#8d949c'); }
    else { g += poly([at(0, 0), at(len, 0), at(len, 90), at(0, 90)], '#ffffff', edge + ' fill-opacity=".85"'); if (nm === R.door.wall) g += poly([at(R.door.c - 400, 0), at(R.door.c + 400, 0), at(R.door.c + 400, 95), at(R.door.c - 400, 95)], '#b98a5c', edge); }
    return [vis, g]; };
  const walls = [wall([[0, 0], [W, 0]], [0, 1], 'top'), wall([[W, 0], [W, D]], [-1, 0], 'right'), wall([[0, D], [W, D]], [0, -1], 'bottom'), wall([[0, 0], [0, D]], [1, 0], 'left')];
  s += walls.filter(w => w[0]).map(w => w[1]).join(''); const b = P.items[0];
  if (b) { const c = [[-350, b.d * .42], [b.w + 350, b.d * .42], [b.w + 350, b.d + 330], [-350, b.d + 330]].map(p => toW(b.o, b.a, p[0], p[1])).map(p => V(clamp(p[0], 20, W - 20), clamp(p[1], 20, D - 20), 8)); s += poly(c, '#d5dde4', edge); }
  const O = []; for (const i of P.items) for (const k of solids(i)) { const pts = (k.pts || [[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.d], [k.x, k.y + k.d]]).map(p => toW(i.o, i.a, p[0], p[1])); let ar = 0; pts.forEach((p, j) => { const e = pts[(j + 1) % pts.length]; ar += p[0] * e[1] - e[0] * p[1]; }); if (ar < 0) pts.reverse(); const dd = pts.map(p => dep(p[0], p[1])), rr = pts.map(p => (p[0] - cw) * ca - (p[1] - cd) * sa); O.push({ pts, z0: k.z0, z1: k.z1, m: MAT[k.m], thin: /^(wardrobe|wardrobe2|books)$/.test(i.t) && b && dep(i.cx, i.cy) > dep(b.cx, b.cy) + 300, n: Math.min(...dd), f: Math.max(...dd), l: Math.min(...rr), r: Math.max(...rr) }); }
  // separating line between two footprints says which stands behind
  const behind = (a, b) => { if (a.r <= b.l + 1 || b.r <= a.l + 1) return 0; if (a.z1 <= b.z0 + 1 && !apart(a, b)) return 1; if (b.z1 <= a.z0 + 1 && !apart(a, b)) return -1; for (const [p, q, g] of [[a, b, 1], [b, a, -1]]) for (let i = 0; i < p.pts.length; i++) { const e = p.pts[i], h = p.pts[(i + 1) % p.pts.length], nx = h[1] - e[1], ny = e[0] - h[0], c = nx * e[0] + ny * e[1]; if (q.pts.every(t => t[0] * nx + t[1] * ny >= c - 60)) { const w = nx * sa + ny * ca; if (Math.abs(w) > 1) return w > 0 ? g : -g; } } return a.f + a.n < b.f + b.n ? 1 : -1; };
  const apart = (a, b) => [[a, b], [b, a]].some(([p, q]) => p.pts.some((e, i) => { const h = p.pts[(i + 1) % p.pts.length], nx = h[1] - e[1], ny = e[0] - h[0], c = nx * e[0] + ny * e[1]; return q.pts.every(t => t[0] * nx + t[1] * ny >= c - 60); }));
  const left = O.slice(), done = []; while (left.length) { let k = left.findIndex(a => left.every(b => a === b || behind(b, a) <= 0)); if (k < 0) { k = 0; for (let i = 1; i < left.length; i++) if (left[i].f + left[i].n < left[k].f + left[k].n) k = i; } done.push(left.splice(k, 1)[0]); }
  for (const o of done) { const n = o.pts.length; for (let i = 0; i < n; i++) { const p = o.pts[i], e = o.pts[(i + 1) % n], nx = e[1] - p[1], ny = p[0] - e[0], l = Math.hypot(nx, ny); if ((nx * sa + ny * ca) / l > .01) s += poly([V(...p, o.z0), V(...e, o.z0), V(...e, o.z1), V(...p, o.z1)], tint(o.m, .82 + .12 * ((nx * ca - ny * sa) / l)), edge + (o.thin ? ' fill-opacity=".16"' : '')); } s += poly(o.pts.map(p => V(...p, o.z1)), tint(o.m, 1.04), edge + (o.thin ? ' fill-opacity=".3"' : '')); }
  svg.innerHTML = s + walls.filter(w => !w[0]).map(w => w[1]).join('');
}

/* ---------- review ---------- */
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
const put = (e, h) => { if (e.__h !== h) { e.innerHTML = h; e.__h = h; } };
const btn = (a, t, x = '', dark = 0) => `<button type="button" class="btn${dark ? ' dark' : ''}" data-a="${a}" ${x}>${t}</button>`;
function live() { $('bpArea').textContent = `${fmt(R.W)} × ${fmt(R.D)} · ${m2(R.area)}`; $('bpScore').textContent = S.fail ? '0' : P.score; }
function sync() {
  const c = S.cfg; R = E.room(c); for (const [k, v, lo, hi] of [['W', c.W, ...E.LIM.W], ['D', c.D, c.suite ? 3700 : E.LIM.D[0], E.LIM.D[1]], ['Wn', c.win.w, E.LIM.win[0], Math.min(E.LIM.win[1], c.W - 400)]]) for (const e of [$('bp' + k), $('bp' + k + 'N')]) { e.min = lo; e.max = hi; if (document.activeElement !== e) e.value = v; }
  press('bpWho', S.who); press('bpWall', c.door.wall); press('bpSuite', c.suite ? 1 : 0); press('bpLevel', c.level); $('bpWall').querySelector('[data-v=right]').disabled = c.suite; $('bpBed').value = c.bed; live0(); list(); tiles();
}
const live0 = () => { $('bpArea').textContent = `${fmt(R.W)} × ${fmt(R.D)} · ${m2(R.area)}`; };
function list() {
  const all = ['wardrobe', 'wardrobe2', 'desk', 'tv', 'dresser', 'books', 'arm', 'cot', 'bench'].filter(t => !(S.cfg.suite && /^wardrobe/.test(t)));
  put($('bpList'), all.map(t => { const on = S.cfg.want.includes(t), i = P && P.items.find(q => q.t === t), b = t === 'bench' && P && P.items[0] && P.items[0].bench, lost = on && P && P.dropped.includes(t); let sm = '', tag = '';
    if (on && i) { const g = i.zones.length ? E.gap(R, P.items, i, 'f').mm : 0; sm = `${fmt(i.w)} × ${fmt(i.d)} mm${g ? `<br>Trống phía trước ${fmt(g)} mm` : ''}`; if (g) tag = g >= 900 ? '<span class="tag typ" style="background:var(--okbg);color:var(--ok)">Thoải mái</span>' : '<span class="tag typ">Đủ dùng</span>'; } else if (on && b) sm = 'Sâu 400 mm, sát cuối giường';
    if (lost) tag = '<span class="tag req">Không đủ chỗ</span>'; return `<div class="lpRow"><input type="checkbox" id="bpI${t}" data-t="${t}"${on ? ' checked' : ''}><label for="bpI${t}">${NAME[t]}<small>${sm}</small></label>${tag}</div>`; }).join(''));
}
function tiles() {
  for (const b of $('bpTiles').children) { const k = b.dataset.v, o = k === S.cfg.lay ? (S.fail ? { fail: 1 } : P) : thumbs[k]; b.setAttribute('aria-pressed', String(k === S.cfg.lay)); const sv = b.querySelector('svg'), key = o ? (o.fail ? 'f' : o.items.map(i => i.t + i.cx + i.cy + i.a).join()) + JSON.stringify([S.cfg.W, S.cfg.D, S.cfg.door, S.cfg.win, S.cfg.suite, S.cfg.bed]) : ''; if (o && sv.__k !== key) { sv.__k = key; mini(sv, R, o); }
    const e = b.querySelector('.bpS'); e.textContent = !o ? '…' : o.fail ? 'Không vừa' : o.score; e.className = 'bpS ' + (!o ? '' : o.fail || o.score < 70 ? 'bad' : o.score < 90 ? 'mid' : 'ok'); }
}
const li = (c, t, s) => `<li class="${c}"><i>${{ ok: '✓', ref: '!', bad: '✕', inf: 'i' }[c]}</i><div>${t}${s ? `<small>${s}</small>` : ''}</div></li>`;
/* the 2D and 3D tabs follow this room */
const subs = []; let told = '', ready = false;
const store = () => { try { localStorage.setItem('bedroomPlan', JSON.stringify({ t: pack(), k: Object.keys(S.pins) })); } catch (e) { /* storage may be closed */ } };
function tell() { if (S.fail || !P || !P.items.length) return; const k = JSON.stringify([S.cfg, S.who]) + P.items.map(i => [i.t, i.vid, i.cx, i.cy, i.a]).join(); if (k === told) return; told = k; const d = { cfg: copy(S.cfg), who: S.who, R, items: P.items, ways: P.ways, name: LAY[S.cfg.lay].n, no: KEYS.indexOf(S.cfg.lay) + 1 }; for (const f of subs) f(d); if (ready) store(); }
function review() {
  tell();
  live0(); list(); tiles(); const A = S.adv || {}, c = S.cfg, lv = E.LV[c.level], adv = [];
  $('bpScore').textContent = S.fail ? '0' : P.score; $('bpAlt').disabled = !S.alts || S.alts.length < 2;
  const n = P ? P.dropped.length : 0;
  put($('bpVerd'), S.fail ? '<b>Không vừa.</b> Phòng này quá nhỏ cho bố cục và cỡ giường đang chọn.' : n ? `<b>Thiếu chỗ.</b> Chưa đặt được: ${P.dropped.map(t => NAME[t].toLowerCase()).join(', ')}.` : P.score >= 90 ? '<b>Đạt.</b> Món nào cũng dùng được, lối đi thông suốt.' : P.score >= 75 ? '<b>Dùng được.</b> Còn vài chỗ chật, xem gợi ý bên dưới.' : '<b>Cần chỉnh.</b> Lối đi hoặc khoảng quanh giường chưa đủ.');
  if (!S.fail) { const hs = P.hs; put($('bpFacts'), [['Diện tích phòng', m2(R.area)], ['Người ngủ', people()], ['Hai bên giường', `${fmt(hs[1])} / ${fmt(hs[0])}`], ['Lối đi hẹp nhất', P.least >= 900 ? 'từ 900' : fmt(P.least)], ['Sàn còn trống', Math.round(P.open * 100) + ' %']].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')); }
  const best = KEYS.filter(k => k !== c.lay && A.six && A.six[k] && !A.six[k].fail).sort((a, b) => A.six[b].score - A.six[a].score)[0], now = S.fail ? 0 : P.score;
  if (best && A.six[best].score >= now + 8) adv.push(`<div class="lpCard cut"><b>Bố cục ${KEYS.indexOf(best) + 1}. ${LAY[best].n} hợp phòng này hơn</b><p>${A.six[best].score} điểm, hiện tại ${now} điểm.</p><div class="lpBtns">${btn('lay', 'Đổi sang bố cục này', `data-v="${best}"`, 1)}</div></div>`);
  if (S.fail || n) { const g = A.grow, L = g ? ['W', 'D'].filter(k => g[k]).map(k => btn('size', `${k === 'W' ? 'Rộng' : 'Sâu'} thêm ${fmt(g[k])} mm`, `data-k="${k}" data-e="${g[k]}"`)) : [];
    adv.push(`<div class="lpCard ${S.fail ? 'bad' : 'out'}"><b>${S.fail ? 'Phòng chưa đủ cho giường này' : `Không đủ chỗ: ${P.dropped.map(t => NAME[t]).join(', ')}`}</b><p>${!g ? 'Đang tính phương án…' : L.length ? 'Nới phòng để đủ mọi món:' : A.done ? 'Nới thêm 900 mm vẫn chưa đủ. Nên bớt đồ.' : 'Đang tính phương án…'}</p><div class="lpBtns">${L.join('')}${n ? btn('rm', 'Bỏ các món này') : ''}${A.bed ? btn('bed', `Đổi giường ${BEDN[A.bed]}`, `data-v="${A.bed}"`) : ''}</div></div>`); }
  if (!S.fail && P.winShut && c.lay !== 'win') adv.push('<div class="lpCard out"><b>Khó tới cửa sổ</b><p>Đồ đạc chắn lối tới cửa sổ. Kéo cửa sổ hoặc đồ sang bên.</p></div>');
  for (const q of A.add || []) adv.push(`<div class="lpCard add"><b>Còn chỗ cho: ${NAME[q.t]}</b><p>Thêm vào vẫn đạt ${q.plan.score} điểm.</p><div class="lpBtns">${btn('add', 'Thêm vào', `data-t="${q.t}"`, 1)}${btn('peek', ui.ghost && ui.ghost.t === q.t ? 'Thôi xem' : 'Xem trước', `data-t="${q.t}"`)}</div></div>`);
  if (A.cut) adv.push(`<div class="lpCard cut"><b>Phòng rộng hơn mức cần</b><p>Bớt ${fmt(A.cut.e)} mm chiều ${A.cut.k === 'W' ? 'rộng' : 'sâu'} vẫn đủ mọi món.</p><div class="lpBtns">${btn('size', 'Thu gọn', `data-k="${A.cut.k}" data-e="${-A.cut.e}"`)}</div></div>`);
  if (!adv.length) adv.push(`<div class="lpCard add"><b>${A.done ? 'Không cần chỉnh thêm' : 'Đang tìm chỗ cải thiện…'}</b><p>${A.done ? 'Thử kéo tường hoặc đổi người ở để so sánh.' : 'So sánh cả sáu bố cục cho phòng này.'}</p></div>`);
  put($('bpAdvice'), adv.join('')); checks(lv);
}
function checks(lv) {
  if (S.fail || !P || !P.items.length) { ['bpC1', 'bpC2', 'bpC3'].forEach(i => put($(i), li('bad', 'Chưa có mặt bằng để kiểm tra'))); return badges(); }
  const c = S.cfg, b = P.items[0], f = P.feng, hs = P.hs, w = P.items.filter(i => /^wardrobe/.test(i.t)).reduce((s, i) => s + i.w, 0) + (c.suite ? R.D - R.suite.wd - 100 : 0), pp = two() ? 2 : 1, guide = 'Tài liệu BED ROOM DESIGN, là khuyến nghị.', head = c.lay === 'isl' || c.lay === 'dia' ? 0 : E.WALLS && b.a % 180 ? R.D : R.W, A = [], B = [], C = [];
  A.push(li(R.area >= 9 ? 'ok' : 'bad', `Diện tích ${m2(R.area)} (từ 9 m²)`, 'QCVN 04:2021/BXD, 2.2.4.4, phòng ngủ căn hộ.'));
  A.push(li(Math.min(R.W, R.D) >= 3000 && Math.max(R.W, R.D) >= 3600 ? 'ok' : 'ref', `Phòng ${fmt(R.W)} × ${fmt(R.D)} mm (nên từ 3,000 × 3,600)`, guide));
  A.push(li(two() ? (hs[1] >= lv.side ? 'ok' : 'ref') : hs[0] >= lv.side ? 'ok' : 'ref', two() ? `Hai bên giường: ${fmt(hs[1])} và ${fmt(hs[0])} mm (từ ${lv.side})` : `Một bên giường: ${fmt(hs[0])} mm (từ ${lv.side})`, 'Từ 600 mm để lên xuống, 900 mm là thoải mái. Trị số thực hành.'));
  A.push(li(P.least >= lv.pass - 40 || P.least >= 580 ? 'ok' : 'bad', `Lối đi hẹp nhất ${P.least >= 900 ? 'từ 900' : fmt(P.least)} mm`, `Tính từ cửa tới từng món. Tài liệu gốc khuyên 900 mm.`));
  if (c.lay !== 'dia') A.push(li(P.side.f.mm >= 600 ? 'ok' : 'ref', `Cuối giường còn ${fmt(P.side.f.mm)} mm (từ 600)`, 'Trị số thực hành.'));
  if (head) A.push(li(head >= 2400 ? 'ok' : 'ref', `Tường đầu giường ${fmt(head)} mm (nên từ 2,400)`, guide));
  if (c.lay !== 'dia') A.push(li(P.nights >= pp ? 'ok' : 'ref', `Tab đầu giường: ${P.nights} cho ${pp} người`, ''));
  A.push(li(w >= pp * 750 ? 'ok' : 'ref', `Tủ áo ${fmt(w)} mm cho ${pp} người (từ ${fmt(pp * 750)})`, 'Mỗi người 750 mm, sâu 600 mm. Trị số thực hành.'));
  A.push(li('ok', `Cửa sổ rộng ${fmt(R.win.w)} mm: phòng có sáng và gió tự nhiên`, 'QCVN 04:2021/BXD, 2.2.4.4.'));
  B.push(li(f.axis ? 'ref' : 'ok', f.axis ? 'Cuối giường thẳng trục cửa' : 'Giường lệch trục cửa', f.axis ? 'Kéo cửa hoặc giường sang bên.' : ''));
  B.push(li(f.sees ? 'ok' : 'ref', f.sees ? 'Nằm trên giường nhìn thấy cửa' : 'Nằm trên giường khó thấy cửa', c.lay === 'door' ? 'Đặc điểm của bố cục cùng tường cửa.' : ''));
  B.push(li(f.win ? 'ref' : f.solid ? 'ok' : 'inf', f.win ? 'Đầu giường dưới cửa sổ: cần đầu giường cao, rèm dày' : f.solid ? 'Đầu giường tựa tường đặc' : c.lay === 'isl' ? 'Đầu giường tựa vách lửng' : 'Đầu giường tựa góc phòng'));
  B.push(li(f.mirror ? 'ref' : 'ok', f.mirror ? 'Gương trang điểm soi vào giường' : 'Không có gương soi vào giường'));
  if (c.suite) B.push(li(f.wc ? 'ref' : 'ok', f.wc ? 'Đầu giường chung tường với WC' : 'Đầu giường không chung tường với WC'));
  const t = techAt(), ac = t.find(q => q.k === 'ac'), k = q => t.filter(z => z.k === q).length;
  C.push(li('ok', `${k('sk')} vị trí ổ cắm: đầu giường${P.items.some(i => i.t === 'tv') ? ', tivi' : ''}${P.items.some(i => i.t === 'desk') ? ', bàn làm việc' : ''}${P.items.some(i => i.t === 'dresser') ? ', bàn trang điểm' : ''}`, 'Vị trí theo đồ đạc trên bản vẽ.'));
  C.push(li('ok', 'Công tắc đảo chiều: cạnh cửa và đầu giường', 'Tắt đèn mà không phải bước xuống giường.'));
  if (ac) C.push(li(ac.hit ? 'ref' : 'ok', ac.hit ? 'Điều hòa còn thổi về phía gối' : 'Điều hòa không thổi thẳng vào gối', 'Kỹ sư điều hòa chốt vị trí và công suất.'));
  C.push(li('inf', 'Đèn đọc sách gắn tường cao khoảng 1,500 mm', guide)); C.push(li('inf', 'Thanh rèm cao hơn khung cửa sổ từ 150 mm', guide));
  put($('bpC1'), A.join('')); put($('bpC2'), B.join('')); put($('bpC3'), C.join('')); badges();
}
function badges() { $('bpTabs').querySelectorAll('button').forEach(b => { const n = $(b.dataset.v).querySelectorAll('.ref,.bad').length, i = b.querySelector('i'); i.textContent = n || '✓'; i.className = n ? 'n' : 'ok'; }); }
let sayT = 0; function say(t) { $('bpSay').textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { $('bpSay').textContent = ''; }, 6000); }

/* ---------- moving walls, door, window and furniture ---------- */
const pt = e => { const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
function reshape(id, d, c0) { // d: distance moved in mm along the axis of the handle
  const c = copy(c0); d = snap(d); const L = E.LIM;
  if (id === 'win') c.win.c += d; else if (id === 'door') c.door.c += d;
  else if (id === 'left' || id === 'right') { const w = clamp(c0.W + (id === 'right' ? d : -d), ...L.W), e = w - c0.W; c.W = w; if (id === 'left') { c.win.c += e; if (c.door.wall === 'bottom') c.door.c += e; } }
  else { const z = clamp(c0.D + (id === 'bottom' ? d : -d), c.suite ? 3700 : L.D[0], L.D[1]), e = z - c0.D; c.D = z; if (id === 'top' && c.door.wall !== 'bottom') c.door.c += e; }
  return E.fix(c);
}
let queued = false; async function liveSolve() { if (queued) return; queued = true; await solve({ quick: true }); queued = false; if (drag && drag.again) { drag.again = false; liveSolve(); } }
svg.addEventListener('pointerdown', e => {
  if (demoOn || e.button) return; ui.kb = null; walkNo = 0;
  if (ui.iso) { drag = { k: 'spin', x: e.clientX, s: ui.spin || 0 }; svg.setPointerCapture(e.pointerId); return; }
  const h = e.target.closest('[data-h]'), f = e.target.closest('.lpFx'); if (!h && !f) return; const p = pt(e); e.preventDefault(); if (ui.ghost) { ui.ghost = null; draw(); }
  drag = h ? { k: 'wall', id: h.dataset.h, p, c0: copy(S.cfg), P0: P } : { k: 'fx', t: f.dataset.t, p, dx: 0, dy: 0 }; svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', e => {
  if (!drag) return; if (drag.k === 'spin') { ui.spin = drag.s + (e.clientX - drag.x) * .008; return iso(); }
  const q = pt(e), dx = q[0] - drag.p[0], dy = q[1] - drag.p[1]; if (!drag.moved && Math.hypot(dx, dy) < 5 * view.u) return;
  if (!drag.moved) { drag.moved = true; remember(); cancelAnimationFrame(anim); off = {}; }
  if (drag.k === 'fx') { drag.dx = dx; drag.dy = dy; return draw(); }
  const hx = drag.id === 'left' || drag.id === 'right' || (drag.id === 'win') || (drag.id === 'door' && S.cfg.door.wall === 'bottom'), c = reshape(drag.id, hx ? dx : dy, drag.c0), key = JSON.stringify(c); if (key === drag.key) return; drag.key = key;
  const w0 = R.W, d0 = R.D; S.cfg = c; R = E.room(c); const mx = drag.id === 'left' ? R.W - w0 : 0, my = drag.id === 'top' ? R.D - d0 : 0; ui.shift = [drag.id === 'left' ? drag.c0.W - c.W : 0, drag.id === 'top' ? drag.c0.D - c.D : 0];
  if (mx || my) { P = { ...P, items: P.items.map(i => ({ ...i, cx: i.cx + mx, cy: i.cy + my, o: [i.o[0] + mx, i.o[1] + my], blk: i.blk.map(b => E.shape(b.pts.map(p => [p[0] + mx, p[1] + my]))) })) }; for (const p of Object.values(S.pins)) { p.x += mx; p.y += my; } }
  draw(); live0(); $('bpW').value = $('bpWN').value = c.W; $('bpD').value = $('bpDN').value = c.D; if (queued) drag.again = true; else liveSolve();
});
async function drop() {
  const d = drag; if (!d) return; drag = null; if (d.k === 'spin') return; if (!d.moved) { draw(); return; }
  if (d.k === 'wall') { ui.shift = [0, 0]; view = null; no++; sync(); await solve(); return; }
  const i = P.items.find(q => q.t === d.t); if (!i) return draw(); const x = i.cx + d.dx, y = i.cy + d.dy; ui.fix0 = d.dx; ui.fix1 = d.dy; off = {}; off[d.t] = [d.dx, d.dy, 1]; draw(); off = {};
  const near = o => { const b = !o || o.fail ? null : o.items.find(q => q.t === d.t); return b ? Math.hypot(b.cx - x, b.cy - y) : 1e9; };
  if (d.t === 'bed') { // the bed may be pulled into another scheme
    const pin = { x, y, a: i.a }; let best = null; for (const k of [S.cfg.lay, ...KEYS.filter(k => k !== S.cfg.lay && k !== 'dia')]) { const o = await engine.run(0, 'solve', { ...copy(S.cfg), lay: k }, { quick: 1, pins: { bed: pin } }), e = near(o) + (k === S.cfg.lay ? 0 : 180); if (!best || e < best.e) best = { k, e }; }
    S.pins = { bed: pin }; if (best.k !== S.cfg.lay) { S.cfg.lay = best.k; say(`Đổi sang bố cục ${KEYS.indexOf(best.k) + 1}: ${LAY[best.k].n}`); }
  } else S.pins[d.t] = { x, y, a: nearWall(x, y, i) };
  const had = P.dropped.length; let o = await solve(); ui.fix0 = ui.fix1 = 0; if (o && !o.fail && o.dropped.length > had && d.t !== 'bed') { delete S.pins[d.t]; o = await solve(); say('Chỗ đó chắn lối đi. Đã đưa về chỗ dùng được.'); return; } if (o && !o.fail) { const e = near(o.plans[0]); if (e > 500 && d.t !== 'bed') say('Chỗ đó vướng lối đi hoặc đồ khác. Đã đặt vào chỗ gần nhất còn dùng được.'); }
}
const nearWall = (x, y) => [[y, 0], [R.W - x, 90], [R.D - y, 180], [x, 270]].sort((a, b) => a[0] - b[0])[0][1];
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
let kbT = 0; svg.addEventListener('keydown', e => { const h = e.target.closest('[data-h]'); if (!h || demoOn) return; if (e.key === 'Tab') { ui.kb = null; return; } const D = { ArrowLeft: [-1, 'x'], ArrowRight: [1, 'x'], ArrowUp: [-1, 'y'], ArrowDown: [1, 'y'] }[e.key], q = handles().find(k => k.id === h.dataset.h); if (!D || !q || D[1] !== q.ax) return;
  e.preventDefault(); if (!kbT) remember(); ui.kb = q.id; S.cfg = reshape(q.id, D[0] * (e.shiftKey ? 200 : 50), S.cfg); R = E.room(S.cfg); view = null; draw(); live0(); clearTimeout(kbT); kbT = setTimeout(() => { kbT = 0; sync(); solve(); }, 250); });

/* ---------- a figure walks to each piece ---------- */
async function walk() {
  if (demoOn || drag || S.fail) return; if (walkNo) { walkNo = 0; return; } if (ui.iso) setIso(false); const me = walkNo = performance.now(), b = $('bpWalk'); b.setAttribute('aria-pressed', 'true'); const end = () => { const g = $('bpDot'); if (g) g.remove(); if (walkNo === me) walkNo = 0; b.setAttribute('aria-pressed', 'false'); };
  if (still.matches) { const w = ui.ways; ui.ways = true; draw(); say('Lối đi từ cửa tới từng món'); setTimeout(() => { ui.ways = w; draw(); end(); }, 5000); return; }
  $('bpFig').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); let nb = 0;
  for (const w of P.ways) { const T = w.pts, seg = T.slice(1).map((q, i) => Math.hypot(q[0] - T[i][0], q[1] - T[i][1])), len = seg.reduce((a, c) => a + c, 0), ms = Math.max(800, len / 3), t0 = performance.now(); say((w.t === 'bed' ? (nb++ ? 'Bên kia giường' : 'Tới giường') : w.t === 'suite' ? 'Vào phòng thay đồ và WC' : 'Tới ' + NAME[w.t].toLowerCase()) + (w.w >= 900 ? ': lối từ 900 mm' : `: lối ${fmt(w.w)} mm`));
    await new Promise(done => { const step = now => { if (walkNo !== me || drag || !view) return done(); const k = Math.min(1, (now - t0) / ms); let d = len * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2), i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const a = T[i], c = T[i + 1], e = seg[i] ? d / seg[i] : 0, at = [a[0] + (c[0] - a[0]) * e, a[1] + (c[1] - a[1]) * e], u = view.u; let g = $('bpDot'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'bpDot'; g.setAttribute('pointer-events', 'none'); svg.appendChild(g); }
      g.innerHTML = `<polyline points="${[...T.slice(0, i + 1), at].map(q => q.map(Math.round).join()).join(' ')}" fill="none" stroke="var(--red)" stroke-width="${3 * u}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${u} ${7 * u}"/><circle cx="${at[0]}" cy="${at[1]}" r="${14 * u}" fill="var(--red)" stroke="var(--bg)" stroke-width="${2 * u}"/>${man(at[0], at[1] - 9 * u, 17 * u, '#fff')}`; k < 1 ? requestAnimationFrame(step) : setTimeout(done, 450); }; requestAnimationFrame(step); });
    if (walkNo !== me || drag) break; }
  end();
}
/* shows the gesture on the drawing itself */
async function demo() {
  if (demoOn || drag) return; if (ui.iso) setIso(false); walkNo = 0; demoOn = true; $('bpFig').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); const c0 = copy(S.cfg), P0 = P, h = handles().find(q => q.id === 'right'), wait = ms => new Promise(r => setTimeout(r, ms)), n0 = no; view = view || computeView();
  const go = async (to, t) => { say(t); const from = S.cfg.W, steps = still.matches ? 1 : 14; for (let i = 1; i <= steps; i++) { S.cfg = reshape('right', from + (to - from) * i / steps - c0.W, c0); R = E.room(S.cfg); ui.hand = [R.W + 50, h.y]; draw(); live0(); if (i % 5 === 0 || i === steps) await solve({ quick: true }); await wait(35); } };
  ui.hand = [h.x, h.y]; draw(); await wait(500); const out = Math.min(c0.W + 800, 6500); await go(out, 'Kéo tay nắm đỏ ra ngoài: phòng rộng thêm'); await wait(600); await go(Math.max(2700, c0.W - 500), 'Đẩy vào trong: đồ đạc tự nhường chỗ'); await wait(700); await go(c0.W, 'Thả tay, bộ bố trí chọn chỗ tốt nhất');
  ui.hand = null; S.cfg = c0; R = E.room(c0); demoOn = false; sync(); solve();
}
function bestTurn() { const tall = P.items.filter(i => /wardrobe|books/.test(i.t)), b = P.items[0]; return [0, 1, 2, 3].map(q => { const a = [30, 120, 210, 300][q] * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), d = i => (i.cx - R.W / 2) * sa + (i.cy - R.D / 2) * ca; return [tall.reduce((s, i) => s + (b && d(i) > d(b) + 300 ? 3 : 0), 0) + (ca > 0 ? 0 : 2) + q * .1, q]; }).sort((x, y) => x[0] - y[0])[0][1]; }
function setIso(v) { ui.iso = v; if (v && P) { ui.turn = bestTurn(); ui.spin = 0; } $('bpIso').setAttribute('aria-pressed', String(v)); $('bpTurn').hidden = !v; view = null; svg.classList.toggle('iso', v); $('bpHint').textContent = v ? 'Kéo ngang để xoay phòng.' : 'Kéo tay nắm đỏ để dời tường, kéo món đồ để đổi chỗ.'; draw(); }

/* ---------- buttons ---------- */
const act = (id, f) => $(id).addEventListener('click', f), seg = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) f(b.dataset.v, b); });
const change = (f, o = {}) => { remember(); f(S.cfg); S.cfg = E.fix(S.cfg); if (!o.pins) S.pins = {}; view = null; walkNo = 0; sync(); return solve(o); };
$('bpTiles').innerHTML = KEYS.map((k, i) => `<button type="button" class="btn upPlan" data-v="${k}" aria-pressed="false"><svg aria-hidden="true"></svg><span><b>${i + 1}. ${LAY[k].n}</b></span><span class="bpS">…</span></button>`).join('');
seg('bpTiles', k => change(c => { c.lay = k; }, { fresh: true }));
seg('bpWho', k => change(c => { S.who = k; const w = WHO[k]; c.bed = w.bed; c.want = w.want.filter(t => !(c.suite && /^wardrobe/.test(t))); c.level = w.level; }, { fresh: true }));
seg('bpWall', w => change(c => { c.door = { wall: w, c: w === 'bottom' ? c.W - 600 : c.D - 600 }; }, { fresh: true }));
seg('bpSuite', v => change(c => { c.suite = v === '1'; if (c.suite) { c.want = c.want.filter(t => !/^wardrobe/.test(t)); if (c.door.wall === 'bottom') c.door.c = Math.min(c.door.c, 600); c.D = Math.max(c.D, 3900); } else if (!c.want.includes('wardrobe')) c.want.unshift('wardrobe'); }, { fresh: true }));
seg('bpLevel', v => change(c => { c.level = v; }));
$('bpBed').innerHTML = Object.keys(BEDS).map(k => `<option value="${k}">${BEDN[k]} × ${fmt(BEDS[k][1])} mm</option>`).join(''); $('bpBed').addEventListener('change', e => change(c => { c.bed = e.target.value; }));
for (const [k, f] of [['W', (c, v) => { if (c.door.wall === 'bottom' && c.door.c > c.W / 2) c.door.c += v - c.W; c.win.c += (v - c.W) / 2; c.W = v; }], ['D', (c, v) => { if (c.door.wall !== 'bottom' && c.door.c > c.D / 2) c.door.c += v - c.D; c.D = v; }], ['Wn', (c, v) => { c.win.w = v; }]]) { let t = 0;
  const go = v => { if (!t) remember(); f(S.cfg, v); S.cfg = E.fix(S.cfg); R = E.room(S.cfg); view = null; draw(); live0(); clearTimeout(t); t = setTimeout(() => { t = 0; sync(); solve(); }, 220); };
  $('bp' + k).addEventListener('input', e => { $('bp' + k + 'N').value = e.target.value; go(+e.target.value); }); $('bp' + k + 'N').addEventListener('change', e => { const v = clamp(+e.target.value || +e.target.min, +e.target.min, +e.target.max); e.target.value = v; $('bp' + k).value = v; go(v); }); }
$('bpList').addEventListener('change', e => { const t = e.target.dataset.t; if (!t) return; const on = e.target.checked; change(c => { c.want = c.want.filter(k => k !== t); if (on) c.want.push(t); delete S.pins[t]; }, { pins: 1 }); });
act('bpBest', () => change(() => {}, { fresh: true }));
act('bpUndo', () => { const t = undo.pop(); if (t) { drag = null; restore(t); } });
act('bpReset', () => { const w = S.who; remember(); S.cfg = preset(S.cfg.lay, w); S.pins = {}; view = null; sync(); solve({ fresh: true }); });
act('bpAlt', () => { if (!S.alts || S.alts.length < 2) return; remember(); S.alt = ((S.alt || 0) + 1) % S.alts.length; take(S.alts[S.alt]); say(`Phương án ${S.alt + 1} / ${S.alts.length}: ${P.score} điểm`); review(); });
act('bpWalk', walk); act('bpDemo', demo); act('bpIso', () => setIso(!ui.iso)); act('bpTurn', () => { ui.turn = (ui.turn + 1) % 4; ui.spin = 0; draw(); });
for (const [id, k] of [['bpLw', 'ways'], ['bpLz', 'zones'], ['bpLg', 'gaps'], ['bpLd', 'dims'], ['bpLt', 'tech']]) act(id, () => { ui[k] = !ui[k]; $(id).setAttribute('aria-pressed', String(ui[k])); if (ui.iso) setIso(false); view = null; draw(); });
$('bpAdvice').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, t = b.dataset.t;
  if (a === 'peek') { const q = S.adv.add.find(z => z.t === t); ui.ghost = ui.ghost && ui.ghost.t === t ? null : q; if (ui.iso) setIso(false); draw(); review(); if (ui.ghost) $('bpFig').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (a === 'lay') change(c => { c.lay = b.dataset.v; }, { fresh: true }); else if (a === 'add') change(c => { c.want.push(t); }, { pins: 1 }); else if (a === 'rm') change(c => { c.want = c.want.filter(k => !P.dropped.includes(k)); }, { pins: 1 }); else if (a === 'bed') change(c => { c.bed = b.dataset.v; });
  else if (a === 'size') change(c => { const k = b.dataset.k, v = +b.dataset.e; if (k === 'W' && c.door.wall === 'bottom' && c.door.c > c.W / 2) c.door.c += v; c[k] += v; }); });
seg('bpTabs', v => { press('bpTabs', v); document.querySelectorAll('#layouts .upList').forEach(l => { l.hidden = l.id !== v; }); });
const goView = v => { press('bpView', v); $('bpView').querySelectorAll('button').forEach(b => { $(b.dataset.v).hidden = b.dataset.v !== v; }); if (v === 'bpB') cards(); }; seg('bpView', goView);

/* ---------- comparing the six schemes at their sample size ---------- */
async function cards() {
  const box = $('bpCards'); if (box.children.length) return;
  box.innerHTML = KEYS.map((k, i) => { const L = LAY[k]; return `<article class="lay"><h3>${i + 1}. ${L.n}</h3><div class="bpM"><svg role="img" aria-label="Mặt bằng mẫu ${L.n}" data-k="${k}"></svg></div><p>${L.d}</p><dl><dt>Phòng mẫu</dt><dd>${fmt(L.size[0])} × ${fmt(L.size[1])} mm</dd><dt>Phòng nhỏ nhất</dt><dd>${L.min} mm</dd></dl><ul>${L.pro.map(x => `<li class="y">${x}</li>`).join('')}${L.con.map(x => `<li class="n">${x}</li>`).join('')}</ul><button type="button" class="btn" data-v="${k}">Thử bố cục này</button></article>`; }).join('');
  box.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; remember(); S.cfg = preset(b.dataset.v, S.who); S.pins = {}; view = null; goView('bpA'); sync(); solve({ fresh: true }); $('bpView').scrollIntoView({ block: 'start' }); });
  for (const s of box.querySelectorAll('svg')) { const c = preset(s.dataset.k, 'couple'), o = await engine.run(1, 'solve', c, {}); mini(s, E.room(c), o || await engine.run(1, 'solve', c, {})); }
}

/* ---------- saving and sharing ---------- */
const INK = { bg: '#ffffff', paper: '#f6f8fa', ink: '#14181f', mute: '#56606d', line: '#d5dbe2', red: '#c8191e', blue: '#0469a8', amber: '#b45f06', amberbg: '#fdf0dc', redbg: '#fde5e5', bluebg: '#e2f0fa', ok: '#1d6b3f', okbg: '#e1f3e8', bldg: '#d7eaf7' };
function sheet() { cancelAnimationFrame(anim); off = {}; ui.ghost = null; draw(true); const c = svg.cloneNode(true), v = svg.viewBox.baseVal, b = [v.x, v.y, v.width, v.height]; draw(); ['id', 'class', 'style', 'tabindex'].forEach(a => c.removeAttribute(a)); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', Math.round(b[2] / 5)); c.setAttribute('height', Math.round(b[3] / 5)); c.setAttribute('font-family', 'Arial, Helvetica, sans-serif'); const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); bg.setAttribute('x', b[0]); bg.setAttribute('y', b[1]); bg.setAttribute('width', b[2]); bg.setAttribute('height', b[3]); bg.setAttribute('fill', '#ffffff'); c.insertBefore(bg, c.firstChild); return { w: b[2], h: b[3], txt: new XMLSerializer().serializeToString(c).replace(/var\(--(\w+)\)/g, (_, k) => INK[k] || '#000') }; }
const save = (b, x) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `phong-ngu-${S.cfg.lay}-${S.cfg.W}x${S.cfg.D}.${x}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
act('bpSvg', () => save(new Blob([sheet().txt], { type: 'image/svg+xml' }), 'svg'));
act('bpPng', () => { const x = sheet(), i = new Image(), k = 2400 / Math.max(x.w, x.h); i.onload = () => { const c = document.createElement('canvas'); c.width = x.w * k; c.height = x.h * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); c.toBlob(b => save(b, 'png')); }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x.txt); });
function pack() { const c = S.cfg, x = { l: c.lay, s: [c.W, c.D], d: [c.door.wall, c.door.c], n: [c.win.c, c.win.w], m: c.suite ? 1 : 0, b: c.bed, v: c.level, w: c.want, h: S.who, p: !S.fail && P ? P.items.map(i => [i.t, Math.round(i.cx), Math.round(i.cy), i.a, i.vid]) : [] }; return btoa(JSON.stringify(x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unpack(t) { try { const x = JSON.parse(atob(String(t).slice(0, 3000).replace(/-/g, '+').replace(/_/g, '/'))), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), N = (v, d) => Number.isFinite(v) ? clamp(v, 0, 9000) : d; if (!KEYS.includes(x.l) || !Array.isArray(x.s)) return null; const h = typeof x.h === 'string' && own(WHO, x.h) ? x.h : 'couple', d = Array.isArray(x.d) ? x.d : [], n = Array.isArray(x.n) ? x.n : [];
  const c = E.fix({ lay: x.l, W: N(x.s[0], 3600), D: N(x.s[1], 3800), door: { wall: ['bottom', 'left', 'right'].includes(d[0]) ? d[0] : 'bottom', c: N(d[1], 3000) }, win: { c: N(n[0], 1800), w: N(n[1], 1800) }, suite: !!x.m, bed: typeof x.b === 'string' && own(BEDS, x.b) ? x.b : 'queen', level: x.v === 'comfort' ? 'comfort' : 'min', want: [...new Set(Array.isArray(x.w) ? x.w : [])].filter(t => typeof t === 'string' && t !== 'bed' && own(NAME, t)) }), pins = {};
  for (const q of (Array.isArray(x.p) ? x.p : []).slice(0, 12)) if (Array.isArray(q) && typeof q[0] === 'string' && own(NAME, q[0]) && q.slice(1, 4).every(Number.isFinite)) pins[q[0]] = { x: q[1], y: q[2], a: q[3], v: typeof q[4] === 'string' ? q[4].slice(0, 12) : undefined }; return { cfg: c, who: h, pins }; } catch (e) { return null; } }
act('bpLink', async () => { const url = location.origin + location.pathname + '?room=' + pack() + '#layouts', ok = 'Đã chép liên kết. Mở ra đúng phòng này.'; try { await navigator.clipboard.writeText(url); say(ok); } catch (e) { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); let y = false; try { y = document.execCommand('copy'); } catch (x) { /* blocked */ } t.remove(); say(y ? ok : 'Trình duyệt chặn việc sao chép.'); } });
{ const box = document.querySelector('#layouts .lp'), b = $('bpFull'); if (!document.fullscreenEnabled || !box.requestFullscreen) b.hidden = true; else { b.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen().catch(() => {})); document.addEventListener('fullscreenchange', () => { b.setAttribute('aria-pressed', String(document.fullscreenElement === box)); view = null; draw(); }); } }
const hand = tab => { const p = window.BedroomPage; if (p) p.show(tab); }; act('bpGo2', () => hand('plan')); act('bpGo3', () => hand('view3d'));
new ResizeObserver(() => { if (S && svg.clientWidth) { view = null; draw(); } }).observe(svg);
window.BedPlanner = { state: () => S, plan: () => P, pack, unpack, ui, draw, on: f => { subs.push(f); told = ''; if (P && P.items.length && !S.fail) tell(); }, pick: lay => change(c => { c.lay = lay; }, { fresh: true }), names: LAY, kit: { shell, art, place, DEFS, man, rect, solids, MAT, fmt } };
/* a link opens its own room; otherwise the room left last time comes back, with only the pieces placed by hand held in place */
(async () => { const t = new URLSearchParams(location.search).get('room'); let z = t && unpack(t), k = null; if (!z) try { const q = JSON.parse(localStorage.getItem('bedroomPlan') || 'null'); if (q && (z = unpack(q.t))) k = Array.isArray(q.k) ? q.k : []; } catch (e) { /* same */ }
  if (z) { S = { cfg: z.cfg, who: z.who, pins: z.pins, alt: 0, alts: [] }; sync(); await solve({ fresh: true }); if (k) for (const n of Object.keys(S.pins)) if (!k.includes(n)) delete S.pins[n]; } else await start('cen'); ready = true; store(); })();
})();
