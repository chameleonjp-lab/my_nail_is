import {types} from './jewels.js'
import {info,operate,track,materials,part,demoArt,copy} from './art.js'
import {optical,lighting,syncOptics} from './optics.js'
import {arts} from './service.mjs'
import {powderDesk} from './powder-ui.js'
import {previewDesk} from './art-tools.js'
const $=k=>document.getElementById(k),val=k=>+$(k).value
export function atelier(api){
 let timer,flash=false,token='',serial=0,browse=false
 const lock=()=>api.job()?.type==='art', nail=api.work
 // A technique selection is a view state until its first accepted edit.
 // In particular, browsing examples must not peel the current stencil.
 const browsing=new WeakMap()
 const pending=()=>lock()?undefined:browsing.get(nail())
 const selected=()=>pending()?.chosen??nail().chosen
 const id=()=>lock()?api.job().art:(selected()??27)
 const run=()=>lock()?'course':(pending()?.seq??nail().seq??0)
 function workingLayer(){
  const original=nail().layer,choice=pending()
  if(!choice?.chosen||!original?.reserve)return original
  if(choice.source!==original){
   choice.source=original
   choice.lifted=operate(original,'lift')
  }
  return choice.lifted||original
 }
 function accept(){
  const choice=pending()
  if(!choice)return
  const face=nail()
  face.chosen=choice.chosen;face.seq=choice.seq
  browsing.delete(face)
 }
 const state=()=>info(nail().layer,id(),run())
 const tool=()=>id()?state().s.tool:$('mat').value
 const msg=t=>$('aStatus').textContent=t
 // What went wrong is also shown beside the nail, where the eyes are.
 const fail=t=>{msg(t);api.note(t)}
 const powder=powderDesk({free:()=>!id(),tool,nail,params,commit:store,sync:api.sync,fail})
 $('bandWidth').parentElement.insertAdjacentHTML('beforebegin','<div class="line"><label for="bandOffset">帯の位置</label><input id="bandOffset" type="range" min="-40" max="40" value="0"><output for="bandOffset"></output></div>')
 function bandRead(){
  // A 5% slider may round the sample's precise width or power. Preserve
  // both when the user only slides the band sideways.
  const read=(key,prior)=>val(key)===Math.round(100*prior/5)*5?prior:val(key)/100
  return {profile:$('bandProfile').value,offset:val('bandOffset')/100,
   width:read('bandWidth',shownBand?.width),strength:read('bandStrength',shownBand?.strength)}
 }
 let bandKey,shownBand
 function bandLabels(){
  for(const key of ['bandOffset','bandWidth','bandStrength'])$(key).nextElementSibling.textContent=val(key)+'%'
 }
 function showBand(){
  const band=nail().layer?.optics?.band
  if(bandKey!==api.key()||shownBand!==band){
   bandKey=api.key();shownBand=band
   $('bandProfile').value=band?.profile||'original'
   $('bandOffset').value=Math.round(100*(band?.offset??0))
   $('bandWidth').value=Math.round(100*(band?.width??1.5))
   $('bandStrength').value=Math.round(100*(band?.strength??1))
  }
  bandLabels()
 }
 for(const key of ['bandWidth','bandStrength'])$(key).oninput=()=>{
  if($('bandProfile').value==='original')$('bandProfile').value='line'
  bandLabels()
 }
 $('bandOffset').oninput=bandLabels
 $('bandProfile').onchange=()=>{
  if($('bandProfile').value==='original'){$('bandOffset').value=0;bandLabels()}
 }
 function applyBand(reset){
  if(id()||tool()!=='magnet')return
  if(reset){$('bandProfile').value='original';$('bandOffset').value=0;$('bandWidth').value=150;$('bandStrength').value=100;bandLabels()}
  const next=operate(nail().layer,'band',{band:bandRead()})
  if(!next){fail(nail().layer?.optics?.band||$('bandProfile').value==='original'?'すでに同じ設定です。':'まず磁石を爪に当ててください。');return}
  delete next.progress
  store(next,null,false,true)
 }
 $('bandApply').onclick=()=>applyBand(false)
 $('bandReset').onclick=()=>applyBand(true)
 function params(t){
  return {...powder.settings(),band:!id()&&t==='magnet'?bandRead():undefined,square:!id()&&$('squareDot').checked,kind:val('accent'),two:$('dualMag').checked,tool:t,art:id(),color:$('aColor').value,color2:$('aSecond').value,flow:val('flow')/100,eta:val('eta'),pattern:$('pattern').selectedIndex,angle:val('axis'),inclination:val('angle'),mm:val('width'),seed:serial,distance:val(t==='spray'?'sprayGap':'gap'),shape:$('magShape').value}
 }
 function light(){
  const a=val('lamp')
  lighting(a,flash);api.light(a,flash)
  $('strobe').classList.toggle('on',flash);$('strobe').setAttribute('aria-pressed',flash)
 }
 $('strobe').onclick=()=>{flash=!flash;light()};$('lamp').oninput=light
 types.forEach((label,i)=>$('accent').add(new Option(label,i)))
 $('recipe').add(new Option('自由に素材を使う','0'))
 // The shelf shows every technique as a finished nail. The picture is one sheet
 // of 11 columns made by scripts/shelf.mjs from the same samples as the studio.
 let group
 const plain={色境界:'フレンチ・塗り分け',光:'光・きらめき',転写:'スタンプ',封入:'中に閉じ込める',複合:'組み合わせ'}
 const card=(name,i)=>{
  const b=document.createElement('button'),pic=document.createElement('i'),label=document.createElement('span')
  if(i)pic.style.backgroundPosition=(i-1)%11*10+'% '+Math.floor((i-1)/11)*100/3+'%'
  else pic.textContent='＋'
  label.textContent=name;b.append(pic,label);b.dataset.art=i
  b.onclick=()=>{
   if(catalog.open)closeCatalog()
   if(i===selected()&&!state().done){remember(i);browse=false;api.sync()}else choose(i)
   document.querySelector('aside').scrollTop=0
  }
  return b
 }
 const shelf=$('artShelf'),kinds=$('artKinds'),catalog=document.createElement('dialog')
 catalog.id='artCatalog';catalog.setAttribute('aria-labelledby','artCatalogTitle')
 catalog.innerHTML='<div class="svline svhead"><h2 id="artCatalogTitle"></h2><button id="closeCatalog">閉じる</button></div><div id="artFilters"><input id="findArt" type="search" placeholder="例　天然石" aria-label="技法名で検索"><select id="filterArt" aria-label="分類"><option value="">すべての分類</option></select></div><p id="artResults" role="status"></p><div id="artGrid"></div>'
 document.body.append(catalog)
 const grid=$('artGrid'),search=$('findArt'),filter=$('filterArt')
 const records=[],categories=new Set(),total=arts.length-1
 const free=card('自由に素材を使う',0);free.className='free'
 const open=document.createElement('button')
 open.id='allArts';open.setAttribute('aria-haspopup','dialog')
 open.textContent='全'+total+'種類から探す'
 kinds.append(open)
 shelf.append(free)
 const recent=[]
 function remember(i){
  if(!i)return
  const j=recent.indexOf(i)
  if(j>=0)recent.splice(j,1)
  recent.unshift(i);recent.length=Math.min(recent.length,5)
  shelf.replaceChildren(free,...recent.map(id=>card(arts[id][1],id)))
 }
 let scroll=0
 const saveScroll=()=>{scroll=grid.scrollTop}
 grid.addEventListener('scroll',()=>{if(catalog.open)saveScroll()})
 function closeCatalog(){saveScroll();catalog.close()}
 $('closeCatalog').onclick=closeCatalog
 catalog.oncancel=saveScroll
 function showCatalog(){
  if(lock()||!api.active())return
  const at=scroll
  for(const b of grid.children)b.setAttribute('aria-pressed',+b.dataset.art===selected())
  catalog.showModal()
  grid.scrollTop=at
 }
 open.onclick=showCatalog
 $('artCatalogTitle').textContent='アート 全'+total+'種類'
 $('artList').textContent='全'+total+'種類'
 $('artList').setAttribute('aria-haspopup','dialog')
 shelf.setAttribute('aria-label','最近選んだ技法')
 arts.slice(1).forEach(([cat,name],i)=>{
  const label=plain[cat]||cat
  if(!group||cat!==group.label){
   group=document.createElement('optgroup');group.label=cat;$('recipe').append(group)
  }
  if(!categories.has(label)){filter.add(new Option(label,label));categories.add(label)}
  const b=card(name,i+1)
  grid.append(b);records.push({name,category:label,b})
  group.append(new Option((i+1)+'　'+name,i+1))
 })
 const normalize=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase()
 const resetFilter=document.createElement('button')
 resetFilter.id='resetArt';resetFilter.textContent='条件を解除'
 resetFilter.onclick=()=>{search.value=filter.value='';filterGrid();search.focus()}
 $('artResults').setAttribute('role','status')
 function filterGrid(){
  let hits=0
  const q=normalize(search.value)
  for(const {name,category,b} of records){
   b.hidden=!!(filter.value&&filter.value!==category)||!normalize(name+category).includes(q)
   if(!b.hidden)hits++
  }
  $('artResults').textContent=hits?hits+'種類を表示':'一致する技法がありません。分類やキーワードを変えてください。'
  if(q||filter.value)$('artResults').append(resetFilter)
  grid.scrollTop=scroll=0
 }
 search.oninput=filter.onchange=filterGrid
 filterGrid()
 for(let [k,v] of Object.entries(materials))$('mat').add(new Option(v,k))
 function sketch(s){
  const c=$('artTrace').getContext('2d');c.clearRect(0,0,112,196)
  c.lineJoin=c.lineCap='round';c.lineWidth=Math.max(5,s?.mm*7||0);c.strokeStyle='#ac5972'
  for(let l of s?.lines||[]){
   c.beginPath();for(let [x,y] of l)c.lineTo(x*112,y*196);c.stroke()
   c.fillStyle='#753051';c.beginPath();c.arc(l[0][0]*112,l[0][1]*196,l.length>1?6:12,0,7);c.fill()
  }
  if(!s?.lines){
   let g=c.createLinearGradient(0,0,112,196);['#662041','#c4638f','#ffefd9','#ba537c','#5d1d3c'].forEach((v,i)=>g.addColorStop([0,.41,.5,.59,1][i],v));c.fillStyle=g;c.fillRect(0,0,112,196)
  }
 }
 function refresh(){
  if(!api.active())return
  browse&&=!lock();shelf.hidden=kinds.hidden=!browse;$('artMain').hidden=browse;$('artList').hidden=lock()
  const {row,i,s,met,done,hint}=state(),k=[api.key(),id(),i,run()].join('/'),t=tool(),free=!id(),mag=t==='magnet'
  if(token!==k){
   token=k
   if(s?.mm)$('width').value=s.mm
   if(s?.color&&!['magnet','stamp','reverse'].includes(t))$('aColor').value=s.color
   if(t==='magnet'&&s){
    $('magShape').value=s.shape||'bar';$('gap').value=2;$('axis').value=s.rule==='front'?0:-28
   }
   if(t==='coat'){$('aColor').value='#ffcead';$('aSecond').value='#75c6f0'}
   if(i===0&&t!=='flashOn'&&flash){flash=false;light()}
   if(t==='jewel')$('accent').value=id()===36?11:2
   if(t==='plate')$('aColor').value='#ffe4b4'
   if(t==='back')$('aSecond').value='#e693ae'
   if(t==='flash'||t==='flashOn'&&!done){flash=false;light()}
   sketch(s)
  }
  $('accentRow').hidden=t!=='jewel'
  $('dualRow').hidden=t!=='coat'&&!free
  $('artTrace').style.transform=$('facing').getAttribute('aria-pressed')==='true'?'rotate(180deg)':''
  $('recipe').value=id();$('recipe').disabled=lock()
  $('artGuide').hidden=free;$('sample').hidden=free||lock()
  $('mat').hidden=!free&&!materials[t];$('mat').disabled=!free
  if(!free&&materials[t])$('mat').value=t
  $('magTools').hidden=$('magHeight').hidden=!mag
  $('bandPanel').hidden=!mag||!free
  if(free&&mag)showBand()
  $('airGap').hidden=t!=='spray'
  $('dotShape').hidden=!free||t!=='dot'
  $('patternRow').hidden=!['plate','stencil','sticker',...(free?['stamp','reverse']:[])].includes(t)
  $('orient').hidden=!mag&&!['duo','stamp','reverse','sticker','film','stencil','flower','glass','jewel'].includes(t)
  $('freeActions').hidden=!free
  powder.refresh()
  $('unmask').disabled=!nail().layer?.reserve
  for(const k of ['gap','sprayGap','axis'])$(k+'Val').textContent=val(k)+(k==='axis'?'°':' mm')
  if(s){
   $('aCount').textContent=done?'仕上がり':(i+1)+' / '+row.length+'　'+arts[id()][1]
   $('aTitle').textContent=done?'固定しました':s.title
   $('directions').textContent=done?(lock()?'次の工程に進めます':'ほかの指にも同じ絵を写せます。向きを変えると、光り方も見られます。'):hint||(s.lines?'左の見本に沿って爪に描きます。':'右のボタンで実行')
   $('aStep').textContent=done?'やり直す':s.lines?'次へ':({cure:'硬化',coat:'塗布',base:'下地',lift:'剥がす',compare:'光を動かす',flashOn:'点灯',dust:'払う',peel:'剥がす',plate:'塗る',scrape:'かき取る',pick:'拾う',back:'彩色'})[t]
   $('aStep').disabled=!!(done&&lock()||!done&&s.lines&&!met)
  }
  const ended=done&&!lock()&&!free
  $('aCopy').hidden=!ended;$('aStep').classList.toggle('primary',!ended)
  msg(mag?(free?'硬化前は磁石で粒を動かせます。硬化後も「今の帯に反映」で光の形を調整できます。':'磁石を動かします。距離0では接触するため停止します。'):free?'素材を選んで爪をなぞります。磁石は固める前のマグネットジェルにだけ反応します。':arts[id()][4])
  api.render()
 }
 function choose(v){
  if(lock())return
  remember(v)
  const drawn=!!nail().layer
  browse=false
  browsing.set(nail(),{chosen:v,seq:(nail().seq||0)+1})
  api.front();clearTimeout(timer);token='';api.sync()
  if(drawn)api.note('今の絵の上に重ねて描きます',['前の絵を消す',()=>$('clearArt').click()])
 }
 $('aCopy').onclick=()=>$('openCopy').click()
 $('recipe').onchange=()=>choose(val('recipe'))
 $('artList').onclick=showCatalog
 $('mat').onchange=()=>{
  const t=tool()
  if(t==='glitter'||t==='foil'){
   $('powderDiameter').value=t==='foil'?.56:.16
   $('powderCount').value=t==='foil'?45:420
  }
  api.front();api.sync()
 }
 for(const k of ['axis','gap','sprayGap','magShape','aColor'])$(k).oninput=refresh
 function store(a,parts,before,whole){
  clearTimeout(timer);if(!before)api.save()
  accept()
  if(id()&&!lock()&&!state().n&&!state().i&&!state().done)nail().artBase={layer:nail().layer,parts:nail().parts,seals:nail().seals}
  if(parts)nail().parts=parts
  api.commit(a,whole);refresh()
 }
 const compare=previewDesk(api)
 $('sample').onclick=()=>{
  if(lock()||!id())return
  clearTimeout(timer)
  const {a,parts}=demoArt(id())
  a.progress.run=run()
  compare(a,parts,next=>{
   api.save()
   accept()
   const face=nail()
   face.artBase={layer:face.layer,parts:face.parts,seals:face.seals}
   face.parts=next.parts
   flash=id()===29;light()
   api.applySample(next);refresh();api.turn()
   api.undoNote('見本を反映しました')
  })
 }
 function action(t){
  const {s,done}=state(),old=workingLayer()
  if(t==='step'){
   if(done){
    if(lock())return
    api.save()
    const before=nail().artBase
    nail().parts=before?.parts||[]
    if(before&&'seals' in before)nail().seals=before.seals
    delete nail().artBase
    nail().seq=(nail().seq||0)+1
    clearTimeout(timer);token=''
    api.applySample({layer:before?.layer||null,seals:nail().seals})
    api.front();api.sync()
    return
   }
   t=s.lines?'advance':s.tool
  }
  const a=operate(old,t,params(t))
  if(!a){fail(old?.reserve?'先に型を外してください。':'まだ動かせる粒子がありません。');return}
  if(t==='reset')a.progress={id:id(),i:state().i,run:run(),ref:state().ref}
  else if(!track(a,old,id(),run(),t,[]))return
  api.save()
  if(t==='cure')api.cure()
  if(t==='flashOn'){flash=true;light()}
  if(t==='compare'){$('lamp').value=val('lamp')>0?val('lamp')-100:val('lamp')+100;light()}
  if(t==='coat'&&!id())$('mat').value='magnet'
  store(a,null,true);api.sync()
  if(a.progress?.done)api.turn()
 }
 for(let [k,v] of Object.entries({aStep:'step',magAll:'coat',unmask:'lift',setGel:'cure',reflow:'reset'}))$(k).onclick=()=>action(v)
 function paint(str,point){
  const {s,done}=state(),a=workingLayer(),t=tool()
  if(done||s&&!s.lines||!materials[t])return
  if(!str.p){clearTimeout(timer);serial++;str.p={...params(t),points:[]}}
  const p=str.p,pts=p.points
  if(pts.length>=128){
   // Keep the first and last sample of each segment and never bridge gaps.
   p.points=pts.filter((v,i)=>i%2===0||v.breakBefore||pts[i+1]?.breakBefore||i===pts.length-1)
   if(p.points.length>=256)return
  }
  p.points.push(point);str.version=(str.version||0)+1
  if(t==='magnet'){
   if(!p.distance||!a?.optics?.wet)return
   const prev=str.opt||a.optics
   str.opt=optical(prev,'magnet',{...p,...point})
   if(str.opt===prev)return
   str.mark=true;syncOptics(api.solo().material,api.veil(str.opt));api.render();return
  }
  if(!str.pending)str.pending=requestAnimationFrame(()=>{
   str.pending=0
   if(!api.live(str))return
   if(str.preview)str.preview.width=0
   const next=str.preview=operate(a,t,p)
   str.revision=str.version
   if(!next)return
   const mat=api.solo().material,tx=mat.map,c=tx.image.getContext('2d')
   c.clearRect(0,0,512,896);c.drawImage(str.base,0,0);api.previewInk(c,next);api.over(c,a,next);tx.needsUpdate=true
   syncOptics(mat,api.veil(next.optics));api.render()
  })
 }
 function finish(str){
  const old=workingLayer(),t=tool(),p=str.p
  cancelAnimationFrame(str.pending)
  if(!p){fail(state().s?.lines?'爪の上で操作してください。':'右のボタンで工程を進めます。');return}
  const next=t==='magnet'?str.mark&&copy(old):str.revision===str.version?str.preview:operate(old,t,p)
  if(t==='magnet'&&next)next.optics=str.opt
  if(!track(next,old,id(),run(),t,p.points)){
   api.remount()
   fail(t==='jewel'?'固定用ジェルを置いた場所に合わせてください。':t==='magnet'?'磁石の距離と未硬化部分を確認してください。':!next?'材料が動きません。色を置いた場所をなぞってください。':'位置や線の向きを左の例に合わせてください。')
   return
  }
  if(!id())delete next.progress
  const parts=t==='jewel'?[...(nail().parts||[]),part(id(),p)]:null
  const clash=parts&&api.conflict(parts)
  if(clash){api.remount();fail(clash);return}
  store(next,parts)
  if(t==='ink'||t==='bloom'){
   let n=0,last=next
   const grow=()=>{
    if(!api.active()||nail().layer!==last||n++>=7)return
    const a=operate(last,'grow',p)
    if(!a)return
    api.commit(a);last=a;timer=setTimeout(grow,168)
   }
   timer=setTimeout(grow,135)
  }
 }
 // What the chosen material would leave behind, without keeping any of it.
 function preview(points){
  const t=tool(),p={...params(t),points},s=state().s
  if(browse&&!lock()||state().done||s&&!s.lines||!materials[t]||t==='magnet')return null
  if(t==='jewel')return {part:part(id(),p)}
  const next=operate(workingLayer(),t,p);return next&&{next}
 }
 return {refresh,paint,finish,preview,single:()=>powder.scatter()?powder.single():['stamp','reverse','sticker','flower','glass','jewel','dot','drop','foil','glue','bloom'].includes(tool()),browsing:()=>browse&&!lock(),open(){browse=!lock()&&(selected()==null||state().done)},tool,params,lock,
  capture:()=>({flash,angle:val('lamp')}),
  restore:l=>{if(l){flash=l.flash;$('lamp').value=l.angle;light()}},
  completed:()=>!!state().done,drawable:()=>!(browse&&!lock())&&(!id()||!state().done&&!!state().s?.lines)}
}
