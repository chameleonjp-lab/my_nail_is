import {reflectCurves} from './curves.mjs'
import {mirrorMaterials} from './material-layers.mjs'
// Reflect an editable nail in its local U axis. All distances along the
// nail, dimensions, mount indices, pigment seeds and brush samples survive.
// Selection and fitting belong to the caller, never to the source nail.
const neg=x=>x===0?0:-x
function invert(o,key){
 if(Number.isFinite(o?.[key]))o[key]=neg(o[key])
}
function toggle(o,key){
 if(o[key])delete o[key]
 else o[key]=true
}
function swap(o,a,b){
 const hasA=Object.hasOwn(o,a),hasB=Object.hasOwn(o,b),old=o[a]
 if(hasB)o[a]=o[b];else delete o[a]
 if(hasA)o[b]=old;else delete o[b]
}
function rows(a,width,channels=1){
 if(!a)return a
 const stride=width*channels
 for(let start=0;start<a.length;start+=stride)for(let x=0;x<width/2;x++){
  const l=start+x*channels,r=start+(width-1-x)*channels
  for(let k=0;k<channels;k++){const t=a[l+k];a[l+k]=a[r+k];a[r+k]=t}
 }
 return a
}
function reflectWeave(w){
 if(!w)return
 // A line lies at (i + phase) * pitch. Reflecting the X family with
 // phase' = 1 - phase maps vertices to -i-1 and cells to -i-2.
 // The even cell shift keeps the parity of an alternating grid.
 invert(w.x,'angle');invert(w.y,'angle')
 if(w.x)w.x.offset=100-(w.x.offset??0)
 if(w.x?.strands)w.x.strands=Object.fromEntries(Object.entries(w.x.strands).map(([k,t])=>[-Number(k)-1,t]))
 if(w.y?.strands)for(const t of Object.values(w.y.strands))t.center=100-t.center
 if(w.cells?.marks)w.cells.marks=Object.fromEntries(Object.entries(w.cells.marks).map(([key,v])=>{
  const [i,j]=key.split(':')
  return [(-Number(i)-2)+':'+j,v]
 }))
}
function reflectionOfPart(part){
 if(Number.isFinite(part.u))part.u=1-part.u
 invert(part,'angle');invert(part.mountAt,'angle')
 if(part.lattice)part.lattice.x=-part.lattice.x-1
 // Edited forms mirror their complete meshes, including the relief strokes.
 if(part.form3d){toggle(part.form3d,'mirror');return}
 const kind=part.kind
 if(kind===19||kind===20){
  const r=part.relief??={},k=kind===19?2:0
  const crossing=r[k]??={}
  toggle(crossing,'flip')
  if(!Object.keys(crossing).length)delete r[k]
 }
 const r=part.relief
 if(!r)return
 if(kind===18){swap(r,1,4);swap(r,2,3);swap(r,5,9);swap(r,6,8)}
 if(kind===19||kind===21)swap(r,0,1)
 if(kind===20)swap(r,1,2)
 for(const line of r.lines||[]){
  invert(line,'x');invert(line,'turn')
  for(const p of line.points||[])p[0]=neg(p[0])
 }
 if(!Object.keys(r).length)delete part.relief
}
function flipLine(l){
 if(!l)return
 if(Number.isFinite(l.x))l.x=1-l.x
 if(l.a)l.a.x=1-l.a.x
 if(l.b)l.b.x=1-l.b.x
 if(Number.isFinite(l.l)&&Number.isFinite(l.r))[l.l,l.r]=[1-l.r,1-l.l]
 invert(l,'dx');invert(l,'sign')
}
function traceProgress(p){
 if(p?.evidence){
  rows(p.evidence.grid,64)
  p.evidence.lines?.forEach(flipLine)
 }
 if(p?.ref){
  rows(p.ref.wrap,64);rows(p.ref.vein,64)
  flipLine(p.ref.first)
  p.ref.spots?.forEach(flipLine);p.ref.quilts?.forEach(flipLine)
 }
}
export function flipDesign(source){
 // Memoize canvases, not plain objects. Shared masks or properties are
 // transformed independently, so their coordinates are never flipped twice.
 const images=new WeakMap()
 function clone(value){
  if(!value||typeof value!=='object')return value
  if(ArrayBuffer.isView(value))return value.slice()
  if(typeof value.getContext==='function')return image(value)
  if(Array.isArray(value))return value.map(clone)
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,clone(v)]))
 }
 function light(state){
  if(!state)return
  invert(state.band,'offset')
  const pigment=rows(state.ink,128,4),field=rows(state.field,128,4)
  if(pigment&&field)for(let i=0;i<pigment.length;i+=4){
   const kind=pigment[i+3]&127
   // UV-space slope for magnetic particles and refractive drops. X is
   // signed around 128. Keep unused channels (and the zero sentinel) intact.
   if((kind===1||kind===8)&&field[i])field[i]=256-field[i]
  }
  for(const p of state.powders||[]){
   if(p.cut){rows(p.cut,256);continue}
   rows(p.mask,256)
   if(p.direction==='left')p.direction='right';else if(p.direction==='right')p.direction='left'
   // Mask and direction now refer to the destination. The sampling
   // sequence must traverse them from right to left when mirrorX is set.
   toggle(p,'mirrorX')
  }
 }
 function image(a){
  const previous=images.get(a)
  if(previous)return previous
  const b=document.createElement('canvas')
  images.set(a,b);b.width=a.width;b.height=a.height
  const c=b.getContext('2d')
  c.save();c.translate(b.width,0);c.scale(-1,1);c.drawImage(a,0,0);c.restore()
  // Do not copy rendering caches, contexts, or provisional trial masks.
  for(const key of ['wet','reserve','heightMap','optics','progress','transfer','adhesive','mask8','strokes','drillFilm','drillBase']){
   if(a[key]!=null)b[key]=clone(a[key])
  }
  rows(b.heightMap,256);rows(b.mask8,256);rows(b.reserve,256);rows(b.drillFilm,256)
  if(b.wet?.rgba)rows(b.wet.rgba,256,4)
  if(b.adhesive?.x!=null)b.adhesive.x=512-b.adhesive.x
  light(b.optics);traceProgress(b.progress)
  // Cropped, local stroke samples stay byte-identical. raster() applies
  // the reflection flag at draw time, while stamp canvases already flipped.
  for(const p of b.strokes?.items||[]){
   if(!p.stamp)toggle(p,'mirror')
   invert(p,'dx');invert(p,'angle')
   light(p.effect)
  }
  return b
 }
 function face(s){
  if(!s)return
  if(s.curves)s.curves=reflectCurves(s.curves)
  if(s.materials)s.materials=mirrorMaterials(s.materials)
  if(s.art||s.atelier)toggle(s,'patternFlip')
  if(s.file)s.file.reverse()
  if(s.pinch)swap(s.pinch,'left','right')
  if(s.polishWear)rows(s.polishWear,128)
  if(s.band){
   invert(s.band,'tilt')
   s.band.curve?.reverse();s.band.stripe?.reverse()
  }
  if(s.gradient){
   invert(s.gradient,'angle')
   const flow=s.gradient.flow
   if(flow){
    if(Number.isFinite(flow.x))flow.x=100-flow.x
    invert(flow,'twist')
   }
  }
  reflectWeave(s.weave)
  for(const seal of s.seals||[]){
   if(Number.isFinite(seal.x))seal.x=1-seal.x
   invert(seal,'angle');if(!seal.text&&!seal.detail?.text)toggle(seal,'flipX')
  }
  s.parts?.forEach(reflectionOfPart)
  face(s.natural);face(s.back);face(s.otherFit);face(s.artBase)
 }
 const out=clone(source)
 face(out)
 return out
}
