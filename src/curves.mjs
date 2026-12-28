// Knot positions are percentages of the editable surface. Width, border and
// spacing are in hundredths of a nail width, so a circle stays round on a toe.
export const maxCurves=32
const bounds=(a,x,y)=>Number.isFinite(a)&&a>=x&&a<=y
const color=a=>typeof a==='string'&&/^#[0-9a-f]{6}$/i.test(a)
const kinds=['stroke','area','dots','flow','ring','mask','clear']
const targets=['none','ink','weave','both','marks']
export function validCurves(list){
 if(list==null)return true
 return Array.isArray(list)&&list.length<=maxCurves&&list.every((c,i)=>{
  if(!c||!kinds.includes(c.kind)||!targets.includes(c.clip??'none')||!color(c.color))return false
  if(!Array.isArray(c.points)||c.points.length<2||c.points.length>48||
   !c.points.every(p=>Array.isArray(p)&&p.length===3&&bounds(p[0],-60,160)&&bounds(p[1],-60,160)&&bounds(p[2],0,300)))return false
  if(c.parent!=null&&(!Number.isInteger(c.parent)||c.parent<0||c.parent>=i))return false
  if(c.parent!=null&&!bounds(c.at,0,100))return false
  if(['rimColor','endColor'].some(k=>c[k]!=null&&!color(c[k])))return false
  if(['closed','invert','fade','hide','borderDots','flip'].some(k=>c[k]!=null&&typeof c[k]!=='boolean'))return false
  for(const [key,low,high] of [['width',.1,60],['rim',0,14],['opacity',0,100],['soft',0,100],['smooth',0,100],['space',1,70],['vary',0,100],['scatter',0,30],['bias',-100,100],['spacingEnd',20,300],['dotSize',.2,24],['offset',-18,18],['fill',0,100],['start',-180,180],['gap',0,95]]){
   if(c[key]!=null&&!bounds(c[key],low,high))return false
  }
  return true
 })
}
export function reflectCurves(list){
 return list.map(c=>({...c,...(c.kind==='ring'||c.scatter?{flip:!c.flip}:{}),...(c.offset?{offset:-c.offset}:{}),...(c.bias!=null?{bias:-c.bias}:{}),points:c.points.map(([x,y,w])=>[100-x,y,w])}))
}
const closed=c=>c.closed||c.kind==='area'||c.kind==='mask'||c.kind==='clear'
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v))
// Interpolate three channels together, including local diameter. A linked
// branch tracks distance along the parent instead of a fixed vertex index.
function sample(item,points){
 const n=points.length,loop=closed(item),k=(item.smooth??72)/600
 const at=i=>points[loop?(i+n)%n:clamp(i,0,n-1)]
 const out=[points[0]]
 for(let i=0;i<(loop?n:n-1);i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2)
  const steps=k?Math.max(3,Math.min(16,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2))):1
  for(let j=1;j<=steps;j++){
   const t=j/steps,u=1-t
   out.push(b.map((v,m)=>v*u*u*u+3*(v+k*(c[m]-a[m]))*u*u*t+3*(c[m]-k*(d[m]-v))*u*t*t+c[m]*t*t*t))
  }
 }
 return out
}
function lengths(p){
 const d=[0]
 for(let i=1;i<p.length;i++)d.push(d.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
 return d
}
function point(p,d,value){
 const i=Math.max(1,d.findIndex(x=>x>=value)),t=clamp((value-d[i-1])/Math.max(.00001,d[i]-d[i-1]))
 return p[i].map((x,j)=>p[i-1][j]+(x-p[i-1][j])*t)
}
export function resolveCurves(list,aspect){
 const done=[]
 for(const c of list||[]){
  const nodes=c.points.map(([x,y,w])=>[x,y/aspect,w])
  if(c.parent!=null&&done[c.parent]){
   const base=done[c.parent]
   const [x,y]=point(base.path,base.d,base.d.at(-1)*(c.at/100))
   nodes[0]=[x,y,nodes[0][2]]
  }
  const path=sample(c,nodes)
  done.push({nodes,path,d:lengths(path)})
 }
 return done
}
export function removeCurve(list,index,aspect){
 const rendered=resolveCurves(list,aspect)
 return list.flatMap((c,i)=>{
  if(i===index)return []
  if(c.parent===index){
   const {parent,at,...copy}=c,[x,y,w]=rendered[i].nodes[0]
   return [{...copy,points:[[clamp(x,-60,160),clamp(y*aspect,-60,160),w],...c.points.slice(1)]}]
  }
  return [c.parent>index?{...c,parent:c.parent-1}:c]
 })
}
function trace(c,points){
 c.beginPath();c.moveTo(points[0][0],points[0][1])
 for(const p of points.slice(1))c.lineTo(p[0],p[1])
}
// Masks share their editable geometry with outlines. They are never baked
// into a brush layer, so moving or deleting one restores previously hidden ink.
export function clipCurves(c,list,aspect,kind){
 if(!list?.length)return
 const keep=q=>!q.hide&&(q.clip===kind||q.clip==='both'&&kind!=='marks')
 if(!list.some(keep))return
 const data=resolveCurves(list,aspect),w=c.canvas.width,h=c.canvas.height
 list.forEach((q,i)=>{
  if(!keep(q))return
  const p=data[i].path.map(([x,y])=>[x*w/100,y*aspect*h/100])
  trace(c,p);c.closePath();if(q.invert)c.rect(-2,-2,w+4,h+4)
  c.clip('evenodd')
 })
}
function side(path,w,bias){
 return path.map(([x,y,r],i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1]
  const f=w*clamp(r/100,0,3)*bias/Math.max(1e-6,Math.hypot(dx,dy))
  return [x-dy*f,y+dx*f]
 })
}
function dot(c,x,y,r){
 if(r<=0)return
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function stroke(c,q,p,d){
 const w=(q.width??4)/2,space=q.space??10,irregular=(q.vary||0)/100
 if(q.kind==='dots'||q.kind==='ring'){
  const end=(q.spacingEnd??100)/100
  const n=clamp(Math.round(d.at(-1)/space*2/(1+end)),1,180)
  for(let i=0;i<n+(closed(q)?0:1);i++){
   const t=i/n,at=d.at(-1)*t*(2+(end-1)*t)/(1+end)
   const [x,y,r]=point(p,d,at)
   const radius=w*clamp(r/100,0,3)*(1+irregular*.64*Math.sin(i*12.89+1))
   const flip=q.flip?-1:1
   let X=x+flip*(q.scatter||0)*Math.sin(i*19.57),Y=y+(q.scatter||0)*Math.cos(i*2.4)
   if(q.offset){
    const a=point(p,d,Math.max(0,at-.1)),b=point(p,d,Math.min(at+.1,d.at(-1)))
    const f=q.offset/Math.max(.001,Math.hypot(b[0]-a[0],b[1]-a[1]))
    X-=(b[1]-a[1])*f;Y+=(b[0]-a[0])*f
   }
   if(q.kind==='dots')dot(c,X,Y,radius)
   else{
    c.beginPath();c.lineWidth=Math.max(.15,(q.rim||w*.48)*(1+.36*Math.sin(i*23)*irregular))
    const a=i*2.38+(q.start||0)*Math.PI/180,span=2*Math.PI*(1-(q.gap!=null?q.gap/100:irregular*(.08+.22*(.5+.5*Math.sin(i*2.83)))))
    c.save();c.translate(X,Y);c.scale(flip,1)
    c.ellipse(0,0,radius,radius*(1-irregular*.36),a,a,a+span)
    if(q.fill){c.save();c.globalAlpha*=q.fill/100;c.fillStyle=q.rimColor||q.color;c.fill();c.restore()}
    c.stroke();c.restore()
   }
  }
  return
 }
 const blush=(q.soft||0)/100,passes=blush?10:1,origin=c.globalAlpha
 for(let j=passes;j>=1;j--){
  const f=(j-.5)/passes,r=w*(1+blush*(2*f-1)),bias=(q.bias||0)/100*blush*(2*f-1)
  c.globalAlpha=passes===1?origin:origin/(passes-j+1+2*j*blush)
  const poly=side(p,r,1+bias).concat(side(p,r,-1+bias).reverse())
  trace(c,poly);c.closePath();c.fill()
  if(!closed(q))for(const a of [p[0],p.at(-1)])dot(c,a[0],a[1],r*clamp(a[2]/100,0,3))
 }
 c.globalAlpha=origin
}
export function paintCurves(c,list,aspect){
 if(!list?.length)return
 const data=resolveCurves(list,aspect)
 c.save();clipCurves(c,list,aspect,'marks')
 c.scale(c.canvas.width/100,c.canvas.height*aspect/100)
 c.lineCap='round';c.lineJoin='round'
 list.forEach((q,i)=>{
  if(q.hide)return
  const {path:p,d}=data[i],a=p[0],b=p.at(-1)
  c.save();c.globalAlpha=(q.opacity??100)/100
  let paint=q.color
  if((q.fade||q.endColor)&&!closed(q)&&Math.hypot(b[0]-a[0],b[1]-a[1])>.01){
   paint=c.createLinearGradient(a[0],a[1],b[0],b[1])
   paint.addColorStop(0,q.color);paint.addColorStop(1,(q.endColor||q.color)+(q.fade?'00':''))
  }
  c.strokeStyle=c.fillStyle=paint
  if(q.kind==='area'||q.kind==='mask'||q.kind==='clear'){
   trace(c,p);c.closePath()
   if(q.kind==='area')c.fill('evenodd')
   if(q.kind==='clear'){
    c.save();c.globalCompositeOperation='destination-out';c.fillStyle='#000'
    if(q.invert)c.rect(-100,-100,300,200+100/aspect)
    c.fill('evenodd');c.restore()
    if(q.invert){trace(c,p);c.closePath()}
   }
   if(q.rim){c.strokeStyle=q.rimColor||q.color;c.lineWidth=q.rim;c.stroke()}
   if(q.borderDots){
    c.fillStyle=q.rimColor||q.color
    stroke(c,{...q,kind:'dots',closed:true,width:q.dotSize||4},p,d)
   }
  }else stroke(c,q,p,d)
  c.restore()
 })
 c.restore()
}
// The same shape clips the view-dependent pigments and the height field.
const cache=new WeakMap()
export function inkMask(list,aspect){
 if(!list?.some(q=>!q.hide&&['ink','both'].includes(q.clip)))return null
 const cached=cache.get(list)
 if(cached?.aspect===aspect)return cached.mask
 const a=document.createElement('canvas');a.width=256;a.height=448
 const c=a.getContext('2d');clipCurves(c,list,aspect,'ink')
 c.fillRect(0,0,256,448)
 const bytes=c.getImageData(0,0,256,448).data,mask=new Uint8Array(256*448)
 for(let i=0;i<mask.length;i++)mask[i]=255-bytes[4*i+3]
 a.width=0;cache.set(list,{mask,aspect})
 return mask
}

export const hasWindow=list=>!!list?.some(q=>!q.hide&&q.kind==='clear'&&q.opacity!==0)
