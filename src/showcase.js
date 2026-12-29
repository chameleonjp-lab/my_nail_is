import * as T from 'three'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {softwareRenderer} from './cpu.js'
import {renderStudio} from './gel.js'
import {fitBed} from './bed.mjs'
import {backgrounds,layoutSheet,photoName} from './sheet-layout.mjs'
export const SINGLE_CURL=9

export const styles=['指先をそろえる','軽く曲げる','扇形に開く','横からの艶','一本に寄る','両手で魅せる','10本すべて見せる','両手を軽く握る','裏側を見せる','片手を軽く握る']
export const BOARD=styles.length
const pickerOrder=[0,1,SINGLE_CURL,2,3,4,5,6,7,8]
// These poses hold both hands: one above the other, or side by side with the
// palms open and the fingers curled so that all ten nails face the camera.
export const pair=style=>style===BOARD||style>4&&style<8
const CURLED=7,BELOW=8
const tones=[['#ffffff','#ffffff'],['#fffcf6','#e7d6c9'],['#fff1ef','#cf9b9f'],['#f3effa','#a9b1cb'],['#53414e','#201920'],['#eee2d9','#93787b'],null]
const CLEAR=tones.length-1,STRIPES=CLEAR-1
const rad=Math.PI/180
// The thumb crosses the palm with its nail to the front: bend, twist and swing of
// its three joints in degrees.
const CROSSED=[[12.6,-34,35],[-65,-2.5,12],[-62,-11.5,0]]
const point=()=>new T.Vector3()
export const frame=style=>style===BOARD?[1800,1200]:style===CURLED?[1500,1000]:[1200,1500]
const $=id=>document.getElementById(id)
const surface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}

// The rig owns its own joint transforms. Geometry, textures, optical shaders
// and fitted ornaments stay identical to the workbench, even for relief art.
export function photoRig(root,spec,side){
 const model=cloneRig(root),skin=model.getObjectByName(side+'_Skin')
 model.visible=true
 skin.frustumCulled=false
 const nails=spec.map(p=>model.getObjectByName(side+'_Nail_'+p.name))
 return {model,nails,skin,side}
}
function copyPart(original){
 const n=original.isMesh?new T.Mesh(original.geometry,original.material):new T.Group()
 if(original.userData.film)n.userData.film=original.userData.film
 n.renderOrder=original.renderOrder;n.position.copy(original.position);n.quaternion.copy(original.quaternion);n.scale.copy(original.scale)
 for(const child of original.children)if(!child.userData.w&&!child.userData.guide&&!child.userData.covered&&child.visible)n.add(copyPart(child))
 return n
}
// Board positions are based on the rotated envelopes, including stone height.
// Clone bare nails only when a digit has no applied cap or natural polish.
function board(h,designs,rotation){
 const group=new T.Group(),bounds=new T.Box3(),tips=[]
 let x=0
 for(let j=0;j<designs.length;j++){
  const mesh=designs[j]
  let n
  if(mesh)n=copyPart(mesh)
  else{
   const nail=h.photo.nails[j]
   fitBed(nail,h.spec[j],false)
   n=new T.Mesh(nail.geometry,nail.material)
  }
  n.position.set(0,0,0);n.rotation.set(0,rotation*rad,0)
  const b=new T.Box3().setFromObject(n,true),width=b.getSize(point()).x
  n.position.copy(b.getCenter(point())).negate();n.position.x+=x+width/2
  group.add(n);tips.push(n);bounds.expandByObject(n,true);x+=width+.004
 }
 return {group,bounds,tips}
}
export function compose(h,designs,style,id,rotation=0){
 if(style===BOARD)return board(h,designs,rotation)
 if(designs.some(m=>m?.userData.loose)){
  const group=new T.Group(),bounds=new T.Box3(),tips=[]
  let x=0
  designs.forEach((mesh,j)=>{
   if(!mesh||style===4&&j!==id)return
   const n=copyPart(mesh),b=new T.Box3().setFromObject(n,true),size=b.getSize(point())
   n.position.copy(b.getCenter(point())).negate()
   n.position.x+=x+size.x/2;x+=size.x+.003
   n.rotation.y=rad*(rotation+(style===3?55:style===8?180:0))
   group.add(n);tips.push(n);bounds.expandByObject(n,true)
  })
  return {group,bounds,tips}
 }
 // Reuse the curled fingers and thumb with a separate portrait camera.
 const singleCurl=style===SINGLE_CURL
 if(singleCurl)style=CURLED
 const {skin,model,nails,side}=h.photo
 const sign=side==='R'?1:-1
 const group=new T.Group()
 group.add(model)
 const tips=nails.map((n,j)=>{
  n.clear();fitBed(n,h.spec[j],!!designs[j]?.userData.tip)
  if(!designs[j])return n
  const finish=copyPart(designs[j])
  n.add(finish)
  return finish
 })
 const long=Math.max(...tips.map(t=>{const g=t.geometry;if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox.max.y}))
 // Keep the reference pose through 7 mm. With longer extensions the
 // crossing thumb would conceal the index and middle nails. Swing its
 // base out gradually without altering the design or the two-hand pose.
 const reach=singleCurl?Math.max(...tips.slice(0,3).map((n,i)=>n.geometry.boundingBox.max.y*1000-h.spec[i].L)):0
 const lift=T.MathUtils.clamp((reach-7.001)/33,0,1)
 const deep=style===1
 const curl=deep?(long>.04?.71:1):1
 const angles=[
  [5,9,11,14],[60,66,71,78],[8,11,13,18],[20,27,34,41],[9,12,17,21],[11,14,18,23],[8,11,13,18],
  [172,176,180,182],[6,8,10,13]
 ][style]
 const spread=[[-3,-1,1,4],[1,0,1,3],[8,2,-3,-9],[5,0,-4,-8],[6,1,-4,-9],[-2,-1,1,3],[7,2,-3,-8],[-1,0,2,4],[7,2,-3,-8]][style]
 // The thumb faces another way than the fingers, so it bends about its own nail.
 const hinge=point().set(1,0,0).applyQuaternion(new T.Quaternion(...h.spec[0].q))
 for(let j=0;j<5;j++){
  const joint=h.spec[j].k
  const bones=skin.skeleton.bones
  for(let d=0;d<3;d++){
   const b=bones[joint-2+d],a=(j===0?(deep?21:6):angles[j-1])*rad*curl
   b.quaternion.identity()
   if(style===CURLED&&!j){
    const [x,y,z]=CROSSED[d],adjust=d===0?lift:0
    b.rotateZ(z*sign*rad);b.rotateY((y+41*adjust)*sign*rad);b.rotateX(x*rad)
    continue
   }
   if(!d)b.rotateZ((j===0?[-3,0,4,0,0,9,2,0,4][style]:spread[j-1])*sign*rad)
   b.rotateX(-a*[.27,.47,.26][d])
   if(j===0){b.rotateY(a*(deep?.28:-.5)*sign);if(d)b.rotateOnAxis(hinge,-[0,5,9][d]*rad)}
  }
 }
 const rot=[[16,-5,29],[42*curl+8,12,-16],[21,6,-19],[37,-46,34],[0,0,18],[19,-7,sign===1?17:163],[17,-4,sign===1?-14:194],[0,180,180],[-8,168,-14]][style]
 group.rotation.set(rot[0]*rad,sign*rot[1]*rad,sign*rot[2]*rad,'ZYX')
 if(style===4){
  group.quaternion.identity();group.updateMatrixWorld(true)
  group.quaternion.copy(nails[id].getWorldQuaternion(new T.Quaternion()).invert())
  group.rotateOnWorldAxis(point().set(0,1,0),sign*.15)
  group.rotateOnWorldAxis(point().set(0,0,1),sign*.36)
 }
 if(style===CURLED){group.rotateOnWorldAxis(point().set(0,1,0),sign*.35);group.rotateOnWorldAxis(point().set(0,0,1),sign*.12)}
 if(rotation)group.rotateOnWorldAxis(point().set(0,1,0),rotation*rad)
 group.updateMatrixWorld(true)
 const focus=style===4?[id]:style<3||style>5?[0,1,2,3,4]:[1,2,3,4]
 const bounds=new T.Box3()
 for(const j of focus)bounds.expandByObject(tips[j],true)
 if(style===CURLED){
  // Crop the wrist while keeping even extra-long thumbnail tips in frame.
  const nailTop=bounds.max.y
  bounds.expandByObject(skin,true);bounds.max.y-=.011
  if(singleCurl)bounds.max.y=Math.max(bounds.max.y,nailTop+.004)
 }
 return {group,bounds,focus,tips}
}
function mount(set,style){
 const box=new T.Box3()
 for(const {group,bounds} of set){
  const span=bounds.getSize(point()),offset=bounds.getCenter(point()).negate()
  if(style===CURLED)offset.x+=(set[0].group===group?1:-1)*(span.x/2+.004)
  else if(pair(style)){
   const sign=set[0].group===group?-1:1
   offset.x+=sign*(style===5?.009:0)
   offset.y-=sign*(span.y/2+.004)
  }
  group.position.copy(offset)
  group.updateMatrixWorld(true)
  box.union(bounds.clone().translate(offset))
 }
 const [width,height]=frame(style),sz=box.getSize(point()),ratio=width/height
 const d=Math.max(sz.y,sz.x/ratio,style===4?.035:.045)*(style===4?1.46:style===CURLED?1.03:1.19)
 const center=box.getCenter(point())
 const camera=new T.OrthographicCamera(-d*ratio/2,d*ratio/2,d/2,-d/2,.01,6)
 camera.position.copy(center);camera.position.z=2
 camera.position.y-=Math.max(0,d-sz.y)*(style===4?.05:pair(style)?0:.22)
 if(style===CURLED||style===SINGLE_CURL)camera.position.y=box.max.y-d/2
 camera.updateMatrixWorld()
 return camera
}
// Pixels on the outline are a mix of the hand and nothing. Give them back the
// full colour of the hand, or a transparent picture gets a dark line around it.
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,encoded=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055
export function freeEdge(px){
 for(let i=3;i<px.length;i+=4){
  const a=px[i];if(!a||a===255)continue
  for(let k=i-3;k<i;k++)px[k]=Math.round(255*Math.min(1,encoded(linear(px[k]/255)*255/a)))
 }
}
export function renderPlate(api,set,style,scale=1,stripes=false){
 const [width,height]=frame(style).map(n=>n*scale)
 const camera=mount(set,style),scene=new T.Scene(),renderer=api.renderer
 scene.environment=api.scene.environment;scene.environmentIntensity=api.scene.environmentIntensity
 for(const n of api.scene.children)if(n.isLight)scene.add(n.clone())
 for(const {group} of set)scene.add(group)
 scene.updateMatrixWorld(true)
 const plate=surface(width,height),ctx=plate.getContext('2d')
 try{
  if(renderer.isWebGLRenderer){
   const old=renderer.getRenderTarget()
   const target=new T.WebGLRenderTarget(width,height,{colorSpace:T.SRGBColorSpace,samples:Math.min(renderer.capabilities.maxSamples,4)})
   try{
    renderer.setRenderTarget(target);renderStudio(renderer,scene,camera,stripes)
    // Read into ImageData directly. Undo the WebGL row order with one
    // scratch line instead of a second full-size RGBA buffer.
    const image=ctx.createImageData(width,height),data=image.data
    renderer.readRenderTargetPixels(target,0,0,width,height,new Uint8Array(data.buffer,data.byteOffset,data.byteLength))
    const stride=width*4,row=new Uint8ClampedArray(stride)
    for(let a=0,b=data.length-stride;a<b;a+=stride,b-=stride){
     row.set(data.subarray(a,a+stride))
     data.copyWithin(a,b,b+stride)
     data.set(row,b)
    }
    if(!data.some((v,i)=>i%4===3&&v>128))throw Error('empty frame')
    freeEdge(data);ctx.putImageData(image,0,0)
   }finally{renderer.setRenderTarget(old);target.dispose()}
  }else{
   const cpu=softwareRenderer(true)
   try{
    cpu.setSize(width,height);renderStudio(cpu,scene,camera,stripes)
    ctx.drawImage(cpu.domElement,0,0)
   }finally{cpu.domElement.width=0}
  }
  return {frame:plate,camera}
 }catch(e){plate.width=0;throw e}
}
// The photo rigs are cached for both hands. Their temporary scene and copied
// nail nodes must not retain materials belonging to an earlier work.
function capture(api,hands,source,style,digit,turn,scale,stripes){
 try{
  const set=hands.map(h=>compose(h,source.designs(h),style,digit,turn))
  return renderPlate(api,set,style,scale,stripes).frame
 }finally{
  for(const h of hands){
   h.photo.model.removeFromParent()
   for(const nail of h.photo.nails)nail.clear()
  }
 }
}
// A small picture for the list of works, on white like the studio.
export function thumbnail(api,h,designs,scale=.3){
 const frame=capture(api,[h],{designs:()=>designs},0,1,0,scale,false)
 try{
  const canvas=surface(frame.width,frame.height),c=canvas.getContext('2d')
  c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(frame,0,0)
  return canvas
 }finally{frame.width=0}
}
export function showcase(api){
 const dialog=$('shoot'),preview=$('photograph'),msg=$('shotStatus')
 let output=0,serial=0,caption='',memoTimer,referenceMemo='',pendingMemo=false
 let source=api,name='Nail-Studio',
 style=0,tone=0,side='R',digit=1,turn=0,seq=0,plate=null,url=null,shot=null
 function group(id,labels,handler){
  const row=$(id)
  labels.forEach((label,i)=>{
   const b=document.createElement('button');b.textContent=label;b.onclick=()=>handler(i)
   if(id==='tones'){if(tones[i])b.style.setProperty('--dot',tones[i][1]);else b.className='clear'}
   row.append(b)
  })
  return active=>[...row.children].forEach((b,i)=>{const was=b.getAttribute('aria-pressed')==='true';b.setAttribute('aria-pressed',i===active);if(i===active&&!was&&row.scrollWidth>row.clientWidth+2)row.scrollLeft=b.offsetLeft-row.offsetLeft-40})
 }
 const setOutput=group('shotMode',['手に載せる','爪だけ10本','デザイン表'],i=>{output=i;update()})
 const picker=$('posePicker'),detail=$('sheetDetail'),choices=dialog.querySelector('.shootChoices')
 let sheetRows=[],previewJob=0,session=0,origin
 const highlightPose=group('frames',pickerOrder.map(id=>styles[id]),i=>{style=pickerOrder[i];picker.close();update()})
 const setPose=id=>highlightPose(pickerOrder.indexOf(id))
 const cards=[...$('frames').children]
 cards.forEach((card,index)=>{
  const i=pickerOrder[index]
  card.setAttribute('data-pose',String(i))
  const type=document.createElement('small'),slot=document.createElement('span')
  type.textContent=pair(i)?'両手':i===4?'1本':'片手'
  slot.setAttribute('aria-hidden','true')
  card.prepend(slot,type)
 })
 function clearCards(){
  ++previewJob
  for(const card of cards){
   const slot=card.firstElementChild
   if(slot.firstElementChild)slot.firstElementChild.width=0
   slot.replaceChildren()
  }
 }
 $('closePoses').onclick=()=>picker.close()
 picker.onclose=()=>{if(!picker.open)clearCards()}
 $('poseTitle').onclick=async()=>{
  if(picker.open||output)return
  clearCards()
  const job=previewJob,current=()=>dialog.open&&picker.open&&job===previewJob
  picker.showModal();picker.scrollTop=0
  $('poseMessage').textContent='この作品で見本を準備しています。名前からも選べます。'
  // Render one small frame at a time from the actual nails. No PNG copies
  // or cached rig references survive a closed chooser.
  let failed=0
  for(const [index,i] of pickerOrder.entries()){
   await new Promise(next=>requestAnimationFrame(next))
   if(!current())return
   try{
    const hands=await Promise.all((pair(i)?['L','R']:[side]).map(api.load))
    if(!current())return
    const image=capture(api,hands,source,i,digit,turn,.12,tone===STRIPES)
    cards[index].firstElementChild.append(image)
   }catch{
    if(!current())return
    cards[index].firstElementChild.textContent='見本なし'
    ++failed
   }
  }
  $('poseMessage').textContent=failed?'一部の見本を作れませんでした。名前から選べます。':''
 }
 function showRows(asImage){
  $('readRows').setAttribute('aria-pressed',!asImage)
  $('readImage').setAttribute('aria-pressed',asImage)
  $('sheetRows').hidden=asImage
  $('sheetImage').hidden=!asImage
  if(asImage){
   $('sheetLarge').src=url
   $('sheetImage').scrollTo(0,0)
  }
 }
 $('readRows').onclick=()=>showRows(false)
 $('readImage').onclick=()=>showRows(true)
 $('closeSheet').onclick=()=>detail.close()
 detail.onclose=()=>{
  if(!detail.open){$('sheetLarge').removeAttribute('src');$('sheetRows').replaceChildren()}
 }
 $('inspectSheet').onclick=()=>{
  if(output!==2||!url||detail.open)return
  $('sheetRows').replaceChildren(...sheetRows.map(({name,info})=>{
   const row=document.createElement('details'),label=document.createElement('summary'),text=document.createElement('p')
   label.textContent=name;text.textContent=info
   row.append(label,text);return row
  }))
  showRows(false);detail.showModal();$('sheetRows').scrollTop=0
 }
 const setTint=group('tones',backgrounds,i=>{const redraw=tone===STRIPES||i===STRIPES;tone=i;update(redraw)})
 const setSide=group('shotSide',['右手','左手'],i=>{side=i?'L':'R';update()})
 const setDigit=group('shotFinger',api.names,i=>{digit=i;update()})
 const setAngle=group('shotAngle',['左に傾ける','正面','右に傾ける'],i=>{turn=(i-1)*12;update()})
 let stopDecode,activeCanvas
 function release(){
  // WebKit need not settle decode() when a pending src is removed.
  stopDecode?.()
  $('shareShot').hidden=$('shareHint').hidden=$('retryShot').hidden=true
  $('inspectSheet').disabled=true
  preview.removeAttribute('src');$('saveShot').removeAttribute('href')
  if(url)URL.revokeObjectURL(url)
  url=shot=null
 }
 function clearPlate(){
  if(plate&&plate!==activeCanvas)plate.width=0
  plate=null
 }
 // Only one PNG may be encoding at a time. Changes replace the pending
 // request, including across close/reopen, without retaining unused canvases.
 let encoding=false,queued=false
 function encode(canvas){
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('PNG encoding did not complete')),15000)
   try{canvas.toBlob(b=>{clearTimeout(timer);resolve(b)},'image/png')}
   catch(e){clearTimeout(timer);reject(e)}
  })
 }
 async function decode(){
  if(!preview.decode)return
  let timer
  try{
   await Promise.race([preview.decode(),new Promise((resolve,reject)=>{
    stopDecode=resolve;timer=setTimeout(()=>reject(Error('Preview timeout')),10000)
   })])
  }finally{clearTimeout(timer);stopDecode=null}
 }
 async function finish(id){
  const {width,height}=plate,clear=output!==2&&tone===CLEAR,plain=output!==2&&!clear&&tone!==STRIPES
  const canvas=plain?surface(width,height):plate
  encoding=true;activeCanvas=canvas
  try{
   if(plain){
    const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,width*.88,height)
    g.addColorStop(0,tones[tone][0]);g.addColorStop(1,tones[tone][1])
    c.fillStyle=g;c.fillRect(0,0,width,height)
    c.shadowOffsetX=14;c.shadowOffsetY=24;c.shadowBlur=40;c.shadowColor=tone?'#42182b30':'#42182b1c'
    c.drawImage(plate,0,0)
   }
   const b=await encode(canvas)
   if(id!==seq||!dialog.open)return
   if(!b)throw Error('画像を保存できませんでした。')
   // Do not expose a new save link over a previous frame. If a second
   // tap interrupts decoding, retire that URL only after decoding settles.
   const next=URL.createObjectURL(b)
   preview.src=next
   try{await decode()}
   catch(e){
    if(id===seq&&dialog.open){preview.removeAttribute('src');URL.revokeObjectURL(next);throw e}
   }finally{
    if(id!==seq||!dialog.open)URL.revokeObjectURL(next)
   }
   if(id!==seq||!dialog.open)return
   shot=b;url=next;preview.style.aspectRatio=width+'/'+height;preview.classList.toggle('clear',clear)
   $('saveShot').href=url;setFilename()
   const available=sharable()
   $('shareShot').hidden=!available
   $('shareHint').hidden=false
   $('shareHint').textContent=available?' 写真へは共有から「画像を保存」を選びます。':' この環境では画像を共有できません。ダウンロードをご利用ください。'
   $('inspectSheet').disabled=output!==2
   preview.alt=output===2?'10本のデザイン表。拡大すると指ごとの詳細を確認できます。':output?'爪だけ10本':styles[style]
   msg.textContent=output===1?'上段は左、下段は右。左から親指順です。'+(clear?'市松部分は透明です。':''):clear?'市松模様の所は透明です。ほかの写真や文字の上に重ねられます。':width.toLocaleString('ja')+' × '+height.toLocaleString('ja')+'　画像の長押しでも保存できます。'
  }finally{
   if(canvas!==plate)canvas.width=0
   activeCanvas=null;encoding=false
   if(queued&&dialog.open)update(false)
  }
 }
 async function update(redraw=true,retry=0){
  const id=++seq
  clearTimeout(memoTimer)
  setOutput(output);setPose(style);setSide(side==='R'?0:1);setDigit(digit);setAngle(1+turn/12);setTint(tone)
  $('shotFinger').hidden=!!output||style!==4;$('shotSide').hidden=!!output||pair(style)
  $('poseTitle').hidden=!!output
  $('currentPose').textContent=styles[style]
  $('sheetOptions').hidden=output!==2
  $('shotAngle').hidden=$('lightTitle').hidden=$('tones').hidden=$('tonesTitle').hidden=output===2
  msg.textContent='画像を準備しています…';release()
  if(redraw)clearPlate()
  queued=encoding
  if(queued)return
  try{
   if(!plate){
    const hands=await Promise.all((output||pair(style)?['L','R']:[side]).map(api.load))
    await new Promise(r=>requestAnimationFrame(r))
    if(id!==seq||!dialog.open)return
    if(output===2){
     const sheet=surface(1,1)
     try{
      sheetRows=source.rows()
      plate=layoutSheet(sheet,{title:caption,note:$('sheetMemo').value,rows:sheetRows,
       photos:rotation=>capture(api,hands,source,BOARD,digit,rotation,.75,false)})
     }catch(error){sheet.width=0;throw error}
    }else plate=capture(api,hands,source,output===1?BOARD:style,digit,turn,1,tone===STRIPES)
   }
   await finish(id)
  }catch(e){
   if(id!==seq||!dialog.open)return
   if(!retry){console.warn('撮影を再試行します',e);return update(true,1)}
   release();clearPlate()
   msg.textContent='画像を作れませんでした。'+(output===2?'再試行するか、メモを確認してください。':output?'背景や光の向きを変えて再試行できます。':'ポーズや背景を変えて再試行できます。')
   $('retryShot').hidden=false
   console.warn('画像を作成できませんでした',e)
  }
 }
 // On a phone the share sheet can put the picture straight into the photo library.
 $('retryShot').onclick=()=>update()
 function setFilename(){
  $('saveShot').download=photoName({title:name,id:source.key?.(),mode:output,style,label:styles[style],side,finger:api.names[digit],turn,tone,both:pair(style),stamp:Date.now(),serial:++serial})
 }
 const file=()=>new File([shot],$('saveShot').download,{type:'image/png'})
 function sharable(){
  try{return typeof navigator.share==='function'&&!!navigator.canShare?.({files:[file()]})}catch{return false}
 }
 $('shareShot').onclick=async()=>{
  if(!shot||$('shareShot').disabled)return
  if(!sharable()){
   $('shareShot').hidden=true
   $('shareHint').textContent=' この環境では画像を共有できません。ダウンロードをご利用ください。'
   return
  }
  $('shareShot').disabled=true
  const id=seq
  try{
   await navigator.share({files:[file()]})
   if(id===seq)msg.textContent='共有先で結果を確認してください。'
  }catch(e){
   if(id===seq)msg.textContent=e.name==='AbortError'?'共有をキャンセルしました。':'共有できませんでした。「画像をダウンロード」をお試しください。'
  }finally{$('shareShot').disabled=false}
 }
 // A saved work can be photographed from the list with its own set of nails.
 function open(from,title){
  if(dialog.open)return
  if(source!==api)source.close()
  source=from;name=(title||'Nail-Studio').replace(/[\\/:*?"<>|\s]+/g,'_')
  caption=title||'Nail Studio'
  ++session
  $('sheetMemo').value=referenceMemo=source.note?.()||''
  countMemo()
  $('saveMemo').hidden=!source.key?.()||!source.memo
  busyMemo(false)
  $('memoStatus').textContent=$('saveMemo').hidden?'練習中は画像だけに反映します。':'作品に保存するまでは、今回の画像だけに反映します。'
  const current=from.current(),key=[source.key?.(),current.side,current.digit].join('/')
  if(key!==origin){digit=current.digit;side=current.side;origin=key}
  const view=document.body?.dataset
  if(view?.ns==='C'&&view.nsSide){
   side=view.nsSide;style=+view.nsPose;turn=0;output=0;origin=null
  }
  dialog.showModal();update()
  dialog.scrollTop=choices.scrollTop=0
 }
 function countMemo(){$('memoCount').textContent=$('sheetMemo').value.length+' / 96'}
 $('sheetMemo').oninput=()=>{
  countMemo()
  ++seq;release();queued=false
  if(!encoding)clearPlate()
  $('memoStatus').textContent='この画像だけに反映します。作品のメモは変わりません。'
  msg.textContent='メモを反映中…'
  clearTimeout(memoTimer);memoTimer=setTimeout(()=>{if(dialog.open&&output===2)update()},650)
 }
 function busyMemo(state){
  pendingMemo=state
  $('endShoot').disabled=state
  $('sheetMemo').readOnly=state
  $('saveMemo').disabled=$('refreshSheet').disabled=state
 }
 $('refreshSheet').onclick=()=>{
  referenceMemo=$('sheetMemo').value
  $('memoStatus').textContent='この画像だけに反映します。作品のメモは変わりません。'
  update()
 }
 $('saveMemo').onclick=async()=>{
  if(!source.memo||!source.key?.()||$('saveMemo').disabled)return
  const job=session
  busyMemo(true)
  $('memoStatus').textContent='作品にメモを保存しています…'
  try{
   const ok=await source.memo($('sheetMemo').value)
   if(job!==session||!dialog.open)return
   $('memoStatus').textContent=ok?'このブラウザの作品にメモを保存しました。':'保存できません。空き容量とブラウザの保存設定を確認してください。'
   if(ok){
    referenceMemo=$('sheetMemo').value
    if(source===api){caption=api.title()||caption;name=caption}
   }
   if(output===2)update()
  }catch(e){
   if(job===session&&dialog.open)$('memoStatus').textContent='保存できませんでした。作品一覧で変更を確認してください。'
  }finally{if(job===session)busyMemo(false)}
 }
 $('saveShot').addEventListener('click',e=>{
  if(!url||e.defaultPrevented)return
  setFilename()
  msg.textContent='ダウンロードを開始しました。「ファイル」などで保存先を確認してください。'
 })
 $('openShoot').onclick=()=>{if(api.ready())open(api,api.title())}
 const memoExit=$('memoExit')
 function requestClose(){
  if(pendingMemo)return
  if($('sheetMemo').value!==referenceMemo){if(!memoExit.open)memoExit.showModal();return}
  dialog.close()
 }
 dialog.oncancel=e=>{e.preventDefault();requestClose()}
 $('endShoot').onclick=requestClose
 $('resumeMemo').onclick=()=>{
  memoExit.close()
  if(output!==2){output=2;update()}
  $('sheetMemo').focus()
 }
 $('discardMemo').onclick=()=>{memoExit.close();dialog.close()}
 dialog.onclose=()=>{
  // The close event is queued; it may belong to a previous opening.
  if(dialog.open)return
  ++session;if(memoExit.open)memoExit.close();picker.close();detail.close();clearCards();sheetRows=[]
  clearTimeout(memoTimer);$('sheetMemo').value='';++seq;queued=false;clearPlate();release();if(source!==api)source.close();source=api;api.resume()
 }
 return open
}
