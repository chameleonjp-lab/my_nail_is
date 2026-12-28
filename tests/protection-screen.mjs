// WebKit integration against the actual release bundle. Each session uses a new
// origin store. Fixture designs enter through the same file picker as user work.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {archiveFile,readArchive} from '../src/archives.mjs'
import {workFileSize} from '../src/library-ui.js'

const {webkit}=createRequire(import.meta.url)('playwright')
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const browser=await webkit.launch({timeout:20000})
const stop=setTimeout(()=>{
 console.error('Protection screen timed out')
 process.exitCode=1
 browser.close().catch(()=>{})
},210000)
const errors=[]
async function session(){
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:402,height:874},acceptDownloads:true})
 p.setDefaultTimeout(22000)
 const notices=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('crash',()=>errors.push('page crashed'))
 p.on('dialog',async d=>{
  if(d.type()==='confirm'&&d.message().includes('新しい作品として読み込みます')){
   notices.push(d.message());await d.accept()
  }else{errors.push(d.message());await d.dismiss()}
 })
 await p.route('http://localhost/**',r=>{
  const file=new URL(r.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(file)||file.includes('..'))return r.abort()
  return r.fulfill({path:dist+file})
 })
 const at=s=>p.locator(s),tap=s=>at(s).tap()
 const home=async n=>{
  await at('#home:visible').waitFor()
  await p.waitForFunction(n=>document.querySelectorAll('#worksList .work').length===n,n)
  assert.deepEqual(errors,[])
 }
 const importFile=async(data,n)=>{
  const [pick]=await Promise.all([p.waitForEvent('filechooser'),tap('#archiveRead')])
  const before=notices.length
  await pick.setFiles({name:'work.nailstudio',mimeType:'application/octet-stream',buffer:data})
  await home(n)
  assert.equal(notices.length,before+1)
  assert(notices.at(-1).includes(workFileSize(data.length)),notices.at(-1))
 }
 await p.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 await home(0)
 return {p,at,tap,home,importFile}
}
const fixture=(name,favorite,offset)=>{
 const hand=k=>Array.from({length:5},(_,j)=>{
  const i=k+j
  const gem={kind:i%4,size:1,u:.5,v:.55,angle:0,color:'#F1DCE2'}
  return {cap:true,j:i,E:7,art:0,hex:'#'+(0xab1000+offset+i).toString(16),label:name+'表'+i,
   parts:[gem],back:{hex:'#'+(0x352000+offset+i).toString(16),label:name+'裏'+i,parts:[{...gem,kind:1,u:.45}]}}
 })
 return {meta:{name,favorite,side:'R',sheetMemo:name+'の希望'},sel:{R:hand(0),L:hand(5)}}
}
const signature=sel=>[...sel.R,...sel.L].map(n=>[n.j,n.E,n.cap,n.hex,n.parts,n.back?.hex,n.back?.parts])
try{
 assert.equal(workFileSize(1),'1バイト')
 assert.equal(workFileSize(1289),'1.3 KB（1,289バイト）')
 for(const n of [999999,1000000,1048576])assert(!workFileSize(n).startsWith('0'))
 const {p,at,tap,home,importFile}=await session()
 const key=()=>new URL(p.url()).hash.split('/')[1]
 const ready=async()=>{
  await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden&&!!document.querySelector('#fingers .on'))
  assert.deepEqual(errors,[])
 }
 const card=name=>at('#worksList .work').filter({hasText:name})
 const manage=name=>card(name).locator('.workMore').tap()
 const noCompare=async()=>{
  await tap('#workTitle')
  await at('#workDlg .archiveInfo').filter({hasText:'別案を作ると見比べられます'}).waitFor()
  assert(!await at('#archiveCompare').isVisible())
  assert(await at('#archiveFork').isVisible())
  await tap('#closeWork')
 }
 const snapshot=(id,store='designs')=>p.evaluate(([id,store])=>new Promise((ok,no)=>{
  const r=indexedDB.open('nail-studio')
  r.onerror=()=>no(r.error)
  r.onsuccess=()=>{
   const db=r.result,q=db.transaction(store).objectStore(store).get(id)
   q.onerror=()=>{db.close();no(q.error)}
   q.onsuccess=()=>{db.close();ok(q.result??null)}
  }
 }),[id,store])
 const download=async names=>{
  const link=at('#archiveDownload a[download]')
  await link.waitFor()
  const summary=await at('#archiveDownload p').textContent()
  const title=await link.getAttribute('download')
  const [dl]=await Promise.all([p.waitForEvent('download'),link.tap()])
  const chunks=[]
  for await(const chunk of await dl.createReadStream())chunks.push(chunk)
  assert.equal(await dl.failure(),null)
  const bytes=Buffer.concat(chunks)
  assert(summary.includes(workFileSize(bytes.length)),summary)
  assert(summary.includes(names.length+'点'))
  for(const name of names)assert(summary.includes('「'+name+'」'))
  let seq=0
  const rows=await readArchive(new Blob([bytes]),()=>String(++seq))
  assert.deepEqual(rows.map(x=>x.meta.name).sort(),[...names].sort())
  await tap('#archiveDownloadClose')
  return {bytes,title}
 }
 // An untouched draft may have a browser back-swipe guard entry. Neither
 // back nor forward through it should create an empty row or signal deletion.
 await tap('#startNew');await ready();const draft=key()
 await noCompare()
 await tap('#back');await home(0)
 for(let i=0;i<2;i++){
  await p.goBack();await ready();assert.equal(key(),draft)
  await p.goForward();await home(0)
 }
 assert.equal(await snapshot(draft,'works'),null)
 console.log('PASS fresh work, history and no comparison target')

 const spring=fixture('桜',false,0),plum=fixture('梅',true,32)
 const input=async row=>Buffer.from(await (await archiveFile([row])).arrayBuffer())
 await importFile(await input(spring),1)
 await card('桜').locator('.workOpen').tap();await ready()
 const original=key(),expected=signature(spring.sel)
 assert.deepEqual(signature((await snapshot(original)).sel),expected)
 await noCompare()
 await tap('#tabs button:nth-child(2)');await tap('#mixBase')
 await at('#code').fill('#1234');await tap('#applyMix')
 await at('#codeMsg').filter({hasText:/6文字/}).waitFor()
 assert(await at('#mix').isVisible())
 await tap('#cancelMix')
 await tap('#workTitle')
 await at('#workNameInput').fill('春のイベント')
 assert(await at('#archiveSavedName').isVisible())
 await tap('#archiveOne')
 const named=await download(['春のイベント'])
 assert.equal(named.title,'春のイベント.nailstudio')
 await tap('#archiveSavedName');await download(['桜'])
 await tap('#closeWork');await tap('#back');await home(1)
 assert.deepEqual(signature((await snapshot(original)).sel),expected)
 await manage('桜');await tap('#rememberWork')
 await at('#workDlg').waitFor({state:'hidden'})
 assert.deepEqual(signature((await snapshot('marked:'+original)).sel),expected)
 console.log('PASS invalid colour, pending name, confirmed name and exact file sizes')
 await importFile(await input(plum),2)
 const search=at('input[aria-label="作品を検索"]')
 const batch=async(mode,names)=>{
  await tap('#archiveAll');await tap(mode)
  return (await download(names)).bytes
 }
 await search.fill('梅')
 assert.match(await at('#workCount').textContent(),/1点.*全2点/)
 const filtered=await batch('#archiveVisible',['梅'])
 const all=await batch('#archiveEverything',['桜','梅'])
 await search.fill('見つからない')
 await tap('#archiveAll')
 assert(await at('#archiveVisible').isDisabled())
 assert(await at('#archiveEverything').isEnabled())
 await tap('#archiveScopeClose')
 await search.fill('');await tap('#archiveFav')
 const favourite=await batch('#archiveVisible',['梅'])
 await tap('#archiveFav')
 const plain=await batch('#archiveEverything',['桜','梅'])
 console.log('PASS filter, empty result, favourites and all work names within downloads')

 const bin=name=>at('#recentWorks .archiveTools').filter({hasText:name})
 const drop=async(name,left)=>{
  await manage(name);await tap('#dropWork')
  assert.match(await at('#dropWork').innerText(),/60秒/)
  await tap('#dropWork');await home(left)
  await bin(name).filter({hasText:/残り\d+秒/}).waitFor()
 }
 for(const order of [['桜','梅'],['梅','桜']]){
  await drop('桜',1);await drop('梅',0)
  assert.equal(await at('#recentWorks button:visible').count(),2)
  for(const [i,name] of order.entries()){
   await bin(name).locator('button').tap();await home(i+1)
   await card(name).waitFor()
  }
  await at('#recentWorks').waitFor({state:'hidden'})
  assert.deepEqual(signature((await snapshot(original)).sel),expected)
  assert.deepEqual(signature((await snapshot('marked:'+original)).sel),expected)
 }
 console.log('PASS deleting two works and recovering them in both orders')
 await card('桜').locator('.workOpen').tap();await ready()
 assert.equal(key(),original)
 await tap('#workTitle');await at('#archiveCompare').waitFor();await tap('#closeWork')
 const reset=async()=>{
  await tap('#moreToggle');await tap('#reset')
  await at('#resetDialog[open]').waitFor()
 }
 await reset()
 const contrast=await at('#confirmReset').evaluate(button=>{
  const style=getComputedStyle(button)
  const light=rgb=>rgb.match(/\d+/g).slice(0,3).reduce((sum,c,i)=>{
   const n=Number(c)/255
   return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
  },0)
  const a=light(style.backgroundColor),b=light(style.color)
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
 })
 assert(contrast>=4.5,'Reset contrast '+contrast)
 await tap('#cancelReset')
 assert.deepEqual(signature((await snapshot(original)).sel),expected)
 assert.equal(await snapshot('reset:'+original),null)
 // Reject only the reset checkpoint write. The regular save must succeed.
 await p.evaluate(()=>{
  const proto=IDBObjectStore.prototype,put=proto.put
  window.refusals=0
  window.resumeCheckpoints=()=>{proto.put=put;delete window.resumeCheckpoints}
  proto.put=function(...args){
   if(this.name==='designs'&&String(args[0]?.id).startsWith('reset:')){
    window.refusals++
    throw new DOMException('Test checkpoint refusal','QuotaExceededError')
   }
   return put.apply(this,args)
  }
 })
 await reset();await tap('#confirmReset')
 await at('#resetStatus').filter({hasText:/中止/}).waitFor()
 assert.equal(await p.evaluate(()=>window.refusals),1)
 assert.deepEqual(signature((await snapshot(original)).sel),expected)
 assert.equal(await snapshot('reset:'+original),null)
 await p.evaluate(()=>window.resumeCheckpoints())
 await tap('#confirmReset')
 await at('#resetDialog').waitFor({state:'hidden'})
 await ready()
 await p.waitForFunction(()=>document.querySelector('#saved')?.dataset.status==='saved')
 const cleared=(await snapshot(original)).sel
 assert([...cleared.R,...cleared.L].every(n=>n.j===5&&!n.back?.parts&&!n.parts))
 for(const prefix of ['marked:','reset:'])assert.deepEqual(signature((await snapshot(prefix+original)).sel),expected)
 await p.reload({waitUntil:'domcontentloaded'});await ready()
 await tap('#workTitle');await tap('#seeReset')
 await at('#priorDlg .archiveCanvas canvas').waitFor()
 await tap('#restoreBefore')
 await p.waitForFunction(id=>location.hash.startsWith('#make/')&&location.hash!=='#make/'+id,original)
 await ready()
 assert.notEqual(key(),original)
 assert.deepEqual(signature((await snapshot(key())).sel),expected)
 assert.deepEqual(signature((await snapshot('marked:'+original)).sel),expected)
 assert.deepEqual(signature((await snapshot(original)).sel),signature(cleared))
 assert.deepEqual(errors,[])
 console.log('PASS contrast, cancel, quota refusal and recovery after reload of ten fronts, backs, shapes and ornaments')
 await p.close()
 // Import the real downloads into unrelated blank WebKit contexts. No
 // information from the source library is available to the receiving page.
 for(const [data,names] of [[filtered,['梅']],[favourite,['梅']],[plain,['桜','梅']],[all,['桜','梅']],[named.bytes,['春のイベント']]]){
  const dest=await session()
  await dest.importFile(data,names.length)
  const namesShown=async()=> (await dest.at('#worksList .workOpen b').allTextContents()).map(s=>s.replace(/^★\s*/,'')).sort()
  assert.deepEqual(await namesShown(),[...names].sort())
  if(data===named.bytes){
   await dest.importFile(data,2)
   assert.deepEqual(await namesShown(),['春のイベント','春のイベント・読込1'])
  }
  await dest.p.close()
 }
 assert.deepEqual(errors,[])
 console.log('PASS independent imports, names, counts and duplicate preservation')
}finally{clearTimeout(stop);await browser.close()}
