/* Demo families: a made-up family for each setup, with things already done. No screens here.
   The menus and the family itself come from family/family.js. */
import {ALL} from '../world/logic.js';
import {store, kids, settings, today} from '../shared/store.js';
import {GAMES} from '../shared/games.js';
import {STORIES} from '../reading/stories.js';
import * as memory from '../memory/logic.js';
import * as L from '../chores/logic.js';
import {SKILLS, STARTS} from '../math/skills.js';
import {activity, CLASS, LIMITS, MOST, TARGETS, blank, clean, event as saveEvent, kidName, labelOf, mainGoal, newKid, titleOf, write} from '../family/family.js';
export * from '../family/family.js';

export const STARTERS = {
  active: ['One child, busy activities', 'Dance and sports on school nights', () => blank({cover: 'dance', color: 'berry', icon: '🩰', kids: [newKid(1, {theme: 'dance', acts: [['dance', '24'], ['soccer', '6'], ['', '1']], reward: 'Pick the family movie', world: 'peak'})]})],
  two: ['Two kids, different levels', 'One counting, one in 1st grade', () => blank({help: ['learning'], color: 'green', kids: [newKid(1, {age: '7', theme: 'space', acts: [['swim', '3'], ['', '1'], ['', '1']], world: 'space'}), newKid(2, {age: '4', start: 'early', theme: 'dino', acts: [['music', '6'], ['', '1'], ['', '1']], set: 'tidy'})]})],
  blank: ['Blank family', 'Choose everything yourself', () => blank({sample: 'new'})],
};

/* ---------- the made-up family ---------- */
// The PIN is 2580, saved the same scrambled way as a real one. It protects nothing: demos hold no real data.
const PIN = {kind: 'pin', salt: 'demo-family', hash: 'a8e598abd79e37eab6e83ab7591cccbd3c5d9683f0a40c432cb10176cdc0574f', rounds: 150000};
const PETS = {dino: ['trixi', 'necko', 'bonk', 'skye'], space: ['blip', 'gizmo', 'ringo', 'comet'], peak: ['yakko', 'gaida', 'rabi', 'danphe']};
const PIANO = ['black', 'c', 'de', 'fg', 'mc', 'r5', 'walk', 'skip'];
const luck = seed => { let n = 7; for (const c of seed) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0; return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 2 ** 32; }; };
const actDays = v => [...String(v)].map(Number);
const next = (day, days) => { for (let i = 0; i < 8; i++) if (days.includes(L.dow(L.plus(day, i)))) return L.plus(day, i); return day; };

/* Returns [document id, record] pairs. The same setup and start time always give the same family, so changing one
   choice while a demo is running changes only the documents that choice touches. */
export function build(s, at) {
  const out = new Map(), put = (id, k, d) => out.set(id, {k, d, u: at}), now = today(new Date(at)), mon = L.monday(now), names = s.kids.map((_, i) => kidName(s, i));
  const weeks = {new: 0, week: 1, month: 4}[s.sample], begin = s.sample === 'new' ? now : L.plus(mon, -7 * weeks), hour = (d, h) => new Date(d + `T${String(h).padStart(2, '0')}:10:00`).getTime();
  write((id, k, d) => d ? put(id, k, d) : out.set(id, {k, d: {}, u: at, x: 1}), s, at, begin, true);
  if (s.lock === 'pin') put('lock', 'lock', PIN);
  // A couple of ordinary appointments around the activities.
  const event = (id, d) => saveEvent(put, id, d, at);
  event('dentist', {text: `Dentist for ${names[0]}`, date: next(L.plus(now, 2), [1, 3]), time: '15:30', end: '16:15', kids: [s.kids[0].id], by: s.g.find(Boolean)}); event('school', {text: 'School open house', kind: 'date', date: next(L.plus(now, 4), [4]), time: '18:30', end: '19:30'});
  for (const id in s.extra) { const e = s.extra[id], r = out.get(id); if (e === 0) out.delete(id); else if (r && !r.x) r.d = {...r.d, ...e.d}; else if (e.k) put(id, e.k, e.d); } // changes made on other screens
  /* What has been done so far */
  const chores = [...out].filter(([, r]) => r.k === 'chore').map(([id, r]) => ({id, ...r.d}));
  if (weeks) s.kids.forEach((k, i) => {
    const r = luck(k.id + s.sample), mine = chores.filter(c => c.kids?.[k.id]);
    for (let w = 0; w <= weeks; w++) { const week = L.plus(begin, 7 * w), last = w === weeks, m = {}; let max = 0, pts = 0;
      const tick = (c, d) => { m[`t.${c.id}.${c.days === 'once' ? 'week' : d}`] = {v: {on: 1, p: c.pts, n: c.text, d}, at: hour(d, c.when === 'am' ? 7 : 17)}; pts += c.pts; };
      for (const d of L.weekDays(week)) mine.filter(c => L.dueOn(c, k.id, d) && c.days !== 'once').forEach(c => { max += c.pts; if (d < now ? r() < .88 : d === now && c.when === 'am') tick(c, d); });
      mine.filter(c => c.days === 'once').forEach(c => { max += c.pts; const d = L.plus(week, 2); if (d < now) tick(c, d); });
      const need = Math.max(1, Math.ceil(max * +k.goal)); if (max) m.need = {v: need, at: hour(week, 7)}; m.pick = {v: k.reward, at: hour(week, 8)}; if (!last && pts >= need) m.given = {v: 1, at: hour(L.plus(week, 6), 18)};
      const praise = k.acts.some(a => a[0]) ? 'You packed your bag without being asked. That helped us leave on time.' : 'You kept going when it was hard.'; if (last) m['say.' + now] = {v: praise, at: hour(now, 6)};
      put(`chw.${k.id}.${week}.sample`, 'chw', {kid: k.id, week, m}); }
    progress(put, k, s.sample, now, at, r);
  });
  /* To-dos and messages */
  let n = 0; const [a, b = a] = s.g.filter(Boolean), todo = (text, who, due, type, done = false) => put('todo.s' + n, 'todo', {text, who, due, type, done, at: at - 9e6 + n++}), msg = (k, text, by, ago) => put(`${k}.s${n++}`, k, {text, from: by, at: at - ago * 6e4});
  const busy = s.kids.flatMap((k, i) => k.acts.filter(x => x[0]).map(a => ({kid: names[i], name: activity(a)[0], todo: activity(a)[5], days: actDays(a[1])}))), one = names[0], first = busy[0];
  busy.slice(0, 3).forEach((x, i) => { todo(`Drive ${x.kid} to ${x.name.toLowerCase()}`, i % 2 ? b : a, next(now, x.days), 'Activity'); if (i < 2) todo(x.todo, i % 2 ? a : b, L.plus(now, 3 + i), 'Activity'); });
  const GOAL = {evenings: ['Plan three quick dinners', 'Errand'], chores: ['Print the fridge sheet for next week', 'Chore'], learning: ['Look at the progress report together', 'School'], screens: ['Pick a board game for Friday', 'Activity'], together: ['Compare calendars for next week', 'Errand']}[mainGoal(s)];
  todo(GOAL[0], a, next(now, [0]), GOAL[1]); todo('Return library books', b, L.plus(now, 1), 'Errand'); todo('Sign the school form', a, now, 'School', true);
  if (first) msg('msg', `${first.name} is at ${CLASS(first.days[0]) === '17:30' ? '5:30' : '10:30'} on ${L.label(next(now, first.days), {weekday: 'long'})}. Bag by the door, please!`, a, 95);
  msg('msg', s.sample === 'new' ? 'Welcome to our FridgeFort!' : 'I finished my chores before breakfast!', s.sample === 'new' ? a : one, 40); msg('msg', `So proud of you, ${one}.`, b, 25);
  msg('pmsg', {evenings: 'I can do pickup tonight if you start dinner.', chores: 'Mornings are going better with the chart.', learning: 'Ten minutes of math before dinner worked well.', screens: 'Let\'s keep tablets off until the sheet is done.', together: 'Can we go over the week on Sunday night?'}[mainGoal(s)], b, 60);
  return [...out];
}
// Games: a few minutes most days, with numbers that agree with each other on every screen.
function progress(put, k, sample, now, at, r) {
  const long = sample === 'month', span = long ? 28 : 7, days = {}, piano = {}, chess = {}, playing = new Set(k.acts.map(a => a[0])); let total = 0, right = 0;
  for (let i = 1; i <= span; i++) { const d = L.plus(now, -i); if (r() < .75) { const t = 8 + Math.floor(r() * 8), ok = Math.round(t * (.74 + r() * .14)); days[d] = {s: t * 34, t, r: ok}; total += t; right += ok; } if (r() < (playing.has('music') ? .85 : .5)) piano[d] = {s: 300 + Math.floor(r() * 300)}; if (r() < (playing.has('chess') ? .85 : .4)) chess[d] = {s: 240 + Math.floor(r() * 360)}; }
  const start = STARTS[k.start], names = Object.keys(start), skills = {}, share = (n, i) => Math.floor(n / names.length) + (i < n % names.length ? 1 : 0);
  names.forEach((n, i) => { const rate = Math.min(SKILLS[n].max + .99, +(start[n] + (long ? 1.1 : .4) + i % 3 * .15).toFixed(2)); skills[n] = {r: share(right, i), t: share(total, i), rate, best: Math.floor(rate), at: at - 864e5}; });
  const stops = long ? 3 : 1, quests = Math.max(stops * 3, Math.floor(total / 8)), pets = PETS[k.world], fixed = Math.min(total - right, long ? 14 : 5), t0 = at - span * 864e5, badges = {first: t0, ...(right >= 50 ? {r50: t0 + 2e8} : {}), ...(right >= 250 ? {r250: at - 1e8} : {}), ...(quests >= 10 ? {w10: t0 + 3e8} : {}), ...(quests >= 40 ? {w40: at - 1e8} : {}), brave: t0 + 3e8, ...(fixed >= 10 ? {try10: at - 2e8} : {}), ...(long ? {up3: t0 + 6e8, s10: at - 3e8} : {})};
  const map = {}, cr = {}; pets.slice(0, stops + 1).forEach((p, i) => { cr[p] = {g: i ? 6 : long ? 34 : 18, at: t0 + i * 1e8}; }); for (let i = 0; i < stops; i++) { map[k.world + i] = 2; map[k.world + i + 'g'] = 1; }
  put(`prog.math.${k.id}.sample`, 'prog', {kid: k.id, game: 'math', c: {xp: right * 9 + quests * 20, coins: right * 2 + quests * 5, total, right, quests, fixed, ups: long ? 5 : 2}, best: {streak: long ? 11 : 7}, days, skills, badges, cr, map, hats: {}});
  put('pref.' + k.id, 'pref', {theme: k.world, ['b_' + k.world]: pets[0]});
  const done = long ? 9 : 4, best = {}; for (let i = 1; i <= done; i++) best['lv.1-' + i] = i % 3 ? 3 : 2;
  put(`prog.chess.${k.id}.sample`, 'prog', {kid: k.id, game: 'chess', c: {plays: done + 2}, best, days: chess, skills: {}, badges: {}, cr: {}, map: {}, hats: {}});
  const hops = {}, frogs = {}; for (let i = 1; i <= (long ? 6 : 3); i++) hops['lv.1-' + i] = i % 3 ? 3 : 2; for (let i = 3; i <= span; i += 4) frogs[L.plus(now, -i)] = {s: 480};
  put(`prog.checkers.${k.id}.sample`, 'prog', {kid: k.id, game: 'checkers', c: {plays: long ? 8 : 4}, best: hops, days: frogs, skills: {}, badges: long ? {w1: at - 2e8} : {}, cr: {}, map: {}, hats: {}});
  // Countries found: the easiest ones first, some asked twice.
  const n = (long ? 26 : 9) + (k.start === 'early' ? 0 : 6), seen = {}, trips = {}; let tries = 0; ALL.slice(0, n).forEach((c, i) => { const t = 1 + i % 2; tries += t; seen[c.id] = {r: t, t, best: 0, rate: t, at: t0 + i * 1e6}; }); seen.lv = {r: tries, t: tries, best: 1, rate: long ? 3 : k.start === 'early' ? 1.6 : 2.4, at: at - 1e8};
  for (let i = 2; i <= span; i += 3) { const d = L.plus(now, -i), t = Math.floor(tries / Math.ceil((span - 1) / 3)); trips[d] = {s: 180 + t * 12, t, r: t}; }
  put(`prog.world.${k.id}.sample`, 'prog', {kid: k.id, game: 'world', c: {total: tries, right: tries}, best: {}, days: trips, skills: seen, badges: {}, cr: {}, map: {}, hats: {}});
  const garden = {}, dug = {}; ['1-1', '1-2', '1-3', '1-4', ...(long ? ['1-5', '1-6', '1-7', '2-1', '2-2', '4-1'] : [])].forEach((l, i) => { garden['lv.' + l] = i % 3 === 2 ? 2 : 3; });
  for (let i = 3; i <= span; i += 4) dug[L.plus(now, -i)] = {s: 420};
  put(`prog.mancala.${k.id}.sample`, 'prog', {kid: k.id, game: 'mancala', c: {plays: long ? 13 : 5}, best: garden, days: dug, skills: {}, badges: {}, cr: {}, map: {}, hats: {}});
  // Stories read: in order from the child's first level, one each time.
  const first = k.start === 'early' ? 1 : 2, shelf = STORIES.filter(x => x.lv >= first).slice(0, long ? 7 : 3), read = {}; shelf.forEach((x, i) => { read[L.plus(now, -2 - Math.floor(i * (span - 2) / shelf.length))] = {s: 200, t: 1, r: 1}; });
  put(`prog.reading.${k.id}.sample`, 'prog', {kid: k.id, game: 'reading', c: {done: shelf.length, points: 10 * shelf.length, clean: shelf.length}, best: {}, days: read, skills: {lv: {r: shelf.length, t: shelf.length, best: first, rate: first + .7, at: at - 1e8}}, badges: {first: t0, ...(long ? {s5: at - 2e8} : {})}, cr: {}, map: Object.fromEntries(shelf.map(x => [x.id, 1])), hats: {}});
  // Memory boards: from the child's own level, a different set of pictures each time.
  const from = memory.startLevel(k.start), boards = {}, climbed = {}; let height = 0; for (let i = 0; i < (long ? 8 : 3); i++) { const lv = Math.min(memory.TOP, from + Math.floor(i / 4)), stars = i % 3 === 2 ? 2 : 3; boards[`lv.${memory.PICS[i % 4]}.${lv}`] = stars; height += memory.LEVELS[lv - 1].sets * memory.worth(memory.LEVELS[lv - 1], 1) + memory.bonus(stars); climbed[L.plus(now, -2 - Math.floor(i * (span - 2) / (long ? 8 : 3)))] = {s: 210, t: 1}; }
  const mrate = Math.min(memory.TOP, from + (long ? 1 : 0)) + .8, mf = memory.facts({best: {...boards, row: 3}, c: {points: height}});
  put(`prog.memory.${k.id}.sample`, 'prog', {kid: k.id, game: 'memory', c: {plays: Object.keys(boards).length, points: height}, best: {...boards, row: 3}, days: climbed, skills: {lv: {r: Object.keys(boards).length, t: Object.keys(boards).length, best: Math.floor(mrate), rate: mrate, at: at - 1e8}}, badges: Object.fromEntries(memory.BADGES.filter(b => b.test(mf)).map(b => [b.id, at - 2e8])), cr: {}, map: {}, hats: {}});
  const les = {}, last = Object.keys(piano).sort().pop() || now; PIANO.slice(0, long ? 8 : 4).forEach((l, i) => { les[l] = {stars: i % 3 === 2 ? 2 : 3, best: i % 3 === 2 ? 84 : 96, plays: 2, last}; });
  // Screen time: a little more than the playing itself, for maps and menus. Today's is only here, so it does not use up a daily limit.
  const time = {[now]: {math: 540, world: 260}}; for (const [g, ds] of Object.entries({math: days, piano, chess, world: trips, checkers: frogs, mancala: dug, reading: read, memory: climbed})) for (const d in ds) (time[d] ||= {})[g] = Math.round(ds[d].s * 1.15);
  put(`time.${k.id}.sample`, 'time', {kid: k.id, days: time});
  put(`prog.piano.${k.id}.sample`, 'prog', {kid: k.id, game: 'piano', c: {}, best: {stars: Object.values(les).reduce((a, x) => a + x.stars, 0), badges: 0}, les, days: piano, miss: {}, bdg: [], log: [], skills: {}, badges: {}, cr: {}, map: {}, hats: {}});
}

/* ---------- changing a running demo ---------- */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* Reads the running demo back into its setup, so names, chores and looks changed on any screen show up in the form
   and in a saved setup. What was done (finished chores, scores, messages, to-dos) is left out. */
export function capture(setup, at) {
  const s = clean(structuredClone(setup)), was = new Map(build(s, at)), now = kids(), set = settings();
  if (set.title !== titleOf(s)) s.title = set.title || 'plain';
  if (!same(set.grownups, s.g)) s.g = [...set.grownups];
  if (LIMITS[set.limit] && GAMES.every(g => set[g.limit] === set.limit)) s.limit = String(set.limit); if (TARGETS[set.target]) s.target = String(set.target);
  s.kids = s.kids.filter(k => now.some(x => x.id === k.id)); for (const k of now) if (!s.kids.some(x => x.id === k.id) && s.kids.length < MOST) s.kids.push(newKid(1, {id: k.id, name: k.name, start: k.start, set: 'none', label: 'plain'}));
  if (!s.kids.length) s.kids = setup.kids;
  s.kids.forEach((k, i) => { const x = now.find(x => x.id === k.id); if (!x) return; if (x.name !== kidName(s, i)) k.name = x.name; k.start = x.start; const c = store.get('chset.' + k.id); if (!c) return; k.theme = c.theme; k.goal = String(c.goal); k.sheet = c.sheet || ''; if ((c.label || '') !== labelOf(s, i)) k.label = c.label || 'plain'; });
  s.extra = {}; const base = new Map(build(s, at)), KINDS = ['chore', 'chset', 'settings', 'img', 'event'];
  for (const [id, r] of store._raw) { if (!KINDS.includes(r.k)) continue; const b = base.get(id); if (r.x) continue; if (!b) { s.extra[id] = {k: r.k, d: r.d}; continue; }
    const d = Object.fromEntries(Object.entries(r.d).filter(([f, v]) => !same(v, b.d[f]))); if (Object.keys(d).length) s.extra[id] = {d}; }
  for (const [id, r] of base) if (KINDS.includes(r.k) && !store.get(id)) s.extra[id] = 0; // deleted on another screen
  return s;
}
/* Moves a running demo to a new setup. Only what the new choices touch is replaced; the rest of the session stays. */
export function apply(old, s, at) { const a = new Map(build(old, at)), b = new Map(build(s, at));
  for (const [id, r] of b) if (!same(a.get(id), r)) { if (r.x) store.del(id); else if (!same(store.get(id), r.d)) store.set(id, r.k, r.d); }
  for (const id of a.keys()) if (!b.has(id)) store.del(id); }
