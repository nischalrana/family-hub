// Kingdom of 64: screens, play and voices. The chess rules are in engine.js and the levels in levels.js.
import {store,kids,settings,prefs,progress,slice,saveSlice,today,local} from '../shared/store.js';
import {startCloud} from '../shared/cloud.js';
import {askParent} from '../shared/unlock.js';
import {games} from '../chores/logic.js';
import {creature,stageOf} from '../math/art.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const $=id=>document.getElementById(id);
const GLYPH={K:'\u265A',Q:'\u265B',R:'\u265C',B:'\u265D',N:'\u265E',P:'\u265F'};
const G_=t=>GLYPH[t]+'\uFE0E';
const PNAME={K:'king',Q:'queen',R:'rook',B:'bishop',N:'knight',P:'pawn'};

// ---------- players and saving ----------
// Stars, badges and play time are shared with the family's devices. Voice choices stay on this device,
// because every device has different voices.
let kid=null,P={stars:{},met:{},voice:true,moves:true};
const starsOf=k=>{const o={},b=progress('chess',k).best;for(const x in b)if(x.startsWith('lv.'))o[x.slice(3)]=b[x];return o;};
const total=o=>Object.values(o).reduce((a,b)=>a+b,0);
const save=()=>{const {stars,...mine}=P;local.set('fam:chess:'+kid,JSON.stringify(mine));};
function pickPlayer(k){kid=k;let x={};try{x=JSON.parse(local.get('fam:chess:'+k)||'{}');}catch(e){}P=Object.assign({met:{},voice:true,moves:true},x,{stars:starsOf(k)});home();}
const edit=(game,f)=>{const s=slice(game,kid);f(s);saveSlice(game,kid,s);};
// Saves a finished level. Each new star is also worth 3 coins to spend on hats in Math Quest.
function record(id,n){
  const gain=Math.max(0,n-(P.stars[id]||0));P.stars[id]=Math.max(n,P.stars[id]||0);
  edit('chess',s=>{s.best['lv.'+id]=Math.max(n,s.best['lv.'+id]||0);s.c.plays=(s.c.plays||0)+1;BADGES.forEach(b=>{if(b.test(P.stars)&&!s.badges[b.id])s.badges[b.id]=Date.now();});});
  if(gain)edit('math',s=>{s.c.coins=(s.c.coins||0)+gain*3;});
  return gain*3;
}
let lastTap=0,secs=0;
const bank=()=>{if(!kid||!secs)return;const n=secs;secs=0;edit('chess',s=>{const d=s.days[today()]||={};d.s=(d.s||0)+n;});};
for(const e of['pointerdown','keydown'])addEventListener(e,()=>{lastTap=Date.now();});
setInterval(()=>{if(G&&!document.hidden&&Date.now()-lastTap<60000&&++secs>=20)bank();},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)bank();});
function chooser(){bank();G=null;kid=null;try{speechSynthesis.cancel();}catch(e){}
  $('home').classList.add('hide');$('play').classList.add('hide');$('ov').classList.add('hide');$('who').classList.remove('hide');
  $('players').innerHTML=kids().map(k=>{const f=prefs(k.id),c=progress('math',k.id).cr,b=f['b_'+f.theme],art=b&&c[b]?creature(b,stageOf(c[b].g),{hat:f['h_'+b],label:false}):creature(k.start==='early'?'rabi':'tashi',0,{label:false});
    return `<button data-kid="${esc(k.id)}">${art}${esc(k.name)}<small>${total(starsOf(k.id))} chess stars</small></button>`;}).join('');}
$('players').addEventListener('click',e=>{const b=e.target.closest('[data-kid]');if(b)pickPlayer(b.dataset.kid);});

// ---------- sound & voice ----------
let AC=null;
function tone(f,d,type,when){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(when||0);o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.05);}catch(e){}}
const sfx={move:()=>tone(520,.1,'triangle'),star:()=>{tone(880,.14);tone(1320,.2,'sine',.08);},cap:()=>{tone(330,.12,'square');tone(220,.14,'square',.07);},bad:()=>tone(200,.25,'sawtooth'),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.25,'triangle',i*.12))};
// Voices: rank the device's voices so the most natural one wins, then layer characters on top.
const NOVELTY=/albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
const FEM=/female|woman|samantha|zira|aria|jenny|karen|moira|tessa|serena|ava|allison|susan|victoria|fiona|emma|libby|sonia|natasha|michelle|ana\b|joanna|salli|kimberly|ivy|kendra|nicole|olivia|amy|catherine|hazel|heera|neerja|clara|nancy|sara|jane|elizabeth|ashley|cora|emily|monica/i;
const MALE=/\bmale|man\b|daniel|alex\b|david|guy|mark|fred|ryan|aaron|tom\b|christopher|eric|andrew|brian|arthur|oliver|rishi|george|james|matthew|joey|justin|russell|william|thomas|liam|davis|tony|jason|roger|steffan|ralph|junior/i;
let VOICES=[];
function score(v){let s=0;const n=v.name;
  if(/natural|neural|online|wavenet|studio/i.test(n))s+=60;
  if(/premium/i.test(n))s+=50;if(/enhanced/i.test(n))s+=40;
  if(/google/i.test(n))s+=25;
  if(/espeak|mbrola/i.test(n))s-=40;
  if(NOVELTY.test(n))s-=100;
  if(/^en[-_]US/i.test(v.lang))s+=6;else if(/^en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang))s+=4;
  if(v.localService===false)s+=3;
  return s;}
const gender=v=>FEM.test(v.name)&&!/\bmale\b/i.test(v.name)?'f':MALE.test(v.name)?'m':'?';
function loadVoices(){try{VOICES=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>score(b)-score(a));if(!$('vpanel').classList.contains('hide'))drawVoicePanel();}catch(e){}}
try{loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}catch(e){}
function bestVoice(g,allowNovelty){
  if(P.vname){const v=VOICES.find(v=>v.name===P.vname);if(v)return v;}
  const ok=VOICES.filter(v=>allowNovelty||!NOVELTY.test(v.name));
  if(!ok.length)return null;
  // prefer the wanted gender, but never trade a natural voice for a much worse one
  const top=score(ok[0]);
  return (g&&ok.find(v=>gender(v)===g&&score(v)>=top-30))||ok[0];
}
// Character voices. pitch 0..2, rate multiplier.
const VCHARS=[
  {id:'story',name:'Storyteller',desc:'Warm and natural. The clearest voice.',g:null,pitch:1,rate:.95,line:'Once upon a time, in the Kingdom of Sixty-Four, the pieces got ready to play.'},
  {id:'fairy',name:'Sunny the fairy',desc:'Bright, cheerful and a little sparkly.',g:'f',pitch:1.45,rate:1.05,line:'Hello, little champion! Let\u2019s go collect some stars!'},
  {id:'wizard',name:'Old wizard',desc:'Deep, slow and wise.',g:'m',pitch:.65,rate:.82,line:'Ahh, young one. Every great player once started with a single pawn.'},
  {id:'mouse',name:'Squeaky mouse',desc:'Tiny, fast and very silly.',g:null,pitch:2,rate:1.2,line:'Squeak! I can hop onto any square I like! Well, almost.'},
  {id:'giant',name:'Friendly giant',desc:'Big, booming and gentle.',g:'m',pitch:.3,rate:.78,line:'Fee, fi, fo, fum. I smell a checkmate coming!'},
  {id:'robot',name:'Robo buddy',desc:'Beep boop. A robot on purpose.',g:null,pitch:.6,rate:1,novelty:true,line:'Beep boop. Chess computer ready. Let us play.'},
  {id:'cast',name:'Every piece talks',desc:'Each piece has its own voice.',g:null,pitch:1,rate:1,line:'I am King Kip. And I am Hoppy the Horse! Neigh!'}
];
// Used by "Every piece talks": who is speaking depends on the level's piece.
const PIECEV={K:{g:'m',pitch:.75,rate:.88},Q:{g:'f',pitch:1.15,rate:.95},R:{g:'m',pitch:.55,rate:.85},B:{g:'f',pitch:1.35,rate:1},N:{g:null,pitch:1.5,rate:1.12},P:{g:null,pitch:1.75,rate:1.1}};
function voiceFor(chId){
  let c=VCHARS.find(x=>x.id===chId)||VCHARS[0];
  if(c.id==='cast'){const pc=(G&&G.L.ch)||'K';c=Object.assign({},c,PIECEV[pc]);}
  if(c.id==='robot'){const r=VOICES.find(v=>/zarvox|trinoids|robot/i.test(v.name));if(r&&!P.vname)return {v:r,pitch:1,rate:c.rate};}
  return {v:bestVoice(c.g,c.novelty),pitch:c.pitch,rate:c.rate};
}
let lastSpoken='',chain=0;
function speakWith(t,chId){
  try{speechSynthesis.cancel();}catch(e){return;}
  const vc=voiceFor(chId),my=++chain;
  // Speak one sentence at a time: sounds more natural and avoids long-utterance cutoffs in Chrome.
  const parts=t.replace(/\u2019/g,"'").match(/[^.!?\u2026]+[.!?\u2026]*/g)||[t];
  parts.forEach(s=>{s=s.trim();if(!s)return;const u=new SpeechSynthesisUtterance(s);
    if(vc.v){u.voice=vc.v;u.lang=vc.v.lang;}u.pitch=vc.pitch;u.rate=Math.min(2,vc.rate*(P.vrate||1));
    u.onstart=()=>{if(my!==chain)try{speechSynthesis.cancel();}catch(e){}};
    try{speechSynthesis.speak(u);}catch(e){}});
}
function speak(t){lastSpoken=t;if(!P.voice)return;speakWith(t,P.vchar||'story');}

// ---------- voice panel ----------
function drawVoicePanel(){
  const cur=P.vchar||'story';
  $('vchars').innerHTML=VCHARS.map(c=>`<div class="vc${c.id===cur?' on':''}"><button class="vpick" data-v="${c.id}" aria-pressed="${c.id===cur}"><b>${c.name}</b><span>${c.desc}</span></button><button class="vtry" data-t="${c.id}" aria-label="Try ${c.name}">Try</button></div>`).join('');
  const sel=$('vlist'),best=VOICES[0];
  sel.innerHTML=`<option value="">Automatic${best?' ('+best.name.replace(/^Microsoft |^Google /,'').slice(0,40)+')':''}</option>`+VOICES.map(v=>{const n=v.name.replace(/</g,'&lt;');const tag=score(v)>=40?' \u2605 natural':'';return `<option value="${n.replace(/"/g,'&quot;')}"${P.vname===v.name?' selected':''}>${n} (${v.lang})${tag}</option>`;}).join('');
  $('vrate').value=P.vrate||1;
  const good=VOICES.some(v=>score(v)>=40);
  $('vtip').innerHTML=!VOICES.length?'This browser has no voices installed yet, so read-aloud can\u2019t play. Try Chrome, Edge or Safari.':good?'Voices marked \u2605 natural sound the most human.':
    'This device only has basic voices, so they may sound robotic. For much better voices: <b>iPhone/iPad</b>: Settings \u203a Accessibility \u203a Spoken Content \u203a Voices \u203a English, then download an <i>Enhanced</i> or <i>Premium</i> voice. <b>Windows</b>: open this page in Microsoft Edge (its \u201cOnline (Natural)\u201d voices are excellent). <b>Android/Chromebook</b>: use Chrome with Google voices.';
}
function openVoice(){loadVoices();drawVoicePanel();$('vpanel').classList.remove('hide');$('vpanel').querySelector('.vpc').scrollTop=0;$('vchars').querySelector('.vpick')?.focus({preventScroll:true});}
$('vchars').addEventListener('click',e=>{const p=e.target.closest('[data-v]'),t=e.target.closest('[data-t]');
  if(p){P.vchar=p.dataset.v;save();drawVoicePanel();const c=VCHARS.find(x=>x.id===P.vchar);speakWith(c.line,c.id);}
  if(t){const c=VCHARS.find(x=>x.id===t.dataset.t);speakWith(c.line,c.id);}});
$('vlist').onchange=()=>{P.vname=$('vlist').value||null;save();const c=VCHARS.find(x=>x.id===(P.vchar||'story'));speakWith(c.line,c.id);};
$('vrate').oninput=()=>{P.vrate=+$('vrate').value;save();};
$('vrate').onchange=()=>speakWith('This is how fast I will talk.',P.vchar||'story');
$('vdone').onclick=()=>$('vpanel').classList.add('hide');
$('vpanel').addEventListener('click',e=>{if(e.target.id==='vpanel')$('vpanel').classList.add('hide');});
$('tVoiceSet').onclick=openVoice;$('pVoice').onclick=openVoice;
function msg(t,kind,talk){const m=$('msg');m.textContent=t;m.className='msg'+(kind?' '+kind:'');if(talk!==false)speak(t);}

// ---------- home ----------
function home(){
  bank();G=null;try{speechSynthesis.cancel();}catch(e){}
  $('who').classList.add('hide');$('hello').textContent=`Hi, ${kids().find(k=>k.id===kid)?.name||'friend'}!`;
  $('play').classList.add('hide');$('home').classList.remove('hide');$('ov').classList.add('hide');
  $('cast').innerHTML='KQRBNP'.split('').map(t=>`<div><b class="glyph wg">${G_(t)}</b><span>${CHARS[t].name}</span></div>`).join('');
  const got=Object.values(P.stars).reduce((a,b)=>a+b,0);
  $('total').innerHTML=`<i>\u2605</i> ${got} of ${LEVELS.length*3} stars`;
  $('badges').innerHTML=BADGES.map(b=>`<span class="badge${b.test(P.stars)?' on':''}">${b.name}</span>`).join('');
  $('tVoice').setAttribute('aria-pressed',P.voice);$('tMoves').setAttribute('aria-pressed',P.moves);
  $('worlds').innerHTML=WORLDS.map(w=>{
    const ls=LEVELS.filter(l=>l.w===w.id);
    return `<article class="world"><h2 style="background:${w.color}">${w.id}. ${w.name}<small>${w.blurb}</small></h2><div class="lvls">${ls.map((l,i)=>{
      const n=P.stars[l.id]||0,st=[1,2,3].map(k=>`<span class="${k<=n?'f':''}">\u2605</span>`).join('');
      const lab=l.title||('Level '+(i+1));
      return `<button class="lv${l.challenge?' ch':''}${l.title?' wide':''}" data-lv="${l.id}" aria-label="${lab}, ${n} stars"><b class="glyph wg">${G_(l.ch)}</b><span>${lab}</span><em>${st}</em></button>`;}).join('')}</div></article>`;}).join('');
  window.scrollTo(0,0);
}
$('worlds').addEventListener('click',e=>{const b=e.target.closest('[data-lv]');if(b)openLevel(b.dataset.lv);});
$('tVoice').onclick=()=>{P.voice=!P.voice;save();$('tVoice').setAttribute('aria-pressed',P.voice);if(P.voice)speak('Read aloud is on.');else try{speechSynthesis.cancel();}catch(e){}};
$('tMoves').onclick=()=>{P.moves=!P.moves;save();$('tMoves').setAttribute('aria-pressed',P.moves);};
$('swap').onclick=chooser;

// ---------- level play ----------
let G=null;
const SOLO=['stars','capture','safe','escape'];
function pieceName(p){return p[0]==='w'?CHARS[p[1]].name:'Grumble\u2019s '+PNAME[p[1]];}
// The daily limit from the hub's Parents tab. It stops a new level from starting, never one in progress.
let more=0;
const timeUp=()=>{const m=settings().limitChess;return !!m&&(progress('chess',kid).days[today()]?.s||0)/60>=m+more;};
// Some children's games wait for their chores. A grown-up can open them from here too.
function choresFirst(g){home();const t=g.hide?'Games are closed today.':'Chores first, then games.';
  overlay(t,null,`${g.left?`${g.left} to go. `:''}King Kip will wait for you.`,null,[['OK',home,'go'],['Grown-up: open for now',askMore]]);speak(t);}
function rest(){home();const t='Great playing today! King Kip and his friends are resting too. See you next time.';
  overlay('Time for a break',null,t,null,[['All done',home,'go'],['Grown-up: 10 more minutes',askMore]]);speak(t);}
async function askMore(){if(await askParent()){more+=10;home();}}
function openLevel(id){
  const L=LEVELS.find(l=>l.id===id);if(!L)return home();
  bank();const g=games(kid);if(!more&&(!G||G.over)&&!g.open)return choresFirst(g);if((!G||G.over)&&timeUp())return rest();
  const s=L.type==='game'?startPos():fromPlace(L.place,'w');
  G={L,s,hist:[],sel:null,stars:new Set((L.stars||[]).map(sq)),moves:0,hints:0,wrong:0,over:false,busy:false,step:1,last:null,hint:null,pop:-1,par:0};
  if(L.type==='stars'||L.type==='capture'){const p=solveSolo(s,[...G.stars],12);G.par=p?p.length:0;}
  $('home').classList.add('hide');$('ov').classList.add('hide');$('play').classList.remove('hide');
  const idx=LEVELS.filter(l=>l.w===L.w).indexOf(L)+1;
  $('ltitle').textContent=L.title||`World ${L.w} \u00b7 Level ${idx}`;
  const c=CHARS[L.ch];
  if(L.type==='game'||L.type==='pawns'){$('pic').textContent=G_(L.ch);$('wname').textContent=L.type==='game'?'You vs. Grumble':'Pawn race';$('wsay').textContent=L.type==='game'?'You play the white pieces. Checkmate Grumble\u2019s king to win.':'Pawns only. First to the far side wins.';}
  else{$('pic').textContent=G_(L.ch);$('wname').textContent=c.name;$('wsay').textContent=L.w===1?c.say:'Grumble\u2019s pieces are the dark ones.';}
  let spoken=L.say;
  if(L.w===1&&!P.met[L.ch]){spoken=c.say+' '+L.say;P.met[L.ch]=true;save();}
  msg(L.say,'',false);speak(spoken);
  draw();window.scrollTo(0,0);
}
function playerMoves(){return G&&G.s.turn==='w'?legal(G.s):[];}
function draw(){
  const s=G.s,b=s.b,mine=G.sel!=null?playerMoves().filter(m=>m.from===G.sel):[];
  const tg=new Set(mine.map(m=>m.to));
  const chk=inCheck(s,s.turn)?s.b.indexOf(s.turn+'K'):-1;
  let h='';
  for(let i=0;i<64;i++){
    const p=b[i],cls=['sq',isDark(i)?'d':'l'];
    if(G.sel===i)cls.push('sel');if(G.last&&(G.last.from===i||G.last.to===i))cls.push('last');if(i===chk)cls.push('chk');
    if(G.hint&&(G.hint.from===i||G.hint.to===i))cls.push('hint');
    let inner='',lab=nm(i);
    if(G.stars.has(i)){inner+='<span class="star">\u2605</span>';lab+=', star';}
    if(p){if(p[0]==='x'){inner+='<span class="rock"></span>';lab+=', rock';}else{inner+=`<span class="pc ${p[0]}${G.pop===i?' pop':''}">${G_(p[1])}</span>`;lab+=', '+pieceName(p);}}
    if(tg.has(i)&&P.moves)inner+=`<span class="${p?'ring':'dot'}"></span>`;
    if((i&7)===0)inner+=`<span class="rk">${8-(i>>3)}</span>`;
    if((i>>3)===7)inner+=`<span class="fl">${'abcdefgh'[i&7]}</span>`;
    h+=`<button class="${cls.join(' ')}" data-i="${i}" aria-label="${lab}">${inner}</button>`;
  }
  $('board').innerHTML=h;G.pop=-1;
  const T=G.L.type;let st=`<span>Moves: <b>${G.moves}</b></span>`;
  if(T==='stars')st+=`<span>Stars left: <b>${G.stars.size}</b></span>`;
  if(G.par)st+=`<span>Three stars: <b>${G.par} moves</b> or fewer</span>`;
  if(T==='mate')st+=`<span>Goal: <b>checkmate in ${G.L.n}</b></span>`;
  if(T==='game'||T==='pawns')st+=`<span>Grumble: <b>${G.L.level}</b></span>`;
  $('stats').innerHTML=st;
  $('undo').disabled=!G.hist.length||G.over||G.busy;$('hint').disabled=G.over||G.busy;
}
$('board').addEventListener('click',e=>{
  const t=e.target.closest('.sq');if(!t||!G||G.over||G.busy)return;
  const i=+t.dataset.i,p=G.s.b[i],ms=playerMoves();
  if(G.sel!=null){const m=ms.find(m=>m.from===G.sel&&m.to===i);if(m)return play(m);}
  if(p&&p[0]==='w'){
    G.sel=G.sel===i?null:i;
    if(G.sel!=null&&!ms.some(m=>m.from===i))msg(inCheck(G.s,'w')?'King Kip is in check! This piece can\u2019t help right now.':pieceName(p)+' has no moves right now.','bad');
    else tone(660,.06);
  }else if(G.sel!=null){
    const who=pieceName(G.s.b[G.sel]);G.sel=null;
    msg(inCheck(G.s,'w')?'King Kip is in check! You must get him out of danger.':who+' can\u2019t go there.'+(P.moves?' Look for the dots!':''),'bad');sfx.bad();
  }else if(p&&p[0]==='b')msg('That\u2019s one of Grumble\u2019s pieces. Tap one of your white pieces.','',true);
  draw();
});
function snap(){return {s:G.s,stars:new Set(G.stars),moves:G.moves,step:G.step,last:G.last};}
function restore(x){G.s=x.s;G.stars=x.stars;G.moves=x.moves;G.step=x.step;G.last=x.last;G.sel=null;G.hint=null;}
function play(m){
  G.hist.push(snap());
  G.s=make(G.s,m);G.moves++;G.sel=null;G.hint=null;G.last=m;G.pop=m.to;
  if(SOLO.includes(G.L.type)){G.s.turn='w';G.s.ep=-1;}
  m.cap?sfx.cap():sfx.move();
  draw();H[G.L.type](m);
}
const rate=()=>{let r=!G.par||G.moves<=G.par?3:G.moves<=G.par+2?2:1;if(G.hints)r=Math.min(r,2);return r;};
const rateWrong=()=>{let r=G.wrong===0?3:G.wrong===1?2:1;if(G.hints)r=Math.min(r,2);return r;};
function later(f,ms){G.busy=true;draw();const me=G;setTimeout(()=>{if(G!==me)return;G.busy=false;f();draw();},ms);}
const H={
  stars(m){
    if(G.stars.has(m.to)){G.stars.delete(m.to);sfx.star();}
    if(!G.stars.size)return win(rate(),m.promo?'Pip became a queen and got every star!':'You collected every star!');
    if(m.promo)msg('Pip reached the end and became a Queen! Now grab the last star.','good');
    else msg(G.stars.size===1?'One more star to go!':G.stars.size+' more stars to go!','',false);
    draw();
  },
  capture(m){
    if(!G.s.b.some(p=>p&&p[0]==='b'))return win(rate(),'You captured all of Grumble\u2019s pawns!');
    msg(m.cap?'Gotcha! Keep going.':'Now find a pawn to capture.','',false);draw();
  },
  safe(m){
    if(m.cap&&!attacked(G.s.b,m.to,'b'))return win(rateWrong(),'Safe capture! Nobody could take you back.');
    G.wrong++;sfx.bad();const name=pieceName(m.piece);
    if(m.cap){
      const t=Object.assign({},G.s,{turn:'b'}),r=legal(t).find(x=>x.to===m.to);
      msg('Uh oh, was that piece guarded?','bad',false);
      later(()=>{
        if(r){G.s=make(t,r);G.s.turn='w';G.last=r;G.pop=r.to;sfx.cap();}
        msg('Oh no! That piece was guarded, so Grumble took '+name+' back. Try a different capture!','bad');
        later(()=>restore(G.hist.pop()),2600);
      },700);
    }else{msg('That move doesn\u2019t capture anything. Look for a piece to take!','bad');later(()=>restore(G.hist.pop()),1600);}
  },
  escape(m){
    win(G.hints?2:3,m.cap?'You captured the attacker! King Kip is safe.':m.piece[1]==='K'?'King Kip walked to safety!':'You blocked the attack! King Kip is safe.');
  },
  mate(m){
    const st=status(G.s);
    if(st==='mate')return win(rateWrong(),'Checkmate! The king is trapped. Amazing!');
    if(G.L.n===2&&G.step===1&&st==='play'&&legal(G.s).every(r=>mateIn(make(G.s,r),1))){
      G.step=2;msg(inCheck(G.s,'b')?'Check! Great move. Now Grumble moves\u2026':'Great move! Now Grumble moves\u2026','good');
      return later(()=>{const rs=legal(G.s),r=rs[Math.floor(Math.random()*rs.length)];G.s=make(G.s,r);G.last=r;G.pop=r.to;r.cap?sfx.cap():sfx.move();msg('Now finish it: find the checkmate!','');},1100);
    }
    G.wrong++;sfx.bad();
    msg(st==='stale'?'Oops! That\u2019s stalemate: Grumble can\u2019t move but isn\u2019t in check. That\u2019s a tie. Try again!':inCheck(G.s,'b')?'Check! But the king can still escape. Try again!':(G.L.n===2&&G.step===1?'Good idea, but Grumble could escape. Try another first move!':'Not checkmate yet. Try again!'),'bad');
    later(()=>restore(G.hist.pop()),1800);
  },
  pawns(m){if(!endVs())computer();},
  game(m){if(!endVs())computer();}
};
function endVs(){
  if(G.L.type==='pawns'){const w=pawnWinner(G.s);if(w==='w'){win(G.L.level==='hard'?3:(G.hints?2:3),'You won the pawn race!');return true;}if(w==='b'){lose('Grumble got a pawn to the end first.');return true;}return false;}
  const st=status(G.s);
  if(st==='mate'){if(G.s.turn==='b')win(G.hints?2:3,'Checkmate! You beat Grumble!');else lose('Checkmate. Grumble won this time.');return true;}
  if(st==='stale'||st==='draw'||G.moves>=150){win(1,st==='stale'?'Stalemate! Nobody can move, so it\u2019s a tie.':'It\u2019s a draw! Nobody can win from here.','It\u2019s a tie!');return true;}
  return false;
}
function computer(){
  msg('Grumble is thinking\u2026','',false);
  later(()=>{
    const s=G.s,lv=G.L.level;let r;
    if(G.L.type==='pawns')r=pawnMove(s,lv==='easy'?1:4,lv==='easy'?150:0);
    else r=lv==='easy'?easyMove(s):lv==='medium'?bestMove(s,2,50):bestMove(s,3,0);
    if(r){G.s=make(s,r);G.last=r;G.pop=r.to;r.cap?sfx.cap():sfx.move();}
    if(endVs())return;
    if(inCheck(G.s,'w'))msg('Check! Grumble is attacking King Kip. Protect him!','bad');
    else if(r&&r.cap)msg('Grumble captured your '+PNAME[r.cap[1]]+'. Your turn!','');
    else msg('Your turn!','',false);
  },420);
}
function hint(){
  if(!G||G.over||G.busy)return;const s=G.s,T=G.L.type;let m=null;
  if(T==='stars'||T==='capture'){const p=solveSolo(s,[...G.stars],12);m=p&&p[0];}
  else if(T==='safe')m=legal(s).find(x=>x.cap&&!attacked(make(s,x).b,x.to,'b'));
  else if(T==='escape')m=legal(s).sort((a,b)=>(b.cap?1:0)-(a.cap?1:0))[0];
  else if(T==='mate')m=mateIn(s,G.step===1?G.L.n:1);
  else if(T==='pawns')m=pawnMove(s,3,0);
  else m=bestMove(s,2,0);
  if(!m)return msg('Hmm, I can\u2019t find a hint here. Try Start over.','');
  G.hints++;G.hint=m;G.sel=m.from;
  msg('Try moving '+pieceName(m.piece)+' to the glowing square.','good');draw();
}
$('hint').onclick=hint;
$('undo').onclick=()=>{if(!G||!G.hist.length||G.over||G.busy)return;restore(G.hist.pop());msg('Move taken back. Try again!','',false);draw();};
$('restart').onclick=()=>G&&openLevel(G.L.id);
$('back').onclick=home;
$('hear').onclick=()=>{const t=lastSpoken||$('msg').textContent;const was=P.voice;P.voice=true;speak(t);P.voice=was;};

// ---------- results ----------
function confetti(){const cs=['#d62839','#ffc93c','#2a9d8f','#fb8500','#3fa7ff'];for(let k=0;k<40;k++){const c=document.createElement('i');c.className='conf';c.style.left=Math.random()*100+'vw';c.style.background=cs[k%5];c.style.animationDuration=(1.6+Math.random()*1.8)+'s';c.style.animationDelay=Math.random()*.4+'s';$('ov').appendChild(c);setTimeout(()=>c.remove(),4200);}}
function overlay(title,stars,text,badge,buttons){
  $('ovt').textContent=title;
  $('ovs').innerHTML=stars==null?'':[1,2,3].map(k=>`<span class="${k<=stars?'f':''}" style="animation-delay:${k*.15}s">\u2605</span>`).join('');
  $('ovp').textContent=text;$('ovbadge').innerHTML=badge?`<div class="nb">New badge: ${badge}</div>`:'';
  $('ovb').innerHTML=buttons.map((b,i)=>`<button class="btn ${b[2]||''}" data-k="${i}">${b[0]}</button>`).join('');
  $('ovb').onclick=e=>{const k=e.target.closest('[data-k]');if(k)buttons[+k.dataset.k][1]();};
  $('ov').classList.remove('hide');
}
function win(n,text,title){
  G.over=true;draw();
  const before=BADGES.filter(b=>b.test(P.stars)).map(b=>b.id);
  const coins=record(G.L.id,n);
  const nb=BADGES.find(b=>b.test(P.stars)&&!before.includes(b.id));
  const i=LEVELS.indexOf(G.L),next=LEVELS[i+1],id=G.L.id;
  sfx.win();
  setTimeout(()=>{
    if(!G||G.L.id!==id)return;
    const tt=title||(n===3?'Super!':n===2?'Great job!':'You did it!');
    const extra=n<3&&G.par&&G.moves>G.par?` Can you do it in ${G.par} moves for three stars?`:(n<3&&G.hints&&G.L.type!=='game'?' Try again without a hint for three stars!':'');
    overlay(tt,n,text+extra+(coins?` You earned ${coins} Math Quest coins!`:''),nb&&nb.name,[next?['Next level',()=>openLevel(next.id),'go']:['Back to the map',home,'go'],['Play again',()=>openLevel(id)],['Map',home]]);
    if(n>1||G.L.type!=='game')confetti();
    speak(text+(n===3?' Three stars!':'')+(nb?' You earned the '+nb.name+' badge!':''));
  },650);
}
function lose(text){
  G.over=true;draw();const id=G.L.id;
  setTimeout(()=>{overlay('Good try!',null,text+' Every chess player loses sometimes. Want to try again?',null,[['Try again',()=>openLevel(id),'go'],['Map',home]]);speak(text+' Want to try again?');},700);
}

// ---------- start ----------
// Stars arriving from another device show up on the map, but never interrupt a level.
store.on(why=>{if(why==='local'||G)return;if(!kid)return chooser();P.stars=starsOf(kid);if($('vpanel').classList.contains('hide')){const y=scrollY;home();scrollTo(0,y);}});
chooser();startCloud();
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
