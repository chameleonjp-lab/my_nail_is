import {variantName} from './works.mjs'
import {archiveFile,readArchive,nameImports} from './archives.mjs'
// Extra library actions live next to each work, not over the drawing surface.
export function workFileSize(bytes){
 const exact=bytes.toLocaleString('ja-JP')+'バイト'
 if(bytes<1000)return exact
 const mb=bytes>=1000000
 return (bytes/(mb?1000000:1000)).toFixed(1)+(mb?' MB':' KB')+'（'+exact+'）'
}
export function libraryUI({$,make,studio,lib,newId,list,here,records,picked,reference,pageToken}){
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
  resetSearch.hidden=!key&&fav.getAttribute('aria-pressed')!=='true'
  empty.hidden=!records().length||!!count
  $('workCount').textContent=(key||fav.getAttribute('aria-pressed')==='true'?'検索結果 '+count+'点 ／ ':'')+'全'+records().length+'点'
 }
 query.oninput=filter
 const [download,zone]=modal('archiveDownload','編集できる作品を保存')
 const link=make('a','ファイルに保存','primary'),summary=make('p')
 zone.append(summary,link,make('small','写真の代わりに、あとから続きを編集できるデータを保存します。作品名・色見本・希望メモ・爪のデザインを含み、参考写真と控えは含めません。'))
 let linkUrl
 const clearUrl=()=>{if(linkUrl){URL.revokeObjectURL(linkUrl);linkUrl=null}}
 download.addEventListener('close',()=>{if(!download.open)clearUrl()})
 const fileName=name=>name.replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e]/g,'_')+'.nailstudio'
 const workNames=items=>items.map(w=>'「'+w.name+'」').join('、')
 let savingFile=0,menuId=0
 async function output(rows,name,items,owner){
  const request=++savingFile,session=menuId,page=pageToken()
  const blob=await archiveFile(rows)
  if(savingFile!==request||session!==menuId||page!==pageToken()||!owner?.open)return
  clearUrl();link.href=linkUrl=URL.createObjectURL(blob)
  link.download=fileName(name)
  summary.textContent=link.download+'　'+workFileSize(blob.size)+'\n'+items.length+'点　'+workNames(items)
  download.showModal()
  download.scrollTop=0
 }
 async function* stored(items,exportName){
  for(const w of items){
   const [row,meta]=await lib.readWork(w.id)
   if(!row||!meta||meta.name!==w.name||meta.rev!==w.rev||meta.updated!==w.updated)
    throw Error('一覧と作品の内容が変わりました。開き直して対象を確認してください。')
   yield {meta:exportName?{...meta,name:exportName}:meta,sel:row.sel}
  }
 }
 const cleanName=v=>v.replace(/[\u0000-\u001f\u202a-\u202e]/g,'').trim().slice(0,30).replace(/[\uD800-\uDBFF]$/,'').trim()
 const enteredName=()=>cleanName($('workNameInput').value)
 const single=async button=>{
  const owner=button.closest('dialog')
  const fromMenu=owner===$('workDlg')
  const input=fromMenu&&button!==savedName?$('workNameInput').value:null
  const current=picked(),side=here(),session=menuId
  const row=side==='make'?await studio.snapshot():null
  const m=row?.meta||current
  if(!m||here()!==side||session!==menuId||fromMenu&&current!==picked())return
  const name=cleanName(input??(fromMenu?current?.name:m.name)??'')||'作品'
  if(row)row.meta={...m,name}
  await output(row?[row]:stored([m],name),name,[{name}],owner||{get open(){return here()===side&&studio.key()===m.id}})
 }
 const one=btn('archiveOne','作品を書き出す',single)
 const savedName=btn('archiveSavedName','確定済みの名前で書き出す',single)
 const hint=make('small','','exportName')
 function showName(){
  const entered=enteredName(),saved=cleanName(picked()?.name||'')||'作品'
  const changed=entered!==saved
  $('workNameCount').textContent=entered.length+' / 30'
  $('renameWork').disabled=!entered
  $('workNameInput').setAttribute('aria-invalid',String(!entered))
  one.hidden=!entered
  one.textContent=changed?'この名前で書き出す':'作品を書き出す'
  savedName.hidden=!changed
  savedName.textContent='「'+saved+'」の名前で書き出す'
  hint.textContent=entered?'編集用ファイル　'+fileName(entered):'空白以外の文字を入力してください。確定済みの名前は「'+saved+'」です。'
 }
 $('workNameInput').addEventListener('input',showName)
 const [scope,options]=modal('archiveScope','作品を書き出す')
 const all=btn('archiveAll','まとめて書き出す',()=>{
  menuId++
  const every=records().slice(),visible=every.filter((m,i)=>!$('worksList').children[i]?.hidden)
  options.replaceChildren(make('p','表示中 '+visible.length+'点 ／ 全'+every.length+'点'))
  function choice(id,label,items){
   const b=btn(id,label,async()=>{
    await output(stored(items),items.length===1?items[0].name:'Nail-Studio-'+items.length+'点',items,scope)
    if(download.open)scope.close()
   })
   b.disabled=!items.length
   options.append(b,make('small',workNames(items)||'該当する作品はありません。'))
  }
  if(visible.length!==every.length||query.value.trim()||fav.getAttribute('aria-pressed')==='true')
   choice('archiveVisible','表示中の'+visible.length+'点を書き出す',visible)
  choice('archiveEverything','全'+every.length+'点を書き出す',every)
  scope.showModal()
  scope.scrollTop=0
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
 const [problem,help]=modal('importProblem','作品を読み込めません')
 const reason=make('p'),asPhoto=btn('importPhoto','写真を参考にする',()=>{
  const image=referenceFile
  problem.close()
  if(image&&here()==='home')reference(image)
 })
 let referenceFile
 problem.addEventListener('close',()=>{if(!problem.open)referenceFile=null})
 const file=make('input')
 const reselect=btn('importAgain','ファイルを選び直す',()=>{problem.close();file.click()})
 reselect.classList.add('primary')
 help.append(reason,asPhoto,reselect)
 file.type='file';file.hidden=true // iOS may grey out a custom extension in a filtered picker.
 const read=btn('archiveRead','作品を読み込む',()=>file.click())
 file.onchange=async()=>{
  const item=file.files[0],page=pageToken()
  if(!item||read.disabled||here()!=='home')return
  file.value='';read.disabled=true;info.textContent='作品を確認しています…'
  const image=item.type.startsWith('image/')
  let validating=true
  try{
   if(image)throw Error('写真は作品ファイルとして読み込めません。')
   const skipped=[],rows=await readArchive(item,newId,studio.verify,skipped)
   validating=false
   const changed=nameImports(rows,await lib.list())
   const space=await navigator.storage?.estimate?.().catch(()=>null)
   const free=space?.quota-space?.usage
   const notice=[
    skipped.length?'確認できない作品（'+skipped.slice(0,8).join('、')+'番など、計'+skipped.length+'点）は追加しません。':'',
    changed.length?'同名の'+changed.length+'点は別名にします。':'',
    'ファイル '+workFileSize(item.size)+(Number.isFinite(free)?' ／ 空きの目安 '+Math.floor(free/1048576)+' MB':''),
    free<item.size?'空き容量が不足する可能性があります。':''
   ].filter(Boolean).join('\n')
   const preview=rows.slice(0,3).map(r=>'「'+r.meta.name+'」').join('、')+(rows.length>3?' ほか':'')
   if(page!==pageToken()||here()!=='home'){info.textContent='';return}
   if(!confirm(notice+'\n'+preview+' の計'+rows.length+'点を新しい作品として読み込みます。元の作品は変更しません。')){info.textContent='';return}
   await lib.importMany(rows,true)
   query.value='';fav.setAttribute('aria-pressed','false')
   info.textContent=rows.length+'点を追加しました。'+(skipped.length?skipped.length+'点を除きました。':'')
   await list();refreshPictures(rows)
  }catch(e){
   if(page!==pageToken()||here()!=='home'){info.textContent='';return}
   const quota=e.name==='QuotaExceededError'
   const detail=quota?'空き容量を確認してください。':e.name==='Error'?e.message:'ファイルの内容と保存先の空き容量を確認してください。'
   info.textContent='読み込めませんでした。'+detail
   reason.textContent=detail+(validating&&!quota?' 編集を続けるには .nailstudio ファイルを選んでください。':'')+(image?' 新しい作品の参考写真として端末内で開き、色を選べます。':'')
   asPhoto.hidden=!image;referenceFile=image?item:null
   problem.showModal()
  }
  finally{read.disabled=false}
 }
 const retry=btn('archiveRetry','再読み込み',async()=>{await lib.retry();await list()})
 const recent=make('section','','recentWorks')
 recent.id='recentWorks';recent.hidden=retry.hidden=true
 let version=0,timer
 function removed(row){
  info.textContent='「'+row.meta.name+'」を削除しました。60秒以内は復元できます。'
 }
 async function refreshRecent(){
  const request=++version
  const rows=await lib.recent()
  if(request!==version)return
  clearTimeout(timer)
  recent.hidden=!rows.length
  recent.replaceChildren(make('h3','最近削除した作品'))
  const entries=rows.map((row,i)=>{
   const line=make('div','','archiveTools'),time=make('span')
   const restore=btn(i?'archiveRestore'+i:'archiveRestore','復元',async()=>{
    try{
     const meta=await lib.restoreTrash(row)
     info.textContent='「'+meta.name+'」を復元しました。'
     query.value='';fav.setAttribute('aria-pressed','false')
     await list();refreshPictures([{meta}])
    }catch(e){await list();throw e}
   })
   restore.setAttribute('aria-label','「'+row.meta.name+'」の削除を取り消す')
   line.append(make('b',row.meta.name),time,restore)
   recent.append(line)
   return {row,time,restore}
  })
  function tick(){
   if(request!==version)return
   let active=false,expired=false
   for(const {row,time,restore} of entries){
    const left=Math.ceil((row.expires-Date.now())/1000)
    if(left>0){time.textContent='残り'+left+'秒';active=true}
    else if(!restore.hidden){time.textContent='復元期限切れ';restore.hidden=true;expired=true}
   }
   if(expired)lib.recent().catch(console.warn)
   if(active)timer=setTimeout(tick,500)
  }
  tick()
 }
 const resetSearch=btn('archiveResetSearch','絞り込みを解除',()=>{
  query.value='';fav.setAttribute('aria-pressed','false');info.textContent='';filter();query.focus()
 })
 tools.append(query,fav,resetSearch,read,file,all,retry)
 $('worksList').before(tools,info,recent,empty)
 const note=(lasting,works)=>{
  retry.hidden=lasting
  $('worksWarn').textContent=lasting?'作品はこのブラウザに保存されます':'閉じると消えます'
  $('worksWhy').textContent=lasting?'ブラウザのデータを消すと作品も消えるため、大切な作品はファイルに書き出してください。':lib.blocked()?'古い画面で保存を終えてから、そのタブを閉じて「再読み込み」を押してください。今の画面は閉じず、必要な作品を書き出してください。':'一時的に保管しています。閉じる前に作品を書き出してください。'
  $('worksHow').textContent=works.length?'「⋯」から1点ずつ、または一覧からまとめて保存できます。':'完成画像は「撮影」から写真に保存できます。後で編集するには作品ファイルも残してください。'
  all.hidden=!works.length;filter()
  refreshRecent().catch(()=>{info.textContent='最近削除した作品を確認できません。再読み込みしてください。'})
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
  if(!others.length){match.hidden=true;compareHint.hidden=false;return}
  choices.replaceChildren(...others.map(o=>make('option',o.name)))
  choices.selectedIndex=Math.max(0,others.findIndex(o=>o.id===w.parentId))
  hand=w.side||'R';compare.showModal();refresh()
 })
 const original=btn('archiveLegacy','以前の版を別作品に復元',async()=>{
  const w=picked(),row=await lib.read('legacy:'+w.id)
  if(!row)throw Error('この作品に以前の版はありません。')
  if(w!==picked()||!$('workDlg').open)return
  priorName.textContent='「'+w.name+'」の以前の版'
  checkpoint={meta:{name:w.name,side:w.side},version:row.v??1,sel:row.sel,at:row.at}
  prior.showModal();await showPrior(w.side||'R')
 })
 const remember=btn('rememberWork','この状態を控える',async()=>{
  const w=picked()
  if(!w||here()!=='home')return
  if(await lib.hasBefore(w.id,true)&&!confirm('前の控えを、今の状態で置き換えますか？'))return
  await lib.remember(w)
  $('workDlg').close();info.textContent='「'+w.name+'」の控えを残しました。'
 })
 const [prior,box]=modal('priorDlg','控えから別作品を作る')
 const priorName=make('b'),when=make('p'),view=make('div','','archiveCanvas')
 let checkpoint,serial=0
 function clear(){for(const c of view.querySelectorAll('canvas'))c.width=0;view.replaceChildren()}
 prior.onclose=()=>{if(!prior.open){serial++;clear();checkpoint=null}}
 const restore=btn('restoreBefore','別作品として戻す',async()=>{
  const row=checkpoint
  const source=picked(),inEditor=here()==='make'
  if(!row||!prior.open||inEditor&&studio.key()!==source.id)return
  const now=Date.now(),id=newId()
  const meta={...row.meta,id,name:variantName(row.meta.name,id,row.version?'以前の版':'控え'),created:now,updated:now}
  await lib.importMany([{meta,sel:row.sel,version:row.version}],true)
  if(checkpoint!==row||!prior.open||picked()!==source)return
  prior.close();$('workDlg').close()
  if(inEditor){location.hash='make/'+id;return}
  await list()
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
  when.textContent=(row.at?new Date(row.at).toLocaleString('ja-JP'):'保存日時不明')+'　'+(hand==='R'?'右手':'左手')
  try{
   const frame=await studio.priorPicture(row.sel,hand)
   if(n!==serial||!prior.open)frame.width=0
   else view.append(frame)
  }catch{if(n===serial)view.textContent='見本を表示できません。'}
 }
 const switchHand=make('button');switchHand.type='button'
 box.append(priorName,when,view,switchHand,make('small','元の作品と控えを残し、別の作品として追加します。'),restore)
 const seeButton=(id,text,manual)=>btn(id,text,async()=>{
  const w=picked(),row=await lib.before(w.id,manual)
  if(!row)throw Error('控えがありません。')
  if(w!==picked()||!$('workDlg').open)return
  priorName.textContent='「'+row.meta.name+'」'+(manual==='reset'?'の初期化前':manual?'の手動の控え':'の飾り追加・全置換前')
  checkpoint=row;prior.showModal();await showPrior(row.meta.side||'R')
 })
 const see=seeButton('seeBefore','手動の控えを見る・戻す',true)
 const auto=seeButton('seeAuto','飾りの追加・全置換前の控え',false)
 const reset=seeButton('seeReset','初期化前に戻す（別作品）','reset')
 const compareHint=make('p','別案を作ると見比べられます。','archiveInfo')
 const copies=make('div','','archiveTools checkpoints')
 const exportTools=make('div','','archiveTools')
 actions.append(keep,branch,match,compareHint,favorite)
 copies.append(remember,see,auto,reset,original)
 exportTools.append(one,savedName,hint)
 $('workForm').prepend(actions)
 $('workExtra').before(exportTools,copies)
 $('workDlgTitle').textContent='作品の管理'
 const rescue=btn('directRescue','救出',single)
 rescue.hidden=true;rescue.setAttribute('aria-label','作品をファイルに書き出す')
 $('workTitle').after(rescue)
 function edit(w){
  menuId++
  $('workDlgTitle').textContent=w.name||'新しい作品'
  const home=here()==='home'
  keep.hidden=branch.hidden=home;favorite.hidden=!home
  match.hidden=compareHint.hidden=reset.hidden=true
  if(!home)lib.list().then(rows=>{
   if(w!==picked())return
   match.hidden=!rows.some(o=>o.id!==w.id)
   compareHint.hidden=!match.hidden
  }).catch(()=>{})
  lib.hasBefore(w.id,'reset').then(found=>{if(w===picked())reset.hidden=!found}).catch(()=>{})
  showName()
  remember.hidden=!home;see.hidden=auto.hidden=true
  for(const [b,manual] of [[see,true],[auto,false]])lib.hasBefore(w.id,manual).then(found=>{if(w===picked())b.hidden=!found}).catch(()=>{})
  original.hidden=true
  if(home)lib.hasLegacy(w.id).then(found=>{if(w===picked())original.hidden=!found}).catch(()=>{})
  favorite.textContent=w.favorite?'お気に入りを外す':'お気に入りにする'
 }
 const [discard,question]=modal('confirmLoss','未保存の変更を破棄しますか？')
 question.append(make('p','最後に保存した作品は残ります。保存していない変更は元に戻せません。'),
  btn('keepEditing','やめる',()=>discard.close()),
  btn('confirmLossNow','変更を破棄',()=>{discard.close();warning.close('discard')}))
 const [conflict,conflictOptions]=modal('saveConflict','別の画面で更新されました')
 conflictOptions.append(make('p','今の編集を別作品として保存すると、どちらのデザインも残せます。'),
  btn('forkWork','別作品として保存',()=>conflict.close('fork')),
  btn('returnWork','今の編集に戻る',()=>conflict.close('stay')))
 function chooseFork(){
  conflict.returnValue='stay'
  conflict.showModal()
  return new Promise(ok=>conflict.addEventListener('close',()=>ok(conflict.returnValue==='fork'),{once:true}))
 }
 const [warning,content]=modal('failedSave','作品を保存できません')
 content.append(make('p','変更と取り消し履歴はそのままです。空き容量を確認するか、作品をファイルに書き出してください。'),
  btn('retrySave','もう一度保存',()=>warning.close('retry')),
  btn('emergencyExport','編集用ファイルを書き出す',single),
  btn('stayWork','編集を続ける',()=>warning.close('stay')),
  btn('discardWork','変更を破棄して戻る',()=>{discard.showModal()}))
 function recover(){
  warning.returnValue='stay'
  warning.showModal()
  return new Promise(ok=>warning.addEventListener('close',()=>ok(warning.returnValue||'stay'),{once:true}))
 }
 return {filter,edit,enteredName,note,listFailed,removed,recover,chooseFork}
}
