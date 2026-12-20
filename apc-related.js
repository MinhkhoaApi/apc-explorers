/* APC explorers: Related topics strip + Quick copy-link pill for core pages.
   Standalone module (does not alter apc-nav.js / apc-lang.js / apc.css).
   Renders right before <footer>, preserves ?lang=vi / ?lang=zh on links, and
   uses a 3-tier zero-error clipboard fallback safe inside Google Sites iframes. */
(function(){
if(window.APCRelated||!document.body)return;window.APCRelated=1;

var slug=(location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/)||[])[1]||'';
var MAP={
 far:['density','parking','unit-design'],
 fire:['staircase','parking','far'],
 parking:['far','fire','density'],
 'unit-design':['far','staircase','fire'],
 staircase:['fire','unit-design','parking'],
 density:['far','setback','parking']
};
var rel=MAP[slug];
if(!rel||!rel.length)return;

var COLORS={
 far:'#0469a8',density:'#0469a8',setback:'#0469a8',parking:'#0469a8',
 fire:'#c8191e',staircase:'#c8191e','unit-design':'#b45f06'
};
var ICONS={
 far:'<path d="M5 21V9h14v12M8 21V5h8v4M5 13h14M5 17h14M3 21h18"/>',
 density:'<rect x="3" y="3" width="18" height="18"/><rect x="6" y="6" width="7" height="7"/><path d="M15 15h3v3"/>',
 setback:'<path d="M3 3v18M21 3v18"/><rect x="8" y="7" width="8" height="10"/><path d="M3 12h5M16 12h5"/>',
 parking:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
 fire:'<path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-12-2 2-3 4-3 6-1-1-2-2-2-4-2 2-4 5-4 10 0 4 3 7 7 7z"/>',
 staircase:'<path d="M3 21h4v-4h4v-4h4V9h4V5h2"/><path d="M3 21V17"/>',
 'unit-design':'<rect x="3" y="4" width="18" height="16"/><path d="M12 4v7H3M12 15v5M16 11h5"/>'
};
var TOPICS={
 far:{
  en:['Flexible FAR','Floor area ratio · TOD · bonus FAR · QCVN 01:2026'],
  vi:['Hệ số sử dụng đất (FAR)','FAR linh hoạt · TOD · thưởng sàn · QCVN 01:2026'],
  zh:['弹性容积率 (FAR)','容积率 · TOD 奖励 · QCVN 01:2026']
 },
 density:{
  en:['Building density','Net vs gross density · interpolation · QCVN 01:2026'],
  vi:['Mật độ xây dựng','Mật độ thuần & gộp · nội suy · QCVN 01:2026'],
  zh:['建筑密度','净密度与毛密度 · 内插计算 · QCVN 01:2026']
 },
 setback:{
  en:['Building setback','Red line · construction line · balcony projections'],
  vi:['Khoảng lùi công trình','Chỉ giới đường đỏ · CGXD · độ vươn ban công'],
  zh:['建筑退线','道路红线 · 建筑控制线 · 阳台外挑']
 },
 parking:{
  en:['Parking design','Car & motorbike bays · ramps · EV · QCVN 07-11'],
  vi:['Thiết kế bãi đỗ xe','Ô đỗ xe · ram dốc · sạc xe điện EV · QCVN 07-11'],
  zh:['停车设计','汽车与摩托车位 · 坡道 · EV 充电位']
 },
 fire:{
  en:['Fire protection','Escape routes · compartments · QCVN 06:2022'],
  vi:['Phòng cháy chữa cháy','Lối thoát nạn · khoang cháy · QCVN 06:2022'],
  zh:['消防设计','疏散路径 · 防火分区 · QCVN 06:2022']
 },
 staircase:{
  en:['Staircase & fire exits','Step calculator · exit widths · smokeproof stairs'],
  vi:['Cầu thang & thang thoát hiểm','Tính bậc thang · bề rộng thoát nạn · buồng thang'],
  zh:['楼梯与疏散楼梯','踏步计算 · 疏散宽度 · 防烟楼梯间']
 },
 'unit-design':{
  en:['Apartment unit standard','Unit plans · NFA area · M&E points · QCVN 04'],
  vi:['Tiêu chuẩn căn hộ chung cư','Mặt bằng căn hộ · diện tích thông thủy · QCVN 04'],
  zh:['住宅公寓户型标准','户型平面 · 套内面积 · 机电点位 · QCVN 04']
 }
};
var UI={
 en:{
  title:'Related topics',
  sub:'Continue exploring connected Vietnamese rules and calculators',
  copy:'Copy link',
  copied:'Link copied',
  manual:'Select & press Ctrl+C',
  aria:'Related topics and quick share',
  open:'Open'
 },
 vi:{
  title:'Xem thêm chủ đề liên quan',
  sub:'Tiếp tục tra cứu các quy chuẩn và công cụ tính liên kết',
  copy:'Sao chép link',
  copied:'Đã sao chép liên kết',
  manual:'Chọn và nhấn Ctrl+C',
  aria:'Chủ đề liên quan và sao chép liên kết',
  open:'Mở'
 },
 zh:{
  title:'延伸阅读 · 相关主题',
  sub:'继续查阅相关越南建筑规范与计算工具',
  copy:'复制链接',
  copied:'已复制链接',
  manual:'选中并按 Ctrl+C 复制',
  aria:'相关主题与快速分享',
  open:'打开'
 }
};

var st=document.createElement('style');st.id='apcrel-css';st.textContent=
'#apcrel{clear:both;margin:26px 0 0;padding:18px clamp(14px,3vw,48px) 22px;border-top:2px solid var(--line,#d5dde3);background:var(--paper,#f6f8fa);color:var(--ink,#14181f);font-family:Arial,Helvetica,sans-serif;box-sizing:border-box}'+
'#apcrel *{box-sizing:border-box;min-width:0}'+
'#apcrel .apcr-in{max-width:1280px;margin:0 auto;display:grid;gap:12px}'+
'#apcrel .apcr-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px}'+
'#apcrel .apcr-t h2{margin:0;font:800 17px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--ink,#14181f)}'+
'#apcrel .apcr-t p{margin:3px 0 0;font:italic 13.5px/1.4 Arial,sans-serif;color:var(--mute,#56606d)}'+
'#apcrel .apcr-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px}'+
'#apcrel .apcr-cp{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:6px 14px;border:1.5px solid var(--line,#d5dde3);border-radius:999px;background:var(--bg,#ffffff);color:var(--ink,#14181f);font:700 13.5px/1 Arial,sans-serif;cursor:pointer;transition:border-color .15s,color .15s,background .15s}'+
'#apcrel .apcr-cp:hover{border-color:var(--blue,#0469a8);color:var(--blue,#0469a8)}'+
'#apcrel .apcr-cp:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'#apcrel .apcr-cp.ok{border-color:#1d6b3f;color:#1d6b3f;background:#e6f6ec}'+
'#apcrel .apcr-cp svg{width:16px;height:16px;flex:none}'+
'#apcrel .apcr-st{font:700 13px/1.3 Arial,sans-serif;color:#1d6b3f;min-height:1em}'+
'#apcrel .apcr-st:empty{display:none}'+
'#apcrel .apcr-fb{display:flex;align-items:center;gap:6px;width:100%;max-width:460px}'+
'#apcrel .apcr-fb[hidden]{display:none}'+
'#apcrel .apcr-fb input{flex:1;min-width:0;min-height:38px;padding:6px 10px;border:1.5px solid var(--line,#d5dde3);border-radius:8px;background:var(--bg,#ffffff);color:var(--ink,#14181f);font:13px Arial,sans-serif}'+
'#apcrel .apcr-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}'+
'#apcrel .apcr-card{display:flex;align-items:center;gap:12px;padding:12px 14px;min-height:66px;border:1.5px solid var(--line,#d5dde3);border-left:5px solid var(--rc,#0469a8);border-radius:12px;background:var(--bg,#ffffff);color:var(--ink,#14181f);text-decoration:none;box-shadow:0 1px 3px rgba(0,0,0,.05);transition:transform .12s,box-shadow .12s,border-color .12s}'+
'#apcrel .apcr-card:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(0,0,0,.09);border-color:var(--rc,#0469a8)}'+
'#apcrel .apcr-card:focus-visible{outline:3px solid #e0782a;outline-offset:2px}'+
'#apcrel .apcr-ic{width:38px;height:38px;padding:7px;border-radius:10px;flex:none;background:var(--paper,#f6f8fa);color:var(--rc,#0469a8);border:1px solid var(--line,#d5dde3)}'+
'#apcrel .apcr-meta{flex:1;min-width:0}'+
'#apcrel .apcr-meta b{display:block;font:800 14.5px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em;color:var(--ink,#14181f)}'+
'#apcrel .apcr-meta small{display:block;margin-top:3px;font:italic 12.5px/1.35 Arial,sans-serif;color:var(--mute,#56606d)}'+
'#apcrel .apcr-go{flex:none;font:800 18px Arial,sans-serif;color:var(--rc,#0469a8)}'+
'#apcrel.apcr-zh *{font-style:normal!important}'+
'@media(max-width:760px){#apcrel{padding:14px 12px 18px}#apcrel .apcr-grid{grid-template-columns:1fr;gap:8px}#apcrel .apcr-card{padding:11px 12px;min-height:58px}#apcrel .apcr-t h2{font-size:15.5px}#apcrel .apcr-t p{font-size:12.5px}}'+
'@media print{#apcrel{display:none!important}}';
document.head.appendChild(st);

function curLang(){
 if(window.APCLang&&window.APCLang.lang)return window.APCLang.lang;
 var q=(location.search.match(/[?&]lang=(vi|en|zh)\b/)||[])[1];
 if(q)return q;
 try{var s=localStorage.getItem('apc-lang');if(s==='vi'||s==='zh'||s==='en')return s}catch(e){}
 var hl=(document.documentElement.getAttribute('lang')||'en').slice(0,2).toLowerCase();
 return hl==='vi'||hl==='zh'?hl:'en';
}

function linkHref(targetSlug,lang){
 var hasQ=/[?&]lang=(vi|en|zh)\b/.test(location.search);
 var q=(lang==='vi'||lang==='zh')?'?lang='+lang:(hasQ?'?lang=en':'');
 return '../'+targetSlug+'/'+q;
}

function shareUrl(lang){
 var base=location.origin+location.pathname;
 var hasQ=/[?&]lang=(vi|en|zh)\b/.test(location.search);
 var q=(lang==='vi'||lang==='zh')?'?lang='+lang:(hasQ?'?lang=en':'');
 var h=location.hash;
 if(!h){
  var active=document.querySelector('nav.tabs button[aria-selected="true"]');
  if(active&&active.dataset.tab)h='#'+active.dataset.tab;
 }
 return base+q+(h||'');
}

var LINK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
var OK_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

var box=document.createElement('aside');
box.id='apcrel';
box.setAttribute('translate','no');
box.className='notranslate';

var copyTimer=null;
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

function showCopied(btn,stEl,u){
 clearTimeout(copyTimer);
 btn.classList.add('ok');
 btn.innerHTML=OK_SVG+'<span>'+u.copied+'</span>';
 stEl.textContent=u.copied;
 copyTimer=setTimeout(function(){
  var ul=UI[curLang()]||UI.en;
  btn.classList.remove('ok');
  btn.innerHTML=LINK_SVG+'<span>'+ul.copy+'</span>';
  stEl.textContent='';
 },2600);
}

function showManual(fbWrap,stEl,url,u){
 fbWrap.hidden=false;
 var inp=fbWrap.querySelector('input');
 inp.value=url;
 try{inp.focus({preventScroll:true})}catch(e){inp.focus()}
 inp.select();
 stEl.textContent=u.manual;
}

function render(){
 var l=curLang(),u=UI[l]||UI.en;
 box.setAttribute('aria-label',u.aria);
 box.classList.toggle('apcr-zh',l==='zh');
 var cards=rel.map(function(s){
  var info=(TOPICS[s]&&(TOPICS[s][l]||TOPICS[s].en))||[s,''];
  var col=COLORS[s]||'#0469a8',ic=ICONS[s]||'';
  return '<a class="apcr-card" href="'+linkHref(s,l)+'" data-rel="'+s+'" style="--rc:'+col+'">'+
   '<svg class="apcr-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ic+'</svg>'+
   '<span class="apcr-meta"><b>'+info[0]+'</b><small>'+info[1]+'</small></span>'+
   '<span class="apcr-go" aria-hidden="true">→</span></a>';
 }).join('');
 box.innerHTML='<div class="apcr-in">'+
  '<div class="apcr-head">'+
   '<div class="apcr-t"><h2>'+u.title+'</h2><p>'+u.sub+'</p></div>'+
   '<div class="apcr-act">'+
    '<button type="button" class="apcr-cp" id="apcr-cp">'+LINK_SVG+'<span>'+u.copy+'</span></button>'+
    '<span class="apcr-st" id="apcr-st" role="status" aria-live="polite"></span>'+
   '</div>'+
  '</div>'+
  '<div class="apcr-fb" id="apcr-fb" hidden><input type="text" readonly aria-label="URL"></div>'+
  '<div class="apcr-grid">'+cards+'</div>'+
 '</div>';

 var btn=box.querySelector('#apcr-cp'),stEl=box.querySelector('#apcr-st'),fbWrap=box.querySelector('#apcr-fb');
 btn.addEventListener('click',function(){
  var cl=curLang(),cu=UI[cl]||UI.en,url=shareUrl(cl);
  fbWrap.hidden=true;
  /* Inside a cross-origin iframe (Google Sites), try synchronous execCommand first while user gesture is active to avoid Permissions-Policy errors */
  if(window.self!==window.top&&fallbackCopy(url)){showCopied(btn,stEl,cu);return}
  if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
   try{
    var p=navigator.clipboard.writeText(url);
    if(p&&typeof p.then==='function'){
     p.then(function(){showCopied(btn,stEl,cu)}).catch(function(){
      if(fallbackCopy(url))showCopied(btn,stEl,cu);else showManual(fbWrap,stEl,url,cu);
     });
     return;
    }
   }catch(e){}
  }
  if(fallbackCopy(url))showCopied(btn,stEl,cu);else showManual(fbWrap,stEl,url,cu);
 });
}

function mount(){
 var target=document.querySelector('body > footer:not(#apcfoot)')||document.getElementById('apcfoot')||document.querySelector('footer');
 if(target&&target.parentNode)target.parentNode.insertBefore(box,target);
 else document.body.appendChild(box);
}

render();
mount();

/* Keep language synced when user switches EN | VI | 中文 via apc-lang.js */
var lastLang=curLang();
function syncLang(){var l=curLang();if(l!==lastLang){lastLang=l;render()}}
document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('.apclang')){setTimeout(syncLang,60);setTimeout(syncLang,280)}});
if(window.MutationObserver){
 new MutationObserver(syncLang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
}
setTimeout(syncLang,250);
setTimeout(syncLang,800);
})();
