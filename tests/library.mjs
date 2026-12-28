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
// A name/favorite change is not a design migration. Force a readback failure
// after the new record is staged and check that the old work stays readable.
const legacy=library({open(){throw Error('unavailable')}})
await legacy.write(meta,base)
await legacy.patch('1',{favorite:true},null,meta)
const [,starred]=await legacy.readWork('1')
assert(starred.rev)
const failed={get R(){throw Error('write interrupted')},L:left.L}
await assert.rejects(legacy.commit(starred,failed,starred))
assert.deepEqual((await legacy.read('1')).sel,base)
assert.equal((await legacy.read('1')).v,1)
assert.equal(await legacy.hasLegacy('1'),false)
const upgraded=await legacy.commit(starred,left,starred)
assert.equal(upgraded.forked,false)
assert.equal(await legacy.hasLegacy('1'),true,'marking an old work as a favorite must not bypass migration')
const undoLegacy=await legacy.remove('1',upgraded.meta)
assert.equal(await legacy.hasLegacy('1'),false)
await legacy.importMany([undoLegacy])
assert.equal(await legacy.hasLegacy('1'),true,'undo restores the original as well as the edited work')
assert.deepEqual((await legacy.read('legacy:1')).sel,base)
await assert.rejects(legacy.write(meta,base))
await assert.rejects(legacy.write({...meta,id:'legacy:1'},left))
assert.deepEqual((await legacy.read('1')).sel,left)
assert.equal((await legacy.readWork('1'))[1].favorite,true)
assert.equal((await legacy.read('1')).v,2)
await legacy.write({...meta,id:'untouched'},base)
const untouched=await legacy.remove('untouched')
await legacy.importMany([untouched])
assert.equal((await legacy.read('untouched')).v,1,'undo keeps unedited old works in their original format')
const [,newView]=await legacy.readWork('untouched')
await legacy.commit(newView,copy(),newView)
assert.equal(await legacy.hasLegacy('untouched'),true)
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
const drawing={flow:24,force:80,angle:74,fileAngle:38,grit:'.022',eta:'22.76',steady:'.8',mirror:'6',where:'under',tidy:false,taper:true}
assert.deepEqual(cursorInfo({drawing:{...drawing,extra:'ignore'}}).drawing,drawing)
assert.equal(cursorInfo({drawing:{force:101,flow:-1,angle:0,eta:'99',steady:'bad',where:'bad',tidy:1}}).drawing,null)
const staleThumb=library({open(){throw Error('unavailable')}})
const stamp=await staleThumb.commit({...meta,side:'R'},base)
const time=stamp.meta.updated
assert.equal(await staleThumb.patch(meta.id,{side:'L',pictured:0,thumb:null},time),true)
assert.equal(await staleThumb.patch(meta.id,{thumb:new Uint8Array([1]),pictured:time},time,null,'R'),false)
assert.equal((await staleThumb.readWork(meta.id))[1].thumb,null)
assert.equal(await staleThumb.patch(meta.id,{thumb:new Uint8Array([2]),pictured:time},time,null,'L'),true)
base.R[3].back.label='夜の青'
const example={name:'試作・青',side:'L',id:'x',cursor:cursorInfo({side:'L',id:4,zoom:3,tab:2,drawing}),sheetMemo:'春の花',swatches:[{name:'青',color:'#1177dd'}],reference:'do not include'}
const file=await archiveFile([{meta:example,sel:base},{meta,sel:right}])
const restored=await readArchive(file,name)
assert.equal(restored.length,2)
assert.deepEqual(restored[0].sel,base)
assert.equal(restored[0].meta.reference,undefined)
assert.equal(restored[0].meta.sheetMemo,example.sheetMemo)
assert.deepEqual(restored[0].meta.swatches,example.swatches)
assert.deepEqual(restored[0].meta.cursor,example.cursor)
assert.deepEqual(restored[0].meta.cursor.drawing,drawing)
assert(restored[0].meta.hues.includes('夜の青'))
assert(restored[0].meta.hues.includes('#2288ee'))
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

// Each trash entry has its own deadline and keeps both independent copies.
const retention=library({open(){throw Error('temporary storage')}})
const ten={R:make(),L:make()}
for(const [i,nail] of [...ten.R,...ten.L].entries()){
 nail.hex='#34567'+i
 nail.back={hex:'#76543'+i}
 nail.parts=[{kind:i,u:.5,v:.5,size:1,color:'#ffffff'}]
}
const sakura=(await retention.commit({id:'s',name:'桜'},ten,null)).meta
const ume=(await retention.commit({id:'u',name:'梅'},right,null)).meta
await retention.remember(sakura)
await retention.rememberReset(sakura)
const reset=(await retention.commit(sakura,base,sakura)).meta
await assert.rejects(retention.rememberReset(sakura))
const realNow=Date.now
let now=realNow()
try{
 Date.now=()=>now
 const s=await retention.trash(reset)
 now+=30000
 const u=await retention.trash(ume)
 assert.deepEqual(await retention.list(),[])
 assert.equal((await retention.recent()).length,2)
 const first=await retention.restoreTrash(s)
 await assert.rejects(retention.restoreTrash(s))
 for(const kind of ['reset',true])assert.deepEqual((await retention.before(first.id,kind)).sel,ten)
 const second=await retention.restoreTrash(u)
 assert.deepEqual((await retention.read(second.id)).sel,right)
 const early=await retention.trash(first)
 now+=1000
 const late=await retention.trash(second)
 now+=59000
 await assert.rejects(retention.restoreTrash(early))
 assert.deepEqual(await retention.recent(),[late])
 assert.equal(await retention.read(first.id),undefined)
 assert.equal(await retention.hasBefore(first.id,'reset'),false)
 await retention.restoreTrash(late)
 assert.equal((await retention.list()).length,1)
}finally{Date.now=realNow}
console.log('PASS pre-reset checkpoint, mixed surfaces, independent deletion deadlines')
