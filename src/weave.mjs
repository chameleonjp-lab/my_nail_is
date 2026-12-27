// All distances here use 1% of the nail's physical width. An angle in this
// coordinate system stays the same on a short tip and on a long extension.
const limit=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback

// Coordinates of the two families of lines in the same units used by family().
// Keeping the line numbers, rather than a rounded pixel location, avoids drift
// when the user changes pitch, offset, angle or the length of a nail.
function axisOf(f,axis){
 const a=(limit(f.angle,-60,60,0)+axis*90)*Math.PI/180
 return {a,c:Math.cos(a),s:Math.sin(a),pitch:limit(f.spacing,6,60,20),phase:limit(f.offset,0,100,0)/100}
}
export function weaveGrid(weave,aspect){
 if(!weave?.x||!weave.y||!(weave.x.width>0&&weave.y.width>0))return null
 const a=axisOf(weave.x,0),b=axisOf(weave.y,1),det=a.c*b.s-a.s*b.c
 if(Math.abs(det)<1e-6)return null
 const height=100/limit(aspect,.1,4,1)
 const bounds=f=>{
  const span=(100*Math.abs(f.c)+height*Math.abs(f.s))/(2*f.pitch)
  return [Math.floor(-span-f.phase),Math.ceil(span-f.phase)]
 }
 const [left,right]=bounds(a),[top,bottom]=bounds(b)
 const xx=b.s*a.pitch/det,xy=-b.c*a.pitch/det,yx=-a.s*b.pitch/det,yy=a.c*b.pitch/det
 const tx=xx*a.phase+yx*b.phase,ty=xy*a.phase+yy*b.phase
 return {
  left,right,top,bottom,height,
  transform:c=>c.transform(xx,xy,yx,yy,tx,ty),
  point:(x,y)=>({u:.5+(xx*x+yx*y+tx)/100,v:.5+(xy*x+yy*y+ty)/height}),
  at(u,v){
   const X=(u-.5)*100,Y=(v-.5)*height
   return {x:(X*a.c+Y*a.s)/a.pitch-a.phase,y:(X*b.c+Y*b.s)/b.pitch-b.phase}
  }
 }
}

function drawCells(c,weave,aspect,opacity){
 const cells=weave.cells
 if(!cells||!['alternate','custom'].includes(cells.mode))return
 const g=weaveGrid(weave,aspect)
 if(!g)return
 c.save()
 g.transform(c)
 c.globalAlpha=opacity
 // Draw each area only once. The original grid is painted on top and the
 // caller's nail/stripe clip still applies, even for a skewed pair of axes.
 for(let y=g.top;y<g.bottom;y++)for(let x=g.left;x<g.right;x++){
  const key=cells.marks?.[x+':'+y]??(cells.mode==='alternate'?((x+y)&1?'b':'a'):'')
  if(key!=='a'&&key!=='b')continue
  c.fillStyle=cells[key]
  c.fillRect(x,y,1,1)
 }
 c.restore()
}

// A fixed yarn pattern, independent of other nails and of the order of edits.
// Hash along the thread, so changing the length does not reshuffle the fibers.
function yarn(c,x,half,width,spacing,axis){
 const w=Math.min(width,spacing*.72),step=Math.max(3,w*1.36)
 const count=Math.ceil(half/step)+1
 c.fillRect(x-w*.30,-half,w*.60,half*2)
 for(let i=-count;i<count;i++){
  const n=Math.imul(i+axis*73+271,0x51be945b)>>>0
  const y=i*step,dx=((n&255)/255-.5)*w*.52
  const len=step*(.53+((n>>>8)&255)/540)
  // Offset short broken strands either side of the core, including a few
  // longer loops and a fine strand halfway to the next row.
  c.fillRect(x+dx-w*.63,y,w*.32,len)
  c.fillRect(x+dx+w*.40,y+step*.36,w*.31,step*1.37-len)
  c.fillRect(x+spacing*.5+dx,y+step*.13,w*.29,len*.72)
  if((n>>>28)<5)c.fillRect(x-w*.84,y+len*.77,w*1.75,w*.19)
 }
}

function family(c,kind,f,axis,height,opacity){
 if(!f)return
 const w=limit(f.width,0,8,0)
 if(!w)return
 const {a,pitch,phase}=axisOf(f,axis)
 const dx=Math.abs(Math.cos(a)),dy=Math.abs(Math.sin(a))
 const span=(100*dx+height*dy)/2,half=(100*dy+height*dx)/2+1
 c.save()
 c.rotate(a)
 c.fillStyle=/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(f.color)?f.color:'#422735'
 // Include the stripes on either side so the secondary lines reach the edges.
 const first=Math.floor(-span/pitch-phase)-1,last=Math.ceil(span/pitch-phase)+1
 for(let i=first;i<=last;i++){
  const x=(i+phase)*pitch
  if(kind==='tweed'){
   c.globalAlpha=opacity*.76
   yarn(c,x,half,w,pitch,axis)
  }else if(kind==='plaid'){
   // Independent broad translucent stripe, adjacent pinstripe and floating
   // hairline. Intersections deepen naturally without repainting the base.
   c.globalAlpha=opacity*.75
   c.fillRect(x-w/2,-half,w,half*2)
   c.globalAlpha=opacity
   c.fillRect(x+w*.5+pitch*.045,-half,Math.max(.22,w*.21),half*2)
   c.globalAlpha=opacity*.87
   c.fillRect(x-pitch*.42,-half,Math.max(.19,w*.094),half*2)
  }else{
   c.globalAlpha=opacity
   c.fillRect(x-w/2,-half,w,half*2)
  }
 }
 c.restore()
}

// aspect is width / length, not a texture correction factor. Draw over the
// existing color, preserving the caller's clipping path and the optical data.
export function drawWeave(c,weave,aspect){
 if(!weave||!['grid','plaid','tweed'].includes(weave.kind))return
 const opacity=c.globalAlpha*limit(weave.opacity,0,100,80)/100
 if(!opacity)return
 const {width,height}=c.canvas
 if(!width||!height)return
 const physicalHeight=100/limit(aspect,.1,4,width/height)
 c.save()
 c.translate(width/2,height/2)
 c.scale(width/100,height/physicalHeight)
 drawCells(c,weave,aspect,opacity)
 family(c,weave.kind,weave.x,0,physicalHeight,opacity)
 family(c,weave.kind,weave.y,1,physicalHeight,opacity)
 c.restore()
}
