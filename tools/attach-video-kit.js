#!/usr/bin/env node
/* APC explorers: Safely attach (or remove) apc-video-kit.js across eligible explorer pages.
   Usage (from repo root):
     node tools/attach-video-kit.js --dry-run            # preview all eligible explorer pages (default)
     node tools/attach-video-kit.js --apply              # attach to all eligible explorer pages
     node tools/attach-video-kit.js --apply --only=far,fire,parking
     node tools/attach-video-kit.js --remove --dry-run   # preview removal
     node tools/attach-video-kit.js --remove --apply     # remove cleanly

   Safety rules:
   - Automatically skips redirect directories (meta refresh / short location.replace),
     hub/, tools/, docs/, hidden folders, and folders without index.html.
   - Never duplicates <script src="../apc-video-kit.js"></script>.
   - Preserves original line endings (\r\n vs \n) and does not alter apc-related.js or apc-nav.js. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SCRIPT_TAG = '<script src="../apc-video-kit.js"></script>';
const SKIP_DIRS = new Set(['hub', 'tools', 'docs', 'node_modules']);

function parseArgs(argv) {
  const opts = { dryRun: true, apply: false, remove: false, only: null };
  for (const a of argv) {
    if (a === '--apply') { opts.apply = true; opts.dryRun = false; }
    else if (a === '--dry-run') { opts.dryRun = true; opts.apply = false; }
    else if (a === '--remove') { opts.remove = true; }
    else if (a.startsWith('--only=')) {
      opts.only = new Set(a.slice(7).split(',').map(s => s.trim()).filter(Boolean));
    }
  }
  return opts;
}

function isRedirectHtml(html) {
  return /http-equiv=["']?refresh/i.test(html) || (html.length < 1500 && /location\.(replace|href)/i.test(html));
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const dirs = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.'))
    .map(d => d.name)
    .sort();

  const stats = { eligible: 0, modified: 0, alreadySet: 0, skippedHubOrTool: 0, skippedRedirect: 0, skippedNoBody: 0 };
  const changedSlugs = [];

  for (const dir of dirs) {
    if (SKIP_DIRS.has(dir)) { stats.skippedHubOrTool++; continue; }
    if (opts.only && !opts.only.has(dir)) continue;

    const idxPath = path.join(ROOT, dir, 'index.html');
    if (!fs.existsSync(idxPath)) continue;

    const html = fs.readFileSync(idxPath, 'utf8');
    if (isRedirectHtml(html)) { stats.skippedRedirect++; continue; }
    if (!/<\/body>/i.test(html)) { stats.skippedNoBody++; continue; }

    stats.eligible++;
    const hasTag = /<script[^>]+src=["']\.\.\/apc-video-kit\.js["'][^>]*><\/script>/i.test(html);
    const eol = html.includes('\r\n') ? '\r\n' : '\n';

    if (opts.remove) {
      if (!hasTag) { stats.alreadySet++; continue; }
      const next = html.replace(/[ \t]*<script[^>]+src=["']\.\.\/apc-video-kit\.js["'][^>]*><\/script>\r?\n?/gi, '');
      if (opts.apply) fs.writeFileSync(idxPath, next, 'utf8');
      stats.modified++;
      changedSlugs.push(dir);
    } else {
      if (hasTag) { stats.alreadySet++; continue; }
      const next = html.replace(/<\/body>/i, `${SCRIPT_TAG}${eol}</body>`);
      if (opts.apply) fs.writeFileSync(idxPath, next, 'utf8');
      stats.modified++;
      changedSlugs.push(dir);
    }
  }

  const mode = opts.dryRun ? 'DRY-RUN' : 'APPLIED';
  const action = opts.remove ? 'remove' : 'attach';
  console.log(`[attach-video-kit] mode=${mode} action=${action}`);
  console.log(`  eligible=${stats.eligible} | ${opts.dryRun ? 'wouldChange' : 'changed'}=${stats.modified} | unchanged=${stats.alreadySet} | skippedRedirects=${stats.skippedRedirect} | skippedHub/Tools=${stats.skippedHubOrTool}`);
  if (changedSlugs.length) {
    console.log(`  pages (${changedSlugs.length}): ${changedSlugs.slice(0, 12).join(', ')}${changedSlugs.length > 12 ? `, ... (+${changedSlugs.length - 12} more)` : ''}`);
  }
}

main();
