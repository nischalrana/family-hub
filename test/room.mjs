// Checks a browser with no room left: nothing new may vanish quietly, and everything is saved once there is room again.
const box = new Map(), on = {}; let most = 1e9; const size = () => [...box].reduce((n, [k, v]) => n + k.length + v.length, 0);
globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem(k, v) { const was = box.get(k); box.set(k, String(v)); if (size() > most) { was === undefined ? box.delete(k) : box.set(k, was); throw Object.assign(Error('full'), {name: 'QuotaExceededError'}); } }, removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
globalThis.addEventListener = (e, f) => (on[e] ||= []).push(f);
const S = await import('../shared/store.js'), {store, here} = S, raw = id => JSON.parse(box.get('fam:doc:' + id) || 'null');
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } };
store.set('img.chore-a', 'img', {src: 'x'.repeat(5000)}); store.set('todo.a', 'todo', {text: 'Old'}); ok('with room, all is saved', !store.full() && store.kept('todo.a'));
most = size();
store.set('todo.b', 'todo', {text: 'Call the dentist'}); store.set('todo.a', 'todo', {text: 'A longer text than before'});
const s = S.slice('math', 'a'); s.c.coins = 9; S.saveSlice('math', 'a', s); here.set('a', {alert: 'Peanuts'});
ok('the page knows it is full', store.full()); ok('kept() tells the truth', !store.kept('todo.b') && !store.kept('todo.a')); ok('the page still shows what is new', store.get('todo.b').text === 'Call the dentist' && S.progress('math', 'a').coins === 9 && here.get('a').alert === 'Peanuts');
ok('a backup holds it, without the allergy alert', store.exportAll().docs.some(d => d.id === 'todo.b') && !JSON.stringify(store.exportAll()).includes('Peanuts')); ok('the old copy is still on the device', raw('todo.a').d.text === 'Old');
// Another page saved something newer in the meantime: that one wins.
const newer = {k: 'todo', d: {text: 'New'}, u: Date.now() + 5000, n: 1}; box.set('fam:doc:todo.a', JSON.stringify(newer)); on.storage.forEach(f => f({key: 'fam:doc:todo.a', newValue: JSON.stringify(newer)})); ok('a newer change from another page is taken', store.get('todo.a').text === 'New');
store.del('img.chore-a'); ok('removing a picture makes room, and everything is saved', !store.full() && store.kept('todo.b') && raw('todo.b').d.text === 'Call the dentist' && box.get('fam:alert:a')?.includes('Peanuts') && raw(`prog.math.a.${S.device}`).d.c.coins === 9 && raw('todo.a').d.text === 'New');
// Room made somewhere else.
most = size(); store.set('todo.c', 'todo', {text: 'Later'}); ok('full again', store.full()); store.retry(); ok('still full', store.full() && !raw('todo.c')); most = 1e9; store.retry(); ok('saved by the next try', !store.full() && raw('todo.c').d.text === 'Later');
most = size(); here.set('b', {alert: 'Bees'}); here.wipe(); ok('wiping the alerts also drops one that waits', !store.full() && !here.get('b').alert && !here.get('a').alert);
most = size(); store.set('todo.d', 'todo', {text: 'Never saved'}); ok('full once more', store.full()); S.seal(); most = 1e9; store.retry(); ok('after erasing everything, nothing comes back', !store.full() && !raw('todo.d'));
console.log(bad ? bad + ' problems' : 'No room left checks passed'); process.exit(bad ? 1 : 0);
