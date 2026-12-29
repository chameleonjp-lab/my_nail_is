// The underside of a tip. It is a face of its own with the vertex order of the
// outer face, so brushes, techniques, stickers and ornaments work on it unchanged.
import {FACE_COUNT} from './contact.mjs'
// Which decoration a side really carries. An empty record is no decoration.
export const adorned=b=>!!b&&(b.col!=null||b.finish!=null||b.reflection!=null||!!b.art||!!b.band||!!b.curves?.length||!!b.materials?.length||!!b.atelier?.length||!!b.weave||!!b.gradient||(b.sheer!=null&&b.sheer!==3)||!!b.coat||!!b.layer||!!b.seals?.length||!!b.parts?.length)
// The same for a natural nail. Its record names a colour before one was chosen.
export const painted=n=>!!n&&adorned({...n,col:null,finish:n.finish||null})
// Seen from below left and right change places, so the picture is mirrored to
// appear the right way round for the person who draws it.
export function underside(v,uv,f){
 return {
  position:v.slice(FACE_COUNT,2*FACE_COUNT),
  uv:uv.slice(FACE_COUNT,2*FACE_COUNT).map(([x,y])=>[1-x,y]),
  index:f.filter(t=>Math.min(...t)>=FACE_COUNT).map(t=>t.map(k=>k-FACE_COUNT))
 }
}
// Outline of the finger below a nail, in the millimetres of that nail: the
// furthest place the flesh reaches at each distance from the middle.
const SPAN=81,STEP=.25
export function outline(position,skinIndex,index,p){
 const [x,y,z,w]=p.q.map((q,i)=>i<3?-q:q),far=new Float32Array(SPAN).fill(-1e3),pts=new Map()
 const local=i=>{
  if(!pts.has(i)){
   const a=position.getX(i)*1000-p.o[0],b=position.getY(i)*1000-p.o[1],c=position.getZ(i)*1000-p.o[2]
   const u=2*(y*c-z*b),v=2*(z*a-x*c),t=2*(x*b-y*a)
   pts.set(i,[a+w*u+y*t-z*v,b+w*v+z*u-x*t])
  }
  return pts.get(i)
 }
 for(let n=0;n<index.length;n+=3){
  const tri=[index[n],index[n+1],index[n+2]]
  if(tri.some(i=>skinIndex.getX(i)>p.k||skinIndex.getX(i)<p.k-2))continue
  const q=tri.map(local)
  for(let e=0;e<3;e++){
   const [a,b]=q[e],[c,d]=q[(e+1)%3],lo=Math.min(a,c),hi=Math.max(a,c)
   for(let k=Math.max(0,Math.ceil(lo/STEP+(SPAN-1)/2));k<=Math.min(SPAN-1,Math.floor(hi/STEP+(SPAN-1)/2));k++){
    const X=(k-(SPAN-1)/2)*STEP,t=hi-lo<1e-9?1:(X-a)/(c-a)
    far[k]=Math.max(far[k],b+(d-b)*t)
   }
  }
 }
 return at=>far[Math.max(0,Math.min(SPAN-1,Math.round(at/STEP+(SPAN-1)/2)))]
}
// A dashed line where the finger begins to hide the underside. Positions in m.
export function dashes(position,reach){
 const out=[],line=[]
 for(let k=0;k<49;k++){
  let at=null
  for(let i=1;i<55&&!at;i++){
   const a=(i-1)*49+k,b=a+49,y0=position.getY(a)*1000,y1=position.getY(b)*1000
   const g0=y0-reach(position.getX(a)*1000),g1=y1-reach(position.getX(b)*1000)
   if(g0<=0&&g1>0){const t=g0/(g0-g1);at=['getX','getY','getZ'].map(m=>position[m](a)*(1-t)+position[m](b)*t)}
  }
  line.push(at)
 }
 let run=0
 const wide=.00011
 for(let k=1;k<49;k++){
  const a=line[k-1],b=line[k]
  if(!a||!b)continue
  const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.0001))
  for(let j=0;j<n;j++){
   const on=(run+=.1)%1.1<.65;if(!on)continue
   const [p,q]=[j/n,(j+1)/n].map(t=>a.map((c,i)=>c+(b[i]-c)*t))
   for(const [c,s] of [[p,-1],[p,1],[q,1],[p,-1],[q,1],[q,-1]])out.push(c[0],c[1]+s*wide,c[2]-.00006)
  }
 }
 return out
}
