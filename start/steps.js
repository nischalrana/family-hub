/* First steps: a short guide for the grown-up who has just set up a hub.
   The list sits at the top of the Parents tab, the Kids tab has one line that leads back to it, and while a step is open a bar
   at the bottom says what to do and a ring marks where. A step checks itself off when it is really done, or when a grown-up
   says a page looks good. Nothing counts down and nothing is lost by closing it: Your trial brings it back.
   What is done is kept with the trial on this device, under KEY. */
import {demo, local, store} from '../shared/store.js';
import * as E from '../plan/events.js';
import {clean} from '../family/family.js';
import * as offline from './offline.js';

let H; export const setUp = h => { H = h; };
const $ = s => document.querySelector(s), KEY = 'fam:steps';

/* Each step: the page it opens, its name, what the list says, what the bar says, what the bar says once it is done, and where the
   ring goes as [selector, words under it, if they help]. The first selector found on the page is used. ok: words for the button on a step that only needs a look. */
const plan = (n, about, tip) => ({page: 'plan', n, about, tip, did: 'Saved to your week. Add more, or go on.', at: () => { const e = E.all().find(e => !e.time && e.repeat === 'week'); return [...(e ? [['#pl-' + CSS.escape(e.id), 'Tap to add a time']] : []), ['#pladd', 'Tap to add']]; }});
const STEPS = {
  week: plan('Add times to your week', 'When activities start, and who drives.', 'Tap an activity, fill in when it starts and who takes them, then Save.'),
  fill: plan('Add one thing to your week', 'An appointment, a birthday or a practice.', 'Tap Add, say what it is and when, then Save.'),
  chores: {page: 'chores', n: 'Look over the chore chart', about: 'Change the words, points and rewards.', tip: 'Tap Edit on any chore to change it, or keep the chart as it is.', did: 'The chore chart is set.', ok: 'Looks good', at: () => [['[id^=che-]', 'Tap to change a chore'], ['#chcommon', 'Tap to add chores']]},
  games: {page: 'chores', n: 'Check when games open', about: 'Any time or after chores, for each child.', tip: 'Choose when games show on the Kids tab. The names at the top switch child.', did: 'Game times are set.', ok: 'Looks good', at: () => [['#chgames', '']]},
  levels: {page: 'players', n: 'Check the starting levels', about: 'They start near each child\'s grade.', tip: 'Change a level that looks too easy or too hard. The games adjust after that.', did: 'Starting levels are set.', ok: 'Looks good', at: () => [['select[id^="s-"]', '']]},
  print: {page: 'sheets', tab: 'prints', n: 'Print the first chore chart', about: 'For the fridge or an 8 x 10 frame.', tip: 'Tap Print to make a sheet for the fridge. No printer here? Leave it for later.', did: 'One for the fridge.', at: () => [['#shprint', ''], ['#prc-day', 'Tap to open']]},
  backup: {page: 'setup', n: 'Save a backup', about: 'Your way back if this browser is ever cleared.', tip: 'Tap Save a backup, then check that the file is in your downloads.', did: 'Check your downloads for the file, and save a new one now and then.', at: () => [['.set [data-a=backup]', 'Tap to save']]},
  lock: {page: 'lock', n: 'Set a PIN for grown-ups', about: 'It keeps children out of the Parents tab.', tip: 'Choose a PIN or a pattern, then enter it twice. Write down the recovery code it gives you.', did: 'The Parents tab is locked to children.', at: () => [['.lock .kinds', '']]},
};
const FOR = {evenings: 'week', chores: 'chores', learning: 'levels', screens: 'games', together: 'week'};
/* The steps for one family: one for each goal, then the four that suit everyone. */
export function listFor(setup) { const s = clean(setup), acts = s.kids.some(k => k.acts.some(a => a[0])), l = [...s.help.map(h => FOR[h]), 'week', 'print', 'lock', 'backup'];
  return [...new Set(l)].map(id => id === 'week' && !acts ? 'fill' : id); }

const read = () => { let s; try { s = JSON.parse(local.get(KEY)); } catch {} return s && typeof s === 'object' ? {done: {}, now: '', ...s} : null; };
const save = p => local.set(KEY, JSON.stringify({done: {}, now: '', ...read(), ...p}));
const list = () => listFor(demo.now()?.setup), left = (s = read()) => list().filter(id => !s.done[id]);
const mine = () => !!demo.trial();
// The guide is in use: started, not closed, and only in a family's own trial.
export const on = () => { const s = mine() && read(); return !!s && !s.shut; };
export const begin = () => { if (mine() && !read()) save({}); };

/* Did it happen? The setup's own documents carry the time the trial started, so anything saved later was a person. */
const since = kind => { const at = (demo.now()?.at || 0) + 1000; return store.all(kind).some(d => d.u > at); };
const DID = {week: () => since('event'), fill: () => since('event'), chores: () => since('chore'), games: () => since('chset'), levels: () => since('kid'), lock: () => H.locked()};
function notice() { const s = read(), fresh = list().filter(id => !s.done[id] && DID[id]?.()); if (fresh.length) finish(fresh); }
function finish(ids) { const s = read(), now = Date.now(); for (const id of ids) s.done[id] = now; save({done: s.done}); const n = left().length;
  $('#live').textContent = `${ids.map(id => STEPS[id].n).join(', ')}: done. ${n ? `${n} to go.` : 'That was the last one.'}`; if (!n) party(); }
const did = id => { if (on() && !read().done[id]) { finish([id]); H.soon(); } };
export const printed = () => did('print'), backedUp = () => did('backup');

/* ---------- a burst of paper, once ---------- */
export function party() { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; $('#stparty')?.remove(); const b = document.createElement('div'), R = Math.random; b.id = 'stparty'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = [...Array(46)].map((_, i) => `<i style="left:${(R() * 100).toFixed(1)}%;background:${['#e8443a', '#ffc72c', '#35a84a', '#1c6fa8', '#8a5fd0', '#f08ab0'][i % 6]};--x:${(R() * 16 - 8).toFixed(1)}vw;--r:${Math.round(R() * 900 - 450)}deg;animation-delay:${(R() * .7).toFixed(2)}s;animation-duration:${(2 + R() * 1.4).toFixed(2)}s"></i>`).join('');
  document.body.append(b); setTimeout(() => b.remove(), 4500); }

/* ---------- on the page ---------- */
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const count = s => { const l = list(); return [l.length - left(s).length, l.length]; };
const dots = s => `<span class="stbar" aria-hidden="true">${list().map(id => `<i class="${s.done[id] ? 'on' : ''}"></i>`).join('')}</span>`;
/* The list, at the top of the Parents tab. */
export function panel() { if (!on()) return ''; notice(); const s = read(), [n, all] = count(s), next = left(s)[0];
  if (!next) return `<section class="stpanel stfin" aria-labelledby="sthead"><h2 id="sthead" tabindex="-1">You did it. Your hub is all set!</h2>${dots(s)}<p>Hand the device over and let the children explore.</p><div class="quick"><button class="btn" data-a="stkids">Show the Kids tab</button><button class="btn alt" data-a="sthide">Close this</button></div></section>`;
  return `<section class="stpanel" aria-labelledby="sthead"><div class="sttop"><h2 id="sthead" tabindex="-1">${n ? 'Your first steps' : 'Welcome! Let\'s take your first steps'}</h2><span class="stcount">${dots(s)}${n} of ${all} done</span></div>
  <ol>${list().map((id, i) => { const S = STEPS[id], done = !!s.done[id]; return `<li class="${done ? 'done' : id === next ? 'next' : ''}"><button id="st-go-${id}" data-a="stgo" data-id="${id}"><span class="stnum" aria-hidden="true">${done ? TICK : i + 1}</span><span><b>${S.n}</b>${done ? 'Done' : S.about}</span>${id === next ? `<em>${n ? 'Next' : 'Start'}</em>` : '<i aria-hidden="true">›</i>'}</button></li>`; }).join('')}</ol>${offline.note()}
  <button class="quiet" data-a="sthide">Close for now. It stays under Your trial.</button></section>`; }
/* One line on the Kids tab. Children see it too, so it asks nothing of them. */
export function line() { if (!on()) return ''; notice(); const s = read(), [n, all] = count(s); return n === all ? '' : `<div class="addrow stline"><p><b>For grown-ups:</b> first steps, ${n} of ${all} done.</p><button class="btn alt" data-a="stlist">${n ? 'Carry on' : 'Show me'}</button></div>`; }
/* On the Your trial page, for a guide that was closed, finished or never started. */
export const again = () => `<h2>First steps</h2><p>A short guide to setting up your week, chart, PIN and backup.</p><div><button class="btn alt" data-a="stlist">Show first steps</button></div>`;

/* ---------- the bar and the ring, on the pages behind the Parents tab ---------- */
let bar, ring, spot = null, drawn = '';
const make = () => { if (bar) return; bar = document.createElement('section'); bar.id = 'stcoach'; bar.setAttribute('aria-label', 'First steps'); ring = document.createElement('div'); ring.id = 'stspot'; ring.setAttribute('aria-hidden', 'true'); $('#main').after(bar); document.body.append(ring);
  addEventListener('resize', place); if (globalThis.ResizeObserver) new ResizeObserver(place).observe($('#main')); };
function place() { if (!ring) return; const e = spot && $(spot[0]), r = e?.getBoundingClientRect(); ring.hidden = !r?.width; if (ring.hidden) return;
  const w = document.documentElement.clientWidth, x = Math.max(4, r.left - 6), wide = Math.min(w - 4, r.right + 6) - x; ring.style.cssText = `left:${x + scrollX}px;top:${r.top + scrollY - 6}px;width:${wide}px;height:${r.height + 12}px`; ring.firstChild.classList.toggle('right', x > w / 2); }
const find = S => S.at().find(([q]) => $(q)?.getBoundingClientRect().width) || null;
/* Called after every redraw. tab: the open page behind the Parents tab, or '' anywhere else. */
export function after(tab) { const live = on() && !!tab; document.body.classList.toggle('stepping', live); if (!live) { if (bar) { bar.hidden = ring.hidden = true; } spot = null; drawn = ''; delete document.body.dataset.step; return; }
  make(); notice(); const s = read(), ids = list(), id = ids.includes(s.now) ? s.now : '', S = STEPS[id], here = S && (S.tab || S.page) === tab, done = here && !!s.done[id], rest = left(s), [n, all] = count(s), b = (a, t, alt, more = '') => `<button class="btn ${alt ? 'alt' : ''}" data-a="${a}" ${more}>${t}</button>`;
  const go = to => `data-id="${to}"`, next = rest.find(x => ids.indexOf(x) > ids.indexOf(id)) || rest.find(x => x !== id), back = b('stlist', 'All steps', 1);
  const h = !here ? `<div><p class="stof">First steps, ${n} of ${all} done</p></div><div class="quick">${b('stlist', rest.length ? 'Back to first steps' : 'Finish')}</div>`
    : done ? `<span class="stnum">${TICK}</span><div><p class="stof">${n} of ${all} done</p><h2 tabindex="-1">${rest.length ? 'Done!' : 'That was the last one!'}</h2><p>${S.did}</p></div><div class="quick">${next ? b('stgo', `Next: ${STEPS[next].n}`, 0, go(next)) + back : b('stlist', 'Finish')}</div>`
    : `<span class="stnum" aria-hidden="true">${ids.indexOf(id) + 1}</span><div><p class="stof">Step ${ids.indexOf(id) + 1} of ${all}</p><h2 tabindex="-1">${S.n}</h2><p>${S.tip}</p></div><div class="quick">${S.ok ? b('stok', S.ok, 0, go(id)) : ''}${next ? b('stgo', 'Later', 1, go(next)) : ''}${back}</div>`;
  if (h !== drawn) { drawn = h; bar.innerHTML = h; } bar.hidden = false; bar.classList.toggle('done', done); document.body.style.setProperty('--stbar', bar.offsetHeight + 'px'); document.body.dataset.step = here && !done ? id : '';
  spot = here && !done ? find(S) : null; ring.innerHTML = `<b ${spot?.[1] ? '' : 'hidden'}>${spot?.[1] || ''}</b>`; place(); }
// Brings the marked place into view when a step opens, with room for its label and the bar.
function look() { const e = spot && $(spot[0]); if (!e) return; const r = e.getBoundingClientRect(), low = innerHeight - (bar?.offsetHeight || 0) - 20; if (r.top < 110 || r.bottom > low) scrollTo({top: scrollY + r.top - Math.max(110, (low - r.height) / 2), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }

export const ACT = {
  stgo: d => { if (!STEPS[d.id]) return; save({now: d.id}); H.grown(STEPS[d.id].page); requestAnimationFrame(() => { look(); if (bar && !bar.hidden) bar.querySelector('h2')?.focus({preventScroll: true}); }); },
  stok: d => { finish([d.id]); H.render(); bar.querySelector('h2')?.focus({preventScroll: true}); },
  stlist: () => { save({shut: false, now: ''}); H.tab('parents'); $('#sthead')?.focus({preventScroll: true}); },
  sthide: () => { save({shut: true, now: ''}); H.render(); $('#live').textContent = 'First steps closed. It stays under Your trial.'; },
  stkids: () => { save({shut: true, now: ''}); H.tab('kids'); },
};
