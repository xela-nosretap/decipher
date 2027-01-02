const puzzles = [
  ['Idiom','Break the ice','English idiom'],
  ['Movie Quote','I’ll be back.','The Terminator (1984)'],
  ['Movie Quote','May the Force be with you.','Star Wars (1977)'],
  ['Proverb','Actions speak louder than words.','English proverb'],
  ['Proverb','A bird in the hand is worth two in the bush.','English proverb'],
  ['Literature','All the world’s a stage, and all the men and women merely players.','William Shakespeare, As You Like It'],
  ['Idiom','Spill the beans','English idiom'],
  ['Movie Quote','Here’s looking at you, kid.','Casablanca (1942)'],
  ['Proverb','Better late than never.','English proverb'],
  ['Idiom','Once in a blue moon','English idiom'],
  ['Movie Quote','You’re gonna need a bigger boat.','Jaws (1975)'],
  ['Proverb','The early bird catches the worm.','English proverb'],
  ['Idiom','A storm in a teacup','English idiom'],
  ['Movie Quote','There’s no place like home.','The Wizard of Oz (1939)'],
  ['Proverb','Too many cooks spoil the broth.','English proverb'],
  ['Idiom','Bite the bullet','English idiom'],
  ['Literature','To be, or not to be, that is the question.','William Shakespeare, Hamlet'],
  ['Proverb','People who live in glass houses should not throw stones.','English proverb'],
  ['Proverb','A journey of a thousand miles begins with a single step.','Chinese proverb'],
  ['Literature','It was the best of times, it was the worst of times.','Charles Dickens, A Tale of Two Cities'],
  ['Idiom','A piece of cake','English idiom'],
  ['Idiom','Under the weather','English idiom'],
  ['Movie Quote','To infinity and beyond!','Toy Story (1995)'],
  ['Proverb','Look before you leap.','English proverb'],
  ['Idiom','Hit the nail on the head','English idiom'],
  ['Movie Quote','I see dead people.','The Sixth Sense (1999)'],
  ['Proverb','Practice makes perfect.','English proverb'],
  ['Idiom','Let the cat out of the bag','English idiom'],
  ['Movie Quote','Why so serious?','The Dark Knight (2008)'],
  ['Proverb','Two wrongs do not make a right.','English proverb'],
  ['Idiom','The elephant in the room','English idiom'],
  ['Movie Quote','I am your father.','The Empire Strikes Back (1980)'],
  ['Proverb','Fortune favours the bold.','English proverb'],
  ['Idiom','Burn the midnight oil','English idiom'],
  ['Movie Quote','Just keep swimming.','Finding Nemo (2003)'],
  ['Idiom','Beat around the bush','English idiom'],
  ['Proverb','Every cloud has a silver lining.','English proverb'],
  ['Idiom','The best of both worlds','English idiom'],
  ['Proverb','When the going gets tough, the tough get going.','English proverb','GOING','The conditions under which you make progress.'],
  ['Proverb','A picture is worth a thousand words.','English proverb'],
  ['Proverb','Where there is a will, there is a way.','English proverb'],
  ['Proverb','You can lead a horse to water, but you cannot make it drink.','English proverb','HORSE','A rider might put a saddle on it.'],
  ['Proverb','Never put off until tomorrow what you can do today.','English proverb','TOMORROW','Always a day away.'],
  ['Proverb','All that glitters is not gold.','English proverb'],
  ['Proverb','Do not count your chickens before they hatch.','English proverb','CHICKENS','Farmyard birds that scratch the ground.'],
  ['Proverb','The grass is always greener on the other side of the fence.','English proverb','FENCE','A boundary often made from wooden panels.'],
  ['Proverb','A watched pot never boils.','English proverb'],
  ['Literature','The course of true love never did run smooth.','William Shakespeare, A Midsummer Night’s Dream','SMOOTH','Free of bumps or rough patches.'],
  ['Proverb','A chain is only as strong as its weakest link.','English proverb','WEAKEST','Least able to withstand pressure.'],
  ['Proverb','Give someone an inch and they will take a mile.','English proverb','INCH','One twelfth of a foot.']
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
let state,player,revision,lastTick=Date.now(),pending=Promise.resolve(),failed=false
const pad=n=>String(n).padStart(2,'0')
const clock=seconds=>pad(Math.floor(seconds/60))+':'+pad(seconds%60)
async function api(path='',options={}){
  const r=await fetch('/players'+path,options)
  if(!r.ok)throw Error(r.status===409?'This profile changed on another device. Reload to use the latest save.':'Could not save. Check the server connection.')
  return r.json()
}
function save(){
  if(!player||failed)return
  const body=JSON.stringify({name:player,revision:revision++,data:state})
  pending=pending.then(async()=>{
    if(failed)return
    try{await api('',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:body.length<60000})}
    catch(e){
      failed=true
      show('Game paused','<p>'+e.message+'</p><button onclick="location.reload()">Reload</button>')
      modal.lastElementChild.remove()
    }
  })
}
async function profiles(){
  await pending
  const people=await api()
  show('Who’s playing?',people.map(({name})=>'<button class="person">'+name+'</button>').join('')+
    '<form><input required maxlength="20" placeholder="New player name" aria-label="New player name" autocomplete="off"><button class="primary">Create profile</button></form><small>Shared on this server. Anyone here can open a profile.</small>')
  if(!player)modal.lastElementChild.remove()
  modal.querySelectorAll('.person').forEach(b=>b.onclick=()=>login(b.textContent))
  $('form').onsubmit=e=>{
    e.preventDefault()
    const name=$('input').value.trim()
    if(!/^[\p{L}\p{N} _’-]{1,20}$/u.test(name))return alert('Use letters, numbers, spaces, underscores or hyphens.')
    login(name)
  }
}
modal.oncancel=e=>{if(!player||failed)e.preventDefault()}
async function login(name){
  await pending
  const row=await api('?name='+encodeURIComponent(name))
  player=row?.name||name
  revision=row?.revision||0
  const legacy=!row&&!localStorage.getItem('imported')&&JSON.parse(localStorage.getItem(key)||'null')
  state=row?.data||{...(legacy||{index:0,done:[],games:[],order:[],theme:'System'}),stock:3,until:0,results:[]}
  state.hints=Math.min(10,state.hints??2)
  state.clears??=1+Math.floor(state.done.length/10)
  if(legacy)localStorage.setItem('imported',player)
  state.order.push(...shuffle([...puzzles.keys()].filter(id=>!state.order.includes(id))))
  localStorage.setItem('player',player)
  modal.close()
  theme()
  start(state.index)
}
function tick(){
  const now=Date.now()
  if(!game||failed)return
  if(state.until&&now>=state.until){
    state.stock=3
    state.until=0
    save()
    if($('#wait')){modal.close();outcome()}
    else if(game.lives)render()
  }
  if(!document.hidden&&!modal.open&&game.lives&&state.stock&&!positions.every(solved)){
    game.ms+=Math.max(0,now-lastTick)
  }
  lastTick=now
  $('time').textContent=clock(Math.floor(game.ms/1000))
  const remaining=clock(Math.max(0,Math.ceil((state.until-now)/1000)))
  $('#player').textContent=player+' · '+(state.stock?state.stock+' '+(state.stock===1?'life':'lives'):remaining)
  if($('#wait'))$('#wait').textContent=remaining
}
setInterval(tick,250)
setInterval(()=>{if(game&&!modal.open&&!document.hidden&&state.stock&&game.lives&&!positions.every(solved))save()},10000)
document.addEventListener('visibilitychange',()=>{lastTick=Date.now();if(document.hidden)save()})
window.addEventListener('pagehide',save)
async function scores(id=state.order[state.index]){
  await pending
  const players=await api()
  const rows=players.flatMap(p=>p.results.filter(r=>r.id===id).map(r=>({...r,name:p.name}))).sort((a,b)=>a.ms-b.ms||a.lost-b.lost||a.retries-b.retries)
  show('Leaderboard','<select aria-label="Puzzle" onchange="scores(Number(this.value))">'+state.order.map((n,i)=>'<option value="'+n+'" '+(n===id?'selected':'')+'>Puzzle '+pad(i+1)+' · '+puzzles[n][0]+'</option>').join('')+'</select>'+
    (rows.length?'<table><tr><th>Player</th><th>Time</th><th>Retries</th><th>Lives lost</th></tr>'+rows.map(r=>'<tr><td>'+r.name+'</td><td>'+clock(Math.floor(r.ms/1000))+'</td><td>'+r.retries+'</td><td>'+r.lost+'</td></tr>').join('')+'</table>':'<p>No finishes yet.</p>')+'<p>All finishes for this phrase, fastest first.</p>')
}
function theme(){
  document.documentElement.classList.toggle('dark',state.theme==='Dark'||(state.theme==='System'&&system.matches))
  save()
}
system.onchange=theme
let game,phrase,positions,difficulty,puzzle
let choosingHint=false,choosingWord=false,box=[]
function toggleWord(){
  if(!state.clears||!state.stock||!game.lives||positions.every(solved))return
  choosingHint=false
  choosingWord=!choosingWord
  render()
}
function clearWord(start){
  if(!choosingWord||!state.clears||!game.lives||!state.stock)return
  const end=phrase.indexOf(' ',start)
  const missing=positions.filter(i=>i>=start&&(end<0||i<end)&&!solved(i))
  if(!missing.length)return
  choosingWord=false
  state.clears--
  game.selected=missing.at(-1)
  fill(missing)
  outcome()
}
function clue(i){
  game.selected=solved(i)?box.find(n=>!solved(n)):i
  render()
  show('Word clue','<p>'+puzzle[4]+'</p><p>Enter the letters one at a time. Tap the box to read this clue again.</p>')
}
function toggleHint(){
  if(!state.hints||!state.stock||!game.lives||positions.every(solved))return
  choosingWord=false
  choosingHint=!choosingHint
  render()
}
function start(index,retry=false){
  choosingHint=choosingWord=false
  if(retry&&!state.stock)return outcome()
  modal.close()
  state.index=index
  puzzle=puzzles[state.order[index]]
  phrase=puzzle[1].toUpperCase()
  positions=[...phrase].map((c,i)=>letters.includes(c)?i:-1).filter(i=>i>=0)
  difficulty=positions.length<18?0:positions.length<35?1:2
  const first=puzzle[3]?phrase.indexOf(puzzle[3]):-1
  box=first<0?[]:Array.from(puzzle[3],(_,i)=>first+i)
  const old=state.games[index]
  if(!old||retry){
    const unique=[...new Set(positions.map(i=>phrase[i]))]
    let numbers,given
    do {numbers=shuffle(letters).map(c=>letters.indexOf(c)+1)}
    while(old&&unique.some(c=>old.map[c]===numbers[letters.indexOf(c)]))
    const map=Object.fromEntries([...letters].map((c,i)=>[c,numbers[i]]))
    do {given=shuffle(unique.filter(c=>!puzzle[3]?.includes(c))).slice(0,Math.round(unique.length*[.45,.25,.12][difficulty]))}
    while(old&&given.every(c=>old.given.includes(c)))
    const filled=positions.filter(i=>given.includes(phrase[i]))
    const empty=positions.filter(i=>!filled.includes(i))
    const locks=shuffle(empty.slice(1).filter(i=>!box.includes(i))).slice(0,[0,2,4][difficulty])
    state.games[index]={map,given,filled,locks,initial:filled.length,wrong:{},lives:3,selected:empty[0]}
  }
  game=state.games[index]
  if(retry&&old&&!old.finished&&old.filled.length<positions.length){
    Object.assign(game,{ms:old.ms,retries:old.retries+1,lost:old.lost})
  }
  game.ms??=0
  game.retries??=0
  game.lost??=0
  lastTick=Date.now()
  tick()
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
  if(!state.stock||!game.lives||positions.every(solved))return
  let i=game.selected
  for(let n=0;n<phrase.length;n++){
    i=(i+step+phrase.length)%phrase.length
    if(letters.includes(phrase[i])&&available(i)){game.selected=i;break}
  }
  render(true)
}
function fill(indices){
  tick()
  game.filled.push(...indices)
  if(!positions.every(solved))return move(1)
  game.finished=true
  game.hintEarned=state.hints<10
  if(game.hintEarned)state.hints++
  if(!state.done.includes(state.index)){
    state.done.push(state.index)
    game.clearEarned=state.done.length%10===0
    if(game.clearEarned)state.clears++
  }
  state.results.push({id:state.order[state.index],ms:game.ms,retries:game.retries,lost:game.lost})
  render()
}
function guess(c,reveal=false){
  if(choosingWord)return
  const i=game.selected,answer=phrase[i],num=game.map[answer]
  if(!state.stock||!game.lives||solved(i))return
  if(reveal){
    if(locked(i)||box.includes(i)||!choosingHint||!state.hints||c!==answer)return
    choosingHint=false
    state.hints--
  }else if(choosingHint||locked(i)||game.wrong[num]?.includes(c))return
  if(c===answer){
    fill([i])
  }else{
    tick()
    game.lives--
    if(!game.lives){
      game.lost++
      if(!--state.stock)state.until=Date.now()+300000
      tick()
    }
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
  $('#meta').innerHTML='<span>Puzzle '+pad(state.index+1)+' <small>/ '+puzzles.length+'</small></span><span>'+levels[difficulty]+'</span><span class="hearts" aria-label="'+lives+' hearts">'+'♥'.repeat(lives)+'♡'.repeat(3-lives)+'</span>'
  $('#category').textContent=puzzle[0]
  const board=$('#board')
  board.replaceChildren()
  let word
  for(let i=0;i<phrase.length;i++){
    const c=phrase[i]
    if(!i||phrase[i-1]===' '){
      word=document.createElement('div')
      word.className='word'
      if(box.includes(i)&&!box.every(solved))word.classList.add('boxed')
      if(choosingWord){
        word.classList.add('target')
        word.onclick=()=>clearWord(i)
      }
      board.append(word)
    }
    if(c===' ')continue
    if(!map[c]){word.insertAdjacentHTML('beforeend','<span class="punct">'+c+'</span>');continue}
    const b=document.createElement('button')
    b.className='cell'+(i===selected&&!solved(i)?' active':map[c]===number&&!solved(selected)?' match':'')
    const secret=box.includes(i)&&!box.every(solved)
    b.innerHTML='<span>'+(solved(i)?c:locked(i)?lock:'')+'</span><small>'+(secret?'?':map[c])+'</small>'
    b.disabled=!lives||!state.stock||(!choosingWord&&(locked(i)||(secret?choosingHint:solved(i))))
    if(secret||box.includes(selected))b.classList.remove('match')
    b.setAttribute('aria-label',(secret?'Word clue':map[c])+(solved(i)?' '+c:locked(i)?' locked':' blank'))
    if(!choosingWord)b.onclick=()=>{
      if(secret)return clue(i)
      game.selected=i
      choosingHint?guess(c,true):render()
    }
    word.append(b)
  }
  $('#clear').disabled=!state.clears||!state.stock||!lives||positions.every(solved)
  $('#clear').textContent=choosingWord?'Cancel':'Clear word · '+state.clears
  $('#clear').setAttribute('aria-pressed',choosingWord)
  $('#hint').disabled=!positions.some(i=>available(i)&&!box.includes(i))||!state.hints||!state.stock||!lives||positions.every(solved)
  $('#hint').textContent=choosingHint?'Cancel':'Hint · '+state.hints
  $('#hint').setAttribute('aria-pressed',choosingHint)
  document.querySelectorAll('nav button[onclick^="move"]').forEach(b=>b.disabled=choosingWord||choosingHint)
  $('#progress').textContent=choosingWord?'Tap a word':choosingHint?'Tap a blank':filled.length+' of '+positions.length+' letters'
  const keys=$('#keys')
  if(!state.stock||!lives||positions.every(solved)){
    keys.innerHTML='<button class="result" onclick="outcome()">'+(!state.stock?'Waiting for lives':lives?'Puzzle solved · View result':'Out of hearts · Retry')+'</button>'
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
      b.disabled=choosingWord||choosingHint||!!bad||(known&&!left)||!lives||solved(selected)
      b.innerHTML=c+(known&&left?'<sup>'+left+'</sup>':'')
      b.onclick=()=>guess(c)
      line.append(b)
    }
    keys.append(line)
  }
  if(scroll) $('.active')?.scrollIntoView({block:'nearest'})
}
function show(title,content){
  if(choosingHint||choosingWord){choosingWord=choosingHint=false;render()}
  modal.innerHTML='<h2>'+title+'</h2>'+content+'<button onclick="modal.close()">Close</button>'
  if(!modal.open)modal.showModal()
}
function list(){
  show('Puzzles',state.order.map((id,i)=>'<button '+(i>state.done.length?'disabled':'')+' onclick="start('+i+')" >'+pad(i+1)+' &nbsp; '+puzzles[id][0]+(state.done.includes(i)?' ✓':i>state.done.length?' · Locked':' · Play')+'</button>').join(''))
}
const BUILD = '2027.01.02.1'
function settings(){
  modal.classList.add('settings')
  modal.addEventListener('close',()=>modal.classList.remove('settings'),{once:true})
  show('Settings','<label>Appearance <select onchange="state.theme=this.value;theme()">'+['System','Light','Dark'].map(t=>'<option '+(state.theme===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label><button onclick="profiles()">Switch player</button><button onclick="scores()">Leaderboard</button><button onclick="help()">How to play</button><button onclick="restart()">Restart puzzle</button><p class="build">Decipher · Build '+BUILD+'</p>')
}
function restart(){
  show('Restart puzzle?','<p>This replaces your current attempt with new numbers and starting letters.</p><button class="primary" onclick="start(state.index,true)">Restart</button>')
}
function help(){
  show('How to play','<p>Each number stands for one letter. Tap any open space, then use the keyboard to fill it. Matching numbers light up together. Fill each space individually.</p><p>Tap Hint, then an unlocked blank outside a box, to reveal one letter. You start with two hints and earn one for every finish, up to ten. Cancelling is free.</p><p>Tap a boxed word for a clue. Its numbers stay hidden until solved. Clear word reveals a whole word, including locks. You start with one credit and earn one for every ten different puzzles solved.</p><p>Green keys show how many copies remain. A wrong guess costs one heart and crosses out that key for the selected number.</p><p>Three lost hearts cost one life. After three lives, all lives return in five minutes, even with the page closed. Retries keep your time. Every two correct entries open a lock. Solve the phrase to unlock the next puzzle.</p>')
}
function outcome(){
  const i=state.index
  if(!state.stock)return show('Restoring lives','<p>All three lives return in <strong id="wait">'+clock(Math.max(0,Math.ceil((state.until-Date.now())/1000)))+'</strong>. You can close this page.')
  if(!game.lives)show('Out of hearts','<p>One life lost. '+state.stock+' remaining.</p><button class="primary" onclick="start(state.index,true)">Try again</button>')
  else if(positions.every(solved))show(i===puzzles.length-1?'Edition complete':'Puzzle solved','<p>“'+puzzle[1]+'”<br><em>'+puzzle[2]+'</em></p>'+(game.finished?'<p>'+(game.clearEarned?'+1 word clear · ':'')+(game.hintEarned?'+1 hint · ':'Hints · ')+state.hints+' available</p><p>Time '+clock(Math.floor(game.ms/1000))+' · Retries '+game.retries+' · Lives lost '+game.lost+'</p>':'')+'<button onclick="scores()">Leaderboard</button>'+(i<puzzles.length-1?'<button class="primary" onclick="start(state.index+1)">Next puzzle →</button>':'<button onclick="list()">All puzzles</button>')+'<button onclick="start(state.index,true)">Play again</button>')
}
const previous=localStorage.getItem('player')
;(previous?login(previous):profiles()).catch(()=>show('Server unavailable','<button onclick="location.reload()">Reconnect</button>'))
