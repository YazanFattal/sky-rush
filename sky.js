'use strict';
const TAU=Math.PI*2;
function circle(x,y,r,fill,line,lw=1){
  if(r<=0)return;
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
}
function poly(points,fill,line,lw=1){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke()}
}
function grad(x0,y0,x1,y1,...colors){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
function makeClouds(){
  let list=[];
  for(let i=0;i<60;i++){
    const a=TAU*(i*.382+.1),d=.41+Math.random()*.58;
    list.push({x:Math.cos(a)*d,y:Math.sin(a)*d,alt:2800+640*i,size:.39+Math.random()*.63,angle:(Math.random()-.5)*1.5,flip:i%2?1:-1});
  }
  return list;
}
function makeDust(){
  return Array.from({length:110},()=>({a:Math.random()*TAU,d:Math.random(),k:.65+Math.random()*.75}));
}
function drawMap(g){
  const progress=1-g.alt/40000,glide=clamp(g.glide/(g.glideDuration||1));
  const map=textures.isles;
  let side=Math.max(w,h)*(1.14+.52*progress+1.24*progress**5);
  const targetSize=Math.max(u*8.15,Math.max(w,h)*1.35);
  side=lerp(side,targetSize,glide**1.36);
  const spin=(reduce?0:1)*(.034*Math.sin(.28*g.t)+g.bank*.067)*(1-g.canopy);
  const x=w*.5-g.x*u*.095*(1-g.canopy), y=h*.5-g.y*u*.095*(1-g.canopy);
  c.fillStyle='#0774b6';c.fillRect(0,0,w,h);
  c.save();
  c.translate(x,y);c.rotate(spin);
  if(map.naturalWidth)c.drawImage(map,-side*.494,-side*.492,side,side);
  c.restore();
  c.fillStyle='rgba(62,157,243,'+(.07+.64*(1-progress)**1.35)*(1-g.canopy)+')';c.fillRect(0,0,w,h);
  if(g.alt<6500){
    c.save();c.translate(x,y);c.globalAlpha=clamp((6500-g.alt)/2800);
    const r=lerp(.026*side,.18*u,g.canopy);
    c.shadowColor='#02343d80';c.shadowBlur=6;c.shadowOffsetY=3;
    circle(0,0,r*1.03,'#fffdf1');c.shadowColor='transparent';
    for(let i=0;i<5;i++)circle(0,0,r*(1-i*.17),i%2?'#fffef2':'#f44530');
    circle(0,0,r*.119,'#ffec52');
    c.save();c.rotate(.32*g.t);
    for(let i=0;i<4;i++){
      c.rotate(TAU/4);
      poly([[0,-r*1.12],[-r*.098,-r*1.27],[r*.098,-r*1.27]],'#fff','#05334699',1.4);
    }
    c.restore();c.restore();
  }
}
function drawClouds(g){
  const img=textures.cloud;
  if(!img.naturalWidth)return;
  for(const cloud of g.clouds){
    const dz=g.alt-cloud.alt;
    if(dz< -650||dz>15500)continue;
    const scale=2200/(2200+dz),sz=u*cloud.size*scale;
    const x=(cloud.x*1.55-g.x*.19)*u*scale+w/2;
    const y=(cloud.y*1.36-g.y*.19)*u*scale+h/2;
    if(x+sz<0||y+sz<0||x-sz>w||y-sz>h)continue;
    c.save();
    c.globalAlpha=clamp((15500-dz)/9700)*clamp((650+dz)/880);
    c.translate(x,y);c.rotate(cloud.angle+g.bank*.08);c.scale(cloud.flip,1);
    c.drawImage(img,-sz*.5,-sz*.333,sz,sz*.666);
    c.restore();
  }
}
function drawSpeed(g){
  if(reduce||g.canopy>=1)return;
  const speed=.4+clamp(g.t/3)*.65;
  const hz=(40000-g.alt)/1150;
  c.save();
  c.translate(w*.5+g.x*u*.1,h*.5+g.y*u*.1);
  c.lineCap='round';c.strokeStyle='white';
  const dim=Math.hypot(w,h)*.6;
  for(const p of g.dust){
    const t=(p.d+hz*p.k)%1;
    const k=dim*(.05+t*t),dx=Math.cos(p.a),dy=Math.sin(p.a);
    const len=(3+u*.104*t**2.5)*speed*p.k;
    c.globalAlpha=(1-g.canopy)*clamp(t-.2)*.77;
    c.lineWidth=(.52+t*1.42)*u/800;
    c.beginPath();c.moveTo(dx*k,dy*k);c.lineTo(dx*(k+len),dy*(k+len));c.stroke();
  }
  c.restore();
}
function ringDraw(x,y,r,g,alpha,active){
  c.save();c.globalAlpha=alpha;c.translate(x,y);
  c.lineJoin='round';
  let lw=Math.max(3,r*.108);
  if(active){
    c.shadowBlur=Math.min(25,r*.35);c.shadowColor='#ffed45';
    circle(0,0,r,'#ffd13a18','#703706',lw+4);c.shadowBlur=0;
    circle(0,0,r,null,grad(0,-r,0,r,'#fff99a','#ffbd00','#ff8a00'),lw+1);
    circle(0,0,r+lw*.42,null,'#fff3aa',lw*.22);
    circle(0,0,r-lw*.4,null,'#fff8c4',lw*.17);
  }else{
    circle(0,0,r,'#23cfff26','#074993a0',lw+3);
    circle(0,0,r,null,'#9bfbff',lw);
  }
  c.save();c.rotate(reduce?0:g.t*.29);
  for(let i=0;i<12;i++){
    c.rotate(TAU/12);
    c.beginPath();c.arc(0,0,r,-.052,.052);
    c.strokeStyle=active?'#fffefa':'white';c.lineWidth=lw*1.09;c.stroke();
  }
  if(active){
    c.setLineDash([.045*r,.068*r]);circle(0,0,r*.48,null,'#fff9',Math.max(1.3,lw*.126));
    c.setLineDash([]);
    c.rotate(-g.t*.29);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI*.5);
      const n=r*(1.09+.025*Math.sin(g.t*4));
      poly([[-r*.105,-n-r*.104],[0,-n],[r*.105,-n-r*.104],[0,-n-r*.075]],'#ffdf1a','#7f470a',1.15);
    }
    circle(0,0,r*.056,'#ffe51b','white',2.2);
  }
  c.restore();c.restore();
}
function drawCourse(g){
  const project=r=>{
    const d=Math.max(0,g.alt-r.alt);
    const z=1/(1+d/2360);
    return {x:w/2+(r.x-g.x*.18)*u*z,y:h/2+(r.y-g.y*.18)*u*z,r:r.r*u*z,z};
  };
  if(g.next>=g.rings.length)return;
  const near=project(g.rings[g.next]);
  if(g.next+1<g.rings.length){
    const far=project(g.rings[g.next+1]);
    const alpha=clamp((near.z-.43)*2.1,0,.8);
    c.save();c.lineWidth=2;c.strokeStyle='white';c.globalAlpha=alpha*.78;
    c.setLineDash([3,8]);c.lineCap='round';
    poly([[far.x,far.y],[near.x,near.y]],null,'white',2.6);c.restore();
    ringDraw(far.x,far.y,far.r,g,alpha,false);
  }
  ringDraw(near.x,near.y,near.r,g,1,true);
}
function splash(g){
  for(const f of g.fx){
    const v=f.age/.52,s=f.r*u;
    const x=w/2+(f.x-.18*g.x)*u,y=h/2+(f.y-.18*g.y)*u;
    c.save();c.translate(x,y);c.globalAlpha=(1-v)**1.8;
    const r=s*(1+v*1.7);
    circle(0,0,r,null,f.ok?'#fff17a':'#ffe6d8',s*.095);
    if(f.ok&&!reduce){
      for(let i=0;i<24;i++){
        c.rotate(TAU/24);
        const a=s*(1+v*(.85+1.1*(i%5)/4));
        poly([[a,0],[a+s*(.1+.2*v),0]],null,i%2?'#fff':'#ffe21a',3.3);
      }
    }
    c.restore();
  }
}
function render(g){
  c.save();c.lineJoin='round';
  drawMap(g);
  drawClouds(g);
  const vignette=c.createRadialGradient(w/2,h/2,.27*u,w/2,h/2,Math.hypot(w,h)*.6);
  vignette.addColorStop(0,'#04366200');vignette.addColorStop(1,'#00235675');
  c.fillStyle=vignette;c.fillRect(0,0,w,h);
  drawSpeed(g);drawCourse(g);splash(g);
  const x=w/2+g.x*u*.82,y=h/2+g.y*u*.82;
  drawDiver(g,x,y);
  c.restore();
}
