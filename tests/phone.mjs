import {editor} from './studio/editor.mjs'
// The checks of docs/fix-plan.md, done with real touches on small screens.
// Needs Playwright with Chromium:  NODE_PATH=$(npm root -g) node tests/phone.mjs [part]
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const {chromium}=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('../',import.meta.url))
const studio=(await build({bundle:true,write:false,format:'iife',logLevel:'error',logOverride:{'direct-eval':'silent'},stdin:{resolveDir:root+'src',contents:await readFile(root+'src/start.js','utf8')+`
import * as phoneThree from 'three'
import {triangleAt as phoneFace} from './contact.mjs'
import {sealLayer as rigSeals} from './stickers.js'
// Keep explicit bindings for the editor state. The bundle also contains a Three.js variable named view.
window.rig={T:phoneThree,seals:rigSeals,editor:()=>({id,view,under}),ask:q=>eval(q),nail(u,v){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld()
 const g=solo.geometry,p=phoneFace(g.attributes.position.array,g.attributes.uv.array,g.index.array,u,v),r=stage.getBoundingClientRect(),o=V(...p.point).applyMatrix4(solo.matrixWorld).project(camera)
 return [r.left+(1+o.x)*r.width/2,r.top+(1-o.y)*r.height/2]
}}`}})).outputFiles[0].contents
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.mp4':'video/mp4'}
const server=createServer(async(q,r)=>{
 const path=new URL(q.url,'http://x').pathname.slice(1)||'index.html'
 try{
  if(!/^[\w.-]+(\/[\w.-]+)?$/.test(path)||path.includes('..'))return r.writeHead(404).end()
  const content=path==='studio.js'?studio:await readFile(root+'dist/'+path)
  r.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'}).end(content)
 }catch{r.writeHead(404).end()}
}).listen(0,'127.0.0.1')
await new Promise(r=>server.on('listening',r))
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
let passed=0,failed=0
async function session(size,job){
 const [width,height]=size,context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,acceptDownloads:true}),p=await context.newPage(),cdp=await context.newCDPSession(p)
 p.setDefaultTimeout(60000)
 // Parts were put down by a touch alone before the sample came. Most checks still do that.
 await p.addInitScript(()=>{if(!localStorage.getItem('nail-aimPut'))localStorage.setItem('nail-aimPut','0')})
 const o={p,width,height}
 o.check=(no,ok,detail='')=>{ok?passed++:failed++;console.log((ok?'OK ':'NG ')+no+' '+width+'×'+height+' '+(typeof detail==='string'?detail:JSON.stringify(detail)))}
 p.on('pageerror',e=>o.check('エラー',false,e.message))
 o.ask=q=>p.evaluate(q=>rig.ask(q),q);o.nail=(u,v)=>p.evaluate(a=>rig.nail(...a),[u,v]);o.wait=t=>p.waitForTimeout(t)
 o.tap=async(s,t=220)=>{await p.locator(s).first().tap();await o.wait(t)}
 o.tab=k=>o.tap(`#tabs button:nth-child(${k})`,380)
 o.kid=(id,k)=>o.tap(`#${id} button:nth-child(${k})`)
 o.touch=async(points,release='touchEnd')=>{
  const send=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1]}]:[]})
  await send('touchStart',points[0])
  for(let i=1;i<points.length;i++)for(let j=1;j<=6;j++){await send('touchMove',points[i-1].map((v,k)=>v+(points[i][k]-v)*j/6));await o.wait(14)}
  await send(release);await o.wait(260)
 }
 // Where the finger goes so that the tool meets this place on the nail.
 o.on=async(u,v)=>{const [x,y]=await o.nail(u,v);return [x,y+(await o.ask("partsMode||seals.active()||$('rotate').classList.contains('on')?0:liftFor(stage.getBoundingClientRect().height)"))]}
 o.draw=async(...line)=>o.touch(await Promise.all(line.map(q=>o.on(...q))))
 // In sight: inside the window, inside everything that scrolls, and on top.
 o.seen=(s,whole=true)=>p.evaluate(([s,whole])=>{
  const el=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!el)return false
  const r=el.getBoundingClientRect(),y=whole?r.top+r.height/2:r.top+Math.min(20,r.height/2)
  const edge=[0,0,innerWidth,innerHeight]
  if(whole&&(r.top<edge[1]-1||r.bottom>edge[3]+1||r.left<edge[0]-1||r.right>edge[2]+1))return false
  const at=document.elementFromPoint(Math.min(innerWidth-2,r.left+Math.min(r.width/2,60)),y)
  return !!at&&(el.contains(at)||at.contains(el)&&at!==document.body&&at!==document.documentElement&&!whole)
 },[s,whole])
 o.apart=(a,b)=>p.evaluate(([a,b])=>{
  const box=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect())
  return !box(a).some(x=>box(b).some(y=>x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom-1&&y.top<x.bottom-1))
 },[a,b])
 o.go=async(path,ready="!!document.body.dataset.page")=>{await p.goto(url+'#'+path);await p.waitForFunction(ready);await o.wait(500)}
 o.make=async()=>{await o.go('');await o.tap('#home .ns-acts .ns-fill');await p.waitForFunction(()=>document.getElementById('load').hidden&&document.body.dataset.page==='make');await editor(p);await o.wait(500)}
 o.note=()=>p.$eval('#loadernote',e=>e.textContent)
 // Drawing by software can be slow, so give a message up to three seconds to come.
 o.told=text=>p.waitForFunction(t=>document.getElementById('loadernote').textContent.includes(t),text,{timeout:3000}).then(()=>true,()=>false)
 try{await job(o)}catch(e){o.check('途中で止まった',false,String(e.message).split('\n').slice(0,4).join(' '))}
 await context.close()
}
const phone=[390,664],small=[320,500],side=[750,330]
const looks=o=>o.ask("JSON.stringify([...sel.R,...sel.L].map(s=>[s.j,s.col,s.E,!!s.layer,(s.parts||[]).map(p=>p.kind)]))")
const parts={
 fingertips:[[[402,874],async o=>{
  await o.make();await o.tab(3)
  for(const hand of ['R','L']){
   if(hand==='L'){
    await o.kid('lr',2)
    await o.p.waitForFunction(()=>document.querySelector('#load').hidden&&document.querySelector('#lr .on').textContent==='左手')
   }
   for(let i=1;i<=5;i++){
    await o.kid('fingers',i);await o.kid('viewbar',3)
    const geometry=await o.ask(`(()=>{
     const h=getHand(),g=h.skin.geometry,a=g.attributes.position,ix=g.index.array
     const index=new Map(),edges=new Set(),n=a.count
     function vertex(i){
      if(index.has(i))return index.get(i)
      const key=[a.getX(i),a.getY(i),a.getZ(i)].join(',')
      if(!index.has(key))index.set(key,i)
      index.set(i,index.get(key));return index.get(key)
     }
     function inspect(i,j){
      const x=vertex(i),y=vertex(j)
      if(x!==y&&!edges.delete(y*n+x))edges.add(x*n+y)
     }
     for(let j=0;j<ix.length;j+=3){inspect(ix[j],ix[j+1]);inspect(ix[j+1],ix[j+2]);inspect(ix[j+2],ix[j])}
     return {open:edges.size,triangles:ix.length/3,angle:pivot.rotation.x}
    })()`)
    o.check('指先の断面 '+hand+i,geometry.triangles>0&&geometry.open===0&&geometry.angle>1.2,geometry)
    await o.kid('viewbar',4);o.check('裏面へ '+hand+i,await o.ask('under&&solo===shell.userData.lining'))
    await o.kid('viewbar',1)
   }
  }
 }]],
 targets:[[[402,874],async o=>{
  await o.make();await o.tab(2)
  const keys=()=>o.ask("editKeys().slice().sort().join()")
  const pattern=()=>o.ask("[...sel.R,...sel.L].map((n,i)=>n.art||n.band?(i<5?'R':'L')+(i%5):'').filter(Boolean).sort().join()")
  const checkTargets=async expected=>{
   const summary=await o.p.textContent('#patternTarget')
   o.check('柄と色の指が共通',await keys()===expected&&summary===await o.p.textContent('#pm-fingers'),summary)
   for(const b of ['#finishes button:nth-child(2)','#pm-band button[data-field=fill][value=color]']){
    if(b.startsWith('#pm')&&!await o.p.$eval('#pm-band',d=>d.open))await o.tap('#pm-band summary')
    await o.tap(b)
    o.check('予告した指だけを変更',await pattern()===expected,await pattern())
    await o.tap('#undo');o.check('1回で戻る',await pattern()==='')
   }
  }
  await checkTargets('R0,R1,R2,R3,R4')
  await o.kid('fingers',3);await checkTargets('R1')
  await o.tap('#pm-fingers');await o.tap('#pickNails [data-nail=L3]');await o.tap('#useGroup')
  await o.p.waitForSelector('#nailPicker',{state:'hidden'})
  await checkTargets('L3,R1')
  await o.tab(3);await o.tab(2)
  o.check('混在でも自動で指を増やさない',await keys()==='R1')
  await o.tap('#resumeScope');o.check('混在を復帰',await keys()==='L3,R1')
 }]],
 gestures:[[[402,874],async o=>{
  await o.make();await o.tab(3)
  await o.draw([.3,.3],[.7,.3]);await o.draw([.3,.6],[.7,.6])
  const cdp=await o.p.context().newCDPSession(o.p)
  const box=await o.p.locator('#stage').boundingBox()
  const send=(type,count,spread=42)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:Array.from({length:count},(_,i)=>({id:i+1,x:box.x+box.width/2+(i-.5)*spread,y:box.y+box.height*.52}))})
  const check=async(label,n,m)=>{
   const state=await o.ask('[history.length,future.length]')
   o.check('06 '+label,state[0]===n&&state[1]===m,state)
  }
  await check('準備',2,0)
  for(const [d,cancel] of [[3,false],[14,false],[5,true]]){
   await send('touchStart',2);await send('touchMove',2,42+d)
   await send(cancel?'touchCancel':'touchEnd',0);await o.wait(280)
   await check('拡大と中断 '+d,2,0)
  }
  await send('touchStart',2);await o.p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await send('touchEnd',0);await o.wait(280)
  await check('他画面へ切り替え',2,0)
  for(const n of [2,3]){
   await send('touchStart',n);await send('touchEnd',0);await o.wait(350)
   await check(n+'本指タップ',n-1,3-n)
  }
 }]],
 precision:[[[402,874],async o=>{
  await o.make();await o.tab(3);await o.kid('tools',3)
  await o.tap('#workbench summary');await o.tap('#showLoupe')
  const cdp=await o.p.context().newCDPSession(o.p)
  const point=()=>o.ask(`(()=>{
   const r=stage.getBoundingClientRect(),f=$('footprint').getBoundingClientRect(),p=handle.position.clone().project(camera)
   return {x:r.left+(1+p.x)*r.width/2,y:r.top+(1-p.y)*r.height/2,ringX:f.x+f.width/2,ringY:f.y+f.height/2,visible:handle.visible&&!$('nailLoupe').hidden}
  })()`)
  for(const side of [1,2]){
   await o.kid('grip',side)
   for(const flip of [false,true]){
    if((await o.p.getAttribute('#facing','aria-pressed')==='true')!==flip){await o.tap('#viewToggle');await o.tap('#facing')}
    for(const [u,v] of [[.5,.10],[.10,.50],[.90,.50],[.5,.90]]){
     const [x,y]=await o.nail(u,v),dy=await o.ask("liftFor(stage.getBoundingClientRect().height,+$('aimDistance').value)")
     const n=await o.ask('history.length')
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:y+dy}]})
     await o.wait(320)
     const a=await point()
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     await o.wait(300)
     const onTarget=await o.ask(`!!work().layer&&work().layer.getContext('2d').getImageData(${u}*512,${v}*896,1,1).data[3]>0`)
     const err=Math.max(Math.hypot(a.x-x,a.y-y),Math.hypot(a.ringX-x,a.ringY-y))
     const changed=await o.ask('history.length')===n+1
     o.check('22 持ち手'+side+' 反転'+Number(flip)+' '+u+','+v,a.visible&&err<1.5&&changed&&onTarget,{err,changed,onTarget,visible:a.visible})
     if(changed)await o.tap('#undo')
    }
   }
  }
  const w=await o.p.inputValue('#width')
  await o.tab(6);await o.tab(3)
  o.check('22 筆の太さを保持',await o.p.inputValue('#width')===w)
 }]],
 guide:[phone,small].map(size=>[size,async o=>{
  await o.go('learn');await o.tap('#startCoach',200);await o.p.waitForFunction(()=>document.getElementById('load').hidden&&!document.getElementById('coach')?.hidden);await o.wait(600)
  const step=async(n,ring)=>{await o.p.waitForFunction(n=>document.getElementById('coach').textContent.includes('使い方 '+n+' /'),n);await o.wait(350);o.check('1-1 案内'+n,await o.seen(ring),ring)}
  await step(1,'#shapes button.on');await o.kid('shapes',7);await step(2,'#tabs button:nth-child(2)');await o.tab(2);await step(3,'#colors button.on');await o.kid('colors',2)
  await step(4,'#tabs button:nth-child(3)');await o.tab(3);await step(5,'#inks button.on')
  o.check('4-5 案内と「描く」',await o.apart('#coach','#handling'));
  const tip=await o.nail(.5,.95),base=await o.nail(.5,.15),coach=await o.p.$eval('#coach',e=>e.getBoundingClientRect().top)
  o.check('4-5 案内と爪',Math.max(tip[1],base[1])<coach,[tip[1],base[1],coach].map(Math.round))
  // A newcomer touches the nail itself, not the place below it.
  await o.touch([await o.nail(.35,.6),await o.nail(.65,.6)]);await step(6,'#undo');await o.tap('#undo');await step(7,'#redo');await o.tap('#redo');await step(8,'#openCopy');await o.tap('#openCopy');await o.tap('#copyIntent [data-action=all]');await o.tap('.copyQuick button');await o.tap('#copyGo',500);await step(9,'#openShoot')
 }]),
 colour:[[phone,async o=>{
  await o.make('colour');await o.tab(2);await o.tap('#mixBase');await o.p.fill('#code','xyz');await o.tap('#applyMix')
  o.check('1-2 間違いを知らせる',await o.p.isVisible('#codeMsg')&&await o.p.isVisible('#mix'),await o.p.textContent('#codeMsg'))
  await o.p.fill('#code','#ff66aa');await o.tap('#applyMix');o.check('1-2 入れた色のまま',await o.ask('colors[sel.R[1].col]')==='#ff66aa',await o.ask('colors[sel.R[1].col]'))
  await o.kid('fingers',3);await o.kid('colors',1);await o.kid('fingers',1);o.check('2-4 先に示す',await o.seen('#mixed')&&await o.p.locator('#colors .on').count()===0)
  const before=await looks(o);await o.kid('colors',4);o.check('2-4 上部だけで戻せる',await o.seen('#undo:enabled')&&!await o.seen('#loadernote button'),await o.note());await o.tap('#undo:enabled');o.check('2-4 1回で戻る',await looks(o)===before)
  await o.tab(1);const was=await looks(o);await o.tap('#moreToggle');await o.tap('#reset')
  o.check('2-5 1回では消えない',await looks(o)===was&&await o.seen('#confirmReset')&&await o.seen('#cancelReset'))
  await o.tap('#cancelReset');o.check('2-5 初期化をやめる',await looks(o)===was&&!await o.p.isVisible('#resetDialog'))
  await o.tap('#moreToggle');await o.tap('#reset');await o.tap('#confirmReset')
  await o.p.waitForFunction(()=>!document.querySelector('#resetDialog').open&&document.querySelector('#load').hidden)
  o.check('2-5 2回目で戻す',await o.ask('sel.R.every(s=>s.col===2)'));await o.tap('#undo');o.check('2-5 取り消せる',await looks(o)===was)
  await o.kid('viewbar',4);const z=await o.ask("scene.updateMatrixWorld(true),getHand().nails.slice(1).map((n,i)=>{const p=getHand().spec[i+1],m=getHand().caps[i+1].matrixWorld,at=y=>new rig.T.Vector3(0,y,0).applyMatrix4(m);const a=at(0),b=at(.012),c=new rig.T.Vector3(0,0,.01).applyMatrix4(m);return [b.z-a.z,c.y-a.y]})")
  o.check('1-4 爪先が手前',z.every(([near,up])=>near>.004&&up>0),z)
  await o.tap('#viewToggle');await o.tap('#facing');o.check('4-10 選ぶと閉じる',!await o.p.isVisible('#viewMenu'))
 }],[phone,async o=>{
  await o.go('learn/practice');await o.go('learn');await o.tap('#learnNav button:nth-child(4)',900);await o.tap('#openbook',500)
  for(const k of [1,2,3,4]){await o.p.fill('#search','');await o.kid('filters',k);await o.p.fill('#search','マグネット');await o.wait(120);const t=await o.p.textContent('#items');o.check('1-3 分類'+k+'から',/技術・アート　[1-9]/.test(t),t.slice(0,24))}
  await o.p.fill('#search','ぴよぴよ');o.check('1-3 ないとき',(await o.p.textContent('#items')).includes('見つかりません'));await o.tap('#close')
  await o.p.evaluate(()=>scrollTo(0,1e5));await o.wait(200);o.check('4-9 下まで動かしても戻れる',await o.seen('#back'))
  await o.tap('#learnNav button:nth-child(3)',900);await o.tap('#sampleList button:nth-child(4)');const y=await o.p.evaluate(()=>scrollY);await o.tap('#sampleOpen',300);await o.p.waitForFunction(()=>document.getElementById('load').hidden&&document.body.dataset.page==='make');await o.wait(500);await o.tap('#back',500)
  o.check('4-9 元の位置へ',await o.p.evaluate(()=>document.body.dataset.page)==='learn'&&Math.abs(await o.p.evaluate(()=>scrollY)-y)<4,y)
  await o.p.evaluate(()=>scrollTo(0,0));await o.wait(200);o.check('4-12 再生前は部品なし',await o.p.evaluate(()=>[...document.querySelectorAll('video')].every(v=>!v.controls))&&await o.seen('.filmPlay',false));await o.tap('.filmPlay',700);o.check('4-12 再生',await o.p.$eval('#guideFilm',v=>v.controls&&!v.paused))
 }]],
 draw:[[phone,async o=>{
  await o.make('draw');await o.tab(3)
  const tools=await o.p.$$eval('#toolbox button',b=>b.length);o.check('3-1 筆の列',tools===10&&await o.seen('#tools button.on')&&await o.seen('#inks button.on')&&await o.seen('#width'))
  for(const s of ['#dToggle','#file','#tools button:nth-child(6)'])await o.p.$eval('#toolbox',(e,s)=>{const b=document.querySelector(s).getBoundingClientRect();e.scrollLeft+=b.left-150},s).then(async()=>o.check('3-1 横に動かして届く '+s,await o.seen(s)))
  await o.kid('tools',1);await o.ask("$('width').value=4,$('width').oninput()");await o.kid('tools',2);await o.kid('tools',1);o.check('2-3 太さを覚える',await o.ask("+$('width').value")===4)
  const r=await o.p.$eval('#width',e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}),spot=[r[0]+r[2]*.85,r[1]+r[3]/2]
  await o.touch([spot,[spot[0]+2,spot[1]-70]]);o.check('2-8 縦に動かす',await o.ask("+$('width').value")===4,await o.ask("$('width').value"))
  await o.wait(700);await o.ask("panel.scrollTop=0,1");await o.wait(150);const y=await o.p.$eval('#width',e=>{const r=e.getBoundingClientRect();return r.top+r.height/2});await o.touch([[r[0]+r[2]*.6,y],[r[0]+r[2]*.3,y]]);o.check('2-8 横は効く',await o.ask("+$('width').value")<3,await o.ask("$('width').value"))
  await o.draw([.3,.4],[.7,.4]);o.check('4-6 数字が出ない',!await o.p.isVisible('#hud')&&await o.ask('!!work().layer'))
  await o.tap('#zplus');await o.tap('#zplus');const z=await o.ask('zoom');await o.kid('fingers',3);o.check('4-3 拡大を保つ',Math.abs(await o.ask('zoom')-z)<1e-6&&z>1.4,z)
  await o.tap('#center');await o.tap('#panelToggle',400);await o.tap('#colourSelect');o.check('4-2 閉じて描く',await o.seen('#inks button.on')&&!await o.p.isVisible('#tabs'));await o.kid('inks',3);o.check('4-2 色',await o.ask('ink')==='#2b2026')
  await o.tap('#brushSelect');await o.kid('tools',3);o.check('4-2 筆',await o.ask('tool')===2);await o.draw([.5,.5]);o.check('4-2 描ける',await o.ask('!!work().layer'))
  await o.tap('#panelToggle',400);await o.tab(1);await o.kid('wear',1);await o.tab(3);await o.p.locator('#file').scrollIntoViewIfNeeded();await o.p.$eval('#file',e=>e.click());await o.wait(200);o.check('3-10 理由',(await o.note()).includes('付け爪で使えます'),await o.note())
 }],[phone,async o=>{
  await o.make('machine');await o.tab(3);await o.draw([.3,.6],[.7,.6]);const old=await o.ask('window.keep=work().layer,history.length')
  await o.p.locator('#dToggle').scrollIntoViewIfNeeded();await o.tap('#dToggle',400);o.check('3-5 ボタンが見える',await o.seen('#dGo'));await o.tap('#dGo',1600);o.check('3-5 2操作で回る',await o.ask("$('dPower').getAttribute('aria-pressed')")==='true')
  // The plan is about the practice film, so put one on by hand as well.
  await o.tap('#dPower');await o.p.$eval('#dFilm',e=>e.click());await o.wait(200);o.check('1-5 膜を塗る',await o.ask('!!work().layer.drillFilm'));await o.wait(1300)
  await o.tab(5);o.check('1-5 離れると外れる',await o.ask('work().layer===window.keep'),await o.note());o.check('1-5 戻す記録',await o.ask('history.length')===old&&await o.ask('!future.length'))
  await o.tab(1);o.check('1-5 手の爪も元のまま',await o.ask('sel.R[1].layer===window.keep'))
 }]],
 art:[[phone,async o=>{
  await o.make('art');await o.tab(6);await o.touch([await o.nail(.5,.7)]);await o.tab(4)
  const h=await o.p.$eval('#artPanel',e=>e.scrollHeight),box=await o.p.$eval('#panel',e=>e.clientHeight);o.check('3-2 めくる量',h<box*1.3,[h,box])
  const seen=new Set(await o.p.$$eval('#artShelf .free',b=>b.map(e=>+e.dataset.art)))
  await o.tap('#allArts')
  const categories=await o.p.$$eval('#filterArt option',b=>b.slice(1).map(e=>e.value))
  for(const category of categories){
   await o.p.selectOption('#filterArt',category)
   const shown=await o.p.$$eval('#artGrid button:visible',b=>b.map(e=>+e.dataset.art))
   for(const n of shown)seen.add(n)
  }
  o.check('3-2 44種に届く',seen.size===45&&seen.has(0),seen.size)
  await o.p.selectOption('#filterArt','');await o.p.fill('#findArt','天然石')
  o.check('3-2 技法名で探す',await o.p.locator('#artGrid button:visible').count()===1&&await o.seen('#artGrid [data-art="44"]'))
  await o.p.fill('#findArt','')
  const scroll=await o.p.$eval('#artGrid',g=>g.scrollTop=g.scrollHeight-g.clientHeight)
  await o.tap('#closeCatalog');await o.tap('#allArts')
  o.check('3-2 一覧の位置を保持',scroll>0&&Math.abs(await o.p.$eval('#artGrid',g=>g.scrollTop)-scroll)<2)
  await o.tap('#artGrid [data-art="13"]',300);o.check('3-3 説明と次へ',await o.seen('#directions')&&await o.seen('#aStep')&&await o.p.$eval('#directions',e=>e.scrollWidth<=e.clientWidth+1))
  await o.touch([await o.nail(.1,.1)]);o.check('3-3 進まない理由',(await o.note()).length>8,await o.note())
  const was=await looks(o);await o.tap('#sample',500);await o.tap('#artBefore');await o.tap('#artCancel');o.check('2-1 キャンセルで作品が変わらない',await looks(o)===was);await o.tap('#sample',500);await o.tap('#artReplace');o.check('2-1 知らせと戻す',await o.seen('#undo:enabled')&&!await o.seen('#loadernote button'),await o.note());await o.tap('#undo');o.check('2-1 1回で戻る',await looks(o)===was)
  await o.tap('#sample',500);await o.tap('#artReplace');await o.tap('#undo');o.check('2-1 使い終えた「戻す」は消える',!await o.p.locator('#loadernote button').count()&&await looks(o)===was);await o.tap('#sample',500);await o.tap('#artReplace');await o.p.locator('#aCopy').scrollIntoViewIfNeeded();o.check('3-4 次の行動',await o.seen('#aCopy')&&await o.seen('#aStep'));await o.tap('#aCopy');o.check('3-4 写す画面',await o.p.isVisible('#copyDlg'));await o.tap('#copyClose')
  await o.p.locator('#artList').scrollIntoViewIfNeeded();await o.tap('#artList');await o.p.$eval('[data-art="16"]',e=>e.click());await o.wait(250);o.check('2-7 重なることを知らせる',await o.seen('#loadernote button'),await o.note());await o.kid('fingers',4);o.check('2-7 指を替えると消える',!await o.p.locator('#loadernote button').count());await o.kid('fingers',2)
  await o.p.locator('#artList').scrollIntoViewIfNeeded();await o.tap('#artList');await o.p.$eval('[data-art="17"]',e=>e.click());await o.wait(250);await o.tap('#loadernote button');o.check('2-7 前の絵を消せる',await o.ask('!work().layer'))
 }],[phone,async o=>{
  await o.make('parts');await o.tab(5);o.check('4-1 柄が見える',await o.seen('#sealCards button'));const n=await o.ask('history.length');await o.kid('sealCards',2);await o.draw([.5,.5])
  o.check('4-1 2操作で貼れる',await o.ask('work().seals?.length===1&&!work().layer&&history.length')===n+1,await o.note());await o.draw([.05,.97]);o.check('4-1 端でもはみ出さない',await o.ask('history.length')===n+2)
  await o.kid('sealWay',2);o.check('手順の作業台が見える',await o.seen('#sealTray'));const b=await o.p.$eval('#sealTray',e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})
  await o.touch([[b[0]+b[2]*.16,b[1]+b[3]/2],[b[0]+b[2]*.86,b[1]+b[3]/2]]);o.check('2-6 切り出し',await o.ask('seals.started()'));await o.kid('fingers',3);o.check('2-6 移動前に準備を残すか確認',await o.seen('#parkSeal')&&await o.seen('#keepSeal'))
  await o.tap('#parkSeal');o.check('2-6 元の指に準備を保持',await o.ask('seals.hasDrafts()&&!seals.started()'))
  await o.tab(6);await o.kid('jTypes',5);await o.touch([await o.nail(.5,.4)]);await o.kid('jTypes',1);o.check('2-2 しずくが残る',await o.ask('work().parts.length===1&&work().parts[0].kind')===4)
  await o.touch([await o.nail(.5,.75)]);await o.tap('#jCopy');o.check('4-8 重ならない複製',await o.ask("work().parts.length===3&&!partError(work().parts)"),await o.note());o.check('3-1 色とサイズ',await o.seen('#jPalette button.on')&&await o.seen('#jSize'))
  await o.kid('viewbar',5);const box=await o.ask("(()=>{scene.updateMatrixWorld(true);camera.updateMatrixWorld();const m=getHand().caps[3],b=new rig.T.Box3().setFromObject(m),r=stage.getBoundingClientRect(),t=new rig.T.Vector3((b.min.x+b.max.x)/2,b.max.y,b.max.z).project(camera);return [r.left+(1+t.x)*r.width/2,r.top+(1-t.y)*r.height/2]})()")
  await o.touch([[box[0],box[1]-14]]);const selected=await o.p.evaluate(()=>rig.editor())
  o.check('4-4 14ピクセル外',selected.id===3&&selected.view===0,{box,selected})
 }]],
 sheet:[[[320,568],async o=>{
  const {p}=o,ready=()=>p.waitForSelector('#saveShot[href]')
  const save=async value=>{
   await p.fill('#sheetMemo',value);await o.tap('#saveMemo')
   await p.waitForFunction(()=>document.querySelector('#memoStatus').textContent.includes('保存しました'))
   await ready()
  }
  await o.make()
  await p.evaluate(()=>{
   Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true})
   Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new DOMException('cancel','AbortError')),configurable:true})
  })
  await o.tap('#openShoot');await ready();await o.tap('#poseTitle')
  await p.waitForFunction(()=>document.querySelectorAll('#frames canvas').length===10,null,{timeout:60000})
  await o.kid('frames',8);await ready()
  o.check('10本の構図',await p.textContent('#currentPose')==='10本すべて見せる')
  await o.tap('#poseTitle');await o.kid('frames',6);await ready()
  await o.kid('tones',7);await ready()
  await p.$eval('.shootChoices',e=>e.scrollTop=1e5)
  await o.tap('#endShoot');await o.tap('#openShoot');await ready()
  o.check('設定と表示位置',await o.seen('#shotMode')&&await o.seen('#poseTitle')&&await p.$eval('#tones button:last-child',e=>e.getAttribute('aria-pressed'))==='true')
  await o.kid('shotMode',3);await ready();await save('白い石')
  await o.tap('#endShoot');await o.tap('#back');await o.tap('.workPhoto');await ready()
  o.check('一覧のメモ',await p.inputValue('#sheetMemo')==='白い石')
  await p.fill('#sheetMemo','青い石');await o.tap('#refreshSheet');await ready()
  await o.tap('#endShoot');await o.tap('.workPhoto');await ready()
  o.check('画像のみなら原文を保持',await p.inputValue('#sheetMemo')==='白い石')
  await save('青い石')
  await o.tap('#endShoot');await o.tap('#resume');await p.waitForSelector('#load',{state:'hidden'});await editor(p)
  await o.tap('#openShoot');await ready()
  o.check('編集でも青',await p.inputValue('#sheetMemo')==='青い石')
  await o.tap('#inspectSheet');await p.locator('#sheetRows summary',{hasText:'右薬指'}).tap()
  o.check('指ごとの詳細',await p.locator('#sheetRows details').count()===10&&(await p.textContent('#sheetRows details[open] p')).includes('mm'))
  await o.tap('#readImage')
  o.check('書き出し画像そのものを拡大',await p.$eval('#sheetLarge',e=>e.src===document.querySelector('#saveShot').href&&e.clientWidth>innerWidth))
  await o.tap('#closeSheet');await o.tap('#shareShot')
  o.check('共有の中断', (await p.textContent('#shotStatus')).includes('キャンセル'))
 }]],
 photo:[phone,small,side].map(size=>[size,async o=>{
  await o.make('photo');await o.tap('#openShoot',300);await o.p.waitForSelector('#saveShot[href]');await o.wait(200)
  o.check('3-8 写真と保存',await o.seen('#photograph')&&await o.seen('#saveShot'))
  await o.p.$eval('.shootChoices',e=>e.scrollTop=1e4);await o.wait(100);await o.tap('#tones button:nth-child(3)',500);await o.p.waitForSelector('#saveShot[href]');o.check('3-8 背景を替えても見える',await o.seen('#photograph')&&await o.seen('#saveShot'))
  await o.p.$eval('#frames button:nth-child(4)',e=>e.click());await o.p.waitForSelector('#saveShot[href]');const [file]=await Promise.all([o.p.waitForEvent('download'),o.tap('#saveShot')]);o.check('4-7 ダウンロードの開始を知らせる',(await o.p.textContent('#shotStatus')).includes('ダウンロードを開始'),file.suggestedFilename())
  await o.tap('#endShoot');await o.tap('#openShoot',300);await o.p.waitForSelector('#saveShot[href]');o.check('4-7 前の選択',await o.p.$eval('#frames button:nth-child(4)',e=>e.getAttribute('aria-pressed'))==='true'&&await o.p.$eval('#tones button:nth-child(3)',e=>e.getAttribute('aria-pressed'))==='true')
 }]),
 look:[[phone,async o=>{
  // White stage, true colours, a natural nail that stays in the finger, the reminder, the buttons.
  const pixel=(shot,x,y)=>o.p.evaluate(async([b,x,y])=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const k=i.width/innerWidth;return [...g.getImageData(Math.round(x*k),Math.round(y*k),1,1).data].slice(0,3)},[shot.toString('base64'),x,y])
  const small=()=>o.p.$$eval('button,.file,#saveShot',b=>b.filter(e=>e.getClientRects().length&&!e.closest('#inks,#colors,#tray,#mix,#stage[inert]')).map(e=>{const r=e.getBoundingClientRect();return [e.id||e.textContent.trim(),Math.round(r.width),Math.round(r.height)]}).filter(([,w,h])=>h<39.5||w<36))
  await o.p.goto(url);await o.p.waitForFunction(()=>document.getElementById('worksWarn').textContent);await o.wait(300)
  o.check('5-2 作品がないときの注意',await o.p.$eval('#worksNote',e=>!!e.getClientRects().length&&e.textContent.includes('写真に保存')&&e.textContent.includes('消える')))
  o.check('5-4 トップの大きさ',!(await small()).length,await small())
  await o.make('look');o.check('5-1 白い画面',await o.p.$eval('#stage',e=>getComputedStyle(e).backgroundColor)==='rgb(255, 255, 255)'&&await o.p.$eval('#stage',e=>getComputedStyle(e).backgroundImage)==='none')
  const L=await o.ask('getHand().spec[1].L'),end=()=>o.ask('(()=>{const g=getHand().nails[1].geometry.attributes.position;let m=0;for(let i=0;i<g.count;i++)m=Math.max(m,g.getY(i)*1000);return m})()')
  o.check('5-3 付け爪の下の自爪は短い',await end()<L-1.2,[await end(),L]);await o.tab(1);await o.tap('#wear button:nth-child(1)',400);o.check('5-3 自爪は元の長さ',await end()>L+.4,await end())
  await o.tap('#undo',400);o.check('5-3 戻すと短い',await end()<L-1.2,await end())
  await o.tab(3);o.check('5-3 描くときも短い',await end()<L-1.2,await end())
  for(const hex of ['#ffffff','#a93558','#5a9b8f','#808080']){
   await o.tab(2);await o.tap('#mixBase');await o.p.fill('#code',hex);await o.tap('#exact');await o.tap('#applyMix',300);await o.tab(3);await o.wait(250);const [x,y]=await o.nail(.38,.42),shot=await o.p.screenshot(),got=await pixel(shot,x,y),want=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
   o.check('5-1 選んだ色で見える '+hex,Math.max(...got.map((v,i)=>Math.abs(v-want[i])))<=22,[got,want])
   if(hex==='#ffffff'){const [a,b]=await o.nail(.93,.4),side=await pixel(shot,a,b);o.check('5-1 白い爪の縁が見える',Math.max(...side)<244,side)}
  }
  const look=s=>o.p.$eval(s,e=>{const c=getComputedStyle(e);return [c.color,c.backgroundColor,c.borderColor,c.borderRadius].join()})
  const chosen=[await look('#tools button.on')];await o.tab(6);chosen.push(await look('#jTypes button.on'));await o.tab(5);chosen.push(await look('#sealCards button.on'));await o.tab(1);chosen.push(await look('#shapes button.on'))
  o.check('5-4 選んだ印がそろう',new Set(chosen).size===1,chosen[0])
  const contrast=await o.p.$$eval('#openShoot,#back,#tabs button,#fingers button,#wear button,#shapes button,#viewbar button',b=>{const lum=q=>{const v=q.map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);return Math.min(...b.filter(e=>e.getClientRects().length&&!e.disabled).map(e=>{let n=e,bg;for(;n;n=n.parentElement){bg=rgb(getComputedStyle(n).backgroundColor);if(bg.length===3||bg[3]===1)break}const a=lum(rgb(getComputedStyle(e).color)),c=lum(bg.slice(0,3));return (Math.max(a,c)+.05)/(Math.min(a,c)+.05)}))})
  o.check('5-4 文字の見分けやすさ',contrast>=4.5,contrast.toFixed(2))
  await o.tap('#openShoot',300);await o.p.waitForSelector('#saveShot[href]');o.check('5-4 撮影の大きさ',!(await small()).length,await small());o.check('5-1 写真も白が標準',await o.p.$eval('#tones button',e=>e.getAttribute('aria-pressed'))==='true');await o.tap('#endShoot')
  await o.ask('(touched&&touched(),1)');await o.tap('#back',500);await o.p.waitForSelector('.work img');o.check('5-2 一覧の注意は作品より上',await o.p.evaluate(()=>{const n=document.getElementById('worksNote').getBoundingClientRect(),w=document.querySelector('.work').getBoundingClientRect();return n.bottom<=w.top&&n.height<190}));o.check('5-4 一覧の大きさ',!(await small()).length,await small())
  await o.tap('.workMore');o.check('5-4 名前の画面の大きさ',!(await small()).length,await small());await o.tap('#closeWork');await o.tap('header .ns-link',400);o.check('5-4 学ぶの大きさ',!(await small()).length,await small())
 }]],
 under:[[phone,async o=>{
  // The underside of a tip: chosen, coloured, painted, taken back, kept and copied without touching the face.
  const back=(k=1)=>o.ask(`(()=>{const b=sel.R[${k}].back||{};return {col:b.col??null,art:b.art||0,finish:b.finish??null,layer:!!b.layer,parts:b.parts?.length||0,seals:b.seals?.length||0}})()`)
  const face=(k=1)=>o.ask(`(()=>{const b=sel.R[${k}];return [b.col,b.art,!!b.layer,b.parts?.length||0,b.E,b.j].join()})()`)
  const painted=(who='solo')=>o.ask(`(()=>{const c=work().layer;if(!c)return 0;const d=c.getContext('2d').getImageData(0,0,512,896).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>40;return n})()`)
  const at=async(u,v)=>{const [x,y]=await o.nail(u,v);return [x,y+await o.ask('liftFor(stage.getBoundingClientRect().height)')]};o.draw=async(...line)=>o.touch(await Promise.all(line.map(q=>at(...q))))
  await o.make('under');o.check('6-1 形では切り替えない',!await o.p.$eval('#sides',e=>e.getClientRects().length));const first=await face()
  await o.tab(2);o.check('6-1 切り替えが見える',await o.seen('#sides')&&await o.apart('#sides','#lr')&&await o.apart('#sides','#history'))
  o.check('6-1 飾らない裏は元のまま',await o.ask('hands.R.caps.every(c=>!c.userData.lining)'))
  await o.kid('sides',2);o.check('6-1 手のひらが見える',await o.p.evaluate(()=>rig.editor().view)===1);await o.kid('colors',8)
  o.check('6-1 裏だけ5本とも変わる',(await Promise.all([0,1,2,3,4].map(back))).every(b=>b.col===7)&&await face()===first,await back())
  o.check('6-1 裏の面ができる',await o.ask('hands.R.caps.every(c=>!!c.userData.lining)'));await o.kid('surface',4);await o.kid('finishes',2);o.check('6-1 模様と質感',(await back()).art===1&&(await back()).finish===3)
  await o.kid('sides',1);o.check('6-1 表に戻る',await o.p.evaluate(()=>rig.editor().view)===0&&await o.p.$eval('#colors button.on',e=>[...e.parentElement.children].indexOf(e))===2);await o.kid('sides',2)
  await o.tab(3);o.check('6-2 描く画面も裏',await o.p.evaluate(()=>rig.editor().under&&rig.editor().view===3));o.check('6-2 指を外して見せる',!await o.ask('getHand().skin.visible')&&await o.ask('solo.children.some(c=>c.userData.guide&&c.visible)'))
  o.check('6-2 道具の並び',await o.apart('#sides','#handling')&&await o.apart('#handling','#panelToggle'))
  const [lx]=await o.nail(.25,.2),[rx]=await o.nail(.75,.2);o.check('6-2 左右が逆にならない',rx>lx+20,[lx,rx])
  await o.draw([.3,.3],[.7,.3]);const n=await painted();o.check('6-2 裏に描ける',n>4000&&!(await face()).includes('true'),n)
  const shot=await o.p.screenshot(),[px,py]=await o.nail(.5,.3),got=await o.p.evaluate(async([b,x,y])=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const k=i.width/innerWidth;return [...g.getImageData(x*k,y*k,1,1).data]},[shot.toString('base64'),px,py]);o.check('6-2 描いた色が見える',got[0]>170&&got[1]>150,got)
  await o.tap('#rotate');o.check('6-2 回すと指に付く',await o.ask('getHand().skin.visible')&&!await o.ask('solo.children.some(c=>c.userData.guide&&c.visible)'));await o.tap('#work');o.check('6-2 描くで外れる',!await o.ask('getHand().skin.visible'))
  await o.kid('viewbar',1);o.check('6-3 正面は表',!await o.ask('under')&&await o.ask('getHand().skin.visible'));await o.draw([.3,.5],[.7,.5]);o.check('6-3 表にも描ける',(await face()).includes('true')&&await painted()>4000)
  await o.tap('#undo');o.check('6-3 表の取り消し',!(await face()).includes('true')&&!await o.ask('under'));await o.tap('#undo');o.check('6-3 裏の取り消しで裏が見える',await o.p.evaluate(()=>rig.editor().under&&rig.editor().view===3)&&!(await back()).layer)
  await o.tap('#redo');o.check('6-3 進むと裏の絵が戻る',await o.ask('under')&&(await back()).layer);await o.tap('#redo');o.check('6-3 進むと表の絵が戻る',!await o.ask('under')&&(await face()).includes('true'))
  // Turning the nail over by hand and going on to draw continues on the side in sight.
  await o.tap('#rotate');await o.ask('(pivot.rotation.set(0,3,0),render=true,1)');await o.tap('#work');o.check('6-3 回して描くと、見えている面',await o.ask('under&&!getHand().skin.visible'));await o.kid('viewbar',2);await o.tap('#work');o.check('6-3 横から見ても替わらない',await o.ask('under'))
  await o.kid('viewbar',4);const before=await painted();await o.kid('tools',6);await o.draw([.3,.3],[.7,.3]);o.check('6-4 消しゴム',await painted()<before*.8,[before,await painted()]);for(const k of [2,3,4,5]){await o.kid('tools',k);const a=await painted();await o.draw([.4,.12+k*.03],[.6,.14+k*.03]);o.check('6-4 筆 '+k,await painted()>=a&&await o.ask('history.length')>0)}
  await o.tap('#coat');o.check('6-4 全体に塗る',await painted()>4e5);await o.tap('#clearArt');o.check('6-4 裏だけ消す',!(await back()).layer&&(await face()).includes('true'))
  await o.p.$eval('#file',e=>e.click());await o.wait(150);o.check('6-4 ヤスリは表へ案内',(await o.p.textContent('#loadernote')).includes('表に替える')&&await o.ask('tool')!==6)
  await o.tab(5);o.check('6-5 シールも裏',await o.ask('under'));await o.touch([await o.nail(.5,.2)]);o.check('6-5 シールを貼る',await o.ask('sel.R[1].back.seals.length===1&&!sel.R[1].seals'));await o.kid('sealCards',4);await o.touch([await o.nail(.5,.62)]);o.check('6-5 2枚目のシール',await o.ask('sel.R[1].back.seals.length')===2)
  await o.tab(6);await o.touch([await o.nail(.5,.18)]);await o.touch([await o.nail(.5,.6)]);o.check('6-5 飾りを2つ',(await back()).parts===2);o.check('6-5 隠れる所を知らせる',(await o.p.textContent('#loadernote')).includes('隠れます'))
  await o.kid('viewbar',4);const show=()=>o.ask('solo.children.filter(c=>c.userData.jewel).map(c=>c.visible).join()');o.check('6-5 外している間は両方',await show()==='true,true');await o.tap('#rotate');o.check('6-5 指に付けると先だけ',await show()==='true,false',await show())
  o.check('6-5 飾りは外を向く',await o.ask("solo.children.filter(c=>c.userData.jewel).every(c=>c.matrixWorld.elements[10]*solo.matrixWorld.elements[10]<0)"))
  await o.tab(1);o.check('6-6 形では表',!await o.ask('under'));await o.kid('fingers',3);await o.ask("(update({j:0,E:15}),1)");o.check('6-6 形を変えても裏が残る',(await back()).parts===2&&(await back()).seals===2)
  await o.tab(3);await o.tap('#file');const cut=()=>o.ask("(()=>{const a=shell.userData.lining.geometry.attributes.position,b=shell.geometry.attributes.position;return [a.getY(49*54+24)*1000,b.getY(49*54+24)*1000]})()"),old=await cut(),rim=await at(.5,.004)
  await o.touch(Array.from({length:9},(_,i)=>[rim[0]+(i%2?34:-34),rim[1]]));const now=await cut();o.check('6-6 ヤスリで裏も短くなる',now[0]<old[0]-.05&&Math.abs(now[0]-now[1])<.3,[old,now])
  o.p.once('dialog',async d=>{
   const ok=d.type()==='confirm'&&d.message().startsWith('右薬指（1本）')&&d.message().includes('表と裏')
   o.check('6-7 置換の対象と範囲',ok,d.message())
   if(ok)await d.accept()
   else await d.dismiss()
  })
  await o.tap('#openCopy');await o.tap('#copyIntent [data-action=all]');await o.tap('#copyTo [data-nail="R3"]');await o.tap('#copyGo',500);o.check('6-7 裏も写る',(await back(3)).parts===2&&(await back(3)).seals===2);await o.ask("sel.R[3].back.parts[0].size=9,1");o.check('6-7 写した先は別物',await o.ask('sel.R[1].back.parts[0].size')!==9);await o.ask("sel.R[3].back.parts[0].size=2,1")
  await o.wait(1600);await o.p.reload();await o.p.waitForFunction(()=>document.querySelector('#load').hidden&&document.body.dataset.page==='make');await editor(o.p);await o.wait(500);const kept=await back();o.check('6-7 保存して開き直す',kept.col===7&&kept.finish===3&&kept.seals===2&&kept.parts===2&&(await face()).includes('true'),kept);o.check('6-7 開いた後の裏の絵',await o.ask('hands.R.caps[1].userData.lining.children.filter(c=>c.userData.jewel).length')===2)
  await o.tab(2);await o.kid('sides',2);await o.kid('fingers',1);await o.tap('#plainBack');o.check('6-8 裏をまとめて外す',(await o.ask('sel.R.every(s=>!s.back)'))&&await o.ask('hands.R.caps.every(c=>!c.userData.lining)'));await o.tap('#undo');o.check('6-8 外したのを戻す',(await back()).parts===2)
 }],[phone,async o=>{
  // Every technique, the magnet, the camera, and the places without an underside.
  const at=async(u,v)=>{const [x,y]=await o.nail(u,v);return [x,y+await o.ask('liftFor(stage.getBoundingClientRect().height)')]};o.draw=async(...line)=>o.touch(await Promise.all(line.map(q=>at(...q))))
  await o.make('under2');await o.tab(4);await o.tap('#artShelf .free');await o.kid('sides',2);const bad=[]
  for(let k=1;k<=44;k++){const r=await o.ask(`(()=>{work().chosen=${k};work().seq=(work().seq||0)+1;$('sample').click();$('artReplace').click();const b=sel.R[1].back;return !!(b?.layer||b?.parts?.length)&&!sel.R[1].layer&&!sel.R[1].parts?.length&&solo===shell.userData.lining})()`);if(!r)bad.push(k)}
  o.check('6-9 アート44種の見本',!bad.length,bad.length?bad:'44種');await o.ask("($('clearArt').click(),1)")
  await o.ask("(()=>{work().chosen=0;aim(0);desk.refresh();syncWorkbench();$('artShelf').querySelector('.free').click();$('magAll').click();$('mat').value='magnet';$('mat').onchange();return 1})()");await o.wait(300)
  const field=()=>o.ask("Array.from(work().layer?.optics?.field||[]).reduce((a,v,i)=>(a*31+v)%1e9,7)"),f0=await field();await o.draw([.3,.4],[.7,.4]);await o.wait(200);o.check('6-9 磁石が裏で動く',await field()!==f0,[f0,await field()])
  const picture=async pose=>{await o.p.$eval(`#frames button:nth-child(${pose})`,e=>e.click());await o.p.waitForSelector('#saveShot[href]');await o.wait(100);const [d]=await Promise.all([o.p.waitForEvent('download'),o.tap('#saveShot')]),b=(await readFile(await d.path())).toString('base64')
   return {name:await o.p.$eval('#saveShot',e=>e.download),...await o.p.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let clear=0,full=0,dark=0;for(let k=0;k<d.length;k+=4){d[k+3]===0?clear++:d[k+3]===255?full++:d[k+3]>30&&d[k]+d[k+1]+d[k+2]<90&&dark++}const n=d.length/4;return {w:c.width,h:c.height,clear:clear/n,full:full/n,dark}},b)}}
  await o.tap('#openShoot',300);await o.p.waitForSelector('#saveShot[href]');for(const w of [320,390]){await o.p.setViewportSize({width:w,height:664});o.check('6-10 背景の名前が折れない '+w,await o.p.$$eval('#tones button',b=>{const n=b.map(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length});return n.every(k=>k===1)&&b.at(-1).getBoundingClientRect().right<=innerWidth-8}))}let s=await picture(9);o.check('6-10 白い背景は透けない',s.full===1&&s.w===1500&&s.h===1000,s);await o.p.$eval('#tones button:last-child',e=>e.click());await o.wait(400)
  for(const pose of [1,3,8,9,10]){s=await picture(pose);o.check('6-10 背景の透過 '+pose,s.clear>.15&&s.full>.2&&s.dark<30&&s.name.endsWith('-透過.png'),s)}
  o.check('6-10 透明と分かる',(await o.p.textContent('#shotStatus')).length>5&&await o.p.$eval('#photograph',e=>getComputedStyle(e).backgroundImage.includes('conic')));o.check('6-10 保存が見える',await o.seen('#photograph')&&await o.seen('#saveShot'));await o.tap('#endShoot')
  await o.tab(1);await o.tap('#wear button:nth-child(1)',300);await o.tab(3);await o.kid('sides',2);o.check('6-11 自爪では案内',!await o.ask('under')&&(await o.p.textContent('#loadernote')).includes('付け爪に替える'));await o.tap('#loadernote button',400);o.check('6-11 替えて裏へ',await o.ask('under&&current().cap'))
  await o.go('learn/practice',"document.getElementById('load').hidden&&!!document.getElementById('chooseService').getClientRects().length");o.check('6-11 練習では出さない',!await o.p.$eval('#sides',e=>e.getClientRects().length)&&!await o.ask('under'))
 }],...[small,side,[768,950]].map(size=>[size,async o=>{
  await o.make('sides');for(const k of [2,3,4,5,6,7]){await o.tab(k);await o.kid('sides',2);const all=['#lr','#history','#handling','#panelToggle','#viewbar','#zoom'],hit=[];for(const s of all)if(!await o.apart('#sides',s))hit.push(s);o.check('6-12 重ならない '+k,await o.seen('#sides')&&!hit.length,hit);await o.tap('#panelToggle',350);o.check('6-12 閉じたとき '+k,await o.seen('#sides')&&await o.apart('#sides','#handling')&&await o.apart('#sides','#lr'));await o.tap('#panelToggle',350)}
 }])],
 paint:[[phone,async o=>{
  // Ways of drawing taken from painting apps.
  const set=(id,v)=>o.p.$eval('#'+id,(e,v)=>{if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event(e.type==='range'?'input':'change',{bubbles:true}))},v)
  const count=()=>o.ask('(()=>{const l=work().layer;if(!l)return [0,0,0];const d=l.getContext("2d").getImageData(0,0,512,896).data;let a=0,b=0,all=0;for(let y=0;y<896;y+=2)for(let x=0;x<512;x+=2){if(d[4*(y*512+x)+3]>60){all++;x<256?a++:b++}}return [all,a,b]})()')
  const at=(u,v)=>o.ask(`(()=>{const l=work().layer;return l?[...l.getContext('2d').getImageData(${Math.round(u*512)},${Math.round(v*896)},1,1).data]:[0,0,0,0]})()`)
  const clear=async()=>{await o.p.$eval('#clearArt',e=>e.click());await o.wait(200)}
  await o.make('paint');await o.tab(3);await set('tidy',false);await set('steady','0');await o.kid('tools',2);await set('width',.8)
  o.check('9-1 太さと見本が見える',await o.seen('#width')&&await o.seen('#trial'))
  await set('mirror','side');await o.wait(250);o.check('9-2 左右の線',await o.p.$eval('#mirrorAxis',e=>!e.hidden));await o.draw([.2,.3],[.35,.5]);let n=await count();o.check('9-2 左右対称',n[1]>40&&Math.abs(n[1]-n[2])<n[1]*.05,n);await clear()
  await set('mirror','5');await o.draw([.5,.42],[.5,.34]);const spots=await o.ask('(()=>{const d=drawnOn(work().layer),seen=new Uint8Array(d.length);let n=0;for(let s=0;s<d.length;s++)if(d[s]&&!seen[s]){let q=[s],c=0;seen[s]=1;while(q.length){const k=q.pop();c++;for(const j of [k-1,k+1,k-256,k+256])if(d[j]&&!seen[j]){seen[j]=1;q.push(j)}}if(c>30)n++}return n})()');o.check('9-2 まわりに5つ',spots===5,spots);await clear();await set('mirror','')
  // One stroke, then a second one that stays inside it or below it.
  await o.kid('tools',3);await o.kid('inks',2);await set('width',4);await o.draw([.5,.5]);const disc=(await count())[0];await o.kid('inks',5);await set('where','on');await o.kid('tools',1);await o.draw([.15,.5],[.85,.5]);o.check('9-3 今の絵の中だけ',(await count())[0]<=disc*1.03&&(await at(.5,.5))[1]<140,[disc,await count(),await at(.5,.5)])
  await o.tap('#undo');await set('where','under');await o.draw([.15,.5],[.85,.5]);o.check('9-3 今の絵の下',(await count())[0]>disc*1.5&&(await at(.5,.5))[1]>220&&(await at(.2,.5))[1]<140,[await at(.5,.5),await at(.2,.5)]);await set('where','')
  await clear();await o.kid('inks',2);await o.kid('tools',2);await set('width',.9);await set('mirror','side');await o.draw([.5,.3],[.25,.5],[.5,.7]);await set('mirror','');const ring=(await count())[0]
  await o.p.$eval('#toolbox',e=>e.scrollLeft=999);await o.kid('tools',8);await o.kid('inks',5);await o.draw([.5,.5]);o.check('9-4 囲んだ所を塗りつぶす',(await count())[0]>ring*1.6&&(await at(.5,.5))[0]>150&&(await at(.5,.5))[1]<90&&(await at(.08,.5))[3]===0,[ring,await count(),await at(.5,.5),await at(.08,.5)])
  o.check('9-4 太さは出さない',await o.p.$eval('#widthLine',e=>e.hidden))
  await o.tap('#pick');await o.draw([.5,.5]);const got=await o.ask('ink');o.check('9-5 爪から色を取る',Math.abs(parseInt(got.slice(1,3),16)-0xc2)<26&&!await o.ask('picking'),got)
  await clear();await o.kid('tools',1);await set('width',3);await o.kid('inks',2);await o.draw([.3,.4],[.3,.6]);const before=await at(.55,.5);await o.kid('tools',7);await set('width',4);await o.draw([.3,.5],[.62,.5]);const after=await at(.55,.5);o.check('9-6 なじませる',before[3]<20&&after[3]>before[3]+30,[before,after]);o.check('9-6 戻せる',(await o.tap('#undo'),(await at(.55,.5))[3]===before[3]))
  // The line gets thin ends only when asked.
  const width=v=>o.ask(`(()=>{const d=drawnOn(work().layer);let n=0;for(let i=0;i<256;i++)n+=d[Math.round(${v}*448)*256+i];return n})()`)
  await clear();await o.kid('tools',2);await set('width',1.2);await o.draw([.5,.25],[.5,.75]);const thick=[await width(.262),await width(.5),await width(.738)];await clear();await set('taper',true);await o.draw([.5,.25],[.5,.75]);const thin=[await width(.262),await width(.5),await width(.738)];o.check('9-7 両端が細い',thin[0]<thick[0]*.75&&thin[2]<thick[2]*.75&&thin[1]>thick[1]*.85,[thick,thin]);await set('taper',false)
  // Held still, a shaky line becomes straight and a loop becomes a circle.
  const cdp=await o.p.context().newCDPSession(o.p),hold=async line=>{const q=[];for(const l of line)q.push(await o.on(...l));const send=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1]}]:[]});await send('touchStart',q[0]);for(const p of q.slice(1)){await send('touchMove',p);await o.wait(16)}await o.wait(900);const told=await o.note();await send('touchEnd');await o.wait(300);return told}
  await clear();await set('tidy',true);const line=Array.from({length:20},(_,i)=>[.2+.03*i,.5+(i%2?.004:-.004)]);o.check('9-8 直線に整える',(await hold(line)).includes('まっすぐ'));o.check('9-8 1回で戻せる',(await o.tap('#undo'),!await o.ask('!!work().layer')))
  const loop=Array.from({length:26},(_,i)=>{const t=i/25*6;return [.5+.2*Math.cos(t),.5+.11*Math.sin(t)]});o.check('9-8 円に整える',(await hold(loop)).includes('円に'),await o.note())
  await clear();await o.ask("note('')");await o.draw([.25,.5],[.5,.45],[.75,.5]);o.check('9-8 止めなければそのまま',!(await o.note()).includes('整えました'))
  // Two fingers take back, three return.
  const tap=async n=>{const p=Array.from({length:n},(_,i)=>({x:150+i*40,y:220+i*8,id:i+1}));await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:p});await o.wait(50);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await o.wait(300)}
  await tap(2);o.check('9-9 2本指のタップで戻す',!await o.ask('!!work().layer'),await o.note());await tap(3);o.check('9-9 3本指のタップで進む',await o.ask('!!work().layer'),await o.note())
  // Someone who never pauses is saved all the same.
  await o.p.waitForFunction(()=>document.getElementById('saved').textContent==='保存済み');const was=await o.ask('meta.updated');for(let i=0;i<16;i++){await o.ask('touched()');await o.wait(400)}o.check('9-11 休まず作っても保存される',await o.ask('meta.updated')>was)
  // Reading a work slowly must not show an empty hand that looks ready.
  await o.p.waitForFunction(()=>document.getElementById('saved').textContent==='保存済み');await o.p.evaluate(()=>sessionStorage.setItem('slow','1'));await o.p.addInitScript(()=>{if(sessionStorage.getItem('slow')){const f=IDBFactory.prototype.open;IDBFactory.prototype.open=function(...a){const r=f.apply(this,a),d=Object.getOwnPropertyDescriptor(IDBRequest.prototype,'onsuccess')||{};Object.defineProperty(r,'onsuccess',{set(g){d.set.call(r,e=>setTimeout(()=>g?.call(r,e),2500))}});return r}}})
  await o.p.reload();await o.p.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden,null,{polling:20});o.check('9-12 読み終わるまで隠す',await o.ask("room==='make'&&!!work().layer"));await o.p.evaluate(()=>sessionStorage.removeItem('slow'))
  // Settings are kept, and lessons do not use them.
  await set('mirror','6');o.check('9-10 覚えている',await o.p.evaluate(()=>localStorage.getItem('nail-mirror'))==='6')
 }],[phone,async o=>{
  // Aiming first. The sample shows what comes before anything is put down.
  await o.p.addInitScript(()=>{localStorage.removeItem('nail-aimPut')})
  const set=(id,v)=>o.p.$eval('#'+id,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v)
  const parts=()=>o.ask('(work().parts||[]).map(p=>[p.kind,p.size,p.angle,p.u,p.v])'),ghost=()=>o.ask('rackUI.ghost()&&[rackUI.ghost().u,rackUI.ghost().v,rackUI.sampleNode().scale.x*1000]')
  await o.make('aim');await o.tab(6);let g=await ghost();o.check('10-1 置く前に見本',!!g&&!(await parts()).length&&await o.seen('#aimGo'),g)
  await o.kid('jTypes',5);await set('jSize',4.2);await set('jAngle',60);g=await ghost();o.check('10-1 サイズが見本に出る',Math.abs(g[2]-4.2)<.01,g);o.check('10-1 まだ置いていない',!(await parts()).length&&await o.ask('history.length')===0)
  const [x,y]=await o.nail(.5,.5);await o.touch([[x,y],[x-14,y+20]]);const moved=await ghost();o.check('10-2 見本だけが動く',!(await parts()).length&&moved[0]<g[0]-.04&&moved[1]>g[1]+.03,[g,moved])
  await o.tap('#aimGo');let p=await parts();o.check('10-2 ボタンで置く',p.length===1&&p[0][1]===4.2&&p[0][2]===60&&Math.abs(p[0][3]-moved[0])<.02&&Math.abs(p[0][4]-moved[1])<.02,p)
  await o.touch([await o.nail(.5,.2)]);g=await ghost();o.check('10-2 押した所へ見本が来る',Math.hypot(g[0]-.5,g[1]-.2)<.06,g)
  // A second finger taps while the first one still aims.
  const other=(x,y)=>o.p.evaluate(async([x,y])=>{const c=document.querySelector('#viewport canvas'),go=t=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,composed:true,pointerId:77,pointerType:'touch',clientX:x,clientY:y}));go('pointerdown');await new Promise(r=>setTimeout(r,60));go('pointerup')},[x,y])
  const cdp=await o.p.context().newCDPSession(o.p),send=(type,...q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q.map((q,i)=>({x:q[0],y:q[1],id:i+1}))}),[a,b]=await o.nail(.5,.2)
  await send('touchStart',[a,b]);await o.wait(250);await send('touchMove',[a+12,b+16]);await o.wait(60);await other(300,300);await o.wait(250);o.check('10-3 2本目の指で置く',(await parts()).length===2,await parts());await send('touchEnd');await o.wait(200);o.check('10-3 指を離しても増えない',(await parts()).length===2)
  await o.touch([await o.nail(p[0][3],p[0][4])]);o.check('10-4 置いた物は選べる',await o.p.$eval('#partBar',e=>!e.hidden)&&await o.p.$eval('#aimBar',e=>e.hidden)&&!await ghost());await o.tap('#jRemove');o.check('10-4 外すと見本に戻る',(await parts()).length===1&&!!await ghost())
  // Pearls next to each other, from any side.
  o.p.once('dialog',async d=>{
   const ok=d.type()==='confirm'&&/この面のパーツを2個すべて外しますか/.test(d.message())
   o.check('10-5 前のパーツを2個外す',ok,d.message())
   if(ok)await d.accept()
   else await d.dismiss()
  })
  await o.tap('#undo');await o.p.$eval('#jClear',e=>e.click());await o.wait(200);await o.kid('jTypes',1);await o.touch([await o.nail(.5,.5)]);for(let i=0;i<7;i++)await o.tap('#aimGo');p=await parts()
  const mm=await o.ask('(()=>{const q=work().parts.map((_,i)=>solo.children.find(c=>c.userData.jewel&&c.userData.index===i).position);let near=0;q.forEach((a,i)=>{if(q.some((b,j)=>i!==j&&a.distanceTo(b)*1000<2.08))near++});return [q.length,near]})()');o.check('10-5 続けて押すと隣に並ぶ',mm[0]===7&&mm[1]===7&&!await o.ask('partError(work().parts)'),mm)
  // Stickers and brushes share the same way.
  await o.tab(5);o.check('10-6 シールの見本',await o.ask('!!seals.ghost()&&!(work().seals||[]).length')&&(await o.p.textContent('#aimGo'))==='ここに貼る');await set('sealSize',1.6);await o.tap('#aimGo',500);o.check('10-6 シールを貼る',await o.ask('work().seals.length===1&&work().seals[0].size')===1.6)
  await o.tab(3);o.check('10-7 描くは、すぐ描ける',await o.p.$eval('#aimBar',e=>e.hidden)&&await o.p.$eval('#work',e=>e.classList.contains('on')));await o.tap('#sight');const layer=()=>o.ask('work().layer?drawnOn(work().layer).reduce((a,b)=>a+b,0):0');const [c,d]=await o.nail(.5,.6);await o.touch([[c,d],[c+8,d-20]]);o.check('10-7 合わせる間は描かない',!await layer())
  await o.tap('#aimGo');o.check('10-7 押すと描ける状態',await o.ask('armed'));const from=await o.ask('({...cursor})');await o.touch([[230,150],[250,180]]);const n=await layer();o.check('10-7 合わせた所から描ける',n>50&&!await o.ask('armed'),[n,from])
  await send('touchStart',[c,d]);await o.wait(250);await send('touchMove',[c+4,d+9]);await o.wait(40);await other(320,300);for(let i=1;i<9;i++){await send('touchMove',[c+4-i*3,d+9]);await o.wait(16)}o.check('10-8 2本目のタップで筆が下りる',await o.ask('stroke?.action')==='draw');await send('touchEnd');await o.wait(300);o.check('10-8 続きを描けた',await layer()>n,[n,await layer()])
  const h=await o.ask('history.length');await o.kid('tools',3);await o.tap('#aimGo');o.check('10-9 点は押すだけ',await o.ask('history.length')===h+1&&!await o.ask('armed'))
  await send('touchStart',[150,200]);await o.wait(220);await send('touchStart',[150,200],[240,200]);for(let i=1;i<8;i++){await send('touchMove',[150-i*4,200],[240+i*4,200]);await o.wait(16)}await send('touchEnd');await o.wait(200);o.check('10-9 2本指で広げると拡大',await o.ask('zoom')>1.1&&await o.ask('history.length')===h+1,await o.ask('zoom'))
  await o.tap('#work');await o.p.reload();await o.p.waitForFunction(()=>document.querySelector('#load').hidden&&document.body.dataset.page==='make');await editor(o.p);await o.tab(6);o.check('10-10 選び方を覚える',await o.ask('habit.put&&!habit.draw'))
  await o.kid('viewbar',5);o.check('10-10 手全体では出さない',await o.p.$eval('#aimBar',e=>e.hidden));for(const s of ['#sides','#panelToggle','#zoom','#viewbar'])o.check('10-11 重ならない '+s,await o.apart('#handling',s));await o.kid('viewbar',1);for(const s of ['#viewbar','#zoom','#panelToggle','#handling'])o.check('10-11 ボタンと '+s,await o.apart('#aimBar',s))
 }],[[740,360],async o=>{
  await o.p.addInitScript(()=>{localStorage.removeItem('nail-aimPut')});await o.make('wide');await o.tab(6)
  for(const s of ['#viewbar','#zoom','#panelToggle','#handling','#sides','#history'])if(await o.p.$(s))o.check('10-12 横向き '+s,await o.apart('#aimBar',s))
  o.check('10-12 横向きで置ける',(await o.tap('#aimGo'),await o.ask('work().parts.length'))===1)
 }],[[1280,760],async o=>{
  // A mouse moves the sample by itself, and one press puts it down.
  await o.p.addInitScript(()=>{localStorage.removeItem('nail-aimPut')});await o.make('mouse');await o.tab(6);const [x,y]=await o.nail(.4,.4);await o.p.mouse.move(x,y);await o.wait(200);const g=await o.ask('[rackUI.ghost().u,rackUI.ghost().v]');o.check('10-13 マウスに見本が付く',Math.hypot(g[0]-.4,g[1]-.4)<.03,g);await o.p.mouse.click(x,y);await o.wait(300);o.check('10-13 押すと置く',await o.ask('work().parts.length')===1)
 }]],
 touch:[[phone,async o=>{
  // Gestures of the browser: none may answer. The page says so by refusing the event.
  const fire=(s,type)=>o.p.$eval(s,(e,type)=>!e.dispatchEvent(new (type==='dblclick'?MouseEvent:Event)(type,{bubbles:true,cancelable:true})),type)
  await o.make('touch');for(const [s,name] of [['#viewport canvas','爪'],['#back','ボタン'],['#fingers button','指の名前'],['#panel h2','見出し']])for(const type of ['contextmenu','selectstart','dragstart','dblclick','gesturestart'])o.check('8-1 '+name+' '+type,await fire(s,type))
  o.check('8-1 名前の欄では使える',!await fire('#workNameInput','contextmenu')&&!await fire('#workNameInput','selectstart'));o.check('8-1 写真の長押しは残す',!await fire('#photograph','contextmenu'))
  await o.tab(3);const zoom=()=>o.p.evaluate(()=>visualViewport.scale),long=await o.on(.5,.5);await o.touch([long],'touchEnd');await o.touch([long]);await o.wait(400);o.check('8-2 ダブルタップで拡大しない',await zoom()===1,await zoom())
  const cdp=await o.p.context().newCDPSession(o.p),two=async(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:150-d,y:470,id:1},{x:150+d,y:470,id:2}]:[]});await two('touchStart',20);for(let d=30;d<=120;d+=15)await two('touchMove',d);await two('touchEnd');await o.wait(300);o.check('8-2 道具欄を2本指で広げても拡大しない',await zoom()===1,await zoom())
  const word=await o.p.$eval('label[for=width]',e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[word]});await o.wait(900);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});o.check('8-2 長押しで文字を選ばない',await o.p.evaluate(()=>getSelection().toString())==='')
  const n=await o.ask('history.length');await o.draw([.3,.5],[.7,.5]);o.check('8-3 爪にはこれまでどおり描ける',await o.ask('history.length')===n+1)
  const fields=await o.p.$$eval('input:not([type=range],[type=color]),select',b=>b.filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).map(e=>e.id));o.check('8-3 欄の字は16以上',!fields.length,fields)
  // The step back of the phone asks once.
  const at=()=>o.p.evaluate(()=>location.hash+' '+document.body.dataset.page);const here=await at();await o.p.evaluate(()=>window.history.back());o.check('8-4 1回目は残って知らせる',await o.told('もう一度戻る')&&await at()===here,await at())
  await o.draw([.3,.6],[.7,.6]);await o.p.evaluate(()=>window.history.back());await o.wait(300);o.check('8-4 描き続けたあとも残る',await at()===here);await o.tap('#back',500);o.check('8-4 トップへは1回で戻る',(await at()).endsWith('home'),await at())
  await o.tap('#resume',900);o.check('8-4 続きを開く',(await at()).endsWith('make'),await at())
  await o.tap('#tabs button:nth-child(2)');const kept=await at();await o.p.evaluate(()=>window.history.back());await o.wait(300);const once=await at();await o.p.evaluate(()=>window.history.back());await o.wait(700);o.check('8-4 2回目で離れる',once===kept&&(await at()).endsWith('home'),[once,await at()])
 }],[phone,async o=>{
  // A phone that turns pages by a swipe inside the page.
  await o.p.addInitScript(()=>{const is=CSS.supports.bind(CSS);CSS.supports=(...a)=>a[0]==='-webkit-touch-callout'||is(...a);window.refused=[];addEventListener('touchstart',e=>refused.push(e.defaultPrevented))})
  const last=()=>o.p.evaluate(()=>refused.at(-1));await o.make('edge');await o.tab(2)
  await o.touch([[6,420],[200,420]]);o.check('8-5 左端からのスワイプを取り消す',await last());await o.touch([[385,420],[180,420]]);o.check('8-5 右端からのスワイプを取り消す',await last());await o.touch([[200,430]]);o.check('8-5 中ほどは触らない',!await last())
  const y=()=>o.p.$eval('#panel',e=>e.scrollTop);await o.p.$eval('#panel',e=>e.scrollTop=0);await o.touch([[8,560],[8,440]]);o.check('8-5 端でも縦にめくれる',await y()>60&&await last(),await y())
  const box=await o.p.$eval('#tabs button',e=>{const r=e.getBoundingClientRect();return [r.left+5,r.top+r.height/2]});await o.touch([box]);await o.wait(300);o.check('8-5 端のボタンも押せる',await o.ask('tab')===0&&await last()&&box[0]<24,box)
  await o.touch([[18,86]]);await o.touch([await o.p.$eval('#back',e=>{const r=e.getBoundingClientRect();return [r.left+6,r.top+r.height/2]})]);await o.wait(700);o.check('8-5 端の「トップ」で戻る',await o.p.evaluate(()=>document.body.dataset.page)==='home')
  await o.touch([[6,420],[8,300]]);o.check('8-5 トップでは普通にめくれる',!await last())
 }]],
 finish:[[phone,async o=>{
  o.p.on('dialog',async d=>{
   const ok=d.type()==='confirm'&&/この面のパーツを\d+個すべて外しますか/.test(d.message())
   o.check('7-3 パーツの削除数を確認',ok,d.message())
   if(ok)await d.accept()
   else await d.dismiss()
  })
  // Stickers are separate pieces: choose, move, change, take off.
  const list=()=>o.ask("JSON.stringify((work().seals||[]).map(s=>[s.pattern,+s.x.toFixed(2),+s.y.toFixed(2),s.size,s.color||0]))").then(JSON.parse),steps=()=>o.ask('history.length'),put=async(...line)=>o.touch(await Promise.all(line.map(q=>o.nail(...q))))
  const set=async(id,v)=>{await o.p.$eval('#'+id,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);await o.wait(200)}
  await o.make('finish');await o.tab(5);o.check('7-1 柄が9種と全面3種',await o.p.$$eval('#sealCards button',b=>b.length)===12)
  await o.kid('sealCards',6);await put([.5,.3]);await o.kid('sealCards',4);await put([.5,.72]);o.check('7-1 2枚貼る',(await list()).map(s=>s[0]).join()==='5,3')
  o.check('7-1 外すボタンが見える',await o.seen('#jRemove')&&await o.p.$eval('#partFocus',e=>!e.hidden)&&await o.apart('#partBar','#handling')&&await o.apart('#partBar','#panelToggle'))
  let n=await steps();await put([.5,.3]);o.check('7-1 押すと選べる',(await o.p.textContent('#jTitle')).includes('ハート')&&(await list()).length===2&&await steps()===n)
  await put([.5,.3],[.5,.42]);o.check('7-1 動かせる',Math.abs((await list())[0][2]-.42)<.03&&await steps()===n+1,await list())
  await set('sealSize',.6);await o.kid('sealHue',7);o.check('7-1 大きさと色',(await list())[0][3]===.6&&!!(await list())[0][4],await list())
  await o.tap('#jCopy');o.check('7-1 複製',(await list()).length===3);await o.tap('#jRemove');o.check('7-1 1枚だけ外す',(await list()).length===2&&(await o.note()).includes('はがしました'),await o.note())
  await o.tap('#undo:enabled');o.check('7-1 外したのを戻す',(await list()).length===3);await o.tap('#jNew').catch(()=>0)
  await o.p.$eval('#sealClear',e=>e.click());await o.wait(200);o.check('7-1 全部はがす',!(await list()).length);await o.tap('#undo');o.check('7-1 全部を戻す',(await list()).length===3)
  // Painting over a sticker covers it, and taking it off leaves the paint.
  await o.tab(3);await o.kid('inks',2);const seen=()=>o.ask("(()=>{const d=rig.seals(work().seals,1).getContext('2d').getImageData(0,0,512,896).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>60;return n})()")
  const before=await seen();await o.draw([.2,.72],[.8,.72]);const after=await seen();o.check('7-2 上から描くと隠れる',after<before*.97,[before,after]);const px=await o.ask('work().layer.heightMap.reduce((a,v)=>a+(v>0),0)')
  await o.tab(5);await o.p.$eval('#sealClear',e=>e.click());await o.wait(200);o.check('7-2 はがしても絵が残る',await o.ask('work().layer.heightMap.reduce((a,v)=>a+(v>0),0)')===px&&!(await list()).length);await o.tap('#undo')
  await o.wait(1600);await o.p.reload();await o.p.waitForFunction(()=>document.querySelector('#load').hidden&&document.body.dataset.page==='make');await editor(o.p);await o.wait(500);if(await o.ask('mode')!==3)await o.tab(5);const back=await seen();o.check('7-2 開き直しても、隠れた所はそのまま',(await list()).length===3&&Math.abs(back-after)<after*.01,[after,back])
  // Ornaments.
  await o.tab(6);await o.kid('jTypes',1);await set('jSize',1.4);await set('jLine','0');n=await steps();await o.p.$eval('#jRow',e=>e.click());await o.wait(300)
  const row=await o.ask('work().parts.length');o.check('7-3 まとめて並べる',row>=5&&!await o.ask('partError(work().parts)')&&await steps()===n+1,row)
  for(const line of [1,2,3,4]){await o.p.$eval('#jClear',e=>e.click());await o.wait(150);await set('jLine',String(line));await o.p.$eval('#jRow',e=>e.click());await o.wait(200);const k=await o.ask('work().parts.length');o.check('7-3 並べ方 '+line,k>=(line===1?4:6)&&!await o.ask('partError(work().parts)'),k)}
  // A finger takes hold of a small ornament directly, and a new one rises above the finger while it is dragged.
  await o.p.$eval('#jClear',e=>e.click());await o.wait(200);await o.touch([await o.nail(.5,.6)]);const spot=await o.ask('work().parts[0].v');o.check('7-3 押した所に置く',Math.abs(spot-.6)<.02,spot)
  await o.touch([await o.nail(.5,.6)]);o.check('7-3 押すと選べる',await o.ask('work().parts.length')===1&&await o.seen('#jRemove'));await o.touch([await o.nail(.5,.6),await o.nail(.5,.75)]);o.check('7-3 つまんで動かす',await o.ask('work().parts.length===1&&Math.abs(work().parts[0].v-.75)<.03'),await o.ask('work().parts[0].v'))
  await o.touch([await o.nail(.3,.9),await o.nail(.3,.7)]);o.check('7-3 引きながら置くと指の上',await o.ask('work().parts.length===2&&work().parts[1].v<.6'),await o.ask('work().parts[1]?.v'))
  const many=await o.ask('work().parts.length');await o.draw([.5,.5]);await o.p.$eval('#jClear',e=>e.click());await o.wait(200);o.check('7-3 全部外す',await o.ask('work().parts.length')===0);await o.tap('#undo');o.check('7-3 戻す',await o.ask('work().parts.length')>=many)
 }],[phone,async o=>{
  o.p.on('dialog',async d=>{
   const ok=d.type()==='confirm'&&/仕上げを両手|から.*を外しますか/.test(d.message())
   o.check('7 対象の面と範囲を確認',ok&&/表|裏/.test(d.message()),d.message())
   if(ok)await d.accept()
   else await d.dismiss()
  })
  // The coat over everything, taking things off, sheer colour, a painted natural nail.
  const look=(k=1)=>o.ask(`(()=>{const s=sel.R[${k}];return {coat:s.coat?.kind||0,deep:s.coat?.deep||0,parts:s.parts?.length||0,seals:s.seals?.length||0,layer:!!s.layer,film:!!hands.R.caps[${k}].userData.over,col:s.col}})()`)
  await o.make('coat');await o.tab(5);await o.kid('sealCards',6);await o.draw([.5,.4]);await o.tab(3);await o.draw([.2,.6],[.8,.6]);await o.tab(6);await o.touch([await o.nail(.5,.8)])
  const first=await look();o.check('7-4 絵とシールとパーツ',first.layer&&first.seals===1&&first.parts===1,first)
  await o.tab(7);o.check('7-4 仕上げが見える',await o.seen('#coatKinds button.on')&&await o.ask('mode')===0);const n=await o.ask('history.length')
  await o.kid('fingers',1);for(const k of [2,3,4,5,6,7]){await o.kid('coatKinds',k);const s=await look();o.check('7-4 コート '+k,s.coat===k-1&&s.film===(k>3)&&s.layer&&s.seals===1&&s.parts===1&&await o.ask(`sel.R.every(s=>s.coat?.kind===${k-1})`),s)}
  o.check('7-4 1回ずつ戻せる',await o.ask('history.length')===n+6);await o.kid('coatKinds',2);await o.kid('coatDeep',2);o.check('7-4 ぷっくり',(await look()).deep===1&&(await look()).film)
  const top=await o.ask("(()=>{const m=hands.R.caps[1],a=m.geometry.attributes.position,b=m.userData.over.geometry.attributes.position,i=49*27+24;return Math.hypot(a.getX(i)-b.getX(i),a.getY(i)-b.getY(i),a.getZ(i)-b.getZ(i))*1000})()");o.check('7-4 厚みがある',top>.4&&top<1,top)
  await o.kid('coatKinds',5);await o.p.$eval('#coatBoth',e=>e.click());await o.p.waitForFunction(()=>document.getElementById('loadernote').textContent.includes('10本'));o.check('7-4 両手に塗る',await o.ask("['R','L'].every(h=>sel[h].every(s=>s.coat?.kind===4))"))
  const afterBoth=await o.ask('history.length')
  await o.p.$eval('#coatBoth',e=>e.click());await o.wait(300)
  o.check('7-4 同じ仕上げは履歴を増やさない',await o.ask('history.length')===afterBoth)
  await o.tap('#undo');o.check('7-4 両手を1回で戻す',await o.ask("sel.L.every(s=>!s.coat)&&sel.R.every(s=>s.coat?.kind===4)"));await o.tap('#undo')
  await o.p.waitForFunction(()=>document.getElementById('saved').textContent==='保存済み');await o.p.reload();await o.p.waitForFunction(()=>document.querySelector('#load').hidden&&document.body.dataset.page==='make');await editor(o.p);await o.wait(500);const kept=await look();o.check('7-4 開き直しても残る',kept.coat===1&&kept.deep===1&&kept.seals===1&&kept.parts===1&&kept.film,kept)
  await o.tab(7);await o.kid('fingers',3);await o.p.$eval('#offWhere',e=>e.scrollIntoView());o.check('7-5 何個あるか',(await o.p.textContent('#offSeals')).includes('1枚')&&(await o.p.textContent('#offParts')).includes('1個'));
  for(const [b,key] of [['offParts','parts'],['offSeals','seals'],['offArt','layer']]){await o.p.$eval('#'+b,e=>e.click());await o.wait(200);const s=await look();o.check('7-5 '+b,!s[key]&&s.coat===1&&await o.p.$eval('#'+b,e=>e.disabled),s)}
  for(let i=0;i<3;i++)await o.tap('#undo');await o.p.$eval('#offAll',e=>e.click());await o.wait(200);const bare=await look();o.check('7-5 全部落とす',!bare.coat&&!bare.parts&&!bare.seals&&!bare.layer&&bare.col===first.col,bare);await o.tap('#undo');o.check('7-5 全部を戻す',(await look()).parts===1&&(await look()).coat===1)
  await o.p.$eval('#recordBox',e=>e.open=true);const words=await o.p.textContent('#recordList');o.check('7-6 使ったものの一覧',['手描き','シール（ハート）','パーツ（パール）','コートはツヤ・ぷっくり'].every(t=>words.includes(t))&&await o.p.$$eval('#recordList dd',d=>d.length)===10,words.slice(0,160))
  await o.kid('sides',2);await o.kid('coatKinds',6);o.check('7-7 裏にもコート',await o.ask('sel.R[1].back.coat.kind===5&&sel.R[1].coat.kind===1&&!!hands.R.caps[1].userData.lining.userData.over'));await o.p.$eval('#offAll',e=>e.click());await o.wait(200);o.check('7-7 裏だけ落とす',await o.ask('!sel.R[1].back?.coat&&sel.R[1].coat.kind===1'));await o.kid('sides',1)
  // Sheer colour lets the finger show through.
  await o.tab(2);const alpha=()=>o.ask("(()=>{const m=hands.R.caps[1];return [m.material.transparent,m.material.map.image.getContext('2d').getImageData(256,80,1,1).data[3]]})()");o.check('7-8 しっかり',(await alpha()).join()==='false,255',await alpha())
  await o.kid('sheer',2);const s1=await alpha();await o.kid('sheer',3);const s2=await alpha();o.check('7-8 シアーとクリア',s1[0]&&s2[0]&&s1[1]<150&&s2[1]<60&&s2[1]>5,[s1,s2]);await o.kid('sheer',1)
  const pictures=new Set();for(let k=1;k<=8;k++){await o.kid('finishes',k);pictures.add(await o.ask("(()=>{const d=hands.R.caps[1].material.map.image.getContext('2d').getImageData(0,0,512,896).data;let h=7;for(let i=0;i<d.length;i+=997)h=(h*31+d[i])%1e9;return h})()"))}o.check('7-8 模様8種',pictures.size===8,pictures.size)
  await o.kid('finishes',2);await o.p.$eval('#second',e=>{e.value='#2244cc';e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});o.check('7-8 模様の色',await o.ask("(()=>{const d=hands.R.caps[1].material.map.image.getContext('2d').getImageData(20,30,1,1).data;return d[2]>d[0]+80})()"))
  await o.tab(1);const high=()=>o.ask("(()=>{const m=hands.R.caps[1].geometry;m.computeBoundingBox();return +((m.boundingBox.max.z-m.boundingBox.min.z)*1000).toFixed(3)})()"),h0=await high();await o.p.$eval('#rise',e=>{e.value=60;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});o.check('7-9 厚みの高さ',await high()>h0+.2,[h0,await high()]);const tip=()=>o.ask("Array.from(hands.R.caps[1].geometry.attributes.position.array).reduce((a,v)=>a+Math.abs(v),0)"),h1=await tip();await o.p.$eval('#curve',e=>{e.value=70;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});o.check('7-9 先端のカーブ',Math.abs(await tip()-h1)>1e-4,[h1,await tip()])
  await o.kid('wear',1);await o.tab(2);o.check('7-10 自爪は色なしから',await o.ask('!hands.R.caps[1]'));await o.kid('colors',5);o.check('7-10 自爪に色',await o.ask('sel.R.some(s=>!s.cap&&s.natural?.sheer===0)&&!!hands.R.caps[id]'));await o.kid('sheer',4);o.check('7-10 色なしに戻す',await o.ask('!hands.R.caps[id]'));await o.tab(7);await o.kid('coatKinds',2);o.check('7-10 自爪にツヤだけ',await o.ask('!!hands.R.caps[id]&&current().natural.coat.kind===1&&current().natural.sheer===3'))
 }]],
 layout:[phone,small,side,[768,950]].map(size=>[size,async o=>{
  await o.make('layout');const names=['形','色','描く','アート','シール','パーツ','仕上げ']
  for(let k=1;k<=7;k++){
   await o.tab(k);const all=await o.p.$$eval('#stage button,#tabs button,#fingers button,#openCopy,#panel button,header button',b=>b.filter(e=>e.getClientRects().length&&!e.closest('details')).map(e=>{const r=e.getBoundingClientRect();return [e.id||e.textContent.slice(0,8),Math.round(r.width),Math.round(r.height)]}))
   const low=all.filter(([,w,h])=>h<38||w<30);o.check('4-11 '+names[k-1]+' の大きさ',!low.length,low.length?low.slice(0,8):all.length+'個')
   const text=await o.p.$$eval('body *',b=>b.filter(e=>e.getClientRects().length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<11.9&&parseFloat(getComputedStyle(e).fontSize)>0).map(e=>(e.id||e.className||e.tagName)+' '+getComputedStyle(e).fontSize));o.check('4-11 '+names[k-1]+' の字',!text.length,text.slice(0,5))
  }
  const row=async(k,list)=>{await o.tab(k);for(const s of list)o.check('3-1 '+names[k-1],await o.seen(s),s)}
  if(size!==small){await row(1,['#wear','#shapes button.on']);await row(2,['#colors button.on','#finishes','#surface']);await row(3,['#inks button.on','#tools button.on','#width']);await row(4,['#allArts','#artShelf button']);await row(6,['#jTypes .on','#jPalette .on','#jSize'])}
  await o.tab(1);const shapes=await o.p.$$eval('#shapes button',b=>b.filter(e=>e.getClientRects().length).length);o.check('3-9 20種',shapes===20,shapes)
  for(const [k,s] of [[2,'#colors button.on'],[3,'#inks button.on'],[6,'#jTypes .on'],[7,'#coatKinds .on']]){await o.tab(k);await o.tap('#panelToggle',400);if(k===3)await o.tap('#colourSelect');o.check('4-2 閉じた列',await o.seen(s)&&await o.apart('#handling','#lr')&&await o.apart('#zoom','#viewToggle'),s);await o.tap('#panelToggle',400)}
 }]),
 course:[[phone,async o=>{
  await o.go('learn/practice',"document.getElementById('load').hidden&&!!document.getElementById('chooseService').getClientRects().length");await o.ask("sel.R.forEach(s=>s.cap=false),sync(),1");await o.tap('#chooseService');const list=await o.p.textContent('#svcBody');o.check('3-7 一覧で示す',list.includes('材料の付いた指で始められます'))
  await o.tap('#svcClose');await o.ask("sel.R.forEach(s=>s.cap=true),sync(),1");await o.tap('#chooseService')
  for(const name of ['フィルイン','オフのみ']){await o.p.locator('#svcBody .choices button',{hasText:name}).tap();await o.wait(150);const t=await o.p.$eval('#svcBody small.issue',e=>e.hidden?'':e.textContent);o.check('3-7 '+name,t.includes('選ぶと始められます'),t);await o.tap('#svcBody>button')}
  await o.p.locator('#svcBody .choices button',{hasText:'ジェルフレンチ'}).tap();await o.wait(150);await o.tap('.svgo',500);let all=true,n=0
  for(;n<40&&await o.ask('!!guideUI.session()');n++){all&&=await o.seen('#nextJob');await o.ask("(()=>{const s=guideUI.session();s.index=Math.min(s.index+1,s.steps.length-1);window.last=s.index===s.steps.length-1;show()})()").catch(()=>0);await o.wait(120);if(await o.ask('window.last'))break}
  o.check('3-6 次の工程が見える',all&&await o.seen('#nextJob'),n+1+'工程')
 }]]
}
const only=process.argv[2],jobs=Object.entries(parts).filter(([k])=>!only||only.split(',').includes(k)).flatMap(([,v])=>v)
await Promise.all(Array.from({length:Number(process.env.PHONE_WORKERS)||4},async()=>{while(jobs.length)await session(...jobs.shift())}))
await browser.close();server.close()
console.log('合格 '+passed+'　不合格 '+failed);process.exitCode=failed?1:0
