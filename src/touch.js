// Keeps the gestures of the browser out of the way of the brush: long presses,
// double taps, two-finger zoom, dragging pictures and swipes from the edge.
// The style sheet does what it can. This file covers what needs an answer.
const typing='input:not([type=range],[type=color],[type=checkbox],[type=radio]),textarea',drawing='#viewport,#sealTray'
// Only the browsers of iPhone and iPad turn pages by a swipe inside the page.
const swipes=()=>CSS.supports('-webkit-touch-callout','none')
const EDGE=24
export function guard({working,told}){
 const on=(type,job)=>document.addEventListener(type,job,{passive:false,capture:true})
 const inside=(e,what)=>e.target.closest?.(what)
 // A photo may still be kept by a long press, and text fields need their menu.
 for(const type of ['contextmenu','selectstart'])on(type,e=>{const el=e.target.nodeType===1?e.target:e.target.parentElement;if(!el?.closest(typing+',#photograph'))e.preventDefault()})
 on('dragstart',e=>e.preventDefault())
 on('dblclick',e=>{if(!inside(e,typing+',video'))e.preventDefault()})
 for(const type of ['gesturestart','gesturechange'])on(type,e=>e.preventDefault())
 let edge=null
 const scroller=(el,axis)=>{
  for(;el&&el!==document.documentElement;el=el.parentElement){
   const s=getComputedStyle(el)
   if(/auto|scroll/.test(axis==='x'?s.overflowX:s.overflowY)&&(axis==='x'?el.scrollWidth>el.clientWidth+1:el.scrollHeight>el.clientHeight+1))return el
  }
  return axis==='y'?document.scrollingElement:null
 }
 on('touchstart',e=>{
  // The nail is worked on through pointer events, which arrive all the same.
  if(inside(e,drawing)){if(e.cancelable)e.preventDefault();return}
  if(edge||e.touches.length>1||!working()||!swipes()||inside(e,'input,select,textarea,label,video,#photograph'))return
  const t=e.touches[0]
  if(t.clientX>EDGE&&t.clientX<innerWidth-EDGE||!e.cancelable)return
  // Refusing the touch refuses the swipe, and the tap and the scrolling with it.
  // Those two are given back below.
  e.preventDefault()
  edge={id:t.identifier,x:t.clientX,y:t.clientY,at:[t.clientX,t.clientY],el:e.target,moved:false}
 })
 const mine=e=>edge&&[...e.changedTouches].find(t=>t.identifier===edge.id)
 on('touchmove',e=>{
  if(inside(e,drawing)){if(e.cancelable)e.preventDefault();return}
  const t=mine(e);if(!t)return
  if(!edge.moved&&Math.hypot(t.clientX-edge.x,t.clientY-edge.y)<10)return
  if(!edge.moved){
   edge.moved=true
   edge.axis=Math.abs(t.clientX-edge.x)>Math.abs(t.clientY-edge.y)?'x':'y'
   edge.box=scroller(edge.el,edge.axis)
  }
  if(edge.axis==='x'){if(edge.box)edge.box.scrollLeft+=edge.at[0]-t.clientX}
  else edge.box.scrollTop+=edge.at[1]-t.clientY
  edge.at=[t.clientX,t.clientY]
 })
 on('touchend',e=>{
  const t=mine(e);if(!t)return
  const {el,moved}=edge;edge=null
  if(!moved&&el.isConnected&&!el.closest(':disabled'))el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,clientX:t.clientX,clientY:t.clientY}))
 })
 on('touchcancel',e=>{if(mine(e))edge=null})
 // Some swipes belong to the phone and never reach the page. While someone is
 // working, the first step back only asks, and the second one leaves.
 let held=window.history.state?.hold?location.hash:null
 addEventListener('pointerdown',()=>{
  if(!working()||held===location.hash)return
  window.history.pushState({...window.history.state,hold:true},'');held=location.hash
 },true)
 addEventListener('popstate',()=>{
  if(held===null)return
  const same=held===location.hash
  if(window.history.state?.hold&&same)return
  held=null
  if(same&&working())told()
 })
}
