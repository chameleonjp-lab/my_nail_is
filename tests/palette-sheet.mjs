import {rememberColour,swatchesOf,colourGroups,replaceColours,cropWindow,photoProblem,sampleArea} from '../src/studio-colours.mjs'
import {liftFor,pointShift} from '../src/pointing.mjs'
import {dimensions,layered,layoutSheet,photoName,cellShades} from '../src/sheet-layout.mjs'
let count=0
function check(ok,why){if(!ok)throw Error(why);count++}
let saved=[]
for(const c of ['#00ff00','#ff0000','#123456','#abcdef','#987abc'])saved=rememberColour(saved,c,'色'+saved.length)
check(saved.length===5,'one reference, five colours')
saved=rememberColour(saved,'#987ABC','薬指')
check(saved.length===5&&saved[0].name==='薬指','renaming a swatch does not duplicate it')
check(swatchesOf([...saved,{color:'blue'}]).length===5,'unsupported input')
for(const scale of [1,2,4,8,16,32])for(const w of [1,40,1800,6500])for(const [u,v] of [[0,0],[1,1],[.5,.8],[-.3,2]]){
 const crop=cropWindow(w,851,scale,u,v)
 check(crop.x>=0&&crop.x+crop.w<=w&&crop.y>=0&&crop.y+crop.h<=851,'crop bounded')
}
const exactPixel=sampleArea({x:500,y:40,w:4200,h:1400},.5004,.2,0)
check(exactPixel.x===2601&&exactPixel.y===320&&exactPixel.w===1&&exactPixel.h===1,'one pixel in original coordinates')
for(const radius of [0,3,7])for(const x of [0,.5,1])for(const y of [0,.5,1]){
 const a=sampleArea({x:10,y:20,w:502,h:301},x,y,radius)
 check(a.x>=10&&a.y>=20&&a.x+a.w<=512&&a.y+a.h<=321&&a.cx>=0&&a.cx<a.w&&a.cy>=0&&a.cy<a.h,'native patch clipped to displayed crop')
}
check(photoProblem('text/plain',100)!==photoProblem('image/jpeg',26000000),'different failures')
check(!photoProblem('image/heic',1800000),'allow HEIC for local decode')
const from='#987abc',to='#762182',other='#987abd'
const nail={cap:true,col:1,art:1,second:from,sheer:1,finish:3,band:{fill:'color',color:from,dotColor:other,dots:true},parts:[{color:from,u:.2,v:.4,relief:{2:{color:from}}}],natural:{col:0},back:{col:0},seals:[{detail:{primary:from,secondary:other}}]}
const set={R:[nail],L:[nail]},groups=colourGroups(set,[from,other],['親指'])
check(groups.some(g=>g.side==='natural'&&g.colors.includes(from)),'natural colour recovered')
const next=replaceColours(set,groups.filter(g=>g.hand==='R'&&!g.side),from,to,()=>2)
check(next.L[0]===nail&&next.R[0].parts[0].color===to&&nail.parts[0].color===from,'independent copy')
check(next.R[0].parts[0].relief[2].color===to&&next.R[0].parts[0].u===.2,'mounted relief')
check(next.R[0].seals[0].detail.primary===to&&next.R[0].seals[0].detail.secondary===other,'exact match only')
check(next.R[0].band.color===to&&next.R[0].band.dotColor===other&&next.R[0].finish===3&&next.R[0].sheer===1,'preserve shape and finish')
check(next.R[0].back===nail.back&&next.R[0].natural===nail.natural,'unselected sides are immutable')
check(replaceColours(set,groups,from,from,()=>2)===set,'same colour is a no-op')
for(const h of [236,285,415,676])for(const delta of [-24,0,32]){
 const distance=liftFor(h,delta),{dy}=pointShift('touch',{height:h},false,null,0,0,delta)
 check(Math.abs(dy*h+distance)<1e-6&&distance>=10,'offset follows visible target')
 check(pointShift('mouse',{height:h},false,null,0,0,delta).dy===0,'mouse offset')
}
const message=layered({optics:{ink:new Uint8Array([1,2,3,1]),powders:[{tool:'glitter',count:2200,diameter:.12,color:from}]}}).join('')
check(message.includes('光の帯')&&message.includes('ラメ')&&message.includes('2200'),'optical details')
for(const length of [13,9,8,7,6]){
 const line=dimensions({cap:true,E:3,tipSize:{width:12,length}},'スクエアオフ')
 check(line.includes('全長 '+length+' mm')&&!line.includes('延長'),'chip length')
}
check(dimensions({cap:true,E:6},'オーバル').includes('延長 6 mm'),'extension length')
const original={strokes:{items:[
 {hidden:true,color:'#ff0101'},{erase:true,color:'#0101ff'},{locked:true,color:'#ffff00'},{color:'#02aabb'}
]}}
const sampleDesign={L:[],R:[{cap:true,layer:original,coat:{kind:1,color:'#002233'}}]}
const sampleGroups=colourGroups(sampleDesign,[],['親指'])
check(sampleGroups.length===2&&sampleGroups.filter(x=>!x.readOnly).flatMap(x=>x.colors).join()==='#02aabb','exclude erasers, hidden paint, inactive tint and locked strokes from replacements')
check(sampleGroups.some(x=>x.readOnly&&x.colors.includes('#ffff00')),'locked strokes remain available for reuse')
check(layered(original).join()==='手描き #ffff00/#02aabb','ignore hidden and eraser ink on sheet')
check(!layered({optics:{ink:new Uint8Array([3,2,1,1]),field:new Uint8Array(4)}}).join().includes('光の帯'),'no light band before applying or after resetting magnet')
check(cellShades({mode:'custom',a:'#abc000',b:'#abc001',marks:{'1:2':'a','1:3':'clear','2:3':'#992244'}})==='#abc000/#992244','only referenced grid colors plus individual cells')
const names=new Set()
for(const side of ['R','L'])for(const finger of ['親指','人差し指','中指','薬指','小指'])for(const turn of [-12,0,12])for(let tone=0;tone<6;tone++){
 names.add(photoName({title:'A',id:'first',mode:0,style:4,label:'一本に寄る',side,finger,turn,tone,stamp:1,serial:1}))
}
check(names.size===180,'no collisions in 180 distinct requests')
const take={title:'A/B',mode:0,style:4,label:'一本に寄る',side:'L',finger:'薬指',turn:0,tone:6,stamp:1}
check(photoName({...take,serial:1})!==photoName({...take,serial:2}),'two shots within a millisecond')
check(photoName(take).endsWith('一本に寄る-透過.png'),'transparent suffix')
const calls=[],images=[]
const c={measureText:()=>({width:24}),fillText:(s,x,y)=>calls.push([s,x,y]),fillRect(){},drawImage(){}}
const sheet=layoutSheet({getContext:()=>c},{title:'A',note:'メモ',rows:Array.from({length:10},(_,i)=>({name:'指'+i,info:'左右の飾り'.repeat(200)})),photos:r=>{const image={width:1350};images.push(image);return image}})
check(sheet.height<4096&&calls.every(([s,x,y])=>y<sheet.height-20),'long sheet stays bounded')
check(images.length===2&&images.every(im=>im.width===0),'release each photo')
console.log(count+' checks for palette, mobile aiming, colour replacement, photo names and sheet layout')
