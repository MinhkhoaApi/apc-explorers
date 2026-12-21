/* APC explorers: Shared Light Video Guide, 3-Step Visual Explainer & Multi-Platform UTM Traffic Kit.
   Standalone module — does not modify apc-nav.js, apc-lang.js, apc.css, or apc-related.js.
   Mounts right before #apcrel (or before <footer> / #apcfoot), supports EN / VI / ZH synced with ?lang=,
   lazy-loads YouTube (youtube-nocookie.com facade) & local MP4 with IntersectionObserver fallback,
   respects prefers-reduced-motion + WCAG 2.2.2 pause control, and stays safe inside Google Sites iframes. */
(function(){
if(window.APCVideoKit||!document.body)return;

var slug=(location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/)||[])[1]||'';
if(!slug||slug==='hub'||slug==='tools'||slug==='docs')return;

var BASE_URL='https://minhkhoaapi.github.io/apc-explorers/';

/* Central social channel URLs — update once here to apply across all 81 explorer pages */
var CHANNELS={
 youtube:'https://www.youtube.com/@apcdesignconsultant',
 tiktok:'https://www.tiktok.com/@apcdesignconsultant',
 reels:'https://www.instagram.com/apcdesignconsultant/',
 linkedin:'https://www.linkedin.com/in/sontran-apc'
};

/* Optional published YouTube video IDs per slug (supports string ID or {en,vi,zh}).
   Add an ID here (or set <meta name="apc-youtube" content="VIDEO_ID"> in a page) to enable
   the zero-cost lazy-load youtube-nocookie.com facade automatically. */
var YOUTUBE_IDS={};

/* Pages that ship local multilingual overview MP4 clips in <slug>/video/overview-{en,vi,zh}.mp4 */
var LOCAL_VIDEOS={
 'architecture-design':1,
 'civil-engineering':1,
 'design-research':1,
 'highrise':1,
 'mep-fbp-system':1
};

var UI={
 en:{
  aria:'Video guide, quick 3-step workflow and social channels',
  eyebrow:'Video guide & quick workflow',
  title:'Use this explorer in 30 seconds',
  sub:'Follow 3 steps to check Vietnamese codes, watch visual walkthroughs, or share a tracked UTM link.',
  pause:'⏸ Pause motion',
  play:'▶ Play motion',
  step1Tag:'Step 01',step1Title:'Pick parameters',step1Desc:'Choose inputs, sliders or topic tabs for your project.',
  step2Tag:'Step 02',step2Title:'Verify Vietnam code',step2Desc:'Check live numbers against QCVN / TCVN clauses and drawings.',
  step3Tag:'Step 03',step3Title:'Copy link & apply',step3Desc:'Share the exact section URL (?lang=) into your design brief.',
  ytWatch:'Play YouTube walkthrough',
  ytOpen:'Open on YouTube ↗',
  ytBack:'Show 3-step visual guide',
  ytIframeHint:'Inside an embedded frame? Open directly on YouTube if playback is blocked.',
  vidReady:'1-minute multilingual overview video available on this page',
  vidJump:'Jump to video ↑',
  vidCap:'Muted with captions · switches automatically with EN / VI / 中文.',
  channelsTitle:'APC media channels',
  ytSub:'Full walkthroughs',
  ttSub:'30s code hooks',
  igSub:'Visual checklists',
  liSub:'2026–2027 QCVN notes',
  utmLabel:'Copy return link with UTM (for YouTube / Shorts / TikTok / Reels / LinkedIn)',
  copyUtm:'Copy UTM link',
  copied:'UTM link copied',
  manual:'Select & press Ctrl+C',
  allHub:'All 81 explorers →'
 },
 vi:{
  aria:'Hướng dẫn video, quy trình 3 bước và kênh mạng xã hội',
  eyebrow:'Video & hướng dẫn nhanh',
  title:'Dùng trang tra cứu này trong 30 giây',
  sub:'Thực hiện 3 bước để đối chiếu quy chuẩn Việt Nam, xem hướng dẫn trực quan hoặc sao chép link UTM.',
  pause:'⏸ Tạm dừng hiệu ứng',
  play:'▶ Chạy hiệu ứng',
  step1Tag:'Bước 01',step1Title:'Chọn thông số',step1Desc:'Nhập kích thước, kéo thanh trượt hoặc mở tab chủ đề của dự án.',
  step2Tag:'Bước 02',step2Title:'Đối chiếu quy chuẩn',step2Desc:'Kiểm tra ngay kết quả theo điều khoản QCVN / TCVN và bản vẽ.',
  step3Tag:'Bước 03',step3Title:'Sao chép link & áp dụng',step3Desc:'Gửi link đúng mục (?lang=) cho nhóm thiết kế hoặc hồ sơ xin phép.',
  ytWatch:'Phát video YouTube hướng dẫn',
  ytOpen:'Mở trên YouTube ↗',
  ytBack:'Xem hướng dẫn 3 bước',
  ytIframeHint:'Đang xem trong iframe? Bấm Mở trên YouTube nếu trình duyệt chặn phát nhúng.',
  vidReady:'Trang này đã có video tổng quan 1 phút đa ngôn ngữ ở phần trên',
  vidJump:'Lên xem video ↑',
  vidCap:'Không tiếng, có phụ đề · tự đổi theo nút EN / VI / 中文.',
  channelsTitle:'Kênh truyền thông APC',
  ytSub:'Video hướng dẫn đầy đủ',
  ttSub:'Clip 30s tra quy chuẩn',
  igSub:'Sơ đồ & checklist nhanh',
  liSub:'Cập nhật QCVN 2026–2027',
  utmLabel:'Sao chép link UTM kéo khách về trang (gắn YouTube / Shorts / TikTok / Reels / LinkedIn)',
  copyUtm:'Sao chép link UTM',
  copied:'Đã sao chép link UTM',
  manual:'Chọn và nhấn Ctrl+C',
  allHub:'Tất cả 81 trang →'
 },
 zh:{
  aria:'视频指南、3步速查流程与社媒频道',
  eyebrow:'视频与快速指南',
  title:'30秒上手本专题工具',
  sub:'按3步核对越南规范、查看可视化演示，或复制带 UTM 参数的引流链接。',
  pause:'⏸ 暂停动画',
  play:'▶ 播放动画',
  step1Tag:'第 01 步',step1Title:'输入项目参数',step1Desc:'选择地块、层数、尺寸滑块或对应功能标签页。',
  step2Tag:'第 02 步',step2Title:'核对越南规范',step2Desc:'对照 QCVN / TCVN 条款与比例图纸即时验证结果。',
  step3Tag:'第 03 步',step3Title:'复制链接并应用',step3Desc:'复制带 ?lang= 的精准章节链接用于团队评审或报建。',
  ytWatch:'播放 YouTube 演示视频',
  ytOpen:'在 YouTube 打开 ↗',
  ytBack:'返回3步可视化指南',
  ytIframeHint:'当前位于嵌入框架中？若无法播放请点击“在 YouTube 打开”。',
  vidReady:'本页上方已内置 1 分钟多语言概览视频',
  vidJump:'跳转到视频 ↑',
  vidCap:'静音带字幕 · 自动跟随 EN / VI / 中文 切换。',
  channelsTitle:'APC 多平台视频频道',
  ytSub:'完整操作演示',
  ttSub:'30秒规范速览',
  igSub:'图纸与核对清单',
  liSub:'2026–2027 规范动态',
  utmLabel:'复制带 UTM 回流链接（用于 YouTube / Shorts / TikTok / Reels / LinkedIn 简介）',
  copyUtm:'复制 UTM 链接',
  copied:'已复制 UTM 链接',
  manual:'选中并按 Ctrl+C 复制',
  allHub:'全部 81 个专题 →'
 }
};

var st=document.createElement('style');st.id='apcvk-css';st.textContent=
'#apcvk{clear:both;width:100%;max-width:100%;overflow-x:clip;margin:26px 0 0;padding:18px clamp(14px,3vw,48px) 20px;border-top:2px solid var(--line,#d5dde3);background:var(--bg,#ffffff);color:var(--ink,#14181f);font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;--vk-bg:var(--bg,#ffffff);--vk-paper:var(--paper,#f6f8fa);--vk-ink:var(--ink,#14181f);--vk-mute:var(--mute,#56606d);--vk-line:var(--line,#d5dde3);--vk-red:var(--red,#c8191e);--vk-blue:var(--blue,#0469a8);--vk-bluebg:var(--bluebg,#e2f0fa);--vk-redbg:var(--redbg,#fde5e5);--vk-ok:#1d6b3f;--vk-okbg:#e6f6ec}'+
'@supports(color:light-dark(#000,#fff)){#apcvk{--vk-ok:light-dark(#1d6b3f,#6fd39b);--vk-okbg:light-dark(#e6f6ec,#112d1e)}}'+
'#apcvk *{box-sizing:border-box;min-width:0}'+
'#apcvk.apcvk-zh *{font-style:normal!important}'+
'#apcvk .vk-in{max-width:1280px;margin:0 auto;padding:16px 18px;border:1.5px solid var(--vk-line);border-top:5px solid var(--vk-blue);border-radius:16px;background:var(--vk-paper);box-shadow:0 4px 16px rgba(20,24,31,.05);display:grid;gap:16px}'+
'@media(min-width:960px){#apcvk .vk-in{grid-template-columns:minmax(0,1.25fr) minmax(0,.95fr);align-items:start;gap:20px}}'+
'#apcvk .vk-col{display:grid;gap:11px}'+
'#apcvk .vk-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}'+
'#apcvk .vk-ey{display:inline-block;font:800 11.5px/1.15 Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--vk-blue)}'+
'#apcvk .vk-head h2{margin:2px 0 0;font:800 18px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.025em;color:var(--vk-ink)}'+
'#apcvk .vk-sub{margin:0;font:italic 13.5px/1.45 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-ctl{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:6px 13px;border:1.5px solid var(--vk-line);border-radius:999px;background:var(--vk-bg);color:var(--vk-ink);font:700 12.5px/1 Arial,sans-serif;cursor:pointer;transition:border-color .15s,color .15s,background .15s}'+
'#apcvk .vk-ctl:hover{border-color:var(--vk-blue);color:var(--vk-blue);background:var(--vk-bluebg)}'+
'#apcvk .vk-ctl:focus-visible,#apcvk .vk-step:focus-visible,#apcvk .vk-ch:focus-visible,#apcvk .vk-pill:focus-visible,#apcvk .vk-cp:focus-visible,#apcvk .vk-btn:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'#apcvk .vk-media{border:1.5px solid var(--vk-line);border-radius:12px;background:var(--vk-bg);overflow:hidden}'+
'#apcvk .vk-yt-fac{position:relative;display:grid;place-items:center;gap:10px;padding:24px 16px;min-height:180px;background:linear-gradient(135deg,var(--vk-bg) 0%,var(--vk-bluebg) 100%);text-align:center}'+
'#apcvk .vk-yt-play{display:inline-flex;align-items:center;gap:9px;min-height:48px;padding:10px 20px;border:0;border-radius:999px;background:var(--vk-red);color:#fff;font:800 14.5px/1 Arial,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(200,25,30,.28);transition:transform .14s}'+
'#apcvk .vk-yt-play:hover{transform:translateY(-1px)}'+
'#apcvk .vk-yt-meta{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;align-items:center;font:12.5px/1.35 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-yt-meta a{color:var(--vk-blue);font-weight:700;text-decoration:none;border-bottom:1px dotted currentColor}'+
'#apcvk .vk-yt-frame{position:relative;width:100%;aspect-ratio:16/9;background:var(--vk-paper)}'+
'#apcvk .vk-yt-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}'+
'#apcvk .vk-yt-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-top:1px solid var(--vk-line);background:var(--vk-paper);font:12.5px/1.35 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-yt-bar a,#apcvk .vk-yt-bar button{min-height:36px;padding:4px 10px;border:1px solid var(--vk-line);border-radius:8px;background:var(--vk-bg);color:var(--vk-ink);font:700 12.5px/1 Arial,sans-serif;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center}'+
'#apcvk .vk-vidbox{padding:10px;background:var(--vk-bg)}'+
'#apcvk .vk-vidbox video{display:block;width:100%;height:auto;aspect-ratio:16/9;border-radius:9px;background:var(--vk-paper)}'+
'#apcvk .vk-vidbox p{margin:7px 2px 0;font:italic 12.5px/1.4 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-inline-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1.5px solid var(--vk-line);border-left:4px solid var(--vk-red);border-radius:10px;background:var(--vk-bg)}'+
'#apcvk .vk-inline-bar span{font:700 13.5px/1.35 Arial,sans-serif;color:var(--vk-ink)}'+
'#apcvk .vk-btn{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:7px 14px;border:1.5px solid var(--vk-red);border-radius:9px;background:var(--vk-redbg);color:var(--vk-red);font:800 13px/1 Arial,sans-serif;cursor:pointer;text-decoration:none;transition:background .15s,color .15s}'+
'#apcvk .vk-btn:hover{background:var(--vk-red);color:#fff}'+
'#apcvk .vk-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}'+
'#apcvk .vk-step{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:10px 11px;min-height:44px;text-align:left;border:1.5px solid var(--vk-line);border-top:4px solid var(--vk-line);border-radius:10px;background:var(--vk-bg);color:var(--vk-ink);cursor:pointer;font:inherit;transition:border-color .18s,background .18s,transform .18s}'+
'#apcvk .vk-step:hover{border-color:var(--vk-blue)}'+
'#apcvk .vk-step.on{border-color:var(--vk-blue);border-top-color:var(--vk-red);background:var(--vk-bluebg)}'+
'@media(prefers-reduced-motion:no-preference){#apcvk:not(.paused) .vk-step.on{transform:translateY(-2px)}}'+
'#apcvk .vk-step i{font:900 11.5px/1 Arial,sans-serif;font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:var(--vk-red)}'+
'#apcvk .vk-step b{font:800 14px/1.2 Arial,sans-serif;color:var(--vk-ink)}'+
'#apcvk .vk-step small{font:12.5px/1.35 Arial,sans-serif;color:var(--vk-mute)}'+
'#apcvk .vk-prog{height:5px;border-radius:999px;background:var(--vk-line);overflow:hidden}'+
'#apcvk .vk-prog i{display:block;height:100%;width:33.333%;background:var(--vk-red);border-radius:999px;transform-origin:left center;transition:transform .28s ease}'+
'#apcvk .vk-soc{padding:13px 14px;border:1.5px solid var(--vk-line);border-radius:12px;background:var(--vk-bg);display:grid;gap:10px}'+
'#apcvk .vk-soc-h{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}'+
'#apcvk .vk-soc-h b{font:800 14px/1.2 Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--vk-ink)}'+
'#apcvk .vk-soc-h a{font:700 12.5px/1 Arial,sans-serif;color:var(--vk-blue);text-decoration:none;min-height:36px;display:inline-flex;align-items:center}'+
'#apcvk .vk-soc-h a:hover{text-decoration:underline}'+
'#apcvk .vk-ch-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}'+
'#apcvk .vk-ch{display:flex;align-items:center;gap:8px;min-height:46px;padding:8px 10px;border:1.5px solid var(--vk-line);border-left:4px solid var(--sc,#0469a8);border-radius:9px;background:var(--vk-paper);color:var(--vk-ink);text-decoration:none;transition:transform .12s,border-color .15s,background .15s}'+
'#apcvk .vk-ch:hover{transform:translateY(-1px);border-color:var(--sc,#0469a8);background:var(--vk-bg)}'+
'#apcvk .vk-ch svg{width:18px;height:18px;flex:none;color:var(--sc,#0469a8)}'+
'#apcvk .vk-ch span{min-width:0;flex:1}'+
'#apcvk .vk-ch strong{display:block;font:800 13px/1.15 Arial,sans-serif;color:var(--vk-ink)}'+
'#apcvk .vk-ch small{display:block;margin-top:2px;font:11.5px/1.25 Arial,sans-serif;color:var(--vk-mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'#apcvk .vk-utm{padding-top:9px;border-top:1px dashed var(--vk-line);display:grid;gap:7px}'+
'#apcvk .vk-utm-l{font:800 11.5px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--vk-mute)}'+
'#apcvk .vk-pills{display:flex;flex-wrap:wrap;gap:5px}'+
'#apcvk .vk-pill{min-height:36px;padding:4px 10px;border:1.5px solid var(--vk-line);border-radius:999px;background:var(--vk-paper);color:var(--vk-ink);font:700 12px/1 Arial,sans-serif;cursor:pointer;transition:all .15s}'+
'#apcvk .vk-pill[aria-pressed=true]{background:var(--vk-blue);border-color:var(--vk-blue);color:#fff}'+
'#apcvk .vk-cp-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}'+
'#apcvk .vk-cp{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:7px 14px;border:1.5px solid var(--vk-blue);border-radius:9px;background:var(--vk-bg);color:var(--vk-blue);font:800 13px/1 Arial,sans-serif;cursor:pointer;transition:background .15s,color .15s,border-color .15s}'+
'#apcvk .vk-cp:hover{background:var(--vk-blue);color:#fff}'+
'#apcvk .vk-cp.ok{border-color:var(--vk-ok);background:var(--vk-okbg);color:var(--vk-ok)}'+
'#apcvk .vk-cp svg{width:15px;height:15px;flex:none}'+
'#apcvk .vk-st{font:700 12.5px/1.3 Arial,sans-serif;color:var(--vk-ok)}'+
'#apcvk .vk-st:empty{display:none}'+
'#apcvk .vk-fb{display:flex;align-items:center;gap:6px}'+
'#apcvk .vk-fb[hidden]{display:none}'+
'#apcvk .vk-fb input{width:100%;min-height:42px;padding:6px 10px;border:1.5px solid var(--vk-line);border-radius:8px;background:var(--vk-paper);color:var(--vk-ink);font:14px Arial,sans-serif}'+
'@media(max-width:760px){#apcvk{padding:14px 12px 16px}#apcvk .vk-in{padding:12px;gap:12px}#apcvk .vk-steps{grid-template-columns:1fr}#apcvk .vk-ch-grid{grid-template-columns:1fr}#apcvk .vk-cp,#apcvk .vk-btn{width:100%;justify-content:center}#apcvk .vk-fb input{font-size:16px}}'+
'@media print{#apcvk{display:none!important}}';
document.head.appendChild(st);

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

function curLang(){
 if(window.APCLang&&window.APCLang.lang)return window.APCLang.lang;
 var q=(location.search.match(/[?&]lang=(vi|en|zh)\b/)||[])[1];
 if(q)return q;
 try{var s=localStorage.getItem('apc-lang');if(s==='vi'||s==='zh'||s==='en')return s}catch(e){}
 var hl=(document.documentElement.getAttribute('lang')||'en').slice(0,2).toLowerCase();
 return hl==='vi'||hl==='zh'?hl:'en';
}

function getYoutubeId(l){
 var meta=document.querySelector('meta[name="apc-youtube"]');
 if(meta&&meta.content)return meta.content.trim();
 var sc=document.querySelector('script[src*="apc-video-kit.js"][data-yt]');
 if(sc&&sc.dataset.yt)return sc.dataset.yt.trim();
 var entry=YOUTUBE_IDS[slug];
 if(!entry)return '';
 if(typeof entry==='string')return entry;
 return entry[l]||entry.en||entry.vi||'';
}

function existingVideo(){
 return document.querySelector('main video, section.tab video, header video');
}

function utmUrl(net,lang){
 var med=(net==='youtube_shorts'||net==='tiktok'||net==='instagram_reels')?'short_video':'social_video';
 var active=document.querySelector('nav.tabs button[aria-selected="true"]');
 var hash=(active&&active.dataset.tab)?'#'+active.dataset.tab:'';
 return BASE_URL+slug+'/?lang='+encodeURIComponent(lang)+'&utm_source='+encodeURIComponent(net)+'&utm_medium='+med+'&utm_campaign=apc_video_'+encodeURIComponent(slug.replace(/-/g,'_'))+hash;
}

function channelHref(net){
 var base=CHANNELS[net]||CHANNELS.youtube;
 var sep=base.indexOf('?')>=0?'&':'?';
 return base+sep+'utm_source=apc_explorers&utm_medium=page_video_kit&utm_campaign=apc_video_'+encodeURIComponent(slug.replace(/-/g,'_'))+'&utm_content='+encodeURIComponent(net);
}

function fallbackCopy(text){
 try{
  var ta=document.createElement('textarea');
  ta.value=text;
  ta.setAttribute('readonly','');
  ta.style.cssText='position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0';
  document.body.appendChild(ta);
  try{ta.focus({preventScroll:true})}catch(e){ta.focus()}
  ta.select();
  try{ta.setSelectionRange(0,text.length)}catch(e){}
  var ok=false;
  try{ok=!!document.execCommand('copy')}catch(e){ok=false}
  document.body.removeChild(ta);
  return ok;
 }catch(e){return false}
}

var YT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/></svg>';
var TT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4v11.5a3.5 3.5 0 1 1-2.5-3.35"/><path d="M14 4c1.2 2.4 3.2 3.8 6 4"/></svg>';
var IG_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>';
var LI_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 8v.1M12 16v-3.2a2 2 0 0 1 4 0V16M12 10.5V16"/></svg>';
var LINK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
var OK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

var box=document.createElement('aside');
box.id='apcvk';
box.setAttribute('translate','no');
box.className='notranslate';

var rmq=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
var curStep=0,paused=!!rmq.matches,stepTimer=null,utmNet='youtube',ytLoaded=false,cpTimer=null;

function attachLazyMediaFallback(root){
 /* Modern Web Guidance fallback: defer poster & preload via IntersectionObserver when native video loading="lazy" is unsupported */
 if(typeof HTMLMediaElement==='undefined'||Object.hasOwn(HTMLMediaElement.prototype,'loading')||!('IntersectionObserver' in window))return;
 var vids=root.querySelectorAll('video[loading="lazy"]');
 if(!vids.length)return;
 var io=new IntersectionObserver(function(entries,obs){
  entries.forEach(function(en){
   if(!en.isIntersecting)return;
   var v=en.target;
   if(v.dataset.poster){v.poster=v.dataset.poster;delete v.dataset.poster}
   if(v.dataset.preload){v.preload=v.dataset.preload;delete v.dataset.preload}
   var srcs=v.querySelectorAll('source[data-src]');
   srcs.forEach(function(s){s.src=s.dataset.src;delete s.dataset.src});
   if(srcs.length)v.load();
   obs.unobserve(v);
  });
 },{rootMargin:'200px 0px'});
 vids.forEach(function(v){
  if(v.hasAttribute('poster')){v.dataset.poster=v.getAttribute('poster');v.removeAttribute('poster')}
  var src=v.querySelector('source[src]');
  if(src){src.dataset.src=src.getAttribute('src');src.removeAttribute('src')}
  io.observe(v);
 });
}

function paintStep(){
 var steps=box.querySelectorAll('.vk-step'),bar=box.querySelector('.vk-prog i');
 steps.forEach(function(b,i){b.classList.toggle('on',i===curStep)});
 if(bar)bar.style.transform='scaleX('+((curStep+1)/3)+')';
}

function startTimer(){
 clearInterval(stepTimer);
 if(!paused)stepTimer=setInterval(function(){curStep=(curStep+1)%3;paintStep()},3400);
}

function render(){
 var l=curLang(),u=UI[l]||UI.en;
 box.setAttribute('aria-label',u.aria);
 box.classList.toggle('apcvk-zh',l==='zh');
 box.classList.toggle('paused',paused);

 var ytId=getYoutubeId(l);
 var hasInline=!!existingVideo();
 var hasLocal=!hasInline&&!!LOCAL_VIDEOS[slug];
 var inFrame=window.self!==window.top;
 var hubHref='../'+((l==='vi'||l==='zh')?'?lang='+l:'');

 var mediaHtml='';
 if(ytId){
  if(ytLoaded){
   mediaHtml='<div class="vk-media">'+
    '<div class="vk-yt-frame"><iframe loading="lazy" width="1280" height="720" src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(ytId)+'?rel=0&amp;modestbranding=1&amp;autoplay=1" title="'+esc(u.title)+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'+
    '<div class="vk-yt-bar"><span>'+(inFrame?esc(u.ytIframeHint):esc(u.vidCap))+'</span><div style="display:flex;gap:6px;flex-wrap:wrap"><a href="https://www.youtube.com/watch?v='+encodeURIComponent(ytId)+'" target="_blank" rel="noopener noreferrer">'+esc(u.ytOpen)+'</a><button type="button" id="vk-yt-close">'+esc(u.ytBack)+'</button></div></div>'+
   '</div>';
  }else{
   mediaHtml='<div class="vk-media"><div class="vk-yt-fac">'+
    '<button type="button" class="vk-yt-play" id="vk-yt-load">▶ '+esc(u.ytWatch)+'</button>'+
    '<div class="vk-yt-meta"><a href="https://www.youtube.com/watch?v='+encodeURIComponent(ytId)+'" target="_blank" rel="noopener noreferrer">'+esc(u.ytOpen)+'</a>'+(inFrame?'<span>· '+esc(u.ytIframeHint)+'</span>':'')+'</div>'+
   '</div></div>';
  }
 }else if(hasLocal){
  mediaHtml='<div class="vk-media"><div class="vk-vidbox">'+
   '<video controls loading="lazy" preload="none" playsinline muted width="1280" height="720" poster="video/poster-'+l+'.jpg" aria-label="'+esc(u.title)+'"><source src="video/overview-'+l+'.mp4" type="video/mp4"></video>'+
   '<p>'+esc(u.vidCap)+'</p></div></div>';
 }else if(hasInline){
  mediaHtml='<div class="vk-inline-bar"><span>▶ '+esc(u.vidReady)+'</span><button type="button" class="vk-btn" id="vk-jump">'+esc(u.vidJump)+'</button></div>';
 }

 box.innerHTML='<div class="vk-in">'+
  '<div class="vk-col">'+
   '<div class="vk-head">'+
    '<div><span class="vk-ey">'+esc(u.eyebrow)+'</span><h2>'+esc(u.title)+'</h2></div>'+
    '<button type="button" class="vk-ctl" id="vk-toggle">'+esc(paused?u.play:u.pause)+'</button>'+
   '</div>'+
   '<p class="vk-sub">'+esc(u.sub)+'</p>'+
   mediaHtml+
   '<div class="vk-prog" aria-hidden="true"><i></i></div>'+
   '<div class="vk-steps" role="group" aria-label="'+esc(u.eyebrow)+'">'+
    '<button type="button" class="vk-step" data-s="0"><i>'+esc(u.step1Tag)+'</i><b>'+esc(u.step1Title)+'</b><small>'+esc(u.step1Desc)+'</small></button>'+
    '<button type="button" class="vk-step" data-s="1"><i>'+esc(u.step2Tag)+'</i><b>'+esc(u.step2Title)+'</b><small>'+esc(u.step2Desc)+'</small></button>'+
    '<button type="button" class="vk-step" data-s="2"><i>'+esc(u.step3Tag)+'</i><b>'+esc(u.step3Title)+'</b><small>'+esc(u.step3Desc)+'</small></button>'+
   '</div>'+
  '</div>'+
  '<div class="vk-soc">'+
   '<div class="vk-soc-h"><b>'+esc(u.channelsTitle)+'</b><a href="'+esc(hubHref)+'">'+esc(u.allHub)+'</a></div>'+
   '<div class="vk-ch-grid">'+
    '<a class="vk-ch" href="'+esc(channelHref('youtube'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#c8191e">'+YT_SVG+'<span><strong>YouTube</strong><small>'+esc(u.ytSub)+'</small></span></a>'+
    '<a class="vk-ch" href="'+esc(channelHref('tiktok'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#0469a8">'+TT_SVG+'<span><strong>TikTok / Shorts</strong><small>'+esc(u.ttSub)+'</small></span></a>'+
    '<a class="vk-ch" href="'+esc(channelHref('reels'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#b45f06">'+IG_SVG+'<span><strong>Instagram / Reels</strong><small>'+esc(u.igSub)+'</small></span></a>'+
    '<a class="vk-ch" href="'+esc(channelHref('linkedin'))+'" target="_blank" rel="noopener noreferrer" style="--sc:#1d6b3f">'+LI_SVG+'<span><strong>LinkedIn</strong><small>'+esc(u.liSub)+'</small></span></a>'+
   '</div>'+
   '<div class="vk-utm">'+
    '<span class="vk-utm-l">'+esc(u.utmLabel)+'</span>'+
    '<div class="vk-pills" role="group" aria-label="UTM platform">'+
     '<button type="button" class="vk-pill" data-net="youtube" aria-pressed="'+(utmNet==='youtube'?'true':'false')+'">YouTube</button>'+
     '<button type="button" class="vk-pill" data-net="youtube_shorts" aria-pressed="'+(utmNet==='youtube_shorts'?'true':'false')+'">Shorts</button>'+
     '<button type="button" class="vk-pill" data-net="tiktok" aria-pressed="'+(utmNet==='tiktok'?'true':'false')+'">TikTok</button>'+
     '<button type="button" class="vk-pill" data-net="instagram_reels" aria-pressed="'+(utmNet==='instagram_reels'?'true':'false')+'">Reels</button>'+
     '<button type="button" class="vk-pill" data-net="linkedin" aria-pressed="'+(utmNet==='linkedin'?'true':'false')+'">LinkedIn</button>'+
    '</div>'+
    '<div class="vk-cp-row">'+
     '<button type="button" class="vk-cp" id="vk-cp">'+LINK_SVG+'<span>'+esc(u.copyUtm)+'</span></button>'+
     '<span class="vk-st" id="vk-st" role="status" aria-live="polite"></span>'+
    '</div>'+
    '<div class="vk-fb" id="vk-fb" hidden><input type="text" readonly aria-label="UTM URL"></div>'+
   '</div>'+
  '</div>'+
 '</div>';

 paintStep();
 attachLazyMediaFallback(box);

 var tog=box.querySelector('#vk-toggle');
 if(tog)tog.addEventListener('click',function(){
  paused=!paused;
  box.classList.toggle('paused',paused);
  var cu=UI[curLang()]||UI.en;
  tog.textContent=paused?cu.play:cu.pause;
  if(paused)clearInterval(stepTimer);else startTimer();
 });

 box.querySelectorAll('.vk-step').forEach(function(b,i){
  b.addEventListener('click',function(){curStep=i;paintStep();if(!paused)startTimer()});
 });

 var ytLoadBtn=box.querySelector('#vk-yt-load');
 if(ytLoadBtn)ytLoadBtn.addEventListener('click',function(){ytLoaded=true;render()});
 var ytCloseBtn=box.querySelector('#vk-yt-close');
 if(ytCloseBtn)ytCloseBtn.addEventListener('click',function(){ytLoaded=false;render()});

 var jumpBtn=box.querySelector('#vk-jump');
 if(jumpBtn)jumpBtn.addEventListener('click',function(){
  var v=existingVideo();
  if(!v)return;
  var sec=v.closest&&v.closest('section.tab');
  if(sec&&sec.id){
   var tb=document.querySelector('nav.tabs button[data-tab="'+sec.id+'"]');
   if(tb&&tb.getAttribute('aria-selected')!=='true')tb.click();
  }
  setTimeout(function(){try{v.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){v.scrollIntoView()}},60);
 });

 box.querySelectorAll('.vk-pill').forEach(function(p){
  p.addEventListener('click',function(){
   utmNet=p.dataset.net;
   box.querySelectorAll('.vk-pill').forEach(function(x){x.setAttribute('aria-pressed',x===p?'true':'false')});
  });
 });

 var cpBtn=box.querySelector('#vk-cp'),stEl=box.querySelector('#vk-st'),fbWrap=box.querySelector('#vk-fb');
 function showOk(cu){
  clearTimeout(cpTimer);
  cpBtn.classList.add('ok');
  cpBtn.innerHTML=OK_SVG+'<span>'+esc(cu.copied)+'</span>';
  stEl.textContent=cu.copied;
  cpTimer=setTimeout(function(){
   var ul=UI[curLang()]||UI.en;
   cpBtn.classList.remove('ok');
   cpBtn.innerHTML=LINK_SVG+'<span>'+esc(ul.copyUtm)+'</span>';
   stEl.textContent='';
  },2600);
 }
 function showMan(url,cu){
  fbWrap.hidden=false;
  var inp=fbWrap.querySelector('input');
  inp.value=url;
  try{inp.focus({preventScroll:true})}catch(e){inp.focus()}
  inp.select();
  stEl.textContent=cu.manual;
 }
 if(cpBtn)cpBtn.addEventListener('click',function(){
  var cl=curLang(),cu=UI[cl]||UI.en,url=utmUrl(utmNet,cl);
  fbWrap.hidden=true;
  if(window.self!==window.top&&fallbackCopy(url)){showOk(cu);return}
  if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
   try{
    var p=navigator.clipboard.writeText(url);
    if(p&&typeof p.then==='function'){
     p.then(function(){showOk(cu)}).catch(function(){
      if(fallbackCopy(url))showOk(cu);else showMan(url,cu);
     });
     return;
    }
   }catch(e){}
  }
  if(fallbackCopy(url))showOk(cu);else showMan(url,cu);
 });
}

function mount(){
 var target=document.getElementById('apcrel')||document.querySelector('body > footer:not(#apcfoot)')||document.getElementById('apcfoot')||document.querySelector('footer');
 if(target&&target.parentNode)target.parentNode.insertBefore(box,target);
 else document.body.appendChild(box);
}

render();
mount();
startTimer();

if(rmq.addEventListener){
 rmq.addEventListener('change',function(e){
  if(e.matches){
   paused=true;clearInterval(stepTimer);
   box.classList.add('paused');
   var tog=box.querySelector('#vk-toggle'),cu=UI[curLang()]||UI.en;
   if(tog)tog.textContent=cu.play;
  }
 });
}

var lastLang=curLang();
function syncLang(){var l=curLang();if(l!==lastLang){lastLang=l;render()}}
document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('.apclang')){setTimeout(syncLang,60);setTimeout(syncLang,280)}});
if(window.MutationObserver){
 new MutationObserver(syncLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
setTimeout(syncLang,250);
setTimeout(syncLang,800);

window.APCVideoKit={version:'1.0.0',slug:slug,channels:CHANNELS,youtubeIds:YOUTUBE_IDS,getUtmUrl:function(net,l){return utmUrl(net||'youtube',l||curLang())}};
})();
