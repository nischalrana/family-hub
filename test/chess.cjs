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
// The stronger Grumble plays on his own, faster board. It must know exactly the same moves, and find a win or a save.
if(think(startPos(),{count:3})!==8902)bad.push('tower move count');
const busy=fromPlace('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R','w');busy.cast={wK:true,wQ:true,bK:true,bQ:true};if(think(busy,{count:3})!==97862)bad.push('tower castling and en passant count');
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
for(let g=0;g<12;g++){let s=startPos();for(let i=0;i<80&&status(s)==='play';i++){const l=legal(s);if(i%8===0&&perft(s,2)!==think(s,{count:2}))bad.push('tower moves differ in game '+g);s=make(s,l[Math.floor(rnd()*l.length)])}}
for(const [p,t] of [['7k/8/8/8/8/8/1R6/R5K1','w'],['r1k5/1r6/8/8/8/8/8/7K','b'],['2r3k1/5ppp/8/8/8/8/3R4/3R3K','w']])for(const lv in TOWER){const s=fromPlace(p,t);think(s,{...TOWER[lv],ms:9000});if(think.last.score<99900)bad.push(lv+' misses a checkmate: '+p)}
{const s=fromPlace('6k1/5ppp/8/8/8/7r/5PPP/3q2K1','w');if(status(s)!=='mate'&&!think(s,TOWER.expert))bad.push('tower has no answer in check')}
{const s=fromPlace('k7/8/8/8/8/8/6q1/7K','b'),m=think(s,TOWER.master),t=think(s,{...TOWER.master,seen:[make(s,m).b.join()]});if(m.from===t.from&&m.to===t.to)bad.push('tower repeats itself')}
// The tower stays closed until a win, not a tie, in the hard game.
{const t=LEVELS.filter(l=>l.w===5);if(t.length!==2||t.some(l=>isOpen(l,{})||isOpen(l,{'4-5':1})||!isOpen(l,{'4-5':2}))||LEVELS.some(l=>l.w<5&&!isOpen(l,{})))bad.push('tower lock')}
console.log(LEVELS.length+' levels checked,',bad.length?'problems: '+bad.join(', '):'all fine');this.fail=bad.length`,c);
if(c.fail)process.exitCode=1;
