import {drawStrand} from './thread-tools.mjs'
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

// A and B are live swatches. An explicit six-digit colour belongs only
// to the tapped cell, even if other cells were assigned the same swatch.
const direct=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)
export function cellColour(cells,x,y){
 if(!['alternate','custom'].includes(cells?.mode))return
 const key=cells.marks?.[x+':'+y]??(cells.mode==='alternate'?((x+y)&1?'b':'a'):'')
 if(key==='a'||key==='b')return cells[key]
 if(direct(key))return key
}
export function paintCell(cells,grid,u,v,paint){
 if(!grid||!['alternate','custom'].includes(cells?.mode)||!(direct(paint)||['a','b','clear'].includes(paint)))return cells
 if(!Number.isFinite(u+v)||u<0||v<0||u>1||v>1)return cells
 const pos=grid.at(u,v),id=Math.floor(pos.x)+':'+Math.floor(pos.y)
 const value=paint==='clear'&&cells.mode!=='alternate'?undefined:paint
 if(cells.marks?.[id]===value)return cells
 const marks={...cells.marks}
 if(value===undefined)delete marks[id]
 else marks[id]=value
 return {...cells,marks}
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
  const value=cellColour(cells,x,y)
  if(!value)continue
  c.fillStyle=value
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
 const w=limit(f.width,0,14,0)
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
  if(f.strands?.[i]){
   const clip=visible(x,a,height,0)
   if(clip)drawStrand(c,f.strands[i],x,...clip,opacity,f.relief)
   continue
  }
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

// Keep the original yarn and plaid for works saved before "threads".
// New designs use short brush strokes tied to their line and their position
// along it. Extending the nail reveals more stitches without changing old ones.
const colour=(v,fallback)=>/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)?v:fallback
function randomAt(row,stitch,pass){
 let n=Math.imul(row+271,0x51be945b)^Math.imul(stitch-137,0x9e3779b1)^Math.imul(pass+1,0x85ebca6b)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 return (n^(n>>>15))>>>0
}

// In line-local axes, restrict the stitches to the visible section of a
// tilted stripe. This also bounds the work on very long, narrow extensions.
function visible(x,a,h,margin){
 let lo=-Infinity,hi=Infinity
 const dx=Math.cos(a),dy=Math.sin(a)
 for(const [base,rate,r] of [[x*dx,-dy,50],[x*dy,dx,h*.5]]){
  if(Math.abs(rate)<1e-6){if(Math.abs(base)>r+margin)return null;continue}
  const u=(-r-margin-base)/rate,v=(r+margin-base)/rate
  lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
 }
 return hi>lo?[lo,hi]:null
}

function fabric(c,weave,axis,height,opacity,over){
 const f=axis?weave.y:weave.x
 if(!f)return
 const width=limit(f.width,0,14,0)
 if(!width)return
 const {a,pitch,phase}=axisOf(f,axis)
 const span=(100*Math.abs(Math.cos(a))+height*Math.abs(Math.sin(a)))/2
 const tweed=weave.kind==='tweed',w=tweed?Math.min(width,pitch*.6):width
 const color=colour(f.color,'#422735'),accent=colour(weave.accent,'#e6bd76')
 const shine=limit(weave.shine,0,100,55)/100
 // Group shorter fibres on dense stripes, independently of nail length.
 const stride=Math.max(Math.min(11,75/pitch),Math.min(13,pitch*.53))
 c.save()
 c.rotate(a)
 // Pass one lays down the core and broken strands. The second pass crosses
 // them with shorter, lighter threads and occasional flecks of metallic gel.
 for(let i=Math.floor(-span/pitch-phase)-1;i<=Math.ceil(span/pitch-phase)+1;i++){
  const x=(i+phase)*pitch,row=i+Math.floor(phase)
  if(f.strands?.[i]){
   const crop=visible(x,a,height,0)
   if(crop&&!over)drawStrand(c,f.strands[i],x,...crop,opacity,f.relief)
   continue
  }
  const clip=visible(x,a,height,pitch)
  if(!clip)continue
  const [lo,hi]=clip
  if(!over){
   c.fillStyle=color
   c.globalAlpha=opacity*(tweed?.40:.83)
   c.fillRect(x-w/2,lo,w,hi-lo)
   if(!tweed){
    // Keep a fine, opaque pinstripe visible across the translucent check.
    const narrow=Math.min(pitch*.09,Math.max(.2,w*.20))
    c.globalAlpha=opacity
    c.fillRect(x-pitch*.40-narrow/2,lo,narrow,hi-lo)
    continue
   }
  }
  if(!tweed&&!shine)continue
  for(let j=Math.floor(lo/stride)-2;j<=Math.ceil(hi/stride);j++){
   const n=randomAt(row,j,axis+2*over),t=(n&255)/255,r=((n>>>8)&255)/255,q=((n>>>16)&255)/255
   const y=(j+.42*r)*stride
   if(tweed){
    const dx=x+(t-.5)*w*.52,len=stride*(.33+.98*q)
    if(!over){
     c.globalAlpha=opacity*(.59+.38*t)
     c.fillRect(dx-w*.36,y,w*(.26+.55*r),len)
     c.fillRect(dx+w*.51,y+stride*.33,w*(.21+.17*t),len*.84)
     c.fillRect(dx-w*.76,y-stride*.2,w*(.14+.28*q),len*.79)
    }else{
     c.fillStyle=color;c.globalAlpha=opacity*.75
     if(q>.4)c.fillRect(dx-w*.19,y,w*(.24+.44*t),len)
     if(r>.25)c.fillRect(dx+pitch*.43,y,w*(.17+.23*r),len*.73)
     c.fillStyle='#fffaf3';c.globalAlpha=opacity*(.33+.54*q)
     if(t>.26)c.fillRect(dx-w*.23,y,w*.14,len*.83)
     if((n>>>28)<7)c.fillRect(dx+pitch*.41-w*.13,y,w*.12,len*.67)
    }
   }
   if(!over||!shine||tweed&&t<.52)continue
   const size=tweed?w*(.18+.39*r):Math.min(w*.16,1.6)
   const d=tweed?x+pitch*(.31+.12*q):x
   const len=tweed?stride*(.21+.65*r):stride
   const start=tweed?y:j*stride
   c.globalAlpha=opacity*shine
   c.fillStyle=accent;c.fillRect(d-size/2,start,size,len)
   c.fillStyle=q<.37?'#462114':'#fffdf7'
   c.globalAlpha=opacity*shine*(.36+.59*r)
   c.fillRect(d-size*.58,start+.12*len,size*.81,len*(.07+.51*t))
   if((n>>>24)<154){
    c.fillStyle='#fffdfa';c.globalAlpha=opacity*shine
    c.fillRect(d+size*(q-.65),start+len*.77,size*.68,size*(.48+.71*r))
   }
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
 if(weave.threads&&weave.kind!=='grid'){
  for(const over of [false,true])for(const axis of [0,1])fabric(c,weave,axis,physicalHeight,opacity,over)
 }else{
  family(c,weave.kind,weave.x,0,physicalHeight,opacity)
  family(c,weave.kind,weave.y,1,physicalHeight,opacity)
 }
 c.restore()
}
