import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {paths,newSheet,targets,prep,trace,confirm,holdTime,previewLift,sealOf} from '../src/transfer.mjs'
import {transfers} from '../src/transfer.js'
import {motifs,sealLayer,sealedOptics,releaseSealCache,hitSeal,changedPaint,cutSeals,overStroke} from '../src/stickers.js'
import {optical} from '../src/optics.js'

const move={startX:66,startY:46,x:269,y:46,duration:230}
const dip={startX:86,startY:46,x:86,y:46,duration:holdTime}
const center={x:.50,y:.52}
const trayPhases=new Set(['soak','cut','slide','peel','trim'])
let routes=0,refused=0
function reject(before,after){assert.strictEqual(after,before);refused++}
assert.throws(()=>newSheet('bad'))
assert.throws(()=>newSheet('gel',Infinity))
globalThis.document={createElement:tag=>tag==='canvas'?createCanvas(1,1):{append(){},style:{}}}
const under=createCanvas(512,896),c=under.getContext('2d')
c.fillStyle='#95114c';c.fillRect(0,0,512,896)
under.heightMap=new Uint16Array(256*448).fill(75)
under.optics=optical(null,'coat',{kind:'magnet'})
const hp=under.heightMap.slice(),pixels=c.getImageData(0,0,512,896).data
for(const kind of ['water','sticker','gel']){
 for(const x of kind==='sticker'?[.11,.5,.89]:[.5]){
  for(const edge of [0,.24,.45]){
   for(const pattern of [0,1,2]){
    let s={...newSheet(kind,edge),pattern,angle:pattern*45},trim=false
    const stages=[]
    for(let n=0;s.phase!=='done'&&n<12;n++){
     stages.push(s.phase)
     assert.equal(sealOf(s),null)
     if(s.phase!=='cure')reject(s,confirm(s))
     for(const p of [null,{}, {x:Infinity,y:0},{x:-1,y:.5},{x:NaN,y:.6}])reject(s,trace(s,[p]))
     for(const p of [null,{}, {...move,x:Infinity}, {...move,y:103}, {...move,x:-26}, {...move,startX:260,x:64}, {...move,x:69}])reject(s,prep(s,p))
     if(trayPhases.has(s.phase)){
      reject(s,trace(s,[center,{x:.22,y:.42}]))
      if(s.phase==='soak'){
       reject(s,prep(s,{...dip,duration:holdTime-1}));reject(s,prep(s,move))
      }else reject(s,prep(s,dip))
      trim||=s.phase==='trim'
      s=prep(s,s.phase==='soak'?dip:move)
     }else if(s.phase==='place'){
      for(const p of [{x:.05,y:.17},{x:.92,y:.99},{x:.5,y:.06}]){
       const bad=trace(s,[p]);reject(bad,confirm(bad))
      }
      s=confirm(trace(s,[{x,y:kind==='gel'?.94:.68}]))
     }else if(s.phase==='cure'){
      reject(s,trace(s,[center]))
      s=confirm(s)
     }else{
      const spots=targets(s)
      assert.ok(spots.length)
      const bad=trace(s,Array(36).fill(spots[0]))
      assert.equal(bad.phase,s.phase);refused++
      if(s.phase==='press'){
       reject(s,trace(s,[spots[0],{x,y:spots[0].y}]))
       reject(s,trace(s,[{x,y:spots[0].y},null,spots[0]]))
       const prev=s
       for(const t of spots)s=trace(s,[{x,y:t.y},t])
       assert.notEqual(prev.phase,s.phase)
      }else{
       const preview=trace(s,spots,false)
       assert.equal(preview.phase,s.phase)
       assert.equal(s.covered,0)
       s=trace(s,spots)
      }
     }
    }
    assert.equal(s.phase,'done')
    const need=kind==='gel'||kind==='sticker'&&x!==.5
    assert.equal(trim,need)
    assert.deepEqual(stages,paths[kind].filter(p=>p!=='done'&&(p!=='trim'||need)))
    reject(s,trace(s,[center]));reject(s,confirm(s));reject(s,prep(s,move))
    const seal=sealOf(s)
    assert.equal(seal.kind,kind);assert.equal(seal.pattern,pattern);assert(!('phase' in seal))
    // The sticker is a picture of its own. The drawing below is never touched.
    const list=[seal],film=sealLayer(list,1),rgba=film.getContext('2d').getImageData(0,0,512,896).data
    let n=0;for(let i=3;i<rgba.length;i+=4)n+=rgba[i]>200
    assert(n>2000);assert.equal(sealLayer(list,1),film)
    const optics=sealedOptics(under.optics,list,1)
    assert(optics.ink.some((v,i)=>i%4===3&&v===0));assert(under.optics.ink.every((v,i)=>i%4!==3||v===129))
    if(!routes){
     releaseSealCache()
     const next=sealLayer(list,1)
     assert.notEqual(next,film)
     assert.deepEqual(next.getContext('2d').getImageData(0,0,512,896).data,rgba)
     assert.deepEqual(sealedOptics(under.optics,list,1).ink,optics.ink)
    }
    ++routes
   }
  }
 }
}
assert.deepEqual(hp,under.heightMap)
assert.deepEqual(pixels,c.getImageData(0,0,512,896).data)
console.log({routes,refused})

const soft={...newSheet('gel'),x:.5,y:.92,phase:'press'}
const pressed=trace(soft,[{x:.5,y:.46},{x:.17,y:.46}])
assert(previewLift(soft,.17,.46)>0)
assert.equal(previewLift(pressed,.17,.46),0)
assert(previewLift(pressed,.83,.46)>0)
assert.equal(previewLift({...soft,phase:'done'},.17,.46),0)
const bath=prep(newSheet('water'),move)
assert.equal(prep(bath,{...dip,interrupted:true}),bath)
assert.equal(prep(soft,{...move,x:600}),soft)
// Exercise the actual tray and nail controllers without a browser.
globalThis.Option=class{constructor(text,value){Object.assign(this,{text,value})}}
const elements={}
const get=k=>elements[k]??={classList:{toggle(){},remove(){}},selectedIndex:1,add(){},parentElement:{},labels:[{}],nextElementSibling:{},append(){},replaceChildren(){}}
document.getElementById=get;document.addEventListener=()=>{}
globalThis.window={addEventListener(){}}
globalThis.requestAnimationFrame=()=>1
globalThis.cancelAnimationFrame=()=>{}
const table=elements.sealTray=createCanvas(640,184)
table.getBoundingClientRect=()=>({width:320,height:92,left:0,top:0})
const surface=createCanvas(512,896)
surface.getContext('2d').drawImage(under,0,0)
// Paint over a sticker hides it there, an eraser takes it away, and what is left
// of a covered sticker is nothing at all.
{
 const count=(list,ratio=1)=>{const d=sealLayer(list,ratio).getContext('2d').getImageData(0,0,512,896).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>60;return n}
 const list=motifs.map((_,pattern)=>({kind:'water',pattern,x:.5,y:.5,angle:0,size:1}))
 for(const s of list){assert(count([s])>1500,motifs[s.pattern]);assert(count([{...s,size:.5}])<count([s])/2)}
 const heart=[list[5]],whole=count(heart),half=createCanvas(512,896),h=half.getContext('2d')
 h.fillStyle='#fff';h.fillRect(0,0,240,896)
 const hole=changedPaint(null,half),cut=cutSeals(heart,1,hole)
 assert(cut[0].cut&&!heart[0].cut);assert(count(cut)<whole*.75&&count(cut)>whole*.2)
 h.fillRect(0,0,512,896);assert.equal(cutSeals(cut,1,changedPaint(null,half)).length,0)
 const erased=createCanvas(512,896);assert.equal(cutSeals(heart,1,changedPaint(half,erased)).length,0)
 assert.equal(cutSeals(heart,1,changedPaint(half,half)).length,1)
 // A drawing of the same colour still covers when it adds thickness.
 half.heightMap=new Uint16Array(256*448);const again=createCanvas(512,896);again.getContext('2d').drawImage(half,0,0);again.heightMap=new Uint16Array(256*448).fill(200)
 assert.equal(cutSeals(heart,1,changedPaint(half,again)).length,0)
 const view=createCanvas(512,896);overStroke(view.getContext('2d'),heart,1);const shown=view.getContext('2d').getImageData(256,470,1,1).data;assert(shown[3]>200&&shown[0]>shown[1]+60)
 // A tint changes the hue and keeps the outline.
 const blue=[{...heart[0],color:'#52b2b6'}];assert(Math.abs(count(blue)-whole)<whole*.02)
 const px=sealLayer(blue,1).getContext('2d').getImageData(256,470,1,1).data;assert(px[2]>px[0])
 // The upper one is found first, a whole sheet never by touch.
 const two=[{...heart[0],x:.4},{...heart[0],x:.55}]
 assert.equal(hitSeal(two,1,{x:.48,y:.5}),1);assert.equal(hitSeal(two,1,{x:.2,y:.5}),0);assert.equal(hitSeal(two,1,{x:.5,y:.8}),-1)
 assert.equal(hitSeal([{kind:'gel',pattern:0,x:.5,y:.93,edge:0,angle:0}],1,{x:.5,y:.5}),-1)
 // On a long nail the picture is stretched, so the motif is drawn flatter.
 assert(count(heart,.5)<count(heart)*.6)
}
let saves=0,result=null,cures=0,seals=[],barText=null,undone=''
const clicks={},item={layer:under,get seals(){return seals}}
const ui=transfers({target:()=>'R0表',label:()=>'右親指',ready:()=>true,work:()=>item,put(v){seals=result=v},plain:()=>{const a=createCanvas(512,896);a.getContext('2d').drawImage(under,0,0);return a},ratio:()=>1,bar(v){barText=v},undoNote(v){undone=v},solo:()=>({geometry:{attributes:{uv:{getY:()=>0}}},material:{map:{image:surface}}}),render(){},front(){},turn(){},save(){saves++},cure(){cures++},on(){},click(id,f){clicks[id]=f},note(){}})
function tray(p,cancel=false){
 table.onpointerdown({pointerId:1,button:0,clientX:p.startX,clientY:p.startY})
 const e={pointerId:1,clientX:p.x,clientY:p.y}
 table.onpointermove(e)
 if(cancel)table.onpointercancel(e)
 else table.onpointerup(e)
}
function stroke(points,cancel=false){
 const str={}
 for(const p of points)ui.touch(str,p)
 if(cancel)ui.cancel()
 else ui.finish(str)
}
function current(){return get('sealCount').textContent}
// The quick way: one press per sheet, in one undo, and nothing over the edge.
ui.open();assert(ui.quick())
for(let k=0;k<motifs.length+3;k++)for(const p of [{x:.5,y:.5},{x:.03,y:.97},{x:.97,y:.05}]){
 seals=[];clicks.sealCards(k)
 const count=saves,cure=cures;result=null
 stroke([{x:.5,y:.5}],true);assert.equal(saves,count);assert.equal(result,null)
 stroke([{x:.5,y:.5},p]);assert.equal(saves,count+1);assert.equal(cures,cure+1);assert.equal(result.length,1)
 const s=result[0];assert.equal(s.kind,k<motifs.length?'water':'gel');assert(s.x>=0&&s.x<=1&&s.y>=0&&s.y<=1);assert(barText.endsWith('1/1'))
}
// A sticker on the nail is chosen by touch, moved, changed, doubled and taken off.
seals=[];clicks.sealCards(5);stroke([{x:.5,y:.3}]);clicks.sealCards(3);stroke([{x:.5,y:.75}])
assert.equal(seals.length,2);assert.equal(ui.focus().pattern,3)
{const n=saves,was=seals;stroke([{x:.5,y:.3}]);assert.equal(saves,n);assert.equal(seals,was);assert.equal(ui.focus().pattern,5)}
{const n=saves;stroke([{x:.52,y:.31},{x:.62,y:.41}]);assert.equal(saves,n+1);assert(Math.abs(seals[0].x-.6)<1e-9&&Math.abs(seals[0].y-.4)<1e-9);assert.equal(seals[1].y,.75)}
{const n=saves,before=seals;get('sealSize').value=1.6;get('sealSize').oninput();get('sealSize').value=1.8;get('sealSize').oninput();assert.equal(saves,n);assert.equal(seals,before);get('sealSize').onchange();assert.equal(saves,n+1);assert.equal(seals[0].size,1.8);assert.equal(before[0].size,1)}
get('sealAngle').value=30;get('sealAngle').oninput();get('sealAngle').onchange();assert.equal(seals[0].angle,30)
const partialCut=createCanvas(256,448)
partialCut.getContext('2d').fillRect(128,0,128,448)
seals=[{...seals[0],cut:partialCut},seals[1]]
get('trimOpacity').value=45;get('trimOpacity').oninput();get('trimOpacity').onchange()
assert.equal(seals[0].cut,partialCut)
clicks.sealHue(1);assert.match(seals[0].color,/^#/);clicks.sealHue(0);assert.equal(seals[0].color,null)
assert.equal(seals[0].cut,partialCut)
ui.double();assert.equal(seals.length,3);assert.equal(seals[2].size,1.8);assert.notEqual(seals[2].y,seals[0].y)
ui.take();assert.equal(seals.length,2);assert.match(undone,/ハート/);assert.equal(barText,null)
{const n=saves;ui.take();assert.equal(saves,n)}
item.layer={reserve:true};{const n=saves;stroke([{x:.2,y:.5}]);assert.equal(saves,n);assert.equal(seals.length,2)};item.layer=under
get('sealClear').onclick();assert.equal(seals.length,0);assert.match(undone,/2枚/)
get('sealType').value='water';clicks.sealWay(1);assert(!ui.quick())
for(const kind of ['water','sticker','gel']){
 const count=saves
 get('sealType').value=kind
 ui.open()
 const before=current()
 tray(move,true);assert.equal(current(),before)
 tray(move)
 if(kind==='water'){
  const cut=current();tray(dip)
  assert.equal(current(),cut)
  const old=globalThis.performance
  let stamp=1
  globalThis.performance={now:()=>stamp}
  table.onpointerdown({pointerId:2,button:0,clientX:86,clientY:46})
  stamp+=holdTime
  table.onpointerup({pointerId:2,clientX:86,clientY:46})
  globalThis.performance=old
  tray(move)
 }
 const p={x:kind==='sticker'?.15:.5,y:kind==='gel'?.91:.52}
 assert(get('sealNext').disabled)
 stroke([p],true);assert(get('sealNext').disabled)
 stroke([p]);assert(!get('sealNext').disabled)
 assert.equal(saves,count)
 get('sealNext').onclick()
 for(const phase of paths[kind].slice(paths[kind].indexOf('place')+1,-2)){
  const id=current(),q={...newSheet(kind),phase,...p}
  if(phase==='trim')tray(move)
  else if(phase==='press')for(const t of targets(q))stroke([{x:p.x,y:t.y},t])
  else stroke(targets(q))
  assert.notEqual(current(),id)
 }
 assert.equal(saves,count)
 get('sealNext').onclick()
 get('sealNext').onclick()
 assert.equal(saves,count+1)
 assert.equal(result.length,1);assert.equal(result[0].kind,kind);seals=[]
 ui.close();assert(!ui.active())
}
console.log('Tray cancellation, nail cancellation, pressed edges, top coats and one commit per sheet passed')
