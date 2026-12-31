{
'use strict';
// 「データセット」画面。ゲームが使っている値をそのまま表示する
const $=i=>document.getElementById(i),f=v=>Math.round(v).toLocaleString('ja-JP'),pc=(a,b)=>b?(a/b*100).toFixed(1)+'%':'—';
const sum=a=>a.reduce((x,y)=>x+y,0),man=v=>v>=1e4?(v/1e4).toFixed(1)+'万':f(v);
const zone=[...STATS.wards.map(w=>w+'区'),...STATS.ext],KN=KINDS.map(k=>k.n);
const S={tab:'how',place:PLACES.findIndex(q=>q.n==='三軒茶屋'),sort:4,desc:true,ward:0,q:'',zone:11,kind:'all'};
const bars=(L,cls='')=>{const m=Math.max(1,...L.map(x=>x[1]));return `<div class="bars ${cls}">${L.map(([n,v,t])=>`<span>${n}</span><i><b style="width:${v/m*100}%"></b></i><em>${t??man(v)}</em>`).join('')}</div>`};
const table=(h,r,c='')=>`<div class="scroll"><table class="${c}"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map(y=>`<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const top=(a,n)=>a.map((v,i)=>[i,v]).sort((x,y)=>y[1]-x[1]).slice(0,n).filter(x=>x[1]>=1);
const real='<mark>統計</mark>',guess='<mark class="g">仮定</mark>';
const T='https://www.toukei.metro.tokyo.lg.jp/tyukanj/2020/tj-20index.htm';

const views={
how(){const tot=sum(STATS.work.flat())+sum(STATS.school.flat());return `<h3>乗客が生まれるまで</h3><ol class="steps">
<li>${real}<div><b>町丁・字ごとの夜と昼の人口を読む</b>${f(CHOME.length)}か所。夜は${f(sum(CHOME.map(c=>c.N)))}人、昼は${f(sum(CHOME.map(c=>c.D)))}人。</div></li>
<li>${guess}<div><b>いちばん近い街に集める</b>23区内の${PLACES.filter(q=>!q.out).length}の街を駅の候補にし、町丁を直線距離で割りあてる。</div></li>
<li>${real}<div><b>区から区への通勤・通学を読む</b>${f(tot)}人分。23区の外との出入りも含む。通学は15歳以上、在宅の就業者は含まない。</div></li>
<li>${guess}<div><b>区の移動を街どうしの移動に分ける</b>住む側は夜の人口、通う側は外から来る昼の人口に比例させる。通学者の${Math.round(CFG.student*100)}%は区内の学生街へ向かう。</div></li>
<li>${guess}<div><b>時間帯に合わせて乗客を出す</b>平日の朝は住む街から通う街へ、夕方はその逆。帰りの${Math.round(CFG.detour*100)}%は繁華街へ寄る。日中と休日の行き先には統計がなく、街の性格から決めている。</div></li>
<li>${guess}<div><b>ゲームとして遊べる量にする</b>街ごとの差は人数の${CFG.damp}乗に縮め、同じ性格の街どうしの移動は乗客にしない。輸送率は、駅に来た乗客のうち終電までに着いた人の割合。</div></li>
<li>${guess}<div><b>大きな駅から開業する</b>国立は月曜、羽田空港と成田空港は火曜に開業する。ほかは、新宿・池袋・東京の3駅で始め、地図に入る駅のうち利用者の多い上位3駅から1つずつ選ぶ。月曜には住宅街の駅が必ず1つ入る。利用者数は各社の公表値で、確認できなかった駅はあとに回す。</div></li>
<li>${guess}<div><b>路線の数の上限を決める</b>在来線は${LINE_MAX}本まで。23区内を走る実際の路線を、案内で使われる名前で数えた。公式の集計ではなく、数え方で前後する。新幹線と上野東京ラインは除く。<br>${Object.entries(REAL_LINES).map(([k,v])=>`${k} ${v.split(' ').length}（${v.split(' ').join('、')}）`).join('、')}</div></li></ol>
<h3>出典</h3><ul><li><a href="${T}">令和2年国勢調査による東京都の昼間人口</a>（東京都）第1表、第7表の2・3・4、第11表。第11表の昼間人口は東京都による推計値。</li><li><a href="https://geolonia.github.io/japanese-addresses/">Geolonia 住所データ</a>の町丁目の緯度経度。座標がない${CHOME.filter(c=>c.x).length}か所は近隣の位置で代用。</li><li>駅の利用者数（1日平均）：<a href="https://www.jreast.co.jp/company/data/passenger/index.html">JR東日本</a>（2024年度、乗車人員を2倍）、<a href="https://www.tokyometro.jp/corporate/enterprise/passenger_rail/transportation/passengers/index.html">東京メトロ</a>、<a href="https://www.kotsu.metro.tokyo.jp/subway/kanren/passengers.html">都営地下鉄</a>、<a href="https://www.tokyu.co.jp/railway/company/business/passengers/2025/">東急</a>、<a href="https://www.odakyu.jp/company/railroad/users/">小田急</a>、<a href="https://www.tobu.co.jp/corporation/rail/station_info/">東武</a>（2025年度）。西武、京成、京急の一部は公表値をもとにした報道などで確認。乗り換えと直通の客を含み、入っていない会社もあるので、駅の実際の利用者数とは一致しません。</li><li>国立：人口は<a href="https://www.toukei.metro.tokyo.lg.jp/tyukanj/2020/tj-20index.htm">東京都「令和2年国勢調査による東京都の昼間人口」</a>の国立市の値。</li><li>成田空港：昼の人口は<a href="https://www.travelvoice.jp/20230817-154053">空港で働く人の数</a>（2023年）で代用し、旅客は含みません。駅の利用者数は<a href="https://www.jreast.co.jp/company/data/passenger/2024_03.html">JR東日本</a>と<a href="https://tetsudo-ch.com/13016901.html">京成</a>（2024年度、空港第2ビル駅を含む）。千葉から通う人のうち成田空港を使う割合は仮定です。</li></ul><p>街の名前、性格、位置は、このゲームのために決めたものです。</p>`},
place(){const q=PLACES[S.place],i=S.place,H=['街','区','性格','夜の人口','昼の人口','昼夜間比率','朝に出る人','朝に来る人','町丁の数','駅の利用者数'];
 const R=PLACES.map((q,i)=>[i,q.n,q.w,KN[q.k],q.N,q.D,q.N?q.D/q.N:0,q.go,q.come,q.towns,q.r]).sort((a,b)=>{const x=a[S.sort],y=b[S.sort];return (typeof x==='string'?x.localeCompare(y,'ja'):x-y)*(S.desc?-1:1)});
 return `<h3>${q.n}の朝と夕方</h3><p>${q.w}${q.out?'':'区'}・${KN[q.k]}。下の表の街を押すと切り替わります。新宿や品川などのターミナルは、23区の外から乗り継ぐ人を含みます。</p><div class="two"><div><h4>朝、ここから通う先</h4>${bars(top([...FLOW[i]].map((v,j)=>j===i?0:v),6).map(([j,v])=>[PLACES[j].n,v]))}</div><div><h4>朝、ここへ来る人の出発地</h4>${bars(top(FLOW.map((r,j)=>j===i?0:r[i]),6).map(([j,v])=>[PLACES[j].n,v]))}</div>
 <div><h4>ゲームでの朝の行き先</h4>${bars(q.am.map((v,k)=>[KN[k],v,pc(v,sum(q.am))]).filter(x=>x[1]))}</div><div><h4>ゲームでの夕方の行き先</h4>${bars(q.pm.map((v,k)=>[KN[k],v,pc(v,sum(q.pm))]).filter(x=>x[1]))}</div></div>
 <h3>${PLACES.length}の街</h3><p>見出しを押すと並べ替えられます。</p><div class="scroll"><table class="pl"><thead><tr>${H.map((h,j)=>`<th aria-sort="${S.sort===j+1?S.desc?'descending':'ascending':'none'}"><button data-sort="${j+1}">${h}${S.sort===j+1?S.desc?' ↓':' ↑':''}</button></th>`).join('')}</tr></thead><tbody>${R.map(r=>`<tr class="${r[0]===i?'on':''}"><td><button data-place="${r[0]}">${r[1]}</button></td><td>${r[2]}</td><td>${r[3]}</td><td>${f(r[4])}</td><td>${f(r[5])}</td><td>${r[6]?f(r[6]*100)+'%':'—'}</td><td>${f(r[7])}</td><td>${f(r[8])}</td><td>${r[9]}</td><td>${r[10]?f(r[10]):'—'}</td></tr>`).join('')}</tbody></table></div>`},
town(){return `<h3>町丁・字ごとの人口</h3><div class="ctl"><label>区 <select id="d-ward">${STATS.wards.map((w,i)=>`<option value="${i}" ${i===S.ward?'selected':''}>${w}区</option>`).join('')}</select></label><label>町名で探す <input id="d-q" type="search" placeholder="例：西新宿"></label></div><div id="d-town"></div>`},
flow(){const M=STATS.work.map((r,a)=>r.map((v,b)=>S.kind==='work'?v:S.kind==='school'?STATS.school[a][b]:v+STATS.school[a][b])),z=S.zone,mx=Math.max(...M.flatMap((r,a)=>r.filter((_,b)=>a!==b)));
 return `<h3>どこに住み、どこへ通うか</h3><div class="ctl"><label>地域 <select id="d-zone">${zone.map((w,i)=>`<option value="${i}" ${i===z?'selected':''}>${w}</option>`).join('')}</select></label><label>種類 <select id="d-kind">${[['all','通勤と通学'],['work','通勤'],['school','通学']].map(([v,n])=>`<option value="${v}" ${v===S.kind?'selected':''}>${n}</option>`).join('')}</select></label></div>
 <div class="two"><div><h4>${zone[z]}に住む人の通う先 ${man(sum(M[z]))}人</h4>${bars(top(M[z],10).map(([j,v])=>[zone[j],v]))}</div><div><h4>${zone[z]}へ通う人の住む所 ${man(sum(M.map(r=>r[z])))}人</h4>${bars(top(M.map(r=>r[z]),10).map(([j,v])=>[zone[j],v]))}</div></div>
 <h3>移動の全体表</h3><p>縦が住む所、横が通う先、単位は人。色が濃いほど多い組み合わせです。23区の外どうしの移動は含みません。</p><div class="scroll"><table class="od"><thead><tr><th></th>${zone.map(w=>`<th>${w}</th>`).join('')}</tr></thead><tbody>${M.map((r,a)=>`<tr><th>${zone[a]}</th>${r.map((v,b)=>a>22&&b>22?'<td>—</td>':`<td style="--v:${Math.min(75,Math.round((v/mx)**.5*75))}%">${f(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`},
rule(){const hm=h=>h%1?floor(h)+'時半':h%24+'時',band=(P,k)=>P.map(([to,t],i)=>range(`${k}.${i}`,`${hm(i?P[i-1][0]:5)}〜${hm(to)}　${TRIPS[t].n}`)).join('');
 return `<p>ここの数値はすべてゲーム用の仮定です。変えるとすぐに反映され、このブラウザに保存されます。遊んでいる途中でも変えられます。</p>
 <div class="act"><button class="go" id="d-play">この設定で新しく始める</button><button id="d-reset">すべて初期値に戻す</button><span id="d-state" role="status"></span></div>
 <h3>難しさ</h3><div class="two set">${['gap','grow','patience','day','base','fare','xfare','damp'].map(k=>range(k,LABEL[k])).join('')}</div>
 <h3>通学と寄り道</h3><div class="two set">${['student','detour'].map(k=>range(k,LABEL[k])).join('')}</div>
 <div class="two"><div><h3>平日の人出</h3><div class="set">${band(WEEKDAY,'weekday')}</div></div><div><h3>休日の人出</h3><div class="set">${band(HOLIDAY,'holiday')}</div></div></div>
 <h3>行き先の強さ</h3><p>大きいほど、その性格の街へ向かう人が増えます（0〜3）。平日の朝と夕方の行き先は統計から計算するので、ここにはありません。</p>${table(['移動',...KN],['mid','go','stroll','back'].map(k=>[(k==='mid'?'平日の':'休日の')+TRIPS[k].n,...KN.map((n,i)=>`<input type="number" inputmode="decimal" min="0" max="3" step="0.05" data-cfg="${k}.${i}" id="c-${k}-${i}" value="${CFG[k][i]}" aria-label="${TRIPS[k].n}の${n}">`)]),'num')}
 <h3>23区の外から来る人が使う駅</h3><p>比重を動かすと、合計が100%になるように割りふります。</p><div class="two">${CFG.gates.map((g,i)=>`<div><h4>${STATS.ext[i]}</h4><div class="set">${Object.keys(g).map(n=>range(`gates.${i}.${n}`,n)).join('')}</div></div>`).join('')}</div>`}};
// ---- 設定の操作 ----
const {floor}=Math,LABEL={gap:'1駅あたりの乗客の間隔',grow:'1日ごとの乗客の増え方',patience:'乗客が待ってくれる時間',day:'1日の長さ',base:'毎日もらえる予算',fare:'1人運ぶごとの運賃',xfare:'特急に1人乗るごとの料金',damp:'街の人数差の効き方（1で実際の差のまま）',student:'通学者が学生街へ向かう割合',detour:'帰りに繁華街へ寄る割合'};
const at=p=>p.split('.').reduce((o,k)=>o[k],CFG),base=p=>p.split('.').reduce((o,k)=>o[k],CFG0);
const put=(p,v)=>{const k=p.split('.'),l=k.pop();k.reduce((o,x)=>o[x],CFG)[l]=v};
function show(p){const v=at(p),k=p.split('.');if(k[0]==='gates'){const t=sum(Object.values(CFG.gates[k[1]]));return (t?Math.round(v/t*100):0)+'%'}
 return ['grow','student','detour'].includes(k[0])?Math.round(v*100)+'%':['gap','patience','day'].includes(k[0])?v+'秒':k[0]==='base'?v+'億円':k[0]==='fare'||k[0]==='xfare'?v.toFixed(2)+'億円':k[0]==='damp'?v.toFixed(2):v.toFixed(1)+'倍'}
function range(p,label){const k=p.split('.')[0],[a,b]=RANGE[k],st={gap:1,patience:5,day:10,base:1,fare:.01,xfare:.01,gates:1,weekday:.1,holiday:.1,grow:.01}[k]||.05;
 return `<label class="rg"><span>${label}</span><output>${show(p)}</output><input type="range" id="c-${p.replace(/\./g,'-')}" data-cfg="${p}" min="${a}" max="${b}" step="${st}" value="${at(p)}" aria-valuetext="${show(p)}"></label>`}
function marks(){document.querySelectorAll('#d-body [data-cfg]').forEach(e=>{const p=e.dataset.cfg;(e.closest('.rg')||e).classList.toggle('ch',at(p)!==base(p));
  if(e.type==='range'){e.closest('.rg').querySelector('output').textContent=show(p);e.setAttribute('aria-valuetext',show(p))}});
 const c=cfgChanged();$('d-reset').disabled=!c;$('d-state').textContent=c?'初期値から変えています。自己ベストは別に記録します。':'初期値のままです。'}
let dirty=false,timer=0;
const apply=()=>{clearTimeout(timer);timer=0;rosen.applyCfg()};
function edit(e){const p=e.target.dataset.cfg;if(!p)return;const [a,b]=RANGE[p.split('.')[0]],v=e.target.valueAsNumber;
 if(isFinite(v)){put(p,Math.min(b,Math.max(a,v)));dirty=true;clearTimeout(timer);timer=setTimeout(apply,150);marks()}
 if(e.type==='change'&&e.target.type==='number')e.target.value=at(p)}
function towns(){const q=S.q.trim().replace(/[0-9]/g,c=>'０１２３４５６７８９'[c]),L=CHOME.filter(c=>q?c.n.includes(q):c.w===S.ward),X=L.slice(0,300);
 $('d-town').innerHTML=`<p>${q?'23区全体から':STATS.wards[S.ward]+'区'} ${f(L.length)}か所。夜 ${f(sum(L.map(c=>c.N)))}人、昼 ${f(sum(L.map(c=>c.D)))}人。${L.length>300?'先頭の300か所を表示しています。':''}</p>`+(L.length?table(['町丁・字','夜の人口','昼の人口','昼夜間比率','面積 km²','集める街'],X.map(c=>[(q?STATS.wards[c.w]+'区 ':'')+c.n,f(c.N),f(c.D),pc(c.D,c.N),c.a||'—',PLACES[c.p].n])):'<p>見つかりませんでした。町名の一部で試してください。</p>')}
function render(keep){if(timer)apply();const b=$('d-body'),y=b.scrollTop,x=b.querySelector('.pl')?.parentElement.scrollLeft;b.innerHTML=`<div class="wrap">${views[S.tab]()}</div>`;b.scrollTop=keep?y:0;if(keep&&x)b.querySelector('.pl').parentElement.scrollLeft=x;
 if(S.tab==='rule')marks();
 if(S.tab==='town'){$('d-q').value=S.q;towns()}
 document.querySelectorAll('#d-tabs button').forEach(t=>t.setAttribute('aria-pressed',t.dataset.tab===S.tab))}
let from=null;
const open=e=>{from=e.currentTarget;$('data').hidden=false;render();$('d-close').focus()},close=()=>{if(timer)apply();$('data').hidden=true;$('d-body').innerHTML='';if(dirty){dirty=false;rosen.refresh()}from?.focus()};
$('dataset').onclick=open;$('h-data').onclick=open;$('d-close').onclick=close;
$('d-tabs').onclick=e=>{const t=e.target.closest('[data-tab]');if(t){S.tab=t.dataset.tab;render()}};
$('d-body').onclick=e=>{const s=e.target.closest('[data-sort]'),p=e.target.closest('[data-place]');
 if(s){const n=+s.dataset.sort;S.desc=S.sort===n?!S.desc:n>3;S.sort=n;render(true)}
 if(e.target.id==='d-reset'){CFG=cleanCfg();dirty=true;apply();render(true)}
 if(e.target.id==='d-play'){dirty=false;close();rosen.start()}
 if(p){S.place=+p.dataset.place;render()}};
$('d-body').onchange=e=>{edit(e);const v=e.target.value;if(e.target.id==='d-ward'){S.ward=+v;S.q=$('d-q').value='';towns()}if(e.target.id==='d-zone'){S.zone=+v;render(true)}if(e.target.id==='d-kind'){S.kind=v;render(true)}};
$('d-body').oninput=e=>{edit(e);if(e.target.id==='d-q'){S.q=e.target.value;towns()}};
addEventListener('keydown',e=>{if($('data').hidden)return;if(e.key==='Escape')close();e.stopImmediatePropagation()},true);
}
