/* Reading aloud, and the panel to choose who reads. Used by Kingdom of 64, Frog Pond, Story Trail and Memory Mountain.
   speech({prefs, save, lines, extra}): prefs() gives the player's choices on this device (voice, vchar, vname, vrate),
   save() keeps them, lines has a sample sentence for each voice, and extra adds voices that only one game has.
   It ranks the device's voices so the most natural one wins, then layers characters on top. */
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('speech.css',import.meta.url);document.head.append(css);
const $=id=>document.getElementById(id);
const NOVELTY=/albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
const FEM=/female|woman|samantha|zira|aria|jenny|karen|moira|tessa|serena|ava|allison|susan|victoria|fiona|emma|libby|sonia|natasha|michelle|ana\b|joanna|salli|kimberly|ivy|kendra|nicole|olivia|amy|catherine|hazel|heera|neerja|clara|nancy|sara|jane|elizabeth|ashley|cora|emily|monica/i;
const MALE=/\bmale|man\b|daniel|alex\b|david|guy|mark|fred|ryan|aaron|tom\b|christopher|eric|andrew|brian|arthur|oliver|rishi|george|james|matthew|joey|justin|russell|william|thomas|liam|davis|tony|jason|roger|steffan|ralph|junior/i;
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
// Character voices. pitch 0..2, rate multiplier. Each game writes its own sample line for them.
const CAST=[
  {id:'story',name:'Storyteller',desc:'Warm and natural. The clearest voice.',g:null,pitch:1,rate:.95},
  {id:'fairy',name:'Sunny the fairy',desc:'Bright, cheerful and a little sparkly.',g:'f',pitch:1.45,rate:1.05},
  {id:'wizard',name:'Old wizard',desc:'Deep, slow and wise.',g:'m',pitch:.65,rate:.82},
  {id:'mouse',name:'Squeaky mouse',desc:'Tiny, fast and very silly.',g:null,pitch:2,rate:1.2},
  {id:'giant',name:'Friendly giant',desc:'Big, booming and gentle.',g:'m',pitch:.3,rate:.78},
  {id:'robot',name:'Robo buddy',desc:'Beep boop. A robot on purpose.',g:null,pitch:.6,rate:1,novelty:true}
];
const PANEL=`<div class="ov hide" id="vpanel" role="dialog" aria-modal="true" aria-labelledby="vtitle"><div class="ovc vpc"><h2 id="vtitle">Who should read to you?</h2><div class="vgrid" id="vchars"></div><label class="vrow" for="vlist">Device voice<select id="vlist"></select></label><label class="vrow" for="vrate">Talking speed<input type="range" id="vrate" min="0.7" max="1.3" step="0.05" value="1"></label><p class="vtip" id="vtip"></p><button class="btn go" id="vdone" style="width:100%">Done</button></div></div>`;
export function speech({prefs,save,lines,extra=[]}){
  const VCHARS=[...CAST.map(c=>({...c,line:lines[c.id]})),...extra.map(c=>({g:null,pitch:1,rate:1,...c}))];
  let VOICES=[];
  document.body.insertAdjacentHTML('beforeend',PANEL);
  const isOpen=()=>!$('vpanel').classList.contains('hide');
  function loadVoices(){try{VOICES=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>score(b)-score(a));if(isOpen())drawVoicePanel();}catch(e){}}
  try{loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}catch(e){}
  function bestVoice(g,allowNovelty){
    if(prefs().vname){const v=VOICES.find(v=>v.name===prefs().vname);if(v)return v;}
    const ok=VOICES.filter(v=>allowNovelty||!NOVELTY.test(v.name));
    if(!ok.length)return null;
    // prefer the wanted gender, but never trade a natural voice for a much worse one
    const top=score(ok[0]);
    return (g&&ok.find(v=>gender(v)===g&&score(v)>=top-30))||ok[0];
  }
  function voiceFor(chId){
    let c=VCHARS.find(x=>x.id===chId)||VCHARS[0];
    if(c.voice)c={...c,...c.voice()};
    if(c.id==='robot'){const r=VOICES.find(v=>/zarvox|trinoids|robot/i.test(v.name));if(r&&!prefs().vname)return {v:r,pitch:1,rate:c.rate};}
    return {v:bestVoice(c.g,c.novelty),pitch:c.pitch,rate:c.rate};
  }
  let lastSpoken='',chain=0;
  function speakWith(t,chId){
    try{speechSynthesis.cancel();}catch(e){return;}
    const vc=voiceFor(chId),my=++chain;
    // Speak one sentence at a time: sounds more natural and avoids long-utterance cutoffs in Chrome.
    const parts=t.replace(/\u2019/g,"'").match(/[^.!?\u2026]+[.!?\u2026]*/g)||[t];
    parts.forEach(s=>{s=s.trim();if(!s)return;const u=new SpeechSynthesisUtterance(s);
      if(vc.v){u.voice=vc.v;u.lang=vc.v.lang;}u.pitch=vc.pitch;u.rate=Math.min(2,vc.rate*(prefs().vrate||1));
      u.onstart=()=>{if(my!==chain)try{speechSynthesis.cancel();}catch(e){}};
      try{speechSynthesis.speak(u);}catch(e){}});
  }
  function speak(t){lastSpoken=t;if(!prefs().voice)return;speakWith(t,prefs().vchar||'story');}

  /* Reads one short piece and says how it is going: start() when the voice begins, word(n) with the letter it has reached
     (many voices never say), and done(true), or done(false) if it could not be read. Stopping it calls none of them.
     Gives back the talking speed. */
  function read(t,{rate=1,start,word,done}){
    const my=++chain,vc=voiceFor(prefs().vchar||'story'),u=new SpeechSynthesisUtterance(t.replace(/\u2019/g,"'")),on=f=>(...a)=>{if(my===chain)f?.(...a);};
    try{speechSynthesis.cancel();}catch(e){}
    if(vc.v){u.voice=vc.v;u.lang=vc.v.lang;}u.pitch=vc.pitch;u.rate=Math.max(.4,Math.min(2,vc.rate*rate*(prefs().vrate||1)));
    u.onstart=on(start);u.onboundary=on(e=>{if(e.name!=='sentence')word?.(e.charIndex);});u.onend=on(()=>done?.(true));u.onerror=on(()=>done?.(false));
    try{speechSynthesis.speak(u);}catch(e){setTimeout(on(()=>done?.(false)));}
    return u.rate;
  }
  function stop(){chain++;try{speechSynthesis.cancel();}catch(e){}}

  function drawVoicePanel(){
    const cur=prefs().vchar||'story';
    $('vchars').innerHTML=VCHARS.map(c=>`<div class="vc${c.id===cur?' on':''}"><button class="vpick" data-v="${c.id}" aria-pressed="${c.id===cur}"><b>${c.name}</b><span>${c.desc}</span></button><button class="vtry" data-t="${c.id}" aria-label="Try ${c.name}">Try</button></div>`).join('');
    const sel=$('vlist'),best=VOICES[0];
    sel.innerHTML=`<option value="">Automatic${best?' ('+best.name.replace(/^Microsoft |^Google /,'').slice(0,40)+')':''}</option>`+VOICES.map(v=>{const n=v.name.replace(/</g,'&lt;');const tag=score(v)>=40?' \u2605 natural':'';return `<option value="${n.replace(/"/g,'&quot;')}"${prefs().vname===v.name?' selected':''}>${n} (${v.lang})${tag}</option>`;}).join('');
    $('vrate').value=prefs().vrate||1;
    const good=VOICES.some(v=>score(v)>=40);
    $('vtip').innerHTML=!VOICES.length?'This browser has no voices installed yet, so read-aloud can\u2019t play. Try Chrome, Edge or Safari.':good?'Voices marked \u2605 natural sound the most human.':
      'This device only has basic voices, so they may sound robotic. For much better voices: <b>iPhone/iPad</b>: Settings \u203a Accessibility \u203a Spoken Content \u203a Voices \u203a English, then download an <i>Enhanced</i> or <i>Premium</i> voice. <b>Windows</b>: open this page in Microsoft Edge (its \u201cOnline (Natural)\u201d voices are excellent). <b>Android/Chromebook</b>: use Chrome with Google voices.';
  }
  function openVoice(){loadVoices();drawVoicePanel();$('vpanel').classList.remove('hide');$('vpanel').querySelector('.vpc').scrollTop=0;$('vchars').querySelector('.vpick')?.focus({preventScroll:true});}
  $('vchars').addEventListener('click',e=>{const p=e.target.closest('[data-v]'),t=e.target.closest('[data-t]');
    if(p){prefs().vchar=p.dataset.v;save();drawVoicePanel();const c=VCHARS.find(x=>x.id===prefs().vchar);speakWith(c.line,c.id);}
    if(t){const c=VCHARS.find(x=>x.id===t.dataset.t);speakWith(c.line,c.id);}});
  $('vlist').onchange=()=>{prefs().vname=$('vlist').value||null;save();const c=VCHARS.find(x=>x.id===(prefs().vchar||'story'));speakWith(c.line,c.id);};
  $('vrate').oninput=()=>{prefs().vrate=+$('vrate').value;save();};
  $('vrate').onchange=()=>speakWith('This is how fast I will talk.',prefs().vchar||'story');
  $('vdone').onclick=()=>$('vpanel').classList.add('hide');
  $('vpanel').addEventListener('click',e=>{if(e.target.id==='vpanel')$('vpanel').classList.add('hide');});
  return {speak,read,stop,open:openVoice,isOpen,last:()=>lastSpoken};
}
