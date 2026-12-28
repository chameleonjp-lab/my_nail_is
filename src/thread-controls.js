import {weaveGrid} from './weave.mjs'
import {defaultWeave} from './band.mjs'
export function threadControls(ctx){
 const box=document.createElement('details')
 box.innerHTML=`<summary>格子の糸を1本ずつ調整する</summary>
 <div class="toolrow"><button data-new>格子を加える</button><select aria-label="糸の方向"><option value="x">縦方向</option><option value="y">横方向</option></select>
 <select aria-label="糸の番号"></select><input type="color" aria-label="糸の色"><button data-clear>この糸を戻す</button></div>
 <p>中央付近を0番として順に数えます。糸を消すには太さを0にしてください。高さは光を受ける凹凸の強さです。</p>`
 const [axis,index]=box.querySelectorAll('select'),tint=box.querySelector('input')
 const add=box.querySelector('[data-new]'),clear=box.querySelector('[data-clear]')
 const track={}
 for(const [key,title,max] of [['width','糸の太さ',14],['gap','切れ目 %',100],['center','位置 %',100],['height','高さ',100]]){
  const label=document.createElement('label')
  label.className='curve-slider'
  label.innerHTML=title+'<input type="range" min="0" max="'+max+'" step="'+(max===14?.1:1)+'"><output></output>'
  const el=track[key]=label.querySelector('input')
  el.oninput=()=>el.nextSibling.textContent=el.value
  el.onchange=()=>apply(false)
  box.append(label)
 }
 function apply(reset){
  const weave=ctx.read().weave,f=weave?.[axis.value]
  if(!f||index.value==='')return
  const strands={...f.strands}
  if(reset)delete strands[index.value]
  else strands[index.value]={color:tint.value,...Object.fromEntries(Object.entries(track).map(([k,el])=>[k,+el.value]))}
  ctx.commit({weave:{...weave,[axis.value]:{...f,strands}}},'糸を調整')
 }
 function refresh(){
  const weave=ctx.read().weave,f=weave?.[axis.value],g=weaveGrid(weave,ctx.aspect())
  add.hidden=!!weave;add.disabled=false
  const v=+index.value
  index.replaceChildren()
  if(g){
   const [lo,hi]=axis.value==='x'?[g.left,g.right]:[g.top,g.bottom]
   for(let i=Math.max(-81,lo+1);i<Math.min(81,hi);i++)index.add(new Option(i+'番'+(f.strands?.[i]?' 変更済み':''),i))
   if(index.length){index.value=String(v);if(index.selectedIndex<0)index.value='0';if(index.selectedIndex<0)index.selectedIndex=0}
  }
  const t=f?.strands?.[index.value]
  tint.value=t?.color||f?.color||'#492536'
  for(const [k,el] of Object.entries(track)){
   el.value=t?.[k]??({width:f?.width||2,gap:0,center:50,height:70})[k]
   el.oninput()
  }
  for(const el of box.querySelectorAll('input,select'))el.disabled=!index.length
  clear.disabled=!t
 }
 axis.onchange=index.onchange=refresh
 tint.onchange=()=>apply(false)
 clear.onclick=()=>apply(true)
 add.onclick=()=>ctx.commit({weave:defaultWeave()},'格子を追加')
 ctx.root.append(box)
 return refresh
}
