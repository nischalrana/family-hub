/* Chore chart rules: what is due, points, weekly goals and rewards. No screens here.

   Saved documents
   chore.<id>            {text, icon, how, pts, when, days: [0-6] or 'once', kids: {<kid>: <date it started>}, steps: [{id, t, i}], at}
   chset.<kid>           {theme, label, goal, rewards, order: [chore ids], sheet: 'pics' or 'words',
                          easy: [chore ids kept on easier days], games: 'show', 'after' or 'hide', off: [games this child does not see], paper: true if nothing is entered, steps: false to leave out small steps}
   img.c-<chore id>, img.s-<step id>   {src} the family's own photos
   chw.<kid>.<monday>.<device>   {kid, week, m: {<key>: {v, at}}}
     Keys in m: t.<chore>.<day or week> a tick, need, won, pick, given, say.<day>, easy.<day> an easier day, open.<day> games opened by a grown-up
   Each device writes only its own week document. Reading keeps the newest entry for each key,
   so two devices used offline at the same time never overwrite each other's ticks. */
import {store, today, device, newId} from '../shared/store.js';

const at = (s, n = 0) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d + n, 12); };
export const plus = (s, n) => today(at(s, n));
export const dow = s => at(s).getDay();
export const monday = (s = today()) => plus(s, -((dow(s) + 6) % 7));
export const weekDays = w => [0, 1, 2, 3, 4, 5, 6].map(n => plus(w, n));
export const label = (s, o) => at(s).toLocaleDateString('en-US', o);

/* ---------- settings for each child ---------- */
export const REWARDS = ['Pick the family movie', 'Choose what is for dinner', 'Stay up 15 minutes later', 'One-on-one time with a grown-up', 'Family game night', 'Extra trip to the park'];
export const GOALS = [[.6, 'Gentle: 60% of the points'], [.75, 'Balanced: 75% of the points'], [.9, 'Stretch: 90% of the points']];
export const setOf = kid => ({theme: 'race', label: '', goal: .75, rewards: REWARDS, easy: [], games: 'show', off: [], paper: false, steps: true, ...store.get('chset.' + kid)});
export const saveSet = (kid, p) => { store.set('chset.' + kid, 'chset', {...setOf(kid), ...p}); settle(kid); };

/* ---------- chores ---------- */
export const WHEN = [['am', 'Morning'], ['pm', 'After school'], ['eve', 'Evening'], ['any', 'Any time']];
export const all = () => store.all('chore').sort((a, b) => a.at - b.at);
// Each child's chores in the order a grown-up chose. Newly added chores go last.
export function choresOf(kid) { const o = setOf(kid).order || [], at = c => { const i = o.indexOf(c.id); return i < 0 ? o.length : i; }; return all().filter(c => c.kids?.[kid]).sort((a, b) => at(a) - at(b)); }
// The chart shows chores by time of day, so a chore moves within its own group.
export const groupsOf = (cs) => [...WHEN.map(([id, n]) => [n, cs.filter(c => c.days !== 'once' && c.when === id)]), ['Any day this week', cs.filter(c => c.days === 'once')]].filter(g => g[1].length);
export function move(kid, id, by) { const gs = groupsOf(choresOf(kid)).map(g => g[1].map(c => c.id)), g = gs.find(g => g.includes(id)), i = g ? g.indexOf(id) : -1, j = i + by; if (!g || j < 0 || j >= g.length) return false;
  [g[i], g[j]] = [g[j], g[i]]; store.set('chset.' + kid, 'chset', {...setOf(kid), order: gs.flat()}); return true; }
export function saveChore(id, d) { // d.kids is a list of child ids; children already on the chore keep their start date
  const old = store.get(id), kids = Object.fromEntries(d.kids.map(k => [k, old?.kids?.[k] || today()]));
  store.set(id || 'chore.' + newId(), 'chore', {at: Date.now(), ...old, ...d, kids}); new Set([...Object.keys(old?.kids || {}), ...d.kids]).forEach(settle); }
export function dropChore(id, kid) { const c = store.get(id); if (!c) return; const kids = {...c.kids}; delete kids[kid]; if (Object.keys(kids).length) store.set(id, 'chore', {...c, kids}); else { store.del('img.c-' + id); (c.steps || []).forEach(s => store.del('img.s-' + s.id)); store.del(id); } settle(kid); }
/* A chore starts on the day it is added, so a start still to come means the clock was ahead then, or the family has flown west since.
   Such a chore starts today instead of staying hidden until that date. heal() saves that, so it does not start again tomorrow. */
const from = (c, kid) => { const s = c.kids[kid], t = today(); return s > t ? t : s; };
export function heal() { const t = today(); for (const {id, u, ...c} of store.all('chore')) if (Object.values(c.kids || {}).some(s => s > t)) store.set(id, 'chore', {...c, kids: Object.fromEntries(Object.entries(c.kids).map(([k, s]) => [k, s > t ? t : s]))}); }
export const dueOn = (c, kid, day) => c.days === 'once' || (c.days.includes(dow(day)) && day >= from(c, kid));
// An easier day keeps the chores a grown-up marked. If none are marked, it keeps the first one from each part of the day.
export function essentials(kid, list) { const e = setOf(kid).easy, some = list.filter(c => e.includes(c.id)); return some.length ? some : groupsOf(list).map(g => g[1][0]); }
// The day's own chores, without the ones that can be done any day this week. Anything already done stays.
function planOf(kid, day, m, cs) { const l = cs.filter(c => c.days !== 'once' && dueOn(c, kid, day)); if (!m['easy.' + day]?.v) return l; const e = essentials(kid, l); return l.filter(c => e.includes(c) || m[tkey(c.id, day)]?.v?.on); }
export const slot = (c, day) => c.days === 'once' ? 'week' : day;

/* ---------- a child's week ---------- */
const sid = (kid, week) => `chw.${kid}.${week}.${device}`;
export function entries(kid, week) { const m = {};
  for (const s of store.all('chw')) if (s.kid === kid && s.week === week) for (const k in s.m) { const a = s.m[k], b = m[k]; if (!b || a.at > b.at || (a.at === b.at && JSON.stringify(a.v) > JSON.stringify(b.v))) m[k] = a; }
  return m; }
export function put(kid, week, key, v) { const s = store.get(sid(kid, week)) || {kid, week, m: {}}, last = entries(kid, week)[key]?.at || 0;
  store.set(sid(kid, week), 'chw', {...s, m: {...s.m, [key]: {v, at: Math.max(Date.now(), last + 1)}}}); }
const tkey = (id, slot) => `t.${id}.${slot}`;
export function week(kid, w = monday()) {
  const m = entries(kid, w), days = weekDays(w), cs = choresOf(kid), val = k => m[k]?.v ?? null; let pts = 0, max = 0, count = 0; const perDay = {};
  for (const k in m) if (k.startsWith('t.') && m[k].v?.on) { pts += m[k].v.p; count++; }
  for (const c of cs) if (c.days === 'once' && from(c, kid) <= days[6]) max += c.pts;
  const plans = Object.fromEntries(days.map(d => [d, planOf(kid, d, m, cs)]));
  for (const d of days) { const due = plans[d]; for (const c of due) max += c.pts; perDay[d] = {due: due.length, done: due.filter(c => val(tkey(c.id, d))?.on).length}; }
  // An earlier week keeps the goal it had. If nothing was done until now, as with a paper chart entered late, it is worked out here.
  const live = w >= monday(), won = val('won'), goal = max ? Math.max(1, Math.ceil(max * setOf(kid).goal)) : 0, need = won?.need ?? (live ? goal : val('need') ?? goal);
  const easy = d => !!val('easy.' + d), tick = (c, d) => val(tkey(c.id, slot(c, d)));
  // Everything to show for a day. On an easier day, chores for any day of the week wait, unless they are done.
  const list = d => cs.filter(c => c.days === 'once' ? !easy(d) || tick(c, d)?.on : plans[d].includes(c));
  const planned = (c, d) => plans[d].some(p => p.id === c.id); // chores are read afresh each time, so match them by id
  return {week: w, m, pts, max, count, perDay, plans, planned, list, easy, goal, opened: d => !!val('open.' + d), need, won: !!won || (need > 0 && pts >= need), pick: val('pick') || '', given: !!val('given'), say: d => val('say.' + d) || '', tick};
}
// Locks in a goal once it is reached, so adding chores later in the week cannot take it away.
function settle(kid) { const w = monday(), x = week(kid, w), won = x.m.won?.v; if (won) { if (x.pts < won.need && !x.given && !won.paper) put(kid, w, 'won', null); } else if (x.won) put(kid, w, 'won', {need: x.need}); }
export function toggle(kid, c, day, on) { const w = monday(day), before = week(kid, w).won;
  put(kid, w, tkey(c.id, slot(c, day)), on ? {on: 1, p: c.pts, n: c.text, d: day} : null); const x = week(kid, w); if (x.m.need?.v !== x.need) put(kid, w, 'need', x.need); settle(kid); return !before && week(kid, w).won; }
// Today's note on one or more children's charts. An empty note takes it off.
export const note = (ids, text) => ids.forEach(id => put(id, monday(), 'say.' + today(), text || null));
// Makes a day easier, or puts it back. The weekly goal follows, and a goal already reached stays reached.
export function setEasy(kid, day, on) { const w = monday(day); put(kid, w, 'easy.' + day, on ? 1 : null); const x = week(kid, w); if (x.m.need?.v !== x.goal) put(kid, w, 'need', x.goal); settle(kid); }
// With a paper-only chart, a grown-up says when the goal is reached.
export const paperWon = (kid, w, on) => put(kid, w, 'won', on ? {need: week(kid, w).need, paper: 1} : null);
/* Whether a child's games are open today. "After chores" waits for the day's chores except evening ones, or games would only open at bedtime.
   A grown-up can open them for one day in every case. Name a game to also check that it is one of this child's games. */
export function games(kid, game) { const s = setOf(kid), d = today(); if (s.off.includes(game) && !week(kid).opened(d)) return {open: false, hide: true}; if (s.games === 'show') return {open: true}; const w = week(kid); if (w.opened(d)) return {open: true}; if (s.games === 'hide') return {open: false, hide: true}; if (s.paper) return {open: false, ask: true};
  const left = w.plans[d].filter(c => c.when !== 'eve' && !w.tick(c, d)?.on).length; return {open: !left, left}; }
export const openGames = (kid, on) => put(kid, monday(), 'open.' + today(), on ? 1 : null);
// A grown-up asks for another go. The child sees "Nearly there", and nothing earned elsewhere changes.
export const again = (kid, w, key) => { put(kid, w, key, {again: 1}); settle(kid); };
export const weeksOf = kid => [...new Set(store.all('chw').filter(s => s.kid === kid).map(s => s.week))].sort().reverse();
export const owed = kid => weeksOf(kid).map(w => week(kid, w)).filter(x => x.won && !x.given);
// Done at least 8 times in 10 over four weeks: probably a habit, so the points can fade out.
export function habits(kid) { const now = today(), out = []; for (const c of choresOf(kid)) { if (!c.pts || c.days === 'once' || c.kids[kid] > plus(now, -28)) continue; let due = 0, done = 0; for (let i = 1; i <= 28; i++) { const d = plus(now, -i); if (dueOn(c, kid, d)) { const m = entriesFor(kid, monday(d)), on = m[tkey(c.id, d)]?.v?.on; if (!on && m['easy.' + d]?.v) continue; due++; if (on) done++; } } if (due >= 4 && done / due >= .8) out.push(c); } memo = {}; return out; }
let memo = {}; const entriesFor = (kid, w) => memo[kid + w] ||= entries(kid, w);

/* ---------- common chores ----------
   [icon, chore, youngest usual age, what finished looks like, time of day, days, points]
   Ages follow the American Academy of Child and Adolescent Psychiatry's chore list where it covers the job. */
const D = [0, 1, 2, 3, 4, 5, 6], S = [1, 2, 3, 4, 5], once = 'once';
export const COMMON = {
  'Taking care of myself': [
    ['🛏️', 'Make my bed', 4, 'Blanket pulled up, pillow on top', 'am', D, 1],
    ['👕', 'Get dressed by myself', 4, 'Clean clothes on, pajamas put away', 'am', S, 1],
    ['🧸', 'Put my toys away', 3, 'Floor is clear, toys in their bins', 'eve', D, 1],
    ['🧺', 'Put dirty clothes in the hamper', 3, 'Nothing left on the floor', 'eve', D, 1],
    ['🎒', 'Pack my school bag', 6, 'Folder, homework and water bottle inside', 'eve', [0, 1, 2, 3, 4], 1],
    ['👟', 'Put my shoes and coat away', 4, 'Shoes on the rack, coat on its hook', 'pm', S, 1],
    ['👚', 'Put my clean laundry away', 6, 'Everything in its drawer', 'any', once, 2],
    ['🥪', 'Pack my own lunch', 7, 'Main, fruit and a drink, then wipe the counter', 'eve', [0, 1, 2, 3, 4], 2],
    ['📚', 'Tidy my desk', 6, 'Books stacked, trash gone', 'any', once, 1],
    ['🛌', 'Change my sheets', 10, 'Old sheets in the wash, clean ones on', 'any', once, 3]],
  'Helping the family': [
    ['🍽️', 'Set the table', 5, 'A plate, fork, spoon and cup for everyone', 'eve', D, 1],
    ['🥣', 'Clear my plate', 4, 'Scraps in the bin, plate by the sink', 'eve', D, 1],
    ['🧽', 'Wipe the table', 6, 'No crumbs or sticky spots', 'eve', D, 1],
    ['🧹', 'Sweep the kitchen floor', 6, 'Crumbs in the dustpan, then in the trash', 'eve', once, 2],
    ['🧦', 'Match the socks', 5, 'Every sock has its pair', 'any', once, 1],
    ['🛒', 'Help put groceries away', 3, 'Bags empty and folded', 'any', once, 1],
    ['🥕', 'Help make a meal', 7, 'Wash hands, do my part, help clean up', 'eve', once, 2],
    ['🍴', 'Empty the dishwasher', 7, 'Everything in its place', 'any', [1, 3, 5], 2],
    ['🗑️', 'Take out the trash', 8, 'Bag to the bin, new bag in', 'eve', once, 2],
    ['♻️', 'Sort the recycling', 6, 'Paper, cans and bottles in the right bin', 'any', once, 1],
    ['🪣', 'Vacuum one room', 8, 'Floor picked up first, then every corner', 'any', once, 3],
    ['🍂', 'Help in the yard', 8, 'Tools back where they live', 'any', once, 3],
    ['🛁', 'Clean the bathroom sink', 10, 'Sink and mirror wiped, towel straight', 'any', once, 3]],
  'Pets and plants': [
    ['🐶', 'Feed the pet', 5, 'Right amount of food, fresh water', 'am', D, 1],
    ['🪴', 'Water the plants', 4, 'Soil is damp, no puddles', 'any', once, 1],
    ['🐾', 'Brush the pet', 7, 'Gentle strokes, brush put away', 'any', once, 2]],
};
export const ICONS = [...new Set(['⭐', ...Object.values(COMMON).flat().map(c => c[0]), '🎹', '📖', '🦷', '🚿', '🚗', '💌'])];
/* ---------- small steps ---------- */
export const STEPS = {
  'Make my bed': [['🧸', 'Move toys off the bed'], ['🛏️', 'Pull up the blanket'], ['☁️', 'Pillow on top']],
  'Get dressed by myself': [['🩲', 'Underwear'], ['👕', 'Shirt'], ['👖', 'Pants'], ['🧦', 'Socks'], ['🧺', 'Pajamas away']],
  'Put my toys away': [['🧱', 'Small pieces in the bin'], ['🚗', 'Big toys on the shelf'], ['👀', 'Look at the floor once more']],
  'Pack my school bag': [['📁', 'Folder'], ['✏️', 'Homework'], ['💧', 'Water bottle'], ['🎒', 'Zip it up']],
  'Put my shoes and coat away': [['👟', 'Shoes on the rack'], ['🧥', 'Coat on the hook'], ['🧼', 'Wash hands']],
  'Set the table': [['🍽️', 'Plates'], ['🍴', 'Forks and spoons'], ['🥛', 'Cups']],
  'Clear my plate': [['🥣', 'Scraps in the bin'], ['🍽️', 'Plate by the sink'], ['🧼', 'Wash hands']],
};
export const saveSteps = (id, steps) => { const {id: _, u, ...c} = all().find(c => c.id === id) || {}; if (c.text) store.set(id, 'chore', {...c, steps}); };
export const stepsOf = (c, kid) => setOf(kid).steps ? c.steps || [] : [];
export const STEPICONS = [...new Set(['⭐', ...Object.values(STEPS).flat().map(s => s[0]), '🚿', '🦷', '🚽', '🥣', '📖', '🔆', '🚪', '🚌', '🛁'])];
