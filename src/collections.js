// Ordinary studio records, assembled only when an example is opened.
import {operate} from './art.js'
import {defaultBand,defaultWeave} from './band.mjs'
import {wideTip} from './tip-size.mjs'

const gold='#d5a24d',ivory='#fff6e4',silver='#e6e3e6'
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
// Keep the existing keys and slots for video links and in-progress navigation.
// Each stage creates ordinary, independently editable studio records.
const pearl=(u,v,size=1.45)=>gem(0,'#fff4e4',u,v,size)
const gradient=(angle,...colors)=>({angle,flow:null,stops:colors.map((color,i)=>({
 color,at:Math.round(6+i*88/(colors.length-1)),width:5,opacity:100
}))})
const rim=(color,width=1.6)=>({metal:true,lineColor:color,lineWidth:width})
const cord=(y,angle,curve,color=gold,weight=4)=>lace('cord',.5,y,2.4,angle,color,ivory,6,weight,curve)
const flakes=(x,y,angle,size=1.2)=>lace('shell',x,y,size,angle,'#8abad1','#fcebc3',13,16)
function starPendant(){
 const star=gem(9,'#eebf73',.51,.46,6.4,0)
 const set=(kind,color,size,radius,angle)=>({
  ...gem(kind,color,star.u,star.v,size),over:0,mountAt:{radius,angle}
 })
 return [star,set(2,'#85e8ed',1.75,0,0),set(0,ivory,.8,30,0),
  set(2,'#73b9e6',.9,30,72),set(0,ivory,.8,30,144),
  set(2,'#73b9e6',.9,30,-144),set(0,ivory,.8,30,-72)]
}
function flower(u,v,size,angle){
 const relief={fine:true,sheer:14,10:{color:'#f2af52'}}
 for(let n=0;n<10;n++)relief[n]={sheer:n<5?24:8,bend:38+n*4,base:56,color:n<5?'#ffc49b':'#e3654c'}
 return {...gem(18,'#f18462',u,v,size,angle),relief}
}
export const collections=[
 {key:'winter',name:'クリスマスネイル（星と雪）',shape:5,length:8,focus:2,stages:[
   'アーモンドに整え、濃い紺から青緑へ、指ごとに夜空の色を変えます。',
   '斜めの光に細かいラメを重ねます。5本を横に並べ、金の線が中指に向かって弧を描くように置きます。',
   '中指の星に青い石とパールを留めます。親指には雪の結晶、薬指には小さな星を飾ります。'],
  nail(i,step){
   const s={hex:['#112044','#203969','#173258','#104653','#16333e'][i]}
   if(!step)return s
   const y=[.64,.51,.45,.52,.65][i],angle=[-16,-12,0,12,16][i]
   s.layer=dust(light(['#738bdb','#82caea','#addff6','#79dcbd','#52bbb8'][i],32+i*19,1.16,1.6,'center',255,Math.round(850*y)),
    160+i,'#b3e4ff','#ffda83',.125,1590,.25,.72,'tip',.88)
   s.seals=[cord(y,angle,9,'#ffcf72',4.8),cord(y+.045,angle,3,'#ffeec7',1.8)]
   if(step===2){
    s.seals.push(lace('stars',.47,i%2?.66:.31,1.75,angle,'#fffbec','#95ddff',12,12))
    if(i===0)s.parts=[gem(17,silver,.46,.38,5.6,18),pearl(.65,.76,1.2)]
    if(i===1)s.parts=[pearl(.42,.51),ice(.61,.44,1)]
    if(i===2)s.parts=starPendant()
    if(i===3)s.parts=[gem(9,'#f4cd7d',.39,.49,3.8,17),ice(.64,.61,1.4)]
    if(i===4)s.parts=[pearl(.5,.65)]
   }
   return s
  }},
 {key:'plaid',name:'チェックネイル（ミントとボルドー）',shape:1,length:5,focus:2,stages:[
   'スクエアオフに整えます。淡いミントとクリーム色の間に、ボルドーを1本入れます。',
   '磁石で光を斜めに集め、親指と小指は斜めの境界で塗り分けます。境界に金の細い線を引きます。',
   '中指全体と両端の指先に、ボルドーと深緑のチェックを入れます。人差し指に四角い石、薬指にパールを置きます。'],
  nail(i,step){
   const s={hex:['#acd8c7','#643047','#fff0d5','#89b9ab','#ffe3bd'][i],reflection:2}
   if(!step)return s
   s.layer=light(['#dcffe3','#ec8893','#f9c693','#b8fff1','#fff19b'][i],-38+14*i,1.08,1.35,'line')
   if(i===0||i===4)s.band={...defaultBand(),fill:'color',color:i?'#a4cdbd':'#f9e7c3',depth:43,bow:0,tilt:i?-21:21,ink:'body',...rim(gold)}
   if(step===2){
    if(i%2===0)s.weave={...check('plaid',axis('#792640',8,48,24,26),axis('#205e5b',4.5,35,47,26),91),
     zone:i===2?'all':'tip',accent:'#d79239',shine:62}
    if(i===1)s.parts=[gem(3,'#9aedcd',.5,.7,2.8,45),stud(.5,.53,.9)]
    if(i===3)s.parts=[pearl(.42,.27,2.25),stud(.62,.38,1.1)]
   }
   return s
  }},
 {key:'silk',name:'リボンネイル（すみれ色とパール）',shape:3,length:7,focus:2,stages:[
   'オーバルに、透けるライラックと桜色を交互に塗ります。',
   '光を柔らかく広げ、親指と薬指に真珠色の粒を並べます。人差し指と小指には細い銀の線を入れます。',
   '中指だけに、すみれ色のリボンを斜めに結びます。結び目には丸い石、垂れた先には小さなパールを添えます。'],
  nail(i,step){
   const s={hex:['#9988c8','#efb0af','#c6b7ec','#e9adaa','#9f90d0'][i],sheer:1}
   if(!step)return s
   s.layer=light(i%2?'#ffe1cf':'#d7d0fe',112-13*i,.94,1.35,'veil')
   if(i===0||i===3)s.seals=[lace('strand',.5,.48,2.3,i?-37:35,ivory,'#906fc1',15,6,44),cord(.53,i?-37:35,44,silver,2)]
   if(i===1||i===4)s.seals=[cord(.34,i===1?-26:26,-23,silver,3)]
   if(step===2){
    if(i===2){
     s.seals=[lace('ribbon',.5,.43,1.95,-16,'#583583','#a370d7',12,15,75)]
     s.parts=[gem(2,'#f4dbff',.5,.43,2.25),pearl(.73,.61,1.25),pearl(.36,.72,1.75)]
    }else if(i===0||i===3)s.parts=[gem(4,'#ae77d8',.53,.72,2.75,i?-22:22)]
    else s.parts=[pearl(.5,.41,1.6)]
   }
   return s
  }},
 {key:'tweed',name:'ツイードネイル（ココアとアプリコット）',shape:2,length:5,focus:2,stages:[
   'ラウンドに整え、アプリコット、深い茶色、柔らかなベージュを塗り分けます。',
   '細かな金のラメを根元に足し、親指の先と薬指の根元を斜めに区切ります。',
   '中指全体と、親指の先、薬指の根元にツイードを重ねます。人差し指は編み目を縦に置き、小指に金の粒を添えます。'],
  nail(i,step){
   const s={hex:['#f2a585','#572e2c','#e7ba9c','#f8ddc1','#784035'][i],reflection:0}
   if(!step)return s
   s.layer=dust(null,370+i,'#eeb459','#f7cfaf',.11,850,.3,.48,'root',.44)
   if(i===0||i===3)s.band={...defaultBand(),fill:'color',color:i?'#ce6c58':'#5f3836',depth:i?47:53,bow:3,tilt:-19,...rim(gold,2.3)}
   if(step===2){
    if([0,2,3].includes(i))s.weave={...check('tweed',axis('#633136',5.5,18,13,-6),axis('#fff0c2',4.6,14,62,-4),99),
     zone:i===0?'tip':i===3?'body':'all',accent:'#e97646',shine:83}
    if(i===1)s.parts=[gem(20,'#f8c391',.5,.48,7)]
    if(i===4)s.parts=[stud(.5,.37,1.8),stud(.5,.54,1),stud(.5,.68,.75)]
   }
   return s
  }},
 {key:'dot',name:'ドットフレンチ（波と水玉）',shape:1,length:4,focus:1,stages:[
   '先の角を丸めたスクエアに、透けるピーチ色を塗ります。',
   '青緑とアプリコットを交互に使い、先端を波形に塗り分けます。波が高い側は1本ずつ入れ替えます。',
   '反対の色の水玉を波に沿って1列に並べ、縁に金の極細線を引きます。人差し指と薬指の根元にハートを置きます。'],
  nail(i,step){
   const s={hex:'#f6bfae',sheer:1,reflection:2}
   if(!step)return s
   const a='#00686e',b='#ffad68'
   const curve=[32,29,20,17,19,23,24]
   s.band={...defaultBand(),fill:'color',color:i%2?b:a,curve:i%2?curve.reverse():curve,
    dots:step===2,dotColor:i%2?a:b,size:i%2?8:10,columns:i===0?7:i===4?4:5,rows:1}
   if(step===2){
    Object.assign(s.band,rim('#edba66',1.35))
    if(i%2)s.parts=[gem(8,'#dc9747',.51,.77,2.35,i===1?15:-15)]
   }
   return s
  }},
 {key:'glass',name:'クリアフレンチ（藤色とシェル）',shape:7,length:7,focus:1,stages:[
   '先を少し絞ったコフィンに整え、藤色から青紫、薄い水色へと色を変えます。',
   '弧を描く光を入れます。指ごとに透明な部分の深さと傾きを変え、先端から色と光を抜きます。',
   '透明な部分に沿って銀色の線を引きます。親指と薬指には貝片、中指にはしずく形の石とパールを並べます。'],
  nail(i,step){
   const s={hex:['#a889ce','#7565a6','#545ba1','#588bb2','#7cbac7'][i]}
   if(!step)return s
   s.layer=light(i<2?'#ffb6d9':'#95ebff',33+23*i,1.24,1.36,'arc',285,465)
   s.band={...defaultBand(),fill:'clear',depth:[19,23,16,23,19][i],bow:7,tilt:[9,5,0,-5,-9][i],opacity:0,ink:'body'}
   if(step===2){
    Object.assign(s.band,rim('#bfdbfc',2.4))
    if(i===0||i===3)s.seals=[flakes(.47,.53,22,1.68),flakes(.62,.7,-12,.75)]
    if(i===2)s.parts=[gem(4,'#adf4ff',.5,.45,3.9,10),pearl(.5,.64,1.6),ice(.5,.76,1)]
   }
   return s
  }},
 {key:'flower',name:'3Dフラワー（アプリコットと若葉）',shape:3,length:6,focus:2,stages:[
   'オーバルに整え、青緑の親指と中指を、若葉色と桃色の指で囲みます。',
   '人差し指と薬指に若葉色とクリーム色のぼかしを入れます。親指と中指に、花の下からのぞく葉を置きます。',
   '親指と中指に大小の八重花を置き、外側を淡い杏色、中心に近い花びらを濃いコーラルにします。残りの指に葉とパールを散らします。'],
  nail(i,step){
   const s={hex:['#165756','#adceb1','#22716a','#8eaf91','#ec977b'][i],reflection:1}
   if(!step)return s
   if(i===1||i===3)s.gradient=gradient(i===1?31:-31,'#549985','#aace9f','#ffedc6')
   if(i===0||i===2)s.seals=[motif(1,i?.43:.57,.52,1.74,i?-52:124)]
   if(step===2){
    if(i===0)s.parts=[flower(.43,.39,8.6,-17),pearl(.6,.74,1.85),stud(.43,.8,1)]
    if(i===1)s.parts=[gem(14,'#226d60',.52,.63,4.5,37),pearl(.35,.76)]
    if(i===2)s.parts=[flower(.55,.58,6.7,26),pearl(.38,.28,1.6)]
    if(i===3)s.parts=[gem(14,'#ef9b56',.48,.37,3.8,-36),pearl(.64,.51,1.25)]
    if(i===4)s.parts=[pearl(.5,.77,1.75)]
   }
   return s
  }},
 {key:'argyle',name:'アーガイル柄（プラムと空色）',shape:1,length:5,focus:2,stages:[
   '角を丸めたスクエアにします。両端はプラム色、中指は薄い空色、残りはくすんだピンクにします。',
   '親指、中指、小指に銀色の細い格子を45度傾けて重ねます。ほかの2本には斜めの光を入れます。',
   '3本の格子を空色、ピンク、プラム色で塗り分けます。人差し指と薬指には、ひし形に向けた四角い石を置きます。'],
  nail(i,step){
   const s={hex:['#51294d','#cd8697','#bfd8eb','#cd8697','#51294d'][i]}
   if(!step)return s
   if(i%2){
    s.layer=light('#ffd6c7',i===1?45:135,1.15,1.13,'line')
    if(step===2)s.parts=[gem(3,'#642955',.5,i===1?.32:.68,3.15,45)]
   }else{
    const pitch=i===2?37:32
    s.weave=check('grid',axis('#f9e7f2',1.35,pitch,0,45),axis('#f9e7f2',1.35,pitch,0,45),98)
    if(step===2)s.weave.cells={mode:'custom',a:i===2?'#5b2c59':'#a1ceed',b:'#e2a6b7',marks:i===2?
     {'-2:-1':'b','-1:0':'a','0:-1':'b','0:1':'b','-1:-2':'a','1:0':'a'}:
     {'-2:-1':'a','-1:-1':'b','0:0':'a','0:1':'b','-1:1':'#916b95'}}
   }
   return s
  }},
 {key:'navy',name:'幅広チップ（夜の海と月）',shape:1,length:3,focus:0,loose:true,stages:[
   '幅広チップ5枚を用意します。中央の淡い水色を挟んで、両端を濃い紺に塗ります。',
   '銀のラメを先端から散らし、5枚の上に青と銀の波を描きます。波の高さは1枚ずつ変えます。',
   '1枚目に月と星を置き、3枚目と5枚目に貝片を散らします。4枚目の波に銀色の粒を浮かべます。'],
  nail(i,step){
   const s={hex:['#112444','#265184','#83bcd6','#1e5173','#121e48'][i],tipSize:wideTip(i),reflection:1}
   if(!step)return s
   const y=[.68,.46,.55,.68,.47][i],tilt=[-8,-10,17,0,-22][i]
   s.layer=dust(null,840+i,silver,'#aacde9',.13,1260,.32,.86,'tip',.48)
   s.seals=[cord(y,tilt,i%2?20:-20,'#63bbe7',11),cord(y-.07,tilt,i%2?24:-24,silver,4)]
   if(step===2){
    if(i===0)s.parts=[gem(10,'#ebf1ff',.37,.28,4.2,33),gem(9,'#ffdd8c',.65,.32,2.1,15),ice(.77,.21,.92)]
    if(i===2||i===4)s.seals.push(flakes(.5,.59,-9,.86))
    if(i===3)s.parts=[gem(1,silver,.38,.52,1.65),ice(.61,.5,1.1)]
   }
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
