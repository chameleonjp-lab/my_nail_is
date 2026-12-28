// Measure rows in millimetres in the front view. UV space stretches both
// pointed tips and the cuticle. Use the same top triangles that receive parts.
import {FACE_COUNT} from './contact.mjs'

const segmentDistance2=([x,y],[a,b],[c,d])=>{
 const dx=c-a,dy=d-b
 const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
 return (x-a-t*dx)**2+(y-b-t*dy)**2
}
export function edgeDistance(p,poly){
 let min=Infinity
 for(let i=0,j=poly.length-1;i<poly.length;j=i++)min=Math.min(min,segmentDistance2(p,poly[j],poly[i]))
 return Math.sqrt(min)
}

function projection(src,dest,faces,scale){
 const bins=new Map()
 for(const [a,b,c] of faces){
  const [x,y]=src[a],dx=src[b][0]-x,dy=src[b][1]-y,ex=src[c][0]-x,ey=src[c][1]-y
  const det=dx*ey-dy*ex
  if(Math.abs(det)<1e-13)continue
  const entry={x,y,dx,dy,ex,ey,det,a,b,c}
  const l=Math.floor(Math.min(x,x+dx,x+ex)*scale),r=Math.floor(Math.max(x,x+dx,x+ex)*scale)
  const t=Math.floor(Math.min(y,y+dy,y+ey)*scale),u=Math.floor(Math.max(y,y+dy,y+ey)*scale)
  for(let i=l;i<=r;i++)for(let j=t;j<=u;j++){
   const key=i*1024+j
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(entry)
  }
 }
 return ([X,Y])=>{
  const group=bins.get(Math.floor(X*scale)*1024+Math.floor(Y*scale))
  if(!group)return null
  for(const {x,y,dx,dy,ex,ey,det,a,b,c} of group){
   const s=((X-x)*ey-(Y-y)*ex)/det,t=((Y-y)*dx-(X-x)*dy)/det
   if(s< -1e-8||t< -1e-8||s+t>1+1e-8)continue
   return dest[a].map((v,k)=>v*(1-s-t)+dest[b][k]*s+dest[c][k]*t)
  }
  return null
 }
}

export function settingSurface({W,L}={},geometry){
 if(![W,L].every(v=>Number.isFinite(v)&&v>=1&&v<=100))return null
 let edge,xy,uv
 if(!geometry){
  edge=[[0,0],[W,0],[W,L],[0,L]]
  xy=([u,v])=>[u*W,v*L]
  uv=([x,y])=>x>=0&&x<=W&&y>=0&&y<=L?[x/W,y/L]:null
 }else{
  const pos=geometry.attributes?.position?.array,tex=geometry.attributes?.uv?.array,idx=geometry.index?.array
  if(!pos||!tex||!idx||pos.length<3*FACE_COUNT||tex.length<2*FACE_COUNT)return null
  const points=[],mapping=[],faces=[]
  for(let i=0;i<FACE_COUNT;i++){
   const x=pos[3*i]*1000,y=-pos[3*i+1]*1000,u=tex[2*i],v=tex[2*i+1]
   if(![x,y,u,v].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(y))>120||Math.max(Math.abs(u),Math.abs(v))>2)return null
   points.push([x,y]);mapping.push([u,v])
  }
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   if(Math.max(a,b,c)<FACE_COUNT)faces.push([a,b,c])
  }
  if(!faces.length)return null
  edge=[]
  for(let k=0;k<48;k++)edge.push(points[54*49+k])
  for(let i=54;i>0;i--)edge.push(points[i*49+48])
  for(let k=48;k>0;k--)edge.push(points[k])
  for(let i=0;i<54;i++)edge.push(points[i*49])
  xy=projection(mapping,points,faces,24)
  uv=projection(points,mapping,faces,1)
 }
 const center=xy([.5,.5])
 if(!center)return null
 const X=edge.map(p=>p[0]),Y=edge.map(p=>p[1])
 const bounds=[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]
 // A contour at constant distance from all edges, including filed corners.
 // Resampling each side also handles a plain rectangular test surface.
 function contour(side,offset){
  if(edgeDistance(center,edge)<offset)return []
  const result=[]
  // Continue the side rows into the rounded shoulders at both ends.
  const [start,end]=(edge.length===4
   ?{tip:[0,1],right:[1,2],root:[2,3],left:[3,4],all:[0,4]}
   :{tip:[0,48],right:[34,116],root:[102,150],left:[136,218],all:[0,204]})[side]
  for(let k=start;k<end;k++){
   const a=edge[k%edge.length],b=edge[(k+1)%edge.length],steps=edge.length===4?32:1
   for(let j=0;j<steps;j++){
    const x=a[0]+(b[0]-a[0])*j/steps,y=a[1]+(b[1]-a[1])*j/steps
    let lo=0,hi=1
    const point=t=>[x+t*(center[0]-x),y+t*(center[1]-y)]
    for(let n=0;n<14;n++){
     const t=(lo+hi)/2
     if(edgeDistance(point(t),edge)<offset)lo=t
     else hi=t
    }
    result.push(point(hi))
   }
  }
  if(side==='all')result.push(result[0])
  return result
 }
 return {xy,uv,center,edge,bounds,contour}
}
