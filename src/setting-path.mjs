// Follow the actual outline so a star's valleys do not turn into a disc.
import {edgeDistance} from './setting-surface.mjs'
import {holds} from './outline.mjs'
const mix=(a,b,t)=>a+(b-a)*t
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function offsetOutline(p,origin,offset,inside,angle,outline){
 const shape=outline(p)[0]
 const local=inside?shape?.hole:shape?.edge
 if(!local||!holds(local,[0,0]))return null
 const theta=(p.angle||0)*Math.PI/180,C=Math.cos(theta),S=Math.sin(theta)
 const edge=local.map(([x,y])=>[p.size*(C*x+S*y),p.size*(S*x-C*y)])
 if(inside&&edgeDistance([0,0],edge)<=offset)return null
 const path=[]
 for(let i=0;i<=200;i++){
  const t=(i/200+angle/360)*Math.PI*2,x=Math.sin(t),y=-Math.cos(t)
  let a=0,b=p.size*1.4+offset
  for(let k=0;k<14;k++){
   const m=(a+b)/2,v=[x*m,y*m],interior=holds(edge,v)
   const within=inside?interior&&edgeDistance(v,edge)>=offset:interior||edgeDistance(v,edge)<offset
   if(within)a=m
   else b=m
  }
  path.push([origin[0]+x*(inside?a:b),origin[1]+y*(inside?a:b)])
 }
 return path
}
// Pitch combines half the two actual diameters and the intervening gap.
export function gradedRow(nodes,count,from,to){
 const lengths=[0]
 for(let i=1;i<nodes.length;i++)lengths.push(lengths.at(-1)+distance(nodes[i-1],nodes[i]))
 const all=lengths.at(-1),out=[]
 if(!all)return out
 for(let i=1;i<nodes.length&&out.length<count;i++){
  const a=nodes[i-1],b=nodes[i]
  const at=t=>{
   const f=mix(lengths[i-1],lengths[i],t)/all
   return {pos:[mix(a[0],b[0],t),mix(a[1],b[1],t)],size:mix(from.size,to.size,f),
    gap:mix(from.gap,to.gap,f),depth:mix(from.depth,to.depth,f)}
  }
  if(i===1)out.push(at(0))
  let start=0
  while(out.length<count){
   const p=out.at(-1)
   const room=({size,gap,pos})=>distance(p.pos,pos)>=(p.size+size+p.gap+gap)/2
   if(!room(at(1)))break
   let lo=start,hi=1
   for(let n=0;n<18;n++){
    const mid=(lo+hi)/2
    if(room(at(mid)))hi=mid
    else lo=mid
   }
   out.push(at(hi));start=hi
  }
 }
 return out
}
