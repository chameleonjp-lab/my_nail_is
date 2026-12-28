// Render the actual studio materials. No photographs enter the browser bundle.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'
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
window.probeGel=async index=>{
 setupStudio()
 if(!renderer.isWebGLRenderer)throw Error('WebGL 2 required')
 const key=lightSets[index].key
 const w=360,h=480,sw=18
 const shot=new T.Scene(),cam=new T.OrthographicCamera(-sw/2000,sw/2000,sw/1500,-sw/1500,.01,6)
 shot.environment=scene.environment;shot.environmentIntensity=scene.environmentIntensity
 cam.position.z=2
 for(const n of scene.children)if(n.isLight)shot.add(n.clone())
 const main=shot.children.find(n=>n.isDirectionalLight)
 const design=adopt({R:collectionHand(index,2),L:[]}).R

 const i=[2,2,1,2,2,1,1,1,0][index],s=design[i],spec=tipSpec(dims[i],s)
 const obj=cap(dims[i],s),mat=obj.material
 obj.position.y=-(spec.L+s.E)/2000;shot.add(obj)
 const sheet=document.createElement('canvas'),out=sheet.getContext('2d',{willReadFrequently:true})
 sheet.width=w;sheet.height=h
 renderer.setPixelRatio(1);renderer.setSize(w,h,false)
 const images={},scale=mat.normalScale.clone()
 const wait=()=>new Promise(ok=>setTimeout(ok,16))
 function draw(label,stripes,angle=0){
  obj.rotation.y=angle*Math.PI/180
  renderStudio(renderer,shot,cam,stripes)
  if(renderer.getContext().isContextLost()||renderer.getRenderTarget()||!mat.visible)throw Error('render state lost')
  out.clearRect(0,0,w,h);out.drawImage(renderer.domElement,0,0)
  if(label)images[label]=sheet.toDataURL()
  return out.getImageData(0,0,w,h).data
 }
 function diff(a,b){
  let delta=0,count=0,outside=0,alpha=0,peak=0
  for(let i=0;i<a.length;i+=4){
   const v=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
   delta+=v;peak=Math.max(peak,v)
   if(v>2){count++;if((i/4)%w<8||(i/4)%w>w-8)outside++}
   if(a[i+3]!==b[i+3])alpha++
  }
  return {delta,count,outside,alpha,peak}
 }
 const a=draw('surface',false)
 await wait()
 mat.normalScale.set(0,0)
 const smooth=draw('flat',false)
 mat.normalScale.copy(scale)
 const result={key,surface:diff(a,smooth),images}
 if(mat.userData.gel){
  const depth=obj.geometry.attributes.gelDepth,values=depth.array.slice()
  for(const angle of [0,30,-30]){
   await wait()
   const normal=draw('bent'+angle,true,angle)
   // Keep the same compositing path. Collapse only the nonzero optical distances.
   for(let j=0;j<values.length;j++)if(values[j]>0)depth.array[j]=1e-14
   depth.needsUpdate=true
   const plain=draw('plain'+angle,true,angle)
   depth.array.set(values);depth.needsUpdate=true
   result[angle]=diff(normal,plain)
  }
 }else{
  const clean=draw('',true)
  let changed=0
  for(let y=h*.4;y<h*.6;y++)for(let x=w*.4;x<w*.6;x++){
   const o=(y*w+x)*4
   if(a[o+3]===255&&[0,1,2].some(k=>Math.abs(a[o+k]-clean[o+k])>1))changed++
  }
  result.leak=changed
 }
 await wait()
 result.restore=diff(a,draw('',false))
 dispose(obj)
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
  const result=await p.evaluate(i=>window.probeGel(i),i)
  const {images,...r}=result
  console.log(JSON.stringify(r))
  if(process.env.GEL_OUTPUT)for(const [view,src] of Object.entries(images))
   await writeFile(process.env.GEL_OUTPUT+'/'+key+'-'+view+'.png',Buffer.from(src.split(',')[1],'base64'))
  assert.deepEqual(errors,[])
  assert.equal(r.restore.peak,0,key+' restore')
  assert(r.surface.count>20,key+' missing terrain')
  if(['silk','dot','glass'].includes(key)){
   for(const angle of [0,30,-30]){
    assert(r[angle].count>100,key+' transmission '+angle)
    assert.equal(r[angle].outside,0)
    assert.equal(r[angle].alpha,0)
   }
  }else assert.equal(r.leak,0,key+' opaque')
 }
}finally{await browser.close()}
