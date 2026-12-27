/* APC explorers: end-of-tab navigation shared by every page (see STYLE.md).
   After each tab: "Next" card with a teaser of the next tab, Back to top, All topics.
   On the last tab, "Next" points to the next topic page in the series. */
/* Inside a frame (Google Sites embed): the page becomes a fixed-height app. <body> is the scroll box and fills the frame exactly,
   so any amount of content stays reachable however tall the frame was set, even when the frame itself cannot scroll.
   Window scrolling calls and scroll events of the page scripts are routed to that box. */
(function(){
if(window.self===window.top||document.documentElement.classList.contains('apcframe'))return;
var de=document.documentElement,B=document.body;if(!B)return;
de.classList.add('apcframe');
var st=document.createElement('style');st.id='apc-frame';st.textContent=
'html.apcframe{height:100%;overflow:hidden;scroll-padding-top:0}'+
'html.apcframe body{height:100%;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;scroll-padding-top:80px;box-sizing:border-box}';
document.head.appendChild(st);
function opt(a,b,rel){var o=(a&&typeof a==='object')?{top:a.top,left:a.left,behavior:a.behavior}:{left:a,top:b};
 if(rel){o.top=(o.top||0)+B.scrollTop;o.left=(o.left||0)+B.scrollLeft}if(o.top==null)o.top=B.scrollTop;if(o.left==null)o.left=B.scrollLeft;return o}
window.scrollTo=window.scroll=function(a,b){B.scrollTo(opt(a,b))};
window.scrollBy=function(a,b){B.scrollTo(opt(a,b,true))};
function g(n,f){try{Object.defineProperty(window,n,{configurable:true,get:f,set:function(){}})}catch(e){}}
g('scrollY',function(){return B.scrollTop});g('pageYOffset',function(){return B.scrollTop});
g('scrollX',function(){return B.scrollLeft});g('pageXOffset',function(){return B.scrollLeft});
B.addEventListener('scroll',function(){window.dispatchEvent(new Event('scroll'))},{passive:true});
/* reopen the #section named in the link inside the scroll box */
if(location.hash){var t=document.getElementById(location.hash.slice(1));if(t)setTimeout(function(){t.scrollIntoView()},60)}
})();
(function(){
var PAGES=[["guidelines", "Project execution guidelines"], ["design-checklist", "Design review checklists"], ["architecture-design", "Architecture design"], ["setback", "Vietnam building setback"], ["density", "Vietnam building density"], ["far", "Vietnam flexible FAR"], ["ventilation", "Natural ventilation and orientation"], ["components", "Building components"], ["civil-engineering", "Civil engineering"], ["structure-components", "Structural components"], ["flat-slab", "Flat slab design"], ["foundation", "Foundation design"], ["isolated-footing", "Isolated footing design"], ["rebar", "Rebar detailing"], ["construction-method", "Construction method & QA/QC"], ["mep-services", "M&E building services"], ["mep-fbp-system", "MEP and FBP system design"], ["mep-electrical", "Electrical and smart building systems"], ["mep-electrical-fixtures", "Electrical fixtures and fittings"], ["mep-sewerage", "Sewerage and building drainage"], ["mep-solar", "Solar energy systems"], ["mep-solar-cells", "Solar cells and modules"], ["mep-solar-homes", "Solar for homes and apartments"], ["mep-hvac-plant", "HVAC plant and space planning"], ["mep-vrv", "VRV / VRF systems"], ["mep-hvac-design", "HVAC design guidelines"], ["mep-hvac-terms", "HVAC terminology"], ["mep-lamps", "Lamp types"], ["mep-smoke", "Smoke control of exits"], ["mep-substation", "Substations and switchrooms"], ["mep-water", "Water supply and plumbing"], ["unit-design", "Vietnam apartment unit"], ["bedroom", "Bedroom design"], ["kitchen", "Kitchen design"], ["lowrise", "Vietnam low-rise building"], ["design-research", "Low-rise design research"], ["bathroom", "Toilet and bathroom design"], ["gym-yoga", "Gym & yoga room"], ["siteplan", "Site plan and site analysis"], ["parking", "Parking design"], ["masterplan", "Urban master planning"], ["basement", "Basement design"], ["fire", "Fire protection design"], ["refuge-room", "Refuge floor and refuge area"], ["lighting", "Architectural lighting design"], ["acoustics", "Architectural acoustics"], ["architecture-styles", "Architectural styles"], ["highrise", "High-rise residential"], ["amenities", "Amenities design"], ["materials", "Architectural materials"], ["floor-finishes", "Floor finishes"], ["tiles-flooring", "Tiles & stone cladding"], ["terrazzo-mosaic", "Terrazzo & mosaic"], ["curtain", "Curtains & window treatments"], ["landscape-utilities", "Landscape utilities"], ["landscape", "Landscape design"], ["landscape-elements", "Landscape elements"], ["green-roof", "Green roof design"], ["garden", "Garden types"], ["plants", "Plants and trees"], ["water-features", "Water features"], ["facades", "Facade design"], ["overhang", "Door and window overhang"], ["thermal", "Building thermal transfer & envelope design"], ["heat-transfer", "Heat transfer in buildings"], ["windows", "Window design"], ["microclimate", "Microclimate design"], ["sustainable", "Sustainable architecture & green building"], ["sustainable-design", "Sustainable design"], ["office", "Office building design"], ["podium", "Podium design"], ["resort", "Resort design"], ["space", "Architectural space"], ["retail", "Retail"], ["hospital", "Hospital building design & healthcare architecture"], ["education", "Education & school building design"], ["social-housing", "Social housing & high-density residential design"], ["affordable-house", "Affordable house design"], ["staircase", "Staircase design and fire exit stairs"], ["elevator", "Elevator design guide"], ["signage", "Signage & wayfinding"]];
var nav=document.querySelector('nav.tabs');if(!nav)return;
var btns=[].slice.call(nav.querySelectorAll('button[data-tab]'));if(!btns.length)return;
var slug=(location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/)||[])[1];
var pi=-1;PAGES.forEach(function(p,i){if(p[0]===slug)pi=i});
var nextPage=pi>=0?PAGES[(pi+1)%PAGES.length]:null;
var st=document.createElement('style');st.textContent=
'.apcnext{margin:34px 0 8px;padding:18px;border-radius:14px;background:var(--paper,#f6f8fa);border:2px solid var(--line,#d5dde3);display:grid;gap:12px}'+
'.apcnext .apc-nx{display:flex;flex-direction:column;gap:4px;text-align:left;width:100%;padding:16px 18px;border-radius:12px;border:0;background:var(--red,#c0392b);color:#fff;cursor:pointer;font:inherit;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.18);transition:transform .12s}'+
'.apcnext .apc-nx:hover{transform:translateY(-2px)}.apcnext .apc-nx small{font:800 13px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;opacity:.85}'+
'.apcnext .apc-nx b{font:800 20px/1.25 Arial,sans-serif;text-transform:uppercase}.apcnext .apc-nx span{font-size:15px;line-height:1.4;opacity:.92}'+
'.apcnext .apc-row2{display:flex;flex-wrap:wrap;gap:10px}.apcnext .apc-row2 a,.apcnext .apc-row2 button{flex:1 1 160px;text-align:center;padding:12px 14px;border-radius:10px;border:2px solid var(--line,#d5dde3);background:var(--bg,#fff);color:var(--ink,#14181f);font:800 14px Arial,sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer;text-decoration:none}'+
'.apcnext .apc-row2 a:hover,.apcnext .apc-row2 button:hover{background:var(--bluebg,#e2f0fa)}'+
'.apcnext .apc-prog{font-size:13px;color:var(--mute,#56606d)}.apcnext .apc-pbar{height:6px;border-radius:3px;background:var(--line,#d5dde3);overflow:hidden}.apcnext .apc-pbar i{display:block;position:static;border:0;height:100%;background:var(--red,#c0392b)}'+
'.apchead{display:flex;align-items:baseline;gap:10px;margin:0 0 14px;padding:10px 0 8px;border-bottom:3px solid var(--red,#c0392b);scroll-margin-top:64px}.apchead i{white-space:nowrap;flex:none;font:800 14px Arial,sans-serif;font-style:normal;color:var(--red,#c0392b);letter-spacing:.05em}.apchead b{font:800 22px/1.2 Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em}'+'.apcbar{position:fixed;left:0;right:0;top:0;z-index:50;display:flex;align-items:center;gap:8px;padding:6px 10px;background:var(--bg,#fff);border-bottom:2px solid var(--red,#c0392b);box-shadow:0 2px 8px rgba(0,0,0,.12);transform:translateY(-110%);transition:transform .2s}.apcbar.show{transform:none}'+'.apcbar button{flex:none;min-width:44px;min-height:40px;border:2px solid var(--line,#d5dde3);border-radius:8px;background:var(--bg,#fff);color:var(--ink,#14181f);font:800 15px Arial,sans-serif;cursor:pointer}.apcbar .apc-cur{flex:1;min-width:0;font:800 14px Arial,sans-serif;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.apcbar .apc-cur i{font-style:normal;color:var(--red,#c0392b);margin-right:6px}'+'section.tab.apckeep{display:block!important}'+'@media(max-width:600px){.apchead b{font-size:18px}.apcnext{padding:12px}.apcnext .apc-nx b{font-size:17px}.apcnext .apc-nx span{font-size:14px}}';
document.head.appendChild(st);
function teaser(sec){if(!sec)return'';var p=sec.querySelector('p.lead')||sec.querySelector('p');var t=p?p.textContent.replace(/\s+/g,' ').trim():'';return t.length>130?t.slice(0,127).replace(/\s+\S*$/,'')+'…':t}
function lab(b){return b.textContent.replace(/\s+/g,' ').trim()}
var bar;
function canScroll(){var e=document.documentElement.classList.contains('apcframe')?document.body:document.documentElement;return e.scrollHeight>e.clientHeight+4}
function toSec(id,smooth){var s=document.getElementById(id);if(!s)return;var h=s.querySelector('.apchead')||s;var off=(bar&&bar.offsetHeight||0)+8;var y=h.getBoundingClientRect().top+window.pageYOffset-off;window.scrollTo({top:Math.max(0,y),behavior:smooth?'smooth':'auto'})}
function go(b,from){
 /* Embedded in a frame sized to the whole page (no inner scroll): keep the finished section and open the next one right below it, so reading continues where the eye already is. */
 var keep=from&&!canScroll()&&window.self!==window.top;
 b.click();
 if(keep){from.classList.add('apckeep');var ns=document.getElementById(b.dataset.tab);if(ns&&from.nextElementSibling!==ns)from.parentNode.insertBefore(ns,from.nextSibling);return}
 [].forEach.call(document.querySelectorAll('section.tab.apckeep'),function(x){x.classList.remove('apckeep')});
 /* wait for the page's own tab code (hash change, rendering) then bring the title of the new section into view, and check again once drawings have rendered */
 requestAnimationFrame(function(){setTimeout(function(){toSec(b.dataset.tab,true)},40)});
 setTimeout(function(){var s=document.getElementById(b.dataset.tab);if(!s)return;var t=(s.querySelector('.apchead')||s).getBoundingClientRect().top;var off=(bar&&bar.offsetHeight||0)+8;if(Math.abs(t-off)>40)toSec(b.dataset.tab,false)},700)}
btns.forEach(function(b,i){var sec=document.getElementById(b.dataset.tab);if(!sec||sec.querySelector('.apcnext'))return;
 if(!sec.querySelector('.apchead')){var hd=document.createElement('div');hd.className='apchead';hd.innerHTML='<i>'+String(i+1).padStart(2,'0')+' / '+String(btns.length).padStart(2,'0')+'</i><b></b>';hd.querySelector('b').textContent=lab(b);sec.insertBefore(hd,sec.firstChild)}
 [].forEach.call(sec.querySelectorAll('p.btt'),function(x){x.remove()});
 var box=document.createElement('div');box.className='apcnext';box.setAttribute('role','navigation');box.setAttribute('aria-label','What next');
 var n=btns.length,pc=Math.round((i+1)/n*100);
 box.innerHTML='<div class="apc-prog">Section '+(i+1)+' of '+n+' done</div><div class="apc-pbar"><i style="width:'+pc+'%"></i></div>';
 var nx;
 if(i<n-1){var nb=btns[i+1];nx=document.createElement('button');nx.type='button';nx.className='apc-nx';
  nx.innerHTML='<small>Next · '+String(i+2).padStart(2,'0')+'</small><b></b><span></span>';nx.querySelector('b').textContent=lab(nb)+' →';nx.querySelector('span').textContent=teaser(document.getElementById(nb.dataset.tab));
  nx.addEventListener('click',function(){go(nb,sec)})}
 else if(nextPage){nx=document.createElement('a');nx.className='apc-nx';nx.href='../'+nextPage[0]+'/';
  nx.innerHTML='<small>You finished this page · next topic</small><b></b><span>Open the next explorer in the series.</span>';nx.querySelector('b').textContent=nextPage[1]+' →'}
 if(nx)box.appendChild(nx);
 var r=document.createElement('div');r.className='apc-row2';
 r.innerHTML='<button type="button" class="apc-t">↑ Back to top</button>'+(i>0?'<button type="button" class="apc-f">⟲ Start: 01 '+'</button>':'')+'<a href="../">⌂ All topics</a>';
 r.querySelector('.apc-t').addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
 var f=r.querySelector('.apc-f');if(f){f.textContent='⟲ Back to section 01';f.addEventListener('click',function(){go(btns[0])})}
 box.appendChild(r);sec.appendChild(box)});
/* compact bar that appears once the menu has scrolled away: current section, previous / next, menu */
bar=document.createElement('div');bar.className='apcbar';bar.setAttribute('role','navigation');bar.setAttribute('aria-label','Section bar');
bar.innerHTML='<button type="button" class="apc-m" aria-label="Menu">☰</button><div class="apc-cur"></div><button type="button" class="apc-p" aria-label="Previous section">◀</button><button type="button" class="apc-n" aria-label="Next section">▶</button>';
document.body.appendChild(bar);
function curI(){for(var i=0;i<btns.length;i++)if(btns[i].getAttribute('aria-selected')==='true')return i;return 0}
function upd(){var i=curI();bar.querySelector('.apc-cur').innerHTML='<i>'+String(i+1).padStart(2,'0')+'/'+String(btns.length).padStart(2,'0')+'</i>';bar.querySelector('.apc-cur').appendChild(document.createTextNode(lab(btns[i])));bar.querySelector('.apc-p').disabled=i===0;bar.querySelector('.apc-n').disabled=i===btns.length-1;
 bar.classList.toggle('show',nav.getBoundingClientRect().bottom<70)}
bar.querySelector('.apc-m').addEventListener('click',function(){var y=nav.getBoundingClientRect().top+window.pageYOffset;window.scrollTo({top:y,behavior:'smooth'})});
bar.querySelector('.apc-p').addEventListener('click',function(){var i=curI();if(i>0)go(btns[i-1])});
bar.querySelector('.apc-n').addEventListener('click',function(){var i=curI();if(i<btns.length-1)go(btns[i+1])});
window.addEventListener('scroll',upd,{passive:true});btns.forEach(function(b){b.addEventListener('click',function(){setTimeout(upd,0)})});upd();
})();
/* company footer at the end of the page: text and links live in apc-footer.js, next to this file */
(function(){if(document.getElementById('apcfoot'))return;var me=document.currentScript||[].slice.call(document.scripts).filter(function(s){return /apc-nav\.js/.test(s.src)})[0];
var s=document.createElement('script');s.src=(me&&me.src?me.src.replace(/apc-nav\.js([?#].*)?$/,''):'../')+'apc-footer.js';document.body.appendChild(s)})();
/* "Questions & feedback" card at the end of every tab, sent by email to the APC team: apc-ask.js, next to this file */
(function(){if(window.APCAsk||document.querySelector('script[src*="apc-ask.js"]'))return;var me=[].slice.call(document.scripts).filter(function(s){return /apc-nav\.js/.test(s.src)})[0];
var s=document.createElement('script');s.src=(me&&me.src?me.src.replace(/apc-nav\.js([?#].*)?$/,''):'../')+'apc-ask.js';document.body.appendChild(s)})();
/* English / Vietnamese / Chinese switch at the top of the page: apc-lang.js, next to this file */
(function(){if(window.APCLang||document.querySelector('script[src*="apc-lang.js"]'))return;var me=[].slice.call(document.scripts).filter(function(s){return /apc-nav\.js/.test(s.src)})[0];
var s=document.createElement('script');s.src=(me&&me.src?me.src.replace(/apc-nav\.js([?#].*)?$/,''):'../')+'apc-lang.js';document.body.appendChild(s)})();
/* Dedicated "Mẹo cải tiến (3)" Design Tips tab across all 81 explorer pages: apc-tips.js, next to this file */
(function(){if(document.getElementById('apc-tips-tab-btn')||document.querySelector('script[src*="apc-tips.js"]'))return;var me=[].slice.call(document.scripts).filter(function(s){return /apc-nav\.js/.test(s.src)})[0];
var s=document.createElement('script');s.src=(me&&me.src?me.src.replace(/apc-nav\.js([?#].*)?$/,''):'../')+'apc-tips.js';document.body.appendChild(s)})();
