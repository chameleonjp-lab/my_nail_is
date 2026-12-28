import {drawn,detail,projectedLine,members} from './relief.js'

// Use the same save path as size, colour and rotation. A drag commits once,
// so undo always restores the previous shape of just this component.
export function reliefEditor($,replace,note){
 const panel=$('reliefTools'),select=$('reliefMember'),pad=$('reliefPad')
 let part,kindShown=-1,index=0,count=0,pointer=null,trail=[]
 const sliders=['bend','base','width','turn','x','y']
 const fine=$('reliefFine')
 const full=document.createElement('label'),body=document.createElement('input')
 body.type='checkbox';body.id='reliefBody'
 full.append(body,' 全身')
 $('reliefRam').after(full)
 function setShape(change){
  if(part)replace({relief:{...part.relief,...change}})
 }
 fine.onchange=()=>setShape({fine:fine.checked})
 body.onchange=()=>{
  if(part?.form3d)replace({form3d:{...part.form3d,pose:body.checked?'side':'head'}})
  else setShape({body:body.checked})
 }
 $('reliefHorns').onchange=e=>setShape({horns:e.target.checked})
 $('reliefHornColor').onchange=e=>setShape({hornColor:e.target.value})
 for(const key of ['hornSize','sheer','petal']){
  const input=$('relief'+key[0].toUpperCase()+key.slice(1))
  input.oninput=()=>{input.nextElementSibling.textContent=input.value+'%'}
  input.onchange=()=>key==='petal'?update({sheer:+input.value}):setShape({[key]:+input.value})
 }
 function range(id,visible,value){
  const input=$(id)
  input.parentNode.hidden=!visible
  if(visible){input.value=value;input.oninput()}
 }
 const text=[
  i=>i===10?['高さ']:['端の反り','付け根'],
  i=>i===2?['隙間']:i===3?['高さ']:['輪の開き','持ち上げ'],
  i=>[i===0?'隙間':'起伏'],
  i=>i<2?['傾き','位置']:[['毛の凹凸','顔の厚さ','目の間隔','鼻の幅'][i-2]]
 ]
 function stroke(points,color,width){
  const c=pad.getContext('2d')
  c.strokeStyle=color;c.lineWidth=width;c.lineCap=c.lineJoin='round'
  c.beginPath()
  for(const [x,y] of points)c.lineTo(160+320*x,160-320*y)
  c.stroke()
 }
 function redraw(){
  pad.getContext('2d').clearRect(0,0,320,320)
  drawn(part).forEach((_,j)=>{
   const item=detail(part,count+j)
   stroke(projectedLine(item),item.color,640*(.008+.00034*item.width))
  })
  if(trail.length)stroke(trail,part.color,12)
 }
 function show(current){
  const kind=current.kind-18,labels=members[kind]
  panel.hidden=!labels
  if(!labels){part=null;kindShown=-1;return}
  if(kindShown!==kind){
   kindShown=kind
   index=0
   $('reliefDraw').open=current.kind===22
   $('reliefOverwrite').checked=current.kind===22&&!current.relief?.lines
  }
  part=current;count=labels.length
  const lines=drawn(part),options=[...labels,...lines.map((_,i)=>'描いた線 '+(i+1))]
  if(options.length!==select.length||select.options[0]?.text!==options[0]){
   select.replaceChildren(...options.map((name,i)=>new Option(name,i)))
  }
  index=Math.min(index,options.length-1);select.value=index
  const item=detail(part,index),line=index>=count
  const shape=part.relief??{}
  $('reliefDetail').hidden=kind===4
  fine.disabled=!!part.form3d
  fine.checked=!!shape.fine||fine.disabled
  $('reliefRam').hidden=full.hidden=kind!==3||!fine.checked
  body.checked=part.form3d?.pose?part.form3d.pose!=='head':!!shape.body
  $('reliefHorns').checked=!!shape.horns
  $('reliefHornColor').value=shape.hornColor??'#c9905c'
  range('reliefHornSize',kind===3&&fine.checked&&shape.horns,shape.hornSize??50)
  range('reliefSheer',kind===0&&fine.checked,shape.sheer??24)
  range('reliefPetal',kind===0&&fine.checked&&index<10,item.sheer)
  const titles=line?['','','太さ','向き','左右','上下']:text[kind](index)
  sliders.forEach((key,i)=>{
   const input=$('relief-'+key)
   input.parentNode.hidden=!titles[i]
   if(!titles[i])return
   input.labels[0].textContent=titles[i]
   input.value=item[key]
   input.oninput()
  })
  $('reliefFlip').hidden=!(kind===1&&index===2||kind===2&&index===0)
  $('reliefFlip').textContent=item.flip?'交差を元に戻す':'交差を逆にする'
  $('reliefColor').value=item.color
  $('reliefDelete').hidden=!line||options.length<2
  $('reliefRedraw').hidden=!line
  if(!line)$('reliefOverwrite').checked=false
  redraw()
 }
 function update(change){
  if(!part)return
  const relief={...part.relief}
  if(index<count){
   if(change)relief[index]={...relief[index],...change}
   else delete relief[index]
  }else{
   const lines=drawn(part).slice(),k=index-count
   lines[k]=change?{...lines[k],...change}:{points:lines[k].points}
   relief.lines=lines
  }
  replace({relief})
 }
 select.onchange=()=>{index=+select.value;show(part)}
 $('reliefColor').onchange=e=>update({color:e.target.value})
 $('reliefReset').onclick=()=>update(null)
 $('reliefFlip').onclick=()=>update({flip:!detail(part,index).flip})
 $('reliefDelete').onclick=()=>{
  const lines=drawn(part).filter((_,k)=>k!==index-count)
  index=Math.max(0,index-1)
  replace({relief:{...part.relief,lines}})
 }
 for(const key of sliders){
  const input=$('relief-'+key)
  input.oninput=()=>{input.nextElementSibling.textContent=input.value+(key==='turn'?'°':'%')}
  input.onchange=()=>update({[key]:+input.value})
 }
 function point(e){
  const b=pad.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=.5-(e.clientY-b.top)/b.height
  const norm=Math.max(1,Math.hypot(x,y)/.45),p=[x/norm,y/norm],old=trail.at(-1)
  if(!old||Math.hypot(old[0]-p[0],old[1]-p[1])>.01){
   trail.push(p)
   if(trail.length>96)trail=trail.filter((_,i)=>!(i%2))
   redraw()
  }
 }
 pad.onpointerdown=e=>{
  if(pointer!=null)return
  pointer=e.pointerId;pad.setPointerCapture(pointer);point(e)
 }
 pad.onpointermove=e=>{if(e.pointerId===pointer)point(e)}
 pad.onlostpointercapture=pad.onpointercancel=e=>{
  if(e.pointerId===pointer){pointer=null;trail=[];if(part)redraw()}
 }
 pad.onpointerup=e=>{
  if(e.pointerId!==pointer||!part)return
  point(e)
  const points=trail
  pointer=null;trail=[]
  redraw()
  if(points.length<2){note('丸の中をなぞると、線を描けます');return}
  if(index>=count&&$('reliefOverwrite').checked){
   $('reliefOverwrite').checked=false
   update({points});return
  }
  const lines=drawn(part)
  if(lines.length>=12){note('線は12本までです。描き直す線を選んでください');return}
  index=count+lines.length
  replace({relief:{...part.relief,lines:[...lines,{points}]}})
 }
 return {show}
}
