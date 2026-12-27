#!/usr/bin/env node
/* APC Design Hub: Large-Format Tiling Explainer — tiles-flooring-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 5 requested reference visuals:
   1) Split Before/After subfloor void & cracked tile with bold yellow warning arrow.
   2) Crisp notched trowel-ridged C2 mortar bed & tile-setting action.
   3) Green leveling clips + full-bed adhesive contact (>95% back-butter).
   4) Top-down blue uncoupling membrane, combed adhesive ridges, yellow sponge & spirit level.
   5) White cross tile spacers locking uniform 2–3mm thermal expansion joints.
   Zero human silhouettes (clean architectural material & tool clarity).
   PRESERVES exact verbatim Vietnamese audio from tiles-flooring-v2-vi.mp4 (27.42s, zero drift!).
   Outputs strictly to tools/pilot-sections/tiles-flooring-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'tiles-flooring-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'tiles-flooring-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'tiles-flooring-v3-vi.mp4');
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
const BG='#FAF7F0', INK='#0F172A', NAVY='#0D2B3E', SLATE='#475569';
const BLUE='#0284C7', CYAN='#0EA5E9', AMBER='#D97706', YELLOW='#FACC15';
const RED='#DC2626', GREEN='#16A34A', TEAL='#0F766E';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=15){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function drawCrossSpacer(cx,cy,sz=20,col='#FFFFFF'){
  ctx.save();ctx.translate(cx,cy);ctx.fillStyle=col;ctx.strokeStyle=NAVY;ctx.lineWidth=2.5;
  ctx.beginPath();
  const w=sz*0.32;
  ctx.moveTo(-w,-sz);ctx.lineTo(w,-sz);ctx.lineTo(w,-w);ctx.lineTo(sz,-w);ctx.lineTo(sz,w);ctx.lineTo(w,w);ctx.lineTo(w,sz);ctx.lineTo(-w,sz);ctx.lineTo(-w,w);ctx.lineTo(-sz,w);ctx.lineTo(-sz,-w);ctx.lineTo(-w,-w);ctx.closePath();
  ctx.fill();ctx.stroke();ctx.restore();
}
function drawLevelClip(cx,cy,col=GREEN){
  ctx.save();ctx.translate(cx,cy);
  ctx.fillStyle=col;ctx.strokeStyle=NAVY;ctx.lineWidth=2;
  rr(-18,-10,36,20,5);ctx.fill();ctx.stroke();
  ctx.fillStyle='#FFFFFF';ctx.fillRect(-5,-14,10,12);
  ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(15,23,42,0.04)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?TEAL:BLUE);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · GẠCH MỚI LÁT ĐÃ BỘP', RED],
    mistake:['✗ CHẤM ĐIỂM RỖNG · KHÔNG RON', RED],
    step1:['BƯỚC 1: KEO C2 & BAY RĂNG CƯA', BLUE],
    step2:['BƯỚC 2: KHE RON 2–3 MM', TEAL],
    compare:['BƯỚC 3: CHẮC NỊT, KHÔNG BỘP', GREEN],
    cta:['DESIGN HUB · KỸ THUẬT LÁT GẠCH', NAVY]
  };
  const titles={
    hook:['GẠCH MỚI LÁT ĐÃ BỘP','GÕ KÊU RỖNG, DỄ NỨT VỠ?'],
    mistake:['HỒ DẦU CHẤM ĐIỂM RỖNG','KHÔNG ĐỂ KHE GIÃN NỞ'],
    step1:['KEO C2 & BAY RĂNG CƯA','PHỦ KÍN ≥ 95% MẶT SAU GẠCH'],
    step2:['KE CHỮ THẬP · KHE 2–3 MM','CHỐNG PHỒNG RỘP GIÃN NỞ'],
    compare:['CHẮC NỊT, KHÔNG BỘP','BỀN ĐẸP HÀNG CHỤC NĂM'],
    cta:['SÀN NHÀ BẠN CÓ VIÊN GẠCH','BỊ BỘP HAY NỨT KHÔNG?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,58,520,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,83,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,91);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · TILING GUIDE',1016,90);ctx.restore();
  const [l1,l2]=titles[bid];
  ctx.save();ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';ctx.fillStyle=NAVY;ctx.fillText(l1,540,182);ctx.fillStyle=pc;ctx.fillText(l2,540,244);ctx.restore();
}
function drawCaption(t){
  let cap='';for(const b of timeline)for(const s of b.subtitles)if(t>=s.start&&t<=s.end)cap=s.caption;
  if(!cap)return;
  ctx.save();rr(84,1738,912,86,43);ctx.fillStyle='rgba(13,43,62,0.94)';ctx.fill();
  ctx.font='900 33px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,1792);ctx.restore();
}

function drawHookMistake(lt,t,isMistake){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  /* Split panel exact inspired by Ref 1 (subfloor void -> cracked tile with bold yellow arrow!) */
  /* LEFT: Spot-dot void subfloor cutaway */
  rr(96,332,418,465,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ CHẤM ĐIỂM RỖNG (LỖI)',305,378);
  /* Concrete slab */
  ctx.fillStyle='#94A3B8';ctx.fillRect(122,630,366,64);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.strokeRect(122,630,366,64);
  /* Spot-dot mortar blobs with huge hollow air gaps */
  ctx.fillStyle='#64748B';
  [[165,610,48,20],[305,610,54,20],[435,610,42,20]].forEach(([bx,by,bw,bh])=>{ctx.beginPath();ctx.ellipse(bx,by,bw/2,bh/2,0,0,Math.PI*2);ctx.fill();});
  /* Red air void label */
  ctx.fillStyle='rgba(220,38,38,0.22)';ctx.fillRect(195,588,80,40);ctx.fillRect(334,588,78,40);
  ctx.font='900 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('RỖNG',235,614);ctx.fillText('RỖNG',373,614);
  /* Large-format tile slightly lifting/tilting */
  ctx.save();ctx.translate(305,570);ctx.rotate(isMistake?-0.045:-0.025*Math.sin(t*4));
  ctx.fillStyle='#E7E5E4';ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.fillRect(-182,-16,364,26);ctx.strokeRect(-182,-16,364,26);ctx.restore();
  /* Red acoustic hollow ripples radiating on tap */
  const rp=18+(t*48)%46;
  ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.globalAlpha=clamp(1-rp/65);
  ctx.beginPath();ctx.arc(235,540,rp,Math.PI*1.1,Math.PI*1.9);ctx.stroke();
  ctx.globalAlpha=1;
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('“CỘP… CỘP!”',305,752);

  /* RIGHT: Cracked large-format tile */
  rr(566,332,418,465,18);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('→ NỨT & PHỒNG RỘP',775,378);
  ctx.fillStyle='#E7E5E4';ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.fillRect(606,418,338,270);ctx.strokeRect(606,418,338,270);
  /* Jagged crack line */
  ctx.strokeStyle='#0F172A';ctx.lineWidth=7;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(730,418);ctx.lineTo(765,495);ctx.lineTo(740,565);ctx.lineTo(790,635);ctx.lineTo(775,688);ctx.stroke();
  ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  /* Zero gap indicator */
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('KHÔNG KHE RON = BUNG GẠCH',775,752);

  /* Bold yellow bridge arrow (Ref 1 signature visual!) */
  arrow(496,558,582,558,YELLOW,14,24);
  /* Warning banner */
  rr(96,836,888,124,16);ctx.fillStyle=NAVY;ctx.fill();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=YELLOW;ctx.textAlign='center';
  ctx.fillText(isMistake?'TRÉT HỒ DẦU CHẤM ĐIỂM → 40–50% ĐÁY GẠCH BỊ RỖNG!':'TRÁNH LỖI NÀY TRƯỚC KHI LÁT GẠCH KHỔ LỚN',540,888);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';
  ctx.fillText('Chưa kể lát sát mí không chừa khe ron 2–3 mm → gặp nóng là đội vỡ.',540,928);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('VÌ SAO GẠCH 60×60 / 80×80 HAY BỘP?',540,1112);
  const rows=[
    ['1. Đắp hồ dầu 4–5 cục rời','Vừa đi vài bước đã nghe tiếng rỗng “cộp cộp”',RED],
    ['2. Bỏ qua bay răng cưa & keo C2','Độ bám yếu, không phủ kín lưng gạch porcelain',AMBER],
    ['3. Lát khít 0 mm không khe ron','Giãn nở nhiệt mùa hè → nứt chân chim, đội gạch',RED]
  ];
  rows.forEach(([t1,t2,col],i)=>{
    const yy=1162+i*155;
    rr(110,yy,860,126,18);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(110,yy,14,126);
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.fillText(t1,148,yy+52);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(t2,148,yy+94);
  });
  ctx.restore();
}

function drawStep1(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  /* Top-down blue uncoupling membrane + combed notched trowel mortar ridges (Ref 2 & Ref 4!) */
  const bx=106,by=336,bw=868,bh=390;
  /* Blue membrane peeking on right */
  ctx.fillStyle='#0284C7';ctx.fillRect(bx,by,bw,bh);
  ctx.fillStyle='rgba(255,255,255,0.22)';
  for(let gx=bx+12;gx<bx+bw;gx+=22)for(let gy=by+12;gy<by+bh;gy+=22)ctx.fillRect(gx,gy,10,10);
  /* Combed C2 adhesive parallel ridges sweeping across */
  const covW=bw*lerp(0.55,0.82,e);
  ctx.fillStyle='#D6D3D1';ctx.fillRect(bx,by,covW,bh);
  ctx.strokeStyle='#A8A29E';ctx.lineWidth=7;
  for(let ry=by+16;ry<by+bh;ry+=20){ctx.beginPath();ctx.moveTo(bx,ry);ctx.lineTo(bx+covW,ry);ctx.stroke();}
  /* Large-format porcelain tile sliding down onto full-bed C2 */
  const tx=lerp(bx+20,bx+48,e),ty=by+52;
  ctx.fillStyle='#F8FAFC';ctx.strokeStyle=NAVY;ctx.lineWidth=4;ctx.fillRect(tx,ty,420,285);ctx.strokeRect(tx,ty,420,285);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('GẠCH PORCELAIN KHỔ LỚN',tx+210,ty+142);
  ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ Phết keo mặt sau (Back-butter)',tx+210,ty+180);
  /* Compact yellow sponge & spirit level badges (Ref 4!) */
  rr(tx+26,ty+24,68,42,10);ctx.fillStyle='#FACC15';ctx.fill();ctx.strokeStyle=AMBER;ctx.lineWidth=2.5;ctx.stroke();
  rr(tx+114,ty+28,128,32,6);ctx.fillStyle='#1D4ED8';ctx.fill();ctx.fillStyle='#86EFAC';ctx.fillRect(tx+168,ty+36,20,16);
  ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.strokeRect(bx,by,bw,bh);

  /* Coverage meter below */
  const pct=Math.round(lerp(55,96,e));
  ctx.textAlign='left';ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('ĐỘ PHỦ KEO MẶT SAU GẠCH',106,796);
  ctx.textAlign='right';ctx.fillStyle=pct>=95?GREEN:BLUE;ctx.fillText(pct+'% (MỤC TIÊU ≥ 95%)',974,796);
  rr(106,820,868,54,27);ctx.fillStyle='#E2E8F0';ctx.fill();
  rr(106,820,868*(pct/100),54,27);ctx.fillStyle=pct>=95?GREEN:BLUE;ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('KEO C2 + BAY RĂNG CƯA + BACK-BUTTER',106+434*(pct/100),855);
  rr(106,896,868,72,14);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
  ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Rãnh keo thẳng hàng giúp thoát bọt khí khi rung ép gạch xuống nền.',540,940);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · KEO C2 & BAY RĂNG CƯA',540,1124);
  const pts=[
    ['Dùng keo dán gạch hạng C2','Độ bám dính cao cho gạch ít hút nước (Porcelain)'],
    ['Kéo bay răng cưa 10–12 mm','Tạo gờ keo đều tay, triệt tiêu túi khí rỗng'],
    ['Quét mỏng thêm mặt sau gạch','Đảm bảo diện tích tiếp xúc thực đạt ≥ 95%']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  /* 2x2 large-format tile grid with white cross spacers & green leveling clips (Ref 3 & Ref 5!) */
  const gx=150,gy=345,tw=365,th=205,gap=lerp(6,28,e);
  const tiles=[[gx,gy],[gx+tw+gap,gy],[gx,gy+th+gap],[gx+tw+gap,gy+th+gap]];
  /* Dark grout / expansion channel base */
  ctx.fillStyle='#334155';ctx.fillRect(gx-16,gy-16,tw*2+gap+32,th*2+gap+32);
  tiles.forEach(([tx,ty])=>{
    ctx.fillStyle='#F5F2EB';ctx.strokeStyle=NAVY;ctx.lineWidth=3.5;ctx.fillRect(tx,ty,tw,th);ctx.strokeRect(tx,ty,tw,th);
  });
  /* Center cross spacer (Ref 5 signature!) */
  drawCrossSpacer(gx+tw+gap/2,gy+th+gap/2,28,'#FFFFFF');
  /* Green leveling clips along joints (Ref 3 signature!) */
  drawLevelClip(gx+tw*0.5,gy+th+gap/2,GREEN);
  drawLevelClip(gx+tw+gap+tw*0.5,gy+th+gap/2,GREEN);
  drawLevelClip(gx+tw+gap/2,gy+th*0.5,GREEN);
  drawLevelClip(gx+tw+gap/2,gy+th+gap+th*0.5,GREEN);
  /* Subtle thermal expansion opposing arrows */
  const mv=Math.sin(t*3)*6;
  arrow(gx+tw*0.5-10,gy+th*0.5,gx+tw*0.5+42+mv,gy+th*0.5,CYAN,5,12);
  arrow(gx+tw+gap+tw*0.5+10,gy+th+gap+th*0.5,gx+tw+gap+tw*0.5-42-mv,gy+th+gap+th*0.5,CYAN,5,12);
  /* Joint dimension badge */
  rr(290,828,500,72,36);ctx.fillStyle=TEAL;ctx.fill();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText('KHE RON CHUẨN: 2–3 MM',540,874);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Ke chữ thập + ke cân bằng giữ mặt phẳng tuyệt đối.',540,942);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · KHE RON & KE CÂN BẰNG',540,1124);
  const pts=[
    ['Chừa khe giãn nở 2–3 mm','Hấp thụ co giãn nhiệt mùa hè – đông'],
    ['Dùng ke chữ thập đều đường ron','Đường mạch thẳng tắp, thẩm mỹ sắc nét'],
    ['Kẹp ke cân bằng xanh','Tránh lệch cao độ (mấp mô) giữa hai viên gạch']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1185+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  rr(98,338,424,455,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ HỒ DẦU · KHÔNG RON',310,394);
  ctx.fillStyle='#94A3B8';ctx.fillRect(138,570,344,50);
  ctx.fillStyle='#E7E5E4';ctx.strokeStyle=RED;ctx.lineWidth=4;ctx.fillRect(138,522,344,24);ctx.strokeRect(138,522,344,24);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('Phủ < 50% · Rỗng',310,670);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Dễ bộp · Nứt góc · Bung gạch',310,725);

  rr(558,338,424,455,20);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('✓ KEO C2 · RON 2–3 MM',770,394);
  ctx.fillStyle='#94A3B8';ctx.fillRect(598,570,344,50);
  ctx.fillStyle='#0284C7';ctx.fillRect(598,546,344,24);
  ctx.fillStyle='#F8FAFC';ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.fillRect(598,522,344,24);ctx.strokeRect(598,522,344,24);
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('Phủ ≥ 95% · Chắc nịt',770,670);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Đầm chắc · Phẳng đẹp chục năm',770,725);

  rr(98,835,884,122,18);ctx.fillStyle=NAVY;ctx.fill();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#86EFAC';ctx.textAlign='center';ctx.fillText('GÕ “CỘC CỘC” ĐẶC CHẮC · KHÔNG PHỒNG RỘP',540,906);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('LỢI ÍCH THỰC TẾ ĐẠT ĐƯỢC',540,1124);
  const wins=[
    ['Loại bỏ nguy cơ gạch bộp, nứt','Mặt sau bám kín ≥ 95% keo C2'],
    ['Không đội vỡ khi trời nóng','Khe ron 2–3 mm triệt tiêu giãn nở nhiệt'],
    ['Tiết kiệm chi phí đục phá sửa lại','Thi công chuẩn 1 lần, bền đẹp hàng chục năm']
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
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=NAVY;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 QUY TẮC LÁT GẠCH KHÔNG BỘP',540,390);
  const chips=[
    ['KEO C2','Bay răng cưa 10–12 mm',BLUE],
    ['≥ 95%','Phủ kín mặt sau',GREEN],
    ['2–3 MM','Khe ron giãn nở',TEAL]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 42px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('Sàn nhà bạn có viên gạch nào bị bộp không?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bình luận chia sẻ bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=NAVY;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Kỹ thuật ốp lát & vật liệu hoàn thiện chuẩn',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/tiles-flooring/',540,1588);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  drawChrome(bi,prog,b.id);
  if(b.id==='hook')drawHookMistake(lt,t,false);
  else if(b.id==='mistake')drawHookMistake(lt,t,true);
  else if(b.id==='step1')drawStep1(lt,t);
  else if(b.id==='step2')drawStep2(lt,t);
  else if(b.id==='compare')drawCompare();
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
  const workDir = path.join(os.tmpdir(), `apc-tiles3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10120 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-tiles3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[tiles-flooring-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[tiles-flooring-v3 ERROR]', e); process.exit(1); });
