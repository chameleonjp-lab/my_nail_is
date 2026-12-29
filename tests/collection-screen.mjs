// Optional browser test for the built site. Requires Playwright with WebKit or Chromium.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {editor} from './studio/editor.mjs'
import {collections} from '../src/collections.js'
const pw=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('../dist/',import.meta.url))
const webkit=process.argv.includes('--webkit')
const browser=await (webkit?pw.webkit:pw.chromium).launch(webkit?{}:{
 executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:402,height:874}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('dialog',d=>{errors.push(d.message());d.dismiss()})
 page.setDefaultTimeout(90000)
 await page.route('http://localhost/**',async route=>{
  const name=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(name)||name.includes('..'))return route.abort()
  await route.fulfill({path:root+name})
 })
 const tap=s=>page.locator(s).tap()
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 await page.getByRole('button',{name:'使い方・練習',exact:true}).tap()
 await page.waitForSelector('#learn:visible')
 assert.equal(await page.locator('.setCard').count(),collections.length)
 assert.equal(await page.locator('.filmControls label + select option').count(),35)
 const links=await page.evaluate(()=>{
  const found=[]
  for(const chapter of document.querySelectorAll('.filmControls label + select')){
   const button=chapter.parentElement.querySelector('.filmExample')
   for(const option of chapter.options){
    chapter.selectedIndex=option.index
    chapter.dispatchEvent(new Event('change'))
    if(button.hidden)continue
    button.click()
    const dialog=document.getElementById('setDialog')
    if(!dialog.open||document.querySelector('#setStages [aria-pressed=true]').textContent!=='途中')throw Error(option.textContent)
    found.push([option.textContent,document.getElementById('setTitle').textContent])
    dialog.close()
   }
  }
  return found
 })
 assert.equal(links.length,12)
 assert(links.some(([label,title])=>label==='磁石で光を集める'&&title===collections.find(c=>c.key==='plaid').name))
 console.log('35 chapters / 12 links')
 for(const [width,height] of [[320,568],[390,844],[430,932],[402,874]]){
  await page.setViewportSize({width,height})
  for(const [i,set] of collections.entries()){
   const tile=page.locator('.setCard').nth(i)
   await tile.scrollIntoViewIfNeeded()
   await tile.locator('img').evaluate(img=>img.decode())
   const ready=await page.evaluate(async i=>{
    const button=document.querySelectorAll('.setCard')[i]
    button.click()
    const img=document.querySelector('#setPhoto img')
    await img.decode()
    const thumb=button.querySelector('img')
    if(thumb.naturalWidth!==650||thumb.naturalHeight!==260)throw Error('invalid thumbnail')
    const frames=[],notes=[]
    for(const control of document.querySelectorAll('#setStages button')){
     control.click()
     if(control.getAttribute('aria-pressed')!=='true')throw Error(control.textContent)
     frames.push(img.style.transform)
     notes.push(document.getElementById('setNote').textContent)
    }
    const box=document.getElementById('setDialog')
    const valid=img.naturalWidth===1000&&img.naturalHeight===1600&&new Set(frames).size===4&&box.scrollWidth<=box.clientWidth+1
    const result=valid&&{
     title:document.getElementById('setTitle').textContent,
     notes,images:[thumb,img].map(el=>new URL(el.src).pathname)
    }
    document.getElementById('setClose').click()
    return result
   },i)
   assert.deepEqual(ready,{title:set.name,notes:[...set.stages,set.stages[2]],
    images:['/sets/'+set.key+'-small.webp','/sets/'+set.key+'.webp']})
  }
  console.log(width,height,'9 sets / 4 views')
 }
 if(!process.argv.includes('--gallery')){
  await tap('#learnNav [data-to=learnSamples]')
  await page.locator('.setCard').first().tap()
  await tap('#setOpen')
  const opened=async()=>{
   await page.waitForFunction(()=>document.body.dataset.page==='make'&&document.getElementById('load').hidden)
   await editor(page)
  }
  await opened()
  const name=await page.locator('#workName').textContent()
  assert(name.includes(collections[0].name))
  await tap('#back')
  await page.waitForSelector('#learn:visible')
  await tap('#back')
  assert.equal(await page.locator('#worksList .work').count(),0)
  await page.getByRole('button',{name:'使い方・練習',exact:true}).tap()
  await tap('#learnNav [data-to=learnSamples]')
  await page.locator('.setCard').first().tap()
  await tap('#setOpen')
  await opened()
  await tap('#workTitle')
  await tap('#archiveKeep')
  await page.waitForFunction(()=>!document.querySelector('#workDlg').open)
  await tap('#back')
  await page.waitForSelector('#learn:visible')
  await tap('#back')
  // A freshly saved card is replaced when the thumbnail arrives. Requery it
  // on every frame, and scroll the lazy image into view before checking it.
  await page.waitForFunction(()=>{
   const img=document.querySelector('#worksList .workOpen img')
   if(!img)return false
   if(!img.naturalWidth)img.scrollIntoView({block:'center',behavior:'instant'})
   return img.naturalWidth>0&&document.querySelector('#resumePhoto img')?.naturalWidth>0
  })
  await page.reload({waitUntil:'domcontentloaded'})
  await tap('#resume')
  await opened()
  assert.equal(await page.locator('#workName').textContent(),name)
  console.log('Preview without inserting, keep unedited example, thumbnail, reload, reopen')
  await tap('#tabs button:nth-child(2)')
  const selected=()=>page.locator('#reflection .on').allInnerTexts()
  assert.deepEqual(await selected(),['標準'])
  await tap('#fingers button:nth-child(2)')
  await tap('#reflection button:first-child')
  assert.deepEqual(await selected(),['弱め'])
  await tap('#fingers button:first-child')
  assert.deepEqual(await selected(),[],'weak and default must not be treated as identical')
  await tap('#reflection button:last-child')
  assert.deepEqual(await selected(),['強め'])
  await tap('#history button:first-child')
  assert.deepEqual(await selected(),[])
  await tap('#history button:nth-child(2)')
  assert.deepEqual(await selected(),['強め'])
  await page.waitForFunction(()=>document.getElementById('saved').textContent==='保存済み')
  await page.reload({waitUntil:'domcontentloaded'})
  await opened()
  await tap('#tabs button:nth-child(2)')
  assert.deepEqual(await selected(),['強め'])
  console.log('Reflection strength, mixed selection, undo, redo and reload')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
