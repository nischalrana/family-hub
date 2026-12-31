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
// changing the order
for (const t of ['one', 'two', 'three']) { now += 5; L.saveChore('', {...base, text: t, when: 'am', pts: 1, days: D, kids: ['m', 'n']}); } now += 5; L.saveChore('', {...base, text: 'night', when: 'eve', pts: 1, days: D, kids: ['m']});
const order = k => L.choresOf(k).map(c => c.text).join(' '); is(L.move('m', get('three').id, -1), true, 'moves up'); is([order('m'), order('n')], ['one three two night', 'one two three'], 'each child has their own order');
is([L.move('m', get('one').id, -1), L.move('m', get('two').id, 1), order('m')], [false, false, 'one three two night'], 'stays inside its time of day');
now += 5; L.saveChore('', {...base, text: 'new', when: 'am', pts: 1, days: D, kids: ['m']}); is(L.groupsOf(L.choresOf('m'))[0][1].map(c => c.text).join(' '), 'one three two new', 'new chores go last'); L.dropChore(get('three').id, 'm'); L.move('m', get('new').id, -1); is(L.groupsOf(L.choresOf('m'))[0][1].map(c => c.text).join(' '), 'one new two', 'order survives a deletion');
// a paper chart from last week, entered late
now += 7 * 864e5; const last = L.plus(L.monday(), -7); is(L.week('n', last).need > 0, true, 'a week with no ticks yet still has a goal'); for (const d of L.weekDays(last)) for (const c of L.choresOf('n')) if (L.dueOn(c, 'n', d)) L.toggle('n', c, d, true);
is([L.week('n', last).won, L.owed('n').map(x => x.week), L.week('n').pts], [true, [last], 0], 'late ticks count for their own week'); const goal = L.week('n', last).need;
L.saveChore('', {...base, text: 'later', pts: 3, days: 'once', kids: ['n']}); is(L.week('n', last).need, goal, 'new chores do not change an earlier week');
// easier days, paper-only charts and games that wait
now += 7 * 864e5; const T = L.monday(); now = new real(...T.split('-').map((x, i) => x - (i === 1)), 9).getTime(); const k = 'z', mk = (text, when, pts = 1) => { now += 5; L.saveChore('', {...base, text, when, pts, days: D, kids: [k]}); };
mk('z1', 'am'); mk('z2', 'am'); mk('z3', 'pm', 2); mk('z4', 'eve'); L.saveChore('', {...base, text: 'zonce', pts: 3, days: 'once', kids: [k]});
const names = d => L.week(k).list(d).map(c => c.text).join(' '), full = L.week(k); is([full.max, full.need], [38, 29], 'full week');
L.setEasy(k, T, true); is([names(T), names(L.plus(T, 1))], ['z1 z3 z4', 'z1 z2 z3 z4 zonce'], 'an easier day keeps one chore from each part of that day only'); is([L.week(k).max, L.week(k).need], [37, 28], 'the goal drops to match');
L.saveSet(k, {easy: [get('z2').id]}); is(names(T), 'z2', 'marked chores are the ones kept'); is(L.week(k).perDay[T].due, 1, 'the day counts only what is left'); L.toggle(k, get('z2'), T, true); L.saveSet(k, {easy: [get('z1').id]}); is(names(T), 'z1 z2', 'a ticked chore never disappears'); is(L.week(k).pts, 1, 'points are kept');
L.setEasy(k, T, false); is([names(T).split(' ').length, L.week(k).need], [5, 29], 'the day can go back to normal'); L.saveSet(k, {easy: []});
is(L.games(k), {open: true}, 'games show unless a grown-up changes it'); L.saveSet(k, {games: 'after'}); is(L.games(k), {open: false, left: 2}, 'evening chores do not hold games back'); L.toggle(k, get('z1'), T, true); L.toggle(k, get('z3'), T, true); is(L.games(k).open, true, 'chores done, games open');
L.toggle(k, get('z1'), T, false); L.openGames(k, true); is(L.games(k).open, true, 'a grown-up can open them for the day'); L.openGames(k, false); L.saveSet(k, {games: 'hide'}); is(L.games(k), {open: false, hide: true}, 'hidden'); L.saveSet(k, {games: 'after', paper: true}); is(L.games(k), {open: false, ask: true}, 'a paper chart cannot open games by itself');
L.paperWon(k, T, true); L.saveSet(k, {goal: .9}); is([L.week(k).won, L.owed(k).length], [true, 1], 'a goal reached on paper stays reached'); L.paperWon(k, T, false); is(L.week(k).won, false, 'and can be undone'); L.saveSet(k, {goal: .75, paper: false});
L.setEasy(k, T, true); for (const d of L.weekDays(T).slice(0, 6)) for (const c of L.week(k).list(d)) L.toggle(k, c, d, true); is(L.week(k).won, true, 'goal reached in an easier week'); L.setEasy(k, T, false); is(L.week(k).won, true, 'undoing an easier day never takes a reached goal away');
const z1 = get('z1'); L.saveSteps(z1.id, [{id: 's1', i: '⭐', t: 'one'}]); store.set('img.s-s1', 'img', {src: 'x'}); is(L.stepsOf(get('z1'), k).length, 1, 'steps saved'); L.saveSet(k, {steps: false}); is(L.stepsOf(get('z1'), k).length, 0, 'steps can be off for one child'); L.saveChore(z1.id, {...base, text: 'z1', pts: 1, days: D, when: 'am', kids: [k]}); is(get('z1').steps?.length, 1, 'editing a chore keeps its steps'); L.dropChore(z1.id, k); is(store.get('img.s-s1'), undefined, 'photos go with the chore');
L.note([k, 'n'], 'Proud of you!'); const says = () => [k, 'n'].map(x => L.week(x).say(L.monday())); is(says(), ['Proud of you!', 'Proud of you!'], 'one note goes on every chart'); is(L.week(k).say(L.plus(L.monday(), 1)), '', 'and is gone the next day');
L.note(['n'], 'Just you'); is(says(), ['Proud of you!', 'Just you'], 'one child can have another note'); L.note([k], ''); is(says(), ['', 'Just you'], 'a note can be taken off one chart');
// A chore saved while the clock was ahead, or before a flight west, starts today instead of hiding until that date.
const T2 = L.plus(L.monday(), 2); now = new real(...T2.split('-').map((x, i) => i === 1 ? x - 1 : +x), 9).getTime(); L.saveChore('', {...base, text: 'ahead', pts: 1, days: D, kids: ['zz']}); const ah = get('ahead'); { const {id, u, ...d} = ah; store.set(id, 'chore', {...d, kids: {zz: '2030-01-05', y: '2020-01-01'}}); }
const dueZ = d => L.week('zz').plans[d].map(c => c.text); is([dueZ(T2), dueZ(L.plus(T2, -1))], [['ahead'], []], 'due from today'); L.heal(); is(get('ahead').kids, {zz: T2, y: '2020-01-01'}, 'today is saved as the start, and an earlier start is kept');
now += 864e5; is([dueZ(T2), dueZ(L.plus(T2, 1))], [['ahead'], ['ahead']], 'and yesterday still counts the next day'); const u1 = store._raw.get(ah.id).u; L.heal(); is(store._raw.get(ah.id).u, u1, 'nothing to put right, nothing saved');
console.log(bad ? bad + ' problems' : 'Chore rules all fine'); if (bad) process.exitCode = 1;
