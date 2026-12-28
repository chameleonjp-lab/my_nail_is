// Repeat the 54 collection and 50 individual reopen operations using screen taps.
// The only storage access is a read-only assertion after the app commits.
import {collections} from '../src/collections.js'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {webkit}=createRequire(import.meta.url)('playwright')
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const begin=Date.now()
const browser=await webkit.launch({timeout:15000})
// CI must fail on stalls rather than hanging indefinitely.
const stop=setTimeout(()=>{console.error('Reopen matrix timed out');process.exitCode=1;browser.close().catch(()=>{})},Math.max(1,1020000-(Date.now()-begin)))
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:402,height:874},acceptDownloads:true})
 page.setDefaultTimeout(22000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('crash',()=>errors.push('crash'))
 page.on('dialog',async d=>{
  errors.push(d.message());await d.dismiss()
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
  assert.deepEqual(errors,[])
 }
 const home=async count=>{
  const viaLearn=(await at('#back span').innerText())==='学ぶ'
  await tap('#back')
  if(viaLearn){await at('#learn:visible').waitFor();await tap('#back')}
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
    resolve(['R','L'].flatMap(h=>x[h].map(n=>[n.hex,n.back?.hex??null,n.art??0,n.back?.art??0,n.E])))
   }
  }
 }),id)
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 const args=process.argv.slice(2)
 let count=0
 const cases=[]
 for(const [index,set] of collections.entries()){
  if(args.length&&!args.includes(set.key))continue
  for(const step of [0,1,2])for(const right of [true,false])
   cases.push({index,set,step,right,finger:set.focus,what:0})
 }
 for(const right of [true,false]){
  if(args.length&&!args.includes(right?'right':'left'))continue
  for(let finger=0;finger<5;finger++)for(let what=0;what<5;what++)cases.push({right,finger,what})
 }
 assert.ok(cases.length)
 for(const {index,set,step,right,finger,what} of cases){
  const title=[set?.key||'new',step,right?'R':'L',finger,what].join('/')
  console.log('CASE',title)
  if(set){
   await tap('#goLearn')
   await tap('#learnNav [data-to=learnSamples]')
   await at('.setCard').nth(index).tap()
   await at('#setStages button').nth(step).tap()
   await tap('#setOpen')
  }else await tap('#startNew')
  await ready()
  if(!right)await side(false)
  const buttons=at('#fingers button')
  if(!set)await buttons.nth(finger+1).tap()
  if(what!==4)await tap('#tabs button:nth-child(2)')
  if(what===1||what===3)await tap('#sides button:last-child')
  const edit=async later=>{
   if(what===4)await at('#lengthChoices button').nth(later?2:1).tap()
   else if(what>=2)await at('#finishes button').nth(later?2:1).tap()
   else await color(later?'ライラック':'ポピー')
  }
  await edit(false)
  if(!set)for(let z=0;z<6;z++)await tap('#zplus')
  await saved()
  const id=key(),before=await snapshot(id),selectedBefore=await active(),idx=(right?0:5)+finger
  assert.equal(before[idx][what],['#c23731','#c23731',1,1,15][what],title)
  await home(++count)
  await tap('#resume');await ready()
  assert.equal(key(),id)
  assert.deepEqual(await active(),selectedBefore,title)
  assert.equal(await at('#fingers button.on').count(),1)
  assert.equal(await buttons.nth(finger+(await buttons.count()===6?1:0)).getAttribute('aria-pressed'),'true')
  // Do not touch the tab, hand, finger or flip control before this change.
  await edit(true);await saved()
  before[idx][what]=['#a38ab6','#a38ab6',2,2,25][what]
  assert.deepEqual(await snapshot(id),before,title)
  await home(count)
  assert.deepEqual(errors,[])
  console.log('PASS',title)
 }
 assert.equal(count,cases.length)
 console.log('OK reopen matrix',count)
}finally{clearTimeout(stop);await browser.close()}
