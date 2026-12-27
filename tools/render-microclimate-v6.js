#!/usr/bin/env node
/* APC Design Hub: Unified Microclimate Explainer v6 — microclimate-v6-vi.mp4 (9:16, vi, 30fps).
   100% COHESIVE, NATIVE VIETNAMESE ARCHITECTURAL ILLUSTRATION SYSTEM — zero third-party paste,
   zero watermarks, zero mismatched fonts or clashing palettes!
   Unifies ALL 7 reference concepts (sun-path 09/12/15h, slope drainage ✗/✓, deep eaves summer/winter,
   terrain shielding & breeze channeling, wind intake A vs B bush-before-canopy, minimal cut-and-fill)
   into one vibrant, consistent palette on warm ivory paper (#FAF6EE), locked to the EXACT verbatim
   27.47s VieNeu-TTS "Minh Triết" voiceover from microclimate-v2-vi.mp4 (zero drift!).
   Outputs strictly to tools/pilot-sections/microclimate-v6-vi.mp4 (preserves v2–v5 untouched). */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'microclimate-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'microclimate-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'microclimate-v6-vi.mp4');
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
      if (r.ok) { const p = (await r.json()).find((t) => t.type === 'page' && t.webSocketDebuggerUrl); if (p) return p.webSocketDebuggerUrl; }
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome debugger timeout');
}
class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl); this.id = 1; this.pend = new Map();
    this.ready = new Promise((res, rej) => { this.ws.addEventListener('open', res, { once: true }); this.ws.addEventListener('error', rej, { once: true }); });
    this.ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && this.pend.has(m.id)) { const { res, rej } = this.pend.get(m.id); this.pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
  }
  send(method, params = {}) { const id = this.id++; return new Promise((res, rej) => { this.pend.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  close() { try { this.ws.close(); } catch {} }
}

function buildHtml(meta) {
  const safe = JSON.stringify(meta).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:#FAF6EE;overflow:hidden}</style>
</head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const DURATION = meta.duration || 27.47;
const timeline = meta.timeline || [];
const c = document.getElementById('c');
const ctx = c.getContext('2d');

/* ─── SINGLE COHESIVE ARCHITECTURAL BRAND PALETTE ─── */
const BG      = '#FAF6EE';
const NAVY    = '#142D4C';
const INK     = '#0F172A';
const SLATE   = '#475569';
const GRID    = 'rgba(20,45,76,0.038)';
const BLUE    = '#0284C7';
const CYAN    = '#06B6D4';
const GREEN   = '#15803D';
const LEAF    = '#65A30D';
const LIME    = '#84CC16';
const AMBER   = '#D97706';
const GOLD    = '#F59E0B';
const SUN     = '#FACC15';
const ORANGE  = '#EA580C';
const RED     = '#DC2626';
const TEAL    = '#0F766E';

const clamp  = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
const easeIO = t => { const x = clamp(t); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2,3)/2; };
const lerp   = (a,b,t) => a + (b - a) * clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function card(x,y,w,h,r,strokeCol='#CBD5E1',lw=2.5,fillCol='#FFFFFF'){
  ctx.save();ctx.shadowColor='rgba(20,45,76,0.075)';ctx.shadowBlur=24;ctx.shadowOffsetY=8;
  rr(x,y,w,h,r);ctx.fillStyle=fillCol;ctx.fill();ctx.restore();
  rr(x,y,w,h,r);ctx.strokeStyle=strokeCol;ctx.lineWidth=lw;ctx.stroke();
}
function ribbonHeader(x,y,w,title,col=NAVY){
  ctx.save();ctx.fillStyle=col;ctx.beginPath();
  ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-32,y+56);ctx.lineTo(x,y+56);ctx.closePath();ctx.fill();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='left';
  ctx.fillText(title,x+28,y+37);ctx.restore();
}
function badge(cx,cy,w,h,bg,text){
  ctx.save();ctx.shadowColor='rgba(15,23,42,0.18)';ctx.shadowBlur=10;ctx.shadowOffsetY=3;
  rr(cx-w/2,cy-h/2,w,h,h/2);ctx.fillStyle=bg;ctx.fill();ctx.restore();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(text,cx,cy+7);
}
function arrow(x1,y1,x2,y2,col,w=5,hl=13){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.44),y2-hl*Math.sin(a-0.44));ctx.lineTo(x2-hl*Math.cos(a+0.44),y2-hl*Math.sin(a+0.44));ctx.closePath();ctx.fill();ctx.restore();
}
function solarRay(x1,y1,x2,y2,t,phase,col=ORANGE,w=5.5,dashed=false){
  ctx.save();ctx.lineCap='round';if(dashed)ctx.setLineDash([10,9]);
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);
  arrow(lerp(x1,x2,0.8),lerp(y1,y2,0.8),x2,y2,col,w,13);
  const u=(t*0.92+phase)%1, px=lerp(x1,x2,u), py=lerp(y1,y2,u);
  const gr=ctx.createRadialGradient(px,py,2,px,py,13);gr.addColorStop(0,'#FFF');gr.addColorStop(0.45,SUN);gr.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(px,py,13,0,Math.PI*2);ctx.fill();ctx.restore();
}
function wavyUp(x,yBot,h,t,phase,col=RED,alpha=1){
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();
  let lx=x,ly=yBot-h;
  for(let i=0;i<=16;i++){const u=i/16,yy=lerp(yBot,yBot-h,u),xx=x+Math.sin(u*8-t*5+phase)*6;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);lx=xx;ly=yy;}
  ctx.stroke();arrow(lx,ly+5,lx,ly-11,col,4,10);ctx.restore();
}
function drawSun(cx,cy,r,t,col=GOLD){
  ctx.save();const g=ctx.createRadialGradient(cx,cy,r*0.3,cx,cy,r*2.2);
  g.addColorStop(0,'rgba(250,204,21,0.4)');g.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r*2.2,0,Math.PI*2);ctx.fill();
  ctx.translate(cx,cy);ctx.rotate(t*0.26);ctx.strokeStyle=col;ctx.lineWidth=4;ctx.lineCap='round';
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.cos(a)*(r+5),Math.sin(a)*(r+5));ctx.lineTo(Math.cos(a)*(r+16),Math.sin(a)*(r+16));ctx.stroke();}
  const sg=ctx.createRadialGradient(-r*0.2,-r*0.2,2,0,0,r);sg.addColorStop(0,'#FEF08A');sg.addColorStop(1,col);
  ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawTree(cx,baseY,s,t,ph=0){
  const sw=Math.sin(t*1.6+ph)*2.5;
  ctx.save();ctx.translate(cx,baseY);ctx.scale(s,s);
  ctx.strokeStyle='#6B4226';ctx.lineWidth=11;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,2);ctx.lineTo(0,-76);ctx.stroke();
  [[-30,-84,27,'#166534'],[30,-82,27,'#166534'],[0,-102,36,GREEN],[-15,-118,22,LEAF],[17,-116,24,LIME]]
    .forEach(([px,py,pr,col])=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(px+sw,py,pr,0,Math.PI*2);ctx.fill();});
  ctx.strokeStyle='rgba(20,83,45,0.4)';ctx.lineWidth=2;
  [[-30,-84,27],[30,-82,27],[0,-102,36]].forEach(([px,py,pr])=>{ctx.beginPath();ctx.arc(px+sw,py,pr,0,Math.PI*2);ctx.stroke();});
  ctx.restore();
}
function drawShrub(cx,baseY,r,t,ph=0){
  const sw=Math.sin(t*2+ph)*1.5;
  ctx.save();ctx.translate(cx,baseY);
  ctx.fillStyle=GREEN;ctx.beginPath();ctx.arc(sw,-r*0.65,r,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=LIME;ctx.beginPath();ctx.arc(-r*0.28+sw,-r*0.85,r*0.48,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(20,83,45,0.4)';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(sw,-r*0.65,r,0,Math.PI*2);ctx.stroke();ctx.restore();
}
/* Solid retaining base wall + optional stilts/piles embedded deeply into hillside slopes */
function drawSlopeFoundation(x, baseY, w, depth=54, usePiles=true){
  ctx.save();
  // Reinforced concrete plinth / retaining base wall
  ctx.fillStyle='#64748B'; ctx.fillRect(x-4, baseY, w+8, 16);
  ctx.strokeStyle=NAVY; ctx.lineWidth=2.5; ctx.strokeRect(x-4, baseY, w+8, 16);
  if(usePiles){
    // Long concrete piers/piles anchored into slope soil
    const xs=[x+8, x+w*0.5-6, x+w-20];
    xs.forEach(px=>{
      ctx.fillStyle='#475569'; ctx.fillRect(px, baseY+16, 12, depth);
      ctx.strokeStyle=NAVY; ctx.lineWidth=2; ctx.strokeRect(px, baseY+16, 12, depth);
    });
  } else {
    // Full stepped retaining wall anchored into earth
    ctx.fillStyle='#64748B'; ctx.fillRect(x, baseY+16, w, depth);
    ctx.strokeStyle=NAVY; ctx.lineWidth=2.5; ctx.strokeRect(x, baseY+16, w, depth);
  }
  ctx.restore();
}
function drawHouse(x,y,w,h,opts={}){
  const {cool=false,hot=false}=opts;
  ctx.save();
  ctx.fillStyle=hot?'#FEE2E2':(cool?'#ECFEFF':'#F8FAFC');
  ctx.fillRect(x,y+h*0.22,w,h*0.78);
  ctx.strokeStyle=NAVY;ctx.lineWidth=3.5;ctx.strokeRect(x,y+h*0.22,w,h*0.78);
  // Roof pitched terracotta-warm slate
  const rg=ctx.createLinearGradient(0,y,0,y+h*0.22);rg.addColorStop(0,'#D97757');rg.addColorStop(1,'#9A4A32');
  ctx.fillStyle=rg;ctx.beginPath();ctx.moveTo(x-18,y+h*0.23);ctx.lineTo(x+w/2,y);ctx.lineTo(x+w+18,y+h*0.23);ctx.closePath();ctx.fill();ctx.stroke();
  // Windows
  ctx.fillStyle=hot?'#FDBA74':'#BAE6FD';
  ctx.fillRect(x+w*0.14,y+h*0.42,w*0.28,h*0.36);ctx.strokeRect(x+w*0.14,y+h*0.42,w*0.28,h*0.36);
  ctx.fillRect(x+w*0.58,y+h*0.42,w*0.28,h*0.36);ctx.strokeRect(x+w*0.58,y+h*0.42,w*0.28,h*0.36);
  ctx.restore();
}
function drawNorth(x,y){
  ctx.save();ctx.translate(x,y);ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('N',0,-20);
  ctx.fillStyle=NAVY;ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(-8,12);ctx.lineTo(0,7);ctx.lineTo(8,12);ctx.closePath();ctx.fill();ctx.restore();
}
function drawChrome(t,pillText,pillCol,h1,h2){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle=GRID;ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#E2E8F0';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=pillCol;ctx.fillRect(0,0,1080*clamp(t/DURATION),12);
  rr(64,54,510,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pillCol;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pillCol;ctx.beginPath();ctx.arc(96,79,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pillCol;ctx.textAlign='left';ctx.fillText(pillText,118,87);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · MICROCLIMATE',1016,86);
  ctx.textAlign='center';ctx.font='900 48px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText(h1,540,174);
  ctx.fillStyle=pillCol;ctx.fillText(h2,540,234);
}
function drawCaption(text,accent=NAVY){
  if(!text)return;
  ctx.save();ctx.shadowColor='rgba(20,45,76,0.2)';ctx.shadowBlur=18;ctx.shadowOffsetY=6;
  rr(88,1734,904,86,43);ctx.fillStyle='rgba(20,45,76,0.95)';ctx.fill();ctx.restore();
  rr(88,1734,904,86,43);ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(text,540,1789);
}

/* ─── SCENE 1: HOOK — COURTYARD OVEN + UNIFIED SUN-PATH (09h/12h/15h) ─── */
function drawHook(t){
  card(64,284,952,652,26,RED,3.5);
  ribbonHeader(64,284,540,'01 · Sân đá kín giữ nhiệt 42°C',RED);
  ctx.save();rr(92,360,896,472,18);ctx.clip();
  const sky=ctx.createLinearGradient(0,360,0,832);sky.addColorStop(0,'#FEF3C7');sky.addColorStop(1,'#FED7AA');
  ctx.fillStyle=sky;ctx.fillRect(92,360,896,472);
  drawSun(540,420,34,t,GOLD);
  ctx.fillStyle='#94A3B8';ctx.fillRect(140,518,156,260);ctx.strokeStyle=NAVY;ctx.lineWidth=4;ctx.strokeRect(140,518,156,260);
  ctx.fillStyle='#94A3B8';ctx.fillRect(784,518,156,260);ctx.strokeRect(784,518,156,260);
  ctx.fillStyle='#E2E8F0';ctx.fillRect(296,752,488,28);ctx.strokeRect(296,752,488,28);
  ctx.fillStyle='rgba(220,38,38,'+(0.22+0.1*Math.sin(t*6))+')';ctx.fillRect(296,580,488,172);
  solarRay(495,464,410,742,t,0.0,ORANGE,6);
  solarRay(540,470,540,742,t,0.33,RED,6);
  solarRay(585,464,670,742,t,0.66,ORANGE,6);
  wavyUp(372,742,130,t,0.2,RED);wavyUp(708,742,130,t,1.5,ORANGE);
  const p=1+0.06*Math.sin(t*7);ctx.save();ctx.translate(540,656);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,44,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('42°C',0,10);ctx.restore();
  ctx.restore();
  rr(96,852,888,62,16);ctx.fillStyle='#FEF2F2';ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';
  ctx.fillText('✗ Bốn bức tường giữ kín khí nóng suốt buổi trưa',540,891);

  // Bottom unified Sun-Path Diagram (09:00 · 12:00 · 15:00)
  card(64,966,952,706,26,GOLD,3.5);
  ribbonHeader(64,966,570,'Quỹ đạo nắng 09:00 · 12:00 · 15:00',NAVY);
  ctx.save();rr(92,1040,896,520,18);ctx.clip();ctx.fillStyle='#F8FAFC';ctx.fillRect(92,1040,896,520);
  drawNorth(930,1112);
  // Dashed solar arcs for 09:00, 12:00, 15:00
  [335,285,235].forEach((R,i)=>{
    ctx.save();ctx.setLineDash([12,10]);ctx.strokeStyle=i===0?GOLD:(i===1?AMBER:ORANGE);ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(540,1455,R,Math.PI*1.08,Math.PI*1.92);ctx.stroke();ctx.restore();
  });
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';
  ctx.fillText('09:00 (Đông)',292,1212);ctx.fillText('12:00 (Đỉnh)',540,1110);ctx.fillText('15:00 (Tây)',788,1212);
  // Animated sun moving along arc
  const ang=lerp(Math.PI*1.12,Math.PI*1.88,(Math.sin(t*0.85)+1)/2);
  drawSun(540+Math.cos(ang)*285,1455+Math.sin(ang)*285,28,t,GOLD);
  // Top-down house roof + shade trees
  ctx.fillStyle='#64748B';ctx.fillRect(425,1340,230,145);ctx.strokeStyle=NAVY;ctx.lineWidth=3.5;ctx.strokeRect(425,1340,230,145);
  ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(425,1340);ctx.lineTo(655,1485);ctx.moveTo(655,1340);ctx.lineTo(425,1485);ctx.stroke();
  drawTree(290,1455,0.92,t,0.1);drawTree(790,1455,0.92,t,1.2);
  ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(150,1455);ctx.lineTo(930,1455);ctx.stroke();
  ctx.restore();
  rr(96,1580,888,68,16);ctx.fillStyle='#FFFBEB';ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='center';
  ctx.fillText('Hiểu đúng đường đi mặt trời để che nắng & mở cửa chuẩn',540,1622);
}

/* ─── SCENE 2: MISTAKE — SLOPE DRAINAGE (✗/✓) + DEEP EAVES (SUMMER/WINTER) ─── */
function drawMistake(t){
  card(64,284,952,670,26,RED,3.5);
  ribbonHeader(64,284,600,'Nền lát kín (✗) vs Thấm nước (✓)',RED);
  // Top half: Paved runoff flooding
  rr(96,366,422,482,18);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#94A3B8';ctx.beginPath();ctx.moveTo(116,490);ctx.lineTo(498,640);ctx.lineTo(498,710);ctx.lineTo(116,710);ctx.closePath();ctx.fill();
  ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(116,490);ctx.lineTo(498,640);ctx.stroke();
  // Animated blue flood water racing down non-absorptive stone!
  const u=(t*0.65)%1;
  arrow(lerp(150,370,u),lerp(484,572,u),lerp(215,435,u),lerp(510,598,u),BLUE,6,13);
  ctx.fillStyle='#38BDF8';ctx.beginPath();ctx.ellipse(445,650,48,18,0,0,Math.PI*2);ctx.fill();
  drawSlopeFoundation(148,504,120,58,true);
  drawHouse(148,414,120,92,{hot:true});
  badge(307,764,228,44,RED,'✗ Ngập úng & nóng');

  // Bottom half: Pervious swale recharge
  rr(562,366,422,482,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#86EFAC';ctx.beginPath();ctx.moveTo(582,490);ctx.lineTo(964,640);ctx.lineTo(964,710);ctx.lineTo(582,710);ctx.closePath();ctx.fill();
  ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(582,490);ctx.lineTo(964,640);ctx.stroke();
  drawSlopeFoundation(614,504,120,58,true);
  drawHouse(614,414,120,92,{cool:true});
  drawTree(790,572,0.58,t,0.2);drawShrub(860,600,20,t,1.1);
  // Downward percolation droplets into soil!
  arrow(820,582,820,664,BLUE,4.5,11);arrow(890,612,890,680,CYAN,4.5,11);
  badge(773,764,248,44,GREEN,'✓ Thấm đất · mát sân');
  rr(96,868,888,62,16);ctx.fillStyle='#FEF2F2';ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';
  ctx.fillText('Đá lát kín không thấm → đọng nước nóng & phản xạ nhiệt',540,907);

  // Bottom: Deep Eaves Summer vs Winter
  card(64,984,952,688,26,AMBER,3.5);
  ribbonHeader(64,984,560,'Ô văng sâu: Chặn Hè · Đón Đông',AMBER);
  [[96,'☀ MÙA HÈ · ~65°',RED,'#FEF2F2',true],[562,'❄ MÙA ĐÔNG · ~30°',BLUE,'#E0F2FE',false]].forEach(([px,lbl,col,bg,sum])=>{
    rr(px,1068,422,490,18);ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(lbl,px+211,1114);
    const wx=px+264,wy=1220;
    ctx.fillStyle='#CBD5E1';ctx.fillRect(wx,wy,120,250);ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.strokeRect(wx,wy,120,250);
    ctx.fillStyle=sum?'#BAE6FD':'#FEF08A';ctx.fillRect(wx-6,wy+70,14,120);ctx.strokeRect(wx-6,wy+70,14,120);
    // Deep eave overhang
    ctx.fillStyle=NAVY;ctx.fillRect(wx-102,wy+42,102,16);
    if(sum){drawSun(px+104,1184,24,t,RED);solarRay(px+128,1204,wx-64,wy+40,t,0.1,RED,5);}
    else{drawSun(px+72,1400,22,t,GOLD);solarRay(px+96,1394,wx+102,wy+152,t,0.2,GOLD,5,true);}
    badge(px+211,1516,256,42,col,sum?'✓ Chặn đứng nắng gắt':'✓ Đón nắng ấm tự nhiên');
  });
  rr(96,1580,888,68,16);ctx.fillStyle='#FFFBEB';ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='center';
  ctx.fillText('Độ vươn ô văng hợp lý: 0,8 – 1,2 m cho cửa hướng nắng',540,1622);
}

/* ─── SCENE 3: STEP 1 — UPWIND WATER + TERRAIN SHIELD ─── */
function drawStep1(t){
  card(64,284,952,652,26,BLUE,3.5);
  ribbonHeader(64,284,560,'Bước 1 · Mặt nước đầu hướng gió',BLUE);
  ctx.save();rr(92,360,896,472,18);ctx.clip();
  const sky=ctx.createLinearGradient(0,360,0,832);sky.addColorStop(0,'#ECFEFF');sky.addColorStop(1,'#E0F2FE');
  ctx.fillStyle=sky;ctx.fillRect(92,360,896,472);
  ctx.fillStyle='#38BDF8';ctx.fillRect(130,742,290,46);ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.strokeRect(130,742,290,46);
  ctx.fillStyle='#86EFAC';ctx.fillRect(420,742,520,46);
  wavyUp(230,736,120,t,0.2,CYAN);wavyUp(325,736,132,t,1.6,BLUE);
  drawHouse(660,540,260,202,{cool:true});
  ctx.strokeStyle=BLUE;ctx.lineWidth=7;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(100,612);ctx.quadraticCurveTo(370,656,645,606);ctx.stroke();
  arrow(620,610,664,602,BLUE,7,15);
  badge(284,424,296,46,BLUE,'✓ Bốc hơi làm mát gió');
  ctx.restore();
  rr(96,852,888,62,16);ctx.fillStyle='#E0F2FE';ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';
  ctx.fillText('Gió nóng lướt qua mặt nước → hạ nhiệt trước khi vào phòng',540,891);

  card(64,966,952,706,26,TEAL,3.5);
  ribbonHeader(64,966,580,'Địa hình che nắng & dẫn gió mát',TEAL);
  ctx.save();rr(92,1040,896,520,18);ctx.clip();ctx.fillStyle='#F0FDFA';ctx.fillRect(92,1040,896,520);
  // Hill landform silhouette
  ctx.fillStyle='#CBD5E1';
  ctx.beginPath();ctx.moveTo(92,1470);ctx.quadraticCurveTo(360,1450,580,1180);ctx.quadraticCurveTo(750,1340,988,1470);ctx.lineTo(988,1560);ctx.lineTo(92,1560);ctx.closePath();ctx.fill();
  ctx.strokeStyle=NAVY;ctx.lineWidth=3.5;ctx.stroke();
  // Harsh summer sun blocked by hill on right!
  drawSun(860,1128,32,t,ORANGE);solarRay(822,1150,645,1222,t,0.1,RED,6);
  // Shaded cool homes anchored with retaining walls & piers on leeward slope
  drawSlopeFoundation(196,1428,118,46,false);
  drawHouse(196,1338,118,92,{cool:true});
  drawSlopeFoundation(358,1374,118,52,false);
  drawHouse(358,1284,118,92,{cool:true});
  drawTree(150,1430,0.68,t,0.3);drawTree(330,1398,0.6,t,1.5);
  // Cool blue breeze ribbon flowing over homes
  ctx.strokeStyle=BLUE;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(100,1270);ctx.quadraticCurveTo(340,1215,580,1140);ctx.stroke();
  arrow(556,1148,600,1135,BLUE,6,14);
  badge(260,1112,268,44,TEAL,'✓ Đồi che nắng hướng Tây');
  ctx.restore();
  rr(96,1580,888,68,16);ctx.fillStyle='#F0FDFA';ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';
  ctx.fillText('Tận dụng cao độ tự nhiên tạo vùng bóng râm & đón gió',540,1622);
}

/* ─── SCENE 4: STEP 2 — WIND A vs B (BUSH BEFORE CANOPY!) + 3-LAYER COOLING ─── */
function drawStep2(t){
  card(64,284,952,670,26,GREEN,3.5);
  ribbonHeader(64,284,610,'Bước 2 · Bố trí cây hút gió (A vs B)',GREEN);
  // A: Tall tree before bush (LESS INTAKE)
  rr(96,366,422,482,18);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(116,716);ctx.lineTo(498,716);ctx.stroke();
  drawTree(192,716,0.92,t,0.2);drawShrub(286,716,24,t,1.0);
  drawHouse(342,576,140,140,{hot:true});
  ctx.strokeStyle=RED;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(124,628);ctx.quadraticCurveTo(235,660,310,540);ctx.quadraticCurveTo(380,480,486,496);ctx.stroke();
  arrow(462,494,492,498,RED,6,13);
  badge(307,786,356,44,RED,'✗ (A) Tán cao trước → ít gió');

  // B: Bush before tall tree (MORE INTAKE!)
  rr(562,366,422,482,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(582,716);ctx.lineTo(964,716);ctx.stroke();
  drawShrub(628,716,24,t,0.2);drawTree(718,716,0.95,t,1.0);
  drawHouse(808,576,140,140,{cool:true});
  ctx.strokeStyle=BLUE;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(588,588);ctx.quadraticCurveTo(690,668,818,622);ctx.stroke();
  arrow(796,629,838,616,BLUE,6,13);
  badge(773,786,368,44,GREEN,'✓ (B) Bụi trước → hút gió sâu');

  rr(96,868,888,62,16);ctx.fillStyle='#F0FDF4';ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';
  ctx.fillText('Đặt bụi thấp đầu gió giúp dẫn luồng gió mát chui sâu vào nhà',540,907);

  // Bottom: 3-Layer Shelter & Transpiration
  card(64,984,952,688,26,LEAF,3.5);
  ribbonHeader(64,984,560,'Bóng cây · Dàn leo · Tầng bụi',LEAF);
  ctx.save();rr(92,1060,896,496,18);ctx.clip();ctx.fillStyle='#F0FDF4';ctx.fillRect(92,1060,896,496);
  ctx.fillStyle='#4ADE80';ctx.fillRect(92,1470,896,30);ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(92,1470);ctx.lineTo(988,1470);ctx.stroke();
  drawTree(220,1470,1.25,t,0.1);drawTree(430,1470,1.08,t,1.2);
  [140,320,515,590].forEach((sx,i)=>drawShrub(sx,1470,26,t,i));
  drawHouse(650,1268,280,202,{cool:true});
  wavyUp(290,1425,110,t,0.3,CYAN);wavyUp(490,1425,110,t,1.4,CYAN);
  ctx.strokeStyle=BLUE;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(110,1360);ctx.quadraticCurveTo(380,1385,642,1350);ctx.stroke();
  arrow(620,1353,658,1348,BLUE,6,14);
  ctx.restore();
  rr(96,1580,888,68,16);ctx.fillStyle='#F0FDF4';ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';
  ctx.fillText('Che bóng + bốc hơi + dẫn gió → vi khí hậu dịu mát quanh nhà',540,1622);
}

/* ─── SCENE 5: COMPARE — −3–4°C + MINIMAL CUT-AND-FILL HILLSIDE ─── */
function drawCompare(t,lt){
  const e=easeIO(lt/1.4), tempStr=lerp(42.0,38.2,e).toFixed(1).replace('.',',');
  card(64,284,952,510,26,GREEN,3.5);
  ribbonHeader(64,284,600,'Bước 3 · Giảm 3–4°C tự nhiên',GREEN);
  rr(104,376,412,188,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ TRƯỚC (ĐÁ KÍN)',310,432);
  ctx.font='900 56px "Segoe UI",Arial,sans-serif';ctx.fillText('42,0°C',310,516);
  rr(564,376,412,188,20);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ SAU (NƯỚC + CÂY)',770,432);
  ctx.font='900 56px "Segoe UI",Arial,sans-serif';ctx.fillText('38,2°C',770,516);
  rr(104,598,872,118,20);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
  const ratio=lerp(0.95,0.52,e);
  rr(128,630,824,54,27);ctx.fillStyle='#E2E8F0';ctx.fill();
  rr(128,630,824*ratio,54,27);ctx.fillStyle=e>0.4?GREEN:ORANGE;ctx.fill();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.fillText(tempStr+'°C (−3–4°C · 0đ điện)',128+412*ratio,666);

  // Bottom: Unified Minimal Cut-and-Fill Hillside Comparison
  card(64,830,952,842,26,TEAL,3.5);
  ribbonHeader(64,830,580,'Ít đào đắp · Hòa nhập địa hình (✓)',TEAL);
  // Top: Bad deep cut
  rr(96,914,888,308,18);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#D6D3D1';ctx.beginPath();ctx.moveTo(116,1180);ctx.quadraticCurveTo(540,940,964,1180);ctx.closePath();ctx.fill();
  drawSlopeFoundation(430,1068,220,56,true);
  drawHouse(430,962,220,108,{hot:true});
  badge(838,974,230,44,RED,'✗ Đào sâu phá cảnh');
  // Bottom: Good tucked into slope
  rr(96,1254,888,308,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#86EFAC';ctx.beginPath();ctx.moveTo(116,1520);ctx.quadraticCurveTo(540,1280,964,1520);ctx.closePath();ctx.fill();
  drawSlopeFoundation(430,1462,220,42,false);
  drawHouse(430,1360,220,104,{cool:true});drawTree(340,1470,0.68,t,0.1);drawTree(740,1470,0.68,t,1.2);
  badge(826,1314,254,44,GREEN,'✓ Nương theo sườn dốc');
  rr(96,1586,888,60,16);ctx.fillStyle='#F0FDFA';ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';
  ctx.fillText('Vật liệu tự nhiên + giữ đường đồng mức → bền vững dài lâu',540,1624);
}

/* ─── SCENE 6: CTA & END CARD ─── */
function drawCta(t){
  const pulse=1+0.04*Math.sin(t*7.5);
  card(64,296,952,650,28,TEAL,3.5);
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('CÔNG THỨC VI KHÍ HẬU',540,386);
  [['BƯỚC 1','Mặt nước đầu gió',BLUE,'#E0F2FE'],['BƯỚC 2','Bụi trước tán cao',LEAF,'#F0FDF4'],['−3–4°C','Tự nhiên · 0đ điện',GREEN,'#ECFDF5']]
    .forEach(([v,lbl,col,bg],i)=>{
      const cx=104+i*298;rr(cx,446,276,212,22);ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3.5;ctx.stroke();
      ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(v,cx+138,540);
      ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+138,598);
    });
  rr(104,706,872,186,22);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Nhà bạn có sân trong',540,774);ctx.fillText('hoặc giếng trời không?',540,818);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Bình luận chia sẻ cùng Design Hub nhé 👇',540,864);

  card(64,1024,952,620,28,TEAL,4.5);
  rr(132,1094,104,104,22);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('APC',184,1160);
  ctx.textAlign='left';ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('Design Hub',266,1144);
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub · 81 công cụ miễn phí',266,1188);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Vi khí hậu & thiết kế bền vững',540,1280);
  ctx.save();ctx.translate(540,1392);ctx.scale(pulse,pulse);
  rr(-305,-52,610,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(148,1502,784,88,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/microclimate/',540,1556);
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),cap=(b.subtitles&&b.subtitles[0]&&b.subtitles[0].caption)||'';
  if(b.id==='hook'){drawChrome(t,'01 · SÂN TRONG NÓNG 42°C',RED,'SÂN TRONG LÁT ĐÁ KÍN','BUỔI TRƯA NÓNG NHƯ LÒ NƯỚNG');drawHook(t);drawCaption(cap,RED);}
  else if(b.id==='mistake'){drawChrome(t,'✗ NỀN KÍN & HƯỚNG NẮNG',RED,'THOÁT NƯỚC & Ô VĂNG SÂU','TRÁNH NGẬP ÚNG & HẤP NHIỆT');drawMistake(t);drawCaption(cap,RED);}
  else if(b.id==='step1'){drawChrome(t,'BƯỚC 1 · MẶT NƯỚC ĐẦU GIÓ',BLUE,'MẶT NƯỚC & ĐỊA HÌNH','HẠ NHIỆT GIÓ BẰNG BAY HƠI');drawStep1(t);drawCaption(cap,BLUE);}
  else if(b.id==='step2'){drawChrome(t,'BƯỚC 2 · BÓNG CÂY & DÀN LEO',GREEN,'BỤI THẤP TRƯỚC TÁN CAO','HÚT GIÓ MÁT VÀO SÂU TRONG NHÀ');drawStep2(t);drawCaption(cap,GREEN);}
  else if(b.id==='compare'){drawChrome(t,'BƯỚC 3 · GIẢM 3–4°C TỰ NHIÊN',GREEN,'MÁT HƠN 3–4°C TỰ NHIÊN','KHÔNG TỐN THÊM TIỀN ĐIỆN');drawCompare(t,lt);drawCaption(cap,GREEN);}
  else{drawChrome(t,'DESIGN HUB · VI KHÍ HẬU',TEAL,'NHÀ BẠN CÓ SÂN TRONG','HOẶC GIẾNG TRỜI KHÔNG?');drawCta(t);drawCaption(cap,TEAL);}
  return c.toDataURL('image/jpeg',0.90);
};
</script></body></html>`;
}

async function main(){
  const meta=JSON.parse(fs.readFileSync(SRC_JSON,'utf8'));
  const duration=meta.duration||27.47;
  const ffmpeg=getFfmpegPath();
  const workDir=path.join(os.tmpdir(),`apc-micro6-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir,{recursive:true});
  const audioCopy=path.join(workDir,'orig_audio.m4a');
  const stagePath=path.join(workDir,'stage.html');
  const dbgPort=10130+(process.pid%12);
  const userDataDir=path.join(os.tmpdir(),`apc-micro6-chrome-${process.pid}-${Date.now()}`);

  execFileSync(ffmpeg,['-y','-i',SRC_MP4,'-vn','-acodec','copy',audioCopy],{stdio:'ignore'});
  fs.writeFileSync(stagePath,buildHtml(meta),'utf8');

  const chrome=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--remote-debugging-port=${dbgPort}`,`--user-data-dir=${userDataDir}`,'about:blank'],{stdio:'ignore'});
  try{
    const cdp=new CDP(await waitForDebugger(dbgPort));
    await cdp.ready;await cdp.send('Page.enable');await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,deviceScaleFactor:1,mobile:false});
    await cdp.send('Page.navigate',{url:'file:///'+stagePath.replace(/\\/g,'/')});
    await sleep(350);

    const qaDir=path.join(OUT_DIR,'microclimate-v6-qa');fs.mkdirSync(qaDir,{recursive:true});
    for(const [i,b] of meta.timeline.entries()){
      const mid=((b.start+b.end)/2).toFixed(2);
      const r=await cdp.send('Runtime.evaluate',{expression:`window.__renderFrame(${mid})`,returnByValue:true});
      fs.writeFileSync(path.join(qaDir,`0${i+1}-${b.id}.jpg`),Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length),'base64'));
    }

    const fps=30,totalFrames=Math.ceil(duration*fps);
    const ff=spawn(ffmpeg,['-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-i',audioCopy,'-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart','-shortest',OUT_MP4],{stdio:['pipe','ignore','pipe']});
    for(let f=0;f<totalFrames;f++){
      const r=await cdp.send('Runtime.evaluate',{expression:`window.__renderFrame(${(f/fps).toFixed(4)})`,returnByValue:true});
      const buf=Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length),'base64');
      if(!ff.stdin.write(buf))await new Promise((res)=>ff.stdin.once('drain',res));
    }
    ff.stdin.end();
    await new Promise((res,rej)=>ff.on('close',(code)=>code===0?res():rej(new Error(`ffmpeg ${code}`))));
    cdp.close();
    console.log(`[microclimate-v6] DONE -> ${path.relative(ROOT,OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size/1048576).toFixed(2)} MB)`);
  }finally{
    chrome.kill();
    try{fs.rmSync(workDir,{recursive:true,force:true});}catch{}
    try{fs.rmSync(userDataDir,{recursive:true,force:true});}catch{}
  }
}
main().catch((e)=>{console.error('[microclimate-v6 ERROR]',e);process.exit(1);});
