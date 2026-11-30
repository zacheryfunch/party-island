'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🎱 TILT MAZE ----- tilt the phone (or drag with a finger) to roll the ball into the hole. 3 mazes; first to finish wins.
// Each phone rolls its own ball; only "I finished maze N" goes to the host, so Wi-Fi lag doesn't matter.
(function(){
const MAZES=[
 ['#######','#S....#','#####.#','#.....#','#.#####','#.....#','#####.#','#.....#','#O#####','#######'],
 ['#######','#S..#.#','#.#.#.#','#.#...#','#.###.#','#...#.#','###.#.#','#...#.#','#.###O#','#######'],
 ['#######','#S#...#','#.#.#.#','#.#.#.#','#...#.#','#####.#','#.....#','#.###.#','#..O#.#','#######']];
const CS=13,X0=4.5,Y0=20,BR=3.2,N=MAZES.length,btn=[12,64,76,16];
let V={};
const T={on:false,asked:false,g:0,b:0,ask:typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'};
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;T.on=true;T.g=e.gamma;T.b=e.beta});
cv.addEventListener('click',e=>{if(!snap||snap.g!=='tilt'||!T.ask||T.asked||T.on)return;const [x,y]=world(e);
  if(x>btn[0]&&x<btn[0]+btn[2]&&y>btn[1]&&y<btn[1]+btn[3]){T.asked=true;DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted')T.on=true}).catch(()=>{})}});
const cell=(m,c,r)=>(MAZES[m][r]||'#')[c]||'#';
function find(m,ch){for(let r=0;r<10;r++){const c=MAZES[m][r].indexOf(ch);if(c>=0)return [X0+(c+.5)*CS,Y0+(r+.5)*CS]}}
function startLevel(m){const [x,y]=find(m,'S');V.m=m;V.x=x;V.y=y;V.vx=V.vy=0;V.base=null}

MG.tilt={name:'🎱 Tilt Maze',unit:'🎱',len:75,
  how:'Tilt your phone to roll the ball through the maze into the hole! No tilting? Hold your finger on the screen and the ball rolls toward it. 3 mazes, and the first to finish all of them wins.',
  reset(){V={}},
  init(G){G.order=0},
  add(G,id){Object.assign(G.p[id],{lv:0,fin:0});const L=lvl(id);if(L>=0)G.p[id].next=this.botTime(L)},
  botTime(L){return [24,15,9][L]*(.75+Math.random()*.5)},
  input(){},
  done(G,id,lv){const p=G.p[id];if(!p||p.fin||G.t<=0)return;p.lv=Math.max(p.lv,Math.min(N,lv|0));if(p.lv>=N)p.fin=++G.order;
    p.s=p.lv*2+(p.fin?[3,2,1][p.fin-1]||0:0)},
  msg(G,from,m){this.done(G,from,m.lv)},
  tick(G,dt){for(const id in G.p){const L=lvl(id),p=G.p[id];if(L<0||p.fin)continue;p.next-=dt;if(p.next<=0){p.next=this.botTime(L);this.done(G,id,p.lv+1)}}},
  over(G,dt){const all=Object.values(G.p);if(!all.length||all.some(p=>!p.fin)){G.endIn=null;return false}G.endIn=(G.endIn==null?1.5:G.endIn)-dt;return G.endIn<=0},
  snap(G){return {p:Object.entries(G.p).map(([id,p])=>[id,p.lv,p.fin])}},

  // ----- every phone -----
  tap(x,y){V.hold=[x,y]},
  draw(c,s){const now=performance.now(),dt=Math.min(.05,(now-(V.t||now))/1000);V.t=now;
    if(V.m==null)startLevel(0);
    if(s.cd<=0&&!V.won)this.roll(dt);
    // background + maze
    c.fillStyle='#386641';c.fillRect(0,0,W,H);
    for(let r=0;r<10;r++)for(let col=0;col<7;col++){const ch=cell(V.m||0,col,r),x=X0+col*CS,y=Y0+r*CS;
      c.fillStyle=ch==='#'?'#6a994e':'#f2e8cf';c.fillRect(x,y,CS+.3,CS+.3);
      if(ch==='O'){c.fillStyle='#17324d';c.beginPath();c.arc(x+CS/2,y+CS/2,4.6,0,7);c.fill();c.font='4px sans-serif';c.fillText('⛳',x+CS/2+3,y+3)}}
    if(!V.won){c.fillStyle='#0003';c.beginPath();c.arc(V.x+.8,V.y+1,BR,0,7);c.fill();
      const pl=players[net.id];c.fillStyle=pl?pl.color:'#fff';c.beginPath();c.arc(V.x,V.y,BR,0,7);c.fill();c.fillStyle='#fff8';c.beginPath();c.arc(V.x-1,V.y-1,1,0,7);c.fill()}
    // everyone's progress (top strip)
    const n=s.p.length;s.p.forEach(([id,lv,fin],i)=>{const pl=players[id];if(!pl)return;const x=W/(n+1)*(i+1);
      c.font='4.6px sans-serif';c.fillStyle='#fff';c.fillText(pl.pet+' '+(fin?(['🥇','🥈','🥉'][fin-1]||'🏁'):'●'.repeat(lv)+'○'.repeat(N-lv)),x,16.5)});
    // message
    c.fillStyle='#000a';round(c,6,151,W-12,8,3);c.fill();c.fillStyle='#fff';c.font='bold 4.4px sans-serif';
    c.fillText(V.won?'All 3 mazes done! 🎉 Wait for the others…':s.cd>0?'Get ready to tilt! 🎱':'Maze '+((V.m||0)+1)+' / '+N+(T.on?' · tilt your phone':' · hold your finger where to roll'),W/2,155.3);
    if(T.ask&&!T.asked&&!T.on&&!V.won){c.fillStyle='#ff8a3d';round(c,...btn,4);c.fill();c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText('📱 Tap here to allow tilting',btn[0]+btn[2]/2,btn[1]+btn[3]/2+.3)}
  },
  roll(dt){let ax=0,ay=0;
    if(V.hold&&V.down){ax=(V.hold[0]-V.x)*5;ay=(V.hold[1]-V.y)*5}
    else if(T.on){if(V.base==null)V.base=T.b;ax=Math.max(-40,Math.min(40,T.g))*3;ay=Math.max(-40,Math.min(40,T.b-V.base))*3}
    const lim=150,m=Math.hypot(ax,ay);if(m>lim){ax=ax/m*lim;ay=ay/m*lim}
    V.vx=(V.vx+ax*dt)*(1-dt*1.5);V.vy=(V.vy+ay*dt)*(1-dt*1.5);const sp=Math.hypot(V.vx,V.vy);if(sp>70){V.vx*=70/sp;V.vy*=70/sp}
    for(let k=0;k<4;k++){V.x+=V.vx*dt/4;this.hitWalls('x');V.y+=V.vy*dt/4;this.hitWalls('y')}
    const [hx,hy]=find(V.m,'O');if(Math.hypot(V.x-hx,V.y-hy)<3.5){                      // in the hole!
      const lv=V.m+1;[784,988].forEach((f,i)=>setTimeout(()=>beep(f,.1,'triangle'),i*90));
      if(isHost){if(G&&G.p[net.id])this.done(G,net.id,lv)}else if(net&&hostId)net.send({t:'gm',lv},hostId);
      if(lv>=N){V.won=1;[784,988,1175,1568].forEach((f,i)=>setTimeout(()=>beep(f,.12,'triangle'),i*110))}else startLevel(lv)}},
  hitWalls(axis){const c0=Math.floor((V.x-X0-BR)/CS),c1=Math.floor((V.x-X0+BR)/CS),r0=Math.floor((V.y-Y0-BR)/CS),r1=Math.floor((V.y-Y0+BR)/CS);
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(cell(V.m,c,r)!=='#')continue;
      const x=X0+c*CS,y=Y0+r*CS,nx=Math.max(x,Math.min(V.x,x+CS)),ny=Math.max(y,Math.min(V.y,y+CS)),dx=V.x-nx,dy=V.y-ny,d=Math.hypot(dx,dy);
      if(d>=BR)continue;
      if(axis==='x'){if(!V.vx)continue;V.x=V.vx>0?x-BR-.01:x+CS+BR+.01;if(Math.abs(V.vx)>25)beep(200,.02,'square');V.vx*=-.3}
      else{if(!V.vy)continue;V.y=V.vy>0?y-BR-.01:y+CS+BR+.01;if(Math.abs(V.vy)>25)beep(200,.02,'square');V.vy*=-.3}}}
  };
// finger fallback: hold and the ball rolls toward the finger
cv.addEventListener('pointerdown',()=>{V.down=1});
cv.addEventListener('pointermove',e=>{if(!snap||snap.g!=='tilt'||!V.down)return;V.hold=world(e)});
addEventListener('pointerup',()=>{V.down=0});addEventListener('pointercancel',()=>{V.down=0});
})();
