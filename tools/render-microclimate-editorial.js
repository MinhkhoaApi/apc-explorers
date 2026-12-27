#!/usr/bin/env node
/* APC Design Hub: Microclimate Natural Cooling Explainer — microclimate-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 4 user-uploaded reference visuals:
   1) Radiation/heat-flux physics (shortwave/longwave arrows, sealed surface heating, evapotranspiration).
   2) Top-down wind-shaping tree canopies channeling bold blue prevailing breeze arrows.
   3) Clean editorial X vs Checkmark architectural comparison panels on warm paper.
   4) Before/After natural cooling cross-section (sun bouncing off hot stone vs water body evaporative mist
      + stack-effect ribbon rising through the house).
   Zero human icons (strictly architectural clarity).
   PRESERVES the exact verbatim Vietnamese audio track & pacing from microclimate-v2-vi.mp4 (zero drift!).
   Outputs strictly to tools/pilot-sections/microclimate-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'microclimate-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'microclimate-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'microclimate-v3-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#FAF7F0;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const BG='#FAF7F0', INK='#1E293B', SLATE='#475569';
const BLUE='#0284C7', CYAN='#06B6D4', AMBER='#D97706', GOLD='#F59E0B';
const RED='#DC2626', GREEN='#16A34A', OLIVE='#5A7D43', TEAL='#0F766E';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=7,hl=18){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function drawSun(cx,cy,r,t){
  ctx.save();ctx.translate(cx,cy);ctx.rotate(t*0.32);ctx.strokeStyle=GOLD;ctx.lineWidth=5;ctx.lineCap='round';
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.cos(a)*(r+7),Math.sin(a)*(r+7));ctx.lineTo(Math.cos(a)*(r+24),Math.sin(a)*(r+24));ctx.stroke();}
  ctx.fillStyle='#FACC15';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawWavyUp(x,yBot,h,t,col,phase=0){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=4.5;ctx.lineCap='round';ctx.beginPath();
  for(let i=0;i<=18;i++){const u=i/18,yy=yBot-u*h,xx=x+Math.sin(u*10-t*5+phase)*8;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}
  ctx.stroke();arrow(x+Math.sin(10-t*5+phase)*8,yBot-h+10,x+Math.sin(10-t*5+phase)*8,yBot-h-14,col,4.5,12);ctx.restore();
}
function drawCanopy(cx,cy,r,t,phase=0){
  const sw=Math.sin(t*1.8+phase)*3;
  ctx.save();ctx.translate(cx+sw,cy);
  ctx.fillStyle='rgba(30,41,59,0.12)';ctx.beginPath();ctx.arc(8,10,r,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=OLIVE;ctx.strokeStyle=INK;ctx.lineWidth=2.5;
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#769F58';ctx.beginPath();ctx.arc(-r*0.25,-r*0.2,r*0.45,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function drawHouseCutaway(x,y,w,h){
  ctx.save();
  /* Pitched roof */
  ctx.fillStyle='#D6B48A';ctx.strokeStyle=INK;ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(x-28,y+65);ctx.lineTo(x+w/2,y);ctx.lineTo(x+w+28,y+65);ctx.closePath();ctx.fill();ctx.stroke();
  /* Walls & light interior */
  ctx.fillStyle='#FEF9EF';ctx.fillRect(x,y+65,w,h-65);ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(x,y+65,w,h-65);
  /* Subtle tile grid */
  ctx.strokeStyle='rgba(30,41,59,0.06)';ctx.lineWidth=1.2;
  for(let gx=x+40;gx<x+w;gx+=40){ctx.beginPath();ctx.moveTo(gx,y+65);ctx.lineTo(gx,y+h);ctx.stroke();}
  for(let gy=y+105;gy<y+h;gy+=40){ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x+w,gy);ctx.stroke();}
  /* Slab base */
  ctx.fillStyle='#94A3B8';ctx.fillRect(x-18,y+h,w+36,26);ctx.strokeRect(x-18,y+h,w+36,26);
  /* High exhaust window LEFT & low intake window RIGHT */
  ctx.fillStyle='#BAE6FD';ctx.fillRect(x-6,y+120,16,95);ctx.strokeRect(x-6,y+120,16,95);
  ctx.fillRect(x+w-10,y+h-155,16,120);ctx.strokeRect(x+w-10,y+h-155,16,120);
  ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(30,41,59,0.045)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?GREEN:BLUE);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · LÒ NƯỚNG SÂN TRONG', RED],
    mistake:['✗ ĐÁ KÍN TÍCH NHIỆT 42°C', RED],
    step1:['BƯỚC 1: MẶT NƯỚC ĐẦU GIÓ', BLUE],
    step2:['BƯỚC 2: BÓNG CÂY & DÀN LEO', OLIVE],
    compare:['BƯỚC 3: GIẢM 3–4°C TỰ NHIÊN', GREEN],
    cta:['APC DESIGN HUB', '#C8191E']
  };
  const pm=pills[bid]||pills.hook;
  rr(64,46,455,50,25);ctx.fillStyle=pm[1];ctx.fill();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(pm[0],291,78);
  rr(720,46,296,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('VI KHÍ HẬU · @apcdesignhub',868,78);
  const heads={
    hook:['TẠI SAO SÂN TRONG NHÀ', 'LẠI NÓNG NHƯ LÒ NƯỚNG?'],
    mistake:['ĐÁ KÍN GIỮA 4 BỨC TƯỜNG', 'PHẢN NHIỆT 40–60°C VÀO PHÒNG'],
    step1:['MẶT NƯỚC ĐẦU HƯỚNG GIÓ', 'LÀM MÁT BẰNG BAY HƠI'],
    step2:['BÓNG CÂY & DÀN DÂY LEO', 'ĐIỀU HƯỚNG GIÓ MÁT XUYÊN NHÀ'],
    compare:['HẠ 3–4°C TỰ NHIÊN', 'KHÔNG TỐN THÊM TIỀN ĐIỆN'],
    cta:['LÀM MÁT TỰ NHIÊN', 'THIẾT KẾ VI KHÍ HẬU XANH']
  };
  const ls=heads[bid]||heads.hook;
  ctx.font='900 48px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=i===0?INK:(bid==='hook'||bid==='mistake'?RED:(bid==='step1'?BLUE:TEAL));
    ctx.fillText(s,540,175+i*58);
  });
}
function drawCaption(t){
  let cap='';for(const b of timeline){for(const s of (b.subtitles||[])){if(t>=s.start&&t<=s.end)cap=s.caption;}}
  if(!cap)return;ctx.font='900 38px "Segoe UI",Arial,sans-serif';
  const w=Math.min(920,ctx.measureText(cap).width+80),h=82,x=540-w/2,y=1765;
  ctx.save();rr(x,y,w,h,41);ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle=CYAN;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,y+54);ctx.restore();
}

/* [00:00.3–00:08.94] BEFORE Natural Cooling Cross-Section (exact @07sketches Reference 4 style!) */
function drawHookMistake(t){
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.stroke();ctx.clip();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='left';ctx.fillText('✗ TRƯỚC: ĐÁ KÍN TÍCH NHIỆT · BỨC XẠ DỘI NGƯỢC',96,352);
  drawSun(865,455,48,t);
  drawHouseCutaway(135,580,350,430);
  /* Sealed hot stone pavement */
  ctx.fillStyle='#94A3B8';ctx.fillRect(485,1010,490,34);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(485,1010,490,34);
  ctx.fillStyle='#E7DEC8';ctx.fillRect(64,1044,952,120);
  /* Harsh shortwave sun ray reflecting STRAIGHT into house! */
  arrow(825,525,610,1005,GOLD,8,20);
  arrow(610,1005,405,805,AMBER,8,20);
  /* Wavy 40-60°C longwave red heat-flux arrows rising off pavement! */
  for(let i=0;i<5;i++)drawWavyUp(560+i*85,998,105,t,RED,i*0.9);
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('NHIỆT 40–60°C BỐC LÊN',745,860);
  /* Pulsing red X warning */
  const p=1+0.1*Math.sin(t*9);ctx.save();ctx.translate(310,1135);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 46px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('✗',0,16);ctx.restore();
  rr(125,1235,830,155,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 29px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('⚠ TÚI KHÍ NÓNG QUẨN KÍN GIỮA 4 BỨC TƯỜNG',540,1302);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#7F1D1D';ctx.fillText('Bức xạ phản ngược khiến trong nhà oi bức suốt trưa',540,1350);
  ctx.restore();
}

/* [00:08.94–00:13.21] Bước 1: Upwind Water Feature + Evaporative Cooling Mist */
function drawStep1(lt,t){
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=5;ctx.stroke();ctx.clip();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='left';ctx.fillText('BƯỚC 1 · ĐẶT MẶT NƯỚC NGAY ĐẦU HƯỚNG GIÓ',96,352);
  drawSun(865,455,48,t);
  drawHouseCutaway(135,580,350,430);
  /* Recessed cool water body on RIGHT (upwind edge!) */
  ctx.fillStyle='#E7DEC8';ctx.fillRect(64,1010,952,190);
  ctx.fillStyle='#38BDF8';ctx.fillRect(545,1010,360,125);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(545,1010,360,125);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('MẶT NƯỚC ĐẦU GIÓ',725,1082);
  /* Evaporative cool air wavy cyan arrows rising! */
  for(let i=0;i<5;i++)drawWavyUp(590+i*68,1002,95,t,CYAN,i*0.8);
  /* Curved blue cooling wind ribbon sweeping over water -> into house -> up stack effect! */
  ctx.save();ctx.strokeStyle=BLUE;ctx.lineWidth=22;ctx.lineCap='round';ctx.globalAlpha=0.25;
  ctx.beginPath();ctx.moveTo(860,825);ctx.quadraticCurveTo(640,720,485,900);ctx.quadraticCurveTo(260,960,120,740);ctx.stroke();ctx.restore();
  for(let i=0;i<3;i++){const q=(t*0.55+i*0.33)%1;arrow(lerp(820,470,q),lerp(810,880,q),lerp(760,415,q),lerp(825,895,q),BLUE,8,16);}
  arrow(130,765,130,540,TEAL,9,20);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('HIỆU ỨNG',135,485);ctx.fillText('ỐNG KHÓI',135,515);
  rr(125,1235,830,155,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 29px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('✓ HƠI NƯỚC HÚT NHIỆT, LÀM MÁT GIÓ VÀO NHÀ',540,1302);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Không khí khô nóng đi qua mặt nước mát dịu tức thì',540,1350);
  ctx.restore();
}

/* [00:13.21–00:18.36] Bước 2: Top-Down Wind-Shaping Tree Canopies (exact @07sketches Reference 2!) */
function drawStep2(lt,t){
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=OLIVE;ctx.lineWidth=5;ctx.stroke();ctx.clip();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=OLIVE;ctx.textAlign='left';ctx.fillText('BƯỚC 2 · MẶT BẰNG CÂY XANH & DÀN LEO DẪN GIÓ',96,352);
  /* Warm subtle ground wash around courtyard */
  rr(120,425,840,730,30);ctx.fillStyle='#F5EFE4';ctx.fill();
  /* House roof plan on RIGHT */
  ctx.fillStyle='#8D6E63';ctx.fillRect(625,525,220,515);ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(625,525,220,515);
  ctx.beginPath();ctx.moveTo(735,525);ctx.lineTo(735,1040);ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('MÁI',735,770);ctx.fillText('NHÀ',735,805);
  /* Courtyard blue water pool strip */
  rr(455,610,120,340,16);ctx.fillStyle='#38BDF8';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  /* Lush olive-green funneling tree rows (top & bottom!) */
  [[210,490],[320,470],[435,485],[220,1075],[335,1090],[455,1070]].forEach(([tx,ty],i)=>drawCanopy(tx,ty,58,t,i));
  /* Bold animated blue prevailing wind arrows channeled cleanly into courtyard & house! */
  for(let i=0;i<4;i++){
    const wy=600+i*120, q=(t*0.75+i*0.22)%1;
    arrow(lerp(95,380,q),wy,lerp(185,495,q),wy,CYAN,10,20);
  }
  arrow(495,780,625,780,BLUE,10,20);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('GIÓ CHỦ ĐẠO',245,570);
  rr(125,1235,830,155,20);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 29px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ TÁN CÂY DẪN LUỒNG GIÓ MÁT XUYÊN PHÒNG',540,1302);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Dàn dây leo che bóng vách, triệt tiêu bức xạ nắng',540,1350);
  ctx.restore();
}

/* [00:18.36–00:23.17] Bước 3: -3 to -4°C Temperature Drop Gauge + Before/After Bars */
function drawCompare(lt){
  const p=ease(lt/0.75);
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('BƯỚC 3 · HIỆU QUẢ VI KHÍ HẬU TỰ NHIÊN',540,368);
  rr(200,420,680,160,26);ctx.fillStyle='#DCFCE7';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 66px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('–' + (3+p).toFixed(1) + '°C',540,515);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('0 ĐỒNG TIỀN ĐIỆN THÊM · MÁT TỰ NHIÊN CẢ NGÀY',540,558);
  const bars=[
    ['NHIỆT ĐỘ SÂN TRONG', 42, 34, '°C', 46, RED, BLUE],
    ['ĐỘ ẨM THOẢI MÁI', 28, 76, '%', 100, AMBER, GREEN],
    ['TIẾT KIỆM ĐIỆN LÀM MÁT', 20, 88, '%', 100, SLATE, TEAL]
  ];
  bars.forEach((m,i)=>{
    const y=645+i*250;
    rr(110,y,860,205,20);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2.5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(m[0],145,y+52);
    rr(145,y+80,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+80,Math.max(14,(m[1]/m[4])*510*p),38,10);ctx.fillStyle=m[5];ctx.fill();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m[5];ctx.fillText('✗ Trước: '+Math.round(m[1]*p)+m[3],680,y+108);
    rr(145,y+134,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+134,Math.max(14,(m[2]/m[4])*510*p),38,10);ctx.fillStyle=m[6];ctx.fill();
    ctx.fillStyle=m[6];ctx.fillText('✓ Sau: '+Math.round(m[2]*p)+m[3],680,y+162);
  });
  ctx.restore();
}

/* [00:23.17–00:27.47] End Card keeping the natural cooling cutaway unobstructed above */
function drawEndCard(t){
  ctx.save();rr(64,295,952,720,24);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();ctx.clip();
  drawSun(865,425,38,t);
  drawHouseCutaway(135,455,310,350);
  ctx.fillStyle='#38BDF8';ctx.fillRect(515,805,340,90);
  for(let i=0;i<4;i++)drawWavyUp(560+i*80,795,70,t,CYAN,i*0.8);
  for(let i=0;i<3;i++){const q=(t*0.6+i*0.33)%1;arrow(lerp(810,450,q),670,lerp(750,390,q),670,BLUE,8,16);}
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('MẶT NƯỚC + BÓNG CÂY → GIẢM 3–4°C',540,955);
  ctx.restore();
  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,650,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1115,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1181);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1164);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1208);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Kiến trúc sinh khí hậu & làm mát tự nhiên',540,1298);
  ctx.save();ctx.translate(540,1405);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1518,830,115,18);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Nhà bạn có sân trong hoặc giếng trời không?',540,1585);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook'||b.id==='mistake')drawHookMistake(t);
  else if(b.id==='step1')drawStep1(lt,t);
  else if(b.id==='step2')drawStep2(lt,t);
  else if(b.id==='compare')drawCompare(lt);
  else drawEndCard(t);
  drawCaption(t);
  return c.toDataURL('image/jpeg',0.90);
};
</script></body></html>`;
}

async function main() {
  const meta = JSON.parse(fs.readFileSync(SRC_JSON, 'utf8'));
  const { duration } = meta;
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-micro3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 9994 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-micro3-chrome-${process.pid}-${Date.now()}`);

  execFileSync(ffmpeg, ['-y', '-i', SRC_MP4, '-vn', '-acodec', 'copy', audioCopy], { stdio: 'ignore' });
  fs.writeFileSync(stagePath, buildHtml(meta), 'utf8');

  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${userDataDir}`, 'about:blank'], { stdio: 'ignore' });
  try {
    const cdp = new CDP(await waitForDebugger(dbgPort));
    await cdp.ready; await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: 'file:///' + stagePath.replace(/\\/g, '/') });
    await sleep(350);

    const fps = 30, totalFrames = Math.ceil(duration * fps);
    const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-i', audioCopy, '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', '-shortest', OUT_MP4], { stdio: ['pipe', 'ignore', 'pipe'] });
    for (let f = 0; f < totalFrames; f++) {
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${(f / fps).toFixed(4)})`, returnByValue: true });
      const buf = Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64');
      if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (code) => code === 0 ? res() : rej(new Error(`ffmpeg ${code}`))));
    cdp.close();
    console.log(`[microclimate-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[microclimate-v3 ERROR]', e); process.exit(1); });
