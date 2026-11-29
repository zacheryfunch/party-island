'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- ⭐ STAR GRAB -----
MG.stars={name:'⭐ Star Grab',unit:'⭐',len:30,
  how:'Drag your finger and your animal follows it. Catch the falling stars! ⭐ = 1 point, 🌟 = 3 points. Bump your friends out of the way!',
  init(G){G.stars=[];G.next=0;G.sid=0},
  add(G,id){const n=Object.keys(G.p).length-1,x=20+(n%4)*20;Object.assign(G.p[id],{x,y:H-25,tx:x,ty:H-25})},
  input(G,id,x,y){const p=G.p[id];p.tx=x;p.ty=Math.max(0,y-10)}, // aim above the finger so it doesn't hide the animal
  tick(G,dt){
    for(const id in G.p){const L=lvl(id);if(L<0)continue;const p=G.p[id];p.think=(p.think||0)-dt;
      if(p.think<=0){p.think=[.7,.45,.25][L]+Math.random()*.3;const st=G.stars.filter(s=>s.y>0&&s.y<H-10);
        if(st.length){st.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
          const s=Math.random()<[.5,.3,.1][L]?st[Math.random()*st.length|0]:st[0];p.tx=s.x;p.ty=Math.min(H-R,s.y+s.v*.6)}
        else{p.tx=10+Math.random()*80;p.ty=H-40+Math.random()*30}}}
    for(const id in G.p){const L=lvl(id),p=G.p[id],dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),st=SPEED*dt*(L<0?1:[.5,.7,.9][L]);
      if(d>st){p.x+=dx/d*st;p.y+=dy/d*st}else{p.x=p.tx;p.y=p.ty}}
    const ids=Object.keys(G.p); // bump into each other
    for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=G.p[ids[i]],b=G.p[ids[j]],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01;
      if(d<R*2){const o=(R*2-d)/2,ux=dx/d,uy=dy/d;a.x-=ux*o*1.6;a.y-=uy*o*1.6;b.x+=ux*o*1.6;b.y+=uy*o*1.6}}
    for(const id in G.p){const p=G.p[id];p.x=Math.max(R,Math.min(W-R,p.x));p.y=Math.max(R+12,Math.min(H-R,p.y))}
    G.next-=dt;if(G.next<=0){G.next=.35+Math.random()*.35;const big=Math.random()<.12;
      G.stars.push({i:G.sid++,x:8+Math.random()*(W-16),y:-4,v:(big?28:16)+Math.random()*12,b:big?1:0})}
    G.stars=G.stars.filter(s=>{s.y+=s.v*dt;if(s.y>H+6)return false;
      for(const id in G.p){const p=G.p[id];if(Math.hypot(p.x-s.x,p.y-s.y)<R+4){p.s+=s.b?3:1;return false}}return true});
  },
  snap(G){return {p:Object.entries(G.p).map(([id,p])=>[id,+p.x.toFixed(1),+p.y.toFixed(1)]),st:G.stars.map(s=>[s.i,+s.x.toFixed(1),+s.y.toFixed(1),s.b])}},
  draw(c,s){
    c.fillStyle='#f3d98b';round(c,0,0,W,H,10);c.fill();c.fillStyle='#8fd16a';round(c,4,4,W-8,H-8,8);c.fill();
    c.fillStyle='#7cc45a';for(let i=0;i<14;i++){c.beginPath();c.arc((i*37)%W,(i*53)%H,6,0,7);c.fill()}
    for(const t of s.st){c.font=(t[3]?12:8)+'px sans-serif';c.fillText(t[3]?'🌟':'⭐',t[1],t[2])}
    for(const [id,x,y] of s.p){const pl=players[id];if(!pl)continue;const o=smooth(id,x,y);
      if(id===net.id){c.fillStyle='#fff';c.beginPath();c.arc(o.x,o.y,R+1.4,0,7);c.fill()}
      c.fillStyle=pl.color;c.beginPath();c.arc(o.x,o.y,R,0,7);c.fill();c.font='8px sans-serif';c.fillText(pl.pet,o.x,o.y+.5);
      c.font='bold 3.6px sans-serif';c.fillStyle='#17324d';c.fillText(pl.name,o.x,o.y+R+3.5)}
  }};
