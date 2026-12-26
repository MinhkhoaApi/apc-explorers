#!/usr/bin/env node
/* APC Design Hub: Bathroom Wet/Dry & P-Trap Explainer — bathroom-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 4 uploaded reference visuals:
   1) Split glossy tile slip hazard vs anti-skid matte tile with circular zoom insets.
   2) Shower slope Without Slope (X) vs Proper Slope 2% (✓) + "2 cm / 1,00 m" triangle diagram.
   3) 5-layer Bathroom Waterproofing System cutaway with cyan upturned membrane.
   4) P-trap / water-seal odor lock (dry trap sewer gas vs intact blue water seal + vent pipe).
   Zero human silhouettes (clean architectural material & plumbing clarity).
   PRESERVES exact verbatim Vietnamese audio from bathroom-v2-vi.mp4 (31.24s, zero drift!).
   Outputs strictly to tools/pilot-sections/bathroom-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'bathroom-v2-vi.mp4');
const OUT_MP4 = path.join(OUT_DIR, 'bathroom-v3-vi.mp4');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DURATION = 31.24;

const TIMELINE = [
  { id: 'hook',    start: 0.00,  end: 5.20,  caption: 'Nước tắm tràn · Trơn & hôi?' },
  { id: 'step1',   start: 5.20,  end: 10.20, caption: 'Bước 1: Kính cường lực & gờ đá' },
  { id: 'step2',   start: 10.20, end: 15.80, caption: 'Bước 2: Độ dốc 1,5–2% về phễu' },
  { id: 'compare', start: 15.80, end: 20.50, caption: 'Sạch khô thoáng chuẩn khách sạn' },
  { id: 'ptrap',   start: 20.50, end: 29.00, caption: 'Con thỏ giữ nước · Giảm 90% trơn' },
  { id: 'cta',     start: 29.00, end: 31.24, caption: 'Follow Design Hub 🔔' }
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
const BLUE='#0284C7', CYAN='#0EA5E9', AMBER='#D97706', ODOR='#84CC16';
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
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(15,23,42,0.038)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'?RED:(bid==='step2'?CYAN:GREEN);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · TRƠN TRƯỢT & BỐC MÙI', RED],
    step1:['BƯỚC 1: KÍNH & GỜ ĐÁ NGĂN NƯỚC', BLUE],
    step2:['BƯỚC 2: ĐỘ DỐC 1,5–2% VỀ PHỄU', CYAN],
    compare:['SO SÁNH: ẨM MỐC VS KHÔ THOÁNG', TEAL],
    ptrap:['BẪY NƯỚC P-TRAP · −90% TRƠN', GREEN],
    cta:['DESIGN HUB · PHÒNG TẮM AN TOÀN', NAVY]
  };
  const titles={
    hook:['NƯỚC TẮM TRÀN KHẮP SÀN','TRƠN TRƯỢT & BỐC MÙI CỐNG'],
    step1:['KÍNH CƯỜNG LỰC & GỜ ĐÁ','TÁCH BIỆT RÕ KHU KHÔ – ƯỚT'],
    step2:['ĐỘ DỐC SÀN 1,5–2%','THOÁT NHANH, CHỐNG THẤM CHÂN TƯỜNG'],
    compare:['MỘT THIẾT KẾ CHUẨN','KHÔ THOÁNG CHUẨN KHÁCH SẠN'],
    ptrap:['BẪY NƯỚC P-TRAP KÍN KHÍ','CHẶN MÙI & −90% TRƠN TRƯỢT'],
    cta:['PHÒNG TẮM NHÀ BẠN','CÓ ĐỌNG NƯỚC HAY MÙI HÔI?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,58,540,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,83,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,91);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · BATHROOM',1016,90);ctx.restore();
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
  /* Unseparated bathroom flooding across glossy tile */
  ctx.fillStyle='#F1F5F9';ctx.fillRect(102,340,876,390);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(102,340,876,390);
  /* Shower head left */
  ctx.fillStyle='#475569';ctx.fillRect(140,395,95,18);
  for(let i=0;i<5;i++)ctx.fillRect(150+i*18,415+(t*240+i*22)%280,5,24);
  /* Water puddle flooding entire floor */
  ctx.fillStyle='rgba(14,165,233,0.45)';ctx.fillRect(102,690,876,40);
  /* Vanity & WC soaked on right */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(580,585,125,115);ctx.strokeRect(580,585,125,115);
  ctx.fillStyle='#FFFFFF';ctx.fillRect(780,605,110,95);ctx.strokeRect(780,605,110,95);
  /* Red slip hazard arrows */
  arrow(360,670,480,670,RED,7,15);arrow(560,670,695,670,RED,7,15);
  /* Rising green-yellow odor plume from floor drain */
  ctx.fillStyle='#0F172A';ctx.fillRect(360,715,64,15);
  for(let i=0;i<3;i++){
    const wy=680-((t*60+i*40)%130);
    ctx.strokeStyle=ODOR;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(375+i*16,wy);ctx.quadraticCurveTo(362+i*16,wy-20,382+i*16,wy-38);ctx.stroke();
  }
  const p=1+0.07*Math.sin(t*8);
  ctx.save();ctx.translate(480,460);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-15,-15);ctx.lineTo(15,15);ctx.moveTo(15,-15);ctx.lineTo(-15,15);ctx.stroke();ctx.restore();
  rr(102,775,876,178,18);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ KHÔNG TÁCH KHÔ – ƯỚT · GẠCH BÓNG TRƠN',540,842);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Nước tắm tràn qua lavabo & bồn cầu · Nguy cơ té ngã & mùi hôi cống.',540,896);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 RỦI RO PHÒNG TẮM THƯỜNG GẶP',540,1112);
  const rows=[
    ['1. Gạch bóng trơn trượt','Đặc biệt nguy hiểm cho người lớn tuổi & trẻ nhỏ',RED],
    ['2. Sàn đọng nước thiếu dốc','Gây ẩm mốc ron gạch & thấm xuống trần tầng dưới',AMBER],
    ['3. Khô bẫy nước P-trap','Khí cống H₂S/mùi hôi trào ngược lên phòng',ODOR]
  ];
  rows.forEach(([h,d,col],i)=>{
    const yy=1162+i*155;
    rr(110,yy,860,126,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(110,yy,14,126);
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText(h,148,yy+52);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,148,yy+94);
  });
  ctx.restore();
}

function drawStep1(lt){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  /* Tempered glass partition + stone curb separating wet & dry */
  ctx.fillStyle='#E0F2FE';ctx.fillRect(102,340,420,380);
  ctx.fillStyle='#F8FAFC';ctx.fillRect(522,340,456,380);
  ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(102,340,876,380);
  /* Sliding glass partition + stone curb */
  ctx.fillStyle='rgba(56,189,248,0.45)';ctx.fillRect(508,340,22,lerp(40,380,e));ctx.strokeRect(508,340,22,lerp(40,380,e));
  ctx.fillStyle='#334155';ctx.fillRect(496,684,46,36);ctx.strokeRect(496,684,46,36);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ctx.fillStyle=BLUE;ctx.fillText('KHU ƯỚT (VÒI SEN)',308,395);
  ctx.fillStyle=GREEN;ctx.fillText('KHU KHÔ (LAVABO · WC)',750,395);
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('GỜ ĐÁ 5–8 CM',519,755);
  /* Circular close-up tile insets: Glossy (X) vs Matte Anti-skid (✓) Ref 1! */
  ctx.fillStyle='#FEF2F2';ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.beginPath();ctx.arc(310,872,78,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('✗ GẠCH BÓNG',310,868);ctx.fillText('TRƠN NGÃ',310,896);
  ctx.fillStyle='#F0FDF4';ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.beginPath();ctx.arc(770,872,78,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ GẠCH NHÁM',770,868);ctx.fillText('CHỐNG TRƠN',770,896);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · TÁCH KHÔ – ƯỚT & GẠCH NHÁM',540,1118);
  const pts=[
    ['Vách kính cường lực 10 mm','Chặn đứng tia nước bắn ra khu lavabo & bồn cầu'],
    ['Gờ đá chặn nước cao 5–8 cm','Giữ nước gọn trong khoang tắm sen'],
    ['Gạch nhám R10–R11 chống trượt','Đảm bảo độ bám chân ngay cả khi có xà phòng']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(t){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=CYAN;ctx.lineWidth=4;ctx.stroke();
  /* TOP: Converging floor drain arrows (Ref 2!) */
  rr(102,332,422,315,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=CYAN;ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#0F172A';ctx.fillRect(283,458,60,60);
  const off=(t*36)%18;
  arrow(160,390,268-off*0.2,448-off*0.2,BLUE,6,13);
  arrow(466,390,358+off*0.2,448-off*0.2,BLUE,6,13);
  arrow(160,590,268-off*0.2,528+off*0.2,BLUE,6,13);
  arrow(466,590,358+off*0.2,528+off*0.2,BLUE,6,13);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('DỐC ĐỀU VỀ PHỄU THU',313,618);

  /* RIGHT: 2% Slope Calculation Triangle (2 cm drop per 1.00 m!) */
  rr(556,332,422,315,18);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('CÔNG THỨC DỐC 2%',767,385);
  ctx.beginPath();ctx.moveTo(615,535);ctx.lineTo(905,535);ctx.lineTo(905,465);ctx.closePath();
  ctx.fillStyle='#CBD5E1';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(615,535);ctx.lineTo(905,465);ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('1,00 m',760,572);
  ctx.fillStyle=RED;ctx.fillText('2 cm',938,505);
  ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.fillText('Hạ 2 cm mỗi 1 mét dài',767,618);

  /* BOTTOM: 5-layer Waterproofing Membrane Upturn (Ref 3!) */
  const ls=[['5 · Gạch lát + keo C2','#CBD5E1'],['4 · Màng chống thấm lỏng (vén tường 30 cm)','#0284C7'],['3 · Vữa tạo dốc 1,5–2%','#94A3B8'],['2 · Cổ ống bo góc chống rò','#0F766E'],['1 · Bản sàn bê tông cốt thép','#475569']];
  ls.forEach(([txt,col],i)=>{
    const yy=690+i*54;
    ctx.fillStyle=col;ctx.fillRect(106,yy,320,38);ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.strokeRect(106,yy,320,38);
    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='left';ctx.fillText(txt,452,yy+26);
  });
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=CYAN;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · DỐC SÀN & CHỐNG THẤM',540,1118);
  const pts=[
    ['Độ dốc chuẩn 1,5–2% về phễu','Thoát nước tức thì, không còn vũng đọng góc tường'],
    ['Màng chống thấm vén cao chân tường','Khóa kín nước tại mạch ngừng sàn – tường'],
    ['Thử ngâm nước kín 24–48 giờ','Trước khi lát gạch hoàn thiện']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#ECFEFF';ctx.fill();ctx.strokeStyle=CYAN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  rr(102,340,420,470,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ TRƯỚC',312,400);
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Ẩm mốc & Trơn trượt',312,540);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Nước đọng · Gạch bóng',312,605);ctx.fillText('Dễ bốc mùi cống',312,645);

  rr(558,340,420,470,20);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('✓ SAU NÂNG CẤP',768,400);
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Chuẩn Khách Sạn 5*',768,540);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Khô ráo · Gạch nhám',768,605);ctx.fillText('Thoát nhanh · Không mùi',768,645);

  rr(102,848,876,108,18);ctx.fillStyle=NAVY;ctx.fill();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#86EFAC';ctx.fillText('AN TOÀN CHO NGƯỜI GIÀ & TRẺ NHỎ MỖI NGÀY',540,912);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('LỢI ÍCH ĐẠT ĐƯỢC',540,1118);
  const wins=[
    ['Phòng tắm luôn khô ráo sạch sẽ','Vách kính + dốc 2% gom nước tức thì'],
    ['Loại bỏ mùi mốc & côn trùng','Sạch thoáng tự nhiên quanh năm'],
    ['Bảo vệ kết cấu sàn tầng dưới','Không còn ố trần, bong sơn vì thấm ngược']
  ];
  wins.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawPtrap(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  /* Split P-trap comparison (Ref 4 exact!) */
  rr(102,340,420,420,18);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ BẪY KHÔ — BỐC MÙI',312,388);
  ctx.strokeStyle='#64748B';ctx.lineWidth=26;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(210,490);ctx.lineTo(210,630);ctx.quadraticCurveTo(210,685,265,685);ctx.quadraticCurveTo(320,685,320,620);ctx.lineTo(435,620);ctx.stroke();
  /* Sewer gas plume rising out */
  ctx.strokeStyle=ODOR;ctx.lineWidth=7;ctx.setLineDash([8,6]);ctx.lineDashOffset=-(t*40);
  ctx.beginPath();ctx.moveTo(390,620);ctx.lineTo(310,645);ctx.lineTo(210,595);ctx.lineTo(210,430);ctx.stroke();ctx.setLineDash([]);

  rr(558,340,420,420,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('✓ KHÓA NƯỚC P-TRAP KÍN',768,388);
  ctx.strokeStyle='#64748B';ctx.lineWidth=26;
  ctx.beginPath();ctx.moveTo(665,490);ctx.lineTo(665,630);ctx.quadraticCurveTo(665,685,720,685);ctx.quadraticCurveTo(775,685,775,620);ctx.lineTo(890,620);ctx.stroke();
  /* Clean blue water lock blocking gas */
  ctx.strokeStyle=BLUE;ctx.lineWidth=16;
  ctx.beginPath();ctx.moveTo(665,610);ctx.lineTo(665,630);ctx.quadraticCurveTo(665,685,720,685);ctx.quadraticCurveTo(775,685,775,620);ctx.stroke();
  ctx.font='800 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('CHỐT NƯỚC CHẶN MÙI',720,735);

  /* -90% Slip gauge below */
  ctx.textAlign='left';ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('GIẢM NGUY CƠ TRƠN TRƯỢT',106,832);
  ctx.textAlign='right';ctx.fillStyle=GREEN;ctx.fillText('−'+Math.round(lerp(0,90,e))+'%',974,832);
  rr(106,856,868,54,27);ctx.fillStyle='#E2E8F0';ctx.fill();
  rr(106,856,868*lerp(0.2,0.9,e),54,27);ctx.fillStyle=GREEN;ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('KHÔ RÁO · KHÔNG MÙI · AN TOÀN',540,891);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('VÌ SAO CẦN BẪY NƯỚC & THÔNG HƠI?',540,1118);
  const pts=[
    ['Khóa nước P-trap kín khí','Ngăn 100% khí thải & côn trùng từ ống cống'],
    ['Ống thông hơi đứng cân bằng áp','Không hút cạn nước trong bẫy khi xả bồn cầu'],
    ['Không mùi khó chịu cả ngày','Phòng tắm thơm thoáng, an toàn sức khỏe']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawEndCard(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 CHUẨN PHÒNG TẮM AN TOÀN',540,390);
  const chips=[
    ['KÍNH & GỜ','Tách khô – ướt',BLUE],
    ['DỐC 2%','2 cm / 1 m dài',CYAN],
    ['−90%','Nguy cơ trơn trượt',GREEN]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('Phòng tắm nhà bạn có bị đọng nước hay mùi hôi?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bình luận chia sẻ bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=NAVY;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Thiết kế phòng tắm khô thoáng & an toàn',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/bathroom/',540,1588);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook')drawHook(t);
  else if(b.id==='step1')drawStep1(lt);
  else if(b.id==='step2')drawStep2(t);
  else if(b.id==='compare')drawCompare();
  else if(b.id==='ptrap')drawPtrap(lt,t);
  else drawEndCard(t);
  drawCaption(t);
  return c.toDataURL('image/jpeg',0.90);
};
</script></body></html>`;
}

async function main() {
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-bathroom3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10220 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-bathroom3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[bathroom-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${DURATION.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[bathroom-v3 ERROR]', e); process.exit(1); });
