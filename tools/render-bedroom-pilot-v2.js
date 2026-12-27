#!/usr/bin/env node
/* APC Design Hub: Upgraded Bedroom Architectural Infographic — bedroom-pilot-vi.mp4 (25.20s, 9:16, 30fps).
   Visual style inspired by the 3 user reference infographics:
   1) Warm neutral 2D architectural floor plans (cream, light oak, espresso walls, pill labels, curved leaders).
   2) Grid-backed bed placement diagrams (✓/✕ stickers, golden sightline cone, warning triangles).
   3) Minimalist pastel isometric bedroom cutaways (DO vs DO NOT banners, flow arrows, serene palette swatches).
   Synced strictly to the exact voice pauses in bedroom-pilot-vi.orig.mp4 (25.20s, zero audio drift!).
   Outputs to tools/pilot-sections/bedroom-pilot-vi.mp4 and updates bedroom-pilot-poster-vi.jpg. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'bedroom-pilot-vi.orig.mp4');
const OUT_MP4 = path.join(OUT_DIR, 'bedroom-pilot-vi.mp4');
const POSTER_JPG = path.join(OUT_DIR, 'bedroom-pilot-poster-vi.jpg');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DURATION = 25.20;

// Exact timestamps aligned to silence gaps in bedroom-pilot-vi.orig.mp4
const TIMELINE = [
  {
    id: 'hook',
    badge: '01 · VẤN ĐỀ THƯỜNG GẶP',
    h1: 'PHÒNG NGỦ ĐÓNG KÍN',
    h2: 'GIÓ LẠNH & TÍCH TỤ CO₂',
    accent: '#C8463E',
    accentBg: '#FBE6E4',
    start: 0.00,
    end: 5.39,
    caption: 'Đóng kín, điều hòa thổi thẳng mặt dễ viêm họng & tích CO₂'
  },
  {
    id: 'step1',
    badge: '02 · BƯỚC 1: BỐ TRÍ GIƯỜNG',
    h1: 'ĐẶT ĐẦU GIƯỜNG TỰA TƯỜNG',
    h2: 'LỆCH TRỤC CỬA, NÉ GIÓ LẠNH',
    accent: '#3A8D5E',
    accentBg: '#E0F0E6',
    start: 5.39,
    end: 9.20,
    caption: 'Bước 1: Tựa tường đặc, lệch cửa & né gió lạnh'
  },
  {
    id: 'step2',
    badge: '03 · BƯỚC 2: CHIẾU SÁNG',
    h1: 'BỐ TRÍ 3 LỚP ĐÈN',
    h2: 'ÁNH SÁNG ẤM 2700K THƯ GIÃN',
    accent: '#C77A22',
    accentBg: '#FBF0DC',
    start: 9.20,
    end: 13.20,
    caption: 'Bước 2: 3 lớp đèn vàng ấm 2700K dễ vào giấc'
  },
  {
    id: 'zoom',
    badge: '04 · GIÓ TƯƠI & OXY',
    h1: 'THÔNG GIÓ CHÉO NHẸ',
    h2: 'LỌC BỤI & ỔN ĐỊNH CO₂',
    accent: '#2E748D',
    accentBg: '#DCEEF2',
    start: 13.20,
    end: 17.03,
    caption: 'Thêm khe gió tươi lọc bụi · thông gió chéo nhẹ'
  },
  {
    id: 'compare',
    badge: '05 · KHÔNG GIAN LÝ TƯỞNG',
    h1: 'YÊN TĨNH · THOÁNG SẠCH',
    h2: 'THỨC DẬY TỈNH TÁO HƠN',
    accent: '#3A8D5E',
    accentBg: '#E0F0E6',
    start: 17.03,
    end: 20.67,
    caption: 'Cả gia đình ngủ sâu & thức dậy tràn năng lượng ✓'
  },
  {
    id: 'cta',
    badge: '06 · DESIGN HUB',
    h1: 'TỐI ƯU KHÔNG GIAN SỐNG',
    h2: 'ĐƠN GIẢN · KHOA HỌC',
    accent: '#2B241E',
    accentBg: '#EAE2D6',
    start: 20.67,
    end: 25.20,
    caption: 'Follow Design Hub để xem thêm giải pháp sống khỏe!'
  }
];

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function getFfmpegPath() {
  return execFileSync('python', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).trim();
}
async function waitForDebugger(port, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) {
        const p = (await r.json()).find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (p) return p.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome debugger timeout');
}
class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pend = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pend.has(m.id)) {
        const { res, rej } = this.pend.get(m.id);
        this.pend.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      }
    });
  }
  send(method, params = {}) {
    const id = this.id++;
    return new Promise((res, rej) => {
      this.pend.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws.close(); } catch {} }
}

function buildHtml() {
  const safe = JSON.stringify(TIMELINE).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<style>
  html, body { margin: 0; padding: 0; background: #FBF7F0; overflow: hidden; }
  canvas { display: block; }
</style>
</head>
<body>
<canvas id="c" width="1080" height="1920"></canvas>
<script>
const timeline = ${safe};
const c = document.getElementById('c');
const ctx = c.getContext('2d');

// ── Warm Architectural Pastel Palette (from 3 reference images) ──
const C = {
  bg: '#FBF7F0',
  card: '#FFFFFF',
  cardAlt: '#F7F2EA',
  grid: 'rgba(43,36,30,0.042)',
  ink: '#2B241E',
  inkSoft: '#5C534A',
  muted: '#8B8075',
  border: '#DDD3C5',
  wood: '#D2B187',
  woodLight: '#E5CFAF',
  woodDark: '#A8845B',
  beige: '#EDE1D0',
  sage: '#3A8D5E',
  sageDark: '#276B45',
  sageBg: '#E1F0E7',
  sageSoft: '#C5E3D1',
  red: '#C8463E',
  redDark: '#9E2F29',
  redBg: '#FBE6E4',
  redSoft: '#F3C7C3',
  blue: '#2E748D',
  blueLight: '#56A4BD',
  blueBg: '#DDEFF4',
  blueWall: '#C7DFE6',
  cyan: '#3BA3C4',
  amber: '#D98E2B',
  amberDeep: '#B56B14',
  amberGlow: '#F8D68D',
  amberBg: '#FCF1DC',
  gray: '#E4E2DD',
  grayDark: '#B8B3AA',
  white: '#FFFFFF'
};

const FONT = '"Segoe UI", "Arial", sans-serif';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => { const x = clamp(t); return 1 - Math.pow(1 - x, 3); };
const easeInOut = (t) => { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, t) => a + (b - a) * clamp(t);

// ── Vector Drawing Helpers ──
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function card(x, y, w, h, r = 26, stroke = C.border, fill = C.card, lw = 2.5, shadow = true) {
  ctx.save();
  if (shadow) {
    ctx.shadowColor = 'rgba(43,36,30,0.08)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
  }
  rr(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  ctx.restore();
}

function pill(cx, cy, text, bg = C.beige, fg = C.ink, border = null, fontSize = 22, px = 22, h = 44) {
  ctx.save();
  ctx.font = '800 ' + fontSize + 'px ' + FONT;
  const tw = ctx.measureText(text).width;
  const w = tw + px * 2;
  rr(cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
  return w;
}

function drawCheck(cx, cy, r = 28, bg = C.sage, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(58,141,94,0.28)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(4, r * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, r * 0.02);
  ctx.lineTo(-r * 0.12, r * 0.34);
  ctx.lineTo(r * 0.44, -r * 0.30);
  ctx.stroke();
  ctx.restore();
}

function drawCross(cx, cy, r = 28, bg = C.red, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(200,70,62,0.28)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(4, r * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, -r * 0.34);
  ctx.lineTo(r * 0.34, r * 0.34);
  ctx.moveTo(r * 0.34, -r * 0.34);
  ctx.lineTo(-r * 0.34, r * 0.34);
  ctx.stroke();
  ctx.restore();
}

function drawWarningTri(cx, cy, r = 28, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.95, r * 0.72);
  ctx.lineTo(-r * 0.95, r * 0.72);
  ctx.closePath();
  ctx.fillStyle = '#F7C948';
  ctx.fill();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = C.ink;
  ctx.font = '900 ' + Math.round(r * 1.05) + 'px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, r * 0.18);
  ctx.restore();
}

function arrowLine(x1, y1, x2, y2, col, w = 5, hl = 15, dashed = false, dashOff = 0) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  if (dashed) { ctx.setLineDash([12, 9]); ctx.lineDashOffset = dashOff; }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hl * Math.cos(a - 0.48), y2 - hl * Math.sin(a - 0.48));
  ctx.lineTo(x2 - hl * Math.cos(a + 0.48), y2 - hl * Math.sin(a + 0.48));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function leaderArrow(x1, y1, cx1, cy1, x2, y2, col = C.ink, w = 2.6, hl = 10) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx1, cy1, x2, y2);
  ctx.stroke();
  const a = Math.atan2(y2 - cy1, x2 - cx1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hl * Math.cos(a - 0.5), y2 - hl * Math.sin(a - 0.5));
  ctx.lineTo(x2 - hl * Math.cos(a + 0.5), y2 - hl * Math.sin(a + 0.5));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ── Isometric Projection Helper ──
function makeIso(ox, oy, sx = 1, sy = 1) {
  const cos = 0.866, sin = 0.5;
  return (x, y, z = 0) => [
    ox + (x - y) * cos * sx,
    oy + (x + y) * sin * sy - z * sy
  ];
}
function poly(pts, fill, stroke = C.ink, lw = 2.5) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}
function isoBox(P, x, y, z, dx, dy, dz, topCol, leftCol, rightCol, stroke = C.ink, lw = 2.2) {
  const p000 = P(x, y, z), p100 = P(x + dx, y, z), p110 = P(x + dx, y + dy, z), p010 = P(x, y + dy, z);
  const p001 = P(x, y, z + dz), p101 = P(x + dx, y, z + dz), p111 = P(x + dx, y + dy, z + dz), p011 = P(x, y + dy, z + dz);
  // Left visible face (x+dx side)
  poly([p100, p110, p111, p101], rightCol, stroke, lw);
  // Right visible face (y+dy side)
  poly([p010, p110, p111, p011], leftCol, stroke, lw);
  // Top face
  poly([p001, p101, p111, p011], topCol, stroke, lw);
}

// ── Potted Plant Icon (Isometric) ──
function drawIsoPlant(P, x, y, z = 0, s = 1) {
  isoBox(P, x - 12 * s, y - 12 * s, z, 24 * s, 24 * s, 26 * s, '#E7D5BC', '#C9B193', '#B89E7E', C.ink, 2);
  const top = P(x, y, z + 38 * s);
  const leaves = [
    [-18, -22, 16, -0.5], [18, -22, 16, 0.5], [0, -34, 18, 0],
    [-22, -4, 13, -1.0], [22, -4, 13, 1.0]
  ];
  ctx.save();
  leaves.forEach(([lx, ly, lr, rot]) => {
    ctx.save();
    ctx.translate(top[0] + lx * s, top[1] + ly * s);
    ctx.rotate(rot);
    ctx.fillStyle = '#6FA77F';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, lr * 0.62 * s, lr * 1.05 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

// ── Global Chrome (Background, Progress, Header, Subtitles) ──
function drawBackground(bi, prog, b) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle architectural drafting grid (Ref 2)
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1.2;
  for (let x = 0; x <= 1080; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1920); ctx.stroke();
  }
  for (let y = 0; y <= 1920; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke();
  }

  // Tasteful minimalist corner geometric accents (Ref 1)
  ctx.save();
  ctx.fillStyle = '#EFE6D7';
  ctx.beginPath(); ctx.arc(1080, 0, 150, Math.PI * 0.5, Math.PI); ctx.lineTo(1080, 0); ctx.fill();
  ctx.strokeStyle = '#D5C3AA'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(1080, 0, 178, Math.PI * 0.5, Math.PI); ctx.stroke();
  ctx.fillStyle = '#E8F0F2';
  ctx.beginPath(); ctx.arc(0, 1920, 170, Math.PI * 1.5, Math.PI * 2); ctx.lineTo(0, 1920); ctx.fill();
  ctx.restore();

  // Top segmented progress bar
  const segGap = 6;
  const segW = (1080 - 128 - segGap * (timeline.length - 1)) / timeline.length;
  for (let i = 0; i < timeline.length; i++) {
    const sx = 64 + i * (segW + segGap);
    rr(sx, 36, segW, 8, 4);
    ctx.fillStyle = '#E3DBD0';
    ctx.fill();
    if (i < bi) {
      rr(sx, 36, segW, 8, 4);
      ctx.fillStyle = timeline[i].accent;
      ctx.fill();
    } else if (i === bi) {
      rr(sx, 36, Math.max(8, segW * prog), 8, 4);
      ctx.fillStyle = b.accent;
      ctx.fill();
    }
  }

  // Top badge pill + subtle brand tag
  ctx.save();
  const pw = pill(64 + 195, 86, b.badge, b.accentBg, b.accent, b.accent, 21, 22, 44);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = '800 20px ' + FONT;
  ctx.fillStyle = C.muted;
  ctx.fillText('@apcdesignhub', 1016, 86);
  ctx.restore();

  // Crisp 2-line architectural header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 48px ' + FONT;
  ctx.fillStyle = C.ink;
  ctx.fillText(b.h1, 540, 166);
  ctx.font = '900 46px ' + FONT;
  ctx.fillStyle = b.accent;
  ctx.fillText(b.h2, 540, 228);
  ctx.restore();
}

function drawCaption(b, lt) {
  const a = ease(lt / 0.25);
  ctx.save();
  ctx.globalAlpha = a;
  const cx = 540, cy = 1796;
  rr(64, cy - 48, 952, 96, 48);
  ctx.shadowColor = 'rgba(43,36,30,0.16)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = 'rgba(43,36,30,0.93)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.caption, cx, cy + 1);
  ctx.restore();
}

// ── Scene Helper: Isometric Room Shell ──
function drawIsoShell(P, W, D, H, floorCol, wallLCol, wallRCol, winOpen = false, doorCol = '#F2EAE0') {
  // Base thick slab
  isoBox(P, -14, -14, -22, W + 28, D + 28, 22, floorCol, '#CFC4B4', '#BEB19F', C.ink, 2.5);
  // Floor planks subtle lines
  ctx.save();
  ctx.strokeStyle = 'rgba(43,36,30,0.06)';
  ctx.lineWidth = 1.5;
  for (let i = 40; i < W; i += 44) {
    const a = P(i, 0, 0), b = P(i, D, 0);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  ctx.restore();

  // Back-left wall (y = 0)
  isoBox(P, 0, -14, 0, W, 14, H, '#E8E0D4', wallLCol, '#DCD4C7', C.ink, 2.6);
  // Back-right wall (x = 0)
  isoBox(P, -14, 0, 0, 14, D, H, '#EFE9DE', '#D5CDBD', wallRCol, C.ink, 2.6);

  // Subtle floor corner shadow line
  ctx.save();
  ctx.strokeStyle = 'rgba(43,36,30,0.16)';
  ctx.lineWidth = 2;
  const c0 = P(0, 0, 0), c1 = P(W, 0, 0), c2 = P(0, D, 0), c3 = P(0, 0, H);
  ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(c1[0], c1[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(c2[0], c2[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(c3[0], c3[1]); ctx.stroke();
  ctx.restore();

  // Window on back-left wall (x from 40 to 170)
  const wFill = winOpen ? '#D9F2FA' : '#C9D8DE';
  poly([P(46, 0, 72), P(176, 0, 72), P(176, 0, 168), P(46, 0, 168)], wFill, C.ink, 2.8);
  // Window mullions
  ctx.save();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
  const m1 = P(111, 0, 72), m2 = P(111, 0, 168), m3 = P(46, 0, 120), m4 = P(176, 0, 120);
  ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.moveTo(m3[0], m3[1]); ctx.lineTo(m4[0], m4[1]); ctx.stroke();
  ctx.restore();

  // Curtains flanking window
  poly([P(28, 3, 28), P(52, 3, 28), P(52, 3, 178), P(28, 3, 178)], winOpen ? '#F5F1E9' : '#DFD9CE', C.ink, 1.8);
  poly([P(170, 3, 28), P(194, 3, 28), P(194, 3, 178), P(170, 3, 178)], winOpen ? '#F5F1E9' : '#DFD9CE', C.ink, 1.8);

  // Door on right part of back-left wall (x from 230 to 315)
  poly([P(238, 0, 0), P(318, 0, 0), P(318, 0, 156), P(238, 0, 156)], doorCol, C.ink, 2.6);
  const knob = P(252, 1, 76);
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(knob[0], knob[1], 4, 0, Math.PI * 2); ctx.fill();
}

// ── Scene Helper: Isometric Bed + Sleeping Person ──
function drawIsoBed(P, bx, by, bw, bd, blanketCol = '#A6C8D3', sheetCol = '#FAF7F2', showSleeper = false, asleepHappy = false) {
  // Rug under bed
  poly([P(bx - 28, by - 12, 1), P(bx + bw + 28, by - 12, 1), P(bx + bw + 28, by + bd + 36, 1), P(bx - 28, by + bd + 36, 1)], '#EAE2D3', '#CBBFA9', 1.6);
  // Headboard
  isoBox(P, bx - 4, by - 14, 0, bw + 8, 16, 78, C.woodLight, C.wood, C.woodDark, C.ink, 2.2);
  // Wooden base
  isoBox(P, bx, by, 0, bw, bd, 24, C.wood, C.woodDark, '#94724C', C.ink, 2.2);
  // Mattress
  isoBox(P, bx + 4, by + 4, 24, bw - 8, bd - 8, 22, sheetCol, '#ECE7DE', '#DDD7CC', C.ink, 2);
  // Pillows
  isoBox(P, bx + 14, by + 12, 46, bw * 0.42 - 12, 34, 14, '#FFFFFF', '#ECE9E2', '#DCD7CE', C.ink, 1.8);
  isoBox(P, bx + bw * 0.52, by + 12, 46, bw * 0.42 - 12, 34, 14, '#FFFFFF', '#ECE9E2', '#DCD7CE', C.ink, 1.8);

  if (showSleeper) {
    // Minimalist cozy sleeper head on left pillow
    const hp = P(bx + bw * 0.28, by + 30, 62);
    ctx.save();
    ctx.fillStyle = '#F2C9A5';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(hp[0], hp[1], 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Hair cap
    ctx.fillStyle = '#3B3028';
    ctx.beginPath(); ctx.arc(hp[0], hp[1] - 4, 18, Math.PI, Math.PI * 2); ctx.fill();
    // Closed eyes / expression
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
    if (asleepHappy) {
      ctx.beginPath(); ctx.arc(hp[0] - 6, hp[1] + 2, 3.5, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(hp[0] + 6, hp[1] + 2, 3.5, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(hp[0], hp[1] + 8, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(hp[0] - 9, hp[1] + 1); ctx.lineTo(hp[0] - 3, hp[1] + 3);
      ctx.moveTo(hp[0] + 9, hp[1] + 1); ctx.lineTo(hp[0] + 3, hp[1] + 3); ctx.stroke();
      ctx.beginPath(); ctx.arc(hp[0], hp[1] + 10, 4, Math.PI, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // Blanket covering lower 65% of bed
  isoBox(P, bx + 2, by + 56, 26, bw - 4, bd - 60, 24, blanketCol, '#8BAFC0', '#799CAE', C.ink, 2);
}

// ── Scene 1: Sealed Bedroom, Cold AC Straight on Face, CO2, Fatigue Chart ──
function drawHook(t, lt) {
  const e = ease(lt / 0.55);

  // Hero card
  card(64, 290, 952, 875, 28, C.red, C.card, 3.2);
  // DO NOT top banner (Ref 3 style)
  rr(64, 290, 952, 74, [28, 28, 0, 0]);
  ctx.fillStyle = C.redBg;
  ctx.fill();
  ctx.strokeStyle = C.red;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(64, 364); ctx.lineTo(1016, 364); ctx.stroke();
  drawCross(116, 327, 20, C.red);
  ctx.fillStyle = C.redDark;
  ctx.font = '900 26px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KHÔNG NÊN: ĐÓNG KÍN & GIÓ LẠNH THỔI THẲNG MẶT', 152, 328);

  // Isometric sealed bedroom
  const P = makeIso(545, 580, 1.02, 0.96);
  const W = 355, D = 295, H = 205;
  drawIsoShell(P, W, D, H, '#EDE5DA', '#DCE3E6', '#E9E2D7', false, '#DFD7CB');

  // Lock seal badge on window & door ("ĐÓNG KÍN")
  const wp = P(111, -10, 120);
  pill(wp[0], wp[1] - 48, 'ĐÓNG KÍN ✕', C.redBg, C.redDark, C.red, 17, 14, 32);

  // Bed placed directly beneath AC airflow path
  drawIsoBed(P, 26, 86, 165, 195, '#9FBAC6', '#FAF7F2', true, false);

  // Nightstand
  isoBox(P, 210, 86, 0, 42, 42, 46, C.woodLight, C.wood, C.woodDark, C.ink, 2);

  // Wall-mounted AC unit on back-left wall blowing straight at sleeper face
  isoBox(P, 48, 2, 174, 112, 24, 30, '#F5F7F8', '#E2E9EC', '#CED8DC', C.ink, 2.2);
  ctx.save();
  const ventA = P(56, 26, 180), ventB = P(150, 26, 180);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(ventA[0], ventA[1]); ctx.lineTo(ventB[0], ventB[1]); ctx.stroke();
  ctx.restore();

  // Animated cold blue AC stream arrows blasting straight to sleeper face!
  const acStart = P(104, 28, 172);
  const facePt = P(72, 116, 66);
  for (let i = 0; i < 3; i++) {
    const offX = (i - 1) * 18;
    const prog = ((t * 1.15) + i * 0.33) % 1;
    const x1 = lerp(acStart[0] + offX * 0.5, facePt[0] + offX, 0.08);
    const y1 = lerp(acStart[1], facePt[1], 0.08);
    const x2 = lerp(acStart[0] + offX * 0.5, facePt[0] + offX, 0.94);
    const y2 = lerp(acStart[1], facePt[1], 0.94);
    ctx.save();
    ctx.strokeStyle = 'rgba(59,163,196,0.28)';
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
    const px = lerp(x1, x2, prog);
    const py = lerp(y1, y2, prog);
    arrowLine(px - (x2 - x1) * 0.16, py - (y2 - y1) * 0.16, px + (x2 - x1) * 0.12, py + (y2 - y1) * 0.12, C.cyan, 5.5, 13);
  }

  // Soft red warning aura + pulsing warning triangle near face/throat
  const pulse = 1 + 0.09 * Math.sin(t * 7);
  ctx.save();
  ctx.fillStyle = 'rgba(200,70,62,0.16)';
  ctx.beginPath(); ctx.arc(facePt[0], facePt[1], 34 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawWarningTri(facePt[0] + 46, facePt[1] - 28, 22, pulse);

  // Leader callout for AC cold air / sore throat
  leaderArrow(255, 515, 315, 515, acStart[0] - 22, acStart[1] + 22, C.redDark, 2.6, 10);
  pill(210, 488, 'GIÓ LẠNH THỔI MẶT', C.redBg, C.redDark, C.red, 18, 16, 36);
  pill(210, 540, 'DỄ VIÊM HỌNG ✕', '#FFFFFF', C.red, C.red, 18, 16, 34);

  // Animated CO2 particles trapped inside the sealed room
  const co2Seeds = [
    [180, 150, 110], [240, 185, 85], [290, 120, 125], [210, 225, 145],
    [130, 240, 120], [270, 240, 68], [305, 195, 110], [160, 195, 150],
    [250, 140, 160], [190, 260, 88]
  ];
  co2Seeds.forEach(([sx, sy, sz], i) => {
    const wobX = Math.sin(t * 1.8 + i * 1.7) * 14;
    const wobZ = Math.cos(t * 1.5 + i * 1.3) * 10;
    const pt = P(sx + wobX, sy, sz + wobZ);
    const rad = 11 + (i % 3) * 5;
    ctx.save();
    ctx.fillStyle = 'rgba(200,70,62,0.18)';
    ctx.strokeStyle = 'rgba(200,70,62,0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(pt[0], pt[1], rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (rad >= 14) {
      ctx.fillStyle = C.redDark;
      ctx.font = '800 10px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('CO₂', pt[0], pt[1] + 0.5);
    }
    ctx.restore();
  });

  // CO2 callout pill on right side
  pill(835, 620, 'CO₂ TÍCH TỤ ↑', C.redBg, C.redDark, C.red, 19, 18, 38);
  leaderArrow(800, 642, 760, 668, 725, 690, C.red, 2.5, 9);

  // Subtle corner status stamps
  drawCross(952, 434, 24, C.red);

  // Bottom mini CO2 & Fatigue chart inside hero card
  rr(102, 956, 876, 174, 20);
  ctx.fillStyle = '#FDF6F5';
  ctx.fill();
  ctx.strokeStyle = C.redSoft;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink; ctx.font = '900 22px ' + FONT;
  ctx.fillText('BIỂU ĐỒ TÍCH TỤ CO₂ & MỆT MỎI KHI ĐÓNG KÍN', 132, 992);

  // Chart axes
  const gx = 136, gy = 1098, gw = 540, gh = 84;
  ctx.strokeStyle = '#E0C7C4'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(gx, gy - gh); ctx.lineTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
  // Safe line
  ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(58,141,94,0.6)';
  ctx.beginPath(); ctx.moveTo(gx, gy - 26); ctx.lineTo(gx + gw, gy - 26); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = C.sageDark; ctx.font = '700 15px ' + FONT;
  ctx.fillText('An toàn', gx + 6, gy - 34);

  // Animated rising CO2 curve
  const drawProg = ease(clamp(lt / 2.2));
  ctx.save();
  ctx.strokeStyle = C.red; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const f = (i / steps) * drawProg;
    const xx = gx + f * gw;
    const yy = gy - (16 + Math.pow(f, 0.85) * 62);
    if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  const endX = gx + drawProg * gw;
  const endY = gy - (16 + Math.pow(drawProg, 0.85) * 62);
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(endX, endY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Right-side fatigue meter inside chart strip
  const co2Val = Math.round(lerp(650, 2150, drawProg));
  ctx.textAlign = 'center';
  ctx.fillStyle = C.redDark; ctx.font = '900 42px ' + FONT;
  ctx.fillText(co2Val + '', 820, 1036);
  ctx.fillStyle = C.muted; ctx.font = '800 17px ' + FONT;
  ctx.fillText('ppm CO₂ (quá cao)', 820, 1068);
  pill(820, 1102, 'MỆT MỎI SÁNG DẬY', C.red, '#FFFFFF', null, 15, 14, 28);

  // Bottom 2 key takeaway cards
  card(64, 1200, 462, 480, 24, C.redSoft, C.card, 2.5);
  drawCross(124, 1266, 28, C.red);
  ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '900 28px ' + FONT;
  ctx.fillText('Gió lạnh trực tiếp', 170, 1268);
  ctx.fillStyle = C.inkSoft; ctx.font = '700 23px ' + FONT;
  ctx.fillText('Điều hòa thổi thẳng mặt', 100, 1344);
  ctx.fillText('suốt đêm gây khô cổ,', 100, 1384);
  ctx.fillText('viêm họng & đau đầu.', 100, 1424);
  // Mini throat/wind badge
  rr(100, 1474, 390, 160, 18); ctx.fillStyle = C.redBg; ctx.fill();
  ctx.textAlign = 'center'; ctx.fillStyle = C.redDark; ctx.font = '900 24px ' + FONT;
  ctx.fillText('RỦI RO SỨC KHỎE', 295, 1532);
  ctx.font = '800 21px ' + FONT; ctx.fillStyle = C.inkSoft;
  ctx.fillText('Khô niêm mạc · Ngủ chập chờn', 295, 1578);

  card(554, 1200, 462, 480, 24, C.redSoft, C.card, 2.5);
  drawCross(614, 1266, 28, C.red);
  ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '900 28px ' + FONT;
  ctx.fillText('Phòng bí tích CO₂', 660, 1268);
  ctx.fillStyle = C.inkSoft; ctx.font = '700 23px ' + FONT;
  ctx.fillText('Không có khí tươi mới,', 590, 1344);
  ctx.fillText('nồng độ CO₂ tăng vọt', 590, 1384);
  ctx.fillText('khiến cơ thể uể oải.', 590, 1424);
  rr(590, 1474, 390, 160, 18); ctx.fillStyle = C.redBg; ctx.fill();
  ctx.textAlign = 'center'; ctx.fillStyle = C.redDark; ctx.font = '900 24px ' + FONT;
  ctx.fillText('GIẢM CHẤT LƯỢNG NGỦ', 785, 1532);
  ctx.font = '800 21px ' + FONT; ctx.fillStyle = C.inkSoft;
  ctx.fillText('Thức dậy nặng đầu · Mệt mỏi', 785, 1578);
}

// ── Scene 2: Step 1 — 2D Architectural Floor Plan (Solid Wall, Offset Door, AC Deflected) ──
function drawStep1(t, lt) {
  const e = ease(lt / 0.75);

  card(64, 290, 952, 795, 28, C.sage, C.card, 3.2);
  // DO top banner
  rr(64, 290, 952, 74, [28, 28, 0, 0]);
  ctx.fillStyle = C.sageBg; ctx.fill();
  ctx.strokeStyle = C.sage; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(64, 364); ctx.lineTo(1016, 364); ctx.stroke();
  drawCheck(116, 327, 20, C.sage);
  ctx.fillStyle = C.sageDark; ctx.font = '900 26px ' + FONT;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('NÊN LÀM: ĐẦU GIƯỜNG TỰA TƯỜNG ĐẶC & LỆCH TRỤC CỬA', 152, 328);

  // Main 2D Floor Plan (Ref 1 + Ref 2 style!)
  const rx = 175, ry = 425, rw = 710, rh = 510;
  ctx.save();
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(rx, ry, rw, rh);
  // Subtle wood floor stripes
  ctx.strokeStyle = 'rgba(183,147,107,0.14)'; ctx.lineWidth = 2;
  for (let x = rx + 36; x < rx + rw; x += 38) {
    ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); ctx.stroke();
  }
  // Thick espresso architectural walls (Ref 1!)
  ctx.strokeStyle = C.ink; ctx.lineWidth = 14;
  ctx.strokeRect(rx, ry, rw, rh);

  // Left Window
  ctx.fillStyle = C.blueBg; ctx.fillRect(rx - 9, ry + 130, 18, 220);
  ctx.strokeStyle = C.blue; ctx.lineWidth = 3; ctx.strokeRect(rx - 9, ry + 130, 18, 220);
  ctx.beginPath(); ctx.moveTo(rx, ry + 130); ctx.lineTo(rx, ry + 350); ctx.stroke();

  // Bottom-Right Door with clean architectural swing arc
  const dx = rx + rw - 175, dw = 122;
  ctx.fillStyle = '#FAF6EE'; ctx.fillRect(dx, ry + rh - 10, dw, 22);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(dx + dw, ry + rh); ctx.lineTo(dx + dw, ry + rh - dw); ctx.stroke();
  ctx.strokeStyle = '#9C9082'; ctx.lineWidth = 2.2; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.arc(dx + dw, ry + rh, dw, Math.PI, Math.PI * 1.5); ctx.stroke();
  ctx.setLineDash([]);

  // Golden sightline cone from bed to door (Ref 2 signature!)
  const coneA = ease(clamp((lt - 0.25) / 0.8));
  ctx.save();
  ctx.globalAlpha = 0.42 * coneA;
  const grad = ctx.createLinearGradient(rx + 280, ry + 80, dx + dw * 0.5, ry + rh);
  grad.addColorStop(0, '#F5B83D');
  grad.addColorStop(1, '#F9DC92');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(rx + 295, ry + 100);
  ctx.lineTo(dx + 6, ry + rh - 8);
  ctx.lineTo(dx + dw - 6, ry + rh - 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Solid Wall Rug
  rr(rx + 125, ry + 110, 340, 235, 10);
  ctx.fillStyle = '#EAE0CE'; ctx.fill();
  ctx.strokeStyle = '#CFC0A7'; ctx.lineWidth = 2; ctx.stroke();

  // Centered Bed anchored to solid TOP wall (animated slide-in settle)
  const bx = lerp(rx + 230, rx + 185, e);
  const by = ry + 10;
  const bw = 220, bh = 265;
  // Nightstands
  ctx.fillStyle = C.woodLight; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  rr(bx - 74, by + 12, 60, 60, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(bx - 44, by + 42, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.woodLight;
  rr(bx + bw + 14, by + 12, 60, 60, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(bx + bw + 44, by + 42, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Bed frame & headboard (Ref 1 tan/wood tones!)
  ctx.fillStyle = C.woodDark; ctx.fillRect(bx - 6, by, bw + 12, 18); ctx.strokeRect(bx - 6, by, bw + 12, 18);
  ctx.fillStyle = C.wood; ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5;
  ctx.fillRect(bx, by + 18, bw, bh - 18); ctx.strokeRect(bx, by + 18, bw, bh - 18);
  // Pillows
  ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 2.5;
  rr(bx + 16, by + 30, 86, 48, 8); ctx.fill(); ctx.stroke();
  rr(bx + 118, by + 30, 86, 48, 8); ctx.fill(); ctx.stroke();
  // Folded blanket
  ctx.fillStyle = '#CFE3E8'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
  ctx.fillRect(bx + 2, by + 108, bw - 4, bh - 110); ctx.strokeRect(bx + 2, by + 108, bw - 4, bh - 110);
  ctx.fillStyle = '#E5F0F3';
  ctx.fillRect(bx + 2, by + 108, bw - 4, 24); ctx.strokeRect(bx + 2, by + 108, bw - 4, 24);

  // Wardrobe on right wall
  ctx.fillStyle = C.woodLight; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  ctx.fillRect(rx + rw - 82, ry + 56, 72, 230); ctx.strokeRect(rx + rw - 82, ry + 56, 72, 230);
  ctx.beginPath(); ctx.moveTo(rx + rw - 46, ry + 70); ctx.lineTo(rx + rw - 46, ry + 272); ctx.stroke();

  // AC unit mounted on LEFT wall / angled away from bed
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = C.blue; ctx.lineWidth = 3.5;
  rr(rx + 6, ry + 365, 36, 108, 6); ctx.fill(); ctx.stroke();
  // Deflected blue airflow curve bypassing the bed along the foot aisle!
  ctx.save();
  ctx.strokeStyle = C.cyan; ctx.lineWidth = 6.5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -(t * 58);
  ctx.beginPath();
  ctx.moveTo(rx + 46, ry + 418);
  ctx.quadraticCurveTo(rx + 250, ry + 418, rx + 420, ry + 390);
  ctx.stroke();
  ctx.setLineDash([]);
  arrowLine(rx + 365, ry + 402, rx + 448, ry + 382, C.cyan, 6.5, 16);
  ctx.restore();

  // Labels & curved leaders (Ref 1 signature!)
  pill(rx + 295, ry - 26, 'TỰA TƯỜNG ĐẶC ✓', C.sageBg, C.sageDark, C.sage, 19, 18, 36);
  pill(rx + 560, ry + 332, 'TẦM NHÌN LỆCH CỬA', '#FCF1DC', '#9C6214', '#E5B047', 16, 14, 32);
  pill(rx + 275, ry + 462, 'GIÓ ĐIỀU HÒA NÉ GIƯỜNG ✓', C.blueBg, C.blue, C.blueLight, 17, 16, 34);
  pill(rx + rw - 46, ry + 36, 'TỦ ÁO', C.beige, C.ink, null, 15, 12, 26);

  // Big green check sticker on top-right
  drawCheck(954, 424, 30, C.sage, 1 + 0.04 * Math.sin(t * 5));
  ctx.restore();

  // Footer labels inside hero card
  pill(540, 1020, '✓ CẢM GIÁC AN TÂM · KHÔNG BỊ GIÓ LẠNH & GIÓ LÙA TRỰC TIẾP', C.sageBg, C.sageDark, null, 20, 26, 46);

  // Bottom mini comparison card: Sai vs Đúng (Ref 2!)
  card(64, 1120, 462, 560, 24, C.redSoft, C.card, 2.5);
  rr(64, 1120, 462, 58, [24, 24, 0, 0]); ctx.fillStyle = C.redBg; ctx.fill();
  drawCross(108, 1149, 17, C.red);
  ctx.textAlign = 'left'; ctx.fillStyle = C.redDark; ctx.font = '900 22px ' + FONT;
  ctx.fillText('SAI: ĐỐI DIỆN CỬA', 138, 1150);

  // Mini bad floor plan
  const bx1 = 155, by1 = 1220, bw1 = 280, bh1 = 220;
  ctx.fillStyle = '#FDF7F6'; ctx.fillRect(bx1, by1, bw1, bh1);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 7; ctx.strokeRect(bx1, by1, bw1, bh1);
  ctx.fillStyle = '#FDF7F6'; ctx.fillRect(bx1 + 170, by1 + bh1 - 6, 70, 14);
  ctx.fillStyle = '#F2C7BF'; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
  ctx.fillRect(bx1 + 135, by1 + 8, 120, 125); ctx.strokeRect(bx1 + 135, by1 + 8, 120, 125);
  arrowLine(bx1 + 205, by1 + bh1 + 4, bx1 + 205, by1 + 24, C.red, 5, 13, true, -(t * 42));
  ctx.textAlign = 'center'; ctx.fillStyle = C.inkSoft; ctx.font = '800 21px ' + FONT;
  ctx.fillText('Gió lùa & trục cửa', 295, 1502);
  ctx.fillText('chiếu thẳng đầu giường', 295, 1536);
  pill(295, 1605, 'DỄ GIẬT MÌNH · BẤT AN', C.redBg, C.redDark, null, 18, 16, 36);

  // Mini Good Checklist Card
  card(554, 1120, 462, 560, 24, C.sageSoft, C.card, 2.5);
  rr(554, 1120, 462, 58, [24, 24, 0, 0]); ctx.fillStyle = C.sageBg; ctx.fill();
  drawCheck(598, 1149, 17, C.sage);
  ctx.textAlign = 'left'; ctx.fillStyle = C.sageDark; ctx.font = '900 22px ' + FONT;
  ctx.fillText('3 NGUYÊN TẮC BƯỚC 1', 628, 1150);

  const s1Items = [
    ['Tựa tường đặc', 'Không kê sát cửa sổ lớn'],
    ['Lệch trục cửa', 'Vẫn quan sát được lối vào'],
    ['Né gió điều hòa', 'Điều hướng gió dọc cuối giường']
  ];
  s1Items.forEach(([h, d], i) => {
    const yy = 1218 + i * 142;
    rr(588, yy, 394, 118, 18); ctx.fillStyle = '#F5FAF7'; ctx.fill();
    ctx.strokeStyle = C.sageSoft; ctx.lineWidth = 2; ctx.stroke();
    drawCheck(628, yy + 59, 19, C.sage);
    ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '900 24px ' + FONT;
    ctx.fillText(h, 664, yy + 44);
    ctx.fillStyle = C.inkSoft; ctx.font = '700 20px ' + FONT;
    ctx.fillText(d, 664, yy + 82);
  });
}

// ── Scene 3: Step 2 — 3 Lighting Layers transitioning to Warm 2700K ──
function drawStep2(t, lt) {
  const warmMix = easeInOut(clamp(lt / 1.4));
  const l1 = ease(clamp(lt / 0.6));
  const l2 = ease(clamp((lt - 0.55) / 0.6));
  const l3 = ease(clamp((lt - 1.1) / 0.6));

  card(64, 290, 952, 855, 28, C.amber, C.card, 3.2);
  rr(64, 290, 952, 74, [28, 28, 0, 0]);
  ctx.fillStyle = C.amberBg; ctx.fill();
  ctx.strokeStyle = C.amber; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(64, 364); ctx.lineTo(1016, 364); ctx.stroke();
  drawCheck(116, 327, 20, C.amber);
  ctx.fillStyle = C.amberDeep; ctx.font = '900 26px ' + FONT;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('3 LỚP ÁNH SÁNG · CHUYỂN DẦN SANG VÀNG ẤM 2700K', 152, 328);

  // Isometric cozy evening bedroom
  const P = makeIso(540, 620, 1.04, 0.98);
  const W = 355, D = 290, H = 205;
  // Wall colors shift smoothly from cool evening blue-gray to warm cream-amber!
  const wallL = warmMix > 0.5 ? '#EFE0C9' : '#D5DFE5';
  const wallR = warmMix > 0.5 ? '#F6E8D3' : '#DFE7EB';
  const floorC = warmMix > 0.5 ? '#EBD8BC' : '#DFDDD9';
  drawIsoShell(P, W, D, H, floorC, wallL, wallR, false, '#E6D9C7');

  // Soft dark evening overlay behind lights
  ctx.save();
  ctx.globalAlpha = lerp(0.18, 0.04, warmMix);
  poly([P(0, 0, 0), P(W, 0, 0), P(W, D, 0), P(0, D, 0)], '#1F2937', null, 0);
  ctx.restore();

  // Bed centered on back-right wall / left wall
  drawIsoBed(P, 90, 26, 175, 205, '#D2DFCE', '#FFF9F0', false, false);

  // Two nightstands + bedside lamps
  isoBox(P, 34, 24, 0, 44, 44, 44, C.woodLight, C.wood, C.woodDark, C.ink, 2);
  isoBox(P, 278, 24, 0, 44, 44, 44, C.woodLight, C.wood, C.woodDark, C.ink, 2);

  // LAYER 1: Ceiling ambient recessed glow (Ambient)
  const ceilPt = P(178, 130, 222);
  if (l1 > 0.01) {
    ctx.save();
    const g1 = ctx.createRadialGradient(ceilPt[0], ceilPt[1], 10, ceilPt[0], ceilPt[1], 240);
    g1.addColorStop(0, 'rgba(255,214,132,' + (0.55 * l1) + ')');
    g1.addColorStop(1, 'rgba(255,214,132,0)');
    ctx.fillStyle = g1;
    ctx.beginPath(); ctx.arc(ceilPt[0], ceilPt[1], 240, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Ceiling fixture bar
  isoBox(P, 130, 108, 212, 96, 40, 8, '#FFF5DC', '#E8DEC6', '#D6C8A9', C.ink, 2);

  // LAYER 2: Headboard LED cove strip + wall sconce (Accent)
  const coveA = P(84, 4, 92), coveB = P(272, 4, 92);
  if (l2 > 0.01) {
    ctx.save();
    const g2 = ctx.createRadialGradient((coveA[0] + coveB[0]) / 2, (coveA[1] + coveB[1]) / 2, 12, (coveA[0] + coveB[0]) / 2, (coveA[1] + coveB[1]) / 2, 160);
    g2.addColorStop(0, 'rgba(248,186,84,' + (0.62 * l2) + ')');
    g2.addColorStop(1, 'rgba(248,186,84,0)');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc((coveA[0] + coveB[0]) / 2, (coveA[1] + coveB[1]) / 2, 160, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(coveA[0], coveA[1]); ctx.lineTo(coveB[0], coveB[1]); ctx.stroke();
    ctx.restore();
  }

  // LAYER 3: Bedside Task Lamps (2700K cozy cones)
  [P(56, 46, 70), P(300, 46, 70)].forEach((lp) => {
    if (l3 > 0.01) {
      ctx.save();
      const gl = ctx.createRadialGradient(lp[0], lp[1], 6, lp[0], lp[1], 95);
      gl.addColorStop(0, 'rgba(255,204,102,' + (0.78 * l3) + ')');
      gl.addColorStop(1, 'rgba(255,204,102,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(lp[0], lp[1], 95, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Lamp stem & shade
    ctx.save();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lp[0], lp[1] + 24); ctx.lineTo(lp[0], lp[1]); ctx.stroke();
    ctx.fillStyle = l3 > 0.2 ? '#FFE39E' : '#F3ECE2';
    ctx.beginPath();
    ctx.moveTo(lp[0] - 11, lp[1] - 12); ctx.lineTo(lp[0] + 11, lp[1] - 12);
    ctx.lineTo(lp[0] + 16, lp[1] + 6); ctx.lineTo(lp[0] - 16, lp[1] + 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  });

  // Indoor plant corner
  drawIsoPlant(P, 310, 232, 0, 0.9);

  // Numbered Callouts with Curved Leader Arrows (Ref 1!)
  pill(255, 430, '1 · ĐÈN TRẦN', C.amberBg, C.amberDeep, C.amber, 19, 18, 38);
  leaderArrow(348, 430, 415, 430, ceilPt[0] - 42, ceilPt[1], C.amberDeep, 2.6, 10);

  pill(815, 515, '2 · ĐÈN HẮT TƯỜNG', C.amberBg, C.amberDeep, C.amber, 19, 18, 38);
  leaderArrow(708, 520, 645, 535, coveB[0] - 15, coveB[1] + 5, C.amberDeep, 2.6, 10);

  pill(225, 725, '3 · ĐÈN ĐẦU GIƯỜNG', C.amberBg, C.amberDeep, C.amber, 18, 16, 38);
  const lampL = P(56, 46, 70);
  leaderArrow(328, 718, 372, 690, lampL[0] - 14, lampL[1] + 10, C.amberDeep, 2.6, 10);

  // Kelvin Temperature Spectrum Bar inside hero card
  rr(102, 956, 876, 152, 20);
  ctx.fillStyle = '#FDF8EE'; ctx.fill();
  ctx.strokeStyle = '#E8C589'; ctx.lineWidth = 2.5; ctx.stroke();

  ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '900 22px ' + FONT;
  ctx.fillText('NHIỆT ĐỘ MÀU ÁNH SÁNG (KELVIN)', 136, 992);
  ctx.textAlign = 'right'; ctx.fillStyle = C.amberDeep; ctx.font = '900 24px ' + FONT;
  const kVal = Math.round(lerp(5800, 2700, warmMix));
  ctx.fillText(kVal + 'K' + (warmMix > 0.75 ? ' · ẤM DỊU MẮT ✓' : ''), 944, 992);

  // Gradient bar (2700K warm gold left → 6500K cool white-blue right)
  const bx = 136, by = 1022, bw = 808, bh = 30;
  const sg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  sg.addColorStop(0, '#F5B041');
  sg.addColorStop(0.45, '#FBE6B5');
  sg.addColorStop(1, '#CFE7F2');
  rr(bx, by, bw, bh, 15); ctx.fillStyle = sg; ctx.fill();
  ctx.strokeStyle = C.border; ctx.lineWidth = 2; ctx.stroke();

  // Indicator pin moving smoothly toward 2700K!
  const pinX = lerp(bx + bw * 0.78, bx + bw * 0.14, warmMix);
  ctx.save();
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.arc(pinX, by + bh / 2, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.arc(pinX, by + bh / 2, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.font = '800 17px ' + FONT; ctx.fillStyle = C.amberDeep; ctx.textAlign = 'left';
  ctx.fillText('2700K · Vàng ấm thư giãn', bx, 1078);
  ctx.fillStyle = C.blue; ctx.textAlign = 'right';
  ctx.fillText('6500K · Trắng lạnh (dễ tỉnh táo)', bx + bw, 1078);

  // Bottom 3 Layer Summary Cards
  const layers = [
    ['LỚP 1', 'Đèn trần', 'Ánh sáng nền\\nđều, dịu nhẹ', l1],
    ['LỚP 2', 'Đèn hắt', 'Tạo chiều sâu\\nấm cúng đầu giường', l2],
    ['LỚP 3', 'Đèn bàn', 'Ánh sáng đọc sách\\nvà thư giãn tối', l3]
  ];
  layers.forEach(([num, title, desc, alpha], i) => {
    const lx = 64 + i * 324;
    card(lx, 1185, 304, 490, 24, alpha > 0.4 ? C.amber : C.border, C.card, 2.8);
    pill(lx + 152, 1255, num, C.amberBg, C.amberDeep, C.amber, 20, 22, 40);
    // Cute lightbulb glow icon
    ctx.save();
    const gy = 1365;
    const gg = ctx.createRadialGradient(lx + 152, gy, 4, lx + 152, gy, 56);
    gg.addColorStop(0, 'rgba(248,200,90,' + (0.6 * alpha) + ')');
    gg.addColorStop(1, 'rgba(248,200,90,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(lx + 152, gy, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = alpha > 0.4 ? '#FFD97D' : '#EFECE7';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(lx + 152, gy, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.muted; ctx.fillRect(lx + 139, gy + 26, 26, 12);
    ctx.restore();

    ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = '900 30px ' + FONT;
    ctx.fillText(title, lx + 152, 1460);
    ctx.fillStyle = C.inkSoft; ctx.font = '700 22px ' + FONT;
    const lines = desc.split('\\n');
    ctx.fillText(lines[0], lx + 152, 1515);
    ctx.fillText(lines[1], lx + 152, 1550);
    drawCheck(lx + 152, 1620, 22, C.sage, clamp(alpha));
  });
}

// ── Scene 4: Fresh Air Filter Slot + Cross Ventilation + Stable CO2 Gauge ──
function drawZoom(t, lt) {
  const e = ease(lt / 0.7);

  card(64, 290, 952, 825, 28, C.blue, C.card, 3.2);
  rr(64, 290, 952, 74, [28, 28, 0, 0]);
  ctx.fillStyle = C.blueBg; ctx.fill();
  ctx.strokeStyle = C.blue; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(64, 364); ctx.lineTo(1016, 364); ctx.stroke();
  drawCheck(116, 327, 20, C.blue);
  ctx.fillStyle = C.blue; ctx.font = '900 26px ' + FONT;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('KHE GIÓ TƯƠI LỌC BỤI & THÔNG GIÓ CHÉO NHẸ', 152, 328);

  // Clean 2D Ventilation Floor Plan
  const rx = 175, ry = 435, rw = 710, rh = 475;
  ctx.fillStyle = '#F2F9FB';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 14;
  ctx.strokeRect(rx, ry, rw, rh);

  // Bed safely positioned at top wall (clear of cross-breeze path)
  const bx = rx + 245, by = ry + 10, bw = 215, bh = 215;
  ctx.fillStyle = C.woodDark; ctx.fillRect(bx - 6, by, bw + 12, 16); ctx.strokeRect(bx - 6, by, bw + 12, 16);
  ctx.fillStyle = C.wood; ctx.lineWidth = 3;
  ctx.fillRect(bx, by + 16, bw, bh - 16); ctx.strokeRect(bx, by + 16, bw, bh - 16);
  ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 2.2;
  rr(bx + 16, by + 28, 84, 42, 6); ctx.fill(); ctx.stroke();
  rr(bx + 114, by + 28, 84, 42, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#CFE3E8';
  ctx.fillRect(bx + 2, by + 94, bw - 4, bh - 96); ctx.strokeRect(bx + 2, by + 94, bw - 4, bh - 96);

  // Left Wall: Fresh Air Slot + Dust Filter
  ctx.fillStyle = '#D9F1FA'; ctx.fillRect(rx - 14, ry + 265, 28, 125);
  ctx.strokeStyle = C.blue; ctx.lineWidth = 4; ctx.strokeRect(rx - 14, ry + 265, 28, 125);
  // Filter screen mesh lines
  ctx.strokeStyle = C.sage; ctx.lineWidth = 3;
  for (let fy = ry + 278; fy < ry + 382; fy += 14) {
    ctx.beginPath(); ctx.moveTo(rx - 8, fy); ctx.lineTo(rx + 8, fy); ctx.stroke();
  }

  // Incoming dust specks stopped OUTSIDE the left filter!
  for (let i = 0; i < 6; i++) {
    const dx = rx - 52 + Math.sin(t * 2.5 + i * 2) * 14;
    const dy = ry + 282 + i * 18;
    ctx.fillStyle = '#9E8C7A';
    ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Right Wall: Exhaust / Opposite Window Slot
  ctx.fillStyle = '#E0F0E6'; ctx.fillRect(rx + rw - 14, ry + 250, 28, 140);
  ctx.strokeStyle = C.sage; ctx.lineWidth = 4; ctx.strokeRect(rx + rw - 14, ry + 250, 28, 140);

  // Animated gentle pastel-blue cross-ventilation flow ribbons bypassing headboard!
  const paths = [
    [ry + 305, ry + 290, 0],
    [ry + 340, ry + 325, 0.35],
    [ry + 372, ry + 355, 0.7]
  ];
  paths.forEach(([sy, ey, phase]) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(86,164,189,0.32)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(rx + 18, sy); ctx.bezierCurveTo(rx + 250, sy + 20, rx + 470, ey - 25, rx + rw - 18, ey); ctx.stroke();
    const prog = ((t * 0.55) + phase) % 1;
    const ax1 = lerp(rx + 26, rx + rw - 90, prog);
    const ay1 = lerp(sy, ey, prog) + Math.sin(prog * Math.PI * 2) * 8;
    arrowLine(ax1, ay1, ax1 + 64, ay1 - 4, C.blueLight, 5.5, 14);
    ctx.restore();
  });

  // External clean arrows leaving right side
  arrowLine(rx + rw + 16, ry + 320, rx + rw + 82, ry + 320, C.sage, 5.5, 14);

  // Callout labels
  pill(rx + 95, ry + 230, 'KHE GIÓ TƯƠI + LỌC BỤI', C.blueBg, C.blue, C.blueLight, 17, 15, 34);
  pill(rx + 355, ry + 412, 'THÔNG GIÓ CHÉO NHẸ · NÉ ĐẦU GIƯỜNG', '#FFFFFF', C.blue, C.blue, 17, 16, 34);
  pill(rx + rw - 88, ry + 216, 'THOÁT KHÍ CŨ', C.sageBg, C.sageDark, C.sage, 16, 14, 32);

  // Zoom detail inset badge showing dust filter action
  rr(108, 954, 864, 122, 20);
  ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = C.blueLight; ctx.lineWidth = 2.5; ctx.stroke();
  pill(256, 1015, 'LỌC BỤI PM2.5', C.sageBg, C.sageDark, C.sage, 18, 16, 36);
  ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '800 20px ' + FONT;
  ctx.fillText('Chặn bụi mịn bên ngoài  →  Oxy tươi sạch vào phòng', 368, 1016);

  // Bottom Live CO2 Stability Dashboard
  card(64, 1152, 952, 526, 26, C.sageSoft, C.card, 2.8);
  ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '900 28px ' + FONT;
  ctx.fillText('CHỈ BÁO CO₂ & OXY CẢ ĐÊM', 112, 1214);

  // Circular Gauge on left
  const gx = 290, gy = 1435, gr = 128;
  ctx.save();
  // Background track
  ctx.strokeStyle = '#EAE6DF'; ctx.lineWidth = 24; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
  // Safe green arc animating from high to stable!
  const stableVal = lerp(1850, 640, e);
  const ratio = clamp((stableVal - 400) / 1800);
  ctx.strokeStyle = ratio > 0.45 ? C.amber : C.sage;
  ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * (0.28 + (1 - ratio) * 0.45))); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = C.sageDark; ctx.font = '900 58px ' + FONT;
  ctx.fillText(Math.round(stableVal), gx, gy - 8);
  ctx.fillStyle = C.muted; ctx.font = '800 21px ' + FONT;
  ctx.fillText('ppm CO₂', gx, gy + 36);
  pill(gx, gy + 88, 'ỔN ĐỊNH ✓', C.sageBg, C.sageDark, C.sage, 19, 18, 36);
  ctx.restore();

  // Right-side benefits list
  const zItems = [
    ['Giữ oxy tươi suốt đêm', 'Hạn chế tích tụ CO₂ khi đóng cửa'],
    ['Lọc sạch bụi & tiếng ồn', 'Không khí trong lành, an toàn'],
    ['Gió êm, không thốc mặt', 'Ngủ sâu, hạn chế cảm lạnh']
  ];
  zItems.forEach(([h, d], i) => {
    const yy = 1288 + i * 118;
    rr(492, yy, 476, 98, 18); ctx.fillStyle = '#F3F9F6'; ctx.fill();
    ctx.strokeStyle = C.sageSoft; ctx.lineWidth = 2; ctx.stroke();
    drawCheck(534, yy + 49, 18, C.sage);
    ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '900 24px ' + FONT;
    ctx.fillText(h, 570, yy + 36);
    ctx.fillStyle = C.inkSoft; ctx.font = '700 19px ' + FONT;
    ctx.fillText(d, 570, yy + 70);
  });
}

// ── Scene 5: Bright, Serene Morning Bedroom + Refreshed Family + Before/After ──
function drawCompare(t, lt) {
  const e = ease(lt / 0.65);

  card(64, 290, 952, 745, 28, C.sage, C.card, 3.2);
  rr(64, 290, 952, 74, [28, 28, 0, 0]);
  ctx.fillStyle = C.sageBg; ctx.fill();
  ctx.strokeStyle = C.sage; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(64, 364); ctx.lineTo(1016, 364); ctx.stroke();
  drawCheck(116, 327, 20, C.sage);
  ctx.fillStyle = C.sageDark; ctx.font = '900 26px ' + FONT;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('KHÔNG GIAN NGỦ THOÁNG SẠCH · TRÀN ĐẦY NĂNG LƯỢNG', 152, 328);

  // Airy sunlit isometric bedroom (Ref 3 right-side DO style!)
  const P = makeIso(545, 610, 1.0, 0.94);
  const W = 355, D = 290, H = 200;
  drawIsoShell(P, W, D, H, '#F5EFE4', '#F9F5EE', '#EEF6F8', true, '#F3EDE3');

  // Morning sunlight beams streaming gently through window
  ctx.save();
  const sunA = P(50, 0, 165), sunB = P(172, 0, 165), sunC = P(240, 210, 0), sunD = P(100, 220, 0);
  const sg = ctx.createLinearGradient(sunA[0], sunA[1], sunC[0], sunC[1]);
  sg.addColorStop(0, 'rgba(255,233,168,0.48)');
  sg.addColorStop(1, 'rgba(255,233,168,0.03)');
  ctx.fillStyle = sg;
  poly([sunA, sunB, sunC, sunD], sg, null, 0);
  ctx.restore();

  // Tidy bed & plant
  drawIsoBed(P, 34, 82, 170, 195, '#B7D8C5', '#FFFFFF', false, true);
  isoBox(P, 220, 82, 0, 42, 42, 46, C.woodLight, C.wood, C.woodDark, C.ink, 2);
  drawIsoPlant(P, 295, 220, 0, 1.05);

  // Stylized refreshed family avatars standing happily in bright space
  const drawPerson = (px, py, sc, shirtCol) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sc, sc);
    // Body
    ctx.fillStyle = shirtCol; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.6;
    rr(-18, 12, 36, 42, 12); ctx.fill(); ctx.stroke();
    // Head
    ctx.fillStyle = '#F4CDA8';
    ctx.beginPath(); ctx.arc(0, -8, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Smile
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -4, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // Happy eyes
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(-6, -11, 2.2, 0, Math.PI * 2); ctx.arc(6, -11, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  const bob = Math.sin(t * 4) * 3;
  drawPerson(648, 725 + bob, 0.94, '#84B9C9'); // Dad
  drawPerson(704, 732 - bob * 0.7, 0.88, '#E8B4A0'); // Mom
  drawPerson(676, 766 + bob * 0.5, 0.66, '#95C9A8'); // Child

  // Big check + morning energy sparkles
  drawCheck(938, 434, 30, C.sage, 1 + 0.05 * Math.sin(t * 6));
  pill(250, 442, 'SẠCH THOÁNG · TỈNH TÁO ✓', C.sageBg, C.sageDark, C.sage, 19, 18, 38);

  // Subtle Reference-3 Color Palette Swatch Strip inside bottom of hero card!
  ctx.textAlign = 'left'; ctx.fillStyle = C.muted; ctx.font = '800 17px ' + FONT;
  ctx.fillText('BẢNG MÀU PHÒNG NGỦ THƯ GIÃN:', 110, 982);
  const swatches = [
    ['#FBF7F0', 'Kem'], ['#D5B58B', 'Gỗ sáng'], ['#E4E2DD', 'Xám nhạt'], ['#CFE5EA', 'Xanh pastel']
  ];
  swatches.forEach(([col, name], i) => {
    const sx = 450 + i * 136;
    rr(sx, 962, 38, 38, 10); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = C.border; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = C.inkSoft; ctx.font = '700 17px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText(name, sx + 48, 982);
  });

  // Bottom Before vs After Table
  card(64, 1078, 952, 600, 26, C.border, C.card, 2.5);
  ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.font = '900 30px ' + FONT;
  ctx.fillText('SO SÁNH TRƯỚC – SAU KHI TỐI ƯU', 540, 1146);

  // Table headers
  ctx.textAlign = 'left'; ctx.fillStyle = C.muted; ctx.font = '800 20px ' + FONT;
  ctx.fillText('HẠNG MỤC', 112, 1210);
  ctx.textAlign = 'center'; ctx.fillStyle = C.red; ctx.fillText('✕ TRƯỚC', 495, 1210);
  ctx.fillStyle = C.sageDark; ctx.fillText('✓ SAU', 805, 1210);

  const rows = [
    ['Đầu giường', 'Thẳng cửa · Gió lạnh', 'Tựa tường · Né gió'],
    ['Ánh sáng tối', '1 đèn trần chói mắt', '3 lớp đèn ấm 2700K'],
    ['Không khí đêm', 'Bí kín · CO₂ cao', 'Gió tươi lọc bụi']
  ];
  rows.forEach(([k, bad, good], i) => {
    const ry = 1244 + i * 134;
    rr(102, ry, 876, 108, 18); ctx.fillStyle = C.cardAlt; ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '900 24px ' + FONT;
    ctx.fillText(k, 132, ry + 55);

    rr(350, ry + 20, 290, 68, 14); ctx.fillStyle = C.redBg; ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = C.redDark; ctx.font = '800 21px ' + FONT;
    ctx.fillText(bad, 495, ry + 55);

    rr(660, ry + 20, 290, 68, 14); ctx.fillStyle = C.sageBg; ctx.fill();
    ctx.fillStyle = C.sageDark; ctx.font = '800 21px ' + FONT;
    ctx.fillText(good, 805, ry + 55);
  });
}

// ── Scene 6: Unified APC Design Hub Outro (exact match to attached brand template) ──
function drawCta(t, lt) {
  const e = ease(lt / 0.50);
  const pulse = 1 + 0.036 * Math.sin(t * 7);

  // Dark navy blueprint-grid backdrop (exact match to attached image)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 620);
  bgGrad.addColorStop(0, '#04121D');
  bgGrad.addColorStop(0.55, '#072235');
  bgGrad.addColorStop(1, '#092B42');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle blueprint grid overlay on top dark section
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.048)';
  ctx.lineWidth = 1.4;
  for (let x = 0; x <= 1080; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 700); ctx.stroke();
  }
  for (let y = 0; y <= 700; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke();
  }
  ctx.restore();

  // Top dark pill: [APC] Design Hub · @apcdesignhub
  ctx.save();
  rr(282, 58, 516, 62, 31);
  ctx.fillStyle = 'rgba(4,18,29,0.75)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(302, 71, 56, 36, 10);
  ctx.fillStyle = '#D9230F';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 18px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('APC', 330, 90);
  ctx.textAlign = 'left';
  ctx.font = '800 24px ' + FONT;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Design Hub  ·  @apcdesignhub', 376, 90);
  ctx.restore();

  // Two-line hero headline (white + emerald green)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 62px ' + FONT;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('FOLLOW DESIGN HUB', 540, 212);
  ctx.font = '900 58px ' + FONT;
  ctx.fillStyle = '#2ECC71';
  ctx.fillText('TỐI ƯU KHÔNG GIAN SỐNG', 540, 294);
  ctx.restore();

  // Large white sheet card with crisp red border (matches attached image)
  const slideY = lerp(52, 0, e);
  ctx.save();
  ctx.translate(0, slideY);
  rr(8, 496, 1064, 1436, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Red rounded square APC logo
  rr(455, 636, 170, 170, 34);
  ctx.fillStyle = '#D9230F';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 56px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('APC', 540, 724);

  // Brand title & handle line
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 68px ' + FONT;
  ctx.fillText('Design Hub', 540, 898);

  ctx.fillStyle = '#0284C7';
  ctx.font = '800 32px ' + FONT;
  ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí', 540, 976);

  // Two-line tagline (exact copy from attached image)
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 36px ' + FONT;
  ctx.fillText('Nhận diện sớm rủi ro thi công', 540, 1106);
  ctx.fillStyle = '#15803D';
  ctx.font = '800 36px ' + FONT;
  ctx.fillText('Tối ưu không gian sống của bạn', 540, 1168);

  // Prominent pulsing red Follow CTA pill button with bell icon
  ctx.save();
  ctx.translate(540, 1345);
  ctx.scale(pulse, pulse);
  rr(-365, -72, 730, 144, 72);
  ctx.fillStyle = '#D9230F';
  ctx.shadowColor = 'rgba(217,35,15,0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+  FOLLOW DESIGN HUB  🔔', 0, 3);
  ctx.restore();

  // Bottom pale-yellow bedroom question box (matches attached template style)
  rr(66, 1522, 948, 138, 30);
  ctx.fillStyle = '#FEF9C3';
  ctx.fill();
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#713F12';
  ctx.font = '800 30px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Điều hòa phòng ngủ bạn có thổi thẳng giường không?', 540, 1592);

  ctx.restore();
}

// ── Scene Router ──
function drawSceneById(id, t, lt) {
  if (id === 'hook') drawHook(t, lt);
  else if (id === 'step1') drawStep1(t, lt);
  else if (id === 'step2') drawStep2(t, lt);
  else if (id === 'zoom') drawZoom(t, lt);
  else if (id === 'compare') drawCompare(t, lt);
  else drawCta(t, lt);
}

window.__renderFrame = function(t) {
  let bi = timeline.length - 1;
  for (let i = 0; i < timeline.length; i++) {
    if (t >= timeline[i].start && t < timeline[i].end) { bi = i; break; }
  }
  const b = timeline[bi];
  const lt = Math.max(0, t - b.start);
  const dur = Math.max(0.1, b.end - b.start);
  const prog = clamp(lt / dur);

  // CTA scene uses the exact full-bleed dark-navy APC Design Hub template
  if (b.id === 'cta') {
    const transDur = 0.30;
    if (lt < transDur && bi > 0) {
      const prev = timeline[bi - 1];
      const mix = easeInOut(lt / transDur);
      drawBackground(bi - 1, 1, prev);
      drawSceneById(prev.id, t, t - prev.start);
      drawCaption(prev, t - prev.start);
      ctx.save();
      ctx.globalAlpha = mix;
      drawCta(t, lt);
      ctx.restore();
    } else {
      drawCta(t, lt);
    }
    return c.toDataURL('image/jpeg', 0.91);
  }

  drawBackground(bi, prog, b);

  // Smooth cross-dissolve + gentle upward settle on scene entry
  const transDur = 0.28;
  if (bi > 0 && lt < transDur) {
    const prev = timeline[bi - 1];
    const mix = easeInOut(lt / transDur);
    ctx.save();
    ctx.globalAlpha = 1 - mix;
    drawSceneById(prev.id, t, t - prev.start);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = mix;
    ctx.translate(0, lerp(18, 0, mix));
    drawSceneById(b.id, t, lt);
    ctx.restore();
  } else {
    drawSceneById(b.id, t, lt);
  }

  drawCaption(b, lt);
  return c.toDataURL('image/jpeg', 0.91);
};
</script>
</body>
</html>`;
}

async function main() {
  if (!fs.existsSync(SRC_MP4)) {
    throw new Error('Missing original audio source: ' + SRC_MP4);
  }
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-bedroom-pilot-v2-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10300 + (process.pid % 20);
  const userDataDir = path.join(os.tmpdir(), `apc-bedroom-pilot-chrome-${process.pid}-${Date.now()}`);

  // Extract exact original Vietnamese audio track (zero re-encoding, zero drift)
  execFileSync(ffmpeg, ['-y', '-i', SRC_MP4, '-vn', '-acodec', 'copy', audioCopy], { stdio: 'ignore' });
  fs.writeFileSync(stagePath, buildHtml(), 'utf8');

  const chrome = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${dbgPort}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    const cdp = new CDP(await waitForDebugger(dbgPort));
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: 'file:///' + stagePath.replace(/\\/g, '/') });
    await sleep(350);

    // Export poster image at t = 6.9s (crisp architectural floor plan hero!)
    const posterRes = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(6.9)`, returnByValue: true });
    if (!posterRes || !posterRes.result || typeof posterRes.result.value !== 'string') {
      throw new Error('Poster render failed: ' + JSON.stringify(posterRes));
    }
    fs.writeFileSync(POSTER_JPG, Buffer.from(posterRes.result.value.slice('data:image/jpeg;base64,'.length), 'base64'));

    const fps = 30;
    const totalFrames = Math.ceil(DURATION * fps);
    const ff = spawn(ffmpeg, [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', String(fps),
      '-i', 'pipe:0',
      '-i', audioCopy,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'copy',
      '-movflags', '+faststart',
      '-shortest',
      OUT_MP4
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    for (let f = 0; f < totalFrames; f++) {
      const t = (f / fps).toFixed(4);
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${t})`, returnByValue: true });
      const buf = Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64');
      if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (code) => code === 0 ? res() : rej(new Error(`ffmpeg exit ${code}`))));
    cdp.close();
    console.log(`[bedroom-pilot-v2] DONE -> ${path.relative(ROOT, OUT_MP4)} (${DURATION.toFixed(2)}s, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => {
  console.error('[bedroom-pilot-v2 ERROR]', e);
  process.exit(1);
});
