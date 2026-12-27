// What each nail is made of, in words, to repeat a design or to show it to someone.
import {motifs} from './stickers.js'
import {trims} from './filigree.js'
import {types} from './jewels.js'
import {coats} from './topcoat.js'
import {arts} from './service.mjs'
const tally=list=>[...list.reduce((m,x)=>m.set(x,(m.get(x)||0)+1),new Map())].map(([x,n])=>x+(n>1?'×'+n:'')).join('・')
function side(s,col,{labels,patterns}){
 if(!s)return []
 return [col==null?'':labels[col]+['','（シアー）','（クリア）'][s.sheer||0],
  s.art&&(!s.band||s.band.fill==='keep'||![1,4].includes(s.art))?patterns[s.art]:'',
  s.gradient?s.gradient.stops.length+'色のぼかし'+(s.gradient.flow?'（マーブル）':''):'',
  s.band?.stripe?'透明な両端と帯':s.band?.curve?'7点の境界':s.band?.fill==='color'?'フレンチ（深さ'+s.band.depth+'%）':s.band?.fill==='clear'?'透明な先端（色の残り'+s.band.opacity+'%）':'',
  s.band?.dots?'水玉（'+s.band.columns+'個 × '+s.band.rows+'列）':'',
  s.weave?{grid:'格子',plaid:'チェック',tweed:'ツイード'}[s.weave.kind]:'',['','マット','パール','ラメ'][s.finish||0]&&'質感は'+['','マット','パール','ラメ'][s.finish],
  s.weave?.front?'反射の上に柄':'',
  s.weave?.cells?'格子の塗り分け':'',
  s.parts?.some(p=>p.lattice)?'交点に固定':'',
  s.parts?.some(p=>p.over!=null)?'土台に固定':'',
  s.layer?s.chosen?arts[s.chosen][1]:'手描き':'',
  s.seals?.length?'シール（'+tally(s.seals.map(x=>trims[x.detail?.style]??((x.kind==='gel'?'全面の':'')+motifs[x.pattern])))+'）':'',
  s.parts?.length?'パーツ（'+tally(s.parts.map(x=>types[x.kind]))+'）':'',
  s.coat?'コートは'+coats[s.coat.kind]+(s.coat.deep?'・ぷっくり':''):''].filter(Boolean)
}
export function record(sel,words){
 return ['R','L'].flatMap(h=>{
  const title=document.createElement('dt');title.textContent=h==='R'?'右手':'左手'
  return [title,...sel[h].map((s,k)=>{
   const row=document.createElement('dd'),name=document.createElement('b'),n=s.cap?s:s.natural
   name.textContent=words.names[k]
   const face=[s.cap?words.forms[s.j]+' '+s.E+' mm':'自爪',...side(n,!s.cap&&(!n||(n.sheer??0)===3)?null:s.cap?s.col:n.col,words)]
   const back=s.cap?side(s.back,s.back?.col??null,words):[]
   row.append(name,face.join('、')+(back.length?'。裏は'+back.join('、'):''))
   return row
  })]
 })
}
