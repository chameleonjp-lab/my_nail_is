// Run after building dist/studio.js. Exercise the normal mobile UI with no
// assignments to colour inputs or app state, using a local synthetic photo.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {createCanvas,loadImage} from '@napi-rs/canvas'
const {webkit}=createRequire(import.meta.url)('playwright')
const dir=fileURLToPath(new URL('../dist/',import.meta.url))
const browser=await webkit.launch()
const ref=createCanvas(500,60),g=ref.getContext('2d')
const colours=['#cf7801','#57a8a1','#772283','#c82435','#987abc']
colours.forEach((color,i)=>{g.fillStyle=color;g.fillRect(i*100,0,100,60)})
try{
 for(const [width,height] of [[320,568],[390,844],[402,874],[430,932],[844,390]]){
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width,height},deviceScaleFactor:2,acceptDownloads:true})
  const errors=[],at=s=>p.locator(s),tap=async s=>at(s).tap()
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  p.on('crash',()=>errors.push('crash'))
  p.setDefaultTimeout(60000)
  await p.route('http://localhost/**',route=>{
   const f=new URL(route.request().url()).pathname.slice(1)||'index.html'
   if(!/^[\w./-]+$/.test(f)||f.includes('..'))return route.abort()
   return route.fulfill({path:dir+f})
  })
  await p.goto('http://localhost/')
  await tap('#startNew')
  await p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
  await tap('#tabs button:nth-child(2)')
  for(let i=2;i<=8;i++){
   await tap('#finishes button:nth-child('+i+')')
   assert(await at('#secondRow').isVisible())
   await tap('#chooseSecond')
   const v='#27981'+i
   await at('#code').fill(v);await tap('#applyMix')
   assert.equal(await at('#second').inputValue(),v)
   await tap('#undo')
   assert.notEqual(await at('#second').inputValue(),v)
   await tap('#redo')
   assert.equal(await at('#second').inputValue(),v)
  }
  if(width===402){
   await tap('#mixBase')
   await at('#photo').setInputFiles({name:'reference.png',mimeType:'image/png',buffer:ref.toBuffer('image/png')})
   await at('#shot').waitFor()
   await tap('#multiPick')
   await at('#shot').scrollIntoViewIfNeeded()
   const r=await at('#shot').boundingBox()
   for(let i=0;i<5;i++)await at('#shot').tap({position:{x:r.width*(i+.5)/5,y:r.height/2}})
   for(const c of colours)assert.equal(await at('#colourChips button[data-color="'+c+'"]').count(),1)
   await tap('#cropIn');await tap('#pinShot');await tap('#applyMix')
   assert(await at('#referenceDock').isVisible())
   await tap('#tabs button:nth-child(3)')
   await tap('#ink')
   assert(await at('#shot').isVisible())
   // The preview is scaled down to 1400px, but the swatch must match
   // the exact tapped pixel of the 4200px original, even on a thin stripe.
   const thin=createCanvas(4200,420),c=thin.getContext('2d')
   const striped=['#ff0000','#00ff00','#0000ff']
   for(let x=0;x<4200;x++){c.fillStyle=striped[x%3];c.fillRect(x,0,1,420)}
   await at('#photo').setInputFiles({name:'stripes.png',mimeType:'image/png',buffer:thin.toBuffer('image/png')})
   await p.waitForFunction(()=>document.getElementById('shot').width===1400)
   await at('#area').selectOption('0')
   await at('#shot').scrollIntoViewIfNeeded()
   await at('#shot').evaluate(el=>el.addEventListener('pointerup',e=>{
    const r=el.getBoundingClientRect()
    el.dataset.sampleX=String(Math.floor((e.clientX-r.left)/r.width*4200))
   },true))
   const rect=await at('#shot').boundingBox()
   for(const fraction of [.29,.45,.8]){
    await at('#shot').tap({position:{x:rect.width*fraction,y:rect.height/2}})
    const x=+(await at('#shot').getAttribute('data-sample-x'))
    assert.equal(await at('#code').inputValue(),striped[x%3])
   }
   await tap('#cancelMix')
   await tap('#openShoot')
   for(const [index,n] of [[2,1800],[3,1680]]){
    await tap('#shotMode button:nth-child('+index+')')
    await at('#saveShot[href]').waitFor()
    const [d]=await Promise.all([p.waitForEvent('download'),tap('#saveShot')])
    const file=await loadImage(await d.path())
    assert.equal(file.width,n)
    assert(file.height>1000)
   }
   await tap('#endShoot')
  }
  assert.deepEqual(errors,[])
  await p.close()
  console.log('passed',width,height)
 }
}finally{await browser.close()}
