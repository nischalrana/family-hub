/* What goes on the printed to-do list, month and screen-time pages. No screens here. */
import {monday, plus} from '../chores/logic.js';

// Open to-dos in the order they need attention: [heading, list] pairs, without the empty ones. who is '' for everyone's.
export function todoGroups(all, who, now) {
  const open = all.filter(t => !t.done && (!who || t.who === who)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.at - b.at), soon = plus(now, 6);
  const is = {Overdue: t => t.due && t.due < now, 'Today and the next 6 days': t => t.due >= now && t.due <= soon, Later: t => t.due > soon, 'Any time': t => !t.due};
  return Object.entries(is).map(([n, f]) => [n, open.filter(f)]).filter(g => g[1].length);
}
// A month as weeks of seven days, Monday first. by counts months from the one that holds now.
export function month(now, by = 0) {
  const [y, m] = now.split('-').map(Number), n = y * 12 + m - 1 + by, id = `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, '0')}`, weeks = [];
  for (let d = monday(id + '-01'); d.slice(0, 7) <= id; d = plus(d, 7)) weeks.push([0, 1, 2, 3, 4, 5, 6].map(i => plus(d, i)));
  return {id, weeks};
}
// Seconds as whole minutes for a small table cell.
export const mins = s => !s ? '–' : s < 30 ? '<1' : String(Math.round(s / 60));
