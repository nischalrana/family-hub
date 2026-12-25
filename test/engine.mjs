import {SKILLS,makeQuestion,nextRating,cap} from '../math/skills.js';
let bad=0,n=0;
const ev=t=>{const m=t.replace(/−/g,'-').match(/^[\d+\- ]+$/);return m?eval(m[0]):null};
for(const s in SKILLS)for(let l=1;l<=SKILLS[s].max;l++)for(let i=0;i<1500;i++){const q=makeQuestion(s,l+Math.random()*.99);n++;
 const e=[];if(!q.choices.includes(q.answer))e.push('answer missing');if(new Set(q.choices).size!==q.choices.length)e.push('duplicate choice');
 if(q.choices.length<2||(s!=='compare'&&s!=='shapes'&&q.choices.length!==4))e.push('choice count');if(q.choices.some(c=>/^-|NaN|undefined/.test(c)))e.push('bad choice');
 if(/NaN|undefined/.test(JSON.stringify(q)))e.push('undefined text');const v=ev(q.text);if(v!==null&&['add','sub','place'].includes(s)&&q.text.length>3&&String(v)!==q.answer)e.push('wrong answer');
 const mm=q.text.match(/^(\d+) \+ __ = (\d+)$/);if(mm&&+mm[1]+ +q.answer!==+mm[2])e.push('wrong missing');
 const tm=(q.tell||'').replace(/−/g,'-').match(/^([\d+\- ]+) = (\d+)$/);if(tm&&eval(tm[1])!=tm[2])e.push('tell wrong');
 if(q.story&&s==='story'&&!(q.tell.endsWith('= '+q.answer)))e.push('story tell');
 if(e.length&&bad++<12)console.log(s,l,e.join(),q.text,q.choices,q.answer)}
console.log(n,'questions,',bad,'bad');
if(bad)process.exitCode=1;
// simulated children: chance right falls as level passes true ability
for(const ab of [2,4.5,7])for(const start of [1,4]){let r=start,ok=0,c=0;for(let i=0;i<600;i++){const p=1/(1+Math.exp(-(1.39+2*(ab-r))));const right=Math.random()<p;if(i>150){c++;ok+=right}r=nextRating(r,{right,ms:4000,seen:i,max:9.99})}console.log('ability',ab,'start',start,'→ level',r.toFixed(1),'success',(100*ok/c).toFixed(0)+'%')}
