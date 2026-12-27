#!/usr/bin/env node
/* APC Design Hub: 4-Solution Solar-Radiation & Shading Explainer — plants-v5-vi.mp4 (9:16, vi, 30fps).
   Expanded ~38–42s architectural explainer showcasing all 4 reference shading solutions
   with crisp Summer/Winter ray-tracing diagrams and multi-panel illustrations locked to
   plants-v5-timeline.json (Minh Triết VieNeu-TTS voiceover, exact timing, zero drift):
   - hook    : West courtyard, low grass turf failing to block afternoon shortwave radiation
   - sol1    : Solution 1 — Deciduous Tree Shading (Summer full canopy vs Winter bare branches)
   - sol2    : Solution 2 — Horizontal Louvers / Brise-soleil (Summer ~65° blocked vs Winter ~30° admitted)
   - sol3    : Solution 3 — Vertical Fins (Plan + Elevation deflecting low west rays, preserving view)
   - sol4    : Solution 4 — Adjustable Shading + Shrubs & Groundcover (evapotranspiration mist & moisture lock)
   - compare : Bước 3 — Mát hơn 3–5°C (Before/After facades, wall temp gauge dropping 3–5°C)
   - cta     : Homeowner question + compact "Follow Design Hub" end card in safe margins.
   Outputs strictly to tools/pilot-sections/plants-v5-vi.mp4 (preserves v2/v3/v4 untouched). */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_AUDIO = path.join(OUT_DIR, 'plants-v5-audio.m4a');
const SRC_JSON = path.join(OUT_DIR, 'plants-v5-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'plants-v5-vi.mp4');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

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

function buildHtml(meta) {
  const safe = JSON.stringify(meta).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#FBF8F1;overflow:hidden}</style>
</head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const DURATION = meta.duration || 40.0;
const timeline = meta.timeline || [];
const c = document.getElementById('c');
const ctx = c.getContext('2d');

/* Vibrant Architectural Palette */
const BG      = '#FBF8F1';
const CARD    = '#FFFFFF';
const INK     = '#0F172A';
const SLATE   = '#475569';
const GRID    = 'rgba(15,23,42,0.04)';
const RED     = '#DC2626';
const RED_DK  = '#991B1B';
const ORANGE  = '#EA580C';
const AMBER   = '#D97706';
const GOLD    = '#F59E0B';
const SUN     = '#FACC15';
const GREEN   = '#16A34A';
const OLIVE   = '#4D7C0F';
const TEAL    = '#0F766E';
const CYAN    = '#06B6D4';
const BLUE    = '#0284C7';
const INDIGO  = '#4F46E5';

const clamp  = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
const ease   = t => { const x = clamp(t); return 1 - Math.pow(1 - x, 3); };
const easeIO = t => { const x = clamp(t); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2,3)/2; };
const lerp   = (a,b,t) => a + (b - a) * clamp(t);

function rr(x,y,w,h,r) {
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function shadowCard(x,y,w,h,r,strokeCol='#CBD5E1',lw=2.5,fillCol=CARD) {
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.07)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(x,y,w,h,r); ctx.fillStyle = fillCol; ctx.fill();
  ctx.restore();
  rr(x,y,w,h,r); ctx.strokeStyle = strokeCol; ctx.lineWidth = lw; ctx.stroke();
}
function drawArrow(x1,y1,x2,y2,col,w=6,hl=15) {
  const a = Math.atan2(y2-y1, x2-x1);
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2 - hl*Math.cos(a-0.44), y2 - hl*Math.sin(a-0.44));
  ctx.lineTo(x2 - hl*Math.cos(a+0.44), y2 - hl*Math.sin(a+0.44));
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawSolarRay(x1,y1,x2,y2,t,phase,col=ORANGE,w=6,dashed=false) {
  ctx.save(); ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([10,9]);
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.globalAlpha = 0.88;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(y2-y1, x2-x1), hl = 14;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2 - hl*Math.cos(a-0.45), y2 - hl*Math.sin(a-0.45));
  ctx.lineTo(x2 - hl*Math.cos(a+0.45), y2 - hl*Math.sin(a+0.45));
  ctx.closePath(); ctx.fill();
  const u = (t * 0.9 + phase) % 1;
  const px = lerp(x1, x2, u), py = lerp(y1, y2, u);
  const gr = ctx.createRadialGradient(px,py,2,px,py,14);
  gr.addColorStop(0,'#FFFFFF');
  gr.addColorStop(0.45, SUN);
  gr.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle = gr; ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(px,py,14,0,Math.PI*2); ctx.fill();
  ctx.restore();
}
function drawWavyHeat(x, yBot, h, t, phase, col=RED, alpha=1, blocked=false) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  const topY = blocked ? yBot - h*0.42 : yBot - h;
  let lastX = x, lastY = topY;
  for (let i=0; i<=18; i++) {
    const u = i/18, yy = lerp(yBot, topY, u);
    const xx = x + Math.sin(u*8.5 - t*5.2 + phase) * 7.0;
    if (i===0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    lastX = xx; lastY = yy;
  }
  ctx.stroke();
  if (!blocked) drawArrow(lastX, lastY+6, lastX, lastY-12, col, 4.5, 11);
  else {
    ctx.strokeStyle = TEAL; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(lastX-14, lastY-4); ctx.lineTo(lastX+14, lastY-4); ctx.stroke();
  }
  ctx.restore();
}
function drawSun(cx,cy,r,t,glowAlpha=0.38,col=GOLD) {
  ctx.save();
  const g = ctx.createRadialGradient(cx,cy,r*0.4,cx,cy,r*2.3);
  g.addColorStop(0,'rgba(250,204,21,'+glowAlpha+')');
  g.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx,cy,r*2.3,0,Math.PI*2); ctx.fill();
  ctx.translate(cx,cy); ctx.rotate(t * 0.25);
  ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  for (let i=0; i<12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath(); ctx.moveTo(Math.cos(a)*(r+6), Math.sin(a)*(r+6)); ctx.lineTo(Math.cos(a)*(r+18), Math.sin(a)*(r+18)); ctx.stroke();
  }
  const sg = ctx.createRadialGradient(-r*0.2,-r*0.2,2,0,0,r);
  sg.addColorStop(0,'#FEF08A'); sg.addColorStop(1, col);
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
  ctx.restore();
}
function drawHouseSection(x, y, w, h, opts={}) {
  const { heat=0, cool=0, t=0, showCompass=true } = opts;
  ctx.save();
  ctx.fillStyle = '#64748B'; ctx.fillRect(x-16, y+h, w+32, 20);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x-16, y+h, w+32, 20);
  const intR = Math.round(lerp(255, 224, cool) * (1-heat*0.02));
  const intG = Math.round(lerp(248, 247, cool) - heat*24);
  const intB = Math.round(lerp(236, 250, cool) - heat*38);
  ctx.fillStyle = 'rgb('+intR+','+intG+','+intB+')';
  ctx.fillRect(x, y+h*0.22, w, h*0.78);
  const midY = y + h*0.22 + h*0.78*0.52;
  ctx.strokeStyle = 'rgba(15,23,42,0.16)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x+12, midY); ctx.lineTo(x+w-12, midY); ctx.stroke();
  ctx.fillStyle = 'rgba(100,116,139,0.12)';
  ctx.fillRect(x+w*0.28, y+h-h*0.18, w*0.32, h*0.11);
  ctx.fillRect(x+w*0.66, y+h-h*0.15, w*0.2, h*0.03);
  if (cool > 0.08) {
    ctx.save(); ctx.globalAlpha = cool * 0.72; ctx.strokeStyle = BLUE; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i=0; i<2; i++) {
      const yy = i === 0 ? lerp(y+h*0.22, midY, 0.52) : lerp(midY, y+h, 0.46);
      const off = Math.sin(t*3 + i)*4;
      ctx.beginPath();
      ctx.moveTo(x+w*0.1, yy);
      ctx.quadraticCurveTo(x+w*0.44, yy-10+off, x+w*0.76, yy+4-off);
      ctx.stroke();
      drawArrow(x+w*0.72, yy+3-off, x+w*0.81, yy+4-off, BLUE, 3.5, 9);
    }
    ctx.restore();
  }
  if (heat > 0.05) {
    const pulse = 0.75 + 0.25*Math.sin(t*6.5);
    const hg = ctx.createLinearGradient(x, 0, x+w*0.58, 0);
    hg.addColorStop(0, 'rgba(220,38,38,'+(0.58*heat*pulse)+')');
    hg.addColorStop(0.45, 'rgba(234,88,12,'+(0.28*heat*pulse)+')');
    hg.addColorStop(1, 'rgba(234,88,12,0)');
    ctx.fillStyle = hg; ctx.fillRect(x, y+h*0.22, w*0.58, h*0.78);
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x, y+h*0.22, w, h*0.78);
  ctx.fillStyle = heat > 0.2 ? '#EF4444' : (cool > 0.2 ? '#0F766E' : '#94A3B8');
  ctx.fillRect(x-7, y+h*0.22, 16, h*0.78);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.strokeRect(x-7, y+h*0.22, 16, h*0.78);
  const glassCol = heat > 0.2 ? '#FDBA74' : '#BAE6FD';
  [y+h*0.32, midY+h*0.07].forEach(wy => {
    const wh = h*0.24;
    ctx.fillStyle = glassCol; ctx.fillRect(x-8, wy, 18, wh);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.strokeRect(x-8, wy, 18, wh);
    if (heat > 0.2) { ctx.fillStyle = 'rgba(220,38,38,'+(0.38*heat)+')'; ctx.fillRect(x-8, wy, 18, wh); }
  });
  ctx.fillStyle = '#E0F2FE'; ctx.fillRect(x+w-50, y+h*0.35, 30, h*0.19);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(x+w-50, y+h*0.35, 30, h*0.19);
  const roofG = ctx.createLinearGradient(0, y, 0, y+h*0.22);
  roofG.addColorStop(0,'#D97757'); roofG.addColorStop(1,'#A45A3D');
  ctx.fillStyle = roofG;
  ctx.beginPath(); ctx.moveTo(x-28, y+h*0.23); ctx.lineTo(x+w/2, y); ctx.lineTo(x+w+24, y+h*0.23); ctx.closePath();
  ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  if (showCompass) {
    rr(x-52, y+h+30, 168, 34, 17);
    ctx.fillStyle = heat > 0.2 ? '#FEF2F2' : '#F0FDF4'; ctx.fill();
    ctx.strokeStyle = heat > 0.2 ? RED : GREEN; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '900 17px "Segoe UI",Arial,sans-serif';
    ctx.fillStyle = heat > 0.2 ? RED : GREEN; ctx.textAlign = 'center';
    ctx.fillText('← HƯỚNG TÂY', x+32, y+h+53);
  }
  ctx.restore();
}
function drawDeciduousTree(cx, baseY, scale, t, phase=0, bare=false) {
  if (scale <= 0.02) return;
  const sw = bare ? 0 : Math.sin(t*1.55 + phase) * 3.5;
  ctx.save(); ctx.translate(cx, baseY); ctx.scale(scale, scale);
  ctx.strokeStyle = '#6B4226'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0,2); ctx.quadraticCurveTo(-3,-80,0,-168); ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-2,-112); ctx.lineTo(-48,-170);
  ctx.moveTo(2,-120);  ctx.lineTo(50,-176);
  ctx.moveTo(0,-142);  ctx.lineTo(-10,-198);
  ctx.stroke();
  if (bare) {
    // Crisp bare winter branches
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-48,-170); ctx.lineTo(-76,-208);
    ctx.moveTo(-48,-170); ctx.lineTo(-36,-222);
    ctx.moveTo(50,-176);  ctx.lineTo(78,-212);
    ctx.moveTo(50,-176);  ctx.lineTo(38,-228);
    ctx.moveTo(-10,-198); ctx.lineTo(14,-236);
    ctx.moveTo(-10,-198); ctx.lineTo(-32,-240);
    ctx.stroke();
  } else {
    const puffs = [
      [-56,-190,46,'#3F6212'],[56,-186,48,'#3F6212'],[0,-212,66,'#4D7C0F'],
      [-34,-240,45,'#65A30D'],[34,-236,46,'#65A30D'],[0,-258,36,'#84CC16']
    ];
    puffs.forEach(([px,py,pr,col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px+sw, py, pr, 0, Math.PI*2); ctx.fill(); });
    ctx.strokeStyle = 'rgba(20,83,45,0.4)'; ctx.lineWidth = 2.5;
    puffs.slice(0,5).forEach(([px,py,pr]) => { ctx.beginPath(); ctx.arc(px+sw, py, pr, 0, Math.PI*2); ctx.stroke(); });
  }
  ctx.restore();
}
function drawShrubCluster(cx, baseY, r, scale, t, phase=0) {
  if (scale <= 0.02) return;
  const sw = Math.sin(t*2.1 + phase) * 2.0;
  ctx.save(); ctx.translate(cx, baseY); ctx.scale(scale, scale);
  ctx.fillStyle = '#15803D';
  ctx.beginPath(); ctx.arc(-r*0.55+sw, -r*0.48, r*0.72, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(r*0.52+sw, -r*0.45, r*0.66, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#16A34A'; ctx.beginPath(); ctx.arc(sw, -r*0.68, r*0.92, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath(); ctx.arc(-r*0.24+sw, -r*0.92, r*0.46, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(r*0.3+sw, -r*0.84, r*0.38, 0, Math.PI*2); ctx.fill();
  ctx.restore();
}
function drawMistParticles(xStart, xEnd, yBase, t, alpha=1) {
  ctx.save(); ctx.globalAlpha = alpha;
  for (let i=0; i<16; i++) {
    const u = (t*0.34 + i*0.0625) % 1;
    const xx = lerp(xStart, xEnd, (i*0.618)%1) + Math.sin(u*6 + i)*10;
    const yy = yBase - u * 130;
    const r = lerp(12, 3, u);
    const a = Math.sin(u * Math.PI) * 0.55;
    const g = ctx.createRadialGradient(xx,yy,1,xx,yy,r*2);
    g.addColorStop(0,'rgba(165,243,252,'+a+')');
    g.addColorStop(1,'rgba(6,182,212,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(xx,yy,r*2,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

function drawChrome(t, pillText, pillCol, h1, h2) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, 1080, 1920);
  ctx.strokeStyle = GRID; ctx.lineWidth = 1;
  for (let x=0; x<1080; x+=48) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,1920); ctx.stroke(); }
  for (let y=0; y<1920; y+=48) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(1080,y); ctx.stroke(); }
  ctx.fillStyle = '#E2E8F0'; ctx.fillRect(0, 0, 1080, 12);
  ctx.fillStyle = pillCol; ctx.fillRect(0, 0, 1080 * clamp(t / DURATION), 12);
  ctx.save();
  rr(64, 54, 510, 50, 25); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.strokeStyle = pillCol; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = pillCol; ctx.beginPath(); ctx.arc(96, 79, 9, 0, Math.PI*2); ctx.fill();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = pillCol; ctx.textAlign = 'left';
  ctx.fillText(pillText, 118, 87);
  ctx.textAlign = 'right'; ctx.font = '800 20px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#64748B';
  ctx.fillText('APC · SOLAR SHADING', 1016, 86);
  ctx.restore();
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '900 49px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText(h1, 540, 178);
  ctx.fillStyle = pillCol; ctx.fillText(h2, 540, 238);
  ctx.restore();
}
function drawCaption(text, accent=INK) {
  if (!text) return;
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rr(88, 1732, 904, 86, 43); ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.fill();
  ctx.restore();
  rr(88, 1732, 904, 86, 43); ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  ctx.fillText(text, 540, 1787);
}

/* ─── SCENE 1: HOOK (Low grass turf fails against low west sun) ─── */
function drawHook(t, lt) {
  const heatPulse = lerp(0.55, 1.0, ease(lt / 2.2));
  shadowCard(64, 286, 952, 740, 28, RED, 3.5);
  ctx.save(); rr(90, 312, 900, 515, 18); ctx.clip();
  const skyG = ctx.createLinearGradient(0, 312, 0, 790);
  skyG.addColorStop(0,'#FEF3C7'); skyG.addColorStop(1,'#FED7AA');
  ctx.fillStyle = skyG; ctx.fillRect(90, 312, 900, 515);
  const sunY = lerp(455, 510, ease(lt / 7));
  drawSun(175, sunY, 40, t, 0.48);
  ctx.font = '900 20px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = RED_DK; ctx.textAlign = 'left';
  ctx.fillText('NẮNG CHIỀU GÓC THẤP (~20–30°)', 116, 354);
  ctx.fillStyle = '#A3E635'; ctx.fillRect(90, 748, 900, 22);
  ctx.fillStyle = '#C29A6B'; ctx.fillRect(90, 770, 900, 57);
  ctx.strokeStyle = '#65A30D'; ctx.lineWidth = 3;
  for (let gx=120; gx<560; gx+=26) { ctx.beginPath(); ctx.moveTo(gx,748); ctx.lineTo(gx-5,736); ctx.moveTo(gx+6,748); ctx.lineTo(gx+10,738); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(90,748); ctx.lineTo(990,748); ctx.stroke();
  drawHouseSection(588, 438, 356, 310, { heat: heatPulse, cool: 0, t, showCompass: true });
  drawSolarRay(225, sunY-16, 578, 535, t, 0.00, ORANGE, 7);
  drawSolarRay(225, sunY+12, 578, 608, t, 0.33, RED, 7);
  drawSolarRay(225, sunY+36, 578, 682, t, 0.66, ORANGE, 7);
  if (lt > 1.0) {
    const ba = ease((lt - 1.0) / 0.9);
    drawWavyHeat(396, 744, 108, t, 0.2, RED, ba * 0.9);
    drawWavyHeat(466, 744, 108, t, 1.5, ORANGE, ba * 0.9);
    drawWavyHeat(534, 744, 96,  t, 2.7, RED, ba * 0.85);
  }
  const wp = 1 + 0.06 * Math.sin(t * 7.5);
  ctx.save(); ctx.translate(588, 598); ctx.scale(wp, wp);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0,0,38,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.stroke();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  ctx.fillText('44°C', 0, 8); ctx.restore();
  rr(112, 668, 250, 42, 21); ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 19px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = RED; ctx.textAlign = 'center';
  ctx.fillText('✗ Cỏ thấp không che', 237, 696);
  ctx.restore();
  rr(92, 856, 896, 134, 20); ctx.fillStyle = '#FEF2F2'; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 30px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = RED; ctx.textAlign = 'center';
  ctx.fillText('✗ NẮNG XIÊN ĐÁNH THẲNG TƯỜNG & KÍNH', 540, 912);
  ctx.font = '700 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Tia bức xạ ngắn xuyên kính → phòng oi nóng 42–45°C', 540, 958);

  shadowCard(64, 1068, 952, 610, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('4 GIẢI PHÁP CHE NẮNG CHUẨN KTS', 540, 1138);
  const items = [
    ['1. Cây tán cao & rộng', 'Che bóng mùa hè, đón nắng mùa đông', OLIVE],
    ['2. Lam ngang / Brise-soleil', 'Cắt nắng cao buổi trưa, lấy sáng dịu', AMBER],
    ['3. Lam đứng chắn nắng Tây', 'Cắt nắng xiên, giữ tầm nhìn thoáng', TEAL],
    ['4. Che linh hoạt + tầng bụi', 'Giữ ẩm đất, cắt nhiệt phản xạ sân', BLUE]
  ];
  items.forEach(([h, s, col], i) => {
    const yy = 1178 + i * 118;
    rr(102, yy, 876, 98, 18); ctx.fillStyle = '#F8FAFC'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(102, yy, 12, 98);
    ctx.textAlign = 'left';
    ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(h, 138, yy + 42);
    ctx.font = '700 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 138, yy + 76);
  });
}

/* ─── SCENE 2: SOLUTION 1 — DECIDUOUS TREE SHADING (Summer vs Winter) ─── */
function drawSol1Deciduous(t, lt) {
  const grow = ease(lt / 0.9);
  shadowCard(64, 286, 952, 760, 28, OLIVE, 3.5);
  // Left panel: SUMMER (full canopy blocks ~65° rays)
  rr(96, 326, 426, 560, 22); ctx.fillStyle = '#F0FDF4'; ctx.fill(); ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
  ctx.fillText('☀ MÙA HÈ · ~65°', 309, 372);
  drawSun(158, 424, 26, t, 0.35, RED);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(116,748); ctx.lineTo(500,748); ctx.stroke();
  ctx.fillStyle = '#86EFAC'; ctx.fillRect(116, 748, 384, 16);
  // Shade wedge
  ctx.save(); ctx.globalAlpha = 0.25*grow; ctx.fillStyle = TEAL;
  ctx.beginPath(); ctx.moveTo(220, 520); ctx.lineTo(395, 550); ctx.lineTo(395, 748); ctx.lineTo(185, 748); ctx.closePath(); ctx.fill(); ctx.restore();
  drawHouseSection(345, 515, 145, 233, { heat: 0, cool: 0.72, t, showCompass: false });
  drawDeciduousTree(228, 748, lerp(0.25, 0.92, grow), t, 0.1, false);
  drawSolarRay(178, 450, 204, 526, t, 0.0, RED, 5);
  drawSolarRay(196, 438, 232, 516, t, 0.45, ORANGE, 5);
  rr(126, 796, 366, 62, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = GREEN; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.fillText('✓ Lá dày chắn kín tường', 309, 835);

  // Right panel: WINTER (bare branches admit low ~30° sun)
  rr(558, 326, 426, 560, 22); ctx.fillStyle = '#FFFBEB'; ctx.fill(); ctx.strokeStyle = AMBER; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER; ctx.textAlign = 'center';
  ctx.fillText('❄ MÙA ĐÔNG · ~30°', 771, 372);
  drawSun(606, 566, 22, t, 0.28, GOLD);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(578,748); ctx.lineTo(962,748); ctx.stroke();
  ctx.fillStyle = '#D6D3D1'; ctx.fillRect(578, 748, 384, 16);
  drawHouseSection(807, 515, 145, 233, { heat: 0.28, cool: 0, t, showCompass: false });
  drawDeciduousTree(690, 748, 0.90, t, 0.1, true);
  drawSolarRay(634, 578, 804, 650, t, 0.1, GOLD, 5, true);
  drawSolarRay(632, 606, 804, 690, t, 0.55, AMBER, 5, true);
  rr(588, 796, 366, 62, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER; ctx.fillText('✓ Rụng lá đón nắng ấm', 771, 835);

  rr(96, 916, 888, 96, 18); ctx.fillStyle = '#F0FDF4'; ctx.fill(); ctx.strokeStyle = OLIVE; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = OLIVE; ctx.textAlign = 'center';
  ctx.fillText('Cây rụng lá tự điều tiết bóng mát theo mùa', 540, 974);

  shadowCard(64, 1084, 952, 594, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = OLIVE; ctx.textAlign = 'center';
  ctx.fillText('LƯU Ý CHO GIA CHỦ', 540, 1158);
  const pts = [
    ['Chọn cây tán rộng bản địa', 'Chặn 60–70% bức xạ chiều hướng Tây', OLIVE, '#F0FDF4'],
    ['Khoảng cách móng an toàn', 'Trồng cách tường ít nhất 2,5–3,5 m', TEAL, '#F0FDFA'],
    ['Kết hợp chiều cao vòm lá', 'Phủ bóng trọn cửa kính tầng 1 & 2', GREEN, '#ECFDF5']
  ];
  pts.forEach(([h, s, col, bg], i) => {
    const yy = 1210 + i * 142;
    rr(108, yy, 864, 116, 20); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '900 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText('✓  '+h, 146, yy+48);
    ctx.font = '700 23px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 146, yy+86);
  });
}

/* ─── SCENE 3: SOLUTION 2 — HORIZONTAL LOUVERS / BRISE-SOLEIL ─── */
function drawSol2Horizontal(t, lt) {
  const e = ease(lt / 0.8);
  shadowCard(64, 286, 952, 760, 28, AMBER, 3.5);

  const panels = [
    { x:96,  title:'☀ MÙA HÈ · ~65°', col:RED,   bg:'#FEF2F2', summer:true,  note:'✓ Chặn đứng nắng cao' },
    { x:558, title:'❄ MÙA ĐÔNG · ~30°', col:BLUE, bg:'#E0F2FE', summer:false, note:'✓ Đón sáng tự nhiên' }
  ];
  panels.forEach(p => {
    rr(p.x, 326, 426, 560, 22); ctx.fillStyle = p.bg; ctx.fill(); ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = p.col; ctx.textAlign = 'center';
    ctx.fillText(p.title, p.x+213, 372);
    const wx = p.x+268, wy = 468, wh = 266;
    // Wall & glazing
    ctx.fillStyle = '#CBD5E1'; ctx.fillRect(wx, wy, 126, wh);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.strokeRect(wx, wy, 126, wh);
    // Glazing window
    ctx.fillStyle = p.summer ? '#E0F2FE' : '#FEF08A';
    ctx.fillRect(wx-6, wy+66, 16, 134); ctx.strokeRect(wx-6, wy+66, 16, 134);
    // Interior room soft lighting
    ctx.fillStyle = p.summer ? 'rgba(14,165,233,0.12)' : 'rgba(250,204,21,0.34)';
    ctx.fillRect(wx+10, wy+66, 112, 134);
    // Horizontal overhang + louver blades (brise-soleil!)
    const proj = lerp(24, 96, e);
    ctx.fillStyle = '#475569'; ctx.fillRect(wx-proj, wy+46, proj, 14);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(wx-proj, wy+46, proj, 14);
    for (let i=0; i<3; i++) {
      const ly = wy + 78 + i*20;
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(wx - proj*0.86, ly+6); ctx.lineTo(wx-6, ly); ctx.stroke();
    }
    if (p.summer) {
      drawSun(p.x+102, 424, 24, t, 0.34, RED);
      drawSolarRay(p.x+124, 444, wx-proj*0.65, wy+44, t, 0.0, RED, 5);
      drawSolarRay(p.x+110, 466, wx-proj*0.55, wy+82, t, 0.5, ORANGE, 5);
    } else {
      drawSun(p.x+72, 650, 22, t, 0.28, GOLD);
      drawSolarRay(p.x+98, 646, wx+108, wy+152, t, 0.1, GOLD, 5, true);
      drawSolarRay(p.x+98, 670, wx+108, wy+186, t, 0.55, AMBER, 5, true);
    }
    rr(p.x+30, 796, 366, 62, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = p.col; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = p.col; ctx.fillText(p.note, p.x+213, 835);
  });

  rr(96, 916, 888, 96, 18); ctx.fillStyle = '#FFFBEB'; ctx.fill(); ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER; ctx.textAlign = 'center';
  ctx.fillText('Độ vươn lam / ô văng hiệu quả: 0,8 – 1,2 m', 540, 974);

  shadowCard(64, 1084, 952, 594, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER; ctx.textAlign = 'center';
  ctx.fillText('ƯU ĐIỂM LAM NGANG', 540, 1158);
  const pts = [
    ['Chặn bức xạ góc cao', 'Phù hợp nắng trưa & mặt Nam / Bắc', AMBER, '#FFFBEB'],
    ['Thông gió không bị cản', 'Khoảng hở giữa các nan đón gió mát', BLUE, '#E0F2FE'],
    ['Dễ tích hợp ban công', 'Làm từ nhôm sơn tĩnh điện hoặc gỗ nhựa', TEAL, '#F0FDFA']
  ];
  pts.forEach(([h, s, col, bg], i) => {
    const yy = 1210 + i * 142;
    rr(108, yy, 864, 116, 20); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '900 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText('✓  '+h, 146, yy+48);
    ctx.font = '700 23px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 146, yy+86);
  });
}

/* ─── SCENE 4: SOLUTION 3 — VERTICAL FINS (Plan + Elevation!) ─── */
function drawSol3Vertical(t, lt) {
  const e = ease(lt / 0.8);
  shadowCard(64, 286, 952, 760, 28, TEAL, 3.5);

  // Left: PLAN VIEW (Mặt bằng) showing vertical fins intercepting low oblique West rays
  rr(96, 326, 426, 560, 22); ctx.fillStyle = '#ECFEFF'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.textAlign = 'center';
  ctx.fillText('MẶT BẰNG (PLAN)', 309, 372);
  // Wall line on right
  ctx.fillStyle = '#CBD5E1'; ctx.fillRect(396, 430, 38, 320); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(396, 430, 38, 320);
  // Glazing segments
  ctx.fillStyle = '#BAE6FD'; ctx.fillRect(392, 460, 8, 260);
  // Vertical fins projecting perpendicular/angled toward West
  const finLen = lerp(16, 62, e);
  for (let i=0; i<5; i++) {
    const fy = 456 + i*64;
    ctx.save(); ctx.translate(392, fy); ctx.rotate(-0.28);
    ctx.fillStyle = TEAL; ctx.fillRect(-finLen, -6, finLen, 12);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-finLen, -6, finLen, 12);
    ctx.restore();
  }
  // Low west oblique rays deflected cleanly off fins
  drawSolarRay(132, 444, 336, 496, t, 0.0, ORANGE, 5);
  drawSolarRay(132, 524, 336, 576, t, 0.35, RED, 5);
  drawSolarRay(132, 604, 336, 656, t, 0.7, ORANGE, 5);
  // Cool sightline arrow passing cleanly between fins (clear of bottom fin)
  drawArrow(368, 756, 224, 756, BLUE, 4, 12);
  ctx.font = '800 18px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = BLUE; ctx.textAlign = 'center';
  ctx.fillText('Tầm nhìn', 292, 782);
  rr(126, 796, 366, 62, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.fillText('✓ Cắt tia nắng xiên Tây', 309, 835);

  // Right: ELEVATION VIEW (Mặt đứng) with vertical louver screen rhythm
  rr(558, 326, 426, 560, 22); ctx.fillStyle = '#F8FAFC'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('MẶT ĐỨNG (ELEVATION)', 771, 372);
  // House elevation frame
  ctx.fillStyle = '#E2E8F0'; ctx.fillRect(618, 434, 306, 322); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.strokeRect(618, 434, 306, 322);
  ctx.fillStyle = '#BAE6FD'; ctx.fillRect(646, 466, 250, 258); ctx.strokeRect(646, 466, 250, 258);
  // Vertical fins casting clean diagonal shadow strips
  for (let i=0; i<7; i++) {
    const fx = 660 + i*37;
    ctx.fillStyle = 'rgba(15,118,110,0.22)'; ctx.fillRect(fx+8, 466, 16, 258);
    ctx.fillStyle = '#B45309'; ctx.fillRect(fx, 456, 10, 278);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(fx, 456, 10, 278);
  }
  rr(588, 796, 366, 62, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.fillText('✓ Giữ sáng & thẩm mỹ', 771, 835);

  rr(96, 916, 888, 96, 18); ctx.fillStyle = '#ECFEFF'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.textAlign = 'center';
  ctx.fillText('Chuyên trị nắng xiên góc thấp hướng Đông & Tây', 540, 974);

  shadowCard(64, 1084, 952, 594, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.textAlign = 'center';
  ctx.fillText('KHI NÀO CHỌN LAM ĐỨNG?', 540, 1158);
  const pts = [
    ['Mặt tiền hướng Tây / Đông', 'Nơi lam ngang không che hết nắng xiên', TEAL, '#F0FDFA'],
    ['Cần giữ view & ánh sáng', 'Nhìn thẳng ra sân vườn vẫn thoáng đẹp', BLUE, '#E0F2FE'],
    ['Mặt đứng nhà phố hiện đại', 'Tạo nhịp điệu kiến trúc chống chói mắt', INDIGO, '#EEF2FF']
  ];
  pts.forEach(([h, s, col, bg], i) => {
    const yy = 1210 + i * 142;
    rr(108, yy, 864, 116, 20); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '900 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText('✓  '+h, 146, yy+48);
    ctx.font = '700 23px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 146, yy+86);
  });
}

/* ─── SCENE 5: SOLUTION 4 — ADJUSTABLE SHADING + SHRUBS & GROUNDCOVER ─── */
function drawSol4AdjustableAndShrubs(t, lt) {
  const grow = ease(lt / 0.9);
  const tilt = Math.sin(t * 2.1) * 0.35 - 0.15;
  shadowCard(64, 286, 952, 740, 28, BLUE, 3.5);
  ctx.save(); rr(90, 312, 900, 515, 18); ctx.clip();
  const skyG = ctx.createLinearGradient(0, 312, 0, 750);
  skyG.addColorStop(0,'#ECFEFF'); skyG.addColorStop(1,'#CCFBF1');
  ctx.fillStyle = skyG; ctx.fillRect(90, 312, 900, 515);

  // Dark rich moist humus soil + groundcover mat
  ctx.fillStyle = '#16A34A'; ctx.fillRect(90, 740, 900, 20);
  ctx.fillStyle = '#5D4037'; ctx.fillRect(90, 760, 900, 67);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(90,740); ctx.lineTo(990,740); ctx.stroke();

  // House cool & comfortable
  drawHouseSection(588, 438, 356, 302, { heat: 0, cool: 0.78, t, showCompass: true });

  // Adjustable pivoting louvers mounted right outside West facade!
  for (let i=0; i<4; i++) {
    const ly = 536 + i*38;
    ctx.save(); ctx.translate(560, ly); ctx.rotate(tilt);
    ctx.fillStyle = BLUE; ctx.fillRect(-20, -5, 40, 10);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-20, -5, 40, 10);
    ctx.restore();
  }
  // Retractable canopy awning above ground-floor glazing
  ctx.strokeStyle = INDIGO; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(582, 510); ctx.lineTo(486, 540); ctx.stroke();
  drawSolarRay(160, 424, 520, 528, t, 0.1, GOLD, 5);

  // Layer 1 tree + Layer 2 multi-layered shrubs & groundcover
  drawDeciduousTree(268, 740, 0.96, t, 0.2, false);
  [[146,38,0.1],[218,32,0.9],[336,46,1.7],[424,38,0.4],[502,34,1.3],[558,24,2.2]]
    .forEach(([sx,sr,ph]) => drawShrubCluster(sx, 740, sr, grow, t, ph));

  // Evapotranspiration mist + damped longwave ground heat
  drawMistParticles(135, 555, 706, t, 0.95 * grow);
  drawWavyHeat(190, 738, 106, t, 0.3, ORANGE, 0.65, true);
  drawWavyHeat(395, 738, 106, t, 1.6, ORANGE, 0.65, true);
  drawWavyHeat(508, 738, 96,  t, 2.8, ORANGE, 0.55, true);

  rr(122, 336, 570, 44, 22); ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
  ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 20px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = BLUE; ctx.textAlign = 'center';
  ctx.fillText('✓ LAM XOAY LINH HOẠT + TẦNG BỤI PHỦ GỐC', 407, 365);
  ctx.restore();

  // Soil moisture indicator bar
  rr(92, 856, 896, 134, 20); ctx.fillStyle = '#F0FDFA'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.textAlign = 'left';
  ctx.fillText('ĐỘ ẨM ĐẤT ĐƯỢC KHÓA GIỮ', 124, 902);
  ctx.textAlign = 'right'; ctx.fillText(Math.round(lerp(30, 88, grow)) + '% (+2× bền)', 956, 902);
  rr(124, 922, 832, 42, 21); ctx.fillStyle = '#CCFBF1'; ctx.fill();
  rr(124, 922, 832 * lerp(0.30, 0.88, grow), 42, 21); ctx.fillStyle = TEAL; ctx.fill();

  shadowCard(64, 1068, 952, 610, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = BLUE; ctx.textAlign = 'center';
  ctx.fillText('KẾT HỢP LINH HOẠT & 3 TẦNG XANH', 540, 1138);
  const layers = [
    ['Che nắng linh hoạt', 'Rèm / lam xoay theo góc mặt trời', BLUE, '#E0F2FE'],
    ['Tầng bụi trung bình', 'Hấp thụ nhiệt phản xạ mặt sân', TEAL, '#F0FDFA'],
    ['Phủ gốc & mùn ẩm', 'Bốc hơi dịu mát, khóa ẩm đất', GREEN, '#F0FDF4']
  ];
  layers.forEach(([h, s, col, bg], i) => {
    const yy = 1190 + i * 148;
    rr(108, yy, 864, 122, 20); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(108, yy, 14, 122);
    ctx.textAlign = 'left'; ctx.font = '900 29px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(h, 148, yy+50);
    ctx.font = '700 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 148, yy+90);
  });
}

/* ─── SCENE 6: COMPARE (Bước 3: Mát hơn 3–5°C) ─── */
function drawCompare(t, lt) {
  const e = easeIO(lt / 1.4);
  const tempVal = lerp(43.0, 38.0, e);
  const tempStr = tempVal.toFixed(1).replace('.', ',');
  shadowCard(64, 286, 952, 740, 28, GREEN, 3.5);
  rr(98, 326, 422, 412, 22); ctx.fillStyle = '#FEF2F2'; ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = RED; ctx.textAlign = 'center';
  ctx.fillText('✗ TRƯỚC: CHỈ CỎ', 309, 376);
  drawHouseSection(190, 420, 240, 225, { heat: 0.9, cool: 0, t, showCompass: false });
  drawSun(138, 466, 24, t, 0.35);
  drawSolarRay(162, 480, 188, 520, t, 0.2, RED, 5);
  ctx.font = '900 42px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = RED; ctx.fillText('43,0°C', 309, 706);

  rr(560, 326, 422, 412, 22); ctx.fillStyle = '#F0FDF4'; ctx.fill(); ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
  ctx.fillText('✓ SAU: ĐỦ 4 GIẢI PHÁP', 771, 376);
  drawHouseSection(696, 420, 240, 225, { heat: 0, cool: 0.85, t, showCompass: false });
  drawDeciduousTree(630, 645, 0.72, t, 0.2, false);
  drawShrubCluster(668, 645, 22, 1, t, 1.0);
  drawArrow(592, 540, 690, 528, BLUE, 5, 12);
  ctx.font = '900 42px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.fillText('38,0°C', 771, 706);

  rr(98, 774, 884, 214, 22); ctx.fillStyle = '#F8FAFC'; ctx.fill(); ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.fillText('NHIỆT ĐỘ BỀ MẶT TƯỜNG TÂY', 132, 826);
  ctx.textAlign = 'right'; ctx.fillStyle = e > 0.35 ? GREEN : RED;
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillText(tempStr + '°C', 946, 830);
  const ratio = lerp(0.94, 0.48, e);
  rr(132, 860, 814, 54, 27); ctx.fillStyle = '#E2E8F0'; ctx.fill();
  rr(132, 860, 814 * ratio, 54, 27); ctx.fillStyle = e > 0.4 ? GREEN : ORANGE; ctx.fill();
  ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  ctx.fillText('HẠ −3 ĐẾN −5°C TỰ NHIÊN', 132 + 407 * ratio, 895);
  ctx.font = '700 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Phòng thoáng mát hơn hẳn vào buổi chiều nắng gắt', 540, 958);

  shadowCard(64, 1068, 952, 610, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
  ctx.fillText('HIỆU QUẢ CHO GIA ĐÌNH', 540, 1138);
  const metrics = [
    ['−3 đến −5°C', 'Tường Tây mát hơn buổi chiều', GREEN, '#F0FDF4'],
    ['−15–25%', 'Giảm tải điều hòa mùa nắng', BLUE, '#E0F2FE'],
    ['+ Vi khí hậu', 'Gió mát, lọc bụi, giữ ẩm sạch', TEAL, '#F0FDFA']
  ];
  metrics.forEach(([v, desc, col, bg], i) => {
    const yy = 1190 + i * 148;
    rr(108, yy, 864, 122, 20); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(v, 148, yy+72);
    ctx.font = '800 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText(desc, 430, yy+70);
  });
}

/* ─── SCENE 7: CTA & END CARD ─── */
function drawCta(t) {
  const pulse = 1 + 0.04 * Math.sin(t * 7.5);
  shadowCard(64, 296, 952, 650, 28, TEAL, 3.5);
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('TÓM TẮT 4 GIẢI PHÁP CHE NẮNG', 540, 382);
  const chips = [
    ['1. Tán cao', OLIVE, '#F0FDF4'],
    ['2. Lam ngang', AMBER, '#FFFBEB'],
    ['3. Lam đứng', TEAL, '#ECFEFF'],
    ['4. Linh hoạt', BLUE, '#E0F2FE']
  ];
  chips.forEach(([lbl, col, bg], i) => {
    const cx = 100 + i * 222;
    rr(cx, 444, 208, 178, 22); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.textAlign = 'center';
    ctx.fillText(lbl, cx + 104, 542);
  });
  rr(100, 682, 880, 204, 22); ctx.fillStyle = '#E0F2FE'; ctx.fill(); ctx.strokeStyle = BLUE; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = BLUE;
  ctx.fillText('Bạn đang trồng loại cây nào', 540, 756);
  ctx.fillText('che nắng trước nhà?', 540, 804);
  ctx.font = '800 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Bình luận chia sẻ cùng Design Hub nhé 👇', 540, 856);

  shadowCard(64, 1024, 952, 620, 28, TEAL, 4.5);
  rr(132, 1094, 104, 104, 22); ctx.fillStyle = '#C8191E'; ctx.fill();
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.fillText('APC', 184, 1160);
  ctx.textAlign = 'left'; ctx.font = '900 50px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText('Design Hub', 266, 1144);
  ctx.font = '800 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.fillText('@apcdesignhub · 81 công cụ miễn phí', 266, 1188);
  ctx.textAlign = 'center'; ctx.font = '800 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Kiến trúc nhiệt đới & làm mát tự nhiên', 540, 1280);
  ctx.save(); ctx.translate(540, 1392); ctx.scale(pulse, pulse);
  rr(-305, -52, 610, 104, 52); ctx.fillStyle = '#C8191E'; ctx.fill();
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('＋  FOLLOW DESIGN HUB  🔔', 0, 14);
  ctx.restore();
  rr(148, 1502, 784, 88, 18); ctx.fillStyle = '#F0FDFA'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '800 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.fillText('hub.apcproject.com/plants/', 540, 1556);
}

window.__renderFrame = function(t) {
  let bi = timeline.length - 1;
  for (let i=0; i<timeline.length; i++) {
    if (t >= timeline[i].start && t < timeline[i].end) { bi = i; break; }
  }
  const b = timeline[bi];
  const lt = Math.max(0, t - b.start);
  const cap = (b.subtitles && b.subtitles[0] && b.subtitles[0].caption) || '';

  if (b.id === 'hook') {
    drawChrome(t, '01 · TƯỜNG TÂY NÓNG RÁT', RED, 'TRỒNG CỎ THẤP TRƯỚC SÂN', 'VẪN NÓNG RÁT TƯỜNG TÂY?');
    drawHook(t, lt); drawCaption(cap, RED);
  } else if (b.id === 'sol1') {
    drawChrome(t, 'GIẢI PHÁP 1 · CÂY TÁN RỘNG', OLIVE, 'CÂY RỤNG LÁ TÁN CAO', 'HÈ CHE MÁT · ĐÔNG ĐÓN NẮNG');
    drawSol1Deciduous(t, lt); drawCaption(cap, OLIVE);
  } else if (b.id === 'sol2') {
    drawChrome(t, 'GIẢI PHÁP 2 · LAM NGANG', AMBER, 'LAM NGANG / BRISE-SOLEIL', 'CẮT NẮNG CAO, LẤY SÁNG DỊU');
    drawSol2Horizontal(t, lt); drawCaption(cap, AMBER);
  } else if (b.id === 'sol3') {
    drawChrome(t, 'GIẢI PHÁP 3 · LAM ĐỨNG', TEAL, 'LAM ĐỨNG CHẮN NẮNG TÂY', 'CẮT TIA XIÊN, GIỮ TẦM NHÌN');
    drawSol3Vertical(t, lt); drawCaption(cap, TEAL);
  } else if (b.id === 'sol4') {
    drawChrome(t, 'GIẢI PHÁP 4 · LINH HOẠT + BỤI', BLUE, 'CHE LINH HOẠT & TẦNG BỤI', 'KHÓA ẨM, CẮT NHIỆT MẶT SÂN');
    drawSol4AdjustableAndShrubs(t, lt); drawCaption(cap, BLUE);
  } else if (b.id === 'compare') {
    drawChrome(t, 'BƯỚC 3 · MÁT HƠN 3–5°C', GREEN, 'MÁT TƯỜNG TÂY 3–5°C', 'GIẢM TẢI ĐIỀU HÒA TỰ NHIÊN');
    drawCompare(t, lt); drawCaption(cap, GREEN);
  } else {
    drawChrome(t, 'DESIGN HUB · CẢNH QUAN MÁT', TEAL, 'BẠN ĐANG TRỒNG CÂY NÀO', 'CHE NẮNG TRƯỚC NHÀ?');
    drawCta(t); drawCaption(cap, TEAL);
  }
  return c.toDataURL('image/jpeg', 0.90);
};
</script></body></html>`;
}

async function main() {
  const meta = JSON.parse(fs.readFileSync(SRC_JSON, 'utf8'));
  const duration = meta.duration || 40.0;
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-plants5-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10070 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-plants5-chrome-${process.pid}-${Date.now()}`);

  fs.writeFileSync(stagePath, buildHtml(meta), 'utf8');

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

    // Save 7 QA keyframes (midpoint of every beat!)
    const qaDir = path.join(OUT_DIR, 'plants-v5-qa');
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
    console.log(`[plants-v5] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s VieNeu audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[plants-v5 ERROR]', e); process.exit(1); });
