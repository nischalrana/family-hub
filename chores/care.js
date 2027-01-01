/* Paper for the people and moments around the chart: a sheet for a helper, a "first, then" card and cards for small steps.
   Helper notes are private family data: care.<kid> {fun, helps, hard, know, first, then} and care.family {calls}. They show only on the Parents tab.
   The red alert box is kept apart, on this device only: see here in shared/store.js. */
import {store, here, kids, today} from '../shared/store.js';
import * as L from './logic.js';
import {themeOf} from './themes.js';
import {changes} from './today.js';
import {foot} from '../prints/foot.js';
import {mark} from '../prints/file.js';

let H; export const setUp = h => { H = h; };
const $ = s => document.querySelector(s);
let kind = 'helper', who = '', when = 0, chore = '';
const NOTES = [['helps', 'What helps me', 'A five-minute warning before we change what we are doing'], ['hard', 'What can be hard, and what to do then', 'Loud places. Offer a quiet corner and wait with me.'], ['know', 'Food, safety and bedtime', 'What I eat, how the evening goes. Put allergies in the red box instead.']];
const FUN = [10, 15, 20, 30, 45, 60]; // minutes of FridgeFort a parent can put on the sheet
const FACES = ['⭐', '🌳', '🍎', '📖', '🧩', '🎨', '🚲', '⚽', '🧸', '🎵', '🛁', '🛏️', '🚗', '🏠', '🎒', '🍽️', '🧥', '🦷'];
const care = id => store.get('care.' + id) || {}, save = (id, p) => store.set('care.' + id, 'care', {...care(id), ...p});
const box = '<span class="pbox"></span>', lines = n => '<u class="pwrite"></u>'.repeat(n);
const sheet = (k, cls, what, on, label, inside) => `<article class="sheet ${cls}" ${mark(what, k.name, on)} style="--t:${themeOf(L.setOf(k.id).theme).main}" aria-label="${H.esc(label)}">${inside}${foot()}</article>`;
const cut = 'There is more here than fits on one sheet. Shorten the notes a little.';
const header = (k, sub) => `<header class="ptop slim"><div><h2>${H.esc(k.name)}</h2><p><b>${H.esc(sub)}</b></p></div></header>`;

// Drawn, not a background colour, so the red band prints even when a browser leaves backgrounds out.
const RED = '<svg class="pared" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path fill="#b3121d" d="M0 0h1v1H0z"/></svg>', WARN = '<svg class="pawarn" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 23 21.500H1z" fill="#fff"/><path d="M12 9v6" stroke="#b3121d" stroke-width="2.600" stroke-linecap="round"/><circle cx="12" cy="18.300" r="1.500" fill="#b3121d"/></svg>';
const FORT = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="12" fill="#ffc72c"/><path d="M14 58V20h8v6h6v-6h8v6h6v-6h8v38z" fill="#1c6fa8"/><path d="M14 38h36v3H14z" fill="#12344f"/><path d="M19 30h3v6h-3zM19 44h3v8h-3z" fill="#fff"/><path d="M32 20V5" stroke="#12344f" stroke-width="2.500"/><path d="M33 5l13 4.500-13 4.500z" fill="#d62839"/></svg>';
const CARE = 'Written by the family. This is not medical advice. In an emergency, call 911.';
const alertBox = c => c.alert || c.alertdo ? `<section class="palert"><h3>${RED}${WARN}<span>${c.alert ? `Alert: ${H.esc(c.alert)}` : 'Alert'}</span></h3>${c.alertdo ? `<p>${H.esc(c.alertdo)}</p>` : ''}<small>${CARE}</small></section>` : '';
const funLine = c => FUN.includes(+c.fun) ? `<p class="fftime">${FORT}<b>I am allowed ${+c.fun} minutes of FridgeFort after chores.</b></p>` : '';

const still = l => l.length ? `<p class="pgoing"><b>Still going on:</b> ${H.esc(l.join(', '))}</p>` : '';
function helper(k) { const {esc} = H, day = L.plus(today(), when), w = L.week(k.id, L.monday(day)), c = care(k.id), calls = (care('family').calls || '').split('\n').map(x => x.trim()).filter(Boolean), cs = w.list(day).filter(x => x.days !== 'once'), {different, usual, going} = changes(k.id, day), events = [...different, ...usual];
  return sheet(k, 'helper', 'Helper sheet', `for ${L.label(day, {month: 'short', day: 'numeric'})}`, `Helper sheet for ${k.name}`, `${header(k, `For my helper, ${L.label(day, {weekday: 'long', month: 'long', day: 'numeric'})}`)}
  ${alertBox(here.get(k.id))}${events.length ? `<section class="pdiff"><h3>Today's plans</h3>${events.map(e => `<p><span class="picon">${e.icon}</span><b>${esc([e.time, e.text].filter(Boolean).join(': '))}</b>${esc([e.where, e.by && `with ${e.by}`].filter(Boolean).join(', '))}</p>`).join('')}</section>` : ''}${still(going)}
  <div class="plist"><h3>My routine</h3>${L.groupsOf(cs).map(([n, l]) => `<section><h4>${n}</h4>${l.map(x => { const s = L.stepsOf(x, k.id); return `<p class="hrow">${box}<span><b>${esc(x.text)}</b>${s.length ? `: ${esc(s.map(y => y.t).join(', '))}` : x.how ? `: ${esc(x.how)}` : ''}</span></p>`; }).join('')}</section>`).join('') || lines(3)}</div>${funLine(c)}
  ${NOTES.map(([f, n]) => `<section class="hnote"><h3>${n}</h3>${c[f] ? `<p>${esc(c[f])}</p>` : lines(2)}</section>`).join('')}
  <section class="hnote"><h3>Who to call</h3>${calls.length ? `<p>${esc(calls.join('\n'))}</p>` : lines(2)}</section>
  <section class="hnote grow"><h3>How it went</h3></section>
  <p class="hback">Please give this sheet back to the family when you leave.</p>`); }

const START = {first: {t: '', i: '⭐'}, then: {t: '', i: '🌳'}};
const part = (k, f) => ({...START[f], ...care(k.id)[f]});
function firstThen(k) { const cell = (f, n) => { const p = part(k, f), c = p.c && L.choresOf(k.id).find(c => c.id === p.c), t = c ? c.text : p.t; return `<section><h2>${n}</h2><div class="cface">${c ? H.face('c-' + c.id, c.icon) : H.esc(t ? p.i : '')}</div><p>${t ? H.esc(t) : '<u class="pwrite"></u>'}</p>${box}</section>`; };
  return sheet(k, 'firstthen', 'First, then card', '', `First, then card for ${k.name}`, `${cell('first', 'First')}<div class="carrow" aria-hidden="true">↓</div>${cell('then', 'Then')}`); }

const withSteps = k => L.choresOf(k.id).filter(c => c.steps?.length);
function stepCard(k) { const l = withSteps(k), c = l.find(c => c.id === chore) || l[0]; if (!c) return '';
  return sheet(k, 'stepcard', 'Step card', c.text, `Step card: ${c.text}`, `<header class="ptop slim"><div><h2>${H.esc(c.text)}</h2><p><b>${H.esc(k.name)}</b></p></div><div class="cface">${H.face('c-' + c.id, c.icon)}</div></header><ol class="csteps n${c.steps.length}">${c.steps.map((s, i) => `<li><span class="cnum">${i + 1}</span><span class="cface">${H.face('s-' + s.id, s.i)}</span><b>${H.esc(s.t)}</b>${box}</li>`).join('')}</ol>${c.how ? `<p class="cdone"><b>All done looks like:</b> ${H.esc(c.how)}</p>` : ''}`); }

const picks = (name, title, list, on) => `<fieldset><legend>${title}</legend><div class="picks">${list.map(([v, n]) => `<label class="pick"><input type="radio" id="ca-${name}-${H.esc(v)}" name="ca-${name}" value="${H.esc(v)}" data-c="care" data-n="${name}" ${String(on) === String(v) ? 'checked' : ''}><span class="tag plain">${H.esc(n)}</span></label>`).join('')}</div></fieldset>`;
export function screen() { const {esc} = H, ks = kids(), k = ks.find(k => k.id === who) || ks[0]; if (!k) return '<p>Add a player first.</p>'; const c = care(k.id), red = here.get(k.id), now = today(), steps = withSteps(k);
  const note = ([f, n, hint]) => `<label>${n}<textarea id="ca-${f}" data-c="carenote" data-k="${esc(k.id)}" data-n="${f}" rows="3" maxlength="400" placeholder="${hint}">${esc(c[f] || '')}</textarea></label>`;
  const choose = (f, n) => { const p = part(k, f), cs = L.choresOf(k.id); return `<fieldset class="caft"><legend>${n}</legend><label>${f === 'first' ? 'Chore, or something else' : 'Something to look forward to, or a chore'}<select id="ca-${f}-c" data-c="careft" data-k="${esc(k.id)}" data-n="${f}" data-p="c"><option value="">Write my own</option>${cs.map(x => `<option value="${esc(x.id)}" ${x.id === p.c ? 'selected' : ''}>${esc(x.text)}</option>`).join('')}</select></label>${cs.some(x => x.id === p.c) ? '' : `<div class="cawrite"><label>Picture<select id="ca-${f}-i" data-c="careft" data-k="${esc(k.id)}" data-n="${f}" data-p="i">${FACES.map(i => `<option ${i === p.i ? 'selected' : ''}>${i}</option>`).join('')}</select></label><label>Words<input id="ca-${f}-t" data-c="careft" data-k="${esc(k.id)}" data-n="${f}" data-p="t" value="${esc(p.t)}" maxlength="40" autocomplete="off" placeholder="${f === 'first' ? 'Shoes on' : 'Play outside'}"></label></div>`}</fieldset>`; };
  const options = kind === 'helper' ? `${picks('when', 'Day', [[0, 'Today'], [1, 'Tomorrow'], [2, L.label(L.plus(now, 2), {weekday: 'long'})]], when)}<p class="none">For a grandparent, sitter or anyone else who helps. It needs no login. There is no need to name a condition. Leave a box empty to get blank lines you can fill in by hand.</p><fieldset class="caalert"><legend>Red alert box</legend><label>Allergy or other alert<input id="ca-alert" data-c="carealert" data-k="${esc(k.id)}" data-n="alert" value="${esc(red.alert || '')}" maxlength="50" autocomplete="off" spellcheck="false" placeholder="Peanut allergy"></label><label>What to do<textarea id="ca-alertdo" data-c="carealert" data-k="${esc(k.id)}" data-n="alertdo" autocomplete="off" spellcheck="false" rows="3" maxlength="250" placeholder="What to avoid, and who to call first">${esc(red.alertdo || '')}</textarea></label><p class="none">It prints at the top. Leave both empty for no box.</p>${red.alert || red.alertdo ? `<p class="cawarn">Check that this is right and up to date before you print. FridgeFort does not check it, and it is not medical advice. In an emergency, call 911.</p>` : ''}<p class="none"><b>This box stays on this device.</b> FridgeFort never sends it anywhere or puts it in a backup. It will not show on your other devices, and clearing the browser erases it.</p></fieldset><label>FridgeFort time after chores<select id="ca-fun" data-c="carenote" data-k="${esc(k.id)}" data-n="fun"><option value="">Leave it off the sheet</option>${FUN.map(m => `<option value="${m}" ${+c.fun === m ? 'selected' : ''}>${m} minutes</option>`).join('')}</select></label>${NOTES.map(note).join('')}<label>Who to call, one on each line<textarea id="ca-calls" data-c="carecalls" rows="3" maxlength="300" placeholder="Name and number">${esc(care('family').calls || '')}</textarea></label><p class="none">The call list is shared by all your children's sheets. Everything outside the red box is saved with your family's data. <button type="button" class="quiet" data-a="tab" data-t="privacy">Where is this kept?</button></p>`
    : kind === 'first' ? `<p class="none">Shows what happens now and what comes next. Slip it in a frame or carry it with you.</p>${choose('first', 'First')}${choose('then', 'Then')}`
    : steps.length ? `<label>Chore<select id="ca-chore" data-c="care" data-n="chore">${steps.map(x => `<option value="${esc(x.id)}" ${x.id === chore ? 'selected' : ''}>${esc(x.text)}</option>`).join('')}</select></label><p class="none">Put it where the chore happens, such as by the wardrobe.</p><div><button type="button" class="btn alt" data-a="chsteps" data-id="${esc((steps.find(x => x.id === chore) || steps[0]).id)}">Change steps and photos</button></div>` : `<p>No chores have small steps yet. In the chore chart, choose <b>Steps</b> beside a chore.</p><div><button type="button" class="btn alt" data-a="chsetup" data-k="${esc(k.id)}">Open the chore chart</button></div>`;
  const view = kind === 'helper' ? helper(k) : kind === 'first' ? firstThen(k) : stepCard(k);
  return `<div class="shpage"><form class="shopts caopts">${ks.length > 1 ? picks('who', 'Who', ks.map(x => [x.id, x.name]), k.id) : ''}${options}${view ? '<div><button type="button" class="btn" id="caprint" data-a="print">Print</button></div><p class="none">Use Letter paper at 100% scale, then cut along the dashed lines for an 8 x 10 frame.</p>' : ''}</form>
  <div class="shviews">${view ? `<div class="shview"><div class="shfit">${view}</div><p class="shfull" role="status" hidden>${cut}</p></div>` : ''}</div></div>`; }
export const choose = k => { kind = k; }; // which one to show, picked in prints/prints.js
export const forget = kid => store.del('care.' + kid);
export const CHG = {
  care: e => { const v = e.value; ({who: () => { who = v; }, when: () => { when = +v; }, chore: () => { chore = v; }})[e.dataset.n](); H.render(); },
  carealert: e => here.set(e.dataset.k, {[e.dataset.n]: e.value.trim()}),
  carenote: e => save(e.dataset.k, {[e.dataset.n]: e.value.trim()}), carecalls: e => save('family', {calls: e.value.trim()}),
  careft: e => { const {k, n, p} = e.dataset; save(k, {[n]: {...part({id: k}, n), [p]: e.value.trim()}}); },
};
