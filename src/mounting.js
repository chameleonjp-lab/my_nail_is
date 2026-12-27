// First contact along the surface normal, in the base's local frame (mm).
import {Vector3} from 'three'
function triangles(item,size,angle){
 const result=[],s=Math.sin(angle),c=Math.cos(angle)
 for(const mesh of item.children){
  const geom=mesh.geometry,index=geom.index,attr=geom.attributes.position
  mesh.updateMatrix()
  const vertices=Array.from({length:attr.count},(_,i)=>{
   const v=new Vector3().fromBufferAttribute(attr,i).applyMatrix4(mesh.matrix)
   return {x:size*(c*v.x-s*v.y),y:size*(s*v.x+c*v.y),z:size*v.z}
  })
  const point=i=>vertices[index?index.getX(i):i]
  for(let i=0;i<(index?.count??attr.count);i+=3){
   const a=point(i),b=point(i+1),d=point(i+2)
   const bx=b.x-a.x,by=b.y-a.y,dx=d.x-a.x,dy=d.y-a.y,area=bx*dy-by*dx
   if(Math.abs(area)<1e-11)continue
   result.push({points:[a,b,d],a,bx,by,dx,dy,area,
    left:Math.min(a.x,b.x,d.x),right:Math.max(a.x,b.x,d.x),
    low:Math.min(a.y,b.y,d.y),high:Math.max(a.y,b.y,d.y),
    z0:Math.min(a.z,b.z,d.z),z1:Math.max(a.z,b.z,d.z)})
  }
 }
 return result
}
function at(t,p){
 const x=p.x-t.a.x,y=p.y-t.a.y,b=(x*t.dy-y*t.dx)/t.area,d=(t.bx*y-t.by*x)/t.area
 if(b < -1e-8||d < -1e-8||b+d>1+1e-8)return null
 return t.a.z*(1-b-d)+t.points[1].z*b+t.points[2].z*d
}
// The difference of planes is linear. Its maximum must be at a vertex
// of the overlap, either an original vertex or an edge crossing.
function clearance(lower,upper){
 let max=-Infinity
 lower.sort((a,b)=>b.z1-a.z1)
 upper.sort((a,b)=>a.z0-b.z0)
 for(const a of lower){
  if(a.z1-upper[0]?.z0<=max)break
  for(const b of upper){
   if(a.z1-b.z0<=max)break
   if(a.left>b.right||a.right<b.left||a.low>b.high||a.high<b.low)continue
   for(const p of a.points){const z=at(b,p);if(z!=null)max=Math.max(max,p.z-z)}
   for(const p of b.points){const z=at(a,p);if(z!=null)max=Math.max(max,z-p.z)}
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const p=a.points[i],q=a.points[(i+1)%3],r=b.points[j],t=b.points[(j+1)%3]
    const x=q.x-p.x,y=q.y-p.y,u=t.x-r.x,v=t.y-r.y,det=x*v-y*u
    if(Math.abs(det)<1e-12)continue
    const k=((r.x-p.x)*v-(r.y-p.y)*u)/det,l=((r.x-p.x)*y-(r.y-p.y)*x)/det
    if(k>=0&&k<=1&&l>=0&&l<=1)max=Math.max(max,p.z+k*(q.z-p.z)-r.z-l*(t.z-r.z))
   }
  }
 }
 return max
}
const supports=new WeakMap()
export function mount(item,base,part){
 const old=supports.get(item)
 base??=old?.base
 if(!base)return false
 const turn=-(part.angle??0)*Math.PI/180-base.userData.turn,mm=base.scale.x*1000
 const key=[mm,part.size,turn].join()
 // Movement of a pair changes only its world transform. Reuse the contact.
 const lift=old?.base===base&&old.key===key?old.lift:clearance(triangles(base,mm,0),triangles(item,part.size,turn))
 if(!Number.isFinite(lift))return false
 supports.set(item,{base,key,lift})
 item.quaternion.copy(base.quaternion).normalize()
 item.position.copy(base.position)
 item.translateZ(lift*.001)
 item.rotateZ(turn)
 item.scale.setScalar(part.size*.001)
 return true
}

// Never mutate saved parts. Moving either member or rotating the base
// preserves the joint. Other edits affect just the selected piece.
export const rootOf=(parts,i)=>parts[i]?.over??i
export function changePart(parts,i,change){
 const root=rootOf(parts,i),next=parts.slice(),p=parts[i]
 next[i]={...p,...change}
 if(change.u!=null||change.v!=null){
  const {u,v}=next[i]
  next[root]={...next[root],u,v}
 }
 for(let j=0;j<parts.length;j++)if(parts[j].over===root){
  const {u,v}=next[root]
  const angle=i===root&&change.angle!=null?
   ((parts[j].angle??0)+change.angle-(p.angle??0)+540)%360-180:next[j].angle
  next[j]={...next[j],u,v,angle}
 }
 return next
}
export function copyPair(parts,i,u,v){
 const root=rootOf(parts,i),base=parts[root],top=parts.find(p=>p.over===root)
 return [...parts,{...base,u,v},...(top?[{...top,u,v,over:parts.length}]:[])]
}
export function removePart(parts,i){
 const map=new Map(),next=[]
 parts.forEach((p,k)=>{
  if(k===i||p.over===i)return
  map.set(k,next.length)
  next.push(p.over==null?p:{...p,over:map.get(p.over)})
 })
 return next
}
