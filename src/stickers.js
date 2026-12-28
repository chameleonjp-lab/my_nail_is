import {trim} from './filigree.js'
// Stickers stay separate from the drawing, so each one can be moved or taken off.
// Paint that is added later leaves a hole in the stickers it covers.
import {disc} from './transfer.mjs'
import {optical} from './optics.js'
const tau=2*Math.PI
export const motifs=['花','葉','月','蝶','リボン','ハート','星','雪','レース']
const blank=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
export function oval(c,x,y,w,h,color,a=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
}
export function round(c,x,y,w,h,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
// The motifs are drawn at the same orientation in the tray and on the nail.
export function design(c,s,x,y,r){
 c.save();c.translate(x,y);c.scale(r/100,r/100);c.rotate(s.angle*Math.PI/180);if(s.flipX)c.scale(-1,1)
 if(s.detail)trim(c,s.detail)
 else if(s.pattern===0){
  for(const [ox,oy,f] of [[-21,13,1],[46,-44,.57],[48,49,.36]]){
   c.save();c.translate(ox,oy);c.scale(f,f)
   for(let i=0;i<5;i++){
    c.rotate(tau/5)
    const g=c.createLinearGradient(0,0,0,-68)
    g.addColorStop(0,'#9c3b60');g.addColorStop(.64,'#ffc3ca');g.addColorStop(1,'#fffbed')
    oval(c,0,-35,21,33,g)
    oval(c,0,-31,1.2,22,'#fff6d5bb')
   }
   oval(c,0,0,13,13,'#a7602d');oval(c,-2,-2,9,9,'#ffe488')
   c.restore()
  }
 }else if(s.pattern===1){
  c.rotate(.66)
  round(c,-2,-89,4,178,2,'#ffdd9b')
  for(let k=0;k<5;k++){
   const y=64-k*29
   for(const sign of [-1,1]){
    oval(c,23*sign,y-18,27,12,sign<0?'#e7ffee':'#93cec0',-sign*.64)
    oval(c,22*sign,y-18,28,1.6,'#e7b95c',-sign*.64)
   }
  }
 }else if(s.pattern===3){
  for(const m of [-1,1]){
   c.save();c.scale(m,1)
   const g=c.createLinearGradient(8,-60,84,60);g.addColorStop(0,'#ffd9ea');g.addColorStop(.6,'#d779b0');g.addColorStop(1,'#8f4f9d')
   oval(c,43,-31,46,30,g,-.62);oval(c,33,33,34,24,g,.72)
   oval(c,51,-36,25,13,'#fff2f7a8',-.62);oval(c,37,35,17,9,'#fff2f7a8',.72)
   c.strokeStyle='#5a2c4c';c.lineWidth=3.4;c.lineCap='round';c.beginPath();c.moveTo(2,-34);c.quadraticCurveTo(9,-62,24,-72);c.stroke()
   c.restore()
  }
  oval(c,0,2,6,42,'#5a2c4c')
 }else if(s.pattern===4){
  for(const m of [-1,1]){
   c.save();c.scale(m,1);c.fillStyle='#d8577e'
   c.beginPath();c.moveTo(5,10);c.lineTo(48,78);c.lineTo(52,54);c.lineTo(76,56);c.closePath();c.fill()
   c.fillStyle='#f19ab4';c.beginPath();c.moveTo(0,0);c.bezierCurveTo(24,-52,80,-62,86,-32);c.bezierCurveTo(92,0,84,34,64,32);c.bezierCurveTo(40,30,18,16,0,0);c.fill()
   c.strokeStyle='#c24870';c.lineWidth=3.4;c.beginPath();c.moveTo(16,-4);c.quadraticCurveTo(40,-18,62,-20);c.moveTo(16,5);c.quadraticCurveTo(38,12,58,14);c.stroke()
   c.restore()
  }
  round(c,-14,-17,28,34,11,'#d8577e');round(c,-8,-12,8,20,4,'#ffc4d5')
 }else if(s.pattern===5){
  for(const [x,y,k,t] of [[-12,8,1,-.12],[55,-52,.42,.3],[52,55,.3,-.3]]){
   c.save();c.translate(x,y);c.scale(k,k);c.rotate(t)
   const g=c.createLinearGradient(-60,-60,50,70);g.addColorStop(0,'#ff9aae');g.addColorStop(1,'#c21f4c')
   c.fillStyle=g;c.beginPath();c.moveTo(0,66);c.bezierCurveTo(-100,-6,-62,-82,0,-34);c.bezierCurveTo(62,-82,100,-6,0,66);c.fill()
   oval(c,-32,-26,13,8,'#ffffffb0',-.6);c.restore()
  }
 }else if(s.pattern===6){
  for(const [x,y,k,t] of [[-14,8,64,-.1],[56,-48,25,.2],[50,52,20,.5],[-62,-66,13,0]]){
   const g=c.createLinearGradient(x-k,y-k,x+k,y+k);g.addColorStop(0,'#fff6cf');g.addColorStop(1,'#d59b34')
   c.fillStyle=g;c.beginPath()
   for(let i=0;i<10;i++){const a=t+i*Math.PI/5,r=i%2?k*.44:k;c.lineTo(x+r*Math.sin(a),y-r*Math.cos(a))}
   c.closePath();c.fill()
  }
 }else if(s.pattern===7){
  c.strokeStyle='#f4fbff';c.lineCap='round'
  for(let i=0;i<6;i++){
   c.save();c.rotate(i*tau/6);c.lineWidth=6;c.beginPath();c.moveTo(0,0);c.lineTo(0,-86)
   for(const [y,d] of [[-34,20],[-58,16]])for(const m of [-1,1]){c.moveTo(0,y);c.lineTo(m*d,y-d*.8)}
   c.stroke();oval(c,0,-86,6,6,'#cfeaf7');c.restore()
  }
  oval(c,0,0,11,11,'#cfeaf7')
 }else if(s.pattern===8){
  // A strip of lace. Its holes let the colour below show through.
  c.fillStyle='#fffaf2';c.fillRect(-94,-24,188,30)
  for(let i=0;i<5;i++)oval(c,-75+i*37.5,8,20,30,'#fffaf2')
  c.save();c.globalCompositeOperation='destination-out'
  for(let i=0;i<5;i++){const x=-75+i*37.5;for(let k=0;k<5;k++){const a=k*tau/5;oval(c,x+8*Math.sin(a),13-8*Math.cos(a),4,4,'#000')}}
  for(let i=0;i<10;i++)oval(c,-85+i*18.8,-10,5,7,'#000')
  c.restore()
 }else{
  const g=c.createLinearGradient(-95,-65,84,82)
  g.addColorStop(0,'#c6faff');g.addColorStop(.44,'#fff8e6');g.addColorStop(1,'#d9a342')
  c.beginPath();c.arc(-9,-3,73,1.01,5.09);c.bezierCurveTo(-58,-48,-25,40,30,59);c.fillStyle=g;c.fill()
  for(const [u,v,r] of [[43,-28,35],[7,12,14],[60,23,17],[-29,76,10]]){
   oval(c,u,v,r,4,g);oval(c,u,v,4,r,g,0)
  }
 }
 c.restore()
}
export function enamel(c,s,x,y,w,h){
 const g=c.createLinearGradient(x,y,x+w,y+h)
 g.addColorStop(0,'#793965');g.addColorStop(.55,'#e3a1bc');g.addColorStop(1,'#783c59')
 round(c,x,y,w,h,Math.min(w,h)*.1,g)
 design(c,s,x+w*.5,y+h*.48,w*.425)
 for(let i=0;i<18;i++)oval(c,x+w*(.09+(i*17%43)/50),y+h*(.10+.8*i/18),w*.009,w*.006,'#f9de93')
}
// A nail is wider and shorter than its picture. The ratio keeps a motif round.
export const ratioOf=(p,s)=>s.tipSize?1.75*s.tipSize.width/s.tipSize.length:Math.max(.3,Math.min(1.6,(p.W/512)/((p.L+(s.cap&&!s.naturalBase?s.E:.6))/896)))
export function film(c,s){
 const {x,y,rx,ry}=disc(s)
 if(s.kind==='gel'){enamel(c,s,(x-rx)*512,(y-ry-.13)*896,rx*1024,(2*ry+.13)*896);return}
 c.save();c.translate(x*512,y*896);c.scale(1,s.ratio??1)
 if(s.phase)oval(c,0,0,rx*512,rx*512,'#fffdf915')
 design(c,s,0,0,rx*490);c.restore()
}
let scratch
// One sticker with its own tint and with the places that were painted over.
function single(s){
 scratch??=blank(512,896)
 const c=scratch.getContext('2d')
 c.globalCompositeOperation='source-over';c.clearRect(0,0,512,896);film(c,s)
 if(s.color){
  const keep=blank(512,896);keep.getContext('2d').drawImage(scratch,0,0)
  c.globalCompositeOperation='color';c.fillStyle=s.color;c.fillRect(0,0,512,896)
  c.globalCompositeOperation='destination-in';c.drawImage(keep,0,0);keep.width=0
 }
 if(s.opacity!=null&&s.opacity<100){
  c.globalCompositeOperation='destination-in';c.fillStyle='rgba(0,0,0,'+s.opacity/100+')';c.fillRect(0,0,512,896)
 }
 if(s.cut){c.globalCompositeOperation='destination-out';c.drawImage(s.cut,0,0,512,896)}
 if(s.surfaceCut){c.globalCompositeOperation='destination-out';c.drawImage(s.surfaceCut,0,0,512,896)}
 c.globalCompositeOperation='source-over'
 return scratch
}
// The lists are never edited in place. A few recent pictures are kept.
const recent=new Map()
// Only derived canvases are cached here. Leave the design and its cuts intact.
export function releaseSealCache(){
 if(scratch){scratch.width=0;scratch=null}
 for(const {image} of recent.values())image.width=0
 recent.clear()
}
function entry(seals,ratio){
 const hit=recent.get(seals)
 if(hit&&hit.ratio===ratio){recent.delete(seals);recent.set(seals,hit);return hit}
 if(hit)hit.image.width=0
 const image=blank(512,896),c=image.getContext('2d')
 for(const s of seals)c.drawImage(single({...s,ratio}),0,0)
 const e={ratio,image};recent.set(seals,e)
 if(recent.size>14){const [k,old]=recent.entries().next().value;old.image.width=0;recent.delete(k)}
 return e
}
export const sealLayer=(seals,ratio)=>entry(seals,ratio).image
function alphaOf(image,soft){
 const a=blank(256,448),c=a.getContext('2d',{willReadFrequently:true})
 c.drawImage(image,0,0,256,448)
 const px=c.getImageData(0,0,256,448).data,mask=new Uint8Array(256*448)
 for(let i=0;i<mask.length;i++)mask[i]=soft||px[4*i+3]>=155?px[4*i+3]:0
 a.width=0;return mask
}
// Below a sticker the magnet and mirror effects of the paint do not show.
export function sealedOptics(optics,seals,ratio){
 if(!optics||!seals?.length)return optics
 const e=entry(seals,ratio)
 if(e.from!==optics){
  const soft=seals.some(s=>s.detail||s.opacity<100)
  e.mask??=alphaOf(e.image,soft)
  e.from=optics;e.optics=optical(optics,'paint',{kind:'clear',mask:e.mask,soft})
 }
 return e.optics
}
export function hitSeal(seals,ratio,p){
 for(let i=seals.length-1;i>=0;i--){
  const s=seals[i];if(s.kind==='gel')continue
  if(s.detail){
   // A line's open centre must not block taps on underlying decorations.
   const mask=single({...s,ratio}).getContext('2d').getImageData(Math.floor(p.x*512)-4,Math.floor(p.y*896)-4,9,9)
   if(mask.data.some((v,k)=>k%4===3&&v>=8))return i
   continue
  }
  const {x,y,rx,ry}=disc({...s,ratio})
  if(((p.x-x)/rx)**2+((p.y-y)/ry)**2<1.05)return i
 }
 return -1
}
// How much each point of a drawing was changed by new paint or by the eraser.
export function changedPaint(old,next){
 const read=a=>{
  if(!a)return new Uint8ClampedArray(4*256*448)
  const m=blank(256,448),c=m.getContext('2d',{willReadFrequently:true})
  c.drawImage(a,0,0,256,448);const px=c.getImageData(0,0,256,448).data;m.width=0;return px
 }
 const a=read(old),b=read(next),out=blank(256,448),c=out.getContext('2d'),image=c.createImageData(256,448)
 for(let i=0,k=0;i<a.length;i+=4,k++){
  const p=a[i+3],q=b[i+3]
  const gain=q>p?(q-p)/(255-p):p>q?(p-q)/p:0
  const tone=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))*Math.min(p,q)/65025
  const thick=(next?.heightMap?.[k]||0)-(old?.heightMap?.[k]||0)
  image.data[i+3]=255*Math.min(1,Math.max(gain,tone<.02?0:tone*1.7,thick>20?thick/90:0))
 }
 c.putImageData(image,0,0);return out
}
// A sticker that is entirely painted over is gone.
export function cutSeals(seals,ratio,hole,force=1){
 const made=new Map()
 return seals.map(s=>{
  if(!made.has(s.cut)){
   const cut=blank(256,448),c=cut.getContext('2d')
   if(s.cut)c.drawImage(s.cut,0,0)
   c.globalAlpha=force;c.drawImage(hole,0,0,256,448);made.set(s.cut,cut)
  }
  return {...s,cut:made.get(s.cut)}
 }).filter(s=>{
  const small=blank(64,112),c=small.getContext('2d',{willReadFrequently:true})
  const image=single({...s,ratio})
  c.drawImage(image,0,0,64,112)
  const left=c.getImageData(0,0,64,112).data.some((v,i)=>i%4===3&&v>60);small.width=0
  if(left||(!s.detail&&!(s.opacity<100)))return left
  // Very fine lines can disappear in the thumbnail even before a stroke.
  const data=image.getContext('2d').getImageData(0,0,512,896).data
  for(let i=3;i<data.length;i+=4)if(data[i])return true
  return false
 })
}
// Stickers over a stroke that is still being drawn.
export function overStroke(c,seals,ratio,hole,force=1){
 if(!seals?.length)return
 if(!hole){c.drawImage(sealLayer(seals,ratio),0,0);return}
 scratch??=blank(512,896)
 const all=sealLayer(seals,ratio),t=scratch.getContext('2d')
 t.globalCompositeOperation='source-over';t.clearRect(0,0,512,896);t.drawImage(all,0,0)
 t.globalCompositeOperation='destination-out';t.globalAlpha=force
 t.drawImage(hole,0,0,512,896);t.globalAlpha=1;t.globalCompositeOperation='source-over'
 c.drawImage(scratch,0,0)
}
