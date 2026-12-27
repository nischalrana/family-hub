// Mancala Garden: screens and play. The rules are in engine.js, the levels in levels.js and reading aloud in voice.js.
import {start, basket, pits, across, moves, lands, play, score, choose, bestMove, fill, answers, mostTaken} from './engine.js';
import {WORLDS, LEVELS, STARS, BADGES, OWN, ownStart} from './levels.js';
import * as V from './voice.js';
import {PEMA, HAZEL, FLOWER} from './art.js';
import {store, kids, settings, prefs, savePrefs, progress, slice, saveSlice, today} from '../shared/store.js';
import {startCloud} from '../shared/cloud.js';
import {askParent} from '../shared/unlock.js';
import {track} from '../shared/screen.js';
import {games} from '../chores/logic.js';
import {creature, stageOf} from '../math/art.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), wait = ms => new Promise(r => setTimeout(r, ms)), over = $('#over');
const seeds = n => `${n} ${n === 1 ? 'seed' : 'seeds'}`;
let kid = null, G = null, more = 0, lastSaid = '';
const K = () => kids().find(k => k.id === kid), early = () => K()?.start === 'early';
const edit = (game, f) => { const s = slice(game, kid); f(s); saveSlice(game, kid, s); };
const starsOf = id => { const o = {}, b = progress('mancala', id).best; for (const k in b) if (k.startsWith('lv.')) o[k.slice(3)] = b[k]; return o; }, total = o => Object.values(o).reduce((a, b) => a + b, 0);
// Helpers and the child's own game follow them to every device. Younger children start with every helper on.
const my = () => { const m = prefs(kid).mancala || {}; return {nums: true, count: true, land: early(), ...m, own: {...ownStart(early()), ...m.own}}; };
const setMy = p => savePrefs(kid, {mancala: {...prefs(kid).mancala, ...p}});

/* ---------- sound ---------- */
let ac; const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} };
function sfx(notes, gap = .09) { if (!ac || !kid || !prefs(kid).sound) return; notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .22); }); }
const speak = t => { lastSaid = t; if (prefs(kid).read) V.say(t); };
function msg(t, kind = '', aloud = t) { $('#msg').textContent = t; $('#msg').className = kind; lastSaid = aloud || t; if (aloud) speak(aloud); }

/* ---------- saving ---------- */
// Each new star is also worth 3 coins to spend on hats in Math Quest.
function record(id, n) { const was = starsOf(kid), gain = Math.max(0, n - (was[id] || 0)), now = {...was, [id]: Math.max(n, was[id] || 0)};
  edit('mancala', s => { s.best['lv.' + id] = Math.max(n, s.best['lv.' + id] || 0); s.c.plays = (s.c.plays || 0) + 1; for (const b of BADGES) if (b.test(now) && !s.badges[b.id]) s.badges[b.id] = Date.now(); });
  if (gain) edit('math', s => { s.c.coins = (s.c.coins || 0) + gain * 3; }); return {coins: gain * 3, badge: BADGES.find(b => b.test(now) && !b.test(was))}; }
let tapped = 0, secs = 0;
const bank = () => { if (!kid || !secs) return; const n = secs; secs = 0; edit('mancala', s => { const d = s.days[today()] ||= {}; d.s = (d.s || 0) + n; }); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { tapped = Date.now(); });
setInterval(() => { if (G && !document.hidden && Date.now() - tapped < 60000 && ++secs >= 20) bank(); }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { bank(); V.hush(); } }); addEventListener('pagehide', bank);
track('mancala', () => kid ? [kid] : []);

/* ---------- who, and the garden map ---------- */
const show = id => { for (const x of ['who', 'home', 'play']) $('#' + x).hidden = x !== id; shut(); };
const friend = k => { const f = prefs(k.id), b = f['b_' + f.theme], c = progress('math', k.id).cr; return b && c[b] ? creature(b, stageOf(c[b].g), {hat: f['h_' + b], label: false}) : creature(k.start === 'early' ? 'rabi' : 'tashi', 0, {label: false}); };
function who() { bank(); G = null; kid = null; V.hush(); show('who'); $('#players').innerHTML = kids().map(k => `<button data-a="kid" data-k="${esc(k.id)}">${friend(k)}${esc(k.name)}<small>${total(starsOf(k.id))} Mancala stars</small></button>`).join(''); }
const chips = () => { const m = my(), t = (k, n, on) => `<button class="chip" data-a="flip" data-t="${k}" aria-pressed="${!!on}">${n}</button>`; $('#chips').innerHTML = t('read', 'Read aloud', prefs(kid).read) + '<button class="chip" data-a="voice">Choose voice</button>' + t('count', 'Count aloud', m.count) + t('nums', 'Show numbers', m.nums) + t('land', 'Show where seeds land', m.land) + '<button class="chip" data-a="who">Change player</button><a class="chip" href="../index.html">Family Hub</a>'; };
const row = n => [1, 2, 3].map(k => `<span class="${k <= n ? 'f' : ''}">★</span>`).join('');
function home() { bank(); G = null; V.hush(); show('home'); const st = starsOf(kid); $('#hello').textContent = `Hi, ${K()?.name || 'friend'}!`; $('#pema').innerHTML = PEMA; $('#total').textContent = `★ ${total(st)} of ${STARS} stars`;
  $('#badges').innerHTML = BADGES.map(b => `<span class="badge ${b.test(st) ? 'on' : ''}">${b.name}</span>`).join(''); chips();
  $('#worlds').innerHTML = WORLDS.map(w => `<article class="world"><h2 style="background:${w.color}">${w.id}. ${w.name}<small>${w.blurb}</small></h2><div class="lvls">${LEVELS.filter(l => l.w === w.id).map((l, i) => `<button class="lv ${l.challenge ? 'ch' : ''} ${l.title ? 'wide' : ''}" data-a="level" data-t="${l.id}" aria-label="${l.title || `${w.name}, level ${i + 1}`}, ${st[l.id] || 0} of 3 stars">${l.title || i + 1}<em>${row(st[l.id] || 0)}</em></button>`).join('')}${w.id === 4 ? '<button class="lv wide own" data-a="own">My own game</button>' : ''}</div></article>`).join(''); scrollTo(0, 0); }

/* ---------- cards over the page ---------- */
function card(h, wide) { over.innerHTML = `<div class="card ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`; over.hidden = false; $('#app').inert = true; over.firstChild.focus({preventScroll: true}); }
function shut() { over.hidden = true; over.innerHTML = ''; $('#app').inert = false; }
const btns = l => l.map(([n, a, t, go]) => `<button class="btn ${go ? 'go' : ''}" data-a="${a}" data-t="${t || ''}">${n}</button>`).join('');
function ownCard(focus) { const o = my().own; card(`<h2>My own game</h2>${Object.entries(OWN).map(([k, [n, list]]) => `<fieldset class="row"><legend>${n}</legend><div>${list.map(([v, t]) => `<button class="chip" data-a="ownset" data-t="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${t}</button>`).join('')}</div></fieldset>`).join('')}${btns([['Play', 'level', 'own', 1], ['Back', 'shut']])}`, 1); if (focus) over.querySelector(`[data-t="${focus[0]}"][data-v="${focus[1]}"]`)?.focus(); }
function voiceCard() { const c = V.choice(), top = over.firstChild?.scrollTop || 0; card(`<h2>Who should read to you?</h2>${V.WHO.map(w => `<div class="vc"><button class="chip" data-a="vwho" data-t="${w.id}" aria-pressed="${c.who === w.id}"><span>${w.name}<small>${w.about}</small></span></button></div>`).join('')}<label class="row"><span>Voice on this device</span><select data-c="name"><option value="">Automatic</option>${V.voices.map(v => `<option value="${esc(v.name)}" ${v.name === c.name ? 'selected' : ''}>${esc(v.name)}${V.natural(v) ? ' ★ natural' : ''}</option>`).join('')}</select></label><label class="row"><span>Talking speed</span><input type="range" data-c="rate" min=".7" max="1.3" step=".05" value="${c.rate}"></label>${V.voices.length ? '' : '<p class="tip">This browser has no voices yet, so reading aloud cannot play. Try Chrome, Edge or Safari.</p>'}${btns([['Done', 'shut', '', 1]])}`, 1); over.firstChild.scrollTop = top; }
const sample = () => V.say(V.WHO.find(w => w.id === V.choice().who).line);
// The daily limit from the hub's Parents tab, and chores first. They stop a new level from starting, never one in progress.
const timeUp = () => { const m = settings().limitMancala; return !!m && (progress('mancala', kid).days[today()]?.s || 0) / 60 >= m + more; };
function stop(title, text, open) { home(); card(`<div class="face">${PEMA}</div><h2>${title}</h2><p>${text}</p>${btns([['OK', 'shut', '', 1], [open, 'more']])}`); speak(title); }

/* ---------- the board ---------- */
// Seeds sit in a sunflower pattern, so the same number always looks the same and is easy to count.
const scatter = (n, max, wide) => Array.from({length: Math.min(n, max)}, (_, k) => { const r = n === 1 ? 0 : Math.sqrt((k + .5) / Math.max(n, 5)) * 36, a = k * 2.4; return `<i class="seed c${k % 5}" style="left:${50 + r * Math.cos(a) * (wide ? .8 : 1)}%;top:${50 + r * Math.sin(a) * .9}%"></i>`; }).join('');
function build() { const s = G.s, n = s.n, el = (i, c, col, r) => `<button class="pit ${c}" data-a="pit" data-i="${i}" style="grid-column:${col};${r ? `grid-row:${r}` : ''}"></button>`, bin = (who, col, name) => `<div class="pit basket" role="img" data-i="${basket(s, who)}" style="grid-column:${col}"></div>`;
  $('#board').style.setProperty('--n', n); $('#board').innerHTML = bin(1, 1) + pits(s, 1).reverse().map((i, c) => el(i, 'theirs', c + 2, 1)).join('') + pits(s, 0).map((i, c) => el(i, 'mine', c + 2, 2)).join('') + bin(0, n + 2); }
// b is what to show right now, which runs behind the real game while seeds are being planted.
function draw(b = G.s.b) { const n = G.s.n, m = my(), free = !G.busy && !G.over && G.s.turn === 0, flag = G.hintAt ?? -1;
  document.querySelectorAll('#board .pit').forEach(e => { const i = +e.dataset.i, bin = i === n || i === 2 * n + 1, c = b[i], goal = G.L.type === 'land' && G.L.at === i;
    e.innerHTML = (goal ? FLOWER : '') + scatter(c, bin ? 40 : 16, bin) + (m.nums ? `<span class="num">${c}</span>` : '') + (bin ? `<b>${i === n ? 'You' : 'Hazel'}</b>` : '');
    e.setAttribute('aria-label', bin ? `${i === n ? 'Your' : 'Hazel’s'} basket, ${seeds(c)}` : `${i < n ? 'Your' : 'Hazel’s'} pit ${i < n ? i + 1 : 2 * n + 1 - i}, ${seeds(c)}${goal ? ', flower' : ''}`);
    e.classList.toggle('flag', flag === i); e.classList.toggle('hint', G.hint === i); if (!bin) e.disabled = !(i < n && free && c > 0); });
  const L = G.L; $('#stats').textContent = L.type === 'game' ? `Hazel: ${L.level}. Captures ${L.cap ? 'on' : 'off'}.` : L.type === 'fill' ? `Turns: ${G.turns}. Three stars: ${G.par} or fewer.` : L.turns ? `Steps left: ${G.left}` : '';
  $('#undo').disabled = !G.hist.length || G.busy || G.over; $('#hint').disabled = G.busy || G.over; }

/* ---------- playing ---------- */
function open(id) { const own = id === 'own', o = own && my().own, L = own ? {id, type: 'game', title: 'My own game', n: +o.n, seeds: +o.seeds, cap: !!+o.cap, level: o.level, first: +o.turn, say: 'This is your own game. Get the most seeds in your basket to win!'} : LEVELS.find(l => l.id === id); if (!L) return home();
  const again = G && !G.over; bank(); if (!again) { const g = games(kid, 'mancala'); if (!more && !g.open) return stop(g.hide ? 'Games are closed today.' : 'Chores first, then games.', `${g.left ? `${g.left} to go. ` : ''}The garden will wait for you.`, 'Grown-up: open for now'); if (timeUp()) return stop('Time for a break', 'Great planting today! The garden will be here next time.', 'Grown-up: 10 more minutes'); }
  const s = L.type === 'game' ? start(L.n, L.seeds, L.cap, L.first || 0) : {n: L.b.length / 2 - 1, b: [...L.b], turn: 0, cap: L.w === 3};
  G = {L, s, hist: [], hint: null, hintAt: null, turns: 0, wrong: 0, hints: 0, left: L.turns || 1, busy: false, over: false, par: L.type === 'fill' ? fill(s, L.goal).length : 0};
  show('play'); $('#ltitle').textContent = L.title || `${WORLDS[L.w - 1].name} · Level ${LEVELS.filter(l => l.w === L.w).indexOf(L) + 1}`; face(); build(); draw(); msg(L.say); scrollTo(0, 0); if (s.turn) hazel(); }
const face = h => { $('#face').innerHTML = h ? HAZEL : PEMA; };
// Plants the seeds one at a time, counting them. Gives back false if the child left in the meantime.
async function plant(i, r, loud) { const me = G, b = [...G.s.b], n = b[i]; const m = my(); G.busy = true; G.hint = null; G.hintAt = loud && m.land ? r.last : null; b[i] = 0; draw(b); const at = p => $(`#board [data-i="${p}"]`); at(i).classList.add('lift'); if (loud) V.hush(); await wait(260);
  for (const [k, p] of r.way.entries()) { if (G !== me) return false; b[p]++; draw(b); at(i).classList.add('lift'); if (m.count || !loud) at(p).insertAdjacentHTML('beforeend', `<span class="pop">${k + 1}</span>`); sfx([440 + 40 * Math.min(k, 12)]); await Promise.all([wait(loud ? 420 : 340), loud && m.count && prefs(kid).read ? V.count(k + 1) : 0]); }
  if (G !== me) return false; at(i).classList.remove('lift'); draw(b);
  if (r.took) { for (const p of [r.took.at, r.took.from]) at(p).classList.add('flag'); sfx([660, 880]); await wait(900); if (G !== me) return false; }
  G.s = r.s; G.hintAt = null; draw(); return n > 0; }
const snap = () => ({s: G.s, left: G.left, turns: G.turns}), back = x => { Object.assign(G, x, {hint: null, hintAt: null, busy: false}); draw(); };
function tap(i) { if (G && !G.busy && !G.over && !G.s.turn && i < G.s.n && G.s.b[i]) turn(i); }
// With "Show where seeds land" on, pointing at a pit with a mouse or the keyboard lights up its last spot before it is tapped.
// Only classes change here, so the tap itself is never interrupted. On a touch screen the spot lights up while the seeds are planted.
function peek(e) { if (!G || G.busy || G.over || e.pointerType === 'touch' || !my().land) return; const p = e.target.closest?.('.pit.mine:not(:disabled)'), spot = p ? lands(G.s, +p.dataset.i) : G.hintAt ?? -1; document.querySelectorAll('#board .pit').forEach(x => x.classList.toggle('flag', +x.dataset.i === spot)); }
for (const k of ['pointerover', 'focusin']) $('#board').addEventListener(k, peek); $('#board').addEventListener('pointerleave', peek);
async function turn(i) { const L = G.L, before = G.s, r = play(before, i, L.type !== 'game'); G.hist.push(snap()); G.turns++; if (!await plant(i, r, true)) return; const me = G; G.busy = false;
  if (L.type === 'game') return after(r, 0);
  if (L.type === 'fill') { if (G.s.b[G.s.n] >= L.goal) return win(G.hints ? 2 : G.turns <= G.par ? 3 : G.turns <= G.par + 2 ? 2 : 1, `You got ${seeds(L.goal)} in your basket!`); draw(); if (fill(G.s, L.goal)) return msg(`${seeds(G.s.b[G.s.n])} in your basket. Keep going!`, 'good'); }
  else if (answers(L, before, G.left).includes(i)) { if (--G.left < 1) return win(Math.max(1, (G.hints ? 2 : 3) - G.wrong), {land: 'Right on the flower! Good counting.', again: 'Free turn! Your last seed landed in your basket.', take: `You captured ${seeds(r.took?.n)}!`, save: 'Your seeds are safe. Smart planting!', combo: 'A free turn and a capture. What a gardener!'}[L.type]); draw(); return msg(L.type === 'combo' && G.left === 1 ? 'Free turn! Now find the capture.' : 'Free turn! Do it again.', 'good'); }
  // Not the answer: show why, then put the seeds back.
  G.wrong++; G.busy = true; draw(); sfx([330, 294]); const n = r.way.length; let why;
  if (L.type === 'land') why = `That pit has ${seeds(n)}, so it takes ${n} ${n === 1 ? 'hop' : 'hops'}. Try another pit.`;
  else if (L.type === 'fill') why = 'Those seeds went past your basket. Try again!';
  else if (L.type === 'save') { const take = moves(G.s, 1).find(j => play({...G.s, turn: 1}, j).took?.n === mostTaken(G.s, 1)); face(1); msg('Hmm, watch what Hazel can do.', 'bad'); await wait(1500); if (G !== me) return; if (!await plant(take, play({...G.s, turn: 1}, take), false)) return; why = 'Hazel captured your seeds! Try to keep them safe.'; }
  else if (r.took && L.type === 'take') why = `You captured ${seeds(r.took.n)}. Another pit can win more!`;
  else if (r.again) why = 'That is a free turn, but then you get stuck. Try a different pit first.';
  else why = L.type === 'again' || G.left > 1 ? 'The last seed was not in your basket. Count the hops and try again.' : 'No capture there. Look for a pit that ends in an empty pit.';
  msg(why, 'bad'); await wait(3400); if (G !== me) return; face(); back(G.hist.pop()); }
const things = r => r.took ? ` captured ${seeds(r.took.n)}!` : '';
// After a turn in a real game: the end, a free turn, or the other side's turn.
function after(r, who) { if (r.over) { const [a, b] = score(G.s); return a > b ? win(G.hints ? 2 : 3, `You won! You have ${a} seeds and Hazel has ${b}.`) : a === b ? win(1, `A tie! You both have ${seeds(a)}.`, 'It’s a tie!') : lose(a, b); }
  draw(); if (G.s.turn === 1) { if (who === 0 && r.took) { msg(`You${things(r)}`, 'good'); return hazel(1700); } if (who === 1) msg('Free turn for Hazel!', '', ''); return hazel(who ? 900 : 700); }
  face(); if (who === 0) return msg('Free turn! Go again.', 'good'); msg(r.took ? `Hazel${things(r)} Now it’s your turn.` : 'Your turn!', r.took ? 'bad' : '', r.took || early() ? undefined : ''); }
async function hazel(ms = 1400) { const me = G; G.busy = true; draw(); await wait(ms); if (G !== me) return; face(1); $('#msg').textContent = 'Hazel is thinking.'; $('#msg').className = ''; await wait(500); if (G !== me) return;
  const i = choose(G.s, G.L.level), r = play(G.s, i); $('#msg').textContent = `Hazel plants ${seeds(G.s.b[i])}.`; if (!await plant(i, r, false)) return; G.busy = false; after(r, 1); }
function hint() { if (!G || G.busy || G.over || G.s.turn) return; const i = G.L.type === 'game' ? bestMove(G.s, 3) : answers(G.L, G.s, G.left)[0]; if (i == null) return msg('No hint here. Try Undo.'); G.hints++; G.hint = i; G.hintAt = lands(G.s, i); draw(); msg(`Try the glowing pit. It has ${seeds(G.s.b[i])}.`, 'good'); }
function win(n, text, title) { const me = G, L = G.L, own = L.id === 'own'; G.over = true; G.busy = false; draw(); face(); msg(text, 'good', ''); let coins = 0, badge; if (own) edit('mancala', s => { s.c.plays = (s.c.plays || 0) + 1; }); else ({coins, badge} = record(L.id, n)); sfx([523, 659, 784, 1047], .12);
  setTimeout(() => { if (G !== me) return; const next = LEVELS[LEVELS.indexOf(L) + 1], tip = n < 3 && L.type === 'fill' && G.turns > G.par ? ` Can you do it in ${G.par} ${G.par === 1 ? 'turn' : 'turns'}?` : '';
    card(`<h2>${title || (n === 3 ? 'Super!' : n === 2 ? 'Great job!' : 'You did it!')}</h2>${own ? `<div class="face">${PEMA}</div>` : `<div class="big" role="img" aria-label="${n} of 3 stars">${row(n)}</div>`}<p>${text}${tip}${coins ? ` You earned ${coins} Math Quest coins!` : ''}</p>${badge ? `<div class="new">New badge: ${badge.name}</div>` : ''}${btns([...(!own && next ? [['Next level', 'level', next.id, 1]] : []), ['Play again', 'level', L.id, own], ...(own ? [['Change my game', 'own']] : []), ['Garden', 'home']])}`); speak(text + (badge ? ` You earned the ${badge.name} badge!` : '')); }, 1000); }
function lose(a, b) { const me = G, L = G.L; G.over = true; G.busy = false; draw(); const text = `Hazel has ${b} seeds and you have ${a}.`; msg(text, '', ''); edit('mancala', s => { s.c.plays = (s.c.plays || 0) + 1; });
  setTimeout(() => { if (G !== me) return; card(`<div class="face">${HAZEL}</div><h2>Good game!</h2><p>${text} Every gardener loses sometimes. Look for free turns next time.</p>${btns([['Try again', 'level', L.id, 1], ...(L.id === 'own' ? [['Change my game', 'own']] : []), ['Garden', 'home']])}`); speak(`Good game! ${text} Want to try again?`); }, 1000); }

/* ---------- taps ---------- */
const ACT = {
  kid: d => { kid = d.k; V.use(kid); home(); }, who, home, own: () => { if (G) home(); ownCard(); }, shut: () => { V.hush(); shut(); }, voice: voiceCard, level: d => open(d.t), pit: d => tap(+d.i), hint, restart: () => G && open(G.L.id),
  hear: () => V.say(lastSaid || $('#msg').textContent), undo: () => { if (G && G.hist.length && !G.busy && !G.over) { back(G.hist.pop()); face(); msg('Your turn is taken back. Try again!', '', ''); } },
  flip: d => { const k = d.t; if (k === 'read') savePrefs(kid, {read: !prefs(kid).read}); else setMy({[k]: !my()[k]}); chips(); $(`[data-a=flip][data-t=${k}]`).focus(); if (k === 'read') prefs(kid).read ? V.say('Read aloud is on.') : V.hush(); },
  ownset: d => { setMy({own: {...my().own, [d.t]: isNaN(d.v) ? d.v : +d.v}}); ownCard([d.t, d.v]); }, vwho: d => { V.change({who: d.t}); voiceCard(); over.querySelector(`[data-t=${d.t}]`).focus({preventScroll: true}); sample(); },
  more: async () => { if (await askParent()) { more += 10; home(); } },
};
document.addEventListener('click', e => { wake(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a]?.(b.dataset); });
over.addEventListener('change', e => { const c = e.target.dataset.c; if (!c) return; V.change({[c]: c === 'rate' ? +e.target.value : e.target.value}); sample(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !over.hidden && !G && kid && !document.querySelector('.unlock')) ACT.shut(); });
// Stars from another device show up on the map, but never interrupt a level.
store.on(why => { if (why === 'local' || G) return; if (!kid || !K()) who(); else if (over.hidden) { const y = scrollY; home(); scrollTo(0, y); } });
who(); startCloud();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
