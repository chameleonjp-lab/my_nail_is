require('./local.cjs').suite(async({p,mode,enter,wait,snap,assert})=>{
 const issues=[]
 await enter()
 for(const m of 'ABC'){
  await p.evaluate(i=>document.querySelectorAll('.ns-nav button')[i].click(),'ABC'.indexOf(m));await mode(m)
  for(const [width,height] of [[320,568],[402,666],[568,320]]){
   await p.setViewportSize({width,height})
   for(const size of [20,32]){
    await p.evaluate(size=>document.documentElement.style.fontSize=size+'px',size)
    await wait(125)
    const stats=await p.evaluate(()=>{
     const wide=[],tiny=[],overlap=[]
     for(const b of document.querySelectorAll('.ns-root button:not(.ns-title)')){
      if(!b.clientWidth)continue
      let id=b.getAttribute('aria-label'),r=b.getBoundingClientRect()
      if(b.scrollWidth-b.clientWidth>3||b.scrollHeight-b.clientHeight>4)wide.push(id)
      if(r.width<43.8||r.height<43.8)tiny.push(id)
      if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))overlap.push(id)
     }
     return {wide,tiny,overlap}
    })
    console.log(m,width,size,JSON.stringify(stats))
    if(Object.values(stats).some(a=>a.length))issues.push([m,width,size,stats])
    if(size===32)await snap(m+'large'+width)
   }
   await p.evaluate(()=>document.documentElement.style.fontSize='')
  }
 }
 assert.deepEqual(issues,[])
},{deviceScaleFactor:1})
