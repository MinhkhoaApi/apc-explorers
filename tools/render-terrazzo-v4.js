#!/usr/bin/env node
/* APC Design Hub: Terrazzo & Mosaic Flooring Explainer v4 — terrazzo-mosaic-v4-vi.mp4 (9:16, vi, 30fps).
   Upgraded directly from the 4 uploaded reference images:
   1) Exploded ISOMETRIC 3D Terrazzo cutaway (Traditional, Polyacrylate, Epoxy variants).
   2) Crisp crushed-base/aggregate textures with Drainage / Stability / Anti-shifting badges.
   3) Warm editorial numbered 1–5 cutaway with non-overlapping white-halo leader lines & circular icons.
   4) Dark-header BOM guide card with dimension rulers (1,2–1,5m / 12–15mm / 100–150mm) & edge restraints.
   Zero human silhouettes. PRESERVES exact verbatim audio from terrazzo-mosaic-v2-vi.mp4 (28.31s, zero drift!).
   Outputs strictly to tools/pilot-sections/terrazzo-mosaic-v4-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'terrazzo-mosaic-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'terrazzo-mosaic-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'terrazzo-mosaic-v4-vi.mp4');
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
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#F7F1E3;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const meta = ${safe};
const timeline = meta.timeline;
const c = document.getElementById('c'), ctx = c.getContext('2d');
const BG='#F7F1E3', INK='#0F172A', NAVY='#0D2B3E', SLATE='#475569';
const TERRA='#C25A2B', BRASS='#B45309', GOLD='#EAB308';
const BLUE='#0284C7', CYAN='#06B6D4', RED='#DC2626', GREEN='#16A34A', TEAL='#0F766E';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

const SEEDS=[];
(function(){let s=4242;const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};
  const cols=['#94A3B8','#D97706','#475569','#C25A2B','#E2E8F0','#0F766E','#B45309'];
  for(let i=0;i<180;i++)SEEDS.push([r(),r(),3.5+r()*7,cols[Math.floor(r()*cols.length)],r()*Math.PI]);
})();

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=5.5,hl=13){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}

/* Isometric diamond slab primitive centered at (cx, cy), half-width hw, half-depth hd, thickness th */
function isoBox(cx,cy,hw,hd,th,topCol,leftCol,rightCol,strokeCol=INK,lw=2.5){
  const T={x:cx,y:cy-hd},R={x:cx+hw,y:cy},B={x:cx,y:cy+hd},L={x:cx-hw,y:cy};
  /* Left face */
  ctx.beginPath();ctx.moveTo(L.x,L.y);ctx.lineTo(B.x,B.y);ctx.lineTo(B.x,B.y+th);ctx.lineTo(L.x,L.y+th);ctx.closePath();
  ctx.fillStyle=leftCol;ctx.fill();ctx.strokeStyle=strokeCol;ctx.lineWidth=lw;ctx.stroke();
  /* Right face */
  ctx.beginPath();ctx.moveTo(B.x,B.y);ctx.lineTo(R.x,R.y);ctx.lineTo(R.x,R.y+th);ctx.lineTo(B.x,B.y+th);ctx.closePath();
  ctx.fillStyle=rightCol;ctx.fill();ctx.stroke();
  /* Top face */
  ctx.beginPath();ctx.moveTo(T.x,T.y);ctx.lineTo(R.x,R.y);ctx.lineTo(B.x,B.y);ctx.lineTo(L.x,L.y);ctx.closePath();
  ctx.fillStyle=topCol;ctx.fill();ctx.stroke();
  return {T,R,B,L};
}

function isoTerrazzoTop(cx,cy,hw,hd,base='#F4EDE0',chipFilter=null){
  const T={x:cx,y:cy-hd},R={x:cx+hw,y:cy},B={x:cx,y:cy+hd},L={x:cx-hw,y:cy};
  ctx.save();ctx.beginPath();ctx.moveTo(T.x,T.y);ctx.lineTo(R.x,R.y);ctx.lineTo(B.x,B.y);ctx.lineTo(L.x,L.y);ctx.closePath();ctx.clip();
  ctx.fillStyle=base;ctx.fillRect(cx-hw,cy-hd,hw*2,hd*2);
  for(const [u,v,sz,col,ang] of SEEDS){
    const x=cx+(u-v)*hw,y=cy+(u+v-1)*hd;
    ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(1,0.52);ctx.fillStyle=chipFilter?chipFilter(col):col;
    ctx.beginPath();ctx.moveTo(-sz,-sz*0.4);ctx.lineTo(sz*0.7,-sz*0.6);ctx.lineTo(sz,sz*0.5);ctx.lineTo(-sz*0.5,sz*0.7);ctx.closePath();ctx.fill();ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(T.x,T.y);ctx.lineTo(R.x,R.y);ctx.lineTo(B.x,B.y);ctx.lineTo(L.x,L.y);ctx.closePath();ctx.stroke();
}

function isoMeshTop(cx,cy,hw,hd){
  const T={x:cx,y:cy-hd},R={x:cx+hw,y:cy},B={x:cx,y:cy+hd},L={x:cx-hw,y:cy};
  ctx.save();ctx.beginPath();ctx.moveTo(T.x,T.y);ctx.lineTo(R.x,R.y);ctx.lineTo(B.x,B.y);ctx.lineTo(L.x,L.y);ctx.closePath();ctx.clip();
  ctx.fillStyle='rgba(71,85,105,0.22)';ctx.fillRect(cx-hw,cy-hd,hw*2,hd*2);
  ctx.strokeStyle='#334155';ctx.lineWidth=2;
  for(let k=1;k<8;k++){
    const f=k/8;
    ctx.beginPath();ctx.moveTo(lerp(T.x,L.x,f),lerp(T.y,L.y,f));ctx.lineTo(lerp(R.x,B.x,f),lerp(R.y,B.y,f));ctx.stroke();
    ctx.beginPath();ctx.moveTo(lerp(T.x,R.x,f),lerp(T.y,R.y,f));ctx.lineTo(lerp(L.x,B.x,f),lerp(L.y,B.y,f));ctx.stroke();
  }
  ctx.restore();
}

function leader(x1,y1,x2,y2,num,col){
  ctx.save();
  ctx.strokeStyle='#FFFFFF';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.strokeStyle=col;ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.fillStyle='#FFFFFF';ctx.strokeStyle=col;ctx.lineWidth=2.8;ctx.beginPath();ctx.arc(x1,y1,6,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(num){
    ctx.fillStyle=col;ctx.beginPath();ctx.arc(x2,y2,20,0,Math.PI*2);ctx.fill();
    ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText(num,x2,y2+8);
  }
  ctx.restore();
}

function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(15,23,42,0.038)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?BLUE:TERRA);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · TERRAZZO NỨT & Ố', RED],
    mistake:['✗ ĐỔ LIỀN KHÔNG NẸP · KHÔNG SEALER', RED],
    step1:['BƯỚC 1: NẸP CHIA Ô 1,2–1,5 M', TERRA],
    step2:['BƯỚC 2: PHỦ SEALER CHỐNG Ố', BLUE],
    compare:['BƯỚC 3: BỀN HÀNG CHỤC NĂM', GREEN],
    cta:['DESIGN HUB · TERRAZZO BOM', NAVY]
  };
  const titles={
    hook:['SÀN TERRAZZO ĐẮT TIỀN','VẪN NỨT & Ố VÀNG SỚM?'],
    mistake:['ĐỔ LIỀN QUÁ RỘNG','THIẾU NẸP & LỚP CHỐNG THẤM'],
    step1:['NẸP CHIA Ô 1,2–1,5 M','CẤU TẠO 5 LỚP CHUẨN KỸ THUẬT'],
    step2:['PHỦ SEALER CHỐNG Ố','CÀ PHÊ, TRÀ, DẦU LĂN TRƯỢT'],
    compare:['BỀN MÀU HÀNG CHỤC NĂM','DỄ LAU & TÁI ĐÁNH BÓNG'],
    cta:['TERRAZZO HAY GẠCH GIẢ ĐÁ','BẠN CHỌN LOẠI NÀO?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,58,540,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,83,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,91);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · TERRAZZO V4',1016,90);ctx.restore();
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
  const e=ease(lt/1.0);
  /* Top editorial dark-navy header strip (Ref 4) */
  ctx.save();rr(64,290,952,705,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  rr(88,312,904,76,16);ctx.fillStyle=NAVY;ctx.fill();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';
  ctx.fillText(isMistake?'CẢNH BÁO: SÀN KHÔNG NẸP & KHÔNG SEALER':'HIỆN TRƯỜNG LỖI TERRAZZO PHỔ BIẾN',540,360);

  /* Isometric cracked Terrazzo slab */
  const cx=540,cy=595,hw=350,hd=162;
  isoBox(cx,cy+22,hw,hd,36,'#94A3B8','#64748B','#475569');
  isoBox(cx,cy,hw,hd,24,'#F4EDE0','#CBD5E1','#94A3B8');
  isoTerrazzoTop(cx,cy,hw,hd,'#F4EDE0');
  /* Yellow/amber coffee stain spreading on top iso face */
  const sr=lerp(30,86,isMistake?1:e);
  ctx.save();ctx.translate(cx-125,cy+15);ctx.scale(1,0.52);
  ctx.fillStyle='rgba(217,119,6,0.48)';ctx.beginPath();ctx.arc(0,0,sr,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(146,64,14,0.36)';ctx.beginPath();ctx.arc(14,8,sr*0.56,0,Math.PI*2);ctx.fill();ctx.restore();
  /* Jagged transverse fracture across top face */
  const fpts=[[cx-45,cy-135],[cx-10,cy-68],[cx-38,cy-6],[cx+25,cy+52],[cx+4,cy+118],[cx+34,cy+152]];
  const maxS=isMistake?fpts.length-1:Math.max(1,Math.floor(e*(fpts.length-1)));
  ctx.save();ctx.strokeStyle='#0F172A';ctx.lineWidth=8;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(fpts[0][0],fpts[0][1]);for(let i=1;i<=maxS;i++)ctx.lineTo(fpts[i][0],fpts[i][1]);ctx.stroke();
  ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(fpts[0][0],fpts[0][1]);for(let i=1;i<=maxS;i++)ctx.lineTo(fpts[i][0],fpts[i][1]);ctx.stroke();ctx.restore();
  /* Pulsing X marker */
  const p=1+0.08*Math.sin(t*8);
  ctx.save();ctx.translate(cx+6,cy+10);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-12,-12);ctx.lineTo(12,12);ctx.moveTo(12,-12);ctx.lineTo(-12,12);ctx.stroke();ctx.restore();

  /* Bottom warning pills inside top card */
  rr(102,835,422,122,16);ctx.fillStyle='#FEF3C7';ctx.fill();ctx.strokeStyle=BRASS;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BRASS;ctx.textAlign='center';ctx.fillText('⚠ Ố VÀNG THẤM NGƯỢC',313,884);
  ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Chưa phủ sealer chống dầu, trà',313,922);

  rr(556,835,422,122,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('✗ NỨT NGANG DO CO NGÓT',767,884);
  ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Đổ liền quá rộng thiếu nẹp chia ô',767,922);
  ctx.restore();

  /* Bottom card: 3 Types of Terrazzo quick inset (Ref 1!) */
  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 HỆ TERRAZZO PHỔ BIẾN',540,1110);
  const vars=[
    ['TRUYỀN THỐNG','Xi măng · Lưới · Nẹp','#F4EDE0',TERRA],
    ['POLYACRYLATE','Xi măng + Latex mỏng','#FEF3C7',BRASS],
    ['EPOXY','Đổ mỏng · Bền hóa chất','#E0F2FE',BLUE]
  ];
  vars.forEach(([nm,desc,col,ac],i)=>{
    const vx=225+i*315;
    isoBox(vx,1280,108,52,20,'#94A3B8','#64748B','#475569');
    isoBox(vx,1252,108,52,16,col,'#CBD5E1','#94A3B8');
    isoTerrazzoTop(vx,1252,108,52,col);
    rr(vx-136,1360,272,220,16);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=ac;ctx.lineWidth=3;ctx.stroke();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=ac;ctx.textAlign='center';ctx.fillText(nm,vx,1425);
    ctx.font='700 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(desc,vx,1475);
    ctx.font='800 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText(i===0?'Cần nẹp 1,2–1,5 m':(i===1?'Nẹp chia ô linh hoạt':'Kháng ố cao nhất'),vx,1535);
  });
  ctx.restore();
}

function drawStep1(lt,t){
  const e=ease(lt/0.9);
  const gap=lerp(18,52,e);
  ctx.save();rr(64,290,952,710,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TERRA;ctx.lineWidth=4;ctx.stroke();
  /* Header tag */
  rr(88,312,904,64,14);ctx.fillStyle=NAVY;ctx.fill();
  ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('MẶT CẮT PHỐI CẢNH 5 LỚP TERRAZZO CHUẨN',540,353);

  /* Exploded ISOMETRIC 5-layer cutaway (Ref 1 + Ref 3 + Ref 4!) */
  const cx=350,baseY=820,hw=210,hd=96;
  /* 1. Compacted sub-base / soil */
  isoBox(cx,baseY,hw,hd,34,'#78350F','#573317','#451A03');
  /* 2. Concrete / aggregate base */
  isoBox(cx,baseY-gap*1.1,hw,hd,30,'#94A3B8','#64748B','#475569');
  /* 3. Geotextile membrane + steel mesh */
  isoBox(cx,baseY-gap*2.1,hw,hd,12,'#334155','#1E293B','#0F172A');
  isoMeshTop(cx,baseY-gap*2.1,hw,hd);
  /* 4. Mortar/sand bedding + brass divider strip */
  isoBox(cx,baseY-gap*3.0,hw,hd,22,'#E7D3A7','#C9B17E','#A89060');
  /* 5. Top polished Terrazzo + snapping brass divider */
  isoBox(cx,baseY-gap*4.0,hw,hd,20,'#F4EDE0','#CBD5E1','#94A3B8');
  isoTerrazzoTop(cx,baseY-gap*4.0,hw,hd,'#F4EDE0');
  /* Brass/aluminum divider strip snapping across the top slab */
  ctx.save();ctx.strokeStyle=GOLD;ctx.lineWidth=7;
  ctx.beginPath();ctx.moveTo(cx-hw*0.5,baseY-gap*4.0-hd*0.5);ctx.lineTo(cx+hw*0.5,baseY-gap*4.0+hd*0.5);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx+hw*0.5,baseY-gap*4.0-hd*0.5);ctx.lineTo(cx-hw*0.5,baseY-gap*4.0+hd*0.5);ctx.stroke();ctx.restore();
  /* Stress-relief opposing arrows */
  arrow(cx-80,baseY-gap*4.0-4,cx-132,baseY-gap*4.0-4,TEAL,4,10);
  arrow(cx+80,baseY-gap*4.0-4,cx+132,baseY-gap*4.0-4,TEAL,4,10);

  /* Numbered 5->1 leader lines on right (Ref 3 exact clean style!) */
  const callouts=[
    ['5','Lớp Terrazzo 12–15 mm','Đá mài + Sealer chống ố',475,baseY-gap*4.0],
    ['4','Nẹp đồng / nhôm chia ô','Khe 1,2–1,5 m giảm co ngót',575,baseY-gap*3.0],
    ['3','Lưới thép + màng đệm','Chống nứt lan, chống dịch',675,baseY-gap*2.1],
    ['2','Đá dăm / vữa tạo phẳng','100–150 mm ổn định nền',775,baseY-gap*1.1],
    ['1','Nền bê tông đầm chặt','Chịu lực & không lún sụt',875,baseY]
  ];
  callouts.forEach(([num,h,d,ly,targetY])=>{
    leader(cx+hw*0.72,targetY,615,ly,num,TERRA);
    ctx.textAlign='left';ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText(h,650,ly-2);
    ctx.font='700 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,650,ly+24);
  });
  ctx.restore();

  /* Bottom BOM & Ruler Summary Card (Ref 4) */
  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TERRA;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · NẸP CHIA Ô 1,2–1,5 M',540,1115);
  const rows=[
    ['Ô chia chuẩn: 1,2 × 1,2 m → 1,5 × 1,5 m','Giải phóng ứng suất nhiệt & co ngót xi măng'],
    ['Nẹp đồng / nhôm / inox dày 3–5 mm','Cố định chắc vào lớp vữa đệm trước khi đổ'],
    ['Ghi chú vật tư +5% đến +10% hao hụt','Tránh thiếu cốt liệu lệch màu giữa các đợt đổ']
  ];
  rows.forEach(([h,d],i)=>{
    const yy=1175+i*155;
    rr(112,yy,856,124,18);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=TERRA;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+52);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+92);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  const e=ease(lt/0.9);
  ctx.save();rr(64,290,952,710,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  rr(88,312,904,64,14);ctx.fillStyle=BLUE;ctx.fill();
  ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('PHỦ 2 LỚP SEALER · HIỆU ỨNG CHỐNG THẤM LÁ SEN',540,353);

  /* Isometric slab with glossy animated sealer sweep */
  const cx=540,cy=610,hw=350,hd=156;
  isoBox(cx,cy+26,hw,hd,36,'#94A3B8','#64748B','#475569');
  isoBox(cx,cy,hw,hd,22,'#F4EDE0','#CBD5E1','#94A3B8');
  isoTerrazzoTop(cx,cy,hw,hd,'#F4EDE0');
  /* Animated translucent blue glossy sealer layer sweeping left->right */
  ctx.save();
  ctx.beginPath();ctx.moveTo(cx,cy-hd);ctx.lineTo(cx+hw,cy);ctx.lineTo(cx,cy+hd);ctx.lineTo(cx-hw,cy);ctx.closePath();ctx.clip();
  ctx.fillStyle='rgba(56,189,248,0.34)';ctx.fillRect(cx-hw,cy-hd,hw*2*e,hd*2);
  ctx.strokeStyle='#FFFFFF';ctx.lineWidth=18;ctx.globalAlpha=0.45;
  const gx=cx-hw+((t*240)%(hw*2));
  ctx.beginPath();ctx.moveTo(gx-60,cy-hd);ctx.lineTo(gx+60,cy+hd);ctx.stroke();ctx.restore();
  /* Brass grid */
  ctx.strokeStyle=GOLD;ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(cx-hw*0.5,cy-hd*0.5);ctx.lineTo(cx+hw*0.5,cy+hd*0.5);ctx.stroke();

  /* Animated beading coffee, tea, oil droplets rolling off */
  const drops=[[cx-165,cy-10,'#78350F','Cà phê'],[cx-10,cy-45,'#CA8A04','Trà'],[cx+150,cy+15,'#0F172A','Dầu ăn']];
  drops.forEach(([bx,by,col,lbl],i)=>{
    const ox=Math.sin(t*2.6+i)*22;
    const oy=Math.abs(Math.sin(t*3.2+i))*10;
    ctx.fillStyle=col;ctx.strokeStyle='#FFFFFF';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(bx+ox,by-oy,21,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.font='900 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(lbl,bx+ox,by-oy-32);
  });

  /* 2 Circular icon badges (Ref 3 exact style!) */
  const c1x=290,c2x=790,cyb=882;
  ctx.fillStyle='#E0F2FE';ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.arc(c1x,cyb,54,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('💧',c1x,cyb+12);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('KHÁNG NƯỚC',c1x,cyb+84);

  ctx.fillStyle='#F0FDF4';ctx.strokeStyle=NAVY;ctx.lineWidth=3;ctx.beginPath();ctx.arc(c2x,cyb,54,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✦',c2x,cyb+12);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('CHỐNG Ố BẨN',c2x,cyb+84);
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Dễ lau sạch bằng khăn ẩm',540,cyb+10);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · PHỦ SEALER BẢO VỆ',540,1115);
  const rows=[
    ['Phủ 2 lớp penetrating sealer','Thẩm thấu kín lỗ rỗng vi mô bề mặt đá & xi măng'],
    ['Tạo giọt lăn trượt tự nhiên','Cà phê, trà, dầu mỡ không thấm vào cốt liệu'],
    ['Tái phủ nhẹ mỗi 1–2 năm','An toàn chống trơn, giữ độ sáng mờ cao cấp']
  ];
  rows.forEach(([h,d],i)=>{
    const yy=1175+i*155;
    rr(112,yy,856,124,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+52);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+92);
  });
  ctx.restore();
}

function drawCompare(){
  ctx.save();rr(64,290,952,710,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  /* Split BEFORE vs AFTER isometric comparison */
  rr(98,332,424,470,20);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ THIẾU NẸP & SEALER',310,388);
  isoBox(310,565,148,68,22,'#E7E5E4','#94A3B8','#64748B');
  isoTerrazzoTop(310,565,148,68,'#E7E5E4');
  ctx.strokeStyle=RED;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(285,505);ctx.lineTo(318,568);ctx.lineTo(295,625);ctx.stroke();
  ctx.fillStyle='rgba(217,119,6,0.45)';ctx.beginPath();ctx.ellipse(255,565,28,16,0,0,Math.PI*2);ctx.fill();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('Nứt · Ố · Xuống cấp',310,730);

  rr(558,332,424,470,20);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('✓ CHUẨN KỸ THUẬT',770,388);
  isoBox(770,565,148,68,22,'#F8FAFC','#94A3B8','#64748B');
  isoTerrazzoTop(770,565,148,68,'#F8FAFC');
  ctx.strokeStyle=GOLD;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(700,532);ctx.lineTo(840,598);ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('Liền · Bóng · Sạch đẹp',770,730);

  rr(98,840,884,120,18);ctx.fillStyle=NAVY;ctx.fill();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FDE047';ctx.fillText('BỀN MÀU 20–30+ NĂM · TÁI ĐÁNH BÓNG NHƯ MỚI',540,911);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('GIÁ TRỊ BỀN VỮNG ĐẠT ĐƯỢC',540,1115);
  const wins=[
    ['Triệt tiêu nứt lan mảng lớn','Ổn định nền + nẹp chia ô 1,2–1,5 m'],
    ['Sạch bóng, kháng vết ố lâu năm','Không cần hóa chất tẩy mạnh mỗi ngày'],
    ['Tối ưu chi phí vòng đời công trình','Chỉ cần đánh bóng lại là mới sau 10+ năm']
  ];
  wins.forEach(([h,d],i)=>{
    const yy=1175+i*155;
    rr(112,yy,856,124,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓  '+h,146,yy+52);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+92);
  });
  ctx.restore();
}

function drawEndCard(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=NAVY;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('BÌNH CHỌN NHANH',540,388);
  rr(108,452,412,272,22);ctx.fillStyle='#FFFBEB';ctx.fill();ctx.strokeStyle=TERRA;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TERRA;ctx.fillText('A · TERRAZZO',314,562);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Liền mạch · cá tính · bền lâu',314,625);

  rr(560,452,412,272,22);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('B · GẠCH GIẢ ĐÁ',766,562);
  ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Thi công nhanh · dễ thay thế',766,625);

  rr(108,772,864,158,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('Terrazzo hay gạch giả đá?',540,840);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bình luận A hoặc B bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=NAVY;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Vật liệu hoàn thiện & cấu tạo sàn chuẩn mực',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/terrazzo-mosaic/',540,1588);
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
  const workDir = path.join(os.tmpdir(), `apc-terrazzo4-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10100 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-terrazzo4-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[terrazzo-mosaic-v4] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[terrazzo-mosaic-v4 ERROR]', e); process.exit(1); });
