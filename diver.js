'use strict';
// Articulated figure. Coordinates are in the jumper's local frame, +Z toward the camera.
function drawDiver(g,x,y){
  const t=g.t,bank=g.bank,pitch=g.pitch;
  const landing=clamp(g.touchdown*1.6),open=g.canopy,ch=open*open*(3-2*open);
  const dive=1-ch,flutter=reduce?0:Math.sin(t*5.2);
  const npc=!!g.suit,boost=g.nitro>0;
  const zoom=1+(reduce||g.race||npc?0:.92)*Math.pow(1-clamp(t/1.35),3);
  const scale=u/825*zoom*(1-.36*ch)*(g.size||1);
  const paint=g.suit||['#a34a08','#f79505','#ffca11','#fff277','#ffaf07'];
  const ink='#071838',dark='#132d55',white='#fffcf2';
  const roll=bank*.58*dive,p=-.33*dive+pitch*.28*dive;
  const zRot=bank*.43*dive+bank*.115*ch;
  const sn=Math.sin,cs=Math.cos;
  const project=(a,b,z)=>{
    const ax=a*cs(roll)+z*sn(roll),az=z*cs(roll)-a*sn(roll);
    const by=b*cs(p)-az*sn(p),bz=b*sn(p)+az*cs(p);
    const f=330/(330-bz);return [ax*f,by*f,f];
  };
  const path=(d,fill,stroke=ink,weight=1.5)=>{
    const a=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(a)}
    if(stroke){c.lineWidth=weight;c.strokeStyle=stroke;c.stroke(a)}
  };
  function limb(from,to,r1,r2,suit=true){
    c.save();c.translate(from[0],from[1]);const len=Math.hypot(to[0]-from[0],to[1]-from[1]);
    c.rotate(Math.atan2(to[1]-from[1],to[0]-from[0])-Math.PI/2);
    const a=r1*from[2],b=r2*to[2];
    let gradient=suit?grad(-a,0,a,0,...paint):grad(-a,0,a,0,ink,'#142d54','#274783','#325ea0',ink);
    c.beginPath();c.arc(0,0,a,Math.PI,TAU);c.lineTo(b,len);c.arc(0,len,b,0,Math.PI);c.closePath();
    c.fillStyle=gradient;c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
    if(suit){
      const d=(a+b)/2;
      for(let j=0;j<3;j++){
        const f=.17+j*.27,h=len*f;
        poly([[-d*.86,h],[-d*.19,h+2.7],[-d*.76,h+1.6]],npc?'#00142d77':'#ad480abc');
      }
      poly([[a*.56,0],[b*.62,len*.78]],null,npc?'#ffffffaa':'#fff291ad',1.45);
    }
    c.restore();
  }
  function glove(wrist,side){
    c.save();c.translate(wrist[0],wrist[1]);c.scale(side*wrist[2],wrist[2]);c.rotate(.95*dive-.4*ch);
    if(ch>.6)circle(0,0,6.6,dark,ink,2);
    else{
      path('M-5 2L-7 -4L-11 -8Q-12 -11 -9 -11L-6 -9L-6 -17Q-5 -20 -3 -18L-2 -12L-1 -20Q1 -22 2 -19L2 -12L4 -17Q6 -19 7 -16L6 -10L8 -13Q11 -15 10 -11L6 -2L5 2Z',grad(-6,-4,6,-13,ink,'#294d84','#1b3562'),ink,1.15);
      path('M-5 0L5 0M-4 -5L4 -6',null,'#799ace',1.1);
    }
    c.restore();
  }
  function shoe(foot,side){
    c.save();c.translate(foot[0],foot[1]);c.scale(side*foot[2],foot[2]);c.rotate(-.27*dive-.53*ch);
    path('M-7 5L-9 -6Q-10 -13 -3 -15Q6 -17 9 -10L10 4L6 10L-6 10Z',white,ink,1.8);
    path('M-6 4L-7 -6Q-6 -12 0 -12Q6 -12 7 -6L6 4L4 8L-5 7Z',dark,ink,1.2);
    for(let i=-7;i<7;i+=4)poly([[-5,i],[0,i+2],[5,i]],null,'#5e7aa3',1);
    c.restore();
  }
  const arms=[],legs=[];
  for(const s of [-1,1]){
    let flap=flutter*s*1.9;
    const tuck=boost?clamp(Math.min(g.nitro,TURBO-g.nitro)*6):0;
    const arm=[project(s*15,-18,0),project(s*(49-25*ch-tuck*8),-20-4*ch+flap+20*tuck,6+flap),
      project(s*(77-50*ch-21*tuck),-39-5*ch+flap*1.9+65*tuck,12+flap)];
    const leg=[project(s*9,18,0),project(s*(26-17*ch),44,1),project(s*(37-25*ch),49+ch*21+flap,27*dive+1)];
    arms.push(arm);legs.push(leg);
  }
  const dy=ch*scale*76;
  c.save();c.translate(x,y-dy);
  c.rotate(zRot);c.scale(scale,scale);
  if(boost){
    for(let i=0;i<2;i++){
      const [x0,y0]=legs[i][2],s=i?1:-1;
      c.save();c.translate(x0,y0);
      const len=reduce?61:154+21*sn(t*25+s);
      const flame=grad(0,0,0,len,'white','#80faff','#00afffbe','#0975ff00');
      c.fillStyle=flame;
      c.beginPath();c.moveTo(-11,0);c.lineTo(s*21,len);c.lineTo(11,0);c.closePath();c.fill();
      poly([[-6,0],[s*7,len*.53],[6,0]],'#f1ffffeb');
      c.restore();
    }
  }
  if(!reduce&&dive>.4){
    for(let side=0;side<2;side++){
      const sign=side?1:-1,[a,b]=arms[side][2];
      for(let j=0;j<2;j++){
        const len=(j?83:193)*(1+.08*sn(t*5+side));
        c.save();c.translate(a+sign*(j?1:7),b-7);
        c.beginPath();c.moveTo(0,0);
        const bend=sign*(j?22:47)-bank*56;
        c.bezierCurveTo(sign*8,-5,bend*.58,48,bend+sign*2*flutter,len);
        c.lineWidth=boost?4:j?1.05:2.5;
        c.strokeStyle=grad(0,0,0,len,boost?'#9cffff':npc?g.color:'#ffffffee',boost?'#24dbffb0':'#e3ffff88','#ffffff00');c.stroke();c.restore();
      }
    }
  }
  if(ch>.01){
    const billow=Math.sin(open*Math.PI)*14;
    const width=146*ch*(1-.17*landing),drop=lerp(-38,-139,ch)+billow+landing*92;
    c.save();
    for(const s of [-1,1]){
      const wrist=arms[s===1?1:0][2];
      for(const k of [.1,.45,.77,.99]){
        poly([[s*width*k,drop-21+33*k*k],[wrist[0],wrist[1]],[s*14,-19]],null,ink,1.9);
        poly([[s*width*k,drop-21+33*k*k],[wrist[0],wrist[1]]],null,'#f9ffff',.76);
      }
    }
    c.translate(0,drop);c.scale(width/146,ch*(1-.58*landing));
    for(let i=0;i<12;i++){
      const a=i/6-1,b=(i+1)/6-1;
      const X=146*a,B=146*b,ya=42*a*a,yb=42*b*b;
      const bright=[2,9].includes(i),gold=[5,6].includes(i);
      const fabric=bright?grad(X,ya-62,X,ya-9,'#b7e6ff','white','#e2f5ff','#92b5e1'):npc?grad(X,ya-62,X,ya-9,paint[0],paint[3],paint[2],paint[0]):gold?grad(X,ya-62,X,ya-9,'#ffb400','#fff87b','#ffcf06','#e47b00'):grad(X,ya-62,X,ya-9,'#c82215','#ff9143','#ff4924','#ae0f14');
      c.beginPath();c.moveTo(X,ya-12);c.lineTo(X,ya-57);
      c.quadraticCurveTo(X+10,ya-72,B,yb-57);c.lineTo(B,yb-12);
      c.quadraticCurveTo(B-11,yb-24,X,ya-12);c.closePath();
      c.fillStyle=fabric;c.fill();c.strokeStyle=ink;c.lineWidth=1.7;c.stroke();
      poly([[X+1,ya-12],[X+12,ya-16],[B-1,yb-12],[B-6,yb-6],[X+4,ya-6]],'#481e37',ink,1.4);
      poly([[X+4,ya-54],[X+4,ya-22]],null,'#ffffff75',1.8);
    }
    c.restore();
  }
  for(let i=0;i<2;i++){
    const [hip,knee,foot]=legs[i],s=i?1:-1;
    limb(hip,knee,10.1,8.1);limb(knee,foot,8,6.2);
    const mid=knee.map((v,k)=>lerp(v,hip[k],.54));
    limb(mid,mid.map((v,k)=>lerp(v,knee[k],.16)),9.9,9.3,false);
    shoe(foot,s);
  }
  for(let i=0;i<2;i++){
    const [shoulder,elbow,wrist]=arms[i],s=i?1:-1;
    limb(shoulder,elbow,11,7.3);
    limb(elbow,wrist,7.6,5.55);
    const mid=elbow.map((v,k)=>lerp(v,wrist[k],.45));
    limb(mid,mid.map((v,k)=>lerp(v,wrist[k],.48)),7.6,6.7,false);
    glove(wrist,s);
  }
  c.save();
  c.scale(cs(roll),1);
  path('M-14 -26Q-26 -21 -19 -8L-15 17Q-12 30 0 26Q12 30 16 17L20 -8Q26 -20 14 -26Z',grad(-18,1,18,0,...paint));
  path('M-17 11L17 11L16 20L0 25L-16 20Z',dark);
  c.translate(7*sn(roll),0);
  path('M-18 7L-18 -16Q-18 -23 -9 -25L10 -25Q18 -23 18 -15L18 8Q18 19 10 20L-9 20Q-18 19 -18 7Z',grad(-16,-14,18,14,'#5478ad','#102b51','#04173a'),ink,2);
  path('M-13 9L-13 -13Q-13 -19 -7 -19L7 -19Q13 -18 13 -13L13 9L7 15H-7Z',npc?grad(0,-18,0,15,...paint):grad(0,-18,0,15,'#ff9b4b','#ff5221','#d32a15'));
  path('M-13 -11L0 -1L13 -11V-5L0 5L-13 -5Z',white,ink,1);
  path('M-13 9L0 4L13 9M-14 -10L-16 4M14 -10L16 4',null,ink,1.6);
  circle(0,3,2.4,'#ffce17',ink,.8);
  c.restore();
  const head=project(0,-36,8);
  c.save();c.translate(head[0],head[1]);c.scale(head[2],head[2]);c.rotate(.22*bank);
  circle(0,2,14.4,ink);
  circle(0,-1,13.8,grad(-13,10,9,-14,'#668dbb','#e2f4ff','white'),ink,1.8);
  path('M-3 -14L3 -14Q1 -3 3 10H-3Q-5 -2 -3 -14Z',npc?paint[1]:'#ff5422',null);
  path('M-13 1Q-9 9 0 9T13 1L12 8Q6 16 -6 13L-12 9Z',dark,ink,1.1);
  path('M-8 9Q0 14 8 9',null,'#529cd1',1.5);
  circle(6,-8,2.35,'white');
  c.restore();c.restore();
  if(ch>.15&&!npc){
    c.save();c.globalAlpha=clamp((ch-.15)/.45);
    const sz=Math.max(9,u*.016);
    c.translate(x,y);
    circle(0,0,sz,'#072d5475','#07204a',5.3);
    circle(0,0,sz,null,'#fff',2.4);circle(0,0,sz*.32,'#ffdf17','#142b50',1.2);
    for(let i=0;i<4;i++){c.rotate(TAU/4);poly([[0,sz*.8],[0,sz*1.46]],null,'white',2)}
    c.restore();
  }
}
