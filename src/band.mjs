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
export function depthAt(b,u){
 const x=2*u-1
 return clamp((b.depth+b.bow*x*x+b.tilt*x)/100,0,1)
}
export function inZone(b,u,v){
 if(!b||b.ink==='all')return true
 return (v<=depthAt(b,u))===(b.ink==='tip')
}
export const clearTip=b=>b?.fill==='clear'&&b.opacity<100
function crop(c,b,zone){
 if(!b||!zone||zone==='all')return
 const {width:w,height:h}=c.canvas
 const end=zone==='tip'?0:h
 c.beginPath();c.moveTo(0,end)
 for(let i=0;i<=128;i++)c.lineTo(i*w/128,depthAt(b,i/128)*h)
 c.lineTo(w,end);c.closePath();c.clip()
}
export function foundation(c,b){
 if(!b||b.fill==='keep')return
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
 if(!b?.dots)return
 const w=c.canvas.width,h=c.canvas.height
 c.save();crop(c,b,'tip');c.fillStyle=b.dotColor
 for(let row=0;row<b.rows;row++)for(let i=0;i<b.columns;i++){
  const u=(i+.5+(b.rows>1?(row%2?-.17:.17):0))/b.columns
  const v=depthAt(b,u)*(row+.5)/b.rows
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
   const depth=depthAt(b,(i+.5)/256)
   for(let j=0;j<448;j++)if(((j+.5)/448<=depth)!==(b.ink==='tip'))mask[256*j+i]=255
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
  return Object.keys(next).some(k=>next[k]!==b[k])?next:null
 }
 if(change.second&&b.fill==='color'&&[1,4].includes(s.art)&&b.color!==change.second)return {...b,color:change.second}
 return null
}
