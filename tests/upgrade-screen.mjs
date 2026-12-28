// Playwright WebKit. Supply a checkout of #23 under prior/ or set STUDIO_OLD_DIST.
import assert from 'node:assert/strict'
import {webkit} from 'playwright'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const browser=await webkit.launch()
try{
 const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:402,height:874}})
 const errors=[]
 const open=async folder=>{
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
  page.setDefaultTimeout(30000)
  await page.route('http://localhost/**',r=>{
   const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
   if(!/^[\w./-]+$/.test(name)||name.includes('..'))return r.abort()
   return r.fulfill({path:resolve(folder,name)})
  })
  await page.goto('http://localhost/')
  return page
 }
 const old=await open(process.env.STUDIO_OLD_DIST||resolve(root,'prior/dist'))
 await old.tap('#startNew')
 await old.waitForFunction(()=>document.querySelector('#load').hidden&&document.body.dataset.page==='make')
 await old.tap('#tabs button:nth-child(2)')
 await old.tap('#colors button[aria-label="ポピー"]')
 await old.waitForFunction(()=>document.querySelector('#saved').textContent==='保存済み')
 const id=new URL(old.url()).hash.split('/')[1]
 assert.ok(id)
 const read=(page,key)=>page.evaluate(async key=>{
  const get=q=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
  const db=await get(indexedDB.open('nail-studio'))
  try{return await get(db.transaction('designs').objectStore('designs').get(key))}finally{db.close()}
 },key)
 const original=await read(old,id)
 assert.equal(original.v,1)
 const page=await open(resolve(root,'dist'))
 await page.waitForFunction(()=>document.querySelector('#worksWhy').textContent.includes('古い画面'))
 assert.equal(await page.textContent('#worksWarn'),'閉じると消えます')
 await old.close()
 // Wait for the pending browser upgrade to settle before tapping Retry.
 await page.waitForFunction(()=>new Promise(ok=>{
  const r=indexedDB.open('nail-studio')
  r.onsuccess=()=>{ok(r.result.version===2);r.result.close()}
  r.onerror=()=>ok(false)
 }))
 await page.tap('#archiveRetry')
 await page.waitForSelector('#worksList .work')
 assert.deepEqual(await read(page,id),original)
 await page.tap('#resume')
 await page.waitForFunction(()=>document.querySelector('#load').hidden&&document.body.dataset.page==='make')
 await page.tap('#tabs button:nth-child(2)')
 await page.tap('#colors button[aria-label="ライラック"]')
 await page.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved')
 const current=await read(page,id)
 assert.equal(current.v,2)
 const changed=['L','R'].flatMap(side=>current.sel[side].filter((s,i)=>s.hex!==original.sel[side][i].hex))
 assert.equal(changed.length,1)
 assert.equal(changed[0].hex,'#a38ab6')
 assert.deepEqual((await read(page,'legacy:'+id)).sel,original.sel)
 const rejected=await page.evaluate(()=>new Promise(ok=>{
  const r=indexedDB.open('nail-studio',1)
  r.onsuccess=()=>{r.result.close();ok(false)}
  r.onerror=()=>ok(r.error.name)
 }))
 assert.equal(rejected,'VersionError')
 assert.deepEqual(await read(page,id),current)
 assert.deepEqual(errors,[])
 console.log('PASS old tab, retry, unchanged v1, one-nail v2, original retained, old writer blocked')
}finally{await browser.close()}
