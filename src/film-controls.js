import {collections} from './collections.js'
// The times follow the first frame of each caption in the two 20 fps films.
// Keep the recording intact and show the current controls beside it.
const placement='今は、パーツが重なると移動先が表示されます。「この位置で確定」で置き、「やめる」で元に戻せます。'
const chapters={
 guideFilm:[
  [0,'作り始める','動画と違い、重なるパーツは移動先を確認してから置きます。'],
  [4.35,'形と長さ'],[8.55,'下地の色'],[12.45,'筆の太さ'],
  [18,'対称の花'],[27.8,'戻す・やり直す'],[30.1,'爪を拡大'],
  [40.5,'パーツの見本'],[45,'置く位置',placement],[48.9,'詰めて並べる',placement],
  [53.15,'ほかの指に写す'],[57.05,'仕上げのコート'],[65.9,'飾りを外す'],
  [71.6,'爪の裏側'],[82.7,'撮影と保存'],[92.1,'作品を開く']
 ],
 techniqueFilm:[
  [0,'両手の土台','磁石やラメの場面を選ぶと、自由制作での調整方法も読めます。'],[9.95,'ぼかし筆'],
  [19.85,'ラメ筆','粒の大きさと数を別々に変えるには、「アート」の自由制作で「ラメ」を選びます。'],
  [29.2,'磁石で光を集める','自由制作なら、固めた後でも「光の形」を選んで「今の帯に反映」を押せます。'],
  [43.2,'平筆（二色）'],[60.55,'石とパール',placement],[79.35,'ぷっくりコート'],
  [84.95,'ミラーパウダー','「アート」の自由制作では、ミラーパウダーのきらめきや虹色の反射を調整できます。'],
  [99.95,'色とマット仕上げ'],[107.25,'スタンプ'],[118.3,'ヤスリ'],
  [134.75,'フレンチ','「色」の「先端・水玉・波と帯」から、塗り分けた後でも境界のカーブや傾きを変えられます。'],
  [144.85,'細筆とドット'],[171.1,'水転写シール'],[180.9,'シールの密着'],
  [184.85,'シールの保護'],
  [190.8,'ドライブラシ','織り目を後から調整するには、「色」の「格子・織り柄」で「ツイード」を選びます。'],
  [210.5,'10本を見比べる'],[215.25,'ポーズと撮影']
 ]
}
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
// Give a direct route from the relevant chapter to the editable middle
// stage. Looking at the example preserves the paused position in the film.
const examples={
 'パーツの見本':'winter','置く位置':'flower','詰めて並べる':'winter',
 'ぼかし筆':'flower','ラメ筆':'navy','磁石で光を集める':'plaid',
 '石とパール':'winter','フレンチ':'glass','細筆とドット':'dot',
 '水転写シール':'silk','シールの密着':'silk','ドライブラシ':'tweed'
}
export function filmControls(v,openExample){
 const cues=chapters[v.id],figure=v.closest('figure'),caption=figure?.querySelector('figcaption')
 if(!cues||!caption||figure.classList.contains('filmStudy'))return
 figure.classList.add('filmStudy')
 const name=caption.querySelector('b').textContent
 function make(tag,parent,text='',label=''){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  if(label){
   el.setAttribute('aria-label',name+'の'+label)
   el.setAttribute('aria-controls',v.id)
  }
  if(tag==='button')el.type='button'
  parent.append(el)
  return el
 }
 const panel=make('div',caption)
 panel.className='filmControls'
 const line=make('label',panel,'場面を選ぶ')
 const clock=make('span',line)
 const select=make('select',panel,'','場面を選ぶ')
 select.id=v.id+'Chapter'
 line.htmlFor=select.id
 for(const [i,[,title]] of cues.entries())select.add(new Option(title,i))
 const nav=make('div',panel)
 const prev=make('button',nav,'前','前の場面へ')
 const replay=make('button',nav,'頭出し','今の場面の初めへ')
 const next=make('button',nav,'次','次の場面へ')
 const modes=make('div',panel)
 const speed=make('select',modes,'','再生速度')
 for(const n of [.5,.75,1,1.25,1.5,2])speed.add(new Option(n+'倍',n))
 const loop=make('button',modes,'くり返す','この場面をくり返す')
 loop.setAttribute('aria-pressed','false')
 const hint=make('p',panel)
 const problem=make('section',panel)
 problem.className='filmProblem';problem.hidden=true
 make('p',problem,'動画を読み込めませんでした。場面を選ぶと説明や対応する見本を確認できます。').setAttribute('role','alert')
 const retry=make('button',problem,'もう一度再生する')
 const help=make('button',problem,'文章で使い方を見る')
 help.onclick=()=>document.querySelector('[data-to=learnHelp]').click()
 const showProblem=()=>{
  clearTimeout(timer)
  problem.hidden=false
  v.nextElementSibling.hidden=true
 }
 v.addEventListener('error',showProblem)
 v.addEventListener('playing',()=>{problem.hidden=true})
 retry.onclick=()=>{
  problem.hidden=true
  pending=true
  v.src=v.dataset.src
  v.play().catch(e=>{if(e.name!=='AbortError'&&document.body.dataset.page==='learn')showProblem()})
 }
 const example=make('button',panel)
 example.className='filmExample'
 example.onclick=()=>{
  const choice=examples[cues[index][1]]
  if(!choice)return
  v.pause()
  openExample(choice)
 }
 let index=-1,repeating=false,pending=false,timer
 function show(i){
  if(i===index)return
  index=select.selectedIndex=i
  prev.disabled=!i;next.disabled=i===cues.length-1
  const [start,title,note]=cues[i],choice=examples[title]
  example.hidden=!choice||!openExample
  example.textContent=choice?collections.find(set=>set.key===choice).name+'を試す':''
  clock.textContent=stamp(start)
  hint.textContent=note||'場面を選んでから再生できます。'
  hint.classList.toggle('filmChange',!!note)
 }
 function jump(i){
  show(i)
  clearTimeout(timer)
  // Some mobile browsers defer metadata until the first play gesture.
  pending=!!v.error||!v.readyState
  if(!pending)v.currentTime=cues[i][0]
 }
 const follow=()=>show(Math.max(0,cues.findLastIndex(([time])=>time<=v.currentTime+.001)))
 function tick(){
  clearTimeout(timer)
  if(pending||v.seeking)return
  if(!repeating||v.paused){follow();return}
  const end=cues[index+1]?.[0]??v.duration
  if(!Number.isFinite(end)||v.playbackRate<=0)return
  // timeupdate alone can overshoot a caption by several frames. Keep one
  // boundary alarm and recheck the media time if playback stalls.
  const remaining=end-v.currentTime
  if(remaining<.01){jump(index);return}
  timer=setTimeout(tick,Math.max(25,remaining*1000/v.playbackRate))
 }
 select.onchange=()=>jump(select.selectedIndex)
 prev.onclick=()=>jump(index-1)
 replay.onclick=()=>jump(index)
 next.onclick=()=>jump(index+1)
 loop.onclick=()=>{
  repeating=!repeating
  loop.setAttribute('aria-pressed',String(repeating))
  if(repeating&&v.ended)jump(index)
  else tick()
 }
 function rate(){
  // The native full-screen player may also change the rate.
  const n=v.playbackRate
  if(![...speed.options].some(o=>+o.value===n))speed.add(new Option(n+'倍',n))
  speed.value=String(n)
  tick()
 }
 speed.onchange=()=>{
  try{v.playbackRate=+speed.value;v.defaultPlaybackRate=v.playbackRate}
  catch{rate()}
 }
 v.addEventListener('loadedmetadata',()=>pending?jump(index):tick())
 v.addEventListener('ratechange',rate)
 v.addEventListener('seeking',()=>clearTimeout(timer))
 v.addEventListener('seeked',()=>{follow();tick()})
 v.addEventListener('timeupdate',tick)
 v.addEventListener('playing',tick)
 v.addEventListener('pause',()=>clearTimeout(timer))
 v.addEventListener('ended',()=>{
  if(v.error||!repeating||document.hidden||document.body.dataset.page!=='learn')return
  jump(index)
  v.play().catch(()=>{v.controls=true})
 })
 show(0);rate()
}
