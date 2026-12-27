#!/usr/bin/env node
/* APC Design Hub: Architectural Lighting Explainer v3 — lighting-v3-vi.mp4 (9:16, vi, 30fps).
   Upgrades lighting-v2-vi.mp4 (exact verbatim 46.73s VieNeu-TTS "Minh Triết" audio, zero drift!)
   by integrating ALL 5 user-uploaded photorealistic architectural lighting reference visuals:
   1) Wall-wash spacing ~10cm NO vs. 50–75cm YES  (media_1798349321068_ddb4383a.jpg)
   2) Pendant height ~25cm NO vs. 30–50cm YES     (media_1798349332213_ac91244d.jpg)
   3) Do vs. Don't layered bedroom lighting       (media_1798349339939_a3b87495.jpg)
   4) Color consistency ✓ vs. Different tints ✗   (media_1798349347376_960c79d3.jpg)
   5) 1800K–6500K interior CCT spectrum bar       (media_1798349355035_5d9d9aee.jpg)
   Outputs strictly to tools/pilot-sections/lighting-v3-vi.mp4 (preserves v2 untouched). */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_AUDIO = path.join(OUT_DIR, 'lighting-v2-audio.m4a');
const SRC_JSON = path.join(OUT_DIR, 'lighting-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'lighting-v3-vi.mp4');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const UPLOAD_DIR = 'C:\\Users\\tranl\\.gemini\\antigravity\\brain\\c5ea4f01-ce43-4c79-a272-0a67f0683b36\\.user_uploaded';
const IMG_FILES = {
  spacing:     path.join(UPLOAD_DIR, 'media_1798349321068_ddb4383a.jpg'),
  pendant:     path.join(UPLOAD_DIR, 'media_1798349332213_ac91244d.jpg'),
  bedroom:     path.join(UPLOAD_DIR, 'media_1798349339939_a3b87495.jpg'),
  consistency: path.join(UPLOAD_DIR, 'media_1798349347376_960c79d3.jpg'),
  spectrum:    path.join(UPLOAD_DIR, 'media_1798349355035_5d9d9aee.jpg'),
};

function toDataUri(fp) {
  return 'data:image/jpeg;base64,' + fs.readFileSync(fp).toString('base64');
}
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
    this.ws = new WebSocket(wsUrl); this.id = 1; this.pend = new Map();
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

function buildHtml(meta, imgUris) {
  const safeMeta = JSON.stringify(meta).replace(/<\/script/gi, '<\\/script');
  const safeImgs = JSON.stringify(imgUris).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#F6F2EA;overflow:hidden}</style>
</head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safeMeta};
const IMG_URIS = ${safeImgs};
const DURATION = meta.duration || 46.73;
const timeline = meta.timeline || [];
const c = document.getElementById('c');
const ctx = c.getContext('2d');

const IMGS = {};
window.__imagesReady = Promise.all(Object.entries(IMG_URIS).map(([k, uri]) => new Promise((res) => {
  const im = new Image();
  im.onload = () => { IMGS[k] = im; res(); };
  im.onerror = () => res();
  im.src = uri;
})));

const BG     = '#F6F2EA';
const STUDIO = '#262421';
const CARD   = '#FFFFFF';
const INK    = '#1E293B';
const SLATE  = '#475569';
const GRID   = 'rgba(30,41,59,0.04)';
const RED    = '#DC2626';
const AMBER  = '#D97706';
const GOLD   = '#F59E0B';
const BLUE   = '#0284C7';
const TEAL   = '#0F766E';
const GREEN  = '#16A34A';

const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));

function rr(x,y,w,h,r) {
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function shadowCard(x,y,w,h,r,strokeCol='#CBD5E1',lw=2.5,fillCol=CARD) {
  ctx.save(); ctx.shadowColor='rgba(15,23,42,0.08)'; ctx.shadowBlur=22; ctx.shadowOffsetY=8;
  rr(x,y,w,h,r); ctx.fillStyle=fillCol; ctx.fill(); ctx.restore();
  rr(x,y,w,h,r); ctx.strokeStyle=strokeCol; ctx.lineWidth=lw; ctx.stroke();
}
/* Draw image cover-fitted inside rounded rect with optional vertical focus (0=top, 0.5=mid, 1=bot) */
function drawImgCover(im, x, y, w, h, r=18, focusY=0.5, cropTopFrac=0, cropBotFrac=0) {
  if (!im) return;
  ctx.save(); rr(x, y, w, h, r); ctx.clip();
  const sy0 = im.height * cropTopFrac;
  const sh0 = im.height * (1 - cropTopFrac - cropBotFrac);
  const srcRatio = im.width / sh0;
  const dstRatio = w / h;
  let sx = 0, sy = sy0, sw = im.width, sh = sh0;
  if (srcRatio > dstRatio) {
    sw = sh0 * dstRatio;
    sx = (im.width - sw) * 0.5;
  } else {
    sh = im.width / dstRatio;
    sy = sy0 + (sh0 - sh) * focusY;
  }
  ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}
function drawBeamCone(cx, topY, topW, botW, h, rgb='253,224,71', alpha=0.72) {
  ctx.save();
  const g = ctx.createLinearGradient(0, topY, 0, topY+h);
  g.addColorStop(0, 'rgba('+rgb+','+alpha+')');
  g.addColorStop(0.55, 'rgba('+rgb+','+(alpha*0.38)+')');
  g.addColorStop(1, 'rgba('+rgb+',0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx-topW/2, topY); ctx.lineTo(cx+topW/2, topY);
  ctx.lineTo(cx+botW/2, topY+h); ctx.lineTo(cx-botW/2, topY+h);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawFixtureBox(cx, topY, w=36, h=20, bodyCol='#0F172A') {
  ctx.fillStyle = bodyCol; ctx.fillRect(cx-w/2, topY, w, h);
  ctx.fillStyle = '#FEF08A'; ctx.fillRect(cx-w/2+4, topY+h-4, w-8, 4);
}
function drawChrome(t, pillText, pillCol, h1, h2) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, 1080, 1920);
  ctx.strokeStyle = GRID; ctx.lineWidth = 1;
  for (let x=0; x<1080; x+=48) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,1920); ctx.stroke(); }
  for (let y=0; y<1920; y+=48) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(1080,y); ctx.stroke(); }
  ctx.fillStyle = '#E2E8F0'; ctx.fillRect(0, 0, 1080, 12);
  ctx.fillStyle = pillCol; ctx.fillRect(0, 0, 1080 * clamp(t / DURATION), 12);
  ctx.save();
  rr(64, 54, 520, 50, 25); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = pillCol; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = pillCol; ctx.beginPath(); ctx.arc(96, 79, 9, 0, Math.PI*2); ctx.fill();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = pillCol; ctx.textAlign = 'left'; ctx.fillText(pillText, 118, 87);
  ctx.textAlign = 'right'; ctx.font = '800 20px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#64748B'; ctx.fillText('APC · LIGHTING DESIGN', 1016, 86);
  ctx.restore();
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '900 48px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText(h1, 540, 174);
  ctx.fillStyle = pillCol; ctx.fillText(h2, 540, 234); ctx.restore();
}
function drawCaption(text, accent=AMBER) {
  if (!text) return;
  ctx.save(); ctx.shadowColor='rgba(15,23,42,0.22)'; ctx.shadowBlur=18; ctx.shadowOffsetY=6;
  rr(88, 1734, 904, 86, 43); ctx.fillStyle = 'rgba(15,23,42,0.94)'; ctx.fill(); ctx.restore();
  rr(88, 1734, 904, 86, 43); ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  ctx.fillText(text, 540, 1789);
}

/* ─── BEAT 1: HOOK — GLARE & SHADOW PROBLEM ─── */
function drawHook(t) {
  shadowCard(64, 290, 952, 740, 28, RED, 3.5, STUDIO);
  ctx.fillStyle = '#0F172A'; ctx.fillRect(104, 340, 872, 22);
  ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.ellipse(540, 366, 92, 18, 0, 0, Math.PI*2); ctx.fill();
  drawBeamCone(540, 366, 176, 760, 460, '224,242,254', 0.56 + 0.08*Math.sin(t*7));
  ctx.fillStyle = '#3F3F46'; ctx.fillRect(210, 746, 660, 28);
  ctx.fillStyle = '#18181B'; ctx.fillRect(250, 774, 24, 108); ctx.fillRect(806, 774, 24, 108);
  rr(410, 566, 260, 152, 12); ctx.fillStyle = '#1E293B'; ctx.fill(); ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#94A3B8'; ctx.fillRect(524, 718, 32, 28);
  const gl = 1 + 0.12*Math.sin(t*8);
  ctx.save(); ctx.translate(540, 622); ctx.scale(gl,gl);
  const gr = ctx.createRadialGradient(0,0,4,0,0,66);
  gr.addColorStop(0,'#FFFFFF'); gr.addColorStop(0.4,'rgba(224,242,254,0.85)'); gr.addColorStop(1,'rgba(224,242,254,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0,0,66,0,Math.PI*2); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath(); ctx.ellipse(320, 746, 86, 14, 0, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(760, 746, 92, 14, 0, 0, Math.PI*2); ctx.fill();
  rr(122, 456, 268, 48, 24); ctx.fillStyle = 'rgba(220,38,38,0.92)'; ctx.fill();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.fillText('✗ 6000K CHÓI GẮT', 256, 488);
  rr(690, 456, 268, 48, 24); ctx.fillStyle = 'rgba(220,38,38,0.92)'; ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.fillText('✗ BÓNG ĐÈ MẶT BÀN', 824, 488);
  rr(128, 912, 824, 84, 18); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FCA5A5';
  ctx.fillText('⚠ 1 đèn trần duy nhất → mỏi mắt & mất tập trung', 540, 963);

  shadowCard(64, 1072, 952, 608, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('6 GIẢI PHÁP ÁNH SÁNG CHUẨN KTS', 540, 1144);
  const list = [
    ['1. Phân loại 6 dòng đèn','Downlight, Linear, Track, Pendant', AMBER],
    ['2. Góc chiếu 15° · 24° · 36° · 45°','Chọn đúng mục đích chiếu sáng', GOLD],
    ['3. Rửa tường & đồng nhất màu','50–75cm · tránh lệch tông CCT', TEAL],
    ['4. Khoảng cách lắp đặt chuẩn','15–30cm · treo thả 30–50cm', BLUE],
    ['5. 1800K – 6500K · 300–500 lux','Đèn lớp dịu mắt · CRI > 90', GREEN],
    ['6. Ray nam châm 4 cấu hình','Không nhấp nháy, -30–50% điện', '#7C3AED']
  ];
  list.forEach(([h,s,col],i) => {
    const yy = 1178 + i * 80;
    rr(102, yy, 876, 66, 14); ctx.fillStyle = '#F8FAFC'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(102, yy, 10, 66);
    ctx.textAlign = 'left'; ctx.font = '900 23px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(h, 130, yy+42);
    ctx.textAlign = 'right'; ctx.font = '700 21px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 956, yy+41);
  });
}

/* ─── BEAT 2: 6 ARCHITECTURAL LIGHTING CLASSIFICATIONS ─── */
function drawTypes(t) {
  shadowCard(64, 288, 952, 1384, 28, AMBER, 3.5, STUDIO);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FDE68A'; ctx.textAlign = 'center';
  ctx.fillText('PHÂN LOẠI ĐÈN KIẾN TRÚC PHỔ BIẾN', 540, 356);
  const pulse = 0.72 + 0.1*Math.sin(t*3);
  const cells = [
    ['Downlight', 'Chiếu rọi âm trần cơ bản', (cx,cy)=>{
      ctx.fillStyle='#0F172A'; ctx.fillRect(cx-130,cy-100,260,16);
      drawFixtureBox(cx, cy-84, 42, 18); drawBeamCone(cx, cy-66, 36, 160, 175, '253,224,71', pulse);
    }],
    ['Recessed Multi-head', 'Cụm nhiều mắt rọi nhấn', (cx,cy)=>{
      ctx.fillStyle='#0F172A'; ctx.fillRect(cx-130,cy-100,260,16);
      for(let i=-2;i<=2;i++){ drawFixtureBox(cx+i*28,cy-84,22,18); drawBeamCone(cx+i*28,cy-66,18,52,165,'253,224,71',pulse*0.85); }
    }],
    ['Floodlight / Linear', 'Dải sáng rộng, đồng đều', (cx,cy)=>{
      ctx.fillStyle='#0F172A'; ctx.fillRect(cx-130,cy-100,260,16);
      drawFixtureBox(cx, cy-84, 130, 16); drawBeamCone(cx, cy-68, 126, 220, 175, '254,243,199', pulse);
    }],
    ['Track Spotlight', 'Xoay hướng linh hoạt trên ray', (cx,cy)=>{
      ctx.fillStyle='#0F172A'; ctx.fillRect(cx-130,cy-100,260,16);
      ctx.save(); ctx.translate(cx,cy-66); ctx.rotate(-0.35); drawFixtureBox(0,0,34,42); drawBeamCone(0,42,30,130,145,'253,224,71',pulse); ctx.restore();
    }],
    ['Foldable Multi-spot', 'Gập góc mở rộng linh hoạt', (cx,cy)=>{
      ctx.fillStyle='#0F172A'; ctx.fillRect(cx-130,cy-100,260,16);
      drawFixtureBox(cx, cy-84, 118, 22);
      drawBeamCone(cx-34,cy-62,22,92,165,'253,224,71',pulse*0.85);
      drawBeamCone(cx+34,cy-62,22,92,165,'253,224,71',pulse*0.85);
    }],
    ['Track Pendant', 'Đèn thả bàn ăn / đầu giường', (cx,cy)=>{
      ctx.fillStyle='#0F172A'; ctx.fillRect(cx-130,cy-100,260,16);
      ctx.strokeStyle='#94A3B8'; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(cx,cy-84); ctx.lineTo(cx,cy-10); ctx.stroke();
      drawFixtureBox(cx, cy-10, 32, 46); drawBeamCone(cx, cy+36, 28, 110, 108, '253,224,71', pulse);
    }]
  ];
  cells.forEach(([title, sub, fn], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 98 + col * 454, y = 398 + row * 412, w = 428, h = 382;
    rr(x, y, w, h, 22); ctx.fillStyle = '#33302B'; ctx.fill(); ctx.strokeStyle = '#57534E'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.save(); fn(x+w/2, y+138); ctx.restore();
    ctx.font = '900 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FEF3C7'; ctx.textAlign = 'center'; ctx.fillText(title, x+w/2, y+310);
    ctx.font = '700 20px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#CBD5E1'; ctx.fillText(sub, x+w/2, y+348);
  });
}

/* ─── BEAT 3: SPOTLIGHT BEAM ANGLES (15° / 24° / 36° / 45°) ─── */
function drawBeams(t) {
  shadowCard(64, 288, 952, 740, 28, GOLD, 3.5, STUDIO);
  ctx.fillStyle = '#0F172A'; ctx.fillRect(104, 384, 872, 26);
  const pulse = 0.78 + 0.08*Math.sin(t*3.2);
  [['15°','Accent','Nhấn tranh, tượng',210,86],
   ['24°','Feature','Điểm nổi bật nội thất',430,140],
   ['36°','Wall Wash','Rửa tường dịu mắt',650,206],
   ['45°','General','Chiếu sáng chung',870,272]].forEach(([deg,eng,vn,cx,botW]) => {
    drawFixtureBox(cx, 408, 42, 22);
    drawBeamCone(cx, 430, 34, botW, 385, '253,224,71', pulse);
    ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FDE047'; ctx.textAlign = 'center'; ctx.fillText(deg, cx, 872);
    ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.fillText(eng, cx, 916);
    ctx.font = '700 19px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#CBD5E1'; ctx.fillText(vn, cx, 956);
  });
  ctx.font = '900 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FEF3C7'; ctx.textAlign = 'center';
  ctx.fillText('CHỌN ĐÚNG GÓC CHIẾU TRÁNH CHÓI MẮT', 540, 352);

  shadowCard(64, 1072, 952, 608, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('ỨNG DỤNG THỰC TẾ TRONG NHÀ', 540, 1144);
  [['15° · Accent','Chiếu rọi tranh treo, bình gốm điểm nhấn',AMBER],
   ['24° · Feature','Bàn trà, đảo bếp, góc đọc sách',GOLD],
   ['36° · Wall Wash','Hắt phẳng mảng tường đá / sơn hiệu ứng',TEAL],
   ['45° · General','Chiếu nền hành lang, sinh hoạt chung',BLUE]].forEach(([h,s,col],i) => {
    const yy = 1192 + i * 112;
    rr(102, yy, 876, 92, 18); ctx.fillStyle = '#F8FAFC'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(102, yy, 12, 92);
    ctx.textAlign = 'left'; ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(h, 138, yy+55);
    ctx.font = '700 23px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 396, yy+54);
  });
}

function drawBadge(cx, cy, w, h, bg, text) {
  ctx.save(); ctx.shadowColor='rgba(0,0,0,0.28)'; ctx.shadowBlur=12; ctx.shadowOffsetY=4;
  rr(cx-w/2, cy-h/2, w, h, h/2); ctx.fillStyle=bg; ctx.fill(); ctx.restore();
  rr(cx-w/2, cy-h/2, w, h, h/2); ctx.strokeStyle='rgba(255,255,255,0.9)'; ctx.lineWidth=3; ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle='#FFFFFF'; ctx.textAlign='center';
  ctx.fillText(text, cx, cy+8);
}
/* ─── BEAT 4: REAL PHOTOS — WALL-WASH SPACING (~10cm NO vs 50–75cm YES) + COLOR CONSISTENCY ─── */
function drawWallWashAndConsistency(t) {
  // Top photo card: image_befa9d.jpg (spacing)
  shadowCard(64, 286, 952, 668, 26, TEAL, 3.5);
  drawImgCover(IMGS.spacing, 84, 356, 912, 514, 18, 0.25);
  rr(84, 356, 912, 514, 18); ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2; ctx.stroke();
  drawBadge(312, 818, 224, 48, RED, '✗ NO · ~10cm');
  drawBadge(768, 818, 256, 48, GREEN, '✓ YES · 50–75cm');
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.textAlign = 'center';
  ctx.fillText('3A. KHOẢNG CÁCH RỬA TƯỜNG: ~10cm (NO) vs 50–75cm (YES)', 540, 334);
  rr(104, 888, 872, 48, 16); ctx.fillStyle = '#F0FDFA'; ctx.fill();
  ctx.font = '800 21px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL;
  ctx.fillText('Giãn đều 50–75cm → mảng sáng loang mềm mại, không gắt cục bộ', 540, 920);

  // Bottom photo card: image_befa02.jpg (color consistency)
  shadowCard(64, 984, 952, 688, 26, GREEN, 3.5);
  drawImgCover(IMGS.consistency, 84, 1054, 912, 534, 18, 0.50);
  rr(84, 1054, 912, 534, 18); ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2; ctx.stroke();
  drawBadge(840, 1272, 240, 46, GREEN, '✓ Đồng nhất màu');
  drawBadge(808, 1546, 310, 46, RED, '✗ Cùng CCT · lệch tông');
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
  ctx.fillText('3B. ĐỒNG NHẤT MÀU SẮC (COLOR CONSISTENCY)', 540, 1032);
  rr(104, 1606, 872, 48, 16); ctx.fillStyle = '#F0FDF4'; ctx.fill();
  ctx.font = '800 21px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN;
  ctx.fillText('Cùng ghi 3000K nhưng chip rẻ bị lệch xanh / hồng → chọn SDCM ≤ 3', 540, 1638);
}

/* ─── BEAT 5: REAL PHOTOS — PENDANT HEIGHT (~25cm NO vs 30–50cm YES) + DO/DON'T BEDROOM ─── */
function drawDistancesAndLayered(t) {
  // Top photo card: image_befa80.jpg (pendant height)
  shadowCard(64, 286, 952, 646, 26, BLUE, 3.5);
  drawImgCover(IMGS.pendant, 84, 356, 912, 502, 18, 0.42);
  rr(84, 356, 912, 502, 18); ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2; ctx.stroke();
  drawBadge(312, 804, 224, 48, RED, '✗ NO · ~25cm');
  drawBadge(768, 804, 264, 48, GREEN, '✓ YES · 30–50cm');
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = BLUE; ctx.textAlign = 'center';
  ctx.fillText('4A. CAO ĐỘ ĐÈN THẢ: ~25cm (NO) vs 30–50cm (YES)', 540, 334);
  rr(104, 874, 872, 44, 14); ctx.fillStyle = '#E0F2FE'; ctx.fill();
  ctx.font = '800 20px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = BLUE;
  ctx.fillText('Cách tường 15–30cm · Giãn 70–120cm · Khe trần 10–25cm', 540, 903);

  // Bottom photo card: image_befa41.jpg (Do vs Don't layered bedroom lighting)
  shadowCard(64, 962, 952, 710, 26, AMBER, 3.5);
  drawImgCover(IMGS.bedroom, 84, 1032, 912, 560, 18, 0.46);
  rr(84, 1032, 912, 560, 18); ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2; ctx.stroke();
  drawBadge(248, 1084, 250, 48, GREEN, '✓ DO · Đèn lớp');
  drawBadge(822, 1084, 276, 48, RED, '✗ DON\\'T · Rọi gắt');
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER; ctx.textAlign = 'center';
  ctx.fillText('4B. PHỐI ĐÈN LỚP (✓ DO) vs RỌI GẮT (✗ DON\\'T)', 540, 1010);
  rr(104, 1610, 872, 44, 14); ctx.fillStyle = '#FFFBEB'; ctx.fill();
  ctx.font = '800 20px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER;
  ctx.fillText('Kết hợp hắt khe ấm + spotlight đều + đèn ngủ dịu mắt', 540, 1639);
}

/* ─── BEAT 6: REAL PHOTO — 1800K–6500K SPECTRUM + 300–500 LUX & CRI>90 ─── */
function drawCctSpectrum(t) {
  shadowCard(64, 286, 952, 742, 26, GREEN, 3.5);
  ctx.font = '900 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('DẢI NHIỆT ĐỘ MÀU NỘI THẤT: 1800K → 6500K', 540, 338);
  // Crop middle spectrum band of image_bef9c2.jpg (rooms + Kelvin bar cleanly!)
  drawImgCover(IMGS.spectrum, 84, 362, 912, 578, 18, 0.48, 0.28, 0.14);
  rr(84, 362, 912, 578, 18); ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2; ctx.stroke();
  rr(104, 956, 872, 52, 16); ctx.fillStyle = '#F0FDF4'; ctx.fill();
  ctx.font = '800 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN;
  ctx.fillText('Ngủ: 2700–3000K  ·  Làm việc: 4000K  ·  Kho/Gara: 5000–6500K', 540, 990);

  shadowCard(64, 1068, 952, 608, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
  ctx.fillText('CHUẨN SÁNG BẢO VỆ MẮT', 540, 1144);
  [['300–500 lux', 'Độ rọi chuẩn trên mặt bàn làm việc', GREEN, '#F0FDF4'],
   ['CRI > 90', 'Màu sắc trung thực, không nhấp nháy', AMBER, '#FFFBEB'],
   ['SDCM ≤ 3', 'Đồng nhất màu bóng, không lệch tông', BLUE, '#E0F2FE']]
    .forEach(([v, desc, col, bg], i) => {
      const yy = 1196 + i * 144;
      rr(108, yy, 864, 118, 20); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.textAlign = 'left'; ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(v, 148, yy+68);
      ctx.font = '800 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText(desc, 420, yy+68);
    });
}

/* ─── BEAT 7: MAGNETIC TRACK SYSTEM CONFIGURATIONS (1–4) ─── */
function drawTrack(t) {
  shadowCard(64, 288, 952, 920, 28, '#7C3AED', 3.5, STUDIO);
  ctx.font = '900 30px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#DDD6FE'; ctx.textAlign = 'center';
  ctx.fillText('4 CẤU HÌNH RAY NAM CHÂM LINH HOẠT', 540, 356);
  const p = 0.78 + 0.08*Math.sin(t*3);
  const rows = [
    ['①', (y)=>{ [280,460,640,820].forEach((cx,k)=>{ drawFixtureBox(cx,y+16,90,14); drawBeamCone(cx,y+30,86,126,110,k%2?'254,243,199':'253,224,71',p); }); }],
    ['②', (y)=>{ drawFixtureBox(310,y+16,80,14); drawBeamCone(310,y+30,76,116,110,'254,243,199',p);
                 [-1,0,1].forEach(i=>{ drawFixtureBox(540+i*62,y+16,38,18); drawBeamCone(540+i*62,y+34,34,62,106,'253,224,71',p); });
                 drawFixtureBox(770,y+16,80,14); drawBeamCone(770,y+30,76,116,110,'254,243,199',p); }],
    ['③', (y)=>{ ctx.save(); ctx.translate(310,y+30); ctx.rotate(-0.28); drawFixtureBox(0,0,28,36); drawBeamCone(0,36,24,84,92,'253,224,71',p); ctx.restore();
                 drawFixtureBox(540,y+16,120,14); drawBeamCone(540,y+30,116,160,110,'254,243,199',p);
                 ctx.save(); ctx.translate(770,y+30); ctx.rotate(0.28); drawFixtureBox(0,0,28,36); drawBeamCone(0,36,24,84,92,'253,224,71',p); ctx.restore(); }],
    ['④', (y)=>{ ctx.strokeStyle='#94A3B8'; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(280,y+16); ctx.lineTo(280,y+64); ctx.moveTo(800,y+16); ctx.lineTo(800,y+64); ctx.stroke();
                 drawFixtureBox(280,y+64,26,34); drawBeamCone(280,y+98,22,74,56,'253,224,71',p);
                 drawFixtureBox(540,y+16,140,14); drawBeamCone(540,y+30,136,184,110,'254,243,199',p);
                 drawFixtureBox(800,y+64,26,34); drawBeamCone(800,y+98,22,74,56,'253,224,71',p); }]
  ];
  rows.forEach(([num, fn], i) => {
    const yy = 406 + i * 194;
    rr(102, yy, 876, 168, 18); ctx.fillStyle = '#33302B'; ctx.fill(); ctx.strokeStyle = '#57534E'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#0F172A'; ctx.fillRect(190, yy+24, 740, 14);
    ctx.font = '900 44px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FDE047'; ctx.textAlign = 'center'; ctx.fillText(num, 146, yy+96);
    fn(yy+24);
  });

  shadowCard(64, 1252, 952, 428, 28, GREEN, 3);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
  ctx.fillText('LỢI ÍCH CHO GIA ĐÌNH', 540, 1326);
  [['−30 đến −50%', 'Tiết kiệm điện năng so với đèn cũ', GREEN],
   ['Dễ thay đổi bố cục', 'Trượt/tháo module không đục trần', '#7C3AED'],
   ['Dịu mắt lâu dài', 'Chống chói UGR<19 & không nhấp nháy', BLUE]]
    .forEach(([h,s,col],i) => {
      const yy = 1368 + i * 96;
      rr(108, yy, 864, 78, 16); ctx.fillStyle = '#F8FAFC'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.textAlign = 'left'; ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText('✓  '+h, 142, yy+48);
      ctx.textAlign = 'right'; ctx.font = '700 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 940, yy+48);
    });
}

/* ─── BEAT 8: CTA & END CARD ─── */
function drawCta(t) {
  const pulse = 1 + 0.04 * Math.sin(t * 7.5);
  shadowCard(64, 296, 952, 650, 28, AMBER, 3.5);
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('CHECKLIST ÁNH SÁNG CHUẨN', 540, 386);
  [['50–75cm','Giãn rửa tường',TEAL,'#F0FDFA'],['30–50cm','Đèn thả đầu giường',AMBER,'#FFFBEB'],['4000K','Bàn làm việc',GREEN,'#ECFDF5']]
    .forEach(([v,lbl,col,bg],i)=>{
      const cx = 104 + i*298;
      rr(cx, 446, 276, 212, 22); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.font = '900 36px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(v, cx+138, 540);
      ctx.font = '800 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(lbl, cx+138, 598);
    });
  rr(104, 706, 872, 186, 22); ctx.fillStyle = '#FFFBEB'; ctx.fill(); ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER;
  ctx.fillText('Bàn làm việc nhà bạn đang dùng', 540, 774);
  ctx.fillText('nhiệt độ màu 3000K hay 4000K?', 540, 818);
  ctx.font = '800 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Bình luận chia sẻ cùng Design Hub nhé 👇', 540, 864);

  shadowCard(64, 1024, 952, 620, 28, TEAL, 4.5);
  rr(132, 1094, 104, 104, 22); ctx.fillStyle = '#C8191E'; ctx.fill();
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.fillText('APC', 184, 1160);
  ctx.textAlign = 'left'; ctx.font = '900 50px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText('Design Hub', 266, 1144);
  ctx.font = '800 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.fillText('@apcdesignhub · 81 công cụ miễn phí', 266, 1188);
  ctx.textAlign = 'center'; ctx.font = '800 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Chiếu sáng kiến trúc & tiết kiệm năng lượng', 540, 1280);
  ctx.save(); ctx.translate(540, 1392); ctx.scale(pulse, pulse);
  rr(-305, -52, 610, 104, 52); ctx.fillStyle = '#C8191E'; ctx.fill();
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('＋  FOLLOW DESIGN HUB  🔔', 0, 14);
  ctx.restore();
  rr(148, 1502, 784, 88, 18); ctx.fillStyle = '#F0FDFA'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '800 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.fillText('hub.apcproject.com/lighting/', 540, 1556);
}

window.__renderFrame = function(t) {
  let bi = timeline.length - 1;
  for (let i=0; i<timeline.length; i++) {
    if (t >= timeline[i].start && t < timeline[i].end) { bi = i; break; }
  }
  const b = timeline[bi];
  const cap = (b.subtitles && b.subtitles[0] && b.subtitles[0].caption) || '';

  if (b.id === 'hook') {
    drawChrome(t, '01 · CHÓI MẮT & BÓNG CHỒNG', RED, 'CHỈ 1 ĐÈN TRÒN TRẮNG LẠNH', 'CHÓI MÀN HÌNH, BÓNG ĐÈ BÀN');
    drawHook(t); drawCaption(cap, RED);
  } else if (b.id === 'types') {
    drawChrome(t, '1 / 6 · PHÂN LOẠI ĐÈN', AMBER, '6 DÒNG ĐÈN KIẾN TRÚC', 'CHỌN ĐÚNG CÔNG NĂNG TỪNG GÓC');
    drawTypes(t); drawCaption(cap, AMBER);
  } else if (b.id === 'beams') {
    drawChrome(t, '2 / 6 · GÓC CHIẾU SPOTLIGHT', GOLD, 'GÓC CHIẾU 15° · 24° · 36° · 45°', 'NHẤN ĐIỂM HAY CHIẾU CHUNG?');
    drawBeams(t); drawCaption(cap, GOLD);
  } else if (b.id === 'wallwash') {
    drawChrome(t, '3 / 6 · RỬA TƯỜNG & ĐỒNG NHẤT MÀU', TEAL, '50–75CM & CÙNG TÔNG MÀU', 'TRÁNH LOANG GẮT & LỆCH SẮC CCT');
    drawWallWashAndConsistency(t); drawCaption('3. Giãn 50–75cm · đồng nhất màu', TEAL);
  } else if (b.id === 'distances') {
    drawChrome(t, '4 / 6 · CAO ĐỘ & ĐÈN LỚP', BLUE, 'TREO THẢ 30–50CM · PHỐI LỚP', 'SO SÁNH THỰC TẾ ✓ DO vs ✗ DON\\'T');
    drawDistancesAndLayered(t); drawCaption('4. Thả 30–50cm · đèn lớp dịu mắt', BLUE);
  } else if (b.id === 'cct') {
    drawChrome(t, '5 / 6 · DẢI MÀU 1800K–6500K', GREEN, '1800K – 6500K · 300–500 LUX', 'CHỌN ĐÚNG KELVIN & CRI > 90');
    drawCctSpectrum(t); drawCaption(cap, GREEN);
  } else if (b.id === 'track') {
    drawChrome(t, '6 / 6 · RAY NAM CHÂM 1–4', '#7C3AED', 'RAY NAM CHÂM LINH HOẠT', 'TIẾT KIỆM 30–50% ĐIỆN NĂNG');
    drawTrack(t); drawCaption(cap, '#7C3AED');
  } else {
    drawChrome(t, 'DESIGN HUB · LIGHTING DESIGN', TEAL, 'BÀN LÀM VIỆC NHÀ BẠN', 'ĐANG DÙNG 3000K HAY 4000K?');
    drawCta(t); drawCaption(cap, TEAL);
  }
  return c.toDataURL('image/jpeg', 0.90);
};
</script></body></html>`;
}

async function main() {
  const meta = JSON.parse(fs.readFileSync(SRC_JSON, 'utf8'));
  const imgUris = {};
  for (const [k, fp] of Object.entries(IMG_FILES)) imgUris[k] = toDataUri(fp);

  const duration = meta.duration || 46.73;
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-light3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10110 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-light3-chrome-${process.pid}-${Date.now()}`);

  fs.writeFileSync(stagePath, buildHtml(meta, imgUris), 'utf8');

  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${userDataDir}`, 'about:blank'
  ], { stdio: 'ignore' });

  try {
    const cdp = new CDP(await waitForDebugger(dbgPort));
    await cdp.ready;
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: 'file:///' + stagePath.replace(/\\/g, '/') });
    await sleep(350);
    await cdp.send('Runtime.evaluate', { expression: 'window.__imagesReady', awaitPromise: true });

    const qaDir = path.join(OUT_DIR, 'lighting-v3-qa');
    fs.mkdirSync(qaDir, { recursive: true });
    for (const [i, b] of meta.timeline.entries()) {
      const mid = ((b.start + b.end) / 2).toFixed(2);
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${mid})`, returnByValue: true });
      fs.writeFileSync(path.join(qaDir, `0${i+1}-${b.id}.jpg`), Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64'));
    }

    const fps = 30;
    const totalFrames = Math.ceil(duration * fps);
    const ff = spawn(ffmpeg, [
      '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps),
      '-i', 'pipe:0', '-i', SRC_AUDIO,
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p',
      '-c:a', 'copy', '-movflags', '+faststart', '-shortest', OUT_MP4
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    for (let f = 0; f < totalFrames; f++) {
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${(f / fps).toFixed(4)})`, returnByValue: true });
      const buf = Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64');
      if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (code) => code === 0 ? res() : rej(new Error(`ffmpeg ${code}`))));
    cdp.close();
    console.log(`[lighting-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[lighting-v3 ERROR]', e); process.exit(1); });
