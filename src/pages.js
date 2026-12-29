import {libraryUI} from './library-ui.js'
import {variantName} from './works.mjs'
import {filmControls} from './film-controls.js'
import {collectionPanel} from './collection-panel.js'
// The top page, the learning page and the way between them and the studio.
// Addresses: (none) top, #learn, #learn/practice, #learn/demo, #make/<work>.
import {samples} from './samples.js'
import {drawHelp} from './help.js'
// Pictures in the list are drawn again when the look of the hand or backdrop changes.
export const LOOK=17
export const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6)
export function pages({$,lib,studio}){
 let here='',turn=0,refresh=0,shown=[],picked=null,origin='',spot=0,returning=false
 let destination=''
 const thumbs=new Map()
 const make=(name,text='',cls='')=>{const el=document.createElement(name);el.textContent=text;el.className=cls;return el}
 const extra=libraryUI({$,make,studio,lib,newId,list,here:()=>here,records:()=>shown,picked:()=>picked,reference:file=>start({reference:file}),pageToken:()=>turn})
 const day=t=>new Date(t).toLocaleDateString('ja-JP',{month:'long',day:'numeric',...(new Date(t).getFullYear()===new Date().getFullYear()?{}:{year:'numeric'})})
 const picture=k=>{const i=make('i','','samplePic');i.style.backgroundPosition=k%3*50+'% '+Math.floor(k/3)*100+'%';return i}
 const go=path=>{
  if(location.hash.slice(1)!==path)location.hash=path
  else show()
 }
 const start=(options={})=>{const id=newId();studio.prepare(id,options);go('make/'+id)}
 function learnAt(section){
  destination=section
  go('learn')
 }
 async function show(){
  const [page,part='']=location.hash.slice(1).split('/'),my=++turn
  const next=page==='make'&&part?'make':page==='learn'?(['practice','demo'].includes(part)?'lesson':'learn'):'home'
  if(here==='make'&&studio.key()&&(next!=='make'||part!==studio.key())){
   const goAhead=await studio.beforeLeave()
   if(my!==turn)return
   if(!goAhead){
    window.history.replaceState(window.history.state,'','#make/'+studio.key())
    return
   }
  }
  // Going back lands where the reading stopped, not at the start of the page.
  if(here==='learn'&&next!=='learn')spot=scrollY
  if(next==='make'&&here!=='make')origin=here==='learn'?'learn':''
  returning=next==='learn'&&['make','lesson'].includes(here)
  document.querySelectorAll('dialog[open]').forEach(d=>d.close())
  document.body.dataset.page=here=next
  if(next!=='learn')films.forEach(pauseFilm)
  $('back').lastElementChild.textContent=next==='lesson'||next==='make'&&origin?'学ぶ':'トップ'
  $('back').setAttribute('aria-label',$('back').lastElementChild.textContent+'へ戻る')
  $('place').textContent=next==='learn'?'学ぶ':next==='lesson'?(part==='demo'?'お手本の動き':'施術の練習'):''
  document.title=({home:'オリジナルネイルを作る',learn:'学ぶ',lesson:'練習',make:'作る'})[next]+' ｜ Nail Studio'
  const section=next==='learn'&&destination
  destination=''
  // Leaving the studio restores the header during the next microtask.
  // Restore the reading position only after its height is part of the page.
  if(section||returning){
   const y=spot
   requestAnimationFrame(()=>{
    if(my!==turn)return
    if(section)$(section).scrollIntoView({behavior:'instant'})
    else scrollTo({top:y,left:0,behavior:'instant'})
   })
  }else scrollTo(0,0)
  if(next==='make'){await studio.open(part);return}
  const left=studio.leave()
  if(next==='lesson'){await left;if(my===turn)await studio.lesson(part);return}
  if(next==='home'){
   await left
   if(my!==turn)return
   if(!await list())return
   // A picture is drawn after leaving a work. Catch up here if that was cut short.
   for(const w of shown.filter(w=>w.pictured!==w.updated||w.look!==LOOK)){
    if(my!==turn)return
    try{await studio.picture(w)}catch(e){console.error(e);continue}
    if(my===turn)await list()
   }
  }
 }
 async function list(){
  const ticket=++refresh
  const works=await lib.list().catch(()=>null)
  if(here!=='home'||ticket!==refresh)return
  if(!works){extra.listFailed();return false}
  shown=works
  const keep=new Set()
  $('workCount').textContent=works.length?works.length+'点':''
  $('worksEmpty').hidden=!!works.length;
  $('resume').hidden=!works.length
  if(works.length)$('resumeName').textContent=works[0].name
  $('worksList').replaceChildren(...works.map(w=>{
   const card=make('div','','work'),open=make('button','','workOpen'),more=make('button','⋯','workMore'),photo=make('button','','workPhoto')
   if(w.thumb){
    // Refreshing one thumbnail must not trigger a new decode of the others.
    keep.add(w.id)
    const prev=thumbs.get(w.id)
    if(!prev||prev.time!==w.pictured||prev.look!==w.look){
     if(prev)URL.revokeObjectURL(prev.img.src)
     const img=make('img');img.alt='';img.decoding='async';img.loading='lazy'
     img.src=URL.createObjectURL(w.thumb)
     thumbs.set(w.id,{time:w.pictured,look:w.look,img})
    }
    open.append(thumbs.get(w.id).img)
   }else open.append(make('i','準備中','noPic'))
   open.append(make('b',(w.favorite?'★ ':'')+w.name),make('small',(w.parentId?(w.origin==='copy'?'複製 ・ ':'別案 ・ '):'')+day(w.updated)+' '+new Date(w.updated).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})))
   open.onclick=()=>go('make/'+w.id)
   more.setAttribute('aria-label',w.name+'の名前の変更・複製・削除');more.onclick=()=>edit(w)
   photo.innerHTML=$('openShoot').querySelector('svg').outerHTML+'撮影・画像保存'
   photo.setAttribute('aria-label',w.name+'をポーズつきの写真にする')
   photo.onclick=()=>studio.photograph(w,list).catch(e=>{console.error(e);alert('この作品を開けませんでした。')})
   card.append(open,more,photo);return card
  }))
  const latest=thumbs.get(works[0]?.id)?.img
  const photo=$('resumePhoto')
  if(!latest)photo.textContent=works.length?'画像を準備中…':''
  else if(photo.firstElementChild?.src!==latest.src){
   const img=latest.cloneNode();img.loading='eager';photo.replaceChildren(img)
  }
  for(const [id,{img}] of thumbs)if(!keep.has(id)){
   URL.revokeObjectURL(img.src);thumbs.delete(id)
  }
  const lasting=await lib.lasting()
  $('worksNote').classList.toggle('urgent',!lasting)
  extra.note(lasting,works)
  return true
 }
 function edit(w){
  if(!w)return
  picked=w;$('workNameInput').value=w.name;$('workExtra').hidden=here!=='home'
  extra.edit(w)
  $('dropWork').textContent='削除する';$('dropWork').dataset.sure=''
  $('workDlg').showModal();$('workDlg').scrollTop=0
 }
 const run=job=>async()=>{
  try{await job()}catch(e){console.warn(e);await list();alert(e.message||'保存できません。端末の空き容量を確認してください。')}
 }
 $('workForm').onsubmit=e=>{
  e.preventDefault()
  const name=extra.enteredName()
  if(!name||!picked){$('workNameInput').focus();return}
  $('workDlg').close()
  if(here==='make')studio.rename(name)
  else run(async()=>{await lib.patch(picked.id,{name},null,picked);await list()})()
 }
 $('closeWork').onclick=()=>$('workDlg').close()
 $('copyWork').onclick=run(async()=>{
  $('workDlg').close()
  const now=Date.now(),fresh=picked.pictured===picked.updated,key=newId()
  await lib.copy(picked.id,{id:key,origin:'copy',name:variantName(picked.name,key,'複製'),created:now,updated:now,pictured:fresh?now:0},picked);await list()
 })
 $('dropWork').onclick=run(async()=>{
  const b=$('dropWork')
  const w=picked
  if(!b.dataset.sure){b.dataset.sure='1';b.textContent='「'+w.name+'」を削除する（60秒間は復元可）';return}
  if(b.disabled)return
  b.disabled=true
  try{
   const row=await lib.trash(w)
   if(w===picked)$('workDlg').close()
   extra.removed(row);await list()
  }catch(e){
   console.warn(e)
   alert('「'+w.name+'」は削除しませんでした。変更の有無と復元用の空き容量を確認してください。')
   await list()
  }finally{b.disabled=false}
 })
 $('back').onclick=()=>go(here==='lesson'?'learn':here==='make'?origin:'')
 $('startNew').onclick=()=>start()
 $('resume').onclick=()=>{if(shown[0])go('make/'+shown[0].id)}
 $('goLearn').onclick=()=>go('learn')
 $('manageWork').onclick=$('workTitle').onclick=()=>edit(studio.work())
 $('startCoach').onclick=()=>start({name:'はじめての作品',coach:true,id:4,all:true})
 $('goPractice').onclick=()=>go('learn/practice')
 $('goDemo').onclick=()=>go('learn/demo')
 $('helpOpen').onclick=()=>{drawHelp($('helpBody'));$('helpDlg').showModal()}
 $('helpClose').onclick=()=>$('helpDlg').close()
 drawHelp($('helpList'))
 const openExample=collectionPanel({$,make,start})
 $('makeDoor').append(picture(2));$('learnDoor').append(picture(0))
 $('sampleList').replaceChildren(...samples.map((s,k)=>{
  const b=make('button','','work workOpen');b.append(picture(k),make('b',s.name));b.onclick=()=>sample(k);return b
 }))
 function sample(k){
  const s=samples[k]
  $('sampleTitle').textContent=s.name;$('sampleAbout').textContent=s.about
  $('samplePicture').replaceChildren(picture(k))
  $('sampleSteps').replaceChildren(...s.steps.map(t=>make('li',t)))
  $('sampleOpen').onclick=()=>{$('sampleDlg').close();start({name:s.name+'のアレンジ',sample:k})}
  $('sampleDlg').showModal();$('sampleDlg').scrollTop=0
 }
 $('sampleClose').onclick=()=>$('sampleDlg').close()
 for(const b of $('learnNav').children)b.onclick=()=>$(b.dataset.to).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
 // Only one film plays at a time. Until then its picture stays free of controls.
 const films=[...document.querySelectorAll('video')]
 const interrupted=new Set()
 function pauseFilm(v){
  // WebKit may resume a pending chapter seek after pause(). Remember
  // only this seek so an explicit play with the native controls still works.
  if(v.seeking&&!v.paused)interrupted.add(v)
  v.pause()
 }
 films.forEach(v=>{
  filmControls(v,openExample)
  // Some browsers fetch both MP4s even with preload=none. Set the URL
  // and play in the same user gesture. Chapter selection can precede this.
  v.nextElementSibling.onclick=()=>{
   if(!v.hasAttribute('src'))v.src=v.dataset.src
   v.play().catch(()=>{if(here==='learn')v.controls=true})
  }
  const length=()=>{const t=Math.round(v.duration),m=Math.floor(t/60);$(v.id.replace('Film','Length')).textContent=(m?m+'分':'')+t%60+'秒'}
  if(v.readyState)length();else v.onloadedmetadata=length
  v.addEventListener('seeked',()=>{if(interrupted.delete(v))v.pause()})
  v.onplay=()=>{
   if(v.paused)return
   if(here!=='learn'||interrupted.has(v)){v.pause();return}
   v.controls=true;v.nextElementSibling.hidden=true
   films.forEach(o=>{if(o!==v)pauseFilm(o)})
  }
 })
 addEventListener('hashchange',show)
 return {go,start,show,learnAt,page:()=>here,recover:extra.recover,chooseFork:extra.chooseFork}
}
