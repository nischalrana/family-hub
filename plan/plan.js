/* The parents' week: where appointments, dates and activities are entered, and a full Letter page to print. For grown-ups only. */
import {store, kids, settings, local, today, demo} from '../shared/store.js';
import {timeOf, total, say} from '../shared/screen.js';
import * as L from '../chores/logic.js';
import * as E from './events.js';
import {foot} from '../prints/foot.js';
import {mark} from '../prints/file.js';

let H; // helpers handed over by hub.js
export const setUp = h => { H = h; };
const $ = s => document.querySelector(s);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const date = (d, o = {month: 'short', day: 'numeric'}) => L.label(d, o), full = d => date(d, {weekday: 'long', month: 'long', day: 'numeric'});
let off = null, opt = {secret: true, todos: true, chores: true};
try { opt = {...opt, ...JSON.parse(local.get('fam:plan') || '{}')}; } catch {}
// At the weekend the week worth planning is the next one, so it is shown first.
const shift = () => off ?? ([0, 6].includes(L.dow(today())) ? 1 : 0);
const monday = () => L.plus(L.monday(), 7 * shift());
const nameOf = id => kids().find(k => k.id === id)?.name;
const whoOf = e => [...e.kids.map(nameOf), ...e.folks].filter(Boolean).join(', ');
const plan = e => e.repeat === 'week' ? `Every ${e.days.length === 7 ? 'day' : [1, 2, 3, 4, 5, 6, 0].filter(d => e.days.includes(d)).map(d => DAYS[d]).join(', ')}${e.until ? ` until ${date(e.until)}` : ''}` : e.repeat === 'year' ? `Every year on ${date(e.date, {month: 'long', day: 'numeric'})}` : e.to ? `${date(e.date)} to ${date(e.to)}` : date(e.date, {weekday: 'short', month: 'short', day: 'numeric'});
const tag = (t, c) => `<span class="tag ${c}">${H.esc(t)}</span>`;

/* ---------- the paper ---------- */
const show = e => opt.secret || !e.secret;
const line = (e, d) => { const {esc} = H, more = [e.where, e.by && `${e.by} takes them`, e.note].filter(Boolean); return `<li class="k-${esc(e.kind)}"><span class="wt">${e.time ? esc(E.clock(e.time)) + (e.end ? `<small>to ${esc(E.clock(e.end))}${E.overnight(e) ? ' next day' : ''}</small>` : '') : 'All day'}</span><span class="wx"><b>${esc(e.text)}</b>${e.to && !e.repeat ? ` <em>day ${dayNo(e, d)}</em>` : ''}${e.secret ? ' <em class="wsec">parents only</em>' : ''}${more.length ? `<small>${more.map(esc).join(' · ')}</small>` : ''}</span><span class="ww">${esc(whoOf(e) || 'Everyone')}</span></li>`; };
const dayNo = (e, d) => { let n = 1, x = e.date; while (x < d && n < 400) { x = L.plus(x, 1); n++; } return n; };
function sheet(mon) {
  const {esc} = H, days = L.weekDays(mon), sun = days[6], live = mon === L.monday(), ks = kids();
  const todos = store.all('todo').filter(t => !t.done && (!t.due || t.due <= sun)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.at - b.at);
  // Weekly activities would fill this list, so it holds only one-off and yearly events in the four weeks after this one.
  const soon = E.all().filter(e => show(e) && e.repeat !== 'week').map(e => [E.next(e, L.plus(sun, 1)), e]).filter(([d, e]) => d && d <= L.plus(sun, 28) && !(e.to && e.date <= sun)).sort((a, b) => a[0].localeCompare(b[0]) || a[1].time.localeCompare(b[1].time));
  const big = days.flatMap(d => E.on(d).filter(e => show(e) && e.kind === 'date' && (d === e.date || e.repeat || (d === mon && !E.long(e)))).map(e => [d, e]));
  const going = E.all().filter(e => show(e) && days.some(d => E.isOn(e, d) && E.quiet(e, d)));
  const stat = k => { const now = L.week(k.id, mon), w = mon <= L.monday() ? now : L.week(k.id, L.monday()), owed = L.owed(k.id), span = L.weekDays(w.week), said = live ? 'this week' : `the week of ${date(w.week)}`, time = say(total(timeOf(k.id), span)), plan = L.choresOf(k.id).filter(c => c.days === 'once').map(c => c.text);
    return `<div class="wkid"><b>${esc(k.name)}</b><p>${w.need ? `${w.pts} of ${w.need} chore points ${live ? said : `in ${said}`}${w.won ? ', goal reached' : ''}` : 'No chore goal yet'}</p><p>Screen time ${live ? said : `in ${said}`}: ${time}</p>${now.pick ? `<p>Working toward: ${esc(now.pick)}</p>` : ''}${owed.length ? `<p><b>Reward to give:</b> ${esc(owed.map(x => x.pick || 'not chosen yet').join(', '))}</p>` : ''}${plan.length ? `<p>Any-day chores: ${esc(plan.join(', '))}</p>` : ''}</div>`; };
  const box = '<i class="wbox"></i>', side = (h, x) => `<section><h3>${h}</h3>${x}</section>`;
  return `<article class="wsheet" ${mark('Family week', '', `week of ${date(mon)}`)} aria-label="Parents' week"><header><div><h2>Our week</h2><p>${date(mon, {month: 'long', day: 'numeric'})} to ${date(sun, {month: 'long', day: 'numeric', year: 'numeric'})}</p></div><p class="wfor">For parents<br><small>Printed ${date(today())}</small></p></header>
  ${big.length ? `<p class="wbig"><b>Important this week:</b> ${big.map(([d, e]) => `${esc(e.text)} (${DAYS[L.dow(d)]})`).join(', ')}</p>` : ''}
  ${going.length ? `<p class="wgoing"><b>Still going on:</b> ${going.map(e => `${esc(e.text)} (${date(e.date)} to ${date(e.to)})${e.secret ? ' <em class="wsec">parents only</em>' : ''}`).join(', ')}</p>` : ''}
  <div class="wcols"><div class="wdays">${days.map(d => { const l = E.on(d).filter(e => show(e) && !E.quiet(e, d)); return `<section><h3>${DAYS[L.dow(d)]}<b>${+d.slice(8)}</b></h3>${l.length ? `<ul>${l.map(e => line(e, d)).join('')}</ul>` : '<p class="wfree">Nothing planned</p>'}</section>`; }).join('')}</div>
  <aside>${side('Coming up', soon.length ? `<ul>${soon.slice(0, 8).map(([d, e]) => `<li><b>${date(d)}</b> ${esc(e.text)}${whoOf(e) ? ` <small>${esc(whoOf(e))}</small>` : ''}</li>`).join('')}</ul>${soon.length > 8 ? `<p>and ${soon.length - 8} more</p>` : ''}` : '<p>Nothing in the next four weeks.</p>')}
  ${opt.todos ? side('To-dos', todos.length ? `<ul class="wtodo">${todos.slice(0, 12).map(t => `<li>${box}<span>${esc(t.text)}${t.who || t.due ? ` <small>${[t.who, t.due && (t.due < today() ? 'overdue, ' : '') + date(t.due, {weekday: 'short', month: 'short', day: 'numeric'})].filter(Boolean).map(esc).join(', ')}</small>` : ''}</span></li>`).join('')}</ul>${todos.length > 12 ? `<p>and ${todos.length - 12} more in the hub</p>` : ''}` : '<p>None waiting.</p>') : ''}
  ${opt.chores && ks.length ? side('The kids', ks.map(stat).join('')) : ''}
  <section class="wnotes"><h3>Notes</h3>${'<i></i>'.repeat(30)}</section></aside></div>${foot()}</article>`; }

/* ---------- the screen ---------- */
// The preview and its choices, also shown under Printables.
export function printing() { const mon = monday();
  const tick = (k, n) => `<label class="plopt"><input type="checkbox" id="plo-${k}" data-c="plopt" data-n="${k}" ${opt[k] ? 'checked' : ''}>${n}</label>`;
  const ends = [0, 6].includes(L.dow(today())) ? `<div class="quick plends" role="group" aria-label="Which week">${[[0, 'Review this week'], [1, 'Plan next week']].map(([n, t]) => `<button class="btn alt" id="plw-${n}" data-a="plweek" data-n="${n}" aria-pressed="${shift() === n}">${t}</button>`).join('')}</div>` : '';
  return `${ends}<div class="tkday plnav"><button class="btn alt" id="plback" data-a="plgo" data-by="-1" aria-label="Week before">‹</button><b role="status">${shift() === 0 ? 'This week' : shift() === 1 ? 'Next week' : 'Week'} of ${date(mon, {month: 'long', day: 'numeric'})}</b><button class="btn alt" id="plfwd" data-a="plgo" data-by="1" aria-label="Week after">›</button></div>
  ${tick('todos', 'To-dos')}${tick('chores', "The kids' points and screen time")}${tick('secret', 'Parents-only events')}
  <div class="wfit">${sheet(mon)}</div><p class="wfull" role="status" hidden>This week holds more than one page can show. Turn off a section above, or shorten some notes.</p>
  <button class="btn" id="plprint" data-a="print">Print this page</button><p class="none">Fills one sheet of Letter paper. Set the scale to 100% or Default.</p>`; }
export function view() {
  const {esc} = H, mon = monday(), now = today(), list = E.all().map(e => [E.next(e, now), e]), up = list.filter(x => x[0]).sort((a, b) => a[0].localeCompare(b[0]) || a[1].time.localeCompare(b[1].time)), old = list.filter(x => !x[0]).sort((a, b) => b[1].date.localeCompare(a[1].date));
  const row = ([d, e]) => `<li class="plrow"><button id="pl-${esc(e.id)}" data-a="pledit" data-id="${esc(e.id)}"><span><b>${esc(e.text)}</b><small>${esc(plan(e))}${E.span(e) ? ', ' + E.span(e) : ''}${e.repeat && d ? `. Next: ${d === now ? 'today' : date(d, {weekday: 'short', month: 'short', day: 'numeric'})}` : ''}</small></span><span class="pltags">${whoOf(e) ? tag(whoOf(e), 'blue') : ''}${e.secret ? tag('Parents only', 'gray') : ''}</span></button></li>`;
  return `<div class="plpage"><section><div class="plhead"><h2>Appointments, dates and activities</h2><button class="btn" id="pladd" data-a="pledit">Add</button></div>
  ${up.length ? `<ul>${up.map(row).join('')}</ul>` : '<p class="none">Nothing yet. Add a dentist visit, a birthday or a weekly practice.</p>'}
  ${old.length ? `<details id="plold"><summary>Finished (${old.length})</summary><ul>${old.map(row).join('')}</ul></details>` : ''}
  <p class="none">These are saved with your family's private data.${settings().cal ? ' They are separate from your linked calendar.' : ''}</p></section>
  <section><h2>Print the week</h2>${printing()}</section></div>`; }
// Shrinks the text until each page fits, then copies the pages to the printer's version.
function fit() { const all = document.querySelectorAll('.wfit'); if (!all.length) return; all.forEach(fitOne); H.paper([...all].map(f => `<div class="ppage">${f.innerHTML}</div>`).join('')); }
function fitOne(f) { const s = f.firstElementChild; s.style.transform = 'none'; const over = () => s.scrollHeight > s.clientHeight + 1 || [...s.querySelectorAll('.wdays,aside')].some(e => e.scrollHeight > e.clientHeight + 1);
  const size = tight => { let k = 1.15; s.classList.toggle('tight', tight); do s.style.setProperty('--k', k); while (over() && (k = Math.round(k * 100 - 3) / 100) >= .68); return k; };
  let k = size(false); if (k < .9) k = size(true); // a busy week puts the details on the same line
  f.parentElement.querySelector('.wfull').hidden = k >= .68; s.style.transform = `scale(${f.clientWidth / s.offsetWidth})`; }
let fonts;
export function after() { if (!$('.wfit')) return; fit(); fonts ||= Promise.all(['600 20px "Baloo 2"', '800 20px "Baloo 2"', '400 20px Andika', '700 20px Andika'].map(f => document.fonts.load(f))).then(fit, () => {}); }
addEventListener('resize', fit);

/* ---------- adding and editing ---------- */
function editor(id) { const {esc} = H, now = today(), e = (id && E.get(id)) || {text: '', kind: 'activity', date: now, to: '', time: '', end: '', repeat: '', days: [L.dow(now)], until: '', kids: [], folks: [], by: '', where: '', note: '', secret: false}, up = id && E.next(e, now), folk = settings().grownups;
  const pick = (name, title, list, on, type = 'radio') => `<fieldset><legend>${title}</legend><div class="picks">${list.map(([v, n]) => `<label class="pick"><input type="${type}" name="${name}" value="${esc(v)}" ${on(v) ? 'checked' : ''}><span class="tag plain">${esc(n)}</span></label>`).join('')}</div></fieldset>`;
  const people = [...kids().map(k => ['k:' + k.id, k.name]), ...[...new Set([...folk, ...e.folks])].map(g => ['g:' + g, g])];
  H.open(`<form class="plform" data-f="plan" data-id="${esc(id || '')}"><h2>${id ? 'Edit' : 'Add to the family week'}</h2>
  <label>What<input id="pf-text" value="${esc(e.text)}" maxlength="80" required autocomplete="off" placeholder="Dentist"></label>
  ${pick('kind', 'Type', Object.entries(E.KINDS), v => v === e.kind)}
  ${pick('repeat', 'How often', [['', 'Once'], ['week', 'Every week'], ['year', 'Every year']], v => v === e.repeat)}
  <div class="plweek">${pick('day', 'Days', [1, 2, 3, 4, 5, 6, 0].map(d => [d, DAYS[d]]), v => e.days.includes(v), 'checkbox')}</div>
  <div class="pltwo"><label><span class="plfirst">First day</span><input type="date" id="pf-date" value="${esc(e.date)}" required></label><label class="plonce">Last day, if longer<input type="date" id="pf-to" value="${esc(e.to)}"></label><label class="plweek">Stops after (optional)<input type="date" id="pf-until" value="${esc(e.until)}"></label></div>
  <div class="pltwo"><label>Starts<input type="time" id="pf-time" data-c="pltime" value="${esc(e.time)}"></label><label>Ends<input type="time" id="pf-end" data-c="pltime" value="${esc(e.end)}"></label></div><p class="none" id="pf-times" role="status">${timesNote(e)}</p>
  ${pick('who', 'Who it is for (none means everyone)', people, v => v[0] === 'k' ? e.kids.includes(v.slice(2)) : e.folks.includes(v.slice(2)), 'checkbox')}
  ${pick('by', 'Who takes them', [['', 'Not set'], ...[...new Set([...folk, e.by])].filter(Boolean).map(g => [g, g])], v => v === e.by)}
  <label>Where<input id="pf-where" value="${esc(e.where)}" maxlength="80" autocomplete="off"></label><label>Notes for parents<input id="pf-note" value="${esc(e.note)}" maxlength="160" autocomplete="off" placeholder="Bring the insurance card"></label>
  <label class="plopt"><input type="checkbox" id="pf-secret" ${e.secret ? 'checked' : ''}>Parents only. Never shown on the kids' pages.</label><p class="err" role="alert"></p>
  <div class="quick plstick"><button class="btn">Save</button><button type="button" class="btn alt" data-a="close">Cancel</button>${id ? `<button type="button" class="btn alt" data-a="plask" data-id="${esc(id)}">Delete</button>` : ''}</div>
  ${id && e.repeat === 'week' && up ? `<button type="button" class="quiet" data-a="plskip" data-id="${esc(id)}" data-d="${up}">Call off just ${full(up)}</button>` : ''}</form>`); }

export const ACT = {
  plweek: d => { off = +d.n; H.render(); },
  pledit: d => editor(d.id), plgo: d => { off = Math.max(-8, Math.min(52, shift() + +d.by)); H.render(); },
  plask: d => { const e = E.get(d.id); if (e) H.open(`<div class="stackf"><h2>Delete "${H.esc(e.text)}"?</h2><p>${e.repeat ? 'Every repeat goes, past ones too.' : demo.on ? 'It cannot be brought back.' : 'It disappears from every device.'}</p><div class="quick"><button class="btn" data-a="pldrop" data-id="${H.esc(d.id)}">Delete</button><button class="btn alt" data-a="close">Cancel</button></div></div>`); },
  pldrop: d => { H.close(); E.drop(d.id); $('#live').textContent = 'Deleted.'; }, plskip: d => { H.close(); E.skip(d.id, d.d); $('#live').textContent = `Called off for ${full(d.d)}.`; },
};
export const FORM = {
  plan: f => { const v = n => f.querySelector(`[name=${n}]:checked`)?.value || '', many = n => [...f.querySelectorAll(`[name=${n}]:checked`)].map(e => e.value), x = i => $('#pf-' + i).value.trim(), err = m => { f.querySelector('.err').textContent = m; };
    const repeat = v('repeat'), days = many('day').map(Number), day = x('date'), to = repeat ? '' : x('to'), until = repeat === 'week' ? x('until') : '', time = x('time'), end = x('end'), who = many('who');
    if (!x('text')) return err('Say what it is.'); if (repeat === 'week' && !days.length) return err('Choose at least one day of the week.'); if ((to && to < day) || (until && until < day)) return err('The last day is before the first day.'); if (end && !time) return err('Add a start time too.'); if (end && end === time && !(to > day)) return err('The start and end times are the same.');
    E.save(f.dataset.id, {text: x('text'), kind: v('kind'), date: day, to: to === day ? '' : to, time, end, repeat, days: repeat === 'week' ? days : [], until, kids: who.filter(w => w[0] === 'k').map(w => w.slice(2)), folks: who.filter(w => w[0] === 'g').map(w => w.slice(2)), by: v('by'), where: x('where'), note: x('note'), secret: $('#pf-secret').checked}); H.close(); },
};
// Says so when an end time means the next day, so a slip such as AM for PM is easy to see.
const timesNote = e => E.overnight(e) ? `<b>Ends at ${E.clock(e.end)} the next day.</b>` : 'Leave the times empty for all day. A night shift can end the next morning.';
const times = () => { const v = i => $('#pf-' + i)?.value || '', day = v('date'), rep = $('[name=repeat]:checked')?.value; $('#pf-times').innerHTML = timesNote({time: v('time'), end: v('end'), to: !rep && v('to') > day ? v('to') : ''}); };
export const CHG = { pltime: times, plopt: e => { opt[e.dataset.n] = e.checked; local.set('fam:plan', JSON.stringify(opt)); H.render(); } };
