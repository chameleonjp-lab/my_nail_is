import {copySize,maxPartSize,validForm} from './shape-data.mjs'
import {cloneDesign} from './designs.mjs'
import {faceOf} from './partial-copy.mjs'
import {flipDesign} from './mirror.mjs'
import {edgeParts,tipSpec} from './tip-size.mjs'

// An index of zero is a real anchor. Never detach either end of a link.
export function unavailable(parts,index){
 const p=parts?.[index]
 if(!p||!Number.isInteger(p.kind)||p.kind<0||p.kind>22||!/^#[0-9a-f]{6}$/i.test(p.color)||
    ![p.u,p.v,p.size,p.angle??0].every(Number.isFinite)||p.u<0||p.u>1||p.v<0||p.v>1||p.size<=0||p.size>maxPartSize||!validForm(p.form3d))return '飾りの記録を確認してください'
 if(p.lattice!=null)return '柄の交点に固定されています'
 if(p.over!=null||p.mountAt!=null||parts.some(q=>q?.over===index))return '土台と一緒に固定されています'
 return ''
}
function measure(spec,s){
 const face=faceOf(s),p=tipSpec(spec,face)
 return {width:p.W,length:p.L+(s.cap?s.E:.6)}
}
export function addOrnament(source,index,target,from,to,mirror=false,percent=100){
 const parts=faceOf(source).parts,error=unavailable(parts,index)
 if(error)return {error}
 const a=measure(from,source),b=measure(to,target)
 const scale=Math.min(b.width/a.width,b.length/a.length)
 if(!Number.isFinite(scale)||scale<=0)return {error:'爪の寸法を確認してください'}
 const part=mirror?flipDesign({parts:[parts[index]]}).parts[0]:structuredClone(parts[index])
 part.size=Math.max(.5,copySize(part,scale)*percent/100)
 if(edgeParts([part],b).length)return {error:'飾りが爪の縁にかかります'}
 const next=cloneDesign(target),face=faceOf(next)
 if(!next.cap)next.natural=face
 if((face.parts?.length||0)>=2048)return {error:'飾りの数が上限です'}
 face.parts=[...face.parts||[],part]
 return {next,part}
}
