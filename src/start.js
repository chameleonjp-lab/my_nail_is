import {detailTools} from './detail-tools.js'
import {paintCurves,inkMask,validCurves,hasWindow} from './curves.mjs'
import {raiseMaterials,validMaterials} from './material-layers.mjs'
import {validForm,copySize} from './shape-data.mjs'
import {faceOf,transferDesign,verifySelection} from './partial-copy.mjs'
import {flipDesign} from './mirror.mjs'
import {editedNail,toFit,chords} from './edits.mjs'
import {fingerGroup} from './finger-group.js'
import {liftFor,pointShift} from './pointing.mjs'
import {freeCoat} from './aftercare.mjs'
import {spa} from './handspa.js'
import {transfers} from './transfer.js'
import {drill,handpiece} from './drill.js'
import {atelier} from './atelier.js'
import {strokeDesk,finishDesk} from './art-tools.js'
import {strokeItem,attachStroke,captureChange,coveredSeals,revealSeals} from './layers.mjs'
import {latticeEdit} from './lattice.mjs'
import {frontPattern} from './pattern-cover.js'
import {trueColour,applyOptics,coverPattern,optical} from './optics.js'
import {specialTool} from './special.js'
import {contact,stamp as sweep,mapping,isFace,cutFile,fileEdge,fileContact,COUNT} from './contact.mjs'
import {instrument,mountTool,release,demoApplicator} from './instruments.js'
import {decorateNail,seat,collision,phantom} from './jewels.js'
import {rack} from './accessories.js'
import {controller} from './guided.js'
import {sculpt,radii,frenchLimit} from './treatment.mjs'
import {trim} from './file.mjs'
import {brushFilm,settle,absorb} from './gel.mjs'
import {mixer} from './mix.js';
import {colourGroups,replaceColours,swatchesOf} from './studio-colours.mjs'
import {recolorStrokes as recolourPen,recolorPowder as recolourDust} from './layers.mjs'
import {makeRenderer} from './cpu.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {forms,en,names,surface,shape,formNotes} from './forms.mjs';
import {wideTip,tipSpec,edgeParts,fitInk} from './tip-size.mjs'
import {fitBed} from './bed.mjs'
import {adorned,painted,underside,outline,dashes} from './under.mjs'
import {ratioOf,sealLayer,sealedOptics,releaseSealCache,changedPaint,cutSeals,overStroke,motifs} from './stickers.js'
import {coats,coloured,sameCoat,shine,coatMesh} from './topcoat.js'
import {rememberSheet,forgetSheet} from './aftercare.mjs'
import {triangleAt} from './contact.mjs'
import {record,describeDesign} from './record.js'
import {guard} from './touch.js'
import {copy as copyLayer} from './art.js'
import {fitGel,renderStudio,releaseGelBuffer,releaseStudioBuffers} from './gel.js'
import {applyMicrorelief} from './microrelief.js'
import {syncOptics,powderPixels} from './optics.js'
import {follow,bend as arc,slim,tidy,around,flood,lengthOf} from './stroke.mjs'
const $=id=>document.getElementById(id), buttons=id=>[...$(id).children], V=(...x)=>new T.Vector3(...x);
// Rows that move sideways on a phone keep the chosen item in sight.
const bring=b=>{
 for(let r=b.parentElement;r&&r.tagName!=='MAIN';r=r.parentElement)if(r.clientWidth&&r.scrollWidth>r.clientWidth+2){
  const a=b.getBoundingClientRect(),c=r.getBoundingClientRect()
  r.scrollLeft+=a.left<c.left+8?a.left-c.left-30:a.right>c.right-8?a.right-c.right+30:0
 }
}
const on=(id,k)=>buttons(id).forEach((b,i)=>{const was=b.classList.contains('on');b.classList.toggle('on',i===k);b.setAttribute('aria-pressed',i===k);if(i===k&&!was)bring(b)});
const click=(id,f)=>buttons(id).forEach((b,i)=>b.onclick=()=>f(i,b));
const list=(id,items,f)=>{$(id).replaceChildren(...items.map(t=>{let b=document.createElement('button');b.textContent=t;return b}));click(id,f)};
import {piecePicker} from './piece-picker.js'
import {addOrnament} from './ornament.mjs'
import {types as partNames,swatch as partSwatch} from './jewels.js'
import {photoRig,showcase,thumbnail,renderPlate} from './showcase.js'
import {library,pack,unpack,toBlob,toCanvas,nextName} from './works.mjs'
import {sampleDesign} from './samples.js'
import {prepareCollection} from './collections.js'
import {coach} from './coach.js'
import {variantName} from './works.mjs'
import {cursorInfo} from './archives.mjs'
import {pages,LOOK,newId} from './pages.js'
import {patternPanel} from './pattern-panel.js'
import {paintGradient,mirrorBand,matchPreset,foundation,clearTip,placeInk,ornaments,inZone,maskLight,cutout} from './band.mjs'
import {cloneAll,changedNails} from './designs.mjs'
import {copier} from './copy.js'
const paths={aim:'M19 12a7 7 0 1 1-14 0a7 7 0 1 1 14 0M12 2V8M12 16V22M2 12H8M16 12H22',coat:'M4 9Q12 3 20 9M4 9V13Q12 7 20 13V9M6 16Q12 12 18 16V19Q12 15 6 19Z',save:'M12 3V14M7.5 10L12 14.5L16.5 10M4 15V20H20V15',down:'M5 9L12 16L19 9',up:'M5 15L12 8L19 15',back:'M15 5L8 12L15 19',help:'M9 9.5a3 3 0 1 1 4.6 2.5Q12 13 12 14.6M12 18h.01M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0',more:'M5 12h.01M12 12h.01M19 12h.01',undo:'M9 5L4 10L9 15M4 10H14a5.5 5.5 0 0 1 0 11H10',redo:'M15 5L20 10L15 15M20 10H10a5.5 5.5 0 0 0 0 11H14',eye:'M2 12Q12 2 22 12Q12 22 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',turn:'M20 5V11H14M19.5 11A8 8 0 1 0 20 14',copy:'M9 9H20V20H9ZM5 15H4V4H15V5',shape:'M7 20V10Q7 4 12 2Q17 4 17 10V20Q12 23 7 20ZM7 16Q12 13 17 16',bottle:'M9.5 2H14.5V9H9.5ZM7 21V13Q7 9 10 9H14Q17 9 17 13V21Z',brush:'M21 3L11 13M11 12Q6 12 6 16Q6 20 3 21Q11 22 13 17Q13 14 11 12',spark:'M11 4L13 11L20 13L13 15L11 22L9 15L2 13L9 11ZM19 2V7M16.5 4.5H21.5',sticker:'M4 4H20V13L13 20H4ZM20 13H13V20',gem:'M6 4H18L22 10L12 21L2 10ZM2 10H22M6 4L9 10L12 21L15 10L18 4',camera:'M3 7H7L9 4H15L17 7H21V20H3ZM16 13a4 4 0 1 1-8 0a4 4 0 1 1 8 0',book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',fit:'M3 9V4H8M16 4H21V9M21 15V20H16M8 20H3V15',reset:'M3 4V10H9M3.5 10A9 9 0 1 1 5 18',mesh:'M12 2L22 8V17L12 22L2 17V8ZM12 2V22M2 8L12 14L22 8M2 17L12 14L22 17M2 8L8 5L12 14L16 5L22 8',hand:'M7 13V5a1.6 1.6 0 0 1 3.2 0v6-8a1.6 1.6 0 0 1 3.2 0v8-6a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 0 1 3.2 0v7q0 7-7 7q-4 0-7-4l-3-5q-1-4 2-2l2.2 2',play:'M7 4L20 12L7 20Z',pause:'M8 5V19M16 5V19'};
const icon=n=>'<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+paths[n]+'"/></svg>';
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const colors=['#e8b7ab','#cf8691','#a93558','#8b1636','#c23731','#a38ab6','#547270','#372d40'],labels=['シェルピンク','ダスティローズ','ラズベリー','ボルドー','ポピー','ライラック','ユーカリ','プラム'];
// Saved works carry colour values, because the palette can grow in each session.
const recolour=(design,f)=>Object.fromEntries(['R','L'].map(h=>[h,design[h].map(s=>({...f(s),...(s.natural?{natural:f(s.natural)}:{}),...(s.back?{back:s.back.col==null&&s.back.hex==null?s.back:f(s.back)}:{})}))]))
const portable=design=>recolour(design,({col,...s})=>({...s,...(s.layer?.drillFilm?{layer:s.layer.drillBase||null}:{}),hex:colors[col],label:labels[col]}))
const adopt=design=>recolour(design,({hex,label,...s})=>{
 let col=colors.indexOf(hex)
 if(col<0){col=colors.push(hex)-1;labels.push(label)}
 return {...s,col}
})
const ownColors=new Set()
const fresh=()=>Array.from({length:5},()=>({j:5,E:7,col:2,art:0,cap:true}));
// What the tools change: the face of the nail, or its underside while that is chosen.
let under=false
function work(s){
 if(!s){
  s=current()
  if(under&&s.cap)return s.back??={}
 }
 if(s.cap)return s
 // A drawing on a natural nail leaves the nail itself in sight.
 return s.natural??={cap:true,naturalBase:true,E:.6,j:2,col:0,art:0,...(inLesson()?{}:{sheer:3})}
}
const outer=()=>work(current())
// Until it gets its own, the underside keeps the colour and the gloss of the face.
const shaping=['j','E','rise','pinch'],holder=s=>under?s.back:s.cap?s:s.natural
function shown(s,key){
 if(shaping.includes(key))return s[key]
 const h=holder(s)
 if(under)return h?.[key]??(key==='col'?s.col:key==='sheer'?s.sheer:key==='finish'?Number(s.finish===1):undefined)
 return s.cap||key!=='col'||h&&(h.sheer??0)!==3?h?.[key]:undefined
}
// Values that can be compared between fingers.
const plain=(s,key)=>{
 if(key==='cap')return !!s.cap
 const v=shown(s,key)
 if(key==='col')return v??-1
 if(key==='reflection')return v??1
 if(key==='coat')return v?[v.kind,v.deep,v.color].join():0
 if(key==='sheer'&&!under&&!s.cap)return v??3
 return v&&typeof v==='object'?JSON.stringify(v):v||0
}
const look=()=>under?{...work(),band:backBand(current()),col:shown(current(),'col'),finish:shown(current(),'finish'),sheer:shown(current(),'sheer')}:work()
const ratio=()=>ratioOf(getHand().spec[id],under?outer():work())
let striped=false
let side='R',mode=0,tab=0,id=1,all=true,sel={R:fresh(),L:fresh()},wire=false,bend=0,want=0,view=0,zoom=1,playing=false,clock=0,demo=0,stamp=0,render=true,object,solo,shell,brush,pen,canvas,ctx,texture,working,lastStep=-1,book,category=0;
// The studio holds one work, or the practice hand of the learning page.
let room='';const inLesson=()=>room==='lesson',busyNail=k=>inLesson()&&guideUI.has(k)
let guideUI;const hands={},current=()=>guideUI?.session()?.draft??sel[side][id],getHand=()=>hands[side],stage=$('viewport');
let scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,6),renderer;
camera.position.z=2
// The library, films and sample gallery need no GPU context. A thumbnail
// regenerated on the home screen enters here through load(), too.
let environment,contextLost=false,frameRequest=0
function relight(){
 if(!renderer.isWebGLRenderer)return
 const env=new T.PMREMGenerator(renderer),studio=new RoomEnvironment()
 try{
  environment=env.fromScene(studio,.028)
  scene.environment=environment.texture
  scene.environmentIntensity=.52
 }finally{studio.dispose();env.dispose()}
}
function setupStudio(){
 if(renderer)return
 renderer=makeRenderer()
 stage.append(renderer.domElement)
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.domElement.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  contextLost=true
  // Drop the targets while their old context is still lost. Disposing
  // them after restore would delete handles belonging to another context.
  releaseStudioBuffers(renderer,scene,hands)
  environment?.dispose()
  scene.environment=environment=null
  if(room==='make')saveWork()
 })
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  // Textures baked into render targets have no CPU copy to re-upload.
  relight()
  contextLost=false
  size();render=true;wake()
 })
 relight()
 size()
}
function wake(){
 if(room&&!frameRequest&&!contextLost&&!document.hidden)frameRequest=requestAnimationFrame(run)
}
const light=new T.DirectionalLight(0xfff5ef,1.62);light.position.set(-3,4,6);scene.add(light,new T.HemisphereLight(0xfffaff,0xffdad4,1.48));
const fill=new T.DirectionalLight(0xffebe7,.84);fill.position.set(4,1,-3);scene.add(fill);

let pivot=new T.Group(),space=new T.Group(),framing=new T.Group();scene.add(framing);framing.add(pivot);pivot.add(space);
const loader=new GLTFLoader(),cache={},reach=new Map();
async function load(s){
 const at=visit
 setupStudio()
 // The hand and its fitting data belong together: never mix one from an old cache.
 if(!cache[s])cache[s]=Promise.all([loader.loadAsync('./Salon_'+s+'.glb?v=16'),fetch('./'+s+'.json?v=16').then(r=>r.json())]).then(([model,spec])=>{
 let root=model.scene,skin=root.getObjectByName(s+'_Skin'),nails=spec.map(p=>root.getObjectByName(s+'_Nail_'+p.name));
 let mixer=new T.AnimationMixer(root),act=mixer.clipAction(model.animations[0]);act.play();
 skin.material.roughness=.71;skin.material.color.setRGB(1,.94,.95);skin.material.envMapIntensity=.37;
 let h={root,skin,nails,spec,mixer,caps:[],s};root.visible=false;
 h.photo=photoRig(root,spec,s)
 spec.forEach(p=>{let far;reach.set(p,x=>(far??=outline(skin.geometry.attributes.position,skin.geometry.attributes.skinIndex,(h.baseGeom||skin.geometry).index.array,p))(x))})
 nails.forEach((n,i)=>{n.userData.f=i;n.material.roughness=.33;addWire(n)});
 addWire(skin);space.add(root);hands[s]=h;return h
 }).catch(error=>{delete cache[s];throw error})
 const hand=await cache[s]
 // The photo of a saved work supplies its own nails. Never restore the
 // editor's textures just because a list thumbnail needs a hand model.
 // Undefined means not mounted yet. Null is an intentionally bare nail.
 if(room&&at===visit)hand.nails.forEach((_,i)=>{if(hand.caps[i]===undefined)updateCap(hand,i)})
 return hand
}
function addWire(n){
 let m=new T.MeshBasicMaterial({wireframe:true,transparent:true,opacity:n.isSkinnedMesh?.21:.44,color:0x472039,depthWrite:false});
 let w=n.isSkinnedMesh?new T.SkinnedMesh(n.geometry,m):new T.Mesh(n.geometry,m);
 if(n.isSkinnedMesh){w.bind(n.skeleton,n.bindMatrix);w.frustumCulled=false}
 w.userData.w=true;w.visible=wire;w.renderOrder=3;n.add(w);
}
function dispose(obj){
 if(!obj)return
 obj.removeFromParent()
 obj.traverse(n=>{
  if(n.geometry&&!n.userData.w)n.geometry.dispose()
  if(n.userData.trialBase)n.userData.trialBase.width=0
  if(!n.material)return
  const map=n.material.map
  map?.dispose()
  if(map?.userData.lacquer)map.image.width=0
  n.material.dispose()
 })
}
function drawFlower(c,x,y,r,color,count=6,center=true){
 c.fillStyle=color;
 for(let i=0;i<count;i++){let a=i*2*Math.PI/6;c.beginPath();c.ellipse(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.52,r*.285,a,0,Math.PI*2);c.fill()}
 if(center){c.fillStyle='#dfaa52';c.beginPath();c.arc(x,y,r*.31,0,Math.PI*2);c.fill()}
}
function french(c,t=1,color='#fff8ed'){
 c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.lineTo(0,170);c.quadraticCurveTo(256,13,512,170);c.lineTo(512,0);c.closePath();c.save();c.clip();c.fillRect(0,0,t*512,230);c.restore()
}
// Covering, sheer, clear, and no colour at all.
const cover=[1,.4,.1,0]
const patterns=['単色','フレンチ','グラデ','花柄','斜めフレンチ','ハーフムーン','縦グラデ','チーク']
function pattern(c,s,ratio){
 const two=s.second,mix=stops=>{const g=stops.g;stops.at.forEach(([t,v])=>g.addColorStop(t,v));c.fillStyle=g;c.fillRect(0,0,512,896)}
 if(s.art===1)french(c,1,two)
 if(s.art===2)mix({g:c.createLinearGradient(0,0,0,896),at:two?[[.04,two],[.8,two+'00']]:[[.04,colors[s.col]],[.91,'#f9d1c7']]})
 if(s.art===3){drawFlower(c,163,300,103,two||'#fff5db');drawFlower(c,382,532,74,two||'#fff4e8');drawFlower(c,185,680,45,two||'#ffdabf')}
 if(s.art===4){c.fillStyle=two||'#fff8ed';c.beginPath();c.moveTo(0,0);c.lineTo(0,330);c.quadraticCurveTo(300,250,512,60);c.lineTo(512,0);c.fill()}
 if(s.art===5){c.fillStyle=two||'#fff8ed';c.beginPath();c.ellipse(256,905,215,150/Math.max(.5,1/ratio),0,0,7);c.fill()}
 if(s.art===6){const v=two||'#fff1e6';mix({g:c.createLinearGradient(0,0,512,0),at:[[.12,v],[.88,v+'00']]})}
 if(s.art===7){
  const v=two||'#e2627e';c.save();c.translate(256,470);c.scale(1,ratio)
  const g=c.createRadialGradient(0,0,20,0,0,220);g.addColorStop(0,v+'e8');g.addColorStop(.45,v+'8c');g.addColorStop(1,v+'00')
  c.fillStyle=g;c.fillRect(-256,-900,512,1800);c.restore()
 }
}
// Live tool previews and saved works share the same non-destructive masks.
function overlay(c,s,layer,sizing){
 placeInk(c,s,layer,sizing/1.75)
 ornaments(c,s,sizing/1.75,tipSpec(getHand().spec[id],s))
 paintCurves(c,s.curves,sizing/1.75)
}
function previewInk(c,layer){
 const s=look()
 overlay(c,s,layer,ratio())
 if(clearTip(s.band)||hasWindow(s.curves))c.clearRect(0,0,5,5)
}
function polish(s,an=false,ratio=1,baseOnly=false,spec){
 let a=document.createElement('canvas');a.width=512;a.height=896;let c=a.getContext('2d')
 c.globalAlpha=an?1:cover[s.sheer||0];c.fillStyle=colors[s.col];c.fillRect(0,0,512,896);c.globalAlpha=1
 if(!an||!demo){
  if(s.art===2&&!s.second)c.globalAlpha=cover[s.sheer||0]
  if(!s.band||s.band.fill==='keep'||![1,4].includes(s.art)){
   c.save()
   if(s.patternFlip){c.translate(512,0);c.scale(-1,1)}
   pattern(c,s,ratio)
   c.restore()
  }
  c.globalAlpha=1
  if(s.gradient)paintGradient(c,s.gradient)
  if(s.atelier)studioPaint(c,s,colors[s.col])
  if(s.finish===2){let g=c.createLinearGradient(0,0,512,240);['#26074933','#ffccfb55','#fff9dba0','#58c4ff49','#92369845'].forEach((v,i)=>g.addColorStop(i/4,v));c.fillStyle=g;c.fillRect(0,0,512,896)}
  if(s.band)foundation(c,s.band)
  if(!baseOnly)placeInk(c,s,s.layer,ratio/1.75)
  if(s.finish===3){let seed=231;const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let k=0;k<3800;k++){c.fillStyle=['#fff2c394','#fffcfdbb','#41053047','#ffaff569'][k%4];c.beginPath();c.arc(rnd()*512,rnd()*896,rnd()**3*2.5+.45,0,7);c.fill()}}
  if(!baseOnly){ornaments(c,s,ratio/1.75,spec);paintCurves(c,s.curves,ratio/1.75)}
  if(s.seals?.length)c.drawImage(sealLayer(s.seals,ratio),0,0)
 }
 const tx=new T.CanvasTexture(a);tx.colorSpace=T.SRGBColorSpace;tx.flipY=false;tx.userData.lacquer=true;
 if(an){canvas=a;ctx=c;texture=tx;tx.generateMipmaps=false;tx.minFilter=T.LinearFilter}
 return tx
}
function clippedLight(o,s,sizing){
 const state=maskLight(o,s.band,optical)
 const mask=state&&inkMask(s.curves,sizing/1.75)
 return mask?optical(state,'paint',{kind:'clear',mask}):state
}
function cap(p,s,an=false,material=null,open=false){
 p=tipSpec(p,s)
 const sizing=ratioOf(p,s),clearFace=!an&&(hasWindow(s.curves)||!!s.materials?.some(m=>m.kind==='clear'&&m.strength>0))
 const sheer=!an&&!!(s.sheer||clearTip(s.band)||clearFace)
 let {v,f,uv,c}=shape(p,s.cap?s.j:2,s.cap?s.E:.6,s.cap),g=new T.BufferGeometry();
 if(s.naturalBase){
  ;({v,f,uv,c}=shape(p,2,.6,false))
  for(let i=0;i<v.length;i++)v[i][2]+=.065
 }
 if(s.file)trim(v,uv,s.file,p,s)
 sculpt(v,uv,s,p)
 if(s.cap&&s.layer?.heightMap){
  const mask=inkMask(s.curves,sizing/1.75)
  for(let i=0;i<v.length/2;i++){
   const [x,y]=uv[i]
   const px=Math.round(y*447)*256+Math.round(x*255)
   if(inZone(s.band,x,y)&&!mask?.[px])v[i][2]+=s.layer.heightMap[px]/1000
  }
 }
 if(s.cap&&s.materials?.length)raiseMaterials(v,uv,s.materials,p.W,p.L+(s.naturalBase?.6:s.E))
 const half=v.length/2,tip=!!s.cap&&!s.naturalBase,lined=tip&&!an&&(open||adorned(s.back)||clearTip(s.band))
 if(lined&&s.back?.layer?.heightMap)for(let i=half;i<v.length;i++){
  const [x,y]=uv[i]
  v[i][2]-=s.back.layer.heightMap[Math.round(y*447)*256+Math.round((1-x)*255)]/1000
 }
 // A decorated underside is a mesh of its own, so the shell leaves that place empty.
 const inner=lined&&underside(v,uv,f)
 if(inner)f=f.filter(t=>Math.min(...t)<half)
 g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.scale(.001,.001,.001);g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));g.setIndex(f.flat());g.computeVertexNormals();
 if(!s.cap)g.setAttribute('color',new T.Float32BufferAttribute(c.flat(),3))
 let mat=material||new T.MeshPhysicalMaterial({...shine(s.finish,s.coat),clearcoatRoughness:.12,envMapIntensity:1.08,vertexColors:!s.cap,map:s.cap?polish(s,an,sizing,false,p):null,...(sheer?{transparent:true,side:tip&&(!clearTip(s.band)||adorned(s.back))?T.DoubleSide:T.FrontSide}:{})});
 if(s.cap){
  // Keep nail art on the face. The inner shell uses a single base-colour texel.
  const image=mat.map.image
  const base=image.getContext('2d')
  base.clearRect(0,0,5,5)
  if(an||(!clearFace&&!clearTip(s.band))){
   base.globalAlpha=an?1:cover[s.sheer||0];base.fillStyle=colors[s.col];base.fillRect(0,0,5,5);base.globalAlpha=1
  }
  const index=g.index.array
  // Duplicate the outer rim for the side wall so the pattern cannot stretch over the edge.
  let attrs=g.attributes, verts=Array.from(attrs.position.array), normals=Array.from(attrs.normal.array), coords=Array.from(attrs.uv.array)
  for(let k=half;k<v.length;k++){coords[2*k]=.004;coords[2*k+1]=.002}
  const wall=new Map()
  for(let i=0;i<index.length;i+=3){
    if(index[i]<half&&index[i+1]>=half||index[i]<half&&index[i+2]>=half){
      for(let n=i;n<i+3;n++){
        let k=index[n];if(k>=half)continue
        if(!wall.has(k)){
          wall.set(k,verts.length/3)
          verts.push(...verts.slice(k*3,k*3+3));normals.push(...normals.slice(k*3,k*3+3));coords.push(.004,.002)
        }
        index[n]=wall.get(k)
      }
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 }
 if(!material&&s.cap)trueColour(mat,sheer,s.reflection)
 if(!material&&s.cap&&s.weave?.front){
  // Keep this immutable snapshot even when a live tool updates the material.
  const {band,weave,curves}=s
  coverPattern(mat,()=>frontPattern({band,weave,curves},sizing/1.75))
 }
 if(!material&&s.cap)applyOptics(mat,sealedOptics(clippedLight(s.layer?.optics,s,sizing),s.seals,sizing),[p.W,p.L+(s.naturalBase?.6:s.E)])
 if(!material&&!an&&s.cap)applyMicrorelief(mat,s,p.W,p.L+(s.naturalBase?.6:s.E),p,powderPixels(mat))
 if(s.cap&&sheer)fitGel(g,mat,s,v)
 const n=new T.Mesh(g,mat)
 if(!material&&s.atelier){
  studioLighting(mat,s)
  mountStudio(n,s,v,uv,p,{Geometry:T.BufferGeometry,Attr:T.Float32BufferAttribute,Mesh:T.Mesh,Physical:T.MeshPhysicalMaterial})
 }
 n.userData.tip=tip;n.userData.loose=!!s.tipSize;addWire(n)
 if(sheer)n.renderOrder=1
 if(inner)n.add(n.userData.lining=lining(p,s,inner,!!material))
 if(!an)wearCoat(n,s.coat)
 if(!an&&!material&&s.parts?.length)decorateNail(n,s.parts)
 // Through a sheer nail the ornaments are also seen from behind.
 if(sheer)for(const c of n.children)if(c.userData.jewel)c.traverse(m=>{if(m.material)m.material.side=T.DoubleSide})
 return n;
}
// The coat is renewed whenever the outline of the nail changes.
function wearCoat(n,coat){
 n.userData.coat=coat
 const over=coatMesh(n.geometry,coat)
 if(over)n.add(over)
 n.userData.over=over
}
const backBand=s=>s.back?.col==null&&s.back?.sheer==null&&clearTip(s.band)?mirrorBand(s.band):null
function lining(p,s,{position,uv,index},plain){
 const b=s.back||{},g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position.flat(),3));g.scale(.001,.001,.001)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));g.setIndex(index.flat());g.computeVertexNormals();g.userData.under=true
 const finish=b.finish??Number(s.finish===1),sheer=b.sheer??s.sheer,sizing=ratioOf(p,s)
 // An undecorated lining must not add an opaque second coat under a clear tip.
 const band=backBand(s),inherit=!!band
 const mat=new T.MeshPhysicalMaterial(plain?{}:{...shine(finish,b.coat),clearcoatRoughness:.12,envMapIntensity:1.08,map:polish({...b,col:b.col??s.col,finish,sheer,band},false,sizing),...(sheer||inherit?{transparent:true}:{}),...((s.sheer||clearTip(s.band))&&(!inherit||adorned(b))?{side:T.DoubleSide}:{})})
 const n=new T.Mesh(g,mat);wearCoat(n,b.coat)
 if(plain)return n
 trueColour(mat,!!sheer||inherit,b.reflection);applyOptics(mat,sealedOptics(b.layer?.optics,b.seals,sizing),[p.W,p.L+s.E]);addWire(n)
 // An ornament under the fingertip would stand inside the finger.
 n.userData.covers=part=>{
  const x=(.5-part.u)*p.W,y=(1-part.v)*(p.L+s.E)
  return !s.tipSize&&y<reach.get(p)(x)+part.size*.3
 }
 if(b.parts?.length)decorateNail(n,b.parts)
 return n
}
// While its underside is being decorated the nail is shown off the finger.
const offFinger=(v=view)=>mode===3&&v===3&&current().cap&&!guideUI?.session()
let lifted=false
function arrange(v=view){
 const h=getHand();if(!h)return
 const off=lifted=offFinger(v)
 detail(h,off||mode===2||(mode===3&&!fullHand&&v!==4)||(mode===0&&v===4))
 h.skin.visible=!off
 h.nails.forEach((n,i)=>[n,...n.children.filter(c=>c.userData.w)].forEach(o=>off&&i===id?o.layers.disableAll():o.layers.enable(0)))
 dress();render=true
}
function dress(){
 const n=solo?.parent?.userData.lining===solo?solo:null
 if(!n)return
 n.userData.off=lifted
 let mark=n.children.find(c=>c.userData.guide)
 if(lifted&&!outer().tipSize&&!mark){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(dashes(n.geometry.attributes.position,reach.get(getHand().spec[id])),3))
  g.computeVertexNormals()
  mark=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));mark.userData.guide=true;n.add(mark)
 }
 if(mark){
  // The line stays readable on a light and on a dark colour.
  const c=new T.Color(colors[look().col??0]),light=.3*c.r+.6*c.g+.1*c.b>.32
  mark.material.color.set(light?0x7b2f4b:0xffffff);mark.visible=lifted
 }
 for(const c of n.children)if(c.userData.jewel)c.visible=lifted||!c.userData.covered
}
function updateCap(h,i,forPhoto=false){
 dispose(h.caps[i]);let s=sel[h.s][i];fitBed(h.nails[i],h.spec[i],s.cap)
 // A detached set never needs a duplicate of every texture on the hidden hand.
 if(s.tipSize&&!forPhoto||!s.cap&&!painted(s.natural)){h.caps[i]=null;return} s=work(s)
 let n=cap(h.spec[i],s);h.nails[i].add(n);n.userData.f=i;h.caps[i]=n;
}
// At close range show the selected finger without the neighbours blocking a side view.
// Seal each cut ring in reverse winding. Reuse the skin's vertices so the
// cap follows the same joints, including while the hand is bending.
function closeFingerCuts(indices,position){
 const n=position.count,edges=new Set()
 const edge=(a,b)=>{
  if(a!==b&&!edges.delete(b*n+a))edges.add(a*n+b)
 }
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  edge(a,b);edge(b,c);edge(c,a)
 }
 // Weld coincident vertices at UV seams for the ring walk only.
 const vertex=new Map(),next=new Map()
 const shared=i=>{
  const key=position.getX(i)+','+position.getY(i)+','+position.getZ(i)
  if(!vertex.has(key))vertex.set(key,i)
  return vertex.get(key)
 }
 for(const id of edges){
  const a=shared(Math.floor(id/n)),b=shared(id%n)
  if(a===b)continue
  if(next.get(b)?.delete(a))continue
  if(!next.has(a))next.set(a,new Set())
  next.get(a).add(b)
 }
 for(const [start,out] of next)while(out.size){
  const loop=[start]
  let a=start
  while(next.get(a)?.size){
   const b=next.get(a).values().next().value
   next.get(a).delete(b);a=b
   if(a===start)break
   loop.push(a)
  }
  if(a!==start||loop.length<3)continue
  // Alternate sides of the rim so no single skin vertex carries the fan.
  for(let l=0,r=loop.length-1;l+1<r;){
   indices.push(loop[l],loop[r],loop[l+1]);l++
   if(l+1<r){indices.push(loop[l],loop[r],loop[r-1]);r--}
  }
 }
}
function detail(h,active){
 const o=h.skin;
 h.nails.forEach((n,i)=>n.visible=!active||i===id);
 if(!h.baseGeom){h.baseGeom=o.geometry;h.parts=[]}
 if(active&&!h.parts[id]){
   const g=h.baseGeom,part=new T.BufferGeometry(),indices=[],js=g.attributes.skinIndex,k=h.spec[id].k;
   // Each close-up changes only the index. Share the full-resolution skin buffers.
   part.attributes={...g.attributes}
   part.morphAttributes=g.morphAttributes
   part.morphTargetsRelative=g.morphTargetsRelative
   const src=g.index.array;
   for(let j=0;j<src.length;j+=3){
     let ok=true;for(let i=0;i<3;i++){
       let val=js.getX(src[j+i]);if(val<k-2||val>k)ok=false
     }
     if(ok)indices.push(src[j],src[j+1],src[j+2])
   }
   closeFingerCuts(indices,g.attributes.position)
   part.setIndex(indices);h.parts[id]=part
 }
 o.geometry=active?h.parts[id]:h.baseGeom;o.children.forEach(c=>{if(c.userData.w)c.geometry=o.geometry})
}
let timer;
// A short message below the nail. It can carry one button, such as the way back.
// A non-interactive message beside a button needs its own hit area. Otherwise
// touch adjustment can redirect a press on the message to the nearby button.
for(const el of [$('loadernote'),$('placedInfo')])el.addEventListener('click',e=>e.stopPropagation())
function note(t,act){
 const box=$('loadernote');box.textContent=t;box.classList.toggle('act',!!act);clearTimeout(timer)
 if(act){const b=document.createElement('button');b.textContent=act[0];b.onclick=()=>{note('');act[1]()};box.append(b)}
 timer=setTimeout(()=>note(''),act?6500:Math.max(2400,t.length*110))
 if(!t)clearTimeout(timer)
}
// Its button belongs to the change and the finger it was shown for.
const dropOffer=()=>{if($('loadernote').classList.contains('act'))note('')}
const undoNote=t=>{
 if(history.length)history.at(-1).action=t
 refreshHistory();note(t)
}
function extra(){return Math.max(0,...sel[side].map(s=>s.cap?s.E-8:0))}
let spaLayer,bath
function size(){
 const phoneEdit=mode===3&&view===0&&!guideUI?.session()&&matchMedia('(any-pointer: coarse) and (max-width: 599px)').matches
 $('stage').classList.toggle('zoomRoom',phoneEdit&&zoom>=1.23)
 let w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 if(!renderer||contextLost)return
 let aspect=w/h
 const el=renderer.domElement,dpr=renderer.getPixelRatio?.()
 // A zoom or a camera change may call size() several times per gesture.
 // Assigning the same canvas size again discards the drawing buffer.
 if(!dpr||el.width!==Math.floor(w*dpr)||el.height!==Math.floor(h*dpr))renderer.setSize(w,h,false);
 const p=getHand()&&tipSpec(getHand().spec[id],outer()),span=p?(p.L+(mode===2?(demo===0?current().E:4):outer().E))*.001:.025
 const whole=wholeHand(view),touchRoom=mode===3&&!whole&&matchMedia('(any-pointer: coarse)').matches&&guideUI?.job()?.type!=='handcare'?liftFor(h,+$('aimDistance').value):0
 // The guide of the first work covers more of the lower edge than the buttons do.
 const edge=(w<=800?119:154)/2,box=$('coach'),foot=Math.max(edge+touchRoom,box&&!box.hidden?box.offsetHeight+14:0)
 const safe=Math.max(.38,(h-edge-foot)/h)
 const factor=Math.max(1.55,1/safe)
 let d=(whole?Math.max(.226+extra()*.0013,(.19+extra()*.001)/safe,.16/aspect):
  mode===2?Math.max(.041,span*factor,.026/aspect):Math.max(mode===3?.023:.035,span*factor,(p?.W||12)*.00165/aspect))/zoom
 // The first zoom step expands the work area. Keep the touch point above
 // the view strip, even when the brush itself sits a finger-width higher.
 if(phoneEdit&&zoom>=1){
  const room=Math.max(100,w-174)
  const fit=Math.max(span/safe,(p?.W||12)*.001*h/room)
  d=Math.max(d,fit/Math.max(1,zoom/1.24))
 }
 if(view===2&&(mode===1||mode===3)&&p){
  // Frame the width and arch instead of fitting the entire nail length.
  const width=p.W*.001
  d=Math.max(.018,width*1.85/aspect,(width*1.05+span*.15)/safe)/zoom
 }
 if(guideUI?.job()?.type==='handcare')d=Math.max(.158,.124/aspect)
 framing.position.y=(foot-edge)*d/(2*h)
 camera.left=-d*aspect/2;camera.right=-camera.left;camera.top=d*.5;camera.bottom=-camera.top;camera.updateProjectionMatrix();render=true
}
// Do not change the observed box while the browser is delivering size
// changes. A rotation or opening the parts drawer can resize it twice.
let pendingResize=0
new ResizeObserver(()=>{
 if(!pendingResize)pendingResize=requestAnimationFrame(()=>{pendingResize=0;size()})
}).observe(stage)
// The complete hand is shown while choosing a shape or colour, and on request while drawing.
const wholeHand=v=>mode===0&&v!==4||mode===3&&v===4
function aim(v=0,reset=true,observe=false){
 if(!observe&&under&&v===0&&(mode===3||mode===1))v=3
 view=v;if(reset){zoom=1;pivot.position.set(0,0,0)}
 let h=getHand();if(!h)return;arrange(v);let p=tipSpec(h.spec[id],outer()),q=new T.Quaternion(),o=V(),r=side==='R'?1:-1;
 if(guideUI?.job()?.type==='handcare'){
  detail(h,false);space.position.set(0,-.044,0);space.quaternion.identity()
  pivot.rotation.set(0,guideUI.job().stage===2?Math.PI:0,0)
  if(flipped)facePivot();size();return
 }
 if(wholeHand(v))o.set(-.010*r,.083+extra()*.0005,-.005);
 else{
   if(mode!==1&&!outer().tipSize){q.fromArray(p.q);o.fromArray(p.o).multiplyScalar(.001)}
   let ext=mode===2?(demo===0?current().E:4):outer().E;
   // A positive X tilt puts the free edge (+Y) nearest the camera.
   const tip=v===2&&(mode===1||mode===3)
   o.add(V(0,(p.L+ext)*.0005,tip?-p.W*.00023:-.0017).applyQuaternion(q))
 }
 space.quaternion.copy(q.invert());space.position.copy(o).negate().applyQuaternion(q);
 const angles=mode===0?[[0,0,0],[0,Math.PI,0],[0,r*1.47,0],[-1.38,0,Math.PI],under?[.05,Math.PI+.16,0]:[.05,-.16,0]]:[[0,0,0],[0,1.47,0],[1.43,0,0],[0,Math.PI,0],[0,0,0]];
 pivot.rotation.set(...angles[v]);if(flipped)facePivot();on('viewbar',v);size();
}
function sync(){
 let a=current(),h=getHand();if(!h)return;
 const practice=!!guideUI.session(),learning=mode===2||inLesson()
 for(const b of document.querySelectorAll('.open-detail'))b.hidden=learning||practice||under
 on('tabs',learning?-1:tab);$('tabs').hidden=learning
 $('film').hidden=mode!==3;$('studio').hidden=mode!==3;$('style').hidden=mode===3||learning;$('practiceHand').hidden=mode!==0||!inLesson()
 const scope=editKeys()
 scopeUI({keys:scope,back:under,focus:mode!==0,hide:learning})
 const mixed=key=>scope.length>1&&scope.some(k=>plain(nailOf(k),key)!==plain(nailOf(scope[0]),key)),pickOf=(key,k)=>mixed(key)?-1:k
 $('mixed').textContent='指ごとに違います（混在）。選ぶと対象の'+scope.length+'本をそろえます。'
 $('fabric').classList.toggle('on',striped);$('fabric').setAttribute('aria-pressed',striped)
 $('mixed').hidden=!(tab===FINISH?['coat']:tab?['col','art','finish','sheer','reflection','second','band','weave','gradient']:['cap','j','E','rise','pinch']).some(mixed)
 on('reflection',pickOf('reflection',shown(a,'reflection')??1))
 on('surface',pickOf('finish',shown(a,'finish')||0));if(mode===3){refreshTools();if(guideUI.session())$('studio').hidden=!['art','file','paint','french'].includes(guideUI.job().type)||!!guideUI.session().u.blocked}
 on('lr',side==='R'?0:1);on('wear',pickOf('cap',+a.cap));on('finishes',pickOf('art',shown(a,'art')||0));on('colors',pickOf('col',shown(a,'col')));on('shapes',pickOf('j',a.j));
 const loose=!!a.tipSize
 $('lr').style.visibility=mode===1&&!loose?'hidden':'visible';
 for(const [name,active] of [['wire',wire],['loose',mode===1],['scope',fullHand]]){$(name).classList.toggle('on',active);$(name).setAttribute('aria-pressed',active)}
 $('openShoot').hidden=mode===2||practice
 $('loose').hidden=mode>1||learning||loose;$('scope').hidden=mode!==3||practice||loose
 $('openCopy').hidden=learning||all||!!groupActive()
 $('history').hidden=learning&&!practice
 $('sides').hidden=practice||learning||!tab||mode===2;on('sides',Number(under));$('plainBack').hidden=!under||!adorned(a.back)
 $('pose').hidden=mode!==0;$('lesson').hidden=mode!==2;
 $('tipFit').hidden=tab!==0||learning
 transferFit.textContent=loose?'今の柄を手に合わせる':'今の柄をチップに写す'
 $('tipControls').hidden=!loose;on('fitTabs',Number(loose))
 if(loose){
  for(const key of ['Width','Length','Round']){
   const value=a.tipSize[key.toLowerCase()]
   $('tip'+key).value=value;$('tip'+key+'Out').textContent=value+(key==='Round'?'%':' mm')
  }
  const outside=edgeParts(a.parts,a.tipSize)
  $('fitWarning').textContent=(outside.length?'縁にかかる飾りの候補 '+outside.join('、')+'。パーツで確認してください。':'')+(shell&&a.parts?.length?collision(shell.geometry,a.parts):'')
 }
 $('wear').hidden=tab!==0||loose;$('config').hidden=tab!==0||!a.cap||loose;$('naturalNote').hidden=tab!==0||a.cap
 $('patternPanel').hidden=under||learning
 refreshScope(scope)
 if(tab===1&&!under&&!learning)patternsUI.refresh([workId,side,mode,all,id,scope.join('')].join('-'))
 $('paint').hidden=tab!==1;$('finishing').hidden=tab!==FINISH;if(tab===FINISH)finishing.refresh()
 on('sheer',pickOf('sheer',a.cap||under?shown(a,'sheer')||0:[0,1,2,3][holder(a)?.sheer??3]));buttons('sheer')[3].hidden=under||a.cap
 const preset=[1,4].includes(shown(a,'art')),band=holder(a)?.band
 $('secondRow').hidden=!shown(a,'art')||mixed('art')||(preset&&band?.fill==='clear')
 $('secondLabel').textContent=['模様の色','先端の色','グラデの色','花の色','斜めの先端色','根元の色','縦グラデの色','中央の色'][shown(a,'art')]||'模様の色'
 $('second').value=preset&&band?.fill==='color'?band.color:shown(a,'second')||defaultSecond(shown(a,'art'))
 $('rise').value=a.rise||0;$('riseOut').textContent=((a.rise||0)/100).toFixed(2)+' mm';$('curve').value=a.pinch?.left||0;$('curveOut').textContent=(a.pinch?.left||0)+'%'
 $('len').value=a.E;
 on('lengthChoices',pickOf('E',[7,15,25,40].indexOf(a.E)))
 $('totalLength').textContent=names[id]+'の全長の目安　'+(h.spec[id].L+a.E).toFixed(1)+' mm（削る前）'
 $('desc').textContent=mixed('j')?'混在':forms[a.j];showShapeGroup(a.j>=10?1:0);$('formNote').textContent=formNotes[a.j];$('cname').textContent=mixed('col')?'混在':(labels[shown(a,'col')]||'色なし').toUpperCase();$('mm').textContent=mixed('E')?'混在':a.E+' mm';
 $('title').textContent=practice?'コースで練習':mode===2?'お手本の動き':learning?'練習用の手':tabNames[tab];
 let p=h.spec[id];$('note').textContent=mode===1?names[id]+'の自爪幅 '+p.W+' mm ・ 横断面の半径 '+p.R+' mm。ドラッグで裏側まで確認できます。':all?'5本をまとめて変えています。上で指を選ぶか、爪をタップすると、1本ずつ変えられます。':names[id]+'だけを変えています。5本まとめて変えるときは「全指」を選びます。';
 if(loose)$('note').textContent=names[id]+'のチップ　'+a.tipSize.width+' × '+a.tipSize.length+' mm'
 const whole=mode===0,group=groupable()
 list('fingers',group?['全指',...names]:names,chooseFinger);
 on('fingers',group?(all?0:id+1):id)
 if(groupActive()){
  $('note').textContent='選んだ'+scope.length+'本をまとめて変更します'
  buttons('fingers').forEach((b,i)=>{const active=scope.includes(side+(i-1));b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)})
 }
 if(!group)buttons('fingers').forEach((b,i)=>{if(busyNail(side+i)){b.classList.add('hasWork');b.title='施術中'}});
 {
  const last=(current().cap?current():current().natural||current()).lastService||current().lastService
  $('chooseService').textContent=busyNail(side+id)?'練習の続きへ':'コースを選ぶ'
  $('practiceState').textContent=busyNail(side+id)?names[id]+'は練習の途中です。':last?names[id]+'に「'+last.name+'」を練習しました。':names[id]+'で練習します。ほかの指は、上のボタンか爪のタップで選べます。'
  $('keepPractice').hidden=!inLesson()||![...sel.R,...sel.L].some(s=>s.lastService)
 }
 $('pose').innerHTML=icon('hand')+(want?'指を伸ばす':'指を曲げる');$('pose').classList.toggle('on',!!want)
 list('viewbar',whole?['手の甲','手のひら','側面','先端','爪拡大']:['正面','側面','先端','裏側',...(mode===3&&!practice&&!loose?['手全体']:[])],v=>{
  note('')
  if(!practice&&mode===3&&(v===0||v===3)){
   if(stroke)cancelTouch()
   turn=under!==(v===3);anchor=alignPlaced=armed=picking=false
   aim(v,false,true);refreshTools()
   if(turn)note(v===3&&!a.cap?'自爪の裏は編集できません':'観察中です。編集する面は「'+(under?'裏':'表')+'」のままです')
   return
  }
  if(mode===3){turn=v!==0;anchor=alignPlaced=armed=picking=false;refreshTools();guideUI.inspect(v)}if(v===4&&(want||bend)){bend=want=0;h.mixer.setTime(0);sync()}aim(v)})
 on('viewbar',view);refreshHistory();stripMode();render=true
}
function cleanDemo(){
 playing=false;dispose(working);working=null;dispose(brush);brush=null;dispose(pen);pen=null;texture=null
}
// The hidden copy on the hand only needs rebuilding when leaving this view.
let editedCap,practised=false
function show(reset=true,{leaving=false}={}){
 if(leaving||room!=='make')nailGroup=null
 if(!leaving&&mode===0&&current().tipSize)mode=1
 if(mode===0&&nailGroup&&!nailGroup.includes(side+id))nailGroup=null
 if(current().tipSize)fullHand=false
 dropOffer()
 if(under&&(!tab||mode===2||inLesson()||!current().cap))under=false

 spaLayer?.close();spaLayer=null;bath?.remove();bath=null;$('stage').classList.remove('caring')
 machine.close()
 seals.close()
 if(editedCap){if(!leaving)updateCap(...editedCap);editedCap=null}
 pts.clear();down=null;prev=0;gesture.reset();second=null
 let h=getHand();if(!h)return;
 $('film').textContent='';stroke=null
 // A practice course is confirmed as a whole, so it keeps its own list of steps.
 if(practised||guideUI.session()){history=[];future=[];merging=''}
 practised=!!guideUI.session()
 release(handle);handle=null;turn=false;align=anchor=armed=picking=false;cursor={u:grip>0?.76:.24,v:.45};alignPlaced=false;artMode=false;partsMode=false;rackUI.reset();cleanDemo();unmount();
 if(leaving){guideUI.enter();return}
 Object.values(hands).forEach(a=>{a.root.visible=(a===h&&(mode!==1));a.caps.forEach(n=>{if(n)n.visible=true})});
 if(mode!==0){bend=want=0;h.mixer.setTime(0);all=false}
 if((mode===1||mode===3)){mountSolo()}
 if(mode===3){if(tool===6&&!current().cap)tool=0;makeTool();view=0;if(reset){zoom=1;pivot.position.set(0,0,0)}}if(mode===2)startLesson();
 if(reset)view=under&&!mode?1:0;sync();aim(view,reset);guideUI.enter()
 if(guideUI.job()?.type==='art')artMode=true
 syncWorkbench()
 if(mode===3&&!guideUI.session())useTools(tab)
 if(mode===2&&reset){pivot.rotation.set(.14,demo===0?-.62:-.28,.06);if(flipped)facePivot()}

}

let seq=0;
// Keep the back button available while the selected hand and its palette load.
function loadingEditor(busy){
 const main=document.querySelector('main')
 main.removeAttribute('data-failed')
 $('loadFailure').hidden=true
 main.setAttribute('aria-busy',String(busy))
 for(const node of [...main.children,$('workTitle'),$('more'),$('moreToggle'),$('openShoot')])node.inert=busy
 if(busy)$('load').lastChild.textContent='モデルを準備中'
 $('load').hidden=!busy
}
function loadFailed(error,failedSide){
 console.warn(error)
 const main=document.querySelector('main')
 loadingEditor(false)
 main.dataset.failed='true'
 for(const node of [...main.children,$('workTitle'),$('more'),$('moreToggle'),$('openShoot')])node.inert=node!==$('stage')
 $('loadReason').textContent=(failedSide==='R'?'右手':failedSide==='L'?'左手':'手のモデル')+'を読み込めませんでした。'
 $('loadFailure').hidden=false
 if(room==='make')saveNote('読込エラー')
 $('tryLoad').focus({preventScroll:true})
}
$('leaveLoad').onclick=()=>pageUI.go('')

async function changeSide(s,onLoaded){
 const my=++seq,at=visit
 loadingEditor(true)
 try{await load(s)}
 catch(error){
  if(my!==seq||at!==visit)return
  if(onLoaded&&getHand()){
   loadingEditor(false)
   note('手を切り替えられませんでした。もう一度お試しください。')
  }else loadFailed(error,s)
  return false
 }
 if(my!==seq||at!==visit)return
 try{onLoaded?.();side=s;wake();
  // The bare hand stays covered while a saved work is still being read.
  show();if(opening!==visit)loadingEditor(false);return true}
 catch(error){loadFailed(error,s);return false}
}
let nailGroup=null,previousScope=null
const describeKeys=keys=>{
 if(keys.length===1)return titleOf(keys[0])
 if(keys.length===10)return '両手10本'
 if(keys.length===8&&keys.every(k=>k[1]!=='3'))return '薬指以外の8本'
 if(keys.length<=3)return keys.length+'本（'+keys.map(titleOf).join('・')+'）'
 const r=keys.filter(k=>k[0]==='R').length,l=keys.length-r
 return [r&&'右'+r+'本',l&&'左'+l+'本'].filter(Boolean).join('・')
}
const resumeScope=document.createElement('button')
resumeScope.id='resumeScope';resumeScope.hidden=true
$('currentTarget').after(resumeScope)
function refreshScope(keys){
 if(previousScope&&(previousScope.visit!==visit||previousScope.focus!==side+id||keys.length>1||current().tipSize))previousScope=null
 resumeScope.hidden=!previousScope||mode!==0||room!=='make'
 if(!resumeScope.hidden){
  const group=previousScope.keys
  resumeScope.textContent='前の'+group.length+'本に戻す'
  resumeScope.setAttribute('aria-label','前の'+group.map(titleOf).join('、')+'に戻す')
 }
 if(tab!==1)return
 const target=describeKeys(writable())+'・'+(under?'裏':'表')
 for(const b of [$('pm-fingers'),$('patternTarget')]){
  b.textContent='柄の対象　'+target+'　⌄'
  b.setAttribute('aria-label',writable().map(titleOf).join('、')+'の'+(under?'裏':'表')+'。色と柄の対象を変更')
 }
}
resumeScope.onclick=()=>{
 if(!previousScope||previousScope.visit!==visit||previousScope.focus!==side+id||mode!==0||room!=='make')return
 const {keys,whole}=previousScope
 if(keys.some(k=>!hands[k[0]]||nailOf(k).tipSize||busyNail(k)||under&&!nailOf(k).cap)){
  note('前の指をまとめて選べません。「変える指を選ぶ」で対象を確認してください');return
 }
 previousScope=null;all=whole;nailGroup=whole?null:keys.slice();merging=''
 sync()
}
const patternTarget=document.createElement('button')
patternTarget.id='patternTarget';patternTarget.setAttribute('aria-haspopup','dialog')
patternTarget.onclick=()=>$('editScope').click()
$('finishes').before(patternTarget)
const nailOf=key=>sel[key[0]][+key[1]],groupActive=()=>nailGroup&&mode===0&&room==='make'
const titleOf=key=>(key[0]==='R'?'右':'左')+names[+key[1]]
function captureNailGroup(){return nailGroup?.slice()||null}
function restoreNailGroup(saved){
 nailGroup=null
 if(!Array.isArray(saved)||saved.length<2||saved.length>10||!saved.every(k=>typeof k==='string'&&/^[RL][0-4]$/.test(k)&&!nailOf(k).tipSize))return
 if(!saved.includes(side+id)||new Set(saved).size!==saved.length)return
 nailGroup=saved.slice();all=false
}
const editKeys=()=>groupActive()?nailGroup:all&&mode===0?sel[side].map((_,i)=>side+i):[side+id]
const writable=()=>editKeys().filter(k=>!busyNail(k)&&(!under||nailOf(k).cap))
const aimed=()=>writable().map(key=>groupActive()?key:+key[1])
const targetKey=k=>typeof k==='number'?side+k:k
const scopeUI=fingerGroup({$,names,colour:key=>{
 const s=nailOf(key)
 return {color:colors[shown(s,'col')]||'#fde1d9',cap:s.cap}
},async pick(keys,open){
 const at=visit
 if(!keys.length)return false
 if(keys.length>1&&keys.some(k=>nailOf(k).tipSize)){ $('scopeNote').textContent='爪だけの作品は1枚ずつ選びます';return false }
 await Promise.all([...new Set(keys.map(k=>k[0]))].map(load))
 if(!open()||at!==visit)return false
 const first=keys.includes(side+id)?side+id:keys.find(k=>k[0]===side)||keys[0]
 previousScope=null;id=+first[1];all=false;merging=''
 nailGroup=keys.length>1?keys.slice():null
 if(side!==first[0])await changeSide(first[0])
 else show(false)
 return true
}})
function update(ch,merge=''){
 if(!getHand())return
 const keys=writable(),edits=[]
 if(groupActive()&&keys.length!==nailGroup.length){note('対象に裏面がない爪があります。指を選び直してください');return}
 const levelled=keys.length>1&&Object.keys(ch).some(key=>keys.some(k=>plain(nailOf(k),key)!==plain(nailOf(keys[0]),key)))
 for(const key of keys){
  const s=nailOf(key),next=editedNail(s,ch,under,matchPreset)
  if(s===next)continue
  const h=hands[key[0]],k=+key[1]
  if(!h){note('手の準備中です。少し待ってからお試しください');return}
  if(!under&&(next.j!==s.j||next.E!==s.E||'art' in ch||'second' in ch)){
   const face=holder(next)
   if(face?.parts?.some(p=>p.lattice)){
    const {error,patch}=linkedChange(h,k,face,{},true)
    if(error){sync();note(titleOf(key)+'　'+error);return}
    if(patch?.parts){
     if(next.cap)next.parts=patch.parts
     else next.natural={...face,parts:patch.parts}
    }
   }
  }
  edits.push([h,k,next])
 }
 if(!edits.length){sync();return true}
 saveState(merge)
 for(const [h,k,next] of edits){
  sel[h.s][k]=next
  updateCap(h,k)
 }
 if((mode===1||mode===3)){unmount();mountSolo();let r=pivot.quaternion.clone();aim(view,false);pivot.quaternion.copy(r)}
 if(mode===0){
  // A change on the underside should not happen out of sight.
  if(under&&view!==1&&view!==4)aim(1)
  else{const r=pivot.quaternion.clone();aim(view,false);pivot.quaternion.copy(r)}
 }
 sync()
 if(levelled)undoNote('別々だった指も同じにしました')
 return true
}
const patternAspect=(hand,k,face)=>ratioOf(hand.spec[k],face)/1.75
// Validate all selected fingers before recording any change. Reuse the mounted
// surface during slider edits, but measure a fresh surface for a different fit.
function linkedChange(hand,k,face,patch,resizing=false){
 const result=latticeEdit(face,patch,patternAspect(hand,k,face))
 if(result.error)return result
 const items=result.patch.parts||face.parts
 if(!items?.some(p=>p.lattice)||(!resizing&&!result.patch.parts))return result
 const active=!resizing&&(face.tipSize?(hand===getHand()&&k===id&&shell):hand.caps[k])
 const n=active||cap(hand.spec[k],{...face,...result.patch,parts:[]})
 if(!active&&!face.tipSize)hand.nails[k].add(n)
 try{
  const error=collision(n.geometry,items,n,face.tipSize?null:hand,k)
  return error?{error}:result
 }finally{if(!active)dispose(n)}
}
function fitLinks(h,k,s){
 for(const face of [s,s.natural]){
  if(!face?.parts?.some(p=>p.lattice))continue
  const {error,patch}=linkedChange(h,k,face,{},true)
  if(error)return error
  Object.assign(face,patch)
 }
}
const patternsUI=patternPanel({
 aspect:k=>{const key=targetKey(k);return patternAspect(hands[key[0]]||getHand(),+key[1],holder(nailOf(key))||{})},
 targets:aimed,read:k=>holder(nailOf(targetKey(k)))||{},finish:()=>merging='',
 apply(changes,key){
  if(under||tab!==1||mode>1||inLesson()||!getHand())return
  const edits=[]
  for(const [k,change] of changes){
   const dest=targetKey(k),h=hands[dest[0]],i=+dest[1]
   if(busyNail(dest))continue
   if(!h){note('手の準備中です');return}
   const face=holder(nailOf(dest))||{}
   const {patch,error}=linkedChange(h,i,face,change)
   if(error){sync();note(titleOf(dest)+'　'+error);return}
   if(Object.entries(patch).some(([prop,v])=>JSON.stringify(face[prop]??null)!==JSON.stringify(v)))edits.push([h,i,patch])
  }
  if(!edits.length)return
  saveState(key)
  for(const [h,k,patch] of edits){
   const nail=sel[h.s][k]
   Object.assign(nail.cap?nail:work(nail),patch)
   updateCap(h,k)
  }
  if(mode===1){unmount();mountSolo()}
  const q=pivot.quaternion.clone()
  aim(view,false);pivot.quaternion.copy(q)
  sync();render=true
 }
})
const panel=document.querySelector('aside')
// Moving the page often starts on a slider. Its value changes only for a tap or
// a sideways move, and a move that became scrolling puts the old value back.
let held=null
const letGo=()=>{const h=held;held=null;if(h&&h.el.value!==h.shown)h.el.dispatchEvent(new Event('input',{bubbles:true}))}
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'&&e.target.matches?.('input[type=range]'))held={el:e.target,x:e.clientX,y:e.clientY,shown:e.target.value}
},true)
document.addEventListener('pointermove',e=>{if(held&&Math.abs(e.clientX-held.x)>7&&Math.abs(e.clientX-held.x)>Math.abs(e.clientY-held.y))letGo()},true)
document.addEventListener('pointerup',letGo,true)
document.addEventListener('pointercancel',()=>{if(held){held.el.value=held.shown;held=null}},true)
document.addEventListener('input',e=>{if(held?.el===e.target)e.stopImmediatePropagation()},true)
const tabNames=['形と長さ','ベースの色','筆で描く','アート 44種','シール','立体パーツ','仕上げ'],FINISH=6
// These pages change whole nails. The others work on one nail at close range.
const broad=k=>k<2||k===FINISH
// Small habits outlive a reload. Private windows may refuse, which is fine.
const recall=k=>{try{return localStorage.getItem('nail-'+k)}catch{}},remember=(k,v)=>{try{localStorage.setItem('nail-'+k,v)}catch{}}
let hinted=!!recall('hinted')
function openMode(m){
 mode=m;fullHand=false
 if(m===3&&broad(tab))tab=2
 if(m===0&&inLesson())all=false
 show();panel.scrollTop=0
}
const drawerPositions=new Map()
const drawerKey=()=>tab+':'+(document.querySelector('main').classList.contains('full')?'compact':'open')
function storeDrawer(){
 if(room==='make')drawerPositions.set(drawerKey(),[panel.scrollTop,panel.scrollLeft])
}
function restoreDrawer(){
 const pos=room==='make'&&drawerPositions.get(drawerKey())
 if(pos){panel.scrollTop=pos[0];panel.scrollLeft=pos[1]}
}
function openTab(k){
 if(seals.started()){
  if(k!==tab)seals.protect(()=>openTab(k))
  return
 }
 if(!getHand())return
 if(!broad(k)&&busyNail(side+id)){note(names[id]+'は練習の途中です');return}
 storeDrawer()
 if(room==='make'&&mode===0&&!broad(k)){
  const keys=editKeys()
  if(keys.length>1)previousScope={keys:keys.slice(),whole:all,focus:side+id,visit}
  nailGroup=null;all=false
 }
 tab=k;note('')
 if(!k&&under){under=false;if(mode===0)aim(0)}
 if(broad(k)){if(mode>1)openMode(0);else{sync();panel.scrollTop=0}}
 else if(mode!==3)openMode(3)
 else{if(view||turn){turn=false;aim(0)}useTools(k);sync();panel.scrollTop=0}
 if(!broad(k)&&previousScope)note(titleOf(side+id)+'の1本だけ編集します')
 panel.querySelectorAll('.on').forEach(bring)
 restoreDrawer()
 if(broad(k)&&previousScope)panel.scrollTop=0
 if(k===2&&!hinted&&!guide.active()&&matchMedia('(any-pointer: coarse)').matches){hinted=true;remember('hinted',1);note('指の少し上の丸い印に、筆が当たります')}
}
const groupable=()=>mode===0&&!inLesson()
function chooseFinger(k){
 if(seals.started()){
  if(k!==id)seals.protect(()=>chooseFinger(k))
  return
 }
 if(under&&groupable()&&k===0&&sel[side].some(s=>!s.cap)){note('裏側は付け爪だけを選んでください');return}
 previousScope=null;nailGroup=null
 merging=''
 const group=groupable(),next=k-Number(group),practising=guideUI.session(),far=mode===3&&view===4,was=mode
 all=group&&k===0;if(!all)id=next
 if(practising&&!busyNail(side+id))mode=0
 show(far||mode!==was)
}
click('tabs',openTab)
click('lr',k=>{
 const target=k?'L':'R'
 if(seals.started()){
  if(target!==side)seals.protect(()=>buttons('lr')[k].click())
  return
 }
 // Keep the selection and pose intact until the other model is available.
 return changeSide(target,()=>{
  previousScope=null
  if(nailGroup){const next=nailGroup.find(t=>t[0]===target);if(next)id=+next[1];else nailGroup=null}
  merging='';if(mode===1&&current().tipSize)mode=0
  bend=want=0;Object.values(hands).forEach(h=>h.mixer.setTime(0))
 })
})
click('wear',i=>update({cap:!!i}));click('finishes',art=>update({art}));
click('lengthChoices',i=>update({E:[7,15,25,40][i]}))
$('len').oninput=e=>update({E:+e.target.value},'length');$('len').onchange=()=>merging='';
// Save the other fit in the same format as a saved design. Never nest backups.
function fitMode(loose,carry=false){
 if(!!current().tipSize===loose)return
 const fitted=sel[side].map((s,k)=>toFit(s,getHand().spec[k],loose,
  item=>portable({R:[item],L:[]}).R[0],saved=>adopt({R:[saved],L:[]}).R[0]))
 if(carry){
  const checks=[]
  for(const [k,t] of fitted.entries()){
   const from=sel[side][k],spec=getHand().spec[k],a=tipSpec(spec,from),b=tipSpec(spec,t)
   const next=transferDesign(from,t,a,b,['color','pattern','ink','seals','parts','finish'])
   const oldLength=from.tipSize?.length??(spec.L+(from.cap?from.E:.6))
   const len=t.tipSize?.length??(spec.L+(t.cap?t.E:.6))
   const clipped=edgeParts(faceOf(next).parts||[],{width:b.W,length:len})
   const resize=Math.abs(a.W/oldLength-b.W/len)>.01
   const face=faceOf(next),pattern=face.art||face.layer||face.seals?.length||face.weave||face.band||face.curves?.length||face.materials?.length||face.atelier?.length
    const crop=pattern?'　輪郭の外の'+[face.art||face.weave||face.band||face.curves?.length||face.materials?.length||face.atelier?.length?'柄':'',face.layer?'絵':'',face.seals?.length?'シール':''].filter(Boolean).join('・')+'は隠れます':''
    checks.push(names[k]+'　幅 '+a.W.toFixed(1)+' → '+b.W.toFixed(1)+' mm'+(resize&&pattern?'（柄の比率が変わります）':'')+crop+(clipped.length?'　縁の飾り '+clipped.join('、')+' 番':''))
   fitted[k]=next
  }
  if(!confirm('今の片手5本の柄と飾りを写し、切り替え先の表を入れ替えます。\n'+checks.join('\n')+'\n元の作品と切り替え先の寸法・裏は残ります。続けますか？'))return
 }
 if(carry)for(const [k,s] of fitted.entries()){
  if(!s.parts?.some(p=>p.lattice))continue
  const {error,patch}=linkedChange(getHand(),k,s,{},true)
  if(error){sync();note(names[k]+'　'+error);return}
  Object.assign(s,patch)
 }
 nailGroup=null;saveState();sel[side]=fitted
 for(let i=0;i<5;i++)updateCap(getHand(),i)
 mode=loose?1:0;all=false;show();panel.scrollTop=0
}
$('fitLoose').onclick=()=>fitMode(true)
$('fitHand').onclick=()=>fitMode(false)
const transferFit=document.createElement('button')
transferFit.id='fitAcross'
$('fitTabs').after(transferFit)
transferFit.onclick=()=>fitMode(!current().tipSize,true)
function resizeTips(sizes){
 const candidates=[]
 for(const [k,d] of sizes){
  const before=sel[side][k],next={...before,tipSize:d}
  const adjust=$('fitDetails').checked&&before.tipSize&&before.parts?.length
  if(adjust){
   const ratio=Math.min(d.width/before.tipSize.width,d.length/before.tipSize.length)
   next.parts=before.parts.map(p=>({...p,size:copySize(p,ratio)}))
  }
  const {error,patch}=linkedChange(getHand(),k,next,{},true)
  if(error){sync();note(names[k]+'　'+error);return false}
  if(adjust){
   if(!patch.parts)patch.parts=next.parts
   const why=checkFace(k,{...next,...patch})
   if(why){sync();note(names[k]+'　'+why);return false}
  }
  candidates.push([k,d,patch])
 }
 saveState()
 for(const args of candidates)resizeTip(...args)
 return true
}
function resizeTip(i,d,patch){
 const s=sel[side][i]
 const previous=s.inkFit?.result===s.layer&&s.inkFit?s.inkFit:{source:s.layer,size:s.tipSize}
 const layer=fitInk(previous.source,previous.size,d)
 sel[side][i]={...s,...patch,tipSize:d,layer,inkFit:layer?{...previous,result:layer}:null}
 updateCap(getHand(),i)
}
$('fitWide').onclick=()=>{
 if(!resizeTips(sel[side].map((_,k)=>[k,wideTip(k)])))return
 show();note('5枚を足用にしました。幅・長さ・丸みは1枚ずつ調整できます')
}
for(const key of ['Width','Length','Round']){
 const el=$('tip'+key)
 el.oninput=()=>{$('tip'+key+'Out').textContent=el.value+(key==='Round'?'%':' mm')}
 el.onchange=()=>{
  const prop=key.toLowerCase(),s=current()
  if(!s.tipSize||+el.value===s.tipSize[prop])return
  if(!resizeTips([[id,{...s.tipSize,[prop]:+el.value}]]))return
  unmount();mountSolo();aim(view);sync()
 }
}
function listColors(){
 list('colors',labels,col=>update({col}));buttons('colors').forEach((b,i)=>{b.hidden=i>7&&!ownColors.has(i);b.setAttribute('aria-label',labels[i]);b.title=labels[i];b.textContent='';b.style.background=colors[i]})
}
listColors()
function showShapeGroup(group){
 on('shapeTabs',group)
 buttons('shapes').forEach((b,i)=>b.hidden=Math.floor(i/10)!==group)
}
click('shapeTabs',showShapeGroup)
list('shapes',forms,j=>update({j}));buttons('shapes').forEach((b,j)=>{
 let points=[],p={L:12,W:10.25,R:7.65};
 for(let i=0;i<=40;i++)points.push(surface(p,j,11,-1,i/40));
 for(let i=0;i<=40;i++)points.push(surface(p,j,11,i/20-1,1));
 for(let i=40;i>=0;i--)points.push(surface(p,j,11,1,i/40));
 for(let i=40;i>=0;i--)points.push(surface(p,j,11,i/20-1,0));
 const endView=Array.from({length:33},(_,i)=>surface(p,j,11,i/16-1,.95))
 const apex=endView[16][2]
 const profile=endView.map(([x,,z])=>(x*1.25+10).toFixed(2)+','+(27+apex-z).toFixed(2)).join(' ')
 let coords=points.map(([x,y])=>(x*1.3+10).toFixed(2)+','+(25-y).toFixed(2)).join(' ');
 b.innerHTML='<svg viewBox="0 0 20 34"><defs><linearGradient id="g'+j+'"><stop stop-color="#c47480"/><stop offset=".29" stop-color="#f9cdd0"/><stop offset=".63" stop-color="#dfa4aa"/><stop offset="1" stop-color="#bf7886"/></linearGradient></defs><polygon points="'+coords+'" fill="url(#g'+j+')" stroke="#ad6775" stroke-width=".45"/><polyline points="'+profile+'" stroke="#973c5a" stroke-width=".95" fill="none" stroke-linecap="round"/></svg><span>'+forms[j]+'</span>';b.setAttribute('aria-label',forms[j]);b.title=forms[j]
});
$('rise').oninput=e=>update({rise:+e.target.value,peak:50},'rise')
$('curve').oninput=e=>update({pinch:+e.target.value?{left:+e.target.value,right:+e.target.value}:null},'curve')
$('rise').onchange=$('curve').onchange=$('second').onchange=()=>merging=''
const defaultSecond=art=>['#ffffff','#fff8ed','#f9d1c7','#fff5db','#fff8ed','#fff8ed','#fff1e6','#e2627e'][art||0]
$('second').oninput=e=>update({second:e.target.value},'second')
click('sheer',i=>update({sheer:i}))
$('fabric').onclick=()=>{striped=!striped;sync()}
$('wire').onclick=()=>{wire=!wire;scene.traverse(n=>{if(n.userData.w)n.visible=wire});sync()};
$('pose').onclick=()=>{if(view===4)aim();want=want?0:1;sync()};
$('reset').onclick=()=>{
 if(room!=='make'||!getHand()||stroke||!meta)return
 closeMenus()
 $('resetName').textContent=meta.name||'新しい作品'
 $('resetStatus').textContent=''
 $('resetDialog').showModal()
}
$('cancelReset').onclick=()=>$('resetDialog').close()
$('resetDialog').oncancel=e=>{if($('confirmReset').disabled)e.preventDefault()}
$('confirmReset').onclick=async()=>{
 const dialog=$('resetDialog'),at=visit
 if(!dialog.open||room!=='make'||!meta||stroke||$('confirmReset').disabled)return
 const ready=()=>dialog.open&&room==='make'&&at===visit&&!leavingCheck
 $('confirmReset').disabled=$('cancelReset').disabled=true
 $('resetStatus').textContent='初期化前の控えを保存しています…'
 try{
  await load('R')
  if(!ready())return
  if(!await retainWork()||!savedVersion||unsaved)throw Error('保存先を確認してください。')
  if(!ready())return
  await lib.rememberReset(savedVersion)
  if(!ready()||unsaved)return
  dialog.close()
  saveState();nailGroup=null;tab=0;closeMenus();wire=false;striped=false;flipped=under=false;grip=1;mode=view=bend=want=demo=0;id=1;all=true;sel={R:fresh(),L:fresh()};Object.values(hands).forEach(h=>{h.mixer.setTime(0);h.nails.forEach((n,i)=>updateCap(h,i));h.root.traverse(n=>{if(n.userData.w)n.visible=false})})
  if(await changeSide('R')&&at===visit)note('10本を初期化しました。作品の管理から初期化前に戻せます。')
 }catch(error){
  console.warn(error)
  if(ready())$('resetStatus').textContent='初期化を中止しました。通信と保存先の空き容量を確認してください。'
 }finally{$('confirmReset').disabled=$('cancelReset').disabled=false}
}
$('center').onclick=()=>{if(mode===3){turn=false;refreshTools();guideUI.inspect(0)}aim()};function mag(f){zoom=T.MathUtils.clamp(zoom*f,.51,6);size()}
$('zplus').onclick=()=>mag(1.24);$('zminus').onclick=()=>mag(1/1.24);
// A short tap with two fingers takes the last change back, with three it returns.
const gesture=chords()
stage.addEventListener('pointerdown',e=>gesture.start(e),true)
stage.addEventListener('pointermove',e=>gesture.move(e),true)
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,e=>{
 const n=gesture.end(e,ev==='pointerup')
 if(n&&mode===3&&!turn&&!guideUI.session()&&!machine.active()){
  const b=$(n===2?'undo':'redo')
  if(!b.disabled){b.click();note(n===2?'1つ戻しました':'1つ進めました')}
 }
},true)
const pts=new Map();let down,prev=0;
function distance(){const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);down=pts.size===1?e:null;if(pts.size===2)prev=distance()}
stage.onpointermove=e=>{
 let a=pts.get(e.pointerId);if(!a)return;pts.set(e.pointerId,e);
 if(pts.size===2){
  if(a.x!==e.x||a.y!==e.y)gesture.camera()
  let d=distance()
  if(mode===3){
   let span=(camera.top-camera.bottom)/stage.clientHeight
   pivot.position.x=T.MathUtils.clamp(pivot.position.x+(e.x-a.x)*span/2,-.04,.04)
   pivot.position.y=T.MathUtils.clamp(pivot.position.y-(e.y-a.y)*span/2,-.046,.046)
  }
  if(prev>0)mag(d/prev);prev=d;return
 }
 if(mode===3&&!turn&&guideUI.gesture()!=='camera'&&!(artMode&&desk.browsing()))return
 if(pts.size!==1)return;
 let dx=e.x-a.x,dy=e.y-a.y;if(down&&Math.hypot(e.x-down.x,e.y-down.y)>4)down=null;
 pivot.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler(dy*.009,dx*.009,0))).normalize();on('viewbar',-1);render=true
}
function cancelPointers(){
 machine.stop()
 if(stroke)cancelTouch()
 pts.clear();down=null;prev=0;gesture.reset();second=null
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPointers();else wake();stamp=performance.now();render=true})
window.addEventListener('blur',cancelPointers)
addEventListener('pageshow',()=>{render=true;wake()})
stage.onlostpointercapture=stage.onpointercancel=e=>{pts.delete(e.pointerId);down=null};
// The nail under the finger, or else the closest one within reach of it.
function nailAt(x,y,reach=26){
 const h=getHand(),b=stage.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2),camera)
 const hit=ray.intersectObjects([...h.nails,...h.caps.filter(Boolean)],false)[0]
 if(hit&&hit.object.parent.visible&&hit.object.visible)return hit.object.userData.f
 let best=-1,near=reach
 h.nails.forEach((n,i)=>{
  if(!n.visible)return
  const mesh=h.caps[i]||n,g=mesh.geometry,q=V();if(!g.boundingBox)g.computeBoundingBox()
  let l=Infinity,r=-Infinity,t=Infinity,u=-Infinity
  for(let c=0;c<8;c++){
   q.set(...['x','y','z'].map((a,j)=>g.boundingBox[c>>j&1?'max':'min'][a])).applyMatrix4(mesh.matrixWorld).project(camera)
   const px=b.left+(1+q.x)*b.width/2,py=b.top+(1-q.y)*b.height/2
   l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);u=Math.max(u,py)
  }
  // Between adjacent fingertips, prefer the nail aligned with the tap.
   const dx=Math.max(0,l-x,x-r),dy=Math.max(0,t-y,y-u)
   const d=Math.hypot(dx,dy)+Math.min(6,Math.abs(x-(l+r)/2)*.4)
  if(d<near){near=d;best=i}
 })
 return best
}
stage.onpointerup=e=>{
 pts.delete(e.pointerId);
 if(down&&(mode===0||wholeHand(view))&&getHand()&&!guideUI.session()){
  const k=nailAt(e.x,e.y)
  if(k>=0){previousScope=null;if(mode!==3)nailGroup=null;merging='';if(mode===3)chooseFinger(k),aim(0);else{id=k;all=false;sync()}note(names[id]+'を選択')}
 }down=null
}
window.addEventListener('orientationchange',()=>{if(stroke)cancelTouch()})
window.addEventListener('blur',()=>{if(stroke)cancelTouch()})
stage.addEventListener('wheel',e=>{e.preventDefault();mag(Math.exp(-e.deltaY*.0016))},{passive:false})
const lessons=[
 ['チップ装着',9,['幅を合わせる','根元を合わせる','先端を下ろす','確認'],['付け爪を浮かせて、自爪の両端と幅を見比べます。','チップの中心を指の向きにそろえ、根元に近づけます。','根元を支点に傾きを戻します。側面に切り替えると隙間が見えます。','両端や先端の位置を確認します。自爪に戻すには手のモデルで「自爪」を選びます。']],
 ['ワンカラー',12,['中央','左側','右側','確認'],['平筆を根元寄りに置き、毛先を少し広げて中央を先端まで塗ります。','筆を持ち上げて戻し、中央と少し重なるように左側を塗ります。','爪の丸みに筆の面を合わせ、右側を先端まで塗ります。','側面からも見て塗り残しを確認します。ここでは塗布動作だけを示します。']],
 ['フレンチ',9,['左の端','中央','右の端','確認'],['細筆で先端の左から、白い縁を描き始めます。','中央で白い部分が細くなるよう弧を描きます。','反対側へつなげて先端を白く仕上げます。','指の中心に対して左右の高さと境目を確認します。']],
 ['フラワー',11,['前半の花びら','後半の花びら','花の中心','確認'],['先が丸い道具を下ろし、小さな点を短く引いて花びらにします。','中心を囲むように手を移し、残りの花びらを描きます。','金色の点を中心に置き、まっすぐ持ち上げます。','上から花びらの間隔と中心の位置を確認します。']]
];
function applicator(type){
 return demoApplicator(type,colors[current().col])
}
let fullHand=false
function mountSolo(sample){
 const h=getHand(),design=outer()
 shell=cap(h.spec[id],sample?(under?{...design,back:{...design.back,...sample}}:{...design,...sample}):design,false,null,under&&mode===3)
 solo=under&&shell.userData.lining||shell
 if(mode===3&&outer().tipSize){h.root.visible=false;space.add(shell);shell.userData.moving=solo.userData.moving=true}
 else if(mode===3){
  if(h.caps[id])h.caps[id].visible=false
  h.nails[id].add(shell);shell.userData.moving=solo.userData.moving=true;fitBed(h.nails[id],h.spec[id],shell.userData.tip)
 }else space.add(shell)
 dress()
}
function unmount(){dispose(shell);solo=shell=null;quiet()}
// Turn to the other side of the nail. The tools then work on that side.
let told=false
function setUnder(to){
 if(seals.started()){if(to!==under)seals.protect(()=>setUnder(to));return}
 if(to&&mode===0&&editKeys().length>1&&editKeys().some(k=>!nailOf(k).cap)){note('裏側は付け爪だけを選んでください');return}
 if(to&&!current().cap){note('裏側は付け爪で飾れます',['付け爪に替える',()=>{update({cap:true});setUnder(true)}]);return}
 if(stroke)cancelTouch()
 note('');const turned=under!==to;under=to;merging=''
 if(mode===3){
  rackUI.reset()
  if(turned){if(to&&tool===6)tool=0;makeTool()}
  seals.close();unmount();mountSolo();useTools(tab);aim(0)
  if(to&&!told&&!outer().tipSize){told=true;note('裏面の点線より下は、指に付けると隠れます')}
 }else aim(under&&mode===0?1:0)
 sync();panel.scrollTop=0
}
click('sides',k=>setUnder(!!k))
$('plainBack').onclick=()=>{
 const targets=writable().filter(k=>adorned(nailOf(k).back));if(!targets.length)return
 saveState();targets.forEach(k=>{delete nailOf(k).back;updateCap(hands[k[0]],+k[1])})
 if(mode===1){unmount();mountSolo()}
 sync();undoNote('裏側の飾りを外しました')
}
$('scope').onclick=()=>{
 if(machine.active())machine.close()
 fullHand=!fullHand
 arrange();sync();syncWorkbench()
}
let ink='#fff0dc',tool=0,turn=false,stroke=null,handle=null,history=[],future=[]
// Each tool keeps the width it was last given. The file is the seventh.
const SMUDGE=7,FILL=8,standard=[2.6,.35,1.15,2.3,1.65,1.55,4,2.2,1.15],widths=[...standard],widthOf=k=>(guideUI.session()?standard:widths)[k],toolNames=['平筆','細筆','ドット','ぼかし','ラメ','消しゴム','なじませる','塗りつぶし'],toolAt=k=>k<6?k:k+1,placeOf=t=>t<6?t:t===6?-1:t-1
const inks=[['アイボリー','#fff0dc'],['白','#ffffff'],['黒','#2b2026'],['金','#d9ae5a'],['赤','#c22f45'],['ピンク','#f09cb2'],['水色','#8dbede'],['紫','#8d74b8']]
function listInks(){
 list('inks',inks.map(c=>c[0]),k=>{setInk(inks[k][1])})
 buttons('inks').forEach((b,k)=>{b.textContent='';b.title=inks[k][0];b.setAttribute('aria-label',inks[k][0]);b.style.background=inks[k][1]})
}
function setInk(value){ink=value;refreshTools();makeTool()}
listInks()
const mixNow=mixer(()=>[mode===3?(partsMode?rackUI.color():ink):colors[shown(current(),'col')??0],getHand().spec[id],outer()],value=>{
 if(mode===3&&partsMode){rackUI.recolor(value);return}
 if(mode===3){if(!inks.some(c=>c[1]===value)){inks.push([value,value]);if(inks.length>14)inks.splice(8,1);listInks()}setInk(value)}
 else{
  let col=colors.indexOf(value)
  if(col<0){col=colors.push(value)-1;labels.push(value)}
  ownColors.add(col);listColors();update({col})
 }
},{
 brush:()=>room==='make'&&mode===3&&tab===2&&!machine.active()&&tool!==6,
 active:()=>room==='make',
 canReplace:()=>room==='make'&&!stroke&&!seals.started()&&tab===1,
 get:()=>room==='make'?meta?.swatches:[],
 set:value=>{if(room==='make'&&meta){meta.swatches=swatchesOf(value);touched()}},
 groups:()=>colourGroups(sel,colors,names),
 replace:(groups,from,to)=>{
  if(stroke||seals.started()||room!=='make'||tab!==1)return false
  const next=replaceColours(sel,groups,from,to,value=>{
   let i=colors.indexOf(value)
   if(i<0){i=colors.push(value)-1;labels.push(value)}
   ownColors.add(i);return i
  },{strokes:recolourPen,powders:recolourDust})
  if(sel===next)return false
  saveState();const changes=changedNails(sel,next);sel=next
  for(const [h,k] of changes)if(hands[h])updateCap(hands[h],k)
  if(mode===1){unmount();mountSolo()}
  listColors();sync();undoNote('色を置き換えました')
  return true
 }
})
const resetColourPanel=mixNow.reset
mixNow.reset=()=>{drawerPositions.clear();resetColourPanel()}
$('chooseSecond').onclick=()=>mixNow($('second'))
// Reuse the same library for any colour field, including dynamically created
// gradient stops. Native picking remains available from the mixer's 目標 swatch.
panel.addEventListener('click',e=>{
 if(room!=='make'||!e.target.matches('input[type="color"]:enabled')||stroke)return
 e.preventDefault();mixNow(e.target)
},true)
$('jMix').onclick=$('ink').onclick=$('mixBase').onclick=mixNow
click('reflection',reflection=>update({reflection:reflection===1?undefined:reflection}))
click('surface',finish=>update({finish}))
let artMode=false,desk,partsMode=false,grip=1,flipped=false,align=false,anchor=false
let cursor={u:.76,v:.45},alignPlaced=false
// Aiming and working are two separate things. While `sighting` is on, one finger
// moves the sample, and a tap of a second finger or the button puts it down.
let armed=false,picking=false
const habit={put:recall('aimPut')!=='0',draw:recall('aimDraw')==='1'}
const putting=()=>partsMode||seals.active()
const canSight=()=>mode===3&&!guideUI.session()&&!machine.active()&&!(seals.active()&&!seals.quick())&&!(artMode&&!desk.drawable())
const sighting=()=>canSight()&&habit[putting()?'put':'draw']
// Numbers about the brush are for those who ask for them.
let figures=recall('figures')==='1'
$('figures').checked=figures;$('figures').onchange=()=>{figures=$('figures').checked;remember('figures',Number(figures));render=true}
const partError=parts=>collision(solo.geometry,parts,solo,outer().tipSize?null:getHand(),id)
const rackUI=rack({$,list,buttons,on,aimBar,items:()=>work().parts||[],save:parts=>{
 const warning=parts.length>=(work().parts?.length||0)&&partError(parts)
 if(warning){note(warning);decorateNail(solo,work().parts);render=true;return}
 const added=parts.length>(work().parts?.length||0)
 const more=under&&added&&solo.userData.covers(parts.at(-1))
 saveState();work().parts=parts;commitLayer(work().layer)
 if(added&&partsMode)undoNote(titleOf(side+id)+'に'+partNames[parts.at(-1).kind]+'を配置'+(more?'。装着すると隠れます':''))
 else if(more)note('この場所は、指に付けると隠れます')
},mesh:()=>solo,redraw:()=>render=true,note,undoNote,clash:parts=>partError(parts),ready:()=>partsMode&&mode===3&&!turn&&!stroke,under:()=>under,
 span:()=>{const s=outer(),p=tipSpec(getHand().spec[id],s);return [p.W,p.L+s.E]}})
const machine=drill({
 $,on,click,sheet,get cpu(){return !renderer?.isWebGLRenderer},side:()=>side,id:()=>id,
 grip:()=>grip,facing:()=>flipped,customer:getHand,source:()=>hands.R,target:()=>getHand().nails[id],turn:()=>turn,
 enabled:()=>mode===3&&!guideUI.session()&&!artMode&&!partsMode&&!under,cap:()=>current().cap,nail:work,solo:()=>solo,
 save:saveState,commit:commitLayer,render:()=>render=true,sync:syncWorkbench,shed:shedFilm,
 over:c=>overStroke(c,work().seals,ratio()),
 prepare:()=>{fullHand=false;turn=align=anchor=alignPlaced=false;tool=0;aim(0)}
})
// The practice film belongs to the machine. It leaves with it, also from the
// list of changes, so that it can never end up on a finished work.
function shedFilm(){
 const film=n=>n?.layer?.drillFilm,wearing=all=>['R','L'].flatMap(h=>all[h].map((s,k)=>[h,k,s.cap?s:s.natural])).filter(n=>film(n[2]))
 const lost=wearing(sel);if(!lost.length)return
 while(history.length&&wearing(history.at(-1).sel).length)history.pop()
 if(history.length)history.pop()
 future=[];merging=''
 for(const [h,k,n] of lost){
  n.layer=n.layer.drillBase||null
  if(mode===3&&solo&&h===side&&k===id){unmount();mountSolo();editedCap=[getHand(),id]}
  else if(hands[h])updateCap(hands[h],k)
 }
 touched();refreshHistory();render=true;note('練習用の膜を外しました')
}
function facePivot(){
 pivot.rotateOnWorldAxis(V(0,0,1),Math.PI)
}
$('facing').onclick=()=>{
 if(stroke)cancelTouch()
 machine.reorient();flipped=!flipped;facePivot();pivot.position.x*=-1;pivot.position.y*=-1
 refreshFacing();if(artMode)desk.refresh();if(mode===2)step();render=true
}
function refreshFacing(){
 $('facing').classList.toggle('on',flipped)
 $('facing').setAttribute('aria-pressed',flipped)
 $('facing').title=flipped?'元の向きに戻す':'指先が手前に来る向きで見る'
}
function hold(i){
 if(stroke)cancelTouch()
 machine.reorient()
 grip=i?-1:1;on('grip',i);on('demoGrip',i);machine.sync()
 if(mode===2)step()
 render=true
}
click('grip',hold);click('demoGrip',hold)
function revealArt(){
 if(!artMode||mode!==3||desk.browsing())return
 const box=document.querySelector('aside'),art=$('artPanel')
 const y=art.getBoundingClientRect().top-box.getBoundingClientRect().top
 const end=$('artGuide').getBoundingClientRect().bottom-box.getBoundingClientRect().top
 if(end>box.clientHeight-8||y<0)box.scrollTop+=y-8
}
// Stickers are records of their own. A whole sheet also counts as something to peel.
const wholeSheet=l=>!!l?.some(s=>s.kind==='gel')
function keepSeals(s,list){
 if(wholeSheet(list)&&!wholeSheet(s.seals))rememberSheet(s)
 if(!wholeSheet(list)&&wholeSheet(s.seals))forgetSheet(s)
 s.seals=list
}
function putSeals(list){keepSeals(work(),list);commitLayer(work().layer,true)}
function commitDrawing(next,item,paint=true){
 const face=work(),old=face.layer
 if(next!==old&&next&&!guideUI.session()){
  if(item)attachStroke(next,old,item)
  else if(!next.strokes&&(old?.strokes||face.seals?.length))captureChange(old,next)
 }
 if(face.seals?.length){
  const top=next?.strokes?.items.at(-1)
  const append=paint&&top&&top!==old?.strokes?.items.at(-1)?top:null
  if(append||!next||old?.strokes&&!paint)keepSeals(face,coveredSeals(face.seals,next,face.band,append))
 }
 commitLayer(next)
}
const veil=o=>sealedOptics(clippedLight(o,work(),ratio()),work().seals,ratio())
const seals=transfers({
 target:()=>side+id+(under?'裏':'表'),label:()=>titleOf(side+id)+(under?'裏':'表'),
 solo:()=>solo,work,save:saveState,render:()=>render=true,ratio,undoNote,put:putSeals,
 plain:()=>polish({...look(),seals:null},false,ratio(),false,tipSpec(getHand().spec[id],look())).image,
 bar:text=>{if(partsMode)return;$('partBar').hidden=!text;if(text){$('jTitle').textContent=text;$('jRemove').disabled=$('jCopy').disabled=false}render=true},
 front:()=>{turn=false;aim(0,false);refreshTools()},
 turn:()=>{turn=true;refreshTools()},
 cure:()=>{$('stage').classList.add('activeLight');setTimeout(()=>$('stage').classList.remove('activeLight'),550)},
 note,on,click,out:()=>under?-1:1,ready:()=>!turn&&(!stroke||stroke.action==='sight')
})
// Each tab of the workbench owns one kind of decoration.
function useTools(k){

 machine.close()
 if(k===2)$('width').value=widthOf(tool)
 partsMode=k===5;artMode=k===3;turn=false;alignPlaced=align=anchor=armed=picking=false
 if(k===4)seals.open()
 else seals.close()
 if(artMode)desk.open()
 syncWorkbench()

}
// One bar on the nail serves whichever piece is chosen there.
const piece=()=>seals.active()?seals:rackUI
$('jRemove').onclick=()=>piece().take();$('jCopy').onclick=()=>piece().double()
$('hoverOnly').onclick=()=>{align=!align;alignPlaced=false;anchor=!align;turn=false;syncWorkbench()}
const quickBar=$('brushShortcuts')
let previousBrush=1
function quickTools(){
 quickBar.hidden=room!=='make'||tab!==2||mode!==3||!$('keepBrush').checked||machine.active()
 if(quickBar.hidden)return
 if([0,1].includes(tool))previousBrush=tool
 $('hotInk').style.setProperty('--brush-ink',ink)
 $('hotBrush').textContent=toolNames[previousBrush]
 $('hotBrush').setAttribute('aria-pressed',tool===previousBrush)
 $('hotErase').setAttribute('aria-pressed',tool===5)
}
$('hotInk').onclick=mixNow
$('hotBrush').onclick=()=>buttons('tools')[previousBrush].click()
$('hotErase').onclick=()=>buttons('tools')[5].click()
$('hotUndo').onclick=()=>$('undo').click()
$('keepBrush').checked=recall('brush-shortcuts')==='1'
$('keepBrush').onchange=()=>{remember('brush-shortcuts',Number($('keepBrush').checked));quickTools()}
$('showLoupe').checked=recall('show-loupe')==='1'
$('showLoupe').onchange=()=>{remember('show-loupe',Number($('showLoupe').checked));render=true}
$('aimDistance').value=recall('aim-distance')||0
function distanceText(){
 const delta=+$('aimDistance').value
 $('aimDistanceText').textContent=delta?(delta>0?'+':'')+delta+' px':'標準'
}
distanceText()
$('aimDistance').oninput=()=>{distanceText();remember('aim-distance',$('aimDistance').value);size()}
$('resetAim').onclick=()=>{$('aimDistance').value=0;$('aimDistance').oninput()}
function syncWorkbench(){
 const st=guideUI.job()
 const canPlace=mode===3&&(!st||st.type==='art')&&!guideUI.session()?.u.blocked
 if(!canPlace)partsMode=artMode=false
 machine.sync()
 $('studio').classList.toggle('art',artMode);$('artPanel').hidden=!artMode
 if(artMode){if(tool===6)tool=0;desk.refresh()}
 $('hud').hidden=$('workbench').hidden=mode!==3||guideUI.gesture()==='camera'||partsMode||seals.active()||artMode&&desk.browsing()
 $('studio').classList.toggle('isParts',partsMode)
 $('paintKit').hidden=partsMode||seals.active();$('jewels').hidden=!partsMode
 $('ink').hidden=partsMode||seals.active()||st?.type==='file'
 $('hoverOnly').classList.toggle('on',align)
 $('hoverOnly').setAttribute('aria-pressed',align)
 $('hoverOnly').textContent=align?(st?.type==='rub'||tool===6||machine.active()?'ここから作業':'ここから描く'):'位置合わせ'
 on('grip',grip===1?0:1);on('demoGrip',grip===1?0:1);$('demoGrip').hidden=mode!==2||demo===0;refreshFacing()
 if(partsMode)rackUI.refresh();else if(seals.active()&&seals.quick())seals.refresh();else $('partBar').hidden=true
 if(mode===3)refreshTools()
 else quickTools()
 aimBar()
 stripMode()
 render=true
}
function refreshTools(){
 machine.sync()
 quickTools()
 $('ink').firstElementChild.style.background=ink
 $('file').title=current().cap?'先端を削る':'付け爪で使えます'
 on('inks',inks.findIndex(c=>c[1]===ink))
 $('file').classList.toggle('on',tool===6&&!turn&&!machine.active());$('file').setAttribute('aria-disabled',!current().cap)
 $('filing').hidden=tool!==6;$('flow').disabled=tool===6
 $('work').lastElementChild.textContent=machine.active()||tool===6&&!artMode&&!partsMode&&!seals.active()?'削る':partsMode||seals.active()?'置く':'描く'
 const aims=sighting();$('sight').hidden=!canSight();$('sight').classList.toggle('on',!turn&&aims);$('sight').setAttribute('aria-pressed',!turn&&aims)
 $('work').classList.toggle('on',!turn&&!aims);$('work').setAttribute('aria-pressed',!turn&&!aims);$('rotate').setAttribute('aria-pressed',turn)
 $('rotate').classList.toggle('on',turn)
 $('wval').textContent=(+$('width').value).toFixed(2)+' mm'
 $('brushSelect').textContent=tool===6?'ヤスリ':toolNames[placeOf(tool)]
 $('widthSelect').textContent=$('wval').textContent
 $('widthSelect').hidden=tool===FILL&&!artMode
 $('colourSelect').style.setProperty('--ink',ink)
 $('colourSelect').setAttribute('aria-label','筆の色 '+ink)
 $('fval').textContent=$('flow').value+'%'
 refreshHistory()
 if(lifted!==offFinger())arrange()
 $('dToggle').classList.toggle('on',machine.active())
 on('tools',turn||machine.active()?-1:placeOf(tool))
 $('ways').hidden=!!guideUI.session()||artMode||tool===6
 lineShelf.refresh(mode===3&&!artMode&&!partsMode&&!seals.active()&&!machine.active()&&!guideUI.session()&&tool!==6)
 adjustFinish(mode===3&&artMode&&!desk.browsing()&&!guideUI.session())
 $('widthLine').hidden=tool===FILL&&!artMode;$('pick').classList.toggle('on',picking);$('pick').setAttribute('aria-pressed',picking);$('pick').hidden=!!guideUI.session()||artMode
 if(partsMode)rackUI.refresh();else if(seals.active()&&seals.quick())seals.repaint()
 aimBar();trial();render=true
}
function makeTool(){
 if(machine.active()){
  const key='electric'+machine.head()
  if(handle?.userData.key!==key){
   release(handle);handle=handpiece(machine.head());handle.userData.key=key;scene.add(handle)
  }
  return
 }

 const act=guideUI?.gesture(),t=artMode?desk.tool():''
 const kind=['magnet','spray','stamp','reverse','stencil','sticker','foil'].includes(t)?t:null
 const key=act==='rub'?(guideUI.job()?.careTool??(tool===3?7:8)):kind?kind+(t==='magnet'?$('magShape').value:''):artMode?(['dot','drop','bloom','glue','jewel'].includes(t)?2:['sponge','aurora','mirror','polar'].includes(t)?3:1):tool===SMUDGE?3:tool===FILL?2:tool
 if(mode!==3||handle?.userData.key===key)return
 release(handle);handle=kind?specialTool(kind,$('magShape').value):instrument(key);handle.userData.key=key;scene.add(handle)
 render=true
}
function currentFilm(str,e){
 let force=+$('force').value/100
 if(e?.pointerType==='pen'&&e.pressure>0)force=Math.min(1,force*2*e.pressure)
 return {...brushFilm(force,+$('angle').value,str?.speed??10,+$('eta').value,+$('flow').value/100,str?.distance??0),force}
}
function footprint(film=currentFilm()){
 if(machine.active())return machine.area()
 if(artMode){
  const t=desk.tool(),brush=['brush','magpaint','duo','sheer','dry'].includes(t)
  const d=t==='magnet'?3:+$('width').value*(brush?film.width:t==='spray'?.25+.015*+$('sprayGap').value:1)
  return {rx:d/2,ry:t==='duo'?d*.5*film.aspect:d/2,diameter:d}
 }
 const pass=guideUI.job()?.effect
 return contact(tool,+$('width').value,film,guideUI.gesture(),(radii[pass]||80)*getHand().spec[id].W/256)
}
function pointerRay(){
 const ray=new T.Raycaster()
 camera.updateMatrixWorld();scene.updateMatrixWorld(true)
 ray.setFromCamera(new T.Vector2(cursor.u*2-1,1-2*cursor.v),camera)
 return ray
}
// On shared triangle edges rounding can lose both adjacent intersections.
// A retry on both sides is restricted to sub-micron gaps inside the visible face.
function hitNail(ray){
 const hit=ray.intersectObject(solo,false)[0]
 if(hit)return hit
 const origin=ray.ray.origin
 let first
 const x=origin.x,y=origin.y
 try{
  for(const sign of [1,-1]){
   origin.x=x+sign*1e-8;origin.y=y+sign*4e-9
   const near=ray.intersectObject(solo,false)[0]
   if(!isFace(near))return
   if(first&&first.point.distanceTo(near.point)<1e-6)return first
   first=near
  }
 }finally{origin.set(x,y,origin.z)}
}
function positionTool(){
 const filing=tool===6&&!artMode&&!partsMode&&!turn
 $('hud').classList.toggle('quiet',!$('aimBar').hidden||!(figures||inLesson()||machine.active()||align||filing||turn&&view===4||!turn&&artMode&&!desk.browsing()&&desk.tool()==='magnet'))
 $('hud').classList.toggle('plain',!figures&&filing&&!inLesson())
 const dot=$('touchPoint')
 dot.hidden=stroke?.pointer.pointerType!=='touch'||turn||mode!==3||!stroke.insideStage
 if(!dot.hidden)Object.assign(dot.style,{left:cursor.u*100+'%',top:cursor.v*stage.clientHeight+'px'})
 const ring=$('footprint'),act=guideUI.gesture(),focus=$('partFocus')
 focus.hidden=true
 const sheetAt=mode===3&&!turn&&solo&&seals.focus()
 if(sheetAt){
  const g=solo.geometry,hit=triangleAt(g.attributes.position.array,g.attributes.uv.array,g.index.array,sheetAt.x,sheetAt.y)
  if(hit){
   const q=solo.localToWorld(V(...hit.point)),scale=stage.clientHeight/(camera.top-camera.bottom),d=.51*sheetAt.size*getHand().spec[id].W*.001*scale+8
   focus.hidden=false
   Object.assign(focus.style,{left:stage.clientWidth/2+q.x*scale+'px',top:stage.clientHeight/2-q.y*scale+'px',width:d+'px',height:d+'px'})
  }
 }
 if(mode===3&&partsMode&&!turn&&solo){
  const item=rackUI.selection()
  if(item&&item.visible){
   const point=item.getWorldPosition(V()),scale=stage.clientHeight/(camera.top-camera.bottom)
   const d=item.scale.x*scale+4
   focus.hidden=false
   Object.assign(focus.style,{left:stage.clientWidth/2+point.x*scale+'px',top:stage.clientHeight/2-point.y*scale+'px',width:d+'px',height:d+'px'})
  }
 }
 const sample=mode===3&&!turn&&solo&&partsMode&&rackUI.sampleNode(),hold=focus.hidden&&sample||null
 if(hold){
  const q=hold.getWorldPosition(V()),scale=stage.clientHeight/(camera.top-camera.bottom),d=hold.scale.x*scale+4;focus.hidden=false
  Object.assign(focus.style,{left:stage.clientWidth/2+q.x*scale+'px',top:stage.clientHeight/2-q.y*scale+'px',width:d+'px',height:d+'px'})
 }
 focus.classList.toggle('sample',!!hold||!!sheetAt&&!!seals.ghost())
 axisGuide()
 if(mode!==3||!solo||turn||partsMode||seals.active()||act==='camera'||artMode&&!desk.drawable()){
  ring.hidden=true;if(handle)handle.visible=false
  if(artMode){$('film').textContent='';$('contactStatus').textContent=$('aTitle').textContent}
  if(turn)$('contactStatus').textContent=view===4&&!guideUI.session()?'爪をタップすると、その指に移ります':'ドラッグで向きが変わります'
  return
 }
 makeTool()
 const ray=pointerRay(),inside=stroke?.insideStage!==false&&isFace(hitNail(ray))
 const foot=stroke?.foot||footprint(),scale=stage.clientHeight/(camera.top-camera.bottom)/1000
 const angle=tool===6&&act==='draw'?+$('fileAngle').value:+$('angle').value
 mountTool(handle,ray.ray.origin,foot,grip,angle,artMode?$('aColor').value:ink)
 if(handle.userData.align)handle.userData.align(+$('axis').value+(flipped?180:0),+$('gap').value,grip)
 if(artMode&&desk.tool()==='magnet')$('film').textContent='磁石 '+$('gap').value+' mm'
 ring.hidden=false
 if(stroke?.action!=='pick')ring.style.background=sighting()&&!stroke?.mark&&tool!==6&&act==='draw'&&!artMode&&![5,SMUDGE].includes(tool)?ink+(tool===3?'70':'b0'):''
 ring.className=[inside?'':'out',align?'aim':'',tool===6&&act==='draw'?'file':''].join(' ')
 Object.assign(ring.style,{left:cursor.u*100+'%',top:cursor.v*stage.clientHeight+'px',width:foot.rx*2*scale+'px',height:foot.ry*2*scale+'px'})
 if(machine.active()){
  const msg=align?'位置合わせ中 ・ 切削なし':machine.status(inside)
  if($('contactStatus').textContent!==msg)$('contactStatus').textContent=msg
  return
 }
 const size=foot.diameter.toFixed(2)+' mm'
 const rasping=tool===6&&act==='draw'&&!artMode
 const touch=rasping&&inside&&fileEdge(solo.geometry.attributes.position,solo.matrixWorld.elements).some(q=>fileContact(q,[(ray.ray.origin.x-solo.matrixWorld.elements[12])*1000,(ray.ray.origin.y-solo.matrixWorld.elements[13])*1000],foot))
 if(rasping)ring.classList.toggle('out',!touch)
 const prefix=align?'位置合わせ中 ・ 塗布なし':anchor?'次のドラッグはこの位置から':rasping?(touch?'先端に接触':'先端から離れています'):inside?'爪の上':'爪の外 ・ 塗布なし'
 const txt=artMode&&desk.tool()==='magnet'?(+$('gap').value?'非接触 ・ ':'接触 ・ 停止中　')+$('axis').value+'°　距離 '+$('gap').value+' mm':rasping&&!figures&&!inLesson()?prefix:prefix+'　'+(act==='light'?'反射位置':tool===6&&act==='draw'?'削り幅 ': '接触幅 ')+(act==='light'?'':size)
 if($('contactStatus').textContent!==txt)$('contactStatus').textContent=txt
}
// Where copies of the line will appear.
function axisGuide(){
 const line=$('mirrorAxis'),w=mode===3&&solo&&!turn&&!artMode&&!putting()&&!machine.active()&&tool<8&&tool!==6?ways().mirror:''
 line.hidden=!w;if(!w)return
 const a=screenAt(.5,w==='side'?.03:.47),b=screenAt(.5,w==='side'?.95:.53);if(!a||!b){line.hidden=true;return}
 line.classList.toggle('point',w!=='side')
 Object.assign(line.style,{left:(a.u+b.u)*50+'%',top:Math.min(a.v,b.v)*100+'%',height:Math.abs(a.v-b.v)*100+'%'})
}
function pointerCursor(e,str){
 const b=stage.getBoundingClientRect()
 const u=(e.clientX-b.left)/b.width+(str?.dx||0),v=(e.clientY-b.top)/b.height+(str?.dy||0)
 cursor={u:Math.max(0,Math.min(1,u)),v:Math.max(0,Math.min(1,v))}
 render=true
 return u>=0&&u<=1&&v>=0&&v<=1
}
function putDownMachine(){if(machine.active()){machine.close();syncWorkbench()}}
list('tools',toolNames,i=>{const k=toolAt(i);putDownMachine();tool=k;armed=picking=false;facingFront();$('width').value=widthOf(k);refreshTools();makeTool()})
buttons('tools').forEach((b,k)=>{
 let tips=['M9 36H21L23 52Q15 54 7 52Z','M11 36H19Q18 49 15 56Q12 49 11 36','M14 36H16V46H14Z M20 50A5 5 0 1 1 10 50A5 5 0 1 1 20 50','M10 36Q1 53 15 54Q29 53 20 36Z','M11 36L4 50Q15 55 26 50L19 36Z','M9 36H21V51Q15 56 9 51Z','M10 36Q3 47 9 54Q15 58 21 54Q27 47 20 36Z','M15 34Q26 47 15 56Q4 47 15 34Z']
 b.innerHTML='<svg viewBox="0 0 30 58"><defs><linearGradient id="metal'+k+'"><stop stop-color="#986043"/><stop offset=".4" stop-color="#fff1ce"/><stop offset="1" stop-color="#a05c3c"/></linearGradient></defs><rect x="10" y="1" width="10" height="30" rx="4" fill="#472034"/><path fill="'+['#8d4a39','#672538','#ba8862','#e8b499','#be974e','#e5a6b0'][k]+'" d="'+tips[k]+'"/><path fill="url(#metal'+k+')" d="M10 23H20L22 38H8Z"/></svg>'+toolNames[k]
})
$('fileAngle').oninput=$('eta').onchange=$('flow').oninput=refreshTools
$('width').oninput=()=>{if(!artMode&&!guideUI.session())widths[tool]=+$('width').value;refreshTools();trial(true)}
// Drawing on the whole-hand view would be too small to aim, so return to the finger.
function facingFront(){
 const was=turn;turn=false
 if(mode===3&&was&&!guideUI.session()){
  scene.updateMatrixWorld(true)
  if(view===4||solo.matrixWorld.elements[10]*(under?-1:1)<-.3||view===(under?0:3))aim(0,false)
 }
}
$('rotate').onclick=()=>{if(turn)facingFront();else turn=true;anchor=alignPlaced=armed=picking=false;refreshTools()}
function choose(aims){
 const k=putting()?'put':'draw';habit[k]=aims;remember(k==='put'?'aimPut':'aimDraw',Number(aims));armed=false
 if(turn)$('rotate').click();else if(canSight()&&view)aim(0)
 if(aims&&!putting())seekNail()
 refreshTools();askArt()
}
$('work').onclick=()=>{if(!canSight()){if(turn)$('rotate').click()}else choose(false)}
$('sight').onclick=()=>{choose(true);if(!recall('sighted')){remember('sighted',1);note(putting()?'見本を動かして、下のボタンで付けます':'丸い印を動かして、下のボタンで描き始めます')}}
{
 for(const [k,el] of [$('file'),$('dToggle')].entries())el.firstElementChild.innerHTML='<svg viewBox="0 0 30 58"><rect x="10" y="1" width="10" height="24" rx="4" fill="'+['#dcb9a4','#472034'][k]+'"/><path fill="'+['#b98a78','#b7a9ad'][k]+'" stroke="#7b5a55" stroke-width=".8" d="'+[ 'M9 22H21V52Q15 57 9 52Z','M8 24H22L19 40H17V54Q15 57 13 54V40H11Z'][k]+'"/></svg>'
}
$('goFile').onclick=()=>{openTab(2);if(mode===3)$('file').click()}
$('loose').onclick=()=>{mode=mode===1?0:1;show();closeMenus()}
function sheet(){
 let a=document.createElement('canvas');a.width=512;a.height=896;return a
}
document.addEventListener('pointerdown',e=>{
 if(stroke&&!stage.contains(e.target)&&!$('aimGo').contains(e.target))cancelTouch()
},true)
// Shapes, colours and every kind of decoration share one list of changes.
let merging=''
function refreshHistory(){
 const title=history.at(-1)?.action
 $('undo').disabled=!history.length;$('redo').disabled=!future.length
 $('undo').title=title?'戻す　'+title:'戻す'
 $('undo').setAttribute('aria-label',$('undo').title)
}
function snapshot(){
 if(!guideUI.session())return {sel:cloneAll(sel),lighting:desk.capture(),under}
 const {file,layer,parts,artBase,chosen,seq,removal,sheetKind,sheetBase}=work()
 return {lighting:desk.capture(),file,layer,parts,artBase,chosen,seq,removal,sheetKind,sheetBase}
}
function restoreDesign({sel:next,lighting,under:back}){
 const switched=!!current().tipSize!==!!next[side][id].tipSize
 const changed=changedNails(sel,next),here=changed.some(([s,k])=>s===side&&(k===id||mode===0))
 sel=next
 // The way back also returns to the side on which the change was made.
 if(back&&mode===0&&!tab)tab=1
 back=!!back&&(!here||current().cap)&&mode!==2
 const turned=back!==under;under=back
 for(const [s,k] of changed)if(hands[s]&&!(mode===3&&s===side&&k===id))updateCap(hands[s],k)
 if(switched){mode=current().tipSize?1:0;show();return}
 if(changed.length&&!here){
  // Show the finger that was just changed rather than changing it out of sight.
  const [s,k]=changed.find(([s])=>s===side)||changed[0]
  id=k;all=false
  if(s===side)show(false);else changeSide(s)
  return
 }
 if(mode===3){
  const sheet=seals.active()
  if(sheet)seals.close()
  if(tool===6&&!current().cap)tool=0
  $('film').textContent='';commitLayer(work().layer,true)
  const q=pivot.quaternion.clone(),p=pivot.position.clone(),z=zoom;if(turned){turn=false;rackUI.reset();aim(0)}else aim(view,false),pivot.quaternion.copy(q),pivot.position.copy(p),zoom=z
  if(sheet)seals.open()
  if(artMode){turn=desk.completed();if(!turn)aim(0,false);desk.restore(lighting)}
  sync();syncWorkbench();return
 }
 if(mode===1){unmount();mountSolo()}
 if(turned)aim(under&&mode===0?1:0)
 else{const q=pivot.quaternion.clone();aim(view,false);pivot.quaternion.copy(q)}
 sync()
}
function restore(state){
 merging='';touched();dropOffer()
 if(state.sel)restoreDesign(state);else restoreStep(state)
 refreshHistory()
}
function restoreStep({file,layer,parts,artBase,chosen,seq,removal,sheetKind,sheetBase,lighting}){
 Object.assign(work(),{file,parts,artBase,chosen,seq,removal,sheetKind,sheetBase})
 $('film').textContent=''
 const fromSheet=seals.active()
 if(fromSheet)seals.close()
 commitLayer(layer,true)
 if(fromSheet){turn=false;syncWorkbench()}
 if(artMode){turn=desk.completed();if(!turn)aim(0,false);desk.restore(lighting);refreshTools()}
 if(partsMode)rackUI.refresh()
}
function saveState(merge=''){
 touched();dropOffer()
 if(merge&&merge===merging)return
 merging=merge
 history.push(snapshot());if(history.length>30)history.shift();future=[];refreshHistory()
}
function commitLayer(layer,restoring=false){
 if(!restoring&&!guideUI.session())freeCoat(work(),layer)
 touched();work().layer=layer;if(!guideUI.session())editedCap=[getHand(),id];unmount();mountSolo();makeTool();refreshTools();guideUI.mark();if(artMode){desk.refresh();refreshTools()}render=true
}
$('undo').onclick=()=>{if(stroke)return;if(seals.started()){seals.protect(()=>useTools(4),false);return}if(history.length){note('');const s=history.pop();future.push({...snapshot(),under:s.under});restore(s)}}
$('redo').onclick=()=>{if(stroke)return;if(future.length){const s=future.pop();history.push({...snapshot(),under:s.under});restore(s)}}
const finishing=finisher()
function finisher(){
 // The kind that was used last comes back with its depth and colour.
 let wish={kind:1,deep:0,color:'#e9c46a'}
 const of=k=>holder(nailOf(targetKey(k))),count=what=>aimed().reduce((n,k)=>n+(what==='art'?Number(!!(of(k)?.layer||of(k)?.curves?.length)):of(k)?.[what]?.length||0),0)
 const put=(change,merge='')=>{wish={...wish,...change};update({coat:{...wish}},merge)}
 const coatFor=k=>k?{...wish,kind:k,...(k===6&&wish.kind!==6?{color:'#c8426b'}:k===3&&wish.kind!==3?{color:'#e9c46a'}:{})}:null
 click('coatKinds',k=>k?put(coatFor(k)):update({coat:null}))
 click('coatDeep',deep=>put({deep}))
 $('coatColor').oninput=e=>put({color:e.target.value},'coat');$('coatColor').onchange=()=>merging=''
 $('coatBoth').onclick=async()=>{
  const other=side==='R'?'L':'R',here=side,coat=shown(current(),'coat'),at=visit,back=under,focus=id
  if(!coat)return
  await load(other)
  if(visit!==at||side!==here||mode===3||under!==back||id!==focus||shown(current(),'coat')!==coat)return
  hands[other].root.visible=false
  const changed=[]
  let total=0
  for(const h of ['R','L'])for(let k=0;k<5;k++){
   const s=sel[h][k]
   if(under&&!s.cap)continue
   total++
   if(plain(s,'coat')===plain(current(),'coat'))continue
   changed.push([h,k,s])
  }
  if(!changed.length){note('両手'+total+'本はすでに同じ仕上げです');return}
  if(!confirm((under?'裏':'表')+'の仕上げを両手'+total+'本にそろえますか？ 変更は'+changed.length+'本です。'+(total<10?'自爪の裏は対象外です。':'')))return
  saveState()
  for(const [h,k,s] of changed){
   Object.assign(under?s.back??={}:s.cap?s:work(s),{coat});updateCap(hands[h],k)
  }
  const n=changed.length
  if(mode===1){unmount();mountSolo()}
  sync();undoNote('両手'+total+'本を「'+coats[coat.kind]+'」にそろえました（変更は'+n+'本）')
 }
 const words={parts:'パーツを外しました',seals:'シールをはがしました',art:'描いた絵を消しました',all:'飾りをすべて落としました'}
 function off(what){
  const h=getHand(),list=aimed().filter(k=>{
   const s=of(k)
   return s&&(what==='all'||(what==='art'?!!(s.layer||s.curves?.length):s[what]?.length))
  })
  if(!list.length||mode===3)return
  const amount=k=>list.reduce((n,i)=>n+(of(i)?.[k]?.length||0),0)
  const items=[]
  if(what==='all'||what==='parts')items.push('パーツ '+amount('parts')+'個')
  if(what==='all'||what==='seals')items.push('シール '+amount('seals')+'枚')
  if(what==='all'||what==='art')items.push('手描きの絵・線')
  if(what==='all')items.push('色の柄・光沢、素材 '+amount('materials')+'層、立体の模様 '+amount('atelier')+'層、仕上げ')
  const target=list.map(k=>titleOf(targetKey(k))).join('、')
  if(!confirm(target+'の'+(under?'裏':'表')+'から'+items.join('、')+'を外しますか？'))return
  saveState()
  for(const k of list){
   const s=of(k),all=what==='all'
   if(all||what==='parts')s.parts=[]
   if(all||what==='seals')if(s.seals)keepSeals(s,[])
   if(all||what==='art'){delete s.curves;delete s.artBase;freeCoat(s,null);s.layer=null;if(s.seals?.length)s.seals=revealSeals(s.seals)}
   if(all){
    s.coat=null;s.art=0;delete s.second;delete s.weave;delete s.band;delete s.gradient;delete s.reflection;delete s.materials;delete s.atelier
    if(!under){s.finish=0;if(s.naturalBase)s.sheer=3}else delete s.finish
    if(under&&!adorned(s))delete nailOf(targetKey(k)).back
   }
   const dest=targetKey(k);updateCap(hands[dest[0]],+dest[1])
  }
  if(mode===1){unmount();mountSolo()}
  sync();undoNote(words[what])
 }
 for(const [key,what] of [['offParts','parts'],['offSeals','seals'],['offArt','art'],['offAll','all']])$(key).onclick=()=>off(what)
 return {coatFor,refresh(){
  const c=shown(current(),'coat'),group=editKeys().length>1,mixed=group&&editKeys().some(k=>!sameCoat(shown(nailOf(k),'coat'),c))
  if(c)wish={...c}
  on('coatKinds',mixed?-1:c?c.kind:0);on('coatDeep',c?c.deep:-1)
  $('coatMore').hidden=!c||mixed;$('coatTint').hidden=!c||!coloured(c.kind);$('coatColor').value=wish.color
  const [p,s,a]=['parts','seals','art'].map(count)
  $('offParts').textContent='パーツを外す'+(p?'（'+p+'個）':'');$('offParts').disabled=!p
  $('offSeals').textContent='シールをはがす'+(s?'（'+s+'枚）':'');$('offSeals').disabled=!s
  $('offArt').textContent='描いた絵を消す'+(a&&group?'（'+a+'本）':'');$('offArt').disabled=!a
  $('offAll').disabled=!aimed().some(k=>{const s=of(k);return s&&(under?adorned(s):s.cap?s.art||s.finish||s.reflection!=null||adorned({...s,back:0,col:null,finish:null,sheer:null}):painted(s))})
  $('offWhere').textContent=(group?editKeys().length+'本':names[id])+'の'+(under?'裏':'表')+'から外します。1個ずつ外すときは「シール」「パーツ」で選びます。'
  $('recordList').replaceChildren(...record(sel,{names,forms,labels,patterns,colors},{L:hands.L?.spec,R:hands.R?.spec}))
 }}
}
const lineShelf=strokeDesk({work,save:saveState,commit:commitLayer,note,busy:()=>!!stroke})
const adjustFinish=finishDesk({work,save:saveState,commit:next=>commitDrawing(next,null,false),busy:()=>!!stroke})
$('clearArt').onclick=()=>{
 if(stroke||!work().layer)return
 $('film').textContent='';saveState();delete work().artBase
 commitDrawing(null)
}
for(let key of ['force','angle']){
 const el=$(key);el.oninput=()=>{$(key+'Val').textContent=el.value+(key==='force'?'%':'°');render=true};el.oninput()
}
const count=COUNT
let lastFilm
function filmLayer(field,old,color,passes,reuse,behind=false){
 if(passes){
  // Level inside the swept area. Paint cannot creep beyond the indicated contact.
  const prior=field.slice();settle(field,256,passes)
  for(let k=0;k<count;k++)if(!prior[k])field[k]=0
 }
 let layer=reuse||sheet(),ctx=layer.getContext('2d'),mask=lastFilm=layer.mask||document.createElement('canvas')
 ctx.clearRect(0,0,512,896)
 if(reuse)layer.mask=mask
 if(mask.width!==256){mask.width=256;mask.height=448}
 let c=mask.getContext('2d'),pixels=c.createImageData(256,448),rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16))
 let height=layer.heightMap??=new Uint16Array(count)
 for(let i=0;i<count;i++){
  let prior=old?.heightMap?.[i]||0,add=Math.min(Math.max(0,2400-prior),field[i])
  height[i]=Math.round(prior+add)
  let j=4*i
  pixels.data[j]=rgb[0];pixels.data[j+1]=rgb[1];pixels.data[j+2]=rgb[2];pixels.data[j+3]=255*absorb(add)
 }
 c.putImageData(pixels,0,0)
 if(old&&!behind)ctx.drawImage(old,0,0)
 ctx.drawImage(mask,0,0,512,896)
 if(old&&behind)ctx.drawImage(old,0,0)
 return layer
}
const filmAlpha=()=>lastFilm.getContext('2d').getImageData(0,0,256,448).data.filter((_,i)=>i%4===3)
function fillCoat(all=false){
 if(stroke)return
 const where=all?'':ways().where,base=work().layer
 if(where==='on'&&!base){note('絵がありません。先に範囲を外して描いてください。');return}
 const behind=where==='under'&&!!base,depth=85*$('flow').value/100
 const field=where==='on'?Float32Array.from(drawnOn(base),v=>v*depth):new Float32Array(count).fill(depth)
 if(!field.some(Boolean)){note('塗れる範囲がありません');return}
 const next=filmLayer(field,base,ink,0,null,behind)
 if(base?.optics)next.optics=behind?base.optics:optical(base.optics,'paint',{kind:'clear',mask:field.map(v=>v?255:0)})
 const item=strokeItem({name:all||!where?'全体塗り':'範囲塗り',color:ink,gel:field,behind,mask:filmAlpha()})
 if(!item)return
 saveState()
 $('film').textContent='均一 約'+Math.round(depth)+' µm'
 commitDrawing(next,item)
}
$('coat').onclick=()=>fillCoat()
$('coatAll').onclick=()=>fillCoat(true)
$('file').onclick=()=>{
 if(under){note('形は表と裏で同じなので、ヤスリは表から使います',['表に替える',()=>{setUnder(false);$('file').click()}]);return}
 if(!current().cap){note('ヤスリは付け爪で使えます',guideUI.session()?null:['付け爪に替える',()=>update({cap:true})]);return}
 putDownMachine();tool=6;facingFront();$('width').value=widthOf(6);refreshTools();makeTool()
}
// How lines are drawn. A lesson uses the plain way for every step.
function ways(){
 if(guideUI.session())return {mirror:'',steady:0,where:'',tidy:false,taper:false}
 return {mirror:$('mirror').value,steady:+$('steady').value,where:$('where').value,tidy:$('tidy').checked,taper:$('taper').checked}
}
for(const k of ['mirror','steady','where','tidy','taper']){
 const el=$(k),was=recall(k),box=el.type==='checkbox'
 if(was!=null){if(box)el.checked=was==='1';else if([...el.options].some(o=>o.value===was))el.value=was}
 el.onchange=()=>{remember(k,box?Number(el.checked):el.value);if(k==='where')lineShelf.refresh(!$('ways').hidden);trial(true);render=true}
}
// Which places of the nail may take paint, when only the drawing itself is painted.
function drawnOn(layer){
 const m=document.createElement('canvas');m.width=256;m.height=448
 const c=m.getContext('2d',{willReadFrequently:true});c.drawImage(layer,0,0,256,448)
 const px=c.getImageData(0,0,256,448).data,out=new Uint8Array(count);m.width=0
 for(let k=0;k<count;k++)out[k]=px[4*k+3]>28?1:0
 return out
}
const middle=()=>{
 const g=solo.geometry,h=triangleAt(g.attributes.position.array,g.attributes.uv.array,g.index.array,.5,.5),m=solo.matrixWorld.elements,q=solo.localToWorld(V(...h.point))
 return [(q.x-m[12])*1000,(q.y-m[13])*1000]
}
function setUp(str){
 const w=str.ways=ways()
 str.copies=+w.mirror?around(+w.mirror,middle()):[p=>p]
 str.gate=w.where==='on'?(work().layer?drawnOn(work().layer):new Uint8Array(count)):null
 str.behind=w.where==='under'&&!!work().layer&&![5,SMUDGE].includes(tool)
 if(tool===4&&!str.behind&&work().layer?.optics?.ink.some((v,i)=>i%4===3&&v===1))str.powderMask=new Uint8Array(count)
 str.path=[];str.long=0
 str.colors=ink.slice(1).match(/../g).map(x=>parseInt(x,16))
 return str
}
function pixelsOf(str){
 if(str.pixels)return
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=448
 str.mask=canvas.getContext('2d');str.pixels=str.mask.createImageData(256,448)
}
function paintTexels(str,from,to,film,foot=str.foot,size=1){
 const gel=tool<2,guide=guideUI.guidedTip()&&tool!==5,twin=str.ways.mirror==='side'
 let altered=false
 if(!gel)pixelsOf(str)
 const put=(k,d,u)=>{
  if(guide&&2*(k>>8)>frenchLimit((k&255)/255)||str.gate&&!str.gate[k])return
  if(gel){
   const ridge=.04+.09*film.force
   str.field[k]=Math.max(str.field[k],film.depth*Math.min(1,d*5)*(.98-.12*u*u+ridge*Math.sin((k%256)*1.34)))
  }else{
   const rgba=str.pixels.data,i=4*k
   if(str.powderMask)str.powderMask[k]=255
   if(tool===4&&Math.random()>.19)return
   const rgb=tool===4&&Math.random()<.22?[255,244,196]:str.colors
   rgba[i]=rgb[0];rgba[i+1]=rgb[1];rgba[i+2]=rgb[2]
   rgba[i+3]=Math.max(rgba[i+3],tool===3?d*d*135:255*Math.min(1,d*10))
  }
  altered=true
 }
 const f=size===1?foot:{...foot,rx:foot.rx*size,ry:foot.ry*size}
 for(const turn of str.copies)sweep(str.map,turn(from),turn(to),f,twin?(k,d,u)=>{put(k,d,u);put(k^255,d,u)}:put)
 return altered
}
function flatten(str){
 if(!str.pixels)return
 str.mask.putImageData(str.pixels,0,0)
 str.c.clearRect(0,0,512,896);str.c.drawImage(str.mask.canvas,0,0,512,896)
}
const reachOf=str=>Math.min(3.4,Math.max(.8,str.foot.rx*5))
// One more sample of the hand becomes paint on the nail.
function draw(str,hand,film){
 const w=str.ways,line=str.path,last=line.at(-1)
 str.hand=hand
 const at=last&&w.steady?follow(last.at,hand,w.steady):hand
 if(last&&at===last.at)return false
 const step=last?Math.hypot(at[0]-last.at[0],at[1]-last.at[1]):0
 str.long+=step;line.push({at,film,foot:str.foot,long:str.long})
 const size=q=>w.taper&&tool<5&&tool!==2?slim(q,1e9,reachOf(str)):1
 const [a,b]=[line.at(-3),line.at(-2)]
 if(!w.steady||!last)return paintTexels(str,last?.at||at,at,film,str.foot,size(str.long))
 // The newest half waits for the next sample, so that the bend can be smooth.
 const from=a||b,curve=arc(from.at,b.at,at);if(!a)curve.unshift(b.at)
 let done=false;for(let i=1;i<curve.length;i++)done=paintTexels(str,curve[i-1],curve[i],film,str.foot,size(str.long))||done
 return done
}
// The whole line once more: with both ends thin, or straightened.
function redraw(str,points){
 str.field.fill(0);str.pixels?.data.fill(0);str.powderMask?.fill(0)
 const w=str.ways,parts=points?[points.map(at=>({at,film:str.path.at(-1).film,foot:str.foot}))]:str.runs
 for(const run of parts){
  const all=lengthOf(run.map(p=>p.at)),bends=w.steady&&!points&&run.length>2
  let dots=run.map(p=>p.at),info=run
  if(bends){
   dots=[run[0].at];info=[run[0]]
   for(let i=1;i<run.length-1;i++)for(const q of arc(run[i-1].at,run[i].at,run[i+1].at)){dots.push(q);info.push(run[i])}
   dots.push(run.at(-1).at);info.push(run.at(-1))
  }
  // Short pieces let the width change little by little.
  let so=0
  // Leaving the edge clears str.foot. Each finished run owns its last real contact.
  const thin=w.taper&&tool<5&&tool!==2,near=reachOf(info.at(-1))
  if(dots.length===1)paintTexels(str,dots[0],dots[0],info[0].film,info[0].foot)
  for(let i=1;i<dots.length;i++){
   const [a,b]=[dots[i-1],dots[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=thin?Math.max(1,Math.ceil(d/.3)):1
   for(let k=0;k<n;k++){
    const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],mid=so+d*(k+.5)/n
    paintTexels(str,p(k/n),p((k+1)/n),info[i].film,info[i].foot,thin?slim(mid,all-mid,Math.min(near,all*.45)):1)
   }
   so+=d
  }
 }
}
// A brush that leaves the nail and comes back starts a new run of the same stroke.
function lift(str){if(str.path?.length){(str.runs??=[]).push(str.path);str.path=[];str.long=0}}
function rest(str){
 clearTimeout(str.resting)
 if(!str.ways?.tidy||tool>5||tool===2||str.runs?.length||str.neat)return
 str.resting=setTimeout(()=>{
  if(stroke!==str||!str.path.length)return
  const shape=tidy([...str.path.map(p=>p.at),str.hand]);if(!shape)return
  str.neat=shape;redraw(str,shape.points);showStroke(str)
  note({line:'まっすぐに整えました',circle:'円に整えました',oval:'だ円に整えました'}[shape.kind])
 },620)
}
// Colours already on the nail are pushed along by the finger.
function smudge(str,x,y,film){
 const f=str.foot,at=texFoot(x,y,f),last=str.smear;str.smear={x,y}
 if(!last)return false
 const c=str.layer.getContext('2d'),d=Math.hypot(x-last.x,y-last.y),n=Math.min(60,Math.ceil(d/Math.max(2,at.rx*.22)))
 const w=Math.ceil(at.rx*2),h=Math.ceil(at.ry*2),patch=str.patch??=document.createElement('canvas')
 const push=(ax,ay,bx,by)=>{
  patch.width=w;patch.height=h;const p=patch.getContext('2d')
  p.drawImage(str.layer,at.rx-ax,at.ry-ay)
  p.globalCompositeOperation='destination-in';p.setTransform(at.rx,0,0,at.ry,at.rx,at.ry)
  const g=p.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#000');g.addColorStop(.45,'#000c');g.addColorStop(1,'#0000');p.fillStyle=g;p.fillRect(-1,-1,2,2)
  c.globalAlpha=.25+.65*$('flow').value/100;c.drawImage(patch,bx-at.rx,by-at.ry);c.globalAlpha=1
 }
 for(let i=0;i<n;i++){
  const p=k=>[last.x+(x-last.x)*k/n,last.y+(y-last.y)*k/n],[ax,ay]=p(i),[bx,by]=p(i+1)
  push(ax,ay,bx,by);if(str.ways.mirror==='side')push(512-ax,ay,512-bx,by)
 }
 return n>0
}
// The size of a round tip in points of the picture at this place of the nail.
function texFoot(x,y,f){
 const a=outer(),p=tipSpec(getHand().spec[id],a),u=(under?-1:1)*(2*x/512-1),v=1-y/896
 if(a.tipSize)return {rx:512*f.rx/a.tipSize.width,ry:896*f.ry/a.tipSize.length}
 const surf=(w,t)=>surface(p,a.naturalBase?2:a.j,a.E,w,t,!a.naturalBase)
 return {rx:512*f.rx/Math.max(1,surf(1,v)[0]-surf(-1,v)[0]),ry:896*f.ry/Math.max(1,surf(u,1)[1]-surf(u,0)[1])}
}
function fillAt(str,x,y){
 pixelsOf(str)
 const m=document.createElement('canvas');m.width=256;m.height=448
 const c=m.getContext('2d',{willReadFrequently:true})
 const surface=polish({...look(),seals:null},false,ratio(),false,tipSpec(getHand().spec[id],look()))
 c.drawImage(surface.image,0,0,256,448);surface.image.width=0;surface.dispose()
 const area=flood(c.getImageData(0,0,256,448).data,256,448,Math.min(255,Math.floor(x/2)),Math.min(447,Math.floor(y/2)),str.map.valid);m.width=0
 let n=0
 for(let k=0;k<count;k++)if(area[k]&&(!str.gate||str.gate[k])){n++;str.pixels.data.set([...str.colors,255],4*k)}
 flatten(str);return n>0
}
// The colour under the finger, as it is seen on the nail.
const lightPick=document.createElement('canvas')
lightPick.width=lightPick.height=3
function paintLoupe(){
 const c=$('nailLoupe')
 c.hidden=!$('showLoupe').checked||mode!==3||!stroke||!stroke.insideStage||turn||room!=='make'
 if(c.hidden)return
 c.style.left=cursor.u>.5?'4%':'auto';c.style.right=cursor.u>.5?'auto':'4%'
 const p=renderer.domElement,g=c.getContext('2d'),span=p.width/Math.max(1,stage.clientWidth)*38
 g.fillStyle='#fff';g.fillRect(0,0,210,210)
 g.drawImage(p,cursor.u*p.width-span/2,cursor.v*p.height-span/2,span,span,0,0,210,210)
 g.beginPath();g.arc(105,105,9,0,2*Math.PI);g.lineWidth=5;g.strokeStyle='white';g.stroke()
 g.lineWidth=2;g.strokeStyle='#672739';g.stroke()
}
function colourAt(x,y){
 if($('sampleSource').value==='light'){
  const p=renderer.domElement,c=lightPick.getContext('2d',{willReadFrequently:true}),visible=handle?.visible
  try{
   if(handle)handle.visible=false
   renderStudio(renderer,scene,camera,striped)
   c.drawImage(p,Math.max(0,Math.min(p.width-3,Math.round(cursor.u*p.width)-1)),Math.max(0,Math.min(p.height-3,Math.round(cursor.v*p.height)-1)),3,3,0,0,3,3)
   const data=c.getImageData(0,0,3,3).data
   return '#'+[0,1,2].map(i=>data[16+i].toString(16).padStart(2,'0')).join('')
  }finally{if(handle)handle.visible=visible;render=true}
 }
 const px=solo.material.map.image.getContext('2d').getImageData(Math.max(0,Math.min(509,Math.round(x)-1)),Math.max(0,Math.min(893,Math.round(y)-1)),3,3).data,sum=[0,0,0]
 for(let i=0;i<36;i++)if(i%4<3)sum[i%4]+=px[i]/9
 return '#'+sum.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
}
function fileStroke(xy,prev){
 const p=getHand().spec[id],s=work()
 if(!prev)return
 const rim=fileEdge(solo.geometry.attributes.position,solo.matrixWorld.elements)
 stroke.file??=s.file?.slice()||new Float32Array(49)
 if(!cutFile(stroke.file,rim,prev,xy,stroke.foot,+$('fileAngle').value*Math.PI/180,+$('force').value/100,+$('grit').value,s.E))return
 stroke.mark=true;$('film').textContent='最大 −'+Math.max(...stroke.file).toFixed(2)+' mm'
 const next=cap(p,{...s,file:stroke.file},false,solo.material)
 for(const [mesh,fresh,parts] of [[solo,next,s.parts],[solo.userData.lining,next.userData.lining,s.back?.parts]]){
  if(!mesh)continue
  mesh.geometry.dispose();mesh.geometry=fresh.geometry
  for(const child of mesh.children){
   if(child.userData.w)child.geometry=mesh.geometry
   if(child.userData.jewel)child.visible=seat(child,mesh.geometry,parts[child.userData.index])&&!child.userData.covered
  }
  if(mesh!==solo)fresh.material.dispose()
  dispose(mesh.userData.over);const over=mesh.userData.over=fresh.userData.over;if(over)mesh.add(over)
 }
 next.children[0].material.dispose()
}
function trace(e){
 const str=stroke;str.pointer=e
 if(str.action==='sight'){sight(str,e);return}
 if(str.rise){
  str.from??=[e.clientX,e.clientY]
  const fresh=(str.parts||str.list)?.length>((str.parts?work().parts:work().seals)?.length||0)
  if(fresh&&Math.hypot(e.clientX-str.from[0],e.clientY-str.from[1])>10){str.dy=str.rise;str.rise=0}
 }
 const active=str.insideStage=pointerCursor(e,str)
 if(str.action==='aim'){alignPlaced=true;return}
 const ray=pointerRay(),hit=active?hitNail(ray):null
 if(str.action==='sheet'||str.action==='parts'){
  const next=str.action==='sheet'?seals.touch(str,isFace(hit)?{x:hit.uv.x,y:hit.uv.y}:null):active?rackUI.trace(str,ray,isFace(hit)?hit:null,e):null
  if(next==='sight'){stroke=null;startSight(e)}
  return
 }
 if(str.action==='pick'){if(isFace(hit)){str.colour=colourAt(hit.uv.x*512,hit.uv.y*896);$('footprint').style.background=str.colour}return}
 if(!isFace(hit)&&active&&str.action==='art'&&desk.tool()==='magnet'){
  const p=getHand().spec[id],l=solo.worldToLocal(ray.ray.origin.clone().setZ(0))
  const x=512*(.5+(under?-1:1)*l.x*1000/p.W),y=896*(1-l.y*1000/(p.L+outer().E))
  if(x>-150&&x<662&&y>-140&&y<1036)desk.paint(str,{x,y,force:0,speed:0})
  return
 }
 if(!isFace(hit)&&active&&str.action==='draw'&&tool===6&&!machine.active()){
  // A file reaches past the free edge. Stopping at the outline would leave a
  // spike at each corner, although the hint already says the file is touching.
  const o=ray.ray.origin,m=solo.matrixWorld.elements,xy=[(o.x-m[12])*1000,(o.y-m[13])*1000]
  str.foot=footprint(currentFilm(str,e));fileStroke(xy,str.prevXY);str.prevXY=xy;str.time=e.timeStamp
  return
 }
 if(!isFace(hit)){if(str.action==='art'&&str.p)str.left=true;if(str.action==='draw')lift(str);str.smear=str.last=null;str.prevXY=null;str.foot=null;return}
 const x=hit.uv.x*512,y=hit.uv.y*896
 const mat=solo.matrixWorld.elements,g=solo.geometry
 const xy=[(hit.point.x-mat[12])*1000,(hit.point.y-mat[13])*1000]
 const prev=str.prevXY,from=prev||xy
 const mm=Math.hypot(xy[0]-from[0],xy[1]-from[1])
 const dt=Math.max(1,e.timeStamp-(str.time??e.timeStamp))
 str.time=e.timeStamp;str.prevXY=xy;str.distance+=mm
 if(mm)str.speed+=(Math.min(160,mm*1000/dt)-str.speed)*(1-Math.exp(-dt/32))
 const film=currentFilm(str,e)
 str.foot=footprint(film)
 if(str.action==='art'){
   const tex=texFoot(x,y,str.foot)
   const factor=desk.tool()==='spray'?.25+.015*+$('sprayGap').value:1
   desk.paint(str,{x,y,breakBefore:!!str.left,rx:tex.rx/factor,ry:tex.ry/factor,force:film.force,speed:str.speed});str.left=false
   return
 }
 if(str.action==='draw'&&tool===6){fileStroke(xy,prev);return}
 if(str.action==='draw'&&tool===2&&str.mark)return
 str.map??=mapping(g.attributes.position.array,g.attributes.uv.array,g.index.array,mat)
 if(machine.active()&&str.action==='draw'){machine.trace(str,prev,xy);return}
 if(str.action==='rub'){
  str.targets=[]
  sweep(str.map,from,xy,str.foot,k=>str.targets.push(k))
  if(str.targets.length)guideUI.runStroke(str,x,y)
  return
 }
 if(tool===FILL){if(!str.mark&&fillAt(str,x,y)){str.mark=true;showStroke(str)}return}
 if(tool===SMUDGE){
  if(smudge(str,x,y,film)){
   if(str.gate){
    // Restore protected pixels after each blend dab.
    const ctx=str.layer.getContext('2d'),p=ctx.getImageData(0,0,512,896)
    const old=str.unchanged??=work().layer.getContext('2d').getImageData(0,0,512,896).data
    for(let k=0;k<count;k++)if(!str.gate[k]){
     const j=8*((k>>8)*512+k%256)
     for(let d=0;d<8;d++){p.data[j+d]=old[j+d];p.data[j+2048+d]=old[j+2048+d]}
    }
    ctx.putImageData(p,0,0)
   }
   str.mark=true;showStroke(str)
  }
  return
 }
 if(str.neat){
  // The end of a straightened line still follows the hand.
  if(str.neat.kind==='line'){str.neat.points[1]=xy;redraw(str,str.neat.points);showStroke(str)}
  return
 }
 const still=str.still&&Math.hypot(e.clientX-str.still[0],e.clientY-str.still[1])<5;if(!still){str.still=[e.clientX,e.clientY];rest(str)}
 if(!draw(str,xy,film))return
 str.mark=true
 showStroke(str)
}
function showStroke(str){
 const old=str.old||work().layer
 const film=str.path?.at(-1)?.film
 if(tool<2){
  $('film').textContent=Math.round(str.speed)+' mm/s ・ 約'+Math.round(film?.depth||0)+' µm'
  str.layer=filmLayer(str.field,old,ink,0,str.layer,str.behind)
 }else if(tool!==SMUDGE){
  $('film').textContent='';flatten(str)
  const layer=str.layer.getContext('2d');layer.clearRect(0,0,512,896)
  if(old)layer.drawImage(old,0,0)
  layer.save();layer.globalAlpha=$('flow').value/100
  if(tool===5)layer.globalCompositeOperation='destination-out'
  else if(str.behind)layer.globalCompositeOperation='destination-over'
  layer.drawImage(str.c.canvas,0,0);layer.restore()
 }
 const tx=solo.material.map,cc=tx.image.getContext('2d');cc.clearRect(0,0,512,896);cc.drawImage(str.base,0,0);previewInk(cc,str.layer)
 if(work().seals?.length){
  const [hole,force]=strokeHole(str)
  overStroke(cc,work().seals,ratio(),cutout(hole,work().band,work().curves,ratio()/1.75),force)
 }
 tx.needsUpdate=true
}
let nothing
const blankHole=()=>nothing??=Object.assign(document.createElement('canvas'),{width:256,height:448})
// What the stroke itself covers, without the drawing below it.
const strokeHole=str=>str.behind||tool===SMUDGE?[blankHole()]:tool<2?[str.layer.mask,1]:[str.c.canvas,$('flow').value/100]
function finishStroke(){
 if(!stroke)return
 clearTimeout(stroke.resting)
 if(stroke.action==='sight'){endSight(stroke);return}
 if(stroke.action==='pick'){const c=stroke.colour;stroke=null;picking=false;$('footprint').style.background='';if(c)useInk(c);refreshTools();return}
 if(stroke.action==='art'){const str=stroke;stroke=null;desk.finish(str);if(str.base)str.base.width=0;render=true;return}
 if(stroke.action==='sheet'){seals.finish(stroke);stroke=null;render=true;return}
 if(stroke.action==='parts'){rackUI.finish(stroke);stroke=null;render=true;return}
 if(stroke.action==='aim'){stroke=null;render=true;return}
 if(stroke.action!=='draw'){
  if(stroke.action==='rub'&&stroke.mark)guideUI.keepPass()
  stroke=null;render=true;return
 }
 if(machine.active()){
  machine.finish(stroke);stroke=null;render=true;return
 }
 if(tool===6){
  if(stroke.mark){
   const uv=solo.geometry.attributes.uv,edge=54*49,back=current().back
   const pushIn=(parts,at)=>parts?.map(part=>{
    let k=0
    while(k<47&&uv.getX(edge+k+1)<at(part.u))k++
    const a=edge+k,r=(at(part.u)-uv.getX(a))/(uv.getX(a+1)-uv.getX(a))
    const front=uv.getY(a)*(1-r)+uv.getY(a+1)*r
    return front>part.v?{...part,v:front+.002}:part
   })
   const front=pushIn(work().parts,u=>u),rear=pushIn(back?.parts,u=>1-u)
   if(front?.some((p,i)=>p.lattice&&p!==work().parts[i])||rear?.some((p,i)=>p.lattice&&p!==back.parts[i])){
    stroke=null;unmount();mountSolo();makeTool();refreshTools();render=true
    note('交点の飾りに届きました。先に連動を外すか、削る範囲を小さくしてください。')
    return
   }
   saveState();work().file=stroke.file
   if(front?.length)work().parts=front
   if(rear?.length)current().back={...back,parts:rear}
   commitLayer(work().layer)
  }
  render=true;stroke=null;return
 }
 if(stroke.mark){
  const str=stroke
  if(!str.neat&&tool<6){
   // The string is pulled in at the end, so the line reaches the finger.
   const last=str.path.at(-1)
   if(last&&str.ways.steady&&str.hand!==last.at)str.path.push({...last,at:str.hand})
   if(str.ways.taper&&tool!==2||str.ways.steady){lift(str);redraw(str)}
   flatten(str)
   if(tool>1)showStroke(str)
  }
  // Each saved layer is clipped to the actual contact.
  if(tool<2)stroke.layer=filmLayer(stroke.field,work().layer,ink,Math.round(24/Math.sqrt(+$('eta').value)),null,str.behind)
  else if(work().layer?.heightMap){
   let h=stroke.layer.heightMap=work().layer.heightMap.slice()
   if(tool===5){
    let mask=stroke.c.getImageData(0,0,512,896).data
    for(let i=0;i<count;i++){
     let j=8*((i>>8)*512+i%256)
     h[i]=Math.round(h[i]*(1-$('flow').value/100*(mask[j+3]+mask[j+7]+mask[j+2051]+mask[j+2055])/1020))
    }
   }
  }
  if(str.powderMask){
   // The quick glitter brush shares the editable stack on a cured band.
   // Discard its provisional canvas so removal also restores the pigment.
   const old=work().layer,amount=str.powderMask.reduce((n,v)=>n+Number(!!v),0)
   stroke.layer=copyLayer(old)
   stroke.layer.optics=optical(old.optics,'powder',{tool:'glitter',color:ink,color2:'#fff4c4',
    seed:(old.optics.powders?.length||0)+1,powder:{mask:str.powderMask,count:Math.max(1,Math.round(amount*.04)),mix:.22,strength:+$('flow').value/100}})
  }
  else if(work().layer?.optics&&(stroke.behind||tool===SMUDGE))stroke.layer.optics=work().layer.optics
  else if(work().layer?.optics){
   const mask=tool<2?stroke.field.map(v=>v>0?255:0):stroke.pixels?.data.filter((_,i)=>i%4===3)
   stroke.layer.optics=optical(work().layer.optics,'paint',{kind:tool===4?'glitter':'clear',mask,color:ink})
  }
  let mark
  if(!str.powderMask&&tool!==SMUDGE){
   const gel=tool<2
   mark=strokeItem({name:toolNames[placeOf(tool)],color:ink,pixels:gel?null:str.pixels?.data,
    gel:gel?str.field:null,mask:gel?filmAlpha():null,
    behind:!!str.behind,erase:tool===5,glitter:tool===4,opacity:gel?1:+$('flow').value/100})
   if(!mark){stroke=null;unmount();mountSolo();makeTool();render=true;return}
  }
  if(tool===SMUDGE&&str.gate){
   const px=str.layer.getContext('2d').getImageData(0,0,512,896).data
   if(px.every((v,i)=>v===str.unchanged[i])){stroke=null;render=true;return}
  }
  saveState();commitDrawing(stroke.layer,mark,tool!==SMUDGE&&!str.powderMask)
 }
 stroke=null
}
const actionNow=()=>seals.active()?'sheet':partsMode?'parts':align?'aim':artMode?'art':guideUI.gesture()
function start(e,action,shift,careful){
 quiet()
 if(action==='draw'&&tool!==6&&!machine.active()&&!guideUI.session()){
  if(ways().where==='on'&&(!work().layer||!drawnOn(work().layer).some(Boolean))){
   note('塗れる絵がありません。先に範囲を外して描いてください。');return
  }
  if((tool===SMUDGE||tool===5)&&!work().layer){note('先に色を塗ってください');return}
 }
 stroke={action,pointer:e,distance:0,speed:10,id:e.pointerId,careful,...shift}
 // A sticker or an ornament is taken hold of where the finger is. A new one rises
 // above the finger as soon as it is dragged, so that it stays in sight.
 if(action==='parts'||action==='sheet'&&seals.quick()){stroke.rise=stroke.dy;stroke.dy=0}
 if(action==='draw'&&tool!==6||action==='art'&&desk.tool()!=='magnet'){
  const base=polish({...look(),layer:null,seals:null},false,ratio(),true)
  stroke.base=base.image;base.dispose()
  if(action==='draw')setUp(Object.assign(stroke,{field:new Float32Array(count),c:sheet().getContext('2d'),layer:sheet()}))
  if(action==='draw'&&tool===SMUDGE){if(work().layer)stroke.layer=copyLayer(work().layer);else note('なじませる絵がまだありません。先に色を塗ってください')}
 }
 trace(e)
}
const shiftTo=(e,q)=>{const b=stage.getBoundingClientRect();return {dx:q.u-(e.clientX-b.left)/b.width,dy:q.v-(e.clientY-b.top)/b.height}}
let second=null
stage.addEventListener('pointerdown',e=>{
 if(mode!==3||turn||!solo||guideUI.gesture()==='camera'||artMode&&!desk.drawable())return
 if(stroke){
  // While aiming, a second finger that only taps puts the brush or the part down.
  if(e.pointerType==='touch'&&sighting()&&stroke.pointer.pointerType==='touch'&&!second&&!gesture.current?.still){
   second={id:e.pointerId,at:e.timeStamp,x:e.clientX,y:e.clientY,e};e.stopImmediatePropagation();return
  }
  // The second contact changes a tentative stroke into a camera gesture.
  pts.set(stroke.id,stroke.pointer)
  if(second){pts.set(second.id,second.e);second=null}
  cancelTouch()
  return
 }
 if(pts.size)return
 e.stopImmediatePropagation()
 stage.setPointerCapture(e.pointerId)
 const careful=sighting()&&e.pointerType!=='mouse',action=picking?'pick':actionNow()
 if(careful&&!armed&&(action==='draw'||action==='art')){startSight(e);return}
 const locked=(anchor||armed)&&!['parts','sheet','pick'].includes(action)
 if(locked)anchor=armed=false
 start(e,action,pointShift(e.pointerType,stage.getBoundingClientRect(),locked,cursor,e.clientX,e.clientY,+$('aimDistance').value),careful)
 aimBar()
},true)
stage.addEventListener('pointermove',e=>{
 if(second?.id===e.pointerId){
  e.stopImmediatePropagation()
  if(Math.hypot(e.clientX-second.x,e.clientY-second.y)>10&&stroke){
   pts.set(stroke.id,stroke.pointer);pts.set(second.id,e);second=null;cancelTouch();prev=distance()
  }
  return
 }
 if(stroke?.id===e.pointerId)trace(e)
 else if(!stroke&&!anchor&&!armed&&!alignPlaced&&!turn&&mode===3&&!pts.size&&!e.buttons&&e.pointerType!=='touch'){
  pointerCursor(e)
  if(putting()&&canSight())aimHere()
 }
},true)
for(let ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,e=>{
 if(second?.id===e.pointerId){
  const tap=ev==='pointerup'&&e.timeStamp-second.at<450;second=null;e.stopImmediatePropagation()
  if(tap)press()
  return
 }
 if(stroke?.id!==e.pointerId)return
 if(ev==='pointerup'){
  const prev=stroke.pointer
  if(e.clientX!==prev.clientX||e.clientY!==prev.clientY)trace(e)
  finishStroke();render=true
 }
 else{cancelTouch()}
 aimBar()},true)
// ---- aiming: the finger moves the sample from where it is, without covering it
function screenAt(u,v){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld()
 const g=solo.geometry,h=triangleAt(g.attributes.position.array,g.attributes.uv.array,g.index.array,Math.max(.004,Math.min(.996,u)),Math.max(.004,Math.min(.996,v)));if(!h)return null
 const q=solo.localToWorld(V(...h.point)).project(camera);return {u:(1+q.x)/2,v:(1-q.y)/2}
}
const spot=()=>{const g=partsMode?rackUI.ghost():seals.active()?seals.ghost():null;return g?screenAt(g.u??g.x,g.v??g.y):null}
function seekNail(){if(!isFace(hitNail(pointerRay())))cursor=screenAt(.5,.45)||cursor}
function aimHere(){
 const hit=hitNail(pointerRay());if(!isFace(hit))return false
 if(partsMode)rackUI.aimAt(hit.uv.x,hit.uv.y);else if(seals.active())seals.aimAt(hit.uv.x,hit.uv.y)
 render=true;return true
}
function startSight(e){
 const from=putting()?spot()||cursor:(seekNail(),cursor)
 stroke={action:'sight',pointer:e,id:e.pointerId,start:[e.clientX,e.clientY],from:{...from},insideStage:true};cursor={...from}
 if(putting())aimHere()
 aimBar();render=true
}
function sight(str,e){
 const dx=e.clientX-str.start[0],dy=e.clientY-str.start[1],b=stage.getBoundingClientRect()
 if(!str.moved&&Math.hypot(dx,dy)<6)return
 str.moved=true
 const was=cursor,clip=v=>Math.max(0,Math.min(1,v))
 cursor={u:clip(str.from.u+dx/b.width),v:clip(str.from.v+dy/b.height)}
 // Samples stay on the nail. A brush may start from outside of it.
 if(putting()&&!aimHere()){cursor=was;str.from={...was};str.start=[e.clientX,e.clientY]}
 askArt()
 render=true
}
function endSight(str){
 stroke=null
 if(!str.moved){
  const b=stage.getBoundingClientRect(),was=cursor
  cursor={u:(str.start[0]-b.left)/b.width,v:(str.start[1]-b.top)/b.height}
  if(putting()?!aimHere():!isFace(hitNail(pointerRay())))cursor=was
 }
 if(partsMode)rackUI.refresh()
 askArt();aimBar();render=true
}
const dabbing=()=>artMode?desk.single():tool===2||tool===FILL
// The button, or the second finger: put the part down, or lower and lift the brush.
function press(){
 if(!canSight()||turn)return
 if(putting()){
  const held=stroke?.action==='sight'?stroke.pointer:null
  const items=()=>partsMode?work().parts:work().seals
  const before=items()?.length||0
  stroke=null
  if(partsMode)rackUI.put();else seals.put()
  if(held&&!$('jShift').open)startSight(held)
  aimBar()
  const after=items()?.length||0
  if(after>before){
   const hidden=under&&partsMode&&solo.userData.covers(items().at(-1))
   const count=after+(partsMode?'個':'枚')
   note(titleOf(side+id)+'に'+count+'配置済み'+(hidden?'。装着すると隠れます':'')+($('aimBar').hidden?'':'。次は見本'))
  }
  return
 }
 if(stroke&&stroke.action!=='sight'){const e=stroke.pointer;finishStroke();startSight(e);return}
 const e=stroke?.pointer,action=actionNow()
 if(dabbing()){
  const b=stage.getBoundingClientRect()
  stroke=null
  start({pointerId:e?.pointerId??-1,pointerType:'dab',clientX:b.left+cursor.u*b.width,clientY:b.top+cursor.v*b.height,timeStamp:performance.now()},action,{dx:0,dy:0})
  finishStroke();if(e)startSight(e)
 }else if(e){stroke=null;start(e,action,shiftTo(e,cursor))}
 else{armed=!armed;if(armed)note('指を動かすと、この場所から'+(tool===6&&!artMode?'削れます':'描けます'))}
 aimBar();render=true
}
{
 const go=$('aimGo');let since=0
 go.onpointerdown=e=>{e.preventDefault();since=e.timeStamp;press()}
 // Held down with one hand while the other one draws, it lifts the brush when let go.
 go.onpointerup=e=>{if(e.timeStamp-since>450&&stroke&&stroke.action!=='sight')press()}
 go.onclick=e=>{if(!e.detail&&e.isTrusted)press()}
}
$('endPlace').onclick=()=>{
 if(stroke)cancelTouch()
 if(!turn)$('rotate').click()
 note('配置を終えました。再開は「合わせる」から')
}
$('endPlace').setAttribute('aria-label','配置を終える')
function aimBar(){
 const bar=$('aimBar'),chosen=partsMode?rackUI.selection():seals.active()?!seals.ghost()&&!seals.whole():false
 bar.hidden=!sighting()||turn||picking||!!chosen
 const adding=mode===3&&putting()&&(partsMode||seals.quick())
 const list=adding?(partsMode?work().parts:work().seals)||[]:[]
 const count=list.length,unit=partsMode?'個':'枚'
 const label=adding?(partsMode?'パーツ':'シール')+count+unit+'を配置済み'+(bar.hidden?'':'・次は見本'):''
 const info=$('placedInfo')
 if(info.textContent!==label)info.textContent=label
 if(label)info.setAttribute('aria-label',titleOf(side+id)+(under?'・裏':'・表')+'　'+label)
 else info.removeAttribute('aria-label')
 $('endPlace').hidden=!adding
 if(bar.hidden)return
 const working=stroke&&!['sight','parts','sheet'].includes(stroke.action),filing=tool===6&&!artMode
 $('aimGo').textContent=partsMode?'ここに置く':seals.active()?'ここに貼る':working?(filing?'削るのを止める':'描くのを止める'):armed?'やめる':dabbing()?(tool===FILL&&!artMode?'ここを塗る':tool===2&&!artMode?'ここに点を打つ':'ここに付ける'):filing?'ここから削る':'ここから描く'
 if(adding&&count)$('aimGo').textContent=partsMode?'続けて置く':'続けて貼る'
 bar.classList.toggle('armed',armed||!!working)
}
// ---- the sample stroke: width, colour and strength before anything is painted
let trialTimer,trialWait=0,trialKey=null,trialSize=''
function quiet(){
 clearTimeout(trialTimer);$('trialTag').hidden=true
 cancelAnimationFrame(trialWait);trialWait=0
 if(trialKey&&trialKey===solo){
  phantom(solo,null);if(artMode)syncOptics(solo.material,veil(work().layer?.optics))
  const c=solo.material.map.image.getContext('2d');c.clearRect(0,0,512,896);c.drawImage(solo.userData.trialBase,0,0)
  previewInk(c,work().layer)
  overStroke(c,work().seals,ratio());solo.material.map.needsUpdate=true;render=true
 }
 trialKey=null
}
const drawing=()=>mode===3&&solo&&!stroke&&!turn&&!artMode&&!putting()&&!machine.active()&&!guideUI.session()&&tool<6
const tagAt=(u,v,down)=>{
 const at=screenAt(u,v),tag=$('trialTag');if(!at)return
 tag.hidden=false;Object.assign(tag.style,{left:at.u*100+'%',top:'calc('+at.v*100+'% + '+Math.round(down)+'px)'})
}
// The same for the materials of the art tab. A stamp stays in sight while it is aimed.
function trialArt(){
 quiet()
 if(mode!==3||!solo||turn||!artMode||guideUI.session()||stroke&&stroke.action!=='sight')return
 const one=desk.single(),aims=sighting();scene.updateMatrixWorld(true)
 let u=.5,v=.5
 if(aims){const hit=hitNail(pointerRay());if(isFace(hit))[u,v]=[hit.uv.x,hit.uv.y]}
 const f=footprint(currentFilm({speed:26,distance:4})),t=desk.tool(),factor=t==='spray'?.25+.015*+$('sprayGap').value:1
 const points=Array.from({length:one?1:14},(_,i)=>{
  const x=one?u*512:512*(.22+.56*i/13),y=one?v*896:896*(.5+.06*Math.sin(i/13*2*Math.PI)),q=texFoot(x,y,f)
  return {x,y,rx:q.rx/factor,ry:q.ry/factor,force:.44,speed:26}
 })
 const made=desk.preview(points);if(!made)return
 if(!solo.userData.trialBase){const t=polish({...look(),layer:null,seals:null},false,ratio(),true);solo.userData.trialBase=t.image;t.dispose()}
 if(made.part)phantom(solo,made.part)
 else{
  const c=solo.material.map.image.getContext('2d');c.clearRect(0,0,512,896);c.drawImage(solo.userData.trialBase,0,0);previewInk(c,made.next)
  overStroke(c,work().seals,ratio());solo.material.map.needsUpdate=true;syncOptics(solo.material,veil(made.next.optics));made.next.width=0
 }
 trialKey=solo;render=true
 tagAt(one?u:.5,one?v:.5,f.ry*stage.clientHeight/(camera.top-camera.bottom)/1000+14)
 if(!(one&&aims))trialTimer=setTimeout(quiet,1900)
}
const askArt=()=>{if(artMode&&!trialWait)trialWait=requestAnimationFrame(()=>{trialWait=0;trialArt()})}
for(const k of ['width','flow','aColor','aSecond','axis','accent','pattern','mat','sprayGap'])$(k).addEventListener('input',askArt)
function trial(flash=false){
 $('trial').hidden=!drawing();if(!drawing())return
 const scale=stage.clientHeight/(camera.top-camera.bottom)/1000,key=[tool,ink,side,id,under,scale,$('width').value,$('flow').value,$('eta').value,$('force').value,$('angle').value,$('taper').checked,$('mirror').value,$('where').value].join()
 if(key===trialSize&&!flash&&$('trial').dataset.done===String(solo.id))return
 trialSize=key;$('trial').dataset.done=solo.id
 quiet();scene.updateMatrixWorld(true)
 if(!solo.userData.trialBase){const t=polish({...look(),layer:null,seals:null},false,ratio(),true);solo.userData.trialBase=t.image;t.dispose()}
 const g=solo.geometry,m=solo.matrixWorld.elements
 const str=setUp({action:'trial',base:solo.userData.trialBase,field:new Float32Array(count),c:sheet().getContext('2d'),layer:sheet(),map:mapping(g.attributes.position.array,g.attributes.uv.array,g.index.array,m)})
 str.gate=null;str.behind=false;str.ways.steady=0
 // The drawing steps back for a moment, so that the sample can be told apart from it.
 if(work().layer&&tool!==5){str.old=sheet();const c=str.old.getContext('2d');c.globalAlpha=.25;c.drawImage(work().layer,0,0)}
 const [cx,cy]=middle(),W=getHand().spec[id].W,n=18
 const film=currentFilm({speed:26,distance:4});str.foot=footprint(film)
 str.path=Array.from({length:tool===2?1:n+1},(_,i)=>({at:tool===2?[cx,cy]:[cx+W*.58*(i/n-.5),cy+W*.12*Math.sin(i/n*2*Math.PI)],film,foot:str.foot}))
 str.runs=[str.path];redraw(str)
 const shown=solo.material.map.image.getContext('2d')
 showStroke(str)
 // The small picture beside the slider has the size the stroke has on the screen.
 const box=$('trial'),c=box.getContext('2d'),perMm=2*scale,[tx,ty]=[texFoot(256,448,{rx:1,ry:1}).rx,texFoot(256,448,{rx:1,ry:1}).ry]
 const w=box.width/perMm*tx,h=box.height/perMm*ty
 c.fillStyle='#fff';c.fillRect(0,0,box.width,box.height);c.drawImage(solo.material.map.image,256-w/2,448-h/2,w,h,0,0,box.width,box.height)
 str.layer.width=0;str.c.canvas.width=0;if(str.old)str.old.width=0
 trialKey=solo
 if(!flash){quiet();return}
 tagAt(.5,.5,(.12*W+str.foot.ry+1)*scale+6)
 trialTimer=setTimeout(quiet,1900)
}
for(const k of ['flow','eta','force','angle'])$(k).addEventListener(k==='eta'?'change':'input',()=>trial(true))
$('pick').onclick=()=>{picking=!picking;armed=false;facingFront();refreshTools();if(picking)note('爪の上で、使いたい色を押してください')}
function useInk(value){
 let k=inks.findIndex(c=>c[1]===value)
 if(k<0){inks.push([value,value]);if(inks.length>14)inks.splice(8,1);listInks()}
 setInk(value);note('爪から色を取りました')
}

function cancelTouch(){
 const str=stroke;stroke=null
 cancelAnimationFrame(str.pending);clearTimeout(str.resting);aimBar()
 if(str.action==='sight'){render=true;return}
 if(str.action==='pick'){picking=false;$('footprint').style.background='';refreshTools();return}
 if(str.preview)str.preview.width=0
 if(str.base)str.base.width=0
 if(str.action==='rub')guideUI.rollback(str)
 else if(str.action==='sheet')seals.cancel()
 else if(str.action==='parts')rackUI.cancel(str)
 else if(str.action==='aim'){render=true;return}
 else{unmount();mountSolo();makeTool()}
 render=true;$('film').textContent=''
}
function controls(){
 $('play').innerHTML=icon(playing?'pause':clock>=1?'reset':'play');$('play').setAttribute('aria-label',playing?'一時停止':clock>=1?'もう一度再生':'再生')
}
function startLesson(){
 let h=getHand(),p=h.spec[id];let s={...current(),cap:true};
 if(demo){s.j=3;s.E=4;s.art=0;s.smile=s.pinch=s.file=s.layer=s.parts=null;s.rise=s.round=0}
 h.caps.forEach(n=>{if(n)n.visible=false});
 working=cap(p,s,!!demo);working.userData.moving=true;h.nails[id].add(working);if(demo){brush=applicator(demo);brush.userData.moving=true;h.nails[id].add(brush)}
 clock=0;stamp=performance.now();playing=true;lastStep=-1;controls();on('demos',demo);
 list('steps',lessons[demo][2],i=>{clock=i/4;playing=false;step();controls()});step()
}
const limit=t=>Math.max(0,Math.min(1,t)),ease=t=>(t=limit(t),t*t*(3-2*t));
function step(){
 if(!working)return;let h=getHand(),p=h.spec[id],t=clock*4,k=Math.min(3,Math.floor(t)),u=t-k;
 if(lastStep!==k){$('step').textContent=lessons[demo][2][k];$('hint').textContent=lessons[demo][3][k];on('steps',k);lastStep=k}
 $('time').textContent=(clock*lessons[demo][1]).toFixed(1)+' / '+lessons[demo][1]+' 秒';$('progress').value=clock*1000;
 if(!demo){
   working.position.set(.005*(1-ease(t)),.001*(1-ease(t)),.005*(1-ease(t-1)));
   working.rotation.set(.35*(1-ease(t-2)),0,.22*(1-ease(t)));
 }else{
   let x=0,y=.5,lift=0,ink=colors[current().col];brush.visible=t<3;
   ctx.fillStyle=demo===1?'#edc1b7':ink;ctx.fillRect(0,0,512,896);
   if(demo===1){
    let fx=[0,-.63,.63],q=ease((u-.15)/.69);x=fx[Math.min(2,k)];y=.028+.96*q;
    lift=2.8*(1-ease(u/.15)+ease((u-.84)/.16));
    ctx.fillStyle=ink;
    for(let a=0;a<3;a++){
     let z=limit(t-a);let start=(1-(.028+.96*ease((z-.15)/.69)))*896;
     if(z>.15){let cx=(fx[a]+1)*256,grad=ctx.createLinearGradient(cx-105,0,cx+105,0)
 ;[0,.055,.19,.79,.945,1].forEach((d,i)=>grad.addColorStop(d,ink+['00','db','ff','ff','db','00'][i]))
 ctx.fillStyle=grad;ctx.beginPath();ctx.roundRect(cx-105,start-24,210,950-start,24);ctx.fill()}
    }
    const x0=surface(p,3,4,x-210/512,y,true)[0],x1=surface(p,3,4,x+210/512,y,true)[0]
    brush.userData.bristles.scale.x=(x1-x0)/2.76*(1-.2*limit(lift/2.8))
   }else if(demo===2){
    const q=limit(t/3);x=q*2-1;y=1-(170-314*q*(1-q))/896;french(ctx,q);lift=.9*(1-ease(t*6)+ease((t-2.9)*10));
   }else{
    let no=Math.min(5,Math.floor(t*3)),a=no*Math.PI/3,part=t<2?t*3-no:t-2;
    let radius=t<2?(.87-.52*ease((part-.3)/.36))*117:0;
    x=radius*Math.cos(a)/256;y=1-(416+radius*Math.sin(a))/896;
    lift=2.25*(1-ease(part/.27)+ease((part-.68)/.32));
    drawFlower(ctx,256,416,117,'#fff7e4',t>=2?6:no+Number(part>.46),t>2.34);
   }
   let pos=surface(p,3,4,x,y,true);
   brush.position.set(pos[0]*.001,pos[1]*.001,(pos[2]+.45+lift)*.001);
   brush.rotation.set(demo===3?1.05:.65,x*.35,(flipped?0:Math.PI)+grip*(demo===2?.78:.28),'ZXY');texture.needsUpdate=true;
 }
 render=true
}
list('demos',lessons.map(x=>x[0]),d=>{demo=d;show()});
$('play').onclick=()=>{if(clock>=1)clock=0;playing=!playing;controls()};
$('restart').onclick=()=>{clock=0;playing=true;controls();step()};
$('progress').oninput=e=>{clock=+e.target.value/1000;playing=false;controls();step()};
function run(now){
 frameRequest=0
 if(!room||contextLost||document.hidden)return
 const dt=Math.min(.27,(now-stamp)/1000);stamp=now;
 if(mode===2&&playing&&working&&!$('book').open){clock=Math.min(1,clock+dt/lessons[demo][1]);step();if(clock===1){playing=false;controls()}}
 if(mode===0&&getHand()&&bend!==want){bend+=Math.sign(want-bend)*Math.min(Math.abs(want-bend),dt*1.25);getHand().mixer.setTime(bend*1.11);render=true}
 if(machine.tick(dt,handle))render=true
 if(render&&$('load').hidden&&stage.clientWidth){positionTool();renderStudio(renderer,scene,camera,striped);spaLayer?.draw();paintLoupe();render=false}
 wake()
}
guideUI=controller({
 spa:(st,u,notify)=>{
  $('stage').classList.add('caring')
  spaLayer=spa(stage,space,camera,getHand(),st,u,notify,()=>render=true)
 },
 water:value=>{
  if(!bath){bath=document.createElement('div');bath.className='bath';stage.append(bath)}
  bath.style.height=value*.93+'%'
 },
 protectLayer:active=>{const eraser=buttons('tools')[5];eraser.disabled=active;eraser.title=active?'前の層を保護しています。修正は「戻す」を使います。':''},
 key:()=>inLesson()?side+id:'studio',mode:()=>mode,spec:()=>getHand().spec[id],solo:()=>solo,
 stored:k=>sel[k[0]][+k[1]],beginMode:()=>{tab=2;openMode(3)},learn:()=>openMode(0),keep:keepPractice,
 commit:draft=>{sel[side][id]=draft;updateCap(getHand(),id)},
 move:k=>{id=+k[1];mode=3;changeSide(k[0]);document.querySelector('aside').scrollTop=0},
 show,remount:()=>{unmount();mountSolo();makeTool();render=true},
 note,hand:()=>openMode(0),view:v=>buttons('viewbar')[v].click(),
 tool:(i,t,w)=>{if(t)ink=t;buttons('tools')[i]?.click();if(i===6)$('file').click();if(w){$('width').value=w;refreshTools()}},
 ink:()=>ink,setInk:t=>{ink=t;refreshTools()},render:()=>render=true,
 size,syncWorkbench,revealArt,fit:()=>aim(view,false),inParts:()=>partsMode,busy:()=>!!stroke
})
desk=atelier({
 conflict:partError,active:()=>mode===3&&artMode,work,job:guideUI.job,solo:()=>solo,key:()=>side+id+(under?'裏':''),live:s=>stroke===s,
 save:saveState,render:()=>render=true,sync:syncWorkbench,note,undoNote,veil,
 previewInk,over:(c,old,next)=>{if(work().seals?.length)overStroke(c,work().seals,ratio(),cutout(changedPaint(old,next),work().band,work().curves,ratio()/1.75))},
 commit:(layer,whole)=>commitDrawing(layer,null,!whole),
 fork:()=>forkForArt(),
 showSample:p=>{quiet();unmount();mountSolo(p);makeTool();render=true},
 applySample:p=>{if(p.seals)work().seals=p.seals;commitLayer(p.layer)},
 remount:()=>{unmount();mountSolo();makeTool();render=true},
 light:(a,flash)=>{const t=a*Math.PI/180;light.position.set(-3*Math.cos(t)-4*Math.sin(t),4*Math.cos(t)-3*Math.sin(t),6);light.intensity=flash?2.08:1.62;render=true},
 cure:()=>{$('stage').classList.add('activeLight');setTimeout(()=>$('stage').classList.remove('activeLight'),550)},
 front:()=>{turn=false;aim(0,false)},turn:()=>{turn=true;refreshTools()}
})
// The tools can be folded away to give the whole screen to the hand.
// While they are folded, one row stays for the things changed most often.
const strips=['','color','draw','art','seal','parts','finish']
function stripMode(){
 const main=document.querySelector('main'),name=room==='make'&&mode!==1&&!(tab===4&&!seals.quick())?strips[tab]:''
 if((main.dataset.strip||'')!==name)main.dataset.strip=name
}
for(const [name,area] of [['brushSelect','toolbox'],['widthSelect','widthLine'],['colourSelect','inkRow']]){
 $(name).onclick=()=>{
  const main=document.querySelector('main')
  main.dataset.control=main.dataset.control===area?'':area
  for(const b of $('drawSummary').children)b.setAttribute('aria-pressed',b=== $(name)&&!!main.dataset.control)
  panel.scrollLeft=0
  const active=$(area).querySelector('button.on')
  if(active)bring(active)
  size()
 }
}
function foldPanel(shut){
 document.querySelector('main').dataset.control=''
 for(const b of $('drawSummary').children)b.setAttribute('aria-pressed','false')
 storeDrawer()
 document.querySelector('main').classList.toggle('full',shut);stripMode();panel.scrollTop=panel.scrollLeft=0
 restoreDrawer()
 const chosen=[...panel.querySelectorAll('.on')].filter(b=>b.clientWidth);(shut?chosen.slice(0,1):chosen).forEach(bring)
 $('panelToggle').setAttribute('aria-expanded',!shut)
 $('panelToggle').innerHTML=icon(shut?'up':'down')+'<span>'+(shut?'道具':'爪を広く表示')+'</span>'
 $('panelToggle').setAttribute('aria-label',shut?'道具のメニューを開く':'爪を広く表示')
}
$('panelToggle').onclick=()=>foldPanel($('panelToggle').getAttribute('aria-expanded')==='true')
foldPanel(false)
// Menus close as soon as something outside them is used.
const menus=[['viewToggle','viewMenu'],['moreToggle','more']]
function closeMenus(except){
 for(const [key,menu] of menus)if(menu!==except){$(menu).classList.remove('open');$(key).setAttribute('aria-expanded',false);if(menu==='viewMenu')$(menu).hidden=true}

}
for(const [key,menu] of menus)$(key).onclick=()=>{
 closeMenus(menu)
 const open=$(menu).classList.toggle('open');$(key).setAttribute('aria-expanded',open)
 if(menu==='viewMenu')$(menu).hidden=!open
}
$('more').addEventListener('click',()=>closeMenus());$('viewMenu').addEventListener('click',()=>closeMenus())
document.addEventListener('pointerdown',e=>{if(!menus.some(m=>m.some(k=>$(k).contains(e.target))))closeMenus()},true)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeMenus()
 if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z'||document.querySelector('dialog[open]')||mode===2||!stage.clientWidth||e.target.matches?.('input[type=text],input[type=search]'))return
 e.preventDefault();$(e.shiftKey?'redo':'undo').click()
})
copier({
 $,names,source:()=>({side,id}),busy:busyNail,
 ready:()=>{if(stroke||seals.started()){note('シールを貼り終えてから写してください');return false}putDownMachine();return true},
 apply:async(targets,groups,mirror,exact,active)=>{
  const origin=current(),here={side,id,visit}
  await Promise.all([...new Set(targets.map(t=>t.side))].map(load))
  if(!active()||leavingCheck||here.visit!==visit||here.side!==side||here.id!==id||current()!==origin)return '写す元を選び直してください'
  const from=mirror?flipDesign(origin):origin,copies=[],alerts=[]
  const originSize=tipSpec(getHand().spec[id],from)
  for(const t of targets){
   const target=sel[t.side][t.id],h=hands[t.side],label=titleOf(t.side+t.id)
   const reason=verifySelection(from,target,groups)
   if(reason)return label+'　'+reason
   const spec=tipSpec(h.spec[t.id],target)
   const next=transferDesign(from,target,originSize,spec,groups,exact)
   if(groups.some(k=>['all','shape','parts','pattern'].includes(k))){
    const error=fitLinks(h,t.id,next)
    if(error)return label+'　'+error
   }
   const dims=next.tipSize||{width:spec.W,length:spec.L+(next.cap?next.E:.6)}
   for(const back of [false,true]){
    const group=back?'back':'parts'
    const copying=groups.includes('all')||groups.includes(group)
    if(!copying&&!groups.includes('shape'))continue
    const parts=(back?next.back:faceOf(next))?.parts||[]
    const original=(back?from.back:faceOf(from))?.parts||[]
    const before=parts.map((p,i)=>copying&&original[i]?{...p,size:original[i].size}:p)
    const affected=new Set([...edgeParts(before,dims),...edgeParts(parts,dims)])
    if(!affected.size)continue
    const entries=Array.from(affected,n=>{
     const size=parts[n-1].size,prior=before[n-1].size
     return n+'番（'+(size!==prior?prior.toFixed(1)+' → ':'')+size.toFixed(1)+' mm）'
    })
    alerts.push(label+(back?'の裏':'の表')+'　'+entries.join('、'))
   }
   copies.push([t,next])
  }
  if(alerts.length&&!confirm('縁にかかる可能性があります。\n'+alerts.join('\n')+'\nこのまま写しますか？'))return '対象の指や飾りの大きさを変更できます'
  if(groups.includes('all')&&!await protectOriginal(active))return '控えを保存できないため、置き換えを中止しました。作品の管理から編集用ファイルを書き出せます。'
  if(!active()||here.visit!==visit||current()!==origin)return '編集状態が変わりました。選び直してください。'
  saveState()
  for(const [t,next] of copies){
   sel[t.side][t.id]=next
   updateCap(hands[t.side],t.id)
  }
  Object.values(hands).forEach(h=>{h.root.visible=h===getHand()&&mode!==1})
  if(mode===3){turn=!outer().tipSize;if(!turn)getHand().root.visible=false;aim(turn?4:0);refreshTools()}else sync()
  undoNote(targets.length+'本に写しました')
  return ''
 }
})
// Render each comparison from the same naked nail bounds. Toggling the new
// object does not alter the live mesh, camera, history or saved thumbnails.
// Edit the front of a single nail, using the same undo stack and persistence
// path as the brush. A thumbnail is an independent mesh, never the live one.
function checkFace(k,s){
 const face=faceOf(s)
 if(!face?.parts?.length)return ''
 const mesh=cap(getHand().spec[k],{...face,parts:[]})
 try{return collision(mesh.geometry,face.parts)}
 finally{dispose(mesh)}
}
function exchangeNails(k,range){
 if(!Number.isInteger(k)||k===id||k<0||k>=5)return '別の爪を選んでください'
 const h=getHand(),rows=sel[side],spec=i=>tipSpec(h.spec[i],rows[i])
 const groups=range==='color'?['color']:['color','pattern','ink','seals','parts','finish']
 const pair=[]
 for(const [a,b] of [[id,k],[k,id]]){
  const next=transferDesign(rows[a],rows[b],spec(a),spec(b),groups)
  const reason=range!=='color'&&(fitLinks(h,b,next)||checkFace(b,next))
  if(reason)return names[b]+'　'+reason
  pair.push([b,next])
 }
 if(range!=='color'){
  const caps=h.caps.slice(),pending=[]
  try{
   for(const [j,s] of pair){
    const face=faceOf(s),mesh=cap(h.spec[j],face)
    pending.push({j,face,mesh})
    if(!face.tipSize){h.nails[j].add(mesh);caps[j]=mesh}
   }
   for(const {j,face,mesh} of pending){
    const problem=collision(mesh.geometry,face.parts||[],mesh,face.tipSize?null:{...h,caps},j)
    if(problem)return names[j]+'　'+problem
   }
  }finally{for(const {mesh} of pending)dispose(mesh)}
 }
 saveState()
 for(const [j,s] of pair)rows[j]=s
 updateCap(h,k)
 rackUI.reset()
 commitLayer(work().layer,true);sync()
}
let curveGuide=null
$('footSuggest').textContent='足用チップの候補（幅 × 長さ）は'+[0,1,2,3,4].map(i=>{
 const d=wideTip(i);return names[i]+' '+d.width+' × '+d.length
}).join('、')+' mm です。形の設定で「足用の幅広チップ」を選び、指ごとに調整できます。'
function openDetails(index){
 if(room!=='make'||guideUI.session()||!getHand())return
 if(under){note('表側に戻ってから細部を編集してください');return}
 if(stroke||seals.started()){note('今の操作を終えてください');return}
 putDownMachine()
 if(mode!==3||![2,5].includes(tab))openTab(index===1||index===2?5:2)
 if(!solo||mode!==3)return
 const sideSpec=()=>tipSpec(getHand().spec[id],work())
 const photo=$('referenceDock').hidden?null:$('pinPhoto')
 const no=photo&&$('photoOrder').querySelectorAll('select')[id]?.value
 const title=titleOf(side+id)+(no?' 写真'+no+'番':'')
 detailTools({
  photo,guide:()=>curveGuide,mark:p=>curveGuide=p,
  index,title,read:()=>work(),geometry:()=>solo.geometry,check:partError,color:()=>ink,
  spec:()=>{const p=sideSpec();return {W:p.W,L:p.L+work().E}},
  selected:()=>rackUI.selection()?.userData.index??-1,
  aspect:()=>ratio()/1.75,
  paintBase:()=>{
   const tx=polish({...work(),curves:null},false,ratio(),false,sideSpec())
   tx.dispose();return tx.image
  },
  preview:angle=>{
   const mesh=cap(getHand().spec[id],work())
   mesh.rotation.y=angle*Math.PI/180
   try{return pieceFrame(mesh).after}finally{dispose(mesh)}
  },
  others:sel[side].flatMap((_,k)=>k===id?[]:[[k,titleOf(side+k)]]),
  exchange:exchangeNails,
  change:(patch,label)=>{
   if(!validCurves(patch.curves)||!validMaterials(patch.materials)||patch.parts?.some(p=>!validForm(p.form3d)))return '調整できる範囲を超えました'
   const error=patch.parts?partError(patch.parts):patch.materials&&checkFace(id,{...work(),...patch})
   if(error)return error
   saveState();history.at(-1).action=label
   Object.assign(work(),patch)
   commitLayer(work().layer,true);sync()
   if(partsMode)rackUI.refresh()
  },
  canUndo:()=>history.length>0,canRedo:()=>future.length>0,
  undo:()=>{if(!history.length)return false;$('undo').click();return true},
  redo:()=>{if(!future.length)return false;$('redo').click();return true}
 })
}
for(const [parent,where,text,index] of [
 ['more','prepend','細部を編集',0],['colorRow','after','素材を重ねる・光と透け方',3],
 ['reliefTools','before','立体の形・石の配置',1],['artPanel','prepend','線を描く・柄を切り抜く',0]
]){
 const b=document.createElement('button');b.className='open-detail';b.type='button'
 b.textContent=text;b.setAttribute('aria-haspopup','dialog');b.onclick=()=>openDetails(index)
 $(parent)[where](b)
}
function pieceFrame(mesh,added){
 const group=new T.Group()
 group.add(mesh)
 mesh.geometry.computeBoundingBox()
 const bounds=mesh.geometry.boundingBox.clone(),size=bounds.getSize(V())
 group.scale.setScalar(.042/Math.max(size.y,size.x*1.22))
 group.updateMatrixWorld(true);bounds.applyMatrix4(group.matrixWorld)
 const draw=()=>renderPlate({scene,renderer},[{group,bounds}],4,.16).frame
 const item=added==null?null:mesh.children.find(n=>n.userData.jewel&&n.userData.index===added)
 if(added!=null&&!item?.visible)throw Error('この位置には飾りを置けません')
 const after=draw()
 if(!item)return {after}
 item.visible=false
 try{return {before:draw(),after}}
 catch(error){after.width=0;throw error}
 finally{item.visible=true}
}
async function previewOrigin({key,nail,stored},active){
 const h=await load(key[0])
 if(!active())return
 // Decode only the chosen front. The other nine painted nails remain packed.
 const face=faceOf(nail)
 const {back,otherFit,natural,inkFit,artBase,sheetBase,...raw}=face
 const design=stored?await unpack(raw,toCanvas):raw
 if(!active())return
 const source=stored?adopt({R:[design],L:[]}).R[0]:raw
 const mesh=cap(h.spec[+key[1]],source)
 try{return pieceFrame(mesh).after}finally{dispose(mesh);render=true}
}
async function previewPieces(source,index,keys,mirror,percent,active){
 const at=visit,model=sel,focus=side+id
 await Promise.all([...new Set([source.key[0],...keys.map(k=>k[0])])].map(load))
 if(!active()||visit!==at||model!==sel)return
 const from=hands[source.key[0]].spec[+source.key[1]],changes=[],frames=[],errors=[]
 const release=()=>{for(const f of frames)f.before.width=f.after.width=0}
 try{
  for(const hand of ['R','L']){
   const group=keys.filter(k=>k[0]===hand)
   if(!group.length)continue
   const h=hands[hand],caps=h.caps.slice(),temps=[]
   if(mode===3&&shell&&hand===side&&!outer().tipSize)caps[id]=shell
   try{
    for(const key of group){
     const k=+key[1],target=sel[hand][k]
     const {next,part,error}=addOrnament(source.nail,index,target,from,h.spec[k],mirror,percent)
     if(error){errors.push(titleOf(key)+'　'+error);continue}
     const face=faceOf(next),mesh=cap(h.spec[k],face)
     temps.push({key,k,face,mesh})
     if(!face.tipSize){h.nails[k].add(mesh);caps[k]=mesh}
     changes.push({key,h,k,target,next,part})
    }
    // Check simultaneous additions on neighbouring nails against each other.
    for(const {key,k,face,mesh} of temps){
     const error=collision(mesh.geometry,face.parts,mesh,face.tipSize?null:{...h,caps},k)
     if(error)errors.push(titleOf(key)+'　'+error)
    }
    if(!errors.length)for(const {key,mesh,face} of temps){
     const part=face.parts.at(-1)
     frames.push({...pieceFrame(mesh,face.parts.length-1),key,size:part.size})
    }
   }finally{for(const {mesh} of temps)dispose(mesh);render=true}
  }
  if(errors.length){release();return {error:errors.join('／')}}
  return {frames,release,async apply(backup){
   if(backup&&!await protectOriginal(active))return '控えを保存できないため、追加を中止しました。'
   if(!active()||leavingCheck||room!=='make'||at!==visit||focus!==side+id||sel!==model||stroke||seals.started()||
      changes.some(({h,k,target})=>sel[h.s][k]!==target))return '編集状態が変わりました。選び直してください。'
   saveState()
   for(const {h,k,next} of changes)sel[h.s][k]=next
   for(const {h,k,key} of changes){
    if(key===focus&&(mode===3||mode===1)){
     if(mode===1)updateCap(h,k)
     unmount();mountSolo()
     if(mode===3){editedCap=[h,k];rackUI.reset();makeTool();refreshTools();syncWorkbench()}
    }else updateCap(h,k)
   }
   sync();render=true;undoNote((keys.length<=2?keys.map(titleOf).join('・'):keys.length+'本')+'に飾りを追加しました')
   return ''
  }}
 }catch(e){release();throw e}
}
piecePicker({
 $,names,types:partNames,swatch:partSwatch,titleOf,
 current:()=>({key:side+id,nail:current()}),
 available:()=>room==='make'&&!under,
 list:async()=>(await lib.list()).filter(w=>w.id!==workId),
 read:async key=>{
  const record=await lib.read(key)
  if(![1,2].includes(record?.v))throw Error('この作品は読み込めません。')
  return record.sel
 },
 previewOrigin,previewPieces
})
const sheetRows=design=>describeDesign(design,{names,forms,labels,patterns,colors},{L:hands.L?.spec,R:hands.R?.spec})
const photograph=showcase({get renderer(){return renderer},scene,names,load,title:()=>room==='make'?meta.name:'',
 key:()=>room==='make'?workId:'',rows:()=>sheetRows(sel),
 note:()=>room==='make'?meta?.sheetMemo:'',
 memo:async s=>{
  const m=meta
  if(room!=='make'||!m||!await lib.retry()||meta!==m||room!=='make')return false
  const previous=m.sheetMemo
  m.sheetMemo=s
  touched()
  if(await saveWork()&&persistent)return true
  if(m===meta&&m.sheetMemo===s)m.sheetMemo=previous
  return false
 },
 ready:()=>{
  if(seals.started()){note('シールの貼り付けを完了するか、取り消してから撮影してください');return false}
  putDownMachine();if(mode===1&&!outer().tipSize)openMode(0)
  return !!getHand()&&!stroke&&!guideUI.session()&&(mode===0||mode===3||mode===1&&outer().tipSize)
 },
 current:()=>{machine.stop();return {digit:id,side,close:mode===3}},
 designs:h=>h.nails.map((n,j)=>{
  if(h===getHand()&&mode===3&&j===id)return shell
  if(!h.caps[j]&&sel[h.s][j].tipSize)updateCap(h,j,true)
  return h.caps[j]
 }),
 resume:()=>{render=true}
})
// Works are kept without a save button. Every change is written a moment later.
const lib=library(),prepared=new Map()
let previewSource=null,workId=null,meta=null,saveTimer=0,waiting=0,unsaved=false,saving=Promise.resolve(true),visit=0,opening=-1
const lesson={sel:{R:fresh(),L:fresh()},side:'R',id:1}
const guide=coach({$,host:$('stage'),at:()=>room==='make',drawn:()=>outer().layer,historyTop:()=>history.at(-1),fit:size,finish:()=>window.dispatchEvent(new Event('nail:open'))})
function editorPoint(){
 const drawing={}
 for(const k of ['flow','force','angle','fileAngle'])drawing[k]=+$(k).value
 for(const k of ['grit','eta','steady','mirror','where'])drawing[k]=$(k).value
 for(const k of ['tidy','taper'])drawing[k]=$(k).checked
 return {side,id,all,under,mode,tab,tool,zoom,grip,ink,flipped,fullHand,widths:[...widths],drawing,
  group:typeof captureNailGroup==='function'?captureNailGroup():null}
}
function saveNote(text){
 if(!persistent&&text==='保存中…')text='閉じると消えます'
 $('saved').textContent=text
 $('saved').dataset.status=text==='保存済み'?'saved':text==='保存できません'||text.includes('消えます')?'warning':''
 $('workName').textContent=meta?.name||'新しい作品'
 $('workTitle').setAttribute('aria-label',($('workName').textContent)+'　'+(text==='保存済み'?'このブラウザに':'')+text+'　保存・名前・別案')
 if($('directRescue'))$('directRescue').hidden=$('saved').dataset.status!=='warning'
}
const statusText=()=>!persistent?'閉じると消えます':savedVersion?'保存済み':'このまま残す'
async function workSnapshot(){
 const data=portable(sel),cursor=editorPoint(),hues=[...new Set([...data.R,...data.L].flatMap(s=>[s.hex,s.natural?.hex,s.back?.hex]).filter(Boolean))]
 const m={...meta,cursor,side:cursor.side,hues}
 return {meta:m,sel:await pack(data,toBlob)}
}
function touched(){
 if(room!=='make'||!workId)return
 if(!unsaved)waiting=performance.now()
 unsaved=true;saveNote('保存中…');clearTimeout(saveTimer);saveTimer=setTimeout(saveWork,Math.max(0,Math.min(900,waiting+5000-performance.now())))
}
let persistent=true,savedVersion=null,leavingCheck,branchBusy=false
// Back up the verified persisted revision before changing any destination.
async function protectOriginal(active){
 const at=visit,original=meta
 try{
  if(!savedVersion&&!unsaved&&!writingNow)touched()
  if(!await flushWork()||!persistent||!active()||!savedVersion||unsaved||at!==visit||original!==meta)return false
  const version=savedVersion
  await lib.rememberAuto(version)
  return active()&&at===visit&&original===meta&&version===savedVersion&&!unsaved&&!writingNow
 }catch(error){console.warn(error);return false}
}
let declinedFork=false,recovering=null,writingNow=false,discardOnExit=false
function reportFailure(){
 saveNote('保存できません')
 if(leavingCheck||recovering)return
 // Wait for a blocking tool sheet to close before asking about a failed save.
 const sheet=[...document.querySelectorAll('dialog[open]')].at(-1)
 if(sheet||document.hidden){
  const at=visit,attempt=saving
  const resume=()=>{
   if(room==='make'&&visit===at&&unsaved&&attempt===saving&&!writingNow)reportFailure()
  }
  if(document.hidden)document.addEventListener('visibilitychange',resume,{once:true})
  else sheet.addEventListener('close',resume,{once:true})
  return
 }
 recovering=pageUI.recover().then(choice=>{
   recovering=null
   if(choice==='retry')return retainWork()
   if(choice==='discard'){
    discardOnExit=true
    $('back').click()
   }
  })
}
function abandonChanges(){
 unsaved=declinedFork=false;clearTimeout(saveTimer);saving=Promise.resolve(true)
}
window.addEventListener('beforeunload',e=>{
 if(room==='make'&&(unsaved||writingNow||seals.started()||seals.hasDrafts()||!persistent&&savedVersion)){
  e.preventDefault();e.returnValue=''
 }
})
function saveWork(){
 clearTimeout(saveTimer)
 if(!unsaved||!workId||room!=='make')return saving
 unsaved=false
 writingNow=true
 const m=meta,data=portable(sel),point=editorPoint(),at=visit
 const live=()=>at===visit&&m===meta&&room==='make'
 const writing=saving.then(async()=>{
  try{
   if(!m.name)m.name=nextName(await lib.list())
   const packed=await pack(data,toBlob)
   const hues=[...new Set([...data.R,...data.L].flatMap(s=>[s.hex,s.label,s.natural?.hex,s.natural?.label,s.back?.hex,s.back?.label]).filter(Boolean))]
   const row={...m,cursor:point,side:point.side,hues}
   if(!live())return false
   let result=await lib.commit(row,packed,savedVersion,null,'ask')
   if(result.conflict){
    if(!live()||writing!==saving)return false
    if(document.hidden||!await pageUI.chooseFork()){
     if(live()){declinedFork=unsaved=true;saveNote('保存できません')}
     return false
    }
    if(!live())return false
    result=await lib.commit(row,packed,savedVersion,null,'fork')
   }
   if(!live())return false
   declinedFork=false
   const old=m.id
   prepared.delete(old)
   if(window.history.state?.newNail===old){
    const {newNail,designStart,...state}=window.history.state
    try{window.history.replaceState(state,'')}catch{}
   }
   Object.assign(m,{...result.meta,name:m.name===row.name?result.meta.name:m.name,swatches:m.swatches,sheetMemo:m.sheetMemo})
   savedVersion=result.meta
   if(result.forked){
    workId=m.id
    if(location.hash==='#make/'+old)window.history.replaceState(window.history.state,'','#make/'+workId)
    const diff=result.diff.map(key=>(key[0]==='L'?'左':'右')+names[Number(key[1])])
    alert('別の画面の変更を守るため、今の作品は「'+m.name+'」に残しました。'+(diff.length?'異なる爪は'+diff.join('、')+'です。':''))
   }
   if(saving===writing&&!unsaved){
    previewSource={id:m.id,updated:m.updated,data}
    const durable=await lib.lasting()
    if(live()&&saving===writing&&!unsaved){persistent=durable;saveNote(statusText())}
   }
   if(!m.asked&&persistent){m.asked=true;try{navigator.storage?.persist?.().catch(()=>{})}catch{}}
   return true
  }catch(e){
   console.warn(e)
   if(saving===writing&&live()){unsaved=true;reportFailure()}
   return false
  }finally{if(saving===writing)writingNow=false}
 })
 saving=writing
 return writing
}
async function flushWork(){
 // The previous cursor is authoritative until all selected hands are ready.
 if(opening===visit)return true
 const at=visit,source=meta
 let ok=await saveWork()
 while(ok&&source===meta&&at===visit&&(unsaved||writingNow))ok=await saveWork()
 if(!ok||source!==meta||at!==visit||!savedVersion||room!=='make')return ok
 const point=editorPoint(),m=meta
 if(JSON.stringify(point)!==JSON.stringify(m.cursor)){
  const changedSide=point.side!==m.side
  const patch=changedSide?{cursor:point,side:point.side,pictured:0,thumb:null}:{cursor:point}
  try{if(await lib.patch(m.id,patch,m.updated))Object.assign(m,patch)}
  catch(e){console.warn(e);if(at===visit&&m===meta){unsaved=true;saveNote('保存できません')}return false}
 }
 return true
}
async function retainWork(){
 if(room!=='make')return false
 if(!persistent)try{persistent=await lib.retry()}catch(e){console.warn(e)}
 touched()
 return await saveWork()&&persistent
}
// Ask before navigation changes the visible page or drops the undo stack.
function approveLeave(){
 if(leavingCheck)return leavingCheck
 if(recovering||$('saveConflict').open)return false
 const discard=discardOnExit
 discardOnExit=false
 if(room!=='make')return true
 // Browser history can bypass every in-app button, including sheet controls.
 const dialog=[...document.querySelectorAll('dialog[open]')].at(-1)
 if(dialog){
  if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close()
  return false
 }
 if(!studioViews.beforeLeave())return false
 if(stroke)cancelTouch()
 const lock=[document.querySelector('main'),document.querySelector('header'),document.querySelector('.ns-root')].filter(el=>el&&!el.inert)
 lock.forEach(el=>el.inert=true)
 leavingCheck=(async()=>{
  if(!await seals.canExit())return false
  if(discard){abandonChanges();return true}
  let ok=await flushWork()&&(!savedVersion||persistent)
  while(!ok){
   if(declinedFork)return false
   const choice=await pageUI.recover()
   if(choice==='stay')return false
   if(choice==='discard'){abandonChanges();return true}
   ok=await retainWork()
  }
  return true
 })().finally(()=>{lock.forEach(el=>el.inert=false);leavingCheck=null})
 return leavingCheck
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&room==='make'&&!recovering&&!declinedFork)flushWork()})
window.addEventListener('pagehide',()=>{if(room==='make'&&!recovering&&!declinedFork)flushWork()})
// A variant starts with a clean history and an independent stored copy, but
// keeps the camera, selected finger and tool. Never enter on a failed write.
// Keep one return point in this tab, fenced by the exact saved revision.
let branchSource
async function forkDesign(){
 if(branchBusy||room!=='make'||stroke||seals.started()||seals.hasDrafts())return false
 branchBusy=true
 const main=document.querySelector('main'),before=visit,wasInert=main.inert
 main.inert=true
 try{
  if(!savedVersion&&!unsaved)touched()
  if(!await flushWork()||before!==visit||unsaved)return false
  const source=meta.id,now=Date.now(),fresh=meta.pictured===meta.updated
  const key=newId(),row={id:key,origin:'variant',name:variantName(meta.name,key),created:now,updated:now,cursor:editorPoint(),pictured:fresh?now:0}
  await lib.copy(source,row,savedVersion)
  const [,copy]=await lib.readWork(key)
  if(!copy||before!==visit)return false
  branchSource={id:source,rev:savedVersion.rev,history,future}
  workId=key;meta=copy;savedVersion={...copy};previewSource=null
  window.history.replaceState(window.history.state,'','#make/'+key)
  history=[];future=[];merging='';refreshHistory();saveNote(statusText())
  note('「'+copy.name+'」を開きました。元の作品は残っています。')
  return true
 }catch(error){console.warn(error);note('別案を作れませんでした。元の作品で続けます。');return false}
 finally{if(visit===before)main.inert=wasInert;branchBusy=false}
}
const forkForArt=forkDesign
async function priorPicture(data,hand){
 const at=visit,h=await load(hand)
 const design=adopt(await unpack({R:[],L:[],[hand]:data[hand]},toCanvas))
 if(at!==visit)throw Error('作品が変わりました')
 const meshes=savedNails(h,design[hand])
 try{return thumbnail({renderer,scene},h,meshes,.56)}
 finally{meshes.forEach(dispose);render=true}
}
async function compareWorks(key,hSide){
 const at=visit,h=await load(hSide)
 const one=async design=>{
  if(at!==visit)throw Error('作品が変わりました')
  const meshes=savedNails(h,design[hSide])
  try{return thumbnail({renderer,scene},h,meshes,.56)}
  finally{meshes.forEach(dispose);render=true}
 }
 const original=await savedDesign(key,hSide),a=await one(original)
 try{return [a,await one(sel)]}catch(e){a.width=0;throw e}
}
// The preceding visit has released its shells. Build only the hand in use.
async function putDesign(next,{side:hand='R',id:nail=1,all:group=false,mode:m=0},point){
 const at=visit
 sel=next;editedCap=null;under=false
 history=[];future=[];merging=''
 id=nail;all=group;mode=m;tab=0;bend=want=0;zoom=1
 fullHand=!!point?.fullHand
 if(point){
  tab=point.tab;tool=point.tool;under=point.under&&!!next[hand][id].cap
  if(tool===6&&under)tool=0
  grip=point.grip;flipped=point.flipped
  if(point.ink)ink=point.ink
  point.widths.forEach((n,i)=>widths[i]=n)
  // Only cursorInfo's allow-listed controls can reach this point. Assign
  // silently, so restoring a project does not alter the device defaults.
  for(const [k,v] of Object.entries(point.drawing||{})){
   if(typeof v==='boolean')$(k).checked=v
   else $(k).value=v
  }
  $('forceVal').textContent=$('force').value+'%'
  $('angleVal').textContent=$('angle').value+'°'
 }
 Object.values(hands).forEach(h=>h.mixer.setTime(0))
 if(!await changeSide(hand))return false
 if(at===visit&&getHand()){
  if(typeof restoreNailGroup==='function')restoreNailGroup(point?.group||null)
  if(nailGroup){
   const request=seq
   sync()
   try{await Promise.all([...new Set(nailGroup.map(k=>k[0]))].map(load))}
   catch(error){if(at===visit&&request===seq)loadFailed(error,!hands.R?'R':!hands.L?'L':null);return false}
   if(at!==visit||request!==seq)return false
   sync()
  }
  if(point){zoom=point.zoom;size()}
 }
 if(at===visit&&hand==='L'&&!hands.R)load('R').catch(console.error)
 return at===visit
}
async function leaveSpace(){
 curveGuide=null
 const from=room
 if(!from)return
 $('tryLoad').onclick=null;note('')
 ++seq // A pending changeSide must not remount the editor after navigation.
 guide.stop();closeMenus();if(stroke)cancelTouch()
 if(typeof mixNow!=='undefined')mixNow.reset?.()
 playing=false
 if(getHand()){mode=0;show(true,{leaving:true})}
 seals.clearDrafts()
 room=''
 // Release only derived resources. Paint layers are still needed by the
 // asynchronous save, the next thumbnail or an unfinished lesson.
 for(const h of Object.values(hands)){
  h.root.visible=false
  h.caps.forEach(dispose)
  h.caps.length=0
 }
 renderer?.renderLists?.dispose()
 releaseGelBuffer(renderer)
 releaseSealCache()
 history=[];future=[];merging=''
 if(from==='lesson'){Object.assign(lesson,{sel,side,id});return}
 savedVersion=null;workId=null;meta=null;declinedFork=false
}
async function openWork(key){
 if(room==='make'&&workId===key)return
 const my=opening=++visit
 loadingEditor(true);saveNote('読込中…')
 await leaveSpace();await saving
 if(my!==visit)return
 previewSource=null
 const entry=window.history.state
 const o=prepared.get(key)||(entry?.newNail===key?entry.designStart:null)||{}
 let next=o.sel,m=null
 persistent=await lib.lasting()
 if(my!==visit)return
 try{
  if(!next){
   const [saved,row]=await lib.readWork(key)
   if(my!==visit)return
   if(!!saved!==!!row)throw Error('作品の記録が一致しません')
   if(saved&&![1,2].includes(saved.v))throw Error('作品の保存形式に対応していません')
   if(saved){next=adopt(await unpack(saved.sel,toCanvas,true));m=row}
   else if(Number.isInteger(o.example))next=adopt(studioViews.example(o.example))
   else if(o.collection!=null){
    const set=await prepareCollection(o.collection,o.step,()=>my===visit)
    if(!set||my!==visit)return
    next=adopt(set)
   }else if(o.sample!=null)next=adopt(sampleDesign(o.sample))
   else if(!prepared.has(key)&&entry?.newNail!==key){alert(!persistent?'保存先を開けません。作品一覧で再読み込みしてください。':'この作品は削除されたか、別のブラウザで作られました。');pageUI.go('');return}
  }
 }catch(e){
  // Never continue on an empty hand here. Its first change would replace the work.
  console.error(e);if(my!==visit)return
  alert('この作品を開けませんでした。');pageUI.go('');return
 }
 if(my!==visit)return
 // History entries for untouched drafts may be revisited with Back/Forward.
 // Saved rows always win. No empty design is inserted for a visit.
 if(!m&&prepared.has(key)&&!o.sel&&location.hash==='#make/'+key){
  try{
   const {name,sample,example,collection,step,side,id,all}=o
   window.history.replaceState({...window.history.state,newNail:key,designStart:{name,sample,example,collection,step,side,id,all}},'')
   prepared.delete(key)
  }catch{}
 }
 if(m||o.sel)prepared.delete(key)
 next??={R:fresh(),L:fresh()}
 ownColors.clear();[...next.R,...next.L].forEach(s=>{ownColors.add(s.col);if(s.natural?.col!=null)ownColors.add(s.natural.col);if(s.back?.col!=null)ownColors.add(s.back.col)});listColors()
 room='make';workId=key;unsaved=false
 meta=m?{...m}:{id:key,name:o.name||'',created:Date.now()}
 savedVersion=m
 saveNote('読込中…')
 const point=m?cursorInfo(m.cursor,m.side):null
 // Keep the decoded work, including unsaved examples, across retries.
 const mount=async()=>{
  if(my!==visit||workId!==key)return
  $('tryLoad').onclick=null
  saveNote('読込中…')
  const ready=await putDesign(next,point||{side:o.side,id:o.id,all:o.all??(o.id==null)},point)
  if(my!==visit)return
  if(!ready){$('tryLoad').onclick=mount;return}
  if(branchSource?.id===key){
   if(m?.rev&&m.rev===branchSource.rev){
    history=branchSource.history;future=branchSource.future;refreshHistory()
   }
   branchSource=null
  }
  opening=-1
  loadingEditor(false)
  saveNote(statusText())
  // Practice results have no other persistent home. Templates wait for an edit.
  if(o.sel)touched()
  if(o.coach){foldPanel(false);guide.start()}
  else if(o.reference){
   const file=o.reference
   delete o.reference
   if(await studioViews.openReference()&&my===visit)mixNow.reference(file)
  }else window.dispatchEvent(new Event('nail:open'))
 }
 await mount()
}
async function openLesson(part){
 const my=++visit
 if(!inLesson()){
  await leaveSpace()
  if(my!==visit)return
  room='lesson'
  if(!await putDesign(lesson.sel,lesson)){
   if(my===visit)$('tryLoad').onclick=()=>{room='';openLesson(part)}
   return
  }
 }
 if(my===visit&&getHand())foldPanel(false),openMode(part==='demo'?2:busyNail(side+id)?3:0)
}
function keepPractice(){
 // The later record of the practice course has no meaning on a work.
 const kept=cloneAll(sel);[...kept.R,...kept.L].forEach(s=>delete s.lastService)
 pageUI.start({name:'練習の仕上がり',sel:kept,side,id})
}
$('keepPractice').onclick=keepPractice
$('serviceDlg').addEventListener('close',()=>{if(inLesson()&&mode===3&&!guideUI.session())openMode(0)})
// Nails of a saved work, built apart from the hand in the studio.
function savedNails(h,nails){
 return nails.map((s,i)=>!s.cap&&!painted(s.natural)?null:cap(h.spec[i],work(s)))
}
async function savedDesign(key,hand){
 const saved=await lib.read(key)
 if(!saved)throw Error('作品がありません')
 // Thumbnails use only one hand. A full photograph can still show both.
 const data=hand?{R:[],L:[],[hand]:saved.sel[hand]}:saved.sel
 return adopt(await unpack(data,toCanvas))
}
async function drawPicture(m){
 const my=visit,hand=m.side||'R'
 const recent=previewSource?.id===m.id&&previewSource.updated===m.updated
 const design=recent?adopt(previewSource.data):await savedDesign(m.id,hand)
 if(recent)previewSource=null
 if(my!==visit)return
 const h=await load(hand)
 if(my!==visit)return
 const meshes=savedNails(h,design[hand])
 let canvas,thumb
 try{canvas=thumbnail({renderer,scene},h,meshes)}finally{meshes.forEach(dispose);render=true}
 try{thumb=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.86))}finally{canvas.width=0}
 if(thumb)await lib.patch(m.id,{thumb,pictured:m.updated,look:LOOK},m.updated,null,hand)
}
// A slow library read must not open a different work after navigation.
// A burst of requests decodes one set at a time, keeping only the last tap.
let requestedPhoto=null,readingPhoto=false
async function photographWork(m,refresh){
 requestedPhoto={work:m,at:visit,refresh}
 if(readingPhoto)return
 readingPhoto=true
 try{
  while(requestedPhoto){
   const {work:item,at,refresh:reload}=requestedPhoto
   requestedPhoto=null
   if(at!==visit)continue
   let design,work
   try{
    // Match the note to exactly the revision being photographed.
    const [row,version]=await lib.readWork(item.id)
    if(!row||!version||row.v>2)throw Error('作品を読み込めませんでした。')
    work={...version}
    design=adopt(await unpack(row.sel,toCanvas))
   }
   catch(e){if(at===visit&&!requestedPhoto)throw e;continue}
   if(at!==visit||requestedPhoto)continue
   const built={}
   photograph({
    current:()=>({digit:1,side:work.side||'R',close:false}),
    key:()=>work.id,rows:()=>sheetRows(design),note:()=>work.sheetMemo,
    memo:async sheetMemo=>{
     if(!await lib.retry())return false
     work.rev=await lib.saveMemo(work,sheetMemo)
     work.sheetMemo=sheetMemo
     if(at===visit)reload?.().catch(console.warn)
     return true
    },
    designs:h=>built[h.s]??=savedNails(h,design[h.s]),
    close:()=>Object.values(built).flat().forEach(dispose)
   },work.name)
  }
 }finally{readingPhoto=false}
}
const pageUI=pages({$,lib,studio:{
 beforeLeave:approveLeave,key:()=>room==='make'?workId:null,
 priorPicture,retain:retainWork,snapshot:workSnapshot,branch:forkDesign,compare:compareWorks,verify:sel=>unpack(sel,async(...args)=>{
  const canvas=await toCanvas(...args)
  canvas.width=0;return canvas
 }),
 prepare:(key,o)=>prepared.set(key,o),open:openWork,lesson:openLesson,picture:drawPicture,photograph:photographWork,
 leave:()=>{++visit;return leaveSpace()},work:()=>meta?({...meta,id:workId,side,name:meta.name||'新しい作品'}):null,
 rename:name=>{meta.name=name;touched()}
}})
guard({working:()=>['make','lesson'].includes(pageUI.page()),told:()=>note('もう一度戻ると、この画面を離れます')})
pageUI.show()
const normstr=t=>t.normalize('NFKC').toLowerCase().replaceAll(/\s/g,'');
const tag=(t,value)=>{let a=document.createElement(t);a.textContent=value;return a}
// Words are looked up in every part of the book, so nobody has to know where to look.
function find(){
 if(!book)return;
 const needle=normstr($('search').value),out=$('items'),parts=needle?book:[book[category]]
 out.replaceChildren();on('filters',needle?-1:category)
 let total=0
 for(const x of parts){
  const subset=x.rows.filter(row=>normstr(row.join(' ')).includes(needle)),name=buttons('filters')[book.indexOf(x)].textContent
  if(needle&&!subset.length)continue
  total+=subset.length
  const head=tag(needle?'h2':'p',(needle?name+'　':'')+subset.length+'件');head.dataset.part=book.indexOf(x);out.append(head)
  subset.forEach(r=>{let d=document.createElement('details'),h=tag('summary',r[1]);h.append(tag('small',r[0]));d.append(h);
  r.slice(2,-1).forEach((item,i)=>{let a=tag('p',item);a.prepend(tag('b',x.labels[i]));d.append(a)});
  d.append(tag('p','出典（製品ごとの手順は、その製品に限った例です）'))
  for(let key of r.at(-1).split(/\s+/)){let s=x.sources.find(el=>el[0]===key);if(s){let link=tag('a',key+'　'+s[1]+' ／ '+s[2]);link.href=s[3];link.target='_blank';link.rel='noopener noreferrer';d.append(link)}}
  out.append(d)})
 }
 if(!total)out.append(tag('p','「'+$('search').value.trim()+'」は見つかりませんでした。短い言葉や、別の呼び方で試してください。'))
 $('book').scrollTop=0;
}
$('search').oninput=find;
click('filters',i=>{
 category=i
 const head=normstr($('search').value)&&$('items').querySelector('[data-part="'+i+'"]')
 if(head)$('book').scrollTop+=head.getBoundingClientRect().top-document.querySelector('.btop').getBoundingClientRect().bottom-6
 else{$('search').value='';find()}
});
$('openbook').onclick=async()=>{$('book').showModal();if(!book){try{book=await fetch('./book.json?v=29').then(r=>r.json());find()}catch{$('items').textContent='資料を読み込めませんでした。'}}}
$('close').onclick=()=>$('book').close()


// Live editor state stays in this module. Views read it at the time of each action.
import {attachStudioViews} from './studio/screens.js'
import {paint as studioPaint,lighting as studioLighting} from './studio/finish.mjs'
import {mount as mountStudio} from './studio/solid.mjs'
const studioViews=attachStudioViews({
 coatFor:finishing.coatFor,openDetails,shown,seals,closeMenus,size,wake,editKeys,foldPanel,openTab,
 panel,guide,getHand,cap,work,dispose,load,titleOf,
 nailOf,broad,hands,changeSide,show,writable,machine,aim,
 refreshTools,placeOf,toolNames,setUnder,current,colors,labels,ownColors,
 savedNails,saveState,updateCap,unmount,mountSolo,rackUI,makeTool,syncWorkbench,
 listColors,sync,pageUI,adopt,update,
 get $(){return $},
 get id(){return id},set id(value){id=value},
 get render(){return render},set render(value){render=value},
 get tab(){return tab},set tab(value){tab=value},
 get mode(){return mode},set mode(value){mode=value},
 get guideUI(){return guideUI},
 get renderer(){return renderer},
 get scene(){return scene},
 get shell(){return shell},
 get artMode(){return artMode},
 get editedCap(){return editedCap},set editedCap(value){editedCap=value},
 get view(){return view},
 get under(){return under},set under(value){under=value},
 get previousScope(){return previousScope},set previousScope(value){previousScope=value},
 get all(){return all},set all(value){all=value},
 get fullHand(){return fullHand},set fullHand(value){fullHand=value},
 get nailGroup(){return nailGroup},set nailGroup(value){nailGroup=value},
 get merging(){return merging},set merging(value){merging=value},
 get want(){return want},set want(value){want=value},
 get bend(){return bend},set bend(value){bend=value},
 get buttons(){return buttons},
 get turn(){return turn},set turn(value){turn=value},
 get anchor(){return anchor},set anchor(value){anchor=value},
 get alignPlaced(){return alignPlaced},set alignPlaced(value){alignPlaced=value},
 get armed(){return armed},set armed(value){armed=value},
 get picking(){return picking},set picking(value){picking=value},
 get leavingCheck(){return leavingCheck},
 get history(){return history},
 get sel(){return sel},
 get side(){return side},
 get room(){return room},
 get stroke(){return stroke},
 get visit(){return visit},
 get tool(){return tool},
 get ink(){return ink},
})
