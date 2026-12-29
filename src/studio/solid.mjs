import {valid, defaults} from './recipes.mjs'
import './flower3.mjs'
import './jewels3.mjs'
import './yarn3.mjs'
import {geometry} from './registry.mjs'
// Millimetres until upload. Individual indexed solids, batched after construction.
const {cos,sin,PI,abs,min,max,hypot}=Math,tau=2*PI
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=a=>mul(a,1/max(.00000001,hypot(...a))),sat=x=>max(0,min(1,x))
const colorCache=new Map()
function rgb(hex){
 if(colorCache.has(hex))return colorCache.get(hex)
 if(!/^#[a-f0-9]{6}$/i.test(hex))hex='#e7d8cf'
 const c=[1,3,5].map(j=>{const v=parseInt(hex.slice(j,j+2),16)/255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4})
 if(colorCache.size>256)colorCache.clear()
 colorCache.set(hex,c);return c
}
const materials={
 gold:[.88,.23,1,.35],silver:[.94,.19,1,.33],pearl:[.09,.22,1,.85],gel:[.07,.21,.90,1],
 thread:[.015,.78,1,0],silk:[.025,.35,.97,.33],pigment:[.08,.32,1,.35],
 glass:[.11,.14,.73,1],glassblue:[.14,.17,.47,1],opal:[.18,.18,.84,1],jewel:[.35,.135,.97,1]
}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function sculpt(design,pts,uv,spec){
 const stats={parts:0,triangles:0,groups:0,skipped:0,by:{},pieces:[]},bags=new Map()
 if(!valid(design.atelier))return {stats,bags}
 const xs=uv.slice(0,49).map(v=>v[0])
 // Interpolate the two actual nail triangles at each station.
 function surface(u,v){
   let x=min(47,max(0,Math.floor(24+48/PI*Math.asin(2*sat(u)-1))))
   const s=sat((u-xs[x])/max(1e-8,xs[x+1]-xs[x])),r=54*(1-sat(v))
   let y=min(53,Math.floor(r)),j=y*49+x
   if(spec.tipSize){
     const off=k=>uv[k][1]*(1-s)+uv[k+1][1]*s
     while(y>0&&off(j)<v){y--;j-=49}
     while(y<53&&off(j+49)>v){y++;j+=49}
   }
   const t=spec.tipSize?sat((uv[j][1]-v)/max(1e-7,uv[j][1]-uv[j+49][1])):sat(r-y)
   const p=pts[j],q=pts[j+50],c=s>t?pts[j+1]:pts[j+49]
   const a=1-max(s,t),b=min(s,t),d=abs(s-t)
   return [p[0]*a+q[0]*b+c[0]*d,p[1]*a+q[1]*b+c[1]*d,p[2]*a+q[2]*b+c[2]*d]
 }
 for(let layer=0;layer<design.atelier.length;layer++){
   const p={...defaults,...design.atelier[layer]}
   if(!p.opacity||!geometry[p.id])continue
   const rad=p.angle*PI/180,cs=cos(rad),sn=sin(rad),S=p.scale/100
   const mm=spec.W*S/500,rel=.4+p.height*.012,stepZ=(p.lift||0)/100
   const xy=(x,y)=>{let a=(x-250)*(p.flip?-1:1),b=y-440
     let u=.5+p.x/100+(a*cs-b*sn)*S/500,v=.5+p.y/100+(b*cs+a*sn)*S/880
     return [design.patternFlip?1-u:u,v]}
   const visible=([u,v])=>u>=0&&u<=1&&v>=0&&v<=1
   const place=([u,v],z=0)=>{
     const r=surface(u,v)
     r[2]+=stepZ+z*rel*S
     return r
   }

   function part(name,material,color,points,indices,flat=false,tones){
    if(!points.length||!indices.length)return
    if(points.some(a=>!a.every(Number.isFinite)))throw Error('Invalid shape '+p.id+' '+name)
    let volume=0
    for(let i=0;i<indices.length;i+=3){
     const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]]
     volume+=dot(a,cross(b,c))
    }
    if(abs(volume)<1e-12){stats.skipped++;return}
    if(volume<0)for(let i=0;i<indices.length;i+=3){let q=indices[i];indices[i]=indices[i+1];indices[i+1]=q}
    const k=[layer,material,flat].join('/'),col=rgb(color)
    let bag=bags.get(k)
    if(!bag){bag={pos:[],colors:[],idx:[],flat,material,opacity:p.opacity,shine:p.shine};bags.set(k,bag)}
    const offset=bag.pos.length/3,start=bag.idx.length
    for(let i=0;i<points.length;i++){bag.pos.push(...points[i]);bag.colors.push(...(tones?.[i]||col))}
    for(const j of indices)bag.idx.push(j+offset)
    stats.parts++;stats.triangles+=indices.length/3;stats.by[name]=(stats.by[name]||0)+1
    stats.pieces.push([name,k,start,indices.length,abs(volume)/6,offset,points.length])
   }
   function shell(name,n,m,fn,thick,color,mat,gradient){
    let points=[],idx=[],tones=[],walls=[],inside=0
    const N=(n+1)*(m+1),R=n+1,quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d)
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     let [x,y,z]=fn(i/n,j/m),coord=xy(x,y)
     if(visible(coord))inside++
     const margin=t=>t<.001?.001/(2-t/.001):t>.999?1-.001/(2-(1-t)/.001):t
     points.push(place(coord.map(margin),z))
     const leaf=/^(petal|camellia|bud|dry-petal)/.test(name)
     const join=leaf?(name==='petal'?j===0:name==='dry-petal'?i===0:j===m):true
     // Keep an underside under lifted petal rims. Anchor the root and fill inlaid volumes down to the surface.
     walls.push(max(.008,(join?max(thick,z+.006):thick)*rel*S))
     if(gradient)tones.push(gradient(i/n,j/m))
     const a=j*R+i
     if(i&&j){quad(a-R-1,a-R,a,a-1);quad(a+N-R-1,a+N-1,a+N,a+N-R)}
    }
    if(!inside)return
    for(let a=0;a<N;a++)points.push(add(points[a],[0,0,-walls[a]]))
    for(let i=0;i<n;i++){let a=R*m+i;quad(i,i+N,i+N+1,i+1);quad(a,a+1,a+N+1,a+N)}
    for(let j=0;j<m;j++){let a=R*j,b=a+n;quad(a,a+R,a+R+N,a+N);quad(b,b+N,b+R+N,b+R)}
    part(name,name==='cut-stone'?'jewel':mat,color,points,idx,name==='cut-stone',gradient?tones.concat(tones):undefined)
   }
   function round(x,y,z,r,color,mat,facets){
     const coord=xy(x,y)
     if(!visible(coord))return
     const centre=place(coord,0),size=r*mm
     const gem=!!facets,N=gem?facets:r>=25?22:r>=12?14:r>=5?10:7
     const rows=gem?[[.52,.75],[1,.15],[1,.01],[.55,-.31]]:Array.from({length:Math.ceil(N/2)-1},(_,i)=>{const t=(i+1)*PI/Math.ceil(N/2);return [sin(t),cos(t)]})
     const pts=[],ids=[],h=mat==='glass'&&!gem?.72:1
     const height=max(z*rel*S,size*(gem?.49:h*.86))
     if((mat==='pearl'||gem)&&height>size*(gem?.51:h*.99)){
       const radius=r*.42
       shell('seat',6,6,(u,v)=>[x+(u*2-1)*radius,y+(v*2-1)*radius,height/(rel*S)*.78],.035,color,gem?'silver':'silk')
     }
     centre[2]+=height
     pts.push(add(centre,[0,0,(gem?.75:h)*size]))
     for(let j=0;j<rows.length;j++)for(let i=0;i<N;i++){
       const t=tau*(i+(gem&&(!j||j===3)?.5:0))/N+rad,[a,b]=rows[j]
       pts.push(add(centre,[size*a*cos(t),size*a*sin(t),size*h*b]))
     }
     let end=pts.push(add(centre,[0,0,-size*(gem?.53:h)]))-1
     for(let i=0;i<N;i++){
       let a=i+1,b=(i+1)%N+1;ids.push(0,a,b)
       for(let j=1;j<rows.length;j++){ids.push(a,a+N,b,b,a+N,b+N);a+=N;b+=N}
       ids.push(end,b,a)
     }
     part(gem?'cut':mat==='pearl'?'pearl':'bead',mat,color,pts,ids,gem)
   }
   function tube(path,r,col,mat){
    let segment=[]
    const flush=()=>{if(segment.length>=2)sweep(segment,r*mm,col,mat);segment=[]}
    for(const [x,y,z] of path){
      const coord=xy(x,y)
      if(!visible(coord)){flush();continue}
      const base=r*spec.W/500
      const pt=place(coord,max(mat==='thread'?z:max(0,z),base*.81/rel))
      if(!segment.length||hypot(...sub(pt,segment.at(-1)))>.0002)segment.push(pt)
    }
    flush()
   }
   // Parallel transport adapted from harness references/visual/craft/surface.mjs.
   // Weld ring and cap indices. Reduce the radius locally at acute bends.
   function sweep(path,r,color,mat){
    const points=[],ids=[],N=mat==='thread'?6:r>.13?12:8
    const steps=path.slice(1).map((x,i)=>sub(x,path[i])),edges=steps.map(unit)
    let axis,t0
    for(let i=0;i<path.length;i++){
      const a=edges[i-1]||edges[0],b=edges[i]||a,c=dot(a,b)
      if(c<-.99998){
        sweep(path.slice(0,i+1),r,color,mat);sweep(path.slice(i),r,color,mat);return
      }
      const t=unit(add(a,b))
      if(!i||dot(t0,t)<-.99999)axis=unit(cross(t,abs(t[2])<.88?[0,0,1]:[0,1,0]))
      else axis=unit(sub(axis,mul(add(t0,t),dot(axis,t)/(1+dot(t0,t)))))
      const across=cross(t,axis);t0=t
      const width=i>0&&i<steps.length?min(r,.465*min(hypot(...steps[i-1]),hypot(...steps[i]))*Math.sqrt(max(0,1+c)/max(.0000001,1-c))):r
      for(let j=0;j<N;j++){
        let u=tau*j/N
        points.push(add(path[i],mul(add(mul(axis,cos(u)),mul(across,sin(u))),max(.001,width))))
        const l=N*i+j,m=N*i+(j+1)%N
        if(i)ids.push(l-N,m-N,l,m-N,m,l)
      }
    }
    let q=points.length-N
    for(let i=1;i<N-1;i++)ids.push(0,i+1,i,q,q+i,q+i+1)
    part(mat==='thread'?'yarn':'wire',mat,color,points,ids)
   }
   const g={shell,tube,ball:round,gem:(x,y,z,r,col,n)=>round(x,y,z,r,col,'jewel',Math.round(n||p.facets))}
   geometry[p.id](g,p)
 }
 stats.groups=bags.size
 return {stats,bags}
}
function mount(parent,design,points,uv,spec,{Geometry,Attr,Mesh,Physical}){
 const {stats,bags}=sculpt(design,points,uv,spec)
 parent.userData.carved=stats
 for(const [k,b] of bags){
    const geo=new Geometry()
    geo.setAttribute('position',new Attr(b.pos,3));geo.scale(.001,.001,.001)
    geo.setAttribute('color',new Attr(b.colors,3));geo.setIndex(b.idx);geo.computeVertexNormals();geo.computeBoundingSphere()
    const [metalness,roughness,op,coat]=materials[b.material]||materials.pigment
    const opacity=b.opacity*op/100,shine=b.shine/100
    const mat=new Physical({vertexColors:true,metalness,roughness:min(1,roughness+.26*(.68-shine)),clearcoat:coat*shine,clearcoatRoughness:.16,envMapIntensity:metalness>.7?1.55:1,opacity,transparent:opacity<1,flatShading:b.flat})
    mat.color.setScalar(b.material==='opal'?.60:metalness>.7?.94:b.material==='thread'?.46:b.material==='pigment'?.54:.42)
    if(['pearl','opal'].includes(b.material)){mat.iridescence=b.material==='pearl'?.21:.61;mat.iridescenceIOR=1.4;mat.iridescenceThicknessRange=[200,420]}
    const mesh=new Mesh(geo,mat);mesh.userData.solidKey=k;mesh.renderOrder=opacity<1?4:2
    parent.add(mesh)
 }
}
const C=geometry
C.mist=(g,p)=>g.shell('ombre',38,48,(u,v)=>[u*500,v*880,.065],.069,p.ink,'gel',(u,v)=>mix(rgb(p.ink),rgb(p.accent),sat(v*1.46)))
C.magnetic=(g,p)=>{
 let n=p.seed+1,r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<320*p.detail;i++){
  const x=r()*494+3,y=i%3?448-(x-250)*.95+(r()-.5)*r()*115:r()*874+3
  const d=.42+1.8*r()**3
  g.shell('mica',1,1,(a,b)=>[x+(a-.5)*d*2,y+(b-.5)*d,.024+.012*a],.036,i%3?p.ink:p.accent,'silver')
 }
}
C.singlePearl=(g,p)=>g.ball(250,440,0,49,p.ink,'pearl')
C.singleStone=(g,p)=>g.gem(250,440,0,63,p.ink,p.facets)
C.singlePetal=(g,p)=>g.shell('petal',12,18,(u,v)=>{
 const x=u*2-1,w=12+95*sin(PI*v)**.56*(.67+v*.7)
 return [250+x*w,573-276*v+13*x*x,.12+v*(.25+p.curl*.010)+x*x*.43*sin(PI*v)+.04*sin(u*21)*v]
},.113,p.ink,'silk')
for(const name of ['freeGold','freeThread','freeSilver'])C[name]=(g,p)=>{
 const r=p.gauge*(name==='freeThread'?3.8:6.2)
 const coords=p.path||Array.from({length:50},(_,i)=>[250+110*sin(i/10),151+i*12])
 g.tube(coords.map(([x,y])=>[x,y,r*.022]),r,p.ink,name==='freeThread'?'thread':name==='freeGold'?'gold':'silver')
}
export {mount,sculpt}
