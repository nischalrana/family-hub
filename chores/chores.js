/* Chore chart screens: the chart on the Kids tab and its settings on the Parents tab. */
import {store, kids, local, today, newId} from '../shared/store.js';
import * as L from './logic.js';
import {THEMES, themeOf, scene} from './themes.js';
import * as V from '../shared/voice.js'; // the voice this child picked in a game
import {GAMES, fullName} from '../shared/games.js';
import {changes} from './today.js';

let H, kid = local.get('fam:chkid'), day = '', asOf = '', from = null; // H: helpers handed over by hub.js
export const setUp = h => { H = h; };
const $ = s => document.querySelector(s);
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const mover = k => { const p = H.pic('chore-' + k); return p ? `<img src="${p}" alt="">` : themeOf(L.setOf(k).theme).move; };
const current = () => { const ks = kids(), k = ks.find(k => k.id === kid) || ks[0]; const t = today(); if (asOf !== t) { asOf = t; day = t; } return k; };

export const chosen = current;

/* ---------- Kids tab ---------- */
// Whether the chosen child's games show, wait for chores, or stay hidden. Hidden games take their scores off the page too.
export const gamesNow = () => { const k = current(); return k ? {k: k.id, ...L.games(k.id)} : {open: true}; };
export const without = id => L.setOf(id).off; // games a grown-up left out for this child
export const hides = id => L.setOf(id).games === 'hide';
const steps = (c, k) => { const s = L.stepsOf(c, k.id); return s.length ? `<ol class="chsteps" aria-label="Steps for ${H.esc(c.text)}">${s.map(x => `<li><span aria-hidden="true">${H.face('s-' + x.id, x.i)}</span>${H.esc(x.t)}</li>`).join('')}</ol>` : ''; };
const diff = (k, d) => { const {different, usual, going} = changes(k, d), box = (l, n, cls = '') => l.length ? `<div class="chdiff ${cls}"><h3>${n}</h3>${l.map(e => `<p><span aria-hidden="true">${e.icon}</span><span><b>${H.esc(e.text)}</b>${e.time ? `, ${H.esc(e.time)}` : ''}</span></p>`).join('')}</div>` : '', on = d === today(); return box(different, on ? 'Different today' : 'Different this day') + box(usual, on ? 'Also today' : 'Also this day', 'usual') + (going.length ? `<p class="chgoing">Still going on: ${H.esc(going.join(', '))}</p>` : ''); };
export function chart() {
  const {esc} = H, k = current(); if (!k) return '';
  const s = L.setOf(k.id), t = themeOf(s.theme), w = L.week(k.id), cs = L.choresOf(k.id), now = today(), list = w.list(day), pct = w.need ? Math.min(1, w.pts / w.need) : 0;
  const tabs = kids().length > 1 ? `<div class="chwho" role="group" aria-label="Whose chores">${kids().map(x => `<button id="chk-${esc(x.id)}" data-a="chkid" data-k="${esc(x.id)}" aria-pressed="${x.id === k.id}">${esc(x.name)}</button>`).join('')}</div>` : '';
  const head = `<div class="chhead"><h2>${esc(s.label || 'Chores')}</h2>${tabs}</div>`, wrap = x => `<section class="ch" style="--t:${t.main};--ts:${t.soft}">${head}${x}</section>`;
  const strip = (inside = '') => `<div class="chscene ${t.fly ? 'fly' : ''}" role="img" aria-label="${w.need ? `${w.pts} of ${pl(w.need, 'point')}` : t.n}">${scene(s.theme)}<div class="chgoalpic">${t.goal}</div><div class="chmove ${t.tall ? 'tall' : ''} ${H.pic('chore-' + k.id) ? 'own' : ''}" data-k="${esc(k.id)}" data-p="${pct}" style="--p:${pct}">${mover(k.id)}</div>${inside}</div>`;
  if (!cs.length) return wrap(`${strip()}<p class="none">No chores here yet. A grown-up can choose some.</p><button class="btn alt" data-a="chsetup" data-k="${esc(k.id)}">Set up chores</button>`);
  const aloud = 'speechSynthesis' in window && list.length ? '<button class="quiet" id="chread" data-a="chread">Read my chores aloud</button>' : '';
  if (s.paper) return wrap(`${strip()}<div class="chsum"><p>Your chart is on paper today.</p><p class="chrew">${w.won ? '<b>You reached your goal!</b> ' : ''}${w.pick ? `${w.won ? 'Your reward' : 'Working toward'}: <b>${esc(w.pick)}</b>${w.given ? ', enjoyed' : ''}` : 'What would you like to work toward?'} ${!w.given && s.rewards.length ? `<button class="quiet" id="chpick" data-a="chpick">${w.pick ? 'Change' : 'Choose a reward'}</button>` : ''}</p></div>${diff(k.id, now)}${w.say(now) ? `<p class="chsay"><b>A note for you</b>${esc(w.say(now))}</p>` : ''}${aloud}`);
  const owed = L.owed(k.id), earlier = owed.filter(x => x.week !== w.week);
  const say = w.say(day);
  const tile = c => { const v = w.tick(c, day), on = !!v?.on; return `<li><button class="chore ${on ? 'on' : ''}" id="ch-${esc(c.id)}" data-a="chtick" data-id="${esc(c.id)}" aria-pressed="${on}"><span class="chi" aria-hidden="true">${H.face('c-' + c.id, c.icon)}</span><span class="cht"><b>${esc(c.text)}</b>${v?.again ? '<em>Nearly there. Have one more go.</em>' : ''}${c.how ? `<small>${esc(c.how)}</small>` : ''}</span><span class="chp">${c.pts ? `<b>${c.pts}</b> ${c.pts === 1 ? 'point' : 'points'}` : ''}</span><span class="chc" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>${steps(c, k)}</li>`; };
  const group = ([title, l]) => `<div class="chgroup"><h3>${title}</h3><ul>${l.map(tile).join('')}</ul></div>`;
  const daily = list.filter(c => c.days !== 'once');
  return wrap(`${strip()}
  <div class="chsum"><p class="chpts"><b>${w.pts}</b> ${w.need ? `of ${pl(w.need, 'point')} this week` : 'points this week'}</p>
  <p class="chrew">${!w.need ? '' : w.won ? `<b>You reached your goal!</b> ${w.pick ? `Your reward: ${esc(w.pick)}${w.given ? ', enjoyed' : ''}` : 'Now choose your reward.'}` : w.pick ? `Working toward: <b>${esc(w.pick)}</b>` : 'What would you like to work toward?'} ${w.need && !w.given && s.rewards.length ? `<button class="quiet" id="chpick" data-a="chpick">${w.pick ? 'Change' : 'Choose a reward'}</button>` : ''}</p></div>
  ${earlier.map(x => `<p class="chnote">Reward to enjoy from the week of ${L.label(x.week, {month: 'long', day: 'numeric'})}: <b>${esc(x.pick || 'ask a grown-up')}</b></p>`).join('')}
  <div class="chdays" role="group" aria-label="Day">${L.weekDays(w.week).map(d => { const p = w.perDay[d], full = p.due && p.done === p.due; return `<button id="chd-${d}" data-a="chday" data-d="${d}" aria-pressed="${d === day}" ${d > now ? 'disabled' : ''} class="${full ? 'full' : ''}"><span>${d === now ? 'Today' : DAYS[L.dow(d)]}</span><i aria-hidden="true">${[...Array(Math.min(p.due, 6))].map((_, i) => `<u class="${i < Math.round(p.done * Math.min(p.due, 6) / (p.due || 1)) ? 'on' : ''}"></u>`).join('')}</i><span class="sr">${p.due ? `, ${p.done} of ${p.due} done` : ', nothing planned'}</span></button>`; }).join('')}</div>
  ${diff(k.id, day)}
  ${say ? `<p class="chsay"><b>A note for you</b>${esc(say)}</p>` : ''}
  ${w.easy(day) ? '<p class="none">A shorter list this day.</p>' : ''}
  <div class="chgroups">${L.groupsOf(list).map(group).join('')}</div>${daily.length ? '' : '<p class="none">Nothing planned for this day.</p>'}
  ${aloud}`);
}
// After each redraw, drive the character from where it was to where it is now.
export function after() { const e = $('.chmove'); if (!e) return; const p = +e.dataset.p, was = from; from = {k: e.dataset.k, p};
  if (was && was.k === from.k && was.p !== p && !matchMedia('(prefers-reduced-motion:reduce)').matches) e.animate([{left: `calc((100% - var(--w) - var(--g)) * ${was.p})`}, {left: `calc((100% - var(--w) - var(--g)) * ${p})`}], {duration: 900, easing: 'cubic-bezier(.3,.7,.3,1)'}); }

/* ---------- today, for whoever is helping ----------
   A grown-up's picture on the Kids tab opens this without the PIN, for a sitter or grandparent. Children can open it too, so it
   leaves out parents-only events and private notes, and nothing on it can be changed. */
const PLAY = g => g.hide ? 'Games are put away today.' : g.open ? 'Games are open.' : g.ask ? 'Games come after the chores on the paper chart.' : `Games open after ${pl(g.left, 'more chore')}.`;
export function helper() { const {esc} = H, now = today();
  const one = k => { const s = L.setOf(k.id), t = themeOf(s.theme), w = L.week(k.id), list = w.list(now), done = c => !!w.tick(c, now)?.on, {different, usual, going} = changes(k.id, now), plans = [...different, ...usual];
    return `<section class="tdkid" style="--t:${t.main};--ts:${t.soft}"><h2>${esc(k.name)}</h2>
    <h3>Plans</h3>${plans.length ? `<ul>${plans.map(e => `<li><span class="chi" aria-hidden="true">${e.icon}</span><span class="cht"><b>${esc(e.text)}</b>${[e.time, e.where, e.by && `${e.by} takes them`].filter(Boolean).map(x => `<small>${esc(x)}</small>`).join('')}</span></li>`).join('')}</ul>` : '<p>Nothing planned today.</p>'}${going.length ? `<p>Still going on: ${esc(going.join(', '))}</p>` : ''}
    <h3>${s.paper || !list.length ? 'Chores' : `Chores, ${list.filter(done).length} of ${list.length} done`}</h3>${s.paper ? '<p>They are on the paper chart.</p>' : list.length ? L.groupsOf(list).map(([n, l]) => `<h4>${n}</h4><ul>${l.map(c => `<li class="${done(c) ? 'done' : ''}"><span class="chi" aria-hidden="true">${H.face('c-' + c.id, c.icon)}</span><span class="cht"><b>${esc(c.text)}</b>${c.how ? `<small>${esc(c.how)}</small>` : ''}</span>${done(c) ? '<em>Done</em>' : ''}</li>`).join('')}</ul>`).join('') : '<p>None today.</p>'}
    <p>${PLAY(L.games(k.id))}</p></section>`; };
  return `<div class="tdpage"><div class="quick"><button class="btn alt" data-a="home">Back to Kids</button><button class="btn alt" data-a="view" data-t="parents">Open the Parents tab</button></div><h1>Today</h1><p class="date">${L.label(now, {weekday: 'long', month: 'long', day: 'numeric'})}</p><p>For whoever is helping today. Check chores off on the Kids tab.</p><div class="tdkids">${kids().map(one).join('') || '<p>No children here yet.</p>'}</div></div>`; }

/* ---------- Parents tab ---------- */
export const about = () => { const n = kids().reduce((a, k) => a + L.owed(k.id).length, 0); return n ? `${pl(n, 'reward')} to give` : 'Chores and rewards'; };
const planOf = c => { if (c.days === 'once') return 'Once a week, any day'; const d = [...c.days].sort().join(''); return `${{'0123456': 'Every day', '12345': 'Monday to Friday', '06': 'Weekends', '01234': 'School nights'}[d] || [1, 2, 3, 4, 5, 6, 0].filter(x => c.days.includes(x)).map(x => DAYS[x]).join(', ')}${c.when === 'any' ? '' : ', ' + L.WHEN.find(x => x[0] === c.when)?.[1].toLowerCase()}`; };
const PRAISE = ['You did that without being asked.', 'You kept going when it was hard.', 'You did every single step.', 'That really helped the whole family.'];
export function setup(id) {
  const {esc} = H, ks = kids(), k = ks.find(k => k.id === id); if (!k) return '<p>Add a player first.</p>';
  const s = L.setOf(k.id), w = L.week(k.id), cs = L.choresOf(k.id), now = today(), perDay = Math.max(0, ...L.weekDays(w.week).map(d => cs.filter(c => c.days !== 'once' && c.days.includes(L.dow(d))).length));
  const done = Object.entries(w.m).filter(([key, e]) => key.startsWith('t.') && e.v?.on).sort((a, b) => b[1].at - a[1].at), past = L.weeksOf(k.id).filter(x => x < w.week).slice(0, 8).map(x => L.week(k.id, x)), hab = L.habits(k.id), own = H.pic('chore-' + k.id);
  return `<div class="tabs">${ks.map(x => `<button class="btn alt" data-a="rep" data-k="${esc(x.id)}" aria-pressed="${x.id === k.id}">${esc(x.name)}</button>`).join('')}</div>
  <div class="chset">
  ${L.owed(k.id).map(x => `<div class="chowe"><p><b>${esc(k.name)} reached the goal</b> for the week of ${L.label(x.week, {month: 'long', day: 'numeric'})}. Reward: ${esc(x.pick || 'not chosen yet')}</p><button class="btn" data-a="chgiven" data-k="${esc(k.id)}" data-w="${x.week}">Mark as given</button></div>`).join('')}
  <section class="chtoday"><h2>Today</h2>${sw('cheasy', 'Easier day today', w.easy(now), `data-k="${esc(k.id)}" data-d="${now}"`)}${sw('cheasy', 'Easier day tomorrow', L.week(k.id, L.monday(L.plus(now, 1))).easy(L.plus(now, 1)), `data-k="${esc(k.id)}" data-d="${L.plus(now, 1)}"`, '', '2')}
  ${s.games === 'show' ? '' : sw('chopen', 'Open games for today', w.opened(now), `data-k="${esc(k.id)}"`)}${s.paper ? sw('chpaperwon', 'Goal reached this week', w.won, `data-k="${esc(k.id)}"`, 'From the paper chart. The reward then waits here until you give it.') : ''}<p class="none">Appointment, or an activity called off? Add it under <button class="quiet" data-a="tab" data-t="plan">Family week</button> and it shows as "Different today", unless you mark it parents only.</p></section>
  <div class="chcols"><div>
  <h2>${esc(k.name)}'s chores</h2>
  ${cs.length ? `<p class="none">Use the arrows to change the order on the chart.</p>${L.groupsOf(cs).map(([title, l]) => `<h3 class="chpart">${title}</h3><ul>${l.map((c, i) => `<li class="chrow chedits"><span class="chi" aria-hidden="true">${H.face('c-' + c.id, c.icon)}</span><span class="cht"><b>${esc(c.text)}</b><small>${planOf(c)}. ${c.pts ? pl(c.pts, 'point') : 'No points'}.${c.steps?.length ? ` ${pl(c.steps.length, 'small step')}.` : ''}</small></span><span class="chacts">${[[-1, 'up', 'M6 15l6-6 6 6', i > 0], [1, 'down', 'M6 9l6 6 6-6', i < l.length - 1]].map(([by, way, d, can]) => `<button class="charr" id="chm-${way}-${esc(c.id)}" data-a="chmove" data-k="${esc(k.id)}" data-id="${esc(c.id)}" data-by="${by}" aria-disabled="${!can}" aria-label="Move ${esc(c.text)} ${way}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('')}<button class="btn alt" id="che-${esc(c.id)}" data-a="chedit" data-k="${esc(k.id)}" data-id="${esc(c.id)}" aria-label="Edit ${esc(c.text)}">Edit</button><button class="btn alt" id="chs-${esc(c.id)}" data-a="chsteps" data-id="${esc(c.id)}" aria-label="Small steps for ${esc(c.text)}">Steps</button><button class="btn alt" data-a="chask" data-k="${esc(k.id)}" data-id="${esc(c.id)}" aria-label="Delete ${esc(c.text)}">Delete</button></span></li>`).join('')}</ul>`).join('')}` : '<p class="none">No chores yet. Two to four a day is a good start.</p>'}
  ${perDay > 5 ? `<p class="chtip">The busiest day has ${perDay} chores. Fewer, done well, usually sticks better.</p>` : ''}
  ${hab.map(c => `<div class="chtip"><p><b>${esc(c.text)}</b> looks like a habit now: done at least 8 times out of 10 for four weeks. You could stop giving points for it and keep the praise.</p><button class="btn alt" data-a="chfade" data-id="${esc(c.id)}">Keep it without points</button></div>`).join('')}
  <div class="quick chadd"><button class="btn" id="chcommon" data-a="chcommon" data-k="${esc(k.id)}">Choose common chores</button><button class="btn alt" id="chown" data-a="chedit" data-k="${esc(k.id)}">Write your own</button></div>

  ${cs.some(c => c.days !== 'once') ? `<h2>Easier days</h2><p class="none">On an easier day, the chart and the printed sheet keep only these chores, and the weekly goal drops to match. With none marked, the first chore of each part of the day stays.</p>${cs.filter(c => c.days !== 'once').map(c => sw('chkeep', esc(c.text), s.easy.includes(c.id), `data-k="${esc(k.id)}" data-id="${esc(c.id)}"`, '', esc(c.id))).join('')}` : ''}

  <h2>Theme</h2><div class="chthemes" role="radiogroup" aria-label="Theme">${Object.entries(THEMES).map(([id, t]) => `<label><input type="radio" id="cht-${id}" name="chtheme" value="${id}" data-c="chtheme" data-k="${esc(k.id)}" ${id === s.theme ? 'checked' : ''}><span class="chthumb">${scene(id)}<span class="${t.tall ? 'tall' : ''}">${t.move}</span></span>${t.n}</label>`).join('')}</div>
  <label>Chart name<input id="chlabel" data-c="chlabel" data-k="${esc(k.id)}" value="${esc(s.label)}" placeholder="Chores" maxlength="30" autocomplete="off"></label>
  <div class="chpic">${own ? `<img src="${own}" alt="Current chart picture">` : ''}<div><p>Use a photo of a favorite toy in place of the theme's character. It stays in your family's private data.</p><div class="quick"><label class="btn alt">Choose a picture<input type="file" id="f-chore" data-c="photo" data-k="chore-${esc(k.id)}" accept="image/*" class="sr"></label>${own ? `<button class="btn alt" data-a="nopic" data-k="chore-${esc(k.id)}">Remove picture</button>` : ''}</div></div></div>
  </div><div>
  <h2>This week</h2><p>${s.paper ? 'Paper only. Nothing needs entering.' : w.need ? `<b>${w.pts} of ${w.need}</b> points toward the goal, from ${pl(w.count, 'finished chore')}.` : 'Add chores with points to set a weekly goal.'}</p>
  <ul class="chdone">${done.slice(0, 12).map(([key, e]) => `<li class="chrow"><span class="cht"><b>${esc(e.v.n)}</b><small>${L.label(e.v.d || now, {weekday: 'long'})}</small></span><button class="quiet" data-a="chagain" data-k="${esc(k.id)}" data-w="${w.week}" data-key="${esc(key)}" aria-label="Undo: ${esc(e.v.n)}">Undo</button></li>`).join('')}</ul>
  <form class="stackf" data-f="chsay" data-k="${esc(k.id)}"><label>Leave a note on today's chart<input id="t-chsay" list="chpraise" maxlength="120" required autocomplete="off" placeholder="${PRAISE[0]}"></label><datalist id="chpraise">${PRAISE.map(p => `<option value="${p}">`).join('')}</datalist><div class="quick"><button class="btn alt">Add note</button></div>${w.say(now) ? `<p class="none">Today's note: ${esc(w.say(now))}</p>` : ''}</form>
  <h2>Keeping track</h2><label>How ${esc(k.name)}'s chores are checked off<select id="chpaper" data-c="chpaper" data-k="${esc(k.id)}"><option value="">On screen, or copied from paper</option><option value="1" ${s.paper ? 'selected' : ''}>Paper only, nothing to enter</option></select></label>${sw('chstepson', 'Show small steps', s.steps, `data-k="${esc(k.id)}"`, 'On the chart and the daily sheet')}
  <h2>Games on the Kids tab</h2><label>When ${esc(k.name)} is chosen<select id="chgames" data-c="chgames" data-k="${esc(k.id)}">${[['show', 'Always show games'], ['after', 'Open after chores'], ['hide', 'Hide games']].map(([v, n]) => `<option value="${v}" ${s.games === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="none">After chores means the day's chores, except evening ones. The games also check this when a battle, level or question starts. Key Steps piano only loses its link here, so a saved bookmark still opens it.</p><fieldset class="chgamelist"><legend>${esc(k.name)}'s games</legend>${GAMES.map(g => sw('chgame', fullName(g), !s.off.includes(g.id), `data-k="${esc(k.id)}" data-g="${g.id}"`, g.for, g.id)).join('')}</fieldset>
  <h2>Weekly goal and rewards</h2><label>Goal<select id="chgoal" data-c="chgoal" data-k="${esc(k.id)}">${L.GOALS.map(([v, n]) => `<option value="${v}" ${s.goal === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="none">Points start fresh each Monday, and are never taken away for behavior. ${esc(k.name)} chooses one reward from this list each week.</p>
  <ul>${s.rewards.map((r, i) => `<li class="chrow"><span class="cht">${esc(r)}</span><button class="x" data-a="chdroprew" data-k="${esc(k.id)}" data-i="${i}" aria-label="Remove ${esc(r)}">×</button></li>`).join('')}</ul>
  <form class="chnew" data-f="chrew" data-k="${esc(k.id)}"><input id="t-chrew" aria-label="New reward" placeholder="Add a reward" maxlength="60" required autocomplete="off"><button class="btn alt">Add</button></form>
  ${past.length ? `<h2>Earlier weeks</h2><ul>${past.map(x => `<li class="chrow"><span class="cht"><b>Week of ${L.label(x.week, {month: 'short', day: 'numeric'})}</b><small>${pl(x.pts, 'point')}${x.won ? `, goal reached${x.pick ? `: ${esc(x.pick)}` : ''}` : ''}</small></span></li>`).join('')}</ul>` : ''}
  <details><summary>Why the chart works this way</summary><ul class="chwhy"><li>Clear steps: each chore can say what finished looks like.</li><li>Quick feedback: points count as soon as a chore is checked off.</li><li>Specific praise does more than the points, so add a note when you can.</li><li>No penalties: a missed chore earns nothing, but takes nothing away.</li><li>Small shared rewards work well, and children help choose them.</li><li>Points are for starting a habit. When it sticks, fade them out.</li></ul></details>
  </div></div></div>`;
}

function sw(act, name, on, data, small = '', tag = '') { return `<label class="sw"><input type="checkbox" id="${act}${tag}" data-c="${act}" ${data} ${on ? 'checked' : ''}><span>${name}${small ? `<small>${small}</small>` : ''}</span></label>`; }

// Small steps save as they are typed, so choosing a photo in between loses nothing.
function stepper(id, focus) { const {esc} = H, c = L.all().find(c => c.id === id); if (!c) return; const l = c.steps || [], face = (key, icon) => `<span class="sface" aria-hidden="true">${H.face(key, icon)}</span>`;
  const photo = (key, n) => `<label class="btn alt">${H.pic(key) ? 'Change photo' : 'Use a photo'}<span class="sr"> for ${esc(n)}</span><input type="file" id="f-${esc(key)}" data-c="photo" data-k="${esc(key)}" accept="image/*" class="sr"></label>${H.pic(key) ? `<button type="button" class="btn alt" data-a="chnophoto" data-id="${esc(id)}" data-k="${esc(key)}">Remove photo<span class="sr"> for ${esc(n)}</span></button>` : ''}`;
  H.open(`<div class="stackf"><h2>Small steps for "${esc(c.text)}"</h2><p>Break it down as far as your child needs. Steps have no points of their own. Photos stay in your family's private data.</p>
  <div class="cphoto">${face('c-' + id, c.icon)}${photo('c-' + id, c.text)}</div>
  <ol class="stepped">${l.map((s, i) => `<li>${face('s-' + s.id, s.i)}<input id="st-${esc(s.id)}" data-c="chstep" data-id="${esc(id)}" data-n="${i}" data-p="t" value="${esc(s.t)}" maxlength="40" aria-label="Step ${i + 1}" autocomplete="off"><button type="button" class="x" data-a="chstepx" data-id="${esc(id)}" data-n="${i}" aria-label="Remove step ${i + 1}">×</button><div class="quick">${H.pic('s-' + s.id) ? '' : `<select id="si-${esc(s.id)}" data-c="chstep" data-id="${esc(id)}" data-n="${i}" data-p="i" aria-label="Picture for step ${i + 1}">${[...new Set([s.i, ...L.STEPICONS])].map(x => `<option ${x === s.i ? 'selected' : ''}>${x}</option>`).join('')}</select>`}${photo('s-' + s.id, s.t)}${i ? `<button type="button" class="btn alt" id="su-${esc(s.id)}" data-a="chstepup" data-id="${esc(id)}" data-n="${i}" aria-label="Move step ${i + 1} up">Move up</button>` : ''}</div></li>`).join('')}</ol>
  ${l.length < 8 ? `<form class="chnew" data-f="chstep" data-id="${esc(id)}"><input id="stnew" aria-label="New step" placeholder="${l.length ? 'Next step' : 'First step'}" maxlength="40" required autocomplete="off"><button class="btn alt">Add</button></form>` : '<p class="none">Eight steps is the most that fits on a card.</p>'}
  ${!l.length && L.STEPS[c.text] ? `<div><button type="button" class="btn alt" data-a="chstepsug" data-id="${esc(id)}">Start with suggested steps</button></div>` : ''}
  <div><button type="button" class="btn" data-a="close">Done</button></div></div>`); if (focus) $('#' + CSS.escape(focus))?.focus(); }
export const photoDone = key => { const id = key.slice(2), c = L.all().find(c => key[0] === 'c' ? c.id === id : c.steps?.some(s => s.id === id)); if (c) stepper(c.id, 'f-' + key); };
const stepsAt = id => structuredClone(L.all().find(c => c.id === id)?.steps || []);

function editor(id, k) { const {esc} = H, c = L.all().find(c => c.id === id) || {text: '', icon: '⭐', how: '', pts: 1, when: 'any', days: [0, 1, 2, 3, 4, 5, 6], kids: {[k]: 1}}, once = c.days === 'once';
  const picks = (name, title, list, on, type = 'radio') => `<fieldset><legend>${title}</legend><div class="picks">${list.map(([v, h, a]) => `<label class="pick"><input type="${type}" name="${name}" value="${esc(v)}" ${on(v) ? 'checked' : ''} ${a ? `aria-label="${a}"` : ''}><span class="tag plain">${h}</span></label>`).join('')}</div></fieldset>`;
  H.open(`<form class="chform" data-f="chore" data-id="${esc(id || '')}" data-k="${esc(k)}"><h2>${id ? 'Edit chore' : 'New chore'}</h2><label>Chore<input id="cf-text" value="${esc(c.text)}" maxlength="60" required autocomplete="off" placeholder="Feed the fish"></label><label>What does finished look like?<input id="cf-how" value="${esc(c.how)}" maxlength="120" autocomplete="off" placeholder="One pinch of food, lid back on"></label>
  ${kids().length > 1 ? picks('who', 'Who', kids().map(x => [x.id, esc(x.name)]), v => c.kids[v], 'checkbox') : `<input type="hidden" name="only" value="${esc(k)}">`}
  ${picks('mode', 'How often', [['days', 'On set days'], ['once', 'Once a week, any day']], v => (v === 'once') === once)}<div class="cfdays">${picks('day', 'Days', [1, 2, 3, 4, 5, 6, 0].map(d => [d, DAYS[d]]), v => once || c.days.includes(v), 'checkbox')}${picks('when', 'Time of day', L.WHEN, v => v === c.when)}</div>
  ${picks('pts', 'Points', [[1, '1, quick'], [2, '2, takes effort'], [3, '3, big job'], [0, 'None, just part of family life']], v => v === c.pts)}
  ${picks('icon', 'Picture', [...new Set([c.icon, ...L.ICONS])].map(i => [i, i]), v => v === c.icon)}<p class="err" role="alert"></p>
  <div class="quick"><button class="btn">Save</button><button type="button" class="btn alt" data-a="close">Cancel</button></div></form>`); }
// Deleting asks first. A chore both children share can go from one chart or from all of them.
function askDrop(id, k) { const {esc} = H, c = L.all().find(c => c.id === id); if (!c) return; const on = kids().filter(x => c.kids[x.id]), me = kids().find(x => x.id === k), b = (all, n, cls) => `<button class="btn ${cls}" data-a="chdrop" data-id="${esc(id)}" ${all ? '' : `data-k="${esc(k)}"`}>${n}</button>`;
  H.open(`<div class="stackf"><h2>Delete "${esc(c.text)}"?</h2><p>Points already earned from it are kept.</p><div class="quick">${on.length > 1 ? b(0, `Delete for ${esc(me?.name)}`, '') + b(1, on.length > 2 ? 'Delete for everyone' : 'Delete for both', 'alt') : b(0, 'Delete', '')}<button class="btn alt" data-a="close">Cancel</button></div></div>`); }
const AGES = [[5, 'Up to 5'], [7, 'Up to 7'], [9, 'Up to 9'], [99, 'All ages']];
const flat = Object.values(L.COMMON).flat();
function common(k) { const {esc} = H, have = new Set(L.choresOf(k).map(c => c.text)), age = +(local.get('fam:chage.' + k) || 7); let i = 0;
  H.open(`<form class="chform" data-f="chcommon" data-k="${esc(k)}"><h2>Common chores for ${esc(kids().find(x => x.id === k)?.name)}</h2><p>Choose a few to begin with. You can edit the days, steps and points afterwards.</p><label>Suited to ages<select id="chage" data-c="chage" data-k="${esc(k)}">${AGES.map(([v, n]) => `<option value="${v}" ${v === age ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  ${Object.entries(L.COMMON).map(([g, l]) => `<fieldset class="chcat"><legend>${g}</legend>${l.map(c => { const n = i++, got = have.has(c[1]); return `<label class="chopt" data-age="${c[2]}" ${c[2] > age ? 'hidden' : ''}><input type="checkbox" value="${n}" ${got ? 'checked disabled' : ''}><span class="chi" aria-hidden="true">${c[0]}</span><span><b>${c[1]}</b><small>${got ? 'Already on the chart' : planOf({days: c[5], when: c[4]})}</small></span></label>`; }).join('')}</fieldset>`).join('')}
  <p class="none">Ages are a guide. You know what each child is ready for.</p><div class="quick chstick"><button class="btn">Add chosen chores</button><button type="button" class="btn alt" data-a="close">Cancel</button></div></form>`); }

export const ACT = {
  chkid: d => { kid = d.k; local.set('fam:chkid', kid); day = today(); H.render(); }, chday: d => { day = d.d; H.render(); },
  chtick: d => { const k = current(), c = L.choresOf(k.id).find(c => c.id === d.id); if (!c) return; const on = !L.week(k.id).tick(c, day)?.on, won = L.toggle(k.id, c, day, on), w = L.week(k.id);
    $('#live').textContent = on ? `${c.text}: done. ${w.pts} points this week.` : `${c.text}: not done.`;
    if (won) H.open(`<div class="stackf chwon" style="--ts:${themeOf(L.setOf(k.id).theme).soft}"><div class="chwonpic">${mover(k.id)}</div><h2>You reached your goal, ${H.esc(k.name)}!</h2><p>${pl(w.pts, 'point')} from ${pl(w.count, 'chore')} this week. Your work helped the whole family.</p><p>${w.pick ? `Your reward: <b>${H.esc(w.pick)}</b>. Tell a grown-up.` : 'Now you can choose your reward.'}</p><div><button class="btn" data-a="${w.pick ? 'close' : 'chpick'}">${w.pick ? 'Great' : 'Choose a reward'}</button></div></div>`); },
  chpick: () => { const k = current(), w = L.week(k.id); H.open(`<form class="chform" data-f="chpick" data-k="${H.esc(k.id)}"><h2>Choose your reward</h2><fieldset class="chcat"><legend class="sr">Rewards</legend>${L.setOf(k.id).rewards.map(r => `<label class="chopt"><input type="radio" name="r" value="${H.esc(r)}" required ${r === w.pick ? 'checked' : ''}><span><b>${H.esc(r)}</b></span></label>`).join('')}</fieldset><div class="quick"><button class="btn">Choose</button><button type="button" class="btn alt" data-a="close">Cancel</button></div></form>`); },
  chread: () => { const k = current(), w = L.week(k.id), l = w.list(day).filter(c => !w.tick(c, day)?.on); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(l.length ? l.map(c => `${c.text}. ${L.stepsOf(c, k.id).map(s => s.t).join('. ') || c.how || ''}`).join('. ') : 'All of these chores are done.'); const c = V.choice(k.id), v = V.pick(c.vname); if (v) u.voice = v; u.lang = v?.lang || 'en-US'; u.rate = .9 * c.vrate; speechSynthesis.speak(u); },
  chsteps: d => stepper(d.id), chstepx: d => { const l = stepsAt(d.id), [s] = l.splice(+d.n, 1); H.drop('img.s-' + s.id); L.saveSteps(d.id, l); stepper(d.id, 'stnew'); }, chstepup: d => { const l = stepsAt(d.id), n = +d.n; [l[n - 1], l[n]] = [l[n], l[n - 1]]; L.saveSteps(d.id, l); stepper(d.id, 'st-' + l[n - 1].id); },
  chstepsug: d => { L.saveSteps(d.id, L.STEPS[L.all().find(c => c.id === d.id).text].map(([i, t]) => ({id: newId(), i, t}))); stepper(d.id); }, chnophoto: d => { H.drop('img.' + d.k); stepper(d.id, 'f-' + d.k); },
  chsetup: d => H.setup(d.k), chedit: d => editor(d.id, d.k || H.rep()), chcommon: d => common(d.k),
  chask: d => askDrop(d.id, d.k), chdrop: d => { const c = L.all().find(c => c.id === d.id); H.close(); if (c) (d.k ? [d.k] : Object.keys(c.kids)).forEach(k => L.dropChore(d.id, k)); $('#live').textContent = 'Chore deleted.'; },
  chmove: d => { if (L.move(d.k, d.id, +d.by)) { const l = L.groupsOf(L.choresOf(d.k)).find(g => g[1].some(c => c.id === d.id))[1]; $('#live').textContent = `Now number ${l.findIndex(c => c.id === d.id) + 1} of ${l.length}.`; } }, chfade: d => { const {id, u, ...c} = L.all().find(c => c.id === d.id); L.saveChore(id, {...c, pts: 0, kids: Object.keys(c.kids)}); },
  chagain: d => L.again(d.k, d.w, d.key), chgiven: d => L.put(d.k, d.w, 'given', 1),
  chdroprew: d => { const r = [...L.setOf(d.k).rewards]; r.splice(+d.i, 1); L.saveSet(d.k, {rewards: r}); },
};
export const FORM = {
  chstep: f => { const t = $('#stnew').value.trim(), l = stepsAt(f.dataset.id); if (t && l.length < 8) L.saveSteps(f.dataset.id, [...l, {id: newId(), i: '⭐', t}]); stepper(f.dataset.id, 'stnew'); },
  chore: f => { const v = n => f.querySelector(`[name=${n}]:checked`)?.value, many = n => [...f.querySelectorAll(`[name=${n}]:checked`)].map(e => e.value), err = m => { f.querySelector('.err').textContent = m; };
    const text = $('#cf-text').value.trim(), who = f.elements.only ? [f.elements.only.value] : many('who'), once = v('mode') === 'once', days = once ? 'once' : many('day').map(Number); if (!text) return err('Give the chore a name.'); if (!who.length) return err('Choose who does this chore.'); if (!days.length) return err('Choose at least one day.');
    L.saveChore(f.dataset.id || '', {text, how: $('#cf-how').value.trim(), icon: v('icon'), pts: +v('pts'), when: once ? 'any' : v('when'), days, kids: who}); H.close(); },
  chcommon: f => { const k = f.dataset.k; let n = 0; f.querySelectorAll('[type=checkbox]:checked:not(:disabled)').forEach(e => { if (e.closest('[hidden]')) return; const [icon, text, , how, when, days, pts] = flat[+e.value], old = L.all().find(c => c.text === text); if (old) { const {id, u, ...c} = old; L.saveChore(id, {...c, kids: [...Object.keys(c.kids), k]}); } else L.saveChore('', {icon, text, how, when, days, pts, at: Date.now() + n++, kids: [k]}); }); H.close(); },
  chpick: f => { L.put(f.dataset.k, L.monday(), 'pick', f.elements.r.value); H.close(); },
  chsay: f => { const i = $('#t-chsay'), t = i.value.trim(); i.value = ''; if (t) L.put(f.dataset.k, L.monday(), 'say.' + today(), t); },
  chrew: f => { const i = $('#t-chrew'), t = i.value.trim(), r = L.setOf(f.dataset.k).rewards; i.value = ''; if (t && !r.includes(t)) L.saveSet(f.dataset.k, {rewards: [...r, t]}); },
};
// Key Steps adds a player for each child who has a piano record. A child who started without the piano gets an empty one here.
const pianist = k => { if (!store.all('prog').some(p => p.kid === k && p.game === 'piano')) store.set(`prog.piano.${k}.setup`, 'prog', {kid: k, game: 'piano', c: {}, best: {stars: 0, badges: 0}, les: {}, days: {}, miss: {}, bdg: [], log: [], skills: {}, badges: {}, cr: {}, map: {}, hats: {}}); };
export const CHG = {
  chstep: e => { const {id, n, p} = e.dataset, l = stepsAt(id), v = e.value.trim(); if (!v || !l[n]) return; l[n][p] = v; L.saveSteps(id, l); if (p === 'i') stepper(id, e.id); },
  cheasy: e => L.setEasy(e.dataset.k, e.dataset.d, e.checked), chkeep: e => { const {k, id} = e.dataset, l = L.setOf(k).easy.filter(x => x !== id); L.saveSet(k, {easy: e.checked ? [...l, id] : l}); }, chopen: e => L.openGames(e.dataset.k, e.checked), chpaperwon: e => L.paperWon(e.dataset.k, L.monday(), e.checked),
  chpaper: e => L.saveSet(e.dataset.k, {paper: !!e.value}), chstepson: e => L.saveSet(e.dataset.k, {steps: e.checked}), chgames: e => L.saveSet(e.dataset.k, {games: e.value}), chgame: e => { const {k, g} = e.dataset, off = L.setOf(k).off.filter(x => x !== g); L.saveSet(k, {off: e.checked ? off : [...off, g]}); if (g === 'piano' && e.checked) pianist(k); },
  chtheme: e => L.saveSet(e.dataset.k, {theme: e.value}), chlabel: e => L.saveSet(e.dataset.k, {label: e.value.trim()}), chgoal: e => L.saveSet(e.dataset.k, {goal: +e.value}),
  chage: e => { local.set('fam:chage.' + e.dataset.k, e.value); document.querySelectorAll('.chopt[data-age]').forEach(l => { l.hidden = +l.dataset.age > +e.value; }); },
};
