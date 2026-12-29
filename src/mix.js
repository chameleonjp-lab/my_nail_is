import {rememberColour,swatchesOf,cropWindow,photoProblem,sampleArea} from './studio-colours.mjs'
import {pigment,mix,search,error,robust} from './pigment.mjs'
import {surface} from './forms.mjs'
const $=id=>document.getElementById(id),clamp=n=>Math.min(255,Math.max(0,Math.round(n)))
const hex=a=>'#'+a.map(n=>clamp(n).toString(16).padStart(2,'0')).join('')
const rgb=c=>c.match(/../g) && c.slice(1).match(/../g).map(x=>parseInt(x,16))
const palette=['#ffffff','#f9ece4','#ebc3ad','#ca9880','#956a54','#624135','#402532','#18121e','#000000','#fcdce3','#d78d91','#a93558']
for(let h of [354,13,32,49,85,142,171,198,220,257,287,326]){
 for(let [s,l] of [[.65,.91],[.52,.78],[.37,.62],[.73,.64],[.85,.49],[.62,.37],[.46,.22]]){
 let f=n=>{let k=(n+h/30)%12;return 255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))}
 palette.push(hex([f(0),f(8),f(4)]))
 }}
export const swatches=palette.map(c=>pigment(rgb(c)))
export function closest(c){
 let [i,j,t]=search(swatches,rgb(c))
 return [palette[i],palette[j],t]
}
export function mixer(open,apply,library){
 const dlg=$('mix')
 let destination=null,referenceOnly=false,grouped=[],photo=null,center=[.5,.5],scale=1,box,drag=null,pinned=false,focus=[.5,.5]
 let inp=0,original,model,style,result,target,revision=0
 function sample(el,col){
  let c=el.getContext('2d'),p=model,s=style,j=s.j,E=s.E
  c.clearRect(0,0,180,220);c.save();c.translate(90,208);let scale=Math.min(12,192/(p.L+E));c.scale(scale,-scale)
  c.beginPath();let point=(x,y)=>{let [u,v]=surface(p,j,E,x,y);c.lineTo(u,v)}
  for(let k=0;k<=80;k++)point(-1,k/80)
  for(let k=0;k<=80;k++)point(k/40-1,1)
  for(let k=80;k>=0;k--)point(1,k/80)
  for(let k=80;k>=0;k--)point(k/40-1,0)
  c.closePath();c.shadowColor='#45132938';c.shadowBlur=8;c.shadowOffsetY=5;c.fillStyle=col;c.fill();c.shadowColor='transparent'
  let grad=c.createLinearGradient(-p.W*.53,0,p.W*.55,1)
  ;['#2b0a2055','#ffffff00','#ffffff25','#ffffff00','#30071726','#370b2755'].forEach((v,i)=>grad.addColorStop([0,.13,.3,.5,.86,1][i],v))
  c.fillStyle=grad;c.fill();c.clip();c.fillStyle='#ffffff96';c.beginPath();c.ellipse(-p.W*.27,(p.L+E)*.54,.26,(p.L+E)*.27,-.045,0,Math.PI*2);c.fill();c.restore()
 }
 const a=$('aMix'),b=$('bMix'),t=$('ratio')
 function paint(){
  result=+t.value===0?a.value:+t.value===100?b.value:hex(mix(pigment(rgb(a.value)),pigment(rgb(b.value)),t.value/100))
  $('mixFormula').textContent=a.value+' × '+(100-t.value)+'%  ＋  '+b.value+' × '+t.value+'%'
  $('diff').textContent='目標との色差（目安） '+(Math.sqrt(error(rgb(result),rgb(target)))/3).toFixed(1)+' / 255'
  $('newHex').textContent=result;sample($('after'),result)
  $('pickA').classList.toggle('on',!inp);$('pickB').classList.toggle('on',!!inp)
  refreshSelection()
  for(let btn of $('tray').children)btn.classList.toggle('chosen',btn.title===(inp?b:a).value)
 }
 function goal(col){target=col;$('target').value=col;$('code').value=col;$('codeMsg').textContent=''}
 // The colour that was asked for is used as it is. Two paints only imitate it on request.
 function exact(){a.value=target;t.value=0;paint()}
 function auto(){[a.value,b.value,t.value]=closest(target);paint()}
 for(let col of palette){let btn=document.createElement('button');btn.style.background=btn.title=col;btn.setAttribute('aria-label',col);btn.onclick=()=>{(inp?b:a).value=col;paint()};$('tray').append(btn)}
 $('pickA').onclick=()=>{inp=0;paint()};$('pickB').onclick=()=>{inp=1;paint()}
 for(let el of [a,b,t])el.oninput=paint
 const read=()=>{
  const v=$('code').value.normalize('NFKC').trim().replace(/^#/,'').toLowerCase()
  return /^[a-f0-9]{6}$/.test(v)?'#'+v:/^[a-f0-9]{3}$/.test(v)?'#'+[...v].map(c=>c+c).join(''):null
 }
 // False while the typed number is not a colour yet, so nothing is applied by mistake.
 function typed(ask=true){
  const col=read()
  if(!col){$('codeMsg').textContent='色番号は、#ff66aa のように0〜9とa〜fの6文字で入れてください。';if(ask)$('code').focus();return false}
  if(col!==target){goal(col);exact()}
  return true
 }
 $('target').oninput=e=>{goal(e.target.value);exact()}
 $('code').oninput=()=>{const col=read();$('codeMsg').textContent='';if(col&&$('code').value.trim().replace('#','').length===6){goal(col);exact()}}
 $('code').onchange=()=>typed(false)
 $('auto').onclick=()=>{if(typed())auto()}
 $('exact').onclick=()=>{if(typed())exact()}
 $('cancelMix').onclick=()=>dlg.close()
 function refreshSelection(){
  const value=result.toLowerCase()
  const registered=swatchesOf(library.get())
  $('swatchName').value=registered.find(c=>c.color===value)?.name||''
  $('dropSwatch').disabled=!registered.some(c=>c.color===value)
  for(const chip of $('colourChips').children)chip.setAttribute('aria-pressed',chip.dataset.color===value)
  $('swatchInfo').textContent=''
  if($('replacePalette').open)previewReplace()
 }
 function chips(){
  const map=new Map()
  for(const {color,name} of swatchesOf(library.get()))map.set(color,name||color)
  for(const g of grouped)for(const c of g.colors)if(!map.has(c))map.set(c,c)
  $('colourChips').replaceChildren(...Array.from(map,([color,name])=>{
   const b=document.createElement('button'),i=document.createElement('i')
   b.type='button';i.style.backgroundColor=color;b.append(i,document.createTextNode(name));b.title=name+' '+color;b.dataset.color=color
   b.onclick=()=>{goal(color);exact()};return b
  }))
  refreshSelection()
 }
 function keep(name){
  if(!library.active())return
  const list=rememberColour(library.get(),result,name)
  if(!list){$('swatchInfo').textContent='登録は96色までです。使わない色の登録を外してください。';return}
  library.set(list);chips();$('colourChips').scrollLeft=0
  $('swatchInfo').textContent=(list[0].name||result)+' を登録しました（'+list.length+'色）'
 }
 $('addSwatch').onclick=()=>{if(typed())keep($('swatchName').value)}
 $('dropSwatch').onclick=()=>{
  const next=swatchesOf(library.get()).filter(c=>c.color!==result)
  library.set(next);chips();$('swatchInfo').textContent='登録を外しました。爪に使った色は引き続き表示されます。'
 }
 function checkedRows(){return [...$('replaceRows').querySelectorAll('input:checked')].map(b=>grouped[+b.value])}
 function selectionCount(){
  const n=checkedRows().length
  $('replaceNow').disabled=!n||result===$('toSwatch').value
  $('replaceNow').textContent=n?n+'か所を '+$('toSwatch').value+' に変更':'対象が選ばれていません'
  $('replaceAll').textContent=n?'全解除':'全選択'
 }
 function previewReplace(){
  $('fromSwatch').textContent=result
  const rows=[]
  grouped.forEach((entry,i)=>{
   if(entry.readOnly||!entry.colors.includes(result))return
   const label=document.createElement('label'),box=document.createElement('input')
   box.type='checkbox';box.checked=!entry.label.includes('（控え）');box.value=i
   label.append(box,document.createTextNode(entry.label));rows.push(label)
  })
  $('replaceRows').replaceChildren(...rows);selectionCount()
 }
 $('replacePalette').ontoggle=()=>{if($('replacePalette').open)previewReplace()}
 $('toSwatch').oninput=$('replaceRows').onchange=selectionCount
 $('replaceAll').onclick=()=>{
  const yes=!checkedRows().length
  for(const box of $('replaceRows').querySelectorAll('input'))box.checked=yes
  selectionCount()
 }
 $('replaceNow').onclick=()=>{
  const selected=checkedRows()
  if(selected.length&&library.replace(selected,result,$('toSwatch').value))dlg.close()
  else $('swatchInfo').textContent='色を置き換えられません。作業を終えてからもう一度試してください。'
 }
 $('applyMix').onclick=()=>{
  if(referenceOnly){dlg.close();return}
  if(!typed())return
  if(destination){
   if(destination.isConnected&&!destination.disabled&&destination.value!==result){
    destination.value=result
    destination.dispatchEvent(new Event('input',{bubbles:true}))
    destination.dispatchEvent(new Event('change',{bubbles:true}))
   }
  }else apply(result)
  dlg.close()
 }
 const patch=document.createElement('canvas')
 const shot=$('shot'),ctx=shot.getContext('2d',{willReadFrequently:true})
 const map=$('photoOrder')
 if(map){
  const finger=['親指','人差し指','中指','薬指','小指']
  for(const title of finger){
   const row=document.createElement('label'),n=document.createElement('select')
   n.setAttribute('aria-label',title+'の写真番号')
   n.add(new Option('指定なし',''))
   for(let j=1;j<=10;j++)n.add(new Option(j+' 番',String(j)))
   const badge=document.createElement('b')
   function refreshBadge(){badge.textContent=n.value||'–';badge.className='photo-badge'}
   n.addEventListener('change',refreshBadge);refreshBadge()
   row.append(badge,title,n);map.append(row)
  }
  $('footPhoto').onchange=()=>$('footSuggest').hidden=!$('footPhoto').checked
 }
 function pin(){
  $('referenceDock').hidden=!photo||!pinned
  $('pinShot').setAttribute('aria-pressed',!!pinned)
  $('pinShot').textContent=pinned?'固定を外す':'固定する'
  if(!photo||!pinned)return
  const target=$('pinPhoto'),c=target.getContext('2d')
  const k=Math.min(target.width/shot.width,target.height/shot.height)
  const w=shot.width*k,h=shot.height*k
  c.clearRect(0,0,target.width,target.height);c.drawImage(shot,(target.width-w)/2,(target.height-h)/2,w,h)
 }
 function draw(){
  if(!photo)return
  const {naturalWidth:w,naturalHeight:h}=photo
  box=cropWindow(w,h,scale,...center)
  const k=Math.min(1,1400/Math.max(box.w,box.h))
  shot.width=Math.max(1,Math.round(box.w*k));shot.height=Math.max(1,Math.round(box.h*k))
  ctx.imageSmoothingEnabled=k<1
  ctx.drawImage(photo,box.x,box.y,box.w,box.h,0,0,shot.width,shot.height)
  $('cropScale').textContent=scale+' 倍'
  $('cropOut').disabled=scale===1;$('cropIn').disabled=scale===32
  $('photoTools').hidden=shot.hidden=false;pin()
 }
 function forget(){
  revision++;drag=null
  if(photo)photo.removeAttribute('src')
  photo=null;box=null;pinned=false;pin()
  if(map){
   for(const n of map.querySelectorAll('select')){n.value='';n.dispatchEvent(new Event('change'))}
   $('footPhoto').checked=false;$('footSuggest').hidden=true
  }
  patch.width=patch.height=1
  shot.width=shot.height=1;shot.hidden=$('photoTools').hidden=true
  const c=$('pinPhoto');c.getContext('2d').clearRect(0,0,c.width,c.height)
  $('photoMsg').textContent='写真は端末内で処理します'
 }
 $('photo').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  e.target.value=''
  await loadPhoto(file)
 }
 async function loadPhoto(file){
  const issue=photoProblem(file.type,file.size),n=++revision
  if(issue){$('photoMsg').textContent=issue;return}
  const src=URL.createObjectURL(file),img=new Image()
  try{
   img.src=src;await img.decode();if(n!==revision)return
   if(photo)photo.removeAttribute('src')
   photo=img;scale=1;center=focus=[.5,.5];draw()
   $('photoMsg').textContent='タップして色を選択'
  }catch{if(n===revision)$('photoMsg').textContent='写真を開けません。別の写真かJPEG・PNGで試してください。'}
  finally{URL.revokeObjectURL(src);if(img!==photo)img.removeAttribute('src')}
 }
 const clip=n=>Math.min(1,Math.max(0,n))
 shot.onpointerdown=e=>{
  if(!photo||!e.isPrimary)return
  shot.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:(box.x+box.w/2)/photo.naturalWidth,cy:(box.y+box.h/2)/photo.naturalHeight}
 }
 shot.onpointermove=e=>{
  if(!photo||drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)<6&&!drag.moved)return
  drag.moved=true
  const rect=shot.getBoundingClientRect()
  center=focus=[clip(drag.cx-dx/rect.width/scale),clip(drag.cy-dy/rect.height/scale)]
  draw()
 }
 shot.onpointercancel=()=>drag=null
 shot.onpointerup=e=>{
  const move=drag;drag=null
  if(!photo||!move||move.id!==e.pointerId||move.moved)return
  const r=shot.getBoundingClientRect()
  if(!r.width||!r.height)return
  const u=clip((e.clientX-r.left)/r.width),v=clip((e.clientY-r.top)/r.height)
  focus=[(box.x+box.w*u)/photo.naturalWidth,(box.y+box.h*v)/photo.naturalHeight]
  const {x,y,w,h,cx,cy}=sampleArea(box,u,v,+$('area').value)
  patch.width=w;patch.height=h
  const sampler=patch.getContext('2d',{willReadFrequently:true})
  sampler.imageSmoothingEnabled=false
  sampler.drawImage(photo,x,y,w,h,0,0,w,h)
  const pixels=sampler.getImageData(0,0,w,h).data
  if(pixels[4*(cy*w+cx)+3]<240){$('photoMsg').textContent='透明な場所は避けてください';return}
  const hit=robust(pixels)
  if(!hit)return
  goal(hex(hit.color));exact()
  if($('multiPick').checked&&library.active())keep('')
  $('photoMsg').textContent=target+(hit.noisy?' 色むらあり。反射や境界を避けてください':' を選択')
 }
 $('cropIn').onclick=()=>{scale=Math.min(32,scale*2);center=focus;draw()}
 $('cropOut').onclick=()=>{scale=Math.max(1,scale/2);center=focus;draw()}
 $('cropReset').onclick=()=>{scale=1;center=focus=[.5,.5];draw()}
 $('pinShot').onclick=()=>{pinned=!pinned;pin()}
 $('unpinPhoto').onclick=()=>{pinned=false;pin()}
 const dock=$('referenceDock'),reference=$('openReference')
 let moving=null,ignoreTap=false
 reference.onpointerdown=e=>{
  ignoreTap=false
  if(document.body.dataset.ns!=='B')return
  const rect=dock.getBoundingClientRect()
  moving={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top}
  reference.setPointerCapture(e.pointerId)
 }
 reference.onpointermove=e=>{
  if(moving?.id!==e.pointerId)return
  const dx=e.clientX-moving.x,dy=e.clientY-moving.y
  if(Math.hypot(dx,dy)<6&&!ignoreTap)return
  ignoreTap=true
  dock.classList.remove('left')
  dock.style.setProperty('--ref-x',moving.left+dx+'px')
  dock.style.setProperty('--ref-y',moving.top+dy+'px')
 }
 reference.onlostpointercapture=reference.onpointercancel=()=>{moving=null}
 reference.onclick=e=>{if(!ignoreTap||e.detail===0)show(null,true);ignoreTap=false}

 $('foldPhoto').onclick=()=>{
  const small=$('referenceDock').classList.toggle('small')
  $('foldPhoto').textContent=small?'＋':'−'
  $('foldPhoto').setAttribute('aria-label',small?'参考写真を広げる':'参考写真を小さくする')
 }
 $('movePhoto').onclick=()=>{
  dock.style.removeProperty('--ref-x');dock.style.removeProperty('--ref-y')
  const left=dock.classList.toggle('left')
  $('movePhoto').setAttribute('aria-label',left?'参考写真を右側へ':'参考写真を左側へ')
 }
 $('removePhoto').onclick=forget
 dlg.onclose=()=>{if(!dlg.open){revision++;drag=null;destination=null;referenceOnly=false}}
 function show(input,ref=false){
  if(dlg.open)return
  destination=input?.type==='color'?input:null
  referenceOnly=ref&&!library.brush()
  ;[original,model,style]=open()
  if(destination)original=destination.value
  if(!original)original='#ffffff'
  const active=library.active()
  $('applyMix').textContent=ref?(referenceOnly?'閉じる':'筆に使う'):'色を決定'
  $('cancelMix').textContent='キャンセル'
  $('cancelMix').hidden=referenceOnly
  $('savedColours').hidden=!active;$('multiPick').disabled=!active
  $('replacePalette').open=false;$('replacePalette').hidden=ref||!library.canReplace()
  $('swatchInfo').textContent=''
  grouped=active?library.groups():[]
  inp=0;a.value=original;b.value='#ffffff';t.value=0;goal(original)
  $('oldHex').textContent=original;sample($('before'),original);paint();chips()
  dlg.showModal();dlg.scrollTop=0
  if(ref&&!shot.hidden)shot.scrollIntoView({block:'center'})
 }
 show.reference=async file=>{
  show(null,true)
  await loadPhoto(file)
  if(dlg.open)(shot.hidden?$('photoMsg'):shot).scrollIntoView({block:'center'})
 }
 show.reset=()=>{
  if(dlg.open)dlg.close()
  forget();$('multiPick').checked=false;grouped=[];$('colourChips').replaceChildren();$('replaceRows').replaceChildren()
 }
 return show
}
