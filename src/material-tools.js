import {newMaterial,fields,refinements,materials,shapes,layerLimit,region,coverage,validMaterials,sat} from './material-layers.mjs'

// The pad represents the UV rectangle, tip at the top. Keep the drag local
// until release so one gesture creates just one undo entry.
function locator(container,m,width,length,single,move){
 const pad=document.createElement('canvas')
 pad.width=108;pad.height=154
 pad.style.cssText='width:99px;height:141px;touch-action:none;border-radius:12px;cursor:crosshair'
 pad.setAttribute('aria-label','範囲の中心を動かす。上が爪先です')
 const c=pad.getContext('2d'),w=pad.width,h=pad.height
 const draw=()=>{
  const distance=region(single?{...m,shape:'oval',rx:.5*m.size/width,ry:.5*m.size/length,softness:.12}:m,length/width),p=c.createImageData(w,h)
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
   const a=coverage(distance((i+.5)/w,(j+.5)/h),m.softness)
   p.data[k]=241-115*a;p.data[k+1]=235-129*a;p.data[k+2]=236-73*a;p.data[k+3]=255
  }
  c.putImageData(p,0,0)
  const x=w*(m.flip?1-m.x:m.x),y=h*m.y
  c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fillStyle='white';c.fill()
  c.strokeStyle='#3d183e';c.lineWidth=2;c.stroke()
 }
 const xy=e=>{
  const r=pad.getBoundingClientRect()
  const x=sat((e.clientX-r.left)/r.width)
  m.x=Number((m.flip?1-x:x).toFixed(3))
  m.y=Number(sat((e.clientY-r.top)/r.height).toFixed(3));draw()
 }
 let active=null,initial
 pad.onpointerdown=e=>{
  if(active!==null)return
  initial={x:m.x,y:m.y};active=e.pointerId;pad.setPointerCapture(active);xy(e)
 }
 pad.onpointermove=e=>{if(e.pointerId===active)xy(e)}
 pad.onpointerup=e=>{if(e.pointerId===active){active=null;xy(e);move()}}
 pad.onlostpointercapture=pad.onpointercancel=e=>{
  if(e.pointerId===active){active=null;Object.assign(m,initial);draw()}
 }
 container.append(pad);draw()
 return draw
}

export function materialTools(ctx){
 const {root,read,notify,commit}=ctx
 let active=-1,kind='foil'
 function render(){
  const nail=read(),original=nail?.materials,layers=original||[]
  if(active<0||active>=layers.length)active=layers.length-1
  root.replaceChildren()
  function item(parent,tag,label='',cls=''){
   const el=document.createElement(tag);el.textContent=label;el.className=cls;parent.append(el);return el
  }
  const row=(parent=root)=>item(parent,'div','','toolrow')
  const button=(r,label,run,style='')=>{
   const b=item(r,'button',label,style);b.type='button';b.onclick=run;return b
  }
  const menu=(parent,label,choices,value,onChange)=>{
   const el=item(parent,'select');el.setAttribute('aria-label',label)
   for(const [key,title] of Object.entries(choices))item(el,'option',title).value=key
   el.value=String(value);el.onchange=()=>onChange(el.value)
   return el
  }
  const save=(next,index,label)=>{
   if(next.length>layerLimit)return notify('素材は1本につき24層までです')
   if(!validMaterials(next))return notify('素材の値を確認してください')
   // Do not move an in-progress edit to a different nail.
   if(read()!==nail||nail?.materials!==original)return render()
   const previous=active
   active=index
   if(commit({materials:next},label)===false)active=previous
   if(top.parentNode===root)render()
  }
  item(root,'small','素材 '+layers.length+' / '+layerLimit+'層　立体の模様とは別に重ねられます。')
  const top=row()
  menu(top,'加える素材',materials,kind,v=>kind=v)
  button(top,'素材を追加',()=>{
   const layer=newMaterial(kind,{seed:1+Math.floor(Math.random()*65535)})
   save([...layers,layer],layers.length,materials[kind]+'を追加')
  },'primary').disabled=layers.length>=layerLimit
  if(!layers.length){
   item(root,'p','箔を埋めたり、光の帯やジェルのしずくを重ねたりできます。')
   return
  }
  const m={...layers[active]},grain=['foil','glitter'].includes(m.kind)
  const single=grain&&m.count===1,full=m.shape==='all'&&!single
  const edit=(label='素材を調整')=>save(layers.map((e,i)=>i===active?m:e),active,label)
  const controls=row()
  menu(controls,'調整する素材',layers.map((l,i)=>(i+1)+'・'+materials[l.kind]),active,i=>{active=Number(i);render()})
  button(controls,'複製',()=>save([...layers,m],layers.length,'素材を複製')).disabled=layers.length>=layerLimit
  button(controls,'削除',()=>save(layers.filter((_,i)=>i!==active),Math.max(0,active-1),'素材を削除'))
  if(layers.length>1){
   const swap=offset=>{
    const index=active+offset,next=layers.slice()
    next[active]=layers[index];next[index]=m;save(next,index,'素材の順番を変更')
   }
   button(controls,'前へ',()=>swap(-1)).disabled=active===0
   button(controls,'後ろへ',()=>swap(1)).disabled=active===layers.length-1
   item(root,'small','同じ深さの粒どうし、または光・金属・偏光どうしは、後に置くほど上に重なります。')
  }
  let preview=()=>{}
  const slider=(parent,key,title,step=.01,suffix='')=>{
   const label=item(parent,'label',title+' ')
   label.style.cssText='display:flex;align-items:center;gap:6px;min-height:39px;font-size:13px'
   const input=item(label,'input'),value=item(label,'output')
   const [lo,hi,initial]=fields[key]||refinements[key]
   input.type='range';input.min=lo;input.max=hi;input.step=step
   input.setAttribute('aria-label',title)
   input.style.cssText='min-width:50px;width:0;flex:1'
   const flipped=key==='x'&&m.flip
   input.value=flipped?1-m[key]:m[key]??(key==='roundness'?m.softness:initial);value.textContent=input.value+suffix
   input.oninput=()=>{
    m[key]=flipped?Number((1-input.valueAsNumber).toFixed(3)):input.valueAsNumber
    value.textContent=input.value+suffix;preview()
   }
   input.onchange=()=>edit()
  }
  const shape=row()
  if(!single)menu(shape,'範囲の形',shapes,m.shape,v=>{m.shape=v;edit()})
  if(grain)button(shape,single?'散らす':'1粒ずつ置く',()=>{m.count=single?newMaterial(m.kind).count:1;edit()})
  if(!full){
   const holder=row(),p=ctx.spec()||{}
   preview=locator(holder,m,p.W||10,p.L||15,single,()=>edit('素材を移動'))
   const right=item(holder,'div')
   right.style.cssText='flex:1;min-width:126px'
   item(right,'small',single?'点を動かして配置。上が爪先です。':'範囲を指で移動。上が爪先です。')
   slider(right,'x','左右',.001);slider(right,'y','上下',.001)
   if(!single){slider(root,'rx','横の広さ');slider(root,'ry','縦の広さ')}
   if(!single||m.kind==='foil')slider(root,'angle','角度',1,'°')
   if(!single&&['wave','arc'].includes(m.shape))slider(root,'curve','曲がり')
   if(!single&&['wave','arc','ring','frame'].includes(m.shape))slider(root,'width','線の幅')
   if(!single)slider(root,'softness',grain?'外側をまばらに':'ぼかし')
  }
  slider(root,'strength',m.kind==='clear'?'透け具合':'強さ')
  if(m.kind==='gel'||m.kind==='metal'){
   slider(root,'rise','高さ',.01,' mm')
   slider(root,'roundness','縁の丸み')
  }
  if(m.kind==='gel')slider(root,'reflect','映り込み')
  if(m.kind==='gel'||m.kind==='clear')return
  const colors=row()
  for(const key of single&&m.kind==='glitter'?['color']:['color','color2']){
   const label=item(colors,'label',key==='color'?'主色 ':single?'縁の色 ':grain?'混ぜる色 ':'外側 ')
   const input=item(label,'input');input.type='color';input.value=m[key]
   input.onchange=()=>{m[key]=input.value;edit()}
  }
  button(colors,'選択色を主色に',()=>{m.color=ctx.color();edit()})
  slider(root,'iridescence','角度で変わる色')
  if(grain){
   const r=row()
   menu(r,'粒の深さ',['表面','浅く埋める','深く埋める'],m.depth,v=>{m.depth=Number(v);edit()})
   button(r,single?'光り方を変える':'散らし直す',()=>{m.seed=m.seed%65535+1;edit()})
   slider(root,'size','粒の大きさ',.01,' mm')
   if(!single){
    slider(root,'count','粒の数',1);slider(root,'spread','粒のばらつき')
    slider(root,'grainMix','小粒から大粒へ')
   }else if(m.kind==='foil'){
    slider(root,'aspect','片の縦横比');slider(root,'cut','角の切り方');slider(root,'tilt','光を返す傾き')
    slider(root,'rim','片に沿う縁の幅',.01,' mm')
    if(m.rim)slider(root,'rimRise','縁の高さ',.01,' mm')
   }
  }else{
   slider(root,'mute','下の光を抑える')
   slider(root,'phase','偏光の角度',1,'°')
   slider(root,'lightAngle','光源の向き',1,'°')
   slider(root,'lightWidth','映る光の幅')
   if(m.kind==='metal')slider(root,'roughness','表面の粗さ')
  }
 }
 return render
}
