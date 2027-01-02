import {SKILLS,STARTS,START_NAMES,makeQuestion,nextRating,cap,openRatings,pickSkill,finished,listed,standing,sameAnswer,spoken} from '../math/skills.js';
import {UPPER,NEEDS} from '../math/upper.js';
let bad=0,n=0;
const ev=t=>{const m=t.replace(/−/g,'-').match(/^[\d+\- ]+$/);return m?eval(m[0]):null};
for(const s in SKILLS)if(!UPPER[s])for(let l=1;l<=SKILLS[s].max;l++)for(let i=0;i<1500;i++){const q=makeQuestion(s,l+Math.random()*.99);n++;
 const e=[];if(!q.choices.includes(q.answer))e.push('answer missing');if(new Set(q.choices).size!==q.choices.length)e.push('duplicate choice');
 if(q.choices.length<2||(s!=='compare'&&s!=='shapes'&&q.choices.length!==4))e.push('choice count');if(q.choices.some(c=>/^-|NaN|undefined/.test(c)))e.push('bad choice');
 if(/NaN|undefined/.test(JSON.stringify(q)))e.push('undefined text');const v=ev(q.text);if(v!==null&&['add','sub','place'].includes(s)&&q.text.length>3&&String(v)!==q.answer)e.push('wrong answer');
 const mm=q.text.match(/^(\d+) \+ __ = (\d+)$/);if(mm&&+mm[1]+ +q.answer!==+mm[2])e.push('wrong missing');
 const tm=(q.tell||'').replace(/−/g,'-').match(/^([\d+\- ]+) = (\d+)$/);if(tm&&eval(tm[1])!=tm[2])e.push('tell wrong');
 if(q.story&&s==='story'&&!(q.tell.endsWith('= '+q.answer)))e.push('story tell');
 if(e.length&&bad++<12)console.log(s,l,e.join(),q.text,q.choices,q.answer)}

/* 3rd to 5th grade. Every sum in a question or an explanation is worked out again here, apart from the code that wrote it. */
const fail=(...x)=>{if(bad++<20)console.log(...x)};
const calc=t=>{const x=t.replace(/,(?=\d{3})/g,'').replace(/(\d+) (\d+)\/(\d+)/g,'($1+$2/$3)').replace(/(\d+)\/(\d+)/g,'($1/$2)').replace(/\$/g,'').replace(/(\d+) tenths/g,'($1/10)').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');return /^[\d+\-*/(). ]+$/.test(x)?Function('return '+x)():null};
const near=(a,b)=>Math.abs(a-b)<1e-9;
for(const s in UPPER){if(UPPER[s].levels.length!==UPPER[s].max)fail(s,'level names');for(let l=1;l<=UPPER[s].max;l++){let types=new Set();for(let i=0;i<3000;i++){const q=makeQuestion(s,l+Math.random()*.99),e=[];n++;types.add(q.type);
 if(q.choices.filter(c=>c===q.answer).length!==1)e.push('answer missing or twice');if(q.type==='pick'&&q.choices.filter(c=>sameAnswer(c,q.answer)).length!==1)e.push('two right choices');if(q.choices.length<2||(q.choices.length<4&&!/ {2}or {2}/.test(q.text)&&!/acute/.test(q.choices)))e.push('choice count');
 if(q.choices.some(c=>/^-|NaN|undefined|Infinity|\.\d{4}/.test(c))||/NaN|undefined|Infinity|\/0\b/.test(JSON.stringify(q)))e.push('bad text');if(!q.hintSay||!q.tell)e.push('no help');if(q.answer.length>9)e.push('too long to type');
 // the question itself
 let v=null;const t=q.text,gap=t.match(/^(.*)__(.*?) = (.*)$/),gap2=t.match(/^(.*) = (.*)__(.*)$/);if(gap)v=near(calc(gap[1]+q.answer+gap[2]),calc(gap[3]))?'ok':'no';else if(gap2)v=near(calc(gap2[1]),calc(gap2[2]+q.answer+gap2[3]))?'ok':'no';
 else if(q.slots==='rem'){const [a,b]=t.split(' ÷ ').map(Number),[x,y]=q.answer.split(' R ').map(Number);v=b*x+y===a&&y<b?'ok':'no'}
 else if(/ {2}or {2}/.test(t)){const [a,b]=t.split('  or  ').map(calc);v=near(calc(q.answer),/greater/.test(q.ask)?Math.max(a,b):Math.min(a,b))?'ok':'no'}
 else{const c=calc(t);if(c!==null&&!/worth/.test(q.ask||''))v=near(c,calc(q.answer))?'ok':'no'}
 if(v==='no')e.push('wrong answer');if(v===null&&['mul','div','frac','dec'].includes(s)&&!/groups|Share|fraction/.test(t))e.push('not checked');
 const rd=t.match(/^Round ([\d,]+)/);if(rd){const u={'ten':10,'hundred':100,'thousand':1e3,'ten thousand':1e4}[q.ask.replace('To the nearest ','')],x=+rd[1].replace(/,/g,'');if(Math.floor(x/u+.5)*u!==calc(q.answer))e.push('wrong rounding')}
 if(/worth/.test(q.ask||'')){const d=q.ask.match(/the (\d) worth/)[1],x=t.replace(/,/g,'');if(+d*10**(x.length-1-x.indexOf(d))!==calc(q.answer))e.push('wrong place')}
 // every "this = that" in the explanation, and that it ends at the answer
 const work=q.tell.replace(/\$/g,'').split(/, and |, so |, or | and (?=[\d.,]+ [×÷+−])|\. |\.$/).filter(x=>/ = /.test(x)&&!/ R /.test(x));for(const w of work){const [a,b]=w.replace(/^So /,'').replace(/ (square|cubic)? ?(feet|inches|meters|units).*$/,'').split(' = ').map(calc);if(a===null||b===null||!near(a,b))e.push('explanation: '+w)}
 if(!/closer|halfway|One more|van/.test(q.tell)&&s!=='big'&&l&&!q.tell.replace(/\$/g,'').includes(q.answer)&&!/__/.test(t))e.push('explanation never says the answer');
 // the same amount written another way counts
 const f=q.answer.match(/^(\d+)\/(\d+)$/);if(f&&!sameAnswer(`${f[1]*2}/${f[2]*2}`,q.answer))e.push('equal fraction refused');if(/\d\/\d|[×÷]|__/.test(spoken(q.say||q.text).replace(/\d+\/(\d+)/g,(m,d)=>d>12&&d<100?'':m)))e.push('not read aloud well: '+spoken(q.say||q.text));
 if(e.length)fail(s,l,e.join(),'|',q.text,'|',q.choices,q.answer,'|',q.tell)}
 if(!types.has('pick')||(!types.has('pad')&&!['frac4','frac5','dec3','area6'].includes(s+l)))fail(s,l,'question types',...types)}}
const ok=(m,v,...x)=>{if(!v)fail('FAIL',m,...x)};
ok('answers',sameAnswer('2/4','1/2')&&sameAnswer('0.50','.5')&&sameAnswer('1250','1,250')&&sameAnswer('1 1/2','3/2')&&sameAnswer('7 R 2','7 R 02')&&!sameAnswer('7 R 2','72')&&!sameAnswer('1/0','1/2')&&!sameAnswer('','0')&&sameAnswer('rectangle','rectangle')&&!sameAnswer('1/2','12'));
// Children already playing: nothing they have moves, and nothing new opens until the early skills are solid.
for(const start of ['early','first','second']){const r=openRatings({},start);ok(start+' starts with early skills only',!Object.keys(r).some(k=>UPPER[k])&&listed(r).length===9)}
{const mid={count:5.2,compare:4.4,add:7.8,sub:6.3,place:4.1,story:3.7,shapes:3.2,time:2.6,money:2.2},r=openRatings(mid,'first');ok('a saved level is kept as it is',JSON.stringify(r)===JSON.stringify(mid),r);ok('no early skill is put away yet',!Object.keys(r).some(k=>finished(k,r)));}
ok('a right answer never lowers a level',nextRating(7.4,{right:true,ms:4000,max:5.99})===7.4);
{const top={count:5.99,compare:5.99,add:8.4,sub:8.99,place:5.99,story:5.99,shapes:4.99,time:4.99,money:4.99};ok('multiplying waits for adding',!openRatings(top,'first').mul);const r=openRatings({...top,add:9.4},'first');ok('then multiplying opens first',r.mul===1&&!r.div&&!r.frac&&!r.dec&&!r.word,r)}
// Starting points
ok('every start has a name',Object.keys(STARTS).join()===Object.keys(START_NAMES).join());
for(const k in STARTS){const r=openRatings({},k);for(const x in r)ok(`${k} ${x} starts where it may`,r[x]<=cap(x,r)&&r[x]<=SKILLS[x].max+.99,r[x],cap(x,r))}
for(const x in NEEDS)for(const [l,other,least] of NEEDS[x])ok(`${x} ${l} can be reached`,l<=SKILLS[x].max&&SKILLS[other].max+.99>=least);
// A whole childhood: someone who always answers right reaches the top of everything, and a 3rd grader is not sent back to counting.
{const saved={},at={};let n=0;for(;n<6000;n++){const r=openRatings(saved,'early');if(Object.keys(SKILLS).every(k=>r[k]>=SKILLS[k].max+.9))break;const s=pickSkill('mix',r,at);at[s]=n;saved[s]=nextRating(r[s],{right:true,ms:4000,seen:99,max:cap(s,r)})}ok('every level can be reached',n<6000,n,saved)}
for(const start of ['third','fourth','fifth']){const r=openRatings({},start),at={};let easy=0;for(let i=0;i<2000;i++){const s=pickSkill('mix',r,at);at[s]=i;easy+=finished(s,r)}ok(start+' reviews early skills only now and then',easy>60&&easy<450,easy)}
{const r=openRatings({},'first');for(const s in r)for(let i=0;i<20;i++)ok('a path opens with its own kind of question: '+s,pickSkill(s,r,{},true)===s);let n=0;for(let i=0;i<4000;i++)n+=pickSkill('add',r,{})==='add';ok('about 7 in 10 are from the path',n>2600&&n<3000,n);ok('a mix has no first kind',new Set(Array.from({length:200},()=>pickSkill('mix',r,{},true))).size>1)}
{const r=openRatings({},'fourth');for(const k of listed(r)){const s=standing(k,r,0);ok('fourth '+k+' is not called finished before it is tried',s.is!=='done'&&!s.boxes.includes('on'))}ok('a tried skill can be finished',standing('count',r,3).is==='done'&&standing('count',r,3).boxes.every(b=>b==='on'));ok('a tried skill shows its level',standing('mul',r,3).is==='now'&&standing('mul',r,3).boxes.includes('now'))}
{const r=openRatings({count:5.5},'fourth');ok('a missed review brings a skill back',!finished('count',r)&&finished('compare',r))}
console.log(n,'questions,',bad,'bad');
if(bad)process.exitCode=1;
// simulated children: chance right falls as level passes true ability
for(const ab of [2,4.5,7])for(const start of [1,4]){let r=start,ok=0,c=0;for(let i=0;i<600;i++){const p=1/(1+Math.exp(-(1.39+2*(ab-r))));const right=Math.random()<p;if(i>150){c++;ok+=right}r=nextRating(r,{right,ms:4000,seen:i,max:9.99})}console.log('ability',ab,'start',start,'→ level',r.toFixed(1),'success',(100*ok/c).toFixed(0)+'%')}
