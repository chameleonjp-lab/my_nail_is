import * as T from 'three'
import {FACE_COUNT} from './contact.mjs'
import {holds,oval} from './outline.mjs'

// Look up the studio lights by the visible surface normal, in camera space.
// Both renderers use the same reflection field. RGB scales the pigment, A is
// the colourless reflection that survives a change in the pigment opacity.
// Transform the view normal into the frame of the movable key light.
// The table is defined with its key pointing along (-3,4,6).
// The side lights need no extra textures or passes when the user turns it.
export const studioNormal=`
 vec3 keyNormal=normal;
 #if NUM_DIR_LIGHTS > 0
  vec2 keyXY=directionalLights[0].direction.xy;
  float keyLength=length(keyXY);
  if(keyLength>.0001){
   keyXY/=keyLength;
   vec2 axes=vec2(dot(keyXY,vec2(-.6,.8)),dot(keyXY,vec2(-.8,-.6)));
   keyNormal.xy=vec2(dot(normal.xy,axes),dot(normal.xy,vec2(-axes.y,axes.x)));
  }
 #endif
`
const fields=new Map()
const bell=x=>Math.exp(-x*x)
const size=128
function studio(finish){
 if(fields.has(finish))return fields.get(finish)
 const pixels=new Uint8ClampedArray(size*size*4)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=2*i/(size-1)-1,y=2*j/(size-1)-1,z=Math.sqrt(Math.max(0,1-x*x-y*y))
  const u=x-.36*y,v=y+.26*x
  const fill=Math.max(0,.74*z-.43*x+.5*y)
  const main=bell((x+.31)/.16)*bell((y-.32)/.21)
  const strip=bell((u+.42)/.058)*bell((v-.21)/.5)
  const kick=bell((u-.61)/.085)*bell((v+.17)/.39)
  const edge=bell((z-.32)/.11)
  let l,r=0,b=0,s
  // A narrow, bright window inside a broader reflection keeps an enamel
  // surface luminous without washing out its curvature on pale colours.
  const window=bell((u+.405)/.061)*bell((v-.17)/.092)
  // A second slim pane and a dark gap between panes give small stones
  // separated reflections, even at a thumbnail's sampling density.
  const pane=bell((u+.235)/.040)*bell((v-.14)/.39)
  const card=bell((u+.313)/.042)*bell((v-.18)/.43)
  if(finish==='pearl'){
   const shell=bell((z-.55)/.21),bounce=bell((v+.64)/.18)
   l=.48+.35*fill+.16*z-.12*shell+.13*edge+.08*bounce-.10*card
   r=.07*shell+.08*bounce
   b=.09*(1-fill)+.06*edge+.045*bell((u-.42)/.23)
   s=.22*main+.78*window+.12*strip+.14*kick+.14*edge+.12*bounce
   s+=.22*bell((u+.28)/.033)*bell((v-.24)/.055)+.29*pane
  }else if(finish==='satin'){
   const thread=bell((v-.26)/.085)
   l=.34+.61*fill+.18*edge+.16*bell((u+.35)/.32)-.24*bell((v+.19)/.14)
   r=.03*(1-fill)
   s=.15*main+.46*strip+.35*kick+.19*edge+.24*thread+.26*window+.32*pane
  }else if(finish==='crystal'){
   // Return from the lower cuts. Cool reflected sky and warm dark cards
   // alternate across the crown. Offset the colour channels at the edge
   // of a white strip, leaving the transmitted colour under user control.
   const band=(t,w)=>bell((u-t)/w)
   const skylight=band(-.36,.13)*bell((v-.16)/.61)
   const slot=bell((v-.16)/.068)*bell((u-.35)/.47)
   const bounce=bell((v+.4)/.081)*bell((u-.04)/.62)
   const dark=bell((v+.18)/.082)+.86*band(.22,.086)
   l=Math.max(.085,.34+.35*fill+.58*band(.47,.112)+.19*skylight+.39*bounce-.51*dark-.14*card)
   r=.075*bounce+.19*band(-.29,.041)
   b=.09*(1-fill)+.24*band(-.45,.039)+.12*slot
   s=.12*main+.99*strip+.62*kick+.94*slot+.54*bounce+.10*edge+.18*skylight+.94*pane
  }else{
   const horizon=bell((v+.19)/.105),bounce=bell((v+.49)/.176)
   l=.27+.51*fill+.27*bell((u+.35)/.25)+.61*bounce-.53*horizon
   l+=.38*edge-.34*bell((u-.27)/.088)-.22*card
   l=Math.max(.13,l)
   r=.08*(1-fill)
   b=.035*fill
   s=.31*main+.51*strip+.68*kick+.38*edge+.43*bell((v-.23)/.049)*bell(u/.67)
   s+=.46*window+.34*bell((v+.59)/.037)*bell((u-.21)/.55)+.42*pane
  }
  const k=(j*size+i)*4
  pixels[k]=120*(l+r);pixels[k+1]=120*l;pixels[k+2]=120*(l+b);pixels[k+3]=255*s
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,size)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 fields.set(finish,map)
 return map
}

export function polish(mesh,finish){
 const mat=mesh.material,map=studio(finish)
 // A gentle dome in the plate normals breaks up a reflection without
 // changing the silhouette, support surface or collision geometry.
 if(mesh.geometry.type==='ExtrudeGeometry'){
  const {position:p,normal:n}=mesh.geometry.attributes
  const v=new T.Vector3()
  for(let i=0;i<p.count;i++)if(n.getZ(i)>.999){
   v.set(1.42*p.getX(i),1.28*p.getY(i),1).normalize()
   n.setXYZ(i,v.x,v.y,v.z)
  }
 }
 mat.userData.studio=map
 mat.customProgramCacheKey=()=>'jewel-studio'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.jewelField={value:map}
  shader.uniforms.jewelGlint=mat.userData.glint||{value:1}
  shader.fragmentShader='uniform sampler2D jewelField;\nuniform float jewelGlint;\n'+shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>',`
   ${studioNormal}
   vec4 lightSample=texture2D(jewelField,keyNormal.xy*(63.5/128.)+.5);
   float sparkle=lightSample.a*jewelGlint;
   // Concentrate the key light in a few bright but bounded facets.
   sparkle+=.72*sparkle*(1.-sparkle);
   vec3 pigment=linearToOutputTexel(vec4(diffuseColor.rgb,1.)).rgb;
   vec3 tint=pigment*lightSample.rgb*(255./120.);
   float coverage=gl_FragColor.a;
   gl_FragColor.a=coverage+sparkle*(1.-coverage);
   // A white reflection covers pigment. Adding it to the full colour
   // would turn many pale facets into the same clipped white triangle.
   vec3 surface=mix(tint,min(gl_FragColor.rgb,vec3(1.)),.16);
   float peak=max(max(surface.r,surface.g),surface.b);
   float excess=max(0.,peak-.82);
   surface*=1.-excess*excess/((excess+.18)*max(.82,peak));
   gl_FragColor.rgb=(surface*coverage*(1.-sparkle)+vec3(sparkle))/max(gl_FragColor.a,.0001);
   #include <premultiplied_alpha_fragment>
  `)
 }
}

// Diffuse contact shadow. Blur the existing footprint, including the hole
// in a frame. Keep the small mask shared across sizes and colours.
const masks=new Map()
const maskScale=p=>42*Math.min(1,120/(p.form3d?.width??100))
function mask(part,plans){
 const {kind,relief}=part,key=kind===21&&relief?.body?'body':kind
 const altered=!!part.form3d
 if(!altered&&masks.has(key))return masks.get(key)
 // The round working area for editing relief strokes would cast an opaque
 // disc. Use small footprints under the actual folds and petals instead.
 if(!altered&&kind===18)plans=Array.from({length:5},(_,i)=>{
  const a=Math.PI/2+i*2*Math.PI/5
  return {edge:oval(.265*Math.cos(a),.265*Math.sin(a),.209,.151,a)}
 })
 if(!altered&&kind===19)plans=[-1,1].flatMap(side=>[
  {edge:oval(side*.214,.11,.224,.119,side*.28)},
  {edge:oval(side*.131,-.235,.18,.062,-side*.83)}
 ])
 if(!altered&&kind===20)plans=[{edge:oval(0,0,.138,.455)},...[-1,1].map(s=>({edge:oval(s*.237,0,.067,.445)}))]
 if(!altered&&kind===21)plans=relief.body?[{edge:oval(-.205,.065,.23,.235)},{edge:oval(.105,0,.357,.24)}]:[{edge:oval(0,0,.384,.389)}]
 const scale=maskScale(part),side=64,alpha=new Float32Array(side*side),tmp=alpha.slice()
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const p=[(x-31.5)/scale,(y-31.5)/scale]
  if(plans.some(o=>holds(o.edge,p)&&!(o.hole&&holds(o.hole,p)))&&(kind!==1||Math.hypot(...p)>.165))alpha[y*side+x]=1
 }
 const blur=(src,dst,d)=>{
  for(let i=0;i<src.length;i++)dst[i]=((src[i-2*d]||0)+2*(src[i-d]||0)+3*src[i]+2*(src[i+d]||0)+(src[i+2*d]||0))/9
 }
 // Contact stays tight and nearly centred. Only the soft cast shadow
 // spreads towards the side opposite the key light.
 blur(alpha,tmp,1);blur(tmp,alpha,side)
 const contact=alpha.slice()
 for(let i=0;i<5;i++){blur(alpha,tmp,1);blur(tmp,alpha,side)}
 const data=new Uint8Array(side*side*4)
 for(let i=0;i<alpha.length;i++){
  data[i*4]=data[i*4+1]=data[i*4+2]=255
  data[i*4+3]=Math.round(67*contact[i]+73*(alpha[i+2*side-1]||0))
 }
 const map=new T.DataTexture(data,side,side)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 if(!altered)masks.set(key,map)
 return map
}

// A single bounds table per nail keeps the work of placing a row small.
// Test triangles by their extents so a tiny stud still casts a shadow
// when it fits entirely between vertices on a long tip.
const patches=new WeakMap()
function surfacePatches(geometry){
 const p=geometry.attributes.position,idx=geometry.index
 const cached=patches.get(geometry)
 if(cached&&cached.position===p&&cached.index===idx&&cached.v===p.version&&cached.i===idx.version)return cached.bounds
 const bounds=[]
 for(let k=0;k<idx.count;k+=3){
  const a=idx.array[k],b=idx.array[k+1],c=idx.array[k+2]
  if(Math.max(a,b,c)>=FACE_COUNT)continue
  const x=p.getX(a),y=p.getY(a),u=p.getX(b),v=p.getY(b),s=p.getX(c),t=p.getY(c)
  bounds.push(Math.min(y,v,t),Math.max(y,v,t),Math.min(x,u,s),Math.max(x,u,s),k)
 }
 const packed=new Float32Array(bounds)
 patches.set(geometry,{bounds:packed,position:p,index:idx,v:p.version,i:idx.version})
 return packed
}

// Reuse only the nearby nail triangles. The shadow cannot extend into
// space at the tip, be picked, or affect the height of a mounted stone.
export function shade(item,geometry,part,plans){
 const parent=item.children[0]
 parent.updateMatrix();item.updateMatrix()
 const inv=item.matrix.clone().invert(),local=parent.matrix.clone().invert()
 const n=new T.Vector3(0,0,1).applyQuaternion(item.quaternion)
 const p=new T.Vector3(),dir=new T.Vector3()
 const {position,normal}=geometry.attributes,index=geometry.index.array
 const vertices=[],uv=[],faces=[],used=new Map()
 const scale=maskScale(part),radius=1.1*item.scale.x*42/scale
 function vertex(k){
  if(used.has(k))return used.get(k)
  p.fromBufferAttribute(position,k).addScaledVector(dir.fromBufferAttribute(normal,k),.000008).applyMatrix4(inv)
  uv.push(.5+p.x*scale/64,.5+p.y*scale/64)
  p.applyMatrix4(local);vertices.push(p.x,p.y,p.z)
  const i=vertices.length/3-1;used.set(k,i);return i
 }
 const bounds=surfacePatches(geometry),{x,y}=item.position
 for(let j=0;j<bounds.length;j+=5){
  if(bounds[j]>y+radius||bounds[j+1]<y-radius||bounds[j+2]>x+radius||bounds[j+3]<x-radius)continue
  const k=bounds[j+4],a=index[k],b=index[k+1],c=index[k+2]
  if(dir.fromBufferAttribute(normal,a).dot(n)<.3)continue
  faces.push(vertex(a),vertex(b),vertex(c))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(faces);g.computeVertexNormals()
 // A translucent flower cannot cast the shadow of an opaque disc.
 // Approximate the two rings of petals with the larger outside tier
 // covering twice the area. Retain contact at the centre of the blossom.
 let opacity=1-(part.clarity||0)
 if(part.kind===18&&part.relief?.fine){
  let transmitted=0
  for(let k=0;k<10;k++)transmitted+=(k<5?2:1)*T.MathUtils.clamp(part.relief[k]?.sheer??part.relief.sheer??24,0,75)
  opacity=1-.62*transmitted/1500
 }
 if(part.form3d)opacity*=.22+.78*(part.form3d.opacity??100)/100
 const previous=parent.children.find(m=>m.material?.userData.contact)
 if(previous){
  previous.geometry.dispose();previous.geometry=g;previous.material.opacity=opacity
  return
 }
 const material=new T.MeshBasicMaterial({map:mask(part,plans),color:0x260915,transparent:true,depthWrite:false,opacity})
 if(part.form3d)material.addEventListener('dispose',()=>material.map.dispose())
 material.userData.contact=true
 const shadow=new T.Mesh(g,material)
 shadow.raycast=()=>{};shadow.userData.moving=true;shadow.renderOrder=part.kind>=18?.9:2.9
 parent.add(shadow)
}
