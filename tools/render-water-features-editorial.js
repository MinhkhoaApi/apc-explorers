#!/usr/bin/env node
/* APC Design Hub: Landscape Water-Feature Explainer — water-features-v3-vi.mp4 (9:16, vi, 30fps).
   Combines all 4 uploaded reference visuals:
   1) Crisp technical Water Blade cross-section (pump, hose, valve, reservoir, cap stone, cladding).
   2) Side-elevation Cascade Wall Wash diagram (stainless blade, flow controller, catchment basin).
   3) Modern architectural courtyard reflecting pond (stone coping, lily pads, clear water).
   4) Lively koi pond with aeration bubbles, bio-filtration turnover & lush surrounding plants.
   Zero human silhouettes. PRESERVES exact verbatim audio from water-features-v2-vi.mp4 (27.49s, zero drift!).
   Outputs strictly to tools/pilot-sections/water-features-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const SRC_MP4 = path.join(OUT_DIR, 'water-features-v2-vi.mp4');
const SRC_JSON = path.join(OUT_DIR, 'water-features-v2-timeline.json');
const OUT_MP4 = path.join(OUT_DIR, 'water-features-v3-vi.mp4');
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
const BLUE='#0284C7', CYAN='#06B6D4', AQUA='#67E8F9', ALGAE='#65A30D';
const RED='#DC2626', GREEN='#16A34A', TEAL='#0F766E', AMBER='#D97706', ORANGE='#EA580C';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=14){
  const a=Math.atan2(y2-y1,x2-x1);ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();ctx.restore();
}
function drawKoi(cx,cy,dir=1,t=0,col=ORANGE){
  ctx.save();ctx.translate(cx,cy);ctx.scale(dir,1);
  const w=Math.sin(t*7+cx)*4;
  ctx.fillStyle=col;ctx.strokeStyle='#FFF';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.ellipse(0,0,26,10,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(-24,0);ctx.lineTo(-40,-10+w);ctx.lineTo(-40,10+w);ctx.closePath();ctx.fill();
  ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(8,-2,4,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function drawLilyPad(cx,cy,r=22){
  ctx.save();ctx.fillStyle='#4D7C0F';ctx.strokeStyle=INK;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,0.25,Math.PI*2-0.25);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
function drawChrome(bi,prog,bid){
  ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(15,23,42,0.038)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.fillStyle='#CBD5E1';ctx.fillRect(0,0,1080,12);
  ctx.fillStyle=bid==='hook'||bid==='mistake'?RED:(bid==='step2'?BLUE:TEAL);
  ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),12);
  const pills={
    hook:['01 · HỒ NƯỚC XANH RÊU', RED],
    mistake:['✗ NƯỚC TÙ · RÒ THẤM ĐÁY', RED],
    step1:['BƯỚC 1: CHỐNG THẤM & NGÂM 48H', BLUE],
    step2:['BƯỚC 2: LỌC CƠ HỌC & SINH HỌC', TEAL],
    compare:['BƯỚC 3: TRONG VẮT & MÁT 2–3°C', GREEN],
    cta:['DESIGN HUB · MẶT NƯỚC CẢNH QUAN', NAVY]
  };
  const titles={
    hook:['HỒ CẢNH QUAN MỚI XÂY','SAO NHANH XANH RÊU, BỐC MÙI?'],
    mistake:['NƯỚC TÙ KHÔNG TUẦN HOÀN','RÒ THẤM ĐÁY & Ổ MUỖI'],
    step1:['CHỐNG THẤM 2 LỚP CHÉO','NGÂM THỬ NƯỚC ĐỦ 48 GIỜ'],
    step2:['LỌC CƠ HỌC & SINH HỌC','ĐẢO NƯỚC TRỌN HỒ 2–3 GIỜ'],
    compare:['NƯỚC TRONG VẮT QUANH NĂM','MÁT SÂN TỰ NHIÊN 2–3°C'],
    cta:['SÂN TRƯỚC NHÀ BẠN','CÓ MUỐN LÀM HỒ NƯỚC?']
  };
  const [pt,pc]=pills[bid];
  ctx.save();rr(64,58,540,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=pc;ctx.lineWidth=3.5;ctx.stroke();
  ctx.fillStyle=pc;ctx.beginPath();ctx.arc(98,83,9,0,Math.PI*2);ctx.fill();
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=pc;ctx.textAlign='left';ctx.fillText(pt,120,91);
  ctx.textAlign='right';ctx.font='800 20px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.fillText('APC · WATER FEATURE',1016,90);ctx.restore();
  const [l1,l2]=titles[bid];
  ctx.save();ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';ctx.fillStyle=NAVY;ctx.fillText(l1,540,182);ctx.fillStyle=pc;ctx.fillText(l2,540,244);ctx.restore();
}
function drawCaption(t){
  let cap='';for(const b of timeline)for(const s of b.subtitles)if(t>=s.start&&t<=s.end)cap=s.caption;
  if(!cap)return;
  ctx.save();rr(84,1738,912,86,43);ctx.fillStyle='rgba(13,43,62,0.94)';ctx.fill();
  ctx.font='900 33px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.fillText(cap,540,1792);ctx.restore();
}

function drawHookMistake(t,isMistake){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  /* Stone coping & murky green algae pond cutaway */
  ctx.fillStyle='#94A3B8';ctx.fillRect(120,475,840,285);ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(120,475,840,285);
  /* Murky green stagnant water */
  ctx.fillStyle='rgba(101,163,13,0.78)';ctx.fillRect(156,505,768,215);
  /* Algae blobs floating */
  for(let i=0;i<6;i++){
    const ax=220+i*125+Math.sin(t*1.5+i)*12;
    ctx.fillStyle='#4D7C0F';ctx.beginPath();ctx.ellipse(ax,526,44,14,0,0,Math.PI*2);ctx.fill();
  }
  /* Cracked leaking base with downward red seepage arrows */
  ctx.strokeStyle=RED;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(460,720);ctx.lineTo(480,750);ctx.lineTo(468,780);ctx.stroke();
  for(let i=0;i<3;i++)arrow(340+i*200,762,340+i*200,835,RED,6,14);
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.textAlign='center';ctx.fillText('✗ RÒ THẤM NƯỚC XUỐNG NỀN ĐẤT',540,868);
  /* Odor / stagnation wavy lines above pond */
  for(let i=0;i<3;i++){
    const wx=300+i*240,wy=455-((t*32+i*18)%38);
    ctx.strokeStyle=ALGAE;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(wx,wy);ctx.quadraticCurveTo(wx-14,wy-16,wx,wy-32);ctx.stroke();
  }
  /* Pulsing X badge */
  const p=1+0.07*Math.sin(t*8);
  ctx.save();ctx.translate(540,612);ctx.scale(p,p);
  ctx.fillStyle=RED;ctx.beginPath();ctx.arc(0,0,42,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#FFF';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-15,-15);ctx.lineTo(15,15);ctx.moveTo(15,-15);ctx.lineTo(-15,15);ctx.stroke();ctx.restore();
  rr(102,892,876,78,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;
  ctx.fillText(isMistake?'NƯỚC TÙ KHÔNG BƠM LỌC → RÊU XANH, MÙI HÔI, SINH MUỖI!':'THIẾU CHỐNG THẤM & LỌC TUẦN HOÀN → HỎNG CHỈ SAU 2 TUẦN',540,939);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 LỖI PHỔ BIẾN KHI LÀM HỒ NƯỚC',540,1112);
  const rows=[
    ['1. Đổ bê tông xong ốp đá ngay','Bỏ qua chống thấm & ngâm thử 48 giờ → rò đáy',RED],
    ['2. Không có lọc cơ học & sinh học','Cặn lá cây & phân cá biến hồ thành nước xanh',AMBER],
    ['3. Nước đứng yên không tuần hoàn','Dễ đóng váng, bốc mùi hôi và phát sinh muỗi',RED]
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
  const hrs=Math.round(lerp(0,48,e));
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=4;ctx.stroke();
  /* Pond concrete shell + double blue cross-coat waterproofing layers */
  ctx.fillStyle='#64748B';ctx.fillRect(140,420,800,320);ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(140,420,800,320);
  /* Layer 1 & 2 waterproofing bright blue lining */
  ctx.fillStyle='#0284C7';ctx.fillRect(168,420,744,292);
  ctx.fillStyle='#38BDF8';ctx.fillRect(184,420,712,276);
  /* Clear leak-test water rising inside */
  const wh=lerp(90,235,e);
  ctx.fillStyle='rgba(224,242,254,0.92)';ctx.fillRect(198,696-wh,684,wh);
  ctx.strokeStyle=CYAN;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(198,696-wh);ctx.lineTo(882,696-wh);ctx.stroke();
  /* Labels inside */
  ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';
  ctx.fillText('LỚP 1 + LỚP 2 CHỐNG THẤM QUÉT CHÉO VUÔNG GÓC',540,382);
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;
  ctx.fillText('✓ MỰC NƯỚC ỔN ĐỊNH — KHÔNG TỤT',540,610);
  /* 48-hour leak-test gauge */
  ctx.textAlign='left';ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('THỜI GIAN NGÂM THỬ THẤM',106,818);
  ctx.textAlign='right';ctx.fillStyle=BLUE;ctx.fillText(hrs+' / 48 GIỜ',974,818);
  rr(106,842,868,54,27);ctx.fillStyle='#E2E8F0';ctx.fill();
  rr(106,842,868*(hrs/48),54,27);ctx.fillStyle=hrs>=48?GREEN:BLUE;ctx.fill();
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText(hrs>=48?'ĐẠT CHUẨN 48H — MỚI ỐP ĐÁ!':'ĐANG THEO DÕI RÒ RỈ...',106+434*(hrs/48),877);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.textAlign='center';ctx.fillText('BƯỚC 1 · CHỐNG THẤM & NGÂM 48H',540,1118);
  const pts=[
    ['Bo góc chân tường & cổ ống','Xử lý kỹ các điểm giao bê tông – ống xuyên thành'],
    ['Quét 2 lớp chống thấm chéo góc','Độ đàn hồi cao, chịu áp lực nước liên tục'],
    ['Ngâm thử 48 giờ trước khi ốp đá','Xác nhận kín nước tuyệt đối mới hoàn thiện mặt']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0F9FF';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawStep2(lt,t){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  /* Technical WATER BLADE + CASCADE WALL WASH cross-section (Ref 1 + Ref 2 exact!) */
  /* Feature stone wall on RIGHT */
  ctx.fillStyle='#475569';ctx.fillRect(670,355,140,420);ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.strokeRect(670,355,140,420);
  ctx.fillStyle='#334155';ctx.fillRect(646,338,188,24);ctx.strokeRect(646,338,188,24); /* Cap stone */
  /* Stainless Water Blade spout */
  ctx.fillStyle='#CBD5E1';ctx.fillRect(606,392,70,18);ctx.strokeRect(606,392,70,18);
  /* Animated water sheet cascading into basin */
  const shg=ctx.createLinearGradient(0,410,0,660);
  shg.addColorStop(0,'rgba(103,232,249,0.92)');shg.addColorStop(1,'rgba(2,132,199,0.68)');
  ctx.fillStyle=shg;ctx.fillRect(584,410,24,250);
  /* Pond reservoir + filter chambers (Mechanical + Biological) */
  ctx.fillStyle='#0284C7';ctx.fillRect(140,635,530,140);ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(140,635,530,140);
  ctx.fillStyle='#38BDF8';ctx.fillRect(144,640,340,130); /* Main clear pond */
  /* Mechanical & Bio filter boxes */
  ctx.fillStyle='#0F766E';ctx.fillRect(488,650,82,115);ctx.strokeRect(488,650,82,115);
  ctx.fillStyle='#15803D';ctx.fillRect(576,650,84,115);ctx.strokeRect(576,650,84,115);
  /* Submersible pump + 1" pipe loop + in-line valve (Ref 1!) */
  ctx.strokeStyle='#0F172A';ctx.lineWidth=14;ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(618,740);ctx.lineTo(860,740);ctx.lineTo(860,400);ctx.lineTo(810,400);ctx.stroke();
  /* Animated blue flow dashes inside pipe */
  ctx.strokeStyle='#38BDF8';ctx.lineWidth=6;ctx.setLineDash([14,14]);ctx.lineDashOffset=-(t*80);
  ctx.beginPath();ctx.moveTo(618,740);ctx.lineTo(860,740);ctx.lineTo(860,400);ctx.lineTo(810,400);ctx.stroke();ctx.setLineDash([]);
  /* Valve wheel */
  ctx.fillStyle=GREEN;ctx.fillRect(844,545,32,26);ctx.strokeStyle=INK;ctx.lineWidth=2.5;ctx.strokeRect(844,545,32,26);
  /* Labels with zero overlap */
  ctx.font='900 19px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='left';
  ctx.fillText('Miệng thác inox',438,404);
  ctx.fillText('Van chỉnh lưu lượng',822,528);
  ctx.fillText('Bơm tuần hoàn',822,782);
  ctx.textAlign='center';ctx.fillStyle='#FFFFFF';ctx.font='800 16px "Segoe UI",Arial,sans-serif';
  ctx.fillText('LỌC',529,704);ctx.fillText('CƠ HỌC',529,724);
  ctx.fillText('LỌC',618,704);ctx.fillText('VI SINH',618,724);
  /* Turnover badge */
  rr(140,835,800,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('ĐẢO TOÀN BỘ THỂ TÍCH HỒ MỖI 2–3 GIỜ',540,888);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Nước chảy liên tục qua thác & ngăn lọc → luôn giàu oxy, không muỗi.',540,928);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.textAlign='center';ctx.fillText('BƯỚC 2 · HỆ LỌC TUẦN HOÀN',540,1118);
  const pts=[
    ['Ngăn lọc cơ học (chổi / bông)','Giữ lại lá cây, bụi bẩn và cặn thô'],
    ['Ngăn vi sinh & bơm chìm','Phân hủy chất hữu cơ, giữ nước trong tự nhiên'],
    ['Van điều chỉnh lưu lượng thác','Cân đối độ êm của tiếng nước chảy mỗi ngày']
  ];
  pts.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawCompare(t){
  ctx.save();rr(64,295,952,700,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=4;ctx.stroke();
  /* Crystal-clear koi & courtyard reflecting pond (Ref 3 + Ref 4!) */
  rr(102,338,876,415,22);ctx.fillStyle='#0E7490';ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.stroke();
  /* Subtle clear-water ripples & aeration bubbles */
  ctx.strokeStyle='rgba(255,255,255,0.28)';ctx.lineWidth=3;
  for(let i=0;i<3;i++){const br=18+((t*38+i*22)%54);ctx.beginPath();ctx.arc(260,545,br,0,Math.PI*2);ctx.stroke();}
  /* Floating lily pads */
  drawLilyPad(760,445,28);drawLilyPad(815,478,24);drawLilyPad(795,525,20);
  ctx.fillStyle='#F9A8D4';ctx.beginPath();ctx.arc(766,440,8,0,Math.PI*2);ctx.fill();
  /* Swimming healthy Koi */
  drawKoi(360+Math.sin(t*1.2)*70,515,1,t,'#EA580C');
  drawKoi(580-Math.sin(t*0.9)*60,625,-1,t+1,'#F97316');
  drawKoi(420+Math.cos(t*1.1)*45,675,1,t+2,'#EF4444');
  /* Badges floating cleanly */
  rr(136,368,268,46,23);ctx.fillStyle=GREEN;ctx.fill();
  ctx.font='900 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('✓ NƯỚC TRONG VẮT',270,398);

  /* Before vs After cooling strip */
  rr(102,792,422,160,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle=RED;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=RED;ctx.fillText('✗ TRƯỚC: NƯỚC TÙ',313,852);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Xanh rêu · Rò thấm · Muỗi',313,898);

  rr(556,792,422,160,16);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓ SAU: MÁT 2–3°C',767,852);
  ctx.font='700 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Trong vắt · Thư giãn · Không muỗi',767,898);
  ctx.restore();

  ctx.save();rr(64,1040,952,640,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.textAlign='center';ctx.fillText('LỢI ÍCH ĐẠT ĐƯỢC',540,1118);
  const wins=[
    ['Mát tự nhiên khoảng sân 2–3°C','Hơi nước bay lên làm dịu gió lùa vào phòng'],
    ['Nước trong suốt, nuôi cá khỏe','Hệ lọc vi sinh cân bằng quanh năm'],
    ['Vận hành êm, ít tốn công dọn','Chỉ cần súc rửa ngăn lọc định kỳ mỗi tháng']
  ];
  wins.forEach(([h,d],i)=>{
    const yy=1178+i*150;
    rr(112,yy,856,120,18);ctx.fillStyle='#F0FDF4';ctx.fill();ctx.strokeStyle=GREEN;ctx.lineWidth=2.5;ctx.stroke();
    ctx.textAlign='left';ctx.font='900 27px "Segoe UI",Arial,sans-serif';ctx.fillStyle=GREEN;ctx.fillText('✓  '+h,146,yy+50);
    ctx.font='700 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(d,146,yy+90);
  });
  ctx.restore();
}

function drawEndCard(t){
  ctx.save();rr(64,295,952,690,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=4;ctx.stroke();
  ctx.font='900 36px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.textAlign='center';ctx.fillText('3 NGUYÊN TẮC HỒ NƯỚC ĐẸP',540,390);
  const chips=[
    ['48H','Ngâm thử chống thấm',BLUE],
    ['2–3H','Đảo lọc trọn hồ',TEAL],
    ['−2–3°C','Mát sân tự nhiên',GREEN]
  ];
  chips.forEach(([v,lbl,col],i)=>{
    const cx=108+i*296;
    rr(cx,460,268,260,22);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=4;ctx.stroke();
    ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle=col;ctx.textAlign='center';ctx.fillText(v,cx+134,580);
    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText(lbl,cx+134,640);
  });
  rr(108,770,864,160,20);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle=BLUE;ctx.lineWidth=3.5;ctx.stroke();
  ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle=NAVY;ctx.fillText('Sân trước nhà bạn có muốn làm hồ nước không?',540,842);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=BLUE;ctx.fillText('Bình luận “CÓ” hoặc “KHÔNG” bên dưới 👇',540,892);
  ctx.restore();

  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,1050,952,630,24);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=5;ctx.stroke();
  rr(125,1120,104,104,20);ctx.fillStyle='#C8191E';ctx.fill();ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',177,1186);
  ctx.textAlign='left';ctx.fillStyle=NAVY;ctx.font='900 50px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',258,1169);
  ctx.font='800 26px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',258,1213);
  ctx.textAlign='center';ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle=SLATE;ctx.fillText('Cảnh quan mặt nước & vi khí hậu sân vườn',540,1305);
  ctx.save();ctx.translate(540,1418);ctx.scale(p,p);rr(-310,-52,620,104,52);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(125,1530,830,98,18);ctx.fillStyle='#F0FDFA';ctx.fill();ctx.strokeStyle=TEAL;ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle=TEAL;ctx.fillText('hub.apcproject.com/water-features/',540,1588);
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
  else if(b.id==='compare')drawCompare(t);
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
  const workDir = path.join(os.tmpdir(), `apc-water3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const audioCopy = path.join(workDir, 'orig_audio.m4a');
  const stagePath = path.join(workDir, 'stage.html');
  const dbgPort = 10160 + (process.pid % 12);
  const userDataDir = path.join(os.tmpdir(), `apc-water3-chrome-${process.pid}-${Date.now()}`);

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
    console.log(`[water-features-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(2)}s verbatim audio, 30fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[water-features-v3 ERROR]', e); process.exit(1); });
