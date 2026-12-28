// Works stay in this browser. The list and the drawings are kept apart so that
// opening the list never has to read every painted layer.
const NAME='nail-studio',LISTS=['works','designs']
const isPlain=v=>Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null
const packed=new WeakMap()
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
    const pixels=await schedule(async()=>bytes(await image(v)))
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
export function unpack(value,canvas){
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
export function library(idb=globalThis.indexedDB){
 let base
 // Private windows may refuse storage. The studio still works until it is closed.
 const memory={works:new Map(),designs:new Map()}
 const open=()=>base??=new Promise(ok=>{
  let r
  try{r=idb.open(NAME,1)}catch{ok(null);return}
  r.onupgradeneeded=()=>LISTS.forEach(n=>r.result.createObjectStore(n,{keyPath:'id'}))
  r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>ok(null)
 })
 async function use(names,mode,run){
  const db=await open()
  if(!db)return run(name=>({
   get:id=>memory[name].get(id),all:()=>[...memory[name].values()],
   put:v=>{memory[name].set(v.id,v)},drop:id=>{memory[name].delete(id)}}))
  const t=db.transaction(names,mode)
  const done=new Promise((ok,no)=>{t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error||Error('保存が中断されました'))})
  done.catch(()=>{})
  const out=await run(name=>{
   const s=t.objectStore(name)
   return {get:id=>wait(s.get(id)),all:()=>wait(s.getAll()),put:v=>wait(s.put(v)),drop:id=>wait(s.delete(id))}
  })
  await done
  return out
 }
 return {
  lasting:async()=>!!await open(),
  list:async()=>(await use(['works'],'readonly',s=>s('works').all()))
   .map(m=>m.thumb instanceof Uint8Array?{...m,thumb:picture(m.thumb,'image/jpeg')}:m).sort((a,b)=>b.updated-a.updated),
  // One consistent read, without making a Blob for every thumbnail on
  // every return to the editor. Keep the stored bytes for the next write.
  readWork:id=>use(LISTS,'readonly',s=>Promise.all([s('designs').get(id),s('works').get(id)])),
  read:id=>use(['designs'],'readonly',s=>s('designs').get(id)),
  write:async(meta,sel)=>{
   const row=await serialMeta(meta)
   return use(LISTS,'readwrite',async s=>{await s('works').put(row);await s('designs').put({id:row.id,v:1,sel})})
  },
  // With a time, the change is dropped when the work has been saved again since.
  patch:async(id,change,time)=>{
   const fields=await serialMeta(change)
   return use(['works'],'readwrite',async s=>{
    const old=await s('works').get(id)
    if(old&&(!time||old.updated===time))await s('works').put({...old,...fields})
   })
  },
  copy:(id,next)=>use(LISTS,'readwrite',async s=>{
   const meta=await s('works').get(id),design=await s('designs').get(id)
   if(!meta||!design)throw Error('元の作品がありません')
   await s('works').put({...meta,...next});await s('designs').put({...design,id:next.id})
  }),
  remove:id=>use(LISTS,'readwrite',async s=>{await s('works').drop(id);await s('designs').drop(id)})
 }
}
export function nextName(list){
 const used=list.map(w=>+/^作品 (\d+)$/.exec(w.name)?.[1]||0)
 return '作品 '+(Math.max(0,...used)+1)
}
