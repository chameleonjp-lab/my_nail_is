// Works stay in this browser. The list and the drawings are kept apart so that
// opening the list never has to read every painted layer.
const NAME='nail-studio',LISTS=['works','designs']
const isPlain=v=>Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null
const packed=new WeakMap(),originalPixels=new WeakMap()
// Relief and light maps are mostly flat, so they shrink to a fraction in size.
const types={Uint8Array,Uint8ClampedArray,Uint16Array,Float32Array}
// Feed the typed array directly. A temporary Blob stream can be cancelled
// while WebKit is decoding the layers for a thumbnail during navigation.
const through=async(bytes,stream)=>new Uint8Array(await new Response(new Response(bytes).body.pipeThrough(stream)).arrayBuffer())
async function squeeze(v){
 const type=v.constructor.name
 if(v.byteLength<4096||!types[type]||typeof CompressionStream!=='function')return v
 return {$gzip:await through(v,new CompressionStream('gzip')),type}
}
const expand=async v=>new types[v.type]((await through(v.$gzip,new DecompressionStream('gzip'))).buffer)
// Keep the images of a pair of hands from occupying ten native codecs at
// once. Queue only the PNG operation, after nested layers have been visited.
function imageQueue(){
 const lanes=[Promise.resolve(),Promise.resolve()]
 return run=>{
  const next=lanes.shift().then(run)
  lanes.push(next.then(()=>{},()=>{}))
  return next
 }
}
// A layer is a canvas carrying relief, optics and progress as properties. It is
// never edited after it is committed, so each one needs encoding only once.
export function pack(value,image){
 const seen=new Map(),schedule=imageQueue()
 async function walk(v){
  if(typeof v==='function')return undefined
  if(!v||typeof v!=='object')return v
  if(seen.has(v))return seen.get(v)
  if(ArrayBuffer.isView(v)){
   const job=squeeze(v)
   seen.set(v,job);return job
  }
  if(typeof v.getContext==='function'){
   if(!packed.has(v))packed.set(v,(async()=>{
    const props={}
    for(const key of Object.keys(v))if(key!=='mask')props[key]=await walk(v[key])
    // Some WebKit stores accept binary arrays but reject Blob/File at commit.
    // Keep the same encoded PNG and rebuild the Blob when opening a work.
    // Reopening a canvas in WebKit and encoding it again can change pixels
    // along a translucent edge. Painting always creates a new canvas.
    const pixels=originalPixels.get(v)??await schedule(async()=>bytes(await image(v)))
    return {$canvas:pixels,w:v.width,h:v.height,props}
   })())
   const job=packed.get(v)
   job.catch(()=>packed.delete(v))
   seen.set(v,job);return job
  }
  if(Array.isArray(v))return Promise.all(v.map(walk))
  if(!isPlain(v))return undefined
  const out={}
  for(const key of Object.keys(v)){const item=await walk(v[key]);if(item!==undefined)out[key]=item}
  return out
 }
 return walk(value)
}
export function unpack(value,canvas,keepPixels=false){
 const seen=new Map(),schedule=imageQueue()
 async function walk(v){
  if(!v||typeof v!=='object'||ArrayBuffer.isView(v))return v
  if(Array.isArray(v))return Promise.all(v.map(walk))
  if(seen.has(v))return seen.get(v)
  const job=(async()=>{
   if(v.$gzip)return expand(v)
   if(v.$canvas){
    const el=await schedule(()=>canvas(picture(v.$canvas,'image/png'),v.w,v.h))
    for(const [key,item] of Object.entries(v.props))if(item!==undefined)el[key]=await walk(item)
    if(keepPixels&&v.$canvas instanceof Uint8Array)originalPixels.set(el,v.$canvas)
    return el
   }
   const out={}
   for(const [key,item] of Object.entries(v))out[key]=await walk(item)
   return out
  })()
  seen.set(v,job);return job
 }
 return walk(value)
}
export const toBlob=canvas=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('画像を作れませんでした')),'image/png'))
const bytes=async v=>v instanceof Blob?new Uint8Array(await v.arrayBuffer()):v
const picture=(v,type)=>v instanceof Uint8Array?new Blob([v],{type}):v
const serialMeta=async m=>m.thumb instanceof Blob?{...m,thumb:await bytes(m.thumb)}:m
export async function toCanvas(blob,w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h
 const url=URL.createObjectURL(blob),img=new Image()
 try{
  img.src=url;await img.decode();el.getContext('2d').drawImage(img,0,0)
  return el
 }catch(e){el.width=0;throw e}
 finally{img.removeAttribute('src');URL.revokeObjectURL(url)}
}
const wait=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
// Every change submitted by the editing UI carries the revision it read.
// Older single-client callers still use write/patch; the UI uses commit.
const token=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)
const matches=(old,expected)=>!!old&&!!expected&&old.updated===expected.updated&&old.rev===expected.rev&&old.name===expected.name
const stale=()=>Error('別の画面で作品が変更されました。一覧を読み直してください。')
export function variantName(name,id,kind='別案'){
 const end='・'+kind+' '+id.replace(/-/g,'').slice(-5)
 // Do not split a surrogate pair when truncating a 30-character work name.
 return (name||'作品').slice(0,30-end.length).replace(/[\uD800-\uDBFF]$/,'')+end
}
function sameStored(a,b,seen=new Map()){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false
 if(seen.get(a)===b)return true
 seen.set(a,b)
 if(ArrayBuffer.isView(a)||ArrayBuffer.isView(b)){
  if(a.constructor!==b.constructor||a.length!==b.length)return false
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false
  return true
 }
 if(a instanceof Blob||b instanceof Blob)return false
 const keys=Object.keys(a)
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameStored(a[k],b[k],seen))
}
export function differingNails(a,b){
 const out=[]
 if(a&&b)for(const side of ['R','L'])for(let i=0;i<5;i++)if(!sameStored(a[side]?.[i],b[side]?.[i]))out.push(side+i)
 return out
}
const priorKey=(id,manual=false)=>(manual==='reset'?'reset:':manual?'marked:':'before:')+id
const internal=id=>/^(legacy|marked|before|reset|recent):/.test(id)
const priorRow=(id,meta,sel,manual=false)=>({id:priorKey(id,manual),v:2,sel,at:Date.now(),
 meta:{name:meta.name,side:meta.side,cursor:meta.cursor,sheetMemo:meta.sheetMemo,swatches:meta.swatches,hues:meta.hues}})
export function library(idb){
 let base,held=Promise.resolve(),blocked=false
 const memory={works:new Map(),designs:new Map()}
 const connect=()=>new Promise(ok=>{
  let r,settled=false
  // Older releases open version 1 and write whole records unconditionally.
  // Fence those writers out before committing any revision-aware work.
  if(blocked){ok(null);return}
  try{r=(idb??globalThis.indexedDB).open(NAME,2)}catch{ok(null);return}
  r.onupgradeneeded=()=>{
   for(const n of LISTS)if(!r.result.objectStoreNames.contains(n))r.result.createObjectStore(n,{keyPath:'id'})
  }
  r.onsuccess=()=>{
   blocked=false
   if(settled){r.result.close();return}
   r.result.onversionchange=()=>{r.result.close();base=undefined}
   ok(r.result)
  }
  r.onerror=()=>{blocked=false;settled=true;ok(null)}
  r.onblocked=()=>{blocked=true;settled=true;ok(null)}
 })
 const open=()=>base??=connect()
 // On a synchronous clone error, explicitly abort both writes. IDB otherwise
 // commits the first request alone. Temporary storage uses copy-on-write.
 async function operate(db,names,mode,run){
  if(!db){
   const mem=mode==='readwrite'?{works:new Map(memory.works),designs:new Map(memory.designs)}:memory
   const result=await run(name=>({
    has:id=>mem[name].has(id),get:id=>mem[name].get(id),all:()=>[...mem[name].values()],
    put:v=>{mem[name].set(v.id,v)},drop:id=>{mem[name].delete(id)}}))
   if(mem!==memory)Object.assign(memory,mem)
   return result
  }
  const t=db.transaction(names,mode)
  const done=new Promise((ok,no)=>{t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error||Error('保存が中断されました'))})
  done.catch(()=>{})
  try{
   const out=await run(name=>{
    const s=t.objectStore(name)
    return {has:async id=>!!await wait(s.count(id)),get:id=>wait(s.get(id)),all:()=>wait(s.getAll()),put:v=>wait(s.put(v)),drop:id=>wait(s.delete(id))}
   })
   await done
   return out
  }catch(error){try{t.abort()}catch{}throw error}
 }
 const queue=run=>{
  const task=held.then(run)
  held=task.catch(()=>{})
  return task
 }
 const use=(names,mode,run)=>queue(async()=>operate(await open(),names,mode,run))
 const unique=async(s,id)=>{
  if(!id||internal(id)||await s('works').get(id)||await s('designs').get(id))throw stale()
 }
 const putNew=async(s,rows,verify)=>{
  for(const {meta,sel,version=2,legacy,before,marked,reset} of rows){
   await unique(s,meta.id)
   if(legacy){
    const id='legacy:'+meta.id
    if(await s('designs').has(id))throw stale()
    await s('designs').put({...legacy,id})
   }
   if(before)await s('designs').put({...before,id:priorKey(meta.id)})
   if(reset)await s('designs').put({...reset,id:priorKey(meta.id,'reset')})
   if(marked)await s('designs').put({...marked,id:priorKey(meta.id,true)})
   await s('works').put({...meta,format:version,rev:token()})
   await s('designs').put({id:meta.id,v:version,sel})
   if(verify){
    const copy=await s('designs').get(meta.id)
    if(!copy||differingNails(copy.sel,sel).length)throw Error('読み戻した作品が一致しません。追加を取り消しました。')
   }
  }
 }
 return {
  lasting:async()=>!!await open(),
  blocked:()=>blocked,
  // Only switch out of temporary mode after every unsaved design made it.
  retry:()=>queue(async()=>{
   if(await open())return true
   const db=await connect()
   if(!db)return false
   try{
    await operate(db,LISTS,'readwrite',async s=>{
     const bin=memory.designs.get('recent:')
     if(bin){
      const prior=await s('designs').get('recent:')
      for(const {meta:{id}} of bin.items){
       await unique(s,id)
       for(const key of [id,'legacy:'+id,priorKey(id),priorKey(id,true),priorKey(id,'reset')]){
        if(memory.designs.has(key))await s('designs').put(memory.designs.get(key))
       }
      }
      await s('designs').put({...bin,items:[...bin.items,...prior?.items||[]]})
     }
     for(const w of memory.works.values()){
      await unique(s,w.id)
      await s('works').put(w)
      await s('designs').put(memory.designs.get(w.id))
      const original=memory.designs.get('legacy:'+w.id)
      if(original)await s('designs').put(original)
      for(const manual of [false,true,'reset']){
       const checkpoint=memory.designs.get(priorKey(w.id,manual))
       if(checkpoint)await s('designs').put(checkpoint)
      }
     }
    })
   }catch(error){db.close();throw error}
   base=Promise.resolve(db)
   memory.works.clear();memory.designs.clear()
   return true
  }),
  list:async()=>(await use(['works'],'readonly',s=>s('works').all()))
   .map(m=>m.thumb instanceof Uint8Array?{...m,thumb:picture(m.thumb,'image/jpeg')}:m).sort((a,b)=>b.updated-a.updated),
  readWork:id=>use(LISTS,'readonly',s=>Promise.all([s('designs').get(id),s('works').get(id)])),
  hasLegacy:id=>use(['designs'],'readonly',s=>s('designs').has('legacy:'+id)),
  read:id=>use(['designs'],'readonly',s=>s('designs').get(id)),
  write:async(meta,sel)=>{
   const row=await serialMeta(meta)
   return use(LISTS,'readwrite',async s=>{
    // This compatibility writer must never replace a migrated row or original.
    if(internal(row.id)||(await s('designs').get(row.id))?.v>1)throw stale()
    await s('works').put(row)
    await s('designs').put({id:row.id,v:1,sel})
   })
  },
  // Keep the manual checkpoint independent of the last automatic one and the v1 copy.
  hasBefore:(id,manual=false)=>use(['designs'],'readonly',s=>s('designs').has(priorKey(id,manual))),
  before:(id,manual=false)=>use(['designs'],'readonly',s=>s('designs').get(priorKey(id,manual))),
  // Never let an automatic reset overwrite a user's manual checkpoint.
  rememberReset:expected=>use(LISTS,'readwrite',async s=>{
   const id=expected.id,meta=await s('works').get(id),design=await s('designs').get(id)
   if(!matches(meta,expected)||design?.v!==2||internal(id))throw stale()
   const backup=priorRow(id,meta,design.sel,'reset')
   await s('designs').put(backup)
   const check=await s('designs').get(backup.id)
   if(!check?.sel||check.at!==backup.at||differingNails(check.sel,design.sel).length)
    throw Error('初期化前の控えを確認できませんでした。')
  }),
  rememberAuto:expected=>use(LISTS,'readwrite',async s=>{
   const id=expected.id,meta=await s('works').get(id),design=await s('designs').get(id)
   if(!matches(meta,expected)||design?.v!==2||internal(id))throw stale()
   const backup=priorRow(id,meta,design.sel)
   await s('designs').put(backup)
   const check=await s('designs').get(backup.id)
   if(!check?.sel||check.at!==backup.at||differingNails(check.sel,design.sel).length)
    throw Error('変更前の控えを確認できませんでした。')
  }),
  remember:expected=>use(LISTS,'readwrite',async s=>{
   const id=expected.id,meta=await s('works').get(id),design=await s('designs').get(id)
   if(!matches(meta,expected)||!design||design.v>2||internal(id))throw stale()
   await s('designs').put(priorRow(id,meta,design.sel,true))
  }),
  commit:async(meta,sel,expected,before,policy)=>{
   const next=await serialMeta({...meta})
   return use(LISTS,'readwrite',async s=>{
    const old=await s('works').get(next.id)
    const same=expected?matches(old,expected):!old
    // A metadata revision can also come from a favorite or a duplicate.
    // Only a successful design write certifies that migration has run.
    const prior=(!same||old?.format!==2)?await s('designs').get(next.id):null
    if(internal(next.id)||prior?.v>2)throw stale()
    const forked=policy==='fork'||!same||!old&&!!prior
    // Never hold an IndexedDB transaction open while the user decides.
    if(forked&&policy==='ask')return {conflict:true}
    let diff=[]
    if(forked){
     next.parentId=next.id;next.origin='variant';next.id=token();await unique(s,next.id)
     next.created=Date.now();next.name=variantName(next.name,next.id)
     delete next.thumb;delete next.pictured
     diff=differingNails(prior?.sel,sel)
    }else if(prior?.v===1&&old){
     // Keep the original until explicitly removed, even if migration fails.
     const id='legacy:'+old.id
     if(!await s('designs').get(id))await s('designs').put({...prior,id})
    }
    // Save the previous and next design in one transaction, even on a fork.
    if(before)await s('designs').put(priorRow(next.id,before.meta,before.sel))
    next.format=2;next.rev=token()
    next.updated=Math.max(Date.now(),(old?.updated||0)+1)
    await s('works').put(next)
    await s('designs').put({id:next.id,v:2,sel})
    if(!forked&&prior?.v===1){
     const restored=await s('designs').get(next.id)
     if(!restored||differingNails(restored.sel,sel).length)throw Error('旧作品を確認できませんでした。')
    }
    return {meta:next,forked,diff}
   })
  },
  importMany:(rows,verify=false)=>use(LISTS,'readwrite',s=>putNew(s,rows,verify)),
  // A note is part of the work, unlike a thumbnail. Invalidate older editors
  // without replacing their design data or reading it back into the list.
  saveMemo:(expected,sheetMemo)=>use(['works'],'readwrite',async s=>{
   const current=await s('works').get(expected.id)
   if(!matches(current,expected)||internal(expected.id)||current.format>2)throw stale()
   const rev=token()
   await s('works').put({...current,sheetMemo,rev})
   return rev
  }),
  // A late thumbnail or view state must never revive a stale design.
  patch:async(id,change,time,expected,pictureSide)=>{
   const fields=await serialMeta(change)
   return use(['works'],'readwrite',async s=>{
    const old=await s('works').get(id)
    if(expected&&!matches(old,expected))throw stale()
    if(!old||time!=null&&old.updated!==time)return false
    // Switching hands alone does not advance the design's timestamp.
    if(pictureSide&&(old.side||'R')!==pictureSide)return false
    if('name' in fields&&old.rev||'favorite' in fields)fields.rev=token()
    await s('works').put({...old,...fields})
    return true
   })
  },
  copy:(id,next,expected)=>use(LISTS,'readwrite',async s=>{
   const meta=await s('works').get(id),design=await s('designs').get(id)
   if(!meta||!design)throw Error('元の作品がありません')
   if(expected&&!matches(meta,expected))throw stale()
   await unique(s,next.id)
   await s('works').put({...meta,...next,parentId:id,rev:token()})
   await s('designs').put({...design,id:next.id})
  }),
  // Only move the small metadata row. Heavy paint layers and checkpoints stay
  // in place until expiry. Removing the list entry and recording its deadline
  // either both commit or both roll back, even under quota pressure.
  trash:expected=>use(LISTS,'readwrite',async s=>{
   const id=expected.id,meta=await s('works').get(id)
   if(internal(id)||!matches(meta,expected)||!await s('designs').has(id))throw stale()
   const bin=await s('designs').get('recent:')||{id:'recent:',items:[]}
   const item={meta:{...meta,thumb:null,pictured:0},expires:Date.now()+60000}
   await s('designs').put({...bin,items:[item,...bin.items]})
   await s('works').drop(id)
   return item
  }),
  recent:()=>use(LISTS,'readwrite',async s=>{
   const bin=await s('designs').get('recent:')
   if(!bin)return []
   const now=Date.now(),items=bin.items.filter(w=>w.expires>now)
   if(items.length!==bin.items.length){
    for(const {meta:{id},expires} of bin.items){
     if(expires>now||await s('works').has(id))continue
     for(const key of [id,'legacy:'+id,priorKey(id),priorKey(id,true),priorKey(id,'reset')])await s('designs').drop(key)
    }
    if(items.length)await s('designs').put({...bin,items})
    else await s('designs').drop(bin.id)
   }
   return items
  }),
  restoreTrash:item=>use(LISTS,'readwrite',async s=>{
   const bin=await s('designs').get('recent:'),id=item.meta.id
   const entry=bin?.items.find(w=>w.meta.id===id&&w.expires===item.expires)
   if(!entry||entry.expires<=Date.now())throw Error('復元期限が過ぎたか、別の画面で復元されました。')
   if(await s('works').has(id)||!await s('designs').has(id))throw stale()
   const restored={...entry.meta,rev:token()}
   await s('works').put(restored)
   const items=bin.items.filter(w=>w!==entry)
   if(items.length)await s('designs').put({...bin,items})
   else await s('designs').drop(bin.id)
   return restored
  }),
  remove:(id,expected)=>use(LISTS,'readwrite',async s=>{
   const meta=await s('works').get(id)
   if(expected&&!matches(meta,expected))throw stale()
   const row=await s('designs').get(id)
   const legacy=await s('designs').get('legacy:'+id)
   const before=await s('designs').get(priorKey(id))
   const marked=await s('designs').get(priorKey(id,true))
   const reset=await s('designs').get(priorKey(id,'reset'))
   await s('designs').drop(priorKey(id,'reset'))
   await s('works').drop(id);await s('designs').drop(id);await s('designs').drop('legacy:'+id)
   await s('designs').drop(priorKey(id))
   await s('designs').drop(priorKey(id,true))
   if(row&&meta)return {meta,sel:row.sel,version:row.v,legacy,before,marked,reset}
  })
 }
}
export function nextName(list){
 const used=list.map(w=>+/^作品 (\d+)$/.exec(w.name)?.[1]||0)
 return '作品 '+(Math.max(0,...used)+1)
}
