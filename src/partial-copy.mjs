import {designFor,cloneDesign} from './designs.mjs'
import {revealSeals} from './layers.mjs'
export const fields={
 color:['col','label','hex','sheer'],
 pattern:['art','band','second','weave','gradient','patternFlip'],
 ink:['layer','artBase','chosen','seq'],
 seals:['seals'],parts:['parts'],finish:['reflection','coat','finish'],
 shape:['j','E','file','rise','peak','round','smile','pinch'],back:['back']
}
function assign(to,from,keys){
 for(const k of keys)if(k in from)to[k]=from[k];else delete to[k]
}
const natural=()=>({cap:true,naturalBase:true,E:.6,j:2,col:0,art:0,sheer:3})
export const faceOf=s=>s.cap?s:s.natural||natural()
// Keep the recipient's second fit and the dimensions of a detached tip.
// All partial transfers use its currently visible base (attached or natural).
export function transferDesign(source,target,from,to,groups,exact=false){
 const fit=exact?cloneDesign(source):designFor(source,from,to)
 delete fit.lastService
 if(!groups||groups.includes('all')){
  assign(fit,target,['tipSize','otherFit'])
  delete fit.inkFit
  return fit
 }
 const next=cloneDesign(target),front=faceOf(next),visible=faceOf(fit)
 for(const group of groups){
  if(group==='shape'||group==='back')assign(next,fit,fields[group])
  else if(fields[group]){
   assign(front,visible,fields[group])
   if(!next.cap)next.natural=front
   if(group==='ink')delete front.inkFit
   if(group==='color'&&front.sheer===3&&!front.naturalBase)front.sheer=2
  }
 }
 // Paint occlusion is tied to stroke IDs on the same nail. A partial
 // transfer must not retain a hole cut by paint that was not copied.
 if(groups.includes('seals')!==groups.includes('ink')&&front.seals?.some(s=>s.covers||s.surfaceCut)){
  front.seals=revealSeals(front.seals)
 }
 // A hidden backup cannot be safely restored onto a different base.
 if(groups.includes('ink')&&!groups.includes('parts'))delete front.artBase
 return next
}
export function verifySelection(origin,target,groups){
 if(groups.includes('all'))return ''
 if(groups.includes('shape')&&(!target.cap||!origin.cap||target.tipSize||origin.tipSize))return '形と長さは手用の付け爪同士で写せます'
 if(groups.includes('back')&&(!target.cap||!origin.cap))return '裏面は付け爪同士で写せます'
 if(groups.includes('parts')&&!groups.includes('pattern')&&faceOf(origin).parts?.some(p=>p.lattice)&&!faceOf(target).weave)return '交点のある柄も選んでください'
 if(groups.includes('pattern')&&!groups.includes('parts')&&faceOf(target).parts?.some(p=>p.lattice))return '位置を固定した石があります。先に連動を外してください'
 return ''
}
