export const backgrounds=['白','絹白','ローズ','藤色','墨色','縞','透過']
const positions=['左傾','正面','右傾']
export function photoName({title,id,mode,style,label,side,finger,turn,tone,both,stamp,serial}){
 const clean=s=>String(s||'').replace(/[\\/:*?"<>|\s\x00-\x1f]+/g,'_')
 const pose=['','爪だけ10本','デザイン表'][mode]||label
 const view=mode===2?'正面と斜め':positions[1+Math.sign(turn)]
 const where=mode||both?'両手':(side==='L'?'左':'右')+(style===4?finger:'手')
 const variant=clean(id).slice(-8)
 const parts=[clean(title)||'Nail-Studio',variant,where,view,mode===2?'白':tone===6?'':backgrounds[tone],String(stamp),String(serial),pose]
 if(mode!==2&&tone===6)parts.push('透過')
 return parts.filter(Boolean).join('-')+'.png'
}
export function place(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return ''
 return (y<.34?'先端':y>.66?'根元':'中央')+(x<.34?'左':x>.66?'右':'')
}
const powderNames={glitter:'ラメ',foil:'ホイル',mirror:'ミラーパウダー'}
const materials=['','マグネットジェル','ミラー','オーロラ','フラッシュ','ラメ','乱切りホログラム','偏光','水滴']
const known=new WeakMap()
export function layered(layer){
 if(!layer)return []
 if(known.has(layer))return known.get(layer)
 const o=layer.optics,rows=[]
 if(o?.ink){
  const kinds=new Set()
  let band=false
  for(let n=3;n<o.ink.length;n+=4){
   const k=o.ink[n]&127
   if(k&&materials[k])kinds.add(k)
   if(k===1&&(!o.field||o.field[n]>0))band=true
  }
  for(const k of kinds)rows.push(materials[k])
  if(band)rows.push('光の帯'+(o.band?'（幅 '+o.band.width+'）':''))
 }
 for(const p of o?.powders||[])if(powderNames[p.tool]){
  const pair=p.mix&&p.color!==p.color2?'/'+p.color2:''
  rows.push(powderNames[p.tool]+' '+p.color+pair+'・直径 '+p.diameter+' mm・設定 '+p.count+'粒')
 }
 const inks=[...new Set((layer.strokes?.items||[]).filter(p=>!p.hidden&&!p.erase).map(p=>p.color).filter(Boolean))]
 if(inks.length)rows.push('手描き '+inks.join('/'))
 known.set(layer,rows)
 return rows
}
export function cellShades(cells){
 if(!cells||!['custom','alternate'].includes(cells.mode))return ''
 const shades=new Set(),add=c=>{if(/^#[0-9a-f]{6}$/i.test(c))shades.add(c)}
 if(cells.mode==='alternate'){add(cells.a);add(cells.b)}
 for(const v of Object.values(cells.marks||{}))add(v==='a'||v==='b'?cells[v]:v)
 return [...shades].join('/')
}
export function dimensions(n,form,spec){
 if(n.tipSize)return form+'　幅 '+n.tipSize.width+' mm・全長 '+n.tipSize.length+' mm'
 const w=spec?.W?'　模型幅 '+(+spec.W.toFixed(2))+' mm':''
 return (n.cap?form+'　延長 '+n.E+' mm':'自爪')+w
}
function wrap(ctx,s,width){
 const lines=[]
 for(const p of String(s).split('\n')){
  let line='',used=0
  for(const c of p){
   const size=ctx.measureText(c).width
   if(line&&size+used>width){lines.push(line);line='';used=0}
   line+=c;used+=size
  }
  lines.push(line)
 }
 return lines
}
const font=(px,weight=400)=>weight+' '+px+'px "Hiragino Sans","Yu Gothic",sans-serif'
// The sheet never reads or copies the editing DOM, pin, or photo reference.
export function layoutSheet(canvas,{title,note,rows,photos}){
 const width=1680,margin=60,origin=248,textWidth=width-origin-margin
 const ctx=canvas.getContext('2d')
 ctx.font=font(24)
 const memo=wrap(ctx,note?('希望　'+note.replace(/\s+/g,' ')):'希望　記入なし',width-2*margin)
 const table=rows.map(r=>({...r,lines:wrap(ctx,r.info,textWidth)}))
 const line=34,total=table.reduce((n,r)=>n+r.lines.length,0)
 const start=750+memo.length*34
 const maxLines=Math.max(4,Math.floor((4080-start-90-table.length*28)/line/table.length))
 if(total*line+table.length*28+start+90>4080){
  for(const row of table)if(row.lines.length>maxLines)row.lines=[...row.lines.slice(0,maxLines-1),'ほか。詳細は作品の「使った色と飾りの一覧」で確認']
 }
 const height=start+90+table.reduce((n,r)=>n+r.lines.length*line+28,0)
 canvas.width=width;canvas.height=height
 const c=canvas.getContext('2d'),ink='#392c32',rose='#783650'
 c.fillStyle='white';c.fillRect(0,0,width,height);c.textBaseline='top'
 c.fillStyle=rose;c.font=font(23,600);c.fillText('NAIL STUDIO    /    デザイン表',margin,38)
 c.font=font(46,600);c.fillStyle=ink;c.fillText(title||'無題の作品',margin,83,width-2*margin)
 c.font=font(24);c.fillStyle=rose
 for(let i=0;i<2;i++){
  const image=photos(i===1?24:0),x=margin+i*790
  try{
   c.fillText(i?'斜め':'正面',x,151)
   c.fillStyle='#fcf8f7';c.fillRect(x,187,770,514);c.drawImage(image,x,187,770,514)
  }finally{image.width=0}
  c.fillStyle=rose
 }
 c.font=font(21);c.fillText('上段は左手、下段は右手。どちらも左から親指・人差し指・中指・薬指・小指の順。',margin,702)
 c.font=font(24);c.fillStyle=ink;memo.forEach((s,i)=>c.fillText(s,margin,736+34*i))
 let y=start
 for(const {name,lines} of table){
  c.fillStyle='#e7dde0';c.fillRect(margin,y,width-2*margin,1)
  c.fillStyle=rose;c.font=font(25,600);c.fillText(name,margin,y+12)
  c.fillStyle=ink;c.font=font(24)
  for(const s of lines){c.fillText(s,origin,y+12,textWidth);y+=line}
  y+=28
 }
 c.fillStyle=rose;c.font=font(22)
 c.fillText('色番号は画面での目安です。実際の色は照明やジェルの種類で変わります。寸法は模型上の設定です。',margin,y+24)
 return canvas
}
