require('./local.cjs').suite(async({p,enter,tap,assert,wait})=>{
 const d=await import('./editor.mjs')
 await enter();await d.editor(p)
 const tools=await p.evaluate(()=>{
  const $=id=>document.getElementById(id),click=id=>$(id).click(),press=(id,i)=>$(id).querySelectorAll('button')[i].click(),set=(id,v)=>{const e=$(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
  const out={}
  press('tabs',1)
  click('mixBase')
  out.base=$('oldHex').textContent
  click('pickA')
  press('tray',1);click('pickB');press('tray',3)
  set('ratio','55');out.mix=[$('newHex').textContent,$('mixFormula').textContent,$('ratio').value]
  set('code','#0386cd');click('auto');out.auto=$('mixFormula').textContent
  click('exact')
  $('swatchName').value='青の見本';click('addSwatch')
  const chip=()=>$('colourChips').querySelector('[data-color="#0386cd"]')
  out.saved=chip()?.textContent;chip().click();out.picked=[$('code').value,$('swatchName').value]
  click('dropSwatch');out.removed=$('swatchInfo').textContent
  click('cancelMix');click('mixBase')
  out.cancel=$('oldHex').textContent
  set('code','#0386cd');click('exact');click('applyMix')
  click('mixBase');out.applied=$('oldHex').textContent;click('cancelMix')
  press('tabs',2)
  click('ink');set('code','#fad01d');click('exact');click('applyMix')
  click('ink');out.ink=$('oldHex').textContent;click('cancelMix')
  press('tabs',1);click('mixBase');out.after=$('oldHex').textContent;click('cancelMix')
  press('tabs',2)
  return out
 })
 console.log('Colour controls',tools)
 assert.equal(tools.saved,'青の見本');assert.equal(tools.picked[1],tools.saved);assert.match(tools.removed,/外しました/)
 assert.equal(tools.base,tools.cancel);assert.match(tools.applied,/#0386cd/i);assert.match(tools.ink,/#fad01d/i);assert.equal(tools.after,tools.applied)
 assert(tools.mix[1]&&tools.auto&&tools.mix[1]!==tools.auto)
 const settings=await p.evaluate(()=>{
  const $=id=>document.getElementById(id),click=id=>$(id).click()
  const values={}
  for(const id of ['eta','force','angle','steady','mirror','flow','sampleSource']){
   const el=$(id)
   if(el.tagName==='SELECT')el.selectedIndex=el.options.length-1
   else el.value=el.max
   el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));values[id]=el.value
  }
  click('file');$('grit').selectedIndex=2;$('grit').dispatchEvent(new Event('change'))
  $('fileAngle').value='30';$('fileAngle').dispatchEvent(new Event('input'))
  values.file=[$('grit').value,$('fileAngle').value,!$('filing').hidden]
  $('tools').querySelector('button').click();values.pen=$('filing').hidden
  return values
 })
 console.log('Brush and file settings',settings)
 assert(settings.file[2]&&settings.pen)
 await p.locator('#dToggle').click()
 const device=await p.evaluate(()=>{
  const h=document.querySelector('#dHead')
  h.selectedIndex=1;h.dispatchEvent(new Event('change'))
  for(const k of ['dDir','dSpeed'])document.querySelector('#'+k+' button:last-child').click()
  return [h.selectedIndex,...['dDir','dSpeed'].map(k=>document.querySelector('#'+k+' .on')?.textContent)]
 })
 console.log('Selected head, direction and rotation speed',device)
 assert.deepEqual(device,[1,'逆転','高'])
 await p.locator('#dGo').click()
 await p.waitForFunction(()=>document.querySelector('#dPower').getAttribute('aria-pressed')==='true',null,{timeout:15000})
 await p.locator('#dToggle').click()
 assert(await p.locator('#dPanel').isHidden())
 assert.equal(await p.locator('#dToggle').getAttribute('aria-expanded'),'false')
 await p.locator('#dToggle').click()
 assert.equal(await p.locator('#dPower').getAttribute('aria-pressed'),'false')
 await p.locator('#dToggle').click()
 console.log('Drill was powered and stopped when put down')
 const config=await p.evaluate(()=>{
  const $=id=>document.getElementById(id),click=id=>$(id).click(),press=(id,i)=>$(id).querySelectorAll('button')[i].click(),set=(id,v)=>{const e=$(id);e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}
  press('tabs',0)
  const out={shapes:[],shortcuts:[],length:[$('len').min,$('len').max]}
  for(let group=0;group<2;group++){
   press('shapeTabs',group)
   for(const b of $('shapes').querySelectorAll('button:not([hidden])')){
    b.click();out.shapes.push([$('desc').textContent,b.classList.contains('on')])
   }
  }
  press('shapeTabs',0);press('shapes',2)
  for(let k=0;k<4;k++){press('lengthChoices',k);out.shortcuts.push($('len').value)}
  set('len',3);out.minimum=$('len').value
  set('rise',40);set('curve',40);out.rise=[$('rise').value,$('curve').value]
  press('wear',0);out.natural=$('config').hidden
  press('wear',1);click('goFile');out.file=!$('filing').hidden
  return out
 })
 console.log('Nail shapes and lengths',config)
 assert.equal(config.shapes.length,20);assert(config.shapes.every(t=>t[1]))
 assert.deepEqual(config.shortcuts,['7','15','25','40'])
 assert.deepEqual(config.length,['3','40']);assert.equal(config.minimum,'3');assert(config.natural&&config.file)
},{deviceScaleFactor:1})
