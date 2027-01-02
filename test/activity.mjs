// Checks the activity sheets: every puzzle can be solved, the levels fit the child, and no two sheets are alike.
const kept = new Map(); globalThis.addEventListener = () => {}; globalThis.localStorage = {getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k), key: i => [...kept.keys()][i] ?? null, get length() { return kept.size; }};
const S = await import('../shared/store.js'), P = await import('../prints/puzzles.js'), A = await import('../prints/activity.js'), W = await import('../prints/words.js');
const {COUNTRIES} = await import('../world/countries.js'), {PLACES} = await import('../world/map.js');
let bad = 0; const ok = (m, v, ...x) => { if (!v && bad++ < 25) console.log('FAIL', m, ...x); };
const map = Object.fromEntries(PLACES.map(p => [p[0], {d: p[2], main: p[3]}])), all = Object.keys(P.KINDS), o = g => ({...A.levels(null, 0, g), map, places: Object.values(COUNTRIES).slice(0, 12), pieces: ['R', 'B', 'Q', 'K', 'N'], words: []});

/* ---------- words ---------- */
for (const [n, l] of Object.entries(W.THEMES)) { ok('six short words in ' + n, l.filter(w => w.length < 5).length > 5); ok('plain letters in ' + n, l.every(w => /^[a-z]{3,11}$/.test(w))); const s = l.map(w => [...w].sort().join('')); ok('no word is another one mixed up in ' + n, new Set(s).size === s.length); }
for (const [q, a] of W.RIDDLES) ok('riddle fits: ' + q, /^[a-z ]{3,12}$/.test(a) && q.length < 60);

/* ---------- every puzzle, at every level and size ---------- */
const boxes = n => n === 9 ? 3 : n / 2;
for (const kind of all) for (let lv = 0; lv < 7; lv++) for (const sp of P.spaces(kind, lv)) for (let i = 0; i < 4; i++) { const at = `${kind} ${lv} ${sp.s} ${i}`, m = P.make(kind, {...o(lv), r: P.random(at), W: sp.W, H: sp.H});
  ok('words and a drawing: ' + at, m.title && m.how && m.html.length > 200); ok('nothing broken: ' + at, !/NaN|undefined|Infinity|\[object/.test(m.html + m.how + (m.ans?.text || '') + (m.ans?.svg || '')));
  if (kind === 'search') { const n = Math.sqrt(m.grid.g.length), runs = P.lines(n).map(l => l.map(p => m.grid.g[p]).join('')); for (const w of m.words) ok(`${w} is there once: ${at}`, runs.reduce((s, t) => s + t.split(w).length - 1, 0) === (w === [...w].reverse().join('') ? 2 : 1)); ok('full: ' + at, m.grid.g.every(c => /^[a-z]$/.test(c))); }
  if (kind === 'maze') ok('one way through: ' + at, m.maze.reached === m.maze.N && m.maze.links === m.maze.N - 1 && m.maze.steps > 1, m.maze);
  if (kind === 'spy') ok('counts: ' + at, m.count.every(n => n > 0) && (m.html.split('<g transform="rotate').length - 1) === m.count.reduce((a, b) => a + b, 0));
  if (m.cross) { ok('enough crossing words: ' + at, m.cross.done.length > 3, m.cross.done.length); for (const d of m.cross.done) ok('reads right: ' + at, [...d.w].every((c, j) => m.cross.g.get(d.d ? `${d.x},${d.y + j}` : `${d.x + j},${d.y}`) === c)); }
}
for (const [n, holes] of [[4, 9], [6, 20], [9, 42]]) for (let i = 0; i < 15; i++) { const z = P.sudoku(P.random(`s${n}${i}`), n, holes), bw = boxes(n), bh = n / bw; ok('one answer ' + n, P.solve(z.g, n, bw, bh, 5) === 1); ok('holes ' + n, z.g.filter(v => !v).length > holes * .7);
  const sets = {}; z.full.forEach((v, j) => { const y = Math.floor(j / n), x = j % n; for (const k of ['r' + y, 'c' + x, `b${Math.floor(y / bh)}.${Math.floor(x / bw)}`]) (sets[k] ||= new Set()).add(v); }); ok('full answer ' + n, Object.keys(sets).length === 3 * n && Object.values(sets).every(s => s.size === n)); }

/* ---------- whole sheets ---------- */
for (let lv = 0; lv < 7; lv++) for (let i = 0; i < 60; i++) { const r = P.random(`pick${lv}.${i}`), kinds = r.some(all, r.R(1, all.length)), s = P.sheet('ticked' + i, kinds, o(lv), all), got = s.pages.flat().map(a => a.kind);
  ok('every tick is used once', got.length === kinds.length && kinds.every(k => got.includes(k)), kinds); ok('each page is full, with no overlap', s.pages.every(p => { const c = p.flatMap(({at: [x, y, w, h]}) => Array.from({length: w * h}, (_, j) => `${x + j % w}.${y + Math.floor(j / w)}`)); return c.length === 6 && new Set(c).size === 6; }));
  const mix = P.sheet('mix' + i, [], o(lv), all), k = mix.pages.flat().map(a => a.kind); ok('a surprise is one page of 3 to 5 activities for the age', mix.pages.length === 1 && k.length > 2 && k.length < 6 && new Set(k).size === k.length && k.every(x => lv >= P.KINDS[x].age[0] && lv <= P.KINDS[x].age[1]), k); }
ok('the same code gives the same sheet', JSON.stringify(P.sheet('BCDF-2345', [], o(3), all)) === JSON.stringify(P.sheet('BCDF-2345', [], o(3), all)));
/* "A million printables" and "each printable is different". If a kind had only a million different pages, 6,000 of them would hold
   about 18 pairs of twins, so finding none shows there are far more. Checked for each kind alone, where there is the least room to differ. */
// `node test/activity.mjs 6000 maze,math` looks harder at a few kinds; the short run here is for publishing.
const many = +process.argv[2] || 300, only = process.argv[3]?.split(','), plain = s => s.pages.flat().map(a => a.how + a.html).join('');
for (const kind of only || [...all, 'mix']) for (const lv of process.argv[4] ? process.argv[4].split(',').map(Number) : only ? [0, 1, 2, 3, 4, 5, 6] : [0, 3, 6]) { const seen = new Set(), p = o(lv), n = many; let twins = 0; for (let i = 0; i < n; i++) { const h = await digest(plain(P.sheet(P.newCode(), kind === 'mix' ? [] : [kind], p, all))); if (seen.has(h)) twins++; seen.add(h); } ok(`no two alike: ${kind}, level ${lv}`, !twins, twins); }
async function digest(t) { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return a + '.' + b; }

/* ---------- the child's level ---------- */
S.saveKid({id: 'k1', name: 'Sunny', start: 'first', ord: 1}); S.saveKid({id: 'k2', name: 'Robin', start: 'early', ord: 2}); S.saveKid({id: 'k3', name: 'Lee', start: 'fifth', ord: 3});
const at = (id, e) => A.levels({id, start: S.kids().find(k => k.id === id).start}, e);
ok('a new child starts at the grade chosen', at('k1').lv === 2 && at('k1').read === 2 && at('k2').lv === 0 && at('k3').lv === 6, at('k1').lv, at('k2').lv, at('k3').lv);
ok('a new child gets no pages about games not played', !at('k1').can.some(k => P.KINDS[k].from)); ok('easier and harder', at('k1', -1).lv === 1 && at('k1', 1).lv === 3 && at('k2', -1).lv === 0 && at('k3', 1).lv === 6);
const m = S.slice('math', 'k1'); for (const [k, v] of Object.entries({count: 5.99, compare: 5.9, add: 9.5, sub: 8.5, place: 5.7, story: 5.7, shapes: 4.9, time: 4.5, money: 4.5, mul: 5.2, div: 4.2, big: 4.2, frac: 3.2, area: 3.1, word: 2.1})) m.skills[k] = {r: 20, t: 24, rate: v, at: 1}; m.c = {total: 200, right: 170}; S.saveSlice('math', 'k1', m);
ok('sheets get harder as math does', at('k1').math === 5 && at('k1').lv > 2 && at('k1').rates.mul > 5, at('k1').math, at('k1').lv);
const rd = S.slice('reading', 'k1'); rd.map = {'2-1': 1, '2-2': 1, '2-3': 2}; S.saveSlice('reading', 'k1', rd); ok('words from stories that were read', at('k1').words.includes('shell') && at('k1').stories === 3);
const c = S.slice('chess', 'k1'); c.best = {'lv.1-1': 3, 'lv.1-7': 1}; S.saveSlice('chess', 'k1', c); ok('only chess pieces met so far', at('k1').pieces.join('') === 'RN' && at('k1').can.includes('chess'));
S.store.set('chset.k1', 'chset', {off: ['chess', 'reading']}); ok('a game the child does not see stays off the sheets', !at('k1').can.includes('chess') && !at('k1').words.length);
/* ---------- the number that ties a sheet to its answers ---------- */
{ A.setUp({esc: String, pic: () => '', render() {}}); A.open('k2'); const codes = () => [...new Set(A.screen().match(/Sheet [A-Z0-9]{4}-[A-Z0-9]{4}/g))], set = (n, value, checked) => A.CHG.activity({value: String(value), checked, dataset: {n}}), a = codes()[0];
  set('kind', 'math', true); const b = codes()[0]; ok('new contents, new number', a && b && a !== b, a, b); set('ans', '', true); set('copies', 2); const c = codes(); ok('an answer page or more copies keep it', c.length === 2 && c[0] === b, b, c);
  set('ease', 1); const d = codes(); ok('another level, new numbers for every sheet', d.length === 2 && !d.some(x => c.includes(x)), c, d); set('ans', '', false); ok('and it stays when nothing on it changes', codes()[0] === d[0]); }
console.log(bad ? `${bad} problems` : 'Activity sheets are fine.'); process.exit(bad ? 1 : 0);
