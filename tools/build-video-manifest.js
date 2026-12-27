#!/usr/bin/env node
/* APC explorers: Scan all 82 real pages (Hub + 81 explorers), wire 82-page Circle Link topology,
   merge tools/youtube-registry.json, and generate tools/video-manifest.json + docs/circle-link-matrix.md.
   Usage (from repo root): node tools/build-video-manifest.js */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASE_URL = 'https://hub.apcproject.com/';
const OUT_PATH = path.join(__dirname, 'video-manifest.json');
const REGISTRY_PATH = path.join(__dirname, 'youtube-registry.json');
const MATRIX_MD_PATH = path.join(ROOT, 'docs', 'circle-link-matrix.md');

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

function loadNavOrder() {
  const nav = fs.readFileSync(path.join(ROOT, 'apc-nav.js'), 'utf8');
  const m = nav.match(/var PAGES=(\[[\s\S]*?\]);/);
  if (!m) return [];
  const arr = JSON.parse(m[1]);
  return arr.map((x) => x[0]);
}

function loadRelatedTopics() {
  const src = fs.readFileSync(path.join(ROOT, 'apc-related.js'), 'utf8');
  const m = src.match(/var TOPICS=(\{[\s\S]*?\n\});/);
  if (!m) return {};
  return JSON.parse(m[1]);
}

function loadRegistry() {
  if (!fs.existsSync(REGISTRY_PATH)) {
    return {
      channel: { name: 'Design Hub', handle: '@apcdesignhub', channelId: 'UCYKJquX67nWIs-yGGjQhiig', url: 'https://www.youtube.com/@apcdesignhub' },
      videos: {}
    };
  }
  return JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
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

function fitTitle(text, maxLen = 88) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[·|:,–-]+$/, '').trim();
}

function findLocalVideo(slug) {
  const candidates = slug === 'hub'
    ? ['hub/video/intro-vi.mp4', 'hub/video/short-vi.mp4']
    : [`${slug}/video/short-vi.mp4`, `${slug}/video/overview-vi.mp4`];
  for (const rel of candidates) {
    if (fs.existsSync(path.join(ROOT, rel))) return rel;
  }
  return null;
}

function scanLocalAssets(slug) {
  const out = { '9:16': {}, '16:9': {} };
  for (const lg of ['vi', 'en', 'zh']) {
    const sMp4 = `${slug}/video/short-${lg}.mp4`;
    const sPost = `${slug}/video/short-poster-${lg}.jpg`;
    if (fs.existsSync(path.join(ROOT, sMp4))) {
      out['9:16'][lg] = { file: sMp4, poster: fs.existsSync(path.join(ROOT, sPost)) ? sPost : null };
    }
    const wMp4 = `${slug}/video/wide-${lg}.mp4`;
    const wPost = `${slug}/video/wide-poster-${lg}.jpg`;
    const ovMp4 = `${slug}/video/overview-${lg}.mp4`;
    if (fs.existsSync(path.join(ROOT, wMp4))) {
      out['16:9'][lg] = { file: wMp4, poster: fs.existsSync(path.join(ROOT, wPost)) ? wPost : null };
    } else if (fs.existsSync(path.join(ROOT, ovMp4))) {
      out['16:9'][lg] = { file: ovMp4, poster: null };
    }
  }
  return out;
}

function buildUtmLinks(slug) {
  const pagePath = slug === 'hub' ? '' : `${slug}/`;
  const campaign = slug === 'hub' ? 'apc_hub_showcase' : `apc_video_${slug.replace(/-/g, '_')}`;
  const platforms = [
    ['youtube', 'youtube', 'social_video'],
    ['youtube_shorts', 'youtube_shorts', 'short_video'],
    ['youtube_pinned', 'youtube_shorts', 'pinned_comment'],
    ['tiktok', 'tiktok', 'short_video'],
    ['instagram_reels', 'instagram_reels', 'short_video'],
    ['linkedin', 'linkedin', 'social_video'],
    ['web_circle', 'apc_circle', 'web_nav']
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
    '#DesignHub',
    '#APCExplorers',
    '#QuyChuanXayDung',
    '#ThietKeKienTruc',
    '#Shorts'
  ]);
  const gTag = {
    hub: '#KienTrucVietNam',
    plan: '#QuyHoachDoThi',
    types: '#ThietKeCongTrinh',
    spaces: '#ThietKeCanHo',
    fire: '#PCCC',
    mep: '#CoDienMEP',
    climate: '#KienTrucXanh',
    land: '#ThietKeCanhQuan',
    green: '#VatLieuXayDung'
  }[group];
  if (gTag) tags.add(gTag);
  for (const c of codes.slice(0, 2)) {
    const clean = c.match(/(QCVN|TCVN)\s*[0-9-]+/i);
    if (clean) tags.add('#' + clean[0].replace(/[^A-Za-z0-9]/g, '').toUpperCase());
  }
  return Array.from(tags);
}

const CUSTOM_SHORT_TITLES = {
  hub: 'Design Hub APC: Tra 81 quy chuẩn xây dựng VN trong 60 giây #Shorts',
  setback: 'Tính khoảng lùi & ban công QCVN 01:2026 trong 30 giây | Design Hub #Shorts',
  far: 'Cách tính hệ số FAR linh hoạt & thưởng TOD (QCVN 01:2026) | Design Hub #Shorts',
  fire: 'Tránh lỗi thẩm duyệt PCCC: Tra lối thoát nạn QCVN 06 | Design Hub #Shorts',
  parking: 'Quy định bãi đỗ xe & chỗ sạc xe điện EV 2026 (QCVN 04) | Design Hub #Shorts',
  'unit-design': 'Tiêu chuẩn căn hộ chung cư QCVN 04: Diện tích & lô gia | Design Hub #Shorts',
  density: 'Cách tính mật độ xây dựng thuần & nội suy QCVN 01:2026 | Design Hub #Shorts',
  staircase: 'Tính bậc cầu thang & bề rộng thoát nạn QCVN 06:2022 | Design Hub #Shorts',
  elevator: 'Tính số lượng thang máy & thang PCCC theo QCVN 06 | Design Hub #Shorts',
  'refuge-room': 'Quy định tầng lánh nạn nhà cao tầng 100–150m (QCVN 06) | Design Hub #Shorts',
  lowrise: 'Thiết kế nhà phố & biệt thự thấp tầng TCVN 13967:2024 | Design Hub #Shorts',
  ventilation: 'Thông gió tự nhiên & chọn hướng nắng gió nhà ở VN | Design Hub #Shorts',
  bedroom: 'Tiêu chuẩn diện tích phòng ngủ & bố trí nội thất QCVN 04 | Design Hub #Shorts',
  kitchen: 'Bố trí tam giác bếp, hút mùi & an toàn điện gas QCVN 04 | Design Hub #Shorts',
  masterplan: 'Quy hoạch tổng mặt bằng & bán kính phục vụ QCVN 01:2026 | Design Hub #Shorts',
  basement: 'Thiết kế tầng hầm, dốc ram & thoát nạn PCCC QCVN 06 | Design Hub #Shorts',
  guidelines: 'Lộ trình triển khai dự án & hồ sơ pháp lý xây dựng VN | Design Hub #Shorts',
  'design-checklist': 'Checklist rà soát hồ sơ thiết kế kiến trúc, kết cấu, MEP | Design Hub #Shorts',
  components: 'Giải phẫu cấu kiện công trình từ móng đến mái theo QCVN | Design Hub #Shorts',
  'structure-components': 'Chọn hệ kết cấu, cấp công trình & mác bê tông chuẩn TCVN | Design Hub #Shorts',
  'flat-slab': 'Thiết kế sàn phẳng không dầm & kiểm tra chọc thủng TCVN | Design Hub #Shorts',
  foundation: 'Chọn móng nông hay móng cọc theo địa chất công trình | Design Hub #Shorts',
  'isolated-footing': 'Tính toán móng đơn dưới cột: Áp lực đáy & chọc thủng | Design Hub #Shorts',
  rebar: 'Quy tắc bố trí cốt thép, chiều dài neo nối & lớp bảo vệ | Design Hub #Shorts',
  'construction-method': 'Biện pháp thi công hoàn thiện, ITP & sai số nghiệm thu | Design Hub #Shorts',
  'mep-services': 'Tổng quan hệ thống cơ điện M&E tòa nhà chuẩn QCVN | Design Hub #Shorts',
  'mep-electrical': 'Tính độ rọi chiếu sáng, ổ cắm & phụ tải điện QCVN 12 | Design Hub #Shorts',
  'mep-electrical-fixtures': 'Chọn quạt thông gió, đèn chiếu sáng & thiết bị điện | Design Hub #Shorts',
  'mep-sewerage': 'Thiết kế thoát nước thải, bẫy nước & ống thông hơi TCVN | Design Hub #Shorts',
  'mep-solar': 'Thiết kế hệ thống điện mặt trời hòa lưới & lưu trữ | Design Hub #Shorts',
  'mep-solar-cells': 'So sánh công nghệ tấm pin mặt trời & tính công suất | Design Hub #Shorts',
  'mep-solar-homes': 'Tính điện mặt trời mái nhà & nước nóng cho nhà ở VN | Design Hub #Shorts',
  'mep-hvac-plant': 'Bố trí phòng máy Chiller, tháp giải nhiệt & AHU tòa nhà | Design Hub #Shorts',
  'mep-vrv': 'Thiết kế điều hòa trung tâm VRV / VRF & chọn công suất | Design Hub #Shorts',
  'mep-hvac-design': 'Tính tải lạnh & bội số trao đổi gió HVAC TCVN 5687 | Design Hub #Shorts',
  'mep-hvac-terms': 'Tra nhanh biểu đồ không khí ẩm & thông số tiện nghi HVAC | Design Hub #Shorts',
  'mep-lamps': 'So sánh các loại đèn LED, huỳnh quang & chỉ số CRI | Design Hub #Shorts',
  'mep-smoke': 'Thiết kế chống khói lối thoát nạn & tạo áp cầu thang QCVN 06 | Design Hub #Shorts',
  'mep-substation': 'Bố trí trạm biến áp, máy phát & phòng tủ điện tòa nhà | Design Hub #Shorts',
  'mep-water': 'Thiết kế cấp nước, bể chứa & thiết bị vệ sinh chuẩn TCVN | Design Hub #Shorts',
  bathroom: 'Tiêu chuẩn thiết kế phòng tắm & khu vệ sinh chuẩn QCVN | Design Hub #Shorts',
  'gym-yoga': 'Bố trí phòng gym & yoga: Diện tích, thông gió & âm học | Design Hub #Shorts',
  siteplan: 'Quy hoạch tổng mặt bằng & phân tích nắng gió hiện trạng | Design Hub #Shorts',
  lighting: 'Chiếu sáng kiến trúc: Tính độ rọi Lux & ban ngày chuẩn TCVN | Design Hub #Shorts',
  acoustics: 'Âm học kiến trúc: Cách âm vách, trần & tiêu âm chuẩn QCVN | Design Hub #Shorts',
  'architecture-styles': 'Nhận diện phong cách kiến trúc & vật liệu mặt đứng phổ biến | Design Hub #Shorts',
  amenities: 'Thiết kế tiện ích chung cư: Hồ bơi, sảnh & phòng sinh hoạt | Design Hub #Shorts',
  materials: 'Chọn vật liệu kiến trúc, độ bền & chống cháy theo QCVN 06 | Design Hub #Shorts',
  'floor-finishes': 'So sánh vật liệu hoàn thiện sàn, chống trượt & hao hụt | Design Hub #Shorts',
  'tiles-flooring': 'Tính gạch & đá ốp lát: Khổ gạch, ron & tiêu chuẩn thi công | Design Hub #Shorts',
  'terrazzo-mosaic': 'Thiết kế đá mài terrazzo & gạch mosaic bền đẹp thực tế | Design Hub #Shorts',
  curtain: 'Chọn rèm cửa & che nắng cửa sổ tiết kiệm điện điều hòa | Design Hub #Shorts',
  'landscape-utilities': 'Hạ tầng tiện ích cảnh quan: Tưới tự động, thoát nước & chiếu sáng | Design Hub #Shorts',
  landscape: 'Thiết kế cảnh quan, tỷ lệ cây xanh & lối đi chuẩn QCVN | Design Hub #Shorts',
  'landscape-elements': 'Chi tiết thành phần cảnh quan: Pergola, ghế & lối dạo bộ | Design Hub #Shorts',
  'green-roof': 'Thiết kế mái xanh: Cấu tạo chống thấm, tải trọng & thoát nước | Design Hub #Shorts',
  garden: 'Các loại sân vườn: Bố cục, phong cách & thoát nước nhà ở | Design Hub #Shorts',
  plants: 'Chọn cây xanh cảnh quan theo vùng khí hậu & bóng mát VN | Design Hub #Shorts',
  'water-features': 'Thiết kế mặt nước cảnh quan, hồ bơi & tính bốc hơi bơm | Design Hub #Shorts',
  facades: 'Thiết kế mặt đứng kiến trúc: Che nắng, thông gió & bảo trì | Design Hub #Shorts',
  overhang: 'Tính kích thước ô văng cửa đi, cửa sổ che nắng mưa VN | Design Hub #Shorts',
  thermal: 'Tính hệ số truyền nhiệt U-value vỏ bao che QCVN 09 | Design Hub #Shorts',
  'heat-transfer': 'Cơ chế truyền nhiệt qua tường mái & cân bằng nhiệt | Design Hub #Shorts',
  windows: 'Thiết kế cửa sổ: Thông gió, che nắng & chọn kính chuẩn | Design Hub #Shorts',
  microclimate: 'Thiết kế vi khí hậu đô thị, hẻm gió & giảm đảo nhiệt | Design Hub #Shorts',
  sustainable: 'Kiến trúc bền vững: Tiết kiệm năng lượng & nước hiệu quả | Design Hub #Shorts',
  'sustainable-design': 'Công cụ tính điện mặt trời, thu nước mưa & điểm xanh | Design Hub #Shorts',
  office: 'Thiết kế tòa nhà văn phòng: Mặt bằng sàn, thang máy & QCVN | Design Hub #Shorts',
  podium: 'Thiết kế khối đế thương mại, dốc hầm & an toàn PCCC | Design Hub #Shorts',
  resort: 'Thiết kế khu nghỉ dưỡng: Phân khu, khí hậu & địa hình dốc | Design Hub #Shorts',
  space: 'Tổ chức không gian kiến trúc, tỷ lệ & liên hệ công năng | Design Hub #Shorts',
  retail: 'Thiết kế bán lẻ & hoàn thiện mặt bằng thuê F&B chuẩn | Design Hub #Shorts',
  hospital: 'Thiết kế bệnh viện: Phân luồng sạch-bẩn & HVAC y tế | Design Hub #Shorts',
  education: 'Thiết kế trường học: Quy chuẩn lớp học, sân chơi & PCCC | Design Hub #Shorts',
  'social-housing': 'Quy chuẩn nhà ở xã hội: Diện tích căn hộ, bãi xe & NFA | Design Hub #Shorts',
  'affordable-house': 'Thiết kế nhà ở giá rẻ tối ưu chi phí & công năng VN | Design Hub #Shorts',
  signage: 'Thiết kế biển báo, chỉ dẫn & bảng hiệu chuẩn QCVN | Design Hub #Shorts'
};

function buildRawPage({ slug, group, title, summary, tabs, codes, localVideo, hasViJson, hasZhJson, hasEnJson }) {
  const pageUrl = slug === 'hub' ? BASE_URL : `${BASE_URL}${slug}/`;
  const primaryCode = codes[0] || 'QCVN / TCVN';
  const shortCode = primaryCode.replace(/\/BXD$/i, '');
  const tabListEn = tabs.slice(0, 4).map((t) => t[1]);
  const primaryTab = tabs[0] ? tabs[0][1] : title.en;
  const secondTab = tabs[1] ? tabs[1][1] : 'Drawings & rules';
  const thirdTab = tabs[2] ? tabs[2][1] : 'Quick calculator';
  const groupLabel = GROUP_LABELS[group] || GROUP_LABELS.hub;
  const utmLinks = buildUtmLinks(slug);
  const hashtags = makeHashtags(slug, group, codes);

  const hook3s = {
    en: `Stop digging through PDFs — check ${title.en} (${shortCode}) live in 30 seconds!`,
    vi: `Đừng lục PDF nữa — tra nhanh ${title.vi} (${shortCode}) trực quan trong 30 giây!`,
    zh: `告别翻找PDF——30秒实时查清「${title.zh}」(${shortCode})核心指标！`
  };

  const script15to30s = [
    {
      time: '00:00–00:03',
      beat: 'Hook (3s)',
      scene: `Bright architectural light-mode hero opens with bold headline and statutory red accent bar for ${title.en}.`,
      uiAction: `Display page header of /${slug === 'hub' ? '' : slug + '/'} with EN/VI/中文 switch visible at top-right.`,
      onScreenText: {
        en: `${title.en.toUpperCase()} IN 30s`,
        vi: `TRA NHANH ${title.vi.toUpperCase()}`,
        zh: `30秒速查：${title.zh}`
      },
      voiceover: hook3s
    },
    {
      time: '00:03–00:25',
      beat: 'Self-Check & Live Tool Walkthrough',
      scene: `Smooth zoom-in on bright white card controls: sliders, live drawings, and numbered tabs ("${primaryTab}").`,
      uiAction: `Open tab "${primaryTab}", enter project parameters, then inspect "${secondTab}" and "${thirdTab}".`,
      onScreenText: {
        en: `01 · Pick parameters & verify ${shortCode}`,
        vi: `01 · Nhập thông số & đối chiếu ${shortCode}`,
        zh: `01 · 输入参数并核对 ${shortCode}`
      },
      voiceover: {
        en: `Step 1: open ${title.en}, enter your project values, and inspect scaled drawings against ${shortCode}.`,
        vi: `Bước 1: mở trang ${title.vi}, nhập thông số dự án và đối chiếu ngay bản vẽ đúng tỷ lệ theo ${shortCode}.`,
        zh: `第一步：打开「${title.zh}」，输入项目参数并对照 ${shortCode} 比例图纸即时校核。`
      }
    },
    {
      time: '00:25–00:45',
      beat: 'Result & Practical Value',
      scene: `Animated comparison table & metric cards reveal pass/fail thresholds row by row.`,
      uiAction: `Highlight key QCVN numbers and city differences (HCMC vs Hanoi) to avoid permit rejection.`,
      onScreenText: {
        en: `02 · Faster & code-accurate permit checks`,
        vi: `02 · Nhanh hơn · Chuẩn quy chuẩn · Tránh lỗi thẩm định`,
        zh: `02 · 高效合规 · 避免报建退件`
      },
      voiceover: {
        en: `You immediately see governing limits and avoid costly permit revisions.`,
        vi: `Bạn nắm ngay con số kiểm soát cốt lõi, thiết kế nhanh hơn và tránh bị trả hồ sơ thẩm định.`,
        zh: `立即掌握核心控制指标，提升效率并避免报批返工。`
      }
    },
    {
      time: '00:45–00:55',
      beat: 'CTA & Circle Link',
      scene: `APC red badge outro card with free tool link + next page in the Circle Link.`,
      uiAction: `Point to pinned comment / description UTM link and next explorer in series.`,
      onScreenText: {
        en: `03 · Free tool in description & pinned comment`,
        vi: `03 · Dùng miễn phí tại link mô tả & bình luận ghim`,
        zh: `03 · 点击简介或置顶评论免费使用`
      },
      voiceover: {
        en: `Tap the free link in the description or pinned comment to try ${title.en} now.`,
        vi: `Bấm vào link miễn phí ở mô tả hoặc bình luận ghim để tự kiểm tra cho dự án của bạn ngay hôm nay!`,
        zh: `点击简介或置顶评论中的免费链接，立即体验「${title.zh}」。`
      }
    }
  ];

  const titleVi = fitTitle(CUSTOM_SHORT_TITLES[slug] || `${title.vi}: Tra nhanh ${shortCode} trong 30s | Design Hub #Shorts`, 88);
  const titleEn = fitTitle(`${title.en}: Check ${shortCode} in 30s | Design Hub #Shorts`, 88);
  const titleZh = fitTitle(`${title.zh}：30秒速查 ${shortCode} | Design Hub #Shorts`, 88);

  const aiPrompts = {
    veo: `Vertical 9:16 architectural light-mode explainer (50s, bright #FFFFFF / #F6F8FA drafting grid, statutory red #C8191E, blueprint blue #0469A8, dark charcoal #14181F typography). Interactive walkthrough of "${title.en}" (${summary.en}) verified to ${primaryCode}. Smooth zoom/pan over live sliders, scaled SVG technical drawings, row-by-row animated metric cards, and APC red square logo outro. Crisp Vietnamese captions inside 9:16 safe zone.`,
    runway: `Bright minimalist architectural UI motion, light drafting paper background (#F6F8FA), clean white cards (#FFFFFF), smooth ease-out push-in camera across technical drawings for "${title.en}" (${summary.en}) and ${primaryCode} callouts.`,
    capcut: `Format: 9:16 YouTube Shorts (1080x1920, 50s). Style: APC Light Architectural (#FFFFFF/#F6F8FA, bold dark ink #14181F, red #C8191E accents). Beats: 0-3s Hook; 3-35s Live UI walkthrough + animated table; 35-48s Result & Value; 48-55s APC Outro CTA. Subtitles strictly above 220px bottom & 140px right safe zones.`,
    remotion: {
      compositionId: `ApcShort_${slug.replace(/[^a-zA-Z0-9]/g, '_')}`,
      fps: 24,
      durationInFrames: 1200,
      formats: ['1080x1920', '1920x1080'],
      theme: 'apc-light',
      palette: { bg: '#FFFFFF', paper: '#F6F8FA', ink: '#14181F', mute: '#56606D', red: '#C8191E', blue: '#0469A8', ok: '#1D6B3F' },
      props: { slug, group, title, summary, primaryCode, tabs: tabListEn, hook3s, ctaUrl: utmLinks.vi.youtube_shorts }
    }
  };

  return {
    slug,
    url: pageUrl,
    group,
    groupLabel,
    hasLocalVideo: !!localVideo,
    localVideoFile: localVideo,
    localAssets: scanLocalAssets(slug),
    languages: {
      en: true,
      vi: hasViJson || slug === 'affordable-house' || slug === 'hub',
      zh: hasZhJson || slug === 'hub',
      sourceLang: hasEnJson ? 'vi' : 'en'
    },
    tabCount: tabs.length,
    tabs: tabs.slice(0, 6).map((t) => ({ id: t[0], label: t[1] })),
    codes,
    title,
    summary,
    hook3s,
    script15to30s,
    aiPrompts,
    social: {
      title: { en: titleEn, vi: titleVi, zh: titleZh },
      description: { en: '', vi: '', zh: '' },
      pinnedComment: { en: '', vi: '', zh: '' },
      hashtags,
      utmLinks
    }
  };
}

function wireCircleLinks(entries, registry) {
  const total = entries.length;
  const bySlug = Object.create(null);
  entries.forEach((e) => { bySlug[e.slug] = e; });

  const hubUtm = (lang, med) =>
    `${BASE_URL}hub/?lang=${lang}&utm_source=youtube_shorts&utm_medium=${med}&utm_campaign=apc_circle_hub`;

  /* Topic clusters so Related Videos NEVER cross-link unrelated subjects (e.g. structure -> mep-lamps) */
  const TOPIC_CLUSTERS = {
    planning: ['setback', 'far', 'density', 'masterplan', 'siteplan', 'guidelines', 'design-checklist', 'architecture-design', 'social-housing', 'affordable-house', 'lowrise', 'podium', 'office', 'resort', 'retail', 'hospital', 'education', 'amenities', 'hub'],
    structure: ['flat-slab', 'foundation', 'structure-components', 'components', 'civil-engineering', 'isolated-footing', 'rebar', 'construction-method'],
    interior: ['unit-design', 'kitchen', 'bathroom', 'bedroom', 'curtain', 'gym-yoga', 'space', 'parking'],
    materials: ['tiles-flooring', 'floor-finishes', 'terrazzo-mosaic', 'materials', 'signage'],
    fire: ['fire', 'mep-smoke', 'staircase', 'elevator', 'refuge-room', 'basement'],
    mep: ['mep-services', 'mep-lamps', 'mep-substation', 'mep-water', 'mep-electrical', 'mep-electrical-fixtures', 'mep-sewerage', 'mep-hvac-plant', 'mep-vrv', 'mep-hvac-design', 'mep-hvac-terms', 'mep-solar', 'mep-solar-cells', 'mep-solar-homes'],
    climate: ['ventilation', 'facades', 'overhang', 'thermal', 'heat-transfer', 'windows', 'microclimate', 'lighting', 'acoustics', 'sustainable', 'sustainable-design', 'architecture-styles'],
    landscape: ['landscape', 'landscape-elements', 'landscape-utilities', 'green-roof', 'garden', 'plants', 'water-features']
  };
  const CLUSTER_FALLBACK = {
    planning: ['climate', 'fire', 'structure'],
    structure: ['planning', 'fire'],
    interior: ['climate', 'planning', 'materials'],
    materials: ['structure', 'interior', 'planning'],
    fire: ['planning', 'structure'],
    mep: ['fire', 'planning'],
    climate: ['planning', 'interior'],
    landscape: ['climate', 'planning']
  };
  const clusterOf = (slug) => {
    for (const [k, list] of Object.entries(TOPIC_CLUSTERS)) {
      if (list.includes(slug)) return k;
    }
    return 'planning';
  };
  const pickRelatedInCluster = (slug) => {
    const cName = clusterOf(slug);
    const searchClusters = [cName, ...(CLUSTER_FALLBACK[cName] || []), 'planning'];
    const passes = [
      (cr) => cr && cr.videoId && cr.status === 'public',
      (cr) => cr && cr.videoId && cr.status === 'scheduled',
      (cr) => cr && cr.videoId
    ];
    for (const accept of passes) {
      for (const cname of searchClusters) {
        const members = TOPIC_CLUSTERS[cname] || [];
        const pool = members.filter((cand) => cand !== slug && accept(registry.videos && registry.videos[cand]) && bySlug[cand]);
        if (pool.length) {
          const picked = pool[slugHash(slug) % pool.length];
          const cr = registry.videos[picked];
          return { cluster: cName, slug: picked, videoId: cr.videoId, status: cr.status, crossCluster: cname !== cName };
        }
      }
    }
    const hubId = (registry.videos && registry.videos.hub && registry.videos.hub.videoId) || null;
    return { cluster: cName, slug: 'hub', videoId: hubId, status: 'private', crossCluster: true };
  };
  const slugHash = (s) => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  };

  entries.forEach((e, idx) => {
    const prev = entries[(idx - 1 + total) % total];
    const next = entries[(idx + 1) % total];
    const reg = (registry.videos && registry.videos[e.slug]) || null;
    const nextReg = (registry.videos && registry.videos[next.slug]) || null;

    const rel = pickRelatedInCluster(e.slug);
    const nextVideoSlug = rel.slug;
    const nextVideoId = rel.videoId;

    const nextPageUtmVi = `${BASE_URL}${next.slug === 'hub' ? 'hub/' : next.slug + '/'}?lang=vi&utm_source=youtube_shorts&utm_medium=circle_next&utm_campaign=apc_video_${e.slug.replace(/-/g, '_')}`;
    const nextPageUtmEn = `${BASE_URL}${next.slug === 'hub' ? 'hub/' : next.slug + '/'}?lang=en&utm_source=youtube_shorts&utm_medium=circle_next&utm_campaign=apc_video_${e.slug.replace(/-/g, '_')}`;
    const nextPageUtmZh = `${BASE_URL}${next.slug === 'hub' ? 'hub/' : next.slug + '/'}?lang=zh&utm_source=youtube_shorts&utm_medium=circle_next&utm_campaign=apc_video_${e.slug.replace(/-/g, '_')}`;

    e.youtube = {
      videoId: reg ? reg.videoId : null,
      status: reg ? reg.status : 'unlisted_pending',
      studioUrl: reg ? reg.studioUrl : null,
      watchUrl: reg ? reg.watchUrl : null,
      publishAt: reg ? (reg.publishAt || null) : null,
      file: reg ? reg.file : e.localVideoFile
    };

    e.circleLink = {
      index: idx + 1,
      total,
      cluster: rel.cluster,
      prevSlug: prev.slug,
      prevTitleVi: prev.title.vi,
      nextSlug: next.slug,
      nextTitleVi: next.title.vi,
      nextTitleEn: next.title.en,
      nextTitleZh: next.title.zh,
      nextPageUtmVi,
      hubUrlVi: hubUtm('vi', 'circle_hub'),
      nextVideoSlug,
      nextVideoId,
      nextDirectVideoId: nextReg ? nextReg.videoId : null
    };

    const primaryCode = e.codes[0] || 'QCVN / TCVN';
    const relTitleVi = bySlug[nextVideoSlug] ? bySlug[nextVideoSlug].title.vi : 'Design Hub';
    const relLine = nextVideoId
      ? `\n\nXem thêm cùng chủ đề (${relTitleVi}): https://www.youtube.com/watch?v=${nextVideoId}`
      : '';
    const vIdx = slugHash(e.slug) % 4;
    const viTemplates = [
      `${e.title.vi}: tóm tắt nhanh điểm cần lưu ý theo ${primaryCode}.\nDùng thử bản tương tác: ${e.social.utmLinks.vi.youtube_shorts}${relLine}\n\n${e.social.hashtags.slice(0, 6).join(' ')}`,
      `Kiểm tra ${e.title.vi} trực quan trong vài chục giây — đối chiếu ${primaryCode}.\nMở công cụ: ${e.social.utmLinks.vi.youtube_shorts}${relLine}\n\nTrọn bộ 81 trang: ${hubUtm('vi', 'circle_hub')}\n${e.social.hashtags.slice(0, 6).join(' ')}`,
      `Tránh sai sót khi áp dụng ${primaryCode} cho phần ${e.title.vi} (${e.summary.vi}).\nThực hành ngay: ${e.social.utmLinks.vi.youtube_shorts}${relLine}\n\n${e.social.hashtags.slice(0, 6).join(' ')}`,
      `Ghi chú nhanh ${e.title.vi} (${primaryCode}) dành cho KTS & kỹ sư.\nLink mở công cụ: ${e.social.utmLinks.vi.youtube_shorts}${relLine}\n\n${e.social.hashtags.slice(0, 6).join(' ')}`
    ];

    e.social.description = {
      vi: viTemplates[vIdx],
      en: `${e.title.en} (${e.summary.en}) — interactive check verified to ${primaryCode}.\n\n` +
        `Open tool: ${e.social.utmLinks.en.youtube_shorts}\n` +
        `All 81 APC Design Hub explorers: ${hubUtm('en', 'circle_hub')}\n\n` +
        `${e.social.hashtags.slice(0, 6).join(' ')}`,
      zh: `「${e.title.zh}」（${e.summary.zh}）— 对照 ${primaryCode} 的交互式速查工具。\n\n` +
        `打开工具：${e.social.utmLinks.zh.youtube_shorts}\n` +
        `全部 81 个专题：${hubUtm('zh', 'circle_hub')}\n\n` +
        `${e.social.hashtags.slice(0, 6).join(' ')}`
    };

    e.social.pinnedComment = {
      vi: `📌 Mở miễn phí công cụ ${e.title.vi} trong video (EN / VI / 中文):\n👉 ${e.social.utmLinks.vi.youtube_pinned}\n\n` +
        `🔁 Trang tiếp theo trong chuỗi (${next.title.vi}):\n👉 ${nextPageUtmVi}\n\n` +
        `🏠 Trọn bộ 81 công cụ Design Hub: ${hubUtm('vi', 'pinned_comment')}`,
      en: `📌 Open ${e.title.en} free (EN / VI / 中文):\n👉 ${e.social.utmLinks.en.youtube_pinned}\n\n` +
        `🔁 Next in series (${next.title.en}):\n👉 ${nextPageUtmEn}\n\n` +
        `🏠 All 81 Design Hub tools: ${hubUtm('en', 'pinned_comment')}`,
      zh: `📌 免费打开「${e.title.zh}」（EN / VI / 中文）：\n👉 ${e.social.utmLinks.zh.youtube_pinned}\n\n` +
        `🔁 下一专题（${next.title.zh}）：\n👉 ${nextPageUtmZh}\n\n` +
        `🏠 全部 81 个专题中心：${hubUtm('zh', 'pinned_comment')}`
    };
  });
}

function writeCircleMatrixMarkdown(entries, registry) {
  const lines = [
    '# Ma trận Liên kết Vòng tròn (Circle Link) — Toàn bộ 82 trang APC Design Hub',
    '',
    `Kênh YouTube: **${registry.channel.name}** (\`${registry.channel.handle}\`) · ${registry.channel.url}`,
    '',
    'Sơ đồ khép kín toàn hệ thống: `Hub → 01 Guidelines → ... → 81 Signage → Hub` (`Page A → Video A → Page B → Video B → ... → Page A`).',
    '',
    '| # | Trang hiện tại (`slug`) | Trang kế tiếp trong vòng tròn | Video ID | Trạng thái | Link UTM chuẩn (Shorts → Web) |',
    '| ---: | --- | --- | --- | --- | --- |'
  ];
  for (const e of entries) {
    const vid = e.youtube.videoId ? `\`${e.youtube.videoId}\`` : '_(Chưa xuất bản)_';
    const st = e.youtube.videoId ? e.youtube.status : (e.hasLocalVideo ? 'local-ready' : 'planned');
    lines.push(
      `| ${e.circleLink.index} | **${e.title.vi}** (\`${e.slug}\`) | ${e.circleLink.nextTitleVi} (\`${e.circleLink.nextSlug}\`) | ${vid} | ${st} | \`${e.social.utmLinks.vi.youtube_shorts}\` |`
    );
  }
  lines.push('');
  fs.mkdirSync(path.dirname(MATRIX_MD_PATH), { recursive: true });
  fs.writeFileSync(MATRIX_MD_PATH, lines.join('\n'), 'utf8');
}

function main() {
  const hubBySlug = loadHubData();
  const relTopics = loadRelatedTopics();
  const navOrder = loadNavOrder();
  const registry = loadRegistry();

  const rawBySlug = Object.create(null);

  /* 0. Root Hub */
  rawBySlug.hub = buildRawPage({
    slug: 'hub',
    group: 'hub',
    title: {
      en: 'APC Design Knowledge Hub (81 Explorers)',
      vi: 'Trung tâm kiến thức thiết kế APC (81 trang)',
      zh: 'APC 越南建筑设计知识中心（81个专题）'
    },
    summary: {
      en: '81 interactive explorers · 8 design groups · 2026–2027 Vietnam QCVN & TCVN codes',
      vi: '81 trang tra cứu tương tác · 8 nhóm thiết kế · Quy chuẩn QCVN & TCVN 2026–2027',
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
    localVideo: findLocalVideo('hub'),
    hasViJson: true,
    hasZhJson: true,
    hasEnJson: false
  });

  /* 1..81 Scan real explorer folders */
  const dirs = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'tools' && d.name !== 'docs' && d.name !== 'hub')
    .map((d) => d.name)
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

    rawBySlug[slug] = buildRawPage({
      slug,
      group: (hd && hd.g) || 'spaces',
      title: { en: enTitle, vi: viTitle, zh: zhTitle },
      summary: { en: enSub, vi: viSub, zh: zhSub },
      tabs,
      codes,
      localVideo: findLocalVideo(slug),
      hasViJson: fs.existsSync(path.join(ROOT, slug, 'vi.json')),
      hasZhJson: fs.existsSync(path.join(ROOT, slug, 'zh.json')),
      hasEnJson: fs.existsSync(path.join(ROOT, slug, 'en.json'))
    });
  }

  /* Order strictly along canonical Circle Link ring: hub -> apc-nav.js PAGES -> any extra -> back to hub */
  const orderedSlugs = ['hub'];
  for (const s of navOrder) {
    if (rawBySlug[s] && !orderedSlugs.includes(s)) orderedSlugs.push(s);
  }
  for (const s of Object.keys(rawBySlug).sort()) {
    if (!orderedSlugs.includes(s)) orderedSlugs.push(s);
  }

  const entries = orderedSlugs.map((s) => rawBySlug[s]);
  wireCircleLinks(entries, registry);
  writeCircleMatrixMarkdown(entries, registry);

  const manifest = {
    schemaVersion: '1.1.0',
    generatedAt: new Date().toISOString().slice(0, 10),
    baseUrl: BASE_URL,
    channel: registry.channel,
    brandStyle: {
      tone: 'light-architectural',
      palette: { bg: '#FFFFFF', paper: '#F6F8FA', ink: '#14181F', red: '#C8191E', blue: '#0469A8', ok: '#1D6B3F' },
      languages: ['en', 'vi', 'zh'],
      formats: ['9:16 YouTube Shorts (1080x1920)', '16:9 YouTube (1920x1080)']
    },
    counts: {
      totalPages: entries.length,
      explorers: entries.length - 1,
      hubIncluded: true,
      withLocalVideo: entries.filter((e) => e.hasLocalVideo).length,
      publishedOrDraftOnYoutube: entries.filter((e) => !!e.youtube.videoId).length,
      skippedRedirectDirs: skippedRedirects.length
    },
    circleOrder: orderedSlugs,
    skippedRedirectDirs: skippedRedirects,
    pages: entries
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`video-manifest v1.1: ${entries.length} pages wired in Circle Link (local videos: ${manifest.counts.withLocalVideo}, YouTube registered: ${manifest.counts.publishedOrDraftOnYoutube}) -> tools/video-manifest.json & docs/circle-link-matrix.md`);
}

main();
