// ===== Characters & levels =====
const CHARS={
  K:{name:'King Kip',say:'King Kip is the most important piece. He walks just one step, in any direction. Keep him safe!'},
  Q:{name:'Queen Zara',say:'Queen Zara is the strongest! She zooms as far as she likes, straight or diagonal.'},
  R:{name:'Rocky the Tower',say:'Rocky the Tower rolls in straight lines. Up, down, left or right, as far as he wants.'},
  B:{name:'Bea the Bishop',say:'Bea the Bishop slides on diagonals, like an X. She always stays on squares of one color.'},
  N:{name:'Hoppy the Horse',say:'Hoppy the Horse hops in an L shape. Two steps one way, then one step to the side. He can jump over things!'},
  P:{name:'Pip the Pawn',say:'Pip the Pawn marches forward one step. On his very first move he can take two steps!'}
};
const WORLDS=[
  {id:1,name:'Meet the pieces',blurb:'Collect the stars with each piece',color:'#ffb703'},
  {id:2,name:'Capture!',blurb:'Take Grumble\u2019s pieces',color:'#fb8500'},
  {id:3,name:'Check & checkmate',blurb:'Protect your king, trap theirs',color:'#e63946'},
  {id:4,name:'Play Grumble',blurb:'Real games against the computer',color:'#2a9d8f'},
  {id:5,name:'Grumble\u2019s Tower',blurb:'Two harder games for a champion',color:'#ffc93c',opens:'4-5'}
];
// types: stars | capture | safe | escape | mate | pawns | game
const LEVELS=[
  {id:'1-1',w:1,ch:'R',type:'stars',place:'8/8/8/8/8/8/8/R7',stars:['a5','e5'],say:'Help Rocky collect the stars. Tap Rocky, then tap where he should go.'},
  {id:'1-2',w:1,ch:'R',type:'stars',place:'8/8/8/*7/8/8/8/R2*4',stars:['a8','h8','h2'],say:'Rocks are in the way! Rocky cannot roll through rocks. Find another path.'},
  {id:'1-3',w:1,ch:'B',type:'stars',place:'8/8/8/8/8/8/8/2B5',stars:['f4','h6','a3'],say:'Bea slides on diagonals. Collect all the stars.'},
  {id:'1-4',w:1,ch:'B',type:'stars',place:'8/8/8/8/8/8/8/5B2',stars:['b5','d7','h3'],say:'Bea lives on light squares. Every star is on a light square too!'},
  {id:'1-5',w:1,ch:'Q',type:'stars',place:'8/8/8/8/8/8/8/3Q4',stars:['d7','a7','h3'],say:'Queen Zara can go straight or diagonal. Grab the stars fast!'},
  {id:'1-6',w:1,ch:'K',type:'stars',place:'8/8/8/8/8/8/8/4K3',stars:['e3','c3','c5'],say:'King Kip takes one step at a time. Walk him to every star.'},
  {id:'1-7',w:1,ch:'N',type:'stars',place:'8/8/8/8/8/8/8/1N6',stars:['c3','e4','f6'],say:'Hoppy hops in an L shape: two steps, then one to the side.'},
  {id:'1-8',w:1,ch:'N',type:'stars',place:'8/8/8/8/8/8/5***/5*N*',stars:['h3','g5'],say:'Hoppy is surrounded by rocks, but he can jump right over them!'},
  {id:'1-9',w:1,ch:'P',type:'stars',place:'8/8/8/8/8/8/4P3/8',stars:['e4','e6'],say:'Pip marches forward. On his first move he can jump two squares!'},
  {id:'1-10',w:1,ch:'P',type:'stars',place:'8/8/P7/8/8/8/8/8',stars:['a8','h1'],say:'When Pip reaches the far side, he turns into a Queen! Then grab the last star.'},

  {id:'2-1',w:2,ch:'R',type:'capture',place:'8/8/p4p2/8/8/8/8/R7',say:'Grumble\u2019s pawns are on the board. Land on them to capture them!'},
  {id:'2-2',w:2,ch:'B',type:'capture',place:'8/8/8/6p1/8/4p3/8/2B5',say:'Bea captures on her diagonals. Take both pawns.'},
  {id:'2-3',w:2,ch:'N',type:'capture',place:'8/8/4p3/2p5/3N4/8/8/8',say:'Hoppy captures where he lands. Take both pawns.'},
  {id:'2-4',w:2,ch:'Q',type:'capture',place:'8/8/8/p2p3p/8/8/8/3Q4',say:'Queen Zara is hungry! Capture all three pawns.'},
  {id:'2-5',w:2,ch:'P',type:'capture',place:'8/8/8/4p3/3p4/2P5/8/8',say:'Pip walks straight, but he captures diagonally, one step forward to the side.'},
  {id:'2-6',w:2,ch:'Q',type:'safe',place:'8/8/4p3/3p4/n7/8/8/3Q4',say:'Careful! One piece is guarded. If you take it, Grumble takes you back. Find the safe capture.'},
  {id:'2-7',w:2,ch:'N',type:'safe',place:'8/8/8/1b3p2/4r3/2N5/8/8',say:'The big rook looks yummy, but is it guarded? Find the safe capture.'},

  {id:'3-1',w:3,ch:'K',type:'escape',place:'4r3/8/8/8/8/8/8/4K3',say:'Check! Grumble\u2019s rook is attacking King Kip. Move the king to a safe square.'},
  {id:'3-2',w:3,ch:'K',type:'escape',place:'8/8/8/8/3R4/2N5/5PPP/1r4K1',say:'Check again! The king cannot run. You can capture the attacker, or block it.'},
  {id:'3-3',w:3,ch:'R',type:'mate',n:1,place:'6k1/5ppp/8/8/8/8/8/R5K1',say:'Checkmate means the king is attacked and cannot escape. Find the checkmate in one move!'},
  {id:'3-4',w:3,ch:'Q',type:'mate',n:1,place:'4k3/8/4K3/8/7Q/8/8/8',say:'King Kip helps Queen Zara. Find the checkmate in one move.'},
  {id:'3-5',w:3,ch:'N',type:'mate',n:1,place:'6rk/6pp/8/4N3/8/8/8/K7',say:'Grumble\u2019s king is squished in the corner. Can Hoppy checkmate him?'},
  {id:'3-6',w:3,ch:'R',type:'mate',n:2,challenge:true,place:'7k/8/8/8/8/8/1R6/R5K1',say:'Challenge! Checkmate in two moves. The two towers work together like a ladder.'},
  {id:'3-7',w:3,ch:'R',type:'mate',n:2,challenge:true,place:'2r3k1/5ppp/8/8/8/8/3R4/3R3K',say:'Challenge! Checkmate in two moves. Grumble\u2019s rook guards the back row. Can you get past it?'},

  {id:'4-1',w:4,ch:'P',type:'pawns',level:'easy',title:'Pawn race',place:'8/pppppppp/8/8/8/8/PPPPPPPP/8',say:'Pawn race! Only pawns play. Get one pawn all the way to the other side to win.'},
  {id:'4-2',w:4,ch:'P',type:'pawns',level:'hard',title:'Pawn race: tricky',place:'8/pppppppp/8/8/8/8/PPPPPPPP/8',say:'Grumble is smarter now. Get a pawn to the other side to win.'},
  {id:'4-3',w:4,ch:'K',type:'game',level:'easy',title:'Full game: easy',say:'A real game of chess! Grumble is still learning. Checkmate his king to win.'},
  {id:'4-4',w:4,ch:'K',type:'game',level:'medium',title:'Full game: medium',say:'Grumble has been practicing. Watch out for his captures!'},
  {id:'4-5',w:4,ch:'K',type:'game',level:'hard',title:'Full game: hard',challenge:true,say:'Grumble is playing his best. Think before every move!'},

  // These two open after a win in 'Full game: hard'. How strong they are is set in TOWER, in engine.js.
  {id:'5-1',w:5,ch:'Q',type:'game',level:'expert',title:'Full game: expert',challenge:true,say:'Welcome to the tower! Grumble plans further ahead now. Keep every piece guarded.'},
  {id:'5-2',w:5,ch:'K',type:'game',level:'master',title:'Full game: master',challenge:true,say:'The top of the tower! This is the strongest Grumble of all. Take your time.'}
];
// A world with `opens` stays closed until that level is won. A tie, one star, is not a win.
const isOpen=(L,p)=>{const w=WORLDS.find(w=>w.id===L.w);return !w.opens||p[w.opens]>1;};
// One star in a full game means a tie, so "Beat Grumble" needs two.
const BADGES=[
  {id:'w1',name:'Piece pro',test:p=>LEVELS.filter(l=>l.w===1).every(l=>p[l.id])},
  {id:'w2',name:'Capture captain',test:p=>LEVELS.filter(l=>l.w===2).every(l=>p[l.id])},
  {id:'w3',name:'Checkmate champ',test:p=>LEVELS.filter(l=>l.w===3&&!l.challenge).every(l=>p[l.id])},
  {id:'ch',name:'Puzzle master',test:p=>p['3-6']&&p['3-7']},
  {id:'pr',name:'Pawn racer',test:p=>p['4-1']||p['4-2']},
  {id:'g1',name:'Beat Grumble',test:p=>['4-3','4-4','4-5'].some(l=>p[l]>1)},
  {id:'g3',name:'Grandmaster kid',test:p=>p['4-5']>1},
  {id:'t1',name:'Tower climber',test:p=>p['5-1']>1},
  {id:'t2',name:'Tower champion',test:p=>p['5-2']>1}
];
if(typeof module!=='undefined')module.exports={CHARS,WORLDS,LEVELS,BADGES,isOpen};
