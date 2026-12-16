'use strict';
const TURBO=2.4, MAGNET_DELAY=12, FINISH_GATE=3300;
const RACERS=[
  {name:'Nova',color:'#4cfaef',suit:['#005077','#029997','#23eee2','#adfffa','#00acb4'],pace:1.002,skill:.9,lane:-1,opening:5},
  {name:'Blaze',color:'#ff718e',suit:['#8c153d','#e0254f','#ff5174','#ffbba5','#ff3462'],pace:.976,skill:.79,lane:1,opening:1.5},
  {name:'Lux',color:'#c79bff',suit:['#491696','#7340d8','#a275ff','#f4e4ff','#8437df'],pace:.939,skill:.64,lane:0,opening:8}
];
const places=['1st','2nd','3rd','4th'];
const clock=t=>{
  const cs=Math.floor(t*100),digits=n=>String(n).padStart(2,'0');
  return digits(Math.floor(cs/6000))+':'+digits(Math.floor(cs/100)%60)+'.'+digits(cs%100);
};
function initRace(g){
  Object.assign(g,{count:3,charge:4,nitro:0,lock:0,cool:0,used:0,name:'You',color:'#ffe331',finishTime:0});
  g.bots=RACERS.map((pilot,i)=>({
    ...pilot,t:0,alt:40000,x:pilot.lane*.34,y:pilot.lane?-.11:.27,bank:0,pitch:0,
    vx:0,vy:0,charge:4,next:0,nitro:0,boostAt:pilot.opening+Math.random()*1.5,
    precision:Array.from({length:20},()=>Math.random()),seed:Math.random()*TAU,
    rate:pilot.pace+(Math.random()-.5)*.021,deployAt:2580-Math.random()*540,
    chute:false,canopy:0,glide:0,finishTime:0,touchdown:0
  }));
  g.boardKey='';g.nextUi=0;
  $('racing').hidden=false;
  $('countdown').hidden=false;
  $('powers').hidden=false;
  $('game').dataset.race='yes';
  tone(398,.19,.15);
}
function power(key){
  const g=run;
  if(mode!=='play'||!g||!g.race||g.count>0||g.chute||g.alt<=FINISH_GATE)return;
  if(key==='nitro'&&g.charge===4&&g.nitro<=0){
    g.charge=0;g.nitro=TURBO;g.used++;
    tone(120,.55,.3,0,660,'triangle');tone(350,.55,.105,.1,1200);
    announce('Nitro!');
  }else if(key==='magnet'&&!g.lock&&g.cool<=0&&g.next<g.rings.length){
    g.lock=Math.min(2,g.rings.length-g.next);g.cool=MAGNET_DELAY;
    tone(880,.29,.12,0,420);tone(1320,.31,.11,.08,880);
    announce('Locked on',true);
  }
  g.nextUi=0;
}
function raceCountdown(g,dt){
  const before=Math.ceil(g.count);
  g.count=Math.max(0,g.count-dt);
  if(before!==Math.ceil(g.count)){
    if(g.count>0)tone(398,.19,.15);
    else {tone(792,.42,.18);tone(1188,.3,.11,.1);aim=null;g.nextUi=0}
  }
}
function descentSpeed(p){
  if(p.alt<=FINISH_GATE)return 620;
  return 875*clamp(.24+p.t*.46)*(p.nitro>0?1.65:1);
}
// All racers use the same glide rule. Losing the pad costs time as the canopy levels out.
function canopyStep(p,dt){
  const progress=p.glide/p.glideDuration;
  const miss=clamp((Math.hypot(p.x,p.y)*.82-.06)/.13);
  const penalty=1-.34*clamp((progress-.22)/.23)*miss;
  p.glide+=dt*penalty;
  p.canopy=clamp(p.glide/.74);
  const f=clamp(p.glide/p.glideDuration);
  p.alt=p.deployAlt*(1-f)*(1-.32*f);
  if(f===1)p.finishTime=p.t-(p.glide-p.glideDuration)/penalty;
  return f;
}
function chargeRing(p){
  p.charge=Math.min(4,p.charge+1);
}
// Each computer pilot chooses a line, sometimes misses a gate and refuels from their own passes.
function rivalStep(p,rings,dt){
  if(p.finishTime){p.touchdown+=dt;return}
  p.t+=dt;
  const r=rings[p.next],skill=p.precision[p.next]||0;
  const a=2.47*p.next+p.seed;
  let tx,ty;
  if(!p.chute&&r){
    const spread=r.r*(skill/p.skill);
    tx=r.x+spread*Math.cos(a);ty=r.y+spread*Math.sin(a);
  }else{
    tx=.056*Math.sin(p.seed+p.glide*.88);
    ty=.055*Math.cos(p.seed+p.glide*1.25);
  }
  const k=1-Math.exp(-dt*5);
  p.vx=lerp(p.vx,clamp((tx-p.x)*3,-.48,.48),k);
  p.vy=lerp(p.vy,clamp((ty-p.y)*3,-.48,.48),k);
  p.x+=dt*p.vx;p.y+=dt*p.vy;
  p.bank=p.vx*1.45;p.pitch=p.vy*1.45;
  if(p.chute){
    canopyStep(p,dt);
    return;
  }
  if(p.charge===4&&p.t>=p.boostAt&&p.alt>FINISH_GATE){
    p.nitro=TURBO;p.charge=0;
    p.boostAt=p.t+8.8+(1-p.skill)*14+Math.sin(p.t+p.seed)*1.3;
  }
  p.alt-=dt*descentSpeed(p)*(p.alt>FINISH_GATE?p.rate+.018*Math.sin(p.t*.86+p.seed):1);
  p.nitro=p.alt>FINISH_GATE?Math.max(0,p.nitro-dt):0;
  if(r&&p.alt<=r.alt){
    if(Math.hypot(p.x-r.x,p.y-r.y)<=r.r)chargeRing(p);
    p.next++;
  }
  if(p.alt<=p.deployAt){
    p.deployAlt=p.alt;p.glideDuration=7.5;p.chute=true;
  }
}
function raceOrder(g){
  return [g,...g.bots].sort((a,b)=>{
    if(a.finishTime&&b.finishTime)return a.finishTime-b.finishTime;
    return a.alt-b.alt;
  });
}
function raceRing(g,ok,centre){
  if(g.lock){
    g.lock--;
    if(!g.lock){aim=null;if(drag)drag.recenter=true}
  }
  if(ok){
    const was=g.charge;
    chargeRing(g);
    if(was===3) {announce('Nitro ready!');tone(1060,.16,.11,.23)}
    else announce(centre?'Perfect!':'Ring!',!centre);
  }
  g.nextUi=0;
}
function raceResult(g){
  // Complete the other independent runs with their original decisions and no further randomness.
  for(const p of g.bots){
    while(!p.finishTime&&p.t<90)rivalStep(p,g.rings,1/90);
  }
  const order=raceOrder(g),rank=order.indexOf(g);
  const record=!bestTime||g.finishTime<bestTime;
  if(record){
    bestTime=g.finishTime;
    try{localStorage.setItem('skyrush-race-time',bestTime)}catch{}
  }
  $('overline').textContent=record?'Personal best':'Azure Isles';
  $('heading').textContent=rank===0?'Victory!':places[rank]+' place';
  $('results').innerHTML='<div class="total raceTime">'+clock(g.finishTime)+'</div>'+
    '<div class="summary">'+g.hits+' / 20 rings &nbsp; · &nbsp; '+g.used+' Nitro &nbsp; · &nbsp; '+
    (g.manual?'Manual chute':'Reserve')+'</div>'+
    order.map((p,i)=>'<div class="finishRow '+(p===g?'mine':'')+'" style="--suit:'+p.color+'"><b>'+places[i]+'</b><i></i><strong>'+p.name+'</strong><span>'+clock(p.finishTime)+'</span></div>').join('');
  setMode('finish');
  (rank?[392,494,587]:[392,494,587,784,988,1175]).forEach((f,i)=>tone(f,.45,.16,i*.1));
}
function raceHud(g){
  const countdown=g.count>0,active=!g.chute&&g.alt>FINISH_GATE;
  const flag=$('countdown'),txt=countdown?Math.ceil(g.count).toString():'Go!';
  flag.hidden=g.t>.66;
  if(flag.textContent!==txt)flag.textContent=txt;
  $('timer').textContent=clock(g.finishTime||g.t);
  $('powers').hidden=!active;
  if(g.t<g.nextUi&&!countdown)return;
  g.nextUi=g.t+.06;
  const order=raceOrder(g);
  $('position').textContent=places[order.indexOf(g)];
  const key=order.map(p=>p.name+(p.finishTime?'f':p.nitro>0?'n':'-')).join();
  if(key!==g.boardKey){
    g.boardKey=key;
    $('standings').innerHTML=order.map((p,i)=>'<div style="--suit:'+p.color+'" class="'+(p===g?'mine':'')+'"><b>'+(i+1)+'</b><i></i><span>'+p.name+'</span>'+(p.finishTime?'<svg><use href="#i-flag"/></svg>':p.nitro>0?'<svg><use href="#i-nitro"/></svg>':'')+'</div>').join('');
  }
  if(!active)return;
  const boosted=g.nitro>0,locked=g.lock>0;
  const state=(id,desc,bar,label,fill,on,ready)=>{
    const el=$(id);
    el.disabled=countdown||!ready;
    el.dataset.state=on?'on':ready?'ready':'wait';
    $(desc).textContent=label;
    $(bar).style.transform='scaleX('+clamp(fill)+')';
  };
  state('nitro','nitroState','nitroBar',boosted?g.nitro.toFixed(1)+'s':g.charge===4?'Ready':g.charge+' / 4 rings',
    boosted?g.nitro/TURBO:g.charge/4,boosted,!boosted&&g.charge===4);
  state('magnet','magState','magBar',locked?g.lock+' left':g.cool>0?Math.ceil(g.cool)+'s':g.next<20?'Ready':'Done',
    locked?1:1-g.cool/MAGNET_DELAY,locked,!locked&&g.cool<=0&&g.next<20);
}
function raceHint(g,touch){
  if(g.count>0)return 'First to land wins';
  if(g.touchdown)return '';
  if(g.chute)return 'Stay on target to land faster';
  if(g.alt<=2700)return touch?'Tap to deploy':'Press Space to deploy';
  if(g.next>=20)return 'Get ready to open your chute';
  if(g.t<3.6)return touch?'Drag to steer':'Mouse, WASD or arrow keys to steer';
  if(g.t<7&&!g.used)return touch?'Tap Nitro to boost':'Shift for Nitro';
  if(g.t<10&&g.used&&g.cool<=0)return touch?'Tap Magnet to lock on':'E to lock onto two rings';
  return '';
}
