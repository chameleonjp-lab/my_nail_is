// Only seed the two historical records. Open and restore through the public UI.
require('./local.cjs').suite(async({p,enter,assert,tap})=>{
 await enter()
 const id=p.url().split('/').pop()
 await p.locator('.ns-title').click();await p.locator('#archiveKeep').click()
 await p.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved')
 await tap('作品を閉じる')
 await p.waitForSelector('#worksList .workMore')
 const read=seed=>p.evaluate(({id,seed})=>new Promise((ok,fail)=>{
  const r=indexedDB.open('nail-studio')
  r.onsuccess=()=>{
   const tx=r.result.transaction(['works','designs'],seed?'readwrite':'readonly')
   const designs=tx.objectStore('designs'),works=tx.objectStore('works').getAll()
   const original=designs.get(id)
   if(seed)original.onsuccess=()=>{
    const {sel}=original.result
    designs.put({sel,id:'legacy:'+id,v:1})
    designs.put({sel,id:'before:'+id,meta:{name:'追加前',side:'R'},v:2,at:Date.now()})
   }
   const all=designs.getAll()
   tx.onabort=()=>fail(tx.error)
   tx.oncomplete=()=>{r.result.close();ok({works:works.result,rows:Object.fromEntries(all.result.map(d=>[d.id,d]))})}
  }
 }),{id,seed})
 const before=await read(true)
 for(const [button,text,version] of [['seeAuto','飾り追加',2],['archiveLegacy','以前の版',1]]){
  const original=p.locator('#worksList .work').last()
  await original.locator('.workMore').click()
  await p.locator('#'+button).click()
  await p.waitForSelector('#priorDlg[open] canvas')
  assert((await p.locator('#priorDlg b').textContent()).includes(text))
  await tap('左手を見る');await p.waitForSelector('#priorDlg canvas')
  await p.locator('#restoreBefore').click()
  await p.waitForFunction(n=>document.querySelectorAll('#worksList .work').length===n,version===2?2:3)
  const after=await read(false)
  const copies=after.works.filter(w=>w.id!==id&&w.format===version)
  assert.equal(copies.length,1)
  assert.deepEqual(after.rows[copies[0].id].sel,before.rows[id].sel)
  assert.deepEqual(after.rows[id],before.rows[id])
  assert.deepEqual(after.works.find(w=>w.id===id).rev,before.works[0].rev)
  console.log(text,'preview, restore to separate ID, format',version,'source revision unchanged')
 }
},{deviceScaleFactor:1})
