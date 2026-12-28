import {readFileSync} from 'node:fs'
async function bridgeTest(source) {
  const assert = (x, name) => { if(!x) throw Error(name) }
  const blob = 'blob:nailstudio://studio.local/shot'
  let messages=[], complete, current=blob, selected, errors=[]
  const calls=[]
  const controls={}
  function el(id) {
    return controls[id] ??= {
      disabled:false, hidden:false, open:true, src:blob, textContent:'', style:{},
      classList:{contains:()=>false}, listeners:{},
      getAttribute:k=>k==='href'?current:null,
      setAttribute(){},
      addEventListener(name, listener) { this.listeners[name]=listener },
      replaceChildren(...list){ this.children=list },
      dispatchEvent(){ selected=this.value }
    }
  }
  const postMessage=async ({action,value})=>{
    calls.push(action)
    if(action==='save') return await new Promise(r=>complete=r)
    if(action==='share') return false
    if(action==='pick') return {png:'ABCD',colors:['#001122','#ffaa00','invalid']}
    if(action==='colors') return '#E03181'
    if(action==='keep') {messages.push(value); return true}
  }
  class Reader {
    readAsDataURL() { this.result='data:image/png;base64,iVBORw=='; this.onload() }
  }
  const env={
    window:{webkit:{messageHandlers:{studio:{postMessage}}}},
    document:{getElementById:el,createElement:()=>el('color'+Math.random())},
    File:class {}, FileReader: Reader, atob:()=>'\x00\x00',
    Event:class {}, MutationObserver:class {observe(){}},
    fetch:async()=>({blob:async()=>({})}), alert:e=>errors.push(e)
  }
  el('photo').onchange=async ev=>assert(ev.target.files.length===1,'single input')
  el('worksWarn').textContent='写真でも'
  Function(...Object.keys(env),source)(...Object.values(env))
  assert(el('worksWarn').textContent.includes('アプリ'),'local storage notice')
  await el('pickPhoto').onclick()
  assert(el('suggestions').children.length===2,'ignore invalid colors')
  el('suggestions').children[1].onclick()
  assert(selected==='#ffaa00','apply photo suggestion')
  el('newHex').textContent='#ffaa00'
  await el('saveColor').onclick()
  assert(messages[0]===selected,'store selection')
  el('mix').listeners.close()
  assert(el('suggestions').hidden && !el('suggestions').children.length,'clear photo suggestions')
  await el('usePalette').onclick()
  assert(selected==='#E03181','apply stored color')
  const click=id=>el(id).listeners.click({preventDefault(){},stopImmediatePropagation(){}})
  const pending=click('saveShot')
  await click('saveShot')
  await click('shareShot')
  for(let i=0;i<12&&!complete;i++) await Promise.resolve()
  assert(calls.filter(a=>a==='save').length===1&&!calls.includes('share'),'simultaneous save and share only executes once')
  current=blob+'2'
  el('shotStatus').textContent='new'
  complete(true)
  await pending
  assert(el('shotStatus').textContent==='new','old completion cannot overwrite new capture')
  await click('shareShot')
  assert(!calls.includes('share'),'reject stale image')
  el('photograph').src=current
  await click('shareShot')
  assert(el('shotStatus').textContent.includes('取り消し'),'cancel')
  assert(!errors.length,'no unexpected alerts')
  return 'PASS iPhone adapter: photo choices, palette, cleanup, repeated taps, stale frames, share cancellation'
}
console.log(await bridgeTest(readFileSync(new URL('./Web/phone.js', import.meta.url), 'utf8')))
