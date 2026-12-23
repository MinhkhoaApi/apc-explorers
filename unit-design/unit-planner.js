/* Unit layout planner: fourteen apartments (types A to E, 25 to 250 m²) that rearrange when a wall moves.
   The rules live in unit-engine.js (rooms, furniture, routes) and layout-engine.js (bathroom). Texts are English; vi.json and zh.json hold the translations. */
(function () {
'use strict';
const U = window.UnitEngine, { PLANS, CODE, WANT, ITEMS, SEED, EXT, build, areaOf, sized, sizeOf, limitOf, routes, measure, clamp, snap, isH, fix } = U, wet = id => U.isBath(null, id);
const $ = id => document.getElementById(id), fmt = v => Math.round(v).toLocaleString('en-US'), J = JSON.stringify, copy = o => JSON.parse(J(o));
const still = matchMedia('(prefers-reduced-motion:reduce)');
const ALL = { study: ['desk', 'desk2', 'books', 'arm'], office: ['desk', 'desk2', 'books', 'arm'], store: ['rack', 'rack2', 'washer'], closet: ['wardrobe', 'wardrobe2', 'dresser'], altar: ['altar', 'books', 'arm'], single: ['bed', 'wardrobe', 'desk', 'dresser'], double: ['bed', 'wardrobe', 'desk', 'dresser', 'tv', 'crib'], open: ['counter', 'fridge', 'dining', 'sofa', 'tv', 'arm', 'arm2', 'shelf', 'books', 'washer', 'desk', 'desk2'], studio: ['bed', 'wardrobe', 'counter', 'fridge', 'dining', 'sofa', 'tv', 'shelf', 'washer', 'desk'], bath: ['toilet', 'sink', 'shower', 'bathtub', 'washer'] };
const WETN = { toilet: 'WC', sink: 'Basin', shower: 'Shower', bathtub: 'Bathtub', washer: 'Washer' };
const nameOf = (t, id) => wet(id) ? WETN[t] : ITEMS[t].label;
const KEY = ['A25', 'A35', 'A37', 'A50', 'B25', 'B37', 'B50', 'C75', 'C98', 'C100', 'D180', 'D250', 'E70', 'E115'];
/* layout, generations it suits */
const TYPE = { A25: ['Studio', 1], A35: ['1 bedroom', 1], A37: ['2 bedrooms', 2], A50: ['3 bedrooms', 2], B25: ['Studio', 1], B37: ['2 bedrooms', 2], B50: ['3 bedrooms', 2], C75: ['2 bedrooms', 2], C98: ['3 bedrooms', 3], C100: ['Dual key', 3], D180: ['4 bedrooms + 1', 3], D250: ['5 bedrooms + 1', 3], E70: ['2 bedrooms + study corner', 2], E115: ['3 bedrooms + 1', 3] };
const ERA = { D: 'Largest today', E: '2027–2031' };
const USE = { study: 'Study', office: 'Work room', store: 'Store', closet: 'Dressing room', altar: 'Worship room' };
const SIZE = k => ({ 37: '37.5' })[k.slice(1)] || k.slice(1);
const lastOf = p => U.masterOf(p);
const wantOf = (p, r) => r.id === 'sub' ? [...WANT.sub] : r.id === 'open' ? (!U.bigOf(p) ? [...WANT[r.kind]] : U.dualOf(p) ? ['counter', 'fridge', 'dining', 'sofa', 'tv'] : [...WANT.open, 'tv', ...(p.common || []), ...(U.peopleOf(p) > 4 ? ['arm'] : []), ...(U.peopleOf(p) > 6 ? ['arm2'] : [])]) : r.id === 'wic' ? (areaOf(r) < (p.fam === 'H' ? 4.6 : 4.35) ? ['wardrobe'] : ['wardrobe', 'wardrobe2']) : r.id === lastOf(p) && r.kind === 'double' ? ['bed', areaOf(B.rooms.find(k => k.id === 'wic')) < (p.fam === 'H' ? 4.6 : 4.35) ? 'wardrobe' : 'dresser'] : [...WANT[r.kind]];

let walkNo = 0, S = null, B = null, view = null, drag = null, anim = 0, off = {}, flow = null;
const ui = { zones: false, dims: true, flow: false, struct: true, names: true, shift: [0, 0], frozen: false, ghost: null, busy: 0 };
const undo = [], advice = new Map();

/* ---------- engine in a worker; plans first, suggestions when idle ---------- */
const engine = (() => {
  let worker = null, seq = 0, running = false;
  const wait = new Map(), queue = [], die = () => { worker = null; for (const [, w] of wait) w(undefined); wait.clear(); };
  try {
    const src = [...document.scripts].map(s => s.src).find(s => /unit-engine\.js/.test(s));
    worker = new Worker(src);
    worker.onmessage = e => { const w = wait.get(e.data.id); wait.delete(e.data.id); if (w) w(e.data.err ? null : e.data.out); };
    worker.onerror = e => { if (e.preventDefault) e.preventDefault(); die(); };
  } catch (e) { worker = null; }
  const exec = j => new Promise(r => { if (worker) { const id = ++seq; wait.set(id, r); worker.postMessage({ id, op: j.op, args: j.args }); } else setTimeout(() => r(U.OPS[j.op](...j.args)), 0); });
  const pump = async () => { if (running) return; running = true; while (queue.length) { queue.sort((a, b) => a.p - b.p); const j = queue.shift(); let o = await exec(j); if (o === undefined) o = await exec(j); j.done(o); } running = false; };
  return { run: (p, op, ...args) => new Promise(done => { queue.push({ p, op, args, done }); pump(); }), drop: () => { for (let i = queue.length; i--;) if (queue[i].p) { queue[i].done(null); queue.splice(i, 1); } } };
})();

/* ---------- state ---------- */
const AIR = ['loggia', 'yard', 'mlog'], inside = () => B.rooms.filter(r => r.kind !== 'foyer' && !AIR.includes(r.kind));
const roomOf = id => B.rooms.find(r => r.id === id);
const org = r => [Math.min(...r.rects.map(q => q[0])), Math.min(...r.rects.map(q => q[1]))];
const box = r => [...org(r), Math.max(...r.rects.map(q => q[2])), Math.max(...r.rects.map(q => q[3]))];
const mainId = c => U.masterOf(c) || ['r6', 'r5', 'r4', 'r3', 'r2', 'r1', 'r0'].find(k => c.beds[+k[1]] === 'double' && k !== c.elder && !U.gone(c, k));
const nameRoom = r => r.kind === 'double' && r.id !== U.masterOf(S.cfg) && S.cfg.was && S.cfg.was.some(z => z.keep === r.id) ? 'Merged bedroom' : r.id === 'wic' ? 'Walk-in closet' : USE[r.kind] ? USE[r.kind] : r.id === 'bath' ? 'Bathroom' : r.id === 'bath2' ? 'Master bathroom' : r.host && r.host === S.cfg.elder && r.id !== 'sbath' ? 'Grandparents’ bathroom' : r.id === 'bath4' ? 'Bathroom of bedroom 5' :  r.id === 'sbath' ? 'Studio bathroom' : r.id === 'sub' ? 'Grandparents’ studio' : r.id === 'foyer' ? 'Shared foyer' : r.id === S.cfg.elder ? 'Grandparents’ bedroom' : r.kind === 'studio' ? 'Living, sleeping, kitchen' : r.kind === 'open' ? 'Living, dining, kitchen' : r.id === mainId(S.cfg) ? (U.bigOf(S.cfg) ? 'Master bedroom' : 'Main bedroom') : 'Bedroom ' + (+r.id.slice(1) + 1);
const remember = () => { undo.push(J(S)); if (undo.length > 50) undo.shift(); $('upUndo').disabled = false; };
function start(plan, code) {
  if (S) remember();
  const c = copy(PLANS[plan]); if (code) Object.assign(c, copy(CODE[plan]));
  Object.assign(c, { doorPos: {}, winPos: {}, doorSwing: {} });
  const lv = S ? S.level : 'min', dm = S ? S.doorMode : 'auto';
  S = { plan, code: !!code, cfg: c, level: lv, doorMode: dm, sel: S && S.plan === plan ? S.sel : 'open', rooms: {} };
  B = build(c);
  for (const r of B.rooms) S.rooms[r.id] = { want: wantOf(c, r), items: [], dropped: [], pins: {}, key: '', o: org(r) };
  off = {}; ui.ghost = null; view = null; walkNo = 0;
  { const strip = $('upPlans'), k = strip.querySelector(`[data-p="${plan}"]`); if (k && strip.scrollWidth > strip.clientWidth + 4) strip.scrollTo({ left: k.offsetLeft - strip.offsetLeft - 16, behavior: still.matches ? 'auto' : 'smooth' }); }
  return solveAll({ fresh: true });
}
function moveItem(f, dx, dy) {
  if (!dx && !dy) return f;
  const m = r => [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy], hz = isH(f.dir);
  return { ...f, x: f.x + dx, x1: f.x1 + dx, cx: f.cx + dx, y: f.y + dy, y1: f.y1 + dy, cy: f.cy + dy, at: f.at + (hz ? dy : dx), a: f.a + (hz ? dx : dy), b: f.b.map(m), parts: f.parts.map(p => ({ ...p, r: m(p.r) })), acc: f.acc.map(n => ({ ...n, alts: n.alts.map(q => q.d === 'up' || q.d === 'down' ? { ...q, o: q.o + dy, s0: q.s0 + dx, s1: q.s1 + dx } : { ...q, o: q.o + dx, s0: q.s0 + dy, s1: q.s1 + dy }) })) };
}
/* walls moved: rooms that only shifted take their furniture along; in resized rooms pieces stay with the nearer wall until the engine answers */
function reshape(cfg) {
  const old = B; S.cfg = cfg; B = build(cfg);
  for (const r of B.rooms) {
    const q = S.rooms[r.id], o0 = q.o, o1 = org(r), was = old.rooms.find(k => k.id === r.id), b0 = box(was), b1 = box(r), dW = (b1[2] - b1[0]) - (b0[2] - b0[0]), dH = (b1[3] - b1[1]) - (b0[3] - b0[1]);
    if (wet(r.id)) q.items = q.items.map(f => { const g = { ...f }; if (f.x + f.w / 2 > (b0[2] - b0[0]) / 2) g.x += dW; if (f.y + f.h / 2 > (b0[3] - b0[1]) / 2) g.y += dH; return g; });
    else q.items = q.items.map(f => moveItem(f, o1[0] - o0[0] + (f.cx - o0[0] > (b0[2] - b0[0]) / 2 ? dW : 0), o1[1] - o0[1] + (f.cy - o0[1] > (b0[3] - b0[1]) / 2 ? dH : 0)));
    if (dW || dH) q.pins = {};
    if (q.clearAt) q.clearAt = [q.clearAt[0] + o1[0] - o0[0] + dW / 2, q.clearAt[1] + o1[1] - o0[1] + dH / 2];
    q.o = o1;
  }
}
/* what the answer for a room depends on, wherever the room stands */
function keyOf(r) {
  const o = org(r), q = S.rooms[r.id], rel = r.rects.map(k => [k[0] - o[0], k[1] - o[1], k[2] - o[0], k[3] - o[1]]);
  return J([rel, q.want, q.pins, S.level, S.doorMode, r.id === 'open' ? [B.rooms.filter(k => wet(k.id)).map(k => k.rects), r.stub, r.wins, r.entry] : 0, B.rooms.filter(k => k.door && (k.host || 'open') === r.id).map(k => [k.door.wall, k.door.a, k.door.w, k.door.at])]);
}
let solveNo = 0, adviseNo = 0;
/* rooms that other doors open into are solved after those doors are set */
const rank = r => r.id === 'open' ? 2 : B.rooms.some(k => k.host === r.id) ? 1 : 0;
async function solveAll({ live = false, fresh = false, force = null } = {}) {
  const no = ++solveNo; adviseNo++; engine.drop();
  $('upFig').setAttribute('aria-busy', 'true');
  let changed = false;
  for (const r0 of inside().sort((a, b) => rank(a) - rank(b))) {
    const id = r0.id, q = S.rooms[id], k = keyOf(roomOf(id));
    if (k === q.key && force !== id) continue;
    const bx = box(roomOf(id)), bw = bx[2] - bx[0], bh = bx[3] - bx[1];
    let prev = fresh ? null : wet(id) ? Object.fromEntries(q.items.map(f => [f.type, { wall: f.wall, u: f.cx / bw, v: f.cy / bh, vid: f.vid }])) : Object.fromEntries(q.items.map(f => [f.t, { dir: f.dir, vid: f.vid, u: (f.cx - bx[0]) / bw, v: (f.cy - bx[1]) / bh }]));
    if (fresh && SEED[S.plan] && id === 'open' && !S.cfg.entry) prev = SEED[S.plan];
    const opt = { prev, stick: fresh ? 1.5 : live ? 1.4 : .8, level: S.level, door: S.doorMode, pin: absPins(id), beam: live ? 50 : 120, strong: live ? 0 : 300, alts: live ? 1 : 4 };
    const r = await engine.run(0, 'arrange', S.cfg, id, q.want, opt);
    if (no !== solveNo) return;
    if (!r) continue;
    q.key = live ? '' : k; q.dropped = r.dropped; q.alts = r.plans; q.alt = 0; usePlan(id, r.plans[0]); changed = true;
    settle();
    q.key = live ? '' : keyOf(roomOf(id));
  }
  $('upFig').removeAttribute('aria-busy');
  if (!live) { if (!changed) settle(); advise(); }
}
const absPins = id => { const p = S.rooms[id].pins, o = org(roomOf(id)); return Object.fromEntries(Object.entries(p).map(([t, v]) => [t, { ...v, x: v.x + o[0], y: v.y + o[1] }])); };
function usePlan(id, p) {
  const q = S.rooms[id], old = Object.fromEntries(q.items.map(f => [f.t || f.type, centre(f, id)]));
  if (p.set) { const c = S.cfg; if (p.set.door != null) c.doorPos[id] = p.set.door; if (p.set.win != null) c.winPos[id] = p.set.win; c.doorSwing[id] = p.set.swing; B = build(c); }
  q.items = p.items; q.clear = p.clear; q.clearAt = p.clearAt || null;
  for (const f of p.items) { const t = f.t || f.type, c = centre(f, id); off[id + t] = old[t] ? [old[t][0] - c[0], old[t][1] - c[1], 1] : [0, 0, 0]; }
}
const centre = (f, id) => { if (!wet(id)) return [f.cx, f.cy]; const o = org(roomOf(id)); return [o[0] + f.x + f.w / 2, o[1] + f.y + f.h / 2]; };

/* ---------- suggestions ---------- */
const BIG = { single: 10, double: 13, bath: 4.6, open: 26, studio: 24 };
async function advise() {
  const no = ++adviseNo; review();
  await new Promise(r => setTimeout(r, 200));
  const ids = [S.sel, ...inside().map(r => r.id).filter(i => i !== S.sel)];
  for (const id of ids) {
    if (no !== adviseNo) return;
    const r = roomOf(id), q = S.rooms[id], key = id + q.key;
    if (advice.has(key)) { q.adv = advice.get(key); continue; }
    const A = { grow: {}, add: [], done: false }; q.adv = A;
    const bx = box(r), bw = bx[2] - bx[0], bh = bx[3] - bx[1], bath = wet(id);
    const prev = bath ? null : Object.fromEntries(q.items.map(f => [f.t, { dir: f.dir, vid: f.vid, u: (f.cx - bx[0]) / bw, v: (f.cy - bx[1]) / bh }]));
    const opt = { prev, stick: 1, level: S.level, door: S.doorMode, beam: 100 }, have = q.want.filter(t => !q.dropped.includes(t)), cfg = copy(S.cfg);
    const job = async (...a) => { const o = await engine.run(1, ...a); if (no !== adviseNo) throw 0; return o; };
    try {
      for (const t of q.dropped) { const g = {}; for (const k of ['w', 'd']) g[k] = sizeOf(cfg, id, k) == null ? null : await job('grow', cfg, id, [...have, t], opt, k); A.grow[t] = g; review(); }
      if (!q.dropped.length) {
        const area = areaOf(r), more = { single: ['desk', 'dresser'], double: ['desk', 'dresser', 'tv', 'crib'], open: ['tv', 'washer', 'desk'], studio: ['washer', 'desk', 'tv'], bath: ['washer'] }[r.kind] || ({ study: ['arm'], office: ['desk2'], store: ['washer'] })[r.kind] || [];
        for (const t of more) {
          if (q.want.includes(t) || A.add.length >= 2 || (t === 'washer' && (roomOf('yard') || Object.values(S.rooms).some(k => k.want.includes('washer'))))) continue;
          if (bath && area < 3.8) continue;
          const o = await job('arrange', cfg, id, [...q.want, t], { ...opt, alts: 1, strong: 0 });
          if (o && !o.dropped.length && o.plans[0].clear >= ({ single: 850, double: 850, bath: 850 }[r.kind] || 1100)) { A.add.push({ t, plan: o.plans[0] }); review(); }
        }
        if (area > (id === 'open' && U.bigOf(cfg) ? 40 + Math.max(0, U.peopleOf(cfg) - 5) * 25 : BIG[r.kind] || 99)) for (const k of ['w', 'd']) {
          const v = sizeOf(cfg, id, k); if (v == null) continue;
          let m = await job('shrink', cfg, id, q.want, opt, k);
          if (r.kind === 'single' || r.kind === 'double') while (m < v && areaOf(build(sized(cfg, id, k, m)).rooms.find(z => z.id === id)) < 9) m += 50;
          if (id === 'open' && U.bigOf(cfg)) m = Math.max(m, 3200);
          if (m != null && v - m >= 300) { A.cut = { k, v: m, gain: area - areaOf(build(sized(cfg, id, k, m)).rooms.find(z => z.id === id)) }; break; }
        }
      }
      A.done = true; advice.set(key, A); if (advice.size > 200) advice.delete(advice.keys().next().value);
      review();
    } catch (e) { if (e !== 0) throw e; return; }
  }
  review();
}
/* ---------- bathroom symbols (as in the bathroom planner): back at y=0, width along x, depth along y ---------- */
function wetSymbol(f) {
  const hz = isH(f.wall), w = hz ? f.w : f.h, d = hz ? f.h : f.w;
  const A = 'fill="var(--bldg)" stroke="var(--ink)" stroke-width="9" stroke-linejoin="round"';
  const I = 'fill="var(--bg)" stroke="var(--ink)" stroke-width="6" stroke-linejoin="round"';
  const B = 'fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
  const G = 'fill="none" stroke="var(--blue)" stroke-width="13" stroke-linecap="round"';
  const F = 'fill="var(--bluebg)" stroke="var(--blue)" stroke-width="7"';
  const drain = (x, y) => `<circle cx="${x}" cy="${y}" r="27" ${B}/><circle cx="${x}" cy="${y}" r="9" fill="var(--ink)"/>`;
  const tap = (x, y, l) => `<path d="M${x} ${y}v${l}" stroke="var(--ink)" stroke-width="15" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="17" fill="var(--ink)"/>`;
  const head = (x, y) => `<path d="M${x} 0V${y}" stroke="var(--blue)" stroke-width="9"/><circle cx="${x}" cy="${y}" r="62" fill="var(--bg)" stroke="var(--blue)" stroke-width="7"/><circle cx="${x}" cy="${y}" r="36" fill="none" stroke="var(--blue)" stroke-width="7" stroke-dasharray="2 15" stroke-linecap="round"/>`;
  const hat = p => `<path d="${p}" fill="url(#lpWet)"/>`;
  switch (f.type) {
    case 'toilet': {
      const hung = f.vid === 'hung', t = hung ? 60 : 170, m = w / 2, r = w * .47, k = t + (hung ? 4 : 20), L = d - k;
      const bowl = (rr, y0, y1, top) => { const c = y0 + (y1 - y0) * .46; return `M${m - rr * top} ${y0}C${m - rr * .98} ${y0 + (c - y0) * .3} ${m - rr} ${c - (c - y0) * .35} ${m - rr} ${c}A${rr} ${y1 - c} 0 0 0 ${m + rr} ${c}C${m + rr} ${c - (c - y0) * .35} ${m + rr * .98} ${y0 + (c - y0) * .3} ${m + rr * top} ${y0}Z`; };
      return `<rect x="${w * .02}" y="3" width="${w * .96}" height="${t}" rx="${hung ? 8 : 24}" ${A}/>${hung ? '' : `<rect x="${m - 32}" y="${t / 2 - 16}" width="64" height="32" rx="16" ${B}/>`}<path d="${bowl(r, k, d, .82)}" ${A}/><path d="${bowl(r * .66, k + L * .2, d - L * .13, .6)}" ${I}/><path d="M${m - r * .5} ${k + L * .09}h${r}" ${B}/>`;
    }
    case 'sink': {
      const bowl = (x, bw) => `<rect x="${x - bw / 2}" y="${d * .25}" width="${bw}" height="${d * .61}" rx="${d * .27}" ${I}/><circle cx="${x}" cy="${d * .57}" r="13" ${B}/>${tap(x, d * .13, d * .24)}`;
      if (w >= 1000) return `<rect width="${w}" height="${d}" rx="14" ${A}/>${bowl(w * .27, w * .36)}${bowl(w * .73, w * .36)}`;
      if (w >= 700) return `<rect width="${w}" height="${d}" rx="14" ${A}/>${bowl(w / 2, Math.min(520, w * .64))}`;
      return `<path d="M0 0H${w}V${d * .5}Q${w} ${d} ${w * .62} ${d}H${w * .38}Q0 ${d} 0 ${d * .5}Z" ${A}/>${bowl(w / 2, w * .72)}`;
    }
    case 'bathtub': {
      const p = 62, q = d - p;
      return `<rect width="${w}" height="${d}" rx="16" ${A}/><path d="M${p + 60} ${p}H${w - p - 190}Q${w - p} ${p + 10} ${w - p} ${d / 2}Q${w - p} ${q - 10} ${w - p - 190} ${q}H${p + 60}Q${p} ${q} ${p} ${q - 60}V${p + 60}Q${p} ${p} ${p + 60} ${p}Z" ${I}/><path d="M${w - p - 150} ${p + 85}Q${w - p - 60} ${d / 2} ${w - p - 150} ${q - 85}" ${B}/>${drain(p + 150, d / 2)}<path d="M22 ${d / 2}h70" stroke="var(--ink)" stroke-width="15" stroke-linecap="round"/>`;
    }
    case 'shower': {
      if (f.style === 'quad') {
        const s = .42, arc = o => `M${w - o} 0V${d * s}Q${w - o} ${d - o} ${w * s} ${d - o}H0`;
        return `<path d="${arc(0)}V0Z" ${F}/>${hat(arc(0) + 'V0Z')}<path d="${arc(26)}" ${G}/>${head(w * .34, 190)}${drain(w * .34, d * .52)}`;
      }
      const box = `M0 0H${w}V${d}H0Z`;
      if (f.style === 'wet') return `<path d="${box}" ${F} stroke-dasharray="46 24"/>${hat(box)}${head(w * .4, 180)}${drain(w * .4, d * .55)}`;
      const g = d - 18, fix = w - 620, x = Math.min(w * .3, 380);
      return `<path d="${box}" ${F}/>${hat(box)}${f.style === 'rect' ? `<path d="M${w - 18} 0V${d}" ${G}/>` : ''}${fix > 40 ? `<path d="M0 ${g}H${fix}" ${G}/>` : ''}<path d="M${Math.max(0, fix - 60)} ${g - 30}H${w - 60}" fill="none" stroke="var(--blue)" stroke-width="8"/><path d="M${w - 130} ${g - 58}v56" stroke="var(--blue)" stroke-width="10"/>${head(x, 190)}${drain(x, d * .62)}`;
    }
    case 'washer':
      return `<rect width="${w}" height="${d}" rx="18" ${A}/><path d="M0 95H${w}" ${B}/><circle cx="${w - 85}" cy="48" r="20" ${B}/><path d="M50 48h130" ${B}/><circle cx="${w / 2}" cy="${(d + 95) / 2}" r="${(d - 95) * .37}" ${I}/><circle cx="${w / 2}" cy="${(d + 95) / 2}" r="${(d - 95) * .25}" ${B}/><path d="M${w * .16} ${d - 6}H${w * .84}" stroke="var(--ink)" stroke-width="20"/>`;
    case 'cabinet':
      return `<rect width="${w}" height="${d}" rx="4" ${A}/><path d="M0 0L${w} ${d}M${w} 0L0 ${d}" ${B}/><path d="M${w / 2} ${d - 44}V${d}" stroke="var(--ink)" stroke-width="9"/>`;
    default:
      return `<path d="M0 0H${w}V${d * .35}Q${w} ${d} ${w / 2} ${d}Q0 ${d} 0 ${d * .35}Z" ${A}/><ellipse cx="${w / 2}" cy="${d * .48}" rx="${w * .3}" ry="${d * .3}" ${I}/><circle cx="${w / 2}" cy="${d * .5}" r="12" ${B}/>`;
  }
}
function wetPlace(f) {
  const { x, y, w, h, wall } = f, len = isH(wall) ? w : h, rev = wall === 'bottom' || wall === 'left';
  const mir = (f.type === 'shower' || f.type === 'bathtub') && ((f.end === 'end') !== rev);
  return (wall === 'top' ? `translate(${x} ${y})` : wall === 'right' ? `translate(${x + w} ${y}) rotate(90)` : wall === 'bottom' ? `translate(${x + w} ${y + h}) rotate(180)` : `translate(${x} ${y + h}) rotate(-90)`) + (mir ? ` translate(${len} 0) scale(-1 1)` : '');
}


/* ---------- furniture symbols: back at y=0, width along x ---------- */
function part(k, w, d, n) {
  const A = 'fill="var(--bldg)" stroke="var(--ink)" stroke-width="11" stroke-linejoin="round"', I = 'fill="var(--bg)" stroke="var(--ink)" stroke-width="7" stroke-linejoin="round"', L = 'fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"', W = 'fill="var(--amberbg)" stroke="var(--ink)" stroke-width="11" stroke-linejoin="round"', K = 'fill="var(--bluebg)" stroke="var(--ink)" stroke-width="11"';
  const box = (x, y, a, b, r, s) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" ${s}/>`;
  const hang = (n0, z) => Array.from({ length: n0 }, (_, i) => { const x = w * (i + .5) / n0, t = z ? (i % 2 ? 45 : -45) : 0; return `M${x - t} ${d * .2}L${x + t} ${d * .8}`; }).join('');
  switch (k) {
    case 'bed': {
      const pw = n === 2 ? w / 2 - 95 : w - 260, px = n === 2 ? [60, w / 2 + 35] : [130];
      return box(0, 0, w, d, 26, A) + box(0, 0, w, 60, 10, 'fill="var(--ink)"') + px.map(x => box(x, 120, pw, 330, 70, I)).join('') + `<path d="M0 560H${w - 330}L${w} 880V560H${w - 330}V880H${w}" ${L}/><path d="M${w - 330} 560V880H${w}Z" ${I}/>`;
    }
    case 'night': return box(0, 0, w, d, 12, W) + `<circle cx="${w / 2}" cy="${d / 2}" r="95" ${I}/><path d="M${w / 2 - 55} ${d / 2}h110M${w / 2} ${d / 2 - 55}v110" ${L}/>`;
    case 'wardrobe': return box(0, 0, w, d, 6, W) + `<path d="M30 ${d / 2}H${w - 30}${hang(Math.round(w / 130))}M0 ${d - 42}H${w}M${w / 2} ${d - 42}V${d}" ${L}/>`;
    case 'shelf': return box(0, 0, w, d, 6, W) + `<path d="M30 ${d / 2}H${w - 30}${hang(Math.round(w / 190), 1)}" ${L}/>`;
    case 'dresser': return box(0, 0, w, d, 8, W) + `<path d="M0 ${d - 50}H${w}M${w / 2} ${d - 50}V${d}" ${L}/><ellipse cx="${w / 2}" cy="60" rx="${w * .3}" ry="26" ${I}/>`;
    case 'tv': return box(0, 0, w, d, 8, W) + box(w * .14, 90, w * .72, 70, 6, 'fill="var(--ink)"');
    case 'desk': return `<g transform="translate(${w / 2 - 230} ${d - 130})">${part('chair', 460, 420, 'f')}</g>` + box(0, 0, w, d, 10, W) + box(w / 2 - 170, d * .34, 340, 220, 10, I) + `<path d="M${w / 2 - 170} ${d * .34 + 20}h340" ${L}/>`;
    case 'books': return box(0, 0, w, d, 4, W) + `<path d="M0 ${d - 40}H${w}${Array.from({ length: Math.round(w / 90) - 1 }, (_, i) => `M${(i + 1) * w / Math.round(w / 90)} 0V${d - 40}`).join('')}" ${L}/>`;
    case 'rack': { const m = Math.round(w / 600); return box(0, 0, w, d, 4, W) + Array.from({ length: m }, (_, i) => box(i * w / m + 40, 60, w / m - 80, d - 130, 10, I) + `<path d="M${(i + .5) * w / m} 60V${d - 70}" ${L}/>`).join(''); }
    case 'altar': return box(0, 0, w, d, 6, W) + `<path d="M0 ${d * .42}H${w}" ${L}/><circle cx="${w / 2}" cy="${d * .7}" r="75" ${I}/><circle cx="${w / 2}" cy="${d * .7}" r="26" fill="var(--red)"/><circle cx="${w * .2}" cy="${d * .7}" r="42" ${I}/><circle cx="${w * .8}" cy="${d * .7}" r="42" ${I}/>` + box(w / 2 - 190, 50, 380, d * .27, 6, I);
    case 'arm': return box(0, 0, w, d, 130, A) + `<path d="M150 ${d}V210H${w - 150}V${d}" ${L}/>`;
    case 'crib': return box(0, 0, w, d, 30, A) + box(50, 50, w - 100, d - 100, 60, I) + box(90, d / 2 - 130, 200, 260, 60, I);
    case 'washer': return box(0, 0, w, d, 16, K) + `<path d="M0 100H${w}" ${L}/><circle cx="${w / 2}" cy="${d / 2 + 45}" r="170" ${I}/><circle cx="${w / 2}" cy="${d / 2 + 45}" r="105" ${L}/>`;
    case 'fridge': return box(0, 0, w, d, 10, K) + `<path d="M0 ${d - 80}H${w}M${w - 110} ${d - 80}V${d}M30 30L${w - 30} ${d - 110}M${w - 30} 30L30 ${d - 110}" ${L}/>`;
    case 'counter': {
      const h = 330, s = w - 330, X = n ? [w - h, w - s] : [h, s], sx = X[0], hx = X[1];
      const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" ${L}/><circle cx="${x}" cy="${y}" r="26" ${L}/>`;
      return box(0, 0, w, d, 6, K) + box(sx - 230, 120, 460, 370, 60, I) + `<circle cx="${sx}" cy="320" r="22" ${L}/><path d="M${sx} 55v120" stroke="var(--ink)" stroke-width="20" stroke-linecap="round"/>` + box(hx - 290, 60, 580, 480, 14, I) + ring(hx - 145, 185, 85) + ring(hx + 145, 185, 85) + ring(hx - 145, 415, 85) + ring(hx + 145, 415, 85);
    }
    case 'sofa': { const m = Math.max(2, n), q = (w - 300) / m; return box(0, 0, w, d, 90, A) + `<path d="M150 ${d}V${230}H${w - 150}V${d}${Array.from({ length: m - 1 }, (_, i) => `M${150 + q * (i + 1)} 230V${d}`).join('')}" ${L}/>`; }
    case 'chaise': return `<path d="M0 -14H${w}V${d - 80}Q${w} ${d} ${w - 80} ${d}H80Q0 ${d} 0 ${d - 80}Z" fill="var(--bldg)"/><path d="M${w} 0V${d - 80}Q${w} ${d} ${w - 80} ${d}H80Q0 ${d} 0 ${d - 80}V0" fill="none" stroke="var(--ink)" stroke-width="11"/>`;
    case 'coffee': return box(0, 0, w, d, 40, W) + box(60, 60, w - 120, d - 120, 24, L);
    case 'table': return box(0, 0, w, d, 24, W);
    case 'chair': { const f = n === 'f'; return `<g transform="${f ? '' : `translate(0 ${d}) scale(1 -1)`}">${box(45, -40, w - 90, d - 20, 60, I)}<path d="M20 ${d * .35}Q20 ${d + 10} ${w / 2} ${d + 10}Q${w - 20} ${d + 10} ${w - 20} ${d * .35}" fill="none" stroke="var(--ink)" stroke-width="26" stroke-linecap="round"/></g>`; }
    default: return box(0, 0, w, d, 10, A);
  }
}
const at = (r, dir) => { const [x, y, x1, y1] = r; return dir === 'top' ? `translate(${x} ${y})` : dir === 'right' ? `translate(${x1} ${y}) rotate(90)` : dir === 'bottom' ? `translate(${x1} ${y1}) rotate(180)` : `translate(${x} ${y1}) rotate(-90)`; };
const flip = (p, dir) => (dir === 'bottom' || dir === 'left') && p.k === 'counter' ? !p.n : p.n;
const partOrder = { chair: 0, chaise: 2 };
const pieceArt = f => [...f.parts].sort((a, b) => (partOrder[a.k] == null ? 1 : partOrder[a.k]) - (partOrder[b.k] == null ? 1 : partOrder[b.k])).map(p => { const hz = isH(f.dir), w = hz ? p.r[2] - p.r[0] : p.r[3] - p.r[1], d = hz ? p.r[3] - p.r[1] : p.r[2] - p.r[0]; return `<g transform="${at(p.r, f.dir)}">${part(p.k, w, d, flip(p, f.dir))}</g>`; }).join('');

/* ---------- people: one figure for each place to sleep ---------- */
const man = (x, y, h, c) => `<circle cx="${x}" cy="${y + h * .24}" r="${h * .2}" fill="${c}"/><path d="M${x - h * .34} ${y + h}v${-h * .2}a${h * .34} ${h * .3} 0 0 1 ${h * .68} 0v${h * .2}Z" fill="${c}"/>`;
const manIcon = '<svg class="upMan" viewBox="0 0 20 24" aria-hidden="true"><circle cx="10" cy="6" r="5" fill="currentColor"/><path d="M1 24v-5a9 7 0 0 1 18 0v5Z" fill="currentColor"/></svg>';

/* ---------- drawing ---------- */
const svg = $('up');
function computeView() {
  const pw = svg.clientWidth, ph = svg.clientHeight, sm = pw < 520, m = sm ? 6 : 16, d = ui.dims ? (sm ? 64 : 62) : 38;
  const bub = ui.dims && !sm ? 26 : 0, pad = { l: m + d + bub, t: m + d + bub, r: m + 16, b: m + (ui.dims && S.cfg.c ? 34 : 14) + 30 }, w = B.W + 2 * EXT + B.side, h = B.low + 100 + EXT + B.up;
  const u = Math.max(w / (pw - pad.l - pad.r), h / (ph - pad.t - pad.b));
  return { u, w: pw * u, h: ph * u, x: -EXT - B.side - pad.l * u - (pw * u - w - (pad.l + pad.r) * u) / 2, y: -EXT - B.up - pad.t * u - (ph * u - h - (pad.t + pad.b) * u) / 2 };
}
function dim(hz, pts, off, bold) {
  const u = view.u, k = 4.5 * u, q = (a, b) => hz ? `${a} ${b}` : `${b} ${a}`; let g = '', t = '';
  const out = off < 0 ? -1 : 1, base = out < 0 ? (hz ? -EXT - B.up : -EXT - B.side) : hz ? B.low + 100 : B.W + EXT;
  for (const a of pts) { const c = hz ? [a, off] : [off, a]; g += `M${q(a, base + out * 4 * u)}L${q(a, off + out * 4 * u)}M${c[0] - k} ${c[1] + k}l${2 * k} ${-2 * k}`; }
  g += `M${q(pts[0], off)}L${q(pts[pts.length - 1], off)}`;
  for (let i = 1; i < pts.length; i++) { const s = pts[i] - pts[i - 1], x = fmt(s); if (s / u < x.length * 7.6 + 2) continue; const m = (pts[i] + pts[i - 1]) / 2; t += `<text transform="${hz ? `translate(${m} ${off - 4 * u})` : `translate(${off - 4 * u} ${m}) rotate(-90)`}" text-anchor="middle" font-size="${(bold ? 15 : 13) * u}"${bold ? ' font-weight="bold" fill="var(--ink)"' : ' fill="var(--mute)"'}>${x}</text>`; }
  return `<path d="${g}" fill="none" stroke="var(--mute)" stroke-width="${u}"/>${t}`;
}
const wallSeg = d => d.id === 'entry' ? (d.wall === 'top' ? [d.a, -EXT, d.a + d.w, 0] : d.wall === 'right' ? [d.at, d.a, d.at + EXT, d.a + d.w] : [-EXT, d.a, 0, d.a + d.w]) : d.wall === 'bottom' ? [d.a, d.at, d.a + d.w, d.at + (d.t || 100)] : d.wall === 'top' ? [d.a, d.at - (d.t || 100), d.a + d.w, d.at] : d.wall === 'right' ? [d.at, d.a, d.at + (d.t || 100), d.a + d.w] : [d.at - (d.t || 100), d.a, d.at, d.a + d.w];
const rect = (r, a) => `<rect x="${r[0]}" y="${r[1]}" width="${r[2] - r[0]}" height="${r[3] - r[1]}" ${a}/>`;
/* a hinged door: frame, leaf 40 mm, thin swing; a sliding one: the leaf beside its opening */
function doorArt(d) {
  const r = wallSeg(d), w = d.w, v0 = d.wall === 'left' || d.wall === 'right', rt = d.wall === 'right', J = 50, s = rect(v0 ? [r[0] - 6, r[1], r[2] + 6, r[3]] : [r[0], r[1] - 6, r[2], r[3] + 6], 'fill="var(--bg)"')
    + (v0 ? rect([r[0], r[1], r[2], r[1] + J], 'fill="var(--mute)"') + rect([r[0], r[3] - J, r[2], r[3]], 'fill="var(--mute)"') : rect([r[0], r[1], r[0] + J, r[3]], 'fill="var(--mute)"') + rect([r[2] - J, r[1], r[2], r[3]], 'fill="var(--mute)"'));
  const leaf = 'fill="var(--bg)" stroke="var(--ink)" stroke-width="13"';
  if (d.swing === 'open') return s;
  if (d.swing === 'yard' && v0) return s + rect([r[0] + (r[2] - r[0]) / 2 - 22, d.a + J, r[0] + (r[2] - r[0]) / 2 + 22, d.a + w - J], leaf);
  if (d.swing === 'yard') { const y = r[1]; return s + rect([d.a + J, y + (r[3] - y) / 2 - 22, d.a + w - J, y + (r[3] - y) / 2 + 22], leaf); }
  if (d.swing !== 'in') {
    const o = 45, L = v0 ? [rt ? d.at - 6 - 45 : d.at + 6, d.a + (d.a - w > (d.lo || 0) - 100 ? -w * .82 : w * .82)] : null;
    if (L) return s + rect([L[0], L[1], L[0] + o, L[1] + w], leaf);
    const dir = d.a - w * .82 >= (d.lo || 0) - 60 ? -1 : 1, y = d.wall === 'bottom' ? d.at - o - 6 : d.at + 6, x = d.a + dir * w * .82;
    return s + rect([x, y, x + w, y + o], leaf) + `<path d="M${d.a + w / 2 - dir * 150} ${y + o / 2 + (d.wall === 'bottom' ? -110 : 110)}h${dir * 300}m${-dir * 70} -50l${dir * 70} 50l${-dir * 70} 50" fill="none" stroke="var(--mute)" stroke-width="10"/>`;
  }
  const mid = d.a + w / 2, lo = d.lo == null ? d.a : d.lo, hi = d.hi == null ? d.a + w : d.hi, st = d.id === 'entry' || mid < (lo + hi) / 2 || (lo === d.a && hi === d.a + w);
  const h = st ? d.a + J : d.a + w - J, f = st ? d.a + w - J : d.a + J, q = w - 2 * J, k = st ? 1 : -1, v = d.wall === 'bottom' || rt ? -1 : 1, P = (a, b) => v0 ? `${d.at + v * b} ${a}` : `${a} ${d.at + v * b}`;
  const sw = v0 === (k * v > 0) ? 1 : 0;
  return s + `<path d="M${P(h, q)}A${q} ${q} 0 0 ${sw} ${P(f, 0)}" fill="none" stroke="var(--mute)" stroke-width="7"/><path d="M${P(h, 0)}L${P(h, q)}L${P(h + k * 45, q)}L${P(h + k * 45, 0)}Z" ${leaf}/>`;
}
/* open-air rooms: loggia, drying yard, loggia of the master bedroom. Outside walls 200, a guard on the building line, sliding doors in the facade */
const SOLID = 'fill="var(--ink)"', thin = 'fill="var(--bg)" stroke="var(--ink)" stroke-width="10"';
const slider = (a, b, y) => { const m = (a + b) / 2, J = 'fill="var(--mute)"'; return rect([a, y - 6, b, y + EXT + 6], thin) + rect([a, y, a + 50, y + EXT], J) + rect([b - 50, y, b, y + EXT], J) + rect([a + 50, y + 45, m + 40, y + 90], thin) + rect([m - 40, y + 110, b - 50, y + 155], thin); };
function airArt() {
  const H = B.H, L = roomOf('loggia'), dual = !!L.front, air = B.rooms.filter(r => AIR.includes(r.kind)), low = B.low; let s = '';
  if (!dual) {
    s += `<path d="M${-EXT} ${H + EXT}V${low + 100}H${B.W + EXT}V${H + EXT}" fill="none" stroke="var(--mute)" stroke-width="10" stroke-dasharray="120 50 20 50"/>`;
    // the condenser stands on the first free piece of ledge
    const on = air.filter(r => r.rects[0][1] > 0).map(r => [r.rects[0][0] - EXT, r.rects[0][2] + EXT]).sort((p, q) => p[0] - q[0]); let x = -EXT, fx = null; for (const [p, q] of [...on, [B.W + EXT, 0]]) { if (p - x > 1300 && fx == null) fx = x + 220; x = Math.max(x, q); }
    if (fx != null) { const y = H + EXT; s += rect([fx, y + 170, fx + 850, y + 500], 'fill="var(--bg)" stroke="var(--mute)" stroke-width="10"') + `<circle cx="${fx + 290}" cy="${y + 335}" r="125" fill="none" stroke="var(--mute)" stroke-width="8"/><path d="M${fx + 290} ${y + 210}v250M${fx + 165} ${y + 335}h250M${fx + 560} ${y + 230}v210M${fx + 640} ${y + 230}v210M${fx + 720} ${y + 230}v210" stroke="var(--mute)" stroke-width="8"/>`; }
  }
  for (const r of air.filter(k => k.rects[0][0] < 0)) { // a yard beside the kitchen corner, open to the side
    const [x, y, x1, y1] = r.rects[0], g = x - 100, d = r.door; let p = '', rails = '';
    s += rect([g, y - EXT, x1, y], SOLID) + rect([g, y1, x1, y1 + EXT], SOLID) + rect([g, y, x1, y1], 'fill="var(--bg)"') + rect([x, y, x1, y1], 'data-room="yard" fill="url(#upTile)"') + rect([g, y, x, y1], 'fill="var(--bg)" stroke="var(--ink)" stroke-width="12"');
    for (let k = y + 110; k < y1 - 40; k += 150) p += `M${g + 12} ${k}h76`; s += `<path d="${p}" stroke="var(--ink)" stroke-width="26"/>`;
    const up2 = d.a + d.w / 2 > (y + y1) / 2, wy = up2 ? y + 30 : y1 - 630, a = up2 ? y + 780 : y + 150, b = up2 ? y1 - 150 : y1 - 780; s += `<g transform="translate(${x + 40} ${wy})">${part('washer', 600, 600)}</g>`;
    for (const k of [x + 260, x + 560]) { rails += `M${k} ${a}V${b}`; for (let t = a + 100; t < b; t += 170) s += `<path d="M${k - 80} ${t}H${k + 80}" stroke="var(--mute)" stroke-width="26"/>`; }
    s += `<path d="${rails}" stroke="var(--ink)" stroke-width="14"/>` + doorArt({ ...d, swing: 'yard' });
  }
  for (const r of air.filter(k => k.rects[0][0] >= 0)) {
    const [x, y, x1, y1] = r.rects[0], up = y < 0, mid = false, g0 = up ? y - 100 : y1, all = up ? [x, y - 100, x1, y1] : [x, y, x1, mid ? y1 : y1 + 100];
    s += rect(all, 'fill="var(--bg)"') + rect(all, `data-room="${r.id}" fill="url(#upTile)"`) + rect([x - EXT, up ? y - 100 : y - 10, x, up ? y1 + 10 : all[3]], SOLID) + rect([x1, up ? y - 100 : y - 10, x1 + EXT, up ? y1 + 10 : all[3]], SOLID);
    if (!mid) { s += rect([x, g0, x1, g0 + 100], 'fill="var(--bg)" stroke="var(--ink)" stroke-width="12"'); if (r.id === 'yard') { let p = ''; for (let k = x + 110; k < x1 - 40; k += 150) p += `M${k} ${g0 + 12}v76`; s += `<path d="${p}" stroke="var(--ink)" stroke-width="26"/>`; } else s += `<path d="M${x} ${g0 + 50}H${x1}" stroke="var(--blue)" stroke-width="22"/>`; }
    if (r.id === 'yard') { // washer in the corner away from the door, two drying rails under the ceiling
      const d = r.door, left = d.a + d.w / 2 > (x + x1) / 2 || x1 - x < 1700, long = y1 - y > x1 - x, wy = up ? y + 40 : y1 - 640, wx = left ? x + 30 : x1 - 630;
      s += `<g transform="translate(${wx} ${wy})">${part('washer', 600, 600)}</g>`; const n = long ? [y + 250, wy - 150] : left ? [wx + 750, x1 - 120] : [x + 120, wx - 150], c = long ? [x + 300, x1 - 300] : [wy + 180, wy + 420];
      if (n[1] - n[0] > 350) for (const k of c) s += `<path d="${long ? `M${k} ${n[0]}V${n[1]}` : `M${n[0]} ${k}H${n[1]}`}" stroke="var(--ink)" stroke-width="14"/>` + Array.from({ length: Math.floor((n[1] - n[0]) / 170) }, (_, i) => { const t = n[0] + 110 + i * 170; return long ? `<path d="M${k - 80} ${t}H${k + 80}" stroke="var(--mute)" stroke-width="26"/>` : `<path d="M${t} ${k - 80}V${k + 80}" stroke="var(--mute)" stroke-width="26"/>`; }).join('');
      s += doorArt({ ...d, swing: 'yard' });
    }
    if (r.id === 'mlog') s += slider(r.full[0], r.full[1], H);
  }
  return s + slider(L.full[0], L.full[1], L.front || H);
}
/* risers of the building, edge beam and columns: positions for coordination, sizes to be set by the engineers */
function techArt() {
  const W = B.W, H = B.H; let s = '';
  for (const q of B.shafts) { const r = q.r, c = q.k === 'wc' ? 'var(--blue)' : 'var(--amber)', f = q.k === 'wc' ? 'var(--bluebg)' : 'var(--amberbg)'; if (!q.in) s += rect([r[0] - 100, r[1] - 100, r[2] + 100, r[3]], SOLID); else if (q.open) s += rect([r[0] - 60, r[1], r[2], r[3] + 60], SOLID); s += rect(r, `fill="${f}" stroke="${c}" stroke-width="14"`) + `<path d="M${r[0]} ${r[1]}L${r[2]} ${r[3]}M${r[2]} ${r[1]}L${r[0]} ${r[3]}" stroke="${c}" stroke-width="12"/>`; }
  if (!ui.struct) return s;
  const n = Math.max(1, Math.ceil(W / 8400)), edges = [...new Set(B.rooms.flatMap(r => r.rects.filter(q => q[3] === H && q[0] > 0).map(q => q[0])))].map(x => x - 50), xs = [-EXT / 2];
  for (let i = 1; i < n; i++) { const t = W * i / n; let b = null; for (const e of edges) if (b == null || Math.abs(e - t) < Math.abs(b - t)) b = e; if (b != null && Math.abs(b - t) < 2600) xs.push(b); }
  xs.push(W + EXT / 2); B.cols = xs;
  const D = 'fill="none" stroke="var(--red)" stroke-width="13" stroke-dasharray="150 70"';
  s += rect([100, 100, W - 100, H - 100], D); for (const x of xs.slice(1, -1)) s += `<path d="M${x - 150} 100V${H - 100}M${x + 150} 100V${H - 100}" ${D}/>`;
  const col = (x, y, w, h) => rect([x, y, x + w, y + h], 'fill="var(--mute)" stroke="var(--ink)" stroke-width="16"') + `<path d="M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}" stroke="var(--ink)" stroke-width="12"/>`, f = B.front, free = (x0, x1) => !(f.wall === 'top' && x0 < f.a + f.w && x1 > f.a), dr = B.rooms.filter(r => AIR.includes(r.kind) && r.door && r.door.wall === 'top').map(r => r.full || [r.door.a, r.door.a + r.door.w]);
  for (const x of xs) { const a = clamp(x - 400, -EXT, W + EXT - 800); if (free(a, a + 800)) s += col(a, -EXT, 800, EXT); if (!dr.some(q => q[0] < a + 800 && q[1] > a)) s += col(a, H, 800, EXT); else if (x === xs[0]) s += col(-EXT, H - 600, EXT, 800); }
  return s;
}
function handles() {
  const c = S.cfg, H = [], add = (id, ax, x, y) => H.push({ id, ax, x, y }), xs = {};
  const clearOf = (seg, bads) => { for (const t of [.5, .25, .75, .12, .88]) { const v = seg[0] + (seg[1] - seg[0]) * t; if (!bads.some(b => v > b[0] - 34 * view.u && v < b[1] + 34 * view.u)) return v; } return (seg[0] + seg[1]) / 2; };
  const wins = (wall) => B.rooms.flatMap(r => r.wins.filter(w => w.wall === wall).map(w => [w.a, w.a + w.w])), e = roomOf('open').entry;
  { const f = B.front, at = q => f.wall === q ? [[f.a, f.a + f.w]] : []; { const yd = roomOf('yard'); add('left', 'x', -EXT / 2, clearOf([0, B.H], yd && yd.rects[0][0] < 0 ? [[0, 2700]] : at('left'))); } add('right', 'x', B.W + EXT / 2, clearOf([0, B.H], at('right'))); }
  add('top', 'y', clearOf([0, B.W], B.front.wall === 'top' ? [[B.front.a, B.front.a + B.front.w]] : wins('top')), -EXT / 2); add('bottom', 'y', clearOf([0, B.W], wins('bottom')), B.H + EXT / 2);
  if (S.cfg.fam !== 'K') { const q = roomOf('loggia').rects[0]; add('log', 'y', (q[0] + q[2]) / 2, q[3] + 50); }
  const doors = ids => B.rooms.filter(r => r.door && ids(r)).map(r => [r.door.a, r.door.a + r.door.w]);
  if (c.fam === 'H') {
    const y3 = c.b + 200 + c.c, o = roomOf('open'); add('wingL', 'x', c.w.left + 50, c.b * .35); add('wingR', 'x', o.hx1 + (c.nook === 'r4' ? 100 : 50), c.b * (U.gone(c, 'r4') && c.nook === 'r4' ? .9 : .35)); add('live|kit', 'x', o.xs + 50, y3 + c.d * .6); if (c.nook !== 'r4' && roomOf('r4')) add('kit|r4', 'x', o.kx[1] + 100, y3 + c.d * .75);
    add('band', 'y', c.w.left * .35, c.b + 50); add('corr', 'y', c.w.left * .35, y3 - 50);
  } else if (c.tops) {
    const dual = c.fam === 'K', o = roomOf('open'), y3 = c.b + 200 + c.c; let x = dual ? 0 : o.k + 200; if (c.fam === 'T') add('sub|', 'x', c.w.sub + 50, y3 + c.d * .3);
    c.tops.forEach((id, i) => { if (i) add(c.tops[i - 1] + '|' + id, 'x', x - (dual ? 50 : 100), c.b * .45); x += c.w[id] + (dual ? 100 : 200); });
    if (!dual && c.b - 1600 > 950) { const q = roomOf('wic').rects[0]; add('wd', 'y', q[2] - 500, q[1] - 50); }
    add('kitchen', 'x', dual ? o.k - 50 : o.k + 100, c.b * (dual ? .8 : .45));
    x = dual ? 0 : B.X0 + c.w.live + 100; if (!dual) add('live|' + c.bots[0], 'x', B.X0 + c.w.live + 50, y3 + c.d * .55);
    c.bots.forEach((id, i) => { if (i) add(c.bots[i - 1] + '|' + id, 'x', x - 50, y3 + c.d * .55); x += c.w[id] + 100; });
    if (dual) add(c.bots[c.bots.length - 1] + '|live', 'x', x - 50, y3 + c.d * .55);
    const D = f => doors(r => f(r) && (r.door.wall === 'top' || r.door.wall === 'bottom'));
    add('band', 'y', clearOf(dual ? [1700, o.k] : [o.k + 100, B.W], D(r => c.tops.includes(r.id))), c.b + 50);
    add('corr', 'y', clearOf(dual ? [1700, B.W - c.w.live] : [B.X0 + c.w.live + 100, roomOf('wic').door.at], D(r => c.bots.includes(r.id))), y3 - 50);
  } else if (c.fam === 'S') { add('main|bath', 'x', c.w.main + 50, c.b * .45); add('band', 'y', clearOf([c.w.main + 100, B.W], doors(() => 1)), c.b + 50); }
  else if (c.fam === 'A') { let x = 0; const ids = [...U.rowOf(c), 'bath']; ids.forEach((id, i) => { x += c.w[id]; if (i < ids.length - 1) add(id + '|' + ids[i + 1], 'x', x + 50, c.b * .45); x += 100; }); add('band', 'y', clearOf([0, B.W], doors(() => 1)), c.b + 50); }
  else {
    const y3 = c.b + 200 + c.c; let x = c.w.live; add('live|' + U.rowOf(c)[0], 'x', x + 50, y3 + c.d * .55);
    const row = U.rowOf(c); row.forEach((k, i) => { x += 100 + c.w[k]; if (i < row.length - 1) add(k + '|' + row[i + 1], 'x', x + 50, y3 + c.d * .55); });
    add('bath|', 'x', B.W - c.w.bath - 50, c.b * .4); add('band', 'y', B.W - 450, c.b + 50); add('corr', 'y', clearOf([c.w.live, roomOf(U.rowOf(c)[U.rowOf(c).length - 1]).door.at - 100], doors(r => r.id[0] === 'r' && r.door.wall === 'top')), y3 - 50);
  }
  return H;
}
/* new sizes when a wall is dragged by v mm */
function dragWall(c0, id, v) {
  const c = copy(c0), w = c.w, lim = (k, x) => clamp(snap(x), ...k), L = U.LIM, last = U.rowOf(c)[U.rowOf(c).length - 1], wl = k => k === 'wic' ? [1350, 2600] : k === 'live' && c.fam === 'K' ? [1700, 4000] : k === 'bath2' ? [1900, 3000] : wet(k) ? L.bath : k === 'sub' ? (c.fam === 'T' ? [3000, 4600] : [4600, 7500]) : k === 'r0' && c.fam === 'K' ? [2500, L.bed[1]] : k === 'live' ? L.live : k === 'main' ? L.main : L.bed;
  const two = (o, a, b, la, lb) => { const s = o[a] + o[b]; o[a] = clamp(snap(o[a] + v), Math.max(la[0], s - lb[1]), Math.min(la[1], s - lb[0])); o[b] = s - o[a]; };
  const bandL = c.fam === 'A' ? [2000, L.b[1]] : L.b, wide = c.fam === 'S' ? 'main' : last;
  if (id === 'log') { const q = build(c0).rooms.find(r => r.id === 'loggia').rects[0]; c.lg = clamp(snap(q[3] - q[1] + v), ...U.LDEP); return c; }
  if (c.fam === 'H') {
    const lw = k => U.limitOf(c0, { left: 'r3', right: 'r0', live: 'open', r4: 'r4' }[k] || k, 'w'), ld = k => U.limitOf(c0, { b: 'r3', c: 'bath', d: 'r2' }[k], 'd'), one = (k, d) => { w[k] = lim(lw(k), w[k] + d); };
    if (id === 'left') one('left', -v); else if (id === 'right') one('right', v); else if (id === 'top') c.b = lim(ld('b'), c.b - v); else if (id === 'bottom') c.d = lim(ld('d'), c.d + v);
    else if (id === 'wingL') two(w, 'left', 'live', lw('left'), lw('live')); else if (id === 'wingR') { const k = c.nook !== 'r4' && !U.gone(c, 'r4') ? 'r4' : 'kit'; two(w, k, 'right', k === 'kit' ? [2200, 3600] : lw(k), lw('right')); }
    else if (id === 'band') two(c, 'b', 'c', ld('b'), ld('c')); else if (id === 'corr') two(c, 'c', 'd', ld('c'), ld('d')); else if (id === 'live|kit') two(w, 'live', 'kit', lw('live'), [2200, 3600]); else if (id === 'kit|r4') two(w, 'kit', 'r4', [2200, 3600], lw('r4'));
    return fix(c);
  }
  if (c.tops) {
    const dual = c.fam === 'K', K = c.bots[c.bots.length - 1], one = (k, d) => { w[k] = lim(wl(k), w[k] + d); };
    if (id === 'wd') { c.wd = c.wd - v; c.wd = snap(c.wd); return fix(c); }
    if (id === 'right') one(dual ? 'live' : K, v);
    else if (id === 'left') { if (dual) { one('r0', -v); one('sub', -v); } else one(c.fam === 'T' ? 'sub' : 'live', -v); }
    else if (id === 'sub|') two(w, 'sub', 'live', wl('sub'), wl('live'));
    else if (id === 'top') c.b = lim([2100, L.b[1]], c.b - v);
    else if (id === 'bottom') c.d = lim(L.d, c.d + v);
    else if (id === 'band') two(c, 'b', 'd', [2100, L.b[1]], L.d);
    else if (id === 'corr') two(c, 'c', 'd', L.c, L.d);
    else if (id === 'kitchen') dual ? one('sbath', v) : one(c.tops[0], -v);
    else { const [a, b] = id.split('|'); two(w, a, b, wl(a), wl(b)); }
    return fix(c);
  }
  if (id === 'right') w[wide] = lim(wl(wide), w[wide] + v);
  else if (id === 'left') { const k = c.fam === 'S' ? 'main' : c.fam === 'A' ? 'r0' : 'live'; w[k] = lim(wl(k), w[k] - v); }
  else if (id === 'top') c.b = lim(bandL, c.b - v);
  else if (id === 'bottom') { if (c.fam === 'B') c.d = lim(L.d, c.d + v); else c.o = lim(L.o, c.o + v); }
  else if (id === 'band') c.fam === 'B' ? two(c, 'b', 'd', bandL, L.d) : two(c, 'b', 'o', bandL, L.o);
  else if (id === 'corr') two(c, 'c', 'd', L.c, L.d);
  else if (id === 'bath|') w.bath = clamp(snap(w.bath - v), L.bath[0], Math.min(L.bath[1], w[last] - 100, 2600));
  else { const [a, b] = id.split('|'); two(w, a, b, wl(a), wl(b)); }
  return fix(c);
}
function draw(clean) {
  if (!S || !B || !svg.clientWidth) return;
  if (!ui.frozen || !view) view = computeView();
  const u = view.u, W = B.W, H = B.H;
  svg.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map(v => v.toFixed(1)).join(' '));
  let s = `<defs><pattern id="lpWet" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V60" stroke="var(--blue)" stroke-width="5" opacity=".38"/></pattern><pattern id="upTile" width="300" height="300" patternUnits="userSpaceOnUse"><path d="M300 0H0V300" fill="none" stroke="var(--line)" stroke-width="7"/></pattern><pattern id="upWood" width="1200" height="300" patternUnits="userSpaceOnUse"><path d="M0 0H1200M0 150H1200M400 0V150M1000 150V300" fill="none" stroke="var(--line)" stroke-width="6"/></pattern><marker id="upArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--red)"/></marker></defs>`;
  s += `<g${ui.shift[0] || ui.shift[1] ? ` transform="translate(${ui.shift})"` : ''}>` + rect([-EXT, -EXT, W + EXT, H + EXT], 'fill="var(--ink)"') + rect([0, 0, W, H], 'fill="var(--bg)"');
  for (const r of B.rooms) if (!AIR.includes(r.kind)) for (const q of r.rects) s += rect(q, `data-room="${r.id}" fill="${wet(r.id) ? 'url(#upTile)' : r.kind === 'open' || r.kind === 'foyer' ? 'var(--bg)' : 'url(#upWood)'}"`) + (!clean && S.sel === r.id ? rect(q, 'fill="var(--bluebg)" fill-opacity=".5" pointer-events="none"') : '');
  if (ui.flow && flow && !ui.ghost) for (const f of flow.routes) s += `<polyline points="${f.pts.map(p => p.join()).join(' ')}" fill="none" stroke="var(--red)" stroke-opacity=".07" stroke-width="${f.to === 'counter' ? U.LV[S.level].pass : U.LV[S.level].main}" stroke-linejoin="round" pointer-events="none"/>`;
  s += B.walls.map(q => rect(q, 'fill="var(--ink)"')).join('') + airArt();
  for (const r of B.rooms) if (r.door && !AIR.includes(r.kind)) s += doorArt(r.door);
  s += doorArt(roomOf('open').entry); if (B.front !== roomOf('open').entry) s += doorArt(B.front);
  { const f = B.front, m = f.a + f.w / 2, t = 7 * u, g = EXT + 5 * u, pt = f.wall === 'top' ? `M${m} ${-g}l${-t} ${-1.7 * t}h${2 * t}Z` : f.wall === 'right' ? `M${W + g} ${m}l${1.7 * t} ${-t}v${2 * t}Z` : `M${-g} ${m}l${-1.7 * t} ${-t}v${2 * t}Z`; s += `<path d="${pt}" fill="var(--ink)"/>`; }
  s += techArt();
  if (ui.zones && !ui.ghost) for (const r of inside()) s += zones(r);
  for (const r of B.rooms) {
    const gh = ui.ghost && ui.ghost.id === r.id && !clean, L = gh ? ui.ghost.plan.items : S.rooms[r.id].items, o = org(r);
    for (const f of L) {
      const t = f.t || f.type, k = off[r.id + t], mv = !gh && k ? ` translate(${k[0]} ${k[1]})` : '', dg = drag && drag.k === 'fx' && drag.id === r.id && drag.t === t && drag.moved, nu = gh && ui.ghost.t === t;
      const art = wet(r.id) ? `<g transform="translate(${o}) ${wetPlace(f)}">${wetSymbol(f)}</g>` : pieceArt(f);
      s += `<g class="lpFx" data-t="${t}" data-r="${r.id}" transform="${dg ? `translate(${drag.dx} ${drag.dy})` : mv.trim()}"${dg ? ' opacity=".7"' : k && k[2] < 1 && !gh ? ` opacity="${k[2]}"` : gh && !nu ? ' opacity=".5"' : ''}><title>${nameOf(t, r.id)}</title>${art}`;
      if (nu || dg) { const b = wet(r.id) ? [o[0] + f.x, o[1] + f.y, o[0] + f.x + f.w, o[1] + f.y + f.h] : [f.x, f.y, f.x1, f.y1], p = 4 * u; s += rect([b[0] - p, b[1] - p, b[2] + p, b[3] + p], `rx="${p}" fill="none" stroke="var(--blue)" stroke-width="${2.5 * u}" stroke-dasharray="${7 * u} ${5 * u}" pointer-events="none"`); }
      s += '</g>';
    }
  }
  if (ui.flow && flow && !ui.ghost) for (const f of flow.routes) s += `<polyline points="${f.pts.map(p => p.join()).join(' ')}" fill="none" stroke="var(--red)" stroke-width="${2 * u}" stroke-dasharray="${7 * u} ${4 * u}" stroke-linejoin="round" marker-end="url(#upArr)" pointer-events="none"/>`;
  if (ui.names && !ui.ghost) for (const r of inside()) {
    const sm = svg.clientWidth < 520; if (sm && (wet(r.id) || (r.id !== S.sel && (r.rects[0][2] - r.rects[0][0]) / view.u < 50))) continue; const q = S.rooms[r.id], b = r.rects[0]; let p = q.clearAt || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; const fs = (sm ? 12 : 14) * u;
    const low = (r.kind === 'single' || r.kind === 'double') && areaOf(r) < 8.995, n = U.sleeps(S.cfg, r.id), mh = 16 * u * (sm ? .8 : 1), mw = mh * .82, nm = wet(r.id) ? 'Bathroom' : nameRoom(r), hw = (r.kind === 'open' || r.kind === 'studio' ? 68 : wet(r.id) ? 56 : Math.max(42, nm.length * 3.7)) * u, wide = !sm && b[2] - b[0] > 2 * hw + 6 * u;
    if (wide) p = [clamp(p[0], b[0] + hw, Math.max(...r.rects.map(k => k[2])) - hw), p[1]];
    else if (!sm && b[2] - b[0] > 80 * u) p = [clamp(p[0], b[0] + 37 * u, b[2] - 37 * u), p[1]];   // clear of the handles on the walls
    const halo = `stroke="var(--bg)" stroke-width="${4 * u}" paint-order="stroke" stroke-linejoin="round" pointer-events="none"`, rows = (wide ? fs * 1.15 : 0) + (n ? mh : 0), y0 = p[1] - (sm ? 0 : rows / 2);
    if (wide) s += `<text x="${p[0]}" y="${y0 + fs * .35}" text-anchor="middle" font-size="${12.5 * u}" fill="var(--ink)" ${halo}>${nm}</text>`;
    const ya = y0 + (wide ? fs * 1.15 : 0);
    s += `<text x="${p[0]}" y="${ya + fs * .35}" text-anchor="middle" font-size="${fs}" font-weight="bold" fill="${low ? 'var(--red)' : 'var(--ink)'}" ${halo}>${areaOf(r).toFixed(1)} m²</text>`;
    if (n) s += `<g ${halo}>${Array.from({ length: n }, (_, i) => man(p[0] + (i - (n - 1) / 2) * mw, ya + fs * .62, mh, 'var(--blue)')).join('')}</g>`;
  }
  if (ui.names && !ui.ghost) for (const g of B.rooms.filter(r => AIR.includes(r.kind))) { const q = g.rects[0], fs = (svg.clientWidth < 520 ? 10 : 12.5) * u, wpx = (q[2] - q[0]) / u, yard = g.id === 'yard', cx = (q[0] + q[2]) / 2, t = `${areaOf(g).toFixed(1)} m²`, y = yard ? q[1] + fs * 1.15 : (q[1] + q[3]) / 2; if (wpx < 40) continue;
    const hl = `text-anchor="middle" fill="var(--ink)" stroke="var(--bg)" stroke-width="${4 * u}" paint-order="stroke" stroke-linejoin="round" pointer-events="none"`, two = wpx < 95 || yard; if (yard && svg.clientWidth >= 520 && wpx > 60) s += `<text x="${cx}" y="${y}" font-size="${fs * .92}" ${hl}>${wpx > 72 ? 'Drying yard' : 'Yard'}</text><text x="${cx}" y="${y + fs * 1.1}" font-size="${fs * .92}" ${hl}>${t}</text>`; else if (!yard) s += two ? `<text x="${cx}" y="${y - fs * .1}" font-size="${fs}" ${hl}>Loggia</text><text x="${cx}" y="${y + fs}" font-size="${fs}" ${hl}>${t}</text>` : `<text x="${cx}" y="${y + fs * .2}" font-size="${fs}" ${hl}>Loggia ${t}</text>`; }
  s += '<g pointer-events="none">';
  const c = S.cfg, chain = ids => { let x = 0; return ids.flatMap(k => { const p = [x, x + c.w[k]]; x += c.w[k] + 100; return p; }); };
  if (ui.dims) { // chains read from the rooms themselves
    const joined = L => { const o = []; for (const q of L.map(q => [q[0], q[2]]).sort((p, r) => p[0] - r[0])) { const e = o[o.length - 1]; if (e && q[0] <= e[1]) e[1] = Math.max(e[1], q[1]); else o.push([...q]); } return o.flat(); }, edge = f => [...new Set(B.rooms.filter(r => !AIR.includes(r.kind) || S.cfg.fam === 'K').flatMap(r => joined(r.rects.filter(f))))].sort((p, q) => p - q), near = L => L.filter((v, i) => v === 0 || v === W || !(L.includes(v) && L.filter(k => k === v).length > 1));
    const top = near(edge(q => q[1] === 0)), bot = near(edge(q => q[3] === (S.cfg.fam === 'K' && q[3] > H ? q[3] : H))), dn = B.low > H + 150 ? [H + EXT, B.low] : [];
    s += dim(true, top, -EXT - B.up - 24 * u) + dim(false, c.c ? [0, c.b, c.b + 100, c.b + 100 + c.c, c.b + 200 + c.c, H, ...dn] : [0, c.b, c.b + 100, H, ...dn], -EXT - B.side - 24 * u);
    if (c.c) s += dim(true, bot, B.low + 100 + 26 * u);
  }
  const od = -EXT - (ui.dims ? 50 : 24) * u, ot = od - B.up, ov = od - B.side, hf = EXT / 2;   // overall sizes run from wall centre to wall centre, on numbered axes
  s += dim(true, [-hf, W + hf], ot, true) + dim(false, [-hf, H + hf], ov, true);
  if (ui.dims && svg.clientWidth >= 520) for (const [x, y, t] of [[-hf, ot - 22 * u, 1], [W + hf, ot - 22 * u, 2], [ov - 22 * u, -hf, 'A'], [ov - 22 * u, H + hf, 'B']]) s += `<path d="M${typeof t === 'number' ? `${x} ${y + 11 * u}V${ot}` : `${x + 11 * u} ${y}H${ov}`}" stroke="var(--mute)" stroke-width="${u}"/><circle cx="${x}" cy="${y}" r="${11 * u}" fill="var(--bg)" stroke="var(--ink)" stroke-width="${1.3 * u}"/><text x="${x}" y="${y + 4.6 * u}" text-anchor="middle" font-size="${13 * u}" font-weight="bold" fill="var(--ink)">${t}</text>`;
  { const mm = W > 14000 ? 5 : W > 7000 ? 3 : 2, y = view.y + view.h - 13 * u - ui.shift[1], x0 = view.x + view.w - (mm * 1000 + 34 * u) - ui.shift[0]; for (let i = 0; i < mm; i++) s += rect([x0 + i * 1000, y, x0 + (i + 1) * 1000, y + 5 * u], `fill="${i % 2 ? 'var(--bg)' : 'var(--ink)'}" stroke="var(--ink)" stroke-width="${u}"`); s += `<text x="${x0}" y="${y - 4 * u}" text-anchor="middle" font-size="${12 * u}" fill="var(--mute)">0</text><text x="${x0 + mm * 1000}" y="${y - 4 * u}" text-anchor="middle" font-size="${12 * u}" fill="var(--mute)">${mm} m</text>`; const tx = view.x + 12 * u - ui.shift[0]; s += `<text x="${tx}" y="${y + 3 * u}" font-size="${17 * u}" font-weight="bold" fill="var(--ink)">${S.plan[0]} ${SIZE(S.plan)}</text>`; }
  s += '</g>';
  { const n = U.peopleOf(S.cfg), bx = view.x + 8 * u - ui.shift[0], by = view.y + 8 * u - ui.shift[1]; s += `<g pointer-events="none"><rect x="${bx}" y="${by}" width="${58 * u}" height="${30 * u}" rx="${6 * u}" fill="var(--blue)"/>${man(bx + 15 * u, by + 6 * u, 18 * u, 'var(--bg)')}<text x="${bx + 40 * u}" y="${by + 21 * u}" text-anchor="middle" font-size="${17 * u}" font-weight="bold" fill="var(--bg)">× ${n}</text></g>`; }
  const tight = svg.clientWidth < 520 && W > 13000;   // phone: only the walls of the room in hand
  if (!clean) for (const h of handles()) {
    if (tight && h.id.includes('|') && !h.id.split('|').includes(S.sel === 'open' ? 'live' : S.sel) && !(drag && drag.id === h.id)) continue;
    const hz = h.ax === 'y', ex = ['left', 'right', 'top', 'bottom'].includes(h.id), q = svg.clientWidth < 520 ? .62 : 1, l = (ex ? 46 : 34) * q * u, n = 14 * q * u, hl = 54 * u * (q < 1 ? .8 : 1), hn = 40 * u * (q < 1 ? .75 : 1), bx = (a, b, k) => `<rect x="${h.x - a / 2}" y="${h.y - b / 2}" width="${a}" height="${b}" ${k}/>`;
    const rr = (q < 1 ? 7 : 9.5) * u, e = rr * .62, t = rr * .36;
    s += `<g class="lpH ${hz ? 'y' : 'x'}" data-h="${h.id}" tabindex="0" role="button" aria-label="Wall handle: arrow keys move it by 50 mm"><title>Drag this wall</title>${hz ? bx(hl, hn, 'fill="transparent"') : bx(hn, hl, 'fill="transparent"')}<circle class="k" cx="${h.x}" cy="${h.y}" r="${rr}"/><path d="${hz ? `M${h.x} ${h.y - e}V${h.y + e}M${h.x - t} ${h.y - e + t}L${h.x} ${h.y - e}L${h.x + t} ${h.y - e + t}M${h.x - t} ${h.y + e - t}L${h.x} ${h.y + e}L${h.x + t} ${h.y + e - t}` : `M${h.x - e} ${h.y}H${h.x + e}M${h.x - e + t} ${h.y - t}L${h.x - e} ${h.y}L${h.x - e + t} ${h.y + t}M${h.x + e - t} ${h.y - t}L${h.x + e} ${h.y}L${h.x + e - t} ${h.y + t}`}" fill="none" stroke="#fff" stroke-width="${1.5 * u}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/></g>`;
  }
  if (!clean && drag && drag.k === 'wall' && drag.moved) { // live areas on both sides of the wall in hand
    const h = handles().find(k => k.id === drag.id), ab = drag.id.split('|').map(k => k === 'live' || k === 'kit' || k === 'main' ? 'open' : k).filter(k => k && roomOf(k)), list = ab.length === 2 && ab[0] !== ab[1] ? ab.map(roomOf) : null;
    if (h) { const T = list ? list.map(r => areaOf(r).toFixed(1) + ' m²') : [B.net.toFixed(1) + ' m²'], low = list ? list.map(r => (r.kind === 'single' || r.kind === 'double') && areaOf(r) < 8.995) : [B.net < 25], w1 = 74 * u, w = w1 * T.length + 8 * u, hh = 30 * u, x = clamp(h.x - w / 2, view.x + 4 * u, view.x + view.w - w - 4 * u), y = h.y - 52 * u < view.y + 4 * u ? h.y + 24 * u : h.y - 52 * u;
      s += `<g pointer-events="none"><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${7 * u}" fill="var(--ink)"/>${T.map((t, i) => `<text x="${x + 4 * u + w1 * (i + .5)}" y="${y + 20.5 * u}" text-anchor="middle" font-size="${15 * u}" font-weight="bold" fill="${low[i] ? '#ff9a9d' : 'var(--bg)'}">${t}</text>`).join('')}${T.length > 1 ? `<path d="M${x + w / 2} ${y + 6 * u}v${18 * u}" stroke="var(--bg)" stroke-opacity=".5" stroke-width="${u}"/>` : ''}</g>`; } }
  if (!clean && !U.dualOf(S.cfg)) { const f = B.front, r = wallSeg(f), m = f.a + f.w / 2, hz = f.wall === 'top', x = hz ? m : f.wall === 'right' ? W + EXT / 2 : -EXT / 2, y = hz ? -EXT / 2 : m, a = 11 * u, b = 8 * u, z = 4 * u;
    s += `<g class="lpH ${hz ? 'x' : 'y'}" data-h="entry"><title>Slide the front door along the wall</title>${rect([r[0] - 6 * u, r[1] - 6 * u, r[2] + 6 * u, r[3] + 6 * u], 'fill="transparent"')}${hz ? `<rect class="kd" x="${x - 14 * u}" y="${y - b}" width="${28 * u}" height="${2 * b}" rx="${b}"/><path d="M${x - a + 1 * u} ${y}H${x + a - 1 * u}M${x - a + z} ${y - z}L${x - a} ${y}L${x - a + z} ${y + z}M${x + a - z} ${y - z}L${x + a} ${y}L${x + a - z} ${y + z}"` : `<rect class="kd" x="${x - b}" y="${y - 14 * u}" width="${2 * b}" height="${28 * u}" rx="${b}"/><path d="M${x} ${y - a}V${y + a}M${x - z} ${y - a + z}L${x} ${y - a}L${x + z} ${y - a + z}M${x - z} ${y + a - z}L${x} ${y + a}L${x + z} ${y + a - z}"`} fill="none" stroke="#fff" stroke-width="${1.5 * u}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/></g>`; }
  if (ui.hand) s += `<g pointer-events="none" transform="translate(${ui.hand}) scale(${u * 1.5})"><path d="M-3 -1V-13a3 3 0 0 1 6 0V-3l7 1.5q3 .8 2.6 4L11 12H-1L-8 3q-1.500 -3 1.500 -3.500Z" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/></g>`;
  svg.innerHTML = s + '</g>';
  if (ui.kb && !clean) { const k = svg.querySelector(`[data-h="${ui.kb}"]`); if (k && document.activeElement !== k) k.focus({ preventScroll: true }); }
}
function zones(r) {
  const u = view.u, st = `stroke-width="${1.4 * u}" stroke-dasharray="${6 * u} ${4 * u}" pointer-events="none"`, q = S.rooms[r.id], o = org(r);
  if (wet(r.id)) { const E = window.BathEngine.STANDARDS[S.level].front; return q.items.map(f => { const a = f.acc[0], n = E[f.type], b = a.dir === 'top' ? [a.s0, a.o, a.s1, a.o + n] : a.dir === 'bottom' ? [a.s0, a.o - n, a.s1, a.o] : a.dir === 'left' ? [a.o, a.s0, a.o + n, a.s1] : [a.o - n, a.s0, a.o, a.s1]; return rect([b[0] + o[0], b[1] + o[1], b[2] + o[0], b[3] + o[1]], `fill="var(--amber)" fill-opacity=".09" stroke="var(--amber)" ${st}`); }).join(''); }
  return measure(S.cfg, r.id, q.items).flat().map(n => { const a = n.alt, d = n.min, b = a.d === 'down' ? [a.s0, a.o, a.s1, a.o + d] : a.d === 'up' ? [a.s0, a.o - d, a.s1, a.o] : a.d === 'right' ? [a.o, a.s0, a.o + d, a.s1] : [a.o - d, a.s0, a.o, a.s1]; return rect(b, `fill="var(--amber)" fill-opacity=".09" stroke="var(--amber)" ${st}`); }).join('');
}
function settle(jump) {
  const op = S.rooms.open.items; flow = op.length ? routes(S.cfg, op, S.level) : null;
  sync(); cancelAnimationFrame(anim);
  if (jump || still.matches) { off = {}; draw(); return; }
  const from = copy(off), t0 = performance.now();
  const step = now => { const k = clamp((now - t0) / 260, 0, 1), e = Math.pow(1 - k, 3); for (const i in from) off[i] = [from[i][0] * e, from[i][1] * e, from[i][2] ? 1 : 1 - e]; if (k === 1) off = {}; draw(); if (k < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
}

/* ---------- panel ---------- */
const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
function sync() {
  const r = roomOf(S.sel), q = S.rooms[S.sel], act = document.activeElement;
  document.querySelectorAll('.upPlan').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === S.plan)));
  put($('upRooms'), inside().sort((a, b) => (b.id === 'open') - (a.id === 'open')).map(k => `<button type="button" data-v="${k.id}" aria-pressed="${k.id === S.sel}">${nameRoom(k)}</button>`).join(''));
  $('upArea').textContent = areaOf(r).toFixed(1) + ' m²';
  for (const [k, el] of [['w', 'upW'], ['d', 'upD']]) { const v = sizeOf(S.cfg, S.sel, k), L = limitOf(S.cfg, S.sel, k); $(el + 'C').hidden = v == null; if (v == null) continue; $(el).min = L[0]; $(el).max = L[1]; $(el).value = v; $(el + 'N').min = L[0]; $(el + 'N').max = L[1]; if (act !== $(el + 'N')) $(el + 'N').value = v; }
  { const flex = /^r\d$/.test(S.sel); $('upUseC').hidden = !flex; if (flex) put($('upUse'), [['bed', 'Bedroom'], ...U.USES.map(k => [k, USE[k]])].map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${k === ((S.cfg.use || {})[S.sel] || 'bed')}">${t}</button>`).join('')); }
  $('upSmart').disabled = !B.rooms.some(k => (k.kind === 'single' || k.kind === 'double') && areaOf(k) < 8.995);
  { const now = sideNow(), pn = posNow(), dual = U.dualOf(S.cfg);
    put($('upSide'), [['short', 'Short side'], ['long', 'Long side'], ...(S.cfg.fam === 'A' && !roomOf('yard') ? [['right', 'Other short side']] : [])].map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${k === now}"${sideOk(k) ? '' : ' disabled'}>${t}</button>`).join(''));
    put($('upPos'), [['a', now === 'long' ? 'Off axis, left' : 'Off axis, back'], ['mid', 'Centre'], ['b', now === 'long' ? 'Off axis, right' : 'Off axis, facade']].map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${k === pn}"${dual ? ' disabled' : ''}>${t}</button>`).join(''));
    $('upMlC').hidden = S.cfg.fam !== 'H'; press('upMl', S.cfg.ml ? 1 : 0);
    const P2 = U.pairsOf(S.cfg); put($('upMerge'), P2.map(([x, y]) => `<button type="button" class="btn" data-v="${x}|${y}"><span>${nameRoom(roomOf(x))}</span> + <span>${nameRoom(roomOf(y))}</span></button>`).join('') + (S.cfg.was && S.cfg.was.length ? '<button type="button" class="btn dark" data-v="split">Split again</button>' : '') || '<span class="none">No two bedrooms side by side</span>'); }
  press('upLevel', S.level); press('upDoor', S.doorMode); $('upCode').disabled = S.code || !CODE[S.plan];
  const id = act && act.id, bath = wet(S.sel), M = bath ? null : measure(S.cfg, S.sel, q.items), list = [...new Set([...ALL[r.kind], ...q.want])];
  let AU = null; if (bath) { const b = r.rects[0], d = r.door, hz = isH(d.wall); AU = window.BathEngine.auditLayout(q.items, { W: b[2] - b[0], H: b[3] - b[1], level: S.level, door: { wall: d.wall, pos: hz ? (d.a - b[0] + 350) / (b[2] - b[0]) : (d.a - b[1] + 350) / (b[3] - b[1]), width: 700, swing: d.swing === 'in' ? 'in' : 'out' }, win: null }); }
  put($('upList'), list.map(t => {
    const i = q.items.findIndex(f => (f.t || f.type) === t), f = q.items[i], out = q.dropped.includes(t); let sub = '', tag = '';
    if (f) {
      if (bath) { const a = AU.items.find(k => k.type === t); sub = `<small>${fmt(isH(f.wall) ? f.w : f.h)} × ${fmt(isH(f.wall) ? f.h : f.w)} mm</small><small>In front: ${fmt(a.front)} mm, needs ${fmt(a.frontMin)}</small>`; tag = a.comfy ? '<span class="st ok">Comfortable</span>' : '<span class="st up">Minimum met</span>'; }
      else {
        const main = f.parts.filter(p => ['bed', 'table', 'sofa'].includes(p.k))[0] || f.parts[0], hz = isH(f.dir), w = hz ? main.r[2] - main.r[0] : main.r[3] - main.r[1], d = hz ? main.r[3] - main.r[1] : main.r[2] - main.r[0], n = M[i].slice().sort((a, b) => a.d / a.min - b.d / b.min)[0], nt = f.parts.filter(p => p.k === 'night').length;
        const LB = { side: 'Beside it', front: 'In front', chairs: 'Behind the chairs' };
        sub = `<small>${fmt(w)} × ${fmt(d)} mm</small>${nt ? `<small>Bedside tables: ${nt}</small>` : ''}${f.seats ? `<small>Seats: ${f.seats}</small>` : ''}<small>${LB[n.k]}: ${fmt(n.d)} mm, needs ${fmt(n.min)}</small>`;
        tag = M[i].every(k => k.d >= k.good) ? '<span class="st ok">Comfortable</span>' : '<span class="st up">Minimum met</span>';
      }
    } else if (out) tag = '<span class="st ver">No room</span>';
    return `<div class="lpRow"><input type="checkbox" id="upT-${t}" data-t="${t}" ${q.want.includes(t) ? 'checked' : ''}><label for="upT-${t}"><b>${nameOf(t, S.sel)}</b>${sub}</label>${tag}</div>`;
  }).join(''));
  if (id && id.startsWith('upT-') && $(id)) $(id).focus({ preventScroll: true });
  $('upAlt').disabled = !(q.alts && q.alts.length > 1);
  review();
}
/* dual key: the part behind each inner door */
function keys() { if (!U.dualOf(S.cfg)) return []; const w = S.cfg.w, a = S.cfg.fam === 'T' ? w.sub * B.H / 1e6 : (w.sub + 100 + w.sbath) * S.cfg.b / 1e6, f = areaOf(roomOf('foyer')); return [['Grandparents’ key', a], ['Family key', B.rooms.reduce((s, r) => s + areaOf(r), 0) - f - areaOf(roomOf('sub')) - areaOf(roomOf('sbath'))]]; }
function score() {
  let s = 100; const drops = inside().reduce((n, r) => n + S.rooms[r.id].dropped.length, 0); s -= drops * 10;
  for (const r of inside()) if (!wet(r.id)) s -= measure(S.cfg, r.id, S.rooms[r.id].items).flat().filter(n => n.d < n.good).length;
  const c = flow ? flow.circ / B.net : 0; if (c > .2) s -= Math.round((c - .2) * 100);
  if (flow) s -= flow.miss * 20;
  const low = B.rooms.filter(r => (r.kind === 'single' || r.kind === 'double') && areaOf(r) < 8.995).length + (B.net < 25 ? 1 : 0) + keys().filter(k => k[1] < 24.995).length; s -= low * 5;
  return { s: clamp(Math.round(s), 0, 100), drops, c, low };
}
function review() {
  if (!S || !B) return;
  const z = score(), beds = B.rooms.filter(r => r.kind === 'single' || r.kind === 'double');
  $('upScore').textContent = z.s; $('upScore').className = 'big' + (z.drops || z.low || (flow && flow.miss) ? '' : ' zero');
  put($('upVerd'), `<b>${z.drops ? 'Too tight for everything.' : 'Works.'}</b> <span>${z.drops ? 'Some pieces were taken out to keep the use space.' : z.low ? 'Furniture and routes work, but some sizes are below QCVN 04.' : 'Every piece keeps its use space and every room can be reached.'}</span>`);
  put($('upFacts'), [['Usable area', B.net.toFixed(1) + ' m²'], ['People', U.peopleOf(S.cfg)], ['Area to wall centres', B.gross.toFixed(1) + ' m²'], ['Walking routes', flow ? flow.circ.toFixed(1) + ' m²' : '…'], ['Share of the floor', Math.round(z.c * 100) + ' %']].map(f => `<div><span>${f[0]}</span><b>${f[1]}</b></div>`).join(''));
  let h = ''; const order = [S.sel, ...inside().map(r => r.id).filter(i => i !== S.sel)];
  let shown = 0;
  for (const id of order) {
    const r = roomOf(id), a = areaOf(r); if (!(r.kind === 'single' || r.kind === 'double') || a >= 8.995) continue;
    const L = U.usesFor(a), rc = ['w', 'd'].map(k => { const v = reach(id, k); return v ? `<button type="button" class="btn" data-a="size" data-r="${id}" data-k="${k}" data-v="${v}">${k === 'w' ? 'Width' : 'Depth'} ${fmt(v)}</button>` : ''; }).join('');
    h += `<div class="lpCard out"><span class="tag typ">${nameRoom(r)}</span><b>Too small for a bedroom: ${a.toFixed(1)} m²</b><p>Give it another job:</p><div class="lpBtns">${L.map((k, i) => `<button type="button" class="btn${i ? '' : ' dark'}" data-a="use" data-r="${id}" data-v="${k}">${USE[k]}</button>`).join('')}</div>${rc ? `<p>Or enlarge it to 9 m²:</p><div class="lpBtns">${rc}</div>` : ''}</div>`;
  }
  for (const id of order) {
    const r = roomOf(id), q = S.rooms[id], A = q.adv || { grow: {}, add: [] }, rn = `<span class="tag typ">${nameRoom(r)}</span>`;
    for (const t of q.dropped) { const g = A.grow[t]; h += `<div class="lpCard out">${rn}<b>Taken out: ${nameOf(t, id)}</b>${!g ? '<p>Finding the room size it needs…</p>' : g.w || g.d ? `<p>It fits again from:</p><div class="lpBtns">${['w', 'd'].map(k => g[k] ? `<button type="button" class="btn" data-a="size" data-r="${id}" data-k="${k}" data-v="${g[k]}">${k === 'w' ? 'Width' : 'Depth'} ${fmt(g[k])}</button>` : '').join('')}</div>` : '<p>It needs more width and more depth.</p>'}</div>`; }
    if (id !== S.sel && shown > 3) continue;
    A.add.forEach((a, i) => { shown++; h += `<div class="lpCard add">${rn}<b>Room for: ${nameOf(a.t, id)}</b><p>Open floor left ${fmt(a.plan.clear)} × ${fmt(a.plan.clear)} mm</p><div class="lpBtns"><button type="button" class="btn dark" data-a="add" data-r="${id}" data-v="${i}">Add it</button><button type="button" class="btn" data-a="peek" data-r="${id}" data-v="${i}" aria-pressed="${ui.ghost === null ? false : ui.ghost.id === id && ui.ghost.t === a.t}">Preview</button></div></div>`; });
    if (A.cut) { shown++; h += `<div class="lpCard cut">${rn}<b>Larger than it needs</b><p>The same furniture still fits, and ${A.cut.gain.toFixed(1)} m² is saved:</p><div class="lpBtns"><button type="button" class="btn" data-a="size" data-r="${id}" data-k="${A.cut.k}" data-v="${A.cut.v}">${A.cut.k === 'w' ? 'Width' : 'Depth'} ${fmt(A.cut.v)}</button></div></div>`; }
  }
  if (!h) h = inside().every(({ id }) => S.rooms[id].adv && S.rooms[id].adv.done) ? '<div class="lpCard"><b>Well filled</b><p>One more piece would crowd the walkway.</p></div>' : '<div class="lpCard"><p>Looking for room for more furniture…</p></div>';
  put($('upAdvice'), h);
  const L = [], add = (c, t, sm) => L.push(`<li class="${c}"><i>${{ ok: '✓', bad: '✕', ref: '!', inf: 'i' }[c]}</i><span><span>${t}</span>${sm ? `<small>${sm}</small>` : ''}</span></li>`);
  if (flow) {
    flow.miss ? add('bad', `Doors without a ${fmt(U.LV[S.level].main)} mm route: ${flow.miss}`) : add('ok', `${fmt(U.LV[S.level].main)} mm route from the front door to every room`, 'Common practice for a home; not a Vietnamese requirement.');
    const p = Math.round(z.c * 100); add(p <= 20 ? 'ok' : 'ref', `Walking routes take ${p} % of the usable floor`, p <= 20 ? 'Compact: the routes overlap in one straight strip.' : 'Put the doors closer together, or move furniture off the straight strip.');
  }
  add(B.hall <= 2500 ? 'ok' : 'ref', B.hall <= 2500 ? 'No long corridor: rooms open onto the common room' : `Corridor ${fmt(B.hall)} mm long`, B.hall > 2500 ? 'Put the front door on the long side to turn it into living space.' : B.hall ? `Longest passage between walls: ${fmt(B.hall)} mm` : '');
  { const f = B.front, cw = f.w - 100; add(cw >= 800 ? 'ok' : 'bad', `Front door: ${fmt(f.w)} mm opening, about ${fmt(cw)} mm clear (800 mm or more)`, 'QCVN 06:2022/BXD cl. 3.2.9: 800 mm wide, 1,900 mm high. The swing is free for apartments, cl. 3.2.10.'); }
  { const g = roomOf('loggia'), a = areaOf(g), q = g.rects[0]; add(a >= g.need - .005 ? 'ok' : 'ref', `Loggia: ${fmt(q[2] - q[0])} × ${fmt(q[3] - q[1])} mm, ${a.toFixed(1)} m² (${g.need} m² or more)`, 'TCVN 4450:2024 table 1. QCVN 04 sets no least size. Guard 1,400 mm high.'); }
  add('ok', 'Three doors: front 1,100, bedroom 800, bathroom 700 mm', 'Width of the opening. The clear width is about 100 mm less.');
  add('ok', 'Outside walls and pipe walls 200 mm, other partitions 100 mm');
  add(B.net >= 25 ? 'ok' : 'ref', `Usable area ${B.net.toFixed(1)} m² (25 m² or more)`, 'QCVN 04:2021/BXD cl. 2.2.4.1, apartments in apartment buildings.');
  for (const [n, a] of keys()) add(a >= 24.995 ? 'ok' : 'ref', `${n}: ${a.toFixed(1)} m² (25 m² or more)`, 'Our precaution: QCVN 04 has no clause of its own for dual key.');
  const np = U.peopleOf(S.cfg), pp = B.net / np; add(pp >= 8 ? 'ok' : 'ref', `${pp.toFixed(1)} m² per person for ${np} people (8 m² or more)`, 'Residence Law 2020 art. 20, for rented homes; provinces may ask for more.');
  if (S.cfg.elder && !(S.cfg.use || {})[S.cfg.elder]) { add('ok', 'Grandparents: bathroom next to the bedroom', 'Good practice for an ageing user; not a QCVN 04 limit.'); }
  for (const r of beds) { const a = areaOf(r); add(a >= 8.995 ? 'ok' : 'ref', `${nameRoom(r)}: ${a.toFixed(1)} m² (9 m² or more)`, 'QCVN 04:2021/BXD cl. 2.2.4.4.'); }
  for (const r of B.rooms) if (USE[r.kind]) add('inf', `${USE[r.kind]}: ${areaOf(r).toFixed(1)} m², sleeps nobody`, 'QCVN 04 asks for 9 m² only in bedrooms.');
  if (beds.length) add('ok', 'Every bedroom lies on the outside wall', 'QCVN 04:2021/BXD cl. 2.2.4.4: bedrooms naturally lit and ventilated. Windows are not drawn.');
  add('inf', 'Bathrooms have no window: fit an exhaust fan', 'QCVN 04:2021/BXD cl. 2.6.1.');
  put($('upChk'), L.join(''));
  // enough for everyone at the same time
  L.length = 0; const open0 = roomOf('open'), op = S.rooms.open.items, nd = np - (U.dualOf(S.cfg) ? 2 : 0), tb = op.find(f => f.t === 'dining'), so = op.find(f => f.t === 'sofa'), arms = op.filter(f => /^arm/.test(f.t)).length, wc = B.rooms.filter(r => wet(r.id) && r.id !== 'sbath').length;
  if (op.length) {
    const st = tb ? tb.seats : 0, sf = (so ? so.seats || 2 : 0) + arms;
    add(st >= nd ? 'ok' : 'ref', `Dining table: ${st} seats for ${nd} people`, tb ? (tb.vid[0] === 't' ? (open0.rects.some(q => Math.abs(tb.x - q[0]) < 60 || Math.abs(tb.x1 - q[2]) < 60 || Math.abs(tb.y - q[1]) < 60 || Math.abs(tb.y1 - q[3]) < 60) ? 'Chairs on both sides, one short end against the wall.' : 'Table stands free, chairs on both sides.') : 'The room is narrow: table along the wall.') : ''); add(sf >= nd ? 'ok' : 'ref', `Sofa and armchair: ${sf} seats for ${nd} people`);
    add(nd / wc <= 4 ? 'ok' : 'ref', `Bathrooms: ${wc} for ${nd} people`);
    for (const r of beds) { const n = U.sleeps(S.cfg, r.id), src = r.host === 'wic' ? [r, roomOf('wic')] : [r], len = src.flatMap(k => S.rooms[k.id].items).filter(f => /^wardrobe/.test(f.t)).reduce((s, f) => s + f.len, 0); add(len >= n * 750 ? 'ok' : 'ref', `${nameRoom(r)}: ${fmt(len)} mm of wardrobe for ${n} ${n > 1 ? 'people' : 'person'}`); }
    if (U.bigOf(S.cfg)) add('ok', 'Master suite: bedroom, walk-in closet, own bathroom'); else if (S.cfg.fam !== 'S') add('inf', 'No master suite: too small for a walk-in closet and a second bathroom');
  }
  put($('upCap'), L.join(''));
  L.length = 0; tech(add); put($('upTech'), L.join(''));
  L.length = 0; feng(add); put($('upFeng'), L.join('')); badges();
}
/* the size that brings a bedroom to 9 m² */
function reach(id, k) { const v0 = sizeOf(S.cfg, id, k), L = limitOf(S.cfg, id, k); for (let v = v0 + 50; v <= L[1]; v += 50) if (areaOf(build(sized(S.cfg, id, k, v)).rooms.find(r => r.id === id)) >= 8.995) return v; return 0; }
/* rooms whose job changed start again with the furniture of the new job */
function refit(was) { for (const r of B.rooms) if (was[r.id] !== r.kind) Object.assign(S.rooms[r.id], { want: wantOf(S.cfg, r), items: [], dropped: [], pins: {}, key: '', adv: null, alts: null, clearAt: null }); }
const kinds = () => Object.fromEntries(B.rooms.map(r => [r.id, r.kind]));
function setUse(id, u) { const was = kinds(); remember(); S.sel = id; ui.ghost = null; S.cfg.use = { ...S.cfg.use }; if (u === 'bed') delete S.cfg.use[id]; else S.cfg.use[id] = u; delete S.cfg.doorPos[id]; delete S.cfg.winPos[id]; B = build(S.cfg); refit(was); settle(true); solveAll(); }
$('upSmart').addEventListener('click', () => { const c = U.smart(S.cfg); if (!c) return; const was = kinds(); remember(); ui.ghost = null; view = null; reshape(c); refit(was); settle(true); solveAll(); const n = B.rooms.filter(r => (r.kind === 'single' || r.kind === 'double') && areaOf(r) < 8.995).length; say(n ? 'Small rooms have a new job. The bedroom still needs a wall moved.' : 'Small rooms have a new job, and the bedroom now has 9 m² in the same outline.'); });
/* the front door: which side, and where along it */
const SIDE = { short: 'left', long: 'top', right: 'right' };
const sideOk = k => U.dualOf(S.cfg) ? k !== 'right' : S.cfg.fam === 'H' ? k !== 'right' : U.spansOf(roomOf('open'), SIDE[k], B.W).length > 0;
const sideNow = () => ({ left: 'short', top: 'long', right: 'right' })[B.front.wall];
function posNow() { const z = S.cfg.entry && S.cfg.entry.pos; if (typeof z === 'string') return z; const f = B.front, T = (f.wall === 'top' ? B.W : B.H) / 2, m = f.a + f.w / 2; return Math.abs(m - T) < 350 ? 'mid' : m < T ? 'a' : 'b'; }
/* a new outline or door side: furnish every room again */
function relayout(c) { const was = kinds(); remember(); ui.ghost = null; view = null; off = {}; S.cfg = c; B = build(c); if (!roomOf(S.sel)) S.sel = 'open'; for (const r of B.rooms) { const q = S.rooms[r.id] || (S.rooms[r.id] = {}); Object.assign(q, { want: was[r.id] === r.kind && q.want ? q.want : wantOf(c, r), items: [], dropped: [], pins: {}, key: '', adv: null, alts: null, clearAt: null, o: org(r) }); } settle(true); return solveAll({ fresh: true }); }
function setEntry(side, pos) {
  let c = copy(S.cfg);
  if (U.dualOf(c)) { if (side === sideNow()) return; c = side === 'short' ? copy(PLANS[S.plan].alt.short) : copy(PLANS[S.plan]); }
  else c.entry = { side, pos };
  relayout(Object.assign(c, { doorPos: {}, winPos: {}, doorSwing: {} }));
}
$('upSide').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setEntry(b.dataset.v, posNow()); });
$('upPos').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setEntry(sideNow(), b.dataset.v); });
$('upMl').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.getAttribute('aria-pressed') !== 'true') { const c = copy(S.cfg); c.ml = b.dataset.v === '1'; relayout(c); } });
$('upMerge').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === 'split') relayout(U.split(S.cfg)); else { const [x, y] = b.dataset.v.split('|'); relayout(U.merge(S.cfg, x, y)); } });
$('upUse').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.getAttribute('aria-pressed') !== 'true') setUse(S.sel, b.dataset.v); });
/* a figure walks from the front door to every room, on the route the planner keeps free */
async function walkIn() {
  if (demoOn || drag) return; if (walkNo) { walkNo = 0; return; }
  if (!flow || !flow.routes.length) return; const no = walkNo = performance.now(), btn = $('upWalk'); btn.setAttribute('aria-pressed', 'true'); const kept = ui.flow;
  if (still.matches) { ui.flow = true; draw(); say('Walking routes from the front door'); setTimeout(() => { ui.flow = kept; walkNo = 0; btn.setAttribute('aria-pressed', 'false'); draw(); }, 5000); return; }
  $('upFig').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  for (const f of flow.routes) {
    const P = f.pts, seg = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), len = seg.reduce((a, b) => a + b, 0), T = Math.max(900, len / 5.2), t0 = performance.now(), r = roomOf(f.to);
    say(f.to === 'counter' ? 'To the kitchen' : f.to === 'loggia' ? 'To the loggia' : f.to === 'yard' ? 'To the drying yard' : r ? nameRoom(r) : '');
    await new Promise(done => { const step = now => {
      if (walkNo !== no || drag || !view) { walkNo = walkNo === no ? 0 : walkNo; return done(); } const k = Math.min(1, (now - t0) / T); let d = len * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2), i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
      const a = P[i], b = P[i + 1], e = seg[i] ? d / seg[i] : 0, at = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], u = view.u; let g = document.getElementById('upDot');
      if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'upDot'; g.setAttribute('pointer-events', 'none'); svg.appendChild(g); }
      g.innerHTML = `<polyline points="${[...P.slice(0, i + 1), at].map(q => q.map(Math.round).join()).join(' ')}" fill="none" stroke="var(--red)" stroke-width="${3 * u}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${1 * u} ${7 * u}"/><circle cx="${at[0]}" cy="${at[1]}" r="${13 * u}" fill="var(--red)" stroke="var(--bg)" stroke-width="${2 * u}"/>${man(at[0], at[1] - 8.500 * u, 16 * u, '#fff')}`;
      k < 1 ? requestAnimationFrame(step) : setTimeout(done, 420); }; requestAnimationFrame(step); });
    if (walkNo !== no || drag) break;
  }
  const g = document.getElementById('upDot'); if (g) g.remove(); if (walkNo === no) walkNo = 0; btn.setAttribute('aria-pressed', 'false');
}
$('upWalk').addEventListener('click', walkIn);

/* one address holds the whole plan: sizes, front door, merged rooms, uses, furniture. Everything read back is checked against the plan it claims to be */
const NUMS = ['b', 'c', 'd', 'o', 'wd', 'nd', 'lg'];
function pack() {
  const c = S.cfg, x = { p: S.plan, a: c.fam === 'K' ? 1 : 0, w: c.w, n: {}, e: c.entry ? [c.entry.side, c.entry.pos] : 0, m: (c.was || []).map(z => [z.keep, z.off]), u: c.use || {}, l: S.level, r: S.doorMode, q: S.code ? 1 : 0, f: Object.fromEntries(inside().map(r => [r.id, S.rooms[r.id].want])) };
  const pin = {}; for (const r of inside()) { const q = S.rooms[r.id], o = org(r); if (q.items.length && (Object.keys(q.pins).length || q.alt)) pin[r.id] = q.items.map(f => [f.t || f.type, Math.round(f.cx - o[0]), Math.round(f.cy - o[1]), f.vid]); }
  if (Object.keys(pin).length) x.k = pin;
  if ('ml' in c) x.v = c.ml ? 1 : 0; for (const k of NUMS) if (typeof c[k] === 'number') x.n[k] = c[k];
  return btoa(J(x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpack(code) {
  try {
    const x = JSON.parse(atob(String(code).slice(0, 6000).replace(/-/g, '+').replace(/_/g, '/'))), has = (o, k) => Object.prototype.hasOwnProperty.call(o, k); if (!has(PLANS, x.p)) return null;
    let c = copy(x.a && PLANS[x.p].alt ? PLANS[x.p].alt.short : PLANS[x.p]); Object.assign(c, { doorPos: {}, winPos: {}, doorSwing: {} });
    for (const m of (Array.isArray(x.m) ? x.m : []).slice(0, 4)) { const pr = U.pairsOf(c).find(q => q.includes(m[0]) && q.includes(m[1])); if (pr) c = U.merge(c, pr[0], pr[1]); }
    if (x.u && typeof x.u === 'object') { const use = {}; for (const k of Object.keys(x.u)) if (/^r\d$/.test(k) && +k[1] < c.beds.length && U.USES.includes(x.u[k])) use[k] = x.u[k]; c.use = use; }
    if (Array.isArray(x.e) && !U.dualOf(c) && ['short', 'long', 'right'].includes(x.e[0])) c.entry = { side: x.e[0], pos: ['a', 'mid', 'b'].includes(x.e[1]) ? x.e[1] : Number.isFinite(x.e[1]) ? snap(clamp(x.e[1], 0, 40000)) : 'mid' };
    if ('ml' in c) c.ml = !!x.v;
    const num = (v, d) => Number.isFinite(v) ? snap(clamp(v, 800, 9000)) : d;
    for (const k of Object.keys(c.w)) c.w[k] = num(x.w && x.w[k], c.w[k]); for (const k of NUMS) if (x.n && Number.isFinite(x.n[k])) c[k] = num(x.n[k], c[k]);
    c = fix(c); const b = build(c), want = {}, pins = {};
    for (const r of b.rooms) if (x.f && Array.isArray(x.f[r.id]) && ALL[r.kind]) want[r.id] = [...new Set(x.f[r.id])].filter(t => ALL[r.kind].includes(t));
    for (const r of b.rooms) if (x.k && Array.isArray(x.k[r.id]) && ALL[r.kind]) for (const q of x.k[r.id].slice(0, 20)) if (Array.isArray(q) && ALL[r.kind].includes(q[0]) && Number.isFinite(q[1]) && Number.isFinite(q[2])) (pins[r.id] = pins[r.id] || {})[q[0]] = { x: clamp(q[1], 0, 30000), y: clamp(q[2], 0, 30000), vid: typeof q[3] === 'number' || /^[\w.:|-]{1,40}$/.test(String(q[3])) ? q[3] : undefined, n: 40 };
    return { plan: x.p, cfg: c, want, pins, level: x.l === 'comfort' ? 'comfort' : 'min', door: ['auto', 'swing', 'slide'].includes(x.r) ? x.r : 'auto', code: !!x.q };
  } catch (e) { return null; }
}
$('upLink').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?layout=' + pack() + '#plan';
  try { await navigator.clipboard.writeText(url); say('Link copied. It opens this exact layout.'); } catch (e) { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* blocked */ } t.remove(); say(ok ? 'Link copied. It opens this exact layout.' : 'The browser blocked copying.'); }
});
/* full screen */
{ const box = document.querySelector('.up .lp'), b = $('upFull'); if (!document.fullscreenEnabled || !box.requestFullscreen) b.hidden = true; else { b.addEventListener('click', () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen().catch(() => {})); document.addEventListener('fullscreenchange', () => { b.setAttribute('aria-pressed', String(document.fullscreenElement === box)); view = null; draw(); }); } }
/* who lives here: only the plans that sleep that many */
$('upWho').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; press('upWho', b.dataset.v); const v = b.dataset.v; let first = null; document.querySelectorAll('.upPlan').forEach(k => { const n = +k.dataset.n, dual = k.dataset.p === 'C100', ok = v === 'all' || (v === 'dual' ? dual : v === '2' ? n <= 2 : v === '4' ? n > 2 && n <= 4 : n > 4); k.hidden = !ok; if (ok && !first) first = k; }); const now = document.querySelector(`.upPlan[data-p="${S.plan}"]`); if (first && now && now.hidden) start(first.dataset.p, false); });
/* one list of checks at a time, with the number of open points on each button */
$('upTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; press('upTabs', b.dataset.v); document.querySelectorAll('.upList').forEach(l => { l.hidden = l.id !== b.dataset.v; }); });
function badges() { $('upTabs').querySelectorAll('button').forEach(b => { const n = $(b.dataset.v).querySelectorAll('.ref,.bad').length, i = b.querySelector('i'); i.textContent = n || '✓'; i.className = n ? 'n' : 'ok'; }); }

/* the three views of the tab: planner, areas and rules, services */
if ($('upView')) {
  const go = v => { press('upView', v); $('upView').querySelectorAll('button').forEach(b => { $(b.dataset.v).hidden = b.dataset.v !== v; }); };
  $('upView').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); });
  $('upTable').addEventListener('click', e => { if (e.target.closest('button')) { go('upA'); $('upView').scrollIntoView({ block: 'start' }); } }, true);
}

/* shows the gesture on the drawing itself, then puts everything back */
let demoOn = 0;
async function demo() {
  if (demoOn || drag) return; cancelAnimationFrame(anim); off = {}; ui.ghost = null; const was = J(S), no = ++demoOn, c0 = copy(S.cfg); $('upDemo').disabled = true;
  const pick = handles().find(h => h.ax === 'x' && h.id.includes('|') && /r\d/.test(h.id)) || handles().find(h => h.ax === 'x' && h.id.includes('|')) || handles()[0], hz = pick.ax === 'y'; ui.frozen = true;
  $('upFig').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  for (const [v, t] of [[0, 'Press the red handle'], [300, 'Pull away from a room: it grows'], [-300, 'Push into a room: it shrinks'], [0, 'Let go: the furniture settles']]) {
    const c = dragWall(c0, pick.id, v); Object.assign(c, { doorPos: S.cfg.doorPos, winPos: S.cfg.winPos, doorSwing: S.cfg.doorSwing }); reshape(c);
    const h = handles().find(k => k.id === pick.id); ui.hand = [h.x, h.y + (hz ? 0 : 6 * view.u)]; settle(true); say(t);
    await solveAll({ live: true }); await new Promise(r => setTimeout(r, 1300)); if (drag || no !== demoOn) break;
  }
  ui.hand = null; ui.frozen = false; demoOn = 0; $('upDemo').disabled = false; if (!drag) restore(was);
}
$('upDemo').addEventListener('click', demo);
/* pipes, risers, beams */
const apart = (p, q) => Math.hypot(Math.max(p[0] - q[2], q[0] - p[2], 0), Math.max(p[1] - q[3], q[1] - p[3], 0));
function tech(add) {
  const baths = B.rooms.filter(r => wet(r.id)), yd = roomOf('yard'), ck = S.rooms.open.items.find(f => f.t === 'counter'), wc = B.shafts.filter(q => q.k === 'wc').map(q => q.r), ks = B.shafts.filter(q => q.k === 'kit').map(q => q.r), box = f => [f.x, f.y, f.x1, f.y1];
  if (yd) { const a = areaOf(yd), q = yd.rects[0]; add(a >= U.YARD - .005 ? 'ok' : 'ref', `Drying yard: ${fmt(q[2] - q[0])} × ${fmt(q[3] - q[1])} mm, ${a.toFixed(1)} m² (3 m² or more)`, 'TCVN 4450:2024 table 1: washing and drying, from two bedrooms.');
    if (ck) { const d = yd.door, g = yd.host === 'loggia' ? 1e5 : apart(box(ck), isH(d.wall) ? [d.a, d.at - 1, d.a + d.w, d.at] : [d.at, d.a, d.at + 1, d.a + d.w]); add(g <= 3000 ? 'ok' : 'ref', g > 9e4 ? 'Yard is reached through the loggia, not from the kitchen' : `Kitchen counter to the yard door: ${fmt(g)} mm`); }
    if (q[0] < 0 || (q[1] < 0 && S.cfg.fam === 'T')) add('inf', 'The yard needs open air: a light well beside the neighbour, or an end unit', 'Living room keeps the whole facade; the yard stands by the kitchen.');
    else if (q[1] < 0 && B.front.wall === 'top') add('ref', 'Front door on the long side: the yard would open onto the landing', 'Keep the front door on the short side in this plan.'); }
  else if (S.cfg.beds.length < 2) add('inf', 'No drying yard: asked for from two bedrooms');
  const far = baths.map(r => [r, Math.min(...wc.map(q => apart(r.rects[0], q)))]).sort((p, q) => q[1] - p[1])[0];
  add(far[1] <= 2500 ? 'ok' : 'ref', `Farthest bathroom to its riser: ${fmt(far[1])} mm`, 'Soil pipe 110 mm, fall 2 %: every metre needs 20 mm of depth under the floor.');
  const pair = baths.some(p => baths.some(q => p !== q && apart(p.rects[0], q.rects[0]) >= 190 && apart(p.rects[0], q.rects[0]) <= 510)); if (baths.length > 1) add(pair ? 'ok' : 'ref', pair ? 'Two bathrooms back to back: 200 mm pipe wall, one riser' : 'Bathrooms do not share a pipe wall');
  if (ck) { const t = !ck.free && U.thickAt(B, ck.dir, ck.at, ck.a, ck.a + ck.len); add(t ? 'ok' : 'ref', t ? 'Wall behind the kitchen: 200 mm' : 'Wall behind the kitchen is 100 mm: thicken it to 200 mm', 'Carries wall cabinets, water and power.');
    const g = Math.min(...(ks.length ? ks : wc).map(q => apart(box(ck), q))); add(g <= 3000 ? 'ok' : 'ref', `Kitchen to its riser: ${fmt(g)} mm`, ks.length ? 'Separate riser: grease does not join the soil pipe.' : 'Shared with the bathroom riser.'); }
  add('inf', 'Edge beam 300 mm wide along the outside walls: 100 mm shows inside the room', 'Columns 200 × 800 mm stay in the wall. Sizes assumed; the structural engineer decides.');
}
/* customs many families ask for; none of them is a rule of the code */
function feng(add) {
  const bedsIn = B.rooms.filter(r => S.rooms[r.id].items.some(f => f.t === 'bed')).map(r => ({ r, f: S.rooms[r.id].items.find(f => f.t === 'bed') })), names = a => a.map(b => nameRoom(b.r)).join(', '), open = roomOf('open'), op = S.rooms.open.items;
  const say2 = (bad, good, no) => bad.length ? add('ref', no, names(bad)) : add('ok', good);
  if (bedsIn.length) {
    say2(bedsIn.filter(b => b.f.free || U.headWall(b.f, B).facade), 'Bedheads stand on a solid inner wall', 'Bedhead on the outside wall');
    say2(bedsIn.filter(b => { const d = b.r.door || open.entry; return U.footDoor(b.f, d); }), 'No door straight at the foot of a bed', 'Door straight at the foot of the bed');
    say2(bedsIn.filter(b => U.headWall(b.f, B).wet), 'No bedhead on a bathroom wall', 'Bedhead on a bathroom wall');
  }
  const ck = op.find(f => f.t === 'counter'), so = op.find(f => f.t === 'sofa'), e = open.entry, wd = B.rooms.filter(r => wet(r.id) && (r.host || 'open') === 'open').map(r => r.door);
  if (ck) { add(U.faces(ck, isH(e.wall) ? e.a + e.w / 2 : e.at, isH(e.wall) ? e.at : e.a + e.w / 2, 9000) ? 'ref' : 'ok', U.faces(ck, isH(e.wall) ? e.a + e.w / 2 : e.at, isH(e.wall) ? e.at : e.a + e.w / 2, 9000) ? 'Kitchen counter faces the front door' : 'Hob does not face the front door'); const b = wd.some(d => U.faces(ck, d.a + d.w / 2, d.at, 3500)); add(b ? 'ref' : 'ok', b ? 'Kitchen counter faces a bathroom door' : 'Hob does not face a bathroom door'); add('ok', 'Hob and sink are kept apart on the counter'); }
  if (so) add(so.dir === 'bottom' ? 'ref' : 'ok', so.dir === 'bottom' ? 'Sofa turns its back to the loggia' : 'Sofa has its back covered and sees the loggia');
  const end = B.rooms.find(r => r.door && (r.host || 'open') === 'open' && r.door.wall === e.wall && Math.min(r.door.a + r.door.w, e.a + e.w) - Math.max(r.door.a, e.a) > 100);
  add(end ? 'ref' : 'ok', end ? (end.id === 'wic' ? 'Front door looks straight at the door of the master suite: keep it closed, or hang a screen' : 'Front door looks straight at a bedroom door: keep it closed, or hang a screen') : 'Front door does not look straight at another door');
  { const b = wd.some(d => d.wall === e.wall && Math.min(d.a + d.w, e.a + e.w) - Math.max(d.a, e.a) > 100); add(b ? 'ref' : 'ok', b ? 'A bathroom door faces the front door' : 'No bathroom door faces the front door'); }
  { const L = roomOf('loggia').full, b = e.wall === 'top' && Math.min(L[1], e.a + e.w) - Math.max(L[0], e.a) > 100; add(b ? 'ref' : 'ok', b ? 'Front door in line with the loggia door: stand a shelf or screen between them' : 'Front door is not in line with the loggia door'); }
}
$('upAdvice').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'use') { setUse(b.dataset.r, b.dataset.v); return; } const id = b.dataset.r, v = +b.dataset.v, q = S.rooms[id];
  if (b.dataset.a === 'size') { remember(); S.sel = id; ui.ghost = null; view = null; reshape(fix(sized(S.cfg, id, b.dataset.k, v))); solveAll(); }
  if (b.dataset.a !== 'size' && !(q.adv && q.adv.add[v])) return;
  if (b.dataset.a === 'add') { const a = q.adv.add[v]; remember(); q.want = [...q.want, a.t]; ui.ghost = null; usePlan(id, a.plan); q.alts = [a.plan]; q.key = keyOf(roomOf(id)); settle(); solveAll(); }
  if (b.dataset.a === 'peek') { const a = q.adv.add[v], on = ui.ghost && ui.ghost.id === id && ui.ghost.t === a.t; ui.ghost = on ? null : { id, t: a.t, plan: a.plan }; cancelAnimationFrame(anim); off = {}; draw(); review(); }
});

/* ---------- drag ---------- */
const toMM = (e, m) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
svg.addEventListener('pointerdown', e => {
  if (e.button || demoOn) return;
  if (ui.ghost) { ui.ghost = null; draw(); review(); return; }
  const h = e.target.closest('[data-h]'), f = e.target.closest('[data-t]'), r = e.target.closest('[data-room]'), m = svg.getScreenCTM().inverse(), p = toMM(e, m);
  if (h) { e.preventDefault(); svg.setPointerCapture(e.pointerId); drag = { k: 'wall', id: h.dataset.h, front: B.front, m, p, cfg: copy(S.cfg), was: J(S), W: B.W, H: B.H }; ui.frozen = true; return; }
  if (f) { if (!wet(f.dataset.r)) { e.preventDefault(); svg.setPointerCapture(e.pointerId); drag = { k: 'fx', id: f.dataset.r, t: f.dataset.t, m, p, dx: 0, dy: 0, was: J(S) }; } pick(f.dataset.r); return; }
  if (r) pick(r.dataset.room);
});
function pick(id) { if (S.sel === id || id === 'foyer' || AIR.includes(id)) return; S.sel = id; sync(); cancelAnimationFrame(anim); off = {}; draw(); advise(); }
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const p = toMM(e, drag.m), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
  if (!drag.moved && Math.hypot(dx, dy) < 5 * view.u) return;
  drag.moved = true;
  if (drag.k === 'fx') { drag.dx = dx; drag.dy = dy; draw(); return; }
  if (drag.id === 'entry') { const f = drag.front, hz2 = f.wall === 'top', v = snap(f.a + (hz2 ? dx : dy)); if (v === drag.key) return; drag.key = v; S.cfg = { ...S.cfg, entry: { side: f.wall === 'top' ? 'long' : f.wall === 'right' ? 'right' : 'short', pos: v } }; B = build(S.cfg); settle(true); solveAll({ live: true }); return; }
  const hz = ['top', 'bottom', 'band', 'corr', 'log', 'wd'].includes(drag.id), c = dragWall(drag.cfg, drag.id, hz ? dy : dx), key = J([c.w, c.b, c.o, c.c, c.d, c.lg, c.wd]);
  if (key === drag.key) return; drag.key = key;
  Object.assign(c, { doorPos: S.cfg.doorPos, winPos: S.cfg.winPos, doorSwing: S.cfg.doorSwing });
  reshape(c); ui.shift = [drag.id === 'left' ? drag.W - B.W : 0, drag.id === 'top' ? drag.H - B.H : 0];
  settle(true); solveAll({ live: true });
});
let kbT = 0;
svg.addEventListener('keydown', e => {
  const h = e.target.closest('[data-h]'); if (!h || demoOn) return; if (e.key === 'Tab') { ui.kb = null; return; }
  const D = { ArrowLeft: [-1, 'x'], ArrowRight: [1, 'x'], ArrowUp: [-1, 'y'], ArrowDown: [1, 'y'] }[e.key], id = h.dataset.h, q = handles().find(k => k.id === id); if (!D || !q || D[1] !== q.ax) return;
  e.preventDefault(); if (!kbT) remember(); ui.kb = id; const c = dragWall(S.cfg, id, D[0] * (e.shiftKey ? 200 : 50)); Object.assign(c, { doorPos: S.cfg.doorPos, winPos: S.cfg.winPos, doorSwing: S.cfg.doorSwing }); reshape(c); S.code = false; settle(true); clearTimeout(kbT); kbT = setTimeout(() => { kbT = 0; solveAll(); }, 350);
});
svg.addEventListener('pointerdown', () => { ui.kb = null; walkNo = 0; }, true);
function endDrag() {
  if (!drag) return; const d = drag; drag = null; ui.frozen = false; ui.shift = [0, 0];
  if (!d.moved) { draw(); return; }
  undo.push(d.was); $('upUndo').disabled = false;
  if (d.k === 'wall') { S.code = false; solveAll(); return; }
  const q = S.rooms[d.id], f = q.items.find(k => k.t === d.t), o = org(roomOf(d.id)); if (!f) return;
  q.pins = { ...Object.fromEntries(Object.entries(q.pins).map(([t, v]) => [t, { ...v, n: 40 }])), [d.t]: { x: f.cx + d.dx - o[0], y: f.cy + d.dy - o[1], vid: f.vid, n: 30 } };
  off[d.id + d.t] = [d.dx, d.dy, 1]; draw(); dropPiece(d, q);
}
/* the engine puts the piece on the closest place that works and moves the others out of the way */
async function dropPiece(d, q) {
  const was = [...q.dropped]; await solveAll({ force: d.id });
  const lost = q.dropped.filter(t => !was.includes(t));
  if (lost.length && !drag) { undo.length && restore(undo.pop()); say('No place there keeps the use space, so the piece went back.'); }
}
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);
function say(t) { const e = $('upSay'); e.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { e.textContent = ''; }, 6000); }
function restore(s) { solveNo++; engine.drop(); $('upFig').removeAttribute('aria-busy'); S = JSON.parse(s); B = build(S.cfg); ui.ghost = null; off = {}; view = null; $('upUndo').disabled = !undo.length; settle(true); advise(); if (B.rooms.some(r => S.rooms[r.id].key !== keyOf(r))) solveAll(); }

/* ---------- controls ---------- */
$('upPlans').innerHTML = KEY.map(k => {
  const p = PLANS[k], c = { ...copy(p), doorPos: {}, winPos: {} }, b = build(c), m = 300;
  return `<button type="button" class="btn upPlan" data-p="${k}" data-n="${U.peopleOf(p)}" aria-pressed="false"><svg viewBox="${-m - b.side} ${-m - b.up} ${b.W + 2 * m + b.side} ${b.low + 2 * m + b.up}" aria-hidden="true">${b.rooms.filter(r => AIR.includes(r.kind)).map(r => r.rects[0]).map(q => `<rect x="${q[0] - 60}" y="${q[1] - 100}" width="${q[2] - q[0] + 120}" height="${q[3] - q[1] + 160}" fill="var(--amberbg)" stroke="currentColor" stroke-width="90"/>`).join('')}<rect x="-100" y="-100" width="${b.W + 200}" height="${b.H + 200}" fill="var(--bg)" stroke="currentColor" stroke-width="200"/>${b.rooms.filter(r => wet(r.id)).map(r => rect(r.rects[0], 'fill="var(--blue)" fill-opacity=".35"')).join('')}${b.walls.map(q => rect(q, 'fill="currentColor"')).join('')}</svg><span><b>Type ${p.kind}</b><span class="upA">${SIZE(k)} m²</span></span><span class="upT">${TYPE[k][0]}</span><span class="upN">${manIcon}<span>× ${U.peopleOf(p)}</span></span>${ERA[p.kind] ? `<span class="upE">${ERA[p.kind]}</span>` : ''}</button>`;
}).join('');
$('upPlans').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) start(b.dataset.p, false); });
/* every plan against the size rules: as drawn, and enlarged where the drawing falls short */
const facts = (k, code) => {
  const c = Object.assign(copy(PLANS[k]), code ? copy(CODE[k]) : {}, { doorPos: {}, winPos: {} }), b = build(c), bd = b.rooms.filter(r => r.kind === 'single' || r.kind === 'double').map(areaOf);
  const ar = k => b.rooms.filter(r => r.id === k).reduce((q, r) => q + areaOf(r), 0);
  return { lg: ar('loggia') + ar('mlog'), yd: ar('yard'), net: b.net, gross: b.gross, bed: bd.length ? Math.min(...bd) : null, people: U.peopleOf(c), ok: b.net >= 24.995 && bd.every(a => a >= 8.995) };
};
$('upTable').innerHTML = KEY.map(k => {
  const f = facts(k), g = CODE[k] ? facts(k, true) : null, [t, n] = TYPE[k], cell = (l, v, bad) => `<td${bad ? ' class="bad"' : ''}><small>${l}</small><b>${v}</b></td>`;
  return `<tr><th scope="row"><span>Type ${PLANS[k].kind}</span> <span>${SIZE(k)} m²</span><small>${t}</small></th>${cell('Household', `${n} ${n > 1 ? 'generations' : 'generation'}, ${f.people} people`)}${cell('To wall centres', f.gross.toFixed(1) + ' m²')}${cell('Loggia', f.lg.toFixed(1) + ' m²')}${cell('Drying yard', f.yd ? f.yd.toFixed(1) + ' m²' : '–')}${cell('Usable, 25 or more', f.net.toFixed(1) + ' m²', f.net < 24.995)}${cell('Smallest bedroom, 9 or more', f.bed == null ? '–' : f.bed.toFixed(1) + ' m²', f.bed != null && f.bed < 8.995)}${cell('Per person', (f.net / f.people).toFixed(1) + ' m²')}<td class="act">${f.ok ? '<span class="st ok">Meets</span>' : '<span class="st ver">Too small</span>'}<button type="button" class="btn" data-p="${k}"${f.ok ? '' : ' data-c="1"'}>${f.ok ? 'Open plan' : `Enlarged: ${g.gross.toFixed(0)} m²`}</button></td></tr>`;
}).join('');
$('upTable').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; start(b.dataset.p, !!b.dataset.c); $('upPlans').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); });
$('upRooms').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) pick(b.dataset.v); });
for (const [k, el] of [['w', 'upW'], ['d', 'upD']]) {
  let armed = false;
  const go = (v, live) => { v = parseInt(v, 10); if (!v) { sync(); return; } if (!armed) { remember(); armed = true; } const L = limitOf(S.cfg, S.sel, k), n = clamp(snap(v), ...L); if (n !== sizeOf(S.cfg, S.sel, k)) { reshape(fix(sized(S.cfg, S.sel, k, n))); S.code = false; settle(true); solveAll({ live }); } else if (!live) solveAll(); if (!live) { armed = false; $(el + 'N').value = sizeOf(S.cfg, S.sel, k); } };
  $(el).addEventListener('input', () => { $(el + 'N').value = $(el).value; go($(el).value, true); });
  $(el).addEventListener('change', () => go($(el).value, false)); $(el + 'N').addEventListener('change', () => go($(el + 'N').value, false));
}
$('upList').addEventListener('change', e => { const t = e.target.dataset.t, q = S.rooms[S.sel]; remember(); if (e.target.checked) q.want = [...new Set([...q.want, t])]; else { q.want = q.want.filter(k => k !== t); q.dropped = q.dropped.filter(k => k !== t); delete q.pins[t]; } solveAll(); });
const seg = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.getAttribute('aria-pressed') === 'true') return; remember(); fn(b.dataset.v); sync(); solveAll(); });
seg('upLevel', v => { S.level = v; }); seg('upDoor', v => { S.doorMode = v; });
$('upCode').addEventListener('click', () => start(S.plan, true));
$('upReset').addEventListener('click', () => start(S.plan, false));
$('upBest').addEventListener('click', () => { remember(); for (const q of Object.values(S.rooms)) { q.pins = {}; q.key = ''; } solveAll({ fresh: true }); });
$('upAlt').addEventListener('click', () => { const q = S.rooms[S.sel]; if (!q.alts || q.alts.length < 2) return; remember(); q.alt = ((q.alt || 0) + 1) % q.alts.length; usePlan(S.sel, q.alts[q.alt]); q.key = keyOf(roomOf(S.sel)); settle(); solveAll(); });
$('upUndo').addEventListener('click', () => { if (undo.length) restore(undo.pop()); });
for (const [id, k] of [['upLf', 'flow'], ['upLz', 'zones'], ['upLd', 'dims'], ['upLn', 'names'], ['upLs', 'struct']]) $(id).addEventListener('click', () => { ui[k] = !ui[k]; $(id).setAttribute('aria-pressed', String(ui[k])); view = null; draw(); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && undo.length) { e.preventDefault(); restore(undo.pop()); } });
new ResizeObserver(() => { if (!drag) { view = null; draw(); } }).observe(svg);

/* ---------- downloads: on white, colours written out ---------- */
const INK = { bg: '#ffffff', paper: '#f6f8fa', ink: '#14181f', mute: '#56606d', line: '#d5dbe2', red: '#c8191e', blue: '#0469a8', amber: '#b45f06', amberbg: '#fdf0dc', bluebg: '#e2f0fa', bldg: '#d7eaf7' };
function sheet() {
  const sel = S.sel; cancelAnimationFrame(anim); off = {}; ui.ghost = null; draw(true);
  const c = svg.cloneNode(true), v = view; S.sel = sel; draw();
  ['id', 'style', 'class', 'tabindex'].forEach(a => c.removeAttribute(a));
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', Math.round(v.w / 5)); c.setAttribute('height', Math.round(v.h / 5)); c.setAttribute('font-family', 'Arial, Helvetica, sans-serif');
  return { w: v.w, h: v.h, txt: new XMLSerializer().serializeToString(c).replace(/var\(--(\w+)\)/g, (_, k) => INK[k] || '#000').replace('</defs>', `</defs><rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#ffffff"/>`) };
}
const save = (blob, ext) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `unit-${S.plan}.${ext}`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
$('upSvg').addEventListener('click', () => save(new Blob([sheet().txt], { type: 'image/svg+xml' }), 'svg'));
$('upPng').addEventListener('click', () => { const x = sheet(), img = new Image(), k = 2800 / Math.max(x.w, x.h); img.onload = () => { const c = document.createElement('canvas'); c.width = x.w * k; c.height = x.h * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => save(b, 'png')); }; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x.txt); });

window.UnitPlanner = { pack, unpack,  state: () => S, build: () => B, view: () => view };
{ const code = new URLSearchParams(location.search).get('layout'), z = code && unpack(code);
  if (z) { S = null; start(z.plan, false).catch(() => {}); S.level = z.level; S.doorMode = z.door; relayout(z.cfg); S.code = z.code; for (const id of Object.keys(z.want)) if (S.rooms[id]) S.rooms[id].want = z.want[id]; for (const id of Object.keys(z.pins)) if (S.rooms[id]) S.rooms[id].pins = z.pins[id]; solveAll({ fresh: true }); } else start('C98', false); }
undo.length = 0; $('upUndo').disabled = true;
})();
