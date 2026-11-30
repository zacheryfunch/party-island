'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- ✏️ DRAW & GUESS ----- players take turns drawing a secret word; the others tap the right picture out of 4.
// The drawer's phone sends its lines to the host, and the host passes them to everyone in the snapshot.
// Robots don't draw (no hands!), but they guess.
(function(){
const WORDS=[['🐱','cat','chat'],['🏠','house','maison'],['☀️','sun','soleil'],['🌳','tree','arbre'],['🐟','fish','poisson'],['🚗','car','voiture'],
 ['🍦','ice cream','glace'],['⭐','star','étoile'],['🌈','rainbow','arc-en-ciel'],['🍎','apple','pomme'],['🐍','snake','serpent'],['🎈','balloon','ballon'],
 ['⛵','boat','bateau'],['🌙','moon','lune'],['🍕','pizza','pizza'],['🦋','butterfly','papillon'],['🐌','snail','escargot'],['🎂','cake','gâteau'],
 ['🚀','rocket','fusée'],['👓','glasses','lunettes'],['🌸','flower','fleur'],['🐶','dog','chien']];
const ROUND=35,SHOW=3.5,MAXPTS=700,BOX=[6,30,88,90],CH=i=>[17+i*22,140];
let V={};
const inBox=(x,y)=>x>BOX[0]&&x<BOX[0]+BOX[2]&&y>BOX[1]&&y<BOX[1]+BOX[3];
const code=(i,seed)=>i^(seed&255);                       // the secret word is lightly hidden in the snapshot

MG.draw={name:'✏️ Draw & Guess',unit:'✏️',len:140,
  how:'Take turns drawing! If it’s your turn, your phone shows a secret word: draw it with your finger. Everyone else taps the picture they think it is. Fast guessers get more points, and the drawer gets a point for each right guess.',
  reset(){V={}},
  init(G){G.drawers=Object.keys(players).filter(id=>!players[id].bot).slice(0,4);G.rd=-1;
    if(G.len>8)G.len=G.drawers.length*(ROUND+SHOW)+1;           // one turn per person (fast debug mode keeps its 8 s)
    this.next(G)},
  next(G){G.rd++;G.ph='draw';G.pt=0;G.lines=[];G.npts=0;G.gs={};G.right=0;const r=rng(G.seed+G.rd*977),pool=WORDS.map((w,i)=>i);
    for(let i=pool.length-1;i>0;i--){const j=r()*(i+1)|0;[pool[i],pool[j]]=[pool[j],pool[i]]}
    G.ch=pool.slice(0,4);G.ans=r()*4|0;G.dr=G.drawers[G.rd%Math.max(1,G.drawers.length)]||'';
    G.bot={};for(const id in G.p){const L=lvl(id);if(L>=0)G.bot[id]=[[14,9,5][L]*(.7+Math.random()*.6),Math.random()<[.5,.75,.9][L]]}},
  add(G,id){},
  input(){},
  guess(G,id,i){if(G.ph!=='draw'||id===G.dr||!G.p[id]||G.gs[id]||i<0||i>3)return;
    if(i===G.ans){G.gs[id]=1;G.right++;G.p[id].s+=G.right===1?3:G.right===2?2:1;if(G.p[G.dr])G.p[G.dr].s++}else G.gs[id]=2},
  msg(G,from,m){if(m.k==='g')return this.guess(G,from,m.i|0);if(from!==G.dr||G.ph!=='draw')return;
    if(m.k==='c'){G.lines=[];G.npts=0;return}
    if(m.k==='d'&&Array.isArray(m.p)){const s=m.s|0;if(s<0||s>200)return;while(G.lines.length<=s)G.lines.push([]);
      for(let i=0;i+1<m.p.length&&G.npts<MAXPTS;i+=2){G.lines[s].push(Math.max(0,Math.min(100,m.p[i]|0)),Math.max(0,Math.min(160,m.p[i+1]|0)));G.npts++}}},
  tick(G,dt){G.pt+=dt;if(!G.dr){G.done=1;return}
    if(G.ph==='draw'){for(const id in G.bot)if(!G.gs[id]&&G.pt>=G.bot[id][0]){const ok=G.bot[id][1];this.guess(G,id,ok?G.ans:(G.ans+1+(Math.random()*3|0))%4)}
      const guessers=Object.keys(G.p).filter(id=>id!==G.dr);
      if(G.pt>=ROUND||!G.p[G.dr]||(guessers.length&&guessers.every(id=>G.gs[id]))){G.ph='show';G.pt=0}}
    else if(G.pt>=SHOW){if(G.rd+1>=G.drawers.length)G.done=1;else this.next(G)}},
  over(G){return !!G.done},
  snap(G){return {rd:G.rd,dr:G.dr,ph:G.ph,pt:Math.max(0,Math.ceil((G.ph==='draw'?ROUND:SHOW)-G.pt)),ch:G.ch,sw:code(G.ch[G.ans],G.seed),
    an:G.ph==='show'?G.ans:-1,ln:G.lines,gs:Object.entries(G.gs)}},

  // ----- every phone -----
  send(m){if(isHost){if(G&&G.p[net.id])this.msg(G,net.id,m)}else if(net&&hostId)net.send(Object.assign({t:'gm'},m),hostId)},
  tap(x,y){const s=snap;if(!s||s.cd>0||s.ph!=='draw')return;
    if(s.dr===net.id){if(V.rd!==s.rd){V.rd=s.rd;V.lines=[]}
      if(x>78&&y>126){V.lines=[];V.buf=[];V.cur=-1;this.send({k:'c'});beep(300,.08,'triangle');return}     // 🗑️ clear
      if(inBox(x,y)){V.cur=V.lines.length;V.lines.push([x|0,y|0]);V.buf=[x|0,y|0];V.down=1}return}
    if(V.gr===s.rd)return;for(let i=0;i<4;i++){const [cx,cy]=CH(i);if(Math.abs(x-cx)<10&&Math.abs(y-cy)<10){V.gr=s.rd;V.pick=i;beep(600,.06,'triangle');this.send({k:'g',i})}}},
  draw(c,s){const now=performance.now(),me=s.dr===net.id,w=WORDS[code(s.sw,s.seed)],dp=players[s.dr];
    if(V.rd!==s.rd&&me){V.rd=s.rd;V.lines=[]}
    if(me&&V.buf&&V.buf.length&&now-(V.ls||0)>90){V.ls=now;this.send({k:'d',s:V.cur,p:V.buf});V.buf=[]}
    c.fillStyle='#ffb4a2';c.fillRect(0,0,W,H);
    // top line: who draws
    c.fillStyle='#fff';c.font='bold 5px sans-serif';
    c.fillText(s.cd>0?'Get your drawing fingers ready! ✏️':me?'Your turn to draw! ✏️ ⏱'+s.pt:(dp?dp.pet+' '+dp.name+' is drawing… ⏱'+s.pt:''),W/2,18);
    if(me&&s.ph==='draw'&&s.cd<=0){c.fillStyle='#17324d';round(c,6,21.5,88,7,3);c.fill();c.fillStyle='#ffe066';c.font='bold 4.6px sans-serif';c.fillText('Draw: '+w[0]+' '+w[1]+' · '+w[2],W/2,25.3)}
    // paper
    c.fillStyle='#fffdf3';round(c,...BOX,4);c.fill();
    const lines=me?(V.lines||[]):s.ln;c.strokeStyle=dp?dp.color:'#17324d';c.lineWidth=1.6;c.lineCap='round';c.lineJoin='round';
    for(const l of lines){if(l.length<2)continue;c.beginPath();c.moveTo(l[0],l[1]);for(let i=2;i<l.length;i+=2)c.lineTo(l[i],l[i+1]);if(l.length===2)c.lineTo(l[0]+.1,l[1]);c.stroke()}
    if(s.cd>0){c.fillStyle='#17324d';c.font='bold 5px sans-serif';c.fillText('One person draws,',W/2,70);c.fillText('everyone else guesses! 🤔',W/2,78);return}
    // bottom: drawer tools or the 4 choices
    if(s.ph==='show'){const a=WORDS[s.ch[s.an]];c.fillStyle='#17324d';round(c,8,124,84,30,6);c.fill();c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText('It was…',W/2,130);
      c.font='12px sans-serif';c.fillText(a[0],W/2-20,143);c.font='bold 5px sans-serif';c.fillText(a[1]+' · '+a[2],W/2+12,143);
      if(V.shown!==s.rd){V.shown=s.rd;beep(700,.12,'triangle')}return}
    if(me){c.fillStyle='#fff';c.font='bold 4.4px sans-serif';c.fillText('Draw with your finger in the box',40,133);
      const right=s.gs.filter(g=>g[1]===1).length;c.fillText(right?right+' guessed it! 🎉':'Nobody guessed yet',40,142);
      c.fillStyle='#fff';round(c,79,127,16,16,4);c.fill();c.font='9px sans-serif';c.fillText('🗑️',87,135.5)}
    else s.ch.forEach((k,i)=>{const [cx,cy]=CH(i),picked=V.gr===s.rd&&V.pick===i,mine=s.gs.find(g=>g[0]===net.id);
      c.fillStyle=picked?(mine&&mine[1]===1?'#7bd148':mine&&mine[1]===2?'#ff5a5f':'#ffe066'):'#fff';round(c,cx-10,cy-10,20,20,5);c.fill();
      c.font='12px sans-serif';c.fillText(WORDS[k][0],cx,cy+.5)});
    if(!me){c.fillStyle='#17324d';c.font='bold 4.2px sans-serif';const mine=s.gs.find(g=>g[0]===net.id);
      c.fillText(mine?(mine[1]===1?'Right! 🎉':'Oops, not that one 🙈'):'Tap what you think it is!',W/2,155)}
    // who already guessed
    if(me)s.gs.forEach(([id,v],i)=>{const pl=players[id];if(pl){c.font='4.5px sans-serif';c.fillText(pl.pet+(v===1?'✅':'❌'),12+i*13,152)}});
    if(V.gsn!==s.gs.length){if((V.gsn||0)<s.gs.length)beep(s.gs[s.gs.length-1][1]===1?900:250,.06,'triangle');V.gsn=s.gs.length}
  }};
cv.addEventListener('pointermove',e=>{if(!snap||snap.g!=='draw'||!V.down||snap.dr!==net.id||snap.ph!=='draw')return;const [x,y]=world(e);
  if(!inBox(x,y))return;const l=V.lines[V.cur];if(!l)return;const px=l[l.length-2],py=l[l.length-1];if(Math.hypot(x-px,y-py)<1.2)return;
  l.push(x|0,y|0);V.buf.push(x|0,y|0)});
addEventListener('pointerup',()=>{V.down=0});addEventListener('pointercancel',()=>{V.down=0});
})();
