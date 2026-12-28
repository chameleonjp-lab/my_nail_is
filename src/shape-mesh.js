import {Vector3,BufferGeometry,Float32BufferAttribute,Matrix4} from 'three'
// Revolve a closed meniscus. The tangent at the rim flattens into a contact
// patch, so side views have a footprint rather than a floating sphere.
export function lens(a){
 const radial=32,levels=14,vertices=[],faces=[],k=(a.point??38)*.0048
 const height=.14+.0033*(a.bulge??63)
 for(let j=0;j<=levels;j++){
  const phase=j/levels*Math.PI/2,r=.5*Math.cos(phase)
  for(let i=0;i<radial;i++){
   const angle=i*Math.PI*2/radial,x=r*Math.cos(angle),y=r*Math.sin(angle)
   vertices.push(x*(1-k*y*2),y,height*Math.sin(phase))
   const m=i+radial*j,n=(i+1)%radial+radial*j
   if(j)faces.push(m-radial,n-radial,m,n-radial,n,m)
  }
 }
 for(let i=1;i<radial-1;i++)faces.push(0,i+1,i)
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.setIndex(faces);g.computeVertexNormals()
 return g
}
// Bake anisotropic resizing into each child's geometry. Child-local transforms
// are visited by the mounting and selection routines as well as the renderer.
export function shapeMesh(item,part){
 const a=part.form3d
 if(!a)return item
 const sx=(a.width??100)*.01*(a.mirror?-1:1),sy=(a.length??100)*.01,sz=(a.depth??100)*.01
 const m=new Matrix4().makeScale(sx,sy,sz)
 for(const child of item.children){
  const material=child.material
  if(!material.userData.lens&&a.opacity!=null&&a.opacity<100){
   material.opacity*=a.opacity/100;material.transparent=true;material.depthWrite=false
   child.renderOrder=Math.max(3,child.renderOrder+2)
  }
  if(sx===1&&sy===1&&sz===1)continue
  child.updateMatrix()
  child.geometry.applyMatrix4(new Matrix4().multiplyMatrices(m,child.matrix))
  child.position.set(0,0,0);child.scale.set(1,1,1);child.rotation.set(0,0,0)
  if(sx<0){
   // Preserve outward winding without touching per-vertex colours or normals.
   const g=child.geometry,indices=g.index?Array.from(g.index.array):Array.from({length:g.attributes.position.count},(_,i)=>i)
   for(let i=0;i<indices.length;i+=3){const j=indices[i];indices[i]=indices[i+1];indices[i+1]=j}
   g.setIndex(indices)
  }
  child.updateMatrix()
 }
 return item
}
// Project the same meshes that are rendered, including asymmetrical ears,
// individual petals, bow loops and the tails. The convex hull of each small
// component avoids reserving an entire circular disk around a thin leaf.
function hull(m){
 const points=[],p=m.geometry.attributes.position,v=new Vector3()
 m.updateMatrix()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(m.matrix)
  points.push([v.x,v.y])
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const half=arr=>{
  const side=[]
  for(const p of arr){
   while(side.length>1){
    const a=side[side.length-2],b=side[side.length-1]
    if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0])+1e-8)break
    side.pop()
   }
   side.push(p)
  }
  side.pop();return side
 }
 const edge=half(points).concat(half(points.reverse()))
 return edge.length>40?Array.from({length:40},(_,j)=>edge[Math.floor(j*edge.length/40)]):edge
}
const cache=new WeakMap()
export function plansFor(part,object,release,source){
 const a=part.form3d,key=part.kind+':'+(!!part.fine)+':'+JSON.stringify(part.relief||{})
 const cached=cache.get(a)
 if(cached?.key===key)return cached.plans
 const item=source||object(part.kind,part.color,part)
 const plans=item.children.map(m=>({edge:hull(m)})).filter(p=>p.edge.length>2)
 if(!source)release(item)
 cache.set(a,{key,plans})
 return plans
}

// The bonding pad stays centred and level at its top. Only its underside
// follows the nail. Reshaping a loop or a petal cannot move the mount.
export function padGeometry(a){
 const n=24,w=(a.seatWidth??22)*.005,h=(a.seatLength??18)*.005
 const z=.069*(a.depth??100)*.01,points=[0,0,0],faces=[]
 for(const [j,[r,height]] of [[.5,0],[1,0],[.98,z*.8],[.88,z]].entries()){
  for(let k=0;k<n;k++){
   const t=k*2*Math.PI/n,i=1+j*n+k,next=1+j*n+(k+1)%n
   points.push(w*r*Math.cos(t),h*r*Math.sin(t),height)
   if(!j)faces.push(0,next,i)
   else faces.push(i-n,next-n,i,next-n,next,i)
   if(j===3)faces.push(i,next,1+4*n)
  }
 }
 points.push(0,0,z)
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(points,3));g.setIndex(faces);g.computeVertexNormals()
 g.userData.bondCount=1+2*n
 return g
}
