import {geometry} from './registry.mjs'
// Procedural relief for decorative inlays. All local xy values use a 500 × 880 plate,
// heights and shell thicknesses are in mm. Lighting belongs to the scene renderer.
const C=geometry
const {PI,sin,cos,hypot,min,max,abs,round,sqrt,atan2}=Math, TAU=PI*2
const clamp=t=>max(0,min(1,t)), lerp=(a,b,t)=>a+(b-a)*t
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const shade=(a,b,t)=>'#'+[1,3,5].map(j=>round(lerp(parseInt(a.slice(j,j+2),16),parseInt(b.slice(j,j+2),16),clamp(t))).toString(16).padStart(2,'0')).join('')
const bez=(...a)=>t=>{
 const b=1-t,w=a.length===8?[b*b*b,3*t*b*b,3*t*t*b,t*t*t]:a.length===6?[b*b,2*t*b,t*t]:[b,t]
 let x=0,y=0
 for(let i=0;i<w.length;i++){x+=w[i]*a[i*2];y+=w[i]*a[i*2+1]}
 return [x,y]
}
const rot=(x,y,t,u,v)=>[x+cos(t)*u-sin(t)*v,y+sin(t)*u+cos(t)*v]
function register(id,draw){
 C[id]=(g,p)=>{
  const I=p.ink,A=p.accent,D=p.detail??1,G=p.gauge??1,Curl=(p.curl??50)*.01,F=round(p.facets??10)
  let k=(p.seed??3)>>>0
  const r=()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296)
  const wire=(fn,w,color=A,mat='gold',n=22,base=0)=>{
   const radius=w*G
   g.tube(seq(n,t=>{
    const [x,y,z]=fn(t)
    return [x,y,z??(base+radius*.018)]
   }),radius,color,mat)
  }
  function ring(x,y,rx,ry,w,col=A,mat='gold',base=0,n=40,angle=0){
   wire(t=>rot(x,y,angle,rx*cos(TAU*t),ry*sin(TAU*t)),w,col,mat,n,base)
  }
  function sweep(name,fn,W,Z,col,mat,nu=16,nv=5,h=.06){
   g.shell(name,nu,nv,(u,v)=>{
    let [x,y]=fn(u),a=fn(max(0,u-.001)),b=fn(min(1,u+.001)),dx=b[0]-a[0],dy=b[1]-a[1]
    let q=v*2-1,offset=q*max(.55,W(u))/(hypot(dx,dy)||1)
    return [x-dy*offset,y+dx*offset,Z(u,q)]
   },h,col,mat)
  }
  // Smooth rectangular net to disk. The corners retain a nonzero tangent.
  function disk(name,x,y,rx,ry,angle,z,col,mat,n=10,h=.05){
   g.shell(name,n,n,(u,v)=>{
    let a=u*2-1,b=v*2-1,s=a*sqrt(1-.499*b*b),t=b*sqrt(1-.499*a*a)
    return [...rot(x,y,angle,rx*s,ry*t),z(s,t)]
   },h,col,mat)
  }
  // Torn foil has an irregular rim and a set of tiny folds. No painted stand-in.
  function foil(x,y,sz,col=A,qty=3){
   for(let j=0;j<qty;j++){
    let t=r()*TAU,X=x+(j?cos(t)*sz*(.75+r()*.56):0),Y=y+(j?sin(t)*sz*(.75+r()*.64):0)
    let w=j?sz*(.12+r()*.43):sz,h=w*(.5+r()*.45),a=r()*PI,phase=TAU*r()
    let grid=w>23?5:w>10?3:2
    g.shell('foil',grid,grid,(u,v)=>{
     let s=u*2-1,l=v*2-1
     let sx=s*(1-.13*l*l+.06*sin(l*5+phase)),sy=l*(1-.14*s*s+.06*cos(s*6-phase))
     const folded=.05+.026*cos(l*6+s*4+phase)+.014*sin(s*10-3*l)+.025*j/qty
     return [...rot(X,Y,a,w*sx,h*sy),folded]
    },.025,col,'gold')
   }
  }
  function cutStone(x,y,a,b,col,octagon){
   // Girdle, stepped crown and a flat table. The rectangular cut has four clipped corners.
   const N=2*max(5,round(F*.68))
   function outline(u,v){
    const X=octagon?u*(1-.154*abs(v)**3):u*sqrt(1-.49*v*v)
    const Y=octagon?v*(1-.154*abs(u)**3):v*sqrt(1-.49*u*u)
    const ang=atan2(Y,X),step=TAU/F
    const level=octagon?max(abs(X),abs(Y),(abs(X)+abs(Y))/1.69):hypot(X,Y)*cos(ang-step*round(ang/step))
    return [a*X,b*Y,level]
   }
   g.shell('cut-stone',N,N,(u,v)=>{
    const [dx,dy,d]=outline(u*2-1,v*2-1)
    let crown=clamp((1-d)*2.25),face=cos(F*atan2(dy/b,dx/a))*.075*sin(crown*PI)
    return [x+dx,y+dy,.34+.69*crown+face]
   },.33,col,'glass')
  }
  draw({g,p,I,A,D,G,Curl,F,r,wire,ring,sweep,disk,foil,cutStone})
 }
}
register('roseline',({A,wire,Curl})=>{
 for(let j of [0,47]){
  const fn=bez(-24,380+j,240,-320+j+(Curl-.5)*88,538,387+j)
  wire(t=>fn(.087+.804*t),5.2,A,'gold',54)
 }
})
register('amber',({A,g,r,wire,D,G,Curl})=>{
 let path=t=>[65+448*t+10*sin(16*t)+4*sin(47*t),855-571*t-22*sin(9*t)-12*sin(t*26)]
 gildedSeam({A,g,r,wire,D,G,Curl},t=>path(.055+t*.836),7.1)
})
register('malachite',ctx=>{
 gildedSeam(ctx,t=>{
   let s=.078+.633*t
   return [-30+591*s+7*sin(s*26),676-690*s+37*sin(s*9)+11*cos(s*24)]
 },4.7)
 gildedSeam(ctx,t=>{
   let s=.075+.715*t
   return [212+337*s+8*cos(s*27),903-315*s-20*sin(s*6)]
 },4.3)
})
function gildedSeam({g,wire,A,r,D,G,Curl},path,W){
 let pts=[],a=0,n=round(106*D)
 for(let j=0;j<=n;j++){
   let [x,y]=path(j/n)
   a=.71*a+(r()-.5)*W*(.29+Curl*.47)
   pts.push([x+a,y+.24*a,W*G*(.014+.006*r())])
 }
 wire((t)=>pts[round(t*n)],W,A,'gold',n)
 for(let j=1;j<n;j+=3){
   let [x,y,z]=pts[j],b=r()*TAU
   let radius=W*G*(.33+.32*r())
   g.ball(x+.68*W*G*cos(b),y+.48*W*G*sin(b),z+.013*W*G,radius,A,'gold')
 }
}
register('mercury',({g,I,A,G,p,Curl,disk})=>{
 // Wide pooled silver with slow waves running down each edge.
 for(let [a,b,y0,y1,w,lo,hi] of [[210,-67,-60,974,55,.088,.799],[586,206+24*sin((p.seed-3)*1.9),-85,948,87,.337,.924]]){
  g.shell('liquid-metal',14,39,(u,v)=>{
   let t=lerp(lo,hi,v),y=lerp(y0,y1,t),q=2*u-1
   let x=lerp(a,b,t)+sin(t*7.9+.3)*w*.67+sin(14*t)*11
   const extent=w*(.64+.25*cos(1.5+t*14)+.12*sin(t*19)+.065*cos(21*t))*(.5+.5*G)
   let warp=q+.09*sin(y/65+u*11+sin(y/48)*1.2)*sin(PI*u)
   let corrugation=.079*sin(12*u+v*6)+.063*cos(24*u-v*11)+.026*sin(39*u+13*v)
   const rise=.055+(.34+Curl*.29+corrugation)*sqrt(max(0,1-q*q))*(.46+extent/100)
   return [x+extent*warp,y,rise]
  },.075,I,'silver')
 }
 for(let [x,y,a] of [[246,416,65],[152,572,40],[350,255,43]]){
   disk('dew',x,y,a,a,0,(s,t)=>.047+a*.0165*(.66+Curl*.68)*sqrt(max(0,1-s*s-t*t)),shade(A,'#ffffff',.3),'glass',12,.046)
 }
})
register('feather',({g,I,A,G,Curl,D,p,wire,sweep})=>{
 const main=bez(68,813,58,662,273,594,330,379),top=bez(330,379,389,174,271,27)
 const stem=t=>t<=.56?main(t/.56):top((t-.56)/.44)
 const tones=['#6568aa','#858cda',I,shade(I,'#76619c',.43),I,'#ae8bd2','#709dc9','#8ca3fa','#5063bd']
 const points=[[.085,125,600,1,24,0],[.156,147,482,1,32,1],[.22,183,367,1,35,2],[.311,224,270,1,38,3],[.418,247,158,1,42,4],[.554,261,85,1,37,6],[.094,232,768,-1,20,6],[.15,345,670,-1,36,4],[.217,416,560,-1,42,5],[.292,441,428,-1,39,2],[.37,418,311,-1,39,5],[.475,390,219,-1,32,1],[.588,349,143,-1,29,7]]
 for(let [t,X,Y,d,w,j] of points){
   let [x,y]=stem(t),a=atan2(Y-y,X-x),L=hypot(X-x,Y-y)
   const bend=w*d*(.5+Curl*.64)
   const fn=u=>rot(x,y,a,u*L,-bend*sin(u*PI)**2+bend*.42*sin(2*PI*u))
   const W=u=>.94+.9*w*(.7+.42*G)*sin(PI*u)**.89*(.62+.9*u)
   const Z=(u,q)=>.061+.09*u+.035*d*sin(u*PI)+(.155+.18*Curl)*sin(PI*u)*(1-q*q)*(.7+.3*sin(t*30+q*3.7))
   sweep('nacre-vane',fn,W,Z,tones[j],'opal',16,6,.06)
   for(let side of [-1,1])wire(u=>{
    const [x,y]=fn(u),a=fn(max(0,u-.002)),b=fn(min(1,u+.002)),angle=atan2(b[1]-a[1],b[0]-a[0])
    return [...rot(x,y,angle,0,side*W(u)),Z(u,side)]
   },1.25,'#dad4c7','silver',16)
 }
 wire(t=>[...stem(t),.15],5.6,A,'gold',64)
})
register('wing',({I,A,wire,G,Curl,sweep})=>{
 const black='#15111c'
 // Raised black enamel partitions use the same end points as the butterfly pigments.
 const veins=[
  [36,607,24,394,146,211],[146,211,197,335,120,454],[40,604,175,345],
  [173,339,174,103,283,102],[283,102,381,103,274,256],[175,345,411,155,396,288],
  [396,288,388,323,321,364],[321,364,201,479],[201,479,82,538,40,604],
  [205,478,422,267,411,406],[411,406,404,443,205,478],[43,640,117,496,373,483],
  [373,483,309,559,240,586],[240,586,43,640],[281,574,402,447,437,511],
  [219,597,294,566,430,618],[44,647,211,595],[211,595,256,651],[48,656,276,642,399,728],
  [48,656,188,704,288,788],[143,791,60,669],[143,791,181,869,244,842],[49,664,120,702,165,844]
 ]
 for(let d of veins)wire(bez(...d),2.95,black,'pigment',d.length===4?9:18)
 sweep('wing-spar',bez(33,648,74,523,422,455),u=>G*(2.8+6*sin(u*PI)),(u,q)=>.094+(1-q*q)*(.1+Curl*.12),black,'pigment',28,5,.09)
})
register('baroque',({g,p,I,A,G,D,Curl,F,wire,ring,sweep,cutStone})=>{
 for(const dir of [-1,1]){
  const curve=(...q)=>bez(...q.map((v,j)=>j%2?v:250+v*dir))
  function tendril(q,w=5,n=16,z=0){wire(curve(...q),w,A,'gold',n,z)}
  function bud(q,width,z=0){
   sweep('acanthus',curve(...q),u=>(1.15+width*sin(PI*u)**.76)*(.65+.35*G),
    (u,q)=>z+.069+.12*sin(u*PI)+(.14+.14*Curl)*(1-abs(q))*sin(u*PI)**.76,
    A,'gold',13,5,.066)
  }
  tendril([59,668,66,557,142,559,186,510],6.6,22)
  tendril([186,510,229,460,189,404,151,433],6.6,21)
  tendril([151,433,126,457,148,473,160,458],6.6,16)
  tendril([133,552,248,503,183,402,161,346],5,24)
  tendril([161,346,146,299,180,286],5)
  tendril([64,655,88,575,175,602,165,678],5.3,23)
  tendril([165,678,161,715,135,704,148,677],5.3,16)
  tendril([39,755,68,814,104,781],5.2)
  tendril([104,781,126,757,94,741,92,757],5.2,12)
  bud([65,622,88,544,159,545,147,473],12,.04)
  bud([77,605,130,533,227,553,225,461],12)
  bud([71,621,113,541,205,566,170,613],12,.01)
  bud([63,710,74,636,113,646,131,671],10)
  bud([23,767,61,807,81,765],9)
  bud([2,622,18,557,43,577],7)
  bud([158,372,154,321,183,281],12)
  for(let [x,y,w] of [[152,457,9],[148,677,10],[95,753,9],[41,572,7],[215,508,7],[179,315,6],[170,611,10]]){
   let R=w*G
   g.ball(250+x*dir,y,.019*R,R,A,'gold')
  }
 }
 const ruby=shade(I,'#490212',.56)
 for(let [y,h,w] of [[525,85,17],[793,60,13]])sweep('fleuron',t=>[250,y+h*t],u=>1.3+w*sin(u*PI)**.82,(u,q)=>.08+.19*(1-abs(q))*sin(u*PI),A,'gold',11,6,.07)
 ring(250,696,55,76,7.2,A,'gold',.07,48)
 ring(250,696,62,85,3.6,A,'gold',.025,48)
 cutStone(250,696,50,70,ruby,false)
 let count=round(32*min(1.18,D))
 for(let j=0;j<count;j++){
  let a=TAU*j/count
  g.ball(250+62*cos(a),696+85*sin(a),.147,5.42*min(G,1.26),A,'gold')
 }
 for(let j=0;j<4;j++){
  let a=j*PI/2
  g.ball(250+51*cos(a),696+70*sin(a),.326,8.7,A,'gold')
 }
})
register('deco',({g,p,I,A,G,D,F,Curl,wire,ring,sweep,cutStone})=>{
 for(let dir of [-1,1]){
  const ray=(...q)=>bez(...q.map((v,j)=>j%2?v:250+dir*v))
  const rail=(q,w=5.4,n=16)=>wire(ray(...q),w,A,'silver',n)
  rail([23,864,23,745],6)
  rail([23,745,48,627,234,570],6,23)
  rail([234,570,220,505],6,7)
  rail([220,505,147,547,36,684],6,25)
  rail([34,701,209,395],5.4,24)
  rail([209,395,191,353,133,331])
  rail([133,331,35,660],5.4,24)
  rail([16,676,147,217],5.4,28)
  rail([147,217,101,173,33,168])
  rail([33,168,15,674],5.4,30)
  rail([45,108,20,637],5.3,30)
  rail([43,703,43,780],6)
  const count=round(11*min(1.33,D))
  for(let j=0;j<=count;j++){
   const t=j/count, x=250+dir*(70+144*t),y=665-189*t+64*t*t
   g.gem(x,y,.088,7.7/max(.85,D*.86),'#f1ecdf',max(6,F-2))
  }
 }
 wire(bez(205,108,295,108),5.4,A,'silver',9)
 g.shell('pave-channel',4,24,(u,v)=>[250+(u-.5)*(89-51*v),107+508*v,.046+.04*(1-sin(u*PI))],.045,shade(A,'#47352f',.48),'silver')
 let count=round(14*min(1.2,max(.7,D)))
 for(let j=0;j<count;j++){
  const t=j/count, y=137+445*(1-(1-t)**1.26)
  g.gem(250,y,.14,19-t*9.5,'#fff8f1',F)
 }
 ring(250,607,26,26,5.2,A,'silver',.05,22)
 g.gem(250,607,.146,23,'#fff9f1',F)
 const edges=[[-33,-75],[33,-75],[53,-53],[53,53],[33,75],[-33,75],[-53,53],[-53,-53],[-33,-75]]
 for(let j=1;j<edges.length;j++){
  const [x,y]=edges[j-1],[X,Y]=edges[j]
  wire(bez(250+x,707+y,250+X,707+Y),6.4,A,'silver',9,.02)
 }
 cutStone(250,707,48,70,I,true)
 for(const s of [-1,1])for(const t of [-1,1]){
  const x=250+45*s,y=707+64*t
  g.ball(x,y,.246,12.8,A,'silver')
  g.gem(x,y,.47,7.3,'#f4eadb',F)
 }
})
register('aurora',({sweep,g,p,D,G,Curl})=>{
 // A closed, pointed crescent with raised shoulders.
 const angle=.38+(Curl-.5)*.48
 const center=bez(-15,-47,48,-38,36,55,-37,40)
 const fn=t=>rot(346,201,angle,...center(t))
 sweep('crescent',fn,u=>.78+10.6*(.58+.42*G)*sin(PI*u)**1.31,
   (u,q)=>.059+(.16+.12*Curl)*sin(u*PI)*(1-q*q), '#f4c66b','gold',34,7,.057)
})
register('pressed',({g,p,I,A,Curl,D,wire,sweep,foil})=>{
 const gold='#d6a336'
 for(let [x,y] of [[85,198],[236,54],[129,130],[53,736],[247,836],[375,799],[437,656],[463,530]])foil(x,y,14,gold,3)
 // Thin botanical inclusions under a transparent cap. The ink remains visible.
 for(let [cx,cy,k] of [[193,397,.95],[84,566,.34]]){
  const n=round(p.petals??5)
  for(let j=0;j<n;j++){
   const a=(n===5?[0,-1.27,1.29,3.49,2.54][j]:TAU*j/n)+.06
   const small=n===5&&j>2,len=k*(small?101:172),wid=k*(small?28:78)*min(1,5/n)
   const fn=t=>rot(cx,cy,a,0,-len*t)
   sweep('dry-petal',fn,u=>.78+wid*(.54+.81*u)*sin(PI*u)**.64,
    (u,q)=>.04+.16*k*Curl*u+.055*sin(u*PI)*(1-q*q)+.012*sin(q*13+u),
    k>.6?I:'#e4a631','gel',9,4,.035)
  }
  for(let j=0;j<7;j++)g.ball(cx+k*9*cos(TAU*j/7),cy+k*8*sin(TAU*j/7),.088,k*3.7,gold,'pigment')
 }
 wire(bez(175,855,258,648,191,392),2.6,A,'pigment',30)
 wire(bez(178,839,206,659,381,514),1.73,A,'pigment',21)
 wire(bez(381,514,478,404,419,237),1.73,A,'pigment',21)
})
register('koi',({g,p,I,A,G,r,Curl,ring,foil,disk,wire,sweep})=>{
 for(let [x,y] of [[110,130],[146,100],[196,65],[63,779],[446,632]])foil(x,y,9,'#ebca6f',2)
 for(let [x,y,k,a] of [[122,644,1,-.36],[343,233,.91,.43],[90,410,.48,.1]]){
  for(let [i,r] of [35,53,99,132].entries()){
   if(x===90&&r>99)continue
   const R=k*r
   const path=t=>rot(x,y,a,R*cos(t*TAU),R*.89*sin(t*TAU))
   const under=(u)=>[...path(u),.037+.028*(1+sin(u*TAU*3))]
   wire(under,k*(i===2?5.5:3.4),'#cff7f3','gel',r>80?48:28)
  }
 }
 const pad=(t)=>rot(325,141,.2,109*cos(t),96*sin(t))
 wire(u=>pad(3.03+u*5.97),2.15,'#e5f3bb','silk',44)
 for(let j=0;j<10;j++){
  const [x,y]=pad(3.07+j*.59)
  wire(bez(325,141,x,y),1.06,shade(A,'#fffad2',.37),'silk',9)
 }
 g.ball(193,345,.11,7.9,'#281809','pigment')
 for(const [x,y,a] of [[143,498,9],[114,307,15],[345,801,9],[379,747,13],[78,522,7],[435,549,8],[217,201,9],[165,245,8]]){
  disk('bubble',x,y,a,a,0,(u,v)=>.033+.011*a*sqrt(max(0,1-u*u-v*v)),'#d4f8f3','gel',6,.03)
 }
})
register('crane',({I,A,wire,foil,sweep,Curl})=>{
 for(let [x,y,s] of [[327,183,49],[352,200,29],[291,147,35],[93,786,27],[156,798,60],[212,823,36],[56,588,16],[42,575,22],[346,107,12]])foil(x,y,s,A,5)
 wire(bez(78,274,166,305,162,328),1.85,A,'gold',10)
 wire(bez(323,494,412,555,462,712),2.12,A,'gold',14)
 wire(bez(312,499,436,648,462,652),2.12,A,'gold',14)
 function primary(x,y,X,Y,width,curve,z){
  const t=atan2(Y-y,X-x),l=hypot(X-x,Y-y)
  const fn=u=>rot(x,y,t,l*u,-width*curve*1.39*sin(PI*u))
  sweep('silk-quill',fn,u=>.68+width*sin(u*PI)**.72,
   (u,q)=>.04+z+.12*Curl*sin(PI*u)+.087*(1-abs(q))*sin(PI*u),I,'silk',12,4,.048)
 }
 for(let j=0;j<10;j++){
  primary(274,418-4*j,370+95*sin(j*PI/18*1.9),171+j*23,14,-1.1+.067*j,.009*j)
  const a=j/9
  primary(231,477,24+159*a*a,622+113*sin(a*1.94),14,-.74+a*.41,.007*j)
 }
})
register('porcelain',({I,A,wire})=>{
 wire(bez(3,298,257,-172,488,271),3.15,I,'pigment',55)
 wire(bez(2,355,241,-137,493,313),2.3,I,'pigment',55)
 for(const d of [[22,713,102,779,233,732],[220,569,35,421,188,320],[188,320,235,259,327,226],[327,226,386,198,380,146],[177,331,218,223,168,151],[115,441,121,307,70,265],[311,731,364,792,390,888],[145,743,66,739,63,658]]){
  wire(bez(...d),1.8,I,'pigment',20)
 }
})
