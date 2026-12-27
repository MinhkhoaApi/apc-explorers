#!/usr/bin/env node
/* APC Design Hub: Landscape Shading & Cooling Explainer — plants-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 3 user-uploaded reference visuals:
   1) Clean editorial seasonal shading diagrams (~65° summer / ~30° winter sun, tree canopy & louvers).
   2) Plan-and-section X vs Checkmark shaded walkway/facade comparison.
   3) Architectural wind-deflection, shrub shelter zones & curved blue breeze ribbons.
   Zero human silhouettes (strictly clean architectural clarity).
   PRESERVES the exact verbatim Vietnamese audio track & pacing from plants-v2-vi.mp4 (zero drift!).
   Outputs strictly to tools/pilot-sections/plants-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'plants-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'plants-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'plants-v3-vi.mp4');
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
const RED='#DC2626', GREEN='#16A34A', OLIVE='#5A7D43', TEAL='#0F766E', LEAF='#65A30D';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=7,hl=16){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function drawSun(cx,cy,r,t,col='#FACC15'){
  ctx.save();ctx.translate(cx,cy);ctx.rotate(t*0.25);ctx.strokeStyle=GOLD;ctx.lineWidth=5;ctx.lineCap='round';
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.cos(a)*(r+7),Math.sin(a)*(r+7));ctx.lineTo(Math.cos(a)*(r+22),Math.sin(a)*(r+22));ctx.stroke();}
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawWavyUp(x,yBot,h,t,col,phase=0){
  ctx.save();ctx.strokeStyle=col;ctx.lineWidth=4.5;ctx.lineCap='round';ctx.beginPath();
  for(let i=0;i<=16;i++){const u=i/16,yy=yBot-u*h,xx=x+Math.sin(u*9-t*5+phase)*7;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}
  ctx.stroke();arrow(x+Math.sin(9-t*5+phase)*7,yBot-h+8,x+Math.sin(9-t*5+phase)*7,yBot-h-12,col,4.5,11);ctx.restore();
}
function drawHouse(x,y,w,h,wallTint='#FEF9EF',winTint='#BAE6FD',hotWall=false){
  ctx.save();
  /* Pitched roof */
  ctx.fillStyle='#C89F72';ctx.strokeStyle=INK;ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(x-28,y+62);ctx.lineTo(x+w/2,y);ctx.lineTo(x+w+28,y+62);ctx.closePath();ctx.fill();ctx.stroke();
  /* Body */
  ctx.fillStyle=wallTint;ctx.fillRect(x,y+62,w,h-62);ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(x,y+62,w,h-62);
  /* West facade highlight (left wall) */
  if(hotWall){ctx.fillStyle='rgba(239,68,68,0.68)';ctx.fillRect(x-6,y+62,18,h-62);}
  /* Slab */
  ctx.fillStyle='#64748B';ctx.fillRect(x-16,y+h,w+32,22);ctx.strokeRect(x-16,y+h,w+32,22);
  /* West Window */
  ctx.fillStyle=winTint;ctx.fillRect(x-5,y+128,16,108);ctx.strokeRect(x-5,y+128,16,108);
  /* Interior subtle line */
  ctx.strokeStyle='rgba(30,41,59,0.08)';ctx.lineWidth=1.5;
  for(let gx=x+45;gx<x+w;gx+=45){ctx.beginPath();ctx.moveTo(gx,y+62);ctx.lineTo(gx,y+h);ctx.stroke();}
  ctx.restore();
}
function drawTallTree(cx,baseY,scale,t,phase=0){
  if(scale<=0.02)return;
  const sw=Math.sin(t*1.6+phase)*4*scale;
  ctx.save();ctx.translate(cx,baseY);ctx.scale(scale,scale);
  /* Trunk & branches */
  ctx.strokeStyle='#6B4423';ctx.lineWidth=18;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-165);ctx.stroke();
  ctx.lineWidth=10;
  ctx.beginPath();ctx.moveTo(0,-115);ctx.lineTo(-42,-165);ctx.moveTo(0,-125);ctx.lineTo(44,-170);ctx.stroke();
  /* Multi-layered watercolor-like canopy */
  const puffs=[[0,-215,68,OLIVE],[-52,-195,50,'#6B9350'],[54,-192,50,'#5C8244'],[-24,-248,46,'#7AA65B'],[28,-242,48,'#6A964D']];
  puffs.forEach(([px,py,pr,col])=>{
    ctx.fillStyle=col;ctx.strokeStyle=INK;ctx.lineWidth=2.5;
    ctx.beginPath();ctx.arc(px+sw,py,pr,0,Math.PI*2);ctx.fill();ctx.stroke();
  });
  ctx.restore();
}
function drawShrub(cx,baseY,r,scale,t,phase=0){
  if(scale<=0.02)return;
  ctx.save();ctx.translate(cx,baseY);ctx.scale(scale,scale);
  const sw=Math.sin(t*2.1+phase)*2;
  ctx.fillStyle=OLIVE;ctx.strokeStyle=INK;ctx.lineWidth=2.5;
  ctx.beginPath();ctx.arc(sw,-r*0.7,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle=LEAF;ctx.beginPath();ctx.arc(-r*0.4+sw,-r*0.9,r*0.55,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(r*0.38+sw,-r*0.85,r*0.48,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(30,41,59,0.045)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?TEAL:GREEN);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · TƯỜNG TÂY NÓNG RÁT', RED],
    mistake:['✗ CHỈ CỎ THẤP KHÔNG ĐỦ CHE', RED],
    step1:['BƯỚC 1: CÂY TÁN CAO & RỘNG', OLIVE],
    step2:['BƯỚC 2: TẦNG BỤI & PHỦ GỐC', TEAL],
    compare:['BƯỚC 3: MÁT HƠN 3–5°C', GREEN],
    cta:['DESIGN HUB · CẢNH QUAN MÁT', TEAL]
  };
  const titles={
    hook:['CÓ TRỒNG CÂY TRONG SÂN','VẪN NÓNG RÁT TƯỜNG TÂY?'],
    mistake:['CHỈ TRỒNG CỎ THẤP','NẮNG XIÊN ĐÁNH THẲNG TƯỜNG'],
    step1:['TRỒNG CÂY TÁN CAO & RỘNG','CHẮN ĐỨNG NẮNG HƯỚNG TÂY'],
    step2:['THÊM TẦNG BỤI & PHỦ GỐC','GIỮ ẨM, CẮT NHIỆT PHẢN XẠ'],
    compare:['TƯỜNG TÂY MÁT HƠN 3–5°C','GIÓ LÙA DỊU MÁT TỰ NHIÊN'],
    cta:['SÂN NHÀ BẠN ĐÃ CÓ','CÂY CHE HƯỚNG TÂY CHƯA?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,62,500,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,87,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,95);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · LANDSCAPE SHADE',1016,94);ctx.restore();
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
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  /* Warm sky tint */
  ctx.fillStyle='#FFF7ED';ctx.fillRect(92,320,896,430);
  /* Low afternoon West sun on LEFT */
  drawSun(175,425,36,t);
  /* Ground turf strip — exposed low grass */
  ctx.fillStyle='#BEF264';ctx.fillRect(92,742,896,26);
  ctx.fillStyle='#D6B48A';ctx.fillRect(92,768,896,36);
  ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(92,742);ctx.lineTo(988,742);ctx.stroke();
  /* House on RIGHT exposed west wall */
  drawHouse(600,455,340,287,'#FEE2E2','#FED7AA',true);
  /* Low afternoon sun rays blazing through */
  for(let i=0;i<3;i++){
    const sx=220+i*12,sy=445+i*24,ex=592,ey=510+i*72;
    arrow(sx,sy,ex,ey,i===1?RED:GOLD,7,18);
  }
  /* Reflected heat rays bouncing off exposed grass/yard */
  for(let i=0;i<3;i++)drawWavyUp(300+i*85,738,110,t,RED,i*1.2);
  /* Small grass tufts callout */
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';
  ctx.fillText('✗ CHỈ CỎ THẤP — KHÔNG CHẮN ĐƯỢC NẮNG XIÊN',380,842);
  /* Pulsing X warning on hot wall */
  const p=1+0.07*Math.sin(t*8);
  ctx.save();ctx.translate(600,605);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,40,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=9;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-15,-15);ctx.lineTo(15,15);ctx.moveTo(15,-15);ctx.lineTo(-15,15);ctx.stroke();ctx.restore();
  /* Top heat callout badge */
  rr(108,872,864,98,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';
  ctx.fillText(isMistake?'NẮNG CHIỀU GÓC THẤP → TƯỜNG TÂY 42–45°C':'MẶT ĐỨNG TÂY HẤP THỤ NHIỆT CẢ BUỔI CHIỀU',540,916);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Cỏ thấp chỉ mát mặt đất, không che nổi tường & cửa kính.',540,952);
  ctx.restore();

  /* Bottom X vs Checkmark mini comparison card (Ref 2) */
  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('VÌ SAO CẢNH QUAN VẪN NÓNG?',540,1112);
  const items=[
    ['✗ Lỗi 1: Chỉ trồng thảm cỏ thấp','Tia nắng chiều góc thấp chiếu thẳng vào kính',RED],
    ['✗ Lỗi 2: Thiếu tầng bụi chắn xạ','Mặt sân phơi nắng hắt ngược nhiệt vào nhà',AMBER],
    ['✓ Giải pháp đúng: Phủ xanh 3 tầng','Cây cao che bóng + bụi giữ ẩm + thảm phủ gốc',GREEN]
  ];
  items.forEach(([t1,t2,col],i)=>{
    const yy=1162+i*155;
    rr(110,yy,860,126,18);ctx.fillStyle=i===2?'#F0FDF4':'#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(110,yy,14,126);
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(t1,148,yy+52);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(t2,148,yy+94);
  });
  ctx.restore();
}

function drawStep1(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=OLIVE;ctx.lineWidth=4;ctx.stroke();
  /* Cool shaded sky strip */
  ctx.fillStyle='#F0FDF4';ctx.fillRect(92,320,896,415);
  drawSun(155,390,30,t);
  /* Shade zone cast across west elevation & window */
  ctx.fillStyle='rgba(15,118,110,'+(0.16*e)+')';ctx.fillRect(360,460,260,275);
  /* Ground */
  ctx.fillStyle='#86EFAC';ctx.fillRect(92,735,896,24);ctx.fillStyle='#D6B48A';ctx.fillRect(92,759,896,28);
  ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(92,735);ctx.lineTo(988,735);ctx.stroke();
  /* House shaded cool */
  drawHouse(610,445,330,290,'#F0FDFA','#BAE6FD',false);
  /* Animated tall broad-canopy trees blocking west rays */
  drawTallTree(335,735,lerp(0.25,1.08,e),t,0.1);
  drawTallTree(475,735,lerp(0.15,0.96,e),t,1.4);
  /* Sun rays stopped at canopy */
  arrow(195,418,288,480,GOLD,7,16);
  arrow(188,448,278,522,GOLD,7,16);
  /* Soft green deflected bounce */
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=OLIVE;ctx.textAlign='center';
  ctx.fillText('✓ TÁN CÂY CAO CHẮN BÓNG LIÊN TỤC LÊN TƯỜNG TÂY',540,360);
  /* Mini seasonal angle & plan-strip inset (Ref 1 + Ref 2) */
  rr(102,806,422,160,16);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=AMBER;ctx.textAlign='left';ctx.fillText('GÓC NẮNG THEO MÙA',126,842);
  ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('• Hè (~65°): tán lá che kín tường',126,882);
  ctx.fillText('• Đông (~30°): tia nắng ấm xuyên nhẹ',126,918);
  rr(556,806,422,160,16);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='left';ctx.fillText('MẶT BẰNG DẢI CÂY CHE',580,842);
  /* Mini top-down 3 canopies */
  for(let k=0;k<3;k++){ctx.fillStyle=OLIVE;ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.beginPath();ctx.arc(620+k*76,902,30,0,Math.PI*2);ctx.fill();ctx.stroke();}
  ctx.fillStyle='#94A3B8';ctx.fillRect(830,868,120,68);ctx.strokeRect(830,868,120,68);
  ctx.font='800 16px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('NHÀ',890,908);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=OLIVE;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · CÂY TÁN CAO & RỘNG',540,1124);
  const pts=[
    ['Che trực tiếp tường & kính Tây','Giảm tới 60–70% bức xạ chiếu vào vách'],
    ['Tạo bóng râm liên tục lối đi','Hạn chế hiện tượng đảo nhiệt mặt sân'],
    ['Ưu tiên cây bản địa rễ sâu','Giữ khoảng cách an toàn với móng nhà']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=OLIVE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#ECFEFF';ctx.fillRect(92,320,896,415);
  /* Moist dark rich soil + groundcover */
  ctx.fillStyle='#4ADE80';ctx.fillRect(92,728,896,24);ctx.fillStyle='#78350F';ctx.fillRect(92,752,896,35);
  ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(92,728);ctx.lineTo(988,728);ctx.stroke();
  drawHouse(610,445,330,283,'#F0FDFA','#BAE6FD',false);
  drawTallTree(335,728,1.04,t,0.1);
  /* Layer 2: Shrubs & low groundcover row (animated grow) */
  drawShrub(205,728,44,e,t,0.2);
  drawShrub(285,728,38,e,t,1.1);
  drawShrub(415,728,46,e,t,2.0);
  drawShrub(505,728,40,e,t,0.7);
  drawShrub(568,728,32,e,t,1.8);
  /* Animated curved blue wind deflection & breeze ribbons (Ref 3) */
  const off=(t*70)%90;
  ctx.save();ctx.strokeStyle=BLUE;ctx.lineWidth=6;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(110+off*0.2,520);ctx.quadraticCurveTo(320,400,620,418);ctx.stroke();
  arrow(615,418,655,416,BLUE,6,14);
  ctx.beginPath();ctx.moveTo(120+off*0.2,615);ctx.quadraticCurveTo(380,620,605,575);ctx.stroke();
  arrow(595,577,642,566,CYAN,6,14);
  ctx.restore();
  /* Rising cool moisture / evapotranspiration droplets */
  for(let i=0;i<3;i++)drawWavyUp(235+i*125,705,82,t,CYAN,i*1.3);
  /* Bottom inset: Shelter zone callout */
  rr(102,812,876,152,16);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';
  ctx.fillText('VÙNG CẢN GIÓ & GIỮ ẨM 3 TẦNG (CÂY CAO · BỤI · PHỦ GỐC)',540,868);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;
  ctx.fillText('Cắt luồng gió nóng sát đất · Giảm bức xạ nhiệt phản xạ từ mặt sân.',540,916);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · TẦNG BỤI & PHỦ GỐC',540,1124);
  const pts=[
    ['Giữ ẩm đất bền hơn gấp 2 lần','Hạn chế bốc hơi nhanh giữa trưa nắng gắt'],
    ['Cắt nhiệt phản xạ mặt sân','Lớp lá dày hấp thụ tia nhiệt thay vì hắt lên tường'],
    ['Lọc bụi mịn & dẫn gió êm','Bụi cây giảm gió lùa mạnh, đưa khí mát vào cửa']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(lt,t){
  const e=ease(lt/0.9);
  const deg=lerp(42,37,e).toFixed(1).replace('.',',');
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  /* Split BEFORE vs AFTER */
  rr(102,340,420,415,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ TRƯỚC (CHỈ CỎ)',312,395);
  drawHouse(195,435,235,205,'#FEE2E2','#FED7AA',true);
  drawSun(140,465,24,t);
  arrow(160,485,195,520,RED,5,12);
  ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('42°C',312,718);

  rr(558,340,420,415,20);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('✓ SAU (3 TẦNG XANH)',768,395);
  drawHouse(690,435,230,205,'#F0FDFA','#BAE6FD',false);
  drawTallTree(628,640,0.68,t,0.3);
  drawShrub(668,640,22,1,t,0.8);
  arrow(585,555,688,540,CYAN,5,12);
  ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('37–39°C',768,718);

  /* Live temperature drop bar */
  ctx.textAlign='left';ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.fillText('NHIỆT ĐỘ TƯỜNG HƯỚNG TÂY',106,832);
  ctx.textAlign='right';ctx.fillStyle=GREEN;ctx.fillText(deg+'°C (−3 đến −5°C)',974,832);
  rr(106,856,868,54,27);ctx.fillStyle='#E2E8F0';ctx.fill();
  const wRatio=lerp(0.95,0.62,e);
  rr(106,856,868*wRatio,54,27);ctx.fillStyle=wRatio>0.78?RED:GREEN;ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('GIẢM 3–5°C TỰ NHIÊN',106+434*wRatio,891);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('LỢI ÍCH ĐẠT ĐƯỢC',540,1124);
  const wins=[
    ['Mát tường Tây 3–5°C','Giảm rõ tải nhiệt vào phòng buổi chiều'],
    ['Giảm điện máy lạnh tự nhiên','Không gian đệm xanh êm dịu quanh nhà'],
    ['Tăng độ ẩm & lọc bụi sạch','Hơi nước từ cây tạo vi khí hậu dễ chịu']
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
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=INK;ctx.textAlign='center';ctx.fillText('CÔNG THỨC 3 TẦNG XANH',540,390);
  const chips=[
    ['TẦNG 1','Cây tán cao che Tây',OLIVE],
    ['TẦNG 2','Bụi thấp giữ ẩm',TEAL],
    ['−3–5°C','Mát tường tự nhiên',GREEN]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 42px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Sân nhà bạn đã trồng cây che hướng Tây chưa?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Bình luận tên cây bạn thích bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=INK;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Kiến trúc cảnh quan & làm mát tự nhiên',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/plants/',540,1588);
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
  const workDir = path.join(os.tmpdir(), `apc-plants3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10040 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-plants3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[plants-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[plants-v3 ERROR]', e); process.exit(1); });
