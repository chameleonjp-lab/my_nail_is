import {valid as validStudio} from './studio/recipes.mjs'
import {validStrands} from './thread-tools.mjs'
import {maxPartSize,validForm} from './shape-data.mjs'
import {validMaterials} from './material-layers.mjs'
import {validCurves} from './curves.mjs'
// .nailstudio: UTF-8 manifest with deduplicated binary blocks. No source
// photograph, URLs, generated thumbnails or browser keys are ever exported.
const maxFile=192*1024*1024,maxHeader=8*1024*1024,maxDecoded=256*1024*1024
const arrays={Uint8Array,Uint8ClampedArray,Uint16Array,Float32Array}
const reject=msg=>{throw Error(msg||'作品ファイルが壊れているか、未対応の形式です。')}
const safe=k=>!['__proto__','prototype','constructor'].includes(k)
const isHex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)
const clean=s=>String(s||'').replace(/[\u0000-\u001f\u202a-\u202e]/g,'')
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 let c=i
 for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xedb88320:c>>>1
 return c
})
function checksum(v){
 let c=0xffffffff
 for(let i=0;i<v.length;i++)c=crcTable[(c^v[i])&255]^(c>>>8)
 return (c^-1)>>>0
}
export function archiveMeta(m){
 const swatches=(Array.isArray(m.swatches)?m.swatches:[]).slice(0,96).filter(x=>isHex(x?.color)).map(x=>({name:clean(x.name).slice(0,60),color:x.color}))
 return {name:clean(m.name||'作品').slice(0,30),side:m.side==='L'?'L':'R',cursor:cursorInfo(m.cursor,m.side),swatches,
  sheetMemo:[...clean(m.sheetMemo)].slice(0,96).join(''),favorite:!!m.favorite,
  hues:Array.isArray(m.hues)?m.hues.filter(isHex).slice(0,128):[]}
}
export async function archiveFile(rows){
 const blocks=[],sizes=[],refs=new Map()
 let total=0
 async function encode(x,depth=0){
  if(depth>70)reject()
  if(!x||typeof x!=='object')return x
  if(ArrayBuffer.isView(x)||x instanceof Blob){
   if(refs.has(x))return {$block:refs.get(x)}
   const i=blocks.length,v=x instanceof Blob?new Uint8Array(await x.arrayBuffer()):x
   const bytes=new Uint8Array(v.buffer,v.byteOffset,v.byteLength)
   if(!Object.hasOwn(arrays,v.constructor.name))reject()
   total+=bytes.length
   if(total>maxFile)reject('作品が大きすぎます。作品を分けて書き出してください。')
   refs.set(x,i);blocks.push(bytes);sizes.push([v.constructor.name,bytes.length,checksum(bytes)])
   return {$block:i}
  }
  const v=Array.isArray(x)?[]:{}
  for(const k of Object.keys(x)){if(!safe(k)||k==='$block')reject();v[k]=await encode(x[k],depth+1)}
  return v
 }
 const list=[]
 for await(const {meta,sel} of rows)list.push(await encode({meta:archiveMeta(meta),sel}))
 const header=new TextEncoder().encode(JSON.stringify({version:1,list,sizes}))
 if(!list.length||list.length>500||sizes.length>40000||header.length>maxHeader||total+header.length+12>maxFile)reject('作品を分けて書き出してください。')
 const head=new Uint8Array(12),d=new DataView(head.buffer)
 d.setUint32(0,0x4e535431);d.setUint32(4,header.length);d.setUint32(8,checksum(header))
 return new Blob([head,header,...blocks],{type:'application/octet-stream'})
}
function checkHands(sel){
 for(const h of ['R','L']){
  if(!Array.isArray(sel?.[h])||sel[h].length!==5)reject()
  for(const n of sel[h]){
   if(!Number.isInteger(n?.j)||n.j<0||n.j>=20||typeof n.cap!=='boolean'||!isHex(n.hex)||!Number.isFinite(n.E)||n.E<0||n.E>56)reject()
   for(const f of [n,n.back,n.natural,n.otherFit,n.otherFit?.back,n.otherFit?.natural].filter(Boolean)){
    if(!validStrands(f.weave?.x)||!validStrands(f.weave?.y)||!validCurves(f.curves)||!validMaterials(f.materials))reject()
    if(f.hex!=null&&!isHex(f.hex))reject()
    if(f.layer&&!f.layer.$canvas)reject()
    if(f.tipSize&&!(f.tipSize.width>=5&&f.tipSize.width<=22&&f.tipSize.length>=4&&f.tipSize.length<=56))reject()
    for(const k of ['parts','seals'])if(f[k]!=null&&(!Array.isArray(f[k])||f[k].length>2048||f[k].some(p=>!p||typeof p!=='object')))reject()
    for(const [i,p] of (f.parts||[]).entries()){
     if(!Number.isInteger(p.kind)||p.kind<0||p.kind>22||!isHex(p.color)||
        ![p.size,p.u,p.v,p.angle??0].every(Number.isFinite)||p.size<=0||p.size>maxPartSize||!validForm(p.form3d)||(p.settingLocked!=null&&typeof p.settingLocked!=='boolean')||p.u<0||p.u>1||p.v<0||p.v>1)reject()
     if(p.over!=null){
      const base=f.parts[p.over]
      if(!Number.isInteger(p.over)||p.over>=i||!base||base.over!=null||base.u!==p.u||base.v!==p.v)reject()
     }
    }
    if(f.band?.dots){
     const {rows,columns}=f.band
     if(!Number.isInteger(rows)||!Number.isInteger(columns)||rows<1||rows>5||columns<2||columns>20)reject()
    }
    if(f.atelier!=null&&!validStudio(f.atelier))reject()
    if(f.gradient?.stops&&(!Array.isArray(f.gradient.stops)||f.gradient.stops.length>6))reject()
   }
  }
 }
}
// Verify the expanded size before handing any data to the normal layer
// decoder. A small compressed block must not allocate an unbounded image.
async function checkData(root){
 let remaining=maxDecoded,nodes=0
 const shared=new WeakSet()
 const pay=n=>{remaining-=n;if(remaining<0)reject('この作品は展開後の容量が大きすぎます。')}
 async function walk(v,depth=0){
  if(depth>70||++nodes>200000||typeof v==='number'&&!Number.isFinite(v))reject()
  if(!v||typeof v!=='object')return
  if(v.$canvas||ArrayBuffer.isView(v)){
   if(shared.has(v))return
   shared.add(v)
  }
  if(ArrayBuffer.isView(v)){pay(v.byteLength);return}
  if(v.$gzip){
   if(!(v.$gzip instanceof Uint8Array)||!Object.hasOwn(arrays,v.type)||typeof DecompressionStream!=='function')reject()
   const reader=new Blob([v.$gzip]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
   let count=0
   try{
    for(;;){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;pay(value.byteLength)}
   }finally{await reader.cancel().catch(()=>{})}
   if(count%arrays[v.type].BYTES_PER_ELEMENT)reject()
  }
  if(v.$canvas){
   const {w,h,props}=v
   if(!(v.$canvas instanceof Uint8Array)||v.$canvas.length<24||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>2048||h>2048||!props||typeof props!=='object')reject()
   const png=new DataView(v.$canvas.buffer,v.$canvas.byteOffset,v.$canvas.byteLength)
   if(png.getUint32(0)!==0x89504e47||png.getUint32(4)!==0x0d0a1a0a||png.getUint32(16)!==w||png.getUint32(20)!==h)reject()
   for(const k of Object.keys(props))if(/^on/i.test(k)||typeof HTMLCanvasElement!=='undefined'&&k in HTMLCanvasElement.prototype)reject()
   pay(4*w*h)
  }
  for(const [k,item] of Object.entries(v)){
   if(!safe(k)||k.startsWith('$')&&!['$canvas','$gzip'].includes(k))reject()
   await walk(item,depth+1)
  }
 }
 await walk(root)
}
// Check names against both the library and earlier entries in this file.
export function nameImports(rows,existing){
 const used=new Set(existing.map(w=>w.name)),changed=[]
 for(const {meta} of rows){
  const base=meta.name
  let i=0
  while(used.has(meta.name)){
   const end='・読込'+(++i)
   meta.name=base.slice(0,30-end.length).replace(/[\uD800-\uDBFF]$/,'')+end
  }
  used.add(meta.name)
  if(i)changed.push(meta.name)
 }
 return changed
}
export async function readArchive(file,newId,verify,skipped){
 if(file.size>maxFile||file.size<12)reject('この作品ファイルは読み込めません。上限は192 MBです。')
 const read=async(a,b)=>new Uint8Array(await file.slice(a,b).arrayBuffer())
 const head=new DataView((await read(0,12)).buffer)
 const n=head.getUint32(4)
 if(head.getUint32(0)!==0x4e535431||n>maxHeader||12+n>file.size)reject()
 const header=await read(12,12+n)
 if(checksum(header)!==head.getUint32(8))reject()
 const {version,list,sizes}=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(header))
 if(version!==1)reject('作品ファイルの版が未対応です。第1版を選んでください。')
 if(!Array.isArray(list)||list.length<1||list.length>500||!Array.isArray(sizes)||sizes.length>40000)reject()
 let offset=12+n
 const blocks=[]
 for(const [type,size,crc] of sizes){
  if(!Object.hasOwn(arrays,type)||!Number.isSafeInteger(size)||size<0||offset+size>file.size||size%arrays[type].BYTES_PER_ELEMENT)reject()
  const bytes=await read(offset,offset+size)
  if(checksum(bytes)!==crc)reject()
  blocks.push(new arrays[type](bytes.buffer));offset+=size
 }
 if(offset!==file.size)reject()
 const images=new Map()
 function restore(x,depth=0){
  if(depth>70)reject()
  if(!x||typeof x!=='object')return x
  if(Object.hasOwn(x,'$block')){
   if(!Number.isInteger(x.$block)||!blocks[x.$block])reject()
   return blocks[x.$block]
  }
  for(const k of Object.keys(x)){if(!safe(k))reject();x[k]=restore(x[k],depth+1)}
  if(x.$canvas){
   if(images.has(x.$canvas))return images.get(x.$canvas)
   images.set(x.$canvas,x)
  }
  return x
 }
 const rows=[]
 for(const [i,entry] of list.entries()){
  try{
   images.clear()
   const {meta,sel}=restore(entry)
   if(!meta||typeof meta.name!=='string')reject()
   checkHands(sel);await checkData(sel)
   if(verify)await verify(sel)
   const now=Date.now()
   // Rebuild search terms from the nail records, including names omitted
   // from older file headers, instead of copying only hex codes.
   const info=archiveMeta(meta),hues=new Set(info.hues)
   for(const nail of [...sel.R,...sel.L])for(const face of [nail,nail.back,nail.natural]){
    if(isHex(face?.hex))hues.add(face.hex)
    if(typeof face?.label==='string'&&face.label)hues.add(clean(face.label).slice(0,60))
   }
   rows.push({meta:{...info,hues:[...hues],id:newId(),created:now,updated:now},sel})
  }catch(error){
   // Never salvage a broken manifest or a corrupt shared block.
   if(!skipped)throw error
   skipped.push(i+1)
  }
 }
 // The library sorts by newest first. Decode time must not reverse a batch.
 const importedAt=Date.now()
 rows.forEach(({meta},i)=>{meta.created=meta.updated=importedAt-i})
 if(!rows.length)reject('爪か画像の記録を確認できません。元のファイルを選び直してください。')
 return rows
}
// Drawing choices travel with each design. Never import device preferences
// such as the loupe, touch offset, shortcuts, or raw control identifiers.
function drawingInfo(v){
 if(!v||typeof v!=='object')return null
 const out={}
 for(const [k,min] of [['flow',5],['force',0],['angle',10],['fileAngle',10]]){
  if(Number.isInteger(v[k])&&v[k]>=min&&v[k]<=(min===10?90:100))out[k]=v[k]
 }
 const options={grit:['.095','.055','.022'],eta:['0.735','7.5','22.76'],steady:['0','.25','.8'],
  mirror:['','side','5','6','8'],where:['','on','under']}
 for(const [key,list] of Object.entries(options))if(list.includes(v[key]))out[key]=v[key]
 for(const key of ['tidy','taper'])if(typeof v[key]==='boolean')out[key]=v[key]
 return Object.keys(out).length?out:null
}
// Only a small validated subset of editor state is passed to the workbench.
export function cursorInfo(v={},fallback='R'){
 if(!v||typeof v!=='object')v={}
 const integer=(value,max,back=0)=>Number.isInteger(value)&&value>=0&&value<=max?value:back
 const side=v.side==='L'||v.side==='R'?v.side:fallback==='L'?'L':'R'
 const tab=integer(v.tab,6),mode=[2,3,4,5].includes(tab)?3:v.mode===1?1:0
 return {side,id:integer(v.id,4,1),all:v.all===true&&mode===0,mode,tab,under:tab!==0&&v.under===true,
  drawing:drawingInfo(v.drawing),tool:integer(v.tool,8),grip:v.grip===-1?-1:1,flipped:v.flipped===true,fullHand:v.fullHand===true,
  zoom:Number.isFinite(v.zoom)?Math.min(6,Math.max(.51,v.zoom)):1,
  ink:isHex(v.ink)?v.ink:null,widths:Array.isArray(v.widths)?v.widths.slice(0,9).map(n=>Number.isFinite(n)?Math.min(6,Math.max(.15,n)):1):[],
  group:Array.isArray(v.group)?[...new Set(v.group.filter(x=>typeof x==='string'&&/^[LR][0-4]$/.test(x)))]:null}
}
