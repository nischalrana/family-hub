// Checks Story Trail: every story follows the rules, pieces cover every word once, and levels move the way parents are told.
const box = new Map(); globalThis.addEventListener = () => {}; globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
const {STORIES, LEVELS} = await import('../reading/stories.js'), R = await import('../reading/logic.js'), {store} = await import('../shared/store.js');
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } };
const TWO = /^(read|live|lives|wind|tear|lead|close|minute|bow|wound|use|record|present|object|content|entrance|desert|row|sow|dove|does|number|invalid|perfect|project|produce|refuse|separate|excuse|house|bass|polish|conduct|contract|rebel|permit|learned|blessed|graduate|estimate|a|the)$/i;
ok('8 stories at each level', LEVELS.every((_, i) => STORIES.filter(s => s.lv === i + 1).length === 8) && new Set(STORIES.map(s => s.id)).size === STORIES.length && new Set(STORIES.map(s => s.title)).size === STORIES.length);
const SIZE = [[18, 30], [30, 45], [55, 75], [75, 105], [95, 130], [115, 160]], sizes = [];
for (const s of STORIES) { const ws = R.words(s.text), hi = ws.filter(w => w.hi); (sizes[s.lv - 1] ||= []).push(ws.length);
  ok(`${s.title} length`, ws.length >= SIZE[s.lv - 1][0] && ws.length <= SIZE[s.lv - 1][1], ws.length);
  ok(`${s.title} has ${s.lv + 2} highlighted words`, hi.length === s.lv + 2, hi.length);
  ok(`${s.title} marks`, ws.every(w => w.w && !/[*/]/.test(w.pre + w.w + w.post)) && (s.text.match(/\*/g).length === hi.length * 2) && s.text.split('"').length % 2 === 1);
  ok(`${s.title} highlighted words are clear`, hi.every(w => !TWO.test(w.w)) && !ws.at(-1).hi && ws.every((w, i) => !w.hi || !ws[i + 1]?.hi), hi.map(w => w.w).filter(w => TWO.test(w)));
  let i = 0; const seen = []; while (i < ws.length) { if (ws[i].hi) { seen.push(i++); continue; } const j = R.pieceEnd(ws, i); ok('pieces move on', j > i && ws.slice(i, j).every(w => !w.hi)); while (i < j) seen.push(i++); }
  ok(`${s.title} is read in full`, seen.join() === ws.map((_, n) => n).join()); }
const avg = sizes.map(l => l.reduce((a, b) => a + b, 0) / l.length); ok('each level is longer than the one before', avg.every((n, i) => !i || n > avg[i - 1]), avg);
const run = (r, ...l) => l.reduce(R.nextRate, r), lv = r => Math.floor(r);
ok('four good readings go up, three do not', lv(run(2.4, 'good', 'good', 'good')) === 2 && run(2.4, 'good', 'good', 'good', 'good') === 3.4);
ok('two hard ones go down, one does not', lv(run(3.4, 'hard')) === 3 && run(3.4, 'hard', 'hard') === 2.4); ok('reading it again makes up for it', run(3.4, 'hard', 'fixed') === 3.4);
ok('stays inside the levels', run(1.4, ...Array(20).fill('hard')) >= 1 && lv(run(6.4, ...Array(20).fill('good'))) === 6);
store.set('kid.a', 'kid', {name: 'A', start: 'early'}); store.set('kid.b', 'kid', {name: 'B', start: 'first'});
ok('starting levels', R.levelOf('a') === 1 && R.levelOf('b') === 2);
const later = Date.now() + 1e3, read = (rate, at) => store.set('prog.reading.b.x', 'prog', {kid: 'b', game: 'reading', skills: {lv: {r: 1, t: 1, best: 0, rate, at}}, map: {'2-1': 1}});
R.setLevel('b', {lv: 4}); ok('a grown-up can raise it', R.levelOf('b') === 4 && R.auto('b') && R.levelOf('a') === 1); read(3.4, 1); ok('older reading does not undo that', R.levelOf('b') === 4); read(5.4, later); ok('later reading moves it on', R.levelOf('b') === 5);
R.setLevel('b', {on: false}); ok('staying put keeps the level it had', R.levelOf('b') === 5 && !R.auto('b')); read(2.4, later + 1e6); ok('and nothing moves it', R.levelOf('b') === 5); R.setLevel('b', {lv: 99}); ok('no level past the top', R.levelOf('b') === 6);
ok('new stories first, never the same one twice', R.nextStory({}, 2).id === '2-1' && R.nextStory({'2-1': 1}, 2).id === '2-2' && R.nextStory(Object.fromEntries(STORIES.map(s => [s.id, 1])), 2, '2-1').id === '2-2');
for (const [dev, m] of [['tablet', {'1-1': 2}], ['phone', {'1-1': 1, '1-2': 1}]]) store.set('prog.reading.a.' + dev, 'prog', {kid: 'a', game: 'reading', c: {points: 10}, map: m, skills: {}});
ok('two devices add up', R.readsOf('a')['1-1'] === 3 && R.found('a') === 2 && (await import('../shared/store.js')).progress('reading', 'a').c.points === 20);
console.log(bad ? bad + ' problems' : `Story Trail checks passed (${STORIES.length} stories, average words ${avg.map(Math.round).join(', ')})`); process.exit(bad ? 1 : 0);
