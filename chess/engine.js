// ===== Chess engine (shared by game + tests) =====
const VAL={P:100,N:320,B:330,R:500,Q:900,K:0};
const sq=(s)=>(8-parseInt(s[1]))*8+(s.charCodeAt(0)-97);
const nm=(i)=>String.fromCharCode(97+(i&7))+(8-(i>>3));
const isDark=(i)=>(((i&7)+(7-(i>>3)))%2)===0;
const KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
const KG=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const DIAG=[[-1,-1],[-1,1],[1,-1],[1,1]], ORTH=[[-1,0],[1,0],[0,-1],[0,1]];

function fromPlace(place, turn){
  // place: FEN placement, e.g. "8/8/8/8/8/8/8/R7"
  const b=new Array(64).fill(null);let i=0;
  for(const ch of place){
    if(ch==='/')continue;
    if(/\d/.test(ch)){i+=+ch;continue;}
    if(ch==='*'){b[i++]='xX';continue;}
    b[i++]=(ch===ch.toUpperCase()?'w':'b')+ch.toUpperCase();
  }
  return {b,turn:turn||'w',cast:{wK:false,wQ:false,bK:false,bQ:false},ep:-1,half:0};
}
function startPos(){
  const s=fromPlace('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR','w');
  s.cast={wK:true,wQ:true,bK:true,bQ:true};return s;
}
function clone(s){return {b:s.b.slice(),turn:s.turn,cast:{...s.cast},ep:s.ep,half:s.half};}

function attacked(b,i,by){ // is square i attacked by color `by`
  const r=i>>3,c=i&7;
  // pawns
  const pr= by==='w'? r+1 : r-1;
  for(const dc of[-1,1]){const cc=c+dc;if(pr>=0&&pr<8&&cc>=0&&cc<8&&b[pr*8+cc]===by+'P')return true;}
  for(const[dr,dc]of KN){const rr=r+dr,cc=c+dc;if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===by+'N')return true;}
  for(const[dr,dc]of KG){const rr=r+dr,cc=c+dc;if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===by+'K')return true;}
  for(const[dr,dc]of DIAG){let rr=r+dr,cc=c+dc;while(rr>=0&&rr<8&&cc>=0&&cc<8){const p=b[rr*8+cc];if(p){if(p===by+'B'||p===by+'Q')return true;break;}rr+=dr;cc+=dc;}}
  for(const[dr,dc]of ORTH){let rr=r+dr,cc=c+dc;while(rr>=0&&rr<8&&cc>=0&&cc<8){const p=b[rr*8+cc];if(p){if(p===by+'R'||p===by+'Q')return true;break;}rr+=dr;cc+=dc;}}
  return false;
}
const kingSq=(b,col)=>b.indexOf(col+'K');
function inCheck(s,col){const k=kingSq(s.b,col);return k>=0&&attacked(s.b,k,col==='w'?'b':'w');}

function pseudo(s){
  const b=s.b,me=s.turn,op=me==='w'?'b':'w',out=[];
  for(let i=0;i<64;i++){
    const p=b[i];if(!p||p[0]!==me)continue;const t=p[1],r=i>>3,c=i&7;
    const add=(to,extra)=>out.push(Object.assign({from:i,to,piece:p,cap:b[to]},extra||{}));
    if(t==='P'){
      const d=me==='w'?-1:1,start=me==='w'?6:1,last=me==='w'?0:7;
      const f=(r+d)*8+c;
      if(r+d>=0&&r+d<8&&!b[f]){add(f,r+d===last?{promo:'Q'}:null);
        if(r===start&&!b[(r+2*d)*8+c])add((r+2*d)*8+c,{dbl:true});}
      for(const dc of[-1,1]){const cc=c+dc,rr=r+d;if(cc<0||cc>7||rr<0||rr>7)continue;const to=rr*8+cc;
        if(b[to]&&b[to][0]===op)add(to,rr===last?{promo:'Q'}:null);
        else if(to===s.ep)add(to,{epc:r*8+cc,cap:op+'P'});}
    }else if(t==='N'||t==='K'){
      for(const[dr,dc]of(t==='N'?KN:KG)){const rr=r+dr,cc=c+dc;if(rr<0||rr>7||cc<0||cc>7)continue;const to=rr*8+cc;if(!b[to]||b[to][0]===op)add(to);}
      if(t==='K'){
        const home=me==='w'?60:4;
        if(i===home&&!inCheck(s,me)){
          if(s.cast[me+'K']&&b[home+3]===me+'R'&&!b[home+1]&&!b[home+2]&&!attacked(b,home+1,op)&&!attacked(b,home+2,op))add(home+2,{castle:'K'});
          if(s.cast[me+'Q']&&b[home-4]===me+'R'&&!b[home-1]&&!b[home-2]&&!b[home-3]&&!attacked(b,home-1,op)&&!attacked(b,home-2,op))add(home-2,{castle:'Q'});
        }
      }
    }else{
      const dirs=t==='B'?DIAG:t==='R'?ORTH:DIAG.concat(ORTH);
      for(const[dr,dc]of dirs){let rr=r+dr,cc=c+dc;while(rr>=0&&rr<8&&cc>=0&&cc<8){const to=rr*8+cc;if(!b[to])add(to);else{if(b[to][0]===op)add(to);break;}rr+=dr;cc+=dc;}}
    }
  }
  return out;
}
function make(s,m){
  const n=clone(s),b=n.b,me=s.turn;
  b[m.to]=m.promo?me+m.promo:m.piece;b[m.from]=null;
  if(m.epc!==undefined)b[m.epc]=null;
  if(m.castle){const home=me==='w'?60:4;if(m.castle==='K'){b[home+1]=b[home+3];b[home+3]=null;}else{b[home-1]=b[home-4];b[home-4]=null;}}
  if(m.piece[1]==='K'){n.cast[me+'K']=false;n.cast[me+'Q']=false;}
  for(const[q,k]of[[63,'wK'],[56,'wQ'],[7,'bK'],[0,'bQ']])if(m.from===q||m.to===q)n.cast[k]=false;
  n.ep=m.dbl?(m.from+m.to)/2:-1;
  n.half=(m.piece[1]==='P'||m.cap)?0:s.half+1;
  n.turn=me==='w'?'b':'w';
  return n;
}
function legal(s){return pseudo(s).filter(m=>!inCheck(make(s,m),s.turn));}
function status(s){ // 'play' | 'mate' | 'stale' | 'draw'
  const ms=legal(s);
  if(!ms.length)return inCheck(s,s.turn)?'mate':'stale';
  const rest=s.b.filter(p=>p&&p[1]!=='K');
  if(s.b.includes('wK')&&s.b.includes('bK')&&(rest.length===0||(rest.length===1&&/[NB]/.test(rest[0][1]))))return 'draw';
  if(s.half>=100)return 'draw';
  return 'play';
}

// ---- evaluation & search ----
const PST_N=[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,5,5,0,-20,-40,-30,5,10,15,15,10,5,-30,-30,0,15,20,20,15,0,-30,-30,5,15,20,20,15,5,-30,-30,0,10,15,15,10,0,-30,-40,-20,0,0,0,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50];
const PST_P=[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0];
const CENTER=[0,1,2,3,3,2,1,0];
function evaluate(s){ // from white's view
  let v=0;
  for(let i=0;i<64;i++){const p=b_(s,i);if(!p)continue;const w=p[0]==='w',t=p[1],ii=w?i:(7-(i>>3))*8+(i&7);
    let x=VAL[t];
    if(t==='N')x+=PST_N[ii];else if(t==='P')x+=PST_P[ii];else if(t==='B'||t==='Q')x+=(CENTER[i&7]+CENTER[i>>3])*3;
    v+=w?x:-x;}
  return v;
}
function b_(s,i){return s.b[i];}
function order(ms){return ms.sort((a,b)=>((b.cap?VAL[b.cap[1]]*10-VAL[b.piece[1]]:0)+(b.promo?800:0))-((a.cap?VAL[a.cap[1]]*10-VAL[a.piece[1]]:0)+(a.promo?800:0)));}
let NODES=0;
function quiesce(s,a,bt,d){
  NODES++;const sign=s.turn==='w'?1:-1;const stand=sign*evaluate(s);
  if(stand>=bt)return stand;if(a<stand)a=stand;if(d<=0)return a;
  for(const m of order(legal(s).filter(m=>m.cap||m.promo))){const sc=-quiesce(make(s,m),-bt,-a,d-1);if(sc>=bt)return sc;if(sc>a)a=sc;}
  return a;
}
function negamax(s,depth,a,bt,ply){
  NODES++;const ms=legal(s);
  if(!ms.length)return inCheck(s,s.turn)?-100000+ply:0;
  if(depth<=0)return quiesce(s,a,bt,4);
  let best=-Infinity;
  for(const m of order(ms)){const sc=-negamax(make(s,m),depth-1,-bt,-a,ply+1);if(sc>best)best=sc;if(sc>a)a=sc;if(a>=bt)break;}
  return best;
}
function bestMove(s,depth,noise){
  const ms=order(legal(s));if(!ms.length)return null;
  let best=null,bs=-Infinity;
  for(const m of ms){let sc=-negamax(make(s,m),depth-1,-Infinity,Infinity,1);if(noise)sc+=(Math.random()-0.5)*noise;if(sc>bs){bs=sc;best=m;}}
  return best;
}
function easyMove(s){ // a gentle beginner opponent
  const ms=legal(s);if(!ms.length)return null;
  const mate=ms.find(m=>status(make(s,m))==='mate');if(mate&&Math.random()<0.5)return mate;
  const caps=ms.filter(m=>m.cap);
  if(caps.length&&Math.random()<0.5){caps.sort((a,b)=>VAL[b.cap[1]]-VAL[a.cap[1]]);return caps[0];}
  return ms[Math.floor(Math.random()*ms.length)];
}
// forced mate search: can side-to-move mate within n of its own moves?
function mateIn(s,n){
  for(const m of legal(s)){const t=make(s,m);const st=status(t);
    if(st==='mate')return m;
    if(n>1&&st==='play'){let ok=true;for(const r of legal(t)){if(!mateIn(make(t,r),n-1)){ok=false;break;}}if(ok)return m;}}
  return null;
}

// ---- pawn battle (no kings): win by reaching the last rank ----
function pawnWinner(s){
  for(let c=0;c<8;c++){if(s.b[c]==='wP'||s.b[c]==='wQ')return 'w';if(s.b[56+c]==='bP'||s.b[56+c]==='bQ')return 'b';}
  if(!s.b.some(p=>p&&p[0]==='b'))return 'w';if(!s.b.some(p=>p&&p[0]==='w'))return 'b';
  if(!legal(s).length)return s.turn==='w'?'b':'w';
  return null;
}
function pawnEval(s){let v=0;for(let i=0;i<64;i++){const p=s.b[i];if(!p)continue;const r=i>>3;if(p[0]==='w')v+=100+(6-r)*(6-r)*4;else v-=100+(r-1)*(r-1)*4;}return v;}
function pawnSearch(s,d,a,bt){
  const w=pawnWinner(s);if(w)return (w===s.turn?1:-1)*(10000+d);
  if(d===0)return (s.turn==='w'?1:-1)*pawnEval(s);
  let best=-Infinity;for(const m of order(legal(s))){const sc=-pawnSearch(make(s,m),d-1,-bt,-a);if(sc>best)best=sc;if(sc>a)a=sc;if(a>=bt)break;}return best;
}
function pawnMove(s,depth,noise){const ms=legal(s);let best=null,bs=-Infinity;for(const m of ms){let sc=-pawnSearch(make(s,m),depth-1,-Infinity,Infinity);sc+=(Math.random()-0.5)*(noise||0);if(sc>bs){bs=sc;best=m;}}return best;}

// ---- puzzle solver: shortest path for white-only goals (stars / capture all) ----
function solveSolo(s,stars,maxDepth){
  // stars: array of square indexes to land on; also every black piece must be captured
  const key=(st,mask)=>st.b.map(p=>p||'.').join('')+'|'+mask;
  const full=(1<<stars.length)-1;
  const done=(st,mask)=>mask===full&&!st.b.some(p=>p&&p[0]==='b');
  const start={st:{...clone(s),turn:'w'},mask:0,path:[]};
  if(done(start.st,0))return [];
  let frontier=[start];const seen=new Set([key(start.st,0)]);
  for(let d=0;d<(maxDepth||12);d++){
    const next=[];
    for(const node of frontier){
      for(const m of legal(node.st)){
        let t=make(node.st,m);t.turn='w';t.ep=-1;
        let mask=node.mask;const k=stars.indexOf(m.to);if(k>=0)mask|=1<<k;
        const kk=key(t,mask);if(seen.has(kk))continue;seen.add(kk);
        const path=node.path.concat([m]);
        if(done(t,mask))return path;
        next.push({st:t,mask,path});
      }
    }
    frontier=next;if(!frontier.length)break;
  }
  return null;
}
if(typeof module!=='undefined')module.exports={sq,nm,isDark,fromPlace,startPos,legal,make,status,inCheck,attacked,mateIn,solveSolo,bestMove,easyMove,pawnWinner,pawnMove,evaluate,get NODES(){return NODES;}};
