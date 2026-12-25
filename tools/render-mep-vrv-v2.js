#!/usr/bin/env node
/* APC Design Hub: Upgraded Showcase Video — mep-vrv (v2, 9:16, vi, 30fps).
   Vibrant 2D vector motion-graphic explainer combining:
   - Dark header/footer framing + crisp Vietnamese callout labels + step badges (Bước 1, 2, 3).
   - Warm indoor/outdoor color split: Blue = cool air / comfort, Red = heat / recirculation / warning,
     Green/Teal = efficiency / OK.
   - Smooth animated airflow particles, rotating VRV fan blades, curved red recirculation loops,
     expressive minimal mood badges, copper refrigerant pipe flow, and tight voiceover-synced beats.
   - Saves real timeline timestamps to tools/pilot-sections/mep-vrv-v2-timeline.json.
   - Outputs strictly to tools/pilot-sections/mep-vrv-v2-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const OUT_MP4 = path.join(OUT_DIR, 'mep-vrv-v2-vi.mp4');
const OUT_TIMELINE = path.join(OUT_DIR, 'mep-vrv-v2-timeline.json');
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

const BEATS = [
  {
    id: 'hook',
    chapter: '01 · Hook',
    lines: [
      { voice: 'Tại sao cục nóng máy lạnh luôn phải đặt ngoài trời? Vì nó gom hơi nóng từ phòng bạn rồi đẩy thẳng ra ngoài!', caption: 'Đẩy hơi nóng ra ngoài trời' }
    ]
  },
  {
    id: 'mistake',
    chapter: '02 · Lỗi sai',
    lines: [
      { voice: 'Nếu đặt dàn nóng sát tường kín gió, khí nóng sẽ quẩn ngược lại máy khiến nhiệt tăng vọt, tụt hiệu suất và rất tốn điện!', caption: 'Quẩn nhiệt → Tụt hiệu suất' }
    ]
  },
  {
    id: 'step1',
    chapter: '03 · Bước 1',
    lines: [
      { voice: 'Bước một, chừa khoảng thoáng phía trước mặt quạt ít nhất một mét để hơi nóng thoát thẳng đi xa, không quẩn lại.', caption: 'Bước 1: Thoáng ≥ 1,0 m' }
    ]
  },
  {
    id: 'step2',
    chapter: '04 · Bước 2',
    lines: [
      { voice: 'Bước hai, đi tuyến ống đồng ngắn gọn nhất và bọc bảo ôn thật kín để giữ lạnh tuyệt đối, tránh đọng sương rỉ nước.', caption: 'Bước 2: Ống đồng + Bảo ôn kín' }
    ]
  },
  {
    id: 'compare',
    chapter: '05 · Bước 3',
    lines: [
      { voice: 'Bước ba, tối ưu đúng chuẩn giúp máy chạy êm bền hơn và tiết kiệm hai mươi lăm đến ba mươi lăm phần trăm tiền điện mỗi tháng.', caption: 'Tiết kiệm 25–35% điện năng' }
    ]
  },
  {
    id: 'cta',
    chapter: '06 · CTA',
    lines: [
      { voice: 'Dàn nóng nhà bạn có đang thổi sát tường không? Follow Design Hub để xem thêm giải pháp kỹ thuật dễ hiểu nhé!', caption: 'Follow Design Hub 🔔' }
    ]
  }
];

function buildHtml(timeline) {
  const safe = JSON.stringify({ timeline }).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#0C1520;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const { timeline } = ${safe};
const c = document.getElementById('c'), ctx = c.getContext('2d');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

const HEADLINES = {
  hook: ['TẠI SAO CỤC NÓNG', 'PHẢI LẮP NGOÀI TRỜI?'],
  mistake: ['DÀN NÓNG SÁT TƯỜNG', 'KHÍ NÓNG QUẨN LẠI → TỐN ĐIỆN'],
  step1: ['BƯỚC 1: KHOẢNG THOÁNG', 'THẢI GIÓ TỐI THIỂU ≥ 1,0 M'],
  step2: ['BƯỚC 2: ỐNG ĐỒNG GỌN', 'BỌC BẢO ÔN KÍN, CHỐNG ĐỌNG SƯƠNG'],
  compare: ['BƯỚC 3: HIỆU SUẤT CAO', 'TIẾT KIỆM 25–35% ĐIỆN NĂNG'],
  cta: ['FOLLOW DESIGN HUB', 'MẸO MEP & KIẾN TRÚC DỄ HIỂU']
};

const STEP_PILL = {
  hook: ['GIẢI MÃ NHANH', '#0284C7'],
  mistake: ['✗ LỖI THƯỜNG GẶP', '#DC2626'],
  step1: ['✓ BƯỚC 1 / 3', '#16A34A'],
  step2: ['✓ BƯỚC 2 / 3', '#0D9488'],
  compare: ['✓ BƯỚC 3 / 3 · KẾT QUẢ', '#16A34A'],
  cta: ['APC DESIGN HUB', '#C8191E']
};

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=7,hl=20){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function curvedArrow(cx,cy,r,a0,a1,ccw,col,w=8){
  ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(cx,cy,r,a0,a1,ccw);ctx.stroke();
  const ex=cx+Math.cos(a1)*r,ey=cy+Math.sin(a1)*r,dir=a1+(ccw?-Math.PI/2:Math.PI/2),hl=20;
  ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-hl*Math.cos(dir-0.5),ey-hl*Math.sin(dir-0.5));ctx.lineTo(ex-hl*Math.cos(dir+0.5),ey-hl*Math.sin(dir+0.5));ctx.closePath();ctx.fill();ctx.restore();
}
function drawMoodBadge(cx,cy,r,happy,col){
  ctx.save();ctx.translate(cx,cy);
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  ctx.lineWidth=4;ctx.strokeStyle='#FFFFFF';ctx.stroke();
  ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(-r*0.32,-r*0.18,r*0.12,0,Math.PI*2);ctx.arc(r*0.32,-r*0.18,r*0.12,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFFFFF';ctx.lineWidth=4.5;ctx.lineCap='round';ctx.beginPath();
  if(happy)ctx.arc(0,r*0.08,r*0.4,0.2,Math.PI-0.2);
  else ctx.arc(0,r*0.52,r*0.36,Math.PI+0.35,Math.PI*2-0.35);
  ctx.stroke();ctx.restore();
}
function drawFanUnit(x,y,w,h,t,hot){
  ctx.save();
  /* Outer cabinet */
  rr(x,y,w,h,18);ctx.fillStyle=hot?'#FEF2F2':'#F8FAFC';ctx.fill();
  ctx.strokeStyle=hot?'#DC2626':'#334155';ctx.lineWidth=6;ctx.stroke();
  /* Top branding strip */
  ctx.fillStyle=hot?'#DC2626':'#0284C7';ctx.fillRect(x+14,y+14,w-28,16);
  /* Dual VRV/VRF spinning fans */
  [y+h*0.38, y+h*0.74].forEach((fy,idx)=>{
    const fx=x+w*0.5, rad=w*0.31;
    ctx.save();ctx.translate(fx,fy);
    ctx.fillStyle='#1E293B';ctx.beginPath();ctx.arc(0,0,rad,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=hot?'#F87171':'#38BDF8';ctx.lineWidth=3.5;ctx.stroke();
    ctx.rotate(t*(hot?12:7)*(idx?1:-1));
    ctx.fillStyle=hot?'#FCA5A5':'#CBD5E1';
    for(let b=0;b<4;b++){
      ctx.save();ctx.rotate(b*Math.PI/2);
      ctx.beginPath();ctx.ellipse(rad*0.45,0,rad*0.36,rad*0.16,0.25,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle='#0F172A';ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();
    ctx.restore();
  });
  ctx.font='900 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=hot?'#B91C1C':'#0F172A';ctx.textAlign='center';
  ctx.fillText('DÀN NÓNG VRV',x+w/2,y+h+30);
  ctx.restore();
}
function drawIndoorUnit(x,y,w,h,t){
  ctx.save();rr(x,y,w,h,16);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#0284C7';ctx.lineWidth=5;ctx.stroke();
  ctx.fillStyle='#0284C7';ctx.fillRect(x+14,y+h-18,w-28,10);
  ctx.font='800 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0369A1';ctx.textAlign='center';ctx.fillText('24°C',x+w-42,y+30);
  /* Animated cool blue airflow ribbons sweeping down-left */
  for(let i=0;i<3;i++){
    const q=(t*0.85+i*0.33)%1;
    const ax=lerp(x+w*0.5-i*38, x-35-i*25, q);
    const ay=lerp(y+h+8, y+h+215, q);
    ctx.strokeStyle='rgba(2,132,199,'+(1-q)*0.95+')';ctx.lineWidth=7;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax-22,ay+32);ctx.stroke();
  }
  ctx.restore();
}

function drawFrameChrome(bi,prog,bid){
  /* Dark header/footer framing (Reference 1) */
  ctx.fillStyle='#0C1520';ctx.fillRect(0,0,1080,1920);
  ctx.fillStyle='#132234';ctx.fillRect(0,0,1080,320);
  ctx.fillStyle='#132234';ctx.fillRect(0,1515,1080,405);
  /* Progress bar */
  ctx.fillStyle='rgba(255,255,255,0.16)';ctx.fillRect(0,0,1080,10);
  ctx.fillStyle=bid==='mistake'?'#EF4444':(bid==='hook'?'#38BDF8':'#22C55E');
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),10);
  /* Step / Brand pill */
  const pill=STEP_PILL[bid]||STEP_PILL.hook;
  rr(64,38,310,48,24);ctx.fillStyle=pill[1];ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(pill[0],219,70);
  rr(670,38,346,48,24);ctx.fillStyle='rgba(255,255,255,0.1)';ctx.fill();ctx.strokeStyle='rgba(255,255,255,0.28)';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#E2E8F0';ctx.fillText('APC Design Hub  ·  @apcdesignhub',843,69);
  /* Bold top title banner */
  const ls=HEADLINES[bid]||HEADLINES.hook;
  ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=bid==='mistake'?(i===0?'#FCA5A5':'#FFFFFF'):(i===1?'#4ADE80':'#FFFFFF');
    ctx.fillText(s,540,162+i*62);
  });
  /* Footer technical metadata strip */
  ctx.font='700 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#94A3B8';ctx.textAlign='left';
  ctx.fillText('HỆ THỐNG ĐIỀU HÒA VRV / VRF  ·  GIẢI THÍCH TRỰC QUAN',64,1558);
  ctx.textAlign='right';ctx.fillText('TCVN 5687',1016,1558);
}
function sub(t){
  let cap='';for(const b of timeline){for(const s of (b.subtitles||[])){if(t>=s.start&&t<=s.end)cap=s.caption;}}
  if(!cap)return;ctx.font='900 42px "Segoe UI",Arial,sans-serif';
  const w=Math.min(960,ctx.measureText(cap).width+80),h=92,x=540-w/2,y=1615;
  ctx.save();rr(x,y,w,h,46);ctx.fillStyle='#FACC15';ctx.fill();
  ctx.fillStyle='#0F172A';ctx.textAlign='center';ctx.fillText(cap,540,y+60);ctx.restore();
}

function drawSplitWorld(bid,lt,t){
  const isMistake=bid==='mistake', isStep1=bid==='step1', isStep2=bid==='step2';
  const pEnter=ease(lt/0.55);
  /* Rounded vibrant viewport inside dark frame */
  ctx.save();rr(42,320,996,1170,28);ctx.clip();

  /* LEFT HALF: Cool comfortable indoor room (Blue ambient split!) */
  const ig=ctx.createLinearGradient(42,320,42,1490);
  ig.addColorStop(0,'#E0F2FE');ig.addColorStop(0.75,'#F0F9FF');ig.addColorStop(1,'#CBD5E1');
  ctx.fillStyle=ig;ctx.fillRect(42,320,430,1170);

  /* RIGHT HALF: Sunny warm outdoor space! */
  const og=ctx.createLinearGradient(472,320,472,1490);
  og.addColorStop(0,isMistake?'#FEE2E2':'#FEF3C7');og.addColorStop(0.65,isMistake?'#FED7AA':'#FFFBEB');og.addColorStop(1,'#D6D3D1');
  ctx.fillStyle=og;ctx.fillRect(472,320,566,1170);

  /* Sun in outdoor sky */
  ctx.save();ctx.translate(935,435);ctx.rotate(t*0.35);ctx.strokeStyle='#F59E0B';ctx.lineWidth=4;
  for(let i=0;i<10;i++){const a=i*Math.PI/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*40,Math.sin(a)*40);ctx.lineTo(Math.cos(a)*54,Math.sin(a)*54);ctx.stroke();}
  ctx.fillStyle='#FACC15';ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.fill();ctx.restore();

  /* Floor slab line */
  ctx.fillStyle='#475569';ctx.fillRect(42,1265,996,30);
  ctx.fillStyle='#64748B';ctx.fillRect(42,1295,996,195);

  /* Concrete separating wall between Indoor & Outdoor */
  ctx.fillStyle='#334155';ctx.fillRect(454,320,36,945);

  /* Section badges */
  rr(76,356,220,46,23);ctx.fillStyle='#0284C7';ctx.fill();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('TRONG NHÀ · MÁT',186,386);
  rr(518,356,245,46,23);ctx.fillStyle=isMistake?'#DC2626':'#D97706';ctx.fill();
  ctx.fillText(isMistake?'NGOÀI TRỜI · BÍ NHIỆT':'NGOÀI TRỜI · THOÁNG',640,386);

  /* Cozy sofa inside room + happy/stressed mood icon */
  rr(92,1135,280,95,20);ctx.fillStyle='#0EA5E9';ctx.fill();rr(92,1075,280,72,18);ctx.fillStyle='#0284C7';ctx.fill();
  drawMoodBadge(232,1010,42,!isMistake,isMistake?'#DC2626':'#16A34A');
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=isMistake?'#B91C1C':'#0369A1';
  ctx.fillText(isMistake?'Phòng nóng, tốn điện!':'Mát dịu 24°C, êm ái',232,1252);

  /* Indoor AC wall unit */
  drawIndoorUnit(215,595,220,86,t);

  /* Outdoor VRV/VRF Condenser Unit */
  const ux=560, uy=795, uw=175, uh=365;
  drawFanUnit(ux,uy,uw,uh,t,isMistake);

  /* Copper refrigerant pipes connecting Indoor <-> Outdoor (highlighted in step2!) */
  const pipeCol=isStep2?'#14B8A6':'#B45309';
  ctx.strokeStyle=pipeCol;ctx.lineWidth=isStep2?18:11;ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(435,638);ctx.lineTo(518,638);ctx.lineTo(518,980);ctx.lineTo(ux,980);ctx.stroke();
  /* Traveling refrigerant pulse dot along pipe! */
  const pq=(t*0.7)%1;
  ctx.fillStyle=isStep2?'#FEF08A':'#38BDF8';
  if(pq<0.5){ctx.beginPath();ctx.arc(lerp(435,518,pq*2),638,8,0,Math.PI*2);ctx.fill();}
  else{ctx.beginPath();ctx.arc(518,lerp(638,980,(pq-0.5)*2),8,0,Math.PI*2);ctx.fill();}

  if(isStep2){
    /* Zoom callout card for insulated copper pipe! */
    rr(498,530,502,165,20);ctx.fillStyle='rgba(255,255,255,0.96)';ctx.fill();ctx.strokeStyle='#0D9488';ctx.lineWidth=5;ctx.stroke();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F766E';ctx.textAlign='center';
    ctx.fillText('✓ BẢO ÔN KÍN + ĐƯỜNG ỐNG NGẮN',749,586);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#334155';
    ctx.fillText('Giữ lạnh tối đa · Không đọng sương nhỏ nước',749,632);
    ctx.fillText('Tiết kiệm điện năng truyền dẫn',749,666);
  }

  /* Blocking wall on RIGHT (slides close in mistake, opens wide in step1!) */
  const wallX=isMistake?785:(isStep1?985:975);
  ctx.fillStyle='#64748B';ctx.fillRect(wallX,560,60,705);
  ctx.strokeStyle='#1E293B';ctx.lineWidth=4;ctx.strokeRect(wallX,560,60,705);

  if(isMistake){
    /* Vivid curved RED recirculation arrows looping heat straight back into unit! */
    curvedArrow(ux+uw+20,900,82,-Math.PI*0.45,Math.PI*0.45,false,'#DC2626',10);
    curvedArrow(ux+uw+10,1045,76,Math.PI*0.55,Math.PI*1.45,true,'#EA580C',10);
    /* Pulsing red X warning badge */
    const pulse=1+0.08*Math.sin(t*9);
    ctx.save();ctx.translate(ux+uw/2,uy-52);ctx.scale(pulse,pulse);
    ctx.fillStyle='#DC2626';ctx.beginPath();ctx.arc(0,0,38,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=5;ctx.strokeStyle='#FFF';ctx.stroke();
    ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('✗',0,15);ctx.restore();
    /* Warning callout banner */
    rr(505,1335,495,112,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle='#DC2626';ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#B91C1C';ctx.textAlign='center';
    ctx.fillText('KHÍ NÓNG QUẨN LẠI → 52°C',752,1382);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#7F1D1D';
    ctx.fillText('Tụt hiệu suất · Hỏng sớm máy nén',752,1420);
  }else{
    /* Healthy heat rejection shooting freely OUTWARD to the right! */
    for(let i=0;i<3;i++){
      const q=(t*0.85+i*0.33)%1;
      const ax=lerp(ux+uw+15,960,q), ay=865+i*110;
      arrow(ax,ay,Math.min(975,ax+68),ay,'#EA580C',9,18);
    }
    if(isStep1){
      /* Green clearance dimension line >= 1,0 m */
      arrow(ux+uw+10,1220,wallX-10,1220,'#16A34A',7,18);
      arrow(wallX-10,1220,ux+uw+10,1220,'#16A34A',7,18);
      rr(748,1152,220,48,12);ctx.fillStyle='#16A34A';ctx.fill();
      ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('≥ 1,0 m THOÁNG',858,1184);
    }
    rr(505,1335,495,112,20);ctx.fillStyle='#DCFCE7';ctx.fill();ctx.strokeStyle='#16A34A';ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#15803D';ctx.textAlign='center';
    ctx.fillText('✓ HƠI NÓNG THOÁT THẲNG RA NGOÀI',752,1382);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#166534';
    ctx.fillText('Máy mát bền · Tiết kiệm 25–35% điện',752,1420);
  }
  ctx.restore();
}

function drawCompare(lt){
  const p=ease(lt/0.7);
  ctx.save();rr(42,320,996,1170,28);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle='#16A34A';ctx.lineWidth=6;ctx.stroke();
  ctx.font='900 42px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.textAlign='center';
  ctx.fillText('SO SÁNH TRƯỚC – SAU',540,425);
  const bars=[
    ['ĐIỆN NĂNG TIÊU THỤ', 100, 68, '%', 100, '#DC2626', '#16A34A'],
    ['NHIỆT ĐỘ DÀN NÓNG', 52, 36, '°C', 60, '#EA580C', '#0284C7'],
    ['TUỔI THỌ MÁY NÉN', 55, 95, '%', 100, '#D97706', '#14B8A6']
  ];
  bars.forEach((m,i)=>{
    const y=500+i*255;
    rr(90,y,900,205,22);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2.5;ctx.stroke();
    ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.textAlign='left';ctx.fillText(m[0],126,y+52);
    ctx.fillStyle='#FEE2E2';rr(126,y+80,550,42,12);ctx.fill();ctx.fillStyle=m[5];rr(126,y+80,Math.max(16,(m[1]/m[4])*550*p),42,12);ctx.fill();
    ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m[5];ctx.fillText('✗ Trước: '+Math.round(m[1]*p)+m[3],698,y+110);
    ctx.fillStyle='#DCFCE7';rr(126,y+138,550,42,12);ctx.fill();ctx.fillStyle=m[6];rr(126,y+138,Math.max(16,(m[2]/m[4])*550*p),42,12);ctx.fill();
    ctx.fillStyle=m[6];ctx.fillText('✓ Sau: '+Math.round(m[2]*p)+m[3],698,y+168);
  });
  rr(120,1300,840,120,24);ctx.fillStyle='#DCFCE7';ctx.fill();ctx.strokeStyle='#16A34A';ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#15803D';ctx.textAlign='center';
  ctx.fillText('✓ TIẾT KIỆM 25–35% TIỀN ĐIỆN MỖI THÁNG',540,1372);
  ctx.restore();
}

function drawCta(t){
  const p=1+0.045*Math.sin(t*7);
  ctx.save();rr(54,355,972,1100,34);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#0284C7';ctx.lineWidth=6;ctx.stroke();
  rr(476,435,128,128,26);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',540,516);
  ctx.fillStyle='#0F172A';ctx.font='900 58px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',540,652);
  ctx.font='800 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0284C7';ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',540,710);
  ctx.font='800 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.fillText('Hiểu rõ kỹ thuật cơ điện & kiến trúc',540,805);
  ctx.fillStyle='#15803D';ctx.fillText('Tiết kiệm điện & bảo vệ không gian sống',540,860);
  ctx.save();ctx.translate(540,1015);ctx.scale(p,p);
  rr(-330,-56,660,112,56);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 42px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,15);ctx.restore();
  rr(112,1165,856,125,22);ctx.fillStyle='#FEF9C3';ctx.fill();ctx.strokeStyle='#CA8A04';ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#854D0E';ctx.fillText('Dàn nóng nhà bạn có đang thổi sát tường?',540,1238);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawFrameChrome(bi,prog,b.id);
  if(b.id==='compare')drawCompare(lt);
  else if(b.id==='cta')drawCta(t);
  else drawSplitWorld(b.id,lt,t);
  sub(t);
  return c.toDataURL('image/jpeg',0.90);
};
</script></body></html>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-vrv2-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const dbgPort = 9852 + (process.pid % 150);
  const userDataDir = path.join(os.tmpdir(), `apc-vrv2-chrome-${process.pid}-${Date.now()}`);
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${userDataDir}`, 'about:blank'], { stdio: 'ignore' });
  try {
    const specJson = path.join(workDir, 'tts.json'), audioM4a = path.join(workDir, 'master.m4a'), metaJson = path.join(workDir, 'timeline.json');
    fs.writeFileSync(specJson, JSON.stringify({ beats: BEATS }, null, 2), 'utf8');
    execFileSync('python', [path.join(__dirname, 'tts-helper.py'), specJson, workDir, audioM4a, metaJson, '--lang=vi', '--tempo=1.18'], { cwd: ROOT, stdio: 'inherit' });
    const meta = JSON.parse(fs.readFileSync(metaJson, 'utf8'));
    fs.writeFileSync(OUT_TIMELINE, JSON.stringify(meta, null, 2), 'utf8');
    const { duration, timeline } = meta;
    const stagePath = path.join(workDir, 'stage.html');
    fs.writeFileSync(stagePath, buildHtml(timeline), 'utf8');

    const cdp = new CDP(await waitForDebugger(dbgPort));
    await cdp.ready; await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: 'file:///' + stagePath.replace(/\\/g, '/') });
    await sleep(350);

    const fps = 30, totalFrames = Math.ceil(duration * fps);
    const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-i', audioM4a, '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', '-shortest', OUT_MP4], { stdio: ['pipe', 'ignore', 'pipe'] });
    for (let f = 0; f < totalFrames; f++) {
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${(f / fps).toFixed(4)})`, returnByValue: true });
      const buf = Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64');
      if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (code) => code === 0 ? res() : rej(new Error(`ffmpeg ${code}`))));
    cdp.close();
    console.log(`[mep-vrv-v2] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(1)}s, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[mep-vrv-v2 ERROR]', e); process.exit(1); });
