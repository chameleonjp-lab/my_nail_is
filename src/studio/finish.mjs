import {pigments} from './registry.mjs'
import './art-light.mjs'
import './art-craft.mjs'
import './art-botanical.mjs'
import {valid} from './recipes.mjs'
const colored=new Set(['opal','mist','magnetic','roseline','wing','porcelain','amber','malachite','mercury','koi','baroque','pressed','aurora','crane'])
const cache=new Map()
function canvas(w,h){let t=document.createElement('canvas');t.width=w;t.height=h;return t}
function plate(p){
 const key=JSON.stringify([p.id,p.ink,p.accent,p.seed,p.detail,p.petals])
 if(cache.has(key)){const r=cache.get(key);cache.delete(key);cache.set(key,r);return r}
 const img=canvas(512,896),s=img.getContext('2d')
 s.scale(512/500,896/880);s.save()
 if(p.id==='opal'){
   const dye=s.createLinearGradient(140,144,370,712)
   dye.addColorStop(0,p.ink);dye.addColorStop(.3,p.ink+'bb');dye.addColorStop(.82,p.ink+'00')
   s.fillStyle=dye;s.fillRect(0,0,500,880)
 }else pigments[p.id](s,p)
 s.restore()
 const out={img};cache.set(key,out)
 while(cache.size>6){const first=cache.keys().next().value;cache.get(first).img.width=0;cache.delete(first)}
 return out
}
function draw(s,p){
 s.save();s.translate(256+p.x*5.12,448+p.y*8.96);s.rotate(p.angle*Math.PI/180)
 s.scale((p.flip?-1:1)*p.scale/100,p.scale/100);s.globalAlpha*=p.opacity/100
 s.drawImage(plate(p).img,-256,-448);s.restore()
}
function paint(s,t,base){
 if(!valid(t.atelier))return
 s.save();if(t.patternFlip){s.translate(512,0);s.scale(-1,1)}
 for(const p of t.atelier)if(p.opacity&&colored.has(p.id))draw(s,p)
 s.restore()
}
// Angle-dependent softbox, nacre and magnetic scattering. Preserve native film/paint and clearcoat shaders.
const glaze=`
 vec2 auUv=vMapUv;
 vec2 auP=auUv-.5;
 float auShine=auFilm.x*nsGloss*min(1.25,nsStrength);
 float auRim=pow(1.-nsNV,1.65);
 float auXX=nsP.x+.739+.12*nsP.y-.20*auP.y;
 float auYY=auP.y+.215-.055*nsP.y;
 float auSoft=exp(-60.*auXX*auXX-14.*auYY*auYY);
 float auBox=1.-smoothstep(.55,1.45, pow(auXX/(.065+min(.026,nsWidth*.42)),2.)+auYY*auYY*26.);
 float auSide=exp(-330.*pow(abs(nsP.x-.925+.15*nsP.y),2.)-32.*pow(abs(auP.y-.09),2.));
 float auFace=step(.005,auUv.x);
 float auPhase=nsP.x*2.2+nsP.y*1.6+dot(auP,vec2(8.,5.));
 vec3 auNacre=.5+.5*cos(vec3(.56,3.,4.8)+auPhase);
 float auMask=smoothstep(.14,.85,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
 vec3 auEdge=vec3(.72,.81,1.)*(auRim*.27+auSide*.46);
 float auGain=auFilm.z*auMask*(.55+.22*sin(auPhase+auP.x*3.));
 nsPanel=mix(nsPanel,nsPanel*.055+(auEdge+nsWhite*nsReach*(auBox*.98+.092*auSoft))*auShine,auFace);
 nsColour+=auFace*auGain*(auNacre*vec3(.10,.12,.16)-.024);
 vec2 auQ=(vec2(auUv.x*auTransform.w+max(0.,-auTransform.w),auUv.y)-auTransform.xy)*vec2(1.,1.75);
 float auDistance=dot(auQ,auDirection.xy)*auTransform.z+.032*nsP.x+.06*nsP.y;
 float auFrost=exp(-125.*auDistance*auDistance);
 vec3 auJ=fract(floor(auUv.xyx*vec3(337.,581.,449.))*vec3(.1031,.1030,.0973));
 auJ+=dot(auJ,auJ.yzx+33.33);
 float auSpeck=fract((auJ.z+auJ.y)*auJ.x);
 nsColour+=auFilm.y*auFace*auFrost*(.094+.18*auSpeck)*mix(vec3(1.,.92,.78),vec3(.81,.9,1.),auDirection.z);
 float auSparkle=fract((auJ.x+auJ.y)*auJ.z);
 float auCrystal=auFilm.w;
 float auGranule=.48*pow(auSparkle,9.)+.65*pow(auSpeck,23.);
 nsColour+=auFace*(auGranule-.073)*(.115*auFilm.y+.032*auFilm.z+.14*auCrystal);
 nsColour+=auFace*auCrystal*(.120*auGranule-.035);
 vec3 nsLit=nsColour+nsPanel;`.replace('pow(auXX/(.065+min(.026,nsWidth*.42)),2.)','pow(abs(auXX)/(.065+min(.026,nsWidth*.42)),2.)')
function gloss(list){
 return list.reduce((g,p)=>g+(p.shine-g)*p.opacity/100,0)
}
function lighting(m,t){
 if(!valid(t.atelier)||!m.map)return
 const a=t.atelier.filter(p=>p.opacity>0)
 if(!a.length)return
 const p=a.at(-1),spec=[...a].reverse().find(x=>x.id==='magnetic'||x.id==='roseline')||p
 const pearl=a.filter(x=>['ribbon','blossom','opal','scallop','prism','feather','wing'].includes(x.id)).reduce((f,x)=>Math.max(f,x.opacity/100),0)
 const intensity=gloss(a)/85, axis=spec.angle*Math.PI/180,co=Math.cos(axis),si=Math.sin(axis)
 const freq=(spec.id==='magnetic'?.95:.77)*(spec.flip?-1:1)
 const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-atelier4'
 m.onBeforeCompile=function(sh,render){
  compile.call(this,sh,render)
  if(!sh.fragmentShader.includes('vec3 nsLit=nsColour+nsPanel;'))return
  sh.uniforms.auFilm={value:[intensity,['magnetic','roseline'].includes(spec.id)?spec.opacity/100:0,pearl,a.reduce((v,x)=>Math.max(v,x.id==='prism'?x.opacity/100:0),0)]}
  sh.uniforms.auTransform={value:[.5+spec.x/100,.512+spec.y/100,100/spec.scale,t.patternFlip?-1:1]}
  sh.uniforms.auDirection={value:[freq*co-si,co+si*freq,spec.id==='magnetic'?1:0]}
  sh.fragmentShader='uniform vec3 auDirection;uniform vec4 auTransform,auFilm;\n'+sh.fragmentShader.replace('vec3 nsLit=nsColour+nsPanel;',glaze)
 }
}

export {paint,lighting}
