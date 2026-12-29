import {pigments} from './registry.mjs'
// Magnetic dust, ombre and northern lights
const rng=k=>()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296),P=pigments
function grad(c,a,b,d,e,...colors){const g=c.createLinearGradient(a,b,d,e);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,6.284);c.fill()}
function line(c,path,w,ink){c.strokeStyle=ink;c.lineWidth=w;c.stroke(path)}
P.mist=(c,p)=>{
 c.fillStyle=grad(c,0,5,35,820,p.ink,p.ink+'d1',p.accent+'ed',p.accent+'79',p.accent+'00');c.fillRect(-120,-120,740,1120)
}
P.magnetic=P.roseline=(c,p)=>{
 let r=rng(86+p.seed),rose=p.id==='roseline',f=rose?.77:.95
 const axis=x=>451-(x-250)*f+12*Math.cos((x+40)*.012)
 let path=new Path2D();path.moveTo(-40,axis(-40));for(let x=-38;x<560;x+=2)path.lineTo(x,axis(x))
 c.save();c.shadowBlur=38;c.shadowColor=p.ink;line(c,path,102,p.ink+'14');line(c,path,34,p.ink+'28');c.restore()
 const n=22000*p.detail
 for(let i=0;i<n;i++){
  let x=r()*500,y=i>n*.58?axis(x)+Math.pow(r(),1.15)*(r()-.5)*230:r()*880
  let k=r();c.globalAlpha=Math.min(1,(.235+.63*Math.exp(-(((y-axis(x))/49)**2)))*(.24+r()*.9)+r()**14*.39)
  dot(c,x,y,.46+r()**3*1.24,k>.89?'#ffffff':k>.39?p.ink:k>.13?p.accent:rose?'#4d152d':'#3b406f')
 }
 c.globalAlpha=1
}
P.aurora=(c,p)=>{
 let r=rng(90+p.seed)
 c.fillStyle=grad(c,0,90,210,880,'#0e1225','#242547','#352557','#724886','#172546');c.fillRect(0,0,500,880)
 c.save();c.globalCompositeOperation='screen'
 for(let j=0;j<2;j++)for(let i=0;i<1800;i++){
   const x=500*r(),v=(j?650-82*Math.sin(x*.009+3.45):352-111*Math.cos(x*.0077)+13*Math.sin(x*.029))+(r()-.55)*83,h=(.4+r()*.72)*(150+86*Math.sin(x*.036))+43
   const t=grad(c,x,v+52,x-15,v-h,p.ink+'00',j?p.accent:p.ink,p.ink+'44',p.accent+'00')
   c.globalAlpha=.016+r()*.086;c.strokeStyle=t;c.lineWidth=r()**4*15+.45;c.beginPath();c.moveTo(x,v+55);c.lineTo(x-19,v-h);c.stroke()
 }
 // Wavering lower border of the aurora. Curves are driven by the same colours as the vertical curtains.
 for(let j=0;j<2;j++){
   let l=new Path2D()
   for(let i=0;i<=140;i++){
      let t=i/140,x=105+298*Math.sin(t*3.47-.48)+j*35,y=233+445*t+8*Math.cos(t*20)+21*j
      l.lineTo(x,y)
   }
   for(let [w,a] of [[146,.045],[94,.083],[58,.13],[33,.17],[20,.15],[12,.10]]){
     c.save();c.globalAlpha=a*.82;c.shadowBlur=w*.5;c.shadowColor=j?p.accent:p.ink
     line(c,l,w,grad(c,0,200,0,705,'#00000000',j?p.accent:p.ink,j?p.accent:p.ink,'#00000000'));c.restore()
   }
 }
 for(let i=0;i<2350*p.detail;i++){
   let x=r()*500,y=r()*880,s=.4+Math.pow(r(),7)*2.75
   c.globalAlpha=.26+r()*.72;dot(c,x,y,s,i%3?'#ffffff':'#c2d1ff')
   if(s>2.13){dot(c,x,y,4,'#8fb9ff45');c.fillRect(x-.5,y-5,1,10);c.fillRect(x-5,y-.5,10,1)}
 }
 c.restore()
 for(let [x,y,h] of [[44,883,86],[85,885,118],[152,891,212],[241,890,159],[305,889,95],[450,920,158],[383,887,82]]){
  c.fillStyle='#090b19';c.fillRect(x-3,y-h,6,h)
  for(let a=0;a<70;a++){
   const b=r(),z=y-h+b*h,w=(5+b*43)*(r()*.65+.6)
   for(let s of [-1,1]){
    c.beginPath();c.moveTo(x,z-17);c.lineTo(x+w*s,z+7*r());c.lineTo(x,z-1);c.fill()
    for(let i=0;i<5;i++)c.fillRect(x+w*s*r(),z-5*r(),s*8,2)
   }
  }
 }
}
