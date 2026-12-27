// Loose tips have their own dimensions. The hand rig stays in its native units.
export function wideTip(index){
 const [width,length,round]=[[17,13,28],[11,9,32],[10,8,36],[9,7,36],[7.5,6,42]][index]
 return {width,length,round}
}
export function tipSpec(p,s){
 const d=s.tipSize
 return d?{...p,W:d.width,L:d.length-s.E,R:d.width*.98,tipSize:d}:p
}
export function looseSurface({width:w,length:l,round},x,t){
 const r=Math.min(w,l)*.0048*round,X=x*w/2
 const d=Math.max(0,Math.abs(X)-w/2+r)
 const inset=r-Math.sqrt(Math.max(0,r*r-d*d))
 const y=inset+t*(l-2*inset)
 return [X,y,.56-.115*w*x*x-.22*(2*t-1)**2]
}
export function edgeParts(parts=[],{width,length}){
 return parts.flatMap(({u,v,size},i)=>Math.min(u*width,(1-u)*width,v*length,(1-v)*length)<size*.5?[i+1]:[])
}
// Reposition isolated brush marks by their centres. A continuous coat must
// still reach the edges. Always scale from the ink before the first resize.
export function fitInk(ink,before,after){
 if(!ink||before.width===after.width&&before.length===after.length)return ink
 const w=ink.width,h=ink.height,data=ink.getContext('2d').getImageData(0,0,w,h).data
 const output=document.createElement('canvas'),src=document.createElement('canvas')
 output.width=src.width=w;output.height=src.height=h
 const c=output.getContext('2d'),queue=new Uint32Array(w*h),seen=new Uint8Array(w*h)
 const scale=Math.min(after.width/before.width,after.length/before.length)
 const sx=scale*before.width/after.width,sy=scale*before.length/after.length
 const visit=(idx,n)=>{
  if(!seen[idx]&&data[idx*4+3]){seen[idx]=1;queue[n++]=idx}
  return n
 }
 const ctx=src.getContext('2d'),buf=ctx.createImageData(w,h)
 for(let i=0;i<w*h;i++){
  if(seen[i]||!data[i*4+3])continue
  let n=visit(i,0),x0=w,y0=h,x1=0,y1=0
  for(let j=0;j<n;j++){
   const k=queue[j],x=k%w,y=Math.floor(k/w)
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
   if(x)n=visit(k-1,n)
   if(x<w-1)n=visit(k+1,n)
   if(y)n=visit(k-w,n)
   if(y<h-1)n=visit(k+w,n)
  }
  const a=x1-x0+1,b=y1-y0+1,full=n>w*h*.55||a>w*.93||b>h*.93
  for(let j=0;j<n;j++){const k=queue[j]*4;buf.data.set(data.subarray(k,k+4),k)}
  ctx.putImageData(buf,0,0,x0,y0,a,b)
  const dw=full?a:a*sx,dh=full?b:b*sy
  c.drawImage(src,x0,y0,a,b,x0+(a-dw)/2,y0+(b-dh)/2,dw,dh)
  for(let j=0;j<n;j++){const k=queue[j]*4;buf.data.fill(0,k,k+4)}
 }
 src.width=0
 for(const key of Object.keys(ink))if(key!=='mask')output[key]=ink[key]
 return output
}
