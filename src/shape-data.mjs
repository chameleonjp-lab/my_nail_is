// A part keeps its original kind. An unmodified part has no form3d field.
export const maxPartSize=12
export const copySize=(p,ratio)=>Math.max(.5,Math.min(p.form3d||p.size>7?maxPartSize:7,p.size*ratio))
export const shapeLabels={
 bow:'リボン',cord:'水引',flower:'花',leaf:'葉',animal:'動物',drop:'水滴',
 stone:'カット石',pearl:'真珠',solid:'盛り飾り'
}
export const shapeKinds={bow:19,cord:19,flower:18,leaf:14,animal:21,drop:4,stone:2,pearl:0,solid:8}
export function modelKind(p){
 const k=p.kind
 if(k===19||k===12)return p.form3d?.mode==='cord'?'cord':'bow'
 if(k===18||k===11)return 'flower'
 if(k===21)return 'animal'
 if(k===14)return 'leaf'
 if(k>=2&&k<=5)return p.form3d?.mode==='drop'?'drop':'stone'
 return k===0?'pearl':'solid'
}
const limits={
 seatWidth:[0,60],seatLength:[8,60],edging:[0,100],fill:[0,100],
 tailLeft:[15,130],tailRight:[15,130],curlLeft:[-100,100],curlRight:[-100,100],
 tipLeft:[10,115],tipRight:[10,115],spinLeft:[-65,65],spinRight:[-65,65],
 bandLeft:[10,115],bandRight:[10,115],riseLeft:[30,150],riseRight:[30,150],
 sheerLeft:[10,100],sheerRight:[10,100],tailAlphaLeft:[10,100],tailAlphaRight:[10,100],
 eyeLeft:[35,180],eyeRight:[35,180],gapLeft:[40,130],gapRight:[40,130],
 yLeft:[-8,8],yRight:[-8,8],mouthX:[-8,8],mouthY:[-5,5],smile:[-80,80],
 lipWidth:[25,170],faceX:[-10,10],faceY:[-8,8],furWidth:[60,120],
 legs:[2,4,1],footGap:[35,125],footWidth:[35,160],width:[40,185],length:[40,125],depth:[25,155],opacity:[10,100],count:[3,10,1],tiers:[1,3,1],
 fold:[0,100],notch:[0,100],twist:[-65,65],core:[35,150],coreX:[-16,16],coreY:[-16,16],
 left:[45,115],right:[45,115],tail:[20,120],ribbon:[12,100],loops:[1,3,1],knot:[35,140],
 earSize:[30,120],eyeSize:[35,180],eyes:[50,140],mouth:[25,160],face:[55,125],
 leg:[30,145],wool:[0,100],facets:[4,24,1],point:[0,100],bezel:[0,100],bulge:[0,100]
}
const petalLimits={turn:[-35,35],bend:[0,100],length:[40,110],notch:[0,100],opacity:[10,100],lift:[0,100]}
const isColour=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
const range=(v,[min,max,integer])=>Number.isFinite(v)&&v>=min&&v<=max&&(!integer||Number.isInteger(v))
const record=o=>o!=null&&typeof o==='object'&&!Array.isArray(o)&&!ArrayBuffer.isView(o)
function petal(v){
 return v===null||record(v)&&Object.entries(v).every(([k,a])=>k==='color'?isColour(a):k==='hidden'?typeof a==='boolean':
  Object.hasOwn(petalLimits,k)&&range(a,petalLimits[k]))
}
export function validForm(f){
 return f==null||record(f)&&Object.entries(f).every(([k,v])=>{
  if(Object.hasOwn(limits,k))return range(v,limits[k])
  if(k==='petals')return Array.isArray(v)&&v.length<=30&&v.every(petal)
  if(k==='mode')return typeof v==='string'&&Object.hasOwn(shapeKinds,v)
  if(k==='ears')return ['round','cat','floppy','long','off'].includes(v)
  if(k==='pose')return ['head','side','back','front'].includes(v)
  if(k==='cut')return ['original','round','octagon','square','pear','oval','marquise'].includes(v)
  if(k==='hideEyes'||k==='hideMouth'||k==='enamel'||k==='mirror'||k==='whiskers'||k==='outline')return typeof v==='boolean'
  if(['accent','rim','foot','center','vein','edge','lip','tailColorLeft','tailColorRight','loopLeft','loopRight'].includes(k))return isColour(v)
  return false
 })
}
