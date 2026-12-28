import {Color,DoubleSide} from 'three'
const {PI:pi,sin,cos}=Math,tau=pi*2
// Petal contours are swept closed shells. Every tier grows from the core or
// the tier below it. A deeper cleft shortens the middle of the rim only.
export function bloom(part,{mesh,dome,get,sweep,thread,series}){
 const a=part.form3d,count=a.count??5,tiers=a.tiers??2,twist=(a.twist??11)*pi/180
 const cx=(a.coreX??0)/100,cy=(a.coreY??0)/100
 for(let level=0;level<tiers;level++)for(let k=0;k<count;k++){
  const j=count*level+k,index=level?5+k%5:k%5
  const edit=a.petals?.[j]??{},src=get(index)
  if(edit.hidden)continue
  const theta=pi/2-tau*(k+(level%2)*.5)/count+(edit.turn??0)*pi/180
  const reach=(.442-.114*level)*(edit.length??100)/100
  const fold=(a.fold??30)/100,notch=(edit.notch??a.notch??9)/100
  const lift=((edit.lift??src.base??50)-50)*.00057,tip=(edit.bend??src.bend??50)*.0013
  const opacity=(a.fill??100)*.01*(edit.opacity!=null?edit.opacity/100:1-(src.sheer??19)/100)
  const sides=14,steps=18
  const surface=(t,b)=>{
   const w=cos(b),rib=sin(pi*t)**.54,rim=t**4
   const phase=theta+(.006+rib*(.85+fold*.38)*pi/count)*w+twist*t*t
   const r=.029+reach*t*(1-.37*notch*rim*(1-w*w)-fold*.21*rim)
   const vein=.004*cos(w*5*pi)*rib
   const z=.038+level*.069+lift*t+tip*t*t+fold*(.093*rim+.046*level*t)+rib*(.053*w*w+.016*sin(b))+vein
   return [cx*(1-t)+r*cos(phase),cy*(1-t)+r*sin(phase),z]
  }
  const g=sweep(steps,sides,surface)
  if(a.edging){
   const upper=series(23,t=>surface(t,0)),lower=series(23,t=>surface(1-t,pi))
   const edge=mesh(index,thread([...upper,...lower],.002+.00019*a.edging,52,6),
    {color:a.edge||'#d3ae55',metalness:.55,roughness:.24})
   edge.userData.edging=true
  }
  const color=edit.color||src.color
  const p=mesh(index,g,{color,opacity,transparent:opacity<1,depthWrite:opacity===1,roughness:.43,clearcoat:.34,side:DoubleSide})
  p.userData.petal=j;p.renderOrder=1+level
 }
 const radius=.075*(a.core??100)/100,z=.125+.058*(tiers-1)+get(10).bend*.00067
 const color=a.center||get(10).color
 dome(10,cx,cy,z*.5,radius*1.22,radius*1.22,z*.5,{color})
 dome(10,cx,cy,z,radius,radius,.045,{color,metalness:.45})
 for(let k=0;k<8;k++){
  const h=tau*k/8,r=radius*.93
  dome(10,cx+cos(h)*r,cy+sin(h)*r,z+.017,.014,.014,.016,{color,metalness:.52})
 }
}
export function tie(part,{mesh,dome,get,sweep,thread,series}){
 const a=part.form3d,cord=a.mode==='cord',loops=cord?a.loops??2:1
 const breadth=(a.ribbon??(cord?25:66))/100
 const accent=a.accent||get(3).color
 const finish={metalness:cord?.51:.07,roughness:cord?.28:.38,clearcoat:cord?.67:.21}
 for(let side of [-1,1]){
  const k=side===-1?0:1,arm=(k===0?a.left??100:a.right??100)/100,style=get(k)
  const sideKey=k?'Right':'Left',pick=(name,standard)=>a[name+sideKey]??standard
  const wide=pick('band',100*breadth)*.01,tailWidth=pick('tip',100*breadth)*.01
  const twist=pick('spin',0)*pi/180,rise=pick('rise',100)*.01
  const drop=pick('tail',a.tail??88)*.01,curl=pick('curl',64)*.001
  const material=(name,color)=>{
   const opacity=pick(name,100)*.01
   return {...finish,color,opacity,transparent:opacity<1,depthWrite:opacity===1}
  }
  for(let layer=0;layer<loops;layer++){
   const color=layer%2?accent:pick('loop',style.color)
   const tip=.38*arm*(1-layer*.18)
   const loop=(t,w=0,d=0)=>{
    const s=sin(t*pi),top=cos(t*pi),h=(.047+.14*s)*wide
    const roll=twist*s
    const y=.035+(.079+style.base*.0016)*s*rise+(.115+.00042*style.bend)*sin(tau*t)
    const z=.037+.044*s+(.033+style.bend*.00046)*(1+top)+.016*layer
    return [side*(.034+s*(tip-.021*w*w)+d*s),y+side*w*h*cos(roll),z+w*h*sin(roll)+top*(d+.018*s*cos(2*pi*w))+.021*s*w*w]
   }
   if(cord){
    const line=series(36,t=>loop(t))
    mesh(k,thread(line,.007+.026*wide,46,8),material('sheer',color))
   }else{
    const g=sweep(34,18,(t,b)=>loop(t,cos(b),.009*sin(b)))
    mesh(k,g,{...material('sheer',color),side:DoubleSide})
    for(const edge of [-1,1]){
     mesh(k,thread(series(34,t=>loop(t,edge)),.004,34,6),
      material('sheer',a.outline?accent:new Color(color).lerp(new Color('#ffe7c7'),.17)))
    }
   }
  }
  const front=(side>0)!==!!get(2).flip
  const tailColor=pick('tailColor',get(2).color)
  const tail=(t,w=0,d=0)=>{
   const cross=sin(t*pi),cut=.072*(1-Math.abs(w))*t**9*tailWidth
   const x=side*(.265*t-.046+curl*sin(t*tau))+.105*w*tailWidth
   const y=.043-.405*drop*t+.062*side*w*tailWidth+cut
   return [x,y,.034+(front?.038+.00058*get(2).bend:.019)*cross+.018*w*w+d+.027*(1-t)]
  }
  if(cord){
   for(let j=0;j<loops;j++){
    const line=series(28,t=>{const p=tail(t);p[0]+=side*j*t*.042;return p})
    mesh(2,thread(line,.007+.026*tailWidth,34,8),material('tailAlpha',j%2?accent:tailColor))
   }
  }else mesh(2,sweep(24,14,(t,b)=>tail(t,cos(b),.012*sin(b))),{...material('tailAlpha',tailColor),side:DoubleSide})
 }
 const d=(a.knot??(cord?58:100))/100
 dome(3,0,.032,.099,.115*d,.122*d,.1,{...finish,color:accent})
 dome(3,0,.032,.16,.088*d,.103*d,.065+get(3).bend*.00031,{...finish,color:accent})
}
// Coordinates below are relative to the head. The paws and muzzle keep the
// same relationship to the eyes as the whole head is repositioned.
export function animalModel(part,{mesh,dome,get,thread,series}){
 const a=part.form3d,pose=a.pose??(part.relief?.body?'side':'head')
 const leg=(a.leg??100)/100,fur=(a.wool??(56+.6*get(2).bend))/100,ear=(a.earSize??92)/100
 const furWidth=(a.furWidth??100)/100
 const foot=a.foot||'#583632',matte={roughness:.65,clearcoat:.08}
 const speckle=(x,y,z,w,h,r,n)=>{
  for(let k=0;k<n;k++){
   const angle=tau*k/n,lobe=r*(1+.11*sin(k*5))
   dome(2,x+w*cos(angle),y+h*sin(angle),z+.008*sin(3*angle),lobe,lobe,lobe*.76,matte)
  }
 }
 if(pose!=='head'){
  const side=pose==='side',back=pose==='back',x=side?.103:0,y=side?0:back?.044:-.11
  const w=(side?.32:back?.364:.26)*furWidth,h=side?.219:back?.31:.2
  dome(2,x,y,.115,w,h,.117,matte)
  if(fur>.03)speckle(x,y,.13,w*.89,h*.83,.045+.046*fur,16)
  const legCount=a.legs??(side?4:2),gap=(a.footGap??100)/100,fw=(a.footWidth??100)/100
  const feet=Array.from({length:legCount},(_,j)=>x+w*(2*j/(legCount-1)-1)*.61*gap)
  feet.forEach((u,i)=>{
   const span=.096*leg,base=y-h*.74
   dome(2,u,base-span*.54,.096,.052*fw,span,.049,{...matte,color:foot})
   dome(2,u,base-span*1.24,.108,.054*fw,.034*fw,.046,{...matte,color:foot}).rotation.z=i%2?.17:-.17
  })
  if(back||side){
   dome(2,side?x+w*.98:0,side?.046:-.035,.227,.078,.082,.069,matte)
   if(back){
    speckle(0,-.037,.262,.061,.064,.041,7)
    return
   }
  }
 }
 const sc=pose==='head'?1:pose==='front'?.72:.6
 const ox=pose==='side'?-.20:0,oy=pose==='side'?.055:pose==='front'?.155:0,oz=pose==='head'?0:.126
 const ball=(i,x,y,z,w,h,d,mat)=>dome(i,ox+x*sc,oy+y*sc,oz+z*sc,w*sc,h*sc,d*sc,mat)
 const strand=(i,path,radius,color)=>mesh(i,thread(path.map(([x,y,z])=>[ox+x*sc,oy+y*sc,oz+z*sc]),radius*sc,24,8),{...matte,color})
 const horns=part.relief?.horns,ears=a.ears??(horns?'floppy':'round')
 const face=(a.face??96)/100,dx=(a.faceX??0)/100,dy=(a.faceY??0)/100
 const front=.256+.00024*get(3).bend
 const skin=get(3).color,contrast=new Color(skin).getHSL({}).l<.19
 ball(2,0,0,.14,.347*furWidth,.328,.143,matte)
 if(fur>.03)for(let k=0;k<18;k++){
  const t=k*tau/18,r=.035+(.05+.009*cos(5*t))*fur
  ball(2,.308*furWidth*cos(t),.286*sin(t),.196+.018*cos(4*t),r,r,r*.92,matte)
 }
 const r=.275*face,h=.222*face
 ball(3,dx,dy-.036,front,r,h,.109,matte)
 for(const side of [-1,1]){
  const index=side===1?1:0
  if(ears!=='off'){
   const params=get(index),round=ears==='round',down=ears==='floppy',triangle=ears==='cat'
   const x=side*(down?.33:.25),y=(down?.033:round?.241:.263)+(params.base-50)*.00098
   const w=ear*(round?.128:triangle?.118:.09),length=ear*(round?.121:down?.18:.198)
   const lean=side*((params.bend-50)*.007+(down?.47:-.26))
   for(let k=0;k<2;k++){
    const m=ball(index,x,y,.176+k*.068,w*(k?.59:1),length*(k?.69:1),k?.026:.081,
     {...matte,color:k?a.accent||'#d99b8e':params.color})
    m.rotation.z=lean
    if(triangle){
     const p=m.geometry.attributes.position
     for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(.81-.73*p.getY(i)))
     m.geometry.computeVertexNormals()
    }
   }
  }
  if(horns){
   const rad=.102+(part.relief?.hornSize??50)*.00037
   strand(2,series(45,t=>{
    const b=2.16-6.1*t
    return [side*(.265+rad*(1-.65*t)*cos(b)),.17+rad*(1-.65*t)*sin(b),.26+.061*t]
   }),.036,part.relief.hornColor||'#c78941')
  }
  const which=index?'Right':'Left'
  const eye=(a['eye'+which]??a.eyeSize??100)/100
  const gap=side*Math.min(.183,(.079+get(4).bend*.00062)*(a.eyes??100)/100*(a['gap'+which]??100)/100)*face
  const v=(-.013+(a['y'+which]??0)/100)*face
  const z=front+.107*Math.sqrt(Math.max(.03,1-(gap/r)**2-((v+.036)/h)**2))
  if(!a.hideEyes){
   if(contrast)ball(4,dx+gap,dy+v,z-.008,.043*eye,.046*eye,.022,{color:'#fffaf1'})
   ball(4,dx+gap,dy+v,z+.007,.027*eye,.032*eye,.022*eye,{roughness:.17})
   ball(4,dx+gap-.007*eye,dy+v+.007*eye,z+.026*eye,.008*eye,.008*eye,.005,{color:'#ffffff'})
  }
  const mx=.047*(a.mouth??96)/100*face,lip=(a.lipWidth??100)/100
  const ink=a.lip||(contrast?'#ede1cc':get(5).color)
  const lipPoint=(x,y)=>{
   x+=(a.mouthX??0)*face/100;y+=(a.mouthY??0)*face/100
   const depth=Math.sqrt(Math.max(.02,1-(x/r)**2-((y+.036)/h)**2))
   return [dx+x,dy+y,front+.107*depth+.003]
  }
  if(!a.hideMouth)strand(5,[lipPoint(0,-.109*face),lipPoint(mx*.43*side,-.144*face),lipPoint(mx*side,(-.127+(a.smile??0)*.0007)*face)],.008*lip,ink)
  if(a.whiskers)for(const v of [-1,1])strand(5,[[dx+side*.124*face,dy-.101*face,front+.097],[dx+side*.266*face,dy+(-.102+.039*v)*face,front+.052]],.006,ink)
 }
 ball(5,dx,dy-.098*face,front+.106,.024+.00022*get(5).bend,.019,.018,{color:contrast?'#f9cbba':get(5).color})
}
