#!/usr/bin/env node
/* APC Design Hub: Isometric HVAC/Chiller Explainer — mep-hvac-plant-v3-vi.mp4 (9:16, vi, 30fps).
   Inspired by clean warm-offwhite isometric cutaway references:
   - Dual color-coded pipe circuits: Blue/Cyan (chilled water) & Red-orange (condenser heat rejection).
   - Detailed Chiller, Pump, Cooling Tower & AHU modules with crisp dark leader lines.
   - Red/Amber = vibration spikes, rigid-mount shock & condenser loop
   - Blue/Cyan = damped flow & chilled-water loop
   - Green/Teal = 1.2m safe clearance, -70% noise reduction & extended lifespan
   - PRESERVES the exact verbatim Vietnamese audio track & pacing from mep-hvac-plant-v2-vi.mp4 (zero drift!).
   - Outputs strictly to tools/pilot-sections/mep-hvac-plant-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'mep-hvac-plant-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'mep-hvac-plant-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'mep-hvac-plant-v3-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#F7F5F0;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const BG='#F7F5F0', INK='#1E293B', SLATE='#475569';
const BLUE='#0284C7', CYAN='#06B6D4', RED='#DC2626', ORANGE='#EA580C';
const TEAL='#0F766E', GREEN='#16A34A', AMBER='#D97706';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=18){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function leader(x1,y1,x2,y2,txt,align='left',col=INK){
  ctx.save();ctx.strokeStyle=INK;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.fillStyle=BLUE;ctx.beginPath();ctx.arc(x1,y1,5.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign=align;
  ctx.fillText(txt,align==='left'?x2+10:(align==='right'?x2-10:x2),y2+(align==='center'?-10:7));ctx.restore();
}
function isoBox(x,y,w,d,h,cTop,cLeft,cRight){
  ctx.save();
  /* Isometric projection helpers (2:1 angle) */
  const wx=w*0.86, wy=w*0.42, dx=-d*0.86, dy=d*0.42;
  // Top face
  ctx.fillStyle=cTop;ctx.strokeStyle=INK;ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+wx,y+wy-h);ctx.lineTo(x+wx+dx,y+wy+dy-h);ctx.lineTo(x+dx,y+dy-h);ctx.closePath();ctx.fill();ctx.stroke();
  // Left face
  ctx.fillStyle=cLeft;
  ctx.beginPath();ctx.moveTo(x+dx,y+dy-h);ctx.lineTo(x+wx+dx,y+wy+dy-h);ctx.lineTo(x+wx+dx,y+wy+dy);ctx.lineTo(x+dx,y+dy);ctx.closePath();ctx.fill();ctx.stroke();
  // Right face
  ctx.fillStyle=cRight;
  ctx.beginPath();ctx.moveTo(x+wx+dx,y+wy+dy-h);ctx.lineTo(x+wx,y+wy-h);ctx.lineTo(x+wx,y+wy);ctx.lineTo(x+wx+dx,y+wy+dy);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
function drawSpring(x,yTop,yBot,coils=5,col='#D97706'){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(x,yTop);
  const step=(yBot-yTop)/(coils*2);
  for(let i=0;i<coils*2;i++){
    const py=yTop+(i+0.5)*step, px=x+(i%2===0?-18:18);
    ctx.lineTo(px,py);
  }
  ctx.lineTo(x,yBot);ctx.stroke();ctx.restore();
}
function drawPipe(pts,col,w,t,phase=0){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke();
  /* Moving flow dots */
  const seg=pts.length-1, f=((t*0.55+phase)%1)*seg, idx=Math.min(seg-1,Math.floor(f)), u=f-idx;
  const px=lerp(pts[idx][0],pts[idx+1][0],u), py=lerp(pts[idx][1],pts[idx+1][1],u);
  ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(px,py,w*0.42,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(30,41,59,0.05)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?TEAL:BLUE);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · RUNG ỒN KẾT CẤU', RED],
    mistake:['✗ BẮT THẲNG SÀN BTCT', RED],
    step1:['BƯỚC 1: HÀNH LANG ≥ 1,2 M', TEAL],
    step2:['BƯỚC 2: BỆ QUÁN TÍNH + LÒ XO', BLUE],
    compare:['BƯỚC 3: GIẢM 70% RUNG ỒN', GREEN],
    cta:['APC DESIGN HUB', '#C8191E']
  };
  const pm=pills[bid]||pills.hook;
  rr(64,46,435,50,25);ctx.fillStyle=pm[1];ctx.fill();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(pm[0],281,78);
  rr(720,46,296,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('ASHRAE · @apcdesignhub',868,78);
  const heads={
    hook:['VÌ SAO PHÒNG MÁY HVAC', 'RUNG ẦM ẦM LÊN TẦNG TRÊN?'],
    mistake:['XẾP SÁT KHÔNG LỐI ĐI', 'BẮT THẲNG CHÂN LÊN SÀN'],
    step1:['TÁCH CỤM CHILLER', 'HÀNH LANG BẢO TRÌ ≥ 1,2 M'],
    step2:['BỆ BÊ TÔNG QUÁN TÍNH', 'KÈM HỆ LÒ XO GIẢM CHẤN'],
    compare:['GIẢM 70% RUNG & ỒN', 'TĂNG TUỔI THỌ THIẾT BỊ'],
    cta:['PHÒNG MÁY HVAC ÊM ÁI', 'CHUẨN CƠ ĐIỆN MEP']
  };
  const ls=heads[bid]||heads.hook;
  ctx.font='900 48px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=i===0?INK:(bid==='hook'||bid==='mistake'?RED:(bid==='step2'?BLUE:TEAL));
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

/* Shared isometric HVAC plant diagram with dual Blue/Red circuits */
function drawIsoPlant(x,y,w,h,t,shake=false){
  ctx.save();rr(x,y,w,h,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=shake?RED:BLUE;ctx.lineWidth=4;ctx.stroke();ctx.clip();
  const sx=shake?Math.sin(t*36)*4:0, sy=shake?Math.cos(t*42)*3:0;
  ctx.translate(sx,sy);
  /* Isometric plant room floor slab */
  ctx.fillStyle='#E2E8F0';ctx.beginPath();ctx.moveTo(x+w*0.5,y+h*0.36);ctx.lineTo(x+w*0.92,y+h*0.58);ctx.lineTo(x+w*0.5,y+h*0.84);ctx.lineTo(x+w*0.08,y+h*0.58);ctx.closePath();ctx.fill();ctx.strokeStyle='#94A3B8';ctx.lineWidth=2.5;ctx.stroke();
  /* Upper floor slab shaking in hook! */
  if(shake){
    ctx.fillStyle='rgba(220,38,38,0.16)';ctx.fillRect(x+80,y+80,w-160,92);ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.strokeRect(x+80,y+80,w-160,92);
    ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('SÀN VĂN PHÒNG PHÍA TRÊN (RUNG ỒN!)',x+w/2,y+134);
    for(let i=0;i<3;i++){const q=(t*1.1+i*0.33)%1;ctx.strokeStyle='rgba(220,38,38,'+(1-q)+')';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x+w*0.5,y+h*0.5-q*230,90+q*200,32+q*60,0,0,Math.PI*2);ctx.stroke();}
  }
  /* Dual color-coded pipe circuits! */
  drawPipe([[x+340,y+520],[x+200,y+440],[x+200,y+290],[x+420,y+290]],RED,12,t,0); // Condenser hot loop
  drawPipe([[x+560,y+540],[x+740,y+450],[x+740,y+300],[x+620,y+300]],BLUE,12,t,0.4); // Chilled water loop
  /* Cooling Tower (Top Left) */
  isoBox(x+190,y+295,120,100,115,'#F8FAFC','#E2E8F0','#CBD5E1');
  /* AHU Module (Top Right) */
  isoBox(x+675,y+315,130,90,95,'#E0F2FE','#BAE6FD','#7DD3FC');
  /* Twin Chillers */
  isoBox(x+395,y+605,155,95,110,'#38BDF8','#0284C7','#0369A1');
  isoBox(x+575,y+690,155,95,110,'#38BDF8','#0284C7','#0369A1');
  /* Crisp dark callout leader lines */
  leader(x+235,y+220,x+100,y+220,'Tháp giải nhiệt','left',RED);
  leader(x+720,y+245,x+810,y+210,'Cụm AHU / FCU','left',BLUE);
  leader(x+445,y+550,x+120,y+580,'Cụm Chiller & Bơm','left',INK);
  /* Legend pills at bottom */
  rr(x+120,y+h-95,320,52,26);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('● Nước lạnh cấp/hồi',x+280,y+h-62);
  rr(x+w-440,y+h-95,320,52,26);ctx.fillStyle='#FEE2E2';ctx.fill();ctx.fillStyle=RED;ctx.fillText('● Giải nhiệt ngưng tụ',x+w-280,y+h-62);
  ctx.restore();
}

function drawHook(t){ drawIsoPlant(64,295,952,1400,t,true); }

function drawMistake(t){
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.stroke();ctx.clip();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='left';ctx.fillText('✗ HAI LỖI GÂY ỒN & KHÓ BẢO TRÌ TRONG PHÒNG MÁY',96,350);
  /* Concrete slab */
  ctx.fillStyle='#94A3B8';ctx.fillRect(100,980,880,180);
  /* Tightly jammed chillers (zero walkway!) + rigid metal bolts straight into slab */
  [255,545].forEach((cx,i)=>{
    rr(cx,675,275,255,18);ctx.fillStyle=BLUE;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('CHILLER '+(i+1),cx+137,815);
    /* Rigid steel bolt legs touching concrete directly */
    ctx.fillStyle=RED;ctx.fillRect(cx+35,930,28,55);ctx.fillRect(cx+210,930,28,55);
  });
  for(let i=0;i<3;i++){const q=(t*1.2+i*0.33)%1;ctx.strokeStyle='rgba(220,38,38,'+(1-q)+')';ctx.lineWidth=6;ctx.beginPath();ctx.arc(540,985,60+q*200,0,Math.PI);ctx.stroke();}
  rr(125,1220,830,150,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('⚠ KHÔNG CÓ LỐI RÚT ỐNG · CHÂN THÉP BẮT CỨNG SÀN',540,1290);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#7F1D1D';ctx.fillText('Rung động cơ truyền trực tiếp vào dầm cột toàn tòa nhà',540,1338);
  ctx.restore();
}

function drawStep1(lt,t){
  const p=ease(lt/0.75);
  const gap=lerp(30,220,p);
  const x1=540-gap/2-270, x2=540+gap/2;
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='left';ctx.fillText('BƯỚC 1 · TÁCH CỤM CHILLER · HÀNH LANG BẢO TRÌ ≥ 1,2 M',96,350);
  ctx.fillStyle='#E2E8F0';ctx.fillRect(100,980,880,140);
  [x1,x2].forEach((cx,i)=>{
    rr(cx,675,270,255,18);ctx.fillStyle=BLUE;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('CHILLER '+(i+1),cx+135,815);
  });
  arrow(x1+278,805,x2-8,805,TEAL,8,18);arrow(x2-8,805,x1+278,805,TEAL,8,18);
  rr(420,715,240,56,14);ctx.fillStyle=TEAL;ctx.fill();ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('≥ 1,2 M ✓',540,752);
  rr(125,1210,830,150,20);ctx.fillStyle='#CCFBF1';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('✓ RÚT DÀN ỐNG & BẢO DƯỠNG DỄ DÀNG',540,1278);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Không còn cảnh đập tường khi đại tu máy nén',540,1328);
  ctx.restore();
}

function drawStep2(lt,t){
  const bounce=Math.sin(t*14)*4;
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='left';ctx.fillText('BƯỚC 2 · BỆ BÊ TÔNG QUÁN TÍNH + LÒ XO GIẢM CHẤN',96,350);
  /* Concrete structural floor slab below */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(120,1095,840,145);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(120,1095,840,145);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.textAlign='center';ctx.fillText('SÀN BTCT KẾT CẤU (ÊM RU · KHÔNG RUNG)',540,1175);
  /* Heavy concrete inertia block floating on 4 steel coil springs! */
  [260,445,635,820].forEach(sx=>drawSpring(sx,960+bounce,1095,5,AMBER));
  ctx.fillStyle='#64748B';rr(190,855+bounce,700,105,12);ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('BỆ BÊ TÔNG QUÁN TÍNH (NẶNG GẤP 1,5–2× MÁY)',540,916+bounce);
  /* Chiller unit perched on inertia block */
  rr(275,555+bounce,530,300,22);ctx.fillStyle=BLUE;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('CỤM CHILLER',540,715+bounce);
  /* Calm damped green ripples underneath springs */
  for(let i=0;i<2;i++){const q=(t*0.7+i*0.5)%1;ctx.strokeStyle='rgba(22,163,74,'+(1-q)*0.75+')';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(540,1095,120+q*180,16+q*20,0,0,Math.PI*2);ctx.stroke();}
  leader(820,1025,840,1025,'Lò xo thép','left',AMBER);
  rr(125,1300,830,150,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('✓ TRIỆT TIÊU 70% RUNG ĐỘNG TRUYỀN XUỐNG SÀN',540,1368);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Chuyển xung đỏ nguy hiểm → dao động xanh dịu êm',540,1418);
  ctx.restore();
}

function drawCompare(lt){
  const p=ease(lt/0.75);
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('BƯỚC 3 · HIỆU QUẢ SAU NÂNG CẤP',540,368);
  rr(240,420,600,150,24);ctx.fillStyle='#DCFCE7';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 66px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('–' + Math.round(70*p) + '%',540,515);
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('RUNG ỒN TRUYỀN VÀO KẾT CẤU',540,552);
  const bars=[
    ['RUNG TRUYỀN SÀN BTCT', 90, 22, '%', 100, RED, GREEN],
    ['LỐI ĐI BẢO TRÌ', 0.6, 1.2, ' m', 1.5, AMBER, BLUE],
    ['TUỔI THỌ THIẾT BỊ', 58, 95, '%', 100, SLATE, TEAL]
  ];
  bars.forEach((m,i)=>{
    const y=635+i*250;
    rr(110,y,860,205,20);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2.5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(m[0],145,y+52);
    rr(145,y+80,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+80,Math.max(14,(m[1]/m[4])*510*p),38,10);ctx.fillStyle=m[5];ctx.fill();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m[5];ctx.fillText('✗ Trước: '+(m[1]*p).toFixed(m[1]%1?1:0)+m[3],680,y+108);
    rr(145,y+134,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+134,Math.max(14,(m[2]/m[4])*510*p),38,10);ctx.fillStyle=m[6];ctx.fill();
    ctx.fillStyle=m[6];ctx.fillText('✓ Sau: '+(m[2]*p).toFixed(m[2]%1?1:0)+m[3],680,y+162);
  });
  ctx.restore();
}

function drawEndCard(t){
  drawIsoPlant(64,295,952,720,t,false);
  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,650,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1115,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1181);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1164);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1208);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Kỹ thuật cơ điện MEP & chống rung chuẩn',540,1298);
  ctx.save();ctx.translate(540,1405);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1518,830,115,18);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Công trình bạn có từng bị ồn từ phòng máy?',540,1585);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook')drawHook(t);
  else if(b.id==='mistake')drawMistake(t);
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
  const workDir = path.join(os.tmpdir(), `apc-hvac3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 9972 + (process.pid % 25);
  const userDataDir = path.join(os.tmpdir(), `apc-hvac3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[mep-hvac-plant-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[mep-hvac-plant-v3 ERROR]', e); process.exit(1); });
