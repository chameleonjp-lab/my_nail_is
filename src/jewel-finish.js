import * as T from 'three'
import {FACE_COUNT} from './contact.mjs'
import {holds} from './outline.mjs'

// Look up the studio lights by the visible surface normal, in camera space.
// Both renderers use the same reflection field. RGB scales the pigment, A is
// the colourless reflection that survives a change in the pigment opacity.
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
  if(finish==='pearl'){
   const shell=bell((z-.55)/.23)
   l=.5+.46*fill+.16*z-.17*shell+.15*edge
   r=.12*shell+.08*bell((v+.63)/.23)
   b=.17*(1-fill)+.1*edge
   s=.78*main+.3*strip+.21*kick+.22*edge+.13*bell((v+.62)/.16)
  }else if(finish==='crystal'){
   const flash=bell((v+.38)/.106)*bell((u-.22)/.43)
   l=.29+.66*fill+.44*bell((v+.42)/.20)+.39*bell((u-.39)/.14)-.3*bell((u+.15)/.09)
   b=.16*(1-fill)
   const window=bell((x+.48)/.115)*bell((y-.02)/.215)
   s=.85*main+.95*strip+.7*kick+.43*edge+.7*flash+.3*(1-z)+.91*window
  }else{
   const horizon=bell((v+.19)/.115)
   l=.38+.53*fill+.42*bell((u+.35)/.25)+.69*bell((v+.52)/.22)-.49*horizon
   l+=.32*edge-.35*bell((u-.27)/.1)
   l=Math.max(.19,l)
   r=.10*(1-fill)
   b=.05*fill
   s=.47*main+.88*strip+.82*kick+.54*edge+.56*bell((v-.23)/.058)*bell(u/.67)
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
   vec4 lightSample=texture2D(jewelField,normal.xy*(63.5/128.)+.5);
   float sparkle=lightSample.a*jewelGlint;
   vec3 pigment=linearToOutputTexel(vec4(diffuseColor.rgb,1.)).rgb;
   vec3 tint=pigment*lightSample.rgb*(255./120.);
   float coverage=gl_FragColor.a;
   gl_FragColor.a=coverage+sparkle*(1.-coverage);
   gl_FragColor.rgb=(mix(tint,gl_FragColor.rgb,.16)*coverage+vec3(sparkle))/max(gl_FragColor.a,.0001);
   #include <premultiplied_alpha_fragment>
  `)
 }
}

// Diffuse contact shadow. Blur the existing footprint, including the hole
// in a frame. Keep the small mask shared across sizes and colours.
const masks=new Map()
function mask(kind,plans){
 if(masks.has(kind))return masks.get(kind)
 const side=64,alpha=new Float32Array(side*side),tmp=alpha.slice()
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const p=[(x-32)/42-.032,(y-32)/42+.061]
  if(plans.some(o=>holds(o.edge,p)&&!(o.hole&&holds(o.hole,p)))&&(kind!==1||Math.hypot(...p)>.165))alpha[y*side+x]=1
 }
 const blur=(src,dst,d)=>{
  for(let i=0;i<src.length;i++)dst[i]=((src[i-2*d]||0)+2*(src[i-d]||0)+3*src[i]+2*(src[i+d]||0)+(src[i+2*d]||0))/9
 }
 for(let i=0;i<5;i++){blur(alpha,tmp,1);blur(tmp,alpha,side)}
 const data=new Uint8Array(side*side*4)
 for(let i=0;i<alpha.length;i++){
  data[i*4]=data[i*4+1]=data[i*4+2]=255
  data[i*4+3]=Math.round(95*alpha[i])
 }
 const map=new T.DataTexture(data,side,side)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 masks.set(kind,map);return map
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
 const radius=1.1*item.scale.x
 function vertex(k){
  if(used.has(k))return used.get(k)
  p.fromBufferAttribute(position,k).addScaledVector(dir.fromBufferAttribute(normal,k),.000008).applyMatrix4(inv)
  uv.push(.5+p.x*42/64,.5+p.y*42/64)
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
 const previous=parent.children.find(m=>m.material?.userData.contact)
 if(previous){
  previous.geometry.dispose();previous.geometry=g
  return
 }
 const material=new T.MeshBasicMaterial({map:mask(part.kind,plans),color:0x260915,transparent:true,depthWrite:false,opacity:1-(part.clarity||0)})
 material.userData.contact=true
 const shadow=new T.Mesh(g,material)
 shadow.raycast=()=>{};shadow.userData.moving=true;shadow.renderOrder=2.9
 parent.add(shadow)
}
