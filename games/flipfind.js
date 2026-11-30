'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🐚 FLIP & FIND ----- take turns flipping 2 cards. A pair = 1 point and another go. Calm and fair for little kids.
// The host owns the board; phones send "flip card i". Only the player whose turn it is can flip.
(function(){
const PICS=['🍍','🥥','🍌','🐚','🦀','🐠','🐢','🌺','🦜','🐬'],TURN=8;
let V={};
const geo=n=>{const rows=n>16?5:4,cw=21,ch=rows>4?23:27,gy=rows>4?25.5:30;return {rows,cw,ch,xy:i=>[50+(i%4-1.5)*23,(rows>4?36:40)+Math.floor(i/4)*gy]}};
function hit(n,x,y){const g=geo(n);for(let i=0;i<n;i++){const [cx,cy]=g.xy(i);if(Math.abs(x-cx)<g.cw/2+1&&Math.abs(y-cy)<g.ch/2+1)return i}return -1}

MG.flipfind={name:'🐚 Flip & Find',unit:'🐚',len:90,
  how:'Take turns! On your turn, flip 2 cards. Same picture = 1 point and you go again. Not the same = they flip back and it’s the next player’s turn. Remember where things are!',
  reset(){V={}},
  init(G){const ids=Object.keys(players),n=ids.length>2?20:16,r=rng(G.seed),pool=PICS.slice();
    for(let i=pool.length-1;i>0;i--){const j=r()*(i+1)|0;[pool[i],pool[j]]=[pool[j],pool[i]]}
    const c=[];pool.slice(0,n/2).forEach(e=>c.push(e,e));for(let i=c.length-1;i>0;i--){const j=r()*(i+1)|0;[c[i],c[j]]=[c[j],c[i]]}
    G.cards=c.map(e=>({e,up:0,gone:0}));G.order=[];G.turn=0;G.tt=TURN;G.pick=[];G.wait=0},
  add(G,id){G.p[id].mem={};G.p[id].th=1;if(!G.order.includes(id))G.order.push(id)},
  input(){},
  who(G){G.order=G.order.filter(id=>G.p[id]);return G.order[G.turn%Math.max(1,G.order.length)]},
  flip(G,id,i){const c=G.cards[i];if(G.t<=0||G.wait>0||id!==this.who(G)||!c||c.up||c.gone||G.pick.length>=2)return;
    c.up=1;G.pick.push(i);G.tt=TURN;G.flips=(G.flips||0)+1;
    for(const b in G.p){const L=lvl(b);if(L>=0&&Math.random()<[.4,.7,.95][L])G.p[b].mem[i]=c.e}
    if(G.pick.length===2)G.wait=1.1},
  msg(G,from,m){this.flip(G,from,m.i|0)},
  tick(G,dt){const id=this.who(G);if(!id)return;
    if(G.wait>0){G.wait-=dt;if(G.wait<=0){const [a,b]=G.pick,A=G.cards[a],B=G.cards[b];
        if(A.e===B.e){A.gone=B.gone=1;G.p[id].s++;G.match=(G.match||0)+1;G.lastPair=[id,b]}   // a pair: same player goes again
        else{A.up=B.up=0;G.turn++}
        G.pick=[];G.tt=TURN}return}
    G.tt-=dt;const free=G.cards.map((c,i)=>i).filter(i=>!G.cards[i].gone&&!G.cards[i].up);if(!free.length)return;
    if(G.tt<=0){this.flip(G,id,free[Math.random()*free.length|0]);return}          // too slow: a random card flips
    const L=lvl(id),p=G.p[id];if(L<0)return;p.th-=dt;if(p.th>0)return;p.th=[1.3,1,.8][L];
    const known=i=>p.mem[i]!=null&&free.includes(i);let go=-1;
    if(!G.pick.length){for(const i of free){if(!known(i))continue;if(free.some(j=>j!==i&&known(j)&&p.mem[j]===p.mem[i])){go=i;break}}}
    else{const e=G.cards[G.pick[0]].e;const j=free.find(j=>known(j)&&p.mem[j]===e);if(j!=null)go=j}
    if(go<0){const unk=free.filter(i=>!known(i));go=(unk.length?unk:free)[Math.random()*(unk.length?unk:free).length|0]}
    this.flip(G,id,go)},
  over(G,dt){if(!G.cards.every(c=>c.gone)){G.endIn=null;return false}G.endIn=(G.endIn==null?1.5:G.endIn)-dt;return G.endIn<=0},
  snap(G){return {c:G.cards.map(c=>c.gone?-2:c.up?PICS.indexOf(c.e):-1),tu:this.who(G)||'',tt:Math.max(0,Math.ceil(G.tt)),fl:G.flips||0,mt:G.match||0,ml:G.lastPair||null}},

  // ----- every phone -----
  tap(x,y){const s=snap;if(!s||s.cd>0||s.tu!==net.id)return;const i=hit(s.c.length,x,y);if(i<0||s.c[i]!==-1)return;
    if(isHost){if(G&&G.p[net.id])this.flip(G,net.id,i)}else if(net&&hostId)net.send({t:'gm',i},hostId)},
  draw(c,s){const g=geo(s.c.length),me=s.tu===net.id,pl=players[s.tu];
    c.fillStyle='#0f6e86';round(c,0,0,W,H,10);c.fill();c.fillStyle='#ffffff10';for(let i=0;i<8;i++){c.beginPath();c.arc((i*29)%W,20+(i*41)%(H-20),12,0,7);c.fill()}
    // whose turn
    c.fillStyle=me?'#ffe066':'#0006';round(c,8,13.5,W-16,9,4);c.fill();c.fillStyle=me?'#17324d':'#fff';c.font='bold 5px sans-serif';
    c.fillText(s.cd>0?'Get ready… 🐚':me?'Your turn! Flip 2 cards 👆 ⏱'+s.tt:(pl?pl.pet+' '+pl.name+'’s turn… ⏱'+s.tt:''),W/2,18.8);
    s.c.forEach((v,i)=>{const [x,y]=g.xy(i);
      if(v===-2){c.strokeStyle='#ffffff22';c.lineWidth=.6;round(c,x-g.cw/2,y-g.ch/2,g.cw,g.ch,3);c.stroke();return}
      if(v===-1){c.fillStyle=me?'#ffb703':'#8ecae6';round(c,x-g.cw/2,y-g.ch/2,g.cw,g.ch,3);c.fill();c.fillStyle='#ffffff88';c.font='9px sans-serif';c.fillText('🌴',x,y+.5);return}
      c.fillStyle='#fffdf3';round(c,x-g.cw/2,y-g.ch/2,g.cw,g.ch,3);c.fill();c.strokeStyle=pl?pl.color:'#999';c.lineWidth=1.4;c.stroke();
      c.font='12px sans-serif';c.fillText(PICS[v],x,y+.5)});
    // sounds: flips, pairs, my turn
    if(s.fl>(V.fl||0)){beep(560,.05,'triangle')}V.fl=s.fl;
    if(s.mt>(V.mt||0)&&s.ml){const w=players[s.ml[0]],[x,y]=g.xy(s.ml[1]);V.pop={t:performance.now(),x,y,txt:(w?w.pet:'')+' +1'};
      if(s.ml[0]===net.id)[784,988,1175].forEach((f,k)=>setTimeout(()=>beep(f,.1,'triangle'),k*90));else beep(700,.1,'triangle')}V.mt=s.mt;
    if(me&&V.tu!==s.tu&&s.cd<=0){beep(880,.12,'triangle');try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}V.tu=s.tu;
    if(V.pop){const k=(performance.now()-V.pop.t)/900;if(k<1){c.globalAlpha=1-k;c.font='bold 7px sans-serif';c.fillStyle='#ffe066';c.fillText(V.pop.txt,V.pop.x,V.pop.y-k*10);c.globalAlpha=1}}
  }};
})();
