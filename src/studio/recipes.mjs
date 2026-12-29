const catalog=[["magnetic", "月明かり", "858db7 ebf2ff dce8ff", 0, 82],
 ["ribbon", "銀のリボン", "d9bdbc d3e4ff e7dede", 36, 88],
 ["opal", "雲とオパール", "dcb8c3 7899d2 eadddd", 26, 80],
 ["blossom", "真珠の花", "d9b4b4 fff4fa fff0d8", 81, 80],
 ["mist", "薄明", "efd0cd 97afe9 d6c9df", 0, 83],
 ["roseline", "ローズと金の縁", "8b424f ffe9dc ffc876", 6, 72],
 ["lagoon", "波打ち際", "9ebfba 70d7d9 d8af65", 39, 97],
 ["camellia", "八重咲き", "debeb9 fff1e1 e7b963", 96, 54],
 ["feather", "螺鈿の羽", "0c090d 4de5e1 f2c455", 45, 81],
 ["porcelain", "染付の花", "fff9eb 14356d 567cb5", 5, 35],
 ["amber", "琥珀と金継ぎ", "efcdb9 bd650e ffd67a", 36, 78],
 ["wing", "蝶の羽", "110f19 317cff eb9bed", 14, 54],
 ["lace", "レースと真珠", "dcafad fff9ef faefe7", 40, 49],
 ["malachite", "孔雀石", "003c31 71e2c4 ffc34a", 23, 78],
 ["mercury", "水滴と銀", "deadbf ece6de f8dfef", 62, 68],
 ["koi", "水面の錦鯉", "75b8b8 c32c13 9aaf3b", 36, 78],
 ["scallop", "真珠貝", "e6c9bd fff5ee d5a061", 69, 62],
 ["baroque", "ルビーと唐草", "48000e ff2044 ffce79", 53, 74],
 ["knit", "ケーブル編み", "8094b2 b4c9e2 ddeafa", 89, 2],
 ["pressed", "押し花", "ead3be 7952a1 576421", 24, 59],
 ["aurora", "夜空と月", "101631 16fa81 b675ff", 0, 61],
 ["tweed", "ツイード", "d0979c 25181e ffecd9", 19, 31],
 ["prism", "氷のかけら", "ded7d2 bfdbf8 e9c9f4", 17, 88],
 ["crane", "朱と鶴", "9b1619 fff4db ebbc4c", 22, 62],
 ["deco", "扇とエメラルド", "998378 00786b f6dec1", 60, 69]]
.map(([id,name,h,r,g],i)=>{
 const [base,ink,accent]=h.split(' ').map(z=>'#'+z)
 return {name,base,num:i<5?'A'+(i+1):String(i-4).padStart(2,'0'),recipe:{id,ink,accent,x:0,y:0,angle:0,scale:100,opacity:100,seed:3,detail:1,petals:5,height:r,shine:g,flip:false}}
})
const defaults={gauge:1,twist:4,curl:50,facets:10,lift:0}
const singles=[['singlePetal','花びら','#ffedea'],['singlePearl','パール','#fff4e1'],['singleStone','宝石','#239598'],['freeGold','金の線','#e4ab55'],['freeSilver','銀の線','#dadce7'],['freeThread','糸','#86a0c8']].map(([id,name,ink])=>({name,base:'#e8bcba',recipe:{...catalog[3].recipe,id,ink}}))
for(const a of [...catalog,...singles]){
 const p=a.recipe;Object.assign(p,defaults);p.height=50
}
const lookup=new Map([...catalog,...singles].map(t=>[t.recipe.id,t]))
const bounds={x:[-80,80],y:[-80,80],angle:[-180,180],scale:[15,210],opacity:[0,100],seed:[0,5000],detail:[.5,1.5],petals:[3,10],height:[0,100],shine:[0,100],gauge:[.55,1.6],twist:[2,8],facets:[6,16],curl:[0,100],lift:[0,260]}
const safePetals=a=>a==null||Array.isArray(a)&&a.length<=26&&a.every(t=>t&&typeof t.key==='string'&&/^(petal|camellia-outer|camellia-inner|bud)-([0-9]|10|11)$/.test(t.key)&&/^#[a-f0-9]{6}$/i.test(t.color)&&[t.angle,t.lift,t.length].every(Number.isFinite)&&Math.abs(t.angle)<=30&&Math.abs(t.lift)<=90&&t.length>=50&&t.length<=142)
const valid=a=>Array.isArray(a)&&a.length>0&&a.length<=16&&a.filter(t=>!singles.some(a=>a.recipe.id===t?.id)).length<=4&&a.every(o=>{const p={...defaults,...o};return o&&safePetals(p.leaves)&&lookup.has(p.id)&&[p.ink,p.accent].every(s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s))&&typeof p.flip==='boolean'&&Object.entries(bounds).every(([k,[l,h]])=>Number.isFinite(p[k])&&p[k]>=l&&p[k]<=h)&&Number.isInteger(p.petals)&&Number.isInteger(p.seed)&&Number.isInteger(p.twist)&&Number.isInteger(p.facets)&&(!p.path||(Array.isArray(p.path)&&p.path.length>=2&&p.path.length<=160&&p.path.every(t=>Array.isArray(t)&&t.length===2&&t.every((x,j)=>Number.isFinite(x)&&x>=0&&x<=(j?880:500)))))})

export {valid,defaults,singles,lookup,catalog,bounds}
