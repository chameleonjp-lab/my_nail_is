import {weaveGrid} from './weave.mjs'
import {inZone} from './band.mjs'

const outside='交点が柄の外です。間隔を狭めるか、先に石の連動を外してください。'
const parallel='縦と横の線が交わるように、線幅と傾きを調整してください。'
const zoneOf=s=>s.band&&s.weave?.zone&&s.weave.zone!=='all'?{...s.band,ink:s.weave.zone}:null
const inside=(zone,{u,v})=>u>=0&&u<=1&&v>=0&&v<=1&&inZone(zone,u,v)
const keyOf=({x,y})=>x+':'+y

export function intersections(s,aspect){
 const g=weaveGrid(s.weave,aspect),points=[]
 if(!g)return points
 const zone=zoneOf(s)
 for(let y=g.top+1;y<g.bottom;y++)for(let x=g.left+1;x<g.right;x++){
  const p=g.point(x,y)
  if(inside(zone,p))points.push({...p,x,y})
 }
 return points
}

// A rounded grid coordinate can point at the wrong neighbour on a skew
// lattice. Measure distances between the actual, visible crossings instead.
export function nearest(points,{u,v},aspect){
 let d=Infinity,best=null
 for(const p of points){
  const r=(p.u-u)**2+((p.v-v)/aspect)**2
  if(r<d){best=p;d=r}
 }
 return best
}

export function anchorPart(parts,i,point){
 const out=parts.slice(),p={...parts[i]}
 if(point)p.lattice={x:point.x,y:point.y}
 else delete p.lattice
 out[i]=p
 return out
}

// Compute the entire candidate before updating a finger. A rejected change
// must neither move the first stone nor alter the history's original objects.
export function latticeEdit(s,change,aspect){
 const next={...s,...change},parts=next.parts,w=next.weave
 const linked=parts?.some(p=>p.lattice)
 if(!linked&&!['custom','alternate'].includes(w?.cells?.mode))return {patch:change}
 if(!w){
  const loose=parts.map(p=>{
   if(!p.lattice)return p
   const {lattice,...item}=p
   return item
  })
  return {patch:{...change,parts:loose}}
 }
 const g=weaveGrid(w,aspect)
 if(!g)return {error:parallel}
 if(!linked)return {patch:change}
 const zone=zoneOf(next),seen=new Set(),out=parts.slice()
 let moved=false
 for(const [i,p] of parts.entries()){
  const a=p.lattice
  if(!a)continue
  if(p.over!=null||!Number.isInteger(a.x)||!Number.isInteger(a.y))return {error:'連動する飾りと交点を選び直してください。'}
  const pos=g.point(a.x,a.y)
  if(!inside(zone,pos))return {error:outside}
  const key=keyOf(a)
  if(seen.has(key))return {error:'この交点にはすでに飾りがあります。別の交点を選んでください。'}
  seen.add(key)
  if(p.u===pos.u&&p.v===pos.v)continue
  out[i]={...p,...pos}
  moved=true
 }
 if(!moved)return {patch:change}
 for(const [i,p] of parts.entries()){
  const base=out[p.over]
  if(base?.lattice)out[i]={...p,u:base.u,v:base.v}
 }
 return {patch:{...change,parts:out}}
}
