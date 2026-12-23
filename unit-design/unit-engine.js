/* Unit layout engine (no DOM; runs in a Web Worker and in the page). Units mm, 50 mm grid.
   Origin = inner top-left corner of the apartment, y down. Needs layout-engine.js (BathEngine) for the bathroom.
   build(cfg): walls, rooms, doors and windows from a few sizes.
   room(cfg, id, wanted, opt): arranges one room; drops the least needed pieces when they no longer keep their use space. */
(function (root) {
'use strict';
const G = 50, P = 100, EXT = 200;                      // grid, partition, outside wall
const snap = v => Math.round(v / G) * G, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hit = (p, q) => p[0] < q[2] - 1 && p[2] > q[0] + 1 && p[1] < q[3] - 1 && p[3] > q[1] + 1;
const LV = { min: { main: 800, pass: 600 }, comfort: { main: 900, pass: 700 } };
/* loggia in front of the living room. Least area by TCVN 4450:2024 table 1: 2 m² up to two bedrooms, 5 m² from three */
const loggiaMin = cfg => cfg.beds.filter((_, i) => !gone(cfg, 'r' + i) && !(cfg.use && cfg.use['r' + i])).length >= 3 ? 5 : 2;
const LDEP = [900, 2400];
/* a drying yard from two bedrooms: 3 m² for washing and drying, TCVN 4450:2024 table 1 */
const YARD = 3, yardOf = cfg => cfg.beds.filter((_, i) => !(cfg.none && cfg.none.includes('r' + i)) && !(cfg.nook === 'r' + i)).length >= 2;
function loggiaOf(cfg, W, live) {
  const need = loggiaMin(cfg) * 1e6, big = live >= 3900, w = snap(Math.min(live, big ? 6000 : Math.max(2300, need / 1200)));
  const least = Math.max(900, Math.ceil(need / w / G) * G), d = clamp(Math.max(least, cfg.lg || 0) && cfg.lg ? Math.max(least, cfg.lg) : (big ? Math.max(least, w > 5000 ? 1500 : 1200) : least), ...LDEP);
  return { w, d, need: need / 1e6 };
}
const LIM = { bed: [1800, 4600], bath: [1500, 3000], live: [2200, 6500], main: [2200, 5000], b: [1600, 5000], o: [2200, 5000], c: [800, 1500], d: [2100, 5000] };

/* ---------- the plans ---------- */
const PLANS = {
  A25: { fam: 'S', kind: 'A', beds: [], w: { main: 2800, bath: 1900 }, b: 1900, o: 2800 },
  A35: { fam: 'A', kind: 'A', beds: ['double'], w: { r0: 3200, bath: 1800 }, b: 3000, o: 2900 },
  A37: { fam: 'A', kind: 'A', beds: ['single', 'double'], w: { r0: 2300, r1: 3000, bath: 1800 }, b: 2100, o: 2600 },
  A50: { fam: 'A', kind: 'A', beds: ['single', 'single', 'double'], w: { r0: 2300, r1: 2300, r2: 3100, bath: 1800 }, b: 2100, o: 2600 },
  B25: { fam: 'S', kind: 'B', beds: [], w: { main: 2700, bath: 1900 }, b: 1900, o: 2800 },
  B37: { fam: 'B', kind: 'B', beds: ['single', 'double'], w: { live: 2600, r0: 1900, r1: 2600, bath: 1800 }, b: 1600, c: 800, d: 2200 },
  B50: { fam: 'B', kind: 'B', beds: ['single', 'single', 'double'], w: { live: 2900, r0: 1900, r1: 1900, r2: 2800, bath: 1800 }, b: 1600, c: 800, d: 2200 },
  // type C, 75 to 100 m²: living across the unit, bedrooms on both faces, a second bathroom; made to QCVN 04 from the start
  C75: { fam: 'C', kind: 'C', beds: ['double', 'double'], tops: ['bath', 'bath2'], bots: ['r0', 'r1'], entry: { side: 'long', pos: 'mid' }, w: { live: 3300, r0: 3000, r1: 3150, bath: 1900, bath2: 2400 }, wd: 1000, b: 2700, c: 1000, d: 3000 },
  C98: { fam: 'C', kind: 'C', beds: ['single', 'double', 'double'], tops: ['bath', 'bath2'], bots: ['r0', 'r2', 'r1'], elder: 'r2', entry: { side: 'long', pos: 'mid' }, common: ['books'], w: { live: 3300, r0: 3000, r2: 3050, r1: 3000, bath: 1800, bath2: 2300 }, wd: 900, b: 2500, c: 1000, d: 3000 },
  // dual key: one front door, a foyer, then a studio with its own kitchen and bathroom beside a two-bedroom home
  C100: { fam: 'T', kind: 'C', beds: ['single', 'double'], tops: ['bath', 'bath2'], bots: ['r0', 'r1'], elder: 'sub', entry: { side: 'long', pos: 'mid' }, w: { sub: 3300, live: 2700, r0: 2400, r1: 2900, bath: 1700, bath2: 2100 }, wd: 1000, b: 2700, c: 1000, d: 3800,
    alt: { short: { fam: 'K', entry: { side: 'short', pos: 'mid' }, kind: 'C', beds: ['single', 'double'], tops: ['sub', 'sbath'], bots: ['r0', 'bath', 'wic', 'r1'], elder: 'sub', w: { sub: 5400, sbath: 1900, r0: 3050, bath: 2100, wic: 1400, r1: 3050, live: 1700 }, b: 3550, c: 1100, d: 3000 } } },
  // type D: the largest homes on one floor today
  D180: { fam: 'H', kind: 'D', beds: ['double', 'single', 'double', 'double', 'single'], elder: 'r3', main: 'r2', nook: 'r4', use: { r4: 'office' }, entry: { side: 'long', pos: 'mid' }, common: ['desk', 'books'], ml: true, w: { left: 3700, bath: 1650, live: 5000, kit: 2400, r4: 2400, right: 4600, wic: 1900 }, nd: 2600, b: 4100, c: 2000, d: 3900 },
  D250: { fam: 'H', kind: 'D', beds: ['double', 'single', 'double', 'double', 'single', 'single', 'single'], elder: 'r3', main: 'r2', none: ['r5'], nook: 'r6', use: { r6: 'altar' }, entry: { side: 'long', pos: 'mid' }, common: ['desk', 'desk2', 'books'], ml: true, w: { left: 4000, bath: 1800, live: 5200, kit: 2600, r4: 3200, r6: 2200, right: 5000, wic: 2000 }, nd: 2400, b: 4200, c: 2200, d: 4400 },
  // type E: where the next five years point: a compact home and a three-generation home, each with one room that changes its job
  E70: { fam: 'C', kind: 'E', beds: ['double', 'double'], tops: ['bath', 'bath2'], bots: ['r0', 'r1'], entry: { side: 'long', pos: 'mid' }, common: ['desk', 'books'], w: { live: 3050, r0: 3150, r1: 3150, bath: 1700, bath2: 2000 }, wd: 900, b: 2500, c: 1000, d: 2900 },
  E115: { fam: 'C', kind: 'E', beds: ['single', 'double', 'double', 'single'], tops: ['bath', 'bath2'], bots: ['r0', 'r3', 'r2', 'r1'], elder: 'r2', use: { r3: 'office' }, entry: { side: 'long', pos: 'mid' }, common: ['desk', 'desk2', 'books'], w: { live: 3400, r0: 2700, r3: 2000, r2: 2800, r1: 3100, bath: 1900, bath2: 2200 }, wd: 900, b: 2500, c: 1000, d: 3400 },
};
/* people a plan sleeps: beds in its bedrooms; a room put to another use sleeps nobody */
const gone = (cfg, id) => !!((cfg.gone && cfg.gone.includes(id)) || (cfg.none && cfg.none.includes(id)));
const rowOf = cfg => cfg.row || cfg.beds.map((_, i) => 'r' + i);
const dualOf = cfg => cfg.fam === 'K' || cfg.fam === 'T', bigOf = cfg => !!cfg.tops || cfg.fam === 'H', masterOf = cfg => cfg.fam === 'H' ? 'r2' : cfg.tops ? cfg.bots[cfg.bots.length - 1] : null;
const sleeps = (cfg, id) => gone(cfg, id) ? 0 : cfg.use && cfg.use[id] ? 0 : id === 'sub' || (id === 'open' && cfg.fam === 'S') ? 2 : id[0] === 'r' ? (cfg.beds[+id[1]] === 'double' ? 2 : 1) : 0;
const peopleOf = cfg => (cfg.fam === 'S' ? 2 : 0) + (dualOf(cfg) ? 2 : 0) + cfg.beds.reduce((s, _, i) => s + sleeps(cfg, 'r' + i), 0);
/* the same plans enlarged so that every bedroom reaches 9 m² and the unit 25 m² of usable area */
const CODE = {
  A37: { w: { r0: 3000, r1: 3200, bath: 1800 }, b: 3000, o: 3000 }, A50: { w: { r0: 3000, r1: 3000, r2: 3300, bath: 1800 }, b: 3000, o: 3000 },
  B37: { w: { live: 3000, r0: 3000, r1: 3200, bath: 1800 }, b: 1900, c: 900, d: 3000 }, B50: { w: { live: 3200, r0: 3000, r1: 3000, r2: 3300, bath: 1800 }, b: 1900, c: 900, d: 3000 },
};
/* the two studios as drawn (share of the unit, wall side, size): a starting point for the search */
const SEED = {
  A25: { bed: ['top', 'b1400n0', 700, 1000], wardrobe: ['right', '18', 2400, 900], shelf: ['left', '15', 200, 3700], sofa: ['right', 's200', 1725, 3700], dining: ['left', 'o2f', 2575, 3700], counter: ['right', '18', 4400, 3800], fridge: ['right', 's', 4375, 2350] },
  B25: { bed: ['bottom', 'b1400n0', 4000, 3700], wardrobe: ['left', '18', 2250, 3800], shelf: ['left', '15', 200, 3700], sofa: ['right', 's200', 1525, 3700], dining: ['left', 'o2', 425, 1300], counter: ['right', '18', 2400, 900], fridge: ['left', 's', 325, 325] },
};
for (const k in SEED) for (const t in SEED[k]) { const v = SEED[k][t]; SEED[k][t] = { dir: v[0], vid: v[1], u: v[2] / 4700, v: v[3] / 4700 }; }
const WANT = { single: ['bed', 'wardrobe'], double: ['bed', 'wardrobe'], bath: ['shower', 'sink', 'toilet'], open: ['counter', 'fridge', 'dining', 'sofa', 'shelf'], foyer: [], loggia: [], study: ['desk', 'desk2', 'books'], office: ['desk', 'books', 'arm'], store: ['rack', 'rack2'], closet: ['wardrobe', 'wardrobe2'], altar: ['altar', 'books'], yard: [], mlog: [], sub: ['bed', 'counter', 'fridge', 'wardrobe', 'dining'], studio: ['bed', 'counter', 'fridge', 'wardrobe', 'dining', 'sofa', 'shelf'] };

/* ---------- geometry ---------- */
/* where the common room touches an outside wall that can take the front door */
function spansOf(o, side, W, ew = 1100) {
  const L = o.rects.filter(q => side === 'top' ? q[1] === 0 : side === 'left' ? q[0] === 0 : q[2] === W).map(q => side === 'top' ? [q[0], q[2]] : [q[1], q[3]]).sort((a, b) => a[0] - b[0]), out = [];
  for (const [a, b] of L) { const p = out[out.length - 1]; if (p && a <= p[1]) p[1] = Math.max(p[1], b); else out.push([a, b]); }
  const cut = []; for (const [a, b] of out) { if (o.stub && side === 'top' && a < o.stub[0] && b > o.stub[2]) cut.push([a, o.stub[0]], [o.stub[2], b]); else cut.push([a, b]); }
  return cut.filter(q => q[1] - q[0] >= ew);
}
function build(cfg) {
  const w = cfg.w, rooms = [], walls = [], dp = cfg.doorPos || {}, wp = cfg.winPos || {}, sw = cfg.doorSwing || {};
  let W, H, front = null, X = 0, hall = 0, strip0 = null, up = 0, side = 0; const out = [], shafts = [];
  const R = (id, kind, rects, x = {}) => { if (cfg.use && cfg.use[id]) kind = cfg.use[id]; const r = { id, kind, rects, doors: [], wins: [], ...x }; rooms.push(r); return r; };
  const door = (r, wall, lo, hi, at, width, def) => {
    // position along the wall: stored offset, or the default end
    const L = hi - lo, d = Math.min(width, L), room = L - d;
    const pos = dp[r.id] != null ? dp[r.id] : def;
    const a = lo + snap(clamp(pos, 0, 1) * room);
    return { id: r.id, wall, a, w: d, at, lo, hi, swing: sw[r.id] || 'in' };
  };
  const win = (r, wall, lo, hi, width, def) => {
    const m = 100, L = hi - lo - 2 * m, d = snap(Math.min(width, L)), pos = wp[r.id] != null ? wp[r.id] : def;
    r.wins.push({ wall, a: lo + m + snap(pos * (L - d)), w: d });
  };
  const ww = v => snap(clamp(v * .45, 900, 1800));
  const entryW = 1100;   // three doors: front 1,100, bedroom 800, bathroom 700
  if (cfg.fam === 'S') {
    const T = cfg.kind === 'B' ? 200 : P; W = w.main + T + w.bath; H = cfg.b + P + cfg.o;   // kitchen on the bathroom wall in B: 200 mm
    const y = cfg.b + P, xb = w.main + T;
    walls.push([w.main, 0, xb, y], [w.main, cfg.b, W, y]);
    const o = R('open', 'studio', [[0, 0, w.main, H], [0, y, W, H]], { topH: cfg.b });
    const b = R('bath', 'bath', [[xb, 0, W, cfg.b]]);
    b.door = door(b, 'bottom', xb + 50, W - 50, cfg.b, 700, 0);
    o.wins.push({ wall: 'top', a: 250, w: snap(w.main - 1100) }, { wall: 'bottom', a: 150, w: snap(W * .42) }, { wall: 'bottom', a: snap(W * .56), w: snap(W * .38) });
    o.entry = { id: 'entry', wall: 'left', a: y, w: entryW, at: 0, swing: 'in' };
  } else if (cfg.fam === 'A') {
    const ids = [...rowOf(cfg), 'bath'];
    W = ids.reduce((s, k) => s + w[k] + P, -P); H = cfg.b + P + cfg.o;
    walls.push([0, cfg.b, W, cfg.b + P]);
    let x = 0;
    ids.forEach((id, i) => {
      const bath = id === 'bath', r = R(id, bath ? 'bath' : cfg.beds[+id[1]], [[x, 0, x + w[id], cfg.b]]);
      if (i) walls.push([x - P, 0, x, cfg.b]);
      r.door = door(r, 'bottom', x + 50, x + w[id] - 50, cfg.b, bath ? 700 : 800, bath ? 0 : 1);
      if (!bath) win(r, 'top', x, x + w[id], ww(w[id]), 1);
      x += w[id] + P;
    });
    const o = R('open', 'open', [[0, cfg.b + P, W, H]]);
    o.wins.push({ wall: 'bottom', a: 200, w: snap(W * .38) }, { wall: 'bottom', a: snap(W * .56), w: snap(W * .4) });
    o.entry = { id: 'entry', wall: 'left', a: cfg.b + P, w: entryW, at: 0, swing: 'in' };
  } else if (cfg.fam === 'C' || cfg.fam === 'T') {
    // no corridor: every bedroom on the facade opens straight onto one common room; the wet rooms stand on the landing side
    const Q = 200, kd = id => id[0] === 'r' ? cfg.beds[+id[1]] : 'bath', twin = cfg.fam === 'T', X0 = twin ? w.sub + P : 0;
    W = X0 + w.live + cfg.bots.reduce((s, k) => s + w[k] + P, 0); H = cfg.b + P + cfg.c + P + cfg.d;
    const y1 = cfg.b + P, y2 = y1 + cfg.c, y3 = y2 + P, k = W - cfg.tops.reduce((s, q) => s + w[q] + Q, 0), last = cfg.bots[cfg.bots.length - 1], lx = X0 + w.live, o = R('open', 'open', []);
    let x = k + Q, ex = 0;   // walls that carry pipes are 200 mm: behind the kitchen, between the two bathrooms
    for (const id of cfg.tops) {
      const r = R(id, 'bath', [[x, 0, x + w[id], cfg.b]], { fixedDoor: true });
      if (id === 'bath2') { // the master suite: walk-in closet first, then the bedroom on one side and its bathroom on the other
        const yb = cfg.b - cfg.wd - P; ex = x; r.rects = [[x, 0, x + w[id], yb]]; r.host = 'wic'; r.door = door(r, 'bottom', x + 50, x + w[id] - 50, yb, 700, 0);
        const q = R('wic', 'closet', [[x, yb + P, W, y2]], { fixedDoor: true }); q.door = door(q, 'left', y1, y2, x, 800, .5); walls.push([x, yb, W, yb + P]);
      } else r.door = door(r, 'bottom', x + 50, x + w[id] - 50, cfg.b, 700, 0);
      walls.push([x - Q, 0, x, cfg.b]); x += w[id] + Q;
    }
    walls.push([k, cfg.b, ex, y1], [lx, y2, W, y3], [ex - P, y1, ex, y3]);
    x = lx + P;
    for (const id of cfg.bots) {
      const mst = id === last, r = R(id, kd(id), [[x, y3, x + w[id], H]]);
      if (mst) { r.host = 'wic'; r.opening = true; r.door = door(r, 'top', Math.max(x, ex) + 50, W - 50, y3, 900, 1); r.door.swing = 'open'; }
      else r.door = door(r, 'top', x + 50, Math.min(x + w[id], ex - P) - 50, y3, 800, 1);
      win(r, 'bottom', x, x + w[id], ww(w[id]), 0); walls.push([x - P, y2, x, H]); x += w[id] + P;
    }
    // the living room keeps the whole facade for its loggia; the yard stands outside the kitchen corner, on the side away from the front door
    const need = loggiaMin(cfg), lgw = twin ? Math.min(w.live, 2250) : w.live, sd = clamp(Math.max(Math.ceil(need * 1e6 / lgw / G) * G, cfg.lg || 0, 900), 900, LDEP[1]);
    const foot = (x, y, x1) => [[x, y, x1, H]];
    strip0 = { x: X0, w: lgw, d: sd, need, gx: X0 + snap((lgw - clamp(lgw - 500, 1600, 3200)) / 2), gw: snap(clamp(lgw - 500, 1600, 3200)) };
    { const left = !twin && (!cfg.entry || cfg.entry.side !== 'short'), yd = 1200, yl = 2500;
      if (twin) { const a = X0 + 1600, L = k - a, d = Math.max(1200, Math.ceil(YARD * 1e6 / L / G) * G); out.push(['yard', [a, -EXT - d, k, -EXT], 'bottom', a + 50, k - 50]); up = d + 100; }
      else if (left) { out.push(['yard', [-EXT - yd, 0, -EXT, yl], 'right', 50, yl - 50]); side = yd + 100; }
      else { out.push(['yard', [0, -EXT - yd, yl, -EXT], 'bottom', 50, yl - 50]); up = yd + 100; } }
    if (twin) { // two keys behind one front door
      const sb = 1900, fw = 1500, fh = 3200, a = R('sbath', 'bath', [[0, 0, w.sub, sb]], { fixedDoor: true, host: 'sub' }), q = R('sub', 'studio', [[0, sb + P, w.sub, H]], { host: 'foyer' });
      a.door = door(a, 'bottom', 50, w.sub - 50, sb, 700, 0); q.door = { id: 'sub', wall: 'right', a: 2050, w: 1100, at: w.sub, lo: 2050, hi: 3150, swing: 'in' }; q.entry = q.door; q.wins.push({ wall: 'bottom', a: 400, w: snap(w.sub - 800) });
      R('foyer', 'foyer', [[X0, 0, X0 + fw, fh]]); walls.push([w.sub, 0, X0, H], [0, sb, w.sub, sb + P], [X0 + fw, 0, X0 + fw + P, fh + P], [X0, fh, X0 + fw + P, fh + P]);
      o.rects = [[X0 + fw + P, 0, k, y2], [X0 + fw + P, y1, ex - P, y2], ...foot(X0, fh + P, lx)];
      if (y2 > fh + P) o.rects.push([X0, fh + P, k, y2]);
      o.entry = { id: 'main', wall: 'left', a: 2050, w: 1100, at: X0 + fw + P, swing: 'in' };
      front = { id: 'entry', wall: 'top', a: X0 + 200, w: 1100, at: 0, swing: 'in' };
    } else {
      o.rects = [[0, 0, k, y2], [0, y1, ex - P, y2], ...foot(0, y1, lx)];
      o.entry = { id: 'entry', wall: 'left', a: y1 + snap((cfg.c - 1100) / 2), w: entryW, at: 0, swing: 'in' };
    }
    shafts.push({ k: 'wc', r: [ex - Q / 2 - 500, -EXT - 550, ex - Q / 2 + 500, -EXT] }); if (twin) shafts.push({ k: 'wc', r: [200, -EXT - 550, 1200, -EXT] }, { k: 'kit', r: [k + 300, -EXT - 550, k + 1000, -EXT] });
    o.k = k; o.fx = 0; X = X0; hall = ex - P - k;
  } else if (cfg.fam === 'H') {
    // large homes: a common room in the middle, a wing on each side, bathrooms between the bedrooms of a wing
    // the kitchen stands on the facade beside the living room, with the drying yard behind it
    const Q = 200, short = !!cfg.entry && cfg.entry.side === 'short', nk = cfg.nook && !gone(cfg, cfg.nook) ? cfg.nook : null, side4 = cfg.nook !== 'r4', r4 = side4 && !gone(cfg, 'r4'), g4 = side4 && !r4, m0 = !side4 && gone(cfg, 'r4');
    const hx0 = w.left + P, xs = hx0 + w.live, kx0 = xs + P, kx1 = kx0 + w.kit, hx1 = side4 ? kx1 + Q + w.r4 : kx1, rx = hx1 + (side4 ? P : Q); W = rx + w.right; H = cfg.b + P + cfg.c + P + cfg.d;
    const y1 = cfg.b + P, y2 = y1 + cfg.c, y3 = y2 + P, o = R('open', 'open', []), wb = w.bath, SH = 500, wb3 = w.left - wb - SH, bR = W - SH, tw = Math.max(2600, Math.ceil(cfg.d * .7 / G) * G);
    const a = R('r3', cfg.beds[3], [[0, 0, w.left, cfg.b]]), b1 = R('r1', cfg.beds[1], [[0, y3, w.left, H]]), c1 = R('r0', cfg.beds[0], [[rx, 0, W, cfg.b]]), m = R('r2', cfg.beds[2], [[g4 ? kx1 + Q : rx, y3, W, H]]);
    if (m0) c1.rects.push([hx1 - w.r4, 0, rx, cfg.nd]);
    win(a, 'top', 0, w.left, ww(w.left), 0); win(b1, 'bottom', 0, w.left, ww(w.left), 0); win(c1, 'top', rx, W, ww(w.right), 1); win(m, 'bottom', rx, W, ww(w.right), 1);
    walls.push([w.left, 0, hx0, H], [hx1, m0 ? cfg.nd : 0, rx, g4 ? y3 : H], [0, cfg.b, w.left, y1], [0, y2, w.left, y3], [rx, cfg.b, W, y1], [rx, y2, W, y3]);
    c1.door = door(c1, 'left', cfg.b - 1300, cfg.b - 50, rx, 800, 1); c1.door.t = rx - hx1; c1.fixedDoor = true;
    const wic = R('wic', 'closet', [[rx, y1, rx + w.wic, y2]], { fixedDoor: true }); wic.door = door(wic, 'left', y1 + 50, y2 - 50, rx, 800, .5); wic.door.t = rx - hx1;
    const e2 = R('bath2', 'bath', [[rx + w.wic + P, y1, bR, y2]], { fixedDoor: true, host: 'wic' }); e2.door = door(e2, 'left', y1 + 50, y2 - 50, rx + w.wic + P, 700, 0); walls.push([rx + w.wic, y1, rx + w.wic + P, y2], [bR, y1, bR + P, y2]); shafts.push({ k: 'wc', r: [bR + P, y1, W, y2], in: 1 });
    m.host = 'wic'; m.opening = true; m.door = door(m, 'top', rx + 50, rx + w.wic, y3, 900, 1); m.door.swing = 'open';
    if (r4) { const r = R('r4', cfg.beds[4], [[kx1 + Q, y3, hx1, H]]); r.door = door(r, 'top', kx1 + Q + 50, hx1 - 50, y3, 800, 0); win(r, 'bottom', kx1 + Q, hx1, ww(w.r4), .5); }
    walls.push([xs, y3, xs + P, H]); if (side4) walls.push([kx1, y2, kx1 + Q, H], [kx1, y2, hx1, y3]);
    let nx = hx1;
    if (nk) { const r = R(nk, cfg.beds[+nk[1]], [[hx1 - w[nk], 0, hx1, cfg.nd]]); r.door = door(r, 'bottom', hx1 - w[nk] + 50, hx1 - 50, cfg.nd, 800, 0); win(r, 'top', hx1 - w[nk], hx1, 900, .5); }
    if (nk || m0) { nx = hx1 - w[cfg.nook] - P; walls.push([nx, 0, nx + P, cfg.nd + P], [nx, cfg.nd, m0 ? rx : hx1, cfg.nd + P]); }
    // riser of the kitchen in the corner by the pipe wall
    const kr = [kx1 - 600, y3, kx1, y3 + 400]; shafts.push({ k: 'kit', r: kr, in: 1, open: 1 });
    const kit = [[kx0, y2, kx1 - 600, H], [kx0, y3 + 400, kx1, H], [kx0, y2, kx1, y3]]; if (side4) kit[2] = [kx0, y2, kx1, y3];
    if (short) { // front door in the short side: the band between the left bedrooms becomes a wide foyer, its bathrooms move to the landing side
      const bd = 2600, w3 = Math.min(wb3, 2000), x3 = hx0 + w3, xb = x3 + Q, xe = xb + wb, q = R('bath3', 'bath', [[hx0, 0, x3, bd]], { fixedDoor: true, host: 'r3' }), v = R('bath', 'bath', [[xb, 0, xe, bd]], { fixedDoor: true });
      q.door = door(q, 'left', 50, bd - 50, hx0, 700, .5); v.door = door(v, 'bottom', xb + 50, xe - 50, bd, 700, 0); walls.push([x3, 0, xb, bd], [xe, 0, xe + P, bd + P], [hx0, bd, xe, bd + P]); shafts.push({ k: 'wc', r: [x3 + Q / 2 - 500, -EXT - 550, x3 + Q / 2 + 500, -EXT] });
      a.door = door(a, 'bottom', w.left - 1300, w.left - 50, cfg.b, 800, 1); b1.door = door(b1, 'top', w.left - 1300, w.left - 50, y3, 800, 1);
      for (const q2 of walls) if (q2[0] === w.left && q2[3] === H && q2[1] === 0) { q2[3] = y1; walls.push([w.left, y2, hx0, H]); break; }
      o.rects = [[xe + P, 0, nx, y2], [hx0, bd + P, nx, y2], [hx0, Math.max(bd, nk || m0 ? cfg.nd : 0) + P, hx1, y2], [0, y1, hx0, y2], [hx0, y1, xs, H], ...kit]; o.k0 = xe + P;
    } else {
      const xb = w.left - wb, q = R('bath3', 'bath', [[0, y1, wb3, y2]], { fixedDoor: true, host: 'r3' }), v = R('bath', 'bath', [[xb, y1, w.left, y2]], { fixedDoor: true });
      q.door = door(q, 'top', 50, wb3 - 50, y1, 700, .5); v.door = door(v, 'right', y1 + 50, y2 - 50, w.left, 700, .5); walls.push([wb3, y1, wb3 + P, y2], [xb - P, y1, xb, y2]); shafts.push({ k: 'wc', r: [wb3 + P, y1, xb - P, y2], in: 1 });
      a.door = door(a, 'right', cfg.b - 1300, cfg.b - 50, w.left, 800, 1); b1.door = door(b1, 'right', y3 + 50, y3 + 1300, w.left, 800, 0); a.fixedDoor = b1.fixedDoor = true;
      o.rects = [[hx0, 0, nx, y2], [hx0, (nk || m0 ? cfg.nd + P : 0), hx1, y2], [hx0, y1, xs, H], ...kit]; o.k0 = hx0;
    }
    o.k = nx; o.fx = 0; X = hx0; hall = 0; o.xs = xs; o.hx1 = hx1; o.kx = [kx0, kx1];
    { const sd = clamp(cfg.lg || 1500, 1200, LDEP[1]); strip0 = { x: hx0, w: w.live, d: sd, need: loggiaMin(cfg), gx: hx0 + 250, gw: snap(clamp(w.live - 500, 1600, 3200)) };
      out.push(['yard', [kx0, H + EXT, kx1, H + EXT + sd], 'top', kx0 + 50, kx1 - 50]);
      if (cfg.ml) out.push(['mlog', [W - tw, H + EXT, W, H + EXT + sd], 'top', W - tw + 50, W - 50, 'r2']); }
    o.entry = { id: 'entry', wall: short ? 'left' : 'top', a: 0, w: entryW, at: 0, swing: 'in' };
    if (!cfg.entry) cfg = { ...cfg, entry: { side: 'long', pos: 'mid' } };
  } else if (cfg.fam === 'K') {
    const dual = cfg.fam === 'K', kd = id => id[0] === 'r' ? cfg.beds[+id[1]] : id === 'sub' ? 'studio' : id === 'wic' ? 'closet' : 'bath', dw = () => 800;
    W = w.live + cfg.bots.reduce((s, k) => s + w[k] + P, 0); H = cfg.b + P + cfg.c + P + cfg.d;
    const y1 = cfg.b + P, y2 = y1 + cfg.c, y3 = y2 + P, tw = cfg.tops.reduce((s, k) => s + w[k] + P, 0), k = dual ? tw : W - tw, fx = 1500, last = cfg.bots[cfg.bots.length - 1];
    const o = R('open', 'open', [], { corridor: true });
    // upper row: right of the kitchen (C), or left of it (dual key)
    let x = dual ? 0 : k + P, ex = 0;
    const lastX = W - w[last];
    for (const id of cfg.tops) {
      const bath = kd(id) === 'bath', r = R(id, kd(id), [[x, 0, x + w[id], cfg.b]], bath ? { fixedDoor: true } : {});
      if (cfg.hosts && cfg.hosts[id]) { r.host = cfg.hosts[id]; r.door = door(r, 'left', 50, cfg.b - 50, x, 700, 1); }
      else if (id === 'sub') { r.host = 'foyer'; r.door = { id, wall: 'bottom', a: 250, w: 1100, at: cfg.b, lo: 250, hi: 1350, swing: 'in' }; r.wins.push({ wall: 'top', a: 300, w: 1500 }, { wall: 'top', a: snap(w.sub * .5), w: snap(w.sub * .36) }); r.entry = r.door; }
      else if (id === 'sbath') { r.host = 'sub'; r.door = door(r, 'left', 50, cfg.b - 50, x, 700, .5); }
      else if (id === 'bath2') { // the master suite: corridor door, walk-in closet, then the bedroom on one side and its bathroom on the other
        const yb = cfg.b - cfg.wd - P; ex = x; r.rects = [[x, 0, x + w[id], yb]]; r.host = 'wic'; r.door = door(r, 'bottom', x + 50, x + w[id] - 50, yb, 700, 0);
        const q = R('wic', 'closet', [[x, yb + P, W, y2]], { fixedDoor: true }); q.door = door(q, 'left', y1, y2, x, 800, .5); walls.push([x, yb, W, yb + P]);
      }
      else { r.door = door(r, 'bottom', x + 50, x + w[id] - 50, cfg.b, bath ? 700 : dw(id), bath ? 0 : 1); if (!bath) win(r, 'top', x, x + w[id], ww(w[id]), 0); }
      walls.push(dual ? [x + w[id], 0, x + w[id] + P, cfg.b] : [x - P, 0, x, cfg.b]);
      x += w[id] + P;
    }
    walls.push(dual ? [0, cfg.b, k, y1] : [k, cfg.b, ex, y1]);
    // lower row
    x = dual ? 0 : w.live + P;
    const xr = dual ? W - w.live - P : ex;
    walls.push(dual ? [0, y2, W - w.live, y3] : [w.live, y2, W, y3], [ex - P, y1, ex, y3]);
    for (const id of cfg.bots) {
      const bath = kd(id) === 'bath', mst = id === last, rects = [[x, y3, x + w[id], H]], db = snap((cfg.d - P) / 2);
      if (dual && bath) rects[0][3] = y3 + db;                                   // two bathrooms back to back on one shaft
      const r = R(id, kd(id), rects, { fixedDoor: bath || id === 'wic' });
      if (dual && bath) { const e = R('bath2', 'bath', [[x, y3 + db + P, x + w[id], H]], { fixedDoor: true, host: 'wic' }); e.door = door(e, 'right', y3 + db + P + 50, H - 50, x + w[id], 700, 1); walls.push([x, y3 + db, x + w[id], y3 + db + P]); }
      if (mst) { r.host = 'wic'; r.opening = true; r.door = dual ? door(r, 'left', y3 + 50, H - 50, x, 900, 0) : door(r, 'top', Math.max(x, ex) + 50, W - 50, y3, 900, 1); r.door.swing = 'open'; }
      else r.door = door(r, 'top', Math.max(x + 50, dual ? fx + 200 : 0), Math.min(x + w[id], dual ? W : ex - P) - 50, y3, bath ? 700 : 800, bath ? 0 : 1);
      if (!bath && id !== 'wic') win(r, 'bottom', x, x + w[id], ww(w[id]), 0);
      walls.push(dual ? [x + w[id], y2, x + w[id] + P, H] : [x - P, y2, x, H]);
      x += w[id] + P;
    }
    if (dual) {
      o.rects = [[fx + P, y1, W, y2], [k, 0, W, y2]];
      walls.push([fx, y1, fx + P, y2]);
      R('foyer', 'foyer', [[0, y1, fx, y2]]);
      o.entry = { id: 'main', wall: 'left', a: y1 + snap((cfg.c - 1100) / 2), w: 1100, at: fx + P, swing: 'in' };
      o.wins.push({ wall: 'top', a: k + 300, w: snap(clamp((W - k) * .4, 900, 2400)) }, { wall: 'top', a: snap(k + (W - k) * .58), w: snap((W - k) * .36) });
    } else {
      o.rects = [[0, 0, k, y2], [0, y1, xr - P, y2], [0, y1, w.live, H]];
      o.entry = { id: 'entry', wall: 'left', a: y1 + snap((cfg.c - 1100) / 2), w: entryW, at: 0, swing: 'in' };
      o.wins.push({ wall: 'top', a: 300, w: snap(k * .4) }, { wall: 'top', a: snap(k * .58), w: snap(k * .34) }, { wall: 'bottom', a: 300, w: snap(w.live - 600) });
    }
    o.k = k; o.fx = dual ? fx + P : 0;
    hall = k - fx;
    front = dual ? { id: 'entry', wall: 'left', a: y1 + snap((cfg.c - 1100) / 2), w: 1100, at: 0, swing: 'in' } : null;
  } else {
    const ids = rowOf(cfg), n = ids.length;
    W = w.live + ids.reduce((s, k) => s + w[k] + P, 0); H = cfg.b + P + cfg.c + P + cfg.d;
    const y1 = cfg.b + P, y2 = y1 + cfg.c, y3 = y2 + P, xb = W - w.bath, xe = Math.max(xb + 900, W - w[ids[n - 1]]);
    const cut = snap(clamp((xb - P) * .46, 1900, xb - P - 2300));
    const o = R('open', 'open', [[0, 0, xb - P, y2], [0, y1, xe - P, y2], [0, 0, w.live, H]], { cut, topH: cfg.b, corridor: true });
    walls.push([cut, 0, cut + P, Math.min(cfg.b, 1500)], [xb - P, 0, xb, y1], [xb - P, cfg.b, W, y1]);
    o.stub = [cut, 0, cut + P, Math.min(cfg.b, 1500)];
    const b = R('bath', 'bath', [[xb, 0, W, cfg.b]], { fixedDoor: true });
    b.door = door(b, 'bottom', xb + 50, xb + 750, cfg.b, 700, 0);
    let x = w.live + P;
    walls.push([w.live, y2, x, H]);
    ids.forEach((id, i) => {
      const last = i === n - 1, rects = [[x, y3, x + w[id], H]];
      if (last) rects.push([Math.max(x, xe), y1, W, H]);
      const r = R(id, cfg.beds[+id[1]], rects, { fixedDoor: last });
      if (last) { r.door = door(r, 'left', y1, y2, Math.max(x, xe), 800, 0); walls.push([x - P, y2, Math.max(x, xe), y3], [Math.max(x, xe) - P, y1, Math.max(x, xe), y3]); }
      else { r.door = door(r, 'top', x + 50, x + w[id] - 50, y3, 800, 1); walls.push([x - P, y2, x + w[id] + P, y3]); }
      if (i) walls.push([x - P, y2, x, H]);
      win(r, 'bottom', x, x + w[id], ww(w[id]), 0);
      x += w[id] + P;
    });
    o.wins.push({ wall: 'top', a: 200, w: snap(cut - 500) }, { wall: 'top', a: cut + 500, w: snap(clamp(xb - P - cut - 1500, 900, 1800)) }, { wall: 'bottom', a: 200, w: snap(w.live - 500) });
    o.entry = { id: 'entry', wall: 'left', a: cfg.b, w: entryW, at: 0, swing: 'in' };
  }
  // the front door: on the short or the long side, in the middle or off the axis
  if (cfg.entry && !front) {
    const o = rooms.find(r => r.id === 'open'), e = o.entry, ew = e.w, side = cfg.entry.side === 'long' ? 'top' : cfg.entry.side === 'right' ? 'right' : 'left', sp = spansOf(o, side, W);
    if (sp.length) {
      const T = side === 'top' ? W : H, z = cfg.entry.pos, want = typeof z === 'number' ? z : z === 'a' ? sp[0][0] + 100 : z === 'b' ? sp[sp.length - 1][1] - ew - 100 : T / 2 - ew / 2;
      let best = null; for (const [lo, hi] of sp) { const a = snap(clamp(want, lo, hi - ew)); if (!best || Math.abs(a - want) < Math.abs(best - want)) best = a; }
      o.entry = { id: 'entry', wall: side, a: best, w: ew, at: side === 'right' ? W : 0, swing: 'in' };
    }
  }
  // the loggia: a real outside wall with a sliding door, side walls, and a guard on the building line
  if (cfg.fam === 'K') { // the loggia and the yard behind it lie inside the outline, at the foot of the living room
    shafts.push({ k: 'wc', r: [w.sub - 400, -EXT - 550, w.sub + 600, -EXT] }, { k: 'kit', r: [w.sub + w.sbath + 2 * P - 100, -EXT - 550, w.sub + w.sbath + 2 * P + 600, -EXT] });
    const o = rooms.find(r => r.id === 'open'), y2 = cfg.b + P + cfg.c, y = y2 + EXT, x = W - w.live + P, full = w.live - P - 300, a0 = x + 150, leaf = snap(full / 2), g = R('loggia', 'loggia', [[x, y, W, H + P]]);
    { const a = w.sub + w.sbath + 2 * P; out.push(['yard', [W - 2500, -EXT - 1200, W, -EXT], 'bottom', W - 2450, W - 50]); up = 1300; }
    g.need = loggiaMin(cfg); g.full = [a0, a0 + full]; g.front = y2; g.door = { id: 'loggia', wall: 'top', a: a0 + full - leaf, w: leaf, at: y, t: EXT, lo: a0, hi: a0 + full, swing: 'slide' };
    walls.push([W - w.live - P, y2, W, y], [W - w.live - P, y2, x, H]); o.wins.push({ wall: 'bottom', a: a0, w: full, door: 1, at: y2 });
  } else if (strip0) {
    const o = rooms.find(r => r.id === 'open'), z = strip0, y = H + EXT, g = R('loggia', 'loggia', [[z.x, y, z.x + z.w, y + z.d]]), leaf = snap(z.gw / 2);
    g.need = z.need; g.full = [z.gx, z.gx + z.gw]; g.door = { id: 'loggia', wall: 'top', a: cfg.fam === 'H' ? z.gx + z.gw - leaf : z.gx, w: leaf, at: y, t: EXT, lo: z.gx, hi: z.gx + z.gw, swing: 'slide' };
    o.wins.push({ wall: 'bottom', a: z.gx, w: z.gw, door: 1 });
  } else { const o = rooms.find(r => r.id === 'open'), dual = false, live = w.live || (cfg.fam === 'S' ? w.main : Math.min(W * .5, 4200)), L = loggiaOf(cfg, W, live), x = X, y = H + EXT;
    const full = snap(clamp(L.w - 500, 1600, 3200)), a0 = snap(x + (L.w - full) / 2), leaf = snap(full / 2), right = cfg.fam === 'A' || dual ? 1 : 0;
    const g = R('loggia', 'loggia', [[x, y, x + L.w, y + L.d]]); g.need = L.need; g.full = [a0, a0 + full];
    g.door = { id: 'loggia', wall: 'top', a: right ? a0 + full - leaf : a0, w: leaf, at: y, t: EXT, lo: a0, hi: a0 + full, swing: 'slide' };
    o.wins = o.wins.filter(q => q.wall !== 'bottom' || q.a >= x + L.w || q.a + q.w <= x).concat({ wall: 'bottom', a: a0, w: full, door: 1 });
    if (yardOf(cfg) && cfg.fam === 'A') { const d = Math.max(L.d, 1200), yw = Math.ceil(YARD * 1e6 / d / G) * G; g.rects[0][3] = y + d; out.push(['yard', [W - yw, y, W, y + d], 'top', W - yw + 50, W - 50]); }
    if (yardOf(cfg) && cfg.fam === 'B') { const xb = W - w.bath - P, yw = 2500, x1 = xb - 100; out.push(['yard', [x1 - yw, -EXT - 1200, x1, -EXT], 'bottom', x1 - yw + 50, x1 - 50]); up = 1300; }
  }
  for (const [id, r, wall, lo, hi, host] of out) { const q = R(id, id, [r], { host: host || 'open' }), ext = wall === 'top' ? r[1] : wall === 'right' ? r[2] : r[3]; q.door = door(q, wall, lo, hi, ext, 800, cfg.fam === 'C' ? 1 : cfg.fam === 'K' ? 1 : cfg.fam === 'H' ? .5 : 0); if (id === 'mlog') { q.door.w = 900; q.door.a = snap((lo + hi) / 2 - 900); q.full = [q.door.a, q.door.a + 1800]; } q.door.t = EXT; q.door.swing = 'slide'; }
  if (cfg.fam === 'S' || cfg.fam === 'A' || cfg.fam === 'B') { const q = rooms.find(r => r.id === 'bath').rects[0]; if (cfg.fam === 'B') shafts.push({ k: 'wc', r: [q[0] + 300, -EXT - 550, q[0] + 1300, -EXT] }); else shafts.push({ k: 'wc', r: [q[0] - 150, -EXT - 550, q[0] + 850, -EXT] }); }
  if (cfg.fam === 'C') { // kitchen riser on the landing side, clear of the front door
    const e = rooms.find(r => r.id === 'open').entry; let x = up ? 2900 : 100; if (e.wall === 'top' && e.a < x + 900) x = e.a + e.w + 200; shafts.push({ k: 'kit', r: [x, -EXT - 550, x + 700, -EXT] });
  }
  if (shafts.some(q => !q.in)) up = Math.max(up, 550);
  const lg = rooms.find(r => r.id === 'loggia').rects[0], exts = rooms.filter(r => (cfg.fam === 'K' ? ['yard'] : ['loggia', 'yard', 'mlog']).includes(r.id)).map(r => { const q = r.rects[0]; return [q[2] - q[0], q[1] < 0 || q[0] < 0 ? q[3] - q[1] : q[3] - H - EXT]; }), sumE = f => exts.reduce((s, q) => s + f(q), 0);
  // usable area by the Housing Law 2023 art. 143: inner partitions count, outside walls and columns do not
  return { X0: X, hall, W, H, rooms, walls, front: front || rooms.find(r => r.id === 'open').entry, net: (W * H + sumE(q => q[0] * q[1])) / 1e6, up, side, shafts, low: cfg.fam === 'K' ? H + P : lg[3], gross: ((W + EXT) * (H + EXT) + sumE(q => (q[0] + EXT) * (q[1] + EXT))) / 1e6 };
}
/* area of a union of rectangles, m² */
function areaOf(r) {
  const xs = [...new Set(r.rects.flatMap(q => [q[0], q[2]]))].sort((a, b) => a - b), ys = [...new Set(r.rects.flatMap(q => [q[1], q[3]]))].sort((a, b) => a - b);
  let s = 0;
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) { const x = (xs[i] + xs[i - 1]) / 2, y = (ys[j] + ys[j - 1]) / 2; if (r.rects.some(q => x > q[0] && x < q[2] && y > q[1] && y < q[3])) s += (xs[i] - xs[i - 1]) * (ys[j] - ys[j - 1]); }
  return s / 1e6;
}
/* floor kept free at a door: the leaf on the side it opens to, a landing on the other */
function doorZone(d, side, inside) {
  const deep = side === 'in' ? (d.swing === 'in' ? d.w : 600) : 600, s = inside ? 1 : -1;
  const TT = d.t || P; if (d.wall === 'bottom') return inside ? [d.a, d.at - deep, d.a + d.w, d.at] : [d.a, d.at + TT, d.a + d.w, d.at + TT + deep];
  if (d.wall === 'top') { const T = d.t || P; return inside ? [d.a, d.at, d.a + d.w, d.at + deep] : [d.a, d.at - T - deep, d.a + d.w, d.at - T]; }
  if (d.wall === 'right') return inside ? [d.at - deep, d.a, d.at, d.a + d.w] : [d.at + TT, d.a, d.at + TT + deep, d.a + d.w];
  return inside ? [d.at, d.a, d.at + deep, d.a + d.w] : [d.at - TT - deep, d.a, d.at - TT, d.a + d.w];
}

/* ---------- catalogue ----------
   pieces are described in a wall frame: u along the wall, v away from it. need: use space as [side, from, to, min, good] */
const V = (id, w, d, u, x = {}) => ({ id, w, d, u, ...x });
const ITEMS = {
  bed: { label: 'Bed', prio: 100 },
  counter: { label: 'Kitchen counter', prio: 98, low: 1, v: [V('36', 3600, 600, 9, { minA: 45 }), V('30', 3000, 600, 8, { minA: 14 }), V('24', 2400, 600, 7), V('21', 2100, 600, 5), V('18', 1800, 600, 2), V('15', 1500, 600, -4)], front: [800, 1000] },
  fridge: { label: 'Fridge', prio: 92, v: [V('s', 650, 650, 2), V('c', 550, 600, 0)], front: [700, 900] },
  wardrobe: { label: 'Wardrobe', prio: 80, v: [V('30', 3000, 600, 9, { minA: 15 }), V('24', 2400, 600, 8, { minA: 10 }), V('18', 1800, 600, 8, { minA: 7 }), V('15', 1500, 600, 7), V('12', 1200, 600, 5), V('9', 900, 600, 1), V('12s', 1200, 450, 1), V('9s', 900, 450, -3)], front: [600, 800] },
  sofa: { label: 'Sofa', prio: 74 },
  dining: { label: 'Dining table', prio: 72 },
  washer: { label: 'Washer', prio: 45, v: [V('s', 600, 600, 2)], front: [600, 800], low: 1 },
  tv: { label: 'TV unit', prio: 42, low: 1, v: [V('22', 2200, 400, 6, { minA: 45 }), V('16', 1600, 350, 4), V('12', 1200, 350, 2)], front: [600, 900] },
  shelf: { label: 'Entry storage', prio: 40, v: [V('18', 1800, 400, 6), V('15', 1500, 400, 5), V('12', 1200, 400, 3), V('9', 900, 400, 1)], front: [600, 800] },
  desk: { label: 'Desk', prio: 38, low: 1, v: [V('14', 1400, 600, 4, { minA: 10 }), V('12', 1200, 550, 3), V('10', 1000, 500, 1)], front: [700, 900] },
  dresser: { label: 'Dresser', prio: 24, low: 1, v: [V('9', 900, 450, 2)], front: [600, 800] },
  arm2: { label: 'Second armchair', as: 'arm', prio: 40, low: 1, v: [V('s', 750, 750, 2)], front: [400, 600] },
  desk2: { label: 'Second desk', as: 'desk', prio: 36, low: 1, v: [V('12', 1200, 550, 3), V('10', 1000, 500, 1)], front: [700, 900] },
  books: { label: 'Bookshelf', prio: 34, v: [V('18', 1800, 300, 5, { minA: 7 }), V('12', 1200, 300, 4), V('9', 900, 300, 2), V('6', 600, 300, 0)], front: [600, 800] },
  arm: { label: 'Armchair', prio: 41, low: 1, v: [V('s', 750, 750, 2)], front: [400, 600] },
  rack: { label: 'Storage racks', prio: 60, v: [V('24', 2400, 450, 7), V('18', 1800, 450, 5), V('12', 1200, 450, 2), V('9', 900, 450, 0)], front: [700, 900] },
  rack2: { label: 'Second rack', as: 'rack', prio: 30, v: [V('24', 2400, 400, 6), V('18', 1800, 400, 5), V('12', 1200, 400, 2), V('9', 900, 400, 0)], front: [700, 900] },
  wardrobe2: { label: 'Second wardrobe', as: 'wardrobe', prio: 50, v: [V('24', 2400, 600, 7), V('18', 1800, 600, 6), V('12', 1200, 600, 3), V('9', 900, 450, 0)], front: [600, 800] },
  altar: { label: 'Altar', prio: 70, v: [V('18', 1750, 610, 5), V('15', 1530, 610, 4), V('12', 1270, 610, 2)], front: [900, 1200] },
  crib: { label: 'Cot', prio: 22, low: 1, v: [V('s', 1200, 650, 2)], front: [600, 700] },
};
const ORDER = ['bed', 'counter', 'sofa', 'wardrobe', 'fridge', 'dining', 'tv', 'shelf', 'desk', 'washer', 'crib', 'dresser', 'altar', 'rack', 'wardrobe2', 'desk2', 'rack2', 'books', 'arm', 'arm2'];
const toRect = (f, a, u0, v0, u1, v1) => f.dir === 'top' ? [a + u0, f.at + v0, a + u1, f.at + v1] : f.dir === 'bottom' ? [a + u0, f.at - v1, a + u1, f.at - v0] : f.dir === 'left' ? [f.at + v0, a + u0, f.at + v1, a + u1] : [f.at - v1, a + u0, f.at - v0, a + u1];
const isH = d => d === 'top' || d === 'bottom';

/* piece from a wall face (dir = side of the wall it leans on, at = its position), an offset along it and a list of parts */
function make(t, vid, f, a, w, d, parts, needs, u, extra) {
  const it = { t, vid, dir: f.dir, at: f.at, a, len: w, dep: d, u, free: !!f.free, ...extra };
  it.parts = parts.map(p => ({ k: p[0], r: toRect(f, a, p[1], p[2], p[3], p[4]), n: p[5] }));
  it.b = it.parts.filter(p => p.k !== 'rug').map(p => p.r);
  it.x = Math.min(...it.b.map(r => r[0])); it.y = Math.min(...it.b.map(r => r[1])); it.x1 = Math.max(...it.b.map(r => r[2])); it.y1 = Math.max(...it.b.map(r => r[3]));
  it.cx = (it.x + it.x1) / 2; it.cy = (it.y + it.y1) / 2;
  /* needs: [{k, min, good, alts:[['f'|'l'|'r'|'b', edge, s0, s1]]}] */
  it.acc = needs.map(n => ({ k: n.k, min: n.min, good: n.good, alts: n.alts.map(q => {
    const [side, e, s0, s1] = q;
    if (side === 'f') { const r = toRect(f, a, s0, e, s1, e + 1); return f.dir === 'top' ? { d: 'down', o: r[1], s0: r[0], s1: r[2] } : f.dir === 'bottom' ? { d: 'up', o: r[3], s0: r[0], s1: r[2] } : f.dir === 'left' ? { d: 'right', o: r[0], s0: r[1], s1: r[3] } : { d: 'left', o: r[2], s0: r[1], s1: r[3] }; }
    if (side === 'b') { const r = toRect(f, a, s0, e, s1, e + 1), o = f.at + (f.dir === 'top' || f.dir === 'left' ? e : -e); return f.dir === 'top' ? { d: 'up', o, s0: r[0], s1: r[2] } : f.dir === 'bottom' ? { d: 'down', o, s0: r[0], s1: r[2] } : f.dir === 'left' ? { d: 'left', o, s0: r[1], s1: r[3] } : { d: 'right', o, s0: r[1], s1: r[3] }; }
    const r = toRect(f, a, 0, s0, 1, s1);          // sides: along v
    if (isH(f.dir)) return { d: side === 'l' ? 'left' : 'right', o: a + e, s0: r[1], s1: r[3] };
    return { d: side === 'l' ? 'up' : 'down', o: a + e, s0: r[0], s1: r[2] };
  }) }));
  return it;
}

/* every variant of a piece as a function (face, offset) → item */
function variants(t, env) {
  const out = [], A = env.area, add = (id, w, d, fn, x = {}) => out.push({ id, w, d, fn, ...x });
  if (t === 'bed') {
    const sizes = env.kind === 'single' ? [[1200, 5, 8.5], [1000, 4, 6], [900, 3, 0]] : [[1800, 7, 11.5], [1600, 6, 0], [1400, 2, 0], [1200, -9, 0]];
    for (const [bw, u, minA] of sizes) {
      if (A < minA) continue;
      for (const n of [0, 1, 2, 3]) {           // bedside tables: none, left, right, both
        const L = n & 1 ? 450 : 0, Rr = n & 2 ? 450 : 0, w = L + bw + Rr, two = bw >= 1400;
        const parts = [['bed', L, 0, L + bw, 2000, two ? 2 : 1]];
        if (L) parts.push(['night', 0, 0, 450, 400]);
        if (Rr) parts.push(['night', L + bw, 0, w, 400]);
        const s0 = n ? 600 : 500, left = ['l', L, s0, 1700], right = ['r', L + bw, s0, 1700];
        const needs = [{ k: 'side', min: 600, good: 750, alts: [left, right] }];
        add('b' + bw + 'n' + n, w, 2000, (f, a) => make('bed', 'b' + bw + 'n' + n, f, a, w, 2000, parts, needs, u + (n === 3 ? (two ? 5 : 1) : n ? 3 : 0), { bw, sides: [left, right], both: two }));
      }
    }
  } else if (t === 'sofa') {
    const S = [['L3', 2900, 1700, 11, 48], ['L', 2300, 1550, 9, env.kind === 'studio' ? 24 : 15], ['s3', 2100, 850, 6, env.kind === 'studio' ? 20 : 12], ['s2', 1600, 850, 4, 0]];
    for (const [id, w, d, u, minA] of S) {
      if (A < minA) continue;
      for (const m of id[0] === 'L' ? [0, 1] : [0]) for (const c of [1, 0]) {
        const parts = [['sofa', 0, 0, w, 850, id === 's2' ? 2 : 3]];
        if (id[0] === 'L') parts.push(['chaise', m ? w - 850 : 0, 850, m ? w : 850, d, m]);
        const f0 = id[0] === 'L' ? (m ? 0 : 850) : 0, f1 = id[0] === 'L' ? (m ? w - 850 : w) : w, mid = (f0 + f1) / 2, cw = id[0] === 'L' ? 700 : 900;
        if (c) parts.push(['coffee', mid - cw / 2, 1200, mid + cw / 2, 1650]);
        const needs = c ? [{ k: 'front', min: 400, good: 600, alts: [['f', 1650, mid - cw / 2, mid + cw / 2]] }] : [{ k: 'front', min: 600, good: 900, alts: [['f', 850, f0, f1]] }];
        add(id + m + c, w, d, (f, a) => make('sofa', id + m + c, f, a, w, d, parts, needs, u + (c ? 3 : 0), { seats: { L3: 5, L: 4, s3: 3, s2: 2 }[id] }), { float: 1 });
      }
    }
  } else if (t === 'dining') {
    const T = env.R.id === 'sub' || env.people <= 2 ? 2 : env.people <= 4 ? 4 : env.people <= 6 ? 6 : 8, need = env.people, sc = n => 7 - (env.R.id === 'open' ? 11 * Math.max(0, need - n) + 2 * Math.max(0, n - T) : 2 * Math.abs(n - T));
    for (const n of T > 6 ? [4, 6, 8] : [2, 4, 6]) {
      const w = n === 2 ? 750 : n === 4 ? 1200 : n === 6 ? 1800 : 2400, d = n === 2 ? 650 : n === 8 ? 900 : 750, k = n / 2;
      const ch = (v0, v1, s) => Array.from({ length: k }, (_, i) => ['chair', (i + .5) * w / k - 225, v0, (i + .5) * w / k + 225, v1, s]);
      add('t' + n, w, d + 600, (f, a) => make('dining', 't' + n, f, a, w, d + 600, [...ch(0, 300, 'b'), ['table', 0, 300, w, 300 + d], ...ch(300 + d, 600 + d, 'f')],
        [{ k: 'chairs', min: 400, good: 600, alts: [['f', d + 600, 0, w]] }, { k: 'chairs', min: 400, good: 600, alts: [['b', 0, 0, w]] }], sc(n) + 1, { seats: n }), { only: 1 });
    }
    for (const n of [2, 3, 4]) {
      const w = 600 * n, d = 550;
      const mk = free => (f, a) => make('dining', 'o' + n + (free ? 'f' : ''), f, a, w, d + 300, [['table', 0, 0, w, d], ...Array.from({ length: n }, (_, i) => ['chair', i * 600 + 75, d, i * 600 + 525, d + 300, 'f'])],
        [{ k: 'chairs', min: 400, good: 600, alts: [['f', d + 300, 0, w]] }], sc(n), { seats: n });
      add('o' + n, w, d + 300, mk(false));
      if (env.kind === 'studio' || n > 2) add('o' + n + 'f', w, d + 300, mk(true), { only: 1 });
    }
  } else {
    const D = ITEMS[t];
    for (const v of D.v) {
      if (v.minA && A < v.minA) continue;
      for (const m of t === 'counter' ? [0, 1] : [0]) add(v.id + (m ? 'm' : ''), v.w, v.d, (f, a) => make(t, v.id + (m ? 'm' : ''), f, a, v.w, v.d, [[D.as || t, 0, 0, v.w, v.d, m]], [{ k: 'front', min: D.front[0], good: D.front[1], alts: [['f', v.d, 0, v.w]] }], v.u), t === 'wardrobe' && env.kind === 'studio' ? { divider: 1 } : {});
    }
  }
  return out;
}

/* ---------- one room on the grid ---------- */
function envOf(cfg, B, id, wanted, level) {
  const R = B.rooms.find(r => r.id === id), x0 = Math.min(...R.rects.map(q => q[0])), y0 = Math.min(...R.rects.map(q => q[1])), x1 = Math.max(...R.rects.map(q => q[2])), y1 = Math.max(...R.rects.map(q => q[3]));
  const nx = (x1 - x0) / G, ny = (y1 - y0) / G, inn = new Uint8Array(nx * ny);
  for (const q of R.rects) for (let j = (q[1] - y0) / G; j < (q[3] - y0) / G; j++) inn.fill(1, j * nx + (q[0] - x0) / G, j * nx + (q[2] - x0) / G);
  if (R.stub) for (let j = 0; j < (R.stub[3] - y0) / G; j++) inn.fill(0, j * nx + (R.stub[0] - x0) / G, j * nx + (R.stub[2] - x0) / G);
  const sum = new Int32Array((nx + 1) * (ny + 1));
  for (let j = 0; j < ny; j++) for (let i = 0, s = 0; i < nx; i++) { s += inn[j * nx + i]; sum[(j + 1) * (nx + 1) + i + 1] = sum[j * (nx + 1) + i + 1] + s; }
  const full = (a, b, c, d) => { // rectangle completely on the floor of this room?
    const i0 = Math.floor((a - x0) / G + 1e-6), j0 = Math.floor((b - y0) / G + 1e-6), i1 = Math.ceil((c - x0) / G - 1e-6), j1 = Math.ceil((d - y0) / G - 1e-6);
    if (i0 < 0 || j0 < 0 || i1 > nx || j1 > ny || i1 <= i0 || j1 <= j0) return false;
    const m = nx + 1; return sum[j1 * m + i1] - sum[j0 * m + i1] - sum[j1 * m + i0] + sum[j0 * m + i0] === (i1 - i0) * (j1 - j0);
  };
  const faces = [], at = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && inn[j * nx + i];
  for (let j = 0; j < ny; j++) for (const [dir, dj] of [['top', -1], ['bottom', 1]]) for (let i = 0; i < nx;) {
    if (!(at(i, j) && !at(i, j + dj))) { i++; continue; }
    const s = i; while (i < nx && at(i, j) && !at(i, j + dj)) i++;
    if (i - s >= 9) faces.push({ dir, at: y0 + (dir === 'top' ? j : j + 1) * G, lo: x0 + s * G, hi: x0 + i * G });
  }
  for (let i = 0; i < nx; i++) for (const [dir, di] of [['left', -1], ['right', 1]]) for (let j = 0; j < ny;) {
    if (!(at(i, j) && !at(i + di, j))) { j++; continue; }
    const s = j; while (j < ny && at(i, j) && !at(i + di, j)) j++;
    if (j - s >= 9) faces.push({ dir, at: x0 + (dir === 'left' ? i : i + 1) * G, lo: y0 + s * G, hi: y0 + j * G });
  }
  const bath = B.rooms.filter(r => r.kind === 'bath' && (id !== 'sub' || r.id === 'sbath')).map(r => r.rects[0]), open = R.kind === 'open' || R.kind === 'studio';
  const others = B.rooms.filter(r => r.door && (r.host || 'open') === id).map(r => r.door);
  // the straight strip from the front door past the room doors: best left empty
  const y = cfg.b + P, dB = B.rooms.find(r => r.id === 'bath').door, strip = id !== 'open' ? null : cfg.fam === 'H' ? null : cfg.fam === 'C' || cfg.fam === 'T' ? [B.X0 + cfg.w.live - 300, y + cfg.c - 850, R.k + 900, y + cfg.c] : cfg.fam === 'K' ? [R.fx, y, R.k, y + cfg.c] : cfg.fam === 'B' ? [0, y - 50, cfg.w.live, y + cfg.c + P] : [0, y, dB.a + dB.w, y + 900];
  return { id, strip, cfg, B, R, kind: R.kind, x0, y0, x1, y1, nx, ny, inn, full, faces, bath, open, others, area: areaOf(R), people: peopleOf(cfg) - (id === 'open' && dualOf(cfg) ? 2 : 0), lv: LV[level || 'min'], home: homes(cfg, B, R), wins: R.wins, entry: R.entry || R.door };
}
/* where each piece belongs in the open rooms, as in the drawings */
function homes(cfg, B, R) {
  const { W, H } = B, b = cfg.b + P;
  if (R.id === 'sub' && cfg.fam === 'T') { const w = cfg.w.sub, l = [0, H * .55, w, H], r = [0, 2000, w, H * .6]; return { bed: l, wardrobe: [0, H * .4, w, H], counter: r, fridge: r, dining: [0, H * .35, w, H * .8], sofa: l, desk: l }; }
  if (R.id === 'sub') { const w = cfg.w.sub, l = [0, 0, w * .6, cfg.b], r = [w * .62, 0, w, cfg.b]; return { bed: l, wardrobe: l, counter: r, fridge: r, dining: [w * .4, 0, w, cfg.b], washer: r, sofa: l, desk: l }; }
  if (R.id !== 'open') return {};
  const en = R.entry, near = cfg.entry && en ? (en.wall === 'top' ? [en.a - 900, 0, en.a + en.w + 900, 1500] : en.wall === 'left' ? [0, en.a - 1200, 700, en.a + en.w + 1200] : [W - 2600, en.a - 1200, W, H]) : null;
  if (cfg.fam === 'C' || cfg.fam === 'T') {
    const X = B.X0, lx = X + cfg.w.live, twin = cfg.fam === 'T', x0 = twin ? X + 1600 : X, yd = B.rooms.find(r => r.id === 'yard').rects[0], mid = [lx, 0, R.k, b + cfg.c], wide = R.k - x0 > 6200;
    const k = twin ? [x0, 0, R.k, b] : [X, 0, X + 3600, b], dn = twin ? [x0, 0, R.k - 600, b + cfg.c * .3] : [X + 1300, 0, wide ? X + 6200 : R.k, b + cfg.c * .2], lv = [X, twin ? 3300 : b, lx, H], ar = [X + 300, b + cfg.c, lx - 200, H];
    return { counter: k, fridge: k, washer: k, dining: dn, sofa: lv, tv: lv, shelf: near || [X, b, X + 700, H], arm: ar, arm2: ar, desk: wide ? mid : [x0, 0, R.k, b], desk2: wide ? mid : [x0, 0, R.k, b], books: wide ? mid : [x0, 0, R.k, H] };
  }
  if (cfg.fam === 'H') {
    const X = B.X0, y2 = b + cfg.c, k = [R.kx[0], y2 + P, R.kx[1], H], lv = [X, b + cfg.c * .3, R.xs, H], ar = [X + 1600, H - 3900, R.xs - 1000, H - 2200], cm = [X, b * .3, R.hx1, y2];
    return { counter: k, fridge: k, washer: k, dining: [Math.max(R.k0, R.xs - 2600), b * .35, R.hx1, y2], sofa: lv, tv: lv, shelf: near, arm: ar, arm2: ar, desk: cm, desk2: cm, books: cm };
  }
  if (cfg.fam === 'K') { const k = [R.k, 0, R.k + 2900, cfg.b], lv = [R.k, cfg.b * .45, W, b + cfg.c]; return { counter: k, fridge: k, washer: k, dining: [R.k + 700, 0, W, cfg.b * .6], sofa: lv, tv: lv, arm: lv, desk: lv }; }
  if (cfg.fam === 'S') {
    const top = [0, 0, cfg.w.main, cfg.b], left = [0, b, W * .5, H], right = [W * .5, b, W, H];
    const kr = [W - 1400, b, W, H];
    return cfg.kind === 'A' ? { bed: top, wardrobe: top, sofa: left, tv: left, dining: [W * .3, b, W * .8, H], counter: kr, fridge: kr, washer: kr, shelf: near || [0, b, 600, H], desk: top }
      : { counter: top, fridge: top, dining: top, washer: top, sofa: left, tv: left, shelf: near || [0, b, 600, H], bed: right, wardrobe: right, desk: right };
  }
  if (cfg.fam === 'A') {
    const kr = [W - 1500, b, W, H];
    return { counter: kr, fridge: kr, washer: kr, dining: [W * .48, b, W - 1100, H], sofa: [0, b, W * .5, H], tv: [0, b, W * .5, H], shelf: near || [0, b, 700, H], desk: [0, b, W * .5, H] };
  }
  const xb = W - cfg.w.bath - P, k = [R.cut + P, 0, xb, cfg.b], dn = [0, 0, R.cut, cfg.b];
  return { counter: k, fridge: k, washer: k, dining: dn, sofa: [0, b, cfg.w.live, H], tv: [0, b, cfg.w.live, H], shelf: near || [0, b, 700, H], desk: dn };
}
function staticDepth(q, env, max) {
  let d = 0;
  for (; d < max; d += G) {
    const ok = q.d === 'down' ? env.full(q.s0, q.o + d, q.s1, q.o + d + G) : q.d === 'up' ? env.full(q.s0, q.o - d - G, q.s1, q.o - d) : q.d === 'right' ? env.full(q.o + d, q.s0, q.o + d + G, q.s1) : env.full(q.o - d - G, q.s0, q.o - d, q.s1);
    if (!ok) break;
  }
  return d;
}
function cast(q, r, d) {
  if (q.d === 'down' || q.d === 'up') {
    if (r[0] >= q.s1 - 1 || r[2] <= q.s0 + 1) return d;
    return q.d === 'down' ? (r[3] > q.o + 1 ? Math.min(d, Math.max(0, r[1] - q.o)) : d) : (r[1] < q.o - 1 ? Math.min(d, Math.max(0, q.o - r[3])) : d);
  }
  if (r[1] >= q.s1 - 1 || r[3] <= q.s0 + 1) return d;
  return q.d === 'right' ? (r[2] > q.o + 1 ? Math.min(d, Math.max(0, r[0] - q.o)) : d) : (r[0] < q.o - 1 ? Math.min(d, Math.max(0, q.o - r[2])) : d);
}
const rdist = (x, y, r) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));

function candidates(t, env, opt) {
  const out = [], pin = opt.pin && opt.pin[t], big = env.area > 14, step = big ? 100 : 50;
  const home = env.home[t], strict = t === 'fridge' || t === 'counter' || t === 'shelf' || t === 'bed' || t === 'arm' || t === 'arm2' ? 500 : 1400;
  const put = it => {
    if (home && !pin && rdist(it.cx, it.cy, home) > strict) return;
    for (const r of it.b) if (!env.full(r[0], r[1], r[2], r[3])) return;
    it.d0 = it.acc.map(n => n.alts.map(q => staticDepth(q, env, 1500)));
    if (it.acc.some((n, i) => Math.max(...it.d0[i]) < n.min)) return;
    out.push(it);
  };
  for (const v of variants(t, env)) {
    if (opt.size && opt.size[t] && !v.id.startsWith(opt.size[t])) continue;
    if (!v.only) for (const f of env.faces) {
      const hi = f.hi - v.w; if (hi < f.lo) continue;
      const seen = new Set();
      for (const from of [f.lo, hi]) for (let a = from; a >= f.lo && a <= hi; a += from === f.lo && hi !== f.lo ? step : -step) { if (seen.has(a)) { if (hi === f.lo) break; continue; } seen.add(a); put(v.fn(f, a)); if (hi === f.lo) break; }
    }
    // pieces that may stand free: tables, sofas, a wardrobe that divides a studio
    if (env.open && (v.only || v.float || v.divider || t === 'arm' || t === 'arm2')) {
      const fs = v.only ? 100 : 200;
      for (const dir of v.only && v.id[0] === 't' ? ['top', 'left'] : ['top', 'bottom', 'left', 'right']) {
        const hz = isH(dir), [p0, p1] = hz ? [env.y0, env.y1] : [env.x0, env.x1], [q0, q1] = hz ? [env.x0, env.x1] : [env.y0, env.y1], fwd = dir === 'top' || dir === 'left';
        for (let at = p0 + (fwd ? 0 : v.d); at <= p1 - (fwd ? v.d : 0); at += fs) for (let a = q0; a <= q1 - v.w; a += fs) {
          if (v.divider && !(hz ? false : true)) continue;
          put(v.fn({ dir, at, free: 1 }, a));
        }
      }
    }
  }
  if (!pin) return out;
  // dropped by hand: keep the closest valid places
  const m = out.map(c => ({ c, k: Math.hypot(c.cx - pin.x, c.cy - pin.y) + (pin.dir && pin.dir !== c.dir ? 400 : 0) - (c.vid === pin.vid ? 120 : 0) })).sort((a, b) => a.k - b.k);
  return m.slice(0, pin.n || 24).map(q => { q.c.pinK = q.k; return q.c; });
}

/* the bed comes first: a solid wall behind the head, no door at its foot, no bathroom behind the pillow */
function headWall(c, B) {
  const [x0, y0, x1, y1] = c.parts.find(p => p.k === 'bed').r, hz = isH(c.dir), at = c.at, a = hz ? x0 : y0, b = hz ? x1 : y1;
  const facade = (c.dir === 'bottom' && Math.abs(at - B.H) < 60) || (c.dir === 'top' && at < 60);
  const wet = !c.free && B.rooms.some(r => r.kind === 'bath' && r.rects.some(q => hz ? q[0] < b - 200 && q[2] > a + 200 && (Math.abs(q[3] - at) < 160 && c.dir === 'top' || Math.abs(q[1] - at) < 160 && c.dir === 'bottom') : q[1] < b - 200 && q[3] > a + 200 && (Math.abs(q[2] - at) < 160 && c.dir === 'left' || Math.abs(q[0] - at) < 160 && c.dir === 'right')));
  return { facade, wet };
}
function footDoor(c, d) { // a door straight ahead of the foot of the bed
  const [x0, y0, x1, y1] = c.parts.find(p => p.k === 'bed').r, opp = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
  if (d.wall !== opp[c.dir]) return false;
  const a = isH(c.dir) ? x0 : y0, b = isH(c.dir) ? x1 : y1; return d.a < b - 150 && d.a + d.w > a + 150;
}
function bedRule(c, env, z) { const h = headWall(c, env.B); return (h.facade ? 9 : 0) + (h.wet ? 6 : 0) + (z.d && footDoor(c, z.d) ? 12 : 0) + env.others.reduce((s, o) => s + (footDoor(c, { ...o, wall: { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[o.wall] }) ? 5 : 0), 0); }
/* the sofa: back to a wall, eyes to the loggia, seats for everyone */
function sofaRule(c, env) {
  const L = env.B.rooms.find(r => r.id === 'loggia'), [a, b] = L.full, y = L.front || env.B.H, over = c.x < b && c.x1 > a, near = y - c.cy;
  let s = 7 * Math.min(0, (c.seats || 2) - Math.min(env.people, 5));
  if (c.dir === 'bottom') s -= over && near < 2200 ? 18 : 6; else if (c.dir === 'top') s += near > 1500 ? 6 : 0; else s += near < 4200 ? 7 : 2;
  return s;
}
/* the hob looks at neither the front door nor a bathroom door */
function faces(c, x, y, far) { const d = c.dir; return d === 'top' ? y > c.y1 && y < c.y1 + far && x > c.x && x < c.x1 : d === 'bottom' ? y < c.y && y > c.y - far && x > c.x && x < c.x1 : d === 'left' ? x > c.x1 && x < c.x1 + far && y > c.y && y < c.y1 : x < c.x && x > c.x - far && y > c.y && y < c.y1; }
const thickAt = (B, dir, at, a, b) => { // is the wall behind this face 200 mm or more?
  const m = (a + b) / 2, [x, y] = dir === 'top' ? [m, at - 150] : dir === 'bottom' ? [m, at + 150] : dir === 'left' ? [at - 150, m] : [at + 150, m];
  return x < 0 || y < 0 || x > B.W || y > B.H || B.walls.some(q => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
};
function cookRule(c, env) { let s = 0; if (!c.free && !thickAt(env.B, c.dir, c.at, c.a, c.a + c.len)) s += 22;
  const yd = env.B.rooms.find(r => r.id === 'yard'); if (yd && yd.host === 'open') { const d = yd.door; s += 7 * Math.min(5, Math.max(0, rdist(isH(d.wall) ? d.a + d.w / 2 : d.at, isH(d.wall) ? d.at : d.a + d.w / 2, [c.x, c.y, c.x1, c.y1]) - 1500) / 600); } for (const o of env.others) if (isBath(0, o.id)) { const hz = isH(o.wall); if (faces(c, hz ? o.a + o.w / 2 : o.at, hz ? o.at : o.a + o.w / 2, 3500)) s += 13; } const e = env.entry; if (e && (isH(e.wall) ? faces(c, e.a + e.w / 2, e.at, 9000) : faces(c, e.at, e.a + e.w / 2, 9000))) s += 8; return s; }

/* design rules for one position */
function scoreOne(c, env, z) {
  let s = z.compact ? -c.b.reduce((m, r) => m + (r[2] - r[0]) * (r[3] - r[1]), 0) / 9e4 : c.u || 0;
  const diag = Math.hypot(env.x1 - env.x0, env.y1 - env.y0), en = z.ent, far = Math.hypot(c.cx - en[0], c.cy - en[1]) / diag;
  const onWin = z.wins.some(w => w.wall === c.dir && !c.free && Math.abs(c.at - w.at) < 60 && c.a < w.a + w.w - 50 && c.a + c.len > w.a + 50);
  const corner = !c.free && env.faces.some(f => f.dir === c.dir && f.at === c.at && (c.a === f.lo || c.a + c.len === f.hi));
  switch (c.t) {
    case 'bed': s += 6 * far - (onWin ? 14 : 0) - bedRule(c, env, z) + (corner ? 3 : 0); if (c.both) { const d = c.sideD; if (d[0] >= 600 && d[1] >= 600) s += 9; else if (Math.max(...d) >= 600 && Math.min(...d) > 60 && Math.min(...d) < 400) s -= 7; } else if (c.sideD && Math.min(...c.sideD) > 60 && Math.min(...c.sideD) < 400) s -= 7; break;
    case 'wardrobe': if (env.kind === 'double' && c.len < 1500) s -= 9;
      s += (corner ? 5 : 0) - (c.free ? 4 : 0) - 2 * far; break;
    case 'counter': s -= cookRule(c, env);
      s += (corner ? 5 : 0) - (bigOf(env.cfg) && env.id === 'open' ? 0 : 5) * Math.min(1.6, Math.min(...env.bath.map(q => rdist(c.cx, c.cy, q))) / 1000) + (onWin ? 2 : 0); break;
    case 'fridge': s += corner ? 4 : 0; break;
    case 'sofa': s += (corner ? 3 : 0) - (c.free ? 5 : 0) - 3 * (1 - far) + sofaRule(c, env); break;
    case 'dining': s += c.vid[0] === 't' ? (env.id === 'open' ? 12 : 4) + (env.full(c.x - 350, c.y - 350, c.x1 + 350, c.y1 + 350) ? 9 : 0) : c.free ? -1 : 3; for (const o of env.others) if (isBath(0, o.id) && Math.hypot(o.a + o.w / 2 - c.cx, o.at - c.cy) < 1700) s -= 6; break;
    case 'arm': case 'arm2': s += c.free ? 2 : 0; break;
    case 'shelf': s += (corner ? 3 : 0) + 8 * (1 - far); break;
    case 'desk': case 'desk2': s += (onWin ? 7 : 0) + (corner ? 2 : 0); break;
    case 'washer': s += (corner ? 3 : 0) - 6 * Math.min(1.6, Math.min(...env.bath.map(q => rdist(c.cx, c.cy, q))) / 1000); break;
    case 'wardrobe2': case 'rack': case 'rack2': case 'books': s += (corner ? 4 : 0) - (onWin ? 6 : 0); break;
    case 'altar': s += (corner ? 0 : 1) - (onWin ? 8 : 0) + 5 * far; break;
    default: s += corner ? 3 : 0;
  }
  if (env.id === 'open' && env.entry && c.t !== 'shelf') { const e = env.entry, z2 = isH(e.wall) ? [e.a - 100, 0, e.a + e.w + 100, 1700] : e.wall === 'left' ? [e.at, e.a - 100, e.at + 1700, e.a + e.w + 100] : [e.at - 1700, e.a - 100, e.at, e.a + e.w + 100]; if (c.b.some(r => hit(r, z2))) s -= 10; }   // arrive in free space
  if (env.strip) for (const r of c.b) if (hit(r, env.strip)) { s -= 16; break; }
  const h = env.home[c.t]; if (h) s -= 9 * Math.min(4, rdist(c.cx, c.cy, h) / 700);
  const p = z.prev && z.prev[c.t];
  if (p) s += z.stick * ((p.dir === c.dir ? 9 : 0) + (p.vid === c.vid ? 3 : 0) - 9 * Math.min(2, Math.hypot((c.cx - env.x0) / (env.x1 - env.x0) - p.u, (c.cy - env.y0) / (env.y1 - env.y0) - p.v) * 3));
  if (c.pinK != null) s -= c.pinK / 25;
  return s;
}
/* rules between two pieces */
function pair(a, b) {
  const f = (t1, t2) => a.t === t1 && b.t === t2 ? [a, b] : a.t === t2 && b.t === t1 ? [b, a] : null;
  const gap = (p, q) => Math.hypot(Math.max(p.x - q.x1, q.x - p.x1, 0), Math.max(p.y - q.y1, q.y - p.y1, 0));
  let r, s = 0;
  const opp = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
  if ((r = f('sofa', 'tv')) || ((r = f('bed', 'tv')) && r[0].seen !== 0)) { const [v, tv] = r, hz = isH(v.dir), off = Math.abs(hz ? v.cx - tv.cx : v.cy - tv.cy), dist = Math.abs(v.at - tv.at); s += tv.dir === opp[v.dir] && off < 700 && dist > 2200 && dist < 7000 ? 16 - off / 100 - Math.max(0, dist - 5400) / 180 : -14; }
  if ((r = f('counter', 'fridge'))) { const g = gap(...r); s += 8 - Math.min(20, g / 130); if (r[0].dir === r[1].dir && r[0].at === r[1].at && g < 10) s += 5; }
  if ((r = f('counter', 'dining'))) s += 6 - Math.min(14, gap(...r) / 250);
  if ((r = f('sofa', 'dining'))) { const [v, d] = r; if (v.free && d.free && d.dir === opp[v.dir] && Math.abs(v.at - d.at) < 10) s += 7; }
  if ((r = f('counter', 'washer'))) s += 4 - Math.min(10, gap(...r) / 200);
  if ((r = f('counter', 'bed'))) s -= gap(...r) < 1200 ? 8 : 0;
  if ((r = f('bed', 'wardrobe'))) s += r[1].free ? 2 : 0;
  if ((r = f('bed', 'desk')) || (r = f('wardrobe', 'desk'))) s += gap(...r) < 10 ? 2 : 0;
  if ((r = f('sofa', 'arm') || f('sofa', 'arm2'))) { const g = gap(...r), [v, m] = r; s += (g < 1500 ? 10 : 4 - g / 250) + (m.dir !== v.dir && !(hit(v.b[0], m.b[0])) ? 4 : -6); }
  if ((r = f('wardrobe', 'wardrobe2'))) s += r[0].dir === r[1].dir && r[0].at === r[1].at ? (gap(...r) < 10 ? 6 : -2) : r[0].dir === opp[r[1].dir] ? 6 : 1;
  if ((r = f('arm', 'arm2'))) s += r[0].dir === r[1].dir && gap(...r) < 700 ? 8 : 0;
  if ((r = f('dining', 'arm'))) s -= gap(...r) < 700 ? 6 : 0;
  if ((r = f('desk', 'desk2'))) s += r[0].dir === r[1].dir && r[0].at === r[1].at && gap(...r) < 10 ? 5 : 0;
  // awkward slots nobody can clean or use
  if (!a.free && !b.free && a.dir === b.dir && a.at === b.at) { const g = Math.max(a.a - b.a - b.len, b.a - a.a - a.len); if (g > 10 && g < 350) s -= 4; else if (g === 0) s += 2; }
  return s;
}

/* walking: free squares of `size`, flooded from the door */
function walk(list, env, z, main, pass) {
  const { nx, ny, inn, x0, y0 } = env, occ = new Uint8Array(nx * ny);
  for (const f of list) for (const r of f.b) { const i0 = Math.max(0, Math.floor((r[0] - x0) / G + .01)), i1 = Math.min(nx, Math.ceil((r[2] - x0) / G - .01)); for (let j = Math.max(0, Math.floor((r[1] - y0) / G + .01)); j < Math.min(ny, Math.ceil((r[3] - y0) / G - .01)); j++) occ.fill(1, j * nx + i0, j * nx + i1); }
  const dp = new Uint8Array(nx * ny); let big = 0, bi = 0, bj = 0;
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (!inn[k] || occ[k]) continue; const v = i === nx - 1 || j === ny - 1 ? 1 : 1 + Math.min(dp[k + 1], dp[k + nx], dp[k + nx + 1]); dp[k] = v; if (v > big) { big = v; bi = i; bj = j; } }
  const flood = (n, from) => {
    const par = new Int32Array(nx * ny).fill(-1), q = [];
    const i0 = clamp(Math.round((from[0] - x0) / G), 0, nx - n), j0 = clamp(Math.round((from[1] - y0) / G), 0, ny - n);
    const w = Math.max(1, Math.round((from[2] - from[0]) / G)), h = Math.max(1, Math.round((from[3] - from[1]) / G));
    for (let j = Math.max(0, j0 - 1); j <= Math.min(ny - n, j0 + Math.max(0, h - n) + 1); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(nx - n, i0 + Math.max(0, w - n) + 1); i++) { const k = j * nx + i; if (dp[k] >= n && par[k] < 0) { par[k] = k; q.push(k); } }
    for (let h2 = 0; h2 < q.length; h2++) { const k = q[h2], i = k % nx; for (const m of [i + 1 < nx ? k + 1 : -1, i ? k - 1 : -1, k + nx < nx * ny ? k + nx : -1, k - nx]) if (m >= 0 && par[m] < 0 && dp[m] >= n) { par[m] = k; q.push(m); } }
    return par;
  };
  const nm = Math.round((env.open ? main : pass) / G), np = Math.round(pass / G), P1 = flood(np, z.start), P0 = env.open ? flood(nm, z.start) : P1;
  const touch = (par, n, r, slack) => { // a reached square that stands in rectangle r
    const i0 = Math.max(0, Math.floor((r[0] - x0) / G) - n + slack), i1 = Math.min(nx - 1, Math.ceil((r[2] - x0) / G) - slack), j0 = Math.max(0, Math.floor((r[1] - y0) / G) - n + slack), j1 = Math.min(ny - 1, Math.ceil((r[3] - y0) / G) - slack);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (par[j * nx + i] >= 0) return j * nx + i;
    return -1;
  };
  const zone = (q, d) => q.d === 'down' ? [q.s0, q.o, q.s1, q.o + d] : q.d === 'up' ? [q.s0, q.o - d, q.s1, q.o] : q.d === 'right' ? [q.o, q.s0, q.o + d, q.s1] : [q.o - d, q.s0, q.o, q.s1];
  return { dp, P0, P1, nm, np, clear: big * G, clearAt: [x0 + (bi + big / 2) * G, y0 + (bj + big / 2) * G], touch, zone,
    reach: f => f.acc.every(n => n.k === 'chairs' ? true : n.alts.some((q, i) => touch(P1, np, zone(q, 400), 4) >= 0)) && (f.t !== 'dining' || f.acc.some(n => n.alts.some(q => touch(P1, np, zone(q, 500), 4) >= 0))),
    door: r => touch(P0, nm, r, 8) };
}
/* the door and window options of a room: [{keep, ent, start, wins, set}] */
function openings(env, opt) {
  const { R, cfg } = env, list = [];
  const wat = w => ({ ...w, at: w.at != null ? w.at : w.wall === 'top' ? 0 : w.wall === 'bottom' ? env.B.H : w.wall === 'left' ? 0 : env.B.W });
  const mk = (d, wins, bonus, set) => {
    const inside = doorZone(d, 'in', true), keep = [inside, ...env.others.map(o => doorZone(o, 'out', false))];
    const ent = d.wall === 'bottom' ? [d.a + d.w / 2, d.at] : d.wall === 'top' ? [d.a + d.w / 2, d.at] : [d.at, d.a + d.w / 2];
    list.push({ d, keep, ent, start: d.wall === 'bottom' ? [d.a, d.at - 600, d.a + d.w, d.at] : d.wall === 'top' ? [d.a, d.at, d.a + d.w, d.at + 600] : d.wall === 'right' ? [d.at - 600, d.a, d.at, d.a + d.w] : [d.at, d.a, d.at + 600, d.a + d.w], wins: wins.map(wat), bonus, set, prev: opt.prev, stick: opt.stick == null ? 1 : opt.stick, compact: !!opt.compact });
  };
  if (env.open) { mk(env.entry, env.wins, 0, null); return list; }
  const id = R.id, d0 = R.door, w0 = R.wins[0], dp = cfg.doorPos && cfg.doorPos[id], wp = cfg.winPos && cfg.winPos[id];
  const dl = R.fixedDoor ? [cfg.doorPos && cfg.doorPos[R.id] != null ? cfg.doorPos[R.id] : 0] : [1, 0, .5], def = R.fixedDoor ? 0 : 1, span = d0.hi - d0.lo - d0.w;
  const mode = opt.door || 'auto', wq = w0 ? [0, .5, 1] : [0], rw = R.rects[0], lo = rw[0] + 100, L = rw[2] - rw[0] - 200;
  for (const sw of R.opening ? ['open'] : mode === 'swing' ? ['in'] : mode === 'slide' ? ['slide'] : ['in', 'slide']) for (const p of dl) for (const q of wq) {
    const d = { ...d0, a: d0.lo + snap(p * span), swing: sw }, wins = w0 ? [{ ...w0, a: lo + snap(q * (L - w0.w)) }] : [];
    const had = opt.prev && dp != null;
    mk(d, wins, (sw === 'slide' && mode === 'auto' ? -9 : 0) - (p === def ? 0 : R.opening ? 9 : 2) - (had && Math.abs(dp - p) > .1 ? 8 * (opt.stick == null ? 1 : opt.stick) : 0) - (had && Math.abs((wp || 0) - q) > .1 ? 2 : 0), { door: p, win: q, swing: sw });
  }
  return list;
}

function solve(cfg, id, types, opt = {}) {
  const B = build(cfg), env = envOf(cfg, B, id, types, opt.level), Z = openings(env, opt), beam = opt.beam || 120;
  const order = ORDER.filter(t => types.includes(t)).sort((a, b) => (opt.pin && opt.pin[b] ? 1 : 0) - (opt.pin && opt.pin[a] ? 1 : 0)), base = {};
  for (const t of order) {
    base[t] = candidates(t, env, opt);
    if (t === 'bed') for (const c of base[t]) c.sideD = c.sides.map((_, i) => c.d0[0][i]);
    if (!base[t].length) return [];
  }
  Z.forEach((z, zi) => {
    z.c = {};
    for (const t of order) {
      const L = [], tall = !ITEMS[t].low && t !== 'bed' && t !== 'sofa' && t !== 'dining';
      for (const c of base[t]) {
        if (c.b.some(r => z.keep.some(k => hit(r, k)))) continue;
        if (tall && z.wins.some(w => w.wall === c.dir && Math.abs(c.at - w.at) < 60 && c.a < w.a + w.w - 20 && c.a + c.len > w.a + 20)) continue;
        if (tall && z.wins.some(w => isH(w.wall) !== isH(c.dir) && (isH(w.wall) ? (w.wall === 'top' ? c.y < w.at + 60 : c.y1 > w.at - 60) && c.x < w.a + w.w - 20 && c.x1 > w.a + 20 : false))) continue;
        const k = Object.assign({}, c); k.s = scoreOne(k, env, z); L.push(k);
      }
      L.sort((a, b) => b.s - a.s); z.c[t] = L.slice(0, 700);
    }
  });
  let nodes = Z.map((z, i) => ({ l: [], dep: [], s: z.bonus, z: i, sig: '' + i }));
  for (const t of order) {
    const next = [];
    for (const nd of nodes) {
      let kept = 0; const per = {};
      for (const c of Z[nd.z].c[t]) {
        const key = c.dir + c.vid + (c.free ? 'f' : c.at); if ((per[key] || 0) >= (opt.per || 3)) continue;
        const r = tryAdd(nd, c); if (!r) continue;
        per[key] = (per[key] || 0) + 1;
        let s = nd.s + c.s, lost = false; const seat = nd.l.some(f => f.t === 'sofa') ? 'sofa' : 'bed';
        for (const f of nd.l) { const v = pair(f, c); if (t === 'tv' && f.t === seat && v < 0) lost = true; s += v; }
        if (lost) { per[key]--; continue; }      // a TV must be seen from the sofa or the bed
        next.push({ l: r.l, dep: r.dep, s, z: nd.z, sig: nd.sig + c.dir[0] + (c.free ? 'f' : '') });
        if (++kept > (opt.kept || 26)) break;
      }
    }
    next.sort((a, b) => b.s - a.s);
    nodes = []; const cap = {}, lim = Math.max(3, Math.round(beam / 14)); let bad = 0;
    for (const nd of next) {
      if ((cap[nd.sig] || 0) >= lim) continue;
      const z = Z[nd.z]; nd.w = walk(nd.l, env, z, env.lv.main, env.lv.pass);
      if (!nd.l.every(nd.w.reach) || !env.others.every(o => nd.w.door(doorZone(o, 'out', false)) >= 0)) { if (++bad > beam * 5) break; continue; }
      cap[nd.sig] = (cap[nd.sig] || 0) + 1; nodes.push(nd); if (nodes.length >= beam) break;
    }
    if (!nodes.length) return [];
  }
  const res = nodes.map(nd => {
    let s = nd.s;
    nd.l.forEach((f, i) => f.acc.forEach((n, j) => { const d = Math.max(...nd.dep[i][j]); s += 9 * clamp((d - n.min) / (n.good - n.min), 0, 1) / f.acc.length; }));
    nd.l.forEach((f, i) => { if (f.both) { const d = nd.dep[i][0]; if (Math.min(...d) < 600 && Math.min(...f.sideD) >= 600) s -= 9; } });
    s += 14 * clamp((nd.w.clear - 700) / 1100, 0, 1);
    return { items: nd.l.map(strip), set: Z[nd.z].set, score: s, clear: nd.w.clear, clearAt: nd.w.clearAt, sig: nd.l.map(f => f.t[0] + f.dir[0] + (f.free ? 'f' : Math.round(f.at / 500))).join('') };
  }).sort((a, b) => b.score - a.score);
  const out = [], seen = new Set();
  for (const r of res) { if (seen.has(r.sig)) continue; seen.add(r.sig); out.push(r); if (out.length >= (opt.alts || 1)) break; }
  return out;
}
const strip = f => ({ t: f.t, vid: f.vid, dir: f.dir, at: f.at, a: f.a, len: f.len, dep: f.dep, free: f.free, parts: f.parts, b: f.b, acc: f.acc, x: f.x, y: f.y, x1: f.x1, y1: f.y1, cx: f.cx, cy: f.cy, bw: f.bw, seats: f.seats });
function tryAdd(nd, c) {
  const l = nd.l, n = l.length;
  for (let i = 0; i < n; i++) for (const p of l[i].b) for (const q of c.b) if (hit(p, q)) return null;
  const own = [];
  for (let k = 0; k < c.acc.length; k++) { const A = c.acc[k], row = []; let ok = false; for (let m = 0; m < A.alts.length; m++) { let d = c.d0[k][m]; for (let i = 0; i < n && d >= A.min; i++) for (const r of l[i].b) d = cast(A.alts[m], r, d); row.push(d); if (d >= A.min) ok = true; } if (!ok) return null; own.push(row); }
  const dep = [];
  for (let i = 0; i < n; i++) { const f = l[i], rows = []; for (let k = 0; k < f.acc.length; k++) { const A = f.acc[k], row = nd.dep[i][k].slice(); let ok = false; for (let m = 0; m < row.length; m++) { for (const r of c.b) row[m] = cast(A.alts[m], r, row[m]); if (row[m] >= A.min) ok = true; } if (!ok) return null; rows.push(row); } dep.push(rows); }
  dep.push(own); return { l: [...l, c], dep };
}

/* bathroom: the engine of the bathroom planner, moved into the unit */
function bath(cfg, id, wanted, opt) {
  const E = root.BathEngine, B = build(cfg), R = B.rooms.find(r => r.id === id), q = R.rects[0], W = q[2] - q[0], H = q[3] - q[1], d = R.door, hz = isH(d.wall), L = hz ? W : H, base = hz ? q[0] : q[1];
  const mode = opt.door || 'auto', plans = [];
  let last = null;
  for (const sw of mode === 'swing' ? ['in'] : mode === 'slide' ? ['slide'] : ['in', 'slide']) {
    const pos = (d.a - base + d.w / 2) / L;
    const r = E.OPS.program(wanted, { W, H, level: opt.level || 'min', door: { wall: d.wall, pos: R.fixedDoor || opt.prev ? pos : 400 / L, width: 700, swing: sw === 'in' ? 'in' : 'out', auto: !R.fixedDoor }, win: null }, { prev: opt.prev || null, stick: .5, beam: opt.beam || 120, strong: 500, alts: opt.alts || 1, pin: {}, sizes: {} });
    const res = { dropped: r.dropped, plans: r.plans.map(p => { const span = d.hi - d.lo - d.w, a = p.door.pos * L - 350 - (d.lo - base); return { items: p.fixtures, set: { door: R.fixedDoor ? (span > 0 ? (d.a - d.lo) / span : 0) : clamp(span ? snap(a) / span : 0, 0, 1), swing: sw }, score: p.score, clear: p.clear }; }) };
    if (!res.dropped.length) return res;
    if (!last || res.dropped.length < last.dropped.length) last = res;
  }
  return last;
}
/* keep every wanted piece that still has its use space, most needed first */
function arrange(cfg, id, wanted, opt = {}) {
  if (isBath(cfg, id)) return bath(cfg, id, wanted, opt);
  if (['foyer', 'loggia', 'yard', 'mlog'].includes(id)) return { plans: [{ items: [], set: null, score: 0, clear: 0 }], dropped: [] };
  // a tight room: find places with the smallest sizes, then enlarge the pieces where they stand; last, a wider search
  const bx = (R => [Math.min(...R.rects.map(q => q[0])), Math.min(...R.rects.map(q => q[1])), Math.max(...R.rects.map(q => q[2])), Math.max(...R.rects.map(q => q[3]))])(build(cfg).rooms.find(k => k.id === id));
  const seedOf = p => Object.fromEntries(p.items.map(f => [f.t, { dir: f.dir, vid: '', u: (f.cx - bx[0]) / (bx[2] - bx[0]), v: (f.cy - bx[1]) / (bx[3] - bx[1]) }]));
  const run = t => {
    let r = solve(cfg, id, t, opt); if (r.length) return r;
    if (opt.strong) { r = solve(cfg, id, t, { ...opt, beam: opt.strong, per: 8, kept: 60 }); if (r.length) return r; }   // look wider before taking smaller pieces
    r = solve(cfg, id, t, { ...opt, compact: 1 }); if (!r.length && opt.strong) r = solve(cfg, id, t, { ...opt, compact: 1, beam: opt.strong, per: 8, kept: 50 });
    if (!r.length) return r;
    const big = solve(cfg, id, t, { ...opt, prev: seedOf(r[0]), stick: 1.2 }); return big.length ? big : r;
  };
  let r = run(wanted);
  if (r.length) return { plans: r, dropped: [] };
  let kept = [], best = null; const dropped = [];
  for (const t of [...wanted].sort((a, b) => (opt.pin && opt.pin[b] ? 1 : 0) - (opt.pin && opt.pin[a] ? 1 : 0) || ITEMS[b].prio - ITEMS[a].prio)) { r = run([...kept, t]); if (r.length) { kept.push(t); best = r; } else dropped.push(t); }
  for (const t of [...dropped]) { r = run([...kept, t]); if (r.length) { kept.push(t); best = r; dropped.splice(dropped.indexOf(t), 1); } }
  return { plans: best || [{ items: [], set: openings(envOf(cfg, build(cfg), id, [], 'min'), opt)[0].set, score: 0, clear: 0 }], dropped };
}
const isBath = (cfg, id) => /^s?bath\d?$/.test(id);
/* which size of the plan a room side belongs to */
const HW = { r3: 'left', r1: 'left', bath3: 'left', bath: 'bath', r0: 'right', r2: 'right', bath2: 'right', wic: 'wic', r4: 'r4', r6: 'r6', open: 'live' }, HD = { r3: 'b', r0: 'b', bath: 'c', bath2: 'c', bath3: 'c', wic: 'c', r1: 'd', r2: 'd', r4: 'd', open: 'd', r6: 'nd' };
const wKey = (cfg, id) => cfg.fam === 'H' ? HW[id] || null : cfg.fam === 'S' ? (id === 'bath' ? 'bath' : 'main') : id === 'open' ? (cfg.w.live ? 'live' : null) : id === 'foyer' ? null : cfg.tops && (id === 'wic' || id === 'bath2') ? (cfg.fam === 'K' ? (id === 'wic' ? 'wic' : 'bath') : 'bath2') : id;
const dKey = (cfg, id) => cfg.fam === 'H' ? (cfg.nook === id ? 'nd' : HD[id]) : cfg.fam === 'T' && (id === 'sub' || id === 'sbath') ? 'd' : id === 'wic' && (cfg.fam === 'C' || cfg.fam === 'T') ? 'wd' : cfg.tops ? (cfg.tops.includes(id) ? 'b' : id === 'foyer' ? 'c' : 'd') : id === 'bath' ? 'b' : id === 'open' ? (cfg.fam === 'B' ? 'd' : 'o') : cfg.fam === 'A' ? 'b' : 'd';
/* the job a small room can do: by size, first the best */
const USES = ['study', 'office', 'store', 'closet', 'altar'];
function usesFor(a) { return a >= 5.5 ? ['office', 'study', 'closet'] : a >= 4.2 ? ['study', 'closet', 'store'] : ['store', 'closet', 'study']; }
/* rooms under 9 m²: keep the largest as the bedroom, give the others another job, then move the inner walls (same outline) until that bedroom reaches 9 m² */
function smart(cfg) {
  const c = JSON.parse(JSON.stringify(cfg)), B = build(c), low = B.rooms.filter(r => (r.kind === 'single' || r.kind === 'double') && areaOf(r) < 8.995).sort((a, b) => areaOf(b) - areaOf(a));
  if (!low.length) return null;
  const rest = B.rooms.some(r => (r.kind === 'single' || r.kind === 'double') && areaOf(r) >= 8.995 || r.id === 'sub'), keep = rest ? null : low.shift(), done = [];
  c.use = c.use || {};
  for (const r of low) { const u = usesFor(areaOf(r)).find(k => !done.includes(k)) || 'store'; done.push(u); c.use[r.id] = u; }
  if (!keep) return c;
  const at = z => areaOf(build(z).rooms.find(r => r.id === keep.id)), row = c.tops && c.tops.includes(keep.id) ? c.tops : rowOf(c), dk = dKey(c, keep.id), other = c.tops ? (dk === 'b' ? 'd' : 'b') : c.fam === 'A' ? 'o' : 'b', ol = other === 'o' ? 2300 : other === 'b' ? 1600 : 2100;
  let best = null;
  for (let dv = 0; dv <= 1000 && !best; dv += 50) {
    const z = JSON.parse(JSON.stringify(c)); z[dk] += dv; z[other] -= dv; if (z[other] < ol) break;
    for (let k = 0; k < 40 && at(z) < 8.995; k++) { const give = row.filter(i => c.use[i] && z.w[i] > 1800).sort((p, q) => z.w[q] - z.w[p])[0] || (c.fam === 'B' && z.w.live > 2500 ? 'live' : null); if (!give) break; z.w[give] -= 50; z.w[keep.id] += 50; }
    if (at(z) >= 8.995) best = z;
  }
  return best ? fix(best) : c;
}
/* two bedrooms side by side can become one, and split again */
const pairsOf = cfg => { if (cfg.fam === 'H') return gone(cfg, 'r4') ? [] : [cfg.nook === 'r4' ? ['r4', 'r0'] : ['r4', 'r2']]; const L = cfg.tops ? cfg.bots : cfg.fam === 'S' ? [] : rowOf(cfg), out = []; for (let i = 1; i < L.length; i++) if (L[i - 1][0] === 'r' && L[i][0] === 'r') out.push([L[i - 1], L[i]]); return out; };
function merge(cfg, a, b) {
  const c = JSON.parse(JSON.stringify(cfg)), last = c.fam === 'H' || (c.tops ? c.bots[c.bots.length - 1] : rowOf(c)[rowOf(c).length - 1]) === b, keep = last ? b : a, off = last ? a : b;
  (c.was = c.was || []).push({ keep, off, w: { ...cfg.w }, beds: [...cfg.beds], bots: cfg.bots && [...cfg.bots], row: cfg.row || null, gone: cfg.gone || null, use: { ...cfg.use } });
  if (c.fam !== 'H') c.w[keep] = c.w[a] + P + c.w[b];
  c.beds[+keep[1]] = 'double'; c.gone = [...(c.gone || []), off]; if (c.use) { delete c.use[keep]; delete c.use[off]; }
  if (c.tops) c.bots = c.bots.filter(k => k !== off); else if (c.fam !== 'H') c.row = rowOf(c).filter(k => k !== off);
  for (const k of ['doorPos', 'winPos', 'doorSwing']) if (c[k]) { delete c[k][keep]; delete c[k].wic; }
  return c;
}
function split(cfg) { const c = JSON.parse(JSON.stringify(cfg)), z = c.was && c.was.pop(); if (!z) return cfg; const w = z.w; for (const k in c.w) if (k !== z.keep && k !== z.off) w[k] = c.w[k]; Object.assign(c, { w, beds: z.beds, use: z.use }); if (z.bots) c.bots = z.bots; if (z.row) c.row = z.row; else delete c.row; if (z.gone) c.gone = z.gone; else delete c.gone; for (const k of ['doorPos', 'winPos', 'doorSwing']) if (c[k]) { delete c[k][z.keep]; delete c[k][z.off]; delete c[k].wic; } return fix(c); }
/* change one size of a room: 'w' or 'd' */
function sized(cfg, id, key, v) {
  const c = JSON.parse(JSON.stringify(cfg));
  if (key === 'w') { const k = wKey(cfg, id); if (k) c.w[k] = v; } else c[dKey(cfg, id)] = v;
  return fix(c);
}
/* rows above and below the corridor share one length: keep the kitchen side wide enough */
function fix(c) {
  const w = c.w;
  if (c.fam === 'H') { c.c = Math.max(c.c, 1800); c.b = Math.max(c.b, 2700); c.d = Math.max(c.d, 2700); w.left = Math.max(w.left, w.bath + 2000, 2700); w.right = Math.max(w.right, w.wic + 2200); w.live = Math.max(w.live, 3600); if (c.nd) { c.b = Math.max(c.b, 3400); c.nd = clamp(c.nd, 1800, c.b - 1500); } return c; }
  if (c.fam === 'B') { const W = w.live + rowOf(c).reduce((s, k) => s + w[k] + P, 0), last = rowOf(c)[rowOf(c).length - 1]; w.bath = Math.max(1800, Math.min(w.bath, W - 4500)); if (w[last] < 2000) w[last] = 2000; }
  if (c.tops) {
    const top = c.tops.reduce((s, k) => s + w[k] + P, 0) + (c.fam === 'K' ? 0 : 2 * P), bot = c.bots.reduce((s, k) => s + w[k] + P, 0), least = c.fam === 'K' ? 4200 : 3400, last = c.bots[c.bots.length - 1];
    if (c.fam === 'C' || c.fam === 'T') { w.live = Math.max(w.live, c.fam === 'T' ? 2600 : 2900); const need = c.fam === 'T' ? 4000 : 3400; if (w.live + bot - top < need) w.live = snap(need + top - bot); c.d = Math.max(c.d, c.fam === 'T' ? 3300 : 2100); }
    else if (w.live + bot - top < least) w.live = snap(least + top - bot);
    c.c = Math.max(c.c, c.fam === 'K' ? 1100 : 1000);
    if (c.fam === 'C' || c.fam === 'T') { c.b = Math.max(c.b, 2500); c.wd = clamp(c.wd || 1000, 900, c.b - P - 1500); }
    if (c.fam === 'K') c.d = Math.max(c.d, 2900);
    if (c.fam === 'K') w.r0 = Math.max(w.r0, 2500);   // its door stands past the shared foyer
    if (c.fam === 'C' || c.fam === 'T') w[last] = Math.max(w[last], 2600);
  }
  return c;
}
function sizeOf(cfg, id, key) { if (key === 'w') { const k = wKey(cfg, id); return k ? cfg.w[k] : null; } return cfg[dKey(cfg, id)]; }
function limitOf(cfg, id, key) {
  if (cfg.fam === 'H') { const k = key === 'w' ? wKey(cfg, id) : dKey(cfg, id); return { left: [Math.max(2700, cfg.w.bath + 2000), 5500], right: [cfg.w.wic + 2200, 6500], kit: [2200, 3600], bath: LIM.bath, wic: [1500, 3000], r4: [1800, 4600], r6: [1800, 3500], live: [3600, 8000], b: [2700, 5200], d: [2700, 5200], c: [1800, 2800], nd: [1800, 3200] }[k]; }
  if (cfg.fam === 'T' && key === 'w' && id === 'sub') return [3000, 4600];
  if (key === 'w' && id === 'wic') return cfg.fam === 'K' ? [1350, 2600] : [1900, 3000];
  if (key === 'w' && id === 'open' && cfg.fam === 'K') return [1700, 4000];
  if (key === 'w' && id === 'open' && (cfg.fam === 'C' || cfg.fam === 'T')) return [cfg.fam === 'T' ? 2600 : 2900, 8000];
  if (key === 'w') return isBath(cfg, id) ? (id === 'bath2' ? [1900, 3000] : LIM.bath) : id === 'open' ? (cfg.fam === 'S' ? LIM.main : cfg.tops ? [2200, 8000] : LIM.live) : id === 'sub' ? [4600, 7500] : id === 'r0' && cfg.fam === 'K' ? [2500, LIM.bed[1]] : LIM.bed;
  const k = dKey(cfg, id); if (k === 'wd') return [900, Math.max(900, cfg.b - P - 1500)]; if (k === 'd' && cfg.fam === 'K') return [2900, LIM.d[1]]; if (k === 'd' && cfg.fam === 'T') return [3300, LIM.d[1]]; if (k === 'b' && (cfg.fam === 'C' || cfg.fam === 'T')) return [2500, LIM.b[1]]; return k === 'b' ? (cfg.fam === 'A' ? [2000, LIM.b[1]] : cfg.tops ? [2100, LIM.b[1]] : LIM.b) : LIM[k];
}
function fits(cfg, id, types, opt) { return isBath(cfg, id) ? !bath(cfg, id, types, opt).dropped.length : solve(cfg, id, types, opt).length > 0 || solve(cfg, id, types, { ...opt, compact: 1 }).length > 0; }
function grow(cfg, id, types, opt, key) {
  const v0 = sizeOf(cfg, id, key), L = limitOf(cfg, id, key); if (v0 == null) return null;
  for (const d of [100, 200, 300, 400, 600, 800, 1000, 1300]) { const v = v0 + d; if (v > L[1]) return null; if (fits(sized(cfg, id, key, v), id, types, { ...opt, beam: 80 })) return v; }
  return null;
}
/* how much narrower the room could be with the same furniture */
function shrink(cfg, id, types, opt, key) {
  const v0 = sizeOf(cfg, id, key), L = limitOf(cfg, id, key); let ok = v0; if (v0 == null) return null;
  for (let v = v0 - 100; v >= Math.max(L[0], v0 - 1500); v -= 100) { if (!fits(sized(cfg, id, key, v), id, types, { ...opt, beam: 80 })) break; ok = v; }
  return ok;
}
/* routes from the front door to every room door and to the kitchen; circulation share of the floor */
function routes(cfg, items, level) {
  const B = build(cfg), env = envOf(cfg, B, 'open', [], level), z = openings(env, {})[0], w = walk(items, env, z, env.lv.main, env.lv.pass), { nx, x0, y0 } = env, used = new Uint8Array(nx * env.ny), out = [];
  const ctr = (k, n) => [x0 + (k % nx + n / 2) * G, y0 + (((k / nx) | 0) + n / 2) * G];
  const line = (k, par, n) => { const p = [k]; while (par[k] !== k) p.push(k = par[k]); p.reverse();
    for (const c of p) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) used[c + j * nx + i] = 1;
    const free = (a, b) => { const ax = a % nx, ay = (a / nx) | 0, bx = b % nx, by = (b / nx) | 0, m = Math.max(Math.abs(ax - bx), Math.abs(ay - by)) * 2 || 1; for (let t = 0; t <= m; t++) { const i = Math.round(ax + (bx - ax) * t / m), j = Math.round(ay + (by - ay) * t / m); if (w.dp[j * nx + i] < n) return false; } return true; };
    const s = [p[0]]; let i = 0; while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !free(p[i], p[j])) j--; s.push(p[j]); i = j; } return s.map(c => ctr(c, n)); };
  // from the front door; in a dual-key unit the way leads through the shared foyer
  const e = env.entry, fd = B.front, c0 = fd.a + fd.w / 2, out0 = fd.wall === 'top' ? [c0, -EXT - 250] : fd.wall === 'right' ? [B.W + EXT + 250, c0] : [-EXT - 250, c0], ce = e.a + e.w / 2, in0 = e.wall === 'top' ? [ce, e.at + 250] : e.wall === 'right' ? [e.at - 250, ce] : [e.at + 250, ce];
  const lead = fd === e ? [out0, in0] : fd.wall === 'top' ? [out0, [c0, ce], in0] : [out0, in0]; let miss = 0;
  const sub = B.rooms.find(r => r.id === 'sub'); if (sub) { const c = sub.door.a + sub.door.w / 2; out.push({ to: 'sub', pts: sub.door.wall === 'right' ? [out0, [c0, c], [sub.door.at - 400, c]] : [out0, [c, c0], [c, sub.door.at - 400]] }); }
  for (const o of env.others) { const r = doorZone(o, 'out', false), k = w.door(r); if (k < 0) { miss++; continue; } const c = o.wall === 'left' || o.wall === 'right' ? [o.at, o.a + o.w / 2] : [o.a + o.w / 2, o.at + (o.wall === 'top' ? 0 : P)], end = o.wall === 'left' ? [o.at + 250, c[1]] : o.wall === 'right' ? [o.at - 250, c[1]] : [c[0], c[1] + (o.wall === 'top' ? 300 : -400)]; out.push({ to: o.id, pts: [...lead, ...line(k, w.P0, w.nm).slice(1), o.wall === 'left' ? [o.at - 300, c[1]] : o.wall === 'right' ? [o.at + 400, c[1]] : [c[0], c[1] + (o.wall === 'top' ? -400 : 300)], end] }); }
  const ck = items.find(f => f.t === 'counter');
  if (ck) { const k = w.touch(w.P1, w.np, w.zone(ck.acc[0].alts[0], 500), 4); if (k >= 0) out.push({ to: 'counter', pts: [...lead, ...line(k, w.P1, w.np).slice(1)] }); }
  let n = 0; for (const v of used) n += v;
  return { routes: out, circ: n * G * G / 1e6, clear: w.clear, clearAt: w.clearAt, miss };
}
/* measured use space of every piece in a room */
function measure(cfg, id, items) {
  const env = envOf(cfg, build(cfg), id, [], 'min');
  return items.map(f => f.acc.map(n => { let b = 0, bi = 0; n.alts.forEach((q, i) => { let d = staticDepth(q, env, 2500); for (const g of items) if (g !== f) for (const r of g.b) d = cast(q, r, d); if (d > b) { b = d; bi = i; } }); return { k: n.k, min: n.min, good: n.good, d: b, alt: n.alts[bi] }; }));
}
const OPS = { arrange, grow, shrink };
root.UnitEngine = { thickAt, yardOf, YARD, spansOf, pairsOf, merge, split, gone, rowOf, dualOf, bigOf, masterOf, headWall, footDoor, faces, loggiaMin, LDEP, sleeps, peopleOf, smart, usesFor, USES, SEED, PLANS, CODE, WANT, ITEMS, LIM, LV, OPS, P, EXT, build, areaOf, sized, fix, isBath, wKey, dKey, sizeOf, limitOf, routes, measure, doorZone, variants, snap, clamp, isH };
if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof importScripts === 'function') {
  importScripts('../bathroom/layout-engine.js');
  root.onmessage = e => { const m = e.data; try { root.postMessage({ id: m.id, out: OPS[m.op](...m.args) }); } catch (x) { root.postMessage({ id: m.id, err: String(x && x.stack || x) }); } };
}
})(typeof self !== 'undefined' ? self : globalThis);
