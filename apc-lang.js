/* APC explorers: English / Vietnamese switch shared by every page (see STYLE.md, "Language").
   Loaded by apc-nav.js (pages without it load ../apc-lang.js directly). Pages are written in English;
   the Vietnamese text of a page lives next to it in vi.json: {"English text": "Tiếng Việt", ...}.
   - A key without "<" matches one text node (whitespace collapsed), or an attribute (title, placeholder, aria-label, alt).
   - A key with "<" matches the inner HTML of one element that holds only inline markup, so word order can change.
   - {0}, {1}… in a key match a number (calculator results), {*0} any text; the value repeats them where Vietnamese needs them.
   Shared words (menu bar, next card, footer, topic names) are in COMMON below. Make or update a page's vi.json with tools/vi-extract.js.
   The choice is kept for every page (localStorage) and can be forced in a link or embed: ?lang=vi or ?lang=en. */
(function(){
if(window.APCLang||!document.body)return;
var KEY='apc-lang';
var COMMON={
 'Next · {0}':'Tiếp theo · {0}','{*0} →':'{*0} →','Section {0} of {1} done':'Đã xong mục {0}/{1}',
 'You finished this page · next topic':'Bạn đã xem hết trang · chủ đề tiếp theo','Open the next explorer in the series.':'Mở trang tra cứu tiếp theo trong bộ.',
 '↑ Back to top':'↑ Lên đầu trang','⟲ Back to section 01':'⟲ Về mục 01','⌂ All topics':'⌂ Tất cả chủ đề',
 'Menu':'Danh mục','Next section':'Mục sau','Previous section':'Mục trước','What next':'Tiếp theo','Sections':'Các mục','Back to top':'Lên đầu trang','↑ Top':'↑ Đầu trang','<b>↑</b>Top':'<b>↑</b>Lên','↑':'↑',
 'CONSTRUCTION PERMIT CONSULTING':'TƯ VẤN XIN PHÉP XÂY DỰNG','Address:':'Địa chỉ:','Hotline /':'Hotline /','Website:':'Website:',
 '27 Street No. 2, Binh Dong Ward, Ho Chi Minh City':'27 Đường số 2, Phường Bình Đông, TP. Hồ Chí Minh',
 'Home Page':'Trang chủ','Featured Portfolio':'Dự án tiêu biểu','Insights & News':'Góc nhìn & tin tức',
 '© 2026 APC Design Consultant. All Rights Reserved.':'© 2026 APC Design Consultant. Bảo lưu mọi quyền.',
 'Self-test':'Tự kiểm tra','Source check':'Kiểm tra nguồn','Sources':'Nguồn','Verify':'Cần kiểm tra',
 /* topic names (apc-nav.js PAGES, hub cards) */
 'Project execution guidelines':'Hướng dẫn triển khai dự án','Architecture design':'Thiết kế kiến trúc','Vietnam building setback':'Khoảng lùi công trình tại Việt Nam',
 'Vietnam building density':'Mật độ xây dựng tại Việt Nam','Vietnam flexible FAR':'Hệ số sử dụng đất (FAR) linh hoạt','Natural ventilation and orientation':'Thông gió tự nhiên và hướng nhà',
 'Building components':'Cấu kiện công trình','Civil engineering':'Kỹ thuật xây dựng','Flat slab design':'Thiết kế sàn phẳng','Foundation design':'Thiết kế móng',
 'Isolated footing design':'Thiết kế móng đơn','Vietnam apartment unit':'Căn hộ chung cư tại Việt Nam','Kitchen design':'Thiết kế bếp','Vietnam low-rise building':'Nhà thấp tầng tại Việt Nam',
 'Toilet and bathroom design':'Thiết kế vệ sinh và phòng tắm','Site plan and site analysis':'Tổng mặt bằng và phân tích hiện trạng','Parking design':'Thiết kế bãi đỗ xe',
 'Urban master planning':'Quy hoạch đô thị','Basement design':'Thiết kế tầng hầm','Fire protection design':'Thiết kế phòng cháy chữa cháy','Refuge floor and refuge area':'Tầng lánh nạn và gian lánh nạn',
 'Architectural lighting design':'Thiết kế chiếu sáng kiến trúc','Architectural acoustics':'Âm học kiến trúc','Architectural styles':'Phong cách kiến trúc','High-rise residential':'Nhà ở cao tầng',
 'Amenities design':'Thiết kế tiện ích','Architectural materials':'Vật liệu kiến trúc','Landscape utilities':'Tiện ích cảnh quan','Landscape design':'Thiết kế cảnh quan','Landscape elements':'Thành phần cảnh quan',
 'Green roof design':'Thiết kế mái xanh','Garden types':'Các loại sân vườn','Plants and trees':'Cây xanh','Water features':'Mặt nước cảnh quan','Facade design':'Thiết kế mặt đứng',
 'Door and window overhang':'Ô văng cửa đi và cửa sổ','Building thermal transfer & envelope design':'Truyền nhiệt và thiết kế vỏ công trình','Heat transfer in buildings':'Truyền nhiệt trong công trình',
 'Window design':'Thiết kế cửa sổ','Microclimate design':'Thiết kế vi khí hậu','Sustainable architecture & green building':'Kiến trúc bền vững & công trình xanh','Sustainable design':'Thiết kế bền vững',
 'Office building design':'Thiết kế tòa nhà văn phòng','Podium design':'Thiết kế khối đế','Resort design':'Thiết kế khu nghỉ dưỡng','Architectural space':'Không gian kiến trúc','Retail':'Thương mại bán lẻ',
 'Hospital building design & healthcare architecture':'Thiết kế bệnh viện & kiến trúc y tế','Education & school building design':'Thiết kế trường học & công trình giáo dục',
 'Social housing & high-density residential design':'Nhà ở xã hội & nhà ở mật độ cao','Staircase design and fire exit stairs':'Thiết kế cầu thang và thang thoát hiểm','Elevator design guide':'Hướng dẫn thiết kế thang máy'
};
var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1,CODE:1,PRE:1,INPUT:1,SELECT:0,TEMPLATE:1};
var ATTRS=['title','placeholder','aria-label','alt'];
var me=document.currentScript||[].slice.call(document.scripts).filter(function(s){return /apc-lang\.js/.test(s.src)})[0];
var base=me&&me.src?me.src.replace(/apc-lang\.js([?#].*)?$/,''):'../';
var pageDir=location.href.replace(/[?#].*$/,'').replace(/[^\/]*$/,'');
var dictUrl=(pageDir===base?base+'hub/':pageDir)+'vi.json';
var D={},P=[],plainD=null,pageDict=false,loaded=false,lang='en',busy=false,obs=null;
var origT=new Map(),origH=new Map(),origA=new Map();
function norm(s){return String(s).replace(/\s+/g,' ').trim()}
function addDict(o){for(var k in o){if(k.charAt(0)==='_'||typeof o[k]!=='string'||!o[k])continue;var n=norm(k);D[n]=o[k];
 if(/\{\*?\d\}/.test(n)){var re=n.split(/\{\*?\d\}/).map(function(x){return x.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')}),ph=n.match(/\{\*?\d\}/g);re=re.reduce(function(a,x,i){return a+(i?(ph[i-1].charAt(1)==='*'?'(.*?)':'([-+−]?\\d[\\d.,]*)'):'')+x},'');P.push([new RegExp('^'+re+'$'),o[k],(n.match(/\{\*?\d\}/g)||[]).map(function(x){return +x.replace(/\D/g,'')})])}}plainD=null}
addDict(COMMON);
function plain(h){if(h.indexOf('<')<0&&h.indexOf('&')<0)return h;var t=document.createElement('template');t.innerHTML=h;return norm(t.content.textContent)}
function look(k){if(!k||!/[A-Za-z]/.test(k))return null;if(Object.prototype.hasOwnProperty.call(D,k))return D[k];
 for(var i=0;i<P.length;i++){var m=k.match(P[i][0]);if(m){var v=P[i][1],ix=P[i][2];return v.replace(/\{\*?(\d)\}/g,function(_,d){var c=m[ix.indexOf(+d)+1],r=/[A-Za-z]/.test(c)&&c!==k?look(norm(c)):null;return r==null?c:r})}}
 /* teasers cut by apc-nav.js: "first words…" */
 if(/…$/.test(k)&&k.length>20){var b=k.slice(0,-1);if(!plainD){plainD=[];for(var x in D)plainD.push([plain(x),D[x]])}
  for(var j=0;j<plainD.length;j++)if(plainD[j][0].indexOf(b)===0){var t=plain(plainD[j][1]);return t.length>130?t.slice(0,127).replace(/\s+\S*$/,'')+'…':t}}
 return null}
function skip(el){for(var e=el;e&&e!==document.body;e=e.parentNode){if(e.nodeType!==1)continue;if(SKIP[e.tagName]||e.classList.contains('apclang')||e.classList.contains('notranslate')||e.getAttribute('translate')==='no')return true}return false}
function mixed(el){for(var c=el.firstChild;c;c=c.nextSibling)if(c.nodeType===3&&/\S/.test(c.nodeValue))return true;return false}
function simple(el){/* inline-only content, nothing a page script may hold on to */
 return !el.querySelector('[id],input,select,textarea,button,svg,canvas,img,video,iframe,script,style,p,div,ul,ol,li,table,section,h1,h2,h3,h4,h5,h6,figure,details')}
function tText(n){var v=n.nodeValue,k=norm(v);if(!k)return;var o=origT.get(n);
 if(o&&o.set===v)return; /* ours already */
 var t=look(k);if(t==null)return;var lead=v.match(/^\s*/)[0],tail=v.match(/\s*$/)[0];var nv=lead+t+tail;
 origT.set(n,{orig:v,set:nv});n.nodeValue=nv}
function tAttr(el){for(var i=0;i<ATTRS.length;i++){var a=ATTRS[i],v=el.getAttribute(a);if(!v)continue;var r=origA.get(el)||{};if(r[a]&&r[a].set===v)continue;var t=look(norm(v));if(t==null)continue;r[a]={orig:v,set:t};origA.set(el,r);el.setAttribute(a,t)}}
function walk(node){
 if(node.nodeType===3){tText(node);return}
 if(node.nodeType===1&&(node.tagName==='INPUT'||node.tagName==='TEXTAREA')){tAttr(node);return}
 if(node.nodeType!==1||SKIP[node.tagName]||node.classList.contains('apclang')||node.classList.contains('notranslate')||node.getAttribute('translate')==='no')return;
 tAttr(node);
 if(node.firstElementChild&&mixed(node)&&node.namespaceURI==='http://www.w3.org/1999/xhtml'&&node.innerHTML.length<4000){var o=origH.get(node);
  if(o&&o.set===node.innerHTML)return;
  var k=norm(node.innerHTML),tv=k.indexOf('<')>=0&&simple(node)?look(k):null;
  /* search highlights: <b>Stair<mark>case</mark></b> → translate the plain text, highlight dropped */
  if(tv==null&&![].some.call(node.children,function(c){return c.tagName!=='MARK'})){tv=look(norm(node.textContent));if(tv!=null)tv=tv.replace(/[&<]/g,function(c){return c==='&'?'&amp;':'&lt;'})}if(tv!=null){origH.set(node,{orig:node.innerHTML,set:null});node.innerHTML=tv;origH.get(node).set=node.innerHTML;[].forEach.call(node.querySelectorAll('*'),tAttr);return}}
 for(var c=node.firstChild;c;c=c.nextSibling)walk(c)}
function restore(){origH.forEach(function(o,el){if(el.innerHTML===o.set)el.innerHTML=o.orig});origH.clear();
 origT.forEach(function(o,n){if(n.nodeValue===o.set)n.nodeValue=o.orig});origT.clear();
 origA.forEach(function(r,el){for(var a in r)if(el.getAttribute(a)===r[a].set)el.setAttribute(a,r[a].orig)});origA.clear()}
var titleO=document.title;
function apply(){busy=true;
 if(lang==='vi'){walk(document.body);var t=look(norm(titleO));if(t)document.title=t}else{restore();document.title=titleO}
 document.documentElement.lang=lang==='vi'&&pageDict?'vi':'en';if(obs)obs.takeRecords();busy=false;ui()}
function watch(on){if(!window.MutationObserver)return;if(!obs)obs=new MutationObserver(function(rs){if(busy||lang!=='vi')return;busy=true;var seen=new Set();
 rs.forEach(function(r){if(r.type==='characterData'){if(!skip(r.target.parentNode))tText(r.target)}else if(r.type==='attributes'){if(!skip(r.target))tAttr(r.target)}else if(r.addedNodes.length&&!skip(r.target)){/* re-check the parent too: a script that rewrites innerHTML makes a new mixed sentence */if(r.target!==document.body&&!seen.has(r.target)){seen.add(r.target);walk(r.target)}else if(r.target===document.body)[].forEach.call(r.addedNodes,walk)}});obs.takeRecords();busy=false});
 if(on)obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});else obs.disconnect()}
/* ---------- switch ---------- */
var st=document.createElement('style');st.id='apc-lang';st.textContent=
'.apclang{display:inline-flex;align-items:center;gap:2px;padding:3px;border:1.5px solid var(--line,#d5dde3);border-radius:999px;background:var(--bg,#fff);box-shadow:0 1px 4px rgba(0,0,0,.08);font:800 13px/1 Arial,Helvetica,sans-serif;letter-spacing:.06em;vertical-align:middle}'+
'.apclang svg{width:18px;height:18px;margin:0 4px 0 7px;color:var(--mute,#56606d);flex:none}'+
'.apclang button{min-width:44px;min-height:38px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:var(--mute,#56606d);font:inherit;letter-spacing:inherit;cursor:pointer;transition:background .15s,color .15s}'+
'.apclang button:hover{color:var(--ink,#14181f)}.apclang button[aria-pressed=true]{background:var(--red,#c8191e);color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2)}'+
'.apclang button:focus-visible{outline:3px solid #e0782a;outline-offset:1px}'+
'.apclang.top{float:right;margin:0 0 10px 14px;position:relative;z-index:2}.apclang.fix{position:fixed;top:10px;right:10px;z-index:60}'+
'.apcbar .apclang{padding:2px;box-shadow:none}.apcbar .apclang svg{display:none}.apcbar .apclang button{min-height:34px;min-width:40px;padding:0 8px}'+
'.apclang-note{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:70;max-width:min(92vw,520px);padding:10px 16px;border-radius:10px;background:var(--ink,#14181f);color:var(--bg,#fff);font:14px/1.4 Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25);transition:opacity .3s}'+
'@media(max-width:600px){.apclang.top{margin:0 0 6px 10px}.apclang svg{display:none}.apclang button{padding:0 10px}}'+
'@media print{.apclang{display:none}}';
document.head.appendChild(st);
var GLOBE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.6 2.8 3.8 5.8 3.8 9.2s-1.2 6.4-3.8 9.2c-2.6-2.8-3.8-5.8-3.8-9.2S9.4 5.6 12 2.8z"/></svg>';
var sws=[];
function make(cls){var w=document.createElement('div');w.className='apclang '+cls;w.setAttribute('role','group');w.setAttribute('aria-label','Language / Ngôn ngữ');w.setAttribute('translate','no');
 w.innerHTML=GLOBE+'<button type="button" data-l="en" lang="en" title="English">EN</button><button type="button" data-l="vi" lang="vi" title="Tiếng Việt">VI</button>';
 [].forEach.call(w.querySelectorAll('button'),function(b){b.addEventListener('click',function(){set(b.dataset.l,true)})});sws.push(w);return w}
var hw=document.querySelector('header .wrap')||document.querySelector('header');
if(hw)hw.insertBefore(make('top'),hw.firstChild);else document.body.appendChild(make('fix'));
function barSw(){var b=document.querySelector('.apcbar');if(b&&!b.querySelector('.apclang'))b.appendChild(make('mini'))}
barSw();
function ui(){sws.forEach(function(w){[].forEach.call(w.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',b.dataset.l===lang?'true':'false')})})}
var noteT;
function note(msg){var n=document.querySelector('.apclang-note');if(!n){n=document.createElement('div');n.className='apclang-note';n.setAttribute('translate','no');n.setAttribute('role','status');document.body.appendChild(n)}
 n.textContent=msg;n.style.opacity='1';clearTimeout(noteT);noteT=setTimeout(function(){n.style.opacity='0';setTimeout(function(){n.remove()},400)},4200)}
function save(l){try{localStorage.setItem(KEY,l)}catch(e){}}
function load(cb){if(loaded)return cb();
 fetch(dictUrl,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(o){addDict(o);pageDict=true}).catch(function(){}).then(function(){loaded=true;cb()})}
function set(l,user){l=l==='vi'?'vi':'en';if(user)save(l);
 if(l==='en'){lang='en';watch(false);apply();return}
 load(function(){lang='vi';apply();watch(true);if(user&&!pageDict)note('Bản tiếng Việt của trang này đang được biên dịch. Hiện chỉ dịch phần chung.')})}
var q=(location.search.match(/[?&]lang=(vi|en)\b/)||[])[1],s=null;try{s=localStorage.getItem(KEY)}catch(e){}
if(q)save(q);
ui();
window.APCLang={set:set,get lang(){return lang},dict:D,norm:norm};
if((q||s)==='vi')set('vi');
})();
