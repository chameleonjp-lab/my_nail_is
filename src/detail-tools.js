import {curveTools} from './curve-tools.js'
import {shapeTools} from './shape-tools.js'
import {settingTools} from './setting-tools.js'
import {materialTools} from './material-tools.js'

function orderTools(ctx){
 const section=ctx.root
 section.innerHTML=`<p>同じ手の2本を入れ替えます。爪の形と長さはそのままです。</p>
 <div class="toolrow"><select aria-label="入れ替える爪"></select><select aria-label="入れ替える範囲">
 <option value="color">ベースの色</option><option value="front">表のデザイン全体</option></select>
 <button class="primary">入れ替える</button></div>
 <p>表全体を入れ替えると、飾りも相手の爪に合わせて拡大・縮小します。裏面は変わりません。</p>`
 const [other,range]=section.querySelectorAll('select')
 for(const [i,name] of ctx.others)other.add(new Option(name,i))
 section.querySelector('button').onclick=()=>ctx.swap(+other.value,range.value)
 return ()=>{}
}
const panels=[curveTools,shapeTools,settingTools,materialTools,orderTools]
export function detailTools(api){
 const modal=document.createElement('dialog')
 modal.id='nailDetail'
 modal.setAttribute('aria-labelledby','detailTitle')
 modal.innerHTML=`<header><strong id="detailTitle"></strong><button data-undo>戻す</button>
 <button data-redo>やり直す</button><button data-done class="primary">完了</button></header>
 <div class="detail-view"><div data-view></div><div><label>傾き <input aria-label="プレビューの傾き" type="range" min="-48" max="48" step="6" value="0"></label>
 <output role="status"></output></div></div>
 <nav aria-label="細部の編集"><button>線と柄</button><button>造形</button><button>石留め</button><button>素材</button><button>並び</button></nav>
 <section class="studio-subpanel"></section>`
 document.body.append(modal)
 const $=s=>modal.querySelector(s),root=$('section'),nav=[...modal.querySelectorAll('nav button')],tilt=$('input')
 const notify=text=>{$('output').textContent=text}
 let refresh,active,frame,applied=0,back=0
 function preview(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   if(!modal.open)return
   const holder=$('[data-view]'),old=holder.firstChild
   try{
    const plate=api.preview(+tilt.value)
    holder.replaceChildren(plate)
    if(old)old.width=0
   }catch{notify('プレビューを表示できません。完了を押して爪を確認してください。')}
  })
 }
 function update(){
  $('[data-undo]').disabled=!applied||!api.canUndo()
  $('[data-redo]').disabled=!back||!api.canRedo()
  preview()
 }
 function finish(error,label){
  if(error){notify(error);return false}
  applied++;back=0
  notify('「'+label+'」を反映しました')
  update();refresh()
  return true
 }
 const context={...api,root,notify,
  commit:(patch,label)=>finish(api.change(patch,label),label),
  swap:(k,range)=>finish(api.exchange(k,range),'入れ替え')}
 function choose(index){
  active=index
  nav.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  root.replaceChildren()
  refresh=panels[index](context)
  refresh();root.scrollTop=0
  notify(['指でなぞって線を描けます。','飾りの形や色を調整できます。','置く前に配置を試せます。','素材を重ねて光や透け方を調整します。','色だけでも入れ替えられます。'][index])
 }
 nav.forEach((b,i)=>b.onclick=()=>{if(active!==i)choose(i)})
 tilt.oninput=preview
 $('[data-undo]').onclick=()=>{if(applied&&api.undo()){applied--;back++;refresh();update();notify('1つ戻しました')}}
 $('[data-redo]').onclick=()=>{if(back&&api.redo()){applied++;back--;refresh();update();notify('やり直しました')}}
 $('[data-done]').onclick=()=>modal.close()
 modal.addEventListener('close',()=>{
  cancelAnimationFrame(frame)
  modal.remove()
 })
 modal.addEventListener('keydown',e=>e.stopPropagation())
 $('#detailTitle').textContent=api.title
 if(api.photo){
  const image=api.photo,mini=document.createElement('canvas')
  mini.width=image.width;mini.height=image.height
  mini.setAttribute('aria-label','固定中の写真')
  mini.getContext('2d').drawImage(image,0,0)
  $('[data-view]').after(mini)
 }
 $('[data-view]').onclick=()=>modal.classList.toggle('large-preview')
 $('[data-view]').title='タップで拡大・縮小'
 modal.showModal()
 choose(api.index);update()
}
