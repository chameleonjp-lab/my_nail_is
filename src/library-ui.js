import {variantName} from './works.mjs'
import {archiveFile,readArchive,nameImports} from './archives.mjs'
// Extra library actions live next to each work, not over the drawing surface.
export function libraryUI({$,make,studio,lib,newId,list,here,records,picked}){
 const btn=(id,label,fn)=>{
  const b=make('button',label);b.id=id;b.type='button'
  b.onclick=async()=>{
   if(b.disabled)return
   b.disabled=true
   try{await fn(b)}catch(error){console.warn(error);alert(error.message||'操作を完了できませんでした。')}
   finally{b.disabled=false}
  }
  return b
 }
 const modal=(id,title)=>{
  const d=make('dialog','','archiveDialog');d.id=id;d.setAttribute('aria-label',title)
  const bar=make('div','','svline svhead')
  bar.append(make('h2',title),btn(id+'Close','閉じる',()=>d.close()))
  const box=make('div','','archiveBox')
  d.append(bar,box);document.body.append(d)
  return [d,box]
 }
 const tools=make('div','','archiveTools'),query=make('input'),fav=btn('archiveFav','お気に入り',()=>{
  fav.setAttribute('aria-pressed',fav.getAttribute('aria-pressed')!=='true')
  filter()
 })
 fav.setAttribute('aria-pressed','false')
 query.type='search';query.placeholder='作品名・色名・色番号';query.setAttribute('aria-label','作品を検索')
 const empty=make('p','一致する作品はありません。'),info=make('p','','archiveInfo')
 info.setAttribute('role','status');empty.hidden=true
 const filter=()=>{
  const key=query.value.normalize('NFKC').trim().toLowerCase()
  let count=0
  Array.from($('worksList').children).forEach((el,i)=>{
   const m=records()[i]
   if(!m)return
   const value=[m.name,...m.hues||[],...m.swatches?.flatMap(s=>[s.name,s.color])||[]].join(' ').normalize('NFKC').toLowerCase()
   el.hidden=!!(key&&!value.includes(key)||fav.getAttribute('aria-pressed')==='true'&&!m.favorite)
   if(!el.hidden)count++
  })
  empty.hidden=!records().length||!!count
 }
 query.oninput=filter
 const [download,zone]=modal('archiveDownload','編集できる作品を保存')
 const link=make('a','ファイルに保存','primary'),summary=make('p')
 zone.append(summary,link,make('small','写真の代わりに、あとから続きを編集できるデータを保存します。作品名・色見本・希望メモ・爪のデザインを含み、参考写真と控えは含めません。'))
 let linkUrl
 const clearUrl=()=>{if(linkUrl){URL.revokeObjectURL(linkUrl);linkUrl=null}}
 download.addEventListener('close',()=>{if(!download.open)clearUrl()})
 async function output(rows,name){
  const blob=await archiveFile(rows)
  clearUrl();link.href=linkUrl=URL.createObjectURL(blob)
  link.download=(name||'ネイル作品').replace(/[\\/:*?"<>|\s]+/g,'_')+'.nailstudio'
  summary.textContent=link.download+'　'+(blob.size/1048576).toFixed(2)+' MB'
  download.showModal()
 }
 async function* stored(items){
  for(const w of items){
   const [row,meta]=await lib.readWork(w.id)
   if(!row||!meta)throw Error('作品を読み込めませんでした。一覧を更新してください。')
   yield {meta,sel:row.sel}
  }
 }
 const single=async()=>{
  if(here()==='make'){const row=await studio.snapshot();await output([row],row.meta.name)}
  else if(picked())await output(stored([picked()]),picked().name)
 }
 const all=btn('archiveAll','まとめて書き出す',async()=>{
  const visible=records().filter((m,i)=>!$('worksList').children[i]?.hidden)
  if(!visible.length)throw Error('表示中の作品がありません。')
  await output(stored(visible),'Nail-Studio-'+visible.length+'点')
 })
 // Do not report a failed import if only its thumbnail failed. Queue one at
 // a time, and skip a stale batch as soon as the reader leaves the library.
 let pictures=Promise.resolve()
 function refreshPictures(rows){
  const ids=rows.map(r=>r.meta.id)
  pictures=pictures.then(async()=>{
   for(const id of ids){
    if(here()!=='home')break
    const m=records().find(w=>w.id===id)
    if(!m||m.pictured===m.updated&&m.thumb)continue
    try{await studio.picture(m)}catch{continue}
    if(here()!=='home')break
    await list()
   }
  }).catch(()=>{})
 }
 const file=make('input')
 file.type='file';file.hidden=true // iOS may grey out a custom extension in a filtered picker.
 const read=btn('archiveRead','作品を読み込む',()=>file.click())
 file.onchange=async()=>{
  const item=file.files[0]
  if(!item)return
  file.value='';read.disabled=true;info.textContent='作品を確認しています…'
  try{
   const skipped=[],rows=await readArchive(item,newId,studio.verify,skipped)
   const changed=nameImports(rows,await lib.list())
   const space=await navigator.storage?.estimate?.().catch(()=>null)
   const free=space?.quota-space?.usage
   const notice=[
    skipped.length?'確認できない作品（'+skipped.slice(0,8).join('、')+'番など、計'+skipped.length+'点）は追加しません。':'',
    changed.length?'同名の'+changed.length+'点は別名にします。':'',
    'ファイル '+(item.size/1048576).toFixed(2)+' MB'+(Number.isFinite(free)?' ／ 空きの目安 '+Math.floor(free/1048576)+' MB':''),
    free<item.size?'空き容量が不足する可能性があります。':''
   ].filter(Boolean).join('\n')
   const preview=rows.slice(0,3).map(r=>'「'+r.meta.name+'」').join('、')+(rows.length>3?' ほか':'')
   if(!confirm(notice+'\n'+preview+' の計'+rows.length+'点を新しい作品として読み込みます。元の作品は変更しません。')){info.textContent='';return}
   await lib.importMany(rows,true)
   query.value='';fav.setAttribute('aria-pressed','false')
   info.textContent=rows.length+'点を追加しました。'+(skipped.length?skipped.length+'点を除きました。':'')
   await list();refreshPictures(rows)
  }catch(e){
   console.warn(e)
   info.textContent='読み込めませんでした。'+(e.name==='QuotaExceededError'?'空き容量を確認してください。':e.name==='Error'?e.message:'ファイルの内容と空き容量を確認してください。')
  }
  finally{read.disabled=false}
 }
 const retry=btn('archiveRetry','再読み込み',async()=>{await lib.retry();await list()})
 const undo=btn('archiveRestore','削除を取り消す',async()=>{
  if(!deleted)return
  const row=deleted
  clearTimeout(timer)
  await lib.importMany([row])
  deleted=null;undo.hidden=true;info.textContent='元に戻しました。';await list()
 })
 let deleted,timer
 undo.hidden=retry.hidden=true
 function removed(row){
  clearTimeout(timer);deleted=row;undo.hidden=!row
  if(row){
   info.textContent='「'+row.meta.name+'」を削除しました。'
   timer=setTimeout(()=>{deleted=null;undo.hidden=true},60000)
  }
 }
 tools.append(query,fav,read,file,all,retry,undo)
 $('worksList').before(tools,info,empty)
 const note=(lasting,works)=>{
  retry.hidden=lasting
  $('worksWarn').textContent=lasting?'作品はこのブラウザに保存されます':'閉じると消えます'
  $('worksWhy').textContent=lasting?'データを消すと作品も消えます。残したい作品はファイルに書き出してください。':lib.blocked()?'古い画面で保存を終えてから、そのタブを閉じて「再読み込み」を押してください。今の画面は閉じず、必要な作品を書き出してください。':'一時的に保管しています。閉じる前に作品を書き出してください。'
  $('worksHow').textContent=works.length?'「⋯」から1点ずつ、または一覧からまとめて保存できます。':'写真と、続きから作れる作品ファイルを別々に保存できます。'
  all.hidden=!works.length;filter()
 }
 function listFailed(){
  $('worksEmpty').hidden=true
  $('worksNote').classList.add('urgent')
  $('worksWarn').textContent='作品一覧を読み込めませんでした'
  $('worksWhy').textContent='データは消さずに、もう一度お試しください。'
  $('worksHow').textContent='';retry.hidden=false
 }
 // The title opens a single menu. Making a variant takes just one more tap.
 const actions=make('div','','archiveTools')
 const keep=btn('archiveKeep','このまま残す',async()=>{
  const m=picked()
  if(!m||here()!=='make')return
  if(await studio.retain())$('workDlg').close()
  else alert('ブラウザに保存できません。ファイルに書き出してください。')
 })
 const branch=btn('archiveFork','別案を作る',async()=>{
  if(await studio.branch())$('workDlg').close()
  else alert('別案を作れませんでした。作業を終えて保存状態を確認してください。')
 })
 const favorite=btn('archiveFavorite','お気に入り',async()=>{
  const w=picked()
  await lib.patch(w.id,{favorite:!w.favorite},null,w)
  $('workDlg').close();await list()
 })
 const [compare,area]=modal('variantCompare','同じ条件で見比べる')
 const choices=make('select'),comparison=make('div','','archiveCanvas'),message=make('p')
 choices.setAttribute('aria-label','比較する作品')
 let request=0,others=[],hand='R',showing=0
 const release=()=>{
  for(const c of comparison.querySelectorAll('canvas'))c.width=0
  comparison.replaceChildren()
 }
 const flip=btn('variantFlip','今の作品に切り替え',()=>{showing=1-showing;reveal()})
 const changeHand=btn('variantSide','左手を見る',()=>{hand=hand==='L'?'R':'L';refresh()})
 function reveal(){
  const selected=others[choices.selectedIndex]
  if(!selected||!comparison.childElementCount)return
  Array.from(comparison.children).forEach((c,i)=>c.hidden=i!==showing)
  message.textContent=(hand==='L'?'左手':'右手')+'　'+(showing?studio.work()?.name:selected.name)
  flip.textContent=showing?'比較先に切り替え':'今の作品に切り替え'
 }
 async function refresh(){
  const id=++request
  release();showing=0;flip.disabled=true;changeHand.textContent=hand==='L'?'右手を見る':'左手を見る'
  message.textContent='同じ角度と背景で準備しています…'
  try{
   const frames=await studio.compare(others[choices.selectedIndex].id,hand)
   if(!compare.open||request!==id){frames.forEach(c=>c.width=0);return}
   comparison.append(...frames);flip.disabled=false;reveal()
  }catch(e){if(id===request)message.textContent='読み込めませんでした。もう一度お試しください。'}
 }
 compare.onclose=()=>{++request;release()}
 choices.onchange=refresh
 area.append(choices,message,comparison,flip,changeHand)
 const match=btn('archiveCompare','別の作品と比較',async()=>{
  const w=studio.work()
  if(!w)return
  others=(await lib.list()).filter(o=>o.id!==w.id)
  if(!others.length)throw Error('比較する作品がありません。先に別案を作ってください。')
  choices.replaceChildren(...others.map(o=>make('option',o.name)))
  choices.selectedIndex=Math.max(0,others.findIndex(o=>o.id===w.parentId))
  hand=w.side||'R';compare.showModal();refresh()
 })
 const original=btn('archiveLegacy','以前の版を別作品に復元',async()=>{
  const w=picked(),row=await lib.read('legacy:'+w.id)
  if(!row)throw Error('この作品に以前の版はありません。')
  const key=newId(),now=Date.now()
  await lib.importMany([{meta:{id:key,name:'以前の版・'+w.name.slice(0,24),created:now,updated:now,side:w.side},sel:row.sel}])
  $('workDlg').close();await list();refreshPictures([{meta:{id:key}}])
 })
 const remember=btn('rememberWork','この状態を控える',async()=>{
  const w=picked()
  if(!w||here()!=='home')return
  if(await lib.hasBefore(w.id,true)&&!confirm('前の控えを、今の状態で置き換えますか？'))return
  await lib.remember(w)
  $('workDlg').close();info.textContent='「'+w.name+'」の控えを残しました。'
 })
 const [prior,box]=modal('priorDlg','控えから別作品を作る')
 const when=make('p'),view=make('div','','archiveCanvas')
 let checkpoint,serial=0
 function clear(){for(const c of view.querySelectorAll('canvas'))c.width=0;view.replaceChildren()}
 prior.onclose=()=>{if(!prior.open){serial++;clear();checkpoint=null}}
 const restore=btn('restoreBefore','別作品として戻す',async()=>{
  const row=checkpoint
  if(!row||here()!=='home')return
  const now=Date.now(),id=newId()
  const meta={...row.meta,id,name:variantName(row.meta.name,id,'控え'),created:now,updated:now}
  await lib.importMany([{meta,sel:row.sel}])
  prior.close();$('workDlg').close();await list()
  if(here()==='home'){
   info.textContent='「'+meta.name+'」を追加しました。元作品はそのままです。'
   refreshPictures([{meta}])
  }
 })
 async function showPrior(hand){
  const n=++serial
  clear()
  const row=checkpoint
  switchHand.textContent=hand==='R'?'左手を見る':'右手を見る'
  switchHand.onclick=()=>showPrior(hand==='R'?'L':'R')
  when.textContent=new Date(row.at).toLocaleString('ja-JP')+'　'+(hand==='R'?'右手':'左手')
  try{
   const frame=await studio.priorPicture(row.sel,hand)
   if(n!==serial||!prior.open)frame.width=0
   else view.append(frame)
  }catch{if(n===serial)view.textContent='見本を表示できません。'}
 }
 const switchHand=make('button');switchHand.type='button'
 box.append(when,view,switchHand,restore)
 const seeButton=(id,text,manual)=>btn(id,text,async()=>{
  const w=picked(),row=await lib.before(w.id,manual)
  if(!row)throw Error('控えがありません。')
  if(w!==picked()||!$('workDlg').open)return
  checkpoint=row;prior.showModal();await showPrior(row.meta.side||'R')
 })
 const see=seeButton('seeBefore','手動の控えを見る・戻す',true)
 const auto=seeButton('seeAuto','飾りの追加前を見る・戻す',false)
 actions.append(keep,branch,match,remember,see,auto,favorite,btn('archiveOne','作品を書き出す',single),original)
 $('workForm').prepend(actions)
 $('workDlgTitle').textContent='作品の管理'
 const rescue=btn('directRescue','救出',single)
 rescue.hidden=true;rescue.setAttribute('aria-label','作品をファイルに書き出す')
 $('workTitle').after(rescue)
 function edit(w){
  const home=here()==='home'
  keep.hidden=branch.hidden=match.hidden=home;favorite.hidden=!home
  remember.hidden=!home;see.hidden=auto.hidden=true
  if(home)for(const [b,manual] of [[see,true],[auto,false]])lib.hasBefore(w.id,manual).then(found=>{if(w===picked())b.hidden=!found}).catch(()=>{})
  original.hidden=true
  if(home)lib.hasLegacy(w.id).then(found=>{if(w===picked())original.hidden=!found}).catch(()=>{})
  favorite.textContent=w.favorite?'お気に入りを外す':'お気に入りにする'
 }
 const [warning,content]=modal('failedSave','作品を保存できません')
 content.append(make('p','変更と取り消し履歴はそのままです。空き容量を確認するか、作品をファイルに書き出してください。'),
  btn('retrySave','もう一度保存',()=>warning.close('retry')),
  btn('emergencyExport','作品を書き出す',single),
  btn('stayWork','編集を続ける',()=>warning.close('stay')),
  btn('discardWork','変更を破棄して戻る',()=>{if(confirm('未保存の変更を破棄しますか？'))warning.close('discard')}))
 function recover(){
  warning.returnValue='stay'
  warning.showModal()
  return new Promise(ok=>warning.addEventListener('close',()=>ok(warning.returnValue||'stay'),{once:true}))
 }
 return {filter,edit,note,listFailed,removed,recover}
}
