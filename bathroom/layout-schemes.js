/* Drawn layouts for the bathroom planner: nine plans an architect repeats, each with its own rules for stretching.
   Every plan is written once, lying down: length L along x, depth D along y, the door side at the left. It is then turned and mirrored to suit the door.
   Sizes follow the room, so the pieces meet each other or a wall and no pocket of floor is left that nobody can use. mm throughout. */
(function (root) {
'use strict';
const E = root.BathEngine, { clamp, isH, refreshFixture, auditLayout, doorGeom } = E, r10 = v => Math.round(v / 10) * 10;
const WCS = [['std', 380, 700], ['cmp', 360, 620], ['hung', 360, 550]];
/* the biggest pan that leaves `free` mm in front of it */
const pan = (depth, free, o) => { const s = o.sizes.toilet; if (s) return WCS.find(q => q[0] === s); return WCS.find((q, i) => depth - q[2] >= free + (2 - i) * 60) || WCS[2]; };
const basin = (l, D, o) => { const s = o.sizes.sink; if (s === 'dbl' && l >= 1100) return 'dbl'; if (s === 'van') return 'van'; return l >= 1500 && D >= 1500 ? 'dbl' : l >= 640 ? 'van' : l >= 540 ? 'std' : 'cmp'; };
const counter = (D, l, gap) => l < 640 ? clamp(D - gap, 340, l < 540 ? 380 : 450) : r10(clamp(Math.min(D * .34, D - gap), 380, 560));
const glass = (id, o) => o.sizes.shower === 'wet' ? null : id;
/* the bowl keeps its elbow room from the side wall, so in a short counter it sits off centre */
const bowl = (l, S) => l / 2 < S ? r10(Math.min(S, l - 210)) : null, LEAST = o => Math.max(o.std.side.toilet + 210, o.sizes.sink ? W_[o.sizes.sink] : 0);
/* fixed = widths the user asked for */
const W_ = { dbl: 1200, van: 800, std: 550, cmp: 450 };

/* o: {std, dw, swing, sizes, has(type)} -> {fx: [[type, wall, a, len, depth, vid, style, headAt, bowl]], door: {left: [y0, y1], bottom: [x0, x1]}, part} or null.
   a = start along the wall, headAt = side of the shower head: 0 low, 1 high; bowl = centre of the bowl from a */
const PLANS = {
  /* basin, WC and, across the whole far end, the shower or the bath */
  row: { n: 'All along one wall', set: ['sink', 'toilet'], may: ['shower', 'bathtub', 'urinal', 'washer', 'cabinet'], f(L, D, o) {
    const { std } = o, S = std.side.toilet, F = std.front.toilet, sh = o.has('shower'), tub = o.has('bathtub'), fx = []; if (sh && tub) return null; let x1 = L, e = 0;
    if (sh) { if (D < 900 || D > 1950) return null; e = r10(clamp(L * .36, 800, D > 1500 ? 1100 : 1200)); } if (tub) { if (D < 1400 || D > 2050) return null; e = D >= 1700 ? 750 : 700; }
    const ex = (o.has('washer') ? 600 : 0) + (o.has('cabinet') ? 400 : 0) + (o.has('urinal') ? S + 200 : 0), min = o.has('washer') ? Math.max(800, LEAST(o)) : LEAST(o), need = min + 2 * S + ex; if (e && L - e < need) e = r10(L - need); if (sh && e < 800 || tub && e < 700 || !e && L < need) return null;
    if (sh) { const spare = L - e - need; if (spare > 1500) e = Math.min(1400, r10(e + spare - 1500)); }
    x1 = L - e; const free = x1 - need, wc = 2 * S + r10(clamp(free * .25, 0, 200)); let sl = r10(x1 - wc - ex); if (o.sizes.sink) sl = Math.min(sl, o.sizes.sink === 'dbl' ? 1600 : W_[o.sizes.sink] + 50); if (sl > 1900) return null; if (Math.abs(x1 - wc - ex - sl) > 5 && !o.sizes.sink) sl = x1 - wc - ex;
    const w = pan(D, F, o), sd = counter(D, sl, o.swing === 'in' ? o.dw + 60 : 650), vid = basin(sl, D, o); let x = 0; fx.push(['sink', 'top', 0, sl, sd, vid, '', 0, bowl(sl, S)]); x = sl;
    if (o.has('washer')) { if (D < 1250) return null; fx.push(['washer', 'top', x, 600, D < 1500 ? 450 : 600, D < 1500 ? 'slim' : 'std']); x += 600; } if (o.has('cabinet')) { fx.push(['cabinet', 'top', x, 400, 350, 'cmp']); x += 400; }
    if (o.has('urinal')) { fx.push(['urinal', 'top', x + S - 180, 360, 330, 'std']); x += S + 200; }
    const c = (x + x1) / 2 + (o.has('urinal') ? 0 : 0); fx.push(['toilet', 'top', c - w[1] / 2, w[1], w[2], w[0]]);
    if (sh) fx.push(['shower', 'right', 0, D, e, e >= 850 ? 'alc9' : 'alc8', 'alcove', 0]); if (tub) { const t = [1800, 1700, 1600, 1500, 1400].find(v => v <= D && D - v <= 250); if (!t) return null; fx.push(['bathtub', 'right', 0, D, e, 't' + t / 100, '', 0]); }
    return { fx, door: { left: [Math.max(sd, 0) + 10, D], bottom: [0, x1 - (o.has('washer') || o.swing === 'out' ? 0 : 0)] } }; } },
  /* the same row with a short wall: basin outside, WC and shower behind a second door */
  split: { n: 'Basin outside, WC and shower behind a wall', set: ['sink', 'toilet', 'shower'], may: [], f(L, D, o) {
    if (L < 2500 || D < 1350 || D > 1950) return null; const { std } = o, S = std.side.toilet, e = r10(clamp(L * .33, 800, 1200)), t = 100, rest = L - e - t, wc = 2 * S + r10(clamp((rest - 2 * S - 800) * .35, 0, 200)), sl = rest - wc; if (sl < 800 || sl > 1600) return null; const w = pan(D, std.front.toilet, o), sd = counter(D, sl, o.swing === 'in' ? o.dw + 60 : 650), len = r10(clamp(D - 750, 550, 1100));
    return { fx: [['sink', 'top', 0, sl, sd, basin(sl, D, o), '', 0, bowl(sl, S)], ['toilet', 'top', sl + t + (wc - w[1]) / 2, w[1], w[2], w[0]], ['shower', 'right', 0, D, e, e >= 850 ? 'alc9' : 'alc8', 'alcove', 0]], part: [sl, 0, t, len], door: { left: [sd + 10, D], bottom: [0, sl] } }; } },
  /* long counter over the whole wall, WC on the end wall */
  counter: { n: 'Long counter, WC on the end wall', set: ['sink', 'toilet'], may: [], f(L, D, o) {
    const { std } = o, S = std.side.toilet; if (D < 2 * S + 350 || D > 1900 || L < 1200 || L > 2600) return null; const cd = r10(clamp(D - 2 * S, 350, 500)), w = pan(L, 650, o), sl = L, b = clamp(L - w[2] - 330, 300, L * .5);
    return { fx: [['sink', 'top', 0, sl, cd, 'van', '', 0, r10(Math.min(b, Math.max(300, (L - w[2]) / 2)))], ['toilet', 'right', (cd + D) / 2 - w[1] / 2, w[1], w[2], w[0]]], door: { left: [cd + 10, D], bottom: [0, L - w[2]] } }; } },
  /* shower across one end, WC on the other end, counter between */
  ends: { n: 'Shower at one end, WC at the other', set: ['sink', 'toilet', 'shower'], may: [], f(L, D, o) {
    const { std } = o, S = std.side.toilet, w = pan(1400, 650, { sizes: o.sizes.toilet ? o.sizes : { toilet: 'hung' } }); if (D < 2 * S + 400 || D > 1900 || L < 2200) return null; const e = r10(clamp(L * .36, 800, 1300)), x1 = L - e, cd = r10(clamp(D - 2 * S, 400, 550)); if (x1 > 2300) return null; const b = (w[2] + 60 + x1) / 2;
    return { fx: [['sink', 'top', 0, x1, cd, 'van', '', 0, r10(clamp(b, 300, x1 - 300))], ['toilet', 'left', (cd + D) / 2 - w[1] / 2, w[1], w[2], w[0]], ['shower', 'right', 0, D, e, e >= 850 ? 'alc9' : 'alc8', 'alcove', 0]], door: { bottom: [w[2] + 10, x1] } }; } },
  /* shower and WC side by side on the end wall, vanity along the side */
  corner: { n: 'Shower and WC on the end wall, vanity on the side', set: ['sink', 'toilet', 'shower'], may: ['washer', 'cabinet'], f(L, D, o) {
    const { std } = o, S = std.side.toilet; if (D < 2 * S + 800 || D > 2900 || L < 1650) return null; const wc = 2 * S + r10(clamp((D - 2 * S - 900) * .3, 0, 300)), sw = D - wc; if (sw < 800 || sw > 1800) return null; const w = pan(L, 900, o), sd = r10(clamp(Math.max(L * .36, w[2] + 150), 800, 1100)), vd = r10(clamp(D * .28, 420, 550)), stop = sw - 600 >= vd ? 0 : 600, ex = (o.has('washer') ? 600 : 0) + (o.has('cabinet') ? 400 : 0); let vl = L - sd - stop - ex, x = 0; const door = { bottom: [0, L - w[2]] }, fx = [];
    if (!ex) door.left = [vd + 10, D]; if (vl < LEAST(o)) return null; if (vl > 1700) { if (ex) return null; vl = 1700; } if (o.sizes.sink) vl = Math.min(vl, W_[o.sizes.sink] + 50); x = L - sd - stop - vl; if (x > 0 && x < 600 && !ex) { vl += x; x = 0; } if (x - ex > 1200) return null;
    if (o.has('washer')) { fx.push(['washer', 'top', 0, 600, 600, 'std']); if (D - 600 < 700) return null; } if (o.has('cabinet')) fx.push(['cabinet', 'top', o.has('washer') ? 600 : 0, 400, 350, 'cmp']); fx.push(['sink', 'top', ex ? ex : x, vl, vd, basin(vl, D, o), '', 0, ex || x ? null : bowl(vl, S)]); if (ex && D - 600 >= o.dw + 60) door.left = [610, D];
    fx.push(['shower', 'right', 0, sw, sd, sw >= 1100 ? 'rec12' : 'sq9', 'rect', 0], ['toilet', 'right', sw + (wc - w[1]) / 2, w[1], w[2], w[0]]); return { fx, door }; } },
  /* shower across the far end, WC and basin face each other, door between them */
  facing: { n: 'Shower across the end, WC facing the basin', set: ['sink', 'toilet'], may: ['shower', 'bathtub'], f(L, D, o) {
    const { std } = o, S = std.side.toilet, tub = o.has('bathtub'), sh = o.has('shower'); if (sh === tub || D < 1500 || D > (tub ? 2050 : 2100) || L < 1500 || L > 2400) return null; const e = tub ? 750 : r10(clamp(L - 2 * S, 800, 1100)), x1 = L - e; if (x1 < 2 * S || x1 > 1500) return null; const w = pan(D - 420, 600, o), sd = r10(clamp(D * .24, 380, 520)); if (D - w[2] - sd < 600) return null; const t = [1800, 1700, 1600, 1500].find(v => v <= D && D - v <= 250), fx = [['toilet', 'top', x1 / 2 - w[1] / 2, w[1], w[2], w[0]], ['sink', 'bottom', 0, x1, sd, basin(x1, D, o)]]; if (tub && !t) return null; if (sh) fx.push(['shower', 'right', 0, D, e, e >= 850 ? 'alc9' : 'alc8', 'alcove', 2, r10((w[2] + D - sd) / 2)]); else fx.push(['bathtub', 'right', 0, D, e, 't' + t / 100, '', 0]);
    return { fx, door: { left: [w[2] + 10, D - sd] } }; } },
  /* wet room: open shower between basin and WC, one floor drain */
  wet: { n: 'Wet room, open shower', set: ['sink', 'toilet', 'shower'], may: [], f(L, D, o) {
    const { std } = o, S = std.side.toilet; if (D < 1150 || D > 1500 || L < 1700 || L > 2700) return null; const w = pan(L, 1100, { sizes: o.sizes.toilet ? o.sizes : { toilet: 'hung' } }), cy = D - S, sl = r10(clamp(L * .33, S + 210, 1000)), zd = r10(Math.min(cy - w[1] / 2, D - 600)), zl = L - sl; if (zd < 550 || zl < 900) return null;
    return { fx: [['sink', 'top', 0, sl, counter(D, sl, 650), basin(sl, 1200, o), '', 0, bowl(sl, S)], ['shower', 'top', sl, zl, zd, 'wet', 'wet', 1], ['toilet', 'right', cy - w[1] / 2, w[1], w[2], w[0]]], door: { left: [510, D], bottom: [0, L - w[2]] }, pen: 5 }; } },
};
const REF = Object.keys(PLANS);

/* turn and mirror: canonical (x, y) in L × D to the room */
const DIR = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] }, WN = Object.keys(DIR);
function turner(k, m, L, D) { const p = (x, y) => { if (m) x = L - x; return k === 0 ? [x, y] : k === 1 ? [D - y, x] : k === 2 ? [L - x, D - y] : [y, L - x]; }, wall = w => { let [x, y] = DIR[w]; if (m) x = -x; const v = k === 0 ? [x, y] : k === 1 ? [-y, x] : k === 2 ? [-x, -y] : [y, -x]; return WN.find(q => DIR[q][0] === v[0] && DIR[q][1] === v[1]); }; return { p, wall }; }
function place(z, t, W, H, L, D) {
  const box = (wall, a, l, d) => wall === 'top' ? [a, 0, a + l, d] : wall === 'bottom' ? [a, D - d, a + l, D] : wall === 'left' ? [0, a, d, a + l] : [L - d, a, L, a + l], map = b => { const p = t.p(b[0], b[1]), q = t.p(b[2], b[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
  const fx = z.fx.map(([type, wall, a, l, d, vid, style, head, bowl]) => { const b = map(box(wall, a, l, d)), w = t.wall(wall), hz = isH(w), at = v => { const c = isH(wall) ? [v, 0] : [0, v], q = t.p(c[0], c[1]); return hz ? q[0] : q[1]; }, up = at(a + l) > at(a), f = { type, wall: w, x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], vid, style: style || '', end: type === 'shower' || type === 'bathtub' ? head === 2 ? 'both' : (head === 1) === up ? 'end' : 'start' : 'start' }; if (bowl != null) f.bx = Math.round(up ? bowl : l - bowl); return refreshFixture(f); });
  return { fx, part: z.part ? (q => ({ x: q[0], y: q[1], w: q[2] - q[0], h: q[3] - q[1] }))(map([z.part[0], z.part[1], z.part[0] + z.part[2], z.part[1] + z.part[3]])) : null };
}

/* pockets of floor too narrow for a person to stand in or a mop to reach. The strip beside a pan belongs to the pan */
function dead(fx, room) {
  const g = 560;
  const C = 50, n = 12, nx = Math.round(room.W / C), ny = Math.round(room.H / C), wetz = [], occ = new Uint8Array(nx * ny), fill = (r, v) => { for (let j = Math.max(0, Math.round(r[1] / C)); j < Math.min(ny, Math.round(r[3] / C)); j++) for (let i = Math.max(0, Math.round(r[0] / C)); i < Math.min(nx, Math.round(r[2] / C)); i++) occ[j * nx + i] = v; };
  for (const f of fx) { fill(f.r, 1); if (f.style === 'wet') { wetz.push(f.r); continue; } if (f.type === 'toilet' || f.type === 'urinal') { const h = isH(f.wall); fill(h ? [f.cx - g, f.r[1], f.cx + g, f.r[3]] : [f.r[0], f.cy - g, f.r[2], f.cy + g], 2); } } for (const r of wetz) fill(r, 2); for (const f of fx) if (f.style !== 'wet') fill(f.r, 1); if (room.part) fill([room.part.x, room.part.y, room.part.x + room.part.w, room.part.y + room.part.h], 1);
  const dp = new Uint8Array(nx * ny), ok = new Uint8Array(nx * ny); for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (occ[k] !== 1) dp[k] = i === nx - 1 || j === ny - 1 ? 1 : 1 + Math.min(dp[k + 1], dp[k + nx], dp[k + nx + 1]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (dp[j * nx + i] >= n) for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) ok[(j + b) * nx + i + a] = 1;
  const seen = new Uint8Array(nx * ny), out = []; for (let s = 0; s < nx * ny; s++) { if (occ[s] || ok[s] || seen[s]) continue; const q = [s]; seen[s] = 1; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let h = 0; h < q.length; h++) { const k = q[h], i = k % nx, j = (k / nx) | 0; x0 = Math.min(x0, i); x1 = Math.max(x1, i + 1); y0 = Math.min(y0, j); y1 = Math.max(y1, j + 1); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, w = v * nx + u; if (u >= 0 && v >= 0 && u < nx && v < ny && !occ[w] && !ok[w] && !seen[w]) { seen[w] = 1; q.push(w); } } } const area = q.length * C * C / 1e6; if (area >= .07 && Math.min(x1 - x0, y1 - y0) * C >= 100) out.push({ r: [x0 * C, y0 * C, x1 * C, y1 * C], area }); }
  return { list: out, area: Math.round(out.reduce((t, q) => t + q.area, 0) * 100) / 100 };
}

/** Best drawn plans for a room. opt: {sizes, lock: plan to stay with, sym, near: {type, x, y}, free: the door may slide, alts} */
function best(types, room, opt = {}) {
  if (room.acc || !types.length) return []; const has = t => types.includes(t), out = [], dw0 = room.door.width, std = E.stdOf(room);
  for (const id of REF) { const P = PLANS[id]; if (!P.set.every(has) || types.some(t => !P.set.includes(t) && !P.may.includes(t))) continue;
    for (let s = 0; s < 8; s++) { const k = s & 3, L = k & 1 ? room.H : room.W, D = k & 1 ? room.W : room.H, t = turner(k, s > 3, L, D), z = P.f(L, D, { std, dw: Math.min(dw0, 800), swing: room.door.swing, sizes: opt.sizes || {}, has }); if (!z) continue;
      for (const w of Object.keys(z.door)) { if (t.wall(w) !== room.door.wall) continue; const [a, b] = z.door[w], c = w === 'left' ? [[0, a], [0, b]] : [[a, D], [b, D]], hz = isH(room.door.wall), q = c.map(v => t.p(v[0], v[1])[hz ? 0 : 1]).sort((x, y) => x - y), Lw = hz ? room.W : room.H, dw = Math.min(dw0, Lw - 100), lo = Math.max(50, q[0]) + dw / 2, hi = Math.min(Lw - 50, q[1]) - dw / 2; if (hi < lo - 1) continue;
        const want = room.door.pos * Lw; for (const pos of new Set([clamp(want, lo, hi), ...(opt.free ? [lo, hi] : [])])) { const slid = Math.abs(pos - want); if (slid > 30 && !opt.free) continue; const door = { ...room.door, pos: pos / Lw }, pl = place(z, t, room.W, room.H, L, D), rm = { ...room, door, part: pl.part }, A = auditLayout(pl.fx, rm); if (A.issues.some(i => i.level === 'error')) continue;
        const dz = dead(pl.fx, rm); let sc = A.score * .5 - dz.area * 60 - slid * .02 - (z.pen || 0); const sh = pl.fx.find(f => f.type === 'shower'), sk = pl.fx.find(f => f.type === 'sink'); if (sh && sh.style !== 'wet') sc += clamp((sh.w * sh.h / 1e6 - .7) * 8, 0, 8); if (sk) { const h = isH(sk.wall), m = Math.max(sk.w, sk.h); sc += clamp((m - 500) / 100, 0, 6); if (rm.win && rm.win.wall === sk.wall) sc -= 5; } sc += clamp((A.clear - 700) / 100, 0, 5); if (id === 'split') sc -= 7; if (id === 'counter') sc += L < 1900 && L >= 1550 ? 2 : -2;
        if (opt.lock === id) sc += 40; if (opt.sym && opt.sym === id + s + w) sc += 25; if (opt.near) { const f = pl.fx.find(q => q.type === opt.near.type); if (!f) continue; const d = Math.hypot(f.cx - opt.near.x, f.cy - opt.near.y); if (d > 520 || f.wall !== opt.near.wall) continue; sc -= d * .08; }
        out.push({ fixtures: pl.fx, part: pl.part, door, score: sc, clear: A.clear, plan: id, sym: id + s + w, dead: dz.area, name: P.n }); } } } }
  out.sort((a, b) => b.score - a.score); const seen = new Set(), res = []; for (const q of out) { const k = opt.near ? q.sym : q.plan + (q.fixtures.map(f => f.wall[0]).join('')); if (seen.has(k)) continue; seen.add(k); res.push(q); if (res.length >= (opt.alts || 3)) break; } return res;
}
/** Close the leftovers of a plan found by the search: basin, cabinet and shower grow until they meet something. */
function fit(fx, room) {
  let list = fx.map(f => refreshFixture({ ...f })), errs = l => auditLayout(l, room).issues.filter(i => i.level === 'error').length, e0 = errs(list), d0 = dead(list, room).area;
  const grow = (i, side, by) => { const f = { ...list[i] }, h = isH(f.wall); if (side === 'lo') { if (h) { f.x -= by; f.w += by; } else { f.y -= by; f.h += by; } } else if (side === 'hi') { if (h) f.w += by; else f.h += by; } else { if (f.wall === 'top') f.h += by; if (f.wall === 'bottom') { f.y -= by; f.h += by; } if (f.wall === 'left') f.w += by; if (f.wall === 'right') { f.x -= by; f.w += by; } } if (f.x < -1 || f.y < -1 || f.x + f.w > room.W + 1 || f.y + f.h > room.H + 1) return null; const l = list.slice(); l[i] = refreshFixture(f); return l; };
  const CAP = { sink: 1600, shower: 1800, cabinet: 900 }; list.forEach((f0, i) => { const cap = CAP[f0.type]; if (!cap || f0.style === 'wet' || f0.style === 'quad') return; for (const side of f0.type === 'shower' ? ['lo', 'hi', 'out'] : ['lo', 'hi']) { let bestL = null; for (const by of [50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800]) { const f = list[i], len = isH(f.wall) ? f.w : f.h, dp = isH(f.wall) ? f.h : f.w; if (side === 'out' ? dp + by > 1200 : len + by > cap) break; const l = grow(i, side, by); if (!l || errs(l) > e0) continue; const d = dead(l, room).area; if (d < d0 - .02) { d0 = d; bestL = l; } } if (bestL) list = bestL; } const f = list[i]; if (f.type === 'sink') { const l = isH(f.wall) ? f.w : f.h; if (l >= 640 && f.vid !== 'dbl') f.vid = 'van'; } });
  return { fixtures: list, dead: d0 };
}
root.BathSchemes = { best, dead, fit, PLANS };
})(typeof self !== 'undefined' ? self : globalThis);
