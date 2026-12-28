import {materials} from './material-layers.mjs'
// What each nail is made of, in words, to repeat a design or to show it to someone.
import {motifs} from './stickers.js'
import {trims} from './filigree.js'
import {types} from './jewels.js'
import {coats,coloured} from './topcoat.js'
import {arts} from './service.mjs'
import {dimensions,layered,place,cellShades} from './sheet-layout.mjs'
const tally=list=>[...list.reduce((m,x)=>m.set(x,(m.get(x)||0)+1),new Map())].map(([x,n])=>x+(n>1?'×'+n:'')).join('・')
function side(s,col,{labels,patterns,colors}){
 if(!s)return []
 const optical=layered(s.layer),shades=cellShades(s.weave?.cells)
 const base=col==null?'':labels[col]||colors?.[col]||''
 const formula=colors?.[col]
 const name=base+(base&&formula&&formula!==base?' '+formula:'')
 return [s.sheer===3?'色なし':name+(['','（シアー）','（クリア）'][s.sheer||0]||''),
  s.art&&(!s.band||s.band.fill==='keep'||![1,4].includes(s.art))?patterns[s.art]+(s.second?' '+s.second:''):'',
  s.gradient?s.gradient.stops.length+'色のぼかし'+(s.gradient.flow?'（マーブル）':'')+' '+s.gradient.stops.map(g=>g.color).join('/'):'',
  s.band?.stripe?'透明な両端と帯':s.band?.curve?'7点の境界':s.band?.fill==='color'?'フレンチ（深さ'+s.band.depth+'%）':s.band?.fill==='clear'?'透明な先端（色の残り'+s.band.opacity+'%）':'',
  s.band?.fill==='color'?'先端 '+s.band.color:'',
  s.weave?[s.weave.x?.color,s.weave.y?.color].filter(Boolean).join('/'):'',
  s.band?.dots?'水玉（'+s.band.columns+'個 × '+s.band.rows+'列） '+s.band.dotColor:'',
  s.weave?{grid:'格子',plaid:'チェック',tweed:'ツイード'}[s.weave.kind]:'',['','マット','パール','ラメ'][s.finish||0]&&'質感は'+['','マット','パール','ラメ'][s.finish],
  s.weave?.front?'反射の上に柄':'',
  shades?'格子の塗り分け '+shades:'',
  s.parts?.some(p=>p.lattice)?'交点に固定':'',
  s.parts?.some(p=>p.over!=null)?'土台に固定':'',
  s.layer?(arts[s.chosen]?.[1]||(!optical.length&&!s.layer.strokes?'手描き':'')):'',
  ...optical,
  s.curves?.length?'線と柄 '+tally(s.curves.filter(q=>!q.hide).map(q=>({stroke:'線',mask:'切り抜き',clear:'透明窓',area:'面',flow:'にじみ',dots:'点列',ring:'輪'})[q.kind])):'',
  s.materials?.length?'素材 '+tally(s.materials.map(m=>materials[m.kind]+' '+m.color)):'',
  s.parts?.some(p=>p.form3d)?'造形を調整 '+s.parts.filter(p=>p.form3d).length+'個':'',
  s.seals?.length?'シール（'+tally(s.seals.map(x=>trims[x.detail?.style]??((x.kind==='gel'?'全面の':'')+motifs[x.pattern])))+'）':'',
  s.parts?.length?'パーツ（'+tally(s.parts.map(x=>types[x.kind]))+'）':'',
  s.seals?.length?'シール位置 '+tally(s.seals.map(x=>[place(x.x,x.y),x.color,x.detail?.primary,x.detail?.secondary].filter(Boolean).join(' '))):'',
  s.parts?.length?'パーツ位置 '+tally(s.parts.map(x=>[types[x.kind],place(x.u,x.v),x.color].filter(Boolean).join(' '))):'',
  s.coat?'コートは'+coats[s.coat.kind]+(coloured(s.coat.kind)&&s.coat.color?' '+s.coat.color:'')+(s.coat.deep?'・ぷっくり':''):''].filter(Boolean)
}
export function describeDesign(sel,words,spec={}){
 return ['L','R'].flatMap(h=>sel[h].map((s,k)=>{
  const n=s.cap?s:s.natural
  const face=[dimensions(s,words.forms[s.j],spec[h]?.[k]),...side(n,!s.cap&&(!n||(n.sheer??0)===3)?null:s.cap?s.col:n.col,words)]
  const back=s.cap?side(s.back,s.back?.col??null,words):[]
  return {h,k,name:(h==='R'?'右':'左')+words.names[k],info:face.join('、')+(back.length?'。裏は'+back.join('、'):'')}
 }))
}
export function record(sel,words,spec){
 const rows=describeDesign(sel,words,spec)
 return ['R','L'].flatMap(h=>{
  const title=document.createElement('dt');title.textContent=h==='R'?'右手':'左手'
  return [title,...rows.filter(r=>r.h===h).map(({k,info})=>{
   const row=document.createElement('dd'),name=document.createElement('b')
   name.textContent=words.names[k]
   row.append(name,info)
   return row
  })]
 })
}
