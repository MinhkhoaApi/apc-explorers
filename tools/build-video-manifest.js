#!/usr/bin/env node
/* APC explorers: Scan all real explorer tool directories + hub and generate tools/video-manifest.json.
   Usage (from repo root): node tools/build-video-manifest.js
   Skips redirect stubs, tools/, docs/, and hidden directories automatically. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASE_URL = 'https://minhkhoaapi.github.io/apc-explorers/';
const OUT_PATH = path.join(__dirname, 'video-manifest.json');

function isRedirectHtml(html) {
  return /http-equiv=["']?refresh/i.test(html) || (html.length < 1500 && /location\.(replace|href)/i.test(html));
}

function loadHubData() {
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const dMatch = idx.match(/const P="\.\/",D=(\[[\s\S]*?\]),GN=/);
  if (!dMatch) throw new Error('Could not parse D array from index.html');
  const D = JSON.parse(dMatch[1]);
  const bySlug = Object.create(null);
  for (const item of D) bySlug[item.s] = item;
  return bySlug;
}

function loadRelatedTopics() {
  const src = fs.readFileSync(path.join(ROOT, 'apc-related.js'), 'utf8');
  const m = src.match(/var TOPICS=(\{[\s\S]*?\n\});/);
  if (!m) return {};
  return JSON.parse(m[1]);
}

function extractCodes(text) {
  const hits = new Set();
  const re = /\b(?:QCVN|TCVN|QCXDVN)\s+[0-9]+(?:-[0-9]+)*:[0-9]{4}(?:\/[A-ZĐ]+)?|\b(?:Decree|Nghị định|Circular|Thông tư|Law|Luật)\s+[0-9]+\/[0-9]{4}(?:\/[A-ZĐ-]+)?/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    hits.add(m[0].replace(/\s+/g, ' ').trim());
    if (hits.size >= 4) break;
  }
  return Array.from(hits);
}

function buildUtmLinks(slug) {
  const pagePath = slug === 'hub' ? '' : `${slug}/`;
  const campaign = slug === 'hub' ? 'apc_hub_showcase' : `apc_video_${slug.replace(/-/g, '_')}`;
  const platforms = [
    ['youtube', 'youtube', 'social_video'],
    ['youtube_shorts', 'youtube_shorts', 'short_video'],
    ['tiktok', 'tiktok', 'short_video'],
    ['instagram_reels', 'instagram_reels', 'short_video'],
    ['linkedin', 'linkedin', 'social_video']
  ];
  const out = {};
  for (const lang of ['en', 'vi', 'zh']) {
    out[lang] = {};
    for (const [key, src, med] of platforms) {
      out[lang][key] = `${BASE_URL}${pagePath}?lang=${lang}&utm_source=${src}&utm_medium=${med}&utm_campaign=${campaign}`;
    }
  }
  return out;
}

const GROUP_LABELS = {
  hub: { en: 'Knowledge Hub', vi: 'Trung tâm tra cứu', zh: '知识中心' },
  plan: { en: 'Planning & site', vi: 'Quy hoạch & khu đất', zh: '规划与场地' },
  types: { en: 'Building types', vi: 'Loại hình công trình', zh: '建筑类型' },
  spaces: { en: 'Spaces & structure', vi: 'Không gian & kết cấu', zh: '空间与结构' },
  fire: { en: 'Fire & circulation', vi: 'PCCC & giao thông', zh: '消防与交通' },
  mep: { en: 'M&E services', vi: 'Hệ thống cơ điện (M&E)', zh: '机电系统 (M&E)' },
  climate: { en: 'Envelope & climate', vi: 'Vỏ bao che & khí hậu', zh: '围护与气候' },
  land: { en: 'Landscape', vi: 'Cảnh quan', zh: '景观设计' },
  green: { en: 'Materials & green', vi: 'Vật liệu & xanh', zh: '材料与绿色' }
};

function makeHashtags(slug, group, codes) {
  const tags = new Set([
    '#APCExplorers',
    '#VietnamArchitecture',
    '#ThietKeKienTruc',
    '#QuyChuanXayDung',
    '#ArchitectureDesign',
    '#Shorts'
  ]);
  const gTag = {
    hub: '#DesignHub',
    plan: '#UrbanPlanning',
    types: '#BuildingDesign',
    spaces: '#InteriorAndStructure',
    fire: '#PCCC',
    mep: '#MEPEngineering',
    climate: '#GreenFacade',
    land: '#LandscapeDesign',
    green: '#SustainableArchitecture'
  }[group];
  if (gTag) tags.add(gTag);
  const slugTag = '#' + slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  tags.add(slugTag);
  for (const c of codes.slice(0, 2)) {
    const clean = c.match(/(QCVN|TCVN)\s*[0-9-]+/i);
    if (clean) tags.add('#' + clean[0].replace(/[^A-Za-z0-9]/g, '').toUpperCase());
  }
  return Array.from(tags);
}

function buildEntry({ slug, group, title, summary, tabs, codes, hasLocalVideo, hasViJson, hasZhJson, hasEnJson }) {
  const pageUrl = slug === 'hub' ? BASE_URL : `${BASE_URL}${slug}/`;
  const primaryCode = codes[0] || 'QCVN / TCVN';
  const tabListEn = tabs.slice(0, 4).map(t => t[1]);
  const primaryTab = tabs[0] ? tabs[0][1] : title.en;
  const secondTab = tabs[1] ? tabs[1][1] : 'Drawings & rules';
  const thirdTab = tabs[2] ? tabs[2][1] : 'Quick calculator';
  const groupLabel = GROUP_LABELS[group] || GROUP_LABELS.hub;
  const utmLinks = buildUtmLinks(slug);
  const hashtags = makeHashtags(slug, group, codes);

  const hook3s = {
    en: `Stop digging through PDFs — check ${title.en} (${primaryCode}) live in 30 seconds!`,
    vi: `Đừng lục PDF nữa — tra nhanh ${title.vi} (${primaryCode}) trực quan trong 30 giây!`,
    zh: `告别翻找PDF——30秒实时查清「${title.zh}」(${primaryCode})核心指标！`
  };

  const script15to30s = [
    {
      time: '00:00–00:03',
      beat: 'Hook (3s)',
      scene: `Bright architectural light-mode hero card opens with bold headline and statutory red accent bar for ${title.en}.`,
      uiAction: `Display page header of /${slug === 'hub' ? '' : slug + '/'} with EN/VI/中文 switch visible at top-right.`,
      onScreenText: {
        en: `${title.en.toUpperCase()} IN 30s`,
        vi: `TRA NHANH ${title.vi.toUpperCase()} TRONG 30 GIÂY`,
        zh: `30秒速查：${title.zh}`
      },
      voiceover: hook3s
    },
    {
      time: '00:03–00:10',
      beat: 'Step 01 — Pick Parameters',
      scene: `Smooth zoom-in on bright white card controls: sliders, presets, and numbered tab grid ("${primaryTab}").`,
      uiAction: `Click tab "${primaryTab}" and adjust project inputs (${summary.en}).`,
      onScreenText: {
        en: `01 · Pick parameters · ${primaryTab}`,
        vi: `01 · Chọn thông số · ${summary.vi.split('·')[0].trim()}`,
        zh: `01 · 输入参数 · ${summary.zh.split('·')[0].trim()}`
      },
      voiceover: {
        en: `Step 1: open ${title.en}, pick your project values, and explore ${summary.en}.`,
        vi: `Bước 1: mở trang ${title.vi}, nhập thông số dự án cho ${summary.vi}.`,
        zh: `第一步：打开「${title.zh}」，输入项目参数并查看${summary.zh}。`
      }
    },
    {
      time: '00:10–00:21',
      beat: 'Step 02 — Verify Vietnam Code & Drawings',
      scene: `Clean split view: crisp blueprint SVG diagram updates live beside green/red ${primaryCode} compliance pills.`,
      uiAction: `Switch between "${secondTab}" and "${thirdTab}", hover/tap dimensioned drawing, toggle EN → VI → 中文.`,
      onScreenText: {
        en: `02 · Verified to ${primaryCode} · EN / VI / 中文`,
        vi: `02 · Đối chiếu ${primaryCode} · Đạt / Cảnh báo tức thì`,
        zh: `02 · 对照 ${primaryCode} 规范 · 实时合规校核`
      },
      voiceover: {
        en: `Step 2: verify scaled drawings and live limits directly against ${primaryCode} in English, Vietnamese, or Chinese.`,
        vi: `Bước 2: đối chiếu ngay bản vẽ đúng tỷ lệ và giới hạn ${primaryCode} bằng tiếng Việt, Anh hoặc Trung.`,
        zh: `第二步：结合比例图纸与实时指标，直接核对 ${primaryCode} 规范条款，支持中英越三语切换。`
      }
    },
    {
      time: '00:21–00:26',
      beat: 'Step 03 — Copy Link & CTA',
      scene: `Light end-card shows Copy UTM Link button click ("Copied!") with QR/URL overlay and APC Explorers badge.`,
      uiAction: `Click "Copy UTM link" in the bottom kit and display short return link ${pageUrl}.`,
      onScreenText: {
        en: `03 · Free interactive tool — Link in bio / description`,
        vi: `03 · Dùng miễn phí ngay — Link UTM trong mô tả`,
        zh: `03 · 免费在线工具——点击简介 UTM 链接直达`
      },
      voiceover: {
        en: `Step 3: copy the exact section link for your design brief — open the free APC Explorer via the link below.`,
        vi: `Bước 3: sao chép link đúng mục cho hồ sơ thiết kế — bấm link bên dưới để dùng miễn phí trên APC Explorers.`,
        zh: `第三步：复制精准章节链接用于团队评审——点击下方链接免费体验 APC Explorers。`
      }
    }
  ];

  const aiPrompts = {
    veo: `Clean architectural motion explainer video (24s, bright daylight studio UI aesthetic, crisp white #FFFFFF and soft paper #F6F8FA surfaces, blueprint blue #0469A8 and statutory red #C8191E accents, zero dark-mode glare). Show an interactive web dashboard for "${title.en}" (${summary.en}) in Vietnam building design (${primaryCode}). Beat 1 (0-3s): kinetic typography hook "${title.en} in 30s" sliding smoothly over a light technical CAD cross-section. Beat 2 (3-10s): smooth cursor adjusts interactive parameter sliders while vector architectural lines rescale in real time. Beat 3 (10-20s): highlight compliance badges for ${primaryCode} with clean callout dimensions and language toggle EN/VI/ZH. Beat 4 (20-24s): bright end-card with "APC Explorers" badge and clean URL bar. Ultra-crisp typography, gentle ease-out motion, 60fps UI clarity, no clutter.`,
    runway: `Bright minimalist architectural UI walkthrough, light paper background (#F6F8FA), clean white cards (#FFFFFF), subtle statutory red (#C8191E) and blueprint blue (#0469A8) highlights. Gentle 5% push-in camera motion across scaled technical line drawings for "${title.en}" (${summary.en}). Animated dimension lines draw smoothly left-to-right, interactive metric pills highlight "${primaryCode}", soft natural drop shadows, sharp readability for mobile vertical 9:16 and desktop 16:9.`,
    capcut: `Format: 9:16 Shorts/Reels/TikTok (1080x1920, 25s) or 16:9 YouTube (1920x1080). Style: Clean Light Architectural (white background, charcoal #14181F bold Arial/Inter sans-serif, red #C8191E highlight keyword pill). Cut points: 0.0s Hook title pop + subtle whoosh; 3.0s Screen recording of /${slug === 'hub' ? '' : slug + '/'} tab "${primaryTab}" with 115% zoom on input controls; 10.0s Split-screen drawing & ${primaryCode} badge pop + soft click SFX; 21.0s Light CTA card with pinned link sticker & UTM URL. Captions: High-contrast dark ink on frosted white pill, bottom safe-zone > 220px.`,
    remotion: {
      compositionId: `ApcExplorer_${slug.replace(/[^a-zA-Z0-9]/g, '_')}`,
      fps: 30,
      durationInFrames: 750,
      formats: ['1920x1080', '1080x1920'],
      theme: 'apc-light',
      palette: {
        bg: '#FFFFFF',
        paper: '#F6F8FA',
        ink: '#14181F',
        mute: '#56606D',
        red: '#C8191E',
        blue: '#0469A8',
        ok: '#1D6B3F'
      },
      props: {
        slug,
        group,
        title,
        summary,
        primaryCode,
        tabs: tabListEn,
        hook3s,
        ctaUrl: utmLinks.vi.youtube_shorts
      }
    }
  };

  const social = {
    title: {
      en: `${title.en}: Check ${primaryCode} in 30 Seconds | APC Explorers`,
      vi: `${title.vi}: Tra nhanh ${primaryCode} trong 30 giây | APC Explorers`,
      zh: `${title.zh}：30秒速查 ${primaryCode} 越南规范 | APC Explorers`
    },
    description: {
      en: `Interactive visual guide for ${title.en} (${summary.en}). Check scaled drawings, live calculators & ${primaryCode} in EN / VI / 中文.\n\n▶ Try the live tool free: ${utmLinks.en.youtube}\n▶ Shorts / quick access: ${utmLinks.en.youtube_shorts}\n▶ All 81 APC Explorers: ${BASE_URL}?lang=en&utm_source=youtube&utm_medium=social_video&utm_campaign=apc_hub_showcase`,
      vi: `Hướng dẫn trực quan ${title.vi} (${summary.vi}). Xem bản vẽ đúng tỷ lệ, công cụ tính trực tiếp và đối chiếu ${primaryCode} bằng tiếng Việt / Anh / Trung.\n\n▶ Mở công cụ miễn phí: ${utmLinks.vi.youtube}\n▶ Link nhanh từ Shorts/TikTok: ${utmLinks.vi.youtube_shorts}\n▶ Toàn bộ 81 trang tra cứu APC: ${BASE_URL}?lang=vi&utm_source=youtube&utm_medium=social_video&utm_campaign=apc_hub_showcase`,
      zh: `「${title.zh}」交互式可视化指南（${summary.zh}）。在线查看比例图纸、实时计算器及 ${primaryCode} 规范条款，支持中/英/越三语。\n\n▶ 立即免费使用：${utmLinks.zh.youtube}\n▶ 短视频直达链接：${utmLinks.zh.youtube_shorts}\n▶ 浏览全部 81 个 APC 专题：${BASE_URL}?lang=zh&utm_source=youtube&utm_medium=social_video&utm_campaign=apc_hub_showcase`
    },
    hashtags,
    utmLinks
  };

  return {
    slug,
    url: pageUrl,
    group,
    groupLabel,
    hasLocalVideo,
    languages: {
      en: true,
      vi: hasViJson || slug === 'affordable-house' || slug === 'hub',
      zh: hasZhJson || slug === 'hub',
      sourceLang: hasEnJson ? 'vi' : 'en'
    },
    tabCount: tabs.length,
    tabs: tabs.slice(0, 6).map(t => ({ id: t[0], label: t[1] })),
    codes,
    title,
    summary,
    hook3s,
    script15to30s,
    aiPrompts,
    social
  };
}

function main() {
  const hubBySlug = loadHubData();
  const relTopics = loadRelatedTopics();

  const entries = [];

  /* 0. Root Hub entry */
  entries.push(buildEntry({
    slug: 'hub',
    group: 'hub',
    title: {
      en: 'APC Design Knowledge Hub (81 Explorers)',
      vi: 'Trung tâm kiến thức thiết kế APC (81 trang tra cứu)',
      zh: 'APC 越南建筑设计知识中心（81个专题）'
    },
    summary: {
      en: '81 interactive explorers · 8 design groups · 2026–2027 Vietnam QCVN & TCVN codes',
      vi: '81 trang tra cứu tương tác · 8 nhóm thiết kế · Quy chuẩn Việt Nam QCVN & TCVN 2026–2027',
      zh: '81个交互式专题 · 8大设计分组 · 2026–2027 越南 QCVN 与 TCVN 规范'
    },
    tabs: [
      ['start', 'Start here & building map'],
      ['plan', 'Planning & site'],
      ['types', 'Building types'],
      ['spaces', 'Spaces & units'],
      ['fire', 'Fire & circulation'],
      ['mep', 'M&E services']
    ],
    codes: ['QCVN 01:2026/BXD', 'QCVN 04:2021/BXD', 'QCVN 06:2022/BXD', 'QCVN 04-3:2026/BXD'],
    hasLocalVideo: fs.existsSync(path.join(ROOT, 'hub', 'video', 'intro-en.mp4')),
    hasViJson: true,
    hasZhJson: true,
    hasEnJson: false
  }));

  /* 1..N Scan every real explorer folder */
  const dirs = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'tools' && d.name !== 'docs' && d.name !== 'hub')
    .map(d => d.name)
    .sort();

  const skippedRedirects = [];

  for (const slug of dirs) {
    const idxPath = path.join(ROOT, slug, 'index.html');
    if (!fs.existsSync(idxPath)) continue;
    const html = fs.readFileSync(idxPath, 'utf8');
    if (isRedirectHtml(html)) {
      skippedRedirects.push(slug);
      continue;
    }

    const hd = hubBySlug[slug];
    const rt = relTopics[slug];

    const pageTitle = (html.match(/<title>([^<]+)<\/title>/i) || [])[1] || slug;
    const enTitle = (rt && rt[2] && rt[2][0]) || (hd && hd.t) || pageTitle.trim();
    const enSub = (rt && rt[2] && rt[2][1]) || (hd && hd.k) || pageTitle.trim();
    const viTitle = (rt && rt[3] && rt[3][0]) || enTitle;
    const viSub = (rt && rt[3] && rt[3][1]) || enSub;
    const zhTitle = (rt && rt[4] && rt[4][0]) || enTitle;
    const zhSub = (rt && rt[4] && rt[4][1]) || enSub;

    let tabs = (hd && hd.x) || [];
    if (!tabs.length) {
      const tabRe = /<button[^>]*data-tab=["']([^"']+)["'][^>]*>([\s\S]*?)<\/button>/gi;
      let tm;
      while ((tm = tabRe.exec(html)) !== null) {
        tabs.push([tm[1], tm[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()]);
      }
    }

    const codeSource = `${(hd && hd.v) || ''} ${html.slice(0, 12000)}`;
    const codes = extractCodes(codeSource);

    entries.push(buildEntry({
      slug,
      group: (hd && hd.g) || 'spaces',
      title: { en: enTitle, vi: viTitle, zh: zhTitle },
      summary: { en: enSub, vi: viSub, zh: zhSub },
      tabs,
      codes,
      hasLocalVideo: fs.existsSync(path.join(ROOT, slug, 'video')),
      hasViJson: fs.existsSync(path.join(ROOT, slug, 'vi.json')),
      hasZhJson: fs.existsSync(path.join(ROOT, slug, 'zh.json')),
      hasEnJson: fs.existsSync(path.join(ROOT, slug, 'en.json'))
    }));
  }

  const manifest = {
    schemaVersion: '1.0.0',
    generatedAt: new Date().toISOString().slice(0, 10),
    baseUrl: BASE_URL,
    brandStyle: {
      tone: 'light-architectural',
      palette: { bg: '#FFFFFF', paper: '#F6F8FA', ink: '#14181F', red: '#C8191E', blue: '#0469A8', ok: '#1D6B3F' },
      languages: ['en', 'vi', 'zh'],
      formats: ['16:9 YouTube', '9:16 Shorts/TikTok/Reels', '1:1 & 16:9 LinkedIn']
    },
    counts: {
      totalPages: entries.length,
      explorers: entries.length - 1,
      hubIncluded: true,
      withLocalVideo: entries.filter(e => e.hasLocalVideo).length,
      skippedRedirectDirs: skippedRedirects.length
    },
    skippedRedirectDirs: skippedRedirects,
    pages: entries
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`video-manifest: generated ${entries.length} pages (1 hub + ${entries.length - 1} explorers, skipped ${skippedRedirects.length} redirects) -> ${path.relative(ROOT, OUT_PATH)}`);
}

main();
