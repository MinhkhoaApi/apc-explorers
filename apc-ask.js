/* APC explorers: "Questions & feedback" card at the end of every tab (see STYLE.md).
   Loaded by apc-nav.js. Sits just above the "what next" card of each section.
   PUBLIC Q&A: with QA_URL set (a Google Apps Script web app, tools/qa-apps-script.gs), every message is saved in a Google Sheet and
   emailed to contact@apcproject.com; questions the team answers and ticks "Public" show under "Answered questions" of their section.
   Without QA_URL, messages go by email to the APC team through Web3Forms (https://web3forms.com, free plan):
   the email address that the access key was made for receives every message, so the address itself never appears in the page.
   One-time setup: make an access key at web3forms.com with the team mailbox (…@apcproject.com) and paste it in ACCESS_KEY below.
   Until a key is set, Send opens the visitor's mail app addressed to FALLBACK_EMAIL (if set), otherwise it shows the hotline.
   Texts are written in English; Vietnamese and Chinese are in COMMON of apc-lang.js. Spam guards: hidden honeypot field,
   minimum fill time, and at most 5 messages per visitor per 10 minutes. */
(function(){
if(window.APCAsk||!document.body)return;window.APCAsk=1;
var QA_URL='https://script.google.com/macros/s/AKfycbx0IesSCBQr6yd-3b--SCID4UgM1yLE0TsSSnz7M_qBdJ5KntWQ4r3RZcMjblGLuc3n/exec';                     /* Apps Script web app URL (…/exec): public Q&A + email. Setup: tools/qa-apps-script.gs */
var ACCESS_KEY='';                 /* Web3Forms access key (public by design, safe in the page) */
var FALLBACK_EMAIL='contact@apcproject.com'; /* used only while ACCESS_KEY is empty: Send opens the visitor's mail app */
var HOTLINE='(+84) 903 151 659',ZALO='https://zalo.me/84903151659';
var ENDPOINT='https://api.web3forms.com/submit';

var secs=[].slice.call(document.querySelectorAll('section.tab'));
var btns=[].slice.call(document.querySelectorAll('nav.tabs button[data-tab]'));
var targets=secs.filter(function(s){return s.querySelector('.apcnext')});
if(!targets.length){var m=document.querySelector('main')||document.body;targets=[m]}

var st=document.createElement('style');st.id='apc-ask';st.textContent=
'.apcask{margin:34px 0 0;border:2px solid var(--line,#d5dde3);border-top:5px solid var(--red,#c0392b);border-radius:14px;background:var(--bg,#fff);overflow:hidden;font-family:Arial,Helvetica,sans-serif;box-shadow:0 1px 6px rgba(0,0,0,.05)}'+
'.apcask+.apcnext{margin-top:14px}'+
'.apcask-h{display:flex;gap:14px;align-items:flex-start;padding:16px 18px 12px}'+
'.apcask-ic{flex:none;width:42px;height:42px;border-radius:50%;background:var(--red,#c0392b);color:#fff;display:grid;place-items:center}.apcask-ic svg{width:22px;height:22px}'+
'.apcask-h b{display:block;font:800 17px/1.25 Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--ink,#14181f)}'+
'.apcask-h span{display:block;margin-top:4px;font-size:14px;line-height:1.45;font-style:italic;color:var(--mute,#56606d)}'+
'.apcask-ch{display:flex;flex-wrap:wrap;gap:8px;padding:4px 18px 16px}'+
'.apcask-ch button{flex:1 1 170px;display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:8px 12px;border-radius:10px;border:2px solid var(--line,#d5dde3);background:var(--paper,#f6f8fa);color:var(--ink,#14181f);font:800 13px/1.2 Arial,sans-serif;text-transform:uppercase;letter-spacing:.03em;cursor:pointer;transition:border-color .15s,background .15s}'+
'.apcask-ch button:hover{border-color:var(--red,#c0392b)}.apcask-ch button[aria-pressed=true]{background:var(--red,#c0392b);border-color:var(--red,#c0392b);color:#fff}'+
'.apcask-ch button i{font-style:normal;font-size:17px}'+
'.apcask form{padding:16px 18px 18px;border-top:1px solid var(--line,#d5dde3);background:var(--paper,#f6f8fa);display:grid;gap:12px}'+
'.apcask form[hidden]{display:none}'+
'.apcask-ab{font-size:13px;color:var(--mute,#56606d)}.apcask-ab b{color:var(--ink,#14181f);text-transform:uppercase}.apcask-ab b i{font-style:normal;color:var(--red,#c0392b)}'+
'.apcask label{display:grid;gap:5px;font:800 12px Arial,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--mute,#56606d)}'+
'.apcask label em{font-style:normal;font-weight:400;text-transform:none;letter-spacing:0}'+
'.apcask textarea,.apcask input[type=text],.apcask input[type=email]{width:100%;box-sizing:border-box;padding:11px 12px;border:1.5px solid var(--line,#d5dde3);border-radius:9px;background:var(--bg,#fff);color:var(--ink,#14181f);font:16px/1.45 Arial,sans-serif;text-transform:none;letter-spacing:0;min-height:46px}'+
'.apcask textarea{min-height:110px;resize:vertical}'+
'.apcask textarea:focus,.apcask input:focus{outline:none;border-color:var(--red,#c0392b);box-shadow:0 0 0 3px rgba(192,57,43,.15)}'+
'.apcask-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}'+
'.apcask-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}'+
'.apcask-pv{margin:0;font-size:12.5px;line-height:1.45;font-style:italic;color:var(--mute,#56606d)}'+
'.apcask-act{display:flex;flex-wrap:wrap;gap:10px}'+
'.apcask-act button{min-height:46px;padding:0 22px;border-radius:10px;font:800 14px Arial,sans-serif;text-transform:uppercase;letter-spacing:.04em;cursor:pointer}'+
'.apcask-send{flex:1 1 200px;border:0;background:var(--red,#c0392b);color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.18)}.apcask-send[disabled]{opacity:.6;cursor:wait}'+
'.apcask-x{flex:0 1 auto;border:2px solid var(--line,#d5dde3);background:var(--bg,#fff);color:var(--ink,#14181f)}'+
'.apcask-st{margin:0;font-size:14px;line-height:1.45}.apcask-st:empty{display:none}'+
'.apcask-st.ok,.apcask-st.err{padding:12px 14px;border-radius:10px}.apcask-st.ok{background:#e3f4e8;color:#1d6b34;border:1.5px solid #9fd3ae}.apcask-st.err{background:#fdecea;color:#9b2a1f;border:1.5px solid #f1b3ab}'+
'.apcask-st a{color:inherit;font-weight:700}'+
'@media(max-width:600px){.apcask-h{padding:14px 14px 10px}.apcask-ch{padding:4px 14px 14px}.apcask form{padding:14px}.apcask-2{grid-template-columns:1fr}.apcask-ic{width:36px;height:36px}}'+
'.apcask-qa{padding:0 18px 14px}.apcask-qa[hidden]{display:none}'+
'.apcask-qa h4{margin:2px 0 8px;font:800 13px Arial,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--mute,#56606d)}.apcask-qn{display:inline-block;min-width:22px;margin-left:6px;padding:2px 7px;border-radius:999px;background:var(--red,#c0392b);color:#fff;font-size:12px;text-align:center}'+
'.apcask-qa ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}'+
'.apcask-qa details{border:1.5px solid var(--line,#d5dde3);border-radius:10px;background:var(--paper,#f6f8fa);overflow-wrap:anywhere}'+
'.apcask-qa summary{display:flex;gap:10px;align-items:flex-start;padding:11px 12px;cursor:pointer;font-weight:700;line-height:1.45;list-style:none;min-height:24px}.apcask-qa summary::-webkit-details-marker{display:none}'+
'.apcask-qa summary::after{content:"+";margin-left:auto;flex:none;font:800 18px/1 Arial,sans-serif;color:var(--red,#c0392b)}.apcask-qa details[open] summary::after{content:"–"}'+
'.apcask-q{flex:none;width:24px;height:24px;border-radius:6px;display:grid;place-items:center;background:var(--red,#c0392b);color:#fff;font:800 13px Arial,sans-serif;font-style:normal}'+
'.apcask-a{display:flex;gap:10px;align-items:flex-start;padding:0 12px 6px;line-height:1.5;white-space:pre-line}.apcask-a .apcask-q{background:#1d6b34}'+
'.apcask-by{display:block;padding:0 12px 10px 46px;font-size:12px;font-style:italic;color:var(--mute,#56606d)}'+
'.apcask-cs{display:flex!important;grid-template-columns:none;gap:10px!important;align-items:flex-start;font:400 14px/1.45 Arial,sans-serif!important;text-transform:none!important;letter-spacing:0!important;color:var(--ink,#14181f)!important;cursor:pointer}.apcask-cs[hidden]{display:none!important}'+
'.apcask-cs input{flex:none;width:22px;height:22px;margin:0;accent-color:var(--red,#c0392b)}'+
'@media(max-width:600px){.apcask-qa{padding:0 14px 12px}.apcask-by{padding-left:12px}}'+
'@media print{.apcask{display:none}}';
document.head.appendChild(st);

var ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3v.4"/><path d="M12 16.6h.01"/></svg>';
var KINDS={q:['❓','Ask a question','Question','Type your question about this section…'],
 f:['💬','Give feedback','Feedback','What was useful, unclear or missing?'],
 s:['💡','Suggest an improvement','Suggestion','How could we make this page better?']};
var pageName=(document.querySelector('header h1')||{}).textContent||document.title;pageName=pageName.replace(/\s+/g,' ').trim();
var n=0,slug=(location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/)||[])[1]||'hub',cards=[];
function txt(tag,cls,t){var e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e}
/* answered questions, fetched once for the page and shown in their section */
function showQA(items){cards.forEach(function(c){var mine=items.filter(function(it){return c.all||it.s===c.id});var w=c.box.querySelector('.apcask-qa');
 if(!mine.length){w.hidden=true;return}w.hidden=false;w.querySelector('.apcask-qn').textContent=mine.length;var ul=w.querySelector('ul');ul.textContent='';
 mine.forEach(function(it,k){var li=document.createElement('li'),d=document.createElement('details');if(k===0&&mine.length<3)d.open=true;
  var sm=document.createElement('summary');sm.appendChild(txt('i','apcask-q','Q'));var q=txt('span','',it.q);q.setAttribute('translate','no');sm.appendChild(q);d.appendChild(sm);
  var a=txt('div','apcask-a');a.appendChild(txt('i','apcask-q','A'));var at=txt('div','',it.a);at.setAttribute('translate','no');a.appendChild(at);d.appendChild(a);
  var m=txt('small','apcask-by');var who=txt('span','',it.n||'');who.setAttribute('translate','no');m.appendChild(it.n?who:txt('span','','Visitor'));
  if(it.d){m.appendChild(document.createTextNode(' · '));m.appendChild(txt('span','',it.d))}m.appendChild(document.createTextNode(' · '));m.appendChild(txt('span','','Answered by APC'));d.appendChild(m);
  li.appendChild(d);ul.appendChild(li)})})}
function loadQA(){if(!QA_URL)return;fetch(QA_URL+(QA_URL.indexOf('?')<0?'?':'&')+'page='+encodeURIComponent(slug)).then(function(r){return r.json()})
 .then(function(j){if(j&&j.ok&&j.items)showQA(j.items)}).catch(function(){})}

function build(sec){
 var i=btns.findIndex?btns.findIndex(function(b){return b.dataset.tab===sec.id}):-1;
 var secName=i>=0?btns[i].textContent.replace(/\s+/g,' ').trim():'';
 var secNo=i>=0?String(i+1).padStart(2,'0'):'';
 var id='apcask'+(++n),opened=0,kind='q';
 var box=document.createElement('aside');box.className='apcask';box.setAttribute('aria-label','Questions & feedback');
 box.innerHTML='<div class="apcask-h"><div class="apcask-ic">'+ICON+'</div><div><b>Questions & feedback</b><span>Ask the APC team about this section, or tell us how to make this page better.</span></div></div>'+
  '<div class="apcask-qa" hidden><h4><span>Answered questions</span><span class="apcask-qn">0</span></h4><ul></ul></div>'+
  '<div class="apcask-ch" role="group" aria-label="Questions & feedback">'+Object.keys(KINDS).map(function(k){return '<button type="button" data-k="'+k+'" aria-pressed="false" aria-controls="'+id+'"><i aria-hidden="true">'+KINDS[k][0]+'</i><span>'+KINDS[k][1]+'</span></button>'}).join('')+'</div>'+
  '<form id="'+id+'" hidden novalidate>'+
   (secName?'<div class="apcask-ab"><span>About this section:</span> <b><i></i> · <span></span></b></div>':'')+
   '<label for="'+id+'m"><span>Your message</span></label><textarea id="'+id+'m" name="message" required maxlength="3000" rows="4"></textarea>'+
   '<div class="apcask-2"><label><span>Name</span><input type="text" name="name" autocomplete="name" maxlength="80"></label>'+
   '<label><span class="apcask-el">Email</span><input type="email" name="email" autocomplete="email" maxlength="120"></label></div>'+
   '<div class="apcask-hp" aria-hidden="true"><label>Leave empty<input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></label></div>'+
   '<label class="apcask-cs" hidden><input type="checkbox" name="consent" checked><span>APC may publish my question and its answer on this page (without my email).</span></label>'+
   '<p class="apcask-pv">Sent only to the APC team (apcproject.com). Your email is used only to reply to you.</p>'+
   '<div class="apcask-act"><button type="submit" class="apcask-send">Send</button><button type="button" class="apcask-x">Close</button></div>'+
   '<p class="apcask-st" role="status" aria-live="polite"></p></form>';
 if(secName){box.querySelector('.apcask-ab i').textContent=secNo;box.querySelector('.apcask-ab b span').textContent=secName}
 var f=box.querySelector('form'),ta=f.querySelector('textarea'),em=f.querySelector('input[type=email]'),nm=f.querySelector('input[name=name]'),
  stt=f.querySelector('.apcask-st'),cs=f.querySelector('.apcask-cs'),send=f.querySelector('.apcask-send'),el=f.querySelector('.apcask-el'),cb=[].slice.call(box.querySelectorAll('.apcask-ch button'));
 function pick(k){kind=k;cb.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===k?'true':'false')});
  ta.setAttribute('placeholder',KINDS[k][3]);el.textContent=k==='q'?'Email (needed for a reply)':'Email (optional)';em.required=k==='q';cs.hidden=!QA_URL||k!=='q';
  if(f.hidden){f.hidden=false;opened=Date.now();msg('','')}setTimeout(function(){try{ta.focus({preventScroll:true})}catch(e){ta.focus()}},30)}
 cb.forEach(function(b){b.addEventListener('click',function(){pick(b.dataset.k)})});
 box.querySelector('.apcask-x').addEventListener('click',function(){f.hidden=true;cb.forEach(function(b){b.setAttribute('aria-pressed','false')})});
 function msg(cls,html){stt.className='apcask-st'+(cls?' '+cls:'');stt.innerHTML=html}
 function lang(){return (window.APCLang&&window.APCLang.lang)||'en'}
 function recent(){var t=[];try{t=JSON.parse(localStorage.getItem('apc-ask')||'[]')}catch(e){}var now=Date.now();return t.filter(function(x){return now-x<6e5})}
 function mark(){var t=recent();t.push(Date.now());try{localStorage.setItem('apc-ask',JSON.stringify(t))}catch(e){}}
 function done(){mark();f.reset();pick(kind);msg('ok','<b>Thank you!</b> <span>Your message has been sent to the APC team.</span>');}
 var hot='<span>Hotline / Zalo:</span> <a href="'+ZALO+'" target="_blank" rel="noopener">'+HOTLINE+'</a>';
 f.addEventListener('submit',function(e){e.preventDefault();
  var text=ta.value.trim(),mail=em.value.trim();
  if(text.length<3){msg('err','<span>Please write your message first.</span>');ta.focus();return}
  if(mail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)||(kind==='q'&&!mail)){msg('err','<span>Please enter a valid email so we can reply.</span>');em.focus();return}
  if(f.querySelector('[name=botcheck]').checked||Date.now()-opened<2500){done();return}   /* bots: pretend it went through */
  if(recent().length>=5){msg('err','<span>You have sent several messages just now. Please try again in a few minutes.</span>');return}
  var label=KINDS[kind][2],where=secName?secNo+' · '+secName:'';
  var data={access_key:ACCESS_KEY,subject:'[APC Explorer] '+label+' · '+pageName+(where?' · '+where:''),from_name:'APC Explorers website',
   type:label,page:pageName,section:where,message:text,name:nm.value.trim()||'(not given)',email:mail||'(not given)',
   language:lang(),url:location.href.split('#')[0]+(sec.id&&sec.tagName==='SECTION'?'#'+sec.id:''),embedded_in:(window.self!==window.top&&document.referrer)||'',botcheck:''};
  if(!mail)delete data.email;
  if(QA_URL){var qd={slug:slug,section_id:sec.tagName==='SECTION'?sec.id:'',type:label,page:pageName,section:where,message:text,name:nm.value.trim(),email:mail,
    consent:kind==='q'&&cs.querySelector('input').checked,language:lang(),url:data.url,embedded_in:data.embedded_in,botcheck:''};
   send.disabled=true;msg('','<span>Sending…</span>');
   /* text/plain keeps it a simple request (no preflight), which Apps Script web apps accept */
   fetch(QA_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(qd)})
    .then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)throw j;done();if(qd.consent)msg('ok','<b>Thank you!</b> <span>Your message has been sent to the APC team.</span> <span>Once answered, it will appear here.</span>')})
    .catch(function(){msg('err','<span>Sorry, the message could not be sent. Please try again, or contact us:</span> '+hot)})
    .then(function(){send.disabled=false});return}
  if(!ACCESS_KEY){
   if(FALLBACK_EMAIL){var body=label+' · '+pageName+(where?' · '+where:'')+'\n'+data.url+'\n\n'+text+'\n\n'+(nm.value.trim()||'');
    window.open('mailto:'+FALLBACK_EMAIL+'?subject='+encodeURIComponent(data.subject)+'&body='+encodeURIComponent(body),'_top');
    msg('ok','<span>Your mail app has opened with the message. Press send there.</span>')}
   else msg('err','<span>Online sending is being set up. Please contact us:</span> '+hot);return}
  send.disabled=true;msg('','<span>Sending…</span>');
  fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)})
   .then(function(r){return r.json().then(function(j){if(!r.ok||!j.success)throw j;done()})})
   .catch(function(){msg('err','<span>Sorry, the message could not be sent. Please try again, or contact us:</span> '+hot)})
   .then(function(){send.disabled=false})});
 cards.push({box:box,id:sec.tagName==='SECTION'?sec.id:'',all:sec.tagName!=='SECTION'});
 return box}

targets.forEach(function(sec){if(sec.querySelector(':scope > .apcask'))return;var b=build(sec),nx=sec.querySelector(':scope > .apcnext');
 var ft=sec===document.body&&document.getElementById('apcfoot');
 if(nx)sec.insertBefore(b,nx);else if(ft)sec.insertBefore(b,ft);else sec.appendChild(b)});
loadQA();
})();
