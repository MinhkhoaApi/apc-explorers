#!/usr/bin/env node
/* APC Design Hub: Apartment 70m² Floor-Plan Explainer — unit-design-v3-vi.mp4 (9:16, vi, 30fps).
   Matches the 4 uploaded "PLAN ATTACK" CAD floor-plan reference images:
   - Crisp black structural walls on warm clean drafting paper.
   - Red "CHƯA TỐI ƯU" vs Green "TỐI ƯU HƠN" pill badges.
   - Pulsing red X markers over dead winding corridors, door clashes & dark corners.
   - Color-coded CAD furniture: Amber/Gold = living/dining/bedroom, Crimson = wet core (WC/kitchen/W&D).
   - Dashed sightline rays + animated daylight/airflow arrows through the open loggia.
   - Smooth +12% usable area gauge on the exact same 70m² footprint.
   Zero human silhouettes (strictly clean architectural CAD clarity).
   PRESERVES exact verbatim Vietnamese audio from unit-design-v2-vi.mp4 (28.46s, zero drift!).
   Outputs strictly to tools/pilot-sections/unit-design-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'unit-design-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'unit-design-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'unit-design-v3-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#FAF8F4;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const BG='#FAF8F4', INK='#111827', SLATE='#475569';
const AMBER='#D97706', GOLD='#F59E0B', WET='#DC2626', RED='#DC2626';
const GREEN='#22C55E', DARKGREEN='#15803D', BLUE='#0284C7', CYAN='#06B6D4', TEAL='#0F766E';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=14){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function redX(cx,cy,sz=22,scale=1){
  ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
  ctx.strokeStyle='#FFFFFF';ctx.lineWidth=13;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-sz,-sz);ctx.lineTo(sz,sz);ctx.moveTo(sz,-sz);ctx.lineTo(-sz,sz);ctx.stroke();
  ctx.strokeStyle=RED;ctx.lineWidth=8;
  ctx.beginPath();ctx.moveTo(-sz,-sz);ctx.lineTo(sz,sz);ctx.moveTo(sz,-sz);ctx.lineTo(-sz,sz);ctx.stroke();
  ctx.restore();
}
function greenCheck(cx,cy,sz=26){
  ctx.save();ctx.translate(cx,cy);ctx.strokeStyle=GREEN;ctx.lineWidth=10;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(-sz*0.65,0);ctx.lineTo(-sz*0.15,sz*0.55);ctx.lineTo(sz*0.75,-sz*0.55);ctx.stroke();ctx.restore();
}
function pill(cx,cy,text,bg,w=270,h=50){
  ctx.save();rr(cx-w/2,cy-h/2,w,h,12);ctx.fillStyle=bg;ctx.fill();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(text,cx,cy+9);ctx.restore();
}
function drawBed(x,y,w,h,col=AMBER){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.fillStyle='#FFFBEB';
  ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
  ctx.fillStyle='#FDE68A';ctx.fillRect(x+8,y+8,w*0.4-8,20);ctx.strokeRect(x+8,y+8,w*0.4-8,20);
  ctx.fillRect(x+w*0.5+4,y+8,w*0.42,20);ctx.strokeRect(x+w*0.5+4,y+8,w*0.42,20);
  ctx.beginPath();ctx.moveTo(x,y+h*0.42);ctx.lineTo(x+w,y+h*0.42);ctx.stroke();ctx.restore();
}
function drawSofa(x,y,w,h,col=AMBER){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.fillStyle='#FFFBEB';
  ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
  ctx.fillRect(x,y,14,h);ctx.strokeRect(x,y,14,h);
  ctx.beginPath();ctx.moveTo(x+14,y+h*0.5);ctx.lineTo(x+w,y+h*0.5);ctx.stroke();ctx.restore();
}

/* Bad 70m² CAD plan ("Terrible") */
function drawBadPlan(x,y,w,h,t,pulse=true){
  const p=pulse?1+0.12*Math.sin(t*7):1;
  ctx.save();
  /* Outer black structural walls */
  ctx.fillStyle='#FFFFFF';ctx.fillRect(x,y,w,h);
  /* Dead winding corridor shading */
  ctx.fillStyle='rgba(220,38,38,0.12)';ctx.fillRect(x+w*0.30,y+h*0.36,w*0.42,h*0.26);
  ctx.fillRect(x+w*0.30,y+h*0.62,w*0.18,h*0.38);
  ctx.strokeStyle=INK;ctx.lineWidth=7;ctx.strokeRect(x,y,w,h);
  /* Internal partitions creating awkward dark rooms & long corridor */
  ctx.lineWidth=4;
  /* WC1 top-left (split!) */
  ctx.strokeRect(x,y,w*0.28,h*0.28);
  /* Bedroom 1 dark corner */
  ctx.strokeRect(x,y+h*0.28,w*0.30,h*0.36);
  /* Kitchen squeezed dark */
  ctx.strokeRect(x+w*0.48,y+h*0.62,w*0.52,h*0.38);
  /* Living room blocked */
  ctx.strokeRect(x+w*0.28,y,w*0.42,h*0.36);
  /* WC2 far right (scattered wet!) */
  ctx.strokeRect(x+w*0.70,y,w*0.30,h*0.32);
  /* Room labels */
  ctx.font='800 17px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.textAlign='center';
  ctx.fillText('WC 1',x+w*0.14,y+h*0.16);
  ctx.fillText('PN TỐI',x+w*0.15,y+h*0.47);
  ctx.fillText('WC 2',x+w*0.85,y+h*0.17);
  ctx.fillText('KHÁCH',x+w*0.49,y+h*0.19);
  ctx.fillText('BẾP',x+w*0.74,y+h*0.82);
  ctx.fillText('HÀNH LANG CHẾT',x+w*0.51,y+h*0.50);
  /* Red X markers (signature PLAN ATTACK style) */
  redX(x+w*0.16,y+h*0.33,14,p);
  redX(x+w*0.39,y+h*0.76,14,p);
  redX(x+w*0.52,y+h*0.42,14,p);
  redX(x+w*0.78,y+h*0.36,14,p);
  ctx.restore();
}

/* Optimized 70m² CAD plan ("Much Better") */
function drawGoodPlan(x,y,w,h,showSight=true,t=0){
  ctx.save();
  ctx.fillStyle='#FFFFFF';ctx.fillRect(x,y,w,h);
  /* Zoning soft washes */
  ctx.fillStyle='rgba(254,243,199,0.52)';ctx.fillRect(x+w*0.40,y,w*0.60,h*0.68); /* Public living/dining */
  ctx.fillStyle='rgba(224,242,254,0.45)';ctx.fillRect(x,y,w*0.40,h*0.68); /* Quiet bedrooms */
  ctx.fillStyle='rgba(254,226,226,0.55)';ctx.fillRect(x,y+h*0.68,w*0.62,h*0.32); /* Clustered wet core! */
  ctx.strokeStyle=INK;ctx.lineWidth=7;ctx.strokeRect(x,y,w,h);
  /* Loggia opening at top-right */
  ctx.fillStyle='#E0F2FE';ctx.fillRect(x+w*0.44,y-22,w*0.52,22);ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.strokeRect(x+w*0.44,y-22,w*0.52,22);
  /* Clean interior walls */
  ctx.strokeStyle=INK;ctx.lineWidth=4;
  ctx.beginPath();
  ctx.moveTo(x+w*0.40,y);ctx.lineTo(x+w*0.40,y+h*0.68);
  ctx.moveTo(x,y+h*0.34);ctx.lineTo(x+w*0.40,y+h*0.34);
  ctx.moveTo(x,y+h*0.68);ctx.lineTo(x+w*0.62,y+h*0.68);
  ctx.moveTo(x+w*0.32,y+h*0.68);ctx.lineTo(x+w*0.32,y+h);
  ctx.moveTo(x+w*0.62,y+h*0.68);ctx.lineTo(x+w*0.62,y+h);
  ctx.stroke();
  /* Amber CAD furniture (living/bedrooms) */
  drawBed(x+18,y+18,w*0.26,h*0.22,AMBER);
  drawBed(x+18,y+h*0.38,w*0.26,h*0.22,AMBER);
  drawSofa(x+w*0.76,y+h*0.14,w*0.18,h*0.32,AMBER);
  ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.strokeRect(x+w*0.48,y+h*0.40,w*0.20,h*0.14); /* Dining */
  /* Crimson CAD wet core (clustered WC1 + WC2 + Kitchen!) */
  ctx.strokeStyle=WET;ctx.lineWidth=3;
  ctx.strokeRect(x+14,y+h*0.72,w*0.24,h*0.24);
  ctx.strokeRect(x+w*0.36,y+h*0.72,w*0.22,h*0.24);
  /* Sightline dashed rays out to loggia (PLAN ATTACK signature!) */
  if(showSight){
    ctx.save();ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.setLineDash([7,6]);
    ctx.beginPath();ctx.moveTo(x+w*0.58,y+h*0.47);ctx.lineTo(x+w*0.52,y-18);
    ctx.moveTo(x+w*0.58,y+h*0.47);ctx.lineTo(x+w*0.92,y-18);ctx.stroke();ctx.restore();
    const off=(t*45)%24;
    arrow(x+w*0.68,y-14,x+w*0.68,y+72+off,BLUE,5,12);
    arrow(x+w*0.84,y-14,x+w*0.84,y+72+off,CYAN,5,12);
  }
  ctx.font='800 16px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ctx.fillStyle=TEAL;ctx.fillText('LÔ GIA THOÁNG',x+w*0.70,y-30);
  ctx.fillStyle=AMBER;ctx.fillText('KHÁCH · ĂN',x+w*0.62,y+h*0.32);
  ctx.fillStyle=WET;ctx.fillText('TRỤC NƯỚC GOM',x+w*0.31,y+h*0.96);
  ctx.fillStyle=INK;ctx.fillText('PN 1',x+w*0.22,y+h*0.30);ctx.fillText('PN 2',x+w*0.22,y+h*0.64);
  ctx.restore();
}

function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(17,24,39,0.035)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?BLUE:DARKGREEN);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · CÙNG 70 M² SAO KHÁC BIỆT?', RED],
    mistake:['✗ HÀNH LANG CHẾT NUỐT DIỆN TÍCH', RED],
    step1:['BƯỚC 1: TÁCH ĐỘNG / TĨNH & GOM TRỤC', AMBER],
    step2:['BƯỚC 2: MỞ THÔNG LÔ GIA', BLUE],
    compare:['BƯỚC 3: +12% DIỆN TÍCH THỰC', DARKGREEN],
    cta:['DESIGN HUB · MẶT BẰNG CĂN HỘ', TEAL]
  };
  const titles={
    hook:['CÙNG CĂN HỘ 70 M²','SAO Ở KHÁC XA NHAU?'],
    mistake:['HÀNH LANG DÀI NGOẰNG','PHÒNG NGỦ TỐI, WC PHÂN TÁN'],
    step1:['TÁCH KHU ĐỘNG & TĨNH','GOM TRỤC NƯỚC VỀ 1 CỤM'],
    step2:['MỞ THÔNG TRỤC LÔ GIA','ÁNH SÁNG & GIÓ XUYÊN PHÒNG'],
    compare:['+12% DIỆN TÍCH SỬ DỤNG','CÙNG NGÂN SÁCH 70 M²'],
    cta:['CĂN HỘ BẠN ĐANG Ở','MẤY PHÒNG NGỦ?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,58,560,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,83,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,91);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · UNIT PLAN',1016,90);ctx.restore();
  const [l1,l2]=titles[bid];
  ctx.save();ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';ctx.fillStyle=INK;ctx.fillText(l1,540,182);ctx.fillStyle=pc;ctx.fillText(l2,540,244);ctx.restore();
}
function drawCaption(t){
  let cap='';for(const b of timeline)for(const s of b.subtitles)if(t>=s.start&&t<=s.end)cap=s.caption;
  if(!cap)return;
  ctx.save();rr(84,1738,912,86,43);ctx.fillStyle='rgba(17,24,39,0.94)';ctx.fill();
  ctx.font='900 33px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,1792);ctx.restore();
}

function drawHookMistake(t,isMistake){
  ctx.save();rr(64,295,952,715,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  pill(302,354,'✗ CHƯA TỐI ƯU',RED,290,50);
  pill(778,354,'✓ TỐI ƯU HƠN',DARKGREEN,290,50);
  /* Side-by-side PLAN ATTACK comparison */
  drawBadPlan(98,420,408,420,t,true);
  drawGoodPlan(574,420,408,420,true,t);
  redX(302,912,26,1);
  greenCheck(778,912,30);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ctx.fillStyle=RED;ctx.fillText('Mất 8–10 m² hành lang',302,970);
  ctx.fillStyle=DARKGREEN;ctx.fillText('Rộng thoáng, đủ sáng tự nhiên',778,970);
  ctx.restore();

  ctx.save();rr(64,1045,952,635,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText(isMistake?'3 LỖI MẶT BẰNG NGỐN DIỆN TÍCH NHẤT':'SO SÁNH NHANH CÙNG 70 M²',540,1115);
  const rows=[
    ['✗ Hành lang dài ngoằn ngoèo','Mất trắng 10–15% diện tích sử dụng thực',RED],
    ['✗ Trục nước (WC · Bếp) rải rác','Tốn thêm ống kỹ thuật, khó sửa chữa rò rỉ',AMBER],
    ['✗ Phòng ngủ nằm góc bí tối','Thiếu gió, không có tầm nhìn ra lô gia',RED]
  ];
  rows.forEach(([h,d,col],i)=>{
    const yy=1170+i*152;
    rr(110,yy,860,122,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(110,yy,14,122);
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(h,148,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,148,yy+90);
  });
  ctx.restore();
}

function drawStep1(lt,t){
  ctx.save();rr(64,295,952,715,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=4;ctx.stroke();
  pill(540,352,'TÁCH KHU ĐỘNG / TĨNH & GOM TRỤC NƯỚC',AMBER,650,48);
  drawGoodPlan(220,445,640,460,false,t);
  /* Legend swatches below plan */
  const leg=[['Vàng: Khách · Ăn · PN',AMBER,190],['Đỏ: Gom Bếp · WC',WET,540],['Xanh: Khu tĩnh thoáng',BLUE,865]];
  leg.forEach(([txt,col,lx])=>{
    ctx.fillStyle=col;ctx.fillRect(lx-120,940,22,22);
    ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(txt,lx-88,958);
  });
  ctx.restore();

  ctx.save();rr(64,1045,952,635,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · TÁCH ĐỘNG / TĨNH',540,1118);
  const pts=[
    ['Phòng khách & bếp tách khỏi phòng ngủ','Tiếp khách ồn không ảnh hưởng giấc ngủ'],
    ['Gom bếp + 2 WC chung 1 trục hộp gen','Tiết kiệm đường ống, dễ chống thấm & bảo trì'],
    ['Triệt tiêu hành lang dài chết diện tích','Đi từ cửa chính vào không gian mở ngay']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1175+i*152;
    rr(112,yy,856,120,18);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  ctx.save();rr(64,295,952,715,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  pill(540,352,'MỞ THÔNG TẦM NHÌN & LÔ GIA',BLUE,560,48);
  drawGoodPlan(220,445,640,460,true,t);
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';
  ctx.fillText('✓ Trục gió mát & ánh sáng xuyên thẳng từ lô gia vào bàn ăn',540,956);
  ctx.restore();

  ctx.save();rr(64,1045,952,635,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · ĐÓN GIÓ & ÁNH SÁNG',540,1118);
  const pts=[
    ['Nối liền Khách – Ăn hướng lô gia','Nhìn sâu, cảm giác căn hộ rộng hơn 20%'],
    ['Tối ưu cửa kính đón gió tự nhiên','Giảm dùng máy lạnh & đèn ban ngày'],
    ['Không còn phòng ngủ tối bí kín','Mọi không gian chính đều có ô lấy sáng']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1175+i*152;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(lt){
  const e=ease(lt/0.9);
  const gain=lerp(0,12,e).toFixed(1).replace('.',',');
  const sqm=lerp(56,64.4,e).toFixed(1).replace('.',',');
  ctx.save();rr(64,295,952,715,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=DARKGREEN;ctx.lineWidth=4;ctx.stroke();
  pill(302,354,'✗ CŨ: 56 M² THỰC',RED,290,48);
  pill(778,354,'✓ MỚI: 64,4 M² THỰC',DARKGREEN,300,48);
  drawBadPlan(98,420,408,350,0,false);
  drawGoodPlan(574,420,408,350,true,0);
  /* +12% smooth reclaimed-area gauge */
  ctx.textAlign='left';ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('DIỆN TÍCH SỬ DỤNG THỰC (CÙNG 70 M²)',104,845);
  ctx.textAlign='right';ctx.fillStyle=DARKGREEN;ctx.fillText(sqm+' m² (+'+gain+'%)',976,845);
  rr(104,868,872,58,29);ctx.fillStyle='#E2E8F0';ctx.fill();
  rr(104,868,872*(lerp(0.76,0.92,e)),58,29);ctx.fillStyle=GREEN;ctx.fill();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('LẤY LẠI +8,4 M² THỰC TẾ',104+436*lerp(0.76,0.92,e),905);
  ctx.restore();

  ctx.save();rr(64,1045,952,635,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=DARKGREEN;ctx.textAlign='center';ctx.fillText('LỢI ÍCH CÙNG NGÂN SÁCH 70 M²',540,1118);
  const wins=[
    ['+12% diện tích sử dụng thực','Tương đương lời thêm ~1 phòng làm việc nhỏ'],
    ['Ở thoáng hơn, đỡ tiền điện','Gió & nắng xuyên sâu từ trục lô gia'],
    ['Tiết kiệm chi phí ống & chống thấm','Gom trục ướt gọn gàng tại 1 vị trí']
  ];
  wins.forEach(([h,d],i)=>{
    const yy=1175+i*152;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=DARKGREEN;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawEndCard(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('3 BÍ QUYẾT BỐ TRÍ CĂN HỘ',540,390);
  const chips=[
    ['TÁCH','Động / tĩnh rõ',AMBER],
    ['GOM','Trục nước 1 cụm',WET],
    ['+12%','Diện tích dùng thực',DARKGREEN]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Căn hộ bạn đang ở mấy phòng ngủ?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bình luận 1PN / 2PN / 3PN bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Tối ưu mặt bằng căn hộ & không gian sống',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/unit-design/',540,1588);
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
  const workDir = path.join(os.tmpdir(), `apc-unit3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10140 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-unit3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[unit-design-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[unit-design-v3 ERROR]', e); process.exit(1); });
