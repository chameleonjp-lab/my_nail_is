import {settingSurface,edgeDistance} from './setting-surface.mjs'
import {maxPartSize,validForm} from './shape-data.mjs'
import {holds} from './outline.mjs'
import {gradedRow,offsetOutline} from './setting-path.mjs'
import {partOutline} from './jewels.js'
import {validCurves} from './curves.mjs'

const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
const colorOK=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(v=>range(v,0,1))
const tau=2*Math.PI
const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v)
const radius=p=>p.size*(p.kind===3?.70:.5)*Math.max(1,(p.form3d?.width||100)/100,(p.form3d?.length||100)/100)
const error=message=>({error:message})
function valid(p,i,parts){
 if(!p||!Number.isInteger(p.kind)||!range(p.kind,0,22)||!pair([p.u,p.v])||!range(p.size,.001,maxPartSize)||
    !Number.isFinite(p.angle??0)||!colorOK(p.color)||!validForm(p.form3d))return false
 if(p.over==null)return p.mountAt==null
 const base=parts[p.over],m=p.mountAt
 return Number.isInteger(p.over)&&p.over<i&&base&&base.over==null&&base.u===p.u&&base.v===p.v&&
  (!m||range(m.radius,0,50)&&Number.isFinite(m.angle))
}
export function settingFixed(parts,i){
 const p=parts[i]
 return !p||!!p.settingLocked||p.lattice!=null||p.over!=null||parts.some(t=>t.over===i)
}

// Advance by chord length, not by UV steps or arc length. A bend in the
// path must not reduce the requested clearance at a corner.
function along(path,pitch,limit){
 if(!path.length)return []
 const placed=[path[0]]
 for(let i=1;i<path.length&&placed.length<limit;i++){
  let a=path[i-1],b=path[i]
  while(dist(placed.at(-1),b)>=pitch&&placed.length<limit){
   const q=placed.at(-1)
   let low=0,high=1
   const at=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
   for(let n=0;n<18;n++){
    const mid=(low+high)/2
    if(dist(q,at(mid))<pitch)low=mid
    else high=mid
   }
   a=at(high);placed.push(a)
  }
 }
 return placed
}

// Planning is side-effect free. Existing indices and mounting references
// survive every operation. A failed redistribution never drops a piece.
export function planSetting(context={},options={}){
 if(!context||!options)return error('設定を確認してください。')
 const {parts:old=[],spec,geometry,check}=context
 const {mode='edge',side='root',kind=0,color='#fff1d8',size=1,count=32,gap=.08,inset=.15,
        lockCount=1,trim=0,rowGap=0,minSize=size,depth=100,endDepth=depth,endGap=gap,endSize=size,follow='circle',angle=0,center=[.5,.5],points=[],index=-1,zone='all',bezel=80,rim='#dcaa54'}=options
 if(!Array.isArray(old)||old.length>2048||!Array.from(old).every(valid))return error('元の飾りを確認してください。')
 if(!['edge','line','path','fill','halo','wire','seat','frame','bezel','lock','move','space'].includes(mode)||
    !['tip','root','right','left','all'].includes(side)||!['tip','root','left','right','all','polygon'].includes(zone)||
    ![0,1,2,6].includes(kind)||!colorOK(color)||!colorOK(rim)||!range(bezel,0,100)||
    !Number.isInteger(lockCount)||!range(lockCount,1,160)||!range(rowGap,0,4)||
    !(trim===0||range(trim,.3,4))||!range(depth,25,155)||!range(endDepth,25,155)||!range(endGap,0,4)||!range(endSize,.3,maxPartSize)||
    !['circle','inside','outside'].includes(follow)||!range(size,.3,maxPartSize)||!range(minSize,.3,size)||!range(gap,0,4)||!range(inset,0,6)||
    !Number.isInteger(count)||!range(count,1,160)||!range(angle,-360,360)||!pair(center)||
    !Array.isArray(points)||points.length>32||!Array.from(points).every(pair))return error('数値と範囲を確認してください。')
 const s=context.surface??settingSurface(spec,geometry)
 if(!s||typeof s.xy!=='function'||typeof s.uv!=='function'||!Array.isArray(s.edge)||!Array.isArray(s.bounds)||
    typeof s.contour!=='function'||!Array.isArray(s.center))return error('爪の形を確認してください。')
 if(check!=null&&typeof check!=='function'||!validCurves(context.curves))return error('現在の爪の設定を確認してください。')
 const parts=old.slice(),chosen=Number.isInteger(index)?old[index]:null
 const seen=[],start=s.xy(center)
 const contour=mode==='wire'||mode==='halo'&&follow!=='circle'
 const graded=depth!==endDepth||endGap!==gap||endSize!==size
 const scaled=(p,d)=>d===100&&depth===endDepth?p:{...p,form3d:{mode:p.kind===0?'pearl':p.kind===2?'stone':'solid',depth:d}}
 const style={kind,size,color,angle:0,fine:true}
 let added=0,moved=0,edited=0,rejected=0,shift=0,small=0
 const protectedByLink=new Set(old.map(p=>p.over))
 const free=(p,i)=>p.kind<=6&&p.lattice==null&&!p.settingLocked&&p.over==null&&!protectedByLink.has(i)
 const reserve=(p,pos,space=null)=>{
  let r=radius(p)
  if(p.over!=null)r+=old[p.over].size*(p.mountAt?.radius||0)/100
  seen.push({pos,r,space,p})
 }
 const pending=[]
 for(const [i,p] of old.entries()){
  const pos=s.xy([p.u,p.v])
  if(!pos)return error('爪の外にある飾りを戻してください。')
  if(mode==='space'&&free(p,i)||mode==='move'&&i===index)pending.push({p,i,pos})
  else if(!(contour&&i===index))reserve(p,pos)
 }
 const fit=(pos,r,space=gap)=>{
  for(const o of seen)if((pos[0]-o.pos[0])**2+(pos[1]-o.pos[1])**2<(r+o.r+(space+(o.space??space))/2-1e-6)**2)return null
  const uv=s.uv(pos)
  if(!uv||!pair(uv)||edgeDistance(pos,s.edge)<r+inset-1e-6)return null
  return uv
 }
 function append(pos,d=size,space=gap,h=depth){
  if(parts.length>=2048||added>=count)return false
  const uv=fit(pos,d/2,space)
  if(!uv)return false
  const p=scaled({...style,size:d,u:uv[0],v:uv[1]},h)
  parts.push(p);reserve(p,pos,space);added++
  if(d<size)small++
  return true
 }
 if(['lock','move','bezel','halo','wire','seat'].includes(mode)&&!chosen)return error('飾りを選んでください。')
 if(mode==='lock'){
  if(index+lockCount>old.length)return error('対象の番号から続けて選べる数を指定してください。')
  for(let i=index;i<index+lockCount;i++){
   if(old[i].over!=null||old[i].lattice!=null||protectedByLink.has(i))return error((i+1)+'番は土台や柄と一緒に固定されています。')
   parts[i]={...old[i],settingLocked:!chosen.settingLocked};edited++
  }
 }else if(mode==='bezel'){
  if(chosen.kind<2||chosen.kind>5||chosen.form3d?.mode==='drop')return error('枠をつけるカット石を選んでください。')
  const form3d={mode:'stone',cut:['round','square','pear','oval'][chosen.kind-2],...chosen.form3d,rim,bezel,...(options.depth!=null?{depth}:{})}
  parts[index]={...chosen,form3d,fine:true};edited++
 }else if(mode==='seat'){
  if(chosen.kind!==7||chosen.over!=null||protectedByLink.has(index)||![0,2].includes(kind)||old.length>=2048)
   return error('空の丸枠を選んでください。')
  parts.push(scaled({...style,size:chosen.size*.88,u:chosen.u,v:chosen.v,over:index,mountAt:{radius:0,angle:0}},depth))
  added++
 }else if(mode==='frame'){
  if(!start||![0,2].includes(kind))return error('枠の中心と、真珠か石を選んでください。')
  const frame={...style,kind:7,color:rim,size:size/.88,u:center[0],v:center[1]}
  if(frame.size>maxPartSize||!fit(start,frame.size/2)||parts.length>2046)return error('枠の分まで空くように位置か直径を調整してください。')
  parts.push(frame,scaled({...style,u:frame.u,v:frame.v,over:old.length,mountAt:{radius:0,angle:0}},depth))
  added=2
  if(trim){
   const r=(frame.size+trim)/2+gap+.04
   const n=Math.min(158,Math.floor(Math.PI/Math.asin(Math.min(1,(trim+gap)/(2*r)))))
   const beads=[]
   for(let i=0;i<n;i++){
    const a=i*tau/n,pos=[start[0]+r*Math.sin(a),start[1]-r*Math.cos(a)]
    const uv=fit(pos,trim/2)
    if(!uv||parts.length+beads.length>=2048)return error('外周の一部が収まりません。枠か縁の粒を小さくしてください。')
    const p={...style,kind:6,color:rim,size:trim,u:uv[0],v:uv[1]}
    reserve(p,pos);beads.push(p)
   }
   parts.push(...beads);added+=beads.length
  }
 }else if(mode==='move'||mode==='space'){
  if(mode==='move'&&settingFixed(old,index))return error('位置を固定中です。先に固定を解除してください。')
  if(!pending.length)return error('移動できる粒がありません。')
  if(pending.length>160)return error('一度に整えられるのは160粒までです。')
  pending.sort((a,b)=>radius(b.p)-radius(a.p))
  let attempts=0
  for(const {i,pos,p} of pending){
   const r=radius(p)
   let q=mode==='move'?start:pos,uv=q&&fit(q,r)
   // Search only within a few millimetres. A distant free spot would
   // silently change the composition. Expose the largest shift to the user.
   if(!uv&&mode==='space'){
    search:for(let k=1;k<=32;k++)for(let j=0;j<24;j++){
     if(++attempts>15000)break search
     const turn=j*tau/24
     q=[pos[0]+k*.125*Math.cos(turn),pos[1]+k*.125*Math.sin(turn)]
     uv=fit(q,r)
     if(uv)break search
    }
   }
   if(!uv)return error((i+1)+'番の位置が空きません。間隔を狭めるか、別の場所を選んでください。')
   const d=dist(pos,q)
   if(d>.0001){
    parts[i]={...p,u:uv[0],v:uv[1]};moved++;shift=Math.max(shift,d)
   }
   reserve(parts[i],q)
  }
 }else if(mode==='fill'){
  const border=points.map(v=>s.xy(v))
  if(zone==='polygon'&&(border.length<3||border.some(v=>!v)))return error('図で囲む範囲を3点以上選んでください。')
  const [l,t,r,b]=s.bounds
  const accepts=([x,y],d)=>zone==='all'||(zone==='polygon'?holds(border,[x,y])&&edgeDistance([x,y],border)>=d/2:
   zone==='root'?y>b-(b-t)*.32:zone==='tip'?y<t+(b-t)*.32:zone==='left'?x<l+(r-l)*.42:x>r-(r-l)*.42)
  // Staggered large stones first. Two finer passes look in gaps only.
  const sizes=size===minSize?[size]:[size,(size+minSize)/2,minSize]
  const [cx,cy]=zone==='polygon'?[0,1].map(k=>border.reduce((a,p)=>a+p[k],0)/border.length):s.center
  let budget=36000
  outer:for(const [pass,d] of sizes.entries()){
   const pitch=(d+gap)*(pass===0?1:.5),height=pitch*Math.sqrt(.75)+rowGap
   const cols=Math.ceil(Math.max(cx-l,r-cx)/pitch)+1,rows=Math.ceil(Math.max(cy-t,b-cy)/height)+1
   // Visit inside out so a count limit never fills just the top rows.
   for(let n=0;n<=Math.max(rows,cols);n++)for(let row=-Math.min(n,rows);row<=Math.min(n,rows);row++){
    const m=Math.min(n,cols)
    for(let col=-m;col<=m;col+=Math.abs(row)===n?1:Math.max(1,2*m)){
     if(Math.max(Math.abs(row),Math.abs(col))!==n)continue
     if(--budget<0||added>=count||parts.length>=2048)break outer
     const pos=[cx+(col+(row%2)*.5)*pitch,cy+row*height]
     if(graded){
      const delta=edgeDistance(pos,zone==='polygon'?border:s.edge)
      const maxDelta=zone==='polygon'?edgeDistance([cx,cy],border):edgeDistance(s.center,s.edge)
      const w=Math.max(0,Math.min(1,1-delta/Math.max(maxDelta,.001)))
      const diameter=Math.max(minSize,(size+(endSize-size)*w)*(d/size))
      if(accepts(pos,diameter))append(pos,diameter,gap+(endGap-gap)*w,depth+(endDepth-depth)*w)
     }else if(accepts(pos,d))append(pos,d)
    }
   }
  }
 }else{
  let path=[]
  if(mode==='edge')path=along(s.contour(side,size/2+inset+.01),size+gap,count)
  if(mode==='line'){
   if(!start)return error('図で列の中心を選んでください。')
   const a=angle*Math.PI/180
   path=Array.from({length:count},(_,i)=>{
    const d=(i-(count-1)/2)*(size+gap)
    return [start[0]+d*Math.cos(a),start[1]+d*Math.sin(a)]
   })
  }
  if(mode==='path'){
   const nodes=points.map(v=>s.xy(v))
   if(nodes.length<2||nodes.some(v=>!v))return error('図の上を2点以上タップしてください。')
   if(graded){
    const row=gradedRow(nodes,count,{size,gap,depth},{size:endSize,gap:endGap,depth:endDepth})
    for(const p of row)if(!append(p.pos,p.size,p.gap,p.depth))rejected++
   }else path=along(nodes,size+gap,count)
  }
  if(contour){
   if(chosen.over!=null||![0,2,3,4,5,6,7,8,9].includes(chosen.kind))return error('単独の石・真珠・枠・星・ハートを選んでください。')
   if(follow==='inside'&&chosen.kind!==7)return error('内側を使えるのは丸枠です。')
   const edge=offsetOutline(chosen,s.xy([chosen.u,chosen.v]),size/2+inset+gap+.045,follow==='inside',angle,partOutline)
   if(!edge)return error('この輪郭には収まりません。直径や余白を小さくしてください。')
   if(mode==='wire'){
    const vertices=edge.filter((_,i)=>i<200&&i%5===0).map(v=>s.uv(v))
    if(vertices.some(v=>!v))return error('線が爪の外に出ます。余白か線幅を小さくしてください。')
    const curve={kind:'stroke',color,width:100*size/(spec?.W??s.bounds[2]-s.bounds[0]),smooth:12,closed:true,
     points:vertices.map(([u,v])=>[u*100,v*100,100])}
    const curves=[...context.curves||[],curve]
    if(!validCurves(curves))return error('線の太さと本数を確認してください。')
    return {parts,curves,wire:vertices,added:0,moved:0,rejected:0,edited:0}
   }
   path=along(edge,size+gap,count)
  }else if(mode==='halo'){
   const [x,y]=s.xy([chosen.u,chosen.v])
   const reach=Math.max(radius(chosen),...old.filter(p=>p.over===index).map(p=>radius(p)+chosen.size*(p.mountAt?.radius||0)/100))
   const r=reach+size/2+gap+inset
   const n=Math.min(count,Math.max(1,Math.floor(Math.PI/Math.asin(Math.min(1,(size+gap)/(2*r))))))
   path=Array.from({length:n},(_,i)=>{
    const a=angle*Math.PI/180+tau*i/n
    return [x+r*Math.sin(a),y-r*Math.cos(a)]
   })
  }
  for(const pos of path)if(!append(pos))rejected++
 }
 if(!moved&&!added&&!edited)return error(mode==='space'?'今の位置で間隔を保てています。':'置ける場所がありません。位置や直径、間隔を調整してください。')
 const reason=check?.(parts)
 if(reason)return error(reason)
 const changes=[]
 for(const [i,p] of parts.entries()){
  if(old[i]===p)continue
  const previous=old[i]&&s.xy([old[i].u,old[i].v]),q=s.xy([p.u,p.v])
  const gapToNeighbour=seen.reduce((nearest,o)=>{
   if(o.p===p||o.p===old[i]||p.over!=null&&o.p===old[p.over])return nearest
   return Math.min(nearest,dist(q,o.pos)-radius(p)-o.r)
  },Infinity)
  changes.push({index:i,size:p.size,from:previous,to:q,distance:previous?dist(previous,q):0,
   gap:Number.isFinite(gapToNeighbour)?Math.max(0,gapToNeighbour):null})
 }
 return {parts,added,moved,edited,rejected,small,shift,changes}
}
