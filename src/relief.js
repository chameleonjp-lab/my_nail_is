// All coordinates are fractions of the ornament diameter. Keep local edits
// independent of the nail texture and immutable across history entries.
import * as T from 'three'
import {oval} from './outline.mjs'
import {FACE_COUNT} from './contact.mjs'
import {bloom,tie,animalModel} from './shape-relief.js'
import {fineRelief} from './fine-relief.js'

const pi=Math.PI,tau=2*pi,{sin,cos}=Math
export const reliefTypes=['八重花','結び','編み目','動物','立体線']
export const members=[
 [...Array.from({length:10},(_,i)=>(i<5?'外':'内')+'の花びら '+(i%5+1)),'花の中心'],
 ['左の輪','右の輪','交差','結び目'],
 ['編み糸の交差','左の縁','右の縁'],
 ['左耳','右耳','毛並み','顔','目','鼻'],
 []
]
export const firstLine={points:[[-.28,-.15],[0,.23],[.28,-.15]]}
export function drawn(part){
 return part.relief?.lines??(part.kind===22?[firstLine]:[])
}
export function detail(part,i){
 const {kind,relief,color}=part
 const defaults={color,bend:50,base:50,flip:false}
 if(kind===18&&relief?.fine&&i<10)defaults.sheer=relief.sheer??24
 if(kind===18&&i===10)defaults.color='#db9843'
 if(kind===19&&i===3)defaults.color='#f8ca8e'
 if(kind===21&&i===3)defaults.color=relief?.fine?'#ffdbc1':'#c29073'
 if(kind===21&&i>=4)defaults.color='#462a2b'
 const j=i-members[kind-18].length
 if(j>=0)return {...defaults,width:38,turn:0,x:0,y:0,...drawn(part)[j]}
 return {...defaults,...relief?.[i]}
}

// Sweep closed sections along a centre line. Ribbons and petals have both an
// underside and a top face, with actual air between the folds.
function sweep(steps,sides,at){
 const points=[],faces=[]
 for(let j=0;j<=steps;j++)for(let k=0;k<sides;k++){
  points.push(...at(j/steps,tau*k/sides))
  const a=j*sides+k,b=j*sides+(k+1)%sides
  if(j)faces.push(a-sides,b-sides,a,b-sides,b,a)
 }
 const last=steps*sides
 for(let k=1;k<sides-1;k++)faces.push(0,k+1,k,last,last+k,last+k+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
function thread(path,radius,steps,sides=10){
 const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
 const ring=curve.computeFrenetFrames(steps,false),centres=curve.getSpacedPoints(steps)
 return sweep(steps,sides,(t,a)=>{
  const j=Math.round(steps*t)
  const r=typeof radius==='function'?radius(t,a):radius
  return centres[j].clone().addScaledVector(ring.normals[j],r*cos(a)).addScaledVector(ring.binormals[j],r*sin(a)).toArray()
 })
}
const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
export function projectedLine(line){
 const a=-line.turn*pi/180
 return line.points.map(([x,y])=>{
  const u=x*cos(a)-y*sin(a)+line.x/100,v=x*sin(a)+y*cos(a)+line.y/100
  const scale=Math.max(1,Math.hypot(u,v)/.45)
  return [u/scale,v/scale]
 })
}
export function reliefObject(part){
 const root=new T.Group(),get=i=>detail(part,i)
 root.userData.jewel=true
 function mesh(i,geo,material={}){
  const m=new T.Mesh(geo,new T.MeshPhysicalMaterial({
   color:get(i).color,metalness:.09,roughness:.39,clearcoat:.34,clearcoatRoughness:.25,envMapIntensity:1.1,...material
  }))
  m.userData.moving=true
  m.userData.component=i
  root.add(m)
  return m
 }
 function dome(i,x,y,z,w,h,d,material){
  const m=mesh(i,new T.SphereGeometry(1,16,10),material)
  m.position.set(x,y,z);m.scale.set(w,h,d)
  return m
 }
 const custom=part.form3d&&({18:bloom,19:tie,21:animalModel})[part.kind]
 const fine=!!custom||part.kind<22&&part.relief?.fine
 if(custom)custom(part,{mesh,dome,get,thread,sweep,series})
 else if(fine)fineRelief(part,{mesh,dome,get,thread,sweep,series})
 if(!fine&&part.kind===18){
  for(let i=0;i<10;i++){
   const inner=i>=5,angle=pi/2-tau*(i+(inner?.5:0))/5,{base,bend}=get(i)
   const petal=sweep(16,16,(t,a)=>{
    const taper=.03+.97*sin(pi*t)**.54
    const across=cos(a),theta=angle+taper*(.51+.07*t)*across
    const r=.043+(inner?.274:.452)*t
    const z=(inner?.166:.028)+base*.00028*(1-t)+bend*.00095*t*t
    const cup=taper*(.024*across**2+.005*cos(3*pi*across))
    return [r*cos(theta),r*sin(theta),z+cup+.017*sin(a)*taper]
   })
   mesh(i,petal)
  }
  dome(10,0,0,.106,.095,.095,.106,{color:part.color})
  dome(10,0,0,.211,.096,.096,.042+.0004*get(10).bend,{metalness:.48})
 }
 if(!fine&&part.kind===19){
  for(let i=0;i<2;i++){
   const sign=i?1:-1
   const {bend,base}=get(i)
   // The lower return and upper strand meet at the rolled edge.
   const loop=sweep(30,12,(t,a)=>{
    const turn=pi*t,along=.11+.35*sin(turn)
    const w=(.038+.077*sin(turn))*cos(a)
    const rise=(.044+.00062*bend)*(1+cos(turn))
    return [sign*(along+.014*sin(turn)*sin(a)),sign*w+.13*sin(turn),.035+rise+.0004*base*sin(turn)+.016*cos(turn)*sin(a)+1.55*w*w]
   })
   mesh(i,loop)
  }
  const {bend,flip}=get(2)
  for(const side of [-1,1]){
   const above=(side===1)!==flip
   mesh(2,sweep(20,12,(t,a)=>{
    const w=.055*cos(a),z=.026+(above?(.064+.001*bend)*sin(pi*t)**2:0)
    return [side*(.62*t-.31)+w*.62,.168-.56*t+side*w*.72,z+.015*sin(a)+.008*cos(2*a)*t]
   }))
  }
  dome(3,0,.055,.092,.132,.116,.092)
  dome(3,0,.055,.19,.115,.102,.045+get(3).bend*.00048)
 }
 if(!fine&&part.kind===20){
  const {bend,flip}=get(0)
  for(const sign of [-1,1]){
   const path=series(48,t=>{
    const phase=3*tau*t
    const wave=sign*(flip?-1:1)*sin(phase)
    return [.113*sign*cos(phase),.455-.91*t,.046+(.055+.00058*bend)*(1+wave)]
   })
   mesh(0,thread(path,.043,96),{roughness:.66,clearcoat:.08})
   const i=sign<0?1:2
   const rib=series(32,t=>[sign*(.224+.012*cos(8*tau*t)),.43-.86*t,.037+.00028*get(i).bend*(1+sin(8*tau*t))])
   mesh(i,thread(rib,.036,64),{roughness:.57})
  }
 }
 if(!fine&&part.kind===21){
  for(const i of [0,1]){
   const sign=i?1:-1,{bend,base}=get(i)
   const x=sign*(.25+.00054*bend),y=.145+.00092*base,turn=-sign*(.2+.01*bend)
   dome(i,x,y,.112,.11,.163,.084).rotation.z=turn
   dome(i,x,y,.173,.065,.112,.036,{color:'#dd998a'}).rotation.z=turn
  }
  const fur=mesh(2,new T.SphereGeometry(1,52,32),{roughness:.73,clearcoat:.07})
  const p=fur.geometry.attributes.position,amount=.012+.00026*get(2).bend
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   const a=Math.atan2(y,x),r=Math.hypot(x,y)
   const curl=sin(13*a+3*sin(11*z))+cos(19*a-8*z)+sin(19*z)
   const d=1+amount*r*curl
   p.setXYZ(j,x*.379*d,y*.367*d,.141+.141*z*d)
  }
  fur.geometry.computeVertexNormals()
  const front=.23+.00032*get(3).bend
  dome(3,0,-.061,front,.264,.224,.108)
  for(const side of [-1,1]){
   dome(4,side*(.074+.00072*get(4).bend),-.03,front+.095,.026,.032,.019)
   dome(4,side*(.074+.00072*get(4).bend)-.007,-.021,front+.113,.007,.007,.004,{color:'#fff7eb'})
  }
  dome(5,0,-.115,front+.103,.032+.00022*get(5).bend,.03,.023)
  for(const side of [-1,1])mesh(5,thread([[0,-.135,front+.101],[.029*side,-.16,front+.096],[.062*side,-.139,front+.09]],.008,8,6))
 }
 // Sample only the underlying form, so editing one stroke cannot move another.
 const lines=drawn(part)
 if(lines.length){
  root.updateMatrixWorld(true)
  const base=root.children.slice(),ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1))
  // For long strokes on a dense form, index the surface once instead of
  // casting hundreds of rays through every triangle on every edit.
  const dense=fine&&lines.reduce((n,line)=>n+line.points.length,0)>24
  const depth=dense?surfaceDepth(base,true):null
  for(let j=0;j<lines.length;j++){
   const i=members[part.kind-18].length+j,line=get(i),radius=.008+line.width*.00034
   const path=projectedLine(line).map(([x,y])=>{
    ray.ray.origin.set(x,y,1)
    const z=(depth?depth(x,y):ray.intersectObjects(base,false)[0]?.point.z)||0
    return [x,y,z+radius*.86]
   }).filter((p,k,arr)=>!k||Math.hypot(...p.map((v,i)=>v-arr[k-1][i]))>.0001)
   if(path.length>1)mesh(i,thread(path,radius,Math.max(12,Math.min(path.length*2,96))))
   else if(path.length)dome(i,...path[0],radius,radius,radius)
  }
 }
 // A brush stroke can be moved to any side of the disc. Keep that working
 // area free, even while editing a narrow strand.
 if(root.children.length)root.children[0].userData.plan=()=>({edge:oval(0,0,.54,.54,0,32)})
 return root
}
export function reliefSwatch(kind,color){
 const icon=[
  Array.from({length:5},(_,i)=>'<ellipse cx="16" cy="9" rx="5" ry="7" transform="rotate('+i*72+' 16 16)"/>').join('')+'<circle cx="16" cy="16" r="5" fill="#dfa545"/>',
  '<path d="M16 14Q1 1 3 14T16 14Q31 1 29 14T16 14L23 27L16 21L9 27Z"/><circle cx="16" cy="14" r="4"/>',
  '<path fill="none" stroke-width="3" d="M10 3C31 12 0 19 23 29M23 3C0 12 31 19 10 29"/>',
  '<circle cx="7" cy="8" r="5"/><circle cx="25" cy="8" r="5"/><circle cx="16" cy="17" r="12"/><path stroke-width="3" d="M11 15h1M20 15h1M15 20h2"/>',
  '<path stroke-width="4" stroke-linecap="round" fill="none" d="M3 22C7 8 12 7 16 17S24 25 29 8"/>'
 ][kind-18]
 return '<svg aria-hidden="true" viewBox="0 0 32 32" fill="'+color+'" stroke="#814858">'+icon+'</svg>'
}

// A nail is a single surface whereas an ornament can have overlapping
// solids. For the latter choose the highest front-facing triangle.
function surfaceDepth(meshes,top=false){
 const size=top?32:12,bins=Array.from({length:size*size},()=>[])
 const bin=x=>Math.max(0,Math.min(size-1,Math.floor((x+.6)*size/1.2)))
 for(const {geometry,matrixWorld} of meshes){
  const {position}=geometry.attributes
  const count=top?position.count:Math.min(FACE_COUNT,position.count)
  const vertices=Array.from({length:count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(matrixWorld))
  const index=geometry.index.array
  for(let j=0;j<index.length;j+=3){
   const a=vertices[index[j]],b=vertices[index[j+1]],c=vertices[index[j+2]]
   if(!a||!b||!c)continue
   const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y)
   if(x0>.6||x1<-.6||y0>.6||y1<-.6)continue
   const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,det=bx*cy-by*cx
   if(top?det<=1e-10:Math.abs(det)<1e-10)continue
   const tri={a,bx,by,cx,cy,bz:b.z-a.z,cz:c.z-a.z,det}
   for(let y=bin(y0);y<=bin(y1);y++)for(let x=bin(x0);x<=bin(x1);x++)bins[x+y*size].push(tri)
  }
 }
 return (x,y)=>{
  let height
  for(const q of bins[bin(x)+bin(y)*size]){
   const dx=x-q.a.x,dy=y-q.a.y
   const u=(dx*q.cy-dy*q.cx)/q.det,v=(dy*q.bx-dx*q.by)/q.det
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001){
    const z=q.a.z+q.bz*u+q.cz*v
    if(!top)return z
    if(height==null||z>height)height=z
   }
  }
  return height
 }
}

// Soft strands follow a curved nail even when they are turned sideways. Bin
// just the face triangles under the work area, then interpolate their depth.
// Always start from the original mesh so dragging cannot accumulate offsets.
const rest=new WeakMap()
export function fitThreads(item,nail){
 item.updateMatrix()
 const depth=surfaceDepth([{geometry:nail,matrixWorld:item.matrix.clone().invert()}])
 for(const m of item.children){
  if(m.scale.x!==1)continue
  const g=m.geometry,p=g.attributes.position
  if(!rest.has(g))rest.set(g,p.array.slice())
  const start=rest.get(g)
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j)
   let z=depth(x,y)
   // Continue the nearest supported height across a slight edge overhang.
   if(z==null)for(let s=.95;s>=0&&z==null;s-=.05)z=depth(s*x,s*y)
   p.setZ(j,Math.max(0,start[3*j+2])+(z??0))
  }
  p.needsUpdate=true;g.computeVertexNormals();g.boundingBox=g.boundingSphere=null
 }
}

export function fitPad(item,nail){
 const g=item.children.at(-1)?.geometry,points=g?.attributes.position
 if(!g?.userData.bondCount)return
 item.updateMatrix()
 const height=surfaceDepth([{geometry:nail,matrixWorld:item.matrix.clone().invert()}])
 if(!rest.has(g))rest.set(g,points.array.slice())
 const start=rest.get(g)
 for(let i=0;i<g.userData.bondCount;i++){
  const x=start[3*i],y=start[3*i+1]
  let z=height(x,y),scale=1
  // Only the bottom ring narrows at an unsupported edge.
  while(z==null&&scale>.04){scale-=.04;z=height(scale*x,scale*y)}
  points.setXYZ(i,x*scale,y*scale,z??0)
 }
 points.needsUpdate=true
 g.computeVertexNormals();g.boundingBox=g.boundingSphere=null
}
