import {overlaySample,rebuild,raster,coveredSeals,revealSeals} from './layers.mjs'
import {operate} from './art.js'
const $=k=>document.getElementById(k)
// Only the stand-in mesh is mounted while comparing. The live work, its
// autosave queue and the undo and redo stacks are untouched until commit.
export function previewDesk(api){
 const dlg=document.createElement('dialog')
 dlg.id='artPreview';dlg.setAttribute('aria-labelledby','artPreviewTitle')
 dlg.innerHTML='<b id="artPreviewTitle">見本を比べる</b><div class="ar-controls"><button id="artBefore">元の絵</button><button id="artSeeMix">重ねた場合</button><button id="artSeeNew">入れ替えた場合</button></div>'+
  '<p id="artCheck" role="status"></p><div class="ar-controls"><button id="artCancel">やめる</button><button id="artFork">別案にする</button><button id="artOverlay" class="primary">重ねる</button><button id="artReplace" class="primary">入れ替える</button></div>'
 document.body.append(dlg)
 let pending=null
 const valid=p=>p&&api.active()&&p.face===api.work()&&p.key===api.key()
 function close(){
  const p=pending;pending=null
  if(dlg.open)dlg.close()
  if(valid(p))api.showSample(null)
 }
 function see(mode){
  const p=pending
  if(!valid(p))return close()
  if(mode!=='before')p.choice=mode
  const target=mode==='before'?null:p[mode]
  api.showSample(target)
  for(const [key,name] of [['artBefore','before'],['artSeeMix','overlay'],['artSeeNew','replace']])$(key).setAttribute('aria-pressed',name===mode)
  $('artCheck').textContent=mode==='before'?'変更前の作品です。':target.problem||(
   mode==='replace'?'絵とパーツが入れ替わります。シールは残ります。':'今の絵とパーツの上に見本を加えます。')
  $('artOverlay').disabled=!!p.overlay.problem
  $('artReplace').disabled=!!p.replace.problem
  $('artFork').disabled=mode==='before'||!!target?.problem
  $('artOverlay').hidden=mode!=='overlay'
  $('artReplace').hidden=mode!=='replace'
 }
 async function apply(kind){
  const p=pending
  if(!valid(p))return close()
  const next=p[kind==='fork'?p.choice:kind]
  if(next.problem)return
  close()
  if(kind==='fork'&&!await api.fork())return
  if(!api.active()||p.key!==api.key()&&kind!=='fork')return
  p.apply(next)
 }
 for(const [key,mode] of [['artBefore','before'],['artSeeMix','overlay'],['artSeeNew','replace']])$(key).onclick=()=>see(mode)
 $('artCancel').onclick=close
 $('artReplace').onclick=()=>apply('replace')
 $('artOverlay').onclick=()=>apply('overlay')
 $('artFork').onclick=()=>apply('fork')
 dlg.oncancel=e=>{e.preventDefault();close()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)close()})
 window.addEventListener('pagehide',()=>{if(pending)close()})
 return (a,parts,apply)=>{
  if(pending)close()
  const face=api.work(),prior=face.parts||[]
  const mixed=[...prior,...parts.map(p=>p.over==null?p:{...p,over:p.over+prior.length})]
  const layer=overlaySample(face.layer,a)
  const seals=coveredSeals(face.seals,layer,face.band,layer.strokes.items.at(-1))
  pending={face,key:api.key(),apply,
   replace:{layer:a,parts,seals:revealSeals(face.seals),problem:parts.length&&api.conflict(parts)},
   overlay:{layer,parts:mixed,seals,problem:parts.length&&api.conflict(mixed)}}
  see('replace');dlg.showModal()
 }
}
function section(after,id,title,html){
 const node=document.createElement('details')
 node.className='ar-block';node.id=id;node.innerHTML='<summary>'+title+'</summary>'+html
 $(after).after(node)
 return node
}
const row=html=>'<div class="ar-controls">'+html+'</div>'
const button=(id,label)=>'<button type="button" id="'+id+'">'+label+'</button>'
const range=(id,label,min,max,step=1)=>'<label class="ar-range"><span>'+label+'</span><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"><output></output></label>'
const bind=(id,fn)=>$(id).onclick=fn
export function strokeDesk({work,save,commit,note,busy}){
 const box=section('ways','strokeShelf','線を選んで直す',
  '<p id="layerHint"></p><div id="layerForm">'+
  row('<select id="strokeSelect" aria-label="線を選ぶ"></select>'+button('strokeHide','表示')+button('strokeLock','固定'))+
  row(button('strokeDown','奥へ')+button('strokeUp','手前へ')+button('strokeRemove','この線を消す'))+
  '<div id="strokeAdjust">'+
  row('<label id="strokeTint">色 <input type="color" id="strokeColor"></label>'+button('strokeReset','位置・太さを戻す'))+
  range('strokeAlpha','濃さ',1,100)+range('strokeGrow','太さを調整',-4,4)+range('strokeZoom','大きさ',30,300,5)+range('strokeAngle','回転',-180,180)+
  row(button('strokeLeft','左へ')+button('strokeRight','右へ')+button('strokeTop','上へ')+button('strokeBottom','下へ'))+'</div></div>')
 const mask=document.createElement('div');mask.id='strokeClip'
 mask.innerHTML='<canvas width="46" height="80" aria-label="描ける場所"></canvas><span></span>'
 $('ways').append(mask)
 const direct=document.createElement('button');direct.id='coatAll';direct.textContent='範囲を外して爪全体に塗る'
 $('coat').after(direct)
 const controls=[['strokeAlpha','opacity',100,1,'%'],['strokeGrow','grow',1,0,''],['strokeZoom','scale',100,1,'%'],['strokeAngle','angle',1,0,'°']]
 let focus='',shown,shownClip
 const items=()=>work().layer?.strokes?.items||[],chosen=()=>items().find(p=>p.id===focus)
 function update(){
  const layer=work().layer,list=items()
  if(!chosen())focus=list.at(-1)?.id||''
  const p=chosen(),i=list.indexOf(p)
  $('layerHint').textContent=p?'上が手前の線です。矢印は少しずつ動きます。':layer?'元からある絵は土台に残ります。ここから描く線を選べます。':'これから描く線を1本ずつ直せます。'
  $('layerForm').hidden=!p
  if(!p)return
  if(shown!==list){
   shown=list
   $('strokeSelect').replaceChildren(...list.map((q,k)=>new Option((k+1)+' '+q.name+(q.hidden?'・非表示':'')+(q.locked?'・固定':''),q.id)).reverse())
  }
  $('strokeSelect').value=focus
  $('strokeLock').textContent=p.locked?'固定を解除':'固定'
  $('strokeHide').textContent=p.hidden?'表示する':'隠す'
  $('strokeDown').disabled=p.locked||i===0||!!list[i-1]?.locked||!!list[i-1]?.behind!==!!p.behind
  $('strokeUp').disabled=p.locked||i===list.length-1||!!list[i+1]?.locked||!!list[i+1]?.behind!==!!p.behind
  $('strokeHide').disabled=$('strokeRemove').disabled=!!p.locked
  $('strokeAdjust').hidden=!!(p.locked||p.hidden||p.stamp||p.patch||p.effect)
  $('strokeTint').hidden=!!p.erase
  $('strokeColor').value=p.color||'#000000'
  for(const [id,k,f,d,u] of controls){
   const el=$(id);el.value=Math.round((p[k]??d)*f);el.nextElementSibling.textContent=el.value+u
   el.parentElement.hidden=k==='grow'&&!!p.rgb
  }
 }
 function change(fn,unlock=false){
  const s=work(),old=s.layer,list=items().slice(),p=chosen(),i=list.indexOf(p)
  if(!p||p.locked&&!unlock||busy())return
  const q=fn(list,p,i)
  if(q){
   if(Object.keys(q).every(k=>p[k]===q[k]))return
   const next={...p,...q}
   if(next.alpha&&!next.patch&&!raster(next).alpha.some(Boolean)){update();note('線が消えるため、その位置や細さにはできません');return}
   list[i]=next
  }
  const layer=rebuild(old,list)
  save()
  if(s.seals?.length)s.seals=coveredSeals(s.seals,layer,s.band)
  commit(layer)
  update()
 }
 const set=fields=>change(()=>fields)
 $('strokeSelect').onchange=e=>{focus=e.target.value;update()}
 bind('strokeLock',()=>change((_,p)=>({locked:!p.locked}),true))
 bind('strokeHide',()=>change((_,p)=>({hidden:!p.hidden})))
 bind('strokeRemove',()=>change((list,p,i)=>{list.splice(i,1)}))
 for(const [key,step] of [['strokeUp',1],['strokeDown',-1]])bind(key,()=>change((list,p,i)=>{list.splice(i,1);list.splice(i+step,0,p)}))
 for(const [id,x,y] of [['strokeLeft',-2,0],['strokeRight',2,0],['strokeTop',0,-2],['strokeBottom',0,2]])bind(id,()=>change((_,p)=>({dx:(p.dx||0)+x,dy:(p.dy||0)+y})))
 bind('strokeReset',()=>set({angle:0,scale:1,grow:0,dx:0,dy:0}))
 $('strokeColor').onchange=e=>set({color:e.target.value,recolored:true})
 for(const [id,k,f,d,u] of controls){
  const el=$(id);el.oninput=()=>{el.nextElementSibling.textContent=el.value+u}
  el.onchange=()=>set({[k]:+el.value/f})
 }
 function refresh(show){
  box.hidden=!show
  mask.hidden=direct.hidden=!show||$('where').value!=='on'
  $('coat').textContent=mask.hidden?'爪全体に塗る':'選択範囲に塗る'
  if(!show){shown=shownClip=undefined;return}
  if(box.open)update()
  if(!mask.hidden&&(!shownClip||shownClip!==work().layer)){
   const c=mask.firstChild.getContext('2d')
   c.clearRect(0,0,46,80);shownClip=work().layer
   if(shownClip)c.drawImage(shownClip,0,0,46,80)
   mask.lastChild.textContent=shownClip?'色のついた場所だけに描けます。':'絵がありません。先に範囲を外して描いてください。'
  }
  if(mask.hidden)shownClip=undefined
 }
 box.ontoggle=()=>{if(box.open)update()}
 return {refresh}
}

// Let the user retint just one of a powder coat's two pigments. Editing
// does not replace the random seed, scattering mask or magnetic field.
export function finishDesk({work,save,commit,busy}){
 const box=section('artGuide','materialFinish','光・粒の色を調整',
  '<div id="grainControls">'+row('<select id="grainIndex" aria-label="粒の層"></select><label>主色 <input type="color" id="grainMain"></label><label>副色 <input type="color" id="grainAccent"></label>')+
   range('grainDiameter','粒の直径',6,120)+range('grainCount','粒の数',1,3000)+button('grainApply','この粒だけ変更')+'</div>'+
   '<div id="shineControls">'+row('<select id="shineShape" aria-label="光の形"><option value="original">元の光</option><option value="line">ライン</option><option value="center">中央</option><option value="veil">ベール</option><option value="arc">アーチ</option></select>')+
   range('shineOffset','光の位置',-40,40)+range('shineWidth','光の幅',40,400)+range('shinePower','光の強さ',0,200)+button('shineApply','光だけ変更')+'</div>')
 const layers=()=>work().layer?.optics?.powders||[]
 let last,chosen=0
 const meta=[['grainDiameter',100,' mm'],['grainCount',1,'粒'],['shineOffset',1,'%'],['shineWidth',1,'%'],['shinePower',1,'%']]
 for(const [id,f,unit] of meta){
  const el=$(id);el.oninput=()=>el.nextElementSibling.textContent=(+el.value/f)+unit
 }
 function update(){
  const p=layers()[chosen],band=work().layer?.optics?.band
  if(p?.tool){
   $('grainMain').value=p.color;$('grainAccent').value=p.color2||p.color
   $('grainCount').value=p.count;$('grainDiameter').value=Math.round(100*p.diameter)
  }
  $('shineShape').value=band?.profile||'original'
  $('shineOffset').value=Math.round(100*(band?.offset??0))
  $('shineWidth').value=Math.round(100*(band?.width??1.5))
  $('shinePower').value=Math.round(100*(band?.strength??1))
  for(const [id] of meta)$(id).oninput()
 }
 $('grainIndex').onchange=()=>{chosen=+$('grainIndex').value;update()}
 function apply(cmd,p){
  if(busy())return
  const a=operate(work().layer,cmd,p)
  if(!a)return
  save();commit(a)
 }
 bind('grainApply',()=>{
  const q=layers()[chosen]
  if(!q)return
  const color=$('grainMain').value,color2=$('grainAccent').value,count=+$('grainCount').value
  const size=+$('grainDiameter').value,diameter=size===Math.round(100*q.diameter)?q.diameter:size/100
  if(q.color===color&&q.color2===color2&&q.diameter===diameter&&q.count===count)return
  apply('changePowder',{tool:q.tool,color,color2,index:chosen,powder:{diameter,count}})
 })
 $('shineShape').onchange=()=>{
  if($('shineShape').value==='original'){$('shineOffset').value=0;$('shineOffset').oninput()}
 }
 bind('shineApply',()=>{
  const before=work().layer?.optics?.band
  const read=(id,prior)=>+$(id).value===Math.round(100*prior)?prior:+$(id).value/100
  apply('band',{band:{profile:$('shineShape').value,offset:+$('shineOffset').value/100,
   width:read('shineWidth',before?.width),strength:read('shinePower',before?.strength)}})
 })
 for(const id of ['shineWidth','shinePower'])$(id).addEventListener('input',()=>{if($('shineShape').value==='original')$('shineShape').value='line'})
 return show=>{
  if(!show){last=null;box.hidden=true;return}
  const opt=work().layer?.optics
  if(opt===last)return
  last=opt
  const powders=layers().flatMap((q,i)=>q.tool?[new Option((i+1)+'層目 ・ '+q.count+'粒',i)]:[])
  $('grainControls').hidden=!powders.length
  $('shineControls').hidden=!opt?.ink?.some((v,i)=>i%4===3&&(v&127)===1)
  box.hidden=$('grainControls').hidden&&$('shineControls').hidden
  if(box.hidden)return
  if(!layers()[chosen]?.tool)chosen=+(powders[0]?.value||0)
  $('grainIndex').replaceChildren(...powders)
  $('grainIndex').value=chosen
  update()
 }
}
