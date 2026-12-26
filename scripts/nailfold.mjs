// Seat the natural nails in the skin. Run from the project root:
//   node scripts/nailfold.mjs [folder with the models before this step]
// The nail plates used to lie on top of the fingers: no skin covered their
// edges, and the fingertip fell 2-3 mm away from the last third of the plate,
// so a bare nail looked like a loose tip. Here the skin closes over the root
// and both sides, and the fingertip meets the plate up to the free edge.
// The plates, their fitting data and the bones do not move.
// A model that already has the fold is left as it is.
import {readFileSync,writeFileSync} from 'node:fs'
import {bare,surface} from '../src/forms.mjs'
const from=process.argv[2]||'dist',sm=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t)),mix=(a,b,t)=>a+(b-a)*t
const COVER=.3,REACH=3.2

for(const side of ['L','R']){
 const bytes=readFileSync(from+'/Salon_'+side+'.glb'),n=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+n)),bin=bytes.subarray(28+n)
 if(json.asset.extras?.nailfold){console.log(side,'already seated');continue}
 const spec=JSON.parse(readFileSync(from+'/'+side+'.json')),kinds={5121:['UInt8',1],5123:['UInt16LE',2],5125:['UInt32LE',4],5126:['FloatLE',4]},wide={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
 const read=k=>{
  const a=json.accessors[k],v=json.bufferViews[a.bufferView],size=wide[a.type],[kind,b]=kinds[a.componentType],start=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*b
  return Array.from({length:a.count},(_,i)=>Array.from({length:size},(_,c)=>bin['read'+kind](start+i*stride+c*b)))
 }
 const prim=json.meshes[json.nodes.find(x=>x.name===side+'_Skin').mesh].primitives[0],at=prim.attributes
 const skin=Object.fromEntries(Object.entries(at).map(([k,v])=>[k,read(v)])),flat=read(prim.indices).flat()
 let faces=Array.from({length:flat.length/3},(_,i)=>flat.slice(i*3,i*3+3))
 const joints=json.skins[0].joints.map(k=>json.nodes[k].name)
 const {POSITION:P,NORMAL:N,TEXCOORD_0:UV,COLOR_0:C,JOINTS_0:J,WEIGHTS_0:Q}=skin
 const midpoint=(a,b)=>{
  const mean=(x,y)=>x.map((v,c)=>(v+y[c])/2),w=new Map()
  for(const i of [a,b])J[i].forEach((j,c)=>w.set(j,(w.get(j)||0)+Q[i][c]/2))
  const top=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),sum=top.reduce((s,x)=>s+x[1],0)
  while(top.length<4)top.push([0,0])
  P.push(mean(P[a],P[b]));UV.push(mean(UV[a],UV[b]));C.push(mean(C[a],C[b]));J.push(top.map(x=>x[0]));Q.push(top.map(x=>x[1]/sum))
  const m=mean(N[a],N[b]),l=Math.hypot(...m);N.push(m.map(v=>v/l))
  return P.length-1
 }
 const moved=new Map()
 for(const p of spec){
  // Work around the axis of the nail: a = distance along the curve, y = towards the tip, h = height over the bed.
  const {o,b,R,L,W}=p,local=v=>{const d=v.map((x,c)=>x*1000-o[c]);return [0,1,2].map(c=>b[0][c]*d[0]+b[1][c]*d[1]+b[2][c]*d[2])}
  const bed=y=>surface(p,2,.6,0,Math.max(0,Math.min(1,y/(L+.6))),false)[2]
  const polar=([x,y,z])=>[R*Math.atan2(x,z+R),y,Math.hypot(x,z+R)-R-bed(y)]
  const world=([a,y,h])=>{const r=h+R+bed(y),v=[r*Math.sin(a/R),y,r*Math.cos(a/R)-R];return [0,1,2].map(c=>(b[c][0]*v[0]+b[c][1]*v[1]+b[c][2]*v[2]+o[c])/1000)}
  const rim=[],edge=(x,t)=>{const [X,y]=surface(p,2,.6,x,t,false);rim.push([R*Math.asin(X/R),y])}
  for(let i=0;i<48;i++)edge(Math.sin((i/48-.5)*Math.PI),0)
  for(let i=0;i<48;i++)edge(1,i/48)
  for(let i=48;i>0;i--)edge(Math.sin((i/48-.5)*Math.PI),1)
  for(let i=48;i>0;i--)edge(-1,i/48)
  // Distance from the outline of the plate, negative inside, and the way out.
  const outside=(a,y)=>{
   let d=1/0,near,inside=false
   for(let i=0;i<rim.length;i++){
    const [x0,y0]=rim[i],[x1,y1]=rim[(i+1)%rim.length],ex=x1-x0,ey=y1-y0,t=Math.max(0,Math.min(1,((a-x0)*ex+(y-y0)*ey)/(ex*ex+ey*ey||1))),q=[x0+t*ex,y0+t*ey],e=Math.hypot(a-q[0],y-q[1])
    if(e<d){d=e;near=q}
    if((y0>y)!==(y1>y)&&a<(x1-x0)*(y-y0)/(y1-y0)+x0)inside=!inside
   }
   const s=inside?-d:d
   return [s,d>1e-6?[(a-near[0])/s,(y-near[1])/s]:[0,0]]
  }
  const finger=joints.map((name,k)=>name.includes('_'+p.name+'_')?k:-1).filter(k=>k>=0),mine=i=>J[i].reduce((s,j,c)=>s+(finger.includes(j)?Q[i][c]:0),0)>.5
  const close=i=>{const l=local(P[i]);return l[2]>-R*1.6&&l[1]>-REACH-1&&l[1]<L+4&&Math.abs(l[0])<W&&mine(i)}
  // Finer skin next to the nail, so that the fold can bend.
  for(let pass=0;pass<4;pass++){
   const memo=new Map(),limit=i=>{if(!memo.has(i)){let v=1/0;if(close(i)){const [a,y,h]=polar(local(P[i])),s=outside(a,y)[0];if(h>-6)v=s<-.7||s>2?1/0:s<-.1?.18:s<.9?.3:.55}memo.set(i,v)}return memo.get(i)}
   const long=(i,j)=>Math.hypot(...P[i].map((v,c)=>v-P[j][c]))*1000>Math.min(limit(i),limit(j)),cut=new Map(),next=[]
   const split=(i,j)=>{const k=i<j?i+'_'+j:j+'_'+i;if(!cut.has(k))cut.set(k,long(i,j)?midpoint(i,j):-1);return cut.get(k)}
   for(const [i,j,k] of faces){
    const m=[split(i,j),split(j,k),split(k,i)],v=[i,j,k],c=m.filter(x=>x>=0).length
    if(!c)next.push(v)
    else if(c===3)next.push([i,m[0],m[2]],[m[0],j,m[1]],[m[2],m[1],k],m)
    else{
     let r=c===1?m.findIndex(x=>x>=0):m.findIndex(x=>x<0)
     const [x,y,z]=[v[r],v[(r+1)%3],v[(r+2)%3]],e=m[r],f=m[(r+1)%3],g=m[(r+2)%3]
     if(c===1)next.push([x,e,z],[e,y,z]);else next.push([x,y,f],[x,f,g],[g,f,z])
    }
   }
   const before=faces.length;faces=next;if(next.length===before)break
  }
  // The skin as it was: its top height and texture position over the outline plane.
  const pick=[],list=faces.filter(f=>f.every(close)).map(f=>({v:f,q:f.map(i=>polar(local(P[i])))})),cell=new Map()
  for(const t of list){
   if(t.q.some(q=>q[2]<-9))continue
   const as=t.q.map(q=>q[0]),ys=t.q.map(q=>q[1]);if(Math.max(...as)-Math.min(...as)>4)continue
   for(let i=Math.floor(Math.min(...as)*2);i<=Math.floor(Math.max(...as)*2);i++)for(let j=Math.floor(Math.min(...ys)*2);j<=Math.floor(Math.max(...ys)*2);j++){const k=i+'_'+j;if(!cell.has(k))cell.set(k,[]);cell.get(k).push(t)}
  }
  const was=(a,y)=>{
   let best=null
   for(const t of cell.get(Math.floor(a*2)+'_'+Math.floor(y*2))||[]){
    const [A,B,D]=t.q,d=(B[1]-D[1])*(A[0]-D[0])+(D[0]-B[0])*(A[1]-D[1]);if(Math.abs(d)<1e-9)continue
    const u=((B[1]-D[1])*(a-D[0])+(D[0]-B[0])*(y-D[1]))/d,v=((D[1]-A[1])*(a-D[0])+(A[0]-D[0])*(y-D[1]))/d,w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue
    const h=u*A[2]+v*B[2]+w*D[2];if(!best||h>best.h)best={h,uv:[0,1].map(c=>u*UV[t.v[0]][c]+v*UV[t.v[1]][c]+w*UV[t.v[2]][c])}
   }
   return best
  }
  for(let i=0;i<P.length;i++){
   if(!close(i))continue
   const [a,y,h]=polar(local(P[i])),[s,out]=outside(a,y);if(s>REACH||h<-9)continue
   const top=Math.max(h,was(a,y)?.h??h)
   // The fold runs around the root and the sides and ends before the free edge.
   const fold=1-sm((y-.60*L)/(.40*L-1.1)),lip=sm((s+COVER+.17)/.2)*mix(.44,.58,sm((s+COVER)/.7))
   const aim=-.12+(lip+.12)*fold*(s>-COVER-.17?1:0)
   const hold=(1-sm((s-.45)/(REACH-.45)))*(1-sm((y-L+1.5)/2.6)),raise=hold*(aim-top)*(1-sm((top-h)/6.5))
   pick.push([i,[a,y,h+raise],s,out,fold,hold,raise])
  }
  const looks=pick.map(([i,q,s,out,fold])=>{
   // The photograph shows part of a nail beside the plate: use the skin further out.
   if(s>2.6||s<-1.2||fold<.02)return null
   const go=(mix(1.35,2.6,Math.max(0,(s+.5)/3.1))-s)*fold,hit=was(q[0]+out[0]*go,q[1]+out[1]*go)
   return hit&&Math.hypot(hit.uv[0]-UV[i][0],hit.uv[1]-UV[i][1])<.05?hit.uv:null
  })
  pick.forEach(([i,q,s,,fold,hold,raise],k)=>{
   P[i]=world(q);if(looks[k])UV[i]=looks[k]
   const shade=fold*Math.exp(-(((s+COVER)/.3)**2));C[i]=C[i].map((v,c)=>c<3?v*(1-shade*[.13,.30,.27][c]):v)
   // Keep the fold on the plate when the finger bends.
   const last=joints.indexOf(side+'_'+p.name+'_Distal'),grip=1-sm((s-.2)/2.2)
   if(grip>0){const w=new Map(J[i].map((j,c)=>[j,Q[i][c]*(1-grip)]).filter(x=>x[1]>0));w.set(last,(w.get(last)||0)+grip);const t=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),sum=t.reduce((v,x)=>v+x[1],0);while(t.length<4)t.push([0,0]);J[i]=t.map(x=>x[0]);Q[i]=t.map(x=>x[1]/sum)}
   moved.set(i,Math.max(moved.get(i)||0,hold))
   if(Math.abs(raise)>.04)moved.set(i,1)
  })
  // Even out the skin beyond the fold. The lip itself keeps its edge.
  const key=i=>P[i].map(v=>Math.round(v*1e6)).join(),group=new Map(),near=new Map(),ease=new Map()
  pick.forEach(([i,,s,,fold,hold])=>{const k=key(i);if(!group.has(k))group.set(k,[]);group.get(k).push(i);ease.set(k,Math.max(sm((s-.25)/.7),sm((s+.1)/.5)*(1-sm(fold*2.5)))*sm(hold*8))})
  for(const f of faces)f.forEach((i,c)=>{const k=key(i);if(!ease.get(k))return;if(!near.has(k))near.set(k,new Set());near.get(k).add(f[(c+1)%3]).add(f[(c+2)%3])})
  for(let pass=0;pass<36;pass++){
   const next=[];for(const [k,set] of near){const all=[...new Map([...set].map(i=>[P[i].join(),P[i]])).values()],w=ease.get(k)*.55,p0=P[group.get(k)[0]];next.push([k,p0.map((v,c)=>mix(v,all.reduce((t,q)=>t+q[c],0)/all.length,w))])}
   for(const [k,q] of next)for(const i of group.get(k))P[i]=q
  }
  console.log(side,p.name,pick.length,'points, largest change',Math.max(...pick.map(x=>Math.abs(x[6]))).toFixed(2),'mm')
 }
 // Smooth normals across the texture seams.
 const key=i=>P[i].map(v=>Math.round(v*1e6)).join(),sum=new Map()
 for(const f of faces){
  if(!f.some(i=>moved.has(i)))continue
  const [x,y,z]=f.map(i=>P[i]),u=y.map((v,c)=>v-x[c]),v=z.map((w,c)=>w-x[c]),m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  for(const i of f){const k=key(i),s=sum.get(k)||[0,0,0];m.forEach((q,c)=>s[c]+=q);sum.set(k,s)}
 }
 for(const [i,w] of moved){const s=sum.get(key(i));if(!s)continue;const l=Math.hypot(...s)||1,k=sm(w*3),m=N[i].map((v,c)=>mix(v,s[c]/l,k)),q=Math.hypot(...m);N[i]=m.map(v=>v/q)}
 // The plates keep their shape. Their colour follows src/forms.mjs.
 for(const p of spec){
  const g=json.meshes[json.nodes.find(x=>x.name===side+'_Nail_'+p.name).mesh].primitives[0].attributes,spot=read(g.POSITION),uv=read(g.TEXCOORD_0),a=json.accessors[g.COLOR_0],v=json.bufferViews[a.bufferView]
  if(a.componentType!==5126||v.byteStride)throw Error('Unexpected nail colours')
  spot.forEach((q,i)=>bare(p,uv[i][0]*2-1,1-uv[i][1],q[1]*1000).forEach((x,c)=>bin.writeFloatLE(x,(v.byteOffset||0)+(a.byteOffset||0)+i*12+c*4)))
 }
 // Write the skin anew. Everything else keeps its bytes.
 const chunks=[];let size=0
 const add=(buf,target)=>{const offset=size;chunks.push(buf);size+=buf.length;const pad=(4-size%4)%4;if(pad){chunks.push(Buffer.alloc(pad));size+=pad}json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:buf.length,target});return json.bufferViews.length-1}
 const skinViews=new Set([...Object.values(at),prim.indices].map(k=>json.accessors[k].bufferView)),used=new Set(json.accessors.map((a,k)=>[...Object.values(at),prim.indices].includes(k)?-1:a.bufferView))
 const old=json.bufferViews;json.bufferViews=[];const map=new Map()
 old.forEach((v,k)=>{if(skinViews.has(k)&&!used.has(k)&&!json.images.some(i=>i.bufferView===k))return;const {byteOffset=0,byteLength,...rest}=v,id=add(Buffer.from(bin.subarray(byteOffset,byteOffset+byteLength)),v.target);json.bufferViews[id]={...rest,buffer:0,byteOffset:json.bufferViews[id].byteOffset,byteLength};map.set(k,id)})
 for(const a of json.accessors)a.bufferView=map.get(a.bufferView)??a.bufferView
 for(const i of json.images)i.bufferView=map.get(i.bufferView)
 // Bytes are enough for weights and shading, and keep the download small.
 const byte=x=>Math.max(0,Math.min(255,Math.round(x*255))),share=w=>{const v=w.map(byte);v[0]+=255-v.reduce((a,b)=>a+b,0);return v}
 for(const [name,k] of Object.entries(at)){
  const a=json.accessors[k],data=name==='WEIGHTS_0'?Q.map(share):name==='COLOR_0'?C.map(v=>[...v.slice(0,3).map(byte),255]):skin[name],w=data[0].length,small=w===4
  if(name==='COLOR_0')a.type='VEC4'
  if(small){a.componentType=5121;if(name!=='JOINTS_0')a.normalized=true}
  const buf=Buffer.alloc(data.length*w*(small?1:4));data.forEach((v,i)=>v.forEach((x,c)=>small?buf.writeUInt8(x,i*w+c):buf.writeFloatLE(x,(i*w+c)*4)))
  a.bufferView=add(buf,34962);a.byteOffset=0;a.count=data.length
  if(a.min){a.min=a.min.map((_,c)=>data.reduce((m,v)=>Math.min(m,Math.fround(v[c])),1/0));a.max=a.max.map((_,c)=>data.reduce((m,v)=>Math.max(m,Math.fround(v[c])),-1/0))}
 }
 {const a=json.accessors[prim.indices],buf=Buffer.alloc(faces.length*12);faces.flat().forEach((v,i)=>buf.writeUInt32LE(v,i*4));a.componentType=5125;a.bufferView=add(buf,34963);a.byteOffset=0;a.count=faces.length*3;delete a.min;delete a.max}
 json.asset.extras={...json.asset.extras,nailfold:1};json.buffers[0].byteLength=size
 let head=JSON.stringify(json);head=head.padEnd(head.length+(4-Buffer.byteLength(head)%4)%4)
 const h=Buffer.from(head),front=Buffer.alloc(20),mid=Buffer.alloc(8);bytes.copy(front,0,0,20);front.writeUInt32LE(28+h.length+size,8);front.writeUInt32LE(h.length,12);mid.writeUInt32LE(size,0);mid.write('BIN\0',4,'latin1')
 writeFileSync('dist/Salon_'+side+'.glb',Buffer.concat([front,h,mid,...chunks]))
 console.log(side,P.length,'points',faces.length,'faces',((28+h.length+size)/1e6).toFixed(2),'MB')
}
