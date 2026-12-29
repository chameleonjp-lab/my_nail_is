require('./local.cjs').suite(async({p,tap,enter,ready,mode,snap,wait,assert})=>{
 const one=s=>p.locator(s).first()
 const press=s=>one(s).evaluate(e=>e.click())
 const enabled=s=>!document.querySelector(s).disabled
 const idle=()=>p.waitForSelector('.ns-root[aria-busy=false]')
 p.setDefaultTimeout(40000)
 await enter()
 const order=await p.locator('.ns-zone [data-finger]').evaluateAll(a=>a.map(b=>b.dataset.finger))
 assert.equal(order.join(' '),'R0 R1 R2 R3 R4 L4 L3 L2 L1 L0')
 await tap('複数選択')
 const count=()=>p.locator('.ns-zone [data-finger][aria-pressed=true]').count()
 assert.equal(await count(),0);assert(await one('.ns-controls button').isDisabled())
 await tap('すべて選ぶ');assert.equal(await count(),10)
 await tap('全解除');assert.equal(await count(),0)
 await tap('左手');assert.equal(await count(),5)
 await press('[data-finger=R0]');assert.equal(await count(),6)
 await tap('薬指以外の8本');await tap('1本ずつ')
 assert.equal(await p.locator('.ns-modal [data-finger]').count(),8)
 await press('.ns-modal [data-finger=R4]');await mode('B')
 assert.match(await one('.ns-target').innerText(),/右小指/)
 await tap('10本');await ready();await tap('前の8本を選び直す');assert.equal(await count(),8)
 await tap('やめる');await press('[data-finger=R4]');await mode('B')
 console.log('Both hands in order, multi-select, deselect, subset and reselect verified')
 const picture=async()=>{
  await tap('撮影と保存');await p.waitForSelector('#saveShot[href]')
  const result=await p.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#saveShot').href)).arrayBuffer())).reduce((a,n)=>(a*31+n)>>>0,0))
  await press('#endShoot');return result
 }
 const baseline=await picture()
 await press('.ns-drawing button:nth-child(2)');await tap('色を作る・写真から選ぶ')
 await p.waitForSelector('#mix[open]')
 await one('#photo').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')})
 await p.waitForFunction(()=>document.querySelector('#photoMsg').innerText.includes('別の写真'));await snap('X10')
 await one('#photo').setInputFiles(require('path').resolve(__dirname,'../../dist/tips/0.webp'))
 await p.waitForSelector('#shot');await press('#photoTools summary')
 const choices=p.locator('#photoOrder select');assert.equal(await choices.count(),5)
 assert.equal(await choices.last().locator('option').count(),11)
 await choices.last().selectOption('10')
 await one('#photoOrder').scrollIntoViewIfNeeded();await snap('E03')
 await press('#pinShot');await press('#cancelMix')
 await p.waitForSelector('#openReference');await snap('E12')
 const a=await one('#openReference').boundingBox()
 await p.mouse.move(a.x+25,a.y+20);await p.mouse.down()
 await p.mouse.move(a.x-105,a.y+80,{steps:6});await p.mouse.up();await wait(200)
 const b=await one('#openReference').boundingBox()
 assert(Math.abs(b.x-a.x)>40);assert(!await p.isVisible('#mix'))
 assert(!await p.evaluate(enabled,'#undo'))
 assert.equal(await picture(),baseline)
 await press('#foldPhoto');assert(await p.isVisible('#referenceDock.small'))
 await press('#unpinPhoto');assert(!await p.isVisible('#referenceDock'));assert(!await p.evaluate(enabled,'#undo'))
 console.log('Photo retry, assignment, pin, drag, identical exports, collapse and release without history')
 for(const [i,label] of ['形と長さ','色と柄','描く','アート','シール','パーツ','仕上げ'].entries()){
  await tap('その他の操作');await tap('全機能を開く')
  await press('.ns-picktools [aria-label="'+label+'"]')
  if([0,1,6].includes(i)){await p.waitForSelector('.ns-single');await tap('キャンセル')}
  else if(i===2)await mode('B')
  else{
   await p.waitForSelector('body[data-ns=D]')
   if(i===3){
    await p.waitForSelector('#artCatalog[open]')
    await one('#filterArt').selectOption({index:1})
    const items=()=>p.locator('#artGrid button:not([hidden])').count()
    assert(await items()>0&&await items()<44)
    await one('#findArt').fill('zzzzzzzz');assert.equal(await items(),0)
    await press('#resetArt');assert.equal(await items(),44)
    const checked=await p.evaluate(()=>{
     let n=0
     for(const b of document.querySelectorAll('#artGrid button')){
      for(const el of b.children){
       el.click()
       if(document.querySelector('#recipe').value!==b.dataset.art)throw Error(b.dataset.art+' '+el.tagName)
       document.querySelector('#allArts').click()
       n++
      }
     }
     return n
    })
    assert.equal(checked,88);await press('#closeCatalog')
    console.log('44 techniques from image and label, search, filter, reset verified')
   }
   await press('header .ns-reopen');await ready();await tap('1本');await mode('B')
  }
  await idle();assert.match(await one('.ns-target').innerText(),/右小指/)
  assert(await one('#undo').isDisabled())
  console.log('D',label,'OK')
 }
},{deviceScaleFactor:1})
