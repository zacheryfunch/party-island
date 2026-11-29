'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🚀 SPACESHIP SHOUT ----- 🤝 co-op. Everyone has a different control panel. Your phone says which button to press,
// but it's usually on SOMEONE ELSE'S phone, so shout it out! Robots are crew too: their orders scroll on every phone.
// Everyone shares the same score (team points), so the whole crew wins together.
(function(){
const CTRL=[['🍌','Banana Booster'],['🧀','Cheese Cannon'],['🐙','Octopus Oven'],['🍩','Donut Drive'],['🦆','Duck Horn'],['🌮','Taco Turbo'],
 ['🧦','Sock Shield'],['🍕','Pizza Laser'],['🐸','Frog Fan'],['🎺','Trumpet Thruster'],['🧁','Cupcake Radar'],['🦄','Unicorn Engine'],
 ['🥦','Broccoli Brakes'],['🍿','Popcorn Rocket'],['🐧','Penguin Pump'],['🎈','Balloon Button']];
const COL=['#ff5a5f','#3fa7ff','#ffc93c','#7bd148'],SYM=['●','▲','■','★'],HP=5,PER=6;
const BXY=i=>[27+(i%2)*46,88+Math.floor(i/2)*42];
let V={};
const tl=G=>Math.max(5,9-G.lv*1.2);                                  // time for each order: shorter every level

MG.ship={name:'🚀 Spaceship Shout',unit:'🚀',len:60,
  how:'Everyone is on the same team! Your phone shows an order like “Press the 🍌 Banana Booster!”, but that button may be on someone else’s phone, so SHOUT it! Press the buttons on your own panel when someone asks. Every order done = 1 point for the whole crew.',
  reset(){V={}},
  init(G){const r=rng(G.seed),o=CTRL.map((c,i)=>i);for(let i=o.length-1;i>0;i--){const j=r()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}
    G.free=o;G.pan={};G.ins={};G.hp=HP;G.lv=0;G.prog=0;G.ok=0;G.bad=0;G.team=0},
  add(G,id){G.pan[id]=G.free.splice(0,4);if(G.pan[id].length<4)G.pan[id]=[0,1,2,3];G.p[id].th=1},
  input(){},
  owner(G,c){for(const id in G.pan)if(G.p[id]&&G.pan[id].includes(c))return id;return null},
  order(G,id){const busy=Object.values(G.ins).map(x=>x[0]),all=Object.keys(G.pan).filter(q=>G.p[q]).flatMap(q=>G.pan[q]).filter(c=>!busy.includes(c));
    const other=all.filter(c=>!G.pan[id].includes(c)),pool=other.length&&Math.random()<.8?other:all;
    if(pool.length)G.ins[id]=[pool[Math.random()*pool.length|0],tl(G),tl(G)]},
  press(G,id,c){if(G.t<=0||!G.pan[id]||!G.pan[id].includes(c))return;G.pressN=(G.pressN||0)+1;
    for(const who in G.ins)if(G.ins[who][0]===c){G.team++;G.ok++;G.prog++;if(G.prog>=PER){G.prog=0;G.lv++;G.lvN=(G.lvN||0)+1}
      for(const q in G.p)G.p[q].s=G.team;this.order(G,who);return}},
  msg(G,from,m){this.press(G,from,m.c|0)},
  tick(G,dt){for(const id in G.p)if(!G.ins[id])this.order(G,id);
    for(const id in G.ins){if(!G.p[id]){delete G.ins[id];continue}const x=G.ins[id];x[1]-=dt;
      if(x[1]<=0){G.hp--;G.bad++;this.order(G,id)}}
    // robots press their own buttons when anyone asks for them
    for(const id in G.p){const L=lvl(id);if(L<0)continue;const p=G.p[id];
      const want=Object.values(G.ins).map(x=>x[0]).find(c=>G.pan[id].includes(c));
      if(want==null){p.wait=null;continue}if(p.wait==null)p.wait=[3,2,1.2][L]*(.7+Math.random()*.6);p.wait-=dt;
      if(p.wait<=0){p.wait=null;if(Math.random()<[.8,.92,1][L])this.press(G,id,want);else this.press(G,id,G.pan[id][Math.random()*4|0])}}},
  over(G){return G.hp<=0},
  snap(G){return {pn:Object.entries(G.pan).filter(([id])=>G.p[id]),ins:Object.entries(G.ins).map(([id,x])=>[id,x[0],Math.round(x[1]/x[2]*100)/100]),
    hp:G.hp,lv:G.lv,pg:G.prog,ok:G.ok,bad:G.bad,lu:G.lvN||0}},

  // ----- every phone -----
  tap(x,y){const s=snap;if(!s||s.cd>0)return;const mine=(s.pn.find(q=>q[0]===net.id)||[])[1];if(!mine)return;
    for(let i=0;i<4;i++){const [bx,by]=BXY(i);if(Math.abs(x-bx)<21&&Math.abs(y-by)<19){V.flash=[i,performance.now()];beep(420+i*90,.07,'square');
      if(isHost){if(G&&G.p[net.id])this.press(G,net.id,mine[i])}else if(net&&hostId)net.send({t:'gm',c:mine[i]},hostId);return}}},
  draw(c,s){const now=performance.now(),mine=(s.pn.find(q=>q[0]===net.id)||[])[1]||[];
    c.fillStyle='#10002b';c.fillRect(0,0,W,H);c.fillStyle='#fff';for(let i=0;i<30;i++){const y=(i*53+now/40*(1+i%3))%H;c.fillRect((i*37)%W,y,.5,.5)}
    // ship status: hull + trip progress
    c.font='5px sans-serif';c.textAlign='left';c.fillText('❤️'.repeat(Math.max(0,s.hp))+'🖤'.repeat(Math.max(0,HP-s.hp)),5,18);c.textAlign='right';
    c.fillStyle='#fff';c.font='bold 4.6px sans-serif';c.fillText('Planet '+(s.lv+1)+' 🪐',W-5,18);c.textAlign='center';
    c.fillStyle='#ffffff22';round(c,5,21,W-10,3.5,1.7);c.fill();c.fillStyle='#7bd148';round(c,5,21,(W-10)*s.pg/PER,3.5,1.7);c.fill();
    c.font='7px sans-serif';c.fillText('🚀',5+(W-10)*s.pg/PER,22.8);
    if(s.cd>0){c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText('You are all one crew! 🤝',W/2,40);c.fillText('Read your order and SHOUT it!',W/2,48)}
    else{const my=s.ins.find(q=>q[0]===net.id);
      if(my){const ct=CTRL[my[1]],onMine=mine.includes(my[1]),urgent=my[2]<.35;
        c.fillStyle=urgent&&Math.sin(now/80)>0?'#e63946':'#3c096c';round(c,5,28,W-10,22,5);c.fill();
        c.fillStyle='#ffe066';round(c,5,48,(W-10)*my[2],2,1);c.fill();
        c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText(onMine?'Press YOUR':'📢 SHOUT: Press the',W/2,33.5);
        c.font='bold 7px sans-serif';c.fillText(ct[0]+' '+ct[1]+'!',W/2,42)}
      // robots' orders scroll for everyone
      const bots=s.ins.filter(q=>players[q[0]]&&players[q[0]].bot);
      if(bots.length){const q=bots[Math.floor(now/2500)%bots.length],pl=players[q[0]],ct=CTRL[q[1]];
        c.fillStyle='#ffffff18';round(c,5,53,W-10,9,3);c.fill();c.fillStyle='#ffd6ff';c.font='bold 4.2px sans-serif';c.fillText(pl.pet+' '+pl.name+': press the '+ct[0]+' '+ct[1]+'!',W/2,57.8)}}
    // my control panel
    c.fillStyle='#fff';c.font='bold 4.2px sans-serif';c.fillText('— your panel —',W/2,66);
    mine.forEach((k,i)=>{const [bx,by]=BXY(i),ct=CTRL[k],fl=V.flash&&V.flash[0]===i&&now-V.flash[1]<150;
      c.fillStyle=fl?'#fff':COL[i];round(c,bx-21,by-18,42,36,6);c.fill();c.fillStyle='#0003';round(c,bx-21,by+12,42,6,3);c.fill();
      c.fillStyle='#fff';c.font='14px sans-serif';c.fillText(ct[0],bx,by-5);c.font='bold 4.2px sans-serif';c.fillText(ct[1],bx,by+7);c.fillText(SYM[i],bx,by+15)});
    // sounds
    if(s.ok>(V.ok||0)){[784,988].forEach((f,i)=>setTimeout(()=>beep(f,.08,'triangle'),i*70))}V.ok=s.ok;
    if(s.bad>(V.bad||0)){beep(120,.35,'sawtooth');V.shake=now;try{navigator.vibrate&&navigator.vibrate(150)}catch(e){}}V.bad=s.bad;
    if(s.lu>(V.lu||0)){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.12,'triangle'),i*110));V.lvT=now}V.lu=s.lu;
    if(V.lvT&&now-V.lvT<1500){c.fillStyle='#000a';round(c,15,70,70,16,5);c.fill();c.fillStyle='#ffe066';c.font='bold 6px sans-serif';c.fillText('🪐 New planet! Faster!',W/2,78.5)}
    if(s.hp<=0){c.fillStyle='#000c';c.fillRect(0,60,W,30);c.fillStyle='#fff';c.font='bold 7px sans-serif';c.fillText('💥 The ship broke down!',W/2,76)}
  }};
})();
