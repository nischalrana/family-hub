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
// Recorded voices: every file is there and whole, made from today's text, and stops around every highlighted word.
const fs = await import('fs'), {createHash} = await import('crypto'), V = new URL('../reading/voices/', import.meta.url), {TAPES, stretch} = await import('../reading/recorded.js'), page = fs.readFileSync(new URL('../reading/reading.js', import.meta.url), 'utf8'), sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
for (const {id: v} of TAPES) { const list = JSON.parse(fs.readFileSync(new URL(v + '.json', V))); ok(`${v} has every story`, STORIES.every(s => list[s.id]) && Object.keys(list).length === STORIES.length + 1); ok(`${v} times work offline`, sw.includes(`'reading/voices/${v}.json'`));
  for (const [id, m] of Object.entries(list)) { const b = fs.readFileSync(new URL(`${v}/${id}.mp3`, V)); ok(`${v} ${id} is the right file`, b.length === m.size && createHash('sha256').update(b).digest('hex').startsWith(m.file)); }
  for (const s of STORIES) { const m = list[s.id], ws = R.words(s.text); ok(`${v} ${s.id} must be recorded again, its text changed`, m.text === R.textMark(s));
    ok(`${v} ${s.id} times`, m.w.length === ws.length && m.w.every((t, i) => t > (i ? m.w[i - 1] : 0)) && m.cut.map(c => c[0]).join() === ws.flatMap((w, i) => w.hi ? [i] : []).join() && m.cut.every(([i, a, b, c, d]) => a > m.w[i - 1] && a <= m.w[i] && b > m.w[i] && b <= m.w[i + 1] + .05 && c >= m.story - .01 && d > c)); }
  const L = list.say.lines; ok(`${v} short lines`, L.done[0] === `You finished! You earned ${R.POINTS} points. Did you read the passage without any mistakes?` && ['turn', 'again', 'fixed', 'next', 'break', 'chores', 'closed'].every(k => page.includes(L[k][0]))); }
const HZ = 24000, tone = Float32Array.from({length: HZ}, (_, i) => Math.sin(2 * Math.PI * 200 * i / HZ)), cross = x => { let n = 0; for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) n++; return n / x.length * HZ; };
for (const rate of [.7, 1.3]) { const x = stretch(tone, rate, HZ); ok(`speed ${rate} keeps the pitch`, Math.abs(x.length - HZ / rate) < 2 && Math.abs(cross(x) - 200) < 4, x.length, cross(x)); }
console.log(bad ? bad + ' problems' : `Story Trail checks passed (${STORIES.length} stories, average words ${avg.map(Math.round).join(', ')})`); process.exit(bad ? 1 : 0);
