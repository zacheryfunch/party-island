'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🎯 SLING TAG ----- slingshot dodgeball. Put your finger ON your animal and pull back, then let go to throw.
// Touch anywhere else to walk there. 3 tags and you're a 👻. Last one standing wins; the arena shrinks at the end.
// The host runs everything (balls, hits, walls); phones send "aim+shoot" and "walk to".
(function(){
const TOP=14,PR=5,BR=2,LIVES=3,CD=1,SPD=34,SHRINK=15;
const BLOCKS=[[20,45,13,13],[67,45,13,13],[43.5,82,13,13],[20,118,13,13],[67,118,13,13]];
const SPOTS=[[12,24],[88,150],[88,24],[12,150]];
let V={};
const r1=v=>Math.round(v*10)/10;
function ev(G,k,id,x,y){G.evn=(G.evn||0)+1;(G.ev=G.ev||[]).push([G.evn,k,id||'',r1(x||0),r1(y||0)]);if(G.ev.length>12)G.ev.shift()}
function inset(G){return G.t>G.len-SHRINK?Math.min(18,(G.t-(G.len-SHRINK))/SHRINK*18):0}
function pushOut(o,r){for(const [x,y,w,h] of BLOCKS){const nx=Math.max(x,Math.min(o.x,x+w)),ny=Math.max(y,Math.min(o.y,y+h)),dx=o.x-nx,dy=o.y-ny,d=Math.hypot(dx,dy);
  if(d<r){if(d>.01){o.x=nx+dx/d*r;o.y=ny+dy/d*r}else{o.y=y-r}}}}
function blocked(x0,y0,x1,y1){for(let k=0;k<=10;k++){const x=x0+(x1-x0)*k/10,y=y0+(y1-y0)*k/10;for(const [bx,by,w,h] of BLOCKS)if(x>bx&&x<bx+w&&y>by&&y<by+h)return true}return false}

MG.sling={name:'🎯 Sling Tag',unit:'🎯',len:60,
  how:'Put your finger ON your animal, pull back like a slingshot, and let go to throw a ball! Touch anywhere else to walk there. Hit someone = 1 point. 3 hits and you become a 👻. Hide behind the blocks! Last one standing gets a bonus.',
  reset(){V={}},
  init(G){G.balls=[];G.bid=0;G.endIn=null},
  add(G,id){const n=Object.keys(G.p).length-1,[x,y]=SPOTS[n%4];Object.assign(G.p[id],{x,y,tx:null,ty:null,lives:LIVES,cd:0,inv:1,th:.5})},
  input(){},
  shoot(G,id,a,pw){const p=G.p[id];if(G.t<=0||!p||!p.lives||p.cd>0)return;pw=Math.max(.15,Math.min(1,+pw||0));a=+a||0;
    const sp=45+85*pw;G.balls.push({i:G.bid++,o:id,x:p.x+Math.cos(a)*(PR+BR+.5),y:p.y+Math.sin(a)*(PR+BR+.5),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,b:0,life:2.2});p.cd=CD;ev(G,'throw',id)},
  msg(G,from,m){const p=G.p[from];if(!p)return;if(m.k==='s')this.shoot(G,from,m.a,m.p);
    else if(m.k==='m'){if(m.x<0){p.tx=null}else{p.tx=Math.max(0,Math.min(W,+m.x||0));p.ty=Math.max(TOP,Math.min(H,+m.y||0))}}},
  tick(G,dt){const ids=Object.keys(G.p),ins=inset(G),alive=ids.filter(id=>G.p[id].lives>0);
    // robots: wander, and throw at the nearest player they can see
    for(const id of alive){const L=lvl(id),p=G.p[id];if(L<0)continue;p.th-=dt;
      if(p.th<=0){p.th=rand(1.2,2.4);p.tx=rand(10+ins,90-ins);p.ty=rand(TOP+8+ins,H-8-ins)}
      if(p.cd<=0){p.aimT=(p.aimT||0)-dt;if(p.aimT<=0){p.aimT=[2.2,1.6,1.1][L]*rand(.8,1.2);
        const tg=alive.filter(q=>q!==id).map(q=>G.p[q]).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
        if(tg&&(L===0||!blocked(p.x,p.y,tg.x,tg.y))){const lead=L===2?.25:0,a=Math.atan2(tg.y+(tg.vy||0)*lead-p.y,tg.x+(tg.vx||0)*lead-p.x)+(Math.random()-.5)*2*[.35,.18,.06][L];this.shoot(G,id,a,rand(.6,1))}}}}
    // walking
    for(const id of ids){const p=G.p[id];p.cd=Math.max(0,p.cd-dt);p.inv=Math.max(0,p.inv-dt);p.vx=p.vy=0;if(!p.lives)continue;
      if(p.tx!=null){const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),L=lvl(id),st=SPD*dt*(L<0?1:[.6,.8,.95][L]);if(d>.5){const k=Math.min(st,d)/d;p.vx=dx*k/dt;p.vy=dy*k/dt;p.x+=dx*k;p.y+=dy*k}}
      p.x=Math.max(PR+ins,Math.min(W-PR-ins,p.x));p.y=Math.max(TOP+PR+ins,Math.min(H-PR-ins,p.y));pushOut(p,PR)}
    // balls: fly, bounce once off a wall or block, tag players
    G.balls=G.balls.filter(b=>{b.life-=dt;if(b.life<=0)return false;const ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;let hit=false;
      if(b.x<BR+ins||b.x>W-BR-ins){b.vx=-b.vx;b.x=ox;hit=true}if(b.y<TOP+BR+ins||b.y>H-BR-ins){b.vy=-b.vy;b.y=oy;hit=true}
      for(const [x,y,w,h] of BLOCKS)if(b.x>x-BR&&b.x<x+w+BR&&b.y>y-BR&&b.y<y+h+BR){if(ox>x-BR&&ox<x+w+BR)b.vy=-b.vy;else b.vx=-b.vx;b.x=ox;b.y=oy;hit=true}
      if(hit){if(b.b>=1)return false;b.b++;ev(G,'boing','',b.x,b.y)}
      for(const id of ids){const p=G.p[id];if(id===b.o||!p.lives||p.inv>0)continue;if(Math.hypot(p.x-b.x,p.y-b.y)<PR+BR){
        p.lives--;p.inv=1;const o=G.p[b.o];if(o)o.s++;ev(G,p.lives?'bonk':'out',id,p.x,p.y);return false}}
      return true})},
  over(G,dt){const n=Object.keys(G.p).length,alive=Object.values(G.p).filter(p=>p.lives>0);
    if(n<2||alive.length>1){G.endIn=null;return false}
    if(G.endIn==null){G.endIn=1.5;alive.forEach(p=>p.s+=2)}            // last one standing: +2
    G.endIn-=dt;return G.endIn<=0},
  snap(G){return {p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y),p.lives,p.inv>0?1:0,p.cd>0?1:0]),b:G.balls.map(b=>[b.i,r1(b.x),r1(b.y)]),in:r1(inset(G)),e:G.ev||[]}},

  // ----- every phone -----
  send(m){if(isHost){if(G&&G.p[net.id])this.msg(G,net.id,m)}else if(net&&hostId)net.send(Object.assign({t:'gm'},m),hostId)},
  tap(x,y){const s=snap;if(!s||s.cd>0)return;const me=s.p.find(q=>q[0]===net.id);if(!me||!me[3])return;
    const o=shown[net.id]||{x:me[1],y:me[2]};
    if(Math.hypot(x-o.x,y-o.y)<10){V.aim={x,y,cx:o.x,cy:o.y};V.mode='aim'}
    else{V.mode='move';this.send({k:'m',x:r1(x),y:r1(y)});V.ls=performance.now()}},
  draw(c,s){const now=performance.now(),sh=V.shake&&now-V.shake<300?Math.sin(now/20)*1.2:0;
    if(V.seed!==s.seed){V.seed=s.seed;V.seen=Math.max(0,...(s.e||[]).map(e=>e[0]));V.pops=[]}
    c.save();c.translate(sh,0);
    c.fillStyle='#4a4e69';c.fillRect(0,0,W,H);c.fillStyle='#9a8c98';c.fillRect(s.in,TOP+s.in,W-2*s.in,H-TOP-2*s.in);
    c.fillStyle='#c9ada7';for(let i=0;i<8;i++)c.fillRect(s.in,TOP+s.in+i*18,W-2*s.in,.4);
    for(const [x,y,w,h] of BLOCKS){c.fillStyle='#22223b';round(c,x,y,w,h,2);c.fill();c.fillStyle='#ffffff22';round(c,x+1,y+1,w-2,3,1);c.fill()}
    for(const [i,x,y] of s.b){const o=smooth('b'+i,x,y,.7);c.fillStyle='#ffe066';c.beginPath();c.arc(o.x,o.y,BR,0,7);c.fill();c.strokeStyle='#f77f00';c.lineWidth=.5;c.stroke()}
    for(const [id,x,y,lives,inv,cd] of s.p){const pl=players[id];if(!pl)continue;const o=smooth(id,x,y);
      if(!lives){c.globalAlpha=.45;c.font='9px sans-serif';c.fillText('👻',o.x,o.y);c.globalAlpha=1;continue}
      if(inv&&Math.sin(now/50)>0)c.globalAlpha=.4;
      if(id===net.id){c.fillStyle='#fff';c.beginPath();c.arc(o.x,o.y,PR+1.4,0,7);c.fill()}
      c.fillStyle=pl.color;c.beginPath();c.arc(o.x,o.y,PR,0,7);c.fill();c.font='6.6px sans-serif';c.fillText(pl.pet,o.x,o.y+.5);c.globalAlpha=1;
      c.font='3.4px sans-serif';c.fillText('❤️'.repeat(lives),o.x,o.y-PR-2.5);
      if(id===net.id){c.fillStyle='#fff';c.font='bold 3.4px sans-serif';c.fillText(cd?'reloading…':'YOU',o.x,o.y+PR+3.2)}}
    // my slingshot: dotted aim line (opposite of the pull) + power ring
    if(V.mode==='aim'&&V.aim){const o=shown[net.id];if(o){const dx=o.x-V.aim.x,dy=o.y-V.aim.y,d=Math.hypot(dx,dy),pw=Math.min(1,d/30);
      if(d>2){c.strokeStyle='#fff';c.lineWidth=.7;c.setLineDash([1.5,1.5]);c.beginPath();c.moveTo(o.x,o.y);c.lineTo(o.x+dx/d*(15+40*pw),o.y+dy/d*(15+40*pw));c.stroke();c.setLineDash([]);
        c.strokeStyle=pw>.95?'#ff5a5f':'#ffe066';c.lineWidth=1.2;c.beginPath();c.arc(o.x,o.y,PR+3,-Math.PI/2,-Math.PI/2+Math.PI*2*pw);c.stroke();
        c.strokeStyle='#ffffff66';c.lineWidth=.5;c.beginPath();c.moveTo(o.x,o.y);c.lineTo(V.aim.x,V.aim.y);c.stroke()}}}
    // events: sounds + pop-ups
    for(const e of s.e||[])if(e[0]>V.seen){V.seen=e[0];const [,k,id,x,y]=e;
      if(k==='throw')beep(id===net.id?520:420,.04,'triangle');else if(k==='boing')beep(300,.03,'square');
      else{V.pops.push([k==='out'?'👻 OUT!':'BONK!',x,y,now]);beep(k==='out'?110:180,.25,'sawtooth');
        if(id===net.id){V.shake=now;try{navigator.vibrate&&navigator.vibrate(k==='out'?300:120)}catch(err){}}}}
    V.pops=(V.pops||[]).filter(p=>now-p[3]<800);for(const [t,x,y,t0] of V.pops){const k=(now-t0)/800;c.globalAlpha=1-k;c.font='bold 6px sans-serif';c.lineWidth=1.2;c.strokeStyle='#000a';c.strokeText(t,x,y-8-k*8);c.fillStyle='#ffe066';c.fillText(t,x,y-8-k*8)}c.globalAlpha=1;
    c.restore();
    if(s.cd>0){c.fillStyle='#000b';round(c,8,64,84,26,5);c.fill();c.fillStyle='#fff';c.font='bold 5px sans-serif';
      c.fillText('Finger ON you + pull back = throw 🎯',W/2,72);c.fillText('Finger anywhere else = walk 🚶',W/2,80);c.font='4.2px sans-serif';c.fillText('3 hits and you’re a 👻',W/2,86.5)}
    if(s.in>0&&s.in<2){c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText('⚠️ The arena is shrinking!',W/2,H/2)}
  }};
function rand(a,b){return a+Math.random()*(b-a)}
cv.addEventListener('pointermove',e=>{if(!snap||snap.g!=='sling'||!V.mode||!(e.buttons||e.pointerType==='touch'))return;const [x,y]=world(e);
  if(V.mode==='aim'&&V.aim){V.aim.x=x;V.aim.y=y}
  else if(V.mode==='move'){const now=performance.now();if(now-(V.ls||0)>60){V.ls=now;MG.sling.send({k:'m',x:r1(x),y:r1(y)})}}});
addEventListener('pointerup',()=>{if(!snap||snap.g!=='sling'){V.mode=null;return}
  if(V.mode==='aim'&&V.aim){const o=shown[net.id];if(o){const dx=o.x-V.aim.x,dy=o.y-V.aim.y,d=Math.hypot(dx,dy);if(d>4)MG.sling.send({k:'s',a:Math.round(Math.atan2(dy,dx)*1000)/1000,p:Math.round(Math.min(1,d/30)*100)/100})}}
  else if(V.mode==='move')MG.sling.send({k:'m',x:-1});
  V.mode=null;V.aim=null});
})();
