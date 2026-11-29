'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🏁 SHAKE RACE ----- shake the phone (or tap fast) to run up the beach to the flag. First there wins.
// Each phone counts its own shakes/taps and sends the number ~10 times a second; the host runs the race.
// iPhone only allows the motion sensor after a tap on a button, so we show one (needs a real "click", not pointerdown).
(function(){
const STEP=2.5,GOAL=100,TOPY=30,BOTY=124;
let V={n:0,sent:0,last:0,tapT:0};
const M={on:false,asked:false,lastShake:0,ask:typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'};
function playing(){return snap&&snap.g==='shake'&&phase==='game'&&snap.cd<=0&&!V.fin}
function bump(){V.n++;beep(300+(V.n%8)*40,.03,'triangle')}
addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;M.on=true;if(!playing())return;
  const m=Math.hypot(a.x,a.y,a.z),now=performance.now();if(Math.abs(m-9.8)>8&&now-M.lastShake>140){M.lastShake=now;bump()}});
// the "allow shaking" button must be handled on a click (pointerdown doesn't count as a real tap for iPhone permissions)
const btn=[12,62,76,16];
cv.addEventListener('click',e=>{if(!snap||snap.g!=='shake'||!M.ask||M.asked)return;const [x,y]=world(e);
  if(x>btn[0]&&x<btn[0]+btn[2]&&y>btn[1]&&y<btn[1]+btn[3]){M.asked=true;
    DeviceMotionEvent.requestPermission().then(r=>{if(r==='granted')M.on=true}).catch(()=>{})}});

MG.shake={name:'🏁 Shake Race',unit:'🏁',len:30,
  how:'Shake your phone to run up the beach to the 🏁! (Hold on tight!) No shaking? Tap the screen as fast as you can instead. First to the flag wins.',
  reset(){V={n:0,sent:0,last:0,tapT:0}},
  init(G){G.order=0},
  add(G,id){Object.assign(G.p[id],{n:0,fin:0,bn:0})},
  input(){},
  set(G,id,n){const p=G.p[id];if(!p||p.fin||G.t<=0)return;p.n=Math.max(p.n,Math.min(n|0,p.n+15));   // no big jumps
    if(p.n*STEP>=GOAL){p.n=Math.ceil(GOAL/STEP);p.fin=++G.order}this.score(p)},
  score(p){p.s=p.fin?[10,8,6,5][p.fin-1]||5:Math.min(9,Math.floor(p.n*STEP/10))},
  msg(G,from,m){this.set(G,from,+m.n)},
  tick(G,dt){for(const id in G.p){const L=lvl(id),p=G.p[id];if(L<0||p.fin)continue;
    p.bn+=dt*[3.6,5.2,6.8][L]*(.7+Math.random()*.6);if(p.bn>=1){const k=Math.floor(p.bn);p.bn-=k;this.set(G,id,p.n+k)}}},
  over(G,dt){const all=Object.values(G.p);if(!all.length||all.some(p=>!p.fin)){G.endIn=null;return false}G.endIn=(G.endIn==null?1.5:G.endIn)-dt;return G.endIn<=0},
  snap(G){return {p:Object.entries(G.p).map(([id,p])=>[id,Math.round(Math.min(GOAL,p.n*STEP)),p.fin])}},

  // ----- every phone -----
  tap(x,y){if(!playing())return;if(M.ask&&!M.asked&&!M.on&&x>btn[0]&&x<btn[0]+btn[2]&&y>btn[1]&&y<btn[1]+btn[3])return;
    const now=performance.now();if(now-V.tapT<60)return;V.tapT=now;bump()},
  draw(c,s){const now=performance.now();
    const me=s.p.find(q=>q[0]===net.id);if(me&&me[2])V.fin=1;
    if(V.n!==V.sent&&now-V.last>100&&s.cd<=0){V.last=now;V.sent=V.n;
      if(isHost){if(G&&G.p[net.id])this.set(G,net.id,V.n)}else if(net&&hostId)net.send({t:'gm',n:V.n},hostId)}
    // beach + sea
    c.fillStyle='#48cae4';c.fillRect(0,0,W,TOPY-6);c.fillStyle='#f3d98b';c.fillRect(0,TOPY-6,W,H-TOPY+6);
    c.fillStyle='#fff';c.fillRect(0,TOPY-2,W,3);for(let i=0;i<10;i++){c.fillStyle=i%2?'#17324d':'#fff';c.fillRect(i*10,TOPY-2,5,1.5)}
    c.font='9px sans-serif';c.fillText('🏁',W/2,TOPY-10);
    const n=Math.max(1,s.p.length),lw=W/n;
    s.p.forEach(([id,pr,fin],i)=>{const pl=players[id];if(!pl)return;const x=lw*i+lw/2,y=BOTY-(BOTY-TOPY)*pr/GOAL,o=smooth(id,x,y);
      c.strokeStyle='#e9c46a';c.lineWidth=.6;c.setLineDash([2,2]);c.beginPath();c.moveTo(x,BOTY+6);c.lineTo(x,TOPY);c.stroke();c.setLineDash([]);
      const hop=!fin&&s.cd<=0?Math.abs(Math.sin(now/90+i))*1.5:0;
      if(id===net.id){c.fillStyle='#fff';c.beginPath();c.arc(o.x,o.y-hop,7.4,0,7);c.fill()}
      c.fillStyle=pl.color;c.beginPath();c.arc(o.x,o.y-hop,6,0,7);c.fill();c.font='8px sans-serif';c.fillText(pl.pet,o.x,o.y-hop+.5);
      c.font='bold 3.6px sans-serif';c.fillStyle='#17324d';c.fillText(fin?(['🥇','🥈','🥉'][fin-1]||'🏁')+' '+pl.name:pl.name,o.x,o.y+9.5)});
    // instructions for me
    c.fillStyle='#000a';round(c,8,BOTY+13,W-16,20,4);c.fill();c.fillStyle='#fff';c.font='bold 5.5px sans-serif';
    const msg=s.cd>0?'Get ready to shake! 📳':V.fin?'You made it! 🎉':M.on?'SHAKE! SHAKE! 📳 (or tap)':'TAP TAP TAP! 👆';
    c.fillText(msg,W/2,BOTY+19);c.font='bold 4.2px sans-serif';c.fillText(V.fin?'Wait for the others…':'Hold on tight to your phone! 🤝',W/2,BOTY+27);
    if(M.ask&&!M.asked&&!M.on&&!V.fin){c.fillStyle='#ff8a3d';round(c,...btn,4);c.fill();c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText('📳 Tap here to allow shaking',btn[0]+btn[2]/2,btn[1]+btn[3]/2+.3)}
    if(V.fin&&!V.cheer){V.cheer=1;[784,988,1175].forEach((f,i)=>setTimeout(()=>beep(f,.12,'triangle'),i*100))}
  }};
})();
