// Checks what goes on the printed to-do list and month page.
globalThis.addEventListener = () => {}; globalThis.localStorage = {getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0};
const {todoGroups, month, mins} = await import('../prints/lists.js');
let bad = 0; const ok = (m, v, ...x) => { if (!v) { bad++; console.log('FAIL', m, ...x); } };
const all = [{text: 'a', due: '2027-01-05', at: 1}, {text: 'b', due: '2027-01-06', at: 2, who: 'Mom'}, {text: 'c', due: '2027-01-12', at: 3}, {text: 'd', due: '2027-01-13', at: 4}, {text: 'e', at: 5}, {text: 'f', due: '2027-01-01', done: true, at: 6}];
const show = g => g.map(([n, l]) => `${n}:${l.map(t => t.text).join('')}`).join('|');
ok('groups by when they are due, without finished ones', show(todoGroups(all, '', '2027-01-06')) === 'Overdue:a|Today and the next 6 days:bc|Later:d|Any time:e', show(todoGroups(all, '', '2027-01-06')));
ok('one person', show(todoGroups(all, 'Mom', '2027-01-06')) === 'Today and the next 6 days:b'); ok('nothing left', !todoGroups([], '', '2027-01-06').length);
for (let n = 0; n < 60; n++) { const m = month('2026-12-31', n), days = m.weeks.flat(), mine = days.filter(d => d.startsWith(m.id)), [y, mo] = m.id.split('-').map(Number);
  ok('every day once, ' + m.id, mine.length === new Date(y, mo, 0).getDate() && new Set(days).size === days.length); ok('no empty weeks, ' + m.id, m.weeks.every(w => w.length === 7 && w.some(d => d.startsWith(m.id)))); ok('weeks start on Monday, ' + m.id, m.weeks.every(w => new Date(w[0] + 'T12:00').getDay() === 1)); }
ok('moves over new year', month('2026-12-31', 1).id === '2027-01' && month('2026-12-31', 0).id === '2026-12');
ok('minutes', mins(0) === '–' && mins(20) === '<1' && mins(90) === '2' && mins(3600) === '60');
console.log(bad ? `${bad} problems` : 'Printables are fine.'); process.exit(bad ? 1 : 0);
