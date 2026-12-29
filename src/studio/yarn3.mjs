import {geometry} from './registry.mjs'
// Explicit static yarn geometry. XY are nail coordinates, elevations are millimetres.
const Carve=geometry;
const {PI,sin,cos,hypot,min,max,round,floor,abs}=Math, TAU=2*PI;
const clamp=(x,a,b)=>min(b,max(a,x));
function blend(a,b,u){
  const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);
  return '#'+[16,8,0].map(k=>round(((A>>k)&255)*(1-u)+((B>>k)&255)*u).toString(16).padStart(2,'0')).join('');
}
function spool(g,p){
  const G=clamp(+p.gauge||1,.55,1.6),D=clamp(+p.detail||1,.5,1.5),T=clamp(round(+p.twist||4),2,8);
  const limit=round(2540*D**.7);
  let L=0,s=(p.seed|0)^0x95871;
  const r=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
  // Clip the thread ends at the texture domain. Nail outline clipping is done by the surface mapper.
  function thread(pts,w,col,mat='thread'){
    const store=a=>{if(a.length>=2 && L+a.length<=limit){g.tube(a,w*G,col,mat);L+=a.length}};
    let run=[];
    const push=v=>{
      const u=run[run.length-1];
      if(!u||abs(u[0]-v[0])+abs(u[1]-v[1])>.0001)run.push(v)
    };
    for(let j=1;j<pts.length;j++){
      const a=pts[j-1],b=pts[j],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      let lo=0,hi=1;
      if(dx){lo=max(lo,((dx>0?0:500)-a[0])/dx);hi=min(hi,((dx>0?500:0)-a[0])/dx)}
      else if(a[0]<0||a[0]>500)hi=-1;
      if(dy){lo=max(lo,((dy>0?0:880)-a[1])/dy);hi=min(hi,((dy>0?880:0)-a[1])/dy)}
      else if(a[1]<0||a[1]>880)hi=-1;
      if(hi>lo){
        push([clamp(a[0]+lo*dx,0,500),clamp(a[1]+lo*dy,0,880),a[2]+lo*dz]);
        push([clamp(a[0]+hi*dx,0,500),clamp(a[1]+hi*dy,0,880),a[2]+hi*dz]);
      }
      if(hi<1){store(run);run=[]}
    }
    store(run)
  }
  function path(n,fn,w,col,mat){
    const m=max(2,round(n));
    thread(Array.from({length:m+1},(_,i)=>fn(i/m)),w,col,mat)
  }
  return {r,G,D,T,path,thread,remaining:()=>limit-L}
}
Carve.knit=(g,p)=>{
  const {G,D,T,path,r,remaining}=spool(g,p),I=p.ink,A=p.accent;
  const b=blend(I,A,.28),c=blend(I,'#304462',.15),k=D**.68;
  // A pair of counter-posed ropes. Each of the three plies winds about
  // the centreline in its local normal plane rather than lying on the same surface.
  function cable(cx,extent,reach,pitch,outer){
    const phase=(r()-.5)*.44+.28,turn=r()*TAU,loops=outer?11:8;
    const size=extent*G, amp=reach*min(1.13,.88+.12*G);
    const h=PI*pitch;
    for(let side of [-1,1]){
      const n=outer?round(84*k):round(136*k);
      const count=outer?2:3,ring=(outer?.464:.54)*size;
      const radius=extent*(outer?.56:.48);
      for(let j=0;j<count;j++){
        path(n,t=>{
          const a=h*t+phase, y=t*884-2, u=TAU*(loops*t+j/count)+turn;
          const slope=-side*amp*h*sin(a)/884,norm=1/hypot(1,slope);
          const off=cos(u)*ring, height=(.85+1.90*max(0,side*sin(a)))*size;
          return [cx+side*amp*cos(a)+norm*off,y-slope*norm*off,(height+ring*sin(u))/43];
        },radius,[I,b,blend(I,A,.12)][j]);
      }
    }
  }
  cable(250,35,46,T+.32,false);
  // Knit columns are interlocked loops; back sections dip between the neighbouring loops.
  const rows=round(13+T*.72), count=max(11,round(18*k));
  for(let side of [-1,1]){
    const center=250+side*135,step=880/rows;
    const shift=r()*.23;
    for(let i=-1;i<rows;i++){
      path(count,t=>{
        const a=t*TAU,dy=step*(.47-.73*cos(a));
        return [center+side*(22*sin(a)+5*sin(2*a)),step*(i+shift)+dy,(.445+.22*cos(a)+.057*sin(2*a))*G]
      },10.7, i%4===0?b:I);
    }
  }
  for(const cx of [36,464])cable(cx,20,23,T+2.8,true);
  // A raised picot chain along each seam, independent from the larger cables.
  for(let side of [-1,1]){
    const m=round(88*k),x=250+side*91;
    if(remaining()<m+1)break;
    path(m,t=>[x+side*5*sin(TAU*rows*t),880*t,G*(.173+.067*cos(TAU*rows*t))],5.5,c);
  }
  for(let side of [-1,1]){
    const m=round(86*k),x=250+side*176;
    if(remaining()<m+1)break;
    path(m,t=>[x+side*4*cos(TAU*rows*t),880*t,G*(.18+.06*sin(TAU*rows*t))],6,c);
  }
};
Carve.tweed=(g,p)=>{
  const {G,D,T,r,thread,remaining}=spool(g,p),I=p.ink,A=p.accent;
  const nx=round(22*D**.34),ny=round(nx*1.76),dx=500/(nx-1),dy=880/(ny-1);
  const mauve=blend(A,'#c06a76',.61),pale=blend(mauve,A,.56),rose=blend(mauve,I,.22);
  // Preserve the stripe repeat independently of the amount of yarn in the weave.
  function dye(i,f){
    const u=((i+.32)*T/(nx-1)+f)%1;
    if(u<.15)return I;
    if(u<.29)return A;
    if(u<.47)return rose;
    if(u<.64)return mauve;
    if(u<.83)return pale;
    return r()>.73?I:A;
  }
  const warp=Array.from({length:nx},(_,i)=>dye(i,.72));
  const weft=Array.from({length:ny},(_,j)=>dye(j,.69));
  const density=dx*.366*G,wick=G*.027;
  const grid=Array.from({length:ny},(_,j)=>Array.from({length:nx},(_,i)=>[
    i*dx+(i&&i<nx-1?(r()-.5)*dx*.13:0),j*dy+(j&&j<ny-1?(r()-.5)*dy*.13:0),
    (r()-.5)*wick
  ]));
  // Sampling both axes on this one grid keeps every crossing paired.
  const strands=[];
  for(const horizontal of [true,false]){
    const colors=horizontal?weft:warp,len=horizontal?nx:ny;
    colors.forEach((col,j)=>{
      const path=Array.from({length:len},(_,i)=>{
        const [x,y,z]=horizontal?grid[j][i]:grid[i][j];
        const over=((i+j+(horizontal?1:0))&1);
        return [x,y,z+density*(1.04+over*2.05)/40];
      });
      thread(path,dx*(.32+r()*.069),col);
      strands.push({horizontal,path,col,j});
    })
  }
  // A second twisted binder rides along alternating strands. Metallic picks are individual threads.
  strands.sort((a,b)=>(a.j%4)-(b.j%4));
  for(const {horizontal,path,col,j} of strands){
    if(remaining()<path.length)continue;
    const metallic=horizontal&&j%9===4;
    const color=metallic?'#e9bc75':blend(col,r()>.52?A:I,.38);
    const phase=r()*TAU;
    const cord=path.map(([x,y,z],i)=>{
      const s=phase+i*2.42,h=cos(s)*density*(metallic?.28:.72);
      return [x+(horizontal?0:h),y+(horizontal?h:0),z+density*(.91+sin(s)*.12)/40]
    });
    if(metallic){
      const first=floor((nx-5)*r());
      thread(cord.slice(first,first+4),dx*.138,color,'gold');
    }else thread(cord,dx*.137,color);
  }
};
Carve.lace=(g,p)=>{
  const {G,D,T,path,thread,r,remaining}=spool(g,p),I=p.ink,A=p.accent,k=D**.63;
  const cream=blend(I,A,.4),shade=blend(I,'#b88f82',.18),m=10+T;
  // Follow a curved diagonal selvedge. The offset axis points toward the free net.
  function coord(t,d,h){
    return [52+413*t-16*sin(t*TAU)+d*.845,861-t*744-19*sin(TAU*t)+.546*d,G*h];
  }
  for(let s of [-1,1])path(128*k,t=>{
    const a=TAU*(T+10)*t;
    return coord(t,s*4.4*sin(a),.21+s*.119*cos(a))
  },4.55,s===1?I:cream);
  path(m*8*k,t=>coord(t,10+38*abs(sin(PI*m*t)),.116),3.35,I);
  path(m*8*k,t=>coord(t,15+47*abs(sin(PI*m*t)),.102),2.25,cream);
  for(let j=0;j<m;j++){
    const n=round(k*5);
    for(let l=0;l<n;l++){
      const a=(l+.5)/n,t=(j+a)/m;
      path(2,u=>coord(t+(.5-a)*.36*(1-u)/m,5+u*(5+38*sin(PI*a)),.1+.055*sin(u*PI)),1.7,cream)
    }
  }
  // Scalloped open embroidery leaves. Each little vein is stitched between its own rim and spine.
  const leaves=[[.075,-.16,117,24],[.132,-.72,130,25],[.214,-1.12,122,24],[.282,-.52,174,29],
    [.318,.06,119,19],[.384,-.16,186,38],[.448,.49,102,18],[.521,-.48,163,30],
    [.585,-.08,132,20],[.646,-.86,121,24],[.705,-.36,125,22],[.777,-.78,121,20],[.853,-.67,86,18]];
  function leaf(t,angle,length,width){
    const [x,y]=coord(t,-2,0),a=angle+(r()-.5)*.12,w=width*(.96+r()*.08),l=length*(.94+r()*.12);
    function P(v,u,z){
      const off=(w*u-8)*sin(PI*v),d=v*l;
      return [x+sin(a)*d+cos(a)*off,y-cos(a)*d+sin(a)*off,(z+.073*sin(PI*v))*G]
    }
    for(let s of [-1,1])path(10*k,v=>P(v,s,.156),2.7,I);
    path(6*k,v=>P(v,0,.173),2.29,cream);
    const n=round(6*k);
    for(let j=1;j<=n;j++)for(let s of [-1,1]){
      const h=j/(n+1);
      path(2,u=>P(h+u*.115,s*u,.15+.037*sin(u*PI)),1.49,I)
    }
  }
  for(const a of leaves)leaf(...a);
  // A second connecting tendril follows the stems, with small paired buds.
  path(60*k,t=>coord(t,-35-12*sin(t*TAU*1.6),.13),2.16,cream);
  for(const [t,angle,l,w] of [[.21,-.23,101,20],[.346,-1.18,109,22],[.46,.14,137,24],[.725,.42,107,19]]){
    leaf(t,angle,l,w)
  }
  // The fine criss-cross net is woven from two families, alternating z at each meeting node.
  const rows=round(33*D**.32),cols=ceilPositive(16*D**.36);
  function ceilPositive(x){return max(1,Math.ceil(x))}
  for(const sign of [-1,1]){
    for(let a=-cols;a<=rows+cols;a+=1){
      if(a%2!==0)continue;
      const pts=[];
      for(let j=0;j<=cols;j++){
        const i=a+sign*j;
        if(i<0||i>rows)continue;
        pts.push(coord(i/rows,9+24*j,.045+sign*(j%2?1:-1)*.027));
      }
      if(pts.length>=2)thread(pts,1.18,shade);
    }
  }
  for(const [x,y,radius] of [[111,598,37],[310,450,42],[314,711,24],[359,680,20],[384,634,17],[260,468,9],[99,552,10]]){
    g.ball(x,y,radius*.021+.072*G,radius,A,'pearl')
  }
  for(let i=0;i<m&&remaining()>12;i++){
    const t=(i+.5)/m;
    path(7,u=>coord(t+.009*sin(u*TAU),64+6*cos(u*TAU),.103),1.57,I)
  }
};
