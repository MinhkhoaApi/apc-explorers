/* APC explorers: English / Vietnamese / Chinese switch shared by every page (see STYLE.md, "Language").
   Loaded by apc-nav.js (pages without it load ../apc-lang.js directly). Pages are written in English;
   the Vietnamese and Chinese text of a page live next to it in vi.json and zh.json: {"English text": "Tiếng Việt", ...}.
   - A key without "<" matches one text node (whitespace collapsed), or an attribute (title, placeholder, aria-label, alt).
   - A key with "<" matches the inner HTML of one element that holds only inline markup, so word order can change.
   - {0}, {1}… in a key match a number (calculator results), {*0} any text; the value repeats them where Vietnamese needs them.
   A page written in Vietnamese (<html lang="vi">) has en.json and zh.json instead, keyed by its Vietnamese text; VI then shows it as written.
   Shared words (menu bar, next card, footer, topic names) are in COMMON below. Make or update a page's vi.json / zh.json with tools/vi-extract.js.
   The choice is kept for every page (localStorage) and can be forced in a link or embed: ?lang=vi, ?lang=zh or ?lang=en. */
(function(){
if(window.APCLang||!document.body)return;
var KEY='apc-lang';
var ZH_COMMON={
 'Next · {0}':'下一节 · {0}','{*0} →':'{*0} →','Section {0} of {1} done':'已完成第 {0}/{1} 节',
 'You finished this page · next topic':'本页已读完 · 下一主题','Open the next explorer in the series.':'打开本系列的下一个查询页。',
 '↑ Back to top':'↑ 返回顶部','⟲ Back to section 01':'⟲ 回到第 01 节','⌂ All topics':'⌂ 全部主题',
 'Menu':'目录','Next section':'下一节','Previous section':'上一节','What next':'下一步','Sections':'章节','Back to top':'返回顶部','↑ Top':'↑ 顶部','<b>↑</b>Top':'<b>↑</b>顶部',
 'Questions & feedback':'问答与意见','Ask the APC team about this section, or tell us how to make this page better.':'就本节向 APC 团队提问，或告诉我们如何改进本页。',
 'Answered questions':'已回答的问题','Visitor':'访客','Answered by APC':'APC 回答','APC may publish my question and its answer on this page (without my email).':'同意 APC 在本页公开我的问题及回答（不显示邮箱）。','Once answered, it will appear here.':'回答后将显示在此处。',
 'Ask a question':'提问','Give feedback':'反馈意见','Suggest an improvement':'改进建议','About this section:':'所属章节：',
 'Type your question about this section…':'请输入您关于本节的问题…','What was useful, unclear or missing?':'哪些内容有用、不清楚或缺少？','How could we make this page better?':'我们如何改进本页？',
 'Your message':'留言内容','Name':'姓名','Email (needed for a reply)':'电子邮箱（用于回复）','Email (optional)':'电子邮箱（可选）','Leave empty':'请留空',
 'Sent only to the APC team (apcproject.com). Your email is used only to reply to you.':'仅发送给 APC 团队（apcproject.com）。您的邮箱仅用于回复您。',
 'Send':'发送','Close':'关闭','Thank you!':'谢谢！','Your message has been sent to the APC team.':'您的留言已发送给 APC 团队。','Sending…':'正在发送…',
 'Please write your message first.':'请先填写留言内容。','Please enter a valid email so we can reply.':'请填写有效的邮箱以便我们回复。',
 'You have sent several messages just now. Please try again in a few minutes.':'您刚刚已发送多条留言，请几分钟后再试。',
 'Your mail app has opened with the message. Press send there.':'邮件应用已打开并填好内容，请在其中点击发送。',
 'Online sending is being set up. Please contact us:':'在线发送功能正在设置中，请联系我们：','Hotline / Zalo:':'热线 / Zalo：',
 'Sorry, the message could not be sent. Please try again, or contact us:':'抱歉，发送失败。请重试或联系我们：',
 'CONSTRUCTION PERMIT CONSULTING':'建筑许可咨询','Address:':'地址：','Hotline /':'热线 /','Website:':'网站：',
 '27 Street No. 2, Binh Dong Ward, Ho Chi Minh City':'胡志明市平东坊 2 号街 27 号',
 'Home Page':'首页','Featured Portfolio':'精选作品','Insights & News':'观点与新闻',
 '© 2026 APC Design Consultant. All Rights Reserved.':'© 2026 APC Design Consultant. 版权所有。',
 'Self-test':'自我测验','Source check':'来源核对','Sources':'来源','Verify':'待核实',
 'Project execution guidelines':'项目实施指南','Architecture design':'建筑设计','Vietnam building setback':'越南建筑退线',
 'Vietnam building density':'越南建筑密度','Vietnam flexible FAR':'越南弹性容积率','Natural ventilation and orientation':'自然通风与朝向',
 'Building components':'建筑构件','Civil engineering':'土木工程','Flat slab design':'无梁楼板设计','Foundation design':'基础设计',
 'Isolated footing design':'独立基础设计','Rebar detailing':'钢筋构造','Affordable house design':'经济型住宅设计','Bedroom design':'卧室设计','Gym & yoga room':'健身与瑜伽室','Construction method & QA/QC':'施工方法与 QA/QC','Signage & wayfinding':'标识与导视','Floor finishes':'地面饰面','Tiles & stone cladding':'瓷砖与石材铺贴','Terrazzo & mosaic':'水磨石与马赛克','Curtains & window treatments':'窗帘与窗饰','Vietnam apartment unit':'越南公寓户型','Kitchen design':'厨房设计','Vietnam low-rise building':'越南低层住宅','Low-rise design research':'低层住宅设计研究','Design review checklists':'设计审查清单',
 'Toilet and bathroom design':'卫生间与浴室设计','Site plan and site analysis':'总平面与场地分析','Parking design':'停车设计',
 'Urban master planning':'城市总体规划','Basement design':'地下室设计','Fire protection design':'消防设计','Refuge floor and refuge area':'避难层与避难区',
 'Architectural lighting design':'建筑照明设计','Architectural acoustics':'建筑声学','Architectural styles':'建筑风格','High-rise residential':'高层住宅',
 'Amenities design':'配套设施设计','Architectural materials':'建筑材料','Landscape utilities':'景观市政设施','Landscape design':'景观设计','Landscape elements':'景观元素',
 'Green roof design':'屋顶绿化设计','Garden types':'庭园类型','Plants and trees':'植物与乔木','Water features':'水景','Facade design':'立面设计',
 'Door and window overhang':'门窗雨篷','Building thermal transfer & envelope design':'建筑传热与围护结构设计','Heat transfer in buildings':'建筑传热',
 'Window design':'窗户设计','Microclimate design':'微气候设计','Sustainable architecture & green building':'可持续建筑与绿色建筑','Sustainable design':'可持续设计',
 'Office building design':'办公楼设计','Podium design':'裙楼设计','Resort design':'度假村设计','Architectural space':'建筑空间','Retail':'零售商业',
 'Hospital building design & healthcare architecture':'医院建筑与医疗建筑设计','Education & school building design':'教育与学校建筑设计',
 'Social housing & high-density residential design':'社会住房与高密度住宅设计','Staircase design and fire exit stairs':'楼梯与疏散楼梯设计','Elevator design guide':'电梯设计指南','Structural components':'结构构件'
};
var COMMON={vi:{
 'Next · {0}':'Tiếp theo · {0}','{*0} →':'{*0} →','Section {0} of {1} done':'Đã xong mục {0}/{1}',
 'You finished this page · next topic':'Bạn đã xem hết trang · chủ đề tiếp theo','Open the next explorer in the series.':'Mở trang tra cứu tiếp theo trong bộ.',
 '↑ Back to top':'↑ Lên đầu trang','⟲ Back to section 01':'⟲ Về mục 01','⌂ All topics':'⌂ Tất cả chủ đề',
 'Menu':'Danh mục','Next section':'Mục sau','Previous section':'Mục trước','What next':'Tiếp theo','Sections':'Các mục','Back to top':'Lên đầu trang','↑ Top':'↑ Đầu trang','<b>↑</b>Top':'<b>↑</b>Lên','↑':'↑',
 'Questions & feedback':'Hỏi đáp & góp ý','Ask the APC team about this section, or tell us how to make this page better.':'Hỏi đội ngũ APC về mục này, hoặc góp ý để trang ngày càng tốt hơn.',
 'Answered questions':'Câu hỏi đã được trả lời','Visitor':'Khách','Answered by APC':'APC trả lời','APC may publish my question and its answer on this page (without my email).':'Đồng ý để APC đăng câu hỏi và câu trả lời trên trang này (không hiện email).','Once answered, it will appear here.':'Khi được trả lời, câu hỏi sẽ hiện tại đây.',
 'Ask a question':'Đặt câu hỏi','Give feedback':'Gửi góp ý','Suggest an improvement':'Đề xuất cải thiện','About this section:':'Về mục:',
 'Type your question about this section…':'Nhập câu hỏi của bạn về mục này…','What was useful, unclear or missing?':'Điều gì hữu ích, chưa rõ hoặc còn thiếu?','How could we make this page better?':'Chúng tôi có thể cải thiện trang này như thế nào?',
 'Your message':'Nội dung','Name':'Họ tên','Email (needed for a reply)':'Email (để nhận trả lời)','Email (optional)':'Email (không bắt buộc)','Leave empty':'Để trống',
 'Sent only to the APC team (apcproject.com). Your email is used only to reply to you.':'Chỉ gửi đến đội ngũ APC (apcproject.com). Email của bạn chỉ dùng để trả lời.',
 'Send':'Gửi','Close':'Đóng','Thank you!':'Cảm ơn bạn!','Your message has been sent to the APC team.':'Nội dung đã được gửi đến đội ngũ APC.','Sending…':'Đang gửi…',
 'Please write your message first.':'Vui lòng nhập nội dung trước.','Please enter a valid email so we can reply.':'Vui lòng nhập email hợp lệ để chúng tôi trả lời.',
 'You have sent several messages just now. Please try again in a few minutes.':'Bạn vừa gửi nhiều tin liên tiếp. Vui lòng thử lại sau vài phút.',
 'Your mail app has opened with the message. Press send there.':'Ứng dụng email đã mở sẵn nội dung. Hãy bấm gửi ở đó.',
 'Online sending is being set up. Please contact us:':'Chức năng gửi trực tuyến đang được thiết lập. Vui lòng liên hệ:','Hotline / Zalo:':'Hotline / Zalo:',
 'Sorry, the message could not be sent. Please try again, or contact us:':'Rất tiếc, chưa gửi được. Vui lòng thử lại hoặc liên hệ:',
 'CONSTRUCTION PERMIT CONSULTING':'TƯ VẤN XIN PHÉP XÂY DỰNG','Address:':'Địa chỉ:','Hotline /':'Hotline /','Website:':'Website:',
 '27 Street No. 2, Binh Dong Ward, Ho Chi Minh City':'27 Đường số 2, Phường Bình Đông, TP. Hồ Chí Minh',
 'Home Page':'Trang chủ','Featured Portfolio':'Dự án tiêu biểu','Insights & News':'Góc nhìn & tin tức',
 '© 2026 APC Design Consultant. All Rights Reserved.':'© 2026 APC Design Consultant. Bảo lưu mọi quyền.',
 'Self-test':'Tự kiểm tra','Source check':'Kiểm tra nguồn','Sources':'Nguồn','Verify':'Cần kiểm tra',
 /* topic names (apc-nav.js PAGES, hub cards) */
 'Project execution guidelines':'Hướng dẫn triển khai dự án','Architecture design':'Thiết kế kiến trúc','Vietnam building setback':'Khoảng lùi công trình tại Việt Nam',
 'Vietnam building density':'Mật độ xây dựng tại Việt Nam','Vietnam flexible FAR':'Hệ số sử dụng đất (FAR) linh hoạt','Natural ventilation and orientation':'Thông gió tự nhiên và hướng nhà',
 'Building components':'Cấu kiện công trình','Civil engineering':'Kỹ thuật xây dựng','Flat slab design':'Thiết kế sàn phẳng','Foundation design':'Thiết kế móng',
 'Isolated footing design':'Thiết kế móng đơn','Rebar detailing':'Cấu tạo cốt thép','Vietnam apartment unit':'Căn hộ chung cư tại Việt Nam','Kitchen design':'Thiết kế bếp','Vietnam low-rise building':'Nhà thấp tầng tại Việt Nam','Low-rise design research':'Nghiên cứu thiết kế nhà thấp tầng','Design review checklists':'Checklist rà soát hồ sơ thiết kế',
 'Toilet and bathroom design':'Thiết kế vệ sinh và phòng tắm','Site plan and site analysis':'Tổng mặt bằng và phân tích hiện trạng','Parking design':'Thiết kế bãi đỗ xe',
 'Urban master planning':'Quy hoạch đô thị','Basement design':'Thiết kế tầng hầm','Fire protection design':'Thiết kế phòng cháy chữa cháy','Refuge floor and refuge area':'Tầng lánh nạn và gian lánh nạn',
 'Architectural lighting design':'Thiết kế chiếu sáng kiến trúc','Architectural acoustics':'Âm học kiến trúc','Architectural styles':'Phong cách kiến trúc','High-rise residential':'Nhà ở cao tầng',
 'Amenities design':'Thiết kế tiện ích','Architectural materials':'Vật liệu kiến trúc','Landscape utilities':'Tiện ích cảnh quan','Landscape design':'Thiết kế cảnh quan','Landscape elements':'Thành phần cảnh quan',
 'Green roof design':'Thiết kế mái xanh','Garden types':'Các loại sân vườn','Plants and trees':'Cây xanh','Water features':'Mặt nước cảnh quan','Facade design':'Thiết kế mặt đứng',
 'Door and window overhang':'Ô văng cửa đi và cửa sổ','Building thermal transfer & envelope design':'Truyền nhiệt và thiết kế vỏ công trình','Heat transfer in buildings':'Truyền nhiệt trong công trình',
 'Window design':'Thiết kế cửa sổ','Microclimate design':'Thiết kế vi khí hậu','Sustainable architecture & green building':'Kiến trúc bền vững & công trình xanh','Sustainable design':'Thiết kế bền vững',
 'Office building design':'Thiết kế tòa nhà văn phòng','Podium design':'Thiết kế khối đế','Resort design':'Thiết kế khu nghỉ dưỡng','Architectural space':'Không gian kiến trúc','Retail':'Thương mại bán lẻ',
 'Hospital building design & healthcare architecture':'Thiết kế bệnh viện & kiến trúc y tế','Education & school building design':'Thiết kế trường học & công trình giáo dục',
 'Social housing & high-density residential design':'Nhà ở xã hội & nhà ở mật độ cao','Staircase design and fire exit stairs':'Thiết kế cầu thang và thang thoát hiểm','Elevator design guide':'Hướng dẫn thiết kế thang máy','Structural components':'Cấu kiện kết cấu'
},
zh:ZH_COMMON,
 /* English on pages written in Vietnamese: shared words are English already; only the next-card pattern repeats its own page title */
 en:{'{*0} →':'{*0} →'}};
var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1,CODE:1,PRE:1,INPUT:1,SELECT:0,TEMPLATE:1};
var ATTRS=['title','placeholder','aria-label','alt'];
var me=document.currentScript||[].slice.call(document.scripts).filter(function(s){return /apc-lang\.js/.test(s.src)})[0];
var base=me&&me.src?me.src.replace(/apc-lang\.js([?#].*)?$/,''):'../';
var pageDir=location.href.replace(/[?#].*$/,'').replace(/[^\/]*$/,'');
var LANGS=['en','vi','zh'],NAME={en:'English',vi:'Tiếng Việt',zh:'中文（简体）'},TAG={en:'EN',vi:'VI',zh:'中文'},HTMLLANG={en:'en',vi:'vi',zh:'zh-Hans'};
var NOTE={en:'The English version of this page is being translated. Only the shared parts are translated for now.',vi:'Bản tiếng Việt của trang này đang được biên dịch. Hiện chỉ dịch phần chung.',zh:'本页中文版正在翻译中，目前仅翻译通用部分。'};
function dictUrl(l){return (pageDir===base?base+'hub/':pageDir)+l+'.json'}
var ST={},D={},P=[],plainD=null,pageDict=false,lang='en',busy=false,obs=null;
/* the language a page is written in: English, or Vietnamese for pages with <html lang="vi"> (their en.json and zh.json are keyed by the Vietnamese text) */
var SRC=(document.documentElement.getAttribute('lang')||'en').slice(0,2).toLowerCase();if(LANGS.indexOf(SRC)<0)SRC='en';
function raw(){return lang==='en'&&SRC==='en'}
function use(l){if(!ST[l]){ST[l]={D:{},P:[],plainD:null,pageDict:false,loaded:false};D=ST[l].D;P=ST[l].P;plainD=null;addDict(COMMON[l]||{})}
 var s=ST[l];D=s.D;P=s.P;plainD=s.plainD;pageDict=s.pageDict}
var origT=new Map(),origH=new Map(),origA=new Map();
function norm(s){return String(s).replace(/\s+/g,' ').trim()}
function addDict(o){for(var k in o){if(k.charAt(0)==='_'||typeof o[k]!=='string'||!o[k])continue;var n=norm(k);D[n]=o[k];
 if(/\{\*?\d\}/.test(n)){var re=n.split(/\{\*?\d\}/).map(function(x){return x.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')}),ph=n.match(/\{\*?\d\}/g);re=re.reduce(function(a,x,i){return a+(i?(ph[i-1].charAt(1)==='*'?'(.*?)':'([-+−]?\\d[\\d.,]*)'):'')+x},'');P.push([new RegExp('^'+re+'$'),o[k],(n.match(/\{\*?\d\}/g)||[]).map(function(x){return +x.replace(/\D/g,'')})])}}plainD=null;if(ST[lang])ST[lang].plainD=null}
function plain(h){if(h.indexOf('<')<0&&h.indexOf('&')<0)return h;var t=document.createElement('template');t.innerHTML=h;return norm(t.content.textContent)}
function look(k){if(!k||!/[A-Za-z]/.test(k))return null;if(Object.prototype.hasOwnProperty.call(D,k))return D[k];
 for(var i=0;i<P.length;i++){var m=k.match(P[i][0]);if(m){var v=P[i][1],ix=P[i][2];return v.replace(/\{\*?(\d)\}/g,function(_,d){var c=m[ix.indexOf(+d)+1],r=/[A-Za-z]/.test(c)&&c!==k?look(norm(c)):null;return r==null?c:r})}}
 /* teasers cut by apc-nav.js: "first words…" */
 if(/…$/.test(k)&&k.length>20){var b=k.slice(0,-1);if(!plainD){plainD=[];for(var x in D)plainD.push([plain(x),D[x]]);if(ST[lang])ST[lang].plainD=plainD}
  for(var j=0;j<plainD.length;j++)if(plainD[j][0].indexOf(b)===0){var t=plain(plainD[j][1]);return t.length>130?(lang==='zh'?t.slice(0,90):t.slice(0,127).replace(/\s+\S*$/,''))+'…':t}}
 return null}
function skip(el){for(var e=el;e&&e!==document.body;e=e.parentNode){if(e.nodeType!==1)continue;if(SKIP[e.tagName]||e.classList.contains('apclang')||e.classList.contains('notranslate')||e.getAttribute('translate')==='no')return true}return false}
/* a sentence with inline markup: some direct text with letters (" · " between links is not a sentence) */
function mixed(el){for(var c=el.firstChild;c;c=c.nextSibling)if(c.nodeType===3&&/[A-Za-z]/.test(c.nodeValue))return true;return false}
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
 restore();document.title=titleO;
 if(!raw()){walk(document.body);var t=look(norm(titleO));if(t)document.title=t}
 document.documentElement.lang=HTMLLANG[lang===SRC||pageDict?lang:SRC];if(obs)obs.takeRecords();busy=false;ui()}
function watch(on){if(!window.MutationObserver)return;if(!obs)obs=new MutationObserver(function(rs){if(busy||raw())return;busy=true;var seen=new Set();
 rs.forEach(function(r){if(r.type==='characterData'){if(!skip(r.target.parentNode))tText(r.target)}else if(r.type==='attributes'){var at=r.target,fld=at.tagName==='INPUT'||at.tagName==='TEXTAREA';if(!skip(fld?at.parentNode:at))tAttr(at)}else if(r.addedNodes.length&&!skip(r.target)){/* re-check the parent too: a script that rewrites innerHTML makes a new mixed sentence */if(r.target!==document.body&&!seen.has(r.target)){seen.add(r.target);walk(r.target)}else if(r.target===document.body)[].forEach.call(r.addedNodes,walk)}});obs.takeRecords();busy=false});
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
'html[lang^=zh] body *{font-style:normal!important}'+ /* no fake italics on Chinese */
'@media print{.apclang{display:none}}';
document.head.appendChild(st);
var GLOBE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.6 2.8 3.8 5.8 3.8 9.2s-1.2 6.4-3.8 9.2c-2.6-2.8-3.8-5.8-3.8-9.2S9.4 5.6 12 2.8z"/></svg>';
var sws=[];
function make(cls){var w=document.createElement('div');w.className='apclang '+cls;w.setAttribute('role','group');w.setAttribute('aria-label','Language / Ngôn ngữ / 语言');w.setAttribute('translate','no');
 w.innerHTML=GLOBE+LANGS.map(function(l){return '<button type="button" data-l="'+l+'" lang="'+HTMLLANG[l]+'" title="'+NAME[l]+'">'+TAG[l]+'</button>'}).join('');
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
function load(l,cb){use(l);var s=ST[l];if(l===SRC){s.loaded=s.pageDict=true;pageDict=true}if(s.loaded)return cb();
 fetch(dictUrl(l),{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(o){use(l);var keep=lang;lang=l;addDict(o);lang=keep;s.pageDict=true;if(!raw())use(lang)}).catch(function(){}).then(function(){s.loaded=true;cb()})}
var want='en';
function set(l,user){l=LANGS.indexOf(l)>0?l:'en';want=l;if(user)save(l);
 if(l==='en'&&SRC==='en'){lang='en';watch(false);apply();return}
 load(l,function(){if(want!==l)return;watch(false);use(l);lang=l;apply();watch(true);if(user&&!pageDict)note(NOTE[l])})}
var q=(location.search.match(/[?&]lang=(vi|en|zh)\b/)||[])[1],s=null;try{s=localStorage.getItem(KEY)}catch(e){}
if(q)save(q);
ui();
window.APCLang={set:set,get lang(){return lang},common:COMMON,norm:norm};
var first=q||s||SRC;if(first!=='en'||SRC!=='en')set(first);
})();
