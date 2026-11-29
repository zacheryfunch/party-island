// =====================================================================
// Party Island — 8 extra mini games
//   💥 Bumper Island · 💣 Hot Potato · 🎨 Paint the Floor · 🌋 Lava Hop
//   👑 King of the Hill · 🎣 Fishing Frenzy · 🍉 Fruit Slice · 🧠 Memory Match
//
// They live in this separate file so they never clash with work on index.html.
// To switch them on, index.html needs ONE line, right after its main <script>…</script>:
//     <script src="minigames.js"></script>
//
// Snapshot keys must not reuse t, g, len, seed, time, cd or sc (index.html uses those).
// Same plan as the other games: the host runs everything (MG.<id>.init/add/input/tick/snap/draw),
// the phones only send their finger. Memory Match sends taps as x+1000 through the normal finger message.
// =====================================================================
(function(){
'use strict';
if(typeof MG==='undefined'||typeof GAMES==='undefined')return; // index.html didn't load first

// ---------- shared helpers ----------
const TOP=14;                                     // the score bar sits above this line
const r1=v=>Math.round(v*10)/10;
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const SPOTS=[[28,50],[72,50],[28,125],[72,125]];
function spot(G,id,x,y){const n=Object.keys(G.p).length-1,s=SPOTS[n%4];
  Object.assign(G.p[id],{x:x==null?s[0]:x,y:y==null?s[1]:y,vx:0,vy:0,frozen:0});G.p[id].tx=G.p[id].x;G.p[id].ty=G.p[id].y}
function think(p,dt,base){p.th=(p.th||0)-dt;if(p.th>0)return false;p.th=base*(.75+Math.random()*.5);return true}
function clampIn(p,x0,y0,x1,y1){if(p.x<x0){p.x=x0;p.vx=Math.abs(p.vx)*.3}if(p.x>x1){p.x=x1;p.vx=-Math.abs(p.vx)*.3}
  if(p.y<y0){p.y=y0;p.vy=Math.abs(p.vy)*.3}if(p.y>y1){p.y=y1;p.vy=-Math.abs(p.vy)*.3}}
// little events (sounds, "+1" pop-ups) sent from the host to every phone
function ev(G,k,id,x,y,v){G.evn=(G.evn||0)+1;(G.ev=G.ev||[]).push([G.evn,k,id||'',r1(x||0),r1(y||0),v||0]);if(G.ev.length>14)G.ev.shift()}
// animals glide toward where the finger is (slippery when acc is small)
function steer(G,dt,max,acc){
  for(const id in G.p){const p=G.p[id];if(p.out)continue;
    if(p.frozen>0){p.frozen-=dt;p.vx*=.85;p.vy*=.85}
    else{const L=lvl(id),m=max*(L<0?1:[.55,.75,.92][L])*(p.fast||1),dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),sp=Math.min(m,d*5),k=Math.min(1,dt*acc);
      p.vx+=((d?dx/d*sp:0)-p.vx)*k;p.vy+=((d?dy/d*sp:0)-p.vy)*k}
    p.x+=p.vx*dt;p.y+=p.vy*dt}}
// animals bump into each other; e > 1 = extra bouncy. onHit(a,b) is told who touched who.
function bump(G,e,onHit){const ids=Object.keys(G.p).filter(id=>!G.p[id].out);
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const A=G.p[ids[i]],B=G.p[ids[j]],dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;
    if(d>=R*2)continue;const ux=dx/d,uy=dy/d,o=(R*2-d)/2;
    const ma=A.shield>0?0:1,mb=B.shield>0?0:1,tot=(ma+mb)||1; // a shielded animal can't be pushed
    A.x-=ux*o*2*ma/tot;A.y-=uy*o*2*ma/tot;B.x+=ux*o*2*mb/tot;B.y+=uy*o*2*mb/tot;
    const vr=(B.vx-A.vx)*ux+(B.vy-A.vy)*uy;
    if(vr<0){const jj=-(1+e)*vr;A.vx-=jj*ux*ma/tot;A.vy-=jj*uy*ma/tot;B.vx+=jj*ux*mb/tot;B.vy+=jj*uy*mb/tot}
    A.hitBy=ids[j];A.hitT=G.t;B.hitBy=ids[i];B.hitT=G.t;if(onHit)onHit(ids[i],ids[j])}}

// ---------- drawing helpers (every phone) ----------
const V={seed:0,seen:0,pops:[],tick:0};
function fresh(s){if(V.seed!==s.seed){V.seed=s.seed;V.pops=[];V.tick=0;V.seen=Math.max(0,...(s.e||[]).map(e=>e[0]))}}
function events(s,fn){for(const e of s.e||[])if(e[0]>V.seen){V.seen=e[0];fn(e[1],e[2],e[3],e[4],e[5])}}
function pop(text,x,y,col){V.pops.push({text,x,y,col:col||'#fff',t:performance.now()})}
function drawPops(c){const now=performance.now();V.pops=V.pops.filter(p=>now-p.t<900);
  for(const p of V.pops){const k=(now-p.t)/900;c.globalAlpha=1-k;c.font='bold 6px sans-serif';c.lineWidth=1.2;c.strokeStyle='#0008';
    c.strokeText(p.text,p.x,p.y-k*10);c.fillStyle=p.col;c.fillText(p.text,p.x,p.y-k*10)}c.globalAlpha=1}
function pet(c,id,x,y,o){o=o||{};const pl=players[id];if(!pl)return;const r=o.r||R;c.globalAlpha=o.a==null?1:o.a;
  if(id===net.id){c.fillStyle='#fff';c.beginPath();c.arc(x,y,r+1.4,0,7);c.fill()}
  c.fillStyle=pl.color;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.font=(r*1.33)+'px sans-serif';c.fillText(o.face||pl.pet,x,y+.5);
  if(!o.noName){c.font='bold 3.6px sans-serif';c.fillStyle=o.light?'#fff':'#17324d';c.fillText(pl.name,x,y+r+3.5)}c.globalAlpha=1}
// a short "how to play" bubble during the countdown and the first seconds
function hint(c,s,lines){if(!(s.cd>0||s.time>s.len-2))return;c.font='bold 5px sans-serif';
  const w=Math.max(...lines.map(l=>c.measureText(l).width))+8,h=lines.length*7+3,y=H*.68;
  c.fillStyle='#000b';round(c,W/2-w/2,y-h/2,w,h,4);c.fill();c.fillStyle='#fff';lines.forEach((l,i)=>c.fillText(l,W/2,y-h/2+5+i*7))}
function meSound(id,f,d,t){if(id===net.id)beep(f,d,t)}

// =====================================================================
// 💥 BUMPER ISLAND — the island shrinks; stay on it for points, push others into the sea
// =====================================================================
const BX=50,BY=88;
MG.bump={len:40,
  init(G){G.rad=44},
  add(G,id){const n=Object.keys(G.p).length-1,a=n*Math.PI/2+Math.PI/4;spot(G,id,BX+Math.cos(a)*20,BY+Math.sin(a)*20);Object.assign(G.p[id],{out:0,shield:0,clock:0})},
  input(G,id,x,y){const p=G.p[id];p.tx=x;p.ty=y-10},
  tick(G,dt){G.rad=44-24*Math.min(1,G.t/G.len);
    for(const id in G.p){const L=lvl(id),p=G.p[id];if(L<0||p.out||!think(p,dt,[.9,.6,.35][L]))continue;
      const others=Object.keys(G.p).filter(o=>o!==id&&!G.p[o].out&&!(G.p[o].shield>0)),fromC=Math.hypot(p.x-BX,p.y-BY);
      if(fromC>G.rad-9){p.tx=BX+rand(-4,4);p.ty=BY+rand(-4,4)}
      else if(others.length&&Math.random()<[.5,.75,.9][L]){
        const o=G.p[others.sort((a,b)=>dist(G.p[a],p)-dist(G.p[b],p))[0]],dx=o.x-BX,dy=o.y-BY,d=Math.hypot(dx,dy)||1,k=Math.min(d+10,G.rad-4)/d;
        p.tx=BX+dx*k;p.ty=BY+dy*k}                   // charge through them, toward the water
      else{const a=rand(0,7),d=rand(0,G.rad*.5);p.tx=BX+Math.cos(a)*d;p.ty=BY+Math.sin(a)*d}}
    steer(G,dt,80,4);bump(G,1.5);
    for(const id in G.p){const p=G.p[id];
      if(p.out){p.out-=dt;if(p.out<=0){p.out=0;p.x=BX+rand(-5,5);p.y=BY+rand(-5,5);p.vx=p.vy=0;p.shield=1.5;if(lvl(id)>=0){p.tx=p.x;p.ty=p.y}}continue}
      p.shield=Math.max(0,(p.shield||0)-dt);
      if(Math.hypot(p.x-BX,p.y-BY)>G.rad+2){p.out=2;p.vx=p.vy=0;ev(G,'fall',id,p.x,p.y);
        const k=p.hitBy&&G.p[p.hitBy];if(k&&G.t-p.hitT<1.5&&!k.out){k.s+=3;ev(G,'ko',p.hitBy,k.x,k.y)}}
      else{p.clock+=dt;if(p.clock>=2){p.clock-=2;p.s++;ev(G,'pt',id,p.x,p.y)}}}},
  snap(G){return {r:r1(G.rad),e:G.ev||[],p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y),p.out>0?1:0,p.shield>0?1:0])}},
  draw(c,s){fresh(s);
    c.fillStyle='#3fa7ff';c.fillRect(0,0,W,H);c.strokeStyle='#ffffff44';c.lineWidth=.8;
    for(let i=0;i<9;i++){const y=18+i*17,o=(performance.now()/400+i)%6;c.beginPath();for(let x=-6;x<W+6;x+=6)c.arc(x+o,y,3,Math.PI,0);c.stroke()}
    c.fillStyle='#f3d98b';c.beginPath();c.arc(BX,BY,s.r+3,0,7);c.fill();c.fillStyle='#8fd16a';c.beginPath();c.arc(BX,BY,s.r,0,7);c.fill();
    c.font='8px sans-serif';c.fillText('🌴',BX,BY);
    for(const [id,x,y,out,sh] of s.p){const o=smooth(id,x,y);
      if(out){c.font='9px sans-serif';c.fillText('💦',o.x,o.y);continue}
      if(sh){c.strokeStyle='#fff';c.lineWidth=.8;c.setLineDash([1.5,1.5]);c.beginPath();c.arc(o.x,o.y,R+2.5,0,7);c.stroke();c.setLineDash([])}
      pet(c,id,o.x,o.y)}
    events(s,(k,id,x,y)=>{if(k==='fall'){pop('💦',x,y);beep(id===net.id?150:300,.25,'sawtooth')}
      else if(k==='ko'){pop('+3',x,y,'#ffe066');meSound(id,1100,.15,'triangle')}
      else if(k==='pt'&&id===net.id){pop('+1',x,y,'#6dff7a');beep(880,.06,'triangle')}});
    drawPops(c);hint(c,s,['Stay on the island for points!','Push the others into the sea 💦']);
  }};

// =====================================================================
// 💣 HOT POTATO — bump someone to pass the bomb; everyone else scores when it goes BOOM
// =====================================================================
MG.potato={len:45,
  init(G){G.bomb='';G.fuse=0;G.full=1;G.next=1.2;G.pass=0},
  add(G,id){spot(G,id)},
  input(G,id,x,y){const p=G.p[id];p.tx=x;p.ty=y-10},
  give(G,id){G.bomb=id;G.full=G.fuse=Math.min(rand(5,10),G.len*.35);G.pass=.8;ev(G,'get',id)},
  tick(G,dt){const ids=Object.keys(G.p);
    if(!G.bomb||!G.p[G.bomb]){G.bomb='';G.next-=dt;if(G.next<=0){const ok=ids.filter(id=>!(G.p[id].frozen>0));if(ok.length)this.give(G,pick(ok))}}
    else{G.fuse-=dt;G.pass-=dt;
      if(G.fuse<=0){const h=G.p[G.bomb];for(const id of ids)if(id!==G.bomb)G.p[id].s++;
        h.frozen=1.6;ev(G,'boom',G.bomb,h.x,h.y);G.bomb='';G.next=1.6}}
    for(const id of ids){const p=G.p[id],L=lvl(id);p.fast=id===G.bomb?1.15:1;
      if(L<0||!think(p,dt,[.6,.4,.25][L]))continue;
      if(id===G.bomb){const o=ids.filter(q=>q!==id&&!(G.p[q].frozen>0)).map(q=>G.p[q]).sort((a,b)=>dist(a,p)-dist(b,p))[0];
        if(o){const e=[14,7,2][L];p.tx=o.x+o.vx*.3+rand(-e,e);p.ty=o.y+o.vy*.3+rand(-e,e)}}
      else if(G.bomb&&Math.random()<[.6,.85,1][L]){const h=G.p[G.bomb];let dx=p.x-h.x,dy=p.y-h.y;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
        let tx=p.x+dx*35,ty=p.y+dy*35;if(tx<8||tx>W-8){tx=p.x;ty=p.y+(dy>=0?35:-35)}if(ty<TOP+8||ty>H-8){ty=p.y;tx=p.x+(dx>=0?35:-35)}
        p.tx=Math.max(8,Math.min(W-8,tx));p.ty=Math.max(TOP+8,Math.min(H-8,ty))}
      else{p.tx=rand(15,85);p.ty=rand(30,145)}}
    steer(G,dt,75,9);
    bump(G,1.1,(a,b)=>{if(G.pass>0||(G.bomb!==a&&G.bomb!==b))return;const to=G.bomb===a?b:a;if(G.p[to].frozen>0)return;
      G.bomb=to;G.pass=.7;ev(G,'pass',to)});
    for(const id of ids)clampIn(G.p[id],R,TOP+R,W-R,H-R)},
  snap(G){return {b:G.bomb,f:Math.max(0,Math.round(G.fuse/G.full*100)/100),e:G.ev||[],p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y),p.frozen>0?1:0])}},
  draw(c,s){fresh(s);
    c.fillStyle='#f3d98b';round(c,0,0,W,H,10);c.fill();c.fillStyle='#e9c46a';for(let i=0;i<16;i++){c.beginPath();c.arc((i*41)%W,20+(i*67)%(H-20),2,0,7);c.fill()}
    const now=performance.now();
    for(const [id,x,y,fz] of s.p){const o=smooth(id,x,y);pet(c,id,o.x,o.y,{face:fz?'😵':null});
      if(id===s.b){const hot=s.f<.3,wob=hot?Math.sin(now/40)*.8:0;
        if(hot){c.fillStyle='#ff450055';c.beginPath();c.arc(o.x,o.y,R+3+Math.sin(now/60)*1.5,0,7);c.fill()}
        c.font='8px sans-serif';c.fillText('💣',o.x+wob,o.y-R-4)}}
    if(s.b&&s.cd<=0){const gap=120+s.f*650;if(now-V.tick>gap){V.tick=now;beep(s.f<.3?900:700,.04,'square')}}
    events(s,(k,id,x,y)=>{if(k==='boom'){pop('💥',x,y);beep(90,.5,'sawtooth');setTimeout(()=>beep(60,.4,'sawtooth'),80)}
      else if(k==='pass'||k==='get'){beep(id===net.id?400:650,.08,'triangle');if(id===net.id)pop('You have it!',W/2,H*.4,'#ff8a3d')}});
    drawPops(c);hint(c,s,['Got the 💣? Bump someone to pass it!','Don’t hold it when it goes BOOM']);
  }};

// =====================================================================
// 🎨 PAINT THE FLOOR — paint squares your colour; most squares wins
// =====================================================================
const PC=10,PR=14,PS=10,PY=16;
const cellAt=(x,y)=>Math.max(0,Math.min(PR-1,Math.floor((y-PY)/PS)))*PC+Math.max(0,Math.min(PC-1,Math.floor(x/PS)));
MG.paint={len:35,
  init(G){G.grid=new Array(PC*PR).fill(-1);G.slot={};G.n=0},
  add(G,id){spot(G,id);G.slot[id]=G.n++},
  input(G,id,x,y){const p=G.p[id];p.tx=x;p.ty=y-10},
  tick(G,dt){const ids=Object.keys(G.p);
    for(const id of ids){const L=lvl(id),p=G.p[id];if(L<0||!think(p,dt,[.8,.5,.3][L]))continue;
      const me=G.slot[id],list=[];
      G.grid.forEach((v,i)=>{if(v===me)return;const x=(i%PC+.5)*PS,y=PY+(Math.floor(i/PC)+.5)*PS;list.push([Math.hypot(x-p.x,y-p.y)-(v>=0?6:0),x,y])});
      if(list.length){list.sort((a,b)=>a[0]-b[0]);const t=list[Math.min(list.length-1,Math.random()*[6,3,1][L]|0)];p.tx=t[1];p.ty=t[2]}}
    steer(G,dt,60,10);bump(G,1);
    const cnt={};for(const id of ids){const p=G.p[id];clampIn(p,R,PY+R*.5,W-R,PY+PR*PS-R*.5);G.grid[cellAt(p.x,p.y)]=G.slot[id]}
    for(const v of G.grid)if(v>=0)cnt[v]=(cnt[v]||0)+1;for(const id of ids)G.p[id].s=cnt[G.slot[id]]||0},
  snap(G){return {gr:G.grid.map(v=>v<0?'.':v).join(''),p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y),G.slot[id]])}},
  draw(c,s){fresh(s);
    c.fillStyle='#5c4033';c.fillRect(0,0,W,H);const col={};for(const q of s.p){const pl=players[q[0]];if(pl)col[q[3]]=pl.color}
    for(let i=0;i<PC*PR;i++){const v=s.gr[i],x=(i%PC)*PS,y=PY+Math.floor(i/PC)*PS;
      c.fillStyle=v==='.'?'#fff7e0':(col[v]||'#bbb');round(c,x+.5,y+.5,PS-1,PS-1,1.5);c.fill()}
    for(const [id,x,y] of s.p){const o=smooth(id,x,y);pet(c,id,o.x,o.y,{light:false})}
    hint(c,s,['Run around and paint','the floor your colour! 🎨']);
  }};

// =====================================================================
// 🌋 LAVA HOP — collect coins; orange tiles turn into lava, so jump off them!
// =====================================================================
const LC=5,LR=7,LS=20,LY=16;
const tileAt=(x,y)=>Math.max(0,Math.min(LR-1,Math.floor((y-LY)/LS)))*LC+Math.max(0,Math.min(LC-1,Math.floor(x/LS)));
const tileXY=i=>[(i%LC+.5)*LS,LY+(Math.floor(i/LC)+.5)*LS];
MG.lava={len:40,
  init(G){G.tiles=Array.from({length:LC*LR},()=>({k:0,t:0}));G.wave=2;G.coins=[];G.cid=0;G.cnext=0},
  add(G,id){spot(G,id);G.p[id].safe=0},
  input(G,id,x,y){const p=G.p[id];p.tx=x;p.ty=y-10},
  tick(G,dt){const prog=Math.min(1,G.t/G.len),T=G.tiles,ids=Object.keys(G.p);
    for(const t of T){if(t.k){t.t-=dt;if(t.t<=0){if(t.k===1){t.k=2;t.t=2.6}else t.k=0}}}
    G.wave-=dt;if(G.wave<=0){G.wave=3.4-1.5*prog;const safe=[];T.forEach((t,i)=>{if(!t.k)safe.push(i)});
      for(let i=safe.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[safe[i],safe[j]]=[safe[j],safe[i]]}
      safe.slice(0,Math.max(0,Math.min(Math.round(5+9*prog),safe.length-8))).forEach(i=>{T[i].k=1;T[i].t=1.7-.5*prog});ev(G,'warn')}
    G.cnext-=dt;if(G.coins.length<4&&G.cnext<=0){G.cnext=.7;const free=[];T.forEach((t,i)=>{if(!t.k&&!G.coins.some(c=>c.tile===i))free.push(i)});
      if(free.length){const i=pick(free),[x,y]=tileXY(i);G.coins.push({i:G.cid++,tile:i,x:x+rand(-4,4),y:y+rand(-4,4)})}}
    for(const id of ids){const L=lvl(id),p=G.p[id];if(L<0||!think(p,dt,[.7,.45,.25][L]))continue;
      const here=T[tileAt(p.x,p.y)];
      if(here.k&&Math.random()<[.6,.85,1][L]){let best=null,bd=1e9;T.forEach((t,i)=>{if(t.k)return;const [x,y]=tileXY(i),d=Math.hypot(x-p.x,y-p.y);if(d<bd){bd=d;best=[x,y]}});
        if(best){p.tx=best[0];p.ty=best[1]}}
      else{const ok=G.coins.filter(c=>T[c.tile].k===0||(L<2&&T[c.tile].k===1)).sort((a,b)=>dist(a,p)-dist(b,p));
        if(ok.length){const c=ok[Math.random()<[.4,.2,0][L]?ok.length-1:0];p.tx=c.x;p.ty=c.y}}}
    steer(G,dt,65,10);bump(G,1);
    for(const id of ids){const p=G.p[id];clampIn(p,R,LY+R*.5,W-R,LY+LR*LS-R*.5);p.safe-=dt;
      if(T[tileAt(p.x,p.y)].k===2&&!(p.frozen>0)&&p.safe<=0){p.frozen=1.4;p.safe=2.6;const lost=Math.min(2,p.s);p.s-=lost;ev(G,'burn',id,p.x,p.y,lost)}
      if(!(p.frozen>0))G.coins=G.coins.filter(c=>{if(Math.hypot(c.x-p.x,c.y-p.y)<R+3){p.s++;ev(G,'coin',id,c.x,c.y);return false}return true})}},
  snap(G){return {tl:G.tiles.map(t=>t.k).join(''),c:G.coins.map(c=>[c.i,r1(c.x),r1(c.y)]),e:G.ev||[],p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y),p.frozen>0?1:0])}},
  draw(c,s){fresh(s);const now=performance.now(),blink=Math.sin(now/90)>0;
    c.fillStyle='#3d1f14';c.fillRect(0,0,W,H);
    for(let i=0;i<LC*LR;i++){const k=+s.tl[i],x=(i%LC)*LS,y=LY+Math.floor(i/LC)*LS;
      c.fillStyle=k===2?'#ff4500':k===1?(blink?'#ffb347':'#ffd27a'):'#8fd16a';round(c,x+1,y+1,LS-2,LS-2,3);c.fill();
      if(k===2){c.fillStyle='#ffd60a88';c.beginPath();c.arc(x+LS/2+Math.sin(now/200+i)*4,y+LS/2+Math.cos(now/170+i)*4,3,0,7);c.fill()}
      if(k===1){c.font='6px sans-serif';c.fillText('⚠️',x+LS/2,y+LS/2)}}
    for(const [i,x,y] of s.c){c.fillStyle='#ffd60a';c.beginPath();c.arc(x,y,3.2,0,7);c.fill();c.strokeStyle='#c99700';c.lineWidth=.7;c.stroke();
      c.fillStyle='#fff8';c.beginPath();c.arc(x-1,y-1,1,0,7);c.fill()}
    for(const [id,x,y,fz] of s.p){const o=smooth(id,x,y);pet(c,id,o.x,o.y,{face:fz?'🥵':null,light:true})}
    events(s,(k,id,x,y,v)=>{if(k==='warn')beep(330,.08,'square');
      else if(k==='burn'){pop(v?'🔥 −'+v:'🔥',x,y,'#ffb347');beep(id===net.id?140:260,.3,'sawtooth')}
      else if(k==='coin'){pop('+1',x,y,'#ffe066');meSound(id,988,.08,'triangle')}});
    drawPops(c);hint(c,s,['Collect the gold coins!','⚠️ Orange = lava soon. Run! 🌋']);
  }};

// =====================================================================
// 👑 KING OF THE HILL — stand in the moving gold circle. Alone = 2 points a second, shared = 1
// =====================================================================
MG.hill={len:40,
  init(G){G.h={x:50,y:88,vx:11,vy:8,r:16};G.clock=0;G.in=[]},
  add(G,id){spot(G,id)},
  input(G,id,x,y){const p=G.p[id];p.tx=x;p.ty=y-10},
  tick(G,dt){const h=G.h,sp=11+10*Math.min(1,G.t/G.len),ids=Object.keys(G.p);
    if(Math.random()<dt*.35){const a=Math.atan2(h.vy,h.vx)+rand(-1.4,1.4);h.vx=Math.cos(a);h.vy=Math.sin(a)}
    const m=Math.hypot(h.vx,h.vy)||1;h.vx=h.vx/m*sp;h.vy=h.vy/m*sp;h.x+=h.vx*dt;h.y+=h.vy*dt;
    if(h.x<h.r||h.x>W-h.r){h.vx=-h.vx;h.x=Math.max(h.r,Math.min(W-h.r,h.x))}
    if(h.y<TOP+h.r||h.y>H-h.r){h.vy=-h.vy;h.y=Math.max(TOP+h.r,Math.min(H-h.r,h.y))}
    for(const id of ids){const L=lvl(id),p=G.p[id];if(L<0||!think(p,dt,[.7,.45,.25][L]))continue;
      const e=[9,5,1.5][L],rival=L===2&&!G.in.includes(id)&&G.in.length===1?G.p[G.in[0]]:null;
      if(rival){p.tx=rival.x+(rival.x-h.x)*.6;p.ty=rival.y+(rival.y-h.y)*.6}
      else{p.tx=h.x+h.vx*[.2,.4,.6][L]+rand(-e,e);p.ty=h.y+h.vy*[.2,.4,.6][L]+rand(-e,e)}}
    steer(G,dt,70,6);bump(G,1.4);for(const id of ids)clampIn(G.p[id],R,TOP+R,W-R,H-R);
    G.in=ids.filter(id=>Math.hypot(G.p[id].x-h.x,G.p[id].y-h.y)<h.r);
    G.clock+=dt;if(G.clock>=1){G.clock-=1;const v=G.in.length===1?2:1;for(const id of G.in){const p=G.p[id];p.s+=v;ev(G,'pt',id,p.x,p.y,v)}}},
  snap(G){return {h:[r1(G.h.x),r1(G.h.y),G.h.r],in:G.in,e:G.ev||[],p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y)])}},
  draw(c,s){fresh(s);const now=performance.now();
    c.fillStyle='#8fd16a';round(c,0,0,W,H,10);c.fill();c.fillStyle='#7cc45a';for(let i=0;i<14;i++){c.beginPath();c.arc((i*37)%W,(i*53)%H,6,0,7);c.fill()}
    const h=smooth('hill',s.h[0],s.h[1],.5);
    c.fillStyle='#ffd60a55';c.beginPath();c.arc(h.x,h.y,s.h[2]+Math.sin(now/200)*1,0,7);c.fill();
    c.strokeStyle='#ffd60a';c.lineWidth=1.4;c.setLineDash([3,2]);c.beginPath();c.arc(h.x,h.y,s.h[2],0,7);c.stroke();c.setLineDash([]);
    if(!s.in.length){c.font='8px sans-serif';c.fillText('👑',h.x,h.y)}
    for(const [id,x,y] of s.p){const o=smooth(id,x,y);pet(c,id,o.x,o.y);
      if(s.in.length===1&&s.in[0]===id){c.font='7px sans-serif';c.fillText('👑',o.x,o.y-R-3.5)}}
    events(s,(k,id,x,y,v)=>{if(k==='pt'){pop('+'+v,x,y-4,v>1?'#ffe066':'#fff');meSound(id,v>1?1100:800,.08,'triangle')}});
    drawPops(c);hint(c,s,['Stand in the gold circle 👑','Alone = 2 points, shared = 1']);
  }};

// =====================================================================
// 🎣 FISHING FRENZY — drag your hook onto fish. 🐟 1 · 🐠 2 · 🐡 3. The 🦈 scares your hook away!
// =====================================================================
const DOCK=26,FISH=[['🐟',1,.6,13],['🐠',2,.24,17],['🐡',3,.08,24],['🦈',0,.08,15]];
MG.fish={len:40,
  init(G){G.fish=[];G.fid=0;G.next=0},
  add(G,id){const n=Object.keys(G.p).length-1;spot(G,id,20+(n%4)*20,70)},
  input(G,id,x,y){const p=G.p[id];p.tx=x;p.ty=Math.max(DOCK+4,y-10)},
  tick(G,dt){const ids=Object.keys(G.p);
    G.next-=dt;if(G.next<=0&&G.fish.length<10){G.next=rand(.45,.9);let r=Math.random(),k=0;while(k<FISH.length-1&&r>FISH[k][2]){r-=FISH[k][2];k++}
      const dir=Math.random()<.5?1:-1;G.fish.push({i:G.fid++,k,x:dir>0?-6:W+6,y:rand(DOCK+10,H-8),v:dir*FISH[k][3]*rand(.8,1.25),w:rand(0,7)})}
    G.fish=G.fish.filter(f=>{f.x+=f.v*dt;f.y+=Math.sin(G.t*2+f.w)*4*dt;return f.x>-10&&f.x<W+10});
    for(const id of ids){const L=lvl(id),p=G.p[id];if(L<0||!think(p,dt,[.8,.5,.3][L]))continue;
      const shark=G.fish.find(f=>f.k===3&&Math.hypot(f.x-p.x,f.y-p.y)<16);
      if(shark&&L>0){p.ty=Math.max(DOCK+4,Math.min(H-4,p.y+(p.y<shark.y?-18:18)));continue}
      const ok=G.fish.filter(f=>f.k!==3).map(f=>[FISH[f.k][1]*[0,1,1.5][L]+1-Math.hypot(f.x-p.x,f.y-p.y)/12,f]).sort((a,b)=>b[0]-a[0]);
      if(ok.length){const f=Math.random()<[.35,.15,0][L]?pick(ok)[1]:ok[0][1];p.tx=f.x+f.v*.5;p.ty=f.y}}
    steer(G,dt,55,7);
    for(const id of ids){const p=G.p[id];clampIn(p,3,DOCK+3,W-3,H-3);if(p.frozen>0)continue;
      G.fish=G.fish.filter(f=>{if(Math.hypot(f.x-p.x,f.y-p.y)>(f.k===3?8:6))return true;
        if(f.k===3){p.frozen=1.5;ev(G,'shark',id,p.x,p.y);return true}
        p.s+=FISH[f.k][1];ev(G,'catch',id,f.x,f.y,FISH[f.k][1]);return false})}},
  snap(G){return {f:G.fish.map(f=>[f.i,f.k,r1(f.x),r1(f.y),f.v>0?1:0]),e:G.ev||[],p:Object.entries(G.p).map(([id,p])=>[id,r1(p.x),r1(p.y),p.frozen>0?1:0])}},
  draw(c,s){fresh(s);
    c.fillStyle='#bde0fe';c.fillRect(0,0,W,DOCK);const g=c.createLinearGradient(0,DOCK,0,H);g.addColorStop(0,'#2a8fd1');g.addColorStop(1,'#0b3d63');c.fillStyle=g;c.fillRect(0,DOCK,W,H-DOCK);
    c.fillStyle='#c68b59';c.fillRect(0,DOCK-4,W,4);c.fillStyle='#2d6a4f';for(let i=0;i<7;i++){const x=7+i*15;c.fillRect(x,H-10-(i%3)*4,1.6,10+(i%3)*4)}
    for(const [i,k,x,y,right] of s.f){const o=smooth('f'+i,x,y,.6);c.save();c.translate(o.x,o.y);if(right)c.scale(-1,1);c.font=(k===3?11:7)+'px sans-serif';c.fillText(FISH[k][0],0,0);c.restore()}
    for(const [id,x,y,fz] of s.p){const pl=players[id];if(!pl)continue;const o=smooth(id,x,y);
      c.strokeStyle='#ffffffaa';c.lineWidth=.4;c.beginPath();c.moveTo(o.x,DOCK-6);c.lineTo(o.x,o.y);c.stroke();
      pet(c,id,o.x,DOCK-9,{r:4.5,noName:true});
      if(id===net.id){c.fillStyle='#fff';c.beginPath();c.arc(o.x,o.y,3.6,0,7);c.fill()}
      c.fillStyle=pl.color;c.beginPath();c.arc(o.x,o.y,2.7,0,7);c.fill();c.strokeStyle='#ddd';c.lineWidth=.8;c.beginPath();c.arc(o.x,o.y+1.4,1.6,0,Math.PI);c.stroke();
      if(fz){c.font='6px sans-serif';c.fillText('😱',o.x+5,o.y-3)}}
    events(s,(k,id,x,y,v)=>{if(k==='catch'){pop('+'+v,x,y,v>1?'#ffe066':'#fff');meSound(id,700+v*150,.1,'triangle')}
      else if(k==='shark'){pop('🦈!',x,y,'#ff8a8a');meSound(id,160,.3,'sawtooth')}});
    drawPops(c);hint(c,s,['Drag your hook to catch fish 🎣','🐟 1 · 🐠 2 · 🐡 3 · watch out for 🦈']);
  }};

// =====================================================================
// 🍉 FRUIT SLICE — swipe through flying fruit (+1, 🍍 +3), but not the 💣 (−2)
// =====================================================================
const FRUITS=['🍉','🍎','🍊','🍌','🍇','🍓','🍑','🍍','💣']; // 7 = pineapple (+3), 8 = bomb
function segDist(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/l));return Math.hypot(px-(x1+t*dx),py-(y1+t*dy))}
MG.fruit={len:35,
  init(G){G.fr=[];G.fid=0;G.next=.4;G.tr={}},
  add(G,id){G.p[id].last=null;G.tr[id]=[]},
  input(G,id,x,y){const p=G.p[id];if(!p)return;const l=p.last;p.last={x,y,t:G.t};(G.tr[id]=G.tr[id]||[]).push([x,y,G.t]);
    if(l&&G.t-l.t<.2&&Math.hypot(x-l.x,y-l.y)>2)this.cut(G,id,l.x,l.y,x,y)},
  cut(G,id,x1,y1,x2,y2){const p=G.p[id];if(G.t<=0)return;
    G.fr=G.fr.filter(f=>{if(segDist(f.x,f.y,x1,y1,x2,y2)>6.5)return true;
      if(f.k===8){const lost=Math.min(2,p.s);p.s-=lost;ev(G,'bomb',id,f.x,f.y,lost)}else{const v=f.k===7?3:1;p.s+=v;ev(G,'slice',id,f.x,f.y,v)}return false})},
  tick(G,dt){const prog=Math.min(1,G.t/G.len);
    G.next-=dt;if(G.next<=0){G.next=rand(.7,1.3)-prog*.35;const n=1+(Math.random()<.45)+(Math.random()<.25*prog);
      for(let i=0;i<n;i++){const x=rand(15,85),r=Math.random(),k=r<.14?8:r<.2?7:Math.random()*7|0;G.fr.push({i:G.fid++,k,x,y:H+6,vx:(50-x)*.35+rand(-8,8),vy:-rand(108,128)})}}
    G.fr=G.fr.filter(f=>{f.vy+=70*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;return !(f.y>H+10&&f.vy>0)});
    for(const id in G.p){const L=lvl(id),p=G.p[id];
      if(L>=0&&think(p,dt,[1.1,.75,.45][L])){const on=G.fr.filter(f=>f.y<H-6&&f.y>TOP+4),good=on.filter(f=>f.k!==8),bad=on.filter(f=>f.k===8);
        let f=Math.random()<[.12,.04,0][L]&&bad.length?pick(bad):good.length?(L===2?good.sort((a,b)=>(b.k===7)-(a.k===7))[0]:pick(good)):null;
        if(f){const off=Math.random()<[.45,.7,.92][L]||f.k===8?0:rand(12,18)*(Math.random()<.5?-1:1),a=rand(0,3.14),x1=f.x+off-Math.cos(a)*9,y1=f.y-Math.sin(a)*9,x2=f.x+off+Math.cos(a)*9,y2=f.y+Math.sin(a)*9;
          G.tr[id]=[[x1,y1,G.t],[(x1+x2)/2,(y1+y2)/2,G.t],[x2,y2,G.t]];this.cut(G,id,x1,y1,x2,y2)}}
      G.tr[id]=(G.tr[id]||[]).filter(q=>G.t-q[2]<.3).slice(-8)}},
  snap(G){return {f:G.fr.map(f=>[f.i,f.k,r1(f.x),r1(f.y)]),tr:Object.entries(G.tr).filter(([,t])=>t.length>1).map(([id,t])=>[id,t.flatMap(q=>[r1(q[0]),r1(q[1])])]),e:G.ev||[]}},
  draw(c,s){fresh(s);const now=performance.now();
    c.fillStyle='#8b5a2b';c.fillRect(0,0,W,H);c.strokeStyle='#6f4520';c.lineWidth=.8;for(let y=20;y<H;y+=14){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
    for(const [i,k,x,y] of s.f){const o=smooth('fr'+i,x,y,.7);c.save();c.translate(o.x,o.y);c.rotate(Math.sin(now/300+i)*.6);c.font=(k===7||k===8?9:8)+'px sans-serif';c.fillText(FRUITS[k],0,0);c.restore()}
    for(const [id,pts] of s.tr){const pl=players[id];if(!pl)continue;c.strokeStyle=pl.color;c.lineWidth=id===net.id?2.4:1.6;c.lineCap='round';c.lineJoin='round';
      c.beginPath();for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1]);c.stroke()}
    events(s,(k,id,x,y,v)=>{const pl=players[id];if(k==='slice'){pop((pl?pl.pet:'')+'+'+v,x,y,v>1?'#ffe066':'#fff');meSound(id,900+v*100,.07,'triangle')}
      else if(k==='bomb'){pop('💥'+(v?' −'+v:''),x,y,'#ff8a8a');beep(id===net.id?90:200,.35,'sawtooth')}});
    drawPops(c);hint(c,s,['Swipe through the fruit! 🍉','🍍 = 3 points · don’t cut the 💣']);
  }};

// =====================================================================
// 🧠 MEMORY MATCH — one shared table of cards. Tap 2 cards; a pair = 1 point. New cards when all are found.
// =====================================================================
const ME=['🐳','🦋','🌈','🍦','🚗','🎈','🌻','🐞','🍩','🦄','🍕','🚀','⚽','🎁','🐢','🌙','🍒','🐝'];
const MCOL=4,MROW=5,CW=21,CH=25,cardXY=i=>[50+(i%MCOL-1.5)*23,26+Math.floor(i/MCOL)*27.5];
function cardHit(x,y){for(let i=0;i<MCOL*MROW;i++){const [cx,cy]=cardXY(i);if(Math.abs(x-cx)<CW/2+1&&Math.abs(y-cy)<CH/2+1)return i}return -1}
function rngM(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
MG.memory={len:60,
  init(G){G.deal=0;this.deal(G)},
  deal(G){const r=rngM(G.seed+G.deal*7919),pool=ME.slice();for(let i=pool.length-1;i>0;i--){const j=r()*(i+1)|0;[pool[i],pool[j]]=[pool[j],pool[i]]}
    const cards=[];pool.slice(0,MCOL*MROW/2).forEach(e=>cards.push(e,e));for(let i=cards.length-1;i>0;i--){const j=r()*(i+1)|0;[cards[i],cards[j]]=[cards[j],cards[i]]}
    G.cards=cards.map(e=>({e,up:'',gone:0}));G.redeal=0;for(const id in G.p){G.p[id].mem={};G.p[id].pick=[];G.p[id].wait=0}},
  add(G,id){Object.assign(G.p[id],{pick:[],wait:0,mem:{},th:1.5})},
  input(G,id,x,y){if(x>=1000)this.tap(G,id,x-1000,y)},           // ordinary finger moves are ignored
  tap(G,id,x,y){if(G.t>0)this.flip(G,id,cardHit(x,y))},
  flip(G,id,i){const p=G.p[id],c=G.cards[i];if(!p||!c||c.gone||c.up||p.wait>0||p.pick.length>=2)return;
    c.up=id;p.pick.push(i);ev(G,'flip',id);
    for(const b in G.p){const L=lvl(b);if(L>=0&&Math.random()<[.35,.65,.9][L])G.p[b].mem[i]=c.e}
    if(p.pick.length===2)p.wait=.9},
  tick(G,dt){
    for(const id in G.p){const p=G.p[id];if(p.wait>0){p.wait-=dt;if(p.wait<=0){const A=G.cards[p.pick[0]],B=G.cards[p.pick[1]];
      if(A.e===B.e){A.gone=B.gone=1;p.s++;const [x,y]=cardXY(p.pick[1]);ev(G,'match',id,x,y)}else ev(G,'miss',id);A.up=B.up='';p.pick=[]}}}
    if(G.cards.every(c=>c.gone)){G.redeal+=dt;if(G.redeal>1){G.deal++;this.deal(G);ev(G,'deal')}return}
    for(const id in G.p){const L=lvl(id),p=G.p[id];if(L<0||p.wait>0||p.pick.length>=2||!think(p,dt,[1.5,1,.65][L]))continue;
      const free=G.cards.map((c,i)=>i).filter(i=>!G.cards[i].gone&&!G.cards[i].up),known=i=>p.mem[i]!=null&&free.includes(i);
      let go=-1;
      if(!p.pick.length){for(const i of free){if(!known(i))continue;const j=free.find(j=>j!==i&&known(j)&&p.mem[j]===p.mem[i]);if(j!=null){go=i;break}}}
      else{const e=G.cards[p.pick[0]].e,j=free.find(j=>known(j)&&p.mem[j]===e);if(j!=null)go=j}
      if(go<0){const unk=free.filter(i=>!known(i));go=unk.length?pick(unk):free.length?pick(free):-1}
      if(go>=0)this.flip(G,id,go)}},
  snap(G){return {c:G.cards.map(c=>c.gone?-2:c.up?ME.indexOf(c.e):-1),o:G.cards.map(c=>c.up||0),e:G.ev||[]}},
  draw(c,s){fresh(s);
    c.fillStyle='#2d6a4f';round(c,0,0,W,H,10);c.fill();
    s.c.forEach((v,i)=>{const [x,y]=cardXY(i),pl=players[s.o[i]];
      if(v===-2){c.strokeStyle='#ffffff22';c.lineWidth=.6;round(c,x-CW/2,y-CH/2,CW,CH,3);c.stroke();return}
      if(v===-1){c.fillStyle='#3fa7ff';round(c,x-CW/2,y-CH/2,CW,CH,3);c.fill();c.fillStyle='#ffffff55';c.font='bold 9px sans-serif';c.fillText('?',x,y+.5);return}
      c.fillStyle='#fffdf3';round(c,x-CW/2,y-CH/2,CW,CH,3);c.fill();c.strokeStyle=pl?pl.color:'#999';c.lineWidth=1.6;c.stroke();
      c.font='12px sans-serif';c.fillText(ME[v],x,y+.5);if(pl){c.font='5px sans-serif';c.fillText(pl.pet,x+CW/2-3,y-CH/2+3.5)}});
    events(s,(k,id,x,y)=>{if(k==='flip')beep(id===net.id?600:480,.04,'triangle');
      else if(k==='match'){const pl=players[id];pop((pl?pl.pet:'')+' +1',x,y,'#ffe066');if(id===net.id)[784,988,1175].forEach((f,i)=>setTimeout(()=>beep(f,.1,'triangle'),i*90));else beep(700,.08,'triangle')}
      else if(k==='miss')meSound(id,200,.12,'sawtooth');else if(k==='deal')beep(520,.15,'triangle')});
    drawPops(c);hint(c,s,['Tap 2 cards to find a pair 🧠','Your cards get your colour']);
  }};
// Memory Match needs real taps (not finger slides): send them as x+1000 through the normal finger message
cv.addEventListener('pointerdown',e=>{if(!snap||snap.g!=='memory'||snap.cd>0)return;const [x,y]=world(e);
  if(isHost){if(G&&G.p[net.id])MG.memory.tap(G,net.id,x,y)}else if(net&&hostId)net.send({t:'in',x:r1(x+1000),y:r1(y)},hostId)});

// ---------- plug them into the lobby, results and "How to play" ----------
const NEW=[['bump','💥 Bumper Island','🏝️'],['potato','💣 Hot Potato','🎉'],['paint','🎨 Paint the Floor','🟩'],['lava','🌋 Lava Hop','🟡'],
  ['hill','👑 King of the Hill','👑'],['fish','🎣 Fishing Frenzy','🐟'],['fruit','🍉 Fruit Slice','🍉'],['memory','🧠 Memory Match','🃏']];
for(const [id,name,unit] of NEW){const g=GAMES.find(x=>x[0]===id);
  if(g)g[2]=1;else{const soon=GAMES.findIndex(x=>!x[2]);GAMES.splice(soon<0?GAMES.length:soon,0,[id,name,1])}
  UNIT[id]=unit;if(!S.games.includes(id))S.games.push(id)}
{const rank=x=>{const n=NEW.findIndex(q=>q[0]===x[0]);return n<0?GAMES.indexOf(x):100+n};const ready=GAMES.filter(x=>x[2]).sort((a,b)=>rank(a)-rank(b)),soon=GAMES.filter(x=>!x[2]);GAMES.length=0;GAMES.push(...ready,...soon)} // ready games first
const how={bump:'<h3>💥 Bumper Island</h3><p>Every 2 seconds on the island = 1 point. Push someone into the sea for +3! The island gets smaller and smaller…</p>',
  potato:'<h3>💣 Hot Potato</h3><p>If the 💣 is above you, bump into someone to pass it! When it goes BOOM, everyone else gets a point.</p>',
  paint:'<h3>🎨 Paint the Floor</h3><p>Run around and paint the floor your colour. Paint over the others! Most squares wins.</p>',
  lava:'<h3>🌋 Lava Hop</h3><p>Collect the gold coins. ⚠️ Orange tiles turn into lava, so get off them fast! Lava costs you 2 coins.</p>',
  hill:'<h3>👑 King of the Hill</h3><p>Stand in the moving gold circle. Alone in it = 2 points a second, shared = 1. Push the others out!</p>',
  fish:'<h3>🎣 Fishing Frenzy</h3><p>Drag your hook onto the fish: 🐟 1, 🐠 2, 🐡 3 points. The 🦈 shark scares your hook for a moment!</p>',
  fruit:'<h3>🍉 Fruit Slice</h3><p>Swipe your finger through the flying fruit: +1, 🍍 +3. Don’t cut the 💣 (−2)!</p>',
  memory:'<h3>🧠 Memory Match</h3><p>One table of cards for everyone. Tap 2 cards: a pair is 1 point. Watch the others’ cards too, it helps you remember!</p>'};
const box=document.getElementById('howTxt');
if(box){const hs=[...box.querySelectorAll('h3')],bot=hs.find(h=>h.textContent.includes('Computer'));
  const html=NEW.map(([id])=>how[id]).join('');if(bot)bot.insertAdjacentHTML('beforebegin',html);else box.insertAdjacentHTML('beforeend',html)}
if(typeof renderSettings==='function'&&typeof phase!=='undefined'&&phase==='lobby')renderSettings();
})();
