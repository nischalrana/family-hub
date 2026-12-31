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

// ---- a stronger Grumble, for the two games in his tower ----
// The same rules on a faster board: 16 squares to a row, so stepping off an edge is one test. It looks one move further each time
// until it reaches `depth` or runs out of `ms`, then plays the best move found. Returns one of legal(s), or null.
const T_VAL=[0,100,320,330,500,900,20000],T_N=[-33,-31,-18,-14,14,18,31,33],T_B=[-17,-15,15,17],T_R=[-16,-1,1,16],T_K=[...T_B,...T_R];
const T_ID={P:1,N:2,B:3,R:4,Q:5,K:6},T_STEPS=[[],[],T_N,T_B,T_R,T_K,T_K];
// Square values from White's side, row 8 first. Kings hide in the corner while there are queens about, and come out at the end.
const T_ROOK=[0,0,0,0,0,0,0,0,10,15,15,15,15,15,15,10,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,4,8,8,4,0,0];
const T_BISH=[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,8,0,0,0,0,8,-10,-20,-10,-14,-10,-10,-14,-10,-20];
const T_SAFE=[-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-40,-40,-40,-50,-50,-40,-40,-40,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,10,10,-5,-10,-10,-5,10,10,15,28,10,-5,0,-5,30,15];
const T_WALK=[-50,-35,-25,-20,-20,-25,-35,-50,-30,-10,0,5,5,0,-10,-30,-25,0,20,28,28,20,0,-25,-25,0,28,38,38,28,0,-25,-25,0,28,38,38,28,0,-25,-25,0,20,28,28,20,0,-25,-30,-15,0,0,0,0,-15,-30,-50,-35,-25,-20,-20,-25,-35,-50];
const T_QUEEN=[...Array(64).keys()].map(i=>(CENTER[i&7]+CENTER[i>>3])*2-4),T_SQ=[null,PST_P,PST_N,T_BISH,T_ROOK,T_QUEEN,null],T_PASS=[0,120,75,45,25,12,8,0];
function think(s,opt){
  const {depth=4,ms=1500,wild=0,rnd=Math.random}=opt||{},end=Date.now()+ms,b=new Int8Array(128),kings=[0,0];
  for(let i=0;i<64;i++){const p=s.b[i];if(p&&T_ID[p[1]]){const q=i+(i&56);b[q]=p[0]==='w'?T_ID[p[1]]:-T_ID[p[1]];if(p[1]==='K')kings[p[0]==='w'?0:1]=q;}}
  let side=s.turn==='w'?1:-1,ep=s.ep>=0?s.ep+(s.ep&56):-1,rights=(s.cast.wK?1:0)|(s.cast.wQ?2:0)|(s.cast.bK?4:0)|(s.cast.bQ?8:0),nodes=0,out=false;
  const kill=[],hist=new Int32Array(128*128);
  const hit=(q,by)=>{ // is square q attacked by side `by`
    for(const d of by>0?[15,17]:[-15,-17])if(!(q+d&136)&&b[q+d]===by)return true;
    for(const d of T_N)if(!(q+d&136)&&b[q+d]===2*by)return true;
    for(let k=0;k<8;k++){const d=T_K[k],line=k<4?3:4;let t=q+d;if(t&136)continue;if(b[t]===6*by)return true;for(;!(t&136);t+=d){const p=b[t]*by;if(p){if(p===line||p===5)return true;break;}}}
    return false;};
  const checked=x=>hit(kings[x>0?0:1],-x);
  // A move is one number: from, to, and 1 for castling, 2 for en passant, 3 for a pawn's double step, 4 for a new queen.
  const moves=caps=>{const l=[];for(let f=0;f<120;f++){if(f&136){f+=7;continue;}const p=b[f]*side;if(p<=0)continue;
    if(p===1){const d=-16*side,last=side>0?0:7,t=f+d,up=t>>4===last?4:0;if(t&136)continue;
      if(!b[t]&&(!caps||up)){l.push(f|t<<7|up<<14);if(!up&&f>>4===(side>0?6:1)&&!b[t+d])l.push(f|t+d<<7|3<<14);}
      for(const e of[t-1,t+1])if(!(e&136)){if(b[e]*side<0)l.push(f|e<<7|up<<14);else if(e===ep)l.push(f|e<<7|2<<14);}}
    else{for(const d of T_STEPS[p])for(let t=f+d;!(t&136);t+=d){const c=b[t]*side;if(c>0)break;if(c<0||!caps)l.push(f|t<<7);if(c||p===2||p===6)break;}
      if(p===6&&!caps&&f===(side>0?116:4)){const r=side>0?rights:rights>>2;if(r&3&&!hit(f,-side)){if(r&1&&b[f+3]===4*side&&!b[f+1]&&!b[f+2]&&!hit(f+1,-side))l.push(f|f+2<<7|1<<14);if(r&2&&b[f-4]===4*side&&!b[f-1]&&!b[f-2]&&!b[f-3]&&!hit(f-1,-side))l.push(f|f-2<<7|1<<14);}}}}
    return l;};
  const undo=[];
  const go=m=>{const f=m&127,t=m>>7&127,k=m>>14,p=b[f];undo.push(m,b[t],p,ep,rights);b[f]=0;b[t]=k===4?5*side:p;
    if(k===1){const a=t>f?f+3:f-4;b[f+t>>1]=b[a];b[a]=0;}if(k===2)b[t+16*side]=0;ep=k===3?f+t>>1:-1;
    if(p*side===6){kings[side>0?0:1]=t;rights&=side>0?12:3;}if(rights)for(const q of[f,t])rights&=q===119?14:q===112?13:q===7?11:q===0?7:15;
    side=-side;if(checked(-side)){back();return false;}return true;};
  const back=()=>{rights=undo.pop();ep=undo.pop();const p=undo.pop(),c=undo.pop(),m=undo.pop(),f=m&127,t=m>>7&127,k=m>>14;side=-side;b[f]=p;b[t]=c;
    if(k===1){const a=t>f?f+3:f-4;b[a]=b[f+t>>1];b[f+t>>1]=0;}if(k===2)b[t+16*side]=-side;if(p*side===6)kings[side>0?0:1]=f;};
  const worth=()=>{let v=0,big=0,wb=0,bb=0;const wp=[0,0,0,0,0,0,0,0],bp=[0,0,0,0,0,0,0,0];
    for(let q=0;q<120;q++){if(q&136){q+=7;continue;}const p=b[q];if(!p)continue;const a=p<0?-p:p,r=q>>4,c=q&7,i=p>0?r*8+c:(7-r)*8+c;if(a>1&&a<6)big+=T_VAL[a];
      if(a===1)p>0?wp[c]|=1<<r:bp[c]|=1<<r;if(a===3)p>0?wb++:bb++;if(a<6)v+=p>0?T_VAL[a]+T_SQ[a][i]:-T_VAL[a]-T_SQ[a][i];}
    const late=big<=2600,K=late?T_WALK:T_SAFE;v+=K[(kings[0]>>4)*8+(kings[0]&7)]-K[(7-(kings[1]>>4))*8+(kings[1]&7)];if(wb>1)v+=30;if(bb>1)v-=30;
    for(let c=0;c<8;c++){ // passed pawns, and pawns standing behind each other
      if(wp[c]){const r=31-Math.clz32(wp[c]&-wp[c]),ahead=(1<<r)-1;if(!((bp[c]|(bp[c-1]||0)|(bp[c+1]||0))&ahead))v+=T_PASS[r];if(wp[c]&wp[c]-1)v-=14;}
      if(bp[c]){const r=31-Math.clz32(bp[c]),ahead=255&~((2<<r)-1);if(!((wp[c]|(wp[c-1]||0)|(wp[c+1]||0))&ahead))v-=T_PASS[7-r];if(bp[c]&bp[c]-1)v+=14;}}
    if(late&&(v>400||v<-400)){const w=v>0?1:-1,l=kings[w>0?1:0],o=kings[w>0?0:1];v+=w*(8*(6-CENTER[l>>4]-CENTER[l&7])-4*Math.max(Math.abs((l>>4)-(o>>4)),Math.abs((l&7)-(o&7))));} // chase a lone king to the edge
    return v*side;};
  const sort=(l,ply,first)=>{const k=kill[ply]||0;const g=l.map(m=>{const c=Math.abs(b[m>>7&127]);return m===first?1e9:c||m>>14===4||m>>14===2?1e8+(m>>14===4?9000:0)+T_VAL[c]*10-T_VAL[Math.abs(b[m&127])]:m===k?9e7:hist[m&16383];});
    for(let i=1;i<l.length;i++){const m=l[i],x=g[i];let j=i-1;for(;j>=0&&g[j]<x;j--){l[j+1]=l[j];g[j+1]=g[j];}l[j+1]=m;g[j+1]=x;}return l;};
  const late=()=>out||(++nodes&511)===0&&Date.now()>end&&(out=true);
  const calm=(a,z,ply)=>{if(late())return 0;const v=worth();if(v>=z)return v;if(v>a)a=v;if(ply>40)return a;
    for(const m of sort(moves(true),ply,0)){if(v+T_VAL[Math.abs(b[m>>7&127])]+(m>>14===4?800:0)+200<a)continue;if(!go(m))continue;const x=-calm(-z,-a,ply+1);back();if(out)return 0;if(x>=z)return x;if(x>a)a=x;}return a;};
  const look=(d,a,z,ply)=>{if(late())return 0;const chk=checked(side);if(chk&&ply<24)d++;if(d<=0)return calm(a,z,ply);
    let best=-1e6,any=false;for(const m of sort(moves(false),ply,0)){const quiet=!b[m>>7&127]&&!(m>>14);if(!go(m))continue;
      let x;if(!any)x=-look(d-1,-z,-a,ply+1);else{x=-look(d-1,-a-1,-a,ply+1);if(x>a&&x<z)x=-look(d-1,-z,-a,ply+1);}any=true;back();if(out)return 0;
      if(x>best)best=x;if(x>a)a=x;if(a>=z){if(quiet){kill[ply]=m;hist[m&16383]+=d*d;}break;}}
    return any?best:chk?-100000+ply:0;};
  if(opt&&opt.count){const n=d=>{let c=0;for(const m of moves(false))if(go(m)){c+=d>1?n(d-1):1;back();}return c;};return n(opt.count);} // for the test: how many positions this board finds
  // The first moves are close in value, so a little luck (`wild`) keeps every game from starting the same way.
  const root=moves(false).filter(m=>{if(!go(m))return false;back();return true;}).map(m=>({m,luck:Math.round((rnd()-.5)*wild),x:0}));if(!root.length)return null;
  // Going back to a position from earlier in this game counts as a tie, so Grumble does not shuffle back and forth when he is ahead.
  const small=q=>(q>>4)*8+(q&7),mine=legal(s),real=r=>mine.find(m=>m.from===small(r.m&127)&&m.to===small(r.m>>7&127)),been=new Set(opt&&opt.seen);if(been.size)for(const r of root)r.again=been.has(make(s,real(r)).b.join());
  let pickd=root[0],done=0;
  for(let d=1;d<=depth&&!out;d++){let a=-1e6,top=null;for(const r of root){if(r.again){r.x=0;if(!top||a<0){a=0;top=r;}continue;}go(r.m);let x;const lo=a-r.luck;if(!top)x=-look(d-1,-1e6,1e6,1);else{x=-look(d-1,-lo-1,-lo,1);if(x>lo)x=-look(d-1,-1e6,-lo,1);}back();if(out)break;r.x=x+r.luck;if(r.x>a||!top){a=r.x;top=r;}}
    if(top&&(!out||top!==root[0]||d===1))pickd=top;if(!out){done=d;root.sort((p,q)=>(q===top)-(p===top));if(a>90000)break;}}
  think.last={depth:done,nodes,score:pickd.x};
  return real(pickd);
}
// How strong each game in the tower is. The time is a limit for slow phones; most devices finish sooner.
const TOWER={expert:{depth:4,ms:1500,wild:24},master:{depth:8,ms:2000,wild:10}};
// The game asks for a move from a second thread, so the screen stays smooth while Grumble thinks.
if(typeof importScripts==='function')onmessage=e=>postMessage({n:e.data.n,m:think(e.data.s,{...TOWER[e.data.level],seen:e.data.seen})});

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
if(typeof module!=='undefined')module.exports={sq,nm,isDark,fromPlace,startPos,legal,make,status,inCheck,attacked,mateIn,solveSolo,bestMove,easyMove,think,TOWER,pawnWinner,pawnMove,evaluate,get NODES(){return NODES;}};
