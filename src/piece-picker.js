import {faceOf} from './partial-copy.mjs'
import {unavailable} from './ornament.mjs'

// This dialog owns only previews and the read-only source. The editor is
// updated exactly once, by the prepared operation behind the final button.
export function piecePicker({$,names,types,swatch,titleOf,current,available,list,read,previewOrigin,previewPieces}){
 const make=(tag,text='',cls='')=>{
  const node=document.createElement(tag)
  node.className=cls;node.textContent=text
  return node
 }
 const button=(name,fn,id='')=>{
  const b=make('button',name);b.type='button';b.onclick=fn
  if(id)b.id=id
  return b
 }
 const entry=make('section','','pieceEntry')
 const here=button('この爪から',()=>open(false),'pieceHere')
 const other=button('ほかの作品から',()=>open(true),'pieceOther')
 const hint=make('small')
 entry.append(make('b','表の飾りを1個追加'),here,other,hint)
 $('copyScope').before(entry)
 $('openCopy').addEventListener('click',()=>{
  here.disabled=other.disabled=!available()
  hint.textContent=available()?'今の色や絵、ほかの飾りは残ります。':'追加するときは爪の表を表示してください。'
 })
 const dialog=make('dialog','','archiveDialog')
 dialog.id='pieceDlg';dialog.setAttribute('aria-labelledby','pieceTitle')
 const bar=make('div','','svline svhead'),title=make('h2'),body=make('section','','archiveBox')
 title.id='pieceTitle'
 const message=make('p'),content=make('div','','pieceSteps')
 message.id='pieceNotice';message.setAttribute('role','status')
 bar.append(title,button('閉じる',()=>dialog.close(),'pieceClose'))
 const back=button('戻る',()=>previous?.(),'pieceBack')
 body.append(back,content,message)
 dialog.append(bar,body);document.body.append(dialog)
 let version=0,previous,trial,originImage,urls=[]
 function reset(){
  ++version
  for(const url of urls)URL.revokeObjectURL(url)
  urls=[]
  trial?.release?.();trial=null
  if(originImage)originImage.width=0
  originImage=null
  content.replaceChildren();body.append(message);message.textContent='';previous=null
 }
 function step(label,goBack){
  reset();title.textContent=label;previous=goBack
  back.hidden=!goBack;dialog.scrollTop=0
  const v=version
  return ()=>dialog.open&&version===v
 }
 function open(stored){
  if(!available()||!$('copyDlg').open)return
  dialog.showModal()
  if(stored)chooseWork()
  else choosePart(current())
 }
 dialog.onclose=()=>{
  if(dialog.open)return
  reset()
  if($('copyDlg').open)$('copyDlg').close()
 }
 async function chooseWork(){
  const active=step('作品を選ぶ')
  message.textContent='作品一覧を読み込んでいます…'
  try{
   const all=await list()
   if(!active())return
   message.textContent=all.length?'':'ほかの作品がありません。先に飾りを付けた作品を保存してください。'
   const cards=make('div','','pieceWorks')
   for(const w of all){
    const pick=button('',()=>chooseFinger(w))
    pick.dataset.work=w.id
    if(w.thumb){
     const img=make('img');img.alt='';img.loading='lazy'
     img.src=URL.createObjectURL(w.thumb);urls.push(img.src);pick.append(img)
    }
    pick.append(make('span',w.name),make('small',new Date(w.updated).toLocaleDateString('ja-JP')))
    cards.append(pick)
   }
   content.append(cards)
  }catch{if(active())message.textContent='作品一覧を開けませんでした。'}
 }
 function fingers(add){
  const rows=make('div','','pieceHands')
  for(const hand of ['R','L']){
   const row=make('div')
   row.append(make('b',hand==='R'?'右手':'左手'))
   names.forEach((name,k)=>{
    const key=hand+k,b=button(name)
    b.setAttribute('aria-label',titleOf(key));add(key,b);row.append(b)
   })
   rows.append(row)
  }
  return rows
 }
 async function chooseFinger(w,loaded){
  const active=step('写す元の指',chooseWork)
  message.textContent='爪を確認しています…'
  try{
   const design=loaded||await read(w.id)
   if(!active())return
   let count=0
   const choices=fingers((key,b)=>{
    const nail=design[key[0]][+key[1]],n=faceOf(nail).parts?.length||0
    b.dataset.from=key;b.disabled=!n
    b.append(make('small',n?n+'個':'なし'))
    if(n)count++
    b.onclick=()=>choosePart({key,nail,stored:true,name:w.name},()=>chooseFinger(w,design))
   })
   content.append(make('b',w.name),choices)
   message.textContent=count?'爪の表に付けた立体パーツの数です。':'この作品の表には立体パーツがありません。'
  }catch{if(active())message.textContent='作品を開けません。ほかの作品を選んでください。'}
 }
 async function choosePart(source,goBack){
  const active=step(titleOf(source.key)+'の飾り',goBack)
  const parts=faceOf(source.nail).parts||[]
  if(!parts.length){message.textContent='爪の表に立体パーツがありません。';return}
  const items=make('div','','pieceList'),view=make('div','','pieceOrigin')
  content.append(view,items)
  parts.forEach((p,i)=>{
   const error=unavailable(parts,i),name=types[p?.kind]||'飾り'
   const item=button('',()=>destinations(source,i,name,()=>choosePart(source,goBack)))
   item.disabled=!!error;item.dataset.piece=i
   if(!error)item.innerHTML=swatch(p.kind,p.color)
   const description=make('span',name+'　'+(i+1))
   description.append(make('small',error||p.size.toFixed(1)+' mm　'+(p.angle||0)+'°'))
   item.append(description);items.append(item)
  })
  try{
   const frame=await previewOrigin(source,active)
   if(!active()){if(frame)frame.width=0;return}
   originImage=frame;view.append(frame)
  }catch{if(active())view.textContent='一覧から選んでください。'}
 }
 function destinations(source,index,name,goBack){
  const active=step('追加する指',goBack)
  const chosen=new Set(),strip=make('div','','pieceStrip'),tools=make('div','','pieceFlags')
  const size=make('select'),label=make('label','大きさ')
  size.id='pieceSize'
  for(const n of [100,85,70,55,40])size.add(new Option(n===100?'爪に合わせる':n+'%に縮小',n))
  label.append(size);tools.append(label)
  const save=make('input'),mirror=make('input')
  save.type=mirror.type='checkbox';save.checked=true
  save.id='pieceBackup';mirror.id='pieceMirror'
  for(const [input,text] of [[mirror,'位置と向きを左右反転'],[save,'追加前を控える（自動の控えを更新）']]){
   const label=make('label');label.append(input,text);tools.append(label)
  }
  const apply=button('指を選んでください',async()=>{
   if(apply.disabled||!trial?.apply)return
   apply.disabled=true
   const current=trial
   content.inert=true
   let error
   try{error=await current.apply(save.checked)}
   finally{content.inert=false}
   if(!active()||current!==trial)return
   if(error){message.textContent=error;apply.disabled=false;return}
   dialog.close()
  },'pieceApply')
  const compare=button('元の状態を見る',()=>{
   const old=strip.classList.toggle('before')
   compare.setAttribute('aria-pressed',old)
   compare.textContent=old?'追加後を見る':'元の状態を見る'
  },'pieceCompare')
  const targets=fingers((key,b)=>{
   b.dataset.target=key;b.disabled=!source.stored&&source.key===key
   b.setAttribute('aria-pressed','false')
   b.onclick=()=>{
    if(!chosen.delete(key))chosen.add(key)
    b.setAttribute('aria-pressed',chosen.has(key))
    update()
   }
  })
  const summary=make('b',(source.name?source.name+' ／ ':'')+titleOf(source.key)+' の'+name+'1個・表だけ')
  content.append(summary,targets,message,strip,compare,tools,apply)
  let request=0
  async function update(){
   const id=++request,valid=()=>active()&&id===request
   apply.disabled=true;compare.hidden=true
   apply.textContent=chosen.size?chosen.size+'本に'+name+'を1個ずつ追加':'指を選んでください'
   compare.textContent='元の状態を見る';compare.setAttribute('aria-pressed','false')
   strip.classList.remove('before');strip.replaceChildren()
   trial?.release?.();trial=null
   message.textContent=''
   if(!chosen.size)return
   message.textContent='大きさと重なりを確認しています…'
   try{
    const result=await previewPieces(source,index,[...chosen],mirror.checked,+size.value,valid)
    if(!valid()){result?.release?.();return}
    if(result?.error){message.textContent=result.error;return}
    trial=result
    for(const {key,size,before,after} of result.frames){
     const panel=make('div')
     panel.append(before,after,make('small',titleOf(key)+'　'+size.toFixed(1)+' mm'))
     strip.append(panel)
    }
    message.textContent=''
    compare.hidden=false;apply.disabled=false
   }catch{if(valid())message.textContent='追加位置を確認できません。指を選び直してください。'}
  }
  size.onchange=mirror.onchange=update;update()
 }
}
