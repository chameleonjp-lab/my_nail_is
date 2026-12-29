// Check the names across the palette, reference and video chapter links.
import assert from 'node:assert/strict'
import {webkit} from 'playwright'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {forms} from '../src/forms.mjs'
import {collections} from '../src/collections.js'
const dist=fileURLToPath(new URL('../dist/',import.meta.url))
const live=process.env.STUDIO_PUBLIC==='1'
const site=live?'https://chameleonjp.com/my_nail_is/':'http://localhost/'
const reference=JSON.parse(await readFile(dist+'book.json','utf8'))
const techniques=JSON.parse(await readFile(new URL('../src/procedures.json',import.meta.url),'utf8')).arts.slice(1)
const record=await readFile(dist+'plan.html','utf8')
const titles=[...record.matchAll(/<summary>(\d{2})　([^<]+)<\/summary>/g)].map(m=>[Number(m[1]),m[2]])
assert.equal(new Set(forms).size,20)
assert.equal(techniques.length,44)
assert.equal(new Set(techniques.map(row=>row[1])).size,44)
assert.deepEqual(titles,techniques.map((row,i)=>[i+1,row[1]]))
assert.deepEqual(reference[0].rows.slice(0,20).map(row=>row[1]),forms)
for(const {rows,sources} of reference){
 const ids=new Set(sources.map(row=>row[0]))
 for(const row of rows)for(const id of row.at(-1).split(/\s+/))assert.ok(ids.has(id),id)
}
console.log('PASS 44 technique names and reference IDs')
const browser=await webkit.launch()
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568}})
 page.setDefaultTimeout(26000)
 const issues=[]
 page.on('pageerror',e=>issues.push(e.message))
 if(!live)await page.route('http://localhost/**',r=>{
  const path=new URL(r.request().url()).pathname.slice(1)||'index.html'
  return /^[\w./-]+$/.test(path)&&!path.includes('..')?r.fulfill({path:dist+path}):r.abort()
 })
 const at=s=>page.locator(s),tap=s=>at(s).tap()
 await page.goto(site,{waitUntil:'domcontentloaded'})
 await tap('#goLearn');await tap('#learnNav [data-to=learnMore]');await tap('#openbook')
 await at('#items summary').first().waitFor()
 assert.deepEqual(await at('#items summary').evaluateAll(els=>els.slice(0,20).map(e=>e.firstChild.textContent)),forms)
 await at('#search').fill('斜めカット')
 const hit=at('#items details').first()
 assert.equal(await hit.locator('summary').evaluate(e=>e.firstChild.textContent),forms[8])
 await hit.locator('summary').tap()
 assert.ok((await hit.innerText()).includes('Slanted tip'))
 assert.ok((await hit.innerText()).includes('出典'))
 assert.ok(await hit.locator('a[href]').count())
 await at('#search').fill('Cカーブ')
 assert.ok(await at('#items summary').count()>=2)
 await tap('#close')
 await tap('#learnNav [data-to=learnFilms]')
 const select=at('#techniqueFilmChapter')
 await select.selectOption({label:'水転写シール'})
 const chapter=at('figure:has(#techniqueFilm) .filmExample')
 assert.equal(await chapter.textContent(),collections.find(x=>x.key==='silk').name+'を試す')
 await tap('#back');await tap('#startNew')
 await page.waitForFunction(()=>document.body.dataset.page==='make'&&document.querySelector('#load').hidden)
 assert.deepEqual(await at('#shapes button').evaluateAll(b=>b.map(e=>e.getAttribute('aria-label'))),forms)
 for(const [width,height] of [[320,568],[390,844],[402,874],[430,932],[844,390]]){
  await page.setViewportSize({width,height})
  for(const k of [1,2]){
   const grouped=await at('#shapeTabs').isVisible()
   if(grouped)await tap('#shapeTabs button:nth-child('+k+')')
   const expected=grouped?forms.slice((k-1)*10,k*10):forms
   assert.deepEqual(await at('#shapes button:visible span').allTextContents(),expected)
   const cut=await at('#shapes button:visible').evaluateAll(buttons=>buttons.filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.innerText))
   assert.deepEqual(cut,[],width+'px')
   if(!grouped)break
  }
  console.log('PASS',width,height,'shape labels')
 }
 await page.setViewportSize({width:402,height:874})
 if(await at('#shapeTabs').isVisible())await tap('#shapeTabs button:first-child')
 await tap('#shapes button:nth-child(9)')
 assert.equal(await at('#desc').textContent(),'斜めカット')
 if(await at('#shapeTabs').isVisible())await tap('#shapeTabs button:nth-child(2)')
 await tap('#shapes button:nth-child(19)')
 assert.equal(await at('#shapes button.on').textContent(),forms[18])
 assert.equal(await at('#desc').textContent(),forms[18])
 await page.waitForFunction(()=>document.querySelector('#saved')?.dataset.status==='saved')
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.querySelector('#load').hidden&&document.querySelector('#shapes button.on'))
 assert.equal(await at('#shapes button.on').textContent(),forms[18])
 assert.equal(await at('#desc').textContent(),forms[18])
 assert.deepEqual(issues,[])
 console.log('PASS 20 shapes, book, chapter, unchanged selection after reload')
}finally{await browser.close()}
