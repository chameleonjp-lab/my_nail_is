// Exercise the real controls without redrawing both hands on every edit.
const {build}=require('esbuild')
const path=require('node:path')
require('./local.cjs').suite(async({p,assert})=>{
 const {outputFiles}=await build({bundle:true,write:false,stdin:{resolveDir:path.resolve(__dirname,'../../src'),contents:`
 import {curveTools} from './curve-tools.js'
 import {materialTools} from './material-tools.js'
 import {validCurves} from './curves.mjs'
 import {validMaterials} from './material-layers.mjs'
 const root=document.createElement('main')
 document.body.replaceChildren(root)
 const nail={curves:[{kind:'stroke',color:'#cc5544',width:4,smooth:72,soft:0,opacity:100,space:12,clip:'none',points:[[10,20,100],[40,60,100]]}]}
 let refresh
 const ctx={root,read:()=>nail,guide:()=>null,paintBase:()=>null,aspect:()=>.7,color:()=>'#aa7733',spec:()=>({}),
  notify:msg=>{throw Error(msg)},
  commit:change=>{
   Object.assign(nail,change)
   if(!validCurves(nail.curves)||!validMaterials(nail.materials||[]))throw Error('invalid data')
   refresh();return true
  }}
 window.startPanel=type=>{refresh=(type==='lines'?curveTools:materialTools)(ctx);refresh()}
 window.readPanel=()=>nail
 `}})
 await p.goto('about:blank')
 await p.addScriptTag({content:outputFiles[0].text})
 p.setDefaultTimeout(7000)
 const state=()=>p.evaluate(()=>window.readPanel())
 await p.evaluate(()=>window.startPanel('lines'))
 const repeat=(selector,n)=>p.evaluate(([s,n])=>{for(let i=0;i<n;i++)document.querySelector(s).click()},[selector,n])
 await repeat('[data-plus]',48)
 assert.equal((await state()).curves[0].points.length,48)
 assert(await p.isDisabled('[data-plus]'))
 await repeat('[data-copy]',33)
 assert.equal((await state()).curves.length,32)
 for(const s of ['add','copy','fork'])assert(await p.isDisabled('[data-'+s+']'))
 await repeat('[data-remove]',1)
 assert.equal((await state()).curves.length,31)
 assert(!await p.isDisabled('[data-add]'))
 console.log('48 editable points and 32 lines. Extra additions refused and deletion releases capacity')
 await p.evaluate(()=>window.startPanel('layers'))
 const choose=p.getByLabel('加える素材'),click=name=>p.getByRole('button',{name,exact:true}).click()
 const kinds=await choose.locator('option').evaluateAll(os=>os.map(o=>o.value))
 assert.equal(kinds.length,7)
 for(const kind of kinds){
  await choose.selectOption(kind);await click('素材を追加')
  assert.equal((await state()).materials.at(-1).kind,kind)
  if(kind==='foil'){await click('1粒ずつ置く');assert.equal((await state()).materials.at(-1).count,1)}
 }
 await p.evaluate(()=>{for(let i=0;i<19;i++)Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='複製').click()})
 assert.equal((await state()).materials.length,24)
 for(const name of ['素材を追加','複製'])assert(await p.getByRole('button',{name}).isDisabled())
 await click('削除')
 assert.equal((await state()).materials.length,23)
 assert.equal((await state()).curves.length,31)
 console.log('7 material types, single foil, 24 layers, duplicate, delete and independent curves')
},{deviceScaleFactor:1})
