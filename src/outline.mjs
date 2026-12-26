// The room an ornament takes on the nail is its own outline, seen from above.
// Boxes would keep the corners around a round pearl empty for no reason.
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
export function holds(poly,p){
 let odd=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j]
  if(a[1]>p[1]!==b[1]>p[1]&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])odd=!odd
 }
 return odd
}
function meets(a,b){
 for(let i=0,j=a.length-1;i<a.length;j=i++)for(let k=0,l=b.length-1;k<b.length;l=k++){
  if(cross(a[j],a[i],b[k])*cross(a[j],a[i],b[l])<0&&cross(b[l],b[k],a[i])*cross(b[l],b[k],a[j])<0)return true
 }
 return false
}
export const oval=(x,y,w,h,turn=0,n=20)=>Array.from({length:n},(_,i)=>{
 const t=i*2*Math.PI/n,a=w*Math.cos(t),b=h*Math.sin(t),c=Math.cos(turn),s=Math.sin(turn)
 return [x+a*c-b*s,y+a*s+b*c]
})
// A frame has an open middle, so something small may sit inside it.
function clash(a,b){
 if(meets(a.edge,b.edge)||a.hole&&meets(a.hole,b.edge)||b.hole&&meets(a.edge,b.hole))return true
 if(holds(a.edge,b.edge[0]))return !(a.hole&&holds(a.hole,b.edge[0]))
 if(holds(b.edge,a.edge[0]))return !(b.hole&&holds(b.hole,a.edge[0]))
 return false
}
// Neighbours may touch. The slack is a hair's breadth on the edge of each one.
const SLACK=.97
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// `place` holds the middle, the two directions along the nail and its normal, in mm.
export function footing(outlines,place,part){
 const [o,x,y,n]=place,r=part.size*SLACK
 const lift=pts=>pts.map(([a,b])=>[0,1,2].map(i=>o[i]+r*(a*x[i]+b*y[i])))
 return {kind:part.kind,size:part.size,o,n,x,y,reach:.75*part.size,shapes:outlines.map(s=>({edge:lift(s.edge),hole:s.hole&&lift(s.hole)}))}
}
export function crowded(a,b){
 const far=Math.hypot(a.o[0]-b.o[0],a.o[1]-b.o[1],a.o[2]-b.o[2])
 if(far>a.reach+b.reach)return false
 if(far<1e-3&&a.kind===b.kind&&a.size===b.size)return true
 // Both are looked at from halfway between their own directions.
 let n=a.n.map((v,i)=>v+b.n[i]);const l=Math.hypot(...n);n=n.map(v=>v/l)
 const d=dot(a.x,n);let x=a.x.map((v,i)=>v-d*n[i]);const m=Math.hypot(...x);x=x.map(v=>v/m)
 const y=[n[1]*x[2]-n[2]*x[1],n[2]*x[0]-n[0]*x[2],n[0]*x[1]-n[1]*x[0]]
 const flat=s=>{const f=pts=>pts.map(p=>[dot(p,x),dot(p,y)]);return {edge:f(s.edge),hole:s.hole&&f(s.hole)}}
 const p=a.shapes.map(flat),q=b.shapes.map(flat)
 return p.some(s=>q.some(t=>clash(s,t)))
}
