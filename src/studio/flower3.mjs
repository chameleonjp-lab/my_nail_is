import {geometry} from './registry.mjs'
// Physical motif geometry in the nail's intrinsic coordinate system.
const C=geometry;
const {sin,cos,PI,sqrt,min,max,abs,pow,hypot,round}=Math;
const tau=PI*2;
const blend=(a,b,t)=>{
 const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
 let z=0;for(let shift=16;shift>=0;shift-=8)z=z*256+round(((x>>shift)&255)*(1-t)+((y>>shift)&255)*t);
 return '#'+z.toString(16).padStart(6,'0')
};
const path=(n,at)=>Array.from({length:n+1},(_,k)=>at(k/n));
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const white='#fffdf9';
function width(y){
 let q=y<=506?(506-y)/504:(y-506)/365;
 return 237*pow(max(.0001,1-pow(abs(q),y<=506?2:4)),y<=506?.5:.25)
}
const inside=(x,y)=>y>=5&&y<=868&&abs(x-250)<=width(y);
const cubic=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3;
function settings(p){
 return {k:(p.curl??50)/100,w:p.gauge??1,q:p.twist??4,n:round(p.petals??5),
    r:rng(((p.seed??3)*1377+37)>>>0),d:p.detail??1,f:round(p.facets??10),I:p.ink,A:p.accent}
}
// A swept midrib with transverse cupping, raised ribs and curled margins.
function flower(g,p,double){
 const {k,w,q,n,r,d,I,A}=settings(p);
 const count=double?n+n+2+4:n;
 const nu=count<=6?17:count<=10?14:count<=17?11:9;
 const nv=min(18,Math.floor(2290/nu/count));
 function whorl(name,cx,cy,radius,num,phase,tier){
   const bud=tier===3,inner=tier===2,outer=tier===1;
   const rise=inner?.79:outer?.52:bud?.37:.96;
   const foot=inner?.52:bud?.12:.185;
   const thickness=bud?.092:inner?.18:outer?.156:.188;
   for(let j=0;j<num;j++){
     const own=p.leaves?.find(t=>t.key===name+'-'+j)
     const a=phase+tau*j/num+(r()-.5)*.072+(own?.angle||0)*PI/180,ca=cos(a),sa=sin(a);
     const len=radius*(.937+r()*.056)*(own?.length??100)/100,lean=(r()-.5)*.131;
     const half=len*min(.562,(double?2.38:2.06)/num);
     const tilt=(.58+r()*.51)*(.4+k),fold=(.096+r()*.052)*q/4;
     const wave=tau*r(),asym=(r()-.5)*.046;
     function face(u,v){
       const t=1-v,b=2*u-1;
       const f=t*t*(3-2*t)*.69+.31*t;
       const edge=pow(abs(b),3),envelope=sin(PI*t);
       const span=.058+pow(max(0,envelope),.68)*(.52+.84*t);
       const roll=sin(wave+t*PI*5.3+b*.63),ripple=sin(b*9+wave+f*4.6);
       const dx=half*span*b*(1+.026*edge*roll)+lean*len*t*t;
       const dy=len*(.048+.95*f+envelope*envelope*(.008*edge*roll+.003*ripple));
       const edgeLift=tilt*span*b*b*(.15+k*.31);
       const rib=.022*cos(14*b+t*2.2)*span+.014*ripple*f;
       const longitudinal=(.72*f+.39*envelope+.21*f**3)*(.69+.81*k);
       const height=foot+f*(own?.lift||0)/100+rise*(longitudinal+edgeLift+fold*b*span+
         edge*envelope*(.035*roll+asym)+rib);
       return [cx+dx*ca+dy*sa,cy+dx*sa-dy*ca,max(thickness+.005,height)]
     }
     const tone=own?.color||(outer?blend(I,'#ddb8a7',.17):I);
     g.shell(name+'-'+j,nu,nv,face,thickness,tone,double?'silk':'gel');
     if(!bud){
       const lines=max(1,min(double?3:7,round((double?2:5)*d)));
       for(let i=0;i<lines;i++){
         let f=(i+1)/(lines+1),end=.09+r()*.22;
         const arc=path(10,v=>{
           let u=.5+(f-.5)*(.68+.36*v)+.019*sin(v*3+f);
           let pos=face(u,.865-(.865-end)*v);
           pos[2]+=.014;return pos
         });
         g.tube(arc,(double?.68:.92)*w,blend(tone,white,.34),'silk');
       }
     }
   }
 }
 if(!double){
   whorl('petal',250,447,214,n,.225,0);
   g.ball(250,447,.985,47,A,'pearl');
 }else{
   whorl('camellia-outer',249,493,235,n+2,.357,1);
   whorl('camellia-inner',249,493,157,n,.028,2);
   whorl('bud',322,164,61,4,.232,3);
   g.ball(249,493,.65,26,I,'silk');
   g.ball(322,164,.17,11,A,'gold');
   const amount=round(9+5*d);
   for(let j=0;j<amount;j++){
      const a=j*2.39996323,extent=sqrt((j+1)/amount)*46;
      const x=cos(a)*extent,y=sin(a)*extent,h=1.51+.36*r()-.26*extent/46;
      const stem=path(6,t=>[249+x*(.17+.83*t),493+y*(.17+.83*t),.74+(h-.74)*t+.075*sin(PI*t)]);
      g.tube(stem,1.85*w,A,'gold');g.ball(249+x,493+y,h,5.65+2.4*r(),A,'gold');
   }
 }
}
C.blossom=(g,p)=>flower(g,p,false);
C.camellia=(g,p)=>flower(g,p,true);
// Sweep a closed lenticular cross section along any curve in the nail chart.
function strip(g,id,spine,half,level,height,col,mat,nu=7,nv=42,wall=.068){
 const face=(u,v)=>{
    const [x,y]=spine(v),a=spine(max(0,v-.0001)),b=spine(min(1,v+.0001));
    const dx=b[0]-a[0],dy=b[1]-a[1],l=max(.0000001,hypot(dx,dy));
    const step=.006,base=max(step,min(v,1-step));
    const c=spine(base-step),d=spine(base+step),e=spine(base);
    const vx=d[0]-c[0],vy=d[1]-c[1],ux=d[0]+c[0]-2*e[0],uy=d[1]+c[1]-2*e[1];
    const radius=hypot(vx,vy)**3/max(1e-13,4*abs(vx*uy-vy*ux));
    const t=2*u-1,h=min(half(v),radius*.61)*t/l;
    return [x+h*dy,y-h*dx,level(v)+height(v)*pow(max(0,1-t*t),.63)]
 };
 g.shell(id,nu,nv,face,wall,col,mat);return face
}
// Separate, tilted planes of nacre with a solid rim.
function chip(g,id,x,y,w,h,a,z,color,mat,r,k,nu=5,nv=6){
 const dx=cos(a),dy=sin(a),pitch=(r()-.5)*.1,roll=(r()-.5)*.08;
 const notch=.17+r()*.33,skew=(r()-.5)*.61,chipPhase=r()*tau;
 function point(u,v){
   const t=2*v-1,b=2*u-1;
   const span=1-notch*abs(t)+.056*sin(v*9+chipPhase)+.108*t;
   const X=w*(span*b+skew*t),Y=h*(t+.07*b);
   const arc=.028*k*(1-b*b)+.014*cos(3.6*t+chipPhase);
   return [x+dx*X-dy*Y,y+dy*X+dx*Y,z+pitch*t+roll*b+arc+.036*(1-max(abs(t),abs(b)))]
 }
 g.shell(id,nu,nv,point,.038,color,mat)
}
function flow(g,p,opal){
 const {r,k,q,w,d,I,A}=settings(p);
 const pearl=['#ddf9f6','#ecdafe','#fff3c2','#d1e8fd','#dee0ff','#ffeee6'];
 const coords=opal?[[163,171,39,112,.61],[208,236,31,73,.82],[311,363,48,67,.18],[74,565,33,54,.57],[368,683,45,82,-.37],[287,777,32,63,.53],[437,524,10,43,.06]]:
 [[343,211,24,60,-.61],[372,411,49,62,-.53],[364,545,50,56,.6],[282,501,11,44,.91],[405,722,8,39,.19]];
 if(opal){
   g.shell('azure-gel',14,25,(u,v)=>{
     const y=3+v*(663-331*u+41*sin(u*7.34+.32));
     return [u*500,y,.111+.066*(1-v)+(.015+.042*k)*sin(PI*u)*sin(v*PI)]
   },.09,I,'glassblue');
   const waves=[
     t=>[60+348*t,356-193*t+26*sin(t*6.28+2.12)],
     t=>[37+412*t,689-332*t+24*sin(5.6*t+2.87)]];
   waves.forEach((wave,j)=>{
     strip(g,'nacre-flow-'+j,wave,t=>2+sin(Math.PI*t)**.8*(18+17*k+9*cos(11*t)),()=>.203,()=>.073,blend(I,white,.86),'gel',7,30,.055);
     for(let i=0;i<round(5*d);i++){
       const off=(r()-.5)*36;
       g.tube(path(22,t=>{
        const [x,y]=wave(t);return [x,y+sin(PI*t)*(off+5*cos(t*9+i)),.248+.024*sin(PI*t)]
       }),(.66+r()*.97)*w,blend(I,white,.72),'silk')
     }
   });
 }
 const z=opal?.261:.122;
 coords.forEach(([x,y,a,b,angle],j)=>{
   const hue=blend(I,pearl[j%6],opal?.76:.54);
   chip(g,'plate-'+j,x,y,a,b,angle,z,hue,'opal',r,k,6,8);
   for(let i=0;i<round(d*6);i++){
     const t=tau*r(),X=x+cos(t)*a*r()*1.3,Y=y+sin(t)*b*r()*1.23;
     if(!inside(X,Y))continue;
     const f=.12+r()*.23;
     chip(g,'lamella-'+j+'-'+i,X,Y,a*f,b*f*.85,angle+r()-.5,z+.065+r()*.025,
      blend(I,pearl[(j+i)%6],.77),i%3?'opal':'glassblue',r,k,3,3)
   }
 });
 const paths=opal?[[307,46,403,170,487,308,309,491,2,9,6],[309,491,147,658,103,749,201,854,6,10,1.3]]:
 [[225,37,128,202,302,193,397,326,1.5,33,12],[397,326,469,426,484,585,375,648,12,5,17],[375,648,280,701,208,717,128,810,17,3,18],[128,810,108,833,87,818,72,797,18,7,1.4]];
 const get=t=>{
   const j=min(paths.length-1,Math.floor(t*paths.length)),a=paths[j],v=t*paths.length-j;
   return [cubic(a[0],a[2],a[4],a[6],v),cubic(a[1],a[3],a[5],a[7],v),
    ((1-v)**2*a[8]+2*v*(1-v)*a[9]+v*v*a[10])*w*(1+.035*sin(t*tau*q))]
 };
 strip(g,'silver-river',get,t=>get(t)[2],t=>opal?.265:.125,
   t=>.057+get(t)[2]*(.011+.008*k),A,'silver',9,opal?79:100,.114);
}
C.opal=(g,p)=>flow(g,p,true);
C.ribbon=(g,p)=>flow(g,p,false);
C.scallop=(g,p)=>{
 const {r,k,d,q,I,A,f,w}=settings(p);
 const cx=184,cy=751,number=min(13,round(8+d*3)),bend=(q-4)*.007+.028;
 const spans=Array.from({length:number+1},(_,j)=>{
    const t=j/number;
    return -.93+3.12*(.52*t+.48*(.5-.5*cos(t*PI)))+(j>0&&j<number?(r()-.5)*.024:0)
 });
 function limit(a){
   let lower=3,upper=952;
   for(let j=0;j<14;j++){
     const h=(upper+lower)*.5;
     if(inside(cx+sin(a)*h,cy-cos(a)*h))lower=h;else upper=h
   }
   return lower;
 }
 for(let j=0;j<number;j++){
   const lo=spans[j],hi=spans[j+1],h=.39+.075*r()+.36*k;
   function shell(u,v){
     const t=1-v,angle=lo+(hi-lo)*(.008+.984*u);
     const span=limit(angle),R=14+(span-14)*t;
     const a=angle+bend*sin(PI*t);
     const cross=pow(max(0,sin(PI*u)),.74);
     const crown=(.19+.81*pow(t,.73))*(.32+.68*sin(PI*t*.91));
     const z=.168+h*crown*cross+.023*sin(8*u+3*t)*cross;
     return [cx+R*sin(a),cy-R*cos(a),z]
   }
   g.shell('rib-'+j,10,14,shell,.134,j%2?I:blend(I,'#ffe0d7',.24),'opal');
   g.tube(path(15,t=>shell(.02,t)),1.38*w,blend(I,white,.65),'pearl');
   if(j>1&&j<number-1){
      const mid=.34+r()*.31,off=.07+r()*.17;
      g.shell('iridescent-inlay-'+j,4,5,(u,v)=>{
        const pos=shell(mid+(u-.5)*(.29+.33*sin(PI*v)),off+v*.42);
        pos[2]+=.026+.024*sin(PI*u)*sin(PI*v);return pos
      },.035,blend(I,j%2?'#b4cdff':'#fae0ff',.52),'glassblue')
   }
 }
 g.ball(133,750,1.2,65,I,'pearl');g.ball(65,711,.51,23,I,'pearl');
 g.ball(211,693,.71,27,A,'gold');g.ball(224,813,.53,22,A,'gold');
 g.gem(302,757,.85,56,white,f);
 for(let j=0;j<4;j++){
   const a=.8+j*PI/2;
   g.ball(302+cos(a)*55,757+sin(a)*55,1.06,8.2,A,'gold')
 }
};
// Flat-faceted crystal mosaic from convex Voronoi cells, clipped to the nail.
// Rows cut parallel chords across each cell with a narrow, nonzero endpoint.
C.prism=(g,p)=>{
 const {r,k,I,A,d,f}=settings(p);
 const n=round(9+.67*f+5*d),grid=min(10,Math.floor(sqrt(2300/n)));
 const edge=path(20,t=>{const y=11+t*852;return [250+width(y),y]});
 const boundary=edge.concat(edge.map(([x,y])=>[500-x,y]).reverse());
 const seeds=[];
 for(let i=0;i<n;i++){
   const a=i*2.399963229+.15*r(),h=sqrt((i+.51)/n);
   const y=443+sin(a)*h*412;
   const x=250+cos(a)*h*width(y)*.97;
   seeds.push([x,y])
 }
 for(let i=0;i<n;i++){
    let pts=boundary;
    const [x,y]=seeds[i];
    for(const [X,Y] of seeds){
      const dx=X-x,dy=Y-y;
      if(dx===0&&dy===0)continue;
      const offset=(dx*(X+x)+dy*(Y+y))*.5;
      const out=[];
      for(let j=0;j<pts.length;j++){
        const a=pts[j],b=pts[(j+1)%pts.length];
        const u=a[0]*dx+a[1]*dy-offset,v=b[0]*dx+b[1]*dy-offset;
        if(u<=0)out.push(a);
        if((u<0&&v>0)||(u>0&&v<0))out.push([a[0]+(b[0]-a[0])*u/(u-v),a[1]+(b[1]-a[1])*u/(u-v)])
      }
      pts=out
    }
    const h=.234+r()*.089,tilt=(r()-.5)*.138,tiltY=(r()-.5)*.132;
    const hue=blend(i%2?I:A,['#f7fff1','#c4fffc','#fae9b3','#f0d6ff'][i%4],.12+.48*r());
    const ys=pts.map(a=>a[1]),xs=pts.map(a=>a[0]);
    const y0=min(...ys),dh=max(...ys)-y0,dx=max(...xs)-min(...xs);
    function face(u,v){
      const Y=y0+dh*(.006+.988*v);
      let lo=1e6,hi=-1e6;
      for(let j=0;j<pts.length;j++){
        const [ax,ay]=pts[j],[bx,by]=pts[(j+1)%pts.length];
        if(Y<min(ay,by)||Y>max(ay,by)||by===ay)continue;
        const X=ax+(bx-ax)*(Y-ay)/(by-ay);
        lo=min(lo,X);hi=max(hi,X);
      }
      const X=lo+(hi-lo)*(.006+.988*u);
      const distance=max(abs(2*u-1),abs(2*v-1));
      const bevel=.073*max(0,(distance-.69)/.31);
      const z=h+tilt*(X-x)/dx+tiltY*(Y-y)/dh+(.035+.05*k)*(1-distance)-bevel;
      return [X,Y,max(.057,z)]
    }
    g.shell('crystal-'+i,grid,grid,face,.044,hue,i%5===3?'glassblue':'opal')
 }
};
C.lagoon=(g,p)=>{
 const {r,k,d,w,I,A,q}=settings(p);
 const salt=blend(white,I,.09),teal=blend(I,'#508c88',.36);
 const water=(x,y)=>.23+.035*cos(.046*y+.013*x)+.08*sin(x*.027+.013*y)*sin(y*.017-x*.007)+
   (.038+.053*k)*sin(x*.018+y*.022+.94*sin(x*.011));
 g.shell('lagoon',24,32,(u,v)=>{
   const y=3+874*v,x=3+494*u;
   return [x,y,max(.091,water(x,y))]
 },.09,teal,'glassblue');
 const arcs=[[55,283,120,210,183,254,239,96],[118,325,218,483,315,436,329,273],
 [317,275,378,175,344,426,450,363],[61,362,91,511,235,589,337,606],
 [166,237,216,195,191,100,300,101]];
 arcs.forEach(([ax,ay,bx,by,cx,cy,dx,dy],i)=>{
   const line=t=>[cubic(ax,bx,cx,dx,t),cubic(ay,by,cy,dy,t)];
   strip(g,'swell-'+i,line,t=>2+(.7+.25*cos(t*q))*(16+17*k)*sin(PI*t),
     t=>water(...line(t))+.038,t=>(.13+.19*k)*sin(PI*t),blend(I,white,.34),'gel',6,24,.087)
 });
 const crest=(x,offset)=>365+x*.375+32*sin(.019*x-.45)+19*sin(x*.0071-1.68)+offset*(.72+.28*cos(.037*x));
 const top=(x,y)=>max(.07,water(x,y))+.264+.053*sin(.04*x);
 for(let j=0;j<6;j++){
   const phase=tau*r(),off=(j-2.5)*18,th=(1.06+2.4*r())*w;
   g.tube(path(72,t=>{
     const x=32+437*t,y=crest(x,off)+12*sin(phase+.037*x)+6*cos(.077*x+phase);
     return [x,y,top(x,y)+.013*j]
   }),th,salt,'silk')
 }
 const holes=round(49+25*d);
 for(let j=0;j<holes;j++){
   const x=46+406*r(),y=crest(x,(r()-.5)*139);
   const phase=r()*tau,R=4+pow(r(),1.5)*24;
   g.tube(path(14,t=>{
      const a=t*tau,L=R*(1+.16*cos(3*a+phase)+.11*sin(5*a-phase));
      const X=x+cos(a)*L,Y=y+(.42*cos(a)+.72*sin(a))*L;
      return [X,Y,top(X,Y)+.054+.028*sin(a+phase)]
   }),(.8+1.7*r())*w,salt,'silk')
 }
 for(let j=0;j<round(33*d);j++){
   let x=41+r()*410,y=285+r()*503;
   if(!inside(x,y))continue;
   let rad=1.54+pow(r(),4)*12.2;
   g.ball(x,y,max(.1,water(x,y))+.023,rad,blend(I,white,.72),'glass')
 }
 [[268,653,12],[367,748,21],[334,728,8],[82,471,16]].forEach(([x,y,R])=>g.ball(x,y,water(x,y)+.034,R,white,'gel'));
 const count=round(42+25*d);
 for(let i=0;i<count;i++){
   const x=62+r()*328,y=607+sin((x-62)*.0079)*170+(r()-.5)*129;
   const extent=1.85+pow(r(),2.1)*16.7;
   if(!inside(x,y))continue;
   chip(g,'gold-leaf-'+i,x,y,extent*(.37+.4*r()),extent,-.89+.91*(r()-.5),max(.152,water(x,y)+.082),A,'gold',r,k,3,3)
 }
};
