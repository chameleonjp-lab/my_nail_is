// Verify cold gallery, delayed close, repeated navigation and real context restore.
// Requires WebGL 2 and WEBGL_lose_context in the selected browser.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {collections} from '../src/collections.js'
const pw=createRequire(import.meta.url)('playwright')
const dir=fileURLToPath(new URL('../dist/',import.meta.url))
const chromium=process.argv.includes('--chromium')
const browser=chromium?await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}):await pw.webkit.launch()
try{
 const p=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true})
 const errors=[],movies=[]
 p.setDefaultTimeout(60000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('crash',()=>errors.push('crash'))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))})
 await p.route('http://localhost/**',r=>{
  const file=new URL(r.request().url()).pathname.slice(1)||'index.html'
  if(file.endsWith('.mp4'))movies.push(file)
  if(!/^[\w./-]+$/.test(file)||file.includes('..'))return r.abort()
  return r.fulfill({path:dir+file})
 })
 await p.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 const tap=s=>p.locator(s).tap()
 await tap('#goLearn')
 await p.waitForSelector('#learn:visible')
 const settled=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(1)))))
 for(let j=0;j<3;j++){
  await tap('#learnNav [data-to=learnSamples]')
  await p.waitForTimeout(550)
  await p.screenshot({type:'jpeg'})
  await p.evaluate(()=>{
   const cards=document.querySelectorAll('.setCard')
   for(const card of cards){card.click();document.querySelector('#setClose').click()}
   cards[5].click()
  })
  await settled()
  await p.locator('#setPhoto img').evaluate(im=>im.decode())
  assert.equal(await p.locator('#setTitle').innerText(),collections.find(c=>c.key==='glass').name)
  if(j<2){
   await tap('#setClose')
   await p.waitForFunction(()=>!document.querySelector('#setPhoto img'))
  }
 }
 assert.equal(await p.locator('#viewport canvas').count(),0)
 assert.deepEqual(movies,[])
 await tap('#setOpen')
 await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
 await tap('#workTitle');await tap('#archiveKeep')
 await p.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved'&&!document.querySelector('#workDlg').open)
 await tap('#viewbar button:nth-child(5)')
 await tap('#viewToggle');await tap('#fabric')
 await settled()
 const canvas=p.locator('#viewport canvas')
 const snap=()=>canvas.screenshot()
 const before=await snap()
 for(let j=0;j<2;j++){
  await canvas.evaluate(c=>new Promise((ok,no)=>{
   const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context')
   if(!ext)return no(new Error('WEBGL_lose_context unavailable'))
   const timer=setTimeout(()=>no(new Error('no restore')),15000)
   c.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),200),{once:true})
   c.addEventListener('webglcontextrestored',()=>{clearTimeout(timer);ok(1)},{once:true})
   ext.loseContext()
  }))
  await settled()
  assert.deepEqual(errors,[])
  const next=await snap()
  console.log('restore',j,before.length,next.length)
  assert(before.equals(next),'changed pixels on restore')
 }
 await tap('#zplus');await settled()
 assert(!before.equals(await snap()),'no more frames')
 assert.deepEqual(errors,[])
 await tap('#back')
 await p.waitForSelector('#learn:visible')
 await tap('#back')
 await p.waitForFunction(()=>document.querySelector('#worksList .work img')?.naturalWidth>0)
 assert.deepEqual(errors,[])
 console.log('Cold gallery and two restores passed')
}finally{await browser.close()}
