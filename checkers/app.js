// Frog Pond: the checkers screens, play and voices. The rules are in engine.js and the levels in levels.js.
import * as E from './engine.js';
import {CHARS, WORLDS, LEVELS, BADGES, STARS} from './levels.js';
import {store, kids, settings, prefs, progress, slice, saveSlice, today, local} from '../shared/store.js';
import {startCloud} from '../shared/cloud.js';
import {askParent} from '../shared/unlock.js';
import {track} from '../shared/screen.js';
import {speech} from '../shared/speech.js';
import {games} from '../chores/logic.js';
import {fitWords} from '../shared/fit.js';
import {levels, trail} from '../shared/back.js';
import {creature, stageOf} from '../math/art.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- pieces ---------- */
// Frogs are dark green with tall round eyes. Toads are pale orange with spots and sleepy eyes, so color is not the only clue.
const CROWN = '<path d="M27 33 22 9l16 11L50 4l12 16 16-11-5 24z" fill="#ffd23f" stroke="#7a4b00" stroke-width="4" stroke-linejoin="round"/>';
function token(p) { const king = E.isKing(p), low = king ? 7 : 0, crown = king ? CROWN : '';
  return E.side(p) === 'w'
    ? `<svg class="tok" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="46" fill="#0c3f24"/><circle cx="50" cy="49" r="45" fill="#fff"/><circle cx="50" cy="49" r="39" fill="#1f7a3f"/><g transform="translate(0 ${low})"><circle cx="32" cy="34" r="14" fill="#1f7a3f" stroke="#0c3f24" stroke-width="3"/><circle cx="68" cy="34" r="14" fill="#1f7a3f" stroke="#0c3f24" stroke-width="3"/><circle cx="32" cy="34" r="9" fill="#fff"/><circle cx="68" cy="34" r="9" fill="#fff"/><circle cx="34" cy="35" r="5" fill="#10231a"/><circle cx="66" cy="35" r="5" fill="#10231a"/><path d="M27 58q23 22 46 0" fill="none" stroke="#eaffd0" stroke-width="5" stroke-linecap="round"/></g>${crown}</svg>`
    : `<svg class="tok" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="46" fill="#7a3a06"/><circle cx="50" cy="49" r="45" fill="#7a3a06"/><circle cx="50" cy="49" r="39" fill="#ffb35c"/><g transform="translate(0 ${low})"><circle cx="50" cy="24" r="4.500" fill="#d9812a"/><circle cx="20" cy="56" r="4.500" fill="#d9812a"/><circle cx="80" cy="56" r="4.500" fill="#d9812a"/><circle cx="50" cy="77" r="4" fill="#d9812a"/><path d="M22 40a11 11 0 0 0 22 0zM56 40a11 11 0 0 0 22 0z" fill="#fff"/><circle cx="33" cy="43" r="4.500" fill="#3b1c03"/><circle cx="67" cy="43" r="4.500" fill="#3b1c03"/><path d="M19 39h28M53 39h28" stroke="#7a3a06" stroke-width="5" stroke-linecap="round"/><path d="M34 66h32" stroke="#7a3a06" stroke-width="5" stroke-linecap="round"/></g>${crown}</svg>`; }
const PIC = {frog: 'w', king: 'W', toad: 'b'};

/* ---------- players and saving ---------- */
// Stars, badges and play time are shared with the family's devices. Voice choices stay on this device,
// because every device has different voices.
let kid = null, P = {}, G = null;
const starsOf = k => Object.fromEntries(Object.entries(progress('checkers', k).best).filter(([x]) => x.startsWith('lv.')).map(([x, n]) => [x.slice(3), n]));
const total = o => Object.values(o).reduce((a, b) => a + b, 0);
const choices = (game, k) => { try { return JSON.parse(local.get(`fam:${game}:${k}`) || 'null'); } catch { return null; } };
const save = () => { const {stars, ...mine} = P; local.set('fam:checkers:' + kid, JSON.stringify(mine)); };
// The first time, reading aloud is on or off as this child left it in chess on this device.
function pickPlayer(k) { kid = k; P = {met: {}, voice: choices('chess', k)?.voice ?? true, moves: true, ...choices('checkers', k), stars: starsOf(k)}; home(); }
const edit = (game, f) => { const s = slice(game, kid); f(s); saveSlice(game, kid, s); };
// Saves a finished level. Each new star is also worth 3 coins to spend on hats in Math Quest.
function record(id, n) {
  const gain = Math.max(0, n - (P.stars[id] || 0)); P.stars[id] = Math.max(n, P.stars[id] || 0);
  edit('checkers', s => { s.best['lv.' + id] = Math.max(n, s.best['lv.' + id] || 0); s.c.plays = (s.c.plays || 0) + 1; for (const b of BADGES) if (b.test(P.stars) && !s.badges[b.id]) s.badges[b.id] = Date.now(); });
  if (gain) edit('math', s => { s.c.coins = (s.c.coins || 0) + gain * 3; });
  return gain * 3;
}
let lastTap = 0, secs = 0;
const bank = () => { if (!kid || !secs) return; const n = secs; secs = 0; edit('checkers', s => { const d = s.days[today()] ||= {}; d.s = (d.s || 0) + n; }); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { lastTap = Date.now(); });
setInterval(() => { if (G && !document.hidden && Date.now() - lastTap < 60000 && ++secs >= 20) bank(); }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) bank(); });
track('checkers', () => kid ? [kid] : []);
const hush = () => { try { speechSynthesis.cancel(); } catch {} };
const show = id => { for (const x of ['who', 'home', 'play']) $(x).classList.toggle('hide', x !== id); $('ov').classList.add('hide'); };
function chooser() { bank(); G = null; kid = null; hush(); show('who');
  $('players').innerHTML = kids().map(k => { const f = prefs(k.id), c = progress('math', k.id).cr, b = f['b_' + f.theme], art = b && c[b] ? creature(b, stageOf(c[b].g), {hat: f['h_' + b], label: false}) : creature(k.start === 'early' ? 'rabi' : 'tashi', 0, {label: false});
    return `<button data-kid="${esc(k.id)}">${art}${esc(k.name)}<small>${total(starsOf(k.id))} checkers stars</small></button>`; }).join(''); trail(); }
$('players').addEventListener('click', e => { const b = e.target.closest('[data-kid]'); if (b) pickPlayer(b.dataset.kid); });

/* ---------- sound and voice ---------- */
let AC = null;
function tone(f, d, type, when = 0) { try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + when; o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .05); } catch {} }
const sfx = {move: () => tone(440, .1, 'triangle'), star: () => { tone(880, .14); tone(1320, .2, 'sine', .08); }, cap: () => { tone(392, .1, 'triangle'); tone(660, .16, 'triangle', .08); }, king: () => [660, 880, 1100].forEach((f, i) => tone(f, .16, 'triangle', i * .09)), bad: () => tone(200, .25, 'triangle'), win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', i * .12))};
const reader = speech({who: () => kid, prefs: () => P, save,
  lines: {story: 'Once upon a time, on a quiet pond, the frogs got ready to play.', fairy: 'Hello, little hopper! Let’s go collect some stars!', wizard: 'Ahh, young one. Every king of the pond once started with a single hop.', mouse: 'Squeak! Can I ride on a frog? Please?', giant: 'Fee, fi, fo, fum. I hear a big jump coming!', robot: 'Beep boop. Checkers computer ready. Let us play.'},
  extra: [{id: 'frog', name: 'Fern the Frog', desc: 'Hoppy and friendly.', g: 'f', pitch: 1.25, rate: 1, line: 'Ribbit! I am Fern. Hop along with me!'}]});
const speak = reader.speak;
function msg(t, kind = '', talk = true) { const m = $('msg'); m.textContent = t; m.className = 'msg ' + kind; fitWords(m); if (talk) speak(t); }

/* ---------- map ---------- */
const lname = L => L.title || `World ${L.w} · Level ${LEVELS.filter(l => l.w === L.w).indexOf(L) + 1}`;
function home() {
  bank(); G = null; hush(); show('home');
  $('hello').textContent = `Hi, ${kids().find(k => k.id === kid)?.name || 'friend'}!`;
  $('cast').innerHTML = Object.keys(CHARS).map(c => `<div>${token(PIC[c])}<span>${CHARS[c].name}</span></div>`).join('');
  // The next level to play is always in sight, so nobody has to look for it further down.
  const up = LEVELS.find(l => !P.stars[l.id]) || LEVELS.find(l => P.stars[l.id] < 3) || LEVELS.at(-1);
  $('up').dataset.lv = up.id; $('up').innerHTML = `<i style="width:48px;height:48px">${token(PIC[up.ch])}</i><span>Play: ${lname(up)}<small>${WORLDS.find(w => w.id === up.w).name}</small></span>`;
  $('total').innerHTML = `<i>★</i> ${total(P.stars)} of ${STARS} stars`;
  $('badges').innerHTML = BADGES.map(b => `<span class="badge${b.test(P.stars) ? ' on' : ''}">${b.name}</span>`).join('');
  $('tVoice').setAttribute('aria-pressed', P.voice); $('tMoves').setAttribute('aria-pressed', P.moves);
  $('worlds').innerHTML = WORLDS.map(w => `<article class="world"><h2 style="background:${w.color}">${w.id}. ${w.name}<small>${w.blurb}</small></h2><div class="lvls">${LEVELS.filter(l => l.w === w.id).map((l, i) => {
    const n = P.stars[l.id] || 0, name = l.title || 'Level ' + (i + 1);
    return `<button class="lv${l.challenge ? ' ch' : ''}${l.title ? ' wide' : ''}" data-lv="${l.id}" aria-label="${name}${l.challenge ? ', challenge' : ''}, ${n} stars">${token(PIC[l.ch])}<span>${name}</span><em>${[1, 2, 3].map(k => `<span class="${k <= n ? 'f' : ''}">★</span>`).join('')}</em></button>`; }).join('')}</div></article>`).join('');
  scrollTo(0, 0);
  trail();
}
$('worlds').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b) openLevel(b.dataset.lv); });
$('up').onclick = () => openLevel($('up').dataset.lv);
$('tVoice').onclick = () => { P.voice = !P.voice; save(); $('tVoice').setAttribute('aria-pressed', P.voice); P.voice ? speak('Read aloud is on.') : hush(); };
$('tMoves').onclick = () => { P.moves = !P.moves; save(); $('tMoves').setAttribute('aria-pressed', P.moves); };
$('swap').onclick = chooser;

/* ---------- limits from the hub's Parents tab ---------- */
// The daily limit stops a new level from starting, never one in progress.
let more = 0;
const timeUp = () => { const m = settings().limitCheckers; return !!m && (progress('checkers', kid).days[today()]?.s || 0) / 60 >= m + more; };
// Some children's games wait for their chores. A grown-up can open them from here too.
function choresFirst(g) { home(); const t = g.hide ? 'Games are closed today.' : 'Chores first, then games.';
  overlay(t, null, `${g.left ? `${g.left} to go. ` : ''}Fern will wait for you.`, null, [['OK', home, 'go'], ['Grown-up: open for now', askMore]]); speak(t); }
function rest() { home(); const t = 'Great playing today! Fern and her friends are resting too. See you next time.';
  overlay('Time for a break', null, t, null, [['All done', home, 'go'], ['Grown-up: 10 more minutes', askMore]]); speak(t); }
async function askMore() { if (await askParent()) { more += 10; home(); } }

/* ---------- playing ---------- */
const name = p => E.side(p) === 'w' ? E.isKing(p) ? 'your king' : 'your frog' : E.isKing(p) ? 'toad king' : 'toad', toads = n => `${n} ${n === 1 ? 'toad' : 'toads'}`;
const alone = () => ['stars', 'capture'].includes(G.L.type), JUMP = 'A jump is waiting! When you can jump, you must.';
function openLevel(id) {
  const L = LEVELS.find(l => l.id === id); if (!L) return home();
  bank(); const g = games(kid, 'checkers'), fresh = !G || G.over; if (!more && fresh && !g.open) return choresFirst(g); if (fresh && timeUp()) return rest();
  const s = E.fromPlace(L.place || E.START[L.size]);
  G = {L, s, hist: [], sel: null, stars: new Set((L.stars || []).map(x => E.sq(x, s.n))), moves: 0, hints: 0, wrong: 0, over: false, busy: false, step: 1, last: null, hint: null, hop: null, path: [], par: 0};
  if (alone()) G.par = E.solve(s, [...G.stars])?.length || 0;
  stage();
  let words = L.say; if (L.w === 1 && !P.met[L.ch]) { words = CHARS[L.ch].say + ' ' + L.say; P.met[L.ch] = true; save(); }
  msg(L.say, '', false); speak(words); draw(); scrollTo(0, 0); trail();
}
function stage() {
  const L = G.L, vs = L.type === 'game'; show('play');
  $('ltitle').textContent = lname(L);
  $('pic').innerHTML = token(PIC[L.ch]); $('wname').textContent = vs ? 'You vs. Mudge' : CHARS[L.ch].name; $('wsay').textContent = vs ? 'You play the green frogs. Jump every toad, or leave them stuck, to win.' : CHARS[L.ch].say;
}
/* The Back button goes to the map and keeps the level (shared/back.js). The copy of G makes sure nothing still waiting from before,
   such as Mudge's turn, can touch the level again. A puzzle's half-shown answer is taken back; in a real game Mudge thinks again. */
levels({playing: () => !!G, who: () => kid, leave() { const g = G && !G.over && G; home(); if (!g) return;
  return () => { G = {...g, busy: false, hop: null}; const vs = G.L.type === 'game'; if (g.busy && !vs) restore(G.hist.pop());
    stage(); msg(G.path.length ? 'You can jump again! Keep going.' : vs ? 'Your turn!' : G.step > 1 ? 'Now finish it!' : G.L.say, '', false); draw(); scrollTo(0, 0); if (vs && G.s.turn === 'b') mudge(); }; }});
const moves = () => G && G.s.turn === 'w' && !G.over ? E.legal(G.s) : [];
function draw() {
  const s = G.s, n = s.n, ms = moves(), to = new Set(ms.filter(m => m.from === G.sel).map(m => m.to)), must = new Set(P.moves && !G.busy ? ms.filter(m => m.cap).map(m => m.from) : []), at = document.activeElement?.dataset?.i;
  $('board').style.setProperty('--n', n);
  $('board').innerHTML = s.b.map((p, i) => { const r = Math.floor(i / n), c = i % n, dark = E.isDark(i, n); let label = E.nm(i, n), inside = '';
    if (c === 0) inside += `<span class="rk">${n - r}</span>`; if (r === n - 1) inside += `<span class="fl">${'abcdefgh'[c]}</span>`;
    if (!dark) return `<div class="sq">${inside}</div>`;
    const cls = ['sq', 'd', G.sel === i && 'sel', must.has(i) && 'must', G.last && (G.last.from === i || G.last.to === i) && 'last', G.hint && (G.hint.from === i || G.hint.to === i) && 'hint'].filter(Boolean).join(' ');
    if (G.stars.has(i)) { inside += '<span class="star">★</span>'; label += ', star'; }
    if (p === 'x') { inside += '<span class="log"></span>'; label += ', log'; }
    else if (p) { const h = G.hop?.to === i ? G.hop : null; inside += `<span class="pc${h ? ' hop' : ''}"${h ? ` style="--dx:${h.from % n - c};--dy:${Math.floor(h.from / n) - r}"` : ''}>${token(p)}</span>`; label += ', ' + name(p) + (must.has(i) ? ', can jump' : ''); }
    if (to.has(i) && P.moves) { inside += '<span class="dot"></span>'; label += ', can hop here'; }
    return `<button class="${cls}" data-i="${i}" aria-label="${label}">${inside}</button>`; }).join('');
  G.hop = null; if (at) $('board').querySelector(`[data-i="${at}"]`)?.focus({preventScroll: true});
  const T = G.L.type, w = E.count(s, 'w'), b = E.count(s, 'b');
  $('stats').innerHTML = [`Turns: <b>${G.moves}</b>`, T === 'stars' && `Stars left: <b>${G.stars.size}</b>`, G.par && `Three stars: <b>${G.par} ${G.par === 1 ? 'turn' : 'turns'}</b>${G.par === 1 ? '' : ' or fewer'}`, T === 'big' && `Goal: <b>${toads(G.L.take)} in one turn</b>`, T === 'win' && `Goal: <b>win in ${G.L.n} turns</b>`, T === 'game' && `Frogs: <b>${w}</b>`, T !== 'stars' && `Toads: <b>${b}</b>`, T === 'game' && `Mudge: <b>${G.L.level}</b>`].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  $('undo').disabled = !G.hist.length || G.over || G.busy; $('hint').disabled = G.over || G.busy;
}
$('board').addEventListener('click', e => {
  const t = e.target.closest('[data-i]'); if (!t || !G || G.over || G.busy) return;
  const i = +t.dataset.i, p = G.s.b[i], ms = moves(), m = ms.find(m => m.from === G.sel && m.to === i); if (m) return play(m);
  const jump = ms.some(m => m.cap), hopping = G.s.chain >= 0;
  if (hopping) { msg('Keep jumping! Tap the next square.', ''); }
  else if (E.side(p) === 'w') {
    G.sel = G.sel === i ? null : i;
    if (G.sel !== null && !ms.some(m => m.from === i)) { G.sel = null; msg(jump ? JUMP + (P.moves ? ' Tap the frog with the white frame.' : ' Look for it!') : 'That one has no hops right now. Try another.', 'bad'); }
    else tone(560, .06);
  } else if (G.sel !== null) { const king = E.isKing(G.s.b[G.sel]), cap = ms.some(m => m.from === G.sel && m.cap);
    msg((cap ? JUMP : king ? 'Kings hop one step, on the blue squares.' : 'Frogs hop one step forward, on the blue squares.') + (P.moves ? ' Tap a white dot.' : ''), 'bad'); sfx.bad(); }
  else if (E.side(p) === 'b') msg('That is one of Mudge’s toads. Tap one of your green frogs.');
  draw();
});
const snap = () => ({s: G.s, stars: new Set(G.stars), moves: G.moves, step: G.step, last: G.last});
const restore = x => { Object.assign(G, x, {sel: null, hint: null, path: []}); };
function step(m) { const was = m.piece, now = G.s = E.make(G.s, m); G.last = m; G.hop = m; G.hint = null; const crown = now.b[m.to] !== was; crown ? sfx.king() : m.cap ? sfx.cap() : sfx.move(); return crown; }
function play(m) {
  if (!G.path.length) G.hist.push(snap());
  G.path.push(m); const crown = step(m); if (G.stars.delete(m.to)) sfx.star();
  if (G.s.turn === 'w') { G.sel = m.to; draw(); return msg('You can jump again! Keep going.', 'good'); }
  const path = G.path; G.path = []; G.sel = null; G.moves++; if (alone()) G.s = {...G.s, turn: 'w'};
  draw(); H[G.L.type](path, crown); if (!G.over) draw();
}
const byPar = () => Math.min(!G.par || G.moves <= G.par ? 3 : G.moves <= G.par + 2 ? 2 : 1, G.hints ? 2 : 3), byTries = () => Math.min(3 - Math.min(G.wrong, 2), G.hints ? 2 : 3);
// Runs something after a pause, unless the child has left the level.
function later(f, ms) { G.busy = true; draw(); const me = G; setTimeout(() => { if (G !== me) return; G.busy = false; f(); if (G === me) draw(); }, ms); }
// Plays the toads' whole turn one jump at a time, so it is easy to follow.
function reply(t, then) { const go = i => { step(t.path[i]); if (i + 1 < t.path.length) later(() => go(i + 1), 520); else then(t); }; go(0); }
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function wrong(text, wait = 2200) { G.wrong++; msg(text, 'bad'); sfx.bad(); later(() => restore(G.hist.pop()), wait); }
// A puzzle can run out of ways to finish, such as a frog with nowhere left to hop.
const stuck = () => !E.solve(G.s, [...G.stars]);
const oops = () => msg('Hmm, that way does not work from here. Tap Undo and try another hop.', 'bad');
const H = {
  stars(path, crown) {
    if (!G.stars.size) return win(byPar(), 'You collected every star!');
    if (stuck()) return oops();
    crown ? msg('Your frog is a king now! Now you can hop backward too.', 'good') : msg(G.stars.size === 1 ? 'One more star to go!' : G.stars.size + ' more stars to go!', '', false);
  },
  capture(path) {
    const left = E.count(G.s, 'b'); if (!left) return win(byPar(), path.length > 1 ? `Wow! ${toads(path.length)} in one turn!` : 'You jumped every toad!');
    if (stuck()) return oops();
    msg(path[0].cap ? `Great jump! ${toads(left)} to go.` : 'Now you are close. Look for a jump!', '', path[0].cap);
  },
  big(path) { if (path.length >= G.L.take) return win(byTries(), `You found the big jump! ${toads(path.length)} in one turn.`); wrong('Good jump! But the other way gets more toads. Try again!'); },
  safe() {
    if (E.safe(G.s)) return win(byTries(), 'Safe hop! Mudge has nothing to jump.');
    msg('Uh oh. Look what Mudge can do.', 'bad', false); later(() => reply(E.turns(G.s)[0], () => wrong('Mudge jumped your frog! Try a different hop.', 2600)), 800);
  },
  trap() {
    if (G.step === 2) return E.count(G.s, 'b') <= G.toads - 2 ? win(byTries(), 'Your trap worked! You gave one frog and got two toads.') : wrong('So close! There was a bigger jump. Try again!');
    if (!E.trap(G.s)) return wrong(E.canJump(G.s) ? 'Mudge gets to jump there, but you do not get two toads back. Try again!' : 'That hop does not set a trap. Mudge has to have a jump. Try again!');
    G.toads = E.count(G.s, 'b'); G.step = 2; msg('Mudge has to jump. The trap is set!', 'good', false); later(() => reply(pickOne(E.turns(G.s)), () => msg('Now it is your turn. Jump two toads!', 'good')), 1100);
  },
  win() {
    const left = G.L.n - G.step, ts = E.turns(G.s); if (!ts.length) return win(byTries(), E.count(G.s, 'b') ? 'You won! The toads are stuck and cannot move.' : 'You won! The whole pond is yours.');
    if (left < 1 || !ts.every(t => E.winIn(t.s, left))) return wrong('Good try, but Mudge can get away. Try a different first hop!');
    G.step++; msg('Great move! Now Mudge has to move.', 'good', false); later(() => reply(pickOne(ts), () => msg('Now finish it!', 'good')), 1000);
  },
  game() { if (!ended()) mudge(); }
};
function ended() {
  const w = E.winner(G.s); if (!w) return false; const mine = E.count(G.s, 'w'), his = E.count(G.s, 'b');
  if (w === 'w') win(G.hints ? 2 : 3, his ? 'You won! Mudge’s toads are stuck.' : 'You won! You jumped every toad.');
  else if (w === 'b') lose(mine ? 'Your frogs have no moves left, so Mudge won this time.' : 'Mudge won this time.');
  else if (mine > his) win(2, 'The kings are going round and round, so we count. You have more frogs, so you win!');
  else win(1, 'The kings are going round and round, and nobody can win from here.', 'It’s a tie!');
  return true;
}
function mudge() {
  msg('Mudge is thinking…', '', false);
  later(() => reply(E.LEVEL[G.L.level](G.s), t => { if (ended()) return;
    const n = t.path.filter(m => m.cap).length, crown = !E.isKing(t.path[0].piece) && E.isKing(G.s.b[t.path.at(-1).to]), jump = E.canJump(G.s);
    const said = [n && `Mudge jumped ${n === 1 ? 'one frog' : n + ' frogs'}.`, crown && 'He made a king.', jump ? 'You have a jump!' : 'Your turn!'].filter(Boolean).join(' '); msg(said, '', !!n || crown || jump); }), 600);
}
function hint() {
  if (!G || G.over || G.busy) return; const s = G.s, T = G.L.type, ts = E.turns(s); let t = null;
  if (alone()) t = s.chain >= 0 ? ts.sort((a, b) => b.path.length - a.path.length)[0] : E.solve(s, [...G.stars])?.[0];
  else if (T === 'safe') t = ts.find(t => E.safe(t.s));
  else if (T === 'trap' && G.step === 1) t = ts.find(t => E.trap(t.s));
  else if (T === 'win') t = G.step < G.L.n ? ts.find(t => E.turns(t.s).every(r => E.winIn(r.s, G.L.n - G.step))) : E.winIn(s, 1);
  else if (T === 'game') t = E.bestTurn(s, 4);
  else t = ts.sort((a, b) => b.path.length - a.path.length)[0];
  if (!t) return msg('There is no way to finish from here. Tap Undo or Start over.');
  G.hints++; G.hint = t.path[0]; G.sel = G.hint.from; msg(`Try moving ${name(G.hint.piece)} to the glowing square.`, 'good'); draw();
}
$('hint').onclick = hint;
$('undo').onclick = () => { if (!G || !G.hist.length || G.over || G.busy) return; restore(G.hist.pop()); msg('Turn taken back. Try again!', '', false); draw(); };
$('restart').onclick = () => G && openLevel(G.L.id);
$('back').onclick = home;
$('hear').onclick = () => { const on = P.voice; P.voice = true; speak(reader.last() || $('msg').textContent); P.voice = on; };

/* ---------- results ---------- */
function confetti() { const cs = ['#1f7a3f', '#ffc93c', '#69b7cd', '#fb8500', '#fff']; for (let k = 0; k < 40; k++) { const c = document.createElement('i'); c.className = 'conf'; c.style.cssText = `left:${Math.random() * 100}vw;background:${cs[k % 5]};animation-duration:${1.6 + Math.random() * 1.8}s;animation-delay:${Math.random() * .4}s`; $('ov').append(c); setTimeout(() => c.remove(), 4200); } }
function overlay(title, stars, text, badge, buttons) {
  $('ovt').textContent = title; $('ovs').innerHTML = stars == null ? '' : [1, 2, 3].map(k => `<span class="${k <= stars ? 'f' : ''}">★</span>`).join('');
  if (stars == null) $('ovs').removeAttribute('aria-label'); else { $('ovs').setAttribute('role', 'img'); $('ovs').setAttribute('aria-label', `${stars} of 3 stars`); }
  $('ovp').textContent = text; $('ovbadge').innerHTML = badge ? `<div class="nb">New badge: ${badge}</div>` : '';
  $('ovb').innerHTML = buttons.map((b, i) => `<button class="btn ${b[2] || ''}" data-k="${i}">${b[0]}</button>`).join('');
  $('ovb').onclick = e => { const k = e.target.closest('[data-k]'); if (k) buttons[+k.dataset.k][1](); };
  $('ov').classList.remove('hide'); $('ovb').querySelector('button').focus({preventScroll: true});
}
function win(n, text, title) {
  G.over = true; draw(); const me = G, before = BADGES.filter(b => b.test(P.stars)), coins = record(G.L.id, n), nb = BADGES.find(b => b.test(P.stars) && !before.includes(b)), next = LEVELS[LEVELS.indexOf(G.L) + 1], id = G.L.id;
  sfx.win();
  setTimeout(() => { if (G !== me) return;
    const tip = n < 3 && G.par && G.moves > G.par ? ` Can you do it in ${G.par} ${G.par === 1 ? 'turn' : 'turns'} for three stars?` : n < 3 && G.hints && G.L.type !== 'game' ? ' Try again without a hint for three stars!' : '';
    overlay(title || (n === 3 ? 'Super!' : n === 2 ? 'Great job!' : 'You did it!'), n, text + tip + (coins ? ` You earned ${coins} Math Quest coins!` : ''), nb?.name, [next ? ['Next level', () => openLevel(next.id), 'go'] : ['Back to the map', home, 'go'], ['Play again', () => openLevel(id)], ['Map', home]]);
    if (n > 1 || G.L.type !== 'game') confetti();
    speak(text + (n === 3 ? ' Three stars!' : '') + (nb ? ` You earned the ${nb.name} badge!` : '')); }, 750);
}
function lose(text) { G.over = true; draw(); const me = G, id = G.L.id;
  setTimeout(() => { if (G !== me) return; overlay('Good try!', null, text + ' Every checkers player loses sometimes. Want to try again?', null, [['Try again', () => openLevel(id), 'go'], ['Map', home]]); speak(text + ' Want to try again?'); }, 800); }

/* ---------- start ---------- */
// Stars arriving from another device show up on the map, but never interrupt a level.
store.on(why => { if (why === 'local' || G) return; if (!kid) return chooser(); P.stars = starsOf(kid); if (!reader.isOpen()) { const y = scrollY; home(); scrollTo(0, y); } });
chooser(); startCloud();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
