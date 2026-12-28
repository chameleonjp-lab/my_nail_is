import {maxPartSize,validForm,modelKind} from './shape-data.mjs'
import {lens,shapeMesh,plansFor,padGeometry} from './shape-mesh.js'
import {polish,shade} from './jewel-finish.js'
import {reliefTypes,reliefObject,reliefSwatch,fitThreads,fitPad} from './relief.js'
import {mount,rootOf,mountOffset} from './mounting.js'
import {boxes,overlaps,touchesNail,fingertip} from './clearance.js'
import * as T from 'three'
import {oval,footing,crowded,holds} from './outline.mjs'
import {triangleAt} from './contact.mjs'
import {release} from './instruments.js'
import {coatPart} from './topcoat.js'
const V=(...p)=>new T.Vector3(...p)
const tau=Math.PI*2
export const types=['パール','丸ビーズ','ラインストーン','スクエア','しずく','オーバル','スタッズ','フレーム','ハート','星','月','花','リボン','蝶','葉','チェーン','クロス','結晶',...reliefTypes]
export const palette=['#fff1d8','#dcaa54','#d1dae8','#e08299','#bd244e','#8e68cd','#52b2b6','#283248']
export const defaults=[2,1.5,2.4,2.2,3,2.8,1,3,3,3,3,3.6,4.2,4,3,5,3,4,6,6,6.5,6,5]
const swatches=[0,1,3,5,6,2,1,1,3,1,1,0,3,5,6,1,2,2,3,5,0,0,6]
export const colorFor=k=>palette[swatches[k]]
const getOutline=(n,outer=.5,inner=.22)=>Array.from({length:n*2},(_,i)=>{
 const a=Math.PI/2+Math.PI*i/n,r=i%2?inner:outer
 return [Math.cos(a)*r,Math.sin(a)*r]
})
export const isStone=kind=>kind>=2&&kind<=5
// Alpha controls the pigment only. Facet reflection remains visible even
// through a very clear stone, and uses the local normal, not a painted spot.
export function glass(mesh,{clarity=0,shine=.7,over}){
 const m=mesh.material
 const a=T.MathUtils.clamp(clarity,0,1),r=T.MathUtils.clamp(shine,0,1)
 const changed=m.transparent!==(a>0)
 m.transparent=a>0;m.depthWrite=!m.transparent;m.opacity=1-a
 mesh.renderOrder=over==null?3:4
 m.userData.facet=r
 m.metalness=0;m.specularIntensity=r;m.clearcoat=r;m.roughness=.35-.25*r
 m.envMapIntensity=.65+.55*r
 if(!m.userData.glint){
  m.userData.glint={value:r}
  m.customProgramCacheKey=()=>'stone-reflection'
  m.onBeforeCompile=shader=>{
   shader.uniforms.glint=m.userData.glint
   shader.fragmentShader='uniform float glint;\n'+shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>',`
    float edge=pow(1.-abs(normal.z),2.);
    float glimmer=dot(totalSpecular,vec3(.27,.61,.12));
    float gleam=glint*clamp(.65*edge+.8*glimmer,0.,.86);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),gleam);
    gl_FragColor.a+=gleam*(1.-gl_FragColor.a);
    #include <premultiplied_alpha_fragment>
   `)
  }
 }
 m.userData.glint.value=r
 for(const child of mesh.children)if(child.material?.userData.contact)child.material.opacity=1-a
 if(changed)m.needsUpdate=true
}
// Closed, rolled bow loops. Their outside stays within the original
// placement footprint, and the central knot is still a mounting surface.
function foldedLoop(side){
 const steps=26,sides=18,points=[],faces=[]
 for(let j=0;j<=steps;j++)for(let i=0;i<sides;i++){
  const a=tau*i/sides,t=j/steps,c=Math.cos(t*Math.PI),s=Math.sin(t*Math.PI)
  const w=Math.cos(a),d=.013*Math.sin(a),r=.058+.371*s
  const fold=.012*Math.cos(2*Math.PI*w+.33*s)
  const x=r+d*s-.027*w*w*s,y=(.028+.115*s)*w+.035*s
  const z=.078+.046*c+.012*w*w*s+c*(d+fold*s)
  points.push(side*x,side*y,z)
  const u=j*sides+i,v=j*sides+(i+1)%sides
  if(j)faces.push(u-sides,v-sides,u,v-sides,v,u)
 }
 const last=steps*sides
 for(let k=1;k<sides-1;k++)faces.push(0,k+1,k,last,last+k,last+k+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
function flutedPetal(mesh){
 const g=mesh.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  // Keep the mounting footprint and dip the petal between two lips.
  const dip=.31*Math.exp(-y*y*16)*(1-x*x)
  p.setZ(i,z-dip*Math.max(0,z))
 }
 g.computeVertexNormals()
}

// Earlier designs can use the very edge of a plate or hoop as a seat.
// Preserve those supports when there are off-centre mounts. Never add
// those assembly details to the saved object or its undo history.
function rimSupports(parts){
 return new Set(parts.filter(p=>p?.over!=null&&p.mountAt?.radius>0).map(p=>p.over))
}
function object(type,color,part={},backed=false){
 const a=part.form3d
 if(!a||!validForm(a))return original(type,color,a?{...part,form3d:null}:part,backed)
 const mode=modelKind(part),mapped=type===11?18:type===12?19:type
 const data={...part,kind:mapped,fine:true}
 if(mode==='stone'||mode==='drop')data.form3d={...a,mode}
 const item=shapeMesh(original(mapped,color,data,backed),data)
 if((mapped===18||mapped===19||mapped===21)&&a.seatWidth!==0&&part.over==null){
  const pad=new T.Mesh(padGeometry(a),new T.MeshPhysicalMaterial({color,roughness:.37,
   transparent:true,opacity:.27,depthWrite:false,clearcoat:.38}))
  pad.userData.moving=true
  pad.userData.bond=true
  item.add(pad)
 }
 return item
}
function original(type,color,part,backed){
 if(type>=18&&type<18+reliefTypes.length)return reliefObject({...part,kind:type,color,backed})
 const root=new T.Group()
 function add(geo,x,y,z,col=color,metal=.36,rough=.22){
  const m=new T.MeshPhysicalMaterial({color:col,metalness:metal,roughness:rough,clearcoat:.83,clearcoatRoughness:.13,envMapIntensity:1.25})
  const mesh=new T.Mesh(geo,m)
  mesh.position.set(x,y,z);mesh.userData.moving=true;root.add(mesh);return mesh
 }
 function bead(x,y,z,w,h,d,col=color,metal=.2){
  let b=add(new T.SphereGeometry(1,20,14),x,y,z,col,metal)
  b.scale.set(w,h,d);b.userData.plan=()=>({edge:oval(x,y,w,h,b.rotation.z)});return b
 }
 function ring(x,y,z,r,w,col=color){
  const m=add(new T.TorusGeometry(r,w,10,32),x,y,z,col,.73)
  m.userData.plan=()=>({edge:oval(x,y,(r+w)*m.scale.x,(r+w)*m.scale.y),hole:type===7?oval(x,y,r-w,r-w):null})
  return m
 }
 function shape(points,col=color,d=.105,z=.026){
  const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const g=new T.ExtrudeGeometry(outline,{depth:d,bevelThickness:.026,bevelSize:.018,bevelSegments:2,steps:1})
  const plate=add(g,0,0,z,col,.55,.72)
  // A flat face would flash white all at once if it were polished like a bead.
  plate.material.clearcoat=.12;plate.material.clearcoatRoughness=.6
  plate.userData.plan=()=>{const c=Math.cos(plate.rotation.z),s=Math.sin(plate.rotation.z);return {edge:points.map(([x,y])=>[x*c-y*s,x*s+y*c])}}
  return plate
 }
 function crystal(n=10,ratio=1,drop=false){
  const f=part.form3d
  if(f?.mode==='drop'){
   const m=add(lens(f),0,0,0,color,0,.07)
   const opacity=f.opacity??Math.round((1-(part.clarity??.72))*100)
   const gloss=part.shine??.95
   Object.assign(m.material,{ior:1.4,transmission:(100-opacity)/100,thickness:(.14+.0033*(f.bulge??63))*(f.depth??100)/100,
    roughness:.045+.18*(1-gloss),specularIntensity:gloss,clearcoat:gloss,clearcoatRoughness:.055})
   m.material.userData.lens=true
   m.renderOrder=part.over==null?3:4
   return
  }
  if(f){
   n=({square:4,octagon:8,round:f.facets??14,pear:f.facets??16,oval:f.facets??16,marquise:f.facets??18})[f.cut]||f.facets||n
   if(f.cut&&f.cut!=='original'){
    drop=f.cut==='pear'
    ratio=f.cut==='oval'?.7:f.cut==='marquise'?.62:drop?.91:1
   }
  }
  const vertices=[],faces=[]
  const rings=part.fine?[[.92,0],[1,.13],[.83,.226],[.59,.292],[.33,.34]]:[[.92,0],[1,.13],[.51,.34]]
  for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
   let a=(i+(n===4?.5:.5*(j%2)))*tau/n,x=Math.cos(a),y=Math.sin(a)
   const r=(n===4?.69:.5)*rings[j][0]
   const split=part.fine&&n===4&&(j===2||j===3)?(i%2?.014:-.014):0
   const cut=f?.cut
   if(cut==='octagon'){
    const b=(i+.5)*tau/8,u=Math.cos(b),v=Math.sin(b),a=Math.max(Math.abs(u),Math.abs(v))
    x=u/a;y=v/a
   }
   if(cut==='marquise')x*=1-(.56+(f.point??50)*.003)*Math.abs(y)
   vertices.push(x*r*ratio*(drop?.8-(f?.point!=null?.15+.0036*f.point:.34)*y:1),y*r,rings[j][1]+split)
   let k=i+j*n,next=(i+1)%n+j*n
   if(j){
    // Alternate the facet diagonals as the crown rings turn back.
    if(part.fine&&(j%2===0||n===4&&i%2))faces.push(k-n,next-n,next,k-n,next,k)
    else faces.push(k-n,next-n,k,next-n,next,k)
   }
   if(!part.fine&&j===rings.length-1&&i>0&&i<n-1)faces.push(n*j,k,next)
  }
  // Split broad rectangular crown panels into three smaller reflections.
  // A centre made from barycentric weights lies exactly on the original
  // triangle, so this never changes the profile used for stacked settings.
  const square=part.fine&&n===4
  const shoulders=6*n
  if(square){
   const crown=faces.splice(shoulders)
   for(let i=0;i<crown.length;i+=3){
    const a=crown[i],b=crown[i+1],c=crown[i+2],mid=vertices.length/3
    for(let d=0;d<3;d++)vertices.push(.27*vertices[3*a+d]+.36*vertices[3*b+d]+.37*vertices[3*c+d])
    faces.push(a,b,mid,b,c,mid,c,a,mid)
   }
  }
  // Split the flat table into kite-shaped reflections of the lower
  // pavilion. The centres and corners remain on the same contact plane.
  const tableStart=faces.length
  if(part.fine){
   const start=n*(rings.length-1),centre=vertices.length/3
   vertices.push(0,0,.34)
   for(let i=0;i<n;i++){
    const k=start+i,next=start+(i+1)%n,mid=vertices.length/3
    vertices.push((vertices[k*3]+vertices[next*3])/2,(vertices[k*3+1]+vertices[next*3+1])/2,.34)
    faces.push(centre,k,mid,centre,mid,next)
   }
  }
  // The central tip of the pavilion reaches the real nail surface.
  // Older designs keep their original geometry and material.
  const adjusted=part.fine||part.clarity!=null||part.shine!=null||part.over!=null
  if(adjusted){
   const tip=vertices.length/3
   vertices.push(0,0,-.02-.012/part.size)
   for(let i=0;i<n;i++)faces.push(tip,(i+1)%n,i)
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geom.setIndex(faces)
  const faceted=geom.toNonIndexed();faceted.computeVertexNormals();geom.dispose()
  if(part.fine){
   // Each pair catches a different window in camera space. These virtual
   // normals affect reflected light only, never the mount or the outline.
   const normals=faceted.attributes.normal
   if(square)for(let i=shoulders;i<tableStart;i+=3){
    const v=V().fromBufferAttribute(normals,i)
    const axis=V(v.y,-v.x,0).normalize()
    const turn=[-.145,.215,0][(i/3)%3]
    v.addScaledVector(axis,turn).normalize()
    for(let j=0;j<3;j++)normals.setXYZ(i+j,v.x,v.y,v.z)
   }
   for(let i=0;i<2*n;i++){
    const a=(Math.floor(i/2)+(n===4?.5:0)+(i%2?.77:.23))*tau/n
    const v=V(Math.cos(a)/ratio,Math.sin(a),i%2?1.42:3.1).normalize()
    for(let j=0;j<3;j++)normals.setXYZ(tableStart+3*i+j,v.x,v.y,v.z)
   }
  }
  const item=add(faceted,0,0,.02,color,.33,.12);item.material.flatShading=!part.fine
  if(adjusted)glass(item,part)
  item.userData.plan=()=>({edge:Array.from({length:n},(_,i)=>vertices.slice(3*(n+i),3*(n+i)+2))})
  if(part.fine&&f?.bezel!==0){
   // Roll the lip of the setting around the exact perimeter. Sharing a
   // profile with the stone avoids a second, circular band across a drop.
   const profile=[[.926,.014],[1,.13],[.986,.168],[.951,.183],[.916,.177],[.91,.151]]
   const rim=[],idx=[]
   for(const [j,[r,z]] of profile.entries())for(let i=0;i<n;i++){
    const h=3*(n+i),k=j*n+i,next=j*n+(i+1)%n
    const f0=f?.bezel==null?1:.4+.0235*f.bezel
    const lip=1+(r-1)*f0,raise=(f0-1)*.073*Math.max(0,Math.min(1,(z-.10)/.083))
    rim.push(vertices[h]*lip,vertices[h+1]*lip,z+raise)
    if(j)idx.push(k-n,next-n,k,k,next-n,next)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(rim,3))
   g.setIndex(idx);g.computeVertexNormals()
   // Let colourless and pale blue crystals read as silver, while more
   // saturated and amber stones retain a warm champagne seat.
   const pigment=new T.Color(color)
   const white=T.MathUtils.smoothstep(Math.min(pigment.r,pigment.g,pigment.b),.26,.64)
   const cool=1-T.MathUtils.smoothstep(pigment.r-pigment.b,.04,.31)
   const setting=new T.Color('#e5bf84').lerp(new T.Color('#cdd4df'),white*cool)
   add(g,0,0,.02,f?.rim||setting,.84,.19)
  }
  if(n!==4&&(!part.fine||backed))ring(0,0,.05,.46,.038,'#f1c47f').scale.x=ratio*(drop?.78:1)
 }
 switch(type){
 case 0:bead(0,0,part.form3d?.355:.055,.5,.5,.4,color,.12);break
 case 1:ring(0,0,.16,.332,.168);break
 case 2:crystal();break
 case 3:crystal(4);break
 case 4:crystal(16,.91,true);break
 case 5:crystal(12,.7);break
 case 6:bead(0,0,.09,.5,.5,.28,color,.78);break
 case 7:ring(0,0,.052,.448,.052);break
 case 8:{
  const pts=[];for(let k=0;k<48;k++){
   const t=k*tau/48
   pts.push([.48*Math.sin(t)**3,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2)/33])
  }
  shape(pts);break
 }
 case 9:shape(getOutline(5,.48,.218));break
 case 10:{
  const pts=[]
  for(let i=0;i<=22;i++){let a=1.12+(tau-2.24)*i/22;pts.push([.47*Math.cos(a)+.11,.47*Math.sin(a)])}
  for(let i=1;i<22;i++){let a=1.12+(tau-2.24)*(22-i)/22;pts.push([.47*Math.cos(a)+.11+.18*Math.sin(Math.PI*i/22),.47*Math.sin(a)])}
  shape(pts);break
 }
 case 11:for(let k=0;k<6;k++){
   const a=tau*k/6
   const petal=bead(.28*Math.cos(a),.28*Math.sin(a),.093,.22,.133,.108)
   petal.rotation.z=a
   if(part.fine)flutedPetal(petal)
  }
  bead(0,0,.148,.13,.13,.13,'#eab34c',.62);break
 case 12:for(let side of [-1,1]){
   if(part.fine)add(foldedLoop(side),0,0,0,color,.43,.28)
   if(!part.fine||backed)shape([[.055*side,0],[.25*side,.19],[.435*side,.2],[.48*side,-.025],[.395*side,-.13],[.18*side,-.10]],color,part.fine?.012:.105)
   shape([[0,0],[.12*side,-.036],[.314*side,-.30],[.171*side,-.27],[.145*side,-.378]],color,.06)
  }
  bead(0,0,.167,.116,.134,.10,'#f7e6c3');break
 case 13:for(let side of [-1,1]){
   const wing=bead(.24*side,.132,.093,.286,.155,.092);wing.rotation.z=.65*side
   bead(.172*side,-.164,.082,.176,.12,.082).rotation.z=-.83*side
   bead(.329*side,.19,.177,.054,.054,.048,'#fff4e4')
  }
  bead(0,0,.151,.054,.213,.063,'#ecb957',.61);break
 case 14:{
  const outline=[[0,.49],[.133,.26],[.18,0],[.103,-.266],[0,-.48],[-.105,-.26],[-.181,0],[-.13,.26]]
  const leaf=shape(outline),f=part.form3d
  if(f?.fill<100)Object.assign(leaf.material,{transparent:true,depthWrite:false,opacity:f.fill/100,visible:f.fill>0})
  if(f?.edging){
   const path=new T.CatmullRomCurve3(outline.map(([x,y])=>V(x,y,.154)),true)
   add(new T.TubeGeometry(path,54,.003+.00022*f.edging,8,true),0,0,0,f.edge||'#d3ae55',.61)
  }
  shape([[-.008,-.38],[.013,-.32],[0,.36]],part.form3d?.vein||'#f9d38b',.017,.158)
  if(part.form3d)for(let side of [-1,1])for(let i=0;i<4;i++){
   const y=-.25+.126*i,tip=side*(.118-.018*Math.abs(i-1.5))
   shape([[0,y],[tip,y+.113],[0,y+.014]],part.form3d.vein||'#d3ae55',.009,.154)
  }
  break
 }
 case 15:for(let k=-2;k<=2;k++){
   const m=ring(k*.184,0,.055,.074,.019);m.scale.set(1.42,.81,1);m.rotation.x=k%2?.86:0
  }break
 case 16:shape([[-.083,.468],[.083,.468],[.083,.17],[.348,.17],[.348,.014],[.083,.014],[.083,-.467],[-.083,-.467],[-.083,.014],[-.348,.014],[-.348,.17],[-.083,.17]]);break
 case 17:for(let k=0;k<6;k++){
   shape([[-.015,0],[-.015,.28],[-.11,.352],[-.104,.375],[-.015,.32],[0,.47],[.015,.32],[.104,.375],[.11,.352],[.015,.28],[.015,0]],color,.053).rotation.z=k*tau/6
  }bead(0,0,.118,.09,.09,.09,'#fffbea');break
 }
 if(part.fine)for(const child of root.children){
  const m=child.material
  if(m.userData.lens)continue
  if(part.form3d?.enamel){
   Object.assign(m,{metalness:.03,roughness:.32,clearcoat:.4})
   continue
  }
  polish(child,m.userData.glint?'crystal':m.metalness<.3?'pearl':type===12?'satin':'metal')
 }
 root.userData.jewel=true
 return root
}
export function seat(item,g,part,base){
 if(part.over!=null)return mount(item,base,part)
 item.userData.supportKind=part.kind
 item.userData.turn=-(part.angle??0)*Math.PI/180
 const {position,uv,normal}=g.attributes
 const hit=triangleAt(position.array,uv.array,g.index.array,part.u,part.v)
 if(!hit)return false
 const {a,b,c,s,t,point}=hit
 const n=V().fromBufferAttribute(normal,a).multiplyScalar(1-s-t).addScaledVector(V().fromBufferAttribute(normal,b),s).addScaledVector(V().fromBufferAttribute(normal,c),t).normalize()
 // Seen from below, right is the other way, so an upright ornament stays upright.
 const x=V(g.userData.under?-1:1,0,0).projectOnPlane(n).normalize()
 item.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,V().crossVectors(n,x),n))
 item.rotateZ(item.userData.turn)
 item.position.fromArray(point).addScaledVector(n,.000012)
 item.scale.setScalar(part.size*.001)
 if(part.kind===20||part.kind===22)fitThreads(item,g)
 if(part.form3d&&item.children.at(-1)?.userData.bond)fitPad(item,g)
 if(part.kind===15){
  // Fit the five individual links to the local curved surface.
  const basis=V(1,0,0).applyQuaternion(item.quaternion)
  const inv=item.quaternion.clone().invert(),r=part.size*.001
  for(let j=0;j<5;j++){
   const link=item.children[j],d=(j-2)*.184,pt=V(...point).addScaledVector(basis,d*r)
   let best=Infinity,k=a
   for(let h=0;h<49*55;h++){
    const L=(position.getX(h)-pt.x)**2+(position.getY(h)-pt.y)**2
    if(L<best){best=L;k=h}
   }
   const normalK=V().fromBufferAttribute(normal,k).normalize()
   const lift=V().fromBufferAttribute(position,k).sub(pt).dot(normalK)/Math.max(.4,n.dot(normalK))
   link.position.set(d,0,.058+Math.max(-.3,Math.min(.3,lift/r)))
   link.quaternion.setFromUnitVectors(V(0,0,1),normalK.applyQuaternion(inv))
   link.rotateX(j%2?.86:0)
  }
 }
 if(item.userData.shaded)shade(item,g,part)
 return true
}
const plans=[]
// The outlines belong to the kind alone. They are read once from its own meshes.
function outlines(kind){
 if(!plans[kind]){
  const item=object(kind,palette[0]);plans[kind]=item.children.map(m=>m.userData.plan?.()).filter(Boolean);release(item)
 }
 return plans[kind]
}
export function partOutline(p,item){
 return p.form3d&&validForm(p.form3d)&&p.kind!==7?plansFor(p,object,release,item):outlines(p.kind)
}
export function partSpan(p,W){
 const angle=(p.angle||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
 let lo=Infinity,hi=-Infinity
 for(const plan of partOutline(p))for(const [x,y] of plan.edge){
  const u=p.size*(c*x+s*y)
  lo=Math.min(lo,u);hi=Math.max(hi,u)
 }
 const mm=hi>lo?hi-lo:0
 return {mm,percent:W>0?100*mm/W:0,left:lo,right:hi}
}
const dummy=new T.Group()
function stand(g,part,base){
 dummy.children.length=0
 const pivot=base||part
 if(!seat(dummy,g,{...pivot,kind:-1,over:undefined,angle:pivot.angle??0}))return null
 if(base){
  const offset=mountOffset(part,base.size)
  if(!offset)return null
  dummy.translateX(offset[0]*.001);dummy.translateY(offset[1]*.001)
  dummy.rotateZ(((base.angle??0)-(part.angle??0))*Math.PI/180)
 }
 const axis=v=>v.applyQuaternion(dummy.quaternion).toArray()
 const place=[dummy.position.toArray().map(v=>v*1000),axis(V(1,0,0)),axis(V(0,1,0)),axis(V(0,0,1))]
 const plans=partOutline(part)
 const foot=footing(plans,place,part)
 if(part.form3d)foot.reach=part.size*Math.max(1,(part.form3d.width??100)*.008)
 return foot
}
// The nearest spot where a part has room, for one that was put onto its neighbours.
export function nestle(g,parts,i,[W,L],limit=1,from=0){
 const p=parts[i]
 if(p.over!=null)return p
 const others=parts.filter((_,k)=>rootOf(parts,k)!==i).map(p=>stand(g,p,parts[p.over])).filter(Boolean)
 const tops=parts.filter(t=>t.over===i)
 const clear=(q,base)=>{const s=stand(g,q,base);return s&&!others.some(o=>crowded(o,s))}
 const free=q=>clear(q)&&tops.every(t=>clear(t,q))
 if(!from&&free(p))return p
 const step=Math.max(.05,p.size*.025)
 for(let r=Math.max(step,from);r<=p.size*limit;r+=step)for(let k=0;k<36;k++){
  const a=k*tau/36,q={...p,u:p.u+r*Math.cos(a)/W,v:p.v+r*Math.sin(a)/L}
  if(q.u>.02&&q.u<.98&&q.v>.02&&q.v<.98&&free(q))return q
 }
 return null
}
// Whether a point of the nail lies on the part itself. A little is added around it.
export function onPart(part,[W,L],u,v,under=false){
 const x=(u-part.u)*W*(under?-1:1),y=(part.v-v)*-L,a=part.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),r=part.size*1.06
 const p=[(x*c-y*s)/r,(x*s+y*c)/r]
 return partOutline(part).some(o=>holds(o.edge,p)&&!(o.hole&&holds(o.hole,p)))
}
export function collision(g,parts,mesh=null,hand=null,id=-1){
 const backed=rimSupports(parts),own=[],others=[],bases=new Map(),supports=new Set(parts.map(t=>t?.over))
 // Reject intersecting layouts before building contact surfaces or testing
 // the other fingers. A copy search can try dozens of positions in one tap.
 for(const [i,p] of parts.entries()){
  if(!p||!Number.isInteger(p.kind)||!types[p.kind]||![p.size,p.u,p.v,p.angle??0].every(Number.isFinite)||p.size<=0||p.size>maxPartSize||!validForm(p.form3d)||p.u<0||p.u>1||p.v<0||p.v>1)return '配置する範囲を確認してください。'
  const base=parts[p.over]
  if(p.over!=null){
   if(!Number.isInteger(p.over)||p.over>=i||!base||base.over!=null||base.u!==p.u||base.v!==p.v)return '土台を選び直してください。'
   if(!mountOffset(p,base.size))return '土台の上の位置を確認してください。'
  }
  const ground=stand(g,p,base)
  if(!ground)return '飾りの中心を爪の上に戻してください。'
  if(own.some((other,k)=>k!==p.over&&crowded(other,ground)))return '飾りが重なります。位置・角度・サイズを調整してください。'
  own.push(ground)
 }
 if(mesh)mesh.updateWorldMatrix(true,false)
 const transform=mesh?.matrixWorld||new T.Matrix4()
 if(hand&&parts.length)hand.nails.forEach((n,i)=>{
  if(i===id)return
  const nail=hand.caps[i]||n
  nail.updateWorldMatrix(true,false)
  const group=[...nail.children,...(nail.userData.lining?.children||[])].filter(o=>o.userData.jewel&&!o.userData.covered)
  others.push({nail,skin:fingertip(hand.spec[i],n.matrixWorld),items:group.map(o=>boxes(o,nail.matrixWorld))})
 })
 try{
  for(const [i,p] of parts.entries()){
   const base=bases.get(p.over)
   if(!others.length&&!base&&!supports.has(i))continue
   const item=object(p.kind,p.color,p,backed.has(i)),valid=seat(item,g,p,base)
   const hull=valid&&others.length?boxes(item,transform):[]
   if(p.over==null&&supports.has(i))bases.set(i,item)
   else release(item)
   if(!valid)return base?'土台に届きません。大きさや種類を変えてください。':'飾りの中心を爪の上に戻してください。'
   for(const {nail,items,skin} of others){
    if(overlaps(hull,[skin])||items.some(b=>overlaps(hull,b))||hull.some(box=>touchesNail(box,nail)))
     return 'ほかの指か飾りに触れています。位置や角度を変えてください。'
   }
  }
 }finally{for(const item of bases.values())release(item)}
 return ''
}
export const conflict=(g,parts)=>!!collision(g,parts)
const support=(mesh,p)=>p.over==null?null:mesh.children.find(o=>o.userData.jewel&&o.userData.index===p.over)
export function decorateNail(mesh,items=[],coat=mesh.userData.coat){
 for(const child of [...mesh.children])if(child.userData.jewel)release(child)
 const backed=rimSupports(items)
 items.forEach((part,index)=>{
  const item=object(part.kind,part.color,part,backed.has(index))
  coatPart(item,coat)
  item.userData.index=index
  if(!seat(item,mesh.geometry,part,support(mesh,part))){release(item);return}
  if(part.over==null&&(part.form3d||(part.kind<18?part.fine:part.kind<22&&part.relief?.fine))){
   shade(item,mesh.geometry,part,partOutline(part,item))
   item.userData.shaded=true
  }
  item.userData.covered=!!mesh.userData.covers?.(part)
  item.visible=!item.userData.covered||!!mesh.userData.off
  mesh.add(item)
 })
}
// How a part would look before it is put down. It is no part of the nail yet.
export function phantom(mesh,part,append=false){
 if(!append)for(const child of [...mesh.children])if(child.userData.phantom)release(child)
 if(!part)return null
 const item=object(part.kind,part.color,part)
 item.userData.jewel=false;item.userData.phantom=true
 if(!seat(item,mesh.geometry,part,support(mesh,part))){release(item);return null}
 item.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity*=.66}})
 mesh.add(item);return item
}
export function swatch(k,color){
 if(k>=18&&k<18+reliefTypes.length)return reliefSwatch(k,color)
 const dark='#643144'
 const path=['<circle cx="16" cy="16" r="12"/>','<circle cx="16" cy="16" r="9" stroke="url(#gold1)" stroke-width="8" fill="none"/>','<path d="M4 10 12 4H21L29 14 23 26 12 28 3 20Z M4 10 12 13 20 11 23 19 15 23 9 18 12 13 M12 4V13 M21 4 20 11 29 14M23 26V19M12 28 15 23M3 20 9 18"/>','<path d="M5 5H27V27H5Z M5 5 11 11H21L27 5 M27 27 21 21H11L5 27M11 11V21M21 11V21"/>','<path d="M16 2 Q-5 26 16 29 Q37 26 16 2Z"/>','<ellipse cx="16" cy="16" rx="9" ry="13"/>','<circle cx="16" cy="16" r="7"/>','<circle cx="16" cy="16" r="11" stroke-width="3" stroke="url(#gold7)" fill="none"/>','<path d="M16 28 4 16 C-3 4 10 0 16 9 C22 0 35 4 28 16Z"/>','<path d="M16 2 20 11 30 12 22 19 25 29 16 24 7 29 10 19 2 12 12 11Z"/>','<path d="M23 3A14 14 0 1 0 23 29Q5 15 23 3"/>',Array.from({length:6},(_,i)=>'<ellipse rx="3.4" ry="6.4" cx="16" cy="8.5" transform="rotate('+60*i+' 16 16)"/>').join('')+'<circle cx="16" cy="16" r="4" fill="#dca45b"/>','<path d="M16 13 4 6Q0 12 4 19L14 17 6 26 11 25 12 29 16 18 20 29 21 25 26 26 18 17 28 19Q32 12 28 6Z"/><circle cx="16" cy="15" r="4"/>','<path d="M16 14Q-2 -5 3 12Q3 17 9 17Q2 25 10 28Q14 28 16 21Q18 28 22 28Q30 25 23 17Q29 17 29 12Q34 -5 16 14Z"/>','<path d="M16 3Q4 16 16 29Q28 16 16 3L16 27"/>','<g fill="none" stroke="#bb8548" stroke-width="2"><ellipse cx="7" cy="16" rx="6" ry="3"/><ellipse cx="16" cy="16" rx="6" ry="3"/><ellipse cx="25" cy="16" rx="6" ry="3"/></g>','<path d="M14 2H18V11H26V15H18V30H14V15H6V11H14Z"/>',Array.from({length:6},(_,i)=>'<path transform="rotate('+i*60+' 16 16)" stroke="#846376" stroke-width="1.6" fill="none" d="M16 16V2M12 5 16 9 20 5"/>').join('')][k]
 return '<svg aria-hidden="true" viewBox="0 0 32 32"><defs><radialGradient id="gold'+k+'" cx="32%" cy="27%" r="79%"><stop stop-color="#fff"/><stop offset=".29" stop-color="'+color+'"/><stop offset=".85" stop-color="'+color+'"/><stop offset="1" stop-color="'+dark+'"/></radialGradient></defs><g stroke="#6c433e" stroke-width=".55" fill="url(#gold'+k+')">'+path+'</g></svg>'
}
