import {powderTools} from './powder.mjs'
import {operate,materials} from './art.js'

const $=k=>document.getElementById(k)
const controls={Diameter:' mm',Count:' 粒',Mix:'%',Fade:'%',Strength:'%',Sparkle:'%',Spectrum:'%'}
const input=k=>$('powder'+k)
const n=k=>+input(k).value

export function powderDesk({free,tool,nail,params,commit,sync,fail}){
 const active=()=>free()&&powderTools.includes(tool())
 const stack=()=>nail().layer?.optics?.powders
 const selected=()=>stack()?.[n('Layer')]
 let shown
 function settings(){
  if(!active())return {}
  if(input('Zone').value==='legacy')return {legacy:true}
  return {powder:{zone:input('Zone').value,direction:input('Direction').value,
   sparkle:n('Sparkle')/100,spectrum:n('Spectrum')/100,
   diameter:n('Diameter'),count:n('Count'),mix:n('Mix')/100,fade:n('Fade')/100,strength:n('Strength')/100}}
 }
 function refresh(){
  const coats=stack(),can=active(),t=tool()
  input('Panel').hidden=!can
  input('Layers').hidden=!free()||!coats?.length
  if(shown!==coats){
   shown=coats
   const list=[]
   coats?.forEach((q,i)=>{
    if(q.tool)list.unshift(new Option(materials[q.tool]+(q.tool==='mirror'?'':' '+q.count+'粒')+' ・ '+(list.length+1)+'層目',i))
   })
   input('Layer').replaceChildren(...list)
  }
  const zone=input('Zone').value
  input('Edit').disabled=!can||t!==selected()?.tool||zone==='legacy'
  if(!can)return
  const even=input('Direction').value==='even'
  input('Params').hidden=zone==='legacy'
  input('Place').hidden=zone!=='all'
  input('Fade').parentElement.hidden=even
  for(const name of ['Diameter','Count','Mix'])input(name).parentElement.hidden=t==='mirror'
  for(const key in controls)input(key).nextElementSibling.textContent=n(key)+controls[key]
  input('Hint').textContent=({brush:'爪をなぞると、筆の幅で重ねます。',lasso:'ひと筆で囲むと内側だけに重ねます。',all:'「重ねる」で爪に加えます。'}[zone]||'')+
    (even?'':' 距離は爪全体に対する割合です。')+(coats?.length?' 設定を反映すると、選んだ層の範囲を保って調整できます。':'')
 }
 function change(cmd){
  if(!free())return
  const p=params(tool())
  if(cmd==='place')p.seed=(p.seed||0)+1+(stack()?.length||0)
  else p.index=n('Layer')
  const next=operate(nail().layer,cmd==='place'?tool():cmd,p)
  if(!next){fail('範囲と、粒が薄れる距離を確認してください。');return}
  delete next.progress
  commit(next)
  if(cmd==='changePowder')input('Layer').value=p.index
  refresh()
 }
 input('Place').onclick=()=>change('place')
 input('Edit').onclick=()=>change('changePowder')
 input('Remove').onclick=()=>change('removePowder')
 input('Recall').onclick=()=>{
  const q=selected()
  if(!free()||!q)return
  $('mat').value=q.tool;$('aColor').value=q.color;$('aSecond').value=q.color2
  input('Zone').value=q.zone;input('Direction').value=q.direction
  for(const key in controls){
   const value=q[key[0].toLowerCase()+key.slice(1)]??0
   input(key).value=controls[key]==='%'?Math.round(100*value):value
  }
  sync()
 }
 input('Layer').onchange=refresh
 for(const key of ['Zone','Direction',...Object.keys(controls)])input(key).oninput=refresh
 return {settings,refresh,single:()=>active()&&input('Zone').value==='all',scatter:()=>active()&&input('Zone').value!=='legacy'}
}
