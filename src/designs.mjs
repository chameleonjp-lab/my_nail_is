import {copySize} from './shape-data.mjs'
// Drawn layers and ornament lists are replaced, never edited in place, so a copy
// of the ten nail records is enough to step back to an earlier design.
export const cloneDesign=s=>({...s,...(s.natural?{natural:{...s.natural}}:{}),...(s.back?{back:{...s.back}}:{})})
export const cloneAll=sel=>({R:sel.R.map(cloneDesign),L:sel.L.map(cloneDesign)})
function same(a,b){
 if(a===b)return true
 if(!a||!b)return false
 for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
  // A side that was only looked at has an empty record, which is no change.
  if(key==='back'?!same(a.back||{},b.back||{}):key==='natural'?!same(a.natural,b.natural):a[key]!==b[key])return false
 }
 return true
}
export function changedNails(a,b){
 return ['R','L'].flatMap(side=>a[side].flatMap((s,k)=>same(s,b[side][k])?[]:[[side,k]]))
}
// Ornaments keep their place on the nail. Their size follows the narrower ratio,
// so a stone from the thumb does not cover the little finger.
export function designFor(source,from,to){
 const out=cloneDesign(source)
 delete out.lastService
 const fit=(s,extra)=>{
  if(!s?.parts?.length)return
  const ratio=Math.min(to.W/from.W,(to.L+extra)/(from.L+extra))
  s.parts=s.parts.map(p=>({...p,size:copySize(p,ratio)}))
 }
 fit(out,out.cap?out.E:.6);fit(out.natural,.6);fit(out.back,out.E)
 return out
}
