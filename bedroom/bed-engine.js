/* Bedroom layout solver: one bed scheme, one room. Millimetres, room corner at 0,0, window wall on top.
   Used by bed-planner.js, in a worker when the browser allows it. */
(function (root) {
'use strict';
const BEDS = { single: [900, 1900], ksingle: [1050, 2000], double: [1350, 1900], queen: [1500, 2000], king: [1650, 2000], sking: [1800, 2000], cking: [2000, 2000] };
const ITEMS = { // sizes along the wall x depth, best first; use space in front
  wardrobe: { p: 60, tall: 1, v: [[2400, 600, 9], [2100, 600, 8], [1800, 600, 7], [1500, 600, 4], [1200, 600, 0]] },
  cot: { p: 40, v: [[1200, 650, 3]] },
  desk: { p: 30, v: [[1200, 550, 4], [1000, 500, 2]], use: 750 },
  tv: { p: 18, v: [[1600, 350, 4], [1200, 350, 2], [1200, 100, 0]], use: 0 },
  wardrobe2: { p: 22, tall: 1, v: [[1800, 600, 5], [1500, 600, 4], [1200, 600, 2]] },
  dresser: { p: 16, v: [[900, 450, 2]] },
  books: { p: 14, tall: 1, v: [[1200, 300, 3], [900, 300, 2]] },
  arm: { p: 14, v: [[750, 750, 2]], use: 400 }
};
const ORDER = ['wardrobe', 'cot', 'desk', 'tv', 'wardrobe2', 'dresser', 'books', 'arm'];
const LV = { min: { side: 600, front: 600, pass: 700 }, comfort: { side: 900, front: 900, pass: 900 } };
const DOOR = 800, WCDOOR = 700, WALLS = { top: 0, right: 90, bottom: 180, left: 270 }, NAME = { 0: 'top', 90: 'right', 180: 'bottom', 270: 'left' };
const LIM = { W: [2400, 7000], D: [2600, 7000], win: [900, 4800] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), snap = v => Math.round(v / 50) * 50;
const AX = {}; for (let a = 0; a < 360; a += 45) { const r = a * Math.PI / 180, c = a % 90 ? Math.cos(r) : Math.round(Math.cos(r)), s = a % 90 ? Math.sin(r) : Math.round(Math.sin(r)); AX[a] = [c, s, -s, c]; }

/* ---------- shapes ---------- */
const toW = (o, a, x, y) => { const k = AX[a]; return [o[0] + x * k[0] + y * k[2], o[1] + x * k[1] + y * k[3]]; };
function shape(pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { pts, x0, y0, x1, y1, sq: pts.length === 4 && pts.every(p => (Math.abs(p[0] - x0) < 1 || Math.abs(p[0] - x1) < 1) && (Math.abs(p[1] - y0) < 1 || Math.abs(p[1] - y1) < 1)) }; }
const boxOf = (o, a, x, y, w, d) => shape([toW(o, a, x, y), toW(o, a, x + w, y), toW(o, a, x + w, y + d), toW(o, a, x, y + d)]);
const rect = (x0, y0, x1, y1) => shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
function apart(P, Q) { for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], nx = q[1] - p[1], ny = p[0] - q[0]; let a0 = 1e12, a1 = -1e12, b0 = 1e12, b1 = -1e12; for (const k of P) { const v = k[0] * nx + k[1] * ny; if (v < a0) a0 = v; if (v > a1) a1 = v; } for (const k of Q) { const v = k[0] * nx + k[1] * ny; if (v < b0) b0 = v; if (v > b1) b1 = v; } const e = 2 * Math.hypot(nx, ny); if (a1 <= b0 + e || b1 <= a0 + e) return true; } return false; }
function hit(p, q) { if (p.x0 >= q.x1 - 2 || p.x1 <= q.x0 + 2 || p.y0 >= q.y1 - 2 || p.y1 <= q.y0 + 2) return false; if (p.sq && q.sq) return true; return !apart(p.pts, q.pts) && !apart(q.pts, p.pts); }
const hits = (A, B) => { for (const a of A) for (const b of B) if (hit(a, b)) return true; return false; };
const inPoly = (s, x, y) => { if (x < s.x0 || x > s.x1 || y < s.y0 || y > s.y1) return false; if (s.sq) return true; let c = 0; const P = s.pts; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; c += Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); } return Math.abs(c) === P.length; };

/* ---------- the room ---------- */
function room(cfg) {
  const W = cfg.W, D = cfg.D, R = { W, D, area: W * D / 1e6 }, sw = 1800, wd = 2400;
  const dw = cfg.door.wall, L = dw === 'bottom' ? W : D, c = clamp(cfg.door.c, DOOR / 2 + 100, L - DOOR / 2 - 100), hinge = c < L / 2 ? -1 : 1;
  const seg = (wall, m, w, d) => wall === 'bottom' ? rect(m - w / 2, D - d, m + w / 2, D) : wall === 'left' ? rect(0, m - w / 2, d, m + w / 2) : wall === 'right' ? rect(W - d, m - w / 2, W, m + w / 2) : rect(m - w / 2, 0, m + w / 2, d);
  R.door = { wall: dw, c, w: DOOR, hinge, zone: seg(dw, c, DOOR, 850), at: dw === 'bottom' ? [c, D] : dw === 'left' ? [0, c] : [W, c], in: dw === 'bottom' ? [c, D - 450] : dw === 'left' ? [450, c] : [W - 450, c], n: dw === 'bottom' ? [0, -1] : dw === 'left' ? [1, 0] : [-1, 0] };
  const ww = clamp(cfg.win.w, 600, W - 400); R.win = { w: ww, c: clamp(cfg.win.c, ww / 2 + 200, W - ww / 2 - 200) };
  R.keep = [R.door.zone];
  if (cfg.suite) { const m = wd + 100 + (D - wd - 100) / 2, y = Math.max(m, wd + 600); R.suite = { x: W + 100, sw, wd, open: { c: y, w: 900 }, area: { bath: sw * wd / 1e6, closet: sw * (D - wd - 100) / 1e6 } }; R.keep.push(seg('right', y, 900, 800)); R.suite.in = [W - 400, y]; }
  return R;
}
function fix(c) {
  c.W = snap(clamp(c.W, LIM.W[0], LIM.W[1])); c.D = snap(clamp(c.D, c.suite ? 3700 : LIM.D[0], LIM.D[1]));
  if (c.suite && c.door.wall === 'right') c.door = { wall: 'bottom', c: c.W - 600 };
  const L = c.door.wall === 'bottom' ? c.W : c.D; c.door.c = snap(clamp(c.door.c, DOOR / 2 + 100, L - DOOR / 2 - 100));
  c.win.w = snap(clamp(c.win.w, LIM.win[0], c.W - 400)); c.win.c = snap(clamp(c.win.c, c.win.w / 2 + 200, c.W - c.win.w / 2 - 200));
  return c;
}

/* ---------- pieces ---------- */
function make(R, t, vid, o, a, w, d, parts, zones, s) {
  const it = { t, vid, o, a, w, d, parts, zones, s };
  it.blk = parts.filter(p => p.solid !== 0).map(p => p.pts ? shape(p.pts.map(q => toW(o, a, q[0], q[1]))) : boxOf(o, a, p.x, p.y, p.w, p.d));
  for (const b of it.blk) if (b.x0 < -2 || b.y0 < -2 || b.x1 > R.W + 2 || b.y1 > R.D + 2) return null;
  it.use = zones.map(z => boxOf(o, a, z.x, z.y, z.w, z.d));
  for (const z of it.use) if (z.x0 < -2 || z.y0 < -2 || z.x1 > R.W + 2 || z.y1 > R.D + 2) return null;
  if (hits(it.blk, R.keep)) return null;
  const c = toW(o, a, w / 2, d / 2); it.cx = c[0]; it.cy = c[1];
  return it;
}
const wallLen = (R, a) => a % 180 ? R.D : R.W;
const origin = (R, a, s, off = 0) => a === 0 ? [s, off] : a === 90 ? [R.W - off, s] : a === 180 ? [R.W - s, R.D - off] : [off, R.D - s];   // s runs along the wall, seen from inside
const along = (R, a, x, y) => a === 0 ? x : a === 90 ? y : a === 180 ? R.W - x : R.D - y;
const onWin = (R, a, s0, s1) => a === 0 && s0 < R.win.c + R.win.w / 2 - 50 && s1 > R.win.c - R.win.w / 2 + 50;

function bedCands(cfg, R, env) {
  const [bw, bl] = BEDS[cfg.bed], two = bw >= 1350, out = [], sd = env.lv.side, da = WALLS[R.door.wall], lay = cfg.lay, bench = cfg.want.includes('bench');
  const variant = (o, a, base, x = {}) => {
    for (const n of x.n || [3, 1, 2, 0]) for (const zs of [3, 1, 2]) for (const b of bench && !x.nob ? [1, 0] : [0]) {
      const P = [{ k: 'bed', x: 0, y: 0, w: bw, d: bl, n: two ? 2 : 1 }], Z = [];
      if (x.panel) P.push({ k: 'panel', x: -500, y: -120, w: bw + 1000, d: 120 });
      if (x.tri) P.push({ k: 'tri', pts: [[-20, 0], [bw + 20, 0], [bw / 2, -bw / 2 - 20]] });
      if (n & 1) P.push({ k: 'night', x: -480, y: 0, w: 450, d: 400 });
      if (n & 2) P.push({ k: 'night', x: bw + 30, y: 0, w: 450, d: 400 });
      if (b) P.push({ k: 'bench', x: bw / 2 - Math.min(1200, bw - 100) / 2, y: bl + 50, w: Math.min(1200, bw - 100), d: 400 });
      const y0 = n ? 500 : 450;
      if (zs & 1) Z.push({ x: -sd, y: y0, w: sd, d: 1700 - y0, side: 'l' });
      if (zs & 2) Z.push({ x: bw, y: y0, w: sd, d: 1700 - y0, side: 'r' });
      let s = base + (n === 3 ? (two ? 7 : 4) : n ? (two ? 2 : 4) : -4) + (zs === 3 ? (two ? 16 : 3) : 0) + (b ? 5 : bench ? -9 : 0);
      if (zs !== 3 && two && x.both) continue;
      const it = make(R, 'bed', 'n' + n + 'z' + zs + 'b' + b, o, a, bw, bl, P, Z, s);
      if (it) { it.sides = zs; it.bench = b; out.push(it); }
    }
  };
  const sees = (o, a) => { const e = toW(o, a, bw / 2, 300), k = AX[a], v = [R.door.at[0] - e[0], R.door.at[1] - e[1]], f = v[0] * k[2] + v[1] * k[3]; return f > 0; };  // the door lies in front of the pillow
  const axis = (o, a) => { // foot of the bed on the axis of the door
    const c = toW(o, a, bw / 2, bl / 2), n = R.door.n, v = [c[0] - R.door.at[0], c[1] - R.door.at[1]], side = Math.abs(v[0] * n[1] - v[1] * n[0]); return a === (da + 180) % 360 && side < bw / 2 + 250; };
  const base = (o, a) => (sees(o, a) ? 6 : 0) - (axis(o, a) ? 14 : 0) - (R.suite && a === 90 ? 8 : 0);
  if (lay === 'dia') {
    const h = bw / 2 + 20, q = h * Math.SQRT2;
    for (const [a, cx, cy, sx, sy] of [[315, 0, 0, 1, 1], [45, R.W, 0, -1, 1], [135, R.W, R.D, -1, -1], [225, 0, R.D, 1, -1]]) for (const e of [0, 100, 200]) {
      const m = [cx + sx * (q / Math.SQRT2 + e), cy + sy * (q / Math.SQRT2 + e)], k = AX[a], o = [m[0] - k[0] * bw / 2, m[1] - k[1] * bw / 2];
      variant(o, a, base(o, a) - e / 40 + (a === 315 || a === 45 ? 2 : 0), { n: [0], tri: 1 });
    }
    return out;
  }
  for (const a of [0, 90, 180, 270]) {
    if (lay === 'door' ? a !== da : lay === 'win' ? a !== 0 : lay !== 'isl' && a === da) continue;
    const L = wallLen(R, a), Dp = wallLen(R, (a + 90) % 360), body = [];
    for (let s = 0; s <= L - bw; s += 50) body.push(s); if ((L - bw) % 50) body.push(L - bw);
    for (const s of body) {
      const off = Math.abs(s + bw / 2 - L / 2);
      if (lay === 'cen' && (off > 100 || L < bw + 900)) continue;
      if (lay === 'off' && off < 300) continue;
      if (lay === 'win') { if (Math.abs(s + bw / 2 - R.win.c) > Math.max(150, (R.win.w - bw) / 2)) continue; }
      else if (lay !== 'isl' && onWin(R, a, s, s + bw)) continue;
      if (lay === 'isl') { if (off > 450) continue; for (let g = 1020; g <= Math.min(2200, Dp - bl - 600); g += 100) { const o = origin(R, a, s, g); variant(o, a, base(o, a) - off / 60 - Math.abs(g - 1620) / 90 + (a === 0 ? -2 : 0), { panel: 1, both: 1 }); } continue; }
      const o = origin(R, a, s), edge = Math.min(s, L - bw - s), dead = edge > 60 && edge < 450 ? 5 : 0;
      variant(o, a, base(o, a) - (lay === 'cen' ? off / 25 : 0) - dead + (lay === 'off' ? 0 : 0) + (onWin(R, a, s - 400, s + bw + 400) ? -1 : 0), {});
    }
  }
  return out;
}
function cands(t, cfg, R, env) {
  const D = ITEMS[t], use = Math.max(D.use == null ? env.lv.front : D.use, t === 'desk' && env.lv.front > 750 ? 900 : 0), out = [], kind = t === 'wardrobe2' ? 'wardrobe' : t;
  for (const a of [0, 90, 180, 270]) { const L = wallLen(R, a);
    for (const [w, d, u] of D.v) { if (w > L) continue;
      const S = []; for (let s = 0; s <= L - w; s += env.quick ? 100 : 50) S.push(s); if (S[S.length - 1] !== L - w) S.push(L - w);
      for (const s of S) {
        if (D.tall && onWin(R, a, s, s + w)) continue;
        const o = origin(R, a, s), corner = s < 10 || s > L - w - 10, wx = Math.hypot(...[toW(o, a, w / 2, d / 2)].map(p => [p[0] - R.win.c, p[1]])[0]);
        let q = u + (corner ? 3 : 0);
        if (t === 'desk') q += clamp(9 - wx / 400, 0, 7) + (onWin(R, a, s, s + w) ? 1 : 0);
        if (t === 'arm') q += clamp(8 - wx / 400, 0, 6);
        if (t === 'dresser') q += clamp(5 - wx / 700, 0, 3);
        if (t === 'cot') q -= onWin(R, a, s, s + w) ? 6 : 0;
        if (kind === 'wardrobe') q += (a === WALLS[R.door.wall] || (a + 180) % 360 !== WALLS[R.door.wall] ? 1 : 0) - (a === 0 ? 2 : 0);
        const it = make(R, t, w + 'x' + d, o, a, w, d, [{ k: kind, x: 0, y: 0, w, d }], use ? [{ x: t === 'desk' ? w / 2 - 350 : 0, y: d, w: t === 'desk' ? 700 : w, d: use }] : [], q);
        if (it) out.push(it);
      } } }
  return out;
}
/* what a piece means to the bed and to the others already placed */
function pair(c, L, cfg) {
  const b = L[0], k = AX[b.a], bx = (c.cx - b.cx) * k[0] + (c.cy - b.cy) * k[1], by = (c.cx - b.cx) * k[2] + (c.cy - b.cy) * k[3] + b.d / 2; let s = 0;
  if (c.t === 'tv') { const m = AX[c.a], face = m[2] * k[2] + m[3] * k[3], ang = Math.atan2(Math.abs(bx), by) * 180 / Math.PI; const reachY = Math.max(...b.parts.filter(p => p.k === 'bench' || p.k === 'bed').map(p => p.y + p.d)); if (face > -.6 || by - reachY - c.d / 2 < 600 || ang > 24) return null; s += 8 - ang / 3; }
  if (c.t === 'dresser') { const m = AX[c.a]; if (m[2] * k[2] + m[3] * k[3] < -.6 && by > 0 && Math.abs(bx) < b.w / 2 + 500) s -= 7; }
  if (c.t === 'cot') s += clamp(12 - Math.max(0, Math.abs(bx) - b.w / 2 - 900) / 100, -6, 12) + (by < b.d ? 3 : 0);
  if (c.t === 'wardrobe' && cfg.lay === 'isl') s += by < 0 && c.a === b.a ? 16 : 0;
  if (c.t === 'wardrobe2') { const w = L.find(q => q.t === 'wardrobe'); if (w && w.a === c.a) s += Math.abs(Math.hypot(w.cx - c.cx, w.cy - c.cy) - (w.w + c.w) / 2) < 10 ? 8 : 0; }
  if (c.t === 'desk' && by < 0 && cfg.lay === 'isl') s -= 4;
  return s;
}
const free = (c, L) => { for (const q of L) if (hits(c.blk, q.blk) || hits(c.use, q.blk) || hits(c.blk, q.use)) return false; return true; };

/* ---------- walking: widest way from the door to a point ---------- */
const G = 50;
function field(R, items) {
  const nx = Math.ceil(R.W / G), ny = Math.ceil(R.D / G), d = new Float32Array(nx * ny).fill(1e6), at = (i, j) => j * nx + i;
  for (const it of items) for (const b of it.blk) for (let j = Math.max(0, Math.floor(b.y0 / G)); j < Math.min(ny, Math.ceil(b.y1 / G)); j++) for (let i = Math.max(0, Math.floor(b.x0 / G)); i < Math.min(nx, Math.ceil(b.x1 / G)); i++) if (inPoly(b, (i + .5) * G, (j + .5) * G)) d[at(i, j)] = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = at(i, j), e = Math.min(i + 1, j + 1, nx - i, ny - j) * G; if (d[q] > e) d[q] = e; }
  const g1 = G, g2 = G * 1.41, up = (q, i, j, v) => { if (i >= 0 && j >= 0 && i < nx && j < ny) { const z = d[at(i, j)] + v; if (z < d[q]) d[q] = z; } };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = at(i, j); up(q, i - 1, j, g1); up(q, i, j - 1, g1); up(q, i - 1, j - 1, g2); up(q, i + 1, j - 1, g2); }
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const q = at(i, j); up(q, i + 1, j, g1); up(q, i, j + 1, g1); up(q, i + 1, j + 1, g2); up(q, i - 1, j + 1, g2); }
  return { nx, ny, d };
}
function widest(R, F) { // widest-path tree from the door, by levels of clearance
  const { nx, ny, d } = F, N = nx * ny, best = new Float32Array(N).fill(-1), B = Array.from({ length: 41 }, () => []), lv = v => Math.min(40, Math.floor(v / 25));
  const s = clamp(Math.floor(R.door.in[1] / G), 0, ny - 1) * nx + clamp(Math.floor(R.door.in[0] / G), 0, nx - 1); best[s] = 1e3; B[40].push(s);
  for (let l = 40; l >= 0; l--) for (let h = 0; h < B[l].length; h++) { const q = B[l][h], i = q % nx, v = best[q]; if (lv(v) !== l) continue;
    for (const [e, ok] of [[q - 1, i > 0], [q + 1, i < nx - 1], [q - nx, q >= nx], [q + nx, q < N - nx]]) if (ok && d[e] > 0) { const w = Math.min(v, d[e]); if (w > best[e] + .5) { best[e] = w; B[Math.min(l, lv(w))].push(e); } } }
  return best;
}
function reach(F, best, z) { let m = 0; for (let j = Math.max(0, Math.floor(z.y0 / G)); j < Math.min(F.ny, Math.ceil(z.y1 / G)); j++) for (let i = Math.max(0, Math.floor(z.x0 / G)); i < Math.min(F.nx, Math.ceil(z.x1 / G)); i++) if (inPoly(z, (i + .5) * G, (j + .5) * G)) { const v = best[j * F.nx + i]; if (v > m) m = v; } return Math.max(0, Math.round((2 * m - G / 2) / 10) * 10); }
function route(R, F, z, wide) { // short way that keeps to the open middle
  const { nx, ny, d } = F, N = nx * ny, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), need = Math.min(wide / 2, 450), H = [], s = clamp(Math.floor(R.door.in[1] / G), 0, ny - 1) * nx + clamp(Math.floor(R.door.in[0] / G), 0, nx - 1);
  const push = (c, q) => { let i = H.length; H.push([c, q]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; };
  cost[s] = 0; push(0, s); let end = -1; const mx = (z.x0 + z.x1) / 2, my = (z.y0 + z.y1) / 2;
  while (H.length) { const [c, q] = pop(); if (c > cost[q]) continue; const i = q % nx, j = (q - i) / nx; if (Math.hypot((i + .5) * G - mx, (j + .5) * G - my) < 180 || (inPoly(z, (i + .5) * G, (j + .5) * G) && d[q] >= Math.min(need, 280))) { end = q; break; }
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = i + a, y = j + b; if ((!a && !b) || x < 0 || y < 0 || x >= nx || y >= ny) continue; const e = y * nx + x; if (d[e] <= 0) continue; const w = c + Math.hypot(a, b) * (1 + 6 * Math.max(0, need - d[e]) / need); if (w < cost[e] - .01) { cost[e] = w; from[e] = q; push(w, e); } } }
  if (end < 0) return null; const P = []; for (let q = end; q >= 0; q = from[q]) P.push([(q % nx + .5) * G, (Math.floor(q / nx) + .5) * G]); P.push(R.door.at); P.reverse();
  const see = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40); for (let t = 1; t < n; t++) { const i = Math.floor((a[0] + (b[0] - a[0]) * t / n) / G), j = Math.floor((a[1] + (b[1] - a[1]) * t / n) / G); if (j >= ny || i >= nx || i < 0 || j < 0) continue; if (d[j * nx + i] < Math.min(need, 300) - 60) return false; } return true; }, O = [P[0]];
  for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && !see(P[i], P[j])) j--; O.push(P[j]); i = j; } return O;
}
/* free distance from one edge of a piece, square to it */
function gap(R, items, it, side) {
  const bed = it.t === 'bed', far = Math.max(...it.parts.filter(p => p.k === 'bed' || p.k === 'bench' || !bed).map(p => p.y + p.d)), k = AX[it.a];
  const pts = side === 'f' ? [.12, .35, .5, .65, .88].map(f => !bed && it.zones[0] ? [it.zones[0].x + it.zones[0].w * f, far] : [it.w * f, far]) : [550, 800, 1100, 1400, 1650].map(y => [side === 'l' ? 0 : it.w, y]), v = side === 'f' ? [k[2], k[3]] : side === 'l' ? [-k[0], -k[1]] : [k[0], k[1]]; let m = 1e9, w = null;
  for (const [x, y] of pts) { const p = toW(it.o, it.a, x, y); let t = 1e9; if (v[0] > .01) t = Math.min(t, (R.W - p[0]) / v[0]); if (v[0] < -.01) t = Math.min(t, -p[0] / v[0]); if (v[1] > .01) t = Math.min(t, (R.D - p[1]) / v[1]); if (v[1] < -.01) t = Math.min(t, -p[1] / v[1]);
    for (const q of items) if (q !== it) for (const s of q.blk) for (let i = 0; i < s.pts.length; i++) { const a = s.pts[i], b = s.pts[(i + 1) % s.pts.length], ex = b[0] - a[0], ey = b[1] - a[1], den = v[0] * ey - v[1] * ex; if (Math.abs(den) < 1e-6) continue; const h = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den, u = ((a[0] - p[0]) * v[1] - (a[1] - p[1]) * v[0]) / den; if (h > -1 && u >= -.001 && u <= 1.001) t = Math.min(t, Math.max(0, h)); }
    if (t < m - 1) { m = t; w = [p, [p[0] + v[0] * t, p[1] + v[1] * t]]; } }
  return { mm: Math.round(m / 10) * 10, seg: w };
}

/* ---------- judging a finished room ---------- */
function judge(cfg, R, items, dropped, full) {
  const lv = LV[cfg.level], F = field(R, items), best = widest(R, F), b = items[0], two = b.w >= 1350, out = { ways: [], pen: [] }, add = (k, v) => { if (v > 0) out.pen.push([k, Math.round(v * 10) / 10]); };
  const L = gap(R, items, b, 'l'), Q = gap(R, items, b, 'r'), f = gap(R, items, b, 'f'); out.side = { l: L, r: Q, f };
  const hs = [L.mm, Q.mm].sort((x, y) => y - x), foot = cfg.lay === 'dia' ? 900 : f.mm; out.hs = hs;
  add('side', two ? Math.max(0, lv.side - hs[1]) / 40 : 0); add('side', Math.max(0, lv.side - hs[0]) / 20);
  const T = [];
  for (const z of b.use) T.push(['bed', z]); for (const it of items.slice(1)) if (it.use.length) T.push([it.t, it.use[0]]);
  if (R.suite) T.push(['suite', rect(R.W - 500, R.suite.open.c - 300, R.W - 100, R.suite.open.c + 300)]);
  T.push(['win', rect(R.win.c - R.win.w / 2, 0, R.win.c + R.win.w / 2, 900)]);
  let least = 1e4, lack = 0; for (const [t, z] of T) { const w = Math.min(DOOR + 100, reach(F, best, z) + 20); if (t !== 'win') lack = Math.max(lack, (t === 'bed' ? Math.min(lv.side, lv.pass) : lv.pass) - 30 - w); if (t === 'win' && w < 500) { out.winShut = true; continue; } if (t !== 'win') least = Math.min(least, w); if (full) { const p = route(R, F, z, w); if (p && t !== 'win') out.ways.push({ t, w, pts: p }); } }
  out.least = least; add('pass', least < 500 ? 30 : Math.max(0, lack) / 20);
  for (const t of dropped) add('drop:' + t, t === 'wardrobe' ? 14 : t === 'bench' ? 3 : 7);
  const c = toW(b.o, b.a, b.w / 2, b.d / 2), n = R.door.n, v = [c[0] - R.door.at[0], c[1] - R.door.at[1]];
  out.feng = { axis: AX[b.a][2] * n[0] + AX[b.a][3] * n[1] < -.9 && Math.abs(v[0] * n[1] - v[1] * n[0]) < b.w / 2 + 250, sees: (() => { const e = toW(b.o, b.a, b.w / 2, 300), k = AX[b.a]; return (R.door.at[0] - e[0]) * k[2] + (R.door.at[1] - e[1]) * k[3] > 0; })(), win: cfg.lay === 'win' || (b.a === 0 && onWin(R, 0, along(R, 0, b.o[0], 0), along(R, 0, b.o[0], 0) + b.w)), wc: !!(R.suite && b.a === 90 && b.cy < R.suite.wd), solid: cfg.lay !== 'isl' && cfg.lay !== 'dia',
    mirror: items.some(q => q.t === 'dresser' && AX[q.a][2] * AX[b.a][2] + AX[q.a][3] * AX[b.a][3] < -.6 && Math.abs((q.cx - b.cx) * AX[b.a][0] + (q.cy - b.cy) * AX[b.a][1]) < b.w / 2 + 500) };
  out.nights = b.parts.filter(p => p.k === 'night').length; if (cfg.lay !== 'dia') add('night', two ? [3, 1, 0][out.nights] : out.nights ? 0 : 2);
  add('axis', out.feng.axis ? 5 : 0); add('mirror', out.feng.mirror ? 2 : 0); add('wc', out.feng.wc ? 2 : 0); add('foot', foot < 600 && cfg.lay !== 'off' ? (600 - foot) / 60 : 0);
  add('area', two ? Math.max(0, 9 - R.area) * 8 : Math.max(0, 9 - R.area) * 5);
  const used = items.reduce((s, q) => s + q.blk.reduce((z, p) => { let A = 0; for (let i = 0; i < p.pts.length; i++) { const a = p.pts[i], e = p.pts[(i + 1) % p.pts.length]; A += a[0] * e[1] - e[0] * a[1]; } return z + Math.abs(A) / 2; }, 0), 0) / 1e6; out.open = 1 - used / R.area; add('crowd', Math.max(0, .5 - out.open) * 40);
  out.score = Math.max(0, Math.round(100 - out.pen.reduce((s, p) => s + p[1], 0)));
  return out;
}

/* ---------- search ---------- */
function solve(cfg, opt = {}) {
  cfg = fix(JSON.parse(JSON.stringify(cfg))); const R = room(cfg), env = { lv: LV[cfg.level], quick: opt.quick }, pins = opt.pins || {}, prev = opt.prev || {}, K = opt.quick ? 24 : 90;
  const pull = (t, L) => { const p = pins[t], q = prev[t]; if (p && p.v) { const e = L.filter(c => c.a === p.a && c.vid === p.v && Math.hypot(c.cx - p.x, c.cy - p.y) < 30); if (e.length) return [{ ...e[0], s: e[0].s + 80 }]; } if (p) { const z = L.map(c => [Math.hypot(c.cx - p.x, c.cy - p.y) - (c.a === p.a ? 60 : 0) - c.s * 6, c]).sort((a, b) => a[0] - b[0]); const lim = z.length ? z[0][0] + 160 : 0; return z.filter(c => c[0] <= lim).slice(0, 24).map(([d, c]) => ({ ...c, s: c.s + 60 - d / 12 })); } if (q) for (const c of L) c.s += (c.a === q.a ? 4 : 0) - Math.min(10, Math.hypot(c.cx - q.x, c.cy - q.y) / 120) * (opt.quick ? 1.6 : .7); return L; };
  const want = ORDER.filter(t => cfg.want.includes(t));
  let B = pull('bed', bedCands(cfg, R, env)); if (!B.length) return { fail: true, items: [], dropped: ['bed', ...want], cfg };
  B.sort((a, b) => b.s - a.s); { const seen = {}, keep = []; for (const c of B) { const g = c.a + ':' + Math.round(c.cx / 300) + ':' + Math.round(c.cy / 300), h = c.a + ''; seen[g] = (seen[g] || 0) + 1; seen[h] = (seen[h] || 0) + 1; if (seen[g] <= 4 && seen[h] <= (opt.quick ? 14 : 34)) keep.push(c); if (keep.length >= (opt.quick ? 34 : 110)) break; } B = keep; }
  let beam = B.map(c => ({ l: [c], s: c.s, x: [] }));
  for (const t of want) {
    const L = pull(t, cands(t, cfg, R, env)).sort((a, b) => b.s - a.s), next = [];
    for (const n of beam) { const g = []; let c0 = 0;
      for (const c of L) { if (g.length >= 6 && c.s + 20 < g[5]) break; if (!free(c, n.l)) continue; const p = pair(c, n.l, cfg); if (p == null) continue; const s = n.s + c.s + p; next.push({ l: [...n.l, c], s, x: n.x, b: n.l[0] }); g.push(c.s + p); g.sort((a, b) => b - a); if (++c0 > (opt.quick ? 25 : 60)) break; }
      next.push({ l: n.l, s: n.s - ITEMS[t].p, x: [...n.x, t], b: n.l[0] }); }
    next.sort((a, b) => b.s - a.s); const by = new Map(); beam = [];
    for (const n of next) { const k = by.get(n.l[0]) || 0; if (k >= (opt.quick ? 3 : 5)) continue; by.set(n.l[0], k + 1); beam.push(n); if (beam.length >= K) break; }
  }
  const drop = n => { const x = [...n.x]; if (cfg.want.includes('bench') && !n.l[0].bench) x.push('bench'); return x; };
  const fin = beam.slice(0, opt.quick ? 14 : 70).map(n => { const j = judge(cfg, R, n.l, drop(n), false); return { n, j, v: j.score * 1.6 + n.s * .35 }; }).sort((a, b) => b.v - a.v);
  const alts = [], sig = n => n.l.map(c => c.t + c.a + Math.round(c.cx / 500) + Math.round(c.cy / 500)).join(); const got = new Set();
  for (const f of fin) { const k = sig(f.n); if (got.has(k)) continue; got.add(k); alts.push(f); if (alts.length >= (opt.alts || 1)) break; }
  const plan = f => { const x = drop(f.n), j = judge(cfg, R, f.n.l, x, true); return { items: f.n.l, dropped: x, ...j }; };
  let P = alts.map(plan);
  if (P[0].least < 480 && !opt.sub) { // a blocked way is worse than one piece less
    let b = null; for (const t of [...want, 'bench'].filter(t => cfg.want.includes(t) && !P[0].dropped.includes(t) && !pins[t]).reverse()) { const q = solve({ ...cfg, want: cfg.want.filter(k => k !== t) }, { ...opt, sub: 1, alts: 1 }); if (!q.fail && q.least >= 480 && (!b || q.dropped.length < b.dropped.length || (q.dropped.length === b.dropped.length && q.score > b.score))) { const j = judge(cfg, R, q.items, [...q.dropped, t], true); b = { items: q.items, dropped: [...q.dropped, t], ...j }; if (b.dropped.length === 1 && b.score > 88) break; } }
    if (b) P = [b, ...P.filter(q => q.least >= 480)];
  }
  return { ...P[0], plans: P, cfg };
}
/* least extra width or depth that lets everything in; least size that still keeps it */
function grow(cfg, key) { for (let e = 100; e <= 900; e += 100) { const c = JSON.parse(JSON.stringify(cfg)); c[key] += e; if (c[key] > LIM[key][1]) break; if (key === 'W' && c.door.wall === 'bottom' && c.door.c > cfg.W / 2) c.door.c += e; const s = solve(c); if (!s.fail && !s.dropped.length && s.score >= 80) return e; } return null; }
function shrink(cfg, key) { let ok = 0; for (let e = 100; e <= 1200; e += 100) { const c = JSON.parse(JSON.stringify(cfg)); c[key] -= e; if (c[key] < LIM[key][0] || c.W * c.D < 9e6 || (c.suite && key === 'D' && c.D < 3700)) break; if (key === 'W' && c.door.wall === 'bottom' && c.door.c > cfg.W / 2) c.door.c -= e; const s = solve(c, { quick: 1 }); if (s.fail || s.dropped.length || s.score < 92) break; ok = e; } return ok; }
const OPS = { solve, grow, shrink };
root.BedEngine = { BEDS, ITEMS, ORDER, LV, LIM, WALLS, NAME, AX, room, fix, solve, grow, shrink, judge, toW, shape, boxOf, gap, onWin, along, OPS };
if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = e => { const m = e.data; try { root.postMessage({ id: m.id, out: OPS[m.op](...m.args) }); } catch (x) { root.postMessage({ id: m.id, err: String(x && x.stack || x) }); } };
})(typeof self !== 'undefined' ? self : globalThis);
