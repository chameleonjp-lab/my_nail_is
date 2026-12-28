// Runs against the production files, without modifying the editor's internal state.
import assert from 'node:assert/strict'
import {webkit,chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const browser=await (process.argv.includes('--chromium')?chromium:webkit).launch()
const stop=setTimeout(()=>{process.exitCode=1;browser.close()},260000)
try{
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('dialog',d=>{errors.push(d.message());d.dismiss()})
 page.setDefaultTimeout(16000)
 const at=s=>page.locator(s),tap=s=>at(s).tap()
 const resize=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(190)}
 const ready=()=>page.waitForFunction(()=>document.querySelector('main[aria-busy=false] #fingers .on')&&document.querySelector('#loadFailure').hidden)
 const tab=k=>tap('#tabs button:nth-child('+k+')')
 const geometry=async(label)=>{
  const issues=await page.evaluate(()=>{
   const issues=[],buttons=[]
   for(const el of document.querySelectorAll('#lr button,#history button,#viewToggle,#handling button,#sides button,#zoom button,#viewbar button,#panelToggle,#aimBar button,#partBar button')){
    const r=el.getBoundingClientRect()
    if(!r.width||!r.height)continue
    const name=el.id||el.textContent.trim()
    if(r.width<43.9||r.height<43.9||r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issues.push([name,r.x,r.y,r.width,r.height,el.scrollWidth,el.scrollHeight])
    for(const [other,b] of buttons)if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>.5&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.5)issues.push([name,other,'intersect'])
    buttons.push([name,r])
    if(!el.disabled)for(const x of [r.left+8,r.right-8,r.left+r.width/2])for(const y of [r.top+8,r.bottom-8,r.top+r.height/2]){
     const hit=document.elementFromPoint(x,y)
     if(!el.contains(hit))issues.push([name,hit?.id||hit?.tagName,x,y])
    }
   }
   if(document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1)issues.push(['page',document.documentElement.scrollWidth,document.documentElement.scrollHeight])
   const b=document.querySelector('#aimBar').getBoundingClientRect()
   if(b.width&&b.top<document.querySelector('#viewport').getBoundingClientRect().bottom-.5)issues.push('confirm on nail')
   return issues
  })
  if(issues.length){console.log('GEOMETRY',label,JSON.stringify(issues.slice(0,10)));errors.push(label)}
 }
 const root=process.env.STUDIO_URL||'http://localhost/'
 if(!process.env.STUDIO_URL)await page.route(root+'**',route=>{
  const file=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w./-]+$/.test(file)||file.includes('..'))return route.abort()
  return route.fulfill({path:dist+file})
 })
 await page.goto(root,{waitUntil:'domcontentloaded'})
 await tap('#goLearn');await tap('#startCoach');await ready();await page.waitForTimeout(400)
 const read=await at('#shapes button').evaluateAll(a=>{
  const p=document.querySelector('#panel').getBoundingClientRect()
  return a.filter(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=p.top&&r.bottom<=p.bottom&&!!el.querySelector('svg')&&el.textContent.trim()}).length
 })
 console.log('Shown shapes',read)
 if(read<3)errors.push('coach '+read)
 await tap('#coach button:first-child')
 await page.route('**/Salon_R.glb*',r=>r.abort(),{times:1})
 await page.reload({waitUntil:'domcontentloaded'})
 await at('#tryLoad').waitFor().catch(async e=>{console.log(errors,await page.evaluate(()=>[location.hash,document.querySelector('main').dataset.failed,document.querySelector('#saved').textContent]));throw e})
 assert.match(await at('#loadReason').innerText(),/右手/)
 assert.equal(await at('#load').isVisible(),false)
 assert.equal(await at('main').getAttribute('aria-busy'),'false')
 const id=page.url()
 await tap('#tryLoad');await ready()
 assert.equal(page.url(),id)
 await tap('#workTitle')
 const name='春のアートネイルの練習'.repeat(3).slice(0,30)
 await at('#workNameInput').fill(name)
 await at('#workForm').evaluate(f=>f.requestSubmit())
 await page.waitForFunction(()=>document.querySelector('#saved').dataset.status==='saved')
 await tab(3)
 for(const [w,h] of [[320,568],[390,844],[402,710],[402,874],[430,932],[568,320],[844,390],[874,402],[932,430]]){
  await resize(w,h)
  for(const k of [3,6]){
   await tab(k);await page.waitForTimeout(100);await geometry(w+'x'+h+' tab'+k)
  }
  await tap('#panelToggle');await page.waitForTimeout(220);await geometry(w+'x'+h+' wide parts')
  await tap('#panelToggle')
  const fits=await page.evaluate(()=>{
   const b=document.querySelector('#workTitle').getBoundingClientRect(),t=document.querySelector('.titleRow span').getBoundingClientRect(),s=document.querySelector('#saved')
   return t.width>0&&t.right<=b.right+.1&&t.top>=0&&s.clientWidth>=s.scrollWidth-1
  })
  if(!fits)errors.push('title '+w)
 }
 await resize(402,874)
 for(const n of [24,32,16]){
  await page.evaluate(n=>document.documentElement.style.fontSize=n+'px',n)
  await page.waitForTimeout(130)
  await geometry('font '+n)
 }
 await tap('#moreToggle');await tap('#manageWork')
 assert.equal(await at('#workNameInput').inputValue(),name)
 await tap('#closeWork')

 await tab(2);await tap('#lr button:first-child');await at('#fingers').getByText('人差し指',{exact:true}).tap()
 await tap('#editScope');await tap('#selectBoth button:nth-child(2)');await tap('#useGroup')
 await at('#nailPicker').waitFor({state:'hidden'})
 await tab(3)
 assert.match(await at('#editScope').innerText(),/右人差し指.*表/)
 const note=await at('#loadernote').boundingBox()
 assert.ok(note)
 for(const x of [3,note.width/2,note.width-3]){
  await page.touchscreen.tap(note.x+x,note.y+note.height/2)
  assert.match(await at('#editScope').innerText(),/右人差し指.*表/)
 }
 assert.equal(await at('#work').getAttribute('aria-pressed'),'true')
 await tap('#panelToggle')
 assert.match(await at('#editScope').innerText(),/人差し指.*表/)
 for(const s of ['#brushSelect','#widthSelect','#colourSelect']){
  assert.ok(await at(s).isVisible());await tap(s)
 }
 await tap('#inks button:nth-child(3)')
 const ink=await at('#colourSelect').getAttribute('aria-label')
 await tap('#panelToggle')
 await tap('#ink')
 const photo=async(w,h)=>{
  const data=await page.evaluate(([w,h])=>{
   const c=document.createElement('canvas');c.width=w;c.height=h
   const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,w,h);return c.toDataURL().split(',')[1]
  },[w,h])
  await at('#photo').setInputFiles({name:'white.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
  await at('#shot').waitFor()
 }
 for(const [w,h] of [[80,260],[260,80]]){
  await photo(w,h)
  if(await at('#pinShot').getAttribute('aria-pressed')!=='true')await tap('#pinShot')
  await tap('#cancelMix')
  await at('#panel').evaluate(e=>e.scrollTop=e.scrollHeight)
  await tap('#movePhoto');await tap('#foldPhoto');await tap('#foldPhoto')
  await tap('#openReference');await tap('#shot')
  assert.equal(await at('#applyMix').innerText(),'筆に使う')
  assert.equal(await at('#colourSelect').getAttribute('aria-label'),ink)
 }
 await tap('#applyMix')
 assert.match(await at('#colourSelect').getAttribute('aria-label'),/#ffffff/i)
 await tap('#unpinPhoto')
 await tab(4);await tap('#allArts')
 assert.equal(await at('#artGrid button').count(),44)
 await at('#findArt').fill('天然石')
 await at('#artGrid button:visible').first().waitFor()
 await tap('#closeCatalog');await tap('#allArts')
 assert.equal(await at('#findArt').inputValue(),'天然石')
 await at('#artGrid button:visible').first().tap()
 assert.match(await at('#editScope').innerText(),/人差し指/)
 await tab(5)
 await tap('#sealCards button:nth-child(2)')
 const back=at('#viewbar button:nth-child(4)')
 const area=await back.boundingBox()
 await tap('#aimGo')
 assert.equal(await at('#loadernote button').count(),0)
 assert.match(await at('#placedInfo').textContent(),/1枚/)
 const next=await back.boundingBox()
 assert.ok(Math.abs(next.y-area.y)<1&&Math.abs(next.x-area.x)<1)
 await page.touchscreen.tap(area.x+area.width/2,area.y+area.height/2)
 assert.match(await at('#editScope').innerText(),/裏/)
 await tap('#sides button:first-child')
 assert.match(await at('#placedInfo').textContent(),/1枚/)
 await tap('#undo')
 assert.match(await at('#placedInfo').textContent(),/0枚/)
 await tab(6);await tap('#jTypes button:first-child')
 await resize(568,320);await geometry('rotated part');await resize(402,874)
 await tap('#aimGo')
 assert.match(await at('#placedInfo').textContent(),/1個/)
 await tap('#endPlace')
 assert.ok(await at('#aimBar').isHidden())
 assert.match(await at('#placedInfo').textContent(),/1個/)
 await tab(3)
 for(let i=0;i<20;i++){
  const n=i%2+1
  await tap('#sides button:nth-child('+n+')')
  assert.ok((await at('#editScope').innerText()).includes(n===1?'表':'裏'))
  if(n===1)assert.doesNotMatch(await at('#loadernote').innerText(),/裏/)
  await tap(i%2?'#work':'#rotate')
  await tap(i%2?'#zminus':'#zplus')
 }
 await tap('#back')
 await at('#resumePhoto img').waitFor()
 assert.equal(await at('#resumeName').innerText(),name)
 const r=await at('#resume').boundingBox()
 assert.ok(r.y>=0&&r.y+r.height<=874)
 assert.deepEqual(errors,[])
 console.log('PASS coach, retry, controls, 9 sizes, enlarged text, reference colours, art, placement, switching and resume')
}finally{clearTimeout(stop);await browser.close()}
