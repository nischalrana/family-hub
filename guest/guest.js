/* Guest play: visiting children play the games without using one of the family's players.
   It runs as a demo (shared/store.js), so it reads and writes only "demo:" keys, cloud.js never starts, and Key Steps
   is kept apart too. FLAG then also has guest: true, and setup.games lists the games guests may open.
   Two codes work while it runs. The parents' own PIN or pattern ("lock") is the only way to end it. An optional
   PIN for a visiting grown-up ("glock") opens just the page made by panel(), and gives more time in a game. */
import {store, kids, saveKid, dropKid, settings, saveSettings, today, demo} from '../shared/store.js';
import {GAMES, fullName, limitsOf} from '../shared/games.js';
import * as lock from '../shared/lock.js';
import * as screen from '../shared/screen.js';
import {creature} from '../math/art.js';
import {START_NAMES} from '../math/skills.js';

export const MOST = 4;
const MINUTES = [0, 10, 15, 20, 30, 45, 60];
const blank = n => ({id: 'guest' + n, name: '', start: 'first'}), fresh = () => ({guests: [blank(1)], games: GAMES.map(g => g.id), limit: 0, pin: ''});
let H, form = fresh(), err = '', note = '';
export const setUp = h => { H = h; };
const reload = () => { history.replaceState(null, '', location.pathname); history.scrollRestoration = 'manual'; scrollTo(0, 0); location.reload(); };
export const nameOf = (list, i) => list[i].name.trim() || (list.length > 1 ? `Guest ${i + 1}` : 'Guest');

/* ---------- the documents guest play starts with ---------- */
// Key Steps makes a player for every child who has a piano document, so each guest gets an empty one.
const piano = id => [`prog.piano.${id}.hub`, 'prog', {kid: id, game: 'piano', c: {}, best: {stars: 0, badges: 0}, les: {}, days: {}, miss: {}, bdg: [], log: [], skills: {}, badges: {}, cr: {}, map: {}, hats: {}}];
export function build(f, locks, at) {
  const out = [], put = (id, k, d, x) => out.push([id, {k, d, u: at, ...(x ? {x: 1} : {})}]);
  for (const id of ['kid1', 'kid2']) put('kid.' + id, 'kid', {}, 1); // the two players every new hub starts with
  f.guests.forEach((g, i) => { put('kid.' + g.id, 'kid', {name: nameOf(f.guests, i), start: g.start, ord: i + 1}); put(...piano(g.id)); });
  put('settings', 'settings', {title: 'Guest play', grownups: ['Grown-up'], ...limitsOf(f.limit)});
  for (const k in locks) if (locks[k]) put(k, k, locks[k]);
  return out;
}
const begin = (f, locks) => { demo.start({games: f.games}, build(f, locks, Date.now()), 'guest'); reload(); };

/* ---------- the choices, shared by the parents' page and the visiting grown-up's page ---------- */
const games = () => { const l = demo.now()?.setup.games; return Array.isArray(l) ? l : []; };
const live = () => ({guests: kids(), games: games(), limit: settings().limit || 0});
const opts = (l, v) => l.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${n}</option>`).join('');
function fields(f) { const {esc} = H, n = f.guests.length;
  return `<h2>Who is playing</h2>${f.guests.map((g, i) => `<div class="kidrow"><label>Name<input id="gu-name-${i}" data-c="gu" data-p="name.${i}" value="${esc(g.name)}" placeholder="${n > 1 ? `Guest ${i + 1}` : 'Guest'}" maxlength="20" autocomplete="off"></label><label>Starts at<select id="gu-start-${i}" data-c="gu" data-p="start.${i}">${opts(Object.entries(START_NAMES), g.start)}</select></label>${n > 1 ? `<button type="button" class="btn alt" data-a="gudrop" data-k="${esc(g.id)}" aria-label="Remove ${esc(nameOf(f.guests, i))}">Remove</button>` : ''}</div>`).join('')}${n < MOST ? '<div><button type="button" class="btn alt" data-a="guadd">Add another guest</button></div>' : ''}
  <p class="none">A first name or nickname is enough. The level sets where math, maps and stories begin, and they adjust from there.</p>
  <h2>Games</h2><div class="gugames">${GAMES.map(g => `<label><input type="checkbox" id="gu-game-${g.id}" data-c="gu" data-p="game.${g.id}" ${f.games.includes(g.id) ? 'checked' : ''}><span>${esc(fullName(g))}</span></label>`).join('')}</div>
  <label>Time limit for each game<select id="gu-limit" data-c="gu" data-p="limit">${opts(MINUTES.map(m => [m, m ? `${m} minutes` : 'No limit']), f.limit)}</select></label>`; }

/* Parents > Guest play. It is behind the parents' lock, so a lock always exists by the time guest play starts. */
export function setup() {
  return `<form class="set guest" data-f="gustart"><h2>Guest play</h2><p>Visiting children can play without using your children's names. Nothing they do changes your children's progress, levels, coins or screen time. Family messages, chores and the Parents tab stay closed.</p>
  ${fields(form)}
  <h2>PIN for a visiting grown-up</h2><p>Optional, for a sitter or a visiting parent. It lets them change the guests, games and time limit, and allow more time in a game. It never opens your family's hub.</p><label>4-digit PIN, different from yours<input id="gu-pin" data-c="gu" data-p="pin" inputmode="numeric" maxlength="4" value="${H.esc(form.pin)}" autocomplete="off"></label>
  <p class="err" role="alert">${H.esc(err)}</p><div class="quick"><button class="btn">Start guest play</button></div>
  <p class="none">It runs on this device only, and new family changes wait here until it ends. Ending it needs your PIN or pattern, and erases everything the guests did. This keeps children out of family pages. It is not strong security, so do not leave the device with someone you don't trust.</p></form>`; }

/* What everyone sees while guest play runs. */
export function home(tab) { if (tab === 'parents') return lock.isOpen() ? panel() : lock.view();
  const l = GAMES.filter(g => games().includes(g.id));
  return `<div class="players">${kids().map((k, i) => `<div class="player">${creature(['tashi', 'rabi', 'trixi'][i % 3], 0, {label: false})}<div><b>${H.esc(k.name)}</b></div></div>`).join('')}</div>
  <section><h2>Games and activities</h2>${l.length ? H.tiles(l) : '<p class="none">No games are turned on. A grown-up can choose some.</p>'}</section>`; }
function panel() { const now = [today()];
  return `<div class="set guest"><p>You can change what the guests play. Changes save by themselves. Tap <b>Games</b> to lock this page before you hand the device back.</p>${note ? `<p class="saved" role="status">${H.esc(note)}</p>` : ''}${fields(live())}
  <h2>Time in the games today</h2><ul class="dots">${kids().map(k => `<li><b>${H.esc(k.name)}</b>: ${screen.say(screen.total(screen.timeOf(k.id), now))}</li>`).join('')}</ul>
  <h2>Next guest</h2><p>Erases the names, scores and time so far. The games, time limit and PIN stay.</p><div><button class="btn alt" data-a="guask">Clear for the next guest</button></div></div>`; }
export const bar = () => demo.guest ? '<div class="wrap"><p><b>Guest play</b> <span>Nothing here is kept</span></p><div><button data-a="guend">End guest play</button></div></div>' : '';
export const ending = () => `<div class="guestend"><button class="btn alt" data-a="home">Back to the games</button><p>For the parents of this home. Everything the guests did is erased, and your family's hub opens again.</p>${lock.view()}</div>`;
export const finish = () => { demo.end(); reload(); };

// The setup page keeps its answers here until Start. While guest play runs, each change is saved at once.
const guestName = (i, name) => { const l = kids(); return nameOf(l.map((k, n) => ({name: n === i ? name : k.name})), i); };
export const ACT = {
  guadd: () => { const l = demo.guest ? kids() : form.guests, n = [1, 2, 3, 4].find(n => !l.some(g => g.id === 'guest' + n)); if (!n) return; const g = blank(n);
    if (demo.guest) { if (l.length === 1 && l[0].name === 'Guest') saveKid({...l[0], name: 'Guest 1'}); store.set(...piano(g.id)); saveKid({...g, name: `Guest ${l.length + 1}`, ord: Math.max(...l.map(k => k.ord)) + 1}); } else form.guests.push(g);
    H.render(); document.getElementById(`gu-name-${l.length - (demo.guest ? 0 : 1)}`)?.focus(); },
  gudrop: d => { if (demo.guest) dropKid(d.k); else form.guests = form.guests.filter(g => g.id !== d.k); H.render(); },
  guend: () => H.end(),
  guask: () => H.open('<div class="stackf"><h2>Clear for the next guest?</h2><p>Names, scores and time from this visit are erased. This cannot be undone.</p><div class="quick"><button class="btn" data-a="gunext">Clear it</button><button class="btn alt" data-a="close">Cancel</button></div></div>'),
  gunext: () => { if (lock.isOpen()) begin({...live(), guests: [blank(1)]}, {lock: store.get('lock'), glock: store.get('glock')}); },
};
export const FORM = {
  gustart: async () => { const mine = store.get('lock'), pin = form.pin.trim(); err = '';
    if (!mine) err = 'Set your own PIN or pattern first, under PIN or pattern.';
    else if (!form.games.length) err = 'Choose at least one game.';
    else if (pin && !/^\d{4}$/.test(pin)) err = 'The PIN needs 4 digits, or leave it empty.';
    else if (pin && lock.weak(pin)) err = 'That PIN is too easy to guess. Choose another.';
    else if (pin && mine.kind === 'pin' && await lock.matches(pin, mine)) err = 'That is your own PIN. Choose a different one for the visiting grown-up.';
    if (!err) try { return begin(form, {lock: mine, glock: pin && await lock.make('pin', pin)}); } catch (e) { err = e.message; }
    H.render(); document.querySelector('.guest .err')?.scrollIntoView({block: 'center'}); },
};
export const CHG = {
  gu: e => { const [what, i] = e.dataset.p.split('.'), v = e.value, flip = l => GAMES.map(g => g.id).filter(id => id === i ? e.checked : l.includes(id)); err = ''; const shown = document.querySelector('.guest .err'); if (shown) shown.textContent = '';
    if (!demo.guest) { if (what === 'name' || what === 'start') form.guests[i][what] = v; else if (what === 'game') form.games = flip(form.games); else if (what === 'limit') form.limit = +v; else form.pin = v; return; }
    if (!lock.isOpen()) return;
    if (what === 'name') saveKid({...kids()[i], name: guestName(+i, v)}); else if (what === 'start') saveKid({...kids()[i], start: v}); else if (what === 'game') demo.update({games: flip(games())}); else saveSettings(limitsOf(+v)); },
};
