/* あんざんファイターズ　画面と対戦 */
const $=i=>document.getElementById(i);
const store={get(k,d){try{const v=localStorage.getItem('af-'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('af-'+k,JSON.stringify(v))}catch{}}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mmss=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const today=()=>{const d=new Date();return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

/* ===== 保存しているもの ===== */
const S=Object.assign({k:0,lv:0,mode:'pad',ch:0,snd:true,play:'s',tl:180,bl:2},store.get('set',{}));
if(!S.v2){S.v2=1;S.lv=0}
if(!LN[S.k])S.k=0;if(!LN[S.rq])S.rq=S.k;for(const k of['g','md','am'])delete S[k];if(!['s','v','c'].includes(S.play))S.play='s';
let XP=store.get('xp',0),COIN=store.get('coin',30);
const WO=store.get('wz',{a0:{s:1,c:0},h0:{s:1,c:0}}),CO=store.get('cos',{}),HO=store.get('chr',{});
let EQ=store.get('eq',['a0','h0']),WEAR=store.get('wear',{});
const save=()=>{store.set('set',S);store.set('xp',XP);store.set('coin',COIN);store.set('wz',WO);store.set('cos',CO);store.set('chr',HO);store.set('eq',EQ);store.set('wear',WEAR)};
const wz=id=>WZ.find(w=>w.id===id),wear=()=>Object.values(WEAR).filter(id=>CO[id]).map(id=>({id,s:CO[id].s}));
const unlocked=i=>CH[i].id?HO[CH[i].id]>0:XP>=CH[i].xp,rankOf=x=>Math.floor(Math.sqrt(x/40))+1,
 REW=[...CH.filter(c=>!c.id),...COS.filter(c=>c.rk),...RKC].sort((a,b)=>a.xp-b.xp),nextUnlock=()=>REW.find(c=>c.xp>XP);
/** つぎのごほうびの名前と、そろったときの言葉 */
const nxText=nx=>nx?`${nx.rk?`ランク${nx.rk}のごほうびまで`:'つぎのなかままで'} あと${nx.xp-XP}`:'ごほうびが ぜんぶ そろいました';
/** ランクのごほうび（コスチュームとコイン）をわたす。S.rw：コインをもう受け取ったランク */
const grant=()=>{for(const c of COS)if(c.rk&&XP>=c.xp&&!CO[c.id])CO[c.id]={s:1,c:0};if(!Array.isArray(S.rw))S.rw=[];for(const r of RKC)if(XP>=r.xp&&!S.rw.includes(r.rk)){S.rw.push(r.rk);COIN+=r.coin}};
const xpPct=()=>{const nx=nextUnlock(),p=[...REW].reverse().find(c=>c.xp<=XP).xp;return nx?100*(XP-p)/(nx.xp-p):100};
/* CFG：初級・中級・上級の単元。先生用の画面で決めたもの（前に読みこんだ分を端末に残しておく）。なければ最初の設定 */
let CFG=store.get('cfg',null);if(!okCfg(CFG))CFG=DEF;
/* QS：友達との部屋で決めたレベル。ないときは、自分がホームで選んだレベル */
let QS=null;const cur=()=>QS??S.k,units=()=>readUnits(CFG[cur()]),active=()=>units().map(x=>x.u),selKey=()=>'L'+S.k,setName=()=>LN[cur()];
/** 出す量に合わせて、くじを引く */
function pickW(l){let r=Math.random()*l.reduce((a,x)=>a+WT[x.w],0);for(const x of l)if((r-=WT[x.w])<0)return x.u;return l[l.length-1].u}

/* ===== その子に合わせる =====
 * SK：単元ごとの段階（0〜3）。1回で解けた問題が2問続くと上がり、ヒントやまちがいがあると下がる
 * pace：その子のふだんの速さ（難しさ1あたりの秒）。CPUの速さと、友達と遊ぶときのこうげきの強さに使う */
const SK=store.get('sk',{}),skOf=id=>SK[id]||(SK[id]={s:1,c:0,h:[]});
const rateOf=id=>{const h=skOf(id).h;return(h.reduce((a,x)=>a+x,0)+1.5)/(h.length+2)};
let PACES=store.get('pace',[]);
const pace=()=>{if(PACES.length<3)return 6;const a=[...PACES].sort((x,y)=>x-y);return a[a.length>>1]};
/** 友達と遊ぶときは平均を使う。まちがえて長くかかった分も入るので、だれでも1分あたりのこうげきがそろう */
const avgPace=()=>PACES.length<3?7:PACES.reduce((a,x)=>a+x,0)/PACES.length;
function hardness(u,q){const n=nums(q),[a,b]=n;let h=n.reduce((s,x)=>s+x,0);
 if(u.id==='b2'||u.id==='b3')h+=(q.q.includes('＋')?a%10+b%10>=10:a%10<b%10)?200:0;
 if(u.id==='c4')h=(a%10)*b+(a%10*b>=10?50:0);
 if(u.id==='b4'||u.id==='c1'){const x=u.id==='b4'?a:b,y=u.id==='b4'?b:a/b;h=x+y+([2,5].includes(x)?-6:0)}
 return h}
function makeQ(u){const l=[];for(let i=0;i<9;i++){const q=u.f();q.h=hardness(u,q);l.push(q)}l.sort((a,b)=>a.h-b.h);const[x,y]=[[0,2],[1,4],[0,8],[4,8]][skOf(u.id).s];return l[R(x,y)]}
/** まちがいのすぐあとは、その子が得意な単元から出す */
function pickUnit(){const l=units();if(l.length<2||!G.soft)return pickW(l);G.soft=0;return pickW([...l].sort((x,y)=>rateOf(y.u.id)-rateOf(x.u.id)).slice(0,Math.ceil(l.length/3)))}
function learned(u,clean,t){const k=skOf(u.id);k.h=[...k.h,clean?1:0].slice(-10);if(clean){if(++k.c>=2&&k.s<3){k.s++;k.c=0;G.up.set(u.id,(G.up.get(u.id)||0)+1)}}else{k.c=0;if(k.s>0){k.s--;G.up.set(u.id,(G.up.get(u.id)||0)-1)}}
 store.set('sk',SK);if(t<90){PACES=[...PACES,Math.round(t/u.d*10)/10].slice(-11);store.set('pace',PACES)}}

/* ===== プレイ時間 =====
 * 問題が出ている間だけ数える。IDLE秒の間なにも操作しなければ、次に操作するまで止める。PT：{日付:秒} */
const IDLE=30;let PT=store.get('pt',{}),ptAct=0,ptSave=0,PTS=store.get('pts',{}),PTQ=store.get('ptq',[]);
const dkey=d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
/** 今週の月曜から日曜まで */
const week=()=>{const n=new Date(),w=(n.getDay()+6)%7;return Array.from({length:7},(_,i)=>new Date(n.getFullYear(),n.getMonth(),n.getDate()-w+i))};
const ptDay=d=>PT[dkey(d)]||0,ptWeek=()=>week().reduce((a,d)=>a+ptDay(d),0);
const ptText=s=>{const m=Math.floor(s/60);return m>=60?`${Math.floor(m/60)}時間${m%60?m%60+'分':''}`:s>0&&!m?'1分未満':m+'分'};
for(const t of['pointerdown','keydown'])addEventListener(t,()=>{ptAct=performance.now()},true);
function ptTick(dt){if(document.hidden||dt>.5||performance.now()-ptAct>IDLE*1000)return;const k=today();PT[k]=(PT[k]||0)+dt;if((ptSave+=dt)>5)ptKeep()}
function ptKeep(){ptSave=0;const old=Object.keys(PT).sort((a,b)=>new Date(a.replace(/-/g,'/'))-new Date(b.replace(/-/g,'/')));for(const k of old.slice(0,-60)){delete PT[k];delete PTS[k]}store.set('pt',PT)}
/* 先生に送る分。PTS：{日付:もう送る分に入れた秒}、PTQ：まだ届いていない分（IDつきなので、送り直しても、ほかの端末にうつしても、二重に数えられない） */
const ptLeft=()=>Object.keys(PT).reduce((a,d)=>a+Math.max(0,PT[d]-(PTS[d]||0)),0)+PTQ.reduce((a,x)=>a+x.s,0);
function ptCut(){for(const d in PT){const s=Math.floor(PT[d]-(PTS[d]||0));if(s>0){PTQ.push({i:rid(),d,s:Math.min(s,86400)});PTS[d]=(PTS[d]||0)+s}}ptKeep();store.set('pts',PTS);store.set('ptq',PTQ)}

/* ===== 音 ===== */
let ac;function tone(f,d=.12,type='square',to=f,v=.06,at=0){if(!S.snd)return;try{ac=ac||new(window.AudioContext||webkitAudioContext)();if(ac.state==='suspended')ac.resume();const t=ac.currentTime+at,o=ac.createOscillator(),gn=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);gn.gain.setValueAtTime(v,t);gn.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(gn).connect(ac.destination);o.start(t);o.stop(t+d)}catch{}}
const SE={hit(){tone(900,.12,'sawtooth',200);tone(120,.3,'triangle',50,.2,.06)},big(){tone(500,.4,'sawtooth',1500,.08);tone(90,.5,'triangle',40,.25,.15)},ng(){tone(220,.22,'square',140)},ouch(){tone(300,.3,'square',80,.07)},count(){tone(660,.1,'triangle')},go(){tone(990,.3,'triangle',1320,.1)},win(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,.18,'triangle',f,.12,i*.14))},lose(){[392,494,587].forEach((f,i)=>tone(f,.25,'triangle',f,.1,i*.2))},key(){tone(700,.03,'square',700,.02)},full(){[784,988].forEach((f,i)=>tone(f,.12,'triangle',f,.09,i*.09))},up(){[784,988,1175,1568].forEach((f,i)=>tone(f,.16,'square',f,.06,i*.1))}};

/* ===== 画面の切りかえ ===== */
const SHEETS=['sset','skill','gacha','alc','zoo','log','opt','cls','qr','room','tea'],PAGES=['home','lob','res'];
function page(id){for(const i of PAGES)$(i).hidden=i!==id;for(const i of SHEETS)$(i).hidden=true;$('stop').hidden=true;if(id==='home'){QS=null;loadCfg();drawHome()}}
function sheet(id){for(const i of SHEETS)$(i).hidden=i!==id;if(!id)drawHome()}
document.addEventListener('click',e=>{if(e.target.closest('[data-x]')){if(location.hash)history.replaceState(null,'',location.pathname+location.search);sheet(null)}});
const seg=(id,v)=>{for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===String(v))};
const onSeg=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b){f(b.dataset.v);save()}});

function drawHome(){save();
 $('rank').textContent='ランク '+rankOf(XP);{const g=String(window.AF_GRADE||'');$('grd').hidden=!/^[1-6]$/.test(g);$('grd').textContent=g+'年生'}const nx=nextUnlock();$('xpt').textContent=`けいけんち ${XP}　${nxText(nx)}`;$('xpb').style.width=xpPct()+'%';
 $('coin').innerHTML=`<i class="coin"></i>${COIN}`;
 [0,1].forEach(i=>{const w=wz(EQ[i]);$('eq'+i).style.cssText='padding:0;border:0;background:none';$('eq'+i).innerHTML=wzCard(w,WO[w.id].s)});
 $('ptm').innerHTML=`<span>プレイ時間</span> <span>今日 ${ptText(ptDay(new Date()))}</span> <span>今週 ${ptText(ptWeek())}</span>`;
 $('who').textContent=CH[S.ch].n;for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.m===S.play);
 $('setb').innerHTML=esc(setName())+`<small>${S.play==='s'?(S.lv?'強さ レベル'+S.lv:'強さは じぶんに合わせる')+'・':''}おして変える</small>`;$('go').textContent=S.play==='s'?'バトル！':'部屋へ';
 const rc=recOn();$('recb').textContent=rc?`${rc.b}番${LOG.length?`（まだ送っていない ${LOG.length}）`:'で入っています'}`:'学級コードで入る'}
$('modes').onclick=e=>{const b=e.target.closest('button');if(b){S.play=b.dataset.m;SE.key();drawHome()}};
$('setb').onclick=()=>{drawSet();sheet('sset')};$('optb').onclick=()=>{drawOpt();sheet('opt')};$('recb').onclick=()=>{drawRec();sheet('cls')};
$('qrb').onclick=()=>sheet('qr');
$('eq0').onclick=()=>{SLOT=0;drawSkill();sheet('skill')};$('eq1').onclick=()=>{SLOT=1;drawSkill();sheet('skill')};
$('g1').onclick=()=>openGacha('w');$('g2').onclick=()=>openGacha('c');$('g3').onclick=()=>openGacha('h');$('zoob').onclick=()=>{drawZoo();sheet('zoo')};$('logb').onclick=()=>{drawLog();sheet('log')};
$('go').onclick=()=>S.play==='s'?startSolo():openRoom();

function drawSet(){$('kk').innerHTML=LN.map((n,i)=>`<button data-v="${i}">${n}</button>`).join('');seg('kk',S.k);seg('mo',S.mode);
 $('unote').innerHTML=`<b>もらえるコイン：${PAYT[S.k]}${rankOf(XP)>1?`（ランク${rankOf(XP)}で ${x1(coinX(rankOf(XP),0,0,CH[S.ch]))}倍）`:''}</b><br>出る問題：`+active().map(u=>`${esc(u.n)}（${html(u.ex)}）`).join('、');
 $('lvbox').hidden=S.play!=='s';$('lv0').setAttribute('aria-pressed',S.lv===0);$('lvs').innerHTML=Array.from({length:10},(_,i)=>`<button data-v="${i+1}" style="flex:1 1 44px;padding:4px">${i+1}</button>`).join('');seg('lvs',S.lv);$('lvn').textContent=S.lv?`${S.lv>7?'勝つと ':''}コインが ${x1(coinX(rankOf(XP),S.lv,1,CH[S.ch]))}倍${rankOf(XP)>1?'（ランクの分もふくむ）':''}`:'コインは レベル7と同じだけ もらえます。レベル8からは、勝つと もっとふえます'}
onSeg('kk',v=>{S.k=+v;drawSet()});onSeg('mo',v=>{S.mode=v;drawSet()});onSeg('lvs',v=>{S.lv=+v;drawSet()});$('lv0').onclick=()=>{S.lv=0;drawSet()};

/* ===== 必殺技・ガチャ・着せかえ ===== */
let SLOT=0;
const progress=(o,r)=>o.s>=3?'いちばん上まで進化':`あと${NEED[r][o.s-1]-o.c}まいで進化`;
function drawSkill(){$('slots').innerHTML=[0,1].map(i=>{const w=wz(EQ[i]);return`<button data-i="${i}" aria-pressed="${SLOT===i}">${wzCard(w,WO[w.id].s)}<span class="nt">${wzText(w,WO[w.id].s)}</span></button>`}).join('');
 $('wlist').innerHTML=[...WZ].sort((a,b)=>b.r-a.r).map(w=>{const o=WO[w.id];return o?`<button data-w="${w.id}" aria-pressed="${EQ.includes(w.id)}">${wzCard(w,o.s)}<small>${wzText(w,o.s)}</small><small>${progress(o,w.r)}</small></button>`:`<button class="no" disabled>${wzCard({...w,n:'？？？'},1)}<small>まだ持っていません</small></button>`}).join('')}
$('slots').onclick=e=>{const b=e.target.closest('button');if(b){SLOT=+b.dataset.i;drawSkill()}};
$('wlist').onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;const id=b.dataset.w,o=EQ.indexOf(id);if(o>=0&&o!==SLOT)EQ[o]=EQ[SLOT];EQ[SLOT]=id;SE.full();SLOT=1-SLOT;save();drawSkill()};

let GK='w';const COST=10,BACK=5;
function openGacha(k){GK=k;$('gm').innerHTML='';$('gsay').textContent='';drawGacha();sheet('gacha')}
function drawGacha(){$('gt').textContent={w:'必殺技ガチャ',c:'コスチュームガチャ',h:'キャラガチャ'}[GK];$('galc').hidden=GK!=='h';$('gc').innerHTML=`<i class="coin"></i>${COIN}まい`;const l=GK==='w'?WZ:GCOS,own=GK==='w'?WO:CO;
 $('gnote').textContent=GK==='h'?`${[3,2,1,0].map(r=>`${CRN[r]} ${CRATE[r]}％`).join('　')}。同じキャラが出たら、2体、3体とたまります。余ったキャラは錬成に使えます。強さは変わりませんが、レア・SR・SSRのキャラで遊ぶと、もらえるコインが1.05倍・1.1倍・1.2倍になります。　集めた数 ${GCH.filter(c=>HO[c.id]).length}／${GCH.length}`:`${RN[2]} ${RATE[2]}％　${RN[1]} ${RATE[1]}％　${RN[0]} ${RATE[0]}％。同じものが出ると合成され、そろうと進化します。いちばん上まで進化したものが出たら、コイン${BACK}まいになります。${GK==='c'?'コスチュームで強さは変わりません。':''}　集めた数 ${l.filter(x=>own[x.id]).length}／${l.length}`;
 $('gp1').disabled=COIN<COST;$('gp10').disabled=COIN<COST*10}
function roll(n){if(COIN<COST*n)return;COIN-=COST*n;if(GK==='h')return rollH(n);const l=GK==='w'?WZ:GCOS,own=GK==='w'?WO:CO,res=[];for(let i=0;i<n;i++){const g=gain(own,drawOne(l));if(g.kind==='max')COIN+=BACK;res.push(g)}save();
 const say=g=>({new:'はじめて！',up:'進化した！',dup:`合成。あと${g.left}まいで進化`,max:`コイン${BACK}まい`})[g.kind],best=Math.max(...res.map(g=>g.c.r));
 $('gm').innerHTML=res.map((g,i)=>`<div class="r${g.c.r}" style="animation-delay:${i*.12}s">${GK==='w'?wzCard(g.c,g.s):`<canvas width="260" height="260"></canvas>${esc(g.c.n)}${'＋'.repeat(g.s-1)}<br><small>${RN[g.c.r]}・${TN[g.c.t]}</small>`}<em>${say(g)}</em></div>`).join('');
 if(GK==='c')[...$('gm').querySelectorAll('canvas')].forEach((c,i)=>thumb(c,CH[S.ch],false,[{id:res[i].c.id,s:res[i].s}]));
 $('gsay').textContent=n===1?`「${res[0].c.n}」が出ました。`:`${res.filter(g=>g.kind==='new').length}しゅるいが はじめて、${res.filter(g=>g.kind==='up').length}回 進化しました。`;best===2?SE.win():best===1||res.some(g=>g.kind==='up')?SE.up():SE.full();drawGacha()}
/** キャラガチャ。HO：{id:持っている数} */
const addH=c=>{HO[c.id]=(HO[c.id]||0)+1;return{c,n:HO[c.id]}},hCard=(g,i,note)=>`<div class="r${g.c.r}" style="animation-delay:${i*.12}s"><canvas width="260" height="260"></canvas>${esc(g.c.n)}<br><small>${CRN[g.c.r]}・${esc(g.c.k)}</small><em>${note||(g.n===1?'はじめて！':g.n+'体目')}</em></div>`;
function rollH(n){const res=Array.from({length:n},()=>addH(drawOne(GCH,CRATE)));save();$('gm').innerHTML=res.map((g,i)=>hCard(g,i)).join('');[...$('gm').querySelectorAll('canvas')].forEach((c,i)=>thumb(c,res[i].c));
 const best=Math.max(...res.map(g=>g.c.r));$('gsay').textContent=n===1?`「${res[0].c.n}」が出ました。`:`${res.filter(g=>g.n===1).length}しゅるいが はじめて出ました。`;best>1?SE.win():best?SE.up():SE.full();drawGacha()}

/* ===== 錬成 =====
 * AR：もとにするレア度、PK：{id:えらんだ数}。どのキャラも1体は手もとに残す（余りだけを使う） */
let AR=0,PK={};
const spare=c=>Math.max(0,(HO[c.id]||0)-1),picked=()=>Object.values(PK).reduce((a,x)=>a+x,0);
function openAlc(){PK={};$('am').innerHTML='';$('asay').textContent='';drawAlc();sheet('alc')}
function drawAlc(){const a=ALC[AR],l=GCH.filter(c=>c.r===AR&&spare(c)),n=picked(),all=l.reduce((s,c)=>s+spare(c),0);
 $('atab').innerHTML=ALC.map((x,i)=>`<button data-v="${i}">${CRN[i]}${x.n}体<br>→ ${CRN[i+1]} ${x.p}％</button>`).join('');seg('atab',AR);
 $('anote').textContent=`余っている${CRN[AR]}のキャラを${a.n}体使うと、${a.p}％の確率で${CRN[AR+1]}のキャラが1体出ます。失敗したときは、使ったキャラのうち1体だけもどります。どのキャラも、最後の1体は使われません。`;
 $('acnt').textContent=`えらんだ数 ${n}／${a.n}体（余り ${all}体）`;$('aauto').disabled=all<a.n||n>=a.n;$('aclr').disabled=!n;$('ago').disabled=n!==a.n;
 $('alist').innerHTML=l.length?l.map(c=>`<button data-h="${c.id}" aria-pressed="${!!PK[c.id]}" ${n>=a.n||(PK[c.id]||0)>=spare(c)?'disabled':''}><canvas width="200" height="200"></canvas>${esc(c.n)}<small>余り ${spare(c)}体${PK[c.id]?`・${PK[c.id]}体えらんだ`:''}</small></button>`).join(''):`<p>余っている${CRN[AR]}のキャラは、まだいません。</p>`;
 [...$('alist').querySelectorAll('canvas')].forEach((c,i)=>thumb(c,l[i]))}
$('atab').onclick=e=>{const b=e.target.closest('button');if(b){AR=+b.dataset.v;PK={};$('am').innerHTML='';$('asay').textContent='';drawAlc()}};
$('alist').onclick=e=>{const b=e.target.closest('[data-h]');if(!b||b.disabled)return;const id=b.dataset.h;PK[id]=(PK[id]||0)+1;SE.key();drawAlc()};
$('aclr').onclick=()=>{PK={};drawAlc()};
/** おまかせ：余りがいちばん多いキャラから1体ずつえらぶ */
$('aauto').onclick=()=>{const l=GCH.filter(c=>c.r===AR),left=c=>spare(c)-(PK[c.id]||0);while(picked()<ALC[AR].n){const c=l.reduce((a,x)=>left(x)>left(a)?x:a);if(left(c)<1)break;PK[c.id]=(PK[c.id]||0)+1}SE.key();drawAlc()};
$('ago').onclick=()=>{const a=ALC[AR],use=Object.keys(PK).flatMap(id=>Array(PK[id]).fill(id));if(use.length!==a.n||Object.keys(PK).some(id=>PK[id]>(HO[id]||0)-1))return;
 for(const id of use)HO[id]--;const ok=Math.random()*100<a.p,bk=use[Math.floor(Math.random()*use.length)],g=addH(ok?drawOne(GCH.filter(c=>c.r===AR+1),[0,0,0,0].map((_,r)=>r===AR+1?100:0)):GCH.find(c=>c.id===bk));PK={};save();
 $('am').innerHTML=hCard(g,0,ok?'':'1体もどってきた');thumb($('am').querySelector('canvas'),g.c);$('asay').textContent=ok?`せいこう！ ${CRN[AR+1]}の「${g.c.n}」が出ました。`:`しっぱい… 「${g.c.n}」が1体だけ もどってきました。`;ok?SE.win():SE.lose();drawAlc();$('asay').scrollIntoView({block:'nearest'})};
$('galc').onclick=$('zalc').onclick=openAlc;
$('gp1').onclick=()=>roll(1);$('gp10').onclick=()=>roll(10);

let ZT='ch';
function drawZoo(){thumb($('zcv'),CH[S.ch],false,wear());$('ztab').innerHTML=[['ch','なかま'],...Object.entries(TN)].map(([k,n])=>`<button data-v="${k}" style="flex:1 1 90px">${n}</button>`).join('');seg('ztab',ZT);$('zalc').hidden=ZT!=='ch';
 if(ZT==='ch'){$('zlist').innerHTML=CH.map((c,i)=>`<button data-c="${i}" aria-pressed="${S.ch===i}" ${unlocked(i)?'':'disabled'}><canvas width="200" height="200"></canvas>${unlocked(i)?esc(c.n):'？？？'}<small>${c.id?`${CRN[c.r]}${HO[c.id]?`・${HO[c.id]}体`:'・ガチャ'}`:unlocked(i)?esc(c.k):`あと けいけんち${c.xp-XP}`}</small></button>`).join('');[...$('zlist').querySelectorAll('canvas')].forEach((c,i)=>thumb(c,CH[i],!unlocked(i)))}
 else{const l=COS.filter(c=>c.t===ZT);$('zlist').innerHTML=l.map(c=>{const o=CO[c.id];return`<button data-k="${c.id}" aria-pressed="${WEAR[ZT]===c.id}" ${o?'':'disabled'}><canvas width="200" height="200"></canvas>${o?esc(c.n)+'＋'.repeat(o.s-1):'？？？'}<small>${c.rk?`限定・ランク${c.rk}${o?'のごほうび':'で もらえる'}`:RN[c.r]+(o?'・'+progress(o,c.r):'')}</small></button>`}).join('');[...$('zlist').querySelectorAll('canvas')].forEach((c,i)=>thumb(c,CH[S.ch],!CO[l[i].id],[{id:l[i].id,s:(CO[l[i].id]||{s:1}).s}]))}}
$('ztab').onclick=e=>{const b=e.target.closest('button');if(b){ZT=b.dataset.v;drawZoo()}};
$('zlist').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c){S.ch=+b.dataset.c;SE.full();save();thumb($('zcv'),CH[S.ch],false,wear());for(const x of $('zlist').children)x.setAttribute('aria-pressed',x===b);return}if(WEAR[ZT]===b.dataset.k)delete WEAR[ZT];else WEAR[ZT]=b.dataset.k;SE.full();save();drawZoo()};

function drawLog(){const wk=week(),mx=Math.max(600,...wk.map(ptDay)),td=dkey(new Date());$('pts').innerHTML=tiles([['今日',ptText(ptDay(new Date()))],['今週（月曜から）',ptText(ptWeek())]]);
 $('ptw').innerHTML=wk.map((d,i)=>`<div><span>${'月火水木金土日'[i]}${dkey(d)===td?'（今日）':''}</span><div class="bar"><i style="width:${100*ptDay(d)/mx}%"></i></div><span>${ptText(ptDay(d))}</span></div>`).join('');
 const st=stats(),best=store.get('best',{}),wl=st.wl||{},k=selKey();$('tot').innerHTML=tiles([['といた問題',(st.q||0)+'問'],['できるようになった',(st.can||0)+'問'],['最高連続正解',(st.combo||0)+'問'],['ひとりで勝った',(st.w||0)+'回'],['対戦で勝った',(st.v||0)+'回'],['協力でたおした',(st.b||0)+'回']]);
 $('bt').innerHTML='<tr><th>コンピューターの強さ</th><th>最速勝利</th><th>勝った回数</th></tr>'+Array.from({length:10},(_,i)=>`<tr><td>レベル${i+1}</td><td>${best[k+'-'+(i+1)]?mmss(best[k+'-'+(i+1)]):'-'}</td><td>${wl[k+'-'+(i+1)]||0}回</td></tr>`).join('')}
const stats=()=>({w:0,l:0,combo:0,top:0,wl:{},...store.get('stats',{})}),tiles=l=>l.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('');

/* ===== 受け取り口 ===== */
const EP=typeof window.KB_ENDPOINT==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(window.KB_ENDPOINT.trim())?window.KB_ENDPOINT.trim():'';
async function api(body,ms=20000){if(!EP)throw'noep';const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(EP,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body),redirect:'follow',signal:c.signal});if(!r.ok)throw'net';return await r.json()}finally{clearTimeout(t)}}
const ERR={none:'その部屋は見つかりません。コードを確かめてください。',full:'その部屋は、もういっぱいです。',busy:'その部屋は、いま遊んでいます。終わるまで待ってください。',out:'部屋から出ています。もう一度入ってください。',few:'友達が入るまで待ってください。',host:'部屋を作った人が始めます。',bad:'受け取り口が古いため、まだ使えません。先生に知らせてください。',net:'つながりません。もう一度ためしてください。',noep:'受け取り口が設定されていません。',code:'学級コードが違うか、期間が終わっています。先生に新しいコードを聞いてください。',key:'先生用コードが違います。',pass:'パスキーが違うか、7日をすぎています。もう一度確かめてください。',big:'データが大きいため作れません。先に、学級コードで記録を先生に送ってください。',crowd:'こみ合っています。10分ほど待ってください。',locked:'まちがいが続いたため、10分ほど使えません。'};
const errText=e=>ERR[e]||ERR.net;

/* 先生への記録
 * 試合の記録は端末の中（LOG）にためておき、「まとめて先生に送る」を押したときだけ送る。届いたものは LOG から消すので、
 * 次に送るのは、前に送ってからの分だけになる */
let LOG=store.get('log',[]);const LOGMAX=1000;
const recOn=()=>{const r=store.get('rec',null);return r&&r.u>Date.now()?r:null};
const md=t=>{const d=new Date(t);return`${d.getMonth()+1}月${d.getDate()}日`},hm=t=>{const d=new Date(t);return`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`};
function drawOpt(){seg('snd',S.snd?1:0)}
onSeg('snd',v=>{S.snd=v==='1';drawOpt();tone(660,.1)});
let sending=false;
function drawRec(msg=''){const r=recOn(),o=store.get('rec',null),ls=store.get('sent',null),q=LOG.reduce((a,x)=>a+x.n,0);
 const state=`<div class="sts"><div>まだ送っていない記録<b>${LOG.length}試合</b>${q}問</div><div>送っていないプレイ時間<b>${ptText(ptLeft())}</b></div><div>前に送った日<b style="font-size:20px;line-height:34px">${ls?md(ls.t)+' '+hm(ls.t):'まだ'}</b>${ls?ls.n+'試合':''}</div></div>`;
 $('rec').innerHTML=r?`<p style="margin:0">${r.b}番で入っています。学級コード ${r.k} は ${md(r.u)}まで使えます。</p>${state}<button class="go" id="rcs" style="width:100%;min-height:58px;font-size:20px" ${LOG.length||ptLeft()>=1?'':'disabled'}>まとめて先生に送る</button><p id="rcm" role="status" style="margin:8px 0">${msg}</p><p class="nt">このボタンをおしたときだけ、前に送ってからの記録とプレイ時間が先生に届きます。</p><div class="row" style="margin-top:10px"><button id="rcx">出る</button></div>`:
 `${o?'<p style="margin:0 0 8px">学級コードの期間が終わりました。先生に新しいコードを聞いてください。記録は消えていません。</p>':''}${LOG.length||ptLeft()>=1?state:''}<p class="nt" style="margin:0 0 8px">コードを入れると、これまでの記録とプレイ時間をまとめて先生に送れます。入れただけでは送られません。</p><div class="row" style="align-items:center"><input id="rck" class="num" style="flex:2 1 170px;width:auto" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="学級コード" placeholder="5けた"><label>出席番号 <select id="rcb"><option value="">--</option>${Array.from({length:45},(_,i)=>`<option${o&&o.b===i+1?' selected':''}>${i+1}</option>`).join('')}</select></label><button class="go" id="rcg">入る</button></div><p id="rcm" role="status" style="margin:6px 0 0">${msg}</p>`;
 if(r){$('rcs').onclick=sendAll;$('rcx').onclick=()=>{store.set('rec',null);drawRec()};if(sending)$('rcs').disabled=$('rcx').disabled=true}
 else $('rcg').onclick=async()=>{const k=$('rck').value.trim(),b=+$('rcb').value;if(!/^\d{5}$/.test(k)||!b){$('rcm').textContent='5けたのコードと出席番号を入れてください。';return}$('rcg').disabled=true;$('rcm').textContent='確かめています…';
  try{const x=await api({a:'chk',k});if(x.ok){const e=new Date();e.setHours(23,59,59,0);store.set('rec',{k,b,u:x.u||+e});return drawRec()}$('rcm').textContent=errText(x.err)}catch(e){$('rcm').textContent=errText(e)}$('rcg').disabled=false}}
/** たまっている記録を200試合ずつ送る。学級全員が一度に押すとこみ合うので、だめなときは少し待って送り直す */
async function sendAll(){const rc=recOn();if(sending||!rc||!LOG.length&&ptLeft()<1)return;sending=true;ptCut();let done=0,sec=0,miss=0,msg='';drawRec('送っています…');
 const say=t=>{if($('rcm'))$('rcm').textContent=t};
 while(LOG.length||PTQ.length){const b=LOG.slice(0,200),p=PTQ.slice(0,200);let r=null;try{r=await api({a:'send',k:rc.k,r:b.map(x=>({...x,u:cfgOk||!LN.includes(x.u)?x.u:'5年・'+x.u,b:rc.b})),p:p.map(x=>({...x,b:rc.b}))},45000)}catch(e){if(e==='noep'){msg=errText(e);break}}
  if(r&&r.ok){const ids=new Set(r.ids),pids=new Set(r.pids||[]),n=LOG.length+PTQ.length;done+=b.filter(x=>ids.has(x.i)).length;sec+=p.reduce((a,x)=>a+(pids.has(x.i)?x.s:0),0);LOG=LOG.filter(x=>!ids.has(x.i));PTQ=PTQ.filter(x=>!pids.has(x.i));store.set('log',LOG);store.set('ptq',PTQ);miss=0;
   if(n===LOG.length+PTQ.length){msg=r.pids?errText('net'):'プレイ時間は、先生の受け取り口が新しくなると送れます。';break}say(`送っています… ${done}試合`);continue}
  if(r&&r.err==='code'){store.set('rec',{...rc,u:0});break}
  if(++miss>4){msg='いまは送れませんでした。記録は残っているので、あとでもう一度おしてください。';break}
  say('こみ合っています。少し待って送り直します…');await new Promise(f=>setTimeout(f,2000+Math.random()*5000))}
 if(done||sec){store.set('sent',{t:Date.now(),n:done});SE.up()}sending=false;drawRec((done||sec?`${[done&&done+'試合の記録',sec&&'プレイ時間 '+ptText(sec)].filter(Boolean).join('と、')}を先生に送りました。`:'')+msg);if(!$('home').hidden)drawHome()}

/* ===== 他の端末にデータをうつす =====
 * 「パスキーを作る」をおしたときだけ、その時点のデータを受け取り口に7日間あずける。先生用コードと、部屋で使う端末の番号はうつさない */
const MOVE=['set','xp','coin','wz','cos','chr','eq','wear','sk','pace','af','stats','best','rec','log','sent','pt','pts','ptq'];let mvSure=false;
$('mkb').onclick=async()=>{if(sending)return;const b=$('mkb'),m=$('mkm');b.disabled=true;$('mkv').hidden=true;m.textContent='作っています…';ptCut();save();
 const d={};for(const k of MOVE){const v=store.get(k,null);if(v!==null)d[k]=v}
 try{const r=await api({a:'pkc',d:JSON.stringify({g:'af',d})},45000);if(r.ok){$('mkv').textContent=r.k.slice(0,5)+' '+r.k.slice(5);$('mkv').hidden=false;m.textContent=`${md(r.u)}まで使えます。このあとこの端末で遊んだ分は、うつりません。`}else m.textContent=errText(r.err)}catch(e){m.textContent=errText(e)}b.disabled=false};
/** ほかの人が作ったデータでも画面がこわれないように、文字と形を確かめてから入れかえる */
const clean=v=>typeof v==='string'?!/[<>"'&]/.test(v):v===null||typeof v!=='object'||Object.entries(v).every(([k,x])=>clean(k)&&clean(x));
$('mkg').onclick=async()=>{const m=$('mkr'),k=$('mki').value.normalize('NFKC').replace(/\D/g,'');if(k.length!==10){m.textContent='10けたの数字を入れてください。';return}
 if(!mvSure&&(XP||LOG.length)){mvSure=true;m.textContent='いまこの端末にあるデータは消えて、入れかわります。よければ、もう一度おしてください。';return}mvSure=false;
 $('mkg').disabled=true;m.textContent='読みこんでいます…';
 try{const r=await api({a:'pkg',k},45000);if(r.ok){const x=JSON.parse(r.d);if(x.g!=='af'||!x.d||!Array.isArray(x.d.eq)||!clean(x.d))throw 0;for(const n of MOVE)n in x.d?store.set(n,x.d[n]):localStorage.removeItem('af-'+n);location.reload();return}m.textContent=errText(r.err)}catch(e){m.textContent=errText(e)}$('mkg').disabled=false};
$('mki').oninput=()=>{mvSure=false};

/* ===== 先生用 ===== */
let TR={cur:null,cs:[],k:'',r:[],p:[]},PER=store.get('per','m'),sure=false;
$('teb').onclick=()=>openTea();
function openTea(){$('tk').value=store.get('tkey','');sure=fullSure=false;ED=null;EL=S.k;sheet('tea');drawTea();if($('tk').value)tload('')}
const tkey=()=>{const k=$('tk').value.trim();if(!k)$('tmsg').textContent='先生用コードを入れてください。';return k};
async function tcall(q,done){const t=tkey();if(!t)return;$('tmsg').textContent='読みこんでいます…';try{const r=await api({...q,t});if(!r.ok||!r.cur){$('tmsg').textContent=errText(r.ok?'bad':r.err);return}store.set('tkey',t);TR=r;PER=r.cur.per;store.set('per',PER);$('tmsg').textContent=done(r);drawTea()}catch(e){$('tmsg').textContent=errText(e)}}
const tload=k=>tcall({a:'list',k:k||''},r=>r.r.length||(r.p||[]).length?`${new Set([...r.r,...r.p||[]].map(x=>x.b)).size}人から、${r.r.length}試合の記録が届いています。`:'このコードの期間には、まだ記録が届いていません。');
$('tl').onclick=()=>tload($('ts').value);$('ts').onchange=()=>tload($('ts').value);
onSeg('tper',v=>{PER=v;seg('tper',v)});
/* 新しくすると、いまのコードは使えなくなるので、2回おして決める */
$('tm').onclick=async()=>{if(TR.cur&&!sure){sure=true;$('tm').textContent='もう一度おすと、いまのコードは使えなくなります';return}sure=false;$('tm').disabled=true;await tcall({a:'cmk',per:PER},()=>'新しい学級コードにしました。児童に伝えてください。');$('tm').disabled=false;drawTea()};
function tsum(){const m=new Map();for(const r of TR.r){if(!m.has(r.b))m.set(r.b,[]);m.get(r.b).push(r)}const P=TR.p||[],wk=new Set(week().map(dkey)),mi=l=>Math.round(l.reduce((s,x)=>s+x.s,0)/60);for(const p of P)if(!m.has(p.b))m.set(p.b,[]);const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0);
 return[...m].sort((a,b)=>a[0]-b[0]).map(([b,a])=>{const o=sum(a,'o'),x=sum(a,'x'),t=a.filter(y=>y.o>0),q=P.filter(y=>y.b===b),at=Math.max(...[...a,...q].map(y=>y.at||0));return[b,mi(q),mi(q.filter(y=>wk.has(y.d))),a.length,sum(a,'n'),o,o+x?Math.round(100*o/(o+x))+'%':'-',sum(a,'c'),t.length?(t.reduce((s,y)=>s+y.av*y.o,0)/sum(t,'o')).toFixed(1):'-',at?md(at*1000):'-',[...new Set(a.map(y=>y.u))].join('、')]})}
/* 初級・中級・上級の単元。受け取り口に置いてあるものを、ゲームを開いたときに読みこむ。cfgOk：受け取り口が版8以上（前の版は「初級」という名前の記録を受けとれない） */
let cfgOk=false,cfgAt=0,ED=null,EL=0;
async function loadCfg(){if(!EP||Date.now()-cfgAt<6e5)return;cfgAt=Date.now();try{const r=await api({a:'cfg'},20000);if(!r.ok)return;cfgOk=true;const c=okCfg(r.c)?r.c:DEF;store.set('cfg',okCfg(r.c)?c:null);if(G)return;CFG=c;if(!$('sset').hidden)drawSet();if(!$('tea').hidden&&!ED)drawUnits()}catch{cfgAt=0}}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function drawUnits(){const c=ED||CFG,m=new Map(readUnits(c[EL]).map(x=>[x.u.id,x.w])),all=[...m.values()].reduce((a,w)=>a+WT[w],0);$('ukk').innerHTML=LN.map((n,i)=>`<button data-v="${i}">${n}</button>`).join('');seg('ukk',EL);
 $('ul').innerHTML=GN.map((n,g)=>`<h3>${n}</h3>`+U.filter(u=>u.g===g+1).map(u=>{const w=m.get(u.id)||0;return`<label class="ur${w?'':' z'}"><span>${esc(u.n)}<small>${html(u.ex)}</small></span><em>${w?Math.round(100*WT[w]/all)+'%':''}</em><select data-u="${u.id}">${WN.map((t,i)=>`<option value="${i}"${i===w?' selected':''}>${t}</option>`).join('')}</select></label>`}).join('')).join('');
 const ch=ED&&!same(ED,CFG);$('usv').disabled=!TR.cur||!ch;$('uno').textContent=!TR.cur?'変えるには、先生用コードを入れて「読みこむ」をおします。':ch?'まだ保存していません。':''}
$('ul').onchange=e=>{const s=e.target,id=s.dataset.u,c=[...(ED||CFG)],m=new Map(readUnits(c[EL]).map(x=>[x.u.id,x.w]));if(+s.value)m.set(id,+s.value);else m.delete(id);if(!m.size){drawUnits();$('uno').textContent='1つは出す単元を残してください。';return}
 c[EL]=U.filter(u=>m.has(u.id)).map(u=>u.id+':'+m.get(u.id)).join(',');ED=c;drawUnits()};
onSeg('ukk',v=>{EL=+v;drawUnits()});$('udf').onclick=()=>{const c=[...(ED||CFG)];c[EL]=DEF[EL];ED=c;drawUnits()};
$('usv').onclick=async()=>{const t=tkey();if(!t||!ED)return;const c=ED;$('usv').disabled=true;$('uno').textContent='保存しています…';let m;try{const r=await api({a:'scf',t,c},45000);if(r.ok){CFG=c;ED=null;store.set('cfg',c);m='保存しました。児童の端末は、次にゲームを開いたときに変わります。'}else m=errText(r.err)}catch(e){m=errText(e)}drawUnits();$('uno').textContent=m};
const TH=['番号','プレイ時間（分）','今週（分）','試合','といた問題','自分でできた','正答率','できるようになった','平均の時間（秒）','最後に送った日','問題'];
/* 見本や動作確認のために、この端末を全部そろったデータにする。先生用コードが通ったあとだけおせる。記録と、問題の難しさ・最速などの成績は変えない */
let fullSure=false;$('tf').onclick=()=>{if(!TR.cur)return;if(!fullSure){fullSure=true;$('tf').textContent='もう一度おすと、この端末のデータが変わります（元に戻せません）';return}fullSure=false;
 XP=Math.max(XP,...REW.map(c=>c.xp));for(const c of GCH)HO[c.id]=Math.max(HO[c.id]||0,3);COIN=Math.max(COIN,9999);for(const w of WZ)WO[w.id]={s:3,c:0};for(const c of COS)CO[c.id]={s:c.rk?1:3,c:0};save();drawHome();drawTea();$('tmsg').textContent='全部そろったデータにしました。「他の端末で開く」でパスキーを作ると、別の端末にもうつせます。'};
function drawTea(){const c=TR.cur;drawUnits();$('tf').disabled=!c;if(!fullSure)$('tf').textContent='この端末を全部そろったデータにする';$('tc').textContent=c?c.k:'';$('tu').textContent=c?`${md(c.u*1000)}まで使えます。期間が終わると、この画面を開いたときに新しいコードに変わります。`:'先生用コードを入れて「読みこむ」をおすと、いまの学級コードが出ます。';seg('tper',PER);if(!sure)$('tm').textContent='新しい学級コードにする';
 $('ts').innerHTML=TR.cs.map(x=>`<option value="${esc(x.k)}"${x.k===TR.k?' selected':''}>${md(x.t*1000)}〜${md(x.u*1000)}（${esc(x.k)}）</option>`).join('')||'<option value="">--</option>';
 const l=tsum();$('tt').innerHTML=l.length?`<tr>${TH.map(h=>`<th>${h}</th>`).join('')}</tr>`+l.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join(''):'';$('tcsv').disabled=!l.length}
$('tcsv').onclick=async()=>{try{await navigator.clipboard.writeText([TH,...tsum()].map(r=>r.join(',')).join('\r\n'));$('tmsg').textContent='コピーしました。'}catch{$('tmsg').textContent='コピーできませんでした。'}};

/* ===== 入力と答え合わせ ===== */
let buf='',G=null,paused=false;
const needKeys=()=>{const a=active();return{r:a.some(u=>u.k==='r'),f:a.some(u=>u.k==='/'),d:a.some(u=>u.k==='.')}};
function buildPad(){const k=needKeys();$('pad').hidden=$('ans').hidden=S.mode!=='pad';$('cho').hidden=S.mode==='pad';$('cho').innerHTML='';
 $('pad').innerHTML=['7','8','9','⌫','4','5','6',k.f?'/':'','1','2','3',k.r?'あまり':'','0',k.d?'.':'','OK'].map(x=>x==='OK'?'<button class="go" data-k="ok">こたえる</button>':x===''?'<span></span>':`<button data-k="${x}" class="${x.length>1||x==='/'?'sm':''}" aria-label="${x==='⌫'?'1文字けす':x==='/'?'分数':x}">${x==='/'?'分数 /':x}</button>`).join('')}
function drawAns(){$('ans').innerHTML=buf?html(buf):'<small>答えを入力</small>'}
const live=()=>G&&!paused&&$('ren').hidden&&G.ph==='q'&&!(G.lock>G.now);
function key(k){if(!live())return;if(k==='ok')return submit(buf);
 if(k==='⌫'){buf=buf.endsWith('あまり')?buf.slice(0,-3):buf.slice(0,-1);return drawAns()}
 if(buf.length>12)return;if(k==='/'&&(/[\/.]|あまり/.test(buf)||!/\d$/.test(buf)))return;if(k==='あまり'&&(/[\/.]|あまり/.test(buf)||!/\d$/.test(buf)))return;
 if(k==='.'&&(/\.\d*$/.test(buf)||/\/|あまり/.test(buf)))return;if(k==='.'&&!/\d$/.test(buf))buf+='0';buf+=k;SE.key();drawAns()}
$('pad').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();key(b.dataset.k)}});
$('pad').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail===0)key(b.dataset.k)});
$('cho').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)choose(b)};
addEventListener('keydown',e=>{if(!G||!$('ren').hidden||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'){e.preventDefault();return pause(!paused)}if(paused||e.target.closest('button')&&(e.key==='Enter'||e.key===' '))return;
 if(e.key==='h'){e.preventDefault();return $('hintb').click()}if(e.key==='z'||e.key==='x'){e.preventDefault();return useSkill(e.key==='z'?0:1)}
 if(S.mode==='ch'){const b=$('cho').children['1234'.indexOf(e.key)];if(b&&!b.disabled){e.preventDefault();choose(b)}return}
 const k=needKeys();if(/^\d$/.test(e.key)||e.key==='.'||e.key==='/'&&k.f)key(e.key);else if((e.key==='r'||e.key==='a')&&k.r)key('あまり');else if(e.key==='Backspace')key('⌫');else if(e.key==='Enter'){if(!e.repeat)key('ok')}else return;e.preventDefault()});

/* ===== 対戦の土台 =====
 * G.u：必殺技の「1回分」の体力の量。
 *   ひとりで … 9（体力100）
 *   友達と … いつもの速さで解けば、だれでも1分に約55になるように、1問ごとの強さを決める */
/* 1問が長い子は、はじめの1発が出るまでに時間がかかる。その分を LAG で足す */
const RATE_MIN=55,LAG=.01;let LEFT=[];
function newG(o){const a=units(),d=a.reduce((s,x)=>s+x.u.d*WT[x.w],0)/a.reduce((s,x)=>s+WT[x.w],0),net=o.kind!=='s',p=net?avgPace():pace();
 return{kind:'s',ph:'count',now:0,t0:0,cd:3.6,hp:100,max:100,ehp:100,emax:100,q:null,lock:0,combo:0,maxc:0,ok:0,seen:0,ng:0,times:[],last:'',up:new Map(),can:[],n:0,soft:0,gauge:0,
  redo:LEFT.splice(0).filter(x=>a.includes(x.u)).slice(0,3).map((x,i)=>({...x,at:2+i*3})),bf:null,wk:null,db:null,sw:[],fx:[],pace:p,u:net?clamp(RATE_MIN/60*(p*d+1),4,40):9,p:actor(CH[S.ch],wear()),c:actor(CH[0],[]),mates:[],...o}}
const actor=(ch,cs)=>({ch,cs,a:-1,hit:0,kb:0,aura:0});
function openBattle(){page(null);$('hud').hidden=$('panel').hidden=false;$('card').hidden=true;$('msg').textContent='';paused=false;buf='';buildPad();drawAns();$('pn').textContent=G.p.ch.n;document.activeElement?.blur();
 $('sks').innerHTML=EQ.map((id,i)=>{const w=wz(id);return`<button data-i="${i}" style="--c:${KC[w.k]}" disabled>${wzIcon(w)}<span>${w.n}${'＋'.repeat(WO[id].s-1)}</span></button>`}).join('');$('gau').innerHTML='<span>必殺技</span>'+'<i></i>'.repeat(5);bars()}
function bars(){const f=(b,t,h,m)=>{$(b).style.width=clamp(100*h/m,0,100)+'%';$(b).className=h/m<=.3?'low':'';$(t).textContent=G.kind==='s'||b==='php'||G.kind==='v'?`${Math.max(0,Math.ceil(h))}`:`のこり${Math.max(0,Math.ceil(100*h/m))}%`};f('php','pht',G.hp,G.max);f('chp','cht',G.ehp,G.emax);
 $('pst').innerHTML=(G.bf?`<b>こうげき↑ あと${G.bf.n}問</b>`:'')+(G.db?'<b class="d">守り↑</b>':'')+(G.tired?'<b class="d">へとへと</b>':'');$('cst').innerHTML=G.wk?`<b class="d">よわっている あと${G.wk.n}問</b>`:'';
 [...$('gau').querySelectorAll('i')].forEach((x,i)=>x.className=i<G.gauge?'on':'');for(const b of $('sks').children)b.disabled=G.gauge<5||G.ph==='zero'}
const say=(t,s=1)=>{$('msg').innerHTML=t;G.mt=s};

/* 問題 */
function nextQ(){G.n++;const i=G.redo.findIndex(x=>x.at<=G.n);let q,unit;
 if(i>=0){const x=G.redo.splice(i,1)[0];q=x.q;unit=x.u;q.redo=(q.redo||0)+1}
 else{unit=pickUnit();q=makeQ(unit);if(q.q===G.last)q=makeQ(unit)}
 q.d=unit.d;q.u=unit;q.help=0;q.due=0;q.mis=0;q.ng=0;G.fr=performance.now();G.last=q.q;G.q=q;buf='';drawAns();$('ans').className='';$('hintb').disabled=false;$('hintb').textContent='ヒントを見る';drawCard();
 if(S.mode==='ch')$('cho').innerHTML=choicesFor(q).map(s=>`<button data-v="${esc(s)}">${html(s)}</button>`).join('');
 G.ph='q';G.qt=G.now;if(G.kind==='s')planCpu(1)}
function drawCard(){const c=$('card'),q=G.q,sho=q.help>=2;c.className=q.word?'word':'';
 c.innerHTML=(q.redo?'<span class="tag">もう一度チャレンジ！</span>':'')+html(q.q)+(q.word?(sho?'　':''):'<span style="opacity:.55">＝</span>')+(sho?`<span style="color:var(--red)">${html(txt(q.a))}</span>`:'')+
  (q.help?`<span class="hint">${html(HINT[q.u.id](q))}${sho?`<br>答えは ${html(txt(q.a))}。${S.mode==='ch'?'えらんで':'入れて'} こうげき！`:''}</span>`:'');c.hidden=false}
/** 答えを見られるようになるまでの秒数（問題が出てから）。すぐに答えを見て入れるほうが速くならないようにする */
const SEE=7;
const seeIn=()=>Math.ceil(G.qt+SEE-G.now);
/** ヒントのボタンの文字を合わせる。7秒より前に2回目のまちがいをしたとき（due）は、7秒たったら答えを出す */
function hintTick(){const q=G.q;if(q.help!==1)return;const n=seeIn(),b=$('hintb'),t=n>0?`答えを見られるまで あと${n}秒`:'答えを見て いっしょにとく';if(n<=0&&q.due)return helpUp();b.disabled=n>0;if(b.textContent!==t)b.textContent=t}
/** ヒントを1段進める。1：考え方　2：答えも見せて、いっしょに解く */
function helpUp(){const q=G.q;if(q.help>=2)return;if(q.help===1&&seeIn()>0){q.due=1;return}q.help++;G.soft=1;drawCard();
 if(q.help>=2){$('hintb').disabled=true;$('hintb').textContent='答えを見て いっしょにとく';if(S.mode==='ch')for(const b of $('cho').children)if(judge(q.a,b.dataset.v)!=='ok'){b.disabled=true;b.classList.add('off')}}else hintTick();
 if(G.kind==='s')G.cpu.at=Math.max(G.cpu.at,q.help<2?G.qt+SEE+2:0,G.now+(S.lv?4:pace()*q.d*1.5+3))}
$('hintb').onclick=()=>{if(live())helpUp();$('hintb').blur()};
/** できなかった問題は、3問あとにもう一度出す（2回まで） */
function redoLater(){const q=G.q;if((q.redo||0)<2&&!G.redo.some(x=>x.q===q))G.redo.push({q,u:q.u,at:G.n+3})}
function submit(s){if(!s)return;const r=judge(G.q.a,s);if(r==='ok')return right();if(r!=='ng')return say(`<small>${esc(r.hint)}</small>`,1.4);wrong()}
/* ===== 連打の見はり =====
 * 点数で判定する。問題が出てから1秒たたないうちに、1回目の答えをまちがえる：2点。
 * 数字を入れるときは、同じ問題の3回目から後のまちがいも、おせるようになって1秒以内なら2点（打ちまちがいの直しは数えない）。
 * 4つからえらぶときの2回目の答えと、待っている間にさわった分は数えない（待つ間に考えて、すぐ答える子がいるため）。
 * 1回で正解するか、2秒以上考えてまちがえると、1点へる。SPAM点になったら連打とみなす。点数は勝負ごとに0から。
 * 見つかったら、そのバトルはその場で終わり（コインとけいけんちはなし。対戦・協力では部屋から抜ける）。
 * その日の TAKE-1 回目までは警告だけ。TAKE 回目からは毎回、持っているコインの90％を没収する。
 * 時間は実際の時計ではかる（動きの遅い端末で、考えた子を連打とまちがえないように） */
const SPAM=8,TAKE=4;
function fastNg(){const t=performance.now(),dt=t-G.fr,n=++G.q.ng;if(n===1&&dt>=2000)G.sp=Math.max(0,(G.sp||0)-1);else if(dt<1000&&(n===1||S.mode!=='ch'&&n>2))spam(2);G.fr=t+600}
function spam(n){G.sp=(G.sp||0)+n;if(G.sp>=SPAM&&!G.out){G.out=1;const g=G;setTimeout(()=>{if(G===g&&G.ph!=='end')spamOut()},0)}}
function spamOut(){const n=NET;
 if(n&&G.kind==='v'){const d={td:Math.round(G.td*10)/10,got:Math.round(G.got*10)/10,hp:0,n:G.ok+G.seen,sk:G.sk,w:'',fin:2},f=i=>api({a:'rpl',k:n.k,p:PID,g:n.g,d}).then(r=>{if(!r.ok&&r.err!=='none'&&r.err!=='out')throw 0}).catch(()=>{if(i)setTimeout(f,1500,i-1)});setTimeout(f,n.busy?1500:0,3)} // 相手がすぐ勝ちになるように、負けを伝える
 goHome();const o0=store.get('ren2',null),n0=(o0&&o0.d===today()?o0.n:0)+1,w=n0>=TAKE,b=COIN;store.set('ren2',{d:today(),n:n0});
 if(w){COIN=Math.floor(b*.1);save()}
 $('rent').textContent=w?'コインを没収しました':'連打していませんか？';
 $('renm').innerHTML=w?`問題を見ないで、ボタンをおし続けていました。<br>持っているコインの90％を没収（ぼっしゅう）しました。<b class="t" style="display:block;font-size:26px;color:var(--y)">${b}まい → ${COIN}まい</b>`:`問題を見ないで、ボタンをおし続けているようです。よく考えて答えましょう。<br>今日の警告は<b class="t">${n0}回目</b>です。${n0===TAKE-1?'次に見つかると':`${TAKE}回目になると`}、持っているコインの<b class="t">90％を没収（ぼっしゅう）</b>します。`;$('renm').innerHTML+='<br>バトルはここで終わりです。このバトルのコインとけいけんちはもらえません。';
 drawHome();$('ren').hidden=false;SE.lose();const o=$('renb');o.disabled=true;let k=3;const f=()=>{o.textContent=k?`わかりました（${k}）`:'わかりました';o.disabled=k>0;if(k--)setTimeout(f,1000)};f()}
$('renb').onclick=()=>{$('ren').hidden=true};

/* 4つから えらぶ：当てずっぽうの連打が得にならないようにする。
 * 1回まちがえると WAIT 秒えらべない。2回目で当たっても、こうげきは半分。2回まちがえたら、答えを見せて次の問題へ（こうげきなし、といた数にも入れない） */
const WAIT=3;
function choose(b){if(!live()||G.now-G.qt<.4)return;if(judge(G.q.a,b.dataset.v)==='ok')return right();b.disabled=true;b.classList.add('off');if(++G.q.mis>1)return giveUp();wrong();G.lock=G.now+WAIT;waitTick()}
function giveUp(){fastNg();const q=G.q;G.ng++;G.combo=0;SE.ng();learned(q.u,false,G.now-G.qt);redoLater();for(const b of $('cho').children)b.disabled=true;$('hintb').disabled=true;$('hintb').textContent='次の問題へ進みます';
 $('card').innerHTML=html(q.q)+(q.word?'　':'＝')+`<span style="color:var(--red)">${html(txt(q.a))}</span><span class="hint">${html(HINT[q.u.id](q))}</span>`;G.ph='next';G.nx=G.now+2.5;bars()}
function waitTick(){const c=$('cho'),n=G.ph==='q'&&G.q.mis?Math.ceil(G.lock-G.now):0;if(n>0){const t=`よく考えて えらびなおそう ${n}`;if(c.dataset.w!==t)c.dataset.w=t}else if(c.dataset.w)delete c.dataset.w}
function wrong(){fastNg();G.ng++;G.combo=0;G.lock=G.now+.6;SE.ng();helpUp();const c=$('card');c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake');$('ans').className='lock';buf='';drawAns()}
function right(){const t=G.now-G.qt,q=G.q,clean=q.help===0;if(!q.mis)G.sp=Math.max(0,(G.sp||0)-1);learned(q.u,clean,t);
 if(q.help<2){G.times.push(t);G.ok++}else G.seen++;
 if(clean){G.combo++;G.maxc=Math.max(G.maxc,G.combo)}else redoLater();
 const got=clean&&q.redo,fast=clean&&t<G.pace*q.d*.7;if(got)G.can.push(q);
 if(G.gauge<5&&++G.gauge===5)SE.full();
 const T1=G.pace*q.d+1,base=G.kind==='s'?9:clamp(RATE_MIN/60*T1*(1+T1*LAG),2,40);
 hit((q.mis?.5:1)*base*(G.net?(q.help>1?.8:got?1.15:1):q.help>1?.6:q.help?.85:got?1.25:fast?1.1:1),got);
 if(G.tired&&--G.tired<=0){G.hp=50;say('<small>元気がもどった！</small>')}
 else say(got?'できるようになった！':`<small>${fast?'いつもより はやい！':q.help?'できた！':G.combo>=3?G.combo+'問れんぞく！':'せいかい！'}</small>`,.9);
 G.ph='next';G.nx=G.now+.75;bars()}

/* こうげきと必殺技 */
/** ふつうのこうげき。パワーアップ・よわらせるの倍率をかける */
function hit(d,sp){for(const k of['bf','wk'])if(G[k]){d*=G[k].x;if(--G[k].n<=0)G[k]=null}if(G.tired)d*=.7;strike(d,sp,G.p.ch.fx)}
function strike(d,sp,fx){d=Math.round(d*10)/10;if(G.kind==='s')G.ehp-=d;else{G.td+=d;netHp()}swing(G.p,G.c,d,sp,fx)}
function hurt(d,sp){if(G.db){const cut=Math.min(G.db.pool,d*.5);d-=cut;G.db.pool-=cut;if(G.db.pool<=.05)G.db=null}d=Math.round(d*10)/10;G.hp-=d;swing(G.c,G.p,d,sp,G.c.ch.fx)}
function swing(A,B,d,sp,fx){G.sw.push({A,B,d,sp,fx,t:0});if(G.sw.length>4)G.sw.shift()}
function useSkill(i){if(!G||paused||G.gauge<5||!['q','next'].includes(G.ph))return;const w=wz(EQ[i]),P0=powOf(w,WO[w.id].s),P=G.kind==='v'?vsPow(P0):P0,u=G.u;G.gauge=0;G.sk++;G.lastSk=w.id;
 if(w.k==='a')strike(P*u,1,w.fx);
 if(w.k==='h'){const h=Math.min(P*u,Math.max(0,G.max-G.hp));G.hp+=h;G.tired=0;num(G.p,'＋'+Math.ceil(h),'#7be08a');if(P*u-h>.5)strike((P*u-h)*.8,0,w.fx)}
 if(w.k==='b')G.bf={n:5,x:1+P*.22};
 if(w.k==='d'){G.wk={n:5,x:1+P*.14};G.db={pool:(G.db?G.db.pool:0)+P*u*.6}}
 (w.k==='d'?G.c:G.p).aura=1;(w.k==='d'?G.c:G.p).ac=w.fx==='rainbow'?'#ffe14a':w.fx;SE.big();say(`${esc(w.n)}！<small>${KN[w.k]}</small>`,1.3);if(G.kind==='s'&&G.ph==='q')G.cpu.at+=1;bars();endCheck()}
$('sks').onclick=e=>{const b=e.target.closest('button');if(b){useSkill(+b.dataset.i);b.blur()}};

/* ひとりで */
const lvName=()=>S.lv?'レベル'+S.lv:'じぶんに合わせる',AF=()=>store.get('af',1.7);
function startSolo(){QS=null;const o=CH.map((c,i)=>i).filter(i=>i!==S.ch),strong=o.filter(i=>CH[i].xp>=(S.lv>=7?2000:0));G=newG({kind:'s',sk:0});ALOG.log('anzan-fighters','ひとりで',setName());G.c=actor(CH[pick(strong.length?strong:o)],[]);openBattle();$('cn').textContent=G.c.ch.n+(S.lv?`（レベル${S.lv}）`:'')}
function planCpu(f){if(!S.lv){G.cpu={at:G.now+Math.max(4,pace()*G.q.d*AF())*(.85+Math.random()*.4)*(G.hp<=30?1.6:1),ok:true};return}
 const base=Math.max(1.6,8.6-.72*(S.lv-1));G.cpu={at:G.now+Math.max(1.1,base*(G.q.d||1)*(.75+Math.random()*.5)*f),ok:Math.random()<.6+.042*(S.lv-1)}}
function cpuTurn(){if(!S.lv){hurt(6);planCpu(1);bars();return endCheck()}
 if(!G.cpu.ok){G.cpu.stun=G.now+1.5;planCpu(.6);G.cpu.at+=1.5;return}
 redoLater();G.combo=0;hurt(14);$('card').innerHTML=html(G.q.q)+(G.q.word?'　':'＝')+`<span style="color:var(--red)">${html(txt(G.q.a))}</span>`;G.ph='next';G.nx=G.now+1.7;bars();endCheck()}
function endCheck(){if(G.kind==='s'){if(G.ehp<=0)finish(1);else if(G.hp<=0)finish(0)}else if(G.kind==='v'){if(G.hp<=0)zero()}else if(G.hp<=0&&!G.tired){G.hp=0;G.tired=3;say('へとへと…<small>3問とくと 元気がもどる</small>',1.6);bars()}}

/* ===== 友達と（対戦・協力） ===== */
let NET=null;const PID=store.get('pid',rid());store.set('pid',PID);
const look=()=>({f:S.ch,c:wear()});
/* 部屋の問題は1つの数にして、待ち合わせ中の「自分のようす」の hp の欄で伝える（待ち合わせ中は体力を使わないため）。
 * 1：それぞれが選んだ問題　2〜4：みんな初級・中級・上級 */
const packQ=k=>k===null?1:k+2,unpackQ=n=>n===1?{all:0}:LN[n-2]?{all:1,k:n-2}:null;
function drawRoomQ(){seg('rsm',S.rsm);$('rqs').hidden=!S.rsm;$('rkk').innerHTML=LN.map((n,i)=>`<button data-v="${i}">${n}</button>`).join('');seg('rkk',S.rq)}
onSeg('rsm',v=>{S.rsm=+v;drawRoomQ()});onSeg('rkk',v=>{S.rq=+v;drawRoomQ()});
/** 待ち合わせの画面に出す、時間・ボス・問題の説明 */
function lobInfo(){const q=NET.q&&unpackQ(NET.q);$('ls').textContent=`${NET.tl/60}分${NET.m==='c'?'・ボスは'+['よわい','ふつう','つよい'][NET.bl-1]:''}　`+(!q?'問題を確かめています…':q.all?`みんなの問題：${LN[q.k]}`:`自分の問題：${LN[S.k]}`)}
function openRoom(){if(S.rsm===undefined)S.rsm=1;drawRoomQ();$('rmt').textContent=S.play==='v'?'対戦（1対1）':'協力（2〜6人）';$('rbl').hidden=S.play!=='c';seg('rtl',S.tl);seg('rbl',S.bl);$('rmsg').textContent=EP?'':ERR.noep;$('rk').value='';sheet('room')}
onSeg('rtl',v=>{S.tl=+v;seg('rtl',v)});onSeg('rbl',v=>{S.bl=+v;seg('rbl',v)});
async function enter(q,b,qn){b.disabled=true;$('rmsg').textContent='つないでいます…';try{const r=await api({...q,p:PID,l:look()});if(r.ok){NET={k:r.k,m:r.m,tl:r.tl,bl:r.bl,g:r.g,r:null,q:qn||0};lobby()}else $('rmsg').textContent=errText(r.err)}catch(e){$('rmsg').textContent=errText(e)}b.disabled=false}
$('rmk').onclick=()=>enter({a:'rmk',m:S.play,tl:S.tl,bl:S.bl},$('rmk'),packQ(S.rsm?S.rq:null));
$('rjn').onclick=()=>{const k=$('rk').value.trim();if(!/^\d{4}$/.test(k)){$('rmsg').textContent='4けたのコードを入れてください。';return}enter({a:'rjn',k},$('rjn'))};
function lobby(){G=null;QS=null;hideBattle();page('lob');$('lt').textContent=NET.m==='v'?'対戦の部屋':'協力の部屋';$('lk').textContent=NET.k;lobInfo();$('lpl').innerHTML='';$('lgo').hidden=true;$('lw').textContent='';poll()}
$('lq').onclick=()=>{const k=NET&&NET.k;stopNet();if(k)api({a:'rlv',k,p:PID}).catch(()=>{});page('home')};
function stopNet(){if(NET){clearTimeout(NET.t);NET=null}}
$('lgo').onclick=async()=>{$('lgo').disabled=true;$('lw').textContent='はじめます…';try{const r=await api({a:'rgo',k:NET.k,p:PID});if(!r.ok&&NET)$('lw').textContent=errText(r.err)}catch(e){$('lw').textContent=errText(e)}$('lgo').disabled=false;if(NET&&!NET.busy)poll()};
/** 自分のようすを送り、みんなのようすを受け取る。返事が遅いときは間かくを広げる */
async function poll(){if(!NET||NET.busy)return;clearTimeout(NET.t);const me=NET,t0=performance.now();me.busy=1;let w=2500;
 const d=G&&G.net?{td:Math.round(G.td*10)/10,got:Math.round(G.got*10)/10,hp:Math.round(G.hp*10)/10,n:G.ok+G.seen,sk:G.sk,w:G.lastSk||'',fin:G.fin}:me.q?{hp:me.q}:{};
 try{const r=await api({a:'rpl',k:me.k,p:PID,g:me.g,d});if(NET!==me)return;if(!r.ok){if(r.err==='none'||r.err==='out')return netLost(errText(r.err));throw 0}me.fail=0;const rt=performance.now()-t0;w=clamp(rt*1.5,2000,9000);me.rt=rt;onNet(r,rt)}
 catch(e){if(NET!==me)return;if(e)console.error(e);me.fail=(me.fail||0)+1;if(!G)$('lw').textContent=ERR.net;else if(me.fail>=5&&!G.net.over)return netLost('通信が切れました。')}
 finally{me.busy=0}
 if(NET===me){if(G&&G.fin)w=Math.min(w,2000);if(G&&G.fin===2&&!me.told){me.told=1;w=50}clearTimeout(me.t);if(G&&G.ph==='end'&&performance.now()-G.endT>30000)return;me.t=setTimeout(poll,w*(.9+Math.random()*.2))}}
function netLost(t){if(G&&G.net&&!G.net.over){G.net.over=1;finish(2,t);stopNet()}else if(!G){stopNet();page('home');openRoom();$('rmsg').textContent=t}}
function onNet(r,rt){NET.r=r;
 if(!G||!G.net){NET.g=r.g;if(!NET.q&&r.st!=='run'){const h=r.pl.map(p=>p.hp).find(x=>x>0&&unpackQ(x));if(h){NET.q=h;lobInfo()}}if(r.st==='run')return startNet(r,rt);
  const ps=r.pl.filter(p=>!p.gone);$('lpl').innerHTML=ps.map(p=>`<div><canvas width="240" height="240"></canvas>${esc(CH[p.f]?.n||'')}${p===r.pl[r.i]?'<br>（自分）':''}</div>`).join('');[...$('lpl').querySelectorAll('canvas')].forEach((c,i)=>thumb(c,CH[ps[i].f]||CH[0],false,ps[i].c));
  $('lgo').hidden=r.i!==0||ps.length<2;$('lw').textContent=ps.length<2?'友達にコードを伝えてください。':r.i===0?'みんながそろったら「はじめる」をおしてください。':'部屋を作った人が始めるのを待っています…';return}
 if(r.g!==G.net.g)return;const n=G.net,others=r.pl.filter((_,i)=>i!==n.i);G.others=others;
 if(G.kind==='v'){const o=others[0];if(!o)return;const inc=o.td-G.got;if(inc>.05&&G.fin<2){G.got=o.td;hurt(inc,o.sk>G.osk)}
  if(o.sk>G.osk){G.osk=o.sk;const w=wz(o.w);if(w){G.c.aura=1;G.c.ac=w.fx==='rainbow'?'#ffe14a':w.fx;if(G.ph!=='zero')say(`<small>相手の必殺技「${esc(w.n)}」</small>`,1.4)}}
  netHp();bars();if(G.fin<2)endCheck();if(o.fin&&G.ph!=='zero'&&G.ph!=='end')zero();
  /* 両方が止まり、最後のダメージまで受け取ってから、残りの体力で決める */
  if(G.fin===1&&(o.fin||o.gone)){G.fin=2;n.h=Math.max(0,G.hp)}
  if(G.fin===2&&(o.fin===2||o.gone||performance.now()>n.dead)&&!n.over){n.over=1;const a=Math.max(0,G.hp),b=o.gone&&o.fin<2?-1:Math.max(0,o.hp),A=a/G.max,B=b/G.max;finish(Math.abs(A-B)<.005?2:A>B?1:0,o.gone&&o.fin<2?'相手の通信が切れました。':'')}}
 else{netHp();bars();if(G.ehp<=0&&!n.over){n.over=1;G.fin=2;finish(1)}
  else if(G.fin&&!n.over&&(others.every(o=>o.fin||o.gone)||performance.now()>n.dead)){n.over=1;G.fin=2;finish(0)}}}
/** 相手（ボス）の残りの体力。まだ届いていない自分のこうげきも引いて見せる */
function netHp(){const os=G.others||[];if(G.kind==='v'){const o=os[0];G.ehp=o&&o.hp>=0?o.hp-(G.td-o.got):G.emax-G.td}else G.ehp=G.emax-G.td-os.reduce((a,o)=>a+o.td,0)}
function startNet(r,rt){const rq=NET.q&&unpackQ(NET.q);QS=rq&&rq.all?rq.k:null;const me=r.pl[r.i],os=r.pl.filter((_,i)=>i!==r.i),m=NET.tl/60;
 G=newG({kind:NET.m,td:0,got:0,sk:0,osk:0,fin:0,others:os,net:{g:r.g,i:r.i}});ALOG.log('anzan-fighters',NET.m==='v'?'対戦':'協力',setName());G.p=actor(CH[S.ch],wear());
 if(NET.m==='v'){G.max=G.hp=G.emax=G.ehp=Math.round(40*m);G.c=actor(CH[os[0].f]||CH[0],os[0].c)}
 else{G.emax=G.ehp=Math.round([42,50,58][NET.bl-1]*m*r.pl.length);G.c=actor(BOSS,[]);G.mates=os.map(o=>actor(CH[o.f]||CH[0],o.c));G.bat=14}
 G.left=NET.tl;G.cd=Math.max(.7,(r.wait-rt/2)/1000);if(r.wait<0)G.left=Math.max(5,NET.tl+r.wait/1000);openBattle();$('cn').textContent=NET.m==='v'?G.c.ch.n:BOSS.n}
function zero(){if(G.ph==='zero'||G.ph==='end')return;G.ph='zero';G.fin=1;G.net.dead=performance.now()+20000;$('card').hidden=$('panel').hidden=true;$('msg').innerHTML='そこまで！<small>結果を集めています…</small>';G.mt=0;if(!NET.busy)poll()}

/* ===== 結果 ===== */
function grew(){const l=[],c=[...new Map(G.can.map(q=>[q.q,q])).values()];if(c.length)l.push('できるようになった問題：'+c.slice(0,4).map(q=>html(q.q)).join('、')+(c.length>4?' ほか':''));
 const u=[...G.up].filter(x=>x[1]>0).map(x=>U.find(y=>y.id===x[0]).n);if(u.length)l.push(`「${u.slice(0,2).map(esc).join('」「')}」で、むずかしい数にも進みました！`);
 const n=G.ok+G.seen;if(!l.length)l.push(n?`${n}問 さいごまで解きました！`:'つぎは1問から始めよう！');return l.join('<br>')}
/** w：1 勝ち、0 負け、2 ひきわけ・とちゅうで終わり */
function finish(w,note=''){if(G.ph==='end')return;G.ph='end';G.endT=performance.now();ptKeep();LEFT=G.redo;const n=G.ok+G.seen,k=G.kind,st=stats(),time=G.now-G.t0;w===1?SE.win():SE.lose();
 st.q=(st.q||0)+n;st.can=(st.can||0)+G.can.length;st.combo=Math.max(st.combo,G.maxc);let nb='';
 if(k==='s'){if(!S.lv)store.set('af',clamp(AF()*(w?.94:1.25),.9,2.4));if(w){st.w++;const key=selKey()+'-'+S.lv,best=store.get('best',{});st.wl[key]=(st.wl[key]||0)+1;if(S.lv&&(!best[key]||time<best[key])){best[key]=Math.round(time);store.set('best',best);nb=`レベル${S.lv}の最速勝利の新記録！ ${mmss(time)}<br>`}}}
 else if(w===1)st[k==='v'?'v':'b']=(st[k==='v'?'v':'b']||0)+1;
 store.set('stats',st);
 const gx=G.ok*10+G.seen*5+G.can.length*15+G.maxc*3+(w===1?40+(k==='s'?S.lv*12:20):30),b0=XP,nw=REW.filter(c=>c.xp>b0&&c.xp<=b0+gx);XP+=gx;grant();const cx=coinX(rankOf(b0),k==='s'?S.lv:0,w===1,CH[S.ch]),cn=coinsOf(n,cur(),cx);COIN+=cn;save();
 $('rt').textContent=k==='c'?(w===1?'ボスをたおした！':'タイムアップ！'):w===1?'かち！':w===2?'ひきわけ':'ナイスファイト！';if(note&&w===2)$('rt').textContent='おわり';
 $('rs').textContent=(note?note+'　':'')+(k==='s'?`${G.c.ch.n}（${lvName()}）との勝負`:k==='v'?`${G.c.ch.n}との対戦　のこり体力 ${Math.max(0,Math.ceil(G.hp))} 対 ${Math.max(0,Math.ceil(G.ehp))}`:`${G.mates.length+1}人で協力　ボスの体力 のこり${clamp(Math.ceil(100*G.ehp/G.emax),0,100)}%`)+'　'+setName();
 $('rst').innerHTML=tiles([['といた問題',n+'問'],['できるようになった',G.can.length+'問'],['最高連続正解',G.maxc+'問'],[cx!==1?`コイン（${x1(cx)}倍）`:'コイン','＋'+cn+'まい'],...(k==='c'?[['みんなで といた',n+(G.others||[]).reduce((a,o)=>a+o.n,0)+'問']]:[])]);
 $('rgw').innerHTML=nb+grew();$('rxp').textContent=`けいけんち ＋${gx}`;$('rxb').style.width=xpPct()+'%';const nx=nextUnlock();$('rxn').textContent=nxText(nx);
 $('unl').hidden=!nw.length;if(nw.length){const u=nw[nw.length-1];$('unl').innerHTML=`${u.coin?'<i class="coin" style="font-size:60px"></i>':'<canvas width="260" height="260" style="width:130px;height:130px"></canvas>'}<br>${u.coin?`ランク${u.rk}のごほうび コイン${u.coin}まいを もらった！`:u.rk?`ランク${u.rk}のごほうび「${esc(u.n)}」を もらった！`:`「${esc(u.n)}」が なかまになった！`}${nw.length>1?`（ほか${nw.length-1}つ）`:''}`;u.coin||(u.rk?thumb($('unl').firstChild,CH[S.ch],false,[{id:u.id,s:1}]):thumb($('unl').firstChild,u));setTimeout(SE.up,900)}
 $('rsent').textContent='';
 if(n){const av=G.times.length?G.times.reduce((a,b)=>a+b,0)/G.times.length:0;LOG=[...LOG,{i:rid(),t:Math.round(Date.now()/1000),m:k,u:setName(),w,n:Math.min(500,n),o:Math.min(500,G.ok),x:Math.min(999,G.ng),c:Math.min(500,G.can.length),av:Math.min(999,Math.round(av*10)/10)}].slice(-LOGMAX);store.set('log',LOG)}
 const g0=G;setTimeout(()=>{if(G!==g0)return;hideBattle();page('res');$('again').focus()},calm?200:1500)}
function hideBattle(){$('hud').hidden=$('panel').hidden=$('card').hidden=true;$('msg').textContent=''}
/** もう一回：友達とのときは、同じ部屋の待ち合わせにもどる */
$('again').onclick=async()=>{if(!G||G.kind==='s')return startSolo();if(!NET){goHome();return openRoom()}
 const k=NET.k,b=$('again');b.disabled=true;$('rsent').textContent='部屋にもどっています…';clearTimeout(NET.t);const me=NET;
 for(let i=0;i<8;i++){if(NET!==me)break;try{if(!me.busy)await api({a:'rpl',k,p:PID,g:me.g,d:{td:G.td,got:G.got,hp:G.hp,n:G.ok+G.seen,sk:G.sk,w:G.lastSk||'',fin:2}});const r=await api({a:'rjn',k,p:PID,l:look()});if(NET!==me)break;if(r.ok&&r.g!==G.net.g){NET={k:r.k,m:r.m,tl:r.tl,bl:r.bl,g:r.g,r:null,q:me.q};b.disabled=false;return lobby()}if(!r.ok&&!['busy'].includes(r.err)){$('rsent').textContent=errText(r.err);break}}catch{}await new Promise(f=>setTimeout(f,2500))}
 b.disabled=false;if(NET===me)$('rsent').textContent='まだもどれません。少し待って、もう一度おしてください。'};
function goHome(){ptKeep();stopNet();G=null;paused=false;hideBattle();page('home')}
$('bye').onclick=$('quit').onclick=goHome;
function pause(v){if(!G||G.ph==='end'||!$('ren').hidden)return;$('stop').hidden=!v;paused=v&&G.kind==='s';if(v)$('cont').focus()}
$('pause').onclick=()=>pause(true);$('cont').onclick=()=>pause(false);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&G.ph!=='end'&&G.kind==='s')pause(true)});

/* ===== 絵 ===== */
const BOSS={n:'ナゾトキ大まおう',k:'ボス',c:'#7b3fe4',b:'#d9c6ff',ear:'horn2',acc:'crown',ac:'#ffd23f',mouth:'teeth',tail:'dragon',fx:'#ff4f8b',mv:''};
const cv=$('cv'),g=cv.getContext('2d');let W=1,H=1,parts=[],T=0,shake=0;
const fit=()=>{const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=Math.max(1,r.width);H=Math.max(1,r.height);cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)};
new ResizeObserver(fit).observe($('arena'));fit();
const ST={s:{a:'#2f7bff',b:'#bfe6ff',h:'#4fbf73',f:'#ffd88a',l:'#f3b95c',s:'#fff6b0'},v:{a:'#4a2ab8',b:'#ff9fd0',h:'#3a2386',f:'#8f7bf0',l:'#6a5bd0',s:'#ffe7a3'},c:{a:'#8f1f3a',b:'#ffb347',h:'#4a1830',f:'#ffb04a',l:'#e07f2c',s:'#fff1a8'}};
function bg(){const st=ST[G?G.kind:S.play],gy=H*.7,gr=g.createLinearGradient(0,0,0,gy);gr.addColorStop(0,st.a);gr.addColorStop(1,st.b);g.fillStyle=gr;g.fillRect(0,0,W,gy+1);
 g.save();g.translate(W/2,gy*.95);g.globalAlpha=.16;g.fillStyle='#fff';g.rotate(calm?0:T*.05);for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,0);g.lineTo(-W*.08,-W*1.2);g.lineTo(W*.08,-W*1.2);g.fill()}g.restore();
 g.beginPath();g.arc(W*.5,gy*.6,Math.min(W,H)*.2,0,7);g.fillStyle=st.s;g.fill();
 g.fillStyle=st.h;g.beginPath();g.moveTo(0,gy);for(let i=0;i<=10;i++)g.quadraticCurveTo(W*(i-.5)/10,gy-H*(.1+.06*Math.sin(i*2.3)),W*i/10,gy-H*.04);g.lineTo(W,gy+1);g.fill();
 g.fillStyle=st.f;g.fillRect(0,gy,W,H-gy);g.strokeStyle=st.l;g.lineWidth=3;for(let i=-6;i<=6;i++){g.beginPath();g.moveTo(W/2+i*W*.05,gy);g.lineTo(W/2+i*W*.22,H);g.stroke()}for(let i=1;i<4;i++){const y=gy+(H-gy)*i*i/16;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}}
function pos(P){const side=P===G.c?1:0,big=side&&G.kind==='c',s=Math.min(H*.2,W*.13)*(big?1.6:1),dir=side?-1:1,ax=P.a>=0?Math.sin(Math.min(1,P.a)*Math.PI)*W*.36:0;return{x:(side?W*(big?.72:.76):W*.24)+dir*ax-dir*P.kb*s*.35,y:H*.88-s*.9,s,dir}}
function body(P,p,T2){g.save();g.translate(p.x,p.y+Math.sin(T2*3)*p.s*.03);g.fillStyle='rgba(23,19,31,.3)';g.beginPath();g.ellipse(0,p.s*.98,p.s*.55,p.s*.12,0,0,7);g.fill();
 if(P.aura>0){g.globalAlpha=Math.min(1,P.aura)*.55;g.fillStyle=P.ac;g.beginPath();g.ellipse(0,0,p.s*(1.1+.15*Math.sin(T*20)),p.s*1.35,0,0,7);g.fill();g.globalAlpha=1}
 g.scale(p.dir*p.s,p.s);if(P.hit>0&&!calm)g.rotate(-P.hit*.25);if(P.hit>.3&&!calm&&Math.floor(T*24)%2)g.globalAlpha=.45;drawF(g,P.ch,T2,false,P.cs);g.restore()}
function burst(x,y,n,col,big){for(let i=0;i<n;i++){const a=Math.random()*7,v=(80+Math.random()*320)*(big?1.4:1),c=col==='rainbow'?pick(['#ff5d8f','#ffb21f','#ffe14f','#4fd27a','#4fb2ff','#9a6bff']):pick([col,'#fff','#ffe14a']);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,l:.5+Math.random()*.5,r:3+Math.random()*(big?10:6),c,a})}}
function num(P,v,c='#fff'){const p=pos(P);G.fx.push({x:p.x,y:p.y-p.s*1.2,t:0,v,c})}
let prev=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-prev)/1000);
 /* 友達とのときは、画面がかくれていても時計を進める */
 if(G&&G.net&&now-prev>50)dt=Math.min(30,(now-prev)/1000);prev=now;if(paused)dt=0;T+=Math.min(dt,.05);
 if(G)tick(dt);if(G||!$('home').hidden||!$('lob').hidden||!$('res').hidden)draw(dt)}
function tick(dt){G.now+=dt;if(G.mt>0&&(G.mt-=dt)<=0&&G.ph!=='count')$('msg').textContent='';
 if(G.ph==='count'){G.cd-=dt;const c=Math.ceil(G.cd-.6),m=G.cd>.6?(c>3?'もうすぐ！':String(c)):'ファイト！';if($('msg').textContent!==m){$('msg').textContent=m;m==='ファイト！'?SE.go():SE.count()}if(G.cd<=0){G.t0=G.now;G.mt=.5;nextQ()}}
 else if(G.ph==='next'&&G.now>=G.nx){if(G.kind==='s'&&G.ehp<=0)finish(1);else nextQ()}
 if(G.ph==='q'&&dt)ptTick(dt);
 waitTick();if(G.ph==='q'){hintTick();if($('ans').className&&G.lock<=G.now)$('ans').className='';if(G.kind==='s'&&G.now>=G.cpu.at)cpuTurn()}
 if(G.ph!=='end'&&G.ph!=='count'){let s=G.now-G.t0;if(G.net){s=Math.max(0,G.left-s);if(s<=0)zero();
   if(G.kind==='c'&&G.ph!=='zero'&&(G.bat-=dt)<=0){G.bat=12+Math.random()*4;if(!G.tired){hurt(12);bars();endCheck()}}}$('clock').textContent=mmss(G.net?Math.ceil(s):s)}
 else if(G.ph==='count')$('clock').textContent=mmss(G.net?G.left:0);
 for(const w of G.sw){w.t+=dt;w.A.a=w.t/.5;if(!w.done&&w.t>=.25){w.done=1;w.B.hit=1;w.B.kb=1;const p=pos(w.B);burst(p.x,p.y-p.s*.3,w.sp?60:26,w.fx,w.sp);num(w.B,String(Math.max(1,Math.round(w.d))));shake=w.sp?.35:.18;w.sp?SE.big():SE.hit();if(w.B===G.p)SE.ouch()}if(w.t>=.5)w.A.a=-1}
 G.sw=G.sw.filter(w=>w.t<.5);for(const P of[G.p,G.c]){P.hit=Math.max(0,P.hit-dt*2.5);P.kb=Math.max(0,P.kb-dt*3);P.aura=Math.max(0,P.aura-dt*.8)}}
function draw(dt){g.save();if(shake>0){if(!calm)g.translate((Math.random()-.5)*14*shake,(Math.random()-.5)*14*shake);shake-=dt}bg();
 if(!G){if(!$('home').hidden){const r=$('mid').getBoundingClientRect(),t=$('mid').children[0].getBoundingClientRect().bottom,b=$('who').getBoundingClientRect().top,s=Math.max(30,Math.min(r.width*.42,(b-t)/2.9));g.save();g.translate(r.left+r.width/2,b-s*1.05+Math.sin(T*2.4)*s*.03);g.fillStyle='rgba(23,19,31,.3)';g.beginPath();g.ellipse(0,s*.98,s*.6,s*.12,0,0,7);g.fill();g.scale(s,s);drawF(g,CH[S.ch],T,false,wear());g.restore()}}
 else if(G.ph!=='end'||$('res').hidden){G.mates.forEach((m,i)=>{const s=Math.min(H*.11,W*.075);body(m,{x:W*(.08+.085*(i%5)),y:H*.8-s*.9-(i%2)*s*.5,s,dir:1},T+i)});
  const a=G.sw[0];for(const P of a&&a.A===G.p?[G.c,G.p]:[G.p,G.c])body(P,pos(P),T+(P===G.c?1.3:0));
  if(a&&a.sp&&a.t>.15){const p=pos(a.A),q=pos(a.B),cs=a.fx==='rainbow'?['#ff5d8f','#ffb21f','#ffe14f','#4fd27a','#4fb2ff']:[a.fx,'#fff'];g.save();g.globalAlpha=Math.max(0,1.2-a.t*2.4);g.lineCap='round';cs.forEach((c,i)=>{g.strokeStyle=c;g.lineWidth=(cs.length-i)*p.s*.12;g.beginPath();g.moveTo(p.x,p.y-p.s*.3);g.lineTo(q.x,q.y-q.s*.3);g.stroke()});g.restore()}
  G.fx=G.fx.filter(f=>(f.t+=dt)<1);for(const f of G.fx){g.save();g.globalAlpha=1-f.t;g.font=`400 ${Math.max(24,H*.07)}px "Dela Gothic One",sans-serif`;g.textAlign='center';g.lineWidth=7;g.strokeStyle=INK;g.fillStyle=f.c;g.strokeText(f.v,f.x,f.y-f.t*50);g.fillText(f.v,f.x,f.y-f.t*50);g.restore()}}
 parts=parts.filter(p=>(p.l-=dt)>0);for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=600*dt;g.save();g.translate(p.x,p.y);g.rotate(p.a+T*5);g.globalAlpha=Math.min(1,p.l*3);g.fillStyle=p.c;g.fillRect(-p.r/2,-p.r/2,p.r,p.r*.7);g.restore()}g.restore()}

grant();save();if(!CH[S.ch]||!unlocked(S.ch))S.ch=0;EQ=EQ.filter(id=>WO[id]);if(EQ.length<2)EQ=['a0','h0'];
page('home');const route=()=>{if(location.hash==='#sensei'&&!G)openTea()};route();addEventListener('hashchange',route);requestAnimationFrame(frame);
