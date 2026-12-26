// Checks points, goals, rewards and two-device merging for the chore chart.
globalThis.addEventListener = () => {};
const box = new Map(); globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
const real = Date; let now = new real(2027, 2, 10, 15).getTime(); // a Wednesday, in the week clocks change in the US
globalThis.Date = class extends real { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } };
const {store} = await import('../shared/store.js'), L = await import('../chores/logic.js');
let bad = 0; const is = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', m, a, 'expected', b); } };
const get = t => L.all().find(c => c.text === t), D = [0, 1, 2, 3, 4, 5, 6], base = {icon: '⭐', how: '', when: 'any'};
is(L.monday('2027-03-14'), '2027-03-08', 'Sunday belongs to the week before'); is(L.monday('2027-03-15'), '2027-03-15', 'Monday starts a week'); is(L.plus('2027-03-13', 2), '2027-03-15', 'clock change');
L.saveChore('', {...base, text: 'bed', pts: 1, days: D, kids: ['a', 'b']}); L.saveChore('', {...base, text: 'sweep', pts: 3, days: 'once', kids: ['a']});
is([L.week('a').max, L.week('a').need], [8, 6], 'days before a chore began do not count'); is(L.week('b').max, 5, 'each child has their own total');
const W = '2027-03-08', bed = get('bed'), sweep = get('sweep');
L.toggle('a', bed, '2027-03-10', true); L.toggle('a', bed, '2027-03-10', true); is(L.week('a').pts, 1, 'no double points');
is(L.toggle('a', sweep, '2027-03-10', true), false, 'goal not reached yet'); is(!!L.week('a').tick(sweep, '2027-03-12')?.on, true, 'weekly chore is done for the whole week');
// another device ticked Thursday offline, and an older untick there must not win
store.set('chw.a.' + W + '.other', 'chw', {kid: 'a', week: W, m: {[`t.${bed.id}.2027-03-11`]: {v: {on: 1, p: 1, n: 'bed'}, at: now}, [`t.${bed.id}.2027-03-10`]: {v: null, at: now - 9999}}});
is(L.week('a').pts, 5, 'two devices add together'); now += 1000; is(L.toggle('a', bed, '2027-03-12', true), true, 'goal reached once'); is(L.week('a').won, true, 'won');
L.saveChore('', {...base, text: 'dishes', pts: 3, days: D, kids: ['a']}); is([L.week('a').won, L.week('a').need], [true, 6], 'adding chores never undoes a goal');
L.toggle('a', bed, '2027-03-12', false); is(L.week('a').won, false, 'an accidental tick can be undone'); L.toggle('a', bed, '2027-03-12', true); L.toggle('a', get('dishes'), '2027-03-12', true); L.toggle('a', get('dishes'), '2027-03-11', true); L.toggle('a', get('dishes'), '2027-03-13', true); L.toggle('a', get('dishes'), '2027-03-14', true);
L.saveChore(bed.id, {...base, text: 'bed', pts: 3, days: D, kids: ['a', 'b']}); is(L.week('a').pts, 18, 'changing points keeps points already earned');
L.dropChore(bed.id, 'a'); is([L.week('a').pts, !!get('bed').kids.b], [18, true], 'removing a chore keeps points, and the other child keeps it');
L.put('a', W, 'pick', 'movie'); now += 7 * 864e5; is([L.week('a').pts, L.owed('a').map(x => x.pick)], [0, ['movie']], 'new week starts fresh, reward still owed'); L.put('a', W, 'given', 1); is(L.owed('a').length, 0, 'reward given');
L.again('b', L.monday(), 't.x.y'); is(L.week('b').pts, 0, 'asking for another go never goes below zero');
now += 40 * 864e5; const b = get('bed'); for (let i = 1; i <= 28; i++) if (i % 6) { const d = L.plus('2027-04-26', -i); L.put('b', L.monday(d), `t.${b.id}.${d}`, {on: 1, p: 1, n: 'bed'}); } is(L.habits('b').map(c => c.text), ['bed'], 'habit spotted');
console.log(bad ? bad + ' problems' : 'Chore rules all fine'); if (bad) process.exitCode = 1;
