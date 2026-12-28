import assert from 'node:assert/strict'
import {library,variantName} from '../src/works.mjs'
import {archiveFile,readArchive,cursorInfo} from '../src/archives.mjs'
const temporary=library({open(){throw Error('storage refused')}})
assert.equal(await temporary.lasting(),false)
assert.equal(await temporary.retry(),false)
const make=()=>Array.from({length:5},(_,j)=>({j,E:7,art:0,cap:true,hex:'#ff9277'}))
const base={R:make(),L:make()}
base.R[3].back={hex:'#2288ee'}
base.L[0].file=new Float32Array([.125,.625,.75])
const copy=()=>({L:base.L.map(n=>({...n})),R:base.R.map(n=>({...n}))})
const meta={id:'1',name:'赤いリース',updated:2}
await temporary.write(meta,base)
const [old,m]=await temporary.readWork(meta.id)
const right=copy(),left=copy()
right.R[3].hex='#443322'
left.L[1].hex='#2299ff'
const [a,b]=await Promise.all([temporary.commit({...m},right,m),temporary.commit({...m},left,m)])
assert.equal(a.forked,false)
assert.equal(b.forked,true)
assert.deepEqual(b.diff,['R3','L1'])
assert.notEqual(a.meta.id,b.meta.id)
assert.deepEqual((await temporary.read(a.meta.id)).sel,right)
assert.deepEqual((await temporary.read(b.meta.id)).sel,left)
assert.deepEqual((await temporary.read('legacy:1')).sel,old.sel)
assert.equal(await temporary.hasLegacy('1'),true)
assert.equal(await temporary.patch('1',{thumb:'stale'},m.updated),false)
await temporary.patch('1',{name:'変更後'},null,a.meta)
const collision=await temporary.commit({...a.meta},left,a.meta)
assert.equal(collision.forked,true)
assert.equal((await temporary.readWork('1'))[1].name,'変更後')
await assert.rejects(temporary.remove('1',a.meta))
const removed=await temporary.remove(b.meta.id,b.meta)
assert.equal(await temporary.read(b.meta.id),undefined)
const deletion=await temporary.commit({...b.meta},left,b.meta)
assert.equal(deletion.forked,true)
assert.notEqual(deletion.meta.id,b.meta.id)
await temporary.importMany([removed])
assert.deepEqual((await temporary.read(b.meta.id)).sel,left)
await assert.rejects(temporary.importMany([{...removed,meta:{id:'first'}},removed]))
assert.equal(await temporary.read('first'),undefined,'a rejected batch leaves no partial import')
assert.equal(variantName('花'.repeat(30),'000001').length,30)
assert.notEqual(variantName('花'.repeat(30),'000001'),variantName('花'.repeat(30),'000002'))
assert.equal(cursorInfo(undefined,'L').all,false)
assert.equal(cursorInfo({id:20}).id,1)
let cases=0
for(const side of ['R','L'])for(const id of [0,1,2,3,4])for(const tab of [1,2,3,4,5,6])for(const under of [true,false]){
 const value=cursorInfo({side,id,tab,under,tool:3,zoom:4,group:['R3','L0','R3','Q4']})
 assert.deepEqual([value.side,value.id,value.tab,value.under,value.tool,value.zoom,value.all],[side,id,tab,under,3,4,false])
 assert.deepEqual(value.group,['R3','L0'])
 cases++
}
const name=()=>String(++cases)
const example={name:'試作・青',side:'L',id:'x',cursor:cursorInfo({side:'L',id:4,zoom:3,tab:2}),sheetMemo:'春の花',swatches:[{name:'青',color:'#1177dd'}],reference:'do not include'}
const file=await archiveFile([{meta:example,sel:base},{meta,sel:right}])
const restored=await readArchive(file,name)
assert.equal(restored.length,2)
assert.deepEqual(restored[0].sel,base)
assert.equal(restored[0].meta.reference,undefined)
assert.equal(restored[0].meta.sheetMemo,example.sheetMemo)
assert.deepEqual(restored[0].meta.swatches,example.swatches)
assert.deepEqual(restored[0].meta.cursor,example.cursor)
assert.notEqual(restored[0].meta.id,'x')
await temporary.importMany(restored)
assert.deepEqual((await temporary.read(restored[1].meta.id)).sel,right)
const bytes=new Uint8Array(await file.arrayBuffer())
bytes[bytes.length-1]^=127
await assert.rejects(readArchive(new Blob([bytes]),name))
await assert.rejects(readArchive(file.slice(0,file.size-1),name))
await assert.rejects(readArchive(await archiveFile([{meta,sel:{R:[],L:[]}}]),name))
await assert.rejects(readArchive(await archiveFile([{meta,sel:{R:make(),L:[{...base.L[0],j:55},...base.L.slice(1)]}}]),name))
console.log('PASS storage, conflict forks, delete undo, cursor, single/batch archive')
