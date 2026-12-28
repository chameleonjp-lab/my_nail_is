// Test the built mobile UI. The browser starts in a temporary, empty profile.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {collections} from '../src/collections.js'
import {samples} from '../src/samples.js'
const {webkit}=createRequire(import.meta.url)('playwright')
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
 assert.equal(collections.length,9)
 assert.equal(samples.length,6)
 assert.equal(new Set([...collections,...samples].map(s=>s.name)).size,15)
 for(const [selector,open,title,sets] of [['#setList .setCard','#setOpen','#setTitle',collections],['#sampleList .workOpen','#sampleOpen','#sampleTitle',samples]]){
  const length=sets.length
  const choices=p.locator(selector)
  assert.equal(await choices.count(),length)
  for(let i=0;i<length;i++){
   const {name}=sets[i]
   assert(name.trim())
   assert.equal(await choices.nth(i).locator('b').textContent(),name)
   await choices.nth(i).tap()
   assert.equal(await p.locator(title).textContent(),name)
   await tap(open)
   await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
   assert.equal(await p.locator('#workName').textContent(),name+'のアレンジ')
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
 console.log('PASS',total,'example names matched across cards, previews and new works. Library stayed empty')
}finally{await browser.close()}
