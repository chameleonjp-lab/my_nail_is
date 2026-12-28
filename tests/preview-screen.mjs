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
 const shot=async name=>{
  if(!process.env.SCREEN_REVIEW)return
  const image=(await p.screenshot({type:'jpeg',quality:85,scale:'css'})).toString('base64')
  for(let i=0;i<image.length;i+=12000)console.log('NAIL_PREVIEW',name,i,image.slice(i,i+12000))
 }
 await p.goto('http://localhost/')
 await tap('#startNew')
 await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
 await shot('edit')
 await tap('#editScope');await shot('scope');await tap('#pickCancel')
 await tap('#tabs button:nth-child(4)')
 for(let i=1;i<=44;i++){
  await tap('#artShelf [data-art="'+i+'"]')
  await tap('#sample')
  await p.locator('#artPreview[open]').waitFor()
  if(i===1)await shot('try')
  if(i%4===0){await tap('#artSeeMix');await tap('#artBefore')}
  await tap('#artCancel')
  assert.equal(await p.locator('#undo').isDisabled(),true,'history changed on cancel '+i)
  assert.equal(await p.locator('#saved').textContent(),'このまま残す')
  assert.deepEqual(errors,[])
  await tap('#artList')
  if(i%10===0)console.log('checked',i)
 }
 await tap('#artKinds button:nth-child(2)')
 assert.ok(await p.locator('#artShelf .free').isVisible())
 await tap('#artShelf .free')
 await tap('#back')
 await p.locator('#home:visible').waitFor()
 assert.equal(await p.locator('#worksList .work').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS 44 mobile previews: no edits, history changes or autosaved drafts')
}finally{await browser.close()}
