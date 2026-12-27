#!/usr/bin/env node
/* APC Design Hub: Podium Drop-off Canopy Explainer — podium-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 3 requested reference visuals:
   1) Rain-streaked canopy with water runoff & threshold splash.
   2) Clean louver/canopy diagrams showing sun shading, ventilation & rain-protection arrows.
   3) Dramatic twilight commercial building entrance with warm linear soffit lighting & grand portal scale.
   Zero human silhouettes (clean vehicle & architectural clarity).
   PRESERVES the exact verbatim Vietnamese audio track & pacing from podium-v2-vi.mp4 (zero drift!).
   Outputs strictly to tools/pilot-sections/podium-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'podium-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'podium-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'podium-v3-vi.mp4');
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
const RED='#DC2626', GREEN='#16A34A', TEAL='#0F766E', NAVY='#0F172A';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=15){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function drawRulerH(x1,x2,y,label,col){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.moveTo(x1,y-12);ctx.lineTo(x1,y+12);ctx.moveTo(x2,y-12);ctx.lineTo(x2,y+12);ctx.stroke();
  rr((x1+x2)/2-115,y-22,230,44,22);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(label,(x1+x2)/2,y+8);ctx.restore();
}
function drawRulerV(x,y1,y2,label,col){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(x,y2);ctx.moveTo(x-12,y1);ctx.lineTo(x+12,y1);ctx.moveTo(x-12,y2);ctx.lineTo(x+12,y2);ctx.stroke();
  rr(x-86,(y1+y2)/2-22,172,44,22);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(label,x,(y1+y2)/2+8);ctx.restore();
}
function drawRain(x0,y0,w,h,t,stopFn){
  ctx.save();ctx.strokeStyle='rgba(2,132,199,0.58)';ctx.lineWidth=3;ctx.lineCap='round';
  for(let i=0;i<36;i++){
    const rx=x0+((i*59+t*140)%w);
    const ry=y0+((i*97+t*560)%h);
    const x2=rx-26,y2=ry+44;
    if(stopFn&&stopFn(rx,ry))continue;
    ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(x2,y2);ctx.stroke();
  }
  ctx.restore();
}
function drawCar(cx,groundY,scale=1,col='#334155',isBus=false){
  ctx.save();ctx.translate(cx,groundY);ctx.scale(scale,scale);
  if(isBus){
    rr(-118,-132,236,112,16);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#BAE6FD';ctx.fillRect(-102,-114,204,48);ctx.strokeRect(-102,-114,204,48);
    [-68,68].forEach(wx=>{ctx.fillStyle='#0F172A';ctx.beginPath();ctx.arc(wx,-20,20,0,Math.PI*2);ctx.fill();ctx.fillStyle='#94A3B8';ctx.beginPath();ctx.arc(wx,-20,8,0,Math.PI*2);ctx.fill();});
  } else {
    ctx.fillStyle=col;ctx.strokeStyle=INK;ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-92,-22);ctx.lineTo(-92,-56);ctx.lineTo(-56,-62);ctx.lineTo(-32,-92);ctx.lineTo(42,-92);ctx.lineTo(66,-62);ctx.lineTo(92,-54);ctx.lineTo(92,-22);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#BAE6FD';ctx.beginPath();ctx.moveTo(-42,-64);ctx.lineTo(-24,-84);ctx.lineTo(36,-84);ctx.lineTo(54,-64);ctx.closePath();ctx.fill();ctx.stroke();
    [-54,54].forEach(wx=>{ctx.fillStyle='#0F172A';ctx.beginPath();ctx.arc(wx,-20,20,0,Math.PI*2);ctx.fill();ctx.fillStyle='#94A3B8';ctx.beginPath();ctx.arc(wx,-20,8,0,Math.PI*2);ctx.fill();});
  }
  ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(30,41,59,0.045)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?TEAL:BLUE);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · MƯA TẠT ƯỚT SẢNH', RED],
    mistake:['✗ MÁI NGẮN < 2 M · THẤP BÍ', RED],
    step1:['BƯỚC 1: SÂU ≥ 3,5 M', BLUE],
    step2:['BƯỚC 2: CAO ≥ 5,5 M', TEAL],
    compare:['BƯỚC 3: KHÔ RÁO & NÂNG TẦM', GREEN],
    cta:['DESIGN HUB · SẢNH ĐÓN KHỐI ĐẾ', TEAL]
  };
  const titles={
    hook:['MƯA XIÊN TẠT THẲNG','ƯỚT SŨNG SẢNH ĐÓN'],
    mistake:['MÁI NGẮN DƯỚI 2 MÉT','TRẦN THẤP BÍ, VƯỚNG XE'],
    step1:['MÁI VƯƠN SÂU ≥ 3,5 M','CHE TRỌN LÀN DỪNG XE'],
    step2:['CHIỀU CAO SẢNH ≥ 5,5 M','THOÁNG ĐÃNG, LỌT XE LỚN'],
    compare:['KHÔ RÁO 100% KHI MƯA','NÂNG TẦM THƯƠNG HIỆU'],
    cta:['MÁI SẢNH TÒA NHÀ BẠN','ĐANG DÀI BAO NHIÊU MÉT?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,62,500,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,87,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,95);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · PODIUM CANOPY',1016,94);ctx.restore();
  const [l1,l2]=titles[bid];
  ctx.save();ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';ctx.fillStyle=INK;ctx.fillText(l1,540,186);ctx.fillStyle=pc;ctx.fillText(l2,540,248);ctx.restore();
}
function drawCaption(t){
  let cap='';for(const b of timeline)for(const s of b.subtitles)if(t>=s.start&&t<=s.end)cap=s.caption;
  if(!cap)return;
  ctx.save();rr(84,1738,912,86,43);ctx.fillStyle='rgba(15,23,42,0.92)';ctx.fill();
  ctx.font='900 33px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,1792);ctx.restore();
}

function drawHookMistake(t,isMistake){
  const groundY=750,facX=680;
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  /* Overcast rainy sky */
  ctx.fillStyle='#E2E8F0';ctx.fillRect(92,320,896,groundY-320);
  /* Building facade on RIGHT */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(facX,320,308,groundY-320);
  ctx.fillStyle='#93C5FD';ctx.fillRect(facX+20,360,268,groundY-360);
  ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(facX,320,308,groundY-320);
  /* Glass door mullions */
  ctx.strokeStyle='#334155';ctx.lineWidth=3;
  for(let gx=facX+90;gx<facX+288;gx+=68){ctx.beginPath();ctx.moveTo(gx,360);ctx.lineTo(gx,groundY);ctx.stroke();}
  /* Short <2m low canopy */
  const canY=560,canW=155;
  ctx.fillStyle='#475569';ctx.fillRect(facX-canW,canY,canW,28);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(facX-canW,canY,canW,28);
  /* Wet ground & splash puddle */
  ctx.fillStyle='#64748B';ctx.fillRect(92,groundY,896,55);
  ctx.fillStyle='rgba(2,132,199,0.55)';ctx.fillRect(facX-360,groundY-4,365,16);
  /* Car in wet drop-off lane */
  drawCar(415,groundY,1.08,'#334155',false);
  /* Slanted heavy rain bypassing short canopy */
  drawRain(100,320,640,430,t,(rx,ry)=>rx>facX-canW&&ry>canY&&ry<canY+30);
  /* Splash ripples right at threshold */
  const sp=8+(t*30)%18;
  ctx.strokeStyle=BLUE;ctx.lineWidth=3;
  for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(540+k*55,groundY+2,sp,5,0,0,Math.PI*2);ctx.stroke();}
  /* Rulers & X warning */
  drawRulerH(facX-canW,facX,525,'< 2,0 M (QUÁ NGẮN)',RED);
  drawRulerV(facX-22,canY+28,groundY,'THẤP BÍ',RED);
  const p=1+0.07*Math.sin(t*8);
  ctx.save();ctx.translate(facX-85,groundY-70);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=8;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-13,-13);ctx.lineTo(13,13);ctx.moveTo(13,-13);ctx.lineTo(-13,13);ctx.stroke();ctx.restore();
  /* Warning box */
  rr(102,845,876,120,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';
  ctx.fillText(isMistake?'MÁI NGẮN < 2 M + TRẦN THẤP → ƯỚT SŨNG & VƯỚNG XE':'MƯA XIÊN TẠT THẲNG VÀO CỬA KÍNH & SÀN SẢNH ĐÓN',540,894);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Hành khách bước xuống xe là bị ướt ngay, trơn trượt sảnh chính.',540,934);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('3 LỖI PHỔ BIẾN Ở MÁI SẢNH KHỐI ĐẾ',540,1112);
  const rows=[
    ['1. Đua mái ngắn (< 2,0 m)','Không che kín cửa xe khi dừng đón trả khách',RED],
    ['2. Thông thủy thấp (< 4,0 m)','Bí bách, không lọt xe du lịch / cứu hỏa',AMBER],
    ['3. Thiếu thoát nước & ánh sáng','Nước bắn ngược ở mép cửa, thiếu sang trọng',RED]
  ];
  rows.forEach(([t1,t2,col],i)=>{
    const yy=1162+i*155;
    rr(110,yy,860,126,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(110,yy,14,126);
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(t1,148,yy+52);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(t2,148,yy+94);
  });
  ctx.restore();
}

function drawStep1(lt,t){
  const e=ease(lt/0.9);
  const groundY=745,facX=720,canW=lerp(160,460,e),canY=505;
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#F0F9FF';ctx.fillRect(92,320,896,groundY-320);
  /* Building facade */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(facX,320,268,groundY-320);
  ctx.fillStyle='#BAE6FD';ctx.fillRect(facX+18,360,232,groundY-360);
  ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(facX,320,268,groundY-320);
  /* Extended deep canopy */
  ctx.fillStyle='#1E3A8A';ctx.fillRect(facX-canW,canY,canW,32);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(facX-canW,canY,canW,32);
  /* Dry zone highlight below canopy */
  ctx.fillStyle='rgba(22,163,74,0.12)';ctx.fillRect(facX-canW+16,canY+32,canW-16,groundY-canY-32);
  /* Rain blocked outside canopy */
  drawRain(100,320,620,425,t,(rx,ry)=>rx>facX-canW&&ry>canY);
  /* Runoff arrow off outer gutter edge */
  arrow(facX-canW+10,canY+16,facX-canW-28,canY+95,CYAN,5,13);
  /* Dry car fully protected */
  ctx.fillStyle='#475569';ctx.fillRect(92,groundY,896,52);
  ctx.fillStyle='#E2E8F0';ctx.fillRect(facX-canW,groundY-6,canW,12);
  drawCar(490,groundY,1.08,'#0F172A',false);
  drawRulerH(facX-canW,facX,468,'SÂU ≥ '+lerp(1.8,3.6,e).toFixed(1).replace('.',',')+' M',BLUE);
  /* 3 mini louver/canopy benefit strips (Ref 2) */
  const strips=[['CHẮN NẮNG','Giảm chói mặt kính',AMBER],['THÔNG GIÓ','Không hầm bí dưới mái',TEAL],['CHẮN MƯA','Thoát nước biên ngoài',BLUE]];
  strips.forEach(([h,s,col],i)=>{
    const sx=102+i*296;
    rr(sx,826,280,136,16);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(h,sx+140,876);
    ctx.font='700 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(s,sx+140,918);
  });
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · MÁI VƯƠN SÂU ≥ 3,5 M',540,1124);
  const pts=[
    ['Phủ trọn làn xe đón trả khách','Hành khách mở cửa xuống xe luôn khô ráo'],
    ['Thu nước mưa ở mép ngoài','Có sê-nô & ống đứng ẩn, tránh bắn nước'],
    ['Tăng tỷ lệ nhận diện mặt tiền','Khối đế bề thế, cân đối với chiều cao tháp']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  const e=ease(lt/0.9);
  const groundY=750,facX=720,canY=lerp(560,395,e);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#F0FDFA';ctx.fillRect(92,320,896,groundY-320);
  ctx.fillStyle='#CBD5E1';ctx.fillRect(facX,320,268,groundY-320);
  ctx.fillStyle='#BAE6FD';ctx.fillRect(facX+18,350,232,groundY-350);
  ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(facX,320,268,groundY-320);
  /* Lifting soffit canopy */
  ctx.fillStyle='#0F766E';ctx.fillRect(facX-460,canY,460,30);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(facX-460,canY,460,30);
  /* Warm linear soffit strips */
  ctx.fillStyle='#FDE047';for(let lx=facX-410;lx<facX-40;lx+=105)ctx.fillRect(lx,canY+30,68,8);
  ctx.fillStyle='#475569';ctx.fillRect(92,groundY,896,52);
  /* Coach / shuttle bus & SUV clearance silhouettes */
  drawCar(440,groundY,1.02,'#1E293B',true);
  drawCar(195,groundY,0.88,'#334155',false);
  /* Vertical clearance ruler */
  drawRulerV(facX-42,canY+32,groundY,'CAO ≥ '+lerp(3.6,5.5,e).toFixed(1).replace('.',',')+' M',TEAL);
  /* Labels */
  rr(102,832,876,130,16);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';
  ctx.fillText('ĐỦ CHIỀU CAO CHO XE SUV (1,8 M) & XE KHÁCH / CỨU HỎA (≥ 4,5 M)',540,886);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Trần cao ≥ 5,5 m tạo cảm giác sảnh đón hoành tráng, không bị đè đầu.',540,930);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · THÔNG THỦY ≥ 5,5 M',540,1124);
  const pts=[
    ['An toàn giao thông nội bộ','Xe du lịch 45 chỗ & xe PCCC ra vào dễ dàng'],
    ['Thông thoáng khí & ánh sáng','Giảm ẩm mốc, khói xe tích tụ dưới mái'],
    ['Tỷ lệ kiến trúc sang trọng','Tạo ấn tượng đầu tiên đẳng cấp cho dự án']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  /* Dramatic twilight luxury entrance (Ref 3) */
  rr(102,340,876,430,22);ctx.fillStyle=NAVY;ctx.fill();
  /* Glowing lobby interior */
  const lg=ctx.createLinearGradient(540,420,540,740);
  lg.addColorStop(0,'#FEF08A');lg.addColorStop(1,'#F59E0B');
  ctx.fillStyle=lg;ctx.fillRect(610,435,330,295);
  /* Grand portal canopy with warm linear soffit lighting */
  ctx.fillStyle='#334155';ctx.fillRect(180,415,520,34);
  ctx.fillStyle='#FDE047';
  const pulse=0.85+0.15*Math.sin(t*4);
  ctx.globalAlpha=pulse;
  for(let lx=210;lx<660;lx+=96)ctx.fillRect(lx,449,64,9);
  ctx.globalAlpha=1;
  /* Soft warm cone down onto dry drop-off stone */
  const cg=ctx.createLinearGradient(440,458,440,730);
  cg.addColorStop(0,'rgba(253,224,71,0.34)');cg.addColorStop(1,'rgba(253,224,71,0)');
  ctx.fillStyle=cg;ctx.beginPath();ctx.moveTo(200,458);ctx.lineTo(680,458);ctx.lineTo(740,730);ctx.lineTo(140,730);ctx.closePath();ctx.fill();
  /* Dry stone lane & luxury SUV */
  ctx.fillStyle='#475569';ctx.fillRect(102,730,876,40);
  drawCar(425,730,1.02,'#0F172A',false);
  /* Badge overlay */
  rr(136,368,268,46,23);ctx.fillStyle=GREEN;ctx.fill();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('✓ KHÔ RÁO · SANG TRỌNG',270,398);

  /* Split mini comparison pills */
  rr(102,812,422,135,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('✗ TRƯỚC: < 2 M · THẤP',313,866);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Ướt sảnh · dễ trơn trượt',313,908);

  rr(556,812,422,135,16);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ SAU: ≥ 3,5 × 5,5 M',767,866);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Khô ráo · nâng tầm dự án',767,908);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('GIÁ TRỊ ĐẦU TƯ XỨNG ĐÁNG',540,1124);
  const wins=[
    ['Khô ráo 100% mùa mưa bão','Giữ an toàn tuyệt đối cho cư dân & khách VIP'],
    ['Ánh sáng trần ấm sang trọng','Nổi bật mặt tiền ban đêm như khách sạn 5 sao'],
    ['Bền vững & dễ bảo trì','Phù hợp cả xe cá nhân lẫn xe buýt/cứu hỏa']
  ];
  wins.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawEndCard(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('CHUẨN VÀNG MÁI SẢNH ĐÓN',540,390);
  const chips=[
    ['≥ 3,5 M','Độ vươn che mưa',BLUE],
    ['≥ 5,5 M','Chiều cao thông thủy',TEAL],
    ['100%','Khô ráo & sang trọng',GREEN]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Mái sảnh tòa nhà bạn đang dài bao nhiêu mét?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Chia sẻ bên dưới để cùng kiểm tra 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Thiết kế khối đế & sảnh đón chuẩn quy chuẩn',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/podium/',540,1588);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook')drawHookMistake(t,false);
  else if(b.id==='mistake')drawHookMistake(t,true);
  else if(b.id==='step1')drawStep1(lt,t);
  else if(b.id==='step2')drawStep2(lt,t);
  else if(b.id==='compare')drawCompare(t);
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
  const workDir = path.join(os.tmpdir(), `apc-podium3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10060 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-podium3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[podium-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[podium-v3 ERROR]', e); process.exit(1); });
