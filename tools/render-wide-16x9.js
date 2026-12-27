#!/usr/bin/env node
/* APC Design Hub: Dual-Format Horizontal 16:9 (1920x1080) YouTube Video Renderer.
   Reuses tools/shorts-specs/<slug>.json (vi / en / zh), tools/tts-helper.py (keeps
   min_dur=22.0s floor), and live Chrome CDP screenshots (wide 1440x900 desktop viewport)
   so desktop viewers can read full tables, drawings, and 3D models cleanly.

   Outputs:
     <slug>/video/wide-<lang>.mp4
     <slug>/video/wide-poster-<lang>.jpg

   Usage:
     node tools/render-wide-16x9.js --only=unit-design,bedroom --lang=vi,en,zh
     node tools/render-wide-16x9.js --only=tiles-flooring --lang=vi --tempo=1.18 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MANIFEST_PATH = path.join(__dirname, 'video-manifest.json');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'
};

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function getFfmpegPath() {
  const out = execFileSync('python', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).trim();
  if (!out || !fs.existsSync(out)) throw new Error('imageio-ffmpeg binary not found');
  return out;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let fp = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.writeHead(404); res.end('Not found'); return; }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

async function waitForDebugger(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('Timed out waiting for headless Chrome debugger');
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() { try { this.ws.close(); } catch {} }
}

function loadSpecForLang(slug, pageEntry, lang) {
  const extPath = path.join(__dirname, 'shorts-specs', `${slug}.json`);
  if (fs.existsSync(extPath)) {
    const ext = JSON.parse(fs.readFileSync(extPath, 'utf8'));
    if (ext[lang]) return ext[lang];
  }
  /* Clean trilingual fallback from tools/video-manifest.json (covers unit-design or any slug without json spec) */
  const title = (pageEntry.title && (pageEntry.title[lang] || pageEntry.title.en)) || slug;
  const hook = (pageEntry.hook3s && (pageEntry.hook3s[lang] || pageEntry.hook3s.en)) || title;
  const desc = (pageEntry.summary && (pageEntry.summary[lang] || pageEntry.summary.en)) || '';
  const codes = (pageEntry.codes && pageEntry.codes.length ? pageEntry.codes.slice(0, 3) : ['QCVN / TCVN 2026']);
  const tabs = ['plan', 'view3d'];

  if (lang === 'vi') {
    return {
      brandHeader: `DESIGN HUB · ${title.toUpperCase().slice(0, 34)}`,
      hookTag: 'TRA NHANH QUY CHUẨN XÂY DỰNG',
      hookTitle: hook,
      hookSub: desc || 'Đối chiếu QCVN / TCVN và xem 3D trực quan trên trình duyệt.',
      codes,
      uiShots: [{ tab: tabs[0], badge: 'BƯỚC 1 · MẶT BẰNG & THÔNG SỐ' }, { tab: tabs[1], badge: 'BƯỚC 2 · MÔ HÌNH 3D & BẢNG TRA' }],
      metricsTitle: 'Thông số kiểm soát chính',
      metricsCode: codes[0],
      metrics: [
        { val: '30 giây', label: 'Tra cứu nhanh', sub: 'Không cần lật PDF dày', color: '#0469a8' },
        { val: '3D + 2D', label: 'Đồng bộ 1 mô hình', sub: 'Cập nhật tức thì mọi thẻ', color: '#1d6b3f' },
        { val: '2026', label: 'Quy chuẩn mới nhất', sub: codes[0], color: '#c8191e' },
        { val: 'Miễn phí', label: 'Mở ngay trên web', sub: 'EN / VI / 中文', color: '#b45f06' }
      ],
      tableTitle: 'Quy trình sử dụng nhanh',
      tableRows: [
        ['1. Chọn thông số', 'Điều chỉnh diện tích & số phòng'],
        ['2. Xem 2D & 3D', 'Kiểm tra bố trí và bản vẽ tỷ lệ'],
        ['3. Đối chiếu chuẩn', `Khớp trực tiếp ${codes[0]}`],
        ['4. Chia sẻ nhóm', 'Gửi link đúng ngôn ngữ ?lang=vi']
      ],
      benefits: ['Đồng bộ 1 mô hình chung cho mọi thẻ tính toán', 'Giảm sai sót trước khi triển khai hồ sơ bản vẽ', 'Đọc rõ toàn bảng tra cứu và mô hình 3D trên máy tính'],
      beats: [
        { id: 'hook', chapter: '01 · Mở đầu', lines: [{ voice: `${title}: kiểm tra nhanh theo ${codes[0]} ngay trên trình duyệt.`, caption: hook }] },
        { id: 'ui1', chapter: '02 · Mặt bằng', lines: [{ voice: `Mở trang ${title} trên Design Hub để chỉnh kích thước và xem bản vẽ cập nhật trực tiếp.`, caption: 'Chỉnh thông số & xem mặt bằng 2D' }] },
        { id: 'ui2', chapter: '03 · 3D & bảng', lines: [{ voice: 'Chuyển sang góc nhìn ba đê để kiểm tra chi tiết không gian, bố trí nội thất và bảng dự toán.', caption: 'Góc nhìn 3D & bảng thông số chi tiết' }] },
        { id: 'metrics', chapter: '04 · Quy chuẩn', lines: [{ voice: `Toàn bộ ngưỡng kiểm soát đối chiếu sẵn theo ${codes[0]}, giúp chốt phương án chính xác.`, caption: `Đối chiếu sẵn ${codes[0]}` }] },
        { id: 'value', chapter: '05 · Giá trị', lines: [{ voice: 'Dùng miễn phí bằng tiếng Việt, tiếng Anh và tiếng Trung ngay trên máy tính hoặc điện thoại.', caption: 'Miễn phí · Đa ngôn ngữ EN / VI / 中文' }] },
        { id: 'cta', chapter: '06 · Dùng ngay', lines: [{ voice: 'Bấm link ở phần mô tả để mở công cụ ngay nhé!', caption: 'Mở công cụ miễn phí ở phần mô tả 👇' }] }
      ]
    };
  }
  if (lang === 'en') {
    return {
      brandHeader: `DESIGN HUB · ${title.toUpperCase().slice(0, 34)}`,
      hookTag: 'VIETNAM CODE CHECK IN SECONDS',
      hookTitle: hook,
      hookSub: desc || 'Interactive 2D/3D studio verified to Vietnam QCVN / TCVN.',
      codes,
      uiShots: [{ tab: tabs[0], badge: 'STEP 1 · SCALED PLAN & INPUTS' }, { tab: tabs[1], badge: 'STEP 2 · LIVE 3D & TABLES' }],
      metricsTitle: 'Key control figures',
      metricsCode: codes[0],
      metrics: [
        { val: '30 sec', label: 'Instant lookup', sub: 'No digging through PDFs', color: '#0469a8' },
        { val: '2D + 3D', label: 'One live model', sub: 'Synced across every tab', color: '#1d6b3f' },
        { val: '2026', label: 'Updated codes', sub: codes[0], color: '#c8191e' },
        { val: 'Free', label: 'In browser', sub: 'EN / VI / ZH switch', color: '#b45f06' }
      ],
      tableTitle: 'Desktop walkthrough',
      tableRows: [
        ['1. Inputs', 'Set room size, count & layout'],
        ['2. 2D & 3D', 'Inspect drawings & sunlit model'],
        ['3. Verify', `Cross-check ${codes[0]}`],
        ['4. Share', 'Copy ?lang=en link for review']
      ],
      benefits: ['Single shared model across planning, 3D, and BOQ tabs', 'Catch compliance issues before drafting CAD sheets', 'Clear wide desktop layout for tables and drawings'],
      beats: [
        { id: 'hook', chapter: '01 · Hook', lines: [{ voice: `${title}: check ${codes[0]} requirements live in seconds.`, caption: hook }] },
        { id: 'ui1', chapter: '02 · Plan', lines: [{ voice: `Open ${title} on Design Hub and adjust room dimensions to update drawings live.`, caption: 'Adjust dimensions & scaled 2D plan' }] },
        { id: 'ui2', chapter: '03 · 3D & tables', lines: [{ voice: 'Switch to 3D view to inspect space, clearances, and full desktop comparison tables.', caption: 'Live 3D view & full desktop tables' }] },
        { id: 'metrics', chapter: '04 · Codes', lines: [{ voice: `Thresholds cross-check against ${codes[0]} so your scheme stays compliant.`, caption: `Cross-checked with ${codes[0]}` }] },
        { id: 'value', chapter: '05 · Value', lines: [{ voice: 'Free in English, Vietnamese, and Chinese directly in your browser.', caption: 'Free · EN / VI / ZH trilingual tool' }] },
        { id: 'cta', chapter: '06 · Open tool', lines: [{ voice: 'Tap the free link in the description to open this explorer now!', caption: 'Free link in the description 👇' }] }
      ]
    };
  }
  return {
    brandHeader: `DESIGN HUB · ${title.slice(0, 20)}`,
    hookTag: '越南建筑规范交互速查',
    hookTitle: hook,
    hookSub: desc || '浏览器实时打开 2D/3D 交互模型与规范对照表。',
    codes,
    uiShots: [{ tab: tabs[0], badge: '第 1 步 · 平面参数调整' }, { tab: tabs[1], badge: '第 2 步 · 3D 模型与对照表' }],
    metricsTitle: '核心控制指标',
    metricsCode: codes[0],
    metrics: [
      { val: '30秒', label: '快速核对指标', sub: '告别翻找厚重 PDF', color: '#0469a8' },
      { val: '2D+3D', label: '统一联动模型', sub: '全标签页实时同步', color: '#1d6b3f' },
      { val: '2026', label: '最新越南规范', sub: codes[0], color: '#c8191e' },
      { val: '免费', label: '浏览器即开即用', sub: '中 / 英 / 越切换', color: '#b45f06' }
    ],
    tableTitle: '桌面端核查流程',
    tableRows: [
      ['1. 输入参数', '设置房间尺寸与户型配置'],
      ['2. 联动预览', '同步查看 2D 图纸与 3D 场景'],
      ['3. 核对规范', `对照 ${codes[0]} 关键限值`],
      ['4. 一键分享', '复制 ?lang=zh 链接给团队']
    ],
    benefits: ['统一数据模型贯穿规划、3D 与估算各模块', '出图前提前避开规范与尺寸冲突', '宽屏完整展示表格与三维细节'],
    beats: [
      { id: 'hook', chapter: '01 · 开场', lines: [{ voice: `${title}：对照 ${codes[0]} 实时核查。`, caption: hook }] },
      { id: 'ui1', chapter: '02 · 平面', lines: [{ voice: `打开 Design Hub「${title}」，拖动参数即可更新比例平面图纸。`, caption: '调整尺寸并更新比例平面图' }] },
      { id: 'ui2', chapter: '03 · 3D 与表格', lines: [{ voice: '切换到 3D 视角查看空间布局，并对照完整宽屏参数表。', caption: '3D 预览与宽屏完整对照表' }] },
      { id: 'metrics', chapter: '04 · 规范', lines: [{ voice: `关键数值同步核对 ${codes[0]}，减少返工风险。`, caption: `同步核对 ${codes[0]}` }] },
      { id: 'value', chapter: '05 · 价值', lines: [{ voice: '支持中、英、越三语免费使用，电脑端浏览更清晰。', caption: '免费 · 中/英/越三语切换' }] },
      { id: 'cta', chapter: '06 · 立即打开', lines: [{ voice: '点击简介中的免费链接立即体验！', caption: '简介附免费直达链接 👇' }] }
    ]
  };
}

function buildWideStageHtml(payload) {
  const safeJson = JSON.stringify(payload).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#F6F8FA;overflow:hidden}</style></head><body><canvas id="c" width="1920" height="1080"></canvas><script>
const P=${safeJson};
const c=document.getElementById('c'),ctx=c.getContext('2d');
const IMGS=[];
window.__ready=Promise.all(P.shots.map(src=>new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src;}))).then(arr=>{arr.forEach(x=>IMGS.push(x));return true;});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{const x=clamp(t);return 1-Math.pow(1-x,3);};
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function wrap(text,maxW,font){ctx.font=font;const ws=String(text||'').split(/\\s+/);const ls=[];let ln='';for(const w of ws){const t=ln?ln+' '+w:w;if(ctx.measureText(t).width>maxW&&ln){ls.push(ln);ln=w;}else ln=t;}if(ln)ls.push(ln);return ls;}
function bg(){ctx.fillStyle='#F4F6F9';ctx.fillRect(0,0,1920,1080);ctx.strokeStyle='rgba(4,105,168,0.06)';ctx.lineWidth=1;for(let x=0;x<1920;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1080);ctx.stroke();}for(let y=0;y<1080;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1920,y);ctx.stroke();}}
function header(idx,prog,chap){
  ctx.fillStyle='rgba(255,255,255,0.96)';ctx.fillRect(0,0,1920,76);
  ctx.fillStyle='#C8191E';ctx.fillRect(36,20,36,36);
  ctx.font='900 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('APC',54,44);
  ctx.font='800 24px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.textAlign='left';ctx.fillText(P.spec.brandHeader,88,46);
  ctx.font='800 20px "Segoe UI","Microsoft YaHei",Arial,sans-serif';const lg=P.lang==='zh'?'中文':P.lang.toUpperCase();
  rr(1808,18,76,40,20);ctx.fillStyle='#E2F0FA';ctx.fill();ctx.fillStyle='#0469A8';ctx.textAlign='center';ctx.fillText(lg,1846,45);
  const cw=ctx.measureText(chap).width+40;rr(1790-cw,18,cw,40,20);ctx.fillStyle='#14181F';ctx.fill();ctx.fillStyle='#fff';ctx.fillText(chap,1790-cw/2,45);
  const total=P.timeline.length;const pAll=(idx+prog)/Math.max(1,total);
  ctx.fillStyle='#E2E8F0';ctx.fillRect(0,72,1920,4);
  ctx.fillStyle='#C8191E';ctx.fillRect(0,72,1920*pAll,4);
}
function sub(t){
  let active='';for(const b of P.timeline){for(const l of (b.subtitles||b.lines||[])){if(t>=l.start&&t<=l.end)active=l.caption;}}
  if(!active)return;
  const f='700 28px "Segoe UI","Microsoft YaHei",Arial,sans-serif';
  const ls=wrap(active,1520,f).slice(0,2);
  ctx.font=f;const w=Math.min(1640,Math.max(...ls.map(s=>ctx.measureText(s).width))+72);
  const h=ls.length*38+28,x=(1920-w)/2,y=1048-h;
  ctx.save();rr(x,y,w,h,16);ctx.fillStyle='rgba(15,20,28,0.92)';ctx.fill();ctx.fillStyle='#C8191E';rr(x+10,y+12,7,h-24,4);ctx.fill();
  ctx.fillStyle='#fff';ctx.textAlign='center';ls.forEach((s,i)=>ctx.fillText(s,960,y+40+i*38));ctx.restore();
}
function drawHook(lt,dur){
  const im=IMGS[0];if(im){const sc=Math.max(1920/im.width,1080/im.height)*(1.08+0.08*(lt/Math.max(1,dur)));const dw=im.width*sc,dh=im.height*sc;ctx.drawImage(im,(1920-dw)/2,(1080-dh)/2,dw,dh);}
  else{ctx.fillStyle='#14181F';ctx.fillRect(0,0,1920,1080);}
  const g=ctx.createLinearGradient(0,0,0,1080);g.addColorStop(0,'rgba(12,18,26,0.72)');g.addColorStop(0.5,'rgba(12,18,26,0.82)');g.addColorStop(1,'rgba(12,18,26,0.78)');ctx.fillStyle=g;ctx.fillRect(0,0,1920,1080);
  const tag='⚠  '+P.spec.hookTag;ctx.font='900 26px "Segoe UI","Microsoft YaHei",Arial,sans-serif';const tw=Math.min(960,ctx.measureText(tag).width+60);
  rr(960-tw/2,210,tw,58,29);ctx.fillStyle='#C8191E';ctx.fill();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(tag,960,248);
  const m0=P.spec.metrics&&P.spec.metrics[0];if(m0){ctx.font='900 84px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#FACC15';ctx.fillText(m0.val,960,368);}
  const hf='900 66px "Segoe UI","Microsoft YaHei",Arial,sans-serif';const hl=wrap(P.spec.hookTitle,1420,hf).slice(0,2);
  ctx.font=hf;ctx.fillStyle='#fff';hl.forEach((s,i)=>ctx.fillText(s,960,468+i*84));
  const sf='600 32px "Segoe UI","Microsoft YaHei",Arial,sans-serif';const sl=wrap(P.spec.hookSub,1280,sf).slice(0,2);
  ctx.font=sf;ctx.fillStyle='#CBD5E1';sl.forEach((s,i)=>ctx.fillText(s,960,490+hl.length*84+i*44));
}
function drawWideShot(idx,lt,dur,activeLineIdx){
  const shot=P.spec.uiShots[idx]||P.spec.uiShots[0];const im=IMGS[idx]||IMGS[0];
  /* Left wide browser window (1260x800) anchored to active spoken line */
  const bx=44,by=114,bw=1260,bh=800;
  ctx.save();ctx.shadowColor='rgba(15,23,42,0.14)';ctx.shadowBlur=28;ctx.shadowOffsetY=10;rr(bx,by,bw,bh,20);ctx.fillStyle='#fff';ctx.fill();ctx.restore();
  rr(bx,by,bw,48,20);ctx.fillStyle='#E8EEF4';ctx.fill();ctx.fillRect(bx,by+28,bw,20);
  ['#C8191E','#E0A400','#1D6B3F'].forEach((col,i)=>{ctx.beginPath();ctx.arc(bx+26+i*22,by+24,6,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();});
  ctx.font='700 18px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#475569';ctx.textAlign='left';ctx.fillText('hub.apcproject.com/'+P.slug+'/?lang='+P.lang+(shot.tab?'#'+shot.tab:''),bx+102,by+30);
  ctx.save();rr(bx+4,by+52,bw-8,bh-56,14);ctx.clip();
  if(im){const pan=clamp(lt/Math.max(0.1,dur));const scale=(bw-8)/im.width;const dh=im.height*scale;const maxOff=Math.max(0,dh-(bh-56));const liOff=(typeof activeLineIdx==='number'?activeLineIdx:0)*0.22;ctx.drawImage(im,bx+4,by+52-maxOff*clamp(pan*0.35+liOff),bw-8,dh);}
  ctx.restore();
  rr(bx,by,bw,bh,20);ctx.strokeStyle='#CBD5E1';ctx.lineWidth=2;ctx.stroke();

  /* Right summary panel (540x800) highlights the metric matching activeLineIdx */
  const px=1336,py=114,pw=540;
  ctx.font='900 21px "Segoe UI","Microsoft YaHei",Arial,sans-serif';const bd=shot.badge||'LIVE TOOL';const badgeW=Math.min(pw,ctx.measureText(bd).width+42);
  rr(px,py,badgeW,48,24);ctx.fillStyle=idx===0?'#0469A8':'#1D6B3F';ctx.fill();ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(bd,px+21,py+31);
  (P.spec.metrics||[]).slice(idx*2,idx*2+2).forEach((m,i)=>{
    const my=py+76+i*172;const isActive=(typeof activeLineIdx==='number'&&(activeLineIdx%2)===i);
    rr(px,my,pw,150,18);ctx.fillStyle=isActive?'#F8FBFF':'#fff';ctx.fill();ctx.strokeStyle=isActive?m.color:'#D5DBE2';ctx.lineWidth=isActive?4:2;ctx.stroke();
    rr(px,my,pw,8,4);ctx.fillStyle=m.color;ctx.fill();
    ctx.font='900 46px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m.color;ctx.fillText(m.val,px+26,my+66);
    ctx.font='800 24px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.fillText(m.label,px+26,my+102);
    ctx.font='600 20px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#56606D';ctx.fillText(m.sub,px+26,my+132);
  });
  rr(px,py+434,pw,366,18);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#D5DBE2';ctx.lineWidth=2;ctx.stroke();
  ctx.font='800 22px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#0469A8';ctx.fillText(P.spec.codes[0]||'QCVN / TCVN',px+26,py+478);
  (P.spec.benefits||[]).slice(0,3).forEach((b,i)=>{
    const ls=wrap('• '+b,pw-52,'600 22px "Segoe UI","Microsoft YaHei",Arial,sans-serif').slice(0,2);
    ctx.font='600 22px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ls.forEach((s,j)=>ctx.fillText(s,px+26,py+532+i*88+j*30));
  });
}
function drawMetrics(lt,activeLineIdx){
  ctx.font='900 44px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.textAlign='left';ctx.fillText(P.spec.metricsTitle,56,158);
  ctx.font='800 24px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#0469A8';ctx.fillText(P.spec.metricsCode,56,198);
  (P.spec.metrics||[]).slice(0,4).forEach((m,i)=>{
    const col=i%2,row=Math.floor(i/2),x=56+col*438,y=240+row*280;
    const active=(typeof activeLineIdx==='number'&&(i===activeLineIdx||i===activeLineIdx+1));
    rr(x,y,414,248,20);ctx.fillStyle=active?'#F8FBFF':'#fff';ctx.fill();ctx.strokeStyle=active?m.color:'#D5DBE2';ctx.lineWidth=active?4:2;ctx.stroke();
    rr(x,y,414,10,5);ctx.fillStyle=m.color;ctx.fill();
    ctx.font='900 54px "Segoe UI",Arial,sans-serif';ctx.fillStyle=m.color;ctx.fillText(m.val,x+28,y+92);
    ctx.font='800 26px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.fillText(m.label,x+28,y+144);
    wrap(m.sub,358,'600 22px "Segoe UI","Microsoft YaHei",Arial,sans-serif').slice(0,2).forEach((s,j)=>{ctx.font='600 22px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#56606D';ctx.fillText(s,x+28,y+186+j*30);});
  });
  ctx.font='800 32px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.fillText(P.spec.tableTitle,972,198);
  (P.spec.tableRows||[]).slice(0,4).forEach((r,i)=>{
    const y=240+i*140;const hi=(typeof activeLineIdx==='number'&&(i%3)===(activeLineIdx%3));
    rr(972,y,892,118,16);ctx.fillStyle=hi?'#F8FBFF':'#fff';ctx.fill();ctx.strokeStyle=hi?'#0469A8':'#D5DBE2';ctx.lineWidth=hi?3:2;ctx.stroke();
    rr(972,y,10,118,5);ctx.fillStyle=i%2===0?'#0469A8':'#C8191E';ctx.fill();
    ctx.font='800 25px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.fillText(r[0],1004,y+46);
    ctx.font='600 23px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#56606D';ctx.fillText(r[1],1004,y+86);
  });
}
function drawValue(){
  ctx.font='900 48px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.textAlign='left';ctx.fillText(P.lang==='en'?'KEY TAKEAWAYS':(P.lang==='zh'?'核心价值':'GIÁ TRỊ THỰC TẾ'),56,178);
  (P.spec.benefits||[]).slice(0,3).forEach((b,i)=>{
    const y=246+i*210;rr(56,y,1808,166,22);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#D5DBE2';ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.arc(138,y+83,38,0,Math.PI*2);ctx.fillStyle='#E6F4EC';ctx.fill();
    ctx.font='900 38px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#1D6B3F';ctx.textAlign='center';ctx.fillText('✓',138,y+96);
    ctx.font='800 34px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.textAlign='left';ctx.fillText(b,212,y+94);
  });
}
function drawOutro(){
  ctx.fillStyle='#C8191E';rr(892,200,136,136,26);ctx.fill();
  ctx.font='900 46px "Segoe UI",Arial,sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('APC',960,284);
  ctx.font='900 62px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.fillText('Design Hub',960,420);
  ctx.font='600 30px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#56606D';ctx.fillText('hub.apcproject.com/' + P.slug + '/?lang=' + P.lang,960,478);
  rr(560,554,800,98,49);ctx.fillStyle='#C8191E';ctx.fill();
  ctx.font='900 32px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#fff';ctx.fillText(P.ctaLabel,960,614);
  rr(510,700,900,140,20);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#0469A8';ctx.lineWidth=3;ctx.stroke();
  ctx.font='800 22px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#0469A8';ctx.fillText(P.circleLabel,960,750);
  ctx.font='900 30px "Segoe UI","Microsoft YaHei",Arial,sans-serif';ctx.fillStyle='#14181F';ctx.fillText(P.nextTitle+' →',960,802);
}
window.__renderFrame=function(t){
  bg();let bi=P.timeline.length-1;for(let i=0;i<P.timeline.length;i++){if(t>=P.timeline[i].start&&t<P.timeline[i].end){bi=i;break;}}
  const b=P.timeline[bi],lt=Math.max(0,t-b.start),dur=Math.max(0.1,b.end-b.start),prog=lt/dur;
  let ali=0;const bLines=b.subtitles||b.lines||[];if(bLines.length){for(let li=0;li<bLines.length;li++){if(t>=bLines[li].start&&t<=bLines[li].end){ali=li;break;}if(t>bLines[li].end)ali=li;}}
  if(b.id==='hook')drawHook(lt,dur);
  else if(b.id==='ui1')drawWideShot(0,lt,dur,ali);
  else if(b.id==='ui2')drawWideShot(1,lt,dur,ali);
  else if(b.id==='metrics')drawMetrics(lt,ali);
  else if(b.id==='value')drawValue();
  else drawOutro();
  if(b.id!=='hook')header(bi,prog,b.chapter);
  sub(t);
  return c.toDataURL('image/jpeg',0.88);
};
</script></body></html>`;
}

async function captureWideUiShots(cdp, origin, slug, shots, lang) {
  const urls = [];
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1.25, mobile: false });
  for (const s of shots) {
    const hash = s.tab ? `#${s.tab}` : '';
    await cdp.send('Page.navigate', { url: `${origin}/${slug}/?lang=${lang}${hash}` });
    await sleep(1100);
    if (s.tab) {
      await cdp.send('Runtime.evaluate', {
        expression: `(() => { const b = document.querySelector('nav.tabs button[data-tab="${s.tab}"]'); if (b) b.click(); const sec = document.getElementById('${s.tab}'); if (sec) sec.scrollIntoView({ behavior: 'auto', block: 'start' }); })()`
      });
    }
    await sleep(450);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    urls.push('data:image/jpeg;base64,' + shot.data);
  }
  return urls;
}

async function renderOneWide({ slug, lang, manifest, cdp, origin, ffmpeg, ttsOpts }) {
  const pageEntry = manifest.pages.find((p) => p.slug === slug);
  if (!pageEntry) throw new Error(`Slug not found: ${slug}`);
  const spec = loadSpecForLang(slug, pageEntry, lang);
  const workDir = path.join(os.tmpdir(), `apc-wide-${slug}-${lang}-${process.pid}-${Date.now()}`);
  fs.mkdirSync(workDir, { recursive: true });
  try {
    const specJson = path.join(workDir, 'tts-spec.json');
    const audioM4a = path.join(workDir, 'master.m4a');
    const metaJson = path.join(workDir, 'timeline.json');
    fs.writeFileSync(specJson, JSON.stringify({ beats: spec.beats }, null, 2), 'utf8');
    const ttsArgs = [path.join(__dirname, 'tts-helper.py'), specJson, workDir, audioM4a, metaJson, `--lang=${lang}`];
    if (ttsOpts.engine) ttsArgs.push(`--engine=${ttsOpts.engine}`);
    if (ttsOpts.tempo) ttsArgs.push(`--tempo=${ttsOpts.tempo}`);
    execFileSync('python', ttsArgs, { cwd: ROOT, stdio: 'inherit' });
    const { duration, timeline } = JSON.parse(fs.readFileSync(metaJson, 'utf8'));

    const shots = await captureWideUiShots(cdp, origin, slug, spec.uiShots, lang);
    const nextTitle = lang === 'en' ? pageEntry.circleLink.nextTitleEn : (lang === 'zh' ? pageEntry.circleLink.nextTitleZh : pageEntry.circleLink.nextTitleVi);
    const ctaLabel = lang === 'en' ? 'OPEN FREE TOOL IN DESCRIPTION ↓' : (lang === 'zh' ? '点击简介打开免费工具 ↓' : 'MỞ CÔNG CỤ MIỄN PHÍ Ở MÔ TẢ ↓');
    const circleLabel = lang === 'en' ? 'NEXT IN SERIES' : (lang === 'zh' ? '下一专题' : 'TIẾP THEO CÙNG CHỦ ĐỀ');

    const html = buildWideStageHtml({ slug, lang, spec, timeline, shots, nextTitle, ctaLabel, circleLabel });
    const stagePath = path.join(workDir, 'stage-wide.html');
    fs.writeFileSync(stagePath, html, 'utf8');

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: 'file:///' + stagePath.replace(/\\/g, '/') });
    await sleep(400);
    await cdp.send('Runtime.evaluate', { expression: 'window.__ready', awaitPromise: true });

    const outDir = path.join(ROOT, slug, 'video');
    fs.mkdirSync(outDir, { recursive: true });
    const outMp4 = path.join(outDir, `wide-${lang}.mp4`);
    const outPoster = path.join(outDir, `wide-poster-${lang}.jpg`);
    const auditRows = [];
    for (const tb of timeline) {
      const spBeat = spec.beats.find((x) => x.id === tb.id) || {};
      (tb.subtitles || tb.lines || []).forEach((ln, li) => {
        const anchor = tb.id === 'hook' ? `Hook crop (${spec.uiShots[0]?.tab || 'default'})`
          : tb.id === 'ui1' ? `Wide tab "${spec.uiShots[0]?.tab}" · metric card #${(li % 2) + 1} highlight`
          : tb.id === 'ui2' ? `Wide tab "${spec.uiShots[1]?.tab}" · metric card #${(li % 2) + 1} highlight`
          : tb.id === 'metrics' ? `Highlight metric/row #${li + 1} (${spec.metricsCode})`
          : tb.id === 'value' ? 'Benefits cards'
          : 'Outro CTA & next topic';
        auditRows.push({
          beat: tb.id, chapter: tb.chapter, lineIndex: li, start: ln.start, end: ln.end,
          caption: ln.caption, voice: spBeat.lines && spBeat.lines[li] ? spBeat.lines[li].voice : ln.caption, visualAnchor: anchor
        });
      });
    }
    fs.writeFileSync(path.join(outDir, `sync-audit-16x9-${lang}.json`), JSON.stringify({ slug, format: '16:9', lang, duration, anchors: auditRows }, null, 2) + '\n', 'utf8');
    const fps = 24;
    const totalFrames = Math.ceil(duration * fps);
    const posterFrame = Math.min(totalFrames - 1, Math.round(1.0 * fps));

    const ff = spawn(ffmpeg, [
      '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-i', audioM4a,
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', '-shortest', outMp4
    ], { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });
    for (let f = 0; f < totalFrames; f++) {
      const r = await cdp.send('Runtime.evaluate', { expression: `window.__renderFrame(${(f / fps).toFixed(4)})`, returnByValue: true });
      const buf = Buffer.from(r.result.value.slice('data:image/jpeg;base64,'.length), 'base64');
      if (f === posterFrame) fs.writeFileSync(outPoster, buf);
      if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (code) => code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-500)}`))));
    const szMB = (fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
    console.log(`[render-wide-16x9] DONE ${slug} (${lang}) -> ${path.relative(ROOT, outMp4)} (${duration.toFixed(1)}s, ${szMB} MB) + poster`);
    return { slug, lang, format: '16:9', duration: Number(duration.toFixed(1)), sizeMB: szMB, file: path.relative(ROOT, outMp4).replace(/\\/g, '/') };
  } finally {
    try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
  }
}

async function main() {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const langArg = process.argv.find((a) => a.startsWith('--lang='));
  const engineArg = process.argv.find((a) => a.startsWith('--engine='));
  const tempoArg = process.argv.find((a) => a.startsWith('--tempo='));
  const slugs = onlyArg ? onlyArg.slice(7).split(',').map((s) => s.trim()).filter(Boolean) : ['unit-design'];
  const rawLang = langArg ? langArg.slice(7).trim().toLowerCase() : 'vi';
  const langs = rawLang === 'all' ? ['vi', 'en', 'zh'] : rawLang.split(',').map((s) => s.trim()).filter((s) => ['vi', 'en', 'zh'].includes(s));
  const ttsOpts = { engine: engineArg ? engineArg.slice(9).trim() : 'auto', tempo: tempoArg ? tempoArg.slice(8).trim() : '' };

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const ffmpeg = getFfmpegPath();
  const srvObj = await startStaticServer();
  const dbgPort = 9422 + (process.pid % 400);
  const userDataDir = path.join(os.tmpdir(), `apc-wide-chrome-${process.pid}-${Date.now()}`);
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${userDataDir}`, 'about:blank'], { stdio: 'ignore' });
  try {
    const cdp = new CDP(await waitForDebugger(dbgPort));
    await cdp.ready; await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    for (const slug of slugs) {
      for (const lang of langs) {
        await renderOneWide({ slug, lang, manifest, cdp, origin: `http://127.0.0.1:${srvObj.port}`, ffmpeg, ttsOpts });
      }
    }
    cdp.close();
  } finally {
    chrome.kill(); srvObj.srv.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((e) => { console.error('[render-wide-16x9 ERROR]', e); process.exit(1); });
