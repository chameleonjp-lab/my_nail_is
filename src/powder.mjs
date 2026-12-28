// A cured magnetic film is never rasterised into a powder coat. Store the
// area and the recipe. The visible stack shares one tint and one facet map.
const W=256,H=448,N=W*H
const bound=(n,a,b,f)=>Number.isFinite(n)?Math.min(b,Math.max(a,n)):f
const valid=c=>/^#[0-9a-f]{6}$/i.test(c)
const rnd=k=>{
 k=Math.imul(k^(k>>>16),0x7feb352d);k=Math.imul(k^(k>>>15),0x846ca68b)
 return ((k^(k>>>16))>>>0)/4294967296
}
export const powderTools=['glitter','foil','mirror']
function area(points,zone,reserve){
 if(zone==='all'&&!reserve)return null
 const m=new Uint8Array(N)
 if(zone==='all')m.fill(255)
 else if(zone==='lasso'){
  // Close each run separately. Never join across a lift or an excursion.
  for(let start=0,end;start<points.length;start=end){
   end=start+1
   while(end<points.length&&!points[end].breakBefore)end++
   if(end-start<3)continue
   for(let j=0;j<H;j++){
    const row=[],y=j*2+1
    for(let i=start;i<end;i++){
     const a=points[i],b=points[i+1===end?start:i+1]
     if((a.y>y)!==(b.y>y))row.push((a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y))*.5)
    }
    row.sort((a,b)=>a-b)
    for(let i=1;i<row.length;i+=2){
     const a=Math.max(0,Math.ceil(row[i-1]-.5)),b=Math.min(W,Math.ceil(row[i]-.5))
     if(a<b)m.fill(255,j*W+a,j*W+b)
    }
   }
  }
 }else{
  let prev
  for(const pt of points){
   const a=pt.breakBefore||!prev?pt:prev
   const rx=bound(pt.rx*.5,.56,512,8),ry=bound(pt.ry*.5,.56,896,8)
   const dx=(pt.x-a.x)*.5/rx,dy=(pt.y-a.y)*.5/ry,len=dx*dx+dy*dy
   const x0=Math.max(0,Math.floor(Math.min(a.x,pt.x)*.5-rx)),x1=Math.min(W,Math.ceil(Math.max(a.x,pt.x)*.5+rx))
   const y0=Math.max(0,Math.floor(Math.min(a.y,pt.y)*.5-ry)),y1=Math.min(H,Math.ceil(Math.max(a.y,pt.y)*.5+ry))
   for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const u=(i+.5-a.x*.5)/rx,v=(j+.5-a.y*.5)/ry
    const t=len?Math.max(0,Math.min(1,(u*dx+v*dy)/len)):0
    if((u-t*dx)**2+(v-t*dy)**2<=1)m[j*W+i]=255
   }
   prev=pt
  }
 }
 if(reserve)for(let i=0;i<N;i++)if(reserve[i])m[i]=0
 return m
}
export function powderCoat(tool,p,reserve,previous){
 const cfg=p.powder||{},zone=['all','lasso'].includes(cfg.zone)?cfg.zone:'brush'
 const points=p.points||[]
 if(!powderTools.includes(tool)||!valid(p.color)||points.some(q=>!Number.isFinite(q.x+q.y)))return null
 const mask=previous?previous.mask:cfg.mask||area(points,zone,reserve)
 if(mask&&(mask.length!==N||!mask.some(Boolean)))return null
 const spec={tool,...(previous?.mirrorX?{mirrorX:true}:{}),zone:previous?.zone||zone,mask,seed:previous?.seed??(p.seed|0),
  color:p.color,color2:valid(p.color2)?p.color2:p.color,
  diameter:bound(cfg.diameter,.06,1.2,tool==='foil'?.56:.16),
  count:Math.round(bound(cfg.count,1,3000,tool==='foil'?45:420)),
  mix:bound(cfg.mix,0,1,0),strength:bound(cfg.strength,0,1,.85),
  sparkle:bound(cfg.sparkle,0,1,previous?.sparkle??0),spectrum:bound(cfg.spectrum,0,1,previous?.spectrum??0),
  direction:['tip','root','left','right'].includes(cfg.direction)?cfg.direction:'even',
  fade:bound(cfg.fade,.05,1,1)}
 if(mask&&spec.direction!=='even'&&!mask.some((v,i)=>v&&weight(spec,((i%W)+.5)/W,((i>>8)+.5)/H)>0))return null
 return spec
}
// A later stroke, sticker, or eraser hides material below it only. Do not move
// surviving grains into the unmasked region by changing their original sample area.
export function cutPowder(stack,mask){
 if(!stack?.length||!mask)return stack
 const out=stack.slice(),prior=out.at(-1)?.cut
 if(prior)out.pop()
 const cut=prior?prior.map((v,i)=>Math.max(v,mask[i])):mask
 out.push({cut})
 return out
}
export function editPowder(stack,index,coat){
 if(!stack?.[index]?.tool)return stack
 const result=stack.slice()
 if(coat)result[index]=coat
 else result.splice(index,1)
 return result.some(x=>x.tool)?result:[]
}
const weight=(coat,x,y)=>{
 const d=coat.direction
 if(d==='even')return 1
 const t=d==='tip'?y:d==='root'?1-y:(y+(d==='left'?x:1-x))*.5
 return Math.max(0,1-t/coat.fade)
}
// The cumulative distribution is sampled with a stable sequence. Count changes
// append or drop points, and size/colour never consume an extra random number.
export function sprinkle(coat,add){
 const {mask,seed,count,direction}=coat
 let sum=0,cdf
 if(mask||direction!=='even'){
  cdf=new Float64Array(N)
  for(let i=0;i<N;i++){
   const pos=coat.mirrorX?(i^255):i
   if(!mask||mask[pos])sum+=weight(coat,((pos%W)+.5)/W,((pos>>8)+.5)/H)
   cdf[i]=sum
  }
  if(!sum)return 0
 }
 for(let j=0;j<count;j++){
  const n=Math.imul(seed+1,0x51db7d45)+j*5
  let x=rnd(n+1),y=rnd(n+2)
  if(cdf){
   const v=rnd(n+3)*sum
   let l=0,r=N-1
   while(l<r){const k=(l+r)>>1;if(cdf[k]>v)r=k;else l=k+1}
   x=(l%W+x)/W;y=((l>>8)+y)/H
  }
  add(coat.mirrorX?1-x:x,y,rnd(n+4)<coat.mix,rnd(n+5))
 }
 return count
}
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
// Premultiplied tint avoids dark fringes when the nail is zoomed out.
export function bakePowder(stack,width=10,length=17.5,facets,image=new Uint8Array(4*N)){
 image.fill(0)
 // All four channels are premultiplied by coverage. A transparent new
 // layer must not replace the normals of the grains showing through it.
 if(facets)facets.fill(0)
 let sparkle,spectrum
 function lay(i,c,a,t,phase,tilt){
  const x=i*4,b=1-a
  for(let j=0;j<3;j++)image[x+j]=Math.round(Math.min(255,c[j]*t)*a+image[x+j]*b)
  image[x+3]=Math.round(255*a+image[x+3]*b)
  if(facets){
   facets[x]=Math.round(phase*255*a+facets[x]*b)
   facets[x+1]=Math.round(sparkle*255*a+facets[x+1]*b)
   facets[x+2]=Math.round(spectrum*255*a+facets[x+2]*b)
   facets[x+3]=Math.round(tilt*255*a+facets[x+3]*b)
  }
 }
 for(const coat of stack){
  if(coat.cut){
   for(let i=0;i<N;i++)if(coat.cut[i])for(let j=i*4;j<i*4+4;j++){
    const retain=1-coat.cut[i]/255
    image[j]=Math.round(image[j]*retain)
    if(facets)facets[j]=Math.round(facets[j]*retain)
   }
   continue
  }
  sparkle=coat.sparkle||0;spectrum=coat.spectrum||0
  const {mask,tool,strength,diameter}=coat,a=rgb(coat.color),b=rgb(coat.color2)
  if(tool==='mirror'){
   for(let i=0;i<N;i++)if(!mask||mask[i]){
    // Burnished mirror powder follows the plate. Its fine residual roughness
    // should not scatter light in all directions as loose glitter does.
    const deviation=facets?rnd(i+coat.seed)-.5:0
    lay(i,a,strength*weight(coat,((i%W)+.5)/W,((i>>8)+.5)/H),1,.5+.002*deviation,.5+.012*deviation)
   }
   continue
  }
  const foil=tool==='foil',rx=diameter*.5*W/width,ry=diameter*.5*H/length
  sprinkle(coat,(x,y,second,phase)=>{
   x*=W;y*=H
   const r=.94+phase*.12,s=Math.sin(phase*6.283),c=Math.cos(phase*6.283)
   const key=phase*4294967296,tilt=rnd(key)
   // Reusing the same phase for size, tilt and silhouette makes every
   // flake that catches the light look alike. Derive independent values
   // without touching sprinkle's saved sequence of centres.
   const shear=(rnd(key+1)-.5)*.72,aspect=1.1+.87*rnd(key+2)
   const fold=(rnd(key+3)-.5)*.8,slant=(rnd(key+4)-.5)*1.8
   const minX=Math.max(0,Math.floor(x-1.2*rx-.5)),maxX=Math.min(W,Math.ceil(x+1.2*rx+.5))
   const minY=Math.max(0,Math.floor(y-1.2*ry-.5)),maxY=Math.min(H,Math.ceil(y+1.2*ry+.5))
   for(let j=minY;j<maxY;j++)for(let i=minX;i<maxX;i++){
    const k=j*W+i
    if((mask&&!mask[k])||!weight(coat,(i+.5)/W,(j+.5)/H))continue
    const dx=(i+.5-x)/rx,dy=(j+.5-y)/ry,u=dx*c+dy*s,v=dy*c-dx*s
    const d=foil?Math.max(Math.abs(u+shear*v),aspect*Math.abs(v-.12*u),
     .87*u+v*(1+fold),-.82*u-v*(1-fold),.8*v-.93*u,.74*u-v):Math.sqrt(dx*dx+dy*dy)
    const opacity=Math.max(0,Math.min(1,.5+(r-d)*Math.min(rx,ry)))*strength
    if(!opacity)continue
    // Give the folds of a foil flake and the bevel of a round grain
    // independent normals, without consuming any placement samples.
    const crease=u+v*slant-fold
    const bevel=foil?(crease>0?.15:-.14)+(v+.55*u>.23?.13:0):d>.63?.28*u-.18*v:0
    const tone=.76+.48*phase+(foil&&crease>0?.16:0)
    const edge=foil?Math.min(1,Math.abs(crease)*Math.min(rx,ry)):1
    lay(k,second?b:a,opacity,tone*(1+sparkle*(bevel-.08+.19*(1-edge))),phase,Math.min(1,Math.max(0,tilt+bevel)))
   }
  })
 }
 return image
}
