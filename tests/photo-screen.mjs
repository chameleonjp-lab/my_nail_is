// Run with node tests/photo-screen.mjs --webkit. Delay real commits, library
// reads and PNG callbacks to make rapid taps and navigation deterministic.
// Probes are added only to the in-memory test bundle.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {build} from 'esbuild'
const pw=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('../',import.meta.url))
const probe=`
window.testPhoto={
 start:()=>pageUI.start({name:'Saved test',collection:5,id:1,step:2}),
 ready:()=>room==='make'&&$('load').hidden,
 home:()=>pageUI.go(''),
 title:name=>{meta.name=name;touched();saveWork()},
 hold(key){
  const original=lib[key],gates=this.gates=[]
  lib[key]=async(...args)=>{
   await new Promise(done=>gates.push(done))
   return original(...args)
  }
  this.restore=()=>lib[key]=original
 },
 rigsFree:()=>Object.values(hands).every(h=>!h.photo.model.parent&&h.photo.nails.every(n=>!n.children.length)),
 busy:()=>readingPhoto
}`
const code=(await build({stdin:{resolveDir:root+'src',contents:await readFile(root+'src/start.js','utf8')+probe},bundle:true,write:false})).outputFiles[0].text
const browser=process.argv.includes('--webkit')?await pw.webkit.launch():await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const errors=[]
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:402,height:874}})
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 page.on('dialog',d=>{errors.push(d.message());d.dismiss()})
 await page.route('http://localhost/**',async route=>{
  const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(path==='studio.js')return route.fulfill({body:code,contentType:'application/javascript'})
  if(!/^[\w./-]+$/.test(path)||path.includes('..'))return route.abort()
  return route.fulfill({path:root+'dist/'+path})
 })
 const wait=fn=>page.waitForFunction(fn)
 const ready=()=>wait(()=>testPhoto.ready()&&document.querySelector('.ns-root[aria-busy=false] .ns-tip'))
 const saved=()=>wait(()=>document.querySelector('#saved').textContent==='保存済み')
 const picture=()=>wait(()=>!!document.querySelector('#saveShot[href]'))
 const gate=()=>wait(()=>testPhoto.gates.length===1)
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 await page.evaluate(()=>testPhoto.start())
 await ready()
 // Opening an example is read-only until the user elects to keep it.
 await page.locator('.ns-top .ns-title:visible, #workTitle:visible').tap()
 await page.locator('#archiveKeep').tap()
 await saved()
 await page.evaluate(()=>{testPhoto.hold('commit');testPhoto.title('First')})
 await gate()
 await page.evaluate(()=>{testPhoto.title('Last');testPhoto.gates.shift()()})
 await gate()
 assert.equal(await page.locator('#saved').textContent(),'保存中…')
 await page.evaluate(()=>{testPhoto.restore();testPhoto.gates.shift()()})
 await saved()
 await page.reload({waitUntil:'domcontentloaded'})
 await ready()
 assert.equal(await page.locator('#workName').textContent(),'Last')
 await page.evaluate(()=>testPhoto.home())
 await wait(()=>document.querySelector('#worksList .work img')?.naturalWidth>0)
 assert(await page.evaluate(()=>testPhoto.rigsFree()))
 const burst=()=>page.evaluate(()=>{
  testPhoto.hold('readWork')
  for(let n=0;n<12;n++)document.querySelector('.workPhoto').click()
 })
 await burst()
 await gate()
 await page.locator('body > header [aria-label="使い方・練習"]').tap()
 await page.waitForSelector('#learn:visible')
 await page.evaluate(()=>{testPhoto.restore();testPhoto.gates.shift()()})
 await wait(()=>!testPhoto.busy())
 assert(!await page.locator('#shoot').isVisible())
 await page.locator('#back').tap()
 await page.waitForSelector('.workPhoto')
 await burst()
 await gate()
 await page.evaluate(()=>{testPhoto.restore();testPhoto.gates.shift()()})
 await picture()
 assert.match(await page.locator('#saveShot').getAttribute('download'),/^Last-/)
 assert(await page.evaluate(()=>testPhoto.rigsFree()))
 // Hold completion of the first tint. Only the most recent pose and
 // background may be exported.
 await page.evaluate(()=>{
  const native=HTMLCanvasElement.prototype.toBlob
  window.pending=[]
  HTMLCanvasElement.prototype.toBlob=function(done,...args){
   if(args[0]!=='image/png')return native.call(this,done,...args)
   native.call(this,b=>window.pending.push(()=>done(b)),...args)
  }
  window.restoreCodec=()=>HTMLCanvasElement.prototype.toBlob=native
  const t=document.querySelectorAll('#tones button')
  for(let n=0;n<18;n++)t[n%5].click()
  document.querySelector('#frames button[data-pose="4"]').click()
  t[6].click()
 })
 await wait(()=>window.pending.length)
 assert.equal(await page.locator('#saveShot[href]').count(),0)
 await page.evaluate(()=>{window.restoreCodec();window.pending.shift()()})
 await picture()
 assert.equal(await page.evaluate(()=>window.pending.length),0)
 assert.match(await page.locator('#saveShot').getAttribute('download'),/一本に寄る-透過\.png$/)
 await page.locator('#photograph').evaluate(async img=>{await img.decode();if(img.naturalWidth!==1200||img.naturalHeight!==1500)throw Error('size')})
 await page.locator('#endShoot').tap()
 await wait(()=>!document.querySelector('#saveShot[href]'))
 assert(await page.evaluate(()=>testPhoto.rigsFree()))
 assert.deepEqual(errors,[])
 console.log('Latest save, reload, thumbnail, delayed reads, navigation, 18 tints and PNG passed')
}finally{await browser.close()}
