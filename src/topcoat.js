// The coat that goes over everything else: colour, drawing, stickers and ornaments.
import * as T from 'three'
import {applyOptics,optical,trueColour} from './optics.js'
import {FACE_COUNT} from './contact.mjs'
export const coats=['','ツヤ','マット','ラメ','パール','オーロラ','色つき']
const GLOSS=1,MATTE=2,GLITTER=3,PEARL=4,AURORA=5,TINT=6
export const coloured=k=>k===GLITTER||k===TINT
export const sameCoat=(a,b)=>(a?[a.kind,a.deep,a.color]:[0]).join()===(b?[b.kind,b.deep,b.color]:[0]).join()
// How the surface itself shines below the coat.
export const shine=(finish,coat)=>(coat?coat.kind===MATTE:finish===1)?{roughness:.8,clearcoat:.03}:coat?{roughness:.12,clearcoat:1}:{roughness:.22,clearcoat:.85}
const states=new Map()
function sparkle(kind,color){
 const key=kind+color
 if(!states.has(key)){
  const s=optical(null,'coat',{kind:kind===GLITTER?'glitter':'aurora',color:kind===GLITTER?color:'#ffffff'})
  const amount=kind===GLITTER?235:kind===PEARL?66:185
  for(let i=3;i<s.field.length;i+=4)s.field[i]=amount
  if(states.size>12)states.clear()
  states.set(key,s)
 }
 return states.get(key)
}
let black
// A clear film only adds light. What lies below stays visible in its own colour.
function clear(kind,color){
 const milk=kind===PEARL?.1:0,amount=[1,1,.45,1,.3,.5][kind].toFixed(2)
 if(!black){black=document.createElement('canvas');black.width=black.height=4;const c=black.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,4,4)}
 const m=new T.MeshPhysicalMaterial({map:new T.CanvasTexture(black),transparent:true,depthWrite:false,roughness:kind===MATTE?.72:.07,clearcoat:kind===MATTE?0:1,clearcoatRoughness:.05,envMapIntensity:kind===MATTE?.5:1,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
 m.customProgramCacheKey=()=>'clear-coat'+kind
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <premultiplied_alpha_fragment>','gl_FragColor.rgb=gl_FragColor.rgb*'+amount+'+'+milk.toFixed(3)+'*vec3(1.,.96,.97);gl_FragColor.a=min(1.,'+milk.toFixed(3)+'+.5*max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)));')}
 if(kind>MATTE)applyOptics(m,sparkle(kind,color))
 return m
}
export function coatMesh(source,coat){
 if(!coat||coat.kind<GLITTER&&!coat.deep)return null
 const at=source.attributes,g=new T.BufferGeometry(),pos=new Float32Array(3*FACE_COUNT)
 for(let i=0;i<FACE_COUNT;i++){
  const a=i%49/24-1,b=Math.floor(i/49)/27-1
  // A thick layer is highest in the middle and thin along the rim.
  const lift=(.02+(coat.deep?.75*(1-a**6)*(1-b**8):0))/1000
  pos[3*i]=at.position.getX(i)+at.normal.getX(i)*lift
  pos[3*i+1]=at.position.getY(i)+at.normal.getY(i)*lift
  pos[3*i+2]=at.position.getZ(i)+at.normal.getZ(i)*lift
 }
 const index=source.index.array,faces=[]
 for(let i=0;i<index.length;i+=3)if(Math.max(index[i],index[i+1],index[i+2])<FACE_COUNT)faces.push(index[i],index[i+1],index[i+2])
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(at.uv.array.slice(0,2*FACE_COUNT),2));g.setIndex(faces);g.computeVertexNormals()
 let m
 if(coat.kind===TINT){
  m=new T.MeshPhysicalMaterial({color:coat.color,transparent:true,opacity:.42,depthWrite:false,roughness:.1,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1})
  trueColour(m)
 }else m=clear(coat.kind,coat.color)
 const n=new T.Mesh(g,m);n.userData.film=coat.kind===TINT?'tint':'clear';n.userData.moving=true;n.renderOrder=2
 return n
}
// Ornaments stand above a thin coat, so the coat shows on each of them.
export function coatPart(item,coat){
 if(!coat)return
 item.traverse(n=>{
  const m=n.material;if(!m)return
  if(coat.kind===MATTE){m.roughness=.82;m.clearcoat=0;m.metalness*=.55;m.envMapIntensity=.55;return}
  m.clearcoat=1;m.clearcoatRoughness=.04;m.roughness*=.85
  if(coat.kind===AURORA||coat.kind===PEARL){m.iridescence=coat.kind===AURORA?1:.45;m.iridescenceIOR=1.7}
  if(coloured(coat.kind))m.color.lerp(new T.Color(coat.color),coat.kind===TINT?.34:.12)
 })
}
