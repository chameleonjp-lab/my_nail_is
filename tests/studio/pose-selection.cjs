// Cross-check the selected hand, view and saved PNG. Run from the project root.
const {createHash}=require('node:crypto')
const {writeFileSync}=require('node:fs')
const {join}=require('node:path')
require('./local.cjs').suite(async({p,tap,enter,mode,assert,snap})=>{
 const one=s=>p.locator(s).first()
 const curl='片手を軽く握る'
 const labels=['指先をそろえる','軽く曲げる','扇形に開く','横からの艶','一本に寄る','両手で魅せる','10本すべて見せる','両手を軽く握る','裏側を見せる',curl]
 const name=async()=>one('#saveShot').getAttribute('download')
 const shoot=async()=>{await tap('撮影と保存');await active()}
 const active=async()=>p.waitForFunction(()=>document.querySelector('#saveShot[href]')&&document.querySelector('#photograph').naturalWidth>0)
 const sideBtn=one('.ns-floats button:first-child'),poseBtn=one('.ns-floats button:last-child')
 const checkHand=async(side,id)=>{
  await mode('C')
  assert.equal(await sideBtn.innerText(),side)
  assert.equal(await poseBtn.innerText(),labels[id])
  assert.equal(await one('body').getAttribute('data-ns-pose'),String(id))
  assert.equal(await one('#undo').isDisabled(),true)
  assert.equal(await one('#saved').textContent(),'このまま残す')
 }
 const chooseHand=async(side,id)=>{
  await poseBtn.tap()
  const row=p.locator('.ns-modal .ns-menu button')
  assert.equal(await row.count(),6)
  await row.filter({hasText:labels[id]}).tap()
  await checkHand(side,id)
 }
 const photo=async(id,side)=>{
  await active()
  const frame=one('#frames [data-pose="'+id+'"]')
  assert.equal(await frame.getAttribute('aria-pressed'),'true')
  assert.equal(await one('#currentPose').textContent(),labels[id])
  assert.equal(await one('#photograph').getAttribute('alt'),labels[id])
  assert.equal(await one('#shotSide').isVisible(),side!=='両手')
  assert.equal(await one('#shotFinger').isVisible(),id===4)
  const file=await name()
  assert(file.endsWith(labels[id]+'.png'),file)
  if(id!==4)assert(file.includes('-'+side+'-'),file)
  const png=Buffer.from(await one('#saveShot').evaluate(async link=>{
   const blob=await(await fetch(link.href)).blob()
   const reader=new FileReader()
   return new Promise((done,fail)=>{reader.onerror=fail;reader.onload=()=>done(reader.result.split(',')[1]);reader.readAsDataURL(blob)})
  }),'base64')
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],id===7?[1500,1000]:[1200,1500])
  if(process.env.POSE_OUT)writeFileSync(join(process.env.POSE_OUT,(side==='左手'?'L':'R')+id+'.png'),png)
  const key=createHash('sha256').update(png).digest('hex')
  console.log('PNG',id,side,labels[id],key)
  return key
 }
 await enter()
 const original=p.url()
 await tap('手元');await mode('C')
 const images=new Set()
 for(const side of ['右手','左手']){
  if(side==='左手'){await sideBtn.tap();await checkHand(side,9)}
  for(const id of [0,1,2,3,8,9]){
   await chooseHand(side,id)
   if(id===9)await snap(side==='右手'?'curled-R':'curled-L')
   await shoot()
   images.add(await photo(id,side))
   await one('#endShoot').tap()
   await checkHand(side,id)
  }
 }
 assert.equal(images.size,12)
 await sideBtn.tap();await checkHand('右手',9)
 await shoot()
 const pick=async id=>{
  await one('#poseTitle').tap()
  await one('#frames [data-pose="'+id+'"]').tap()
 }
 for(const id of [0,1,2,3,4,5,6,7,8,9]){
  await pick(id)
  const hash=await photo(id,id>=5&&id<=7?'両手':'右手')
  if([0,1,2,3,8,9].includes(id))assert(images.has(hash),'hand and camera differ for '+id)
 }
 await one('#shotSide button:last-child').tap()
 assert(images.has(await photo(9,'左手')))
 await one('#poseTitle').tap()
 await p.waitForFunction(()=>document.querySelectorAll('#frames canvas').length===10)
 assert.equal(await p.locator('#frames [aria-pressed=true]').count(),1)
 await one('#closePoses').tap()
 await one('#endShoot').tap()
 await checkHand('右手',9)
 assert.equal(p.url(),original)
 console.log('PASS both hands x six views, all ten camera choices, side switch, unedited work')
},{viewport:{width:402,height:740},deviceScaleFactor:1})
