#!/usr/bin/env node
/* APC Design Hub: Office Daylighting Explainer — office-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 4 user-uploaded reference visuals:
   1) Louvers with 45°/90° sun-angle callouts & plan+section daylighting comparisons.
   2) Glazed curtain wall with ceiling-bounce light-shelf golden arrows.
   3) Clean editorial floor-plan zoning (daylight desks, core focus rooms, storage walls).
   4) Modular section thumbnails (light well / clerestory / reflector).
   Zero human silhouettes (strictly clean architectural clarity).
   PRESERVES the exact verbatim Vietnamese audio track & pacing from office-v2-vi.mp4 (zero drift!).
   Outputs strictly to tools/pilot-sections/office-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'office-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'office-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'office-v3-vi.mp4');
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
const RED='#DC2626', GREEN='#16A34A', TEAL='#0F766E';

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
  ctx.save();ctx.translate(cx,cy);ctx.rotate(t*0.28);ctx.strokeStyle=GOLD;ctx.lineWidth=5;ctx.lineCap='round';
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.cos(a)*(r+7),Math.sin(a)*(r+7));ctx.lineTo(Math.cos(a)*(r+22),Math.sin(a)*(r+22));ctx.stroke();}
  ctx.fillStyle='#FACC15';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawDesk(x,y,w,lit=true){
  ctx.save();
  ctx.fillStyle=lit?'#FEF3C7':'#334155';ctx.strokeStyle=INK;ctx.lineWidth=3;
  ctx.fillRect(x,y,w,12);ctx.strokeRect(x,y,w,12);
  ctx.fillRect(x+8,y+12,8,34);ctx.fillRect(x+w-16,y+12,8,34);
  /* Monitor silhouette */
  ctx.fillStyle=lit?'#38BDF8':'#64748B';ctx.fillRect(x+w*0.5-18,y-30,36,24);ctx.strokeRect(x+w*0.5-18,y-30,36,24);
  ctx.fillStyle=INK;ctx.fillRect(x+w*0.5-4,y-6,8,6);
  ctx.restore();
}
function drawLamp(x,y,onRatio=1){
  ctx.save();
  if(onRatio>0.05){
    const g=ctx.createLinearGradient(x,y+10,x,y+145);
    g.addColorStop(0,'rgba(250,204,21,'+(0.38*onRatio)+')');
    g.addColorStop(1,'rgba(250,204,21,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-38,y+10);ctx.lineTo(x+38,y+10);ctx.lineTo(x+82,y+145);ctx.lineTo(x-82,y+145);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle=onRatio>0.5?'#FDE047':'#CBD5E1';ctx.strokeStyle=INK;ctx.lineWidth=2.5;
  ctx.fillRect(x-34,y,68,12);ctx.strokeRect(x-34,y,68,12);
  ctx.restore();
}
function drawRuler(x1,x2,y,label,col){
  ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x1,y-14);ctx.lineTo(x1,y+14);ctx.moveTo(x2,y-14);ctx.lineTo(x2,y+14);ctx.stroke();
  rr((x1+x2)/2-112,y-22,224,44,22);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(label,(x1+x2)/2,y+8);
  ctx.restore();
}
function drawBadge(cx,cy,text,bgCol,fgCol='#FFFFFF',w=280,h=48){
  ctx.save();rr(cx-w/2,cy-h/2,w,h,h/2);ctx.fillStyle=bgCol;ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=fgCol;ctx.textAlign='center';ctx.fillText(text,cx,cy+8);ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(30,41,59,0.045)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?TEAL:AMBER);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · KÍNH LỚN VẪN TỐI', RED],
    mistake:['✗ SÂU > 14 M · TRẦN THẤP', RED],
    step1:['BƯỚC 1: SÂU 8–10 M', AMBER],
    step2:['BƯỚC 2: TRẦN ≥ 2,8 M', TEAL],
    compare:['BƯỚC 3: GIẢM 30% ĐÈN NGÀY', GREEN],
    cta:['DESIGN HUB · CHIẾU SÁNG TỰ NHIÊN', TEAL]
  };
  const titles={
    hook:['MẶT KÍNH RẤT RỘNG','VẪN TỐI SÂU BÊN TRONG'],
    mistake:['CHIỀU SÂU > 14 MÉT','TRẦN THẤP, TỐN 100% ĐÈN'],
    step1:['GIỚI HẠN SÂU 8–10 M','TỐI ƯU PHẢN XẠ ÁNH SÁNG'],
    step2:['TRẦN THÔNG THỦY ≥ 2,8 M','GIÓ & ÁNH SÁNG VÀO SÂU'],
    compare:['GIẢM 30% ĐÈN NGÀY','ÊM MẮT & TĂNG TẬP TRUNG'],
    cta:['BÀN BẠN CÁCH CỬA SỔ','BAO NHIÊU MÉT?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,62,480,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,87,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,95);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · OFFICE DAYLIGHT',1016,94);ctx.restore();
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
  const rx=120,ry=410,rw=840,rh=330; /* deep low-ceiling room */
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  /* Sky sun strip outside left curtain wall */
  ctx.fillStyle='#FEF9C3';ctx.fillRect(72,ry-40,46,rh+40);
  drawSun(102,358,28,t);
  /* Floor & deep room shading gradient (bright left -> dark past 8m/14m) */
  const dg=ctx.createLinearGradient(rx,0,rx+rw,0);
  dg.addColorStop(0,'rgba(254,240,138,0.88)');
  dg.addColorStop(0.38,'rgba(254,249,195,0.45)');
  dg.addColorStop(0.58,'rgba(15,23,42,0.22)');
  dg.addColorStop(1,'rgba(15,23,42,0.72)');
  ctx.fillStyle=dg;ctx.fillRect(rx,ry,rw,rh);
  /* Low concrete slab ceiling & floor */
  ctx.fillStyle='#64748B';ctx.fillRect(rx-12,ry-28,rw+24,28);
  ctx.fillStyle='#475569';ctx.fillRect(rx-12,ry+rh,rw+24,26);
  ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(rx,ry,rw,rh);
  /* Curtain wall glass mullions on left */
  ctx.fillStyle='#BAE6FD';ctx.fillRect(rx-10,ry,20,rh);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(rx-10,ry,20,rh);
  for(let gy=ry+66;gy<ry+rh;gy+=66){ctx.beginPath();ctx.moveTo(rx-10,gy);ctx.lineTo(rx+10,gy);ctx.stroke();}
  /* Sunlight cone entering window & fading early */
  const sunG=ctx.createLinearGradient(rx+10,ry+30,rx+380,ry+rh);
  sunG.addColorStop(0,'rgba(250,204,21,0.55)');sunG.addColorStop(1,'rgba(250,204,21,0)');
  ctx.fillStyle=sunG;ctx.beginPath();ctx.moveTo(rx+10,ry+12);ctx.lineTo(rx+420,ry+rh);ctx.lineTo(rx+10,ry+rh);ctx.closePath();ctx.fill();
  /* 4 desks along depth */
  drawDesk(rx+50,ry+rh-46,115,true);
  drawDesk(rx+245,ry+rh-46,115,true);
  drawDesk(rx+455,ry+rh-46,115,false);
  drawDesk(rx+665,ry+rh-46,115,false);
  /* Overhead lamps running 100% in dark rear */
  drawLamp(rx+512,ry+6,1.0);
  drawLamp(rx+720,ry+6,1.0);
  /* Depth ruler & warning */
  drawRuler(rx,rx+rw,ry+rh+74,'SÂU > 14 M (QUÁ SÂU)',RED);
  /* Animated X pulse over dark zone */
  const p=1+0.07*Math.sin(t*8);
  ctx.save();ctx.translate(rx+655,ry+165);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=10;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-18,-18);ctx.lineTo(18,18);ctx.moveTo(18,-18);ctx.lineTo(-18,18);ctx.stroke();ctx.restore();
  drawBadge(rx+655,ry+240,'TỐI · TỐN 100% ĐÈN',RED,'#FFF',280,44);
  /* Low ceiling callout */
  ctx.fillStyle=RED;ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.textAlign='left';
  ctx.fillText('↕ TRẦN THẤP 2,4 M',rx+26,ry+38);
  /* Mini louver angle comparison card at bottom (ref 1: 45° / 90° angle callouts) */
  if(isMistake){
    rr(96,845,420,126,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
    ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='left';ctx.fillText('✗ CHẮN NẮNG SAI (90°)',122,882);
    ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Nắng gắt chói sát kính,',122,916);ctx.fillText('phía sau tối hẳn.',122,944);
    rr(556,845,428,126,16);ctx.fillStyle='#FEFCE8';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
    ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='left';ctx.fillText('GÓC CHUẨN 45° + KỆ PHẢN XẠ',582,882);
    ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Cắt chói gần cửa sổ,',582,916);ctx.fillText('đẩy sáng sâu vào trần.',582,944);
  } else {
    rr(96,845,888,126,16);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='center';
    ctx.fillText('ÁNH SÁNG TỰ NHIÊN CHỈ ĐI ĐƯỢC ~ 2 × CHIỀU CAO CỬA SỔ',540,900);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Bàn cách kính > 14 m vẫn phải bật đèn cả ngày.',540,940);
  }
  ctx.restore();
  /* Summary card below diagram */
  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('VÌ SAO VĂN PHÒNG KÍNH LỚN VẪN TỐI?',540,1112);
  const rows=[
    ['1. Mặt bằng quá sâu (> 14 m)','Vùng sau mất 80% ánh sáng tự nhiên',RED],
    ['2. Trần thông thủy thấp (2,4 m)','Cửa sổ thấp → tia sáng rơi sớm',AMBER],
    ['3. Chưa có lam / kệ hắt sáng','Gần kính chói · giữa phòng bật 100% đèn',RED]
  ];
  rows.forEach(([t1,t2,col],i)=>{
    const yy=1162+i*155;
    rr(110,yy,860,126,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(110,yy,14,126);
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(t1,148,yy+52);
    ctx.font='700 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(t2,148,yy+94);
  });
  ctx.restore();
}

function drawStep1(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=4;ctx.stroke();
  /* SECTION with louver + light-shelf ceiling bounce (ref 2) */
  const rx=120,ry=360,rw=lerp(840,560,e),rh=290;
  drawSun(86,336,24,t);
  ctx.fillStyle='#FEF9C3';ctx.fillRect(rx,ry,rw,rh);
  /* Bounced ceiling glow */
  const bg=ctx.createLinearGradient(rx,ry,rx+rw,ry);
  bg.addColorStop(0,'rgba(250,204,21,0.52)');bg.addColorStop(1,'rgba(254,243,199,0.28)');
  ctx.fillStyle=bg;ctx.fillRect(rx,ry,rw,rh);
  ctx.fillStyle='#64748B';ctx.fillRect(rx-10,ry-24,rw+20,24);
  ctx.fillStyle='#475569';ctx.fillRect(rx-10,ry+rh,rw+20,22);
  ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(rx,ry,rw,rh);
  /* Curtain wall + outer louver + light shelf */
  ctx.fillStyle='#BAE6FD';ctx.fillRect(rx-8,ry,16,rh);ctx.strokeRect(rx-8,ry,16,rh);
  ctx.fillStyle=AMBER;ctx.fillRect(rx-44,ry+72,118,12);ctx.strokeRect(rx-44,ry+72,118,12);
  /* Animated ceiling-bounce arrows */
  const shift=(t*40)%28;
  arrow(rx-38,ry+32,rx+42,ry+68,GOLD,6,14);
  arrow(rx+50,ry+68,rx+210+shift*0.4,ry+12,AMBER,6,14);
  arrow(rx+220+shift*0.4,ry+12,rx+420+shift*0.5,ry+175,GOLD,6,14);
  /* Desks inside 8-10m zone */
  drawDesk(rx+42,ry+rh-46,115,true);
  drawDesk(rx+218,ry+rh-46,115,true);
  drawDesk(rx+395,ry+rh-46,115,true);
  /* Core / Storage block pushed past 10m */
  ctx.fillStyle='#E2E8F0';ctx.fillRect(rx+rw,ry,840-rw,rh);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(rx+rw,ry,840-rw,rh);
  if(e>0.3){ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.textAlign='center';ctx.fillText('PHÒNG HỌP KÍN',rx+rw+(840-rw)/2,ry+130);ctx.fillText('KHO & LÕI KỸ THUẬT',rx+rw+(840-rw)/2,ry+162);}
  drawRuler(rx,rx+rw,ry+rh+60,'8–10 M ĐÓN SÁNG',AMBER);
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='center';
  ctx.fillText('LAM 45° + KỆ HẮT SÁNG LÊN TRẦN',rx+rw/2,ry-38);
  /* Mini editorial floor-plan zoning (ref 3) at y=745..955 */
  rr(102,750,876,210,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#FEF08A';ctx.fillRect(120,782,470,156);ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.strokeRect(120,782,470,156);
  ctx.fillStyle='#E0F2FE';ctx.fillRect(606,782,190,156);ctx.strokeStyle=BLUE;ctx.strokeRect(606,782,190,156);
  ctx.fillStyle='#CBD5E1';ctx.fillRect(812,782,148,156);ctx.strokeStyle=SLATE;ctx.strokeRect(812,782,148,156);
  ctx.textAlign='center';ctx.font='900 22px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle=AMBER;ctx.fillText('CỤM BÀN LÀM VIỆC (8–10 M)',355,856);
  ctx.font='700 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Mặt bằng sát kính · đủ sáng',355,888);
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('FOCUS ROOM',701,858);
  ctx.fillStyle=SLATE;ctx.fillText('KHO / LÕI',886,858);
  ctx.font='800 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText('MẶT BẰNG PHÂN VÙNG ÁNH SÁNG',120,773);
  ctx.restore();
  /* Step 1 bullet card */
  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · GIỚI HẠN CHIỀU SÂU 8–10 M',540,1124);
  const items=[
    ['Kệ hắt sáng (Light Shelf)','Bật tia nắng lên trần trắng → đi sâu thêm 3–4 m'],
    ['Lam chắn nắng 45°','Chặn chói trực tiếp, giữ tầm nhìn ra ngoài'],
    ['Đẩy kho & lõi vào trong','Nhường 100% mặt tiền sáng cho khu ngồi làm việc']
  ];
  items.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  const e=ease(lt/1.0);
  const lift=lerp(0,92,e); /* ceiling lifts 2.4m -> >=2.8m */
  const ceilY=470-lift,floorY=710;
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  /* Room interior brightening as ceiling lifts */
  const rg=ctx.createLinearGradient(130,0,940,0);
  rg.addColorStop(0,'rgba(254,240,138,0.65)');rg.addColorStop(0.75,'rgba(224,242,254,0.6)');rg.addColorStop(1,'rgba(204,251,241,0.55)');
  ctx.fillStyle=rg;ctx.fillRect(130,ceilY,810,floorY-ceilY);
  ctx.fillStyle='#0F766E';ctx.fillRect(120,ceilY-24,830,24);
  ctx.fillStyle='#475569';ctx.fillRect(120,floorY,830,22);
  ctx.strokeStyle=INK;ctx.lineWidth=4.5;ctx.strokeRect(130,ceilY,810,floorY-ceilY);
  /* Tall curtain wall left + high clerestory vent right */
  ctx.fillStyle='#BAE6FD';ctx.fillRect(122,ceilY,18,floorY-ceilY);ctx.strokeRect(122,ceilY,18,floorY-ceilY);
  ctx.fillStyle='#99F6E4';ctx.fillRect(932,ceilY+14,18,68);ctx.strokeRect(932,ceilY+14,18,68);
  /* Animated cross-airflow streamlines */
  const off=(t*110)%140;
  for(let r=0;r<2;r++){
    const ay=ceilY+68+r*85;
    for(let k=0;k<4;k++){
      const ax=160+((k*210+off)%720);
      arrow(ax,ay,ax+95,ay-r*18,CYAN,6,14);
    }
  }
  /* Desks below */
  drawDesk(175,floorY-46,120,true);drawDesk(375,floorY-46,120,true);drawDesk(575,floorY-46,120,true);drawDesk(765,floorY-46,120,true);
  /* Height callout */
  const hStr=lerp(2.4,3.0,e).toFixed(1).replace('.',',')+' M';
  ctx.save();rr(164,ceilY+18,265,48,24);ctx.fillStyle=TEAL;ctx.fill();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('↕ TRẦN THÔNG THỦY '+hStr,296,ceilY+50);ctx.restore();
  /* 3 modular section thumbnails (ref 4: light well, clerestory, reflector) */
  const cards=[
    ['GIẾNG TRỜI','Đưa sáng vào lõi giữa',GOLD],
    ['CỬA MÁI CLERESTORY','Hút khí nóng & lấy sáng',TEAL],
    ['TẤM PHẢN XẠ','Trần sáng đều, không chói',BLUE]
  ];
  cards.forEach(([ttl,sub,col],i)=>{
    const cx=96+i*302;
    rr(cx,775,280,185,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    /* Mini icon drawing inside card */
    ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(cx+55,798,170,82);
    if(i===0){ctx.fillStyle='#FEF08A';ctx.fillRect(cx+115,798,50,82);arrow(cx+140,788,cx+140,868,GOLD,4,10);}
    if(i===1){ctx.fillStyle='#99F6E4';ctx.fillRect(cx+55,798,170,22);arrow(cx+140,858,cx+205,805,TEAL,4,10);}
    if(i===2){ctx.fillStyle=BLUE;ctx.fillRect(cx+62,824,60,8);arrow(cx+72,822,cx+145,804,AMBER,4,10);arrow(cx+145,804,cx+210,858,GOLD,4,10);}
    ctx.textAlign='center';ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(ttl,cx+140,916);
    ctx.font='700 17px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(sub,cx+140,944);
  });
  ctx.restore();
  /* Explanation card */
  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · NÂNG TRẦN ≥ 2,8 M',540,1124);
  const items=[
    ['Ánh sáng đi sâu thêm +30%','Cửa sổ cao → tia sáng vươn xa hơn vào lòng phòng'],
    ['Thông gió đối lưu tự nhiên','Gió mát lướt ngang, khí nóng thoát ở cửa cao'],
    ['Thoáng đãng, giảm bí bách','Tránh cảm giác trần đè khi làm việc 8 tiếng/ngày']
  ];
  items.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(lt){
  const e=ease(lt/0.9);
  const pct=Math.round(lerp(100,70,e));
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  /* Split BEFORE vs AFTER */
  rr(102,340,420,420,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ TRƯỚC',312,395);
  ctx.fillStyle='#1E293B';ctx.fillRect(142,430,340,175);
  drawDesk(172,560,110,false);drawDesk(332,560,110,false);drawLamp(227,438,1.0);drawLamp(387,438,1.0);
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('100% ĐÈN NGÀY',312,670);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Tối vùng sâu · mỏi mắt',312,718);

  rr(558,340,420,420,20);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('✓ SAU NÂNG CẤP',768,395);
  ctx.fillStyle='#FEFCE8';ctx.fillRect(598,430,340,175);
  drawDesk(628,560,110,true);drawDesk(788,560,110,true);drawLamp(683,438,0.28);drawLamp(843,438,0.28);
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('−30% ĐIỆN',768,670);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('300–500 lux đều · êm mắt',768,718);

  /* Live dimmer progress bar */
  ctx.textAlign='left';ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('CÔNG SUẤT ĐÈN BAN NGÀY',106,834);
  ctx.textAlign='right';ctx.fillStyle=GREEN;ctx.fillText(pct+'%',974,834);
  rr(106,858,868,54,27);ctx.fillStyle='#E2E8F0';ctx.fill();
  rr(106,858,868*(pct/100),54,27);ctx.fillStyle=pct>80?AMBER:GREEN;ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('DIMMING TỰ ĐỘNG −30%',106+434*(pct/100),893);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('HIỆU QUẢ ĐẠT ĐƯỢC',540,1124);
  const wins=[
    ['−30% chi phí điện chiếu sáng','Tắt bớt dãy đèn gần cửa sổ giờ nắng'],
    ['300–500 lux tự nhiên ổn định','Hạn chế chói màn hình máy tính'],
    ['Tăng năng suất & tinh thần','Không gian thoáng, nhịp sinh học tốt hơn']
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
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('TÓM TẮT 3 CON SỐ VÀNG',540,390);
  const chips=[
    ['8–10 M','Chiều sâu đón sáng',AMBER],
    ['≥ 2,8 M','Trần thông thủy',TEAL],
    ['−30%','Điện chiếu sáng ngày',GREEN]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 46px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bàn làm việc của bạn cách cửa sổ bao nhiêu mét?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Bình luận số mét bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Thiết kế văn phòng thoáng sáng & tiết kiệm điện',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/office/',540,1588);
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
  const workDir = path.join(os.tmpdir(), `apc-office3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10020 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-office3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[office-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[office-v3 ERROR]', e); process.exit(1); });
