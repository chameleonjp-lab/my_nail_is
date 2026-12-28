// A committed stroke owns only the rectangle it touched on the original
// 256 x 448 contact grid. The displayed texture and undo snapshots share
// immutable records. Existing flattened paintings remain the bottom layer.
import {optical} from './optics.js'
import {cutout} from './band.mjs'
const W=256,H=448,N=W*H
const paper=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const bounds=(n,a,b)=>Math.max(a,Math.min(b,n))
let serial=0
const key=()=>Date.now().toString(36)+'-'+(++serial).toString(36)
function boxOf(alpha){
 let l=W,r=-1,t=H,b=-1
 for(let i=0;i<N;i++)if(alpha[i]){
  const x=i%W,y=i>>8
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 return r<0?null:{x:l,y:t,w:r-l+1,h:b-t+1}
}
function cut(a,box,channels=1){
 const {x,y,w,h}=box,out=new a.constructor(w*h*channels)
 for(let i=0;i<h;i++){
  const p=(x+(y+i)*W)*channels
  out.set(a.subarray(p,p+channels*w),i*channels*w)
 }
 return out
}
export function strokeItem({name,color,pixels,mask,gel,behind=false,erase=false,glitter=false,opacity=1}){
 const alpha=mask||pixels.filter((_,i)=>i%4===3)
 const box=boxOf(alpha)
 if(!box||!opacity)return null
 const item={id:key(),...box,name,color,opacity,behind,erase,glitter,alpha:cut(alpha,box)}
 if(gel)item.depth=cut(Uint16Array.from(gel,x=>Math.min(2400,Math.max(0,Math.round(x)))),box)
 if(glitter)item.rgb=cut(pixels,box,4)
 return item
}
export function attachStroke(next,old,item){
 const stack=old?.strokes||{base:old||null,items:[]}
 next.strokes={...stack,items:[...stack.items,item]}
 return next
}
// A single mirror flag transforms the original contact marks and relief
// together. Mirroring twice restores the original geometry, even after reload.
export function mirrorStrokes(strokes,flipCanvas){
 if(!strokes)return
 return {...strokes,base:strokes.base?flipCanvas(strokes.base):null,
  items:strokes.items.map(p=>({...p,dx:-(p.dx||0),mirror:!p.mirror,angle:-(p.angle||0),
   ...(p.stamp?{stamp:flipCanvas(p.stamp),mirror:false}:{}),...(p.effect?{effect:mirrorEffect(p.effect,flipCanvas)}:{})}))}
}
function expandWidth(p){
 const radius=bounds(Math.round(Math.abs(p.grow||0)),0,4)
 if(!radius)return p
 const w=p.w+2*radius,h=p.h+2*radius,alpha=new Uint8Array(w*h)
 const depth=p.depth&&new Uint16Array(w*h),wide=p.grow>0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let best=wide?0:256,source=0
  for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
   if(u*u+v*v>radius*radius)continue
   const a=x+u-radius,b=y+v-radius,j=a+p.w*b
   const val=a<0||a>=p.w||b<0||b>=p.h?0:p.alpha[j]
   if(wide?val>best:val<best){best=val;source=j}
  }
  alpha[x+y*w]=best
  if(best&&depth)depth[x+y*w]=p.depth[source]
 }
 return {...p,x:p.x-radius,y:p.y-radius,w,h,alpha,depth}
}
// Render a single mark onto the contact grid, preserving a per-cell depth.
// Integer translations and an unchanged brush keep all original samples.
export function raster(mark){
 const p=expandWidth(mark),alpha=new Uint8Array(N),depth=p.depth&&new Uint16Array(N)
 const multi=p.rgb&&!p.recolored,rgb=multi&&new Uint8ClampedArray(4*N)
 const scale=bounds(p.scale??1,.3,3),angle=(p.angle||0)*Math.PI/180
 const c=Math.cos(angle)/scale,s=Math.sin(angle)/scale,m=p.mirror?-1:1
 const cx=p.x+(p.w-1)/2,cy=p.y+(p.h-1)/2,ux=(p.mirror?W-1-cx:cx)+(p.dx||0),uy=cy+(p.dy||0)
 const range=Math.ceil(Math.hypot(p.w,p.h)*scale/2)+1
 for(let y=Math.max(0,Math.floor(uy-range));y<H&&y<=uy+range;y++){
  for(let x=Math.max(0,Math.floor(ux-range));x<W&&x<=ux+range;x++){
   const u=Math.round((p.w-1)/2+m*((x-ux)*c+(y-uy)*s)),v=Math.round((p.h-1)/2-(x-ux)*s+(y-uy)*c)
   if(u<0||u>=p.w||v<0||v>=p.h)continue
   const j=u+p.w*v,k=x+W*y
   alpha[k]=p.alpha[j]
   if(depth)depth[k]=p.depth[j]
   if(rgb)rgb.set(p.rgb.subarray(j*4,j*4+4),k*4)
  }
 }
 return {alpha,depth,rgb}
}
function inkLayer(tmp,p,r){
 const c=tmp.getContext('2d'),im=c.createImageData(W,H),data=im.data,n=parseInt(p.color.slice(1),16)
 if(r.rgb)data.set(r.rgb)
 else for(let k=0;k<N;k++)if(r.alpha[k]){
  data[k*4]=n>>>16;data[k*4+1]=n>>>8&255;data[k*4+2]=n&255;data[k*4+3]=r.alpha[k]
 }
 c.putImageData(im,0,0)
}
function plusHeight(a,addition,amount,eraser){
 if(!addition&&!eraser||eraser&&!a.heightMap)return
 const h=a.heightMap??=new Uint16Array(N)
 for(let i=0;i<N;i++)h[i]=eraser?Math.round(h[i]*(1-eraser[i]*amount/255)):Math.min(2400,h[i]+Math.round(addition[i]*amount))
}
function copyProps(to,old){
 for(const k of ['optics','progress','reserve','transfer','adhesive','wet','mask8'])if(old?.[k]!=null)to[k]=old[k]
}
function fork(old){
 const a=paper(512,896);a.getContext('2d').drawImage(old,0,0);copyProps(a,old)
 if(old.heightMap)a.heightMap=old.heightMap
 if(old.strokes)a.strokes=old.strokes
 return a
}
function topOptics(bottom,top){
 if(!bottom||!top)return top||bottom
 const ink=bottom.ink.slice(),field=bottom.field.slice()
 let wet=0
 for(let k=0;k<ink.length;k+=4){
  if(top.ink[k+3]){
   ink.set(top.ink.subarray(k,k+4),k);field.set(top.field.subarray(k,k+4),k)
  }
  wet+=Number(ink[k+3]===129)
 }
 return {...bottom,...top,ink,field,wet,powders:[...(bottom.powders||[]),...(top.powders||[])]}
}
export function overlaySample(old,a){
 // Keep a sample on an otherwise blank nail independently removable.
 if(!old)return attachStroke(fork(a),null,{id:key(),name:'見本',stamp:a,opacity:1})
 const out=fork(old)
 out.getContext('2d').drawImage(a,0,0)
 if(out.heightMap)out.heightMap=out.heightMap.slice()
 plusHeight(out,a.heightMap,1)
 out.optics=topOptics(old.optics,a.optics)
 out.progress=a.progress
 delete out.wet;delete out.reserve
 return attachStroke(out,old,{id:key(),name:'見本',stamp:a,opacity:1})
}
// Finish edits must not restore the old shadow of a moved or hidden line.
// Count actual powder coats, skipping generated occlusion masks.
function rememberFinish(entry,old,next){
 if(!old||old.ink!==next.ink||old.field!==next.field)return
 if(old.powders===next.powders&&old.band!==next.band){
  entry.finishEdit='band'
  return
 }
 const a=old.powders?.filter(q=>q.tool)||[],b=next.powders?.filter(q=>q.tool)||[]
 if(a.length+1===b.length&&a.every((q,i)=>q===b[i])){
  entry.finishEdit='add';return
 }
 const i=a.findIndex((q,i)=>q!==b[i])
 if(i<0)return
 if(a.length===b.length&&a.every((q,j)=>j===i||q===b[j]))entry.finishEdit='retint'
 else if(a.length===b.length+1&&b.every((q,j)=>q===a[j+(j>=i?1:0)]))entry.finishEdit='remove'
 if(entry.finishEdit)entry.pigment=i
}
function replayEffect(old,p){
 const {effect,finishEdit,pigment}=p
 if(!finishEdit)return effect
 if(!old)return finishEdit==='add'?effect:old
 if(finishEdit==='band'){
  const copy={...old}
  if(effect.band)copy.band=effect.band
  else delete copy.band
  return copy
 }
 const powders=(old.powders||[]).slice()
 if(finishEdit==='add')powders.push(effect.powders.at(-1))
 else{
  let index=-1
  const target=powders.findIndex(q=>q.tool&&++index===pigment)
  if(target<0)return old
  if(finishEdit==='remove')powders.splice(target,1)
  else powders[target]=effect.powders.filter(q=>q.tool)[pigment]
 }
 return {...old,powders:powders.some(q=>q.tool)?powders:[]}
}
export function rebuild(layer,items){
 const stack=layer.strokes,base=stack.base
 if(!items.length)return base||null
 const a=paper(512,896),c=a.getContext('2d'),tmp=paper()
 if(base){
  c.drawImage(base,0,0)
  if(base.heightMap)a.heightMap=base.heightMap.slice()
  if(base.optics)a.optics=base.optics
 }
 for(const p of items){
  if(p.hidden)continue
  if(p.patch||p.effect){
   if(p.patch)applyPatch(a,p)
   if(p.effect)a.optics=replayEffect(a.optics,p)
   continue
  }
  if(p.stamp){
   c.drawImage(p.stamp,0,0)
   plusHeight(a,p.stamp.heightMap,1)
   a.optics=topOptics(a.optics,p.stamp.optics)
   continue
  }
  const r=raster(p)
  inkLayer(tmp,p,r)
  c.save()
  c.globalAlpha=p.opacity
  c.globalCompositeOperation=p.erase?'destination-out':p.behind?'destination-over':'source-over'
  c.drawImage(tmp,0,0,512,896)
  c.restore()
  plusHeight(a,r.depth,p.opacity,p.erase?r.alpha:null)
  if(a.optics&&!p.behind){
   const mask=r.depth?r.depth.map(v=>v?255:0):r.alpha
   a.optics=optical(a.optics,'paint',{mask,kind:p.glitter?'glitter':'clear',color:p.color})
  }
 }
 tmp.width=0
 a.strokes={...stack,items}
 for(const k of ['progress','transfer','adhesive','reserve'])if(layer[k]!=null)a[k]=layer[k]
 return a
}
export function recolorStrokes(canvas,from,to){
 if(!canvas?.strokes||to===from)return canvas
 let changed=false
 const items=canvas.strokes.items.map(p=>{
  if(p.color?.toLowerCase()!==from.toLowerCase()||p.erase||p.locked||p.hidden)return p
  changed=true;return {...p,color:to,recolored:true}
 })
 return changed?rebuild(canvas,items):canvas
}
export function recolorPowder(canvas,from,to){
 if(!canvas?.optics?.powders||to===from)return canvas
 const eq=c=>c?.toLowerCase()===from.toLowerCase()
 if(!canvas.optics.powders.some(p=>eq(p.color)||eq(p.color2)))return canvas
 const recolor=o=>o?.powders?{...o,powders:o.powders.map(p=>{
  if(!eq(p.color)&&!eq(p.color2))return p
  return {...p,color:eq(p.color)?to:p.color,color2:eq(p.color2)?to:p.color2}
 })}:o
 const out=fork(canvas)
 out.optics=recolor(canvas.optics)
 if(out.strokes){
  const {base,items}=out.strokes
  out.strokes={...out.strokes,base:recolorPowder(base,from,to),items:items.map(p=>p.stamp?{...p,stamp:recolorPowder(p.stamp,from,to)}:p.effect?{...p,effect:recolor(p.effect)}:p)}
 }
 return out
}

function mirrorEffect(effect,flipCanvas){
 const tmp=paper(512,896);tmp.optics=effect
 const out=flipCanvas(tmp),result=out.optics
 tmp.width=0;out.width=0
 return result
}
// Store pixel differences from media edits without retaining their full
// before/after canvases. This lets earlier hand-drawn strokes remain editable.
export function captureChange(old,next,name='素材'){
 if(!next||old===next||next.strokes)return next
 const src=old?.getContext('2d').getImageData(0,0,512,896).data
 const dst=next.getContext('2d').getImageData(0,0,512,896).data
 const alpha=new Uint8Array(N)
 for(let i=0;i<N;i++){
  const start=(i>>8)*4096+(i%W)*8
  let hit=0
  for(const d of [0,2048])for(let j=start+d;j<start+d+8;j++)if((src?.[j]||0)!==dst[j]){hit=1;break}
  alpha[i]=hit?255:0
 }
 const box=boxOf(alpha),entry={name,id:key()}
 if(next.optics!==old?.optics&&next.optics){
  entry.effect=next.optics
  rememberFinish(entry,old?.optics,next.optics)
 }
 if(box){
  Object.assign(entry,box)
  const {x,y,w,h}=box
  entry.patch=next.getContext('2d').getImageData(x*2,y*2,w*2,h*2).data
  entry.alpha=cut(alpha,box)
  if(next.heightMap)entry.height=cut(next.heightMap,box)
 }
 if(box||entry.effect)return attachStroke(next,old,entry)
 if(old?.strokes)next.strokes=old.strokes
 return next
}
function applyPatch(a,p){
 const {x,y,w,h,patch,alpha,mirror}=p,c=a.getContext('2d')
 const left=mirror?W-x-w:x
 const im=c.getImageData(left*2,y*2,w*2,h*2)
 if(p.height)a.heightMap??=new Uint16Array(N)
 for(let k=0;k<w*h;k++)if(alpha[k]){
  const u=k%w,v=Math.floor(k/w),j=mirror?w-1-u:u
  if(p.height)a.heightMap[left+j+(y+v)*W]=p.height[k]
  for(let b=0;b<2;b++)for(let d=0;d<2;d++){
   const line=(v*2+b)*w*2,source=4*(line+2*u+d),target=4*(line+2*j+(mirror?1-d:d))
   im.data.set(patch.subarray(source,source+4),target)
  }
 }
 c.putImageData(im,left*2,y*2)
}
// surfaceCut contains only paint occlusion in nail coordinates. A sticker's
// actual cutout and shape remain independent when it is moved or revealed.
export function revealSeals(seals){
 return seals?.map(s=>{
  const {covers,surfaceCut,...shape}=s
  return shape
 })
}
export function coveredSeals(seals,layer,band,append){
 if(!seals?.length)return seals
 const items=layer?.strokes?.items
 if(!items)return revealSeals(seals)
 const alive=new Set(items.map(p=>p.id)),cached=new Map(),tmp=paper()
 const out=seals.map(s=>{
  const covers=(s.covers||[]).filter(id=>alive.has(id))
  if(append&&!append.behind&&!covers.includes(append.id))covers.push(append.id)
  const k=covers.join('|')
  if(!cached.has(k)){
   const mask=paper(),c=mask.getContext('2d')
   for(const p of items){
    if(!covers.includes(p.id)||p.hidden||p.behind)continue
    c.globalAlpha=p.opacity??1
    c.globalCompositeOperation=p.erase?'destination-out':'source-over'
    if(p.stamp)c.drawImage(p.stamp,0,0,W,H)
    else if(p.alpha){
     const r=raster(p)
     inkLayer(tmp,{color:'#ffffff'},r)
     c.drawImage(tmp,0,0)
    }
   }
   const visible=cutout(mask,band)
   if(visible!==mask)mask.width=0
   cached.set(k,visible)
  }
  return {...s,covers,surfaceCut:cached.get(k)}
 })
 tmp.width=0
 return out
}
