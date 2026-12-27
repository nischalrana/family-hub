// Checks guest play: what it starts with, that it is apart from the family's data, and who can open or end it.
const box = new Map(), raw = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
globalThis.localStorage = raw; globalThis.addEventListener = () => {};
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } };
const S = await import('../shared/store.js');
S.saveKid({id: 'kid1', name: 'Real child', start: 'first', ord: 1}); S.store.set('msg.1', 'msg', {text: 'Private', from: 'Mom', at: 1}); S.store.set('lock', 'lock', {kind: 'pin', salt: 'a', hash: 'b', rounds: 1});
const before = JSON.stringify([...box]);
globalThis.document = undefined; const {GAMES} = await import('../shared/games.js');
// guest.js draws on a page, so only the parts without a page are used here.
globalThis.document = {addEventListener() {}, getElementById: () => null, querySelector: () => null}; globalThis.location = {pathname: '/family-hub/'};
const G = await import('../guest/guest.js');
const f = {guests: [{id: 'guest1', name: ' Sam ', start: 'early'}, {id: 'guest2', name: '', start: 'first'}], games: ['chess'], limit: 20}, docs = G.build(f, {lock: S.store.get('lock'), glock: ''}, Date.now()), at = id => docs.find(d => d[0] === id)?.[1];
ok('names', at('kid.guest1').d.name === 'Sam' && at('kid.guest2').d.name === 'Guest 2'); ok('the two starting players are gone', at('kid.kid1').x && at('kid.kid2').x);
ok('the limit covers every game', GAMES.every(g => at('settings').d[g.limit] === 20)); ok('the parents\' lock comes along, an empty guest PIN does not', at('lock') && !at('glock')); ok('Key Steps gets a player each', at('prog.piano.guest1.hub').d.les && at('prog.piano.guest2.hub'));
ok('one guest is just Guest', G.nameOf([{name: ''}], 0) === 'Guest'); ok('nothing of the family is copied', !/Real child|Private/.test(JSON.stringify(docs)));
S.demo.start({games: f.games}, docs, 'guest'); const flag = JSON.parse(box.get('hubdemo')); ok('it does not run out by itself', flag.guest === true && flag.until > Date.now() + 300 * 864e5 && !flag.trial);
ok('family data is untouched while it runs', JSON.stringify([...box].filter(([k]) => !/^(demo:|hubdemo)/.test(k))) === before);
S.demo.end(); ok('and nothing is left after it ends', JSON.stringify([...box]) === before, [...box.keys()]);
console.log(bad ? bad + ' problems' : 'Guest play checks passed'); process.exit(bad ? 1 : 0);
