/* Bộ render dò tia dùng chung cho trang phòng ngủ và trang bếp: chạy trên card đồ họa của người xem (WebGL2), không tải thêm thư viện, không gửi dữ liệu đi.
   mesh → cây BVH → dò tia có đèn, trời, nắng → lọc hạt → tông màu phim. Đơn vị: mét, trục y hướng lên. */
(() => {
'use strict';
/* ---------- mesh ---------- */
class Mesh {
  constructor() { this.P = []; this.N = []; this.K = []; this.f = null; this.seed = 1; }
  frame(o, a) { const c = Math.cos(a), s = Math.sin(a); this.f = { o, u: [c, s], n: [-s, c] }; this.seed = (this.seed * 7.31 + 1.7) % 97; return this; }   // x' = o + R(a)·(x, z)
  axes(o, u, n) { this.f = { o, u, n }; this.seed = (this.seed * 7.31 + 1.7) % 97; return this; }   // u, n: directions of local x and z on the floor
  pt(p) { const f = this.f; return f ? [f.o[0] + p[0] * f.u[0] + p[2] * f.n[0], p[1] + (f.o[2] || 0), f.o[1] + p[0] * f.u[1] + p[2] * f.n[1]] : p; }
  dir(n) { const f = this.f; return f ? [n[0] * f.u[0] + n[2] * f.n[0], n[1], n[0] * f.u[1] + n[2] * f.n[1]] : n; }
  tri(a, b, c, na, nb, nc, m) { this.P.push(...this.pt(a), ...this.pt(b), ...this.pt(c)); this.N.push(...this.dir(na), ...this.dir(nb), ...this.dir(nc)); this.K.push(m, this.seed); }
  grid(nu, nv, fn, m) { // smooth surface from fn(u, v)
    const V = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) V.push(fn(i / nu, j / nv)); const at = (i, j) => V[Math.max(0, Math.min(nv, j)) * (nu + 1) + Math.max(0, Math.min(nu, i))];
    const N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1); N.push(norm(cross(sub(c, d), sub(a, b)))); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; this.tri(V[a], V[c], V[b], N[a], N[c], N[b], m); this.tri(V[b], V[c], V[d], N[b], N[c], N[d], m); } return this; }
  box(x0, x1, y0, y1, z0, z1, m, r = .004, seg = 1) { // rounded box
    const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], o = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; if (Math.min(...h) <= 0) return this; r = Math.min(r, .98 * Math.min(...h));
    if (r < .0015) seg = 0; const T = []; for (let i = 0; i <= seg; i++) T.push([-1, seg ? -1 + i / seg : 0]); for (let i = 0; i <= seg; i++) T.push([1, seg ? i / seg : 0]);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, L = []; for (const [sv, tv] of T) for (const [su, tu] of T) { const d = [0, 0, 0]; d[ax] = s; d[u] = Math.tan(tu * Math.PI / 4); d[v] = Math.tan(tv * Math.PI / 4); const n = norm(d), p = [0, 0, 0]; p[ax] = o[ax] + s * (h[ax] - r) + r * n[ax]; p[u] = o[u] + su * (h[u] - r) + r * n[u]; p[v] = o[v] + sv * (h[v] - r) + r * n[v]; L.push([p, n]); }
      const w = T.length; for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = L[j * w + i], b = L[j * w + i + 1], c = L[(j + 1) * w + i], d = L[(j + 1) * w + i + 1]; this.tri(a[0], b[0], c[0], a[1], b[1], c[1], m); this.tri(b[0], d[0], c[0], b[1], d[1], c[1], m); } } return this; }
  lathe(cx, cz, prof, m, seg = 24) { // profile [[r, y], …] turned round the vertical axis
    for (let j = 0; j < prof.length - 1; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], q = norm([y1 - y0, r0 - r1, 0]); for (let i = 0; i < seg; i++) { const a = i / seg * 6.28318, b = (i + 1) / seg * 6.28318, P = (r, y, t) => [cx + r * Math.cos(t), y, cz + r * Math.sin(t)], n = t => [q[0] * Math.cos(t), q[1], q[0] * Math.sin(t)]; if (r0 > 1e-5) this.tri(P(r0, y0, a), P(r1, y1, a), P(r0, y0, b), n(a), n(a), n(b), m); if (r1 > 1e-5) this.tri(P(r0, y0, b), P(r1, y1, a), P(r1, y1, b), n(b), n(a), n(b), m); } } return this; }
  rod(a, b, r, m, seg = 10) { const d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u); for (let i = 0; i < seg; i++) { const n = t => { const q = t / seg * 6.28318; return add(mul(u, Math.cos(q)), mul(v, Math.sin(q))); }, n0 = n(i), n1 = n(i + 1), p = (o, n) => add(o, mul(n, r)); this.tri(p(a, n0), p(b, n0), p(a, n1), n0, n0, n1, m); this.tri(p(a, n1), p(b, n0), p(b, n1), n1, n0, n1, m); } return this; }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* ---------- BVH, binned by surface area ---------- */
function bvh(P) {
  const n = P.length / 9, lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), ce = new Float32Array(n * 3), id = new Uint32Array(n);
  for (let i = 0; i < n; i++) { id[i] = i; for (let k = 0; k < 3; k++) { const a = P[i * 9 + k], b = P[i * 9 + 3 + k], c = P[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c); ce[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; } }
  const O = [], NB = 12, area = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return x < 0 ? 0 : x * y + y * z + z * x; }; let count = 1; const todo = [[0, 0, n, 0]];
  while (todo.length) { const [at, s, e, dep] = todo.pop(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], ca = [1e9, 1e9, 1e9], cb = [-1e9, -1e9, -1e9]; for (let i = s; i < e; i++) for (let k = 0; k < 3; k++) { const q = id[i] * 3 + k; if (lo[q] < a[k]) a[k] = lo[q]; if (hi[q] > b[k]) b[k] = hi[q]; if (ce[q] < ca[k]) ca[k] = ce[q]; if (ce[q] > cb[k]) cb[k] = ce[q]; }
    let best = null; if (e - s > 3 && dep < 26) for (let k = 0; k < 3; k++) { const w = cb[k] - ca[k]; if (w < 1e-6) continue; const B = Array.from({ length: NB }, () => ({ n: 0, a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9] })); for (let i = s; i < e; i++) { const q = id[i] * 3, t = B[Math.min(NB - 1, (ce[q + k] - ca[k]) / w * NB | 0)]; t.n++; for (let j = 0; j < 3; j++) { if (lo[q + j] < t.a[j]) t.a[j] = lo[q + j]; if (hi[q + j] > t.b[j]) t.b[j] = hi[q + j]; } }
      const R = []; let A = [1e9, 1e9, 1e9], C = [-1e9, -1e9, -1e9], m = 0; for (let i = NB - 1; i > 0; i--) { m += B[i].n; for (let j = 0; j < 3; j++) { A[j] = Math.min(A[j], B[i].a[j]); C[j] = Math.max(C[j], B[i].b[j]); } R[i] = m * area(A, C); } A = [1e9, 1e9, 1e9]; C = [-1e9, -1e9, -1e9]; m = 0; for (let i = 0; i < NB - 1; i++) { m += B[i].n; for (let j = 0; j < 3; j++) { A[j] = Math.min(A[j], B[i].a[j]); C[j] = Math.max(C[j], B[i].b[j]); } const c = m * area(A, C) + R[i + 1]; if (m && m < e - s && (!best || c < best.c)) best = { c, k, x: i + 1, w }; } }
    if (best && best.c >= (e - s) * area(a, b) && e - s <= 6) best = null; if (!best) { O[at] = [a, s, b, e - s]; continue; }
    let i = s, j = e - 1; const { k, x, w } = best; while (i <= j) { if (Math.min(NB - 1, (ce[id[i] * 3 + k] - ca[k]) / w * NB | 0) < x) i++; else { const t = id[i]; id[i] = id[j]; id[j--] = t; } } const l = count; count += 2; O[at] = [a, l, b, 0]; todo.push([l, s, i, dep + 1], [l + 1, i, e, dep + 1]); }
  return { O, id };
}

/* ---------- shaders ---------- */
const VS = `#version 300 es
in vec2 p; void main(){gl_Position=vec4(p,0.,1.);}`;
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const TRACE = HEAD + `
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform sampler2D tN,tT,tR,tM,tU,a0,a1,a2;uniform highp sampler2DArray tA;uniform vec2 res;uniform vec3 eye,cx,cy,cz;uniform float lens,near;uniform int smp,nl,bounces;uniform vec4 sunD;uniform vec3 skyT,skyH,skyG;uniform float cityK;
#define W 2048
ivec2 ix(int i){return ivec2(i%W,i/W);}
uint S;uint pcg(){S=S*747796405u+2891336453u;uint w=((S>>((S>>28u)+4u))^S)*277803737u;return (w>>22u)^w;}float R(){return float(pcg())*2.3283064365386963e-10;}
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08;}
float bx(vec3 a,vec3 b,vec3 ro,vec3 iv,float t){vec3 u=(a-ro)*iv,v=(b-ro)*iv,l=min(u,v),h=max(u,v);float n=max(max(l.x,l.y),max(l.z,0.)),f=min(min(h.x,h.y),min(h.z,t));return n<=f?n:1e9;}
struct Hit{float t;int i;vec2 b;};
// picture on a surface: corner coordinates in tU, one layer of tA per picture
vec4 pict(int i,vec2 b,float lod){vec4 A=texelFetch(tU,ix(i*2),0),B=texelFetch(tU,ix(i*2+1),0);vec2 q=A.xy*(1.-b.x-b.y)+A.zw*b.x+B.xy*b.y;return textureLod(tA,vec3(q,B.z),lod);}
// kind: tM texel 2 .y = flag: 1 sheer, 2 casts no shadow
Hit trace(vec3 ro,vec3 rd,float t0,float tm,bool sh,out vec3 pass){
 Hit H=Hit(tm,-1,vec2(0));pass=vec3(1);vec3 iv=1./(rd+vec3(equal(rd,vec3(0)))*1e-9);int st[28];int sp=0,n=0;
 for(int g=0;g<420;g++){
  vec4 A=texelFetch(tN,ix(n*2),0),B=texelFetch(tN,ix(n*2+1),0);int a=int(A.w),c=int(B.w);
  if(c>0){for(int k=a;k<a+c;k++){vec4 P=texelFetch(tT,ix(k*3),0),E=texelFetch(tT,ix(k*3+1),0),F=texelFetch(tT,ix(k*3+2),0);vec3 q=cross(rd,F.xyz);float d=dot(E.xyz,q);if(abs(d)<1e-10)continue;float v=1./d;vec3 s=ro-P.xyz;float u=dot(s,q)*v;if(u<0.||u>1.)continue;vec3 r=cross(s,E.xyz);float w=dot(rd,r)*v;if(w<0.||u+w>1.)continue;float t=dot(F.xyz,r)*v;if(t<=t0||t>=H.t)continue;if(E.w>4.5&&pict(k,vec2(u,w),1.).a<.45)continue;
    if(sh){if(E.w>1.5&&E.w<3.5)continue;if(E.w>.5){pass*=.62;continue;}H.i=k;pass=vec3(0);return H;}
    H=Hit(t,k,vec2(u,w));}
   if(sp==0)break;n=st[--sp];continue;}
  vec4 a0_=texelFetch(tN,ix(a*2),0),a1_=texelFetch(tN,ix(a*2+1),0),b0=texelFetch(tN,ix(a*2+2),0),b1=texelFetch(tN,ix(a*2+3),0);float x=bx(a0_.xyz,a1_.xyz,ro,iv,H.t),y=bx(b0.xyz,b1.xyz,ro,iv,H.t);
  if(x>1e8&&y>1e8){if(sp==0)break;n=st[--sp];}else if(x<=y){if(y<1e8&&sp<28)st[sp++]=a+1;n=a;}else{if(x<1e8&&sp<28)st[sp++]=a;n=a+1;}
 }return H;}
vec3 sky(vec3 d){float y=d.y;vec3 c=y>0.?mix(skyH,skyT,pow(min(1.,y*1.6),.6)):mix(skyH,skyG,min(1.,-y*7.));
 if(cityK<0.&&y<.16&&y>-.6){float g=fb(d*vec3(5.,8.,5.)+3.),h=.02+.13*vn(vec3(d.x*4.,2.,d.z*4.));c=mix(c,mix(vec3(.55,.95,.32),vec3(1.7,2.2,.95),smoothstep(.35,.65,g))*-cityK,smoothstep(h+.03,h-.05,y)*.85);}
 if(cityK>0.&&y<.10&&y>-.35){vec2 q=vec2(atan(d.x,-d.z)*26.,y*30.),i=floor(q),f=fract(q)-.5;float r=h1(vec3(i,3.));c+=cityK*step(.72,r)*smoothstep(.42,.12,length(f))*mix(vec3(1.,.55,.22),vec3(1.,.85,.6),h1(vec3(i,9.)));}return c;}
mat3 bas(vec3 n){float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),b=n.x*n.y*a;return mat3(vec3(1.+s*n.x*n.x*a,s*b,-s*n.x),vec3(b,s+n.y*n.y*a,-n.y),n);}
vec3 cosd(vec3 n){float u=R(),v=R()*6.2831853,r=sqrt(u);return normalize(bas(n)*vec3(r*cos(v),r*sin(v),sqrt(max(0.,1.-u))));}
// a point on a light: wi, distance, radiance × cosine ÷ pdf
void light(int i,vec3 p,out vec3 wi,out float dist,out vec3 E){vec4 A=texelFetch(tM,ivec2(i*4,1),0),U=texelFetch(tM,ivec2(i*4+1,1),0),V=texelFetch(tM,ivec2(i*4+2,1),0),C=texelFetch(tM,ivec2(i*4+3,1),0);int k=int(A.w);E=vec3(0);wi=vec3(0,1,0);dist=1.;
 if(k==0||k==3){ // strip or window: samples gather along the long side near the point
  float lu=length(U.xyz);vec3 u=U.xyz/lu;vec3 b=A.xyz+V.xyz*(R()*2.-1.);float x=dot(p-b,u),D=max(length(p-b-u*x),.012),a=atan(-lu-x,D),e=atan(lu-x,D),q=mix(a,e,R()),t=D*tan(q);vec3 l=b+u*(x+t)-p;float d2=dot(l,l);dist=sqrt(d2);wi=l/dist;vec3 n=normalize(cross(u,V.xyz));if(U.w<0.)n=-n;float c=-dot(n,wi);if(c<=0.)return;float ipdf=(e-a)*(D*D+t*t)/D*2.*length(V.xyz);E=(k==3?sky(wi):C.rgb)*c/max(d2,.0009)*ipdf;}
 else if(k==1){ // bulb or downlight, U.xyz axis, U.w tightness (0 = every way)
  vec3 l=A.xyz+(vec3(R(),R(),R())*2.-1.)*V.w*.6-p;float d2=max(dot(l,l),.0025);dist=sqrt(d2);wi=l/dist;float s=U.w>0.?pow(max(0.,-dot(wi,U.xyz)),U.w):U.w<0.?.35+1.3*wi.y*wi.y:1.;E=C.rgb*s/d2;dist-=V.w*1.2;}
 else if(k==4){float z=R(),f=R()*6.2831853,r=sqrt(1.-z*z);wi=vec3(r*cos(f),z,r*sin(f));dist=70.;E=sky(wi)*6.2831853;} // the whole sky, for outdoor scenes
 else{vec3 w=normalize(A.xyz);float r=sqrt(R())*U.w,f=R()*6.2831853;wi=normalize(bas(w)*vec3(r*cos(f),r*sin(f),1.));dist=60.;E=C.rgb;}}
vec3 direct(vec3 p,vec3 n,vec3 ng){ // one of all lights, picked by what it would give
 float sw=0.,ch=0.;vec3 bw,bE;float bd=0.;for(int i=0;i<nl;i++){vec3 wi,E;float d;light(i,p,wi,d,E);float c=dot(n,wi);if(c<=0.||dot(ng,wi)<=0.)continue;E*=c;float w=dot(E,vec3(.3,.6,.1));if(w<=0.)continue;sw+=w;if(R()*sw<w){ch=w;bw=wi;bE=E;bd=d;}}
 if(ch<=0.)return vec3(0);vec3 tr;trace(p+ng*.0012,bw,.0006,max(.001,bd-.004),true,tr);return bE*tr*sw/ch*.31831;}
struct Mt{vec3 c;float r;vec3 e;int k;float f,m;vec3 n;};
float weave(vec2 q){vec2 i=floor(q),f=fract(q)-.5;float a=mod(i.x+i.y,2.);float s=a<.5?1.-3.2*f.y*f.y:1.-3.2*f.x*f.x;return s*(.8+.2*h1(vec3(i,1.)));}
float tex(int k,vec3 p,vec3 n,float ax,float sc,float sd,inout vec3 c,inout float r,vec3 c2){ // returns height for the relief
 if(k==1){vec2 q=ax>.5?p.zx:p.xz;float row=floor(q.y/.145),off=h1(vec3(row,sd,2.))*1.6,x=(q.x+off)/1.45,id=floor(x);float t=h1(vec3(row,id,5.)),g=fb(vec3(q.x*1.1+t*40.,q.y*15.,t*9.)),fi=vn(vec3(q.x*5.,q.y*190.,t*3.));c*=(.88+.20*t)*(.74+.46*g)*(.90+.16*fi);c=mix(c,c*vec3(1.06,.98,.88),t);vec2 f=vec2(fract(x)*1.45,fract(q.y/.145)*.145);float j=min(min(f.x,1.45-f.x),min(f.y,.145-f.y));float e=smoothstep(.0004,.0022,j);c*=mix(.5,1.,e);r+=(.5-g)*.16;return e*.0011+fi*.00012;}
 if(k==2){vec3 q=p+sd*3.1;vec3 s=ax<.5?q.yzx:ax<1.5?q.zyx:q.xyz.yxz;s=ax<.5?vec3(q.x,q.y,q.z):ax<1.5?vec3(q.y,q.x,q.z):vec3(q.z,q.x,q.y);float g=fb(vec3(s.x*.9,s.y*13.,s.z*13.)+.35*vn(s*3.)),fi=vn(vec3(s.x*4.,s.y*170.,s.z*170.));c*=(.70+.56*g)*(.90+.18*fi);r+=(.5-g)*.12;return fi*.00010;}
 if(k==3||k==6||k==7||k==8){vec3 a=abs(n);vec2 q=a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;float m=vn(p*4.+sd)*.5+vn(p*11.)*.5;c*=.90+.18*m;if(k==3){float w=weave(q*sc);c*=.86+.16*w;return w*.10/sc+vn(p*26.)*.0009;}if(k==6){float b=.5+.5*sin(q.y*150.+vn(vec3(q*9.,1.))*2.),z=vn(vec3(q*vec2(260.,300.),2.));c*=.76+.17*b+.2*z;return b*.0016+z*.0016;}if(k==7){float w=weave(q*75.);c*=(.66+.40*w)*(.88+.24*h1(vec3(floor(q*75.),4.)));return w*.0022;}float z=vn(vec3(q*330.,2.))*.6+vn(vec3(q*90.,5.))*.4;c*=.72+.5*z;return z*.0022;}
 if(k==4){float g=fb(p*3.1);c*=.965+.07*g;return vn(p*42.)*.00018+g*.0008;}
 if(k==5){vec2 q=n.y>.5?p.xz:p.zy,f=fract(q/.8)*.8;float j=min(min(f.x,.8-f.x),min(f.y,.8-f.y)),e=smoothstep(.0006,.0018,j),t=h1(vec3(floor(q/.8),1.));vec3 z=p*1.5+t*17.;float v=abs(fb(z+fb(z*1.3)*1.6)-.5);c*=.95+.05*t;c=mix(c*.80,c,smoothstep(.0,.045,v));c*=.97+.05*fb(p*5.);c*=mix(.72,1.,e);r=mix(.8,r,e);return e*.0008;}
 if(k==10){ // terrazzo and granite: chips of a second colour
  vec3 q=p*sc,i=floor(q),f=fract(q);float d=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 o=vec3(x,y,z),h=vec3(h1(i+o),h1(i+o+17.),h1(i+o+31.));vec3 e=o+h-f;float l=dot(e,e)/(.35+h.x);if(l<d){d=l;id=h1(i+o+47.);}}
  float s=smoothstep(.34,.22,d);vec3 a=mix(c2,c*.62,step(.62,id));a=mix(a,c*1.18,step(.84,id));c=mix(c,a,s*.8);c*=.95+.1*vn(p*300.);return 0.;}
 if(k==11){vec3 z=p*sc+sd*2.7;float w=fb(z*1.4)*2.2,v=abs(fb(z+w)-.5),v2=abs(fb(z*2.7+w*1.3+9.)-.5);c*=.95+.09*fb(z*2.);c=mix(c,c2,smoothstep(.030,.0,v)*.75+smoothstep(.014,.0,v2)*.35);return 0.;}
 if(k==12||k==13){ // tiles: sc = width/5 mm + 1000·height/5 mm, ax = share of the shift per row, c2 = joint (12) or vein (13)
  vec2 q=n.y*n.y>.5?p.xz:n.x*n.x>.5?p.zy:p.xy;vec2 z=vec2(mod(sc,1000.),floor(sc/1000.))*.005;float ro=floor(q.y/z.y);q.x+=ax*z.x*ro;vec2 i=vec2(floor(q.x/z.x),ro),f=fract(q/z)*z;float j=min(min(f.x,z.x-f.x),min(f.y,z.y-f.y)),e=smoothstep(.0007,.0019,j),t=h1(vec3(i,1.));
  if(k==13){vec3 y=p*1.6+t*vec3(13.,7.,19.);float w=fb(y*1.4)*2.,v=abs(fb(y+w)-.5);c*=.95+.08*fb(y*2.);c=mix(c,c2,smoothstep(.022,.0,v)*.55*smoothstep(.38,.62,vn(y*1.7)));c*=mix(.84,1.,e);}else{c*=.965+.07*t;c*=.97+.06*fb(p*4.+t*9.);c=mix(c2,c,e);}
  r=mix(.75,r,e);return e*.0007+(z.y<.16?.0011*vn(vec3(q*23.,t*7.)):0.);}
 if(k==14){vec3 s=ax<.5?p.xyz:ax<1.5?p.yxz:p.zxy;float g=vn(vec3(s.x*3.,s.y*420.,s.z*420.));c*=.94+.1*g;r+=.10*(g-.5);return 0.;}
 if(k==9){float g=vn(p*60.);c*=.75+.5*g;return 0.;}
 return 0.;}
Mt mat(Hit h,vec3 p,vec3 rd,out vec3 ng,out float fl){vec4 P=texelFetch(tT,ix(h.i*3),0);vec3 E=texelFetch(tT,ix(h.i*3+1),0).xyz,F=texelFetch(tT,ix(h.i*3+2),0).xyz;vec4 A=texelFetch(tR,ix(h.i*3),0);vec3 B=texelFetch(tR,ix(h.i*3+1),0).xyz,C=texelFetch(tR,ix(h.i*3+2),0).xyz;ng=normalize(cross(E,F));if(dot(ng,rd)>0.)ng=-ng;vec3 n=normalize(A.xyz*(1.-h.b.x-h.b.y)+B*h.b.x+C*h.b.y);if(dot(n,ng)<0.)n=-n;
 int m=int(P.w);vec4 a=texelFetch(tM,ivec2(m*4,0),0),b=texelFetch(tM,ivec2(m*4+1,0),0),c=texelFetch(tM,ivec2(m*4+2,0),0),d=texelFetch(tM,ivec2(m*4+3,0),0);Mt q;q.c=a.rgb;q.r=a.w;q.e=b.rgb;q.k=int(b.w);q.f=c.x;q.m=c.z;fl=c.y;
 if(q.k==20){vec3 t=pict(h.i,h.b,clamp(log2(h.t*.35+.3),0.,5.)).rgb;q.c*=t*t*(.3+.7*t);}
 else if(q.k>0){vec3 c0=q.c,cd=q.c;float r0=q.r,rr=q.r;float hh=tex(q.k,p,ng,c.w,d.w,A.w,q.c,q.r,d.rgb);if(h.t<7.&&q.k!=9&&q.k!=10&&q.k!=11&&q.k!=14){mat3 T=bas(n);float ep=q.k==1||q.k==5||q.k>11?.0010:q.k==4?.012:.0011;float hx=tex(q.k,p+T[0]*ep,ng,c.w,d.w,A.w,cd,rr,d.rgb),hy=tex(q.k,p+T[1]*ep,ng,c.w,d.w,A.w,cd,rr,d.rgb);float g=q.k==2||q.k==1?.35:.55;vec3 bn=normalize(n-(T[0]*(hx-hh)+T[1]*(hy-hh))/ep*g);if(dot(bn,rd)<-.02)n=bn;}}
 q.r=clamp(q.r,.03,1.);q.n=n;return q;}
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);S=uint(px.x)*1973u+uint(px.y)*9277u+uint(smp)*26699u+7u;pcg();pcg();
 float u=R(),v=R();vec2 j=vec2(u<.5?sqrt(2.*u)-1.:1.-sqrt(2.-2.*u),v<.5?sqrt(2.*v)-1.:1.-sqrt(2.-2.*v))*.9;vec2 q=((gl_FragCoord.xy+j)/res*2.-1.)*vec2(res.x/res.y,1.)*lens;vec3 ro=eye,rd=normalize(cz+cx*q.x+cy*q.y);
 vec3 L=vec3(0),T=vec3(1),al=vec3(1),fn=-rd,no;float dp=30.,t0=near;bool sp=true,first=true;int pas=0;
 for(int b=0;b<bounces;b++){Hit h=trace(ro,rd,t0,80.,false,no);t0=.0004;
  if(h.i<0){vec3 s=sky(rd);if(sp)L+=T*(first?min(s,vec3(7.)):min(s,vec3(12.)));break;}
  vec3 p=ro+rd*h.t,ng;float fl;Mt m=mat(h,p,rd,ng,fl);
  if(fl>.5&&fl<1.5&&pas<5&&R()<.34){ro=p+rd*.0008;pas++;b--;continue;}
  if(fl>3.5&&fl<4.5&&first&&pas<9){ro=p+rd*.0008;pas++;b--;continue;}
  if(fl>2.5&&fl<3.5&&pas<9){float c=abs(dot(m.n,rd)),F=.05+.95*pow(1.-c,5.);if(R()<F){rd=reflect(rd,ng);ro=p+ng*.001;sp=true;}else{T*=m.c;ro=p+rd*.0008;}pas++;b--;continue;}
  if(first){first=false;fn=m.n;dp=h.t;al=max(m.e.x+m.e.y+m.e.z>0.?vec3(1):m.c,vec3(.09));}
  if(sp)L+=T*m.e*(b==0?1.:.7);if(m.e.x>.9)break;
  bool sheer=fl>.5&&fl<1.5;vec3 n=m.n;if(sheer&&R()<.5){n=-n;ng=-ng;}
  float cv=max(0.,-dot(n,rd)),f0=mix(.04*m.f,1.,m.m),F=f0+(1.-f0)*pow(1.-cv,5.)*(1.-m.r*.85)*max(m.f,m.m);
  float ps=sheer?0.:clamp(m.m>.5?1.:F*1.4+.02*m.f,0.,.95);
  if(m.m<.5)L+=T*m.c*(1.-F)*min(direct(p,n,ng),vec3(b==0?200.:9.));
  if(R()<ps){float a=m.r*m.r,e1=R(),e2=R()*6.2831853,ct=sqrt((1.-e1)/(1.+(a*a-1.)*e1)),s=sqrt(max(0.,1.-ct*ct));vec3 H=bas(n)*vec3(s*cos(e2),s*sin(e2),ct);rd=reflect(rd,H);if(dot(rd,ng)<=0.)break;T*=(m.m>.5?m.c*(F/ps):vec3(F/ps));sp=true;if(b>0)T=min(T,vec3(2.));}
  else{rd=cosd(n);if(dot(rd,ng)<=0.)rd=reflect(rd,ng);T*=m.c*(1.-F)/(1.-ps);sp=false;}
  ro=p+ng*(dot(rd,ng)>0.?.0010:-.0010);
  if(b>1){float k=min(.95,max(T.x,max(T.y,T.z)));if(R()>k)break;T/=k;}
 }
 if(any(isnan(L))||any(isinf(L)))L=vec3(0);L=min(L,vec3(40.));float l=dot(L,vec3(.3,.6,.1));
 vec4 p0=smp>0?texelFetch(a0,px,0):vec4(0),p1=smp>0?texelFetch(a1,px,0):vec4(0),p2=smp>0?texelFetch(a2,px,0):vec4(0);
 o0=p0+vec4(L,l*l);o1=p1+vec4(al,1.);o2=p2+vec4(fn,min(dp,30.));}`;
const FILTER = HEAD + `out vec4 o;uniform sampler2D c,g,raw,al;uniform int stp,fst;uniform float n,k;
// colour already divided by the surface colour; edges kept by normal, depth and measured noise
void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(c,0);vec4 G=texelFetch(g,p,0)/n,C=texelFetch(c,p,0);vec3 N=normalize(G.xyz);float D=G.w;
 float va=0.;if(fst==1){float w=0.;vec4 m=vec4(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 i=clamp(p+ivec2(x,y),ivec2(0),z-1);vec4 q=texelFetch(raw,i,0)/n;float a=dot(texelFetch(al,i,0).rgb/n,vec3(.3,.6,.1));m+=vec4(q.rgb/a,q.w/(a*a));w+=1.;}m/=w;float l=dot(m.rgb,vec3(.3,.6,.1));va=max(0.,m.w-l*l)/n;C=vec4(C.rgb,va);}else va=C.w;
 float sg=k*sqrt(va)+.0025,lc=dot(C.rgb,vec3(.3,.6,.1));vec3 s=C.rgb;float w=1.,vs=C.w;float dz=max(fwidth(D),.0006);
 float h[3];h[0]=.375;h[1]=.25;h[2]=.0625;w=h[0]*h[0];s*=w;vs*=w*w;
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){if(x==0&&y==0)continue;ivec2 q=p+ivec2(x,y)*stp;if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,z)))continue;vec4 Q=texelFetch(c,q,0),H=texelFetch(g,q,0)/n;if(fst==1)Q.w=va;
  float a=h[abs(x)]*h[abs(y)]*pow(max(0.,dot(N,normalize(H.xyz))),48.)*exp(-abs(D-H.w)/(dz*float(stp)*2.2*length(vec2(x,y))+.012))*exp(-abs(lc-dot(Q.rgb,vec3(.3,.6,.1)))/sg);s+=Q.rgb*a;vs+=Q.w*a*a;w+=a;}
 o=vec4(s/w,vs/(w*w));}`;
const COPY = HEAD + `out vec4 o;uniform sampler2D c,al;uniform float n;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(texelFetch(c,p,0).rgb/max(texelFetch(al,p,0).rgb,vec3(1e-4)),0.);}`;
const SMALL = HEAD + `out vec4 o;uniform sampler2D c,al;uniform float n;uniform vec2 os;void main(){vec2 z=vec2(textureSize(c,0)),r=z/os;vec3 s=vec3(0);for(int y=0;y<4;y++)for(int x=0;x<4;x++){ivec2 q=ivec2((floor(gl_FragCoord.xy)+(vec2(x,y)+.5)/4.)*r);q=min(q,ivec2(z)-1);s+=min(texelFetch(c,q,0).rgb*texelFetch(al,q,0).rgb/n,vec3(30.));}o=vec4(s/16.,1.);}`;
const BLUR = HEAD + `out vec4 o;uniform sampler2D c;uniform ivec2 d;uniform float cut;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(c,0)-1;vec3 s=vec3(0);float w=0.;for(int i=-12;i<=12;i++){float a=exp(-float(i*i)/50.);vec3 q=texelFetch(c,clamp(p+d*i,ivec2(0),z),0).rgb;q=cut>0.?q*smoothstep(cut,cut*2.5,max(q.r,max(q.g,q.b))):q;s+=q*a;w+=a;}o=vec4(s/w,1.);}`;
const SHOW = HEAD + `out vec4 o;uniform sampler2D c,al,bl;uniform float n,ex,warm;uniform vec2 res;
vec3 crv(vec3 x){return clamp((x*(2.42*x+.10))/(x*(2.38*x+.62)+.158),0.,1.);}
vec3 bil(sampler2D t,vec2 u){vec2 z=vec2(textureSize(t,0)),q=u*z-.5,f=fract(q);ivec2 i=ivec2(floor(q)),m=ivec2(z)-1;return mix(mix(texelFetch(t,clamp(i,ivec2(0),m),0).rgb,texelFetch(t,clamp(i+ivec2(1,0),ivec2(0),m),0).rgb,f.x),mix(texelFetch(t,clamp(i+ivec2(0,1),ivec2(0),m),0).rgb,texelFetch(t,clamp(i+ivec2(1,1),ivec2(0),m),0).rgb,f.x),f.y);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 u=gl_FragCoord.xy/res;vec3 q=texelFetch(c,p,0).rgb,lo=vec3(1e9),hi=vec3(0);ivec2 zz=textureSize(c,0)-1;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec3 t=texelFetch(c,clamp(p+ivec2(x,y),ivec2(0),zz),0).rgb;lo=min(lo,t);hi=max(hi,t);}q=clamp(q,lo,hi)*texelFetch(al,p,0).rgb/n;q=q+bil(bl,u)*.085;q*=ex;q*=mix(vec3(1),vec3(1.035,1.,.955),warm);
 float l=dot(q,vec3(.2126,.7152,.0722));vec3 a=crv(q),b=q/max(l,1e-4)*crv(vec3(l)).x;q=mix(a,clamp(b,0.,1.),.35);q=mix(vec3(dot(q,vec3(.2126,.7152,.0722))),q,.84);q=pow(q,vec3(1./2.2));vec2 v=u-.5;q*=1.-.24*dot(v,v);q=mix(q,q*q*(3.-2.*q),.17);
 float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;o=vec4(q+d/255.,1.);}`;

/* ---------- the renderer ---------- */
class Tracer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('no webgl2 float'); this.gl = gl; this.cv = canvas; this.par = gl.getExtension('KHR_parallel_shader_compile');
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.pr = {}; for (const [k, s] of Object.entries({ TRACE, FILTER, COPY, SMALL, BLUR, SHOW })) { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, s]].map(([t, c]) => { const q = gl.createShader(t); gl.shaderSource(q, c); gl.compileShader(q); gl.attachShader(p, q); return q; }); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); this.pr[k] = { p, sh, u: null }; }
    this.tx = {}; this.fb = []; this.n = 0; this.ex = 1; this.maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; if (this.onlost) this.onlost(); });
  }
  ready() { const { gl, par } = this; if (this.ok) return true; if (par && !Object.values(this.pr).every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) return false; for (const [k, q] of Object.entries(this.pr)) if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw Error(k + ': ' + (gl.getProgramInfoLog(q.p) || '') + q.sh.map(s => gl.getShaderInfoLog(s) || '').join(' ')); return this.ok = true; }
  use(k, o, tex) { const { gl } = this, q = this.pr[k]; gl.useProgram(q.p); if (!q.u) { q.u = {}; const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(q.p, i); q.u[a.name] = [gl.getUniformLocation(q.p, a.name), a.type]; } }
    for (const n in o) { const u = q.u[n]; if (!u) continue; const v = o[n]; u[1] === gl.INT ? gl.uniform1i(u[0], v) : u[1] === gl.FLOAT ? gl.uniform1f(u[0], v) : u[1] === gl.INT_VEC2 ? gl.uniform2iv(u[0], v) : gl['uniform' + v.length + 'fv'](u[0], v); }
    let i = 0; for (const n in tex) { const u = q.u[n]; if (!u) continue; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(u[1] === gl.SAMPLER_2D_ARRAY ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, tex[n]); gl.uniform1i(u[0], i++); } }
  texture(w, h, data) { const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data || null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  target(w, h, n = 1) { const { gl } = this, f = gl.createFramebuffer(), t = []; gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (let i = 0; i < n; i++) { t.push(this.texture(w, h)); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t[i], 0); } gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { f, t, w, h }; }
  /* mesh, materials [{c,r,k,…}], lights */
  scene(mesh, mats, lights, maps = []) {
    const { gl } = this, W = 2048, { O, id } = bvh(mesh.P), pad = n => { const h = Math.max(1, Math.ceil(n / W)); return [new Float32Array(W * h * 4), h]; }, [N, hn] = pad(O.length * 2), [T, ht] = pad(id.length * 3), [R, hr] = pad(id.length * 3), P = mesh.P, Q = mesh.N, K = mesh.K;
    O.forEach((o, i) => { const j = i * 8, e = 1e-4; N[j] = o[0][0] - e; N[j + 1] = o[0][1] - e; N[j + 2] = o[0][2] - e; N[j + 3] = o[1]; N[j + 4] = o[2][0] + e; N[j + 5] = o[2][1] + e; N[j + 6] = o[2][2] + e; N[j + 7] = o[3]; });
    for (let i = 0; i < id.length; i++) { const s = id[i] * 9, d = i * 12, m = K[id[i] * 2]; for (let k = 0; k < 3; k++) { T[d + k] = P[s + k]; T[d + 4 + k] = P[s + 3 + k] - P[s + k]; T[d + 8 + k] = P[s + 6 + k] - P[s + k]; R[d + k] = Q[s + k]; R[d + 4 + k] = Q[s + 3 + k]; R[d + 8 + k] = Q[s + 6 + k]; } T[d + 3] = m; T[d + 7] = mats[m].flag || 0; R[d + 3] = K[id[i] * 2 + 1]; }
    const n = Math.max(mats.length, lights.length, 1) * 4, D = new Float32Array(n * 2 * 4); mats.forEach((m, i) => D.set([...m.c, m.r, ...(m.e || [0, 0, 0]), m.k || 0, m.f == null ? 1 : m.f, m.flag || 0, m.m || 0, m.ax || 0, ...(m.c2 || [0, 0, 0]), m.s || 420], i * 16)); lights.forEach((l, i) => D.set([...l.p, l.k, ...(l.u || [0, 0, 0]), l.uw || 0, ...(l.v || [0, 0, 0]), l.r || 0, ...l.c, 0], (n + i * 4) * 4));
    for (const k of ['tN', 'tT', 'tR', 'tM', 'tU', 'tA']) if (this.tx[k]) gl.deleteTexture(this.tx[k]); this.tx = { tN: this.texture(W, hn, N), tT: this.texture(W, ht, T), tR: this.texture(W, hr, R), tM: this.texture(n, 2, D), tU: this.uv(mesh, mats, id, W), tA: this.atlas(maps) }; this.nl = lights.length; this.tris = id.length; this.reset();
  }
  /* pictures laid on surfaces: mesh.U holds 6 numbers per triangle, mats[m].map the number of the picture */
  uv(mesh, mats, id, W) { if (!mesh.U || !mesh.U.length) return this.texture(1, 1); const h = Math.max(1, Math.ceil(id.length * 2 / W)), D = new Float32Array(W * h * 4); for (let i = 0; i < id.length; i++) { const s = id[i] * 6, d = i * 8; for (let k = 0; k < 6; k++) D[d + k] = mesh.U[s + k] || 0; D[d + 6] = mats[mesh.K[id[i] * 2]].map || 0; } return this.texture(W, h, D); }
  atlas(maps) { const { gl } = this, z = maps.length ? 512 : 1, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, maps.length ? 8 : 1, gl.RGBA8, z, z, Math.max(1, maps.length)); if (maps.length) { const c = document.createElement('canvas'); c.width = c.height = z; const x = c.getContext('2d', { willReadFrequently: true }); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); maps.forEach((m, i) => { x.clearRect(0, 0, z, z); x.drawImage(m, 0, 0, z, z); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, z, z, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, maps.length ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, maps.length ? gl.LINEAR : gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); return t; }
  size(w, h) { w = Math.round(w); h = Math.round(h); if (this.w === w && this.h === h) return; const { gl } = this; for (const q of this.fb) { q.t.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(q.f); } this.w = w; this.h = h; this.cv.width = w; this.cv.height = h; const s = [Math.max(8, Math.round(w / 6)), Math.max(8, Math.round(h / 6))]; this.A = this.target(w, h, 3); this.B = this.target(w, h, 3); this.f1 = this.target(w, h); this.f2 = this.target(w, h); this.s1 = this.target(...s); this.s2 = this.target(...s); this.fb = [this.A, this.B, this.f1, this.f2, this.s1, this.s2]; this.reset(); }
  camera(eye, to, vfov, near = .05) { const z = norm(sub(to, eye)), up = Math.abs(z[1]) > .995 ? [0, 0, -1] : [0, 1, 0], x = norm(cross(z, up)); this.cam = { eye, cx: x, cy: cross(x, z), cz: z, lens: Math.tan(vfov * Math.PI / 360), near }; this.reset(); }
  sky(o) { this.sk = o; this.reset(); }
  reset() { this.n = 0; this.row = 0; this.ex0 = true; }
  draw(f, w, h) { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  /* one slice of one pass; returns true when a whole pass is finished */
  step(rows, bounces = 6) { const { gl, w, h, A, B, cam, sk } = this; if (!cam || !this.tx.tN) return false; const y = this.row, k = Math.min(rows, h - y); this.use('TRACE', { ...cam, ...sk, res: [w, h], smp: this.n, nl: this.nl, bounces }, { ...this.tx, a0: A.t[0], a1: A.t[1], a2: A.t[2] }); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, w, k); this.draw(B.f, w, h); gl.disable(gl.SCISSOR_TEST); this.row += k; if (this.row < h) return false; this.row = 0; this.n++; this.A = B; this.B = A; return true; }
  show(clean = true, key = .2, warm = 1) { const { gl, w, h, A } = this, n = Math.max(1, this.n); this.use('COPY', { n }, { c: A.t[0], al: A.t[1] }); this.draw(this.f1.f, w, h); let a = this.f1, b = this.f2;
    if (clean) for (let i = 0; i < 5; i++) { this.use('FILTER', { n, stp: 1 << i, fst: +(i === 0), k: 6 }, { c: a.t[0], g: A.t[2], raw: A.t[0], al: A.t[1] }); this.draw(b.f, w, h); [a, b] = [b, a]; }
    const { s1, s2 } = this; this.use('SMALL', { n, os: [s1.w, s1.h] }, { c: a.t[0], al: A.t[1] }); this.draw(s1.f, s1.w, s1.h);
    if (this.ex0 || this.n === 4 || this.n === 16 || this.n === 48) { const d = new Float32Array(s1.w * s1.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, s1.f); gl.readPixels(0, 0, s1.w, s1.h, gl.RGBA, gl.FLOAT, d); let s = 0, c = 0, av = 0; for (let i = 0; i < d.length; i += 4) { const l = d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722, q = Math.min(l, 3), y = (i / 4 / s1.w | 0) / s1.h, x = (i / 4 % s1.w) / s1.w, w = 1.2 - Math.abs(x - .5) - Math.abs(y - .45); s += w * Math.log(q + .02 * key); c += w; av += w * q; } this.ex = Math.min(key / Math.exp(s / c), 1.6 * key / (av / c)); this.ex0 = false; }
    this.use('BLUR', { d: [1, 0], cut: .9 / this.ex }, { c: s1.t[0] }); this.draw(s2.f, s1.w, s1.h); this.use('BLUR', { d: [0, 1], cut: 0 }, { c: s2.t[0] }); this.draw(s1.f, s1.w, s1.h);
    this.use('SHOW', { n, ex: this.ex, warm, res: [w, h] }, { c: a.t[0], al: A.t[1], bl: s1.t[0] }); this.draw(null, w, h); }
}
window.BedTracer = { Mesh, Tracer, v: { sub, add, mul, cross, dot, norm } };
})();
