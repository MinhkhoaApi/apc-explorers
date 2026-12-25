#!/usr/bin/env node
/* APC Design Hub: Architectural Drainage Explainer — garden-v3-vi.mp4 (9:16, vi, 30fps).
   Inspired by 4 clean architectural studio & exploded-layer drainage references:
   - Clean light studio/slate-tinted drafting background with crisp leader lines & numbered badges (1-5).
   - Deep Blue/Cyan = rainwater & drainage flow
   - Amber/Red-orange = ponding/flooding risk & clogged mud warning
   - Slate/Stone = 100mm gravel bedding & permeable pavers
   - Teal/Green = geotextile protection, dry surface & healthy plant root hydration
   - PRESERVES the exact verbatim Vietnamese audio track & pacing from garden-v2-vi.mp4 (zero drift!).
   - Outputs strictly to tools/pilot-sections/garden-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'garden-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'garden-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'garden-v3-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#F4F6F9;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const BLUE='#0284C7', CYAN='#06B6D4', AMBER='#D97706', RED='#DC2626';
const SLATE='#475569', STONE='#94A3B8', TEAL='#0F766E', GREEN='#16A34A', INK='#0F172A';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=18){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function badge(n,x,y,col){
  ctx.save();ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
  ctx.strokeStyle='#FFFFFF';ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(String(n),x,y+8);ctx.restore();
}
function leader(x1,y1,x2,y2,txt,align='left',col=INK){
  ctx.save();ctx.strokeStyle=SLATE;ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.fillStyle=BLUE;ctx.beginPath();ctx.arc(x1,y1,5.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#FFF';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign=align;
  ctx.fillText(txt,align==='left'?x2+10:(align==='right'?x2-10:x2),y2+(align==='center'?-10:7));ctx.restore();
}
function drawGravelTexture(x,y,w,h){
  ctx.save();ctx.fillStyle='#CBD5E1';ctx.fillRect(x,y,w,h);
  for(let i=0;i<110;i++){
    const gx=x+10+(i*73)%(w-20), gy=y+8+(i*37)%(h-16);
    ctx.fillStyle=['#94A3B8','#64748B','#E2E8F0','#475569'][i%4];
    ctx.beginPath();ctx.ellipse(gx,gy,6+(i%4)*2,4+(i%3),0.3,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function drawRain(x,y,w,h,t,count=26){
  ctx.save();ctx.strokeStyle='rgba(2,132,199,0.52)';ctx.lineWidth=3;ctx.lineCap='round';
  for(let i=0;i<count;i++){
    const rx=x+(i*57)%w, ry=y+((t*420+i*67)%h);
    ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx-10,ry+32);ctx.stroke();
  }
  ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle='#F4F6F9';ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(15,23,42,0.045)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?TEAL:BLUE);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · MƯA LỚN NGẬP SÂN', RED],
    mistake:['✗ BÊ TÔNG KÍN NƯỚC', RED],
    step1:['BƯỚC 1: ĐÁ THẤM + SỎI 100', BLUE],
    step2:['BƯỚC 2: ỐNG ĐỤC LỖ + VẢI ĐỊA', TEAL],
    compare:['BƯỚC 3: KHÔ NHANH GẤP 4X', GREEN],
    cta:['APC DESIGN HUB', '#C8191E']
  };
  const pm=pills[bid]||pills.hook;
  rr(64,46,420,50,25);ctx.fillStyle=pm[1];ctx.fill();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(pm[0],274,78);
  rr(720,46,296,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('@apcdesignhub',868,78);
  const heads={
    hook:['MƯA TO 15 PHÚT LÀ', 'SÂN NGẬP TRÀN VÀO NHÀ?'],
    mistake:['TRÁNG KÍN BÊ TÔNG', 'NƯỚC ĐỌNG TRÀN NGƯỠNG CỬA'],
    step1:['THAY ĐÁ LÁT KHE THẤM', 'LỚP ĐỆM SỎI DÀY 100 MM'],
    step2:['ỐNG ĐỤC LỖ BỌC VẢI ĐỊA', 'LỌC BÙN, THOÁT RA HỐ GA'],
    compare:['SO SÁNH TRƯỚC – SAU', 'KHÔ NHANH GẤP 4 LẦN'],
    cta:['THOÁT NƯỚC SÂN VƯỜN', 'CHUẨN HẠ TẦNG XANH']
  };
  const ls=heads[bid]||heads.hook;
  ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=i===0?INK:(bid==='hook'||bid==='mistake'?RED:(bid==='step1'?BLUE:TEAL));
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

/* [00:00.3–00:08.96] Heavy rain pooling against living-room threshold on solid concrete */
function drawHookMistake(lt,t){
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#E8F1F8';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.stroke();ctx.clip();
  /* House facade & living-room threshold on LEFT */
  ctx.fillStyle='#FFFFFF';ctx.fillRect(64,450,245,590);ctx.strokeStyle=SLATE;ctx.lineWidth=5;ctx.strokeRect(64,450,245,590);
  ctx.fillStyle='#FEF3C7';ctx.fillRect(210,740,99,300); // warm living room doorway!
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('PHÒNG',140,620);ctx.fillText('KHÁCH',140,652);
  /* Heavy slanting rain */
  drawRain(290,320,720,660,t,32);
  /* Ground soil strata */
  ctx.fillStyle='#D6B48A';ctx.fillRect(64,1095,952,610);
  /* Solid impermeable concrete slab blocking rainwater! */
  ctx.fillStyle='#64748B';ctx.fillRect(309,1025,707,70);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('SÂN BÊ TÔNG KÍN (KHÔNG THẤM)',662,1070);
  /* Rising ponding puddle creeping onto threshold! */
  const level=lerp(36,92,ease(lt/1.8));
  ctx.fillStyle='rgba(2,132,199,0.68)';ctx.fillRect(309,1025-level,707,level);
  ctx.strokeStyle='#FFFFFF';ctx.lineWidth=3;
  for(let i=0;i<5;i++){const rx=380+i*125,q=(t*1.2+i*0.2)%1;ctx.beginPath();ctx.ellipse(rx,1025-level+8,8+q*22,3+q*5,0,0,Math.PI*2);ctx.stroke();}
  /* Arrow showing water invading living room! */
  arrow(380,990,265,990,RED,9,20);
  rr(125,1235,830,155,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('⚠ NƯỚC MƯA KHÔNG THẤM ĐƯỢC',540,1300);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#7F1D1D';ctx.fillText('Tràn ngược vào phòng khách sau 15 phút mưa lớn',540,1350);
  ctx.restore();
}

/* [00:08.96–00:13.40] Exploded-Layer Studio Diagram (Pavers + 100mm Gravel + Seeping Droplets) */
function drawStep1(lt,t){
  const exp=ease(lt/0.7)*22;
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='left';ctx.fillText('MẶT CẮT PHÂN TÁCH · ĐÁ LÁT THẤM & ĐỆM SỎI 100 MM',96,348);
  drawRain(140,380,600,190,t,16);
  /* Layer 1: Permeable stone pavers with open drainage joints! */
  const y1=600-exp;
  for(let x=140;x<690;x+=140){
    ctx.fillStyle='#94A3B8';ctx.fillRect(x,y1,110,68);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(x,y1,110,68);
    /* Animated blue water seeping through joint! */
    const q=(t*1.1+x*0.01)%1;
    arrow(x+125,y1-10+q*45,x+125,y1+42+q*45,BLUE,6,13);
  }
  badge(1,140,y1,BLUE);leader(690,y1+34,735,y1+34,'Đá lát khe thấm','left',INK);
  /* Layer 2: Bedding Sand */
  const y2=730;
  ctx.fillStyle='#E7DEC8';ctx.fillRect(140,y2,550,55);ctx.strokeStyle=SLATE;ctx.lineWidth=2.5;ctx.strokeRect(140,y2,550,55);
  badge(2,140,y2+27,CYAN);leader(690,y2+27,735,y2+27,'Lớp cát đệm lọc','left',INK);
  /* Layer 3: Highlighted 100mm Crushed Gravel Bedding! */
  const y3=845+exp*0.6;
  drawGravelTexture(140,y3,550,145);ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.strokeRect(140,y3,550,145);
  badge(3,140,y3+72,TEAL);leader(690,y3+72,735,y3+72,'Đệm sỏi 100 mm','left',BLUE);
  /* Layer 4: Geotextile separator */
  const y4=1045+exp;
  ctx.fillStyle=TEAL;ctx.fillRect(140,y4,550,24);
  badge(4,140,y4+12,GREEN);leader(690,y4+12,735,y4+12,'Vải địa chống lẫn bùn','left',TEAL);
  /* Layer 5: Native Soil */
  const y5=1115+exp*1.1;
  ctx.fillStyle='#D6B48A';ctx.fillRect(140,y5,550,130);ctx.strokeStyle=SLATE;ctx.lineWidth=2.5;ctx.strokeRect(140,y5,550,130);
  badge(5,140,y5+65,SLATE);leader(690,y5+65,735,y5+65,'Đất nền tự nhiên','left',SLATE);
  /* Bottom summary card */
  rr(115,1380,850,145,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('✓ NƯỚC MƯA THẤM NGAY XUỐNG KHE ĐÁ',540,1445);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Không còn vũng nước đọng trên mặt sân',540,1492);
  ctx.restore();
}

/* [00:13.40–00:18.32] Zoom: Perforated Pipe Wrapped in Glowing Geotextile -> Manhole */
function drawStep2(lt,t){
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='left';ctx.fillText('BƯỚC 2 · ỐNG ĐỤC LỖ BỌC VẢI ĐỊA KỸ THUẬT → HỐ GA',96,348);
  drawGravelTexture(110,435,860,640);ctx.strokeStyle=SLATE;ctx.lineWidth=4;ctx.strokeRect(110,435,860,640);
  /* Glowing Geotextile Fabric Wrap around Perforated Pipe! */
  const px=370, py=755, pulse=0.8+0.2*Math.sin(t*6);
  ctx.save();ctx.shadowColor='rgba(15,118,110,0.65)';ctx.shadowBlur=26*pulse;
  ctx.beginPath();ctx.arc(px,py,148,0,Math.PI*2);ctx.strokeStyle=TEAL;ctx.lineWidth=22;ctx.stroke();ctx.restore();
  /* Perforated HDPE Drain Pipe inside */
  ctx.fillStyle='#0F172A';ctx.beginPath();ctx.arc(px,py,116,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=CYAN;ctx.beginPath();ctx.arc(px,py,92,0,Math.PI*2);ctx.fill();
  /* Clean water rushing rightward straight into the Manhole! */
  ctx.fillStyle='#0284C7';ctx.fillRect(px+90,py+10,335,70);
  for(let i=0;i<3;i++){const q=(t*0.9+i*0.33)%1;arrow(lerp(px+95,px+360,q),py+45,lerp(px+145,px+410,q),py+45,'#FFFFFF',7,14);}
  /* Manhole chamber on RIGHT */
  ctx.fillStyle='#64748B';ctx.fillRect(725,520,210,510);ctx.fillStyle='#0284C7';ctx.fillRect(745,765,170,245);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('HỐ GA',830,660);ctx.fillText('THOÁT',830,692);
  /* Amber MUD particles BLOCKED outside geotextile wrap! */
  for(let i=0;i<6;i++){
    const ang=i*1.05+0.4;const mx=px+Math.cos(ang)*195, my=py+Math.sin(ang)*195;
    ctx.fillStyle=AMBER;ctx.beginPath();ctx.arc(mx,my,13,0,Math.PI*2);ctx.fill();
  }
  leader(px,py-148,px,490,'Vải địa lọc bùn cát','center',TEAL);
  leader(px-195,py,150,1010,'✗ Bùn bị giữ lại ngoài vải','left',AMBER);
  /* Summary card */
  rr(115,1140,850,165,20);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('✓ KHÔNG TẮC BÙN · THOÁT LIÊN TỤC RA HỐ GA',540,1212);
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('Bảo vệ đường ống ngầm bền vững hàng chục năm',540,1262);
  ctx.restore();
}

/* [00:18.32–00:22.41] Split Comparison: Concrete Puddle vs Permeable 4x Faster + Plant Roots */
function drawCompare(lt,t){
  const p=ease(lt/0.7);
  ctx.save();rr(64,295,952,1410,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=5;ctx.stroke();ctx.clip();
  /* Vertical split divider */
  ctx.fillStyle='#FEF2F2';ctx.fillRect(64,295,476,740);
  ctx.fillStyle='#F0FDF4';ctx.fillRect(540,295,476,740);
  ctx.strokeStyle=SLATE;ctx.lineWidth=4;ctx.setLineDash([12,8]);ctx.beginPath();ctx.moveTo(540,295);ctx.lineTo(540,1035);ctx.stroke();ctx.setLineDash([]);
  /* Left: Concrete ponding */
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ BÊ TÔNG KÍN',302,360);
  ctx.fillStyle='#64748B';ctx.fillRect(110,670,384,68);
  ctx.fillStyle='rgba(2,132,199,0.65)';ctx.fillRect(110,615,384,55);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('Đọng nước lâu · Dễ ngập',302,810);
  /* Right: Permeable + Tree Roots receiving moisture! */
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ ĐÁ THẤM + ỐNG NGẦM',778,360);
  /* Healthy tree with roots */
  ctx.fillStyle='#78350F';ctx.fillRect(760,480,28,155);
  ctx.fillStyle=GREEN;ctx.beginPath();ctx.arc(774,455,68,0,Math.PI*2);ctx.fill();
  /* Permeable pavers dry surface */
  for(let x=585;x<950;x+=92){ctx.fillStyle='#94A3B8';ctx.fillRect(x,640,72,42);}
  drawGravelTexture(585,682,365,86);
  /* Roots reaching moist gravel zone */
  ctx.strokeStyle='#78350F';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(774,640);ctx.lineTo(720,760);ctx.moveTo(774,640);ctx.lineTo(828,760);ctx.stroke();
  for(let i=0;i<3;i++){const q=(t*0.8+i*0.33)%1;arrow(625+i*110,655+q*45,625+i*110,705+q*45,BLUE,5,12);}
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('Khô ráo · Nuôi ẩm rễ cây',778,835);
  /* Drying speed progress bars */
  const bars=[['TỐC ĐỘ KHÔ RÁO MẶT SÂN', 25, 100, '%', RED, GREEN],['NGUY CƠ TRÀN VÀO NHÀ', 82, 6, '%', AMBER, BLUE]];
  bars.forEach((m,i)=>{
    const y=1090+i*225;
    rr(110,y,860,185,20);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2.5;ctx.stroke();
    ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='left';ctx.fillText(m[0],145,y+50);
    rr(145,y+76,520,36,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+76,Math.max(14,(m[1]/100)*520*p),36,10);ctx.fillStyle=m[4];ctx.fill();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m[4];ctx.fillText('✗ Trước: '+Math.round(m[1]*p)+m[3],690,y+103);
    rr(145,y+128,520,36,10);ctx.fillStyle='#E2E8F0';ctx.fill();rr(145,y+128,Math.max(14,(m[2]/100)*520*p),36,10);ctx.fillStyle=m[5];ctx.fill();
    ctx.fillStyle=m[5];ctx.fillText('✓ Sau: '+Math.round(m[2]*p)+m[3],690,y+155);
  });
  ctx.restore();
}

/* [00:22.41–00:26.67] End Card with unobstructed permeable garden cutaway above */
function drawEndCard(t){
  ctx.save();rr(64,295,952,720,24);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();ctx.clip();
  ctx.fillStyle='#78350F';ctx.fillRect(260,510,36,210);ctx.fillStyle=GREEN;ctx.beginPath();ctx.arc(278,470,95,0,Math.PI*2);ctx.fill();
  for(let x=420;x<940;x+=120){ctx.fillStyle='#94A3B8';ctx.fillRect(x,715,94,48);ctx.fillStyle=CYAN;ctx.fillRect(x+94,715,26,48);}
  drawGravelTexture(120,763,840,120);
  for(let i=0;i<3;i++){const q=(t*0.7+i*0.33)%1;arrow(515+i*120,695+q*50,515+i*120,745+q*50,BLUE,6,14);}
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('ĐÁ THẤM + SỎI 100 MM + ỐNG BỌC VẢI ĐỊA',540,955);
  ctx.restore();
  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,650,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1115,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1181);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1164);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1208);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Hạ tầng xanh & thoát nước bền vững',540,1298);
  ctx.save();ctx.translate(540,1405);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1518,830,115,18);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Mỗi mùa mưa sân nhà bạn có bị đọng nước?',540,1585);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook'||b.id==='mistake')drawHookMistake(lt,t);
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
  const workDir = path.join(os.tmpdir(), `apc-gar3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 9952 + (process.pid % 40);
  const userDataDir = path.join(os.tmpdir(), `apc-gar3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[garden-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[garden-v3 ERROR]', e); process.exit(1); });
