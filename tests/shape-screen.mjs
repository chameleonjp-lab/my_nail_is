// Optional touch / WebGL checks. Requires Playwright and a WebGL-capable Chromium.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {chromium} from 'playwright'
const {outputFiles}=await build({bundle:true,write:false,stdin:{
 resolveDir:fileURLToPath(new URL('../src/',import.meta.url)),contents:`
 import {shapeTools} from './shape-tools.js'
 import {decorateNail} from './jewels.js'
 import * as T from 'three'
 const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true})
 renderer.setSize(175,245)
 document.body.prepend(renderer.domElement)
 const g=new T.PlaneGeometry(.014,.022,32,45),camera=new T.OrthographicCamera(-.008,.008,.0112,-.0112,.001,1)
 camera.position.z=.1
 const mesh=new T.Mesh(g,new T.MeshPhysicalMaterial({color:'#c39492'}))
 scene.add(mesh,new T.HemisphereLight('#fffaf9','#cfb79a',1.8))
 window.state={parts:[]}
 window.notices=[]
 window.refresh=shapeTools({root:document.querySelector('section'),read:()=>window.state,selected:()=>-1,
  spec:()=>({W:14,L:22}),geometry:()=>g,color:()=>'#eebcc9',notify:text=>window.notices.push(text),
  commit:patch=>{
   if(window.blocked)return false
   window.state=patch
   decorateNail(mesh,patch.parts)
   renderer.render(scene,camera)
   window.refresh()
   return true
  }})
 `}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:375,height:790},isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>.toolrow{display:flex;flex-wrap:wrap;gap:6px}button,select,input{min-height:40px;font-size:16px}</style><section></section>')
 await page.addScriptTag({content:outputFiles[0].text})
 const field=name=>page.getByLabel(name,{exact:true})
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 const part=()=>page.evaluate(()=>window.state.parts[0])
 for(const mode of ['flower','animal','stone','drop','bow','cord','leaf','pearl','solid']){
  await page.evaluate(()=>{window.state={parts:[]};window.refresh()})
  assert(!await field('サイズ').isVisible())
  await field('追加する飾りの種類').selectOption(mode)
  await tap('追加')
  assert.equal((await part()).form3d.mode,mode)
  if(mode==='flower'){
   await field('一段の花びら').fill('9')
   await field('花びらを選択').selectOption('8')
   await field('反り').fill('63')
   assert.equal((await part()).form3d.petals[8].bend,63)
  }
  if(mode==='animal'){
   await field('体の向き').selectOption('back')
   assert.equal((await part()).form3d.pose,'back')
   assert.equal(await field('耳の形').count(),0)
  }
  await field('サイズ').fill('12')
  assert.equal((await part()).size,12)
  await page.evaluate(()=>{window.blocked=true})
  await tap('形の調整を外す')
  assert.equal((await part()).form3d.mode,mode)
  await page.evaluate(()=>{window.blocked=false})
  await tap('形の調整を外す')
  assert.equal((await part()).form3d,undefined)
 }
 assert.deepEqual(await page.evaluate(()=>window.notices),[])
 assert.deepEqual(errors,[])
 console.log('Touch controls and WebGL rendering for all nine editable ornament types passed')
}finally{await browser.close()}
