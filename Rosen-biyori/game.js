{
'use strict';
const $=i=>document.getElementById(i), {hypot,min,max,abs,sign,PI,random,floor}=Math;

// ---- 調整用の数値 ----
const R=15, LW=7, GAP=11;            // 駅の大きさ、線の太さ、並走時の間隔
const VMAX=120, ACC=130;             // 車両の最高速と加速度
const VMAX_X=250, ACC_X=240;          // 特急の最高速と加速度
const CAP=8, HUBCAP=20, SEATS=6;     // 駅の定員、拡張駅の定員、1両の定員
const FIRST=7, PER_DAY=5;             // 月曜の駅の数、翌日から増える数
const CHANGE=1.5;                    // 乗り換えの手間(経路計算)
// 路線の番号: 0〜6 が在来線、7と8が特急、9から先が在来線の続き(保存データの番号を変えないため)
const X0=7, NX=2, TOT=LINE_MAX+NX, isX=i=>i===7||i===8, slot=n=>n<X0?n:n+NX; // slot: n番目の在来線の番号
const isOpen=i=>isX(i)?i-X0<S.nx:i<(S.nl>X0?S.nl+NX:S.nl);
const COL=['#d7263d','#1f6fd0','#8a5a3c','#0f9a78','#8456cc','#ea6a24','#e0609a','#0798b8','#b82c78','#27408b','#2f6b3a','#7b8794','#6b2d5c','#6f8230','#5aa9e6','#f08a7b','#3c3c46','#7fb069','#a3452a','#5b5bd6','#c58ad6','#3f7f86'];
const NAME=['茜線','藍線','茶線','若竹線','藤線','柿線','桃線','特急1号線','特急2号線','紺線','松線','鼠線','葡萄線','苔線','空線','珊瑚線','墨線','柳線','錆線','菫線','萩線','納戸線'], TAG=[...'茜藍茶竹藤柿桃特特紺松鼠葡苔空珊墨柳錆菫萩納'];
for(let i=COL.length;i<TOT;i++){const n=i-NX+1;COL.push(COL[slot((n-1)%20)]);NAME.push(n+'号線');TAG.push(n)} // 21本目からは色をくり返し、番号で区別する
const stopX=s=>s.big||s.k===5, EDGE={国立:0,羽田空港:1,成田空港:1}; // 地図の外れにある駅と、開業する日(0が月曜)
const VER=2;                         // 保存データの版
const IC={
 loco:'<svg viewBox="0 0 24 24"><path d="M3 5h13q5 0 5 7t-5 7H3zM6 8v4h3V8zm5 0v4h3V8z" fill-rule="evenodd"/></svg>',
 car:'<svg viewBox="0 0 24 24"><path d="M2 6h20v12H2zM5 9v4h3V9zm5.500 0v4h3V9zM16 9v4h3V9z" fill-rule="evenodd"/></svg>',
 hub:'<svg viewBox="0 0 24 24"><path d="M4 1h16q3 0 3 3v16q0 3-3 3H4q-3 0-3-3V4q0-3 3-3zm0 3v16h16V4zm3 3h10v10H7z" fill-rule="evenodd"/></svg>',
 tun:'<svg viewBox="0 0 24 24"><path d="M2 21V12a10 10 0 0 1 20 0v9h-5v-9a5 5 0 0 0-10 0v9z"/></svg>',
 line:'<svg viewBox="0 0 24 24"><path d="M4 17a3 3 0 1 0 2.700 4H14l5-5V7.700a3 3 0 1 0-3 0V14.800L12.800 18H6.700A3 3 0 0 0 4 17z"/></svg>',
 exp:'<svg viewBox="0 0 24 24"><path d="M1 6h10q9 1 12 9v3H1zM4 9v4h3V9zm5 0v4h7q-2-3.500-5-4z" fill-rule="evenodd"/></svg>',
 pause:'<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>',play:'<svg viewBox="0 0 24 24"><path d="M6 3l15 9L6 21z"/></svg>',
 on:'<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8l1.500 1.500q5.500-5.500 0-11z"/></svg>',off:'<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3zM15 9l1.500-1.500L19 10l2.500-2.500L23 9l-2.500 2.500L23 14l-1.500 1.500L19 13l-2.500 2.500L15 14l2.500-2.500z"/></svg>'};
const SHOP={loco:['車両',10],car:['客車',6],line:['<span class="wk">新しい</span>路線',16],exp:['特急<span class="wk">1本</span>',22],tun:['トンネル<span class="wk">2本</span>',8],hub:['拡張駅',12]}; // 値段は億円

// ---- 状態。S はそのままJSONで保存できる ----
let S,G=[],used=0,cost=[],demo=true,paused=false,speed=1,drag=null,sel=-1,arm=-1,ptr=null,look=null;
const store={get(k){try{return JSON.parse(localStorage.getItem('rosen-'+k))}catch{return null}},set(k,v){try{localStorage.setItem('rosen-'+k,JSON.stringify(v))}catch{}}};
let cfgOn=cfgChanged(); // 設定を変えた回は、自己ベストを別に記録する
const bestKey=c=>'rate'+(c?'c':'');
const clock=()=>tokyoClock(S.day,S.clock), capOf=s=>s.big?HUBCAP:CAP;
let sound=store.get('sound')??true;
const pickW=a=>{let r=random()*a.reduce((s,x)=>s+x[1],0);for(const x of a)if((r-=x[1])<=0)return x[0];return a[0][0]};

function smooth(p){const o=[],g=i=>p[max(0,min(p.length-1,i))];
 for(let i=0;i<p.length-1;i++)for(let k=0;k<14;k++){const t=k/14,q=[0,1].map(j=>{const [a,b,c,d]=[g(i-1)[j],g(i)[j],g(i+1)[j],g(i+2)[j]];return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)});o.push(q)}
 o.push(p[p.length-1]);return o}
const waters=(W,H)=>[...RIVERS.map(r=>({w:r.w,p:smooth(r.p.map(q=>project(...q,W,H)))})),{poly:1,p:BAY.map(q=>project(...q,W,H))}];
function newGame(){
 const a=max(.8,min(1.25,innerWidth/max(1,innerHeight-170))),area=max(1.15e6,min(1.5e6,innerWidth*innerHeight*1.7)),H=(area/a)**.5,W=H*a;
 S={v:VER,W,H,t:0,day:0,clock:0,phase:'plan',money:0,buys:[],log:[],now:null,st:[],ln:Array(TOT).fill(null),nx:0,tr:[],pool:{loco:3,car:0,hub:0},nl:3,tun:5,bend:{},water:waters(W,H)};
 for(const n of ['新宿','池袋','東京'])openPlace(PLACES.findIndex(q=>q.n===n));
 plan();rebuild();snap=true;cam()}
const zoom=()=>min(1,.6+S.day*.067);
const segD=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return {d:hypot(x-a[0]-dx*t,y-a[1]-dy*t),t}};
const inside=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const near=(x,y,p,d)=>p.some((q,i)=>i&&segD(x,y,p[i-1],q).d<d);
const wet=(x,y,m)=>S.water.some(r=>r.poly?m<0?inside(x,y,r.p)&&!near(x,y,r.p,-m):inside(x,y,r.p)||near(x,y,r.p,m):near(x,y,r.p,r.w/2+m));
// 実在の街を開業する。水面にかかる街は最寄りの陸へ寄せる
function placeAt(i){const q=PLACES[i],[a,b]=project(q.la,q.lo,S.W,S.H),g=v=>Math.round(v/12)*12;let best=null,m=1e9;
 for(let u=-5;u<6;u++)for(let v=-5;v<6;v++){const x=g(a)+u*12,y=g(b)+v*12,d=hypot(x-a,y-b);if(d<m&&!wet(x,y,14)){m=d;best=[x,y]}}return best||[g(a),g(b)]}
// 国立は月曜、空港は火曜に開業する。位置が違う古い保存データは直し、そのせいで足りなくなったトンネルは無償で足す
function edges(open=true){let n=0;
 for(const name in EDGE){const i=PLACES.findIndex(q=>q.n===name);let s=S.st.find(s=>s.pl===i);if(!s){if(!open||S.day<EDGE[name])continue;openPlace(i);s=S.st[S.st.length-1];n++}[s.x,s.y]=placeAt(i);delete s.off}
 rebuild();S.tun=max(S.tun,used);S.tr.forEach(remap);return n}
function openPlace(i){const q=PLACES[i],[x,y]=placeAt(i);S.st.push({x,y,k:q.k,n:q.n,pl:i,w:[],lost:0,big:q.big,d:S.day,b:S.t-3,next:random()});costs();return true}
// 利用者の多い駅から開業する。毎回同じ順にならないよう、残りの上位3駅から選ぶ。利用者数のない駅はそのあと、人口の多い順
// home: 住宅街の駅に限る
function addStation(home){if(S.st.length>=52)return;const z=zoom()*.96,o=[];
 PLACES.forEach((q,i)=>{if(q.out||home&&q.k||S.st.some(s=>s.pl===i))return;const [x,y]=placeAt(i);
  if(abs(x/S.W-.5)>z/2||abs(y/S.H-.5)>z/2||S.st.some(s=>hypot(s.x-x,s.y-y)<70))return;
  o.push([i,q.r?1e7+q.r:q.N+q.D])});
 o.sort((a,b)=>b[1]-a[1]);if(o.length)openPlace(o[home?0:floor(random()*min(3,o.length))][0])}
// ---- 線路の形 ----
const key=(a,b)=>a<b?a+'_'+b:b+'_'+a;
const pairs=l=>{const o=[];for(let i=1;i<l.s.length;i++)o.push([l.s[i-1],l.s[i]]);if(l.loop)o.push([l.s[l.s.length-1],l.s[0]]);return o};
function curve(A,B,opt){const dx=B.x-A.x,dy=B.y-A.y,L=hypot(dx,dy)||1,h=min(L*.075,26)*(opt?1:-1),n=L<40?1:14;
 return [...Array(n+1)].map((_,i)=>{const t=i/n,b=h*4*t*(1-t);return [A.x+dx*t-dy/L*b,A.y+dy*t+dx/L*b]})}
const dirOf=(a,b)=>(Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])/(PI/4))+8)%8;
function shift(p,d){if(!d)return p;const n=[];for(let i=1;i<p.length;i++){const x=p[i][0]-p[i-1][0],y=p[i][1]-p[i-1][1],l=hypot(x,y)||1;n.push([-y/l,x/l])}
 return p.map((q,i)=>{const a=n[max(0,i-1)],b=n[min(n.length-1,i)],k=d/(1+a[0]*b[0]+a[1]*b[1]);return [q[0]+(a[0]+b[0])*k,q[1]+(a[1]+b[1])*k]})}
const plen=p=>p.reduce((s,q,i)=>i?s+hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0);
const crosses=p=>{for(let i=1;i<p.length;i++){const l=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]),n=Math.ceil(l/5);for(let k=0;k<=n;k++)if(wet(p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,p[i-1][1]+(p[i][1]-p[i-1][1])*k/n,-8))return true}return false};
const wetMemo={};
function rebuild(){
 const by={};S.ln.forEach((l,i)=>l&&pairs(l).forEach(([a,b])=>(by[key(a,b)]??=[]).push(i)));
 for(const k in S.bend)if(!by[k])delete S.bend[k];
 const out=S.st.map(()=>({}));                      // 駅ごとの、線が出ている方向
 const mark=(k,o)=>{const [a,b]=k.split('_').map(Number),p=curve(S.st[a],S.st[b],o);return [[a,dirOf(p[0],p[1])],[b,dirOf(p[p.length-1],p[p.length-2])]]};
 for(const k in S.bend)for(const [s,d] of mark(k,S.bend[k]))out[s][d]=1;
 for(const k in by)if(S.bend[k]==null){
  const sc=[0,1].map(o=>mark(k,o).reduce((v,[s,d])=>v+(out[s][d]?5:0)+(out[s][(d+1)%8]?1:0)+(out[s][(d+7)%8]?1:0)-(out[s][(d+4)%8]?1:0),0));
  S.bend[k]=sc[1]<sc[0]?1:0;for(const [s,d] of mark(k,S.bend[k]))out[s][d]=1}
 used=0;
 G=S.ln.map((l,i)=>{if(!l)return null;
  const segs=pairs(l).map(([a,b])=>{const k=key(a,b),c=min(a,b),e=max(a,b),us=by[k],base=curve(S.st[c],S.st[e],S.bend[k]);
   const mk=[k,S.bend[k],S.st[c].x,S.st[c].y,S.st[e].x,S.st[e].y].join(),x=wetMemo[mk]??=crosses(base);if(x)used++;
   let p=shift(base,(us.indexOf(i)-(us.length-1)/2)*GAP);if(a!==c)p=p.slice().reverse();return {a,b,p,len:plen(p)}});
  return {segs,ends:[]}});
 S.ln.forEach((l,i)=>{if(!l)return;const g=G[i],n=g.segs.length;
  for(const e of l.loop?[1]:[0,1]){const s=l.loop?l.s[0]:e?l.s[l.s.length-1]:l.s[0],q=l.loop?g.segs[0].p:e?g.segs[n-1].p.slice(-2).reverse():g.segs[0].p;
   const d0=dirOf(q[0],q[1])+4,d=[0,1,-1,2,-2,3,-3,4].map(v=>(d0+v+8)%8).find(v=>!out[s][v])??d0%8;out[s][d]=1;
   const L=S.st[s].big?46:38;g.ends.push({e,s,d,x0:q[0][0],y0:q[0][1],x:S.st[s].x+Math.cos(d*PI/4)*L,y:S.st[s].y+Math.sin(d*PI/4)*L})}});
 costs()}
// 編集を試し、トンネルが足りなければ元に戻す
function edit(fn){const old=JSON.stringify([S.ln,S.bend]);fn();rebuild();
 if(used>S.tun){[S.ln,S.bend]=JSON.parse(old);rebuild();say('トンネルが足りません');return false}
 S.tr.forEach(remap);return true}
function remap(t){const l=S.ln[t.l];if(!l)return;const g=G[t.l].segs,n=l.s.length;
 let k=g.findIndex(s=>s.a===t.a&&s.b===t.b||s.a===t.b&&s.b===t.a);
 if(k>=0){t.dir=l.loop?t.dir:g[k].a===t.a?1:-1;
  const fwd=t.dir>0;t.i=fwd?k:(k+1)%n;if((fwd?g[k].a:g[k].b)!==t.a){t.d=t.len-t.d}
  t.d=t.d/(t.len||1)*g[k].len}
 else{let best=1e9;g.forEach((s,j)=>{let acc=0;for(let q=1;q<s.p.length;q++){const r=segD(t.x,t.y,s.p[q-1],s.p[q]),L=hypot(s.p[q][0]-s.p[q-1][0],s.p[q][1]-s.p[q-1][1]);
   if(r.d<best){best=r.d;t.i=t.dir>0?j:(j+1)%n;t.d=t.dir>0?acc+r.t*L:s.len-acc-r.t*L}acc+=L}});t.stop=false}
 place(t)}
const segOf=(t,i=t.i)=>{const l=S.ln[t.l],n=l.s.length,j=t.dir>0?i:i-1;return l.loop?(j+n)%n:j};
function along(p,d){for(let i=1;i<p.length;i++){const l=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(d<=l||i===p.length-1){const f=min(1,d/(l||1));return [p[i-1][0]+(p[i][0]-p[i-1][0])*f,p[i-1][1]+(p[i][1]-p[i-1][1])*f]}d-=l}}
function at(t,back){const g=G[t.l].segs,l=S.ln[t.l];let i=t.i,d=t.d-back;
 for(let n=0;d<0&&n<6;n++){const pi=i-t.dir;if(!l.loop&&(pi<0||pi>=l.s.length)){d=min(-d,g[segOf(t,i)].len);break}i=(pi+l.s.length)%l.s.length;d+=g[segOf(t,i)].len}
 const s=g[segOf(t,i)];d=max(0,min(d,s.len));return along(s.p,t.dir>0?d:s.len-d)}
function place(t){const s=G[t.l].segs[segOf(t)];t.a=t.dir>0?s.a:s.b;t.b=t.dir>0?s.b:s.a;t.len=s.len;[t.x,t.y]=at(t,0)}

// ---- 経路。cost[形][駅] = その形の駅までの手間 ----
function* ahead(l,i,dir){const L=S.ln[l],n=L.s.length,g=G[l].segs;let c=0;
 for(let k=1;k<n;k++){const j=L.loop?(i+dir*k+n*k)%n:i+dir*k;if(j<0||j>=n)return;const q=L.loop?(dir>0?(j-1+n)%n:j):(dir>0?j-1:j);c+=.6+g[q].len/(isX(l)?420:200);yield [L.s[j],c]}}
function costs(){const run=S.ln.map((l,i)=>l&&G[i]?[1,-1].filter(d=>S.tr.some(t=>t.l===i&&(!l.loop||t.dir===d))):[]);
 const hop=S.st.map(()=>[]);S.ln.forEach((l,i)=>l&&G[i]&&l.s.forEach((s,j)=>run[i].forEach(d=>{for(const h of ahead(i,j,d))hop[s].push(h)})));
 cost=[0,1,2,3,4,5,6].map(k=>{const c=S.st.map(s=>s.k===k?0:Infinity);if(!c.includes(0))return c;
  for(let go=true,n=0;go&&n<20;n++){go=false;hop.forEach((h,s)=>{for(const [b,v] of h)if(v+CHANGE+c[b]<c[s]-1e-6){c[s]=v+CHANGE+c[b];go=true}})}return c})}
const via=(t,k)=>{let m=Infinity;for(const [s,c] of ahead(t.l,t.i,t.dir))m=min(m,c+cost[k][s]);return m};

// ---- 進行 ----
const seats=t=>SEATS*(1+t.c);
function addTrain(l){if(!S.pool.loco||!S.ln[l])return false;S.pool.loco--;
 const mine=S.tr.filter(t=>t.l===l),n=S.ln[l].s.length,dir=S.ln[l].loop&&mine.length%2?-1:1;
 const t={l,i:mine.length%2&&n>2?floor((n-1)/2):0,dir,d:0,p:[],c:0,stop:true,w:.4};S.tr.push(t);place(t);costs();return true}
function dropTrain(t){S.st[t.b]?.w.push(...t.p.map(p=>({...p,t:S.t})));S.tr.splice(S.tr.indexOf(t),1);S.pool.loco++;S.pool.car+=t.c}
function removeLine(l){S.tr.filter(t=>t.l===l).forEach(dropTrain);S.ln[l]=null;rebuild();if(sel===l)sel=-1}
// 1日の流れ: plan(始発前の準備) → run(運行) → report(終電後の報告) → 翌日。日曜の報告が end
function plan(){S.phase='plan';S.clock=0;S.buys=[];S.now={gen:[0,0,0],ok:[0,0,0],quit:0,full:0,left:0,xp:0};S.money+=S.day?0:20;
 for(let n=(S.day?PER_DAY:FIRST-3)-edges();n-->0;)addStation(!n&&!S.st.some(s=>s.k===0)); // 住宅街が1つもなければ最後の1駅に入れる
S.st.forEach(s=>{s.lost=0;s.next=random()})}
function depart(){if(S.phase==='plan'&&S.ln.some(Boolean)){S.phase='run';S.buys=[]}}
const add=a=>a.reduce((x,y)=>x+y,0),rate=l=>{const g=add(l.gen);return g?add(l.ok)/g*100:0};
const weekRate=()=>{const g=add(S.log.map(l=>add(l.gen)));return g?add(S.log.map(l=>add(l.ok)))/g*100:0};
function lastTrain(){const n=S.now;S.st.forEach(s=>{n.left+=s.w.length;s.lost+=s.w.length;s.w=[]});
 for(const t of S.tr){n.left+=t.p.length;S.st[t.b].lost+=t.p.length;t.p=[]}
 const i=S.st.reduce((b,s,i)=>s.lost>S.st[b].lost?i:b,0);n.worst=S.st[i].lost?[S.st[i].n,S.st[i].lost]:null;
 n.income=Math.round(CFG.base+add(n.ok)*CFG.fare+n.xp*CFG.xfare);S.log.push(n);S.phase=S.day===6?'end':'report'}
function nextDay(){if(S.phase!=='report')return;S.money+=S.now.income;S.day++;view=null;plan()}
const left={loco:()=>S.pool.loco,car:()=>S.pool.car,hub:()=>S.pool.hub,line:()=>!S.ln[slot(S.nl-1)]&&S.pool.loco,tun:()=>S.tun-used>1,exp:()=>!S.ln[X0+S.nx-1]&&S.pool.loco};
const soldOut=k=>k==='line'&&S.nl>=LINE_MAX||k==='exp'&&S.nx>=NX;
function buy(k){const c=SHOP[k][1];if(S.phase!=='plan'||S.money<c||soldOut(k))return false;S.money-=c;S.buys.push(k);if(k==='line'){S.nl++;S.pool.loco++}else if(k==='exp'){S.nx++;S.pool.loco++;if(!demo)arm=X0+S.nx-1}else if(k==='tun')S.tun+=2;else S.pool[k]++;return true}
function refund(){const k=S.buys[S.buys.length-1];if(!k)return;if(!left[k]())return say('使ったものは返品できません。いったん線から外してください');
 S.buys.pop();S.money+=SHOP[k][1];if(k==='line'){S.nl--;S.pool.loco--}else if(k==='exp'){S.nx--;S.pool.loco--;arm=-1}else if(k==='tun')S.tun-=2;else S.pool[k]--}
const lose=(s,why)=>{S.now[why]++;s.lost++;s.gone=S.t};
function step(dt){
 if(S.phase!=='run')return;
 S.t+=dt;S.clock+=dt;
 if(S.clock>=CFG.day)return lastTrain();
 const ck=clock();
 if(cfgOn)S.custom=true;
 if(ck.h<24){ // 街ごとの発生量は人口に比例(差が極端になりすぎないよう指数でならす)。最後の1時間は新しい乗客なし
  const T=ck.trip,w=S.st.map(s=>PLACES[s.pl][T.od?T.od+'O':T.from]**CFG.damp),open=[...new Set(S.st.map(s=>s.k))],sum=add(w)||1,all=(S.st.length+3)/CFG.gap*(1+S.day*CFG.grow)*ck.f;
  S.st.forEach((s,i)=>{if((s.next-=dt*all*w[i]/sum)<0){s.next=.5+random();
   const o=T.od?open.filter(k=>k!==s.k).map(k=>[k,PLACES[s.pl][T.od][k]]).filter(o=>o[1]):S.st.filter(q=>q.k!==s.k).map(q=>[q.k,ck.to[q.k]*PLACES[q.pl][q.k===0?'N':'D']**CFG.damp]).filter(o=>o[1]>0);
   if(!o.length)return;S.now.gen[ck.band]++;
   if(s.w.length>=capOf(s))lose(s,'full');else s.w.push({k:pickW(o),t:S.t,b:ck.band})}})}
 for(const s of S.st)for(let i=s.w.length;i--;)if(S.t-s.w[i].t>CFG.patience){s.w.splice(i,1);lose(s,'quit')}
 for(const t of S.tr){
  const l=S.ln[t.l];
  if(t.stop){if((t.w-=dt)>0)continue;
   const id=l.s[t.i],s=S.st[id];
   let j=t.p.findIndex(({k})=>k===s.k||cost[k][id]<via(t,k)-.01||via(t,k)===Infinity);
   if(j>=0){const p=t.p.splice(j,1)[0];if(p.k===s.k){S.now.ok[p.b]++;tone([392,440,523,587,659,784][p.k],.12)}else s.w.push({...p,t:S.t});t.w=s.big?.07:.14;continue}
   if(t.p.length<seats(t)&&(j=s.w.findIndex(({k})=>{const v=via(t,k)+CHANGE;return v<Infinity&&v<=cost[k][id]+1.5}))>=0){t.p.push(s.w.splice(j,1)[0]);if(isX(t.l))S.now.xp++;t.w=s.big?.07:.14;continue}
   t.stop=false;place(t)}
  const X=isX(t.l),A=X?ACC_X:ACC,v=min(X?VMAX_X:VMAX,(2*A*(t.len-t.d))**.5+6,(2*A*max(0,t.d))**.5+6);t.d+=v*dt;
  if(t.d>=t.len-.5){const n=l.s.length;t.i=l.loop?(t.i+t.dir+n)%n:t.i+t.dir;t.d=0;if(!l.loop){if(t.i===n-1)t.dir=-1;if(t.i===0)t.dir=1}t.stop=true;t.w=.25;place(t)}
  else [t.x,t.y]=at(t,0)}}

// ---- 自動運転(タイトル画面と難易度の調整用) ----
function bot(){
 const on=new Set(S.ln.flatMap((l,i)=>l?l.s.filter(s=>!isX(i)||S.st[s].k===5):[])),D=(a,b)=>hypot(S.st[a].x-S.st[b].x,S.st[a].y-S.st[b].y);
 const free=S.ln.findIndex((l,i)=>!l&&!isX(i)&&isOpen(i));
 S.st.forEach((s,i)=>{if(on.has(i))return;const o=[];
  S.ln.forEach((l,k)=>{if(!l||isX(k))return;const n=l.s.length,pen=n*14,same=l.s.filter(q=>S.st[q].k===s.k).length*12;
   if(!l.loop){o.push([D(l.s[0],i)+pen+same,()=>l2(k).s.unshift(i)],[D(l.s[n-1],i)+pen+same,()=>l2(k).s.push(i)])}
   for(let j=1;j<n;j++)o.push([D(l.s[j-1],i)+D(i,l.s[j])-D(l.s[j-1],l.s[j])+pen+same+30,()=>l2(k).s.splice(j,0,i)])});
  o.sort((a,b)=>a[0]-b[0]);for(const x of o.slice(0,5))if(edit(x[1])){on.add(i);break}});
 if(free>=0&&S.pool.loco){const pull=i=>{const q=PLACES[S.st[i].pl];return (q.amO+q.pmO)**.5/(1+2*S.ln.filter(l=>l?.s.includes(i)).length)},a=S.st.map((s,i)=>i).sort((a,b)=>pull(b)-pull(a))[0];
  const near=S.st.map((s,i)=>i).filter(i=>i!==a).sort((x,y)=>D(a,x)-D(a,y)),r=[a];
  for(const q of near)if(r.length<(S.st.length<5?3:5)&&!r.some(z=>S.st[z].k===S.st[q].k&&S.st[q].k<2&&r.length>2))r.push(q);
  const path=[r.shift()];while(r.length){r.sort((x,y)=>D(path[path.length-1],x)-D(path[path.length-1],y));path.push(r.shift())}
  if(edit(()=>{S.ln[free]={s:path,loop:false}}))addTrain(free)}
 for(let k=X0;k<X0+S.nx;k++){const B=S.st.map((s,i)=>i).filter(i=>stopX(S.st[i])&&!S.ln.some((l,j)=>isX(j)&&l?.s.includes(i))),l=S.ln[k];
  if(!l&&S.pool.loco&&B.length>1){const a=B[0],b=B.slice(1).sort((x,y)=>D(a,x)-D(a,y))[0];if(edit(()=>{S.ln[k]={s:[a,b],loop:false}}))addTrain(k)}
  else if(l)for(const i of B){const [h,e]=[l.s[0],l.s[l.s.length-1]];edit(()=>D(h,i)<D(e,i)?l2(k).s.unshift(i):l2(k).s.push(i))}}
 const load=S.ln.map((l,i)=>l?l.s.reduce((v,s)=>v+S.st[s].w.length,1)/(1+S.tr.filter(t=>t.l===i).reduce((v,t)=>v+1+t.c,0)):-1),b=load.indexOf(max(...load));
 while(S.pool.loco&&b>=0&&(free<0||S.pool.loco>1||S.phase==='run')&&addTrain(b));
 if(S.pool.car){const t=S.tr.filter(t=>t.l===b).sort((x,y)=>x.c-y.c)[0];if(t){t.c++;S.pool.car--}}
 if(S.pool.hub){const s=S.st.filter(s=>!s.big).sort((x,y)=>y.w.length-x.w.length)[0];s.big=true;S.pool.hub--}}
const l2=k=>S.ln[k];
let rosenX=true,botLines=.6;
function auto(){ // 1秒ごとに呼ぶ
 if(S.phase==='report')nextDay();
 if(S.phase==='plan'){for(let n=0;n<30;n++){const own=S.tr.length+S.pool.loco;if(!buy(rosenX&&S.day&&S.nx<1?'exp':S.nl<4+S.day*botLines?'line':S.tun-used<1?'tun':own%3===2&&n%2?'car':'loco'))break}for(let n=0;n<8;n++)bot();depart()}
 bot()}

// ---- 描画 ----
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=$('cv');let x=cv.getContext('2d',{alpha:false});let C={s:1,ox:0,oy:0},P={},snap=true;
// 地図の色は時刻で変わる。昼と夜の色を混ぜる
const DAY={bg:'#d6ddd0',ink:'#1b2a2c',water:'#6fa9bb',shore:'#a9cdd3',park:'#93b98a',spot:'#24603f',roof:'#f1f1ec',wall:'#aab4b0',shade:'#7d8f8a'};
const NIGHT={bg:'#22303c',ink:'#f2f6fa',water:'#1a4a66',shore:'#35687f',park:'#24473f',spot:'#a5dcc0',roof:'#465768',wall:'#2b3947',shade:'#141d28'};
const KIND=['#b5533a','#35689f','#b03a72','#7a4c9e','#23806a','#4d5d75'];          // 街の性格の色(住宅,オフィス,繁華街,観光,学生街,空港)
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mixed=new Map,blend=(a,b,t)=>{const k=a+b+t;let v=mixed.get(k);if(!v){const A=rgb(a),B=rgb(b);v='#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');mixed.set(k,v)}return v};
const dusk=h=>h<6.5?.12*(6.5-h)/1.5:h<16.5?0:min(1,(h-16.5)/3);                     // 0が昼、1が夜
let lightId='';
function light(){const n=Math.round(dusk(clock().h)*16)/16;if(lightId===n)return;lightId=n;for(const k in DAY)P[k]=blend(DAY[k],NIGHT[k],n);P.n=n;const T=n<.45?DAY:NIGHT;P.ink=T.ink;P.spot=T.spot;P.halo=n<.45?blend(P.bg,'#ffffff',.55):blend(P.bg,'#0d1a20',.5);P.roofs=KIND.map(c=>blend(blend(c,'#e9ece3',.8),NIGHT.roof,n*.85));P.walls=P.roofs.map(c=>blend(c,P.shade,.4))}
function theme(){const g=getComputedStyle(document.body),q=v=>{const e=document.createElement('i');e.style.color=`var(--${v})`;document.body.append(e);const c=getComputedStyle(e).color;e.remove();return c};P.card=q('card');P.cspot=q('spot');P.hot='#c92a3a';lightId='';if(S)light()}
function cam(){const d=min(2,devicePixelRatio||1),w=innerWidth,h=innerHeight;if(cv.width!==floor(w*d)||cv.height!==floor(h*d)){cv.width=floor(w*d);cv.height=floor(h*d)}
 const z=zoom(),pl=!demo&&S.phase==='plan',mob=w<=820,t=demo?10:118,L=demo||mob?0:150,b=demo?10:$('bottom').offsetHeight+16+(pl&&mob?$('plan').offsetHeight:0),R=pl&&!mob?300:0;
 const box=C.box={x:(w-R+L)/2,y:t+(h-t-b)/2,w:w-R-L-20,h:h-t-b};C.auto=min(box.w/(S.W*z),box.h/(S.H*z));
 const v=!demo&&view||{s:C.auto,x:S.W/2,y:S.H/2},to={s:v.s,ox:box.x-v.x*v.s,oy:box.y-v.y*v.s},grab=drag&&(drag.m==='pan'||drag.m==='pinch');
 const f=snap||calm||grab?1:view?.3:.12;if(!drag||grab||snap)for(const k in to)C[k]=C[k]+(to[k]-C[k])*f;for(const k in to)if(abs(to[k]-C[k])<(k==='s'?1e-4:.05))C[k]=to[k];C.to=to;C.d=d;C.v=[8,demo?8:66,w-R-8,h-b+(demo?0:8)];snap=false}
// 拡大・縮小・移動。view は遊ぶ人が選んだ見え方で、null なら日ごとの標準の範囲
let view=null;
const far=()=>{const a=[[0,0],[S.W,S.H]];for(const q of PLACES)if(EDGE[q.n]!=null)a.push(project(q.la,q.lo,S.W,S.H));return a};
const bounds=a=>[min(...a.map(p=>p[0])),min(...a.map(p=>p[1])),max(...a.map(p=>p[0])),max(...a.map(p=>p[1]))];
function fit(a,m=130){const [l,t,r,b]=bounds(a),x=C.box;return {s:min(2.5,(x.w-m)/(r-l||1),(x.h-m)/(b-t||1)),x:(l+r)/2,y:(t+b)/2}}
const now2=()=>view||{s:C.auto,x:S.W/2,y:S.H/2};
function look2(s,x,y){const [l,t,r,b]=bounds(far()),lo=min(fit(far()).s*.85,C.auto);view={s:max(lo,min(2.5,s)),x:max(l,min(r,x)),y:max(t,min(b,y))}}
// 画面の点(px,py)を動かさずに f 倍する
function zoomAt(px,py,f){const v=now2(),b=C.box,X=v.x+(px-b.x)/v.s,Y=v.y+(py-b.y)/v.s,lo=min(fit(far()).s*.85,C.auto),n=max(lo,min(2.5,v.s*f));look2(n,X-(px-b.x)/n,Y-(py-b.y)/n)}
const edgeSt=s=>EDGE[s.n]!=null;
const ICON=KINDS.map(k=>new Path2D(k.d));
function icon(k,X,Y,size,halo){x.save();x.translate(X,Y);x.scale(size/24,size/24);x.translate(-12,-12);if(halo){x.strokeStyle=P.bg;x.lineWidth=6;x.stroke(ICON[k])}x.fill(ICON[k],'evenodd');x.restore()}
const track=p=>p.forEach(q=>x.lineTo(q[0],q[1]));
function rr(X,Y,w,h,r){x.beginPath();x.roundRect(X,Y,w,h,r)}
// 町丁目を実際の位置に建物として描く。高さは、いまそこにいる人の数。北から順に描いて重なりを出す
let PP={};
const near0=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o};
function* city(g){const c=clock(),k=S.W+'_'+S.H;
 if(PP.k!==k)PP={k,b:CHOME.flatMap((q,i)=>{const [X,Y]=project(q.la,q.lo,S.W,S.H);if(wet(X,Y,1))return [];const w=max(6,min(17,4+(q.a||.2)**.5*17)),u=(i*37%11)/11-.5;
  return [{q,X:X-w*.26,Y:Y-w*.1+u*2,w:w*.62,d:w*.5,f:1},{q,X:X+w*.36,Y:Y+w*.22-u*3,w:w*.46,d:w*.42,f:.55}]}).sort((a,b)=>a.Y-b.Y)};
 const {n,roofs,walls,shade}=P,L=C.at,V=[(-L.ox)/L.s-20,(-L.oy)/L.s-20,(innerWidth-L.ox)/L.s+20,(innerHeight-L.oy)/L.s+80];
 const B=PP.b.filter(b=>b.X>V[0]&&b.X<V[2]&&b.Y>V[1]&&b.Y<V[3]).map(b=>({k:b.q.k,l:b.X-b.w/2,t:b.Y-b.d/2,w:b.w,d:b.d,h:min(64,2+(present(b.q,c)*b.f)**.5*.2)}));
 for(const a of near0(B,500)){g.fillStyle=shade;g.globalAlpha=.2;g.beginPath();for(const {l,t,w,d,h:H} of a){const h=H*.55,e=l+w,u=t+d;g.moveTo(l,u);g.lineTo(e,u);g.lineTo(e+h,u-h*.45);g.lineTo(e+h,t-h*.45);g.lineTo(l+h,t-h*.45);g.closePath()}g.fill();g.globalAlpha=1;yield}
 for(const a of near0(B,60)){const by=KIND.map(()=>[]);for(const b of a)by[b.k].push(b);
  by.forEach((v,k)=>{if(!v.length)return;g.fillStyle=walls[k];g.beginPath();for(const b of v)g.rect(b.l,b.t+b.d-b.h,b.w,b.h);g.fill()});
  if(n>.3){g.fillStyle='#ffd9cd';g.globalAlpha=(n-.3)*.75;g.beginPath();for(const b of a)if(b.h>7)for(let y=b.t+b.d-b.h+2.5,j=0;y<b.t+b.d-2&&j<9;y+=3.6,j++)g.rect(b.l+1.5+(j*7+b.l|0)%3,y,b.w*.45,1.1);g.fill();g.globalAlpha=1}
  by.forEach((v,k)=>{if(!v.length)return;g.fillStyle=roofs[k];g.beginPath();for(const b of v)g.rect(b.l,b.t-b.h,b.w,b.d);g.fill()});yield}}
// 建物の層。描き直しは1コマ数ミリ秒ずつ進め、できあがるまで前の絵を使う
const TW={a:document.createElement('canvas'),b:document.createElement('canvas'),job:null,id:'',at:null,k:''};
function town(all){const L=C.to,id=[S.W,S.H,S.day,floor(clock().h*4),P.n,cv.width,cv.height,L.s.toFixed(4),L.ox.toFixed(1),L.oy.toFixed(1)].join(),k=S.W+'_'+S.H;
 if(TW.k!==k){TW.k=k;TW.at=null;TW.id='';TW.job=null}
 if(!TW.job&&TW.id!==id){const w=TW.b;w.width=cv.width;w.height=cv.height;const g=w.getContext('2d'),at={s:L.s,ox:L.ox,oy:L.oy};g.setTransform(at.s*C.d,0,0,at.s*C.d,at.ox*C.d,at.oy*C.d);C.at=at;TW.job={id,at,it:city(g)}}
 if(TW.job){const t=performance.now(),lim=all||!TW.at?200:4;let e;while(!(e=TW.job.it.next().done)&&performance.now()-t<lim);if(e){[TW.a,TW.b]=[TW.b,TW.a];TW.at=TW.job.at;TW.id=TW.job.id;TW.job=null}}
 if(TW.at){const g=C.s/TW.at.s;x.setTransform(g,0,0,g,(C.ox-TW.at.ox*g)*C.d,(C.oy-TW.at.oy*g)*C.d);x.drawImage(TW.a,0,0)}}
const man=v=>v>=1e4?(v/1e4).toFixed(1)+'万人':Math.round(v/100)*100+'人';
// 駅名標: 白い板に駅名、下に通っている路線の色の帯
function plate(s,i,Y,f){x.font=`900 ${f}px "Zen Kaku Gothic New",sans-serif`;const w=x.measureText(s.n).width+f*.9,H=f*1.62,l=s.x-w/2,t=Y-f*1.12,c=[];S.ln.forEach((v,j)=>{if(v?.s.includes(i))c.push(COL[j])});
 x.fillStyle='#0d1a20';x.globalAlpha=.3;x.fillRect(l+1.500,t+2.500,w,H);x.globalAlpha=1;x.fillStyle='#fbfcfa';x.fillRect(l,t,w,H);
 const n=max(1,c.length);for(let k=0;k<n;k++){x.fillStyle=c[k]||'#98a5a5';x.fillRect(l+w*k/n,t+H-f*.27,w/n+.3,f*.27)}x.fillStyle='#1b2a2c';x.textAlign='center';x.fillText(s.n,s.x,t+f*1.06)}
// ---- 名所 ----
const ART={yagura:'M3 9q5-1 6-5h6q1 4 6 5v2h-3v3q3 1 5 1v2h-3v7H4v-7H1v-2q2 0 5-1v-3H3z',torii:KINDS[3].d,plane:KINDS[5].d,
 tree:'M12 1a7 7 0 0 1 6 10 5 5 0 0 1-4 7h-.6v6h-2.800v-6H10a5 5 0 0 1-4-7 7 7 0 0 1 6-10z',
 stadium:'M12 5C5 5 0 8 0 12.500S5 20 12 20s12-3 12-7.500S19 5 12 5zm0 4c4 0 7 1.500 7 3.500S16 16 12 16s-7-1.500-7-3.500S8 9 12 9z',
 tower:'M11.500 0h1l.8 7 1.200.8v2l-.8.4 1 4.300h1.500v2h-1L19 24h-4l-1.200-4.500h-3.600L9 24H5l3.800-7.500h-1v-2h1.500l1-4.300-.8-.4v-2l1.200-.8z',
 skytree:'M11.600 0h.8l.4 6h1.700v2.500h-1.200l.3 3h1.300v2h-1.100L16 24H8l2.200-10.500H9.100v-2h1.300l.3-3H9.500V6h1.700z',
 diet:'M12 3l1 2h1v2l2.500 3v2H24v9H0v-9h7.500v-2L10 7V5h1zM3 14v5h1.500v-5zm3.500 0v5H8v-5zm4 0v7h3v-7zm5.500 0v5h1.500v-5zm3.500 0v5H21v-5z',
 roppongi:'M7 3q5-4 10 0l2 3v18H5V6zm1 4v1.500h8V7zm0 4v1.500h8V11zm0 4v1.500h8V15zm0 4v1.500h8V19z',
 azabudai:'M12 0q4 1 4.500 5L18 24H6L7.500 5Q8 1 12 0zm-.7 4L10 22h1.300zm1.400 0v18H14z',
 crossing:'M1 4l3-3 3 3-3 3zm5 5l3-3 3 3-3 3zm6 6l3-3 3 3-3 3zm5 5l3-3 3 3-3 3zM17 4l3-3 3 3-3 3zm-5 5l3-3 3 3-3 3zm-6 6l3-3 3 3-3 3zm-5 5l3-3 3 3-3 3z',
 square:'M7 3l10-3v24H7zm2 3.500v2l6-2v-2zm0 5v2l6-2v-2zm0 5v2l6-2v-2z',
 bridge:'M0 15h3V6h2.500v2.500q6.500 6 13 0V6H21v9h3v2.500h-3V21h-2.500v-3.500h-13V21H3v-3.500H0zm5.500-3.500V15h13v-3.500q-6.500 5-13 0z'};
for(const k in ART)ART[k]=new Path2D(ART[k]);
const TALL={tower:1.55,skytree:1.75,stadium:1.2,roppongi:1.2,azabudai:1.5,square:1.4,crossing:.8},TINT={tower:'#e0452c'};
function art(g,X,Y,size,halo){x.save();x.translate(X,Y);x.scale(size/24,size/24);x.translate(-12,-12);x.fillStyle=TINT[g]||P.spot;if(halo){x.strokeStyle=P.halo;x.lineWidth=3.5;x.stroke(ART[g]);const c=x.fillStyle;x.fillStyle=blend(P.spot,P.shade,.6);x.translate(1.6,1.2);x.fill(ART[g],'evenodd');x.translate(-1.6,-1.2);x.fillStyle=c}x.fill(ART[g],'evenodd');x.restore()}
const spotAt=(la,lo)=>project(la,lo,S.W,S.H);
function parks(){for(const p of SPOTS)if(p.a){x.beginPath();p.a.forEach(q=>x.lineTo(...spotAt(...q)));x.closePath();x.fillStyle=P.park;x.fill();x.lineWidth=p.moat?7:4;x.strokeStyle=p.moat?P.water:P.park;x.stroke()}}
function clash(a,o){let v=0;for(const b of o){const w=min(a[2],b[2])-max(a[0],b[0]);if(w<=0)continue;const h=min(a[3],b[3])-max(a[1],b[1]);if(h>0)v+=w*h*(b[4]||1)}return v}
// 絵を描き、名前を描く関数を返す(名前は路線の上に重ねる)。駅とその名前を避けて置く
// 引き出し線がほかの絵・駅・名前を横切る分の減点
function cross(t,L,q){const X=max(L[0],min(L[2],t.a)),Y=max(L[1],min(L[3],t.b)),D=hypot(X-t.a,Y-t.b);if(D<t.h*.8)return 0;let c=0;
 for(let i=1;i<8;i++){const u=t.a+(X-t.a)*i/8,v=t.b+(Y-t.b)*i/8;if(t.G&&u>t.G[0]&&u<t.G[2]&&v>t.G[1]&&v<t.G[3])continue;for(const b of q)if(u>b[0]&&u<b[2]&&v>b[1]&&v<b[3])c+=250}return c}
const around=(q,X,Y,r)=>q.filter(b=>b[0]<X+r&&b[2]>X-r&&b[1]<Y+r&&b[3]>Y-r);
let SP={};
function spots(){
 const id=[S.W,S.H,demo,innerWidth,C.to.s.toFixed(4),C.to.ox.toFixed(1),C.to.oy.toFixed(1),C.v,!!view,S.st.map(s=>s.x+(s.big?'b':'')+(S.t-s.b<9?'n':''))].join();
 if(SP.id!==id)SP={id,...layout()};SP.art.forEach(g=>g());return ()=>SP.names.forEach(g=>g())}
const named=s=>innerWidth>820?s>.45:s>.75; // 駅名をいつも出す大きさ
function layout(){ // 地図の移動が終わった位置(C.to)で計算する
 const C0=C.to,v0=C.v;
 const arts=[],near=[],k=1/C0.s,wide=innerWidth>820,f=wide?max(13,11.5*k):10.5*k,z=wide?max(24,21*k):17*k,U=min(1.3,max(1,.85/C0.s)),out=[],W=(a,b)=>[(a-C0.ox)*k,(b-C0.oy)*k],V=[...W(v0[0],v0[1]),...W(v0[2],v0[3])],o=[];
 for(const s of S.st){const r=(s.big?25:18)*U,F=max(15,13*k),w=s.n.length*F/2+3;o.push([s.x-r-4,s.y-r-15*U,s.x+r+4,s.y+r,3]);if(!demo&&(named(C0.s)||S.t-s.b<9&&C0.s>.3||edgeSt(s)))o.push([s.x-w,s.y+r-4,s.x+w,s.y+r+F+16,2])}
 if(!demo){o.push([...W(8,v0[3]-160),...W(66,v0[3]),4]);if(wide)o.push([...W(8,64),...W(150,280),4]);o.push([...W(innerWidth/2-190,66),...W(innerWidth/2+190,122),2])}
 x.font=`700 ${f}px "Zen Kaku Gothic New",sans-serif`;
 const todo=SPOTS.map(p=>{let [X,Y]=spotAt(p.la,p.lo),e=p.to&&spotAt(...p.to);if(e){p.e=[X,Y,...e];X=(X+e[0])/2;Y=(Y+e[1])/2}const T=p.n.split('|');return {p,X,Y,T,w:max(...T.map(t=>x.measureText(t).width))+6,off:X<V[0]+z||X>V[2]-z||Y<V[1]+z||Y>V[3]-z}});
 if(!demo)S.st.forEach((s,i)=>{if(edgeSt(s)&&(s.x<V[0]||s.x>V[2]||s.y<V[1]||s.y>V[3]))todo.push({p:{...PLACES[s.pl],far:1,sid:i},X:s.x,Y:s.y,T:[s.n],w:0,off:true})});
 const badges=[],small=!demo&&C0.s<C.auto*.8;
 for(const t of todo)if(!t.off&&t.p.e){const [a,b,c,d]=t.p.e;o.push([min(a,c),min(b,d)-14,max(a,c),max(b,d),1])}
 todo.sort((a,b)=>b.off-a.off);
 for(const {p,X,Y,w,off,T:rows} of todo){
  if(p.st&&(off||small)&&S.st.some(s=>s.n===p.st))continue; // 駅の札が出ている
  if(p.sid==null&&!p.st&&(off?view:small))continue; // 拡大中は画面の外の名所を、縮小中は細かい名所を省く
  if(off){if(demo)continue;
   const T=rows.join('')+(p.far?' '+Math.round(hypot((p.lo-139.753)*90.4,(p.la-35.685)*110.9))+'km':''),bw=x.measureText(T+(p.sid!=null?' 待ち00':'')).width+z*2.3,bh=z*1.25,cx=max(V[0]+bw/2,min(V[2]-bw/2,X)),cy=max(V[1]+bh/2,min(V[3]-bh/2,Y)),side=X<V[0]||X>V[2];let best,m=1e12;
   for(let i=-28;i<29;i++){const a=side?cx:max(V[0]+bw/2,min(V[2]-bw/2,cx+i*10*k)),b=side?max(V[1]+bh/2,min(V[3]-bh/2,cy+i*10*k)):cy,B=[a-bw/2,b-bh/2,a+bw/2,b+bh/2],v=clash(B,o)*3+abs(i)*2*k*k;if(v<m){m=v;best=[a,b,B]}}
   const [a,b,B]=best;o.push([...B,3]);if(p.sid!=null)badges.push({i:p.sid,B});out.push(()=>{const s=S.st[p.sid],n=s?.w.length,hot=n&&n>=capOf(s)*.7;rr(B[0],B[1],bw,bh,bh*.1);x.fillStyle=s?hot?P.hot:'#1b2a2c':P.card;x.fill();
    if(s){if(arm>=0&&stopX(s)||S.day&&s.d===S.day&&S.phase==='plan'){x.strokeStyle=arm>=0&&stopX(s)?COL[arm]:P.hot;x.lineWidth=4*k;x.stroke()}}else{x.strokeStyle=P.cspot;x.lineWidth=1.5*k;x.stroke()}
    const ink=s?'#fff':P.cspot;x.fillStyle=ink;if(s)icon(s.k,B[0]+z*.7,b,z*.8);else art(p.g,B[0]+z*.7,b,z*.8);
    x.font=`700 ${f}px "Zen Kaku Gothic New",sans-serif`;x.textAlign='left';x.fillStyle=ink;x.fillText(T+(n?' 待ち'+n:''),B[0]+z*1.25,b+f*.36);
    x.save();x.translate(B[2]-z*.55,b);x.rotate(Math.atan2(Y-b,X-a));x.beginPath();x.moveTo(-z*.22,-z*.24);x.lineTo(z*.26,0);x.lineTo(-z*.22,z*.24);x.closePath();x.fill();x.restore()});continue}
  const h=z*(TALL[p.g]||1),hw=p.g==='stadium'?h/2:z/2;near.push({p,X,Y,w,h,hw,rows,H:(rows.length-1)*f*1.1})}
 // 絵は本来の場所のすぐそばに置き、名前のほうを空いた所へ動かす。順に何度か置き直して重なりを減らす
 for(let turn=0;turn<4;turn++){
  for(const t of near){if(t.p.e){t.a=t.X;t.b=t.Y;t.G=null;continue}
   let q=[...o];for(const u of near)if(u!==t&&u.G)q.push([...u.G,3]);q=around(q,t.X,t.Y,z*2.5);let m=1e12;
   for(let i=0;i<49;i++){const d=i?z*[.5,.9,1.3][(i-1)>>4]:0,a=t.X+Math.cos(i*PI/8)*d,b=t.Y+Math.sin(i*PI/8)*d,G=[a-t.hw,b-t.h/2,a+t.hw,b+t.h/2],dr=t.p.dir,c=clash(G,q)*3+d*z*.35+(d&&dr?(1-(Math.cos(i*PI/8)*dr[0]+Math.sin(i*PI/8)*dr[1])/hypot(...dr))*z*z*.5:0);if(c<m){m=c;t.a=a;t.b=b;t.G=G}}}
  for(const t of near){let q=[...o];for(const u of near){if(u.G)q.push([...u.G,2]);if(u!==t&&u.L)q.push([...u.L,3])}
   q=around(q,t.a,t.b,t.w*1.6+f*11);
   const s=t.p.e?abs(t.p.e[2]-t.p.e[0])/2:t.hw,e=t.p.e?16:t.h/2,W=t.w/2;let m=1e12;
   const put=(l,y,c)=>{const L=[l-W,y-f*.9-t.H,l+W,y+f*.2];c+=L[0]<V[0]||L[2]>V[2]||L[1]<V[1]||L[3]>V[3]?1e6:0;if(c>=m)return;c+=clash(L,q)*4;if(c>=m)return;c+=cross(t,L,q);if(c<m){m=c;t.L=L;t.l=l;t.q=y}};
   put(t.a,t.b+e+f*.95+t.H,0);put(t.a,t.b-e-f*.3,f*2);put(t.a+s+W+2*k,t.b+f*.35+t.H/2,f*3);put(t.a-s-W-2*k,t.b+f*.35+t.H/2,f*3);
   for(let d=1;d<10;d++)for(let i=0;i<16;i++){const u=Math.cos(i*PI/8),v=Math.sin(i*PI/8);put(t.a+u*(s+W*abs(u)+d*f*.9),t.b+f*.35+t.H/2+v*(e+t.H/2+d*f*.9),f*(8+d*8))}}}
 for(const {p,a,b,h,hw,L,l,q,rows} of near){const best={a,b,l,q};
  arts.push(()=>{if(p.e){const [a,b,c,d]=p.e,P1=q=>[a+(c-a)*q,b+(d-b)*q],hh=15*max(1,.8*k);x.strokeStyle=P.water;x.lineWidth=9;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.strokeStyle='#eef3f7';x.lineWidth=4;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();
   const [l1,l2]=[P1(.26),P1(.74)],mid=P1(.5);x.lineWidth=3;x.beginPath();for(const q of [l1,l2]){x.moveTo(q[0],q[1]+4);x.lineTo(q[0],q[1]-hh)}x.stroke();x.lineWidth=1.800;x.beginPath();x.moveTo(a,b);x.lineTo(l1[0],l1[1]-hh);x.quadraticCurveTo(mid[0],mid[1]+hh*.6,l2[0],l2[1]-hh);x.lineTo(c,d);x.stroke()}
  else art(p.g,best.a,best.b,h,true)});
  // 名前が離れたときは引き出し線
  const px=max(L[0],min(L[2],a)),py=max(L[1],min(L[3],b)),D=hypot(px-a,py-b)-(p.e?16:min(h/2,hw*1.3));
  out.push(()=>{if(D>f*.9){for(const [c,w] of [[P.halo,4*k],[P.spot,1.4*k]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(px,py);x.stroke()}if(!p.e)art(p.g,a,b,h,true)}
   x.font=`700 ${f}px "Zen Kaku Gothic New",sans-serif`;x.textAlign='center';x.lineWidth=f*.32;x.strokeStyle=P.halo;rows.forEach((t,i)=>x.strokeText(t,l,q-(rows.length-1-i)*f*1.1));x.fillStyle=P.spot;rows.forEach((t,i)=>x.fillText(t,l,q-(rows.length-1-i)*f*1.1))})}
 return {art:arts,names:out,badges}}
// 街区・公園・水面は、画面か時刻が変わったときだけ下絵に描き直す
const BG={cv:document.createElement('canvas')};
function ground(){
 const c=clock(),id=[S.W,S.H,P.n,cv.width,cv.height,C.s.toFixed(4),C.ox.toFixed(1),C.oy.toFixed(1),P.bg].join();if(BG.id===id)return BG;
 const base=[S.W,S.H,cv.width,cv.height,P.bg,demo].join(),moving=C.s!==C.to.s||C.ox!==C.to.ox||C.oy!==C.to.oy;
 if(moving&&BG.base===base&&BG.S===S){ // 地図の移動中は、前の下絵で画面全体が埋まるあいだ伸縮して使う
  const g=C.s/BG.at.s,l=C.ox-BG.at.ox*g,t=C.oy-BG.at.oy*g;if(l<=0&&t<=0&&l+innerWidth*g>=innerWidth&&t+innerHeight*g>=innerHeight)return BG}
 BG.id=id;BG.base=base;BG.S=S;BG.at={...C};
 if(BG.cv.width!==cv.width||BG.cv.height!==cv.height){BG.cv.width=cv.width;BG.cv.height=cv.height}
 const main=x;x=BG.cv.getContext('2d',{alpha:false});x.setTransform(1,0,0,1,0,0);x.fillStyle=P.bg;x.fillRect(0,0,cv.width,cv.height);
 x.setTransform(C.s*C.d,0,0,C.s*C.d,C.ox*C.d,C.oy*C.d);x.lineJoin=x.lineCap='round';
 parks();
 const water=new Path2D;x.strokeStyle=P.water;
 x.strokeStyle=P.shore;for(const r of S.water){x.lineWidth=r.poly?9:r.w+7;x.beginPath();r.p.forEach(q=>x.lineTo(...q));if(r.poly)x.closePath();x.stroke()}x.strokeStyle=P.water;
 for(const r of S.water){if(r.poly){x.fillStyle=P.water;const u=new Path2D;r.p.forEach(q=>u.lineTo(...q));u.closePath();x.fill(u);water.addPath(u);continue}x.lineWidth=r.w;x.beginPath();r.p.forEach(q=>x.lineTo(...q));x.stroke();
  const n=[];r.p.forEach((q,i)=>{const a=r.p[max(0,i-1)],b=r.p[min(r.p.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1;n.push([-(b[1]-a[1])/l*r.w/2,(b[0]-a[0])/l*r.w/2])});
  const u=new Path2D;r.p.forEach((q,i)=>u.lineTo(q[0]+n[i][0],q[1]+n[i][1]));for(let i=r.p.length-1;i>=0;i--)u.lineTo(r.p[i][0]-n[i][0],r.p[i][1]-n[i][1]);u.closePath();water.addPath(u)}
 BG.water=water;x=main;return BG}
function draw(){
 cam();light();const bg=ground();const g=C.s/bg.at.s;x.setTransform(1,0,0,1,0,0);if(g!==1||C.ox!==bg.at.ox||C.oy!==bg.at.oy){x.fillStyle=P.bg;x.fillRect(0,0,cv.width,cv.height)}
 x.setTransform(g,0,0,g,(C.ox-bg.at.ox*g)*C.d,(C.oy-bg.at.oy*g)*C.d);x.drawImage(bg.cv,0,0);town();
 x.setTransform(C.s*C.d,0,0,C.s*C.d,C.ox*C.d,C.oy*C.d);x.lineJoin=x.lineCap='round';const water=bg.water;
 const labels=spots();
 // 路線
 const thin=min(2.4,max(1,.33/C.s));
const low=[],LIFT=5*thin; // 高架線: 影、側壁、床、枕木、レールの順に重ねる
 const way=(p,c,w,dy,dash)=>{x.strokeStyle=c;x.lineWidth=w*thin;x.setLineDash(dash||[]);x.lineCap=dash?'butt':'round';x.beginPath();x.translate(0,dy);p.forEach(s=>track(s.p));x.stroke();x.translate(0,-dy)};
 const dim=i=>sel>=0&&sel!==i?.25:1;
 S.ln.forEach((l,i)=>{if(l){x.globalAlpha=.3*dim(i);way(G[i].segs,'#0d1a20',LW+3,LIFT*1.9)}});
 S.ln.forEach((l,i)=>{if(!l)return;const g=G[i],c=COL[i],X=isX(i),w=X?12:9.5;x.globalAlpha=dim(i);
  way(g.segs,blend(c,'#0d1a20',.5),w,LIFT*.8);way(g.segs,c,w,0);way(g.segs,X?'#ffffff':blend(c,'#ffffff',.62),X?w-4:w-3,0,X?[7*thin,3*thin]:[1.7*thin,4.2*thin]);if(X)way(g.segs,c,1.6,0);
  if(!demo)for(const e of g.ends){x.strokeStyle=c;x.lineWidth=4;x.setLineDash([4,3]);x.beginPath();x.moveTo(e.x0,e.y0);x.lineTo(e.x,e.y);x.stroke();x.setLineDash([]);
   x.save();x.translate(e.x,e.y);rr(-10,-7,20,20,4);x.fillStyle=blend(c,'#0d1a20',.5);x.fill();rr(-10,-10,20,20,4);x.fillStyle=c;x.fill();x.strokeStyle='#fff';x.lineWidth=2.6;x.beginPath();x.moveTo(-5,0);x.lineTo(5,0);x.moveTo(0,-5);x.lineTo(0,5);x.stroke();x.restore()}});
 x.globalAlpha=1;x.save();if(used)x.clip(water,'nonzero');x.lineCap='butt'; // 水の下は、水面ごしに透けて見える
 if(used)G.forEach(g=>g&&way(g.segs,P.water,17,LIFT*.4,[6*thin,6*thin]));x.restore();x.setLineDash([]);x.lineCap='round';
 labels();
 // ドラッグ中の線
 if(drag&&ptr){const q={x:ptr.x,y:ptr.y},go=(id,c)=>{x.strokeStyle=c;x.globalAlpha=.7;x.lineWidth=9;x.setLineDash([9,5]);x.lineCap='butt';x.beginPath();track(curve(S.st[id],q,0));x.stroke();x.setLineDash([]);x.lineCap='round';x.globalAlpha=1};
  if(drag.m==='new'&&drag.l>=0)go(drag.from,COL[drag.l]);
  if(drag.m==='ext'&&S.ln[drag.l]&&!S.ln[drag.l].loop)go(tip(drag),COL[drag.l]);
  if(drag.m==='mid'){go(drag.a,COL[drag.l]);go(drag.b,COL[drag.l])}}
 // 車両: 影と側面のある立体。屋根の帯が、乗っている人の割合だけ伸びる
 const body=(X,c)=>{x.beginPath();if(X&&!c){x.moveTo(-20,-8);x.lineTo(9,-8);x.quadraticCurveTo(24,-6,30,0);x.quadraticCurveTo(24,6,9,8);x.lineTo(-20,8);x.closePath()}else x.roundRect(-20,-8,40,16,c?2:[2,6,6,2])};
 for(const t of S.tr){const X=isX(t.l),col=COL[t.l];for(let c=t.c;c>=0;c--){const b=c*43*thin,p=at(t,b-5>0?b-5:b),q=at(t,b+7),m=at(t,b);let a=Math.atan2(p[1]-q[1],p[0]-q[0]);
   if(hypot(p[0]-q[0],p[1]-q[1])<1){const f=at({...t,d:min(t.len,t.d+6)},0);a=Math.atan2(f[1]-m[1],f[0]-m[0])}
   const put=(dy,f,al=1)=>{x.save();x.globalAlpha=al*dim(t.l);x.translate(m[0],m[1]+dy*thin);x.rotate(a);x.scale(thin,thin);body(X,c);x.fillStyle=f;x.fill();x.restore()};
   put(8,'#0d1a20',.3);for(const dy of [3,1,-1,-3])put(dy,dy===3?blend(col,'#0d1a20',.45):dy>-3?'#3a474f':'#9fabb1');
   x.save();x.globalAlpha=dim(t.l);x.translate(m[0],m[1]-6*thin);x.rotate(a);x.scale(thin,thin);body(X,c);x.fillStyle=X?'#ffffff':'#e6ebec';x.fill();
   const n=max(0,min(1,(t.p.length-c*SEATS)/SEATS));x.fillStyle='#b9c4c8';x.fillRect(-16,-3,X?26:28,6);x.fillStyle=n>=1?P.hot:col;x.fillRect(-16,-3,(X?26:28)*n,6);
   if(!c){x.fillStyle='#22313a';if(X){x.beginPath();x.moveTo(14,-5.5);x.quadraticCurveTo(24,-3.500,26,0);x.quadraticCurveTo(24,3.500,14,5.500);x.closePath();x.fill()}else x.fillRect(14.500,-5.500,3,11)}x.restore()}}
 x.globalAlpha=1;
 // 駅と乗客
 let info=null;const U=min(1.3,max(1,.85/C.s)),ps0=max(12,min(17,10.500/C.s));
 S.st.map((s,i)=>i).sort((a,b)=>S.st[a].y-S.st[b].y).forEach(i=>{const s=S.st[i],age=S.t-s.b,r=(s.big?18:R)*(edgeSt(s)?max(1,min(5,.85/C.s)):U),q=s.w.length/capOf(s),ps=edgeSt(s)?max(12,10.5/C.s):ps0;
  const h=(s.big?15:9)*r/18,full=q>=1,base=full?P.hot:blend(KIND[s.k],NIGHT.roof,P.n*.15),ring=(g,c)=>{rr(s.x-g,s.y-g-h/2,g*2,g*2+h,g*.18);x.strokeStyle=c;x.lineWidth=4;x.stroke()};
  if(stopX(s)&&!demo&&arm>=0)ring(r+11,COL[arm]);else if(!demo&&S.phase==='plan'&&S.day&&s.d===S.day)ring(r+10,P.hot);
  // 駅舎: 影、ホーム、壁、屋根。大きな駅は屋根に二重の枠
  x.fillStyle='#0d1a20';x.globalAlpha=.28;x.beginPath();x.moveTo(s.x-r,s.y+r);x.lineTo(s.x+r+3,s.y+r+3);x.lineTo(s.x+r+h*1.1,s.y+r-h*.5);x.lineTo(s.x+r+h*1.1,s.y-r-h*.4);x.lineTo(s.x,s.y-r);x.closePath();x.fill();x.globalAlpha=1;
  x.fillStyle=blend('#c3cbc8',NIGHT.wall,P.n*.4);x.fillRect(s.x-r-5,s.y-r*.55,r*2+10,r*1.55+5);x.fillStyle=blend('#f4f5f1',NIGHT.roof,P.n*.4);x.fillRect(s.x-r-5,s.y-r*.55,r*2+10,r*1.55+1.500);
  x.fillStyle=blend(base,'#0d1a20',.42);x.fillRect(s.x-r,s.y+r*.8-h,r*2,h);x.fillStyle=P.n>.3?'#ffe3da':'#dfe9ec';for(let k=0;k<(s.big?5:4);k++)x.fillRect(s.x-r+r*2*(k+.28)/(s.big?5:4),s.y+r*.8-h*.62,r*.17,h*.36);
  x.fillStyle=base;x.fillRect(s.x-r,s.y-r*1.05-h,r*2,r*1.85);
  if(s.big){x.strokeStyle='#fff';x.lineWidth=r*.09;for(const g of [.08,.24])x.strokeRect(s.x-r*(1-g),s.y-r*(1.05-g)-h,r*2*(1-g),r*(1.85-g*2))}
  x.fillStyle='#fff';icon(s.k,s.x,s.y-r*.12-h,r*(s.big?1.1:1.3));
  const on=!drag&&(ptr&&hypot(ptr.x-s.x,ptr.y-s.y)<26||look&&look.s===i&&performance.now()<look.t);
  if(!demo&&(age<9&&C.s>.3||on||named(C.s)||edgeSt(s))){const f=max(15,13/C.s),up=G.some(g=>g?.ends.some(e=>e.s===i&&e.d>0&&e.d<4))||S.st.some(o=>o.y>s.y&&o.y-s.y<r+r+f*2.6&&abs(o.x-s.x)<r+s.n.length*f*.5),ny=up&&q<.7?s.y-r-h-14:s.y+r+11+f;plate(s,i,ny,f);
   if(on)info=s}
  // 待っている人: 行き先ごとの札。長く待っている人がいる札は赤くなる
  if(s.w.length){const by={};for(const p of s.w){const o=by[p.k]??={n:0,t:p.t};o.n++;o.t=min(o.t,p.t)}
   Object.entries(by).forEach(([k,o],j)=>{const w=ps*2.15,H=ps*1.35,X=s.x+r+8+(j%2)*(w+3),Y=s.y-r-h+floor(j/2)*(H+3),late=S.t-o.t>CFG.patience*.65;x.fillStyle='#0d1a20';x.globalAlpha=.3;x.fillRect(X+1.500,Y+2,w,H);x.globalAlpha=1;x.fillStyle=late?P.hot:'#fff';x.fillRect(X,Y,w,H);
    x.fillStyle=late?'#fff':KIND[k];icon(+k,X+ps*.68,Y+H/2,ps);x.font=`900 ${ps}px "Zen Kaku Gothic New",sans-serif`;x.textAlign='center';x.fillText(o.n,X+w-ps*.6,Y+H/2+ps*.36)})}
  if(s.gone&&S.t-s.gone<1.2){const a=(S.t-s.gone)/1.2;x.globalAlpha=1-a;x.font=`900 ${max(18,16/C.s)}px "Zen Kaku Gothic New",sans-serif`;x.textAlign='center';x.lineWidth=5;x.strokeStyle=P.bg;x.strokeText('−1',s.x-r-14,s.y-a*22);x.fillStyle=P.hot;x.fillText('−1',s.x-r-14,s.y-a*22);x.globalAlpha=1}
  if(q>=.7){const f=max(13,12/C.s),w=f*6.2,Z=h,h2=f*1.7,Y=s.y-r-Z-h2-12;rr(s.x-w/2,Y,w,h2,1);x.fillStyle='#fff';x.fill();x.strokeStyle=P.hot;x.lineWidth=2;x.stroke();
   x.save();x.clip();x.fillStyle=P.hot;x.fillRect(s.x-w/2,Y,w*min(1,q),h2);x.restore();
   const T=q>=1?'入場制限':`混雑 ${Math.round(q*100)}%`;x.font=`700 ${f}px "Zen Kaku Gothic New",sans-serif`;x.textAlign='center';x.strokeStyle='#fff';x.lineWidth=3.500;x.strokeText(T,s.x,Y+h2*.7);x.fillStyle='#16213a';x.fillText(T,s.x,Y+h2*.7)}});
 if(info){const q=PLACES[info.pl],f=max(14,13/C.s),L=[`${q.n}　${q.w}${q.out?'':'区'}・${KINDS[q.k].n}`,...q.out&&q.k===5?[`空港で働く人 約${man(q.D)}`]:[`いま約${man(present(q,clock()))}`,`昼夜間人口比率 ${Math.round(q.D/q.N*100).toLocaleString()}%`]];
  x.font=`700 ${f}px "Zen Kaku Gothic New",sans-serif`;const w=max(...L.map(t=>x.measureText(t).width))+f*2,h=f*(.9+L.length*1.5),l=(8-C.ox)/C.s,rt=(C.v[2]-C.ox)/C.s,X=max(l,min(rt-w,info.x-w/2)),Y=info.y-h-34<(124-C.oy)/C.s?info.y+48:info.y-h-34;
  x.fillStyle='#1b2a2c';rr(X,Y,w,h,f*.2);x.fill();x.fillStyle='#fff';x.textAlign='left';L.forEach((t,i)=>x.fillText(t,X+f,Y+f*(1.6+i*1.5)))}
 if(drag?.m==='item'&&ptr){x.fillStyle=P.ink;x.globalAlpha=.85;if(drag.k==='hub')rr(ptr.x-20,ptr.y-20,40,40,8);else rr(ptr.x-20,ptr.y-10,40,20,4);x.fill();x.globalAlpha=1}}

// ---- 操作 ----
const world=e=>({x:(e.clientX-C.ox)/C.s,y:(e.clientY-C.oy)/C.s});
const reach=()=>max(24,20/C.s);
const badgeAt=p=>demo?undefined:SP.badges?.find(({B})=>p.x>B[0]&&p.x<B[2]&&p.y>B[1]&&p.y<B[3]);
const stAt=p=>{const g=badgeAt(p);if(g)return g.i;let b=-1,m=reach();S.st.forEach((s,i)=>{const d=hypot(s.x-p.x,s.y-p.y);if(d<m){m=d;b=i}});return b};
function lineAt(p,m=max(14,16/C.s)){let r=null;G.forEach((g,l)=>g&&g.segs.forEach((s,j)=>{for(let q=1;q<s.p.length;q++){const d=segD(p.x,p.y,s.p[q-1],s.p[q]).d;if(d<m){m=d;r={l,j,a:s.a,b:s.b}}}}));return r}
const tip=d=>{const s=S.ln[d.l].s;return d.e?s[s.length-1]:s[0]};
const live=()=>!demo&&(S.phase==='plan'||S.phase==='run');
// 指2本でつまむと拡大・縮小、何もない所をドラッグすると移動
const pts=new Map;let tapB=null;
const pair=()=>{const [a,b]=[...pts.values()];return {d:hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
const reloop=()=>{if(drag?.re&&S.ln[drag.l])edit(()=>{S.ln[drag.l].loop=true})};
cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(live()&&pts.size===2&&drag?.m!=='item'){reloop();tapB=null;cv.setPointerCapture(e.pointerId);drag={m:'pinch',p:pair()};return}
 if(!live()||drag||pts.size>1)return;wake();cv.setPointerCapture(e.pointerId);ptr=world(e);sel=-1;
 let h=null,m=max(17,18/C.s);const g0=badgeAt(ptr);tapB=g0?{i:g0.i,x:e.clientX,y:e.clientY}:null;const s=stAt(ptr);look=s>=0&&!g0?{s,t:performance.now()+3500}:null;const ds=s<0?1e9:g0?0:hypot(S.st[s].x-ptr.x,S.st[s].y-ptr.y);
 G.forEach((g,l)=>g&&g.ends.forEach(q=>{const d=hypot(q.x-ptr.x,q.y-ptr.y);if(d<m&&d<ds){m=d;h={m:'ext',l,e:q.e}}}));
 if(h){const re=S.ln[h.l].loop?ptr:null;if(re)edit(()=>{S.ln[h.l].loop=false});drag={...h,in:s,re}}
 else if(s>=0&&arm>=0){if(stopX(S.st[s]))drag={m:'new',from:s,l:arm,in:s};else say(ONLY)}
 else if(s>=0){const l=S.ln.findIndex((v,i)=>!v&&!isX(i)&&isOpen(i));drag={m:'new',from:s,l,in:s};
  if(l<0){const k=S.ln.findIndex(v=>v&&!v.loop&&(v.s[0]===s||v.s[v.s.length-1]===s));if(k>=0)drag={m:'ext',l:k,e:S.ln[k].s[0]===s?0:1,in:s};else{drag=null;say('空いている路線がありません')}}}
 else{const q=lineAt(ptr);drag=q?{m:'mid',...q}:{m:'pan',x:e.clientX,y:e.clientY,v:now2()}}});
cv.addEventListener('wheel',e=>{e.preventDefault();if(live()&&!drag)zoomAt(e.clientX,e.clientY,Math.exp(-max(-120,min(120,e.deltaY*(e.deltaMode?30:1)))*(e.ctrlKey?.01:.002)))},{passive:false});
const ONLY='特急が停まるのは、二重枠の大きな駅と空港だけです';
function enter(s){const d=drag;
 if(isX(d.l)&&!stopX(S.st[s]))return; // 通過
 if(d.m==='new'){if(s===d.from)return;if(edit(()=>{S.ln[d.l]={s:[d.from,s],loop:false}})){if(!addTrain(d.l))say('車両がありません。ほかの路線から戻せます');tone(523,.1);arm=-1;drag={m:'ext',l:d.l,e:1,in:s}}return}
 if(d.m==='mid'){if(!S.ln[d.l].s.includes(s)&&edit(()=>S.ln[d.l].s.splice(d.j+1,0,s))){tone(587,.1);drag=null}return}
 if(d.m!=='ext')return;const l=S.ln[d.l];if(l.loop)return;const n=l.s.length,t=tip(d),o=d.e?l.s[0]:l.s[n-1];
 if(s===t){if(n>2){edit(()=>d.e?l.s.pop():l.s.shift());tone(330,.1)}else{const f=o;removeLine(d.l);if(isX(d.l))arm=d.l;drag={m:'new',from:f,l:d.l,in:s};tone(262,.1)}}
 else if(s===o&&n>2){if(edit(()=>{l.loop=true})){tone(784,.15);drag=null}}
 else if(!l.s.includes(s)&&edit(()=>d.e?l.s.push(s):l.s.unshift(s)))tone(523,.1)}
addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(demo)return;
 if(drag?.m==='pinch'){if(pts.size<2)return;const q=pair(),o=drag.p;zoomAt(o.x,o.y,q.d/o.d);look2(view.s,view.x-(q.x-o.x)/view.s,view.y-(q.y-o.y)/view.s);drag.p=q;return}
 if(drag?.m==='pan'){const v=drag.v,dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.on||hypot(dx,dy)>6){drag.on=1;look2(v.s,v.x-dx/v.s,v.y-dy/v.s)}return}
 const a=ptr,b=world(e);ptr=b;if(!drag||drag.m==='item')return;
 const n=a?Math.ceil(hypot(b.x-a.x,b.y-a.y)/12)||1:1;                 // 速いドラッグでも駅を飛ばさない
 for(let i=1;i<=n&&drag;i++){const s=stAt(a?{x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}:b);if(s!==drag.in){drag.in=s;if(s>=0)enter(s)}}});
addEventListener('pointerup',e=>{pts.delete(e.pointerId);
 if(tapB&&hypot(e.clientX-tapB.x,e.clientY-tapB.y)<10){const s=S.st[tapB.i];if(drag)reloop();tapB=drag=null;msgT=0;view=fit([[s.x,s.y],[S.W/2,S.H/2]]);return} // 札を押すと、その駅まで見渡す
 tapB=null;if(drag?.m==='pan'||drag?.m==='pinch'){if(drag.m==='pan'||pts.size<2)drag=null;return}
 if(!drag)return;ptr=world(e);const d=drag;drag=null;
 if(d.m!=='item'&&isX(d.l)){const q=S.st[stAt(ptr)];if(q&&!stopX(q))say(ONLY)}
 if(d.re&&S.ln[d.l]&&!S.ln[d.l].loop&&hypot(ptr.x-d.re.x,ptr.y-d.re.y)<30)edit(()=>{S.ln[d.l].loop=true}); // 環状線のつまみに触れただけなら元に戻す
 if(d.m==='mid'){const s=stAt(ptr),l=S.ln[d.l];if((s===d.a||s===d.b)&&l.s.length>(l.loop?3:2)){edit(()=>l.s.splice(l.s.indexOf(s),1));tone(330,.1)}}
 if(d.m==='item'){if(hypot(e.clientX-d.x,e.clientY-d.y)<10)return say({loco:'車両を路線の上へドラッグ',car:'客車を路線の上へドラッグ',hub:'拡張駅を駅の上へドラッグ'}[d.k]);
  if(d.k==='hub'){const s=stAt(ptr);if(s>=0&&!S.st[s].big){S.st[s].big=true;S.pool.hub--;rebuild();tone(659,.15)}return}
  const q=lineAt(ptr,max(30,28/C.s));if(!q)return;if(d.k==='loco')addTrain(q.l);else addCar(q.l,ptr);tone(659,.15)}
 if(e.pointerType==='touch')ptr=null});
addEventListener('pointercancel',e=>{pts.delete(e.pointerId);tapB=null;reloop();drag=null;ptr=null});
function addCar(l,p){const t=S.tr.filter(t=>t.l===l&&t.c<3).sort((a,b)=>p?hypot(a.x-p.x,a.y-p.y)-hypot(b.x-p.x,b.y-p.y):a.c-b.c)[0];if(!t)return say('この路線には連結できる車両がありません');t.c++;S.pool.car--}
for(const k of ['loco','car','hub'])$('t-'+k).addEventListener('pointerdown',e=>{if(!live()||!S.pool[k])return;wake();e.currentTarget.releasePointerCapture?.(e.pointerId);ptr=world(e);drag={m:'item',k,x:e.clientX,y:e.clientY}});

// ---- 音 ----
let ac;const wake=()=>{if(sound)try{ac??=new AudioContext;ac.resume()}catch{}};let lastTone=0;
function tone(f,v){if(!sound||!ac||demo||ac.currentTime-lastTone<.04)return;const t=lastTone=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(v*.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.36)}

// ---- 画面まわり ----
let msg='',msgT=0;function say(m){if(demo)return;msg=m;msgT=performance.now()+2600}
const last={};const put=(id,h)=>{if(last[id]!==h){last[id]=h;$(id).innerHTML=h}};
const show=(id,v)=>{if($(id).hidden===v)$(id).hidden=!v};
function hint(){if(performance.now()<msgT)return msg;if(paused&&S.phase==='run')return '一時停止中。線は引けます';
 if(arm>=0)return '特急：色枠の駅から駅へドラッグ';
 const n=S.ln.filter((l,i)=>l&&!isX(i)).length,on=new Set(S.ln.flatMap(l=>l?l.s:[])),off=S.st.filter((s,i)=>!on.has(i)).length;
 if(!n)return '駅から駅へドラッグして線を引く';
 if(S.day<2&&off)return n<2?'線の端のつまみを引いて、ほかの駅へのばす':`まだつながっていない駅が${off}つあります`;
 if(S.day<2&&S.pool.loco&&n>=S.nl)return '余った車両を路線の上へドラッグ';return ''}
const RANK=[[92,'特急'],[82,'急行'],[70,'準急'],[55,'普通'],[0,'徐行']],rank=v=>RANK.find(r=>v>=r[0])[1];
const bar=(n,v,t)=>`<span>${n}</span><i><b style="width:${v}%"></b></i><em>${t}</em>`;
function report(){const n=S.now,v=rate(n),end=S.phase==='end',P=S.day>4?['おでかけ','街あるき','帰宅']:['通勤・通学','日中','帰宅'],miss=[['待ちきれずにあきらめた',n.quit],['混雑で駅に入れなかった',n.full],['終電までに着けなかった',n.left]].filter(m=>m[1]);
 let h=`<h2>${DAYS[S.day]}曜の輸送率は${v.toFixed(0)}%</h2><p>${add(n.gen)}人のうち${add(n.ok)}人が目的地に着きました。</p><div class="bars">${P.map((p,i)=>n.gen[i]?bar(p,n.ok[i]/n.gen[i]*100,Math.round(n.ok[i]/n.gen[i]*100)+'%'):'').join('')}</div>`;
 if(miss.length)h+=`<ul class="miss">${miss.map(m=>`<li>${m[0]} <b>${m[1]}人</b></li>`).join('')}</ul>`;
 if(n.worst)h+=`<p>取りこぼしが最も多かったのは<b>${n.worst[0]}</b>の${n.worst[1]}人です。</p>`;
 if(end){const w=weekRate(),k=bestKey(S.custom),b=store.get(k)||0;store.set('save',null);if(w>b)store.set(k,+w.toFixed(1));
  h=`<h2>1週間の輸送率は${w.toFixed(1)}%</h2><p class="rank">評価 <b>${rank(w)}</b></p><p>${add(S.log.map(l=>add(l.ok)))}人を運びました。${w>b?'自己ベストです。':`自己ベストは${b}%。`}</p><div class="bars">${S.log.map((l,i)=>bar(DAYS[i]+'曜',rate(l),rate(l).toFixed(0)+'%')).join('')}</div><div class="row"><button class="go" data-r="again">もう一度</button><button data-r="title">タイトルへ</button></div>`}
 else h+=`<p>予算が${n.income}億円ふえます（毎日の予算${CFG.base}億円と運賃${n.xp?`、特急料金${n.xp}人分`:''}）。</p><button class="go" data-r="next">${DAYS[S.day+1]}曜の準備へ</button>`;
 $('rp').innerHTML=h;sel=-1;tone(end?523:392,.25)}
function ui(){
 show('game',!demo);show('title',demo);if(demo)return;
const ck=clock(),mi=floor(ck.h%1*6)*10,n=S.now,done=add(n.ok),bad=n.quit+n.full+n.left,run=S.phase==='run',pl=S.phase==='plan';
 put('sc',done+bad?Math.round(done/(done+bad)*100)+'%':'—');put('sc2',`運んだ ${done}人<span class="wk">　取りこぼし ${bad}人</span>`);
 put('day',`${DAYS[S.day]}曜 <b>${floor(ck.h)%24}:${String(mi).padStart(2,'0')}</b><span class="wk"> ${pl?'始発前':ck.trip.n}</span>`);$('pause').disabled=!run;put('pause',paused?IC.play:IC.pause);$('pause').ariaLabel=paused?'再開':'一時停止';put('fast',speed+'×');put('snd',sound?IC.on:IC.off);
 for(const k of ['loco','car','hub']){put('t-'+k,IC[k]+S.pool[k]);$('t-'+k).disabled=!S.pool[k]}
 show('plan',pl);const mob=innerWidth<=820,bh=$('bottom').offsetHeight;$('plan').style.bottom=mob?bh+'px':'auto';{const y=bh+14+(pl&&mob?$('plan').offsetHeight:0);$('panel').style.bottom=y+'px';$('zoom').style.bottom=y+(mob&&!$('panel').hidden?$('panel').offsetHeight+8:0)+'px'}put('z-all',view?'戻す':'全体');
 if(pl){const f=S.st.filter(s=>s.d===S.day).map(s=>s.n);put('pl-h',`${DAYS[S.day]}曜の始発前`);put('pl-p','<span class="wk">'+(S.day>4?'休日です。人は繁華街と観光地へ向かいます。':'平日です。朝は住宅街から都心へ、夕方は逆向きに混みます。')+'<br></span>'+(S.day?`新しい駅：${f.join('、')}`:''));put('pl-m',`予算 <b>${S.money}億円</b>`);
  put('shop',Object.entries(SHOP).map(([k,[n,c]])=>`<button data-buy="${k}" ${S.money<c||soldOut(k)?'disabled':''}>${IC[k]}<b>${n}</b><em>${c}億円</em></button>`).join('')+`<button data-buy="undo" ${S.buys.length?'':'disabled'}><b><span class="wk">1つ</span>返品</b></button>`);$('depart').disabled=!S.ln.some(Boolean)}
 put('tun','トンネル '+max(0,S.tun-used));
 // 札は持っている路線だけ。在来線のあとに特急を並べる
 put('dots',COL.map((c,i)=>i).filter(isOpen).sort((a,b)=>isX(a)-isX(b)||a-b).map(i=>`<button class="dot ${isX(i)?'exp':''} ${S.ln[i]?'':'free'} ${sel===i||arm===i?'sel':''}" style="--c:${COL[i]}" data-l="${i}" ${S.ln[i]||isX(i)?'':'disabled'} aria-label="${NAME[i]}${isX(i)&&!S.ln[i]?'を引く':''}"><i>${TAG[i]}</i></button>`).join(''));
 const h=hint();put('hint',h);show('hint',!!h&&live());
 show('panel',sel>=0&&live());if(sel>=0){const n=S.tr.filter(t=>t.l===sel).length;$('panel').style.setProperty('--c',COL[sel]);
  put('panel',`${NAME[sel]}　車両 ${n}<button data-a="-" aria-label="車両を戻す" ${n?'':'disabled'}>−</button><button data-a="+" aria-label="車両を足す" ${S.pool.loco?'':'disabled'}>＋</button><button data-a="x">撤去</button>`)}
 const rp=S.phase==='report'||S.phase==='end';if(rp&&$('report').hidden)report();show('report',rp)}
const save=()=>{if(!demo&&S.phase!=='end'&&(S.t>0||S.ln.some(Boolean)))store.set('save',S)};
function play(s){demo=false;paused=false;speed=1;sel=arm=-1;drag=view=null;$('report').hidden=true;show('help',false);if(s){S=s;S.nx??=0;S.now.xp??=0;while(S.ln.length<TOT)S.ln.push(null);S.st.forEach(q=>{q.n=PLACES[q.pl].n;q.k=PLACES[q.pl].k});S.water=waters(S.W,S.H);edges(false);S.tr.forEach(place);snap=true}else newGame();wake()}
function title(){save();demo=true;sel=arm=-1;$('report').hidden=true;show('help',false);newGame();
 for(let i=0;i<30*CFG.day*1.45;i++){if(i%30===0)auto();step(1/30)}
 let sv=store.get('save');if(sv&&sv.v!==VER){store.set('save',null);sv=null}const b=store.get(bestKey(cfgOn));$('resume').hidden=!sv;
 $('best').textContent=cfgOn?'設定を変えています'+(b?`。この状態の自己ベスト ${b}%`:''):b?`自己ベスト ${b}%`:'人口と通勤・通学は令和2年国勢調査がもとになっています'}
const toggle=()=>{if(!demo&&S.phase==='run')paused=!paused};
$('start').onclick=()=>play();$('resume').onclick=()=>{const s=store.get('save');s?play(s):play()};
$('depart').onclick=()=>{depart();paused=false;tone(523,.2);save()};
$('shop').onclick=e=>{const k=e.target.closest('[data-buy]')?.dataset.buy;if(!k)return;wake();if(k==='undo')refund();else if(buy(k))tone(659,.12);save()};
$('rp').onclick=e=>{const k=e.target.closest('[data-r]')?.dataset.r;if(k==='next'){nextDay();save()}if(k==='again')play();if(k==='title')title()};
$('h-quit').onclick=title;
const mid=f=>zoomAt(C.box.x,C.box.y,f);$('z-in').onclick=()=>mid(1.5);$('z-out').onclick=()=>mid(1/1.5);$('z-all').onclick=()=>{view=view?null:fit(S.st.map(s=>[s.x,s.y]))};
$('pause').onclick=toggle;$('fast').onclick=()=>{speed=speed%3+1};
$('snd').onclick=()=>{sound=!sound;store.set('sound',sound);wake()};
$('menu').onclick=()=>show('help',true);$('h-close').onclick=()=>show('help',false);
$('dots').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;const l=+b.dataset.l;if(!S.ln[l]){arm=arm===l?-1:l;sel=-1}else{arm=-1;sel=sel===l?-1:l}};
$('panel').onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;if(a==='+')addTrain(sel);if(a==='-'){const t=S.tr.filter(t=>t.l===sel).sort((x,y)=>x.p.length-y.p.length)[0];if(t){dropTrain(t);costs()}}if(a==='x')removeLine(sel)};
addEventListener('keydown',e=>{if(demo||e.target.closest?.('button')&&e.key===' ')return;if(e.key===' '){e.preventDefault();toggle()}if('123'.includes(e.key))speed=+e.key;if('+;='.includes(e.key))mid(1.25);if(e.key==='-')mid(.8);if(e.key==='0')view=null;if(e.key==='Escape'){sel=arm=-1;show('help',false)}});
addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>document.hidden&&save());
const mo=new MutationObserver(theme);mo.observe(document.documentElement,{attributes:true});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);
let prev=0,acc=0,botT=0,saveT=0;
function frame(now){const dt=min(.1,(now-prev)/1000);prev=now;
 if(!(paused&&!demo)&&$('help').hidden&&$('data').hidden&&!(demo&&calm)){acc+=dt*(demo?1:speed);while(acc>1/60){step(1/60);acc-=1/60}}
 if(demo&&(botT+=dt)>1){botT=0;if(S.phase==='end')title();else auto()}
 if((saveT+=dt)>5){saveT=0;save()}
 draw();ui();requestAnimationFrame(frame)}
// 難易度の確認: rosen.sim() で自動運転1回ぶんの結果を返す
window.rosen={
 drawMs(){const T=f=>{const t=performance.now();for(let i=0;i<20;i++)f();x.getImageData(0,0,1,1);return +((performance.now()-t)/20).toFixed(1)};town(1);draw();const o={draw:T(draw),ground:T(()=>{BG.id='';ground()})};let m=0,n=0,t0=performance.now();TW.id='';do{const t=performance.now();town();m=max(m,performance.now()-t);n++}while(TW.job);o.town=[+(performance.now()-t0).toFixed(1),n,+m.toFixed(1)];return o},
 layoutMs(){const t=performance.now();for(let i=0;i<10;i++)layout();return (performance.now()-t)/10},
 // 設定の変更を反映して保存する。title: タイトルの背景も作り直す
 applyCfg(){buildModel();cfgOn=cfgChanged();store.set('cfg',CFG)},refresh(){if(demo)title()},start(){play()},
 sim(x=true,b=.6){rosenX=x;botLines=b;const o=[S,demo];demo=true;newGame();let i=0;for(;i<30*CFG.day*8&&S.phase!=='end';i++){if(i%30===0)auto();step(1/30)}const r={week:+weekRate().toFixed(1),days:S.log.map(l=>Math.round(rate(l))),n:S.log.map(l=>add(l.gen)),miss:S.log.map(l=>[l.quit,l.full,l.left].join('/')),income:S.log.map(l=>l.income),st:S.st.length,tr:S.tr.length,nl:S.nl,xp:add(S.log.map(l=>l.xp))};[S,demo]=o;rosenX=true;botLines=.6;rebuild();return r},get S(){return S},get cam(){return C},get badges(){return SP.badges},zoomAt};
document.querySelectorAll('.kinds').forEach(e=>e.innerHTML=KINDS.map((k,i)=>`<span><svg viewBox="0 0 24 24" aria-hidden="true" style="background:${KIND[i]}"><path fill-rule="evenodd" d="${k.d}"/></svg>${k.n}</span>`).join(''));
theme();title();requestAnimationFrame(frame);
}
