import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {captureChange,attachStroke,strokeItem,rebuild,raster,coveredSeals,revealSeals,mirrorStrokes,overlaySample,recolorStrokes,recolorPowder} from '../src/layers.mjs'
import {transferDesign} from '../src/partial-copy.mjs'
import {optical} from '../src/optics.js'
import {settingTransform} from '../src/ornament-group.mjs'
import {pack,unpack} from '../src/works.mjs'
globalThis.document={createElement:tag=>{assert.equal(tag,'canvas');return createCanvas(1,1)}}
const W=256,H=448,mark=(x,y,w,h,color)=>{
 const mask=new Uint8Array(W*H)
 for(let j=y;j<y+h;j++)mask.fill(255,j*W+x,j*W+x+w)
 return strokeItem({mask,name:'細筆',color})
}
const lower=mark(50,190,150,9,'#ff0000'),top=mark(102,158,8,84,'#0000ff')
assert.equal(lower.alpha.length,150*9)
assert.equal(strokeItem({mask:new Uint8Array(W*H)}),null)
let stack={base:null,items:[lower,top]}
const canvas=()=>createCanvas(512,896)
const data=(a,x,y)=>Array.from(a.getContext('2d').getImageData(x,y,1,1).data)
let preview=rebuild({strokes:stack},stack.items)
assert.deepEqual(data(preview,150,390),[255,0,0,255])
assert.deepEqual(data(preview,210,390),[0,0,255,255])
const old=preview
for(let i=0;i<31;i++){
 const next=canvas()
 attachStroke(next,preview,mark(8+i,5+i,2,3,'#ffaa00'))
 preview=next
}
assert.equal(preview.strokes.items.length,33)
// Native canvas encoding is tested separately. Exercise the same metadata
// path used when reopening a saved work, without relying on a disk fixture.
const encoded=await pack(preview.strokes,()=>{throw Error('unexpected image')})
const restored=await unpack(encoded,()=>{throw Error('unexpected image')})
const reopened=rebuild({strokes:restored},restored.items)
const retinted=recolorStrokes(reopened,'#ff0000','#00aa00')
assert.deepEqual(data(retinted,150,390),[0,170,0,255])
assert.deepEqual(data(retinted,210,390),[0,0,255,255])
assert.deepEqual(data(old,150,390),[255,0,0,255])
assert.equal(raster({...lower,dx:5,dy:3}).alpha[W*193+54],0)
assert.equal(raster({...lower,dx:5,dy:3}).alpha[W*193+55],255)
assert.equal(raster({...top,grow:2}).alpha[W*180+100],255)
assert.equal(raster({...top,grow:-2}).alpha[W*180+102],0)
const twice=mirrorStrokes(mirrorStrokes(stack,a=>a),a=>a)
assert.deepEqual(raster(twice.items[0]).alpha,raster(lower).alpha)
const stickers=[{kind:'foil',x:.3,y:.5}],covered=coveredSeals(stickers,old,null,lower)
assert.equal(covered.length,1)
assert.equal(stickers[0].surfaceCut,undefined)
assert.equal(data(covered[0].surfaceCut,100,192)[3],255)
const moved=coveredSeals(covered,{strokes:{items:[{...lower,dy:30},top]}})
assert.equal(data(moved[0].surfaceCut,100,192)[3],0)
assert.equal(data(moved[0].surfaceCut,100,222)[3],255)
assert.deepEqual(revealSeals(moved),stickers)
const overlay=overlaySample(old,canvas())
assert.equal(old.strokes.items.length,2)
assert.equal(overlay.strokes.items.length,3)
assert.deepEqual(data(overlay,150,390),[255,0,0,255])
const grain=canvas(),field=new Uint8Array([1,2,3,4])
grain.optics={field,powders:[{tool:'glitter',seed:42,color:'#ff0000',color2:'#aa00ff'}]}
const silver=recolorPowder(grain,'#ff0000','#e0e0e0')
assert.equal(silver.optics.powders[0].seed,42)
assert.equal(silver.optics.powders[0].color,'#e0e0e0')
assert.equal(silver.optics.powders[0].color2,'#aa00ff')
assert.equal(grain.optics.powders[0].color,'#ff0000')
assert.equal(silver.optics.field,field)
const pieces=[{u:.2,v:.3,size:3,angle:5},{u:.2,v:.3,size:1,angle:12,over:0,mountAt:{radius:41,angle:-40}},{u:.7,v:.7,size:1,angle:0}]
const move=(action,step)=>settingTransform(pieces,[1,2],action,[10,20],step)
const copy=move('copy',[.5,0]).parts
assert.equal(copy.length,6)
assert.equal(copy[4].over,3)
assert.equal(copy[4].mountAt.angle,-40)
assert.equal(copy[3].u,copy[4].u)
assert.equal(move('mirror').parts[1].mountAt.angle,40)
assert.equal(move('up',10).parts,undefined)
assert.equal(move('circle').parts[0].u,move('circle').parts[1].u)
assert.equal(pieces[1].mountAt.angle,-40)
assert.equal(settingTransform([{...pieces[0],lattice:true}],[0],'up',[10,20]).parts,undefined)
console.log('Editable marks, masks, sample overlay, optics and linked groups passed')

// The mask used for occlusion cannot outlive the paint it refers to.
const sample=canvas()
sample.getContext('2d').fillRect(0,0,300,650)
const stamp=overlaySample(null,sample)
assert.notEqual(stamp,sample)
assert.equal(stamp.strokes.items[0].stamp,sample)
assert.equal(rebuild(stamp,[]),null)
const hiddenBySample=coveredSeals(stickers,stamp,null,stamp.strokes.items[0])
assert.equal(data(hiddenBySample[0].surfaceCut,100,192)[3],255)
const clear={cap:true},painted={cap:true,layer:stamp,seals:hiddenBySample}
const spec={W:10,L:12}
for(const [source,target,keys] of [[painted,clear,['seals']],[clear,painted,['ink']]]){
 const transferred=transferDesign(source,target,spec,spec,keys)
 assert.deepEqual(transferred.seals,stickers)
 assert.equal(data(hiddenBySample[0].surfaceCut,100,192)[3],255)
}
const both=transferDesign(painted,clear,spec,spec,['ink','seals'])
assert.equal(data(both.seals[0].surfaceCut,100,192)[3],255)
const dormant=rebuild(old,[{...lower,hidden:true},top])
assert.equal(recolorStrokes(dormant,'#ff0000','#aaaaaa'),dormant)

// A powder recolor or band adjustment cannot recreate a cut from a hidden stroke.
const origin=canvas(),gold={tool:'glitter',color:'#ffcc11',color2:'#eeeedd',seed:43,powder:{zone:'all',count:87}}
const wet=optical(null,'coat',{kind:'magnet',color:'#802937'})
origin.optics=optical(optical(optical(wet,'magnet',{x:245,y:400,distance:2}),'cure'),'powder',gold)
const inked=rebuild({strokes:{base:origin}},[lower,top])
const cell=4*(37+128*96)+3
assert.equal(inked.optics.ink[cell],0)
for(const [op,params] of [['changePowder',{tool:'glitter',index:0,color:'#d0d0d0'}],['band',{band:{profile:'line',width:1.1,strength:.9}}],['powder',gold],['removePowder',{index:0}]]){
 const coat=canvas()
 coat.getContext('2d').drawImage(inked,0,0)
 coat.optics=optical(inked.optics,op,params)
 assert.notEqual(coat.optics,inked.optics)
 captureChange(inked,coat)
 const after=rebuild(coat,[{...lower,hidden:true},top,coat.strokes.items.at(-1)])
 assert.equal(after.optics.ink[cell],origin.optics.ink[cell],op+' resurrected an old paint mask')
 assert.deepEqual(after.optics.band,coat.optics.band)
 assert.deepEqual(after.optics.powders.filter(q=>q.tool),coat.optics.powders.filter(q=>q.tool))
 if(op!=='removePowder')assert.equal(after.optics.powders.find(q=>q.cut).cut[W*192+75],0)
}
console.log('PASS separate paint, powder and band masks, sticker transfer, hidden strokes and isolated overlay')
