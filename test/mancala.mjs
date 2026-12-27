// Checks the Mancala rules, that every level can be finished, and that the computer player gets harder.
import {start, play, moves, path, choose, answers, fill, score, mostTaken} from '../mancala/engine.js';
import {LEVELS, BADGES, WORLDS} from '../mancala/levels.js';
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } }, sum = b => b.reduce((a, x) => a + x, 0);
const of = (b, turn = 0, cap = true) => ({n: b.length / 2 - 1, b, turn, cap});
let r = play(start(6, 4), 2); ok('a free turn', r.again && r.s.turn === 0 && r.s.b.join() === '4,4,0,5,5,5,1,4,4,4,4,4,4,0', r);
r = play(start(6, 4), 0); ok('the turn passes', !r.again && r.s.turn === 1);
r = play(of([1, 0, 1, 5, 0, 2, 3, 1]), 0); ok('a capture', r.took?.n === 3 && r.s.b.join() === '0,0,1,8,0,0,3,1', r);
r = play(of([1, 0, 0, 5, 0, 2, 3, 1], 0, false), 0); ok('captures can be off', !r.took);
r = play(of([1, 0, 1, 0, 2, 0, 1, 0]), 0); ok('nothing across means no capture', !r.took && r.s.b[1] === 1, r);
r = play(of([1, 1, 1, 0, 0, 2, 1, 0], 1), 6); ok('the other side gets free turns too', r.again && r.s.turn === 1 && r.s.b[7] === 1, r);
ok('the other basket is skipped', !path(of([0, 0, 9, 0, 0, 0, 0, 0]), 2).includes(7) && !path(of([0, 0, 0, 0, 0, 0, 9, 0], 1), 6).includes(3));
r = play(of([0, 0, 1, 4, 1, 2, 0, 3]), 2); ok('the game ends and seeds are swept up', r.over && score(r.s).join() === '5,6' && !moves(r.s, 0).length && !moves(r.s, 1).length, r);

ok('level names are unique', new Set(LEVELS.map(l => l.id)).size === LEVELS.length && LEVELS.every(l => WORLDS.some(w => w.id === l.w)));
for (const L of LEVELS.filter(l => l.type !== 'game')) { let s = of(L.b, 0); ok(L.id + ' board', Number.isInteger(s.n) && s.n >= 3);
  if (L.type === 'fill') { ok(L.id + ' can be finished', fill(s, L.goal)?.length > 0); continue; }
  const first = answers(L, s), m = moves(s, 0); ok(L.id + ' has a right answer and a wrong one', first.length && (first.length < m.length || L.id === '3-1'), first, m);
  if (['land', 'take', 'save'].includes(L.type)) ok(L.id + ' has one right answer', first.length === 1, first);
  if (L.type === 'save') ok(L.id + ' starts in danger', mostTaken(s, 1) > 1);
  for (let left = L.turns || 1; left > 0; left--) { const a = answers(L, s, left); ok(`${L.id} step ${left}`, a.length); if (a.length) s = play(s, a[0], true).s; } }
const full = Object.fromEntries(LEVELS.map(l => [l.id, 3])); ok('every badge can be earned', BADGES.every(b => b.test(full) && !b.test({})));

// Whole games: seeds are never lost, games always end, and each level beats the one before it.
let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function match(a, b, n, seeds, cap, games) { let won = 0; for (let g = 0; g < games; g++) { let s = start(n, seeds, cap, g % 2), t = 0, r; do { r = play(s, choose(s, s.turn ? b : a, rand)); s = r.s; ok('seeds stay in the game', sum(s.b) === 2 * n * seeds); } while (!r.over && ++t < 400); ok('games end', r.over); const [x, y] = score(s); won += x > y ? 1 : x === y ? .5 : 0; } return won / games; }
const me = match('medium', 'easy', 6, 4, true, 80), hm = match('hard', 'medium', 6, 4, true, 20), small = match('medium', 'easy', 3, 2, false, 80);
ok('medium beats easy', me > .75, me); ok('hard beats medium', hm > .75, hm); ok('the little garden can be won', small > .55, small);
const t0 = performance.now(); choose(start(6, 5), 'hard'); ok('hard answers quickly', performance.now() - t0 < 1500, performance.now() - t0);
console.log(bad ? bad + ' problems' : `${LEVELS.length} Mancala levels checked, all fine (medium beats easy ${Math.round(me * 100)}%, hard beats medium ${Math.round(hm * 100)}%, little garden ${Math.round(small * 100)}%)`); process.exit(bad ? 1 : 0);
