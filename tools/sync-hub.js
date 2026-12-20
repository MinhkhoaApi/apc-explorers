/* APC explorers: sync root index.html -> hub/index.html (single source of truth).
   Usage (from repo root): node tools/sync-hub.js
   Rewrites root-relative paths ("./") to parent-relative paths ("../") so /hub/ stays identical to /. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const srcPath = path.join(root, 'index.html');
const dstPath = path.join(root, 'hub', 'index.html');

const src = fs.readFileSync(srcPath, 'utf8');
const out = src
  .replace(/(href|src|poster)="\.\//g, '$1="../')
  .replace(/const P="\.\//g, 'const P="../')
  .replace(/'\.\/sw\.js',\{scope:'\.\/'/g, "'../sw.js',{scope:'../'");

if (out === src) {
  console.error('sync-hub: no paths rewritten — check index.html format.');
  process.exit(1);
}

fs.writeFileSync(dstPath, out, 'utf8');
console.log(`sync-hub: synced index.html (${src.length} B) -> hub/index.html (${out.length} B)`);
