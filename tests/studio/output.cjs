require('./local.cjs').suite(async({p,enter,tap,ready,wait,snap,assert})=>{
 const one=s=>p.locator(s).first(),click=s=>one(s).click()
 const press=s=>one(s).evaluate(b=>b.click())
 const active=()=>p.waitForSelector('#saveShot[href]')
 const busy=async()=>{
  assert(await p.isHidden('#shareShot'))
  assert.equal(await one('#saveShot').getAttribute('href'),null)
 }
 const name=()=>one('#saveShot').getAttribute('download')
 const pick=async (s,i)=>{
  await press('#'+s+' button:nth-child('+i+')');await busy();await active()
 }
 const text=s=>one(s).innerText()
 p.setDefaultTimeout(50000)
 await enter();await click('.ns-title');await click('#archiveKeep');await p.waitForSelector('#workDlg',{state:'hidden'})
 const id=p.url()
 await tap('撮影と保存');await busy();await snap('P15');await active()
 assert.match(await text('#shareHint'),/共有できません/)
 await snap('P14')
 await p.evaluate(()=>{
  window.shared=[]
  navigator.canShare=({files})=>files.length===1&&files[0].type==='image/png'
  navigator.share=async({files:[f]})=>{
   const data=new Uint8Array(await f.arrayBuffer())
   const preview=new Uint8Array(await (await fetch(document.querySelector('#photograph').src)).arrayBuffer())
   window.shared.push({name:f.name,same:data.length===preview.length&&data.every((v,i)=>preview[i]===v)})
   if(window.holdShare)await new Promise(r=>window.endShare=r)
   throw new DOMException('test',window.errorShare?'NotAllowedError':'AbortError')
  }
  const encode=HTMLCanvasElement.prototype.toBlob
  window.failureCount=0
  HTMLCanvasElement.prototype.toBlob=function(cb,...a){
   if(window.noPNG){window.failureCount++;return setTimeout(()=>cb(null),30)}
   return encode.call(this,cb,...a)
  }
 })
 await pick('tones',7)
 assert.match(await name(),/透過\.png$/)
 await snap('P07')
 await click('#shareShot')
 await p.waitForFunction(()=>document.querySelector('#shotStatus').innerText.includes('キャンセル'))
 await snap('P17')
 assert.deepEqual(await p.evaluate(()=>window.shared),[{name:await name(),same:true}])
 await p.evaluate(()=>window.errorShare=true);await click('#shareShot')
 await p.waitForFunction(()=>document.querySelector('#shotStatus').innerText.includes('共有できませんでした'))
 const download=async()=>{
  const [d]=await Promise.all([p.waitForEvent('download'),click('#saveShot')])
  assert.equal(await d.failure(),null);assert.match(d.suggestedFilename(),/透過\.png$/)
  assert.match(await text('#shotStatus'),/開始/)
  return d.suggestedFilename()
 }
 assert.notEqual(await download(),await download());await snap('P18')
 await p.evaluate(()=>{window.holdShare=true;window.errorShare=false;let b=document.querySelector('#shareShot');b.click();b.click()})
 await p.waitForFunction(()=>!!window.endShare)
 assert.equal(await p.evaluate(()=>window.shared.length),3)
 await pick('tones',2);await p.evaluate(()=>window.endShare());await wait(100)
 assert(!/キャンセル/.test(await text('#shotStatus')))
 await p.evaluate(()=>window.noPNG=true)
 await press('#tones button:nth-child(1)');await p.waitForSelector('#retryShot:visible')
 assert.equal(await p.evaluate(()=>window.failureCount),2);await busy();await snap('P16')
 await p.evaluate(()=>window.noPNG=false);await click('#retryShot');await active()
 console.log('Web Share stub compared PNG bytes, rejected cancel/error and duplicate taps. Download names unique, stale callback ignored, failed PNG retried')
 await click('#poseTitle');await snap('P02')
 const styles=await p.locator('#frames button').evaluateAll(bs=>bs.map(b=>b.lastChild.textContent))
 assert.equal(styles.length,10)
 assert.equal(styles[2],"片手を軽く握る")
 for(let i=0;i<styles.length;i++){
  if(i)await click('#poseTitle')
  await pick('frames',i+1)
  const [w,h]=await one('#photograph').evaluate(e=>[e.naturalWidth,e.naturalHeight])
  assert.deepEqual([w,h],i===8?[1500,1000]:[1200,1500])
  assert((await name()).includes(styles[i]))
  assert.equal(await p.isVisible('#shotFinger'),i===5)
  assert.equal(await p.isHidden('#shotSide'),[6,7,8].includes(i))
  if(i===5){await pick('shotSide',2);await pick('shotFinger',5);assert((await name()).includes('左小指'));await snap('P03')}
  if(i===8)await snap('P04')
 }
 await pick('shotAngle',3);await pick('tones',3);assert.match(await name(),/右傾-ローズ/)
 await pick('shotMode',2);assert.match(await name(),/両手-右傾-ローズ/)
 await pick('shotMode',3);assert.match(await name(),/デザイン表/)
 assert(await p.isHidden('#tones'));assert(await p.isHidden('#poseTitle'))
 await pick('shotMode',1);assert.match(await name(),/左手-右傾-ローズ/);assert.match(await name(),/裏側を見せる/)
 console.log('All ten poses, per-finger and paired frames, lighting and background retained across sheet and board')
 await pick('shotMode',3)
 const memo=one('#sheetMemo'),value='薬指は短め、ピンクの花を希望。'.repeat(8)
 await memo.fill(value);await busy();assert.equal(await memo.inputValue(),value.slice(0,96))
 await active();await click('#endShoot');await p.waitForSelector('#memoExit[open]')
 await click('#resumeMemo');assert.equal(await memo.inputValue(),value.slice(0,96));await snap('P10')
 await p.evaluate(()=>window.noPNG=true);await press('#refreshSheet');await p.waitForSelector('#retryShot:visible')
 assert(await p.isHidden('#poseTitle'));assert(!/ポーズ/.test(await text('#shotStatus')))
 await p.evaluate(()=>window.noPNG=false);await click('#retryShot');await active()
 assert.equal(await memo.inputValue(),value.slice(0,96))
 await memo.fill('右小指は短め');await click('#saveMemo')
 await p.waitForFunction(()=>document.querySelector('#memoStatus').innerText.includes('保存しました'))
 await active();await click('#endShoot');await ready()
 assert.equal(id,p.url())
 await tap('撮影と保存');await active();assert.equal(await memo.inputValue(),'右小指は短め')
 await memo.fill('画像にだけ表示');await click('#refreshSheet');await active()
 await click('#endShoot');await tap('撮影と保存');await active();assert.equal(await memo.inputValue(),'右小指は短め')
 await memo.fill('破棄するメモ');await p.keyboard.press('Escape');await click('#discardMemo');await ready()
 console.log('96-character memo, close confirmation, image-only change, explicit save, retry after rendering failure and discard verified')
},{deviceScaleFactor:1})
