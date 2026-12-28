/* A kitchen that follows its room: for any width and depth, the layout, the places of fridge, sink and hob, and as much
   equipment as fits while every work space stays free. Quick enough to run while a wall is pulled. No DOM; also in Node. */
(root => {
'use strict';
const E = root.KitEngine || require('./layout-engine.js'), { AP, geom, corners, landOf } = E, DEP = { 600: 650, 700: 650, 830: 700, 910: 720 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r25 = v => Math.round(v / 25) * 25;
const need = q => Math.max(q.cooks === '2' ? 1219 : 1067, q.acc ? 1524 : 0), walkN = q => q.acc ? 1067 : 914;
/* where each centre may stand: [fridge run, sink run, hob run] */
const PAT = { one: [[0, 0, 0]], gal: [[0, 0, 1], [1, 0, 1], [1, 1, 0], [0, 1, 0]], L: [[1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 0, 0]], U: [[1, 0, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0]], G: [[1, 0, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0]], I: [[1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 0, 0]], S: [[0, 0, 0], [0, 2, 0]] };
/* the room for a family: null when its aisles do not fit */
function frame(fam, W, D, q) {
  const n = need(q), w = walkN(q), c = { W, D };
  if (fam === 'one' && D < 600 + n) return null; if (fam === 'gal' && D < 1200 + n) return null; if (fam === 'L' && Math.min(W, D) < 600 + n) return null; if ((fam === 'U' || fam === 'G') && W < 1200 + n) return null; if (fam === 'U' && D < 1800) return null; if (fam === 'G' && (D < 1200 + n || W < 2714)) return null;
  if (fam === 'I' || fam === 'S') { const arm = fam === 'I' ? 1 : 0; if (D < 1500 + n + w) return null; const room = arm ? W - 600 - n - w : W - 2 * w; if (room < 1200) return null; const sp = Math.min(arm ? room - 1200 : 400, D - 1500 - n - w); c.ic = Math.ceil(clamp(n + sp * .3, n, n + 150) / 25) * 25; if (c.ic > 1600 || D < 1500 + c.ic + w) c.ic = Math.ceil(n / 25) * 25; if (D < 1500 + c.ic + w) return null; c.iw = Math.floor(Math.min(arm ? W - 600 - c.ic - w : room, q.eat >= 4 ? 2600 : 2100) / 50) * 50; if (c.iw < 1200) return null; c.arm = arm; }
  if (q.acc) { const g = geom(layOf(fam), { ...c }), f = g.free; if (f && Math.min(f[2] - f[0], f[3] - f[1]) < 1525) return null; }
  return c;
}
const layOf = f => f === 'S' ? 'I' : f, famOf = (lay, c) => lay === 'I' && c.arm === 0 ? 'S' : lay;
/* value of one arrangement; Infinity when a work space is missing */
function value(k, g, Z, N, q, e, F, S, H) {
  const wF = e.F, wS = e.S, wH = e.H, rF = g.runs[k[0]], T = e.tower ? 600 : 0, far = F[0]; /* F = [at the far end?] */
  const fb = far ? [rF.len - wF - T, rF.len] : [0, wF + T], fc = far ? rF.len - wF / 2 - (T && k.L && k[0] ? 600 : 0) : wF / 2, I = [[k[0], ...fb, 'F'], [k[1], S - wS / 2, S + wS / 2, 'S'], [k[2], H - wH / 2, H + wH / 2, 'H']]; let v = 0, prep = 0, dish = 0;
  for (const [r, a, b, t] of I) { const L = g.runs[r].len; if (a < -1 || b > L + 1) return null; for (const z of Z[r] || []) if (Math.min(b, z[1]) - Math.max(a, z[0]) > 1) return null; let lo = 0, hi = L; for (const o of I) if (o[3] !== t && o[0] === r) { if (Math.min(b, o[2]) - Math.max(a, o[1]) > 1) return null; if (o[2] <= a + 1) lo = Math.max(lo, o[2]); if (o[1] >= b - 1) hi = Math.min(hi, o[1]); }
    const l = a - lo, h = hi - b, m = Math.max(l, h), n = Math.min(l, h), q1 = N[t]; if (m < q1[1] || n < q1[0]) return null; if (t !== 'F') { prep = Math.max(prep, m); let cz = 1e9; for (const z of Z[r] || []) cz = Math.min(cz, Math.max(a - z[1], z[0] - b)); if (r && k.L) cz = Math.min(cz, a); if (cz < 300) v += (300 - cz) * .35; if (t === 'S') { let x0 = lo, x1 = hi; for (const z of Z[r] || []) { if (z[1] <= a + 1) x0 = Math.max(x0, z[1]); if (z[0] >= b - 1) x1 = Math.min(x1, z[0]); } dish = Math.max(a - x0, x1 - b); if (dish < 450 && Math.max(a - x0, x1 - b) < 450) dish = 0; } } }
  if (e.tower) { let f = rF.len - wF; if (k[1] === k[0]) f -= wS + (e.dish ? 600 : 0); if (k[2] === k[0]) f -= wH; for (const z of Z[k[0]] || []) f -= z[1] - z[0]; if (f < 1200) return null; }
  if (e.dish && dish < 600) return null; if (q.win && k[2] === 0) { const c = q.winCx == null ? (k[1] === 0 ? S : -1e5) : q.winCx, h = (q.winW || 1000) / 2; if (Math.abs(H - c) < h + wH / 2 + 20) { if (q.winCx != null || k[1] === 0 && Math.abs(H - S) < (wS + wH) / 2 + 60) return null; v += 25; } } if (q.win && k[0] === 0) { const c = q.winCx == null ? S : q.winCx, h = (q.winW || 1000) / 2; if (c + h > fb[0] && c - h < fb[1]) { if (q.winCx != null) return null; v += 25; } }
  const at = (i, s, d) => { const r = g.runs[i]; return [r.ax + r.ux * s + r.nx * d, r.ay + r.uy * s + r.ny * d]; }, d = i => g.runs[i].dep === 450 ? 450 : 600, A = at(k[0], fc, DEP[wF] || 650), B = at(k[1], S, d(k[1])), C = at(k[2], H, d(k[2])), D = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1]);
  for (const l of [D(A, B), D(B, C), D(C, A)]) { v += l * .012; if (l > 2700) v += 70 + (l - 2700) * .3; if (l < 1200) v += 40 + (1200 - l) * .3; }
  if (g.obs.length) for (const [x, y] of [[A, B], [B, C], [C, A]]) if (E.clipLen(x[0], x[1], y[0], y[1], g.obs[0]) > 305) v += 60;
  if (prep < e.prep) return null; v -= Math.min(prep, 1300) * .09; if (q.win) v += k[1] !== 0 ? 110 : q.winCx != null ? Math.abs(S - q.winCx) * .12 : Math.abs(S - g.runs[0].len / 2) * .02; if (k[1] === 2 && k.isl) v += 130; if (dish < 600) v += 15;
  return { v, prep, dish };
}
/* best places for one set of equipment */
function put(fam, c, q, e, keep) {
  const lay = layOf(fam), g = geom(lay, c), Z = corners(lay, c), N = landOf(g); let B = null;
  for (let pi = 0; pi < PAT[fam].length; pi++) { const k = Object.assign([...PAT[fam][pi]], { L: fam === 'L' || fam === 'I' || fam === 'U' || fam === 'G', isl: fam === 'I' || fam === 'S' }), LS = g.runs[k[1]].len, LH = g.runs[k[2]].len, LF = g.runs[k[0]].len; if (LF < e.F || LS < e.S || LH < e.H || k.isl && k[1] === 2 && q.win) continue;
    for (const far of [1, 0]) { if (!far && k[0] === 0 && Z[0].some(z => z[0] < 1)) continue; if (far && k[0] === 0 && Z[0].some(z => z[1] > LF - 1)) continue; if (!far && k[0] && k.L) continue; if (fam === 'G' && k[0] === 1 && LF < e.F) continue;
      const run = (st, s0, h0, w) => { for (let s = Math.max(e.S / 2, s0 - w); s <= Math.min(LS - e.S / 2, s0 + w) + .1; s += st) for (let h = Math.max(e.H / 2, h0 - w); h <= Math.min(LH - e.H / 2, h0 + w) + .1; h += st) { const z = value(k, g, Z, N, q, e, [far], s, h); if (!z) continue; if (keep && keep !== pi + '/' + far) z.v += 22; if (!B || z.v < B.v) B = { ...z, k, far, s, h, pat: pi + '/' + far }; } };
      run(150, 0, 0, 1e5); } }
  if (!B) return null; { const { k, far } = B, LS = g.runs[k[1]].len, LH = g.runs[k[2]].len; for (const st of [50, 25]) { const s0 = B.s, h0 = B.h; for (let s = s0 - 2 * st; s <= s0 + 2 * st; s += st) for (let h = h0 - 2 * st; h <= h0 + 2 * st; h += st) { if (s < e.S / 2 || h < e.H / 2 || s > LS - e.S / 2 || h > LH - e.H / 2) continue; const z = value(k, g, Z, N, q, e, [far], s, h); if (z && (keep && keep !== B.pat ? z.v + 22 : z.v) < B.v - .01) B = { ...B, ...z, v: keep && keep !== B.pat ? z.v + 22 : z.v, s, h }; } } }
  const LF = g.runs[B.k[0]].len; return { ...B, p: { F: [B.k[0], B.far ? LF - e.F / 2 - (e.tower && B.k.L && B.k[0] ? 600 : 0) : e.F / 2], S: [B.k[1], r25(B.s)], H: [B.k[2], r25(B.h)] } };
}
const BASE = { F: 600, S: 600, H: 600, dish: 0, tower: 0, prep: 450 };
/* what to add, in order, and the counter that must stay free after each step */
const steps = q => [['F', 700, 450], ['S', 800, 600], ...(q.eat >= 2 ? [['dish', 1, 600]] : []), ['H', 750, 600], ...(q.eat >= 4 ? [['F', 910, 750], ['F', 830, 750]] : q.eat > 2 ? [['F', 830, 750]] : []), ['tower', 1, 750], ...(q.eat >= 4 ? [['S', 1000, 900, 1]] : []), ['H', 900, 900, 1]];
/* a dining table on the free floor, chairs and the way behind them included */
function table(fam, c, q) {
  if (q.acc || fam === 'gal' || fam === 'U' || fam === 'G') return null; const isl = fam === 'I' || fam === 'S', y0 = isl ? 1500 + c.ic + 750 : 600 + Math.max(need(q), 1067) + 300, y1 = c.D - 650, x0 = fam === 'L' ? 600 + 750 : fam === 'I' ? 700 : 500, x1 = c.W - (fam === 'L' ? 450 : 500); if (y1 - y0 < 780 || x1 - x0 < 1000) return null;
  const n = q.eat > 4 && x1 - x0 >= 1750 ? 6 : 4, l = n === 6 ? 1750 : Math.min(1300, Math.floor((x1 - x0) / 50) * 50); return { x: Math.round((x0 + x1) / 2), y: Math.round(y0 + (y1 - y0 < 1100 ? (y1 - y0) / 2 : Math.max(400, (y1 - y0) / 2))), l, d: 780, n };
}
/* families to try, from the fullest kitchen to the simplest, for the one that was asked for */
const TRY = { O: ['one', 'gal', 'L'], one: ['S', 'one', 'gal', 'L'], gal: ['gal', 'one', 'L'], L: ['I', 'L', 'gal', 'one'], U: ['U', 'L', 'gal', 'one'], G: ['G', 'U', 'L', 'gal', 'one'], I: ['I', 'S', 'L', 'one', 'gal'], S: ['S', 'I', 'one', 'L', 'gal'] };
/* q: {W, D, want, cooks, acc, eat, win, winCx, winW, keep, fam} */
function solve(q) {
  for (const fam of q.only ? [q.only] : TRY[q.want] || TRY.L) { const c = frame(fam, q.W, q.D, q); if (!c) continue; const kp = q.keep && q.fam === fam ? q.keep : null; let e = BASE, b = put(fam, c, q, e, kp); if (!b) continue;
    const got = {}; for (const [k, v, prep, late] of steps(q)) { if (k === 'F' && got.F === 910 || late && !got.tower) continue; const e2 = { ...e, [k]: v, prep: Math.max(e.prep, prep) }, z = put(fam, c, q, e2, kp || b.pat); if (z) { e = e2; b = z; got[k] = v; } }
    c.p = b.p; c.tbl = table(fam, c, q); return { fam, lay: layOf(fam), c, ap: { F: e.F, S: e.S, H: e.H }, dish: e.dish, tower: e.tower, prep: b.prep, pat: b.pat, stools: fam === 'I' || fam === 'S' ? Math.floor(c.iw / 600) : fam === 'G' ? 2 : 0 }; }
  return null;
}
/* does the smallest set fit at all? */
const fits = q => (q.only ? [q.only] : TRY[q.want] || TRY.L).some(f => { const c = frame(f, q.W, q.D, q); return c && !!put(f, c, q, BASE); });
root.KitSchemes = { solve, fits, famOf, layOf, TRY, need, walkN, NAME: { one: 'One wall', gal: 'Galley', L: 'L-shape', U: 'U-shape', G: 'Peninsula', I: 'L-shape with island', S: 'One wall with island' } };
if (typeof module !== 'undefined') module.exports = root.KitSchemes;
})(typeof self !== 'undefined' ? self : globalThis);
