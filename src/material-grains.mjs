import {coverage,fragment,region,sat} from './material-layers.mjs'

// Each layer has its own seed. Editing the count or colour preserves
// earlier particle positions. At count one the cursor pins a single flake.
const random=n=>{
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
export const mapW=192,mapH=336,bytes=4*mapW*mapH
function over(map,i,r,g,b,alpha){
 const retain=1-alpha
 map[i]=Math.round(map[i]*retain+alpha*r)
 map[i+1]=Math.round(map[i+1]*retain+alpha*g)
 map[i+2]=Math.round(map[i+2]*retain+alpha*b)
 map[i+3]=Math.round(map[i+3]*retain+alpha*255)
}
// Draw from a local density field without an unbounded rejection loop for
// thin areas. Mirrored grains use the original positions and reflect at write.
function particles(m,w,h,dye,facets){
 const single=m.count===1,foil=m.kind==='foil',a=rgb(m.color),b=rgb(m.color2)
 const W=mapW,H=mapH,radian=m.angle*Math.PI/180,dist=region({...m,flip:false},h/w)
 const fixed=single&&foil?fragment({...m,flip:false},w,h):null
 const masks=single?null:new Float32Array(W*H)
 let total=0
 if(!single){
  for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
   total+=coverage(dist((i+.5)/W,(j+.5)/H),m.softness)
   masks[k]=total
  }
  if(!total)return
 }
 // Bound pathological combinations of grain diameter, tip size and count.
 // For dense coats the last particles obscure earlier ones.
 let budget=2500000
 for(let q=m.count-1;q>=0;q--){
  const seed=(m.seed*65537+q*13)|0
  let x=m.x*W,y=m.y*H
  if(!single){
   const target=random(seed+1)*total
   let l=0,r=W*H-1
   while(l<r){const mid=(l+r)>>1;if(masks[mid]>target)r=mid;else l=mid+1}
   x=l%W+random(seed+2);y=Math.floor(l/W)+random(seed+3)
  }
  const factor=single?1:.96+m.spread*(Math.pow(random(seed+4),2**(-2*(m.grainMix??0)))*1.4-.78)
  const radius=m.size*.5*factor,rx=radius*W/w,ry=radius*H/h
  const angle=radian+(single?0:(random(seed+5)-.5)*Math.PI*2*m.spread)
  const aspect=1+.6*random(seed+6),fold=random(seed+7)-.5
  const sine=Math.sin(angle),cosine=Math.cos(angle)
  const tilt=single&&m.tilt!=null?.5+.5*m.tilt:random(seed+8),hue=random(seed+9)
  const tint=single?a:(random(seed+10)>.4?a:b)
  const reach=fixed?2.8+(m.rim||0)/radius:1.35
  const left=Math.max(0,Math.floor(x-rx*reach)),right=Math.min(W,Math.ceil(x+rx*reach))
  const top=Math.max(0,Math.floor(y-ry*reach)),bottom=Math.min(H,Math.ceil(y+ry*reach))
  budget-=(right-left)*(bottom-top)
  if(budget<0)break
  for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
   const dx=(i+.5-x)/rx,dy=(j+.5-y)/ry
   const u=dx*cosine+dy*sine,v=dy*cosine-dx*sine
   const boundary=fixed?fixed((i+.5)/W,(j+.5)/H):0
   const d=fixed?1+boundary/radius:foil?Math.max(Math.abs(u+.23*v),aspect*Math.abs(v+.16*u),
    (u-v)*(.85+fold*.31),(-u+v)*(.69-fold*.23),-u-v*.74,.6*u+.91*v):Math.sqrt(u*u+v*v)
   const k=(j*W+(m.flip?W-i-1:i))*4
   if(fixed&&m.rim){
    const edge=sat(.5+(.5*m.rim-Math.abs(boundary))*Math.min(W/w,H/h))*m.strength
    if(edge>0){
     over(dye,k,b[0],b[1],b[2],edge)
     over(facets,k,255*sat(.5+boundary/m.rim),hue*255,0,edge)
    }
    if(boundary>-.5*m.rim)continue
   }
   const alpha=sat(.5+(1-d)*Math.max(.45,Math.min(rx,ry)))*m.strength
   if(!alpha)continue
   if(!single&&dist((i+.5)/W,(j+.5)/H)>1)continue
   const side=foil?(v>fold+.34*u?.17:-.12):.18*u
   over(dye,k,tint[0],tint[1],tint[2],alpha)
   over(facets,k,255*sat(tilt+side),hue*255,m.iridescence*255,alpha)
  }
 }
}
// Store only used planes. The GPU packs them into one horizontal atlas.
export function buildMaterialMaps(list,w,h){
 const maps={}
 const plane=name=>maps[name]??=new Uint8Array(bytes)
 for(const m of list){
  if(!m.strength)continue
  if(m.kind==='foil'||m.kind==='glitter'){
   particles(m,w,h,plane('grains'+m.depth),plane('facet'+m.depth))
   continue
  }
  const d=region(m,h/w),cap=m.kind==='gel'||m.kind==='clear',metal=m.kind==='metal',magnet=m.kind==='magnet'
  const dye=plane(cap?'lens':'tint'),aux=cap?null:plane('shine'),a=rgb(m.color),b=rgb(m.color2)
  const response=cap?null:plane('response')
  const lens=metal&&m.rise||m.mute?plane('lens'):null
  const params=[m.roughness??.22,((m.lightAngle??0)+180)/360,m.lightWidth??.16,((m.phase??0)+180)/360]
  for(let j=0,k=0;j<mapH;j++)for(let i=0;i<mapW;i++,k+=4){
   const dist=d((i+.5)/mapW,(j+.5)/mapH)
   if(dist>=1)continue
   const strength=coverage(dist,m.softness)*m.strength
   const depth=sat(m.rise*m.strength*Math.pow(1-dist*dist,.73+(m.roundness??m.softness))/1.75)
   if(cap||metal&&m.rise){
    const image=lens||dye
    if(m.kind==='clear')image[k+1]=Math.round(image[k+1]*(1-strength)+255*strength)
    else{
     image[k]=Math.min(255,image[k]+Math.round(255*depth))
     if(cap)image[k+2]=Math.max(image[k+2],Math.round(strength*255*(m.reflect??1)))
    }
    if(cap)continue
   }
   const t=dist*dist
   over(dye,k,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,strength)
   over(aux,k,metal?255:0,m.iridescence*255,magnet?255:0,strength)
   for(let n=0;n<4;n++)response[k+n]=Math.round(response[k+n]*(1-strength)+255*params[n]*strength)
   if(m.mute)lens[k+3]=Math.max(lens[k+3],Math.round(strength*m.mute*255))
  }
 }
 return maps
}
