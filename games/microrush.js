'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- ⚡ MICROGAME RUSH ----- a fast chain of tiny 3-second games. Every phone gets the same list (from the seed)
// and plays it on its own screen; only "passed / failed game N" goes to the host. Faster every 5 games.
// To add a new tiny game: add an entry to MICRO (txt, init, draw, tap, optional dont/swipe). That's it!
(function(){
const GAP=.8;
const dur=i=>Math.max(1.8,3-.3*Math.floor(i/5));
const near=(x,y,a,b,r)=>Math.hypot(x-a,y-b)<r;
const MICRO=[
 {txt:'TAP the bug!',init:r=>({x:15+r()*70,y:40+r()*95}),draw(c,s){c.font='14px sans-serif';c.fillText('🐞',s.x,s.y)},tap:(s,x,y)=>near(x,y,s.x,s.y,10)?'pass':null},
 {txt:'DON’T TOUCH!',dont:1,init:()=>({}),draw(c,s,el){c.font='30px sans-serif';c.fillText(Math.sin(el*8)>0?'✋':'🙅',50,90)},tap:()=>'fail'},
 {txt:'TAP 5 times!',init:()=>({n:0}),draw(c,s){c.font='bold 30px sans-serif';c.fillStyle='#fff';c.fillText(5-s.n,50,90);c.font='12px sans-serif';c.fillText('👆',50,120)},
   tap:s=>{s.n++;beep(500+s.n*80,.04,'triangle');return s.n>=5?'pass':null}},
 {txt:'POP the balloons!',init:r=>({b:[0,1,2].map(()=>[12+r()*76,45+r()*85,1])}),
   draw(c,s,el){c.font='13px sans-serif';s.b.forEach(b=>{if(b[2])c.fillText('🎈',b[0],b[1]+Math.sin(el*3+b[0])*2)})},
   tap:(s,x,y)=>{const b=s.b.find(b=>b[2]&&near(x,y,b[0],b[1],10));if(b){b[2]=0;beep(900,.05,'square')}return s.b.every(b=>!b[2])?'pass':null}},
 {txt:'CATCH the star!',init:r=>({a:r()*6,sp:2+r()*1.5}),pos:(s,el)=>[50+Math.cos(el*s.sp+s.a)*32,90+Math.sin(el*s.sp*1.3+s.a)*40],
   draw(c,s,el){const [x,y]=this.pos(s,el);c.font='14px sans-serif';c.fillText('⭐',x,y)},tap(s,x,y,el){const [a,b]=this.pos(s,el);return near(x,y,a,b,11)?'pass':null}},
 {txt:'FIND the 🐸!',init:r=>{const k=r()*9|0,d=['🐢','🐍','🦎','🐊','🦖'];return {k,d:[...Array(9)].map(()=>d[r()*d.length|0])}},
   draw(c,s){c.font='14px sans-serif';for(let i=0;i<9;i++)c.fillText(i===s.k?'🐸':s.d[i],22+(i%3)*28,58+Math.floor(i/3)*30)},
   tap:(s,x,y)=>{for(let i=0;i<9;i++)if(near(x,y,22+(i%3)*28,58+Math.floor(i/3)*30,12))return i===s.k?'pass':'fail';return null}},
 {txt:'SWIPE the cake!',swipe:1,init:r=>({x:30+r()*40,y:70+r()*40}),draw(c,s){c.font='22px sans-serif';c.fillText('🍰',s.x,s.y);c.font='6px sans-serif';c.fillStyle='#fff';c.fillText('← swipe →',s.x,s.y+18)},
   tap:()=>null},
 {txt:'TAP the RED one!',init:r=>{const o=[0,1,2,3];for(let i=3;i>0;i--){const j=r()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}return {o}},
   col:['#ff5a5f','#3fa7ff','#ffc93c','#7bd148'],sym:['●','▲','■','★'],
   draw(c,s){s.o.forEach((k,i)=>{const x=i%2?70:30,y=i<2?70:115;c.fillStyle=this.col[k];c.beginPath();c.arc(x,y,14,0,7);c.fill();c.fillStyle='#fff';c.font='bold 12px sans-serif';c.fillText(this.sym[k],x,y+1)})},
   tap:(s,x,y)=>{for(let i=0;i<4;i++){const cx=i%2?70:30,cy=i<2?70:115;if(near(x,y,cx,cy,15))return s.o[i]===0?'pass':'fail'}return null}}];
const order=(seed,n)=>{const r=rng(seed),out=[];let last=-1;for(let i=0;i<n;i++){let k;do k=r()*MICRO.length|0;while(k===last);out.push(k);last=k}return out};
let V={};

MG.micro={name:'⚡ Microgame Rush',unit:'⚡',len:45,
  how:'Super short games, one after another! Read the big word and do it fast: TAP the bug, DON’T TOUCH, POP the balloons… Each one you win = 1 point. It gets faster and faster!',
  reset(){V={}},
  peek(){return {V,MICRO}},                                    // for testing
  init(G){G.ix=0;G.mt=0;G.list=order(G.seed,60)},
  add(G,id){G.p[id].got={}},
  input(){},
  result(G,id,ix,ok){const p=G.p[id];if(!p||p.got[ix]!=null||ix>G.ix||ix<G.ix-1)return;p.got[ix]=ok?1:0;if(ok)p.s++},
  msg(G,from,m){this.result(G,from,m.ix|0,!!m.ok)},
  tick(G,dt){G.mt+=dt;const d=dur(G.ix);
    if(G.mt>=d){for(const id in G.p){const L=lvl(id);if(L>=0&&G.p[id].got[G.ix]==null)this.result(G,id,G.ix,Math.random()<[.55,.75,.92][L])}}
    if(G.mt>=d+GAP){G.ix++;G.mt=0}},
  snap(G){return {ix:G.ix,mt:Math.round(G.mt*100)/100,ok:Object.entries(G.p).map(([id,p])=>[id,p.got[G.ix]==null?-1:p.got[G.ix]])}},

  // ----- every phone -----
  cur(s){const now=performance.now();if(!V.list||V.seed!==s.seed){V.seed=s.seed;V.list=order(s.seed,60)}
    if(!V.c||V.c.ix!==s.ix){const k=V.list[s.ix],r=rng(s.seed*7+s.ix*131);V.c={ix:s.ix,k,st:MICRO[k].init(r),start:now-s.mt*1000,res:null}}
    else{const est=now-s.mt*1000;if(est<V.c.start)V.c.start=est}
    return V.c},
  finish(c,ok){if(c.res)return;c.res=ok?'pass':'fail';beep(ok?988:160,ok?.12:.25,ok?'triangle':'sawtooth');if(!ok)try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}
    if(isHost){if(G&&G.p[net.id])this.result(G,net.id,c.ix,ok)}else if(net&&hostId)net.send({t:'gm',ix:c.ix,ok:ok?1:0},hostId)},
  tap(x,y){const s=snap;if(!s||s.cd>0||!V.c||V.c.res)return;const c=V.c,el=(performance.now()-c.start)/1000;if(el>dur(c.ix))return;
    const m=MICRO[c.k],r=m.tap.call(m,c.st,x,y,el);if(r==='pass')this.finish(c,true);else if(r==='fail')this.finish(c,false);
    if(m.swipe)V.sw=[x,y]},
  draw(c,s){c.fillStyle=['#7209b7','#f72585','#3a0ca3','#4361ee','#ff9f1c','#2a9d8f','#e76f51','#264653'][(s.ix||0)%8];c.fillRect(0,0,W,H);
    if(s.cd>0){c.fillStyle='#fff';c.font='bold 9px sans-serif';c.fillText('⚡ Get ready! ⚡',W/2,60);c.font='bold 5px sans-serif';
      c.fillText('Read the big word and do it fast!',W/2,78);c.fillText('It gets faster and faster…',W/2,88);return}
    const cu=this.cur(s),m=MICRO[cu.k],el=(performance.now()-cu.start)/1000,d=dur(cu.ix);
    if(el>=d&&!cu.res)this.finish(cu,!!m.dont);
    // instruction + time bar
    c.fillStyle='#fff';c.font='bold 8px sans-serif';c.lineWidth=1.5;c.strokeStyle='#0006';c.strokeText(m.txt,W/2,22);c.fillText(m.txt,W/2,22);
    c.fillStyle='#0004';round(c,10,28,W-20,4,2);c.fill();c.fillStyle='#ffe066';round(c,10,28,Math.max(0,(W-20)*(1-el/d)),4,2);c.fill();
    c.font='bold 4px sans-serif';c.fillStyle='#fff';c.fillText('Game '+(cu.ix+1),W/2,37);
    if(!cu.res||el<d)m.draw.call(m,c,cu.st,el);
    if(cu.res){c.fillStyle='#0006';round(c,25,130,50,22,6);c.fill();c.font='16px sans-serif';c.fillText(cu.res==='pass'?'✅':'❌',W/2,141.5)}
    // little row: who passed this one
    s.ok.forEach(([id,v],i)=>{const pl=players[id];if(!pl)return;c.font='5px sans-serif';c.fillText(pl.pet+(v<0?'…':v?'✅':'❌'),12+i*16,157)})
  }};
// swiping (pointerdown is in tap(); a long enough slide through the cake wins)
cv.addEventListener('pointermove',e=>{if(!snap||snap.g!=='micro'||!V.c||V.c.res||!V.sw||!(e.buttons||e.pointerType==='touch'))return;const m=MICRO[V.c.k];if(!m.swipe)return;
  const [x,y]=world(e);if(Math.abs(x-V.sw[0])>25&&Math.abs(y-V.c.st.y)<25)MG.micro.finish(V.c,true)});
addEventListener('pointerup',()=>{V.sw=null});
})();
