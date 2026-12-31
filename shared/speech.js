/* Reading aloud, and the panel to choose who reads. Every game that speaks uses it, apart from Key Steps.
   speech({who, prefs, save, lines, extra}): who() is the child playing, prefs() says if reading is on (voice), lines has a
   sample sentence for each character, and extra adds characters that only one game has. Those are kept in prefs().vchar with
   save(). Everything else a child picks is kept by voice.js and used in every game.
   tapes is for Story Trail's recorded voices: {list, now(), pick(id or null), sample(id, line), stop(), note()}. They come first in the panel.
   A Voice button is TALK, or anything with data-voice. */
import * as V from './voice.js';
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('speech.css',import.meta.url);document.head.append(css);
const $=id=>document.getElementById(id);
// Character voices. pitch 0..2, rate multiplier. The pitch counts in full only when the device is short of voices. Each game writes its own sample line for them.
const CAST=[
  {id:'story',name:'Storyteller',desc:'Automatic. The clearest voice on this device.',g:null,pitch:1,rate:.95},
  {id:'fairy',name:'Sunny the fairy',desc:'Bright, cheerful and a little sparkly.',g:'f',pitch:1.45,rate:1.05},
  {id:'wizard',name:'Old wizard',desc:'Deep, slow and wise.',g:'m',pitch:.65,rate:.82},
  {id:'mouse',name:'Squeaky mouse',desc:'Tiny, fast and very silly.',g:null,pitch:2,rate:1.2},
  {id:'giant',name:'Friendly giant',desc:'Big, booming and gentle.',g:'m',pitch:.3,rate:.78},
  {id:'robot',name:'Robo buddy',desc:'Beep boop. A robot on purpose.',g:null,pitch:.6,rate:1,novelty:true}
];
export const TALK='<button type="button" class="tohub tovoice" data-voice aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg><span>Voice</span></button>';
const PANEL=`<div id="vpanel" role="dialog" aria-modal="true" aria-labelledby="vtitle" hidden><div class="vpc"><h2 id="vtitle">Who should read to you?</h2><section id="vtaped" hidden><h3>Recorded story voices</h3><div class="vgrid" id="vtapes"></div><p class="vtip" id="vtnote" aria-live="polite"></p></section><section id="vreal"><h3>Voices on this device</h3><div class="vgrid" id="vreals"></div><label class="vrow" for="vlist" id="vlrow">All the voices<select id="vlist"></select></label></section><h3>Characters</h3><p id="vone">This device has only one English voice. Every character is that same voice, just higher, lower, faster or slower.</p><div class="vgrid" id="vchars"></div><label class="vrow" for="vrate">Talking speed<input type="range" id="vrate" min="0.7" max="1.3" step="0.05" value="1"></label><p class="vtip" id="vtip"></p><button id="vdone">Done</button></div></div>`;
export function speech({who,prefs=()=>({voice:true}),save=()=>{},lines,extra=[],tapes,onopen}){
  const NEAR=.4; // a character with a voice of its own needs only a little pitch
  const VCHARS=[...CAST.map(c=>({...c,line:lines[c.id]})),...extra.map(c=>({g:null,pitch:1,rate:1,...c}))];
  // The child's choice, or this game's own character if one is picked here.
  const now=()=>{const c=V.choice(who()),own=prefs()?.vchar;return extra.some(x=>x.id===own)?{...c,vchar:own,vname:null}:c;};
  const own=id=>{const p=prefs();if(p&&(id||p.vchar)){p.vchar=id;save();}};
  const mine=id=>{const o=extra.some(x=>x.id===id);own(o?id:undefined);V.choose(who(),{vchar:o?'story':id,vname:null});};
  const voice=name=>{own(undefined);V.choose(who(),{vchar:'story',vname:name||null});};
  document.body.insertAdjacentHTML('beforeend',PANEL);
  const isOpen=()=>!$('vpanel').hidden;
  V.onVoices(()=>{if(isOpen())drawVoicePanel();});
  let CASTING={};const PIECES=extra.flatMap(c=>c.pieces||[]),cast=()=>{CASTING=V.castOf([...VCHARS.filter(c=>c.id!=='robot'||!V.robotic()),...PIECES]);};cast();V.onVoices(cast);
  function voiceFor(chId,name){
    let c=VCHARS.find(x=>x.id===chId)||VCHARS[0];
    if(name)return {v:V.pick(name),pitch:1,rate:.95};
    if(c.voice)c={...c,...c.voice()};
    if(c.id==='robot'){const r=V.robotic();if(r)return {v:r,pitch:1,rate:c.rate};}
    const {v,own}=CASTING[c.id]||{v:V.pick('',c.g)};
    return {v:v&&V.online(v)&&navigator.onLine===false?V.pick('',c.g):v,pitch:own?1+(c.pitch-1)*NEAR:c.pitch,rate:c.rate};
  }
  // One piece of speech in the chosen voice, for a game that runs its own queue.
  function utter(t,rate=1,chId=now().vchar,name){const vc=voiceFor(chId,name===undefined?now().vname:name),u=new SpeechSynthesisUtterance(t.replace(/\u2019/g,"'"));if(vc.v){u.voice=vc.v;u.lang=vc.v.lang;}else u.lang='en-US';u.pitch=vc.pitch;u.rate=Math.max(.4,Math.min(2,vc.rate*rate*now().vrate));return u;}
  let lastSpoken='',chain=0;
  function speakWith(t,chId,name){
    tapes?.stop();
    try{speechSynthesis.cancel();}catch(e){return;}
    const my=++chain;
    // Speak one sentence at a time: sounds more natural and avoids long-utterance cutoffs in Chrome.
    const parts=t.replace(/\u2019/g,"'").match(/[^.!?\u2026]+[.!?\u2026]*/g)||[t];
    parts.forEach(s=>{s=s.trim();if(!s)return;const u=utter(s,1,chId,name);
      u.onstart=()=>{if(my!==chain)try{speechSynthesis.cancel();}catch(e){}};
      try{speechSynthesis.speak(u);}catch(e){}});
  }
  function speak(t){lastSpoken=t;if(!prefs()?.voice)return;speakWith(t,now().vchar);}

  /* Reads one short piece and says how it is going: start() when the voice begins, word(n) with the letter it has reached
     (many voices never say), and done(true), or done(false) if it could not be read. Stopping it calls none of them.
     Gives back the talking speed. */
  function read(t,{rate=1,start,word,done}){
    const my=++chain,u=utter(t,rate),on=f=>(...a)=>{if(my===chain)f?.(...a);};
    try{speechSynthesis.cancel();}catch(e){}
    u.onstart=on(start);u.onboundary=on(e=>{if(e.name!=='sentence')word?.(e.charIndex);});u.onend=on(()=>done?.(true));u.onerror=on(()=>done?.(false));
    try{speechSynthesis.speak(u);}catch(e){setTimeout(on(()=>done?.(false)));}
    return u.rate;
  }
  function stop(){chain++;tapes?.stop();try{speechSynthesis.cancel();}catch(e){}}

  const safe=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  function drawVoicePanel(){
    const tape=tapes?.now(),c=now(),all=V.voices,here=all.filter(v=>!V.online(v)&&!V.silly(v)),far=all.filter(V.online),odd=all.filter(v=>!V.online(v)&&V.silly(v));
    const card=(on,key,val,b,d)=>`<div class="vc${on?' on':''}"><button class="vpick" data-${key}="${safe(val)}" aria-pressed="${on}"><b>${safe(b)}</b>${d?`<span>${d}</span>`:''}</button><button class="vtry" data-try data-${key}="${safe(val)}" aria-label="Try ${safe(b)}">Try</button></div>`;
    // The first few voices are one tap away, with as many accents and kinds as there are. The rest are in the list.
    const first=[...new Set([all.find(v=>v.name===c.vname),...Object.values(V.castOf(['','f','m','f','m',''].map((g,i)=>({id:i,g})),here)).map(x=>x.v),...here])].filter(Boolean).slice(0,6),rest=all.length>first.length;
    const opt=v=>`<option value="${safe(v.name)}"${!tape&&c.vname===v.name?' selected':''}>${safe(V.nameOf(v))}${V.natural(v)?' \u2605 natural':''}</option>`,group=(n,l)=>l.length?`<optgroup label="${n}">${l.map(opt).join('')}</optgroup>`:'';
    $('vtaped').hidden=!tapes;if(tapes){$('vtapes').innerHTML=tapes.list.map(t=>card(t.id===tape,'t',t.id,t.name,t.desc)).join('');tapeNote();}
    $('vreal').hidden=all.length<2;$('vlrow').hidden=!rest; // one voice leaves nothing to choose
    $('vreals').innerHTML=first.map(v=>card(!tape&&c.vname===v.name,'n',v.name,V.nameOf(v),V.online(v)?'Needs internet.':V.natural(v)?'\u2605 Natural':'')).join('');
    $('vlist').innerHTML='<option value="">Choose from the whole list</option>'+group('Work without internet',here)+group('Need internet',far)+group('Silly voices',odd);
    $('vchars').innerHTML=VCHARS.map(x=>card(!tape&&!c.vname&&x.id===c.vchar,'v',x.id,x.name,x.desc)).join('');
    $('vone').hidden=all.length!==1;$('vrate').value=c.vrate;
    $('vtip').innerHTML=(!all.length?'This browser has no English voices, so read-aloud can\u2019t play. Try Chrome, Edge or Safari.':'Your choice is used in the other games too, on this device.')+
      (all.length>1&&here.some(V.natural)?'':' To add voices that work without internet: <b>iPhone/iPad</b>: Settings \u203a Accessibility \u203a Spoken Content \u203a Voices \u203a English, then download an <i>Enhanced</i> or <i>Premium</i> voice. <b>Android</b>: search Settings for \u201ctext-to-speech\u201d and install voices there.');
  }
  function tapeNote(){if(tapes&&$('vtnote').textContent!==tapes.note())$('vtnote').textContent=tapes.note();}
  let from=null;
  function openVoice(){onopen?.();stop();from=document.activeElement;V.load();$('vpanel').hidden=false;drawVoicePanel();$('vpanel').querySelector('.vpc').scrollTop=0;$('vpanel').querySelector('.on .vpick')?.focus({preventScroll:true});}
  function shut(){stop();$('vpanel').hidden=true;(from?.isConnected?from:document.querySelector('[data-voice]'))?.focus({preventScroll:true});}
  const lineOf=id=>VCHARS.find(x=>x.id===id)||VCHARS[0],sample=(id=now().vchar,name)=>speakWith(lineOf(id).line,id,name);
  $('vpanel').addEventListener('click',e=>{const b=e.target.closest('[data-v],[data-n],[data-t]');if(!b)return;const {v,n,t}=b.dataset;stop();
    if(t){if(!('try' in b.dataset)){tapes.pick(t);drawVoicePanel();$('vpanel').querySelector('.on .vpick')?.focus({preventScroll:true});}return tapes.sample(t);}
    if('try' in b.dataset)return n?sample('story',n):sample(v,null);
    tapes?.pick(null);n?voice(n):mine(v);drawVoicePanel();$('vpanel').querySelector('.on .vpick')?.focus({preventScroll:true});sample();});
  $('vlist').onchange=()=>{if(!$('vlist').value)return;tapes?.pick(null);voice($('vlist').value);drawVoicePanel();sample();};
  $('vrate').oninput=()=>V.choose(who(),{vrate:+$('vrate').value});
  $('vrate').onchange=()=>tapes?.now()?tapes.sample(tapes.now(),'rate'):speakWith('This is how fast I will talk.',now().vchar);
  $('vdone').onclick=shut;
  // The panel keeps its taps and keys to itself, so the game underneath does not act on them.
  $('vpanel').addEventListener('click',e=>{e.stopPropagation();if(e.target.id==='vpanel')shut();});
  $('vpanel').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')shut();
    if(e.key==='Tab'){const l=[...$('vpanel').querySelectorAll('button,select,input')].filter(x=>x.offsetParent),a=l[0],z=l.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}});
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-voice]'))openVoice();});
  return {speak,read,stop,utter,tapeNote,open:openVoice,isOpen,last:()=>lastSpoken};
}
