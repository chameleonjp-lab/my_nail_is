// Count the editor's mounted resources and the raw RGBA size of its canvases.
// These probes are bundled only for this test, never served by the application.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {collections} from '../src/collections.js'
const {chromium,webkit}=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('../',import.meta.url))
const probe=`
window.cycle={
 start:(collection,id,name)=>pageUI.start({name,collection,id,step:2}),
 switchTo:changeSide,
 practice:()=>pageUI.go('learn/practice'),
 lessonReady:()=>inLesson()&&$('load').hidden,
 course:()=>guideUI.session()?.c,
 saved:()=>saving,keep:retainWork,
 resume:key=>pageUI.go('make/'+key),
 key:()=>workId,
 leave:()=>pageUI.go('learn'),
 ready:()=>room==='make'&&$('load').hidden,
 idle:()=>!room&&!location.hash.startsWith('#make'),
 inspect(){
  const caps=Object.values(hands).flatMap(h=>h.caps).filter(Boolean)
  if(renderer.getContext?.().isContextLost())throw Error('WebGL context lost')
  if(shell)caps.push(shell)
  let coatingBytes=0
  for(const cap of caps)cap.traverse(n=>{
   const map=n.material?.map
   if(map?.userData.lacquer)coatingBytes+=map.image.width*map.image.height*4
  })
  return {caps:caps.length,coatingBytes,side,id,webgl:!!renderer.isWebGLRenderer,
   textures:renderer.info?.memory.textures,geometries:renderer.info?.memory.geometries}
 }
}`
const code=(await build({stdin:{resolveDir:root+'src',contents:await readFile(root+'src/start.js','utf8')+probe},bundle:true,write:false})).outputFiles[0].text
const browser=process.argv.includes('--webkit')?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(90000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 let pauseLeft=false
 const resume=Promise.withResolvers()
 await page.route('http://localhost/**',async route=>{
  const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(path==='Salon_L.glb'&&pauseLeft)await resume.promise
  if(path==='studio.js')return route.fulfill({body:code,contentType:'application/javascript'})
  if(!/^[\w./-]+$/.test(path)||path.includes('..'))return route.abort()
  return route.fulfill({path:root+'dist/'+path})
 })
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 const read=()=>page.evaluate(async()=>{
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  return cycle.inspect()
 })
 const run=async index=>{
  const {key,focus,name,loose}=collections[index]
  await page.evaluate(args=>cycle.start(...args),[index,focus,name])
  await page.waitForFunction(()=>cycle.ready())
  const opened=await read()
  assert.equal(opened.webgl,true)
  assert.equal(opened.caps,loose?1:5)
  assert.equal(opened.id,focus)
  if(!loose){
   await page.evaluate(()=>cycle.switchTo('L'))
   assert.equal((await read()).side,'L')
   await page.evaluate(()=>cycle.switchTo('R'))
  }
  const mounted=await read()
  await page.evaluate(()=>cycle.leave())
  await page.waitForFunction(()=>cycle.idle())
  const left=await read()
  console.log(JSON.stringify({key,opened,mounted,left}))
  assert.equal(left.caps,0)
  assert.equal(left.coatingBytes,0)
  assert(left.textures<mounted.textures&&left.geometries<mounted.geometries)
  assert.deepEqual(errors,[])
  return left
 }
 const first=await run(5)
 await run(8)
 const last=await run(5)
 assert.equal(last.textures,first.textures)
 assert.equal(last.geometries,first.geometries)
 // The same hand must be rebuilt for an unchanged practice design. Preserve
 // the course without accidentally carrying a tool over to a different page.
 await page.evaluate(()=>cycle.practice())
 await page.waitForFunction(()=>cycle.lessonReady())
 await page.evaluate(()=>{
  document.querySelector('#chooseService').click()
  document.querySelectorAll('#svcBody .choices button')[1].click()
  document.querySelector('#svcBody .svgo').click()
 })
 const course=await page.evaluate(()=>cycle.course())
 assert.equal(course,4)
 await page.evaluate(()=>cycle.leave())
 await page.waitForFunction(()=>cycle.idle())
 assert.equal((await read()).caps,0)
 await page.evaluate(()=>cycle.practice())
 await page.waitForFunction(()=>cycle.lessonReady())
 assert.equal(await page.evaluate(()=>cycle.course()),course)
 assert((await read()).caps>=5)
 await page.evaluate(()=>cycle.leave())
 await page.waitForFunction(()=>cycle.idle())
 assert.equal((await read()).caps,0)
 // Slow left-hand model. Leave during its download, save and open the
 // original right hand, then finish the previous request out of order.
 await page.reload({waitUntil:'domcontentloaded'})
 pauseLeft=true
 await page.evaluate(()=>cycle.start(5,1,'Delayed hand'))
 await page.waitForFunction(()=>cycle.ready())
 assert.equal(await page.evaluate(()=>cycle.keep()),true)
 const key=await page.evaluate(()=>cycle.key())
 const pending=page.waitForRequest(req=>new URL(req.url()).pathname==='/Salon_L.glb')
 const leftRequest=page.evaluate(()=>cycle.switchTo('L'))
 await pending
 await page.evaluate(()=>cycle.leave())
 await page.waitForFunction(()=>cycle.idle())
 assert.equal(await page.evaluate(()=>cycle.saved()),true)
 await page.evaluate(key=>cycle.resume(key),key)
 await page.waitForFunction(()=>cycle.ready())
 resume.resolve()
 await leftRequest
 const restored=await read()
 console.log(JSON.stringify({course,restored}))
 assert.equal(restored.side,'R')
 assert.equal(restored.caps,5)
 await page.evaluate(()=>cycle.switchTo('L'))
 assert.equal((await read()).caps,10)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
