export {newGradient,paintGradient} from './colour-flow.mjs'
import {drawWeave} from './weave.mjs'

// A boundary and its ornaments stay editable, independent of view and pixel density.
export const defaultBand=()=>({
 fill:'keep',color:'#fff6ed',depth:10,bow:9,tilt:0,opacity:0,ink:'all',
 dots:false,dotColor:'#ffffff',size:4,columns:8,rows:2
})
export const defaultWeave=()=>({
 kind:'plaid',zone:'all',opacity:88,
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
 const back={...b,tilt:-b.tilt,dots:false,ink:'all'}
 if(b.curve){back.curve=b.curve.slice().reverse();back.lineWidth=0}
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
 return clamp((b.depth+b.bow*x*x+b.tilt*x)/100,0,1)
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
export function placeInk(c,s,layer){
 if(!layer)return
 c.save();crop(c,s.band,s.band?.ink);c.drawImage(layer,0,0);c.restore()
}
export function ornaments(c,s,aspect){
 const {band:b,weave}=s
 if(weave){
  c.save();crop(c,b,weave.zone);drawWeave(c,weave,aspect);c.restore()
 }
 if(b?.curve&&b.lineWidth>0){
  c.save()
  c.strokeStyle=b.lineColor
  c.lineWidth=c.canvas.width*b.lineWidth/100
  c.lineJoin='round';c.beginPath()
  c.moveTo(0,depthAt(b,0)*c.canvas.height);trace(c,b,false)
  if(b.stripe){c.moveTo(0,lowerAt(b,0)*c.canvas.height);trace(c,b,true)}
  c.stroke();c.restore()
 }
 if(!b?.dots)return
 const w=c.canvas.width,h=c.canvas.height
 c.save();crop(c,b,'tip');c.fillStyle=b.dotColor
 for(let row=0;row<b.rows;row++)for(let i=0;i<b.columns;i++){
  const u=(i+.5+(b.rows>1?(row%2?-.17:.17):0))/b.columns
  const start=b.stripe?depthAt(b,u):0,end=b.stripe?lowerAt(b,u):depthAt(b,u)
  const v=start+(end-start)*(row+.5)/b.rows
  c.beginPath();c.ellipse(w*u,h*v,w*b.size/200,h*aspect*b.size/200,0,0,2*Math.PI);c.fill()
 }
 c.restore()
}
export function cutout(hole,b){
 if(!hole||!b||b.ink==='all')return hole
 const a=document.createElement('canvas');a.width=hole.width;a.height=hole.height
 placeInk(a.getContext('2d'),{band:b},hole);return a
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
