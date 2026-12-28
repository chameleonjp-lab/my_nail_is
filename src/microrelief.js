import {inkMask} from './curves.mjs'
import {attachMaterials} from './material-light.mjs'
// Surface slopes in the same UV frame as the cured paint. Keep them separate
// from the shape mesh: contact, mounted stones and recorded file cuts depend
// on the actual outline. Dimensions are mm; small relief amplitudes below
// are visual approximations in micrometres, not measured gel thickness.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {depthAt,lowerAt,ornaments} from './band.mjs'
import {ratioOf,sealLayer} from './stickers.js'
import {coatStart} from './reflection.js'
import {bakePowder} from './powder.mjs'

const W=256,H=448,N=W*H,SLOPE=.18
const clamp=n=>Math.max(0,Math.min(255,Math.round(n)))
const height=new Float32Array(N),smooth=new Float32Array(N)
const edge=new Float32Array(W),bottom=new Float32Array(W)
const noise=i=>{
 let n=Math.imul(i+101,0x9e3779b1)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 return ((n^(n>>>15))&65535)/65535-.5
}

// Drawing the existing paths also respects offsets, rotated grids, wave
// clips, the tip's projected dot positions and holes cut into a decal.
function addPatterns(s,ratio,spec){
 const {weave,band,seals}=s
 if(!weave&&!band?.lineWidth&&!band?.dots&&!seals?.length)return
 const a=document.createElement('canvas')
 a.width=W;a.height=H
 const ctx=a.getContext('2d',{willReadFrequently:true})
 const mix=(amplitude,mask)=>{
  const pixels=ctx.getImageData(0,0,W,H).data
  for(let k=0;k<N;k++){
   const alpha=pixels[4*k+3]/255
   if(alpha)height[k]=height[k]*(1-mask*alpha)+amplitude*alpha
  }
  ctx.clearRect(0,0,W,H)
 }
 if(weave){
  const b=band&&{...band,dots:false,lineWidth:0}
  // Paint the two sets of strands independently; height is not a function
  // of the pigment's luminance. Raised yarn must cross even darker yarn.
  for(const axis of ['x','y']){
   const w={...weave,cells:null,[axis==='x'?'y':'x']:null}
   if(w[axis]?.strands)w[axis]={...w[axis],relief:true}
   ornaments(ctx,{weave:w,band:b,curves:s.curves},ratio/1.75)
   mix(weave.kind==='tweed'?28:weave.kind==='grid'?11:6,axis==='x'?.45:.28)
  }
 }
 if(band?.dots||band?.lineWidth){
  ornaments(ctx,{...s,weave:null},ratio/1.75,spec)
  mix(band.metal?17:13,.72)
 }
 if(seals?.length){
  ctx.drawImage(sealLayer(seals,ratio),0,0,W,H)
  mix(seals.some(x=>x.detail?.style==='ribbon')?24:17,.82)
 }
 a.width=0
}

function base(s,width,length,powder){
 height.fill(0)
 const {layer,band}=s,thickness=layer?.heightMap,light=layer?.optics
 const stack=light?.powders
 const masked=band?.ink==='tip'||band?.ink==='body'
 if(masked)for(let x=0;x<W;x++){
  const u=(x+.5)/W
  edge[x]=depthAt(band,u)*H
  bottom[x]=band.stripe?lowerAt(band,u)*H:0
 }
 if(!powder&&stack?.length)powder=bakePowder(stack,width,length)
 const grains=powder?.length===N*4&&stack?.some(q=>q.tool==='glitter'||q.tool==='foil')
 if(!thickness&&!light&&!grains)return
 const flake=grains&&stack.some(q=>q.tool==='foil')?11:4.8
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k++){
  if(masked){
   const inside=band.stripe?y+.5>=edge[x]&&y+.5<=bottom[x]:y+.5<=edge[x]
   if(inside!==(band.ink==='tip'))continue
  }
  // The mesh already carries the bulk of a raised stroke. Retain a small
  // fraction of the fine edge detail, bounded even for layered gel.
  let h=thickness?Math.min(thickness[k],260)*.05:0
  if(light){
   const n=((y>>1)*128+(x>>1))*4,kind=light.ink[n+3]&127
   if(kind===1){
    const f=light.field,amount=f[n+3]/255
    const aligned=((f[n]-128)*noise(k+W)+(f[n+1]-128)*noise(k+1))/127
    h+=.85*(noise(k)+amount*.65*aligned)
   }else if(kind===4||kind===5)h+=light.field[n+3]/255*(1+noise(k)*3)
  }
  if(grains)h+=flake*powder[4*k+3]/255
  height[k]=h
 }
}

function slopes(out,w,h,dx,dy){
 // A small tent filter spreads the specular edge over the adjacent coat.
 // Mipmaps then integrate opposite slopes when the camera pulls away.
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
  const l=x?k-1:k,r=x<w-1?k+1:k
  smooth[k]=(height[l]+2*height[k]+height[r])*.25
 }
 for(let k=0;k<w*h;k++)height[k]=(smooth[k<w?k:k-w]+2*smooth[k]+smooth[k+w>=w*h?k:k+w])*.25
 const sx=127.5/(2*dx*SLOPE),sy=127.5/(2*dy*SLOPE)
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
  const j=k*4
  const flat=x<3&&y<3 // reserved inner shell and seam texel
  out[j]=flat?128:clamp(127.5+(height[x?k-1:k]-height[x<w-1?k+1:k])*sx)
  out[j+1]=flat?128:clamp(127.5+(height[y?k-w:k]-height[y<h-1?k+w:k])*sy)
  out[j+2]=255
  out[j+3]=255
 }
 return out
}

// A plain, self-levelled coat has much softer longitudinal undulations than
// a pile of threads. Share one small field across all solid-colour nails.
let plain
function smoothFilm(){
 if(plain)return plain
 const w=64,h=112
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)height[y*w+x]=
  1.1*Math.sin(x*.61+.7*Math.sin(y*.13))+.65*Math.sin(x*.87-y*.17)+.55*noise(y*w+x)
 plain=slopes(new Uint8Array(4*w*h),w,h,160,160)
 return plain
}
// Estimate the narrow contact shadows between higher neighbouring strands.
// Pack them into the unused alpha channel of the slope texture. There is
// no change in base colour on a flat stitch or outside the clipped weave.
function yarnShadows(mat,data){
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
  const i=y*W+x,here=height[i]
  const ridge=Math.max(height[i-2],height[i+2])+Math.max(height[i-2*W],height[i+2*W])
  data[4*i+3]=255-Math.min(70,Math.round(Math.max(0,ridge-2*here)*2.8))
 }
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.userData.yarnShadows=true
 mat.customProgramCacheKey=()=>key+'-yarn'
 mat.onBeforeCompile=function(shader,r){
  previous.call(this,shader,r)
  shader.fragmentShader=shader.fragmentShader.replace(coatStart,`
   #ifdef USE_NORMALMAP
    float strand=texture2D(normalMap,vNormalMapUv).a;
    outgoingLight*=mix(1.,strand,clamp(normalScale.x/.18,0.,1.));
   #endif
  `+coatStart)
 }
}
export function applyMicrorelief(mat,s,width,length,spec,powder){
 if(!mat.map||mat.normalMap||!(width>0&&length>0))return
 if(s.materials?.length)attachMaterials(mat,s.materials,width,length)
 let data,w=W,h=H
 if(!s.layer&&!s.weave&&!s.seals?.length&&!s.band){
  if(s.sheer===3)return
  data=smoothFilm();w=64;h=112
 }else{
  const ratio=spec?ratioOf(spec,s):Math.max(.3,Math.min(1.6,1.75*width/length))
  base(s,width,length,powder)
  const mask=inkMask(s.curves,ratio/1.75)
  if(mask)for(let k=0;k<N;k++)height[k]*=1-mask[k]/255
  addPatterns(s,ratio,spec)
  data=slopes(new Uint8Array(4*N),W,H,1000*width/W,1000*length/H)
 }
 if(s.weave?.kind==='tweed')yarnShadows(mat,data)
 const tex=new DataTexture(data,w,h)
 tex.magFilter=LinearFilter;tex.minFilter=LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 mat.normalMap=tex
 const scale=SLOPE*(s.coat?.deep?.7:1)
 mat.normalScale.set(scale,scale)
 mat.needsUpdate=true
 function release(){
  tex.dispose()
  mat.removeEventListener('dispose',release)
 }
 mat.addEventListener('dispose',release)
 return tex
}
