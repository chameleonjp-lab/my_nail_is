// Test the built mobile UI. The browser starts in a temporary, empty profile.
import assert from 'node:assert/strict'
import {editor,launch} from './studio/editor.mjs'
import {fileURLToPath} from 'node:url'
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const browser=await launch()
try{
 const p=await browser.newPage({viewport:{width:402,height:874},hasTouch:true,isMobile:true,acceptDownloads:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 p.on('crash',()=>errors.push('crash'))
 p.on('dialog',d=>{errors.push(d.message());d.dismiss()})
 p.setDefaultTimeout(60000)
 await p.route('http://localhost/**',r=>{
  const f=new URL(r.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(f)||f.includes('..'))return r.abort()
  return r.fulfill({path:dist+f})
 })
 const tap=selector=>p.locator(selector).tap()
 await p.goto('http://localhost/')
 await tap('#home .ns-acts .ns-fill')
 await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
  await editor(p)
  await tap('#tabs button:nth-child(3)')
 const at=selector=>p.locator(selector)
 const draw=async(x,y,xx,yy)=>{
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(xx,yy,{steps:6});await p.mouse.up()
 }
 const count=()=>at('#strokeSelect option').count()
 await draw(162,245,240,245)
 await draw(202,216,202,283)
 const openShelf=async n=>{
  await at('#strokeShelf summary').waitFor()
  if(!await at('#strokeShelf').evaluate(d=>d.open))await tap('#strokeShelf summary')
  await p.waitForFunction(n=>document.querySelectorAll('#strokeSelect option').length===n,n)
 }
 await openShelf(2)
 assert.equal(await count(),2,'two crossing lines')
 for(let i=0;i<31;i++){
  const x=166+9*(i%8),y=295+7*Math.floor(i/8)
  await draw(x,y,x+3,y+3)
 }
 assert.equal(await count(),33,'every line remains editable')
 const saved=()=>p.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved')
 await saved()
 await p.reload({waitUntil:'domcontentloaded'})
 await editor(p)
 await openShelf(33)
 assert.equal(await count(),33)
 const list=at('#strokeSelect')
 await list.selectOption({index:32})
 await tap('#strokeHide')
 const names=()=>at('#strokeSelect option').allTextContents()
 const all=await names()
 assert.match(all[32],/非表示/)
 assert.equal(all.filter(x=>/非表示/.test(x)).length,1)
 await tap('#undo')
 assert.equal((await names()).filter(x=>/非表示/.test(x)).length,0)
 await tap('#redo')
 await saved()
 await p.reload({waitUntil:'domcontentloaded'})
 await editor(p)
 await openShelf(33)
 assert.deepEqual(await names(),all)
 assert.deepEqual(errors,[])
 console.log('PASS two crossing strokes, 31 later strokes, reload, edit bottom only, undo, redo, reload')
}finally{await browser.close()}
