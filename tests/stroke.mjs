import assert from 'node:assert/strict'
import {follow,bend,slim,tidy,around,flood,lengthOf} from '../src/stroke.mjs'
import {oval,footing,crowded} from '../src/outline.mjs'
const near=(a,b,e=1e-6)=>assert(Math.hypot(a[0]-b[0],a[1]-b[1])<e,[a,b])
// A tremor smaller than the string leaves no trace, a real move does.
assert.deepEqual(follow([0,0],[.2,.1],.3),[0,0]);near(follow([0,0],[3,0],1),[2,0])
let pen=[0,0],worst=0;for(let i=1;i<=100;i++){pen=follow(pen,[i/10,.2*Math.sin(i*2)],.5);if(i>10)worst=Math.max(worst,Math.abs(pen[1]))}
assert(worst<.1,worst)
near(bend([0,0],[1,0],[1,1])[0],[.5,0]);near(bend([0,0],[1,0],[1,1]).at(-1),[1,.5])
assert(slim(0,9,2)<.2&&slim(5,5,2)===1&&slim(9,0,2)<.2)
const wobble=Array.from({length:30},(_,i)=>[i/3,.25*Math.sin(i)]);assert.equal(tidy(wobble).kind,'line');assert.equal(tidy(wobble).points.length,2)
const loop=(w,h,n=40,end=.94)=>Array.from({length:n},(_,i)=>{const t=2*Math.PI*end*i/(n-1);return [w*Math.cos(t)+.08*Math.sin(i),h*Math.sin(t)]})
assert.equal(tidy(loop(2,2.2)).kind,'circle');assert.equal(tidy(loop(3,1.5)).kind,'oval')
assert.equal(tidy(Array.from({length:30},(_,i)=>[i/3,2*Math.sin(i/5)])),null,'a curve stays')
assert.equal(tidy([[0,0],[.1,0]]),null)
const star=Array.from({length:41},(_,i)=>{const t=i*2*Math.PI/40,r=i%8<4?3:1.2;return [r*Math.cos(t),r*Math.sin(t)]});assert.equal(tidy(star),null,'a star stays')
assert(Math.abs(lengthOf(tidy(loop(2,2)).points)-4*Math.PI)<.2)
const five=around(5,[1,1]).map(f=>f([1,3]));assert.equal(five.length,5);for(const p of five)assert(Math.abs(Math.hypot(p[0]-1,p[1]-1)-2)<1e-9)
// A ring drawn on a plain field keeps the fill inside.
const w=40,h=40,px=new Uint8ClampedArray(4*w*h).fill(255),ok=new Uint8Array(w*h).fill(1)
for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(Math.abs(Math.hypot(x-20,y-20)-10)<1.2)px.fill(0,4*(y*w+x),4*(y*w+x)+3)
const inner=flood(px,w,h,20,20,ok),outer=flood(px,w,h,1,1,ok)
assert(inner[20*w+20]&&!inner[1*w+1]&&outer[0]&&!outer[20*w+20]);assert(inner.reduce((a,b)=>a+b)>230)
assert.equal(flood(px,w,h,20,20,new Uint8Array(w*h)).some(Boolean),false)
// Pearls may touch from every side, and a small one fits inside a frame.
const flat=(x,y,size,shapes,kind)=>footing(shapes,[[x,y,0],[1,0,0],[0,1,0],[0,0,1]],{kind,size})
const pearl=[{edge:oval(0,0,.5,.5)}],frame=[{edge:oval(0,0,.5,.5),hole:oval(0,0,.396,.396)}]
for(let i=0;i<72;i++){
 const c=Math.cos(i*Math.PI/36),s=Math.sin(i*Math.PI/36),at=d=>flat(d*c,d*s,2,pearl,0)
 assert(!crowded(flat(0,0,2,pearl,0),at(2)),'touching '+i);assert(crowded(flat(0,0,2,pearl,0),at(1.8)),'overlapping '+i)
}
assert(!crowded(flat(0,0,3,frame,7),flat(0,0,2,pearl,0)));assert(crowded(flat(0,0,3,frame,7),flat(0,0,2.7,pearl,0)));assert(crowded(flat(0,0,3,frame,7),flat(0,0,3,frame,7)))
console.log('Strokes: string, bends, tapered ends, straight lines, circles, copies, fill; ornaments touch from 72 sides')
