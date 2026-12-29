import {trims} from './filigree.js'
import {newSheet,prepFraction,prep,trace,targets,disc,fits,needsTrim,confirm,paths,previewLift,sealOf} from './transfer.mjs'
import {oval,round,design,enamel,film,motifs,hitSeal,overStroke,sealLayer} from './stickers.js'
import {palette} from './jewels.js'
import {copy} from './art.js'

const tau=2*Math.PI
const by=id=>document.getElementById(id)
function tray(c,s,p){
 c.clearRect(0,0,320,92);round(c,0,0,320,92,14,'#f5e7e6')
 const f=prepFraction(s,p)
 if(['cut','trim'].includes(s.phase)){
  const g=s.phase==='trim'
  if(g){
   enamel(c,s,82,7,156,126)
   c.fillStyle='#fff5e4b8';c.fillRect(78,4,164,42)
  }else{
   round(c,75,8,170,76,5,'#fff')
   for(let k=0;k<3;k++)design(c,s,108+k*52,65,21)
   round(c,77,8,166,38,3,'#eee3e1')
  }
  c.strokeStyle='#793151';c.lineWidth=2;c.setLineDash([4,4])
  c.beginPath();c.moveTo(48,46);c.lineTo(272,46);c.stroke();c.setLineDash([])
  const x=44+222*f
  c.strokeStyle='#8f5a3a';c.beginPath();c.moveTo(x-12,39);c.lineTo(x+18,53);c.moveTo(x-12,53);c.lineTo(x+18,39);c.stroke()
  for(let dy of [-8,8]){oval(c,x-16,46+dy,6,6,'#97445e');oval(c,x-16,46+dy,3,3,'white')}
  return
 }
 const wet=s.phase==='soak',slide=s.phase==='slide'
 if(wet||slide){
  oval(c,86,46,77,44,'#fff');oval(c,86,46,72,39,'#b7dfe4')
  oval(c,86,46,66,34,'#9ccdd9')
 }
 round(c,44,11,84,70,6,wet?'#f3f9fb':'#fff')
 if(!wet){
  c.lineWidth=2;c.strokeStyle='#99546c';c.setLineDash([4,4])
  c.beginPath();c.roundRect(192,11,84,70,6);c.stroke();c.setLineDash([])
 }
 c.save();c.translate(86+146*f*Number(!wet),46)
 if(!wet&&!slide)c.rotate(-.35*Math.sin(Math.PI*f))
 if(s.kind==='gel')enamel(c,s,-21,-34,42,68)
 else{oval(c,0,0,34,34,'#fbffff82');design(c,s,0,0,31)}
 c.restore()
 if(wet){
  round(c,44,11,84,70,6,'rgba(76,162,209,'+f*.68+')')
  c.strokeStyle='#256a8d';c.lineWidth=4;c.beginPath();c.arc(86,46,36,-tau/4,tau*(f-.25));c.stroke()
  c.fillStyle='#275166';c.font='bold 19px system-ui';c.fillText(Math.floor(100*f)+'%',197,53)
 }
}
function marks(c,s){
 const {x,y,rx,ry}=disc(s)
 c.lineWidth=5
 if(s.phase==='place'){
  c.strokeStyle=fits(s)?'#fffcdd':'#ff7549';c.setLineDash([12,7]);c.beginPath()
  if(s.kind==='gel')c.roundRect((x-rx)*512,(y-ry)*896,rx*1024,ry*1792,21)
  else c.ellipse(x*512,y*896,rx*512,ry*896,0,0,tau)
  c.stroke();c.setLineDash([])
 }
 for(let [i,t] of targets(s).entries()){
  const a=t.x*512,b=t.y*896
  if(s.covered&(1<<i)){
   if(s.phase.startsWith('coat'))oval(c,a,b,57,57,'#fffaff20')
   continue
  }
  const dry=s.phase==='dry',press=s.phase==='press',r=dry?23:press?17:13
  if(press){
   c.strokeStyle='#fff1cb';c.setLineDash([8,6]);c.beginPath();c.moveTo(x*512,b);c.lineTo(a,b);c.stroke();c.setLineDash([])
   oval(c,x*512,b,13,13,'#fff1cb')
  }
  oval(c,a,b,r+4,r+4,'#643451')
  oval(c,a,b,r,r,dry?'#6cd6f4':press?'#f3c365':'#fdf6e5')
  oval(c,a-r*.28,b-r*.3,r*.33,r*.24,dry?'white':'#b1606d')
 }
}
const instructions={
 cut:'下の点線を左から右へなぞり、柄を切り出します。',
 soak:'水に浮かぶ絵柄を100%まで長押しして離します。',
 slide:'左の絵柄だけを、右の点線の中まで滑らせます。',
 peel:'左のシールを右へ引き、台紙から剥がします。',
 place:'爪の表をなぞって柄の位置を調整します。',
 trim:'下の点線を左から右へなぞり、余りを切ります。',
 dry:'爪の青い水滴を押さえ、水分を取ります。',
 press:'爪の中央の白い点から左右の金色の点へ、片側ずつ押し広げます。',
 coat:'爪にある白い点をなぞり、縁と中央を透明な層で覆います。',
 coat2:'もう一度、縁と中央の白い点をなぞり、透明な層を重ねます。',
 cure:'縁を確認したらライトで固めます。',
 done:'固定しました。画面を回転して仕上がりを確認できます。'
}
const traySteps=['cut','trim','slide','peel','soak']
export function transfers(api){
 const panel=by('sealPanel'),table=by('sealTray'),advance=by('sealNext'),prompt=by('sealGuide')
 table.getContext("2d").setTransform(2,0,0,2,0,0)
 let state,base,pointer,frame,rest,first,started=false
 // The quick way puts a finished sheet where the nail is pressed. The way with
 // every step stays as practice.
 let way=0,quick=null
 const cards=[...motifs.map((name,pattern)=>({kind:'water',pattern,name})),...motifs.slice(0,3).map((name,pattern)=>({kind:'gel',pattern,name:'全面の'+name}))]
 const picture=(s,label)=>{
  const b=document.createElement('button'),p=document.createElement('canvas'),t=document.createElement('span')
  p.width=p.height=96
  if(s.kind==='gel')enamel(p.getContext('2d'),{pattern:s.pattern,angle:0},21,3,54,90)
  else design(p.getContext('2d'),{pattern:s.pattern,detail:s.detail,angle:0},48,48,45)
  t.textContent=label;b.append(p,t);return b
 }
 for(const c of cards)by('sealCards').append(picture(c,c.name))
 const nameOf=s=>s.detail?trims[s.detail.style]:(s.kind==='gel'?'全面の':'')+motifs[s.pattern]
 const placed=()=>api.work().seals||[]
 // Which sticker on the nail the sliders and the buttons act on.
 let chosen=-1,preview=null,ghost=null
 const ghostly=()=>quick&&chosen<0&&api.ready()
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 function show(list,plain){
  if(!base)return
  const tx=api.solo().material.map,c=tx.image.getContext('2d')
  c.clearRect(0,0,512,896);c.drawImage(base,0,0);overStroke(c,list,api.ratio())
  // The sample of the next sticker is lighter than a real one.
  if(!plain&&ghostly()){
   ghost??={x:.5,y:.5}
   c.globalAlpha=.6;c.drawImage(sealLayer([sampleSeal()],api.ratio()),0,0);c.globalAlpha=1
  }
  // The side of the nail takes its colour from this corner.
  c.clearRect(0,0,5,5);c.drawImage(base,0,0,5,5,0,0,5,5)
  tx.needsUpdate=true;api.render()
 }
 const sampleSeal=()=>{
  const {kind,pattern,angle,size,color,edge}=quick,gel=kind==='gel'
  return {kind,pattern,angle,size,color,edge,detail:quick.detail,opacity:quick.opacity,x:gel?.5:clamp(ghost.x,.03,.97),y:gel?.93:clamp(ghost.y,.02,.98)}
 }
 function put(){
  if(!ghostly())return
  const next=[...placed(),sampleSeal()]
  if(!keep(next,true))return
  if(quick.kind!=='gel')ghost={x:ghost.x,y:ghost.y>.6?ghost.y-.25*quick.size:ghost.y+.25*quick.size}
  show(next);face();api.undoNote(quick.kind==='gel'?'爪全体に貼りました':'貼りました')
 }
 function face(){
  const q=!!quick
  panel.classList.toggle('quick',q);api.on('sealWay',way)
  api.on('sealCards',q&&!quick.detail?cards.findIndex(c=>c.kind===quick.kind&&c.pattern===quick.pattern):-1)
  if(!q){api.bar(null);return}
  const list=placed();if(!list[chosen])chosen=-1
  by('sealAngleRow').hidden=false;by('sealSizeRow').hidden=quick.kind==='gel'
  by('sealAngle').value=quick.angle;by('sealDeg').textContent=quick.angle+'°'
  by('sealSize').value=quick.size;by('sealSizeOut').textContent=Math.round(quick.size*100)+'%'
  detailFace()
  api.on('sealHue',quick.color?palette.indexOf(quick.color)+1:0)
  by('sealOn').hidden=!list.length
  by('sealPlaced').replaceChildren(...list.map((s,i)=>{const b=picture(s,nameOf(s));b.onclick=()=>pick(i);return b}))
  api.on('sealPlaced',chosen)
  by('sealSay').textContent=chosen<0?'柄を選ぶと、爪の上に見本が出ます。向き・大きさ・色を決めてから貼れます。':'選んでいるシールの向き・大きさ・色を変えられます。爪の上で押したまま動かすと、場所が変わります。'
  api.bar(chosen<0?null:nameOf(list[chosen])+' '+(chosen+1)+'/'+list.length)
 }
 function pick(i){
  chosen=i;preview=null
  const s=placed()[i]
  if(s)Object.assign(quick,{kind:s.kind,pattern:s.pattern,angle:s.angle,size:s.size,color:s.color,detail:s.detail,opacity:s.opacity})
  show(placed());face()
 }
 function keep(list,fresh){
  if(api.work().layer?.reserve){show(placed());api.note('アートの型を外してから貼ってください');return false}
  api.save();api.put(list)
  if(fresh)api.cure()
  return true
 }
 function change(values,live){
  Object.assign(quick,values)
  const list=placed()
  if(list[chosen]){
   const next=list.slice()
   next[chosen]={...list[chosen],...values}
   // The cut is in nail coordinates. A colour edit must not uncover paint.
   if(['x','y','size','angle'].some(k=>k in values&&values[k]!==list[chosen][k]))next[chosen].cut=null
   if(live){preview=next;show(next)}
   else{preview=null;keep(next)}
  }else show(list)
  face()
 }
 const settle=()=>{if(preview){const next=preview;preview=null;if(keep(next))face()}}
 function take(){
  const list=placed();if(!list[chosen])return
  const name=nameOf(list[chosen]),next=list.filter((_,i)=>i!==chosen);chosen=-1
  if(keep(next)){show(next);face();api.undoNote(name+'のシールをはがしました')}
 }
 function double(){
  const s=placed()[chosen];if(!s)return
  if(s.kind==='gel'){api.note('全面のシールは、1枚で爪全体をおおいます');return}
  const y=s.y>.6?s.y-.2:s.y+.2,next=[...placed(),{...s,x:clamp(s.x+.06,.03,.97),y,cut:null,covers:undefined,surfaceCut:undefined}]
  if(keep(next,true)){chosen=next.length-1;show(next);face()}
 }
 // The next sticker is chosen here. What already sits on the nail stays.
 const fields=['count','curve','weight','primary','secondary','opacity']
 const ctrl=k=>by('trim'+k[0].toUpperCase()+k.slice(1))
 const style=by('trimStyle')
 for(const [k,label] of Object.entries(trims))style.add(new Option(label,k))
 style.onchange=()=>{
  if(!quick)return
  const t=style.value
  if(!t){by('sealCards').firstElementChild.click();return}
  chosen=-1;preview=null;ghost={x:.5,y:.5}
  const detail={style:t,primary:ctrl('primary').value,secondary:ctrl('secondary').value,
   count:({ribbon:6,fir:4,bloom:5,ring:20,strand:14,check:6,mesh:9})[t]||15,
   weight:({spots:14,shell:18,stars:10,ring:9,strand:7,heart:2,glow:10})[t]||4,
   curve:['strand','cord','tip'].includes(t)?22:0}
  Object.assign(quick,{detail,kind:'water',pattern:0,color:null,opacity:100,angle:0,
   size:['strand','cord','check','tip','mesh','spots'].includes(t)?2.2:1})
  api.front();show(placed());face()
 }
 by('trimCenter').onclick=()=>{
  if(!quick)return
  api.front();ghost={x:.5,y:.5}
  if(chosen>=0){
   if(quick.kind!=='gel')change({x:.5,y:.5})
  }else put()
 }
 function detailFace(){
  const d=quick.detail,t=d?.style
  by('trimCenter').hidden=quick.kind==='gel'
  by('trimCenter').textContent=chosen<0?'中央に貼る':'中央に戻す'
  by('trimTools').hidden=!d;by('sealHue').hidden=!!d;style.value=t||''
  for(const k of fields){
   if(!d&&k!=='opacity')continue
   const e=ctrl(k),value=k==='opacity'?quick.opacity??100:d[k]
   if(k==='count'){
    e.parentElement.hidden=['cord','edge','tip','heart','glow'].includes(t)
    e.max=t==='bloom'?18:t==='fir'?9:36
   }
   if(k==='weight')e.parentElement.hidden=t==='check'
   if(k==='curve'){
    e.parentElement.hidden=['stars','shell','spots','check','heart'].includes(t)
    e.labels[0].textContent=['ring','edge','glow'].includes(t)?'縦の長さ':t==='bloom'?'花びらの幅':t==='mesh'?'うねり':t==='ribbon'?'輪の高さ':t==='fir'?'枝の広がり':'曲がり'
   }
   if(k==='secondary')e.parentElement.hidden=t==='cord'||t==='edge'
   e.value=value
   if(e.type==='range')e.nextElementSibling.textContent=value+(k==='opacity'?'%':'')
  }
 }
 for(const k of fields){
  const e=ctrl(k)
  e.oninput=()=>{
   if(!quick)return
   const v=e.type==='color'?e.value:+e.value
   if(k==='opacity')change({opacity:v},true)
   else if(quick.detail)change({detail:{...quick.detail,[k]:v}},true)
  }
  e.onchange=settle
 }
 api.click('sealCards',i=>{if(quick){chosen=-1;preview=null;Object.assign(quick,{detail:null,opacity:100,kind:cards[i].kind,pattern:cards[i].pattern});show(placed());face()}})
 by('sealHue').replaceChildren(...['もとの色','アイボリー','ゴールド','シルバー','ピンク','ルビー','紫','青緑','ネイビー'].map((name,i)=>{
  const b=document.createElement('button');b.title=name;b.ariaLabel=name
  if(i)b.style.backgroundColor=palette[i-1];else b.textContent='もと'
  return b
 }))
 api.click('sealHue',i=>{if(quick)change({color:i?palette[i-1]:null})})
 by('sealSize').oninput=()=>{if(quick)change({size:+by('sealSize').value},true)}
 by('sealSize').onchange=settle;by('sealAngle').onchange=settle
 by('sealClear').onclick=()=>{
  const n=placed().length;if(!quick||!n)return
  chosen=-1;if(keep([])){show([]);face();api.undoNote('シールを'+n+'枚はがしました')}
 }
 api.click('sealWay',i=>{if(i!==way)protect(()=>{way=i;if(state||quick)open()},false)})
 function update(message){
  if(!state)return
  const {kind,phase}=state,placing=phase==='place',gel=kind==='gel'
  const allow=placing&&fits(state)
  const sites=targets(state)
  by('sealCount').textContent=(paths[kind].indexOf(phase)+1)+' / '+paths[kind].length
  let line=instructions[phase]
  if(placing){
   if(gel)line='シートの根元を爪の根元近く、左右の中央に合わせます。'
   if(state.x!=null&&!allow)line=gel?'照準を根元寄りの中央に合わせてください。':'柄がはみ出ています。中央に寄せてください。'
   if(allow&&needsTrim(state)&&!gel)line='横にはみ出した部分は、位置を決めてから切ります。'
  }
  if(phase==='press'&&gel)line='柔らかいシートを、中央の白い点から左右の金色の点へ押し広げます。'
  if(phase==='done'&&gel)line='シートを固めました。位置は固定され、形を変えずに回転できます。'
  if(sites.length)line+='　残り'+sites.filter((_,i)=>!(state.covered&(1<<i))).length+'か所'
  prompt.textContent=message||line
  by('sealAngleRow').hidden=!placing
  table.hidden=!traySteps.includes(phase)
  if(!table.hidden)tray(table.getContext('2d'),state,pointer)
  table.setAttribute?.('aria-label',line)
  by('sealMotif').disabled=!['cut','peel','place'].includes(phase)
  by('sealAngle').value=state.angle;by('sealDeg').textContent=state.angle+'°'
  advance.hidden=!placing&&phase!=='cure'
  advance.textContent=placing?'位置を決定':'硬化して仕上げる'
  advance.disabled=placing?!allow:phase!=='cure'
  by('sealAgain').textContent=phase==='done'?'もう1枚':'やり直す'
  by('studio').classList.toggle('sealInProgress',phase!=='done')
  started=phase!=='done'&&phase!==first
 }
 function draw(s){
  if(!base||!api.solo())return
  const g=api.solo().geometry,{position,uv}=g.attributes
  if(rest){
   for(let n=0;n<49*55;n++)position.setZ(n,rest[n]+api.out()*previewLift(s,uv.getX(n),uv.getY(n)))
   position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
  }
  const tx=api.solo().material.map,c=tx.image.getContext('2d')
  c.drawImage(base,0,0)
  if(s?.x!=null){
   film(c,s);marks(c,s)
   // The side and back use one texel from this corner.
   c.drawImage(base,0,0,5,5,0,0,5,5)
  }
  tx.needsUpdate=true;api.render()
 }
 function dropPointer(){
  pointer=null;cancelAnimationFrame(frame)
 }
 // Keep only the step data. Recreate the texture and geometry for the
 // current nail when returning, without sharing rendered previews.
 const drafts=new Map()
 let owner='',prompting=false
 async function decide(canPark,label){
  if(prompting)return 'stay'
  prompting=true
  const dialog=document.createElement('dialog')
  dialog.className='ns-modal seal-decision'
  dialog.setAttribute('aria-labelledby','sealDecision')
  document.body.append(dialog)
  const title=document.createElement('h2'),message=document.createElement('p')
  title.id='sealDecision';message.textContent=label
  const ask=(text,items)=>new Promise(resolve=>{
   title.textContent=text
   dialog.replaceChildren(title,message)
   for(const [id,caption,value] of items){
    const b=document.createElement('button')
    b.id=id;b.textContent=caption;b.className='ns-b '+(value==='discard'?'nl-danger':'ns-outline')
    b.onclick=()=>resolve(value);dialog.append(b)
   }
   dialog.oncancel=e=>{e.preventDefault();resolve('stay')}
   dialog.onclose=()=>resolve('stay')
   if(!dialog.open)dialog.showModal()
   dialog.querySelector('button').focus()
  })
  try{
   let answer=canPark?await ask('シールの途中です',[['parkSeal','元の指に残して移動','park'],['keepSeal','このまま続ける','stay'],['dropSeal','準備を破棄する','discard']]):'discard'
   if(answer==='discard')answer=await ask('途中の準備を破棄しますか？',[['keepSeal','準備を続ける','stay'],['discardSeal','破棄して移動','discard']])
   return answer
  }finally{dialog.close();dialog.remove();prompting=false}
 }
 const progress=()=>api.label()+' ・ '+by('sealType').selectedOptions[0].textContent+' '+by('sealCount').textContent+' 工程'
 async function protect(next,canPark=true){
  if(!started)return next()
  const active=state,answer=await decide(canPark,progress())
  if(answer==='stay'||active!==state)return
  if(answer==='park')drafts.set(owner,{state,label:progress()})
  started=false
  next()
 }
 async function canExit(){
  if(!started&&!drafts.size)return true
  const labels=Array.from(drafts.values(),d=>d.label)
  if(started)labels.push(progress())
  return await decide(false,labels.join('、')+'。貼り終えたシールは残ります。')==='discard'
 }
 let last={}
 function close(){
  if(started)drafts.set(owner,{state,label:progress()})
  dropPointer()
  if(quick)last={kind:quick.kind,pattern:quick.pattern,angle:quick.angle,size:quick.size,color:quick.color,detail:quick.detail,opacity:quick.opacity}
  if(base){if(quick){if(api.solo())show(placed(),true)}else draw(null);base.width=0;base=null}
  state=rest=quick=preview=null;chosen=-1;started=false;panel.hidden=true;api.bar(null)
  by('studio').classList.remove('sealInProgress')
 }
 function open(){
  close()
  owner=api.target()
  const held=drafts.get(owner)
  if(held){
   way=1;by('sealType').value=held.state.kind;by('sealMotif').selectedIndex=held.state.pattern
   api.on('sealWay',way)
  }
  const uv=api.solo().geometry.attributes.uv
  let edge=0
  for(let i=49*54;i<49*55;i++)edge=Math.max(edge,uv.getY(i))
  if(!way){
   quick={...newSheet('water',Math.min(.46,edge)),pattern:0,angle:0,size:1,color:null,...last,edge:Math.min(.46,edge)}
   base=api.plain();panel.hidden=false
   ghost=null;api.front();face();show(placed());return
  }
  face()
  state={...newSheet(by('sealType').value,Math.min(.46,edge)),pattern:by('sealMotif').selectedIndex,ratio:api.ratio()}
  const position=api.solo().geometry.attributes.position
  if(state.kind==='gel'&&position)rest=Float32Array.from({length:49*55},(_,i)=>position.getZ(i))
  base=copy(api.solo().material.map.image)
  panel.hidden=false;first=state.phase
  if(held){
   state={...held.state,edge:state.edge,ratio:state.ratio}
   drafts.delete(owner);draw(state)
  }
  api.front();update()
 }
 by('sealType').onchange=by('sealAgain').onclick=()=>{
  if(!state)return
  const next=by('sealType').value
  by('sealType').value=state.kind
  protect(()=>{by('sealType').value=next;open()},false)
 }
 by('sealMotif').onchange=()=>{
  if(!state||by('sealMotif').disabled)return
  state={...state,pattern:by('sealMotif').selectedIndex};draw(state);update()
 }
 by('sealAngle').oninput=()=>{
  if(quick){change({angle:+by('sealAngle').value},true);return}
  if(state?.phase!=='place')return
  state={...state,angle:+by('sealAngle').value};draw(state);update()
 }
 advance.onclick=()=>{
  if(!state||advance.disabled)return
  const after=confirm(state)
  if(after===state)return
  if(after.phase==='done'){
   const seal=sealOf(after)
   if(!seal||api.work().layer?.reserve){update('アートの型を外してから、もう一度試してください。');return}
   api.save();base.width=0;base=null
   api.put([...placed(),seal])
   api.cure();api.turn()
  }
  state=after;draw(state);update()
 }
 function xy(e){
  const r=table.getBoundingClientRect()
  return {x:(e.clientX-r.left)*320/r.width,y:(e.clientY-r.top)*92/r.height}
 }
 function redraw(){
  if(!pointer)return
  pointer.duration=performance.now()-pointer.time
  tray(table.getContext('2d'),state,pointer)
  if(state.phase==='soak'&&pointer.duration<1000)frame=requestAnimationFrame(redraw)
 }
 table.onpointerdown=e=>{
  if(!state||table.hidden||pointer||e.button!==0)return
  if(e.isTrusted)table.setPointerCapture(e.pointerId)
  const {x,y}=xy(e)
  pointer={id:e.pointerId,x,y,startX:x,startY:y,time:performance.now()}
  redraw()
 }
 table.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return
  Object.assign(pointer,xy(e))
  if(state.phase==='soak'&&Math.hypot(pointer.x-pointer.startX,pointer.y-pointer.startY)>=33)pointer.interrupted=true
  cancelAnimationFrame(frame);redraw()
 }
 table.onpointerup=e=>{
  if(pointer?.id!==e.pointerId)return
  const result=prep(state,{...pointer,...xy(e),duration:performance.now()-pointer.time})
  const failed=state===result
  dropPointer();state=result;update(failed?'もう一度。'+instructions[state.phase]:null)
 }
 table.onlostpointercapture=table.onpointercancel=e=>{
  if(pointer?.id===e.pointerId){dropPointer();update()}
 }
 function interrupt(){if(pointer){dropPointer();update()}}
 window.addEventListener('blur',interrupt)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
 function touch(str,p){
  if(quick){
   if(!str.begun){
    if(!p)return str.careful?'sight':undefined
    str.begun=p
    const i=hitSeal(placed(),api.ratio(),p)
    if(i>=0){pick(i);str.at=i;return}
    if(str.careful){if(chosen>=0)pick(-1);return 'sight'}
    const gel=quick.kind==='gel',{kind,pattern,angle,size,color,edge}=quick
    str.at=placed().length;str.fresh=str.mark=true
    str.list=[...placed(),{kind,pattern,angle,size,color,edge,detail:quick.detail,opacity:quick.opacity,x:gel?.5:clamp(p.x,.03,.97),y:gel?.93:clamp(p.y,.02,.98)}]
   }else{
    const from=(str.list||placed())[str.at]
    if(!p||from.kind==='gel'||!str.mark&&Math.hypot(p.x-str.begun.x,(p.y-str.begun.y)*1.75)<.025)return
    const own=str.fresh?null:placed()[str.at]
    str.list=(str.list||placed()).slice();str.mark=true
    str.list[str.at]={...from,cut:null,x:clamp(p.x+(own?own.x-str.begun.x:0),.03,.97),y:clamp(p.y+(own?own.y-str.begun.y:0),.02,.98)}
   }
   show(str.list,true);return
  }
  if(!state||!table.hidden||state.phase==='cure'||state.phase==='done')return
  str.sheetPoints??=[]
  if(str.sheetPoints.length<256)str.sheetPoints.push(p)
  else {str.sheetPoints.splice(0,2);str.sheetPoints.push(null,p)}
  draw(trace(state,str.sheetPoints,false))
 }
 function finish(str){
  if(quick){
   if(!str.mark){show(placed());return}
   if(!keep(str.list,str.fresh))return
   chosen=str.at;show(str.list);face()
   api.note(!str.fresh?'シールを動かしました':quick.kind==='gel'?'爪全体に貼りました。画面の下の「外す」で、はがせます':'貼りました。押したまま動かすと、場所を変えられます');return
  }
  if(!state||!str.sheetPoints)return
  state=trace(state,str.sheetPoints)
  draw(state);update()
 }
 return {protect,canExit,hasDrafts:()=>drafts.size>0,clearDrafts:()=>drafts.clear(),open,close,touch,finish,put,ghost:()=>ghostly()&&quick.kind!=='gel'?ghost:null,whole:()=>!!ghostly()&&quick.kind==='gel',aimAt(x,y){ghost={x,y};show(placed())},repaint:()=>{if(quick)show(placed())},started:()=>started,active:()=>!!(state||quick),quick:()=>!way,cancel:()=>quick?show(placed()):draw(state),
  take,double,refresh:()=>{if(quick)face()},
  focus:()=>{const s=quick&&(placed()[chosen]||(ghostly()&&ghost?sampleSeal():null));return s&&s.kind!=='gel'?s:null}}
}
