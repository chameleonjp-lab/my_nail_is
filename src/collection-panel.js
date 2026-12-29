import {collections} from './collections.js'
import {names} from './forms.mjs'

export function collectionPanel({$,make,start}){
 const list=$('setList'),dialog=$('setDialog')
 const file=key=>'sets/'+key+'.webp?v=36'
 const view=(key,small=false)=>{
  const holder=make('span','','nailPlate'),im=make('img')
  im.alt='';im.loading=small?'lazy':'eager';im.decoding='async';im.src=file(key+(small?'-small':''))
  holder.append(im)
  return holder
 }
 let active,step,tilt
 function display(){
  const set=collections[active],frame=tilt?3:step
  const im=$('setPhoto').firstChild.firstChild
  im.style.transform='translateY(-'+frame*25+'%)'
  im.alt=set.name+'の'+(tilt?'斜めから見た仕上がり':['下地','途中','仕上がり'][step])
  for(const [i,b] of [...$('setStages').children].entries())b.setAttribute('aria-pressed',i===frame)
  $('setNote').textContent=set.stages[step]
  $('setOpen').textContent=step===2?'完成例を開いて手直しする':'この段階から作る'
 }
 for(const [i,b] of [...$('setStages').children].entries())b.onclick=()=>{
  step=Math.min(i,2);tilt=i===3;display()
 }
 // A delayed close must not clear a newly opened 1000×1600 plate.
 dialog.addEventListener('close',()=>{if(!dialog.open)$('setPhoto').replaceChildren()})
 $('setClose').onclick=()=>dialog.close()
 $('setOpen').onclick=()=>{
  const set=collections[active]
  dialog.close()
  start({name:set.name+'のアレンジ',collection:active,step,id:set.focus})
 }
 list.replaceChildren(...collections.map((set,i)=>{
  const b=make('button','','setCard')
  b.append(view(set.key,true),make('b',set.name))
  b.onclick=()=>open(i)
  return b
 }))
 function open(i,stage=2){
   const set=collections[i]
   active=i;step=stage;tilt=false
   $('setTitle').textContent=set.name
   $('setHint').textContent=(set.loose?(set.focus+1)+'枚目':names[set.focus])+'を選んだ状態で開きます。変更は新しい作品に保存されます。'
   $('setPhoto').replaceChildren(view(set.key))
   display();dialog.showModal();dialog.scrollTop=0
  }
 return key=>{
  const i=collections.findIndex(set=>set.key===key)
  if(i!==-1)open(i,1)
 }
}
