/* Layout planner of the Toilet and bathroom page: to-scale plan, drag and drop, architect's review.
   The layout rules live in layout-engine.js. Texts are English; vi.json and zh.json hold the translations. */
(function () {
'use strict';
const E = window.BathEngine, SC = window.BathSchemes, ART = window.BathArt, { STANDARDS, CATALOG, WALLS, clamp, isH, wallRect, mkFixture, refreshFixture, castDepth, doorGeom, auditLayout, snapshotPrev } = E;
const $ = id => document.getElementById(id);
const fmt = v => Math.round(v).toLocaleString('en-US');
const LIM = { W: [800, 4000], H: [900, 4200] }, T = 110;
const TYPES = ['toilet', 'sink', 'shower', 'bathtub', 'washer', 'cabinet', 'urinal'];
const PROG = {
  wc: { set: ['toilet'], W: 900, H: 1550, dw: 700 },
  powder: { set: ['sink', 'toilet'], W: 1500, H: 1400, dw: 700 },
  shower: { set: ['shower', 'sink', 'toilet'], W: 1500, H: 2400, dw: 700 },
  bath: { set: ['bathtub', 'sink', 'toilet'], W: 1800, H: 2400, dw: 700 },
  family: { set: ['shower', 'sink', 'toilet', 'washer'], W: 2200, H: 2400, dw: 750 },
  acc: { set: ['toilet', 'sink'], W: 2000, H: 2200, dw: 900 },
};
/* starting rooms: the nine drawn plans first (`plan` = the one to keep), then rooms with a bath or a washer */
const TOI = ['sink', 'toilet'], SHW = ['sink', 'toilet', 'shower'];
const ROOMS = [
  { W: 1500, H: 1200, door: 'bottom', pos: .78, dw: 650, set: TOI, plan: 'row' }, { W: 1600, H: 1200, door: 'bottom', pos: .78, dw: 650, set: TOI, plan: 'counter' },
  { W: 2200, H: 1200, door: 'bottom', pos: .83, dw: 650, set: SHW, plan: 'wet' }, { W: 2200, H: 1300, door: 'bottom', pos: .82, dw: 650, set: ['sink', 'toilet', 'urinal'], plan: 'row' },
  { W: 2500, H: 1400, door: 'bottom', pos: .54, dw: 650, set: SHW, plan: 'ends' }, { W: 2600, H: 1500, door: 'left', pos: .74, dw: 650, set: SHW, plan: 'row' },
  { W: 2600, H: 1500, door: 'bottom', pos: .15, dw: 650, set: SHW, plan: 'row' }, { W: 2600, H: 1500, door: 'bottom', pos: .15, dw: 650, set: SHW, plan: 'split' },
  { W: 1600, H: 2500, door: 'bottom', pos: .6, dw: 700, set: SHW, plan: 'corner', sty: 'moss', out: 1 }, { W: 1700, H: 1900, door: 'bottom', pos: .5, dw: 650, set: SHW, plan: 'facing', out: 1 },
  { W: 1700, H: 2500, door: 'bottom', pos: .7, dw: 700, set: ['bathtub', 'sink', 'toilet'], plan: 'row', out: 1 }, { W: 3000, H: 1700, door: 'left', pos: .75, dw: 700, set: ['sink', 'washer', 'toilet', 'shower'], plan: 'row', out: 1 },
];

let S = null, audit = null, view = null, shown = [], drag = null, anim = 0;
const ui = { sel: null, zones: false, dims: true, real: true, pipes: false, elec: false, ghost: null, shift: [0, 0], frozen: false, plans: [], plan: 0, advice: null, small: null };
const undo = [], still = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- engine in a worker, newest job first ---------- */
const engine = (() => {
  let worker = null, seq = 0, running = false;
  const wait = new Map(), queue = [];
  const die = () => { worker = null; for (const [, w] of wait) w(undefined); wait.clear(); };
  try {
    const src = [...document.scripts].map(s => s.src).find(s => /layout-engine\.js/.test(s));
    worker = new Worker(src);
    worker.onmessage = e => { const w = wait.get(e.data.id); wait.delete(e.data.id); if (w) w(e.data.err ? null : e.data.out); };
    worker.onerror = e => { if (e.preventDefault) e.preventDefault(); die(); };
  } catch (e) { worker = null; }
  const exec = j => new Promise(r => {
    if (worker) { const id = ++seq; wait.set(id, r); worker.postMessage({ id, op: j.op, args: j.args }); }
    else setTimeout(() => r(E.OPS[j.op](...j.args)), 0);
  });
  const pump = async () => {
    if (running) return;
    running = true;
    while (queue.length) { const j = queue.shift(); let out = await exec(j); if (out === undefined) out = await exec(j); j.done(out); }
    running = false;
  };
  return (first, op, ...args) => new Promise(done => {
    if (first) { for (const q of queue) q.done(null); queue.length = 0; }
    queue.push({ op, args, done }); pump();
  });
})();

const room = o => ({ W: S.W, H: S.H, door: S.door, win: S.win, level: S.level, acc: S.acc, part: S.part || null, ...o });
const remember = () => { undo.push(JSON.stringify(S)); if (undo.length > 60) undo.shift(); $('lpUndo').disabled = false; };
const same = (a, b) => a.length === b.length && a.every(t => b.includes(t));

/* ---------- start ---------- */
function start(o, quiet) {
  if (S && !quiet) remember();
  S = {
    W: o.W, H: o.H, level: S ? S.level : 'min', auto: S ? S.auto : true, acc: !!o.acc,
    ceil: S ? S.ceil : 2400, bld: o.bld || (S ? S.bld : 'apt'),
    door: { wall: o.door || 'bottom', pos: o.pos == null ? .5 : o.pos, width: o.dw, swing: o.plan ? (o.out ? 'out' : 'in') : S && !o.acc ? S.door.swing : 'out', auto: o.pos == null || !!o.plan },
    win: o.win || null, wanted: [...o.set], fx: [], dropped: [], swapped: null, pins: {}, sizes: {}, part: null, plan: o.plan || '', sym: '',
  };
  if (o.plan) S.auto = true;
  ui.sel = null; ui.plans = []; ui.ghost = null;
  cancelAnimationFrame(anim); audit = auditLayout([], room()); shown = [];
  return arrange({ fresh: true, moveDoor: true });
}

/* ---------- arranging ---------- */
let solveNo = 0;
function pinSpec(f) {
  const L = isH(f.wall) ? S.W : S.H, a = isH(f.wall) ? f.x : f.y, w = isH(f.wall) ? f.w : f.h, end = L - a - w < a;
  return { wall: f.wall, w: f.w, h: f.h, vid: f.vid, style: f.style, end: f.end, anchor: end ? 'end' : 'start', off: Math.round(end ? L - a - w : a) };
}
/* the drawn plans answer at once, so they can follow the hand; the search below is for rooms and sets they do not cover */
function drawn({ live = false, fresh = false, near = null, types = S.wanted } = {}) {
  if (!SC || S.acc || Object.keys(S.pins).length) return false;
  const r = SC.best(types, room({ part: null }), { sizes: S.sizes, lock: S.plan, sym: fresh ? '' : S.sym, free: S.door.auto, near, alts: live || near ? 1 : 3 });
  if (!r.length) return false;
  solveNo++; $('planFig').removeAttribute('aria-busy'); S.swapped = types === S.wanted ? null : S.swapped; if (types === S.wanted) S.dropped = []; ui.plans = near ? [] : r; if (near) ui.plans = r; applyPlan(0, live); if (near) ui.plans = []; return true;
}
async function arrange({ fresh = false, live = false, moveDoor = false } = {}) {
  if (drawn({ live, fresh })) { if (!live) advise(); return; }
  const no = ++solveNo;
  $('planFig').setAttribute('aria-busy', 'true');
  const r = await engine(true, 'program', S.wanted, room({ door: { ...S.door, auto: moveDoor && S.door.auto } }),
    { prev: fresh ? null : snapshotPrev(S.fx, S.W, S.H), pin: S.pins, sizes: S.sizes, beam: live ? 60 : 160, strong: live ? 260 : 700, stick: live ? 1 : .5, alts: live ? 1 : 3 });
  if (!r || no !== solveNo) return;
  $('planFig').removeAttribute('aria-busy');
  S.dropped = r.dropped; S.swapped = r.swapped; S.sym = '';
  /* something had to go: the drawn plans may suit what is left; otherwise close the leftover corners */
  const left = S.wanted.filter(t => !r.dropped.includes(t)).concat(r.swapped ? [r.swapped.to] : []);
  if (!(r.dropped.length && left.length && drawn({ live, types: left }))) { for (const p of r.plans) if (p.fixtures.length === 1 && p.fixtures[0].type === 'toilet') { const f = { ...p.fixtures[0] }, h = isH(f.wall); h ? f.x = (S.W - f.w) / 2 : f.y = (S.H - f.h) / 2; refreshFixture(f); if (!auditLayout([f], room({ door: p.door, part: null })).issues.some(i => i.level === 'error')) p.fixtures = [f]; }
    ui.plans = SC && !S.acc && !Object.keys(S.sizes).length && !Object.keys(S.pins).length ? r.plans.map(p => ({ ...p, fixtures: SC.fit(p.fixtures, room({ door: p.door, part: null })).fixtures })) : r.plans; applyPlan(0, live); }
  if (!live) advise();
}
function applyPlan(i, live) {
  const p = ui.plans[i];
  if (!p) return;
  ui.plan = i;
  S.fx = p.fixtures.map(refreshFixture);
  S.door = { ...S.door, pos: p.door.pos }; S.part = p.part || null; if (p.plan) { ui.last = p.plan; S.sym = p.sym; if (i) S.plan = p.plan; }
  if (ui.sel && !S.fx.some(f => f.type === ui.sel)) ui.sel = null;
  settle(live);
}
/* while the engine works, fixtures stay with their wall */
function followWalls(W0, H0) {
  for (const f of S.fx) {
    const gR = W0 - f.x - f.w, gB = H0 - f.y - f.h;
    if (f.wall === 'right' || (isH(f.wall) && gR < f.x)) f.x = S.W - f.w - gR;
    if (f.wall === 'bottom' || (!isH(f.wall) && gB < f.y)) f.y = S.H - f.h - gB;
    f.x = clamp(f.x, 0, Math.max(0, S.W - f.w)); f.y = clamp(f.y, 0, Math.max(0, S.H - f.h));
    refreshFixture(f);
  }
}
function resize(W, H, live) {
  const W0 = S.W, H0 = S.H;
  S.W = clamp(Math.round(W / 10) * 10, ...LIM.W); S.H = clamp(Math.round(H / 10) * 10, ...LIM.H);
  if (S.W === W0 && S.H === H0 && live) return;
  if (S.auto && drawn({ live })) { if (!live) advise(); return; }
  S.part = null; followWalls(W0, H0);
  settle(true);
  if (S.auto) arrange({ live }); else if (!live) advise();
}

/* ---------- suggestions ---------- */
let adviseNo = 0;
async function advise() {
  const no = ++adviseNo, A = ui.advice = { grow: {}, add: [], done: false };
  review();
  await new Promise(r => setTimeout(r, 160));
  if (no !== adviseNo) return;
  const types = S.fx.map(f => f.type), area = S.W * S.H / 1e6, lvl = S.level + S.acc + S.door.swing + S.door.width + S.wanted.join() + JSON.stringify(S.sizes);
  const opt = { prev: snapshotPrev(S.fx, S.W, S.H), pin: S.pins, sizes: S.sizes, beam: 160 };
  const job = async (...a) => { const r = await engine(false, ...a); if (no !== adviseNo) throw 0; return r; };
  try {
    if (S.dropped.length && !S.door.auto) {
      const r = await job('program', S.wanted, room({ door: { ...S.door, auto: true } }), { ...opt, strong: 400, alts: 1 });
      if (r && r.dropped.length < S.dropped.length) { A.door = { r, back: S.dropped.filter(t => !r.dropped.includes(t)) }; review(); }
    }
    if (S.dropped.length && S.door.swing === 'in') {
      const r = await job('program', S.wanted, room({ door: { ...S.door, swing: 'out', auto: true } }), { ...opt, strong: 400, alts: 1 });
      if (r && r.dropped.length < S.dropped.length) { A.swing = { r, back: S.dropped.filter(t => !r.dropped.includes(t)) }; review(); }
    }
    for (const t of S.dropped) {
      const tt = [...types.filter(k => !(S.swapped && k === S.swapped.to)), t], o = { ...opt, pin: {} };
      const w = await job('grow', tt, room(), o, 'W', LIM.W[1]), h = await job('grow', tt, room(), o, 'H', LIM.H[1]);
      A.grow[t] = { w, h }; review();
    }
    const has = t => types.includes(t), bath = has('shower') || has('bathtub'), cand = [];
    const want = (t, ok, why, clear) => { if (ok && !has(t) && !S.dropped.includes(t)) cand.push({ t, why, clear }); };
    want('toilet', true, 'The room has no WC yet.', 600);
    want('sink', S.bld !== 'pub' || S.acc, 'The room has no basin yet.', 600);
    if (!S.acc && S.bld !== 'pub') {
      want('shower', !bath, 'The room has no place to wash yet.', 750);
      want('shower', bath && area >= 4.6, 'A separate shower lets two people use the room.', 900);
      want('washer', area >= 2.8, 'A free corner works as a laundry point.', 850);
      want('cabinet', area >= 2.8, 'Storage for towels and supplies.', 850);
      want('bathtub', !has('bathtub') && area >= 5, 'The room is long enough for a bath.', 950);
    }
    want('urinal', S.bld === 'pub' && !S.acc && area >= 3 && has('toilet'), 'Shortens the queue in a public toilet.', 900);
    if (!S.dropped.length) for (const c of cand) {
      if (A.add.length >= 3) break;
      const r = await job('solve', [...types, c.t], room(), opt);
      if (!r || !r.length || r[0].clear < c.clear) continue;
      const f = r[0].fixtures.find(k => k.type === c.t);
      if (f.style === 'wet' && bath) continue;
      A.add.push({ type: c.t, why: c.why, plan: r[0], f }); review();
    }
    if (!ui.small || ui.small.key !== lvl) {
      const r = await job('smallest', S.wanted, room({ win: null }), S.sizes, LIM);
      ui.small = { key: lvl, r };
    }
    A.done = true; review();
  } catch (e) { if (e !== 0) throw e; }
}
function addFixture(t, plan) {
  remember();
  S.wanted = [...new Set([...S.wanted, t])];
  if (plan) { ui.plans = [plan]; applyPlan(0); advise(); } else arrange();
}
function removeFixture(t) {
  remember();
  S.wanted = S.wanted.filter(k => k !== t && !(S.swapped && S.swapped.to === t && k === S.swapped.from));
  delete S.pins[t]; delete S.sizes[t];
  S.dropped = S.dropped.filter(k => k !== t);
  S.fx = S.fx.filter(f => f.type !== t);
  if (ui.sel === t) ui.sel = null;
  ui.plans = [];
  settle();
  if (S.auto) arrange(); else advise();
}

/* ---------- symbols: back at y=0, width along x, depth along y ---------- */
function symbol(f) {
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
function place(f) {
  const { x, y, w, h, wall } = f, len = isH(wall) ? w : h, rev = wall === 'bottom' || wall === 'left';
  const mir = (f.type === 'shower' || f.type === 'bathtub') && ((f.end === 'end') !== rev);
  return (wall === 'top' ? `translate(${x} ${y})` : wall === 'right' ? `translate(${x + w} ${y}) rotate(90)` : wall === 'bottom' ? `translate(${x + w} ${y + h}) rotate(180)` : `translate(${x} ${y + h}) rotate(-90)`) + (mir ? ` translate(${len} 0) scale(-1 1)` : '');
}

/* ---------- drawing ---------- */
const svg = $('pl'), fig = $('planFig');
/* wall coordinates (a along the wall, b outwards from the inner face) to the plan */
const wp = (wall, a, b) => wall === 'top' ? [a, -b] : wall === 'bottom' ? [a, S.H + b] : wall === 'left' ? [-b, a] : [S.W + b, a];
const at = (wall, a, b) => { const p = wp(wall, a, b); return p[0].toFixed(1) + ' ' + p[1].toFixed(1); };
const wallLen = w => isH(w) ? S.W : S.H;
function chainPts(wall) {
  const L = wallLen(wall), pts = [0, L];
  for (const f of S.fx) if (wall === 'top' ? f.r[1] < 2 : wall === 'bottom' ? f.r[3] > S.H - 2 : wall === 'left' ? f.r[0] < 2 : f.r[2] > S.W - 2) pts.push(...(isH(wall) ? [f.r[0], f.r[2]] : [f.r[1], f.r[3]]).map(Math.round));
  if (S.door.wall === wall) { const g = doorGeom(S.door, S.W, S.H); pts.push(g.a, g.a + Math.round(g.w)); }
  return pts.sort((a, b) => a - b).filter((v, i, z) => !i || v - z[i - 1] > 4);
}
function computeView() {
  const pw = svg.clientWidth, ph = svg.clientHeight, m = pw < 520 ? 8 : 16;
  const out = { top: 0, right: 0, bottom: 0, left: 0 }, px = {};
  if (S.door.swing === 'out') out[S.door.wall] = Math.min(S.door.width, wallLen(S.door.wall) - 100);
  const main = [S.door.wall === 'top' ? 'bottom' : 'top', S.door.wall === 'left' ? 'right' : 'left'];
  for (const w of WALLS) px[w] = m + (ui.dims && chainPts(w).length > 2 ? 28 : 0) + (main.includes(w) ? 38 : 0);
  const mw = S.W + 2 * T + out.left + out.right, mh = S.H + 2 * T + out.top + out.bottom;
  const u = Math.max(mw / (pw - px.left - px.right), mh / (ph - px.top - px.bottom), 1.8);
  return { x: -T - out.left - px.left * u - (pw * u - mw - (px.left + px.right) * u) / 2, y: -T - out.top - px.top * u - (ph * u - mh - (px.top + px.bottom) * u) / 2, w: pw * u, h: ph * u, u, main, out };
}
function dimLine(wall, pts, off, bold) {
  const u = view.u, k = 4.5 * u, hz = isH(wall), fs = (bold ? 15 : 13) * u;
  let g = '', t = '';
  for (const a of pts) { const c = wp(wall, a, off); g += `M${at(wall, a, T + 5 * u)}L${at(wall, a, off + 5 * u)}M${(c[0] - k).toFixed(1)} ${(c[1] + k).toFixed(1)}l${2 * k} ${-2 * k}`; }
  g += `M${at(wall, pts[0] - 5 * u, off)}L${at(wall, pts[pts.length - 1] + 5 * u, off)}`;
  for (let i = 1; i < pts.length; i++) {
    const s = pts[i] - pts[i - 1], tx = fmt(s);
    if (s / u < tx.length * 7.4 + 3) continue;
    const c = wp(wall, (pts[i] + pts[i - 1]) / 2, off);
    t += `<text transform="${hz ? `translate(${c[0].toFixed(1)} ${(c[1] - 4 * u).toFixed(1)})` : `translate(${(c[0] - 4 * u).toFixed(1)} ${c[1].toFixed(1)}) rotate(-90)`}" text-anchor="middle" font-size="${fs.toFixed(1)}"${bold ? ' font-weight="bold" fill="var(--ink)"' : ' fill="var(--mute)"'}>${tx}</text>`;
  }
  return `<path d="${g}" fill="none" stroke="var(--mute)" stroke-width="${((bold ? 1.3 : .9) * u).toFixed(1)}"/>${t}`;
}
function opening(wall, a, w, p) {
  if (p) return `<path d="M${at(wall, a, -2)}L${at(wall, a + w, -2)}L${at(wall, a + w, T + 4)}L${at(wall, a, T + 4)}Z" fill="${p.boards ? ART.dk(p.floor, .12) : ART.dk(p.floor, .08)}"/><path d="M${at(wall, a, 0)}L${at(wall, a, T)}M${at(wall, a + w, 0)}L${at(wall, a + w, T)}" stroke="${p.metal}" stroke-width="16"/>`;
  return `<path d="M${at(wall, a, -8)}L${at(wall, a + w, -8)}L${at(wall, a + w, T + 8)}L${at(wall, a, T + 8)}Z" fill="var(--bg)"/><path d="M${at(wall, a, -6)}L${at(wall, a, T + 6)}M${at(wall, a + w, -6)}L${at(wall, a + w, T + 6)}" stroke="var(--ink)" stroke-width="12"/>`;
}
function doorArt(bad, p) {
  const { a, w, L } = audit.dg, wall = S.door.wall, out = S.door.swing === 'out', col = bad ? '#ff5a4a' : p ? '#fff4e0' : 'var(--blue)';
  const start = a + w / 2 <= L / 2, hg = start ? a : a + w, fr = start ? a + w : a, s = start ? 1 : -1, b0 = out ? T : 0, bd = out ? 1 : -1;
  const c = wp(wall, hg, b0), p0 = wp(wall, hg, b0 + bd * w), p1 = wp(wall, fr, b0);
  const sweep = (p0[0] - c[0]) * (p1[1] - c[1]) - (p0[1] - c[1]) * (p1[0] - c[0]) > 0 ? 1 : 0;
  return `<g class="lpOp" data-op="door"><title>Door</title>${opening(wall, a, w, p)}<path d="M${at(wall, hg, b0 + bd * w)}A${w} ${w} 0 0 ${sweep} ${at(wall, fr, b0)}" fill="none" stroke="${col}" stroke-width="7" stroke-dasharray="26 16"/><path d="M${at(wall, hg, b0)}L${at(wall, hg, b0 + bd * w)}L${at(wall, hg + s * 42, b0 + bd * w)}L${at(wall, hg + s * 42, b0)}Z" fill="${p ? p.wood : 'var(--bg)'}" stroke="${p && !bad ? '#2b2019' : col}" stroke-width="${p ? 7 : 11}"/></g>`;
}
/* the look of the room in the chosen style */
function palette() {
  const G = window.BathStudio, M = window.BathModel, r = G && G.r; if (!r || !M || !G.kit) return ART.WOOD; return palOf(r.sty, r.opt);
}
function palOf(k, opt) {
  const G = window.BathStudio, M = window.BathModel; if (!G || !G.kit || !M.STY[k]) return ART.WOOD; const st = M.STY[k], FN = M.FIN[k], fl = st[3], z = [...fl.sz].sort((a, b) => b - a), wall = FN.wc || G.kit.tcol(st[2], 'bathw'), floor = FN.fc || G.kit.tcol(fl, 'bathf'), wet = FN.wet || (FN.sh ? FN.sh[0] : ART.mix(wall, floor, .5));
  return { floor, joint: fl.mat === 'wood' ? ART.dk(floor, .35) : ART.dk(fl.gc || floor, .12), boards: fl.mat === 'wood', tile: z[0] < 80 ? [100, 100] : z, wall: '#c2bdb3', wood: st[4], top: FN.woodtop ? st[4] : st[5], metal: FN.tap || st[6], wet: ART.mix(wet, '#8d8377', .18), wetj: ART.dk(wet, .3), pan: FN.pan || '#f7f4ee', round: (opt || FN.opt).bas === 'top' };
}
function shell(p, W, H, id) { const c = p.wall; return `<g filter="url(#${id}o)"><path d="M${-T} ${-T}H${W + T}V${H + T}H${-T}Z" fill="${c}"/></g><path d="M${-T} ${-T}H${W + T}L${W} 0H0Z" fill="${ART.lt(c, .12)}"/><path d="M${-T} ${-T}L0 0V${H}L${-T} ${H + T}Z" fill="${ART.lt(c, .04)}"/><path d="M${W + T} ${-T}L${W} 0V${H}L${W + T} ${H + T}Z" fill="${ART.dk(c, .08)}"/><path d="M${-T} ${H + T}L0 ${H}H${W}L${W + T} ${H + T}Z" fill="${ART.dk(c, .13)}"/><rect x="${-T}" y="${-T}" width="${W + 2 * T}" height="${H + 2 * T}" fill="none" stroke="${ART.dk(c, .35)}" stroke-width="8"/><rect width="${W}" height="${H}" fill="url(#${id}f)" stroke="${ART.dk(c, .5)}" stroke-width="10"/>`; }
function partArt(q, p) { return p ? `<g filter="url(#lmd)"><rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${p.wall}" stroke="${ART.dk(p.wall, .45)}" stroke-width="7"/></g>` : `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="var(--ink)"/>`; }
function windowArt(p) {
  const g = audit.wg;
  if (!g) return '';
  const l = b => `M${at(g.wall, g.a, b)}L${at(g.wall, g.a + g.w, b)}`;
  return `<g class="lpOp" data-op="win"><title>Window</title>${opening(g.wall, g.a, g.w, p)}${p ? `<path d="${l(T / 2)}" stroke="${p.metal}" stroke-width="62"/><path d="${l(T / 2)}" stroke="#cfe6ee" stroke-width="30"/>` : `<path d="${l(0)}${l(T)}" stroke="var(--ink)" stroke-width="8"/><path d="${l(T * .36)}${l(T * .64)}" stroke="var(--blue)" stroke-width="11"/>`}</g>${[['winL', g.a], ['winR', g.a + g.w]].map(([k, a]) => { const c = at(g.wall, a, T / 2).split(/[ ,]/); return `<g class="lpOp lpWe" data-op="${k}"><title>Window width</title><circle cx="${c[0]}" cy="${c[1]}" r="95" fill="transparent"/><circle cx="${c[0]}" cy="${c[1]}" r="40" fill="var(--blue)" stroke="var(--bg)" stroke-width="14"/></g>`; }).join('')}`;
}
function zoneArt(f, it) {
  const u = view.u, a = f.acc.reduce((m, z) => { const d = castDepth(z, S.fx, f, S.W, S.H); return d > m.d ? { z, d } : m; }, { z: f.acc[0], d: -1 }).z, n = it.frontMin;
  const b = a.dir === 'top' ? [a.s0, a.o, a.s1 - a.s0, n] : a.dir === 'bottom' ? [a.s0, a.o - n, a.s1 - a.s0, n] : a.dir === 'left' ? [a.o, a.s0, n, a.s1 - a.s0] : [a.o - n, a.s0, n, a.s1 - a.s0];
  const col = it.ok ? 'var(--amber)' : 'var(--red)';
  return `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="${col}" fill-opacity="${it.ok ? .09 : .16}" stroke="${col}" stroke-width="${1.5 * u}" stroke-dasharray="${6 * u} ${4 * u}"/>`;
}
function ledge(f) {
  if (f.type !== 'bathtub') return '';
  const hz = isH(f.wall), L = wallLen(f.wall), a0 = hz ? f.x : f.y, a1 = a0 + (hz ? f.w : f.h);
  return [[0, a0], [a1, L]].map(([p, q]) => q - p > 8 && q - p <= 250 ? `<rect x="${hz ? p : f.x}" y="${hz ? f.y : p}" width="${hz ? q - p : f.w}" height="${hz ? f.h : q - p}" fill="url(#lpWet)" stroke="var(--ink)" stroke-width="7"/>` : '').join('');
}
function draw(clean) {
  if (!S || !audit || !svg.clientWidth || !svg.clientHeight) return;
  const { W, H } = S;
  if (!ui.frozen || !view) view = computeView();
  const u = view.u, bodies = ui.ghost && !clean ? ui.ghost.plan.fixtures : shown;
  svg.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map(v => v.toFixed(1)).join(' '));
  const real = ui.real && ART, pal = real ? palette() : null; fig.classList.toggle('mat', !!real);
  let s = `<defs>${real ? ART.defs(pal, 'lm') : ''}<pattern id="lpTile" width="300" height="300" patternUnits="userSpaceOnUse"><path d="M300 0H0V300" fill="none" stroke="var(--line)" stroke-width="5"/></pattern><pattern id="lpWet" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V60" stroke="var(--blue)" stroke-width="5" opacity=".38"/></pattern><pattern id="lpDead" width="50" height="50" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V50" stroke="var(--red)" stroke-width="9" opacity=".6"/></pattern><clipPath id="lpRoom"><rect width="${W}" height="${H}"/></clipPath></defs>`;
  s += `<g${ui.shift[0] || ui.shift[1] ? ` transform="translate(${ui.shift})"` : ''}>${real ? shell(pal, W, H, 'lm') : `<path d="M${-T} ${-T}H${W + T}V${H + T}H${-T}Z" fill="var(--ink)"/><rect width="${W}" height="${H}" fill="var(--bg)"/><rect width="${W}" height="${H}" fill="url(#lpTile)"/>`}`;
  if (ui.elec) for (const f of bodies) if (f.type === 'shower' || f.type === 'bathtub') s += `<g clip-path="url(#lpRoom)"><rect x="${f.x - 600}" y="${f.y - 600}" width="${f.w + 1200}" height="${f.h + 1200}" rx="600" fill="var(--amber)" fill-opacity=".14" stroke="var(--amber)" stroke-width="${1.6 * u}" stroke-dasharray="${8 * u} ${3 * u}"/></g>`;
  if (ui.zones && !ui.ghost) for (const it of audit.items) s += zoneArt(S.fx.find(f => f.type === it.type), it);
  if (S.acc && audit.square && !ui.ghost) { const q = audit.square; s += `<rect x="${q[0]}" y="${q[1]}" width="1400" height="1400" fill="var(--red)" fill-opacity=".05" stroke="var(--red)" stroke-width="${2 * u}" stroke-dasharray="${9 * u} ${5 * u}"/><circle cx="${q[0] + 700}" cy="${q[1] + 700}" r="700" fill="none" stroke="var(--red)" stroke-opacity=".4" stroke-width="${u}" stroke-dasharray="${3 * u} ${5 * u}"/>`; }
  if (ui.pipes) for (const w of audit.wetWalls) s += `<path d="M${at(w, 0, T / 2)}L${at(w, wallLen(w), T / 2)}" stroke="var(--blue)" stroke-width="${T * .5}"/>`;
  if (real) { const [shade, glow] = ART.edges(W, H, bodies, 'lm'); s += (ui.zones ? '' : ART.rug(W, H, bodies, S.door.swing === 'in' ? audit.dg.keep : null)) + `<g pointer-events="none">${shade}</g>`; ui.glow = glow; }
  s += windowArt(real && pal) + doorArt(audit.issues.some(i => i.code === 'swing' || i.code === 'entry' || i.code === 'narrow'), real && pal);
  if (!ui.ghost && !drag) for (const q of (audit.dead || { list: [] }).list) s += `<rect x="${q.r[0]}" y="${q.r[1]}" width="${q.r[2] - q.r[0]}" height="${q.r[3] - q.r[1]}" fill="url(#lpDead)" stroke="var(--red)" stroke-width="${1.5 * u}"/>`;
  if (real) s += `<g pointer-events="none">${ui.glow}</g>`;
  for (const f of bodies) s += ledge(f);
  for (const f of bodies) {
    const sel = !clean && ui.sel === f.type && !ui.ghost, bad = !clean && !ui.ghost && audit.items.some(i => i.type === f.type && !i.ok), neu = ui.ghost && !clean && f.type === ui.ghost.type;
    s += `<g class="lpFx" data-t="${f.type}"${f.op != null ? ` opacity="${f.op.toFixed(2)}"` : ui.ghost && !clean && !neu ? ' opacity=".5"' : ''}><title>${CATALOG[f.type].label}</title><g transform="${place(f)}">${real ? ART.piece(f, ...ART.local(f), pal, 'lm') : symbol(f)}</g>`;
    if (sel || bad || neu) s += `<rect x="${f.x - 4 * u}" y="${f.y - 4 * u}" width="${f.w + 8 * u}" height="${f.h + 8 * u}" rx="${4 * u}" fill="none" stroke="${bad && !sel ? 'var(--red)' : 'var(--blue)'}" stroke-width="${2.5 * u}"${neu ? ` stroke-dasharray="${7 * u} ${5 * u}"` : ''} pointer-events="none"/>`;
    if (S.pins[f.type] && !clean) s += `<g transform="translate(${f.x + f.w - 13 * u} ${f.y + 13 * u}) scale(${u})" pointer-events="none"><circle r="11" fill="var(--ink)"/><path d="M-4.5 -.8h9v6h-9zM-2.6 -.8v-2.2a2.6 2.6 0 0 1 5.2 0v2.2" fill="none" stroke="var(--bg)" stroke-width="1.7"/></g>`;
    s += '</g>';
  }
  if (S.part && !ui.ghost) s += partArt(S.part, real && pal);
  if (S.acc && !ui.ghost) { const f = S.fx.find(k => k.type === 'toilet'); if (f) s += grabBars(f); }
  /* area in the middle of the largest open floor */
  if (!ui.ghost || clean) {
    const fs = clamp(audit.clear * .2, 15 * u, 26 * u), c = audit.clear ? audit.clearAt : [W / 2, H / 2];
    s += `<text x="${c[0]}" y="${c[1] + fs * .35}" text-anchor="middle" font-size="${fs}" font-weight="bold" fill="var(--ink)" stroke="var(--bg)" stroke-width="${4 * u}" paint-order="stroke" stroke-linejoin="round" pointer-events="none">${(W * H / 1e6).toFixed(2)} m²</text>`;
  }
  s += '<g pointer-events="none">';
  for (const w of WALLS) {
    const pts = chainPts(w), chain = ui.dims && !ui.ghost && pts.length > 2, base = T + view.out[w];
    if (chain) s += dimLine(w, pts, base + 25 * u);
    if (view.main.includes(w)) s += dimLine(w, [0, wallLen(w)], base + (ui.dims && pts.length > 2 ? 52 : 27) * u, true);
  }
  s += '</g>';
  if (!clean) for (const w of WALLS) {
    const L = wallLen(w), hz = isH(w), busy = [];
    if (S.door.wall === w) busy.push([audit.dg.a, audit.dg.a + audit.dg.w]);
    if (audit.wg && audit.wg.wall === w) busy.push([audit.wg.a, audit.wg.a + audit.wg.w]);
    const c = ([.5, .25, .75, .1, .9].find(k => !busy.some(b => k * L + 34 * u > b[0] && k * L - 34 * u < b[1])) || .5) * L;
    const p = wp(w, c, T / 2), l = 52 * u, n = 16 * u, hl = 60 * u, hn = 44 * u;
    const box = (x, y, k) => `<rect x="${p[0] - x / 2}" y="${p[1] - y / 2}" width="${x}" height="${y}" ${k}/>`;
    s += `<g class="lpH ${hz ? 'y' : 'x'}" data-h="${w}"><title>Drag this wall</title>${hz ? box(hl, hn, 'fill="transparent"') + box(l, n, `class="k" rx="${n / 2}"`) : box(hn, hl, 'fill="transparent"') + box(n, l, `class="k" rx="${n / 2}"`)}<path d="${hz ? `M${p[0] - 8 * u} ${p[1]}h${16 * u}` : `M${p[0]} ${p[1] - 8 * u}v${16 * u}`}" stroke="#fff" stroke-width="${2 * u}" stroke-linecap="round" pointer-events="none"/></g>`;
  }
  svg.innerHTML = s + '</g>';
}
/* fixed bar on the near wall, fold-down bar on the open side */
function grabBars(f) {
  const hz = isH(f.wall), c = hz ? f.cx : f.cy, L = wallLen(f.wall), near = c < L / 2 ? 1 : -1, edge = near > 0 ? 0 : L;
  const y = v => (f.wall === 'top' || f.wall === 'left') ? v : (hz ? S.H : S.W) - v;
  const ln = (a, v0, v1, dash) => { const p = hz ? [a, y(v0), a, y(v1)] : [y(v0), a, y(v1), a]; return `<line x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" stroke="var(--red)" stroke-width="26" stroke-linecap="round"${dash ? ' stroke-dasharray="4 44"' : ''}/>`; };
  return `<g pointer-events="none">${ln(edge + near * 50, 200, 950)}${ln(c + near * 380, 80, 800, true)}</g>`;
}
let tellT = 0;
const tell = () => { clearTimeout(tellT); tellT = setTimeout(() => { if (typeof subs !== 'undefined') subs.forEach(f => f()); }, 60); };
function settle(jump) {
  ui.ghost = null; tell();
  audit = auditLayout(S.fx, room()); audit.dead = SC ? SC.dead(S.fx, room()) : { list: [], area: 0 };
  sync();
  cancelAnimationFrame(anim);
  if (jump || still.matches || !shown.length || !svg.clientWidth) { shown = S.fx.map(f => ({ ...f })); draw(); return; }
  const from = Object.fromEntries(shown.map(f => [f.type, f])), t0 = performance.now();
  const step = now => {
    const k = clamp((now - t0) / 240, 0, 1), e = 1 - Math.pow(1 - k, 3);
    shown = S.fx.map(f => {
      const g = { ...f }, a = from[f.type];
      if (k === 1) return g;
      if (!a) g.op = e; else for (const q of ['x', 'y', 'w', 'h']) g[q] = a[q] + (f[q] - a[q]) * e;
      return g;
    });
    draw();
    if (k < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}
function preview(a) { ui.ghost = a; cancelAnimationFrame(anim); shown = S.fx.map(f => ({ ...f })); draw(); }

/* ---------- panel ---------- */
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
const sizeOf = f => isH(f.wall) ? [f.w, f.h] : [f.h, f.w];
function sync() {
  const area = S.W * S.H / 1e6, act = document.activeElement;
  for (const [k, v] of [['pW', S.W], ['pD', S.H]]) { $(k).value = v; if (act !== $(k + 'N')) $(k + 'N').value = v; }
  $('pDw').value = S.door.width; $('pDwT').textContent = S.door.width + ' mm';
  $('pH').value = S.ceil; $('pHT').textContent = fmt(S.ceil) + ' mm';
  $('lpAuto').checked = S.auto; $('lpDoorAuto').checked = S.door.auto;
  press('pClr', S.level); press('pSw', S.door.swing); press('lpDoorW', S.door.wall); press('lpWin', S.win ? S.win.wall : ''); press('pBld', S.bld);
  $('pType').value = S.acc ? 'acc' : (Object.keys(PROG).find(k => k !== 'acc' && same(PROG[k].set, S.wanted)) || 'own');
  put($('lpPlans'), ui.plans.length > 1 ? ui.plans.map((p, i) => `<button type="button" class="btn" data-p="${i}" aria-pressed="${i === ui.plan}"${p.name ? ` title="${p.name}"` : ''}>Plan ${'ABC'[i]}</button>`).join('') : '');
  const id = act && act.id;
  put($('lpFx'), TYPES.map(t => {
    const f = S.fx.find(k => k.type === t), it = audit.items.find(k => k.type === t), out = S.dropped.includes(t);
    let sub = '', tag = '';
    if (f) {
      const z = sizeOf(f);
      sub = `<small>${fmt(z[0])} × ${fmt(z[1])} mm</small><small>In front: ${fmt(it.front)} mm, needs ${fmt(it.frontMin)}</small>${it.sideMin ? `<small>Centre to side: ${fmt(it.side)} mm, needs ${fmt(it.sideMin)}</small>` : ''}`;
      tag = !it.ok ? '<span class="st fix">Not met</span>' : it.comfy ? '<span class="st ok">Comfortable</span>' : '<span class="st up">Minimum met</span>';
    } else if (out) tag = '<span class="st ver">No room</span>';
    return `<div class="lpRow"><input type="checkbox" id="lpT-${t}" data-t="${t}" ${f || S.wanted.includes(t) ? 'checked' : ''}><label for="lpT-${t}"><b>${CATALOG[t].label}</b>${sub}</label>${tag}</div>`;
  }).join(''));
  if (id && id.startsWith('lpT-') && $(id)) $(id).focus({ preventScroll: true });
  const f = S.fx.find(k => k.type === ui.sel);
  $('lpSel').hidden = !f; $('lpTip').hidden = !!f;
  if (f) {
    $('lpSelN').textContent = CATALOG[f.type].label;
    const cur = S.sizes[f.type] || '';
    put($('lpSize'), '<option value="">Best size</option>' + CATALOG[f.type].variants.map(v => `<option value="${v.id}" ${cur === v.id ? 'selected' : ''}>${v.name}${v.w ? `, ${fmt(v.w)} × ${v.d}` : `, ${v.d} deep`}</option>`).join(''));
    $('lpSize').value = cur;
    $('lpPin').setAttribute('aria-pressed', String(!!S.pins[f.type]));
  }
  $('pArea').textContent = area.toFixed(2) + ' m²';
  review();
}
/* architect's review: verdict, changes, suggestions, then the checks */
const NAME = t => CATALOG[t].label;
const ISSUE = {
  overlap: i => `${NAME(i.types[0])} overlaps: ${NAME(i.types[1])}`,
  swing: i => `${NAME(i.types[0])}: hit by the inward door`,
  entry: i => `${NAME(i.types[0])}: blocks the way in at the door`,
  front: i => `${NAME(i.types[0])}: only ${fmt(i.a)} mm clear in front, needs ${fmt(i.b)}`,
  side: i => `${NAME(i.types[0])}: centre ${fmt(i.a)} mm from the side, needs ${fmt(i.b)}`,
  path: i => `${NAME(i.types[0])}: no ${fmt(i.a)} mm path from the door`,
  narrow: i => `Way in at the door is narrower than ${fmt(i.a)} mm`,
  square: () => 'No 1400 × 1400 mm clear space in front of the WC',
};
function review() {
  if (!audit) return;
  const A = ui.advice || { grow: {}, add: [], done: true }, errs = audit.issues.filter(i => i.level === 'error'), n = errs.length;
  $('pArea').className = 'big' + (n || !S.fx.length ? '' : ' zero');
  let h = `<b>${!S.fx.length ? 'No fixtures yet.' : n ? 'Needs changes.' : 'Works.'}</b> <span>${!S.fx.length ? 'Tick the fixtures this room needs.' : n ? 'Some clearances are missing, see the red lines.' : S.level === 'min' ? 'Every fixture keeps the minimum clearances.' : 'Every fixture keeps the comfortable clearances.'}</span>`;
  put($('pVerd'), h);
  h = '';
  if (n && S.fx.length) h += '<div class="lpCard bad"><b>This arrangement breaks the clearances</b><div class="lpBtns"><button type="button" class="btn dark" data-a="fix">Arrange for me</button></div></div>';
  for (const t of S.dropped) {
    const g = A.grow[t], sw = S.swapped && S.swapped.from === t;
    h += `<div class="lpCard out"><b>${sw ? 'Bathtub replaced by a shower' : 'Taken out: ' + NAME(t)}</b><p>${!sw && t === 'shower' && S.fx.some(f => f.type === 'bathtub') ? 'The bath can still take a hand shower.' : 'No position in this room keeps its clearances.'}</p>`;
    if (!g) h += '<p>Finding the room size it needs…</p>';
    else if (g.w || g.h) h += `<p>It fits again from:</p><div class="lpBtns">${g.w ? `<button type="button" class="btn" data-a="w" data-v="${g.w}">Width ${fmt(g.w)}</button>` : ''}${g.h ? `<button type="button" class="btn" data-a="h" data-v="${g.h}">Depth ${fmt(g.h)}</button>` : ''}</div>`;
    else h += '<p>It needs more width and more depth.</p>';
    h += '</div>';
  }
  if (A.door) h += `<div class="lpCard add"><b>Move the door along its wall</b><p>Same room size, and these fit again:</p><p>${A.door.back.map(t => `<span class="tag typ">${NAME(t)}</span>`).join(' ')}</p><div class="lpBtns"><button type="button" class="btn dark" data-a="door">Move the door</button></div></div>`;
  if (A.swing) h += `<div class="lpCard add"><b>Swing the door outwards</b><p>Same room size, and these fit again:</p><p>${A.swing.back.map(t => `<span class="tag typ">${NAME(t)}</span>`).join(' ')}</p><div class="lpBtns"><button type="button" class="btn dark" data-a="swing">Swing it out</button></div></div>`;
  A.add.forEach((a, i) => { const z = sizeOf(a.f); h += `<div class="lpCard add"><b>Room for: ${NAME(a.type)}</b><p>${a.why}</p><p>${fmt(z[0])} × ${fmt(z[1])} mm; open floor left ${fmt(a.plan.clear)} × ${fmt(a.plan.clear)} mm</p><div class="lpBtns"><button type="button" class="btn dark" data-a="add" data-v="${i}">Add it</button><button type="button" class="btn" data-a="peek" data-v="${i}" aria-pressed="${ui.ghost === a}">Preview</button></div></div>`; });
  if (A.done && !n && !S.dropped.length && !A.add.length && S.fx.length) h += '<div class="lpCard"><b>Well filled</b><p>One more fixture would crowd the walkway.</p></div>';
  else if (!A.done && !S.dropped.length && !A.add.length) h += '<div class="lpCard"><p>Looking for room for more fixtures…</p></div>';
  put($('lpAdvice'), h);
  const m = ui.small && ui.small.r;
  put($('pMin'), m && A.done ? `<span>Smallest room for this set:</span> <b>${fmt(m.W)} × ${fmt(m.H)} mm</b> <b>${(m.W * m.H / 1e6).toFixed(2)} m²</b>` : '<span>Smallest room for this set:</span> <span>…</span>');
  $('pFit').disabled = !(m && A.done);
  checks(errs);
}
function checks(errs) {
  const L = [], area = S.W * S.H / 1e6, side = Math.min(S.W, S.H), has = t => S.fx.some(f => f.type === t), warn = c => audit.issues.filter(i => i.code === c);
  const add = (c, t, sm) => L.push(`<li class="${c}"><i>${{ ok: '✓', bad: '✕', ref: '!', inf: 'i' }[c]}</i><span><span>${t}</span>${sm ? `<small>${sm}</small>` : ''}</span></li>`);
  errs.forEach(i => add('bad', ISSUE[i.code](i)));
  if (S.fx.length) {
    if (!errs.length) add('ok', `All clearances kept, ${fmt(audit.passage)} mm path from the door to every fixture`, 'Common practice values, above the IRC minimum; not a Vietnamese requirement.');
    if (has('toilet')) warn('view').length ? add('ref', 'The WC is in direct view from the open door', 'Move it to the side wall, or hang the door on the other side.') : add('ok', 'The WC is out of direct view from the door');
    const w = audit.wetWalls.length;
    if (w) add(w < 3 ? 'ok' : 'ref', `Walls with pipes: ${w}`, w < 3 ? 'Short pipe runs, one riser.' : 'Group the fixtures to save pipework and floor chasing.');
    { const z = audit.dead || { area: 0 }; z.area ? add('ref', `Dead corner: ${z.area.toFixed(2)} m²`, 'Floor nobody can stand on or mop, hatched on the plan. Tap Best layout to close it.') : add('ok', 'No dead corners', 'Every bit of floor can be stood on and mopped.'); }
    warn('window').forEach(i => add('ref', `In front of the window: ${NAME(i.types[0])}`, 'Use a high sill (1500 mm or more) or move the window.'));
    if (warn('wet').length) add('ref', 'Open shower without a screen', 'Slope the floor to the drain and use slip-resistant tiles.');
    add(audit.clear >= 900 ? 'ok' : 'inf', `Largest open floor: ${fmt(audit.clear)} × ${fmt(audit.clear)} mm`);
  }
  if (S.acc) {
    const c = S.door.width - 60;
    add(c >= 800 ? 'ok' : 'bad', `Door clear width about ${c} mm (leaf ${S.door.width} − 60 for frame and stops)`, 'QCVN 10:2024/BXD cl. 2.5.5.5: at least 800 mm clear. A 900 mm leaf is usually needed.');
    if (audit.square) add('ok', '1400 × 1400 mm clear space in front of the WC', 'QCVN 10:2024/BXD cl. 2.5.5.4. Confirm the reading with the approving authority.');
    add('inf', 'Seat ≤ 450, basin rim ≤ 750, horizontal grab bar ≤ 900, alarm button ≤ 400 mm', 'QCVN 10:2024/BXD cl. 2.5.5.6, 2.5.5.7, 2.5.5.9. See Mounting heights.');
  }
  const wet = has('shower') || has('bathtub'), nb = wet ? [2.8, 1200] : [1.1, 900], met = area >= nb[0] && side >= nb[1];
  if (has('toilet')) add(met ? 'ok' : 'ref', `NBC India (${wet ? 'bath + WC' : 'WC'}): ≥ ${nb[0]} m², width ≥ ${nb[1] / 1000} m: ${met ? 'met' : 'not met'}`, 'Foreign reference used by the PDF. Vietnam sets no minimum toilet area in QCVN 04:2021.');
  if (S.bld === 'apt') add(S.ceil >= 2300 ? 'ok' : 'bad', `Clear height ${fmt(S.ceil)} mm (2300 mm or more)`, 'QCVN 04:2021/BXD cl. 2.2.10 (apartments): kitchens and toilets ≥ 2.3 m.');
  else add(S.ceil >= 2200 ? 'ok' : 'ref', `Clear height ${fmt(S.ceil)} mm (NBC India reference 2200 mm)`, S.bld === 'house' ? 'Houses: no national toilet height rule found; 2.3 m mirrors the apartment rule.' : 'Public buildings: check the building-type TCVN.');
  add('inf', S.bld === 'apt' ? 'Local exhaust required (QCVN 04:2021 cl. 2.6.1)' : S.win ? 'A window helps, an exhaust fan still clears steam faster' : 'Mechanical exhaust is essential if the room has no window', 'Size the fan in Ventilation, power, plumbing.');
  if (wet) add('inf', 'No sockets or switches in zones 0–2; all circuits on 30 mA RCD', 'TCVN 7447-7-701:2011. Turn on "Electrical zones" above the plan.');
  put($('pChk'), L.join(''));
}
$('lpAdvice').addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const v = +b.dataset.v, a = b.dataset.a, big = (W, H) => { remember(); const k = S.auto; S.auto = true; resize(W, H); S.auto = k; };
  if (a === 'fix') { remember(); arrange({ moveDoor: true }); }
  if (a === 'w') big(v, S.H);
  if (a === 'h') big(S.W, v);
  if (a === 'add') { const s = ui.advice.add[v]; addFixture(s.type, s.plan); }
  if (a === 'door') { remember(); const r = ui.advice.door.r; S.dropped = r.dropped; S.swapped = r.swapped; ui.plans = r.plans; applyPlan(0); advise(); }
  if (a === 'swing') { remember(); const r = ui.advice.swing.r; S.door.swing = 'out'; S.dropped = r.dropped; S.swapped = r.swapped; ui.plans = r.plans; applyPlan(0); advise(); }
  if (a === 'peek') { const s = ui.advice.add[v]; preview(ui.ghost === s ? null : s); review(); }
});

/* ---------- drag, tap, keys ---------- */
let tap = { t: 0, k: null };
const toMM = (e, m) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
svg.addEventListener('pointerdown', e => {
  if (e.button) return;
  if (ui.ghost) { preview(null); review(); return; }
  const h = e.target.closest('[data-h]'), f = e.target.closest('[data-t]'), o = e.target.closest('[data-op]'), m = svg.getScreenCTM().inverse(), p = toMM(e, m);
  if (h || f || o) { e.preventDefault(); svg.focus({ preventScroll: true }); svg.setPointerCapture(e.pointerId); cancelAnimationFrame(anim); shown = S.fx.map(k => ({ ...k })); }
  if (h) { drag = { k: 'wall', wall: h.dataset.h, m, p, W: S.W, H: S.H, was: JSON.stringify(S) }; ui.frozen = true; return; }
  if (f) {
    const t = f.dataset.t, now = performance.now();
    if (tap.k === t && now - tap.t < 340) { tap.t = 0; drag = null; turn(t); return; }
    tap = { t: now, k: t };
    const q = S.fx.find(k => k.type === t);
    ui.sel = t; drag = { k: 'fx', t, m, p, dx: p[0] - q.cx, dy: p[1] - q.cy, was: JSON.stringify(S) };
    sync(); draw(); return;
  }
  if (o) { const k = o.dataset.op.slice(0, 3) === 'win' ? 'win' : 'door', edge = o.dataset.op.slice(3); drag = { k, edge, m, p, pos: S[k].pos, wid: S[k].width, was: JSON.stringify(S) }; ui.frozen = true; return; }
  if (ui.sel) { ui.sel = null; sync(); draw(); }
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const p = toMM(e, drag.m), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
  if (!drag.moved && Math.hypot(dx, dy) < 5 * view.u) return;
  drag.moved = true;
  if (drag.k === 'wall') {
    const g = v => Math.round(v / 50) * 50, w = drag.wall;
    const W = clamp(w === 'right' ? g(drag.W + dx) : w === 'left' ? g(drag.W - dx) : S.W, ...LIM.W), H = clamp(w === 'bottom' ? g(drag.H + dy) : w === 'top' ? g(drag.H - dy) : S.H, ...LIM.H);
    if (W === S.W && H === S.H) return;
    ui.shift = [w === 'left' ? drag.W - W : 0, w === 'top' ? drag.H - H : 0];
    resize(W, H, true);
  } else if (drag.k === 'fx') moveFixture(S.fx.find(k => k.type === drag.t), p[0] - drag.dx, p[1] - drag.dy);
  else if (drag.edge) { /* one end of the window follows the hand, the other stays */
    const o = S.win, L = wallLen(o.wall), d = isH(o.wall) ? dx : dy, c = drag.pos * L, a0 = c - drag.wid / 2, b0 = c + drag.wid / 2, r50 = v => Math.round(v / 50) * 50; let a = a0, b = b0;
    if (drag.edge === 'L') a = clamp(r50(a0 + d), Math.max(100, b0 - 2000), b0 - 300); else b = clamp(r50(b0 + d), a0 + 300, Math.min(L - 100, a0 + 2000));
    if (b - a < 300) return; o.width = Math.round(b - a); o.pos = (a + b) / 2 / L; settle(true);
  } else {
    const o = S[drag.k], hz = isH(o.wall), L = wallLen(o.wall), half = Math.min(o.width, L - 100) / 2 + 50;
    o.pos = clamp(Math.round((drag.pos * L + (hz ? dx : dy)) / 10) * 10, half, L - half) / L;
    settle(true);
  }
});
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null;
  ui.frozen = false; ui.shift = [0, 0];
  if (!d.moved) { draw(); return; }
  undo.push(d.was); $('lpUndo').disabled = false;
  if (d.k === 'door') S.door.auto = false;
  if (d.k === 'fx' && S.auto) { const f = S.fx.find(k => k.type === d.t), was = JSON.parse(d.was), plan = S.plan; S.plan = ''; if (f && drawn({ near: { type: d.t, x: f.cx, y: f.cy, wall: f.wall } })) { S.plan = ui.last || plan; advise(); return; } S.plan = plan; S.sym = ''; }
  if (d.k === 'fx') { ui.plans = []; if (S.pins[d.t]) S.pins[d.t] = pinSpec(S.fx.find(f => f.type === d.t)); }
  settle(true);
  /* no room for it there: back to a layout that works, instead of leaving a plan with faults */
  if (d.k === 'fx' && S.auto && !S.pins[d.t] && audit.issues.some(i => i.level === 'error') && !(JSON.parse(d.was).pins || {})[d.t]) { S.sym = JSON.parse(d.was).sym || ''; if (!drawn({})) { arrange(); } else advise(); { const o = $('plSay'), t = 'No room for it there. The layout went back to one that works.'; if (o) { o.textContent = t; setTimeout(() => { if (o.textContent === t) o.textContent = ''; }, 5000); } } return; }
  if (S.auto && d.k !== 'fx') arrange(); else advise();
}
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);
/* the back always goes to the nearest wall; edges snap to corners and neighbours */
function moveFixture(f, cx, cy) {
  const [len, dep] = sizeOf(f), dist = { top: cy, bottom: S.H - cy, left: cx, right: S.W - cx };
  let wall = f.wall;
  for (const w of WALLS) if (len <= wallLen(w) && dist[w] < dist[wall] - 90) wall = w;
  const hz = isH(wall), L = wallLen(wall), marks = [0, L - len], tol = f.type === 'bathtub' ? 160 : 60;
  let a = Math.round(clamp((hz ? cx : cy) - (f.bx > 0 && f.type === 'sink' ? f.bx : len / 2), 0, Math.max(0, L - len)) / 10) * 10;
  for (const g of S.fx) if (g !== f && g.wall === wall) { const s = hz ? g.x : g.y; marks.push(s + (hz ? g.w : g.h), s - len); }
  if (f.type === 'shower') a = a + len / 2 < L / 2 ? 0 : L - len;
  else { const k = marks.find(v => v >= 0 && v <= L - len && Math.abs(a - v) < tol); if (k != null) a = k; }
  const r = wallRect(wall, a, len, dep, S.W, S.H);
  if (f.style === 'alcove' && len < L - 1) f.style = 'rect'; if (f.type === 'shower') delete f.bx;
  Object.assign(f, { wall, x: r[0], y: r[1], w: r[2] - r[0], h: r[3] - r[1], end: f.style === 'alcove' ? 'both' : a + len / 2 < L / 2 ? 'start' : 'end' });
  refreshFixture(f);
  settle(true);
}
/* next wall, at the position with the best score there */
function turn(t) {
  const f = S.fx.find(k => k.type === t);
  if (!f) return;
  remember();
  const [len, dep] = sizeOf(f);
  let i = WALLS.indexOf(f.wall), best = null;
  for (let k = 1; k <= 4; k++) if (len <= wallLen(WALLS[(i + k) % 4])) { i = (i + k) % 4; break; }
  const wall = WALLS[i], L = wallLen(wall), step = t === 'shower' || t === 'bathtub' ? Math.max(1, L - len) : 50;
  for (let a = 0; a <= L - len; a += step) {
    const r = wallRect(wall, a, len, dep, S.W, S.H);
    const g = mkFixture(t, wall, r[0], r[1], r[2] - r[0], r[3] - r[1], { vid: f.vid, style: f.style === 'alcove' && len < L - 1 ? 'rect' : f.style, end: a + len / 2 < L / 2 ? 'start' : 'end' });
    const fx = S.fx.map(k => k === f ? g : k), q = auditLayout(fx, room()).score;
    if (!best || q > best.q) best = { q, fx };
  }
  if (best) S.fx = best.fx;
  if (S.pins[t]) S.pins[t] = pinSpec(S.fx.find(k => k.type === t));
  ui.plans = []; settle(); advise();
}
function goBack() {
  const s = undo.pop();
  if (!s) return;
  solveNo++; $('planFig').removeAttribute('aria-busy');
  S = JSON.parse(s); ui.plans = []; ui.sel = null; $('lpUndo').disabled = !undo.length;
  settle(); advise();
}
svg.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); goBack(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === 'Enter' && S.fx.length) { const i = S.fx.findIndex(f => f.type === ui.sel); ui.sel = S.fx[(i + 1) % S.fx.length].type; sync(); draw(); e.preventDefault(); return; }
  const f = S.fx.find(q => q.type === ui.sel);
  if (!f) return;
  if (k === 'r' || k === 'R') turn(f.type);
  else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); removeFixture(f.type); }
  else if (k === 'Escape') { ui.sel = null; sync(); draw(); }
  else if (/^Arrow/.test(k)) {
    const hz = isH(f.wall), side = k === 'ArrowLeft' || k === 'ArrowRight', d = (k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1) * (e.shiftKey ? 50 : 10);
    if (hz !== side) return;
    e.preventDefault(); remember();
    if (hz) f.x = clamp(f.x + d, 0, S.W - f.w); else f.y = clamp(f.y + d, 0, S.H - f.h);
    refreshFixture(f); ui.plans = []; settle(true); advise();
  }
});

/* ---------- controls ---------- */
for (const [r, n, k] of [['pW', 'pWN', 'W'], ['pD', 'pDN', 'H']]) {
  let armed = false;
  const go = (v, live) => { v = parseInt(v, 10); if (!v) { sync(); return; } if (!armed) { remember(); armed = true; } resize(k === 'W' ? v : S.W, k === 'H' ? v : S.H, live); if (!live) { armed = false; $(n).value = S[k]; } };
  $(r).addEventListener('input', () => { $(n).value = $(r).value; go($(r).value, true); });
  $(r).addEventListener('change', () => go($(r).value, false));
  $(n).addEventListener('change', () => go($(n).value, false));
}
const seg = (id, fn, moveDoor) => $(id).addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  remember(); fn(b.dataset.v); settle(true);
  if (moveDoor == null) { review(); return; }
  if (S.auto) arrange({ moveDoor }); else advise();
});
seg('pClr', v => { S.level = v; }, true);
seg('pSw', v => { S.door.swing = v; }, true);
seg('lpDoorW', v => { S.door.wall = v; S.door.pos = .5; if (S.win && S.win.wall === v) S.win = null; }, true);
seg('lpWin', v => { S.win = v ? { wall: v, pos: v === S.door.wall ? (S.door.pos < .5 ? .85 : .15) : .5, width: v === S.door.wall ? 500 : 700 } : null; }, true);
seg('pBld', v => { S.bld = v; tell(); }, false);
$('pH').addEventListener('input', () => { S.ceil = +$('pH').value; sync(); tell(); });
$('pDw').addEventListener('input', () => { $('pDwT').textContent = $('pDw').value + ' mm'; });
$('pDw').addEventListener('change', () => { remember(); S.door.width = +$('pDw').value; settle(true); if (S.auto) arrange({ moveDoor: true }); else advise(); });
$('lpAuto').addEventListener('change', () => { S.auto = $('lpAuto').checked; if (S.auto) { remember(); arrange(); } });
$('lpDoorAuto').addEventListener('change', () => { S.door.auto = $('lpDoorAuto').checked; if (S.door.auto && S.auto) { remember(); arrange({ moveDoor: true }); } });
$('pType').addEventListener('change', () => { const k = $('pType').value, p = PROG[k]; if (p) start({ ...p, acc: k === 'acc', bld: k === 'acc' || k === 'wc' ? 'pub' : S.bld === 'pub' ? 'apt' : S.bld }); });
$('pFit').addEventListener('click', () => { const m = ui.small && ui.small.r; if (!m) return; remember(); S.door.auto = true; S.win = null; S.W = m.W; S.H = m.H; followWalls(m.W, m.H); arrange({ fresh: true, moveDoor: true }); });
$('lpFx').addEventListener('change', e => { const t = e.target.dataset.t; if (!e.target.checked) removeFixture(t); else if (S.auto) addFixture(t); else addLoose(t); });
/* auto off: keep the other fixtures where they are */
async function addLoose(t) {
  remember();
  const pin = Object.fromEntries(S.fx.map(f => [f.type, pinSpec(f)]));
  const r = await engine(true, 'solve', [...S.fx.map(f => f.type), t], room(), { pin, beam: 160 });
  if (r && r.length) { S.wanted.push(t); ui.plans = [r[0]]; applyPlan(0); advise(); }
  else { S.auto = true; addFixture(t); }
}
$('lpPlans').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { remember(); applyPlan(+b.dataset.p); advise(); } });
$('lpBest').addEventListener('click', () => { remember(); S.pins = {}; S.plan = ''; S.auto = true; arrange({ fresh: true, moveDoor: true }); });
$('lpUndo').addEventListener('click', goBack);
$('lpTurn').addEventListener('click', () => turn(ui.sel));
$('lpDel').addEventListener('click', () => removeFixture(ui.sel));
$('lpPin').addEventListener('click', () => { remember(); const f = S.fx.find(k => k.type === ui.sel); if (S.pins[f.type]) delete S.pins[f.type]; else S.pins[f.type] = pinSpec(f); sync(); draw(); });
$('lpSize').addEventListener('change', () => {
  const t = ui.sel, v = $('lpSize').value;
  remember();
  if (v) S.sizes[t] = v; else delete S.sizes[t];
  delete S.pins[t];
  if (S.auto || !v) { arrange(); return; }
  const f = S.fx.find(k => k.type === t), d = CATALOG[t].variants.find(k => k.id === v), L = wallLen(f.wall), len = Math.min(L, d.w || L);
  const r = wallRect(f.wall, t === 'shower' ? (f.end === 'end' ? L - len : 0) : clamp((isH(f.wall) ? f.cx : f.cy) - len / 2, 0, L - len), len, d.d, S.W, S.H);
  Object.assign(f, { x: r[0], y: r[1], w: r[2] - r[0], h: r[3] - r[1], vid: v, style: d.style || '', end: d.style === 'alcove' ? 'both' : f.end === 'both' ? 'start' : f.end });
  refreshFixture(f); settle(); advise();
});
for (const [id, k] of [['lpLz', 'zones'], ['lpLd', 'dims'], ['lpLp', 'pipes'], ['lpLe', 'elec'], ['lpLr', 'real']]) $(id).addEventListener('click', () => { ui[k] = !ui[k]; $(id).setAttribute('aria-pressed', String(ui[k])); draw(); });

/* ---------- downloads: always on white, colours written out ---------- */
const INKR = { bg: '#33271e', ink: '#ffffff', mute: '#e6d9c6', red: '#ff6b5c', blue: '#7cc4ee', amber: '#ffc15e', line: '#6a5848', bluebg: '#33505f', bldg: '#4b3a2d' }, INK = { bg: '#ffffff', paper: '#f6f8fa', ink: '#14181f', mute: '#56606d', line: '#d5dbe2', red: '#c8191e', blue: '#0469a8', amber: '#b45f06', bluebg: '#e2f0fa', bldg: '#d7eaf7' };
function sheet() {
  cancelAnimationFrame(anim); shown = S.fx.map(f => ({ ...f }));
  draw(true);
  const c = svg.cloneNode(true), v = view;
  draw();
  ['id', 'style', 'class', 'tabindex'].forEach(a => c.removeAttribute(a));
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', Math.round(v.w / 2)); c.setAttribute('height', Math.round(v.h / 2)); c.setAttribute('font-family', 'Arial, Helvetica, sans-serif');
  const txt = new XMLSerializer().serializeToString(c).replace(/var\(--(\w+)\)/g, (_, k) => (ui.real ? INKR : INK)[k] || '#000').replace('</defs>', `</defs><rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="${ui.real ? '#4a392d' : '#ffffff'}"/>`);
  return { txt, w: v.w, h: v.h };
}
function save(blob, ext) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bathroom-${S.W}x${S.H}.${ext}`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$('lpSvg').addEventListener('click', () => save(new Blob([sheet().txt], { type: 'image/svg+xml' }), 'svg'));
$('lpPng').addEventListener('click', () => {
  const x = sheet(), img = new Image(), k = 2600 / Math.max(x.w, x.h);
  img.onload = () => { const c = document.createElement('canvas'); c.width = x.w * k; c.height = x.h * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => save(b, 'png')); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x.txt);
});

/* ---------- starting rooms: the real plan, drawn small ---------- */
function card(r, i) {
  const rm = { W: r.W, H: r.H, door: { wall: r.door, pos: r.pos, width: r.dw, swing: r.out ? 'out' : 'in' }, win: null, level: 'min', acc: false }, q = SC.best(r.set, rm, { lock: r.plan, free: true, alts: 1 })[0]; if (!q) return '';
  const p = palOf(r.sty || 'wood'), id = 'c' + i, keep = [S, audit]; S = { W: r.W, H: r.H, door: q.door, part: q.part }; audit = { dg: doorGeom(q.door, r.W, r.H) }; const o = r.out ? r.dw + 20 : 170, x0 = r.door === 'left' ? -o : -170, y0 = -170, w = r.W + 170 - x0 + (r.door === 'right' ? o - 170 : 0), h = r.H + 170 + (r.door === 'bottom' ? o : 200), [shade, glow] = ART.edges(r.W, r.H, q.fixtures, id);
  const g = `<svg viewBox="${x0} ${y0} ${w} ${h}" aria-hidden="true"><defs>${ART.defs(p, id)}</defs>${shell(p, r.W, r.H, id)}${ART.rug(r.W, r.H, q.fixtures, r.out ? null : audit.dg.keep)}${shade}${doorArt(false, p)}${glow}${q.fixtures.map(f => `<g transform="${place(f)}">${ART.piece(f, ...ART.local(f), p, id)}</g>`).join('')}${q.part ? `<rect x="${q.part.x}" y="${q.part.y}" width="${q.part.w}" height="${q.part.h}" fill="${p.wall}" stroke="${ART.dk(p.wall, .45)}" stroke-width="7"/>` : ''}</svg>`;
  [S, audit] = keep; return `<button type="button" class="lpRoom" data-i="${i}">${g}<b>${fmt(r.W)} × ${fmt(r.H)} mm</b><span>${SC.PLANS[q.plan].n}</span></button>`;
}
const cards = () => { $('lpRooms').innerHTML = ROOMS.map(card).join(''); };
$('lpRooms').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const r = ROOMS[+b.dataset.i], G = window.BathStudio; if (G && ['calm', 'wood', 'moss'].includes(G.r.sty) && G.r.sty !== (r.sty || 'wood')) G.dress(G.r, r.sty || 'wood'); start({ ...r, bld: S.bld === 'pub' ? 'apt' : S.bld }); fig.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); });

new ResizeObserver(() => { if (!drag) draw(); }).observe(svg);
/* saved rooms: the other tabs read, store and swap the state of the planner */
const KEEP = ['type', 'wall', 'x', 'y', 'w', 'h', 'vid', 'style', 'end'], slim = () => ({ ...JSON.parse(JSON.stringify(S)), fx: S.fx.map(f => ({ ...Object.fromEntries(KEEP.map(k => [k, f[k]])), ...(f.bx > 0 ? { bx: f.bx } : {}) })) });
function load(z) {
  try {
    const num = (v, a, b, d) => isFinite(v) ? clamp(+v, a, b) : d, okT = t => TYPES.includes(t), d = z.door || {}, W = num(z.W, ...LIM.W, 1500), H = num(z.H, ...LIM.H, 2400);
    S = { W, H, level: z.level === 'comfort' ? 'comfort' : 'min', auto: z.auto !== false, acc: !!z.acc, ceil: num(z.ceil, 2000, 3200, 2400), bld: ['apt', 'house', 'pub'].includes(z.bld) ? z.bld : 'apt',
      door: { wall: WALLS.includes(d.wall) ? d.wall : 'bottom', pos: num(d.pos, 0, 1, .5), width: num(d.width, 600, 1000, 700), swing: d.swing === 'in' ? 'in' : 'out', auto: !!d.auto },
      win: z.win && WALLS.includes(z.win.wall) ? { wall: z.win.wall, pos: num(z.win.pos, 0, 1, .5), width: num(z.win.width, 300, 2000, 700) } : null,
      wanted: [...new Set((z.wanted || []).filter(okT))], dropped: (z.dropped || []).filter(okT), swapped: z.swapped || null, pins: z.pins || {}, sizes: z.sizes || {}, part: z.part && ['x', 'y', 'w', 'h'].every(k => isFinite(z.part[k])) ? { x: +z.part.x, y: +z.part.y, w: +z.part.w, h: +z.part.h } : null, plan: SC && SC.PLANS[z.plan] ? z.plan : '', sym: String(z.sym || '').slice(0, 24),
      fx: (z.fx || []).filter(f => okT(f.type) && WALLS.includes(f.wall) && KEEP.slice(2, 6).every(k => isFinite(f[k]))).map(f => refreshFixture({ ...f, bx: isFinite(f.bx) && f.bx > 0 ? +f.bx : undefined })) };
    solveNo++; undo.length = 0; $('lpUndo').disabled = true; $('planFig').removeAttribute('aria-busy'); ui.sel = null; ui.plans = []; ui.ghost = null; ui.small = null; shown = [];
    if (!S.fx.length && S.wanted.length) { audit = auditLayout([], room()); arrange({ fresh: true, moveDoor: true }); } else { settle(true); advise(); }
    return true;
  } catch (e) { return false; }
}
const subs = [];
start(PROG.shower, true);
/* for the other tabs */
window.BathPlanner = { cards, state: slim, load, PROG, start: (k, o) => start({ ...PROG[k], acc: k === 'acc', ...o }), on: f => subs.push(f), audit: () => audit, sizeOf,
  draw: () => draw(), room: () => ({ W: S.W, D: S.H, H: S.ceil, pub: S.acc || S.bld === 'pub' }) };
})();
