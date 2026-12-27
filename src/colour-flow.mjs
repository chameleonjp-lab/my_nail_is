// Stop position, opacity and flat colour width are percentages.
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
export const newFlow=()=>({x:50,y:50,rx:48,ry:42,twist:155,wave:40})
export function newGradient(){
 return {angle:0,stops:[
  {at:4,color:'#546e88',opacity:100,width:6},
  {at:50,color:'#f5e6dd',opacity:100,width:8},
  {at:92,color:'#af9489',opacity:100,width:6}
 ],flow:null}
}
export function changeStop(g,index,key,value){
 const a=g.stops,i=clamp(index,0,a.length-1)
 if(key==='at')value=clamp(value,(a[i-1]?.at??-1)+1,(a[i+1]?.at??101)-1)
 return {...g,stops:a.map((s,k)=>k===i?{...s,[key]:value}:s)}
}
export function splitStop(g){
 const s=g.stops
 if(s.length>=6)return g
 let k=1
 for(let i=2;i<s.length;i++)if(s[i].at-s[i-1].at>s[k].at-s[k-1].at)k=i
 const a=s[k-1],b=s[k]
 // All stops may have been dragged into adjacent one-percent positions.
 // Extend into the empty side in that case instead of duplicating a stop.
 if(b.at-a.at<2){
  const first=s[0],last=s.at(-1)
  return {...g,stops:first.at>100-last.at
   ?[{...first,at:Math.floor(first.at/2)},...s]
   :[...s,{...last,at:Math.ceil((last.at+100)/2)}]}
 }
 const mid=(x,y)=>Math.round((x+y)/2)
 const color='#'+[1,3,5].map(i=>mid(parseInt(a.color.slice(i,i+2),16),parseInt(b.color.slice(i,i+2),16)).toString(16).padStart(2,'0')).join('')
 const next={at:mid(a.at,b.at),opacity:mid(a.opacity,b.opacity),color,width:0}
 return {...g,stops:[...s.slice(0,k),next,...s.slice(k)]}
}
// Prevent neighboring plateaus from crossing while preserving each stop's tone.
const N=4096
function palette(rows){
 const table=new Uint8ClampedArray((N+1)*4)
 const stops=rows.map(s=>{
  const val=parseInt(s.color.slice(1),16)
  return [val>>16,(val>>8)&255,val&255,255*s.opacity/100]
 })
 let j=0
 for(let i=0;i<=N;i++){
  const at=i*100/N
  while(j+1<rows.length&&at>rows[j+1].at)j++
  const k=Math.min(j+1,rows.length-1),a=rows[j],b=rows[k]
  const half=(b.at-a.at)*.499
  const start=a.at+Math.min(a.width/2,half),end=b.at-Math.min(b.width/2,half)
  const t=j===k?0:clamp((at-start)/(end-start),0,1)
  for(let ch=0;ch<4;ch++)table[4*i+ch]=stops[j][ch]*(1-t)+stops[k][ch]*t
 }
 return new Uint32Array(table.buffer)
}
// Backtrace instead of pushing colours forward, avoiding holes. Displacement
// and slope vanish at the ellipse, leaving every sample outside untouched.
export function flowPixels(data,w,h,g){
 const pixels=new Uint32Array(data.buffer,data.byteOffset,w*h)
 const lut=palette(g.stops),a=g.angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
 const scale=N/(Math.abs(s)+Math.abs(c)),dx=s*scale,dy=c*scale
 const f=g.flow,x=(f?.x??0)/100,y=(f?.y??0)/100
 const rx=(f?.rx||1)/100,ry=(f?.ry||1)/100
 const twist=(f?.twist||0)*Math.PI/180,amp=(f?.wave||0)/100
 for(let j=0,n=0;j<h;j++){
  const v=(j+.5)/h,b=N*.5+(v-.5)*dy,r=(v-y)/ry
  for(let i=0;i<w;i++,n++){
   const u=(i+.5)/w
   let t=b+(u-.5)*dx
   if(f){
    const q=(u-x)/rx,d=q*q+r*r
    if(d<1){
     const fade=(1-d)**2,angle=twist*fade
     const sn=Math.sin(angle),cs=Math.cos(angle)
     const l=q*cs-r*sn,m=q*sn+r*cs,bend=amp*fade
     t+=(l-q+bend*Math.sin(9*m+3*l))*dx*rx+(m-r+bend*Math.sin(9*l-3*m))*dy*ry
    }
   }
   pixels[n]=lut[clamp(Math.round(t),0,N)]
  }
 }
}
// A group edit often draws the same layer on five fingers. Reuse one
// backing canvas, never retain a bitmap per edit or per history record.
let layer,last
export function paintGradient(c,g){
 if(!g?.stops?.length)return
 const {width:w,height:h}=c.canvas,key=JSON.stringify(g)
 layer??=document.createElement('canvas')
 if(last!==key||layer.width!==w||layer.height!==h){
  if(layer.width!==w)layer.width=w
  if(layer.height!==h)layer.height=h
  const ctx=layer.getContext('2d'),img=ctx.createImageData(w,h)
  flowPixels(img.data,w,h,g)
  ctx.putImageData(img,0,0)
  last=key
 }
 c.drawImage(layer,0,0)
}
