/* The name a printed page gets when it is saved as a PDF. Browsers and phones take it from the page's title, so the title changes just before printing and goes back a minute later.
   Every kind of page marks itself with mark(what, who, on), and the name is put together from that and the moment of printing:
   "Daily chore sheet - Sunny - for Jan 2 - 2027-01-01 2-35-07 PM". The seconds keep two prints of the same page apart. */
const safe = (s, most) => { const t = [...String(s).replace(/[\\/:*?"<>|.\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim()]; return (t.length > most ? t.slice(0, most) : t).join('').trim(); };
const attr = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
export const mark = (what, who = '', on = '') => `data-what="${attr(what)}" data-who="${attr(who)}" data-on="${attr(on)}"`;
const two = n => String(n).padStart(2, '0');
export const stamp = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${d.getHours() % 12 || 12}-${two(d.getMinutes())}-${two(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
// pages is a list of {what, who, on}. Chrome may cut the middle out of a name over 80 letters, so a long one is shortened here instead, and the date is always whole.
export function fileName(pages, d = new Date()) {
  const each = k => [...new Set(pages.map(p => p[k]).filter(Boolean))], who = each('who'), on = each('on'), end = stamp(d);
  const what = safe(each('what')[0] || 'FridgeFort page', 30), when = safe(on.length > 1 ? `${on[0]} to ${on.at(-1)}`.replace(/for /g, '') : on[0] || '', 22);
  const room = 78 - what.length - when.length - end.length - 9, both = who.join(' and '), people = safe(who.length > 2 ? 'Everyone' : who.length > 1 && both.length > room ? 'Both' : both, room);
  return [what, people, when, end].filter(Boolean).join(' - ');
}
let back = () => 'FridgeFort', timer = 0;
export const naming = () => !!timer; // the hub leaves the title alone while this is true
export function nameFile() { const paper = document.querySelector('#paper'); if (!paper?.firstElementChild) return;
  document.title = fileName([...paper.querySelectorAll('[data-what]')].map(e => e.dataset));
  clearTimeout(timer); timer = setTimeout(() => { timer = 0; document.title = back(); }, 6e4); } // a phone may read the title only once its print window is open
export function setUp(title) { back = title; addEventListener('beforeprint', nameFile); } // also covers Ctrl+P and the browser's own menu
