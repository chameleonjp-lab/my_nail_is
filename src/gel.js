import {BackSide,DoubleSide,BufferAttribute,CanvasTexture,DepthTexture,Mesh,MeshBasicMaterial,PlaneGeometry,
 SRGBColorSpace,Vector2,Vector4,WebGLRenderTarget} from 'three'
// Only a view through a translucent coat needs a second image. It belongs
// to this camera and frame, never to a saved work or an undo step.
const behind={value:null},depth={value:null},view={value:new Vector4()}
const buffers=new WeakMap(),size=new Vector2()
const vertex='attribute float gelDepth; varying float gelPath;\n'
const fragment=`
 varying float gelPath;
 uniform sampler2D gelScene,gelZ;
 uniform vec4 gelView;
 uniform float gelEta;
`
// Both cameras are orthographic. Empty pixels stay transparent in exports.
const bend=`
 if(gl_FrontFacing && gelPath>0. && gelView.x>0. && gl_FragColor.a<.999){
   vec3 through=refract(vec3(0.,0.,-1.),normal,gelEta);
   float path=gelPath/max(.5,-dot(through,normal));
   vec2 uv0=gl_FragCoord.xy*gelView.xy;
   vec2 displaced=uv0+through.xy*path*gelView.zw;
   if(all(greaterThan(displaced,vec2(0.)))&&all(lessThan(displaced,vec2(1.)))){
     vec4 under=texture2D(gelScene,displaced);
     if(under.a>.995 && texture2D(gelScene,uv0).a>.995 && texture2D(gelZ,displaced).r>=gl_FragCoord.z-.000015){
       vec3 passed=linearToOutputTexel(vec4(under.rgb,1.)).rgb;
       gl_FragColor=vec4(mix(passed,gl_FragColor.rgb,gl_FragColor.a),1.);
     }
   }
 }
`
export function fitGel(g,mat,s,points){
 const n=points.length/2,a=new Float32Array(g.attributes.position.count)
 let sum=0
 for(let i=0;i<n;i++){
  const x=i%49/24-1,y=Math.floor(i/49)/27-1
  const top=s.coat?.deep?.75*(1-x**6)*(1-y**8):0
  const mm=points[i][2]-points[i+n][2]+top
  a[i]=Math.max(.06,Math.min(2.6,mm))*.001;sum+=a[i]
 }
 // Duplicated rim and inner shell stay zero, preventing a second bend.
 g.setAttribute('gelDepth',new BufferAttribute(a,1))
 if(mat.userData.gel)return
 const gel=mat.userData.gel={ior:1.49,thickness:sum/n}
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-gel1'
 mat.onBeforeCompile=function(shader,r){
  prev.call(this,shader,r)
  Object.assign(shader.uniforms,{gelScene:behind,gelZ:depth,gelView:view,gelEta:{value:1/gel.ior}})
  shader.vertexShader=vertex+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gelPath=gelDepth;')
  shader.fragmentShader=fragment+shader.fragmentShader.replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n'+bend)
 }
}
// Woven stripes make the bend at the free edge visible without marking the nail.
let fabric
function backdrop(camera){
 if(!fabric){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d'),bg=c.createLinearGradient(0,0,1024,830)
  bg.addColorStop(0,'#ded2cf');bg.addColorStop(.48,'#fcf5ec');bg.addColorStop(1,'#e1d4cb')
  c.fillStyle=bg;c.fillRect(0,0,1024,1024)
  c.translate(512,512);c.rotate(-.36)
  for(let x=-768;x<768;x+=48){
   c.fillStyle='#74505a88';c.fillRect(x,-800,4,1600)
   c.fillStyle='#ffffffdb';c.fillRect(x+4,-800,2,1600)
   c.fillStyle='#a3784eb0';c.fillRect(x+10,-800,1.6,1600)
  }
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace
  fabric=new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({map:t,toneMapped:false}))
  fabric.renderOrder=-100;fabric.userData.studioFabric=true
 }
 const span=Math.max(camera.right-camera.left,camera.top-camera.bottom)/camera.zoom
 fabric.scale.set(span,span,1)
 fabric.position.copy(camera.position)
 fabric.position.z-=camera.far-.05
 return fabric
}
export function releaseGelBuffer(renderer){
 const rt=buffers.get(renderer)
 if(rt){rt.dispose();buffers.delete(renderer)}
}
// Three reinitialises its GL caches on context restore. Detach the old
// buffer/texture listeners now, including maps bound by the custom shaders.
// Keep the CPU-side canvases, materials and editing state for re-upload.
export function releaseStudioBuffers(renderer,scene,hands){
 releaseGelBuffer(renderer)
 const resources=new Set()
 function collect(o){
  if(o.geometry)resources.add(o.geometry)
  if(o.skeleton?.boneTexture)resources.add(o.skeleton.boneTexture)
  for(const m of [].concat(o.material||[])){
   const uniforms=renderer.properties.get(m).uniforms
   if(!uniforms)continue
   for(const u of Object.values(uniforms)){
    const t=u?.value
    if(t?.isTexture&&!t.isRenderTargetTexture)resources.add(t)
   }
  }
 }
 scene.traverse(collect)
 for(const h of Object.values(hands))h.photo.model.traverse(collect)
 if(fabric)collect(fabric)
 for(const item of resources)item.dispose()
}
function draw(renderer,scene,camera){
 if(!renderer.isWebGLRenderer)return renderer.render(scene,camera)
 let needed=false
 const omit=new Set(),inner=new Set()
 scene.traverseVisible(o=>{
  if(!o.material?.visible||!o.layers.test(camera.layers))return
  if(o.material.userData.gel){
   needed=true
   // A double-sided sheer shell also carries colour on its lower face.
   // Preserve it in the transmitted light, without sampling the front again.
   if(o.material.side===DoubleSide){inner.add(o.material);return}
  }
  if(o.material.userData.gel||o.userData.film||o.userData.w||o.userData.guide)omit.add(o.material)
 })
 if(!needed)return renderer.render(scene,camera)
 const old=renderer.getRenderTarget()
 if(old)size.set(old.width,old.height)
 else renderer.getDrawingBufferSize(size)
 const w=size.x,h=size.y
 if(!w||!h)return
 const scale=Math.min(1,1600/Math.max(w,h))
 const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
 let target=buffers.get(renderer)
 if(!target){
  target=new WebGLRenderTarget(width,height,{colorSpace:SRGBColorSpace,depthTexture:new DepthTexture(width,height)})
  buffers.set(renderer,target)
 }else target.setSize(width,height)
 try{
  for(const m of omit)m.visible=false
  for(const m of inner){m.side=BackSide;m.needsUpdate=true}
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
 }finally{
  renderer.setRenderTarget(old)
  for(const m of omit)m.visible=true
  for(const m of inner){m.side=DoubleSide;m.needsUpdate=true}
 }
 try{
  behind.value=target.texture;depth.value=target.depthTexture
  view.value.set(1/w,1/h,camera.projectionMatrix.elements[0]/2,camera.projectionMatrix.elements[5]/2)
  renderer.render(scene,camera)
 }finally{
  view.value.set(0,0,0,0)
  behind.value=depth.value=null
  if(old)releaseGelBuffer(renderer)
 }
}
export function renderStudio(renderer,scene,camera,stripes=false){
 if(!stripes)return draw(renderer,scene,camera)
 const bg=backdrop(camera)
 scene.add(bg)
 try{draw(renderer,scene,camera)}finally{scene.remove(bg)}
}
