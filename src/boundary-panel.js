import {depthAt,lowerAt,movePoint,waveBand,stripeBand,defaultBand} from './band.mjs'
import {newGradient,newFlow,changeStop,splitStop,flowPixels} from './colour-flow.mjs'

const $=id=>document.getElementById(id)
const pressed=(id,state)=>$(id).setAttribute('aria-pressed',String(!!state))
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
const choices=(prefix,items)=>'<div class="pm-choice">'+items.map(([k,t])=>
 '<button type="button" id="'+prefix+k+'">'+t+'</button>').join('')+'</div>'
const range=(label,id,min=0,max=100,step=1,unit='%')=>
 '<div class="pm-row"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-unit="'+unit+'"><output for="'+id+'"></output></div>'
const color=(label,id)=>'<div class="pm-row"><label for="'+id+'">'+label+'</label><input type="color" id="'+id+'"></div>'
const select=(label,id,n,unit)=>'<label class="pm-row">'+label+'<select id="'+id+'">'+
 Array.from({length:n},(_,k)=>'<option value="'+k+'">'+(k+1)+unit+'</option>').join('')+'</select></label>'
const graph=(id,label)=>'<canvas width="480" height="216" id="'+id+'" aria-label="'+label+'" style="display:block;margin:auto;width:calc(100% - 42px);height:auto;max-height:clamp(94px,50dvh - 216px,172px);touch-action:none;border-radius:10px"></canvas>'
const edges=choices('edge-',[['normal','通常の線'],['wave','7点の波'],['stripe','両端が透明な帯']])+
 '<div id="edge-edit" hidden><div id="edge-sides">'+choices('edge-',[['first','先端側の線'],['second','根元側の線']])+
 '<label class="pm-check"><input type="checkbox" id="edge-base">帯の内側は下地の色を残す</label></div>'+
 graph('edge-preview','上が爪先。点を上下に動かして境界を調整')+
 '<p class="pm-note">上が爪先です。点を上下に動かすと塗りも変わります。縁取りを消すには線幅を0にします。</p>'+
 select('動かす点','edge-index',7,'点目')+
 range('点の深さ','edge-depth')+range('線幅','edge-width',0,5,.1)+color('線の色','edge-color')+'</div>'
const gradients='<details id="pm-gradient"><summary>多色ぼかし・マーブル<span></span></summary><div>'+
 choices('grad-',[['new','ぼかし'],['marble','マーブル']])+
 '<div id="grad-edit" hidden><p id="grad-cover" class="pm-note">帯にぼかしを出すには「帯の内側は下地の色を残す」を選んでください。</p>'+graph('grad-preview','上が爪先。マーブルでは円の中心を移動できます')+
 '<p class="pm-note">上が爪先です。下地の上に3〜6色を重ねます。色の幅を広げると、隣の色と混ざる範囲が狭まります。</p>'+
 select('変える色','grad-stop',6,'色目')+color('色','grad-color')+range('位置','grad-at')+range('色の幅','grad-width',0,80)+
 range('濃さ','grad-opacity')+range('全体の向き','grad-angle',-180,180,1,'°')+
 choices('grad-',[['add','色を追加'],['delete','この色を削除']])+
 '<div id="grad-flow"><p class="pm-note">上の図をなぞって楕円を移動できます。線の内側だけ色が流れます。</p>'+
 range('中心の横','grad-x')+range('中心の縦','grad-y')+range('横の半径','grad-rx',5,80)+range('縦の半径','grad-ry',5,80)+
 range('渦の強さ','grad-twist',-450,450,5,'°')+range('うねり','grad-wave')+'</div>'+
 '<button class="pm-off" type="button" id="grad-reset">ぼかしを外す</button></div></div></details>'

function show(id,value){
 const el=$(id)
 if(el.value!==String(value))el.value=value
 if(el.type==='range')el.nextElementSibling.textContent=value+el.dataset.unit
}
function previewEdge(b,second,index){
 const a=$('edge-preview'),c=a.getContext('2d'),w=a.width,h=a.height
 c.fillStyle='#f0e2e2';c.fillRect(0,0,w,h)
 c.fillStyle=b.fill==='color'?b.color:'#fdf9f7'
 c.beginPath();c.moveTo(0,depthAt(b,0)*h)
 for(let i=0;i<=120;i++)c.lineTo(w*i/120,h*depthAt(b,i/120))
 for(let i=120;i>=0;i--)c.lineTo(w*i/120,b.stripe?h*lowerAt(b,i/120):0)
 c.closePath();c.fill()
 for(const side of b.stripe?[true,false]:[false]){
  const at=side?lowerAt:depthAt
  c.beginPath()
  for(let i=0;i<=120;i++)c.lineTo(w*i/120,h*at(b,i/120))
  c.strokeStyle=side===second?'#812d56':'#97858b';c.lineWidth=3;c.stroke()
  for(let i=0;i<7;i++){
   const u=.08+.14*i
   c.beginPath();c.arc(u*w,at(b,u)*h,side===second&&i===index?14:9,0,Math.PI*2)
   c.fillStyle=side===second&&i===index?'#812d56':'#fff';c.fill();c.stroke()
  }
 }
}
function previewGradient(g){
 const a=$('grad-preview'),c=a.getContext('2d'),w=a.width,h=a.height
 const pixels=c.createImageData(w,h)
 flowPixels(pixels.data,w,h,g);c.putImageData(pixels,0,0)
 const f=g.flow
 if(!f)return
 c.beginPath();c.ellipse(f.x*w/100,f.y*h/100,f.rx*w/100,f.ry*h/100,0,0,2*Math.PI)
 c.strokeStyle='#603e4d';c.lineWidth=3;c.stroke()
 c.setLineDash([8,8]);c.strokeStyle='#ffffff';c.stroke();c.setLineDash([])
}
function drag(el,move,finish){
 let active=null
 const act=(e,first)=>{
  const rect=el.getBoundingClientRect()
  move(clamp((e.clientX-rect.left)/rect.width,0,1),clamp((e.clientY-rect.top)/rect.height,0,1),first)
 }
 el.onpointerdown=e=>{
  if(active!==null||!e.isPrimary)return
  e.preventDefault();el.setPointerCapture(e.pointerId);active=e.pointerId
  act(e,true)
 }
 el.onpointermove=e=>{if(e.pointerId===active)act(e,false)}
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===active){active=null;finish()}}
}
export function boundaryPanel({box,list,read,apply,finish}){
 if(!box.insertAdjacentHTML)return ()=>{}
 $('pm-bandEdit').insertAdjacentHTML('beforebegin',edges)
 $('pm-tools').insertAdjacentHTML('beforeend',gradients)
 const panels=Array.from($('pm-tools').children)
 for(const el of panels)el.addEventListener('toggle',()=>{
  if(!el.open)return
  for(const other of panels)if(other!==el)other.open=false
  refresh()
 })
 let index=3,second=false,stop=1
 const run=(field,patch,key='')=>{
  const changes=[]
  for(const k of list()){
   const result=patch(read(k)?.[field])
   if(result!==undefined)changes.push([k,{[field]:result}])
  }
  if(changes.length)apply(changes,key?field+key+changes.map(x=>x[0]).join(''):'')
 }
 const edge=(fn,key)=>run('band',b=>b?.curve?fn(b):undefined,key)
 const grad=(fn,key)=>run('gradient',g=>g?fn(g):undefined,key)
 const move=value=>edge(b=>!second||b.stripe?movePoint(b,second,index,value):undefined,'point'+second+index)
 $('edge-normal').onclick=()=>run('band',b=>{
  if(!b)return {...defaultBand(),fill:'color'}
  const {curve,stripe,lineWidth,lineColor,...base}=b
  return stripe?{...base,ink:'all',fill:'color'}:base
 })
 $('edge-wave').onclick=()=>run('band',b=>b?.curve&&!b.stripe?b:waveBand(b||{}))
 $('edge-stripe').onclick=()=>run('band',b=>b?.stripe?b:stripeBand(b||{}))
 $('edge-base').onchange=e=>edge(b=>b.stripe?{...b,fill:e.target.checked?'keep':'color'}:undefined)
 $('edge-first').onclick=()=>{second=false;finish();refresh()}
 $('edge-second').onclick=()=>{second=true;finish();refresh()}
 $('edge-index').onchange=e=>{index=+e.target.value;finish();refresh()}
 $('edge-depth').oninput=e=>move(+e.target.value)
 $('edge-color').oninput=e=>edge(b=>({...b,lineColor:e.target.value}),'lineColor')
 $('edge-width').oninput=e=>edge(b=>({...b,lineWidth:+e.target.value}),'lineWidth')
 drag($('edge-preview'),(x,y,first)=>{
  if(first){
   index=clamp(Math.round((x-.08)/.14),0,6)
   const b=list().map(k=>read(k)?.band).find(v=>v?.curve)
   if(!b)return
   if(b.stripe)second=Math.abs(b.stripe[index]-100*y)<Math.abs(b.curve[index]-100*y)
   refresh()
  }
  move(Math.round(y*100))
 },finish)
 $('grad-new').onclick=()=>run('gradient',g=>({...(g||newGradient()),flow:null}))
 $('grad-marble').onclick=()=>run('gradient',g=>({...(g||newGradient()),flow:g?.flow||newFlow()}))
 $('grad-reset').onclick=()=>grad(()=>null)
 $('grad-stop').onchange=e=>{stop=+e.target.value;finish();refresh()}
 $('grad-add').onclick=()=>{
  let nextIndex
  grad(g=>{
   const next=splitStop(g)
   if(next!==g)nextIndex??=next.stops.findIndex(s=>!g.stops.includes(s))
   return next
  })
  if(nextIndex!=null){stop=nextIndex;refresh()}
 }
 $('grad-delete').onclick=()=>grad(g=>g.stops.length<=3?g:{...g,stops:g.stops.filter((_,i)=>i!==stop)})
 $('grad-angle').oninput=e=>grad(g=>({...g,angle:+e.target.value}),'angle')
 for(const name of ['at','color','width','opacity'])$('grad-'+name).oninput=e=>grad(g=>
  g.stops[stop]?changeStop(g,stop,name,name==='color'?e.target.value:+e.target.value):undefined,name+stop)
 const flowKeys=['x','y','rx','ry','twist','wave']
 const changeFlow=(patch,key)=>grad(g=>g.flow?{...g,flow:{...g.flow,...patch}}:undefined,key)
 for(const name of flowKeys)$('grad-'+name).oninput=e=>changeFlow({[name]:+e.target.value},name)
 drag($('grad-preview'),(u,v)=>changeFlow({x:Math.round(100*u),y:Math.round(100*v)},'flow'),finish)

 function refresh(){
  const active=list().map(read).filter(Boolean)
  const b=active.find(s=>s.band)?.band,g=active.find(s=>s.gradient)?.gradient
  pressed('edge-normal',b&&!b.curve);pressed('edge-wave',b?.curve&&!b.stripe);pressed('edge-stripe',b?.stripe)
  $('edge-edit').hidden=!b?.curve
  $('pm-band').querySelector('[data-field="fill"]').parentElement.hidden=!!b?.stripe
  for(const name of ['bow','depth','tilt'])$('pattern-'+name).parentElement.hidden=!!b?.curve
  $('pattern-color').parentElement.querySelector('label').textContent=b?.stripe?'帯の色':'先端の色'
  for(const zone of box.querySelectorAll('select[data-field=zone],select[data-field=ink]')){
   zone.options[1].textContent=b?.stripe?'帯の内側':'先端だけ'
   zone.options[2].textContent=b?.stripe?'帯の外側':'根元側だけ'
  }
  if(b?.curve){
   const summary=$('pm-band').querySelector('summary span')
   if(summary.textContent!=='指ごとに異なる')summary.textContent=b.stripe?'透明な両端':'7点の波'
   if(!b.stripe)second=false
   $('edge-sides').hidden=!b.stripe
   $('edge-base').checked=b.fill==='keep'
   pressed('edge-first',!second);pressed('edge-second',second)
   show('edge-index',index)
   const slider=$('edge-depth')
   slider.min=second?b.curve[index]+2:0
   slider.max=!second&&b.stripe?b.stripe[index]-2:100
   show('edge-depth',(second?b.stripe:b.curve)[index])
   show('edge-color',b.lineColor);show('edge-width',b.lineWidth)
   if($('pm-band').open)previewEdge(b,second,index)
  }
  const mixed=active.some(s=>JSON.stringify(s.gradient??null)!==JSON.stringify(g??null))
  $('pm-gradient').querySelector('summary span').textContent=mixed?'指ごとに異なる':g?g.stops.length+'色'+(g.flow?'・渦':''):''
  pressed('grad-new',g&&!g.flow);pressed('grad-marble',g?.flow)
  $('grad-edit').hidden=!g
  if(g){
   stop=Math.min(stop,g.stops.length-1)
   for(const opt of $('grad-stop').options)opt.disabled=opt.hidden=+opt.value>=g.stops.length
   show('grad-stop',stop)
   $('grad-at').min=(g.stops[stop-1]?.at??-1)+1
   $('grad-at').max=(g.stops[stop+1]?.at??101)-1
   for(const name of ['at','color','width','opacity'])show('grad-'+name,g.stops[stop][name])
   show('grad-angle',g.angle)
   $('grad-add').disabled=g.stops.length>=6
   $('grad-delete').disabled=g.stops.length<=3
   $('grad-flow').hidden=!g.flow
   $('grad-cover').hidden=!active.some(s=>s.gradient&&s.band?.stripe&&s.band.fill==='color')
   $('grad-preview').style.pointerEvents=g.flow?'auto':'none'
   if(g.flow)for(const name of flowKeys)show('grad-'+name,g.flow[name])
   if($('pm-gradient').open)previewGradient(g)
  }
 }
 return refresh
}
