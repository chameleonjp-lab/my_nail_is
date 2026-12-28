import {maxPartSize,validForm,shapeLabels,shapeKinds,modelKind} from './shape-data.mjs'
import {types,collision,nestle,partSpan} from './jewels.js'
import {changePart} from './mounting.js'

const presets={
 flower:{count:5,tiers:2,notch:20,fold:37,center:'#de9e42'},
 animal:{ears:'round',pose:'head',wool:86,foot:'#573434'},
 bow:{ribbon:65,outline:true,accent:'#ffe3c4'},cord:{loops:2,ribbon:27,accent:'#e8b965'},
 stone:{cut:'round',bezel:56,rim:'#e2c086'},drop:{point:28,opacity:24,bulge:58},
 leaf:{vein:'#ded081'},pearl:{depth:74},solid:{depth:90}
}
const sizes={flower:6,animal:6.6,bow:5.6,cord:6.2,stone:3.4,drop:3.2,leaf:3.2,pearl:2.3,solid:3.3}
const supported=k=>![1,7,15,20,22].includes(k)
function el(tag,text,cls){
 const o=document.createElement(tag)
 if(text!==undefined)o.textContent=text
 if(cls)o.className=cls
 return o
}
function options(o,choices,key){
 o.replaceChildren(...choices.map(([value,label])=>new Option(label,String(value))))
 o.value=String(key)
}
export function shapeTools(ctx){
 const {root,read,commit,notify,geometry,spec}=ctx
 const bar=el('div',undefined,'toolrow'),kind=el('select'),add=el('button','追加','primary')
 const panel=el('div'),choose=el('select'),title=el('div',undefined,'toolrow')
 const previous=el('button','形の調整を外す')
 let index=-1,petal=0,external=-1,view=null,side='Left',eye='Left'
 for(const b of [add,previous])b.type='button'
 kind.setAttribute('aria-label','追加する飾りの種類')
 choose.setAttribute('aria-label','形を調整する飾り')
 options(kind,Object.entries(shapeLabels),'flower')
 const reference=document.getElementById('referenceDock')
 if(reference&&!reference.hidden){
  const photo=el('canvas'),source=document.getElementById('pinPhoto'),compare=el('details')
  photo.width=source.width;photo.height=source.height
  photo.getContext('2d').drawImage(source,0,0)
  photo.style.cssText='height:94px;max-width:100%;object-fit:contain'
  compare.style.cssText='position:sticky;top:0;background:inherit;z-index:2'
  compare.append(el('summary','参考写真を見る'),photo);root.append(compare)
 }
 bar.append(kind,add);title.append(choose,previous);root.append(bar,title,panel)
 const list=()=>read()?.parts||[]
 const warn=message=>{notify(message);refresh()}
 function submit(parts,label){
  const g=geometry()
  if(!g)return warn('先に爪を選んでください。')
  const msg=collision(g,parts)
  if(msg)return warn(msg)
  if(!commit({parts},label))return refresh()
  refresh()
 }
 function change(patch){
  const ps=list(),p=ps[index]
  if(!p||p!==view)return refresh()
  if(patch.form3d&&!validForm(patch.form3d))return warn('形の値を確認してください。')
  const next=changePart(ps,index,patch)
  if(patch.form3d===null)delete next[index].form3d
  submit(next,'飾りの形を変更')
 }
 add.onclick=()=>{
  const ps=list(),mode=kind.value,g=geometry()
  if(!g)return warn('先に爪を選んでください。')
  if(ps.length>=2048)return warn('飾りの数が上限です。')
  const {W,L}=spec(),color=ctx.color()||'#f3dfc8'
  const p={kind:shapeKinds[mode],color,u:.5,v:.5,angle:0,size:Math.min(sizes[mode],W*.86,L*.88),
   fine:true,form3d:{mode,...presets[mode]}}
  if(p.kind>=18)p.relief={fine:true}
  if(mode==='drop')p.shine=.94
  const found=nestle(g,[...ps,p],ps.length,[W,L],2.2)
  if(!found)return warn('中央に空きがありません。飾りを動かしてから追加してください。')
  index=ps.length;petal=0
  submit([...ps,found],'立体の飾りを追加')
 }
 previous.onclick=()=>change({form3d:null})
 choose.onchange=()=>{index=+choose.value;petal=0;refresh()}
 function refresh(){
  const ps=list(),selected=ctx.selected?.()??-1
  if(selected!==external){
   external=selected
   if(ps[selected]){index=selected;petal=0}
  }
  if(!ps[index])index=ps.length-1
  panel.replaceChildren();title.hidden=!ps.length
  if(!ps.length){
   panel.append(el('p','追加した飾りは、幅や厚みを変えられます。'))
   view=null;return
  }
  options(choose,ps.map((p,i)=>[i,(i+1)+'　'+(p.form3d?shapeLabels[modelKind(p)]:types[p.kind])]),index)
  const p=view=ps[index],a=p.form3d||{},mode=modelKind(p)
  const r=p.relief||{}
  previous.hidden=!p.form3d
  const patch=obj=>change({form3d:{mode,...a,...obj}})
  function field(name,input){
   const row=el('label',undefined,'toolrow')
   row.append(el('span',name),input);panel.append(row)
   input.setAttribute('aria-label',name)
   return row
  }
  function select(name,value,choices,fn){
   const o=el('select')
   options(o,Object.entries(choices),value);field(name,o)
   o.onchange=()=>fn(o.value)
  }
  function colour(name,value,fn){
   const input=el('input');input.type='color';input.value=value
   field(name,input);input.onchange=()=>fn(input.value)
  }
  function check(name,value,fn){
   const input=el('input');input.type='checkbox';input.checked=value
   field(name,input);input.onchange=()=>fn(input.checked)
  }
  function slider(name,value,min,max,fn,unit='%',step=1){
   const input=el('input'),out=el('output')
   Object.assign(input,{type:'range',min,max,step,value})
   input.style.cssText='min-width:74px;flex:1 1 85px;max-width:100%'
   field(name,input).append(out)
   input.oninput=()=>{out.value=input.value+unit}
   input.oninput();input.onchange=()=>fn(+input.value)
  }
  function tune(name,key,d=100,min=0,max=100,unit='%'){
   slider(name,a[key]??d,min,max,v=>patch({[key]:v}),unit)
  }
  function tint(label,key,defaultColor){
   colour(label,a[key]??defaultColor,value=>patch({[key]:value}))
  }
  const span=partSpan(p,spec().W),summary=el('output')
  summary.setAttribute('aria-label','爪幅に占める割合')
  summary.textContent='飾りの横幅 '+span.mm.toFixed(1)+' mm ／ 爪幅 '+spec().W.toFixed(1)+' mm の '+Math.round(span.percent)+'%'
  panel.append(summary)
  slider('サイズ',p.size,.5,maxPartSize,size=>change({size}),' mm',.1)
  slider('向き',p.angle||0,-180,180,angle=>change({angle}),'°')
  colour('飾りの色',p.color,color=>change({color}))
  if(!supported(p.kind)){
   panel.append(el('small','この種類は「パーツ」から細部を調整できます。'));return
  }
  tune('横幅','width',100,40,185)
  tune('縦幅','length',100,40,125)
  tune('厚み','depth',100,25,155)
  if(mode!=='stone')tune('色の濃さ','opacity',mode==='drop'?28:100,10,100)
  check('左右反転',a.mirror,v=>patch({mirror:v}))
  if(['flower','animal','bow','cord'].includes(mode)&&p.over==null){
   tune('接着面の横幅','seatWidth',22,0,60)
   tune('接着面の縦幅','seatLength',18,8,60)
   panel.append(el('small','接着面はサイズに対する割合です。横幅を0にすると外せます。'))
  }
  if(mode==='flower'||mode==='leaf'){
   tune('縁の太さ','edging',0)
   tint('縁の色','edge','#d3ae55')
   tune('内側の濃さ','fill',100)
  }
  if(mode==='flower'){
   tune('一段の花びら','count',5,3,10,'枚')
   tune('重なり','tiers',2,1,3,'段')
   tune('巻き込み','fold',30)
   tune('花のねじれ','twist',11,-65,65,'°')
   tune('先の切れ込み','notch',9)
   tint('花芯の色','center',r[10]?.color||'#d79753')
   tune('花芯の幅','core',100,35,150)
   tune('花芯の左右','coreX',0,-16,16)
   tune('花芯の上下','coreY',0,-16,16)
   const n=a.count??5,total=n*(a.tiers??2)
   petal=Math.min(petal,total-1)
   const source=r[(petal>=n?5:0)+petal%n%5]||{},edit=a.petals?.[petal]||{}
   const each=(key,v)=>{
    const petals=[...a.petals||[]]
    while(petals.length<=petal)petals.push(null)
    petals[petal]={...edit,[key]:v};patch({petals})
   }
   const petals=Array.from({length:total},(_,i)=>(Math.floor(i/n)+1)+'段目・'+(1+i%n)+'枚目')
   select('花びらを選択',petal,petals,v=>{petal=+v;refresh()})
   check('この花びらを外す',edit.hidden,v=>each('hidden',v))
   colour('この花びらの色',edit.color||source.color||p.color,v=>each('color',v))
   for(const [name,key,min,max,v,unit] of [
    ['先端の向き','turn',-35,35,0,'°'],['長さ','length',40,110,100],['反り','bend',0,100,source.bend??50],
    ['持ち上げ','lift',0,100,source.base??50],['切れ込み','notch',0,100,a.notch??9],
    ['花びらの濃さ','opacity',10,100,100-(source.sheer??r.sheer??19)]
   ])slider(name,edit[key]??v,min,max,val=>each(key,val),unit)
  }
  if(mode==='bow'||mode==='cord'){
   select('結びの種類',mode,{bow:'リボン',cord:'水引'},v=>patch({mode:v,ribbon:v==='bow'?65:27}))
   if(mode==='cord')tune('重ねる本数','loops',2,1,3,'本')
   else check('縁を別の色にする',a.outline,v=>patch({outline:v}))
   tune('左の輪','left',100,45,115)
   tune('右の輪','right',100,45,115)
   tune('垂れる長さ','tail',88,20,120)
   tune('帯の太さ','ribbon',mode==='bow'?66:25,12,100)
   tune('結び目','knot',mode==='bow'?100:58,35,140)
   tint('結び目の色','accent',r[3]?.color||'#f8ca8e')
   check('尾の交差を逆にする',r[2]?.flip,v=>change({relief:{...r,fine:true,2:{...r[2],flip:v}},form3d:{mode,...a}}))
   select('片側を調整',side,{Left:'左の輪と尾',Right:'右の輪と尾'},v=>{side=v;refresh()})
   const defaultBand=a.ribbon??(mode==='bow'?66:25)
   tune('輪の帯幅','band'+side,defaultBand,10,115)
   if(mode==='bow')tune('輪のねじれ','spin'+side,0,-65,65,'°')
   tune('輪の高さ','rise'+side,100,30,150)
   tint('輪の色','loop'+side,r[side==='Left'?0:1]?.color||p.color)
   tune('輪の濃さ','sheer'+side,100,10)
   tune('尾の長さ','tail'+side,a.tail??88,15,130)
   tune('尾の幅','tip'+side,defaultBand,10,115)
   tune('尾の曲がり','curl'+side,64,-100,100)
   tint('尾の色','tailColor'+side,r[2]?.color||p.color)
   tune('尾の濃さ','tailAlpha'+side,100,10)

  }
  if(mode==='animal'){
   const partColor=(i,name,def)=>colour(name,r[i]?.color||def,color=>change({relief:{...r,fine:true,[i]:{...r[i],color}},form3d:{mode,...a}}))
   select('体の向き',a.pose??(r.body?'side':'head'),{head:'顔のみ',side:'横向き',front:'正面',back:'後ろ姿'},v=>patch({pose:v}))
   if(a.pose!=='back'){
    select('耳の形',a.ears??(r.horns?'floppy':'round'),{round:'丸い耳',cat:'三角の耳',floppy:'垂れ耳',long:'長い耳',off:'耳なし'},v=>patch({ears:v}))
    tune('耳の大きさ','earSize',92,30,120);tint('耳の内側','accent','#d99b8e')
    partColor(3,'顔の色','#ffdbc1');partColor(4,'目の色','#462a2b');partColor(5,'鼻の色','#462a2b')
    tune('顔の大きさ','face',96,55,125);tune('目の大きさ','eyeSize',100,35,180)
    tune('目の間隔','eyes',100,50,140);tune('口の幅','mouth',96,25,160)
    tune('顔の左右','faceX',0,-10,10)
    tune('顔の上下','faceY',0,-8,8)
    select('片目を調整',eye,{Left:'左目',Right:'右目'},v=>{eye=v;refresh()})
    tune('片目の大きさ','eye'+eye,a.eyeSize??100,35,180)
    tune('中心からの距離','gap'+eye,100,40,130)
    tune('片目の上下','y'+eye,0,-8,8)
    tint('口の色','lip',r[5]?.color||'#462a2b')
    tune('口の線の太さ','lipWidth',100,25,170)
    tune('口角','smile',0,-80,80)
    tune('口の左右','mouthX',0,-8,8)
    tune('口の上下','mouthY',0,-5,5)
    check('目を表示',!a.hideEyes,v=>patch({hideEyes:!v}))
    check('口を表示',!a.hideMouth,v=>patch({hideMouth:!v}))
    panel.append(el('small','目や口を自分で描くには、ここで表示を外して「完了」を押し、パーツの「立体の線を描き足す」を使います。'))
    check('ひげ',a.whiskers,v=>patch({whiskers:v}))
    check('巻き角',r.horns,v=>change({relief:{...r,fine:true,horns:v},form3d:{mode,...a}}))
   }
   tune('毛のふくらみ','wool',86)
   tune('毛の横幅','furWidth',100,60,120)
   if((a.pose??(r.body?'side':'head'))!=='head'){
    tune('足の数','legs',(a.pose??'side')==='side'?4:2,2,4,'本')
    tune('足の間隔','footGap',100,35,125);tune('足先の幅','footWidth',100,35,160)
    tune('足の長さ','leg',100,30,145);tint('足の色','foot','#583632')
   }
  }
  if(mode==='solid')check('金属の反射を抑える',a.enamel,v=>patch({enamel:v}))
  if(mode==='leaf')tint('葉脈','vein','#d3ae55')
  if(mode==='stone'||mode==='drop'){
   select('石と水滴',mode,{stone:'カット石',drop:'水滴'},v=>patch({mode:v,opacity:v==='drop'?24:100}))
   if(mode==='stone'){
    select('石の形',a.cut||'original',{original:'元の形',round:'丸',square:'四角',octagon:'八角',oval:'楕円',pear:'しずく形',marquise:'両端が尖った形'},v=>patch({cut:v}))
    if(!['square','octagon','original'].includes(a.cut||'original'))tune('カット数','facets',16,4,24,'面')
    tune('台座の縁の太さ','bezel',26);tint('縁の色','rim','#dfba7c')
    slider('透け方',Math.round(100*(p.clarity??0)),0,100,v=>change({clarity:v/100}))
   }else tune('水滴の丸み','bulge',63)
   if(mode==='drop'||['marquise','pear'].includes(a.cut))tune('先の細さ','point',38)
   slider('表面の輝き',Math.round(100*(p.shine??.9)),0,100,v=>change({shine:v/100}))
  }
 }
 refresh()
 return refresh
}
