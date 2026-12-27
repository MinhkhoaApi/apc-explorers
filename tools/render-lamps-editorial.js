#!/usr/bin/env node
/* APC Design Hub: Multi-Layered Lighting Explainer — mep-lamps-v3-vi.mp4 (9:16, vi, 30fps).
   Inspired by 3 architectural lighting editorial references:
   - Clean AVOID (✗) vs DO (✓) lighting comparisons, deep-baffle recessed downlight cutaway,
     realistic warm beam cones, ceiling cove wash, CRI > 90 color swatch strip, and
     live 3000K (warm amber) vs 4000K (neutral ivory) Kelvin gradient bar!
   - PRESERVES the exact verbatim Vietnamese audio track & pacing from mep-lamps-v2-vi.mp4 (zero drift!).
   - Outputs strictly to tools/pilot-sections/mep-lamps-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'mep-lamps-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'mep-lamps-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'mep-lamps-v3-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#1A1D24;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const BG='#F6F4EF', INK='#1E293B', SLATE='#475569';
const WARM3K='#F59E0B', IVORY4K='#FEF3C7', TEAL='#0F766E', GREEN='#16A34A', RED='#DC2626';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=18){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function drawMood(cx,cy,r,happy,col){
  ctx.save();ctx.translate(cx,cy);ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#FFF';ctx.beginPath();ctx.arc(-r*0.32,-r*0.18,r*0.12,0,Math.PI*2);ctx.arc(r*0.32,-r*0.18,r*0.12,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=4.5;ctx.lineCap='round';ctx.beginPath();
  if(happy)ctx.arc(0,r*0.08,r*0.4,0.2,Math.PI-0.2);else ctx.arc(0,r*0.52,r*0.36,Math.PI+0.35,Math.PI*2-0.35);ctx.stroke();ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(30,41,59,0.045)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step1'?TEAL:WARM3K);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['✗ TRÁNH: CHÓI LÓA', RED],
    mistake:['✗ PHẢN QUANG MÀN HÌNH', RED],
    step1:['BƯỚC 1: UGR < 19', TEAL],
    step2:['BƯỚC 2: HẮT TRẦN + CRI ≥ 90', WARM3K],
    compare:['BƯỚC 3: MỀM MỊN & BỀN MẮT', GREEN],
    cta:['APC DESIGN HUB', '#C8191E']
  };
  const pm=pills[bid]||pills.hook;
  rr(64,46,435,50,25);ctx.fillStyle=pm[1];ctx.fill();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(pm[0],281,78);
  rr(720,46,296,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('TCVN 7114 · @apcdesignhub',868,78);
  const heads={
    hook:['ĐÈN SÁNG TRẮNG RỰC', 'VẪN ĐAU ĐẦU, MỎI MẮT?'],
    mistake:['ĐÈN MẶT PHẲNG LỘ CHIP', 'PHẢN QUANG LÓA MÀN HÌNH'],
    step1:['CHÓA SÂU UGR < 19', 'CHE NGUỒN SÁNG, DỊU MẮT'],
    step2:['HẮT TRẦN + CRI ≥ 90', 'SÁNG MỀM · ĐÚNG MÀU THẬT'],
    compare:['SO SÁNH 3000K vs 4000K', 'CHỌN ĐÚNG TÔNG ÁNH SÁNG'],
    cta:['BẠN THÍCH 3000K', 'HAY 4000K TRUNG TÍNH?']
  };
  const ls=heads[bid]||heads.hook;
  ctx.font='900 48px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=i===0?INK:(bid==='hook'||bid==='mistake'?RED:(bid==='step2'?WARM3K:TEAL));
    ctx.fillText(s,540,175+i*58);
  });
}
function drawCaption(t){
  let cap='';for(const b of timeline){for(const s of (b.subtitles||[])){if(t>=s.start&&t<=s.end)cap=s.caption;}}
  if(!cap)return;ctx.font='900 38px "Segoe UI",Arial,sans-serif';
  const w=Math.min(920,ctx.measureText(cap).width+80),h=82,x=540-w/2,y=1765;
  ctx.save();rr(x,y,w,h,41);ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle=WARM3K;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,y+54);ctx.restore();
}

/* [00:00.3–00:09.0] AVOID (✗): Harsh flat LED grid + monitor glare streaks + eye strain */
function drawHookMistake(t){
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#1E293B';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.stroke();ctx.clip();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FCA5A5';ctx.textAlign='left';ctx.fillText('✗ TRÁNH: LƯỚI ĐÈN MẶT PHẲNG CHÓI TRỰC TIẾP',96,350);
  /* Ceiling slab with 3 overly bright flat panel LEDs */
  ctx.fillStyle='#0F172A';ctx.fillRect(64,385,952,55);
  [250,540,830].forEach(lx=>{
    ctx.fillStyle='#FFFFFF';ctx.shadowColor='rgba(255,255,255,0.9)';ctx.shadowBlur=32;
    ctx.fillRect(lx-85,436,170,20);ctx.shadowBlur=0;
    const gr=ctx.createLinearGradient(lx,456,lx,1120);gr.addColorStop(0,'rgba(226,232,240,0.68)');gr.addColorStop(1,'rgba(226,232,240,0.03)');
    ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(lx-85,456);ctx.lineTo(lx-230,1120);ctx.lineTo(lx+230,1120);ctx.lineTo(lx+85,456);ctx.closePath();ctx.fill();
  });
  /* Desk & Computer Monitor with glare bounce! */
  ctx.fillStyle='#475569';ctx.fillRect(210,1120,660,36);
  ctx.fillStyle='#0F172A';rr(410,910,260,180,12);ctx.fill();ctx.strokeStyle='#94A3B8';ctx.lineWidth=5;ctx.stroke();
  /* Animated harsh glare sweep across monitor! */
  const q=(t*0.95)%1;
  arrow(540,475,540,915,'#FFFFFF',7,16);
  arrow(540,930,lerp(540,360,q),lerp(930,780,q),RED,8,18);
  ctx.fillStyle='rgba(255,255,255,0.75)';ctx.beginPath();ctx.moveTo(430+q*120,920);ctx.lineTo(485+q*120,920);ctx.lineTo(455+q*120,1080);ctx.lineTo(400+q*120,1080);ctx.closePath();ctx.fill();
  /* Stressed mood icon */
  drawMood(270,835,48,false,RED);
  /* Pulsing X badge */
  const p=1+0.1*Math.sin(t*9);ctx.save();ctx.translate(820,560);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('✗',0,18);ctx.restore();
  rr(125,1235,830,150,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 29px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('⚠ CHÓI TRỰC TIẾP · LÓA MÀN HÌNH · MỎI MẮT',540,1300);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#7F1D1D';ctx.fillText('UGR > 22 gây căng thẳng thị lực khi làm việc lâu',540,1348);
  ctx.restore();
}

/* [00:08.99–00:13.37] Bước 1: Deep-baffle recessed downlight cutaway (UGR < 19) */
function drawStep1(lt,t){
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='left';ctx.fillText('BƯỚC 1 · CẤU TẠO ĐÈN CHÓA SÂU CHỐNG CHÓI (UGR < 19)',96,350);
  /* Ceiling cutaway + deep matte-black baffle */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(100,455,880,68);
  ctx.fillStyle='#0F172A';ctx.fillRect(420,455,240,150);
  ctx.fillStyle='#FEF08A';ctx.fillRect(475,475,130,28); // Recessed LED chip deep inside!
  /* Soft warm glare-free cone */
  const gr=ctx.createLinearGradient(540,605,540,1150);gr.addColorStop(0,'rgba(245,158,11,0.5)');gr.addColorStop(1,'rgba(254,243,199,0.05)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(435,605);ctx.lineTo(220,1150);ctx.lineTo(860,1150);ctx.lineTo(645,605);ctx.closePath();ctx.fill();
  /* Shielded cutoff lines */
  ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.setLineDash([12,8]);
  ctx.beginPath();ctx.moveTo(435,605);ctx.lineTo(220,1150);ctx.moveTo(645,605);ctx.lineTo(860,1150);ctx.stroke();ctx.setLineDash([]);
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('GÓC CẮT CHÓI CHUẨN · ẨN CHIP LED',540,680);
  drawMood(540,1045,46,true,GREEN);
  rr(125,1235,830,150,20);ctx.fillStyle='#CCFBF1';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('✓ UGR < 19 · NHÌN NGANG KHÔNG BỊ CHÓI',540,1300);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Ánh sáng gom gọn đúng mặt bàn, hết lóa màn hình',540,1348);
  ctx.restore();
}

/* [00:13.37–00:18.39] Bước 2: Ceiling Cove Wash + CRI > 90 Color Swatch Strip */
function drawStep2(lt,t){
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=WARM3K;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=WARM3K;ctx.textAlign='left';ctx.fillText('BƯỚC 2 · HẮT TRẦN GIÁN TIẾP + ĐÈN CRI ≥ 90',96,350);
  /* Ceiling cove indirect wash room */
  rr(115,405,850,430,20);ctx.fillStyle='#1E293B';ctx.fill();
  const wg=ctx.createLinearGradient(540,405,540,780);wg.addColorStop(0,'rgba(253,224,71,0.75)');wg.addColorStop(0.5,'rgba(254,243,199,0.28)');wg.addColorStop(1,'rgba(254,243,199,0.03)');
  ctx.fillStyle=wg;ctx.fillRect(115,405,850,430);
  ctx.fillStyle='#FDE047';ctx.fillRect(160,475,760,18);
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('HẮT TRẦN MỀM MỊN · KHÔNG ĐỔ BÓNG GẮT',540,665);
  /* Color Swatch Comparison Strip: CRI 75 (dull) vs CRI >= 90 (vivid accurate!) */
  const y0=915;
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('SO SÁNH ĐỘ TRUNG THỰC MÀU SẮC (CRI)',540,y0-28);
  const dull=['#9A8C82','#9CA39E','#A89F8B','#8E949E'];
  const vivid=['#B45309','#16A34A','#DC2626','#0284C7'];
  rr(115,y0,400,260,18);ctx.fillStyle='#F1F5F9';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('✗ CRI 75 (Xỉn màu)',315,y0+44);
  dull.forEach((col,i)=>{ctx.fillStyle=col;ctx.fillRect(145+i*88,y0+76,74,145);});
  rr(565,y0,400,260,18);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle=GREEN;ctx.fillText('✓ CRI ≥ 90 (Tươi thật)',765,y0+44);
  vivid.forEach((col,i)=>{ctx.fillStyle=col;ctx.fillRect(595+i*88,y0+76,74,145);});
  rr(115,1240,850,155,20);ctx.fillStyle='#FEF3C7';ctx.fill();ctx.strokeStyle=WARM3K;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓ GỖ, VẢI & ĐỒ ĂN LÊN MÀU CHUẨN ĐẸP',540,1308);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Tăng chiều sâu thẩm mỹ nội thất rõ rệt',540,1356);
  ctx.restore();
}

/* [00:18.39–00:22.64] Bước 3: Live 3000K vs 4000K Kelvin Gradient Bar + Metrics */
function drawCompare(lt,t){
  const p=ease(lt/0.7);
  ctx.save();rr(64,295,952,1400,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('THANG NHIỆT ĐỘ MÀU KELVIN (3000K ↔ 4000K)',540,368);
  /* Horizontal Kelvin Gradient Bar! */
  const kg=ctx.createLinearGradient(115,415,965,415);
  kg.addColorStop(0,'#F59E0B');kg.addColorStop(0.5,'#FEF3C7');kg.addColorStop(1,'#E0F2FE');
  rr(115,415,850,86,43);ctx.fillStyle=kg;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
  const sx=lerp(240,840,0.5+0.4*Math.sin(t*1.6));
  ctx.fillStyle='#FFFFFF';ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.beginPath();ctx.arc(sx,458,28,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#B45309';ctx.fillText('3000K Ấm thư giãn',250,545);
  ctx.fillStyle='#0369A1';ctx.fillText('4000K Trung tính làm việc',810,545);
  /* Animated UGR / CRI / Energy bars */
  const bars=[
    ['ĐỘ CHÓI GÂY MỎI MẮT', 88, 18, '%', 100, RED, GREEN],
    ['CHỈ SỐ MÀU CRI', 75, 93, ' điểm', 100, WARM3K, '#0284C7'],
    ['HIỆU QUẢ TIẾT KIỆM ĐIỆN', 45, 88, '%', 100, SLATE, TEAL]
  ];
  bars.forEach((m,i)=>{
    const y=625+i*250;
    rr(110,y,860,205,20);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2.5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(m[0],145,y+52);
    rr(145,y+80,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+80,Math.max(14,(m[1]/m[4])*510*p),38,10);ctx.fillStyle=m[5];ctx.fill();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m[5];ctx.fillText('✗ Trước: '+Math.round(m[1]*p)+m[3],680,y+108);
    rr(145,y+134,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+134,Math.max(14,(m[2]/m[4])*510*p),38,10);ctx.fillStyle=m[6];ctx.fill();
    ctx.fillStyle=m[6];ctx.fillText('✓ Sau: '+Math.round(m[2]*p)+m[3],680,y+162);
  });
  ctx.restore();
}

function drawEndCard(t){
  /* Split 3000K vs 4000K beauty preview above! */
  ctx.save();rr(64,295,952,720,24);ctx.clip();
  ctx.fillStyle='#FEF3C7';ctx.fillRect(64,295,476,720);
  ctx.fillStyle='#E0F2FE';ctx.fillRect(540,295,476,720);
  ctx.font='900 58px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ctx.fillStyle='#B45309';ctx.fillText('3000K',302,615);ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillText('Ấm cúng · Phòng ngủ',302,670);
  ctx.font='900 58px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle='#0369A1';ctx.fillText('4000K',778,615);ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillText('Trung tính · Làm việc',778,670);
  ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(540,295);ctx.lineTo(540,1015);ctx.stroke();
  ctx.restore();
  rr(64,295,952,720,24);ctx.strokeStyle=WARM3K;ctx.lineWidth=5;ctx.stroke();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,650,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1115,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1181);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1164);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1208);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Chiếu sáng kiến trúc & MEP dễ hiểu',540,1298);
  ctx.save();ctx.translate(540,1405);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1518,830,115,18);ctx.fillStyle='#FEF3C7';ctx.fill();ctx.strokeStyle=WARM3K;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#B45309';ctx.fillText('Bạn thích ánh sáng 3000K hay 4000K hơn?',540,1585);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook'||b.id==='mistake')drawHookMistake(t);
  else if(b.id==='step1')drawStep1(lt,t);
  else if(b.id==='step2')drawStep2(lt,t);
  else if(b.id==='compare')drawCompare(lt,t);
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
  const workDir = path.join(os.tmpdir(), `apc-lamp3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 9982 + (process.pid % 20);
  const userDataDir = path.join(os.tmpdir(), `apc-lamp3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[mep-lamps-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[mep-lamps-v3 ERROR]', e); process.exit(1); });
