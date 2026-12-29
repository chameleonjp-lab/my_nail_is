import * as T from 'three'
import * as NailLight from './recipes.mjs'
import {names,forms} from '../forms.mjs'
import {bothHands} from '../collections.js'
import {renderStudio} from '../gel.js'
import {matchPreset} from '../band.mjs'
import {editedNail} from '../edits.mjs'
import {compose,styles,renderPlate,BOARD,SINGLE_CURL} from '../showcase.js'

export function attachStudioViews(host){
// The three views share the same editor, renderer, history, and saved works.
const doc=document,body=doc.body,main=doc.querySelector('main'),nativeHead=doc.querySelector('body > header')
const el=(tag,cls,txt)=>{let a=doc.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a}
const box=(c,...kids)=>{let e=el('div',c);e.append(...kids.filter(Boolean));return e}
const icons={home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',menu:'M3 5h18M3 12h18M3 19h18',more:'M4 12h.01M12 12h.01M20 12h.01',camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',undo:'M8 4L3 9l5 5M3 9h11a5 5 0 0 1 0 10h-4',redo:'M16 4l5 5-5 5m5-5H10a5 5 0 1 0 0 10h4',down:'m6 9 6 6 6-6',plus:'M4 12h16m-8-8v16',minus:'M4 12h16',close:'M5 5l14 14M5 19 19 5',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',pen:'M9 13Q18 1.7 21.3 2.5 22 5.8 12 16.2ZM9 13q-4.2-.5-4.8 3.7-.2 2.3-2.2 3.7 9 1.5 10-4.2M13 8.4l2.8 2.8',tip:'M5 15C5 8 8.3 2 12 2s7 6 7 13q0 7-7 7t-7-7ZM5 15q7-6 14 0',drop:'M12 2C9.5 6 5 10 5 14a7 7 0 1 0 14 0c0-4-4.5-8-7-12ZM8 14q1 3 3 3',hand:'M7 13V5a1.5 1.5 0 1 1 3 0v5-7a1.5 1.5 0 1 1 3 0v7-5a1.5 1.5 0 1 1 3 0v6-4a1.5 1.5 0 1 1 3 0v8q0 7-7 7-4 0-6-4l-4-7q0-3 3-1z',copy:'M8 8h13v13H8zM4 16V4h12',check:'M4 12l5 5L20 6',layer:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',sliders:'M3 6h4m4 0h10M3 18h10m4 0h4M9 3a3 3 0 1 0 .01 0M15 15a3 3 0 1 0 .01 0',eraser:'M2 14 14 2l8 8-11 11H9zM7 9l10 9M11 21h10',rotate:'M6 6Q21 3 22 12q0 7-14 6H3m4-4-4 4 4 4M4 7q-2 2-2 5',gem:'M2 9l5-5h10l5 5-10 12zM2 9h20M12 4 8 9l4 12 4-12z',shine:'M10 3Q11 11 19 13 12 14 10 22 9 14 2 13 9 12 10 3ZM19 2v6M16 5h6',book:'M3 4q4-1 9 2 5-3 9-2v15q-4-1-9 1-5-2-9-1zM12 6v14',compare:'M8 4H3v16h5M16 4h5v16h-5M12 2v20',zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6M10 7v6'}
function icon(id){const i=el('span','ns-ico');i.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(id==='more'?4:1.8)+'" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';return i}
const button=(label,click,cls='',id='',only=false)=>{const b=el('button','ns-b '+cls);b.type='button';if(id)b.append(icon(id));b.setAttribute('aria-label',label);if(!only)b.append(el('span','',label));b.onclick=click;return b}
const tiny=(label,id,fn)=>button(label,fn,'ns-tiny',id,true)
const press=(b,v)=>b.setAttribute('aria-pressed',String(!!v))
const click=id=>host.$(id)?.click()
const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
const home=host.$('home'),learn=host.$('goLearn')
const brand=nativeHead.querySelector('.logo')
brand.innerHTML='<svg viewBox="0 0 40 40" width="32" height="32" fill="currentColor" aria-hidden="true">'+Array.from({length:6},(_,i)=>'<ellipse cx="20" cy="10.6" rx="5.4" ry="10.1" transform="rotate('+(18+i*60)+' 20 20)"/>').join('')+'<circle cx="20" cy="20" r="2.8" fill="white"/></svg><span>Nail Studio</span>'
const study=button('使い方・練習',()=>learn.click(),'ns-link','book')
nativeHead.append(study)
function examples(){host.pageUI.learnAt('learnSamples')}
const banner=box('ns-banner')
const newWork=button('新しく作る',()=>click('startNew'),'ns-fill','plus')
const fromSample=button('見本から作る',openCollection,'ns-outline','grid')
const actions=box('ns-acts',newWork,fromSample)
home.prepend(banner,host.$('resume'),actions)
const headWork=home.querySelector('.pageHead')
headWork.append(button('読み込む',()=>click('archiveRead'),'ns-link'))
const dirs=box('ns-quick',button('使い方の動画',()=>host.pageUI.learnAt('learnFilms'),'ns-link'),button('施術の練習',()=>click('goPractice'),'ns-link'),button('ネイル図鑑',()=>click('openbook'),'ns-link'))
actions.after(dirs)
const toast=el('div','ns-toast');toast.setAttribute('role','status');toast.hidden=true;body.append(toast)
let notice
function note(msg){toast.hidden=false;toast.textContent=msg;clearTimeout(notice);notice=setTimeout(()=>toast.hidden=true,3300)}
const modal=el('dialog','ns-modal');modal.setAttribute('aria-labelledby','ns-heading');body.append(modal)
function close(){if(modal.open)modal.close();modal.replaceChildren()}
function sheet(label,items,extra=''){close();let h=el('h2','',label);h.id='ns-heading';modal.className='ns-modal '+extra;modal.append(box('ns-line',h,tiny('閉じる','close',close)),...items);modal.showModal()}
modal.addEventListener('cancel',()=>modal.replaceChildren())
let batch=null,mode='',visit=0,busy=false,job=0,multi=false,chosen=new Set(),lastGroup=[],fingers=new Map(),hand='R',pose=0,tryIndex=-1,trialFrame=null,baseFrame=null
let activeSpec=null
const row=box('ns-top'),nav=box('ns-nav'),zone=box('ns-zone'),foot=box('ns-foot')
const root=box('ns-root',row,nav,zone,foot);root.hidden=true;nativeHead.after(root)
root.addEventListener('click',ev=>{
 if(batch&&!busy&&ev.target.closest('.ns-top,.ns-nav')){
  if(!batch()){ev.preventDefault();ev.stopImmediatePropagation();return}
  batch=null;multi=false
  const control=ev.target.closest('button')
  ev.preventDefault();ev.stopImmediatePropagation()
  showBoard().then(()=>{if(current()&&mode==='A')control?.click()})
  return
 }
 if(busy){ev.preventDefault();ev.stopImmediatePropagation()}},true)
const undo=tiny('元に戻す','undo',()=>historyAction('undo')),redo=tiny('やり直す','redo',()=>historyAction('redo'))
const title=button('作品の名前を変える',()=>{if(allowTrial(()=>click('workTitle')))click('workTitle')},'ns-title');title.replaceChildren(el('b'),el('small'))
const exit=tiny('作品を閉じる','home',()=>{if(allowTrial(()=>click('back')))click('back')})
const shoot=tiny('撮影と保存','camera',()=>{if(allowTrial(()=>click('openShoot')))click('openShoot')})
row.append(exit,title,undo,redo,shoot,tiny('その他の操作','more',menu))
const tabs=['A','B','C'].map((m,i)=>button(['10本','1本','手元'][i],()=>switchMode(m),'',['grid','tip','hand'][i]))
nav.append(...tabs)
const reopen=button('10本',()=>switchMode('A'),'ns-reopen','grid')
const singleReturn=button('1本',()=>switchMode('B'),'ns-reopen','tip')
nativeHead.prepend(reopen,singleReturn)
function updateTitle(){
 title.firstChild.textContent=host.$('workName').textContent||'新しい作品'
 title.lastChild.textContent=host.$('saved').textContent
 title.setAttribute('aria-label',title.firstChild.textContent+' '+title.lastChild.textContent+' 作品の管理')
 title.dataset.status=host.$('saved').dataset.status||''
 undo.disabled=host.$('undo').disabled||busy||tryIndex>=0
 redo.disabled=host.$('redo').disabled||busy||tryIndex>=0
 for(const b of [undo,redo]){
  b.title=tryIndex>=0?'試着を反映するか元の色に戻すと履歴を使えます':''
  if(tryIndex>=0)b.setAttribute('aria-describedby','ns-trial-help')
  else b.removeAttribute('aria-describedby')
 }
 undo.setAttribute('aria-label',host.$('undo').getAttribute('aria-label')||'元に戻す')
}
for(let id of ['workTitle','undo','redo'])new MutationObserver(updateTitle).observe(host.$(id),{attributes:true,childList:true,subtree:true,characterData:true})
const current=()=>host.room==='make'&&visit===host.visit&&body.dataset.page==='make'
const allKeys=['R','L'].flatMap(s=>names.map((_,i)=>s+i))
const selected=()=>host.side+host.id
function allowTrial(after){
 if(tryIndex===-1)return true
 const target=hand==='R'?'右手':'左手'
 sheet('試着中の色をどうしますか？',[
  el('p','ns-help',target+'の5本で「'+schemes[tryIndex][0]+'」を試しています。'),
  button(target+'の5本に反映',async()=>{close();if(await commitTrial())after?.()},'ns-fill'),
  button('元の色に戻す',()=>{close();cancelTrial();after?.()},'ns-outline'),
  button('試着を続ける',close,'ns-link')])
 return false
}
function leaveOK(){return allowTrial()}
function menu(){
 if(!allowTrial(menu))return
 const item=(label,id,action)=>button(label,()=>{close();action()},'',id)
 sheet('作品と道具',[box('ns-menu',item('全機能を開く','sliders',toolMenu),item('作品の管理','layer',()=>click('manageWork')),item('撮影と保存','camera',()=>shoot.click()),item('使い方','book',()=>click('helpOpen')),item('ネイル図鑑','book',()=>click('openbook')),item('ほかの指に写す','copy',()=>copyStart()),item('従来の編集画面','pen',()=>detail()),item('両手10本を初期化','undo',()=>{if(leaveOK()){detail();click('reset')}}))])
}
function setMode(m){
 job++;mode=m;root.classList.remove('ns-quickMode','ns-wide');body.dataset.ns=m;root.hidden=!m||m==='D'
 nativeHead.inert=!!m&&m!=='D';main.inert=m==='A'||m==='C'
 tabs.forEach((t,i)=>press(t,'ABC'[i]===m))
 zone.replaceChildren();foot.replaceChildren();host.closeMenus();updateTitle()
 if(m==='D'||m==='B')requestAnimationFrame(()=>{if(current()){host.size();host.render=true;host.wake()}})
}
function clean(){
 batch=null;close();job++;delete body.dataset.nsSide;delete body.dataset.nsPose;for(const c of fingers.values())c.width=0;fingers.clear();resetSchemes();lastGroup=[];chosen.clear();multi=false;tryIndex=-1;busy=false
 releasePhoto();mode='';delete body.dataset.ns;root.hidden=true;main.inert=nativeHead.inert=false;toast.hidden=true
}
new MutationObserver(()=>{if(body.dataset.page!=='make')clean()}).observe(body,{attributes:true,attributeFilter:['data-page']})
function beginVisit(){clean();visit=host.visit;hand=host.side;pose=0;chosen=new Set(host.editKeys())}
window.addEventListener('nail:open',()=>{beginVisit();switchMode('A')})
async function historyAction(which){
 if(!current()||busy||!allowTrial())return
 const old=host.visit
 pending(true)
 try{
  click(which);await frame()
  if(!current()||old!==host.visit)return
  if(mode==='A'||(mode==='B'&&(host.tab!==2||host.mode!==3)))await showBoard()
  else if(mode==='C')await showHand()
  else if(mode==='B'){syncBrush()}
 }finally{if(current()&&old===host.visit)pending(false)}
}
function detail(tab){
 if(!allowTrial())return
 if(tab!==undefined&&tab!==host.tab&&host.seals.started())return host.seals.protect(()=>detail(tab))
 close();setMode('D');host.foldPanel(false);if(host.tab===4&&!host.seals.active()&&(tab===undefined||tab===4))host.openTab(4);if(tab!==undefined&&tab!==host.tab)host.openTab(tab)

}
function switchMode(m){
 if(!current()||busy||host.stroke||host.guideUI.session()||host.guide.active()||mode===m||!allowTrial(()=>switchMode(m)))return
 if(host.seals.started())return host.seals.protect(()=>{host.seals.close();switchMode(m)})
 if(m==='A'){multi=false;showBoard()}
 if(m==='B')goSingle(mode==='C'?hand+host.id:selected())
 if(m==='C'){hand=host.side;showHand()}
}


function renderKit(){return {renderer:host.renderer,scene:host.scene}}
function packHands(hands,drafts){
 const owned=[]
 const caps=h=>h.nails.map((_,i)=>{
  const draft=drafts?.get(h.s+i)
  if(draft){const x=host.cap(h.spec[i],draft.cap?draft:draft.natural||{j:2,E:.6,cap:true,naturalBase:true,sheer:3,col:0,art:0});owned.push(x);return x}
  const design=host.sel[h.s][i]
  if(h===host.getHand()&&i===host.id&&host.mode===3&&host.shell&&!host.artMode)return host.shell
  if(design.tipSize||h===host.getHand()&&i===host.id&&host.editedCap){
   const x=host.cap(h.spec[i],host.work(design));owned.push(x);return x
  }
  return h.caps[i]
 })
 try{return {caps:hands.map(caps),free:()=>owned.forEach(host.dispose)}}catch(e){owned.forEach(host.dispose);throw e}
}
function project(box3,cam,frame){
 const lo=box3.min.clone().project(cam),hi=box3.max.clone().project(cam)
 return {x:(lo.x+1)*frame.width/2,y:(1-hi.y)*frame.height/2,w:(hi.x-lo.x)*frame.width/2,h:(hi.y-lo.y)*frame.height/2}
}
async function thumbnails(id,drafts){
 const hands=await Promise.all(['R','L'].map(host.load))
 if(!current()||job!==id)return
 const pack=packHands(hands,drafts)
 let image
 try{
 const groups=hands.map((h,r)=>compose(h,pack.caps[r],BOARD,0,0))
 const shot=renderPlate(renderKit(),groups,BOARD,1,false);image=shot.frame
 const result=new Map()
 groups.forEach((g,r)=>g.tips.forEach((tip,i)=>{
  const b=project(new T.Box3().setFromObject(tip,true),shot.camera,image)
  const x=Math.max(0,Math.floor(b.x)-1),y=Math.max(0,Math.floor(b.y)-1)
  const c=el('canvas')
  c.width=Math.ceil(b.x+b.w)+1-x;c.height=Math.ceil(b.y+b.h)+1-y
  c.getContext('2d').drawImage(image,-x,-y)
  result.set(hands[r].s+i,c)
 }))
 for(const old of fingers.values())old.width=0
 fingers=result
 }finally{if(image)image.width=0;pack.free();host.render=true;host.wake()}
}
function pending(m){
 busy=m;root.setAttribute('aria-busy',String(m));updateTitle()
 for(const b of tabs)b.disabled=m
}
async function showBoard(){
 releasePhoto();setMode('A')
 const id=job;pending(true)
 zone.append(el('p','ns-message','10本のデザインを準備中…'))
 try{
  await frame();await thumbnails(id)
  if(current()&&job===id)drawBoard()
 }catch(e){
  console.warn(e)
  if(current()&&job===id)zone.replaceChildren(box('ns-empty',el('p','','爪の見本を読み込めませんでした。'),button('再読み込み',showBoard,'ns-fill'),button('編集を開く',()=>detail(),'ns-outline')))
 }finally{if(id===job)pending(false)}
}
function keyButton(key,kind,cb){
 const src=fingers.get(key),c=el('canvas'),b=button(host.titleOf(key),cb,'ns-tip '+kind)
 if(src){c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0)}
 else c.hidden=true
 b.dataset.finger=key;b.replaceChildren(box('ns-holder',c),el('span','ns-name',names[Number(key[1])]))
 return b
}
function drawBoard(){
 const title=el('h1','','10本のデザイン'),toggle=button(multi?'やめる':'複数選択',()=>{
   if(!multi)chosen=new Set()
   multi=!multi;drawBoard()
 },'ns-outline',multi?'close':'check')
 const top=box('ns-line',title,toggle)
 const selectAll=button('すべて選ぶ',()=>{chosen=chosen.size===10?new Set():new Set(allKeys);refresh()},'ns-link')
 const pickGroup=(s)=>{let keys=allKeys.filter(t=>t[0]===s);if(!multi){multi=true;chosen=new Set(keys);drawBoard();return}let clear=keys.every(t=>chosen.has(t));keys.forEach(t=>clear?chosen.delete(t):chosen.add(t));refresh()}
 function section(s){
  const keys=allKeys.filter(t=>t[0]===s);if(s==='L')keys.reverse()
  const btn=button(s==='R'?'右手':'左手',()=>pickGroup(s),'ns-side')
  const header=box('ns-line',btn,box('ns-hair'),multi?(s==='R'?selectAll:button('薬指以外の8本',()=>{chosen=new Set(allKeys.filter(t=>t[1]!=='3'));refresh()},'ns-link')):null)
  const grid=box('ns-five',...keys.map(key=>{
   let b=keyButton(key,'',()=>{
    if(!multi)return goSingle(key)
    chosen.has(key)?chosen.delete(key):chosen.add(key);refresh()
   });if(multi)b.append(box('ns-tick',icon('check')));return b
  }))
  return box('ns-section',header,grid)
 }
 const R=section('R'),L=section('L')
 const groupControls=box('ns-controls',...[[0,'tip','形'],[1,'drop','色・柄'],[6,'shine','仕上げ']].map(([n,i,label])=>button(label,()=>applyGroup(n),'ns-stack',i)),button('1本ずつ',oneFromGroup,'ns-stack','pen'))
 function refresh(){
  if(!multi)return
  title.textContent=chosen.size?chosen.size+'本を選択中':'変える爪を選ぶ'
  const label=chosen.size===10?'全解除':'すべて選ぶ'
  selectAll.firstChild.textContent=label;selectAll.setAttribute('aria-label',label)
  for(const b of zone.querySelectorAll('[data-finger]'))press(b,chosen.has(b.dataset.finger))
  for(const b of groupControls.children)b.disabled=!chosen.size
 }
 zone.replaceChildren(top,R,L)
 if(multi)foot.replaceChildren(groupControls)
 else{
  const extras=lastGroup.length>1?[button('前の'+lastGroup.length+'本を選び直す',()=>{chosen=new Set(lastGroup);multi=true;drawBoard()},'ns-link','check')]:[]
  foot.replaceChildren(...extras,box('ns-acts',button('ほかの指に写す',copyStart,'ns-outline','copy'),button('模様を選ぶ',()=>chooseOne('模様を変える爪を選ぶ',allKeys,key=>editMotif(key)),'ns-fill','shine')))
 }
 refresh()
}
async function chooseOne(label,keys,action){
 // Thumbnails on the board can predate the last brush stroke or colour trial.
 if(mode!=='A'){
  const id=job
  pending(true)
  try{await thumbnails(id)}
  catch{for(const c of fingers.values())c.width=0;fingers.clear()}
  finally{if(id===job)pending(false)}
  if(!current()||job!==id)return
 }
 sheet(label,['R','L'].flatMap(s=>{
 const arr=keys.filter(t=>t[0]===s);if(!arr.length)return [];if(s==='L')arr.reverse()
 return [el('h3','',s==='R'?'右手':'左手'),box('ns-five',...arr.map(key=>{const b=keyButton(key,'',()=>{close();action(key)});b.setAttribute('aria-label',host.titleOf(key));return b}))]
 }))
}
function oneFromGroup(){
 lastGroup=Array.from(chosen)
 chooseOne('編集する爪を選ぶ',lastGroup,goSingle)
}
async function target(keys,tab){
 const start=host.visit
 if(host.seals.started()){host.seals.protect(()=>target(keys,tab));return false}
 if(!current()||busy||host.stroke||!keys.length||!leaveOK())return false
 if(keys.length>1&&keys.some(key=>host.nailOf(key).tipSize)){note('単体チップは1本ずつ選んでください');return false}
 pending(true)
 try{
  await Promise.all([...new Set(keys.map(t=>t[0]))].map(host.load))
  if(!current()||start!==host.visit)return false
  let key=keys.includes(selected())?selected():keys.find(q=>q[0]===host.side)||keys[0]
  const setup=()=>{host.id=+key[1];host.tab=tab;host.under=host.under&&keys.length===1&&tab!==0&&!!host.nailOf(key).cap;host.mode=host.broad(tab)?(host.nailOf(key).tipSize?1:0):3;host.previousScope=null;host.all=false;host.fullHand=false;host.nailGroup=keys.length>1?keys.slice():null;host.merging='';host.want=host.bend=0;Object.values(host.hands).forEach(x=>x.mixer.setTime(0))}
  if(host.side!==key[0]){if(!await host.changeSide(key[0],setup))return false}else{setup();host.show()}
  return true
 }catch(e){console.warn(e);note('手を読み込めません。もう一度選んでください。');return false}
 finally{if(host.visit===start)pending(false)}
}
async function applyGroup(tab){
 const keys=Array.from(chosen)
 if(await target(keys,tab)){
   lastGroup=keys
   if((tab===0&&keys.some(key=>!host.nailOf(key).cap))||host.writable().length!==keys.length){detail(tab);return}
   quickPanel(keys,tab)
 }
}
function quickPanel(keys,tab){
 const heading=({0:'形・長さ',1:'色・柄',6:'仕上げ'})[tab]
 const id=job
 root.classList.add('ns-quickMode')
 const patch={},drafts=new Map(),source=new Map(keys.map(k=>[k,host.nailOf(k)]))
 const valid=()=>current()&&id===job&&keys.every(k=>source.get(k)===host.nailOf(k))&&host.editKeys().length===keys.length&&keys.every(k=>host.editKeys().includes(k))
 function finish(save){
  if(!valid()){batch=null;showBoard();note('編集する爪を選び直してください');return false}
  if(save&&Object.keys(patch).length){
   if(!host.update(patch))return false
  }
  batch=null;multi=false;return true
 }
 batch=()=>!Object.keys(patch).length||confirm('一括編集のプレビューを破棄して移動しますか？')
 const back=button('キャンセル',()=>{if(finish(false))showBoard()},'ns-link')
 const more=button('詳細設定',()=>{
  if(Object.keys(patch).length&&!confirm('この変更を反映して詳細設定に進みますか？'))return
  if(finish(true))detail(tab)
 },'ns-link','sliders')
 const right=keys.filter(k=>k[0]==='R').length
 const top=box('ns-line',el('h1','',keys.length+'本の'+heading),back)
 const apply=button(keys.length+'本に反映',()=>{if(finish(true))showBoard()},'ns-fill')
 apply.disabled=true
 const groups=tab===0?[['shapes','形'],['lengthChoices','長さ']]:tab===1?[['colors','色'],['finishes','模様']]:[['coatKinds','コート']]
 const render=()=>{
  const rows=['R','L'].map(s=>{
   const list=allKeys.filter(key=>key[0]===s);if(s==='L')list.reverse()
   return box('ns-section',box('ns-line',el('b','',s==='R'?'右手':'左手'),box('ns-hair')),box('ns-five',...list.map(key=>{
     const tile=box('ns-tip',box('ns-holder',fingers.get(key)),el('span','ns-name',names[+key[1]]))
     if(keys.includes(key))tile.classList.add('is-in')
     return tile
   })))
  })
  zone.replaceChildren(top,...rows)
 }
 async function change(name,i){
  if(busy||!valid())return
  const values={shapes:{j:i},lengthChoices:{E:[7,15,25,40][i]},colors:{col:i},finishes:{art:i},coatKinds:{coat:host.coatFor(i)}}
  Object.assign(patch,values[name])
  for(const [key,nail] of source)drafts.set(key,editedNail(nail,patch,host.under,matchPreset))
  pending(true)
  try{
   await thumbnails(id,drafts)
   if(!valid())return
   render();update()
   apply.disabled=keys.every(key=>source.get(key)===drafts.get(key))
  }catch(e){console.warn(e);batch=null;showBoard();note('プレビューを作れませんでした。元の作品に戻りました')}
  finally{if(current()&&job===id)pending(false)}
 }
 const marks=[]
 const lines=groups.map(([name,label])=>{
  const choices=host.buttons(name).map((orig,i)=>{
   if(name==='colors'&&orig.hidden)return null
   const title=name==='shapes'?forms[i]:name==='colors'?orig.getAttribute('aria-label'):orig.textContent
   const b=button(title,()=>change(name,i),'ns-chip '+(name==='colors'?'ns-col':''))
   if(name==='colors'){b.replaceChildren();b.style.setProperty('--value',orig.style.background)}
   if(name==='shapes'){const s=orig.querySelector('svg')?.cloneNode(true);if(s){s.querySelector('defs')?.remove();b.prepend(s)}}
   marks.push([b,name,i])
   return b
  })
  return box('ns-strip',el('b','',label),box('ns-scroll',...choices))
 })
 function update(){
  const value=(n,name)=>name==='shapes'?n.j:name==='lengthChoices'?[7,15,25,40].indexOf(n.E):name==='colors'?host.shown(n,'col'):name==='finishes'?host.shown(n,'art'):host.shown(n,'coat')?.kind||0
  for(const [b,name,i] of marks){
   const on=keys.every(key=>value(drafts.get(key)||host.nailOf(key),name)===i)
   press(b,on)
   if(on&&b.isConnected){
    const line=b.parentElement,r=b.getBoundingClientRect(),frame=line.getBoundingClientRect()
    if(r.right>frame.right-2||r.left<frame.left+2)line.scrollLeft+=r.x+r.width/2-frame.x-frame.width/2
   }
  }
 }
 const last=box('ns-line',el('span','ns-help','右'+right+'・左'+(keys.length-right)),more,apply)
 foot.replaceChildren(...lines,last);render();update()
}
function copyStart(){
 if(!allowTrial())return
 chooseOne('写し元の爪を選ぶ',allKeys,async key=>{if(await target([key],1)){detail();click('openCopy')}})
}
async function goSingle(key){
 if(!current()||busy||!allowTrial(()=>goSingle(key)))return
 const same=host.mode===3&&host.tab===2&&key===selected()&&!host.machine.active()
 if(!same){
  if(host.mode===3&&key===selected()&&host.tab!==2&&!host.machine.active())host.openTab(2)
  else if(!await target([key],2))return
  if(host.tab!==2||host.mode!==3)return
 }
 releasePhoto();setMode('B')
 if(host.tool===6)host.buttons('tools')[0].click()
 setupBrush()
}
let previousBrush=0
function stopTurn(){if(host.turn){host.turn=false;host.anchor=host.alignPlaced=host.armed=host.picking=false;host.aim(0,false);host.refreshTools()}}
function returnBrush(){stopTurn();host.buttons('tools')[previousBrush].click();syncBrush()}
let inkBtn,brushBtn,eraserBtn,widthBtn,turnBtn,btarget,tools,actionsBar,observeBar
function editSide(back){
 close();host.setUnder(back);syncBrush()
}
function widthSheet(){
 const width=host.$('width'),flow=host.$('flow')
 const slider=width.cloneNode(),amount=flow.cloneNode(),value=el('input'),percent=el('output'),sample=el('div','ns-width-sample')
 slider.removeAttribute('id');amount.removeAttribute('id')
 slider.value=width.value;amount.value=flow.value
 slider.setAttribute('aria-label','筆の太さ');amount.setAttribute('aria-label','塗る量')
 value.type='number';value.min=slider.min;value.max=slider.max;value.step=slider.step;value.setAttribute('aria-label','太さ（mm）')
 function show(){
  value.value=Number(slider.value).toFixed(2)
  percent.textContent=amount.value+'%'
  sample.style.cssText='background:'+host.ink+';height:'+Math.max(1,slider.value*4)+'px;opacity:'+amount.value/100
 }
 slider.oninput=amount.oninput=show
 value.onchange=()=>{slider.value=value.value;show()}
 show()
 sheet('太さと塗る量',[box('ns-line',tiny('細くする','minus',()=>{slider.stepDown();show()}),sample,tiny('太くする','plus',()=>{slider.stepUp();show()})),
  box('ns-line',slider,value,el('span','','mm')),box('ns-line',el('span','','塗る量'),amount,percent),
  button('完了',()=>{
   for(const [input,next] of [[width,slider],[flow,amount]]){
    input.value=next.value;input.dispatchEvent(new Event('input',{bubbles:true}))
   }
   close();syncBrush()
  },'ns-fill')],'ns-width')
}
function gripSheet(){
 const choice=host.buttons('grip'),start=choice.findIndex(b=>b.classList.contains('on'))
 let next=Math.max(0,start)
 const picks=choice.map((b,i)=>button(b.textContent,()=>{next=i;mark()},'ns-outline'))
 function mark(){picks.forEach((b,i)=>press(b,next===i))}
 mark()
 const original=host.$('aimDistance'),distance=original.cloneNode(),out=el('output'),loupe=host.$('showLoupe')
 distance.removeAttribute('id');distance.setAttribute('aria-label','照準の高さ');distance.value=original.value
 distance.oninput=()=>out.textContent=distance.value+' px';distance.oninput()
 const glass=button('拡大窓',()=>press(glass,glass.getAttribute('aria-pressed')!=='true'),'ns-outline')
 press(glass,loupe.checked)
 sheet('持ち方と照準',[box('ns-acts',...picks),box('ns-line',el('span','','高さ'),distance,out),glass,
  button('高さを戻す',()=>{distance.value=original.defaultValue;distance.oninput()},'ns-link'),
  button('完了',()=>{
   choice[next].click()
   original.value=distance.value;original.dispatchEvent(new Event('input'));original.dispatchEvent(new Event('change'))
   if((glass.getAttribute('aria-pressed')==='true')!==loupe.checked)loupe.click()
   close();syncBrush()
  },'ns-fill')],'ns-width')
}
function drawMenu(){
 sheet('描く',[box('ns-menu',button('筆を選ぶ',showBrushList,'','pen'),button('持ち方と照準',gripSheet,'','aim'),
  button('位置合わせ',()=>{close();stopTurn();click('hoverOnly');syncBrush()},'','aim'),
  button('広く表示',()=>{close();root.classList.add('ns-wide');host.size()},'','zoom'),
  button('線を選んで直す',()=>{close();host.openDetails(0)},'','layer'),
  button('筆の詳細設定',()=>detail(2),'ns-detail','sliders'))])
}
function motifButton(){
 const motif=button(host.under?'模様（表のみ）':'模様',()=>editMotif(selected()),'ns-outline','shine')
 motif.disabled=host.under
 return motif
}
function partMenu(){
 const cards=host.buttons('jTypes'),list=box('ns-partlist')
 const options=['すべて','石・粒','モチーフ','立体']
 const tabs=options.map((name,index)=>button(name,()=>filter(index),'ns-outline'))
 function filter(group){
  tabs.forEach((b,i)=>press(b,i===group))
  list.replaceChildren(...cards.flatMap((source,i)=>{
   if(group&&group!==(i<8?1:i<18?2:3))return []
   const b=button(source.getAttribute('aria-label'),()=>{detail(5);source.click()},'ns-stack')
   const svg=source.querySelector('svg')
   if(svg)b.prepend(svg.cloneNode(true))
   return [b]
  }))
 }
 filter(0)
 sheet('パーツを選ぶ',[box('ns-angles',...tabs),list,
  button('配置済みのパーツを編集',()=>detail(5),'ns-outline'),
  ...(!host.under?[box('ns-acts',button('形を作る',()=>{detail(5);host.openDetails(1)},'ns-outline'),button('石留め',()=>{detail(5);host.openDetails(2)},'ns-outline'))]:[])])
}
function singlePanel(tab){
 const key=selected(),n=host.nailOf(key),back=host.under
 if(tab===0&&back){sheet('形と長さ',[el('p','','形は表裏共通です。表側で調整してください。'),button('表を編集',()=>editSide(false),'ns-fill')]);return}
 const heading=({0:'形と長さ',1:'ベースの色と柄',6:'仕上げ'})[tab]
 const patch={},choices=[],preview=el('canvas'),apply=button('反映する',()=>{
  if(!current()||selected()!==key||host.nailOf(key)!==n||back!==host.under){close();note('編集する指を選び直してください');return}
  if(host.update(patch)){close();host.makeTool();host.refreshTools();syncBrush()}
  else info.textContent=host.$('loadernote').textContent
 },'ns-fill')
 const info=el('p','ns-help',host.titleOf(key)+' ・ '+(back?'裏':'表'))
 preview.className='ns-live';preview.setAttribute('aria-label',info.textContent+'のプレビュー')
 const line=(id,prop,value=i=>i)=>box('ns-scroll',...host.buttons(id).flatMap((source,i)=>{
  if(id==='colors'&&source.hidden)return []
  const label=id==='shapes'?forms[i]:source.getAttribute('aria-label')||source.textContent
  const b=button(label,()=>{patch[prop]=value(i);if(prop==='cap'&&!patch.cap){delete patch.j;delete patch.E}render()},'ns-chip')
  const img=source.querySelector('svg')
  if(img)b.prepend(img.cloneNode(true))
  if(id==='colors'){b.classList.add('ns-col');b.replaceChildren();b.style.setProperty('--value',source.style.background)}
  choices.push({b,prop,value:value(i)})
  return [b]
 }))
 const rows=tab===0?[line('wear','cap',Boolean),line('shapes','j'),line('lengthChoices','E',i=>[7,15,25,40][i])]:
  tab===1?[line('colors','col'),line('finishes','art',i=>i),box('ns-acts',button('色を作る・写真',()=>advance(()=>{detail(1);click('mixBase')}),'ns-outline'),back?null:button('細部を編集',()=>advance(()=>{close();host.openDetails(0)}),'ns-outline'))]:
  [line('coatKinds','coat',host.coatFor),button('両手に反映・オフ',()=>advance(()=>detail(6)),'ns-outline')]
 function advance(next){
  if(!apply.disabled&&!confirm('プレビューの変更を破棄して詳細を開きますか？'))return
  next()
 }
 function render(){
  const draft=editedNail(n,patch,back,matchPreset)
  apply.disabled=draft===n
  if(tab===0){rows[1].hidden=rows[2].hidden=!draft.cap}
  for(const {b,prop,value} of choices){
   const v=host.shown(draft,prop)
   press(b,prop==='coat'?(v?.kind||0)===(value?.kind||0):prop==='cap'?draft.cap===value:v===value)
  }
  const h=host.hands[key[0]],i=+key[1]
  const face=draft.cap?draft:draft.natural||{j:2,E:.6,cap:true,naturalBase:true,sheer:3,col:0,art:0}
  const view=solidView(h.spec[i],face,preview,190,290)
  try{if(!view.draw(back?180:0))preview.hidden=true}finally{view.dispose()}
 }
 sheet(heading,[box('ns-line',preview,info,button('詳細設定',()=>advance(()=>detail(tab)),'ns-link','sliders')),...rows,box('ns-acts',button('キャンセル',close,'ns-outline'),apply)],'ns-single')
 render()
}
function openArt(){
 detail(3)
 if(!host.$('allArts').hidden)click('allArts')
}
function decorateMenu(){
 sheet('飾る',[box('ns-menu',motifButton(),button('アート',openArt,'','pen'),button('シール',()=>detail(4),'','layer'),button('パーツ',partMenu,'','gem')),
 button('立体確認',()=>{close();inspectSolid(selected())},'ns-outline','zoom')])
}
function setupBrush(){
 root.classList.remove('ns-wide')
 btarget=button('編集する指',()=>chooseOne('編集する指',allKeys,goSingle),'ns-target')
 const tline=box('ns-btop',btarget,button('見え方',viewSheet,'ns-link','zoom'))
 turnBtn=tiny('回す','rotate',()=>{if(host.turn)stopTurn();else click('rotate');syncBrush()})
 const controls=box('ns-bside',tiny('拡大','zoom',()=>click('zplus')),tiny('縮小','minus',()=>click('zminus')),turnBtn)
 const reveal=button('道具を表示',()=>{root.classList.remove('ns-wide');host.size()},'ns-outline ns-reveal','pen')
 zone.replaceChildren(tline,controls,reveal)
 brushBtn=button('筆',()=>{if(host.tool===5)returnBrush();else showBrushList()},'ns-outline','pen')
 inkBtn=button('色',inkList,'ns-outline','drop')
 widthBtn=button('太さ',widthSheet,'ns-outline')
 eraserBtn=button('消す',()=>{stopTurn();if(host.tool===5)returnBrush();else{click('hotErase');syncBrush()}},'ns-outline','eraser')
 tools=box('ns-drawing',brushBtn,inkBtn,widthBtn,eraserBtn)
 const draw=button('描く',drawMenu,'ns-stack','pen');press(draw,true)
 actionsBar=box('ns-controls',button('形',()=>singlePanel(0),'ns-stack','tip'),button('色',()=>singlePanel(1),'ns-stack','drop'),draw,button('飾る',decorateMenu,'ns-stack','gem'),button('仕上げ',()=>singlePanel(6),'ns-stack','shine'))
 observeBar=box('ns-acts ns-observe')
 foot.replaceChildren(tools,actionsBar,observeBar)
 syncBrush()
}
function syncBrush(){
 if(mode!=='B'||!widthBtn)return
 const mm=(+host.$('width').value).toFixed(2)+' mm'
 widthBtn.firstChild.textContent=mm;widthBtn.setAttribute('aria-label','太さ '+mm)
 widthBtn.disabled=host.$('widthLine').hidden
 if(host.tool!==5&&host.tool!==6)previousBrush=host.placeOf(host.tool)
 const name=host.tool===5?'筆に戻る':host.tool===6?'ヤスリ':host.toolNames[host.placeOf(host.tool)]||'筆'
 brushBtn.lastChild.textContent=name;brushBtn.setAttribute('aria-label',name)
 inkBtn.firstChild.replaceChildren();inkBtn.firstChild.style.background=host.ink;inkBtn.firstChild.classList.add('ns-dot')
 inkBtn.setAttribute('aria-label','筆の色 '+host.ink)
 press(eraserBtn,host.tool===5&&!host.turn);press(turnBtn,host.turn)
 turnBtn.setAttribute('aria-label',host.turn?'描くに戻る':'回す')
 const label=host.titleOf(selected())+'・'+(host.under?'裏':'表')
 btarget.firstChild.textContent=label+' ⌄';btarget.setAttribute('aria-label',label+' 編集する指')
 tools.hidden=actionsBar.hidden=host.turn
 observeBar.hidden=!host.turn
 if(host.turn){
  const back=host.view===3
  const edit=button(back?'裏を編集':'表を編集',()=>editSide(back),'ns-fill')
  edit.disabled=back&&!host.current().cap
  observeBar.replaceChildren(el('span','ns-help',edit.disabled?'自爪の裏は編集できません':'観察中 ・ '+label+' は変更されません'),
   button(host.under?'裏に戻る':'表に戻る',()=>{stopTurn();syncBrush()},'ns-outline'),edit)
 }
 updateTitle()
}
function toolMenu(){
 const items=[['形と長さ','tip'],['色と柄','drop'],['描く','pen'],['アート','shine'],['シール','layer'],['パーツ','gem'],['仕上げ','hand']]
 const actions=items.map(([name,id],i)=>button(name,()=>{if(i===2){close();goSingle(selected())}else if(i===3)openArt();else if(mode==='B'&&[0,1,6].includes(i))singlePanel(i);else detail(i)},'ns-stack',id))
 const fine=button('細部を編集',()=>{close();detail(2);host.openDetails(0)},'ns-outline','sliders')
 fine.disabled=host.under||host.editKeys().length!==1
 sheet('全機能',[box('ns-picktools',...actions,button('写す',copyStart,'ns-stack','copy'),motifButton()),
  ...(fine.disabled?[el('p','ns-help','細部の編集は表側の1本を選んでください')]:[]),fine,
  button('立体確認',()=>{close();inspectSolid(selected())},'ns-outline','zoom'),
  button('従来の編集画面',()=>detail(),'ns-outline','grid')])
}
function paletteList(parent,cb){
 return box('ns-palette',...Array.from(host.$(parent).children).filter(b=>!b.hidden).map((b,i)=>{
 const sw=button(b.getAttribute('aria-label')||b.title||'色'+(i+1),()=>{b.click();close();cb()},'ns-swatch','',true);sw.style.background=b.style.background;press(sw,b.classList.contains('on'));return sw
 }))
}
function inkList(){sheet('筆の色',[paletteList('inks',syncBrush),button('色を作る・写真から選ぶ',()=>{close();click('ink')},'ns-outline','drop'),button('爪から色を取る',()=>{close();click('pick');note('使いたい色を爪の上でタップしてください')},'ns-outline')])}
function showBrushList(){
 const choices=host.buttons('tools').map((b,i)=>{
 const sw=button(host.toolNames[i],()=>{stopTurn();b.click();close();syncBrush()},'ns-outline')
 const svg=b.querySelector('svg');if(svg){const pic=svg.cloneNode(true);pic.querySelector('defs')?.remove();sw.prepend(pic)}
 press(sw,b.classList.contains('on'));return sw
 })
 sheet('筆を選ぶ',[box('ns-penlist',...choices),button('持ち方と照準',gripSheet,'ns-outline'),button('筆圧・補正・持ち方など',()=>detail(2),'ns-fill','sliders')])
}
function viewSheet(){
 const face=['表','裏'].map((s,i)=>{let b=button(s+'を編集',()=>{close();host.setUnder(!!i);syncBrush()},'ns-outline');press(b,host.under===!!i);b.disabled=i===1&&!host.current().cap;return b})
 const angles=['正面','側面','先端','裏側'].map((name,i)=>{
  const b=button(name,()=>{close();host.buttons('viewbar')[i].click();syncBrush()},'ns-outline')
  press(b,host.view===i);return b
 })
 sheet('見え方',[box('ns-angles',...angles),
 box('ns-acts',button('回す',()=>{close();turnBtn.click()},'ns-outline','rotate'),button('全体を表示',()=>{close();click('center');syncBrush()},'ns-outline','tip')),
 el('h3','','編集する面'),box('ns-acts',...face),...(!host.current().cap?[el('p','ns-help','自爪の裏は編集できません')]:[]),
 button('手に載せて確認',()=>{close();switchMode('C')},'ns-outline','hand'),button('周りの指を表示・非表示',()=>{close();click('scope')},'ns-outline'),button('指の向き・背景・網目',()=>{detail();click('viewToggle')},'ns-outline','sliders')])
}
for(const id of ['wval','ink','sides'])new MutationObserver(()=>{if(mode==='B')syncBrush()}).observe(host.$(id),{subtree:true,childList:true,attributes:true})


const defaultSchemes=[
 ['ブルー',['#91a8d7','#f2c8c2','#728cc7','#edcfd3','#b1c7eb']],
 ['ローズ',['#ac1c44','#edb2ac','#cf3966','#ebc0c4','#e8819b']],
 ['ミント',['#659c90','#f4e7bc','#86c8b3','#f1d7c6','#b3d9c8']],
 ['モカ',['#794c43','#dba888','#a4755f','#f5dacc','#c58f72']]
]
let schemes
function resetSchemes(){schemes=defaultSchemes.map(([name,p])=>[name,p.slice()])}
resetSchemes()
function releasePhoto(){
 if(trialFrame)trialFrame.width=0
 if(baseFrame)baseFrame.width=0
 trialFrame=baseFrame=null;activeSpec=null
}
function tryColors(index,persist,run){
 const len=host.colors.length
 try{
  const next=host.sel[hand].map((n,i)=>{
   const hex=schemes[index][1][i];let pos=host.colors.indexOf(hex)
   if(pos<0){pos=host.colors.push(hex)-1;host.labels.push(schemes[index][0]+' '+names[i])}
   if(persist)host.ownColors.add(pos)
   return editedNail(n,{col:pos},false,matchPreset)
  })
  return run(next)
 }finally{if(!persist){host.colors.length=len;host.labels.length=len}}
}
function poseImage(h,designs){
 const group=compose(h,designs,pose,host.id,0)
 try{
  const {frame:img,camera}=renderPlate(renderKit(),[group],pose,1,false)
  img.className='ns-photo'
  const bounds=group.tips.map(t=>project(new T.Box3().setFromObject(t,true),camera,img))
  img.onclick=ev=>{
   const r=img.getBoundingClientRect(),x=(ev.clientX-r.left)*img.width/r.width,y=(ev.clientY-r.top)*img.height/r.height
   const near=bounds.map(({x:l,y:t,w,h},i)=>({i,dist:Math.hypot((x-l-w/2)/Math.max(57,w/2),(y-t-h/2)/Math.max(57,h/2))})).sort((a,b)=>a.dist-b.dist)[0]
   if(near&&near.dist<=1)goSingle(hand+near.i);else chooseOne('編集する爪を選ぶ',names.map((_,i)=>hand+i),goSingle)
  }
  return img
 }finally{h.photo.model.removeFromParent();h.photo.nails.forEach(n=>n.clear());host.render=true;host.wake()}
}
function trialPhoto(h,index){
 return tryColors(index,false,next=>{let meshes=host.savedNails(h,next);try{return poseImage(h,meshes)}finally{meshes.forEach(host.dispose)}})
}
async function showHand(){
 releasePhoto();setMode('C');const id=job;pending(true)
 zone.append(el('p','ns-message','手元を準備中…'))
 try{
  await frame()
  const h=await host.load(hand)
  if(id!==job||!current())return
  if(host.sel[hand].some(n=>n.tipSize)){
    zone.replaceChildren(box('ns-empty',el('h2','','単体チップを編集中です'),el('p','','手に合わせるには、形の設定でチップのデザインを手に写します。'),button('形の設定',()=>detail(0),'ns-fill'),button('もう片方の手',()=>{hand=hand==='L'?'R':'L';showHand()},'ns-outline')));return
  }
  const pack=packHands([h])
  try{baseFrame=poseImage(h,pack.caps[0])}finally{pack.free()}
  activeSpec=host.sel[hand].slice()
  if(tryIndex>=0)trialFrame=trialPhoto(h,tryIndex)
  drawHand()
 }catch(e){console.warn(e);tryIndex=-1;zone.replaceChildren(box('ns-empty',el('p','','手元の表示を準備できませんでした。'),button('やり直す',showHand,'ns-fill'),button('10本に戻る',showBoard,'ns-outline')))}
 finally{if(id===job)pending(false)}
}
function choosePose(){
 sheet('ポーズを選ぶ',[box('ns-menu',...[0,1,SINGLE_CURL,2,3,8].map(i=>{let b=button(styles[i],()=>{close();pose=i;showHand()},'ns-outline','hand');press(b,pose===i);return b})),button('全10ポーズで撮影',()=>{close();shoot.click()},'ns-fill','camera')])
}
function cancelTrial(){tryIndex=-1;resetSchemes();if(trialFrame)trialFrame.width=0;trialFrame=null;drawHand();updateTitle()}
function drawHand(){
 body.dataset.nsSide=hand;body.dataset.nsPose=String(pose)
 const active=tryIndex>=0
 const side=button(hand==='R'?'右手':'左手',()=>{if(allowTrial(()=>side.click())){hand=hand==='R'?'L':'R';showHand()}},'ns-glass','hand')
 const poseBtn=button(styles[pose],choosePose,'ns-glass','down')
 const photo=box('ns-picture',active?trialFrame:baseFrame,box('ns-floats',side,poseBtn))
 zone.replaceChildren(photo)
 if(active)photo.append(button('元の色に戻す',cancelTrial,'ns-glass ns-revert','undo'))
 const select=box('ns-schemes',...schemes.map(([name,p],i)=>{
  let b=button(name,()=>preview(i),'ns-stack')
  const dots=box('ns-dots',...[0,1,4].map(n=>{let s=el('i');s.style.background=p[n];return s}))
  b.prepend(dots);press(b,i===tryIndex);return b
 }))
 const compare=button('見比べる',compareColors,'ns-outline','compare')
 compare.disabled=!active
 const go=active?button('5本に反映',commitTrial,'ns-fill','check'):button('1本ずつ編集',()=>chooseOne('編集する爪を選ぶ',names.map((_,i)=>hand+i),goSingle),'ns-fill','pen')
 const fine=button('色を調整',async()=>{if(active)return editScheme();if(await target(names.map((_,i)=>hand+i),1))detail(1)},'ns-link','sliders')
 foot.replaceChildren(box('ns-line',el('h2','',active?'試着中・'+schemes[tryIndex][0]:'配色を試す'),fine),select,box('ns-acts',compare,go))
 if(active){
  const hint=el('small','ns-help','試着を反映するか元の色に戻すと履歴を使えます')
  hint.id='ns-trial-help';hint.setAttribute('role','status');foot.append(hint)
 }
 updateTitle()
}
function editScheme(){
 const index=tryIndex
 let chosenColors=schemes[index][1].slice()
 const inputs=names.map((n,i)=>{let label=el('label','',n),field=el('input');field.type='color';field.value=chosenColors[i];field.oninput=()=>chosenColors[i]=field.value;label.append(field);return label})
 sheet('5本の色を調整',[box('ns-five',...inputs),button('この色を試す',()=>{close();preview(index,chosenColors)},'ns-fill')])
}
async function preview(i,colors){
 if(busy||!current()||mode!=='C')return
 const id=job;pending(true)
 try{await frame();if(!current()||id!==job)return
 const before=schemes[i][1];if(colors)schemes[i][1]=colors
 let result
 try{result=trialPhoto(host.hands[hand],i)}catch(e){schemes[i][1]=before;throw e}
 if(trialFrame)trialFrame.width=0
 trialFrame=result;tryIndex=i;drawHand()
 }catch(e){console.warn(e);note('配色を試せませんでした。元の作品は変わりません。')}
 finally{if(id===job)pending(false)}
}
function compareColors(){
 if(!trialFrame)return
 function small(src,label){const c=el('canvas','ns-comparePhoto');c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);return box('ns-pair',el('b','',label),c)}
 sheet('配色を見比べる',[box('ns-compare',small(baseFrame,'元の色'),small(trialFrame,schemes[tryIndex][0])),box('ns-acts',button('元の色に戻す',()=>{close();cancelTrial()},'ns-outline'),button('5本に反映',()=>{close();commitTrial()},'ns-fill'))],'ns-comp')
}
async function commitTrial(){
 if(!current()||busy||tryIndex<0||!activeSpec||host.stroke||host.guideUI.session())return
 if(host.seals.started()){note('貼りかけのシールを先に確定してください');return}
 if(activeSpec.some((n,i)=>n!==host.sel[hand][i])){tryIndex=-1;showHand();note('作品が変わったため、配色を選び直してください。');return}
 const index=tryIndex
 const model=host.hands[hand]
 if(!model||host.leavingCheck||host.machine.active()){note('先に編集中の操作を終えてください');return}
 tryIndex=-1
 tryColors(index,true,next=>{
  const changed=next.map((n,i)=>n!==host.sel[hand][i]?i:-1).filter(i=>i>=0)
  if(!changed.length)return
  host.saveState()
  for(const i of changed)host.sel[hand][i]=next[i]
  for(const i of changed){
   if(hand===host.side&&i===host.id&&(host.mode===3||host.mode===1)){
    if(host.mode===1)host.updateCap(model,i)
    host.unmount();host.mountSolo()
    if(host.mode===3){host.editedCap=[model,i];host.rackUI.reset();host.makeTool();host.refreshTools();host.syncWorkbench()}
   }else host.updateCap(model,i)
  }
  host.listColors();host.sync();host.render=true;host.wake()
 })
 resetSchemes();await showHand()
 note((hand==='R'?'右手':'左手')+'の5本に反映しました')
 return current()&&mode==='C'
}



// The gallery is built from exported, transparent shots of these same editable designs.
const book25=NailLight.catalog
const groupNames=['月明かりと真珠','波と花びら','天然石とレース','水面と宝石','星空と織り柄']
function freshDesign(i,finger){
 const a=book25[i]
 return {j:5,E:(i<5?[11,9,9,8.5,7.5]:[7.4,5.7,5.6,5.4,5.2])[finger],art:0,cap:true,finish:a.recipe.id==='knit'?1:0,hex:a.base,label:a.name,reflection:1,atelier:[{...a.recipe}]}
}
function previewFive(j){
 sheet(groupNames[j],[stills(j),el('p','ns-help','左右の同じ指にこの5本を並べます。最初の編集か「このまま残す」で一覧に加わります。'),
 button('新しい作品で開く',e=>{e.currentTarget.disabled=true;openFive(j)},'ns-fill'),button('見本に戻る',openCollection,'ns-link')],'ns-example')
}
function openFive(j){
 if(body.dataset.page!=='home')return
 close()
 host.pageUI.start({example:j,name:groupNames[j],side:'R',id:0})
}
function photoTile(i){
 const img=el('img');img.src='tips/'+i+'.webp?v=33';img.alt=book25[i].name
 return img
}
function stills(j){return box('nl-row',...Array.from({length:5},(_,i)=>photoTile(j*5+i)))}
const leadBtn=button('このデザインから作る',()=>previewFive(0),'nl-lead')
leadBtn.prepend(stills(0));banner.append(leadBtn)
function openCollection(){
 const choices=groupNames.map((name,j)=>{
  const b=button(name,()=>previewFive(j),'nl-group')
  const range=j?('0'+(j*5-4)).slice(-2)+' – '+('0'+(j*5)).slice(-2):'A1 – A5'
  b.dataset.group=j;b.replaceChildren(box('ns-line',el('b','',name),el('small','',range)),stills(j));return b
 })
 sheet('見本から作る',[button('9作品の作り方と基本の見本',()=>{close();examples()},'ns-outline','book'),el('p','ns-help','5本を選ぶと、両手に同じ柄を入れて新しい作品を開きます。'),...choices],'nl-modal')
 modal.scrollTop=0
}

// A temporary stack keeps cancelled changes out of history. Commit via the standard editor.
function editMotif(key){
 if(!current()||!['A','B'].includes(mode)||busy||host.stroke||host.machine.active()||host.seals.started()||host.guideUI.session())return
 const origin=host.nailOf(key),front=origin.cap?origin:origin.natural,source=front||{}
 let list=NailLight.valid(source.atelier)?source.atelier.map(a=>({...NailLight.defaults,...a,leaves:a.leaves?.map(v=>({...v}))})):[]
 let index=Math.max(0,list.length-1),base=host.colors[source.col??origin.col]||'#e8b7ab',changedBase=false
 const focus=new WeakMap()
 function rememberLayer(){
   const p=list[index],pick=modal.querySelector('.sc-petals select')
   if(p)focus.set(p,{leaf:pick?.value,expanded:pick?.closest('details').open,top:modal.scrollTop})
 }
 function library(add=false){
  rememberLayer()
  const single=id=>NailLight.singles.some(t=>t.recipe.id===id)
  const many=list.filter(a=>!single(a.id)).length
  const primitives=box('sc-palette',...NailLight.singles.map(a=>{
    let b=button(a.name,()=>{
      const draft={...a.recipe}
      function accept(){
        if(add||!list.length){if(list.length>=16)return;index=list.length;list.push(draft)}
        else list[index]=draft
        panel()
      }
      if(draft.id.startsWith('free'))drawCord(draft,accept,()=>list.length?panel():library())
      else accept()
    },'ns-outline')
    b.dataset.solid=a.recipe.id;return b
  }))
  const grid=box('nl-grid',...book25.map((a,i)=>{
   let b=button(a.name,()=>{
     if(add&&list.length>=16)return
     if(add||!list.length){index=list.length;list.push({...a.recipe})}else list[index]={...a.recipe}
     panel()
   })
   b.disabled=many>=4&&(add||single(list[index]?.id));b.prepend(el('b','',a.num),photoTile(i));b.dataset.motif=a.recipe.id
   b.setAttribute('aria-label',a.num+' '+a.name)
   press(b,!add&&list[index]?.id===a.recipe.id);return b
  }))
  const limit=el('p','ns-help',many>=4?'組み合わせは4つまでです。今の組み合わせを替えるか、単品を選べます。':'線と糸は指で描けます。ほかのパーツも位置や大きさを調整できます。')
  const cancel=button('調整に戻る',()=>panel(),'ns-link')
  sheet(add?'模様を重ねる':'模様を選ぶ',[...(list.length?[cancel]:[]),el('b','','立体パーツを作る'),primitives,limit,el('b','','組み合わせ見本'),grid],'nl-modal')
  modal.scrollTop=0
 }
 async function apply(){
   if(!current()||origin!==host.nailOf(key)||busy||host.stroke){close();note('編集する爪を選び直してください');return}
   close()
   if(mode==='A'&&!await target([key],1))return
   if(!current()||selected()!==key||host.editKeys().length!==1||host.under){note('表側の爪を1本選んでください');return}
   const patch={atelier:list.length?list.map(a=>({...a})):null}
   if(changedBase||!origin.cap&&(source.sheer??3)===3){
    let i=host.colors.indexOf(base)
    if(i<0){i=host.colors.push(base)-1;host.labels.push(base)}
    host.ownColors.add(i);host.listColors();patch.col=i
   }
   host.update(patch)
   if(mode==='A')await showBoard()
   else {host.makeTool();host.refreshTools();host.syncWorkbench();syncBrush()}
 }
 function panel(){
  const p=list[index]
  const pic=el('canvas');pic.width=256;pic.height=448;pic.setAttribute('aria-label','色と配置のプレビュー')
  const resetPose=()=>{if(!p)return;rememberLayer();Object.assign(p,{x:0,y:0,scale:100,angle:0,lift:0});panel()}
  const warning=button('爪の外です。位置と大きさを戻す',resetPose,'ns-outline sc-warning')
  warning.hidden=true
  let timer
  function previewWith(cb){
    const n=host.colors.length
    try{
      const d={j:2,E:.6,...source,col:n,cap:true,atelier:list.length?list:null}
      host.colors.push(base)
      cb(d)
    }finally{host.colors.length=n}
  }
  function update(){
   clearTimeout(timer)
   timer=setTimeout(()=>{
    if(!pic.isConnected)return
    previewWith(d=>{
     const view=solidView(host.hands[key[0]].spec[+key[1]],d,pic,190,290)
     try{view.draw();warning.hidden=!p||!p.opacity||view.mesh.children.some(x=>x.userData.solidKey?.startsWith(index+'/'))}finally{view.dispose()}
    })
   },95)
  }
  const applyBtn=button('反映する',apply,'ns-fill','check')
  const replace=button(p?'柄を替える':'柄を選ぶ',()=>library(),'ns-outline')
  const plus=button('重ねる',()=>library(true),'ns-outline','plus');plus.disabled=list.length>=16
  const preview=box('nl-preview',pic,box('',replace,...(p?[plus]:[]),button('立体を確認',()=>previewWith(d=>inspectSolid(key,d)),'ns-outline')))
  const chips=box('nl-layers',...list.map((v,j)=>{
    let b=button((j+1)+' '+NailLight.lookup.get(v.id).name,()=>{rememberLayer();index=j;panel()},'ns-outline')
    press(b,j===index)
    b.dataset.layer=j
    if(list.length>1&&(j===0||j===list.length-1))b.append(el('small','',j?'手前':'奥'))
    return b
  }).reverse())
  const layerCount=el('p','nl-count','重ねた順　'+list.length+' / 16'+(list.length===16?'　上限です。柄の変更や削除はできます。':list.length>=12?'　あと'+(16-list.length)+'つ追加できます。':''))
  chips.setAttribute('aria-label','手前から順に表示')
  chips.setAttribute('role','group')
  const colors=box('nl-colors')
  const controls=box('nl-controls')
  function shade(label,field,val){
   let s=el('label','',label),input=el('input');input.type='color';input.value=val
   input.onchange=()=>{if(field==='base'){base=input.value;changedBase=true}else p[field]=input.value;update()}
   s.append(input);colors.append(s)
  }
  function range(label,key,step=1){
    const show=v=>key==='lift'?(v/100).toFixed(2)+' mm':String(v)
    const row=el('label','nl-range',label),f=el('input'),val=el('output','',show(p[key]))
    f.type='range';f.setAttribute('aria-label',label);f.dataset.control=key
    const [lo,hi]=NailLight.bounds[key];f.min=lo;f.max=hi;f.step=step;f.value=p[key]
    if(key==='lift')f.setAttribute('aria-valuetext',show(p[key]))
    f.oninput=()=>{p[key]=+f.value;val.textContent=show(p[key]);if(key==='lift')f.setAttribute('aria-valuetext',val.textContent);if(!['height','detail','petals'].includes(key))update()}
    f.onchange=update;row.append(f,val);controls.append(row)
  }
  if(p){
    shade('ベース','base',base);shade('模様の色','ink',p.ink);if(!NailLight.singles.some(a=>a.recipe.id===p.id))shade('差し色','accent',p.accent);else colors.style.gridTemplateColumns='1fr 1fr'
    const baseBtn=button('見本の地色',()=>{rememberLayer();base=NailLight.lookup.get(p.id).base;changedBase=true;panel()},'ns-outline')
    const mirror=button('左右反転',()=>{p.flip=!p.flip;press(mirror,p.flip);update()},'ns-outline')
    press(mirror,p.flip);controls.append(box('ns-acts',baseBtn,mirror))
    const single=NailLight.singles.some(a=>a.recipe.id===p.id)
    if(p.id.startsWith('free'))controls.prepend(button('線を描き直す',()=>{rememberLayer();drawCord(p,panel)},'ns-outline'))
    if(['blossom','camellia','pressed'].includes(p.id))range('花びら','petals')
    if(['blossom','camellia','singlePetal','pressed','scallop','mercury','ribbon','opal','feather','aurora','crane'].includes(p.id))range('反り','curl')
    if(['knit','lace','tweed'].includes(p.id))range('繰り返し','twist')
    if(['deco','scallop','baroque','singleStone'].includes(p.id))range('カット数','facets')
    if(!['singlePetal','singlePearl','singleStone','magnetic','mist','prism','pressed','crane'].includes(p.id))range('太さ','gauge',.05)
    if(['blossom','camellia'].includes(p.id)){
      const parts=el('details','sc-petals'),summary=el('summary','','花びらを1枚ずつ調整')
      const pick=el('select');pick.setAttribute('aria-label','調整する花びら')
      const block=box('sc-leaf')
      function rebuild(){
        const active=pick.value||focus.get(p)?.leaf
        const rows=p.id==='blossom'?[['petal','花びら',p.petals]]:[['camellia-outer','外側',p.petals+2],['camellia-inner','内側',p.petals],['bud','つぼみ',4]]
        pick.replaceChildren()
        for(const [k,name,n] of rows)for(let i=0;i<n;i++){const o=el('option','',name+' '+(i+1));o.value=k+'-'+i;pick.append(o)}
        if([...pick.options].some(o=>o.value===active))pick.value=active
        individual()
      }
      function individual(){
        const key=pick.value,orig=p.leaves?.find(v=>v.key===key)
        let leaf={angle:0,length:100,lift:0,color:p.ink,key,...orig}
        const change=(k,v)=>{leaf[k]=v;p.leaves=[...(p.leaves||[]).filter(t=>t.key!==key),leaf];update()}
        const color=el('input');color.type='color';color.value=leaf.color;color.setAttribute('aria-label','この花びらの色');color.onchange=()=>change('color',color.value)
        block.replaceChildren(color)
        for(const [k,l,a,b] of [['angle','向き',-30,30],['length','長さ',50,142],['lift','反り返り',-45,90]]){
          const row=el('label','nl-range',l),v=el('input'),out=el('output','',String(leaf[k]))
          v.type='range';v.min=a;v.max=b;v.value=leaf[k];v.dataset.leaf=k;v.setAttribute('aria-label','花びらの'+l)
          v.oninput=()=>{out.textContent=v.value;change(k,+v.value)};row.append(v,out);block.append(row)
        }
        block.append(button('この1枚を戻す',()=>{p.leaves=(p.leaves||[]).filter(v=>v.key!==key);individual();update()},'ns-link'))
      }
      parts.open=!!focus.get(p)?.expanded;parts.append(summary,pick,block);controls.append(parts);pick.onchange=individual;rebuild()
      controls.querySelector('[data-control=petals]').addEventListener('change',rebuild)
    }
    range('大きさ','scale');range('左右','x');range('上下','y');range('角度','angle');range('濃さ','opacity');range('光沢','shine');if(!['singlePearl','singleStone'].includes(p.id)&&!p.id.startsWith('free'))range('盛り上げ','height');range('持ち上げ','lift')
    if(!single&&!['mist','mercury','aurora','crane','roseline'].includes(p.id))range('細かさ','detail',.1)
    const del=button('この柄を外す',()=>{
      if(del.dataset.sure!=='1'){
       del.dataset.sure='1'
       const label='「'+NailLight.lookup.get(p.id).name+'」を外す'
       del.replaceChildren(el('span','',label));del.setAttribute('aria-label',label)
       return
      }
      list.splice(index,1);index=Math.max(0,index-1);panel()
    },'ns-link nl-danger')
    const up=button('手前へ',()=>{rememberLayer();[list[index],list[index+1]]=[list[index+1],list[index]];index++;panel()},'ns-link')
    up.disabled=index===list.length-1
    const seed=button('柄の変化',()=>{p.seed=(p.seed+1)%5001;update()},'ns-link');seed.hidden=single||['mist','deco','porcelain'].includes(p.id)
    controls.append(button('位置と大きさを戻す',resetPose,'ns-link'),box('ns-line',seed,up,del))
  }
  sheet(host.titleOf(key)+'の模様',[preview,warning,layerCount,chips,colors,controls,el('p','ns-help','「立体を確認」で浮きや重なりを横から確認できます。'),box('ns-acts nl-bottom',button('キャンセル',close,'ns-outline'),applyBtn)],'nl-modal')
  const active=chips.querySelector('[aria-pressed=true]')
  if(active)chips.scrollTop=active.offsetTop-chips.offsetTop
  modal.scrollTop=focus.get(p)?.top||0;update()
 }
 if(mode==='B'&&host.under){note('表側に切り替えてから模様を選んでください');return}
 if(list.length)panel();else library()
}


// Isolated view using the active WebGL context and exactly the same generator as output.
// Restore the render target even if the viewer is closed during an input gesture.
function solidView(spec,design,canvas,w=528,h=670){
 const mesh=host.cap(spec,design),stage=new T.Scene,arm=new T.Group,cam=new T.OrthographicCamera(-1,1,1,-1,.005,4)
 const box3=new T.Box3().setFromObject(mesh,true),size=box3.getSize(new T.Vector3())
 mesh.position.copy(box3.getCenter(new T.Vector3())).negate();arm.add(mesh);stage.add(arm)
 stage.environment=host.scene.environment;stage.environmentIntensity=host.scene.environmentIntensity
 for(const lamp of host.scene.children)if(lamp.isLight)stage.add(lamp.clone())
 cam.position.z=.18
 const target=host.renderer.isWebGLRenderer?new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,samples:minSamples()}):null
 function minSamples(){return Math.min(4,host.renderer.capabilities.maxSamples)}
 const neutral=new T.MeshPhysicalMaterial({color:0x929292,roughness:.6,metalness:0})
 const wire=new T.MeshBasicMaterial({color:0x253c68,wireframe:true})
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(w,h),buf=new Uint8Array(im.data.buffer),stride=w*4,temp=new Uint8Array(stride)
 let dead=false
 function draw(angle=0,pitch=0,zoom=1,kind=0,dx=0,dy=0){
  if(dead)return
  const rad=Math.PI/180
  arm.rotation.set(pitch*rad,angle*rad,0,'YXZ')
  const extent=Math.max(size.y,size.x*h/w,size.z*h/w)*.547/zoom
  cam.left=-extent*(w/h)*(1+dx*2);cam.right=extent*(w/h)*(1-dx*2);cam.top=extent*(1+dy*2);cam.bottom=-extent*(1-dy*2)
  cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  stage.overrideMaterial=kind===1?neutral:kind===2?wire:null
  if(!target){ctx.clearRect(0,0,w,h);return false}
  const last=host.renderer.getRenderTarget()
  try{
   host.renderer.setRenderTarget(target)
   if(kind)host.renderer.render(stage,cam);else renderStudio(host.renderer,stage,cam)
   host.renderer.readRenderTargetPixels(target,0,0,w,h,buf)
   for(let y=0;y<Math.floor(h/2);y++){
     let a=y*stride,b=(h-1-y)*stride
     temp.set(buf.subarray(a,a+stride));buf.copyWithin(a,b,b+stride);buf.set(temp,b)
   }
   ctx.putImageData(im,0,0)
   return true
  }finally{host.renderer.setRenderTarget(last)}
 }
 return {mesh,draw,stats:mesh.userData.carved,dispose(){if(dead)return;dead=true;target?.dispose();neutral.dispose();wire.dispose();host.dispose(mesh)}}
}

function inspectSolid(key,provided=null){
 const h=host.hands[key[0]],site=host.nailOf(key)
 if(!h||!current())return
 const d=provided||host.work(site)
 const canvas=el('canvas','sc-model');canvas.setAttribute('aria-label','指で回転、2本指で拡大')
 const dlg=el('dialog','sc-dialog'),angleBar=box('sc-bar'),look=box('sc-bar'),status=el('p','sc-status')
 const r=solidView(h.spec[+key[1]],d,canvas)
 let yaw=0,pitch=0,zoom=1,dx=0,dy=0,kind=0,frame=0,pan=false
 function draw(){
   frame=0
   if(!dlg.open)return
   const ok=r.draw(yaw,pitch,zoom,kind,dx,dy)
   status.textContent=ok?Math.round(yaw)+'°　'+Math.round(zoom*100)+'%　'+(r.stats?.parts?('立体パーツ '+r.stats.parts+'個'):'爪の形を確認'):'この環境では立体表示が使えません'
   Array.from(angleBar.children).forEach((b,i)=>press(b,Math.round(yaw)===[0,45,90,-90][i]&&!pitch))
   Array.from(look.children).forEach((b,i)=>press(b,kind===i))
 }
 const later=()=>{if(!frame)frame=requestAnimationFrame(draw)}
 for(let [label,value] of [['正面',0],['斜め',45],['右横',90],['左横',-90]])angleBar.append(button(label,()=>{yaw=value;pitch=dx=dy=0;later()},'ns-outline'))
 for(const [i,label] of ['仕上がり','単色','網目'].entries())look.append(button(label,()=>{kind=i;later()},'ns-outline'))
 const slide=el('input');slide.type='range';slide.min=1;slide.max=4;slide.step=.05;slide.value=1;slide.setAttribute('aria-label','倍率')
 slide.oninput=()=>{zoom=+slide.value;dx=dy=0;later()}
 const move=button('移動',()=>{pan=!pan;press(move,pan)},'ns-outline')
 const reset=button('戻す',()=>{yaw=pitch=dx=dy=kind=0;slide.value=zoom=1;press(move,pan=false);later()},'ns-link')
 const touches=new Map()
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY])}
 canvas.onpointermove=e=>{
   const start=touches.get(e.pointerId);if(!start)return
   const x=e.clientX-start[0],y=e.clientY-start[1]
   if(touches.size===2){
     const b=Array.from(touches.values()).find(v=>v!==start)
     const f=Math.hypot(b[0]-e.clientX,b[1]-e.clientY)/Math.max(1,Math.hypot(b[0]-start[0],b[1]-start[1]))
     zoom=Math.max(1,Math.min(4,zoom*f));slide.value=zoom
   }else if(pan){
     dx=Math.max(-zoom/2,Math.min(zoom/2,dx+x/canvas.clientWidth));dy=Math.max(-zoom/2,Math.min(zoom/2,dy+y/canvas.clientHeight))
   }else{yaw=(yaw+x*.74+540)%360-180;pitch=Math.max(-85,Math.min(85,pitch+y*.58))}
   touches.set(e.pointerId,[e.clientX,e.clientY]);later()
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
 dlg.append(box('ns-line',el('b','',host.titleOf(key)+'の立体確認'),button('閉じる',()=>dlg.close(),'ns-link')),canvas,status,angleBar,look,box('ns-line',move,slide,reset),el('p','sc-instruct','指で回転、2本指で拡大。「移動」で拡大した部分をずらせます。'))
 dlg.onclose=()=>{if(frame)cancelAnimationFrame(frame);r.dispose();dlg.remove()}
 body.append(dlg);dlg.showModal();draw()
}
function drawCord(p,done,cancel=()=>{}){
 const dlg=el('dialog','sc-dialog sc-cord'),canvas=el('canvas','sc-line')
 canvas.width=500;canvas.height=880
 const g=canvas.getContext('2d')
 let points=[],hold=null,previous=[]
 const leave=()=>{
   const discard=()=>{dlg.close();cancel()}
   if(points.length<2)return discard()
   const ask=el('dialog','ns-modal seal-decision')
   ask.setAttribute('aria-label','描きかけの線の確認')
   ask.append(el('h2','','描きかけの線を破棄しますか？'),el('p','','先に反映した線とほかの模様は残ります。'),
    button('描き続ける',()=>ask.close(),'ns-fill'),button('この線を破棄',()=>{ask.close();discard()},'ns-link nl-danger'))
   ask.onclose=()=>ask.remove();body.append(ask);ask.showModal()
 }
 dlg.oncancel=e=>{e.preventDefault();leave()}
 const ok=button('線を使う',()=>{if(points.length<2)return;p.path=points;dlg.close();done()},'ns-fill');ok.disabled=true
 function paint(){
  g.clearRect(0,0,500,880);g.fillStyle='#edf1ff';g.fillRect(0,0,500,880)
  g.save();g.strokeStyle='#96a7cc';g.lineWidth=2;g.beginPath()
  g.moveTo(250,27);g.bezierCurveTo(32,100,47,180,60,752);g.bezierCurveTo(60,855,440,855,440,752);g.bezierCurveTo(453,180,468,100,250,27);g.stroke()
  g.setLineDash([6,8]);g.beginPath();g.moveTo(250,27);g.lineTo(250,830);g.moveTo(60,440);g.lineTo(440,440);g.stroke();g.restore()
  g.lineWidth=p.gauge*10;g.strokeStyle=p.ink;g.lineCap=g.lineJoin='round';g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.stroke()
  ok.disabled=hold!==null||points.length<2
 }
 function stroke(e){
   if(hold!==e.pointerId)return
   const b=canvas.getBoundingClientRect(),x=Math.round(Math.min(500,Math.max(0,(e.clientX-b.left)*500/b.width))),y=Math.round(Math.min(880,Math.max(0,(e.clientY-b.top)*880/b.height)))
   if(points.length&&Math.hypot(x-points.at(-1)[0],y-points.at(-1)[1])<4)return
   if(points.length>=160)points=points.filter((a,i)=>!(i%2))
   points.push([x,y]);paint()
 }
 function interrupt(){
   if(hold==null)return
   points=previous;hold=null;paint()
 }
 canvas.onpointerdown=e=>{
   if(hold!=null){interrupt();return}
   if(!e.isPrimary||e.button!==0)return
   hold=e.pointerId;canvas.setPointerCapture(hold);previous=points;points=[];stroke(e)
 }
 canvas.onpointermove=stroke
 canvas.onpointerup=e=>{
   if(e.pointerId!==hold)return
   stroke(e)
   if(points.length<2)points=previous
   hold=null;paint()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(hold===e.pointerId)interrupt()}
 const events=new AbortController()
 for(const type of ['resize','blur','orientationchange'])window.addEventListener(type,interrupt,{signal:events.signal})
 dlg.onclose=()=>{events.abort();dlg.remove()}
 dlg.append(box('ns-line',el('b','',NailLight.lookup.get(p.id).name+' ・ 線の形を描く'),button('閉じる',leave,'ns-link')),canvas,el('p','sc-instruct','ここで引いた1本の線が爪の曲面に沿います。指を置き直すと描き直せます。'),ok)
 body.append(dlg);dlg.showModal();paint()
}


return {
 async openReference(){
  beginVisit()
  const opening=visit
  await goSingle(selected())
  if(!current()||opening!==visit)return false
  if(mode!=='B'){switchMode('A');return false}
  return true
 },
 example(j){
  if(j<0||j>=groupNames.length)throw Error('見本を選び直してください')
  return bothHands(Array.from({length:5},(_,i)=>freshDesign(j*5+i,i)))
 },
 beforeLeave(){
  if(batch&&!batch())return false
  const path=location.hash.slice(1)
  return allowTrial(()=>host.pageUI.go(path))
 }
}
}
