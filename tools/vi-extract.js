/* List the English text of one page that its vi.json (or zh.json) does not translate yet.
   Usage (from the repo root): node tools/vi-extract.js <page-folder> [vi|zh] [out.json]
   Opens the page in Chromium, opens every tab, collects the same units apc-lang.js matches,
   and writes <page>/<lang>.json with every key: existing translations kept, new keys with "" (fill them in).
   Empty keys are prefilled from other pages' file of the same language (same English, same Vietnamese). Translated keys are kept even when not on the page at load (scripts draw them later); empty keys no longer on the page are dropped. A key whose value stays "" is left in English. */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'..');const page=process.argv[2];if(!page){console.error('page folder?');process.exit(1)}
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/json'};
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
 fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0,async()=>{
 const port=srv.address().port;const b=await chromium.launch();const p=await b.newPage();
 await p.goto(`http://localhost:${port}/${page==='hub'?'':page+'/'}`,{waitUntil:'networkidle'});
 await p.exposeFunction('__noop',()=>0);
 await p.evaluate(()=>{window.__collect=()=>{const L=window.APCLang,norm=L.norm,out=window.__out=window.__out||[];const seen=window.__seen=window.__seen||new Set();
  const SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1,CODE:1,PRE:1,INPUT:1,TEMPLATE:1};
  const add=k=>{k=norm(k);if(!k||!/[A-Za-z]{2}/.test(k.replace(/<[^>]*>/g,''))||seen.has(k)||(L.common.vi[k]!=null||L.common.zh[k]!=null))return;seen.add(k);out.push(k)};
  const mixed=el=>[...el.childNodes].some(c=>c.nodeType===3&&/[A-Za-z]/.test(c.nodeValue));const simple=el=>!el.querySelector('[id],input,select,textarea,button,svg,canvas,img,video,iframe,script,style,p,div,ul,ol,li,table,section,h1,h2,h3,h4,h5,h6,figure,details');
  (function walk(n){if(n.nodeType===3){add(n.nodeValue);return}
   if(n.nodeType===1&&(n.tagName==='INPUT'||n.tagName==='TEXTAREA')){['title','placeholder','aria-label'].forEach(a=>{const v=n.getAttribute(a);if(v)add(v)});return}
   if(n.nodeType!==1||SKIP[n.tagName]||n.classList.contains('apclang')||n.classList.contains('apcnext')||n.classList.contains('apcbar')||n.id==='apcfoot'||n.getAttribute('translate')==='no'||n.classList.contains('notranslate'))return;
   ['title','placeholder','aria-label','alt'].forEach(a=>{const v=n.getAttribute(a);if(v)add(v)});
   if(n.firstElementChild&&mixed(n)&&n.namespaceURI==='http://www.w3.org/1999/xhtml'&&n.innerHTML.length<4000&&simple(n)&&/[A-Za-z]{2}/.test(n.textContent)){add(n.innerHTML);return}
   for(let c=n.firstChild;c;c=c.nextSibling)walk(c)})(document.body);
  add(document.title);return out}});
 /* every tab, then every control inside it (buttons, clickable diagram parts, select options), collecting after each: text that scripts draw on demand is found too */
 const keys=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));window.__collect();
  const tabs=[...document.querySelectorAll('nav.tabs button[data-tab]')];
  for(const t of (tabs.length?tabs:[null])){if(t){t.click();await W(150)}window.__collect();
   const sec=t?document.getElementById(t.dataset.tab):document.body;if(!sec)continue;
   const ctl=[...sec.querySelectorAll('button,[role=button],[data-i]:not(input):not(a),[tabindex="0"]:not(a)')].filter(e=>!e.closest('.apcnext,.apclang,a')&&!/copy|clear|reset|print|share/i.test(e.textContent)).slice(0,150);
   for(const c of ctl){try{c.dispatchEvent(new MouseEvent('click',{bubbles:true}))}catch(e){}await W(30);window.__collect()}
   for(const s of sec.querySelectorAll('select')){for(const o of s.options){s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));s.dispatchEvent(new Event('input',{bubbles:true}));await W(30);window.__collect()}}
  }
  if(tabs[0])tabs[0].click();return window.__out});
 const lang=process.argv[3]||'vi';const file=process.argv[4]||path.join(root,page,lang+'.json');let old={};try{old=JSON.parse(fs.readFileSync(file,'utf8'))}catch(e){}
 const res={};if(old._note)res._note=old._note;for(const k in old)if(k!=='_note'&&old[k])res[k]=old[k]; /* translated keys stay: text drawn later by scripts (quiz, results) is not on the page at load */
 /* glossary: the same English already translated on another page (tab names, codes, common labels) */
 const gl={};for(const d of fs.readdirSync(root)){const g=path.join(root,d,lang+'.json');if(d!==page&&fs.existsSync(g)){try{const o=JSON.parse(fs.readFileSync(g,'utf8'));for(const k in o)if(o[k]&&!gl[k])gl[k]=o[k]}catch(e){}}}const pats=Object.keys(res).filter(k=>/\{\*?\d\}/.test(k)).map(k=>{const ph=k.match(/\{\*?\d\}/g);return new RegExp('^'+k.split(/\{\*?\d\}/).map(x=>x.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')).reduce((a,x,i)=>a+(i?(ph[i-1][1]==='*'?'(.*?)':'([-+−]?\\d[\\d.,]*)'):'')+x,'')+'$')});
 let miss=0,words=0;for(const k of keys){if(!old[k]&&!gl[k]&&pats.some(r=>r.test(k)))continue;const v=old[k]||gl[k]||'';res[k]=v;if(!v){miss++;words+=k.replace(/<[^>]*>/g,' ').split(/\s+/).filter(Boolean).length}}
 fs.writeFileSync(file,JSON.stringify(res,null,1)+'\n');console.log(`${page}: ${keys.length} keys, ${miss} to translate (${words} words) -> ${path.relative(root,file)}`);
 await b.close();srv.close()});
