// Test the built mobile UI. The browser starts in a temporary, empty profile.
import assert from 'node:assert/strict'
import {webkit} from 'playwright'
import {fileURLToPath} from 'node:url'
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const browser=await webkit.launch()
try{
 const p=await browser.newPage({viewport:{width:402,height:874},hasTouch:true,isMobile:true,acceptDownloads:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 p.on('crash',()=>errors.push('crash'))
 p.on('dialog',d=>{errors.push(d.message());d.dismiss()})
 p.setDefaultTimeout(22000)
 await p.route('http://localhost/**',r=>{
  const f=new URL(r.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(f)||f.includes('..'))return r.abort()
  return r.fulfill({path:dist+f})
 })
 const tap=selector=>p.locator(selector).tap()
 await p.goto('http://localhost/')
 await tap('#goLearn')
 let total=0
 for(const [selector,open,length] of [['#setList .setCard','#setOpen',9],['#sampleList .workOpen','#sampleOpen',6]]){
  const choices=p.locator(selector)
  assert.equal(await choices.count(),length)
  for(let i=0;i<length;i++){
   await choices.nth(i).tap()
   await tap(open)
   await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
   assert.equal(await p.locator('#saved').textContent(),'このまま残す')
   await tap('#back')
   await p.locator('#learn:visible').waitFor()
   total++
  }
 }
 await tap('#back');await p.locator('#home:visible').waitFor()
 await p.waitForFunction(()=>!document.querySelector('#worksEmpty').hidden)
 assert.equal(await p.locator('#worksList .work').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS',total,'untouched examples leave library empty')
}finally{await browser.close()}
