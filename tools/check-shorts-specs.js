#!/usr/bin/env node
/* Validate tools/shorts-specs/<slug>.json against the real tab ids in <slug>/index.html.
   Usage: node tools/check-shorts-specs.js slug1,slug2,...   (default: every spec file) */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(__dirname, 'shorts-specs');
const REQ = ['brandHeader', 'hookTag', 'hookTitle', 'hookSub', 'codes', 'uiShots', 'metricsTitle', 'metricsCode', 'metrics', 'tableTitle', 'tableRows', 'benefits', 'beats'];
const BEATS = ['hook', 'ui1', 'ui2', 'metrics', 'value', 'cta'];
const arg = process.argv[2];
const slugs = arg ? arg.split(',').filter(Boolean) : fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
let bad = 0;
for (const s of slugs) {
  const fp = path.join(DIR, s + '.json');
  if (!fs.existsSync(fp)) { console.log(s.padEnd(24), 'MISSING'); bad++; continue; }
  const problems = [];
  const stats = [];
  try {
    const j = JSON.parse(fs.readFileSync(fp, 'utf8'));
    const html = fs.readFileSync(path.join(ROOT, s, 'index.html'), 'utf8');
    const ids = new Set([...html.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]));
    for (const l of ['vi', 'en', 'zh']) {
      const sp = j[l];
      if (!sp) { problems.push(l + ':missing'); continue; }
      for (const k of REQ) if (!(k in sp)) problems.push(`${l}:no ${k}`);
      if (sp.metrics && sp.metrics.length !== 4) problems.push(l + ':metrics!=4');
      if (sp.tableRows && sp.tableRows.length !== 4) problems.push(l + ':rows!=4');
      if (sp.beats && sp.beats.map((b) => b.id).join() !== BEATS.join()) problems.push(l + ':beat ids');
      (sp.uiShots || []).forEach((u) => { if (!ids.has(u.tab)) problems.push(`${l}:bad tab ${u.tab}`); });
      const txt = (sp.beats || []).flatMap((b) => b.lines.map((x) => x.voice)).join(' ');
      const n = l === 'zh' ? txt.replace(/\s/g, '').length : txt.split(/\s+/).length;
      stats.push(`${l}=${n}`);
      const lo = { vi: 190, en: 120, zh: 225 }[l], hi = { vi: 225, en: 150, zh: 300 }[l];
      if (n < lo || n > hi) problems.push(`${l}:length ${n} (want ${lo}-${hi})`);
    }
  } catch (e) { problems.push('parse: ' + e.message); }
  if (problems.length) bad++;
  console.log(s.padEnd(24), problems.length ? 'FAIL ' + problems.join('; ') : 'OK', stats.join(' '));
}
console.log(bad ? `\n${bad} spec(s) need work` : '\nAll specs valid');
process.exit(bad ? 1 : 0);
