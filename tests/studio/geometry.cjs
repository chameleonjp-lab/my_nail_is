const assert=require('node:assert/strict'),fs=require('fs')
const NailLight=require('../../src/studio/recipes.mjs'),NailSolid=require('../../src/studio/solid.mjs')
const {shape}=require('../../src/forms.mjs')
const models=[...NailLight.catalog,...NailLight.singles]
let tested=0,invalid=0,empty=0,nan=0,skipped=0,maxT=0
for(const [i,o] of models.entries()){
 const a=o.recipe
 for(const patch of [{x:-100},{y:98},{height:Infinity},{scale:0},{petals:0},{facets:-1},{facets:7.5},{opacity:235},{twist:42},{gauge:0},{id:'absent'},{ink:0},{path:[[0,0],[800,800]]},{path:Array(161).fill([2,3])}]){
  assert(!NailLight.valid([{...a,...patch}]));invalid++
 }
 for(const [j,patch] of [{},{flip:true,angle:-179,scale:110,seed:5000,gauge:1.6,curl:100,petals:10,facets:16,twist:8,detail:1.5,height:100},{angle:135,scale:15,petals:3,facets:6,twist:2,detail:.5,gauge:.55,height:0,curl:0},{angle:45,scale:210,x:24,y:-30,flip:true},{angle:90,scale:94,x:-27,y:13},{angle:-90,scale:104,y:-20,seed:0,detail:1.3}].entries()){
   const p={...a,...patch},spec=require('../../dist/'+(j%2?'L':'R')+'.json')[(i+j)%5]
   assert(NailLight.valid([p]))
   const raw=shape(spec,[5,6,2,13,0,16][j],[8,12,1,13,6,8][j],true)
   let {stats,bags}=NailSolid.sculpt({atelier:[p]},raw.v,raw.uv,spec)
   if(!stats.parts){empty++;console.log('outside',i,j)}
   if(j===0)assert(stats.parts)
   for(let b of bags.values()){
     assert(b.pos.every(Number.isFinite)&&b.colors.every(Number.isFinite))
     assert(b.idx.every(v=>Number.isInteger(v)&&v>=0&&v<b.pos.length/3))
   }
   tested++;skipped+=stats.skipped;maxT=Math.max(maxT,stats.triangles)
 }
}
let small=NailLight.singles.map(x=>x.recipe)
assert(!NailLight.valid(Array(17).fill(small[0])))
assert(!NailLight.valid(Array(5).fill(models[0].recipe)))
assert(NailLight.valid(Array(16).fill(small[0])))
assert.equal(tested,186);assert.equal(invalid,434);assert(empty<=2);assert.equal(skipped,0)
console.log(JSON.stringify({tested,invalid,empty,skipped,maxT}))
