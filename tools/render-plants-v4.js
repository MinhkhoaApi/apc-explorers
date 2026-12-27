#!/usr/bin/env node
/* APC Design Hub: Solar-Radiation & Shading Explainer — plants-v4-vi.mp4 (9:16, vi, 30fps).
   Upgrades plants-v2-vi.mp4 into a vibrant, professional, multi-layered Vietnamese solar-radiation
   & shading explainer animation locked to exact original voiceover timestamps (26.3s verbatim audio):
   - [00:00–00:08] West-facing house yard, low turf failing to block low afternoon sun rays,
                   shortwave radiation arrows, glowing heat-flux absorption & red thermal warnings.
   - [00:08–00:14] "Bước 1: Cây tán cao & rộng" — deciduous tree row, dynamic afternoon shade wedge,
                   plus crisp inset comparisons: Deciduous Canopy (65°/30°), Horizontal Louvers,
                   Vertical Fins & Adjustable Shading.
   - [00:14–00:20] "Bước 2: Tầng bụi & phủ gốc" — multi-layered shrubs, groundcover, evapotranspiration
                   mist, soil moisture lock & cutting longwave ground-reflected heat.
   - [00:20–00:24] "Bước 3: Mát hơn 3–5°C" — wall-surface temperature gauge dropping 3–5°C,
                   BEFORE vs AFTER facade & cooler indoor comfort cues.
   - [00:24–00:26.3] Clean Vietnamese question + compact "Follow Design Hub" end card in safe margins.
   Outputs strictly to tools/pilot-sections/plants-v4-vi.mp4 (preserves v2 & v3 untouched). */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'plants-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'plants-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'plants-v4-vi.mp4');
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
const DURATION = meta.duration || 26.3;
const timeline = meta.timeline || [];
const c = document.getElementById('c');
const ctx = c.getContext('2d');

/* Vibrant Architectural Palette */
const BG      = '#FBF8F1';
const CARD    = '#FFFFFF';
const INK     = '#0F172A';
const SLATE   = '#475569';
const MUTED   = '#94A3B8';
const GRID    = 'rgba(15,23,42,0.04)';
const RED     = '#DC2626';
const RED_DK  = '#991B1B';
const ORANGE  = '#EA580C';
const AMBER   = '#D97706';
const GOLD    = '#F59E0B';
const SUN     = '#FACC15';
const GREEN   = '#16A34A';
const FOREST  = '#15803D';
const OLIVE   = '#4D7C0F';
const LIME    = '#84CC16';
const TEAL    = '#0F766E';
const CYAN    = '#06B6D4';
const BLUE    = '#0284C7';
const SKY_COOL= '#E0F2FE';

const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
const ease  = t => { const x = clamp(t); return 1 - Math.pow(1 - x, 3); };
const easeIO= t => { const x = clamp(t); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2,3)/2; };
const lerp  = (a,b,t) => a + (b - a) * clamp(t);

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
  rr(x,y,w,h,r);
  ctx.fillStyle = fillCol;
  ctx.fill();
  ctx.restore();
  rr(x,y,w,h,r);
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawArrow(x1,y1,x2,y2,col,w=6,hl=16) {
  const a = Math.atan2(y2-y1, x2-x1);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2 - hl*Math.cos(a-0.44), y2 - hl*Math.sin(a-0.44));
  ctx.lineTo(x2 - hl*Math.cos(a+0.44), y2 - hl*Math.sin(a+0.44));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* Traveling shortwave solar ray with crisp moving photon pulse */
function drawSolarRay(x1,y1,x2,y2,t,phase,col=ORANGE,w=6,dashed=false) {
  ctx.save();
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([12,10]);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.setLineDash([]);
  // Arrowhead
  const a = Math.atan2(y2-y1, x2-x1), hl = 15;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2 - hl*Math.cos(a-0.45), y2 - hl*Math.sin(a-0.45));
  ctx.lineTo(x2 - hl*Math.cos(a+0.45), y2 - hl*Math.sin(a+0.45));
  ctx.closePath(); ctx.fill();
  // Traveling glowing photon bead
  const u = (t * 0.95 + phase) % 1;
  const px = lerp(x1, x2, u), py = lerp(y1, y2, u);
  const gr = ctx.createRadialGradient(px,py,2,px,py,16);
  gr.addColorStop(0,'#FFFFFF');
  gr.addColorStop(0.45, SUN);
  gr.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle = gr;
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(px,py,16,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

/* Longwave wavy thermal arrow rising from hot ground */
function drawWavyHeat(x, yBot, h, t, phase, col=RED, alpha=1, blocked=false) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = col;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const topY = blocked ? yBot - h*0.42 : yBot - h;
  const steps = 18;
  let lastX = x, lastY = topY;
  for (let i=0; i<=steps; i++) {
    const u = i / steps;
    const yy = lerp(yBot, topY, u);
    const xx = x + Math.sin(u*8.5 - t*5.2 + phase) * 7.5;
    if (i===0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    lastX = xx; lastY = yy;
  }
  ctx.stroke();
  if (!blocked) {
    drawArrow(lastX, lastY+6, lastX, lastY-12, col, 4.5, 11);
  } else {
    // Little horizontal bar showing heat wave is damped/blocked
    ctx.strokeStyle = TEAL; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(lastX-14, lastY-4); ctx.lineTo(lastX+14, lastY-4); ctx.stroke();
  }
  ctx.restore();
}

/* Sun graphic with subtle rotating rays */
function drawSun(cx,cy,r,t,glowAlpha=0.35) {
  ctx.save();
  const g = ctx.createRadialGradient(cx,cy,r*0.4,cx,cy,r*2.4);
  g.addColorStop(0,'rgba(250,204,21,'+glowAlpha+')');
  g.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx,cy,r*2.4,0,Math.PI*2); ctx.fill();
  ctx.translate(cx,cy);
  ctx.rotate(t * 0.28);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i=0; i<12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a)*(r+7), Math.sin(a)*(r+7));
    ctx.lineTo(Math.cos(a)*(r+22), Math.sin(a)*(r+22));
    ctx.stroke();
  }
  const sg = ctx.createRadialGradient(-r*0.2,-r*0.2,2,0,0,r);
  sg.addColorStop(0,'#FEF08A');
  sg.addColorStop(1, GOLD);
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

/* Modern Vietnamese tropical-contemporary house cross-section facing WEST (left side) */
function drawHouseSection(x, y, w, h, opts={}) {
  const { heat=0, cool=0, t=0, showCompass=true } = opts;
  ctx.save();

  // Foundation slab
  ctx.fillStyle = '#64748B';
  ctx.fillRect(x-18, y+h, w+36, 22);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.strokeRect(x-18, y+h, w+36, 22);

  // Exterior main box (interior background blends from warm to cool)
  const intR = Math.round(lerp(255, 224, cool) * (1-heat*0.02));
  const intG = Math.round(lerp(248, 247, cool) - heat*24);
  const intB = Math.round(lerp(236, 250, cool) - heat*38);
  ctx.fillStyle = 'rgb('+intR+','+intG+','+intB+')';
  ctx.fillRect(x, y+68, w, h-68);

  // Subtle floor divider line (2-storey feel)
  const midY = y + 68 + (h-68)*0.52;
  ctx.strokeStyle = 'rgba(15,23,42,0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x+14, midY); ctx.lineTo(x+w-14, midY); ctx.stroke();

  // Interior subtle room comfort lines (window frame, sofa/desk silhouettes in pure flat vector)
  ctx.fillStyle = 'rgba(100,116,139,0.12)';
  ctx.fillRect(x+w*0.28, y+h-56, w*0.32, 34); // sofa
  ctx.fillRect(x+w*0.28, y+h-66, w*0.1, 44);
  ctx.fillRect(x+w*0.66, y+h-46, w*0.2, 8);   // table top
  ctx.fillRect(x+w*0.74, y+h-38, 6, 38);

  // Glowing interior cooling cues when cool > 0.1
  if (cool > 0.08) {
    ctx.save();
    ctx.globalAlpha = cool * 0.72;
    ctx.strokeStyle = BLUE; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i=0; i<2; i++) {
      const yy = i === 0 ? lerp(y+68, midY, 0.52) : lerp(midY, y+h, 0.46);
      const off = Math.sin(t*3 + i)*5;
      ctx.beginPath();
      ctx.moveTo(x+w*0.1, yy);
      ctx.quadraticCurveTo(x+w*0.44, yy-12+off, x+w*0.76, yy+5-off);
      ctx.stroke();
      drawArrow(x+w*0.72, yy+4-off, x+w*0.81, yy+5-off, BLUE, 3.5, 10);
    }
    ctx.restore();
  }

  // Heat-flux absorption glow inside West Wall & Glass
  if (heat > 0.05) {
    const pulse = 0.75 + 0.25*Math.sin(t*6.5);
    const hg = ctx.createLinearGradient(x, 0, x+w*0.58, 0);
    hg.addColorStop(0, 'rgba(220,38,38,'+(0.58*heat*pulse)+')');
    hg.addColorStop(0.45, 'rgba(234,88,12,'+(0.28*heat*pulse)+')');
    hg.addColorStop(1, 'rgba(234,88,12,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(x, y+68, w*0.58, h-68);
  }

  // Structural outline
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
  ctx.strokeRect(x, y+68, w, h-68);

  // West facade wall thickness strip (left edge)
  ctx.fillStyle = heat > 0.2 ? '#EF4444' : (cool > 0.2 ? '#0F766E' : '#94A3B8');
  ctx.fillRect(x-7, y+68, 16, h-68);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.strokeRect(x-7, y+68, 16, h-68);

  // West glass windows (upper + lower)
  const glassCol = heat > 0.2 ? '#FDBA74' : '#BAE6FD';
  [y+108, midY+26].forEach(wy => {
    const wh = 76;
    ctx.fillStyle = glassCol;
    ctx.fillRect(x-8, wy, 18, wh);
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(x-8, wy, 18, wh);
    if (heat > 0.2) {
      ctx.fillStyle = 'rgba(220,38,38,'+(0.38*heat)+')';
      ctx.fillRect(x-8, wy, 18, wh);
    }
  });

  // Small interior east accent window
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(x+w-56, y+112, 34, 62);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.strokeRect(x+w-56, y+112, 34, 62);

  // Modern pitched terracotta/warm roof with eaves overhang
  const roofG = ctx.createLinearGradient(0, y, 0, y+68);
  roofG.addColorStop(0,'#D97757');
  roofG.addColorStop(1,'#A45A3D');
  ctx.fillStyle = roofG;
  ctx.beginPath();
  ctx.moveTo(x-34, y+70);
  ctx.lineTo(x+w/2, y);
  ctx.lineTo(x+w+28, y+70);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
  ctx.stroke();

  if (showCompass) {
    rr(x-52, y+h+32, 168, 34, 17);
    ctx.fillStyle = heat > 0.2 ? '#FEF2F2' : '#F0FDF4';
    ctx.fill();
    ctx.strokeStyle = heat > 0.2 ? RED : GREEN;
    ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '900 17px "Segoe UI",Arial,sans-serif';
    ctx.fillStyle = heat > 0.2 ? RED : GREEN;
    ctx.textAlign = 'center';
    ctx.fillText('← HƯỚNG TÂY', x+32, y+h+55);
  }
  ctx.restore();
}

/* Vibrant multi-layered deciduous shade tree */
function drawDeciduousTree(cx, baseY, scale, t, phase=0) {
  if (scale <= 0.02) return;
  const sw = Math.sin(t*1.55 + phase) * 3.8;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  // Subtle root flare in soil
  ctx.strokeStyle = '#5C3A21'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6,2); ctx.lineTo(-22,16); ctx.moveTo(6,2); ctx.lineTo(24,18); ctx.stroke();
  // Trunk & branching structure
  ctx.strokeStyle = '#6B4226'; ctx.lineWidth = 19; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0,2); ctx.quadraticCurveTo(-4,-80,0,-168); ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-2,-110); ctx.lineTo(-48,-168);
  ctx.moveTo(2,-118);  ctx.lineTo(50,-174);
  ctx.moveTo(0,-142);  ctx.lineTo(-10,-196);
  ctx.stroke();
  // Rich layered watercolor-botanical puffs
  const puffs = [
    [-58,-192,48,'#3F6212'],
    [ 58,-188,50,'#3F6212'],
    [  0,-212,68,'#4D7C0F'],
    [-34,-242,46,'#65A30D'],
    [ 34,-238,48,'#65A30D'],
    [  0,-260,38,'#84CC16']
  ];
  puffs.forEach(([px,py,pr,col]) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px+sw, py, pr, 0, Math.PI*2); ctx.fill();
  });
  // Crisp architectural rim outline on top canopy silhouette
  ctx.strokeStyle = 'rgba(20,83,45,0.45)'; ctx.lineWidth = 3;
  puffs.slice(0,5).forEach(([px,py,pr]) => {
    ctx.beginPath(); ctx.arc(px+sw, py, pr, 0, Math.PI*2); ctx.stroke();
  });
  ctx.restore();
}

/* Dense shrub + groundcover cluster */
function drawShrubCluster(cx, baseY, r, scale, t, phase=0) {
  if (scale <= 0.02) return;
  const sw = Math.sin(t*2.1 + phase) * 2.2;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#15803D';
  ctx.beginPath(); ctx.arc(-r*0.55+sw, -r*0.48, r*0.72, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(r*0.52+sw, -r*0.45, r*0.66, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#16A34A';
  ctx.beginPath(); ctx.arc(sw, -r*0.68, r*0.92, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath(); ctx.arc(-r*0.24+sw, -r*0.92, r*0.46, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(r*0.3+sw, -r*0.84, r*0.38, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,83,45,0.35)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(sw, -r*0.68, r*0.92, 0, Math.PI*2); ctx.stroke();
  ctx.restore();
}

/* Soft evapotranspiration mist droplets lifting gently from shrubs/groundcover */
function drawMistParticles(xStart, xEnd, yBase, t, alpha=1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i=0; i<16; i++) {
    const u = (t*0.34 + i*0.0625) % 1;
    const xx = lerp(xStart, xEnd, (i*0.618)%1) + Math.sin(u*6 + i)*10;
    const yy = yBase - u * 135;
    const r = lerp(12, 3, u);
    const a = Math.sin(u * Math.PI) * 0.55;
    const g = ctx.createRadialGradient(xx,yy,1,xx,yy,r*2);
    g.addColorStop(0,'rgba(165,243,252,'+a+')');
    g.addColorStop(1,'rgba(6,182,212,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(xx,yy,r*2,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

/* Top header & progress chrome (strict safe margins) */
function drawChrome(t, phaseId, pillText, pillCol, h1, h2) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, 1080, 1920);
  // Subtle blueprint grid
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  for (let x=0; x<1080; x+=48) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,1920); ctx.stroke(); }
  for (let y=0; y<1920; y+=48) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(1080,y); ctx.stroke(); }

  // Progress bar across very top
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 0, 1080, 12);
  ctx.fillStyle = pillCol;
  ctx.fillRect(0, 0, 1080 * clamp(t / DURATION), 12);

  // Pill badge + brand mark
  ctx.save();
  rr(64, 54, 480, 50, 25);
  ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.strokeStyle = pillCol; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = pillCol;
  ctx.beginPath(); ctx.arc(96, 79, 9, 0, Math.PI*2); ctx.fill();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = pillCol; ctx.textAlign = 'left';
  ctx.fillText(pillText, 118, 87);
  ctx.textAlign = 'right';
  ctx.font = '800 20px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText('APC · SOLAR SHADING', 1016, 86);
  ctx.restore();

  // Headline (short, punchy, max 6-8 words/line)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 50px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(h1, 540, 178);
  ctx.fillStyle = pillCol;
  ctx.fillText(h2, 540, 240);
  ctx.restore();
}

/* Short bottom lower-third caption (strictly max 6-8 words/line, synced to verbatim audio) */
function drawCaption(text, accent=INK) {
  if (!text) return;
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.18)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(88, 1732, 904, 86, 43);
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.fill();
  ctx.restore();
  rr(88, 1732, 904, 86, 43);
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(text, 540, 1787);
}

/* ───────────────────────── SCENE 1: [00:00–00:08] ───────────────────────── */
function drawSceneHotWest(t) {
  const isMistake = t >= 4.24;
  const e = ease(t / 0.9);
  const heatPulse = lerp(0.55, 1.0, ease((t - 0.8) / 2.2));

  // Hero visual stage
  shadowCard(64, 286, 952, 740, 28, isMistake ? RED : ORANGE, 3.5);
  // Warm afternoon sky gradient
  const skyG = ctx.createLinearGradient(0, 314, 0, 790);
  skyG.addColorStop(0, '#FEF3C7');
  skyG.addColorStop(0.55, '#FFEDD5');
  skyG.addColorStop(1, '#FED7AA');
  ctx.save();
  rr(90, 312, 900, 515, 18); ctx.clip();
  ctx.fillStyle = skyG; ctx.fillRect(90, 312, 900, 515);

  // Low afternoon west sun (descending slightly over 0..8s)
  const sunY = lerp(455, 515, ease(t / 8));
  drawSun(175, sunY, 40, t, 0.48);

  // Low-angle solar guide label
  ctx.font = '900 20px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = RED_DK; ctx.textAlign = 'left';
  ctx.fillText('NẮNG CHIỀU GÓC THẤP (~20–30°)', 116, 354);

  // Ground layer: thin low grass turf + warm dry soil
  ctx.fillStyle = '#A3E635'; ctx.fillRect(90, 748, 900, 22);
  ctx.fillStyle = '#C29A6B'; ctx.fillRect(90, 770, 900, 57);
  // Tiny decorative grass blades (explicitly too low!)
  ctx.strokeStyle = '#65A30D'; ctx.lineWidth = 3;
  for (let gx=120; gx<560; gx+=26) {
    ctx.beginPath(); ctx.moveTo(gx,748); ctx.lineTo(gx-5,736); ctx.moveTo(gx+6,748); ctx.lineTo(gx+10,738); ctx.stroke();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(90,748); ctx.lineTo(990,748); ctx.stroke();

  // West-facing house on right absorbing intense heat
  drawHouseSection(588, 438, 356, 310, { heat: heatPulse, cool: 0, t, showCompass: true });

  // 3 cleanly spaced non-overlapping shortwave radiation arrows
  const rays = [
    [225, sunY-16, 578, 535, 0.00],
    [225, sunY+12, 578, 608, 0.33],
    [225, sunY+36, 578, 682, 0.66]
  ];
  rays.forEach(([x1,y1,x2,y2,ph], idx) => {
    drawSolarRay(x1,y1,x2,y2,t,ph, idx===1 ? RED : ORANGE, 7);
  });

  // Ground-reflected longwave heat arrows bouncing off low grass turf (spaced clear of badge)
  if (t > 1.2) {
    const ba = ease((t - 1.2) / 1.0);
    drawWavyHeat(396, 744, 108, t, 0.2, RED, ba * 0.9);
    drawWavyHeat(466, 744, 108, t, 1.5, ORANGE, ba * 0.9);
    drawWavyHeat(534, 744, 96,  t, 2.7, RED, ba * 0.85);
  }

  // Pulsing red thermal-warning badge directly at west glass
  const wp = 1 + 0.06 * Math.sin(t * 7.5);
  ctx.save();
  ctx.translate(588, 598); ctx.scale(wp, wp);
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.arc(0,0,38,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.stroke();
  ctx.font = '900 22px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  ctx.fillText('44°C', 0, 8);
  ctx.restore();

  // Turf warning tag (short, positioned clear of arrows!)
  rr(112, 668, 250, 42, 21);
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 19px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = RED; ctx.textAlign = 'center';
  ctx.fillText('✗ Cỏ thấp không che', 237, 696);
  ctx.restore();

  // Bottom bar inside hero card
  rr(92, 856, 896, 134, 20);
  ctx.fillStyle = '#FEF2F2'; ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 30px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = RED; ctx.textAlign = 'center';
  ctx.fillText(isMistake ? '✗ NẮNG XIÊN ĐÁNH THẲNG TƯỜNG & KÍNH' : '⚠ MẶT ĐỨNG TÂY TÍCH NHIỆT SUỐT CHIỀU', 540, 912);
  ctx.font = '700 24px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = SLATE;
  ctx.fillText('Tia bức xạ ngắn xuyên kính → phòng oi nóng 42–45°C', 540, 958);

  // Lower summary panel — crisp 3 rows, short phrases (no text walls!)
  shadowCard(64, 1068, 952, 610, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('VÌ SAO SÂN XANH VẪN NÓNG?', 540, 1138);

  const cards = [
    ['✗  Chỉ trồng cỏ thấp', 'Nắng góc thấp lướt thẳng vào tường', RED, '#FEF2F2'],
    ['✗  Sân hắt nhiệt sóng dài', 'Mặt đất nóng phản xạ ngược lên kính', ORANGE, '#FFF7ED'],
    ['✓  Cần giải pháp 3 tầng', 'Cây cao + tầng bụi + phủ gốc giữ ẩm', GREEN, '#F0FDF4']
  ];
  cards.forEach(([title, sub, col, bg], i) => {
    const yy = 1190 + i * 148;
    const appear = ease((t - i*0.25) / 0.55);
    ctx.save(); ctx.globalAlpha = appear;
    rr(108, yy, 864, 122, 20);
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(108, yy, 14, 122);
    ctx.textAlign = 'left';
    ctx.font = '900 29px "Segoe UI",Arial,sans-serif';
    ctx.fillStyle = col; ctx.fillText(title, 148, yy + 50);
    ctx.font = '700 24px "Segoe UI",Arial,sans-serif';
    ctx.fillStyle = SLATE; ctx.fillText(sub, 148, yy + 90);
    ctx.restore();
  });
}

/* ───────────────────── MINI SEASONAL INSET DIAGRAMS (image_cdd85b style) ───────────────────── */
function drawInsetDeciduous(x, y, w, h, t) {
  rr(x,y,w,h,16); ctx.fillStyle = '#F0FDF4'; ctx.fill(); ctx.strokeStyle = OLIVE; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 18px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = OLIVE; ctx.textAlign = 'center';
  ctx.fillText('CÂY RỤNG LÁ', x+w/2, y+30);
  // Mini ground + wall
  const gy = y+h-44;
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x+22,gy); ctx.lineTo(x+w-22,gy); ctx.stroke();
  ctx.fillStyle = '#CBD5E1'; ctx.fillRect(x+w-68, gy-76, 44, 76); ctx.strokeRect(x+w-68, gy-76, 44, 76);
  // Mini canopy
  ctx.fillStyle = '#65A30D';
  ctx.beginPath(); ctx.arc(x+84, gy-66, 30, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#6B4226'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x+84, gy); ctx.lineTo(x+84, gy-44); ctx.stroke();
  // Summer high ray (65°) stopped by canopy
  drawArrow(x+38, y+52, x+70, y+90, RED, 3, 8);
  // Winter low ray (30°) passing softly
  drawArrow(x+24, y+110, x+w-70, gy-22, GOLD, 2.5, 7);
  ctx.font = '800 14px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = RED; ctx.textAlign = 'left'; ctx.fillText('Hè 65°: che', x+16, y+h-16);
  ctx.fillStyle = AMBER; ctx.textAlign = 'right'; ctx.fillText('Đông 30°', x+w-16, y+h-16);
}

function drawInsetLouvers(x, y, w, h) {
  rr(x,y,w,h,16); ctx.fillStyle = '#FFFBEB'; ctx.fill(); ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 18px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = AMBER; ctx.textAlign = 'center';
  ctx.fillText('LAM NGANG', x+w/2, y+30);
  const gy = y+h-44, wx = x+w-72;
  // Wall & glass
  ctx.fillStyle = '#CBD5E1'; ctx.fillRect(wx, gy-88, 38, 88); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(wx, gy-88, 38, 88);
  ctx.fillStyle = '#BAE6FD'; ctx.fillRect(wx-4, gy-68, 10, 44);
  // Horizontal louver fins projecting outward
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  for (let i=0; i<3; i++) {
    const ly = gy-74 + i*14;
    ctx.beginPath(); ctx.moveTo(wx-44, ly+4); ctx.lineTo(wx, ly); ctx.stroke();
  }
  // Summer steep ray blocked
  drawArrow(wx-82, y+48, wx-30, y+98, RED, 3, 8);
  // Winter low ray entering softly
  drawArrow(wx-88, gy-10, wx-8, gy-34, GOLD, 2.5, 7);
  ctx.font = '800 14px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = SLATE; ctx.textAlign = 'center'; ctx.fillText('Chặn nắng cao', x+w/2, y+h-16);
}

function drawInsetVerticalAdjustable(x, y, w, h, t) {
  rr(x,y,w,h,16); ctx.fillStyle = '#ECFEFF'; ctx.fill(); ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 18px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.textAlign = 'center';
  ctx.fillText('LAM ĐỨNG / XOAY', x+w/2, y+30);
  const cy = y+h-92;
  // Plan view wall line + oscillating adjustable fins
  ctx.fillStyle = '#CBD5E1'; ctx.fillRect(x+w-52, cy-34, 24, 96); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x+w-52, cy-34, 24, 96);
  const ang = Math.sin(t*2.4)*0.32 - 0.35;
  for (let i=0; i<4; i++) {
    const fx = x+w-78, fy = cy-18 + i*22;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(ang);
    ctx.strokeStyle = TEAL; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16,0); ctx.lineTo(16,0); ctx.stroke();
    ctx.restore();
  }
  // Low west oblique rays deflected
  drawArrow(x+28, cy-26, x+w-92, cy+8, ORANGE, 3, 8);
  drawArrow(x+28, cy+6,  x+w-92, cy+40, ORANGE, 3, 8);
  ctx.font = '800 14px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = TEAL; ctx.textAlign = 'center'; ctx.fillText('Chỉnh theo góc Tây', x+w/2, y+h-16);
}

/* ───────────────────────── SCENE 2: [00:08–00:14] ───────────────────────── */
function drawSceneStep1Canopy(t) {
  const lt = clamp(t - 8.0, 0, 6.0);
  const grow = ease(lt / 1.15);

  shadowCard(64, 286, 952, 740, 28, OLIVE, 3.5);
  ctx.save();
  rr(90, 312, 900, 515, 18); ctx.clip();
  const skyG = ctx.createLinearGradient(0, 312, 0, 750);
  skyG.addColorStop(0, '#E0F2FE');
  skyG.addColorStop(1, '#F0FDF4');
  ctx.fillStyle = skyG; ctx.fillRect(90, 312, 900, 515);

  // Sun moved slightly higher/brighter on left
  drawSun(160, 422, 34, t, 0.34);

  // Dynamic cool shade wedge cast across west facade & window!
  ctx.save();
  ctx.globalAlpha = 0.24 * grow;
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.moveTo(310, 470);
  ctx.lineTo(600, 495);
  ctx.lineTo(600, 748);
  ctx.lineTo(270, 748);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Moist green grass base
  ctx.fillStyle = '#4ADE80'; ctx.fillRect(90, 748, 900, 22);
  ctx.fillStyle = '#8D6E63'; ctx.fillRect(90, 770, 900, 57);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(90,748); ctx.lineTo(990,748); ctx.stroke();

  // Cool shaded house
  drawHouseSection(588, 438, 356, 310, { heat: lerp(0.55, 0.05, grow), cool: lerp(0, 0.45, grow), t, showCompass: true });

  // Tall broad deciduous tree row planting dynamically
  drawDeciduousTree(290, 748, lerp(0.18, 1.08, grow), t, 0.0);
  drawDeciduousTree(450, 748, lerp(0.10, 0.98, grow), t, 1.5);

  // Sun rays cleanly intercepted at outer canopy (zero overlap!)
  drawSolarRay(202, 438, 250, 492, t, 0.1, GOLD, 6);
  drawSolarRay(202, 464, 240, 535, t, 0.55, ORANGE, 6);

  // Clean shield tag above canopy
  rr(185, 336, 515, 44, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
  ctx.strokeStyle = OLIVE; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 20px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = OLIVE; ctx.textAlign = 'center';
  ctx.fillText('✓ CHẮN 60–70% BỨC XẠ CHIẾU TƯỜNG TÂY', 442, 365);
  ctx.restore();

  // Bottom bar inside hero card: clear concise note
  rr(92, 856, 896, 134, 20);
  ctx.fillStyle = '#F0FDF4'; ctx.fill();
  ctx.strokeStyle = OLIVE; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 30px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = OLIVE; ctx.textAlign = 'center';
  ctx.fillText('BƯỚC 1: CÂY TÁN CAO & RỘNG PHÍA TÂY', 540, 912);
  ctx.font = '700 24px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = SLATE;
  ctx.fillText('Phủ bóng râm toàn bộ tường gạch và cửa kính buổi chiều', 540, 958);

  // Subtle Seasonal Shading Diagram Inset Comparisons (3 crisp architectural cards!)
  shadowCard(64, 1068, 952, 610, 28, '#CBD5E1', 2.5);
  ctx.font = '900 30px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('SO SÁNH GIẢI PHÁP CHE NẮNG THEO MÙA', 540, 1134);

  const cw = 282, ch = 224, cy = 1172;
  drawInsetDeciduous(96, cy, cw, ch, t);
  drawInsetLouvers(399, cy, cw, ch);
  drawInsetVerticalAdjustable(702, cy, cw, ch, t);

  // Compact 2-point homeowner takeaway below diagrams
  const tips = [
    ['✓  Ưu tiên cây bản địa rễ sâu', 'Giữ khoảng cách an toàn với móng nhà', OLIVE],
    ['✓  Kết hợp lam ngang / lam xoay', 'Tối ưu che nắng Tây mà vẫn lấy gió', TEAL]
  ];
  tips.forEach(([h, s, col], i) => {
    const yy = 1430 + i * 112;
    rr(96, yy, 888, 94, 18);
    ctx.fillStyle = '#F8FAFC'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(h, 128, yy + 42);
    ctx.font = '700 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 128, yy + 75);
  });
}

/* ───────────────────────── SCENE 3: [00:14–00:20] ───────────────────────── */
function drawSceneStep2Shrubs(t) {
  const lt = clamp(t - 14.0, 0, 6.0);
  const grow = ease(lt / 1.0);

  shadowCard(64, 286, 952, 740, 28, TEAL, 3.5);
  ctx.save();
  rr(90, 312, 900, 515, 18); ctx.clip();
  const skyG = ctx.createLinearGradient(0, 312, 0, 750);
  skyG.addColorStop(0, '#ECFEFF');
  skyG.addColorStop(1, '#CCFBF1');
  ctx.fillStyle = skyG; ctx.fillRect(90, 312, 900, 515);

  // Rich dark moist humus soil + dense green groundcover mat
  ctx.fillStyle = '#16A34A'; ctx.fillRect(90, 740, 900, 20);
  ctx.fillStyle = '#5D4037'; ctx.fillRect(90, 760, 900, 67);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(90,740); ctx.lineTo(990,740); ctx.stroke();

  // House nicely cool & shaded
  drawHouseSection(588, 438, 356, 302, { heat: 0, cool: 0.72, t, showCompass: true });

  // Layer 1: Tall canopy (already in place)
  drawDeciduousTree(290, 740, 1.05, t, 0.0);

  // Layer 2: Multi-layered shrubs & groundcover sprouting smoothly!
  const shrubs = [
    [155, 42, 0.1],
    [235, 36, 0.9],
    [350, 48, 1.7],
    [438, 40, 0.4],
    [515, 36, 1.3],
    [564, 26, 2.2]
  ];
  shrubs.forEach(([sx, sr, ph]) => drawShrubCluster(sx, 740, sr, grow, t, ph));

  // Longwave ground-reflected heat blocked & damped by shrub layer!
  drawWavyHeat(195, 738, 110, t, 0.3, ORANGE, 0.65, true);
  drawWavyHeat(395, 738, 110, t, 1.6, ORANGE, 0.65, true);
  drawWavyHeat(510, 738, 100, t, 2.9, ORANGE, 0.55, true);

  // Evapotranspiration mist gently lifting upward!
  drawMistParticles(140, 560, 706, t, 0.95 * grow);

  // Gentle cool blue breeze ribbon curving over shrubs into house
  ctx.save();
  ctx.strokeStyle = BLUE; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.moveTo(110, 540); ctx.quadraticCurveTo(340, 588, 568, 548); ctx.stroke();
  drawArrow(548, 552, 586, 544, BLUE, 5, 13);
  ctx.restore();

  // Top label inside scene
  rr(126, 336, 535, 44, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '900 20px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = TEAL; ctx.textAlign = 'center';
  ctx.fillText('✓ HƠI ẨM BỐC THOÁT · CẮT NHIỆT MẶT SÂN', 393, 365);
  ctx.restore();

  // Soil moisture progress bar
  rr(92, 856, 896, 134, 20);
  ctx.fillStyle = '#F0FDFA'; ctx.fill();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 25px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = TEAL; ctx.textAlign = 'left';
  ctx.fillText('ĐỘ ẨM ĐẤT ĐƯỢC KHÓA GIỮ', 124, 902);
  ctx.textAlign = 'right';
  ctx.fillText(Math.round(lerp(28, 86, grow)) + '% (+2× bền)', 956, 902);
  rr(124, 922, 832, 42, 21); ctx.fillStyle = '#CCFBF1'; ctx.fill();
  rr(124, 922, 832 * lerp(0.28, 0.86, grow), 42, 21); ctx.fillStyle = TEAL; ctx.fill();

  // Clean 3-layer benefit stack
  shadowCard(64, 1068, 952, 610, 28, '#CBD5E1', 2.5);
  ctx.font = '900 32px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = TEAL; ctx.textAlign = 'center';
  ctx.fillText('BƯỚC 2: PHỦ XANH 3 TẦNG', 540, 1138);

  const layers = [
    ['Tầng 1 · Cây tán cao', 'Cắt nắng chiếu trực tiếp từ trên', OLIVE, '#F0FDF4'],
    ['Tầng 2 · Bụi cây trung bình', 'Hấp thụ nhiệt phản xạ, dẫn gió êm', TEAL, '#F0FDFA'],
    ['Tầng 3 · Thảm phủ gốc', 'Khóa ẩm đất, tạo sương làm mát', BLUE, '#E0F2FE']
  ];
  layers.forEach(([h, s, col, bg], i) => {
    const yy = 1190 + i * 148;
    rr(108, yy, 864, 122, 20);
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = col; ctx.fillRect(108, yy, 14, 122);
    ctx.textAlign = 'left';
    ctx.font = '900 29px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(h, 148, yy + 50);
    ctx.font = '700 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE; ctx.fillText(s, 148, yy + 90);
  });
}

/* ───────────────────────── SCENE 4: [00:20–00:24] ───────────────────────── */
function drawSceneStep3Cooling(t) {
  const lt = clamp(t - 20.0, 0, 4.0);
  const e = easeIO(lt / 1.5);
  const tempVal = lerp(43.0, 38.2, e);
  const tempStr = tempVal.toFixed(1).replace('.', ',');

  shadowCard(64, 286, 952, 740, 28, GREEN, 3.5);
  // BEFORE vs AFTER mini architectural elevations
  rr(98, 326, 422, 412, 22);
  ctx.fillStyle = '#FEF2F2'; ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = RED; ctx.textAlign = 'center';
  ctx.fillText('✗ TRƯỚC: CHỈ CỎ', 309, 376);
  drawHouseSection(190, 420, 240, 225, { heat: 0.9, cool: 0, t, showCompass: false });
  drawSun(138, 466, 24, t, 0.35);
  drawSolarRay(162, 480, 188, 520, t, 0.2, RED, 5);
  ctx.font = '900 42px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = RED;
  ctx.fillText('43,0°C', 309, 706);

  rr(560, 326, 422, 412, 22);
  ctx.fillStyle = '#F0FDF4'; ctx.fill();
  ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN; ctx.textAlign = 'center';
  ctx.fillText('✓ SAU: 3 TẦNG XANH', 771, 376);
  drawHouseSection(696, 420, 240, 225, { heat: 0, cool: 0.85, t, showCompass: false });
  drawDeciduousTree(630, 645, 0.72, t, 0.2);
  drawShrubCluster(668, 645, 22, 1, t, 1.0);
  drawArrow(592, 540, 690, 528, BLUE, 5, 12);
  ctx.font = '900 42px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = GREEN;
  ctx.fillText('38,2°C', 771, 706);

  // Live animated wall-surface temperature gauge
  rr(98, 774, 884, 214, 22);
  ctx.fillStyle = '#F8FAFC'; ctx.fill();
  ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.fillText('NHIỆT ĐỘ BỀ MẶT TƯỜNG TÂY', 132, 826);
  ctx.textAlign = 'right';
  ctx.fillStyle = e > 0.35 ? GREEN : RED;
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif';
  ctx.fillText(tempStr + '°C', 946, 830);

  // Gauge bar with smooth red -> green transition
  const ratio = lerp(0.94, 0.50, e);
  rr(132, 860, 814, 54, 27); ctx.fillStyle = '#E2E8F0'; ctx.fill();
  const barG = ctx.createLinearGradient(132, 0, 946, 0);
  barG.addColorStop(0, '#16A34A');
  barG.addColorStop(0.6, '#F59E0B');
  barG.addColorStop(1, '#DC2626');
  rr(132, 860, 814 * ratio, 54, 27);
  ctx.fillStyle = e > 0.45 ? GREEN : barG; ctx.fill();
  ctx.font = '900 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  ctx.fillText('HẠ −3 ĐẾN −5°C TỰ NHIÊN', 132 + 407 * ratio, 895);

  ctx.font = '700 22px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Giảm tải điều hòa buổi chiều · Phòng thoáng dịu hơn rõ rệt', 540, 958);

  // Indoor comfort cues card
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
    rr(108, yy, 864, 122, 20);
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.fillText(v, 148, yy + 72);
    ctx.font = '800 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText(desc, 430, yy + 70);
  });
}

/* ───────────────────────── SCENE 5: [00:24–00:26.3] ───────────────────────── */
function drawSceneEndCard(t) {
  const lt = clamp(t - 24.0, 0, 2.5);
  const pulse = 1 + 0.04 * Math.sin(t * 7.5);

  shadowCard(64, 296, 952, 650, 28, TEAL, 3.5);
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText('CÔNG THỨC 3 TẦNG XANH', 540, 386);

  const chips = [
    ['TẦNG 1', 'Cây tán cao', OLIVE, '#F0FDF4'],
    ['TẦNG 2', 'Bụi giữ ẩm', TEAL, '#F0FDFA'],
    ['−3–5°C', 'Mát tự nhiên', GREEN, '#ECFDF5']
  ];
  chips.forEach(([v, lbl, col, bg], i) => {
    const cx = 104 + i * 298;
    rr(cx, 444, 276, 220, 22);
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.font = '900 40px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = col; ctx.textAlign = 'center';
    ctx.fillText(v, cx + 138, 542);
    ctx.font = '800 24px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
    ctx.fillText(lbl, cx + 138, 602);
  });

  // Clean Vietnamese question about front-yard shading trees
  rr(104, 718, 872, 178, 22);
  ctx.fillStyle = '#E0F2FE'; ctx.fill();
  ctx.strokeStyle = BLUE; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.font = '900 34px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = BLUE;
  ctx.fillText('Sân nhà bạn có cây che hướng Tây chưa?', 540, 796);
  ctx.font = '800 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Bình luận tên cây bạn muốn trồng nhé 👇', 540, 852);

  // Compact Follow Design Hub card in safe margins
  shadowCard(64, 1024, 952, 620, 28, TEAL, 4.5);
  rr(132, 1094, 104, 104, 22); ctx.fillStyle = '#C8191E'; ctx.fill();
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  ctx.fillText('APC', 184, 1160);
  ctx.textAlign = 'left';
  ctx.font = '900 50px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = INK; ctx.fillText('Design Hub', 266, 1144);
  ctx.font = '800 25px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL; ctx.fillText('@apcdesignhub · 81 công cụ miễn phí', 266, 1188);

  ctx.textAlign = 'center';
  ctx.font = '800 28px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = SLATE;
  ctx.fillText('Kiến trúc nhiệt đới & làm mát tự nhiên', 540, 1280);

  ctx.save();
  ctx.translate(540, 1392); ctx.scale(pulse, pulse);
  rr(-305, -52, 610, 104, 52); ctx.fillStyle = '#C8191E'; ctx.fill();
  ctx.font = '900 38px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = '#FFFFFF';
  ctx.fillText('＋  FOLLOW DESIGN HUB  🔔', 0, 14);
  ctx.restore();

  rr(148, 1502, 784, 88, 18); ctx.fillStyle = '#F0FDFA'; ctx.fill();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '800 26px "Segoe UI",Arial,sans-serif'; ctx.fillStyle = TEAL;
  ctx.fillText('hub.apcproject.com/plants/', 540, 1556);
}

window.__renderFrame = function(t) {
  if (t < 8.0) {
    const isM = t >= 4.24;
    drawChrome(t, isM ? 'mistake' : 'hook',
      isM ? '✗ CỎ THẤP KHÔNG ĐỦ CHE' : '01 · TƯỜNG TÂY NÓNG RÁT',
      isM ? RED : ORANGE,
      isM ? 'CHỈ TRỒNG CỎ THẤP' : 'CÓ CÂY TRONG SÂN',
      isM ? 'NẮNG XIÊN ĐÁNH THẲNG TƯỜNG' : 'VẪN NÓNG RÁT TƯỜNG TÂY?');
    drawSceneHotWest(t);
    drawCaption(isM ? 'Chỉ cỏ thấp không che nắng' : 'Có cây vẫn nóng tường Tây?', isM ? RED : ORANGE);
  } else if (t < 14.0) {
    drawChrome(t, 'step1', 'BƯỚC 1 · CÂY TÁN CAO & RỘNG', OLIVE,
      'TRỒNG CÂY TÁN CAO & RỘNG', 'CHẮN ĐỨNG NẮNG HƯỚNG TÂY');
    drawSceneStep1Canopy(t);
    drawCaption('Bước 1: Cây tán cao che bóng', OLIVE);
  } else if (t < 20.0) {
    drawChrome(t, 'step2', 'BƯỚC 2 · TẦNG BỤI & PHỦ GỐC', TEAL,
      'THÊM TẦNG BỤI & PHỦ GỐC', 'GIỮ ẨM, CẮT NHIỆT PHẢN XẠ');
    drawSceneStep2Shrubs(t);
    drawCaption('Bước 2: Tầng bụi giữ ẩm', TEAL);
  } else if (t < 24.0) {
    drawChrome(t, 'compare', 'BƯỚC 3 · MÁT HƠN 3–5°C', GREEN,
      'MÁT TƯỜNG TÂY 3–5°C', 'GIẢM TẢI ĐIỀU HÒA TỰ NHIÊN');
    drawSceneStep3Cooling(t);
    drawCaption('Hạ 3–5°C tường Tây', GREEN);
  } else {
    drawChrome(t, 'cta', 'DESIGN HUB · CẢNH QUAN MÁT', TEAL,
      'SÂN NHÀ BẠN ĐÃ CÓ', 'CÂY CHE HƯỚNG TÂY CHƯA?');
    drawSceneEndCard(t);
    drawCaption('Follow Design Hub 🔔', TEAL);
  }
  return c.toDataURL('image/jpeg', 0.90);
};
</script></body></html>`;
}

async function main() {
  const meta = JSON.parse(fs.readFileSync(SRC_JSON, 'utf8'));
  const duration = meta.duration || 26.3;
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-plants4-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10060 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-plants4-chrome-${process.pid}-${Date.now()}`);

  execFileSync(ffmpeg, ['-y', '-i', SRC_MP4, '-vn', '-acodec', 'copy', audioCopy], { stdio: 'ignore' });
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

    // Also save 5 QA keyframes for visual review
    const qaDir = path.join(OUT_DIR, 'plants-v4-qa');
    fs.mkdirSync(qaDir, { recursive: true });
    const qaTimes = [
      ['01-hot-west.jpg', 3.0],
      ['02-step1-canopy.jpg', 10.5],
      ['03-step2-shrubs.jpg', 16.5],
      ['04-step3-cooling.jpg', 22.0],
      ['05-end-card.jpg', 25.2]
    ];
    for (const [name, sec] of qaTimes) {
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${sec})`, returnByValue: true });
      fs.writeFileSync(path.join(qaDir, name), Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64'));
    }

    const fps = 30;
    const totalFrames = Math.ceil(duration * fps);
    const ff = spawn(ffmpeg, [
      '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps),
      '-i', 'pipe:0', '-i', audioCopy,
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
    console.log(`[plants-v4] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[plants-v4 ERROR]', e); process.exit(1); });
