import {triangleAt} from './contact.mjs'
import {decorateNail,seat,nestle,onPart,phantom,defaults,types,swatch,palette,colorFor} from './jewels.js'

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
export function rack({$,list,buttons,on,items,save,mesh,redraw,note,undoNote,clash,span,ready,under}){
 let selected=-1,style={kind:0,color:colorFor(0),size:defaults[0],angle:0},preview=null
 // The sample on the nail: what the next part will be, where it will sit.
 let ghost=null,shown=null,home=null
 const node=i=>mesh().children.find(o=>o.userData.jewel&&o.userData.index===i)
 const free=(p,limit=4,from=0)=>nestle(mesh().geometry,[...items(),p],items().length,span(),limit,from)
 function sample(){
  if(!mesh())return
  if(!ready()||selected>=0){phantom(mesh(),null);shown=null;return}
  if(!ghost){const p=free({...style,u:.5,v:.5},9);ghost=p?{u:p.u,v:p.v}:{u:.5,v:.5}}
  shown=phantom(mesh(),{...style,...ghost});redraw()
 }
 function refresh(){
  const parts=items()
  if(!parts[selected])selected=-1
  if(selected!==-1&&!preview)style={...parts[selected]}
  on('jTypes',style.kind);on('jPalette',palette.indexOf(style.color))
  $('jTitle').textContent=types[style.kind]+(selected<0?'':' '+(selected+1)+'/'+parts.length);$('partBar').hidden=selected<0
  $('jSize').value=style.size;$('jSizeOut').textContent=style.size.toFixed(1)+' mm'
  $('jAngle').value=style.angle;$('jAngleOut').textContent=style.angle+'°'
  $('jClear').disabled=!parts.length;$('jClear').textContent='全部外す'+(parts.length?'（'+parts.length+'個）':'')
  $('jRemove').disabled=$('jCopy').disabled=selected<0
  $('jPrevious').disabled=$('jNext').disabled=!parts.length
  sample()
 }
 function pick(i){selected=i;preview=null;refresh();redraw()}
 function replace(change,live=false){
  Object.assign(style,change)
  if(selected>=0){
   const next=items().slice()
   next[selected]={...next[selected],...change}
   if(live){
    preview=next
    const n=node(selected);if(n)seat(n,mesh().geometry,next[selected])
    redraw()
   }else{preview=null;save(next)}
  }
  refresh()
 }
 // The kind is chosen for the next part. What already sits on the nail stays.
 list('jTypes',types,k=>{selected=-1;preview=null;redraw();replace({kind:k,color:colorFor(k),size:defaults[k]})})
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
  const parts=items().filter((_,i)=>i!==selected);selected=-1;save(parts);refresh();undoNote(types[old.kind]+'を外しました')
 }
 $('jClear').onclick=()=>{const n=items().length;if(!n)return;selected=-1;save([]);refresh();undoNote('パーツを'+n+'個外しました')}
 lines.forEach(([name],i)=>$('jLine').add(new Option(name,i)))
 $('jRow').onclick=()=>{
  const g=mesh().geometry,at=g.attributes,size=style.size,placed=items(),added=[];let spots=[]
  const point=(u,v)=>{const h=triangleAt(at.position.array,at.uv.array,g.index.array,u,v);return h&&h.point.map(x=>x*1000)}
  const far=(p,gap)=>spots.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>=gap)
  const add=(u,v,gap)=>{const p=point(u,v);if(!p||!far(p,gap)||spots.length>=24)return;spots.push(p);added.push({kind:style.kind,color:style.color,size,angle:style.angle,u,v})}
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
  const p=items()[selected];if(!p)return
  // Look around the part for the nearest place where nothing touches.
  const [W,L]=span()
  for(let far=p.size*.5;far<p.size+7;far+=p.size*.04)for(const turn of [0,180,90,270,45,135,225,315]){
   const t=turn*Math.PI/180,q={...p,u:p.u+far*Math.cos(t)/W,v:p.v+far*Math.sin(t)/L}
   if(q.u<.06||q.u>.94||q.v<.05||q.v>.95||clash([...items(),q]))continue
   selected=items().length;save([...items(),q]);refresh();return
  }
  pick(-1);note('近くに空きがありません。見本を空いた所へ動かすと、同じ飾りを置けます')
 }
 for(const [name,key] of [['jSize','size'],['jAngle','angle']]){
  const slider=$(name)
  slider.oninput=()=>replace({[key]:+slider.value},true)
  slider.onchange=()=>{if(preview){const next=preview;preview=null;save(next);refresh()}}
 }
 function trace(str,ray,hit,e){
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
   str.parts=[...items(),{...style,u:hit.uv.x,v:hit.uv.y}]
   decorateNail(mesh(),str.parts);str.mark=true;redraw()
   return
  }
  if(str.moving==null||!hit||Math.hypot(e.clientX-str.start[0],e.clientY-str.start[1])<2)return
  str.parts??=items().slice()
  const i=str.moving,p=str.parts[i]
  const clamp=v=>Math.max(.003,Math.min(.997,v))
  const next={...p,u:clamp(hit.uv.x+str.du),v:clamp(hit.uv.y+str.dv)}
  const n=node(i)
  if(n&&seat(n,mesh().geometry,next)){str.parts[i]=next;str.mark=true;redraw()}
 }
 const far=(a,b)=>{const [W,L]=span();return Math.hypot((a.u-b.u)*W,(a.v-b.v)*L)}
 function put(){
  const old=items(),p=ghost&&free({...style,...ghost},1.5)
  if(!p||home&&far(ghost,home)>style.size*9){note('ここには空きがありません。見本を動かすか、サイズを小さくしてください');return}
  save([...old,p]);if(items().length===old.length)return
  // The sample steps aside, so that pressing again sets the next one right beside it.
  // They gather around the place that was aimed at, nearest first.
  home??={u:p.u,v:p.v,key:''}
  const key=[style.kind,style.size,style.angle].join(),near=home.key===key?Math.max(0,far(p,home)-style.size*.1):0;home.key=key
  selected=-1;const next=free({...p,u:home.u,v:home.v},9,near);ghost=next?{u:next.u,v:next.v}:{u:p.u,v:p.v};refresh()
 }
 return {trace,refresh,take,double,put,ghost:()=>shown&&ghost,sampleNode:()=>shown,aimAt(u,v){ghost={u,v};home=null;sample()},selection:()=>node(selected),reset(){selected=-1;preview=ghost=shown=home=null},
  finish(str){
   if(!str.mark){sample();return}
   // Put down on top of a neighbour, a part slides beside it.
   const i=str.moving,p=nestle(mesh().geometry,str.parts,i,span());if(p)str.parts[i]=p
   selected=i;save(str.parts);refresh()
  },
  cancel(str){decorateNail(mesh(),items());pick(str.prior??-1)}
 }
}
