process.env.QA_DIR ||= require("os").tmpdir()
const {webkit,chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const base='http://127.0.0.1:4173/', target=path.resolve(__dirname,'../../dist')
const opts={viewport:{width:402,height:666},hasTouch:true,isMobile:true,deviceScaleFactor:3,locale:'ja-JP'}
async function suite(test,extra={}){
 const browser=await (process.env.CHROME?chromium:webkit).launch({headless:true,...(process.env.CHROME?{args:["--enable-unsafe-swiftshader","--no-sandbox"],executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"}:{}),env:{...process.env,LP_NUM_THREADS:"2",MALLOC_ARENA_MAX:"2",WEBKIT_DISABLE_DMABUF_RENDERER:"1"}})
 let p
 try{
 const ctx=await browser.newContext({...opts,...extra})
 const errors=[],seen=new Set()
 // Serve the captured release exclusively from fixtures in memory, without a network listener.
 await ctx.route('**/*',async route=>{
 const url=new URL(route.request().url())
 if(url.protocol==="blob:"||url.protocol==="data:")return route.continue()
 if(url.origin!==new URL(base).origin)return route.abort()
 const key=url.pathname.slice(1)||'index.html'
 if(!/^[\w.-]+(\/[\w.-]+)?$/.test(key))return route.abort()
 const file=path.join(target,key)
 if(!fs.existsSync(file)){errors.push('missing '+key);return route.abort()}
 seen.add(key)
 // A seekable local movie needs byte ranges, just as on an HTTP server.
 if(key.endsWith('.mp4')){
  const headers={'Accept-Ranges':'bytes'},contentType='video/mp4'
  const range=/^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range||'')
  if(!range)return route.fulfill({path:file,contentType,headers})
  const data=fs.readFileSync(file),start=Number(range[1])
  const end=Math.min(data.length-1,range[2]?Number(range[2]):data.length-1)
  if(start>end)return route.fulfill({status:416,headers:{'Content-Range':'bytes */'+data.length}})
  headers['Content-Range']='bytes '+start+'-'+end+'/'+data.length
  return route.fulfill({status:206,body:data.subarray(start,end+1),contentType,headers})
 }
 await route.fulfill({path:file})
 })
 p=await ctx.newPage()
 if(process.env.SOFTWARE)await p.addInitScript(()=>{let native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==="webgl2"?null:native.call(this,type,...args)}})
 p.setDefaultTimeout(120000)
 p.on('pageerror',e=>{errors.push(String(e));console.log('PAGE ERROR',String(e),e.stack?.slice(0,480))})
 p.on('console',m=>{if(m.type()==='error'){console.log('console',m.text().slice(0,200));errors.push(m.text().slice(0,100))}})
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const btn=(name)=>p.getByRole('button',{name,exact:true})
 const tap=async name=>{await btn(name).tap()}
 const ready=async()=>p.waitForSelector('[data-ns=A] .ns-root[aria-busy=false] .ns-tip[data-finger=R0]')
 const snap=async name=>{console.log(name,Date.now());await wait(170);await p.screenshot({path:process.env.QA_DIR+'/'+name+'.png',scale:'css',timeout:50000})}
 const mode=async m=>p.waitForSelector('body[data-ns='+m+'] .ns-root[aria-busy=false]')
 const text=async()=>console.log((await p.locator('body').innerText()).slice(0,390))
 const enter=async()=>{await tap('新しく作る');console.log("pressed",Date.now());await ready();console.log("board ready",Date.now())}
 p.on("crash",()=>console.log("crash",Date.now()))
 await p.goto(base);console.log("loaded",Date.now())
 await test({p,ctx,btn,tap,enter,mode,ready,text,snap,errors,seen,wait,assert,base})
 console.log('files',seen.size,'errors',errors)
 assert.equal(errors.length,0)
 }catch(e){console.log('FAIL',String(e).slice(0,900),e.stack?.split('\n').slice(-4));try{await p.screenshot({path:process.env.QA_DIR+'/err'+process.argv[1].split('/').pop()+'.png',scale:'css',timeout:30000});console.log((await p.locator('body').innerText({timeout:1000})).slice(0,320))}catch{}process.exitCode=1}
 finally{await browser.close()}
}
module.exports={suite}

