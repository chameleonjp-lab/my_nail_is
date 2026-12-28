// Compare implicit changes before opening an undo entry.
const shapeKeys=new Set(['j','E','cap','file','pinch','smile','rise','peak'])
const differs=(v,w)=>v!==w&&(v==null||w==null?v!=w:typeof v!=='object'||JSON.stringify(v)!==JSON.stringify(w))
export function editedNail(s,ch,back,matchPreset){
 const next={...s},look={}
 let changed=false
 for(const [key,value] of Object.entries(ch)){
  if(!shapeKeys.has(key)){look[key]=value;continue}
  if(!differs(s[key],value))continue
  changed=true
  if(key==='j'||key==='E')next.file=next.pinch=next.smile=null
  next[key]=value
 }
 if(Object.keys(look).length){
  const face=back?s.back:s.cap?s:s.natural
  if(!back&&!s.cap&&'col' in look&&(face?.sheer??3)===3)look.sheer=0
  const band=matchPreset(face,look)
  if(band)look.band=band
  if(Object.entries(look).some(([key,v])=>differs(face?.[key],v))){
   if(back)next.back={...face,...look}
   else if(!s.cap)next.natural={...(face||{cap:true,naturalBase:true,E:.6,j:2,col:0,art:0,sheer:3}),...look}
   else Object.assign(next,look)
   changed=true
  }
 }
 return changed?next:s
}

export function toFit(source,spec,loose,stored,restore){
 const {otherFit,...s}=source
 let next
 if(otherFit&&!!otherFit.tipSize===loose)next=restore(otherFit)
 else if(loose)next={...s,cap:true,file:null,pinch:null,round:0,tipSize:{width:+spec.W.toFixed(1),length:+(spec.L+s.E).toFixed(1),round:40}}
 else{
  const {tipSize,inkFit,...body}=s
  next={...body,cap:true,file:null,pinch:null,smile:null}
 }
 return {...next,otherFit:stored(s)}
}

// Once interrupted or used for the camera a chord cannot become a tap again.
export function chords(){
 const fingers=new Map()
 let state=null
 return {
  get current(){return state},
  start(e){
   if(e.pointerType!=='touch')return
   if(!fingers.size)state={at:e.timeStamp,n:0,still:true}
   fingers.set(e.pointerId,[e.clientX,e.clientY])
   state.n++
   if(state.n!==fingers.size||e.timeStamp-state.at>170)state.still=false
  },
  move(e){
   const p=fingers.get(e.pointerId)
   if(p&&Math.hypot(e.clientX-p[0],e.clientY-p[1])>5)state.still=false
  },
  camera(){if(state)state.still=false},
  end(e,confirmed){
   if(!fingers.has(e.pointerId))return 0
   this.move(e)
   if(!confirmed)state.still=false
   fingers.delete(e.pointerId)
   if(fingers.size)return 0
   const t=state;state=null
   return t.still&&e.timeStamp-t.at<340&&(t.n===2||t.n===3)?t.n:0
  },
  reset(){state=null;fingers.clear()}
 }
}
