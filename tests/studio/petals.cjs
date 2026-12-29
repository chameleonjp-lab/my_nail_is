require('./local.cjs').suite(async({p,snap,assert,wait,base,mode,ready,tap})=>{
 const hit=async s=>p.locator(s).first().tap(),off=()=>p.locator('.sc-warning').isVisible()
 const set=(k,n)=>p.locator(k).first().evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},n)
 const edit=async()=>{await tap('飾る');await tap('模様')}
 await hit('.nl-lead');await tap('新しい作品で開く');await ready();await hit('.ns-zone .ns-tip[data-finger="R3"]');await mode('B');await edit()
 await hit('.sc-petals summary');await p.locator('.sc-petals select').selectOption('petal-2')
 await set('[data-leaf=length]',63);await set('[data-leaf=angle]',11);await set('[data-leaf=lift]',42);await set('.sc-leaf input[type=color]','#b86785')
 await wait(900);await snap('petal1')
 await hit('.nl-bottom .ns-fill');await wait(500);await tap('飾る');await tap('立体確認');await snap('petal2')
 const sig=()=>p.locator('.sc-model').evaluate(c=>c.toDataURL());const a=await sig()
 const b=await p.locator('.sc-model').boundingBox()
 await p.mouse.move(b.x+50,b.y+130);await p.mouse.down();await p.mouse.move(b.x+144,b.y+144,{steps:6});await p.mouse.up();await wait(350)
 assert(a!==await sig());await snap('swipe')
 await hit('.sc-dialog [aria-label=閉じる]');await tap('10本');await ready()
 await p.waitForFunction(()=>document.querySelector('#saved').textContent.includes('保存済み'))
 await p.goto(base);await hit('#resume');await ready();await hit('.ns-zone .ns-tip[data-finger="R3"]');await mode('B')
 await tap('飾る');await tap('立体確認');assert(a===await sig());console.log('edited petal saved, same PNG')
 await hit('.sc-dialog [aria-label=閉じる]');await edit();await hit('.sc-petals summary');await p.locator('.sc-petals select').selectOption('petal-2')
 assert.equal(await p.locator('[data-leaf=angle]').inputValue(),'11')
 await tap('柄を替える')
 for(let id of ['roseline','aurora']){
   await p.locator('[data-motif='+id+']').evaluate(b=>b.click())
   for(const [k,n] of Object.entries({angle:45,scale:210,x:24,y:-30,flip:true})){
     if(k==='flip')await p.locator('button[aria-label=左右反転]').last().evaluate(b=>b.click())
     else await set('[data-control='+k+']',n)
   }
   await p.locator('.sc-warning').waitFor({timeout:15000});assert(await off())
   await p.locator('.sc-warning').evaluate(b=>b.click());await wait(700);assert(!await off())
   console.log(id,'off-nail notice and reset')
   if(id==='roseline')await tap('柄を替える')
 }
},{viewport:{width:402,height:720},deviceScaleFactor:2})
