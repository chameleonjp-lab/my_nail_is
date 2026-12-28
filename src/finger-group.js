// Group selection is independent of the hand currently shown.
export function fingerGroup({$,names,pick,colour}){
 const launcher=document.createElement('button'),dlg=document.createElement('dialog')
 launcher.id='editScope';launcher.setAttribute('aria-haspopup','dialog')
 $('currentTarget').append(launcher)
 dlg.id='nailPicker';dlg.setAttribute('aria-labelledby','nailPickerTitle')
 dlg.innerHTML='<div class="svline svhead"><h2 id="nailPickerTitle">変える指を選ぶ</h2><button id="pickCancel">閉じる</button></div><div class="copyBody"><p id="scopeHelp"></p><div id="selectBoth"><button>両手の10本</button><button>薬指以外の8本</button><button>選択を外す</button></div><div id="pickNails"></div><p role="status" id="scopeNote"></p><button id="useGroup" class="wide primary"></button></div>'
 document.body.append(dlg)
 const nodes=new Map(),chosen=new Set()
 let snapshot,only
 const refresh=()=>{
  for(const [key,b] of nodes)b.setAttribute('aria-pressed',chosen.has(key))
  $('useGroup').disabled=!chosen.size
  $('useGroup').textContent=chosen.size?chosen.size+'本を選ぶ':'指を選んでください'
  $('scopeNote').textContent=''
 }
 for(const h of ['R','L']){
  const hand=document.createElement('section'),title=document.createElement('strong'),row=document.createElement('div')
  title.textContent=h==='R'?'右手':'左手'
  hand.append(title,row);$('pickNails').append(hand)
  names.forEach((name,i)=>{
   const b=document.createElement('button'),key=h+i
   nodes.set(key,b);b.dataset.nail=key;b.textContent=name
   b.onclick=()=>{if(only){doPick([key]);return}if(!chosen.delete(key))chosen.add(key);refresh()}
   row.append(b)
  })
 }
 ;[...$('selectBoth').children].forEach((b,i)=>b.onclick=()=>{
  chosen.clear()
  for(const [key,node] of nodes)if(!node.disabled&&(i===0||i===1&&key[1]!=='3'))chosen.add(key)
  refresh()
 })
 async function doPick(keys){
  if(dlg.dataset.busy)return
  dlg.dataset.busy='yes';$('scopeNote').textContent='準備中…'
  try{
   if(await pick(keys,()=>dlg.open))dlg.close()
   else $('scopeNote').textContent='選択を確認してください'
  }catch(e){console.error(e);$('scopeNote').textContent='手を読み込めませんでした。もう一度お試しください。'}
  finally{delete dlg.dataset.busy}
 }
 $('useGroup').onclick=()=>doPick([...chosen])
 $('pickCancel').onclick=()=>dlg.close()
 launcher.onclick=()=>{
  const {keys,back,focus}=snapshot
  only=focus
  chosen.clear();keys.forEach(k=>chosen.add(k))
  $('nailPickerTitle').textContent=only?'編集する1本を選ぶ':'変える指を選ぶ'
  $('scopeHelp').textContent=only?'この道具では1本ずつ編集します。':'色・柄・形・仕上げをまとめて変更できます。'
  $('selectBoth').hidden=$('useGroup').hidden=only
  for(const [key,b] of nodes){
   const info=colour(key)
   b.disabled=back&&!info.cap
   b.style.setProperty('--nail-color',info.color)
   b.title=(key[0]==='L'?'左':'右')+b.textContent+(b.disabled?'（裏面なし）':'')
   if(b.disabled)chosen.delete(key)
  }
  refresh();dlg.showModal()
 }
 return ({keys,back,focus,hide})=>{
  snapshot={keys,back,focus};launcher.hidden=hide
  if(hide)return
  const r=keys.filter(k=>k[0]==='R').length,l=keys.length-r,key=keys[0]
  let who=keys.length===1?(key[0]==='R'?'右':'左')+names[+key[1]]:[r?'右'+r+'本':'',l?'左'+l+'本':''].filter(Boolean).join(' ＋ ')
  if(keys.length===8&&keys.every(k=>k[1]!=='3'))who='薬指以外の8本'
  const target=who+'・'+(back?'裏':'表')
  launcher.textContent=target+' ▾'
  launcher.setAttribute('aria-label',target+'　'+(focus?'1本ずつ':'10本から選ぶ'))
 }
}
