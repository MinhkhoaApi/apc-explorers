/* Kitchen layouts: geometry, checks, cabinets, walking, best places. No DOM, so it runs in Node too. */
(root=>{
'use strict';
const fmt=(n,d=0)=>{const p=10**d;return (Math.round(n*p)/p).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})};
const DC=600; /* counter depth */
const AP={F:{w:700,dep:650,name:'Fridge',col:'var(--mute)'},S:{w:800,dep:600,name:'Sink',col:'var(--blue)'},H:{w:750,dep:600,name:'Hob',col:'var(--red)'}};
const LAY={one:'One wall',gal:'Galley',L:'L-shape',U:'U-shape',G:'G-shape, peninsula',I:'L-shape with island'};
const DEF={
 one:{W:3600,D:2400,p:{F:[0,350],S:[0,1700],H:[0,3100]}},
 gal:{W:3000,D:2400,p:{F:[0,400],S:[0,1900],H:[1,1500]}},
 L:{W:3300,D:3000,p:{S:[0,1700],H:[1,1100],F:[0,2900]}},
 U:{W:2700,D:3000,p:{S:[0,1350],F:[1,1800],H:[2,1100]}},
 G:{W:3000,D:3300,p:{S:[0,1500],F:[1,1200],H:[2,1300]}},
 I:{W:3900,D:3900,iw:1800,ic:1100,p:{F:[0,3300],S:[2,900],H:[0,1500]}}
};
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- geometry ---------- */
const R=(ax,ay,ux,uy,len,dep,nx,ny)=>({ax,ay,ux,uy,len,dep,nx,ny});
function geom(lay,c){
 const W=c.W,D=c.D,d=DC,g={runs:[],ctr:[],walls:[],obs:[],aisles:[],free:null};
 const top=()=>{g.ctr.push([0,0,W,d]);g.runs.push(R(0,0,1,0,W,d,0,1))};
 if(lay==='one'){top();g.walls=['T','R','B','L'];g.aisles.push({x1:W-200,y1:d,x2:W-200,y2:D,v:D-d,k:'work',t:'Clear floor in front'});g.free=[0,d,W,D]}
 if(lay==='gal'){top();g.ctr.push([0,D-d,W,d]);g.runs.push(R(0,D,1,0,W,d,0,-1));g.walls=['T','B'];g.aisles.push({x1:W-200,y1:d,x2:W-200,y2:D-d,v:D-2*d,k:'work',t:'Aisle between runs'});g.free=[0,d,W,D-d]}
 if(lay==='L'){top();g.ctr.push([0,d,d,D-d]);g.runs.push(R(0,d,0,1,D-d,d,1,0));g.walls=['T','L'];g.free=[d,d,W,D]}
 if(lay==='U'){top();g.ctr.push([0,d,d,D-d],[W-d,d,d,D-d]);g.runs.push(R(0,d,0,1,D-d,d,1,0),R(W,d,0,1,D-d,d,-1,0));g.walls=['T','L','R'];g.aisles.push({x1:d,y1:D-250,x2:W-d,y2:D-250,v:W-2*d,k:'work',t:'Between the arms',u:1});g.free=[d,d,W-d,D]}
 if(lay==='G'){const Lp=Math.max(600,W-d-914);top();g.ctr.push([0,d,d,D-2*d],[W-d,d,d,D-d],[0,D-d,Lp,d]);g.runs.push(R(0,d,0,1,D-2*d,d,1,0),R(W,d,0,1,D-d,d,-1,0),R(0,D,1,0,Lp,d,0,-1));g.walls=['T','L','R'];g.obs.push([0,D-d,Lp,d]);
  g.aisles.push({x1:d,y1:D-d-200,x2:W-d,y2:D-d-200,v:W-2*d,k:'work',t:'Between the arms',u:1},{x1:d+200,y1:d,x2:d+200,y2:D-d,v:D-2*d,k:'work',t:'To the peninsula'},{x1:Lp,y1:D-300,x2:W-d,y2:D-300,v:W-d-Lp,k:'walk',t:'Entry beside the peninsula'});g.free=[d,d,W-d,D-d]}
 if(lay==='I'){/* arm 0: one wall and an island facing it, no side counter */const arm=c.arm!==0,ic=c.ic,iw=c.iw,ix=arm?d+ic:Math.max(0,Math.round((W-iw)/2)),iy=d+ic;top();if(arm)g.ctr.push([0,d,d,D-d]);g.ctr.push([ix,iy,iw,900]);g.runs.push(R(0,d,0,1,arm?D-d:0,d,1,0),R(ix,iy+450,1,0,iw,450,0,-1));g.walls=['T','L'];g.obs.push([ix,iy,iw,900]);
  g.aisles.push({x1:ix+iw-200,y1:d,x2:ix+iw-200,y2:iy,v:ic,k:'work',t:'Counter to island'},{x1:arm?d:0,y1:iy+700,x2:ix,y2:iy+700,v:arm?ic:ix,k:arm?'work':'walk',t:arm?'Side counter to island':'Island to room edge'},{x1:ix+iw,y1:iy+450,x2:W,y2:iy+450,v:W-ix-iw,k:'walk',t:'Island to room edge'},{x1:ix+200,y1:iy+900,x2:ix+200,y2:D,v:D-iy-900,k:'walk',t:'Island to room edge'});
  g.free=[arm?d:0,iy+900,W,D]}
 return g;
}
function place(g,pt,k){
 const r=g.runs[pt[0]]||g.runs[0],a=AP[k],w=a.w,s=Math.min(Math.max(pt[1],w/2),Math.max(w/2,r.len-w/2));
 const bx=r.ax+r.ux*s,by=r.ay+r.uy*s,dep=r.dep===450?450:a.dep;
 return{r:g.runs.indexOf(r),s,bx,by,vx:bx+r.nx*dep,vy:by+r.ny*dep,run:r,w,dep};
}
function clipLen(x1,y1,x2,y2,[rx,ry,rw,rh]){ /* length of segment inside rectangle (shrunk 1 mm so touching edges do not count) */
 rx+=1;ry+=1;rw-=2;rh-=2;let t0=0,t1=1;const dx=x2-x1,dy=y2-y1;
 const P=[-dx,dx,-dy,dy],Q=[x1-rx,rx+rw-x1,y1-ry,ry+rh-y1];
 for(let i=0;i<4;i++){if(P[i]===0){if(Q[i]<0)return 0}else{const t=Q[i]/P[i];if(P[i]<0){if(t>t1)return 0;if(t>t0)t0=t}else{if(t<t0)return 0;if(t<t1)t1=t}}}
 return Math.hypot(dx,dy)*(t1-t0);
}
/* counter needed beside each centre; a kitchen with little frontage uses the small set. [small side, big side] */
const LAND={big:{S:[457,610],H:[305,381],F:[0,381]},small:{S:[300,450],H:[200,300],F:[0,300]}},landOf=g=>g.runs.reduce((s,r)=>s+r.len,0)<(g.runs.filter(r=>r.len>1).length>1?4700:4000)?LAND.small:LAND.big;
function analyse(lay,c,opt){
 const g=geom(lay,c),P={};for(const k of 'FSH')P[k]=place(g,c.p[k],k);
 const L=(a,b)=>Math.hypot(P[a].vx-P[b].vx,P[a].vy-P[b].vy);
 const legs=[['Fridge to sink','F','S'],['Sink to hob','S','H'],['Hob to fridge','H','F']].map(([n,a,b])=>({n,a,b,v:L(a,b)}));
 const tot=legs.reduce((s,l)=>s+l.v,0),checks=[];
 legs.forEach(l=>{const ok=l.v>=1200&&l.v<=2700;checks.push({ok,adv:1,t:`${l.n} ${fmt(l.v/1000,2)} m`,why:ok?'Inside 1.2 to 2.7 m.':(l.v<1200?'Shorter than 1.2 m: the two centres crowd each other.':'Longer than 2.7 m: too many steps.')})});
 checks.push({ok:tot<=7925,adv:1,t:`Triangle total ${fmt(tot/1000,2)} m`,why:tot<=7925?'Within the 7.9 m limit.':'Over 7.9 m: move the three centres closer.'});
 legs.forEach(l=>g.obs.forEach(o=>{const x=clipLen(P[l.a].vx,P[l.a].vy,P[l.b].vx,P[l.b].vy,o);if(x>0)checks.push({ok:x<=305,adv:1,t:`${l.n} crosses the ${lay==='I'?'island':'peninsula'} by ${fmt(x)} mm`,why:x<=305?'Within the 305 mm allowance.':'More than 305 mm: the leg cuts through the counter. Move one end.'})}));
 const need=k=>k==='walk'?(opt.acc?1067:914):Math.max(opt.cooks==='2'?1219:1067,opt.acc?1524:0);
 g.aisles.forEach(a=>{const n=need(a.k);a.need=n;a.ok=a.v>=n;checks.push({ok:a.ok,t:`${a.t} ${fmt(a.v)} mm`,why:a.ok?`At least ${fmt(n)} mm needed.`:`Below ${fmt(n)} mm ${a.k==='walk'?'for a walkway':opt.cooks==='2'?'for two cooks':'for one cook'}${opt.acc&&a.k!=='walk'?' or a wheelchair':''}.`})});
 /* landing areas */
 const N=landOf(g),sm=N===LAND.small?' A small kitchen: less than usual, still workable.':'';
 g.runs.forEach((r,ri)=>{const it=Object.entries(P).filter(([k,p])=>p.r===ri).sort((a,b)=>a[1].s-b[1].s);
  it.forEach(([k,p],i)=>{const pv=it[i-1],nx=it[i+1];const lo=p.s-p.w/2-(pv?pv[1].s+pv[1].w/2:0),hi=(nx?nx[1].s-nx[1].w/2:r.len)-(p.s+p.w/2);
   if(nx&&hi<0)checks.push({ok:false,t:`${AP[k].name} overlaps the ${AP[nx[0]].name.toLowerCase()}`,why:'Two appliances share the same counter space. Slide one along.'});
   const a=Math.max(lo,hi,0),b=Math.max(Math.min(lo,hi),0);
   if(k==='S')checks.push({ok:a>=N.S[1]&&b>=N.S[0],t:`Sink landing ${fmt(b)} and ${fmt(a)} mm`,why:sm?'Needs 450 on one side and 300 on the other.'+sm:'Needs 610 on one side and 457 on the other.'});
   if(k==='H')checks.push({ok:a>=N.H[1]&&b>=N.H[0],t:`Hob landing ${fmt(b)} and ${fmt(a)} mm`,why:sm?'Needs 200 on one side and 300 on the other.'+sm:'Needs 305 on one side and 381 on the other.'});
   if(k==='F')checks.push({ok:a>=N.F[1],t:`Fridge landing ${fmt(a)} mm`,why:sm?'Needs 300 on the handle side.'+sm:'Needs 381 on the handle side, or a counter within 1,219 across.'});
  })});
 corners(lay,c).forEach((z,i)=>z.forEach(q=>{for(const k in P)if(P[k].r===i&&Math.min(q[1],P[k].s+P[k].w/2)-Math.max(q[0],P[k].s-P[k].w/2)>20)checks.push({ok:false,t:`${AP[k].name} is stuck in the corner`,why:'The next run blocks its front. Slide it out of the corner.'})}));
 let wc=null;if(opt.acc&&g.free){const[x1,y1,x2,y2]=g.free;wc={x:(x1+x2)/2,y:(y1+y2)/2,ok:Math.min(x2-x1,y2-y1)>=1525};checks.push({ok:wc.ok,t:`Turning circle ${wc.ok?'fits':'does not fit'}`,why:`Free floor ${fmt(x2-x1)} × ${fmt(y2-y1)} mm; a 1,525 mm circle is needed.`})}
 return{g,P,legs,tot,checks,wc};
}

/* ---------- corners, cabinets, best places, walking ---------- */
/* parts of a run whose front is hidden by the next run */
function corners(lay,c){const W=c.W,d=DC;if(lay==='I'&&c.arm===0)return[[],[],[]];if(lay==='L'||lay==='I')return[[[0,d]],[]].concat(lay==='I'?[[]]:[]);if(lay==='U')return[[[0,d],[W-d,W]],[],[]];if(lay==='G')return[[[0,d],[W-d,W]],[],[],[[0,d]]];return[[],[],[]]}
const cut=(a,b,L)=>L.reduce((G,[x,y])=>G.flatMap(([p,q])=>y<=p||x>=q?[[p,q]]:[[p,x],[y,q]].filter(s=>s[1]-s[0]>1)),[[a,b]]);
/* base, tall and wall cabinets from the plan; o: {dw,oven,tall,win,ut} */
function units(lay,c,o={}){
 const g=geom(lay,c),P={};for(const k of 'FSH')P[k]=place(g,c.p[k],k);const Z=corners(lay,c),U=[];const wallRun=i=>!(lay==='I'&&i===2||lay==='G'&&i===3);
 let dw=o.dw?1:0,ov=o.oven?1:0,ta=o.tall?1:0;
 g.runs.forEach((r,ri)=>{const z=Z[ri]||[],ap=Object.entries(P).filter(q=>q[1].r===ri).map(([k,p])=>[k,p.s-p.w/2,p.s+p.w/2]).sort((a,b)=>a[1]-b[1]);
  ap.forEach(([k,a,b])=>U.push({r:ri,a,b,k:{F:'fridge',S:'sink',H:'hob'}[k],dep:r.dep}));z.forEach(([a,b])=>{cut(a,b,ap.map(q=>[q[1],q[2]])).forEach(q=>U.push({r:ri,a:q[0],b:q[1],k:'corner',dep:r.dep}))});
  let G=cut(0,r.len,[...ap.map(q=>[q[1],q[2]]),...z]);const take=(w,near,k,tight)=>{let best=null;for(const q of G){if(q[1]-q[0]<w-1)continue;for(const s of [q[0],q[1]-w]){const d=near.length?Math.min(...near.map(n=>Math.min(Math.abs(s-n[1]),Math.abs(s+w-n[0])))):0;const e=tight?q[1]-q[0]:0;if(!best||d<best.d-1||tight&&d<best.d+1&&e<best.e)best={d,s,e}}}if(!best)return false;U.push({r:ri,a:best.s,b:best.s+w,k,dep:r.dep});G=G.flatMap(q=>best.s>=q[0]-1&&best.s+w<=q[1]+1?[[q[0],best.s],[best.s+w,q[1]]].filter(s=>s[1]-s[0]>1):[q]);return true};
  const nr=k=>ap.filter(q=>q[0]===k).map(q=>[q[1],q[2]]);if(dw&&nr('S').length){if(take(600,nr('S'),'dish')||take(450,nr('S'),'dish'))dw=0}
  if(ta&&wallRun(ri)&&nr('F').length&&G.reduce((s,q)=>s+q[1]-q[0],0)>1199&&take(600,nr('F'),'tall',1))ta=0;
  for(const q of G){let a=q[0],L=q[1]-q[0];if(L<1)continue;if(L<120){U.push({r:ri,a,b:q[1],k:'fill',dep:r.dep});continue}const byHob=nr('H').some(n=>Math.abs(n[1]-a)<2||Math.abs(n[0]-q[1])<2);let sp=0;if(byHob&&L>=750){sp=200;const right=nr('H').some(n=>Math.abs(n[0]-q[1])<2);U.push(right?{r:ri,a:q[1]-200,b:q[1],k:'spice',dep:r.dep}:{r:ri,a,b:a+200,k:'spice',dep:r.dep});if(!right)a+=200;L-=200}
   const n=Math.max(1,Math.ceil((L-1)/900)),w=Math.floor(L/n/50)*50||L;for(let i=0;i<n;i++)U.push({r:ri,a:a+i*w,b:a+(i+1)*w,k:'base',dep:r.dep});if(L-n*w>1)U.push({r:ri,a:a+n*w,b:a+L,k:'fill',dep:r.dep})}});
 U.sort((a,b)=>a.r-b.r||a.a-b.a);U.forEach((u,i)=>{u.id=u.r+'_'+Math.round(u.a/50);u.w=u.b-u.a;u.st=u.k==='base'?((o.ut||{})[u.id]||'draw'):'';if(u.k==='hob')u.oven=ov&&!(o.tall&&!ta);u.wall=wallRun(u.r)&&u.k!=='tall'&&u.k!=='corner'&&!(u.k==='sink'&&o.win)&&u.w>=150});
 /* wall cupboard over a blind corner belongs to the top run */
 U.forEach(u=>{if(u.k==='corner'&&wallRun(u.r)&&u.w>=300)u.wall=true;u.up=!u.wall?'':u.k==='hob'?'hood':u.k==='fridge'?'over':'wall'});return{U,P,g,noDish:!!dw,noTall:!!ta}}
/* litres that really hold things */
const VOL={draw:.62,door:.42,pull:.55};function litres(u,o={}){const w=u.w/1000,d=u.dep/1000-.05;let v=0;if(u.k==='base')v=w*d*.72*VOL[u.st];else if(u.k==='spice')v=w*d*.72*.55;else if(u.k==='sink')v=w*d*.72*.28;else if(u.k==='corner')v=w*d*.72*(o.carousel?.45:.2);else if(u.k==='tall')v=w*d*2.05*(o.oven?.4:.6);else if(u.k==='hob'&&!u.oven)v=w*d*.72*.5;let up=0;if(u.up==='wall')up=w*.32*.7*.62;if(u.up==='over')up=w*.55*.35*.5;if(o.plinth&&/base|sink|corner|hob/.test(u.k)&&u.k!=='corner')v+=w*d*.1*.8;return{lo:v*1000,up:up*1000}}
/* where the cook stands to prepare: the widest free top next to the sink or hob */
function prep(lay,c,o){const {U,P,g}=units(lay,c,o),F=[];g.runs.forEach((r,i)=>{let a=null,b=0;const push=()=>{if(a!=null)F.push({r:i,a,b,w:b-a});a=null};U.filter(u=>u.r===i).forEach(u=>{if(/base|spice|fill|dish|corner/.test(u.k)){if(a==null)a=u.a;b=u.b}else push()});push()});if(!F.length)return null;const at=f=>{const r=g.runs[f.r],s=(f.a+f.b)/2;return{x:r.ax+r.ux*s+r.nx*(r.dep+60),y:r.ay+r.uy*s+r.ny*(r.dep+60)}};let best=null;for(const f of F){const p=at(f),d=Math.hypot(p.x-P.S.vx,p.y-P.S.vy)+Math.hypot(p.x-P.H.vx,p.y-P.H.vy),v=Math.min(f.w,1200)*1.6-d;if(!best||v>best.v)best={v,f,...p}}return{...best,w:best.f.w,F}}
/* a path between two standing points that walks round the island or peninsula */
function hop(g,a,b){const o=g.obs.find(o=>clipLen(a.x,a.y,b.x,b.y,o)>150);if(!o)return[a,b];const m=250,C=[[o[0]-m,o[1]-m],[o[0]+o[2]+m,o[1]-m],[o[0]-m,o[1]+o[3]+m],[o[0]+o[2]+m,o[1]+o[3]+m]].map(q=>({x:q[0],y:q[1]}));let best=null;for(const p of C)for(const q of [null,...C]){const L=q?[a,p,q,b]:[a,p,b];let bad=0,d=0;for(let i=1;i<L.length;i++){d+=Math.hypot(L[i].x-L[i-1].x,L[i].y-L[i-1].y);if(clipLen(L[i-1].x,L[i-1].y,L[i].x,L[i].y,o)>5)bad=1}if(!bad&&(!best||d<best.d))best={d,L}}return best?best.L:[a,b]}
const plen=L=>L.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-L[i].x,p.y-L[i].y),0);
function stand(lay,c,o){const {P,g}=units(lay,c,o),q=prep(lay,c,o),St={};for(const k of 'FSH'){const p=P[k];St[k]={x:p.bx+p.run.nx*(p.run.dep+280),y:p.by+p.run.ny*(p.run.dep+280)}}if(q){const r=g.runs[q.f.r],pref=Math.min(q.f.w/2,600),mid=(q.f.a+q.f.b)/2,toS=P.S.r===q.f.r?Math.sign(P.S.s-mid):0,s=Math.max(q.f.a+Math.min(300,q.f.w/2),Math.min(q.f.b-Math.min(300,q.f.w/2),mid+toS*Math.max(0,q.f.w/2-pref)));St.P={x:r.ax+r.ux*s+r.nx*(r.dep+280),y:r.ay+r.uy*s+r.ny*(r.dep+280)}}else St.P=St.S;const f=g.free||[600,600,c.W,c.D];St.T=lay==='I'?{x:g.obs[0][0]+g.obs[0][2]/2,y:Math.min(c.D-150,g.obs[0][1]+1150)}:lay==='G'?{x:Math.max(700,c.W-DC-460),y:c.D+350}:lay==='gal'?{x:c.W-100,y:c.D/2}:{x:(f[0]+f[2])/2,y:c.D-150};return{St,g}}
function walk(lay,c,seq,o){const {St,g}=stand(lay,c,o);let d=0;const L=[];for(let i=1;i<seq.length;i++){const p=hop(g,St[seq[i-1]],St[seq[i]]);L.push(p);d+=plen(p)}return{d:d/1000,L,St}}
/* try many places for fridge, sink and hob; keep the plan with fewest faults, then the shortest cooking walk */
function best(lay,c0,opt,o,seq){const c=clone(c0),q0=c,g=geom(lay,c),n=g.runs.length,isl=lay==='I'?2:lay==='G'?3:-1;const val=p=>{const q={...c,p};for(const k of 'FSH'){const r=g.runs[p[k][0]];if(!r||r.len<AP[k].w)return 1e9;if(k==='F'&&p[k][0]===isl)return 1e9}const A=analyse(lay,q,opt);let v=A.checks.filter(x=>!x.ok).length*1000;v+=walk(lay,q,seq,{}).d*14;const S=place(g,p.S,'S');if(o.win)v+=p.S[0]===0?Math.abs(S.s-c.W/2)/60-60:320;if(p.F[0]>=0){const r=g.runs[p.F[0]],e=Math.min(p.F[1]-AP.F.w/2,r.len-p.F[1]-AP.F.w/2);v+=Math.min(120,e/8)}if(p.H[0]===isl)v+=250;if(o.must){const u=units(lay,q,o);v+=(u.noDish?900:0)+(u.noTall?900:0)}for(const q of corners(lay,q0)[p.H[0]]||[]){const e=Math.max(p.H[1]-AP.H.w/2-q[1],q[0]-p.H[1]-AP.H.w/2);if(e<400)v+=(400-e)*.9}if(p.H[0]===p.S[0]){const gap=Math.abs(p.H[1]-p.S[1])-(AP.H.w+AP.S.w)/2;if(gap<900)v+=(900-gap)/3}return v};
 const Q=[];for(let a=0;a<n;a++)for(let b=0;b<n;b++)for(let e=0;e<n;e++){const L=i=>g.runs[i].len,m=a===b&&b===e?[[.1,.45,.85],[.9,.5,.12],[500,1750,3175].map(x=>x/L(a)),[500,1750,3175].map(x=>1-x/L(a))]:[.15,.5,.85].map(f=>[a===b?(f<.5?.95:.05):.5,f,e===b?(f<.5?.7:.3):a===e?.7:.5]);for(const q of m){const p={F:[a,L(a)*q[0]],S:[b,L(b)*q[1]],H:[e,L(e)*q[2]]},v=val(p);if(v<1e9)Q.push({p,v})}}
 Q.sort((x,y)=>x.v-y.v);if(c0.p&&c0.p.F){const v=val(c0.p);if(v<1e9)Q.unshift({p:clone(c0.p),v})}const seen=new Set();let B=null,num=0;for(const s of Q){const k=[s.p.F[0],s.p.S[0],s.p.H[0]].join(),kk=k+num;if(seen.has(k)&&num>4)continue;seen.add(k);if(num++>9)break;let {p,v}=s;for(const st of [400,150,50])for(let it=0,go=true;go&&it<9;it++){go=false;for(const k of 'FSH')for(const d of [-st,st]){const r=g.runs[p[k][0]],w=AP[k].w,x=Math.max(w/2,Math.min(r.len-w/2,p[k][1]+d)),q={...p,[k]:[p[k][0],x]},u=val(q);if(u<v-.01){p=q;v=u;go=true}}}if(!B||v<B.v)B={v,p}}
 if(!B)return null;{const f=B.p.F,r=g.runs[f[0]],h=AP.F.w/2,z=corners(lay,c0)[f[0]]||[];for(const e of [h,r.len-h])if(Math.abs(f[1]-e)<360&&Math.abs(f[1]-e)>1&&!z.some(q=>e>q[0]&&e<q[1])){const q={...B.p,F:[f[0],e]};if(val(q)<=B.v+130)B.p=q}}for(const k of 'FSH')B.p[k][1]=Math.round(B.p[k][1]/25)*25;return B.p}
root.KitEngine={landOf,DC,AP,LAY,DEF,clone,geom,place,clipLen,analyse,corners,units,litres,prep,hop,plen,stand,walk,best};
if(typeof module!=='undefined')module.exports=root.KitEngine;
})(typeof self!=='undefined'?self:globalThis);
