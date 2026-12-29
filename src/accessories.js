import {settingTransform} from './ornament-group.mjs'
import {changePart,copyPair,removePart,rootOf,series,mountOffset} from './mounting.js'
import {reliefEditor} from './relief-controls.js'
import {triangleAt} from './contact.mjs'
import {decorateNail,seat,nestle,onPart,phantom,defaults,types,swatch,palette,colorFor,glass,isStone} from './jewels.js'

// Lines along which ornaments can be set in one go, as points of the nail.
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const outward=f=>[curve(60,t=>f(.5+t/2)),curve(60,t=>f(.5-t/2))]
const lines=[
 ['根元にそって',()=>outward(t=>[.1+.8*t,.935-.42*(t-.5)**2])],
 ['先端にそって',()=>outward(t=>[.08+.84*t,.085+.2*(t-.5)**2])],
 ['縦に1列',()=>[curve(80,t=>[.5,.92-.84*t])]],
 ['ぐるりと囲む',()=>[curve(200,t=>{const a=-2*Math.PI*t,x=Math.sin(a),y=Math.cos(a),e=v=>Math.sign(v)*Math.abs(v)**.6;return [.5+.41*e(x),.5+.42*e(y)]})]],
 ['全体に散らす',()=>null]
]
export function rack({$,list,buttons,on,items,save,mesh,redraw,note,undoNote,clash,span,ready,under,aimBar}){
 const relief=reliefEditor($,replace,note)
 let selected=-1,style={kind:0,color:colorFor(0),size:defaults[0],angle:0},preview=null
 // The sample on the nail: what the next part will be, where it will sit.
 let ghost=null,shown=null,home=null,stack=-1,host=null
 const cluster=document.createElement('details')
 cluster.id='jCluster';cluster.className='ar-block';cluster.hidden=true
 cluster.innerHTML='<summary>パーツを選ぶ・まとめて動かす</summary>'+
  '<div class="ar-controls"><select id="jPiece" aria-label="パーツを選ぶ"></select></div>'+
  '<p>色や大きさは選んだ1個だけ変えられます。下の操作では土台とその上の飾りが一緒に動きます。</p>'+
  '<div id="jGroup"></div><div class="ar-controls"><button id="jAllParts">すべて選ぶ</button><button id="jOnePart">選択を解除</button></div>'+
  '<div id="jSteps" class="ar-controls"><label>移動幅<select id="jNudge"><option value=".05">0.05 mm</option><option selected value=".15">0.15 mm</option><option value=".5">0.5 mm</option></select></label></div>'+
  '<div class="ar-controls" id="jSpace"></div>'
 $('jLineRow').before(cluster)
 let group=new Set(),priorList
 const label=(p,i)=>(i+1)+' '+types[p.kind]+(p.over!=null?'（土台 '+(p.over+1)+'）':'')
 const setGroup=indices=>{
  group=new Set(indices)
  for(const box of $('jGroup').querySelectorAll('input'))box.checked=group.has(+box.value)
 }
 $('jAllParts').onclick=()=>setGroup(items().flatMap((p,i)=>p.over==null?[i]:[]))
 $('jOnePart').onclick=()=>setGroup([])
 $('jPiece').onchange=e=>pick(+e.target.value)
 function groupUI(parts){
  cluster.hidden=!parts.length||stack>=0
  if(parts!==priorList){
   group=new Set([...group].filter(k=>parts[k]?.over==null&&parts[k]))
   priorList=parts
   $('jPiece').replaceChildren(new Option('選んでいる飾りを変更',-1),...parts.map((p,i)=>new Option(label(p,i),i)))
   $('jGroup').replaceChildren(...parts.flatMap((p,i)=>{
    if(p.over!=null)return []
    const box=document.createElement('input'),tag=document.createElement('label')
    box.type='checkbox';box.value=i;box.checked=group.has(i)
    box.onchange=()=>box.checked?group.add(i):group.delete(i)
    tag.append(box,label(p,i))
    return [tag]
   }))
  }
  $('jPiece').value=selected
 }
 function transform(key){
  if(!ready()||pending||stack>=0)return
  const source=items(),which=group.size?[...group]:[selected]
  const make=step=>settingTransform(source,which,key,span(),step)
  let result
  if(key==='copy'){
   const [w,h]=span()
   outer:for(let d=.5;d<Math.max(w,h);d+=.5)for(const sign of [1,-1])for(const t of [[d*sign,0],[0,d*sign]]){
    const attempt=make(t)
    if(!attempt.parts||clash(attempt.parts))continue
    result=attempt;break outer
   }
   if(!result){note('まとめて置ける空きがありません。位置やサイズを調整してください。');return}
  }else result=make(+$('jNudge').value)
  if(result.error){note(result.error);return}
  const error=clash(result.parts)
  if(error){note(error);return}
  if(JSON.stringify(result.parts)===JSON.stringify(source))return
  selected=result.indices[0];setGroup(result.indices)
  save(result.parts);refresh();undoNote('選んだ飾りの配置を変えました')
 }
 for(const [name,title,location='jSpace'] of [['left','左へ','jSteps'],['right','右へ','jSteps'],['up','上へ','jSteps'],['down','下へ','jSteps'],['center','中央へ'],['start','左端へ'],['end','右端へ'],['even','横に等間隔'],['vertical','縦に等間隔'],['circle','円周に沿う'],['mirror','左右反転'],['copy','まとめて複製']]){
  const el=document.createElement('button')
  el.textContent=title;el.type='button';el.onclick=()=>transform(name)
  $(location).append(el)
 }
 const upper=i=>items().findIndex(p=>p.over===i)
 const unstack=()=>{stack=-1;host=null}
 // A single placement and a complete row both use the same editable joints.
 let count=1,radius=0,start=0
 const mounted=()=>series(host,stack,style,count,radius,start)
 const controls=document.createElement('div')
 controls.id='jMountTools'
 controls.hidden=true
 const slider=(id,label,min,max,step)=>'<div class="line"><label for="'+id+'">'+label+'</label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"><output for="'+id+'"></output></div>'
 controls.innerHTML='<div class="line"><button type="button" id="jRim">縁に12個</button><button type="button" id="jSingle">1個ずつ</button><button type="button" id="jDetach">単独で置く</button></div>'+
  slider('jCount','個数',1,24,1)+slider('jRadius','中心から',0,50,.1)+slider('jStart','位置の角度',-180,180,1)
 $('jStackRow').before(controls)
 const fit=(base,n,r,kind=0)=>{
  const gap=2*r/100*base.size*Math.sin(Math.PI/n)
  // A square can present its full diagonal to the adjacent stone.
  return Math.floor(gap*10/(kind===3?Math.SQRT2:1))/10
 }
 function settings(){
  if(stack<0)return
  count=+$('jCount').value;radius=+$('jRadius').value;start=+$('jStart').value
  if(count>1&&!radius)radius=host.kind===7?44.8:35
  refresh()
 }
 $('jCount').oninput=settings
 for(const [id,key] of [['jRadius','radius'],['jStart','angle']]){
  const slider=$(id)
  slider.oninput=()=>{
   if(stack>=0){settings();return}
   const p=items()[selected]
   if(p?.over!=null)replace({mountAt:{radius:0,angle:0,...p.mountAt,[key]:+slider.value}},true)
  }
  slider.onchange=()=>commitPreview()
 }
 $('jRim').onclick=()=>{
  if(stack<0)return
  const r=host.kind===7?44.8:35,diameter=fit(host,12,r,style.kind)
  if(diameter<.5){note('12個並べるには土台を大きくしてください');return}
  count=12;radius=r;start=0
  style.size=Math.min(style.size,diameter)
  refresh()
 }
 $('jSingle').onclick=()=>{count=1;refresh()}
 const node=i=>mesh().children.find(o=>o.userData.jewel&&o.userData.index===i)
 const free=(p,limit=4,from=0)=>nestle(mesh().geometry,[...items(),p],items().length,span(),limit,from)
 // A proposed move belongs to the visible mesh only, not the design or its undo list.
 const shift=$('jShift')
 let pending=null
 function review(next,i,from,confirm,prior=selected,label=''){
  const nail=mesh(),warning=clash(next)
  if(warning){decorateNail(nail,items());pick(prior);note(warning);return}
  pending={nail,confirm,prior}
  selected=-1
  phantom(nail,null);decorateNail(nail,next);shown=node(i);redraw()
  const amount=far(from,next[i]).toFixed(2)
  $('jShiftText').textContent=label||'重なるため、約'+amount+' mmずらした位置を表示しています。'
  shift.showModal()
 }
 function settle(accept){
  if(!pending)return
  const {nail,confirm,prior}=pending
  pending=null;shift.close()
  if(mesh()!==nail)return
  shown=null
  if(accept&&ready())confirm()
  else {decorateNail(nail,items());pick(prior)}
  aimBar()
 }
 $('jShiftAccept').onclick=()=>settle(true)
 $('jShiftCancel').onclick=()=>settle(false)
 shift.oncancel=e=>{e.preventDefault();settle(false)}
 function sample(){
  if(pending)return
  if(!mesh())return
  if(!ready()||selected>=0){phantom(mesh(),null);shown=null;return}
  if(stack>=0){
   shown=null
   let missing=false
   mounted().forEach((p,k)=>{
    const child=phantom(mesh(),p,k>0)
    if(!child)missing=true
    else shown??=child
   })
   if(missing)$('jStackNote').textContent='土台に届かない飾りがあります。中心からの距離か角度を直してください。'
   redraw();return
  }
  if(!ghost){const p=free({...style,u:.5,v:.5},9);ghost=p?{u:p.u,v:p.v}:{u:.5,v:.5}}
  shown=phantom(mesh(),{...style,...ghost});redraw()
 }
 function refresh(){
  if(pending)return
  const parts=items()
  if(stack>=0&&parts[stack]!==host)unstack()
  if(!parts[selected])selected=-1
  groupUI(parts)
  if(selected!==-1&&!preview)style={...parts[selected]}
  // Never carry a pin or a joint into a fresh item made with the same style.
  delete style.over;delete style.mountAt;delete style.lattice
  relief.show(style)
  const child=parts[selected]?.over!=null,paired=selected>=0&&(child||upper(selected)>=0)
  $('jStackRow').hidden=selected<0&&stack<0
  $('jStack').hidden=stack>=0
  $('jStack').textContent=paired?'同じ土台に追加':'上に置く'
  $('jMount').hidden=$('jCancelMount').hidden=stack<0
  $('jPartner').hidden=!paired
  $('jPartner').textContent=child?'土台を選ぶ':'上を選ぶ'
  controls.hidden=stack<0&&!child
  $('jCount').parentElement.hidden=$('jRim').hidden=$('jSingle').hidden=stack<0
  $('jDetach').hidden=!child
  const spot=(preview||parts)[selected]?.mountAt
  for(const [id,v,unit] of [['jCount',count,'個'],['jRadius',child?spot?.radius??0:radius,'%'],['jStart',child?spot?.angle??0:start,'°']]){
   $(id).value=v;$(id).nextElementSibling.textContent=+v.toFixed(1)+unit
  }
  $('jMount').textContent=count===1?'重ねて固定':count+'個を固定'
  $('jStackNote').textContent=stack>=0?types[host.kind]+'に固定します。中心からの距離は土台のサイズに対する割合です。':
   paired?child?'「外す」でこの1個だけ外せます。ドラッグすると土台ごと動きます。':'移動・回転・複製・取り外しは上下まとめて行います。':''
  $('jRow').disabled=stack>=0
  $('jFine').hidden=style.kind>=18||!!style.form3d
  on('jFine',style.fine?1:0)
  $('jGlass').hidden=!isStone(style.kind)||style.form3d?.mode==='drop'
  const clarity=style.clarity??0
  on('jOpacity',clarity===0?0:clarity<.7?1:2)
  for(const [id,v] of [['jClarity',clarity],['jShine',style.shine??.7]]){
   $(id).value=Math.round(v*100);$(id+'Out').textContent=$(id).value+'%'
  }
  $('jColor').textContent=style.color
  $('jColor').style.borderColor=style.color
  on('jTypes',style.kind);on('jPalette',palette.indexOf(style.color))
  $('jTitle').textContent=(child?'上・':paired?'下・':'')+types[style.kind]+(selected<0?'':' '+(selected+1)+'/'+parts.length);$('partBar').hidden=selected<0
  $('jSize').value=style.size;$('jSizeOut').textContent=style.size.toFixed(1)+' mm'
  $('jAngle').value=style.angle;$('jAngleOut').textContent=style.angle+'°'
  $('jClear').disabled=!parts.length;$('jClear').textContent='全部外す'+(parts.length?'（'+parts.length+'個）':'')
  $('jRemove').disabled=$('jCopy').disabled=selected<0
  $('jPrevious').disabled=$('jNext').disabled=!parts.length
  sample()
 }
 function pick(i){unstack();selected=i;preview=null;refresh();redraw()}
 function movePair(parts,i){
  const root=rootOf(parts,i),base=node(root)
  if(!base||!seat(base,mesh().geometry,parts[root]))return false
  return parts.every((p,k)=>p.over!==root||!!node(k)&&seat(node(k),mesh().geometry,p,base))
 }
 $('jStack').onclick=()=>{
  if(selected<0)return
  stack=rootOf(items(),selected);host=items()[stack];selected=-1;preview=null
  const ring=host.kind===7,existing=items().filter(p=>p.over===stack)
  radius=ring?44.8:existing.length?35:0
  count=1
  const size=ring?Math.max(.5,Math.min(1,fit(host,12,radius))):Math.min(defaults[0],Math.max(.5,Math.round(host.size*(existing.length?1.8:4))/10))
  // Refilling a gap should start there, even if it was the first bead removed.
  start=0
  for(let k=0;k<12;k++){
   const angle=k>6?k*30-360:k*30
   const [x,y]=mountOffset({mountAt:{radius,angle}},host.size)
   if(existing.every(p=>{
    const [a,b]=mountOffset(p,host.size)
    return Math.hypot(x-a,y-b)>=(size+p.size)/2
   })){start=angle;break}
  }
  style={fine:!!host.fine,kind:0,size,color:colorFor(0),angle:host.angle??0}
  refresh()
 }
 $('jPartner').onclick=()=>pick(items()[selected]?.over??upper(selected))
 $('jCancelMount').onclick=()=>pick(stack)
 function fixOnTop(){
  if(stack<0||items()[stack]!==host)return
  const next=[...items(),...mounted()],warning=clash(next)
  if(warning){note(warning);return}
  unstack();selected=next.length-1;save(next);refresh()
 }
 $('jMount').onclick=fixOnTop
 $('jDetach').onclick=()=>{
  const i=selected,old=items()[i]
  if(old?.over==null)return
  const next=items().slice(),loose=next[i]={...old}
  delete loose.over;delete loose.mountAt
  const p=nestle(mesh().geometry,next,i,span(),9)
  if(!p){note('単独で置ける場所がありません。');return}
  next[i]=p
  review(next,i,old,()=>{selected=i;save(next);refresh()},i,'選んだ'+types[old.kind]+'の固定を外し、表示した場所に置きます。土台とほかの飾りは残ります。')
 }
 list('jFine',['標準','高精細'],k=>replace({fine:k===1}))
 list('jOpacity',['不透明','半透明','透明'],k=>replace({clarity:[0,.46,.82][k]}))
 function replace(change,live=false){
  Object.assign(style,change)
  if(selected>=0){
   const next=changePart(items(),selected,change)
   if(live){
    preview=next
    if('shine' in change||'clarity' in change){
     const n=node(selected);if(n)glass(n.children[0],next[selected])
    }else movePair(next,selected)
    redraw()
   }else{preview=null;save(next)}
  }
  refresh()
 }
 // The kind is chosen for the next part. What already sits on the nail stays.
 list('jTypes',types,k=>{
  selected=-1;preview=null;redraw()
  style={fine:!!style.fine,kind:k,color:colorFor(k),size:defaults[k],angle:style.angle}
  if(isStone(k))Object.assign(style,{clarity:0,shine:.7})
  refresh()
 })
 buttons('jTypes').forEach((b,k)=>{
   b.innerHTML=swatch(k,colorFor(k))+'<span>'+types[k]+'</span>'
   b.setAttribute('aria-label',types[k])
 })
 list('jPalette',['アイボリー','ゴールド','シルバー','ピンク','ルビー','紫','青緑','ネイビー'],k=>replace({color:palette[k]}))
 buttons('jPalette').forEach((b,i)=>{b.setAttribute('aria-label',b.textContent);b.style.backgroundColor=palette[i];b.textContent=''})
 $('jPrevious').onclick=()=>pick(selected<0?items().length-1:(selected-1+items().length)%items().length)
 $('jNext').onclick=()=>pick((selected+1)%items().length)
 $('jNew').onclick=()=>pick(-1)
 function take(){
  const old=items()[selected];if(!old)return
  const parts=removePart(items(),selected)
  if(items().length-parts.length>1&&!confirm('土台と固定した飾りの合計'+(items().length-parts.length)+'個を外しますか？'))return
  group.clear();selected=-1;save(parts);refresh();undoNote(types[old.kind]+'を外しました')
 }
 $('jClear').onclick=()=>{const n=items().length;if(!n||!confirm('この面のパーツを'+n+'個すべて外しますか？'))return;unstack();selected=-1;save([]);refresh();undoNote('パーツを'+n+'個外しました')}
 lines.forEach(([name],i)=>$('jLine').add(new Option(name,i)))
 $('jRow').onclick=()=>{
  const g=mesh().geometry,at=g.attributes,size=style.size,placed=items(),added=[];let spots=[]
  const point=(u,v)=>{const h=triangleAt(at.position.array,at.uv.array,g.index.array,u,v);return h&&h.point.map(x=>x*1000)}
  const far=(p,gap)=>spots.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>=gap)
  const add=(u,v,gap)=>{const p=point(u,v);if(!p||!far(p,gap)||spots.length>=24)return;spots.push(p);added.push({...style,over:undefined,u,v})}
  const paths=lines[+$('jLine').value][1](),room=+$('jGap').value
  const along=gap=>{spots=[];added.length=0;for(const path of paths)path.forEach(([u,v],i)=>{
   const [a,b]=path[Math.max(0,i-1)],n=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/.004))
   for(let k=1;k<=n;k++)add(a+(u-a)*k/n,b+(v-b)*k/n,size*gap)
  });return added.length}
  if(paths){
   const n=along(room)
   // What is left over at the end of a closed line is shared out between all of them.
   if(paths.length===1&&n>3&&Math.hypot(paths[0][0][0]-paths[0].at(-1)[0],paths[0][0][1]-paths[0].at(-1)[1])<.01){
    let low=room,high=room*(1+1/n);for(let i=0;i<5;i++){const mid=(low+high)/2;along(mid)>=n?low=mid:high=mid}
    along(low)
   }
  }
  else{let seed=17+placed.length;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;for(let i=0;i<260&&spots.length<10;i++)add(.12+.76*rnd(),.08+.84*rnd(),size*(.9+room))}
  // Usually all of them fit. Otherwise leave out those that would touch something.
  let next=[...placed,...added]
  if(clash(next)){next=placed.slice();for(const p of added)if(!clash([...next,p]))next.push(p)}
  const n=next.length-placed.length
  if(!n){note('置ける場所がありません。サイズを小さくするか、今あるパーツを外してください');return}
  selected=-1;save(next);refresh();undoNote(types[style.kind]+'を'+n+'個並べました')
 }
 function double(){
  const root=rootOf(items(),selected),p=items()[root];if(!p)return
  // Look around the part for the nearest place where nothing touches.
  const [W,L]=span()
  const children=items().filter(q=>q.over===root)
  const reach=Math.max(p.size/2,...children.map(q=>p.size*(q.mountAt?.radius||0)/100+q.size/2))
  let edge
  const placeCopy=next=>{selected=items().length;save(next);refresh()}
  for(let far=p.size*.5;far<p.size+7;far+=p.size*.04)for(const turn of [0,180,90,270,45,135,225,315]){
   const t=turn*Math.PI/180,q={...p,u:p.u+far*Math.cos(t)/W,v:p.v+far*Math.sin(t)/L}
   if(q.u<.06||q.u>.94||q.v<.05||q.v>.95)continue
   // A complete setting may be wider than its base. Prefer a position
   // inside the nail; retain the closest overhanging option as a fallback.
   const overhang=children.length&&Math.min(q.u*W,(1-q.u)*W,q.v*L,(1-q.v)*L)<reach
   if(overhang&&edge)continue
   const next=copyPair(items(),selected,q.u,q.v)
   if(clash(next))continue
   if(overhang){edge=next;continue}
   placeCopy(next);return
  }
  if(edge)return review(edge,items().length,p,()=>placeCopy(edge),selected,'爪の端からはみ出す可能性があります。表示した位置に複製しますか？')
  pick(-1);note('近くに空きがありません。見本を空いた所へ動かすと、同じ飾りを置けます')
 }
 function commitPreview(){
  if(preview){const next=preview;preview=null;save(next);refresh()}
 }
 for(const [name,key,scale=1] of [['jSize','size'],['jAngle','angle'],['jClarity','clarity',100],['jShine','shine',100]]){
  const slider=$(name)
  slider.oninput=()=>replace({[key]:+slider.value/scale},true)
  slider.onchange=commitPreview
 }
 function trace(str,ray,hit,e){
  if(stack>=0)return
  if(!str.start){
   str.start=[e.clientX,e.clientY]
   str.prior=selected
   const candidates=mesh().children.filter(node=>node.userData.jewel)
   const first=ray.intersectObjects(candidates,true)[0]
   let item=null
   if(first&&(!hit||first.distance<hit.distance))item=first.object
   while(item&&!item.userData.jewel)item=item.parent
   // The empty centre of a ring and the gaps between petals are part of its handle.
   if(!item&&hit){
    let best=Infinity
    for(const n of candidates){
     // A rim stone shares its base's nail coordinates. Its own ray hit, not
     // the centre handle of the base, is what selects that individual stone.
     if(items()[n.userData.index].mountAt?.radius)continue
     const center=n.getWorldPosition(hit.point.clone())
     const dx=(center.x-hit.point.x)*1000,dy=(center.y-hit.point.y)*1000
     const distance=Math.hypot(dx,dy)
     if(onPart(items()[n.userData.index],span(),hit.uv.x,hit.uv.y,under())&&distance<best){
      best=distance;item=n
     }
    }
   }
   if(item){
    pick(item.userData.index);str.moving=selected
    str.du=hit?style.u-hit.uv.x:0;str.dv=hit?style.v-hit.uv.y:0
    return
   }
   if(str.careful){selected=-1;preview=null;refresh();return 'sight'}
   if(!hit)return
   str.moving=items().length;str.du=str.dv=0;phantom(mesh(),null)
   str.parts=[...items(),{...style,over:undefined,u:hit.uv.x,v:hit.uv.y}]
   decorateNail(mesh(),str.parts);str.mark=true;redraw()
   return
  }
  if(str.moving==null||!hit||Math.hypot(e.clientX-str.start[0],e.clientY-str.start[1])<2)return
  str.parts??=items().slice()
  const i=str.moving,p=str.parts[i]
  const clamp=v=>Math.max(.003,Math.min(.997,v))
  const next={...p,u:clamp(hit.uv.x+str.du),v:clamp(hit.uv.y+str.dv)}
  const moved=changePart(str.parts,i,next)
  if(movePair(moved,i)){str.parts=moved;str.mark=true;redraw()}
 }
 const far=(a,b)=>{const [W,L]=span();return Math.hypot((a.u-b.u)*W,(a.v-b.v)*L)}
 function put(){
  if(pending)return
  if(stack>=0){fixOnTop();return}
  const old=items(),p=ghost&&free({...style,...ghost},1.5)
  if(!p||home&&far(ghost,home)>style.size*9){note('ここには空きがありません。見本を動かすか、サイズを小さくしてください');return}
  if(p.u!==ghost.u||p.v!==ghost.v)return review([...old,p],old.length,ghost,()=>place(old,p))
  place(old,p)
 }
 function place(old,p){
  save([...old,p]);if(items().length===old.length)return
  // The sample steps aside, so that pressing again sets the next one right beside it.
  // They gather around the place that was aimed at, nearest first.
  home??={u:p.u,v:p.v,key:''}
  const key=[style.kind,style.size,style.angle].join(),near=home.key===key?Math.max(0,far(p,home)-style.size*.1):0;home.key=key
  selected=-1;const next=free({...p,u:home.u,v:home.v},9,near);ghost=next?{u:next.u,v:next.v}:{u:p.u,v:p.v};refresh()
 }
 return {trace,refresh,take,double,put,color:()=>style.color,recolor:color=>replace({color}),ghost:()=>shown&&(host||ghost),sampleNode:()=>shown,aimAt(u,v){if(pending||stack>=0)return;ghost={u,v};home=null;sample()},selection:()=>node(selected),reset(){group.clear();priorList=null;if(pending){pending=null;shift.close()}unstack();selected=-1;preview=ghost=shown=home=null},
  finish(str){
   if(!str.mark){sample();return}
   const i=rootOf(str.parts,str.moving),from=str.parts[i],p=nestle(mesh().geometry,str.parts,i,span())
   const commit=parts=>{selected=str.moving;save(parts);refresh()}
   if(p&&p!==from){
    const next=changePart(str.parts,i,{u:p.u,v:p.v})
    return review(next,i,from,()=>commit(next),str.prior)
   }
   commit(str.parts)
  },
  cancel(str){decorateNail(mesh(),items());pick(str.prior??-1)}
 }
}
