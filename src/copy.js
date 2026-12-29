// Choose which fingers receive a copy of the finished nail.
export function copier({$,names,source,busy,ready,apply}){
 const dialog=$('copyDlg'),chosen=new Set()
 let from,intent=''
 const intents=document.createElement('div')
 intents.id='copyIntent'
 intents.setAttribute('role','group');intents.setAttribute('aria-label','写し方')
 for(const [key,label] of [['add','飾りを追加'],['part','一部を写す'],['all','全部置き換える']]){
  const b=document.createElement('button')
  b.dataset.action=key;b.textContent=label
  b.onclick=()=>{
   if(running||intent===key)return
   intent=key;chosen.clear();controls.open=key==='part'
   for(const k in checks)checks[k].checked=false
   refresh()
  }
  intents.append(b)
 }
 const controls=document.createElement('details')
 controls.id='copyScope'
 controls.innerHTML='<summary>写す内容・向き</summary><div id="copyOptions"></div>'
 const opts=controls.lastChild
 const tags={color:'色と透け感',pattern:'先端・柄',ink:'描いた絵と光',seals:'シール',parts:'パーツ',finish:'仕上げ',shape:'形・長さ',back:'裏面'}
 const checks={}
 for(const [name,value] of Object.entries({...tags,mirror:'左右反転',exact:'石を実寸で'})){
  const label=document.createElement('label'),b=document.createElement('input')
  b.type='checkbox';b.id='copy-'+name;checks[name]=b;label.append(b,value)
  b.onchange=refresh
  opts.append(label)
 }
 const selected=()=>intent==='all'?['all']:intent==='part'?Object.keys(tags).filter(k=>checks[k].checked):[]
 const help=dialog.querySelector('.copyBody p'),warn=document.createElement('p'),same=document.createElement('button')
 warn.id='copyWarn';warn.setAttribute('role','status')
 same.textContent='反対の手の同じ指';same.id='otherFinger'
 help.before(intents,controls);$('copyTo').after(warn);dialog.querySelector('.copyQuick').after(same)
 same.onclick=()=>fill(k=>k[0]!==from.side&&+k[1]===from.id)
 let running=false,generation=0

 const hands=[['R','右手'],['L','左手']]
 function refresh(){
  for(const b of $('copyTo').querySelectorAll('button')){
   const on=chosen.has(b.dataset.nail)
   b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)
  }
  const parts=selected(),all=intent==='all',editing=all||intent==='part'
  for(const b of intents.children)b.setAttribute('aria-pressed',b.dataset.action===intent)
  const entry=dialog.querySelector('.pieceEntry')
  if(entry)entry.hidden=intent!=='add'
  for(const el of [controls,dialog.querySelector('.copyQuick'),same,$('copyTo'),warn,$('copyGo')])el.hidden=!editing
  for(const name in tags)checks[name].parentElement.hidden=all
  checks.exact.parentElement.hidden=!all&&!checks.parts.checked
  if(checks.exact.parentElement.hidden)checks.exact.checked=false
  warn.textContent=''
  const caption=all?'形と表裏':parts.map(k=>tags[k]).join('、')
  controls.firstChild.textContent=(all?'向き・大きさ':caption||'写す内容を選んでください')+(checks.mirror.checked?'・反転':'')+(checks.exact.checked?'・実寸':'')
  help.hidden=intent==='add'
  help.textContent=!editing?'先に写し方を選んでください。':all?'選んだ指の形、表と裏のデザインをまとめて置き換えます。':'選んだ内容だけを置き換えます。元の指にない飾りは、対象に含めた場合に外れます。'
  $('copyGo').disabled=!chosen.size||!parts.length||running
  $('copyGo').textContent=!parts.length?'写す内容を選んでください':!chosen.size?'写す先を選んでください':chosen.size+'本の'+caption+'を置き換える'
 }
 function open(){
  if(!ready())return
  generation++;running=false;from=source();chosen.clear();controls.open=false
  intent='';dialog.querySelector('.copyBody').inert=false
  for(const k in checks)checks[k].checked=false
  $('copyTitle').textContent=hands.find(h=>h[0]===from.side)[1]+'の'+names[from.id]+'を写す'
  $('copyTo').replaceChildren(...hands.map(([side,label])=>{
   const row=document.createElement('div'),title=document.createElement('b')
   title.textContent=label;row.append(title)
   const order=names.map((name,k)=>[name,k])
   if(side==='L')order.reverse()
   order.forEach(([name,k])=>{
    const b=document.createElement('button'),self=side===from.side&&k===from.id
    b.textContent=name;b.dataset.nail=side+k;b.setAttribute('aria-label',label+' '+name)
    b.disabled=self||busy(side+k)
    if(self)b.title='写す元の爪です';else if(b.disabled)b.title='練習の途中です'
    b.onclick=()=>{if(!chosen.delete(side+k))chosen.add(side+k);refresh()}
    row.append(b)
   })
   return row
  }))
  refresh();dialog.returnValue='';dialog.showModal();dialog.scrollTop=0;dialog.querySelector('.copyBody').scrollTop=0
 }
 const [one,both]=dialog.querySelectorAll('.copyQuick button')
 const fill=test=>{
  chosen.clear()
  for(const b of $('copyTo').querySelectorAll('button:not(:disabled)'))if(test(b.dataset.nail))chosen.add(b.dataset.nail)
  refresh()
 }
 one.onclick=()=>fill(nail=>nail[0]===from.side);both.onclick=()=>fill(()=>true)
 $('openCopy').onclick=open;$('copyClose').onclick=()=>dialog.close()
 $('copyGo').onclick=async()=>{
  if(running||!chosen.size||!selected().length)return
  const summary=intent==='all'?'形・長さ、表と裏のデザインすべて':selected().map(k=>tags[k]).join('、')
  const targetsText=[...chosen].map(k=>(k[0]==='R'?'右':'左')+names[+k[1]]).join('、')
  if(!confirm(targetsText+'（'+chosen.size+'本）の'+summary+'を置き換えますか？\n'+(checks.mirror.checked?'左右反転あり':'左右反転なし')+(checks.exact.checked?'・石は実寸':'')+'。'+(intent==='all'?'置換前に自動の控えを更新します。':'写し元にない項目は消えます。')))return
  const ticket=generation
  const active=()=>dialog.open&&generation===ticket&&!$('pieceDlg')?.open
  running=true;dialog.querySelector('.copyBody').inert=true;$('copyGo').disabled=true
  const targets=[...chosen].map(nail=>({side:nail[0],id:+nail[1]}))
  try{
   const error=await apply(targets,selected(),checks.mirror.checked,checks.exact.checked,active)
   if(!active())return
   if(!error)dialog.close('copied')
   else warn.textContent=error
  }catch(e){console.error(e);if(active())warn.textContent='写せませんでした。内容を確認してください。'}
  finally{if(generation===ticket){running=false;dialog.querySelector('.copyBody').inert=false;$('copyGo').disabled=!chosen.size||!selected().length}}
 }
}
