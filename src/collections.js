// Ordinary studio records, assembled only when an example is opened.
import {operate} from './art.js'
import {defaultBand,defaultWeave} from './band.mjs'
import {wideTip} from './tip-size.mjs'

const gold='#d5a24d',ivory='#fff6e4',silver='#e6e3e6',red='#a3142c',green='#07553e'
const gem=(kind,color,u,v,size,angle=0)=>({kind,color,u,v,size,angle,fine:true,
 ...([2,3,4,5].includes(kind)?{clarity:.12,shine:.85}:{})})
const stud=(u,v,size=.6)=>gem(6,gold,u,v,size)
const ice=(u,v,size=1)=>gem(2,silver,u,v,size)
const motif=(pattern,x,y,size,angle=0)=>({kind:'water',pattern,x,y,size,angle,edge:0,opacity:100})
const lace=(style,x,y,size,angle,primary,secondary,count,weight,curve=0)=>({
 ...motif(0,x,y,size,angle),detail:{style,primary,secondary,count,weight,curve}
})
const axis=(color,width,spacing,offset,angle=0)=>({width,spacing,offset,color,angle})
const check=(kind,x,y,opacity=95)=>({...defaultWeave(),kind,x,y,opacity,front:true,shine:0})
// These are private intermediate canvases, never used by the editor or history.
// Release the previous backing store as soon as its pixels have been copied.
function advance(layer,tool,args){
 const next=operate(layer,tool,args)
 if(layer&&next&&layer!==next)layer.width=0
 return next
}
function light(color,angle,strength,width=1.25,profile='center',x=245,y=410){
 const gel=operate(null,'coat',{color})
 const magnetic=advance(gel,'magnet',{shape:'bar',distance:2,angle,points:[{x,y}]})
 return advance(advance(magnetic,'cure'),'band',{band:{profile,width,strength}})
}
function dust(layer,seed,color,color2,diameter,count,mix,strength,direction='even',fade=1){
 return advance(layer,'glitter',{color,color2,seed,
  powder:{zone:'all',diameter,count,mix,strength,direction,fade,sparkle:.92,spectrum:.02}})
}
function tree(){
 const p=[gem(9,gold,.5,.17,2.7),stud(.5,.828,1)]
 const colors=[red,ivory,silver,gold,green,red,red,ivory,gold,silver]
 for(let row=0,k=0;row<4;row++)for(let j=0;j<=row;j++,k++){
  const color=colors[k]
  p.push(gem(color===ivory?0:color===gold?6:2,color,.5+(j-row*.5)*.144,.30+row*.132,
   [1.2,1.4,1.1,1.3,1.4,1.4,1.6,1.3,1.1,1.5][k]))
 }
 return p
}
function wreath(){
 const base=gem(7,gold,.5,.55,7)
 const mounted=(part,angle)=>({...part,over:0,mountAt:{radius:44.8,angle}})
 const colors=[ivory,red,gold,green,silver,red,ivory,gold,green,red,silver,ivory]
 return [base,mounted(gem(12,gold,.5,.55,3),0),...colors.map((c,i)=>{
  const a=41+i*278/11
  return mounted(gem(c===ivory?0:c===gold?6:2,c,.5,.55,[1.2,1.4,1.1,1.3,1.3,1.2][i%6]),a>180?a-360:a)
 })]
}
// i is the finger. Step 0 is the base, 1 adds the surface, 2 the final details.
export const collections=[
 {key:'winter',name:'クリスマスネイル（ツリー・リース）',shape:3,length:6,focus:3,stages:[
   'オーバルを6 mm延長。親指と薬指は淡いアイボリー、残りの3本は深い赤にします。',
   '赤い3本は磁石で中央に光を集め、直径0.12 mmの赤と淡い金のラメを重ねます。親指にゴールドのツリーのシールを貼ります。',
   '親指は星の下にラインストーン、パール、スタッズを4段に並べます。薬指のゴールドのフレームに12粒のパーツとリボンを固定します。人差し指と小指に雪を添えます。'],
  nail(i,step){
   const cream=i===0||i===3,s={hex:cream?'#faf0dc':'#951a31'}
   if(!step)return s
   if(!cream){
    s.layer=dust(light('#ffb389',[0,34,57,0,39][i],.89,1.52),51+i,'#da3f3d','#fff1c1',.12,2200,.11,.64)
    if(step===2&&i===1)s.seals=[motif(7,.41,.34,1.3,14),motif(7,.68,.66,.8,-11)]
    if(step===2&&i===4)s.seals=[motif(7,.39,.68,1.15,-14)]
   }else if(i===0)s.seals=[lace('fir',.5,.51,2.2,0,gold,'#ac762d',4,4,-24)]
   if(step===2&&cream)s.parts=i===0?tree():wreath()
   return s
  }},
 {key:'plaid',name:'チェックネイル（ボルドー）',shape:5,length:10,focus:2,stages:[
   'アーモンドを10 mm延長。赤茶と深いワイン色を交互に塗ります。',
   '斜めに磁石を動かして光を集めます。光を細長く残し、赤い微粒子を散らします。',
   '「色」のチェックで縦横の線を黒に。太線の間に細線を残し、「反射の上に柄を重ねる」をオンにします。'],
  nail(i,step){
   const s={hex:i%2?'#220d20':'#53132a',reflection:2}
   if(step)s.layer=dust(light(i%2?'#cd8e9d':'#fc8869',80-i*4,1.48,1.55,'line'),14+i,'#ae664b','#fae3cc',.11,1360,.1,.44)
   if(step===2)s.weave=check('plaid',axis('#0b0510',12,60,39+i*4),axis('#0e0711',11,60,43-i*5),100)
   return s
  }},
 {key:'silk',name:'リボンネイル（シアーピンク）',shape:5,length:10,focus:3,stages:[
   'アーモンドにシアーのローズピンクを塗ります。',
   '淡いピンクのマグネットジェルを重ね、光を縦長に寄せます。細かな銀のラメは弱めにします。',
   '親指と薬指に半透明のリボンのシールを貼り、中央にラインストーンを置きます。中指には大小のラインストーンを散らします。'],
  nail(i,step){
   const s={hex:'#ba7e8a',sheer:1}
   if(step)s.layer=dust(light('#f8cad0',78-i*3,.75,1.85,'line',228+i*12,448),38+i,'#e3bcc0',silver,.09,1340,.17,.4)
   if(step===2&&[0,3].includes(i)){
    s.seals=[lace('ribbon',.5,.46,1.75,i?9:-12,'#fffdf7','#ffdede',6,6,10)]
    s.parts=[ice(.5,.46,1.2)]
   }
   if(step===2&&i===2)s.parts=[ice(.32,.32,.8),ice(.71,.56,1.1),ice(.36,.79,1.3)]
   return s
  }},
 {key:'tweed',name:'ツイードネイル（ピンク・ベージュ）',shape:1,length:3,focus:2,stages:[
   'スクエアオフに整え、中指に淡いローズ、ほかの4本は砂色を塗ります。',
   'シャンパン色と銀のラメを混ぜ、先端に向かって密度を高くします。',
   '中指だけツイードに。縦は赤茶、横は生成り、細い金糸を間に入れます。交差する糸の太さと傾きは別々に調整できます。'],
  nail(i,step){
   const s={hex:i===2?'#cc9298':'#c4aca6',reflection:0}
   if(step)s.layer=dust(null,472+i,'#f4d796',silver,.13,1780,.38,.49,'tip',.92)
   if(step===2&&i===2)s.weave={...check('tweed',axis('#813337',5.6,20,16,3),axis('#fff9ea',5,17,60,1)),threads:true,accent:'#e6bd76',shine:72}
   return s
  }},
 {key:'dot',name:'ドットフレンチ（赤・白）',shape:3,length:7,focus:2,stages:[
   'オーバルを7 mm延長し、透ける桜色の下地を作ります。',
   '「色」のフレンチで中指の先端は白、ほかは赤。両端が深くなるようカーブを付けます。',
   '先端だけに白と黒の水玉を2列ずつ入れます。中指の境界に小さな赤いリボンを飾ります。'],
  nail(i,step){
   const s={hex:'#e6a3aa',sheer:1,reflection:2}
   if(step)s.band={...defaultBand(),fill:'color',color:i===2?'#fffaf3':'#ba0821',depth:14,bow:16,rounding:-51,
    dots:step===2,evenDots:true,dotColor:i===2?'#241a24':'#fffdfa',size:5.5,columns:7,rows:2}
   if(step===2&&i===2)s.parts=[gem(12,'#cb1122',.68,.17,3.2,18)]
   return s
  }},
 {key:'glass',name:'クリアフレンチ（ブルーグリーン）',shape:2,length:4,focus:1,stages:[
   'ラウンドの5本に、深い青緑を塗ります。',
   '青みのある淡い緑の光を斜めに入れます。爪ごとに光の向きを少し変えます。',
   '「透明な先端」で色の残りを0%にし、「筆とアート」は根元側に限定します。先端にマグネットジェルが残らず、背景が透けます。'],
  nail(i,step){
   const s={hex:'#47635c'}
   if(step)s.layer=light('#9dd4bf',54+i*4,.97,1.62,'arc')
   if(step===2)s.band={...defaultBand(),fill:'clear',depth:11,bow:5,rounding:-47,opacity:0,ink:'body'}
   return s
  }},
 {key:'flower',name:'3Dフラワー（ボルドー）',shape:0,length:5,focus:3,stages:[
   '親指と薬指をクリーム色、ほかをワイン色に。先端はスクエアにします。',
   '人差し指と中指に「多色ぼかし」を使い、根元へ向けて赤紫を明るくします。',
   '薬指に白い3Dフラワーを置きます。外側の花びらを透かし、内側を濃くします。親指と中指に小さな金のスタッズを散らします。'],
  nail(i,step){
   const s={hex:[0,3].includes(i)?'#f3e4c7':'#340c1e',reflection:2}
   if(step&&[1,2].includes(i))s.gradient={angle:0,flow:null,stops:['#3d0b1b','#711e38',i===1?'#bf8293':'#943454'].map((color,k)=>({color,at:[8,53,95][k],width:6,opacity:100}))}
   if(step===2&&i===3){
    const relief={fine:true,sheer:20,10:{color:'#d79778'}}
    for(let n=0;n<10;n++)relief[n]={sheer:n<5?39:13,bend:42+n*3,base:50,color:n<5?'#fffdf8':'#ffe6df'}
    s.parts=[{...gem(18,'#fffefa',.5,.53,7,18),relief}]
   }
   if(step===2&&[0,2].includes(i))s.parts=Array.from({length:8},(_,j)=>stud(.23+(j%3)*.24+(j%2)*.04,.2+Math.floor(j/3)*.29+(j%2)*.07,.6))
   return s
  }},
 {key:'argyle',name:'アーガイル柄（マスタード・オリーブ）',shape:3,length:4,focus:1,stages:[
   '黄、白、銀、黄、緑の順に地色を塗ります。',
   '中指は銀のラメを多めに。人差し指は縦横ともに45度傾けた金の格子を作ります。',
   '格子の左右の区画を黄と緑に塗り分けます。薬指には中央にラインストーン、その両側にゴールドのスタッズを並べます。'],
  nail(i,step){
   const s={hex:['#f3b51b','#fffbec','#c9c4b9','#f3b51b','#4c552c'][i],reflection:i===0||i===3?2:1}
   if(step&&i===2)s.layer=dust(null,109,silver,'#fffcea',.18,2900,.35,.79)
   if(step&&i===1){
    s.weave=check('grid',axis('#ba8029',1.1,44,0,45),axis('#ba8029',1.1,44,0,45))
    if(step===2)s.weave.cells={mode:'custom',a:'#dfa214',b:'#525e31',marks:{'-1:0':'a','0:-1':'b'}}
   }
   if(step===2&&i===3)s.parts=[stud(.33,.51,.8),ice(.5,.51,1.2),stud(.67,.51,.8)]
   return s
  }},
 {key:'navy',name:'幅広チップ（ネイビー・シルバー）',shape:1,length:3,focus:0,loose:true,stages:[
   '「爪だけで調整」の幅広の5枚を使います。親指を銀、2枚目と4枚目を紺、残りをベージュに。',
   '親指に細かい銀のラメを重ねます。紺の2枚は根元側にラメを集めます。',
   '親指は紺の太線でチェックを作り、金糸を重ねます。3枚目にゴールドの曲線と小粒のラインストーンを添えます。'],
  nail(i,step){
   const s={hex:['#c8c3c4','#020420','#e3c0b1','#020420','#e3c0b1'][i],tipSize:wideTip(i),reflection:i===1||i===3?0:1}
   if(step&&[0,1,3].includes(i))s.layer=dust(null,312+i,silver,'#fafafa',.18,i?640:2700,.46,.85,i?'root':'even',i?.25:1)
   if(step&&[2,4].includes(i))s.layer=dust(null,312+i,silver,'#fff8de',.1,560,.2,.48)
   if(step===2&&i===0)s.weave={...check('plaid',axis('#082052',14,56,56),axis('#0d2652',13,48,48),100),accent:'#e6b554',shine:97}
   if(step===2&&i===2){s.seals=[lace('cord',.48,.51,1.6,-15,gold,ivory,7,3,44)];s.parts=[ice(.46,.39,.9)]}
   return s
  }}
]
function nail(c,i,step){
 const s=c.nail(i,step)
 return {j:c.shape,E:c.length,art:0,cap:true,finish:0,label:s.hex,...s}
}
export function collectionHand(index,step=2){
 return Array.from({length:5},(_,i)=>nail(collections[index],i,step))
}
export function bothHands(R){
 // Paint is immutable, just as in undo history. Only the records and movable
 // decorations must be separate; a brush stroke replaces the covered layer.
 const L=R.map(({layer,...info})=>{
  const copy=structuredClone(info)
  if(layer)copy.layer=layer
  return copy
 })
 return {R,L}
}
export function collectionDesign(index,step=2){
 return bothHands(collectionHand(index,step))
}
export async function prepareCollection(index,step=2,active=()=>true){
 const R=[]
 for(let i=0;i<5;i++){
  await new Promise(done=>setTimeout(done,12))
  if(!active())return null
  R.push(nail(collections[index],i,step))
 }
 return bothHands(R)
}
