// Checks a new family's setup: suggestions suit the child, only what was chosen is saved, and a trial is kept until someone ends it.
globalThis.addEventListener = () => {};
const box = new Map(); globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const DAY = 864e5, real = {'fam:doc:kid.kid1': '{"k":"kid","d":{"name":"Real child","start":"first"},"u":1}', 'fam:uid': 'u1'}; for (const k in real) box.set(k, real[k]);
const load = n => import('../shared/store.js?' + n), flag = () => JSON.parse(box.get('hubdemo'));
const first = await load('real'); ok('a family already here is noticed', first.demo.home() && !first.demo.trial());
first.demo.start({v: 1, id: 'x'}, [], {to: 'a@example.com'}); ok('a trial asks after 14 days and is kept much longer', Math.round((flag().trial.ask - flag().at) / DAY) === 14 && flag().until - flag().at > 3000 * DAY);

const S = await import('../shared/store.js'), F = await import('../family/family.js'), L = await import('../chores/logic.js'), E = await import('../plan/events.js'), {GAMES} = await import('../shared/games.js'), {settings, kids, store, demo} = S;
ok('the trial is on', demo.trial()?.to === 'a@example.com' && demo.word === 'trial'); ok('the real family is not loaded', !kids().some(k => k.name === 'Real child'));
const age = Object.fromEntries(Object.values(L.COMMON).flat().map(c => [c[1], c[2]]));
for (const a of Object.keys(F.GRADES)) for (const h of Object.keys(F.HELP)) { const l = F.suggested(+a, h); ok(`suggestions suit age ${a}, ${h}`, l.length === 3 && l.every(t => age[t] <= a), l); if (h === 'screens') ok('games really wait at age ' + a, F.waits({jobs: l})); }
// Every mix of goals at every grade
const ALLGOALS = Object.keys(F.HELP); for (let m = 1; m < 2 ** ALLGOALS.length; m++) { const g = ALLGOALS.filter((_, i) => m >> i & 1); for (const a of Object.keys(F.GRADES)) { const l = F.suggested(+a, g); if (l.length !== 3 || new Set(l).size !== 3 || !l.every(t => age[t] <= a) || (g.includes('screens') && !F.waits({jobs: l}))) ok(`goals ${g} at age ${a}`, false, l); } }
ok('several goals share the list', same(F.suggested(8, ['evenings', 'learning', 'chores']), ['Pack my school bag', 'Make my bed', 'Set the table']), F.suggested(8, ['evenings', 'learning', 'chores'])); ok('one goal saved by an older version still works', same(F.clean({help: 'learning'}).help, ['learning']) && same(F.clean({help: 'constructor'}).help, ['evenings']));
{ const {STARTS, SKILLS, openRatings, makeQuestion, cap} = await import('../math/skills.js'), starts = Object.keys(F.GRADES).map(a => F.startFor(a)); ok('math starts near the grade', same(starts, ['early', 'early', 'first', 'second', 'third', 'fourth', 'fifth']) && Object.keys(F.MATH).every(k => STARTS[k]));
  for (const k in STARTS) { const r = openRatings({}, k); for (const x in r) ok(`${k} ${x} can be asked`, r[x] <= SKILLS[x].max + .99 && r[x] <= cap(x, r) && !!makeQuestion(x, r[x])); }
  const sum = k => Object.values(STARTS[k]).reduce((a, b) => a + b, 0); ok('each start is harder than the last', sum('early') < sum('first') && sum('first') < sum('second') && sum('second') < sum('third') && sum('third') < sum('fourth') && sum('fourth') < sum('fifth')); }
const top = v => F.titleOf(F.clean(F.topOf(v))); for (const [v, t] of [['', 'FridgeFort'], ['Smith', 'The Smith FridgeFort'], ['the Smiths', 'The Smiths FridgeFort'], ['The Smith Family Hub', 'The Smith Family Hub'], ['Team Jones', 'Team Jones'], ['The Smith FridgeFort', 'The Smith FridgeFort'], ['Family Hub', 'FridgeFort'], ['  ', 'FridgeFort']]) ok('page name from "' + v + '"', top(v) === t, top(v));
{ const {THEMES, scene} = await import('../chores/themes.js'); for (const [id, t] of Object.entries(THEMES)) ok('theme ' + id, t.n && t.main && t.soft && t.sky.length === 2 && [scene(id), t.move, t.goal].every(x => /^<svg[^]*<\/svg>$/.test(x) && !/undefined|NaN/.test(x))); }
const answers = {help: ['screens', 'chores'], family: 'Test', g: ['', 'Nana Jo'], open: '', limit: '', kids: [
  {...F.newKid(1), name: 'Zuzu', age: '6', acts: [['dance', '24'], ['soccer', '6']], theme: '', jobs: null, off: ['chess']}, {...F.newKid(2), age: '4', acts: [], theme: 'space', jobs: ['Make my bed', 'Not a chore'], off: ['nothing']}]};
const s = F.finish(answers); ok('finished answers pass every menu', same(F.clean(s), s)); const at = Date.now();
for (const [id, r] of F.family(s, at)) store._put(id, r);
ok('players', same(kids().map(k => [k.name, k.start]), [['Zuzu', 'first'], ['Explorer 2', 'early']]), kids()); { const R = await import('../reading/logic.js'); ok('stories start at the grade', R.levelOf('kid1') === 2 && R.levelOf('kid2') === 1); }
ok('grown-ups: only the names typed', same(settings().grownups, ['Nana Jo'])); ok('names count as saved', S.named());
ok('any number of names, tidied', same(S.names([' Baba ', 'nana jo, Tía Ana', 'Nana Jo', '', null]), ['Baba', 'nana jo', 'Tía Ana']) && S.names([...Array(30)].map((_, i) => 'G' + i)).length === S.MOST_GROWN && same(F.finish({...answers, g: ['A', 'B', 'C', 'D']}).g, ['A', 'B', 'C', 'D']));
{ const was = store.get('settings'); store.del('settings'); ok('nobody is called Mom or Dad by default', same(settings().grownups, ['Grown-up']) && !S.named()); S.saveSettings({limit: 5}); ok('another setting does not save made-up names', !S.named() && settings().limit === 5 && !('grownups' in store.get('settings')));
  store.set('settings', 'settings', {grownups: ['Mom', 'Dad'], title: 'Ours'}); S.saveSettings({limit: 5}); ok('saved names stay as they are', S.named() && same(settings().grownups, ['Mom', 'Dad']) && settings().title === 'Ours'); store.set('settings', 'settings', was); }
ok('page name', settings().title === 'The Test FridgeFort'); ok('every game has the limit', GAMES.every(g => settings()[g.limit] === 10));
{ const {THEMES} = await import('../chores/themes.js'); ok('setup themes exist', F.SETUP_THEMES.length === 10 && F.SETUP_THEMES.every(t => THEMES[t])); ok('setup suggests only themes it shows', [0, 1, 2, 3, 4, 5, 6].every(i => [[], [['dance', '2']], [['soccer', '2']]].every(acts => F.SETUP_THEMES.includes(F.themeFor({acts}, i))))); }
ok('theme follows the activity', L.setOf('kid1').theme === 'dance' && L.setOf('kid2').theme === 'space'); ok('chosen chores only', same(L.choresOf('kid2').map(c => c.text), ['Make my bed']));
ok('bags on activity days', same(L.choresOf('kid1').find(c => c.text === 'Pack my dance bag').days, [2, 4])); ok('activities are in the week with no made-up time or driver', E.all().length === 2 && E.all().every(e => !e.time && !e.by));
ok('nothing else is made up', !['todo', 'msg', 'pmsg', 'chw', 'time', 'lock'].some(k => store.all(k).length));
ok('piano knows the children, with nothing played', store.all('prog').length === 2 && store.all('prog').every(p => p.game === 'piano' && !Object.keys(p.les).length && !Object.keys(p.days).length));
ok('a game left out stays out', L.games('kid1', 'chess').hide && L.games('kid2', 'chess').hide === undefined); L.openGames('kid1', true); ok('a grown-up can open it for the day', L.games('kid1', 'chess').open);
ok('games wait for chores', !L.games('kid2').open); ok('a single child starts with no placeholder', (() => { for (const [id, r] of F.family(F.finish({...answers, kids: [answers.kids[0]]}), at)) store._put(id, r); return kids().length === 1; })());

{ const {listFor} = await import('../start/steps.js'), of = (help, acts = [['dance', '24']]) => listFor(F.finish({...answers, help, kids: [{...answers.kids[0], acts}]}));
  ok('first steps follow the goals', same(of(['evenings', 'chores', 'learning']), ['week', 'chores', 'levels', 'print', 'lock', 'backup']), of(['evenings', 'chores', 'learning'])); ok('every family gets its week, a printed chart, a PIN and a backup', Object.keys(F.HELP).every(h => ['week', 'print', 'lock', 'backup'].every(x => of([h]).includes(x))));
  ok('with no activities the first step is to add something', of(['together'], [])[0] === 'fill' && !of(['together'], []).includes('week')); }
// Chores the family typed on the fourth screen.
{ const own = [['Feed the fish', 'day'], ['  Practice   trumpet ', 'school'], ['Wash the car', 'week'], ['Rake', 'constructor'], ['', 'day'], 'x', null, [5, 'day']], t = F.finish({...answers, kids: [{...F.newKid(1), acts: [], jobs: [], own}, {...F.newKid(2), jobs: ['Make my bed'], own: undefined}]});
  ok('typed chores are cleaned', t.kids[0].own.length === 4 && t.kids[0].own[3][1] === 'day' && !t.kids[1].own.length && same(F.clean(t), t), t.kids[0].own); ok('and never too many', F.clean({kids: [{own: Array(20).fill(['A', 'day'])}]}).kids[0].own.length === F.MOST_OWN);
  store.wipe(); for (const [id, r] of F.family(t, at)) store._put(id, r); const c = L.choresOf('kid1'); ok('typed chores are on the chart', c.length === 4 && same(c.map(x => x.days), [[0, 1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5], 'once', [0, 1, 2, 3, 4, 5, 6]]) && c.every(x => x.pts === 1 && x.icon === '⭐'), c); ok('and only for that child', L.choresOf('kid2').length === 1);
  ok('games can wait for a typed chore', F.waits({jobs: [], own: [['Feed the fish', 'day']]}) && !F.waits({jobs: [], own: [['Wash the car', 'week']]})); ok('typed chores stay out of a demo link', !F.fromLink(F.toLink(t)).kids[0].own.length); }

globalThis.location = {origin: 'https://x.test', pathname: '/hub/index.html', hash: ''}; const W = await import('../start/start.js');
ok('addresses', W.contact(' a.b@example.com ') === 'a.b@example.com' && W.contact('+1 (555) 010-0199') === '+15550100199'); ok('other text is refused', ['javascript:alert(1)', 'a@b', 'a@b.co?bcc=x@y.zz', '<b>@x.yy', '12', null].every(v => W.contact(v) === ''));
ok('links', W.linkTo('') === 'https://x.test/hub/#trial' && /#trial=[\w-]+$/.test(W.linkTo('a@example.com')) && !W.linkTo('a@example.com').includes('example'));
ok('messages are safe to open', W.address('a@example.com', 'x & y?\nz').endsWith('body=x%20%26%20y%3F%0Az') && W.address('+15550100199', 'a b') === 'sms:+15550100199?&body=a%20b');
// The end of 14 days never erases anything. Only a person does.
const f = flag(); f.trial.ask = 1; box.set('hubdemo', JSON.stringify(f)); const late = await load('late'); ok('an old trial is still there', late.demo.on && late.demo.trial().ask === 1); late.demo.goOn(); ok('keep going gives 14 more days', flag().trial.ask > Date.now() + 13 * DAY && flag().id === f.id);
late.demo.end(); ok('erasing leaves nothing of the trial', ![...box.keys()].some(k => k.startsWith('demo:') || k === 'hubdemo')); ok('the real family is untouched', same(Object.fromEntries(Object.keys(real).map(k => [k, box.get(k)])), real));
// A backup file starts the whole family on another device.
{ const doc = (id, k, d, u = 5) => ({id, k, d, u}), kid = (n, name) => doc('kid.kid' + n, 'kid', {name, start: 'first', ord: n}), file = (docs, more) => ({app: 'family-hub', v: 1, docs, ...more}), gone = b => b.docs.filter(([, r]) => r.x).map(([id]) => id);
  const two = F.fromBackup(file([kid(2, 'Bo'), kid(1, 'Al'), doc('settings', 'settings', {grownups: ['Nana']}), doc('lock', 'lock', {h: 1}), {id: 'broken'}, null])); ok('children in order, no lock, nothing broken', same(two.kids.map(k => k.name), ['Al', 'Bo']) && two.docs.length === 3 && !gone(two).length, two); ok('its setup is whole', same(F.clean(two.setup), two.setup) && same(two.setup.g, ['Nana']));
  ok('one child brings no placeholder', same(gone(F.fromBackup(file([kid(1, 'Al')]))), ['kid.kid2']) && same(gone(F.fromBackup(file([kid(3, 'Cy')], {gone: ['kid.kid1', 'kid.kid2']}))), ['kid.kid1', 'kid.kid2']));
  ok('a player who was never renamed stays', !gone(F.fromBackup(file([kid(1, 'Al'), doc('pref.kid2', 'pref', {})]))).length && !gone(F.fromBackup(file([kid(1, 'Al')], {gone: []}))).length);
  // Moving a trial into a new hub, after names were typed there.
  const trial = file([kid(1, 'Al'), doc('settings', 'settings', {title: 'Family Hub', grownups: ['Papa', 'Nana'], limit: 10, limitChess: 10, target: .8, links: []})]), into = (docs, j) => { store.wipe(); for (const d of docs) store._put(d.id, {k: d.k, d: d.d, u: d.u}); return F.addBackup(j); };
  const typed = (d, u = 9) => doc('settings', 'settings', {cal: '', limit: 0, target: .8, links: [], grownups: ['Papa', 'Jo'], ...d}, u);
  into([typed()], trial); ok('moving in keeps the limits and every name', settings().limit === 10 && settings().limitChess === 10 && same(settings().grownups, ['Papa', 'Nana', 'Jo']), settings()); ok('and brings no placeholder player', same(kids().map(k => k.name), ['Al']), kids());
  into([typed({title: 'Ours', limit: 30})], trial); ok('a choice already made here wins', settings().title === 'Ours' && settings().limit === 30 && settings().limitChess === 10);
  into([typed(), kid(1, 'Al'), doc('pref.kid2', 'pref', {})], trial); ok('a hub in use keeps its newer settings and its players', settings().limit === 0 && kids().length === 2);
  into([typed(), doc('prog.math.kid2.x', 'prog', {kid: 'kid2', game: 'math'})], trial); ok('a placeholder player with progress is never removed', kids().some(k => k.id === 'kid2'));
  for (const j of [null, {}, {app: 'other', docs: []}, file([]), file('x')]) { let t = 0; try { F.fromBackup(j); } catch { t = 1; } ok('not a backup', t, j); } }
// PreK starts with three games, and every other grade with all of them. Turning the piano on later gives it a player.
ok('three games for PreK', same(GAMES.map(g => g.id).filter(id => !F.offFor('4').includes(id)).sort(), [...F.LITTLE].sort()) && Object.keys(F.GRADES).every(a => a === '4' || !F.offFor(a).length));
{ const t = F.finish({...answers, kids: [{...F.newKid(1), age: '4', acts: [], jobs: null, off: F.offFor('4')}]}); ok('the choice is saved', same(t.kids[0].off, F.offFor('4'))); store.wipe(); for (const [id, r] of F.family(t, at)) store._put(id, r); ok('no piano player yet', !store.all('prog').length);
  globalThis.document ||= {querySelector: () => null, addEventListener: () => {}}; const C = await import('../chores/chores.js'); C.CHG.chgame({dataset: {k: 'kid1', g: 'piano'}, checked: true}); ok('piano gets a player when it is turned on', store.all('prog').length === 1 && !L.setOf('kid1').off.includes('piano')); }
console.log(bad ? bad + ' problems' : 'New family checks passed'); process.exit(bad ? 1 : 0);
