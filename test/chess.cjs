// Checks the chess rules (known move counts) and that every level can be finished.
const fs=require('fs'),vm=require('vm'),p=__dirname+'/../chess/';
const c={module:undefined,Math,console};vm.createContext(c);
vm.runInContext(fs.readFileSync(p+'engine.js','utf8')+fs.readFileSync(p+'levels.js','utf8')+`
const bad=[];const perft=(s,d)=>d?legal(s).reduce((n,m)=>n+perft(make(s,m),d-1),0):1;
[[1,20],[2,400],[3,8902]].forEach(([d,n])=>{if(perft(startPos(),d)!==n)bad.push('move count at depth '+d)});
for(const L of LEVELS){const s=L.type==='game'?startPos():fromPlace(L.place,'w');let ok=true;
 if(L.type==='stars'||L.type==='capture')ok=!!solveSolo(s,(L.stars||[]).map(sq),12);
 if(L.type==='safe')ok=legal(s).some(x=>x.cap&&!attacked(make(s,x).b,x.to,'b'));
 if(L.type==='escape')ok=inCheck(s,'w')&&legal(s).length>0;
 if(L.type==='mate')ok=!!mateIn(s,L.n)&&(L.n===1||!mateIn(s,1));
 if(!ok)bad.push('level '+L.id)}
console.log(LEVELS.length+' levels checked,',bad.length?'problems: '+bad.join(', '):'all fine');this.fail=bad.length`,c);
if(c.fail)process.exitCode=1;
