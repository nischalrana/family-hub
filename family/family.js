/* Setting up a family: the choices on the forms, checking them, and the documents they turn into. No screens here.
   Demo families (demo/setup.js) and new families (start/start.js) share this file. Every menu reads its options from
   here, so a new activity or look is one more line. */
import {newId, today, names, store, dropKid, START} from '../shared/store.js';
import {GAMES, limitsOf} from '../shared/games.js';
import {START_NAMES} from '../math/skills.js';
import * as L from '../chores/logic.js';
import {THEMES as CHARTS} from '../chores/themes.js';

/* ---------- menus ---------- */
export const PEOPLE = ['Mom', 'Dad', 'Mama', 'Papa', 'Grandma', 'Grandpa', 'Aunt', 'Uncle', 'Guardian'];
export const TITLES = {the2: f => `The ${f} FridgeFort`, hub: f => `${f} FridgeFort`, the: f => `The ${f} Family`, hq: f => `${f} Family HQ`, home: f => `${f} Home Base`, plain: () => 'FridgeFort'};
export const HELP = {evenings: 'Busy weekday evenings', chores: 'Chores and routines', learning: 'Learning a little every day', screens: 'Less screen time', together: 'Keeping every grown-up in the loop'};
export const COVERS = {'': 'Family photos, a new one each visit', hills: 'Mountains', dance: 'Dance stage', sport: 'Sports field', ocean: 'Ocean', space: 'Space', dino: 'Dinosaur valley', race: 'Race track', train: 'Train line', princess: 'Princess castle', unicorn: 'Unicorn meadow', mermaid: 'Mermaid lagoon', fairy: 'Fairy garden'};
export const COLORS = {'': ['Blue', '#1c6fa8'], green: ['Green', '#1f7a45'], teal: ['Teal', '#0c6f7f'], purple: ['Purple', '#6a3fb0'], berry: ['Berry', '#b3264a'], brown: ['Brown', '#8a5200']};
export const ICONS = {'': 'Fort', '🩰': '🩰 Ballet shoes', '⚽': '⚽ Soccer ball', '🏀': '🏀 Basketball', '🎵': '🎵 Music', '🎨': '🎨 Paint', '🐾': '🐾 Paw prints', '🏡': '🏡 House', '⭐': '⭐ Star'};
export const SAMPLE = {week: 'One good week', month: 'A full month', new: 'Just starting, nothing done yet'};
export const DAYS = {1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday', 0: 'Sunday', 24: 'Tue and Thu', 13: 'Mon and Wed', 135: 'Mon, Wed, Fri', 60: 'Sat and Sun'};
// Each activity: name on the form, kind (for the chart name), picture, the child's job, what finished looks like, and the parents' to-do.
export const ACTIVITIES = {
  dance: ['Dance', 'Dance', '🩰', 'Pack my dance bag', 'Shoes, tights, hair tie and water', 'Sign up for the dance recital'],
  gym: ['Gymnastics', 'Sports', '🤸', 'Pack my gymnastics bag', 'Leotard, grips and water', 'Pay the gymnastics fee'],
  soccer: ['Soccer', 'Sports', '⚽', 'Pack my soccer bag', 'Shin guards, cleats and water', 'Bring snacks to the soccer game'],
  ball: ['Baseball or T-ball', 'Sports', '⚾', 'Pack my ball bag', 'Glove, cap and water', 'Wash the ball uniform'],
  hoops: ['Basketball', 'Sports', '🏀', 'Pack my basketball bag', 'Shoes, jersey and water', 'Check the basketball game time'],
  swim: ['Swimming', 'Sports', '🏊', 'Pack my swim bag', 'Suit, goggles and a towel', 'Book the next swim lessons'],
  tennis: ['Tennis', 'Sports', '🎾', 'Pack my tennis bag', 'Racket, shoes and water', 'Book the tennis court'],
  martial: ['Martial arts', 'Sports', '🥋', 'Pack my uniform and belt', 'Uniform folded, belt on top', 'Check the belt test date'],
  skate: ['Skating or hockey', 'Sports', '⛸️', 'Pack my skates', 'Skates, helmet and gloves', 'Get the skates sharpened'],
  music: ['Music lessons', 'Music', '🎹', 'Practice my music', 'Ten calm minutes', 'Ask about the music recital'],
  theater: ['Theater', 'Theater', '🎭', 'Practice my lines', 'Say them once out loud', 'Find a costume for the play'],
  art: ['Art class', 'Art', '🎨', 'Pack my art supplies', 'Pencils, smock and sketchbook', 'Buy more paint'],
  chess: ['Chess club', 'Chess', '♟️', 'Play one chess puzzle', 'Try it before asking for help', 'Sign the chess club form'],
  code: ['Coding or robotics', 'Coding', '🤖', 'Charge my tablet for class', 'Plugged in by dinner', 'Register for robotics'],
  scouts: ['Scouts', 'Scouts', '🏕️', 'Lay out my scout uniform', 'Shirt, sash and book', 'Send in the scout trip form'],
  lang: ['Language class', 'Language', '🗣️', 'Practice my new words', 'Say five words to someone', 'Pay for language class'],
  faith: ['Faith or culture class', 'Class', '📖', 'Pack my class folder', 'Book and pencil inside', 'Plan the class snack'],
  tutor: ['Tutoring or reading help', 'Reading', '📚', 'Read for ten minutes', 'Tell someone the best part', 'Email the tutor about next week'],
};
// "Add your own": the family types the name, kept as a third part of the activity, ['own', days, name].
export const MOST_ACTS = 6, OWN_LENGTH = 30;
export const activity = ([a, , n]) => a === 'own' ? [n, n, '⭐', `Get ready for ${n}`, 'Everything I need by the door', `Check the time for ${n}`] : ACTIVITIES[a];
export const own = (icon, text, how, when, days, pts) => ({icon, text, how, when, days, pts}), ALLWEEK = [0, 1, 2, 3, 4, 5, 6], SCHOOL = [1, 2, 3, 4, 5], NIGHTS = [0, 1, 2, 3, 4];
// A chore the family types on the setup's fourth screen, kept as [chore, how often]. The Parents tab can change the rest.
export const OFTEN = {day: ['Every day', ALLWEEK], school: ['School days', SCHOOL], weekend: ['Weekends', [0, 6]], week: ['Once a week', 'once']};
export const MOST_OWN = 6, JOB_LENGTH = 60;
const typedJob = ([text, often]) => own('⭐', text, '', 'any', OFTEN[often][1], 1);
export const pick = t => { const c = Object.values(L.COMMON).flat().find(c => c[1] === t); return own(c[0], c[1], c[3], c[4], c[5], c[6]); };
const JOBS = Object.values(L.COMMON).flat().map(c => c[1]);
const TOMORROW = own('👗', 'Lay out tomorrow\'s clothes', 'Everything on the chair, down to the socks', 'eve', NIGHTS, 1);
export const SETS = {
  routine: ['Morning and evening routine', () => [pick('Make my bed'), pick('Put my shoes and coat away'), pick('Set the table'), TOMORROW]],
  helper: ['Helping around the house', () => ['Set the table', 'Clear my plate', 'Match the socks', 'Help put groceries away'].map(pick)],
  tidy: ['Tidy room', () => ['Make my bed', 'Put my toys away', 'Put dirty clothes in the hamper', 'Tidy my desk'].map(pick)],
  school: ['School days', () => ['Get dressed by myself', 'Pack my school bag', 'Put my shoes and coat away'].map(pick)],
  pets: ['Pets and plants', () => ['Feed the pet', 'Water the plants', 'Make my bed'].map(pick)],
  none: ['None, just their activities', () => []],
};
export const AGES = Object.fromEntries([3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => [n, `${n} years old`]));
export const MATH = START_NAMES;
export const startFor = age => +age < 6 ? 'early' : +age < 7 ? 'first' : +age < 8 ? 'second' : +age < 9 ? 'third' : +age < 10 ? 'fourth' : 'fifth';
export const WORLDS = {dino: 'Dinosaurs', space: 'Space', peak: 'Mountains'};
export const LABELS = {act: 'Named for their activities', name: 'Named for the child', plain: 'Chores'};
export const SHEETS = {'': 'Automatic, from the math level', pics: 'Big pictures, few words', words: 'More words'};
export const LIMITS = {0: 'No limit', 10: '10 minutes', 15: '15 minutes', 20: '20 minutes', 30: '30 minutes'};
export const OPEN = {show: 'Any time', after: 'After the day\'s chores'};
export const TARGETS = {0.9: 'Gentle', 0.8: 'Balanced', 0.7: 'Challenging'};
export const LOCKS = {open: 'Open, no code needed', pin: 'Show the PIN pad (2580)'};
export const CHART = Object.fromEntries(Object.entries(CHARTS).map(([k, t]) => [k, t.n]));
export const MOST = 6;

/* ---------- a setup ---------- */
export const newKid = (n, p = {}) => ({id: 'kid' + n, name: '', age: '6', start: 'first', acts: [['', '1'], ['', '1'], ['', '1']], theme: 'race', label: 'act', set: 'routine', goal: '0.75', reward: L.REWARDS[0], world: 'dino', sheet: '', jobs: [], own: [], off: [], ...p});
export const blank = p => ({v: 1, id: newId(), family: '', title: 'hub', g: ['Mom', 'Dad'], help: ['evenings'], cover: '', color: '', icon: '', lock: 'open', sample: 'week', limit: '15', open: 'show', target: '0.8', kids: [newKid(1)], extra: {}, ...p});
export const nameOf = s => s.family ? `${s.family} family` : 'Unnamed family';
// Families that gave no name before the app was called FridgeFort have the old name saved as their title. A name a family typed is left alone.
export const pageName = t => !t || t === 'Family Hub' ? 'FridgeFort' : t;
export const titleOf = s => TITLES[s.title] ? (s.family ? TITLES[s.title](s.family) : 'FridgeFort') : pageName(s.title);
export const kidName = (s, i) => s.kids[i].name || (s.kids.length > 1 ? `Explorer ${i + 1}` : 'Big Explorer');
export const labelOf = (s, i) => { const k = s.kids[i]; if (!LABELS[k.label]) return k.label; if (k.label === 'plain') return ''; if (k.label === 'name') return `${kidName(s, i)}'s week`;
  const t = [...new Set(k.acts.filter(a => a[0]).map(a => activity(a)[1]))], say = l => `${l.map((x, n) => n ? x.toLowerCase() : x).join(' and ')} week`;
  return !t.length ? '' : [t.slice(0, 2), t.slice(0, 1)].map(say).find(x => x.length <= 30) || 'My week'; }; // a long name of their own may not fit

/* Setups come back from this device's storage or from a link, so anything that is not on a menu is dropped. */
const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', from = (menu, v, or) => Object.hasOwn(menu, String(v)) ? String(v) : or;
const some = (v, list) => Array.isArray(v) ? list.filter(x => v.includes(x)) : [];
const grown = v => { const l = names(v); return l.length ? l : ['Grown-up']; }; // any number of them, one or more
export const goals = v => Object.keys(HELP).filter(k => [v].flat().includes(k)); // older setups hold one goal as plain text
export const mainGoal = s => goals(s.help)[0] || 'evenings';
const GOALS = Object.fromEntries(L.GOALS);
const typedJobs = v => (Array.isArray(v) ? v : []).filter(Array.isArray).map(([t, o]) => [str(t, JOB_LENGTH), from(OFTEN, o, 'day')]).filter(x => x[0]).slice(0, MOST_OWN);
// Up to six activities, and at least the three places the demo form shows. Their own ones need a name.
const doing = v => { const l = Array.isArray(v) ? v : []; return Array.from({length: Math.min(MOST_ACTS, Math.max(3, l.length))}, (_, n) => { const [a, d, t] = Array.isArray(l[n]) ? l[n] : [], days = /^[0-6]{1,7}$/.test(d) ? String(d) : '1', name = a === 'own' ? str(t, OWN_LENGTH) : '';
  return name ? ['own', days, name] : [from(ACTIVITIES, a, ''), days]; }); };
export function clean(s) {
  const b = blank(), o = {...b, ...(s && typeof s === 'object' ? s : {})}, seen = new Set();
  const list = (Array.isArray(o.kids) ? o.kids : []).slice(0, MOST).map((k, i) => { const d = newKid(i + 1); k = {...d, ...(k && typeof k === 'object' ? k : {})};
    let id = /^\w{1,20}$/.test(k.id) ? k.id : d.id; while (seen.has(id)) id = 'kid' + (seen.size + 1) + newId(); seen.add(id);
    return {id, name: str(k.name, 20), age: from(AGES, k.age, d.age), start: from(MATH, k.start, d.start), acts: doing(k.acts), theme: from(CHART, k.theme, d.theme), label: str(k.label, 30) || 'plain', set: from(SETS, k.set, d.set), goal: from(GOALS, k.goal, d.goal), reward: str(k.reward, 60) || d.reward, world: from(WORLDS, k.world, d.world), sheet: from(SHEETS, k.sheet, ''), jobs: some(k.jobs, JOBS), own: typedJobs(k.own), off: some(k.off, GAMES.map(g => g.id))}; });
  return {v: 1, id: str(o.id, 30) || b.id, family: str(o.family, 30), title: str(o.title, 40) || 'hub', g: grown(o.g), help: goals(o.help).length ? goals(o.help) : b.help, cover: from(COVERS, o.cover, ''), color: from(COLORS, o.color, ''), icon: from(ICONS, o.icon, ''), lock: from(LOCKS, o.lock, 'open'), sample: from(SAMPLE, o.sample, 'week'), limit: from(LIMITS, o.limit, '0'), open: from(OPEN, o.open, 'show'), target: from(TARGETS, o.target, '0.8'), kids: list.length ? list : b.kids, extra: o.extra && typeof o.extra === 'object' ? o.extra : {}};
}
/* A link carries menu choices only. Names, typed text and pictures stay behind. */
const PLAIN = /^Grown-up( \d\d?)?$/;
export function toLink(s) { const c = clean(s), menu = (m, v, or) => from(m, v, or), P = (v, i) => PEOPLE.includes(v) || PLAIN.test(v) ? v : i ? `Grown-up ${i + 1}` : 'Grown-up'; // a typed name becomes a plain one
  const o = {t: menu(TITLES, c.title, 'hub'), g: c.g.map(P), h: c.help, c: c.cover, o: c.color, i: c.icon, l: c.lock, s: c.sample, m: c.limit, d: c.target, k: c.kids.map(k => [k.age, k.start, k.acts.filter(a => a[0] && a[0] !== 'own'), k.theme, menu(LABELS, k.label, 'act'), k.set, k.goal, Math.max(0, L.REWARDS.indexOf(k.reward)), k.world, k.sheet])};
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export function fromLink(t) { try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), P = v => PEOPLE.includes(v) || PLAIN.test(v) ? v : '';
  return clean({title: from(TITLES, o.t, 'hub'), g: Array.isArray(o.g) ? o.g.map(P) : [], help: o.h, cover: o.c, color: o.o, icon: o.i, lock: o.l, sample: o.s, limit: o.m, target: o.d, kids: o.k.map((k, i) => ({id: 'kid' + (i + 1), age: k[0], start: k[1], acts: k[2], theme: k[3], label: from(LABELS, k[4], 'act'), set: k[5], goal: k[6], reward: L.REWARDS[k[7]], world: k[8], sheet: k[9]}))}); } catch { return null; } }

/* ---------- from a setup to saved documents ----------
   Writes what the form asked for and nothing else: players, chores, activities and settings. put(id, kind, data) saves one.
   Demo families add usual class times and a driver (sample: true). A real family fills those in itself. */
const actDays = v => [...String(v)].map(Number), packing = a => { const [, , icon, text, how] = activity(a); return own(icon, text, how, 'pm', actDays(a[1]), 1); };
export const CLASS = d => /^[06]/.test(d) ? '10:30' : '17:30'; // weekends in the morning, school days after work
export const event = (put, id, d, at) => put('event.' + id, 'event', {text: '', kind: 'appt', date: '', to: '', time: '', end: '', repeat: '', days: [], until: '', skip: {}, kids: [], folks: [], by: '', where: '', note: '', secret: false, at, ...d});
export function write(put, s, at, begin, sample = false) {
  const by = names(s.g);
  put('settings', 'settings', {title: titleOf(s), cal: '', links: [], grownups: by, ...limitsOf(+s.limit), target: +s.target, cover: s.cover, color: s.color, icon: s.icon});
  for (const id of ['kid1', 'kid2']) if (!s.kids.some(k => k.id === id)) put('kid.' + id, 'kid', null); // the hub's two placeholder players
  s.kids.forEach((k, i) => {
    k.acts.forEach((x, n) => { const [a, d] = x; if (a) event(put, `${k.id}-${n}`, {text: activity(x)[0], kind: 'activity', date: begin, repeat: 'week', days: actDays(d), kids: [k.id], ...(sample ? {time: CLASS(d), end: CLASS(d).replace(/^\d+/, h => +h + 1), by: by[(i + n) % by.length]} : {})}, at); });
    put('kid.' + k.id, 'kid', {name: kidName(s, i), start: k.start, ord: i + 1});
    put('chset.' + k.id, 'chset', {theme: k.theme, label: labelOf(s, i), goal: +k.goal, rewards: [...new Set([k.reward, ...L.REWARDS])], ...(k.sheet ? {sheet: k.sheet} : {}), ...(s.open === 'show' ? {} : {games: s.open}), ...(k.off.length ? {off: k.off} : {})});
    const jobs = [...SETS[k.set][1](), ...k.jobs.map(pick), ...k.own.map(typedJob), ...packs(k)];
    const ids = new Set(), idOf = (c, n) => { const id = `chore.${k.id}-${c.text.replace(/\W/g, '')}`, one = ids.has(id) ? `${id}${n}` : id; ids.add(one); return one; }; // names in other alphabets can look alike here
    jobs.forEach((c, n) => put(idOf(c, n), 'chore', {...c, at: at + i * 100 + n, kids: {[k.id]: begin}}));
  });
}

/* ---------- a new family's answers ----------
   While the form is being filled in, a child's theme and jobs can still be empty. These choose something sensible,
   and the form shows every choice before it is used. */
export const GRADES = {4: 'PreK (ages 3 to 5)', 5: 'Kindergarten (ages 5 to 6)', 6: '1st grade (ages 6 to 7)', 7: '2nd grade (ages 7 to 8)', 8: '3rd grade (ages 8 to 9)', 9: '4th grade (ages 9 to 10)', 10: '5th grade (ages 10 to 11)'}; // saved as the youngest usual age, and 4 for PreK
const PLANS = {
  evenings: ['Pack my school bag', 'Set the table', 'Clear my plate', 'Put my toys away', 'Put dirty clothes in the hamper'],
  chores: ['Make my bed', 'Set the table', 'Put dirty clothes in the hamper', 'Clear my plate', 'Put my toys away'],
  learning: ['Pack my school bag', 'Make my bed', 'Tidy my desk', 'Put my shoes and coat away', 'Put my toys away'],
  screens: ['Make my bed', 'Put my shoes and coat away', 'Set the table', 'Water the plants', 'Help make a meal'], // the first two hold back the games
  together: ['Make my bed', 'Clear my plate', 'Pack my school bag', 'Put my shoes and coat away', 'Put my toys away'],
};
// Every common chore that suits a child's age, the best matches for the family's goals first. Several goals take turns.
// "Less screen time" goes first, because its chores are the daytime ones that games wait for.
export const fitting = (age, help) => { const l = Object.values(L.COMMON).flat().filter(c => c[2] <= age).map(c => c[1]), g = goals(help).sort((a, b) => (b === 'screens') - (a === 'screens'));
  const top = [...new Set([0, 1, 2, 3, 4].flatMap(n => g.map(k => PLANS[k][n])))].filter(t => l.includes(t)); return [...top, ...l.filter(t => !top.includes(t))]; };
export const suggested = (age, help) => fitting(age, help).slice(0, 3); // a few done well stick better than many
export const packs = k => k.acts.filter(a => a[0]).map(packing);
// Games that open after chores wait only for morning and daytime ones, so a child with none of those never waits.
export const waits = k => [...k.jobs.map(pick), ...(k.own || []).map(typedJob)].some(c => c.days !== 'once' && c.when !== 'eve');
// Setup shows ten themes, to keep the page short. The rest stay on the Parents tab, so nothing here may suggest one.
export const SETUP_THEMES = ['race', 'princess', 'dino', 'unicorn', 'space', 'mermaid', 'dance', 'sport', 'doll', 'train'];
export const themeFor = (k, i) => { const kinds = k.acts.map(a => activity(a)?.[1]); return kinds.includes('Dance') ? 'dance' : kinds.includes('Sports') ? 'sport' : ['train', 'mermaid', 'unicorn', 'space', 'dino', 'race'][i % 6]; };
/* The youngest children start with three games they can play by touch and picture. The form offers the rest as "Better with a grown-up". */
export const LITTLE = ['math', 'memory', 'mancala'];
export const little = age => +age === 4, offFor = age => little(age) ? GAMES.map(g => g.id).filter(id => !LITTLE.includes(id)) : [];
export const playFor = help => goals(help).includes('screens') ? {open: 'after', limit: '10'} : {open: 'show', limit: '15'};
/* The top of the page. "Smith" becomes "The Smith FridgeFort"; words that already read like a title stay as typed. */
export const topOf = v => { v = v.trim(); if (!v) return {family: '', title: 'hub'}; if (/\b(famil(y|ies)|hub|fridge ?fort|homes?|house|household|hq|crew|team|clan)\b/i.test(v)) return {family: v.replace(/^the\s+/i, '').replace(/(\s+(family|hub|fridge ?fort|home|house|household|hq|base))+$/i, '').slice(0, 30), title: v}; return {family: v.replace(/^the\s+/i, ''), title: 'the2'}; };
/* Turns finished answers into a setup. */
export function finish(d) { const play = playFor(d.help);
  return clean({...d, ...topOf(d.family), sample: 'new', lock: 'open', open: d.open || play.open, limit: d.limit || play.limit, extra: {},
    kids: d.kids.map((k, i) => { const theme = k.theme || themeFor(k, i); const age = GRADES[k.age] ? k.age : '6'; return {...k, age, start: startFor(age), set: 'none', jobs: k.jobs || suggested(+age, d.help), theme, world: ['space', 'dino'].includes(theme) ? theme : 'peak'}; })}); }
/* ---------- a finished setup, for another device ----------
   Holds every answer from the five screens, names and typed words included, and where feedback goes. It travels after the #
   of a link, which browsers do not send to the website. Chores are saved as a short code made from their words, so a new
   chore in the list never changes what an old link means. The last three characters catch a link that was cut off or changed. */
const MARK = 46656, mark = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return (h % MARK).toString(36).padStart(3, '0'); };
export const JOB_CODES = Object.fromEntries(JOBS.map(t => [mark(t), t]));
const to64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), from64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const through = async (b, stream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(stream)).arrayBuffer());
/* The answers as the five screens hold them, from a finished setup. */
export const answersOf = s => ({help: [...s.help], family: s.title === 'the2' ? s.family : s.title === 'hub' ? '' : s.title, g: [...s.g], open: s.open, limit: s.limit,
  kids: s.kids.map((k, i) => ({...newKid(i + 1), name: k.name, age: GRADES[k.age] ? k.age : '6', acts: k.acts.filter(a => a[0]).map(a => [...a]), theme: k.theme, jobs: [...k.jobs], own: k.own.map(x => [...x]), off: [...k.off]}))});
// A hub started from a backup never had these answers, so there is nothing true to send.
export const hasAnswers = s => !!s?.kids?.length && s.kids.every(k => k.set === 'none');
export async function toSetup(s, to = '') { const a = answersOf(clean(s)), codeOf = t => mark(t);
  const b = new TextEncoder().encode(JSON.stringify([a.family, a.g, a.help, a.open, a.limit, to, a.kids.map(k => [k.name, k.age, k.acts, k.theme, k.jobs.map(codeOf), k.off, ...(k.own.length ? [k.own] : [])])]));
  let t = 'a' + to64(b); // most families. Only a very long one is squeezed, because older browsers cannot open that kind.
  if (t.length > 600 && globalThis.CompressionStream) try { const z = 'b' + to64(await through(b, new CompressionStream('deflate-raw'))); if (z.length < t.length) t = z; } catch {}
  return t + mark(t); }
/* Finds a setup in a link, or in a message with a link in it. Returns {s, to}, or null when it is damaged. */
export async function fromSetup(text) { text = String(text ?? '').slice(0, 2e4);
  for (const x of [text, text.replace(/\s+/g, '')]) try { const t = /setup(?:=|%3D)([\w-]{8,16000})/i.exec(x)?.[1]; if (!t || mark(t.slice(0, -3)) !== t.slice(-3)) continue;
    let b = from64(t.slice(1, -3)); if (t[0] === 'b') b = await through(b, new DecompressionStream('deflate-raw')); else if (t[0] !== 'a') continue;
    const [family, g, help, open, limit, to, l] = JSON.parse(new TextDecoder().decode(b)); if (!Array.isArray(l) || !l.length) continue;
    const s = finish({family: String(family), g, help, open, limit, kids: l.map(([name, age, acts, theme, jobs, off, own], i) => ({id: 'kid' + (i + 1), name, age, acts, theme, jobs: jobs.map(c => JOB_CODES[c]), own, off}))});
    return {s, to: String(to ?? '')}; } catch {}
  return null; }
/* A family from a backup file, to start on a device that has none: {setup, docs, kids}. Throws when the file is not a backup. */
export function fromBackup(j) {
  const l = store.readBackup(j); if (!l.length) throw Error('This backup is empty.');
  const docs = l.map(r => [r.id, {k: r.k, d: r.d, u: r.u}]), kids = l.filter(r => r.k === 'kid').map(r => ({id: r.id.slice(4), name: str(r.d.name, 20), ord: r.d.ord || 9})).sort((a, b) => a.ord - b.ord);
  // The hub's two placeholder players would join a family that has neither. Older backups do not list who was removed, so a player with nothing saved counts as gone.
  if (kids.length) for (const id of ['kid1', 'kid2']) if (!kids.some(k => k.id === id) && (Array.isArray(j.gone) ? j.gone.includes('kid.' + id) : !JSON.stringify(l).includes(id))) docs.push(['kid.' + id, {k: 'kid', d: {}, u: Math.max(...l.map(r => r.u)), x: 1}]);
  return {setup: clean({title: 'hub', g: l.find(r => r.id === 'settings')?.d.grownups, kids, sample: 'new', lock: 'open'}), docs, kids};
}
/* Adds a backup to this hub and returns how many items were new or changed. A family that moves in from a trial has already
   typed names here, and that record is newer than its settings in the backup. So while no player has anything saved here, the
   backup's settings come too, and only choices made here win over them. The placeholder players the family never had go. */
const PLAYER = ['kid', 'chore', 'chset', 'chw', 'pref', 'prog', 'care'];
export function addBackup(j) {
  const empty = ![...store._raw.values()].some(r => PLAYER.includes(r.k)), mine = store.get('settings'), {docs} = fromBackup(j), n = store.importAll(j);
  if (!empty) return n;
  const theirs = docs.find(([id]) => id === 'settings')?.[1].d;
  if (mine && theirs) { const own = Object.fromEntries(Object.entries(mine).filter(([k, v]) => k !== 'grownups' && v && JSON.stringify(v) !== JSON.stringify(START[k]))), g = names([...(theirs.grownups || []), ...(mine.grownups || [])]);
    store.set('settings', 'settings', {...mine, ...theirs, ...own, ...(g.length ? {grownups: g} : {})}); }
  for (const [id, r] of docs) if (r.x) dropKid(id.slice(4));
  return n;
}
/* A blank-slate family: what they chose, with no made-up messages, to-dos, scores or times. Returns [document id, record] pairs. */
export function family(s, at) { const out = [], put = (id, k, d) => out.push([id, d ? {k, d, u: at} : {k, d: {}, u: at, x: 1}]);
  write(put, s, at, today(new Date(at))); for (const k of s.kids) { put('pref.' + k.id, 'pref', {theme: k.world, reading: {lv: Math.min(6, Math.max(1, k.age - 4)), auto: true, at}}); // stories start at the child's grade, then follow their reading
    // Key Steps keeps its own players and adds one for each child who has a piano record, so an empty one puts their name there.
    if (!k.off.includes('piano')) put(`prog.piano.${k.id}.setup`, 'prog', {kid: k.id, game: 'piano', c: {}, best: {stars: 0, badges: 0}, les: {}, days: {}, miss: {}, bdg: [], log: [], skills: {}, badges: {}, cr: {}, map: {}, hats: {}}); }
  return out; }
