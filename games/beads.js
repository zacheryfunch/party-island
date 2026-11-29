'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🟣 BEAD SORT ----- everyone gets the same puzzle (same seed) and solves it on their own phone
const BC=['#ff5a5f','#3fa7ff','#ffc93c','#7bd148'],BSYM=['●','▲','■','★'],TUBES=6,CAP=4,TX=i=>10+i*16,TY=58,TH=CAP*11+4;
let BZ=null;
MG.beads={name:'🟣 Bead Sort',unit:'🧪',len:60,
  how:'Everyone gets the same puzzle. Tap a tube (all the matching beads on top lift up), then tap where to put them. Beads only go on the same colour or into an empty tube. Fill each tube with one colour — the symbols ● ▲ ■ ★ help too. 1 point per full tube, and a bonus for finishing first!',
  reset(){BZ=null},
  tap(x,y){beadTap(x,y)},
  msg(G,from,m){this.progress(G,from,+m.d,!!m.f,m.b)},
  init(G){G.order=0},
  add(G,id){const p=G.p[id];p.done=0;p.fin=0;p.bonus=0;if(lvl(id)>=0)p.next=this.botTime(lvl(id))},
  botTime(L){return [17,11,6][L]*(.7+Math.random()*.6)},
  progress(G,id,done,solved,b){const p=G.p[id];if(!p)return;if(Array.isArray(b)&&b.length===TUBES)p.b=b.map(t=>(Array.isArray(t)?t:[]).slice(0,CAP).map(x=>x|0));if(p.fin)return;p.done=Math.max(0,Math.min(4,done|0));if(solved)this.finish(G,id);p.s=p.done+p.bonus},
  finish(G,id){const p=G.p[id];p.done=4;p.fin=++G.order;p.bonus=[3,2,1][p.fin-1]||0;p.s=p.done+p.bonus},
  tick(G,dt){for(const id in G.p){const p=G.p[id],L=lvl(id);if(L<0||p.fin)continue;p.next-=dt;
    if(p.next<=0){p.done++;p.next=this.botTime(L);if(p.done>=4)this.finish(G,id);p.s=p.done+p.bonus;p.b=botBoard(G.seed,p.done)}}},
  over(G,dt){const all=Object.values(G.p);if(!all.length||all.some(p=>!p.fin)){G.endIn=null;return false}
    G.endIn=(G.endIn==null?2:G.endIn)-dt;return G.endIn<=0},
  snap(G){return {p:Object.entries(G.p).map(([id,p])=>[id,p.done,p.fin,p.b||botBoard(G.seed,p.done)])}},
  draw(c,s){
    if(!BZ||BZ.seed!==s.seed)BZ=makeBeads(s.seed);
    c.fillStyle='#5b3f8c';round(c,0,0,W,H,8);c.fill();
    if(FLAGS.peek)drawPeek(c,s);else
    // everyone's progress
    s.p.forEach(([id,done,fin],i)=>{const pl=players[id];if(!pl)return;const y=20+i*8;c.fillStyle=id===net.id?'#fff3':'#0002';round(c,8,y-3.5,W-16,7,3);c.fill();
      c.font='4.6px sans-serif';c.textAlign='left';c.fillStyle='#fff';c.fillText(pl.pet+' '+pl.name,11,y+.3);c.textAlign='right';
      c.fillText((fin?['🥇','🥈','🥉','🏁'][fin-1]||'🏁':'')+' 🧪'+done+'/4',W-11,y+.3);c.textAlign='center'});
    const ty=TY+Math.max(0,s.p.length-4)*8;
    BZ.t.forEach((tube,i)=>{const x=TX(i),full=isDone(tube),lift=BZ.sel===i;
      c.fillStyle=full?'#7bd14855':'#ffffff22';c.strokeStyle=full?'#7bd148':lift?'#ffc93c':'#ffffffaa';c.lineWidth=1;
      round(c,x-6.5,ty+20,13,TH,5);c.fill();c.stroke();
      const grp=lift?topRun(tube):0; // all matching beads on top lift together
      tube.forEach((b,j)=>{let y=ty+20+TH-7-j*11;if(j>=tube.length-grp)y-=15;
        c.fillStyle=BC[b];c.beginPath();c.arc(x,y,5,0,7);c.fill();c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText(BSYM[b],x,y+.4)});
      if(full){c.font='6px sans-serif';c.fillText('✅',x,ty+TH+28)}});
    c.font='bold 5px sans-serif';c.fillStyle='#fff';
    c.fillText(BZ.solved?'🎉 All sorted!':s.cd>0?'Get ready…':'Tap a tube, then tap where to put it',W/2,ty+TH+40);
    if(BZ.solved){c.font='4.5px sans-serif';c.fillText('Waiting for the others…',W/2,ty+TH+48)}
  }};
// 👀 experiment: tiny live copies of the other players' tubes
function drawPeek(c,s){const others=s.p.filter(q=>q[0]!==net.id&&players[q[0]]),n=others.length;if(!n)return;
  const pw=29,gap=2.5,x0=W/2-(n*pw+(n-1)*gap)/2;
  others.forEach(([id,done,fin,b],i)=>{const pl=players[id],px=x0+i*(pw+gap),py=14;
    c.fillStyle='#0003';round(c,px,py,pw,38,3);c.fill();c.font='3.6px sans-serif';c.fillStyle='#fff';
    c.fillText(pl.pet+' '+pl.name.slice(0,6),px+pw/2,py+3.5);
    c.fillText((fin?(['🥇','🥈','🥉'][fin-1]||'🏁')+' ':'')+'✅'+done,px+pw/2,py+34.5);
    (b||[]).forEach((t,k)=>{const tx=px+3.2+k*4.5;const ok=isDone(t);c.fillStyle=ok?'#7bd14866':'#ffffff22';round(c,tx-1.9,py+7,3.8,23,1.5);c.fill();
      t.forEach((bd,j)=>{c.fillStyle=BC[bd];c.beginPath();c.arc(tx,py+28-j*5,1.7,0,7);c.fill()})})})}
// robots don't have real tubes, so draw a believable board for them
function botBoard(seed,done){const base=makeBeads(seed).t.flat().filter(x=>x>=done),out=[];
  for(let c=0;c<done;c++)out.push([c,c,c,c]);while(base.length)out.push(base.splice(0,CAP));while(out.length<TUBES)out.push([]);return out}
function topRun(t){let n=0;while(n<t.length&&t[t.length-1-n]===t[t.length-1])n++;return n}
function isDone(t){return t.length===CAP&&t.every(b=>b===t[0])}
function makeBeads(seed){const r=rng(seed);let t;
  do{const all=[];for(let c=0;c<4;c++)for(let k=0;k<CAP;k++)all.push(c);
    for(let i=all.length-1;i>0;i--){const j=r()*(i+1)|0;[all[i],all[j]]=[all[j],all[i]]}
    t=[0,1,2,3].map(i=>all.slice(i*CAP,i*CAP+CAP));}while(t.some(isDone));
  t.push([],[]);return {seed,t,sel:-1,done:0,solved:false}}
function beadTap(x,y){if(!BZ||!snap||snap.cd>0||BZ.solved)return;
  const ty=TY+Math.max(0,snap.p.length-4)*8,i=Math.round((x-10)/16);if(i<0||i>=TUBES||y<ty||y>ty+TH+30)return;
  const t=BZ.t;
  if(BZ.sel<0){if(t[i].length&&!isDone(t[i])){BZ.sel=i;beep(500,.05)}return}
  if(BZ.sel===i){BZ.sel=-1;return}
  const from=t[BZ.sel],to=t[i],col=from[from.length-1];
  if(to.length<CAP&&(!to.length||to[to.length-1]===col)){let moved=0;while(from.length&&from[from.length-1]===col&&to.length<CAP){to.push(from.pop());moved++}
    BZ.sel=-1;beep(650+moved*60,.08,'triangle');
    const done=t.filter(isDone).length;if(done>BZ.done)beep(1000,.15,'triangle');BZ.done=done;BZ.solved=done===4;
    if(BZ.solved)[784,988,1175].forEach((f,k)=>setTimeout(()=>beep(f,.15,'triangle'),k*120));
    if(isHost){if(G&&G.p[net.id])MG.beads.progress(G,net.id,done,BZ.solved,BZ.t)}else net.send({t:'gm',d:done,f:BZ.solved,b:BZ.t},hostId)}
  else{beep(160,.12,'sawtooth');BZ.sel=t[i].length&&!isDone(t[i])?i:-1}}
