// Test the built mobile UI. The browser starts in a temporary, empty profile.
import assert from 'node:assert/strict'
import {webkit} from 'playwright'
import {fileURLToPath} from 'node:url'
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const browser=await webkit.launch()
try{
 const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,acceptDownloads:true})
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
 // Simulate an unavailable database, then permit the original open method.
 await p.addInitScript(()=>{
  const original=IDBFactory.prototype.open
  IDBFactory.prototype.open=function(...args){
   if(!window.allowStorage)throw new DOMException('Unavailable','InvalidStateError')
   return original.apply(this,args)
  }
 })
 await p.goto('http://localhost/')
 await p.waitForFunction(()=>document.querySelector('#worksWarn').textContent==='閉じると消えます')
 const at=s=>p.locator(s)
 await tap('#startNew')
 await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
 await tap('#tabs button:nth-child(2)')
 const warn=async()=>{
  assert.equal(await at('#saved').textContent(),'閉じると消えます')
  assert.ok(await at('#directRescue').isVisible())
  assert.ok(await at('#saved').evaluate(el=>el.clientWidth+1>=el.scrollWidth),'truncated warning')
  assert.ok(await at('header').evaluate(el=>el.scrollWidth<=innerWidth+1),'overflowing header')
 }
 await warn()
 await tap('#colors button[aria-label="ポピー"]')
 await warn()
 await tap('#directRescue')
 const [copy]=await Promise.all([p.waitForEvent('download'),tap('#archiveDownload a[download]')])
 assert.equal(await copy.failure(),null)
 await tap('#archiveDownloadClose')
 await warn()
 await p.evaluate(()=>window.allowStorage=true)
 await tap('#workTitle')
 await tap('#archiveKeep')
 await p.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved')
 assert.ok(await at('#directRescue').isHidden())
 await p.addInitScript(()=>window.allowStorage=true)
 await p.reload({waitUntil:'domcontentloaded'})
 await at('#colors .on').waitFor()
 assert.equal(await at('#colors .on').getAttribute('aria-label'),'ポピー')
 assert.deepEqual(errors,[])
 console.log('PASS temporary storage, 320 px warning, rescue, storage recovery and reload')
}finally{await browser.close()}
