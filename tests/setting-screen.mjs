// Optional isolated mobile interaction test. Run with Playwright and esbuild.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {chromium} from 'playwright'

const {outputFiles}=await build({bundle:true,write:false,stdin:{
 resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 import {settingTools} from './setting-tools.js'
 import {collision} from './jewels.js'
 import {shape} from './forms.mjs'
 import * as T from 'three'
 const spec={W:12,L:19,R:10}
 const {v,uv,f}=shape(spec,3,5,true),g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.scale(.001,.001,.001)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));g.setIndex(f.flat());g.computeVertexNormals()
 window.nail={parts:[]};window.changes=0;window.selection=0
 window.refresh=settingTools({
  root:document.getElementById('panel'),read:()=>window.nail,spec:()=>spec,geometry:()=>g,selected:()=>window.selection,
  check:parts=>window.block||collision(g,parts),color:()=>'#ff4455',
  commit:next=>{window.changes++;window.nail=next;window.refresh();return true}
 })
 window.refresh()`}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try{
 const page=await browser.newPage({viewport:{width:375,height:790},isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>button,select,input{font-size:16px;min-height:40px}.toolrow{display:flex;flex-wrap:wrap;gap:6px}</style><section id="panel"></section>')
 await page.addScriptTag({content:outputFiles[0].text})
 const input=name=>page.locator('[name=setting-'+name+']')
 const tap=text=>page.getByRole('button',{name:text,exact:true}).tap()
 const mode=name=>input('mode').selectOption(name)
 const status=()=>page.getByRole('status').textContent()
 const preview=()=>tap('配置を試す')
 const apply=()=>tap('この配置を反映')
 const blocked=()=>page.getByRole('button',{name:'この配置を反映'}).isDisabled()
 const count=()=>page.evaluate(()=>window.nail.parts.length)
 await preview()
 assert.equal(await count(),0)
 assert.equal(await blocked(),false,await status())
 await input('gap').fill('0.1')
 assert(await blocked())
 await preview()
 await page.evaluate(()=>window.selection++)
 await apply()
 assert.equal(await count(),0)
 assert.match(await status(),/変わり/)
 await mode('frame')
 await input('size').fill('4')
 await tap('今の色')
 await preview()
 await apply()
 assert.equal(await count(),2)
 assert.equal(await page.evaluate(()=>window.nail.parts[1].over),0)
 assert.equal(await page.evaluate(()=>window.nail.parts[1].color),'#ff4455')
 await mode('halo')
 await input('size').fill('0.8')
 await preview()
 assert.equal(await count(),2)
 await apply()
 assert(await count()>15)
 await mode('lock')
 await input('index').selectOption('2')
 await preview();await apply()
 assert.equal(await page.evaluate(()=>window.nail.parts[2].settingLocked),true)
 await mode('move')
 await preview()
 assert(await blocked())
 assert.match(await status(),/固定/)
 const previous=await count()
 const modes=await input('mode').locator('option').evaluateAll(os=>os.map(o=>o.value))
 assert.equal(modes.length,12)
 for(const m of modes){
  await mode(m)
  assert.equal(await input('mode').inputValue(),m)
  await preview()
  if(await page.getByRole('button',{name:'案を消す'}).isEnabled())await tap('案を消す')
  else assert.match(await status(),/.+/)
  assert(await blocked())
  assert.equal(await count(),previous)
 }
 console.log('12 placement modes previewed and cancelled without changing existing parts',modes)
 await mode('path')
 const canvas=page.locator('canvas')
 await tap('線を消す')
 for(let i=0;i<32;i++)await canvas.tap({position:{x:110+i,y:40}})
 assert.match(await page.locator('body').innerText(),/32 \/ 32 点/)
 await canvas.tap({position:{x:120,y:40}})
 assert.match(await status(),/32点まで/)
 assert.equal(await count(),previous)
 await tap('線を消す')
 console.log('32 points accepted, 33rd rejected, path cleared without touching parts')
 for(const position of [{x:110,y:40},{x:141,y:25},{x:163,y:40}])await canvas.tap({position})
 await preview()
 assert.equal(await blocked(),false,await status())
 const saved=await count()
 await page.evaluate(()=>window.block='ほかの指に触れています。')
 await apply()
 assert.equal(await count(),saved)
 assert.match(await status(),/ほかの指/)
 await page.evaluate(()=>window.block='')
 await mode('fill')
 await input('minSize').fill('1.2')
 await preview()
 assert(await blocked())
 await input('minSize').fill('0.51')
 await input('size').fill('1.6')
 await preview();await apply()
 assert(await count()>saved)
 assert.equal(await page.evaluate(()=>window.changes),4)
 assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
 assert.deepEqual(errors,[])
 console.log('Mobile setting panel passed: preview, stale state, spacing, frame, halo, lock, path, collision, fill')
}finally{await browser.close()}
