import {bare,bow} from './forms.mjs'
// Under a tip the natural nail is filed short, as before a real fitting.
// Otherwise its pale edge shows behind the tip like a second, loose nail.
// Copies of a hand share its geometry, so each shape is looked up by the other.
const cut=new WeakMap(),whole=new WeakMap()
function short(g,p){
 const s=g.clone(),{position:at,uv,color}=s.attributes,from=.6*p.L,k=(p.L-1.35-from)/(p.L+.6-from)
 for(let i=0;i<at.count;i++){
  const y=at.getY(i)*1000,to=y>from?from+(y-from)*k:y
  at.setY(i,to/1000);at.setZ(i,at.getZ(i)+(bow(y,p.L)-bow(to,p.L))/1000)
  color.setXYZ(i,...bare(p,uv.getX(i)*2-1,1-uv.getY(i),Math.min(to,p.L-3)))
 }
 return s
}
export function fitBed(nail,p,tip){
 const full=whole.get(nail.geometry)||nail.geometry
 if(tip&&!cut.has(full)){const s=short(full,p);cut.set(full,s);whole.set(s,full)}
 const g=tip?cut.get(full):full
 if(nail.geometry===g)return
 nail.geometry=g
 for(const c of nail.children)if(c.userData.w)c.geometry=g
}
