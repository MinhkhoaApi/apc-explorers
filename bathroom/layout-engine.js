/* Bathroom layout engine for the Layout planner (no DOM; runs in a Web Worker and in the page).
   Units mm. Origin = inner top-left corner of the room, y down. Every fixture stands with its back on a wall.
   solveProgram(): keeps every fixture that still has its clearances, drops the least needed ones, swaps a bath for a shower.
   auditLayout(): measures any plan, also one dragged by hand. */
(function (root) {
'use strict';
/* Clearances. min = the page's common-practice values (600 in front, WC centre 400 from the side; above the IRC 21 in / 15 in);
   comfort = about the NKBA advice (30 in in front, 18 in to the side). acc = passage used for the accessible WC. */
const STANDARDS = {
  min: { passage: 600, front: { toilet: 600, sink: 600, shower: 600, bathtub: 600, washer: 600, cabinet: 600, urinal: 600 }, side: { toilet: 400, sink: 400, urinal: 400 } },
  comfort: { passage: 750, front: { toilet: 750, sink: 750, shower: 750, bathtub: 750, washer: 900, cabinet: 750, urinal: 750 }, side: { toilet: 450, sink: 450, urinal: 450 } },
};
const ACC = { square: 1400, passage: 800, side: 475 };

/* prio = what to keep first in a tight room; u = bonus for that size; opt = only when the user picks it */
const CATALOG = {
  toilet: { label: 'WC', prio: 100, variants: [
    { id: 'std', name: 'Close-coupled', w: 380, d: 700, u: 5 },
    { id: 'cmp', name: 'Compact', w: 360, d: 620, u: 0 },
    { id: 'hung', name: 'Wall-hung', w: 360, d: 550, u: 0, opt: 1 }] },
  sink: { label: 'Basin', prio: 90, variants: [
    { id: 'dbl', name: 'Double vanity', w: 1200, d: 500, u: 10, minArea: 6 },
    { id: 'van', name: 'Vanity', w: 800, d: 480, u: 8, minArea: 3.4 },
    { id: 'std', name: 'Standard', w: 550, d: 450, u: 5 },
    { id: 'cmp', name: 'Compact', w: 450, d: 360, u: 0 }] },
  shower: { label: 'Shower', prio: 80, variants: [
    { id: 'alc9', name: 'Wall to wall, glass front', d: 900, u: 11, style: 'alcove', span: [900, 1800] },
    { id: 'alc8', name: 'Wall to wall, glass front', d: 800, u: 8, style: 'alcove', span: [900, 1800] },
    { id: 'rec12', name: 'Glass corner', w: 1200, d: 900, u: 9, style: 'rect', minArea: 3.6 },
    { id: 'sq9', name: 'Glass corner', w: 900, d: 900, u: 5, style: 'rect' },
    { id: 'q9', name: 'Curved corner', w: 900, d: 900, u: 5, style: 'quad' },
    { id: 'q8', name: 'Curved corner', w: 800, d: 800, u: 1, style: 'quad' },
    { id: 'wet', name: 'Open, no screen', w: 800, d: 800, u: -26, style: 'wet' }] },
  bathtub: { label: 'Bathtub', prio: 60, variants: [
    { id: 't18', name: 'Large', w: 1800, d: 800, u: 8, minArea: 6 },
    { id: 't17', name: 'Standard', w: 1700, d: 750, u: 7 },
    { id: 't16', name: 'Standard', w: 1600, d: 700, u: 5 },
    { id: 't15', name: 'Compact', w: 1500, d: 700, u: 3 },
    { id: 't14', name: 'Compact', w: 1400, d: 700, u: 0 }] },
  washer: { label: 'Washer', prio: 40, variants: [
    { id: 'std', name: 'Standard', w: 600, d: 600, u: 3 },
    { id: 'slim', name: 'Slim', w: 600, d: 450, u: 0 }] },
  cabinet: { label: 'Cabinet', prio: 20, variants: [
    { id: 'lg', name: 'Large', w: 900, d: 400, u: 5, minArea: 5 },
    { id: 'std', name: 'Standard', w: 600, d: 350, u: 3 },
    { id: 'cmp', name: 'Compact', w: 400, d: 350, u: 0 }] },
  urinal: { label: 'Urinal', prio: 10, variants: [{ id: 'std', name: 'Wall-hung', w: 360, d: 330, u: 0 }] },
};
const ORDER = ['bathtub', 'shower', 'toilet', 'washer', 'cabinet', 'sink', 'urinal'];
const TALL = { shower: 1, cabinet: 1 };
const WET_SERVICE = { toilet: 1, sink: 1, urinal: 1, washer: 1, shower: 1, bathtub: 1 };
const stdOf = room => { const b = STANDARDS[room.level || 'min']; return room.acc ? { ...b, passage: Math.max(b.passage, ACC.passage) } : b; };
const OPP = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const WALLS = ['top', 'right', 'bottom', 'left'];
const CELL = 50;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isH = wall => wall === 'top' || wall === 'bottom';

/** Room rectangle [x0,y0,x1,y1] from wall coordinates: along the wall [a, a+w], depth d. */
function wallRect(wall, a, w, d, W, H) {
  if (wall === 'top') return [a, 0, a + w, d];
  if (wall === 'bottom') return [a, H - d, a + w, H];
  if (wall === 'left') return [0, a, d, a + w];
  return [W - d, a, W, a + w];
}
const hit = (p, q) => p[0] < q[2] - 1 && p[2] > q[0] + 1 && p[1] < q[3] - 1 && p[3] > q[1] + 1;

/** Fixture from its box, with its access zones (one clear zone in `acc` is enough). */
function mkFixture(type, wall, x, y, w, h, opt = {}) {
  const f = { type, wall, x, y, w, h, vid: opt.vid || 'custom', style: opt.style || '', end: opt.end || 'start' };
  if (type === 'shower' && !f.style) f.style = 'quad';
  return refreshFixture(f);
}
function refreshFixture(f) {
  const { x, y, w, h, wall, type } = f;
  f.r = [x, y, x + w, y + h];
  const horiz = isH(wall);
  const a0 = horiz ? x : y, len = horiz ? w : h, a1 = a0 + len;
  const front = wall === 'top' ? y + h : wall === 'bottom' ? y : wall === 'left' ? x + w : x;
  const mid = a0 + ((type === 'sink' || type === 'shower' && f.end === 'both') && f.bx > 0 && f.bx < len ? f.bx : len / 2);
  const acc = [];
  const add = (dirWall, o, s0, s1) => acc.push({ dir: dirWall, o, s0, s1 });
  if (type === 'bathtub') {
    const z = Math.min(700, len);
    add(wall, front, a0, a0 + z);
    add(wall, front, mid - z / 2, mid + z / 2);
    add(wall, front, a1 - z, a1);
  } else if (type === 'shower') {
    const z = 600;
    if (f.style === 'alcove') {
      if (f.end !== 'end') add(wall, front, a1 - z, a1); if (f.end !== 'start') add(wall, front, a0, a0 + z); if (f.end === 'both') add(wall, front, mid - z / 2, mid + z / 2);
    } else {
      // Front: opening at the end away from the corner; side entry only for curved and open showers
      if (f.end === 'start') add(wall, front, a1 - z, a1); else add(wall, front, a0, a0 + z);
      if (f.style !== 'rect') {
        const depth0 = horiz ? y : x, depth1 = depth0 + (horiz ? h : w);
        const s = (wall === 'top' || wall === 'left') ? [depth1 - z, depth1] : [depth0, depth0 + z];
        const sideDir = horiz ? (f.end === 'start' ? 'left' : 'right') : (f.end === 'start' ? 'top' : 'bottom');
        add(sideDir, f.end === 'start' ? a1 : a0, s[0], s[1]);
      }
    }
  } else {
    const z = Math.max(600, Math.min(len, 900));
    const zz = type === 'washer' || type === 'cabinet' ? len : Math.min(z, Math.max(600, len));
    add(wall, front, mid - zz / 2, mid + zz / 2);
  }
  f.acc = acc;
  f.cx = type === 'sink' && horiz ? mid : x + w / 2; f.cy = type === 'sink' && !horiz ? mid : y + h / 2;
  return f;
}

/** Clear depth (mm) from the front edge to the first obstacle. */
function castDepth(a, bodies, self, W, H) {
  const { dir, o, s0, s1 } = a;
  const lim = isH(dir) ? W : H;
  if (s0 < -1 || s1 > lim + 1) return 0;
  let d = dir === 'top' ? H - o : dir === 'bottom' ? o : dir === 'left' ? W - o : o;
  for (const b of bodies) {
    if (b === self || b.style === 'wet') continue;
    const r = b.r;
    if (isH(dir)) {
      if (r[0] >= s1 - 1 || r[2] <= s0 + 1) continue;
      if (dir === 'top') { if (r[3] > o + 1) d = Math.min(d, r[1] - o); }
      else if (r[1] < o - 1) d = Math.min(d, o - r[3]);
    } else {
      if (r[1] >= s1 - 1 || r[3] <= s0 + 1) continue;
      if (dir === 'left') { if (r[2] > o + 1) d = Math.min(d, r[0] - o); }
      else if (r[0] < o - 1) d = Math.min(d, o - r[2]);
    }
  }
  return Math.max(0, d);
}
function frontDepth(f, bodies, W, H) {
  let best = 0;
  for (const a of f.acc) best = Math.max(best, castDepth(a, bodies, f, W, H));
  return best;
}
/** Distance from the fixture centre to the wall or fixture on each side. */
function sideDist(f, bodies, W, H) {
  const hz = isH(f.wall);
  const c = hz ? f.cx : f.cy;
  let lo = c, hi = (hz ? W : H) - c;
  const [d0, d1] = hz ? [f.r[1], f.r[3]] : [f.r[0], f.r[2]];
  for (const b of bodies) {
    if (b === f || b.style === 'wet') continue;
    const [e0, e1] = hz ? [b.r[1], b.r[3]] : [b.r[0], b.r[2]];
    if (e0 >= d1 - 1 || e1 <= d0 + 1) continue;
    const [s0, s1] = hz ? [b.r[0], b.r[2]] : [b.r[1], b.r[3]];
    const m = (s0 + s1) / 2;
    if (m <= c) lo = Math.min(lo, c - s1); else hi = Math.min(hi, s0 - c);
  }
  return [lo, hi];
}

/** Door position and the zone kept free of fixtures (leaf swing, or 600 landing for an outward door). */
function doorGeom(door, W, H) {
  const L = isH(door.wall) ? W : H;
  const w = Math.min(door.width, L - 100);
  const a = clamp(Math.round((L * door.pos - w / 2) / 10) * 10, 50, Math.max(50, L - w - 50));
  const keep = wallRect(door.wall, a, w, door.swing === 'in' ? w : 600, W, H);
  const strip = wallRect(door.wall, a, w, isH(door.wall) ? H : W, W, H);
  const c = a + w / 2;
  const p = door.wall === 'top' ? [c, 0] : door.wall === 'bottom' ? [c, H] : door.wall === 'left' ? [0, c] : [W, c];
  return { a, w, keep, strip, p, L };
}
function windowGeom(win, W, H) {
  if (!win) return null;
  const L = isH(win.wall) ? W : H;
  const w = Math.min(win.width, L - 200);
  const a = clamp(Math.round((L * win.pos - w / 2) / 10) * 10, 100, Math.max(100, L - w - 100));
  return { a, w, wall: win.wall };
}

/** Circulation grid: a `passage` square must be able to walk from the door to every fixture. */
function circulation(fixtures, dg, doorWall, W, H, passage) {
  const nx = Math.round(W / CELL), ny = Math.round(H / CELL);
  const n = Math.round(passage / CELL);
  const occ = new Uint8Array(nx * ny);
  for (const f of fixtures) {
    if (f.style === 'wet') continue;
    const x0 = Math.max(0, Math.ceil(f.r[0] / CELL - 0.5)), x1 = Math.min(nx, Math.ceil(f.r[2] / CELL - 0.5));
    const y0 = Math.max(0, Math.ceil(f.r[1] / CELL - 0.5)), y1 = Math.min(ny, Math.ceil(f.r[3] / CELL - 0.5));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) occ[j * nx + i] = 1;
  }
  // dp[j,i] = side of the largest free square with its top-left corner at (i,j)
  const dp = new Uint8Array(nx * ny);
  let big = 0, bi = 0, bj = 0;
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const k = j * nx + i;
    if (occ[k]) continue;
    const v = (i === nx - 1 || j === ny - 1) ? 1 : 1 + Math.min(dp[k + 1], dp[k + nx], dp[k + nx + 1]);
    dp[k] = v;
    if (v > big) { big = v; bi = i; bj = j; }
  }
  const seen = new Uint8Array(nx * ny), q = [];
  const push = (i, j) => {
    if (i < 0 || j < 0 || i >= nx || j >= ny) return;
    const k = j * nx + i;
    if (!seen[k] && dp[k] >= n) { seen[k] = 1; q.push(k); }
  };
  const c = dg.a + dg.w / 2, s = Math.round((c - passage / 2) / CELL);
  const slack = Math.max(1, Math.floor((dg.w - passage) / 2 / CELL) + 1);
  const lim = isH(doorWall) ? nx - n : ny - n;
  for (let t = -slack; t <= slack; t++) {
    const u = clamp(s + t, 0, Math.max(0, lim));
    if (doorWall === 'top') push(u, 0);
    else if (doorWall === 'bottom') push(u, ny - n);
    else if (doorWall === 'left') push(0, u);
    else push(nx - n, u);
  }
  for (let h = 0; h < q.length; h++) {
    const k = q[h], i = k % nx, j = (k / nx) | 0;
    push(i + 1, j); push(i - 1, j); push(i, j + 1); push(i, j - 1);
  }
  const reach = f => {
    for (const a of f.acc) {
      const dep = 400;
      const z = a.dir === 'top' ? [a.s0, a.o, a.s1, a.o + dep] : a.dir === 'bottom' ? [a.s0, a.o - dep, a.s1, a.o]
        : a.dir === 'left' ? [a.o, a.s0, a.o + dep, a.s1] : [a.o - dep, a.s0, a.o, a.s1];
      const i0 = Math.max(0, Math.floor(z[0] / CELL) - n + 3), i1 = Math.min(nx - 1, Math.ceil(z[2] / CELL) - 3);
      const j0 = Math.max(0, Math.floor(z[1] / CELL) - n + 3), j1 = Math.min(ny - 1, Math.ceil(z[3] / CELL) - 3);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (seen[j * nx + i]) return true;
    }
    return false;
  };
  return {
    clear: big * CELL,
    clearAt: [(bi + big / 2) * CELL, (bj + big / 2) * CELL],
    entry: q.length > 0,
    reach,
  };
}

/** Score of one position: design rules about the door, the window and the corners. */
function placeScore(f, env) {
  const { W, H, dg, wg, prev } = env;
  const diag = Math.hypot(W, H);
  const far = Math.hypot(f.cx - dg.p[0], f.cy - dg.p[1]) / diag;
  const inView = hit(f.r, dg.strip);
  let onWin = false;
  if (wg && wg.wall === f.wall) {
    const [a, b] = isH(f.wall) ? [f.r[0], f.r[2]] : [f.r[1], f.r[3]];
    onWin = a < wg.a + wg.w - 20 && b > wg.a + 20;
  }
  let s = f.u || 0;
  switch (f.type) {
    case 'toilet': case 'urinal': s += 10 * far - (inView ? 14 : 0); break;
    case 'sink': s += 9 * (1 - far) + (inView ? 4 : 0) - (onWin ? 12 : 0); break;
    case 'shower': s += (f.style === 'wet' && hit(f.r, dg.keep) ? -10 : 0) + 14 * far - (onWin ? 12 : 0) - (inView ? 3 : 0); break;
    case 'bathtub': s += 11 * far + (onWin ? 4 : 0) - (inView && f.wall !== OPP[env.doorWall] ? 5 : 0); break;
    case 'washer': s += 3 * (1 - far) - (inView ? 5 : 0); break;
    case 'cabinet': s += 5 * (1 - far) - (onWin ? 18 : 0) - (inView ? 5 : 0); break;
  }
  if (f.type === 'washer' || f.type === 'cabinet') {
    const L = isH(f.wall) ? W : H, a0 = isH(f.wall) ? f.r[0] : f.r[1], a1 = isH(f.wall) ? f.r[2] : f.r[3];
    if (a0 < 1 || a1 > L - 1) s += 6;
  }
  // Stay close to the current plan, so fixtures slide along their walls instead of jumping
  const p = prev && prev[f.type];
  if (p) {
    if (p.wall === f.wall) s += 16 * env.stick;
    s -= 14 * env.stick * (Math.abs(p.u - f.cx / W) + Math.abs(p.v - f.cy / H));
    if (p.vid === f.vid) s += 2;
  }
  return s;
}

/** Every valid position of one fixture type on the four walls. */
function genCandidates(type, env) {
  const { W, H, std, pin, sizes } = env;
  const area = W * H / 1e6;
  const out = [];
  const locked = pin && pin[type];
  const put = (v, wall, a, w, d, end) => {
    const r = wallRect(wall, a, w, d, W, H);
    if (r[0] < -1 || r[1] < -1 || r[2] > W + 1 || r[3] > H + 1) return;
    const f = mkFixture(type, wall, r[0], r[1], r[2] - r[0], r[3] - r[1], { vid: v.id, style: v.style, end });
    f.u = v.u;
    if (type !== 'shower' && type !== 'bathtub' && std.side[type]) {
      const c = a + w / 2, L = isH(wall) ? W : H, m = std.side[type];
      if (c < m - 1 || L - c < m - 1) return;
    }
    f.acc0 = f.acc.map(q => castDepth(q, [], f, W, H));
    if (Math.max(...f.acc0) < std.front[type] - 1) return;
    out.push(f);
  };
  if (locked) {
    const f = locked, L = isH(f.wall) ? W : H;
    const w = isH(f.wall) ? f.w : f.h, d = isH(f.wall) ? f.h : f.w;
    const a = f.anchor === 'end' ? L - w - f.off : f.off;
    if (a >= 0 && a + w <= L) put({ id: f.vid, style: f.style, u: 0 }, f.wall, a, w, d, f.end);
    return out;
  }
  if (env.acc && type === 'toilet') {
    // Accessible WC: centre 475 from a side wall, so a fixed grab bar fits within reach
    const v = CATALOG.toilet.variants.find(k => k.id === (sizes && sizes.toilet || 'std'));
    for (const wall of WALLS) { const L = isH(wall) ? W : H; put(v, wall, ACC.side - v.w / 2, v.w, v.d, 'start'); put(v, wall, L - ACC.side - v.w / 2, v.w, v.d, 'end'); }
    return out;
  }
  for (const v of CATALOG[type].variants) {
    // With a bath in the room, never squeeze an open shower into the walkway
    if (v.style === 'wet' && env.noWet && !(sizes && sizes[type])) continue;
    if (sizes && sizes[type] ? sizes[type] !== v.id : v.opt) continue;
    if (!(sizes && sizes[type]) && v.minArea && area < v.minArea) continue;
    for (const wall of WALLS) {
      const L = isH(wall) ? W : H;
      if (v.span) {
        if (L >= v.span[0] && L <= v.span[1]) put(v, wall, 0, L, v.d, 'both');
        continue;
      }
      if (v.w > L) continue;
      if (type === 'bathtub') {
        // The bath stays in the corner; a gap up to 250 mm becomes a tiled ledge
        put(v, wall, 0, v.w, v.d, 'start');
        if (L - v.w > 1) put(v, wall, L - v.w, v.w, v.d, 'end');
        continue;
      }
      if (type === 'shower') {
        put(v, wall, 0, v.w, v.d, 'start');
        put(v, wall, L - v.w, v.w, v.d, 'end');
        continue;
      }
      const m = std.side[type] ? Math.max(0, std.side[type] - v.w / 2) : 0;
      const hi = L - v.w - m;
      if (hi < m) { if (hi > m - 30 && hi >= 0) put(v, wall, (L - v.w) / 2, v.w, v.d, 'start'); continue; }
      const step = L > 2600 ? 100 : 50;
      const seen = new Set();
      const at = a => { const k = Math.round(a); if (k >= m - 1 && k <= hi + 1 && !seen.has(k)) { seen.add(k); put(v, wall, k, v.w, v.d, 'start'); } };
      for (let a = m; a <= hi; a += step) at(a);
      for (let a = hi; a >= m; a -= step) at(a);
    }
  }
  return out;
}

/** 1400 x 1400 clear square straight in front of the WC (QCVN 10:2024/BXD 2.5.5.4), free of fixtures and of an inward door swing. */
function accSquare(f, bodies, W, H, swing) {
  const q = ACC.square, hz = isH(f.wall), c = hz ? f.cx : f.cy, L = hz ? W : H;
  const o = f.wall === 'top' ? f.r[3] : f.wall === 'bottom' ? f.r[1] - q : f.wall === 'left' ? f.r[2] : f.r[0] - q;
  if (o < -1 || o + q > (hz ? H : W) + 1) return null;
  for (let a = Math.max(0, c + 190 - q); a <= Math.min(L - q, c - 190) + 1; a += 25) {
    const r = hz ? [a, o, a + q, o + q] : [o, a, o + q, a + q];
    if (swing && hit(r, swing)) continue;
    if (!bodies.some(b => b !== f && b.style !== 'wet' && hit(b.r, r))) return r;
  }
  return null;
}
const accOk = (list, env) => { const t = list.find(f => f.type === 'toilet'); return !t || !!accSquare(t, list, env.W, env.H, env.swing); };
/** castDepth for a single obstacle. */
function castOne(a, r, d) {
  const o = a.o;
  if (a.dir === 'top' || a.dir === 'bottom') {
    if (r[0] >= a.s1 - 1 || r[2] <= a.s0 + 1) return d;
    if (a.dir === 'top') return r[3] > o + 1 ? Math.min(d, r[1] - o) : d;
    return r[1] < o - 1 ? Math.min(d, o - r[3]) : d;
  }
  if (r[1] >= a.s1 - 1 || r[3] <= a.s0 + 1) return d;
  if (a.dir === 'left') return r[2] > o + 1 ? Math.min(d, r[0] - o) : d;
  return r[0] < o - 1 ? Math.min(d, o - r[2]) : d;
}
/** Is the plan still valid with c added? nd.dep keeps the clear depth of every access zone so far. */
function tryAdd(nd, c, env) {
  const list = nd.list, n = list.length, r = c.r;
  for (let i = 0; i < n; i++) {
    const q = list[i].r;
    if (r[0] < q[2] - 1 && r[2] > q[0] + 1 && r[1] < q[3] - 1 && r[3] > q[1] + 1) return null;
  }
  const { W, H, std } = env;
  // access zones of c
  const need = std.front[c.type] - 1;
  const own = [];
  let ok = false;
  for (let k = 0; k < c.acc.length; k++) {
    let d = c.acc0[k];
    for (let i = 0; i < n && d >= need; i++) if (list[i].style !== 'wet') d = castOne(c.acc[k], list[i].r, d);
    own.push(d); if (d >= need) ok = true;
  }
  if (!ok) return null;
  // does c block the fixtures already placed?
  const dep = [];
  const wet = c.style === 'wet';
  for (let i = 0; i < n; i++) {
    const f = list[i], p = nd.dep[i];
    if (wet) { dep.push(p); continue; }
    const m = std.front[f.type] - 1;
    let good = false, ch = p;
    for (let k = 0; k < p.length; k++) {
      const d = p[k] < m ? p[k] : castOne(f.acc[k], r, p[k]);
      if (d !== p[k]) { if (ch === p) ch = p.slice(); ch[k] = d; }
      if (d >= m) good = true;
    }
    if (!good) return null;
    dep.push(ch);
  }
  const all = [...list, c];
  for (const f of all) {
    const m = std.side[f.type];
    if (!m) continue;
    const [lo, hi] = sideDist(f, all, W, H);
    if (lo < m - 1 || hi < m - 1) return null;
  }
  if (env.acc && !accOk(all, env)) return null;
  dep.push(own);
  return { list: all, dep };
}

/** Walls that carry pipes; a bath or shower in a corner shares whichever wall is already wet. */
function wetWalls(list, W, H) {
  const walls = new Set();
  for (const f of list) if (WET_SERVICE[f.type] && f.type !== 'shower' && f.type !== 'bathtub') walls.add(f.wall);
  for (const f of list) if (f.type === 'shower' || f.type === 'bathtub') {
    const t = [];
    if (f.r[0] < 1) t.push('left'); if (f.r[1] < 1) t.push('top');
    if (f.r[2] > W - 1) t.push('right'); if (f.r[3] > H - 1) t.push('bottom');
    if (!t.some(w => walls.has(w))) walls.add(t[0] || f.wall);
  }
  return [...walls];
}

/** Whole-plan score: comfort, grouped plumbing, open floor, awkward gaps, centring. */
function layoutScore(list, env, circ) {
  const { W, H } = env, cf = STANDARDS.comfort, mn = STANDARDS.min;
  let s = 0;
  for (const f of list) {
    s += f.s != null ? f.s : placeScore(f, env);
    const d = frontDepth(f, list, W, H), m = mn.front[f.type], c = cf.front[f.type];
    s += 14 * clamp((d - m) / (c - m), 0, 1);
    const hz = isH(f.wall), L = hz ? W : H;
    const half = (hz ? f.w : f.h) / 2;
    const [l, r] = sideDist(f, list, W, H);
    if (f.type === 'toilet' || f.type === 'urinal') {
      s += 8 * clamp((Math.min(l, r) - mn.side[f.type]) / 50, 0, 1);
      if (l + r <= 1100) s -= Math.abs(l - r) / 100 * 1.6;
      else s -= Math.abs(Math.min(l, r) - cf.side[f.type]) / 100 * 1.8;
    } else if (f.type === 'sink') {
      s += 5 * clamp((Math.min(l, r) - mn.side[f.type]) / 50, 0, 1);
      if (l + r <= half * 2 + 500) s -= Math.abs(l - r) / 100 * 1.2;
      else s -= Math.min(6, Math.max(0, Math.min(l, r) - half - 150) / 100 * 1.2);
    } else {
      for (const g of [l - half, r - half]) if (g > 10 && g < 150) s -= f.type === 'bathtub' ? 1.5 : 5;
    }
  }
  s -= 9 * Math.max(0, wetWalls(list, W, H).length - 1);
  if (circ) s += 16 * clamp((circ.clear - 600) / 900, 0, 1);
  return s;
}

/** Beam search for the best plans with all `types`. Returns up to `alts` different ones [{fixtures, door, score, clear}], or []. */
function solve(types, room, opt = {}) {
  const { W, H, door, win } = room;
  const std = stdOf(room);
  const beam = opt.beam || 160, alts = opt.alts || 1;
  const order = ORDER.filter(t => types.includes(t)).sort((a, b) => ((opt.pin && opt.pin[b]) ? 1 : 0) - ((opt.pin && opt.pin[a]) ? 1 : 0));
  const L = isH(door.wall) ? W : H;
  const roots = [];
  const poss = [door.pos];
  if (door.auto) {
    const w = Math.min(door.width, L - 100), e = (100 + w / 2) / L;
    for (const p of [e, 1 - e, 0.5, 0.3, 0.7]) if (p > 0 && p < 1 && !poss.some(q => Math.abs(q - p) * L < 60)) poss.push(p);
  }
  for (const pos of poss) {
    const d = { ...door, pos };
    const dg = doorGeom(d, W, H);
    roots.push({ d, env: { W, H, std, dg, wg: windowGeom(win, W, H), doorWall: door.wall, prev: opt.prev, pin: opt.pin, sizes: opt.sizes, stick: opt.stick || 1, noWet: types.includes('bathtub'), acc: !!room.acc, swing: door.swing === 'in' ? dg.keep : null },
      bonus: opt.prev || pos === door.pos ? -12 * Math.abs(pos - door.pos) * (opt.prev ? 1 : 0.3) : 0 });
  }
  let nodes = roots.map((r, i) => ({ list: [], dep: [], s: r.bonus, ri: i, sig: '' }));
  const base = {};
  for (const t of order) base[t] = genCandidates(t, roots[0].env);
  for (const r of roots) {
    r.c = {};
    for (const t of order) {
      const arr = [];
      for (const f of base[t]) {
        if (hit(f.r, r.env.dg.keep) && !(f.style === 'wet' && door.swing === 'out')) continue;
        const g = Object.assign({}, f);
        g.s = placeScore(g, r.env);
        arr.push(g);
      }
      arr.sort((a, b) => b.s - a.s);
      r.c[t] = arr;
    }
  }
  for (const t of order) {
    const next = [];
    for (const nd of nodes) {
      const env = roots[nd.ri].env;
      let kept = 0;
      const perWall = {};
      for (const c of roots[nd.ri].c[t]) {
        const k = c.wall + c.vid;
        if ((perWall[k] || 0) >= (opt.per || 5)) continue;
        const add = tryAdd(nd, c, env);
        if (!add) continue;
        perWall[k] = (perWall[k] || 0) + 1;
        next.push({ list: add.list, dep: add.dep, s: nd.s + c.s, ri: nd.ri, sig: nd.sig + c.wall[0] + (t === 'shower' || t === 'bathtub' ? c.end[0] + c.vid : '') });
        if (++kept > 40) break;
      }
    }
    if (!next.length) return [];
    next.sort((a, b) => b.s - a.s);
    let blocked = 0;
    const cap = {}, lim = Math.max(3, Math.round(beam / 16));
    nodes = [];
    for (const nd of next) {
      const k = nd.ri + nd.sig;
      if ((cap[k] || 0) >= lim) continue;
      if (nd.list.length >= 3 || nd.list.length === order.length) {
        // More fixtures only narrow the path, so drop blocked branches early
        const env = roots[nd.ri].env;
        nd.circ = circulation(nd.list, env.dg, env.doorWall, W, H, std.passage);
        if (!nd.circ.entry || !nd.list.every(nd.circ.reach)) { if (++blocked > beam * 4) break; continue; }
      }
      cap[k] = (cap[k] || 0) + 1;
      nodes.push(nd);
      if (nodes.length >= beam) break;
    }
  }
  const res = [];
  for (const nd of nodes) nd.q = layoutScore(nd.list, roots[nd.ri].env, null) + roots[nd.ri].bonus;
  nodes.sort((a, b) => b.q - a.q);
  for (const nd of nodes) {
    const circ = nd.circ;
    res.push({ fixtures: nd.list, door: roots[nd.ri].d, score: nd.q + 16 * clamp((circ.clear - 600) / 900, 0, 1), sig: nd.sig, clear: circ.clear });
  }
  res.sort((a, b) => b.score - a.score);
  const out = [], sigs = new Set();
  for (const r of res) {
    const k = r.fixtures.map(f => f.type[0] + f.wall[0] + (f.type === 'shower' || f.type === 'bathtub' ? f.end[0] : '')).join('');
    if (sigs.has(k)) continue;
    sigs.add(k); out.push(r);
    if (out.length >= alts) break;
  }
  return out;
}
/** With `strong`: search wider before deciding that the room is too small. */
function solveRetry(types, room, opt) {
  const r = solve(types, room, opt);
  if (r.length || !opt.strong) return r;
  return solve(types, room, { ...opt, beam: opt.strong, per: 14 });
}

/** Keep all wanted fixtures if they fit; otherwise keep the most needed ones, and swap a bath that no longer fits for a shower. */
function solveProgram(wanted, room, opt = {}) {
  const full = solveRetry(wanted, room, opt);
  if (full.length) return { plans: full, dropped: [], swapped: null };
  const byPrio = [...wanted].sort((a, b) => ((opt.pin && opt.pin[b]) ? 1 : 0) - ((opt.pin && opt.pin[a]) ? 1 : 0) || CATALOG[b].prio - CATALOG[a].prio);
  let kept = [], best = [], swapped = null;
  const dropped = [];
  for (const t of byPrio) {
    let r = solveRetry([...kept, t], room, opt);
    if (r.length) { kept.push(t); best = r; continue; }
    if (t === 'bathtub' && !wanted.includes('shower')) {
      r = solveRetry([...kept, 'shower'], room, opt);
      if (r.length) { kept.push('shower'); best = r; swapped = { from: 'bathtub', to: 'shower' }; }
    }
    dropped.push(t);
  }
  return { plans: best.length ? best : [{ fixtures: [], door: { ...room.door }, score: 0, clear: 0 }], dropped, swapped };
}

/** Smallest value (mm) of side `key` ('W' | 'H') that has room for `types`, or null. */
function growthFor(types, room, opt, key, max) {
  for (const d of [100, 200, 300, 400, 600, 800, 1000]) {
    const v = Math.ceil((room[key] + d) / 50) * 50;
    if (v > max) return null;
    if (solve(types, { ...room, [key]: v }, { ...opt, beam: 160 }).length) return v;
  }
  return null;
}
/** Measure any plan. issues: {level, code, types, a, b}; the page turns the codes into text. */
function auditLayout(fixtures, room) {
  const { W, H, door, win } = room;
  const std = stdOf(room), cf = STANDARDS.comfort;
  const dg = doorGeom(door, W, H), wg = windowGeom(win, W, H);
  /* a short dividing wall stands in the way like a fixture */
  const pt = room.part, wall_ = pt ? [...fixtures, { type: 'part', style: '', wall: '', r: [pt.x, pt.y, pt.x + pt.w, pt.y + pt.h] }] : fixtures;
  const circ = circulation(wall_, dg, door.wall, W, H, std.passage);
  const items = [], issues = [], hurt = {};
  let pts = 100;
  const bad = (code, types, cost, a, b) => {
    issues.push({ level: 'error', code, types, a, b });
    const k = types[types.length - 1] || 'entry';
    if (cost > (hurt[k] || 0)) { pts -= cost - (hurt[k] || 0); hurt[k] = cost; }
  };
  const warn = (code, types, cost = 4) => { issues.push({ level: 'warn', code, types }); pts -= cost; };
  for (let i = 0; i < fixtures.length; i++) for (let j = i + 1; j < fixtures.length; j++) {
    const a = fixtures[i], b = fixtures[j];
    const ox = Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0]), oy = Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]);
    if (ox > 5 && oy > 5) bad('overlap', [a.type, b.type], 25);
  }
  for (const f of fixtures) {
    const it = { type: f.type, ok: true, comfy: true, front: Math.round(frontDepth(f, wall_, W, H)), frontMin: std.front[f.type], side: null, sideMin: std.side[f.type] || null };
    if (hit(f.r, dg.keep) && !(f.style === 'wet' && door.swing === 'out')) { it.ok = false; bad(door.swing === 'in' ? 'swing' : 'entry', [f.type], 20); }
    if (it.front < it.frontMin - 1) { it.ok = false; bad('front', [f.type], 14, it.front, it.frontMin); }
    else if (it.front < cf.front[f.type] - 1) it.comfy = false;
    if (it.sideMin) {
      it.side = Math.round(Math.min(...sideDist(f, wall_, W, H)));
      if (it.side < it.sideMin - 1) { it.ok = false; bad('side', [f.type], 10, it.side, it.sideMin); }
      else if (it.side < cf.side[f.type] - 1) it.comfy = false;
    }
    if (it.ok && circ.entry && !circ.reach(f)) { it.ok = false; bad('path', [f.type], 14, std.passage); }
    if (!it.comfy && it.ok) pts -= 2;
    if (TALL[f.type] && wg && wg.wall === f.wall) {
      const [a, b] = isH(f.wall) ? [f.r[0], f.r[2]] : [f.r[1], f.r[3]];
      if (a < wg.a + wg.w - 20 && b > wg.a + 20) warn('window', [f.type]);
    }
    if (f.type === 'toilet' && hit(f.r, dg.strip)) warn('view', [f.type]);
    if (f.style === 'wet') warn('wet', [f.type]);
    items.push(it);
  }
  if (pt && hit([pt.x, pt.y, pt.x + pt.w, pt.y + pt.h], dg.keep)) bad('narrow', [], 14, std.passage);
  else if (!circ.entry && fixtures.length) bad('narrow', [], 14, std.passage);
  const wc = fixtures.find(f => f.type === 'toilet');
  const square = room.acc && wc ? accSquare(wc, fixtures, W, H, door.swing === 'in' ? dg.keep : null) : null;
  if (room.acc && wc && !square) bad('square', ['toilet'], 25);
  return { items, issues, score: clamp(Math.round(pts), 0, 100), clear: circ.clear, clearAt: circ.clearAt, dg, wg, square, passage: std.passage, wetWalls: wetWalls(fixtures, W, H) };
}
const snapshotPrev = (fixtures, W, H) => Object.fromEntries(fixtures.map(f => [f.type, { wall: f.wall, u: f.cx / W, v: f.cy / H, vid: f.vid }]));

/** Smallest room (by area) that keeps every fixture of `types`: walk the edge between sizes that work and sizes that do not. */
function smallestRoom(types, room, sizes, lim) {
  const fits = (W, H) => solve(types, { ...room, W, H, door: { ...room.door, pos: .5, auto: true } }, { sizes, beam: 110, per: 8 }).length > 0;
  let best = null, H = lim.H[1];
  for (let W = lim.W[0]; W <= lim.W[1]; W += 100) {
    if (best && W * lim.H[0] >= best.W * best.H) break;
    if (!fits(W, H)) continue;
    while (H - 100 >= lim.H[0] && fits(W, H - 100)) H -= 100;
    // skip long corridors: an architect would not draw a WC more than 2.4 times as deep as it is wide
    if (Math.max(W, H) / Math.min(W, H) <= 2.4 && (!best || W * H < best.W * best.H)) best = { W, H };
  }
  if (!best) return null;
  // The quick walk can miss compact plans, so look below its area again with the wide search
  const deep = (W, H) => solveRetry(types, { ...room, W, H, door: { ...room.door, pos: .5, auto: true } }, { sizes, beam: 160, strong: 700 }).length > 0;
  const floor = types.reduce((a, t) => a + Math.min(...CATALOG[t].variants.map(v => (v.w || 900) * v.d)), 0) + 600 * 600;
  for (let W = lim.W[0]; W <= lim.W[1]; W += 100) {
    let miss = 0;
    for (let H = Math.ceil(best.W * best.H / W / 100) * 100 - 100; H >= lim.H[0] && miss < 5; H -= 100) {
      if (Math.max(W, H) / Math.min(W, H) > 2.4) { if (H < W) break; continue; }
      if (W * H < floor) break;
      if (W * H < best.W * best.H && deep(W, H)) { best = { W, H }; miss = 0; } else miss++;
    }
  }
  for (const k of ['W', 'H']) { const t = { ...best, [k]: best[k] - 50 }; if (t[k] >= lim[k][0] && deep(t.W, t.H)) best = t; }
  return best;
}

const OPS = { program: solveProgram, solve: solveRetry, grow: growthFor, smallest: smallestRoom };
root.BathEngine = { stdOf, STANDARDS, ACC, CATALOG, WALLS, OPS, clamp, isH, hit, wallRect, mkFixture, refreshFixture, castDepth, doorGeom, windowGeom, auditLayout, snapshotPrev, wetWalls };
if (typeof document === 'undefined' && typeof root.postMessage === 'function') root.onmessage = e => {
  const m = e.data;
  try { root.postMessage({ id: m.id, out: OPS[m.op](...m.args) }); } catch (x) { root.postMessage({ id: m.id, err: String(x) }); }
};
})(typeof self !== 'undefined' ? self : globalThis);
