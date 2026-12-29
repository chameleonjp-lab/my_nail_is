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
 let last=''
 const at=s=>p.locator(s)
 const tap=async s=>{last=s;await at(s).tap()}
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
 const key=()=>new URL(p.url()).hash.split('/')[1]
 const ready=async()=>{await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden&&document.querySelector('#fingers .on'));await editor(p)}
 const saved=()=>p.waitForFunction(()=>document.querySelector('#saved')?.dataset.status==='saved')
 const read=(id,fixture=false)=>p.evaluate(([id,fixture])=>new Promise((ok,no)=>{
  const db=indexedDB.open('nail-studio')
  db.onsuccess=()=>{
   const t=db.result.transaction(['designs','works'],fixture?'readwrite':'readonly')
   const designs=t.objectStore('designs'),r=designs.get(id),meta=t.objectStore('works').get(id)
   // A tiny existing stone opposite the tip, on both nails.
   r.onsuccess=()=>{
    if(!fixture)return
    const row=r.result
    for(const hand of ['R','L'])row.sel[hand][3].parts=[{kind:2,size:1.2,u:.46,v:.75,color:'#c9d3e7',angle:0}]
    row.sel.R[3].back.seals=[{kind:'water',pattern:0,x:.45,y:.6,size:1,angle:10,edge:0,opacity:95}]
    row.sel.L[3].sheer=1
    designs.put(row)
   }
   t.oncomplete=()=>{
    db.result.close()
    if(!r.result)return no(Error('missing '+id))
    const trimmed=JSON.stringify(r.result.sel,(k,x)=>{
     if(!ArrayBuffer.isView(x))return x
     // Compare every byte, including the nested painted layer.
     return btoa(Array.from(new Uint8Array(x.buffer,x.byteOffset,x.byteLength),b=>String.fromCharCode(b)).join(''))
    })
    ok({sel:JSON.parse(trimmed),rev:meta.result?.rev})
   }
   t.onabort=()=>no(t.error)
  }
 }),[id,fixture])
 const visible=()=>p.evaluate(()=>['lr','fingers','tabs','sides'].map(id=>document.querySelector('#'+id+' .on')?.textContent))
 const status=()=>p.waitForFunction(()=>document.querySelector('#pieceApply')&&document.querySelector('#pieceNotice')?.textContent!=='大きさと重なりを確認しています…')
 const checkWidth=async()=>{
  assert(await at('#pieceDlg').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 try{
 await p.goto('http://localhost/')

 await tap('header .ns-link');await tap('#learnNav [data-to=learnSamples]')
 await at('.setCard').nth(4).tap()
 await tap('#setOpen');await ready();await tap('#workTitle');await tap('#archiveKeep');await saved()
 const source=key(),original=await read(source)
 assert.equal(original.sel.R[2].parts[0].kind,12)
 await tap('#back');await at('#learn:visible').waitFor();await tap('#back')
 await at('#worksList .work img').first().waitFor()
 await tap('#home .ns-acts .ns-fill');await ready();await tap('#tabs button:nth-child(2)')
 await at('#fingers button').filter({hasText:/^薬指$/}).tap()
 await tap('#colors button[aria-label="ライラック"]')
 await tap('#sides button:last-child')
 await tap('#colors button[aria-label="ポピー"]')
 await tap('#sides button:first-child')
 await tap('#tabs button:nth-child(3)')
 await p.mouse.move(162,245);await p.mouse.down();await p.mouse.move(234,245,{steps:8});await p.mouse.up()
 await saved()
 const target=key()
 await tap('#back');await at('#home:visible').waitFor()
 await p.waitForFunction(()=>document.querySelectorAll('#worksList .work img').length===2)
 const before=await read(target,true)
 assert(before.sel.R[3].layer?.$canvas)
 assert.equal(before.sel.R[3].back.hex,'#c23731')
 await tap('#resume');await ready();assert.equal(key(),target)
 const focus=await visible()
 const pick=async()=>{
  await tap('#openCopy');await tap('#copyIntent [data-action=add]');await tap('#pieceOther')
  await tap('[data-work="'+source+'"]');await checkWidth()
  await tap('[data-from=R2]');await at('.pieceOrigin canvas').waitFor()
  await tap('[data-piece="0"]');await checkWidth()
 }
 const select=async k=>{await tap('[data-target='+k+']');await status()}
 const verify=async()=>{
  assert.equal(await at('#pieceNotice').innerText(),'')
  assert.equal(await at('#pieceApply').innerText(),'2本にリボンを1個ずつ追加')
  assert(await at('#pieceApply').isEnabled())
  assert.equal(await at('.pieceStrip canvas:visible').count(),2)
  assert(await at('.pieceStrip').evaluate(el=>[...el.children].every(node=>{
   const [a,b]=node.querySelectorAll('canvas')
   return a.toDataURL()!==b.toDataURL()
  })))
 }
 for(const [width,height] of [[320,568],[390,844],[430,932],[402,874]]){
  await p.setViewportSize({width,height})
  await pick();await select('R3');await select('L3');await verify()
  await tap('#pieceCompare')
  assert.equal(await at('#pieceCompare').innerText(),'追加後を見る')
  await tap('#pieceClose')
  await at('#copyDlg').waitFor({state:'hidden'})
  assert.deepEqual(await read(target),before)
  assert.deepEqual(await visible(),focus)
  console.log('PASS preview, cancel, selection and width',width)
 }
 await pick();await select('R3');await select('L3')
 await tap('#pieceApply');await at('#pieceDlg').waitFor({state:'hidden'});await saved()
 assert.equal(key(),target)
 const changed=await read(target)
 const stripped=structuredClone(changed.sel)
 for(const side of ['R','L']){
  const ribbon=stripped[side][3].parts.pop()
  assert.equal(ribbon.kind,12);assert.equal(ribbon.color,'#cb1122')
  assert.equal(ribbon.angle,18)
 }
 assert.deepEqual(stripped,before.sel)
 assert.deepEqual((await read('before:'+target)).sel,before.sel)
 await tap('#undo');await saved();assert.deepEqual((await read(target)).sel,before.sel)
 await tap('#redo');await saved();assert.deepEqual((await read(target)).sel,changed.sel)
 console.log('PASS 8 taps, two independent ribbons, original ink, stone, underside, checkpoint, undo and redo')
 await pick();await select('L1');await select('R3')
 assert(await at('#pieceApply').isDisabled())
 assert.match(await at('#pieceNotice').innerText(),/右薬指.*重な/)
 await tap('#pieceClose');await at('#copyDlg').waitFor({state:'hidden'})
 assert.deepEqual((await read(target)).sel,changed.sel)
 await p.reload({waitUntil:'domcontentloaded'});await ready()
 await tap('#tabs button:nth-child(6)')
 await tap('#jPrevious')
 await at('#jAngle').press('ArrowRight');await saved()
 const edited=await read(target)
 assert.notEqual(edited.sel.R[3].parts[1].angle,18)
 assert.deepEqual(edited.sel.L,changed.sel.L)
 await p.reload({waitUntil:'domcontentloaded'});await ready()
 assert.deepEqual((await read(target)).sel,edited.sel)
 assert.deepEqual(await read(source),original)
 await tap('#openCopy');await tap('#copyIntent [data-action=add]');await tap('#pieceHere')
 await tap('[data-piece="1"]')
 assert(await at('[data-target=R3]').isDisabled())
 await select('L2')
 await tap('#pieceMirror');await status()
 assert.equal(await at('#pieceSize option').count(),5)
 for(const value of await at('#pieceSize option').evaluateAll(options=>options.map(o=>o.value))){
  await at('#pieceSize').selectOption(value);await status()
  assert.equal(await at('#pieceSize').inputValue(),value)
 }
 await at('#pieceSize').selectOption('70');await status()
 assert(await at('#pieceApply').isEnabled())
 await tap('#pieceBackup')
 await tap('#pieceApply');await at('#pieceDlg').waitFor({state:'hidden'});await saved()
 const local=await read(target),copy=local.sel.L[2].parts[0]
 assert.equal(copy.kind,12)
 assert(copy.size<edited.sel.R[3].parts[1].size)
 assert(Math.abs(copy.u+edited.sel.R[3].parts[1].u-1)<1e-9)
 assert.equal(copy.angle,-edited.sel.R[3].parts[1].angle)
 assert.deepEqual((await read('before:'+target)).sel,before.sel)
 console.log('PASS current nail selection, independent mirrored copy, auto checkpoint off')
 // Fail the design write after the automatic checkpoint was saved.
 await p.evaluate(id=>{
  const proto=IDBObjectStore.prototype,put=proto.put
  proto.put=function(value,...args){
   if(this.name==='designs'&&value.id===id)throw new DOMException('Simulated full disk','QuotaExceededError')
   return put.call(this,value,...args)
  }
  window.restoreStorage=()=>{proto.put=put}
 },target)
 await tap('#openCopy');await tap('#copyIntent [data-action=add]');await tap('#pieceHere');await tap('[data-piece="1"]')
 await select('L0');await tap('#pieceApply')
 await p.waitForFunction(()=>document.querySelector('#saved')?.textContent==='保存できません')
 assert.deepEqual(await read(target),local)
 assert.deepEqual((await read('before:'+target)).sel,local.sel)
 await p.evaluate(()=>window.restoreStorage())
 await tap('#retrySave');await saved()
 assert.deepEqual((await read('before:'+target)).sel,local.sel)
 assert.equal((await read(target)).sel.L[0].parts[0].kind,12)
 console.log('PASS checkpoint preserves the last saved design on failure, then retry succeeds')
 assert.deepEqual(errors,[])
 console.log('PASS rejected overlap leaves both nails unchanged, angle edit and reload, source revision untouched')
 }catch(e){
  console.log('Last tap',last,await p.evaluate(()=>[document.querySelector('#pieceNotice')?.textContent,document.querySelector('#saved')?.textContent,document.querySelector('#jTitle')?.textContent]).catch(()=>[]))
  throw e
 }
}finally{await browser.close()}
