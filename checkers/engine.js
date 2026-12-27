/* Checkers rules and the computer opponent. No screens here.
   American rules: move diagonally on the dark squares, kings go one step in any direction, a jump must be taken when
   there is one, a jumping piece keeps jumping while it can, and a piece that becomes a king stops there.
   A position is {n, b, turn, chain, quiet}: board width, squares from the top left, whose turn, the square of a piece in
   the middle of its jumps (or -1), and turns since something was jumped or a plain piece moved.
   Pieces: w and b, or W and B for kings. x is a log that nobody can pass. White is the child and moves up. */
export const sq = (s, n) => (n - s[1]) * n + s.charCodeAt(0) - 97;
export const nm = (i, n) => String.fromCharCode(97 + i % n) + (n - Math.floor(i / n));
export const isDark = (i, n) => (Math.floor(i / n) + i % n) % 2 === 1;
export const side = p => p && p !== 'x' ? p.toLowerCase() : null;
export const isKing = p => p === 'W' || p === 'B';
export const other = t => t === 'w' ? 'b' : 'w';
export const count = (s, t) => s.b.filter(p => side(p) === t).length;

// "6/6/2b3/..." reads like the board: rows from the top, numbers for empty squares.
export function fromPlace(place, turn = 'w') {
  const b = []; for (const c of place) { if (c === '/') continue; if (/\d/.test(c)) for (let k = 0; k < +c; k++) b.push(null); else b.push(c); }
  return {n: place.split('/').length, b, turn, chain: -1, quiet: 0};
}
export const START = {6: '1b1b1b/b1b1b1/6/6/1w1w1w/w1w1w1', 8: '1b1b1b1b/b1b1b1b1/1b1b1b1b/8/8/w1w1w1w1/1w1w1w1w/w1w1w1w1'};

const ways = p => isKing(p) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p === 'w' ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
function from(s, i, jumps, out) {
  const {n, b} = s, p = b[i], r = Math.floor(i / n), c = i % n, on = (y, x) => y >= 0 && y < n && x >= 0 && x < n;
  for (const [dr, dc] of ways(p)) {
    if (!on(r + dr, c + dc)) continue; const near = (r + dr) * n + c + dc;
    if (!jumps) { if (!b[near]) out.push({from: i, to: near, piece: p}); continue; }
    const far = (r + 2 * dr) * n + c + 2 * dc; if (on(r + 2 * dr, c + 2 * dc) && side(b[near]) === other(side(p)) && !b[far]) out.push({from: i, to: far, piece: p, over: near, cap: b[near]});
  }
}
// Every single hop or jump that is allowed now.
export function legal(s) {
  const out = [], mine = s.chain >= 0 ? [s.chain] : s.b.flatMap((p, i) => side(p) === s.turn ? [i] : []);
  for (const i of mine) from(s, i, true, out); if (!out.length && s.chain < 0) for (const i of mine) from(s, i, false, out);
  return out;
}
// Plays one hop or jump. The turn passes only when this piece has no more jumps.
export function make(s, m) {
  const b = s.b.slice(), last = Math.floor(m.to / s.n), crown = m.piece === 'w' && last === 0 || m.piece === 'b' && last === s.n - 1;
  b[m.from] = null; if (m.cap) b[m.over] = null; b[m.to] = crown ? m.piece.toUpperCase() : m.piece;
  const t = {n: s.n, b, turn: s.turn, chain: m.to, quiet: m.cap || !isKing(m.piece) ? 0 : s.quiet + 1};
  if (m.cap && !crown && legal(t).length) return t;
  t.chain = -1; t.turn = other(s.turn); return t;
}
// Every whole turn, with a jump and the jumps that follow it as one: {path, s}.
export function turns(s, path = []) {
  const out = []; for (const m of legal(s)) { const t = make(s, m), p = [...path, m]; if (t.turn === s.turn) out.push(...turns(t, p)); else out.push({path: p, s: t}); }
  return out;
}
export const canJump = s => legal(s).some(m => m.cap);
export const QUIET = 50; // turns by either side with only kings moving and nothing jumped
export const winner = s => !legal(s).length ? other(s.turn) : s.quiet >= QUIET ? 'draw' : null;

/* ---------- computer opponent ---------- */
function value(s) { // from the side to move
  const {n, b} = s, last = n - 1; let v = 0;
  for (let i = 0; i < b.length; i++) { const p = b[i], t = side(p); if (!t) continue; const r = Math.floor(i / n), c = i % n, mid = Math.min(c, last - c, r, last - r);
    let x = isKing(p) ? 170 + 4 * mid : 100 + 4 * (t === 'w' ? last - r : r) + 2 * Math.min(c, last - c); if (!isKing(p) && r === (t === 'w' ? last : 0)) x += 9; // keep the back row at home
    v += t === s.turn ? x : -x; }
  // When ahead, trade pieces and close in. Otherwise a winning king wanders.
  const me = count(s, s.turn), op = count(s, other(s.turn)); if (me !== op) v += (me > op ? 1 : -1) * 60 / (me + op);
  return v;
}
function search(s, depth, a, z, ply) {
  const ts = turns(s); if (!ts.length) return -10000 + ply; if (s.quiet >= QUIET) return 0;
  if (depth <= 0 && !ts[0].path[0].cap) return value(s);
  for (const t of ts.sort((x, y) => y.path.length - x.path.length)) { const v = -search(t.s, depth - 1, -z, -a, ply + 1); if (v >= z) return v; if (v > a) a = v; }
  return a;
}
export function bestTurn(s, depth, noise = 0) {
  let best = null, top = -Infinity; const ts = turns(s); if (ts.length < 2) return ts[0] || null;
  for (const t of ts) { const v = -search(t.s, depth - 1, -Infinity, noise ? Infinity : -top, 1) + (Math.random() - .5) * noise; if (v > top) { top = v; best = t; } }
  return best;
}
// A beginner: often plays any move at all, sometimes looks one move ahead.
export function easyTurn(s) { const ts = turns(s); return Math.random() < .55 ? ts[Math.floor(Math.random() * ts.length)] || null : bestTurn(s, 1, 60); }
export const LEVEL = {easy: easyTurn, medium: s => bestTurn(s, 3, 40), hard: s => bestTurn(s, s.n > 6 ? 6 : 8)};

/* ---------- puzzles ---------- */
const mine = s => ({...s, turn: 'w', chain: -1});
// The fewest turns to land on every star and jump every toad while nobody else moves.
export function solve(s, stars = [], most = 12) {
  const full = (1 << stars.length) - 1, mark = (path, k) => path.reduce((a, m) => { const i = stars.indexOf(m.to); return i < 0 ? a : a | 1 << i; }, k);
  let edge = [{s, k: 0, path: []}]; const seen = new Set();
  for (let d = 0; d < most && edge.length; d++) { const next = [];
    for (const e of edge) for (const t of turns(e.s)) { const k = mark(t.path, e.k), u = t.s.turn === 'w' ? t.s : mine(t.s), path = [...e.path, t]; if (k === full && !count(u, 'b')) return path; const id = u.b.map(p => p || '.').join('') + k; if (!seen.has(id)) { seen.add(id); next.push({s: u, k, path}); } }
    edge = next; }
  return null;
}
// Good answers to each kind of puzzle. s is before the turn, t is after it.
export const safe = t => !canJump(t);
export const most = s => Math.max(0, ...turns(s).map(t => t.path[0].cap ? t.path.length : 0));
// Give one frog, get two or more toads back: the toads have to jump, and whatever they do, a big jump follows.
export const trap = (t, get = 2) => canJump(t) && turns(t).every(r => r.path.length === 1 && most(r.s) >= get);
// The child can win within n of their own turns, whatever the toads do.
export const winIn = (s, n) => turns(s).find(t => { const r = turns(t.s); return !r.length || n > 1 && r.every(x => winIn(x.s, n - 1)); }) || null;
