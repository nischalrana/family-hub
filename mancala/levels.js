/* The Mancala lessons and games. No screens here. `node test/mancala.mjs` checks that every level can be finished.
   b lists your pits, then your basket, then the other side's pits from right to left as you see them, then their basket.
   types: fill (get seeds into the basket) | land (last seed on the flower) | again (free turns) | take (capture)
          | combo (a free turn, then a capture) | save (stop a capture) | game */
export const WORLDS = [
  {id: 1, name: 'Plant and count', blurb: 'One seed in each pit, all the way around', color: '#ffd166'},
  {id: 2, name: 'Go again', blurb: 'End in your basket for a free turn', color: '#8fd0a5'},
  {id: 3, name: 'Capture!', blurb: 'Land in an empty pit to win seeds', color: '#f7a072'},
  {id: 4, name: 'Play Hazel', blurb: 'Real games against the squirrel', color: '#9ec9ec'},
];
export const LEVELS = [
  {id: '1-1', w: 1, type: 'fill', goal: 1, b: [0, 0, 1, 0, 0, 0, 0, 0], say: 'Tap the pit with a seed. The seed hops into your basket!'},
  {id: '1-2', w: 1, type: 'fill', goal: 2, b: [0, 1, 1, 0, 0, 0, 0, 0], say: 'Seeds always hop toward your basket. Get both seeds home.'},
  {id: '1-3', w: 1, type: 'fill', goal: 3, b: [3, 2, 1, 0, 0, 0, 0, 0], say: 'A pit plants one seed in each spot it passes. Get 3 seeds in your basket.'},
  {id: '1-4', w: 1, type: 'land', at: 2, b: [2, 2, 0, 0, 0, 0, 0, 0], say: 'Which pit will drop its last seed on the flower? Count the hops!'},
  {id: '1-5', w: 1, type: 'land', at: 3, b: [2, 2, 3, 0, 0, 0, 0, 0, 0, 0], say: 'Count one hop for each seed. Which pit ends on the flower?'},
  {id: '1-6', w: 1, type: 'land', at: 8, b: [0, 4, 2, 5, 3, 2, 0, 0, 0, 0, 0, 0, 0, 0], say: 'Seeds can go past your basket and around the corner. Which pit ends on the flower?'},
  {id: '1-7', w: 1, type: 'fill', goal: 4, b: [2, 1, 0, 2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0], say: 'Get 4 seeds into your basket. Try to use as few turns as you can.'},

  {id: '2-1', w: 2, type: 'again', b: [1, 1, 1, 0, 1, 1, 1, 0], say: 'When your last seed lands in your basket, you go again! Which pit does that?'},
  {id: '2-2', w: 2, type: 'again', b: [1, 3, 3, 2, 0, 1, 2, 1, 2, 0], say: 'Find the pit that ends right in your basket.'},
  {id: '2-3', w: 2, type: 'again', b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], say: 'This is how a big game starts. One pit gives you a free turn. Can you find it?'},
  {id: '2-4', w: 2, type: 'again', turns: 2, b: [1, 1, 2, 1, 0, 1, 1, 1, 1, 0], say: 'Can you get 2 free turns in a row? Try the pit closest to your basket first.'},
  {id: '2-5', w: 2, type: 'again', turns: 3, b: [0, 2, 0, 0, 2, 1, 0, 1, 1, 1, 1, 1, 1, 0], say: 'Now get 3 free turns in a row. Think about which pit goes first.'},
  {id: '2-6', w: 2, type: 'again', turns: 5, challenge: true, b: [0, 0, 0, 3, 2, 1, 0, 1, 1, 1, 1, 1, 1, 0], say: 'Challenge! Can you get 5 free turns in a row?'},

  {id: '3-1', w: 3, type: 'take', b: [1, 0, 0, 0, 0, 3, 0, 0], say: 'Land your last seed in your own empty pit. You win that seed and all the seeds across from it!'},
  {id: '3-2', w: 3, type: 'take', b: [2, 2, 0, 1, 0, 1, 4, 0, 1, 0], say: 'Find the pit that ends in an empty pit with seeds across from it.'},
  {id: '3-3', w: 3, type: 'take', b: [1, 0, 3, 1, 0, 2, 0, 1, 5, 0, 2, 3, 1, 0], say: 'More than one pit can capture. Which capture wins the most seeds?'},
  {id: '3-4', w: 3, type: 'save', b: [0, 0, 4, 1, 0, 1, 0, 0, 1, 0], say: 'Uh oh! Hazel wants to capture your big pit. Move so your seeds are safe.'},
  {id: '3-5', w: 3, type: 'combo', turns: 2, b: [1, 0, 2, 0, 0, 1, 0, 4, 1, 0], say: 'Two steps! First get a free turn. Then capture.'},
  {id: '3-6', w: 3, type: 'combo', turns: 3, challenge: true, b: [2, 0, 0, 0, 2, 1, 0, 1, 0, 0, 6, 1, 1, 0], say: 'Challenge! Get 2 free turns, and then capture.'},

  {id: '4-1', w: 4, type: 'game', title: 'Little garden', n: 3, seeds: 2, cap: false, level: 'easy', say: 'A little game with no captures. Get the most seeds in your basket to win!'},
  {id: '4-2', w: 4, type: 'game', title: 'Medium garden', n: 4, seeds: 3, cap: true, level: 'easy', say: 'Now captures count too. Get the most seeds in your basket to win!'},
  {id: '4-3', w: 4, type: 'game', title: 'Full garden: easy', n: 6, seeds: 3, cap: true, level: 'easy', say: 'The full garden! Hazel is still learning. Look for free turns.'},
  {id: '4-4', w: 4, type: 'game', title: 'Full garden: medium', n: 6, seeds: 4, cap: true, level: 'medium', say: 'Hazel has been practicing. Watch out for captures!'},
  {id: '4-5', w: 4, type: 'game', title: 'Full garden: hard', n: 6, seeds: 4, cap: true, level: 'hard', challenge: true, say: 'Hazel at full speed. Think ahead before every turn!'},
];
export const STARS = LEVELS.length * 3;
// One star in a game means a tie, so beating Hazel needs two.
export const BADGES = [
  {id: 'w1', name: 'Seed planter', test: p => LEVELS.filter(l => l.w === 1).every(l => p[l.id])},
  {id: 'w2', name: 'Free turn finder', test: p => LEVELS.filter(l => l.w === 2 && !l.challenge).every(l => p[l.id])},
  {id: 'w3', name: 'Capture gardener', test: p => LEVELS.filter(l => l.w === 3 && !l.challenge).every(l => p[l.id])},
  {id: 'ch', name: 'Puzzle gardener', test: p => p['2-6'] && p['3-6']},
  {id: 'g1', name: 'Beat Hazel', test: p => LEVELS.some(l => l.type === 'game' && p[l.id] > 1)},
  {id: 'g3', name: 'Master gardener', test: p => p['4-5'] > 1},
];
// "My own game": what a child or parent can choose. The first list value is what is saved.
export const OWN = {
  n: ['Pits on each side', [[3, '3'], [4, '4'], [5, '5'], [6, '6']]],
  seeds: ['Seeds in each pit', [[2, '2'], [3, '3'], [4, '4'], [5, '5']]],
  cap: ['Captures', [[0, 'Off'], [1, 'On']]],
  level: ['Hazel plays', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]],
  turn: ['Who goes first', [[0, 'Me'], [1, 'Hazel']]],
};
export const ownStart = early => early ? {n: 3, seeds: 3, cap: 0, level: 'easy', turn: 0} : {n: 6, seeds: 3, cap: 1, level: 'easy', turn: 0};
