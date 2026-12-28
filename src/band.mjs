import {clipCurves} from './curves.mjs'
export {newGradient,paintGradient} from './colour-flow.mjs'
import {drawWeave} from './weave.mjs'
import {surface} from './forms.mjs'

// A boundary and its ornaments stay editable, independent of view and pixel density.
export const defaultBand=()=>({
 fill:'keep',color:'#fff6ed',depth:10,bow:9,tilt:0,opacity:0,ink:'all',
 rounding:0,lineColor:'#d6a04c',lineWidth:0,metal:false,evenDots:true,
 dots:false,dotColor:'#ffffff',size:4,columns:8,rows:2
})
export const defaultWeave=()=>({
 kind:'plaid',zone:'all',opacity:88,threads:true,accent:'#e6bd76',shine:55,
 x:{width:3.2,spacing:27,angle:0,offset:18,color:'#421f35'},
 y:{width:1.5,spacing:23,angle:0,offset:60,color:'#f3d4a1'}
})
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
export const waveBand=(b={})=>({
 ...defaultBand(),...b,fill:'color',curve:[38,52,38,52,38,52,38],stripe:null,
 ink:b.stripe||b.fill==='clear'?'all':b.ink||'all',lineColor:b.lineColor||'#d8a24c',lineWidth:b.lineWidth||1.2
})
export const stripeBand=(b={})=>({
 ...defaultBand(),...b,fill:'color',ink:'tip',curve:[48,44,40,36,32,28,24],
 stripe:[76,72,68,64,60,56,52],lineColor:b.lineColor||'#d8a24c',lineWidth:0
})
export function mirrorBand(b){
 const back={...b,tilt:-b.tilt,dots:false,ink:'all',lineWidth:0}
 if(b.curve)back.curve=b.curve.slice().reverse()
 if(b.stripe)back.stripe=b.stripe.slice().reverse()
 return back
}
// Seven equally spaced controls from 8 to 92% of the width. Interpolate
// through each one, flattening at local extrema to avoid ringing.
function curveAt(p,u){
 const x=(u*100-8)/14,i=clamp(Math.floor(x),0,5),t=x-i
 const d=p[i+1]-p[i],left=i?p[i]-p[i-1]:d,right=i<5?p[i+2]-p[i+1]:d
 const slope=m=>d*m>0?2*m*d/(m+d):0
 if(t<0)return p[0]+t*slope(right)
 if(t>1)return p[6]+(t-1)*slope(left)
 return p[i]+d*t*t*(3-2*t)+t*(1-t)*((1-t)*slope(left)-t*slope(right))
}
export function depthAt(b,u){
 if(b.curve)return clamp(curveAt(b.curve,u)/100,0,b.stripe ? .98 : 1)
 const x=2*u-1
 // Blend the parabola with a shoulder that eases towards each side.
 // Changing the shoulder keeps the centre and both endpoints fixed.
 const shoulder=clamp(b.rounding||0,-100,100)*.009
 return clamp((b.depth+b.bow*x*x*(1+shoulder*(1-x*x))+b.tilt*x)/100,0,1)
}
export function lowerAt(b,u){
 return clamp(curveAt(b.stripe,u)/100,depthAt(b,u)+.02,1)
}
export function movePoint(b,second,i,value){
 const key=second?'stripe':'curve',next=b[key].slice()
 next[i]=clamp(value,second?b.curve[i]+2:0,!second&&b.stripe?b.stripe[i]-2:100)
 return {...b,[key]:next}
}
export function inZone(b,u,v){
 if(!b||!b.ink||b.ink==='all')return true
 const edge=depthAt(b,u)
 const inside=b.stripe?v>=edge&&v<=lowerAt(b,u):v<=edge
 return inside===(b.ink==='tip')
}
export const clearTip=b=>!!b?.stripe||b?.fill==='clear'&&b.opacity<100
function trace(c,b,second,reverse=false){
 const {width:w,height:h}=c.canvas,n=b.curve?200:128
 for(let i=0;i<=n;i++){
  const u=reverse?1-i/n:i/n
  c.lineTo(w*u,(second?lowerAt(b,u):depthAt(b,u))*h)
 }
}
function crop(c,b,zone){
 if(!b||!zone||zone==='all')return
 const {width:w,height:h}=c.canvas
 c.beginPath()
 if(b.stripe){
  if(zone==='body')c.rect(0,0,w,h)
  c.moveTo(0,depthAt(b,0)*h)
  trace(c,b,false);trace(c,b,true,true)
  c.closePath();c.clip('evenodd')
 }else{
  const end=zone==='tip'?0:h
  c.moveTo(0,end);trace(c,b,false)
  c.lineTo(w,end);c.closePath();c.clip()
 }
}
export function foundation(c,b){
 if(!b)return
 if(b.stripe){
  c.save();crop(c,b,'body');c.clearRect(0,0,c.canvas.width,c.canvas.height);c.restore()
 }
 if(b.fill==='keep')return
 c.save();crop(c,b,'tip')
 if(b.fill==='clear'){
  c.globalAlpha=1-clamp(b.opacity,0,100)/100
  c.globalCompositeOperation='destination-out'
 }else c.fillStyle=b.color
 c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()
}
export function placeInk(c,s,layer,aspect=1/1.75){
 if(!layer)return
 c.save();clipCurves(c,s.curves,aspect,'ink');crop(c,s.band,s.band?.ink);c.drawImage(layer,0,0);c.restore()
}
// The line is specified in nail-width units, including on steep sections of
// a wave. Work in the same physical frame as the weave, not texture pixels.
function rim(c,b,aspect){
 const {width,height}=c.canvas,h=100/aspect
 const line=b.lineColor||'#d6a04c'
 c.save()
 c.scale(width/100,height/h)
 c.lineJoin='round'
 c.beginPath()
 for(const at of b.stripe?[depthAt,lowerAt]:[depthAt]){
  c.moveTo(0,at(b,0)*h)
  for(let k=1;k<=200;k++)c.lineTo(k*.5,at(b,k/200)*h)
 }
 const stroke=(color,f,alpha=1)=>{
  c.strokeStyle=color;c.lineWidth=b.lineWidth*f;c.globalAlpha=alpha;c.stroke()
 }
 stroke(line,1)
 if(b.metal){
  const gradient=c.createLinearGradient(0,0,100,0)
  // Coloured stops retain the selected tint, including silver and cool colours.
  for(const [x,colour] of [[0,line],[.16,'#fffcf3'],[.25,line],[.39,'#151117aa'],[.46,line],[.59,'#fffdf5'],[.73,line],[.81,'#16131899'],[.94,line],[1,'#fff9ef']]){
   gradient.addColorStop(x,colour)
  }
  stroke('#171219',1,.44)
  stroke(gradient,.8)
  stroke('#fffef6',.22,.54)
 }
 c.restore()
}

// Steeper portions of a smile are longer than their horizontal projection.
// For new dotted tips, space each row by distance along its own centreline.
function spacedRow(b,point,row){
 const y=u=>{
  const start=b.stripe?depthAt(b,u):0,end=b.stripe?lowerAt(b,u):depthAt(b,u)
  return start+(end-start)*(row+.5)/b.rows
 }
 if(!b.evenDots)return u=>[u,y(u)]
 const n=200,dist=new Float64Array(n+1)
 let prev=point(0,y(0))
 for(let k=1;k<=n;k++){
  const next=point(k/n,y(k/n))
  dist[k]=dist[k-1]+Math.hypot(next[0]-prev[0],next[1]-prev[1])
  prev=next
 }
 // Leave a margin at the sides before measuring arc length. The last
 // part of the curve can be almost vertical on a pointed or oval tip.
 const margin=Math.ceil(n*Math.min(.12,b.size/100))
 let k=1
 return f=>{
  const goal=dist[margin]+f*(dist[n-margin]-dist[margin])
  while(k<n&&dist[k]<goal)k++
  const u=(k-1+(goal-dist[k-1])/(dist[k]-dist[k-1]))/n
  return [u,y(u)]
 }
}

// The texture narrows towards the point of an almond tip. Invert the
// local 2D projection of the nail to keep dots round in a frontal view.
function dot(c,point,u,v,r,aspect){
 const {width:w,height:h}=c.canvas
 c.beginPath()
 if(point){
  const d=.0001,[x,y]=point(u,v),[a,b]=point(u+d,v),[e,f]=point(u,v+d)
  const det=(a-x)*(f-y)-(b-y)*(e-x)
  if(det>1e-10){
   const k=d/det
   c.save()
   c.transform(w*(f-y)*k,h*(y-b)*k,w*(x-e)*k,h*(a-x)*k,w*u,h*v)
   c.arc(0,0,r,0,2*Math.PI)
   c.fill();c.restore()
   return
  }
 }
 c.ellipse(w*u,h*v,w*r,h*aspect*r,0,0,2*Math.PI);c.fill()
}

export function ornaments(c,s,aspect,spec){
 if(!(aspect>0))aspect=c.canvas.width/c.canvas.height
 const {band:b,weave}=s
 if(weave){
  c.save();clipCurves(c,s.curves,aspect,'weave');crop(c,b,weave.zone);drawWeave(c,weave,aspect);c.restore()
 }
 if(b?.lineWidth>0&&(!b.curve||b.metal))rim(c,b,aspect)
 else if(b?.curve&&b.lineWidth>0){
  // Keep the original pixel-width stroke on previously saved waves.
  c.save()
  c.strokeStyle=b.lineColor
  c.lineWidth=c.canvas.width*b.lineWidth/100
  c.lineJoin='round';c.beginPath()
  c.moveTo(0,depthAt(b,0)*c.canvas.height);trace(c,b,false)
  if(b.stripe){c.moveTo(0,lowerAt(b,0)*c.canvas.height);trace(c,b,true)}
  c.stroke();c.restore()
 }
 if(!b?.dots)return
 const point=b.evenDots&&spec&&!spec.tipSize&&s.cap&&Number.isInteger(s.j)&&Number.isFinite(s.E)?(u,v)=>{
  const [x,y]=surface(spec,s.j,s.E,u*2-1,1-v,!s.naturalBase)
  return [x/spec.W,-y/spec.W]
 }:null
 c.save();crop(c,b,'tip');c.fillStyle=b.dotColor
 for(let row=0;row<b.rows;row++){
  const at=spacedRow(b,point||((u,v)=>[u,v/aspect]),row)
  for(let i=0;i<b.columns;i++){
   const [u,v]=at((i+.5+(b.rows>1?(row%2?-.17:.17):0))/b.columns)
   dot(c,point,u,v,b.size/200,aspect)
  }
 }
 c.restore()
}
export function cutout(hole,b,curves,aspect){
 if(!hole||(!b||b.ink==='all')&&!curves?.length)return hole
 const a=document.createElement('canvas');a.width=hole.width;a.height=hole.height
 placeInk(a.getContext('2d'),{band:b,curves},hole,aspect);return a
}
// Mask reflections at display time, leaving the saved magnet and powder maps intact.
const masks=new WeakMap()
export function maskLight(state,b,optical){
 if(!state||!b||b.ink==='all')return state
 let mask=masks.get(b)
 if(!mask){
  mask=new Uint8Array(256*448)
  for(let i=0;i<256;i++){
   const u=(i+.5)/256,edge=depthAt(b,u),lo=b.stripe?edge:0,hi=b.stripe?lowerAt(b,u):edge
   for(let j=0;j<448;j++){
    const v=(j+.5)/448
    if((v>=lo&&v<=hi)!==(b.ink==='tip'))mask[256*j+i]=255
   }
  }
  masks.set(b,mask)
 }
 return optical(state,'paint',{kind:'clear',mask})
}
// Edit only the specified property, even when multiple nails are selected.
export function editPattern(s,group,field,value){
 const prev=s[group]
 if(field==='remove')return group==='band'&&s.weave&&s.weave.zone!=='all'
   ?{band:null,weave:{...s.weave,zone:'all'}}:{[group]:null}
 if(group==='band'){
  const band={...(prev||defaultBand()),[field]:value}
  if(field==='fill'){
   if(band.stripe){delete band.stripe;delete band.curve;delete band.lineWidth;band.ink='all'}
   if(value==='clear'&&prev?.fill!=='clear'){band.opacity=0;band.ink='body';band.dots=false}
   if(value==='color'){
    if(prev?.fill==='clear')band.ink='all'
    if(!prev&&s.second)band.color=s.second
    if(!prev&&s.art===4){band.depth=25;band.tilt=-15;band.bow=-3}
   }
  }
  return {band}
 }
 const weave={...(prev||defaultWeave())}
 const [axis,param]=field.split('.')
 if(param)weave[axis]={...weave[axis],[param]:value}
 else weave[field]=value
 return {weave,...(field==='zone'&&value!=='all'&&!s.band?{band:defaultBand()}:{})}
}

// Keep the two original French presets usable after a boundary has been edited.
export function matchPreset(s,change){
 const b=s?.band
 if(!b)return null
 if(change.art===1||change.art===4){
  const shape=change.art===4?{depth:25,bow:-3,tilt:-15}:{depth:10,bow:9,tilt:0}
  const next={...b,...shape,fill:'color',ink:b.fill==='clear'?'all':b.ink,
   color:b.fill==='color'?b.color:s.second||'#fff8ed'}
  if(b.curve){delete next.curve;delete next.stripe;delete next.lineWidth;delete next.lineColor}
  if(b.stripe)next.ink='all'
  return b.curve||Object.keys(next).some(k=>next[k]!==b[k])?next:null
 }
 if(change.second&&b.fill==='color'&&[1,4].includes(s.art)&&b.color!==change.second)return {...b,color:change.second}
 return null
}
