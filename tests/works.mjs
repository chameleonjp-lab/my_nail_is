import assert from 'node:assert/strict'
import {pack,unpack,library,nextName} from '../src/works.mjs'
// A canvas stands in for the browser one. Its picture is a string.
const canvas=(picture,props={})=>Object.assign(Object.defineProperty({width:512,height:896},'getContext',{value(){},enumerable:false}),{picture},props)
const image=async c=>'png:'+c.picture,draw=async(blob,w,h)=>canvas(blob.slice(4),{width:w,height:h})
const relief=Uint16Array.from({length:256*448},(_,i)=>i%7),noise=new Uint8Array(12).fill(3)
const under=canvas('under',{heightMap:relief})
const layer=canvas('layer',{heightMap:relief,optics:{ink:new Uint8Array(5000).fill(9),field:noise,wet:4},wet:{base:under,rgba:new Uint8ClampedArray(8000)},mask:canvas('scratch'),progress:{id:27,done:true,ref:undefined}})
const sel={R:[{j:1,E:7,hex:'#fff',layer,parts:[{u:.5,v:.4}],natural:{layer:under}},{j:2,layer,file:new Float32Array(49).fill(.5)}],L:[{layer:null}]}
let encoded=0
const count=c=>{encoded++;return image(c)}
const stored=structuredClone(await pack(sel,count))
assert.equal(encoded,2,'a layer shared by fingers is encoded once, scratch canvases never')
await pack({R:[{layer}],L:[]},count);assert.equal(encoded,2,'an unchanged layer is not encoded again')
const back=await unpack(stored,draw)
assert.equal(back.R[0].layer,back.R[1].layer,'fingers share the layer again')
assert.equal(back.R[0].natural.layer,back.R[0].layer.wet.base)
assert.equal(back.R[0].layer.picture,'layer');assert.equal(back.R[0].layer.mask,undefined)
assert.deepEqual(back.R[0].layer.heightMap,relief);assert.ok(back.R[0].layer.wet.rgba instanceof Uint8ClampedArray)
assert.deepEqual(back.R[0].layer.optics.field,noise);assert.equal(back.R[0].layer.optics.wet,4)
assert.deepEqual(back.R[1].file,sel.R[1].file);assert.deepEqual(back.R[0].parts,sel.R[0].parts)
assert.equal(back.R[0].layer.progress.done,true);assert.equal(back.L[0].layer,null)
assert.equal(typeof back.R[0].layer.getContext,'function')
// Without browser storage the list still works until the page closes.
const lib=library(undefined)
assert.equal(await lib.lasting(),false)
await lib.write({id:'a',name:'作品 1',updated:1},stored);await lib.write({id:'b',name:'夏',updated:2},stored)
assert.deepEqual((await lib.list()).map(w=>w.id),['b','a'],'newest first')
await lib.patch('a',{name:'春'});await lib.patch('a',{thumb:'old'},99)
assert.deepEqual((await lib.list()).find(w=>w.id==='a'),{id:'a',name:'春',updated:1},'a late picture is dropped')
await lib.copy('a',{id:'c',name:'写し',updated:3});assert.equal((await lib.read('c')).sel,stored)
await assert.rejects(lib.copy('zz',{id:'d'}))
await lib.remove('a');assert.equal(await lib.read('a'),undefined);assert.equal((await lib.list()).length,2)
assert.equal(nextName([]),'作品 1');assert.equal(nextName([{name:'作品 4'},{name:'夏'}]),'作品 5')

// Binary image payloads survive WebKit stores that reject Blob/File. Old Blob
// records still decode through the same canvas and thumbnail readers.
const pixels=Uint8Array.of(9,74,36,15,193,57)
const png=new Blob([pixels],{type:'image/png'})
const baked=await pack(canvas('picture'),async()=>png)
assert(baked.$canvas instanceof Uint8Array)
for(const data of [baked,{...baked,$canvas:png}]){
 const opened=await unpack(structuredClone(data),async image=>{
  assert.equal(image.type,'image/png')
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()),pixels)
  return canvas('decoded')
 })
 assert.equal(opened.picture,'picture')
}
const preview=new Blob([pixels],{type:'image/jpeg'})
await lib.patch('b',{thumb:preview})
const row=(await lib.list()).find(w=>w.id==='b')
assert.equal(row.thumb.type,'image/jpeg')
assert.deepEqual(new Uint8Array(await row.thumb.arrayBuffer()),pixels)
await lib.write(row,stored)
assert.equal((await lib.list()).find(w=>w.id==='b').thumb.type,'image/jpeg')

// A delayed codec must not start ten full-size images at once. Repeated
// references to a shared layer still encode and decode only once.
const layers=Array.from({length:10},(_,i)=>canvas(String(i)))
layers.push(layers[0])
let active=0,peak=0,calls=0
const delay=callback=>async(...args)=>{
 calls++;active++;peak=Math.max(peak,active)
 await new Promise(ok=>setImmediate(ok))
 active--;return callback(...args)
}
const data=await pack(layers,delay(image))
console.log('Concurrent layer encodes',peak)
assert.ok(peak<=2);assert.equal(calls,10)
calls=peak=0
const reopened=await unpack(structuredClone(data),delay(draw))
console.log('Concurrent layer decodes',peak)
assert.ok(peak<=2);assert.equal(calls,10)
assert.deepEqual(reopened.map(c=>c.picture),layers.map(c=>c.picture))
assert.equal(reopened[0],reopened.at(-1))
const broken=canvas('retry')
await assert.rejects(pack(broken,async()=>{throw Error('interrupted')}),/interrupted/)
assert.equal((await pack(broken,image)).$canvas,'png:retry')
const [savedWork,metadata]=await lib.readWork('b')
assert.deepEqual(savedWork,await lib.read('b'))
assert.equal(metadata.name,'夏')
assert.deepEqual(metadata.thumb,pixels)
