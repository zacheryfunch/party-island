'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🤪 SILLY FACE MATCH ----- copy the goofy target face: drag the eyes, nose and mouth, make them bigger or smaller.
// Each phone builds its own face and sends it to the host; the last 5 seconds show everyone's faces side by side.
(function(){
const PARTS=['👁️','👁️','👃','👄'],NAMES=['eye','eye','nose','mouth'],REV=5;
const FX=50,FY=96,RX=30,RY=36,BTN=[[15,150,'−'],[85,150,'+']];
const START=[[-.4,-.3,1],[.4,-.3,1],[0,.05,1],[0,.5,1]];
let V={};
const r2=v=>Math.round(v*100)/100,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function target(seed){const r=rng(seed),R=(a,b)=>a+r()*(b-a),side=r()<.5?-1:1;
  return [[-.45+R(-.15,.15),-.35+R(-.15,.2),R(.6,1.7)],[.45+R(-.15,.15),-.35+R(-.15,.2),R(.6,1.7)],[R(-.25,.25)*side,R(-.1,.25),R(.7,1.7)],[R(-.3,.3),R(.4,.65),R(.7,1.9)]].map(p=>p.map(r2))}
function score(f,t){let s=0;for(let i=0;i<4;i++){const d=Math.hypot(f[i][0]-t[i][0],f[i][1]-t[i][1]),ds=Math.abs(f[i][2]-t[i][2]);s+=Math.max(0,25-d*70-ds*25)}return Math.round(s)}
function drawFace(c,f,cx,cy,k,sel){c.fillStyle='#ffd6a5';c.beginPath();c.ellipse(cx,cy,RX*k,RY*k,0,0,7);c.fill();c.strokeStyle='#e0a96d';c.lineWidth=.8*k;c.stroke();
  c.fillStyle='#6f4518';c.beginPath();c.ellipse(cx,cy-RY*k*.85,RX*k*.8,RY*k*.25,0,Math.PI,0);c.fill();   // hair
  f.forEach((p,i)=>{const x=cx+p[0]*RX*k,y=cy+p[1]*RY*k;c.font=(10*p[2]*k)+'px sans-serif';c.fillText(PARTS[i],x,y);
    if(sel===i){c.strokeStyle='#ff8a3d';c.lineWidth=.8;c.setLineDash([1.5,1.5]);c.beginPath();c.arc(x,y,6*p[2]*k+1.5,0,7);c.stroke();c.setLineDash([])}})}

MG.face={name:'🤪 Silly Face Match',unit:'🤪',len:40,
  how:'Copy the silly face at the top! Drag the eyes, nose and mouth to the right places. Tap a part, then − or + to make it smaller or bigger. The closest face wins, and everyone’s faces are shown at the end!',
  reset(){V={}},
  init(G){G.tg=target(G.seed)},
  add(G,id){const p=G.p[id];p.f=START.map(q=>q.slice());const L=lvl(id);
    if(L>=0){const e=[.3,.17,.07][L];p.goal=G.tg.map(q=>[r2(q[0]+(Math.random()-.5)*e*2),r2(q[1]+(Math.random()-.5)*e*2),r2(q[2]+(Math.random()-.5)*e*3)]);p.speed=[.35,.55,.8][L]}},
  input(){},
  setFace(G,id,f){const p=G.p[id];if(!p||G.rev||!Array.isArray(f)||f.length!==4)return;
    p.f=f.map(q=>[clamp(+q[0]||0,-1,1),clamp(+q[1]||0,-1,1),clamp(+q[2]||1,.4,2.2)].map(r2))},
  msg(G,from,m){this.setFace(G,from,m.f)},
  tick(G,dt){
    if(!G.rev){for(const id in G.p){const p=G.p[id];if(!p.goal)continue;const k=Math.min(1,dt*p.speed);
        p.f=p.f.map((q,i)=>q.map((v,j)=>r2(v+(p.goal[i][j]-v)*k)))}
      for(const id in G.p)G.p[id].s=0;          // scores stay secret until the big reveal
      if(G.t>=G.len-REV){G.rev=1;for(const id in G.p)G.p[id].s=score(G.p[id].f,G.tg)}}},
  snap(G){return G.rev?{rv:1,fs:Object.entries(G.p).map(([id,p])=>[id,p.f,p.s])}:{rv:0}},

  // ----- every phone -----
  tap(x,y){const s=snap;if(!s||s.cd>0||s.rv)return;if(!V.f)V.f=START.map(q=>q.slice());
    for(const [bx,by,t] of BTN)if(Math.abs(x-bx)<12&&Math.abs(y-by)<7){if(V.sel==null)V.sel=3;const p=V.f[V.sel];p[2]=r2(clamp(p[2]+(t==='+'?.15:-.15),.4,2.2));V.dirty=1;beep(t==='+'?700:500,.05,'triangle');return}
    let best=-1,bd=1e9;V.f.forEach((p,i)=>{const d=Math.hypot(FX+p[0]*RX-x,FY+p[1]*RY-y);if(d<bd&&d<6*p[2]+6){bd=d;best=i}});
    if(best>=0){V.sel=best;V.drag=best;const p=V.f[best];V.off=[FX+p[0]*RX-x,FY+p[1]*RY-y];beep(600,.04,'triangle')}},
  draw(c,s){const now=performance.now();if(!V.f)V.f=START.map(q=>q.slice());
    if(V.seed!==s.seed){V.seed=s.seed;V.tg=target(s.seed)}
    if(V.dirty&&now-(V.ls||0)>250&&!s.rv){V.ls=now;V.dirty=0;const f=V.f.map(q=>q.slice());
      if(isHost){if(G&&G.p[net.id])this.setFace(G,net.id,f)}else if(net&&hostId)net.send({t:'gm',f},hostId)}
    c.fillStyle='#c77dff';c.fillRect(0,0,W,H);c.fillStyle='#ffffff18';for(let i=0;i<12;i++){c.beginPath();c.arc((i*37)%W,(i*59)%H,8,0,7);c.fill()}
    if(s.rv){reveal(c,s);return}
    // the target face
    c.fillStyle='#fff3';round(c,4,14,W-8,42,6);c.fill();drawFace(c,V.tg,24,35,.5,-1);
    c.fillStyle='#fff';c.font='bold 6px sans-serif';c.textAlign='left';c.fillText('Copy this',44,28);c.fillText('silly face! 🤪',44,36);
    c.font='4px sans-serif';c.fillText(s.cd>0?'Get ready…':'Drag the parts · − / + size',44,45);c.textAlign='center';
    drawFace(c,V.f,FX,FY,1,s.cd>0?-1:V.sel);
    for(const [bx,by,t] of BTN){c.fillStyle='#fff';round(c,bx-11,by-6,22,12,5);c.fill();c.fillStyle='#7b2cbf';c.font='bold 9px sans-serif';c.fillText(t,bx,by+.5)}
    c.fillStyle='#fff';c.font='bold 4px sans-serif';c.fillText(V.sel==null?'Tap a part first':'Size of the '+NAMES[V.sel],W/2,150)},
  };
function reveal(c,s){if(!V.revealed){V.revealed=1;[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.15,'triangle'),i*120))}
  const best=s.fs.reduce((a,b)=>b[2]>a[2]?b:a,s.fs[0]||[0,0,-1]);
  c.fillStyle='#fff';c.font='bold 6px sans-serif';c.fillText('The target:',W/2,17);drawFace(c,V.tg,W/2,34,.42,-1);
  s.fs.forEach(([id,f,sc],i)=>{const pl=players[id];if(!pl)return;const cx=i%2?74:26,cy=i<2?78:126;
    c.fillStyle=id===best[0]?'#ffe066aa':id===net.id?'#ffffff55':'#ffffff22';round(c,cx-23,cy-23,46,46,6);c.fill();
    drawFace(c,f,cx,cy-1,.52,-1);c.fillStyle='#17324d';c.font='bold 4.2px sans-serif';c.fillText(pl.pet+' '+pl.name+' · '+sc+'%',cx,cy+19.5);
    if(id===best[0]){c.font='9px sans-serif';c.fillText('👑',cx,cy-21)}})}
// dragging a part (pointerdown is handled by tap() above)
cv.addEventListener('pointermove',e=>{if(!snap||snap.g!=='face'||V.drag==null||V.drag<0||snap.rv||snap.cd>0||!V.f)return;const [x,y]=world(e),p=V.f[V.drag];
  p[0]=r2(clamp((x+V.off[0]-FX)/RX,-1,1));p[1]=r2(clamp((y+V.off[1]-FY)/RY,-1,1));V.dirty=1});
addEventListener('pointerup',()=>{V.drag=-1});addEventListener('pointercancel',()=>{V.drag=-1});
})();
