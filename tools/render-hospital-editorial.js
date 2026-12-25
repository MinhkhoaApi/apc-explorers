#!/usr/bin/env node
/* APC Design Hub: Healthcare & MEP Upgrade — hospital-v3-vi.mp4 (9:16, vi, 30fps).
   Inspired by modern medical corridor & wayfinding references:
   - Bright medical corridor, crisp overhead linear LED ceiling lights, exposed/semi-exposed HVAC ducts,
     calm teal/mint base trim, warm oak wood niches, high-contrast color-coded floor guide lines.
   - Teal/Blue = safe flow & 2.4m clearance
   - Amber/Red-orange = contaminated air / <1.8m risk zone
   - Cyan/Glow = negative pressure containment inside sealed HEPA filter
   - Warm Wood/White = calm patient environment
   - PRESERVES the exact verbatim Vietnamese audio track & pacing from hospital-v2-vi.mp4 (zero drift!).
   - Outputs strictly to tools/pilot-sections/hospital-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'hospital-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'hospital-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'hospital-v3-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#F1F5F9;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const TEAL='#0F766E', TEAL2='#14B8A6', MINT='#CCFBF1', CYAN='#06B6D4';
const WOOD='#C8A27A', WOOD_DARK='#9A7248', BLUE='#0284C7';
const AMBER='#D97706', RED='#DC2626', INK='#0F172A', SLATE='#475569';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=18){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function drawShield(cx,cy,r,col){
  ctx.save();ctx.translate(cx,cy);ctx.fillStyle=col;ctx.strokeStyle='#FFFFFF';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*0.82,-r*0.58);ctx.lineTo(r*0.72,r*0.18);ctx.quadraticCurveTo(0,r*1.05,0,r);ctx.quadraticCurveTo(0,r*1.05,-r*0.72,r*0.18);ctx.lineTo(-r*0.82,-r*0.58);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.font='900 '+(r*0.95)+'px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('✓',0,r*0.32);
  ctx.restore();
}
function drawMedicalChrome(bi,prog,bid){
  ctx.fillStyle='#F1F5F9';ctx.fillRect(0,0,1080,1920);
  /* Subtle clean architectural grid */
  ctx.strokeStyle='rgba(15,118,110,0.045)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  /* Top progress strip */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='mistake'?RED:(bid==='step2'?CYAN:TEAL);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  /* Header badge & handle */
  const pills={
    hook:['HÀNH LANG Y TẾ', BLUE],
    mistake:['✗ RỦI RO < 1,8 M', RED],
    step1:['BƯỚC 1: RỘNG ≥ 2,4 M', TEAL],
    step2:['BƯỚC 2: ÁP SUẤT ÂM', CYAN],
    compare:['BƯỚC 3: LUỒNG 2 CHIỀU', TEAL],
    cta:['APC DESIGN HUB', '#C8191E']
  };
  const pm=pills[bid]||pills.hook;
  rr(64,46,355,50,25);ctx.fillStyle=pm[1];ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(pm[0],241,79);
  rr(700,46,316,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('TCVN 4470  ·  @apcdesignhub',858,78);

  /* Clean modern headline */
  const heads={
    hook:['VÌ SAO HÀNH LANG VIỆN', 'PHẢI RỘNG GẤP ĐÔI NHÀ Ở?'],
    mistake:['HÀNH LANG HẸP < 1,8 M', 'KẸT BĂNG CA & LÂY NHIỄM'],
    step1:['MỞ RỘNG THÔNG THỦY', 'ĐẠT CHUẨN ≥ 2,4 M AN TOÀN'],
    step2:['PHÒNG CÁCH LY ÁP ÂM', 'HÚT KÍN QUA MÀNG LỌC HEPA'],
    compare:['LUỒNG DI CHUYỂN 2 CHIỀU', 'CẤP CỨU NHANH · VÔ KHUẨN'],
    cta:['THIẾT KẾ Y TẾ CHUẨN', 'AN TOÀN CHO BỆNH NHÂN']
  };
  const ls=heads[bid]||heads.hook;
  ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=i===0?INK:(bid==='mistake'?RED:(bid==='step2'?BLUE:TEAL));
    ctx.fillText(s,540,175+i*58);
  });
}
function drawCaption(t){
  let cap='';for(const b of timeline){for(const s of (b.subtitles||[])){if(t>=s.start&&t<=s.end)cap=s.caption;}}
  if(!cap)return;ctx.font='900 38px "Segoe UI",Arial,sans-serif';
  const w=Math.min(920,ctx.measureText(cap).width+80),h=82,x=540-w/2,y=1765;
  ctx.save();rr(x,y,w,h,41);ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle=TEAL2;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,y+54);ctx.restore();
}

/* Perspective modern medical corridor backdrop (Reference 1 & 2) */
function drawCorridorPerspective(x,y,w,h,t,risk=false){
  ctx.save();rr(x,y,w,h,24);ctx.clip();
  /* Back wall */
  ctx.fillStyle=risk?'#FEF2F2':'#FFFFFF';ctx.fillRect(x,y,w,h);
  const cx=x+w/2, cy=y+h*0.44;
  /* Ceiling plane with semi-exposed HVAC ducts + crisp linear LED strips */
  ctx.fillStyle='#E2E8F0';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(cx+180,cy-120);ctx.lineTo(cx-180,cy-120);ctx.closePath();ctx.fill();
  /* Overhead brushed metal HVAC duct */
  ctx.fillStyle='#94A3B8';ctx.beginPath();ctx.moveTo(cx-95,y);ctx.lineTo(cx+95,y);ctx.lineTo(cx+45,cy-120);ctx.lineTo(cx-45,cy-120);ctx.closePath();ctx.fill();
  /* Linear glowing LED ceiling lights */
  for(let i=0;i<3;i++){
    const f=0.22+i*0.26, ly=lerp(y+30,cy-110,f), lw=lerp(w*0.58,190,f);
    ctx.fillStyle='#FFFFFF';ctx.shadowColor=risk?'rgba(220,38,38,0.25)':'rgba(20,184,166,0.35)';ctx.shadowBlur=18;
    ctx.fillRect(cx-lw/2,ly,lw,lerp(18,7,f));ctx.shadowBlur=0;
  }
  /* Left & Right calm white walls with warm oak wood niches & teal base trim! */
  ctx.fillStyle='#F8FAFC';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(cx-180,cy-120);ctx.lineTo(cx-180,cy+175);ctx.lineTo(x,y+h);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(x+w,y);ctx.lineTo(cx+180,cy-120);ctx.lineTo(cx+180,cy+175);ctx.lineTo(x+w,y+h);ctx.closePath();ctx.fill();
  /* Warm oak wood niches */
  ctx.fillStyle=WOOD;
  ctx.beginPath();ctx.moveTo(x+24,y+190);ctx.lineTo(x+150,y+230);ctx.lineTo(x+150,y+520);ctx.lineTo(x+24,y+580);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(x+w-24,y+190);ctx.lineTo(x+w-150,y+230);ctx.lineTo(x+w-150,y+520);ctx.lineTo(x+w-24,y+580);ctx.closePath();ctx.fill();
  /* Calm teal/mint base trim & continuous handrails */
  ctx.strokeStyle=TEAL;ctx.lineWidth=14;
  ctx.beginPath();ctx.moveTo(x,y+h*0.62);ctx.lineTo(cx-180,cy+92);ctx.moveTo(x+w,y+h*0.62);ctx.lineTo(cx+180,cy+92);ctx.stroke();
  /* Clean light floor plane */
  ctx.fillStyle=risk?'#FEE2E2':'#F0FDFA';ctx.beginPath();ctx.moveTo(cx-180,cy+175);ctx.lineTo(cx+180,cy+175);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.fill();
  /* Color-coded floor guide lines (Reference 2!) */
  const trackCol1=risk?RED:TEAL, trackCol2=risk?AMBER:BLUE;
  ctx.strokeStyle=trackCol1;ctx.lineWidth=16;ctx.beginPath();ctx.moveTo(cx-75,cy+175);ctx.lineTo(x+w*0.24,y+h);ctx.stroke();
  ctx.strokeStyle=trackCol2;ctx.lineWidth=16;ctx.beginPath();ctx.moveTo(cx+75,cy+175);ctx.lineTo(x+w*0.76,y+h);ctx.stroke();
  /* Moving flow pulse dots along floor guides */
  const q=(t*0.6)%1;
  ctx.fillStyle='#FFFFFF';
  ctx.beginPath();ctx.arc(lerp(cx-75,x+w*0.24,q),lerp(cy+175,y+h,q),9,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(lerp(x+w*0.76,cx+75,q),lerp(y+h,cy+175,q),9,0,Math.PI*2);ctx.fill();
  /* Far end window door */
  ctx.fillStyle=MINT;ctx.fillRect(cx-120,cy-90,240,265);ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.strokeRect(cx-120,cy-90,240,265);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('KHU CẤP CỨU · ICU',cx,cy+50);
  ctx.restore();
  ctx.strokeStyle=risk?RED:TEAL;ctx.lineWidth=4;rr(x,y,w,h,24);ctx.stroke();
}

/* [00:00.3–00:04.76] Hook: Bright hospital perspective + width comparison badge */
function drawHook(t){
  drawCorridorPerspective(64,295,952,1130,t,false);
  /* Floating comparison inset at bottom */
  rr(105,1465,870,220,22);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';
  ctx.fillText('SO SÁNH BỀ RỘNG HÀNH LANG',540,1518);
  rr(155,1548,260,52,14);ctx.fillStyle='#E2E8F0';ctx.fill();ctx.fillStyle=SLATE;ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillText('Nhà ở: ~1,1 m',285,1582);
  rr(455,1548,470,52,14);ctx.fillStyle=TEAL;ctx.fill();ctx.fillStyle='#FFFFFF';ctx.fillText('Bệnh viện: ≥ 2,4 m (Gấp đôi!)',690,1582);
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('✓ Đủ chỗ cho 2 băng ca & đội cấp cứu di chuyển cùng lúc',540,1648);
}

/* [00:04.76–00:10.01] Mistake: Narrow <1.8m collision + drifting amber contaminated air */
function drawMistake(t){
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.stroke();ctx.clip();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='left';ctx.fillText('✗ MẶT BẰNG RỦI RO · HÀNH LANG HẸP < 1,8 M',96,350);
  /* Narrow corridor walls */
  ctx.fillStyle='#E2E8F0';ctx.fillRect(64,415,295,880);ctx.fillRect(721,415,295,880);
  ctx.fillStyle='#FEE2E2';ctx.fillRect(359,415,362,880);
  /* Colliding stretchers! */
  const bump=Math.sin(t*10)*6;
  rr(390,620+bump,140,260,18);ctx.fillStyle=BLUE;ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('BĂNG CA 1',460,758+bump);
  rr(550,720-bump,140,260,18);ctx.fillStyle=AMBER;ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=4;ctx.stroke();
  ctx.fillText('BĂNG CA 2',620,858-bump);
  /* Pulsing collision X */
  const p=1+0.12*Math.sin(t*9);ctx.save();ctx.translate(540,795);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 48px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('✗',0,17);ctx.restore();
  /* Drifting amber contaminated air particles spreading across floor */
  for(let i=0;i<16;i++){
    const ph=t*1.6+i*0.9;
    const px=540+Math.sin(ph)*(120+(i%3)*30);
    const py=460+(i*52+t*65)%780;
    ctx.fillStyle='rgba(217,119,6,0.55)';ctx.beginPath();ctx.arc(px,py,11+(i%3)*4,0,Math.PI*2);ctx.fill();
  }
  /* Dimension bar < 1.8m */
  arrow(365,1235,715,1235,RED,7,18);arrow(715,1235,365,1235,RED,7,18);
  rr(415,1165,250,52,12);ctx.fillStyle=RED;ctx.fill();ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('< 1,8 M (KẸT)',540,1200);
  /* Risk callout box */
  rr(115,1345,850,150,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('⚠ CHẬM CẤP CỨU · NGUY CƠ LÂY NHIỄM CHÉO',540,1412);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#7F1D1D';ctx.fillText('Cần mở rộng thông thủy tối thiểu ≥ 2,4 m',540,1460);
  ctx.restore();
}

/* [00:10.01–00:14.59] Bước 1: Corridor expands cleanly to >= 2,4 m with handrails! */
function drawStep1(lt,t){
  const p=ease(lt/0.75);
  const cw=lerp(360,640,p);
  const lx=540-cw/2, rx=540+cw/2;
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='left';ctx.fillText('BƯỚC 1 · MỞ RỘNG THÔNG THỦY ≥ 2,4 M & TAY VỊN 2 BÊN',96,350);
  /* Walls + highlighted warm handrails */
  ctx.fillStyle='#E2E8F0';ctx.fillRect(64,415,lx-64,880);ctx.fillRect(rx,415,1016-rx,880);
  ctx.fillStyle='#F0FDFA';ctx.fillRect(lx,415,cw,880);
  /* Teal handrails glowing along both walls */
  ctx.fillStyle=TEAL;ctx.fillRect(lx,415,18,880);ctx.fillRect(rx-18,415,18,880);
  /* Two stretchers passing comfortably! */
  const off=(t*70)%240;
  rr(lx+55,540+off*0.5,145,270,18);ctx.fillStyle=BLUE;ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('CHIỀU ĐI',lx+127,682+off*0.5);
  rr(rx-200,760-off*0.5,145,270,18);ctx.fillStyle=TEAL2;ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=4;ctx.stroke();
  ctx.fillText('CHIỀU VỀ',rx-127,902-off*0.5);
  /* Green dimension bar >= 2.4m */
  arrow(lx+20,1230,rx-20,1230,TEAL,8,18);arrow(rx-20,1230,lx+20,1230,TEAL,8,18);
  rr(395,1158,290,54,14);ctx.fillStyle=TEAL;ctx.fill();ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('≥ 2,4 M ĐẠT ✓',540,1194);
  /* Feature cards */
  rr(115,1345,850,150,20);ctx.fillStyle=MINT;ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('✓ HAI BĂNG CA TRÁNH NHAU THOẢI MÁI',540,1412);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Tay vịn y tế chống va đập liên tục dọc cả 2 vách',540,1460);
  ctx.restore();
}

/* [00:14.59–00:19.37] Bước 2: Negative-Pressure Isolation Room + Glowing Sealed HEPA Unit! */
function drawStep2(lt,t){
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=CYAN;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='left';ctx.fillText('BƯỚC 2 · PHÒNG CÁCH LY ÁP SUẤT ÂM & MÀNG LỌC HEPA',96,350);
  /* Corridor left -> Sealed Door -> Isolation Room right */
  ctx.fillStyle='#F8FAFC';ctx.fillRect(100,435,280,760);
  ctx.fillStyle='#ECFEFF';ctx.fillRect(420,435,550,760);
  ctx.strokeStyle=INK;ctx.lineWidth=6;ctx.strokeRect(100,435,870,760);
  /* Sealed airlock partition wall */
  ctx.fillStyle=TEAL;ctx.fillRect(380,435,40,300);ctx.fillRect(380,930,40,265);
  ctx.fillStyle=CYAN;ctx.fillRect(388,735,24,195);
  /* Cyan floor wayfinding track entering isolation door */
  ctx.strokeStyle=CYAN;ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(100,832);ctx.lineTo(420,832);ctx.stroke();
  /* Glowing HEPA Filter Exhaust Unit inside ceiling! */
  const pulse=0.82+0.18*Math.sin(t*6);
  ctx.save();ctx.shadowColor='rgba(6,182,212,0.75)';ctx.shadowBlur=28*pulse;
  rr(640,485,260,130,18);ctx.fillStyle='#0891B2';ctx.fill();ctx.strokeStyle='#FFFFFF';ctx.lineWidth=4;ctx.stroke();ctx.restore();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('LỌC HEPA',770,545);
  ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillText('HÚT KÍN 99,97%',770,582);
  /* Animated INWARD airflow arrows pulled into sealed HEPA unit (ZERO outward leak!) */
  for(let i=0;i<3;i++){
    const q=(t*0.75+i*0.33)%1;
    arrow(lerp(200,460,q),775+i*55,lerp(275,535,q),775+i*55,CYAN,8,16);
  }
  for(let i=0;i<3;i++){
    const q=(t*0.75+i*0.33)%1;
    arrow(lerp(560,740,q),lerp(960,640,q),lerp(610,770,q),lerp(885,595,q),TEAL,8,16);
  }
  /* Pressure badge */
  rr(455,1035,480,105,18);ctx.fillStyle='#0E7490';ctx.fill();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.fillText('ÁP SUẤT ÂM: –15 Pa',695,1082);
  ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillText('Khí chỉ đi vào · Không thoát ngược ra hành lang',695,1120);
  rr(115,1270,850,180,20);ctx.fillStyle='#ECFEFF';ctx.fill();ctx.strokeStyle=CYAN;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0E7490';ctx.fillText('✓ CHẶN ĐỨNG VI KHUẨN & KHÍ NHIỄM',540,1345);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Tách biệt tuyệt đối khu cách ly và hành lang sạch',540,1398);
  ctx.restore();
}

/* [00:19.37–00:23.36] Bước 3: Bio-Safety Shield + Opposing Smooth Flows + Metrics */
function drawCompare(lt){
  const p=ease(lt/0.7);
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('BƯỚC 3 · KẾT QUẢ CHUẨN Y TẾ (TCVN 4470)',540,365);
  drawShield(540,510,82,TEAL);
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('CẤP CỨU NHANH · AN TOÀN SINH HỌC',540,638);
  const bars=[
    ['BỀ RỘNG HÀNH LANG', 1.8, 2.4, ' m', 3.0, RED, TEAL],
    ['CHỐNG LÂY NHIỄM CHÉO', 35, 98, '%', 100, AMBER, CYAN],
    ['TỐC ĐỘ CẤP CỨU', 52, 95, '%', 100, SLATE, BLUE]
  ];
  bars.forEach((m,i)=>{
    const y=700+i*245;
    rr(110,y,860,200,20);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2.5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(m[0],145,y+52);
    rr(145,y+80,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+80,Math.max(14,(m[1]/m[4])*510*p),38,10);ctx.fillStyle=m[5];ctx.fill();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m[5];ctx.fillText('✗ Trước: '+(m[1]*p).toFixed(m[1]%1?1:0)+m[3],680,y+108);
    rr(145,y+134,510,38,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+134,Math.max(14,(m[2]/m[4])*510*p),38,10);ctx.fillStyle=m[6];ctx.fill();
    ctx.fillStyle=m[6];ctx.fillText('✓ Sau: '+(m[2]*p).toFixed(m[2]%1?1:0)+m[3],680,y+162);
  });
  ctx.restore();
}

/* [00:23.36–00:27.85] End Card keeping the bright medical corridor unobstructed above! */
function drawEndCard(t){
  drawCorridorPerspective(64,295,952,720,t,false);
  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,650,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1115,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1181);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1164);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1208);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Kiến trúc y tế & MEP chuẩn kỹ thuật',540,1298);
  ctx.save();ctx.translate(540,1405);ctx.scale(p,p);
  rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1518,830,115,18);ctx.fillStyle=MINT;ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('Bạn quan tâm chuẩn nào nhất ở bệnh viện?',540,1585);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawMedicalChrome(bi,prog,b.id);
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
  const workDir = path.join(os.tmpdir(), `apc-hosp3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 9932 + (process.pid % 60);
  const userDataDir = path.join(os.tmpdir(), `apc-hosp3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[hospital-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[hospital-v3 ERROR]', e); process.exit(1); });
