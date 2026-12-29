// Mobile UI integration for groups, copy, sample preview and fit.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {editor,launch} from './studio/editor.mjs'
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const begin=Date.now()
const browser=await launch()
// CI must fail on stalls rather than hanging indefinitely.
const stop=setTimeout(()=>{console.error('Selection UI timed out');process.exitCode=1;browser.close().catch(()=>{})},Math.max(1,450000-(Date.now()-begin)))
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:402,height:874},acceptDownloads:true})
 page.setDefaultTimeout(60000)
 const errors=[]
 let accepted=0,fitPrompt=''
 page.on('pageerror',e=>errors.push(e.message))
 page.on('crash',()=>errors.push('crash'))
 page.on('dialog',async d=>{
  if(d.type()==='confirm'&&/^左薬指（1本）の色と透け感を置き換えますか？/.test(d.message())&&d.message().includes('写し元にない項目は消えます。')){await d.accept();return}
  if(d.type()==='confirm'&&d.message().includes('今の片手5本')){fitPrompt=d.message();await d.dismiss();return}
  if(d.type()==='confirm'&&d.message().includes('新しい作品として読み込みます')){accepted++;await d.accept()}
  else{errors.push(d.message());await d.dismiss()}
 })
 await page.route('http://localhost/**',route=>{
  const file=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(file)||file.includes('..'))return route.abort()
  return route.fulfill({path:dist+file})
 })
 const at=s=>page.locator(s),tap=s=>at(s).tap()
 const key=()=>new URL(page.url()).hash.split('/')[1]
 const ready=async()=>{
  await page.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load')?.hidden&&!!document.querySelector('#fingers .on'))
  await editor(page)
  assert.deepEqual(errors,[])
 }
 const home=async count=>{
  await tap('#back')
  await at('#home:visible').waitFor()
  await page.waitForFunction(n=>document.querySelectorAll('#worksList .work').length===n,count)
 }
 const saved=()=>page.waitForFunction(()=>document.querySelector('#saved')?.dataset.status==='saved')
 const side=async right=>{
  await tap('#lr button:'+(right?'first-child':'last-child'))
  await page.waitForFunction(r=>document.querySelector('#load').hidden&&document.querySelector('#lr .on')?.textContent===(r?'右手':'左手'),right)
 }
 const color=async label=>{
  await tap('#colors button[aria-label="'+label+'"]')
  assert.equal(await at('#colors .on').getAttribute('aria-label'),label)
 }
 const active=()=>page.evaluate(()=>['lr','fingers','sides'].map(id=>document.querySelector('#'+id+' button.on')?.textContent))
 // Read an independent durable snapshot. Events are never faked and no UI
 // control is changed through evaluate. Compare all 20 nail surfaces.
 const snapshot=id=>page.evaluate(id=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('nail-studio')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,read=db.transaction('designs').objectStore('designs').get(id)
   read.onerror=()=>{db.close();reject(read.error)}
   read.onsuccess=()=>{
    db.close()
    if(!read.result){reject(Error('Missing stored design '+id));return}
    const x=read.result.sel
    resolve(['R','L'].flatMap(h=>x[h].map(n=>[n.hex,n.back?.hex??null,n.parts?.length||0])))
   }
  }
 }),id)
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 // The board now preloads both models. Fail the initial left preview
 // before testing a second failure in the full editor.
 const interruptLeft=()=>page.route('**/Salon_L.glb*',route=>route.abort(),{times:1})
 await interruptLeft()
 await tap('#home .ns-acts .ns-fill')
 await page.getByRole('button',{name:'編集を開く',exact:true}).click()
 await ready()
 await tap('#tabs button:nth-child(2)')
 // A rejected hand request must leave the current hand usable. Selecting
 // a group on both hands below should then retry the failed model.
 await interruptLeft()
 const previous=await active()
 await tap('#lr button:last-child')
 await at('#loadernote').filter({hasText:'切り替えられませんでした'}).waitFor()
 await ready()
 assert.deepEqual(await active(),previous)
 assert.equal(await at('#workTitle').getAttribute('inert'),null)
 await tap('#editScope')
 await tap('#selectBoth button:nth-child(2)')
 await tap('#useGroup')
 await at('#nailPicker').waitFor({state:'hidden'})
 assert.match(await at('#editScope').innerText(),/薬指以外/)
 await color('ポピー');await saved()
 const read=async()=> (await snapshot(key())).map(([x])=>x)
 const expected=Array.from({length:10},(_,i)=>i%5===3?'#a93558':'#c23731')
 assert.deepEqual(await read(),expected)
 // A partial group must never become editable or replace the saved cursor.
 const groupKey=key()
 await interruptLeft()
 await page.reload({waitUntil:'domcontentloaded'})
 await at('#loadFailure').filter({hasText:'読み込めませんでした'}).waitFor()
 assert.notEqual(await at('main').getAttribute('aria-busy'),'true')
 assert.doesNotMatch(await at('#saved').innerText(),/読込中|読み込み中/)
 assert.equal(await at('#openShoot').evaluate(b=>b.inert),true)
 await home(1)
 assert.deepEqual((await snapshot(groupKey)).map(([x])=>x),expected)
 await tap('#resume');await ready()
 assert.equal(key(),groupKey)
 assert.match(await at('#editScope').innerText(),/薬指以外/)
 await page.reload({waitUntil:'domcontentloaded'});await ready()
 await page.waitForFunction(()=>document.querySelector('#editScope').textContent.includes('薬指以外'))
 assert.equal(await at('#fingers button.on').count(),4)
 await tap('#tabs button:nth-child(3)')
 await tap('#tabs button:first-child')
 assert.match(await at('#editScope').innerText(),/人差し指/)
 await tap('#resumeScope')
 assert.match(await at('#editScope').innerText(),/薬指以外/)
 await tap('#tabs button:nth-child(3)')
 await at('#fingers button').filter({hasText:/^中指$/}).tap()
 await tap('#tabs button:first-child')
 assert.match(await at('#editScope').innerText(),/中指/)
 assert.ok(await at('#resumeScope').isHidden())
 await tap('#lengthChoices button:nth-child(3)')
 await at('#fingers button').filter({hasText:/^薬指$/}).tap()
 await tap('#tabs button:nth-child(2)')
 await color('ライラック')
 await tap('#openCopy')
 assert.ok(await at('#copyGo').isHidden())
 await tap('#copyIntent [data-action=all]')
 await tap('.copyQuick button:nth-child(2)')
 assert.equal(await at('#copyGo').innerText(),'9本の形と表裏を置き換える')
 await tap('#copyIntent [data-action=add]')
 assert.ok(await at('#copyGo').isHidden())
 assert.ok(await at('#pieceHere').isVisible())
 await tap('#copyIntent [data-action=part]')
 assert.ok(await at('#pieceHere').isHidden())
 await tap('#copy-color')
 await tap('#otherFinger')
 assert.equal(await at('#copyGo').innerText(),'1本の色と透け感を置き換える')
 await tap('#copyGo')
 await at('#copyDlg').waitFor({state:'hidden'})
 await saved()
 const copy=expected.slice();copy[3]=copy[8]='#a38ab6'
 assert.deepEqual(await read(),copy)
 await tap('#undo');await saved()
 copy[8]='#a93558';assert.deepEqual(await read(),copy)
 await tap('#redo');await saved()
 // Add one ornament to the other nine nails, leaving each base colour intact.
 await tap('#tabs button:nth-child(6)')
 await tap('#jTypes button:first-child');await tap('#aimGo');await saved()
 const original=await snapshot(key())
 assert.equal(original.reduce((n,x)=>n+x[2],0),1)
 await tap('#openCopy');await tap('#copyIntent [data-action=add]');await tap('#pieceHere')
 await tap('#pieceDlg [data-piece="0"]')
 const targets=at('#pieceDlg [data-target]:enabled')
 assert.equal(await targets.count(),9)
 for(let i=0;i<9;i++){
  await targets.nth(i).tap()
  assert.ok((await at('#pieceApply').innerText()).startsWith((i+1)+'本に'))
 }
 await at('#pieceApply:enabled').waitFor()
 assert.match(await at('#pieceApply').innerText(),/1個ずつ追加/)
 await tap('#pieceApply');await at('#pieceDlg').waitFor({state:'hidden'});await saved()
 assert.deepEqual(await snapshot(key()),original.map(([color,back])=>[color,back,1]))
 await tap('#undo');await saved()
 assert.deepEqual(await snapshot(key()),original)
 await tap('#undo');await saved()
 console.log('PASS add without replacing colours, then restore all nine nails with one undo')
 await tap('#tabs button:nth-child(4)')
 await tap('#allArts')
 assert.equal(await at('#artGrid button').count(),44)
 const finger=await active()
 await at('#findArt').fill('天然石')
 assert.equal(await at('#artGrid button:visible').count(),1)
 assert.match(await at('#artGrid button:visible').innerText(),/天然石/)
 await tap('#closeCatalog')
 assert.deepEqual(await active(),finger)
 await tap('#allArts')
 assert.equal(await at('#findArt').inputValue(),'天然石')
 await at('#findArt').fill('')
 await tap('#artGrid button[data-art="1"]')
 await tap('#sample')
 await tap('#artSeeMix')
 await tap('#artBefore')
 await tap('#artCancel')
 await tap('#sample')
 await tap('#artSeeNew')
 await tap('#artReplace');await saved()
 await tap('#undo')
 await tap('#tabs button:first-child')
 await tap('#fitLoose')
 await at('#tipWidth').waitFor()
 await tap('#fitHand')
 await at('#tipWidth').waitFor({state:'hidden'})
 assert.deepEqual(errors,[])
 await home(1)
 await tap('header .ns-link')
 await tap('#learnNav [data-to=learnSamples]')
 await at('.setCard').last().tap()
 await tap('#setOpen');await ready()
 await at('#tipWidth').waitFor()
 await tap('#fitHand');await at('#tipWidth').waitFor({state:'hidden'})
 await tap('#tabs button:nth-child(2)')
 assert.equal(await at('#colors .on').getAttribute('aria-label'),'ラズベリー')
 await tap('#tabs button:first-child')
 await tap('#fitLoose')
 await tap('#fitAcross')
 assert.match(fitPrompt,/幅 17.0 →/)
 assert.match(fitPrompt,/輪郭の外/)
 assert.equal(await at('#tipWidth').inputValue(),'17')
 assert.deepEqual(errors,[])
 console.log('PASS groups, partial colour copy, undo/redo, art preview, hand and wide fit')
}finally{clearTimeout(stop);await browser.close()}
