/* Paper versions of the chore chart, sized for an 8 x 10 inch frame, and the screen where a grown-up enters what was done, so the points add up.
   Each sheet sits in the top left corner of Letter paper, so only the right and bottom edges need cutting. */
import {kids, local, today} from '../shared/store.js';
import * as L from './logic.js';
import {themeOf} from './themes.js';
import {changes} from './today.js';
import {foot} from '../prints/foot.js';
import {mark} from '../prints/file.js';

let H; // helpers handed over by hub.js
export const setUp = h => { H = h; };
const $ = s => document.querySelector(s);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const long = d => L.label(d, {weekday: 'long', month: 'long', day: 'numeric'}), short = d => L.label(d, {month: 'long', day: 'numeric'});
const points = n => `${n} point${n === 1 ? '' : 's'}`;

/* ---------- what to print (remembered on this device) ---------- */
let opt = {kind: 'day', art: 'line', who: 'all'};
try { opt = {...opt, ...JSON.parse(local.get('fam:sheet') || '{}')}; } catch {}
const keep = p => { Object.assign(opt, p); local.set('fam:sheet', JSON.stringify(opt)); H.render(); };
const ALL = 7; // the choice that prints a daily sheet for each of the next seven days, starting today
let when = 0, week = 'this', other = {}; // days from today (or ALL), which week, and how many times each child's activity was swapped
// Children who start at counting get bigger pictures and fewer words, unless a grown-up chooses otherwise.
export const styleOf = k => L.setOf(k.id).sheet || (k.start === 'early' ? 'pics' : 'words');

/* ---------- screen-free activities ---------- */
const IDEAS = {
  pics: ['Find 5 red things. Draw one.', 'Hop 10 times. Then draw a frog.', 'Build a tall tower. Draw it.', 'Find 3 round things. Draw them.', 'Draw your family.', 'Line up 8 toys, small to big. Draw the biggest.', 'Look out of a window. Draw what you see.', 'Find a leaf or a flower. Draw it.', 'Make a blanket den. Draw it.', 'Draw a silly monster with 4 eyes.', 'Find 6 spoons. Draw a face on this one.', 'Draw what you ate today.', 'Walk like 3 animals. Draw your favorite.', 'Draw a road for your toy car.'],
  words: ['Find 12 spoons. How many are left if 5 go back?', 'Write 3 words that rhyme with "cat". Draw one.', 'Measure your bed in hand spans. Write the number.', 'Draw a map of your room.', 'Ask a grown-up about their favorite game as a child. Draw it.', 'Invent an animal. Draw it and name it.', 'Fold a paper plane. How many steps did it fly?', 'Read for 10 minutes. Draw the best part.', 'Find 10 things that start with S. Write 3 of them.', 'Write a kind note to someone at home.', 'Look at the sky for a minute. Draw what you see.', 'Build a bridge that holds a book. Draw how it works.', 'Make a pattern with socks or blocks. Draw it.', 'Draw a comic with 3 pictures.'],
};
function idea(k, day) { const l = IDEAS[styleOf(k)], n = Math.round(Date.parse(day + 'T12:00Z') / 864e5); return l[(n + kids().findIndex(x => x.id === k.id) * 5 + (other[k.id] || 0)) % l.length]; }

/* ---------- sheets ---------- */
// Turns a picture into an outline to color in. Eyes and the checks on a flag stay dark, or they would vanish.
const dark = c => { const n = parseInt(c.length === 4 ? c.replace(/\w/g, '$&$&').slice(1) : c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 < 85; };
const picture = (svg, eyes) => opt.art === 'line' ? svg.replace(/fill="(#[0-9a-f]{3,6})"/gi, (m, c) => eyes && dark(c) ? m : 'fill="#fff"').replace(/(class="inner"[^>]* stroke=")#\w+/g, '$1#fff') : svg;
const PART = {am: '🌅', pm: '🏠', eve: '🌙', any: '⭐', once: '📅'};
const check = on => `<span class="pbox">${on ? '<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</span>`;
const dots = n => n ? `<span class="pdots" aria-label="${points(n)}">${'<i></i>'.repeat(n)}</span>` : '';
export function top(k, title, sub) { const {esc} = H, s = L.setOf(k.id), own = H.pic('chore-' + k.id); return `<header class="ptop"><div><h2>${k.name ? esc(k.name) : '<u class="pname"></u>'}</h2><p><b>${title}</b>${sub ? `<br>${esc(sub)}` : ''}</p></div><div class="phero">${own ? `<img src="${own}" alt="">` : picture(themeOf(s.theme).move, themeOf(s.theme).tall)}</div></header>`; }
// One circle for each point up to the goal. Points already earned are printed colored in.
function path(k, w, blank) { if (!w.need) return ''; const step = Math.ceil(w.need / 60), n = Math.ceil(w.need / step), got = blank ? 0 : Math.floor(w.pts / step), t = themeOf(L.setOf(k.id).theme), size = n <= 24 ? 'l' : n <= 42 ? 'm' : 's';
  return `<section class="ppath"><h3>${w.won && !blank ? 'I reached my goal this week!' : `Color a circle for ${step === 1 ? 'each point' : `every ${step} points`}`}</h3><div class="pway"><div class="pcircles ${size}">${[...Array(n)].map((_, i) => `<i class="${i < got ? 'on' : ''}">${Math.min((i + 1) * step, w.need)}</i>`).join('')}</div><div class="pgoal">${picture(t.goal, true)}</div></div>
  <p class="pline"><b>I am working toward:</b> ${w.pick && !blank ? `<span>${H.esc(w.pick)}</span>` : '<u></u>'}</p></section>`; }
// what and on name the file when the page is saved as a PDF.
export const shell = (k, what, on, cls, inside, last = '') => `<article class="sheet ${cls}" ${mark(what, k.name, on)} style="--t:${themeOf(L.setOf(k.id).theme).main}" aria-label="Sheet for ${H.esc(k.name || 'any child')}">${inside}${foot(last)}</article>`;
const line = e => `<p><span class="picon">${e.icon}</span><span><b>${H.esc(e.text)}</b>${e.time ? `, ${H.esc(e.time)}` : ''}</span></p>`;
const still = l => l.length ? `<p class="pgoing"><b>Still going on:</b> ${H.esc(l.join(', '))}</p>` : '';
function diffs(k, day) { const {different: d, usual: u, going} = changes(k.id, day); return `${d.length ? `<section class="pdiff"><h3>Different today</h3>${d.map(line).join('')}</section>` : ''}${u.length ? `<section class="pdiff usual"><h3>Also today:</h3>${u.map(line).join('')}</section>` : ''}${still(going)}`; }
// A whole week has little room, so it lists only what is out of the ordinary.
function weekDiffs(k, mon) { const going = [...new Set(L.weekDays(mon).flatMap(d => changes(k.id, d).going))], l = L.weekDays(mon).flatMap(d => changes(k.id, d).different.map(e => ({...e, text: `${DAYS[L.dow(d)]}: ${e.text.replace(/ today$/, '')}`}))); return `${l.length ? `<section class="pdiff"><h3>Different this week</h3>${l.slice(0, 4).map(line).join('')}${l.length > 4 ? `<p>And ${l.length - 4} more. Ask a grown-up.</p>` : ''}</section>` : ''}${still(going)}`; }
const partOf = l => l[0].days === 'once' ? 'once' : l[0].when;

function daily(k, day) { const {esc} = H, w = L.week(k.id, L.monday(day)), pics = styleOf(k) === 'pics', say = w.say(day);
  // A weekly chore finished on another day has nothing left to do, so it stays off the sheet.
  const cs = w.list(day).filter(c => { const v = w.tick(c, day); return !(c.days === 'once' && v?.on && v.d !== day); });
  const steps = c => { const s = L.stepsOf(c, k.id); return s.length ? `<div class="psteps">${s.map(x => `<span class="pstep">${check()}<span class="picon">${H.face('s-' + x.id, x.i)}</span>${esc(x.t)}</span>`).join('')}</div>` : ''; };
  const item = c => `<li>${check(w.tick(c, day)?.on)}<span class="picon">${H.face('c-' + c.id, c.icon)}</span><span class="ptext"><b>${esc(c.text)}</b>${!pics && c.how ? `<small>${esc(c.how)}</small>` : ''}</span>${dots(c.pts)}${steps(c)}</li>`;
  return shell(k, 'Daily chore sheet', `for ${L.label(day, {month: 'short', day: 'numeric'})}`, pics ? 'pics' : 'words', `${top(k, long(day), L.setOf(k.id).label)}
  ${diffs(k, day)}
  <div class="plist">${L.groupsOf(cs).map(([n, l]) => `<section><h3><span>${PART[partOf(l)]}</span> ${n}</h3><ul>${l.map(item).join('')}</ul></section>`).join('') || '<p>No chores today. Enjoy your day.</p>'}</div>
  ${path(k, L.setOf(k.id).paper ? {...w, pts: 0, won: false, need: cs.reduce((n, c) => n + c.pts, 0)} : w)}
  <section class="pfun"><h3>Off-screen fun</h3><p>${idea(k, day)}</p></section>`, `<p class="pline"><b>Screens, after chores:</b> from <u></u> until <u></u></p><p class="pline"><b>From a grown-up:</b> ${say ? `<span>${esc(say)}</span>` : '<u></u>'}</p>`); }

function weekly(k, mon, blank) { const {esc} = H, w = L.week(k.id, mon), days = L.weekDays(mon), cs = L.choresOf(k.id), pics = styleOf(k) === 'pics', order = blank ? L.weekDays(L.monday()) : days;
  const due = (c, d) => blank ? c.days.includes(L.dow(d)) : w.planned(c, d), on = (c, d) => !blank && w.tick(c, d)?.on;
  const row = c => `<tr><th scope="row"><div><span class="picon">${H.face('c-' + c.id, c.icon)}</span><span class="ptext"><b>${esc(c.text)}</b></span>${dots(c.pts)}</div></th>${c.days === 'once' ? `<td colspan="7" class="ponce">${check(on(c, days[0]))}<span>any day</span></td>` : order.map(d => `<td>${due(c, d) ? check(on(c, d)) : ''}</td>`).join('')}</tr>`;
  return shell(k, 'Weekly chore sheet', blank ? 'reusable' : `week of ${L.label(mon, {month: 'short', day: 'numeric'})}`, `week ${pics ? 'pics' : 'words'}`, `${top(k, blank ? 'My week' : `Week of ${short(mon)}`, L.setOf(k.id).label)}
  ${blank ? '' : weekDiffs(k, mon)}
  <div class="plist">${cs.length ? `<table><thead><tr><td></td>${order.map(d => `<th scope="col">${DAYS[L.dow(d)]}${blank ? '' : `<small>${+d.slice(8)}</small>`}</th>`).join('')}</tr></thead>${L.groupsOf(cs).map(([n, l]) => `<tbody><tr><th colspan="8" class="ppart"><span>${PART[partOf(l)]}</span> ${n}</th></tr>${l.map(row).join('')}</tbody>`).join('')}</table>` : '<p>No chores yet.</p>'}</div>
  ${path(k, blank ? {...w, need: goal(k)} : L.setOf(k.id).paper ? {...w, pts: 0, won: false} : w, blank)}
  <section class="pfun"><h3>Something I am proud of this week</h3></section>`, `<p class="pline"><b>From a grown-up:</b> <u></u></p>`); }
// A reusable sheet shows the goal for a full week, even if some chores began partway through this one.
function goal(k) { const s = L.choresOf(k.id).reduce((a, c) => a + c.pts * (c.days === 'once' ? 1 : c.days.length), 0); return s ? Math.max(1, Math.ceil(s * L.setOf(k.id).goal)) : 0; }

/* ---------- the print screen ---------- */
const picks = (name, title, list, on) => `<fieldset><legend>${title}</legend><div class="picks">${list.map(([v, n]) => `<label class="pick"><input type="radio" id="sh-${name}-${H.esc(v)}" name="sh-${name}" value="${H.esc(v)}" data-c="sheet" data-n="${name}" ${String(on) === String(v) ? 'checked' : ''}><span class="tag plain">${H.esc(n)}</span></label>`).join('')}</div></fieldset>`;
const easier = (k, day, id = k.id) => `<label class="sw"><input type="checkbox" id="she-${H.esc(id)}" data-c="cheasy" data-k="${H.esc(k.id)}" data-d="${day}" ${L.week(k.id, L.monday(day)).easy(day) ? 'checked' : ''}>Easier day<span class="sr"> for ${H.esc(k.name)}, ${long(day)}</span></label>`;
// The daily and weekly sheets are separate printables (prints/prints.js), which choose the kind.
export const choose = kind => { opt.kind = kind; };
export const artPicks = () => picks('art', 'Pictures', [['line', 'Outlines to color in'], ['color', 'In color']], opt.art);
export function printing() {
  const {esc} = H, ks = kids(), now = today(), who = ks.some(k => k.id === opt.who) ? opt.who : 'all', list = ks.filter(k => who === 'all' || k.id === who), all = opt.kind === 'day' && when === ALL, days = all ? [...Array(7)].map((_, i) => L.plus(now, i)) : [L.plus(now, when)], count = list.length * (opt.kind === 'day' ? days.length : 1), mon = L.plus(L.monday(), week === 'next' ? 7 : 0);
  return `<div class="shpage"><form class="shopts">
  ${opt.kind === 'day' ? picks('when', 'Day', [[0, 'Today'], [1, 'Tomorrow'], [2, L.label(L.plus(now, 2), {weekday: 'long'})], [ALL, 'Next 7 days']], when) + (all ? `<p class="none">A sheet for each day, from ${short(now)} to ${short(days[6])}. To see every day on one page, use the weekly chore sheet instead.</p>` : '') : picks('week', 'Week', [['this', 'This week'], ['next', 'Next week'], ['blank', 'Reusable, no dates']], week)}
  ${ks.length > 1 ? picks('who', 'Who', [['all', ks.length > 2 ? 'Everyone' : 'Both'], ...ks.map(k => [k.id, k.name])], who) : ''}
  ${artPicks()}
  <div><button type="button" class="btn" id="shprint" data-a="print">Print ${count === 1 ? 'the sheet' : `${count} sheets`}</button></div>
  <details><summary>Fitting an 8 x 10 frame</summary><ol><li>Load Letter paper.</li><li>In the print window, open <b>More settings</b>. Set the scale to <b>100%</b> or <b>Default</b>, not "Fit to page". Turn two-sided printing off.</li><li>Print, then cut along the two dashed lines.</li></ol><p>The bar printed below the cut line should measure 4 inches. If it does not, the scale is off. On a reusable sheet, write on the frame's clear cover with a dry-erase marker after testing a corner.</p></details></form>
  <div class="shviews">${list.flatMap(k => (opt.kind === 'day' ? days : ['']).map((day, i) => { const id = all ? `${k.id}-${day}` : k.id, name = esc(k.name) + (all ? `, ${long(day)}` : '');
    return `<div class="shview"><h2>${name}</h2><div class="shfit">${day ? daily(k, day) : weekly(k, mon, week === 'blank')}</div><p class="shfull" role="status" hidden>There are more chores than fit on one sheet. Remove a few, or move some to other days.</p>
  <div class="quick">${day ? `${i ? '' : `<button class="btn alt" id="shidea-${esc(k.id)}" data-a="shidea" data-k="${esc(k.id)}" aria-label="Different ${all ? 'activities' : 'activity'} for ${esc(k.name)}">Different ${all ? 'activities' : 'activity'}</button>`}${easier(k, day, id)}` : ''}${i ? '' : `<label class="shstyle">Style<select id="shstyle-${esc(k.id)}" data-c="shstyle" data-k="${esc(k.id)}" aria-label="Style for ${esc(k.name)}"><option value="pics" ${styleOf(k) === 'pics' ? 'selected' : ''}>Big pictures</option><option value="words" ${styleOf(k) === 'words' ? 'selected' : ''}>More words</option></select></label>`}</div></div>`; })).join('')}</div></div>`;
}
// Makes the chores as large as the page allows, then scales the preview to the screen and copies it to the paper.
function fit() { const all = document.querySelectorAll('.shfit'); if (!all.length) return;
  all.forEach(f => { const s = f.firstElementChild, size = two => { let k = 1.2; s.classList.toggle('two', two); do s.style.setProperty('--k', k); while (s.scrollHeight > s.clientHeight + 1 && (k = Math.round(k * 100 - 4) / 100) >= .52); return k; };
    s.style.transform = 'none'; let k = size(false); if (k < .9 && s.matches('.words:not(.week)')) { const two = size(true); k = two > k ? two : size(false); } // a long list may read better in two columns
    f.parentElement.querySelector('.shfull').hidden = k >= .52; s.style.transform = `scale(${f.clientWidth / s.offsetWidth})`; });
  H.paper([...all].map(f => `<div class="ppage">${f.innerHTML}<p class="pcut">✂ Cut along the dashed lines for an 8 x 10 frame.</p><p class="pbar">4 inches at 100% scale</p></div>`).join('')); }
let fonts;
export function after() { if (!$('.shfit')) return; fit(); fonts ||= Promise.all(['600 20px "Baloo 2"', '800 20px "Baloo 2"', '400 20px Andika', '700 20px Andika'].map(f => document.fonts.load(f))).then(fit, () => {}); }
addEventListener('resize', () => { if ($('.shfit')) fit(); });

/* ---------- Enter Points: checking off what the paper shows ---------- */
let entry = 'day', eday = '', asOf = '';
const first = () => L.plus(L.monday(), -7); // last week stays open, for a sheet that is entered late
const dayOf = () => { const t = today(); if (asOf !== t) { asOf = t; eday = t; } return eday; };
export function ticks() {
  const {esc} = H, ks = kids(), now = today(), day = dayOf(), mon = L.monday(day), wk = entry === 'week';
  const back = wk ? mon > first() : day > first(), on = wk ? mon < L.monday() : day < now;
  const arrow = (by, d, n, can) => `<button class="charr" id="tk-go${by}" data-a="tkgo" data-by="${by}" aria-label="${n}" aria-disabled="${!can}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  const name = wk ? `${mon === L.monday() ? 'This week' : 'Last week'}, from ${short(mon)}` : `${day === now ? 'Today, ' : day === L.plus(now, -1) ? 'Yesterday, ' : ''}${long(day)}`;
  const cell = (k, c, w, d, txt, label) => { const v = !!w.tick(c, d)?.on; return `<button class="tkbox ${v ? 'on' : ''}" id="tk-${esc(k.id)}-${esc(c.id)}-${d}" data-a="tk" data-k="${esc(k.id)}" data-id="${esc(c.id)}" data-d="${d}" aria-pressed="${v}" ${d > now ? 'disabled' : ''} aria-label="${esc(c.text)}, ${esc(k.name)}, ${label}">${txt}</button>`; };
  const kid = k => { const w = L.week(k.id, mon), cs = L.choresOf(k.id).filter(c => wk ? c.kids[k.id] <= L.plus(mon, 6) : (c.days === 'once' || w.planned(c, day)) && c.kids[k.id] <= day), left = wk ? 0 : cs.filter(c => c.days !== 'once' && !w.tick(c, day)?.on).length;
    const row = c => wk ? `<li class="tkweek"><span class="chi" aria-hidden="true">${esc(c.icon)}</span><b>${esc(c.text)}</b><div class="tkcells">${c.days === 'once' ? cell(k, c, w, on || mon < L.monday() ? L.plus(mon, 6) : now, 'Done this week', 'any day') : L.weekDays(mon).map(d => w.planned(c, d) ? cell(k, c, w, d, DAYS[L.dow(d)], L.label(d, {weekday: 'long'})) : '<span></span>').join('')}</div></li>`
      : `<li><button class="chore ${w.tick(c, day)?.on ? 'on' : ''}" id="tk-${esc(k.id)}-${esc(c.id)}" data-a="tk" data-k="${esc(k.id)}" data-id="${esc(c.id)}" data-d="${day}" aria-pressed="${!!w.tick(c, day)?.on}"><span class="chi" aria-hidden="true">${esc(c.icon)}</span><span class="cht"><b>${esc(c.text)}</b></span><span class="chc" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button></li>`;
    if (L.setOf(k.id).paper) return `<section class="tkkid"><div class="tkhead"><h2>${esc(k.name)}</h2></div><p>${esc(k.name)} uses paper only, so there is nothing to enter.</p><button class="btn alt" data-a="chsetup" data-k="${esc(k.id)}">Change in the chore chart</button></section>`;
    return `<section class="tkkid" style="--t:${themeOf(L.setOf(k.id).theme).main};--ts:${themeOf(L.setOf(k.id).theme).soft}"><div class="tkhead"><h2>${esc(k.name)}</h2>${left > 1 ? `<button class="btn alt" id="tkall-${esc(k.id)}" data-a="tkall" data-k="${esc(k.id)}" aria-label="Mark all of the day's chores done for ${esc(k.name)}">Mark all done</button>` : ''}</div>
    <p class="none">${w.need ? `${w.pts} of ${points(w.need)} ${mon === L.monday() ? 'this' : 'that'} week.${w.won ? ' Goal reached.' : ''}` : 'No weekly goal yet.'}</p>${wk ? '' : easier(k, day)}${L.groupsOf(cs).map(([n, l]) => `<div class="chgroup"><h3>${n}</h3><ul>${l.map(row).join('')}</ul></div>`).join('') || '<p class="none">No chores for this day.</p>'}</section>`; };
  return `<div class="tkpage"><div class="tkbar" style="--t:var(--main)"><div class="chwho" role="group" aria-label="Enter points for">${[['day', 'One day'], ['week', 'Whole week']].map(([v, n]) => `<button id="tkm-${v}" data-a="tkmode" data-m="${v}" aria-pressed="${entry === v}">${n}</button>`).join('')}</div><div class="tkday">${arrow(-1, 'M15 6l-6 6 6 6', wk ? 'Week before' : 'Day before', back)}<b role="status">${name}</b>${arrow(1, 'M9 6l6 6-6 6', wk ? 'Week after' : 'Day after', on)}</div></div>
  <p class="none">Tap each chore that is checked off on the paper chart. The points add up from that, and it saves by itself. This is optional: skip a day, or choose <b>Paper only</b> in the chore chart.</p><div class="tkkids">${ks.map(kid).join('')}</div></div>`;
}

export const ACT = {
  shidea: d => { other[d.k] = (other[d.k] || 0) + 1; H.render(); },
  tkmode: d => { dayOf(); entry = d.m; H.render(); },
  tkgo: d => { const wk = entry === 'week', now = today(), to = L.plus(dayOf(), d.by * (wk ? 7 : 1)); if (wk ? L.monday(to) < first() || L.monday(to) > L.monday() : to < first() || to > now) return; eday = to > now ? now : to; H.render(); },
  tk: d => { const c = L.choresOf(d.k).find(c => c.id === d.id); if (!c) return; const on = !L.week(d.k, L.monday(d.d)).tick(c, d.d)?.on; L.toggle(d.k, c, d.d, on); $('#live').textContent = `${c.text}: ${on ? 'done' : 'not done'}.`; },
  tkall: d => { const day = dayOf(), w = L.week(d.k, L.monday(day)); w.plans[day].filter(c => !w.tick(c, day)?.on).forEach(c => L.toggle(d.k, c, day, true)); $('#live').textContent = 'All done.'; },
};
export const CHG = {
  sheet: e => { const n = e.dataset.n; if (n === 'when') when = +e.value; else if (n === 'week') week = e.value; else return keep({[n]: e.value}); H.render(); },
  shstyle: e => L.saveSet(e.dataset.k, {sheet: e.value}),
};
