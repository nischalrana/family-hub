// Country Quest: the map lights up a country and the child picks its name. It fits on one screen and never runs out.
import {COUNTRIES} from './countries.js';
import {W, H, PLACES} from './map.js';
import {CAPITALS} from './capitals.js';
import {ALL, pick, choices, clue, partText, levelOf, nextLevel, found, ASKED, capsOpen, capLevel, capsFound, pickCap, capChoices, cityOf, capClue} from './logic.js';
import {store, kids, settings, prefs, savePrefs, progress, slice, saveSlice, today} from '../shared/store.js';
import {startCloud} from '../shared/cloud.js';
import {askParent} from '../shared/unlock.js';
import {track} from '../shared/screen.js';
import {levels, trail} from '../shared/back.js';
import {toGames} from '../shared/games.js';
import {speech, TALK} from '../shared/speech.js';
import {games} from '../chores/logic.js';
import {creature, stageOf} from '../math/art.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), over = $('#over');
const GEO = Object.fromEntries(PLACES.filter(p => p[3]).map(([id, , shape, box, mid, near]) => [id, {shape, box, mid, near}]));
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, ms));
let kid = null, Q = null, recent = [], redo = [], asked = 0, streak = 0, beat = 0, extra = 0;
// Capitals mode is each child's own switch, on every device. It means something only once it has opened.
const caps = () => !!kid && !!pf().capitals && capsOpen(P().skills), name = id => Q?.cap ? cityOf(id, Q.id) : COUNTRIES[id];
const K = () => kids().find(k => k.id === kid), P = id => progress('world', id || kid), pf = () => prefs(kid);
const edit = (game, f) => { const s = slice(game, kid); f(s); saveSlice(game, kid, s); }, inc = (t, k, n = 1) => { t[k] = (t[k] || 0) + n; };

/* ---------- sound and speech: the same two switches as Math Quest ---------- */
let ac, turn = 0;
const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} };
function sfx(notes) { if (!ac || !kid || !pf().sound) return; notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .22); }); }
const reader = speech({who: () => kid, onopen: () => hush(), lines: {story: 'Once upon a time, we set off to see the whole world.', fairy: 'Hello, explorer! Where shall we fly today?', wizard: 'Ahh, young traveler. Every map holds a secret.', mouse: 'Squeak! Is there a country made of cheese?', giant: 'Fee, fi, fo, fum. I cross an ocean, one by one.', robot: 'Beep boop. Next country found.'}});
const hush = () => { turn++; try { speechSynthesis.cancel(); } catch {} document.querySelectorAll('.pick.on').forEach(e => e.classList.remove('on')); };
// Says each part in order. A part can be [words, country], and that country's button lights up while it is read.
function say(parts, force) { hush(); if (!force && !pf().read) return; const mine = turn; for (const [text, id] of parts) { try { const u = reader.utter(text, .93);
  if (id) { const lit = on => mine === turn && document.querySelector(`.pick[data-id=${id}]`)?.classList.toggle('on', on); u.onstart = () => lit(true); u.onend = () => lit(false); } speechSynthesis.speak(u); } catch {} } }
const speak = (first, ids = [], force) => say([[first], ...ids.map(id => [name(id).say + '.', id])], force);
async function spoken(least, most) { await wait(least); for (let t = least; t < most; t += 100) { try { if (!speechSynthesis.speaking) return; } catch { return; } await wait(100); } }

/* ---------- the map ---------- */
const land = $('#land'), hot = $('#hot'), marks = $('#marks'), zoom = $('#zoom');
land.innerHTML = `<g>${PLACES.map(([id, c, d]) => `<path class="c${c}" ${id[0] === '-' ? '' : `data-id="${id}"`} d="${d}"/>`).join('')}</g>`;
let view = null, fly = 0, near = false, labels = []; // view is [left, top, width, height] in map units
const size = () => [$('#map').clientWidth || 1, $('#map').clientHeight || 1];
const fit = (x, y, w) => { const [pw, ph] = size(), h = w * ph / pw, hold = (c, len, max) => len >= max ? (max - len) / 2 : Math.max(0, Math.min(max - len, c - len / 2)); return [hold(x, w, W), hold(y, h, H), w, h]; };
const world = () => { const [pw, ph] = size(); return fit(W / 2, H / 2, Math.max(W, H * pw / ph)); };
const close = id => { const [a, b, c, d] = GEO[id].box, [pw, ph] = size(); return fit((a + c) / 2, (b + d) / 2, Math.min(Math.max(W, H * pw / ph), Math.max(2300, 2300 * pw / ph, 2.5 * (c - a), 2.5 * (d - b) * pw / ph))); };
function look(v) { view = v; const [pw] = size(), unit = v[2] / pw; for (const s of [land, hot]) s.setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' ')); land.firstChild.setAttribute('stroke-width', unit); hot.setAttribute('stroke-width', 2.5 * unit);
  const ring = marks.querySelector('.ring'); if (ring) { const [a, b, c, d] = GEO[Q.id].box; place(ring, [(a + c) / 2, (b + d) / 2]); ring.hidden = Math.max(c - a, d - b) / unit > 38; } }
const place = (e, [x, y]) => { const [pw, ph] = size(); e.style.left = (x - view[0]) / view[2] * pw + 'px'; e.style.top = (y - view[1]) / view[3] * ph + 'px'; };
function moveTo(v, ms = 900) { cancelAnimationFrame(fly); marks.querySelectorAll('.name').forEach(e => e.remove()); if (calm.matches || !view || !ms) { look(v); return tags(); }
  const a = view, t0 = performance.now(), step = t => { const u = Math.min(1, Math.max(0, (t - t0) / ms)), e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2; const w = a[2] * (v[2] / a[2]) ** e, k = Math.abs(v[2] - a[2]) < 1 ? e : (w - a[2]) / (v[2] - a[2]); look([a[0] + (v[0] - a[0]) * k, a[1] + (v[1] - a[1]) * k, w, a[3] + (v[3] - a[3]) * k]); if (u < 1) fly = requestAnimationFrame(step); else tags(); }; fly = requestAnimationFrame(step); }
function go(closer, ms) { near = closer; zoom.hidden = close(Q.id)[2] > world()[2] * .9; zoom.textContent = near ? 'See the whole world' : 'Zoom in'; moveTo(near ? close(Q.id) : world(), ms); }
// Names on the map: only ones that fit on screen, and never on top of each other.
function tags() { marks.querySelectorAll('.name').forEach(e => e.remove()); const [pw, ph] = size(), used = [];
  for (const [id, kind] of labels) { const e = document.createElement('div'); e.className = 'name ' + (kind || ''); e.textContent = COUNTRIES[id].name; marks.append(e); const [a, , c] = GEO[id].box, tiny = kind && (c - a) / view[2] * pw < 60; place(e, GEO[id].mid);
    const x = parseFloat(e.style.left), y = parseFloat(e.style.top) + (tiny ? (parseFloat(e.style.top) > 90 ? -58 : 58) : 0), w = e.offsetWidth / 2, h = e.offsetHeight / 2;
    if (!kind && (x < 0 || y < 0 || x > pw || y > ph)) { e.remove(); continue; }
    const X = Math.max(w + 4, Math.min(pw - w - 4, x)), Y = Math.max(h + 4, Math.min(ph - h - 4, y)), b = [X - w, Y - h, X + w, Y + h]; e.style.left = X + 'px'; e.style.top = Y + 'px';
    if (!kind && used.some(u => b[0] < u[2] + 4 && b[2] > u[0] - 4 && b[1] < u[3] + 2 && b[3] > u[1] - 2)) e.remove(); else used.push(b); } }
const paint = state => { hot.setAttribute('class', state || ''); hot.innerHTML = Q ? `<path d="${GEO[Q.id].shape}"/>` : ''; marks.innerHTML = Q ? `<div class="ring ${state || ''}"></div>` : ''; };
new ResizeObserver(() => { if (view) { moveTo(Q && near ? close(Q.id) : world(), 0); fitNames(); } }).observe($('#map'));

/* ---------- a question ---------- */
const SPK = '<svg viewBox="0 0 24 24" width="28" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="#fff"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
function top() { $('#top').innerHTML = kid ? `${toGames()}${TALK}<button class="mini" data-a="who">Back</button><b>${esc(K().name)}</b><span>${caps() ? `${capsFound(P().skills)} of ${ASKED.length}<i> capitals</i>` : `${found(P().skills)} of ${ALL.length}<i> found</i>`}</span><button class="mini" data-a="read" aria-pressed="${!!pf().read}">${pf().read ? 'Reading on' : 'Reading off'}</button>` : '';
  const c = $('#caps'); c.hidden = !Q || !capsOpen(P().skills); c.setAttribute('aria-pressed', caps()); c.textContent = caps() ? 'Capitals: on' : 'Capitals: off'; }
function panel() { const q = Q, line = q.cap ? capLine(q) : q.done === 'tell' ? `<p>This is <b>${esc(COUNTRIES[q.id].name)}</b>. It is in ${partText(COUNTRIES[q.id].part)}. You will see it again soon.</p>` : q.done ? `<h1>Yes! ${esc(COUNTRIES[q.id].name)}!</h1>` : q.no ? `<p>Not quite. ${esc(q.clue.text)} Try again!</p>` : '<h1>Which country is this?</h1>';
  $('#ask').innerHTML = `<div class="say"><button class="spk" data-a="again" aria-label="Read it to me">${SPK}</button>${line}</div>` + (q.done === 'tell' ? '<div class="next"><button class="btn" data-a="next">Next country</button></div>' : `<div class="picks n${q.picks.length}">${q.picks.map(id => { const n = name(id).name, no = q.no === id; return `<div class="pick ${no ? 'no' : q.done ? (id === q.id ? 'yes' : 'dim') : ''}" data-id="${id}"><button class="go" data-a="pick" data-id="${id}" ${no || q.done ? 'disabled' : ''}>${esc(n)}</button><button class="hear" data-a="hear" data-id="${id}" aria-label="Hear ${esc(n)}">${SPK}</button></div>`; }).join('')}</div>`);
  fitNames(); }
const capLine = q => { const c = CAPITALS[q.id], n = esc(COUNTRIES[q.id].name); return q.done === 'tell' ? `<p>The capital of ${n} is <b>${esc(c.name)}</b>. ${esc(c.note)} You will see it again soon.</p>` : q.done ? `<div><h1>Yes! ${esc(c.name)}!</h1>${c.note ? `<p>${esc(c.note)}</p>` : ''}</div>` : q.no ? `<p>Not quite. ${esc(q.clue.text)} Try again!</p>` : `<h1>What is the capital of ${n}?</h1>`; };
// Long names get smaller letters instead of being split in the middle of a word.
function fitNames() { document.querySelectorAll('.pick .go').forEach(e => { e.style.fontSize = ''; for (let n = parseFloat(getComputedStyle(e).fontSize); n > 13 && (e.scrollWidth > e.clientWidth || e.scrollHeight > 84); n--) e.style.fontSize = n - 1 + 'px'; }); }
// Younger children also hear every name. Older ones can tap the speaker on a name.
const voiceQ = force => { const c = COUNTRIES[Q.id]; if (Q.cap) { const t = CAPITALS[Q.id]; return Q.done === 'tell' ? speak(`The capital of ${c.say} is ${t.say}. ${t.note}`, [], force) : Q.done ? speak(`Yes! ${t.say}! ${t.note}`, [], force) : speak(Q.no ? `Not quite. ${Q.clue.text} Try again!` : `What is the capital of ${c.say}?`, Q.no ? [] : Q.picks, force); }
  Q.done === 'tell' ? speak(`This is ${c.say}. It is in ${partText(c.part)}.`, [], force) : Q.done ? speak(`Yes! ${c.say}!`, [], force) : speak(Q.no ? `Not quite. ${Q.clue.text} Try again!` : 'Which country is this?', force || K().start === 'early' ? Q.picks.filter(x => x !== Q.no) : [], force); };
const timeUp = () => { const m = settings().limitWorld; return !!m && (P().days[today()]?.s || 0) / 60 >= m + extra; };
function ask() {
  const g = games(kid, 'world'); if (!extra && !g.open) return stop(g.hide ? 'Games are closed today.' : 'Chores first, then games.', `${g.left ? `${g.left} to go. ` : ''}The map will wait for you.`, 'Grown-up: open for now');
  if (timeUp()) return stop('Time for a break', 'Great exploring today! The map will be here next time.', 'Grown-up: 10 more minutes');
  const s = P().skills; if (capsOpen(s) && pf().capitals == null) return newMode();
  const on = caps(), lv = on ? capLevel(s) : levelOf(s, K().start), back = redo.findIndex(r => r.n <= asked && !recent.slice(-2).includes(r.id)), id = back >= 0 ? redo.splice(back, 1)[0].id : on ? pickCap(s, lv, recent) : pick(s, lv, recent);
  asked++; recent = [...recent, id].slice(-12); Q = {id, lv, on, picks: choices(id, on ? Math.min(lv + 1, levelOf(s, K().start)) : lv, GEO[id].near), at: performance.now()}; beat = Date.now(); labels = []; trail();
  land.querySelector('.was')?.classList.remove('was'); paint(); top(); panel(); voiceQ();
  // Start from the whole world so the child sees where it is, then move closer.
  const mine = Q; if (calm.matches) return go(true, 0); go(false, view ? 700 : 0); setTimeout(() => { if (Q === mine && !Q.moved && !near) go(true, 1100); }, 1700);
}
// The second half of a question in capitals mode: the country is named, now its capital.
function askCapital(q) { Object.assign(q, {cap: true, done: null, no: null, picks: capChoices(q.id, q.lv, GEO[q.id].near), at: performance.now()}); beat = Date.now(); top(); panel(); voiceQ(); $('#live').textContent = `What is the capital of ${COUNTRIES[q.id].name}?`; }
async function answer(id) { const q = Q; if (!q || q.done || q.no === id) return; const first = !q.no, ok = id === q.id, now = Date.now(), key = q.cap ? 'cap-' + q.id : q.id, lvKey = q.on ? 'cap-lv' : 'lv', rates = q.cap || !q.on, secs = Math.min(60, Math.round((now - beat) / 1000)), isNew = ok && first && !(P().skills[key]?.r > 0); beat = now;
  edit('world', s => { const day = s.days[today()] ||= {}; inc(day, 's', secs); if (!first) return; const all = P().skills, c = s.skills[key] ||= {r: 0, t: 0, best: 0}, lv = rates ? s.skills[lvKey] ||= {r: 0, t: 0, best: 0} : null;
    if (lv) { lv.rate = nextLevel(q.lv, {right: ok, ms: performance.now() - q.at, seen: all[lvKey]?.t || 0, streak, target: settings().target}); streak = ok ? streak + 1 : 0; lv.best = Math.max(all[lvKey]?.best || 0, Math.floor(lv.rate)); } c.rate = ok ? Math.min(3, (all[key]?.rate || 0) + 1) : 0;
    for (const x of lv ? [lv, c] : [c]) { x.t++; x.at = now; if (ok) x.r++; } inc(day, 't'); inc(s.c, 'total'); if (ok) { inc(day, 'r'); inc(s.c, 'right'); } });
  if (isNew) edit('math', s => inc(s.c, 'coins', 2)); // a country, or a capital, found for the first time is worth 2 coins, to spend on hats in Math Quest
  const keep = document.activeElement?.closest?.('.picks');
  if (q.cap) { const c = CAPITALS[q.id];
    if (ok) { q.done = 'yes'; top(); panel(); sfx([523, 659, 784]); voiceQ(); $('#live').textContent = `Yes! ${c.name}!${isNew ? ' New capital found.' : ''}`; await spoken(c.note ? 3500 : 1900, 7000); if (Q === q) ask(); }
    else if (first) { q.no = id; q.clue = {text: capClue(q.id, q.picks.filter(x => x !== id))}; panel(); sfx([330, 294]); voiceQ(); $('#live').textContent = `Not quite. ${q.clue.text}`; if (keep) $('.pick:not(.no) .go')?.focus({preventScroll: true}); }
    else { q.done = 'tell'; redo.push({id: q.id, n: asked + 3}); panel(); sfx([330, 294]); voiceQ(); $('.next .btn').focus({preventScroll: true}); }
    return; }
  if (ok) { q.done = 'yes'; labels = [[q.id, 'it']]; paint('yes'); look(view); if (near) tags(); else go(true, 700); top(); panel(); sfx([523, 659, 784]); voiceQ(); $('#live').textContent = `Yes! ${COUNTRIES[q.id].name}!${isNew ? ' New country found.' : ''}`; await spoken(q.on ? 1200 : 1900, 4500); if (Q === q) q.on ? askCapital(q) : ask(); }
  else if (first) { q.no = id; q.clue = clue(q.id, GEO[q.id].near, q.picks); labels = [[id], ...q.clue.by.map(n => [n])]; land.querySelector(`[data-id=${id}]`).classList.add('was'); q.moved = true; if (near) tags(); else go(true, 700); panel(); sfx([330, 294]); voiceQ(); $('#live').textContent = `Not quite. ${q.clue.text}`; if (keep) $('.pick:not(.no) .go')?.focus({preventScroll: true}); }
  else { q.done = 'tell'; redo.push({id: q.id, n: asked + 3}); labels = [[q.id, 'it tell'], ...labels]; if (near) tags(); else go(true, 700); panel(); sfx([330, 294]); voiceQ(); $('.next .btn').focus({preventScroll: true}); }
}

/* ---------- who is playing, and breaks ---------- */
const friend = k => { const f = prefs(k.id), b = f['b_' + f.theme], c = progress('math', k.id).cr; return b && c[b] ? creature(b, stageOf(c[b].g), {hat: f['h_' + b], label: false}) : creature(k.start === 'early' ? 'rabi' : 'tashi', 0, {label: false}); };
const sheet = h => { over.innerHTML = `<div class="card" role="dialog" aria-modal="true">${h}</div>`; over.hidden = false; $('#app').inert = true; };
const shut = () => { over.hidden = true; over.innerHTML = ''; $('#app').inert = false; };
const clear = () => { hush(); Q = null; labels = []; land.querySelector('.was')?.classList.remove('was'); paint(); $('#ask').innerHTML = ''; zoom.hidden = $('#caps').hidden = true; near = false; if (view) moveTo(world(), 0); trail(); };
function who() { clear(); kid = null; top(); sheet(`${toGames('corner')}<h1>Country Quest</h1><p>Who is exploring today?</p><div class="kids">${kids().map(k => `<button data-a="kid" data-k="${esc(k.id)}">${friend(k)}${esc(k.name)}<small>Countries found: ${found(P(k.id).skills)}</small>${capsFound(P(k.id).skills) ? `<small>Capitals found: ${capsFound(P(k.id).skills)}</small>` : ''}</button>`).join('')}</div>`); }
// Shown once, when capitals open. The switch on the map changes it at any time.
function newMode() { clear(); sheet(`<div class="newtag">New challenge</div><h2>Countries and capitals</h2>${creature('danphe', 1, {label: false})}<p>You know a lot of countries! Now name the country, then pick its capital city.</p><div class="row"><button class="btn gold" data-a="caps" data-on="1">Play with capitals</button><button class="btn alt" data-a="caps" data-on="">Not now</button></div>`); speak('New challenge! Name the country, then pick its capital city.'); }
function stop(title, text, more) { clear(); sheet(`<h2>${title}</h2>${creature('rabi', 1, {label: false})}<p>${text}</p><div class="row"><button class="btn" data-a="who">OK</button><button class="btn alt" data-a="more">${more}</button></div>`); speak(title); }
// The Back button goes to "Who is exploring", and Keep going brings the same question back (shared/back.js). One that was just answered moves on.
levels({playing: () => !!Q, who: () => '', host: () => over.querySelector('.card'), leave() { const was = {kid, recent, redo, asked, streak, labels}, q = Q; who();
  return () => { if (!kids().some(k => k.id === was.kid)) return who(); ({kid, recent, redo, asked, streak} = was); shut(); if (q.done === 'yes' && (q.cap || !q.on)) return ask();
    Q = {...q, at: performance.now(), moved: true}; beat = Date.now(); labels = was.labels; paint(Q.cap || Q.done === 'yes' ? 'yes' : ''); go(true, 0); if (Q.done === 'yes') return askCapital(Q); top(); panel(); voiceQ(); }; }});
const ACT = {
  kid: d => { kid = d.k; recent = []; redo = []; asked = streak = 0; shut(); ask(); }, who, next: () => ask(), pick: d => answer(d.id), again: () => voiceQ(true), hear: d => say([[COUNTRIES[d.id].say, d.id]], true),
  read: () => { savePrefs(kid, {read: !pf().read}); top(); $('[data-a=read]').focus({preventScroll: true}); pf().read ? voiceQ() : hush(); },
  caps: d => { savePrefs(kid, {capitals: d.on == null ? !caps() : !!d.on}); redo = []; streak = 0; shut(); ask(); },
  more: async () => { if (await askParent()) { extra += 10; shut(); kid && K() ? ask() : who(); } },
};
document.addEventListener('click', e => { wake(); const b = e.target.closest('[data-a]'); if (b) { if (!b.disabled) ACT[b.dataset.a](b.dataset); } else if (Q && e.target.closest('#map')) { Q.moved = true; go(!near); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else beat = Date.now(); });
// Progress from another device shows up in the count, but never interrupts a question.
store.on(why => { if (why === 'local') return; if (!kid || !K()) who(); else top(); });
track('world', () => kid ? [kid] : []);
look(world()); who(); startCloud();
document.fonts?.addEventListener('loadingdone', fitNames); // measure again once the lettering has loaded
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
