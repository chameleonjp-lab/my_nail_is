require('./local.cjs').suite(async({p,enter,mode,snap,wait,assert})=>{
 const dims=[[402,874],[390,844],[430,932],[320,568],[874,402],[568,320],[402,666]]
 await enter()
 let fails=[]
 for (const m of ['A','B','C']){
   await p.evaluate(i=>document.querySelectorAll('.ns-nav button')[i].click(),'ABC'.indexOf(m))
   await mode(m)
   for(const [width,height] of dims){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
    const data=await p.evaluate(()=>{
      const bad=[],tiny=[],wide=[]
      for(const b of document.querySelectorAll('.ns-root :is(button,input)')){
        if(b.hidden||!b.clientWidth||b.disabled)continue
        const r=b.getBoundingClientRect(),name=b.getAttribute('aria-label')
        if(r.width<43.8||r.height<43.8)tiny.push([name,Math.round(r.width),Math.round(r.height)])
        if(b.scrollWidth-b.clientWidth>2&&!b.matches('.ns-title'))wide.push([name,b.scrollWidth-b.clientWidth])
        if(!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))bad.push([name,r.x.toFixed(),r.y.toFixed()])
      }
      const w=document.querySelector('.ns-root')
      const photo=document.querySelector('.ns-photo')
      return {bad,wide,tiny,excess:w.scrollWidth-w.clientWidth,photo:photo?[photo.clientWidth,photo.clientHeight]:null,center:document.elementFromPoint(innerWidth*.36,innerHeight*.48)?.tagName}
    })
    console.log(m,width,height,JSON.stringify(data))
    if(data.bad.length||data.wide.length||data.excess>1||data.tiny.length)fails.push([m,width,data])
    if((width===402&&height===666)||width===320||width===568)await snap(m+width)
   }
 }
 assert.equal(fails.length,0)
},{deviceScaleFactor:1})
