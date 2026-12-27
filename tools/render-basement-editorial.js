#!/usr/bin/env node
/* APC Design Hub: Basement Ramp Explainer — basement-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 3 uploaded reference visuals:
   1) Red X vs Green Checkmark ramp profiles (Max 15% slope + 3.5–3.6m 6% transition segments).
   2) Modern glass-canopy portal entrance with linear trench drain grating & retaining walls.
   3) Crisp car undercarriage scraping-angle callout with dashed pivot circle right at the crest.
   ZERO floating cars: wheel bottoms sit strictly ON the ramp polyline using exact tangent angle!
   Zero human silhouettes inside cars or scenes.
   PRESERVES exact verbatim Vietnamese audio from basement-v2-vi.mp4 (31.92s, zero drift!).
   Outputs strictly to tools/pilot-sections/basement-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'basement-v2-vi.mp4');
const OUT_MP4 = path.join(OUT_DIR, 'basement-v3-vi.mp4');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DURATION = 31.92;

const TIMELINE = [
  { id: 'hook',    start: 0.00,  end: 6.00,  caption: 'Dốc hầm gắt · Cạ gầm & ngập?' },
  { id: 'step1',   start: 6.00,  end: 11.00, caption: 'Bước 1: Dốc ≤ 15% & chuyển tiếp 3,5 m' },
  { id: 'step2',   start: 11.00, end: 17.00, caption: 'Bước 2: Rãnh chặn & cảm biến CO' },
  { id: 'compare', start: 17.00, end: 21.00, caption: 'So sánh: Cạ gầm vs Êm ái' },
  { id: 'layers',  start: 21.00, end: 28.00, caption: 'Cấu tạo 5 lớp chống trơn & ngập' },
  { id: 'cta',     start: 28.00, end: 31.92, caption: 'Follow Design Hub 🔔' }
];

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

function buildHtml() {
  const safe = JSON.stringify(TIMELINE).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#FAF7F0;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const timeline = ${safe};
const c = document.getElementById('c'), ctx = c.getContext('2d');
const BG='#FAF7F0', INK='#0F172A', NAVY='#0D2B3E', SLATE='#475569';
const BLUE='#0284C7', CYAN='#06B6D4', AMBER='#D97706';
const RED='#DC2626', GREEN='#16A34A', TEAL='#0F766E';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=14){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
/* Sample polyline at x -> returns {y, ang} so car tires sit strictly ON surface! */
function samplePoly(pts, x){
  if(x<=pts[0][0]) return {y:pts[0][1], ang:Math.atan2(pts[1][1]-pts[0][1], pts[1][0]-pts[0][0])};
  for(let i=0;i<pts.length-1;i++){
    const [x1,y1]=pts[i],[x2,y2]=pts[i+1];
    if(x>=x1&&x<=x2){
      const u=(x-x1)/(x2-x1);
      return {y:lerp(y1,y2,u), ang:Math.atan2(y2-y1,x2-x1)};
    }
  }
  const n=pts.length;
  return {y:pts[n-1][1], ang:Math.atan2(pts[n-1][1]-pts[n-2][1], pts[n-1][0]-pts[n-2][0])};
}
/* Car drawn with tire bottoms STRICTLY at local y = 0! */
function drawGroundedCar(pts, cx, scale=1, bodyCol='#334155', facingRight=true){
  const halfWheel=56*scale;
  const pL=samplePoly(pts, cx-halfWheel);
  const pR=samplePoly(pts, cx+halfWheel);
  const midY=(pL.y+pR.y)/2;
  const ang=Math.atan2(pR.y-pL.y, halfWheel*2);
  ctx.save();ctx.translate(cx, midY);ctx.rotate(ang);ctx.scale(facingRight?scale:-scale, scale);
  /* Body shell elevated above tires */
  ctx.fillStyle=bodyCol;ctx.strokeStyle=INK;ctx.lineWidth=3.5;
  ctx.beginPath();
  ctx.moveTo(-98,-18);ctx.lineTo(-98,-48);ctx.lineTo(-60,-56);ctx.lineTo(-32,-88);
  ctx.lineTo(40,-88);ctx.lineTo(66,-56);ctx.lineTo(98,-46);ctx.lineTo(98,-18);ctx.closePath();
  ctx.fill();ctx.stroke();
  /* Windows */
  ctx.fillStyle='#BAE6FD';
  ctx.beginPath();ctx.moveTo(-48,-58);ctx.lineTo(-26,-80);ctx.lineTo(34,-80);ctx.lineTo(54,-58);ctx.closePath();
  ctx.fill();ctx.stroke();
  /* Wheels (radius=19, center at y=-19 -> bottom EXACTLY y=0!) */
  [-56,56].forEach(wx=>{
    ctx.fillStyle='#0F172A';ctx.beginPath();ctx.arc(wx,-19,19,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#CBD5E1';ctx.beginPath();ctx.arc(wx,-19,8,0,Math.PI*2);ctx.fill();
  });
  ctx.restore();
}
function drawRampSlab(pts, bottomY, fillCol, topCol=INK){
  ctx.save();
  ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.lineTo(pts[pts.length-1][0],bottomY);ctx.lineTo(pts[0][0],bottomY);ctx.closePath();
  ctx.fillStyle=fillCol;ctx.fill();
  ctx.strokeStyle=topCol;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke();
  ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(15,23,42,0.038)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'?RED:(bid==='step2'?BLUE:(bid==='layers'?TEAL:GREEN));
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · DỐC GẮT CẠ GẦM & NGẬP', RED],
    step1:['BƯỚC 1: DỐC ≤ 15% & ĐỆM 3,5 M', GREEN],
    step2:['BƯỚC 2: RÃNH CHẶN & CẢM BIẾN CO', BLUE],
    compare:['SO SÁNH: CẠ GẦM VS ÊM ÁI', TEAL],
    layers:['CẤU TẠO 5 LỚP RAM DỐC HẦM', TEAL],
    cta:['DESIGN HUB · RAM DỐC TẦNG HẦM', NAVY]
  };
  const titles={
    hook:['DỐC HẦM KHÔNG CHUYỂN TIẾP','CẠ GẦM XE & TRÀN NƯỚC MƯA'],
    step1:['DỐC ≤ 15% + ĐỆM 3,5 M (6%)','XE GẦM THẤP XUỐNG ÊM RU'],
    step2:['RÃNH CHẶN & CẢM BIẾN CO','CHỐNG NGẬP & HÚT KHÍ ĐỘC'],
    compare:['MỘT KHÚC CHUYỂN TIẾP','KHÁC BIỆT HOÀN TOÀN'],
    layers:['CẤU TẠO 5 LỚP CHUẨN','CHỐNG TRƠN, LẮNG BÙN, KHÔ RÁO'],
    cta:['RAM DỐC NHÀ / TÒA NHÀ BẠN','CÓ BỊ CẠ GẦM KHÔNG?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,58,540,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,83,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,91);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · BASEMENT RAMP',1016,90);ctx.restore();
  const [l1,l2]=titles[bid];
  ctx.save();ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';ctx.fillStyle=NAVY;ctx.fillText(l1,540,182);ctx.fillStyle=pc;ctx.fillText(l2,540,244);ctx.restore();
}
function drawCaption(t){
  let cap='';for(const b of timeline)if(t>=b.start&&t<=b.end)cap=b.caption;
  if(!cap)return;
  ctx.save();rr(84,1738,912,86,43);ctx.fillStyle='rgba(13,43,62,0.94)';ctx.fill();
  ctx.font='900 33px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,1792);ctx.restore();
}

function drawHook(t){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.stroke();
  /* Steep sharp ramp with NO transition */
  const pts=[[110,480],[440,480],[810,730],[965,730]];
  drawRampSlab(pts,815,'#FECDD3',INK);
  /* Rainwater flooding straight down ramp */
  const fl=(t*160)%260;
  arrow(160,464,390,464,BLUE,6,14);
  arrow(460+fl*0.5,495+fl*0.34,540+fl*0.5,550+fl*0.34,BLUE,6,14);
  /* Grounded car scraping right at breakover crest! (Ref 3 exact style!) */
  drawGroundedCar(pts, 440, 1.05, '#334155', true);
  /* Dashed pivot circle right at scraping undercarriage */
  ctx.save();ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.setLineDash([10,8]);
  ctx.beginPath();ctx.arc(440,482,56,0,Math.PI*2);ctx.stroke();ctx.restore();
  /* Big red X badge */
  const p=1+0.07*Math.sin(t*8);
  ctx.save();ctx.translate(870,400);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,40,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-14,-14);ctx.lineTo(14,14);ctx.moveTo(14,-14);ctx.lineTo(-14,14);ctx.stroke();ctx.restore();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';
  ctx.fillText('⚠ CẠ GẦM TẠI ĐỈNH GÃY KHÚC!',440,595);
  rr(104,845,872,118,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('DỐC > 18–20% KHÔNG CHUYỂN TIẾP → CẠ GẦM & TRÀN NƯỚC MƯA',540,896);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Cản trước / đáy pin xe điện dễ va đập trực tiếp xuống mép bê tông.',540,934);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 RỦI RO LỚN Ở RAM DỐC HẦM',540,1112);
  const rows=[
    ['1. Dốc gãy khúc không đoạn đệm','Xe gầm thấp, xe điện rất dễ cạ bụng pin',RED],
    ['2. Thiếu rãnh chặn đầu & cuối dốc','Nước mưa tràn thẳng xuống ngập tầng hầm',BLUE],
    ['3. Hầm bí thiếu cảm biến CO','Khí thải xe tích tụ gây ngạt & mất an toàn',AMBER]
  ];
  rows.forEach(([h,d,col],i)=>{
    const yy=1162+i*155;
    rr(110,yy,860,126,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(110,yy,14,126);
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(h,148,yy+52);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,148,yy+94);
  });
  ctx.restore();
}

function drawStep1(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  /* Smooth transitioned ramp (6% crest 3.5m -> 15% straight -> 6% trough 3.5m) Ref 1 exact! */
  const pts=[[98,465],[250,465],[415,498],[675,650],[840,685],[982,685]];
  drawRampSlab(pts,775,'#99F6E4',INK);
  /* Moving grounded car smoothly rolling down! */
  const cx=lerp(240,790,(lt%3.8)/3.8);
  drawGroundedCar(pts, cx, 0.96, '#0F172A', true);
  /* Dimension brackets for 3.5m 6% transitions */
  ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.setLineDash([6,5]);
  ctx.beginPath();ctx.moveTo(250,465);ctx.lineTo(250,795);ctx.moveTo(415,498);ctx.lineTo(415,795);ctx.stroke();ctx.setLineDash([]);
  arrow(254,795,411,795,TEAL,4,10);arrow(411,795,254,795,TEAL,4,10);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';
  ctx.fillText('3,5 M · 6%',332,830);
  ctx.fillStyle=GREEN;ctx.fillText('DỐC THẲNG TỐI ĐA ≤ 15%',545,540);
  /* Green check badge */
  ctx.fillStyle=GREEN;ctx.beginPath();ctx.arc(885,405,36,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(867,406);ctx.lineTo(880,420);ctx.lineTo(906,390);ctx.stroke();
  rr(104,866,872,96,16);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ CẢ 2 ĐẦU ĐỈNH & CHÂN DỐC ĐỀU CÓ ĐOẠN CHUYỂN TIẾP 3,5 M',540,923);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · ĐỘ DỐC & CHUYỂN TIẾP',540,1118);
  const pts2=[
    ['Đoạn dốc thẳng tối đa ≤ 15%','Đảm bảo lực bám an toàn cả khi trời mưa ướt'],
    ['Chuyển tiếp 3,5 m độ dốc 6–7%','Tách mềm góc gãy tại đỉnh và chân dốc'],
    ['Thông thủy ram dốc ≥ 2,2–2,5 m','Tránh va trần với xe SUV, bán tải có giá nóc']
  ];
  pts2.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(t){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  /* Glass-canopy entrance + trench drain grating + CO exhaust sensor (Ref 2!) */
  const pts=[[100,490],[280,490],[720,730],[960,730]];
  drawRampSlab(pts,815,'#CBD5E1',INK);
  /* Glass canopy overhead */
  ctx.fillStyle='rgba(186,230,253,0.48)';ctx.strokeStyle=INK;ctx.lineWidth=4;
  ctx.fillRect(190,340,560,32);ctx.strokeRect(190,340,560,32);
  ctx.fillRect(220,372,14,118);ctx.fillRect(660,372,14,325);
  /* Linear trench drain grating at threshold & bottom */
  ctx.fillStyle='#0F172A';ctx.fillRect(265,490,48,48);
  ctx.fillRect(720,730,54,48);
  ctx.strokeStyle=CYAN;ctx.lineWidth=4;
  for(let gx=273;gx<310;gx+=10){ctx.beginPath();ctx.moveTo(gx,490);ctx.lineTo(gx,502);ctx.stroke();}
  for(let gx=728;gx<770;gx+=10){ctx.beginPath();ctx.moveTo(gx,730);ctx.lineTo(gx,742);ctx.stroke();}
  /* Water routed down into drain */
  arrow(140,472,272,472,BLUE,6,14);
  arrow(289,538,289,595,BLUE,5,12);
  /* CO sensor & animated exhaust airflow */
  rr(795,430,145,62,14);ctx.fillStyle=TEAL;ctx.fill();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('CẢM BIẾN CO',867,469);
  const off=(t*80)%90;
  arrow(790,620,790+40,515-off*0.2,CYAN,5,12);
  arrow(865,650,865+20,515-off*0.2,CYAN,5,12);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;
  ctx.fillText('RÃNH CHẶN NƯỚC ĐẦU DỐC',290,636);
  rr(104,856,872,106,16);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('MÁI KÍNH + RÃNH SONG CHẮN + QUẠT HÚT CO TỰ ĐỘNG',540,918);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · CHỐNG NGẬP & THÔNG GIÓ',540,1118);
  const pts2=[
    ['Mái kính che mưa hắt vào dốc','Giữ mặt dốc luôn khô ráo, tăng độ bám phanh'],
    ['Rãnh chặn nước & bẫy bùn 2 đầu','Ngăn 100% nước đường tràn xuống tầng hầm'],
    ['Cảm biến CO tự bật quạt hút','Giữ không khí hầm sạch, an toàn cho người']
  ];
  pts2.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  /* TOP: Sharp ramp scraping (X) */
  const badPts=[[115,435],[425,435],[725,585],[920,585]];
  drawRampSlab(badPts,615,'#FECDD3',INK);
  drawGroundedCar(badPts, 425, 0.72, '#334155', true);
  ctx.save();ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(425,435,38,0,Math.PI*2);ctx.stroke();ctx.restore();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='left';ctx.fillText('✗ GÃY KHÚC — CẠ GẦM',125,375);

  /* BOTTOM: Transitioned ramp smooth (Checkmark) */
  const goodPts=[[115,745],[315,745],[455,775],[645,880],[795,905],[920,905]];
  drawRampSlab(goodPts,950,'#99F6E4',INK);
  drawGroundedCar(goodPts, 480, 0.72, '#0F172A', true);
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='left';ctx.fillText('✓ ĐỆM 3,5 M (6%) — ÊM RU',125,692);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('KHÁC BIỆT KHI SỬ DỤNG THỰC TẾ',540,1118);
  const wins=[
    ['Bảo vệ gầm xe & pin xe điện','Không còn cạ cản trước hay đáy xe khi ra vào'],
    ['An toàn tuyệt đối mùa mưa lớn','Mặt dốc có rãnh ma sát + rãnh chặn nước'],
    ['Tối ưu tuổi thọ kết cấu hầm','Khô ráo, không thấm ngược chân vách']
  ];
  wins.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawLayers(){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('CẤU TẠO 5 LỚP RAM DỐC CHUẨN KỸ THUẬT',540,360);
  const layers=[
    ['1 · Bề mặt xẻ rãnh chống trượt','Tạo ma sát cao khi trời mưa ướt','#475569',52],
    ['2 · Rãnh thu & bẫy bùn lắng','Chặn cát rác trước khi vào bơm','#0284C7',52],
    ['3 · Hố ga & bơm chìm thoát ngập','2 bơm luân phiên có phao tự động','#0F766E',52],
    ['4 · Bản bê tông dốc chịu tải','Dày ≥ 180–200 mm có lưới thép','#64748B',52],
    ['5 · Màng chống thấm ngược đáy','Ngăn nước ngầm đẩy ẩm vào hầm','#16A34A',52]
  ];
  layers.forEach(([h,d,col,lh],i)=>{
    const yy=418+i*104;
    ctx.fillStyle=col;ctx.fillRect(110,yy,265,lh);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(110,yy,265,lh);
    ctx.beginPath();ctx.moveTo(375,yy+lh/2);ctx.lineTo(432,yy+lh/2);ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(375,yy+lh/2,6,0,Math.PI*2);ctx.fill();
    ctx.textAlign='left';ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText(h,452,yy+24);
    ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,452,yy+50);
  });
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('CHECKLIST NGHIỆM THU NHANH',540,1118);
  const chk=[
    ['Độ dốc thẳng ≤ 15% · Đệm 3,5 m (6%)','Thử thực tế bằng xe sedan gầm thấp'],
    ['Dội nước kiểm tra rãnh chặn & bẫy bùn','Đảm bảo nước thoát nhanh, không tràn'],
    ['Test cảm biến CO & phao bơm chìm','Hoạt động tự động khi mất điện có nguồn dự phòng']
  ];
  chk.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawEndCard(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 CON SỐ VÀNG RAM DỐC HẦM',540,390);
  const chips=[
    ['≤ 15%','Độ dốc thẳng',GREEN],
    ['3,5 M','Đoạn đệm 6%',TEAL],
    ['2 BƠM','Chống ngập hầm',BLUE]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('Ram dốc chỗ bạn ở có hay bị cạ gầm không?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bình luận chia sẻ bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=NAVY;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Thiết kế tầng hầm & ram dốc chuẩn QCVN',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/basement/',540,1588);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook')drawHook(t);
  else if(b.id==='step1')drawStep1(lt,t);
  else if(b.id==='step2')drawStep2(t);
  else if(b.id==='compare')drawCompare();
  else if(b.id==='layers')drawLayers();
  else drawEndCard(t);
  drawCaption(t);
  return c.toDataURL('image/jpeg',0.90);
};
</script></body></html>`;
}

async function main() {
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-basement3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10200 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-basement3-chrome-${process.pid}-${Date.now()}`);

  execFileSync(ffmpeg, ['-y', '-i', SRC_MP4, '-vn', '-acodec', 'copy', audioCopy], { stdio: 'ignore' });
  fs.writeFileSync(stagePath, buildHtml(), 'utf8');

  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${userDataDir}`, 'about:blank'], { stdio: 'ignore' });
  try {
    const cdp = new CDP(await waitForDebugger(dbgPort));
    await cdp.ready; await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: 'file:///' + stagePath.replace(/\\/g, '/') });
    await sleep(350);

    const fps = 30, totalFrames = Math.ceil(DURATION * fps);
    const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-i', audioCopy, '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', '-shortest', OUT_MP4], { stdio: ['pipe', 'ignore', 'pipe'] });
    for (let f = 0; f < totalFrames; f++) {
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${(f / fps).toFixed(4)})`, returnByValue: true });
      const buf = Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64');
      if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (code) => code === 0 ? res() : rej(new Error(`ffmpeg ${code}`))));
    cdp.close();
    console.log(`[basement-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${DURATION.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[basement-v3 ERROR]', e); process.exit(1); });
