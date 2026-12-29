// Run after the normal build, e.g. node tests/nine-designs-screen.mjs winter plaid
// Read IndexedDB only. Every edit and both saves go through the built UI.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {editor} from './studio/editor.mjs'
import {collections} from '../src/collections.js'
const {webkit}=createRequire(import.meta.url)('playwright')
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const keys=process.argv.slice(2)
const live=process.env.STUDIO_PUBLIC==='1'
const site=live?'https://chameleonjp.com/my_nail_is/':'http://localhost/'
const browser=await webkit.launch()
const failed=[]
let count=0
async function scenario(page,index,{key,focus,name}){
 const errors=[]
 page.setDefaultTimeout(120000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('dialog',async d=>{
  if(key==='plaid'&&d.type()==='confirm'&&d.message().startsWith('左中指（1本）の先端・柄を置き換えますか？'))return d.accept()
  if(key==='navy'&&d.type()==='confirm'&&d.message().includes('5本の柄'))return d.accept()
  errors.push(d.message());await d.dismiss()
 })
 if(!live)await page.route('http://localhost/**',route=>{
  const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(path)||path.includes('..'))return route.abort()
  return route.fulfill({path:dist+path})
 })
 const at=s=>page.locator(s)
 const tap=s=>at(s).tap()
 const tab=n=>tap('#tabs button:nth-child('+n+')')
 const expand=async s=>{
  if(!await at(s).evaluate(d=>d.open))await tap(s+' > summary')
 }
 // WebKit cannot drive the native iOS colour picker. Use input/change events
 // on visible inputs, and require their normal value constraints.
 const input=async(s,value)=>{
  await at(s).waitFor()
  assert.equal(await at(s).evaluate((el,v)=>{
   el.value=v
   el.dispatchEvent(new Event('input',{bubbles:true}))
   el.dispatchEvent(new Event('change',{bubbles:true}))
   return el.value
  },value),value)
 }
 const ready=async()=>{
  await page.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
  await editor(page)
  assert((await at('#workName').textContent()).includes(name))
  assert.deepEqual(errors,[])
 }
 const saved=()=>page.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved')
 // Saving again after reload makes a stale in-memory restoration observable.
 const keep=async()=>{
  await tap('#workTitle');await tap('#archiveKeep')
  await at('#workDlg').waitFor({state:'hidden'})
  await saved()
 }
 const read=()=>page.evaluate(async()=>{
  const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
  const db=await req(indexedDB.open('nail-studio'))
  try{
   const id=location.hash.split('/')[1]
   const {sel}=await req(db.transaction('designs').objectStore('designs').get(id))
   const nail=n=>{
    const {hex,j,E,reflection,sheer,weave,gradient,parts,seals,band,tipSize}=n
    const props=n.layer?.props,light=props?.optics?.band
    const grains=props?.optics?.powders?.map(p=>[p.color,p.color2,p.diameter,p.count,p.seed])
    const strokes=props?.strokes?.items?.length||0
    return {hex,j,E,reflection,sheer,weave,gradient,parts,seals,band,tipSize,light,grains,strokes}
   }
   return JSON.parse(JSON.stringify([...sel.R,...sel.L].map(nail)))
  }finally{db.close()}
 })
 const output=async(selector,width)=>{
  await tap('#openShoot');await tap(selector)
  await at('#saveShot[href]').waitFor()
  if(width===1200)assert.equal(await at('#tones button[aria-pressed=true]').innerText(),'縞')
  const [download]=await Promise.all([page.waitForEvent('download'),tap('#saveShot')])
  const chunks=[]
  for await(const piece of await download.createReadStream())chunks.push(piece)
  const png=Buffer.concat(chunks)
  assert.equal(await download.failure(),null)
  assert.equal(png.toString('ascii',1,4),'PNG')
  assert.equal(png.readUInt32BE(16),width)
  console.log('PNG',key,selector,width,png.readUInt32BE(20),png.length)
  await tap('#endShoot')
 }
 await page.goto(site,{waitUntil:'domcontentloaded'})
 await page.getByRole('button',{name:'見本から作る',exact:true}).tap()
 await page.getByRole('button',{name:'9作品の作り方と基本の見本',exact:true}).tap()
 await at('.setCard').nth(index).tap();await tap('#setOpen');await ready()
 const url=page.url(),buttons=at('#fingers button')
 await buttons.nth(focus+(await buttons.count()===6?1:0)).tap()
 await keep()
 const expected=await read(),n=expected[focus]
 assert.equal(expected.length,10)
 let description
 switch(key){
  case 'winter':
   assert.equal(n.parts[3].over,0)
   assert.equal(n.parts[3].kind,2)
   assert.equal(n.parts[3].color,'#73b9e6')
   await tab(6);await expand('#jCluster')
   await at('#jPiece').selectOption('3')
   await tap('#jPalette button[aria-label="青緑"]')
   n.parts[3].color='#52b2b6'
   description='One mounted stone recoloured, other stones and mount preserved'
   break
  case 'plaid':
   assert.equal(n.weave.x.width,8)
   assert.equal(n.weave.y.width,4.5)
   assert.equal(n.light.profile,'line')
   await tab(2);await expand('#pm-weave')
   await input('#pattern-x-width','3.5')
   await tap('#openCopy');await tap('#copyIntent [data-action=part]')
   await tap('#copy-pattern');await tap('#otherFinger');await tap('#copyGo')
   await at('#copyDlg').waitFor({state:'hidden'})
   n.weave.x.width=expected[5+focus].weave.x.width=3.5
   description='Vertical lines thinned on both middle fingers, light and horizontal lines preserved'
   break
  case 'silk':{
   assert.equal(n.seals[0].detail.style,'ribbon')
   assert.equal(n.parts[0].kind,2)
   await tab(3)
   await page.mouse.move(162,245);await page.mouse.down()
   await page.mouse.move(240,245,{steps:8});await page.mouse.up()
   await expand('#strokeShelf')
   await at('#strokeSelect option').first().waitFor({state:'attached'})
   await saved()
   const painted=(await read())[focus]
   assert.equal(painted.strokes,1)
   assert.equal(painted.seals[0].covers.length,1)
   await tap('#strokeRemove')
   description='Drawn stroke covered ribbon, then removed, original seal and stone restored'
   break
  }
  case 'tweed':
   assert.equal(n.weave.x.color,'#633136')
   assert(expected[0].grains.length)
   await tab(2);await expand('#pm-weave')
   await input('#pattern-x-color','#1199dd')
   n.weave.x.color='#1199dd'
   description='Vertical thread colour only, density and glitter preserved'
   break
  case 'dot':{
   await tab(2);await tap('#mixBase')
   await tap('#colourChips button[data-color="#00686e"]')
   await expand('#replacePalette')
   await at('#replaceRows input').first().waitFor({state:'attached'})
   // The accent dots share the swatch. Apply the edit only to the six tips.
   assert.equal(await at('#replaceRows input:checked').count(),10)
   const accents=at('#replaceRows label').filter({hasText:/人差し指|薬指/})
   assert.equal(await accents.count(),4)
   for(const label of await accents.all())await label.locator('input').uncheck()
   assert.equal(await at('#replaceRows input:checked').count(),6)
   await input('#toSwatch','#1357cd')
   await tap('#replaceNow')
   for(const [i,f] of expected.entries()){
    if((i%5)%2===1){
     assert.equal(f.parts[0].kind,8)
     assert.equal(f.band.color,'#ffad68')
     assert.equal(f.band.dotColor,'#00686e')
     continue
    }
    assert.equal(f.band.dotColor,'#ffad68')
    assert.equal(f.band.color,'#00686e')
    f.band.color='#1357cd'
   }
   description='Six teal tips changed to blue, dots and hearts untouched'
   break
  }
  case 'glass':
   assert.equal(n.band.fill,'clear')
   assert.equal(n.band.opacity,0)
   assert.equal(n.band.ink,'body')
   assert.equal(n.light.profile,'arc')
   await tab(4);await tap('#artShelf .free')
   await expand('#materialFinish')
   await input('#shineOffset','16');await tap('#shineApply')
   n.light.offset=.16
   await output('#tones button:nth-child(6)',1200)
   description='Only the light position changed, striped background exported, clear boundary settings preserved'
   break
  case 'flower':{
   const flower=n.parts[0]
   assert.equal(flower.kind,18)
   assert(flower.relief.fine&&expected[1].gradient&&expected[0].parts.length)
   await tab(6);await expand('#jCluster')
   await at('#jPiece').selectOption('0')
   await tap('#jSteps button:text-is("右へ")')
   await saved()
   const u=(await read())[focus].parts[0].u
   assert(u>flower.u&&u<1)
   flower.u=u
   description='Flower moved right, petal relief, gradients and other parts preserved'
   break
  }
  case 'argyle':{
   const marks=n.weave.cells.marks
   assert.equal(marks['-1:0'],'a')
   assert.equal(marks['0:-1'],'b')
   await tab(2);await expand('#pm-weave');await expand('#pm-lattice')
   await tap('#lattice-paint');await tap('#lattice-use-free')
   const map=at('#lattice-map')
   await map.scrollIntoViewIfNeeded()
   // The canvas can be taller than its scrollport. Bring its centre into view.
   await at('#lattice-chart').evaluate(el=>{el.scrollTop=(el.scrollHeight-el.clientHeight)/2})
   const r=await map.boundingBox()
   await page.touchscreen.tap(r.x+r.width*.24,r.y+r.height*.5)
   marks['-1:0']='#b45274'
   description='One diamond changed, other cell, diagonal lines and other decorations preserved'
   break
  }
  case 'navy':{
   assert.deepEqual(expected.slice(0,5).map(f=>[f.tipSize.width,f.tipSize.length]),[[17,13],[11,9],[10,8],[9,7],[7.5,6]])
   await tab(1);await tap('#fitAcross')
   await at('#tipWidth').waitFor({state:'hidden'});await saved()
   const fitted=(await read()).slice(0,5)
   assert(fitted.every(f=>!f.tipSize))
   assert.deepEqual(fitted[0].seals,n.seals)
   assert.equal(fitted[0].parts[0].kind,10)
   await tap('#fitLoose');await at('#tipWidth').waitFor()
   // Observe labels written into the final 1680px sheet, not the input panel.
   await page.evaluate(()=>{
    const original=CanvasRenderingContext2D.prototype.fillText
    window.sheetLabels=[]
    CanvasRenderingContext2D.prototype.fillText=function(...args){
     if(this.canvas.width===1680)window.sheetLabels.push(args[0])
     return original.apply(this,args)
    }
   })
   await output('#shotMode button:nth-child(3)',1680)
   const sheet=await page.evaluate(()=>window.sheetLabels.join(''))
   for(const {tipSize:{width,length}} of expected.slice(0,5)){
    assert(sheet.includes('幅 '+width+' mm・全長 '+length+' mm'),'missing printed dimensions '+width+' x '+length)
   }
   description='Five tips fitted to hand, restored and exported as design sheet'
   break
  }
  default:throw Error('No scenario for '+key)
 }
 await saved()
 assert.deepEqual(await read(),expected)
 console.log('SAVED',key,description)
 await page.reload({waitUntil:'domcontentloaded'});await ready()
 assert.equal(page.url(),url)
 await keep()
 assert.deepEqual(await read(),expected)
 assert.deepEqual(errors,[])
 console.log('PASS',key,'reload and re-save matched both hands')
}
try{
 for(const [index,set] of collections.entries()){
  if(keys.length&&!keys.includes(set.key))continue
  const page=await browser.newPage({viewport:{width:402,height:874},deviceScaleFactor:3,isMobile:true,hasTouch:true,acceptDownloads:true})
  console.log('OPEN',set.key,set.name,site)
  count++
  try{await scenario(page,index,set)}
  catch(e){failed.push(set.key);console.error('FAIL',set.key,e)}
  finally{await page.close()}
 }
 console.log('SUMMARY',count-failed.length,'passed',failed.length,'failed',failed)
 assert.equal(count,keys.length||9)
 assert.deepEqual(failed,[])
}finally{await browser.close()}
