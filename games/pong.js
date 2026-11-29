'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🏓 PONG ----- each player guards one side: bottom, top, left, right
let hitsSeen=0,missSeen=0;
const PL=26,BR=2.4,T=13,MY=(T+H)/2; // T = top of the court (below the score bar)
MG.pong={name:'🏓 Pong',unit:'🏓',len:40,
  how:'Each player guards one side. Slide your finger to move your paddle (the one that says YOU). If the ball gets past someone, everyone else gets a point!',
  reset(){hitsSeen=0;missSeen=0},
  init(G){G.ball={x:W/2,y:MY,vx:0,vy:0};G.wait=1.2},
  add(G,id){const used=Object.values(G.p).map(p=>p.side),side=[0,1,2,3].find(k=>!used.includes(k));
    const p=G.p[id];p.side=side==null?-1:side;p.pos=p.tx=p.side<2?W/2:MY},
  input(G,id,x,y){const p=G.p[id];p.tx=p.side<2?x:y},
  owner(G,k){for(const id in G.p)if(G.p[id].side===k)return id;return null},
  serve(G){const owned=Object.values(G.p).filter(p=>p.side>=0).map(p=>p.side),k=owned.length?owned[Math.random()*owned.length|0]:0,
      a=(Math.random()-.5)*1,sp=50;
    const dir=[[0,1],[0,-1],[-1,0],[1,0]][k];G.ball={x:W/2,y:MY,vx:dir[0]*sp*Math.cos(a)+(dir[1]?sp*Math.sin(a):0),vy:dir[1]*sp*Math.cos(a)+(dir[0]?sp*Math.sin(a):0)}},
  tick(G,dt){const b=G.ball;
    for(const id in G.p){const p=G.p[id];if(p.side<0)continue;const L=lvl(id);
      if(L>=0){if(p.err==null||Math.random()<dt*1.5)p.err=(Math.random()-.5)*[30,14,4][L];p.tx=(p.side<2?b.x:b.y)+p.err}
      const lo=p.side<2?PL/2:T+PL/2,hi=p.side<2?W-PL/2:H-PL/2,st=dt*(L<0?160:[45,70,100][L]),d=p.tx-p.pos;
      p.pos+=Math.abs(d)<st?d:Math.sign(d)*st;p.pos=Math.max(lo,Math.min(hi,p.pos))}
    if(G.wait>0){G.wait-=dt;if(G.wait<=0)this.serve(G);return}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    // side k: is the ball at that side's line, moving toward it?
    const at=[b.y>=H-6-BR&&b.vy>0,b.y<=T+6+BR&&b.vy<0,b.x<=6+BR&&b.vx<0,b.x>=W-6-BR&&b.vx>0],
      past=[b.y>H-6-BR+3,b.y<T+6+BR-3,b.x<6+BR-3,b.x>W-6-BR+3],out=[b.y>H+4,b.y<T-4,b.x<-4,b.x>W+4];
    for(let k=0;k<4;k++){if(!at[k])continue;const own=this.owner(G,k);
      if(own==null){if(k<2)b.vy=-b.vy;else b.vx=-b.vx;continue} // no player here: it's a wall
      const p=G.p[own],along=k<2?b.x:b.y;
      if(!past[k]&&Math.abs(along-p.pos)<PL/2+BR){const off=(along-p.pos)/(PL/2),sp=Math.min(130,Math.hypot(b.vx,b.vy)*1.07);
        let nx=k<2?off*.8:(k===2?1:-1),ny=k<2?(k===0?-1:1):off*.8;
        // never bounce perfectly straight, or the ball can get stuck going back and forth
        const tilt=v=>Math.abs(v)<.35?(v<0||(!v&&Math.random()<.5)?-.35:.35):v;if(k<2)nx=tilt(nx);else ny=tilt(ny);const n=Math.hypot(nx,ny);b.vx=nx/n*sp;b.vy=ny/n*sp;G.hits=(G.hits||0)+1}
      else if(out[k]){for(const id in G.p)if(id!==own)G.p[id].s++;G.missed=own;G.misses=(G.misses||0)+1;G.ball={x:W/2,y:MY,vx:0,vy:0};G.wait=1.2;return}}
  },
  snap(G){return {b:[+G.ball.x.toFixed(1),+G.ball.y.toFixed(1)],p:Object.entries(G.p).map(([id,p])=>[id,p.side,+p.pos.toFixed(1)]),h:G.hits||0,m:G.misses||0,mi:G.missed||''}},
  draw(c,s){
    c.fillStyle='#1b4965';round(c,0,T,W,H-T,6);c.fill();c.strokeStyle='#ffffff33';c.lineWidth=1;c.setLineDash([3,3]);
    c.beginPath();c.moveTo(0,MY);c.lineTo(W,MY);c.stroke();c.setLineDash([]);
    const owned={};for(const [id,side] of s.p)if(side>=0)owned[side]=id;
    c.fillStyle='#bfd7ea';[[0,H-3,W,3],[0,T,W,3],[0,T,3,H-T],[W-3,T,3,H-T]].forEach((r,k)=>{if(owned[k]==null)c.fillRect(...r)});
    for(const [id,side,pos] of s.p){const pl=players[id];if(!pl||side<0)continue;const o=smooth(id,pos,0),q=o.x;
      const r=side===0?[q-PL/2,H-7.5,PL,3]:side===1?[q-PL/2,T+4.5,PL,3]:side===2?[4.5,q-PL/2,3,PL]:[W-7.5,q-PL/2,3,PL];
      if(id===net.id){c.fillStyle='#fff';round(c,r[0]-1,r[1]-1,r[2]+2,r[3]+2,2);c.fill()}
      c.fillStyle=pl.color;round(c,...r,1.5);c.fill();
      const lx=side<2?q:side===2?12:W-12,ly=side===0?H-13:side===1?T+13:q;c.font='6px sans-serif';c.fillText(pl.pet,lx,ly);
      if(id===net.id){c.font='bold 3.6px sans-serif';c.fillStyle='#fff';c.fillText('YOU',lx,ly+(side===1?6:-6))}}
    if(s.h>hitsSeen){beep(700,.05,'square');hitsSeen=s.h}if(s.m>missSeen){missSeen=s.m;beep(s.mi===net.id?180:520,.2,s.mi===net.id?'sawtooth':'triangle')}
    const b=smooth('ball',s.b[0],s.b[1],.6);c.fillStyle='#fff';c.beginPath();c.arc(b.x,b.y,BR,0,7);c.fill();
  }};
