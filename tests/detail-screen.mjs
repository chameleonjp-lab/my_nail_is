import {editor} from './studio/editor.mjs'
// Run against the production bundle. Set CHROMIUM_PATH for a custom browser.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {chromium,webkit} from 'playwright'
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp'}
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 try{
  if(!/^[\w.-]+$/.test(path))throw Error()
  const data=await readFile(new URL('../dist/'+path,import.meta.url))
  res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'}).end(data)
 }catch{res.writeHead(404).end()}
}).listen(0,'127.0.0.1')
await new Promise(resolve=>server.once('listening',resolve))
const browser=process.env.WEBKIT?await webkit.launch({executablePath:process.env.WEBKIT_PATH}):await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:402,height:874},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(75000)
 const dlg=page.locator('#nailDetail'),canvas=dlg.locator('.drawing-grid canvas')
 const click=title=>dlg.getByRole('button',{name:title,exact:true}).click()
 const choose=(field,label)=>dlg.locator('[aria-label="'+field+'"]').selectOption({label})
 const count=()=>dlg.locator('[name=lines] option').count()
 const open=async()=>{
  await editor(page)
  await page.waitForFunction(()=>document.body.dataset.page==='make'&&!document.getElementById('more').inert)
  if(await page.locator('#moreToggle').isVisible())await page.locator('#moreToggle').click()
  await page.locator('#more .open-detail').click()
  await dlg.locator('[data-view] canvas').waitFor()
 }
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.locator('#home .ns-acts .ns-fill').tap()
 await page.waitForFunction(()=>document.getElementById('load').hidden&&document.body.dataset.page==='make')
 await open()
 await choose('線の種類','透明窓')
 await canvas.scrollIntoViewIfNeeded()
 const b=await canvas.boundingBox()
 const move=(u,v)=>page.mouse.move(b.x+b.width*u,b.y+b.height*v,{steps:4})
 await move(.2,.2);await page.mouse.down()
 for(const p of [[.7,.2],[.7,.7],[.2,.7],[.2,.2]])await move(...p)
 await page.mouse.up()
 assert.equal(await count(),2)
 await dlg.locator('[data-prop=borderDots]').check()
 await click('枝を足す')
 assert.equal(await count(),3)
 await click('戻す');assert.equal(await count(),2)
 await click('やり直す');assert.equal(await count(),3)
 await dlg.getByText('格子の糸を1本ずつ調整する',{exact:true}).click()
 await click('格子を加える')
 await dlg.locator('[aria-label="糸の色"]').evaluate(el=>{el.value='#a23344';el.dispatchEvent(new Event('change'))})
 assert.equal(await dlg.locator('[aria-label="糸の色"]').inputValue(),'#a23344')
 await click('並び')
 await choose('入れ替える範囲','表のデザイン全体')
 await click('入れ替える')
 await click('線と柄');assert.equal(await count(),1)
 await click('戻す');assert.equal(await count(),3)
 for(const [width,height] of [[320,568],[390,844],[402,874],[430,932],[750,330],[1024,768]]){
  await page.setViewportSize({width,height})
  for(const tab of ['線と柄','造形','石留め','素材','並び']){
   await click(tab)
   const [extra,available]=await dlg.locator('section').evaluate(el=>[el.scrollWidth-el.clientWidth,el.clientHeight])
   assert.ok(extra<=1&&available>80,[width,tab,extra,available].join(' / '))
  }
  console.log('All editors fit',width,height)
 }
 await click('完了')
 await page.locator('#saved[data-status=saved]').waitFor({state:'attached'})
 await page.reload();await open()
 assert.equal(await count(),3)
 assert.equal(await dlg.locator('[aria-label="糸の色"]').inputValue(),'#a23344')
 await click('完了')
 assert.deepEqual(errors,[])
 console.log('Drawing, placement, undo, redo, transfer, storage and reload passed')
}finally{await browser.close();server.close()}
