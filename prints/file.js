/* The name a printed page gets when it is saved as a PDF. Browsers and phones take it from the page's title, so the title is the sheet's name while a sheet is open.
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
const paper = () => document.querySelector('#paper');
export function nameFile() { if (paper()?.firstElementChild) document.title = fileName([...paper().querySelectorAll('[data-what]')].map(e => e.dataset)); }
// Safari passes a new title on a moment late, so printing waits for it. Without the wait each file gets the name of the sheet before.
export const printNow = then => { nameFile(); setTimeout(() => { const sure = watch(then); print(); sure(); setTimeout(nameFile, 1000); }, 60); }; // and a new time, ready for the next print
/* On some iPhones and iPads print() does nothing in an app opened from its Home Screen icon (reported on iOS 27, working again in 27.3). The page gets no error, but
   also no beforeprint. So there a sheet counts as printed only when beforeprint comes, and without it a message says what to do instead. Everywhere else it counts at once. */
const icon = () => (navigator.standalone || self !== top || matchMedia('(display-mode: standalone)').matches) && (/iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
function watch(then) {
  if (!icon()) return () => then?.();
  let box; const open = () => { clearTimeout(late); box?.close(); then?.(); }, late = setTimeout(() => { box = help(); }, 2500);
  addEventListener('beforeprint', open, {once: true}); stop?.(); stop = () => { clearTimeout(late); removeEventListener('beforeprint', open); }; return () => {};
}
let stop;
function help() {
  const d = document.createElement('dialog'); d.setAttribute('aria-labelledby', 'noprint');
  d.innerHTML = `<div class="stackf"><h2 id="noprint">The print window did not open</h2><p>Some versions of iOS and iPadOS can't print from a Home Screen icon. Nothing was printed. You can:</p><ul><li><b>Update this device.</b> Open Settings, then General, then Software Update. Version 27.3 is reported to print again.</li><li><b>Print from Safari.</b> Open FridgeFort in Safari and print there. Safari can hold an older copy, so check the sheet first.</li></ul><div class="quick"><button class="btn">OK</button></div></div>`;
  d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove(); document.body.append(d); d.showModal(); return d;
}
/* While a page is ready to print, the title is already its name, which covers the browser's own print menu. Chrome also gets the exact time from beforeprint.
   In Safari's menu the time is from when the sheet was shown or from the print before, so it still differs for each print. */
export function setUp(title) { new MutationObserver(() => { if (paper().firstElementChild) nameFile(); else document.title = title(); }).observe(paper(), {childList: true}); addEventListener('beforeprint', nameFile); }
