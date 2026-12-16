'use strict';
const $=id=>document.getElementById(id);
const game=$('game'), sky=$('sky'), c=sky.getContext('2d',{alpha:false});
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)), lerp=(a,b,t)=>a+(b-a)*t;
const number=n=>Math.round(n).toLocaleString('en-US');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='home', w=0,h=0,u=0,ratio=1,run,raf,lastFrame=0,best=0,muted=false,bestTime=0;
const keys=new Set();
let pointer=null, aim=null,drag=null;
const textures={};
for(const name of ['isles','cloud']){
  const img=new Image();
  img.src=name+'.png';
  textures[name]=img;
}
try{ best=Number(localStorage.getItem('skyrush-best-1'))||0;muted=localStorage.getItem('skyrush-muted')==='1'; }catch{}
try{bestTime=Number(localStorage.getItem('skyrush-race-time'))||0}catch{}
let audio,main,air,filter;
function startAudio(){
  if(muted)return;
  try{
    if(!audio){
      audio=new AudioContext();
      main=audio.createGain();main.gain.value=.45;main.connect(audio.destination);
      const n=audio.sampleRate*3,buffer=audio.createBuffer(1,n,audio.sampleRate),d=buffer.getChannelData(0);
      for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
      const wind=audio.createBufferSource();wind.buffer=buffer;wind.loop=true;
      air=audio.createGain();air.gain.value=0;
      filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=900;
      wind.connect(filter);filter.connect(air);air.connect(main);wind.start();
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function tone(hz,len=.2,vol=.16,delay=0,end=hz,type='sine'){
  if(!audio||!main||muted)return;
  let t=audio.currentTime+delay;
  const src=audio.createOscillator(),gain=audio.createGain();src.type=type;
  src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(end,t+len);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,t+len);
  src.connect(gain);gain.connect(main);src.start(t);src.stop(t+len+.01);
}
function wind(level,f=800){
  if(!audio||!air)return;
  air.gain.setTargetAtTime(level,audio.currentTime,.18);
  filter.frequency.setTargetAtTime(f,audio.currentTime,.18);
}
function icon(id,name,label){
  const btn=$(id);btn.querySelector('use').setAttribute('href','#i-'+name);
  btn.setAttribute('aria-label',label);btn.title=label;
}
function soundUI(){icon('sound',muted?'muted':'audio',muted?'Enable sound':'Mute sound')}
soundUI();
$('sound').onclick=()=>{
  muted=!muted;soundUI();
  try{localStorage.setItem('skyrush-muted',muted?'1':'0')}catch{}
  startAudio();
  if(main)main.gain.setTargetAtTime(muted?0:.45,audio.currentTime,.02);
  if(!muted){tone(680);if(mode==='play')wind(run.chute?.16:.45)}
};
const fullscreen=$('fullscreen');
if(!document.documentElement.requestFullscreen)fullscreen.hidden=true;
fullscreen.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{fullscreen.hidden=true}
};
document.addEventListener('fullscreenchange',()=>icon('fullscreen',document.fullscreenElement?'small':'full',document.fullscreenElement?'Exit full screen':'Full screen'));
function resize(){
  w=game.clientWidth;h=game.clientHeight;u=Math.min(w,h);
  ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3000000/(w*h)));
  sky.width=Math.round(w*ratio);sky.height=Math.round(h*ratio);
  c.setTransform(ratio,0,0,ratio,0,0);
  if(run&&mode!=='home'&&mode!=='help')render(run);
}
window.addEventListener('resize',resize);
function clearInput(){keys.clear();pointer=aim=drag=null}
function setMode(m){
  mode=m;game.dataset.mode=m;clearInput();
  const home=m==='home'||m==='help', play=m==='play',dialog=!play&&m!=='home';
  $('home').hidden=!home;$('home').inert=dialog;
  $('hud').hidden=!play;$('pause').hidden=!play;
  $('overlay').hidden=!dialog;
  document.querySelector('.tools').inert=dialog;
  $('sky').style.visibility=home?'hidden':'visible';
  cancelAnimationFrame(raf);
  if(!play){wind(0);$('notice').textContent=''}
  if(dialog){
    const help=m==='help',paused=m==='paused';
    $('instructions').hidden=!help;$('results').hidden=m!=='finish';$('retry').hidden=!paused;
    $('back').hidden=help;$('action').textContent=help?'Race':paused?'Resume':run.race?'Race again':'Jump again';
    $('soloBest').textContent=number(best);
    $('retry').textContent=run?.race?'Restart race':'Restart jump';
    $('close').setAttribute('aria-label',m==='finish'?'Main menu':'Close');
    if(help||paused){
      $('overline').textContent=help?'Azure Isles':'Sky Rush';
      $('heading').textContent=help?'How to play':'Paused';
    }
    document.querySelector('.panel').scrollTop=0;
    $('close').focus({preventScroll:true});
  }else if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function home(){
  const solo=run&&!run.race;
  setMode('home');run=null;game.dataset.race='no';
  $('bestLabel').textContent=solo?'Best score':'Best time';
  $('best').textContent=solo?number(best):bestTime?clock(bestTime):'Unranked';
}
function pause(){if(mode==='play')setMode('paused')}
function resume(){
  if(mode!=='paused')return;
  setMode('play');startAudio();lastFrame=performance.now();raf=requestAnimationFrame(frame);
}
function start(race=true){
  startAudio();setMode('play');
  const path=[[0,0],[.21,-.105],[.225,.17],[-.11,.22],[-.26,-.04],[-.08,-.22],[.19,-.1],[.08,.18],[-.23,.16],[-.235,-.165],[.04,-.22],[.275,.035],[.055,.23],[-.215,.1],[.055,-.15],[.29,.1],[.04,.205],[-.265,-.07],[.075,-.21],[.235,.19]];
  const rings=path.map(([x,y],i)=>({x,y,alt:37800-i*1800,r:.147-.036*i/19}));
  run={alt:40000,t:0,x:0,y:0,vx:0,vy:0,bank:0,pitch:0,score:0,streak:0,longest:0,hits:0,perfect:0,next:0,
    rings,fx:[],race,chute:false,canopy:0,manual:false,glide:0,landing:0,deployAlt:0,wx:0,wy:0,
    clouds:makeClouds(),dust:makeDust(),touchdown:0,ringPts:0};
  $('notice').className=''; $('notice').textContent='';$('deploy').hidden=true;
  $('racing').hidden=!race;game.dataset.race=race?'yes':'no';
  if(race)initRace(run);
  else{tone(300,.34,.15,0,610);tone(610,.37,.11,.14,910)}
  updateHud(run);lastFrame=performance.now();render(run);raf=requestAnimationFrame(frame);
}
function announce(message,white=false){
  const notice=$('notice');
  notice.classList.remove('show');void notice.offsetWidth;
  notice.textContent=message;notice.style.color=white?'#fff':'#ffe142';notice.classList.add('show');
}
function deploy(manual){
  const g=run;
  if(mode!=='play'||g.chute||g.alt>2700)return;
  g.chute=true;g.manual=manual;g.deployAlt=g.alt;g.glideDuration=manual?9.5:7;
  if(g.race)g.glideDuration=manual?7.5:9;
  clearInput();
  if(manual)g.score+=500;
  announce(manual?(g.race?'Chute open':'Chute open  +500'):'Reserve open',!manual);
  tone(150,.5,.5,0,45,'triangle');tone(430,.35,.15,.25,620);
  $('deploy').hidden=true;
}
function finish(g){
  if(g.race){raceResult(g);return}
  let record=g.score>best;
  if(record){best=g.score;try{localStorage.setItem('skyrush-best-1',best)}catch{}}
  $('overline').textContent=record?'New best score':'Azure Isles';
  $('heading').textContent=g.landing===1000?'Bullseye!':g.landing?'On target!':'Off target';
  const lines=[['Rings',g.hits+' / '+g.rings.length],['Perfect passes',g.perfect],['Best streak',g.longest],['Parachute',g.manual?'+500':'Reserve'],['Landing','+'+number(g.landing)]];
  $('results').innerHTML='<div class="total">'+number(g.score)+'</div>'+lines.map(([k,v])=>'<div class="stat"><span>'+k+'</span><b>'+v+'</b></div>').join('');
  setMode('finish');
  [392,494,587,784].forEach((f,i)=>tone(f,.45,.16,i*.1));
}
function updateHud(g){
  $('rings').textContent=g.hits+' / '+g.rings.length;
  $('score').textContent=number(g.score);$('alt').textContent=number(g.alt);
  $('combo').textContent=g.streak>1?'×'+Math.min(5,g.streak):'';
  $('phase').textContent=g.touchdown?'Touchdown':g.chute?'Glide':g.alt<=2700?'Deploy':g.count>0?'Get ready':g.nitro>0?'Nitro':'Freefall';
  document.querySelector('.track span').style.transform='scaleX('+clamp(g.alt/(g.chute?g.deployAlt:40000))+')';
  let msg='';
  const touch=matchMedia('(pointer:coarse)').matches;
  if(g.race){raceHud(g);msg=raceHint(g,touch)}
  else if(g.chute)msg=g.touchdown?'':g.glide<3?'Steer the marker onto the bullseye':'Hold your line against the wind';
  else if(g.alt<=2700)msg=touch?'Tap to deploy  •  +500':'Press Space to deploy  •  +500';
  else if(g.t<4.2)msg=touch?'Drag to steer through the rings':'Move your mouse or use WASD / arrow keys';
  else if(g.next===g.rings.length)msg='Get ready to open your parachute';
  if($('hint').textContent!==msg)$('hint').textContent=msg;
  $('deploy').hidden=g.chute||g.alt>2700;
}
function scoreRing(g,r){
  const dist=Math.hypot(g.x-r.x,g.y-r.y);
  const ok=dist<=r.r,centre=dist<=r.r*.48;
  if(ok){
    g.hits++;g.streak++;g.longest=Math.max(g.longest,g.streak);
    if(centre)g.perfect++;
    const value=(centre?150:100)*Math.min(5,g.streak);
    g.score+=value;g.ringPts+=value;
    if(!g.race)announce((centre?'Perfect  +':'+')+value,!centre);
    const f=[523,587,659,784,880][Math.min(4,g.streak-1)];
    tone(f,.3,.135);tone(f*1.5,.28,.105,.068);if(centre)tone(f*2,.29,.085,.12);
  }else{g.streak=0;announce('Missed',true);tone(235,.18,.09,0,145)}
  g.fx.push({x:r.x,y:r.y,r:r.r,age:0,ok});g.next++;
  if(g.race)raceRing(g,ok,centre);
}
function move(g,dt){
  const K=(...codes)=>codes.some(k=>keys.has(k))?1:0;
  let dx=K('KeyD','ArrowRight')-K('KeyA','ArrowLeft'),dy=K('KeyS','ArrowDown')-K('KeyW','ArrowUp');
  const max=g.chute?.335:g.nitro>0?.73:.59;
  if(g.lock>0&&g.rings[g.next]){
    const r=g.rings[g.next];
    const closing=Math.max(0,(g.alt-r.alt)/descentSpeed(g));
    const k=1-Math.exp(-dt*Math.max(6,4/Math.max(.024,closing)));
    g.vx=(r.x-g.x)*k/dt;g.vy=(r.y-g.y)*k/dt;
    dx=g.vx;dy=g.vy;
    aim=null;
  }else if(dx||dy){
    aim=null;const m=max/Math.hypot(dx,dy);dx*=m;dy*=m;
  }else if(aim){
    dx=(aim.x-g.x)*8;dy=(aim.y-g.y)*8;
    const m=Math.max(1,Math.hypot(dx,dy)/(max*1.33));dx/=m;dy/=m;
  }
  const accel=1-Math.exp(-dt*(g.chute?11:15));
  g.vx=lerp(g.vx,dx,accel);g.vy=lerp(g.vy,dy,accel);
  if(g.chute){
    const f=clamp(g.glide*1.3)*clamp((1-g.glide/g.glideDuration)*6);
    g.wx=f*(Math.cos(g.glide*1.28)*.080-.045);
    g.wy=f*(Math.sin(g.glide*1.73)*.065+.032);
  }
  const boundX=Math.min(.57,(w/u*.5-.10)/.82),boundY=Math.min(.51,(h/u*.5-.12)/.82);
  g.x=clamp(g.x+dt*(g.vx+g.wx),-boundX,boundX);
  g.y=clamp(g.y+dt*(g.vy+g.wy),-boundY,boundY);
  g.bank=lerp(g.bank,clamp(g.vx/max,-1,1),1-Math.exp(-dt*7.5));
  g.pitch=lerp(g.pitch,clamp(g.vy/max,-1,1),1-Math.exp(-dt*7.5));
}
function tick(g,dt){
  if(g.count>0){raceCountdown(g,dt);return}
  g.t+=dt;
  if(g.race)for(const p of g.bots)rivalStep(p,g.rings,dt);
  if(g.touchdown){
    g.touchdown+=dt;
    if(g.touchdown>1.45)finish(g);
    return;
  }
  move(g,dt);
  if(!g.chute){
    const speed=descentSpeed(g);
    g.alt=Math.max(0,g.alt-speed*dt);
    if(g.race){
      g.nitro=g.alt>FINISH_GATE?Math.max(0,g.nitro-dt):0;
      g.cool=Math.max(0,g.cool-dt);
    }
    const r=g.rings[g.next];
    if(r&&g.alt<=r.alt)scoreRing(g,r);
    if(g.alt<=850)deploy(false);
  }else{
    let p;
    if(g.race)p=canopyStep(g,dt);
    else{
      g.glide+=dt;
      g.canopy=clamp(g.glide/.74);
      p=clamp(g.glide/g.glideDuration);
      g.alt=g.deployAlt*(1-p)*(1-.32*p);
    }
    if(p===1){
      let d=Math.hypot(g.x,g.y)*.82;
      g.landing=d<.058?1000:d<.118?600:d<.18?300:0;
      g.score+=g.landing;g.touchdown=.001;
      announce(g.race?'Finished!':g.landing?'Landing  +'+number(g.landing):'Off target',!g.landing);
      tone(175,.35,.44,0,65,'triangle');
    }
  }
  for(const fx of g.fx)fx.age+=dt;
  g.fx=g.fx.filter(f=>f.age<.52);
}
function frame(now){
  if(mode!=='play')return;
  let dt=clamp((now-lastFrame)/1000,0,.09);lastFrame=now;
  for(let t=0;t<dt&&mode==='play';t+=1/90)tick(run,Math.min(1/90,dt-t));
  if(mode!=='play')return;
  wind(run.touchdown?.025:run.chute?.125:run.nitro>0?.55:.44*clamp(run.t*.7),run.chute?480:run.nitro>0?1720:830+Math.sin(run.t*2)*85+Math.abs(run.bank)*210);
  updateHud(run);render(run);raf=requestAnimationFrame(frame);
}
function closePanel(){if(mode==='paused')resume();else home()}
$('jump').onclick=()=>start(true);$('solo').onclick=()=>start(false);
$('help').onclick=()=>setMode('help');$('pause').onclick=pause;
$('close').onclick=closePanel;$('back').onclick=home;$('retry').onclick=()=>start(run.race);
$('action').onclick=()=>mode==='paused'?resume():start(run?.race??true);
for(const name of ['nitro','magnet'])$(name).onclick=()=>power(name);
$('deploy').onclick=()=>deploy(true);
$('overlay').onclick=e=>{if(e.target===$('overlay'))closePanel()};
window.addEventListener('blur',()=>{clearInput();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.code;
  if(k==='Escape'||k==='KeyP'){
    if(e.repeat)return;
    if(mode==='play')pause();else if(mode!=='home')closePanel();return;
  }
  if(k==='KeyM'&&(mode==='play'||mode==='home')&&!e.repeat){$('sound').click();return}
  if(mode==='play'&&run.race&&(k==='ShiftLeft'||k==='ShiftRight'||k==='KeyE')){
    if(!e.repeat)power(k==='KeyE'?'magnet':'nitro');
    return;
  }
  if(k==='Space'||k==='Enter'){
    if(document.activeElement.tagName==='BUTTON'&&mode!=='play')return;
    e.preventDefault();if(e.repeat)return;
    if(mode==='play')deploy(true);else if(mode==='home'||mode==='finish'||mode==='help')start(run?.race??true);else resume();
  }
  if(mode==='play'&&/^(Arrow|Key[WASD])/.test(k)){
    e.preventDefault();keys.add(k);aim=null;
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function mouse(e){aim={x:(e.clientX-w/2)/(u*.82),y:(e.clientY-h/2)/(u*.82)}}
sky.addEventListener('pointerdown',e=>{
  if(mode!=='play'||run.count>0||pointer!==null)return;
  if(e.pointerType==='mouse'){mouse(e);return}
  pointer=e.pointerId;sky.setPointerCapture(pointer);
  drag={x:e.clientX,y:e.clientY,originX:run.x,originY:run.y};
});
sky.addEventListener('pointermove',e=>{
  if(mode!=='play'||!run||run.touchdown||run.count>0||run.lock>0)return;
  if(e.pointerType==='mouse'){if((e.movementX||e.movementY)&&pointer===null)mouse(e);return}
  if(pointer!==e.pointerId||!drag)return;
  if(drag.recenter)drag={x:e.clientX,y:e.clientY,originX:run.x,originY:run.y};
  aim={x:drag.originX+(e.clientX-drag.x)*1.3/u,y:drag.originY+(e.clientY-drag.y)*1.3/u};
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])sky.addEventListener(event,e=>{
  if(pointer===e.pointerId)pointer=aim=drag=null;
});
resize();home();
