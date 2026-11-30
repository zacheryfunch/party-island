'use strict';
// Party Island — debug add-ons (made by the mini games session). Nothing here changes how games play.
//  🧪 GAME CHECK: while debug mode is on (any debug switch), each game is watched, and when it ends the phone says
//     in one line whether it ended normally (time ran out / the game's own rule / stopped from the menu) or had a problem.
//     The full report goes to the console. Covers every game in MG, including games added later.
//  🖥️ CONSOLE: a debug switch that adds a 🖥️ button (top right) which opens the console on the screen, with a red
//     number for errors. Messages are collected from the start, so opening it later still shows everything.
(function(){
// ---------------- 🖥️ on-screen console ----------------
const LOG=[],MAX=300;let errN=0,seenErr=0;
function txt(a){if(a instanceof Error)return a.message+(a.stack?'\n'+a.stack.split('\n').slice(1,3).join('\n'):'');
  if(typeof a==='object'&&a!==null){try{const s=JSON.stringify(a);return s.length>400?s.slice(0,400)+'…':s}catch(e){return String(a)}}return String(a)}
function add(level,args){const t=new Date().toTimeString().slice(0,8),m=[...args].map(txt).join(' '),last=LOG[LOG.length-1];
  if(last&&last[1]===level&&last[2]===m){last[0]=t;last[3]=(last[3]||1)+1}                 // the same line again: just count it
  else{LOG.push([t,level,m,1]);if(LOG.length>MAX)LOG.shift();if(level==='error')errN++}if(panel&&panel.style.display==='flex')renderLog();badge()}
['log','info','warn','error','debug'].forEach(k=>{const orig=console[k]?console[k].bind(console):()=>{};console[k]=function(...a){add(k==='debug'?'log':k,a);return orig(...a)}});
// where did it really happen? (skip this file, which only passes errors along)
function where(err,file,line){const st=err&&err.stack||'';for(const l of st.split('\n')){if(l.includes('debugtools.js'))continue;const m=l.match(/([^\/\s(]+\.(?:js|html)):(\d+)/);if(m)return m[1]+':'+m[2]}
  return file&&!file.includes('debugtools')?file.split('/').pop()+':'+line:''}
addEventListener('error',e=>{const w=where(e.error,e.filename,e.lineno);add('error',['💥 '+(e.message||'Error')+(w?' ('+w+')':'')])});
addEventListener('unhandledrejection',e=>add('error',['💥 '+txt(e.reason)]));

const css=document.createElement('style');css.textContent=`
#conBtn{position:fixed;right:calc(max(8px,env(safe-area-inset-right)) + 48px);top:max(8px,env(safe-area-inset-top));z-index:31;width:40px;height:40px;border:0;border-radius:12px;font-size:20px;background:#fffc;box-shadow:0 2px 0 #0003;display:none}
#conBtn b{position:absolute;right:-4px;top:-4px;background:#e63946;color:#fff;font:bold 11px sans-serif;border-radius:9px;padding:2px 5px;display:none}
#conPanel{position:fixed;left:8px;right:8px;top:calc(max(8px,env(safe-area-inset-top)) + 48px);height:46vh;z-index:32;background:#000e;border-radius:10px;display:none;flex-direction:column;box-shadow:0 4px 14px #0006}
#conPanel .bar{display:flex;gap:6px;padding:6px}#conPanel .bar button{flex:1;border:0;border-radius:8px;padding:6px;font:bold 12px sans-serif;background:#ffffffdd}
#conLog{flex:1;overflow:auto;padding:4px 8px 8px;font:11px/1.35 monospace;color:#d8f3dc;white-space:pre-wrap;word-break:break-word}
#conLog .warn{color:#ffd166}#conLog .error{color:#ff8fa3}#conLog .t{color:#888}
#chkToast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(max(10px,env(safe-area-inset-bottom)) + 64px);z-index:33;max-width:92vw;padding:8px 12px;border-radius:12px;
  font:bold 13px/1.3 sans-serif;background:#fff;color:#17324d;box-shadow:0 3px 10px #0005;display:none;text-align:center}`;
document.head.appendChild(css);
const btn=document.createElement('button');btn.id='conBtn';btn.setAttribute('aria-label','Console');btn.innerHTML='🖥️<b></b>';document.body.appendChild(btn);
const panel=document.createElement('div');panel.id='conPanel';
panel.innerHTML='<div class="bar"><button data-a="clear">🧹 Clear</button><button data-a="copy">📋 Copy</button><button data-a="close">✖ Close</button></div><div id="conLog"></div>';document.body.appendChild(panel);
const toast=document.createElement('div');toast.id='chkToast';document.body.appendChild(toast);
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function renderLog(){const el=panel.querySelector('#conLog');el.innerHTML=LOG.map(([t,l,m,n])=>`<div class="${l}"><span class="t">${t}</span> ${esc(m)}${n>1?` <b>×${n}</b>`:''}</div>`).join('')||'<div class="t">(nothing yet)</div>';el.scrollTop=el.scrollHeight}
function badge(){const b=btn.querySelector('b'),n=errN-seenErr;b.style.display=n>0?'block':'none';b.textContent=n}
function openCon(){panel.style.display='flex';seenErr=errN;badge();renderLog()}
btn.onclick=()=>{if(panel.style.display==='flex')panel.style.display='none';else openCon()};
panel.onclick=e=>{const a=e.target.dataset&&e.target.dataset.a;if(a==='close')panel.style.display='none';else if(a==='clear'){LOG.length=0;errN=seenErr=0;badge();renderLog()}
  else if(a==='copy'){const t=LOG.map(([t,l,m,n])=>t+' '+l+' '+m+(n>1?' ×'+n:'')).join('\n');try{navigator.clipboard.writeText(t);e.target.textContent='✅ Copied'}catch(err){}setTimeout(()=>e.target.textContent='📋 Copy',1200)}};
// add the switch to the debug menu
if(typeof FLAGINFO!=='undefined'&&!FLAGINFO.some(f=>f[0]==='console'))FLAGINFO.push(['console','🖥️ Console on screen (🖥️ button, top right)']);
const debugOn=()=>typeof FLAGS!=='undefined'&&!!(FLAGS.stay||FLAGS.fast||FLAGS.info||FLAGS.peek||FLAGS.console);
setInterval(()=>{const on=typeof FLAGS!=='undefined'&&!!FLAGS.console;btn.style.display=on?'block':'none';if(!on)panel.style.display='none'},400);

// ---------------- 🧪 game check ----------------
const RESERVED=['t','g','len','seed','time','cd','sc'];
// why a game may end early by its own rule (shown in the report so you know it was on purpose)
const RULE={beads:'everyone finished their puzzle',quickdraw:'all 5 rounds were played',hideboom:'all 3 rounds were played',shake:'everyone reached the flag',
  flipfind:'every pair was found',tilt:'everyone finished the 3 mazes',draw:'everyone had a turn drawing',ship:'the ship broke down (lost all ❤️)',
  sling:'only one player was left standing',pushoff:'only one player was left on the island',bump:'only one player was left on the island'};
// extra checks for each game, run on the host when it ends: return a list of problems (empty = fine)
const num=v=>typeof v==='number'&&isFinite(v);
const EXTRA={
  quickdraw:G=>{const p=[];if(!G.round)p.push('no round was ever started');for(const id in G.p)if(G.p[id].s>5)p.push(name(id)+' has more than 5 wins in 5 rounds');return p},
  hideboom:G=>{const p=[];for(const id in G.p)if(G.p[id].s>3)p.push(name(id)+' scored more than 3 in 3 rounds');if(G.round&&!G.pick)p.push('nobody’s hiding place was recorded');return p},
  shake:G=>{const f=Object.values(G.p).map(q=>q.fin).filter(Boolean);return f.length!==new Set(f).size?['two players got the same finishing place']:[]},
  flipfind:G=>{const gone=(G.cards||[]).filter(c=>c.gone).length,sc=Object.values(G.p).reduce((a,q)=>a+q.s,0),p=[];
    if(gone%2)p.push('an odd number of cards disappeared');if(sc*2!==gone)p.push('points ('+sc+') don’t match the pairs found ('+gone/2+')');return p},
  face:G=>Object.keys(G.p).filter(id=>G.p[id].s<0||G.p[id].s>100).map(id=>name(id)+' has a face score outside 0–100'),
  tilt:G=>Object.keys(G.p).filter(id=>G.p[id].lv>3).map(id=>name(id)+' finished more than 3 mazes'),
  micro:G=>Object.keys(G.p).filter(id=>G.p[id].s>(G.ix||0)+1).map(id=>name(id)+' won more tiny games than were played'),
  draw:G=>!(G.drawers||[]).length?['nobody could draw (no real players?)']:[],
  ship:G=>new Set(Object.values(G.p).map(q=>q.s)).size>1?['crew members ended with different scores (should be the same team score)']:[],
  sling:G=>Object.keys(G.p).filter(id=>!(G.p[id].lives>=0&&G.p[id].lives<=3)).map(id=>name(id)+' has a strange number of lives'),
  paint:G=>{const sc=Object.values(G.p).reduce((a,q)=>a+q.s,0),n=(G.grid||[]).length;return sc>n?['more squares counted ('+sc+') than exist ('+n+')']:[]},
  memory:G=>{const gone=(G.cards||[]).filter(c=>c.gone).length,sc=Object.values(G.p).reduce((a,q)=>a+q.s,0);return sc<gone/2?['points ('+sc+') are fewer than the pairs found on the table ('+gone/2+')']:[]},
  pushoff:G=>Object.values(G.p).filter(q=>!q.out).length>1&&G.t<G.len-.3?['ended early but more than one player is still on the island']:[],
};
const name=id=>(typeof players!=='undefined'&&players[id]?players[id].pet+' '+players[id].name:id);
const title=g=>(MG[g]&&MG[g].name)||g;
let W8=null;     // what we're watching right now
function problem(w,msg){if(!w.problems.includes(msg))w.problems.push(msg)}
// wrap every game's functions once all scripts have loaded (games added later are wrapped too)
function wrapAll(){for(const g in MG){const m=MG[g];if(m.__wrapped)continue;m.__wrapped=1;
  for(const fn of ['init','add','input','tick','snap','over','draw','tap','msg','reset']){const orig=m[fn];if(typeof orig!=='function')continue;
    m[fn]=function(...a){
      if(fn==='tick'&&W8&&W8.G===a[0]){const G=a[0];W8.ticks++;if(!num(G.t))problem(W8,'the game clock (G.t) stopped being a number');if(!num(G.last))problem(W8,'something changed G.last (the main game’s clock)')}
      try{const r=orig.apply(this,a);
        if(fn==='over'&&W8&&W8.G===a[0]&&r)W8.rule=1;
        if(fn==='snap'&&W8&&W8.G===a[0]&&r&&W8.ticks%30===1){const bad=Object.keys(r).filter(k=>RESERVED.includes(k));if(bad.length)problem(W8,'the snapshot uses reserved names: '+bad.join(', ')+' (these break the main game)');
          const size=JSON.stringify(r).length;W8.maxSnap=Math.max(W8.maxSnap,size)}
        return r}
      catch(e){const w=W8||V8;if(w){const k=fn+': '+e.message+' ('+(where(e)||g)+')';w.errors[k]=(w.errors[k]||0)+1}throw e}}}}}
addEventListener('load',wrapAll);setTimeout(wrapAll,0);
// host: start/stop watching when a game begins/ends
let V8=null;    // phone-side (every phone): drawing errors + how well snapshots arrive
setInterval(()=>{if(typeof MG==='undefined')return;wrapAll();
  // --- host side ---
  if(typeof G!=='undefined'&&G&&(!W8||W8.G!==G)){if(W8)finishHost(W8,'switched to a new game');
    W8={G,game:G.game,len:G.len,ticks:0,rule:0,errors:{},problems:[],maxSnap:0,start:performance.now(),bots0:botState(G)}}
  if(W8&&(typeof G==='undefined'||G!==W8.G)){finishHost(W8,null);W8=null}
  // --- every phone ---
  const s=typeof snap!=='undefined'?snap:null,now=performance.now();
  if(typeof phase!=='undefined'&&phase==='game'&&s&&s.g){if(!V8||V8.game!==s.g||V8.seed!==s.seed)V8={game:s.g,seed:s.seed,n:0,last:now,gap:0,errors:{},ref:s};
    if(s!==V8.ref){V8.ref=s;V8.n++;V8.gap=Math.max(V8.gap,now-V8.last);V8.last=now}
    // frozen? a crashed game never ends by itself, so say so right away
    if(!V8.stuck&&V8.n>0&&now-V8.last>2500){V8.stuck=1;const host=typeof isHost!=='undefined'&&isHost;
      if(host&&W8){const p=Object.entries(W8.errors).map(([k,n])=>'💥 error in '+k+(n>1?' (×'+n+')':''));
        report(W8.game,'🧊 the game FROZE (it stopped updating) — go back with ⚙️ Menu → lobby',p.length?p:['the game stopped updating, but no error was caught (check the console)'],[],'host',(now-W8.start)/1000);W8.reported=1}
      else if(!host)report(V8.game,'🧊 no updates from the host for 2.5 s',['the host’s game may have crashed, or the Wi‑Fi dropped'],[],'guest',0)}}
  else if(V8&&typeof phase!=='undefined'&&phase!=='game'){finishPhone(V8,phase);V8=null}},150);

function botState(G){const o={};for(const id in G.p)if(typeof players!=='undefined'&&players[id]&&players[id].bot)o[id]=JSON.stringify(G.p[id]);return o}
function finishHost(w,why){if(w.reported)return;const G=w.G,ph=typeof phase!=='undefined'?phase:'?';
  // why did it end?
  let end;if(why)end='🔁 '+why;
  else if(ph==='results'){if(num(G.t)&&G.t>=w.len-.12)end='⏱ time ran out (or the ⏭️ end-now button)';else if(w.rule)end='🏁 the game’s own rule: '+(RULE[w.game]||'it decided the game was over');else end='❓ it ended early for an unknown reason'}
  else end='🚪 stopped from the menu or the room closed ('+ph+')';
  if(end.startsWith('❓'))problem(w,'the game ended early without its own rule and without the time running out');
  // generic checks
  if(!w.ticks&&ph==='results'&&w.len>1)problem(w,'the game never ran (tick was never called)');
  for(const id in G.p){const s=G.p[id].s;if(!num(s))problem(w,name(id)+'’s score is not a number ('+s+')');else if(s<0)problem(w,name(id)+' has a negative score')}
  if(w.maxSnap>20000)problem(w,'snapshots are very big ('+Math.round(w.maxSnap/1000)+' KB), which may lag on Wi‑Fi');
  for(const [k,n] of Object.entries(w.errors))problem(w,'💥 error in '+k+(n>1?' (×'+n+')':''));
  try{if(EXTRA[w.game]&&ph==='results')EXTRA[w.game](G).forEach(p=>problem(w,p))}catch(e){problem(w,'the extra check itself crashed: '+e.message)}
  // robots: warn (not a problem) if none of them did anything at all
  const bots=Object.keys(w.bots0),idle=bots.filter(id=>G.p[id]&&JSON.stringify(G.p[id])===w.bots0[id]&&!G.p[id].s);
  const warn=bots.length&&idle.length===bots.length&&w.ticks>60?['🤖 the robots didn’t seem to do anything (might be normal for this game)']:[];
  report(w.game,end,w.problems,warn,'host',(performance.now()-w.start)/1000)}
function finishPhone(v,ph){if(typeof isHost!=='undefined'&&isHost){             // the host already got the full report; add its drawing errors there
    const p=Object.entries(v.errors).map(([k,n])=>'💥 error in '+k+(n>1?' (×'+n+')':''));if(p.length)report(v.game,'(drawing on this phone)',p,[],'host-draw',0);return}
  const p=Object.entries(v.errors).map(([k,n])=>'💥 error in '+k+(n>1?' (×'+n+')':''));
  if(v.n<3)p.push('this phone got almost no updates from the host');
  const warn=v.gap>2000?['📶 no update from the host for '+(v.gap/1000).toFixed(1)+' s at one point (Wi‑Fi hiccup?)']:[];
  report(v.game,ph==='results'?'the host ended the game':'🚪 left the game ('+ph+')',p,warn,'guest',0)}
function report(game,end,problems,warns,who,secs){if(!debugOn())return;const t=title(game);
  const head='🧪 '+t+(who==='guest'?' (this phone)':'')+(secs?' · '+secs.toFixed(0)+' s':'');
  if(problems.length){console.error(head+' — ❌ '+problems.length+' problem'+(problems.length>1?'s':'')+'\n   Ended: '+end+'\n'+problems.map(p=>'   • '+p).join('\n')+(warns.length?'\n'+warns.map(p=>'   • '+p).join('\n'):''));
    showToast('❌ '+t+': '+problems[0]+(problems.length>1?' (+'+(problems.length-1)+' more)':''),true)}
  else{const msg=head+' — ✅ all good\n   Ended: '+end+(warns.length?'\n'+warns.map(p=>'   • '+p).join('\n'):'');if(warns.length)console.warn(msg);else console.log(msg);
    if(who!=='host-draw')showToast('✅ '+t+': OK · '+end.replace(/^\S+\s/,''),false)}}
let tT=0;function showToast(m,bad){toast.textContent=m+(bad?'  · tap for details':'');toast.style.border='3px solid '+(bad?'#e63946':'#52b788');toast.style.display='block';
  clearTimeout(tT);tT=setTimeout(()=>toast.style.display='none',bad?12000:4000)}
toast.onclick=()=>{toast.style.display='none';if(typeof FLAGS!=='undefined'){FLAGS.console=true;try{saveFlags()}catch(e){}}btn.style.display='block';openCon()};
})();
