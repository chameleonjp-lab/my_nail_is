const fs=require('fs'),path=require('path')
const out=process.env.QA_DIR||fs.mkdtempSync(path.join(require('os').tmpdir(),'nail-'))
require('./local.cjs').suite(async({p,base,enter,ready,assert})=>{
 // Only the local fixture exposes the inspection harness.
 const probe=()=>{
  window.testNail=i=>{
   const f=i%5,spec=host.getHand().spec[f],c=document.createElement('canvas')
   const a=freshDesign(i,f);a.col=host.colors.indexOf(a.hex);if(a.col===-1)a.col=host.colors.push(a.hex)-1
   const t=performance.now(),view=solidView(spec,a,c,360,508)
   const {pieces,...stats}=view.stats
   let open=0,zero=0,bad=0,minVol=Infinity
   const parts=view.mesh.children.filter(m=>m.userData.solidKey)
   for(const [name,k,start,n,vol] of pieces){
     const mesh=parts.find(b=>b.userData.solidKey===k),pos=mesh.geometry.attributes.position.array,ix=mesh.geometry.index.array
     minVol=Math.min(minVol,vol)
     if(mesh.material.map||!Number.isFinite(vol)||vol<=0)bad++
     const edges=new Map
     for(let j=start;j<start+n;j+=3){
       let i=ix[j],a=ix[j+1],b=ix[j+2]
       const x=3*i,y=3*a,z=3*b
       let u=pos[y]-pos[x],v=pos[y+1]-pos[x+1],w=pos[y+2]-pos[x+2],s=pos[z]-pos[x],q=pos[z+1]-pos[x+1],r=pos[z+2]-pos[x+2]
       if(!(Math.hypot(v*r-w*q,w*s-u*r,u*q-v*s)>0))zero++
       for(let [l,m] of [[i,a],[a,b],[b,i]]){
         const key=Math.min(l,m)*1000000+Math.max(l,m)
         edges.set(key,(edges.get(key)||0)+(l<m?100:1))
       }
     }
     for(let v of edges.values())if(v!==101)open++
   }
   const result={i,name:a.label,...stats,open,zero,bad,minVol,imgs:[]}
   const dims=[[0,0,1,0],[45,0,1,0],[90,0,1,0],[0,0,1.8,0],[45,0,1.8,0],[90,0,1.8,0],[45,0,1,1],[-45,0,1,0],[-90,0,1,0],[0,0,1,0]]
   for(const args of dims){
     if(!view.draw(...args))throw Error('3D unavailable')
     result.imgs.push(c.toDataURL().split(',')[1])
   }
   result.stable=result.imgs.pop()===result.imgs[0];view.dispose()
   result.ms=Math.round(performance.now()-t)
   return result
  }
 }
 const {outputFiles}=await require('esbuild').build({
   entryPoints:[path.resolve(__dirname,'../../src/start.js')],bundle:true,minify:true,write:false,
   plugins:[{name:'views',setup(build){
    build.onLoad({filter:/studio[\\/]screens\.js$/},({path})=>({
      contents:fs.readFileSync(path,'utf8').replace('function solidView(', '('+probe.toString()+')();function solidView(')
    }))
   }}]
 })
 const script=outputFiles[0].text
 await p.route('**/studio.js*',r=>r.fulfill({body:script,contentType:'application/javascript'}))
 await p.goto(base)
 await enter()
 let rows=[]
 for(const i of (process.env.ONLY||Array.from({length:25},(_,i)=>i).join(',')).split(',').map(Number)){
  const {imgs,...r}=await p.evaluate(i=>window.testNail(i),i)
  imgs.forEach((s,j)=>fs.writeFileSync(out+'/'+i+'-'+j+'.png',Buffer.from(s,'base64')))
  rows.push(r);fs.writeFileSync(out+'/stats.json',JSON.stringify(rows,null,2))
  console.log(i,r.parts,r.triangles,r.open,r.zero,r.bad,r.stable,r.ms)
  assert(r.parts>0&&r.triangles>0&&r.bad===0&&r.open===0&&r.zero===0&&r.stable)
 }
},{viewport:{width:402,height:874},deviceScaleFactor:2})
