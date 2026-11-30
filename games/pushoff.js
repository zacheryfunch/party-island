'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🌊 PUSH-OFF ARENA ----- a shrinking floating island. Touch where to walk (same as Sling Tag), tap 💨 DASH to push hard.
// Fall in the water and you're out. Last one on the island wins. The host runs the physics.
(function(){
const CX=50,CY=82,R0=44,R1=20,PR=6,DASH=95,DCD=2.5,BTN=[86,148,11];
let V={};
const r1=v=>Math.round(v*10)/10,rand=(a,b)=>a+Math.random()*(b-a);
function ev(G,k,id,x,y,v){G.evn=(G.evn||0)+1;(G.ev=G.ev||[]).push([G.evn,k,id||'',r1(x||0),r1(y||0),v||0]);if(G.ev.length>12)G.ev.shift()}
const rad=G=>R0-(R0-R1)*Math.min(1,Math.max(0,G.t)/G.len);

MG.pushoff={name:'🌊 Push-off Arena',unit:'🌊',len:45,
  how:'Everyone is on a shrinking island! Touch where you want to walk, and tap the 💨 DASH button to zoom and push hard. Fall in the water and you’re out. Push someone in = +2, and the last one on the island wins!',
  reset(){V={}},
  init(G){G.order=0;G.endIn=null},
  add(G,id){const n=Object.keys(G.p).length-1,a=n*Math.PI/2+Math.PI/4;Object.assign(G.p[id],{x:CX+Math.cos(a)*20,y:CY+Math.sin(a)*20,vx:0,vy:0,tx:null,ty:null,out:0,dcd:0,dt:0,th:0})},
  input(){},
  dash(G,id){const p=G.p[id];if(G.t<=0||!p||p.out||p.dcd>0)return;let dx,dy;
    if(p.tx!=null){dx=p.tx-p.x;dy=p.ty-p.y}else{dx=p.vx;dy=p.vy}const d=Math.hypot(dx,dy);if(d<.5)return;
    p.vx+=dx/d*DASH;p.vy+=dy/d*DASH;p.dcd=DCD;p.dt=.35;ev(G,'dash',id,p.x,p.y)},
  msg(G,from,m){const p=G.p[from];if(!p)return;if(m.k==='d')return this.dash(G,from);
    if(m.k==='m'){if(m.x<0)p.tx=null;else{p.tx=+m.x||0;p.ty=+m.y||0}}},
  tick(G,dt){const R=rad(G),ids=Object.keys(G.p),alive=ids.filter(id=>!G.p[id].out);
    // robots: charge at the nearest player (from the middle side), dash when close, run back to the middle near the edge
    for(const id of alive){const L=lvl(id),p=G.p[id];if(L<0)continue;p.th-=dt;if(p.th>0)continue;p.th=[.8,.5,.3][L];
      const fromC=Math.hypot(p.x-CX,p.y-CY);
      if(fromC>R-[6,9,11][L]){p.tx=CX+rand(-3,3);p.ty=CY+rand(-3,3);continue}
      const tg=alive.filter(q=>q!==id).map(q=>G.p[q]).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
      if(!tg||Math.random()>[.6,.8,.95][L]){const a=rand(0,7),d=rand(0,R*.5);p.tx=CX+Math.cos(a)*d;p.ty=CY+Math.sin(a)*d;continue}
      const ox=tg.x-CX,oy=tg.y-CY,od=Math.hypot(ox,oy)||1,push=Math.min(4,R-4-od);p.tx=tg.x+ox/od*push;p.ty=tg.y+oy/od*push;
      // only dash from the middle side, toward someone further out (so robots don't dash themselves into the sea)
      const safe=L===0?fromC<R*.8:fromC<R*.55&&od>fromC+3;
      if(safe&&Math.hypot(tg.x-p.x,tg.y-p.y)<20&&Math.random()<[.25,.5,.8][L])this.dash(G,id)}
    // steering (a bit slippery)
    for(const id of alive){const p=G.p[id],L=lvl(id);p.dcd=Math.max(0,p.dcd-dt);p.dt=Math.max(0,p.dt-dt);
      const m=60*(L<0?1:[.6,.8,.95][L]);let wx=0,wy=0;
      if(p.tx!=null){const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),sp=Math.min(m,d*5);if(d>.1){wx=dx/d*sp;wy=dy/d*sp}}
      const k=Math.min(1,dt*(p.dt>0?.5:4));p.vx+=(wx-p.vx)*k;p.vy+=(wy-p.vy)*k;p.x+=p.vx*dt;p.y+=p.vy*dt}
    // bumping: dashing animals push extra hard
    for(let i=0;i<alive.length;i++)for(let j=i+1;j<alive.length;j++){const A=G.p[alive[i]],B=G.p[alive[j]],dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;
      if(d>=PR*2)continue;const ux=dx/d,uy=dy/d,o=(PR*2-d)/2;A.x-=ux*o;A.y-=uy*o;B.x+=ux*o;B.y+=uy*o;
      const vr=(B.vx-A.vx)*ux+(B.vy-A.vy)*uy;if(vr<0){const e=(A.dt>0||B.dt>0)?2:1.4,jj=-(1+e)*vr/2;A.vx-=jj*ux;A.vy-=jj*uy;B.vx+=jj*ux;B.vy+=jj*uy;
        if(-vr>25)ev(G,'bump','',(A.x+B.x)/2,(A.y+B.y)/2)}
      A.hit=alive[j];A.hitT=G.t;B.hit=alive[i];B.hitT=G.t}
    // falling in
    for(const id of alive){const p=G.p[id];if(Math.hypot(p.x-CX,p.y-CY)<=R+2)continue;
      p.out=++G.order;p.vx=p.vy=0;ev(G,'fall',id,p.x,p.y);
      for(const q of alive)if(q!==id&&!G.p[q].out)G.p[q].s++;                          // everyone still standing: +1
      const k=p.hit&&G.p[p.hit];if(k&&!k.out&&G.t-p.hitT<1.5){k.s+=2;ev(G,'ko',p.hit,k.x,k.y)}}},
  over(G,dt){const all=Object.values(G.p),alive=all.filter(p=>!p.out);if(all.length<2||alive.length>1){G.endIn=null;return false}
    if(G.endIn==null){G.endIn=1.8;alive.forEach(p=>{p.s+=3;p.win=1})}G.endIn-=dt;return G.endIn<=0},
  snap(G){return {r:r1(rad(G)),e:G.ev||[],p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y),p.out?1:0,p.dcd>0?Math.round(p.dcd/DCD*10)/10:0,p.dt>0?1:0,p.win?1:0])}},

  // ----- every phone -----
  send(m){if(isHost){if(G&&G.p[net.id])this.msg(G,net.id,m)}else if(net&&hostId)net.send(Object.assign({t:'gm'},m),hostId)},
  tap(x,y){const s=snap;if(!s||s.cd>0)return;const me=s.p.find(q=>q[0]===net.id);if(!me||me[3])return;
    if(Math.hypot(x-BTN[0],y-BTN[1])<BTN[2]+2){this.send({k:'d'});V.dashT=performance.now();return}
    V.move=1;this.send({k:'m',x:r1(x),y:r1(y)});V.ls=performance.now()},
  draw(c,s){const now=performance.now();if(V.seed!==s.seed){V.seed=s.seed;V.seen=Math.max(0,...(s.e||[]).map(e=>e[0]));V.pops=[]}
    c.fillStyle='#0077b6';c.fillRect(0,0,W,H);c.strokeStyle='#ffffff33';c.lineWidth=.8;
    for(let i=0;i<9;i++){const y=18+i*17,o=(now/350+i)%6;c.beginPath();for(let x=-6;x<W+6;x+=6)c.arc(x+o,y,3,Math.PI,0);c.stroke()}
    c.fillStyle='#e9c46a';c.beginPath();c.arc(CX,CY,s.r+3,0,7);c.fill();c.fillStyle='#bde0fe';c.beginPath();c.arc(CX,CY,s.r,0,7);c.fill();
    c.fillStyle='#a2d2ff';c.beginPath();c.arc(CX,CY,s.r*.6,0,7);c.fill();
    for(const [id,x,y,out,dcd,dsh,win] of s.p){const pl=players[id];if(!pl)continue;const o=smooth(id,x,y);
      if(out){c.globalAlpha=.6;c.font='8px sans-serif';c.fillText('💦',o.x,o.y);c.globalAlpha=1;continue}
      if(dsh){c.fillStyle='#ffffff88';c.beginPath();c.arc(o.x,o.y,PR+3,0,7);c.fill()}
      if(id===net.id){c.fillStyle='#fff';c.beginPath();c.arc(o.x,o.y,PR+1.4,0,7);c.fill()}
      c.fillStyle=pl.color;c.beginPath();c.arc(o.x,o.y,PR,0,7);c.fill();c.font='8px sans-serif';c.fillText(win?'👑':pl.pet,o.x,o.y+.5);
      c.font='bold 3.5px sans-serif';c.fillStyle='#17324d';c.fillText(id===net.id?'YOU':pl.name,o.x,o.y+PR+3.3)}
    // my DASH button (with its cool-down ring)
    const me=s.p.find(q=>q[0]===net.id);
    if(me&&!me[3]&&s.cd<=0){const cd=me[4],[bx,by,br]=BTN;c.fillStyle=cd?'#ffffff55':'#ff8a3d';c.beginPath();c.arc(bx,by,br,0,7);c.fill();
      if(cd){c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.arc(bx,by,br-1,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-cd));c.stroke()}
      c.fillStyle='#fff';c.font='7px sans-serif';c.fillText('💨',bx,by-1.5);c.font='bold 3.4px sans-serif';c.fillText('DASH',bx,by+5)}
    else if(me&&me[3]){c.fillStyle='#000a';round(c,10,142,80,12,4);c.fill();c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText('Splash! 💦 Watch who wins…',W/2,148.3)}
    // events
    for(const e of s.e||[])if(e[0]>V.seen){V.seen=e[0];const [,k,id,x,y]=e;
      if(k==='dash')beep(id===net.id?700:500,.08,'triangle');else if(k==='bump')beep(250,.05,'square');
      else if(k==='fall'){V.pops.push(['💦 SPLASH!',x,y,now]);beep(id===net.id?120:300,.35,'sawtooth');if(id===net.id)try{navigator.vibrate&&navigator.vibrate(250)}catch(err){}}
      else if(k==='ko'){V.pops.push(['+2',x,y,now]);if(id===net.id)beep(1100,.15,'triangle')}}
    V.pops=(V.pops||[]).filter(p=>now-p[3]<900);for(const [t,x,y,t0] of V.pops){const k=(now-t0)/900;c.globalAlpha=1-k;c.font='bold 6px sans-serif';c.lineWidth=1.2;c.strokeStyle='#000a';c.strokeText(t,x,y-6-k*8);c.fillStyle='#ffe066';c.fillText(t,x,y-6-k*8)}c.globalAlpha=1;
    if(s.cd>0){c.fillStyle='#000b';round(c,10,128,80,20,5);c.fill();c.fillStyle='#fff';c.font='bold 4.8px sans-serif';c.fillText('Touch where to walk 🚶',W/2,135);c.fillText('💨 DASH = big push!',W/2,142.5)}
  }};
cv.addEventListener('pointermove',e=>{if(!snap||snap.g!=='pushoff'||!V.move||!(e.buttons||e.pointerType==='touch'))return;const now=performance.now();if(now-(V.ls||0)<60)return;V.ls=now;
  const [x,y]=world(e);MG.pushoff.send({k:'m',x:r1(x),y:r1(y)})});
addEventListener('pointerup',()=>{if(V.move&&snap&&snap.g==='pushoff')MG.pushoff.send({k:'m',x:-1});V.move=0});
})();
