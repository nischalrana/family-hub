import {SKILLS, openRatings, cap, nextRating, pickSkill, makeQuestion, finished, sameAnswer, spoken} from './skills.js';
import {TOPICS, TOP, ratings, ready, nextTopic, challengeQuestion} from './challenge.js';
import {CREATURES, HATS, STAGES, GROW, stageOf, creature, THEMES, scene} from './art.js';
import {store, kids, settings, prefs, savePrefs, progress, slice, saveSlice, today} from '../shared/store.js';
import {startCloud} from '../shared/cloud.js';
import {askParent} from '../shared/unlock.js';
import {track} from '../shared/screen.js';
import {HOUSE, toGames} from '../shared/games.js';
import {speech, TALK} from '../shared/speech.js';
import {levels, trail} from '../shared/back.js';
import {games} from '../chores/logic.js';
import {cue} from '../shared/fit.js';

const $ = s => document.querySelector(s), app = $('#app'), over = $('#over'), G = 'math', HARD = 'challenge';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const PETS = th => Object.keys(CREATURES).filter(k => CREATURES[k].th === th);
export const RANKS = [[0, 'Explorer'], [300, 'Scout'], [900, 'Ranger'], [2000, 'Hero'], [4000, 'Master'], [7500, 'Champion']];
const rankOf = x => { let i = 0; while (RANKS[i + 1] && x >= RANKS[i + 1][0]) i++; return i; };
const STOPS = {
  dino: [['Fern Gate', 'trixi', 'The valley is waking up. Someone left tracks in the mud. Let\u2019s follow them!'], ['Splash Lake', 'necko', 'The lake path is blocked by fallen logs. The lake creatures need a hand.'], ['Boulder Hill', 'bonk', 'Rocks keep rolling down the hill. Who is bumping them?'], ['Windy Cliff', 'skye', 'High on the cliff, something with big wings lost its nest.'], ['Crystal Cave', 'plato', 'The cave glows with shapes. A shy creature is hiding inside.'], ['Volcano Top', 'rumble', 'The volcano is grumbling. Or is that somebody\u2019s tummy?']],
  space: [['Launch Pad', 'blip', 'A tiny voice is beeping near the launch pad. It wants to play!'], ['Robot Works', 'gizmo', 'The robot shop is a mess. Bolts are everywhere!'], ['Ring Road', 'ringo', 'Somebody is spinning around the ring road much too fast.'], ['Comet Trail', 'comet', 'A star fell out of line. Can you help it find the trail?'], ['Moon Sea', 'jellow', 'The moon sea is glowing tonight. Something is floating in it.'], ['Star Tower', 'nova', 'A space cat guards the tower. She only opens it for a good story.']],
  peak: [['Yak Meadow', 'yakko', 'Bells are ringing in the meadow. A woolly friend is stuck in the flowers.'], ['River Grass', 'gaida', 'The tall grass is shaking. Something big and gentle lives here.'], ['Red Forest', 'rabi', 'The rhododendrons are blooming. Who is napping in the branches?'], ['Flag Bridge', 'danphe', 'The flags on the bridge got tangled. A bright bird saw it happen.'], ['Snow Ridge', 'tashi', 'There are soft paw prints in the snow. Step quietly.'], ['Sky Camp', 'yeti', 'At the top of the trail, somebody left giant footprints and warm dumplings.']],
};
const BADGES = {
  first: ['First Win', 'Win a battle', p => p.c.quests >= 1], w10: ['Trail Blazer', 'Win 10 battles', p => p.c.quests >= 10], w40: ['Quest Legend', 'Win 40 battles', p => p.c.quests >= 40],
  r50: ['Sharp Thinker', '50 right answers', p => p.c.right >= 50], r250: ['Number Star', '250 right answers', p => p.c.right >= 250], s10: ['On a Roll', '10 right in a row', p => p.best.streak >= 10],
  try10: ['Never Gives Up', 'Fix 10 answers on a second try', p => p.c.fixed >= 10], up3: ['Skill Climber', 'Reach 3 new skill levels', p => p.c.ups >= 3], up12: ['Skill Champion', 'Reach 12 new skill levels', p => p.c.ups >= 12],
  brave: ['Growing Up', 'Help a creature grow', p => Object.values(p.cr).some(c => c.g >= GROW[1])], mighty: ['Mighty Friend', 'Grow a creature all the way', p => Object.values(p.cr).some(c => c.g >= GROW[2])],
  dino: ['Dino Keeper', 'Befriend all 6 dinosaurs', p => PETS('dino').every(k => p.cr[k])], space: ['Star Keeper', 'Befriend all 6 space friends', p => PETS('space').every(k => p.cr[k])], peak: ['Mountain Keeper', 'Befriend all 6 mountain friends', p => PETS('peak').every(k => p.cr[k])],
  dare: ['Challenger', 'Win a challenge battle', p => p.c.dares >= 1], dare10: ['Challenge Champion', 'Win 10 challenge battles', p => p.c.dares >= 10],
  team: ['Super Team', 'Win a battle together', p => p.c.team >= 1],
};
let kid = null, view = 'who', B = null, pickHat = null, shown = 0, lastBeat = 0, extra = 0;
const K = () => kids().find(k => k.id === kid), P = (id = kid) => progress(G, id), pf = (id = kid) => prefs(id);
const buddyOf = (id, th = pf(id).theme) => { const b = pf(id)['b_' + th], p = P(id); return b && p.cr[b] ? b : PETS(th).find(k => p.cr[k]); };
const edit = (id, f) => { const s = slice(G, id); f(s); saveSlice(G, id, s); };
const inc = (t, k, n = 1) => t[k] = (t[k] || 0) + n;
const loves = (id, k, r = ratingsOf(id)) => { const c = CREATURES[k]; return r[c.up] && (r[c.sk] || 0) >= SKILLS[c.sk].max ? c.up : c.sk; };
const pet = (id, k, o = {}) => creature(k, stageOf(P(id).cr[k]?.g || 0), {hat: pf(id)['h_' + k], ...o});

/* ---------- sound and speech ---------- */
let ac, musicT; const audio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} return ac; };
function tone(f, at = 0, d = .16, v = .12, type = 'triangle') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); }
const SFX = {yes: [523, 659, 784], no: [330, 294], win: [523, 659, 784, 1047, 784, 1047], tap: [440], grow: [392, 494, 587, 784, 988]};
const sfx = n => { if (kid && !pf().sound) return; SFX[n].forEach((f, i) => tone(f, i * .09, .2)); };
function music() { clearInterval(musicT); if (!kid || !pf().music) return; const n = THEMES[pf().theme].notes; let i = 0; const seq = [0, 2, 4, 2, 1, 3, 4, 3]; musicT = setInterval(() => { if (document.hidden || !audio()) return; tone(n[seq[i % 8]], 0, .7, .03, 'sine'); if (i % 4 === 0) tone(n[0] / 2, 0, 1.4, .035, 'sine'); i++; }, 420); }
const reader = speech({who: () => B ? B.ids[B.turn] : kid, lines: {story: 'Once upon a time, a little creature learned to count.', fairy: 'Hello, math hero! Let’s make a new friend!', wizard: 'Ahh. Every great number begins with one.', mouse: 'Squeak! Two cheeses plus two cheeses, please!', giant: 'Fee, fi, fo, fum. I can count on every thumb.', robot: 'Beep boop. Two plus two is four.'}});
function say(t, force) { if (!force && (!kid || !pf().read)) return; reader.read(spoken(t).replace(/−/g, 'minus').replace(/¢/g, ' cents').replace(/\$1\.00/g, 'one dollar'), {rate: .93}); }

/* ---------- screens ---------- */
const paint = th => { const t = THEMES[th]; for (const k of ['ink', 'main', 'hot']) document.body.style.setProperty('--' + k, t[k]); document.querySelector('meta[name=theme-color]').content = t.main; };
const sheet = h => { over.innerHTML = `<div class="card" role="dialog" aria-modal="true">${h}</div>`; over.hidden = false; over.querySelector('button')?.focus({preventScroll: true}); };
const shut = () => { over.hidden = true; over.innerHTML = ''; };
const btn = (a, t, c = '', d = '') => `<button class="btn ${c}" data-a="${a}" ${d}>${t}</button>`;
function go(v) { view = v; shut(); render(); }
function render() { if (view !== 'who' && !K()) { kid = null; view = 'who'; } paint(kid ? pf().theme : 'peak'); app.innerHTML = VIEWS[view](); if (view === 'map') layMap(); trail(); }
const home = c => window.NOHUB ? '' : toGames(c); // the same way out on every screen
const topbar = () => { const p = P(), x = p.c.xp || 0, r = rankOf(x), nx = RANKS[r + 1], b = buddyOf(kid);
  return `<header class="top">${home()}${TALK}<div class="face">${b ? pet(kid, b, {label: false}) : ''}</div><div><b>${esc(K().name)}</b><small>${RANKS[r][1]}${nx ? `, ${nx[0] - x} points to ${nx[1]}` : ''}</small><div class="xp"><i style="width:${nx ? 100 * (x - RANKS[r][0]) / (nx[0] - RANKS[r][0]) : 100}%"></i></div></div><div class="coin" aria-label="${p.coins} coins"><i></i>${p.coins}</div></header>`; };
const nav = () => `<nav class="nav">${[['map', 'Map'], ['pets', 'Friends'], ['badges', 'Badges'], ['worlds', 'Worlds']].map(([v, n]) => `<button data-a="nav" data-v="${v}" ${view === v ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>`;
const VIEWS = {
  who() { const ks = kids(); return scene('peak') + `<section class="view who">${home('corner')}<h1>Creature Math Quest</h1><div class="kids">${ks.map((k, i) => `<button data-a="kid" data-k="${esc(k.id)}">${buddyOf(k.id) ? pet(k.id, buddyOf(k.id), {label: false}) : creature(['tashi', 'rabi', 'yakko'][i % 3], 0, {label: false})}${esc(k.name)}<small>${RANKS[rankOf(P(k.id).c.xp || 0)][1]}</small></button>`).join('')}</div><div class="row">${ks.length > 1 ? btn('team', 'Play together', 'alt') : ''}</div></section>`; },
  map() { const th = pf().theme, p = P(); return scene(th) + `<section class="view">${topbar()}<div class="map"><svg class="path" aria-hidden="true"></svg>${STOPS[th].map(([n, c], i) => { const key = th + i, w = Math.min(2, p.map[key] || 0), done = p.map[key + 'g'], open = !i || p.map[th + (i - 1) + 'g']; return `<button class="stop ${open && !done ? 'now' : ''} ${p.cr[c] ? '' : 'new'}" data-a="stop" data-i="${i}" ${open ? '' : 'disabled'} aria-label="${n}${open ? '' : ', locked'}"><div class="pips">${[0, 1, 2].map(j => `<i class="${j < w || (j === 2 && done) ? 'on' : ''}"></i>`).join('')}</div>${creature(c, 0, {label: false})}<span>${n}</span></button>`; }).join('')}</div>${nav()}</section>`; },
  pets() { const p = P(), th = pf().theme, b = buddyOf(kid), h = pf()['h_' + b]; return `<section class="view">${topbar()}<div class="page"><h2>${THEMES[th].n} friends</h2><p>Tap a friend to travel with. Friends grow when you practice their favorite skill.</p><div class="grid">${PETS(th).map(k => { const c = p.cr[k], g = c?.g || 0, s = stageOf(g); return c ? `<button class="pet" data-a="buddy" data-k="${k}" aria-pressed="${k === b}">${pet(kid, k, {label: false})}${STAGES[s]} ${CREATURES[k].n}<small>Loves ${SKILLS[loves(kid, k)].n.toLowerCase()}</small><small>${s < 2 ? `${GROW[s + 1] - g} more to grow` : 'All grown!'}</small></button>` : `<div class="pet no">${creature(k, 0, {label: false})}?<small>Find at ${STOPS[th].find(x => x[1] === k)[0]}</small></div>`; }).join('')}</div>${b ? `<h2>Hats for ${CREATURES[b].n}</h2><div class="grid">${Object.entries(HATS).map(([k, x]) => `<button class="pet" data-a="hat" data-k="${k}" aria-pressed="${h === k}">${creature(b, stageOf(p.cr[b].g), {hat: k, label: false})}${x.n}<small>${p.hats[k] ? (h === k ? 'Wearing it. Tap to take off' : 'Tap to wear') : `<i class="ci"></i> ${x.cost} coins`}</small></button>`).join('')}</div>` : ''}</div>${nav()}</section>`; },
  badges() { const p = P(), x = p.c.xp || 0, r = rankOf(x); return `<section class="view">${topbar()}<div class="page"><h2>${Object.keys(p.badges).length} of ${Object.keys(BADGES).length} badges</h2><div class="medals">${Object.entries(BADGES).map(([k, [n, d]]) => `<div class="medal ${p.badges[k] ? '' : 'no'}"><svg viewBox="0 0 60 64" aria-hidden="true"><path d="M16 34L8 62l12-5 6 7 6-22zM44 34l8 28-12-5-6 7-6-22z" fill="${p.badges[k] ? 'var(--main)' : '#b5bec7'}"/><circle cx="30" cy="25" r="23" fill="${p.badges[k] ? '#ffc72c' : '#cfd6dd'}"/><path d="M30 11l4.300 9 10 1.300-7.300 6.800 1.900 9.900-8.900-4.900-8.900 4.900 1.900-9.900-7.300-6.800 10-1.300z" fill="#fff"/></svg><div><b>${n}</b>${d}</div></div>`).join('')}</div><h2>Your bests</h2><div class="got"><span>Longest streak: ${p.best.streak || 0}</span><span>Right answers: ${p.c.right || 0}</span><span>Battles won: ${p.c.quests || 0}</span><span>Rank: ${RANKS[r][1]}</span></div></div>${nav()}</section>`; },
  worlds() { const f = pf(); return `<section class="view">${topbar()}<div class="page"><h2>Pick a world</h2><p>Your rank, coins, badges and math skills come with you.</p><div class="worlds">${Object.keys(THEMES).map(t => `<button data-a="theme" data-t="${t}" aria-pressed="${t === f.theme}">${scene(t)}<span>${THEMES[t].n}</span></button>`).join('')}</div><h2>Sound</h2>${[['read', 'Read questions aloud'], ['sound', 'Sound effects'], ['music', 'Music']].map(([k, n]) => `<label class="tog">${n}<input type="checkbox" id="tg-${k}" data-pref="${k}" ${f[k] ? 'checked' : ''}></label>`).join('')}<div>${btn('switch', 'Change player', 'alt')}</div></div>${nav()}</section>`; },
  battle: () => battleV(),
};
function layMap() { const m = $('.map'); if (!m) return; const w = m.clientWidth, h = m.clientHeight, tall = h > w * 1.05;
  const pt = tall ? [[24, h < 460 ? 82 : 88], [72, 76], [28, 59], [74, 44], [28, 29], [70, 13]] : [[10, 72], [26, 36], [43, 70], [59, 34], [75, 68], [90, 32]];
  if (w < 480) for (const p of pt) p[0] = Math.max(14, Math.min(86, p[0]));
  m.querySelectorAll('.stop').forEach((s, i) => { s.style.left = pt[i][0] + '%'; s.style.top = pt[i][1] + '%'; });
  const q = pt.map(([x, y]) => [x * w / 100, y * h / 100]); let d = `M${q[0]}`; for (let i = 1; i < 6; i++) { const [a, b] = q[i - 1], [x, y] = q[i]; d += tall ? `C${a} ${(b + y) / 2} ${x} ${(b + y) / 2} ${x} ${y}` : `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; }
  const s = $('.path'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.innerHTML = `<path d="${d}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 24"/>`; }
addEventListener('resize', () => { layMap(); fitQ(); }); document.fonts?.ready.then(() => fitQ());

function starter() { const th = pf().theme, c = [STOPS[th][0][1], STOPS[th][1][1], STOPS[th][2][1]]; sheet(`<h2>Who will travel with you?</h2><div class="quests">${c.map(k => `<button data-a="start" data-k="${k}">${creature(k, 0, {label: false})}${CREATURES[k].n}<small>Loves ${SKILLS[loves(kid, k)].n.toLowerCase()}</small></button>`).join('')}</div>${window.NOHUB ? '' : `<div class="row">${home()}</div>`}`); say('Who will travel with you?'); }
const ratingsOf = id => { const p = P(id), o = {}; for (const k in p.skills) if (p.skills[k].rate) o[k] = p.skills[k].rate; return openRatings(o, kids().find(k => k.id === id)?.start); };
const hardOf = id => ratings(progress(HARD, id).skills, kids().find(k => k.id === id)?.start), namesOf = q => (TOPICS[q.skill] || SKILLS[q.skill]).levels;
const lastAt = id => Object.fromEntries(Object.entries(P(id).skills).map(([k, v]) => [k, v.at]));
function stopSheet(i) { const th = pf().theme, [n, c, story] = STOPS[th][i], p = P(), w = p.map[th + i] || 0, done = p.map[th + i + 'g'];
  if (w >= 2 && !done) { say(`${CREATURES[c].n} wants to meet you!`); return sheet(`<h2>${CREATURES[c].n} is here!</h2><div class="big">${creature(c, 1)}</div><p>Win this friendly battle to finish ${n}.</p><div class="row">${btn('fight', 'Let\u2019s go!', '', `data-i="${i}" data-s="${loves(kid, c)}" data-g="1" data-f="${c}"`)}${btn('close', 'Not yet', 'alt')}</div>`); }
  const r = ratingsOf(kid), at = lastAt(kid), all = Object.keys(r), going = all.filter(k => !finished(k, r)), open = going.length > 1 ? going : all, fav = loves(kid, c), a = r[fav] ? fav : open[0], b = open.filter(k => k !== a).sort((x, y) => (at[x] || 0) - (at[y] || 0) || Math.random() - .5)[0], wild = PETS(th).filter(k => k !== buddyOf(kid)), dare = ready(K().start, r);
  sheet(`<h2>${n}</h2><p>${story}</p><h3>Pick your path</h3><div class="quests ${dare ? 'four' : ''}">${[a, b, 'mix'].map((s, j) => { const f = wild[(i + j + w) % wild.length]; return `<button data-a="fight" data-i="${i}" data-s="${s}" data-f="${f}">${creature(f, 0, {label: false})}${s === 'mix' ? 'Surprise mix' : `Mostly ${SKILLS[s].n.toLowerCase()}`}<small>${s === 'mix' ? 'A bit of everything, 5 extra coins' : `${SKILLS[s].levels[Math.floor(r[s]) - 1]}, with some review`}</small></button>`; }).join('')}${dare ? `<button class="dare" data-a="fight" data-i="${i}" data-s="${HARD}" data-f="${wild[(i + 3 + w) % wild.length]}">${creature(wild[(i + 3 + w) % wild.length], 1, {label: false})}Challenge<small>4th and 5th grade, 10 extra coins</small></button>` : ''}</div>${btn('close', 'Back to map', 'alt')}`); say(story + ' Pick your path.'); }

/* ---------- battle ---------- */
function limitHit(ids) { const lim = settings().limit; if (!lim) return false; return ids.some(id => ((P(id).days[today()]?.s || 0) / 60) >= lim + extra); }
// Some children's games wait for their chores. A grown-up can open them from here too.
const waiting = ids => !extra && ids.map(id => games(id, 'math')).find(g => !g.open);
function choresFirst(g) { const t = g.hide ? 'Games are closed today.' : 'Chores first, then games.'; sheet(`<h2>${t}</h2><div class="big">${creature('rabi', 1)}</div><p>${g.left ? `${g.left} to go. ` : ''}Your friends will wait for you.</p><div class="row">${btn('home', 'OK')}${btn('more', 'Grown-up: open for now', 'alt')}</div>`); say(t); }
function rest() { sheet(`<h2>Time for a break</h2><div class="big">${creature('rabi', 1)}</div><p>Great playing today! Your friends are resting too. They will be here next time.</p><div class="row">${btn('home', 'All done')}${btn('more', 'Grown-up: 10 more minutes', 'alt')}</div>`); say('Great playing today! Time for a break.'); }
function fight(o) { const ids = o.ids || [kid]; const g = waiting(ids); if (g) return choresFirst(g); if (limitHit(ids)) return rest();
  const hp = o.ids ? 10 : (K().start === 'early' ? 5 : 7) + (o.guard ? 2 : 0);
  B = {ids, turn: 0, foe: o.foe, foeStage: o.guard || o.ids ? 1 : 0, hp, max: hp, hearts: 5, focus: o.focus, hard: o.focus === HARD, stop: o.stop, guard: o.guard, th: pf(ids[0]).theme, streak: {}, redo: [], n: 0, coins: 0, xp: 0, ups: [], before: Object.fromEntries(ids.map(id => [id, P(id)])), asked: new Set()};
  kid = ids[0]; view = 'battle'; shut(); render(); lastBeat = Date.now(); ask(); }
const who = () => B.ids[B.turn];
const bar = (n, m) => `<div class="bar">${Array.from({length: m}, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
function battleV() { return `<section class="view battle"><div class="field">${scene(B.th)}<button class="tohub corner" data-a="quit">${window.NOHUB ? 'Leave' : `${HOUSE}<span>Games</span>`}</button>${TALK}<div class="side me" id="me"></div><div class="side foe" id="foe"></div></div><div class="ask" id="ask"></div></section>`; }
function sides() { const id = who(), b = buddyOf(id) || PETS(pf(id).theme)[0]; $('#me').innerHTML = `<div class="tag">${esc(kids().find(k => k.id === id).name)}${B.ids.length > 1 ? '\u2019s turn' : ''}${bar(B.hearts, 5)}</div>${pet(id, b, {label: false})}`; $('#foe').innerHTML = `<div class="tag">${CREATURES[B.foe].n}${bar(B.hp, B.max)}</div>${creature(B.foe, B.foeStage, {flip: true, label: false})}`; }
function ask() { const id = who(), r = B.hard ? hardOf(id) : ratingsOf(id); let s, q, tries = 0;
  const i = B.redo.findIndex(x => x.id === id && x.n <= B.n); s = i >= 0 ? B.redo.splice(i, 1)[0].s : B.hard ? nextTopic(Object.fromEntries(Object.entries(progress(HARD, id).skills).map(([k, v]) => [k, v.at]))) : pickSkill(B.focus, r, lastAt(id), !B.n);
  do q = B.hard ? challengeQuestion(s, r[s]) : makeQuestion(s, Math.min(r[s] || 1, cap(s, r))); while (B.asked.has(q.text + (q.answer)) && ++tries < 12);
  B.asked.add(q.text + q.answer); B.q = q; B.told = B.due = 0; B.miss = 0; clear(); B.lock = false; B.n++; sides(); drawQ(); shown = performance.now(); speakQ(); }
const speakQ = f => say(B.q.say || [B.q.text, B.q.ask].filter(Boolean).join('. '), f);
const SPK = '<svg viewBox="0 0 24 24" width="28" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="#fff"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
/* Typed answers. Most have one box. Fractions, mixed numbers and remainders have one box for each part: tap a box to choose it,
   or press OK to go on to the next empty one. On a keyboard, / and the arrow keys move between them. */
const BOXES = {frac: ['top number', 'bottom number'], mixed: ['whole number', 'top number', 'bottom number'], rem: ['answer', 'remainder']};
const clear = () => { B.typed = (BOXES[B.q.slots] || ['']).map(() => ''); B.at = 0; };
const typed = () => { const t = B.typed; return {frac: `${t[0]}/${t[1]}`, mixed: `${t[0]} ${t[1]}/${t[2]}`, rem: `${t[0]} R ${t[1]}`}[B.q.slots] || t[0]; };
const shownIn = i => B.typed[i].replace(/^\d{4,}/, d => d.replace(/\B(?=(\d{3})+$)/g, ',')) || '\u00a0';
const slot = i => B.typed.length > 1 ? `<button class="slot ${i === B.at ? 'at' : ''}" data-a="slot" data-n="${i}" aria-label="${BOXES[B.q.slots][i]}: ${B.typed[i] || 'empty'}">${shownIn(i)}</button>` : `<span class="slot">${shownIn(i)}</span>`;
const stack = (a, b, label = '') => `<span class="fr" ${label ? `role="img" aria-label="${label}"` : ''}><span>${a}</span><span>${b}</span></span>`;
const boxes = () => { const s = B.typed.map((_, i) => slot(i)); return {frac: () => stack(s[0], s[1]), mixed: () => s[0] + ' ' + stack(s[1], s[2]), rem: () => `${s[0]} R ${s[1]}`}[B.q.slots]?.() || s[0]; };
function slots() { document.querySelectorAll('#ask .slot').forEach((e, i) => { e.textContent = shownIn(i); if (B.typed.length > 1) { e.classList.toggle('at', i === B.at); e.setAttribute('aria-label', `${BOXES[B.q.slots][i]}: ${B.typed[i] || 'empty'}`); } }); const k = $('.pad .ok'); if (k) k.textContent = B.typed.some((t, i) => !t && i !== B.at) && B.typed[B.at] ? 'Next' : 'OK'; }
// Text with its fractions stacked the way they are written on paper. A __ in a fraction is the part to find.
const mt = (s, gap = '?') => esc(s).replace(/ ([×÷]) /g, '\u00a0$1\u00a0').replace(/(\d+|__)\/(\d+)/g, (m, n, d) => stack(n === '__' ? gap : n, d, n === '__' ? '' : spoken(m)));
function drawQ(state = '') { const q = B.q, showHint = (q.showHint || B.miss) && (q.hint || q.hintSay), sum = /^[\d+−×÷/_=\s,or.()[\]]+$/.test(q.text), pad = q.type === 'pad', box = pad && state !== 'tell' ? boxes() : '';
  const text = q.text.includes('__') ? mt(q.text, box || undefined).replace('__', box || '__') : mt(q.text) + (box ? ` <span class="box">${sum && !/worth/.test(q.ask || '') ? '= ' : ''}${q.dollars ? '$' : ''}${box}</span>` : '');
  const words = q.choices.some(c => c.length > 6), hint = showHint ? `<div class="hint">${B.miss || !q.hint ? `<div>${mt(q.hintSay)}</div>` : ''}${q.hint && q.hint !== q.pic ? `<div class="pic">${q.hint}</div>` : ''}</div>` : '';
  const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, ...(q.dot ? ['.'] : [])];
  $('#ask').innerHTML = `<div class="qs"><div class="say"><button class="spk" data-a="speak" aria-label="Read it to me">${SPK}</button><div class="q ${sum || q.text.length < 6 ? (q.text.length > 12 ? 'lots' : '') : 'long'}">${text}</div></div>${q.ask ? `<div class="t" >${esc(q.ask)}</div>` : ''}${q.paper && !state ? '<div class="paper">You can use paper for this one.</div>' : ''}${q.pic && !(state === 'tell') ? `<div class="pic">${q.pic}</div>` : ''}${state === 'tell' ? `<div class="hint">${q.hint || q.pic ? `<div class="pic">${q.hint || q.pic}</div>` : ''}<div class="told">${mt(q.tell)}</div></div></div><div class="as">${btn('next', 'Got it!')}</div>` : `${hint}</div><div class="as">` + (pad ? `<div class="pad ${q.dot ? 'dot' : ''}">${keys.map(n => `<button data-a="key" data-n="${n}" ${n === '.' ? 'aria-label="Decimal point"' : ''}>${n}</button>`).join('')}<button data-a="key" data-n="x" aria-label="Erase">⌫</button><button class="ok" data-a="enter">OK</button></div>` : `<div class="ans c${q.choices.length} ${words ? 'words' : ''}">${q.choices.map(c => `<button data-a="ans" data-v="${esc(c)}" class="${B.no === c && B.miss ? 'no' : ''}" ${B.no === c && B.miss ? 'disabled' : ''}>${q.dollars ? '$' : ''}${mt(c)}</button>`).join('')}</div>`) + '</div>'}`; fitQ(); }
/* The answers stay on screen, always. When a question is too tall for the room above them, its pictures, words and spaces get smaller (--z),
   then the creatures give up some room (tight). Only if it still does not fit does the question scroll by itself, with an arrow to say so. */
function fitQ() { const a = $('#ask'), qs = a?.querySelector('.qs'); if (!qs) return; const full = () => qs.scrollHeight <= qs.clientHeight + 1 && qs.scrollWidth <= qs.clientWidth + 1; a.parentElement.classList.remove('tight', 'tighter');
  for (const c of ['', 'tight', 'tighter']) { if (c) a.parentElement.classList.add(c); for (let z = 1; z > (c ? .5 : .7); z -= .06) { a.style.setProperty('--z', z.toFixed(2)); if (full()) return cue(); } } qs.scrollTop = 0; cue(qs); }
const pop = t => { const e = document.createElement('div'); e.className = 'pop'; e.textContent = t; $('.field')?.append(e); setTimeout(() => e.remove(), 1300); $('#live').textContent = t; };
const act = (id, c) => { const e = $(id); if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), 600); };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function answer(v) { if (!B || B.lock || v === '') return; const b = B, id = who(), q = B.q, ok = q.type === 'pad' ? sameAnswer(v, q.answer) : v === q.answer, first = !B.miss, ms = performance.now() - shown; B.lock = true;
  const secs = Math.min(60, (Date.now() - lastBeat) / 1000); lastBeat = Date.now();
  let up = '';
  edit(id, s => { const all = P(id), day = s.days[today()] ||= {}; inc(day, 's', Math.round(secs));
    // A challenge keeps its ratings in its own slice, so the child's usual levels stay where they are.
    if (first) { const hard = b.hard, own = hard ? slice(HARD, id) : s, r = hard ? hardOf(id) : ratingsOf(id), cur = (hard ? progress(HARD, id) : all).skills[q.skill], old = r[q.skill] || 1; let nr = nextRating(old, {right: ok, ms, seen: cur?.t || 0, streak: B.streak[id] || 0, target: settings().target, max: hard ? TOP + .99 : cap(q.skill, r)});
      const m = own.skills[q.skill] ||= {r: 0, t: 0, best: 0}; if (!ok && m.slip) nr = Math.max(1, nr - .4); m.slip = ok ? 0 : 1;
      m.t++; if (ok) m.r++; m.rate = nr; m.at = Date.now(); const top = Math.max(cur?.best || 0, Math.floor(old)); if (ok && Math.floor(nr) > top) up = namesOf(q)[Math.floor(nr) - 1]; m.best = Math.max(top, Math.floor(nr)); if (hard) saveSlice(HARD, id, own);
      inc(day, 't'); inc(s.c, 'total'); if (ok) { inc(day, 'r'); inc(s.c, 'right'); } B.streak[id] = ok ? (B.streak[id] || 0) + 1 : 0; s.best.streak = Math.max(s.best.streak || 0, B.streak[id]); }
    if (ok) { const xp = !first ? 5 : b.hard ? 15 : 10, coins = !first ? 1 : b.hard ? 3 : 2; inc(s.c, 'xp', xp); inc(s.c, 'coins', coins); B.xp += xp; B.coins += coins; if (b.hard && first) { const f = buddyOf(id), c = f && (s.cr[f] ||= {g: 0}); if (c) c.g = (c.g || 0) + 1; } if (!first) inc(s.c, 'fixed');
      for (const k in all.cr) if ([CREATURES[k]?.sk, CREATURES[k]?.up].includes(q.skill)) { const c = s.cr[k] ||= {g: 0}; c.g = (c.g || 0) + (first ? 1 : 0) + (up ? 6 : 0); }
      if (up) { inc(s.c, 'ups'); B.ups.push([id, up]); } } });
  if (ok) { sfx('yes'); document.querySelectorAll('.ans button').forEach(e => { if (e.dataset.v === v) e.classList.add('yes'); }); act('#me', 'go'); const st = B.streak[id], big = first && st > 0 && st % 3 === 0; B.due = big ? 2 : 1; const z = document.createElement('div'); z.className = 'zap'; z.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 1l3 7.500 8 .5-6.200 5 2.100 8L12 17.500 5.100 22l2.100-8L1 9l8-.5z" fill="#ffd43b" stroke="#fff" stroke-width="1.200"/></svg>'; $('.field').append(z); await wait(430); z.remove(); if (B !== b) return; act('#foe', 'hit'); pop(up ? 'New skill!' : big ? 'Super move!' : first ? ['Yes!', 'Great!', 'Nice!', 'You got it!'][B.n % 4] : 'You fixed it!'); B.hp = Math.max(0, B.hp - B.due); B.due = 0; $('#foe .bar').outerHTML = bar(B.hp, B.max); await wait(850); if (B === b) nextTurn(); }
  else { sfx('no'); if (first) { B.miss = 1; B.no = v; clear(); B.lock = false; drawQ(); say(`Not quite. ${q.hintSay || 'Try again.'}`); $('#live').textContent = 'Try again'; }
    else { B.hearts--; B.redo.push({id, s: q.skill, n: B.n + 1 + B.ids.length}); act('#foe', 'go'); act('#me', 'hit'); $('#me .bar').outerHTML = bar(B.hearts, 5); B.told = 1; drawQ('tell'); say(q.tell); } } }
/* The Back button goes to the map and keeps the battle (shared/back.js). An answer whose show was cut short still counts. */
levels({playing: () => view === 'battle', who: () => kid, leave() { const b = B, team = b?.ids.length > 1; B = null; try { speechSynthesis.cancel(); } catch {} team ? ACT.home() : go('map'); if (!b) return;
  return () => { if (!b.ids.every(id => kids().some(k => k.id === id))) return go(kid ? 'map' : 'who'); B = {...b, hp: Math.max(0, b.hp - (b.due || 0)), due: 0}; kid = b.ids[0]; music(); view = 'battle'; shut(); render(); lastBeat = Date.now(); shown = performance.now(); sides();
    if (B.lock && !B.told) return nextTurn(); drawQ(B.told ? 'tell' : ''); if (!B.told) speakQ(); }; }});
function nextTurn() { if (B.hp <= 0) return win(); if (B.hearts <= 0) return nap(); B.turn = (B.turn + 1) % B.ids.length; B.no = null; ask(); }
function checkBadges(id) { const p = P(id), n = Object.keys(BADGES).filter(k => !p.badges[k] && BADGES[k][2](p)); if (n.length) edit(id, s => n.forEach(k => s.badges[k] = Date.now())); return n; }
function results() { const o = []; for (const id of B.ids) { const nm = B.ids.length > 1 ? esc(kids().find(k => k.id === id).name) + ': ' : '', p = P(id), old = B.before[id]; for (const k in p.cr) if (old.cr[k] && stageOf(p.cr[k].g) > stageOf(old.cr[k].g)) o.push({t: `${nm}${CREATURES[k].n} grew! Now ${STAGES[stageOf(p.cr[k].g)]} ${CREATURES[k].n}`, k, id, grow: 1}); if (rankOf(p.c.xp || 0) > rankOf(old.c.xp || 0)) o.push({t: `${nm}New rank: ${RANKS[rankOf(p.c.xp)][1]}`}); for (const b of checkBadges(id)) o.push({t: `${nm}Badge: ${BADGES[b][0]}`}); } for (const [, u] of B.ups) o.push({t: `New skill level: ${u}`}); return o; }
function win() { const th = B.th, bonus = B.hard ? 10 : B.focus === 'mix' && B.ids.length === 1 ? 5 : 0; let met = '', done = false;
  B.ids.forEach(id => edit(id, s => { inc(s.c, 'xp', 20); inc(s.c, 'coins', 5 + bonus); inc(s.c, 'quests'); if (B.hard) inc(s.c, 'dares'); if (B.ids.length > 1) inc(s.c, 'team'); const b = buddyOf(id); if (b) { const c = s.cr[b] ||= {g: 0}; c.g = (c.g || 0) + 3; }
    if (B.stop != null) { inc(s.map, th + B.stop + (B.guard ? 'g' : '')); if (B.guard) { done = true; if (!P(id).cr[B.foe]) { s.cr[B.foe] = {g: 0, at: Date.now()}; met = B.foe; } else inc(s.c, 'coins', 15); } } }));
  B.coins += 5 + bonus; B.xp += 20; const r = results(), g = r.find(x => x.grow); sfx(g ? 'grow' : 'win');
  const last = B.stop === 5, title = met ? `${CREATURES[met].n} is your friend!` : B.ids.length > 1 ? 'Great teamwork!' : 'You won!', pic = g ? pet(g.id, g.k) : met ? creature(met, 0) : pet(who(), buddyOf(who()) || PETS(th)[0]);
  sheet(`<h2>${title}</h2><div class="big">${pic}</div><div class="got"><span><i class="ci"></i> ${B.coins} coins</span><span>${B.xp} points</span>${r.map(x => `<span>${x.t}</span>`).join('')}</div>${done ? `<p>${last ? `You finished ${THEMES[th].n}! Try another world, or keep growing your friends.` : 'Chapter finished! This is a good place to stop, or the next stop is open.'}</p>` : ''}<div class="row">${B.ids.length > 1 ? btn('team', 'Play again') + btn('home', 'All done', 'alt') : done ? btn('home', 'Stop here') + btn('map', 'Keep going', 'alt') : btn('map', 'Back to map')}</div>`);
  say(title + (g ? ` ${g.t}!` : '')); B = null; }
function nap() { const r = results(); sheet(`<h2>Time for a snack break</h2><div class="big">${pet(who(), buddyOf(who()) || PETS(B.th)[0])}</div><p>Your friend is tired. You still keep your ${B.coins} coins, and next time the questions will fit you better.</p>${r.length ? `<div class="got">${r.map(x => `<span>${x.t}</span>`).join('')}</div>` : ''}<div class="row">${btn(B.ids.length > 1 ? 'home' : 'map', 'OK')}</div>`); say('Your friend is tired. Time for a snack break.'); B = null; }

/* ---------- taps ---------- */
const ACT = {
  nav: d => go(d.v), map: () => go('map'), close: shut, home: () => { kid = null; music(); go('who'); }, switch: () => ACT.home(),
  kid: d => { kid = d.k; music(); go('map'); if (!buddyOf(kid)) starter(); },
  start: d => { edit(kid, s => s.cr[d.k] = {g: s.cr[d.k]?.g || 0, at: Date.now()}); savePrefs(kid, {['b_' + pf().theme]: d.k}); sfx('win'); go('map'); say(`${CREATURES[d.k].n} is your friend! Tap the bright stop to begin.`); },
  stop: d => stopSheet(+d.i), fight: d => fight({stop: +d.i, focus: d.s, foe: d.f, guard: !!d.g}),
  team: () => { const all = kids(); if (all.length === 2) return teamGo(all.map(k => k.id)); sheet(`<h2>Who is playing together?</h2><div class="row">${all.flatMap((a, i) => all.slice(i + 1).map(b => btn('team2', `${esc(a.name)} and ${esc(b.name)}`, 'alt', `data-p="${esc(a.id)}|${esc(b.id)}"`))).join('')}</div>${btn('close', 'Back', 'alt')}`); },
  team2: d => teamGo(d.p.split('|')),
  theme: d => { savePrefs(kid, {theme: d.t}); music(); render(); if (!buddyOf(kid)) starter(); },
  buddy: d => { savePrefs(kid, {['b_' + pf().theme]: d.k}); const y = $('.page').scrollTop; render(); $('.page').scrollTop = y; },
  hat: d => { const b = buddyOf(kid), p = P(), c = HATS[d.k].cost; if (!p.hats[d.k]) { if (p.coins < c) { say(`You need ${c - p.coins} more coins.`); return sheet(`<h2>${c - p.coins} more coins to go</h2><p>Win battles to earn coins.</p>${btn('close', 'OK')}`); } edit(kid, s => { s.hats[d.k] = 1; inc(s.c, 'spent', c); }); sfx('win'); } savePrefs(kid, {['h_' + b]: p.hats[d.k] && pf()['h_' + b] === d.k ? '' : d.k}); const y = $('.page').scrollTop; render(); $('.page').scrollTop = y; },
  speak: () => speakQ(true), ans: d => answer(d.v), next: () => nextTurn(), enter: () => { if (B.lock) return; const next = B.typed.findIndex(t => !t); if (next < 0) answer(typed()); else if (B.typed.some(Boolean)) { B.at = next; slots(); } },
  slot: d => { if (B.lock) return; B.at = +d.n; slots(); },
  key: d => { if (B.lock) return; const t = B.typed[B.at]; if (d.n === '.' && t.includes('.')) return; B.typed[B.at] = d.n === 'x' ? t.slice(0, -1) : (t + d.n).slice(0, B.typed.length > 1 ? 4 : 8); slots(); },
  quit: () => sheet(`<h2>Leave this battle?</h2><p>You keep the coins you earned.</p><div class="row">${btn('close', 'Keep playing')}${btn('leave', B.ids.length > 1 ? 'Change players' : 'Back to map', 'alt')}</div>${window.NOHUB ? '' : `<div class="row">${toGames('', 'Back to games')}</div>`}`), leave: () => { const t = B?.ids.length > 1; B = null; try { speechSynthesis.cancel(); } catch {} t ? ACT.home() : go('map'); },
  more: async () => { if (await askParent()) { extra += 10; go(kid ? 'map' : 'who'); } },
};
function teamGo(ids) { const th = pf(ids[0]).theme; ids.forEach(id => { if (!buddyOf(id)) { const t = pf(id).theme, c = STOPS[t][ids.indexOf(id)][1]; edit(id, s => s.cr[c] = {g: 0, at: Date.now()}); savePrefs(id, {['b_' + t]: c}); } }); const mine = ids.map(id => buddyOf(id)), foe = PETS(th).filter(k => !mine.includes(k)); fight({ids, focus: 'mix', foe: foe[Math.floor(Math.random() * foe.length)]}); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; audio(); if (!['ans', 'enter'].includes(b.dataset.a)) sfx('tap'); ACT[b.dataset.a](b.dataset); });
document.addEventListener('change', e => { const k = e.target.dataset.pref; if (k) { savePrefs(kid, {[k]: e.target.checked}); music(); } });
document.addEventListener('keydown', e => { if (view !== 'battle' || !B || B.q?.type !== 'pad' || !over.hidden || !$('.pad')) return; const box = e.target.dataset?.a === 'slot', many = B.typed.length;
  if (/^\d$/.test(e.key) || (e.key === '.' && B.q.dot)) ACT.key({n: e.key}); else if (e.key === 'Backspace') { if (!B.typed[B.at] && B.at) ACT.slot({n: B.at - 1}); else ACT.key({n: 'x'}); }
  else if (many > 1 && ['/', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); ACT.slot({n: Math.max(0, Math.min(many - 1, B.at + (/Left|Up/.test(e.key) ? -1 : 1)))}); }
  else if (e.key === 'Enter' && (box || !e.target.dataset?.a)) { e.preventDefault(); ACT.enter(); } });
// Progress arriving from another device refreshes the screen, but never interrupts a battle or an open card.
store.on(why => { if (why !== 'local' && view !== 'battle' && over.hidden) render(); });
track('math', () => B ? B.ids : kid ? [kid] : []); // playing together counts for both
render(); startCloud();
if ('serviceWorker' in navigator && !window.NOHUB) navigator.serviceWorker.register('../sw.js').catch(() => {});
