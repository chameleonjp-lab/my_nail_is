// Black-box smoke test for the built application, including WebKit's own
// IndexedDB transaction rollback and the bytes from an actual download.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {webkit}=createRequire(import.meta.url)('playwright')
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const begin=Date.now()
const browser=await webkit.launch({timeout:15000})
// CI must fail on stalls rather than hanging indefinitely.
const stop=setTimeout(()=>{console.error('Storage UI timed out');process.exitCode=1;browser.close().catch(()=>{})},Math.max(1,180000-(Date.now()-begin)))
try{
 const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:402,height:874},acceptDownloads:true})
 context.setDefaultTimeout(22000)
 const page=await context.newPage()
 const errors=[]
 let accepted=0
 page.on('pageerror',e=>errors.push(e.message))
 page.on('crash',()=>errors.push('crash'))
 page.on('dialog',async d=>{
  if(d.type()==='confirm'&&d.message().includes('新しい作品として読み込みます')){accepted++;await d.accept()}
  else{errors.push(d.message());await d.dismiss()}
 })
 await context.route('http://localhost/**',route=>{
  const file=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(file)||file.includes('..'))return route.abort()
  return route.fulfill({path:dist+file})
 })
 const at=s=>page.locator(s),tap=s=>at(s).tap()
 const key=()=>new URL(page.url()).hash.split('/')[1]
 const ready=async(target=page)=>{
  await target.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load')?.hidden&&!!document.querySelector('#fingers .on'))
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
 const snapshot=(id,target=page)=>target.evaluate(id=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('nail-studio')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,read=db.transaction('designs').objectStore('designs').get(id)
   read.onerror=()=>{db.close();reject(read.error)}
   read.onsuccess=()=>{
    db.close()
    if(!read.result){reject(Error('Missing stored design '+id));return}
    const x=read.result.sel
    resolve(['R','L'].flatMap(h=>x[h].map(n=>[n.hex,n.back?.hex??null])))
   }
  }
 }),id)
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 await tap('#startNew');await ready()
 await tap('#tabs button:nth-child(2)')
 await side(false)
 await at('#fingers button').filter({hasText:/^薬指$/}).tap()
 await color('ポピー')
 await tap('#sides button:last-child')
 await color('ライラック')
 await saved()
 const original=key(),before=await snapshot(original)
 assert.deepEqual(before[8],['#c23731','#a38ab6'])
 await home(1)
 await tap('#resume');await ready()
 assert.equal(key(),original)
 // The very next edit must target the same nail without tapping it again.
 assert.deepEqual(await active(),['左手','薬指','裏'])
 await color('シェルピンク');await saved()
 before[8][1]='#e8b7ab'
 assert.deepEqual(await snapshot(original),before,'only the left ring underside should change')
 console.log('PASS reopen without reselecting, no unintended changes on either hand')

 await side(true)
 await at('#fingers button').filter({hasText:/^親指$/}).tap()
 await tap('#sides button:first-child')
 assert.deepEqual(await active(),['右手','親指','表'])
 await tap('#workTitle');await tap('#archiveFork')
 await at('#workDlg').waitFor({state:'hidden'})
 const variant=key()
 assert.notEqual(variant,original)
 await color('ダスティローズ');await saved()
 const alternate=before.map(x=>[...x]);alternate[0][0]='#cf8691'
 assert.deepEqual(await snapshot(variant),alternate)
 assert.deepEqual(await snapshot(original),before)
 await tap('#workTitle');await tap('#archiveCompare')
 await at('#variantCompare .archiveCanvas canvas:first-child:visible').waitFor()
 assert.equal(await at('#variantCompare canvas').count(),2)
 await tap('#variantFlip')
 await at('#variantCompare .archiveCanvas canvas:last-child:visible').waitFor()
 assert.equal(await at('#variantCompare canvas:visible').count(),1)
 await tap('#variantCompareClose');await tap('#closeWork')
 console.log('PASS branch, compare and original isolation')

 // Interrupt only the design write after the paired metadata write. Restore
 // the original browser method before continuing to edit.
 await page.evaluate(()=>{
  const proto=IDBObjectStore.prototype,put=proto.put
  window.restoreStudioPut=()=>{proto.put=put;delete window.restoreStudioPut}
  proto.put=function(...args){
   if(this.name==='designs')throw new DOMException('Test write rejected','QuotaExceededError')
   return put.apply(this,args)
  }
 })
 await color('ポピー')
 await page.waitForFunction(()=>document.querySelector('#saved').textContent==='保存できません')
 await tap('#back');await at('#failedSave[open]').waitFor()
 await tap('#stayWork')
 await page.waitForFunction(id=>location.hash==='#make/'+id&&!document.querySelector('main').inert,variant)
 assert.deepEqual(await snapshot(variant),alternate)
 assert(await at('#undo').isEnabled())
 await page.evaluate(()=>window.restoreStudioPut())
 await tap('#undo');await saved()
 assert.equal(await at('#colors .on').getAttribute('aria-label'),'ダスティローズ')
 assert.deepEqual(await snapshot(variant),alternate)
 console.log('PASS failed save, durable rollback, editor and undo preserved')

 // The file must restore brush controls, even on a new device with a
 // different set of defaults. Use the ordinary visible drawing controls.
 await tap('#tabs button:nth-child(3)')
 await at('#mirror').selectOption('side')
 await at('#steady').selectOption('0')
 await at('#where').selectOption('under')
 await at('#taper').check()
 await at('#tidy').uncheck()
 await tap('#tabs button:nth-child(2)')
 await tap('#workTitle');await tap('#archiveOne')
 const [download]=await Promise.all([page.waitForEvent('download'),tap('#archiveDownload a[download]')])
 const chunks=[]
 for await(const chunk of await download.createReadStream())chunks.push(chunk)
 const file=Buffer.concat(chunks)
 assert.equal(await download.failure(),null)
 assert.equal(file.toString('ascii',0,4),'NST1')
 await tap('#archiveDownloadClose');await tap('#closeWork')
 await home(2)
 const [chooser]=await Promise.all([page.waitForEvent('filechooser'),tap('#archiveRead')])
 await chooser.setFiles({name:'test.nailstudio',mimeType:'application/octet-stream',buffer:file})
 await page.waitForFunction(()=>document.querySelectorAll('#worksList .work').length===3)
 assert.equal(accepted,1)
 assert.match(await at('#resumeName').innerText(),/・読込1$/)
 await tap('#resume');await ready()
 const restored=key()
 assert(![variant,original].includes(restored))
 assert.deepEqual(await active(),['右手','親指','表'])
 assert.deepEqual(await snapshot(restored),alternate)
 await color('ライラック');await saved()
 assert.equal((await snapshot(restored))[0][0],'#a38ab6')
 assert.deepEqual(await snapshot(variant),alternate)
 assert.deepEqual(await snapshot(original),before)
 assert.deepEqual(errors,[])
 console.log('PASS archive download, fresh import, independent edits',file.length,'bytes',Date.now()-begin,'ms')

 // Set a checkpoint, change the work, reload and restore to a different ID.
 await home(3)
 const actions=()=>at('#worksList .workMore').first().tap()
 await actions();await tap('#rememberWork')
 await tap('#resume');await ready()
 await color('ポピー');await saved()
 await home(3);await page.reload({waitUntil:'domcontentloaded'})
 await actions();await tap('#seeBefore');await at('#priorDlg canvas').waitFor()
 await tap('#restoreBefore')
 await page.waitForFunction(()=>document.querySelectorAll('#worksList .work').length===4)
 await tap('#resume');await ready()
 assert.notEqual(key(),restored)
 assert.equal((await snapshot(key()))[0][0],'#a38ab6')
 assert.equal((await snapshot(restored))[0][0],'#c23731')
 await page.goto('http://localhost/#make/'+restored)
 await page.waitForFunction(()=>document.querySelector('#colors .on')?.getAttribute('aria-label')==='ポピー')
 await color('ライラック');await saved()
 console.log('PASS checkpoint preview, reload and recovery as an independent work')

 // Two real tabs open the same record. The second save must fork.
 const peer=await context.newPage()
 let conflicts=0
 peer.on('pageerror',err=>errors.push(err.message))
 peer.on('dialog',async d=>{
  if(d.message().includes('別の画面の変更を守るため'))conflicts++
  else errors.push(d.message())
  await d.accept()
 })
 await peer.goto(page.url(),{waitUntil:'domcontentloaded'})
 await peer.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
 await page.bringToFront()
 await color('ポピー');await saved()
 await peer.bringToFront()
 await peer.locator('#lr button:last-child').tap()
 await peer.waitForFunction(()=>document.querySelector('#load').hidden&&document.querySelector('#lr .on').textContent==='左手')
 await peer.locator('#fingers button').filter({hasText:/^小指$/}).tap()
 await peer.locator('#colors button[aria-label="シェルピンク"]').tap()
 await peer.waitForFunction(k=>location.hash!=='#make/'+k&&document.querySelector('#saved').dataset.status==='saved',restored)
 const concurrent=new URL(peer.url()).hash.split('/')[1]
 assert.equal(conflicts,1)
 await page.bringToFront()
 const first=await snapshot(restored),second=await snapshot(concurrent)
 assert.equal(first[0][0],'#c23731')
 assert.equal(second[0][0],'#a38ab6')
 assert.equal(second[9][0],'#e8b7ab')
 assert.notEqual(first[9][0],second[9][0])
 assert.deepEqual(errors,[])
 console.log('PASS concurrent tabs retain distinct records')
 await context.close()

 // Use a separate empty browser for each first edit. No warmed-up hand or
 // thumbnail from the first import should hide a loading race in the second.
 for(const immediate of [false,true]){
  const dest=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  dest.setDefaultTimeout(22000)
  await dest.route('http://localhost/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
   if(!/^[\w./-]+$/.test(path)||path.includes('..'))return route.abort()
   return route.fulfill({path:dist+path})
  })
  const fresh=await dest.newPage()
  fresh.on('pageerror',err=>errors.push(err.message))
  fresh.on('dialog',async d=>{if(!d.message().includes('新しい作品として読み込みます'))errors.push(d.message());await d.accept()})
  await fresh.goto('http://localhost/',{waitUntil:'domcontentloaded'})
  const get=selector=>fresh.locator(selector)
  const [pick]=await Promise.all([fresh.waitForEvent('filechooser'),get('#archiveRead').tap()])
  await pick.setFiles({name:'copy.nailstudio',mimeType:'application/octet-stream',buffer:file})
  await fresh.waitForFunction(()=>document.querySelectorAll('#worksList .work').length===1)
  const poppy=get('#colors button[aria-label="ポピー"]')
  await get('#resume').tap()
  if(!immediate){
   await ready(fresh)
   assert.equal(await get('#colors .on').getAttribute('aria-label'),'ダスティローズ')
   assert.equal(await get('#fingers .on').innerText(),'親指')
   assert.deepEqual(await snapshot(new URL(fresh.url()).hash.split('/')[1],fresh),alternate)
  }
  // In the immediate case only tap's own actionability checks may delay the first edit.
  await poppy.tap()
  assert.equal(await get('#colors .on').getAttribute('aria-label'),'ポピー','the first tap must change the nail')
  await fresh.waitForFunction(()=>document.querySelector('#saved')?.dataset.status==='saved')
  const transferred=new URL(fresh.url()).hash.split('/')[1]
  const expected=alternate.map(pair=>[...pair])
  expected[0][0]='#c23731'
  assert.deepEqual(await snapshot(transferred,fresh),expected,'only the right thumb front should change')
  await fresh.reload({waitUntil:'domcontentloaded'})
  await ready(fresh)
  assert.equal(new URL(fresh.url()).hash.split('/')[1],transferred)
  assert.deepEqual(await snapshot(transferred,fresh),expected)
  assert.equal(await get('#colors .on').getAttribute('aria-label'),'ポピー')
  assert.equal(await get('#fingers .on').innerText(),'親指')
  await get('#tabs button:nth-child(3)').tap()
  for(const [k,value] of [['mirror','side'],['steady','0'],['where','under']])assert.equal(await get('#'+k).inputValue(),value)
  assert.equal(await get('#taper').isChecked(),true)
  assert.equal(await get('#tidy').isChecked(),false)
  // Switch hands without editing. The comparison/photo hand and editing
  // hand must agree, including after a delayed thumbnail write.
  await get('#lr button:last-child').tap()
  await fresh.waitForFunction(()=>document.querySelector('#load').hidden&&document.querySelector('#lr .on').textContent==='左手')
  await get('#back').tap()
  await get('#home:visible').waitFor()
  const faces=await fresh.evaluate(()=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('nail-studio')
   req.onerror=()=>reject(req.error)
   req.onsuccess=()=>{
    const db=req.result,read=db.transaction('works').objectStore('works').getAll()
    read.onerror=()=>{db.close();reject(read.error)}
    read.onsuccess=()=>{db.close();const row=read.result[0];resolve([row.side,row.cursor.side])}
   }
  }))
  assert.deepEqual(faces,['L','L'])
  console.log('PASS brush settings on another browser and view-only hand changes')
  assert.deepEqual(errors,[])
  console.log('PASS transfer to empty browser, new edit, reload',immediate?'immediate tap':'after ready')
  await dest.close()
 }
}finally{clearTimeout(stop);await browser.close()}
