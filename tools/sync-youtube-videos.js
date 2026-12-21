#!/usr/bin/env node
/* APC Design Hub: Automated YouTube Private-Draft Sync & Circle Link Propagator.
   Workflow:
   - Whenever a new local video (<slug>/video/short-vi.mp4 or overview-vi.mp4) is added to a page,
     this script automatically detects unregistered videos, enforces YouTube Data API v3 daily quota
     (--max=5 uploads/day = 8,000 units < 10,000 limit), uploads strictly as PRIVATE via tools/youtube-connect.js
     to verified Brand Account @apcdesignhub, updates tools/youtube-registry.json, regenerates
     tools/video-manifest.json & docs/circle-link-matrix.md, and syncs apc-video-kit.js.
   - NEVER makes any video Public automatically. To enable public YouTube embeds on web after you
     review & publish in YouTube Studio, run:
       node tools/sync-youtube-videos.js --activate-embed --only=setback,far,fire,parking,unit-design

   Usage (from repo root):
     node tools/sync-youtube-videos.js --dry-run
     node tools/sync-youtube-videos.js --publish-private --only=setback,far,fire,parking,unit-design
     node tools/sync-youtube-videos.js --sync-kit-only
     node tools/sync-youtube-videos.js --activate-embed --only=setback,far */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(__dirname, 'video-manifest.json');
const REGISTRY_PATH = path.join(__dirname, 'youtube-registry.json');
const VIDEO_KIT_PATH = path.join(ROOT, 'apc-video-kit.js');

function parseArgs(argv) {
  const opts = {
    dryRun: true,
    publishPrivate: false,
    syncKitOnly: false,
    activateEmbed: false,
    max: 5,
    only: null
  };
  for (const a of argv) {
    if (a === '--publish-private') { opts.publishPrivate = true; opts.dryRun = false; }
    else if (a === '--sync-kit-only') { opts.syncKitOnly = true; opts.dryRun = false; }
    else if (a === '--activate-embed') { opts.activateEmbed = true; opts.dryRun = false; }
    else if (a === '--dry-run') { opts.dryRun = true; opts.publishPrivate = false; }
    else if (a.startsWith('--max=')) opts.max = Math.max(1, Math.min(5, Number(a.slice(6)) || 5));
    else if (a.startsWith('--only=')) opts.only = new Set(a.slice(7).split(',').map((s) => s.trim()).filter(Boolean));
  }
  return opts;
}

function loadJson(fp, fb) {
  if (!fs.existsSync(fp)) return fb;
  return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

function rebuildManifest() {
  execFileSync(process.execPath, [path.join(__dirname, 'build-video-manifest.js')], { cwd: ROOT, stdio: 'inherit' });
}

function syncVideoKitFromManifestAndRegistry() {
  const manifest = loadJson(MANIFEST_PATH, null);
  const registry = loadJson(REGISTRY_PATH, { videos: {} });
  if (!manifest || !fs.existsSync(VIDEO_KIT_PATH)) return;

  const publicYt = {};
  const draftYt = {};
  const localShorts = {};
  const circleData = {};

  for (const p of manifest.pages) {
    const reg = registry.videos && registry.videos[p.slug];
    if (reg && reg.videoId) {
      if (reg.status === 'public') publicYt[p.slug] = reg.videoId;
      else draftYt[p.slug] = reg.videoId;
    }
    if (p.slug !== 'hub') {
      const langs = ['vi', 'en', 'zh'].filter((lg) => fs.existsSync(path.join(ROOT, p.slug, 'video', `short-${lg}.mp4`)));
      if (langs.length) {
        const defLg = langs[0];
        localShorts[p.slug] = {
          file: `video/short-${defLg}.mp4`,
          poster: fs.existsSync(path.join(ROOT, p.slug, 'video', `short-poster-${defLg}.jpg`)) ? `video/short-poster-${defLg}.jpg` : '',
          langs,
          hook: [p.hook3s.en, p.hook3s.vi, p.hook3s.zh]
        };
      }
    }
    circleData[p.slug] = [
      p.circleLink.index,
      p.circleLink.prevSlug,
      p.circleLink.nextSlug,
      p.title.en,
      p.title.vi,
      p.title.zh
    ];
  }

  let src = fs.readFileSync(VIDEO_KIT_PATH, 'utf8');
  const replaceBlock = (marker, code) => {
    const re = new RegExp(`(\\/\\* AUTO:${marker}:START \\*\\/)[\\s\\S]*?(\\/\\* AUTO:${marker}:END \\*\\/)`);
    if (!re.test(src)) throw new Error(`Missing AUTO:${marker} markers in apc-video-kit.js`);
    src = src.replace(re, `$1\n${code}\n$2`);
  };

  replaceBlock('YOUTUBE_IDS', `var YOUTUBE_IDS=${JSON.stringify(publicYt)};\nvar DRAFT_YOUTUBE_IDS=${JSON.stringify(draftYt)};`);
  replaceBlock('LOCAL_SHORTS', `var LOCAL_SHORTS=${JSON.stringify(localShorts)};`);
  replaceBlock('CIRCLE_LINKS', `var CIRCLE_TOTAL=${manifest.pages.length};\nvar CIRCLE_MAP=${JSON.stringify(circleData)};`);

  fs.writeFileSync(VIDEO_KIT_PATH, src, 'utf8');
  console.log(`[sync-youtube-videos] Synced apc-video-kit.js (publicYT=${Object.keys(publicYt).length}, draftYT=${Object.keys(draftYt).length}, localShorts=${Object.keys(localShorts).length}, circleNodes=${Object.keys(circleData).length})`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  rebuildManifest();

  const manifest = loadJson(MANIFEST_PATH, null);
  const registry = loadJson(REGISTRY_PATH, {
    channel: { name: 'Design Hub', handle: '@apcdesignhub', channelId: 'UCYKJquX67nWIs-yGGjQhiig', url: 'https://www.youtube.com/@apcdesignhub' },
    videos: {}
  });
  if (!registry.videos) registry.videos = {};

  if (opts.activateEmbed) {
    if (!opts.only || !opts.only.size) {
      console.error('Please specify --only=slug1,slug2 to activate public YouTube embeds.');
      process.exit(1);
    }
    let count = 0;
    for (const slug of opts.only) {
      if (registry.videos[slug] && registry.videos[slug].videoId) {
        registry.videos[slug].status = 'public';
        count++;
      }
    }
    fs.writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2) + '\n', 'utf8');
    rebuildManifest();
    syncVideoKitFromManifestAndRegistry();
    console.log(`[sync-youtube-videos] Activated ${count} public embed(s) in apc-video-kit.js.`);
    return;
  }

  if (opts.syncKitOnly) {
    syncVideoKitFromManifestAndRegistry();
    return;
  }

  /* Find pages that have a local video file but are not yet in tools/youtube-registry.json */
  const candidates = manifest.pages.filter((p) => {
    if (opts.only && !opts.only.has(p.slug)) return false;
    if (!p.localVideoFile) return false;
    if (registry.videos[p.slug] && registry.videos[p.slug].videoId) return false;
    return fs.existsSync(path.join(ROOT, p.localVideoFile));
  });

  const batch = candidates.slice(0, opts.max);
  console.log(`[sync-youtube-videos] mode=${opts.dryRun ? 'DRY-RUN' : 'PUBLISH-PRIVATE'} | eligibleUnpublished=${candidates.length} | batchQuotaCap=${opts.max} | queued=${batch.length}`);
  for (const p of batch) {
    console.log(`  - ${p.slug} (${p.localVideoFile}) -> "${p.social.title.vi}" (${p.social.title.vi.length} chars) | Next: ${p.circleLink.nextSlug}`);
  }

  if (opts.dryRun) return;

  const uploadedSummary = [];
  for (const p of batch) {
    console.log(`\n[sync-youtube-videos] Uploading PRIVATE draft for "${p.slug}" ...`);
    const stdout = execFileSync(
      process.execPath,
      [
        path.join(__dirname, 'youtube-connect.js'),
        '--upload-draft',
        '--json',
        `--file=${p.localVideoFile}`,
        `--slug=${p.slug}`
      ],
      { cwd: ROOT, encoding: 'utf8' }
    );
    const line = stdout.split(/\r?\n/).find((l) => l.startsWith('JSON_RESULT:'));
    if (!line) throw new Error(`No JSON_RESULT returned for ${p.slug}:\n${stdout}`);
    const res = JSON.parse(line.slice('JSON_RESULT:'.length));
    registry.videos[p.slug] = {
      videoId: res.videoId,
      status: 'private',
      format: p.localVideoFile.includes('short-') ? '9:16' : '16:9',
      file: res.file,
      title: res.title,
      studioUrl: res.studioUrl,
      watchUrl: res.watchUrl,
      uploadedAt: new Date().toISOString().slice(0, 10)
    };
    fs.writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2) + '\n', 'utf8');
    uploadedSummary.push(res);
    console.log(`  OK: ${p.slug} -> Video ID ${res.videoId} (${res.status}) | ${res.studioUrl}`);
  }

  /* Rebuild manifest & Circle Link matrix now that all new Video IDs exist, then sync apc-video-kit.js */
  rebuildManifest();
  syncVideoKitFromManifestAndRegistry();

  console.log(`\n=== BATCH PRIVATE PUBLISH COMPLETE (${uploadedSummary.length} videos) ===`);
  for (const r of uploadedSummary) {
    console.log(`  ${r.slug} | ${r.videoId} | ${r.status} | ${r.studioUrl}`);
  }
}

main();
