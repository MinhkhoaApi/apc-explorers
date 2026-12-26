#!/usr/bin/env node
/* APC Design Hub: Architectural Acoustics Explainer — acoustics-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 5 uploaded reference visuals:
   1) X vs Checkmark room-to-room sound-path comparison (duct/wall flanking vs lined absorption).
   2) Cutaway wall assembly with crisp horizontal leader lines.
   3) Layered isometric peel-back cutaway (concrete / mineral wool / air cavity / cladding).
   4) Emission room -> Wall cavity (reflected/trapped dashed waves) -> Receiving room.
   5) Animated wave-absorption attenuation curve (85 dB tall wave -> < 35 dB calm wave).
   Zero human silhouettes (strictly clean architectural clarity).
   PRESERVES exact verbatim Vietnamese audio from acoustics-v2-vi.mp4 (33.88s, zero drift!).
   Outputs strictly to tools/pilot-sections/acoustics-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'acoustics-v2-vi.mp4');
const OUT_MP4 = path.join(OUT_DIR, 'acoustics-v3-vi.mp4');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DURATION = 33.88;

const TIMELINE = [
  { id: 'hook',   start: 0.00,  end: 6.00,  caption: 'Vách đơn mỏng 32 dB?' },
  { id: 'step1',  start: 6.00,  end: 12.00, caption: 'Bước 1: Khung đôi + doăng cao su' },
  { id: 'step2',  start: 12.00, end: 19.00, caption: 'Bước 2: Bông khoáng & đối phản' },
  { id: 'step3',  start: 19.00, end: 26.00, caption: '5 lớp cách âm · Giảm xuống < 35 dB' },
  { id: 'result', start: 26.00, end: 31.00, caption: 'Đạt chuẩn STC > 50 · Riêng tư' },
  { id: 'cta',    start: 31.00, end: 33.88, caption: 'Follow Design Hub 🔔' }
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
const BLUE='#0284C7', CYAN='#06B6D4', AMBER='#D97706', WOOL='#EAB308';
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
function drawWave(x1,x2,cy,amp1,amp2,freq,t,col,lw=5){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineCap='round';ctx.beginPath();
  const n=90;
  for(let i=0;i<=n;i++){
    const u=i/n,x=lerp(x1,x2,u),amp=lerp(amp1,amp2,u);
    const y=cy+Math.sin(u*freq-t*8)*amp;
    i?ctx.lineTo(x,y):ctx.moveTo(x,y);
  }
  ctx.stroke();ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(15,23,42,0.038)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'?RED:(bid==='step1'?AMBER:(bid==='step2'?BLUE:GREEN));
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · VÁCH ĐƠN CHỈ 32 dB', RED],
    step1:['BƯỚC 1: KHUNG ĐÔI + DOĂNG CAO SU', AMBER],
    step2:['BƯỚC 2: BÔNG KHOÁNG & ĐỐI PHẢN', BLUE],
    step3:['CẤU TẠO 5 LỚP · 85 → < 35 dB', TEAL],
    result:['CHUẨN CÁCH ÂM STC > 50', GREEN],
    cta:['DESIGN HUB · CÁCH ÂM KIẾN TRÚC', NAVY]
  };
  const titles={
    hook:['VÁCH ĐƠN MỎNG 32 dB','TIẾNG TV & BƯỚC CHÂN XUYÊN THẲNG'],
    step1:['KHUNG ĐÔI SO LE + DOĂNG','CẮT ĐỨT CẦU TRUYỀN RUNG'],
    step2:['BÔNG KHOÁNG & KHOANG KHÍ','PHẢN XẠ & HÚT SÓNG ÂM'],
    step3:['CẤU TẠO 5 LỚP CÁCH ÂM','85 dB GIẢM XUỐNG < 35 dB'],
    result:['ĐẠT CHUẨN STC > 50','NGỦ NGON · TẬP TRUNG · RIÊNG TƯ'],
    cta:['PHÒNG NHÀ BẠN CÓ BỊ','ỒN XUYÊN VÁCH KHÔNG?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,58,540,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,83,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,91);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · ACOUSTICS',1016,90);ctx.restore();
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
  /* Two rooms divided by thin single wall (32 dB) + flanking duct overhead (Ref 1!) */
  ctx.fillStyle='#FEF2F2';ctx.fillRect(102,380,418,390);
  ctx.fillStyle='#F8FAFC';ctx.fillRect(560,380,418,390);
  /* Thin single wall */
  ctx.fillStyle='#64748B';ctx.fillRect(520,380,40,390);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(520,380,40,390);
  /* Unlined duct overhead letting flanking noise jump across */
  ctx.fillStyle='#E2E8F0';ctx.fillRect(360,330,360,50);ctx.strokeRect(360,330,360,50);
  ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.setLineDash([10,8]);ctx.lineDashOffset=-(t*60);
  ctx.beginPath();ctx.moveTo(395,380);ctx.lineTo(490,342);ctx.lineTo(600,368);ctx.lineTo(685,380);ctx.stroke();ctx.setLineDash([]);
  /* Pulsing TV soundwaves + footstep impact arrows shooting straight through */
  drawWave(145,935,545,42,32,26,t,RED,6);
  arrow(210,750,360,710,RED,5,12);
  arrow(560,645,735,645,RED,5,12);
  /* Room labels & big red X */
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';
  ctx.fillText('PHÒNG KHÁCH (TV 85 dB)',310,432);
  ctx.fillText('PHÒNG NGỦ (BỊ ỒN)',770,432);
  ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('Vách đơn 32 dB',540,816);
  const p=1+0.07*Math.sin(t*8);
  ctx.save();ctx.translate(770,560);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-15,-15);ctx.lineTo(15,15);ctx.moveTo(15,-15);ctx.lineTo(-15,15);ctx.stroke();ctx.restore();
  rr(102,860,876,102,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('✗ ÂM THANH ĐI XUYÊN VÁCH + TRUYỀN VÒNG QUA ỐNG GIÓ',540,920);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 ĐƯỜNG TRUYỀN TIẾNG ỒN PHỔ BIẾN',540,1112);
  const rows=[
    ['1. Truyền thẳng qua vách (Airborne)','Tiếng nói, TV xuyên vách đơn mỏng 32 dB',RED],
    ['2. Va chạm kết cấu (Impact)','Tiếng bước chân, kéo ghế rung truyền qua sàn',AMBER],
    ['3. Truyền vòng hở (Flanking)','Âm lọt qua ống gió, khe cửa & khung kim loại',RED]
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
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=4;ctx.stroke();
  /* Staggered double metal stud framing + rubber isolation gaskets */
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('MẶT BẰNG KHUNG XƯƠNG ĐÔI SO LE (CẮT CẦU RUNG)',540,355);
  /* Concrete slab top & bottom with black rubber acoustic gaskets */
  ctx.fillStyle='#94A3B8';ctx.fillRect(130,395,820,44);ctx.fillRect(130,800,820,44);
  /* Black rubber isolation gasket strips */
  ctx.fillStyle='#0F172A';ctx.fillRect(130,439,820,16);ctx.fillRect(130,784,820,16);
  ctx.font='800 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.fillText('DOĂNG CAO SU GIẢM CHẤN (ISOLATION GASKET)',540,482);
  /* Staggered front & back studs sliding into place */
  const sep=lerp(0,22,e);
  for(let i=0;i<3;i++){
    const bx=220+i*250;
    ctx.fillStyle='#64748B';ctx.strokeStyle=INK;ctx.lineWidth=3;
    ctx.fillRect(bx,510-sep,48,250);ctx.strokeRect(bx,510-sep,48,250); /* Front stud */
    ctx.fillStyle='#0284C7';
    ctx.fillRect(bx+110,510+sep,48,250);ctx.strokeRect(bx+110,510+sep,48,250); /* Staggered rear stud */
  }
  /* Vibration break callout */
  rr(120,874,840,86,16);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.fillText('✓ 2 hàng khung tách rời — rung động không truyền thẳng sang bên kia!',540,926);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · KHUNG ĐÔI + DOĂNG CAO SU',540,1118);
  const pts=[
    ['Khung xương đôi đặt so le','Triệt tiêu cầu âm kim loại giữa 2 mặt vách'],
    ['Doăng cao su / neoprene chân vách','Ngắt rung truyền từ sàn bê tông & trần'],
    ['Trám kín keo silicone đàn hồi','Không để lọt khe hở 1–2 mm gây rò âm']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  /* Emission room -> Cavity filled with mineral wool -> Receiving room (Ref 4!) */
  ctx.fillStyle='#FEF2F2';ctx.fillRect(102,355,348,430);
  ctx.fillStyle='#F0FDF4';ctx.fillRect(630,355,348,430);
  /* Wall cavity with yellow mineral wool cross-hatch */
  ctx.fillStyle='#FEF08A';ctx.fillRect(450,355,180,430);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(450,355,180,430);
  ctx.strokeStyle='rgba(202,138,4,0.45)';ctx.lineWidth=2;
  for(let y=365;y<780;y+=24){ctx.beginPath();ctx.moveTo(455,y);ctx.lineTo(625,y+18);ctx.moveTo(625,y);ctx.lineTo(455,y+18);ctx.stroke();}
  /* Drywall boards */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(450,355,18,430);ctx.fillRect(612,355,18,430);
  /* Incident waves hitting cavity */
  arrow(160,470,444,495,BLUE,6,14);
  arrow(160,570,444,570,BLUE,6,14);
  arrow(160,670,444,645,BLUE,6,14);
  /* Trapped reflected dashed waves bouncing inside cavity */
  ctx.save();ctx.strokeStyle=CYAN;ctx.lineWidth=4;ctx.setLineDash([7,6]);ctx.lineDashOffset=-(t*40);
  ctx.beginPath();ctx.moveTo(472,495);ctx.lineTo(540,445);ctx.lineTo(598,520);ctx.lineTo(510,595);ctx.lineTo(590,665);ctx.stroke();ctx.restore();
  /* Weak damped green wave exiting receiving side */
  drawWave(642,925,570,12,4,22,t,GREEN,4.5);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ctx.fillStyle=NAVY;ctx.fillText('PHÒNG PHÁT',276,400);
  ctx.fillText('BÔNG KHOÁNG',540,400);
  ctx.fillText('PHÒNG THU (YÊN TĨNH)',804,400);
  /* Split X vs Checkmark bar below */
  rr(102,824,422,132,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('✗ VÁCH ĐƠN: LỌT ÂM',313,878);
  ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Âm đi thẳng sang phòng ngủ',313,918);
  rr(556,824,422,132,16);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ VÁCH ĐÔI BÔNG: ÊM',767,878);
  ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Bẫy & tiêu tán năng lượng âm',767,918);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · BÔNG KHOÁNG & ĐỐI PHẢN',540,1118);
  const pts=[
    ['Bông khoáng Rockwool 60–80 kg/m³','Hấp thụ dải tần giọng nói trung & cao hiệu quả'],
    ['Chừa khoang khí đệm 20–50 mm','Làm lệch pha, giảm cộng hưởng trong vách'],
    ['Tiêu âm trong ống gió xuyên phòng','Ngăn âm thanh truyền vòng qua hệ MEP']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep3(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  /* Top: 5-layer acoustic wall cutaway with crisp horizontal leader lines (Ref 2 + Ref 3!) */
  const layers=[
    ['1 · Thạch cao 2 lớp (12,5×2 mm)','#CBD5E1',38],
    ['2 · Khung thép đôi + doăng cao su','#64748B',36],
    ['3 · Bông khoáng Rockwool 60–80 kg/m³','#FACC15',56],
    ['4 · Khoang khí cách âm đệm','#E0F2FE',32],
    ['5 · Thạch cao hoàn thiện ngoài','#CBD5E1',38]
  ];
  let yy=355;
  layers.forEach(([lbl,col,h])=>{
    ctx.fillStyle=col;ctx.fillRect(120,yy,320,h);ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.strokeRect(120,yy,320,h);
    ctx.beginPath();ctx.moveTo(440,yy+h/2);ctx.lineTo(500,yy+h/2);ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.fillStyle=TEAL;ctx.beginPath();ctx.arc(440,yy+h/2,5,0,Math.PI*2);ctx.fill();
    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='left';ctx.fillText(lbl,518,yy+h/2+7);
    yy+=h+14;
  });
  /* Bottom: Wave-absorption attenuation curve 85 dB -> < 35 dB (Ref 5 exact visual!) */
  rr(102,665,876,295,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('ĐƯỜNG SUY GIẢM NĂNG LƯỢNG ÂM (85 dB → < 35 dB)',540,708);
  /* Acoustic panel barrier in middle */
  ctx.fillStyle='#E7D8C3';ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.fillRect(490,730,100,195);ctx.strokeRect(490,730,100,195);
  /* Tall incoming wave left, tiny calm wave right */
  drawWave(130,488,828,68,42,18,t,NAVY,5.5);
  drawWave(592,945,828,14,5,24,t,GREEN,4.5);
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('85 dB',240,938);
  ctx.fillStyle=GREEN;ctx.fillText('< 35 dB (ÊM)',820,938);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('VÌ SAO ĐẠT ĐỘ GIẢM 50 dB?',540,1118);
  const pts=[
    ['Khối lượng (Mass)','Thạch cao 2 lớp chặn âm trầm tần số thấp'],
    ['Tách rời (Decoupling)','Khung đôi + doăng cắt đường truyền rung'],
    ['Hấp thụ (Absorption)','Bông khoáng chuyển sóng âm thành nhiệt nhẹ']
  ];
  pts.forEach(([h,d],i)=>{
    const y2=1178+i*150;
    rr(112,y2,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,y2+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,y2+90);
  });
  ctx.restore();
}

function drawResult(){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.stroke();
  rr(180,380,720,240,36);ctx.fillStyle=NAVY;ctx.fill();
  ctx.font='900 84px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#86EFAC';ctx.textAlign='center';ctx.fillText('STC > 50',540,515);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.fillText('CHUẨN CÁCH ÂM KHÁCH SẠN & CĂN HỘ CAO CẤP',540,575);
  const badges=[
    ['NGỦ SÂU','Yên tĩnh < 35 dB',BLUE],
    ['TẬP TRUNG','Học & làm việc',TEAL],
    ['RIÊNG TƯ','Không lọt hội thoại',GREEN]
  ];
  badges.forEach(([v,s,col],i)=>{
    const cx=108+i*296;
    rr(cx,675,268,265,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(v,cx+134,790);
    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(s,cx+134,850);
  });
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('SO SÁNH HIỆU QUẢ CÁCH ÂM',540,1118);
  const rows=[
    ['Vách đơn mỏng (~32 dB)','Nghe rõ TV, tiếng nói chuyện phòng bên',RED],
    ['Tường gạch 100 mm (~40 dB)','Vẫn lọt tiếng cười lớn & va đập mạnh',AMBER],
    ['Vách 5 lớp khung đôi (> 50 dB)','Chỉ nghe thấy rất nhỏ khi áp sát tai',GREEN]
  ];
  rows.forEach(([h,d,col],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle=i===2?'#F0FDF4':'#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawEndCard(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 BƯỚC CÁCH ÂM CHUẨN',540,390);
  const chips=[
    ['KHUNG ĐÔI','+ Doăng cao su',AMBER],
    ['ROCKWOOL','Bông 60–80 kg/m³',BLUE],
    ['STC > 50','Yên tĩnh < 35 dB',GREEN]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('Phòng nhà bạn có hay bị ồn xuyên vách không?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bình luận chia sẻ bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=NAVY;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Âm học kiến trúc & cách âm chuẩn STC > 50',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/acoustics/',540,1588);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook')drawHook(t);
  else if(b.id==='step1')drawStep1(lt,t);
  else if(b.id==='step2')drawStep2(lt,t);
  else if(b.id==='step3')drawStep3(lt,t);
  else if(b.id==='result')drawResult();
  else drawEndCard(t);
  drawCaption(t);
  return c.toDataURL('image/jpeg',0.90);
};
</script></body></html>`;
}

async function main() {
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-acoustics3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10180 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-acoustics3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[acoustics-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${DURATION.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[acoustics-v3 ERROR]', e); process.exit(1); });
