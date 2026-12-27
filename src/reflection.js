// Two studio lights seen in the clear film. Reflected directions depend on
// the view and curved surface, independently of the pigment texture.
export const studioAxis={value:[1,0,0]}
export function setStudioAxis(radians,flash){
 const a=studioAxis.value
 a[0]=Math.cos(radians);a[1]=Math.sin(radians);a[2]=flash?1:0
}
const finish=`
 vec3 nsEye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
 vec3 nsRay=reflect(-nsEye,normal);
 vec2 nsP=mat2(studioAxis.x,-studioAxis.y,studioAxis.y,studioAxis.x)*nsRay.xy;
 float nsNV=saturate(dot(normal,nsEye));
 float nsGrazing=pow(1.-nsNV,5.);
 float nsGloss=1.-smoothstep(.23,.71,roughnessFactor);
 float nsWidth=clamp(fwidth(nsP.x),.0,.36);
 float nsBlur=.020+.13*roughnessFactor*roughnessFactor+.46*nsWidth;
 float nsX=nsP.x+.414-.085*nsP.y;
 float nsY=abs(nsP.y-.106);
 float nsLine=(1.-smoothstep(.011,.022+nsBlur,abs(nsX)))*
    (1.-smoothstep(.105,.202+nsBlur,nsY))*.050/(.026+nsBlur);
 float nsSoft=exp(-76.*nsX*nsX-21.*nsY*nsY);
 float nsOther=nsP.x-.537+.14*nsP.y;
 float nsFill=exp(-236.*nsOther*nsOther-42.*(nsP.y+.04)*(nsP.y+.04));
 float nsReach=smoothstep(-.08,.43,nsRay.z);
 float nsSpec=nsReach*nsGloss*nsStrength*(1.+.44*studioAxis.z);
 vec3 nsWhite=vec3(.94,.976,1.);
 vec3 nsPanel=nsSpec*(nsWhite*(.67*nsLine+.091*nsSoft)+vec3(1.,.94,.89)*.15*nsFill);
 vec3 nsColour=outgoingLight*(1.-.23*nsGloss*(1.-nsNV*nsNV));
 vec3 nsLit=nsColour+nsPanel;
 vec3 nsExcess=max(vec3(0.),nsLit-.76);
 outgoingLight=min(nsLit,vec3(.76))+.24*nsExcess/(.24+nsExcess);
`
// Unassociated RGB. At zero paint coverage the surface can still reflect.
// Keep pigment out of a fully transparent tip, even at grazing angles.
const transparent=`
 float nsCoverage=diffuseColor.a;
 vec3 nsEnv=totalSpecular;
 #ifdef USE_CLEARCOAT
 nsEnv+=(clearcoatSpecularDirect+clearcoatSpecularIndirect)*material.clearcoat;
 #endif
 float nsPower=max(nsEnv.r,max(nsEnv.g,nsEnv.b));
 float nsGlint=dot(nsPanel,vec3(.27,.54,.19))+.66*nsPower;
 float nsRim=1.-smoothstep(.33,.87,nsNV);
 float nsReturn=clamp(.022+.17*nsRim+.46*nsGrazing+.84*nsGlint/(.72+nsGlint),0.,.95);
 float nsSurface=(1.-nsCoverage)*nsReturn;
 diffuseColor.a=nsCoverage+nsSurface;
 vec3 nsGlass=mix(mix(vec3(.68,.78,.84),vec3(.13,.21,.25),nsRim),nsWhite,smoothstep(.01,.33,nsGlint));
 outgoingLight=(outgoingLight*nsCoverage+nsGlass*nsSurface)/max(diffuseColor.a,.0001);
`
export const coatStart='// nail: outer reflection'
export function attachReflection(shader,sheer,strength){
 shader.uniforms.nsStrength={value:strength}
 shader.uniforms.studioAxis=studioAxis
 shader.fragmentShader='uniform vec3 studioAxis; uniform float nsStrength;\n'+shader.fragmentShader
  .replace('#include <opaque_fragment>',coatStart+'\n'+finish+(sheer?transparent:'')+'\n#include <opaque_fragment>')
}

// The fallback renderer evaluates each vertex only once.
export function studioLight(nx,ny,nz,roughness){
 const [c,s,flash]=studioAxis.value
 const x=2*nz*(c*nx+s*ny),y=2*nz*(c*ny-s*nx)
 const dx=x+.414-.085*y,dy=y-.106,other=x-.537+.14*y
 const reach=Math.max(0,Math.min(1,(2*nz*nz-.92)/.51))
 const strip=Math.exp(-690*dx*dx-15*dy*dy)
 const side=Math.exp(-192*other*other-36*(y+.04)**2)
 return reach*(1+.35*flash)*(roughness>.48?.025:1)*(138*strip+54*side)
}
