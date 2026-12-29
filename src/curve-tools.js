import {threadControls} from './thread-controls.js'
import {maxCurves,paintCurves,removeCurve,resolveCurves} from './curves.mjs'
const names={stroke:'線',area:'塗りつぶし',flow:'にじみ',dots:'点の列',ring:'輪・斑点',mask:'範囲',clear:'透明窓'}
const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x))
const clone=o=>JSON.parse(JSON.stringify(o))
export function curveTools(ctx){
 const root=ctx.root
 root.innerHTML=`
 <div class="toolrow"><select name="lines" aria-label="編集する線"></select><button data-add>追加</button><button data-copy>複製</button><button data-remove>削除</button></div>
 <small data-curve-count></small>
 <div class="drawing-grid"><canvas width="480" height="660" aria-label="なぞって描く。丸い点を動かして形を変える"></canvas>
 <div class="drawing-nav"><select name="kind" aria-label="線の種類"></select>
 <button data-draw>なぞる</button><button data-fork>枝を足す</button>
 <button data-plus>点を足す</button><button data-minus>点を除く</button>
 <label>色 <input type="color" data-prop="color"></label>
 </div></div>
 <p data-help></p>
 <div class="toolrow"><label><input type="checkbox" data-prop="closed"> 閉じる</label>
 <label><input type="checkbox" data-prop="fade"> 先をぼかす</label>
 <label><input type="checkbox" data-prop="hide"> 隠す</label></div>
 <div class="toolrow" data-outline><label><input type="checkbox" data-prop="borderDots"> 縁に点を並べる</label></div>
 <details><summary>別の指と位置をそろえる</summary>
 <p>選んだ点を目印にします。同じ作品を編集中は他の指にも表示されます。</p>
 <div class="toolrow"><button data-guide>目印にする</button><button data-snap>高さを合わせる</button><button data-hideguide>目印を消す</button></div></details>
 <div data-sliders></div>
 <details><summary>色の変化と縁取り</summary><div class="toolrow">
 <label>終点の色 <input data-prop="endColor" type="color"></label><button data-flat>単色に戻す</button>
 <label>縁の色 <input data-prop="rimColor" type="color"></label></div><div data-rim></div></details>
 <details data-section><summary>この形で切り抜く</summary>
 <p>囲った範囲に柄を残します。線を動かすと柄の見える部分も変わります。</p>
 <div class="toolrow"><select data-prop="clip" aria-label="切り抜く対象">
 <option value="none">指定なし</option><option value="weave">格子・織り</option><option value="ink">筆跡</option>
 <option value="both">格子と筆跡</option><option value="marks">自由に描いた線と面</option></select>
 <label><input type="checkbox" data-prop="invert">外側を残す</label></div></details>
 <details><summary>位置・大きさ・重ね順</summary><div data-position></div>
 <div class="toolrow"><button data-back>奥へ</button><button data-front>手前へ</button><button data-unlink>枝を外す</button></div></details>`
 const threads=threadControls(ctx)
 const $=s=>root.querySelector(s),sel=$('[name=lines]'),kind=$('[name=kind]'),pad=$('canvas')
 for(const [key,n] of Object.entries(names))kind.add(new Option(n,key))
 let i=0,k=0,drag=null,draw=true,model=null,tint=null,stamp=null,draft='stroke',ratio=1
 const list=()=>ctx.read().curves||[],selected=()=>list()[i]
 const fresh=type=>({kind:type,color:tint||ctx.color(),points:[],width:type==='flow'?22:4,smooth:72,soft:type==='flow'?85:0,opacity:100,space:12,clip:type==='mask'?'weave':'none',...(type==='ring'?{vary:72,rim:1.1}:{})})
 function change(v,label='線を調整'){
  if(!ctx.commit({curves:v},label))refresh()
 }
 function patch(v){const l=list().slice();if(!l[i])return;l[i]={...l[i],...v};change(l)}
 function add(q){
  if(list().length>=maxCurves){ctx.notify('この爪には32本まで追加できます');return}
  i=list().length;k=0;draw=false
  change([...list(),q],'線を追加')
 }
 function step(dir){
  const l=list(),j=i+dir
  if(j<0||j>=l.length)return
  const swap=n=>n===i?j:n===j?i:n
  const out=l.map((_,m)=>{
   const v=l[swap(m)]
   return v.parent==null?v:{...v,parent:swap(v.parent)}
  })
  if(out.some((c,m)=>c.parent>=m)){ctx.notify('親の線を枝より奥にしてください');return}
  i=j;change(out,'重ね順')
 }
 $('[data-back]').onclick=()=>step(-1);$('[data-front]').onclick=()=>step(1)
 $('[data-unlink]').onclick=()=>{
  const p=resolveCurves(list(),ratio)[i].nodes[0],{parent,at,...item}=selected()
  const l=list().slice();l[i]={...item,points:[[clamp(p[0],-60,160),clamp(p[1]*ratio,-60,160),p[2]],...item.points.slice(1)]};change(l,'枝を外す')
 }
 $('[data-guide]').onclick=()=>{
  const [x,y]=resolveCurves(list(),ratio)[i].nodes[k]
  ctx.mark([x,y*ratio]);refresh()
 }
 $('[data-hideguide]').onclick=()=>{ctx.mark(null);refresh()}
 $('[data-snap]').onclick=()=>{
  const p=clone(selected().points)
  p[k][1]=clamp(ctx.guide()[1],-60,160);patch({points:p})
 }
 $('[data-add]').onclick=()=>{draft=kind.value;i=list().length;k=0;draw=true;refresh()}
 $('[data-remove]').onclick=()=>{const l=removeCurve(list(),i,ratio);i=Math.max(0,i-1);k=0;change(l,'線を削除')}
 $('[data-copy]').onclick=()=>{const q=clone(selected());q.points=q.points.map(([x,y,w])=>[clamp(x+4,-55,155),y,w]);add(q)}
 $('[data-flat]').onclick=()=>patch({endColor:null,fade:false})
 $('[data-draw]').onclick=()=>{draw=!draw;refresh()}
 $('[data-fork]').onclick=()=>{
  const q=selected(),r=resolveCurves(list(),ratio)[i]
  const [x,y]=r.path[Math.floor(r.path.length/2)]
  add({...fresh('flow'),color:q.color,width:Math.max(.5,(q.width||4)*.7),soft:q.soft??45,parent:i,at:50,fade:true,
   points:[[clamp(x),clamp(y*ratio),95],[clamp(x+(x<50?21:-21)),clamp(y*ratio+9),68],[clamp(x+(x<50?36:-36)),clamp(y*ratio-10),15]]})
 }
 $('[data-plus]').onclick=()=>{
  const p=selected().points.slice(),z=Math.min(k,p.length-2)
  if(p.length>=48){ctx.notify('点は48個までです');return}
  p.splice(z+1,0,p[z].map((x,j)=>(x+p[z+1][j])/2));k=z+1;patch({points:p})
 }
 $('[data-minus]').onclick=()=>{const p=selected().points.slice();p.splice(k,1);k=Math.max(0,k-1);patch({points:p})}
 sel.onchange=()=>{i=+sel.value;draw=i===list().length;k=0;refresh()}
 kind.onchange=()=>{
  draft=kind.value
  if(!selected()){refresh();return}
  const q=fresh(draft)
  patch({kind:draft,width:q.width,soft:q.soft,clip:q.clip,rim:q.rim||0,vary:q.vary||0})
 }
 const fields=[
  ['width','太さ',.2,60,4,.1],['local','点の太さ',0,300,100],
  ['at','枝の付け根',0,100,50],['smooth','丸み',0,100,72],['soft','にじみ',0,100,0],
  ['bias','にじむ向き',-100,100,0],['opacity','濃さ',0,100,100],
  ['space','間隔',1,70,12],['vary','大きさの差',0,100,0],['scatter','散らす幅',0,30,0],
  ['spacingEnd','末端の間隔 %',20,300,100],['offset','列のずれ',-18,18,0,.5],
  ['dotSize','縁の粒径',.2,24,4,.1],['fill','輪の中の色 %',0,100,0],['gap','輪の切れ目 %',0,95,0],
  ['start','向き',-180,180,0],['rim','縁の太さ',0,14,0,.1],['dx','横に移動',-80,80,0],['dy','縦に移動',-80,80,0],['zoom','拡大・縮小',20,200,100]]
 function tweak(q,key,value){
  if(key==='local')q.points[k][2]=value
  else if(['dx','dy','zoom'].includes(key)){
   const cx=q.points.reduce((s,x)=>s+x[0],0)/q.points.length,cy=q.points.reduce((s,x)=>s+x[1],0)/q.points.length
   const scale=key==='zoom'?value/100:1
   q.points=q.points.map(([x,y,w])=>[clamp(cx+(x-cx)*scale+(key==='dx'?value:0),-50,150),clamp(cy+(y-cy)*scale+(key==='dy'?value:0),-50,150),w])
  }else q[key]=value
 }
 for(const [key,label,min,max,fallback,step=1] of fields){
  const wrap=document.createElement('label')
  wrap.className='curve-slider'
  wrap.innerHTML=label+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-range="'+key+'"><output></output>'
  $(key==='rim'?'[data-rim]':['dx','dy','zoom'].includes(key)?'[data-position]':'[data-sliders]').append(wrap)
  const slider=wrap.querySelector('input')
  slider.oninput=()=>{
   if(!selected())return
   wrap.lastChild.textContent=slider.value
   const q=clone(selected());tweak(q,key,+slider.value);paint(q)
  }
  slider.onchange=()=>{if(selected()){const q=clone(selected());tweak(q,key,+slider.value);patch(q)}}
 }
 for(const el of root.querySelectorAll('[data-prop]')){
  el.onchange=()=>{
   const val=el.type==='checkbox'?el.checked:el.value
   if(el.dataset.prop==='color')tint=val
   if(selected())patch({[el.dataset.prop]:val})
  }
 }
 function paint(temp){
  const g=pad.getContext('2d'),w=pad.width,h=pad.height
  g.clearRect(0,0,w,h)
  if(model)g.drawImage(model,0,0,w,h)
  const l=list().slice();if(temp)l[i]=temp
  paintCurves(g,l,ratio)
  if(ctx.guide()){
   const [x,y]=ctx.guide()
   g.save();g.beginPath();g.moveTo(x*w/100,0);g.lineTo(x*w/100,h)
   g.moveTo(0,y*h/100);g.lineTo(w,y*h/100)
   g.strokeStyle='white';g.lineWidth=4;g.stroke();g.lineWidth=2;g.setLineDash([6,6]);g.strokeStyle='#125855';g.stroke();g.restore()
  }
  if(!l[i])return
  const r=resolveCurves(l,ratio)[i],xy=([x,y])=>[x*w/100,y*ratio*h/100]
  if(l[i].kind==='mask'||l[i].hide){
   g.save();g.strokeStyle='#104e4e';g.lineWidth=4;g.setLineDash([9,7]);g.beginPath()
   for(const p of r.path)g.lineTo(...xy(p))
   g.stroke();g.restore()
  }
  if(!draw)r.nodes.forEach((p,j)=>{
   g.beginPath();g.arc(...xy(p),j===k?13:8,0,Math.PI*2)
   g.fillStyle=j===k?'#0f6769':'#fff';g.fill()
   g.strokeStyle=j===k?'#fff':'#25494a';g.lineWidth=3;g.stroke()
  })
 }
 function pos(e){
  const b=pad.getBoundingClientRect()
  return [clamp((e.clientX-b.left)*100/b.width),clamp((e.clientY-b.top)*100/b.height),100]
 }
 pad.onpointerdown=e=>{
  if(drag||!e.isPrimary||e.button!==0)return
  const v=selected(),p=pos(e)
  if(draw||!v)drag={id:e.pointerId,sketch:true,q:{...(v?clone(v):fresh(draft)),points:[p,p]}}
  else{
   let dist=Infinity
   resolveCurves(list(),ratio)[i].nodes.forEach(([x,y],j)=>{
    const d=Math.hypot((x-p[0])*pad.clientWidth,(y*ratio-p[1])*pad.clientHeight)/100
    if(d<dist){k=j;dist=d}
   })
   if(!k&&v.parent!=null){ctx.notify('根元は「枝の付け根」で移動できます');return}
   drag={id:e.pointerId,q:clone(v)}
  }
  pad.setPointerCapture(e.pointerId);paint()
 }
 pad.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const p=pos(e),q=drag.q,pts=q.points
  if(drag.sketch){
   const a=pts.at(-2)
   pts[pts.length-1]=p
   if(Math.hypot(a[0]-p[0],a[1]-p[1])>6&&pts.length<48)pts.push(p)
  }else pts[k]=[p[0],p[1],pts[k][2]]
  paint(q)
 }
 pad.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const {q,sketch}=drag;drag=null
  if(sketch){
   const p=q.points
   if(p.length>2&&p.at(-1)===p.at(-2))p.pop()
   if(p.length<3&&Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])<1){paint();ctx.notify('指を滑らせて線を描きます');return}
   draw=false;k=0
  }
  if(!selected())add(q)
  else if(JSON.stringify(q)===JSON.stringify(selected()))refresh()
  else patch(q)
 }
 pad.onpointercancel=pad.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;refresh()}}
 function refresh(){
  const l=list()
  if(l!==stamp){if(stamp===null||i>l.length)i=Math.max(0,l.length-1);stamp=l;draw=!l[i]}
  const q=selected(),item=q||fresh(draft)
  if(!q)draw=true
  if(q)k=Math.min(k,q.points.length-1)
  ratio=ctx.aspect()
  if(model)model.width=0
  model=ctx.paintBase()
  sel.replaceChildren(...l.map((v,j)=>new Option((j+1)+'　'+names[v.kind]+(v.hide?'（非表示）':''),j)),new Option('新しい線',l.length))
  sel.value=i;kind.value=item.kind
  for(const el of root.querySelectorAll('button:not([data-add]),input, [data-prop=clip]'))el.disabled=!q
  $('[data-prop=color]').disabled=false
  $('[data-snap]').disabled=!q||!ctx.guide()||!k&&q.parent!=null
  $('[data-hideguide]').disabled=!ctx.guide()
  $('[data-back]').disabled=!i||!q;$('[data-front]').disabled=i>=l.length-1
  $('[data-curve-count]').textContent='線 '+l.length+' / '+maxCurves+'本　点 '+(q?.points.length||0)+' / 48点　'+(q?'選んだ線の調整はすぐに反映されます。':'なぞって指を離すと線を追加します。')
  $('[data-plus]').disabled=!q||q.points.length>=48
  $('[data-add]').disabled=l.length>=maxCurves
  for(const selector of ['[data-copy]','[data-fork]'])$(selector).disabled=!q||l.length>=maxCurves
  $('[data-minus]').disabled=!q||q.points.length<=2||!k&&q.parent!=null
  $('[data-unlink]').hidden=q?.parent==null
  $('[data-draw]').textContent=draw?(q?'点を動かす':'なぞる'):'描き直す'
  $('[data-help]').textContent=draw?'枠内を指でなぞります。上が爪先です。':'丸を動かして線を直します。選んだ点は '+(k+1)+' 番目です。'
  for(const el of root.querySelectorAll('[data-prop]')){
   const key=el.dataset.prop
   if(el.type==='checkbox')el.checked=!!item[key]
   else el.value=item[key]||(key==='clip'?'none':item.color)
  }
  for(const [key,,, ,fallback] of fields){
   const el=$('[data-range='+key+']'),v=key==='local'?item.points[k]?.[2]:item[key]
   el.value=v??fallback;el.nextSibling.textContent=el.value
   const plain=['area','mask','clear'].includes(item.kind),dots=['dots','ring'].includes(item.kind)||plain&&item.borderDots
   $('[data-outline]').hidden=!plain
   el.parentNode.hidden=key==='at'?item.parent==null:['space','vary','scatter','spacingEnd','offset'].includes(key)?!dots:
    key==='dotSize'?!(plain&&item.borderDots):['fill','gap','start'].includes(key)?item.kind!=='ring':['soft','bias'].includes(key)?dots||plain:['width','local'].includes(key)?plain:false
  }
  $('[data-section]').open=['mask','clear'].includes(item.kind)||!!item.clip&&item.clip!=='none'
  threads();paint()
 }
 return refresh
}
