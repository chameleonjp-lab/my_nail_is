// Run with Playwright WebKit against the exact files intended for deployment.
// Only the share provider is simulated. Edits go into a fresh browser profile.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
const {webkit}=createRequire(import.meta.url)('playwright')
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const browser=await webkit.launch({timeout:20000})
const stop=setTimeout(()=>{console.error('Photograph UI timeout');process.exitCode=1;browser.close().catch(()=>{})},195000)
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,acceptDownloads:true,viewport:{width:320,height:568}})
 page.setDefaultTimeout(30000)
 const errors=[]
 page.on('crash',()=>errors.push('crash'))
 page.on('pageerror',e=>errors.push(e.message))
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
 await page.route('http://localhost/**',route=>{
  const file=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(file)||file.includes('..'))return route.abort()
  return route.fulfill({path:dist+file})
 })
 await page.addInitScript(()=>{
  // Observe the strings sent to the PNG renderer without changing its output.
  const paint=CanvasRenderingContext2D.prototype.fillText
  window.sheetText=[]
  CanvasRenderingContext2D.prototype.fillText=function(...args){
   if(this.canvas.width===1680){
    if(args[2]===38)window.sheetText=[]
    window.sheetText.push(String(args[0]))
   }
   return paint.apply(this,args)
  }
  window.shareAttempts=[]
  Object.defineProperties(navigator,{
   canShare:{value:({files})=>files?.[0]?.type==='image/png'&&files[0].size>0},
   share:{value:async({files})=>{
    window.shareAttempts.push(files[0].name)
    throw new DOMException('cancel','AbortError')
   }}
  })
 })
 const at=s=>page.locator(s),tap=s=>at(s).tap()
 const ready=async()=>{
  await at('#shoot[open] #saveShot[href]').waitFor()
  await page.waitForFunction(()=>document.getElementById('photograph').naturalWidth>0)
  assert.deepEqual(errors,[])
 }
 const visible=async s=>assert.ok(await at(s).evaluate(el=>{
  const r=el.getBoundingClientRect()
  return r.width>0&&r.height>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
 }),s+' must be visible and receive touches')
 const editReady=async()=>{
  await page.waitForSelector('body[data-ns=A] .ns-root[aria-busy=false] .ns-tip')
  await tap('.ns-top [aria-label="その他の操作"]')
  await tap('.ns-modal [aria-label="従来の編集画面"]')
  await page.waitForSelector('body[data-ns=D] #openShoot')
 }
 const selected=async s=>assert.equal(await at(s).getAttribute('aria-pressed'),'true',s)
 const stored=id=>page.evaluate(key=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('nail-studio')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction(['works','designs'])
   const m=tx.objectStore('works').get(key),d=tx.objectStore('designs').get(key)
   tx.onabort=()=>{db.close();reject(tx.error)}
   tx.oncomplete=()=>{db.close();resolve({memo:m.result?.sheetMemo,design:d.result?.sel})}
  }
 }),id)
 const writeMemo=async(value,save)=>{
  await at('#sheetMemo').fill(value)
  await tap(save?'#saveMemo':'#refreshSheet')
  if(save)await at('#memoStatus').filter({hasText:'メモを保存しました'}).waitFor()
  await ready()
  assert.ok(await page.evaluate(note=>window.sheetText.some(t=>t.includes('希望')&&t.includes(note)),value),'PNG memo missing')
 }
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 await tap('#home [aria-label="新しく作る"]');await editReady()
 await tap('#tabs button:nth-child(2)')
 await tap('#colors button[aria-label="ポピー"]')
 await page.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved')
 const id=new URL(page.url()).hash.split('/')[1]
 const original=(await stored(id)).design
 assert.ok(original.R.some(n=>n.hex==='#c23731'))
 await tap('#openShoot');await ready()
 await visible('#poseTitle')
 assert.match(await at('#poseTitle').innerText(),/全10種/)
 await tap('#poseTitle')
 await page.waitForFunction(()=>document.querySelectorAll('#frames canvas').length===10||document.querySelector('#poseMessage').textContent.includes('一部'),undefined,{timeout:60000})
 await selected('#frames button:first-child')
 const cards=await at('#frames button').evaluateAll(buttons=>buttons.map(b=>{
  const c=b.querySelector('canvas')
  return {label:b.textContent,painted:!!c&&c.width>0&&c.height>0&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)}
 }))
 assert.equal(cards.length,10)
 assert.match(cards[2].label,/片手.*片手を軽く握る/)
 assert.ok(cards.every(c=>c.painted),JSON.stringify(cards))
 assert.match(cards[7].label,/両手.*10本すべて見せる/)
 assert.match(cards[5].label,/1本.*一本に寄る/)
 await tap('#frames button[data-pose="6"]');await ready()
 assert.equal(await at('#currentPose').textContent(),'10本すべて見せる')
 assert.equal(await at('#shotSide').isVisible(),false)
 await tap('#poseTitle');await selected('#frames button[data-pose="6"]')
 await tap('#frames button[data-pose="4"]');await ready()
 await tap('#tones button:last-child');await ready()
 await at('.shootChoices').evaluate(e=>e.scrollTop=e.scrollHeight)
 await visible('#shotMode')
 await tap('#endShoot');await tap('#openShoot');await ready()
 await visible('#poseTitle');await visible('#shotMode')
 assert.equal(await at('.shootChoices').evaluate(e=>e.scrollTop),0)
 assert.equal(await at('#currentPose').textContent(),'一本に寄る')
 await selected('#tones button:last-child')
 for(const [width,height] of [[568,320],[402,874]]){
  await page.setViewportSize({width,height})
  await visible('#shotMode');await visible('#saveShot');await visible('#shareShot')
 }
 console.log('PASS all ten poses, retained transparent background and restored controls')
 await tap('#shotMode button:nth-child(3)');await ready()
 await writeMemo('白い石',true)
 assert.equal((await stored(id)).memo,'白い石')
 await tap('#endShoot');await tap('#back')
 await at('#home:visible').waitFor()
 const fromList=async()=>{await at('#worksList .workPhoto').first().tap();await ready()}
 await fromList()
 assert.equal(await at('#sheetMemo').inputValue(),'白い石')
 await writeMemo('青い石',false)
 assert.equal((await stored(id)).memo,'白い石')
 await tap('#endShoot');await fromList()
 assert.equal(await at('#sheetMemo').inputValue(),'白い石')
 await writeMemo('青い石',true)
 assert.deepEqual(await stored(id),{memo:'青い石',design:original})
 await tap('#endShoot')
 await page.reload({waitUntil:'domcontentloaded'})
 await tap('#resume');await editReady()
 await tap('#openShoot');await ready()
 await tap('#shotMode button:nth-child(3)');await ready()
 assert.equal(await at('#sheetMemo').inputValue(),'青い石')
 await writeMemo('緑の石',false)
 assert.deepEqual(await stored(id),{memo:'青い石',design:original})
 console.log('PASS editor and list memo, image-only overrides, reload, design unchanged')
 await tap('#inspectSheet')
 const rows=await at('#sheetRows details').evaluateAll(items=>items.map(d=>[d.querySelector('summary').textContent,d.querySelector('p').textContent]))
 const text=await page.evaluate(()=>window.sheetText.join(''))
 assert.equal(new Set(rows.map(r=>r[0])).size,10)
 for(const [name,info] of rows)assert.ok(text.includes(name+info),'PNG differs from '+name)
 await at('#sheetRows summary').filter({hasText:'右薬指'}).tap()
 assert.match(await at('#sheetRows details[open] p').textContent(),/mm.*#[a-f0-9]{6}/i)
 await tap('#readImage')
 await page.waitForFunction(()=>document.querySelector('#sheetLarge').naturalWidth===1680)
 assert.ok(await at('#sheetLarge').evaluate(e=>e.src===document.querySelector('#saveShot').href&&e.clientWidth===e.naturalWidth))
 await tap('#closeSheet')
 assert.match(await at('#shotHint').innerText(),/ファイル[\s\S]*画像を保存/)
 await tap('#shareShot')
 assert.match(await at('#shotStatus').innerText(),/キャンセル/)
 assert.deepEqual(await page.evaluate(()=>window.shareAttempts),[await at('#saveShot').getAttribute('download')])
 const [file]=await Promise.all([page.waitForEvent('download'),tap('#saveShot')])
 assert.match(await at('#shotStatus').innerText(),/ダウンロードを開始/)
 const png=await readFile(await file.path())
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 assert.equal(png.readUInt32BE(16),1680)
 assert.equal(png.readUInt32BE(20),await at('#photograph').evaluate(e=>e.naturalHeight))
 assert.deepEqual(errors,[])
 console.log('PASS 10 accessible rows match the sheet, full resolution, cancelled share and PNG download')
}finally{clearTimeout(stop);await browser.close()}
