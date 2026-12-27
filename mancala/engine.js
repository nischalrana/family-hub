/* Mancala rules and the computer player. No screens here.
   A board with n pits on each side is one list, in the order seeds are planted:
   0 to n-1 are your pits, n is your basket, n+1 to 2n are the other side's pits, 2n+1 is their basket.
   A game is {n, b: the list, turn: 0 (you) or 1 (them), cap: are captures on?} */
export const start = (n, seeds, cap = true, turn = 0) => ({n, turn, cap, b: Array.from({length: 2 * n + 2}, (_, i) => i % (n + 1) === n ? 0 : seeds)});
export const basket = (s, who) => who ? 2 * s.n + 1 : s.n;
export const pits = (s, who) => Array.from({length: s.n}, (_, i) => i + (who ? s.n + 1 : 0));
export const across = (s, i) => 2 * s.n - i;
export const moves = (s, who = s.turn) => pits(s, who).filter(i => s.b[i] > 0);
// Where each seed from a pit goes, in order. The other side's basket is skipped.
export function path(s, i) { const out = [], skip = basket(s, i > s.n ? 0 : 1); let at = i; for (let k = s.b[i]; k > 0; k--) { do at = (at + 1) % s.b.length; while (at === skip); out.push(at); } return out; }
export const lands = (s, i) => path(s, i).at(-1);
/* Plays one pit. solo lessons have no other player, so the turn never passes and nobody sweeps up.
   Gives back the new game and what happened: again (a free turn), took (seeds captured, and from where), over. */
export function play(s, i, solo = false) {
  const who = i > s.n ? 1 : 0, home = basket(s, who), way = path(s, i), b = [...s.b], last = way.at(-1); b[i] = 0; for (const p of way) b[p]++;
  let took = null; const mine = pits(s, who);
  if (s.cap && mine.includes(last) && b[last] === 1 && b[across(s, last)] > 0) { const from = across(s, last); took = {at: last, from, n: b[from] + 1}; b[home] += took.n; b[from] = b[last] = 0; }
  const again = last === home, t = {...s, b, turn: solo || again ? who : 1 - who}; let over = false;
  if (!solo && [0, 1].some(w => !moves(t, w).length)) { over = true; for (const w of [0, 1]) for (const p of pits(t, w)) { b[basket(t, w)] += b[p]; b[p] = 0; } }
  return {s: t, way, last, again, took, over};
}
export const score = s => [s.b[basket(s, 0)], s.b[basket(s, 1)]];

/* ---------- the computer player ---------- */
const lead = (s, who) => { const [a, b] = score(s); return who ? b - a : a - b; };
function look(s, who, depth, lo, hi) {
  if (!depth) return lead(s, who); const mine = s.turn === who; let best = mine ? -999 : 999;
  for (const i of moves(s).reverse()) { const r = play(s, i), v = r.over ? lead(r.s, who) * 1.5 : look(r.s, who, depth - 1, lo, hi);
    if (mine) { best = Math.max(best, v); lo = Math.max(lo, v); } else { best = Math.min(best, v); hi = Math.min(hi, v); } if (lo >= hi) break; }
  return best;
}
export function bestMove(s, depth, slip = 0, rand = Math.random) { let top = null, val = -Infinity;
  for (const i of moves(s)) { const r = play(s, i), v = (r.over ? lead(r.s, s.turn) * 1.5 : look(r.s, s.turn, depth - 1, -999, 999)) + rand() * (slip || .01); if (v > val) { val = v; top = i; } } return top; }
// easy plays any pit, medium looks one step ahead and sometimes slips, hard looks far ahead.
export function choose(s, level, rand = Math.random) { const m = moves(s); return level === 'easy' ? m[Math.floor(rand() * m.length)] : level === 'medium' ? bestMove(s, 2, 4, rand) : bestMove(s, 7, 0, rand); }

/* ---------- lessons ---------- */
// The fewest turns to get `goal` seeds into your basket when nobody else is playing. Gives the pits to play, or null.
export function fill(s, goal, most = 12) { let row = [[s, []]]; const seen = new Set();
  for (let d = 0; d <= most; d++) { const next = []; for (const [t, way] of row) { if (t.b[t.n] >= goal) return way; for (const i of moves(t, 0)) { const r = play(t, i, true).s, k = r.b.join(); if (!seen.has(k)) { seen.add(k); next.push([r, [...way, i]]); } } } row = next; } return null; }
export const mostTaken = (s, who) => Math.max(0, ...moves(s, who).map(i => play({...s, turn: who}, i).took?.n || 0));
// The pits that solve the step a lesson is on. `left` is how many free turns are still needed.
export function answers(L, s, left = L.turns || 1) { const m = moves(s, 0), of = f => m.filter(i => f(play({...s, turn: 0}, i, true)));
  switch (L.type) {
    case 'fill': { const w = fill(s, L.goal); return w ? w.slice(0, 1) : []; }
    case 'land': return m.filter(i => lands(s, i) === L.at);
    case 'again': return of(r => r.again && (left < 2 || answers(L, r.s, left - 1).length));
    case 'take': { const top = mostTaken(s, 0); return top ? of(r => r.took?.n === top) : []; }
    case 'combo': return left > 1 ? of(r => r.again && answers(L, r.s, left - 1).length) : of(r => r.took);
    case 'save': return of(r => !mostTaken(r.s, 1));
  } return []; }
