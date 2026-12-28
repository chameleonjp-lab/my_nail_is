import {editedNail,toFit,chords} from '../src/edits.mjs'
import {matchPreset} from '../src/band.mjs'
function check(ok,note){if(!ok)throw Error(note)}
let count=0
for(const hand of ['L','R'])for(const n of [1,5])for(let j=0;j<20;j++)for(const E of [7,15,25,40])for(const key of ['j','E']){
 const nails=Array.from({length:n},()=>({hand,cap:true,j,E,pinch:{left:30,right:30},smile:[1],file:[2]}))
 for(const s of nails){
  check(editedNail(s,{[key]:s[key]},false,matchPreset)===s,'same choice lost shaping')
  const t=editedNail(s,{[key]:key==='j'?(j+1)%20:E===7?15:7},false,matchPreset)
  check(t!==s&&!t.file&&!t.smile&&!t.pinch&&s.pinch.left===30,'shape undo reference')
 }
 count+=2
}
const mixed=[7,7,7,7,15].map(E=>editedNail({cap:true,E,pinch:{left:30}},{E:7},false,matchPreset))
check(mixed.filter(s=>s.pinch).length===4,'unchanged fingers lost curves')
const nat={cap:false,natural:{col:0,sheer:3}}
check(editedNail(nat,{col:0},false,matchPreset).natural.sheer===0&&nat.natural.sheer===3,'first natural colour')
let events=0
for(const sign of [-1,1])for(const d of [0,1,5,8,9,10,15])for(const time of [140,339,340,500])for(const cancel of [false,true]){
 const g=chords(),p=(pointerId,d,timeStamp)=>({pointerId,timeStamp,pointerType:'touch',clientX:120+60*(pointerId-1)+(pointerId===1?-1:1)*sign*d,clientY:160})
 g.start(p(1,0,0));g.start(p(2,0,56))
 for(let i=1;i<=2;i++){g.move(p(i,d,70+i*10));if(d)g.camera()}
 g.end(p(1,d,time-15),!cancel)
 check(g.end(p(2,d,time),true)===(!cancel&&!d&&time<340?2:0),'false undo')
 events++
}
const g=chords(),touch=[1,2,3].map(pointerId=>({pointerId,timeStamp:1,pointerType:'touch',clientX:10*pointerId,clientY:1}))
touch.forEach(e=>g.start(e));check(touch.map(e=>g.end(e,true)).join()==='0,0,3','redo')
g.start(touch[0]);g.start(touch[1]);g.camera();g.reset()
touch.slice(0,2).forEach(e=>g.start(e))
check(!g.end(touch[0],true)&&g.end(touch[1],true)===2,'interrupted pinch leaked into a fresh tap')
const p={W:12,L:16},id=x=>x
for(const loose of [true,false]){
 const from={cap:true,E:7,col:3,...(loose?{tipSize:{width:17,length:13,round:28}}:{})}
 const to=toFit(from,p,!loose,id,id)
 check(!!to.tipSize!==loose,'fit switch')
 check(to.col===2&&to.art===0&&!to.parts&&!to.layer,'switch copied the source implicitly')
 const back=toFit({...to,col:7},p,loose,id,id)
 check(back.col===3&&back.otherFit.col===7&&!back.otherFit.otherFit,'independent styles')
}
console.log('OK',count,'shape conditions,',events,'chords, natural colour, redo and independent fits')
