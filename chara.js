/* キャラクターとコスチュームの絵（ガチャのキャラは chara2.js） */
/* ===== ファイター ===== */
const CH=[
{n:'ミケマル',k:'ねこにんじゃ',c:'#ff9b3d',b:'#fff1dc',ear:'cat',acc:'band',ac:'#e53950',mouth:'cat',tail:'cat',fx:'#ff4f8b',mv:'ネコぎりスラッシュ',xp:0},
{n:'カブトン',k:'カブトムシロボ',c:'#3e4fb8',b:'#9fb3ff',ear:'beetle',acc:'visor',ac:'#7cf2ff',mouth:'none',fx:'#3fe0ff',mv:'ツノドリル',xp:0},
{n:'ペンタ',k:'ペンギンナイト',c:'#2a3566',b:'#ffffff',ear:'none',acc:'helmet',ac:'#cdd6ea',mouth:'beak',fx:'#8fe3ff',mv:'アイスランス',xp:150},
{n:'ガブリン',k:'サメ',c:'#4aa3df',b:'#e6f6ff',ear:'fin',acc:'none',mouth:'teeth',tail:'fish',fx:'#2ee0d0',mv:'ガブガブウェーブ',xp:400},
{n:'ピョンスター',k:'うちゅうウサギ',c:'#9a6bff',b:'#f3ecff',ear:'bunny',acc:'star',ac:'#ffd23f',mouth:'smile',fx:'#ffd23f',mv:'スターキック',xp:800},
{n:'ゴリキング',k:'ゴリラのおうさま',c:'#6a5850',b:'#d6b49a',ear:'bear',acc:'crown',ac:'#ffd23f',mouth:'smile',fx:'#ff8a1f',mv:'キングパンチ',xp:1300},
{n:'ドラッチ',k:'ちびドラゴン',c:'#3cb371',b:'#ffe9a8',ear:'horn2',acc:'wings',ac:'#2b8a52',mouth:'teeth',tail:'dragon',fx:'#ff6a2b',mv:'ファイアブレス',xp:2000},
{n:'フワリ',k:'おばけ',c:'#f1edff',b:'#ffffff',ear:'none',acc:'none',mouth:'smile',ghost:1,fx:'#b98cff',mv:'ゴーストブースト',xp:2900},
{n:'ライガ',k:'かみなりオオカミ',c:'#ffcc33',b:'#fff7d6',ear:'wolf',acc:'bolt',ac:'#3b6cff',mouth:'teeth',tail:'wolf',fx:'#4fd2ff',mv:'サンダーファング',xp:4000},
{n:'ギアボ',k:'スーパーロボ',c:'#b9c2d6',b:'#e8ecf5',ear:'antenna',acc:'visor',ac:'#ff4f8b',mouth:'none',fx:'#ff4f8b',mv:'ロケットパンチ',xp:5500},
{n:'ユニコ',k:'にじのユニコーン',c:'#ffd0ea',b:'#ffffff',ear:'unihorn',acc:'mane',mouth:'smile',fx:'rainbow',mv:'レインボービーム',xp:7500},
{n:'フレア',k:'ほのおのとり',c:'#ff6a2b',b:'#ffd23f',ear:'crest',acc:'flame',mouth:'beak',fx:'#ffb21f',mv:'フェニックスバースト',xp:10000}];
const INK='#1d1446';
/* cs：つけているコスチューム [{id,s}]。s は進化の段階（1〜3） */
function drawF(g,ch,T,silhouette,cs=[]){
 const cos=cs.map(x=>({c:COS.find(y=>y.id===x.id),s:x.s})).filter(x=>x.c);
 if(cos.some(x=>x.c.t==='head')&&['crown','star','helmet'].includes(ch.acc))ch={...ch,acc:'none'};
 const C=ch.c,B=ch.b;
 const st=(w=.06)=>{if(w){g.lineWidth=w;g.strokeStyle=INK;g.lineJoin='round';g.lineCap='round';g.stroke()}};
 const el=(x,y,a,b,c,w=.06,r=0)=>{g.beginPath();g.ellipse(x,y,a,b,r,0,7);if(c){g.fillStyle=c;g.fill()}st(w)};
 const po=(c,p,w=.06)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(c){g.fillStyle=c;g.fill()}st(w)};
 const cv=(c,w,pts)=>{g.beginPath();g.moveTo(...pts[0]);g.quadraticCurveTo(...pts[1],...pts[2]);g.lineCap='round';g.lineWidth=w+.12;g.strokeStyle=INK;g.stroke();g.lineWidth=w;g.strokeStyle=c;g.stroke()};
 const fl=Math.sin(T*6)*.05,L=ch.l||C;
 const headP=()=>{g.beginPath();if(ch.hs==='tri'){g.moveTo(-.16,-.98);g.quadraticCurveTo(0,-1.16,.16,-.98);g.lineTo(.68,-.12);g.quadraticCurveTo(.8,.24,.46,.28);g.lineTo(-.46,.28);g.quadraticCurveTo(-.8,.24,-.68,-.12);g.closePath()}else g.ellipse(0,-.3,.64,.58,0,0,7)};
 const clip=(p,f)=>{g.save();p();g.clip();f();g.restore()};
 const h={g,el,po,cv,st,T,fl,C,B,clipH:f=>clip(headP,f),clipB:f=>clip(()=>{g.beginPath();g.ellipse(0,.45,.48,.44,0,0,7)},f)};
 g.save();
 if(ch.au){const G=ch.au.map(c=>{const q=g.createRadialGradient(0,-.1,.5,0,-.1,1.62);q.addColorStop(0,c);q.addColorStop(1,c+'00');return q});for(let i=0;i<12;i++){const a=T*.4+i*Math.PI/6,q=1.62;g.beginPath();g.moveTo(0,-.1);g.lineTo(Math.cos(a-.13)*q,-.1+Math.sin(a-.13)*q);g.lineTo(Math.cos(a+.13)*q,-.1+Math.sin(a+.13)*q);g.closePath();g.globalAlpha=.6+.2*Math.sin(T*3+i);g.fillStyle=G[i%2];g.fill()}g.globalAlpha=1}
 /* うしろ */
 cos.forEach(x=>{if(x.c.back)x.c.back({g,el,po,cv,st,T,fl,s:x.s})});
 if(ch.bk)ch.bk(h);
 if(ch.acc==='flame'){for(let i=0;i<7;i++){const a=-Math.PI*.95+i*Math.PI*.15,r=1.15+Math.sin(T*8+i)*.1;po(i%2?'#ffd23f':'#ff8a1f',[[Math.cos(a-.2)*.6,Math.sin(a-.2)*.6+.1],[Math.cos(a)*r,Math.sin(a)*r+.1],[Math.cos(a+.2)*.6,Math.sin(a+.2)*.6+.1]],0)}}
 if(ch.acc==='wings'){for(const s of[-1,1]){g.save();g.translate(-.25,.15);g.scale(1,1+s*0);po(ch.ac,[[0,0],[-.85,-.65+fl],[-.7,-.2],[-.95,-.05+fl],[-.55,.15],[-.7,.35],[-.1,.3]]);g.restore();break}}
 if(ch.tail==='cat')cv(C,.16,[[-.42,.62],[-.95,.55],[-.85,-.05+fl]]);
 if(ch.tail==='fish')po(C,[[-.4,.55],[-1.0,.2+fl],[-.85,.6],[-1.0,.95-fl]]);
 if(ch.tail==='dragon'){cv(C,.2,[[-.4,.65],[-.9,.8],[-1.05,.35+fl]]);po(ch.ac,[[-1.12,.3+fl],[-1.0,.12+fl],[-.95,.38+fl]],.04)}
 if(ch.tail==='wolf')el(-.72,.45,.42,.17,C,.06,-.6+fl);
 /* あし */
 if(!ch.ghost&&ch.legs!==0){el(-.24,.9,.2,.12,L);el(.26,.9,.2,.12,L)}
 /* からだ */
 if(ch.ghost){g.beginPath();g.moveTo(-.55,.2);g.lineTo(-.55,.75);for(let i=0;i<4;i++){const x=-.55+i*.275;g.quadraticCurveTo(x+.07,.95+Math.sin(T*5+i)*.05,x+.14,.78);g.quadraticCurveTo(x+.2,.95-Math.sin(T*5+i)*.05,x+.275,.75)}g.lineTo(.55,.2);g.closePath();g.fillStyle=C;g.fill();st()}
 else if(!ch.noB)el(0,.45,.5,.46,C);
 if(!ch.noB)el(.08,.5,.3,.3,B,0);
 if(ch.bd)ch.bd(h);
 /* うで */
 if(ch.arms!==0)el(-.48,.42,.15,.15,L);
 /* みみ・つの */
 const e=ch.ear;
 if(e==='cat'){po(C,[[-.55,-.5],[-.45,-1.08],[-.12,-.82]]);po(C,[[.14,-.84],[.46,-1.08],[.58,-.5]]);po('#ff9fb6',[[-.46,-.62],[-.42,-.93],[-.24,-.8]],0);po('#ff9fb6',[[.26,-.8],[.44,-.93],[.48,-.62]],0)}
 if(e==='bunny'){el(-.22,-1.18,.13,.42,C,.06,-.15);el(.22,-1.2,.13,.42,C,.06,.15);el(-.22,-1.16,.06,.3,'#ffc2e0',0,-.15);el(.22,-1.18,.06,.3,'#ffc2e0',0,.15)}
 if(e==='bear'){el(-.46,-.78,.17,.17,C);el(.46,-.78,.17,.17,C)}
 if(e==='wolf'){po(C,[[-.55,-.45],[-.5,-1.2],[-.15,-.85]]);po(C,[[.12,-.86],[.5,-1.2],[.58,-.45]])}
 if(e==='fin')po(C,[[-.25,-.82],[.05,-1.35],[.32,-.8]]);
 if(e==='horn2'){po('#fff3c4',[[-.38,-.8],[-.45,-1.15],[-.2,-.86]]);po('#fff3c4',[[.18,-.86],[.42,-1.15],[.36,-.8]])}
 if(e==='beetle'){g.beginPath();g.moveTo(-.05,-.8);g.quadraticCurveTo(.0,-1.35,.45,-1.45);g.quadraticCurveTo(.3,-1.2,.42,-1.05);g.quadraticCurveTo(.28,-1.1,.2,-.8);g.closePath();g.fillStyle='#2a3480';g.fill();st()}
 if(e==='unihorn'){po('#ffd23f',[[.02,-.84],[.32,-1.55],[.26,-.82]]);for(let i=1;i<4;i++){g.beginPath();g.moveTo(.06+i*.06,-.84-i*.17);g.lineTo(.24+i*.02,-.88-i*.17);g.lineWidth=.03;g.strokeStyle=INK;g.stroke()}}
 if(e==='antenna'){g.beginPath();g.moveTo(.1,-.88);g.lineTo(.2,-1.25);g.lineWidth=.06;g.strokeStyle=INK;g.stroke();el(.2,-1.3,.09,.09,ch.ac)}
 if(e==='crest')for(let i=0;i<3;i++)po(i===1?'#ffd23f':C,[[-.15+i*.15,-.86],[-.25+i*.2,-1.3+(i===1?-.1:0)+fl],[.0+i*.15,-.86]]);
 if(ch.acc==='mane'){const cs=['#ff5d8f','#ffb21f','#ffe14f','#4fd27a','#4fb2ff','#9a6bff'];cs.forEach((c,i)=>el(-.5+i*.02,-.5+i*.17,.2,.14,c,.04,-.4))}
 if(ch.hd)ch.hd(h);
 /* あたま */
 if(ch.hs){headP();g.fillStyle=C;g.fill();st()}else el(0,-.3,.66,.6,C);
 if(ch.fc)ch.fc(h);
 if(ch.acc==='helmet'){g.save();g.beginPath();g.ellipse(0,-.3,.63,.57,0,0,7);g.clip();g.fillStyle=ch.ac;g.fillRect(-.7,-.95,1.4,.38);g.fillRect(.02,-.6,.1,.3);g.restore();po('#e53950',[[-.1,-.88],[-.45,-1.25+fl],[.15,-.9]],.05)}
 if(ch.acc==='band'){g.save();g.beginPath();g.ellipse(0,-.3,.63,.57,0,0,7);g.clip();g.fillStyle=ch.ac;g.fillRect(-.7,-.66,1.4,.15);g.restore();po(ch.ac,[[-.6,-.6],[-.98,-.72+fl],[-.92,-.5+fl]],.05);po(ch.ac,[[-.6,-.56],[-.95,-.35-fl],[-.82,-.3-fl]],.05)}
 if(ch.ear==='fin'||ch.ear==='horn2'||ch.tail==='fish'){el(.18,-.05,.36,.2,B,0)}
 if(ch.ear==='bear')el(.2,-.12,.38,.3,B,0);
 if(ch.ear==='wolf')el(.32,-.1,.3,.2,B,0);
 /* め */
 const blink=(T%3.7)<.12;
 if(ch.acc==='visor'){g.beginPath();g.roundRect?g.roundRect(-.38,-.48,1.02,.32,.14):g.rect(-.38,-.48,1.02,.32);g.fillStyle='#1b1f4a';g.fill();st();g.fillStyle=ch.ac;g.fillRect(.0,-.38,.18,.1);g.fillRect(.34,-.38,.18,.1)}
 else for(const[x,r]of[[.06,1],[.4,.85]]){if(blink){g.beginPath();g.moveTo(x-.1*r,-.32);g.lineTo(x+.1*r,-.32);g.lineWidth=.05;g.strokeStyle=INK;g.stroke();continue}el(x,-.32,.13*r,.17*r,'#fff',.05);el(x+.04,-.3,.075*r,.105*r,INK,0);el(x+.01,-.36,.03*r,.04*r,'#fff',0)}
 if(ch.ear==='cat'||ch.ear==='bunny'||ch.ghost){el(-.12,-.1,.08,.05,'#ff9fb6',0);el(.55,-.12,.06,.04,'#ff9fb6',0)}
 /* くち */
 const m=ch.mouth;
 if(m==='cat'){g.beginPath();g.arc(.2,-.12,.07,.2,Math.PI-.2);g.arc(.34,-.12,.07,.2,Math.PI-.2);g.lineWidth=.04;g.strokeStyle=INK;g.stroke()}
 if(m==='smile'){g.beginPath();g.arc(.25,-.14,.1,.2,Math.PI-.2);g.lineWidth=.05;g.strokeStyle=INK;g.stroke()}
 if(m==='teeth'){po(INK,[[.08,-.12],[.5,-.12],[.4,0],[.16,0]],.03);for(let i=0;i<3;i++)po('#fff',[[.12+i*.12,-.12],[.22+i*.12,-.12],[.17+i*.12,-.05]],0)}
 if(m==='beak')po('#ffb21f',[[.45,-.24],[.82,-.15],[.45,-.06]]);
 /* まえの飾り */
 if(ch.hat&&!cos.some(x=>x.c.t==='head'))ch.hat(h);
 if(ch.fr)ch.fr(h);
 if(ch.acc==='crown')po(ch.ac,[[-.32,-.78],[-.36,-1.12],[-.18,-.95],[0,-1.18],[.18,-.95],[.36,-1.12],[.32,-.78]]);
 if(ch.acc==='star'){const s=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?.07:.17;s.push([.16+Math.cos(a)*r,-.68+Math.sin(a)*r])}po(ch.ac,s,.04)}
 if(ch.acc==='bolt')po(ch.ac,[[.12,-.82],[.0,-.62],[.1,-.62],[.02,-.45],[.24,-.68],[.13,-.68],[.22,-.82]],.04);
 cos.forEach(x=>{if(x.c.draw)x.c.draw({g,el,po,cv,st,T,fl,s:x.s})});
 /* まえのうで */
 if(ch.arms!==0)el(.55,.36,.15,.15,L);
 cos.forEach(x=>{if(x.s>1)for(let i=0;i<x.s*2;i++){const a=T*1.3+i*2.4,k=.05+.05*Math.abs(Math.sin(T*3+i)),X=x.c.at[0]+Math.cos(a)*.42,Y=x.c.at[1]+Math.sin(a*1.3)*.3;po(x.s>2?'#ffd23f':'#fff',[[X,Y-k*2],[X+k*.5,Y-k*.5],[X+k*2,Y],[X+k*.5,Y+k*.5],[X,Y+k*2],[X-k*.5,Y+k*.5],[X-k*2,Y],[X-k*.5,Y-k*.5]],.02)}});
 if(silhouette){g.globalCompositeOperation='source-atop';g.fillStyle='#2b2355';g.fillRect(-2,-2,4,4)}
 g.restore();
}
function thumb(cv,ch,locked,cs){const g=cv.getContext('2d'),w=cv.width;g.clearRect(0,0,w,w);g.save();g.translate(w/2,w*.57);g.scale(w*.3,w*.3);drawF(g,ch,.5,locked,cs);g.restore()}

/* ===== コスチューム =====
 * t：つける場所　r：0ノーマル 1レア 2スーパーレア　at：進化したときのきらきらの中心 */
const TN={head:'あたま',face:'かお',body:'からだ',back:'せなか'};
const COS=[
{id:'h1',t:'head',r:0,n:'ぼうしキャップ',draw:({po,el})=>{po('#e53950',[[-.46,-.76],[-.38,-1.08],[0,-1.2],[.36,-1.06],[.46,-.74]]);po('#b3243a',[[.3,-.84],[.86,-.76],[.84,-.66],[.36,-.7]]);el(0,-1.18,.06,.05,'#fff')}},
{id:'h2',t:'head',r:0,n:'むぎわらぼうし',draw:({el,po})=>{el(0,-.78,.8,.16,'#f2cf7a');po('#f2cf7a',[[-.38,-.8],[-.32,-1.14],[.32,-1.14],[.38,-.8]]);po('#e53950',[[-.38,-.8],[-.36,-.92],[.36,-.92],[.38,-.8]],.03)}},
{id:'h3',t:'head',r:0,n:'パーティーぼうし',draw:({po,el})=>{po('#4fb2ff',[[-.32,-.8],[.02,-1.5],[.34,-.8]]);el(-.06,-.96,.06,.06,'#ffd23f',0);el(.12,-1.08,.06,.06,'#ff5d8f',0);el(.02,-1.5,.11,.11,'#ff5d8f')}},
{id:'h4',t:'head',r:0,n:'おはなのかんむり',draw:({el})=>{for(let i=0;i<6;i++){const x=-.48+i*.19,y=-.74-Math.sin((i+.5)/6*Math.PI)*.18;for(let k=0;k<5;k++)el(x+Math.cos(k*1.26)*.07,y+Math.sin(k*1.26)*.07,.055,.055,i%2?'#ff9fd0':'#fff',.02);el(x,y,.045,.045,'#ffd23f',0)}}},
{id:'h5',t:'head',r:1,n:'コックぼうし',draw:({el,po})=>{el(-.26,-1.18,.24,.22,'#fff');el(.26,-1.18,.24,.22,'#fff');el(0,-1.3,.28,.24,'#fff');po('#fff',[[-.36,-.78],[-.38,-1.1],[.38,-1.1],[.36,-.78]])}},
{id:'h6',t:'head',r:1,n:'まほうつかいのぼうし',draw:({el,po})=>{po('#6a3fd0',[[-.42,-.8],[-.02,-1.6],[.3,-1.72],[.2,-1.4],[.44,-.8]]);el(0,-.79,.78,.13,'#6a3fd0');po('#ffd23f',[[-.4,-.84],[-.36,-.95],[.38,-.95],[.42,-.84]],.03)}},
{id:'h7',t:'head',r:2,n:'おうさまのかんむり',draw:({el,po})=>{po('#ffd23f',[[-.44,-.74],[-.54,-1.3],[-.24,-1.04],[0,-1.46],[.24,-1.04],[.54,-1.3],[.44,-.74]]);for(const[x,c]of[[-.24,'#e53950'],[0,'#4fb2ff'],[.24,'#1fb86a']])el(x,-.88,.07,.07,c,.03);for(const[x,y]of[[-.54,-1.32],[0,-1.48],[.54,-1.32]])el(x,y,.07,.07,'#fff',.03)}},
{id:'f1',t:'face',r:0,n:'まるめがね',draw:({el,po})=>{el(.04,-.32,.2,.2,'#fff5',.05);el(.44,-.32,.18,.2,'#fff5',.05);po(null,[[.23,-.33],[.27,-.33]],.05)}},
{id:'f2',t:'face',r:0,n:'ばんそうこう',draw:({po})=>po('#ffd9a8',[[-.36,-.2],[-.1,-.1],[-.13,-.01],[-.4,-.1]],.03)},
{id:'f3',t:'face',r:0,n:'おひげ',draw:({po})=>po('#4a3428',[[.26,-.12],[.06,-.16],[-.08,-.04],[.12,-.02],[.26,-.06],[.42,-.02],[.6,-.06],[.46,-.16]],.03)},
{id:'f4',t:'face',r:1,n:'サングラス',draw:({po})=>{po('#1b1f4a',[[-.2,-.46],[.24,-.44],[.2,-.2],[-.12,-.2]]);po('#1b1f4a',[[.3,-.44],[.64,-.44],[.58,-.2],[.32,-.2]]);po('#fff8',[[-.1,-.42],[.02,-.42],[-.06,-.26]],0);po('#fff8',[[.38,-.41],[.46,-.41],[.4,-.27]],0)}},
{id:'f5',t:'face',r:1,n:'ヒーローマスク',draw:({po,el})=>{po('#e53950',[[-.5,-.48],[.1,-.56],[.64,-.44],[.6,-.18],[.24,-.24],[-.1,-.14],[-.46,-.24]]);for(const x of[.06,.42]){el(x,-.33,.12,.12,'#fff',.03);el(x+.04,-.32,.06,.08,INK,0)}}},
{id:'f6',t:'face',r:2,n:'スターゴーグル',draw:({po,T})=>{for(const[x,q]of[[.04,.27],[.46,.23]]){const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?q*.55:q;p.push([x+Math.cos(a)*k,-.32+Math.sin(a)*k])}po(['#ff5d8f','#ffd23f','#4fd2ff'][Math.floor(T*2)%3],p,.05)}}},
{id:'b1',t:'body',r:0,n:'あかいマフラー',draw:({po,fl})=>{po('#e53950',[[-.4,.2],[-.8,.4+fl],[-.72,.58+fl],[-.3,.3]]);po('#e53950',[[-.46,.1],[.5,.1],[.46,.28],[-.42,.28]])}},
{id:'b2',t:'body',r:0,n:'ちょうネクタイ',draw:({po,el})=>{po('#4fb2ff',[[.08,.3],[-.18,.16],[-.18,.46]]);po('#4fb2ff',[[.08,.3],[.34,.16],[.34,.46]]);el(.08,.31,.06,.07,'#2a6fe0',.04)}},
{id:'b3',t:'body',r:0,n:'エプロン',draw:({po})=>{po('#fff',[[-.18,.24],[.34,.24],[.42,.8],[-.26,.8]]);po('#ffb8cf',[[-.06,.5],[.22,.5],[.2,.68],[-.04,.68]],.03)}},
{id:'b4',t:'body',r:0,n:'すずのくびわ',draw:({po,el})=>{po('#2a9d4e',[[-.42,.2],[.46,.2],[.43,.31],[-.4,.31]]);el(.08,.39,.12,.12,'#ffd23f');el(.08,.42,.03,.03,INK,0)}},
{id:'b5',t:'body',r:1,n:'どうぎ',draw:({po})=>{po('#fff',[[-.42,.2],[.1,.42],[.5,.2],[.5,.66],[.36,.84],[-.3,.84],[-.44,.66]]);po('#17131f',[[-.46,.6],[.5,.6],[.49,.72],[-.44,.72]],.03);po('#17131f',[[.04,.66],[-.06,.9],[.04,.92],[.1,.72],[.2,.92],[.28,.88]],.03)}},
{id:'b6',t:'body',r:1,n:'きんメダル',draw:({po,el})=>{po('#3569e0',[[-.24,.12],[-.1,.12],[.12,.46],[.04,.5]],.03);po('#e53950',[[.4,.12],[.26,.12],[.02,.46],[.12,.5]],.03);el(.08,.58,.18,.18,'#ffd23f');el(.08,.58,.09,.09,'#fff1a0',.02)}},
{id:'b7',t:'body',r:2,n:'おうごんのよろい',draw:({po,el})=>{po('#ffd23f',[[-.48,.16],[.5,.16],[.52,.6],[.3,.86],[-.26,.86],[-.5,.6]]);po('#e89a00',[[.02,.2],[.12,.2],[.12,.82],[.02,.82]],.03);el(.07,.44,.11,.13,'#e53950',.04);el(-.46,.22,.2,.15,'#ffd23f');el(.52,.22,.17,.14,'#ffd23f')}},
{id:'k1',t:'back',r:0,n:'ランドセル',back:({po,el})=>{po('#d8213a',[[-.3,.12],[-.86,.14],[-.9,.76],[-.3,.8]]);po('#b3172d',[[-.34,.14],[-.86,.16],[-.84,.46],[-.34,.46]],.04);el(-.6,.48,.05,.05,'#ffd23f',.03)}},
{id:'k2',t:'back',r:0,n:'ふうせん',back:({g,el,fl})=>{g.beginPath();g.moveTo(-.4,.4);g.quadraticCurveTo(-.7,0,-.92,-.5+fl);g.lineWidth=.04;g.strokeStyle=INK;g.stroke();el(-.94,-.8+fl,.24,.3,'#ff5d8f');el(-1,-.9+fl,.05,.08,'#fff',0)}},
{id:'k3',t:'back',r:1,n:'ヒーローマント',back:({po,fl})=>po('#3569e0',[[-.2,.1],[-.6,.2],[-1.1,.8+fl],[-.86,.86-fl],[-.66,.98+fl],[-.4,.86],[-.1,.92]])},
{id:'k4',t:'back',r:1,n:'ちょうのはね',back:({el,fl})=>{el(-.8,-.02,.42,.34,'#9a6bff',.06,.6+fl*2);el(-.72,.52,.28,.24,'#ff9fd0',.06,-.5-fl*2);el(-.88,-.08,.16,.12,'#ffd23f',.03,.6)}},
{id:'k5',t:'back',r:2,n:'てんしのつばさ',back:({po,fl})=>{for(const[y,l]of[[-.36,1.35],[-.08,1.2],[.18,1]])po('#fff',[[-.2,.3],[-.5,y-.1+fl],[-l,y-.22+fl*3],[-l+.14,y+.06+fl*2],[-.6,y+.36]],.05)}},
{id:'k6',t:'back',r:2,n:'にじのほのお',back:({po,T})=>['#ff5d8f','#ffb21f','#ffe14f','#4fd27a','#4fb2ff','#9a6bff','#ff5d8f'].forEach((c,i)=>{const a=-Math.PI*.98+i*Math.PI*.16,k=1.38+Math.sin(T*7+i*1.7)*.12;po(c,[[Math.cos(a-.24)*.6,Math.sin(a-.24)*.6+.1],[Math.cos(a)*k,Math.sin(a)*k+.1],[Math.cos(a+.24)*.6,Math.sin(a+.24)*.6+.1]],.04)})}
];
COS.forEach(c=>c.at={head:[0,-1],face:[.2,-.3],body:[.05,.45],back:[-.7,.1]}[c.t]);
