/* Frog Pond's characters, levels and badges. Boards are written for fromPlace() in engine.js.
   Kinds of level: stars, capture (jump every toad), big (jump at least `take` in one turn), safe, trap (give one frog, get two
   toads), win (within `n` turns) and game. The first lessons use a small board, with bigger squares. */
export const CHARS = {
  frog: {name: 'Fern the Frog', say: 'Fern the Frog hops one step at a time. She stays on the blue water squares and always hops forward.'},
  king: {name: 'King Fern', say: 'A frog who reaches the far side of the pond becomes a king! Kings can hop forward and backward.'},
  toad: {name: 'Mudge the Toad', say: 'Mudge and his toads want the whole pond. Jump over them to send them home.'}
};
export const WORLDS = [
  {id: 1, name: 'Learn to hop', blurb: 'Collect the stars', color: '#8fd18a'},
  {id: 2, name: 'Jump!', blurb: 'Leap over Mudge’s toads', color: '#7cc7e8'},
  {id: 3, name: 'Think ahead', blurb: 'Stay safe and set traps', color: '#ffc861'},
  {id: 4, name: 'Play Mudge', blurb: 'Real games against the computer', color: '#f2a07b'}
];
export const LEVELS = [
  {id: '1-1', w: 1, ch: 'frog', type: 'stars', place: '6/6/6/6/6/2w3', stars: ['d2', 'c3'], say: 'Tap Fern, then tap the water square where she should hop. Get both stars!'},
  {id: '1-2', w: 1, ch: 'frog', type: 'stars', place: '6/6/6/6/6/4w1', stars: ['d2', 'b4', 'a5'], say: 'Fern hops on a slant, left or right. Follow the stars across the pond.'},
  {id: '1-3', w: 1, ch: 'frog', type: 'stars', place: '6/6/3x2/6/3x2/2w3', stars: ['c3', 'c5'], say: 'Logs are in the way! Fern cannot hop onto a log. Find another path.'},
  {id: '1-4', w: 1, ch: 'frog', type: 'stars', place: '6/6/6/6/6/w3w1', stars: ['b4', 'f4'], say: 'Two frogs, two stars! Frogs cannot hop backward, so choose the right frog for each star.'},
  {id: '1-5', w: 1, ch: 'king', type: 'stars', place: '6/6/1w4/6/6/6', stars: ['d6', 'e3'], say: 'Hop to the far side to become a king. Then hop backward to the last star!'},
  {id: '1-6', w: 1, ch: 'king', type: 'stars', place: '6/6/3W2/6/6/6', stars: ['c3', 'e1', 'f4'], say: 'King Fern can hop any way she likes, one step at a time. Get every star.'},

  {id: '2-1', w: 2, ch: 'frog', type: 'capture', place: '6/6/3b2/2w3/6/6', say: 'A toad is right in front of you, with an empty square behind him. Jump over him!'},
  {id: '2-2', w: 2, ch: 'frog', type: 'capture', place: '6/4b1/6/6/1b4/w5', say: 'Jump over the first toad. Then hop close to the next one and jump again.'},
  {id: '2-3', w: 2, ch: 'frog', type: 'capture', place: '6/6/3b2/6/1b4/w5', say: 'After a jump, if you can jump again, you keep going! Try a double jump.'},
  {id: '2-4', w: 2, ch: 'frog', type: 'capture', place: '8/8/3b4/8/3b4/8/1b6/w7', say: 'Three toads in one turn! Keep jumping until they are all gone.'},
  {id: '2-5', w: 2, ch: 'king', type: 'capture', place: '6/2W3/1b4/6/1b4/6', say: 'A king can jump backward too. Get both toads in one turn.'},
  {id: '2-6', w: 2, ch: 'frog', type: 'big', take: 2, place: '8/8/8/6b1/8/2b1b3/3w4/8', say: 'You can jump left or right. One way gets one toad, and one way gets two. Find the bigger jump!'},
  {id: '2-7', w: 2, ch: 'king', type: 'capture', challenge: true, place: '8/8/8/2b1b3/8/2b1b3/3W4/8', say: 'Challenge! Four toads in a circle. Can King Fern jump them all in one turn?'},

  {id: '3-1', w: 3, ch: 'frog', type: 'safe', place: '6/4b1/6/2w3/6/6', say: 'Careful! If you hop next to a toad and the square behind you is empty, he can jump you. Find the safe hop.'},
  {id: '3-2', w: 3, ch: 'frog', type: 'safe', place: '8/8/8/4b3/3b4/2w5/8/w5w1', say: 'A toad wants to jump your frog! Hop her away, or fill the empty square behind her.'},
  {id: '3-3', w: 3, ch: 'toad', type: 'trap', place: '6/6/1b1b2/6/1w4/2w3', say: 'When you can jump, you must, and toads must too! Give Mudge one frog, then jump two toads.'},
  {id: '3-4', w: 3, ch: 'toad', type: 'trap', place: '8/2b5/8/8/1b3b2/8/3w3w/2w5', say: 'Set another trap. Which frog can you give away, so that you get two toads back?'},
  {id: '3-5', w: 3, ch: 'toad', type: 'win', n: 2, challenge: true, place: '5b/6/6/2w3/5b/4w1', say: 'Challenge! Win in two turns. You also win when the toads are stuck and cannot move.'},
  {id: '3-6', w: 3, ch: 'toad', type: 'win', n: 2, challenge: true, place: '8/8/5b2/8/1w1b1b2/8/3w4/4w3', say: 'Challenge! Win in two turns. Give away one frog to clear the whole pond.'},

  {id: '4-1', w: 4, ch: 'frog', type: 'game', size: 6, level: 'easy', title: 'Little pond: easy', say: 'A short game on a little pond! Jump all the toads, or leave them with no moves, to win.'},
  {id: '4-2', w: 4, ch: 'frog', type: 'game', size: 6, level: 'medium', title: 'Little pond: medium', say: 'Mudge has been practicing on the little pond. Keep your frogs safe!'},
  {id: '4-3', w: 4, ch: 'king', type: 'game', size: 8, level: 'easy', title: 'Big pond: easy', say: 'A full game of checkers! Get frogs to the far side to make kings.'},
  {id: '4-4', w: 4, ch: 'king', type: 'game', size: 8, level: 'medium', title: 'Big pond: medium', say: 'Mudge looks for good jumps now. Look before you hop!'},
  {id: '4-5', w: 4, ch: 'king', type: 'game', size: 8, level: 'hard', title: 'Big pond: hard', challenge: true, say: 'Mudge at his best. He sets traps too, so think before every hop!'}
];
export const STARS = LEVELS.length * 3;
// One star in a game means a tie, so a win needs two.
const done = w => p => LEVELS.filter(l => l.w === w && !l.challenge).every(l => p[l.id]);
export const BADGES = [
  {id: 'w1', name: 'Happy hopper', test: done(1)},
  {id: 'w2', name: 'Super jumper', test: done(2)},
  {id: 'w3', name: 'Trap setter', test: done(3)},
  {id: 'ch', name: 'Puzzle frog', test: p => LEVELS.filter(l => l.challenge && l.type !== 'game').every(l => p[l.id])},
  {id: 'g1', name: 'Little pond winner', test: p => p['4-1'] > 1 || p['4-2'] > 1},
  {id: 'g2', name: 'Big pond winner', test: p => ['4-3', '4-4', '4-5'].some(l => p[l] > 1)},
  {id: 'g3', name: 'Ruler of the pond', test: p => p['4-5'] > 1}
];
