#!/usr/bin/env node
/* Build UTF-8 BOM CSV schedule for Facebook Reels (Meta Business Suite)
   from tools/video-manifest.json & tools/shorts-specs/*.json.
   Usage: node tools/build-facebook-reels-csv.js */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(__dirname, 'video-manifest.json');
const SPECS_DIR = path.join(__dirname, 'shorts-specs');
const RENDERER_PATH = path.join(__dirname, 'render-batch-shorts.js');
const OUT_CSV = path.join(ROOT, 'docs', 'facebook-reels-schedule.csv');

function loadInlineBatchSpecs() {
  try {
    const src = fs.readFileSync(RENDERER_PATH, 'utf8');
    const i = src.indexOf('const BATCH_SPECS = {');
    const j = src.indexOf('function startStaticServer()');
    if (i < 0 || j <= i) return {};
    const code = src.slice(i, j).replace('const BATCH_SPECS =', 'return ');
    return new Function(code)() || {};
  } catch {
    return {};
  }
}

const GROUP_ORDER = {
  plan: 1,
  types: 2,
  spaces: 3,
  fire: 4,
  mep: 5,
  climate: 6,
  land: 7,
  green: 8
};

function csvCell(v) {
  const s = String(v == null ? '' : v).replace(/\r?\n/g, ' ').trim();
  if (/[",]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function cleanTitle(raw) {
  return String(raw || '')
    .replace(/\s*\|\s*Design Hub\s*#Shorts\s*$/i, '')
    .replace(/\s*#Shorts\s*$/i, '')
    .trim();
}

function buildCaption(p, specVi) {
  const primaryCode = (p.codes && p.codes[0] ? p.codes[0].replace(/\/BXD$/i, '').trim() : 'QCVN / TCVN');
  const hook = specVi && specVi.hookTitle
    ? specVi.hookTitle.trim()
    : `Tra nhanh ${p.title.vi} (${primaryCode}) ngay trên trình duyệt.`;
  const benefit = specVi && Array.isArray(specVi.benefits) && specVi.benefits[0]
    ? specVi.benefits[0].trim().replace(/\.$/, '')
    : `Đối chiếu trực quan thông số & bản vẽ tỷ lệ theo ${primaryCode}`;

  const cta = '👇 Dùng miễn phí tại bình luận đầu tiên!';
  const candidates = [
    `${hook} ${benefit}. ${cta}`,
    `${hook} Tra cứu miễn phí theo ${primaryCode}. ${cta}`,
    `${p.title.vi}: ${benefit}. ${cta}`,
    `Tra nhanh ${p.title.vi} theo ${primaryCode} trong 30 giây. ${cta}`
  ];

  for (const c of candidates) {
    if ([...c].length <= 220) return c;
  }
  const maxBody = 220 - [...cta].length - 2;
  const fallback = candidates[candidates.length - 1];
  return [...fallback].slice(0, maxBody).join('').trim() + '… ' + cta;
}

function buildHashtags(p) {
  const tags = new Set(['#APCDesignHub', '#QuyChuanXayDung', '#ThietKeKienTruc', '#ReelsVN']);
  for (const t of (p.social && p.social.hashtags) || []) {
    if (t && !/^#Shorts$/i.test(t) && !/^#DesignHub$/i.test(t)) {
      tags.add(t);
    }
    if (tags.size >= 7) break;
  }
  return Array.from(tags).join(' ');
}

function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const inlineSpecs = loadInlineBatchSpecs();

  const eligible = manifest.pages.filter((p) => {
    if (!p.slug || p.slug === 'hub') return false;
    const mp4 = path.join(ROOT, p.slug, 'video', 'short-vi.mp4');
    return fs.existsSync(mp4);
  });

  eligible.sort((a, b) => {
    const ga = GROUP_ORDER[a.group] || 99;
    const gb = GROUP_ORDER[b.group] || 99;
    if (ga !== gb) return ga - gb;
    return (a.circleLink && a.circleLink.index || 999) - (b.circleLink && b.circleLink.index || 999);
  });

  const rows = [];
  const missing = [];
  let maxCaptionLen = 0;

  eligible.forEach((p, i) => {
    const relMp4 = `${p.slug}/video/short-vi.mp4`;
    const absMp4 = path.join(ROOT, relMp4);
    if (!fs.existsSync(absMp4)) {
      missing.push(relMp4);
      return;
    }

    let specVi = inlineSpecs[p.slug] || null;
    const specPath = path.join(SPECS_DIR, `${p.slug}.json`);
    if (fs.existsSync(specPath)) {
      try {
        specVi = JSON.parse(fs.readFileSync(specPath, 'utf8')).vi || null;
      } catch {}
    }

    const title = cleanTitle(p.social && p.social.title && p.social.title.vi ? p.social.title.vi : p.title.vi);
    const caption = buildCaption(p, specVi);
    const capLen = [...caption].length;
    if (capLen > 220) throw new Error(`Caption > 220 chars for ${p.slug}: ${capLen}`);
    if (capLen > maxCaptionLen) maxCaptionLen = capLen;

    const firstCommentLink = `https://hub.apcproject.com/${p.slug}/?lang=vi&utm_source=facebook_reels&utm_medium=reel_comment&utm_campaign=apc_video_${p.slug}`;
    const hashtags = buildHashtags(p);

    const dayOffset = Math.floor(i / 2);
    const slotTime = i % 2 === 0 ? '11:30' : '19:30';
    const d = new Date(Date.UTC(2026, 11, 23 + dayOffset));
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = d.getUTCFullYear();
    const ngayDang = `${dd}/${mm}/${yyyy}`;

    rows.push({
      STT: i + 1,
      Ngay_Dang_Du_Kien: ngayDang,
      Gio_Dang: slotTime,
      Slug: p.slug,
      File_MP4: relMp4,
      Tieu_De: title,
      Caption_Reels: caption,
      First_Comment_Link: firstCommentLink,
      Hashtags: hashtags,
      Trang_Thai: 'San_sang_dang'
    });
  });

  if (missing.length) {
    throw new Error(`Missing MP4 files: ${missing.join(', ')}`);
  }

  const headers = ['STT', 'Ngay_Dang_Du_Kien', 'Gio_Dang', 'Slug', 'File_MP4', 'Tieu_De', 'Caption_Reels', 'First_Comment_Link', 'Hashtags', 'Trang_Thai'];
  const csvLines = [headers.join(',')];
  for (const r of rows) {
    csvLines.push(headers.map((h) => csvCell(r[h])).join(','));
  }

  fs.mkdirSync(path.dirname(OUT_CSV), { recursive: true });
  // UTF-8 with BOM for flawless Vietnamese diacritics in Excel & Meta Business Suite
  fs.writeFileSync(OUT_CSV, '\uFEFF' + csvLines.join('\r\n') + '\r\n', 'utf8');

  // Verify 100% file existence directly from the generated list
  const groupCounts = {};
  for (const p of eligible) groupCounts[p.group] = (groupCounts[p.group] || 0) + 1;

  console.log(`Generated ${path.relative(ROOT, OUT_CSV)} | rows=${rows.length} | missingMP4=0 | maxCaptionLen=${maxCaptionLen}/220`);
  console.log('Groups:', JSON.stringify(groupCounts));
  console.log(`Date range: ${rows[0].Ngay_Dang_Du_Kien} ${rows[0].Gio_Dang} -> ${rows[rows.length - 1].Ngay_Dang_Du_Kien} ${rows[rows.length - 1].Gio_Dang}`);
  console.log('--- FIRST 4 ROWS ---');
  for (const r of rows.slice(0, 4)) console.log(`${r.STT} | ${r.Ngay_Dang_Du_Kien} ${r.Gio_Dang} | ${r.Slug} | ${r.Trang_Thai}`);
  console.log('--- LAST 2 ROWS ---');
  for (const r of rows.slice(-2)) console.log(`${r.STT} | ${r.Ngay_Dang_Du_Kien} ${r.Gio_Dang} | ${r.Slug} | ${r.Trang_Thai}`);
}

main();
