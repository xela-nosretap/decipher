const puzzles = [
  ['Idiom','Break the ice','English idiom'],
  ['Movie Quote','I’ll be back.','The Terminator (1984)'],
  ['Movie Quote','May the Force be with you.','Star Wars (1977)'],
  ['Proverb','Actions speak louder than words.','English proverb'],
  ['Proverb','A bird in the hand is worth two in the bush.','English proverb'],
  ['Literature','All the world’s a stage, and all the men and women merely players.','William Shakespeare, As You Like It']
]
const $ = s => document.querySelector(s)
const modal = $('dialog')
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const system = matchMedia('(prefers-color-scheme: dark)')
const levels = ['Easy','Medium','Hard']
const key = 'decipher.v1'
function shuffle(items){
  const a = [...items]
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
let state
try { state=JSON.parse(localStorage.getItem(key)) } catch {}
state ||= {order:shuffle(puzzles.keys()),index:0,done:[],games:[],theme:'System'}
function save(){
  try {localStorage.setItem(key,JSON.stringify(state))} catch {}
}
function theme(){
  document.documentElement.classList.toggle('dark',state.theme==='Dark'||(state.theme==='System'&&system.matches))
  save()
}
system.onchange=theme
let game,phrase,positions,difficulty,puzzle
function start(index,retry=false){
  modal.close()
  state.index=index
  puzzle=puzzles[state.order[index]]
  phrase=puzzle[1].toUpperCase()
  positions=[...phrase].map((c,i)=>letters.includes(c)?i:-1).filter(i=>i>=0)
  difficulty=positions.length<18?0:positions.length<35?1:2
  const old=state.games[index]
  if(!old||retry){
    const unique=[...new Set(positions.map(i=>phrase[i]))]
    let numbers,given
    do {numbers=shuffle(letters).map(c=>letters.indexOf(c)+1)}
    while(old&&unique.some(c=>old.map[c]===numbers[letters.indexOf(c)]))
    const map=Object.fromEntries([...letters].map((c,i)=>[c,numbers[i]]))
    do {given=shuffle(unique).slice(0,Math.round(unique.length*[.45,.25,.12][difficulty]))}
    while(old&&given.every(c=>old.given.includes(c)))
    const filled=positions.filter(i=>given.includes(phrase[i]))
    const empty=positions.filter(i=>!filled.includes(i))
    const locks=shuffle(empty.slice(1)).slice(0,[0,2,4][difficulty])
    state.games[index]={map,given,filled,locks,initial:filled.length,wrong:{},lives:3,selected:empty[0]}
  }
  game=state.games[index]
  $('article').scrollTop=0
  render(!!old&&!retry)
  outcome()
}
const solved=i=>game.filled.includes(i)
function locked(i){
  const n=game.locks.indexOf(i)
  return n>=0&&game.filled.length-game.initial<(n+1)*2
}
const available=i=>!solved(i)&&!locked(i)
function move(step){
  if(!game.lives||positions.every(solved))return
  let i=game.selected
  for(let n=0;n<phrase.length;n++){
    i=(i+step+phrase.length)%phrase.length
    if(letters.includes(phrase[i])&&available(i)){game.selected=i;break}
  }
  render(true)
}
function guess(c){
  const i=game.selected,answer=phrase[i],num=game.map[answer]
  if(!game.lives||!available(i)||game.wrong[num]?.includes(c))return
  if(c===answer){
    game.filled.push(i)
    if(game.filled.length===positions.length&&!state.done.includes(state.index))state.done.push(state.index)
    move(1)
  }else{
    game.lives--
    ;(game.wrong[num] ||= []).push(c)
    render()
    $('.active').animate([-5,5,-4,4,0].map(x=>({transform:'translateX('+x+'px)'})),220)
  }
  outcome()
}
const lock='<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>'
function render(scroll=false){
  save()
  const {selected,lives,map,filled,wrong}=game
  const number=map[phrase[selected]]
  $('#meta').innerHTML='<span>Puzzle 0'+(state.index+1)+' <small>/ 06</small></span><span>'+levels[difficulty]+'</span><span class="hearts" aria-label="'+lives+' lives">'+'♥'.repeat(lives)+'♡'.repeat(3-lives)+'</span>'
  $('#category').textContent=puzzle[0]
  const board=$('#board')
  board.replaceChildren()
  let word
  for(let i=0;i<phrase.length;i++){
    const c=phrase[i]
    if(!i||phrase[i-1]===' '){
      word=document.createElement('div')
      word.className='word'
      board.append(word)
    }
    if(c===' ')continue
    if(!map[c]){word.insertAdjacentHTML('beforeend','<span class="punct">'+c+'</span>');continue}
    const b=document.createElement('button')
    b.className='cell'+(i===selected&&!solved(i)?' active':map[c]===number&&!solved(selected)?' match':'')
    b.innerHTML='<span>'+(solved(i)?c:locked(i)?lock:'')+'</span><small>'+map[c]+'</small>'
    b.disabled=!available(i)||!lives
    b.setAttribute('aria-label',map[c]+(solved(i)?' '+c:locked(i)?' locked':' blank'))
    b.onclick=()=>{game.selected=i;render()}
    word.append(b)
  }
  $('#progress').textContent=filled.length+' of '+positions.length+' letters'
  const keys=$('#keys')
  if(!lives||positions.every(solved)){
    keys.innerHTML='<button class="result" onclick="outcome()">'+(lives?'Puzzle solved · View result':'Out of lives · Retry')+'</button>'
    return
  }
  keys.replaceChildren()
  for(const row of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']){
    const line=document.createElement('div')
    line.className='row'
    for(const c of row){
      const b=document.createElement('button')
      const known=filled.some(i=>phrase[i]===c)
      const left=positions.filter(i=>phrase[i]===c&&!solved(i)).length
      const bad=wrong[number]?.includes(c)
      b.className=bad?'wrong':known?'known':''
      b.disabled=!!bad||(known&&!left)||!lives||solved(selected)
      b.innerHTML=c+(known&&left?'<sup>'+left+'</sup>':'')
      b.onclick=()=>guess(c)
      line.append(b)
    }
    keys.append(line)
  }
  if(scroll) $('.active')?.scrollIntoView({block:'nearest'})
}
function show(title,content){
  modal.innerHTML='<h2>'+title+'</h2>'+content+'<button onclick="modal.close()">Close</button>'
  if(!modal.open)modal.showModal()
}
function list(){
  show('Puzzles',state.order.map((id,i)=>'<button '+(i>state.done.length?'disabled':'')+' onclick="start('+i+')" >0'+(i+1)+' &nbsp; '+puzzles[id][0]+(state.done.includes(i)?' ✓':i>state.done.length?' · Locked':' · Play')+'</button>').join(''))
}
const BUILD = '2027.01.01.1'
function settings(){
  modal.classList.add('settings')
  modal.addEventListener('close',()=>modal.classList.remove('settings'),{once:true})
  show('Settings','<label>Appearance <select onchange="state.theme=this.value;theme()">'+['System','Light','Dark'].map(t=>'<option '+(state.theme===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label><button onclick="help()">How to play</button><button onclick="restart()">Restart puzzle</button><p class="build">Decipher · Build '+BUILD+'</p>')
}
function restart(){
  show('Restart puzzle?','<p>This replaces your current attempt with new numbers and starting letters.</p><button class="primary" onclick="start(state.index,true)">Restart</button>')
}
function help(){
  show('How to play','<p>Each number stands for one letter. Tap any open space, then use the keyboard to fill it. Matching numbers light up together. Fill each space individually.</p><p>Green keys show how many copies remain. A wrong guess costs one life and crosses out that key for the selected number.</p><p>Every two correct entries open a lock. Solve the phrase to unlock the next puzzle.</p>')
}
function outcome(){
  const i=state.index
  if(!game.lives)show('Out of lives','<p>Try the same phrase with fresh numbers and starting letters.</p><button class="primary" onclick="start(state.index,true)">Try again</button>')
  else if(positions.every(solved))show(i===5?'Edition complete':'Puzzle solved','<p>“'+puzzle[1]+'”<br><em>'+puzzle[2]+'</em></p>'+(i<5?'<button class="primary" onclick="start(state.index+1)">Next puzzle →</button>':'<button onclick="list()">All puzzles</button>')+'<button onclick="start(state.index,true)">Play again</button>')
}
start(state.index)
theme()
