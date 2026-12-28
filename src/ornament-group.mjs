// Positions are normalized to the nail. Motions use mm, with one anchor
// per setting and stable child indexes, so a ring moves as one object.
function reflect(p){
 p.angle=-(p.angle||0)
 if(p.form3d){
  p.form3d={...p.form3d}
  if(p.form3d.mirror)delete p.form3d.mirror
  else p.form3d.mirror=true
 }
}
export function settingTransform(parts,selection,action,span,step=.15){
 const roots=[...new Set(selection.map(i=>parts[i]?.over??i))].filter(i=>parts[i])
 if(!roots.length)return {error:'動かしたいパーツを選んでください。'}
 if(roots.some(i=>parts[i].lattice))return {error:'交点に固定したパーツは、先に連動を外してください。'}
 const [width,length]=span,points=roots.map(i=>({...parts[i]}))
 const horizontal=action==='even',axis=horizontal?'u':'v',size=horizontal?width:length
 const next=parts.slice()
 const aMin=Math.min(...points.map(p=>p.u)),aMax=Math.max(...points.map(p=>p.u))
 let du=0,dv=0
 switch(action){
  case 'left':du=-step/width;break
  case 'right':du=step/width;break
  case 'up':dv=-step/length;break
  case 'down':dv=step/length;break
  case 'center':du=.5-(aMin+aMax)/2;break
  case 'start':du=Math.max(...points.map(p=>p.size/(2*width)-p.u));break
  case 'end':du=Math.min(...points.map(p=>1-p.size/(2*width)-p.u));break
  case 'even':case 'vertical':{
   if(points.length<2)return {error:'複数の飾りを選んでください。'}
   const order=points.slice().sort((p,q)=>p[axis]-q[axis])
   const remaining=size*.93-order.reduce((n,p)=>n+p.size,0)
   if(remaining<0)return {error:'少し小さくしてから並べてください。'}
   let at=size*.035
   for(const p of order){
    p[axis]=(at+p.size/2)/size
    p[horizontal?'v':'u']=.5
    at+=p.size+remaining/(order.length-1)
   }
   break
  }
  case 'circle':{
   if(points.length<2)return {error:'複数の飾りを選んでください。'}
   const r=.46*Math.min(width,length)-Math.max(...points.map(p=>p.size))/2
   if(r<=0)return {error:'少し小さくしてから並べてください。'}
   points.forEach((p,k)=>{
    const t=2*Math.PI*k/points.length
    p.u=.5+Math.sin(t)*r/width;p.v=.5-Math.cos(t)*r/length
   })
   break
  }
  case 'mirror':for(const p of points){p.u=1-p.u;reflect(p)}break
  case 'copy':du=step[0]/width;dv=step[1]/length;break
  default:return {error:'配置を選んでください。'}
 }
 const indices=[]
 for(let k=0;k<roots.length;k++){
  const root=roots[k],base=points[k],u=base.u+du,v=base.v+dv
  if(u<.003||u>.997||v<.003||v>.997)return {error:'爪の外に出るため移動できません。'}
  const index=action==='copy'?next.length:root
  indices.push(index)
  next[index]={...base,u,v}
  parts.forEach((child,i)=>{
   if(child.over!==root)return
   const part={...child,u,v,over:index}
   if(action==='mirror'){
    reflect(part)
    if(part.mountAt)part.mountAt={...part.mountAt,angle:-part.mountAt.angle}
   }
   next[action==='copy'?next.length:i]=part
  })
 }
 return {parts:next,indices}
}
