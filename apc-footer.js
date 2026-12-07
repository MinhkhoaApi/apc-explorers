/* APC explorers: company footer at the end of every page (see STYLE.md).
   One place to edit: change the text or links below. Loaded by apc-nav.js, or directly by pages that do not use it.
   A link left empty ('') shows as plain text. */
(function(){
if(document.getElementById('apcfoot')||!document.body)return;
var SITE='https://apcproject.com';
var F={
 title:'CONSTRUCTION PERMIT CONSULTING',
 address:'27 Street No. 2, Binh Dong Ward, Ho Chi Minh City',
 mapUrl:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('27 Street No. 2, Binh Dong Ward, Ho Chi Minh City, Vietnam'),
 phone:'(+84) 903 151 659',tel:'tel:+84903151659',zalo:'https://zalo.me/84903151659',
 website:'apcproject.com',websiteUrl:SITE,
 links:[['Home Page','https://www.apcproject.com/home-page'],['Featured Portfolio','https://blog.apcproject.com/p/trang-chu.html'],['Insights & News','https://drive.google.com/file/d/1suUIr6ZET0PMu4hZetOuHT5_mc0qmxtn/view?usp=drive_link'],['LinkedIn','https://www.linkedin.com/in/sontran-apc']],
 copy:'© 2026 APC Design Consultant. All Rights Reserved.'
};
function a(text,href,ext){if(!href){var s=document.createElement('span');s.textContent=text;return s}
 var e=document.createElement('a');e.textContent=text;e.href=href;if(ext){e.target='_blank';e.rel='noopener'}return e}
function line(cls){var p=document.createElement('p');if(cls)p.className=cls;return p}
function dot(p){p.appendChild(document.createTextNode(' · '))}
var st=document.createElement('style');st.id='apc-foot';st.textContent=
'#apcfoot{clear:both;margin:28px 0 0;padding:14px 16px 22px;border-top:1px solid var(--line,#d5dde3);text-align:center;font:12px/1.6 Arial,Helvetica,sans-serif;color:var(--mute,#6b7480);opacity:.85;-webkit-text-size-adjust:100%}'+
'#apcfoot p{margin:0 auto;max-width:1100px;font:inherit;color:inherit;font-style:normal}'+
'#apcfoot .apcf-t{font-weight:700;letter-spacing:.12em;margin-bottom:2px}'+
'#apcfoot .apcf-n{margin-top:4px}#apcfoot .apcf-c{margin-top:4px;font-size:11px}'+
'#apcfoot a{color:inherit;text-decoration:none;border-bottom:1px dotted currentColor;padding:2px 0}#apcfoot a:hover{color:var(--ink,#14181f);border-bottom-style:solid}'+
'@media(max-width:700px){#apcfoot{padding-bottom:84px}}';
document.head.appendChild(st);
var f=document.createElement('footer');f.id='apcfoot';f.setAttribute('role','contentinfo');
var p=line('apcf-t');p.textContent=F.title;f.appendChild(p);
p=line();p.appendChild(document.createTextNode('Address: '));p.appendChild(a(F.address,F.mapUrl,1));f.appendChild(p);
p=line();p.appendChild(document.createTextNode('Hotline / '));p.appendChild(a('Zalo',F.zalo,1));p.appendChild(document.createTextNode(': '));
p.appendChild(a(F.phone,F.tel));dot(p);p.appendChild(document.createTextNode('Website: '));p.appendChild(a(F.website,F.websiteUrl,1));f.appendChild(p);
p=line('apcf-n');F.links.forEach(function(l,i){if(i)dot(p);p.appendChild(a(l[0],l[1],1))});f.appendChild(p);
p=line('apcf-c');p.appendChild(a(F.copy,SITE,1));f.appendChild(p);
document.body.appendChild(f);
})();
