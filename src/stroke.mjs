// What happens to a line between the finger and the nail. All lengths are in mm.
// A path is a list of {at:[x,y],film,foot}, and null where the brush was lifted.
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// The brush hangs on a short string. Small tremors do not reach it.
export function follow(pen,hand,string){
 const d=far(pen,hand)
 if(d<=string)return pen
 const t=(d-string)/d
 return [pen[0]+(hand[0]-pen[0])*t,pen[1]+(hand[1]-pen[1])*t]
}
// Straight pieces between the samples become one bend through their middles.
export function bend(a,b,c,n=5){
 const p=[(a[0]+b[0])/2,(a[1]+b[1])/2],q=[(b[0]+c[0])/2,(b[1]+c[1])/2]
 return Array.from({length:n+1},(_,i)=>{const t=i/n,s=1-t;return [0,1].map(k=>s*s*p[k]+2*s*t*b[k]+t*t*q[k])})
}
export const lengthOf=points=>points.reduce((l,p,i)=>i?l+far(points[i-1],p):0,0)
// Both ends of a thin line run out to a point.
export function slim(done,left,reach){
 const end=Math.min(1,Math.min(done,left)/Math.max(1e-6,reach))
 return .18+.82*Math.sin(end*Math.PI/2)
}
// A line that is nearly straight, or a loop that nearly closes, when the hand rests.
export function tidy(points){
 const a=points[0],b=points.at(-1),long=lengthOf(points)
 if(points.length<4||long<2)return null
 const d=far(a,b)
 if(d>long*.8){
  const off=Math.max(...points.map(p=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/d))
  if(off<d*.13)return {kind:'line',points:[a,b]}
 }
 if(d<long*.2){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.max(...ys),m=Math.min(...ys)
  let w=(r-l)/2,h=(t-m)/2;const x=(l+r)/2,y=(t+m)/2
  if(Math.min(w,h)<.35)return null
  // A square or a star keeps its own form.
  if(points.some(p=>{const e=Math.hypot((p[0]-x)/w,(p[1]-y)/h);return e<.6||e>1.34}))return null
  if(Math.max(w,h)/Math.min(w,h)<1.22)w=h=(w+h)/2
  const from=Math.atan2((a[1]-y)/h,(a[0]-x)/w)
  return {kind:w===h?'circle':'oval',points:Array.from({length:49},(_,i)=>[x+w*Math.cos(from+i*Math.PI/24),y+h*Math.sin(from+i*Math.PI/24)])}
 }
 return null
}
// Copies of a line around a middle point.
export const around=(n,[x,y])=>Array.from({length:n},(_,i)=>{
 const c=Math.cos(i*2*Math.PI/n),s=Math.sin(i*2*Math.PI/n)
 return ([a,b])=>[x+(a-x)*c-(b-y)*s,y+(a-x)*s+(b-y)*c]
})
// The connected area of one colour, for a picture of w × h points in RGBA.
export function flood(px,w,h,x,y,valid,reach=46){
 const out=new Uint8Array(w*h),s=y*w+x
 if(!valid[s])return out
 const [r,g,b]=[px[4*s],px[4*s+1],px[4*s+2]]
 const same=k=>valid[k]&&!out[k]&&Math.hypot(px[4*k]-r,px[4*k+1]-g,px[4*k+2]-b)<=reach
 const todo=[s];out[s]=1
 while(todo.length){
  const k=todo.pop(),i=k%w
  for(const n of [i?k-1:-1,i<w-1?k+1:-1,k-w,k+w])if(n>=0&&n<w*h&&same(n)){out[n]=1;todo.push(n)}
 }
 // One point further, so that no seam stays along a soft edge.
 const wide=out.slice()
 for(let k=0;k<out.length;k++)if(out[k]){const i=k%w;for(const n of [i?k-1:-1,i<w-1?k+1:-1,k-w,k+w])if(n>=0&&n<w*h&&valid[n])wide[n]=1}
 return wide
}
