// Only explicit paint values are editable. Never infer pigment from shaded pixels,
// touch a linked mount or mutate an object still used by history or another nail.
const valid=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)
export function swatchesOf(rows){
 const result=new Map()
 if(Array.isArray(rows))for(const item of rows){
  if(!valid(item?.color)||result.size>=96)continue
  const color=item.color.toLowerCase()
  result.set(color,{color,name:typeof item.name==='string'?item.name.trim().slice(0,16):''})
 }
 return [...result.values()]
}
export function rememberColour(rows,color,name){
 const items=swatchesOf(rows)
 if(!valid(color))return items
 color=color.toLowerCase()
 const found=items.find(item=>item.color===color)
 if(!found&&items.length===96)return null
 const entry={color,name:name?.trim()?.slice(0,16)||found?.name||''}
 return [entry,...items.filter(item=>item!==found)]
}
// Use the displayed crop for coordinates only. Even a one-pixel swatch
// must come from the decoded original, never its reduced preview.
export function sampleArea(box,u,v,radius){
 const x=Math.min(box.w-1,Math.max(0,Math.floor(u*box.w)))
 const y=Math.min(box.h-1,Math.max(0,Math.floor(v*box.h)))
 const l=Math.max(0,x-radius),t=Math.max(0,y-radius)
 return {x:box.x+l,y:box.y+t,w:Math.min(box.w,x+radius+1)-l,h:Math.min(box.h,y+radius+1)-t,cx:x-l,cy:y-t}
}
function travel(v,fn,key=''){
 if(valid(v))return fn(v)
 if(!v||typeof v!=='object'||ArrayBuffer.isView(v)||typeof v.getContext==='function')return v
 let out=v
 for(const k of Object.keys(v)){
  if(['cut','map','layer','progress','edit','lastService','mark','raw','mask','image'].includes(k))continue
  if(key==='band'&&(k==='dotColor'&&!v.dots||k==='lineColor'&&!v.lineWidth||k==='color'&&v.fill!=='color'))continue
  if(key==='weave'&&k==='accent'&&(!v.threads||!v.shine))continue
  if(key==='coat'&&k==='color'&&![3,6].includes(v.kind))continue
  if(key==='cells'&&v.mode!=='alternate'&&v.mode!=='custom')continue
  if(key==='cells'&&v.mode==='custom'&&(k==='a'||k==='b')&&!Object.values(v.marks||{}).includes(k))continue
  if(['text','label','name'].includes(k))continue
  const next=travel(v[k],fn,k)
  if(next===v[k])continue
  if(out===v)out=Array.isArray(v)?v.slice():{...v}
  out[k]=next
 }
 return out
}
const fields={second:'模様',band:'先端',gradient:'ぼかし',weave:'織り柄',curves:'線と柄',materials:'素材',parts:'パーツ',seals:'シール',coat:'仕上げ'}
const extra={strokes:'筆',powders:'ラメ・箔'}
export function colourGroups(design,colors,names){
 const list=[]
 for(const hand of ['R','L'])design[hand].forEach((nail,index)=>{
  const face=(side,title,look)=>{
   if(!look)return
   const finger=(hand==='R'?'右':'左')+names[index]+'・'+title
   const add=(kind,caption,array,readOnly=false)=>{
    const set=new Set()
    for(const c of array)if(valid(c))set.add(c.toLowerCase())
    if(set.size)list.push({hand,index,side,kind,readOnly,label:finger+'の'+caption,colors:[...set],key:[hand,index,side,kind].join(':')})
   }
   if(look.col!=null&&look.sheer!==3)add('col','ベース',[colors[look.col]])
   for(const [key,label] of Object.entries(fields)){
    if(key==='second'&&!look.art)continue
    const found=[]
    travel(look[key],v=>{found.push(v);return v},key)
    add(key,label,found)
   }
   const marks=(look.layer?.strokes?.items||[]).filter(p=>!p.erase&&!p.hidden)
   add('strokes',extra.strokes,marks.filter(p=>!p.locked).map(p=>p.color))
   add('locked','固定した線',marks.filter(p=>p.locked).map(p=>p.color),true)
   add('powders',extra.powders,(look.layer?.optics?.powders||[]).flatMap(x=>[x.color,x.color2]))
  }
  // Include both kinds of base, but label a stored, unworn design explicitly.
  face('',nail.cap?'表':'付け爪（控え）',nail)
  face('natural',nail.cap?'自爪（控え）':'自爪',nail.natural)
  face('back',nail.cap?'裏':'裏（控え）',nail.back)
 })
 return list
}
export function replaceColours(design,groups,from,to,addColour,edits={}){
 if(!valid(from)||!valid(to)||from.toLowerCase()===to.toLowerCase())return design
 const replace=v=>v.toLowerCase()===from.toLowerCase()?to:v
 let result=design
 for(const {hand,index,side,kind,colors,readOnly} of groups){
  if(readOnly)continue
  if(!colors.includes(from.toLowerCase()))continue
  const nail=result[hand][index],face=side?nail[side]:nail
  const key=extra[kind]?'layer':kind
  const changed=kind==='col'?addColour(to):extra[kind]?edits[kind](face.layer,from,to):travel(face[kind],replace,kind)
  if(changed===face[key])continue
  if(result===design)result={L:design.L.slice(),R:design.R.slice()}
  const next={...face,[key]:changed}
  result[hand][index]=side?{...nail,[side]:next}:next
 }
 return result
}
export function cropWindow(width,height,scale,centerX,centerY){
 const k=Math.min(32,Math.max(1,scale))
 const w=Math.max(1,Math.round(width/k)),h=Math.max(1,Math.round(height/k))
 const x=Math.min(width-w,Math.max(0,Math.round(centerX*width-w/2)))
 const y=Math.min(height-h,Math.max(0,Math.round(centerY*height-h/2)))
 return {x,y,w,h}
}
export function photoProblem(type,size){
 if(size>24000000)return '写真は24 MB以下にしてください。'
 if(!/^image\/(png|jpeg|webp|avif|heic|heif|gif)$/i.test(type))return 'この形式に対応していません。JPEGやPNGの写真を選んでください。'
 return ''
}
