/* Three meals a day for a family: dishes, week, cooking clock, shopping. No DOM, so it runs in Node too. */
(root => {
'use strict';
/* ingredients: name, shop group, where it is kept */
const ING = { rice: ['Uncooked rice', 'dry'], noodle: ['Rice noodles', 'dry'], egnood: ['Egg noodles', 'dry'], bread: ['Bread rolls', 'dry'], oats: ['Oats', 'dry'], sticky: ['Sticky rice', 'dry'], mung: ['Mung beans', 'dry'], peanut: ['Peanuts', 'dry'], seaweed: ['Dried seaweed', 'dry'], miso: ['Miso paste', 'dry'], chicken: ['Chicken', 'meat'], pork: ['Pork', 'meat'], mince: ['Minced pork', 'meat'], beef: ['Beef', 'meat'], fish: ['Fish steaks', 'meat'], mack: ['Mackerel', 'meat'], shrimp: ['Shrimp', 'meat'], crab: ['Ground field crab', 'meat'], egg: ['Eggs', 'cool'], tofu: ['Tofu', 'cool'], yog: ['Yoghurt', 'cool'], spin: ['Water spinach', 'veg'], brocc: ['Broccoli', 'veg'], carrot: ['Carrot', 'veg'], okra: ['Okra', 'veg'], sprout: ['Bean sprouts', 'veg'], chive: ['Chinese chives', 'veg'], cuc: ['Cucumber', 'veg'], tom: ['Tomato', 'veg'], chay: ['Chayote', 'veg'], pump: ['Pumpkin', 'veg'], must: ['Mustard greens', 'veg'], jute: ['Jute leaves', 'veg'], melon: ['Winter melon', 'veg'], mush: ['Mushrooms', 'veg'], onion: ['Onion', 'veg'], herb: ['Herbs, spring onion', 'veg'], pine: ['Pineapple', 'veg'], orange: ['Orange', 'fruit'], papaya: ['Papaya', 'fruit'], banana: ['Banana', 'fruit'], dragon: ['Dragon fruit', 'fruit'], water: ['Watermelon', 'fruit'] };
const GRP = { meat: ['Meat and fish', 'Lowest shelf, sealed box'], cool: ['Eggs, tofu, yoghurt', 'Upper shelf'], veg: ['Vegetables', 'Vegetable drawer'], fruit: ['Fruit', 'Vegetable drawer or bowl'], dry: ['Dry food', 'Drawer beside the preparation counter'] };
/* dish: name, preparation minutes, [device, minutes, setting], grams per person, tags: v no meat, k child friendly, main food */
const D = {
  pho: ['Chicken noodle soup', 8, [['hob', 22, 'Level 9 to boil, then level 4']], { noodle: 120, chicken: 70, herb: 15, onion: 20 }, 'k', 'chicken'],
  banhmi: ['Bread, fried eggs, cucumber', 5, [['oven', 5, 'Hot air 180 °C'], ['hob', 5, 'Level 5']], { bread: 80, egg: 55, cuc: 60, tom: 40 }, 'vk', 'egg'],
  chao: ['Rice porridge with minced pork', 6, [['rice', 50, 'Porridge, timer from the evening'], ['hob', 6, 'Level 6']], { rice: 40, mince: 40, herb: 10 }, 'k', 'pork'],
  oats: ['Oats, banana, yoghurt', 4, [['micro', 3, '800 W']], { oats: 45, banana: 90, yog: 100 }, 'vk', 'oats'],
  xoi: ['Sticky rice with mung beans', 5, [['rice', 40, 'Sticky rice, soaked overnight']], { sticky: 80, mung: 25, peanut: 10 }, 'vk', 'beans'],
  mi: ['Egg noodles with greens and egg', 6, [['hob', 10, 'Level 8']], { egnood: 80, must: 60, egg: 55 }, 'vk', 'egg'],
  jpb: ['Rice, miso soup, rolled egg', 8, [['rice', 40, 'White rice, timer from the evening'], ['hob', 10, 'Level 5']], { rice: 70, miso: 12, tofu: 50, egg: 55, seaweed: 2 }, 'vk', 'egg'],
  kho: ['Braised fish in caramel sauce', 10, [['hob', 35, 'Level 7, then level 3']], { fish: 110, herb: 5 }, '', 'fish'],
  thit: ['Braised pork with eggs', 10, [['hob', 50, 'Level 7, then level 3']], { pork: 80, egg: 55 }, 'k', 'pork'],
  gasa: ['Lemongrass chicken', 12, [['hob', 18, 'Level 7']], { chicken: 100, onion: 20 }, '', 'chicken'],
  mackg: ['Grilled mackerel', 6, [['oven', 18, 'Grill 220 °C']], { mack: 110 }, 'k', 'fish'],
  bo: ['Beef and onion, quick fry', 12, [['hob', 6, 'Level 9, small portions']], { beef: 80, onion: 50, tom: 40 }, 'k', 'beef'],
  dau: ['Tofu in tomato sauce', 8, [['hob', 15, 'Level 6']], { tofu: 120, tom: 80, herb: 5 }, 'vk', 'tofu'],
  trung: ['Steamed egg with mushrooms', 8, [['hob', 14, 'Level 4, steam']], { egg: 80, mush: 30 }, 'vk', 'egg'],
  tom: ['Caramel shrimp', 8, [['hob', 14, 'Level 6']], { shrimp: 90 }, 'k', 'shrimp'],
  ganuong: ['Oven chicken thighs with honey', 10, [['oven', 38, 'Hot air 190 °C, core 74 °C']], { chicken: 130 }, 'k', 'chicken'],
  nam: ['Peppered braised mushrooms', 8, [['hob', 16, 'Level 5']], { mush: 110, tofu: 60 }, 'v', 'tofu'],
  cahap: ['Steamed fish with ginger', 10, [['hob', 15, 'Level 7, steam']], { fish: 120, herb: 10 }, 'k', 'fish'],
  rmuong: ['Water spinach with garlic', 8, [['hob', 5, 'Level 9, wok']], { spin: 130 }, 'v', ''],
  bong: ['Steamed broccoli and carrot', 6, [['micro', 6, '800 W, covered']], { brocc: 80, carrot: 40 }, 'vk', ''],
  bap: ['Boiled okra', 3, [['hob', 5, 'Level 8']], { okra: 110 }, 'vk', ''],
  gia: ['Bean sprouts and chives', 5, [['hob', 4, 'Level 9, wok']], { sprout: 90, chive: 25 }, 'vk', ''],
  goi: ['Cucumber and tomato salad', 7, [], { cuc: 80, tom: 60, herb: 5 }, 'vk', ''],
  susu: ['Chayote with garlic', 8, [['hob', 8, 'Level 7']], { chay: 130 }, 'vk', ''],
  bido: ['Pumpkin with peanuts', 8, [['hob', 14, 'Level 5']], { pump: 130, peanut: 8 }, 'vk', ''],
  chua: ['Sour soup with pineapple', 8, [['hob', 14, 'Level 8']], { tom: 50, pine: 40, sprout: 30, okra: 20 }, 'v', ''],
  cbi: ['Pumpkin soup', 6, [['hob', 18, 'Level 7']], { pump: 90, herb: 5 }, 'vk', ''],
  cai: ['Mustard green soup with ginger', 6, [['hob', 10, 'Level 8']], { must: 90 }, 'vk', ''],
  cua: ['Crab soup with jute leaves', 10, [['hob', 16, 'Level 5']], { crab: 50, jute: 70 }, 'k', ''],
  rong: ['Seaweed and tofu soup', 4, [['hob', 9, 'Level 7']], { seaweed: 4, tofu: 50 }, 'vk', ''],
  bidao: ['Winter melon soup with shrimp', 8, [['hob', 15, 'Level 7']], { melon: 110, shrimp: 20 }, 'k', ''],
  com: ['Rice', 3, [['rice', 40, 'White rice']], { rice: 85 }, 'vk', ''],
  orange: ['Orange', 1, [], { orange: 120 }, 'vk', ''], papaya: ['Papaya', 3, [], { papaya: 120 }, 'vk', ''], banana: ['Banana', 0, [], { banana: 90 }, 'vk', ''], dragon: ['Dragon fruit', 2, [], { dragon: 120 }, 'vk', ''], water: ['Watermelon', 3, [], { water: 150 }, 'vk', ''] };
const SLOT = { b: ['pho', 'banhmi', 'chao', 'oats', 'xoi', 'mi', 'jpb'], m: ['kho', 'bo', 'ganuong', 'dau', 'thit', 'mackg', 'gasa', 'trung', 'cahap', 'tom', 'nam'], v: ['rmuong', 'bong', 'gia', 'bap', 'susu', 'goi', 'bido'], s: ['chua', 'cbi', 'cai', 'rong', 'cua', 'bidao'], f: ['orange', 'papaya', 'banana', 'dragon', 'water'] };
const MEALS = { am: ['Breakfast', 390, 'b'], no: ['Lunch', 720, 'mvsf'], pm: ['Dinner', 1110, 'mvsf'] }, DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const longest = k => D[k][1] + Math.max(0, ...D[k][2].filter(s => s[0] !== 'rice').map(s => s[1]));
const pool = (z, o) => { const L = SLOT[z].filter(k => (!o.veg || D[k][4].includes('v')) && (!o.kid || D[k][4].includes('k')) && (!o.quick || longest(k) <= 30)); return L.length ? L : SLOT[z].filter(k => !o.veg || D[k][4].includes('v')); };
/* week[day][meal] = {slot: dish}; o: {veg, kid, quick, sw: {'0pmm': 1}} */
function week(o) { const W = [], last = []; for (let d = 0; d < 7; d++) { const day = {}; let used = []; for (const [ki, k] of Object.keys(MEALS).entries()) { day[k] = {}; for (const z of MEALS[k][2]) { const L = pool(z, o), sw = (o.sw || {})[d + k + z] || 0; let i = z === 'b' ? d : d * 2 + (ki - 1) + (z === 'v' ? 1 : z === 's' ? 3 : 0), j = 0; if (z === 'm') while (j < L.length && (used.includes(D[L[(i + j) % L.length]][5]) || last.includes(L[(i + j) % L.length]))) j++; else while (j < L.length && used.includes(L[(i + j) % L.length])) j++; const q = L[(i + (j < L.length ? j : 0) + sw) % L.length]; day[k][z] = q; used.push(z === 'm' ? D[q][5] : q); } if (k !== 'am') day[k].r = 'com'; } last.length = 0; last.push(day.no.m, day.pm.m); W.push(day); } return W; }
/* devices the kitchen lacks are replaced by a hob zone */
const ALT = { oven: ['hob', 1, 'Pan with lid, level 5'], micro: ['hob', 1.6, 'Small pot, level 6'], rice: ['hob', .8, 'Pot with lid, level 8, then level 2'] }, own = (dv, k) => k === 'hob' || !!dv[k];
/* cooking clock: minutes relative to serving; two or more hob zones, never two pans on one zone */
function clock(meal, dv, n = 2) { const T = [], Z = Array(n).fill(0), S = []; let prep = 0; for (const z of ['v', 's', 'b', 'm', 'r', 'f']) { const k = meal[z]; if (!k) continue; prep += D[k][1]; for (let [d, m, t] of D[k][2]) { let alt = 0; if (!own(dv, d)) { const a = ALT[d]; m = Math.round(m * a[1]); t = a[2]; d = 'hob'; alt = 1; } S.push({ k, d, m, t, alt, z }); } } const free = {}; for (const s of S) { if (s.d === 'hob') { const i = Z.indexOf(Math.min(...Z)); s.b = Z[i]; Z[i] += s.m; s.lane = 'hob' + i; } else { s.b = (free[s.d] || 0) + (s.d === 'rice' ? 5 : 0); free[s.d] = s.b + s.m; s.lane = s.d; } s.a = -s.b - s.m; s.b = -s.b; T.push(s); } const heat = T.filter(s => s.d !== 'rice').map(s => s.a), first = heat.length ? Math.min(...heat) : 0, pa = first - Math.min(prep, 14), all = { T: T.sort((a, b) => a.a - b.a), prep, pa, start: Math.min(pa, ...T.map(s => s.a)), end: 0 }; T.push({ k: '', d: 'prep', lane: 'prep', a: pa, b: pa + prep, m: prep, t: '' }); const hb = T.filter(s => s.d === 'hob'); if (hb.length && dv.hood) { const a = Math.min(...hb.map(s => s.a)); T.push({ k: '', d: 'hood', lane: 'hood', a, b: 10, m: 10 - a, t: 'With the hob, 10 minutes longer' }); } if (dv.dish) T.push({ k: '', d: 'dish', lane: 'dish', a: 40, b: 160, m: 120, t: 'After the meal' }); return all; }
const WATT = { hob: 1600, oven: 2600, micro: 1300, rice: 900, hood: 220, dish: 2000, prep: 0 };
function peak(T, gas) { let pk = 0, at = 0; const E = T.map(s => s.a); for (const e of E) { const w = T.filter(s => s.a <= e && s.b > e).reduce((q, s) => q + (s.d === 'hob' && gas ? 0 : WATT[s.d]), 0); if (w > pk) { pk = w; at = e; } } return { w: pk, at }; }
function shop(W, eat, days) { const O = {}; for (const d of days) for (const k in W[d]) for (const z in W[d][k]) for (const [i, g] of Object.entries(D[W[d][k][z]][3])) O[i] = (O[i] || 0) + g * eat; return Object.keys(GRP).map(g => [g, Object.keys(O).filter(i => ING[i][1] === g).map(i => [i, O[i]]).sort((a, b) => b[1] - a[1])]); }
root.KitMeals = { ING, GRP, D, SLOT, MEALS, DAYS, week, pool, clock, peak, shop, longest, WATT };
if (typeof module !== 'undefined') module.exports = root.KitMeals;
})(typeof self !== 'undefined' ? self : globalThis);
