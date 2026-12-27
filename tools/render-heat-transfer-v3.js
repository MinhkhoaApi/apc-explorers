#!/usr/bin/env node
/* APC Design Hub: heat-transfer v3 (9:16, vi, 30fps) — Dual-Reference Synthesis!
   Combines BOTH user reference images:
   1) Split-house Winter (left: rain cloud, warm yellow, Heater, 97% inward reflection, e=0.03)
      vs Summer (right: bright sun, cool blue, Air Conditioner, 97% outward reflection on ROOF + WALL, e=0.03)
      with emerald-green reflective foil lining BOTH roof AND brick walls + bold navy center divider.
   2) Ventilated eaves-to-ridge air cavity pushing hot air upward out the ridge cap.
   Continuous 30fps animations on light architectural paper (#F8FAFC), zero human silhouettes.
   Outputs strictly to tools/pilot-sections/heat-transfer-v3-vi.mp4. */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'pilot-sections');
const OUT_MP4 = path.join(OUT_DIR, 'heat-transfer-v3-vi.mp4');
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
    chapter: '01 · Nóng mái & tường',
    lines: [
      { voice: 'Không có lớp phản xạ nhiệt, bức xạ mặt trời xuyên thẳng qua cả mái và tường gạch khiến điều hòa chạy liên tục!', caption: 'Nóng xuyên cả mái & tường' }
    ]
  },
  {
    id: 'step1',
    chapter: '02 · Bọc phản xạ 97%',
    lines: [
      { voice: 'Bước một, bọc màng phản xạ bức xạ có độ phát xạ thấp không phẩy không ba lên cả mái lẫn mặt trong tường gạch để dội ngược chín mươi bảy phần trăm nhiệt.', caption: 'Phản xạ 97% · e = 0,03' }
    ]
  },
  {
    id: 'dual',
    chapter: '03 · Tương phản 2 mùa',
    lines: [
      { voice: 'Nhìn sự tương phản hai mùa: mùa đông mưa lạnh, nhiệt máy sưởi giữ kín bên trong. Mùa hè nắng gắt, cả mái và tường đều phản xạ nhiệt ra ngoài, điều hòa nhẹ tải rõ rệt!', caption: 'Đông giữ ấm · Hè phản xạ' }
    ]
  },
  {
    id: 'vent',
    chapter: '04 · Khe gió thoát nóc',
    lines: [
      { voice: 'Kết hợp khe gió đối lưu từ diềm mái lên nóc giúp đẩy luồng khí nóng còn sót thoát thẳng lên trên, hạ thêm sáu đến mười độ C.', caption: 'Thoát khí nóng lên nóc' }
    ]
  },
  {
    id: 'compare',
    chapter: '05 · Hiệu quả thực tế',
    lines: [
      { voice: 'So sánh Trước và Sau: nhiệt độ đỉnh giảm mạnh, tiết kiệm tới ba mươi lăm phần trăm điện điều hòa và máy sưởi quanh năm.', caption: 'Giảm 35% điện năng' }
    ]
  },
  {
    id: 'cta',
    chapter: '06 · Follow Design Hub',
    lines: [
      { voice: 'Follow ngay Design Hub để nhận diện sớm rủi ro nhiệt và tối ưu không gian sống của bạn!', caption: 'Follow Design Hub 🔔' }
    ]
  }
];

function buildHtml(timeline) {
  const safe = JSON.stringify({ timeline }).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#F8FAFC;overflow:hidden}</style></head><body><canvas id="c" width="1080" height="1920"></canvas><script>
const { timeline } = ${safe};
const c = document.getElementById('c'), ctx = c.getContext('2d');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
const lerp=(a,b,t)=>a+(b-a)*clamp(t);

const HEADLINES = {
  hook: ['KHÔNG CÓ LỚP PHẢN XẠ', 'NHIỆT XUYÊN MÁI & TƯỜNG'],
  step1: ['PHẢN XẠ BỨC XẠ 97%', 'PHÁT XẠ THẤP e = 0,03'],
  dual: ['ĐÔNG GIỮ ẤM TRONG NHÀ', 'HÈ PHẢN XẠ RA NGOÀI'],
  vent: ['CỘNG THÊM KHE GIÓ MÁI', 'HẠ THÊM 6–10°C MÙA HÈ'],
  compare: ['SO SÁNH TRƯỚC – SAU', 'TIẾT KIỆM 35% ĐIỆN NĂNG'],
  cta: ['FOLLOW DESIGN HUB', 'TỐI ƯU KHÔNG GIAN SỐNG']
};

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function arrow(x1,y1,x2,y2,col,w=6,hl=20){
  const a=Math.atan2(y2-y1,x2-x1);
  ctx.save();ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-hl*Math.cos(a-0.46),y2-hl*Math.sin(a-0.46));ctx.lineTo(x2-hl*Math.cos(a+0.46),y2-hl*Math.sin(a+0.46));ctx.closePath();ctx.fill();
  ctx.restore();
}
function reflectArrow(xIn,yIn,xHit,yHit,xOut,yOut,t,phaseOff,col1='#DC2626',col2='#F59E0B',w=7){
  /* Incoming arrow + reflected arrow with traveling glowing pulse! */
  arrow(xIn,yIn,xHit,yHit,col1,w,18);
  arrow(xHit,yHit,xOut,yOut,col2,w,18);
  const p=(t*0.95+phaseOff)%1;
  if(p<0.5){
    const u=p/0.5;
    ctx.fillStyle='#FEF08A';ctx.beginPath();ctx.arc(lerp(xIn,xHit,u),lerp(yIn,yHit,u),6.5,0,Math.PI*2);ctx.fill();
  }else{
    const u=(p-0.5)/0.5;
    ctx.fillStyle='#FDE047';ctx.beginPath();ctx.arc(lerp(xHit,xOut,u),lerp(yHit,yOut,u),6.5,0,Math.PI*2);ctx.fill();
  }
}
function drawSun(cx,cy,r,t){
  ctx.save();ctx.translate(cx,cy);
  const g=ctx.createRadialGradient(0,0,r*0.2,0,0,r*2.2);
  g.addColorStop(0,'rgba(250,204,21,0.72)');g.addColorStop(0.5,'rgba(251,146,60,0.2)');g.addColorStop(1,'rgba(251,146,60,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*2.2,0,Math.PI*2);ctx.fill();
  ctx.rotate(t*0.32);
  ctx.fillStyle='#F59E0B';
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10;
    ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(r-4,-8);ctx.lineTo(r+24,0);ctx.lineTo(r-4,8);ctx.closePath();ctx.fill();ctx.restore();
  }
  const core=ctx.createRadialGradient(-r*0.2,-r*0.2,r*0.1,0,0,r);
  core.addColorStop(0,'#FEF9C3');core.addColorStop(0.65,'#FACC15');core.addColorStop(1,'#F59E0B');
  ctx.fillStyle=core;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function drawRainCloud(cx,cy,t){
  ctx.save();
  /* Falling animated rain drops */
  ctx.fillStyle='#94A3B8';
  for(let i=0;i<22;i++){
    const rx=cx-115+(i*23)%220;
    const ry=cy+38+((t*140+i*47)%215);
    if(ry<1015){
      ctx.beginPath();ctx.ellipse(rx,ry,4.5,8,0.25,0,Math.PI*2);ctx.fill();
    }
  }
  /* Soft cloud silhouette */
  ctx.fillStyle='#E2E8F0';ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;
  ctx.beginPath();
  ctx.arc(cx-68,cy+6,42,0,Math.PI*2);
  ctx.arc(cx-12,cy-22,52,0,Math.PI*2);
  ctx.arc(cx+52,cy-4,44,0,Math.PI*2);
  ctx.arc(cx+96,cy+14,32,0,Math.PI*2);
  ctx.fill();ctx.stroke();
  ctx.fillStyle='#F1F5F9';
  ctx.beginPath();ctx.ellipse(cx+10,cy+14,108,26,0,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function drawBrickWall(x,y,w,h){
  ctx.save();ctx.fillStyle='#C27849';ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='#FDE68A';ctx.lineWidth=2;
  for(let yy=y;yy<y+h;yy+=18){ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke();}
  ctx.restore();
}
function drawUnitBox(x,y,w,h,label,isHeat,t){
  ctx.save();rr(x,y,w,h,8);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#475569';ctx.lineWidth=3;ctx.stroke();
  ctx.strokeStyle='#94A3B8';ctx.lineWidth=1.8;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x+12,y+18+i*10);ctx.lineTo(x+w-12,y+18+i*10);ctx.stroke();}
  /* Subtle air/heat wave above unit */
  for(let i=0;i<3;i++){
    const wx=x+30+i*42, off=(t*32)%22;
    ctx.strokeStyle=isHeat?'rgba(234,88,12,0.55)':'rgba(2,132,199,0.55)';
    ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(wx,y-6-off*0.5);ctx.lineTo(wx,y-22-off*0.5);ctx.stroke();
  }
  ctx.font='900 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.textAlign='center';
  ctx.fillText(label,x+w/2,y-42);
  ctx.restore();
}

function bg(){
  ctx.fillStyle='#F8FAFC';ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle='rgba(4,105,168,0.06)';ctx.lineWidth=1;
  for(let x=0;x<1080;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1920);ctx.stroke();}
  for(let y=0;y<1920;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1080,y);ctx.stroke();}
  ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.strokeRect(24,24,1032,1872);
  ctx.font='700 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#64748B';ctx.textAlign='left';
  ctx.fillText('VẬT LÝ KIẾN TRÚC · PHẢN XẠ & PHÁT XẠ · APC DESIGN HUB',44,1548);
  ctx.textAlign='right';ctx.fillText('QCVN 09:2017',1036,1548);
}
function header(bi,prog,bid){
  ctx.fillStyle='#E2E8F0';ctx.fillRect(0,0,1080,10);
  ctx.fillStyle=bid==='hook'?'#DC2626':'#0469A8';ctx.fillRect(0,0,1080*((bi+prog)/timeline.length),10);
  ctx.save();rr(330,44,420,50,25);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2;ctx.stroke();
  rr(342,54,48,30,7);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 17px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',366,75);
  ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.textAlign='left';ctx.fillText('Design Hub  ·  @apcdesignhub',404,77);ctx.restore();
  const ls=HEADLINES[bid]||HEADLINES.hook;
  ctx.font='900 54px "Segoe UI",Arial,sans-serif';ctx.textAlign='center';
  ls.forEach((s,i)=>{
    ctx.fillStyle=bid==='hook'?(i===0?'#DC2626':'#0F172A'):(bid==='dual'?(i===0?'#D97706':'#0284C7'):(i===1?'#15803D':'#0F172A'));
    ctx.fillText(s,540,174+i*62);
  });
}
function sub(t){
  let cap='';for(const b of timeline){for(const s of (b.subtitles||[])){if(t>=s.start&&t<=s.end)cap=s.caption;}}
  if(!cap)return;
  ctx.font='900 42px "Segoe UI",Arial,sans-serif';
  const w=Math.min(940,ctx.measureText(cap).width+76),h=90,x=540-w/2,y=1590;
  ctx.save();rr(x,y,w,h,45);ctx.fillStyle='rgba(10,14,20,0.92)';ctx.fill();ctx.strokeStyle='#FACC15';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText(cap,540,y+58);ctx.restore();
}

function drawHouseScene(bid,lt,t){
  ctx.save();
  rr(48,350,984,1135,26);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#CBD5E1';ctx.lineWidth=3;ctx.stroke();

  const px=540, py=565;       // ridge apex
  const eLx=170, eLy=915;     // left eave
  const eRx=910, eRy=915;     // right eave
  const wallTop=935, floorY=1315;
  const wL=215, wR=865;       // inner room outer edges
  const hasFoil=bid!=='hook';
  const isVent=bid==='vent';
  const isDual=bid==='dual'||bid==='vent';
  const pEnter=ease(lt/0.55);

  /* Ground strip (emerald base like reference!) */
  ctx.fillStyle='#4BA388';ctx.fillRect(50,floorY,980,74);
  ctx.fillStyle='#334155';ctx.fillRect(wL-30,floorY,wR-wL+60,12);

  /* LEFT interior: Winter warm golden gradient (or hot red in hook) */
  ctx.save();
  ctx.beginPath();ctx.moveTo(px,py+28);ctx.lineTo(wL+16,wallTop);ctx.lineTo(wL+16,floorY);ctx.lineTo(px,floorY);ctx.closePath();ctx.clip();
  const lg=ctx.createLinearGradient(px,floorY,wL,py);
  if(bid==='hook'){
    lg.addColorStop(0,'rgba(248,113,113,0.48)');lg.addColorStop(1,'rgba(254,226,226,0.2)');
  }else{
    lg.addColorStop(0,'rgba(250,204,21,0.55)');lg.addColorStop(0.55,'rgba(253,224,71,0.32)');lg.addColorStop(1,'rgba(254,249,195,0.12)');
  }
  ctx.fillStyle=lg;ctx.fillRect(wL,py,px-wL,floorY-py);
  ctx.restore();

  /* RIGHT interior: Summer cool sky-blue gradient (or hot red in hook) */
  ctx.save();
  ctx.beginPath();ctx.moveTo(px,py+28);ctx.lineTo(wR-16,wallTop);ctx.lineTo(wR-16,floorY);ctx.lineTo(px,floorY);ctx.closePath();ctx.clip();
  const rg=ctx.createLinearGradient(px,floorY,wR,py);
  if(bid==='hook'){
    rg.addColorStop(0,'rgba(239,68,68,0.58)');rg.addColorStop(1,'rgba(251,146,60,0.30)');
  }else{
    rg.addColorStop(0,'rgba(56,189,248,0.45)');rg.addColorStop(0.55,'rgba(125,211,252,0.25)');rg.addColorStop(1,'rgba(224,242,254,0.10)');
  }
  ctx.fillStyle=rg;ctx.fillRect(px,py,wR-px,floorY-py);
  ctx.restore();

  /* Brick exterior walls (Left & Right) */
  drawBrickWall(wL-30,wallTop,28,floorY-wallTop);
  drawBrickWall(wR+2,wallTop,28,floorY-wallTop);

  /* Roof structural timber/slate slopes */
  ctx.strokeStyle='#CBD5E1';ctx.lineWidth=18;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(eLx,eLy);ctx.lineTo(px,py);ctx.lineTo(eRx,eRy);ctx.stroke();

  /* Ridge cap arc */
  ctx.strokeStyle=isVent?'#0284C7':'#C27849';ctx.lineWidth=7;
  ctx.beginPath();ctx.arc(px,py-8,30,Math.PI,0);ctx.stroke();

  /* EMERALD GREEN REFLECTIVE INSULATION FOIL on BOTH roof AND brick walls! */
  if(hasFoil){
    ctx.save();ctx.globalAlpha=bid==='step1'?pEnter:1;
    ctx.strokeStyle='#059669';ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';
    // Left roof + left brick wall inner lining
    ctx.beginPath();ctx.moveTo(px-6,py+18);ctx.lineTo(eLx+18,eLy+14);ctx.lineTo(wL-2,eLy+14);ctx.lineTo(wL-2,floorY);ctx.stroke();
    // Right roof + right brick wall inner lining
    ctx.beginPath();ctx.moveTo(px+6,py+18);ctx.lineTo(eRx-18,eRy+14);ctx.lineTo(wR+2,eRy+14);ctx.lineTo(wR+2,floorY);ctx.stroke();
    ctx.restore();
  }

  /* Bold Dark Navy Vertical Center Divider (exact reference signature!) */
  ctx.fillStyle='#1E3A8A';ctx.fillRect(px-5,425,10,floorY-425+74);

  /* Weather Icons: Rain cloud on LEFT, Bright spiky Sun on RIGHT */
  drawRainCloud(235,530,t);
  drawSun(895,520,56,t);

  /* Top bold season labels */
  ctx.font='900 32px "Segoe UI",Arial,sans-serif';
  ctx.fillStyle='#0284C7';ctx.textAlign='right';ctx.fillText('MÙA ĐÔNG',px-24,458);
  ctx.fillStyle='#DC2626';ctx.textAlign='left';ctx.fillText('MÙA HÈ',px+24,458);

  /* Heater (Left) & Air Conditioner (Right) units */
  drawUnitBox(px-190,floorY-90,152,72,'MÁY SƯỞI',true,t);
  drawUnitBox(px+38,floorY-90,152,72,'ĐIỀU HÒA',false,t);

  if(bid==='hook'){
    // Harsh red heat arrows penetrating straight through ROOF AND RIGHT WALL!
    arrow(790,585,685,730,'#DC2626',9,20);
    arrow(880,690,775,835,'#DC2626',9,20);
    arrow(985,1095,785,1095,'#DC2626',9,20);
    const tv=Math.round(lerp(35,60,ease(lt/1.1)));
    rr(620,760,210,72,16);ctx.fillStyle='#FEF2F2';ctx.fill();ctx.strokeStyle='#DC2626';ctx.lineWidth=3.5;ctx.stroke();
    ctx.font='900 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#DC2626';ctx.textAlign='center';ctx.fillText('🌡️ '+tv+'°C NÓNG',725,807);
    // Heat leaking out on winter left side
    arrow(360,820,250,700,'#EA580C',7,18);
    arrow(255,1095,120,1095,'#EA580C',7,18);
  } else {
    /* RIGHT (SUMMER): 97% Outward reflection on ROOF (2 spots) + BRICK WALL (1 spot)! */
    reflectArrow(730,555,635,648,665,530,t,0.0,'#DC2626','#F59E0B',7);
    reflectArrow(840,655,745,748,775,625,t,0.33,'#DC2626','#F59E0B',7);
    reflectArrow(985,1125,895,1090,965,1045,t,0.66,'#DC2626','#F59E0B',7);
    // Tiny low emissivity inward arrows (e = 0.03)
    arrow(660,670,635,695,'#B91C1C',3.5,11);
    arrow(775,780,750,805,'#B91C1C',3.5,11);
    arrow(868,1130,835,1130,'#B91C1C',3.5,11);

    /* LEFT (WINTER): 97% Inward reflection bouncing warm heat back inside (roof + wall)! */
    reflectArrow(405,860,365,770,455,805,t,0.1,'#EA580C','#DC2626',7);
    reflectArrow(360,1005,275,925,380,960,t,0.45,'#EA580C','#DC2626',7);
    reflectArrow(335,1145,215,1115,305,1075,t,0.75,'#EA580C','#DC2626',7);
    // Tiny low emissivity outward arrows (e = 0.03)
    arrow(310,745,290,722,'#B91C1C',3.5,11);
    arrow(410,645,390,622,'#B91C1C',3.5,11);

    /* Callout numbers matching reference image! */
    ctx.textAlign='center';
    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';
    ctx.fillText('Phản xạ cao',720,490);ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#B91C1C';ctx.fillText('97%',720,526);

    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';
    ctx.fillText('Phát xạ thấp',668,940);ctx.font='900 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0369A1';ctx.fillText('e = 0,03',668,974);

    ctx.font='800 22px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';
    ctx.fillText('Giữ nhiệt cao',418,930);ctx.font='900 32px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#C2410C';ctx.fillText('97%',418,966);

    ctx.font='800 21px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';
    ctx.fillText('Phát xạ thấp',160,725);ctx.font='900 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.fillText('e = 0,03',160,756);

    /* Ventilated air cavity boost on RIGHT slope in beat 'vent'! */
    if(isVent){
      for(let i=0;i<3;i++){
        const p=((t*0.5+i*0.33)%1);
        const ax=lerp(eRx-18,px+20,p), ay=lerp(eRy-16,py-16,p);
        arrow(ax,ay,lerp(eRx-18,px+20,clamp(p+0.13)),lerp(eRy-16,py-16,clamp(p+0.13)),'#0284C7',6,15);
      }
      // Rising hot air particles exiting ridge!
      for(let i=0;i<8;i++){
        const p=((t*0.6+i*0.12)%1);
        ctx.fillStyle='rgba(220,38,38,'+(1-p)*0.85+')';
        ctx.beginPath();ctx.arc(px+16+Math.sin(t*3+i)*22,py-30-p*120,4+(i%3)*2,0,Math.PI*2);ctx.fill();
      }
      rr(595,1405,365,58,14);ctx.fillStyle='#E0F2FE';ctx.fill();ctx.strokeStyle='#0284C7';ctx.lineWidth=2.5;ctx.stroke();
      ctx.font='900 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0369A1';ctx.fillText('KHE GIÓ MÁI · HẠ 6–10°C',778,1442);
    }
  }

  /* Legend bar inside bottom ground strip */
  ctx.font='800 23px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFFFFF';ctx.textAlign='center';
  ctx.fillText(hasFoil?'LỚP MÀNG XANH: CÁCH NHIỆT PHẢN XẠ MÁI + TƯỜNG (e = 0,03)':'CẢNH BÁO: KHÔNG CÓ LỚP PHẢN XẠ BỨC XẠ',540,floorY+46);
  ctx.restore();
}

function drawCompare(lt){
  const p=ease(lt/0.7);
  ctx.save();rr(56,430,968,860,30);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#16A34A';ctx.lineWidth=6;ctx.stroke();
  ctx.font='900 42px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.textAlign='center';
  ctx.fillText('SO SÁNH TRƯỚC – SAU',540,518);
  const metrics=[
    ['PHẢN XẠ NHIỆT BỨC XẠ', 15, 97, '%', 100, '#DC2626', '#16A34A'],
    ['NHIỆT ĐỘ TẦNG ÁP MÁI', 60, 34, '°C', 65, '#EA580C', '#0284C7'],
    ['ĐIỆN ĐIỀU HÒA / SƯỞI', 100, 65, '%', 100, '#D97706', '#15803D']
  ];
  metrics.forEach((m,i)=>{
    const y=580+i*220;
    rr(96,y,888,185,20);ctx.fillStyle='#F8FAFC';ctx.fill();ctx.strokeStyle='#E2E8F0';ctx.lineWidth=2;ctx.stroke();
    ctx.font='800 25px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#334155';ctx.textAlign='left';ctx.fillText(m[0],126,y+44);
    ctx.fillStyle='#FEE2E2';rr(126,y+68,560,38,10);ctx.fill();
    ctx.fillStyle=m[5];rr(126,y+68,Math.max(12,(m[1]/m[4])*560*p),38,10);ctx.fill();
    ctx.font='900 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m[5];ctx.fillText('✗ Trước: '+Math.round(m[1]*p)+m[3],704,y+96);
    ctx.fillStyle='#DCFCE7';rr(126,y+122,560,38,10);ctx.fill();
    ctx.fillStyle=m[6];rr(126,y+122,Math.max(12,(m[2]/m[4])*560*p),38,10);ctx.fill();
    ctx.fillStyle=m[6];ctx.fillText('✓ Sau: '+Math.round(m[2]*p)+m[3],704,y+150);
  });
  ctx.restore();
}

function drawCta(t){
  const p=1+0.04*Math.sin(t*7);
  ctx.save();rr(64,450,952,930,34);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#C8191E';ctx.lineWidth=6;ctx.stroke();
  rr(476,515,128,128,26);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 44px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.textAlign='center';ctx.fillText('APC',540,596);
  ctx.fillStyle='#0F172A';ctx.font='900 56px "Segoe UI",Arial,sans-serif';ctx.fillText('Design Hub',540,722);
  ctx.font='800 30px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0284C7';ctx.fillText('@apcdesignhub  ·  81 công cụ miễn phí',540,774);
  ctx.font='800 34px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0F172A';ctx.fillText('Nhận diện sớm rủi ro nhiệt & thi công',540,860);
  ctx.fillStyle='#15803D';ctx.fillText('Tối ưu không gian sống của bạn',540,910);
  ctx.save();ctx.translate(540,1045);ctx.scale(p,p);
  rr(-320,-54,640,108,54);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 40px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FFF';ctx.fillText('＋  FOLLOW DESIGN HUB  🔔',0,14);ctx.restore();
  rr(112,1165,856,118,22);ctx.fillStyle='#FEF9C3';ctx.fill();ctx.strokeStyle='#CA8A04';ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 28px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#854D0E';ctx.fillText('Nhà bạn có chống nóng cả mái & tường chưa?',540,1235);
  ctx.restore();
}

window.__renderFrame=function(t){
  let bi=timeline.length-1;
  for(let i=0;i<timeline.length;i++){if(t>=timeline[i].start&&t<timeline[i].end){bi=i;break;}}
  const b=timeline[bi], lt=Math.max(0,t-b.start), dur=Math.max(0.1,b.end-b.start), prog=lt/dur;
  bg();
  if(b.id==='compare')drawCompare(lt);
  else if(b.id==='cta')drawCta(t);
  else drawHouseScene(b.id,lt,t);
  header(bi,prog,b.id);
  sub(t);
  return c.toDataURL('image/jpeg',0.90);
};
</script></body></html>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const ffmpeg = getFfmpegPath();
  const workDir = path.join(os.tmpdir(), `apc-htv3-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  const dbgPort = 9752 + (process.pid % 200);
  const userDataDir = path.join(os.tmpdir(), `apc-htv3-chrome-${process.pid}-${Date.now()}`);
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${userDataDir}`, 'about:blank'], { stdio: 'ignore' });
  try {
    const specJson = path.join(workDir, 'tts.json'), audioM4a = path.join(workDir, 'master.m4a'), metaJson = path.join(workDir, 'timeline.json');
    fs.writeFileSync(specJson, JSON.stringify({ beats: BEATS }, null, 2), 'utf8');
    execFileSync('python', [path.join(__dirname, 'tts-helper.py'), specJson, workDir, audioM4a, metaJson, '--lang=vi', '--tempo=1.18'], { cwd: ROOT, stdio: 'inherit' });
    const { duration, timeline } = JSON.parse(fs.readFileSync(metaJson, 'utf8'));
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
    console.log(`[heat-transfer-v3] DONE -> ${path.relative(ROOT, OUT_MP4)} (${duration.toFixed(1)}s, ${fps}fps, ${(fs.statSync(OUT_MP4).size / 1048576).toFixed(2)} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[heat-transfer-v3 ERROR]', e); process.exit(1); });
