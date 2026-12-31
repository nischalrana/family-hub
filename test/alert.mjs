// The red alert box on the helper sheet, such as an allergy, may never leave this device: not by syncing, a backup or another page's copy.
globalThis.addEventListener = () => {};
const box = new Map(); globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } };
const {store, here, saveKid, dropKid} = await import('../shared/store.js'), {eraseKid} = await import('../shared/erase.js');
const fill = () => { for (const k of ['a', 'b']) { saveKid({id: k, name: k, ord: 1}); here.set(k, {alert: 'Peanut'}); here.set(k, {alertdo: 'Call Mom'}); } }, has = k => box.has('fam:alert:' + k);
fill(); ok('it is saved', here.get('a').alert === 'Peanut' && here.get('a').alertdo === 'Call Mom');
ok('nothing that is synced or backed up holds it', !/Peanut|Call Mom/.test(JSON.stringify([...store._raw]) + JSON.stringify(store.exportAll())));
const file = j => Object.keys(j).sort().join(); { const w = file(store.exportAll()), n = store.exportAll().docs.length; for (const k of ['a', 'b']) here.del(k); ok('a backup does not even say that there is one', file(store.exportAll()) === w && store.exportAll().docs.length === n && !/alert/i.test(w)); fill(); }
here.set('a', {alert: '', alertdo: ''}); ok('emptying removes it', !has('a') && has('b'));
fill(); dropKid('a'); ok('removing a child removes only theirs', !has('a') && has('b'));
fill(); eraseKid('a'); ok('erasing a child too', !has('a') && has('b'));
fill(); store._put('kid.a', {k: 'kid', d: {}, u: Date.now() + 9, x: 1}); ok('and a removal from another device', !has('a') && has('b'));
fill(); store._drop('kid.a'); ok('and a family erased on another device', !has('a') && has('b'));
fill(); store.wipe(); ok('signing out removes all of them', !has('a') && !has('b'));
box.set('fam:alert:a', '{broken'); ok('a damaged one reads as empty', !here.get('a').alert);
console.log(bad ? bad + ' problems' : 'Alerts stay on this device'); process.exit(bad ? 1 : 0);
