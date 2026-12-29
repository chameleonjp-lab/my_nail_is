import {planSetting,settingFixed} from './setting-plan.mjs'
import {settingSurface} from './setting-surface.mjs'
import {types,collision,partOutline} from './jewels.js'

const commands={
 edge:'爪の縁に並べる',path:'描いた線に並べる',line:'直線に並べる',
 halo:'飾りを粒で囲む',wire:'飾りに沿う金線',seat:'丸枠に合う粒を載せる',fill:'すき間を埋める',frame:'枠に真珠・石を載せる',
 bezel:'石に金属の縁をつける',move:'1個を移動',lock:'位置を固定・解除',space:'粒の間隔を整える'
}
const needsPart=['halo','wire','seat','bezel','lock','move']
const aim=['line','frame','move']
const fields={
 kind:'edge path line halo fill frame seat',color:'edge path line halo fill frame seat wire',
 size:'edge path line halo fill frame wire',gap:'edge path line halo fill move space frame',
 count:'edge path line halo fill',inset:'edge path line halo fill frame move space wire',
 depth:'edge path line halo fill frame seat bezel',follow:'halo wire',vary:'fill path',
 endSize:'fill path',endGap:'fill path',endDepth:'fill path',
 lockCount:'lock',trim:'frame',rowGap:'fill',zone:'fill',minSize:'fill',side:'edge',angle:'line halo',rim:'bezel frame',bezel:'bezel',
 index:needsPart.join(' '),x:aim.join(' '),y:aim.join(' ')
}
export function settingTools(ctx){
 const {root}=ctx
 const create=(tag,parent,txt)=>{
  const node=document.createElement(tag)
  if(txt)node.textContent=txt
  parent.append(node)
  return node
 }
 function row(){
  const node=create('div',root);node.className='toolrow'
  return node
 }
 function button(parent,title,fn){
  const b=create('button',parent,title);b.type='button';b.onclick=fn
  return b
 }
 const form={},labels={}
 function field(parent,key,text,init,values){
  const label=labels[key]=create('label',parent,text+' ')
  const select=values&&!Array.isArray(values)
  const ui=form[key]=create(select?'select':'input',label)
  ui.name='setting-'+key
  if(select)for(const [k,v] of Object.entries(values))ui.add(new Option(v,k))
  else if(!values)ui.type='color'
  else{
   ui.type='number';ui.min=values[0];ui.max=values[1];ui.step=values[2]||'any'
   ui.style.width='5em'
  }
  ui.value=init
  return ui
 }
 const top=row()
 field(top,'mode','配置','edge',commands)
 field(top,'side','縁','root',{root:'根元',tip:'先端',left:'左',right:'右',all:'一周'})
 field(top,'zone','範囲','all',{all:'全面',tip:'先端',root:'根元',left:'左',right:'右',polygon:'図で囲む'})
 field(top,'index','対象',-1,{})
 field(top,'follow','輪郭','circle',{circle:'丸い列',outside:'外側に沿う',inside:'枠の内側'})
 const material=row()
 field(material,'kind','種類',0,{0:'真珠',1:'丸ビーズ',2:'石',6:'スタッズ'})
 field(material,'color','粒の色','#fff1d8')
 const takeColor=button(material,'今の色',()=>{form.color.value=ctx.color();reset()})
 field(material,'rim','枠の色','#dcaa54')
 field(material,'bezel','枠の太さ %',80,[0,100])
 const sizes=row()
 field(sizes,'size','直径 mm',1,[.3,12])
 field(sizes,'minSize','最小 mm',.5,[.3,12])
 field(sizes,'gap','間隔 mm',.08,[0,4])
 field(sizes,'inset','余白 mm',.12,[0,6])
 field(sizes,'count','個数',32,[1,160,1])
 field(sizes,'angle','角度 °',0,[-360,360])
 field(sizes,'depth','高さ %',100,[25,155])
 field(sizes,'vary','変化','off',{off:'一定',on:'端で変える'})
 const extra=row()
 field(extra,'endSize','端の直径 mm',.6,[.3,12])
 field(extra,'endGap','端の間隔 mm',.15,[0,4])
 field(extra,'endDepth','端の高さ %',65,[25,155])
 field(sizes,'rowGap','列の追加間隔 mm',0,[0,4])
 field(sizes,'trim','縁の粒 mm',0,[0,4])
 field(sizes,'lockCount','連続して選ぶ数',1,[1,160,1])
 const coords=row()
 field(coords,'x','左から %',50,[0,100])
 field(coords,'y','先から %',50,[0,100])
 const undoPoint=button(coords,'1点戻す',()=>{points.pop();reset()})
 const clearPoints=button(coords,'線を消す',()=>{points=[];reset()})
 const guide=create('p',root)
 const canvas=create('canvas',root)
 canvas.setAttribute('aria-label','配置図。上が先端です。')
 canvas.width=560;canvas.height=360
 canvas.style.cssText='display:block;width:min(100%,280px);height:auto;margin:4px auto;touch-action:manipulation;background:#faf5f3;border-radius:12px'
 const c=canvas.getContext('2d')
 const status=create('p',root);status.setAttribute('role','status')
 const changes=create('details',root)
 create('summary',changes,'直径・移動距離・隣の粒までの間隔')
 const report=create('div',changes)
 const actions=row()
 button(actions,'配置を試す',preview)
 const apply=button(actions,'この配置を反映',accept);apply.className='primary';apply.disabled=true
 const cancel=button(actions,'案を消す',()=>reset())
 let current=[],geometry,surface,points=[],proposal=null,key='',transform,selection
 const mode=()=>form.mode.value
 const signature=()=>JSON.stringify([ctx.selected(),ctx.spec().W,ctx.spec().L,ctx.read().parts||[],ctx.read().curves||[]])
 const ready=()=>geometry===ctx.geometry()&&key===signature()
 const usesPath=()=>mode()==='path'||mode()==='fill'&&form.zone.value==='polygon'
 const check=parts=>ctx.check?ctx.check(parts):collision(geometry,parts)
 const show=(node,yes)=>{node.style.display=yes?'':'none'}
 function reset(message=''){
  proposal=null;apply.disabled=true;cancel.disabled=true
  const m=mode(),select=needsPart.includes(m),p=current[+form.index.value]
  for(const [name,modes] of Object.entries(fields))show(labels[name],modes.split(' ').includes(m))
  show(changes,false)
  show(extra,['fill','path'].includes(m)&&form.vary.value==='on')
  const noCircle=m==='wire'
  form.follow.options[0].disabled=noCircle
  if(noCircle&&form.follow.value==='circle')form.follow.value='outside'
  labels.size.firstChild.textContent=noCircle?'線幅 mm ':'直径 mm '
  for(const node of [material,sizes,coords])show(node,Array.from(node.querySelectorAll('label')).some(el=>el.style.display!=='none')||node===coords&&usesPath())
  show(undoPoint,usesPath());show(clearPoints,usesPath())
  show(takeColor,labels.color.style.display!=='none')
  for(const o of form.kind.options)o.disabled=['frame','seat'].includes(m)&&![0,2].includes(+o.value)
  if(form.kind.selectedOptions[0]?.disabled)form.kind.value='0'
  labels.count.firstChild.textContent=m==='line'?'個数 ':'上限個数 '
  const help={
   edge:'今の爪の形に沿って並べます。',line:'図をタップして列の中心を決めます。1粒だけでも置けます。',
   halo:'星や角石も「外側に沿う」で輪郭に沿って並べられます。',
   wire:'飾りに沿って線を描きます。反映後は「線と柄」で直せます。',
   seat:'空の丸枠を選びます。枠に届く直径の粒を中心に載せます。',
   frame:'図で中心を選びます。外枠は粒より約14%大きくなります。縁の粒は0でなし、0.3〜4 mmで一周に並びます。',
   fill:'中心から大粒を置き、空いた場所を最小径までの粒で埋めます。「端で変える」で外側の直径・間隔・高さを指定できます。',
   bezel:'カット石を選んで縁の色と太さを決めます。',
   move:'対象を選び、移動先を図でタップします。',
   lock:'対象から番号順にまとめて固定できます。「粒の間隔を整える」では動きません。ほかの画面では動かせます。',
   space:'真珠や石を大きい順に、必要な分だけ動かします。固定した粒と土台はそのままです。'
  }
  guide.textContent=(usesPath()?(m==='path'?'図を順に2点以上タップして列を描きます。':'図を順に3点以上タップして範囲を囲みます。')+'現在 '+points.length+' / 32 点。':help[m])+' 図の上が爪先です。'
  status.textContent=message||(select&&!p?'先に飾りを置いてください。':m==='lock'?(p.settingLocked?'この粒の固定を解除します。':'この粒の位置を固定します。'):'配置図では粒の位置と直径を確認できます。')
  draw()
 }
 function draw(){
  c.clearRect(0,0,560,360)
  if(!surface)return
  const [l,t,r,b]=surface.bounds
  const scale=Math.min(510/(r-l),324/(b-t)),x=280-(r+l)*scale/2,y=180-(b+t)*scale/2
  transform=(X,Y)=>[(X-x)/scale,(Y-y)/scale]
  c.save();c.translate(x,y);c.scale(scale,scale)
  const path=(nodes,close=false)=>{
   c.beginPath();nodes.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b))
   if(close)c.closePath()
  }
  c.strokeStyle='#bf8d83';c.lineWidth=2/scale;c.fillStyle='#f3d7cc'
  path(surface.edge,true);c.fill();c.stroke()
  const list=proposal?.parts||current
  for(const change of proposal?.changes||[])if(change.distance>.001){
   c.strokeStyle='#d4384c';c.lineWidth=3/scale
   c.beginPath();c.arc(...change.from,change.size/2,0,2*Math.PI);c.stroke()
   path([change.from,change.to]);c.stroke()
  }
  list.forEach((p,i)=>{
   const q=surface.xy([p.u,p.v])
   if(!q)return
   const chosen=needsPart.includes(mode())&&i===+form.index.value
   const updated=p!==current[i]
   const shape=[3,4,5,7,8,9].includes(p.kind)?partOutline(p)[0]:null
   if(shape?.edge){
    const a=(p.angle||0)*Math.PI/180,C=Math.cos(a),S=Math.sin(a)
    const outline=points=>{
     points.forEach(([u,v],j)=>{
      const x=q[0]+p.size*(C*u+S*v),y=q[1]+p.size*(S*u-C*v)
      if(j)c.lineTo(x,y)
      else c.moveTo(x,y)
     })
     c.closePath()
    }
    c.beginPath();outline(shape.edge)
    if(shape.hole)outline(shape.hole)
   }else{c.beginPath();c.arc(...q,p.size/2,0,2*Math.PI)}
   c.fillStyle=p.color;c.fill('evenodd')
   c.strokeStyle=chosen?'#aa1e4a':updated?'#066860':p.settingLocked?'#422376':'#8b7878'
   c.lineWidth=(chosen?5:updated||p.settingLocked?3:1.5)/scale;c.stroke()
   if(p.form3d?.bezel){
    c.strokeStyle=p.form3d.rim;c.lineWidth=p.size*p.form3d.bezel/1100;c.stroke()
   }
  })
  if(proposal?.wire){
   path(proposal.wire.map(p=>surface.xy(p)),true)
   c.strokeStyle=form.color.value;c.lineWidth=+form.size.value;c.stroke()
  }
  const marks=usesPath()?points:aim.includes(mode())?[[+form.x.value/100,+form.y.value/100]]:[]
  const coords=marks.map(p=>surface.xy(p)).filter(Boolean)
  path(coords,mode()==='fill');c.strokeStyle='#5b2d62';c.lineWidth=2/scale;c.stroke()
  for(const q of coords){c.beginPath();c.arc(...q,5/scale,0,2*Math.PI);c.fillStyle='#5b2d62';c.fill()}
  c.restore()
 }
 function preview(){
  if(!ready())refresh()
  if(!surface)return reset('爪を選び直してください。')
  const options={mode:mode(),points}
  for(const [k,el] of Object.entries(form)){
   if(labels[k].style.display==='none'||labels[k].parentNode.style.display==='none')continue
   if(el.type==='number'&&(!el.value||!el.validity.valid))
    return reset(labels[k].firstChild.textContent+'は '+el.min+'〜'+el.max+' で入力してください。')
   options[k]=el.type==='number'||k==='kind'||k==='index'?Number(el.value):el.value
  }
  if(aim.includes(mode()))options.center=[options.x/100,options.y/100]
  if(options.minSize>options.size||options.minSize>options.endSize)
   return reset('最小の粒は中心と端のどちらの直径も超えないようにしてください。')
  if(mode()==='wire')options.gap=0
  const result=planSetting({parts:current,curves:ctx.read().curves,spec:ctx.spec(),surface,check},options)
  if(result.error)return reset(result.error)
  proposal=result;apply.disabled=false;cancel.disabled=false
  const {added,moved,edited,shift,rejected,small}=result
  if(result.changes?.length){
   show(changes,true);report.replaceChildren()
   create('p',report,'図の赤い輪は移動前です。間隔は上から見た直径をもとにした目安です。')
   for(const p of result.changes)create('div',report,(p.index+1)+'番　直径 '+p.size.toFixed(2)+'　移動 '+p.distance.toFixed(2)+'　間隔 '+(p.gap==null?'—':p.gap.toFixed(2))+' mm')
  }
  status.textContent=[result.wire&&'輪郭線を追加',added&&added+'個追加'+(small?'（うち小粒'+small+'個）':''),moved&&moved+'個移動（最大'+shift.toFixed(2)+' mm）',
   edited&&(mode()==='lock'?edited+'個の'+(current[options.index].settingLocked?'固定を解除':'位置を固定'):'金属の縁を変更'),rejected&&rejected+'か所は空きがなく省略'].filter(Boolean).join('、')+'。まだ反映していません。'
  draw()
 }
 function accept(){
  if(!proposal)return
  if(!ready()){refresh();return reset('爪が変わりました。もう一度配置を試してください。')}
  const warning=check(proposal.parts)
  if(warning)return reset(warning)
  const ok=ctx.commit(proposal.curves?{curves:proposal.curves}:{parts:proposal.parts},commands[mode()])
  refresh();reset(ok?'配置を反映しました。':'配置を反映できませんでした。')
 }
 canvas.onclick=e=>{
  if(!ready())refresh()
  if(!surface)return
  const rect=canvas.getBoundingClientRect()
  const q=transform((e.clientX-rect.left)*560/rect.width,(e.clientY-rect.top)*360/rect.height)
  const uv=surface.uv(q)
  if(!uv)return reset('爪の内側を選んでください。')
  if(usesPath()){
   if(points.length>=32)return reset('32点まで選べます。')
   points.push(uv)
  }else if(aim.includes(mode())){
   form.x.value=(uv[0]*100).toFixed(2);form.y.value=(uv[1]*100).toFixed(2)
  }else if(needsPart.includes(mode())){
   let d=Infinity
   current.forEach((p,i)=>{
    const [x,y]=surface.xy([p.u,p.v])||[]
    const r=Math.hypot(x-q[0],y-q[1])
    if(r<d){form.index.value=i;d=r}
   })
  }
  reset()
 }
 for(const el of Object.values(form))el.oninput=el.onchange=()=>reset()
 function refresh(){
  if(ready())return
  const next=ctx.selected(),prev=selection===next?+form.index.value:Math.max(0,next)
  if(selection!==next)points=[]
  selection=next;key=signature();geometry=ctx.geometry();current=ctx.read().parts||[]
  surface=settingSurface(ctx.spec(),geometry)
  form.index.replaceChildren(...current.map((p,i)=>new Option((i+1)+' '+types[p.kind]+' '+p.size.toFixed(2)+'mm'+(settingFixed(current,i)?' 固定':''),i)))
  if(!current.length)form.index.add(new Option('未配置',-1))
  form.index.value=current[prev]?prev:current.length?0:-1
  reset()
 }
 return refresh
}
