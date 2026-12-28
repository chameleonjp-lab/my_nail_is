import {attachReflection,coatStart,setStudioAxis} from './reflection.js'
import {RedFormat,DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {bakePowder,cutPowder,powderCoat,editPowder} from './powder.mjs'

// Each edit returns an immutable pair of maps; a magnet shares the pigment
// buffer with the original. A cure never changes the particle field.
const W=128,H=224,N=W*H,toRad=Math.PI/180
const kinds=['clear','magnet','mirror','aurora','flash','glitter','glass','polar','drop']
const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const byte=v=>limit(Math.round(v),0,255)
const finite=(v,f)=>Number.isFinite(+v)?+v:f
const lamp={value:0},strobe={value:0}
const profiles=['original','line','center','veil','arc']
function bandSettings(p,prior){
 if(p===null)return undefined
 if(!profiles.includes(p?.profile))return prior
 const offset=limit(finite(p.offset,p.profile==='original'?0:prior?.offset??0),-.4,.4)
 if(p.profile==='original'&&!offset)return undefined
 const width=limit(finite(p.width,prior?.width??1.5),.4,4)
 const strength=limit(finite(p.strength,prior?.strength??1),0,2)
 if(prior?.profile===p.profile&&prior.width===width&&prior.strength===strength&&(prior.offset??0)===offset)return prior
 return offset?{profile:p.profile,width,strength,offset}:{profile:p.profile,width,strength}
}
const bandUniform=b=>b?[profiles.indexOf(b.profile),b.width,b.strength]:[0,1,1]
function hasBand(state){
 if(state)for(let i=3;i<state.ink.length;i+=4)if((state.ink[i]&127)===1&&state.field[i])return true
 return false
}
export function lighting(angle,flash){
 lamp.value=finite(angle,0)*toRad
 strobe.value=flash?1:0
 setStudioAxis(lamp.value,flash)
}
export function optical(old,op,p={}){
 if(op==='band'){
  const band=bandSettings(p.band,old?.band)
  if(band===old?.band||!hasBand(old))return old
  // The shape of reflected light can change even after the gel has set.
  // Keep both the magnet's orientation field and every powder coat intact.
  const next={...old}
  if(band)next.band=band
  else delete next.band
  return next
 }
 if(op==='powder'||op==='removePowder'||op==='changePowder'){
  const stack=old?.powders||[],index=p.index??stack.findLastIndex(q=>q.tool)
  const o=old||{ink:new Uint8Array(4*N),field:new Uint8Array(4*N),wet:0}
  if(op==='removePowder')return stack[index]?.tool?{...o,powders:editPowder(stack,index,null)}:old
  const change=op==='changePowder'
  if(change&&!stack[index]?.tool)return old
  const prior=change?stack[index]:null
  // Updating only the finish must not silently replace the density gradient.
  const settings=prior?{color:prior.color,color2:prior.color2,...p,powder:{...prior,...p.powder}}:p
  const coat=powderCoat(p.tool??prior?.tool,settings,p.reserve,prior)
  if(!coat)return old
  return {...o,powders:change?editPowder(stack,index,coat):[...stack,coat]}
 }
 const all=op==='coat',mag=op==='magnet',reset=op==='reset',cure=op==='cure',k=kinds.indexOf(p.kind)
 if(!all&&!mag&&!reset&&!cure&&op!=='paint')return old
 if(!mag&&!reset&&!cure&&k<0)return old
 if((mag||reset||cure)&&!old?.wet)return old
 const x=finite(p.x,256)*.25-.5,y=finite(p.y,448)*.25-.5
 const rx=limit(finite(p.rx,62),1,4096)*.25,ry=limit(finite(p.ry,62),1,4096)*.25
 const a=finite(p.angle,0)*toRad,c=Math.cos(a),s=Math.sin(a)
 const round=p.shape==='round',velvet=p.shape==='horseshoe'
 const d=limit(finite(p.distance,2),.1,100)
 const response=.94/(1+(d/4.9)**2.65)
 if(mag&&response<.004)return old
 const color=parseInt((p.color||'#ffe9d0').slice(1),16)
 const r=color>>16&255,g=color>>8&255,b=color&255
 let field=cure?old.field:old?old.field.slice():new Uint8Array(4*N)
 let ink=mag||reset?old.ink:old?old.ink.slice():new Uint8Array(4*N)
 let changed=0,wet=old?.wet||0
 const local=!all&&!mag&&!reset&&!cure&&!p.mask
 const x0=local?Math.max(0,Math.floor(x-rx)):0,y0=local?Math.max(0,Math.floor(y-ry)):0
 const x1=local?Math.min(W-1,Math.ceil(x+rx)):W-1,y1=local?Math.min(H-1,Math.ceil(y+ry)):H-1
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
  const n=4*(i+j*W),prev=ink[n+3],dx=i-x,dy=j-y
  if(mag||reset||cure){
   if(prev!==129)continue
   if(cure){ink[n+3]=1;wet--;changed++;continue}
   if(reset){
    if(field[n+3])changed++
    field[n]=255;field[n+1]=128;field[n+2]=128;field[n+3]=0
    continue
   }
   const u=(dx*c+dy*s)/W,v=(-dx*s+dy*c)/W
   const radius=Math.sqrt(u*u+v*v),spread=d*.009
   const reach=round?(radius/(.34+spread))**2:velvet?(u/.94)**2+(v/.88)**2:(u/.84)**2+(v/(.56+spread))**2
   if(reach>=2.35)continue
   const gain=response*(1-reach/2.35)**2
   if(gain<.01)continue
   let ax=-s,ay=c,q=v/(.20+spread),broad=1
   if(round){
    const norm=Math.max(.002,radius)
    ax=(dx/W)/norm;ay=(dy/W)/norm
    q=(radius-.080)/(.14+spread)
   }else if(velvet){
    ax-=c*u*.52;ay-=s*u*.52
    q=(v+.09*u*u)/(.75+spread);broad=.57
   }
   // A particle axis has no polarity. Flip signed tilt with its axis.
   let oldA=field[n+3]/255,add=gain*broad,total=oldA*(1-gain)+add
   let ox=(field[n]-128)/127,oy=(field[n+1]-128)/127
   if(oldA&&ox*ax+oy*ay<0){ax=-ax;ay=-ay;q=-q}
   const weight=add/total
   const nx=byte(128+127*(ox+weight*(ax-ox))),ny=byte(128+127*(oy+weight*(ay-oy)))
   const nz=byte(field[n+2]+weight*(128+127*q/Math.sqrt(1+q*q)-field[n+2]))
   const na=byte(total*255)
   if(nx!==field[n]||ny!==field[n+1]||nz!==field[n+2]||na!==field[n+3])changed++
   field[n]=nx;field[n+1]=ny;field[n+2]=nz;field[n+3]=na
   continue
  }
  let frac=1
  if(p.mask){
   const m=i*2+j*512
   frac=(p.mask[m]+p.mask[m+1]+p.mask[m+256]+p.mask[m+257])/1020
  }else if(local){
   const z=(dx/rx)**2+(dy/ry)**2
   frac=limit((1-z)*(k===2||k===3||k===7?1.2:7),0,1)
  }
  if(!(frac>0))continue
  // A translucent transfer is a viewing mask. Keep the magnet direction
  // under the feathered edge instead of cutting a hole in the highlight.
  if(p.soft&&k===0&&frac<1&&(prev&127)===1){
   // Both the shaped and original highlights now use linear field coverage.
   field[n+3]=byte(field[n+3]*(1-frac))
   changed++
   continue
  }
  // A translucent swatch can still carry a dense reflective powder.
  if(p.mask&&k>1){
   if(k===2||k===3||k===4||k===5||k===7)frac=1-Math.exp(-frac*10.5)
   else frac=Math.min(1,frac*1.65)
  }
  if(prev===129)wet--
  if(k===1)wet++
  ink[n]=r;ink[n+1]=g;ink[n+2]=b;ink[n+3]=k===1?129:k
  field[n]=255;field[n+1]=128;field[n+2]=128
  if(k===8){
   field[n]=byte(128+127*dx/rx);field[n+1]=byte(128+127*dy/ry)
  }
  field[n+3]=k===1?0:byte(255*(1-(1-frac)*(1-(prev===k&&(local||p.mask)&&k!==8?field[n+3]/255:0))))
  changed++
 }
 if(!changed)return old
 const result={ink,field,wet}
 const band=mag?bandSettings(p.band,old.band):old?.band
 if(band&&!all&&(mag||cure||hasBand(result)))result.band=band
 if(old?.powders?.length&&!all)result.powders=op==='paint'?cutPowder(old.powders,p.mask):old.powders
 return result
}
// Use the actual tangent basis of the curved nail. Screen-space UVs would
// slide on tilt. The camera in the studio is orthographic.
const header=`
uniform sampler2D nailInk;
uniform sampler2D nailField;
uniform sampler2D nailFacets;
uniform vec3 nailBand;
uniform float nailBandOffset;
uniform float nailLamp;
uniform float nailFlash;
vec3 opRand(vec2 cell){
 vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
vec3 opUnit(vec3 x){return x*inversesqrt(max(dot(x,x),1.e-25));}
// Keep specular peaks distinct instead of clipping several neighbouring
// facets to the same white. The input and output are linear RGB.
vec3 opShoulder(vec3 radiance){
 vec3 over=max(radiance-vec3(.64),vec3(0.));
 return min(radiance,vec3(.64))+.36*over/(.36+over);
}
`
const beforeLight=`
 vec2 opUV=vMapUv;
 vec4 opI=texture2D(nailInk,opUV);
 vec4 opF=texture2D(nailField,opUV);
 int opKind=int(mod(floor(opI.a*255.+.5),128.));
 if(all(lessThan(abs(opUV-vec2(.004,.002)),vec2(.00005))))opKind=0;
 vec3 opTint=opI.rgb*opI.rgb;
 vec3 opEye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
 vec3 opL=normalize(vec3(-.52*cos(nailLamp)-.46*sin(nailLamp),.46*cos(nailLamp)-.52*sin(nailLamp),.74));
 vec3 opHalf=normalize(opEye+opL);
 vec2 opDx=dFdx(opUV),opDy=dFdy(opUV);
 vec3 opX=-dFdx(vViewPosition),opY=-dFdy(vViewPosition);
 float opSign=sign(opDx.x*opDy.y-opDy.x*opDx.y);
 vec3 opU=opUnit((opX*opDy.y-opY*opDx.y)*opSign);
 vec3 opV=opUnit((opY*opDx.x-opX*opDy.x)*opSign);
 // The derivatives are constant per triangle. Project them back onto the
 // smooth nail surface so a long mirror stripe cannot show the mesh seams.
 opU=opUnit(opU-normal*dot(normal,opU));
 opV=opUnit(opV-normal*dot(normal,opV));
 vec2 opGlance=vec2(dot(opU,opHalf),dot(opV,opHalf));
 vec2 opAxis=(opF.rg*255.-128.)/127.;
 vec3 opGrit=opRand(floor(opUV*vec2(264.,462.)));
 float opMix=opF.a;
 float opNdV=saturate(dot(normal,opEye));
 float opNdL=saturate(dot(normal,opL));
 if(opKind==2){
  roughnessFactor=mix(roughnessFactor,.097,opMix);
  metalnessFactor=mix(metalnessFactor,.95,opMix);
  diffuseColor.rgb=mix(diffuseColor.rgb,.29+.71*opTint,opMix);
 }
 if(opKind==8){
  vec2 d=opAxis;
  vec2 bent=opUV-opMix*(d*.03+opGlance*.013)*vec2(1.,.57);
  diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,clamp(bent,vec2(.004),vec2(.996))).rgb,opMix);
  normal=normalize(normal+opMix*(opU*d.x+opV*d.y)*.62);
  roughnessFactor=mix(roughnessFactor,.07,opMix);
 }
`
const beforeClear=`
 if(opKind>0){
  vec3 tint=max(.04*vec3(1.),opTint);
  vec3 reflection=reflect(-opEye,normal);
  vec2 lampPos=reflection.xy-opL.xy;
  float strip=exp(-68.*lampPos.x*lampPos.x-3.*lampPos.y*lampPos.y);
  float sh=pow(saturate(dot(normal,opHalf)),28.);
  vec2 cells=opUV*vec2(98.,171.5);
  vec3 grain=opRand(floor(cells));
  vec2 at=fract(cells)-.5+(grain.xy-.5)*.4;
  float facet=1.-smoothstep(.015,.045+grain.z*.14,dot(at,at));
  float wink=exp(-35.*pow(abs(dot(opGlance,vec2(.69,.724))+(grain.z-.5)*1.8),2.));
  float lightReach=.2+.8*opNdL;
  if(opKind==1){
   float slope=(opF.b*255.-128.)/127.;
   float q=slope+dot(opAxis,opGlance)*1.02;
   // Project horizontal travel onto the magnet's local normal. The
   // signed slope uses the same bounded response as the bar at 2 mm.
   if(nailBandOffset!=0.)q-=opAxis.x*nailBandOffset/length(vec2(.218,nailBandOffset));
   float dust=smoothstep(.79,1.,opGrit.r+.13*opGrit.g);
   if(nailBand.x<.5){
    float shine=exp(-(8.+27.*opMix)*q*q);
    float pearl=(.06+.18*sh)*(1.-opMix)+opMix*(shine*(.37+.42*opGrit.b+.58*dust)+.047);
    vec3 metal=.10+.61*sqrt(tint)+.42*sqrt(max(diffuseColor.rgb,vec3(.0)));
    outgoingLight=outgoingLight*(.51-.26*opMix)+.047*tint+lightReach*metal*pearl;
    outgoingLight+=.08*facet*wink+opMix*shine*dust*.28;
   }else{
    vec2 tangent=vec2(opAxis.y,-opAxis.x);
    float along=dot((opUV-.5)*vec2(1.,1.75)+.19*opGlance,tangent);
    along-=nailBandOffset*tangent.x;
    float span=.185,falloff=0.;
    if(nailBand.x==2.){span=.51;falloff=12.*along*along;}
    if(nailBand.x==3.){span=.79;falloff=1.4*along*along;}
    if(nailBand.x==4.){span=.25;q+=1.65*along*along-.16;}
    float radius=(q*q/(span*span)+falloff)/(nailBand.y*nailBand.y);
    if(nailBand.x==2.)radius*=1.-.68*smoothstep(.60,.88,opMix);
    // Two depths of pigment. A sharp inner reflection is surrounded by
    // a weaker coloured veil. Only the aligned flecks give a white glint.
    float core=exp(-2.35*radius);
    float veil=exp(-.32*radius);
    float glow=nailBand.z*opMix*lightReach;
    float grains=.60+.54*opGrit.b+.81*dust;
    vec3 pigment=.014+.62*opTint+.20*diffuseColor.rgb;
    vec3 silk=(.70*core+.30*veil)*pigment*grains;
    vec3 spark=(.045*core+(.10+.82*core)*wink*facet*dust)*(.35+.65*opI.rgb);
    // Shade under the curved sides while keeping the clear top reflection.
    float depth=.48+.52*opNdV*opNdV;
    outgoingLight=opShoulder(outgoingLight*(.36+.37*depth)+.023*opTint+
     glow*depth*(silk+spark)+.085*strip);
   }
  }else if(opKind==2){
   vec3 chrome=(.10+.72*strip+.15*sh+.24*smoothstep(.32,.36,reflection.y))*(.36+.64*tint);
   outgoingLight=mix(outgoingLight,outgoingLight*.70+chrome,opMix);
  }else if(opKind==3||opKind==7||opKind==6){
   float shard=0., seam=0.;
   if(opKind==6){
    vec2 f=opUV*vec2(6.,10.5);
    f.x+=f.y*.42;
    float split=fract(f.x)+fract(f.y);
    float gap=min(abs(split-1.),min(min(fract(f.x),1.-fract(f.x)),min(fract(f.y),1.-fract(f.y))));
    seam=1.-smoothstep(.01,.045,gap);
    vec3 tile=opRand(floor(f)+step(1.,split)*.72);
    shard=tile.x*5.+dot(tile.yz-.5,opGlance)*4.;
    opMix*=.45+.55*tile.z;
   }
   float t=(opKind==7?17.:11.)*(1.45-.92*opNdV-.53*opNdL)+shard+.48;
   vec3 airy=.5+.5*cos(t+vec3(.2,2.4,4.7));
   vec3 film=airy*(.53+.6*strip+.14*opGrit.g)+.09*sqrt(tint);
   outgoingLight=mix(outgoingLight,outgoingLight*(opKind==7?.33:.64)+film*(1.-seam)+.21*seam,opMix);
  }else if(opKind==4||opKind==5){
   float flash=opKind==4?nailFlash:0.;
   float flare=facet*(.07+wink*1.6+flash*(1.2+2.*grain.z))+.32*flash*opGrit.r;
   outgoingLight+=opMix*(.13+.8*sqrt(tint)+.12*grain)*lightReach*flare;
  }else if(opKind==8){
   float edge=smoothstep(.59,1.,length(opAxis));
   outgoingLight+=opMix*(.22*edge+.68*strip+.42*pow(saturate(dot(normal,opHalf)),112.));
  }
 }
`
const store=new WeakMap()
const covers=new WeakMap()
// A fresh material is created for each pattern change. A magnet may be
// introduced later by a live stroke, so retain a lazy mask for that material.
export function coverPattern(material,create){
 covers.set(material,create)
}
// Both powder maps are shared across coats. The light still reaches
// the magnetic film beneath the gaps and translucent edges of each grain.
const shimmer=`
 if(any(greaterThan(abs(opUV-vec2(.004,.002)),vec2(.00005)))){
  vec4 powder=texture2D(nailPowder,opUV);
  if(powder.a>0.){
   vec3 shade=powder.rgb/max(powder.a,.0001);
   vec2 delta=reflect(-opEye,normal).xy-opL.xy;
   float gleam=exp(-72.*delta.x*delta.x-3.*delta.y*delta.y);
   float glint=exp(-54.*pow(abs(dot(opGlance,vec2(.69,.724))+(opGrit.r-.5)*1.9),2.));
   vec3 surface=shade*shade*(.42+.42*opNdL+glint*1.2+gleam*.78)+vec3(.025+.26*gleam+.12*glint);
   vec4 facets=clamp(texture2D(nailFacets,opUV)/max(powder.a,.0001),0.,1.);
   if(facets.g+facets.b>0.){
    float angle=6.283185*facets.r;
    float tilt=dot(opGlance,vec2(cos(angle),sin(angle)))+1.45*(facets.a-.5);
    float flash=exp(-87.*tilt*tilt);
    float hue=angle+6.*tilt;
    vec3 film=.59+.41*cos(hue+vec3(0.,2.0944,4.1888));
    vec3 metal=mix(shade*shade,.32*shade+film*.68,facets.b);
    float broad=exp(-11.*tilt*tilt);
    vec3 flake=metal*(.13+.21*opNdL+.24*gleam+.51*broad+1.58*flash);
    flake+=(.012+.43*flash*flash+.045*glint*flash)*mix(vec3(1.),film,facets.b);
    surface=mix(surface,flake,facets.g)+facets.b*(1.-facets.g)*.48*film;
    surface=opShoulder(surface);
   }
   outgoingLight=mix(outgoingLight,surface,powder.a*.94);
  }
 }
`
const blank=new Uint8Array(4)
function updatePowder(d,state){
 const stack=state?.powders
 if(stack===d.stack)return
 d.stack=stack
 const has=!!stack?.length
 // Reuse these derived buffers during a brush drag. None of these arrays
 // belong to a saved work or its undo history.
 const buffer=tex=>tex.image.width===256?tex.image.data:new Uint8Array(4*256*448)
 const facets=stack?.some(p=>p.sparkle||p.spectrum)?buffer(d.facets):null
 // WebGL allocates immutable storage. A first preview can replace the
 // transparent placeholder before the material is remounted.
 function replace(tex,data){
  if((tex.image.width>1)!==!!data)tex.dispose()
  tex.image={data:data||blank,width:data?256:1,height:data?448:1}
  tex.needsUpdate=true
 }
 replace(d.powder,has?bakePowder(stack,d.size[0],d.size[1],facets,buffer(d.powder)):null)
 replace(d.facets,facets)
}
export const powderPixels=material=>store.get(material)?.powder.image.data
export function applyOptics(material,state,size){
 if(size)material.userData.powderSize=size
 if(!material?.map||!state||store.has(material))return
 const ink=new DataTexture(state.ink,W,H),field=new DataTexture(state.field,W,H)
 field.minFilter=field.magFilter=LinearFilter
 ink.needsUpdate=field.needsUpdate=true
 const powder=new DataTexture(blank,1,1),facets=new DataTexture(blank,1,1)
 for(const tex of [powder,facets]){
  tex.magFilter=LinearFilter;tex.minFilter=LinearMipmapLinearFilter;tex.generateMipmaps=true
  tex.needsUpdate=true
 }
 const mask=covers.get(material)?.()
 const cover=mask?new DataTexture(mask,512,896,RedFormat):null
 if(cover){
  cover.magFilter=LinearFilter;cover.minFilter=LinearMipmapLinearFilter
  cover.generateMipmaps=true;cover.needsUpdate=true
 }
 const data={state,field,ink,powder,facets,band:{value:bandUniform(state.band)},offset:{value:state.band?.offset||0},size:material.userData.powderSize||[]}
 updatePowder(data,state)
 store.set(material,data)
 const prev=material.onBeforeCompile
 const key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-optics11'+(cover?'-front':'')
 material.onBeforeCompile=function(s,r){
  prev.call(this,s,r)
  Object.assign(s.uniforms,{nailInk:{value:ink},nailField:{value:field},nailLamp:lamp,nailFlash:strobe})
  s.uniforms.nailPowder={value:powder}
  s.uniforms.nailFacets={value:facets}
  s.uniforms.nailBand=data.band
  s.uniforms.nailBandOffset=data.offset
  if(cover)s.uniforms.nailCover={value:cover}
  const covered=cover?beforeLight.replace('float opMix=opF.a;',`
    float opCover=texture2D(nailCover,opUV).r;
    float opMix=opF.a;
    if(opKind==2||opKind==8)opMix*=1.-opCover;
  `):beforeLight
  const target=s.fragmentShader.includes(coatStart)?coatStart:'#include <opaque_fragment>'
  const finish=cover?'vec3 opUnlit=outgoingLight;'+beforeClear+shimmer+
   'outgoingLight=mix(outgoingLight,opUnlit,opCover);':beforeClear+shimmer
  s.fragmentShader=(cover?'uniform sampler2D nailCover;\n':'')+'uniform sampler2D nailPowder;\n'+header+s.fragmentShader.replace('#include <lights_physical_fragment>',covered+'\n#include <lights_physical_fragment>')
    .replace(target,finish+'\n'+target)
 }
 const sample=(x,y,r,g,b,e)=>{
  const col=cpu(data.state,x,y,r,g,b,e)
  if(!data.stack?.length||(x<3&&y<3))return col
  const buf=powder.image.data,i=4*((x>>1)+256*(y>>1)),a=buf[i+3]/255
  if(a){
   const glint=.9+.34*Math.cos(x*.045+lamp.value)+(e?.[2]||0)*.25
   const f=facets.image.data
   if(f[i+1]||f[i+2]){
    const opacity=buf[i+3],sparkle=f[i+1]/opacity,spectrum=f[i+2]/opacity
    const angle=f[i]/opacity*Math.PI*2
    const du=(x/512-.5)*1.1-.23*Math.cos(lamp.value)+(e?.[2]||0)
    const dv=(y/896-.5)*.3-.23*Math.sin(lamp.value)-(e?.[6]||0)
    const tilt=du*Math.cos(angle)+dv*Math.sin(angle)+1.45*(f[i+3]/opacity-.5)
    const flash=Math.exp(-87*tilt*tilt),broad=Math.exp(-11*tilt*tilt),hue=angle+6*tilt
    const gleam=Math.exp(-72*du*du-3*dv*dv)
    for(let k=0;k<3;k++){
     const film=.59+.41*Math.cos(hue+2.0944*k)
     const tint=buf[i+k]*(1-.64*spectrum)+opacity*.64*spectrum*film
     const flake=tint*(.45+.12*glint+.14*gleam+.35*broad+.66*flash)+opacity*(.016+.24*flash*flash)*(1-spectrum+spectrum*film)
     const base=buf[i+k]*glint+opacity*.48*film*spectrum
     col[k]=col[k]*(1-.94*a)+.94*a*shoulder((base*(1-sparkle)+flake*sparkle)/a)
    }
   }else for(let k=0;k<3;k++)col[k]=col[k]*(1-.94*a)+buf[i+k]*glint
  }
  return col
 }
 material.userData.opticalCPU=!mask?sample:(x,y,r,g,b,e)=>{
  const a=mask[limit(Math.round(x),0,511)+512*limit(Math.round(y),0,895)]/255
  if(a===1)return [r,g,b]
  const col=sample(x,y,r,g,b,e)
  if(!a)return col
  return [col[0]*(1-a)+r*a,col[1]*(1-a)+g*a,col[2]*(1-a)+b*a]
 }
 const free=()=>{
  cover?.dispose();covers.delete(material)
  field.dispose();ink.dispose();powder.dispose();facets.dispose();store.delete(material)
  material.removeEventListener('dispose',free)
 }
 material.addEventListener('dispose',free)
 material.needsUpdate=true
}
// The studio lights add up to about 1.8 on a nail that faces them. Taken back here,
// lacquer shows the chosen colour, and white keeps its shading on the white stage.
// Mirrors reflect with their own colour, so they are left as they are.
export function trueColour(material,sheer,reflection=1){
 const coated=!!material.map
 material.userData.lacquer=coated?([.013,1,1.7][reflection]??1):0
 // Dim the room lights as well as the panel for a muted, satin surface.
 if(coated&&reflection===0){material.specularIntensity=.13;material.clearcoat=Math.min(material.clearcoat,.065)}
 material.customProgramCacheKey=()=>'true-colour2'+(coated?'-coat':'')+(sheer?'-sheer':'')
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','$&\nmaterial.diffuseColor*=.55;')
  if(coated)attachReflection(s,sheer,material.userData.lacquer)
 }
}
export function syncOptics(material,state){
 const d=store.get(material)
 if(!d)return applyOptics(material,state)
 if(d.state===state)return
 for(let key of ['ink','field']){
  if(d.state?.[key]===state?.[key])continue
  d[key].image.data=state?.[key]||new Uint8Array(4*N)
  d[key].needsUpdate=true
 }
 d.band.value=bandUniform(state?.band)
 d.offset.value=state?.band?.offset||0
 updatePowder(d,state);d.state=state
}

// Software renderer: approximate the tangent frame to bound per-pixel cost.
function shoulder(v){
 return v<=209?v:209+46*(v-209)/(46+v-209)
}
function cpu(state,x,y,r,g,b,e){
 if(!state||(x<3&&y<3))return [r,g,b]
 const i=4*(limit(x*.25|0,0,W-1)+W*limit(y*.25|0,0,H-1))
 const a=state.ink,f=state.field,k=a[i+3]&127
 if(!k)return [r,g,b]
 const u=x/512-.5,v=y/896-.5
 let mix=f[i+3]/255,du=u*1.1-.23*Math.cos(lamp.value),dv=v*.3-.23*Math.sin(lamp.value)
 if(e){
  du+=e[2]/(Math.hypot(e[0],e[1],e[2])||1)
  dv-=e[6]/(Math.hypot(e[4],e[5],e[6])||1)
 }
 let hash=Math.imul(i+13,2654435761);hash=Math.imul(hash^(hash>>>16),0x7feb352d)
 const h=((hash^(hash>>>15))>>>0)/4294967296
 let shine=0,mul=1
 if(k===1){
  let z=(f[i+2]-128+(f[i]-128)*du+(f[i+1]-128)*dv)/127
  const offset=state.band?.offset||0
  if(state.band&&state.band.profile!=='original'){
   const {profile,width,strength}=state.band
   // Bilinear interpolation avoids stepped highlights at narrow widths.
   const px=limit(x*.25-.375,0,W-1),py=limit(y*.25-.375,0,H-1)
   const ix=px|0,iy=py|0,dx=px-ix,dy=py-iy
   const l=4*(ix+W*iy),right=ix<W-1?4:0,down=iy<H-1?4*W:0
   const read=k=>(1-dy)*((1-dx)*f[l+k]+dx*f[l+right+k])+dy*((1-dx)*f[l+down+k]+dx*f[l+down+right+k])
   const ax=(read(0)-128)/127,ay=(read(1)-128)/127
   mix=read(3)/255
   z=(read(2)-128)/127+ax*du+ay*dv
   if(offset)z-=ax*offset/Math.sqrt(.218*.218+offset*offset)
   const along=(u-offset+.19*du)*ay-(1.75*v+.19*dv)*ax
   let span=.185,falloff=0
   if(profile==='center'){span=.51;falloff=12*along*along}
   if(profile==='veil'){span=.79;falloff=1.4*along*along}
   if(profile==='arc'){span=.25;z+=1.65*along*along-.16}
   let radius=(z*z/(span*span)+falloff)/(width*width)
   if(profile==='center'){
    const t=limit((mix-.60)/.28,0,1)
    radius*=1-.68*t*t*(3-2*t)
   }
   const core=Math.exp(-2.35*radius),veil=Math.exp(-.32*radius)
   const depth=1-1.32*u*u
   // Resolve the flecks separately from the coarser orientation field.
   let seed=Math.imul((x*.5|0)+256*(y*.5|0)+1,0x9e3779b1)
   seed=Math.imul(seed^(seed>>>13),0x7feb352d)
   const grain=((seed^(seed>>>15))>>>0)/4294967296
   shine=strength*mix*depth*(.70*core+.30*veil)*(91+78*grain+(h>.87?46:0))
   const spot=grain>.94&&h>.72?48*core*mix*strength:0
   const base=.48+.30*depth
   const channel=(v,t)=>shoulder(v*base+.045*t+shine*(.23+.77*t/255)+spot)
   return [channel(r,a[i]),channel(g,a[i+1]),channel(b,a[i+2])]
  }else{
   if(offset)z-=(f[i]-128)/127*offset/Math.sqrt(.218*.218+offset*offset)
   shine=26+mix*Math.exp(-24*z*z)*(105+80*h)
  }
  mul=.68
 }else if(k===3||k===7||k===6){
  let q=(du*du+dv*dv)*(k===7?19:12)+(k===6?(x/75|0)+(y/59|0):0)
  const t=mix*.46,d=1-t
  return [r*d+125*t*(1+Math.cos(q)),g*d+125*t*(1+Math.cos(q+2.1)),b*d+125*t*(1+Math.cos(q+4.2))]
 }else if(k===2){shine=mix*(99+68*Math.sin(du*14));mul-=.6*mix}
 else if(k===8)shine=45*mix
 else shine=mix*(h>.8?52+98*Math.cos(h*21+du*9)+(k===4?strobe.value*155:0):0)
 return [r*mul+shine*(.47+.53*a[i]/255),g*mul+shine*(.47+.53*a[i+1]/255),b*mul+shine*(.47+.53*a[i+2]/255)]
}
