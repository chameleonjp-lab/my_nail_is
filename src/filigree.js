// All lengths are measured on an aspect-corrected square of the nail.
export const trims={cord:'金属の曲線',strand:'小粒の列',ring:'小粒の輪',edge:'縁取り',tip:'フレンチ',bloom:'透ける花',shell:'貝のかけら',mesh:'織り糸',check:'市松',spots:'ヒョウ柄',heart:'ハート',glow:'ぼかし',stars:'光の粒',ribbon:'透けるリボン',fir:'金糸のツリー'}
const tau=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const tone=(hex,n)=>'#'+hex.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*(1-Math.abs(n))+255*Math.max(n,0)).toString(16).padStart(2,'0')).join('')
const shade=(g,stops)=>{for(const [k,col] of stops)g.addColorStop(k,col);return g}
function disc(c,x,y,r,colour){
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=colour;c.fill()
}
function bead(c,x,y,r,col){
 const g=shade(c.createRadialGradient(x-.31*r,y-.44*r,0,x,y,r),[
  [0,'#ffffff'],[.19,tone(col,.66)],[.49,col],[.76,tone(col,-.34)],[.88,tone(col,.22)],[1,tone(col,-.41)]])
 disc(c,x+.22*r,y+.33*r,r*1.03,'#32152045');disc(c,x,y,r,g)
 disc(c,x-.34*r,y-.39*r,r*.18,'#ffffffef')
}
function metal(c,path,w,col){
 const g=shade(c.createLinearGradient(-95,-25,96,32),[[0,tone(col,-.3)],[.13,col],[.24,'#fffef8'],[.39,col],[.59,tone(col,-.45)],[.7,col],[.81,tone(col,.86)],[1,tone(col,-.25)]])
 for(const [dx,dy,width,ink] of [[.1*w,.35*w,w*1.3,'#37192046'],[0,0,w*1.06,tone(col,-.32)],[0,0,w*.89,g],[-.09*w,-.19*w,w*.15,'#fffdebab']]){
  c.save();c.translate(dx,dy);path();c.lineWidth=width;c.strokeStyle=ink;c.stroke();c.restore()
 }
}
export function trim(c,d){
 const {style,primary:a,secondary:b}=d
 const n=clamp(Math.round(d.count||9),2,36),k=clamp(d.curve||0,-100,100)/100
 const w=clamp(d.weight||5,1,24)
 let seed=36471
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 c.save();c.lineCap=c.lineJoin='round'
 if(['cord','strand','tip'].includes(style)){
  const path=()=>{
   c.beginPath();c.moveTo(-100,64*k);c.quadraticCurveTo(0,-192*k,100,64*k)
  }
  if(style==='tip'){
   path();c.lineTo(100,-360);c.lineTo(-100,-360);c.closePath()
   c.fillStyle=shade(c.createLinearGradient(0,-110,0,70),[[0,a],[1,tone(a,.23)]])
   c.fill();metal(c,path,w,b)
  }else if(style==='cord')metal(c,path,w,a)
  else{
   // Divide the arc by distance so the ends do not spread apart.
   const arc=[0]
   for(let i=1;i<=128;i++)arc.push(arc[i-1]+Math.hypot(200/128,512*k*((i-.5)/64-1)/128))
   for(let i=0,j=1;i<n;i++){
    const l=i*arc[128]/(n-1)
    while(j<128&&arc[j]<l)j++
    const u=(j-1+(l-arc[j-1])/(arc[j]-arc[j-1]))/64-1
    bead(c,u*100,64*k*(2*u*u-1),Math.min(w,arc[128]*.48/(n-1)),i%3?a:b)
   }
  }
 }else if(style==='ring'||style==='edge'){
  const ry=90*(1+.72*k)
  if(style==='edge')metal(c,()=>{c.beginPath();c.ellipse(0,0,92,ry,0,0,tau)},w,a)
  else for(let i=0;i<n;i++){
   const t=i*tau/n
   bead(c,92*Math.sin(t),-ry*Math.cos(t),Math.min(w,Math.min(92,ry)*Math.sin(Math.PI/n)*.98),i%3?a:b)
  }
 }else if(style==='bloom'){
  const petals=Math.min(n,18)
  for(let i=0;i<petals;i++){
   c.save();c.rotate(i*tau/petals);c.scale(.77+.38*k+.045*rnd(),.87+.13*rnd())
   c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-21,-19,-58,-91,-13,-96)
   c.bezierCurveTo(8,-100,2,-82,18,-93);c.bezierCurveTo(59,-73,24,-22,0,1)
   c.fillStyle=shade(c.createLinearGradient(0,0,3,-96),[[0,b+'b5'],[.35,a+'56'],[.72,a+'91'],[1,a+'e8']])
   c.fill();c.strokeStyle=a+'cb';c.lineWidth=w*.36;c.stroke()
   for(let j=-2;j<=2;j++){
    c.beginPath();c.moveTo(0,-6);c.quadraticCurveTo(3*j,-34,11*j,-71+8*rnd())
    c.lineWidth=.76;c.strokeStyle=tone(a,.68)+'90';c.stroke()
   }
   c.restore()
  }
  bead(c,0,0,8+w*.35,b)
  for(let i=0;i<9;i++)bead(c,14*Math.sin(i*tau/9),14*Math.cos(i*tau/9),2.4,b)
 }else if(style==='mesh'||style==='check'){
  const pitch=200/n
  c.beginPath();c.rect(-100,-100,200,200);c.clip()
  if(style==='check'){
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    c.fillStyle=(j+i)%2?a:b;c.fillRect(i*pitch-100,j*pitch-100,pitch+.24,pitch+.24)
   }
  }else for(let axis=0;axis<2;axis++){
   c.rotate(tau/4)
   for(let i=0;i<=n;i++){
    const y=-100+i*pitch
    for(let t=-3;t<=3;t++){
     c.strokeStyle=(i%3?b:a)+(t?'96':'dc')
     c.lineWidth=w*(t?.13:.47);c.beginPath()
     for(let x=-104;x<=104;x+=3)c.lineTo(x,y+t*w*.19+(rnd()-.5)*w*.4+Math.sin(x*.088)*k*3)
     c.stroke()
    }
   }
  }
 }else if(style==='shell'||style==='spots'||style==='stars'){
  for(let i=0;i<n;i++){
   const t=2.39996*i,rad=Math.sqrt(i/n)*88
   c.save();c.translate(Math.cos(t)*rad,Math.sin(t)*rad);c.rotate(rnd()*tau)
   const r=(.52+rnd()*.6)*w
   if(style==='spots'){
    c.beginPath();c.ellipse(0,0,1.5*r,r,0,0,tau);c.fillStyle=a;c.fill()
    for(let j=0;j<3;j++){const u=j*tau/3;c.beginPath();c.ellipse(0,0,1.52*r,r,0,u,u+.74+rnd());c.lineWidth=r*(.28+.29*rnd());c.strokeStyle=b;c.stroke()}
   }else if(style==='shell'){
    c.beginPath()
    for(let j=0;j<5;j++)c.lineTo(Math.cos(j*tau/5)*r*(.8+rnd()),Math.sin(j*tau/5)*r*(.7+rnd()))
    c.closePath()
    c.fillStyle=shade(c.createLinearGradient(-r,-r,r,r),[[0,a],[.21,b],[.46,'#fafffc'],[.59,tone(a,.45)],[.83,tone(b,.29)],[1,a]])
    c.fill();c.strokeStyle='#ffffffac';c.lineWidth=.85;c.stroke()
   }else{
    disc(c,0,0,r*1.32,shade(c.createRadialGradient(0,0,0,0,0,r*1.32),[[0,b],[1,b+'00']]))
    c.beginPath()
    for(let j=0;j<8;j++){const u=tau*j/8,q=j%2?r*.13:r;c.lineTo(Math.sin(u)*q,Math.cos(u)*q)}
    c.fillStyle=a;c.fill()
   }
   c.restore()
  }
 }else if(style==='ribbon'){
  // Light through the loops and fine seams that follow each fold.
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.rotate(side*.048)
   const high=49+22*k,fall=side===1?90:81
   c.beginPath()
   c.moveTo(-3,-2);c.bezierCurveTo(38,4,22,62,66,fall-6)
   c.lineTo(48,fall-8);c.lineTo(46,fall+5);c.bezierCurveTo(12,64,29,18,-3,4)
   c.fillStyle=shade(c.createLinearGradient(0,0,51,fall),[[0,b+'c2'],[.34,a+'44'],[.74,a+'ae'],[1,b+'39']])
   c.fill();c.lineWidth=w*.47;c.strokeStyle=a+'e5';c.stroke()
   c.beginPath();c.moveTo(0,1);c.bezierCurveTo(18,-12,75,-high*1.6,91,-high*.62)
   c.bezierCurveTo(113,21,49,30,0,5)
   c.fillStyle=shade(c.createLinearGradient(1,-14,98,4),[[0,b+'b0'],[.32,a+'65'],[.62,b+'19'],[.86,a+'66'],[1,a+'d4']])
   c.fill();c.strokeStyle=a;c.lineWidth=w*.64;c.stroke()
   for(let j=0;j<n;j++){
    const t=j/(n-1)
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(27,3-t*9,71,19-high*t,88,-high*.61)
    c.lineWidth=w*.25;c.strokeStyle=(j%3?a:b)+'ac';c.stroke()
   }
   c.restore()
  }
  bead(c,0,0,8+w*.55,b)
 }else if(style==='fir'){
  const rows=Math.min(n,9)
  metal(c,()=>{c.beginPath();c.moveTo(0,-88);c.lineTo(0,95)},w*.7,b)
  for(let j=0;j<rows;j++){
   const t=j/(rows-1),y=-53+136*t,r=17+t*(54+k*18)
   metal(c,()=>{
    c.beginPath();c.moveTo(-r,y);c.quadraticCurveTo(-r*.36,y-9,0,y-32)
    c.quadraticCurveTo(r*.45,y-10,r,y)
   },w,a)
  }
 }else if(style==='glow'){
  c.scale(1,1+.72*k)
  disc(c,0,0,100,shade(c.createRadialGradient(0,0,0,0,0,100),[[0,a],[w/32,b+'b0'],[1,b+'00']]))
 }else if(style==='heart'){
  c.beginPath();c.moveTo(0,86);c.bezierCurveTo(-154,-12,-74,-124,0,-48);c.bezierCurveTo(79,-124,151,-9,0,86)
  c.fillStyle=shade(c.createLinearGradient(-30,-83,15,71),[[0,tone(a,.42)],[.57,a],[1,tone(a,-.2)]])
  c.fill();c.strokeStyle=b;c.lineWidth=w*.55;c.stroke()
  c.beginPath();c.ellipse(-45,-42,8,16,.76,0,tau);c.fillStyle='#ffffff7c';c.fill()
 }
 c.restore()
}

