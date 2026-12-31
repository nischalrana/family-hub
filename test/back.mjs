// Checks a page that the Back button brings back: it must read what other pages saved since, and never save its old numbers over them.
const box = new Map(), on = {}; globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
globalThis.addEventListener = (e, f) => (on[e] ||= []).push(f); globalThis.setInterval = () => 0; globalThis.location = {pathname: '/family-hub/memory/', reload() {}};
globalThis.document = {hidden: false, addEventListener() {}, getElementById: () => ({})};
const S = await import('../shared/store.js'), {store} = S, back = persisted => on.pageshow.forEach(f => f({persisted}));
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } }, coins = n => { const s = S.slice('math', 'a'); s.c.coins = (s.c.coins || 0) + n; S.saveSlice('math', 'a', s); };
// Another page saves, and this one is not told, as in Safari.
const other = (id, k, d, more = 0) => { const was = JSON.parse(box.get('fam:doc:' + id) || '{"u":0}'); box.set('fam:doc:' + id, JSON.stringify({k, d, u: Math.max(Date.now(), was.u + 1) + more, n: 1})); }, mine = `prog.math.a.${S.device}`;
coins(3); store.set('todo.old', 'todo', {text: 'Gone soon'}); store.set('todo.new', 'todo', {text: 'Newer here'}); const kept = box.get('fam:doc:todo.new'); store.set('todo.new', 'todo', {text: 'Newest here'});
other(mine, 'prog', {kid: 'a', game: 'math', c: {coins: 136, xp: 575}, cr: {tashi: {g: 5, at: 1}}, best: {}, days: {}, skills: {}, badges: {}, map: {}, hats: {}}); other('todo.added', 'todo', {text: 'From the hub'}); box.delete('fam:doc:todo.old'); box.set('fam:doc:todo.new', kept); box.set('fam:doc:bad', '{oops');
let told = ''; store.on(w => { told = w; });
back(false); ok('a page opened fresh changes nothing', S.progress('math', 'a').coins === 3 && !told);
back(true); ok('the newer progress is read', S.progress('math', 'a').coins === 136, S.progress('math', 'a')); ok('the page is told to draw again', told === 'tab', told);
coins(9); const d = JSON.parse(box.get('fam:doc:' + mine)).d; ok('the next save adds to it', d.c.coins === 145 && d.c.xp === 575 && d.cr.tashi.g === 5, d);
ok('something new is here', store.get('todo.added')?.text === 'From the hub'); ok('something removed is gone', !store.get('todo.old')); ok('what only this page has, because saving failed, stays', store.get('todo.new')?.text === 'Newest here');
box.set('fam:device', 'later'); back(true); ok('the name of this device is read again', S.device === 'later', S.device);
Object.defineProperty(globalThis.localStorage, 'length', {get() { throw Error('no access'); }}); back(true); ok('storage that cannot be read empties nothing', S.progress('math', 'a').coins === 145);
console.log(bad ? bad + ' problems' : 'Back button checks passed'); process.exit(bad ? 1 : 0);
