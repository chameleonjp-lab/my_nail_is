// Per-line adjustments use the grid indices that also attach stones to a crossing.
const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
export function validStrands(f){
 const set=f?.strands
 if(set===undefined)return true
 return !!set&&typeof set==='object'&&!Array.isArray(set)&&Object.keys(set).length<=162&&
  Object.entries(set).every(([k,t])=>Number.isInteger(+k)&&String(+k)===k&&+k>=-81&&+k<=80&&
   !!t&&typeof t.color==='string'&&/^#[0-9a-f]{6}$/i.test(t.color)&&range(t.width,0,14)&&
   range(t.gap,0,100)&&range(t.center,0,100)&&range(t.height,0,100))
}
export function drawStrand(c,t,x,lo,hi,alpha,relief=false){
 if(!t.width)return
 const y=lo+(hi-lo)*t.center/100,r=(hi-lo)*t.gap/200
 c.save()
 c.fillStyle=t.color
 c.globalAlpha=relief?t.height/100:alpha
 const l=x-t.width/2
 if(y-r>lo)c.fillRect(l,lo,t.width,y-r-lo)
 if(y+r<hi)c.fillRect(l,y+r,t.width,hi-y-r)
 c.restore()
}
