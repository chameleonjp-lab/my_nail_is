import {weaveGrid,cellColour,paintCell} from './weave.mjs'
import {inZone,ornaments} from './band.mjs'
import {types} from './jewels.js'
import {intersections,nearest,anchorPart} from './lattice.mjs'

const palette={a:'#54766d',b:'#f5debf'}
const defaults=w=>({...palette,marks:{},...w.cells})

export function latticePanel({box,list,read,apply,finish,aspect}){
 const host=box.querySelector?.('#pm-weaveEdit')
 if(!host)return ()=>{}
 host.insertAdjacentHTML('beforeend',`
  <details id="pm-lattice">
   <summary>区画の色・石の連動<span id="lattice-state"></span></summary>
   <button type="button" style="width:100%;margin:4px auto" id="lattice-diamond">両方の線を45°にして、ひし形にする</button>
   <div class="pm-choice" aria-label="区画の塗り方">
    <button type="button" id="lattice-off">塗りなし</button>
    <button type="button" id="lattice-alternate">2色交互</button>
    <button type="button" id="lattice-custom">個別に塗る</button>
   </div>
   <div id="lattice-colours">
    <div class="pm-row"><label>色A <input type="color" id="lattice-a"></label><label>色B <input type="color" id="lattice-b"></label></div>
   </div>
   <p id="lattice-group" class="pm-note">区画をタップしたり、石を連動したりするときは、指を1本だけ選んでください。</p>
   <div id="lattice-one">
    <div class="pm-choice">
     <button type="button" id="lattice-paint">区画を塗る</button>
     <button type="button" id="lattice-stone">石を連動</button>
    </div>
    <div id="lattice-swatches" class="pm-choice">
     <button type="button" id="lattice-use-a">色A</button>
     <button type="button" id="lattice-use-b">色B</button>
     <button type="button" id="lattice-use-clear">塗りを消す</button>
    </div>
    <div id="lattice-single" class="pm-row">
     <button type="button" id="lattice-use-free" aria-pressed="false">この色で1区画ずつ</button>
     <input id="lattice-free" type="color" value="#b45274" aria-label="1区画に使う色">
    </div>
    <div id="lattice-parts">
     <label class="pm-row">立体パーツ<select id="lattice-part"></select></label>
     <div class="pm-choice">
      <button type="button" id="lattice-pin">近くの交点へ</button>
      <button type="button" id="lattice-unpin">連動を外す</button>
     </div>
    </div>
    <p class="pm-note" id="lattice-hint" aria-live="polite"></p>
    <div id="lattice-chart" style="max-height:285px;overflow:auto;margin:0 auto 10px">
     <canvas id="lattice-map" aria-label="格子の区画と交点の選択図" style="display:block;width:224px;margin:auto;cursor:crosshair;background:#f2e7e4;max-width:100%;height:auto;touch-action:pan-y"></canvas>
    </div>
   </div>
  </details>`)
 const get=k=>host.querySelector('#lattice-'+k),details=host.querySelector('#pm-lattice')
 const container=host.closest('details')
 const map=get('map'),part=get('part'),pressed=(key,on)=>get(key).setAttribute('aria-pressed',String(on))
 let tool='stone',brush='a',points=[]
 const selected=()=>list().filter(k=>read(k)?.weave)
 const single=()=>list().length===1?selected()[0]:undefined
 function change(f,key=''){
  const edits=selected().map(k=>[k,{weave:f(read(k).weave)}])
  if(!key)finish()
  if(edits.length)apply(edits,key?key+'-'+list().join(''):'')
 }
 get('diamond').onclick=()=>change(w=>({...w,
  x:{...w.x,angle:45,width:w.x.width||1},
  y:{...w.y,angle:45,width:w.y.width||1,spacing:w.x.spacing}
 }))
 for(const mode of ['off','alternate','custom']){
  get(mode).onclick=()=>{
   tool=mode==='off'?'stone':'paint'
   change(w=>({...w,cells:{...defaults(w),mode}}))
   refresh()
  }
 }
 for(const k of ['a','b']){
  get(k).oninput=e=>change(w=>({...w,cells:{...defaults(w),[k]:e.target.value}}),'cell-'+k)
 }
 for(const k of ['a','b','clear','free'])get('use-'+k).onclick=()=>{brush=k;refresh()}
 get('free').oninput=()=>{brush='free';refresh()}
 for(const k of ['paint','stone'])get(k).onclick=()=>{tool=k;refresh()}
 function link(target){
  const k=single()
  if(k==null||!part.value)return
  const {parts}=read(k),i=+part.value
  if(!parts?.[i]||parts[i].over!=null)return
  const p=target&&nearest(points,target,aspect(k))
  if(target&&!p)return
  finish();apply([[k,{parts:anchorPart(parts,i,p)}]],'')
 }
 get('pin').onclick=()=>{
  const k=single()
  if(k!=null&&part.value)link(read(k).parts[+part.value])
 }
 get('unpin').onclick=()=>link(null)
 part.onchange=()=>{finish();refresh()}
 map.onclick=e=>{
  const k=single()
  if(k==null)return
  const s=read(k),w=s.weave,g=weaveGrid(w,aspect(k))
  if(!g)return
  const r=map.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
  if(w.zone!=='all'&&s.band&&!inZone({...s.band,ink:w.zone},u,v)){
   get('hint').textContent='格子が見える範囲をタップしてください。';return
  }
  if(tool==='stone'){link({u,v});return}
  const old=defaults(w),cells=paintCell(old,g,u,v,brush==='free'?get('free').value:brush)
  if(cells===old)return
  change(w=>({...w,cells}))
  const pos=g.at(u,v),colour=cellColour(cells,Math.floor(pos.x),Math.floor(pos.y))
  get('hint').textContent=colour?'選んだ区画を '+colour+' にしました。':'選んだ区画の色を消しました。'
 }
 function draw(s,ratio){
  const w=448,h=Math.round(w/ratio)
  if(map.width!==w||map.height!==h){map.width=w;map.height=h}
  const c=map.getContext('2d')
  c.clearRect(0,0,w,h)
  ornaments(c,{weave:s.weave,band:s.band&&{...s.band,dots:false}},ratio)
  if(tool!=='stone')return
  const circle=(p,r,fill,line)=>{
   c.beginPath();c.arc(p.u*w,p.v*h,r,0,2*Math.PI)
   c.fillStyle=fill;c.fill();c.lineWidth=3;c.strokeStyle=line;c.stroke()
  }
  for(const p of points)circle(p,6,'#fff','#512739')
  for(const [i,p] of (s.parts||[]).entries())if(p.over==null&&i!==+part.value)circle(p,10,p.color,'#564442')
  const chosen=s.parts?.[+part.value]
  if(chosen){
   circle(chosen,16,'#fff','#912348')
   circle(chosen,10,chosen.color,'#fff')
  }
 }
 function refresh(){
  const nails=selected()
  if(!nails.length)return
  const s=read(nails[0]),w=s.weave,cells=defaults(w),mode=cells.mode||'off',one=list().length===1
  const mixed=nails.some(k=>(read(k).weave.cells?.mode||'off')!==mode)
  const count=nails.reduce((n,k)=>n+(read(k).parts?.filter(p=>p.lattice).length||0),0)
  get('state').textContent=mixed?'指ごとに異なる':count?count+'個連動':mode==='alternate'?'2色交互':mode==='custom'?'個別':''
  if(!details.open||!container.open)return
  for(const m of ['alternate','custom','off'])pressed(m,!mixed&&m===mode)
  for(const k of ['a','b'])if(get(k).value!==cells[k])get(k).value=cells[k]
  get('colours').hidden=mixed||mode==='off'
  get('one').hidden=!one
  get('group').hidden=one
  if(!one)return
  if(mode==='off')tool='stone'
  get('paint').disabled=mode==='off'
  const paint=tool==='paint'
  pressed('stone',!paint);pressed('paint',paint)
  get('swatches').hidden=get('single').hidden=!paint;get('parts').hidden=paint
  for(const k of ['a','b','clear','free'])pressed('use-'+k,k===brush)
  const options=(s.parts||[]).flatMap((p,i)=>p.over!=null?[]:[[i,(i+1)+'　'+types[p.kind]+(p.lattice?'・連動中':'')]])
  const keys=JSON.stringify(options)
  if(part.dataset.options!==keys){
   const active=part.value
   part.replaceChildren(...options.map(([i,t])=>new Option(t,String(i))))
   if(options.some(([i])=>String(i)===active))part.value=active
   part.dataset.options=keys
  }
  const ratio=aspect(nails[0]),grid=weaveGrid(w,ratio),chosen=s.parts?.[+part.value]
  points=paint?[]:intersections(s,ratio)
  part.disabled=!options.length
  get('pin').disabled=!points.length||!chosen
  get('unpin').disabled=!chosen?.lattice
  get('hint').textContent=!grid?'縦と横の線幅を0より大きくし、線が交わる傾きにしてください。':
   paint?(brush==='free'?'図をタップしてその区画だけ塗ります。色A・Bを変えてもこの色は残ります。':'図の区画をタップ。色は格子に合わせて動きます。'):
   !chosen?'先に「立体パーツ」で飾りを置いてください。':
   !points.length?'柄の範囲内に交点がありません。線の間隔や範囲を変えてください。':
   '赤い枠が選んだ飾りです。白い交点をタップすると連動します。飾りを手で動かすと連動が外れます。'
  get('chart').hidden=!grid||(!paint&&!chosen)
  if(!get('chart').hidden)draw(s,ratio)
 }
 details.ontoggle=refresh
 container.addEventListener('toggle',refresh)
 return refresh
}
