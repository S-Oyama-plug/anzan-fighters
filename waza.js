/* 必殺技とガチャの決まり
 * 下のレア度は、いちばん進化しても、上のレア度の進化前に届かない（POWの行の最大 < 次の行の最小） */
const RN=['ノーマル','レア','スーパーレア'],RATE=[73,25,2];
const POW=[[1.8,1.95,2.1],[2.3,2.45,2.6],[2.8,2.95,3.1]];
/* 次の段階へ進化するのに必要な、同じカードの枚数 */
const NEED=[[2,3],[2,3],[1,1]];
/* といた問題1問でもらえるコイン。初級・中級・上級の順。はしたは切り上げ */
const PAY=[.5,1,2],PAYT=['2問で1まい','1問で1まい','1問で2まい'];
/** ランクの倍率：ランク1で1倍、ランク40で2.5倍（上限）。まっすぐふえる */
const rankX=rk=>1+1.5*(Math.min(40,rk)-1)/39;
/** コンピューターのレベルの倍率：レベル7が1倍。8〜10は勝つと0.1倍ずつふえる（負けたら1倍）。6から下は0.05倍ずつへる（勝っても負けても）。
 * 0は「じぶんに合わせる」と、友達と遊ぶとき */
const lvX=(lv,win)=>!lv?1:lv>7?win?1+(lv-7)*.1:1:1-(7-lv)*.05;
/** 使っているキャラの倍率：キャラガチャのノーマル・レア・SR・SSR の順。けいけんちで仲間になるキャラは1倍 */
const CHX=[1,1.05,1.1,1.2],chX=c=>CHX[c.r||0];
/* そのランクになると1回だけもらえるコイン */
const RKC=[20,25,30,35,40].map(rk=>({rk,xp:40*(rk-1)**2,coin:100}));
const coinX=(rk,lv,win,c={})=>Math.round(rankX(rk)*lvX(lv,win)*chX(c)*100)/100;
/** もらえるコイン。n：といた問題、k：モード */
const coinsOf=(n,k,x)=>Math.ceil(Math.round(n*PAY[k]*x*100)/100);
const KN={a:'こうげき',h:'かいふく',b:'パワーアップ',d:'よわらせる'},KC={a:'#ff3b30',h:'#1fa55a',b:'#ff8a1f',d:'#7a3fe0'};
const WZ=[
{id:'a0',k:'a',r:0,n:'ファイヤーパンチ',fx:'#ff6a2b'},{id:'a1',k:'a',r:1,n:'サンダーキック',fx:'#ffe14a'},{id:'a2',k:'a',r:2,n:'メテオクラッシュ',fx:'rainbow'},
{id:'h0',k:'h',r:0,n:'ひとやすみ',fx:'#7be08a'},{id:'h1',k:'h',r:1,n:'いやしのかぜ',fx:'#4fe0c0'},{id:'h2',k:'h',r:2,n:'ふしちょうのなみだ',fx:'rainbow'},
{id:'b0',k:'b',r:0,n:'きあいだめ',fx:'#ffb21f'},{id:'b1',k:'b',r:1,n:'もえるこころ',fx:'#ff5d3f'},{id:'b2',k:'b',r:2,n:'おうごんオーラ',fx:'rainbow'},
{id:'d0',k:'d',r:0,n:'どろだんご',fx:'#a9743f'},{id:'d1',k:'d',r:1,n:'スライムネット',fx:'#9a6bff'},{id:'d2',k:'d',r:2,n:'ブラックホール',fx:'rainbow'}];
const powOf=(w,s)=>POW[w.r][s-1];
/** 友達との対戦では、必殺技の差を3割に縮める（順番は変わらない）。持っているカードだけで勝負が決まらないようにするため */
const vsPow=p=>POW[0][0]+(p-POW[0][0])*.3;
const x1=v=>String(Math.round(v*100)/100);
/** 効果の説明。数は実際の計算と同じ */
const wzText=(w,s)=>{const p=powOf(w,s);return w.k==='a'?`ふつうのこうげきの ${x1(p)}倍`:w.k==='h'?`ふつうのこうげき ${x1(p)}回分の体力をかいふく。あまった分は こうげきになる`:w.k==='b'?`5問の間、こうげきが ${x1(1+p*.22)}倍`:`5問の間、こうげきが ${x1(1+p*.14)}倍。相手のこうげきも半分になる（${x1(p*.6)}回分まで）`};
const ICO={a:'M13 2 4 14h6l-1 8 9-12h-6z',h:'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z',b:'M12 2 3 12h5v9h8v-9h5z',d:'M12 22 3 12h5V3h8v9h5z'};
const wzIcon=w=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[w.k]}" fill="#fff" stroke="#17131f" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const wzCard=(w,s,extra='')=>`<span class="wz r${w.r}" style="--c:${KC[w.k]}">${wzIcon(w)}<b>${w.n}${s>1?'＋'.repeat(s-1):''}</b><small>${RN[w.r]}・${KN[w.k]}</small>${extra}</span>`;

/* キャラガチャの出現率（ノーマル・レア・SR・SSR） */
const CRATE=[72.5,25,2,.5];
/* 錬成：余ったキャラ n 体で、p％の確率で1つ上のレア度のキャラが1体出る。0ノーマル→レア　1レア→SR　2SR→SSR */
const ALC=[{n:10,p:40},{n:8,p:20},{n:5,p:15}];
/** 出現率のとおりにレア度を決めて1つ引く。同じレア度の中では、どれも同じ確率 */
function drawOne(list,rate=RATE){let x=Math.random()*100,r=rate.length-1;while(r>0&&(x-=rate[r])>=0)r--;const l=list.filter(c=>c.r===r);return l[Math.floor(Math.random()*l.length)]}
/** 手に入れる。重複は合成され、枚数がそろうと進化する。own：{id:{s:段階,c:たまっている枚数}} */
function gain(own,c){const o=own[c.id];if(!o){own[c.id]={s:1,c:0};return{c,s:1,kind:'new'}}
 if(o.s>=3)return{c,s:3,kind:'max'};
 o.c++;const need=NEED[c.r][o.s-1];if(o.c>=need){o.s++;o.c=0;return{c,s:o.s,kind:'up'}}
 return{c,s:o.s,kind:'dup',left:need-o.c}}
