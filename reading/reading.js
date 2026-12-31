// Story Trail: a voice reads along with the child and stops at highlighted words for the child to say.
// The child is never recorded: they listen to the word and decide. The stories are in stories.js, the levels in logic.js.
import {STORIES, LEVELS} from './stories.js';
import {TOP, POINTS, COINS, BADGES, words, pieceEnd, nextRate, rateOf, levelOf, auto, setLevel, readsOf, nextStory} from './logic.js';
import {store, kids, settings, prefs, progress, slice, saveSlice, today} from '../shared/store.js';
import {startCloud} from '../shared/cloud.js';
import {askParent} from '../shared/unlock.js';
import {track} from '../shared/screen.js';
import {levels, trail} from '../shared/back.js';
import {speech} from '../shared/speech.js';
import {choice, choose} from '../shared/voice.js';
import {TAPES, nameOf, player, keep} from './recorded.js';
import {games} from '../chores/logic.js';
import {creature, stageOf} from '../math/art.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), over = $('#over');
let kid = null, G = null, more = 0, taught = '';
const K = () => kids().find(k => k.id === kid), P = id => progress('reading', id || kid);
const edit = (game, f) => { const s = slice(game, kid); f(s); saveSlice(game, kid, s); }, inc = (t, k, n = 1) => { t[k] = (t[k] || 0) + n; };
const GUIDE = creature('danphe', 1, {label: false});
const taped = () => choice(kid).vstory; // the recorded voice this child picked, if any
const tape = player(() => { wake(); return ac; }, () => choice(kid).vrate);
let saved = [0, 1, false]; const save = () => { keep(taped(), new Set(kids().map(k => choice(k.id).vstory).filter(Boolean)), (...a) => { saved = a; reader.tapeNote(); }); if (taped()) tape.ready(taped()); };
const note = () => { const n = nameOf(taped()), [done, all, failed] = saved; return !n ? 'These computer-made recordings read the stories in Story Trail. Picking one saves it on this device (about 11 MB).' : failed ? `${n} is not all saved on this device yet. Story Trail will try again next time.` : done < all ? `Saving ${n} on this device${all > 1 ? `: ${done} of ${all}` : ''}. You can start reading now.` : `${n} is saved on this device, so the stories work without internet too.`; };
const reader = speech({who: () => kid, tapes: {list: TAPES, now: taped, note, stop: () => tape.stop(), sample: (v, line = 'hello') => tape.sample(v, line),
  pick: v => { if (v === taped()) return; choose(kid, {vstory: v}); save(); if (G) fetchTape(); }}, onopen: () => { pause(); reader.stop(); }, lines: {
  story: 'Once upon a time, a good story was waiting to be read.', fairy: 'Hello, reader! Let’s open a sparkly new story!', wizard: 'Ahh, young reader. Every great book begins with one word.',
  mouse: 'Squeak! Is there cheese in this story? Please?', giant: 'Fee, fi, fo, fum. I love a big book.', robot: 'Beep boop. Story loaded. Ready to read.'}});

let ac; const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} };
function sfx(notes, gap = .1) { if (!ac || !prefs(kid).sound) return; notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .24); }); }

/* ---------- reading along ----------
   G.state: reading (the voice is talking), guess (waiting for the child to say the word), heard, paused, done. */
const SLOW = [.7, .76, .82, .88, .94, 1], SIZE = ['clamp(32px,6vmin,50px)', 'clamp(28px,5vmin,42px)', 'clamp(25px,4.200vmin,34px)', 'clamp(23px,3.600vmin,30px)', 'clamp(22px,3.300vmin,27px)', 'clamp(21px,3.200vmin,26px)'];
let timers = [], pace = 1, silent = false; // pace: how much slower this voice is than expected, learned as it reads
const later = (f, ms) => timers.push(setTimeout(f, ms)), quiet = () => { timers.forEach(clearTimeout); timers = []; reader.stop(); };
const guess = w => 150 + 62 * w.length; // milliseconds for a word at normal speed
function state(s, text, button) { if (G.state !== s) G.since = Date.now(); G.state = s; $('#play').className = s; $('#msg').textContent = text; $('#main').textContent = button; }
function lit(i) { const e = document.querySelectorAll('#text [data-i]')[i], box = $('#page'); if (!e || e.classList.contains('now')) return; $('#text .now')?.classList.remove('now'); e.classList.add('now');
  const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.top < b.top + 8 || a.bottom > b.top + b.height * .72) box.scrollBy({top: a.top - b.top - b.height * .3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); }
/* A recorded voice, if the child picked one. A story that can't be had is read by the device's own voice instead.
   G.tape is the open recording and G.wait is one on its way. */
function fetchTape() { const g = G, v = taped(); g.tape = g.wait = null; if (!v) return; const w = g.wait = Promise.all([tape.story(v, g.st.id), tape.ready(v)]).then(([t]) => { if (g.wait === w) { g.tape = t; g.wait = null; } }); }
function ready(next) { if (!G.wait) return true; const g = G, me = g.ask = {}; quiet(); state('reading', 'Getting your story…', 'Pause');
  Promise.race([g.wait, new Promise(r => setTimeout(r, 6000))]).then(() => { if (G !== g || g.ask !== me || g.state !== 'reading') return; g.wait = null; next(); }); return false; }
const noTape = next => ok => { if (!ok) G.tape = null; next(); };
// Says a line between stories, in the voice that is reading. A recorded voice says its own lines, or leaves them to the screen.
const line = (key, text, rate, v = G?.tape && taped()) => { if (!v) reader.read(text, {rate}); else tape.line(v, key); };
const from = i => { const {m} = G.tape, was = m.cut.find(c => c[0] === i - 1); return was ? was[2] : i ? m.w[i] - .04 : m.title; };
function playTape() { const g = G, {m} = g.tape, ws = g.ws, stop = m.cut.find(c => c[0] >= g.at), end = stop ? stop[0] : ws.length, first = g.at; let next = pieceEnd(ws, g.at); quiet();
  g.tape.play(from(first), stop ? stop[1] : m.story, {word: t => { let i = first; while (i + 1 < end && m.w[i + 1] <= t + .04) i++; lit(i); while (i >= next && next < end) { g.at = next; next = pieceEnd(ws, next); } }, // a pause goes back to the start of the sentence
    done: ok => { if (ok) g.at = end; noTape(() => { g.note = ''; go(); })(ok); }}); }
/* Says one piece, moving the highlight word by word, then calls next. Voices that report each word lead the highlight.
   For the rest it moves at a pace learned from the pieces before. If there is no voice at all, the words still move along. */
function say(text, list, next) {
  quiet(); let real = false, rate = 1, began = 0, over = false; const at = []; list.forEach((w, n) => { at[n] = n ? at[n - 1] + list[n - 1].w.length + list[n - 1].pre.length + list[n - 1].post.length + 1 : 0; });
  const all = list.length ? list : words(text), ms = w => guess(w.w) * pace / rate, whole = () => all.reduce((n, w) => n + ms(w), 250);
  const end = () => { if (over) return; over = true; quiet(); next(); };
  const move = () => { let t = 0; list.forEach((w, n) => { later(() => { if (!real) lit(w.i); }, t); t += ms(w); }); };
  const mute = () => { silent = true; if (!began) { began = 1; move(); } later(end, whole()); };
  rate = reader.read(text, {rate: SLOW[G.st.lv - 1],
    start: () => { silent = false; began = performance.now(); move(); },
    word: c => { real = true; const n = at.findLastIndex(x => x <= c); if (n >= 0) lit(list[n].i); },
    done: ok => { if (!ok) return mute(); if (began > 1 && list.length > 3) pace = Math.min(2.5, Math.max(.4, pace * (.5 + .5 * (performance.now() - began) / whole()))); end(); }});
  later(() => { if (!began) { reader.stop(); mute(); } }, 3000); later(end, whole() * 2.5 + 5000); // a voice that never starts, or never says it has finished
}
const join = l => l.map(w => w.pre + w.w + w.post).join(' ');
function go() { if (!ready(go)) return; const ws = G.ws; if (G.at >= ws.length) return finish();
  if (ws[G.at].hi && !G.known) { lit(G.at); quiet(); state('guess', 'Your turn! Say the glowing word.', 'Hear the word'); sfx([660, 880]);
    if (taught !== kid) { taught = kid; later(() => line('turn', 'Your turn! Say the glowing word.'), 350); } return; } // said once, then the chime is enough
  if (G.known) { G.known = false; if (++G.at >= ws.length) return finish(); if (ws[G.at].hi) return go(); }
  const end = pieceEnd(ws, G.at), list = ws.slice(G.at, end); state('reading', G.note || (silent && !G.tape ? 'This device has no voice, so follow the blue word.' : 'Read along out loud.'), 'Pause');
  if (G.tape) return playTape(); say(join(list), list, () => { G.at = end; G.note = ''; go(); }); }
const alone = () => { const c = G.tape?.m.cut.find(c => c[0] === G.at); if (c) G.tape.play(c[3], c[4]); else reader.read(G.ws[G.at].w, {rate: SLOW[0]}); };
function hear() { $('#text .now')?.classList.add('heard'); state('heard', 'Did you get it?', 'Keep reading'); quiet(); alone(); }
function pause() { if (G?.state !== 'reading') return; quiet(); state('paused', 'Paused', 'Keep reading'); }
// One button does it all. Taps right after it changes are ignored, so a double tap cannot skip a word.
function main() { if (!G || Date.now() - G.since < 400) return; if (G.state === 'reading') pause(); else if (G.state === 'guess') hear(); else if (G.state === 'heard') { G.known = true; quiet(); go(); } else if (G.state === 'paused') go(); }

const timeUp = () => { const m = settings().limitReading; return !!m && (P().days[today()]?.s || 0) / 60 >= m + more; };
function open(id, note = '', redo = false) { const st = STORIES.find(s => s.id === id); bank(); const g = games(kid, 'reading');
  if (!more && !g.open) return stop(g.hide ? 'Games are closed today.' : 'Chores first, then games.', `${g.left ? `${g.left} to go. ` : ''}The stories will wait for you.`, 'Grown-up: open for now');
  if (timeUp()) return stop('Time for a break', 'Great reading today! The stories will be here next time.', 'Grown-up: 10 more minutes');
  quiet(); G = {st, ws: words(st.text).map((w, i) => ({...w, i})), at: 0, known: false, redo, note}; lay();
  fetchTape(); begin(); }
function lay() { const {st} = G; show('play'); trail(); $('#title').textContent = st.title; $('#text').style.setProperty('--size', SIZE[st.lv - 1]);
  $('#text').innerHTML = G.ws.map(w => `${w.br ? '<br><br>' : ''}${esc(w.pre)}<${w.hi ? 'mark data-a="word"' : 'span'} data-i="${w.i}">${esc(w.w)}</${w.hi ? 'mark' : 'span'}>${esc(w.post)}`).join(' '); $('#page').scrollTop = 0; $('#main').focus({preventScroll: true}); }
// The Back button goes to the shelves and keeps the child's place in the story (shared/back.js).
levels({playing: () => !!G, who: () => kid, leave() { const g = G && G.state !== 'done' && G; home(); if (!g) return; return () => { G = {...g, known: false, ask: null}; lay(); fetchTape(); lit(Math.min(G.at, G.ws.length - 1)); state('paused', 'Welcome back!', 'Keep reading'); }; }});
// The note from the last story, then the title, then the story.
function begin() { if (!ready(begin)) return; const {st, note} = G; state('reading', note || 'Read along out loud.', 'Pause'); if (!G.tape) return say(`${note} ${st.title}.`.trim(), [], go);
  const title = () => G.tape.play(0, G.tape.m.title, {done: noTape(go)}); if (!note || !tape.line(taped(), NOTES[note] || 'shelf', {done: title})) title(); }
const NOTES = {'Good readers try again!': 'again', 'You did it! Next story.': 'fixed', 'Great reading! Next story.': 'next'};

/* ---------- finishing ---------- */
const counts = p => ({done: p.c.done || 0, fixed: p.c.fixed || 0, found: Object.keys(p.map).length});
const award = f => { const was = counts(P()); edit('reading', f); const now = counts(P()), b = BADGES.find(b => b.test(now) && !b.test(was)); if (b) edit('reading', s => { s.badges[b.id] ||= Date.now(); }); return b; };
function finish() { quiet(); const st = G.st, isNew = !readsOf(kid)[st.id]; state('done', '', ''); $('#text .now')?.classList.remove('now');
  const badge = award(s => { inc(s.map, st.id); inc(s.c, 'done'); inc(s.c, 'points', POINTS); inc(s.days[today()] ||= {}, 't'); }); bank(); if (isNew) edit('math', s => inc(s.c, 'coins', COINS));
  sfx([523, 659, 784, 1047], .12); const q = 'Did you read the passage without any mistakes?';
  card(`<h2>You finished!</h2><div class="big">+${POINTS} points</div>${isNew ? `<p>You also earned ${COINS} Math Quest coins.</p>` : ''}${badge ? `<div class="new">New badge: ${badge.name}</div>` : ''}<p class="ask">${q}</p><button class="btn go" data-a="yes">Yes! Next story</button><button class="btn" data-a="no">No, read it again</button><button class="btn" data-a="home">Back to stories</button>`);
  later(() => line('done', `You finished! You earned ${POINTS} points. ${q}`, SLOW[1]), 600); }
// Only stories at the child's own level move the level. Points are the same either way, so there is no reason not to be honest.
function answer(yes) { const {st, redo} = G, was = levelOf(kid), rate = rateOf(kid), moves = auto(kid) && st.lv === was, result = yes ? (redo ? 'fixed' : 'good') : 'hard';
  award(s => { const lv = s.skills.lv ||= {r: 0, t: 0, best: 0}; lv.t++; if (yes) { lv.r++; inc(s.days[today()] ||= {}, 'r'); inc(s.c, redo ? 'fixed' : 'clean'); } lv.rate = moves ? nextRate(rate, result) : rate; lv.at = Math.max(Date.now(), (prefs(kid).reading?.at || 0) + 1); lv.best = Math.max(lv.best, Math.floor(lv.rate)); });
  const now = levelOf(kid); if (!yes) return open(st.id, 'Good readers try again!', true);
  open(nextStory(readsOf(kid), now, st.id).id, now > was ? `New shelf open! ${LEVELS[now - 1].name}.` : redo ? 'You did it! Next story.' : 'Great reading! Next story.'); }

/* ---------- time spent ---------- */
let tapped = 0, secs = 0;
const bank = () => { if (!kid || !secs) return; const n = secs; secs = 0; edit('reading', s => inc(s.days[today()] ||= {}, 's', n)); };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { tapped = Date.now(); });
const busy = () => G?.state === 'reading' ? Date.now() : 0; // reading along needs no taps
setInterval(() => { if (G && !document.hidden && Date.now() - Math.max(tapped, busy()) < 60000 && ++secs >= 20) bank(); }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { bank(); pause(); reader.stop(); } }); addEventListener('pagehide', () => { bank(); reader.stop(); });
track('reading', () => kid ? [kid] : [], busy);

/* ---------- who, the shelves and cards ---------- */
const show = id => { for (const x of ['who', 'home', 'play']) $('#' + x).hidden = x !== id; shut(); };
const friend = k => { const f = prefs(k.id), b = f['b_' + f.theme], c = progress('math', k.id).cr; return b && c[b] ? creature(b, stageOf(c[b].g), {hat: f['h_' + b], label: false}) : creature(k.start === 'early' ? 'rabi' : 'tashi', 0, {label: false}); };
function who() { bank(); quiet(); G = null; kid = null; show('who'); trail(); $('#players').innerHTML = kids().map(k => `<button data-a="kid" data-k="${esc(k.id)}">${friend(k)}${esc(k.name)}<small>${P(k.id).c.points || 0} story points</small></button>`).join(''); }
function home() { bank(); quiet(); G = null; show('home'); trail(); const p = P(), n = counts(p), lv = levelOf(kid), up = nextStory(p.map, lv); $('#hello').textContent = `Hi, ${K()?.name || 'friend'}!`; $('#guide').innerHTML = GUIDE; $('#total').textContent = `${p.c.points || 0} points · ${n.found} ${n.found === 1 ? 'story' : 'stories'} read`;
  $('#badges').innerHTML = BADGES.map(b => `<span class="badge ${b.test(n) ? 'on' : ''}">${b.name}</span>`).join('');
  $('#next').innerHTML = `<button class="up" data-a="open" data-t="${up.id}"><i>${up.icon}</i><span><b>Read: ${esc(up.title)}</b>${p.map[up.id] ? 'Read it again' : 'Your next story'}</span></button>`;
  $('#shelves').innerHTML = LEVELS.map((L, i) => i + 1 > lv ? '' : `<article class="shelf"><h2 style="background:${L.color}">${L.name}<small>${L.about}</small></h2><div class="books">${STORIES.filter(s => s.lv === i + 1).map(s => { const t = p.map[s.id]; return `<button class="book ${t ? 'done' : ''}" data-a="open" data-t="${s.id}"><i>${s.icon}</i><span>${esc(s.title)}<small>${t ? `Read ${t === 1 ? 'once' : t + ' times'}` : 'New'}</small></span></button>`; }).join('')}</div></article>`).reverse().join(''); scrollTo(0, 0); }
function card(h) { over.innerHTML = `<div class="card" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`; over.hidden = false; $('#app').inert = true; over.firstChild.focus({preventScroll: true}); }
function shut() { over.hidden = true; over.innerHTML = ''; $('#app').inert = false; }
function stop(title, text, open) { home(); card(`<div class="face">${GUIDE}</div><h2>${title}</h2><p>${text}</p><button class="btn go" data-a="shut">OK</button><button class="btn" data-a="more">${open}</button>`); line({Time: 'break', Chores: 'chores', Games: 'closed'}[title.split(' ')[0]], title, 1, taped()); }
function levelCard(focus) { const lv = levelOf(kid), L = LEVELS[lv - 1]; home(); card(`<h2>${esc(K().name)}’s reading level</h2><div class="lvnow"><b>Level ${lv} of ${TOP}: ${L.name}</b>${L.about}, ${L.grade}</div><div class="two"><button class="btn" data-a="step" data-t="-1" ${lv < 2 ? 'disabled' : ''}>Easier</button><button class="btn" data-a="step" data-t="1" ${lv >= TOP ? 'disabled' : ''}>Harder</button></div><button class="chip" data-a="auto" aria-pressed="${auto(kid)}">Adjust by itself: ${auto(kid) ? 'on' : 'off'}</button><p>${auto(kid) ? 'Four good stories in a row move up a level. Two hard ones in a row move down.' : 'It stays at this level until you change it.'}</p><button class="btn go" data-a="shut">Done</button>`); if (focus) (over.querySelector(focus + ':not(:disabled)') || over.firstChild).focus({preventScroll: true}); }

const ACT = {
  kid: d => { kid = d.k; pace = 1; saved = [0, 1, false]; save(); home(); }, who, home, open: d => open(d.t), main, yes: () => answer(true), no: () => answer(false),
  word: (d, e) => { if (!e.classList.contains('now')) return; if (G.state === 'heard') alone(); else if (G.state === 'guess') main(); },
  shut: () => { reader.stop(); shut(); },
  level: async () => { if (await askParent()) levelCard(); }, step: d => { setLevel(kid, {lv: levelOf(kid) + +d.t}); levelCard(`[data-t="${d.t}"]`); }, auto: () => { setLevel(kid, {on: !auto(kid)}); levelCard('[data-a=auto]'); },
  more: async () => { if (await askParent()) { more += 10; home(); } },
};
document.addEventListener('click', e => { wake(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a]?.(b.dataset, b); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !over.hidden && !G && kid && !document.querySelector('.unlock')) ACT.shut(); });
// Reading done on another device shows up on the shelves, but never interrupts a story.
store.on(why => { if (why === 'local' || G) return; if (!kid || !K()) who(); else if (over.hidden) { const y = scrollY; home(); scrollTo(0, y); } });
who(); startCloud();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
