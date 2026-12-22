import {link,packScene,unpackScene} from './link.js?v=duo03'
import {city,obstacles,houses,blocked,clear,move} from './city.js?v=night02'
import {supply,rarity,landing,blast,sweep,names,hints,scale,radius,plan,stats,field,spawnPoint,steer,shockHit} from './arena.js?v=night02'
import {renderer} from './graphics.js?v=night02'
import {muscle,fist,rain,allies,rock,jet,sector,target,line,champions,arms,pipe,grenade,blood,circles,stripe,safeZone,telegraph,glow,bots,leg,rotor,shadow,drops,spark,flash,weapons} from './world.js?v=night02'
const $=id=>document.getElementById(id), show=(id,on)=>$(id).hidden=!on, {abs,min,max,cos,sin,hypot,atan2,floor,ceil,random:r,PI}=Math
const clamp=(x,a,b)=>min(b,max(x,a))
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('rush.'+k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem('rush.'+k,JSON.stringify(v))}catch{}}
let mode='menu',touch=matchMedia('(pointer:coarse)').matches,render,ac,sound=get('sound',true),noticeId,afterClose
let p,elapsed,enemies,bullets,particles,loot,spawnIn,points,kills,stage,slot,ammo,reloading,cool,kick,bob,hurt,hit,info,round,last,weaponDelay,activeName
const guns=[
 {name:'АК-47',mag:30,damage:34,delay:.124,load:1.7,spd:59},
 {name:'M4',mag:32,damage:25,delay:.085,load:1.52,spd:72},
 {name:'Desert Eagle',mag:7,damage:85,delay:.36,load:1.34,spd:66},
 {name:'Искра-9',mag:18,damage:23,delay:.135,load:.95,spd:51}
]
let first=get('weapon',0)
$('nick').value=get('nick','')
$('hud').classList.toggle('touch',touch)
for(let i=0;i<34;i++){
 const el=document.createElement('b')
 el.style.cssText='left:'+r()*98+'%;top:'+(55+r()*60)+'%;width:'+(2+r()*4)+'px;aspect-ratio:1;animation-delay:-'+r()*8+'s'
 $('embers').append(el)
}
function toast(msg){
 $('notice').textContent=msg;show('notice',true);clearTimeout(noticeId);noticeId=setTimeout(()=>show('notice',false),2500)
}
function play(freq=520,d=.09,g=.04,type='square',end=freq*.65){
 if(!sound)return
 try{
  ac??=new AudioContext()
  if(ac.state==='suspended')ac.resume()
  const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime
  o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+d)
  v.gain.value=g;v.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(v);v.connect(ac.destination);o.start();o.stop(t+d)
 }catch{}
}
function bang(){
 play(slot===2?134:187,.17,.19,'sawtooth',32)
 if(!ac||!sound)return
 const dur=slot===2?.24:.13,buf=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=(r()*2-1)*.27*(1-i/a.length)**5
 const src=ac.createBufferSource();src.buffer=buf;src.connect(ac.destination);src.start()
}
function toggleSound(){
 sound=!sound;save('sound',sound);$('sound').classList.toggle('mute',!sound);play()
 if($('pauseSound'))$('pauseSound').textContent=sound?'Звук включён':'Звук выключен'
}
$('sound').classList.toggle('mute',!sound);$('sound').onclick=toggleSound
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Полный экран недоступен в этом браузере')}
}
$('full').onclick=fullscreen
$('share').onclick=async()=>{
 const url=location.origin+'/'
 try{if(navigator.share)await navigator.share({title:'Voxel Rush',text:'Побьёшь мой рекорд в Voxel Rush?',url})
 else{await navigator.clipboard.writeText(url);toast('Ссылка скопирована')}}catch(e){if(e.name!=='AbortError')prompt('Скопируй ссылку',url)}
}
function modal(html,cb=null,wide=false){
 afterClose=cb;$('modal').innerHTML=html;show('close',!!cb);$('panel').classList.toggle('wide',wide)
 show('overlay',true);$('panel').scrollTop=0
}
function close(){if(!afterClose)return;const f=afterClose;hide();f()}
function hide(){show('overlay',false);afterClose=null}
$('close').onclick=close;$('overlay').onclick=e=>{if(e.target===$('overlay'))close()}
function menu(){
 leaveRoom();friend=null;show('partner',false);show('network',false)
 mode='menu';hide();show('lobby',true);show('tools',true);show('hud',false);show('screen',false)
}
$('help').onclick=()=>modal(`<h2>Управление</h2><div class="helptext">
<p><b>Телефон</b> · Левый стик для ходьбы. Веди пальцем справа или по кнопке огня, чтобы целиться. Удерживай ◎ для стрельбы. Нажми на патроны, чтобы сменить оружие.</p>
<p><b>ПК</b> · WASD для ходьбы, мышь для обзора, левая кнопка для огня. Пробел для прыжка, R для перезарядки, 1–4 или колесо для смены оружия. Пауза по Esc или P.</p>
<p><b>Выживание</b> · Бегун приносит 100 очков, дрон 175, стрелок 300, босс 1500. Каждая волна сильнее предыдущей. После зачистки есть 5 секунд на сбор предметов.</p>
<p><b>Граната</b> · Нажми G или кнопку с гранатой, чтобы бросить её по прицелу. Запас до 4 штук. Броня принимает урон первой. Аптечки, боеприпасы и гранаты видны на радаре. В домах лежат постоянные аптечки. Запас пополняется через каждые три волны. На каждой пятой волне выше шанс редких бонусов.</p></div><button id="ok" class="orange">Понятно</button>`,menu,true)
$('modal').addEventListener('click',e=>{if(e.target.id==='ok')close()})
function icon(i){
 const accent=['#ed7837','#568aa4','#ffca57','#48eee4'][i]
 return '<svg viewBox="0 0 100 32"><g fill="#929eba"><path d="'+(i<2?'M3 11H26V8H48V10H72V12H92V16H71V18H49V22H52V28H44V24H41V18H35V25H28V18H20V15H13V20H3Z':'M28 6H74V15H54V20H43V28H30V23H33V15H28Z')+'"/><path fill="'+accent+'" d="'+['M4 11H22V16H13V20H4ZM50 9H70V18H50Z','M32 4H47V8H32ZM50 8H75V17H50Z','M28 6H74V12H28Z','M30 8H62V12H30ZM64 8H69V12H64Z'][i]+'"/><path fill="#4c596e" d="M34 13h9v4h-9zM37 4h3v4h-3z"/></g></svg>'
}
$('armory').onclick=()=>{
 modal('<h2>Арсенал</h2><p>Выбери оружие на старте. В бою доступны все четыре.</p><div class="guns">'+guns.map((g,i)=>'<button data-g="'+i+'" class="'+(i===first?'selected':'')+'">'+icon(i)+g.name+'<small>Урон '+g.damage+' · Магазин '+g.mag+'</small></button>').join('')+'</div><button id="ok" class="orange">Готово</button>',menu)
 document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{first=+b.dataset.g;save('weapon',first);play();document.querySelector('.selected').classList.remove('selected');b.classList.add('selected')})
}
async function api(body){
 const res=await fetch('/api/scores',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true,signal:AbortSignal.timeout(12000)}:{cache:'no-store'})
 if(!res.ok)throw Error('network')
 return res.json()
}
let pending=Promise.resolve()
async function ranks(){
 modal('<h2>Топ-5 игроков</h2><div id="list">Загрузка…</div><p class="sub">Ночной сезон · Лучший одиночный результат каждого ника.</p><button class="orange" id="ok">В меню</button>',menu)
 const list=$('list')
 try{
  await pending
  let rows=await api()
  list.replaceChildren()
  for(let i=0;i<5;i++){
   let row=document.createElement('div');row.className='entry'
   row.innerHTML='<b>'+(i+1)+'</b><span></span><b>'+(rows[i]?.score??'·')+'</b>'
   row.querySelector('span').textContent=rows[i]?.name??'Свободное место';list.append(row)
  }
 }catch{list.textContent='Не удалось загрузить рейтинг. Проверь соединение.'}
}
$('ranks').onclick=ranks
const clock=t=>String(floor(t/60)).padStart(2,'0')+':'+String(floor(t)%60).padStart(2,'0')
function stop(next){
 mode=next;release();if(document.pointerLockElement)document.exitPointerLock();show('hud',false)
}
function over(){
 stop('dead');play(170,.7,.12,'triangle',35)
 let score=points+floor(elapsed)*5
 if(room){
  modal('<h2>Бой окончен</h2><div class="big">'+score+' очков</div><p>Командный результат · Волна '+stage+' · Убийств '+kills+'</p><button class="orange" id="ok">В меню</button>',menu)
  return
 }
 const key='best.'+activeName.toLowerCase(),best=max(get(key,0),score);save(key,best)
 modal('<h2>Игра окончена</h2><div class="big">'+score+' очков</div><p>'+clock(elapsed)+' в бою · Убийств '+kills+' · Волна '+stage+'</p><p>Личный рекорд на устройстве · '+best+'</p><p class="sub" id="saved">Сохраняю результат…</p><button class="orange" id="again">Ещё раз</button><div class="two"><button id="board">Топ-5</button><button id="back">В меню</button></div>',menu)
 $('again').onclick=start;$('board').onclick=ranks;$('back').onclick=menu
 const status=$('saved'),data={score,seconds:floor(elapsed),kills,bossKills},name=activeName
 pending=round.then(async game=>{
  if(!game)throw Error()
  let rows=await api({...data,id:game.id}),idx=rows.findIndex(q=>q.name.toLowerCase()===name.toLowerCase())
  status.textContent=idx<0?'Счёт сохранён · Вне топ-5':'Место в рейтинге · '+(idx+1)
 }).catch(()=>{status.textContent='Нет связи с рейтингом. Рекорд сохранён на устройстве.'})
}
function pause(){
 if(mode!=='play')return
 stop('paused')
 modal('<h2>Пауза</h2>'+(guest()?'<p>Бой идёт. Общая пауза доступна ведущему.</p>':'')+'<p>Волна '+stage+' · Броня '+p.armor+' · Убийств '+kills+'</p><p>Вампиризм +'+p.vamp+' HP · Урон ×'+p.damage.toFixed(2)+'</p><button class="orange" id="resume">Продолжить</button><div class="two"><button id="pauseSound">'+(sound?'Звук включён':'Звук выключен')+'</button><button id="pauseFull">На весь экран</button></div><button id="exit">В меню без сохранения</button>',resume)
 $('resume').onclick=resume;$('exit').onclick=menu;$('pauseSound').onclick=toggleSound;$('pauseFull').onclick=fullscreen
}
$('pause').onclick=pause
function lock(){
 if(!touch&&!document.pointerLockElement)try{render.canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function resume(){
 hide();show('hud',true);mode='play';last=performance.now();lock()
}
function identify(){
 let name=$('nick').value.trim().normalize('NFC').replace(/ +/g,' ')||'Игрок'+floor(10000+r()*90000)
 if(!/^[\p{L}\p{N}_ .-]{1,16}$/u.test(name)){toast('Ник до 16 символов. Используй буквы, цифры, пробел, точку, дефис или _');$('nick').focus();return}
 activeName=name;save('nick',name);$('nick').value=name;$('nick').blur()
 return name
}
function start(){
 const name=identify()
 if(!name)return
 play(340,.13,.06,'square',670);show('screen',true);show('lobby',false);show('tools',false)
 render??=renderer($('screen'));render.resize()
 if(touch&&!document.fullscreenElement&&document.documentElement.requestFullscreen)
 document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})
 round=room?null:api({name,season:"night02"}).catch(()=>null)
 p=hero={skin:skinIndex,nick:name,sync:0,kx:0,kz:0,reserve:0,x:0,z:-3,y:0,vy:0,yaw:0,pitch:0,hp:100,max:100,speed:5.7,armor:0,damage:1,rate:1,velocity:1,vamp:0,immune:0,grenades:2}
 friend=room?{...p,x:1.42,nick:room.peer.nick,skin:room.peer.skin}:null
 if(room){
  room.active=true;room.lastRemote=performance.now()
  gear={slot:room.peer.gun,ammo:guns.map(g=>[g.mag,g.mag*4]),reloading:0,cool:0,throwWait:0,trigger:false,queued:false,kick:0,weaponDelay:0}
  if(room.side==='guest'){p.x=1.42;friend.x=0}
  hero=p
 }
 enemies=[];bullets=[];particles=[];loot=[];slot=first;ammo=guns.map(g=>[g.mag,g.mag*4])
 elapsed=points=kills=bob=stage=kick=hit=hurt=reloading=cool=info=weaponDelay=0
 bombs=[];rings=[];stains=[];throwWait=shake=bossKills=siren=0;field(p);if(!guest())wave(1)
 release();resume();room?.link?.wake();note(touch?'Веди пальцем справа для обзора':'WASD · ЛКМ огонь · 1–4 оружие',3)
}
$('start').onclick=start
$('nick').onkeydown=e=>{if(e.key==='Enter')start()}
function note(text,t=1.35){info=t;$('message').textContent=text}
const perks=[
 ['Броня','очков защиты',[12,20,30,45],n=>p.armor+=n,()=>floor(p.max*1.5)-p.armor,''],
 ['Здоровье','к текущему и максимальному HP',[10,16,24,36],n=>{p.max+=n;p.hp+=n},()=>420-p.max,''],
 ['Ускоритель','к скорости пуль',[16,24,36,55],n=>p.velocity+=n/100,()=>floor((3-p.velocity)*100),'%'],
 ['Калибр','к урону',[10,16,23,34],n=>p.damage+=n/100,()=>Infinity,'%'],
 ['Скорострельность','к темпу огня',[8,12,18,26],n=>p.rate+=n/100,()=>floor((2.4-p.rate)*100),'%'],
 ['Спринтер','к скорости бега',[6,9,12,16],n=>p.speed+=5.7*n/100,()=>floor((9.4-p.speed)/5.7*100),'%'],
 ['Вампиризм','HP за убийство',[.5,1,1.5,2],n=>p.vamp+=n,()=>3-p.vamp,''],
 ['Подсумок','магазинов для всех стволов',[1,2,3,4],n=>ammo.forEach((a,i)=>a[1]+=n*guns[i].mag),()=>Infinity,''],
 ['Аптечка','HP сейчас',[20,32,46,70],n=>p.hp+=n,()=>floor(p.max-p.hp),'']
]
// Each pool is rolled from its owner's current inventory on the host.
perks.push(['Резерв','к текущему и максимальному HP',[5,8,12,18],n=>{p.max+=n;p.hp+=n},()=>Infinity,''])
function deal(){
 const pool=perks.map((_,i)=>i).filter(i=>i<perks.length-1&&perks[i][4]()>0)
 if(pool.length<3)pool.push(perks.length-1)
 return Array.from({length:3},()=>{
  const id=pool.splice(floor(r()*pool.length),1)[0],tier=rarity(stage,r()),q=perks[id]
  return {id,tier,n:min(q[4](),q[2][tier])}
 })
}
function award(card){
 const q=perks[card.id]
 q[3](card.n)
 return q[0]+' +'+card.n+q[5]
}
function upgrade(){
 stop('upgrade')
 const cards=deal()
 if(friend){
  gear.queued=gear.trigger=false
  room.deal={wave:stage,host:cards,guest:null,localPick:null,guestPick:null}
  asPartner(()=>{room.deal.guest=deal()})
  room.link.wake()
 }
 offer(cards)
}
function offer(cards){
 play(500,.32,.07,'triangle',1200)
 const heading=stage%5===0?'Повышенный шанс редких бонусов! ':''
 const help=friend?'Выбери своё улучшение. Когда оба будут готовы, у вас будет 5 секунд на сбор предметов.':'Выбери бонус. Затем у тебя 5 секунд на сбор предметов.'
 modal('<h2>Волна '+stage+' пройдена</h2><p>'+heading+help+'</p><div class="choices">'+cards.map(({id,n,tier},i)=>{
  const q=perks[id]
  return '<button data-pick="'+i+'" style="--type:'+['#cbd3e4','#52baff','#cb83ff','#ffa936'][tier]+'"><span>'+['Обычное','Редкое','Эпическое','Легендарное'][tier]+'</span><strong>+'+n+q[5]+'</strong><b>'+q[0]+'</b><small>'+q[1]+'</small></button>'
 }).join('')+'</div>',null,true)
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>pick(cards,+b.dataset.pick))
}
function pick(cards,index){
 if(mode!=='upgrade'||!cards[index])return
 if(!friend){const text=award(cards[index]);play(660);resume();note(text);return}
 const d=room.deal
 if(!d||d.wave!==stage||d.localPick!=null)return
 d.localPick=index
 const c=cards[index],q=perks[c.id]
 play(660)
 modal('<h2>Выбор сделан</h2><p class="big">'+q[0]+' +'+c.n+q[5]+'</p><p id="ready">Ждём напарника…</p><button id="ok">Выйти из комнаты</button>',menu)
 if(guest())room.pick={wave:stage,index}
 else settle()
 room.link.wake()
}
function settle(){
 const d=room.deal
 if(!d||guest()||mode!=='upgrade'||d.localPick==null||d.guestPick==null)return
 room.hostReward=award(d.host[d.localPick])
 asPartner(()=>{room.reward=award(d.guest[d.guestPick])})
 room.deal=null
 resume();note(room.hostReward);room.link.wake()
}
function receiveChoice(q,choice){
 const d=q.deal
 if(mode!=='upgrade'||!d||!choice||choice.wave!==d.wave||d.guestPick!=null||![0,1,2].includes(choice.index))return
 d.guestPick=choice.index;settle();q.link.wake()
}
function showDeal(q,s){
 const cards=s.cards
 if(!Array.isArray(cards)||cards.length!==3||cards.some(c=>!Number.isInteger(c.id)||!perks[c.id]||![0,1,2,3].includes(c.tier)||!Number.isFinite(c.n)||c.n<=0||c.n>perks[c.id][2][c.tier]))return
 if(q.deal?.wave!==stage){
  stop('upgrade')
  q.deal={wave:stage,localPick:null,guest:cards}
  q.pick=null
  offer(cards)
 }
 if(q.pick&&$('ready'))$('ready').textContent=s.picked?'Ждём напарника…':'Отправляем выбор…'
}
let keys=new Set(),trigger=false,queued=false,aimId=null,fireId=null,walkId=null,ax=0,az=0,prev={},drag=false
function release(){
 keys.clear();trigger=drag=queued=false;aimId=fireId=walkId=null;ax=az=0;prev={};$('stick').firstChild.style.transform=''
}
function turn(dx,dy,factor){
 p.yaw+=dx*factor;p.pitch=clamp(p.pitch-dy*factor,-1.22,1.22)
}
function jump(){if(p.hp>0&&p.y<=0)p.vy=6.1}
function swap(i){
 if(guest()){
  if(slot!==i){room.actions.slot=i;slot=i;weaponDelay=.2;cool=.19;reloading=0;play(340);room.link.wake()}
  return
 }
 if(i===slot)return
 slot=i;reloading=0;cool=.19;weaponDelay=.2;play(340)
}
function reload(){
 if(guest()){
  if(!reloading&&ammo[slot][0]<guns[slot].mag&&ammo[slot][1]){room.actions.reload++;reloading=guns[slot].load;play(170,.12);room.link.wake()}
  return
 }
 const a=ammo[slot],g=guns[slot]
 if(reloading||a[0]===g.mag)return
 if(!a[1]){note('Нет патронов. Смени оружие');return}
 reloading=g.load;play(170,.12)
}
addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){
  if(mode==='play')pause();else if(mode==='paused'||e.code==='Escape')close()
  return
 }
 if(mode!=='play')return
 e.preventDefault();keys.add(e.code)
 if(!e.repeat){
  if(e.code==='Space')jump()
  if(e.code==='KeyR')reload()
  if(e.code==='KeyG')toss()
  if(/^Digit[1-4]$/.test(e.code))swap(+e.code.slice(-1)-1)
  if(e.code==='KeyQ')swap((slot+1)%4)
 }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('wheel',e=>{if(mode==='play'&&weaponDelay<=0)swap((slot+(e.deltaY>0?1:3))%4)})
addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!touch&&mode==='play')pause()})
addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault()})
$('ammo').onclick=()=>swap((slot+1)%4)
$('toss').onclick=toss;$('reload').onpointerdown=reload;$('jump').onpointerdown=jump
function stick(e){
 const rect=$('stick').getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
 let d=max(rect.width*.35,hypot(x,y))
 ax=x/d;az=-y/d;$('stick').firstChild.style.transform='translate('+ax*rect.width*.32+'px,'+(-az*rect.width*.32)+'px)'
}
addEventListener('pointerdown',e=>{
 if(mode!=='play'||e.button!==0)return
 const id=e.pointerId
 if(e.pointerType==='mouse'){
  if(e.target.closest('button'))return
  drag=trigger=queued=true;if(guest()){room.flash=true;room.link.wake()}lock();return
 }
 touch=true;$('hud').classList.add('touch')
 if(e.target.closest('#shoot')){fireId=id;trigger=queued=true;if(guest()){room.flash=true;room.link.wake()}}
 else if(e.target.closest('button'))return
 else if(e.target.closest('#stick')||e.clientX<innerWidth*.37){walkId=id;stick(e)}
 else aimId=id
 prev[id]=[e.clientX,e.clientY];e.target.setPointerCapture?.(id)
})
addEventListener('mousemove',e=>{
 if(mode==='play'&&(document.pointerLockElement||drag))turn(e.movementX,e.movementY,.0026)
})
addEventListener('pointermove',e=>{
 if(mode!=='play'||e.pointerType==='mouse')return
 let id=e.pointerId
 if(id===walkId)stick(e)
 else if((id===aimId||id===fireId)&&prev[id]){
  turn(e.clientX-prev[id][0],e.clientY-prev[id][1],2.65/min(innerWidth,innerHeight))
  prev[id]=[e.clientX,e.clientY]
 }
})
function up(e){
 const id=e.pointerId
 if(e.pointerType==='mouse'||id===fireId){drag=trigger=false;fireId=null;if(guest())room.link.wake()}
 if(id===aimId)aimId=null
 if(id===walkId){walkId=null;ax=az=0;$('stick').firstChild.style.transform=''}
 delete prev[id]
}
addEventListener('pointerup',up);addEventListener('pointercancel',up)
let waiting=[],rest=0,total=0,bombs=[],rings=[],stains=[],throwWait=0,warning='',shake=0,spawned=0,bossKills=0,siren=0
function wave(n){
 supply(loot,houses,n)
 stage=n;waiting=plan(n);total=waiting.length;spawned=0;rest=0;spawnIn=0;warning='';field(p)
 for(let i=0;i<min(total,3);i++)if(!spawn())break
 spawnIn=.73
 note('Волна '+n+' · Целей '+total,1.4)
}
function spawn(){
 const focus=friend&&(p.hp<=0||friend.hp>0&&spawned%2)?friend:p
 field(focus)
 const t=waiting[0],where=spawnPoint(focus,enemies,t,r,stage===1?[0,-.43,.46][spawned]:null)
 if(!where||team().some(v=>v.hp>0&&hypot(v.x-where.x,v.z-where.z)<4))return false
 waiting.shift();spawned++
 const power=stats(t,stage)
 enemies.push({id:spawned,...where,...power,max:power.hp,type:t,y:t===1?3.2:0,phase:r()*6.28,wait:t>2?1.5:1.2+r(),blink:0,state:'walk',time:0,cycle:0,aim:0,swing:0})
 return true
}
function finishWave(){
 rest=5;bullets=[];rings=[];bombs=[]
 if(friend){
  for(let v of team())if(v.hp<=0){
   const other=v===hero?friend:hero
   Object.assign(v,{x:other.x,z:other.z,y:0,vy:0,kx:0,kz:0,hp:ceil(v.max*.5),immune:2,sync:v.sync+1})
  }
  gear.ammo.forEach((a,i)=>{a[1]=max(a[1],min(guns[i].mag*8,a[1]+guns[i].mag*(1+floor(stage/12))))})
 }
 ammo.forEach((a,i)=>{a[1]=max(a[1],min(guns[i].mag*8,a[1]+guns[i].mag*(1+floor(stage/12))))})
 play(410,.27,.08,'triangle',880)
 if(stage%2===1||stage%10===0)upgrade()
 else note('Волна пройдена · Боезапас пополнен',1.7)
}
function cycle(dt){
 if(rest>0){
  rest=max(0,rest-dt)
  if(rest<=0){wave(stage+1);return}
  if((stage+1)%10===0){
   let bosses=plan(stage+1).filter(t=>t>=3)
   warning=bosses.map(t=>names[t]).join(' · ')
   if(siren<=0){play(320,.52,.07,'sawtooth',640);siren=1.1}
  }
  return
 }
 if(waiting.length&&(spawnIn-=dt)<=0&&enemies.length<min(32,6+stage)){
  spawnIn=spawn()?max(.22,.83-stage*.031):.2
 }
}
function crunch(ms=.12,g=.12,low=600){
 if(!sound||!ac)return
 const a=ac.createBuffer(1,Math.round(ac.sampleRate*ms),ac.sampleRate),v=a.getChannelData(0)
 for(let i=0;i<v.length;i++)v[i]=(r()*2-1)*g*(1-i/v.length)**2
 const src=ac.createBufferSource(),f=ac.createBiquadFilter()
 f.type='lowpass';f.frequency.value=low;src.buffer=a;src.connect(f);f.connect(ac.destination);src.start()
}
function burst(x,y,z,k,n){
 for(let i=0;i<n;i++)particles.push({x,y,z,vx:(r()-.5)*6,vy:r()*4,vz:(r()-.5)*6,k,life:.14+r()*.36})
}
function harm(amount,v=p){
 const p=v
 if(p.immune>0||p.hp<=0)return false
 let spent=min(amount,p.armor)
 p.armor-=spent;p.hp=max(0,p.hp-(amount-spent));p.immune=.38;if(v===hero)hurt=.42
 shake=.12;play(spent?420:113,.22,.14,'sawtooth',42);crunch(.23,.32,spent?3500:620)
 return true
}
function kill(e,byGuest){
 enemies.splice(enemies.indexOf(e),1);kills++
 let t=e.type,value=[100,175,300,1500,1500,1500,1500][t]
 if(t>2)bossKills++
 points+=value;const v=byGuest?friend:hero;if(v.hp>0)v.hp=min(v.max,v.hp+v.vamp)
 note('+'+value+' · '+names[t],.82)
 burst(e.x,e.y+.75,e.z,t===1?6:4,t>2?30:11)
 if(t===1)crunch(.26,.29,1700)
 let chance=r()
 if(chance<.22){
  const k=chance<.046?2:chance<.109?0:1
  if((k!==0||loot.filter(o=>o.k===0).length<4)&&(k!==2||team().some(v=>v.grenades<4)))loot.push({x:e.x,z:e.z,k,life:30})
 }
 play(t>2?220:760,t>2?.6:.14,.065,'triangle',t>2?800:190)
}
function strike(e,damage,x,y,z,head=false,byGuest=false){
 if(!enemies.includes(e))return
 e.hp-=damage*(head?1.65:1);e.blink=.11;if(byGuest)room.hits=(room.hits||0)+1;else hit=.15
 if(e.type===1){burst(x,y,z,0,7);play(1300,.07,.044,'square',550)}
 else{
  burst(x,y,z,4,7);burst(x,y,z,5,5)
  crunch(.125,.45,1100);play(head?285:185,.09,.098,'triangle',57)
  stains.push({x:e.x+(r()-.5)*.53,z:e.z+(r()-.5)*.53,life:16,k:floor(r()*3),angle:r()*6.28,size:.75+r()*.83})
  if(stains.length>52)stains.shift()
 }
 if(e.hp<=0)kill(e,byGuest)
}
function toss(){
 if(guest()){
  if(p.grenades&&throwWait<=0&&p.hp>0){room.actions.grenade++;throwWait=.65;play(640,.14);room.link.wake()}
  return
 }
 if(mode!=='play'||throwWait>0||p.hp<=0)return
 if(!p.grenades){note('Нет гранат');return}
 p.grenades--;throwWait=.65
 const v=clamp(p.pitch+.31,-.8,1.25),s=14*cos(v)
 bombs.push({damage:p.damage,byGuest:p===friend,x:p.x,y:p.y+1.46,z:p.z,vx:sin(p.yaw)*s,vz:cos(p.yaw)*s,vy:sin(v)*14,life:1.21})
 play(640,.14,.045,'square',116);crunch(.15,.1,3000)
}
function grenadeTick(q,dt){
 let dx=q.vx*dt,dz=q.vz*dt
 if(blocked(q.x+dx,q.z,.13,q.y))q.vx*=-.41;else q.x+=dx
 if(blocked(q.x,q.z+dz,.13,q.y))q.vz*=-.41;else q.z+=dz
 q.vy-=18*dt;q.y+=q.vy*dt
 if(q.y<.23){q.y=.23;q.vy=abs(q.vy)*.28;q.vx*=.52;q.vz*=.52}
 if(q.y>5.26&&houses.some(o=>abs(o.x-q.x)<o.w&&abs(o.z-q.z)<o.d)){q.y=5.26;q.vy*=-.58}
 if((q.life-=dt)>0&&!enemies.some(e=>hypot(q.x-e.x,q.y-e.y-(e.type===1?0:scale[e.type]),q.z-e.z)<.86))return true
 burst(q.x,q.y,q.z,6,28);burst(q.x,q.y,q.z,7,18)
 play(148,.58,.32,'sawtooth',24);crunch(.57,.72,1340);shake=.28
 for(let e of [...enemies]){
  const y=e.y+(e.type===1?0:1),d=hypot(e.x-q.x,e.z-q.z,y-q.y)
  if(d<6.5&&clear(q.x,q.z,e.x,e.z,.01,q.y,y))strike(e,(470-51*d)*Math.sqrt(q.damage),e.x,y,e.z,false,q.byGuest)
 }
 return false
}
function collect(o,dt){
 const inside=hypot(o.x-p.x,o.z-p.z)<1.72&&clear(o.x,o.z,p.x,p.z,.1)
 if(inside&&(o.k===1||o.k===0&&p.hp<p.max||o.k===2&&p.grenades<4)){
  if(o.k===1){if(ammo.every((a,i)=>a[1]>=guns[i].mag*8))return (o.life-=dt)>0;ammo.forEach((a,i)=>a[1]=max(a[1],min(guns[i].mag*8,a[1]+guns[i].mag)));note('+1 магазин для каждого оружия')}
  else if(o.k===2){p.grenades++;note('+1 граната')}
  else{const heal=min(22,p.max-p.hp);p.hp+=heal;note('+'+heal+' HP')}
  play(460,.13,.045,'triangle',900);return false
 }
 return o.home!=null||(o.life-=dt)>0
}
// Bound hit compensation to 220 ms. Geometry still blocks projectiles.
function pastPosition(e,time){
 const path=e.history
 if(!path?.length||time>=path[path.length-1].t)return e
 let i=path.length-1
 while(i>0&&path[i].t>time)i--
 return path[i]
}
function updateBullet(b,dt){
 if(b.stone)return stoneTick(b,dt)
 b.age+=dt
 const steps=ceil(hypot(b.vx,b.vy,b.vz)*dt/.21)
 const rewind=b.delay>0?enemies.map(e=>pastPosition(e,elapsed-b.delay)):null
 for(let j=0;j<steps;j++){
  b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;b.z+=b.vz*dt/steps
  if(b.y<0||b.y>22||blocked(b.x,b.z,0,b.y)){
   burst(b.x,b.y,b.z,2,3);return false
  }
  if(b.enemy){
   for(const v of team())if(v.hp>0&&abs(b.y-v.y-.9)<1&&hypot(b.x-v.x,b.z-v.z)<(b.water?.62:.53)){harm(b.damage,v);return false}
   continue
  }
  for(let i=0;i<enemies.length;i++){
   const e=enemies[i],at=rewind?.[i]||e
   const t=e.type,fly=t===1,h=scale[t]*(t>=3?2.64:1.99)
   if((fly?abs(b.y-at.y)>.58:b.y<at.y||b.y>at.y+h)||hypot(b.x-at.x,b.z-at.z)>(fly?.9:t===3?1.46:t===6?1.35:scale[t]*.56))continue
   strike(e,b.damage,b.x,b.y,b.z,!fly&&b.y-at.y>h*.73,b.byGuest)
   return false
  }
 }
 return b.age<5
}

function area(x,z,rad,damage,push=false){
 for(const v of team()){
  const d=hypot(v.x-x,v.z-z)
  if(d>rad||!clear(x,z,v.x,v.z,.03,.8,1+v.y))continue
  if(harm(damage,v)&&push){
   const a=d>.01?atan2(v.x-x,v.z-z):v.yaw+PI
   v.kx=sin(a)*22;v.kz=cos(a)*22;v.vy=6;v.sync++
  }
 }
}
function stoneTick(b,dt){
 const n=ceil(dt*32)
 for(let i=0;i<n;i++){
  b.age+=dt/n
  const v=min(1,b.age/b.duration)
  b.x=b.x0+(b.tx-b.x0)*v;b.z=b.z0+(b.tz-b.z0)*v
  b.y=3.56*(1-v)+.42+10*v*(1-v)
  if(v>=1||blocked(b.x,b.z,.22,b.y)){
   burst(b.x,b.y,b.z,2,29);crunch(.4,.48);shake=.18
   area(b.x,b.z,blast,b.damage)
   return false
  }
 }
 return true
}
function shootAt(e,y,speed,damage,water=false){
 const dx=e.tx-e.x,dz=e.tz-e.z,dy=e.ty-y,k=speed/max(.1,hypot(dx,dy,dz))
 bullets.push({x:e.x,y,z:e.z,vx:dx*k,vy:dy*k,vz:dz*k,age:0,enemy:true,damage,water,angle:e.aim})
}
function aimAt(e,a){
 e.aim=a;e.tx=p.x;e.tz=p.z;e.ty=p.y+1
}
function bossTick(e,dt,d,a,visible){
 const t=e.type
 e.time-=dt
 if(e.state==='dashWarn'){
  if(e.time<=0){e.state='dash';e.time=.59;play(220,.43,.16,'sawtooth',55);crunch(.45,.3)}
  return
 }
 if(e.state==='dash'){
  if(d<2&&visible){harm(e.power+9);e.time=0}
  let x=sin(e.aim)*dt*19,z=cos(e.aim)*dt*19
  if(blocked(e.x+x,e.z+z,radius[t]))e.time=0
  else{e.x+=x;e.z+=z}
  if(e.time<=0){
   e.state='lift';e.time=1.35;aimAt(e,a);crunch(.45,.44)
   burst(e.x+sin(a),.25,e.z+cos(a),2,20);note('Глыба · Выйди из круга!',1.42)
  }
  return
 }
 if(e.state==='lift'){
  if(e.time>.72)aimAt(e,a)
  if(e.time<=0){
   const x=e.x+sin(e.aim)*1.16,z=e.z+cos(e.aim)*1.16
   bullets.push({stone:true,x,z,y:3.98,x0:x,z0:z,tx:e.tx,tz:e.tz,duration:clamp(d/14,.51,1.27),age:0,damage:e.power+5})
   play(182,.39,.13,'sawtooth',47);e.state='recover';e.time=.91;e.wait=2.5
  }
  return
 }
 if(e.state==='jetWarn'||e.state==='jet'){
  if(e.state==='jetWarn'){
   if(e.time<=0){e.state='jet';e.time=.66;e.next=0;crunch(.7,.24,4500)}
  }else{
   if((e.next-=dt)<=0){shootAt(e,1.58,16,ceil(e.power*.48),true);e.next+=.048}
   if(e.time<=0){e.state='recover';e.time=.65;e.wait=1.4}
  }
  return
 }
 if(e.state==='leap'){
  const f=clamp(1-e.time/1.15,0,1),v=max(0,(f-.22)/.78)
  e.y=sin(v*PI)*3.69;e.x=e.fromX+(e.tx-e.fromX)*v;e.z=e.fromZ+(e.tz-e.fromZ)*v
  if(e.time<=0){
   e.y=0;area(e.x,e.z,landing,e.power,true);burst(e.x,.28,e.z,2,32)
   play(135,.52,.24,'sawtooth',24);crunch(.44,.57);shake=.25
   e.state='recover';e.time=.83;e.wait=2.14
  }
  return
 }
 if(e.state==='swing'){
  if(e.time<=0){
   e.swing=.31
   for(const v of team()){
    let x=v.x-e.x,z=v.z-e.z
    if(hypot(x,z)<(t===4?sweep:2.72)&&cos(atan2(x,z)-e.aim)>.03&&clear(e.x,e.z,v.x,v.z,.04,1,1+v.y))harm(e.power,v)
   }
   play(t===4?820:145,.25,.103,t===4?'triangle':'sawtooth',68);crunch(.21,.28,t===4?2900:620)
   e.state='recover';e.time=t===4?.57:.4;e.wait=1.3
  }
  return
 }
 if(e.state==='recover'){if(e.time<=0)e.state='walk';return}
 if(e.state==='jump'){
  const phase=clamp(1-e.time/.95,0,1)
  e.y=sin(phase*PI)*1.36
  if(e.time>0){
   if(phase<.56&&d>3.5)steer(e,p,dt,2.3)
   if(phase<.59&&e.cycle!==2)e.aim=a
   return
  }
  e.y=0;e.state='recover';e.time=.52
  let high=e.cycle===2
  rings.push({x:e.x,z:e.z,radius:0,high,angle:e.aim,hit:0,power:e.power+(high?10:0)})
  play(high?95:142,.5,.21,'sawtooth',24);crunch(.36,.52,950);shake=.21
  e.cycle=(e.cycle+1)%3;e.wait=e.cycle===0?2.8:1.38
  return
 }
 if(t===6){
  if(e.wait<=0&&visible&&d<16){
   e.state='leap';e.time=1.15;e.aim=a;e.fromX=e.x;e.fromZ=e.z
   let reach=min(13,d)
   while(reach>.1&&(blocked(e.x+sin(a)*reach,e.z+cos(a)*reach,radius[t])||!clear(e.x,e.z,e.x+sin(a)*reach,e.z+cos(a)*reach,radius[t])))reach-=.1
   reach=max(0,reach)
   e.tx=e.x+sin(a)*reach;e.tz=e.z+cos(a)*reach
   note('Бали · Выйди из круга!',1.1);play(160,.5,.12,'triangle',550)
  }else if(d>2||!visible)steer(e,p,dt,1.23)
  return
 }
 if(t===4){
  e.water=(e.water??3.7)-dt
  if(e.water<=0&&visible&&d<19){
   e.state='jetWarn';aimAt(e,a);e.time=.83;e.water=5.1+r()*2.7
   note('Струя · Шаг в сторону!',.92);play(360,.54,.08,'triangle',950);return
  }
 }
 if(t===5){
  if(d<15&&visible&&e.wait<=0){
   e.state='jump';e.time=.95;e.aim=a
   note(e.cycle===2?'Высокая волна · Встань в зелёный сектор':'Топот '+(e.cycle+1)+' / 3 · Прыгай!',1.45)
   play(175,.39,.117,'square',e.cycle===2?730:350)
  }else if(d>2.5||!visible)steer(e,p,dt,1.48)
  return
 }
 if(t===3&&d<=16&&visible&&e.wait<=0&&clear(e.x,e.z,p.x,p.z,radius[t])){
  e.state='dashWarn';e.aim=a;e.time=.81
  play(87,.6,.11,'sawtooth',310);note('Рывок · Уходи в сторону!',.85)
 }else if(d<(t===4?3.42:2.2)&&visible){
  e.state='swing';e.time=t===4?clamp((sweep-d)/5.7+.24,.45,.79):.33;e.aim=a
  if(t===4)play(495,e.time,.12,'triangle',1140)
  play(t===4?460:85,.25,.07,'triangle',275)
 }else steer(e,p,dt,t===4&&d>3.6?1.59:1)
}
function enemyTick(e,dt){
 const dx=p.x-e.x,dz=p.z-e.z,d=hypot(dx,dz)||.001,t=e.type,a=atan2(dx,dz)
 e.wait-=dt;e.blink-=dt;e.swing=max(0,e.swing-dt)
 let visible=d<26&&clear(e.x,e.z,p.x,p.z,.04,t===1?e.y:1,1+p.y)
 if(t>2){bossTick(e,dt,d,a,visible);return}
 if(t===2){
  if(e.state==='aim'){
   e.time-=dt
   if(e.time<=0){
    shootAt(e,1.14,11.6+min(3,stage*.12),e.power)
    e.state='walk';e.wait=1.32+r()*.44;e.swing=.16
    play(510,.21,.071,'sawtooth',88)
   }
   return
  }
  if(!visible||d>11)steer(e,p,dt)
  else{
   const strafe=sin(e.phase+elapsed*1.7)*1.82,back=d<5?-2.4:0
   move(e,dt*(dx*back+dz*strafe)/d,dt*(dz*back-dx*strafe)/d,.42)
  }
  if(visible&&d<17&&e.wait<=0){
   aimAt(e,a);e.state='aim';e.time=.87
   play(600,.14,.04,'triangle',900)
  }
  return
 }
 if(t===1){
  e.y=3.14+.43*sin(elapsed*1.8+e.phase)
  if(!visible||d>9.4)steer(e,p,dt)
  else{
   const dir=d<5?-1:0,drift=sin(elapsed*.9+e.phase)*1.8
   move(e,dt*(dx/d*dir*e.speed+dz/d*drift),dt*(dz/d*dir*e.speed-dx/d*drift),.49)
  }
  if(e.wait<=0&&visible&&d<20){
   const dy=p.y+1-e.y,spd=(8.3+min(7,stage*.48))/hypot(d,dy)
   bullets.push({x:e.x,z:e.z,y:e.y,vx:dx*spd,vy:dy*spd,vz:dz*spd,age:0,enemy:true,damage:e.power})
   e.wait=max(1.13,2.35-stage*.086);play(690,.23,.037,'sawtooth',170)
  }
 }else if(d<(t===2?1.85:1.48)&&visible){
  if(e.wait<=0&&p.y<.9){harm(e.power);e.wait=t===2?1.43:1.08;e.swing=.24}
 }else steer(e,p,dt)
}
function advance(dt){
 field(p);cycle(dt)
 for(let e of enemies){
  if(friend&&(hero.hp<=0||friend.hp>0&&hypot(e.x-friend.x,e.z-friend.z)<hypot(e.x-hero.x,e.z-hero.z)))p=friend
  if(friend){
   field(p)
   const h=e.history??=[]
   if(!h.length||elapsed-h[h.length-1].t>=.015)h.push({x:e.x,y:e.y,z:e.z,t:elapsed})
   if(h.length>20)h.shift()
  }
  enemyTick(e,dt)
  if(e.type!==1&&e.state==='walk'){
   const a=e.x-p.x,b=e.z-p.z,d=hypot(a,b),minD=radius[e.type]+.86
   if(d>0&&d<minD)move(e,a*(minD-d)/d,b*(minD-d)/d,radius[e.type])
  }
  p=hero
  if(e.state!=='walk')continue
  for(let o of enemies){
   if(o===e||(o.type===1)!==(e.type===1))continue
   let a=e.x-o.x,b=e.z-o.z,d=hypot(a,b),gap=radius[e.type]+radius[o.type]+.44
   if(d<gap&&d>.001)move(e,a*(gap-d)*.38/d,b*(gap-d)*.38/d,radius[e.type])
  }
 }
 if(team().every(v=>v.hp<=0)){over();return}
 bullets=bullets.filter(b=>updateBullet(b,dt))
 bombs=bombs.filter(q=>grenadeTick(q,dt))
 rings=rings.filter(q=>{
  q.radius+=dt*(q.high?9:7.7)
  team().forEach((v,i)=>{
   if(!(q.hit&(1<<i))&&shockHit(q,v)){harm(q.power,v);q.hit|=1<<i}
  })
  return q.radius<20
 })
 if(team().every(v=>v.hp<=0)){over();return}
 particles=particles.filter(q=>{q.x+=dt*q.vx;q.y+=dt*q.vy;q.z+=dt*q.vz;q.vy-=12*dt;q.life-=dt;return q.life>0&&q.y>0})
 loot=loot.filter(o=>hero.hp<=0?(o.home!=null||(o.life-=dt)>0):collect(o,dt))
 if(friend&&friend.hp>0)asPartner(()=>{loot=loot.filter(o=>collect(o,0))})
 stains=stains.filter(q=>(q.life-=dt)>0)
 if(!rest&&!enemies.length&&!waiting.length)finishWave()
}
function fire(){
 const g=guns[slot],a=ammo[slot]
 if(!a[0]){reload();cool=.28;return}
 a[0]--;cool=g.delay/p.rate;kick=1;bang()
 const delay=p===friend?clamp(room.viewDelay||0,0,.22):0
 let u=p.yaw,v=p.pitch
 if(p===friend?room.peer.touch:touch){
  let best=.21
  for(const live of enemies){
   const e=delay?{...live,...pastPosition(live,elapsed-delay)}:live
   const x=e.x-p.x,z=e.z-p.z,d=hypot(x,z),dy=atan2(e.y+(e.type===1?0:e.type>=3?2.1:e.type===2?1.65:1.29)-p.y-1.55,d)-p.pitch
   const ang=atan2(x,z)-p.yaw,dx=atan2(sin(ang),cos(ang)),dif=hypot(dx,dy)
   if(dif<best&&clear(p.x,p.z,e.x,e.z,0,1.55+p.y,e.y+(e.type===1?0:1.45))){best=dif;u=p.yaw+dx;v=p.pitch+dy}
  }
 }
 let speed=min(220,g.spd*p.velocity)
 bullets.push({x:p.x,y:p.y+1.55,z:p.z,vx:sin(u)*cos(v)*speed,vz:cos(u)*cos(v)*speed,vy:sin(v)*speed,damage:g.damage*p.damage,age:0,enemy:false,delay,byGuest:p===friend,angle:u})
}
function localMotion(dt){
 if(p.hp<=0)return
 let right=ax+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),forward=az+(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)
 if(keys.has('ArrowLeft'))p.yaw-=dt*2;if(keys.has('ArrowRight'))p.yaw+=dt*2
 let speed=p.speed*dt/max(1,hypot(right,forward))
 move(p,(cos(p.yaw)*right+sin(p.yaw)*forward)*speed,(cos(p.yaw)*forward-sin(p.yaw)*right)*speed,.34)
 if(abs(p.kx)+abs(p.kz)>.01){
  move(p,p.kx*dt,p.kz*dt,.34);p.kx*=Math.exp(-4*dt);p.kz*=Math.exp(-4*dt)
 }
 p.vy-=dt*17;p.y=max(0,p.y+p.vy*dt);if(p.y===0)p.vy=0
 bob+=speed*hypot(right,forward)*1.95
}
function tick(dt){
 elapsed+=dt;shake=max(0,shake-dt);siren-=dt
 localMotion(dt)
 hurt=max(0,hurt-dt);hit-=dt;info-=dt
 if(guest()){predict(dt);return}
 weaponTick(dt)
 if(friend)asPartner(()=>{
  if(performance.now()-room.lastRemote>550)trigger=false
  weaponTick(dt)
 })
 advance(dt)
}
function predict(dt){
 kick=max(0,kick-dt*8);cool-=dt;throwWait-=dt;weaponDelay=max(0,weaponDelay-dt)
 reloading=max(0,reloading-dt)
 if((trigger||room.flash)&&p.hp>0&&!reloading&&cool<=0&&ammo[slot][0]>0){
  kick=1;bang();cool=guns[slot].delay/p.rate
 }
 room.flash=false
 if(performance.now()-room.lastRemote>145)return
 for(const v of [friend,...enemies]){
  if(!v.smooth)continue
  const f=1-Math.exp(-dt/v.smooth)
  for(const k of ['x','y','z']){
   v.goal[k]+=v.vel[k]*dt
   v[k]+=(v.goal[k]-v[k])*f
  }
  if(v.time>0)v.time=max(0,v.time-dt)
  if(v.blink>0)v.blink=max(0,v.blink-dt)
 }
 for(const b of [...bullets,...bombs,...particles]){
  if(b.stone){
   b.age+=dt
   const f=min(1,b.age/b.duration)
   b.x=b.x0+(b.tx-b.x0)*f;b.z=b.z0+(b.tz-b.z0)*f;b.y=3.56*(1-f)+.42+10*f*(1-f)
  }else{
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
   if(b.life!=null)b.life=max(0,b.life-dt)
  }
 }
 for(const ring of rings)ring.radius+=dt*(ring.high?9:7.7)
}
function smoothActor(v,old,interval){
 if(!old||interval<=0||interval>.36||hypot(v.x-old.x,v.z-old.z)>5)return v
 const raw={x:v.x,y:v.y,z:v.z},goal={...raw},vel={}
 for(const k of ['x','y','z']){
  vel[k]=clamp((v[k]-(old.raw||old)[k])/interval,-20,20)
  v[k]=old[k]
 }
 return Object.assign(v,{raw,goal,vel,smooth:clamp(interval*.44,.016,.05)})
}
function weaponTick(dt){
 if(p.hp<=0)return
 throwWait-=dt;kick=max(0,kick-dt*8);cool-=dt;weaponDelay=max(0,weaponDelay-dt);p.immune-=dt
 if(reloading>0){
  reloading=max(0,reloading-dt)
  if(reloading===0){let a=ammo[slot],n=min(a[1],guns[slot].mag-a[0]);a[1]-=n;a[0]+=n;play(380)}
 }
 if(ammo.every(a=>a[0]+a[1]===0)){
  p.reserve+=dt
  if(p.reserve>=5){ammo[3][1]=guns[3].mag;swap(3);reload();note('Аварийный магазин · Искра-9');p.reserve=0}
 }else p.reserve=0
 if(!reloading&&cool<=0){
  if((trigger||queued)&&mode==='play'){fire();queued=false}
  else if(!ammo[slot][0]&&ammo[slot][1])reload()
 }
}
const put=(id,s)=>{if($(id)._value!==s){$(id)._value=s;$(id).innerHTML=s}}
function drawActor(draw,e,u){
 const t=e.type,k=scale[t],arm=t===3?.881:t===4?.54:t===6?.93:.631
 if(e.state!=='walk'&&e.state!=='recover')u=e.aim
 draw(shadow,e.x,.07,e.z,u,k)
 if(t!==1){
  let stride=e.state==='walk'?sin(elapsed*10+e.phase)*.16*k:0
  for(let f of [-1,1])draw(leg,e.x+f*(cos(u)*.19*k+sin(u)*stride),e.y+max(0,f*stride*.36),e.z+f*(-sin(u)*.19*k+cos(u)*stride),u,k)
 }else for(let f of [-1,1])draw(rotor,e.x+f*.99*cos(u),e.y+.44,e.z-f*.99*sin(u),elapsed*25)
 if(e.state==='aim'||e.state==='jetWarn'||e.state==='jet'){
  draw(line,e.x,0,e.z,u,max(.3,hypot(e.tx-e.x,e.tz-e.z)),false,0,1)
  draw(telegraph,e.x+sin(u)*1.34,1.15,e.z+cos(u)*1.34,elapsed*8,.96+.46*sin(elapsed*25))
 }
 if(e.state==='swing'&&t===4)draw(sector,e.x,0,e.z,u,sweep,false,0,1)
 if(e.state==='leap')draw(target,e.tx,0,e.tz,u,landing,false,0,1)
 if(t<3){draw(bots[t],e.x,e.y+max(0,e.blink),e.z,u,k);return}
 const lifting=e.state==='lift',lift=clamp((1.35-e.time)/.88,0,1)
 const stoneY=.5+3.49*lift,stoneZ=1.54-.38*lift
 draw(champions[t-3],e.x,e.y+max(0,e.blink),e.z,u,k,false,lifting?-.34*(1-lift):0)
 if(lifting){
  draw(rock,e.x+sin(u)*stoneZ,stoneY,e.z+cos(u)*stoneZ,u)
  draw(target,e.tx,0,e.tz,u,blast,false,0,1)
 }
 for(let f of [-1,1]){
  const punch=f===1&&e.swing>0?sin(e.swing/.31*PI):0
  let ahead=.12+punch*.77+(e.state==='dash'?.4:0)
  const x=e.x+k*(cos(u)*arm*f+sin(u)*ahead),z=e.z+k*(-sin(u)*arm*f+cos(u)*ahead)
  let y=e.y+k*(1.48+.06*sin(elapsed*7+f)+(e.state==='swing'?.27:0)+punch*.12)
  if(lifting){
   const shoulderX=e.x+k*cos(u)*arm*f,shoulderZ=e.z-k*sin(u)*arm*f
   const handX=e.x+sin(u)*stoneZ+cos(u)*f*.84,handZ=e.z+cos(u)*stoneZ-sin(u)*f*.84
   const dx=handX-shoulderX,dz=handZ-shoulderZ,dy=stoneY-2.28
   draw(muscle,shoulderX,2.28,shoulderZ,atan2(dx,dz),1,false,atan2(dy,hypot(dx,dz))-PI/2,hypot(dx,dz,dy))
   draw(fist,handX,stoneY-.14,handZ,u)
  }else draw(arms[t-3],x,y,z,u,k)
  if(t===4&&f===1){
   const a=e.state==='swing'?1.1:e.swing>0?(e.swing/.31)*1.97-.96:.45
   draw(pipe,x+sin(u)*.42,y-.55,z+cos(u)*.42,u+a,1.45,false,e.state==='swing'?.69:e.swing>0?-.22:.33)
  }
 }
 if(e.state==='dashWarn')draw(stripe,e.x,0,e.z,e.aim,11.3,false,0,1)
 if(e.state==='jump'&&e.cycle===2)draw(safeZone,e.x,0,e.z,e.aim)
}
const map=$('radar').getContext('2d')
function radar(){
 map.clearRect(0,0,192,192)
 map.save();map.translate(96,96);map.rotate(-p.yaw)
 const dx=x=>(x-p.x)*4.25,dz=z=>(p.z-z)*4.25
 map.fillStyle='#9aa9bd'
 for(const o of obstacles)if(abs(o.x-p.x)<32&&abs(o.z-p.z)<32)map.fillRect(dx(o.x)-o.w*4.25,dz(o.z)-o.d*4.25,max(2,o.w*8.5),max(2,o.d*8.5))
 for(const o of loot){
  map.fillStyle=['#68ffc4','#ffdb42','#a8ed40'][o.k];map.fillRect(dx(o.x)-4,dz(o.z)-4,8,8)
  if(o.home!=null){
   const x=dx(o.x),z=dz(o.z),f=min(1,80/max(1,hypot(x,z)))
   map.fillRect(x*f-2,z*f-7,4,14);map.fillRect(x*f-7,z*f-2,14,4)
  }
 }
 for(const e of enemies){
  const x=dx(e.x),z=dz(e.z),f=min(1,85/(hypot(x,z)||1))
  map.fillStyle=e.type>=3?'#ffb739':e.type===1?'#fb81ef':'#ff4949'
  map.beginPath();map.arc(x*f,z*f,e.type>2?9:5,0,2*PI);map.fill()
 }
 if(friend){
  const x=dx(friend.x),z=dz(friend.z),f=min(1,83/max(1,hypot(x,z)))
  map.fillStyle='#3ffffa';map.fillRect(x*f-6,z*f-6,12,12)
 }
 map.restore();map.beginPath();map.moveTo(96,82);map.lineTo(86,106);map.lineTo(96,102);map.lineTo(106,106);map.closePath();map.fillStyle='white';map.fill()
}
function paint(){
 const {draw}=render
 render.begin(p.x,p.y+1.55,p.z,p.yaw,p.pitch+kick*.007+shake*sin(elapsed*80)*.044)
 render.background(d=>city(d,p))
 if(!houses.some(h=>abs(h.x-p.x)<h.w&&abs(h.z-p.z)<h.d))draw(rain,p.x,-(elapsed*7%3),p.z)
 if(friend&&friend.hp>0){
  const v=friend
  draw(shadow,v.x,.07,v.z)
  for(const sign of [-1,1])draw(leg,v.x+sign*cos(v.yaw)*.18,v.y,v.z-sign*sin(v.yaw)*.18,v.yaw)
  draw(allies[v.skin],v.x,v.y,v.z,v.yaw);draw(glow,v.x,v.y+2.21,v.z,elapsed*3,1.45)
 }
 for(let q of stains)draw(blood[q.k],q.x,.069,q.z,q.angle,q.size)
 for(let q of rings)draw(circles[+q.high],q.x,.07,q.z,q.angle,max(.1,q.radius),false,0,q.high?2.37:.48)
 let nearest=Infinity,angle=0
 for(let e of enemies){
  const dx=p.x-e.x,dz=p.z-e.z,u=atan2(dx,dz),d=hypot(dx,dz)
  if(d<nearest){nearest=d;angle=u+PI-p.yaw}
  if(d<62)drawActor(draw,e,e.state==='walk'&&friend&&friend.hp>0&&(p.hp<=0||hypot(friend.x-e.x,friend.z-e.z)<d)?atan2(friend.x-e.x,friend.z-e.z):u)
 }
 for(let q of loot){
  draw(shadow,q.x,.07,q.z,0,.61)
  draw(q.k===2?grenade:drops[q.k],q.x,.53+.1*sin(elapsed*4+q.x),q.z,elapsed*1.8)
  draw(glow,q.x,1.21+.1*sin(elapsed*4+q.x),q.z,elapsed*2,.57)
 }
 for(let b of bullets){
  if(b.stone){draw(rock,b.x,b.y,b.z,b.age*7,1,false,b.age*5);draw(target,b.tx,0,b.tz,0,blast,false,0,1);continue}
  if(b.water){draw(jet,b.x,b.y,b.z,b.angle);continue}
  draw(spark[b.enemy?3:0],b.x,b.y,b.z,b.angle||0,b.enemy?.32:.06)
  if(b.enemy)draw(spark[1],b.x,b.y,b.z,elapsed*8,.28)
 }
 for(let b of bombs){draw(grenade,b.x,b.y,b.z,elapsed*9,.89);draw(telegraph,b.x,b.y+.31,b.z,0,.47)}
 for(let q of particles)draw(spark[q.k],q.x,q.y,q.z,q.life*9,q.life*(q.k>5?.68:q.k>=4?.31:.22))
 render.weapon()
 const dip=sin(PI*reloading/guns[slot].load)*.35+weaponDelay*.9+max(0,throwWait-.37)
 let gx=min(.251,.21*innerWidth/innerHeight)+sin(bob)*.012,gy=-.285+abs(cos(bob))*.012-dip,gz=.61-kick*.065,rot=-.16,tilt=.08+kick*.043-dip*.68
 draw(weapons[p.skin][slot],gx,gy,gz,rot,1,true,tilt)
 if(kick>.54){
  let len=slot<2?.94:.37
  draw(flash,gx+sin(rot)*len,gy+sin(tilt)*len+.024,gz+cos(rot)*len,rot,1,true,tilt)
 }
 render.end()
 radar()
 const danger=enemies.find(e=>e.state==='swing'&&e.type===4&&hypot(p.x-e.x,p.z-e.z)<sweep&&cos(atan2(p.x-e.x,p.z-e.z)-e.aim)>.03)
 show('evade',!!danger)
 if(danger)$('evade').textContent='Выйди из зоны · '+max(.1,danger.time).toFixed(1)+' с'
 const a=ammo[slot]
 show('partner',!!friend);show('network',!!friend)
 if(friend){
  const status=(room.direct?'P2P':'Сервер')+(room.rtt!=null?' · '+Math.round(room.rtt)+' мс':'')
  if($('network').textContent!==status)$('network').textContent=status
 }
 if(friend)$('partner').textContent=p.hp<=0?'Вернёшься после волны':friend.nick+' · '+(friend.hp>0?ceil(friend.hp)+' HP':'выбыл')
 put('health','<div><em>♥</em> '+p.hp+' / '+p.max+'</div><div class="bar"><div style="width:'+p.hp/p.max*100+'%"></div></div><div class="blue">♦ '+p.armor+' / '+floor(p.max*1.5)+'</div><div class="bar"><div style="background:#44ceff;width:'+p.armor/(1.5*p.max)*100+'%"></div></div>')
 put('stats','<b>'+(rest?'Сбор · '+ceil(rest)+' с':'Волна '+stage+'　'+(total-waiting.length-enemies.length)+'/'+total)+'</b><br>'+(points+floor(elapsed)*5)+' очк.　'+clock(elapsed))
 put('ammo',guns[slot].name+'<br><b>'+(reloading?'Зарядка…':a[0]+' / '+a[1])+'</b>')
 put('amount',p.grenades+' / 4')
 $('toss').classList.toggle('empty',p.grenades===0||throwWait>0)
 let active=enemies.filter(e=>e.type>2)
 put('bossbar',active.map(e=>'<div>'+names[e.type]+' · '+ceil(e.hp)+'<div class="bar"><div style="width:'+max(0,e.hp/e.max)*100+'%"></div></div></div>').join(''))
 show('alarm',!!warning)
 if(warning){
  const t=plan(stage+1)[0]
  put('alarm','<span>⚠ УГРОЗА · УГРОЗА ⚠</span><strong>'+warning+'</strong><small>'+hints[t]+'</small>')
 }
 $('vignette').style.opacity=hurt*1.8
 $('ping').textContent=hit>0?'×':''
 $('threat').style.transform='rotate('+angle+'rad)'
 put('threat',nearest<12&&cos(angle)<.67?'<b></b>':'')
 show('message',info>0&&!warning)
}
function frame(now){
 if(mode==='play'&&(!guest()||stage)){
  let delta=clamp((now-last)*.001,0,.18);last=now
  while(delta>0&&mode==='play'){const step=min(.02,delta);tick(step);delta-=step}
  paint()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// The host simulates damage, AI, projectiles, loot and both inventories.
// The second client moves its camera locally and sends its pose and input.
let hero,friend=null,room=null,gear,skinIndex=get('skin',0)
const team=()=>friend?[hero,friend]:[hero],guest=()=>room?.side==='guest'
function asPartner(fn){
 const save=[p,ammo,slot,reloading,cool,throwWait,trigger,queued,kick,weaponDelay]
 p=friend
 ;({ammo,slot,reloading,cool,throwWait,trigger,queued,kick,weaponDelay}=gear)
 try{fn()}finally{
  Object.assign(gear,{ammo,slot,reloading,cool,throwWait,trigger,queued,kick,weaponDelay})
  ;[p,ammo,slot,reloading,cool,throwWait,trigger,queued,kick,weaponDelay]=save
 }
}
const skins=['Янтарь','Лёд','Яд','Тень'],colors=['#ff8326','#38eaff','#a8f537','#d093ff']
function skinCard(i){
 return '<button data-skin="'+i+'" style="--skin:'+colors[i]+'"><svg viewBox="0 0 60 50"><path fill="#121822" d="M2 49L7 38L18 32L14 15L23 4H37L46 15L42 32L53 38L58 49Z"/><path fill="var(--skin)" d="M5 46L9 39L18 36L24 47ZM55 46L51 39L42 36L36 47ZM16 16L24 6H36L44 16L38 13H22ZM18 19H42L37 24H23Z"/><path fill="#758da1" d="M24 27L30 24L36 27L33 35H27ZM16 24L21 27L22 34L18 31ZM44 24L39 27L38 34L42 31Z"/></svg>'+skins[i]+'</button>'
}
function choose(i){
 skinIndex=i;save('skin',i)
 document.querySelectorAll('[data-skin]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.skin===i?'true':'false'))
 $('suit').style.color=colors[i]
}
choose(skinIndex)
function showSkins(solo=false,code=''){
 if(!identify())return
 modal('<h2>'+(solo?'Скин':'Вдвоём')+'</h2><div class="skins">'+skins.map((_,i)=>skinCard(i)).join('')+'</div>'+(solo?'<button class="orange" id="ok">Готово</button>':'<p class="sub">На разных устройствах. Каждый выбирает своё улучшение. При прямом соединении напарник может видеть твой IP. Выбывший возвращается после волны. Топ-5 только для одиночных игр.</p><button id="create" class="orange">Создать комнату</button><div class="join"><input id="roomcode" aria-label="Код комнаты" placeholder="Код комнаты" maxLength="8" autocomplete="off"/><button id="join">Войти</button></div>'),menu)
 choose(skinIndex)
 document.querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{choose(+b.dataset.skin);play()})
 if(solo)return
 $('roomcode').value=code
 $('create').onclick=()=>connect('create')
 $('join').onclick=()=>connect('join',$('roomcode').value.trim().toUpperCase())
 $('roomcode').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
}
$('duo').onclick=()=>showSkins()
$('suit').onclick=()=>showSkins(true)
async function exchange(action,session,packet){
 const res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({action,code:session.code,key:session.key,packet},(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v),
  signal:AbortSignal.timeout(7000),keepalive:action==='leave'})
 if(!res.ok)throw Error(String(res.status))
 const data=await res.json()
 if(data.packet)data.packet=JSON.parse(data.packet)
 return data
}
function leaveRoom(){
 const old=room;room=null;old?.link?.close()
 if(old?.key)exchange('leave',old,{}).catch(()=>{})
}
function disconnect(msg){
 const done=mode==='dead'
 leaveRoom()
 if(!done){stop('menu');menu();toast(msg)}
}
function peerProfile(a){
 if(!a||typeof a.nick!=='string'||!/^[-\p{L}\p{N}_ .]{1,16}$/u.test(a.nick)||![0,1,2,3].includes(a.skin)||![0,1,2,3].includes(a.gun))throw Error('profile')
 return {nick:a.nick,skin:a.skin,gun:a.gun,touch:!!a.touch}
}
async function connect(action,code){
 if(action==='join'&&!/^[0-9A-F]{8}$/.test(code)){toast('Нужен код из 8 символов');return}
 if(action==='join'&&touch&&!document.fullscreenElement&&document.documentElement.requestFullscreen)
  document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})
 const session=room={code,side:action==='create'?'host':'guest',me:{nick:activeName,skin:skinIndex,gun:first,touch},actions:{reload:0,grenade:0,slot:first,shot:0},ack:{reload:0,grenade:0,shot:0}}
 modal('<h2>Подключение…</h2>',menu)
 try{
  const data=await exchange(action,session,{profile:session.me})
  if(room!==session)return
  session.code=data.code;session.key=data.key;session.last=performance.now()
  if(data.packet)session.peer=peerProfile(data.packet.profile)
  modal('<h2>Комната</h2><div class="big" id="code"></div><p id="who">Ждём второго игрока…</p><button class="orange" id="invite">Скопировать ссылку</button><button id="begin" hidden>Начать бой</button><button id="ok">Выйти</button>',menu)
  $('code').textContent=session.code
  $('invite').onclick=async()=>{
   const url=location.origin+'/?room='+session.code
   try{await navigator.clipboard.writeText(url);toast('Ссылка скопирована')}catch{prompt('Приглашение',url)}
  }
  $('begin').onclick=()=>{if(session.peer&&!guest()){hide();start()}}
  session.link=link(session,{
   snapshot:()=>packet(session),
   exchange:msg=>exchange(session.side,session,msg),
   active:()=>session.active&&mode==='play',
   peer:profile=>{session.peer=peerProfile(profile);lobby(session)},
   receive:s=>{
    if(guest())readState(session,s)
    else if(session.active)readInput(session,s)
   },
   lost:()=>disconnect('Напарник вышел или связь потеряна')
  })
  if(session.peer)lobby(session)
 }catch(err){if(room===session){leaveRoom();showSkins(false,code);toast(err.message==='409'?'Комната занята или закрыта':'Ошибка подключения. Попробуй ещё раз')}}
}
function lobby(q){
 if(q.active)return
 $('who').textContent=q.peer.nick+' · '+skins[q.peer.skin]+(guest()?' · Ждём старта':' · Готов')
 show('begin',!guest());show('invite',false)
}
function packet(q){
 const profile=q.me
 if(!q.active)return {profile}
 if(guest()){
  if(queued){q.actions.shot++;queued=false}
  const {x,y,z,vy,kx,kz,yaw,pitch,sync}=p
  const viewed=(q.simulation||0)+clamp((performance.now()-q.lastRemote)/1000,0,.145)
  return {profile,viewed,pick:q.pick,pose:{x,y,z,vy,kx,kz,yaw,pitch,sync},actions:q.actions,trigger:trigger&&mode==='play'}
 }
 const {x,y,z,yaw,hp}=hero
 const {ammo,slot,reloading,throwWait}=gear
 return {profile,mode,host:{x,y,z,yaw,hp},player:friend,gear:{ammo,slot,reloading,throwWait},
  ack:q.ack,hits:q.hits||0,cards:q.deal?.guest,picked:q.deal?.guestPick!=null,reward:q.reward,
  stage,total,remaining:waiting.length,points,kills,elapsed,rest,loot,rings,
  ...packScene(enemies,bullets,bombs,particles,stains),notice:info>0&&$('message').textContent!==q.hostReward?$('message').textContent:''}
}
function readInput(q,s){
 if(mode==='upgrade'){receiveChoice(q,s.pick);return}
 if(mode!=='play'||!s.pose||friend.hp<=0)return
 const {x,y,z,vy,kx,kz,yaw,pitch,sync}=s.pose,a=s.actions
 if(![x,y,z,vy,kx,kz,yaw,pitch].every(Number.isFinite)||max(abs(x),abs(z))>=84||abs(y)>3||abs(pitch)>1.23||!a)return
 if(![a.shot,a.grenade,a.reload].every(Number.isSafeInteger))return
 q.lastRemote=performance.now()
 if(Number.isFinite(s.viewed))q.viewDelay=clamp(elapsed-s.viewed,0,.22)
 if(sync===friend.sync){
  if(!blocked(x,z,.339)&&clear(friend.x,friend.z,x,z,.325)){
   Object.assign(friend,{x,y,z,vy,kx,kz,yaw,pitch})
   const last=q.prevPose
   if(last&&last.sync===sync&&s.t>last.t&&s.t-last.t<350){
    const dx=x-last.x,dz=z-last.z,lead=min(85,(q.rtt||0)*.5)/1000
    const f=lead*min(1000/(s.t-last.t),friend.speed/max(.01,hypot(dx,dz)))
    move(friend,dx*f,dz*f,.34)
   }
   q.prevPose={x,z,sync,t:s.t}
  }
  else friend.sync++
 }
 asPartner(()=>{
  if([0,1,2,3].includes(a.slot)&&a.slot!==slot)swap(a.slot)
  trigger=!!s.trigger
  if(a.shot>q.ack.shot)queued=true
  if(a.grenade>q.ack.grenade)toss()
  if(a.reload>q.ack.reload)reload()
  q.ack={shot:a.shot,grenade:a.grenade,reload:a.reload,slot:a.slot}
 })
}
function readState(q,s){
 if(!s.mode)return
 if(!q.active){hide();start()}
 if(mode==='dead')return
 const next=s.player,g=s.gear
 if(!next||!g||!Array.isArray(g.ammo)||g.ammo.length!==4||g.ammo.some(a=>!Array.isArray(a)||a.length!==2)||![0,1,2,3].includes(g.slot)||![next.hp,next.max,next.armor,next.grenades,s.points,s.kills,s.stage,s.total,s.elapsed,s.remaining,s.rest,...g.ammo.flat()].every(Number.isFinite))throw Error('state')
 if(next.hp<p.hp||next.armor<p.armor){hurt=.42;crunch(.17,.22)}
 if(s.hits>(q.hits||0)){hit=.15;q.hits=s.hits}
 for(const key of ['hp','max','damage','rate','speed','vamp','armor','grenades','velocity'])p[key]=next[key]
 if(next.sync!==p.sync)Object.assign(p,{sync:next.sync,x:next.x,y:next.y,z:next.z,kx:next.kx,kz:next.kz,vy:next.vy})
 const oldStage=stage,interval=s.elapsed-(q.simulation??s.elapsed)
 q.simulation=s.elapsed
 friend=smoothActor(s.host,friend,interval);friend.nick=q.peer.nick;friend.skin=q.peer.skin
 ammo=g.ammo
 if(g.slot===q.actions.slot&&s.ack?.reload===q.actions.reload)reloading=g.reloading
 if(s.ack?.grenade===q.actions.grenade)throwWait=g.throwWait
 const scene=unpackScene(s)
 ;({stage,total,points,kills,elapsed,rest,loot,rings}=s)
 ;({bullets,bombs,stains,particles}=scene)
 waiting={length:s.remaining}
 warning=rest&&(stage+1)%10===0?plan(stage+1).filter(t=>t>2).map(t=>names[t]).join(' · '):''
 if(s.notice&&!q.deal)note(String(s.notice).slice(0,90),.38)
 q.lastRemote=performance.now()
 const before=new Map(enemies.map(e=>[e.id,e]))
 enemies=scene.enemies.map(e=>smoothActor(e,oldStage===stage?before.get(e.id):null,interval))
 if(s.mode==='dead'){over();return}
 if(s.mode==='upgrade'){showDeal(q,s);return}
 if(q.deal){
  q.deal=q.pick=null
  if(s.reward)note(String(s.reward).slice(0,65))
 }
 if(s.mode==='paused'){
  if(mode!=='waiting'){
   stop('waiting')
   modal('<h2>Пауза</h2><p>Ведущий приостановил бой</p><button id="ok">Выйти из комнаты</button>',menu)
  }
 }else if(mode==='waiting'||mode==='upgrade')resume()
}
addEventListener('pagehide',leaveRoom)
const invitation=new URLSearchParams(location.search).get('room')
if(invitation&&/^[A-F0-9]{8}$/.test(invitation)){
 history.replaceState(null,'','/');showSkins(false,invitation)
}
