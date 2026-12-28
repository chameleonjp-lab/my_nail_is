import {DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {studioAxis,coatStart} from './reflection.js'
import {buildMaterialMaps,mapW as W,mapH as H,bytes} from './material-grains.mjs'
import {validMaterials} from './material-layers.mjs'

// A single sampler regardless of the number of edits or particle depths.
// Plane indices are uniforms, never a separate program per combination.
const head=`
uniform sampler2D localCoats;
uniform vec4 platePlanes;
uniform vec4 plateInfo;
vec4 readCoat(float plane,vec2 position){
 if(plane<0.)return vec4(0.);
 vec2 pixel=clamp(position,vec2(.012,.006),vec2(.988,.994));
 return texture2D(localCoats,vec2((pixel.x+plane)*plateInfo.y,pixel.y));
}
vec3 plateRainbow(float phi){return .54+.46*cos(phi+vec3(0.,2.0944,4.1888));}
vec3 plateUnit(vec3 v){return v*inversesqrt(max(1.e-20,dot(v,v)));}
`
const light=`
 vec2 plUV=vMapUv;
 vec2 plDx=dFdx(plUV),plDy=dFdy(plUV);
 vec3 plDx3=-dFdx(vViewPosition),plDy3=-dFdy(vViewPosition);
 float plSign=sign(plDx.x*plDy.y-plDy.x*plDx.y);
 vec3 plA=plateUnit(plSign*(plDx3*plDy.y-plDy3*plDx.y));
 vec3 plB=plateUnit(plSign*(plDy3*plDx.x-plDx3*plDy.x));
 vec3 plEye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
 vec3 plRay=reflect(-plEye,normal);
 vec2 plView=vec2(dot(plEye,plA),dot(plEye,plB));
 vec2 plP=mat2(studioAxis.x,-studioAxis.y,studioAxis.y,studioAxis.x)*plRay.xy;
 float plEdge=1.-clamp(dot(plEye,normal),0.,1.);
 vec4 plLens=readCoat(platePlanes.x,plUV);
 // Use both the surface normal and the liquid thickness to displace the
 // underlying lacquer, then sample each embedded plane at its own depth.
 vec2 plBend=plView*plateInfo.zw*plLens.r*.84;
 vec2 plShift=clamp(plUV+plBend,.001,.999);
 vec4 plBase=texture2D(map,plShift);
 float plGlint=exp(-45.*pow(abs(plP.x+.32-.18*plP.y),2.)-4.*plP.y*plP.y);
 vec2 plMotion=(plView+.26*vec2(studioAxis.x-1.,studioAxis.y))*vec2(.13,.08);
 vec4 plFixed=readCoat(platePlanes.y,plUV);
 vec4 plType=readCoat(platePlanes.y+1.,plUV);
 vec4 plMoving=readCoat(platePlanes.y,plUV+plMotion);
 float plDrift=max(plType.b,readCoat(platePlanes.y+1.,plUV+plMotion).b);
 vec4 plTone=mix(plFixed,plMoving,min(1.,2.*plDrift));
 if(any(greaterThan(abs(plUV-vec2(.004,.002)),vec2(.00005)))){
  diffuseColor.a*=1.-plLens.g;
  outgoingLight=mix(outgoingLight,plBase.rgb,plLens.a);
  outgoingLight=mix(outgoingLight,plBase.rgb,.61*plLens.r*plLens.b);
  if(platePlanes.y>=0. && plTone.a>.00001){
   vec3 pigment=plTone.rgb/max(plTone.a,.0001);
   pigment*=pigment;
   vec3 spec=mix(plType.rgb,readCoat(platePlanes.y+1.,plUV+plMotion).rgb,min(1.,2.*plDrift))/max(plTone.a,.0001);
   vec4 tune=clamp(mix(readCoat(platePlanes.y+2.,plUV),readCoat(platePlanes.y+2.,plUV+plMotion),
    min(1.,2.*plDrift))/max(plTone.a,.0001),0.,1.);
   float az=(tune.g-.5)*6.283185;
   vec2 ray=mat2(cos(az),-sin(az),sin(az),cos(az))*plP;
   float ripple=.18*plLens.r;
   float windowX=ray.x+.31-.12*ray.y+ripple;
   float spread=max(.04,tune.b)+.34*tune.r*tune.r;
   float band=exp(-windowX*windowX/(spread*spread)-1.8*ray.y*ray.y);
   float bounce=exp(-95.*pow(abs(ray.x-.55),2.)-4.*ray.y*ray.y);
   float dust=fract(52.982*fract(dot(floor(plUV*vec2(375.,655.)),vec2(.0671,.00584))));
   vec3 film=plateRainbow(8.*plEdge+2.9*ray.y+1.4*ray.x+6.283185*(tune.a-.5));
   vec3 base=mix(pigment,.35*pigment+.65*film,spec.g);
   vec3 chrome=base*(.35+.38*smoothstep(-.3,.45,ray.y)+1.43*band+.54*bounce)+.14*band;
   vec3 satin=base*(.61+.26*band+.26*dust);
   vec3 metal=mix(chrome,satin,tune.r);
   vec3 pearl=outgoingLight*.72+base*(.29+.44*band+.32*plEdge);
   vec3 magnet=outgoingLight*.86+base*(.34+.31*dust+.17*band)+.19*step(.95,dust)*base;
   vec3 local=mix(mix(pearl,magnet,spec.b),metal,spec.r);
   outgoingLight=mix(outgoingLight,local,plTone.a);
   diffuseColor.a+=plTone.a*spec.r*(1.-diffuseColor.a);
  }
  for(int plZ=2;plZ>=0;--plZ){
   float index=plZ==0?platePlanes.z:(plZ==1?platePlanes.w:plateInfo.x);
   if(index<0.)continue;
   vec2 at=plUV+plView*plateInfo.zw*(float(plZ)*.44)+plBend*(.32+.34*float(plZ));
   if(any(lessThan(at,vec2(0.)))||any(greaterThan(at,vec2(1.))))continue;
   vec4 flaky=readCoat(index,at);
   if(flaky.a>.0001){
    vec3 color=flaky.rgb/flaky.a;
    vec3 flake=readCoat(index+1.,at).rgb/flaky.a;
    float a=6.283185*flake.g;
    float tilt=dot(plP,vec2(cos(a),sin(a)))+.89*(flake.r-.5);
    float spark=exp(-47.*tilt*tilt);
    vec3 rainbow=plateRainbow(a+4.9*tilt);
    vec3 shade=mix(color*color,.38*color+.62*rainbow,flake.b);
    vec3 lit=shade*(.52+.28*plGlint+.68*exp(-5.*tilt*tilt)+.78*spark)+.12*spark;
    float opacity=flaky.a*(1.-.11*float(plZ));
    outgoingLight=mix(outgoingLight,lit,opacity);
    diffuseColor.a+=opacity*(1.-diffuseColor.a);
   }
  }
  outgoingLight+=plLens.b*(.54*plGlint+.23*plEdge+.14*pow(max(0.,plRay.z),25.));
  diffuseColor.a+=(1.-diffuseColor.a)*.095*plLens.b;
 }
`
function atlas(maps){
 const planes=Object.values(maps),count=planes.length,row=W*4
 const texels=new Uint8Array(count*bytes)
 planes.forEach((plane,index)=>{
  for(let y=0;y<H;y++)texels.set(plane.subarray(y*row,(y+1)*row),(y*count+index)*row)
 })
 const texture=new DataTexture(texels,W*count,H)
 texture.magFilter=LinearFilter
 texture.minFilter=LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
function fallback(mat,texture,planes,w,h){
 // Share atlas memory with the fallback renderer. Each view starts at its
 // first pixel and uses the full atlas row stride, including adjacent planes.
 const data=texture.image.data,stride=W*planes.length
 const maps=Object.fromEntries(planes.map((name,i)=>[name,data.subarray(i*4*W)]))
 const prior=mat.userData.opticalCPU
 const {lens,tint,shine,response}=maps
 const index=(x,y)=>4*(Math.min(W-1,Math.max(0,Math.floor(x*W/512)))+stride*Math.min(H-1,Math.max(0,Math.floor(y*H/896))))
 mat.userData.localAlpha=(x,y,a)=>{
  if(x<3&&y<3)return a
  const n=index(x,y)
  if(lens)a*=1-lens[n+1]/255
  if(shine)a+=(1-a)*shine[n]/255
  for(const group of [maps.grains2,maps.grains1,maps.grains0])if(group)a+=(1-a)*group[n+3]/255
  return a
 }
 mat.userData.opticalCPU=(x,y,r,g,b,e)=>{
  const raw=[r,g,b],out=prior?prior(x,y,r,g,b,e):raw.slice()
  if(x<3&&y<3)return out
  const [cx,cy]=studioAxis.value
  const du=x/512-.5+(e?.[2]||0),dv=y/896-.5-(e?.[6]||0)
  const n=index(x,y),glint=Math.exp(-40*(du*cx+dv*cy+.18)**2)
  if(lens)for(let j=0;j<3;j++)out[j]+=(raw[j]-out[j])*lens[n+3]/255+glint*lens[n+2]*.43
  if(tint){
   const p=shine[n+2]?index(x+du*47,y+dv*45):n,a=tint[p+3]
   if(a){
    const az=(response[p+1]/a-.5)*Math.PI*2,phase=(response[p+3]/a-.5)*Math.PI*2
    const rough=response[p]/a,width=Math.max(.04,response[p+2]/a)+.34*rough*rough
    const x=(du*cx+dv*cy)*Math.cos(az)+(dv*cx-du*cy)*Math.sin(az)+.18
    const band=Math.exp(-(x*x)/(width*width))
    for(let j=0;j<3;j++){
     const u=tint[p+j],hue=128+110*Math.cos(du*7+dv*3+j*2.0944+phase)
     const tintValue=u+(hue*a/255-u)*shine[p+1]/a
     const value=tintValue*(.41+.17*rough+(.67-.48*rough)*band)+out[j]*(a-shine[p])*.73/255
     out[j]=out[j]*(1-a/255)+value
    }
   }
  }
  for(let z=2;z>=0;z--){
   const dye=maps['grains'+z],facets=maps['facet'+z]
   if(!dye)continue
   const p=index(x+du*224*z/w,y+dv*392*z/h),a=dye[p+3]
   if(!a)continue
   const q=facets[p]/a-.5+du*cx+dv*cy,scale=1-z*.11
   for(let j=0;j<3;j++){
    const hue=(.54+.46*Math.cos(q*4.9+facets[p+1]/a*6.28+j*2.0944))*a
    const grain=dye[p+j]+(hue-dye[p+j])*facets[p+2]/a*.7
    out[j]=out[j]*(1-a*scale/255)+grain*scale*(.84+.64*Math.exp(-35*q*q))
   }
  }
  return out
 }
}
export function attachMaterials(mat,list,w,h){
 if(!list?.length||!validMaterials(list)||!mat.map||!(w>0&&h>0))return
 const maps=buildMaterialMaps(list,w,h),planes=Object.keys(maps)
 if(!planes.length)return
 const texture=atlas(maps)
 const indices=['lens','tint','grains0','grains1'].map(name=>planes.indexOf(name))
 const info=[planes.indexOf('grains2'),1/planes.length,1/w,1/h]
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-localcoats1'
 mat.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer)
  Object.assign(shader.uniforms,{localCoats:{value:texture},platePlanes:{value:indices},plateInfo:{value:info}})
  shader.fragmentShader=head+shader.fragmentShader.replace(coatStart,light+coatStart)
 }
 fallback(mat,texture,planes,w,h)
 mat.needsUpdate=true
 function release(){
  mat.removeEventListener('dispose',release)
  texture.dispose()
  delete mat.userData.localAlpha
  delete mat.userData.opticalCPU
 }
 mat.addEventListener('dispose',release)
 return texture
}
