/* APC explorers: end-of-tab navigation shared by every page (see STYLE.md).
   After each tab: "Next" card with a teaser of the next tab, Back to top, All topics.
   On the last tab, "Next" points to the next topic page in the series. */
(function(){
var PAGES=[["guidelines", "Project execution guidelines"], ["architecture-design", "Architecture design"], ["setback", "Vietnam building setback"], ["density", "Vietnam building density"], ["far", "Vietnam flexible FAR"], ["ventilation", "Natural ventilation and orientation"], ["components", "Building components"], ["unit-design", "Vietnam apartment unit"], ["kitchen", "Kitchen design"], ["lowrise", "Vietnam low-rise building"], ["bathroom", "Toilet and bathroom design"], ["siteplan", "Site plan and site analysis"], ["parking", "Parking design"], ["masterplan", "Urban master planning"], ["basement", "Basement design"], ["fire", "Fire protection design"], ["refuge-room", "Refuge floor and refuge area"], ["lighting", "Architectural lighting design"], ["acoustics", "Architectural acoustics"], ["architecture-styles", "Architectural styles"], ["highrise", "High-rise residential"], ["amenities", "Amenities design"], ["materials", "Architectural materials"], ["landscape-utilities", "Landscape utilities"], ["landscape", "Landscape design"], ["landscape-elements", "Landscape elements"], ["green-roof", "Green roof design"], ["garden", "Garden types"], ["plants", "Plants and trees"], ["water-features", "Water features"], ["facades", "Facade design"], ["overhang", "Door and window overhang"], ["thermal", "Building thermal transfer & envelope design"], ["heat-transfer", "Heat transfer in buildings"], ["windows", "Window design"], ["microclimate", "Microclimate design"], ["sustainable", "Sustainable architecture & green building"], ["sustainable-design", "Sustainable design"], ["office", "Office building design"], ["podium", "Podium design"], ["resort", "Resort design"], ["space", "Architectural space"], ["retail", "Retail"], ["hospital", "Hospital building design & healthcare architecture"], ["education", "Education & school building design"], ["social-housing", "Social housing & high-density residential design"]];
var nav=document.querySelector('nav.tabs');if(!nav)return;
var btns=[].slice.call(nav.querySelectorAll('button[data-tab]'));if(!btns.length)return;
var slug=(location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/)||[])[1];
var pi=-1;PAGES.forEach(function(p,i){if(p[0]===slug)pi=i});
var nextPage=pi>=0?PAGES[(pi+1)%PAGES.length]:null;
var st=document.createElement('style');st.textContent=
'.apcnext{margin:34px 0 8px;padding:18px;border-radius:14px;background:var(--paper,#f6f8fa);border:2px solid var(--line,#d5dde3);display:grid;gap:12px}'+
'.apcnext .nx{display:flex;flex-direction:column;gap:4px;text-align:left;width:100%;padding:16px 18px;border-radius:12px;border:0;background:var(--red,#c0392b);color:#fff;cursor:pointer;font:inherit;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.18);transition:transform .12s}'+
'.apcnext .nx:hover{transform:translateY(-2px)}.apcnext .nx small{font:800 13px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;opacity:.85}'+
'.apcnext .nx b{font:800 20px/1.25 Arial,sans-serif;text-transform:uppercase}.apcnext .nx span{font-size:15px;line-height:1.4;opacity:.92}'+
'.apcnext .row2{display:flex;flex-wrap:wrap;gap:10px}.apcnext .row2 a,.apcnext .row2 button{flex:1 1 160px;text-align:center;padding:12px 14px;border-radius:10px;border:2px solid var(--line,#d5dde3);background:var(--bg,#fff);color:var(--ink,#14181f);font:800 14px Arial,sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer;text-decoration:none}'+
'.apcnext .row2 a:hover,.apcnext .row2 button:hover{background:var(--bluebg,#e2f0fa)}'+
'.apcnext .prog{font-size:13px;color:var(--mute,#56606d)}.apcnext .bar{height:6px;border-radius:3px;background:var(--line,#d5dde3);overflow:hidden}.apcnext .bar i{display:block;height:100%;background:var(--red,#c0392b)}'+
'@media(max-width:600px){.apcnext{padding:12px}.apcnext .nx b{font-size:17px}.apcnext .nx span{font-size:14px}}';
document.head.appendChild(st);
function teaser(sec){if(!sec)return'';var p=sec.querySelector('p.lead')||sec.querySelector('p');var t=p?p.textContent.replace(/\s+/g,' ').trim():'';return t.length>130?t.slice(0,127).replace(/\s+\S*$/,'')+'…':t}
function lab(b){return b.textContent.replace(/\s+/g,' ').trim()}
function go(b){b.click();var s=document.getElementById(b.dataset.tab);var y=(s||nav).getBoundingClientRect().top+window.pageYOffset-12;window.scrollTo({top:y,behavior:'smooth'})}
btns.forEach(function(b,i){var sec=document.getElementById(b.dataset.tab);if(!sec||sec.querySelector('.apcnext'))return;
 [].forEach.call(sec.querySelectorAll('p.btt'),function(x){x.remove()});
 var box=document.createElement('div');box.className='apcnext';box.setAttribute('role','navigation');box.setAttribute('aria-label','What next');
 var n=btns.length,pc=Math.round((i+1)/n*100);
 box.innerHTML='<div class="prog">Section '+(i+1)+' of '+n+' done</div><div class="bar"><i style="width:'+pc+'%"></i></div>';
 var nx;
 if(i<n-1){var nb=btns[i+1];nx=document.createElement('button');nx.type='button';nx.className='nx';
  nx.innerHTML='<small>Next · '+String(i+2).padStart(2,'0')+'</small><b></b><span></span>';nx.querySelector('b').textContent=lab(nb)+' →';nx.querySelector('span').textContent=teaser(document.getElementById(nb.dataset.tab));
  nx.addEventListener('click',function(){go(nb)})}
 else if(nextPage){nx=document.createElement('a');nx.className='nx';nx.href='../'+nextPage[0]+'/';
  nx.innerHTML='<small>You finished this page · next topic</small><b></b><span>Open the next explorer in the series.</span>';nx.querySelector('b').textContent=nextPage[1]+' →'}
 if(nx)box.appendChild(nx);
 var r=document.createElement('div');r.className='row2';
 r.innerHTML='<button type="button" class="t">↑ Back to top</button>'+(i>0?'<button type="button" class="f">⟲ Start: 01 '+'</button>':'')+'<a href="../">⌂ All topics</a>';
 r.querySelector('.t').addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
 var f=r.querySelector('.f');if(f){f.textContent='⟲ Back to section 01';f.addEventListener('click',function(){go(btns[0])})}
 box.appendChild(r);sec.appendChild(box)});
})();
