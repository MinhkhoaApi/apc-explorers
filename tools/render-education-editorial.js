#!/usr/bin/env node
/* APC Design Hub: Editorial Upgrade — education-v3-vi.mp4 (9:16, vi, 30fps).
   Inspired by warm architectural editorial diagrams:
   - Warm cream paper (#FAF5EA), crisp dark-ink linework (#24201C), callout leaders,
     numbered badges, mini floor-plan & cross-section insets.
   - Golden/Amber = useful daylight & ceiling bounce
   - Slate/Shadow overlay = glare / hand shadow / poor layout
   - Teal/Blue-gray = natural cross-ventilation
   - Warm Neutral = 300-lux balanced lighting
   - PRESERVES the exact verbatim Vietnamese audio track & pacing from education-v2-vi.mp4 (zero drift!).
   - Outputs strictly to tools/pilot-sections/education-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'education-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'education-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'education-v3-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#FAF5EA;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const INK = '#24201C', PAPER = '#FAF5EA', PAPER2 = '#F2EBDC';
const AMBER = '#D97706', GOLD = '#F59E0B', TEAL = '#0F766E', TEAL2 = '#14B8A6';
const SLATE = '#475569', RED = '#B91C1C';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=5,hl=18){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function leader(x1,y1,x2,y2,txt,align='left',col=INK,alpha=1){
  if(alpha<=0.02)return;ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=INK;ctx.lineWidth=2.2;
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.fillStyle=AMBER;ctx.beginPath();ctx.arc(x1,y1,5.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign=align;
  ctx.fillText(txt,align==='left'?x2+10:(align==='right'?x2-10:x2),y2+(align==='center'?-10:7));ctx.restore();
}
function hatchDiag(x,y,w,h,step=14,col='rgba(36,32,28,0.12)'){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.strokeStyle=col;ctx.lineWidth=1.4;
  for(let i=-h;i<w+h;i+=step){ctx.beginPath();ctx.moveTo(x+i,y);ctx.lineTo(x+i+h,y+h);ctx.stroke();}ctx.restore();
}
function badge(n,x,y,col){
  ctx.save();ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
  ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText(String(n),x,y+8);ctx.restore();
}
function drawPaperBg(bi,prog,bid){
  ctx.fillStyle=PAPER;ctx.fillRect(0,0,1080,1920);
  /* Subtle warm architectural drafting grid */
  ctx.strokeStyle='rgba(36,32,28,0.055)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  /* Editorial sheet outer border */
  ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(26,26,1028,1868);
  ctx.strokeStyle='rgba(36,32,28,0.25)';ctx.lineWidth=1.2;ctx.strokeRect(36,36,1008,1848);
  /* Top progress bar */
  ctx.fillStyle=PAPER2;ctx.fillRect(36,36,1008,9);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?TEAL:AMBER);
  ctx.fillRect(36,36,1008*((bi+prog)/timeline.length),9);
  /* Top editorial masthead */
  const pillMap={
    hook:['01 · HIỆN TRẠNG', RED],
    mistake:['✗ VẤN ĐỀ THƯỜNG GẶP', RED],
    step1:['BƯỚC 1 · ÁNH SÁNG TRÁI', AMBER],
    step2:['BƯỚC 2 · GIÓ & 300 LUX', TEAL],
    compare:['BƯỚC 3 · HIỆU QUẢ', TEAL],
    cta:['APC DESIGN HUB', '#C8191E']
  };
  const pm=pillMap[bid]||pillMap.hook;
  rr(64,66,340,46,23);ctx.fillStyle=pm[1];ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.stroke();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(pm[0],234,96);
  ctx.font='800 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.textAlign='right';
  ctx.fillText('TCVN 8793  ·  @apcdesignhub',1016,96);

  /* Crisp dark-ink editorial title */
  const titles={
    hook:['CỬA SỔ ĐẶT SAI BÊN', 'NÓNG CHÓI & MỎI MẮT'],
    mistake:['BÓNG TAY CHE KÍN VỞ', 'DO ÁNH SÁNG CHIẾU PHẢI'],
    step1:['MỞ CỬA SỔ BÊN TRÁI', 'TỐI THIỂU 20% DIỆN TÍCH SÀN'],
    step2:['CỬA GIÓ CAO ĐỐI DIỆN', 'BÙ SÁNG ĐỀU 300 LUX'],
    compare:['LỚP HỌC KHÔNG BÓNG ĐỔ', 'MẮT DỊU · TẬP TRUNG CAO'],
    cta:['THIẾT KẾ CHUẨN KỸ THUẬT', 'BẢO VỆ THỊ LỰC HỌC SINH']
  };
  const ls=titles[bid]||titles.hook;
  ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=i===0?INK:(bid==='hook'||bid==='mistake'?RED:(bid==='step1'?AMBER:TEAL));
    ctx.fillText(s,540,185+i*58);
  });
}

function drawCaption(t){
  let cap='';for(const b of timeline){for(const s of (b.subtitles||[])){if(t>=s.start&&t<=s.end)cap=s.caption;}}
  if(!cap)return;
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';
  const w=Math.min(920,ctx.measureText(cap).width+76),h=80,x=540-w/2,y=1765;
  ctx.save();rr(x,y,w,h,40);ctx.fillStyle=INK;ctx.fill();
  ctx.strokeStyle=GOLD;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle='#FFFDF7';ctx.textAlign='center';ctx.fillText(cap,540,y+52);ctx.restore();
}

/* [00:00–00:08.7] Editorial Split View: Bad right-side window + Animated Hand Shadow over Notebook! */
function drawHookProblem(bid,lt,t){
  const isMistake=bid==='mistake';
  const p=ease(lt/0.55);
  /* Upper card: Architectural classroom section showing harsh right glare */
  ctx.save();rr(64,300,952,580,22);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();ctx.clip();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.textAlign='left';ctx.fillText('MẶT CẮT LỚP HỌC · CỬA SỔ ĐẶT SAI BÊN',96,342);
  /* Classroom box */
  ctx.fillStyle='#F1F5F9';ctx.fillRect(140,415,780,385);
  ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(140,415,780,385);
  /* Concrete floor slab */
  hatchDiag(140,775,780,25,12,'rgba(36,32,28,0.18)');
  /* Harsh amber sun outside RIGHT window */
  ctx.save();ctx.translate(970,455);ctx.rotate(t*0.35);ctx.strokeStyle=AMBER;ctx.lineWidth=4;
  for(let i=0;i<10;i++){const a=i*Math.PI/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*28,Math.sin(a)*28);ctx.lineTo(Math.cos(a)*42,Math.sin(a)*42);ctx.stroke();}
  ctx.fillStyle=GOLD;ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.fill();ctx.restore();
  /* Wrong window on RIGHT wall */
  ctx.fillStyle='#FDE68A';ctx.fillRect(908,495,24,185);ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.strokeRect(908,495,24,185);
  /* Harsh golden glare beam plunging onto desk */
  const gl=ctx.createLinearGradient(908,520,340,765);
  gl.addColorStop(0,'rgba(245,158,11,0.52)');gl.addColorStop(1,'rgba(245,158,11,0.08)');
  ctx.fillStyle=gl;ctx.beginPath();ctx.moveTo(908,495);ctx.lineTo(310,775);ctx.lineTo(660,775);ctx.lineTo(908,680);ctx.closePath();ctx.fill();
  /* Slate shadow zone on left desk */
  ctx.fillStyle='rgba(71,85,105,0.34)';ctx.fillRect(142,418,220,356);
  /* Desks inside */
  [260,500,720].forEach(dx=>{ctx.fillStyle='#CBD5E1';ctx.fillRect(dx,715,115,14);ctx.fillRect(dx+12,729,8,46);ctx.fillRect(dx+95,729,8,46);});
  leader(915,540,700,455,'Cửa sổ bên phải / sau bảng','right',RED,1);
  ctx.restore();

  /* Lower card: Close-up Open Notebook + Animated Translucent Hand Shadow! */
  ctx.save();rr(64,915,952,795,22);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();ctx.clip();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='left';ctx.fillText('✗ CẬN CẢNH TRANG VỞ · BÓNG TAY CHE KÍN CHỮ',96,962);
  /* Desk wood warm surface */
  ctx.fillStyle='#E7DEC8';ctx.fillRect(64,995,952,715);
  /* Open notebook */
  rr(190,1085,680,450,14);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(530,1085);ctx.lineTo(530,1535);ctx.stroke();
  /* Ruled notebook lines */
  ctx.strokeStyle='rgba(148,163,184,0.45)';ctx.lineWidth=2;
  for(let y=1145;y<1490;y+=38){ctx.beginPath();ctx.moveTo(225,y);ctx.lineTo(500,y);ctx.moveTo(560,y);ctx.lineTo(835,y);ctx.stroke();}
  /* Right-side glare arrows sweeping onto hand */
  for(let i=0;i<3;i++){const q=(t*0.7+i*0.33)%1;arrow(lerp(980,760,q),1050+i*65,lerp(920,690,q),1085+i*65,AMBER,6,15);}
  /* Animated translucent slate hand-shadow sweeping over the writing page! */
  const sx=isMistake?lerp(660,360,0.5+0.4*Math.sin(t*1.6)):490+Math.sin(t*1.2)*45;
  ctx.save();ctx.translate(sx,1310);ctx.rotate(-0.22);
  ctx.fillStyle='rgba(30,41,59,0.42)';
  ctx.beginPath();ctx.ellipse(0,0,175,115,0,0,Math.PI*2);ctx.fill();
  ctx.fillRect(70,-38,240,84);
  ctx.restore();
  /* Warning pill */
  rr(180,1575,720,76,18);ctx.fillStyle='#FEE2E2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';
  ctx.fillText('⚠ MẮT ĐIỀU TIẾT GẮT → MỎI MẮT, CẬN THỊ',540,1623);
  ctx.restore();
}

/* [00:08.7–00:13.7] Bước 1: Left-Window Floor Plan & Section Inset + 20% Area Gauge */
function drawStep1(lt,t){
  const p=ease(lt/0.65);
  ctx.save();rr(64,300,952,700,22);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='left';ctx.fillText('MẶT BẰNG CHUẨN · CỬA SỔ ĐẶT BÊN TRÁI NGƯỜI VIẾT',96,342);
  /* Classroom floor plan */
  ctx.fillStyle='#FFFFFF';ctx.fillRect(190,395,700,520);ctx.strokeStyle=INK;ctx.lineWidth=6;ctx.strokeRect(190,395,700,520);
  /* Chalkboard top */
  ctx.fillStyle=TEAL;ctx.fillRect(365,402,350,24);ctx.font='800 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('BẢNG LỚP HỌC',540,455);
  /* Main LEFT window bank highlighted in Golden/Amber! */
  ctx.fillStyle=GOLD;ctx.fillRect(178,485,26,350);ctx.strokeStyle=INK;ctx.lineWidth=3.5;ctx.strokeRect(178,485,26,350);
  /* Soft golden daylight wash flowing cleanly LEFT -> RIGHT across all desks */
  const wg=ctx.createLinearGradient(204,660,860,660);
  wg.addColorStop(0,'rgba(245,158,11,0.45)');wg.addColorStop(0.55,'rgba(253,230,138,0.22)');wg.addColorStop(1,'rgba(253,230,138,0.03)');
  ctx.fillStyle=wg;ctx.fillRect(204,485,680,350);
  /* Desks facing board */
  for(let r=0;r<2;r++)for(let cl=0;cl<3;cl++){
    const dx=290+cl*185, dy=535+r*165;
    ctx.fillStyle='#FFFDF7';ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.fillRect(dx,dy,115,62);ctx.strokeRect(dx,dy,115,62);
    /* Open bright notebook icon (NO shadow!) */
    ctx.fillStyle='#FEF3C7';ctx.fillRect(dx+28,dy+16,58,30);
  }
  /* Animated daylight streamlines */
  for(let i=0;i<3;i++){const q=(t*0.65+i*0.33)%1;arrow(lerp(115,310,q),545+i*125,lerp(165,420,q),545+i*125,AMBER,6,14);}
  badge(1,191,485,AMBER);
  leader(191,835,440,955,'Cửa sổ chính bên trái tay viết','left',AMBER,1);
  ctx.restore();

  /* Lower card: Cross-section inset + Animated 20% Floor Area Gauge */
  ctx.save();rr(64,1035,952,675,22);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';
  ctx.fillText('TỶ LỆ DIỆN TÍCH CỬA SỔ / DIỆN TÍCH SÀN (TCVN 8793)',540,1105);
  /* Animated gauge bar filling to 20% target */
  rr(125,1165,830,86,18);ctx.fillStyle='#E2E8F0';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  const pct=lerp(0,22,p);
  rr(129,1169,(pct/30)*822,78,14);ctx.fillStyle=GOLD;ctx.fill();
  /* 20% dashed threshold line */
  const tx=129+(20/30)*822;
  ctx.save();ctx.setLineDash([8,6]);ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(tx,1142);ctx.lineTo(tx,1282);ctx.stroke();ctx.restore();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText(Math.round(pct)+'% SÀN',320,1223);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('NGƯỠNG CHUẨN ≥ 20%',tx,1315);
  /* Mini editorial note box */
  rr(125,1375,830,275,18);ctx.fillStyle='#FEF3C7';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';
  ctx.fillText('✓ VÌ SAO PHẢI LẤY SÁNG BÊN TRÁI?',165,1445);
  ctx.font='700 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('• Đa số học sinh viết bằng tay phải.',165,1505);
  ctx.fillText('• Ánh sáng chiếu từ trái triệt tiêu hoàn toàn',165,1555);
  ctx.fillText('  bóng tay che kín trang vở khi ghi chép.',165,1595);
  ctx.restore();
}

/* [00:13.7–00:18.4] Bước 2: Clerestory High Vent + Ceiling Light-Shelf Bounce + 300 Lux Warm-White */
function drawStep2(lt,t){
  ctx.save();rr(64,300,952,1410,22);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='left';
  ctx.fillText('MẶT CẮT PHỐI HỢP · PHẢN XẠ TRẦN & THÔNG GIÓ CHÉO',96,346);
  /* Classroom section frame */
  ctx.fillStyle='#FFFDF7';ctx.fillRect(140,460,800,660);
  ctx.strokeStyle=INK;ctx.lineWidth=6;ctx.strokeRect(140,460,800,660);
  hatchDiag(140,1090,800,30,14,'rgba(36,32,28,0.18)');
  /* Ceiling slab with warm-white 300 lux LED strip */
  ctx.fillStyle='#E7DEC8';ctx.fillRect(140,428,800,32);hatchDiag(140,428,800,32,12,'rgba(36,32,28,0.2)');
  /* Balanced warm-white 300 lux ceiling wash */
  const lg=ctx.createLinearGradient(540,460,540,1080);
  lg.addColorStop(0,'rgba(253,230,138,0.45)');lg.addColorStop(1,'rgba(255,253,247,0.04)');
  ctx.fillStyle=lg;ctx.fillRect(144,464,792,622);
  /* LED fixtures */
  [360,720].forEach(lx=>{ctx.fillStyle='#FDE68A';ctx.fillRect(lx-80,462,160,16);ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.strokeRect(lx-80,462,160,16);});
  /* LEFT Window + Light Shelf bouncing daylight UP onto the ceiling! */
  ctx.fillStyle=GOLD;ctx.fillRect(128,620,26,315);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(128,620,26,315);
  ctx.fillStyle=INK;ctx.fillRect(140,700,145,18); // Light shelf!
  /* Animated ceiling bounce sunbeam */
  const q1=(t*0.65)%1;
  arrow(65,675,235,698,AMBER,6,14);
  arrow(235,698,530,480,GOLD,6,14);
  arrow(530,480,715,820,'rgba(217,119,6,0.65)',5,14);
  ctx.fillStyle=GOLD;ctx.beginPath();ctx.arc(lerp(235,530,q1),lerp(698,480,q1),7,0,Math.PI*2);ctx.fill();
  /* RIGHT Clerestory High Vent (teal cross-breeze streamlines!) */
  ctx.fillStyle=TEAL2;ctx.fillRect(928,505,24,135);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(928,505,24,135);
  for(let i=0;i<3;i++){
    const q=(t*0.6+i*0.33)%1;
    const ax=lerp(185,945,q), ay=lerp(810,565,q)+Math.sin(q*6+i)*18;
    arrow(ax,ay,Math.min(1005,ax+72),ay-18,TEAL,6,15);
  }
  /* Desks inside */
  [260,500,720].forEach(dx=>{ctx.fillStyle='#E2E8F0';ctx.fillRect(dx,1025,115,16);ctx.fillRect(dx+12,1041,8,48);ctx.fillRect(dx+95,1041,8,48);});
  badge(2,940,505,TEAL);
  leader(220,718,220,1225,'Tấm phản xạ ánh sáng trần (Light-shelf)','left',AMBER,1);
  leader(928,565,670,1225,'Ô gió cao thông gió chéo','left',TEAL,1);

  /* Balanced 300 LUX warm-white badge card */
  rr(125,1315,830,185,20);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 42px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('☀ 300 LUX · CÂN BẰNG ẤM DỊU',540,1395);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Không chói màn hình bảng · Đẩy khí nóng CO₂ ra khỏi lớp',540,1452);
  /* Editorial summary note */
  rr(125,1535,830,120,18);ctx.fillStyle='#FEF3C7';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;
  ctx.fillText('✓ Gió tươi xuyên phòng + ánh sáng gián tiếp dịu mắt cả ngày',540,1605);
  ctx.restore();
}

/* [00:18.4–00:22.4] Bước 3: Shadow-free Classroom Cutaway + Eye-strain drops / Focus rises */
function drawStep3(lt){
  const p=ease(lt/0.75);
  ctx.save();rr(64,300,952,1410,22);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='left';
  ctx.fillText('KẾT QUẢ SAU NÂNG CẤP · LỚP HỌC KHÔNG BÓNG ĐỔ',96,346);
  /* Clean shadow-free desks preview */
  ctx.fillStyle='#F0FDFA';rr(110,390,860,340,18);ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  [215,470,725].forEach(dx=>{
    rr(dx,470,150,155,12);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='rgba(148,163,184,0.4)';for(let y=510;y<600;y+=24){ctx.beginPath();ctx.moveTo(dx+20,y);ctx.lineTo(dx+130,y);ctx.stroke();}
    ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('✓ SÁNG RÕ',dx+75,668);
  });
  /* Animated Metrics */
  const metrics=[
    ['ĐỘ MỎI MẮT HỌC SINH', 88, 18, '%', RED, TEAL],
    ['MỨC ĐỘ TẬP TRUNG', 48, 95, '%', AMBER, TEAL],
    ['ĐỘ ĐỀU ÁNH SÁNG (300 LUX)', 35, 94, '%', SLATE, GOLD]
  ];
  metrics.forEach((m,i)=>{
    const y=790+i*245;
    rr(110,y,860,200,18);ctx.fillStyle='#FAF5EA';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(m[0],145,y+52);
    /* Before bar */
    rr(145,y+80,520,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();
    rr(145,y+80,Math.max(14,(m[1]/100)*520*p),38,10);ctx.fillStyle=SLATE;ctx.fill();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Trước: '+Math.round(m[1]*p)+m[3],690,y+108);
    /* After bar */
    rr(145,y+134,520,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();
    rr(145,y+134,Math.max(14,(m[2]/100)*520*p),38,10);ctx.fillStyle=m[5];ctx.fill();
    ctx.fillStyle=m[5]===GOLD?AMBER:m[5];ctx.fillText('Sau: '+Math.round(m[2]*p)+m[3],690,y+162);
  });
  rr(110,1545,860,115,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';
  ctx.fillText('✓ BẢO VỆ THỊ LỰC · HỌC TẬP HIỆU QUẢ HƠN',540,1614);
  ctx.restore();
}

/* [00:22.4–00:26.7] Editorial End Card keeping the classroom illustration unobstructed above! */
function drawEndCard(t){
  /* Upper unobstructed classroom beauty shot */
  ctx.save();rr(64,300,952,720,22);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();ctx.clip();
  ctx.fillStyle=GOLD;ctx.fillRect(110,430,28,430);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(110,430,28,430);
  const wg=ctx.createLinearGradient(138,645,960,645);wg.addColorStop(0,'rgba(245,158,11,0.42)');wg.addColorStop(1,'rgba(255,253,247,0.06)');
  ctx.fillStyle=wg;ctx.fillRect(138,430,830,430);
  [240,490,740].forEach(dx=>{ctx.fillStyle='#FFFFFF';ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.fillRect(dx,630,155,105);ctx.strokeRect(dx,630,155,105);ctx.fillStyle='#FEF3C7';ctx.fillRect(dx+35,655,85,55);});
  for(let i=0;i<3;i++){const q=(t*0.55+i*0.33)%1;arrow(lerp(180,910,q),495+i*42,lerp(240,970,q),495+i*42,TEAL,6,14);}
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('ÁNH SÁNG TRÁI + GIÓ CHÉO + 300 LUX',540,945);
  ctx.restore();

  /* Clean Editorial Follow Card below */
  const p=1+0.038*Math.sin(t*7);
  ctx.save();rr(64,1055,952,650,24);ctx.fillStyle='#FFFDF7';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1168);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1212);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Kiến trúc chuẩn kỹ thuật · Diễn họa dễ hiểu',540,1305);
  ctx.save();ctx.translate(540,1415);ctx.scale(p,p);
  rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1525,830,115,18);ctx.fillStyle='#FEF3C7';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Lớp học chỗ bạn có đủ sáng tự nhiên không?',540,1592);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawPaperBg(bi,prog,b.id);
  if(b.id==='hook'||b.id==='mistake')drawHookProblem(b.id,lt,t);
  else if(b.id==='step1')drawStep1(lt,t);
  else if(b.id==='step2')drawStep2(lt,t);
  else if(b.id==='compare')drawStep3(lt);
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
  const workDir = path.join(os.tmpdir(), `apc-eduv3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 9912 + (process.pid % 80);
  const userDataDir = path.join(os.tmpdir(), `apc-eduv3-chrome-${process.pid}-${Date.now()}`);

  /* Extract EXACT verbatim audio track from education-v2-vi.mp4 (ZERO drift!) */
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
    console.log(`[education-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[education-v3 ERROR]', e); process.exit(1); });
