require('./local.cjs').suite(async({p,ctx,tap,ready,enter,mode,wait,assert,base})=>{
 const at=s=>p.locator(s).first()
 const click=s=>at(s).click()
 const status=(page,s)=>page.waitForFunction(s=>document.querySelector('#saved')?.textContent===s,s)
 const key=page=>new URL(page.url()).hash.split('/')[1]
 const rows=()=>p.evaluate(()=>new Promise(resolve=>{
  const r=indexedDB.open('nail-studio')
  r.onsuccess=()=>{const t=r.result.transaction(['works','designs']),a=t.objectStore('works').getAll(),b=t.objectStore('designs').getAll()
   t.oncomplete=()=>{r.result.close();resolve(a.result.map(m=>({id:m.id,rev:m.rev,name:m.name,updated:m.updated,pictured:m.pictured,sel:JSON.stringify(b.result.find(v=>v.id===m.id).sel)})))}
  }
 }))
 const rescue=async (view)=>{
  await p.waitForSelector('#failedSave[open]')
  assert.equal(await p.locator('body').getAttribute('data-ns'),view)
  await click('#emergencyExport')
  await p.waitForSelector('#archiveDownload[open] a[download]')
  assert(await at('#archiveDownload a').evaluate(async a=>(await (await fetch(a.href)).blob()).size>100))
  await click('#archiveDownloadClose')
  await status(p,'保存できません')
 }
 p.setDefaultTimeout(50000)
 await enter()
 await p.evaluate(()=>{
  let put=IDBObjectStore.prototype.put
  window.fail=true
  IDBObjectStore.prototype.put=function(...a){
   if(window.fail&&this.name==='designs')throw new DOMException('test','QuotaExceededError')
   return put.apply(this,a)
  }
 })
 await tap('複数選択');await tap('薬指以外の8本');await tap('色・柄');await click('.ns-col:nth-child(4)');await mode('A')
 await tap('8本に反映');await ready();await rescue('A')
 assert.equal((await rows()).length,0)
 await click('#stayWork');await ready();assert(!await at('#undo').isDisabled());await status(p,'保存できません')
 await tap('手元');await mode('C');await tap('ミント');await mode('C');await tap('5本に反映')
 await rescue('C');assert.equal((await rows()).length,0)
 await p.evaluate(()=>window.fail=false);await click('#retrySave');await status(p,'保存済み')
 const id=key(p),[source]=await rows();assert.equal(source.id,id)
 console.log('Board and hand views export unsaved revisions without successful writes. Continue retains undo. Retry writes one design')
 const q=await ctx.newPage()
 q.setDefaultTimeout(50000)
 const errors=[]
 q.on('pageerror',e=>errors.push(String(e)))
 await q.goto(base+'#make/'+id)
 await q.waitForSelector('[data-ns=A] .ns-root[aria-busy=false] .ns-tip')
 await q.locator('.ns-tip[data-finger=R4]').click()
 await q.waitForSelector('body[data-ns=B] .ns-root[aria-busy=false]')
 await q.mouse.move(200,315);await q.mouse.down();await q.mouse.move(190,351,{steps:6});await q.mouse.up()
 await status(q,'保存中…');await status(q,'保存済み')
 const [other]=await rows()
 assert.equal(other.id,id);assert.notEqual(other.sel,source.sel)
 const notices=[]
 p.on('dialog',d=>{notices.push(d.message());return d.accept()})
 await tap('ローズ');await mode('C');await tap('5本に反映')
 await p.waitForSelector('#saveConflict[open]')
 await click('#returnWork');await status(p,'保存できません')
 assert.equal(key(p),id);assert.deepEqual(await rows(),[other])
 await click('.ns-title');await click('#archiveKeep');await p.waitForSelector('#saveConflict[open]')
 await click('#forkWork');await status(p,'保存済み')
 const branch=key(p),works=await rows()
 assert.notEqual(branch,id);assert.equal(works.length,2)
 assert.deepEqual(works.find(m=>m.id===id),other)
 const added=works.find(m=>m.id===branch)
 assert.notEqual(added.sel,other.sel);assert(notices.some(m=>m.includes(added.name)&&m.includes('右小指')))
 assert.deepEqual(errors,[])
 await q.close()
 await click('.ns-top button');await p.waitForSelector('#worksList .workOpen img')
 await p.waitForFunction(name=>document.querySelector('#resumeName').innerText===name,added.name)
 const newest=(await rows()).find(m=>m.id===branch)
 assert.equal(newest.pictured,newest.updated)
 await p.reload();await p.waitForSelector('#worksList .workOpen img')
 await click('#resume');await ready();assert.equal(key(p),branch)
 console.log('Two isolated tabs of the same origin. Decline leaves the newer design intact. Retry forks to a different key. Resume matches latest thumbnail/revision')
},{deviceScaleFactor:1})
