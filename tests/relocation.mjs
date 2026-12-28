// Test the real rack, mesh and persistence without a renderer.
import assert from 'node:assert/strict'
import * as T from 'three'
import {shape} from '../src/forms.mjs'
import {rack} from '../src/accessories.js'
import {collision,decorateNail} from '../src/jewels.js'
import {changePart} from '../src/mounting.js'
import {pack,unpack} from '../src/works.mjs'
import R from '../dist/R.json' with {type:'json'}

const {v,uv,f}=shape(R[0],3,7)
const geometry=new T.BufferGeometry()
geometry.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));geometry.scale(.001,.001,.001)
geometry.setIndex(f.flat());geometry.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));geometry.computeVertexNormals()
const nail=new T.Mesh(geometry,new T.MeshBasicMaterial())
const nodes={},$=id=>nodes[id]??={
 style:{},parentNode:{},parentElement:{},nextElementSibling:{},
 before(el){this.previousElementSibling=el},after(){},add(){},append(){},replaceChildren(){},querySelectorAll(){return []},
 showModal(){this.open=true},close(){this.open=false}
}
const parts=()=>nail.children.filter(m=>m.userData.jewel)
const clash=items=>collision(geometry,items)
let records=[],writes=0
const save=items=>{assert.equal(clash(items),'');writes++;records=items;decorateNail(nail,items)}
const OldOption=globalThis.Option,oldDocument=globalThis.document
globalThis.document={createElement:()=>({append(){}})}
globalThis.Option=class{}
const tools=rack({$,list(){},buttons:()=>[],on(){},items:()=>records,save,mesh:()=>nail,redraw(){},note:assert.fail,undoNote(){},
 clash,span:()=>[R[0].W,R[0].L+7],ready:()=>true,under:()=>false,aimBar(){}})
tools.aimAt(.50,.45);tools.put()
assert.equal(writes,1)
const first=records
tools.aimAt(.51,.45);tools.put()
assert.ok($('jShift').open);assert.equal(parts().length,2)
assert.equal(records,first);assert.equal(writes,1)
$('jShiftCancel').onclick()
assert.ok(!$('jShift').open);assert.equal(parts().length,1);assert.equal(writes,1)
tools.put()
const target=parts()[1].position.clone()
$('jShiftAccept').onclick()
assert.equal(writes,2);assert.ok(parts()[1].position.equals(target))
tools.put();assert.equal(writes,3,'the next previewed location needs only one tap')

// A move of the upper piece previews and commits both members together.
records=[first[0],{...first[0],over:0,size:1},{...first[0],u:.5,v:.8}]
decorateNail(nail,records)
const move=()=>tools.finish({mark:true,moving:1,parts:changePart(records,1,{u:.5,v:.78}),prior:1})
move()
assert.ok($('jShift').open);assert.equal(writes,3)
$('jShift').oncancel({preventDefault(){}})
assert.equal(writes,3);assert.equal(records[1].v,.45)
move()
const preview=parts().map(n=>n.position.clone())
$('jShiftAccept').onclick();assert.equal(writes,4)
const restored=await unpack(structuredClone(await pack(records)))
assert.equal(restored[1].over,0);assert.equal(restored[1].u,restored[0].u);assert.equal(restored[1].v,restored[0].v)
decorateNail(nail,restored)
assert.deepEqual(parts().map(p=>p.position),preview)

// The row is only a preview until explicitly fixed. Cancelling an individual
// release must preserve all the joints and the undo boundary.
assert.equal($('jStackRow').previousElementSibling.id,'jMountTools')
records=[{...first[0],kind:7,size:4.5}]
decorateNail(nail,records);tools.reset();tools.refresh()
$('jNext').onclick();$('jStack').onclick();$('jRim').onclick()
assert.equal(writes,4)
assert.equal(nail.children.filter(m=>m.userData.phantom).length,12)
$('jMount').onclick()
assert.equal(writes,5);assert.equal(parts().length,13)
assert.equal(records.filter(p=>p.over===0).length,12)
const assembled=records
$('jDetach').onclick()
assert.ok($('jShift').open)
$('jShiftCancel').onclick()
assert.equal(records,assembled);assert.equal(writes,5)
$('jDetach').onclick();$('jShiftAccept').onclick()
assert.equal(writes,6);assert.equal(parts().length,13)
assert.equal(records.filter(p=>p.over===0).length,11)

if(OldOption)globalThis.Option=OldOption
else delete globalThis.Option
if(oldDocument)globalThis.document=oldDocument
else delete globalThis.document

