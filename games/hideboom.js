'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 📦 HIDE AND BOOM ----- everyone secretly hides in 1 of 5 boxes; the robot boss blows up 3. Survivors score.
// Picks stay secret: each phone only knows its own box until the big reveal.
// (A player boss for 🎯 3 vs 1 needs the shared "boss role" from the main game — see the to-do list.)
(function(){
const BOX=5,ROUNDS=3,HIDE=8,TRIES=3,GAP=1.6,BXY=i=>i<3?[20+i*30,78]:[35+(i-3)*30,112];
let V={};
function boxAt(x,y){for(let i=0;i<BOX;i++){const [bx,by]=BXY(i);if(Math.abs(x-bx)<14&&Math.abs(y-by)<14)return i}return -1}

MG.hideboom={name:'📦 Hide and Boom',unit:'📦',len:60,
  how:'Tap a box to hide in it. It’s a secret! Then the 🦖 robot blows up 3 boxes. If your box doesn’t go BOOM, you get a point. 3 rounds.',
  reset(){V={}},
  init(G){G.round=0},
  add(G,id){},
  input(){},
  newRound(G){G.round++;G.ph='hide';G.pt=0;G.pick={};G.op=[];G.aim=-1;G.bot={};
    for(const id in G.p)if(lvl(id)>=0)G.bot[id]=1+Math.random()*(HIDE-2)},
  hide(G,id,b){if(G.ph==='hide'&&G.p[id]&&b>=0&&b<BOX)G.pick[id]=b},
  msg(G,from,m){this.hide(G,from,m.b|0)},
  tick(G,dt){if(!G.round)this.newRound(G);G.pt+=dt;const ids=Object.keys(G.p);
    if(G.ph==='hide'){for(const id in G.bot)if(G.pick[id]==null&&G.pt>=G.bot[id])this.hide(G,id,Math.random()*BOX|0);
      if(G.pt>=HIDE){for(const id of ids)if(G.pick[id]==null)G.pick[id]=Math.random()*BOX|0;G.ph='boom';G.pt=0;
        const left=[0,1,2,3,4];G.plan=[];for(let k=0;k<TRIES;k++)G.plan.push(left.splice(Math.random()*left.length|0,1)[0])}}
    else if(G.ph==='boom'){const k=Math.floor((G.pt-.6)/GAP);   // aim for a moment, then BOOM
      G.aim=G.op.length<TRIES&&G.pt>.6?G.plan[G.op.length]:-1;
      if(k>=0&&k<TRIES&&G.op.length===k&&(G.pt-.6)-k*GAP>1){const b=G.plan[k];G.op.push([b,ids.filter(id=>G.pick[id]===b)])}
      if(G.op.length>=TRIES&&G.pt>.6+TRIES*GAP+.4){G.ph='res';G.pt=0;G.aim=-1;
        const out=new Set(G.op.flatMap(o=>o[1]));for(const id of ids)if(!out.has(id))G.p[id].s++}}
    else if(G.pt>3){if(G.round>=ROUNDS)G.done=1;else this.newRound(G)}},
  over(G){return !!G.done},
  snap(G){const s={r:G.round||1,ph:G.ph||'hide',pt:Math.round((G.pt||0)*10)/10,hid:Object.keys(G.pick||{}),op:G.op||[],aim:G.aim==null?-1:G.aim};
    if(G.ph==='res')s.rev=Object.entries(G.pick);return s},

  // ----- every phone -----
  tap(x,y){const s=snap;if(!s||s.cd>0||s.ph!=='hide')return;const b=boxAt(x,y);if(b<0)return;
    V.r=s.r;V.pick=b;beep(500+b*80,.08,'triangle');
    if(isHost){if(G&&G.p[net.id])this.hide(G,net.id,b)}else if(net&&hostId)net.send({t:'gm',b},hostId)},
  draw(c,s){const now=performance.now(),mine=V.r===s.r?V.pick:null;
    if(V.lastR!==s.r){V.lastR=s.r;V.seen=0;V.res=0}
    c.fillStyle='#2d6a4f';c.fillRect(0,0,W,H);c.fillStyle='#40916c';for(let i=0;i<10;i++){c.beginPath();c.arc((i*31)%W,30+(i*47)%(H-30),9,0,7);c.fill()}
    c.fillStyle='#fff';c.font='bold 5px sans-serif';c.fillText('Round '+s.r+' / '+ROUNDS,W/2,19);
    // the boss
    const shake=s.aim>=0?Math.sin(now/40)*1.2:0;c.font='16px sans-serif';c.fillText('🦖',W/2+shake,38);c.font='7px sans-serif';c.fillText('💣',W/2+9,44);
    // boxes
    const opened={};for(const [b,ids] of s.op)opened[b]=ids;
    for(let i=0;i<BOX;i++){const [bx,by]=BXY(i),aim=s.aim===i,w=aim?Math.sin(now/30)*1.5:0;
      if(opened[i]){c.font='16px sans-serif';c.fillText(opened[i].length?'💥':'💨',bx,by);
        opened[i].forEach((id,k)=>{const pl=players[id];if(!pl)return;c.font='6px sans-serif';c.fillText(pl.pet+'😵',bx-6+k*7,by+12)});continue}
      c.fillStyle=aim?'#e76f51':'#b5835a';round(c,bx-12+w,by-12,24,24,3);c.fill();c.strokeStyle='#7f5539';c.lineWidth=1;c.stroke();
      c.beginPath();c.moveTo(bx-12+w,by);c.lineTo(bx+12+w,by);c.stroke();
      c.fillStyle='#fff';c.font='bold 8px sans-serif';c.fillText(i+1,bx+w,by-5);
      if(mine===i&&s.ph!=='res'){const pl=players[net.id];c.font='8px sans-serif';c.fillText(pl?pl.pet:'🙂',bx+w,by+5)}
      if(s.ph==='res'&&s.rev)s.rev.filter(([,b])=>b===i).forEach(([id],k)=>{const pl=players[id];if(pl){c.font='6px sans-serif';c.fillText(pl.pet+'🎉',bx-6+k*7,by+5)}})}
    // sounds for each boom
    if(s.op.length>V.seen){const ids=s.op[s.op.length-1][1];V.seen=s.op.length;
      if(ids.length){beep(80,.5,'sawtooth');setTimeout(()=>beep(55,.4,'sawtooth'),90);try{ids.includes(net.id)&&navigator.vibrate&&navigator.vibrate(200)}catch(e){}}else beep(700,.12,'triangle')}
    // text at the bottom
    c.fillStyle='#000a';round(c,6,128,W-12,26,5);c.fill();c.fillStyle='#fff';
    if(s.cd>0){c.font='bold 5px sans-serif';c.fillText('Hide in a box! It’s a secret 🤫',W/2,136);c.fillText('Then the 🦖 blows up 3 boxes',W/2,145);return}
    const meOut=s.op.some(o=>o[1].includes(net.id));
    if(s.ph==='hide'){c.font='bold 6px sans-serif';c.fillText(mine==null?'Tap a box to hide! ⏱ '+Math.max(0,Math.ceil(HIDE-s.pt)):'Hiding in box '+(mine+1)+' 🤫 ⏱ '+Math.max(0,Math.ceil(HIDE-s.pt)),W/2,135);
      c.font='5px sans-serif';c.fillText('Hidden: '+s.hid.map(id=>players[id]?players[id].pet:'').join(' '),W/2,145)}
    else if(s.ph==='boom'){c.font='bold 6px sans-serif';c.fillText(meOut?'💥 BOOM! You were found!':s.aim>=0?'The 🦖 is aiming at box '+(s.aim+1)+'…':'Phew…',W/2,140)}
    else{c.font='bold 6px sans-serif';c.fillText(meOut?'Found! 😵 Next time…':'You survived! +1 🎉',W/2,140);
      if(!V.res){V.res=1;if(!meOut)[784,988,1175].forEach((f,i)=>setTimeout(()=>beep(f,.12,'triangle'),i*100))}}
  }};
})();
