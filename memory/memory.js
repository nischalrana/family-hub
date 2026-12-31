// Memory Mountain: the screens. The levels, points and badges are in logic.js and the pictures in pictures.js.
import {SETS, nameOf, draw} from './pictures.js';
import {PICS, LEVELS, TOP, STARS, CAMPS, BADGES, about, deal, flip, over as finished, goal, rating, bonus, starsOf, rateOf, nextRate, openTo, nextBoard, campOf, facts, BUDDIES, buddyOf} from './logic.js';
import {store, kids, settings, prefs, savePrefs, progress, slice, saveSlice, today} from '../shared/store.js';
import {startCloud} from '../shared/cloud.js';
import {askParent} from '../shared/unlock.js';
import {track} from '../shared/screen.js';
import {levels, trail} from '../shared/back.js';
import {speech} from '../shared/speech.js';
import {games} from '../chores/logic.js';
import {creature, stageOf} from '../math/art.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), over = $('#over');
let kid = null, G = null, more = 0, last = '', timers = [];
const K = () => kids().find(k => k.id === kid), start = () => K()?.start, P = id => progress('memory', id || kid);
const edit = (game, f) => { const s = slice(game, kid); f(s); saveSlice(game, kid, s); }, inc = (t, k, n = 1) => { t[k] = (t[k] || 0) + n; };
const later = (f, ms) => timers.push(setTimeout(f, ms)), quiet = () => { timers.forEach(clearTimeout); timers = []; reader.stop(); };
const buddy = () => buddyOf(kid && prefs(kid)), pal = (b = buddy()) => creature(b.id, 1, {label: false}), num = n => n.toLocaleString('en-US'), cap = s => s[0].toUpperCase() + s.slice(1), things = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const reader = speech({who: () => kid, prefs: () => ({voice: prefs(kid).read}), lines: {
  story: 'Two foxes! You found a match.', fairy: 'Ooh, sparkly! You remembered!', wizard: 'A sharp memory is the finest magic.',
  mouse: 'Squeak! I saw that one before!', giant: 'Up, up, up the mountain we go.', robot: 'Beep boop. Match found.'}});
const say = t => reader.speak(t);

let ac; const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} };
function sfx(notes, gap = .09) { if (!ac || !kid || !prefs(kid).sound) return; notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .22); }); }

/* ---------- time spent ---------- */
let tapped = 0, secs = 0;
const bank = () => { if (!kid || !secs) return; const n = secs; secs = 0; edit('memory', s => inc(s.days[today()] ||= {}, 's', n)); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { tapped = Date.now(); });
setInterval(() => { if (G && !document.hidden && Date.now() - tapped < 60000 && ++secs >= 20) bank(); }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { bank(); reader.stop(); } }); addEventListener('pagehide', () => { bank(); reader.stop(); });
track('memory', () => kid ? [kid] : []);

/* ---------- who, and the mountain ---------- */
const show = id => { for (const x of ['who', 'home', 'play']) $('#' + x).hidden = x !== id; shut(); };
const friend = k => { const f = prefs(k.id), b = f['b_' + f.theme], c = progress('math', k.id).cr; return b && c[b] ? creature(b, stageOf(c[b].g), {hat: f['h_' + b], label: false}) : creature(k.start === 'early' ? 'rabi' : 'tashi', 0, {label: false}); };
function who() { bank(); quiet(); G = null; kid = null; show('who'); trail(); $('#players').innerHTML = kids().map(k => `<button data-a="kid" data-k="${esc(k.id)}">${friend(k)}${esc(k.name)}<small>${num(P(k.id).c.points || 0)} points climbed</small></button>`).join(''); }
const row = n => [1, 2, 3].map(k => `<span class="${k <= n ? 'f' : ''}">★</span>`).join('');
const chips = () => { $('#chips').innerHTML = `<button class="chip" data-a="read" aria-pressed="${!!prefs(kid).read}">Read aloud</button><button class="chip" data-a="who">Change player</button>`; };
// The path up the mountain. The buddy stands as far along as the child has climbed.
const PATH = [[24, 142], [96, 126], [168, 134], [236, 106], [306, 110], [366, 76], [428, 66], [486, 26]];
function mountain(pts) { const at = campOf(pts), next = CAMPS[at + 1], part = next ? (pts - CAMPS[at][0]) / (next[0] - CAMPS[at][0]) : 0, a = PATH[at], b = PATH[at + 1] || a, x = a[0] + (b[0] - a[0]) * part, y = a[1] + (b[1] - a[1]) * part;
  return `<svg viewBox="0 0 520 160" role="img" aria-label="${CAMPS[at][1]}, ${num(pts)} points"><path d="M0 160V132L80 96L130 116L230 62L290 88L390 34L420 50L486 8L520 40V160Z" fill="#c9d3f3"/><path d="M0 160V150L90 134L170 144L240 116L310 120L370 86L430 76L488 34L520 60V160Z" fill="#8f9fdc"/><path d="M452 47L488 14L512 34L500 40L489 33L476 46L466 42Z" fill="#fff"/>
  <polyline points="${PATH.join(' ')}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/><polyline points="${[...PATH.slice(0, at + 1), [x, y]].join(' ')}" fill="none" stroke="#ffc72c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  ${PATH.map(([x, y], i) => `<path d="M${x} ${y}v-20h15l-4 5 4 5h-15" fill="${i <= at ? '#ffc72c' : '#fff'}" stroke="#2b3470" stroke-width="2.500" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="4.500" fill="${i <= at ? '#ffc72c' : '#fff'}" stroke="#2b3470" stroke-width="2.500"/>`).join('')}<g transform="translate(${x - 24} ${y - 47}) scale(.24)">${pal().replace('<svg', '<svg width="200" height="200" x="0" y="0"')}</g></svg><p><b>${CAMPS[at][1]}</b> ${num(pts)} points. ${next ? `${num(next[0] - pts)} more to ${next[1]}.` : 'You climbed all the way up!'}</p>`; }
// The buddy at the top of the page and on the path.
function climb() { const b = buddy(); $('#buddy').innerHTML = pal(b); $('#with').textContent = `${b.name} ${b.is}`; $('#climb').innerHTML = mountain(P().c.points || 0); }
function home() { bank(); quiet(); G = null; show('home'); trail(); const p = P(), st = starsOf(p), open = openTo(p, start()), up = nextBoard(p, start(), last), f = facts(p);
  $('#hello').textContent = `Hi, ${K()?.name || 'friend'}!`; $('#total').textContent = `★ ${Object.values(st).reduce((a, b) => a + b, 0)} of ${STARS} stars`; chips();
  $('#next').innerHTML = `<button class="up" data-a="open" data-t="${up.set}" data-n="${up.lv}"><i>${draw(up.set, '0')}</i><span><b>Play: ${SETS[up.set].name}</b>Level ${up.lv}: ${about(LEVELS[up.lv - 1])}</span></button>`;
  climb();
  $('#sets').innerHTML = `<h2>Or choose a board</h2><div class="cards">${PICS.map(s => `<article class="set"><h3 style="background:${SETS[s].color}">${['0', '4', '8'].map(k => `<i>${draw(s, k)}</i>`).join('')}${SETS[s].name}</h3><div class="lvls">${LEVELS.map(l => { const n = st[`${s}.${l.lv}`] || 0, shut = l.lv > open; return `<button class="lv ${l.lv === up.lv ? 'mine' : ''}" data-a="open" data-t="${s}" data-n="${l.lv}" ${shut ? 'disabled' : ''} aria-label="${SETS[s].name}, level ${l.lv}, ${about(l)}, ${shut ? 'not open yet' : `${n} of 3 stars`}">${l.lv}<small>${l.n} tiles</small><em>${shut ? 'Later' : row(n)}</em></button>`; }).join('')}</div></article>`).join('')}</div>${open < TOP ? `<p class="tip">Get 2 stars on level ${open} with any pictures to open level ${open + 1}.</p>` : ''}`;
  $('#badges').innerHTML = `<h2>Badges</h2><ul>${BADGES.map(b => { const on = b.test(f); return `<li class="${on ? 'on' : ''}"><b>${on ? '★ ' : ''}${b.name}</b><span>${on ? 'You earned it!' : b.how}</span></li>`; }).join('')}</ul>`; scrollTo(0, 0); }

/* ---------- cards over the page ---------- */
function card(h) { over.innerHTML = `<div class="card" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`; over.hidden = false; $('#app').inert = true; over.firstChild.focus({preventScroll: true}); }
function shut() { over.hidden = true; over.innerHTML = ''; $('#app').inert = false; }
// The daily limit from the hub's Parents tab, and chores first. They stop a new board from starting, never one in progress.
const timeUp = () => { const m = settings().limitMemory; return !!m && (P().days[today()]?.s || 0) / 60 >= m + more; };
function stop(title, text, open) { home(); card(`<div class="face">${pal()}</div><h2>${title}</h2><p>${text}</p><button class="btn go" data-a="shut">OK</button><button class="btn" data-a="more">${open}</button>`); say(title); }

function buddies() { reader.stop(); const now = buddy().id; card(`<h2>Who climbs with you?</h2><div class="pals">${BUDDIES.map(b => `<button data-a="pal" data-b="${b.id}" aria-pressed="${b.id === now}">${pal(b)}<b>${b.name}</b><span>${b.is}</span></button>`).join('')}</div><button class="btn go" data-a="picked">Done</button>`); over.firstChild.classList.add('wide'); say('Who climbs with you?'); }

/* ---------- playing ---------- */
const tile = i => $(`#board [data-i="${i}"]`);
function open(set, lv) { const same = G && !finished(G); bank(); if (!same) { const g = games(kid, 'memory'); if (!more && !g.open) return stop(g.hide ? 'Games are closed today.' : 'Chores first, then games.', `${g.left ? `${g.left} to go. ` : ''}The mountain will wait for you.`, 'Grown-up: open for now'); if (timeUp()) return stop('Time for a break', 'Great climbing today! The mountain will be here next time.', 'Grown-up: 10 more minutes'); }
  quiet(); G = deal(set, lv); last = set; lay(); firstLook(); }
function lay() { const {set, L: {lv}} = G; show('play'); trail(); $('#title').textContent = `${SETS[set].name} · Level ${lv}`;
  $('#board').className = SETS[set].fill ? 'fill' : ''; $('#board').innerHTML = G.tiles.map((k, i) => `<button class="tile" data-a="tile" data-i="${i}"><span class="in"><span class="back"></span><span class="front">${draw(set, k)}</span></span></button>`).join(''); fit(); scrollTo(0, 0); paint(); }
function firstLook() { const {set, L} = G, find = L.of > 2 ? 'Find 3 tiles that are the same.' : L.twins ? `Look closely! ${{animals: 'A fox and a fox with glasses', cars: 'A car and a car with a flag', shapes: 'A star and a hollow star', patterns: 'Light dots and dark dots'}[set]} are different.` : 'Find two tiles that are the same.';
  // Every board starts face up. The look is free: only the Peek button counts as a peek.
  msg('Look! Where is everything?', 'eyes'); say('Look! Where is everything?'); lookAt(L.look * 1000, () => { sfx([523, 392]); msg(find); say(find); });
  fit(); paint(); } // again, now that the words above the board are in place
// The Back button goes to the map and keeps the board (shared/back.js). A look that was cut short starts again.
levels({playing: () => !!G, who: () => kid, leave() { const g = G && !finished(G) && G; home(); if (!g) return;
  return () => { G = {...g, show: false, up: g.miss ? [] : g.up, miss: false}; lay(); if (g.show && !g.turns && !g.up.length && !g.found.length) return firstLook(); msg('Welcome back! Where were they?'); fit(); paint(); }; }});
const EYES = '<svg viewBox="0 0 84 44" aria-hidden="true"><g fill="#fff" stroke="#2b3470" stroke-width="4"><ellipse cx="22" cy="22" rx="18" ry="19"/><ellipse cx="62" cy="22" rx="18" ry="19"/></g><g class="pup" fill="#2b3470"><circle cx="22" cy="24" r="9"/><circle cx="62" cy="24" r="9"/></g></svg>';
function msg(t, kind = '') { $('#msg').innerHTML = `${kind === 'eyes' ? EYES : ''}<span>${esc(t)}</span>`; $('#msg').className = kind; }
function paint() { const all = G.show, g = goal(G.L); document.querySelectorAll('#board .tile').forEach((e, i) => { const got = G.found.includes(i), on = all || got || G.up.includes(i), n = cap(nameOf(G.set, G.tiles[i])), spot = `Row ${Math.floor(i / G.cols) + 1}, column ${i % G.cols + 1}`;
    e.classList.toggle('on', on); e.classList.toggle('got', got); e.classList.toggle('miss', G.miss && G.up.includes(i)); e.setAttribute('aria-label', on ? `${n}${got ? ', matched' : ''}. ${spot}` : `${spot}, face down`); });
  $('#stats').innerHTML = `<span><b>${num(G.points)}</b> points</span><span>${G.found.length / G.L.of} of ${G.L.sets} matches</span><span>${things(G.turns, 'turn')}${G.turns < g[3] ? ` (3 stars: ${g[3]} or fewer)` : ''}</span>`; $('#board').classList.toggle('looking', !!all); $('#peek').disabled = !!all || finished(G); }
// Every tile turned over for a moment, before an easy board or for a peek.
function lookAt(ms, then) { const me = G; G.up = []; G.miss = false; G.show = true; paint(); later(() => { if (G !== me) return; G.show = false; paint(); then?.(); }, ms); }
// A tap while the tiles are showing turns nothing over. The eyes give a hop, to say it is still time to look.
function hop() { const e = $('#msg svg'); if (!e) return; e.classList.remove('hop'); e.getBoundingClientRect(); e.classList.add('hop'); }
/* The biggest square tiles that fit without scrolling. A tile never changes its place in the order. */
function fit() { if (!G) return; const box = $('#board'), n = G.tiles.length, w = box.clientWidth, h = box.clientHeight; let best = [0, 1];
  for (let c = 2; c <= n / 2; c++) { if (n % c) continue; const gap = Math.max(5, Math.min(12, w / 70)), rows = n / c, z = Math.floor(Math.min((w - gap * (c - 1)) / c, (h - gap * (rows - 1)) / rows, 190)); if (z > best[0]) best = [z, c, gap]; }
  G.cols = best[1]; box.style.cssText = `--z:${best[0]}px;--c:${best[1]};gap:${best[2]}px`; }
new ResizeObserver(() => { if (G) { fit(); paint(); } }).observe($('#board'));
function turn(i) { if (G?.show) return hop(); if (!G || finished(G)) return; const r = flip(G, i); if (!r) return; timers.forEach(clearTimeout); timers = []; const me = G, name = nameOf(G.set, G.tiles[i]); paint();
  if (r.is === 'up') { sfx([392]); say(cap(name) + '.'); return; }
  if (r.is === 'miss') { sfx([330, 262]); msg('Not the same. Remember where they are!'); say(cap(name) + '.'); // They go back by themselves, or as soon as another tile is tapped.
    later(() => { if (G !== me || !G.miss) return; G.up = []; G.miss = false; paint(); }, start() === 'early' ? 2400 : 1700); return; }
  sfx(G.row > 1 ? [523, 659, 784] : [523, 659]); msg(`${cap(name)}! ${G.row > 1 ? `${G.row} in a row! ` : ''}+${r.won} points`, 'good'); const pop = document.createElement('span'); pop.className = 'pop'; pop.textContent = '+' + r.won; tile(i).append(pop); setTimeout(() => pop.remove(), 900);
  say(`${cap(name)}!${G.row > 1 ? ` ${G.row} in a row!` : ' A match!'}`); if (r.over) win(); }
function peek() { if (!G || G.show || finished(G)) return; G.peeks++; reader.stop(); timers.forEach(clearTimeout); timers = []; msg('Look! A peek means two stars at most.', 'eyes'); lookAt(2500, () => msg('Where was it?')); }

/* ---------- finishing ---------- */
function win() { const me = G, {set, L} = G, id = `${set}.${L.lv}`, stars = rating(G), won = G.points + bonus(stars), p = P(), was = facts(p), gain = Math.max(0, stars - (was.stars[id] || 0)), wide = openTo(p, start()), rate = rateOf(p, start()), old = Math.floor(rate); bank();
  edit('memory', s => { s.best['lv.' + id] = Math.max(stars, s.best['lv.' + id] || 0); s.best.row = Math.max(G.bestRow, s.best.row || 0); inc(s.c, 'points', won); inc(s.c, 'plays'); inc(s.days[today()] ||= {}, 't');
    const lv = s.skills.lv ||= {r: 0, t: 0, best: 0}; lv.t++; if (stars > 1) lv.r++; lv.rate = nextRate(rate, L.lv, stars); lv.best = Math.max(lv.best, Math.floor(lv.rate)); lv.at = Math.max(Date.now(), (p.skills.lv?.at || 0) + 1); });
  if (gain) edit('math', s => inc(s.c, 'coins', gain * 3)); // each new star is also worth 3 coins to spend on hats in Math Quest
  const now = P(), f = facts(now), badges = BADGES.filter(b => b.test(f) && !now.badges[b.id]); if (badges.length) edit('memory', s => badges.forEach(b => { s.badges[b.id] ||= Date.now(); }));
  const camp = campOf(f.points) > campOf(was.points) ? CAMPS[campOf(f.points)][1] : '', open = openTo(now, start()), up = nextBoard(now, start(), set), lv = up.lv, t = goal(L);
  later(() => { if (G !== me) return; sfx([523, 659, 784, 1047], .12); const title = stars === 3 ? 'Super memory!' : stars === 2 ? 'Great job!' : 'You found them all!';
    card(`<h2>${title}</h2><div class="big" role="img" aria-label="${stars} of 3 stars">${row(stars)}</div><p>${things(G.turns, 'turn')}, best run ${G.bestRow} in a row.${stars < 3 ? G.peeks && G.turns <= t[3] ? ' No peeking next time for 3 stars.' : ` ${t[3]} turns or fewer earns 3 stars.` : ''}</p><p class="won">+${num(won)} points${gain ? ` and ${gain * 3} Math Quest coins` : ''}</p>${camp ? `<div class="new camp">You reached ${camp}!</div>` : ''}${badges.map(b => `<div class="new">New badge: ${b.name}</div>`).join('')}${open > wide ? `<p>Level ${open} is open!</p>` : lv < old ? '<p>Let’s warm up with a smaller board.</p>' : ''}<button class="btn go" data-a="open" data-t="${up.set}" data-n="${up.lv}">Next: ${SETS[up.set].name}, level ${up.lv}</button><div class="two"><button class="btn" data-a="open" data-t="${set}" data-n="${L.lv}">Play again</button><button class="btn" data-a="home">Map</button></div>`);
    say(`${title} You earned ${won} points.${camp ? ` You reached ${camp}!` : ''}${badges.length ? ` New badge: ${badges[0].name}.` : ''}`); }, 1100); }

/* ---------- taps and keys ---------- */
const ACT = {
  kid: d => { kid = d.k; last = ''; home(); }, who, home, open: d => open(d.t, +d.n), again: () => G && open(G.set, G.L.lv), tile: d => turn(+d.i), peek,
  shut: () => { reader.stop(); shut(); }, read: () => { savePrefs(kid, {read: !prefs(kid).read}); chips(); $('[data-a=read]').focus(); prefs(kid).read ? say('Read aloud is on.') : reader.stop(); },
  buddies, picked: () => { ACT.shut(); $('#change').focus({preventScroll: true}); },
  pal: d => { savePrefs(kid, {buddy: d.b}); climb(); over.querySelectorAll('[data-b]').forEach(e => e.setAttribute('aria-pressed', e.dataset.b === d.b)); const b = buddy(); sfx([523, 659]); say(`${b.name} ${b.is}!`); },
  more: async () => { if (await askParent()) { more += 10; home(); } },
};
document.addEventListener('click', e => { wake(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a]?.(b.dataset); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !over.hidden && !G && kid && !document.querySelector('.unlock')) return over.querySelector('.pals') ? ACT.picked() : ACT.shut();
  const t = document.activeElement?.closest?.('.tile'), step = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -G?.cols, ArrowDown: G?.cols}[e.key]; if (t && step) { e.preventDefault(); tile(+t.dataset.i + step)?.focus(); } });
// Progress from another device shows up on the map, but never interrupts a board.
store.on(why => { if (why === 'local' || G) return; if (!kid || !K()) who(); else if (over.hidden && !reader.isOpen()) { const y = scrollY; home(); scrollTo(0, y); } });
who(); startCloud();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
