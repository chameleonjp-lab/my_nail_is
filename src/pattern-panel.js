import {boundaryPanel} from './boundary-panel.js'
import {latticePanel} from './lattice-panel.js'
import {defaultBand,defaultWeave,editPattern} from './band.mjs'

const $=id=>document.getElementById(id)
const options=items=>items.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')
const zone=options([['all','爪全体'],['tip','先端だけ'],['body','根元側だけ']])
const control=(name,key,kind='color',atts='',scope='')=>{
 const id=({lineWidth:'edge-width',lineColor:'edge-color'})[key]||'pattern-'+scope+key.replace('.','-')
 return '<div class="pm-row"><label for="'+id+'">'+name+'</label><input id="'+id+'" type="'+kind+'" data-field="'+key+'" '+atts+'>'+
 (kind==='range'?'<output for="'+id+'"></output>':'')+'</div>'
}
const range=(name,key,min,max,step=1,unit='%',scope='')=>control(name,key,'range','min="'+min+'" max="'+max+'" step="'+step+'" data-unit="'+unit+'"',scope)
const select=(name,key,opts)=>'<label class="pm-row">'+name+'<select data-field="'+key+'">'+opts+'</select></label>'
const choice=(key,items)=>'<div class="pm-choice">'+items.map(([v,t])=>'<button type="button" data-field="'+key+'" value="'+v+'">'+t+'</button>').join('')+'</div>'
const axis=k=>control('線の色',k+'.color')+range('線幅',k+'.width',0,14,.1)+range('間隔',k+'.spacing',6,60)+range('傾き',k+'.angle',-60,60,1,'°')+range('開始位置',k+'.offset',0,100)
export function patternPanel({targets,read,apply,names,finish,aspect}){
 const box=$('patternPanel')
 box.innerHTML='<div id="pm-tools"><details id="pm-band" data-group="band"><summary>先端・水玉・波と帯<span></span></summary><div>'+
 choice('fill',[['color','フレンチ'],['clear','透明な先端'],['keep','境界のみ']])+
 '<div id="pm-bandEdit">'+control('先端の色','color')+range('色の残り','opacity',0,100)+
 range('中央の深さ','depth',2,95)+range('カーブ','bow',-45,45)+range('両脇の丸み','rounding',-100,100)+range('傾き','tilt',-48,48)+
 range('縁取りの幅','lineWidth',0,5,.1)+
 '<div id="pm-rim">'+control('縁取りの色','lineColor')+
 '<label class="pm-check"><input type="checkbox" data-field="metal">縁取りに金属の光沢を付ける</label></div>'+
 select('筆とアート', 'ink',zone)+
 '<p class="pm-note">筆跡とアートは選んだ範囲だけ表示します。爪全体に戻すと、隠れた絵も見えます。</p>'+
 '<label class="pm-check"><input type="checkbox" data-field="dots">境界に沿って水玉を並べる</label>'+
 '<div id="pm-dots">'+control('水玉の色','dotColor')+range('直径','size',1,12,.5)+range('横の数','columns',2,20,1,'個')+range('列数','rows',1,5,1,'列')+
 '<label class="pm-check"><input type="checkbox" data-field="evenDots">カーブに沿って等間隔にする</label></div>'+
 '</div><button type="button" class="pm-off" data-field="remove">先端の設定を外す</button></div></details>'+
 '<details id="pm-weave" data-group="weave"><summary>格子・織り柄<span></span></summary><div>'+
 choice('kind',[['grid','格子'],['plaid','チェック'],['tweed','ツイード']])+
 '<div id="pm-weaveEdit">'+select('柄の範囲','zone',zone)+range('濃さ','opacity',5,100,1,'%','weave-')+
 '<label class="pm-check"><input type="checkbox" id="pattern-front" data-field="front">反射の上に柄を重ねる</label>'+
 '<p class="pm-note">オンにすると柄の下だけ光を抑えます。「濃さ」で光の透け方を調整できます。</p>'+
 '<div id="pm-fabric"><label class="pm-check"><input type="checkbox" data-field="threads">糸の質感を加える</label>'+
 '<div id="pm-thread">'+control('飾り糸の色','accent')+range('飾り糸の濃さ','shine',0,100)+
 '<p class="pm-note">チェックには細い光の線を通し、ツイードには短い糸を重ねます。濃さを0にすると飾り糸だけが消えます。</p></div></div>'+
 '<div class="pm-choice" id="pm-dir"><button type="button" value="x">縦の線</button><button type="button" value="y">横の線</button></div>'+
 '<div id="pm-x">'+axis('x')+'</div><div id="pm-y">'+axis('y')+'</div>'+
 '<p class="pm-note">線幅と間隔は爪の幅を基準にします。片方の線幅を0にすると、しま模様になります。</p></div>'+
 '<button type="button" class="pm-off" data-field="remove">織り柄を外す</button></div></details></div>'+
 '<details id="pm-group"><summary>先端と柄を変える指<span></span></summary><div id="pm-fingers"></div><p class="pm-note">柄を選ぶとチェックした指に適用します。線幅などの調整は、柄を設定した指だけに反映します。通常の指選択に戻すにはチェックを外します。</p></details>'
 const dir=$('pm-dir'),fingers=$('pm-fingers')
 let direction='x',chosen=[],context='',groupAllowed=true
 const details=[...box.querySelectorAll('[data-group]')]
 for(const el of details)el.ontoggle=()=>{
  if(el.open)for(const other of details)if(other!==el)other.open=false
 }
 fingers.innerHTML=names.map((name,i)=>'<label><input type="checkbox" value="'+i+'">'+name+'</label>').join('')
 const list=()=>groupAllowed&&chosen.length?chosen:targets()
 const extra={box,list,read,apply,finish,aspect}
 const refreshBoundaries=boundaryPanel(extra)
 const refreshLattice=latticePanel(extra)
 fingers.onchange=()=>{
  finish();chosen=Array.from(fingers.querySelectorAll(':checked'),v=>+v.value)
  refresh()
 }
 dir.onclick=e=>{
  const el=e.target.closest('button');if(!el)return
  direction=el.value;finish();refresh()
 }
 function refresh(next=context,canGroup=groupAllowed){
  groupAllowed=canGroup
  if(next!==context||!groupAllowed){
   context=next;chosen=[]
   for(const input of fingers.querySelectorAll('input'))input.checked=false
  }
  $('pm-group').hidden=!canGroup
  const active=list().map(read).filter(Boolean)
  box.querySelector('#pm-group span').textContent=chosen.length?chosen.map(i=>names[i].replace('指','')).join('・'):active.length>1?active.length+'本':names[list()[0]]||''
  for(const item of details){
   const g=item.dataset.group,band=g==='band',raw=active.map(s=>s[g]||null),some=raw.some(Boolean)
   const several=raw.some(s=>JSON.stringify(s)!==JSON.stringify(raw[0]))
   const first=raw.find(Boolean)
   // A legacy work lacks the new flags. Keep it opt-in when editing.
   const defaults=band?defaultBand():defaultWeave()
   const s=first?{...defaults,...(band?{evenDots:false}:{threads:false}),...first}:defaults
   const brief={keep:'境界のみ',color:'フレンチ',clear:'透明',grid:'格子',plaid:'チェック',tweed:'ツイード'}
   item.querySelector('summary span').textContent=several?'指ごとに異なる':some?brief[s.fill||s.kind]:''
   $(item.id+'Edit').hidden=!some
   item.querySelector('.pm-off').hidden=!some
   for(const el of item.querySelectorAll('[data-field]')){
    const k=el.dataset.field
    if(k==='remove')continue
    const value=k.split('.').reduce((a,x)=>a[x],s)
    if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(some&&value===el.value))
    else if(el.type==='checkbox')el.checked=!!value
    else{
     if(el.value!==String(value))el.value=value
     if(el.type==='range')el.nextElementSibling.textContent=value+el.dataset.unit
    }
   }
   if(band){
    item.querySelector('[data-field="color"]').parentElement.hidden=s.fill!=='color'
    item.querySelector('[data-field="opacity"]').parentElement.hidden=s.fill!=='clear'
    $('pm-dots').hidden=!s.dots
    $('pm-rim').hidden=!(s.lineWidth>0)
   }else{
    $('pm-fabric').hidden=s.kind==='grid'
    $('pm-thread').hidden=!s.threads
   }
  }
  refreshBoundaries()
  refreshLattice()
  for(const b of dir.children)b.setAttribute('aria-pressed',String(direction===b.value))
  $('pm-x').hidden=direction!=='x';$('pm-y').hidden=direction!=='y'
 }
 function send(el){
  const key=el.dataset.field
  if(!key)return
  const group=el.closest('[data-group]').dataset.group,continuous=['range','color'].includes(el.type)
  const val=el.type==='range'?+el.value:el.type==='checkbox'?el.checked:el.value
  const indices=list().filter(i=>key==='kind'||key==='fill'||read(i)?.[group])
  const changes=indices.map(k=>[k,editPattern(read(k)||{},group,key,val)])
  apply(changes,continuous?group+key+context+indices.join(''):'')
 }
 box.addEventListener('input',e=>{if(e.target.tagName!=='SELECT'&&e.target.type!=='checkbox')send(e.target)})
 box.addEventListener('change',e=>{if(e.target.tagName==='SELECT'||e.target.type==='checkbox')send(e.target);finish()})
 box.addEventListener('click',e=>{if(e.target.closest('button[data-field]'))send(e.target.closest('button[data-field]'))})
 return {refresh}
}

