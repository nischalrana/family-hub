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
const {fileName, mark} = await import('../prints/file.js'), at = new Date(2027, 0, 1, 14, 35, 7), day = (who, on) => ({what: 'Daily chore sheet', who, on});
const names = (m, got, want) => ok(m, got === want, got);
names('a saved page', fileName([day('Sunny', 'for Jan 2')], at), 'Daily chore sheet - Sunny - for Jan 2 - 2027-01-01 2-35-07 PM');
names('two children, a week of days', fileName([day('Sunny', 'for Jan 1'), day('Sunny', 'for Jan 7'), day('Robin', 'for Jan 1'), day('Robin', 'for Jan 7')], at), 'Daily chore sheet - Sunny and Robin - Jan 1 to Jan 7 - 2027-01-01 2-35-07 PM');
names('no child and nothing marked', fileName([], new Date(2027, 0, 1, 0, 5, 9)), 'FridgeFort page - 2027-01-01 12-05-09 AM');
const long = fileName([{what: 'Step card', who: 'A/B: "Very" long <name> that goes on and on and on', on: 'Put the shoes, coat and bag away. Then wash hands'}], at); ok('long names keep the date, fit, and hold no characters a file cannot', long.length <= 80 && long.endsWith('2027-01-01 2-35-07 PM') && !/[\\/:*?"<>|.]/.test(long), long);
ok('a second later is another name', fileName([], at) !== fileName([], new Date(+at + 1000))); ok('a name cannot break the page', !/[<>]|""x/.test(mark('a', '"<b>')));
console.log(bad ? `${bad} problems` : 'Printables are fine.'); process.exit(bad ? 1 : 0);
