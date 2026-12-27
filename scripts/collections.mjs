// Regenerate the four views of each editable set from the actual 3D materials.
// Run node scripts/collections.mjs with Playwright and a WebGL 2 Chromium build.
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {collections} from '../src/collections.js'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('../',import.meta.url)),out=root+'dist/sets/'
// The gallery needs one frame at a time. Keep the other three out of
// the phone's decoded image cache until the user inspects that design.
async function thumbnail(key){
 const {createCanvas,loadImage}=await import('@napi-rs/canvas')
 const sheet=await loadImage(out+key+'.webp'),thumb=createCanvas(650,260)
 const c=thumb.getContext('2d')
 c.imageSmoothingQuality='high'
 c.drawImage(sheet,0,800,1000,400,0,0,650,260)
 await writeFile(out+key+'-small.webp',await thumb.encode('webp',92))
}
if(process.argv.includes('--thumbs')){
 for(const name of await readdir(out))if(/^[a-z]+\.webp$/.test(name))await thumbnail(name.slice(0,-5))
 process.exit(0)
}
const extra=`
import {collections as sets,collectionDesign as recipeSet} from './collections.js'
import dims from '../dist/R.json'
window.plate=async k=>{
 if(!renderer.isWebGLRenderer)throw Error('WebGL 2 is required to photograph the sets')
 const W=1000,H=400,sheet=document.createElement('canvas'),c=sheet.getContext('2d')
 sheet.width=W;sheet.height=4*H
 const shot=new T.Scene()
 shot.environment=scene.environment;shot.environmentIntensity=scene.environmentIntensity
 for(const n of scene.children)if(n.isLight)shot.add(n.clone())
 const width=sets[k].loose?.061:.067
 const cam=new T.OrthographicCamera(-width/2,width/2,width*.2,-width*.2,.01,6)
 cam.position.z=2
 renderer.setPixelRatio(1);renderer.setSize(W,H,false)
 for(let j=0;j<4;j++){
  const design=adopt(recipeSet(k,Math.min(j,2))).R
  const sizes=design.map((s,i)=>tipSpec(dims[i],s))
  const total=sizes.reduce((v,p)=>v+p.W,0),gap=(width*1000-total)/6
  let x=-width*500+gap
  const meshes=design.map((s,i)=>{
   const p=sizes[i],n=cap(dims[i],s)
   if(s.parts){
    const error=collision(n.geometry,s.parts)
    if(error)throw Error([sets[k].key,j,i,error].join(' '))
   }
   n.rotation.y=j===3?Math.PI/6:0
   n.position.set((x+p.W/2)/1000,-(p.L+s.E)/2000,0)
   x+=p.W+gap;shot.add(n);return n
  })
  renderer.render(shot,cam)
  c.save();c.translate(0,j*H)
  const g=c.createLinearGradient(0,0,W,H)
  g.addColorStop(0,'#f1e9e3');g.addColorStop(.5,'#fcfaf6');g.addColorStop(1,'#e9e0dd')
  c.fillStyle=g;c.fillRect(0,0,W,H)
  c.shadowBlur=13;c.shadowOffsetY=9;c.shadowOffsetX=3;c.shadowColor='#4c2c2440'
  c.drawImage(renderer.domElement,0,0);c.restore()
  meshes.forEach(dispose)
  await new Promise(done=>setTimeout(done,25))
 }
 return sheet.toDataURL('image/webp',.95)
}
`
console.log('Bundling')
const code=(await build({stdin:{resolveDir:root+'src',contents:await readFile(root+'src/start.js','utf8')+extra},bundle:true,write:false})).outputFiles[0].text
await mkdir(out,{recursive:true})
const keys=collections.map(set=>set.key)
for(const key of process.argv.slice(2))if(!keys.includes(key))throw Error('Unknown collection '+key)
// Keep off-screen GPU buffers local to one set on memory-constrained builders.
for(const [k,key] of keys.entries()){
 if(process.argv.length>2&&!process.argv.includes(key))continue
 console.log('Drawing',key)
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:400,height:680}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Shader'))errors.push(m.text())})
  await p.route('http://localhost/**',async route=>{
   const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
   if(!/^[\w.\/-]+$/.test(path)||path.includes('..'))return route.abort()
   if(path==='studio.js')return route.fulfill({body:code,contentType:'application/javascript'})
   try{await route.fulfill({path:root+'dist/'+path})}catch{await route.abort()}
  })
  await p.goto('http://localhost/')
  if(errors.length)throw Error(errors.join('\n'))
  const data=await p.evaluate(i=>window.plate(i),k)
  if(errors.length)throw Error(errors.join('\n'))
  if(!data.startsWith('data:image/webp;'))throw Error('WebP encoder unavailable')
  const bytes=Buffer.from(data.split(',')[1],'base64')
  await writeFile(out+key+'.webp',bytes);await thumbnail(key);console.log(key,bytes.length)
 }finally{await b.close()}
}
