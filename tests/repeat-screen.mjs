// Work through all sets with a fresh private browser store and the actual built UI.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {collections} from '../src/collections.js'
const pw=createRequire(import.meta.url)('playwright')
const dir=fileURLToPath(new URL('../dist/',import.meta.url))
const live=process.env.STUDIO_PUBLIC==='1'
const site=live?'https://chameleonjp.com/my_nail_is/':'http://localhost/'
const width=Number(process.env.WIDTH||402),height=({320:568,390:844,402:874,430:932})[width]
const reps=Number(process.env.REPEAT||2),keys=process.argv.slice(2)
const browser=await pw.webkit.launch()
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width,height},deviceScaleFactor:3,
  acceptDownloads:true})
 const errors=[]
 page.setDefaultTimeout(100000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('crash',()=>errors.push('crash'))
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
 page.on('console',m=>{if(m.type()==='error')errors.push([m.text().slice(0,200),m.location().url])})
 page.on('requestfailed',r=>console.log('Request failed',r.url().slice(0,160),r.failure()))
 page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 if(!live)await page.route('http://localhost/**',route=>{
  const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(path)||path.includes('..'))return route.abort()
  return route.fulfill({path:dir+path})
 })
 const at=s=>page.locator(s)
 const tap=async s=>at(s).tap()
 const settle=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
 const ready=async name=>{
  await page.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
  await settle()
  assert((await at('#workName').textContent()).includes(name))
  assert(await page.evaluate(()=>{
   const c=document.querySelector('#viewport canvas')
   return c.width===2*c.parentElement.clientWidth&&c.height===2*c.parentElement.clientHeight&&c.getContext('webgl2')?.isContextLost()===false
  }),'full size WebGL canvas')
 }
 const focus=async set=>{
  const buttons=at('#fingers button')
  await buttons.nth(set.focus+(await buttons.count()===6?1:0)).tap()
 }
 const angle=async(sign,loose)=>{
  await tap(loose?'#viewbar button:first-child':'#viewbar button:nth-child(5)')
  const canvas=at('#viewport canvas')
  await settle()
  const snap=()=>canvas.screenshot({scale:'css',type:'png'})
  const before=await snap()
  await tap('#zplus');await settle()
  const larger=await snap()
  assert(!before.equals(larger),'zoom had no visible effect')
  const r=await canvas.boundingBox(),x=r.x+r.width*.5,y=r.y+r.height*.48
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(x+sign*58,y+10,{steps:4});await page.mouse.up()
  await settle()
  assert.equal(await at('#viewbar .on').count(),0)
  assert(!larger.equals(await snap()),'rotation had no visible effect')
 }
 async function shoot(pass){
  await tap('#openShoot')
  await at('#shoot[open]').waitFor()
  const tone=pass%2?6:7
  await page.evaluate(tone=>{
   const choose=(name,n)=>document.querySelectorAll('#'+name+' button')[n-1].click()
   choose('frames',5)
   for(const n of [6,1,2,3,4,7,1,tone])choose('tones',n)
  },tone)
  await at('#saveShot[href]').waitFor().catch(async error=>{
   console.log('PHOTO STATE',errors,await page.evaluate(()=>{
    const link=document.getElementById('saveShot'),p=document.getElementById('photograph')
    return {msg:document.getElementById('shotStatus').textContent,open:document.getElementById('shoot').open,
     src:p.hasAttribute('src'),loaded:p.complete,size:p.naturalWidth,href:link.hasAttribute('href'),
     box:link.getBoundingClientRect().toJSON(),hidden:document.hidden}
   }))
   throw error
  })
  const dims=await at('#photograph').evaluate(async im=>{
   await im.decode()
   const c=document.createElement('canvas'),g=c.getContext('2d')
   c.width=im.naturalWidth;c.height=im.naturalHeight;g.drawImage(im,0,0)
   const data=g.getImageData(0,0,c.width,c.height).data
   let empty=0,paint=0
   for(let i=3;i<data.length;i+=4){
    if(!data[i])empty++
    if(data[i]===255&&Math.max(data[i-3],data[i-2],data[i-1])<216)paint++
   }
   c.width=0
   return [im.naturalWidth,im.naturalHeight,empty,paint]
  })
  assert.equal(dims[0],1200);assert.equal(dims[1],1500)
  assert.equal(await at('#tones button[aria-pressed=true]').innerText(),tone===7?'透過':'縞')
  const [d]=await Promise.all([page.waitForEvent('download'),tap('#saveShot')])
  const chunks=[]
  for await(const part of await d.createReadStream())chunks.push(part)
  const png=Buffer.concat(chunks)
  assert.equal(png.toString('ascii',1,4),'PNG')
  assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),1500)
  assert.equal(await d.failure(),null)
  // Verify the downloaded file independently from WebKit's preview.
  const canvas=createCanvas(1200,1500),ctx=canvas.getContext('2d')
  ctx.drawImage(await loadImage(png),0,0)
  const pixels=ctx.getImageData(0,0,1200,1500).data
  let empty=0
  for(let j=3;j<pixels.length;j+=4)if(!pixels[j])empty++
  console.log('preview / file',dims,empty)
  assert.equal(empty,dims[2])
  assert(tone===7?empty>10000:empty===0)
  assert(dims[3]>1000,'empty shot')
  await tap('#endShoot')
  return [dims,png.length,createHash('sha256').update(png).digest('hex').slice(0,16)]
 }
 await page.goto(site,{waitUntil:'domcontentloaded'})
 let n=0
 for(const [index,set] of collections.entries()){
  if(keys.length&&!keys.includes(set.key))continue
  console.log('OPEN',set.key,width,height,site)
  await tap('#goLearn')
  assert.equal(await at('.setCard').count(),9)
  await tap('#learnNav [data-to=learnSamples]')
  await at('.setCard').nth(index).tap()
  await at('#setPhoto img').evaluate(im=>im.decode())
  await tap('#setOpen')
  await ready(set.name)
  const path=page.url()
  let change
  for(let pass=0;pass<reps;pass++){
   await focus(set)
   await angle(pass%2?-1:1,set.loose)
   await tap('#tabs button:nth-child(2)')
   const strength=()=>at('#reflection .on').innerText()
   const before=await strength()
   change=before==='弱め'?'強め':'弱め'
   await tap('#reflection button:'+(change==='弱め'?'first':'last')+'-child')
   assert.equal(await strength(),change)
   await tap('#undo');assert.equal(await strength(),before)
   await tap('#redo');assert.equal(await strength(),change)
   await page.waitForFunction(()=>document.querySelector('#saved').textContent==='保存済み')
   const photo=await shoot(pass)
   await page.reload({waitUntil:'domcontentloaded'})
   assert.equal(page.url(),path)
   await ready(set.name)
   const buttons=at('#fingers button')
   assert.equal(await at('#fingers button.on').count(),1,'exactly one finger after reopening')
   assert.equal(await buttons.nth(set.focus+(await buttons.count()===6?1:0)).getAttribute('aria-pressed'),'true','reopen on the edited finger before any tap')
   await tap('#tabs button:nth-child(2)')
   assert.equal(await strength(),change)
   assert.deepEqual(errors,[])
   console.log('PASS',JSON.stringify({key:set.key,width,pass:pass+1,change,photo}))
  }
  await tap('#back')
  await page.waitForSelector('#home:visible')
  await page.waitForFunction(n=>document.querySelectorAll('#worksList .work').length===n&&document.querySelector('#worksList .work img')?.naturalWidth>0,++n)
  assert((await at('#worksList .work b').first().innerText()).includes(set.name))
 }
 assert.deepEqual(errors,[])
 assert.equal(n,keys.length||9)
 console.log('OK',n,reps)
}finally{await browser.close()}
