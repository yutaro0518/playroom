"""公開統計から stats.js を作る。 使い方: python3 tools/build_data.py 作業フォルダ
作業フォルダに無いファイルは公開元から取得する。"""
import csv,json,os,subprocess,sys,urllib.parse,statistics as st
D=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','stats.js')
def get(url,name):
    p=os.path.join(D,name)
    if not os.path.exists(p):subprocess.run(['curl','-sSfL','-m','60',url,'-o',p],check=True)
    return p
T='https://www.toukei.metro.tokyo.lg.jp/tyukanj/2020/'
rows=lambda f:list(csv.reader(open(get(T+f,f),encoding='utf-8-sig')))
num=lambda s:int(s) if s.isdigit() else 0
wards='千代田 中央 港 新宿 文京 台東 墨田 江東 品川 目黒 大田 世田谷 渋谷 中野 杉並 豊島 北 荒川 板橋 練馬 足立 葛飾 江戸川'.split()
ext=['多摩・島しょ','埼玉','千葉','神奈川','その他']
parts=[['市部','郡部','島部'],['埼玉県'],['千葉県'],['神奈川県'],['茨城県','栃木県','群馬県','OTHER']]
def od(f):
    R=rows(f);col={h.replace('（人）','').split('／')[-1]:i for i,h in enumerate(R[0]) if i>2 and not h.startswith('常住地が他道府県／総数') and '関東地方／総数' not in h}
    row={r[2].split('／')[-1]:r for r in R[1:] if len(r)>5 and r[2]}
    g=[[w+'区'] for w in wards]+parts;C=lambda n:col['他の道府県' if n=='OTHER' else n];W=lambda n:row['関東地方以外の道府県' if n=='OTHER' else n]
    m=[[0 if a>22 and b>22 else sum(num(W(q)[C(p)]) for p in g[a] for q in g[b]) for b in range(28)] for a in range(28)]
    # 検算: 各区に住む人の合計が、23区+都内その他+他道府県に一致するか
    for b,w in enumerate(wards):
        r=row[w+'区'];assert sum(m[a][b] for a in range(28))==num(r[4])+num(r[71]),(f,w)
    return m,[num(row[w+'区'][3]) for w in wards]
work,workin=od('tj20zv0702.csv');school,_=od('tj20zv0704.csv');_a,schoolin=od('tj20zv0703.csv')
K='〇一二三四五六七八九'
def kan(n):return K[n] if n<10 else ('' if n<20 else K[n//10])+'十'+(K[n%10] if n%10 else '')
def norm(s):
    import re
    s=re.sub(r'([０-９0-9]+)丁目',lambda m:kan(int(m[1]))+'丁目',s)
    return s.replace('ヶ','ケ').replace('ヵ','ケ').replace('が丘','ケ丘').replace('ガ','ケ').replace('之','ノ').replace('の','ノ').replace('涛','濤').replace('鴬','鶯').replace(' ','')
R=[r for r in rows('tj20zv1100.csv')[1:] if len(r)>15 and '101'<=r[2]<='123'];blocks=[];miss=[]
tot={r[2]:[num(r[19]),num(r[16])] for r in R if r[10]=='30'}
for i,w in enumerate(wards):
    G=json.load(open(get('https://geolonia.github.io/japanese-addresses/api/ja/'+urllib.parse.quote('東京都/'+w+'区')+'.json','geo_'+w+'.json')))
    g={norm(x['town']):(x['lat'],x['lng']) for x in G if x['lat']};L=[]
    for r in R:
        if int(r[2])!=101+i or r[10] not in('41','50') or not(num(r[16]) or num(r[19])):continue
        n=norm(r[15]);p=g.get(n);ok=1
        if not p:
            s=[v for k,v in g.items() if k.startswith(norm(r[13]))] or None;ok=0
            miss.append((w,r[15],num(r[19]),num(r[16]),bool(s)))
            p=[st.mean(q[j] for q in (s or g.values())) for j in(0,1)]
        L.append(f"{r[15]},{num(r[19])},{num(r[16])},{r[17]},{p[0]:.4f},{p[1]:.4f}"+('' if ok else ',~'))
    blocks.append('\n'.join(L))
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open(OUT,'w').write("'use strict';\n// tools/build_data.py が公開統計から生成。手で書き換えない。\n// 行=住んでいる所、列=通う先。0〜22が区、23〜27が23区の外\nconst STATS={\nwards:"+js(wards)+",\next:"+js(ext)+",\ntotal:"+js([tot[str(101+i)] for i in range(23)])+", // [常住人口, 昼間人口]\nworkIn:"+js(workin)+",\nschoolIn:"+js(schoolin)+",\nwork:[\n"+',\n'.join(map(js,work))+"],\nschool:[\n"+',\n'.join(map(js,school))+"],\n// 町丁・字,常住人口,昼間人口,面積km2,緯度,経度(~は近隣の座標で代用)\nchome:[\n"+',\n'.join('`'+b+'`' for b in blocks)+"]};\n")
print('町丁',sum(b.count('\n')+1 for b in blocks),'座標なし',len(miss),'その人口',sum(m[2] for m in miss),sum(m[3] for m in miss));print(miss[:60]);print(os.path.getsize(OUT))
