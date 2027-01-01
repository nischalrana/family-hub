/* Printables: the one place on the Parents tab to find, preview and print every sheet.
   Chore sheets are drawn by chores/sheets.js, helper sheets and cards by chores/care.js, and the family week by plan/plan.js.
   The activity sheet maker is in activity.js, with its puzzles in puzzles.js. The rest are here. Kids' sheets fit an 8 x 10 inch frame (.sheet) and parents' pages fill Letter paper (.wsheet).
   To add a sheet: add it to SHEETS and GROUPS, draw a small picture for it in THUMB, give it a function in PAPER or VIEW, and mark() its page so a saved PDF gets its own name (file.js).
   A child's page is always about that child alone, so brothers and sisters are never compared. */
import {store, kids, settings, progress, today, demo} from '../shared/store.js';
import {GAMES, fullName} from '../shared/games.js';
import {timeOf, total, say} from '../shared/screen.js';
import {standings} from '../math/challenge.js';
import {SKILLS, openRatings, standing, listed} from '../math/skills.js';
import * as reading from '../reading/logic.js';
import {LEVELS, STORIES} from '../reading/stories.js';
import {STARS as MEMORY} from '../memory/logic.js';
import * as L from '../chores/logic.js';
import * as sheets from '../chores/sheets.js';
import * as care from '../chores/care.js';
import * as plan from '../plan/plan.js';
import * as E from '../plan/events.js';
import {todoGroups, month, mins} from './lists.js';
import * as activity from './activity.js';
import {foot} from './foot.js';
import {mark} from './file.js';

let H; export const setUp = h => { H = h; activity.setUp({...h, sheet: id => { now = id; h.show(); }}); };
const FRAME = '8 x 10 frame', PAGE = 'Full page';
const SHEETS = {
  activity: ['Activity sheets', 'A new mix of puzzles every time', FRAME], // it has the banner, not a card
  day: ['Daily chore sheet', 'One day on a page. Print one, or the next 7 days', FRAME], week: ['Weekly chore sheet', 'Dated, or reusable with no dates', FRAME],
  chart: ['Write-in chore chart', 'Empty rows to fill in by hand', FRAME], log: ['Reading log', 'Books and stories, with stars to color', FRAME],
  first: ['First, then card', 'What happens now and what comes next', FRAME], steps: ['Step card', 'The small steps of one chore, in pictures', FRAME],
  plan: ['Family week', 'Appointments, to-dos and the kids at a glance', PAGE], month: ['Month calendar', 'Family dates and activities for one month', PAGE], todo: ['To-do list', 'What is still open, with room to add more', PAGE],
  report: ['Progress report', "One child's games, math skills and chores", PAGE], screen: ['Screen time', "One child's week, by day and by game", PAGE],
  helper: ['Helper sheet', 'For a sitter or grandparent', FRAME], qr: ['QR code for this hub', 'Scan it to open the hub on another device', PAGE], share: ['Free trial code', 'For another family to set up their own hub', PAGE],
};
const GROUPS = [['For the kids', ['day', 'week', 'chart', 'log', 'first', 'steps']], ['For parents', ['plan', 'month', 'todo', 'report', 'screen']], [demo.on ? 'For helpers' : 'For helpers, devices and friends', ['helper', 'qr', 'share']]];
// The two codes belong to the family's own hub, so a demo or trial leaves them out.
const has = id => !demo.on || !['qr', 'share'].includes(id);

/* ---------- which sheet and what is on it ---------- */
let now = '', who = 'all', week = 'this', by = 0, person = '', whose = '', secret = false, weekly = true;
export function pick(id, kid) { now = Object.hasOwn(SHEETS, id) && has(id) ? id : ''; if (kid) who = kid; if (now === 'activity') activity.open(kid); if (now === 'day' || now === 'week') sheets.choose(now); if (['helper', 'first', 'steps'].includes(now)) care.choose(now); }
// Older names for these pages, still used by buttons elsewhere in the hub.
const OLD = {sheets: 'day', care: 'helper'};
export function route(tab) { if (OLD[tab]) { pick(OLD[tab]); return 'prints'; } if (tab === 'prints') pick(''); return tab; }

/* ---------- pieces of paper ---------- */
const date = (d, o = {month: 'short', day: 'numeric'}) => L.label(d, o), long = d => date(d, {month: 'long', day: 'numeric'});
const lines = n => '<i class="prline"></i>'.repeat(n), part = (h, x, cls = '') => `<section class="${cls}"><h3>${h}</h3>${x}</section>`;
const page = (cls, label, title, sub, inside, side = 'For parents', who = '', on = '') => `<article class="wsheet ${cls}" ${mark(SHEETS[now][0], who, on)} aria-label="${H.esc(label)}"><header><div><h2>${H.esc(title)}</h2><p>${sub}</p></div><p class="wfor">${side}<br><small>Printed ${date(today())}</small></p></header>${inside}${foot()}</article>`;
const pct = (r, t) => `${Math.round(100 * (r || 0) / t)}%`, DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const table = (cls, head, rows) => `<table class="prtab ${cls}"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r.cls ? ` class="${r.cls}"` : ''}>${r.cells.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;

export const ENOUGH = 10; // answers before a percentage means anything
const right = c => c.total >= ENOUGH ? `, ${pct(c.right, c.total)} right on first try` : '';
const FAR = {
  math: (k, p) => p.c.total && `${p.c.total} ${p.c.total === 1 ? 'question' : 'questions'}${right(p.c)}, ${p.c.quests || 0} battles won`,
  piano: (k, p) => p.best.stars && `${p.best.stars} stars`,
  // The two games in Grumble's Tower count once they are open: after a win in the hard game.
  chess: (k, p) => H.stars('chess', k.id) && `${H.stars('chess', k.id)} of ${p.best['lv.4-5'] > 1 ? 93 : 87} stars`,
  world: (k, p) => p.c.total && `${H.countries(k.id)} of 195 countries found${H.capitals(k.id) ? `, ${H.capitals(k.id)} of 187 capitals` : ''}${right(p.c)}`,
  checkers: k => H.stars('checkers', k.id) && `${H.stars('checkers', k.id)} of ${H.frogs} stars`,
  mancala: k => H.stars('mancala', k.id) && `${H.stars('mancala', k.id)} of 72 stars`,
  reading: (k, p) => Object.keys(p.map).length && `${Object.keys(p.map).length} of ${STORIES.length} stories, now on level ${reading.levelOf(k.id)} (${LEVELS[reading.levelOf(k.id) - 1].name})`,
  memory: k => H.stars('memory', k.id) && `${H.stars('memory', k.id)} of ${MEMORY} stars`,
};
export const far = (k, id) => FAR[id]?.(k, progress(id, k.id)) || '';
function report(k) {
  const {esc} = H, off = L.setOf(k.id).off, time = timeOf(k.id), last7 = [...Array(7)].map((_, i) => L.plus(today(), -i)), p = progress('math', k.id), saved = {};
  for (const s in p.skills) if (p.skills[s].rate) saved[s] = p.skills[s].rate;
  const at = openRatings(saved, k.start), games = GAMES.filter(g => far(k, g.id) || total(time, last7, g.id)).map(g => ({cells: [fullName(g), far(k, g.id) || 'Opened, nothing finished yet', say(total(time, last7, g.id))]}));
  const skill = s => { const S = SKILLS[s], x = p.skills[s], is = standing(s, at, x?.t), hard = x && x.t >= ENOUGH && x.r / x.t < .6; return {cells: [S.n, `<span class="prlv" role="img" aria-label="${is.label}">${is.boxes.map(b => `<i class="${b}"></i>`).join('')}</span>`, {done: 'Finished, with some review', now: is.level, new: `Not checked yet${is.level ? `. Starts at: ${is.level}` : ''}`, later: 'Opens later'}[is.is], !x?.t ? 'New' : x.t < ENOUGH ? `${x.t} answered` : `${pct(x.r, x.t)} of ${x.t}${hard ? '<br><b>Needs help</b>' : ''}`]}; };
  const set = L.setOf(k.id), w = L.week(k.id), before = L.weeksOf(k.id).filter(m => m < L.monday()).slice(0, 4).map(m => L.week(k.id, m)).filter(x => x.need);
  const chores = set.paper ? `<p>${esc(k.name)}'s chores are kept on paper only.</p>` : !w.need && !before.length ? '<p>No chores yet.</p>' : `<p>${w.need ? `This week so far: <b>${w.pts} of ${w.need} points</b>${w.won ? ', goal reached' : ''}.` : ''}</p>${before.length ? `<ul class="prweeks">${before.map(x => `<li><b>Week of ${date(x.week)}</b> ${x.pts} of ${x.need} points${x.won ? ', goal reached' : ''}</li>`).join('')}</ul>` : ''}`;
  return page('prreport', `Progress report for ${k.name}`, k.name, `Progress report, ${date(today(), {month: 'long', day: 'numeric', year: 'numeric'})}`, `
  ${part('Chores', chores)}
  ${part('Games and lessons', games.length ? table('prgames', ['Game', 'So far', 'Last 7 days'], games) : '<p>No games played yet.</p>')}
  ${off.includes('math') || !p.c.total ? '' : part('Math skills', table('prskills', ['Skill', 'Level', 'Working on', 'Right on first try'], [...listed(at).map(skill), ...standings(progress('challenge', k.id).skills).map(x => ({cells: [`Challenge: ${x.n.toLowerCase()}`, `<span class="prlv" role="img" aria-label="Level ${x.lv} of 4">${x.boxes.map(b => `<i class="${b}"></i>`).join('')}</span>`, x.level || 'Finished', x.t < ENOUGH ? `${x.t} answered` : `${pct(x.r, x.t)} of ${x.t}`]}))]) + '<p><small>Filled boxes are finished levels. The outlined box is the level now.</small></p>')}
  <div class="prtwo">${part('What is going well', lines(20))}${part('What to help with next', lines(20))}</div>`, undefined, k.name);
}
function screenTime(k) {
  const mon = L.plus(L.monday(), week === 'last' ? -7 : 0), days = L.weekDays(mon), t = timeOf(k.id), s = settings(), sums = days.map(d => total(t, [d])), top = Math.max(600, ...sums);
  const row = (n, g) => ({cells: [n, ...days.map(d => mins(total(t, [d], g))), `<b>${mins(total(t, days, g))}</b>`]}), played = GAMES.filter(g => total(t, days, g.id)), limits = GAMES.filter(g => s[g.limit]);
  return page('prscreen', `Screen time for ${k.name}`, k.name, `Screen time, ${long(mon)} to ${long(days[6])}`, `
  <p class="prbig"><b>${say(total(t, days))}</b> in the hub's games ${week === 'last' ? 'last week' : 'this week so far'}</p>
  <div class="prbars" aria-hidden="true">${sums.map((n, i) => `<div><span>${mins(n)}</span><i style="height:${(1.3 * n / top).toFixed(3)}in"></i>${DAYS[L.dow(days[i])]}</div>`).join('')}</div>
  ${part('Minutes by game', table('prmins', ['Game', ...days.map(d => `${DAYS[L.dow(d)]}<small>${+d.slice(8)}</small>`), 'Week'], [...played.map(g => row(g.name, g.id)), {...row('All games'), cls: 'prsum'}, ...['TV', 'Tablet or phone', 'Other'].map(n => ({cells: [n, ...Array(8).fill('')], cls: 'prhand'}))]))}
  <p><small>The hub counts only its own games, after a name is picked. Use the empty rows to write in other screens.</small></p>
  ${limits.length ? part('Daily limits', `<p>${limits.map(g => `${g.name}: ${s[g.limit]} minutes`).join(' · ')}</p>`) : ''}
  ${part('Our plan for next week', lines(20), 'prgrow')}`, undefined, k.name, `week of ${date(mon)}`);
}
const folk = () => [...new Set([...settings().grownups, ...kids().map(k => k.name)])];
function todo() {
  const {esc} = H, name = folk().includes(person) ? person : '', most = 36; let left = most;
  const groups = todoGroups(store.all('todo'), name, today()), all = groups.reduce((n, g) => n + g[1].length, 0), shown = groups.map(([n, l]) => { const s = l.slice(0, left); left -= s.length; return [n, s]; }).filter(g => g[1].length);
  const row = t => `<li><i class="wbox"></i><span>${esc(t.text)}</span><small>${[!name && t.who, t.type, t.due && date(t.due, {weekday: 'short', month: 'short', day: 'numeric'})].filter(Boolean).map(esc).join(' · ')}</small></li>`;
  return page('prtodo', 'To-do list', name ? `${name}'s to-dos` : 'To-dos', long(today()), `
  ${shown.map(([n, l]) => part(n, `<ul>${l.map(row).join('')}</ul>`)).join('') || '<p>Nothing is waiting.</p>'}${all > most ? `<p>and ${all - most} more in the hub</p>` : ''}
  ${part('Add your own', '<p class="prown"><i class="wbox"></i></p>'.repeat(30), 'prgrow')}`, '', name);
}
function calendar() {
  const {esc} = H, m = month(today(), by), kid = kids().find(k => k.id === whose), most = m.weeks.length > 5 ? 4 : 5, name = id => kids().find(k => k.id === id)?.name;
  const on = d => (kid ? E.forKid(kid.id, d) : E.on(d).filter(e => secret || !e.secret)).filter(e => (weekly || e.repeat !== 'week') && !E.quiet(e, d));
  const inMonth = m.weeks.flat().filter(d => d.slice(0, 7) === m.id), going = E.all().filter(e => inMonth.some(d => E.quiet(e, d) && E.isOn(e, d) && (kid ? E.forKid(kid.id, d).some(x => x.id === e.id) : secret || !e.secret)));
  const item = e => { const w = kid ? '' : [...e.kids.map(name), ...e.folks].filter(Boolean).join(', '); return `<li class="k-${e.kind}">${e.time ? `${esc(E.clock(e.time))} ` : ''}<b>${esc(e.text)}</b>${w ? ` ${esc(w)}` : ''}</li>`; };
  const cell = d => { if (d.slice(0, 7) !== m.id) return '<td class="prout"></td>'; const l = on(d), cut = l.length > most ? most - 1 : most; return `<td><b class="prday">${+d.slice(8)}</b><ul>${l.slice(0, cut).map(item).join('')}</ul>${l.length > cut ? `<small>and ${l.length - cut} more</small>` : ''}</td>`; };
  return page(`prmonth w${m.weeks.length}${going.length ? ' going' : ''}`, 'Month calendar', date(m.id + '-01', {month: 'long', year: 'numeric'}), kid ? `${esc(kid.name)}'s plans` : 'Our family', `${going.length ? `<p class="prgoing"><b>Going on:</b> ${going.map(e => `${esc(e.text)} (${date(e.date)} to ${date(e.to)})`).join(', ')}</p>` : ''}<table><thead><tr>${m.weeks[0].map(d => `<th scope="col">${DAYS[L.dow(d)]}</th>`).join('')}</tr></thead><tbody>${m.weeks.map(w => `<tr>${w.map(cell).join('')}</tr>`).join('')}</tbody></table>`, secret && !kid ? 'For parents' : '', kid?.name, date(m.id + '-01', {month: 'long', year: 'numeric'}));
}
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.600.900-4.800 4.600 1.200 6.700L12 17.600l-5.900 3.200 1.200-6.700-4.800-4.600 6.600-.900z" fill="#fff" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>';
function log(k) { const pics = sheets.styleOf(k) === 'pics';
  return sheets.shell(k, SHEETS.log[0], '', `prlog ${pics ? 'pics' : 'words'}`, `${sheets.top(k, 'My reading log', L.setOf(k.id).label)}
  <table><thead><tr><th scope="col">Day</th><th scope="col">${pics ? 'What we read' : 'Book or story'}</th>${pics ? '' : '<th scope="col">Pages</th>'}<th scope="col">Color a star</th></tr></thead><tbody>${`<tr><td></td><td></td>${pics ? '' : '<td></td>'}<td>${STAR}</td></tr>`.repeat(pics ? 8 : 12)}</tbody></table>
  <section class="pfun"><h3>${pics ? 'Draw the best part' : 'My favorite, and why'}</h3></section>`, `<p class="pline"><b>When this page is full, we will:</b> <u></u></p>`); }
function chart(k) { const pics = sheets.styleOf(k) === 'pics', days = L.weekDays(L.monday());
  return sheets.shell(k, SHEETS.chart[0], '', `week prchart ${pics ? 'pics' : 'words'}`, `${sheets.top(k, 'My chores', L.setOf(k.id).label)}
  <p class="pline"><b>Week of</b> <u></u> <b>My goal is</b> <u></u> <b>boxes</b></p>
  <div class="plist"><table><thead><tr><td></td>${days.map(d => `<th scope="col">${DAYS[L.dow(d)]}</th>`).join('')}</tr></thead><tbody>${`<tr><th scope="row"><u></u></th>${'<td><span class="pbox"></span></td>'.repeat(7)}</tr>`.repeat(pics ? 7 : 10)}</tbody></table></div>
  <p class="pline"><b>I am working toward:</b> <u></u></p>
  <section class="pfun"><h3>Something I am proud of this week</h3></section>`, `<p class="pline"><b>From a grown-up:</b> <u></u></p>`); }
const code = () => page('prcode', 'QR code for this hub', H.name(), 'Scan to open our hub', '<div class="prqr"></div><ol><li>Point a phone or tablet camera at the code.</li><li>Tap the link that appears.</li><li>The first time on a device, a grown-up signs in.</li></ol><p><small>This code only opens the page. It holds no family data.</small></p>', '');

/* ---------- the screen ---------- */
const picks = (name, title, list, on) => `<fieldset><legend>${title}</legend><div class="picks">${list.map(([v, n], i) => `<label class="pick"><input type="radio" id="pr-${name}-${i}" name="pr-${name}" value="${H.esc(v)}" data-c="print" data-n="${name}" ${String(on) === String(v) ? 'checked' : ''}><span class="tag plain">${H.esc(n)}</span></label>`).join('')}</div></fieldset>`;
const option = (name, n, on) => `<label class="plopt"><input type="checkbox" id="pr-${name}" data-c="print" data-n="${name}" ${on ? 'checked' : ''}>${n}</label>`;
const NONAME = {id: '', name: ''};
// Each gives the choices for a sheet and the pages to print, as [heading above the preview, page].
function each(draw, more = '', extra = []) { const ks = kids(), all = [...ks, ...extra], one = all.find(k => (k.id || 'none') === who), list = one ? [one] : ks.length ? ks : extra;
  return {more: `${all.length > 1 ? picks('who', 'Who', [...(ks.length > 1 ? [['all', ks.length > 2 ? 'Everyone' : 'Both']] : []), ...all.map(k => [k.id || 'none', k.name || 'No name'])], one ? who : ks.length > 1 ? 'all' : list[0].id || 'none') : ''}${more}`, pages: list.map(k => [k.name || 'No name', draw(k)])}; }
const VIEW = {
  chart: () => each(chart, sheets.artPicks(), [NONAME]), log: () => each(log, sheets.artPicks()),
  report: () => each(report), screen: () => each(screenTime, picks('week', 'Week', [['this', 'This week'], ['last', 'Last week']], week)),
  todo: () => ({more: folk().length > 1 ? picks('person', 'Whose', [['', "Everyone's"], ...folk().map(n => [n, n])], folk().includes(person) ? person : '') : '', pages: [['', todo()]]}),
  month: () => ({more: `${picks('by', 'Month', [0, 1, 2].map(n => [n, date(month(today(), n).id + '-01', {month: 'long'})]), by)}${kids().length ? picks('whose', 'Whose plans', [['', 'Whole family'], ...kids().map(k => [k.id, k.name])], kids().some(k => k.id === whose) ? whose : '') : ''}${option('weekly', 'Weekly activities', weekly)}${kids().some(k => k.id === whose) ? '' : option('secret', 'Parents-only events', secret)}${settings().cal ? '<p class="none">Shows what is in the hub\'s Family week, not your linked calendar.</p>' : ''}<div><button type="button" class="btn alt" data-a="tab" data-t="plan">Add or change dates</button></div>`, pages: [['', calendar()]]}),
  qr: () => ({more: '', pages: [['', code()]]}),
};
function own() { const {more, pages} = VIEW[now](), frame = SHEETS[now][2] === FRAME;
  if (!pages.length) return '<p>Add a player first, under <b>Players and limits</b>.</p>';
  return `<div class="shpage"><form class="shopts">${more}<div><button type="button" class="btn" id="prprint" data-a="print">Print${pages.length > 1 ? ` ${pages.length} pages` : ''}</button></div><p class="none">Use Letter paper at 100% scale.${frame ? ' Then cut along the dashed lines for an 8 x 10 frame.' : ''}</p></form>
  <div class="shviews">${pages.map(([h, p]) => `<div class="shview">${h && pages.length > 1 ? `<h2>${H.esc(h)}</h2>` : ''}<div class="${frame ? 'shfit' : 'wfit'}">${p}</div><p class="${frame ? 'shfull' : 'wfull'}" role="status" hidden>There is more here than fits on one page.</p></div>`).join('')}</div></div>`; }
const inside = () => now === 'activity' ? activity.screen() : now === 'day' || now === 'week' ? sheets.printing() : ['helper', 'first', 'steps'].includes(now) ? care.screen() : now === 'plan' ? `<div class="prplan">${plan.printing()}</div>` : own();
// The same words as on the website's Free sheets page. On screen only.
const TIP = `<aside class="prtip" aria-labelledby="prtiph"><b>Tip</b><h2 id="prtiph">Printing a lot? Try a laser printer</h2><p>You don’t have to, but we recommend one with Wi‑Fi to make the best use of these sheets. A black-and-white laser is plenty, and you can print from your phone or Chromebook.</p><p>Toner doesn’t dry out between uses, and each page usually costs less than with ink cartridges.</p></aside>`;
export function view() {
  if (!now) return `<div class="prall">${activity.banner()}<p>Tap a sheet to see it, make changes and print.</p>${GROUPS.map(([g, l]) => `<section><h2>${g}</h2><div class="prcards">${l.filter(has).map(id => `<button class="prcard" id="prc-${id}" ${id === 'share' ? 'data-a="tab" data-t="share"' : `data-a="sheet" data-s="${id}"`}>${thumb(id)}<span><b>${SHEETS[id][0]}</b>${SHEETS[id][1]}<small>${SHEETS[id][2]}</small></span></button>`).join('')}</div></section>`).join('')}${TIP}</div>`;
  return `<div class="prhead"><button class="btn alt" id="prback" data-a="sheet" data-s="">‹ All printables</button><h2>${SHEETS[now][0]}</h2></div>${inside()}`;
}
// Small drawings of the pages, so a sheet can be found by its shape.
const bar = (x, y, w, c = '#b9c7d3', h = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.500" fill="${c}"/>`, sq = (x, y, s = 5, f = '#fff') => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="1.200" fill="${f}" stroke="#1c6fa8" stroke-width="1.200"/>`, many = (n, f) => [...Array(n)].map((_, i) => f(i)).join('');
const grid = (rows, line) => many(rows, i => (line ? bar(7, 23 + i * 8, 13) : '<path d="M7 ' + (26 + i * 8) + 'h13" stroke="#8b98a6"/>') + many(4, j => sq(24 + j * 7, 22 + i * 8, 4.500))), face = (y, c) => `<rect x="9" y="${y}" width="38" height="20" rx="4" fill="#fff" stroke="${c}" stroke-width="1.800"/><circle cx="28" cy="${y + 10}" r="5" fill="${c}"/>`;
const THUMB = {
  day: () => many(5, i => sq(7, 21 + i * 9) + bar(16, 22 + i * 9, 24 - i % 2 * 6)) + '<circle cx="45" cy="60" r="4" fill="#ffc72c"/>', week: () => grid(5, true), chart: () => grid(5, false),
  log: () => many(5, i => `<path d="M7 ${27 + i * 8}h28" stroke="#8b98a6"/><circle cx="44" cy="${25 + i * 8}" r="2.800" fill="#ffc72c"/>`), first: () => face(19, '#1c6fa8') + face(43, '#27a35a'), steps: () => many(4, i => `<circle cx="11" cy="${24 + i * 11}" r="3.500" fill="#1c6fa8"/>` + bar(19, 22 + i * 11, 27, undefined, 4)),
  plan: () => many(6, i => bar(7, 21 + i * 7.500, 22, i % 3 === 1 ? '#c22f3d' : undefined)) + '<path d="M33 20v44" stroke="#8b98a6"/>' + many(4, i => sq(36, 21 + i * 8, 4) + bar(42, 22 + i * 8, 7)), month: () => many(5, i => many(6, j => `<rect x="${7 + j * 7}" y="${20 + i * 9}" width="7" height="9" fill="${(i * 6 + j) % 7 === 3 ? '#d9e9f8' : '#fff'}" stroke="#8b98a6" stroke-width=".7"/>`)),
  todo: () => many(5, i => sq(7, 21 + i * 9, 5, i < 2 ? '#27a35a' : '#fff') + bar(16, 22 + i * 9, 30 - i * 3)), report: () => many(5, i => bar(7, 21 + i * 9, 12) + many(4, j => `<rect x="${23 + j * 7}" y="${20 + i * 9}" width="5.500" height="5" rx="1" fill="${j < 4 - i % 3 ? '#27a35a' : '#dde6ee'}"/>`)), screen: () => many(6, i => { const h = [14, 26, 10, 32, 20, 38][i]; return `<rect x="${8 + i * 7}" y="${62 - h}" width="5" height="${h}" rx="1" fill="#1c6fa8"/>`; }),
  helper: () => bar(7, 21, 20, '#1c6fa8') + bar(7, 27, 40) + bar(7, 32, 34) + bar(7, 41, 24, '#1c6fa8') + bar(7, 47, 40) + bar(7, 56, 18, '#1c6fa8') + bar(7, 62, 30), qr: () => '<path fill="#1f3a56" d="M12 26h12v12H12zM32 26h12v12H32zM12 46h12v12H12zM32 46h5v5h-5zM39 53h5v5h-5zM26 40h4v4h-4z"/>',
};
THUMB.share = () => THUMB.qr().replace('#1f3a56', '#6a3fb0');
const thumb = id => `<svg viewBox="0 0 56 72" aria-hidden="true"><rect x="1" y="1" width="54" height="70" rx="4" fill="#fff" stroke="#c4ced8" stroke-width="1.500"/>${bar(7, 8, 22, '#1f3a56', 5)}${THUMB[id]()}</svg>`;

// Fits every page to the paper. The code is drawn first, because its library loads only when it is needed.
export async function after() { sheets.after(); plan.after(); const q = document.querySelector('.prqr'); if (q) { q.innerHTML = await H.qr(); plan.after(); } }
export const ACT = {...activity.ACT, sheet: d => { pick(d.s, d.k); H.show(); }};
export const CHG = {...activity.CHG, print: e => { const v = e.value, on = e.checked; ({who: () => { who = v; }, week: () => { week = v; }, by: () => { by = +v; }, person: () => { person = v; }, whose: () => { whose = v; }, secret: () => { secret = on; }, weekly: () => { weekly = on; }})[e.dataset.n](); H.render(); }};
