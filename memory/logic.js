/* Memory Mountain: levels, dealing, turning tiles, points, stars and badges. No screens here. `node test/memory.mjs` checks it. */
import {SETS} from './pictures.js';
export const PICS = Object.keys(SETS);
/* n: how many tiles. of: how many tiles make a match. look: seconds every tile shows before play starts, a little longer on bigger boards.
   twins: how many pictures also have a look-alike on the board, such as a fox and a fox with glasses. */
export const LEVELS = [
  {n: 6, of: 2, look: 4}, {n: 8, of: 2, look: 4}, {n: 12, of: 2, look: 5}, {n: 16, of: 2, look: 5}, {n: 16, of: 2, look: 5, twins: 4},
  {n: 20, of: 2, look: 6}, {n: 24, of: 3, look: 6}, {n: 24, of: 2, look: 6, twins: 6}, {n: 30, of: 2, look: 7, twins: 3}, {n: 36, of: 2, look: 8, twins: 9},
].map((l, i) => ({...l, lv: i + 1, sets: l.n / l.of}));
export const TOP = LEVELS.length, STARS = TOP * PICS.length * 3;
export const about = l => `${l.n} tiles${l.of > 2 ? `, find ${l.of} of a kind` : l.twins ? ', with look-alikes' : ''}`;

/* ---------- which level ----------
   A child begins near their grade ("Starts at" in the Parents tab). The number inside a level fills with good games and
   drains with hard ones, from the middle: three stars move up, or two games with two stars. Two one-star games in a row move down. */
export const START = {early: 1, first: 3, second: 4, third: 5, fourth: 6, fifth: 7};
export const startLevel = start => START[start] || START.first;
const mid = lv => lv + .5;
export const rateOf = (p, start) => p.skills.lv?.rate || mid(startLevel(start));
export function nextRate(rate, lv, stars) { const now = Math.floor(rate); if (lv < now) return rate; if (lv > now) return stars > 1 ? mid(Math.min(TOP, lv)) : rate; // easier boards are just for fun
  const x = +(rate + {3: 1, 2: .3, 1: -.3}[stars]).toFixed(2); return x >= now + 1 ? (now < TOP ? mid(now + 1) : TOP + .5) : x < now ? (now > 1 ? mid(now - 1) : 1) : x; }
export const starsOf = p => Object.fromEntries(Object.entries(p.best).filter(([k]) => k.startsWith('lv.')).map(([k, v]) => [k.slice(3), v]));
// The highest level a child may choose: their own level, or one past any board finished with two stars.
export const openTo = (p, start) => Math.min(TOP, Math.max(startLevel(start), Math.floor(rateOf(p, start)), ...Object.entries(starsOf(p)).map(([k, v]) => v > 1 ? +k.split('.')[1] + 1 : 0)));
// The board to play next: at the child's level, with the pictures they have the fewest stars for, and not the ones just used.
export function nextBoard(p, start, last) { const lv = Math.floor(rateOf(p, start)), st = starsOf(p); return {lv, set: PICS.filter(s => s !== last).sort((a, b) => (st[`${a}.${lv}`] || 0) - (st[`${b}.${lv}`] || 0))[0]}; }

/* ---------- one game ---------- */
const mix = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function deal(set, lv, rnd = Math.random) { const L = LEVELS[lv - 1], all = mix(SETS[set].list.map((_, i) => String(i)), rnd), two = all.filter(k => SETS[set].list[k][2]).slice(0, L.twins || 0);
  const keys = [...two, ...two.map(k => k + 't'), ...all.filter(k => !two.includes(k))].slice(0, L.sets); return {set, L, tiles: mix(keys.flatMap(k => Array(L.of).fill(k)), rnd), up: [], miss: false, found: [], turns: 0, row: 0, bestRow: 0, points: 0, peeks: 0}; }
export const over = g => g.found.length === g.tiles.length;
// Points for a match grow with the level, and with each match in a row.
export const worth = (L, row) => (5 + 5 * L.lv) * (L.of - 1) + 5 * (row - 1);
/* Turns one tile over. Gives back null if it cannot be turned, or what happened: 'up', 'miss' (the turn ends at the first
   tile that is different) or 'match', with the points won. Tiles from a missed turn go back first. */
export function flip(g, i) { if (g.found.includes(i) || (!g.miss && g.up.includes(i))) return null; const back = g.miss ? g.up : []; if (g.miss) { g.up = []; g.miss = false; }
  g.up.push(i); if (g.up.some(j => g.tiles[j] !== g.tiles[i])) { g.turns++; g.row = 0; g.miss = true; return {is: 'miss', back}; } if (g.up.length < g.L.of) return {is: 'up', back};
  g.turns++; g.row++; g.bestRow = Math.max(g.bestRow, g.row); const won = worth(g.L, g.row), tiles = g.up; g.points += won; g.found.push(...tiles); g.up = []; return {is: 'match', back, won, tiles, over: over(g)}; }
/* Remembering every tile seen always earns three stars, however the tiles fall. A peek leaves two at most. */
export const goal = L => L.of > 2 ? {3: L.sets * 3, 2: Math.round(L.sets * 4.5)} : {3: L.sets * 2, 2: L.sets * 3};
export const rating = g => { const t = goal(g.L); return Math.min(g.peeks ? 2 : 3, g.turns <= t[3] ? 3 : g.turns <= t[2] ? 2 : 1); };
export const bonus = stars => stars * 20;

/* ---------- the climb and badges: always a child's own, never a race ---------- */
export const CAMPS = [[0, 'Trailhead'], [200, 'Meadow camp'], [600, 'Forest camp'], [1300, 'Bridge camp'], [2400, 'Rock camp'], [4000, 'Snow camp'], [6200, 'Cloud camp'], [8849, 'The summit']];
export const campOf = points => CAMPS.findLastIndex(([p]) => points >= p);
export const facts = p => ({stars: starsOf(p), points: p.c.points || 0, row: p.best.row || 0});
const lvls = s => Object.keys(s).map(k => +k.split('.')[1]), sum = (s, set) => Object.entries(s).reduce((a, [k, v]) => a + (k.startsWith(set + '.') ? v : 0), 0);
export const BADGES = [
  {id: 'first', name: 'First climb', how: 'Finish a board', test: f => lvls(f.stars).length > 0},
  {id: 'all4', name: 'Picture explorer', how: 'Finish a board in all four picture sets', test: f => PICS.every(s => sum(f.stars, s))},
  {id: 'row3', name: 'Three in a row', how: 'Find 3 matches in a row', test: f => f.row >= 3},
  {id: 'row6', name: 'Six in a row', how: 'Find 6 matches in a row', test: f => f.row >= 6},
  ...PICS.map(s => ({id: s, name: {animals: 'Animal expert', cars: 'Car expert', shapes: 'Shape expert', patterns: 'Pattern expert'}[s], how: `Earn 9 stars with ${SETS[s].name.toLowerCase()}`, test: f => sum(f.stars, s) >= 9})),
  {id: 'twins', name: 'Sharp eyes', how: 'Finish a board with look-alikes', test: f => lvls(f.stars).some(l => LEVELS[l - 1]?.twins)},
  {id: 'three', name: 'Triple finder', how: 'Finish a board with 3 of a kind', test: f => lvls(f.stars).some(l => LEVELS[l - 1]?.of > 2)},
  {id: 'master', name: 'Memory master', how: `Finish level ${TOP}`, test: f => lvls(f.stars).includes(TOP)},
  {id: 'top', name: 'Reached the summit', how: 'Climb 8,849 points', test: f => f.points >= 8849},
];

/* ---------- climbing buddies ----------
   Who climbs with the child. Momo is everyone's first buddy, and a child can change at any time, with nothing to earn.
   The choice is saved as buddy in the child's prefs, so it syncs. id is a creature in math/art.js. */
export const BUDDIES = [{id: 'yeti', name: 'Momo', is: 'the yeti'}, {id: 'tashi', name: 'Tashi', is: 'the snow leopard'}, {id: 'rabi', name: 'Rabi', is: 'the red panda'},
  {id: 'yakko', name: 'Yakko', is: 'the yak'}, {id: 'danphe', name: 'Danphe', is: 'the mountain pheasant'}, {id: 'gaida', name: 'Gaida', is: 'the rhino'}];
export const buddyOf = p => BUDDIES.find(b => b.id === p?.buddy) || BUDDIES[0];
