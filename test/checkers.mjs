// Checks the checkers rules (known counts of positions), that every level can be finished, and that the opponents differ in strength.
import * as E from '../checkers/engine.js';
import {LEVELS, WORLDS, BADGES, CHARS} from '../checkers/levels.js';
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } };
const perft = (s, d) => d ? E.turns(s).reduce((n, t) => n + perft(t.s, d - 1), 0) : 1, big = E.fromPlace(E.START[8]);
[7, 49, 302, 1469, 7361, 36768].forEach((n, i) => ok('positions after ' + (i + 1) + ' turns', perft(big, i + 1) === n));
for (const n of [6, 8]) { const s = E.fromPlace(E.START[n]); ok('start ' + n, s.b.length === n * n && s.b.every((p, i) => !p || E.isDark(i, n)) && E.count(s, 'w') === E.count(s, 'b') && E.count(s, 'w') === (n === 6 ? 6 : 12)); }
// Rules that are easy to get wrong
const at = (p, t) => E.fromPlace(p, t), hop = s => E.legal(s).map(m => E.nm(m.from, s.n) + E.nm(m.to, s.n));
ok('a jump must be taken', hop(at('6/6/3b2/2w3/6/4w1')).join() === 'c3e5');
ok('plain frogs never jump backward', !E.canJump(at('6/6/2w3/3b2/6/6')) && E.canJump(at('6/6/1W4/2b3/6/6')));
{ const s = at('6/1b1b2/w5/6/6/6'), t = E.turns(s); ok('a new king stops', t.length === 1 && t[0].path.length === 1 && t[0].s.turn === 'b' && t[0].s.b.includes('W')); }
ok('no moves left loses', E.winner(at('6/6/6/6/1b4/w5', 'b')) === null && E.winner(at('6/6/6/2b3/1b4/w5')) === 'b'); ok('no pieces left loses', E.winner(at('6/6/6/6/6/w5', 'b')) === 'w');
ok('kings going round and round is a tie', E.winner({...at('6/4B1/6/6/6/W5'), quiet: E.QUIET}) === 'draw');
for (const L of LEVELS) {
  ok(L.id + ' belongs somewhere', WORLDS.some(w => w.id === L.w) && CHARS[L.ch]); const s = E.fromPlace(L.place || E.START[L.size]), n = s.n, all = E.turns(s);
  ok(L.id + ' uses the water squares', s.b.length === n * n && s.b.every((p, i) => !p || E.isDark(i, n)) && (L.stars || []).every(x => E.isDark(E.sq(x, n), n) && !s.b[E.sq(x, n)]));
  if (L.type === 'stars' || L.type === 'capture') { const p = E.solve(s, (L.stars || []).map(x => E.sq(x, n))); ok(L.id + ' can be finished', p); L.par = p?.length; }
  const some = f => { const g = all.filter(f).length; ok(L.id + ' has right and wrong choices', g > 0 && g < all.length, g, all.length); };
  if (L.type === 'big') some(t => t.path.length >= L.take && t.path[0].cap);
  if (L.type === 'safe') some(t => E.safe(t.s));
  if (L.type === 'trap') some(t => E.trap(t.s));
  if (L.type === 'win') { ok(L.id + ' needs all its turns', !E.winIn(s, L.n - 1)); some(t => E.turns(t.s).every(r => E.winIn(r.s, L.n - 1))); }
}
for (const [id, par] of [['2-3', 1], ['2-4', 1], ['2-5', 1], ['2-7', 1]]) ok(id + ' is one turn', LEVELS.find(l => l.id === id).par === par);
ok('badges can be earned', BADGES.every(b => b.test(Object.fromEntries(LEVELS.map(l => [l.id, 3]))) && !b.test({})));
// The child's side played by a better opponent should nearly always win.
for (const [n, good, weak] of [[6, 'medium', 'easy'], [8, 'medium', 'easy'], [8, 'hard', 'medium']]) { let won = 0; const games = 6;
  for (let g = 0; g < games; g++) { let s = E.fromPlace(E.START[n]), w; const me = g % 2 ? 'w' : 'b'; while (!(w = E.winner(s))) s = E.LEVEL[s.turn === me ? good : weak](s).s; if (w === me) won++; else if (w === 'draw') won += .5; }
  ok(`${good} beats ${weak} on ${n}`, won >= games / 2, won); }
console.log(LEVELS.length + ' checkers levels checked,', bad ? bad + ' problems' : 'all fine'); process.exit(bad ? 1 : 0);
