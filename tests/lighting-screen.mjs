// Render the actual studio materials. No photographs enter the browser bundle.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
import {collections} from '../src/collections.js'
const root=fileURLToPath(new URL('../',import.meta.url))
const {webkit,chromium}=createRequire(import.meta.url)('playwright')
const useWebKit=process.argv.includes('--webkit')
const picks=process.argv.slice(2).filter(a=>a!=='--webkit')
const extra=`
import {lighting as studioLighting} from './optics.js'
import {collections as lightSets,collectionHand} from './collections.js'
import dims from '../dist/R.json'
window.probeLight=async index=>{
 setupStudio()
 if(!renderer.isWebGLRenderer)throw Error('WebGL 2 required')
 const key=lightSets[index].key
 const w=450,h=180,sw=lightSets[index].loose?61:67
 const shot=new T.Scene(),cam=new T.OrthographicCamera(-sw/2000,sw/2000,sw/5000,-sw/5000,.01,6)
 shot.environment=scene.environment;shot.environmentIntensity=scene.environmentIntensity
 cam.position.z=2
 for(const n of scene.children)if(n.isLight)shot.add(n.clone())
 const main=shot.children.find(n=>n.isDirectionalLight)
 const design=adopt({R:collectionHand(index,2),L:[]}).R
 const sizes=design.map((s,i)=>tipSpec(dims[i],s)),gap=(sw-sizes.reduce((x,s)=>x+s.W,0))/6
 const areas=[]
 let x=gap
 const nails=design.map((s,i)=>{
  const p=sizes[i],n=cap(dims[i],s)
  const len=p.L+s.E
  areas.push([Math.floor((x+p.W/2)*w/sw),len*w/sw])
  n.position.set((x+p.W/2-sw/2)/1000,-len/2000,0)
  x+=p.W+gap;shot.add(n)
  return n
 })
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 renderer.setPixelRatio(1);renderer.setSize(w,h,false)
 function sample(angle,tilt,flash=false){
  studioLighting(angle,flash)
  const t=angle*Math.PI/180
  main.position.set(-3*Math.cos(t)-4*Math.sin(t),4*Math.cos(t)-3*Math.sin(t),6)
  main.intensity=flash?2.08:1.62
  nails.forEach(n=>n.rotation.y=tilt*Math.PI/180)
  renderStudio(renderer,shot,cam)
  if(renderer.getContext().isContextLost())throw Error('context lost')
  ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0)
  return ctx.getImageData(0,0,w,h).data
 }
 const wait=()=>new Promise(ok=>setTimeout(ok,30))
 const front=sample(0,0)
 await wait()
 const alpha=(px,portion)=>areas.map(([cx,len])=>{
  let sum=0
  const y=Math.round(h/2+len*(portion-.5))
  for(let i=-2;i<=2;i++)sum+=px[(y*w+cx+i)*4+3]
  return Math.round(sum/5)
 })
 const result={key,tip:alpha(front,.055),body:alpha(front,.65),checks:[]}
 // Shift the light, flash and tilt to either side. Include background
 // transmission in the comparison, even where there is no painted pigment.
 for(const [angle,tilt,flash] of [[90,0],[0,0,true],[0,-30],[0,30],[0,0]]){
  const view=sample(angle,tilt,flash)
  let count=0,delta=0,white=0,maximum=0
  for(let j=0;j<view.length;j+=4){
   if(view[j+3]>24){
    count++
    if(Math.min(view[j],view[j+1],view[j+2])>=250)white++
   }
   for(let c=0;c<4;c++){
    const diff=Math.abs(view[j+c]-front[j+c])
    delta+=diff;maximum=Math.max(maximum,diff)
   }
  }
  result.checks.push({count,delta,white,maximum})
  await wait()
 }
 nails.forEach(dispose)
 return result
}
`
const code=(await build({stdin:{resolveDir:root+'src',contents:await readFile(root+'src/start.js','utf8')+extra},bundle:true,write:false})).outputFiles[0].text
const browser=useWebKit?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const errors=[]
 const p=await browser.newPage({viewport:{width:402,height:874}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Shader'))errors.push(m.text())})
 await p.route('http://localhost/**',async r=>{
  const path=new URL(r.request().url()).pathname.slice(1)||'index.html'
  if(path==='studio.js')return r.fulfill({body:code,contentType:'application/javascript'})
  if(!/^[\w./-]+$/.test(path)||path.includes('..'))return r.abort()
  return r.fulfill({path:root+'dist/'+path})
 })
 await p.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 for(const [i,{key}] of collections.entries()){
  if(picks.length&&!picks.includes(key))continue
  const r=await p.evaluate(i=>window.probeLight(i),i)
  console.log(JSON.stringify(r))
  assert.deepEqual(errors,[])
  for(const [j,test] of r.checks.entries()){
   assert(test.count>5000&&test.white<test.count*.06,key+' visibility / clipping')
   if(j<4)assert(test.delta>test.count,key+' missing response '+j)
   else assert(test.maximum<=1,key+' failed to return to the same light')
  }
  if(key==='glass')assert(r.tip.every(x=>x>0&&x<110)&&r.body.every(x=>x>245),key)
  else if(['silk','dot'].includes(key))assert(r.body.every(x=>x>72&&x<240),key)
  else assert(r.body.every(x=>x>=245),key)
 }
}finally{await browser.close()}
