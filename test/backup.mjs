// A tampered backup must not put markup anywhere except in words a family typed, and a normal family must come through unchanged.
globalThis.addEventListener = () => {};
const box = new Map(); globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const {store, checked} = await import('../shared/store.js'), D = await import('../demo/setup.js'), X = `"'><img src=x>`;

for (const s of Object.keys(D.STARTERS)) for (const sample of ['week', 'month', 'new']) for (const [id, r] of D.build(D.clean({...D.STARTERS[s][2](), sample}), Date.now())) ok(`${s} ${sample} ${id} is unchanged`, same(checked(r.k, r.d), r.d));
const typed = [['todo', {text: X, who: "O'Neil", type: 'Home'}], ['msg', {text: X, from: "Nana's"}], ['kid', {name: "D'Arcy"}], ['settings', {title: X, grownups: ["O'Neil"], links: [{t: X, u: "https://a.example/?q='"}], cal: ''}], ['chset', {label: X, rewards: ["Mom's pick"]}],
  ['chore', {text: X, how: X, icon: '⭐', steps: [{id: 'a', t: "Don't run", i: '⭐'}]}], ['chw', {m: {pick: {v: X, at: 1}, 'say.2026-12-27': {v: X, at: 1}, 't.chore.a.2026-12-27': {v: {on: 1, p: 2, n: X}, at: 1}}}], ['event', {text: X, where: X, note: X, by: "O'Neil", folks: ["O'Neil"]}], ['care', {helps: X}]];
for (const [k, d] of typed) ok(`${k} keeps what was typed`, same(checked(k, d), d), checked(k, d));
const codes = [['chore', {pts: X}], ['event', {kind: X, date: X, id: X}], ['chw', {m: {need: {v: X}, 't.a.b': {v: {p: X}}}}], ['settings', {limit: X, target: X, cover: X}], ['prog', {c: {total: X}, skills: {add: {t: X}}, map: {[X]: 1}, look: {avatar: X}}], ['unknown', {a: [X]}]];
for (const [k, d] of codes) ok(`${k} loses markup`, !/[<>"'`]/.test(Object.values(checked(k, d)).map(function f(v) { return v && typeof v === 'object' ? Object.entries(v).map(([a, b]) => a + f(b)).join() : String(v); }).join()));

const file = {app: 'family-hub', v: 1, docs: [{id: 'chore.a', k: 'chore', d: {text: "Nana's job", pts: X}, u: 5}, {id: X, k: 'todo', d: {text: 'a'}, u: 5}, {id: 'b', k: X, d: {}, u: 5}]};
ok('only sound items are read', store.readBackup(file).length === 1); store.importAll(file); ok('restored clean', store.get('chore.a').text === "Nana's job" && !/[<>"'`]/.test(store.get('chore.a').pts)); ok('saved clean', !box.get('fam:doc:chore.a').includes('<'));
store._put('todo.z', {k: 'todo', d: {text: 'x', due: X}, u: 9}); ok('synced items are checked too', !/[<>"'`]/.test(store.get('todo.z').due)); // cloud.js saves through _put
console.log(bad ? bad + ' problems' : 'backup checks passed'); process.exit(bad ? 1 : 0);
