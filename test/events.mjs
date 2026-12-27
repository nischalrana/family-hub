// Checks repeats, private events and sorting for the family's events.
globalThis.addEventListener = () => {};
const box = new Map(); globalThis.localStorage = {getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k), key: i => [...box.keys()][i], get length() { return box.size; }};
const E = await import('../plan/events.js'); let bad = 0; const is = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', m, a, 'expected', b); } };
const names = l => l.map(e => e.text);
const dance = E.save('', {text: 'dance', repeat: 'week', days: [2, 4], date: '2027-03-09', until: '2027-04-30', time: '17:00', end: '18:30', kids: ['a']}); // a Tuesday
E.save('', {text: 'dentist', kind: 'appt', date: '2027-03-16', time: '09:15', kids: ['b']}); E.save('', {text: 'gift', date: '2027-03-16', kids: ['a'], secret: true}); E.save('', {text: 'trip', date: '2027-03-12', to: '2027-03-16'}); E.save('', {text: 'work', date: '2027-03-16', time: '08:00', folks: ['Mom']});
const leap = E.save('', {text: 'birthday', kind: 'date', repeat: 'year', date: '2024-02-29'});
is(names(E.on('2027-03-16')), ['gift', 'trip', 'work', 'dentist', 'dance'], 'all-day first, then by time');
is(names(E.forKid('a', '2027-03-16')), ['trip', 'dance'], 'a child sees their own and family events, never private ones'); is(names(E.forKid('b', '2027-03-16')), ['trip', 'dentist'], 'the other child');
is(names(E.on('2027-03-04')), [], 'nothing before the first day'); is(names(E.on('2027-05-04')), [], 'nothing after the last day'); is([names(E.on('2027-02-28')), names(E.on('2028-02-28')), names(E.on('2028-02-29'))], [['birthday'], [], ['birthday']], 'leap day birthday');
E.skip(dance, '2027-03-16'); is([names(E.on('2027-03-16')).includes('dance'), names(E.on('2027-03-18'))], [false, ['dance']], 'one day called off');
is([E.next(E.get(dance), '2027-03-15'), E.next(E.get(dance), '2027-05-01'), E.next(E.get(leap), '2027-03-01')], ['2027-03-18', '', '2028-02-29'], 'next time');
is([E.clock('00:05'), E.clock('12:00'), E.span(E.get(dance))], ['12:05 AM', '12 PM', '5 PM to 6:30 PM'], 'times');
{ const id = E.save('', {text: 'shift', repeat: 'week', days: [3], date: '2027-06-02', time: '18:30', end: '07:30'}), e = E.get(id); // a Wednesday
is([E.overnight(e), E.span(e)], [true, '6:30 PM to 7:30 AM the next day'], 'a night shift ends the next day'); is([names(E.on('2027-06-02')), names(E.on('2027-06-03')), names(E.on('2027-06-09'))], [['shift'], [], ['shift']], 'it belongs to the day it starts');
is([E.overnight({...e, end: '23:00'}), E.overnight({...e, end: ''}), E.overnight({...e, to: '2027-06-05'}), E.overnight({...e, time: '', end: ''})], [false, false, false, false], 'other events do not'); }
{ const {changes} = await import('../chores/today.js'), at = d => { const c = changes('a', d); return [c.different.map(e => e.text).includes('away'), c.going.includes('away')]; }; // a parent away for months is news twice, not daily
E.save('', {text: 'away', date: '2027-08-02', to: '2027-12-01'}); is([at('2027-08-01'), at('2027-08-02'), at('2027-09-15'), at('2027-12-01'), at('2027-12-02')], [[false, false], [true, false], [false, true], [true, false], [false, false]], 'a long event');
E.save('', {text: 'visit', date: '2027-08-05', to: '2027-08-12'}); is(changes('a', '2027-08-08').different.map(e => e.text), ['visit'], 'a week or less is still news each day'); }
console.log(bad ? bad + ' problems' : 'Events all fine'); if (bad) process.exitCode = 1;
