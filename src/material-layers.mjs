// Normalized plate coordinates. Rise and particle size use millimetres.
export const materials={foil:'箔・貝片',glitter:'ラメ',magnet:'光の帯',metal:'金属',pearl:'偏光',gel:'盛りジェル',clear:'透け'}
export const shapes={oval:'丸・楕円',band:'帯',arc:'弧',wave:'波',heart:'ハート',star:'星',ring:'輪',frame:'外周',all:'全体'}
export const fields={
 x:[0,1,.5],y:[0,1,.5],rx:[.02,1.6,.4],ry:[.02,1.6,.38],angle:[-180,180,0],
 strength:[0,1,.88],softness:[0,1,.35],rise:[0,1.6,0],depth:[0,2,0],iridescence:[0,1,0],
 size:[.06,6,.19],count:[1,2200,460],seed:[1,65535,47],spread:[0,1,.6],
 curve:[-1,1,.46],width:[.04,1,.24],mute:[0,1,0]
}
// Optional refinements stay sparse. Earlier records are valid without them.
export const refinements={
 aspect:[.35,1.75,1],cut:[-.75,.75,0],tilt:[-1,1,0],rim:[0,.8,0],rimRise:[0,.6,.18],
 grainMix:[-1,1,0],roughness:[0,1,.22],lightAngle:[-180,180,0],lightWidth:[.04,.6,.16],
 phase:[-180,180,0],roundness:[0,1,.45],reflect:[0,1,1]
}
const base=Object.fromEntries(Object.entries(fields).map(([k,r])=>[k,r[2]]))
const defaults={
 foil:{count:18,size:1.38,color:'#e2ac55',color2:'#fff0bf',depth:1,softness:.21},
 glitter:{count:670,shape:'band',y:.05,rx:1,ry:.37,softness:.98},
 magnet:{rx:.28,ry:.72,softness:.93,strength:.65,angle:18,mute:.32},
 metal:{shape:'arc',rx:.64,ry:.22,softness:.1,color:'#d69f4b',color2:'#ffe3a2',rise:.18},
 pearl:{shape:'all',iridescence:.47,strength:.65,color:'#a9cfff',color2:'#f6cfef',mute:.5},
 gel:{rx:.18,ry:.11,rise:.7,softness:.1,strength:1},
 clear:{y:0,rx:.96,ry:.33,softness:.36,strength:.58}
}
export const layerLimit=24
export function newMaterial(kind,options={}){
 return {...base,kind,shape:'oval',flip:false,color:'#f7f3f2',color2:'#c5d6f4',...defaults[kind],...options}
}
const validColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)
const integer=new Set(['count','seed','depth'])
function validLayer(m){
 if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.kind!=='string'||!Object.hasOwn(materials,m.kind)||
    typeof m.shape!=='string'||!Object.hasOwn(shapes,m.shape)||!validColor(m.color)||!validColor(m.color2)||typeof m.flip!=='boolean')return false
 for(const k of Object.keys(m)){
  if(Object.hasOwn(fields,k)||['color','color2','kind','shape','flip'].includes(k))continue
  if(!Object.hasOwn(refinements,k))return false
  const [lo,hi]=refinements[k]
  if(!Number.isFinite(m[k])||m[k]<lo||m[k]>hi)return false
 }
 for(const [k,[lo,hi]] of Object.entries(fields)){
  if(!Object.hasOwn(m,k)||!Number.isFinite(m[k])||m[k]<lo||m[k]>hi||integer.has(k)&&!Number.isInteger(m[k]))return false
 }
 return ['color','color2','kind','shape','flip'].every(k=>Object.hasOwn(m,k))
}
export function validMaterials(list){
 if(list===undefined)return true
 if(!Array.isArray(list)||list.length>layerLimit)return false
 for(const m of list)if(!validLayer(m))return false
 return true
}
export const mirrorMaterials=list=>list?.map(m=>({...m,flip:!m.flip}))
export const sat=x=>Math.min(1,Math.max(0,x))
export function region(m,metric=1.75){
 const a=Math.PI/180*m.angle,c=Math.cos(a),s=Math.sin(a),ix=1/m.rx,iy=1/m.ry,edge=m.width*.5
 return (x,y)=>{
  if(m.shape==='all')return 0
  const dx=(m.flip?1-x:x)-m.x,dy=(y-m.y)*metric
  const u=(dx*c+dy*s)*ix,v=(dy*c-dx*s)*iy/metric
  switch(m.shape){
   case 'wave':return Math.max(Math.abs(u),Math.abs(v-m.curve*.83*Math.sin(u*4.2))/edge)
   case 'arc':return Math.max(Math.abs(u),Math.abs(v-m.curve*(u*u-.34))/edge)
   case 'ring':return Math.abs(Math.sqrt(u*u+v*v)-1+edge)/edge
   case 'frame':return Math.abs(Math.pow(u**6+v**6,1/6)-1+edge)/edge
   case 'band':return Math.max(Math.abs(u),Math.abs(v))
   case 'heart':return Math.sqrt(u*u+(v+.48-.76*Math.sqrt(Math.abs(u)))**2)
   case 'star':return Math.sqrt(u*u+v*v)*(.98+.53*(1-Math.cos(5*Math.atan2(u,-v))))
   default:return Math.sqrt(u*u+v*v)
  }
 }
}
export function coverage(distance,softness){
 const t=sat((1-distance)/Math.max(.018,softness))
 return t*t*(3-2*t)
}
// The single-fragment distance is shared by the colour map and the raised
// rim. Its origin, tilt, outline and bevel stay independent of the scatter.
export function fragment(m,w,h){
 const a=m.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 const stretch=m.aspect??1,cut=m.cut??0,r=m.size/2
 return (x,y)=>{
  const dx=((m.flip?1-x:x)-m.x)*w,dy=(y-m.y)*h
  const u=dx*c+dy*s,v=(dy*c-dx*s)/stretch
  return Math.max(Math.abs(u+.23*v),Math.abs(v+.16*u),
   (u-v)*(.87+cut*.39),(-u+v)*(.69-cut*.32),-u-v*(.74+cut*.21),.6*u+.91*v)-r
 }
}
export function raiseMaterials(v,uv,list,width,length){
 if(!list?.length||!validMaterials(list))return
 const caps=list.filter(m=>m.rise>0&&(m.kind==='gel'||m.kind==='metal')||m.kind==='foil'&&m.count===1&&m.rim>0)
 if(!caps.length)return
 const half=v.length/2
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 for(let i=0;i<half;i++){
  const [x,y]=v[i]
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 const metric=width>0&&length>0?length/width:(y1-y0)/Math.max(.01,x1-x0)
 const profiles=caps.map(m=>[m,m.kind==='foil'?fragment(m,width||x1-x0,length||y1-y0):region(m,metric)])
 for(let i=0;i<half;i++){
  const [x,y]=uv[i]
  let total=0
  for(const [m,d] of profiles){
   const a=d(x,y)
   if(m.kind==='foil'){
    const t=1-Math.abs(a)/Math.max(.16,m.rim)
    if(t>0)total+=(m.rimRise??.18)*m.strength*t*t*(3-2*t)
   }else if(a<1)total+=m.rise*m.strength*Math.pow(1-a*a,.73+(m.roundness??m.softness))
  }
  // Protect the inner shell, the perimeter and all UV coordinates.
  if(total)v[i][2]+=Math.min(1.75,total)*sat(Math.min(x,1-x,y,1-y)*43)
 }
}
