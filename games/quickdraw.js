'use strict';
// Party Island mini game — see GAMES.md for how mini games work.
// ----- 🤠 QUICK DRAW ----- wait for "FIRE!", tap first. Fake words trick you. 5 rounds.
// The host plans each round (when FIRE comes, which fake words) and sends the plan;
// every phone times its OWN reaction and sends back just that number, so Wi-Fi delay doesn't matter.
(function(){
const FAKE=['FISH!','FIVE!','FROG!','FIND!','FIX!','FLY!'],ROUNDS=5,SHOW=2.8;
let V={};
function rand(a,b){return a+Math.random()*(b-a)}

MG.quickdraw={name:'🤠 Quick Draw',unit:'🤠',len:60,
  how:'Wait… wait… when the screen says FIRE!, tap as fast as you can! The fastest wins the round. Tap too early (on FISH! or FIVE!) and you’re out of that round. 5 rounds.',
  reset(){V={}},
  init(G){G.round=0;G.st='go'},
  add(G,id){},
  input(){},
  newRound(G){G.round++;G.rs=G.t;G.st='go';G.ans={};G.res=null;G.win='';
    G.fa=Math.round(rand(2,5.2)*100)/100;G.fk=[];let t=rand(.8,1.4);
    while(t<G.fa-.7&&G.fk.length<3){if(Math.random()<.65)G.fk.push([Math.round(t*100)/100,Math.random()*FAKE.length|0]);t+=rand(.8,1.3)}
    G.bot={};for(const id in G.p){const L=lvl(id);if(L<0)continue;
      if(Math.random()<[.22,.1,.03][L]){const f=G.fk.length?G.fk[Math.random()*G.fk.length|0][0]+rand(.15,.35):rand(.6,G.fa-.2);G.bot[id]=[Math.min(f,G.fa-.05),-1]}
      else{const ms=Math.round([600,400,250][L]*rand(.8,1.3));G.bot[id]=[G.fa+ms/1000,ms]}}},
  got(G,id,r,ms){if(!G.p[id]||r!==G.round||G.st!=='go'||G.ans[id]!=null)return;G.ans[id]=ms<0?-1:Math.max(80,Math.min(9999,ms|0))},
  msg(G,from,m){this.got(G,from,m.r|0,+m.ms)},
  tick(G,dt){if(!G.round)this.newRound(G);const rt=G.t-G.rs;
    if(G.st==='go'){for(const id in G.bot)if(G.ans[id]==null&&rt>=G.bot[id][0])this.got(G,id,G.round,G.bot[id][1]);
      const ids=Object.keys(G.p);if(ids.every(id=>G.ans[id]!=null)||rt>G.fa+2.5){G.st='res';G.re=rt;
        let best=null;for(const id of ids){const a=G.ans[id];if(a!=null&&a>=0&&(!best||a<G.ans[best]))best=id}
        if(best){G.win=best;G.p[best].s++}
        G.res=ids.map(id=>[id,G.ans[id]==null?-2:G.ans[id]])}}
    else if(rt>G.re+SHOW){if(G.round>=ROUNDS)G.done=1;else this.newRound(G)}},
  over(G){return !!G.done},
  snap(G){return {r:G.round,rt:Math.round((G.t-(G.rs||0))*100)/100,fa:G.fa||9,fk:G.fk||[],st:G.st,res:G.res,w:G.win||''}},

  // ----- every phone -----
  tap(x,y){const s=snap;if(!s||s.cd>0||s.st!=='go'||!s.r||V.sent===s.r||V.r!==s.r)return;
    const el=(performance.now()-V.start)/1000,ms=el<s.fa?-1:Math.round((el-s.fa)*1000);V.sent=s.r;V.mine=ms;
    beep(ms<0?150:1000,ms<0?.3:.08,ms<0?'sawtooth':'square');
    if(isHost){if(G&&G.p[net.id])this.got(G,net.id,s.r,ms)}else if(net&&hostId)net.send({t:'gm',r:s.r,ms},hostId)},
  draw(c,s){const now=performance.now();
    if(s.r&&V.r!==s.r){V={r:s.r,start:now-s.rt*1000,said:{}}}
    else if(s.r&&s.st==='go'){const est=now-s.rt*1000;if(est<V.start)V.start=est} // keep the fastest (least delayed) estimate
    const el=s.r?(now-V.start)/1000:-1,fire=s.st==='go'&&s.r&&el>=s.fa,early=V.sent===s.r&&V.mine<0;
    // background: desert, red flash on FIRE
    c.fillStyle=fire&&V.sent!==s.r?'#e63946':'#f4a261';c.fillRect(0,0,W,H);
    c.fillStyle='#e9c46a';c.fillRect(0,H-40,W,40);c.font='14px sans-serif';c.fillText('🌵',12,H-48);c.fillText('🌵',88,H-44);c.fillText('☀️',82,24);
    c.fillStyle='#fff';c.font='bold 5px sans-serif';if(s.r)c.fillText('Round '+s.r+' / '+ROUNDS,W/2,19);
    if(s.cd>0||!s.r){c.font='bold 9px sans-serif';c.fillText('Get ready…',W/2,62);tip(c);return}
    if(s.st==='go'){let word='Ready…',col='#fff',size=12;
      if(fire){word='FIRE!';size=22;if(!V.said.fire){V.said.fire=1;beep(1200,.25,'square');try{navigator.vibrate&&navigator.vibrate(120)}catch(e){}}}
      else for(const [t,k] of s.fk)if(el>=t&&el<t+.75){word=FAKE[k];col='#ffe066';size=18;if(!V.said[t]){V.said[t]=1;beep(500,.15,'triangle')}}
      if(early){word='Too early!';col='#fff';size=11}
      else if(V.sent===s.r){word=(V.mine/1000).toFixed(2)+' s';size=14}
      c.font='bold '+size+'px sans-serif';c.lineWidth=2;c.strokeStyle='#0006';c.strokeText(word,W/2,70);c.fillStyle=col;c.fillText(word,W/2,70);
      c.font='bold 5px sans-serif';c.fillStyle='#fff';c.fillText(early?'😵 Wait for FIRE next time!':V.sent===s.r?'Waiting for the others…':fire?'TAP! TAP! TAP!':'Tap ONLY on FIRE!',W/2,92);
      return}
    // results of this round
    const pw=s.w&&players[s.w];c.font='bold 8px sans-serif';c.fillStyle='#fff';c.fillText(pw?pw.pet+' wins!':'Nobody wins!',W/2,38);
    if(V.won!==s.r&&s.w){V.won=s.r;if(s.w===net.id)[784,988,1175].forEach((f,i)=>setTimeout(()=>beep(f,.12,'triangle'),i*100));else beep(400,.15,'triangle')}
    (s.res||[]).slice().sort((a,b)=>(a[1]<0)-(b[1]<0)||a[1]-b[1]).forEach(([id,ms],i)=>{const pl=players[id];if(!pl)return;const y=52+i*15;
      c.fillStyle=id===s.w?'#ffe066':id===net.id?'#fff':'#ffffffaa';round(c,10,y-6,W-20,12,4);c.fill();
      c.fillStyle=pl.color;c.beginPath();c.arc(18,y,4.5,0,7);c.fill();c.font='6px sans-serif';c.fillText(pl.pet,18,y+.4);
      c.textAlign='left';c.fillStyle='#17324d';c.font='bold 4.6px sans-serif';c.fillText(pl.name+(id===s.w?' 👑':''),25,y+.3);
      c.textAlign='right';c.fillText(ms===-1?'Too early! 😵':ms===-2?'😴':(ms/1000).toFixed(2)+' s',W-14,y+.3);c.textAlign='center'})}
};
function tip(c){c.fillStyle='#000a';round(c,10,100,W-20,22,5);c.fill();c.fillStyle='#fff';c.font='bold 5px sans-serif';
  c.fillText('Tap as fast as you can on FIRE! 🤠',W/2,108);c.fillText('Don’t tap on FISH! or FIVE!',W/2,116)}
})();
