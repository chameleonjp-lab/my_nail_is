import * as T from 'three'
import {studioNormal} from './jewel-finish.js'

const {sin,cos,PI:pi}=Math,tau=2*pi
const matte={roughness:.65,metalness:.01,clearcoat:.06}
const tint={vertexColors:true}

// Local colour follows the shape, including in the software renderer.
function shade(g,paint){
 const p=g.attributes.position,colors=[]
 for(let j=0;j<p.count;j++){
  const c=paint(p.getX(j),p.getY(j),p.getZ(j),j)
  colors.push(...(typeof c==='number'?[c,c,c]:c))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}

// Small lobes sharing the same editable component need only one draw call.
function lobes(spots,fibre=0){
 const ball=new T.SphereGeometry(1,12,8)
 const p=ball.attributes.position,vertices=[],faces=[],colors=[]
 for(const [x,y,z,rx,ry,rz] of spots){
  const offset=vertices.length/3
  for(let j=0;j<p.count;j++){
   const u=p.getX(j),v=p.getY(j),w=p.getZ(j)
   const twist=fibre*(sin(5*u+7*y+2*w)+cos(5*v+9*x-2*w))
   const tone=.65+.35*Math.max(0,w)+twist
   vertices.push(x+rx*u*(1+twist),y+ry*v*(1+twist),z+rz*w*(1+twist))
   colors.push(tone,tone,tone)
  }
  for(const j of ball.index.array)faces.push(j+offset)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}

function flower({get,mesh,sweep,dome},color){
 for(let i=0;i<10;i++){
  const {bend,base,sheer}=get(i),inner=i>=5
  const axis=pi/2-tau*(i+(inner?.5:0))/5
  const petal=sweep(24,24,(t,a)=>{
   const width=cos(a),rim=sin(pi*t)**.43
   const vein=cos(width*5*pi+t*.85)
   const angle=axis+(.008+.59*rim)*width+.08*t*t
   const r=.042+(inner?.285:.446)*t+.009*width*width*t**5*rim
   const height=(inner?.173:.023)+.0003*base*(1-t)+bend*.0011*t*t
   const lip=.033*width*width+(.005+.007*t*t)*vein
   const thickness=.012*(1-.46*t)
   return [r*cos(angle),r*sin(angle),height+rim*(lip+thickness*sin(a))+.011*t**6]
  })
  shade(petal,(x,y,z,j)=>{
   const t=Math.floor(j/24)/24,w=cos(tau*(j%24)/24)
   const lip=.22*w*w+.12*t**5
   const vein=.091*cos(5*pi*w+t*.85)
   const light=(.25+.75*t+lip+vein)*(inner?1.08:.94)
   // Warm, slightly rose-coloured roots under the overlap, fading to
   // thin ivory lips. The pigment itself remains independently editable.
   const overlap=(1-t)*(1-w*w)
   return [light,light*(1-.28*overlap),light*(1-.20*overlap)]
  })
  const opacity=1-Math.max(0,Math.min(75,sheer))/100
  mesh(i,petal,{...tint,opacity,transparent:opacity<1,depthWrite:opacity===1,roughness:.49,clearcoat:.46}).renderOrder=inner?2:1
 }
 dome(10,0,0,.109,.09,.09,.109,{color})
 const z=.228+.00035*get(10).bend
 dome(10,0,0,z-.02,.077,.077,.055,{metalness:.42})
 const beads=[]
 for(let j=0;j<11;j++){
  const a=tau*j/11
  beads.push([.079*cos(a),.079*sin(a),z+.01+.007*sin(a*3),.019,.019,.021])
 }
 mesh(10,lobes(beads),{...tint,metalness:.37,roughness:.28})
 dome(10,0,0,z+.027,.049,.049,.042,{color:'#ffedcb',roughness:.21})
}

function ribbon({mesh,get,sweep,dome,thread,series},backed){
 for(const i of [0,1]){
  const side=i?1:-1,{base,bend}=get(i)
  function loop(t,w,d){
   const a=pi*t,span=sin(a),width=.049+.099*span
   const fold=cos(pi*2*w+.32*span)*(.013+.006*(1-span))
   const z=.045+(.05+.00054*bend)*(1+cos(a))+.00041*base*span
   if(backed)return [side*(.048+.382*span+d*span-.024*w*w*span),side*(.055+.085*span)*w+.041+.107*span,z+cos(a)*(fold*span+d)+.019*w*w*span]
   return [side*(.048+.391*span+d*span-.039*w*w*span),side*width*w+.039+.118*span+.035*cos(a)*span,z+cos(a)*(fold*span+d)+.019*w*w*span]
  }
  const g=sweep(38,24,(t,a)=>loop(t,cos(a),.011*sin(a)))
  shade(g,(x,y,z,j)=>{
   const rim=cos(tau*(j%24)/24),t=Math.floor(j/24)/38
   return .55+.27*Math.abs(x)*2+.15*cos(2*pi*rim)+.12*cos(t*pi)
  })
  mesh(i,g,{...tint,roughness:.41,clearcoat:.18})
  for(const edge of [-1,1]){
   const hem=series(30,t=>loop(t,edge,0))
   const seam=new T.Color(get(i).color).lerp(new T.Color('#ffeddf'),.25)
   mesh(i,thread(hem,.0065,38,6),{color:seam,roughness:.35,metalness:.31})
  }
 }
 const {bend,flip}=get(2)
 for(const side of [-1,1]){
  const above=(side===1)!==flip
  const tail=sweep(32,16,(t,a)=>{
   const w=cos(a),width=.05+(backed?.028:.036)*t*t,flare=(backed?.033:.066)*t**8*(1-Math.abs(w))
   const z=.028+(above?(.074+.001*bend)*sin(pi*t)**2:0)
   const curl=backed?0:.038*sin(t*tau)
   return [side*(.54*t-.27-flare+curl)+width*w*.7,.162-.548*t+side*width*w*.7+flare+curl,z+.012*sin(a)+.012*w*w+.01*sin(t*tau)]
  })
  mesh(2,shade(tail,(x,y,z,j)=>.7+.3*cos(j*pi/8)**2),tint)
 }
 const top=.184+.00051*get(3).bend
 dome(3,0,.044,top/2,.123,.104,top/2)
 const knot=sweep(20,20,(t,a)=>{
  const k=.87+.13*sin(t*pi)**.55
  return [-.089+.178*t,.044+.122*k*cos(a),top-.021+.075*k*sin(a)+.004*cos(t*4*pi)]
 })
 mesh(3,shade(knot,x=>.95+.13*cos(4*pi*x/.178)),{...tint,roughness:.36})
}

function knit({mesh,get,thread,series}){
 function yarn(i,path,size,resolution,twists){
  const sides=12
  const g=thread(path,(t,a)=>size*(.93+.07*cos(3*a+tau*twists*t)),resolution,sides)
  shade(g,(x,y,z,j)=>.84+.16*cos(3*tau*(j%sides)/sides+tau*twists*Math.floor(j/sides)/resolution))
  mesh(i,g,{...tint,...matte})
 }
 const {bend,flip}=get(0)
 for(const sign of [-1,1]){
  const path=series(48,t=>{
   const wave=sign*(flip?-1:1)*sin(tau*3*t)
   return [.108*sign*cos(tau*3*t),.455-.91*t,.043+(.055+.00053*bend)*(1+wave)]
  })
  yarn(0,path,.043,120,19)
  const i=sign<0?1:2
  for(const dir of [-1,1]){
   const rib=series(48,t=>{
    const a=tau*7*t
    return [sign*(.237+dir*(.033+.018*cos(a))),.414-.828*t,.028+.00024*get(i).bend*(1+sin(a))]
   })
   yarn(i,rib,.028,88,13)
  }
 }
}

function animal(part,{dome,get,mesh,thread,series,sweep}){
 const {horns,hornColor='#c9905c',hornSize=50,body}=part.relief
 const curl=get(2).bend*.00047
 if(body){
  const fleece=[]
  dome(2,.105,-.009,.118,.319,.208,.118,matte)
  for(let j=0;j<17;j++){
   const a=tau*j/17,d=.074+curl*.36+.009*cos(5*a)
   fleece.push([.105+.292*cos(a),-.009+.179*sin(a),.149+.01*cos(3*a),d,d,.074+curl])
  }
  for(let j=0;j<9;j++){
   const a=tau*j/9
   fleece.push([.105+.184*cos(a),-.009+.091*sin(a),.19,.089,.084,.061+curl])
  }
  fleece.push([.135,0,.233,.101,.087,.064+curl])
  mesh(2,lobes(fleece,.026+curl),{...matte,...tint})
  for(const x of [-.108,-.045,.195,.263]){
   dome(2,x,-.228,.088,.035,.073,.043,{...matte,color:'#583839'}).rotation.z=x<0?-.13:.13
  }
  // Bake the head transform into each child. Local editing and mounting use
  // the same direct children as a head-only ornament.
  const adjust=m=>{
   m.scale.multiplyScalar(.585)
   m.position.multiplyScalar(.585).add(new T.Vector3(-.205,.065,.151))
   return m
  }
  const add=mesh,round=dome
  mesh=(...args)=>adjust(add(...args))
  dome=(...args)=>adjust(round(...args))
 }
 for(const i of [0,1]){
  const s=i?1:-1,{bend,base}=get(i)
  const turn=(horns?1.38:.28)+.0083*bend
  const ear=sweep(22,18,(t,a)=>{
   const w=cos(a),rim=sin(pi*t)**.57,span=.239*t
   const v=w*(.001+.091*rim)
   return [s*(.238+span*sin(turn))-v*cos(turn),(horns?-.056:.104)+.00069*base+span*cos(turn)+s*v*sin(turn),
    .192+rim*(.034*sin(a)+.042*w*w)+.034*t]
  })
  // Pigment in the hollow leaves a pale rim around each ear.
  const baseColor=new T.Color(get(i).color),pink=new T.Color('#f6ae9c')
  shade(ear,(x,y,z,j)=>{
   const u=sin(tau*(j%18)/18),t=Math.floor(j/18)/22
   return baseColor.clone().lerp(pink,Math.max(0,u-.49)*1.95*sin(pi*t)**.7).toArray()
  })
  mesh(i,ear,{...matte,...tint,color:'#ffffff'})
 }
 dome(2,0,0,.14,.351,.344,.14,matte)
 const tufts=[]
 for(let j=0;j<18;j++){
  const a=tau*j/18,r=.326+.009*sin(5*a),width=.074+curl*.36+.009*cos(7*a)
  tufts.push([r*cos(a),r*sin(a),.151+.016*cos(3*a),width,width,.087+curl])
 }
 for(let j=0;j<16;j++){
  const a=tau*j/16,r=.272+.008*sin(5*a)
  tufts.push([r*cos(a),r*sin(a),.226+.011*cos(a*3),.072,.069,.046+curl])
 }
 for(let j=-2;j<=2;j++){
  tufts.push([j*.078,.189+.006*j*j+.015*sin(j*2),.279-.003*j*j,.061,.058+curl*.4,.046+curl])
 }
 mesh(2,lobes(tufts,.026+curl),{...matte,...tint})
 if(horns)for(const s of [-1,1]){
  const spiral=series(46,t=>{
   const a=2.33-6.45*t,r=(.109+.00031*hornSize)*(1-.67*t)
   return [s*(.284+r*cos(a)),.169+r*sin(a),.24+.072*sin(pi*t)+.051*t]
  })
  const g=thread(spiral,t=>(.045+.00024*hornSize)*(1-.83*t)*(1+.073*cos(tau*14*t)),84,12)
  shade(g,(x,y,z,j)=>.86+.14*cos(tau*14*Math.floor(j/12)/84))
  mesh(2,g,{color:hornColor,...tint,roughness:.51})
 }
 const front=.241+.00021*get(3).bend
 const faceColor=new T.Color(get(3).color)
 const blush=faceColor.clone().lerp(new T.Color('#e67768'),.38)
 const muzzle=faceColor.clone().multiplyScalar(1.21)
 dome(3,0,-.048,front,.262,.219,.107,{...matte,roughness:.5})
 for(const side of [-1,1]){
  const eye=.08+.00058*get(4).bend
  const depth=front+.106*Math.sqrt(1-(eye/.262)**2)
  dome(3,side*.16,-.101,front+.079,.048,.022,.009,{color:blush,...matte}).rotation.y=side*.32
  dome(4,side*eye,-.045,depth,.029,.036,.023,{roughness:.24})
  dome(4,side*eye-.008,-.034,depth+.021,.009,.009,.004,{color:'#fffdf5'})
  dome(4,side*eye+.009,-.06,depth+.02,.004,.004,.003,{color:'#ffead6'})
  dome(5,side*.039,-.137,front+.093,.059,.048,.025,{color:muzzle,...matte})
  mesh(5,thread([[0,-.128,front+.118],[.024*side,-.154,front+.117],[.052*side,-.14,front+.117]],.006,10,6),matte)
 }
 const nose=sweep(12,14,(t,a)=>{
  const radius=.004+.92*sin(pi*t)**.54
  return [(t-.5)*(.056+.00034*get(5).bend),-.116+.013*Math.abs(t*2-1)+.019*radius*cos(a),front+.119+.018*radius*sin(a)]
 })
 mesh(5,nose,{roughness:.32})
}

// Stage lights and a clear coat can clip pale petals and fleece to white.
// Preserve the hand-tinted vertex colours and let the environment contribute
// only part of the light on these small, mostly diffuse decorations.
function softFinish(material,petal){
 const thinEdge=petal?`
   // The vertex colour follows the root, the veins and the thinner lip.
   // The opacity slider still controls the whole petal, including its rim.
   float thin=smoothstep(.25,1.10,vColor.g);
   float path=mix(.73,1.18,thin)*(1.-.28*rim);
   float transmission=(1.-gl_FragColor.a)*path;
   gl_FragColor.a=1.-transmission*(1.-.65*sheen);
   surface+=vec3(.125*sheen+.037*rim);
 `:''

 material.customProgramCacheKey=()=>petal?'relief-petal':'relief-soft-finish'
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>',`
   ${studioNormal}
   vec3 dye=linearToOutputTexel(vec4(diffuseColor.rgb,1.)).rgb;
   float diffuseLight=clamp(dot(keyNormal,vec3(-.47,.50,.72)),0.,1.);
   float sheen=pow(max(0.,dot(keyNormal,vec3(-.31,.18,.933))),64.);
   float rim=pow(1.-clamp(normal.z,0.,1.),2.);
   vec3 surface=dye*(.65+.34*diffuseLight+.05*rim);
   surface+=vec3(.20*sheen*(1.-roughness));
   ${thinEdge}
   gl_FragColor.rgb=mix(surface,min(vec3(1.),gl_FragColor.rgb),.18);
   #include <premultiplied_alpha_fragment>
  `)
 }
}
export function fineRelief(part,tools){
 const add=tools.mesh,round=tools.dome
 const finish=m=>{softFinish(m.material,part.kind===18&&m.userData.component<10);return m}
 tools={...tools,mesh:(...args)=>finish(add(...args)),dome:(...args)=>finish(round(...args))}
 if(part.kind===18)flower(tools,part.color)
 if(part.kind===19)ribbon(tools,part.backed)
 if(part.kind===20)knit(tools)
 if(part.kind===21)animal(part,tools)
}
