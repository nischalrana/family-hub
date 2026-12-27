// Checks demo families: made-up data adds up, changes carry over, links hold no names, and real data is never touched.
globalThis.addEventListener = () => {};
const box = new Map(); globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const real = {'fam:doc:todo.r': '{"k":"todo","d":{"text":"real"},"u":1,"n":1}', 'fam:doc:kid.kid1': '{"k":"kid","d":{"name":"Real child","start":"first"},"u":1}', 'fam:uid': 'u1', 'keysteps.v1': '{"profiles":[]}', 'fam:dash': 'parents'};
for (const k in real) box.set(k, real[k]);
const load = async n => { const q = '?' + n, S = await import('../shared/store.js' + q); return S; };
// The modules share one store.js, so the first load decides whether this run is a demo. Start one by hand first.
const {demo: before} = await load('real'); ok('not a demo at first', !before.on);
const at = Date.now(); box.set('hubdemo', JSON.stringify({id: 'x1', at, until: at + 864e5, setup: {}}));
const {store, demo, kids, settings, progress, today} = await import('../shared/store.js'), S = await import('../demo/setup.js'), L = await import('../chores/logic.js');
ok('demo is on', demo.on); ok('real children are not loaded', !kids().some(k => k.name === 'Real child') && !store.get('todo.r'));
const fill = (s, t = at) => { store.wipe(); for (const [id, r] of S.build(s, t)) store._put(id, r); demo.update(s); };
const starters = Object.fromEntries(Object.entries(S.STARTERS).map(([k, x]) => [k, S.clean(x[2]())]));
for (const k in starters) ok(k + ' passes its own menus', same(starters[k], S.clean(starters[k])));
for (const [name, s] of Object.entries(starters)) for (const sample of Object.keys(S.SAMPLE)) for (let d = 0; d < 7; d++) { // whatever day a demo starts on
  const t = at + d * 864e5, x = {...s, sample}; fill(x, t); ok(`${name} builds the same twice`, same(S.build(x, t), S.build(x, t)));
  ok(`${name} has only its own children`, same(kids().map(k => k.id), x.kids.map(k => k.id)), kids());
  for (const k of kids()) { const p = progress('math', k.id), sum = f => Object.values(p.skills).reduce((a, v) => a + v[f], 0), day = f => Object.values(p.days).reduce((a, v) => a + v[f], 0), T = p.c.total || 0;
    ok(`${name} ${sample} totals agree`, sum('t') === T && sum('r') === (p.c.right || 0) && day('t') === T && Object.values(p.skills).every(v => v.r <= v.t && v.r >= 0), p.c, p.skills);
    const w = L.week(k.id, L.plus(L.monday(today(new Date(t))), -7)); ok(`${name} ${sample} last week`, sample === 'new' ? !w.count : w.won, w.pts, w.need); }
  ok('documents fit the database rules too', [...store._raw].every(([, r]) => r.k.length < 20 && JSON.stringify(r.d).length < 1e5)); }
// Family 1, changed while running
let s = S.clean({...starters.active, family: 'Test', kids: [{...starters.active.kids[0], name: 'Zuzu'}]}); fill(s);
ok('names carry over', settings().title === 'Test Family Hub' && kids()[0].name === 'Zuzu' && store.all('msg').some(m => m.from === 'Zuzu') && store.all('todo').some(t => /Zuzu/.test(t.text)));
ok('dance bag on dance days', same(L.choresOf('kid1').find(c => c.text === 'Pack my dance bag')?.days, [2, 4])); { const E = await import('../plan/events.js'), tue = [0, 1, 2, 3, 4, 5, 6].map(n => L.plus(today(), n)).find(d => L.dow(d) === 2); ok('dance is in the family week', E.forKid('kid1', tue).some(e => e.text === 'Dance' && e.time === '17:30')); }
ok('chart is named for the activities', L.setOf('kid1').label === 'Dance and sports week');
const c = L.choresOf('kid1')[0]; store.set('event.mine', 'event', {text: 'Recital', kind: 'date', date: today()}); store.set('todo.mine', 'todo', {text: 'Typed in the demo', at: 1}); L.toggle('kid1', L.choresOf('kid1').find(c => c.days === 'once') || c, today(), true);
L.saveChore('', {text: 'Stretch', icon: '⭐', how: '', pts: 1, when: 'eve', days: [1], kids: ['kid1']}); L.dropChore(c.id, 'kid1'); L.saveSet('kid1', {theme: 'ocean'});
let seen = S.capture(s, at); ok('other screens reach the form', seen.kids[0].theme === 'ocean' && seen.extra[c.id] === 0 && Object.values(seen.extra).some(x => x?.d?.text === 'Stretch'));
ok('added events are kept in the setup', seen.extra['event.mine']?.d.text === 'Recital'); ok('capturing does not keep what was done', !JSON.stringify(seen).includes('Typed in the demo'));
const next = S.clean({...structuredClone(seen), family: 'Changed'}); next.kids[0].name = 'Comet'; S.apply(s, next, at); demo.update(next);
ok('changes reach every screen', settings().title === 'Changed Family Hub' && kids()[0].name === 'Comet' && store.all('msg').some(m => m.from === 'Comet')); ok('the session stays', !!store.get('todo.mine') && !L.choresOf('kid1').some(x => x.id === c.id) && L.setOf('kid1').theme === 'ocean');
fill(seen); ok('a saved setup opens again without the session', !store.get('todo.mine') && L.choresOf('kid1').some(x => x.text === 'Stretch') && !L.choresOf('kid1').some(x => x.id === c.id));
ok('capture is steady', same(S.capture(seen, at), seen), S.capture(seen, at), seen);
// Links
const secret = S.clean({...seen, title: 'Our secret title', g: ['Nana Rose', 'Dad']}); secret.kids[0].label = 'Secret chart'; secret.kids[0].reward = 'Secret reward'; const got = S.fromLink(S.toLink(secret));
ok('links carry menu choices', got.cover === 'dance' && got.icon === '🩰' && got.kids[0].theme === 'ocean' && same(got.kids[0].acts, seen.kids[0].acts)); ok('links carry nothing typed', !/Zuzu|Comet|Test|secret|Rose|Stretch/i.test(JSON.stringify(got) + Buffer.from(S.toLink(secret), 'base64').toString()));
ok('links keep how many grown-ups there are', same(got.g, ['Grown-up', 'Dad']) && same(S.fromLink(S.toLink({...seen, g: ['Mama', 'Ms. Lee', 'Jo']})).g, ['Mama', 'Grown-up 2', 'Grown-up 3']));
ok('broken links are refused', S.fromLink('%%%') === null && S.fromLink('e30') === null); ok('odd values are dropped', S.clean({cover: 'constructor', color: '__proto__', kids: [{theme: '<b>', acts: 'x', id: '"><'}]}).kids[0].theme === 'race');
// Saved setups and the end
demo.keep(seen); demo.keep({...seen, family: 'Again'}); ok('saving twice updates one setup', demo.sets().length === 1 && demo.sets()[0].family === 'Again');
demo.end(); ok('ending leaves no demo data', ![...box.keys()].some(k => k.startsWith('demo:'))); store.set('todo.late', 'todo', {text: 'late'}); ok('a page left open cannot write afterwards', ![...box.keys()].some(k => k.startsWith('demo:')));
demo.forget(seen.id); ok('deleting the last setup clears it', !box.has('hubdemo.sets')); ok('real data is untouched', same(Object.fromEntries(Object.keys(real).map(k => [k, box.get(k)])), real));
box.set('hubdemo', JSON.stringify({id: 'old', at: 1, until: Date.now() - 1, setup: {}})); box.set('demo:fam:doc:todo.z', '{}'); const late = await load('late'); ok('a day-old demo erases itself', !late.demo.on && !box.has('hubdemo') && !box.has('demo:fam:doc:todo.z'));
console.log(bad ? bad + ' problems' : 'Demo checks passed'); process.exit(bad ? 1 : 0);
